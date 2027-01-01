// JAN-EXEC Phase 7 D79 (L17c-7): the sponsor's effective Approval, read back before the sign-off. Every case is one record that the Workbench's own acts
// made (`person-record.testing.ts`), read as it is or with one fact told otherwise.
import { vi } from 'vitest';

const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});

import { canonicalJson, sha256Hex } from '@janumipwb/rph-contracts/hash';
import { beforeAll, describe, expect, it } from 'vitest';
import { approvedBySponsor, readPersonBaselineApproval } from './person-baseline-approval.js';
import {
	again, allOf, DELIVERY_TEXT, eventAt, grown, hostOf, moved, onArtifact, onContent, onEvent, onPayload, onRow, onState, openPersonStep, recordOf,
	replacedAtItsEnd, withObject, withoutEvent, withoutObject, type PersonRecord, type RecordEdit, type Which
} from './person-record.testing.js';

type Opened = Awaited<ReturnType<typeof openPersonStep>>;
let step: Opened;
let judged: Awaited<ReturnType<Opened['judge']>>;
let record: PersonRecord;
beforeAll(async () => {
	step = await openPersonStep(presentation);
	judged = await step.judge();
	record = await recordOf(step.engine);
});

const read = (host: ReturnType<typeof hostOf>) =>
	readPersonBaselineApproval(host.engine, host.content, step.undertakingId, step.personId, step.sponsor.actor);
/** The events the reader rests on, by what they are of. */
const completion = (): Which => ['ExecutionStepSucceeded', judged.planId];
const recording = (): Which => ['ArtifactRecorded', judged.artifactId];
const proposal = (): Which => ['DecisionProposed', judged.decisionId];
const effective = (): Which => ['DecisionEffective', judged.decisionId];
const confirmation = (): Which => ['BaselineAcceptanceCandidateConfirmed', step.personId];
const someoneElse = () => ({ ...step.sponsor.actor, actorId: 'actor_someone_else' });

/** The step's completion told otherwise. */
const completed = (change: Readonly<Record<string, unknown>>): RecordEdit => (now) => onPayload(completion(), change)(now);
const provenance = (change: Readonly<Record<string, unknown>>): RecordEdit => (now) => {
	const { executionProvenance } = eventAt(now, completion()).payload as { executionProvenance: object };
	return completed({ executionProvenance: { ...executionProvenance, ...change } })(now);
};
/** The Decision's record told otherwise wherever it is kept: in the completion, and as the retained content with its hash. */
const recordTold = (change: Readonly<Record<string, unknown>>): RecordEdit => (now) => {
	const { structuredResult } = eventAt(now, completion()).payload as { structuredResult: { personDecision: object } };
	const personDecision = { ...structuredResult.personDecision, ...change };
	const bytes = canonicalJson(personDecision);
	return allOf(completed({ structuredResult: { personDecision } }), retained(bytes))(now);
};
const retained = (bytes: string): RecordEdit => allOf(
	(now) => onContent(judged.artifactId, bytes)(now), (now) => onArtifact(judged.artifactId, { contentHash: 'sha256:' + sha256Hex(bytes) })(now)
);
/** The Decision told otherwise in its object and in the event that made it effective. */
const decided = (change: Readonly<Record<string, unknown>>): RecordEdit => (now) =>
	allOf(onState(judged.decisionId, change), onPayload(effective(), change))(now);
/** What the Decision covers, told otherwise only in the event that made it effective. */
const effectTold = (tell: (covered: { subjectObjectIds: string[]; subjectSemanticVersions: Record<string, number> }) => object): RecordEdit => (now) =>
	onPayload(effective(), tell(eventAt(now, effective()).payload as never) as Record<string, unknown>)(now);
const versionTold = (id: () => string): RecordEdit => (now) => {
	const { subjectSemanticVersions } = eventAt(now, effective()).payload as { subjectSemanticVersions: Record<string, number> };
	return decided({ subjectSemanticVersions: { ...subjectSemanticVersions, [id()]: 7 } })(now);
};
const subjectsTold = (tell: (ids: readonly string[]) => readonly string[]): RecordEdit => (now) =>
	decided({ subjectObjectIds: tell((eventAt(now, effective()).payload as { subjectObjectIds: string[] }).subjectObjectIds) })(now);

describe('D79 — the sponsor’s recorded Approval, read back before the sign-off', () => {
	it('gives the Decision, its record, the confirmed candidate and the delivery, with the count of events they were read from', async () => {
		const host = hostOf(record);
		const approval = await read(host);
		expect(approval).toMatchObject({
			record: {
				schemaVersion: 2, undertakingId: step.undertakingId, pwuId: step.personId, planId: judged.planId, stepId: judged.stepId,
				executionAttemptId: judged.executionAttemptId, attemptKey: judged.stepId + '#1', decisionId: judged.decisionId,
				delivery: { artifactId: step.work.artifactId, semanticVersion: 1, contentHash: step.work.contentHash },
				supportingProducts: [{ artifactId: step.supporting.artifactId, semanticVersion: 1, contentHash: step.supporting.contentHash }]
			},
			decision: { id: judged.decisionId, decisionType: 'APPROVAL', selectedOption: 'ACCEPT' },
			confirmed: { eventId: step.confirmationEventId, baselineId: step.baselineId },
			reviewedDelivery: { artifactId: step.work.artifactId, producingPwuId: step.work.pwuId, bytes: DELIVERY_TEXT }
		});
		expect(approval!.expectedEventCount).toBe(record.events.length);
		expect([...host.reads].sort()).toEqual([step.work.storageKey, (record.objects.get(judged.artifactId)!.state as { storageKey: string }).storageKey].sort());
	});

	const still: readonly (readonly [string, () => RecordEdit])[] = [
		['its plan is completed', () => onState(judged.planId, { status: 'COMPLETED' })],
		['its plan’s last event is of another kind', () => again(completion(), { eventType: 'ExecutionStepStarted', payload: { stepId: judged.stepId, stepState: 'RUNNING' } })],
		['its plan completed another step before', () => again(completion(), { payload: {} }, 'before')],
		['a superseded plan of the unit completed later', () => allOf(
			withObject('plan_before', ['ExecutionPlanProposed', judged.planId], { status: 'SUPERSEDED' }), again(completion(), { aggregateId: 'plan_before', payload: {} }))],
		['its record has an event of another kind as well', () => again(recording(), { eventType: 'ArtifactReadBack' })],
		['another Decision was proposed and made effective first', () => allOf(
			again(proposal(), { aggregateId: 'dec_other', actor: someoneElse() }, 'before'), again(effective(), { aggregateId: 'dec_other', payload: {} }, 'before', proposal()))],
		['its Decision had an event of another kind and person before its proposal', () => again(proposal(), { eventType: 'DecisionDrafted', actor: someoneElse() }, 'before')],
		['the baseline item names the delivery’s hash as well', () => onState(step.baselineId, { itemObjectVersions: [{ objectId: step.work.artifactId, semanticVersion: 1, contentHash: step.work.contentHash }] })]
	];
	it.each(still)('reads the same Decision when %s', async (_name, edit) => {
		expect(await read(hostOf(edit()(record)))).toMatchObject({ decision: { id: judged.decisionId }, record: { planId: judged.planId } });
	});

	const refused: readonly (readonly [string, () => RecordEdit])[] = [
		// the unit
		['there is no such unit', () => withoutObject(step.personId)],
		['the unit is of another Undertaking', () => onState(step.personId, { undertakingId: 'und_other' })],
		['the unit’s work has not succeeded', () => onState(step.personId, { executionState: 'RUNNING' })],
		['the unit is of another type', () => onState(step.personTypeId, { pwuKind: 'REQUIREMENT_DEFINITION' })],
		// its plan and completion
		['no step completed', () => withoutEvent(completion())],
		['its plan was superseded', () => onState(judged.planId, { status: 'SUPERSEDED' })],
		['its plan is of another unit', () => onState(judged.planId, { workUnitId: 'pwu_other' })],
		['another plan of the unit is active', () => withObject('plan_next', ['ExecutionPlanProposed', judged.planId])],
		['the completion is recorded on an object of another type', () => onEvent(completion(), { aggregateType: 'DECISION' })],
		['the completion has a malformed payload', () => completed({ outputArtifactIds: undefined })],
		['the completion says the work failed', () => completed({ resultingExecutionState: 'FAILED' })],
		['another person completed it', () => onEvent(completion(), { actor: someoneElse() })],
		['a program completed it under the same name', () => onEvent(completion(), { actor: { ...step.sponsor.actor, actorType: 'SERVICE' } })],
		['the same person completed it in another session', () => onEvent(completion(), { actor: { ...step.sponsor.actor, executionInstanceId: 'session_other' } })],
		['the completion has no provenance', () => completed({ executionProvenance: undefined })],
		['the completion is no person’s Decision', () => provenance({ originType: 'DERIVED' })],
		['the completion names no one who did it', () => provenance({ executedBy: undefined })],
		['the completion names another person', () => provenance({ executedBy: someoneElse() })],
		// the Decision's record in the completion
		['the completion holds no result', () => completed({ structuredResult: undefined })],
		['the completion’s record is malformed', () => completed({ structuredResult: { personDecision: {} } })],
		['the record names another Undertaking', () => recordTold({ undertakingId: 'und_other' })],
		['the record names another unit', () => recordTold({ pwuId: 'pwu_other' })],
		['the record names another plan', () => recordTold({ planId: 'plan_other' })],
		['the completion is of another step', () => completed({ executionStepId: 'step_other' })],
		['the record names another attempt', () => recordTold({ executionAttemptId: 'attempt_other' })],
		['the completion names another producing attempt', () => provenance({ producingExecutionAttemptId: 'step_other#1' })],
		// the Artifact that keeps the record
		['the completion has no output', () => completed({ outputArtifactIds: [] })],
		['the completion has two outputs', () => completed({ outputArtifactIds: [judged.artifactId, step.work.artifactId] })],
		['its output is no Artifact', () => onRow(judged.artifactId, { objectType: 'EVIDENCE' })],
		['its output is malformed', () => onState(judged.artifactId, { storageProvider: undefined })],
		['its output has no recording', () => withoutEvent(recording())],
		['its output was recorded on an object of another type', () => onEvent(recording(), { aggregateType: 'EVIDENCE' })],
		['its output was recorded twice', () => again(recording(), {})],
		['its recording is malformed', () => onPayload(recording(), { retentionClass: undefined })],
		['another person recorded its output', () => onEvent(recording(), { actor: someoneElse() })],
		['its output was recorded after the completion', () => moved(recording(), 'after', completion())],
		['its output is of another kind', () => onArtifact(judged.artifactId, { artifactType: 'work-product' })],
		['its output was withdrawn', () => onState(judged.artifactId, { status: 'withdrawn' })],
		['its output is no JSON', () => onArtifact(judged.artifactId, { mediaType: 'text/plain' })],
		['its output is classified', () => onArtifact(judged.artifactId, { securityClassification: 'secret' })],
		['its output is now of another unit', () => onState(judged.artifactId, { producingPwuId: 'pwu_other' })],
		['its output is now of another attempt', () => onState(judged.artifactId, { producingExecutionAttemptId: 'step_other#1' })],
		['its output was recorded as of another kind', () => onPayload(recording(), { artifactType: 'work-product' })],
		['its output was recorded at another place', () => onPayload(recording(), { storageKey: 'elsewhere' })],
		['its output was recorded with another hash', () => onPayload(recording(), { contentHash: 'sha256:' + '0'.repeat(64) })],
		['its output was recorded as of another unit', () => onPayload(recording(), { producingPwuId: 'pwu_other' })],
		['its output was recorded as of another attempt', () => onPayload(recording(), { producingExecutionAttemptId: 'step_other#1' })],
		// the Decision
		['there is no such Decision', () => withoutObject(judged.decisionId)],
		['the Decision is an object of another type', () => onRow(judged.decisionId, { objectType: 'EVIDENCE' })],
		['the Decision is malformed', () => onState(judged.decisionId, { rationale: undefined })],
		['the Decision is not effective', () => onState(judged.decisionId, { status: 'PROPOSED' })],
		['the Decision is of another type', () => decided({ decisionType: 'REPLAN' })],
		['the Decision chose to reject', () => decided({ selectedOption: 'REJECT' })],
		['the Decision is on another person’s authority', () => onState(judged.decisionId, { authority: someoneElse() })],
		['the Decision was never proposed', () => withoutEvent(proposal())],
		['the Decision never became effective', () => withoutEvent(effective())],
		['the Decision’s proposal is on an object of another type', () => onEvent(proposal(), { aggregateType: 'EVIDENCE' })],
		['the Decision’s effect is malformed', () => onPayload(effective(), { rationale: undefined })],
		['the Decision was proposed after it took effect', () => moved(proposal(), 'after', effective())],
		['the Decision took effect after its record was kept', () => moved(effective(), 'after', recording())],
		['another person proposed it', () => onEvent(proposal(), { actor: someoneElse() })],
		['another person made it effective', () => onEvent(effective(), { actor: someoneElse() })],
		['its effect names another Decision', () => onPayload(effective(), { decisionId: 'dec_other' })],
		['its effect names another type', () => onPayload(effective(), { decisionType: 'REJECTION' })],
		['its effect names another choice', () => onPayload(effective(), { selectedOption: 'REJECT' })],
		['its effect names one subject fewer', () => effectTold(({ subjectObjectIds }) => ({ subjectObjectIds: subjectObjectIds.slice(0, -1) }))],
		['its effect names another version of its Evidence', () => effectTold(({ subjectSemanticVersions }) => ({
			subjectSemanticVersions: { ...subjectSemanticVersions, [step.work.evidenceId]: 7 } }))],
		// the candidate and the subjects
		['the candidate was never confirmed', () => withoutEvent(confirmation())],
		['the candidate was confirmed only after the Decision was proposed', () => moved(confirmation(), 'after', proposal())],
		['the record names another candidate', () => recordTold({ candidate: { baselineId: 'base_other' } })],
		['the Decision’s first four subjects are in another order', () => subjectsTold(([unit, plan, delivery, baseline, ...rest]) => [unit!, plan!, baseline!, delivery!, ...rest])],
		['the unit has another version than the Decision’s', () => versionTold(() => step.personId)],
		['the plan has another version than the Decision’s', () => versionTold(() => judged.planId)],
		['the delivery has another version than the Decision’s', () => versionTold(() => step.work.artifactId)],
		['the candidate has another version than the Decision’s', () => versionTold(() => step.baselineId)],
		// what was kept
		['the record’s content is gone', () => onContent(judged.artifactId, undefined)],
		['the record’s content has another hash', () => onArtifact(judged.artifactId, { contentHash: 'sha256:' + '0'.repeat(64) })],
		['the record’s content is written in another way', () => (now) => {
			const [bytes] = [...now.content].filter(([key]) => key === (now.objects.get(judged.artifactId)!.state as { storageKey: string }).storageKey).map(([, kept]) => kept);
			return retained(bytes + '\n')(now);
		}],
		['the delivery’s unit is no longer accepted', () => onState(step.work.pwuId, { workLifecycleState: 'PROPOSED' })],
		['the delivery’s content is gone', () => onContent(step.work.artifactId, undefined)]
	];
	it.each(refused)('answers nothing when %s', async (_name, edit) => {
		expect(await read(hostOf(edit()(record)))).toBeUndefined();
	});

	it.each([
		['grows', grown],
		['ends with another event', replacedAtItsEnd]
	])('answers nothing when the record %s before its last look', async (_name, change) => {
		const base = hostOf(record);
		expect(await read(base)).toBeDefined();
		expect(await read(hostOf(record, { record: change(record), from: base.looks() }))).toBeUndefined();
	});

	it('answers nothing for a rejection', async () => {
		const other = await openPersonStep(presentation);
		await other.judge({ decisionType: 'REJECTION' });
		const host = hostOf(await recordOf(other.engine));
		expect(await readPersonBaselineApproval(host.engine, host.content, other.undertakingId, other.personId, other.sponsor.actor)).toBeUndefined();
	});
});

describe('L17c-7 (D79, amended 2026-12-31) — whether the sponsor approved the step, whatever became since of what they approved', () => {
	const asRecorded: RecordEdit = (now) => now;
	const asked = (edit: RecordEdit, undertakingId = step.undertakingId) =>
		approvedBySponsor(hostOf(edit(record)).engine, undertakingId, step.personId, step.sponsor.actor);

	it('L17c-7: they did, as the record stands', async () => {
		expect(asked(asRecorded)).toBe(true);
		expect(await read(hostOf(record)), 'the control').toBeDefined();
	});

	it.each([
		['the delivery’s unit was abandoned', () => onState(step.work.pwuId, { workLifecycleState: 'ABANDONED' })],
		['the release candidate was superseded', () => onState(step.baselineId, { status: 'SUPERSEDED' })],
		['the record of their Decision was withdrawn', () => onState(judged.artifactId, { status: 'withdrawn' })]
	])('L17c-7: they did, though %s since and the sign-off finds nothing', async (_since, edit) => {
		expect(asked(edit())).toBe(true);
		expect(await read(hostOf(edit()(record)))).toBeUndefined();
	});

	it.each([
		['there is no Decision', () => withoutObject(judged.decisionId)],
		['their Decision was revoked', () => onState(judged.decisionId, { status: 'REVOKED' })],
		['the Decision is of another type', () => onState(judged.decisionId, { decisionType: 'REPLAN' })],
		['the Decision chose to reject', () => onState(judged.decisionId, { selectedOption: 'REJECT' })],
		['the Decision is on another person’s authority', () => onState(judged.decisionId, { authority: someoneElse() })],
		['the Decision is of the same person in another session', () => onState(judged.decisionId, { authority: { ...step.sponsor.actor, executionInstanceId: 'session_other' } })],
		['the Decision names the step beside another first subject', () => subjectsTold(([unit, plan, ...rest]) => [plan!, unit!, ...rest])]
	])('L17c-7: they did not where %s', (_where, edit) => {
		expect(asked(edit())).toBe(false);
	});

	it('L17c-7: they did not, asked in the name of another Undertaking', () => {
		expect(asked(asRecorded, 'und_other')).toBe(false);
	});
});
