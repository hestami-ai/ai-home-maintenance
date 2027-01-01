// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2026-12-24, its line "What the form offers" — THE EVIDENCE THE SPONSOR'S DECISION MAY REST ON
// AND THE EVIDENCE THE REPORT'S READER ADMITS ARE ONE SET. The sponsor's own act records each Decision on a step with more than one accepted input
// (`openPersonStep`, wide) and the report's reader reads it back from the archive; then that record, one fact told otherwise, is put to both.
import { vi } from 'vitest';

const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});

import { beforeAll, describe, expect, it } from 'vitest';
import { confirmedNativePersonBaselineVerifier, qualifyPersonDecision } from '../../../../../../scripts/phase7/person-decision-reader.js';
import { STANDALONE_SPONSOR_ACTOR } from '../../standalone-sponsor-actor.js';
import { getArtifactStore } from '../workbench.js';
import { submitPersonJudgment } from './person-decision-writer.js';
import {
	again, allOf, archiveOf, eventAt, hostOf, moved, onEvent, onPayload, onRow, onState, openPersonStep, recordOf, withObject, type PersonRecord,
	withoutEvent, type RecordEdit, type Which
} from './person-record.testing.js';
import { MATERIALS_CHANGED, reviewPersonDeliveryMaterials } from './person-supporting-evidence.js';

type Opened = Awaited<ReturnType<typeof openPersonStep>>;
type Work = Opened['work'];
type Wide = Opened & { readonly more: NonNullable<Opened['more']> };
async function openWide(): Promise<Wide> {
	const { more, ...opened } = await openPersonStep(presentation, { wide: true });
	if (!more) throw new Error('arrangement: the wide Undertaking holds no more work');
	return { ...opened, more };
}
const pin = ({ evidenceId }: Work) => ({ evidenceId, semanticVersion: 1 });

/** The Decision the report's reader finds in the archive of a record, or undefined where it does not admit it. */
function readBack(record: PersonRecord, { undertakingId, personId }: Wide, planId: string) {
	const rows = archiveOf(record);
	const sponsor = STANDALONE_SPONSOR_ACTOR;
	return qualifyPersonDecision(rows, eventAt(record, ['ExecutionStepSucceeded', planId]).eventId,
		{ undertakingId, pwuId: personId }, sponsor,
		confirmedNativePersonBaselineVerifier(rows, { sponsor, undertakingId, undertakingSemanticVersion: 1 }))?.decisionId;
}
/** The recorded Decision retold as resting on one unit's evidence in place of another's: in its proposal, its approval and its object, and in the admission it made. */
const citing = (decisionId: string, now: Work, instead: Work): RecordEdit => (record) => {
	const retold = <T,>(told: T): T => {
		const words = JSON.stringify(told);
		if (!words.includes(instead.evidenceId)) throw new Error('The Decision does not rest on ' + instead.evidenceId);
		return JSON.parse(words.replaceAll(instead.evidenceId, now.evidenceId)) as T;
	};
	return allOf(
		...['DecisionProposed', 'DecisionEffective'].map((eventType): RecordEdit => (one) =>
			onEvent([eventType, decisionId], { payload: retold(eventAt(one, [eventType, decisionId]).payload) })(one)),
		onState(decisionId, retold(record.objects.get(decisionId)?.state as Record<string, unknown>)),
		onEvent(['EvidenceAdmitted', instead.evidenceId], { aggregateId: now.evidenceId, payload: { evidenceId: now.evidenceId, status: 'ADMISSIBLE',
			admissibilityAssessmentId: now.identityReviewId, admittedScope: 'commands run by the executing model for work unit ' + now.pwuId, admittedClaimIds: [] } })
	)(record);
};

describe('L17c-7 (D79) — a Decision that rests on command evidence, recorded and read back', () => {
	const qualifies = async (cited: (step: Wide) => Work) => {
		const step = await openWide();
		const { decisionId, planId } = await step.judge({ selectedEvidence: [pin(cited(step))] });
		const record = await recordOf(step.engine);
		expect(eventAt(record, ['DecisionProposed', decisionId]).payload).toMatchObject({ consideredEvidenceIds: [cited(step).evidenceId] });
		expect(record.objects.get(cited(step).evidenceId)?.state).toMatchObject({ status: 'ADMISSIBLE' });
		expect(readBack(record, step, planId)).toBe(decisionId);
		expect(readBack(onEvent(['EvidenceAdmitted', cited(step).evidenceId], { eventId: undefined })(record), step, planId), 'its admission has no event ID').toBeUndefined();
	};
	it('L17c-7: evidence of the delivery is taken by the writer and admitted by the report’s reader', () => qualifies(({ work }) => work));
	it.each<readonly [string, (step: Wide) => Work]>([
		['another accepted input', ({ more }) => more.handbook],
		['an accepted unit below an accepted input', ({ more }) => more.page]
	])('L17c-7 (red first): evidence of %s is taken by the writer and admitted by the report’s reader', (_name, cited) => qualifies(cited));

	it.each<readonly [string, (step: Wide) => Work]>([
		['a unit that is accepted and no input of the step', ({ more }) => more.survey],
		['a unit that is not accepted', ({ supporting }) => supporting]
	])('L17c-7: evidence of %s is refused by the writer, and by the report’s reader', async (_name, cited) => {
		const step = await openWide();
		const events = step.engine.readAllEvents();
		expect(await submitPersonJudgment({ ...step.submission, selectedEvidence: [pin(cited(step))] }, step.act(), getArtifactStore()))
			.toEqual({ ok: false, reason: MATERIALS_CHANGED });
		expect(step.engine.readAllEvents()).toEqual(events);

		const { decisionId, planId } = await step.judge();
		const record = await recordOf(step.engine);
		expect(readBack(citing(decisionId, step.work, step.work)(record), step, planId)).toBe(decisionId);
		expect(readBack(citing(decisionId, cited(step), step.work)(record), step, planId)).toBeUndefined();
	});

	it('L17c-7: a Decision with another accepted delivery as supporting work qualifies', async () => {
		const step = await openWide();
		const { artifactId, semanticVersion, contentHash } = step.more.handbook;
		const { decisionId, planId } = await step.judge({ selectedSupportingProducts: [{ artifactId, semanticVersion, contentHash }] });
		expect(readBack(await recordOf(step.engine), step, planId)).toBe(decisionId);
	});
});

describe('L17c-7 (D79) — evidence of another accepted input, one fact of the record told otherwise', () => {
	let step: Wide;
	/** The record as the sponsor reviews it, and as a Decision that rests on the handbook's evidence alone leaves it. */
	let before: PersonRecord;
	let after: PersonRecord;
	let judged: Awaited<ReturnType<Opened['judge']>>;
	beforeAll(async () => {
		step = await openWide();
		before = await recordOf(step.engine);
		judged = await step.judge({ selectedEvidence: [pin(step.more.handbook)] });
		after = await recordOf(step.engine);
	});

	const admits = (record: PersonRecord) => readBack(record, step, judged.planId) === judged.decisionId;
	/** Whose evidence the writer takes and the reader admits, of the delivery's and the handbook's, once the record is told otherwise for both. */
	const taken = async (edit: RecordEdit) => {
		const host = hostOf(edit(before));
		const takes = async (work: Work) => await reviewPersonDeliveryMaterials(host.engine, host.content, step.delivery, [pin(work)]) !== undefined;
		const archived = edit(after);
		return {
			writer: { delivery: await takes(step.work), handbook: await takes(step.more.handbook) },
			reader: { delivery: admits(citing(judged.decisionId, step.work, step.more.handbook)(archived)), handbook: admits(archived) }
		};
	};
	const both = { delivery: true, handbook: true };
	const deliveryAlone = { delivery: true, handbook: false };

	const candidateConfirmed = (): Which => ['BaselineAcceptanceCandidateConfirmed', step.personId];
	/** The last act of the judgment, which the page records in one batch: the step is done. */
	const decided = (): Which => ['PwuStateChanged', step.personId, ({ executionState }) => executionState === 'SUCCEEDED'];
	/** An event like a recorded one, with what differs, in time for the Decision or only after it. */
	type Told = (like: Which, change: { readonly eventType?: string; readonly aggregateId?: string; readonly payload?: object }) => RecordEdit;
	const inTime: Told = (like, change) => again(like, change, 'before', candidateConfirmed());
	const tooLate: Told = (like, change) => again(like, change, 'after', decided());
	const acceptance = (work: Work): Which => ['PwuStateChanged', work.pwuId, ({ newState }) => newState === 'SATISFIED'];
	const replacedBy = (told: Told, one: Work, successor: Work): RecordEdit => allOf(
		onState(one.pwuId, { workLifecycleState: 'SUPERSEDED', supersedingWorkUnitId: successor.pwuId }),
		told(acceptance(one), { eventType: 'PwuSuperseded', payload: { supersedingWorkUnitId: successor.pwuId, workLifecycleState: 'SUPERSEDED' } })
	);
	const planCancelled = (told: Told, { planId }: Work): RecordEdit => allOf(
		onState(planId, { status: 'CANCELLED' }),
		told(['ExecutionPlanActivated', planId], { eventType: 'ExecutionTerminated', payload: { reason: 'No longer needed.', status: 'CANCELLED' } })
	);
	const planBesides = (told: Told, { planId }: Work): RecordEdit => allOf(
		withObject('plan_next', ['ExecutionPlanProposed', planId]), told(['ExecutionPlanActivated', planId], { aggregateId: 'plan_next' })
	);
	const identified = ({ identityReviewId }: Work): Which => ['AssuranceAssessmentCompleted', identityReviewId];
	/** Its identity reviewed once more, with what that review says otherwise. */
	const reviewed = (told: Told, work: Work, says: object, side: 'before' | 'after' = 'after'): RecordEdit => (record) => {
		const change = { aggregateId: 'asm_other', payload: { ...eventAt(record, identified(work)).payload as object, assessmentId: 'asm_other', ...says } };
		return side === 'before' ? again(identified(work), change, 'before')(record) : told(identified(work), change)(record);
	};
	const withdrawn = (told: Told, { evidenceId }: Work): RecordEdit => allOf(
		onState(evidenceId, { status: 'INVALIDATED' }),
		told(['EvidenceProposed', evidenceId], { eventType: 'EvidenceInvalidated', payload: { invalidationReason: 'The wrong command.', status: 'INVALIDATED' } })
	);

	it('L17c-7: the writer takes it, and the reader admits it, as it does the delivery’s', async () => {
		expect(await taken((record) => record)).toEqual({ writer: both, reader: both });
	});

	it.each<readonly [string, () => RecordEdit]>([
		['its unit replaced an input', () => allOf(onState(step.personId, { dependencyIds: [step.work.pwuId, step.more.survey.pwuId] }),
			replacedBy(inTime, step.more.survey, step.more.handbook))],
		['its accepted unit’s plan was cancelled', () => planCancelled(inTime, step.more.handbook)],
		['its accepted unit has another active plan', () => planBesides(inTime, step.more.handbook)],
		['another review of its identity had failed before', () => reviewed(inTime, step.more.handbook, { disposition: 'REJECTED' }, 'before')]
	])('L17c-7: both take it when %s', async (_name, edit) => {
		expect(await taken(edit())).toEqual({ writer: both, reader: both });
	});

	it.each<readonly [string, () => RecordEdit]>([
		['its unit is not accepted yet', () => allOf(onState(step.more.handbook.pwuId, { workLifecycleState: 'UNDER_ASSURANCE' }),
			onPayload(acceptance(step.more.handbook), { newState: 'UNDER_ASSURANCE' }))],
		['its unit is of another Undertaking', () => onState(step.more.handbook.pwuId, { undertakingId: 'und_other' })],
		['the step does not depend on its unit', () => onState(step.personId, { dependencyIds: [step.work.pwuId] })],
		['its unit was replaced', () => replacedBy(inTime, step.more.handbook, step.more.survey)],
		['its identity was never reviewed', () => withoutEvent(identified(step.more.handbook))],
		['the review found its identity unsound', () => onPayload(identified(step.more.handbook), { disposition: 'REJECTED' })],
		['a later review found its identity unsound', () => reviewed(inTime, step.more.handbook, { disposition: 'REJECTED' })],
		['its unit’s work product is recorded as another kind of object', () => allOf(onRow(step.more.handbook.artifactId, { objectType: 'REQUIREMENT' }),
			onEvent(['ArtifactRecorded', step.more.handbook.artifactId], { aggregateType: 'REQUIREMENT' }))],
		['it was withdrawn', () => withdrawn(inTime, step.more.handbook)],
		['its unit’s completion does not name it', () => onPayload(['ExecutionStepSucceeded', step.more.handbook.planId], { proposedEvidenceIds: [] })],
		['it is of another attempt', () => onState(step.more.handbook.evidenceId,
			{ contentReference: { producingExecutionAttemptId: step.more.handbook.stepId + '#2' } })],
		['it is of another unit', () => onState(step.more.handbook.evidenceId,
			{ scope: 'commands run by the executing model for work unit ' + step.more.survey.pwuId })]
	])('L17c-7: neither takes it when %s', async (_name, edit) => {
		expect(await taken(edit())).toEqual({ writer: deliveryAlone, reader: deliveryAlone });
	});

	it.each<readonly [string, () => RecordEdit]>([
		['its unit was replaced', () => replacedBy(tooLate, step.more.handbook, step.more.survey)],
		['its plan was cancelled', () => planCancelled(tooLate, step.more.handbook)],
		['its unit had another active plan', () => planBesides(tooLate, step.more.handbook)],
		['it was withdrawn', () => withdrawn(tooLate, step.more.handbook)],
		['a review found its identity unsound', () => reviewed(tooLate, step.more.handbook, { disposition: 'REJECTED' })],
		['a unit was proposed below the step', () => allOf(withObject('pwu_below', ['PwuProposed', step.more.survey.pwuId], { parentWorkUnitId: step.personId }),
			moved(['PwuProposed', 'pwu_below'], 'after', decided()))]
	])('L17c-7: the reader still admits it when only after the Decision %s', (_name, edit) => {
		expect(admits(edit()(after))).toBe(true);
	});

	it.each<readonly [string, () => RecordEdit]>([
		['its unit was accepted only after the Decision', () => moved(acceptance(step.more.handbook), 'after', decided())],
		['its unit’s acceptance has no event ID in the archive', () => onEvent(acceptance(step.more.handbook), { eventId: undefined })],
		['its unit’s completion has no event ID in the archive', () => onEvent(['ExecutionStepSucceeded', step.more.handbook.planId], { eventId: undefined })],
		['its proposal has no event ID in the archive', () => onEvent(['EvidenceProposed', step.more.handbook.evidenceId], { eventId: undefined })],
		['the review of its identity has no event ID in the archive', () => onEvent(identified(step.more.handbook), { eventId: undefined })],
		['its identity was reviewed only after the Decision', () => moved(identified(step.more.handbook), 'after', decided())],
		['its admission has no event ID in the archive', () => onEvent(['EvidenceAdmitted', step.more.handbook.evidenceId], { eventId: undefined })]
	])('L17c-7: the reader refuses it when %s', (_name, edit) => {
		expect(admits(edit()(after))).toBe(false);
	});
});
