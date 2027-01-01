import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
	AssuranceAssessmentCompletedPayloadSchema,
	AssuranceAssessmentRequestedPayloadSchema,
	AssuranceAssessmentStartedPayloadSchema,
	AssuranceCriterionEvaluatedPayloadSchema,
	AssuranceEvaluatorSelectedPayloadSchema,
	AssuranceEvidenceRequiredPayloadSchema,
	BaselineAcceptanceCandidateConfirmedPayloadSchema,
	BaselineCreatedPayloadSchema,
	BaselineObjectSchema,
	BaselineSubmittedForReviewPayloadSchema,
	DecisionEffectivePayloadSchema,
	DecisionProposedPayloadSchema,
	DecisionRevokedPayloadSchema,
	PwuStateChangedPayloadSchema,
	PwuTypeDefinedPayloadSchema,
	UndertakingSchema,
	type PwuStateChangedPayload
} from '@janumipwb/rph-contracts';
import { sha256Hex } from '@janumipwb/rph-contracts/hash';
import { baselineAcceptanceCandidateDescriptor } from '@janumipwb/rph-projections';
import { createSqliteDriver, SCHEMA_SQL } from '@janumipwb/rph-persistence';
import { describe, expect, it } from 'vitest';
import { PERSON_DECISION_ARTIFACT_TYPE, withResidualRisks, writePersonDecisionRecord, type PersonDecisionRecord }
	from '../apps/rph-demo/src/lib/server/execution/person-decision-record.js';
import {
	confirmedNativePersonBaselineVerifier,
	nativePersonBaselineVerifier,
	qualifyPersonDecision,
	type TrustedNativePersonBaseline,
	type TrustedPersonDecisionReport,
	type VerifyPersonCandidate
} from '../scripts/phase7/person-decision-reader.js';
import { buildRunReport, MODEL_EXECUTOR_NAME, renderMarkdown, type LaneRows, type RunReport,
	type StoredContent, type StoredEvent, type StoredObject, type StoreRows } from '../scripts/phase7/run-report-core.js';
import { added, allOf, eventAt, moved, onEvent, onPayload, onState, withObject, withoutEvent, type RowsEdit, type Side, type Which } from './phase7-archive-edits.js';
import { putEvents, putObjects } from './phase7-archived-rows.js';
import { accepted as acceptedWork, moveOf, policyWith, proposed as proposedUnit, takenUp } from './phase7-person-judgment.js';

// Synthetic candidate semantics are confined to this fixture. This does not select a product Baseline representation.
const sponsor = { actorId: 'local-sponsor', actorType: 'HUMAN', executionInstanceId: 'jpwb-sponsor-session' } as const;
const operator = { actorId: 'local-professional', actorType: 'HUMAN', executionInstanceId: 'jpwb-workbench-session' } as const;
const model = { actorId: 'model:fixture-executor', actorType: 'AGENT', displayName: MODEL_EXECUTOR_NAME } as const;
const scope = { undertakingId: 'und_01ARZ3NDEKTSV4RRFFQ69G5FAV', pwuId: 'pwu_d79' };
const planId = 'plan_d79';
const stepId = 'step_d79';
const deliveryId = 'art_delivery';
const deliveryVersion = 2;
const deliveryBytes = 'Synthetic accepted delivery content.';
const deliveryHash = 'sha256:' + sha256Hex(deliveryBytes);
const candidateId = 'obj_fixture_candidate';
const baselineId = 'base_01ARZ3NDEKTSV4RRFFQ69G5FAV';
const nativeSelection: TrustedNativePersonBaseline = {
	undertakingId: scope.undertakingId,
	pwuId: scope.pwuId,
	baselineId,
	semanticVersion: 1,
	candidateDescriptor: { fixtureSelection: 'reviewed native test delivery', fixtureVersion: 1 },
	delivery: { artifactId: deliveryId, semanticVersion: deliveryVersion, contentHash: deliveryHash }
};
const decisionId = 'dec_d79';
const privateRationale = 'Synthetic private rationale marker for the report consumer.';
const privateRisks = 'Synthetic private residual risks marker for the report consumer.';
const now = '2026-10-11T00:03:00.000Z';
const accountNames = ['fixture-account'];

type Mode = 'approval' | 'rejection' | 'ordinary' | 'pause' | 'model';
type NativeBaselineFixture = {
	readonly baselineType: 'ARCHITECTURE' | 'RELEASE';
	readonly submittedBeforeJudgment?: boolean;
	readonly confirmation?: boolean;
};

function fixture(mode: Mode, contradictorySatisfied = false, nativeBaseline: boolean | NativeBaselineFixture = false) {
	const nativeOptions = typeof nativeBaseline === 'object' ? nativeBaseline : undefined;
	const decisionType = mode === 'rejection' ? 'REJECTION' : 'APPROVAL';
	const humanIssuer = mode === 'ordinary' ? operator : sponsor;
	const events: StoredEvent[] = [];
	const objects: StoredObject[] = [];
	const content: StoredContent[] = [];
	const retainedBytes = new Map<string, string>();
	const emit = (eventType: string, aggregateType: string, aggregateId: string, payload: Readonly<Record<string, unknown>>,
		actor: StoredEvent['actor'] = operator) => {
		const sequence = events.length + 1;
		const event = { sequence, eventId: 'evt_d79_report_' + sequence, actor, eventType, aggregateType, aggregateId, payload,
			commandId: 'ui-' + sequence, correlationId: 'ui' };
		events.push(event);
		return event;
	};
	const put = (objectType: string, id: string, state: Readonly<Record<string, unknown>>, firstSequence = 0) =>
		objects.push({ id, objectType, state, firstSequence });
	const archiveArtifact = (id: string, artifactType: string, bytes: string, producingPwuId: string,
		producingExecutionAttemptId: string, actor: StoredEvent['actor'], semanticVersion = 1, mediaType = 'application/json') => {
		const contentHash = 'sha256:' + sha256Hex(bytes);
		const byteSize = Buffer.byteLength(bytes, 'utf8');
		const storageKey = 'fixture/' + id;
		const artifact = { artifactType, mediaType, storageProvider: 'jpwb:content-plane', storageKey,
			contentHash, byteSize, producingPwuId, producingExecutionAttemptId, securityClassification: 'unclassified',
			retentionClass: 'retained-by-participation', status: 'recorded' };
		const recorded = emit('ArtifactRecorded', 'ARTIFACT', id, artifact, actor);
		put('ARTIFACT', id, { ...artifact, semanticVersion }, recorded.sequence);
		content.push({ storageKey, contentHash, byteSize, purged: false, actualHash: contentHash, actualSize: byteSize });
		retainedBytes.set(storageKey, bytes);
	};
	const successHop = (unitId: string, plan: string, actor: StoredEvent['actor'], personDecisionId?: string) => emit('PwuStateChanged',
		'PROFESSIONAL_WORK_UNIT', unitId, moveOf('EXECUTING', 'EXECUTING', 'SUCCEEDED', 'UNASSESSED', personDecisionId ? [plan, personDecisionId] : [plan]), actor);
	const accepted = mode !== 'rejection' && mode !== 'pause' || contradictorySatisfied;
	put('PROFESSIONAL_WORK_ARCHITECTURE', 'pwa_d79', { name: 'Synthetic report PWA', publicationStatus: 'PUBLISHED', rootPwuTypeId: 'type_root' });
	put('UNDERTAKING', scope.undertakingId, nativeOptions?.confirmation ? UndertakingSchema.parse({
		id: scope.undertakingId, objectType: 'UNDERTAKING', schemaVersion: 1, semanticVersion: 1, revision: 0,
		lifecycleStatus: 'ACTIVE', createdAt: now, updatedAt: now,
		createdBy: { ...operator, displayName: 'Fixture operator' }, updatedBy: { ...operator, displayName: 'Fixture operator' },
		provenance: { originType: 'HUMAN_DECISION', sourceObjectIds: ['pwa_d79'], sourceEventIds: [] }, tags: [], extensions: [],
		name: 'Synthetic report Undertaking', description: 'Synthetic archive-only scope.', pwaId: 'pwa_d79', pwaVersion: '1',
		instantiationProfile: 'fixture', objective: 'Exercise report reads.', intendedOutputProduct: 'Fixture report.', status: 'ACTIVE'
	}) : { name: 'Synthetic report Undertaking', status: 'ACTIVE' });
	put('PWU_TYPE', 'type_root', { pwaId: 'pwa_d79', workDischarge: 'HUMAN', permittedChildTypeIds: ['type_delivery', 'type_person'] });
	put('PWU_TYPE', 'type_delivery', { pwaId: 'pwa_d79', workDischarge: 'MODEL', permittedChildTypeIds: [] });
	put('PWU_TYPE', 'type_person', { pwaId: 'pwa_d79', pwuKind: 'PRODUCT_BASELINE_PROMOTION', workDischarge: mode === 'model' ? 'MODEL' : 'HUMAN', permittedChildTypeIds: [] });
	put('PROFESSIONAL_WORK_UNIT', 'pwu_root', { title: 'Root', undertakingId: scope.undertakingId, pwuTypeId: 'type_root',
		workLifecycleState: 'EXECUTING', executionState: 'NOT_STARTED', assuranceState: 'UNASSESSED' });
	put('PROFESSIONAL_WORK_UNIT', 'pwu_delivery', { title: 'Delivery', undertakingId: scope.undertakingId,
		parentWorkUnitId: 'pwu_root', pwuTypeId: 'type_delivery', workLifecycleState: 'SATISFIED', executionState: 'SUCCEEDED', assuranceState: 'SATISFIED' });
	put('PROFESSIONAL_WORK_UNIT', scope.pwuId, { title: 'Person decision', undertakingId: scope.undertakingId,
		parentWorkUnitId: 'pwu_root', pwuTypeId: 'type_person', dependencyIds: ['pwu_delivery'], semanticVersion: 1, workLifecycleState: accepted ? 'SATISFIED' : mode === 'pause' ? 'EXECUTING' : 'UNDER_ASSURANCE',
		executionState: mode === 'pause' ? 'RUNNING' : 'SUCCEEDED', assuranceState: accepted ? 'SATISFIED' : mode === 'pause' ? 'UNASSESSED' : 'REJECTED' });
	put('EXECUTION_PLAN', planId, { workUnitId: scope.pwuId, semanticVersion: 1, steps: [{ id: stepId, stepType: mode === 'model' ? 'MODEL_INVOCATION' : 'TRANSFORMATION',
		stepState: mode === 'pause' ? 'WAITING' : 'SUCCEEDED' }] });
	put('EXECUTION_PLAN', 'plan_delivery', { workUnitId: 'pwu_delivery', steps: [{ id: 'step_delivery', stepState: 'SUCCEEDED' }] });
	if (nativeBaseline) emit('PwuTypeDefined', 'PWU_TYPE', 'type_person', PwuTypeDefinedPayloadSchema.parse({
		pwuTypeId: 'type_person', pwaId: 'pwa_d79', pwuKind: 'PRODUCT_BASELINE_PROMOTION'
	}));
	// An archive holds each unit’s states in its events: they begin at its proposal.
	for (const [pwuId, pwuTypeId, pwuKind, title] of [['pwu_delivery', 'type_delivery', 'REQUIREMENT_DEFINITION', 'Delivery'],
		[scope.pwuId, 'type_person', 'PRODUCT_BASELINE_PROMOTION', 'Person decision']] as const) {
		proposedUnit<StoredEvent['actor']>(emit, pwuId, title, operator, { pwuTypeId, pwuKind, parentWorkUnitId: 'pwu_root' });
	}
	takenUp<StoredEvent['actor']>(emit, { pwuId: 'pwu_delivery', planId: 'plan_delivery', stepId: 'step_delivery' }, model);
	archiveArtifact(deliveryId, 'work-product', deliveryBytes, 'pwu_delivery', 'step_delivery#1', model, deliveryVersion, 'text/plain');
	emit('ExecutionStepSucceeded', 'EXECUTION_PLAN', 'plan_delivery', { executionStepId: 'step_delivery', executionAttemptId: 'attempt_delivery',
		outputArtifactIds: [deliveryId], proposedEvidenceIds: [], detectedAssumptionIds: [], resultingExecutionState: 'SUCCEEDED',
		executionProvenance: { executedBy: model } }, model);
	successHop('pwu_delivery', 'plan_delivery', model);
	acceptedWork<StoredEvent['actor']>(emit, 'pwu_delivery', operator);
	if (nativeBaseline) {
		const baselineType = nativeOptions?.baselineType ?? 'RELEASE';
		const archivedStatus = nativeOptions?.submittedBeforeJudgment ? 'UNDER_REVIEW' : 'CANDIDATE';
		const birth = emit('BaselineCreated', 'BASELINE', baselineId, BaselineCreatedPayloadSchema.parse({
			baselineType, itemObjectIds: [deliveryId], status: 'CANDIDATE'
		}), sponsor);
		const creator = { ...sponsor, displayName: 'Fixture Baseline author' };
		put('BASELINE', baselineId, BaselineObjectSchema.parse({
			id: baselineId, objectType: 'BASELINE', schemaVersion: 1, semanticVersion: 1,
			revision: nativeOptions?.submittedBeforeJudgment ? 1 : 0,
			lifecycleStatus: archivedStatus, createdAt: now, updatedAt: now, createdBy: creator, updatedBy: creator,
			provenance: { originType: 'HUMAN_DECISION', sourceObjectIds: [deliveryId], sourceEventIds: [] },
			tags: [], extensions: [], baselineType, purpose: 'Fixture verified delivery', scope: 'undertaking',
			itemObjectVersions: [{ objectId: deliveryId, semanticVersion: deliveryVersion }],
			assuranceAssessmentIds: [], promotionDecisionId: '', status: archivedStatus
		}), birth.sequence);
	}
	const confirmation = nativeOptions?.confirmation ? emit('BaselineAcceptanceCandidateConfirmed', 'PROFESSIONAL_WORK_UNIT',
		scope.pwuId, BaselineAcceptanceCandidateConfirmedPayloadSchema.parse({
			undertakingId: scope.undertakingId, undertakingSemanticVersion: 1, pwuId: scope.pwuId, pwuSemanticVersion: 1,
			baselineId, baselineSemanticVersion: 1, deliveryArtifactId: deliveryId, deliveryArtifactSemanticVersion: deliveryVersion,
			deliveryContentHash: deliveryHash
		}), sponsor) : undefined;
	if (nativeOptions?.submittedBeforeJudgment)
		emit('BaselineSubmittedForReview', 'BASELINE', baselineId, BaselineSubmittedForReviewPayloadSchema.parse({ status: 'UNDER_REVIEW' }));
	takenUp<StoredEvent['actor']>(emit, { pwuId: scope.pwuId, planId, stepId }, humanIssuer);
	const record: PersonDecisionRecord = { schemaVersion: 1, undertakingId: scope.undertakingId, pwuId: scope.pwuId, planId, stepId,
		executionAttemptId: 'attempt_d79', attemptKey: stepId + '#1', decisionId,
		candidate: confirmation ? baselineAcceptanceCandidateDescriptor({ eventId: confirmation.eventId, eventIndex: confirmation.sequence - 1,
			payload: BaselineAcceptanceCandidateConfirmedPayloadSchema.parse(confirmation.payload) }) :
			nativeBaseline ? nativeSelection.candidateDescriptor : { fixtureCandidateId: candidateId, fixtureVersion: 3 },
		delivery: { artifactId: deliveryId, semanticVersion: deliveryVersion, contentHash: deliveryHash } };
	let successEventId: string | undefined;
	if (mode === 'pause') emit('ExecutionStepWaiting', 'EXECUTION_PLAN', planId, { stepId, stepState: 'WAITING', waitReason: 'A person must decide' }, humanIssuer);
	else {
		const performed = mode === 'approval' || mode === 'rejection';
		if (performed) {
			const selected = nativeBaseline ? baselineId : candidateId;
			const subjectObjectIds = [scope.pwuId, planId, deliveryId, selected];
			const subjectSemanticVersions = { [scope.pwuId]: 1, [planId]: 1, [deliveryId]: deliveryVersion, [selected]: nativeBaseline ? 1 : 3 };
			const decision = { decisionType, subjectObjectIds, selectedOption: decisionType === 'APPROVAL' ? 'ACCEPT' : 'REJECT',
				rationale: withResidualRisks(privateRationale, privateRisks) };
			const proposed = emit('DecisionProposed', 'DECISION', decisionId, { ...decision,
				authority: { ...sponsor, displayName: 'Fixture sponsor' }, status: 'PROPOSED' }, sponsor);
			emit('DecisionEffective', 'DECISION', decisionId, { ...decision, decisionId, subjectSemanticVersions, effectiveAt: now }, sponsor);
			put('DECISION', decisionId, { ...decision, authority: sponsor, status: 'EFFECTIVE', subjectSemanticVersions }, proposed.sequence);
		}
		const artifactId = 'art_d79_result';
		const actor = mode === 'model' ? model : humanIssuer;
		archiveArtifact(artifactId, performed ? PERSON_DECISION_ARTIFACT_TYPE : mode === 'model' ? 'work-product' : 'document',
			performed ? writePersonDecisionRecord(record) : 'Synthetic ordinary work.', scope.pwuId, record.attemptKey, actor);
		const succeeded = emit('ExecutionStepSucceeded', 'EXECUTION_PLAN', planId, { executionStepId: stepId,
			executionAttemptId: record.executionAttemptId, outputArtifactIds: [artifactId], proposedEvidenceIds: [], detectedAssumptionIds: [],
			resultingExecutionState: 'SUCCEEDED', executionProvenance: {
				...(performed ? { originType: 'HUMAN_DECISION', producingExecutionAttemptId: record.attemptKey } : {}),
				executedBy: { ...actor, displayName: mode === 'model' ? MODEL_EXECUTOR_NAME : 'Fixture professional' }
			},
			...(performed ? { structuredResult: { personDecision: record } } : {}) }, actor);
		successEventId = succeeded.eventId;
		successHop(scope.pwuId, planId, actor, performed ? decisionId : undefined);
		if (mode === 'model') put('MODEL_EXCHANGE', 'mex_d79_model', { plane: 'EXECUTION', subjectObjectId: scope.pwuId,
			disposition: 'ACCEPTED', parseOutcome: { outcome: 'PARSED', detail: '' } });
	}
	const lane: LaneRows = { run: { mode: 'dry', half: 'B', authoring: { pwaId: 'pwa_d79' },
		units: [{ order: 1, slug: 'root', unitId: 'pwu_root' }, { order: 2, slug: 'delivery', unitId: 'pwu_delivery' },
			{ order: 3, slug: 'person-decision', unitId: scope.pwuId, beginExecute: { status: 200, envelopeType: mode === 'pause' ? 'failure' : 'success', timedOutAfterMs: null },
				...(mode === 'rejection' ? { signOff: { offered: true, recordAssurance: { status: 200, envelopeType: 'failure' }, markSatisfied: null } } : {}) }],
		end: mode === 'pause' ? { reason: 'paused-for-person', detail: 'The person step is waiting for a decision.' } : { reason: 'complete' } },
		boot: { startedAt: now, overlay: { JPWB_DEMO_DB: 'fixture/demo.sqlite' } }, posts: [], actions: [],
		archives: [], archiveRead: '06-final', problems: [] };
	const rows: StoreRows = { objects, events, content };
	return { rows, lane, successEventId, record, emit, archiveArtifact, successHop, retainedBytes };
}
const verifyFixtureCandidate: VerifyPersonCandidate = ({ record, candidateId: decidedOn, subjectVersions }) =>
	record.candidate.fixtureCandidateId === candidateId && record.candidate.fixtureVersion === 3 &&
	Object.keys(record.candidate).length === 2 && decidedOn === candidateId && subjectVersions[candidateId] === 3 &&
	record.delivery.artifactId === deliveryId && record.delivery.semanticVersion === deliveryVersion && record.delivery.contentHash === deliveryHash;
const personExecution = { sponsor, verifyCandidate: verifyFixtureCandidate };
const reportOf = (f: ReturnType<typeof fixture>, supplied = personExecution) =>
	buildRunReport(f.rows, f.lane, { accountNames, personExecution: supplied });
/**
 * What a report with no verification at all says, as one whose verification failed would say it: the first had no sponsor to check a Decision against, the second
 * could not prove the Decision, and in all else the two are one.
 */
const asUnproved = (output: string) => output.replaceAll('this report was given no sponsor to check a person’s Decision against, as only the report of a ' +
	'continued run is', 'the report could not prove from the archive that the sponsor’s Decision completed its step');
function cell(report: RunReport, stage: string, row = 'person-decision') {
	const found = report.matrix.find((item) => item.stage === stage && item.row === row);
	if (found === undefined) throw new Error('The synthetic report has no stage ' + stage + ' cell for ' + row);
	return found;
}
function personHandCompletions(report: RunReport) {
	const act = report.audit.acts.find((item) => item.act === 'completeStep');
	if (act === undefined) throw new Error('The synthetic report has no completeStep audit');
	return act.found.filter((finding) => finding.unit === 'person-decision');
}

// Red-first: install the shared qualifier support and this file on b20e0e56 before applying 02-consumer.patch.
describe('D79 performed HUMAN report consumer', () => {
	it('RED FIRST — one verified approval drives stage 3, stage 7 and the exact hand-completion audit through buildRunReport', () => {
		const f = fixture('approval');
		expect(qualifyPersonDecision(f.rows, f.successEventId!, scope, sponsor, verifyFixtureCandidate)?.decisionType,
			'arrangement: the shared archive qualifier must actually verify the synthetic completion').toBe('APPROVAL');
		const { report } = reportOf(f);
		expect.soft(cell(report, '3').value).toBe('as intended');
		expect.soft(cell(report, '3').registerIds).not.toContain('REG-F-505');
		expect.soft(cell(report, '3').basis.join('\n')).toContain('effective APPROVAL Decision');
		// The archive ends at the Decision: its unit reads SATISFIED, and no sign-off of the sponsor's is recorded.
		expect.soft(cell(report, '7').value).toBeNull();
		expect.soft(cell(report, '7').basis.join('\n')).toContain('effective HUMAN APPROVAL');
		expect.soft(cell(report, '7').basis.join('\n')).toContain('does not establish the sponsor’s Record Assurance and Mark Satisfied');
		expect.soft(personHandCompletions(report)).toEqual([]);
		const output = JSON.stringify(report) + renderMarkdown(report);
		expect.soft(output).not.toContain(privateRationale);
		expect.soft(output).not.toContain(privateRisks);
		expect.soft(output).not.toContain(deliveryBytes);
		expect(output).not.toContain('fixtureCandidateId');
	});

	it('RED FIRST — a lawful rejection is performed execution without positive satisfaction or Baseline progression', () => {
		const f = fixture('rejection');
		expect(qualifyPersonDecision(f.rows, f.successEventId!, scope, sponsor, verifyFixtureCandidate)?.decisionType).toBe('REJECTION');
		const { report } = reportOf(f);
		expect.soft(cell(report, '3').value).toBe('as intended');
		expect.soft(cell(report, '3').basis.join('\n')).toContain('supplies no positive satisfaction or Baseline progression');
		expect.soft(cell(report, '7').value).not.toBe('as intended');
		expect.soft(cell(report, '7').registerIds).not.toContain('REG-F-505');
		expect.soft(cell(report, '7').basis.join('\n')).toContain('lifecycle UNDER_ASSURANCE, assurance REJECTED, step SUCCEEDED; effective HUMAN REJECTION');
		expect(personHandCompletions(report)).toEqual([]);
	});

	it('RED FIRST — contradictory SATISFIED axes remain recorded but the effective rejection cannot substantiate positive completion', () => {
		const { report } = reportOf(fixture('rejection', true));
		expect.soft(cell(report, '3').value).toBe('as intended');
		expect.soft(cell(report, '7').value).toBeNull();
		expect.soft(cell(report, '7').basis.join('\n')).toContain('lifecycle SATISFIED, assurance SATISFIED, step SUCCEEDED; effective HUMAN REJECTION');
		expect(cell(report, '7').basis.join('\n')).toContain('require independent evidence');
	});

	it.each(['attempt', 'plan'] as const)('RED FIRST — an earlier verified completion cannot credit a later ordinary %s', (later) => {
		const f = fixture('approval');
		expect(qualifyPersonDecision(f.rows, f.successEventId!, scope, sponsor, verifyFixtureCandidate)).toBeDefined();
		const nextPlan = later === 'plan' ? 'plan_d79_later' : planId;
		const nextAttempt = later === 'plan' ? stepId + '#1' : stepId + '#2';
		if (later === 'plan') (f.rows.objects as StoredObject[]).push({ id: nextPlan, objectType: 'EXECUTION_PLAN', firstSequence: 999,
			state: { workUnitId: scope.pwuId, steps: [{ id: stepId, stepState: 'SUCCEEDED' }] } });
		f.emit('ExecutionStepStarted', 'EXECUTION_PLAN', nextPlan, { stepId, stepState: 'RUNNING' }, operator);
		f.archiveArtifact('art_later_ordinary', 'document', 'Synthetic later ordinary work.', scope.pwuId, nextAttempt, operator);
		const laterSuccess = f.emit('ExecutionStepSucceeded', 'EXECUTION_PLAN', nextPlan, { executionStepId: stepId,
			executionAttemptId: 'attempt_d79_later', outputArtifactIds: ['art_later_ordinary'], proposedEvidenceIds: [], detectedAssumptionIds: [],
			resultingExecutionState: 'SUCCEEDED', executionProvenance: { executedBy: operator } }, operator);
		f.successHop(scope.pwuId, nextPlan, operator);
		const { report } = reportOf(f);
		for (const stage of ['3', '7'])
			expect.soft(cell(report, stage)).toMatchObject({ value: 'broke', registerIds: [], basis: expect.arrayContaining([
				expect.stringContaining('the report could not prove from the archive that the sponsor’s Decision completed its step: nothing is credited')]) as unknown });
		const first = f.rows.events.find((event) => event.eventId === f.successEventId)!;
		expect(personHandCompletions(report).map((finding) => finding.sequence)).toEqual([...(later === 'plan' ? [first.sequence] : []), laterSuccess.sequence]);
	});

	it('CONTROL — a genuine pause has no qualified completion and receives no performed or accepted progression credit', () => {
		const f = fixture('pause');
		expect(f.successEventId).toBeUndefined();
		const { report } = reportOf(f);
		expect.soft(report.run.endReason).toBe('paused-for-person');
		expect.soft(report.run.paused).toBe('The person step is waiting for a decision.');
		expect.soft(cell(report, '3').value).not.toBe('as intended');
		expect.soft(cell(report, '7').value).not.toBe('as intended');
		expect.soft(cell(report, '3').basis.join('\n')).not.toContain('effective APPROVAL Decision');
		expect(personHandCompletions(report)).toEqual([]);
	});

	it('CONTROL — absent verification preserves the complete legacy output byte for byte, including ordinary HUMAN and MODEL reports', () => {
		for (const mode of ['approval', 'ordinary', 'model'] as const) {
			const f = fixture(mode);
			const before = buildRunReport(f.rows, f.lane, { accountNames });
			const denied = reportOf(f, { sponsor, verifyCandidate: () => false });
			expect.soft(JSON.stringify(denied)).toBe(asUnproved(JSON.stringify(before)));
			expect.soft(renderMarkdown(denied.report)).toBe(asUnproved(renderMarkdown(before.report)));
			if (mode !== 'approval') expect.soft(JSON.stringify(reportOf(f))).toBe(asUnproved(JSON.stringify(before)));
		}
	});

	it('preserves the unqualified report when the candidate verifier raises a diagnostic', () => {
		const f = fixture('approval');
		const diagnostic = 'Synthetic candidate verifier diagnostic';
		const unqualified = buildRunReport(f.rows, f.lane, { accountNames });
		let checked = false;
		const result = reportOf(f, { sponsor, verifyCandidate: () => {
			checked = true;
			throw new Error(diagnostic);
		} });
		expect(checked).toBe(true);
		const json = JSON.stringify(result);
		const markdown = renderMarkdown(result.report);
		expect(json).toBe(asUnproved(JSON.stringify(unqualified)));
		expect(markdown).toBe(asUnproved(renderMarkdown(unqualified.report)));
		expect(json + markdown).not.toContain(diagnostic);
	});

	it('CONTROL — missing retained evidence gives the same complete report as the unqualified legacy path', () => {
		const f = fixture('approval');
		const missing = { ...f, rows: { ...f.rows, content: null } };
		expect(qualifyPersonDecision(missing.rows, f.successEventId!, scope, sponsor, verifyFixtureCandidate)).toBeUndefined();
		expect(JSON.stringify(reportOf(missing))).toBe(asUnproved(JSON.stringify(buildRunReport(missing.rows, missing.lane, { accountNames }))));
	});
});

it('does not count a qualified native Decision carrier as a model floor subject', () => {
	const f = fixture('approval');
	const report = reportOf(f).report;
	expect(cell(report, '4').value).toBe('not reached');
	expect(cell(report, '5a').value).toBe('not reached');
	expect(cell(report, '5a').basis).toContain('the HUMAN judgment named no result subject to the model floor');

	const unqualified = buildRunReport(f.rows, f.lane, { accountNames }).report;
	expect(cell(unqualified, '5a').value).toBe('broke');
});


describe('D79 archived person-step composition', () => {
	it.each(['current', 'retired before completion', 'retired after completion', 'born after completion'] as const)(
		'reads a %s child at the exact completion boundary', (status) => {
			const f = fixture('approval');
			const success = f.rows.events.find((event) => event.eventId === f.successEventId)!;
			const judging = f.rows.events.find((event) => event.eventType === 'PwuShapingStarted' && event.aggregateId === scope.pwuId)!;
			const child = 'pwu_archived_child';
			const successor = 'pwu_archived_successor';
			const retired = status === 'retired before completion' || status === 'retired after completion';
			const childRow: StoredObject = {
				objectType: 'PROFESSIONAL_WORK_UNIT', id: child,
				firstSequence: status === 'born after completion' ? success.sequence + 5 : 1,
				state: {
					undertakingId: scope.undertakingId, pwuTypeId: 'type_delivery', title: 'Earlier child',
					parentWorkUnitId: scope.pwuId, workLifecycleState: retired ? 'SUPERSEDED' : 'PROPOSED',
					...(retired ? { supersedingWorkUnitId: successor } : {})
				}
			};
			const replacement: StoredObject = {
				objectType: 'PROFESSIONAL_WORK_UNIT', id: successor, firstSequence: 1,
				state: { undertakingId: scope.undertakingId, pwuTypeId: 'type_delivery', title: 'Child replacement',
					parentWorkUnitId: 'pwu_root', workLifecycleState: 'PROPOSED' }
			};
			const superseded: StoredEvent = {
				sequence: status === 'retired after completion' ? success.sequence + 2 : judging.sequence - 0.5,
				eventId: 'evt_archived_person_child_superseded', eventType: 'PwuSuperseded',
				aggregateType: 'PROFESSIONAL_WORK_UNIT', aggregateId: child, commandId: null, actor: operator,
				payload: { supersedingWorkUnitId: successor, workLifecycleState: 'SUPERSEDED' }
			};
			// Insert a historical event beside the judgment, and not among its acts.
			const events = retired ? [...f.rows.events, superseded].sort((a, b) => a.sequence - b.sequence)
				.map((event, index) => ({ ...event, sequence: index + 1 })) : f.rows.events;
			const scenario = { ...f, rows: { ...f.rows, events,
				objects: [...f.rows.objects, childRow, ...(retired ? [replacement] : [])] } };
			const legacy = buildRunReport(scenario.rows, scenario.lane, { accountNames });
			const refused = reportOf(scenario, { sponsor, verifyCandidate: () => false });
			expect(JSON.stringify(refused)).toBe(asUnproved(JSON.stringify(legacy)));
			const expected = status === 'retired before completion' || status === 'born after completion';
			const report = reportOf(scenario).report;
			expect(cell(report, '3').basis.some((line) => line.includes('performed its effective APPROVAL Decision'))).toBe(expected);
			expect(personHandCompletions(report).length === 0).toBe(expected);
		}
	);
});

type BaselineSignoffHistory = {
	readonly noReceipts?: true;
	readonly completionIssuer?: 'operator';
	readonly fold?: 'missing' | 'no citation' | 'different assessment' | 'operator';
	readonly mark?: 'missing' | 'operator' | 'different sponsor session' | 'before fold';
	readonly policy?: 'other';
	readonly subjectVersion?: 'different';
	readonly independence?: 'unverified';
	readonly evaluatorSelection?: 'missing';
	readonly start?: 'missing' | 'operator';
	readonly revocation?: 'after mark' | 'unrelated after mark';
	readonly sameStateUpdate?: 'under assurance' | 'after mark';
};

function baselineAcceptanceFixture(
	history: BaselineSignoffHistory = {},
	nativeBaseline: boolean | NativeBaselineFixture = false
) {
	const f = fixture('approval', false, nativeBaseline);
	const baselineKind = 'PRODUCT_BASELINE_PROMOTION';
	const objects = f.rows.objects.map((object) => {
		if (object.id === scope.pwuId)
			return { ...object, state: { ...object.state, pwuKind: baselineKind } };
		if (object.id === 'type_person')
			return { ...object, state: { ...object.state, pwuKind: baselineKind, requiredAssurancePolicyIds: ['pol_baseline_promotion'] } };
		if (object.id === decisionId && history.revocation === 'after mark')
			return { ...object, state: { ...object.state, status: 'REVOKED' } };
		return object;
	});
	const scenario = { ...f, rows: { ...f.rows, objects } };
	if (history.noReceipts) return scenario;

	const assessmentId = 'asm_fixture_baseline_signoff';
	const assurancePolicyId = history.policy === 'other' ? 'pol_fitness_for_purpose' : 'pol_baseline_promotion';
	const assessmentType = 'ASSURANCE_ASSESSMENT';
	const subjects = { subjectObjectIds: [scope.pwuId], subjectSemanticVersions: { [scope.pwuId]: history.subjectVersion === 'different' ? 2 : 1 } };
	const nativeAssessment = { assessmentId, assurancePolicyId, ...subjects };
	const evaluator = { ...sponsor, displayName: 'Fixture sponsor' };
	f.emit('AssurancePolicyCreated', 'ASSURANCE_POLICY', assurancePolicyId, policyWith(assurancePolicyId, 'BP-01'));
	f.emit('AssurancePolicyActivated', 'ASSURANCE_POLICY', assurancePolicyId, { policyId: assurancePolicyId });
	const requested = f.emit('AssuranceAssessmentRequested', assessmentType, assessmentId,
		AssuranceAssessmentRequestedPayloadSchema.parse({ ...nativeAssessment, policySemanticVersion: 1, claimIds: [] }), sponsor);
	f.emit('AssuranceEvidenceRequired', assessmentType, assessmentId,
		AssuranceEvidenceRequiredPayloadSchema.parse({ assessmentId, assurancePolicyId, requiredEvidenceIds: [] }), sponsor);
	if (history.evaluatorSelection !== 'missing') {
		f.emit('AssuranceEvaluatorSelected', assessmentType, assessmentId,
			AssuranceEvaluatorSelectedPayloadSchema.parse({ assessmentId, evaluator, independenceRequirement: 'HUMAN' }), sponsor);
	}
	if (history.start !== 'missing') {
		f.emit('AssuranceAssessmentStarted', assessmentType, assessmentId,
			AssuranceAssessmentStartedPayloadSchema.parse({ ...nativeAssessment, policyVersion: '1.0.0', claimIds: [] }),
			history.start === 'operator' ? operator : sponsor);
	}
	f.emit('AssuranceCriterionEvaluated', assessmentType, assessmentId,
		AssuranceCriterionEvaluatedPayloadSchema.parse({ assessmentId, criterionId: 'BP-01', result: 'MET' }), sponsor);
	f.emit('AssuranceAssessmentCompleted', assessmentType, assessmentId,
		AssuranceAssessmentCompletedPayloadSchema.parse({
			...nativeAssessment, policyVersion: '1.0.0', disposition: 'SATISFIED', evidenceConsideredIds: [],
			observationIds: [], residualUncertainty: [], recommendedControlActions: [],
			validatorId: 'fixture.human-signoff', validatorVersion: '1',
			...(history.independence === 'unverified' ? {} : { independenceResult: 'VERIFIED' })
		}), history.completionIssuer === 'operator' ? operator : sponsor);
	objects.push({ id: assessmentId, objectType: assessmentType, firstSequence: requested.sequence,
		state: { id: assessmentId, objectType: assessmentType, assurancePolicyId, policyVersion: '1.0.0',
			...subjects, assessmentState: 'SATISFIED', evaluator } });

	const pwuHop = (
		previousState: PwuStateChangedPayload['previousState'], newState: PwuStateChangedPayload['newState'],
		assuranceState: PwuStateChangedPayload['assuranceState'], supportingObjectIds: readonly string[],
		actor: StoredEvent['actor'] = sponsor, shapeIntegrityState: PwuStateChangedPayload['shapeIntegrityState'] = 'PRESERVED'
	) => f.emit('PwuStateChanged', 'PROFESSIONAL_WORK_UNIT', scope.pwuId, PwuStateChangedPayloadSchema.parse({
		previousState, newState, assuranceState, supportingObjectIds, executionState: 'SUCCEEDED',
		shapeIntegrityState, reasonCode: 'CONTROLLER'
	}), actor);
	pwuHop('EXECUTING', 'EVIDENCE_PENDING', 'EVIDENCE_REQUIRED', []);
	pwuHop('EVIDENCE_PENDING', 'UNDER_ASSURANCE', 'READY_FOR_ASSESSMENT', []);
	pwuHop('UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'ASSESSING', [assessmentId]);

	const markIssuer = history.mark === 'operator' ? operator : history.mark === 'different sponsor session'
		? { ...sponsor, executionInstanceId: 'another-sponsor-session' } : sponsor;
	const mark = () => pwuHop('UNDER_ASSURANCE', 'SATISFIED', 'SATISFIED', [], markIssuer);
	if (history.mark === 'before fold') mark();
	if (history.fold !== 'missing') {
		const citations = history.fold === 'no citation' ? [] :
			history.fold === 'different assessment' ? ['asm_other_fixture'] : [assessmentId];
		pwuHop('UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SATISFIED', citations, history.fold === 'operator' ? operator : sponsor);
	}
	const revoke = (id: string) => f.emit('DecisionRevoked', 'DECISION', id, DecisionRevokedPayloadSchema.parse({
		revocationRationale: 'The fixture sponsor withdrew this approval.', status: 'REVOKED'
	}), sponsor);
	if (history.sameStateUpdate === 'under assurance')
		pwuHop('UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SATISFIED', [], operator, 'AT_RISK');
	if (history.mark !== 'missing' && history.mark !== 'before fold') mark();
	if (history.sameStateUpdate === 'after mark')
		pwuHop('SATISFIED', 'SATISFIED', 'SATISFIED', [], operator, 'AT_RISK');
	if (history.revocation === 'after mark') revoke(decisionId);
	if (history.revocation === 'unrelated after mark') {
		const unrelatedId = 'dec_fixture_unrelated';
		const other = { decisionType: 'APPROVAL', subjectObjectIds: ['pwu_root'],
			selectedOption: 'ACCEPT', rationale: 'A separate synthetic judgment.' };
		const versions = { pwu_root: 1 };
		const authority = { ...sponsor, displayName: 'Fixture sponsor' };
		const proposed = f.emit('DecisionProposed', 'DECISION', unrelatedId,
			DecisionProposedPayloadSchema.parse({ ...other, authority, status: 'PROPOSED' }), sponsor);
		f.emit('DecisionEffective', 'DECISION', unrelatedId, DecisionEffectivePayloadSchema.parse({
			...other, decisionId: unrelatedId, subjectSemanticVersions: versions, effectiveAt: now
		}), sponsor);
		revoke(unrelatedId);
		objects.push({ id: unrelatedId, objectType: 'DECISION', firstSequence: proposed.sequence,
			state: { ...other, authority, subjectSemanticVersions: versions, status: 'REVOKED' } });
	}
	return scenario;
}

function withCompletedPeers(f: ReturnType<typeof baselineAcceptanceFixture>) {
	const objects = f.rows.objects.map((object) => object.id === 'pwu_root' ? {
		...object, state: { ...object.state, workLifecycleState: 'SATISFIED', assuranceState: 'SATISFIED', executionState: 'SUCCEEDED' }
	} : object);
	objects.push({ id: 'plan_fixture_root', objectType: 'EXECUTION_PLAN', firstSequence: 0,
		state: { workUnitId: 'pwu_root', steps: [{ id: 'step_fixture_root', stepType: 'TRANSFORMATION', stepState: 'SUCCEEDED' }] } });
	objects.push({ id: 'mex_fixture_delivery', objectType: 'MODEL_EXCHANGE', firstSequence: 0,
		state: { plane: 'EXECUTION', subjectObjectId: 'pwu_delivery', disposition: 'ACCEPTED',
			parseOutcome: { outcome: 'PARSED', detail: '' } } });
	return { ...f, rows: { ...f.rows, objects } };
}

describe('D79 native Baseline report evidence', () => {
	function nativeReport(f: ReturnType<typeof baselineAcceptanceFixture>, trusted?: TrustedPersonDecisionReport, continued = false) {
		const fixtureRoot = mkdtempSync(join(tmpdir(), 'd79-'));
		const run = join(fixtureRoot, 'current');
		try {
			const lane = join(run, 'lane');
			const archive = join(lane, 'archive', '06-final');
			mkdirSync(archive, { recursive: true });
			const recordFile = join(archive, 'demo.sqlite');
			const contentFile = join(archive, 'demo.sqlite.content.sqlite');
			const records = createSqliteDriver(recordFile);
			try {
				records.exec(SCHEMA_SQL);
				putObjects(records, f.rows.objects, now);
				putEvents(records, f.rows.events, now);
				records.exec('PRAGMA journal_mode = DELETE');
			} finally {
				records.close();
			}
			const content = createSqliteDriver(contentFile);
			try {
				content.exec('CREATE TABLE artifact_content (storage_key TEXT PRIMARY KEY, content_hash TEXT NOT NULL, ' +
					'byte_size INTEGER NOT NULL, purged INTEGER NOT NULL, bytes TEXT)');
				const put = content.prepare('INSERT INTO artifact_content VALUES (?,?,?,?,?)');
				for (const row of f.rows.content ?? []) put.run(row.storageKey, row.contentHash, row.byteSize,
					row.purged ? 1 : 0, f.retainedBytes.get(row.storageKey) ?? null);
				content.exec('PRAGMA journal_mode = DELETE');
			} finally {
				content.close();
			}
			for (const [name, bytes] of [['run.json', JSON.stringify(f.lane.run)], ['boot.json', JSON.stringify(f.lane.boot)], ['posts.jsonl', '']] as const)
				writeFileSync(join(lane, name), bytes);
			if (continued) {
				const predecessor = join(fixtureRoot, 'predecessor');
				const inherited = join(lane, 'archive', '00-inherited');
				const final = join(predecessor, 'lane', 'archive', '06-final');
				for (const target of [inherited, final]) mkdirSync(target, { recursive: true });
				const files = [recordFile, contentFile].map((file, i) => ({
					path: i === 0 ? 'demo.sqlite' : 'demo.sqlite.content.sqlite',
					sha256: createHash('sha256').update(readFileSync(file)).digest('hex')
				}));
				const introspect = JSON.stringify({ fixture: 'synthetic-native-confirmation' });
				for (const target of [inherited, final]) {
					copyFileSync(recordFile, join(target, 'demo.sqlite'));
					copyFileSync(contentFile, join(target, 'demo.sqlite.content.sqlite'));
					writeFileSync(join(target, 'introspect.json'), introspect);
					writeFileSync(join(target, 'checks.json'), JSON.stringify({ archivedFiles: files,
						introspectSha256: createHash('sha256').update(introspect).digest('hex') }));
				}
				const end = { reason: 'paused-for-person', at: now };
				writeFileSync(join(predecessor, 'lane', 'run.json'), JSON.stringify({ end }));
				writeFileSync(join(predecessor, 'lane', 'boot.json'), JSON.stringify({ startedAt: now }));
				writeFileSync(join(lane, 'continues.json'), JSON.stringify({ version: 1, predecessor: { runFolder: predecessor, end },
					pwaId: 'pwa_d79', undertakingId: scope.undertakingId,
					files: files.map((file) => ({ ...file, verification: 'recorded' })) }));
				writeFileSync(join(lane, 'boot.json'), JSON.stringify({ ...(f.lane.boot as object), continuation: {
					predecessorId: 'predecessor', pwaId: 'pwa_d79', undertakingId: scope.undertakingId,
					inheritedEventCutoff: { eventCount: f.rows.events.length, lastEventId: f.rows.events.at(-1)!.eventId }
				} }));
			}
			const archiveDigests = () => [recordFile, contentFile].map((file) => createHash('sha256').update(readFileSync(file)).digest('hex'));
			const archivedDigests = archiveDigests();
			const entry = new URL('../scripts/phase7/run-report.ts', import.meta.url).href;
			const call = [
				`import { main } from ${JSON.stringify(entry)};`,
				`process.exitCode = main(${JSON.stringify([run])}, (text) => process.stdout.write(text), ${JSON.stringify(accountNames)}, ${JSON.stringify(trusted)});`
			].join('\n');
			const result = spawnSync('bun', ['--eval', call], { encoding: 'utf8', timeout: 120_000 });
			expect(result.status, result.stdout + result.stderr).toBe(0);
			expect(archiveDigests()).toEqual(archivedDigests);
			const output = (file: string) => readFileSync(join(lane, 'report', file), 'utf8');
			return { report: JSON.parse(output('report.json')) as RunReport, markdown: output('report.md'),
				manifest: output('command-manifest.json'), excluded: output('command-manifest.excluded.json') };
		} finally {
			rmSync(fixtureRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
		}
	}

	const recordedScope = { sponsor, undertakingId: scope.undertakingId, undertakingSemanticVersion: 1 };
	const confirmedFixture = () => baselineAcceptanceFixture({}, { baselineType: 'RELEASE', confirmation: true });
	const recordedReport = (f: ReturnType<typeof baselineAcceptanceFixture>) => reportOf(f, {
		sponsor, verifyCandidate: confirmedNativePersonBaselineVerifier(f.rows, recordedScope)
	});

	it('D79 recorded confirmation — normal continued archive entry credits the exact pre-Decision native receipt without supplied selection', () => {
		const f = confirmedFixture();
		expect(qualifyPersonDecision(f.rows, f.successEventId!, scope, sponsor,
			confirmedNativePersonBaselineVerifier(f.rows, recordedScope))?.baselineSignoffVerified).toBe(true);
		const fresh = nativeReport(f);
		expect(cell(fresh.report, '3').basis.join('\n')).not.toContain('effective APPROVAL Decision');
		const continued = nativeReport(f, undefined, true);
		expect(cell(continued.report, '3').basis.join('\n')).toContain('effective APPROVAL Decision');
		expect(cell(continued.report, '7').value).toBe('as intended');
		expect(JSON.stringify(continued)).not.toContain('confirmationEventId');
		expect(JSON.stringify(continued)).not.toContain(privateRationale);
	});

	it('D79 recorded confirmation — a supplied carrier descriptor without a native receipt gives no production credit', () => {
		const f = baselineAcceptanceFixture({}, true);
		expect(cell(recordedReport(f).report, '3').basis.join('\n')).not.toContain('effective APPROVAL Decision');
	});

	it.each(['foreign issuer', 'different invocation', 'foreign Undertaking', 'stale PWU version', 'malformed receipt'] as const)(
		'D79 recorded confirmation — the latest pre-choice %s withholds without older fallback', (scenario) => {
			const f = confirmedFixture();
			const original = f.rows.events.find((event) => event.eventType === 'BaselineAcceptanceCandidateConfirmed')!;
			const bad: StoredEvent = { ...original, eventId: 'evt_bad_confirmation', commandId: 'ui-bad-confirmation',
				actor: scenario === 'foreign issuer' ? operator : scenario === 'different invocation' ? { ...sponsor, executionInstanceId: 'other-session' } : sponsor,
				payload: scenario === 'malformed receipt' ? {} : { ...original.payload,
					...(scenario === 'foreign Undertaking' ? { undertakingId: 'und_foreign' } : {}),
					...(scenario === 'stale PWU version' ? { pwuSemanticVersion: 2 } : {}) } };
			const at = f.rows.events.findIndex((event) => event.eventType === 'PwuShapingStarted' && event.aggregateId === scope.pwuId);
			const events = [...f.rows.events.slice(0, at), bad, ...f.rows.events.slice(at)].map((event, index) => ({ ...event, sequence: index + 1 }));
			const objects = f.rows.objects.map((object) => ({ ...object,
				firstSequence: events.find((event) => event.aggregateId === object.id)?.sequence ?? object.firstSequence }));
			const changed = { ...f, rows: { ...f.rows, events, objects } };
			expect(cell(recordedReport(changed).report, '3').basis.join('\n')).not.toContain('effective APPROVAL Decision');
		});

	it('D79 recorded confirmation — confirmation between proposed and effective judgment is too late', () => {
		const f = confirmedFixture();
		const receipt = f.rows.events.find((event) => event.eventType === 'BaselineAcceptanceCandidateConfirmed')!;
		const without = f.rows.events.filter((event) => event !== receipt);
		const at = without.findIndex((event) => event.eventType === 'DecisionEffective' && event.aggregateId === decisionId);
		const events = [...without.slice(0, at), receipt, ...without.slice(at)].map((event, index) => ({ ...event, sequence: index + 1 }));
		const objects = f.rows.objects.map((object) => ({ ...object,
			firstSequence: events.find((event) => event.aggregateId === object.id)?.sequence ?? object.firstSequence }));
		expect(cell(recordedReport({ ...f, rows: { ...f.rows, events, objects } }).report, '3').basis.join('\n'))
			.not.toContain('effective APPROVAL Decision');
	});

	it('D79 recorded confirmation — later malformed confirmation cannot rewrite earlier verified judgment', () => {
		const f = confirmedFixture();
		const before = recordedReport(f);
		expect(cell(before.report, '3').basis.join('\n'), 'arrangement: the earlier judgment is credited').toContain('effective APPROVAL Decision');
		expect(cell(before.report, '7').value, 'arrangement: the earlier judgment is credited').toBe('as intended');
		f.emit('BaselineAcceptanceCandidateConfirmed', 'PROFESSIONAL_WORK_UNIT', scope.pwuId, {}, operator);
		expect(cell(recordedReport(f).report, '3')).toEqual(cell(before.report, '3'));
		expect(cell(recordedReport(f).report, '7')).toEqual(cell(before.report, '7'));
	});

	it('D79 recorded confirmation — candidate scope contains only the confirmed delivery', () => {
		const f = confirmedFixture();
		const objects = f.rows.objects.map((object) => object.id !== baselineId ? object : { ...object, state: {
			...object.state, itemObjectVersions: [{ objectId: deliveryId, semanticVersion: deliveryVersion },
				{ objectId: 'pwu_root', semanticVersion: 1 }]
		} });
		const events = f.rows.events.map((event) => event.eventType !== 'BaselineCreated' || event.aggregateId !== baselineId ? event : {
			...event, payload: { ...event.payload, itemObjectIds: [deliveryId, 'pwu_root'] }
		});
		const changed = { ...f, rows: { ...f.rows, events, objects } };
		expect(qualifyPersonDecision(changed.rows, f.successEventId!, scope, sponsor, nativePersonBaselineVerifier(changed.rows, {
			...nativeSelection, candidateDescriptor: f.record.candidate
		}))).toBeDefined();
		expect(cell(recordedReport(changed).report, '3').basis.join('\n')).not.toContain('effective APPROVAL Decision');
	});
	it('credits the saved native Decision and sign-off only with the trusted selection at archive report entry', () => {
		const f = baselineAcceptanceFixture({}, true);
		const unqualified = nativeReport(f);
		const mismatched = nativeReport(f, { sponsor, baseline: {
			...nativeSelection, candidateDescriptor: { fixtureSelection: 'a different reviewed candidate', fixtureVersion: 1 }
		} });
		expect(mismatched).toEqual(JSON.parse(asUnproved(JSON.stringify(unqualified))));
		expect(cell(unqualified.report, '3').basis.join('\n')).not.toContain('performed its effective APPROVAL Decision');
		const qualified = nativeReport(f, { sponsor, baseline: nativeSelection });
		expect(cell(qualified.report, '3').basis.join('\n')).toContain('effective APPROVAL Decision');
		expect(cell(qualified.report, '7').value).toBe('as intended');
		expect(JSON.stringify(qualified)).not.toContain(privateRationale);
		expect(JSON.stringify(qualified)).not.toContain(nativeSelection.candidateDescriptor.fixtureSelection);
	});

	it.each<readonly [string, (rows: StoreRows) => StoreRows]>([
		['no native Baseline', (rows) => ({
			...rows, objects: rows.objects.filter(({ id }) => id !== baselineId)
		})],
		['a different frozen delivery version', (rows) => ({
			...rows, objects: rows.objects.map((row) => row.id !== baselineId ? row : { ...row, state: {
				...row.state, itemObjectVersions: [{ objectId: deliveryId, semanticVersion: 1 }]
			} })
		})],
		['a Baseline created after the Decision', (rows) => ({
			...rows, events: rows.events.map((event) => event.eventType !== 'BaselineCreated' ? event :
				{ ...event, sequence: rows.events.length + 1 })
		})],
		['a delivery recorded after the Baseline was created', (rows) => ({
			...rows, events: rows.events.map((event) => event.eventType !== 'BaselineCreated' ? event :
				{ ...event, sequence: rows.events.find(({ aggregateId, eventType }) =>
					aggregateId === deliveryId && eventType === 'ArtifactRecorded')!.sequence - 0.5 })
		})]
	])('withholds native Baseline qualification for %s', (_name, change) => {
		const original = baselineAcceptanceFixture({}, true);
		const rows = change(original.rows);
		const read = (given: StoreRows) =>
			qualifyPersonDecision(given, original.successEventId!, scope, sponsor, nativePersonBaselineVerifier(given, nativeSelection));
		expect(read(original.rows)).toBeDefined();
		expect(read(rows)).toBeUndefined();
	});

	it('D79 native RELEASE candidate withholds a matching ARCHITECTURE Baseline', () => {
		const f = baselineAcceptanceFixture({}, { baselineType: 'ARCHITECTURE' });
		const verifier = nativePersonBaselineVerifier(f.rows, nativeSelection);
		expect(qualifyPersonDecision(f.rows, f.successEventId!, scope, sponsor, verifier)).toBeUndefined();
	});

	it('D79 native RELEASE candidate withholds a Baseline submitted before the judgment', () => {
		const f = baselineAcceptanceFixture({}, { baselineType: 'RELEASE', submittedBeforeJudgment: true });
		expect(eventAt(f.rows, ['BaselineSubmittedForReview', baselineId]).sequence).toBeLessThan(eventAt(f.rows, ['PwuShapingStarted', scope.pwuId]).sequence);

		const verifier = nativePersonBaselineVerifier(f.rows, nativeSelection);
		expect(qualifyPersonDecision(f.rows, f.successEventId!, scope, sponsor, verifier)).toBeUndefined();
	});

	it('D79 native RELEASE candidate qualifies at judgment and retains that evidence after later review submission', () => {
		const original = baselineAcceptanceFixture({}, true);
		const judgment = original.rows.events.find(({ eventType, aggregateId }) =>
			eventType === 'DecisionEffective' && aggregateId === decisionId)!;
		const candidateVerifier = nativePersonBaselineVerifier(original.rows, nativeSelection);
		expect(qualifyPersonDecision(original.rows, original.successEventId!, scope, sponsor, candidateVerifier)
			?.baselineSignoffVerified).toBe(true);

		const submitted = original.emit('BaselineSubmittedForReview', 'BASELINE', baselineId,
			BaselineSubmittedForReviewPayloadSchema.parse({ status: 'UNDER_REVIEW' }));
		expect(submitted.sequence).toBeGreaterThan(judgment.sequence);
		const rows = { ...original.rows, objects: original.rows.objects.map((row) => row.id !== baselineId ? row : {
			...row, state: { ...row.state, lifecycleStatus: 'UNDER_REVIEW', status: 'UNDER_REVIEW', revision: 1 }
		}) };
		const verifier = nativePersonBaselineVerifier(rows, nativeSelection);
		expect(qualifyPersonDecision(rows, original.successEventId!, scope, sponsor, verifier)?.baselineSignoffVerified).toBe(true);
	});
});

describe('D79 Baseline Acceptance sponsor sign-off in the Phase 7 report', () => {
	it('preserves historical sign-off and withholds current acceptance only after withdrawal reaches the archive', () => {
		const earlier = withCompletedPeers(baselineAcceptanceFixture());
		const later = withCompletedPeers(baselineAcceptanceFixture({ revocation: 'after mark' }));
		const mark = earlier.rows.events.at(-1)!;
		expect(mark).toMatchObject({ actor: sponsor, eventType: 'PwuStateChanged', aggregateId: scope.pwuId,
			payload: { previousState: 'UNDER_ASSURANCE', newState: 'SATISFIED' } });
		expect(later.rows.events.slice(0, earlier.rows.events.length)).toEqual(earlier.rows.events);
		expect(later.rows.events.slice(earlier.rows.events.length)).toEqual([expect.objectContaining({
			sequence: mark.sequence + 1, eventType: 'DecisionRevoked', aggregateId: decisionId,
			actor: sponsor, payload: expect.objectContaining({ status: 'REVOKED' })
		})]);
		const before = reportOf(earlier).report;
		expect(cell(before, '7').value).toBe('as intended');
		expect(cell(before, '7', 'whole run').value).toBe('as intended');

		const { report } = reportOf(later);
		const execution = cell(report, '3');
		expect(execution.value).toBe('as intended');
		expect(execution.basis.join('\n')).toContain('effective APPROVAL Decision');
		const acceptance = cell(report, '7');
		expect(acceptance.value).toBeNull();
		expect(acceptance.basis.join('\n')).toContain('Record Assurance and Mark Satisfied in order');
		expect(acceptance.basis.join('\n')).toContain('a later native revocation withdrew that HUMAN approval');
		expect(acceptance.owedTo).toContain('reconcile the impact');
		expect(acceptance.owedTo).toContain('ASR-15');
		const wholeRun = cell(report, '7', 'whole run');
		expect(wholeRun.value).toBeNull();
		expect(wholeRun.owedTo).toBe(acceptance.owedTo);
		expect(wholeRun.basis[0]).toBe('root: as intended');
		expect(wholeRun.basis).toContain('delivery: as intended');
		const wholeRunWithdrawal = wholeRun.basis.find((line) => line.startsWith('person-decision: not determined'));
		expect(wholeRunWithdrawal).toContain('a later native revocation withdrew that HUMAN approval');
		const markdown = renderMarkdown(report);
		expect(markdown).toContain(wholeRunWithdrawal);
		expect(JSON.stringify(report) + markdown).not.toContain('The fixture sponsor withdrew this approval.');
	});

	it('keeps accepted sign-off when a different Decision is revoked after the mark', () => {
		const { report } = reportOf(baselineAcceptanceFixture({ revocation: 'unrelated after mark' }));
		const acceptance = cell(report, '7');
		expect(acceptance.value).toBe('as intended');
		expect(acceptance.basis.join('\n')).toContain('Record Assurance and Mark Satisfied in order');
		expect(acceptance.basis.join('\n')).not.toContain('revocation');
	});

	it.each<readonly [string, BaselineSignoffHistory]>([
		['the ordered sponsor acts', {}],
		['a later shape update after Mark Satisfied', { sameStateUpdate: 'after mark' }]
	])(
		'credits Stage 7 with %s and the recorded sponsor sign-off', (_name, history) => {
			const { report } = reportOf(baselineAcceptanceFixture(history));
			expect.soft(cell(report, '3').value).toBe('as intended');
			expect.soft(cell(report, '3').basis.join('\n')).toContain('effective APPROVAL Decision');
			expect(cell(report, '7').value).toBe('as intended');
		}
	);

	it.each<readonly [string, BaselineSignoffHistory]>([
		['no native sign-off receipts', { noReceipts: true }],
		['no assurance fold', { fold: 'missing' }],
		['no Mark Satisfied event', { mark: 'missing' }],
		['a fold with no assessment citation', { fold: 'no citation' }],
		['a fold citing a different assessment', { fold: 'different assessment' }],
		['an assessment completed by the ordinary operator', { completionIssuer: 'operator' }],
		['an assurance fold by the ordinary operator', { fold: 'operator' }],
		['a mark by the ordinary operator', { mark: 'operator' }],
		['a mark by the sponsor from a different session', { mark: 'different sponsor session' }],
		['an assessment under a different policy', { policy: 'other' }],
		['an assessment pinned to a different PWU version', { subjectVersion: 'different' }],
		['an assessment without verified independence', { independence: 'unverified' }],
		['an assessment without native evaluator selection', { evaluatorSelection: 'missing' }],
		['an assessment without a native start', { start: 'missing' }],
		['an assessment started by the ordinary operator', { start: 'operator' }],
		['a mark preceding its assurance fold', { mark: 'before fold' }],
		['another move of the unit between its assurance fold and its mark', { sameStateUpdate: 'under assurance' }]
	])(
		'withholds Stage 7 despite green projections when the archive has %s', (_name, history) => {
			const { report } = reportOf(baselineAcceptanceFixture(history));
			expect.soft(cell(report, '3').value).toBe('as intended');
			expect.soft(cell(report, '3').basis.join('\n')).toContain('effective APPROVAL Decision');
			const completion = cell(report, '7');
			expect.soft(completion.value).toBeNull();
			const basis = completion.basis.join('\n');
			expect.soft(basis).toContain('Record Assurance');
			expect.soft(basis).toContain('Mark Satisfied');
			expect(basis.toLowerCase()).toContain('sponsor');
		}
	);
});

it('requires literal acceptance from the independent verifier', () => {
	const f = fixture('approval');
	const control = buildRunReport(f.rows, f.lane, { accountNames });
	const result = reportOf(f, { sponsor, verifyCandidate: () => 'unverified' as unknown as boolean });
	expect(JSON.stringify(result)).toBe(asUnproved(JSON.stringify(control)));
});

/*
 * EACH CHECK OF THE NATIVE CANDIDATE AND OF THE SPONSOR'S SIGN-OFF, ONE CASE EACH: one recorded fact changed in an archive that otherwise
 * qualifies, so the check that reads it is the only one left to refuse; and records beside it that the reader must pass over.
 */
type Judged = { readonly rows: StoreRows; readonly evidence: Parameters<VerifyPersonCandidate>[0] };
type JudgedCase<Given> = readonly [fact: string, change: (given: Given) => Given];

const baselineItem = { objectId: deliveryId, semanticVersion: deliveryVersion };
const otherHash = 'sha256:' + sha256Hex('Other synthetic content.');
const BASELINE_BORN = ['BaselineCreated', baselineId] as const;
const CONFIRMED = ['BaselineAcceptanceCandidateConfirmed', scope.pwuId] as const;
/** The judgment's first act: what is recorded before it was there when the sponsor judged. */
const JUDGING = ['PwuShapingStarted', scope.pwuId] as const;
const assessment = 'asm_fixture_baseline_signoff';
const REQUESTED = ['AssuranceAssessmentRequested', assessment] as const;
const SELECTED = ['AssuranceEvaluatorSelected', assessment] as const;
const ASSESSING = ['AssuranceAssessmentStarted', assessment] as const;
const ASSESSED = ['AssuranceAssessmentCompleted', assessment] as const;
const FOLD: Which = ['PwuStateChanged', scope.pwuId, (payload) => payload.newState === 'UNDER_ASSURANCE' && payload.assuranceState === 'SATISFIED'];
const MARK: Which = ['PwuStateChanged', scope.pwuId, (payload) => payload.newState === 'SATISFIED'];

/** The archive, and what the reader hands its candidate verifier about it. */
const judged = (f: ReturnType<typeof baselineAcceptanceFixture>): Judged => {
	const seen: Judged['evidence'][] = [];
	qualifyPersonDecision(f.rows, f.successEventId!, scope, sponsor, (evidence) => { seen.push(evidence); return true; });
	return { rows: f.rows, evidence: seen[0]! };
};
/** The archive changed, and with it what its reader hands over of it. */
const onRows = <Given extends Judged>(edit: RowsEdit) => (given: Given): Given => {
	const rows = edit(given.rows);
	return { ...given, rows, evidence: { ...given.evidence, beforeJudgment: rows.events.slice(0, rows.events.indexOf(eventAt(rows, JUDGING))) } };
};
const onEvidence = <Given extends Judged>(change: (evidence: Judged['evidence']) => Partial<Judged['evidence']>) =>
	(given: Given): Given => ({ ...given, evidence: { ...given.evidence, ...change(given.evidence) } });
const delivering = <Given extends Judged>(change: Partial<PersonDecisionRecord['delivery']>) => onEvidence<Given>(({ record }) =>
	({ record: { ...record, delivery: { ...record.delivery, ...change } } }));
const baselineEvent = (eventType: string, status: string) => ({ eventType, aggregateType: 'BASELINE', aggregateId: baselineId, payload: { status } });
const listing = (state: readonly object[], created: readonly string[]) => allOf(onState(baselineId, { itemObjectVersions: state }), onPayload(BASELINE_BORN, { itemObjectIds: created }));
const unitEvent = (previousState: string, newState: string, assuranceState: string, change: Readonly<Record<string, unknown>> = {}) => ({
	eventType: 'PwuStateChanged', aggregateType: 'PROFESSIONAL_WORK_UNIT', aggregateId: scope.pwuId, actor: sponsor, payload: { previousState, newState,
		executionState: 'SUCCEEDED', assuranceState, shapeIntegrityState: 'PRESERVED', reasonCode: 'CONTROLLER', supportingObjectIds: [], ...change } });
const withdrawal = { eventType: 'DecisionRevoked', aggregateType: 'DECISION', aggregateId: decisionId, actor: sponsor,
	payload: { revocationRationale: 'Fixture withdrawal.', status: 'REVOKED' } };
const withdrawn = (change: Partial<StoredEvent> = {}, beside: Which = MARK, side: Side = 'after') =>
	allOf(onState(decisionId, { status: 'REVOKED' }), added({ ...withdrawal, ...change }, side, beside));
const otherAssessment = (rows: StoreRows, change: Partial<StoredEvent> = {}, fields: Readonly<Record<string, unknown>> = {}) =>
	({ ...eventAt(rows, ASSESSED), eventId: 'evt_other_assessment', aggregateId: 'asm_other', actor: operator, ...change,
		payload: { ...eventAt(rows, ASSESSED).payload, assessmentId: 'asm_other', ...fields } });

type Selected = Judged & { readonly selection: TrustedNativePersonBaseline };
const NOT_THE_CANDIDATE: readonly JudgedCase<Selected>[] = [
	['the Baseline’s object has another ID', onRows(onState(baselineId, { id: 'base_01ARZ3NDEKTSV4RRFFQ69G5FAW' }))],
	['the Baseline’s object says it is an Artifact', onRows(onState(baselineId, { objectType: 'ARTIFACT' }))],
	['the Baseline has moved to another version', onRows(onState(baselineId, { semanticVersion: 2 }))],
	['the Baseline’s object has two different statuses', onRows(onState(baselineId, { lifecycleStatus: 'UNDER_REVIEW' }))],
	['the Baseline’s object is malformed', onRows(onState(baselineId, { unknownField: true }))],
	['the Baseline’s creation has no event ID', onRows(onEvent(BASELINE_BORN, { eventId: undefined }))],
	['the Baseline’s creation is on another type of record', onRows(onEvent(BASELINE_BORN, { aggregateType: 'ARTIFACT' }))],
	['the Baseline’s creation is malformed', onRows(onPayload(BASELINE_BORN, { unknownField: true }))],
	['the Baseline was created under review', onRows(onPayload(BASELINE_BORN, { status: 'UNDER_REVIEW' }))],
	['the Baseline was created as another type', onRows(onPayload(BASELINE_BORN, { baselineType: 'ARCHITECTURE' }))],
	['the Baseline lists the delivery twice', onRows(listing([baselineItem, baselineItem], [deliveryId]))],
	['the Baseline was created with the delivery listed twice', onRows(listing([baselineItem], [deliveryId, deliveryId]))],
	['the Baseline was created with one item more', onRows(listing([baselineItem], [deliveryId, 'obj_noted']))],
	['the Baseline lists another item than it was created with', onRows(listing([baselineItem, { objectId: 'obj_other', semanticVersion: 1 }], [deliveryId, 'obj_noted']))],
	['the Baseline lists the delivery with other content', onRows(listing([{ ...baselineItem, contentHash: otherHash }], [deliveryId]))],
	['the Baseline was created before the delivery was accepted', onRows(moved(BASELINE_BORN, 'before', ['PwuStateChanged', 'pwu_delivery', (payload) => payload.newState === 'SATISFIED']))],
	['the Baseline was submitted before the Decision and approved after it', onRows(allOf(added(baselineEvent('BaselineSubmittedForReview', 'UNDER_REVIEW'), 'before', JUDGING),
		added(baselineEvent('BaselineApproved', 'APPROVED'), 'after', MARK), onState(baselineId, { status: 'APPROVED', lifecycleStatus: 'APPROVED' })))],
	['the Baseline has a status no event gave it', onRows(onState(baselineId, { status: 'UNDER_REVIEW', lifecycleStatus: 'UNDER_REVIEW' }))],
	['the selection is of another Undertaking', (given) => ({ ...given, selection: { ...given.selection, undertakingId: 'und_other' } })],
	['the selection is of another unit', (given) => ({ ...given, selection: { ...given.selection, pwuId: 'pwu_other' } })],
	['the selection is of another version', (given) => ({ ...given, selection: { ...given.selection, semanticVersion: 2 } })],
	['the selection describes its candidate in no canonical way', (given) => ({ ...given, selection: { ...given.selection, candidateDescriptor: { version: 1.5 } } })],
	['the selection describes another candidate', (given) => ({ ...given, selection: { ...given.selection, candidateDescriptor: { fixtureSelection: 'another', fixtureVersion: 1 } } })],
	['the record delivers another Artifact', delivering({ artifactId: 'art_other' })],
	['the record delivers another version', delivering({ semanticVersion: deliveryVersion + 1 })],
	['the record delivers other content', delivering({ contentHash: otherHash })],
	['the Decision is about another candidate', onEvidence(() => ({ candidateId: 'base_01ARZ3NDEKTSV4RRFFQ69G5FAW' }))],
	['the Decision pins the Baseline at another version', onEvidence(({ subjectVersions }) => ({ subjectVersions: { ...subjectVersions, [baselineId]: 2 } }))]
];

const NOT_CONFIRMED: readonly JudgedCase<Judged>[] = [
	['the record is of another Undertaking', onEvidence(({ record }) => ({ record: { ...record, undertakingId: 'und_other' } }))],
	['no confirmation came before the judgment', onRows(moved(CONFIRMED, 'after', MARK))],
	['the confirmation is the ordinary operator’s', onRows(onEvent(CONFIRMED, { actor: operator }))],
	['the Baseline was confirmed before it was created', onRows(moved(CONFIRMED, 'before', BASELINE_BORN))],
	['the Baseline was created by the ordinary operator', onRows(onEvent(BASELINE_BORN, { actor: operator }))],
	['the Baseline holds one item beside the delivery', onRows(listing([baselineItem, { objectId: 'obj_noted', semanticVersion: 1 }], [deliveryId, 'obj_noted']))],
	['the Decision pins the unit at another version', onEvidence(({ subjectVersions }) => ({ subjectVersions: { ...subjectVersions, [scope.pwuId]: 2 } }))],
	['the Decision pins the Baseline at another version', onEvidence(({ subjectVersions }) => ({ subjectVersions: { ...subjectVersions, [baselineId]: 2 } }))]
];

const NOT_SIGNED_OFF: readonly (readonly [fact: string, edit: RowsEdit])[] = [
	['the mark is malformed', onPayload(MARK, { unknownField: true })],
	['the mark has no event ID', onEvent(MARK, { eventId: undefined })],
	['the mark came from another state', onPayload(MARK, { previousState: 'RECOMPOSED' })],
	['the mark is of unfinished work', onPayload(MARK, { executionState: 'RUNNING' })],
	['the mark leaves the assurance unassessed', onPayload(MARK, { assuranceState: 'UNASSESSED' })],
	['the assessment’s completion has no event ID', onEvent(ASSESSED, { eventId: undefined })],
	['the assessment’s completion is malformed', onPayload(ASSESSED, { unknownField: true })],
	['the assessment’s completion names another assessment', onPayload(ASSESSED, { assessmentId: 'asm_other' })],
	['the assessment was rejected', onPayload(ASSESSED, { disposition: 'REJECTED' })],
	['the assessment completed after the unit’s assurance was recorded', moved(ASSESSED, 'after', FOLD)],
	['the unit’s assurance was recorded from another state', onPayload(FOLD, { previousState: 'EVIDENCE_PENDING' })],
	['the unit’s assurance took it to another state', onPayload(FOLD, { newState: 'CONDITIONALLY_SATISFIED' })],
	['the unit’s assurance was not satisfied', onPayload(FOLD, { assuranceState: 'ASSESSING' })],
	['the unit left assurance between its assurance and its mark', added(unitEvent('UNDER_ASSURANCE', 'EVIDENCE_PENDING', 'SATISFIED'), 'before', MARK)],
	['the unit was assessed again between its assurance and its mark', added(unitEvent('UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'ASSESSING'), 'before', MARK)],
	['the assessment’s request has no event ID', onEvent(REQUESTED, { eventId: undefined })],
	['the assessment’s evaluator selection has no event ID', onEvent(SELECTED, { eventId: undefined })],
	['the assessment’s start has no event ID', onEvent(ASSESSING, { eventId: undefined })],
	['the evaluator was selected before the request', moved(SELECTED, 'before', REQUESTED)],
	['the evaluator was selected before the person’s work completed', allOf(moved(REQUESTED, 'before', JUDGING), moved(SELECTED, 'before', JUDGING))],
	['the assessment started before its evaluator was selected', moved(ASSESSING, 'before', SELECTED)],
	['the evaluator was selected by the ordinary operator', onEvent(SELECTED, { actor: operator })],
	['the assessment’s request is malformed', onPayload(REQUESTED, { unknownField: true })],
	['the assessment’s evaluator selection is malformed', onPayload(SELECTED, { unknownField: true })],
	['the assessment’s start is malformed', onPayload(ASSESSING, { unknownField: true })],
	['the evaluator was selected for another assessment', onPayload(SELECTED, { assessmentId: 'asm_other' })],
	['the ordinary operator was selected to evaluate', onPayload(SELECTED, { evaluator: { ...operator, displayName: 'Fixture operator' } })],
	['the assessment started under another version of its policy', onPayload(ASSESSING, { policyVersion: '2.0.0' })],
	['the request names another assessment', onPayload(REQUESTED, { assessmentId: 'asm_other' })],
	['the request is under another policy', onPayload(REQUESTED, { assurancePolicyId: 'pol_other' })],
	['the request is about another unit', onPayload(REQUESTED, { subjectObjectIds: ['pwu_other'] })],
	['the request is about another version of the unit', onPayload(REQUESTED, { subjectSemanticVersions: { [scope.pwuId]: 2 } })],
	['the assessment’s start names another assessment', onPayload(ASSESSING, { assessmentId: 'asm_other' })],
	['the assessment started over another unit', onPayload(ASSESSING, { subjectObjectIds: ['pwu_other'] })],
	['the assessment started over another version of the unit', onPayload(ASSESSING, { subjectSemanticVersions: { [scope.pwuId]: 2 } })],
	['the assessment’s verdict is about another unit too', onPayload(ASSESSED, { subjectObjectIds: [scope.pwuId, 'pwu_other'] })],
	['the assessment’s verdict is about another version of the unit', onPayload(ASSESSED, { subjectSemanticVersions: { [scope.pwuId]: 2 } })],
	['the unit moved once more before its mark', added(unitEvent('UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SATISFIED'), 'before', MARK)],
	['the assessment was requested again after it completed', (rows) => added({ ...eventAt(rows, REQUESTED), eventId: 'evt_again' }, 'after', ASSESSED)(rows)],
	['another type of record has the assessment’s ID', (rows) => added({ ...eventAt(rows, REQUESTED), eventId: 'evt_again', aggregateType: 'DECISION' }, 'after', REQUESTED)(rows)],
	['the assessment has an act the page does not make', added({ eventType: 'AssuranceObservationRecorded', aggregateType: 'ASSURANCE_ASSESSMENT', aggregateId: assessment, payload: {} }, 'before', ASSESSED)],
	['a later assessment under the policy completed before the mark, and the unit’s assurance cites the first', (rows) => added(otherAssessment(rows, { actor: sponsor }), 'before', FOLD)(rows)],
	['a later assessment under the policy had only started before the mark', (rows) => added(otherAssessment(rows, { eventType: 'AssuranceAssessmentStarted' }), 'before', FOLD)(rows)],
	['the unit was challenged after its mark', added(unitEvent('SATISFIED', 'CHALLENGED', 'SATISFIED'), 'after', MARK)],
	['the unit lost its assurance after its mark', added(unitEvent('SATISFIED', 'SATISFIED', 'UNASSESSED'), 'after', MARK)]
];

const STILL_SIGNED_OFF: readonly (readonly [fact: string, edit: RowsEdit])[] = [
	['the archive stands as recorded', (rows) => rows],
	['another unit was marked after it', added({ ...unitEvent('UNDER_ASSURANCE', 'SATISFIED', 'SATISFIED'), aggregateId: 'pwu_delivery', actor: operator }, 'after', MARK)],
	['another type of record has the unit’s ID and a mark', added({ ...unitEvent('UNDER_ASSURANCE', 'SATISFIED', 'SATISFIED'), aggregateType: 'EXECUTION_PLAN', actor: operator }, 'after', MARK)],
	['another event of the unit has a mark’s fields', added({ ...unitEvent('UNDER_ASSURANCE', 'SATISFIED', 'SATISFIED'), eventType: 'PwuSatisfied', actor: operator }, 'after', MARK)],
	['another assessment completed after the mark', (rows) => added(otherAssessment(rows), 'after', MARK)(rows)],
	['an assessment under another policy completed before the mark', (rows) => added(otherAssessment(rows, {}, { assurancePolicyId: 'pol_other' }), 'before', FOLD)(rows)],
	['an assessment about nothing completed before the mark', (rows) => added(otherAssessment(rows, {}, { subjectObjectIds: undefined }), 'before', FOLD)(rows)],
	['another unit’s assessment completed before the mark', (rows) => added(otherAssessment(rows, {}, { subjectObjectIds: ['pwu_other'] }), 'before', FOLD)(rows)],
	['another assessment was requested before it completed', (rows) => added({ ...eventAt(rows, REQUESTED), eventId: 'evt_again', aggregateId: 'asm_other',
		payload: { ...eventAt(rows, REQUESTED).payload, assessmentId: 'asm_other' } }, 'after', REQUESTED)(rows)]
];

const [PROMOTION, NEXT, LATER] = ['pol_baseline_promotion', 'pol_next_version', 'pol_later_version'];
/** An act on a policy: just before the assessment is asked for, or, `since` it, after the mark. */
const policyAct = (eventType: string, id: string, payload: Record<string, unknown>, since = false): RowsEdit =>
	added({ eventType, aggregateType: 'ASSURANCE_POLICY', aggregateId: id, actor: operator, payload }, since ? 'after' : 'before', since ? MARK : REQUESTED);
/** The archive's object of a policy; where another one replaced it, its tag names that one, as `SupersedeAssurancePolicy` records it. */
const policyObject = (id: string, supersededBy?: string): RowsEdit => withObject({ id, objectType: 'ASSURANCE_POLICY', firstSequence: 0,
	state: { name: 'Baseline Promotion', tags: supersededBy === undefined ? [] : ['superseded-by:' + supersededBy] } });
/** The archive holds a policy, created and put in force; and where another one replaced it, before the assessment or `since`, the act that says so. */
const policy = (id: string, supersededBy?: string, since = false): RowsEdit => allOf(
	policyObject(id, supersededBy),
	// The first version was created and put in force in the archive already.
	...(id === PROMOTION ? [] : [policyAct('AssurancePolicyCreated', id, policyWith(id, 'BP-01')), policyAct('AssurancePolicyActivated', id, { policyId: id })]),
	...(supersededBy === undefined ? [] : [policyAct('AssurancePolicySuperseded', id, { policyId: id, supersededByPolicyId: supersededBy }, since)]));
const requestedUnder = (assurancePolicyId: string) => onPayload(REQUESTED, { assurancePolicyId });
const evidenceAskedUnder = (assurancePolicyId: string) => onPayload(['AssuranceEvidenceRequired', assessment], { assurancePolicyId });
const startedUnder = (assurancePolicyId: string) => onPayload(ASSESSING, { assurancePolicyId });
/** The whole assessment is under another policy than the first Baseline Promotion policy. */
const assessedUnder = (assurancePolicyId: string) =>
	allOf(requestedUnder(assurancePolicyId), evidenceAskedUnder(assurancePolicyId), startedUnder(assurancePolicyId), onPayload(ASSESSED, { assurancePolicyId }));
const nextVersion = allOf(policy(PROMOTION, NEXT), policy(NEXT));

const SIGNED_OFF_UNDER: readonly (readonly [which: string, edit: RowsEdit])[] = [
	['L17c-7 (red first): credits the sign-off under the next version of the Baseline Promotion policy', allOf(nextVersion, assessedUnder(NEXT))],
	['L17c-7 (red first): credits the sign-off under a version two on', allOf(policy(PROMOTION, NEXT), policy(NEXT, LATER), policy(LATER), assessedUnder(LATER))],
	['L17c-7 (red first): credits the sign-off under a version that was replaced in its turn', allOf(policy(PROMOTION, NEXT), policy(NEXT, LATER, true), policy(LATER), assessedUnder(NEXT))],
	['L17c-7: credits the sign-off under the first version, replaced since', allOf(policy(PROMOTION, NEXT, true), policy(NEXT))]
];
const NOT_SIGNED_OFF_UNDER: readonly (readonly [which: string, edit: RowsEdit])[] = [
	['L17c-7: credits no sign-off under a policy that only has the same name', allOf(policy(PROMOTION), policy(NEXT), assessedUnder(NEXT))],
	['L17c-7: credits no sign-off under a policy that did not replace the first one', allOf(policy(PROMOTION, LATER), policy(LATER), policy(NEXT), assessedUnder(NEXT))],
	['L17c-7 (red first): credits no sign-off under a policy that the first one’s object alone names as its next version', allOf(policyObject(PROMOTION, NEXT), policy(NEXT), assessedUnder(NEXT))],
	['L17c-7 (red first): credits no sign-off under a next version where the archive does not identify the act that made it one',
		allOf(nextVersion, assessedUnder(NEXT), onEvent(['AssurancePolicySuperseded', PROMOTION], { eventId: undefined }))],
	['L17c-7: credits no sign-off under a next version of a policy whose creation the archive does not hold',
		allOf(nextVersion, assessedUnder(NEXT), withoutEvent(['AssurancePolicyCreated', PROMOTION]))],
	['L17c-7 (red first): credits no sign-off under a policy that took the first one’s place only after the mark', allOf(policy(PROMOTION, NEXT, true), policy(NEXT), assessedUnder(NEXT))],
	['L17c-7: credits no sign-off under a next version the archive does not hold', allOf(policy(PROMOTION, NEXT), assessedUnder(NEXT))],
	['L17c-7: credits no sign-off beside a chain of versions that runs in a cycle', allOf(policy(PROMOTION, LATER), policy(LATER, PROMOTION), policy(NEXT), assessedUnder(NEXT))],
	['L17c-7: credits no sign-off whose assessment was requested under another version', allOf(nextVersion, assessedUnder(NEXT), requestedUnder(PROMOTION))],
	['L17c-7: credits no sign-off whose assessment asked for its evidence under another version', allOf(nextVersion, assessedUnder(NEXT), evidenceAskedUnder(PROMOTION))],
	['L17c-7: credits no sign-off whose assessment was started under another version', allOf(nextVersion, assessedUnder(NEXT), startedUnder(PROMOTION))]
];

describe('D79 the native candidate and the sign-off, one recorded fact at a time', () => {
	const selected = (): Selected => ({ ...judged(baselineAcceptanceFixture({}, true)), selection: nativeSelection });
	const isCandidate = ({ rows, selection, evidence }: Selected) => nativePersonBaselineVerifier(rows, selection)(evidence);
	it.each(NOT_THE_CANDIDATE)('withholds the selected Baseline when %s', (_fact, change) => {
		expect(isCandidate(selected())).toBe(true);
		expect(isCandidate(change(selected()))).toBe(false);
	});

	it.each([
		['lists the delivery with its own content', listing([{ ...baselineItem, contentHash: deliveryHash }], [deliveryId])],
		['was submitted after the Decision', allOf(added(baselineEvent('BaselineSubmittedForReview', 'UNDER_REVIEW'), 'after', MARK), onState(baselineId, { status: 'UNDER_REVIEW', lifecycleStatus: 'UNDER_REVIEW' }))]
	] as const)('accepts the selected Baseline that %s', (_fact, edit) => {
		expect(isCandidate(onRows<Selected>(edit)(selected()))).toBe(true);
	});

	const confirmed = () => judged(baselineAcceptanceFixture({}, { baselineType: 'RELEASE', confirmation: true }));
	const isConfirmed = ({ rows, evidence }: Judged) =>
		confirmedNativePersonBaselineVerifier(rows, { sponsor, undertakingId: scope.undertakingId, undertakingSemanticVersion: 1 })(evidence);
	it.each(NOT_CONFIRMED)('withholds the confirmed candidate when %s', (_fact, change) => {
		expect(isConfirmed(confirmed())).toBe(true);
		expect(isConfirmed(change(confirmed()))).toBe(false);
	});

	it('accepts the confirmed candidate where something else was recorded since', () => {
		expect(isConfirmed(onRows<Judged>(added({ eventType: 'DecisionProposed', aggregateType: 'DECISION', aggregateId: 'dec_other', payload: {} }, 'after', CONFIRMED))(confirmed()))).toBe(true);
	});

	const signed = (edit: RowsEdit) => {
		const f = baselineAcceptanceFixture();
		return { read: qualifyPersonDecision(edit(f.rows), f.successEventId!, scope, sponsor, verifyFixtureCandidate), successEventId: f.successEventId! };
	};
	const performed = (successEventId: string) => ({ successEventId, decisionId, outputArtifactId: 'art_d79_result', effectiveEventId: expect.any(String), decisionType: 'APPROVAL' });
	it.each(NOT_SIGNED_OFF)('credits the Decision and no sign-off when %s', (_fact, edit) => {
		const { read, successEventId } = signed(edit);
		expect(read).toEqual({ ...performed(successEventId), baselineSignoffVerified: false });
	});

	it.each(STILL_SIGNED_OFF)('credits the sign-off when %s', (_fact, edit) => {
		const { read, successEventId } = signed(edit);
		expect(read).toEqual({ ...performed(successEventId), baselineSignoffVerified: true });
	});

	it.each(SIGNED_OFF_UNDER)('%s', (_which, edit) => {
		const { read, successEventId } = signed(edit);
		expect(read).toEqual({ ...performed(successEventId), baselineSignoffVerified: true });
	});

	it.each(NOT_SIGNED_OFF_UNDER)('%s', (_which, edit) => {
		const { read, successEventId } = signed(edit);
		expect(read).toEqual({ ...performed(successEventId), baselineSignoffVerified: false });
	});

	it('L17c-7 (red first): the report’s Stage 7 is credited with a sign-off under the policy’s next version', () => {
		const f = baselineAcceptanceFixture();
		const { report } = reportOf({ ...f, rows: allOf(nextVersion, assessedUnder(NEXT))(f.rows) });
		expect(cell(report, '7').value).toBe('as intended');
	});

	it.each([
		['the unit stood satisfied', withdrawn(), true],
		['the unit had returned to assurance', allOf(withdrawn(), added(unitEvent('UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'ASSESSING'), 'after', ['DecisionRevoked', decisionId])), true],
		['the withdrawal came before the mark', withdrawn({}, MARK, 'before'), false],
		['the withdrawal has no event ID', withdrawn({ eventId: undefined }), true],
		['the withdrawal is an agent’s', withdrawn({ actor: { ...sponsor, actorType: 'AGENT' } }), true],
		['the withdrawal is malformed', withdrawn({ payload: { ...withdrawal.payload, unknownField: true } }), true],
		['the withdrawal’s event names another status', withdrawn({ payload: { ...withdrawal.payload, status: 'EFFECTIVE' } }), true],
		['the unit’s assurance came after the mark', allOf(moved(FOLD, 'after', MARK), withdrawn({}, FOLD)), false]
	] as const)('L17c-7: an approval archived as REVOKED is read as withdrawn, and its sign-off as recorded or not, when %s', (_fact, edit, baselineSignoffVerified) => {
		const { read, successEventId } = signed(edit);
		expect(read).toEqual({ ...performed(successEventId), withdrawn: true, baselineSignoffVerified });
	});

	it('looks for no sign-off of a rejection at Baseline Acceptance', () => {
		const f = fixture('rejection');
		expect(qualifyPersonDecision(f.rows, f.successEventId!, scope, sponsor, verifyFixtureCandidate)).toEqual({ ...performed(f.successEventId!), decisionType: 'REJECTION' });
	});
});
