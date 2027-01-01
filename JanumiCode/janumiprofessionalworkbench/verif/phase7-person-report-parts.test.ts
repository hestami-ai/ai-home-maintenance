/**
 * How the run report reads a step a person performed (JAN-EXEC Phase 7, package L17c-7, design D79): one recorded fact of an archive changed at a
 * time, so the one part of the reading that asks for that fact is the only one left to decide. Each table states its accepted archive first.
 */
import { AssuranceAssessmentCompletedPayloadSchema, AssuranceAssessmentRequestedPayloadSchema, AssuranceAssessmentStartedPayloadSchema,
	AssuranceCriterionEvaluatedPayloadSchema, AssuranceEvaluatorSelectedPayloadSchema, AssuranceEvidenceRequiredPayloadSchema, DecisionEffectivePayloadSchema,
	DecisionProposedPayloadSchema, DecisionRevokedPayloadSchema } from '@janumipwb/rph-contracts';
import { sha256Hex } from '@janumipwb/rph-contracts/hash';
import { describe, expect, it } from 'vitest';
import { PERSON_DECISION_ARTIFACT_TYPE, withResidualRisks, writePersonDecisionRecord, type PersonDecisionRecord }
	from '../apps/rph-demo/src/lib/server/execution/person-decision-record.js';
import type { VerifyPersonCandidate } from '../scripts/phase7/person-decision-reader.js';
import { buildRunReport, DECLARED_RERUN_OPTION, DECLARED_REVIEW_VALIDATORS, DEMO_POLICY_ID, FLOOR_POLICIES, K5_OWED, MODEL_EXECUTOR_NAME, renderMarkdown,
	type LaneRows, type RunReport, type StoredContent, type StoredEvent, type StoredObject, type StoreRows } from '../scripts/phase7/run-report-core.js';
import { added, allOf, onObject, onPayload, onState, stateOf, withObject, withoutEvent, withoutObject, type RowsEdit, type Which } from './phase7-archive-edits.js';
import { accepted, moveOf, policyWith, proposed as proposedUnit, takenUp } from './phase7-person-judgment.js';

const sponsor = { actorId: 'local-sponsor', actorType: 'HUMAN', executionInstanceId: 'jpwb-sponsor-session' } as const;
const model = { actorId: 'model:fixture-executor', actorType: 'AGENT', displayName: MODEL_EXECUTOR_NAME } as const;
const undertaking = 'und_parts';
const person = 'pwu_person';
const plan = 'plan_person';
const step = 'step_person';
const decision = 'dec_person';
const candidate = 'obj_candidate';
const delivered = 'art_delivery';
const reference = 'art_decision_reference';
const deliveryBytes = 'Synthetic delivered work.';
const deliveryHash = 'sha256:' + sha256Hex(deliveryBytes);
const accountNames = ['fixture-account'];

const unitObject = (id: string, state: Readonly<Record<string, unknown>>, firstSequence = 0): StoredObject =>
	({ id, objectType: 'PROFESSIONAL_WORK_UNIT', firstSequence, state: { undertakingId: undertaking, semanticVersion: 1, ...state } });
const satisfied = { workLifecycleState: 'SATISFIED', executionState: 'SUCCEEDED', assuranceState: 'SATISFIED' };
/** What a completed step leaves its unit: nothing of its sign-off is recorded yet. */
const completedStep = { workLifecycleState: 'EXECUTING', executionState: 'SUCCEEDED', assuranceState: 'UNASSESSED' };

/** The archive of a run in which a model delivered work and the sponsor then decided on it, as their person’s step. */
function recorded(decisionType: 'APPROVAL' | 'REJECTION' = 'APPROVAL'): StoreRows {
	const events: StoredEvent[] = [];
	const objects: StoredObject[] = [];
	const content: StoredContent[] = [];
	const put = (objectType: string, id: string, state: Readonly<Record<string, unknown>>, firstSequence = 0) =>
		objects.push({ id, objectType, state, firstSequence });
	const emit = (eventType: string, aggregateType: string, aggregateId: string, payload: Readonly<Record<string, unknown>>,
		actor: StoredEvent['actor'] = sponsor) => {
		const sequence = events.length + 1;
		events.push({ sequence, eventId: 'evt_parts_' + sequence, actor, eventType, aggregateType, aggregateId, payload,
			commandId: 'ui-' + sequence, correlationId: 'ui' });
		return sequence;
	};
	const artifact = (id: string, artifactType: string, mediaType: string, bytes: string, unit: string, attempt: string, actor: StoredEvent['actor']) => {
		const contentHash = 'sha256:' + sha256Hex(bytes);
		const byteSize = Buffer.byteLength(bytes, 'utf8');
		const storageKey = 'fixture/' + id;
		const fields = { artifactType, mediaType, storageProvider: 'jpwb:content-plane', storageKey, contentHash, byteSize, producingPwuId: unit,
			producingExecutionAttemptId: attempt, securityClassification: 'unclassified', retentionClass: 'retained-by-participation', status: 'recorded' };
		put('ARTIFACT', id, { ...fields, semanticVersion: 1 }, emit('ArtifactRecorded', 'ARTIFACT', id, fields, actor));
		content.push({ storageKey, contentHash, byteSize, purged: false, actualHash: contentHash, actualSize: byteSize });
	};
	const completed = (planId: string, stepId: string, attempt: string, output: string, unit: string, actor: StoredEvent['actor'],
		more: Readonly<Record<string, unknown>>, supporting: readonly string[]) => {
		emit('ExecutionStepSucceeded', 'EXECUTION_PLAN', planId, { executionStepId: stepId, executionAttemptId: attempt, outputArtifactIds: [output],
			proposedEvidenceIds: [], detectedAssumptionIds: [], resultingExecutionState: 'SUCCEEDED', ...more }, actor);
		emit('PwuStateChanged', 'PROFESSIONAL_WORK_UNIT', unit, moveOf('EXECUTING', 'EXECUTING', 'SUCCEEDED', 'UNASSESSED', [planId, ...supporting]), actor);
	};

	put('PROFESSIONAL_WORK_ARCHITECTURE', 'pwa_parts', { name: 'Synthetic PWA', publicationStatus: 'PUBLISHED', rootPwuTypeId: 'type_root' });
	put('UNDERTAKING', undertaking, { name: 'Synthetic Undertaking', status: 'ACTIVE' });
	put('PWU_TYPE', 'type_root', { pwaId: 'pwa_parts', workDischarge: 'HUMAN', permittedChildTypeIds: ['type_delivery', 'type_person'] });
	put('PWU_TYPE', 'type_delivery', { pwaId: 'pwa_parts', workDischarge: 'MODEL', permittedChildTypeIds: [] });
	put('PWU_TYPE', 'type_person', { pwaId: 'pwa_parts', pwuKind: 'PRODUCT_BASELINE_PROMOTION', workDischarge: 'HUMAN', permittedChildTypeIds: [] });
	objects.push(
		unitObject('pwu_root', { title: 'Root', pwuTypeId: 'type_root', workLifecycleState: 'EXECUTING', executionState: 'NOT_STARTED', assuranceState: 'UNASSESSED' }),
		unitObject('pwu_delivery', { title: 'Delivery', pwuTypeId: 'type_delivery', parentWorkUnitId: 'pwu_root', ...satisfied }),
		unitObject(person, { title: 'Person decision', pwuTypeId: 'type_person', parentWorkUnitId: 'pwu_root', dependencyIds: ['pwu_delivery'], ...completedStep })
	);
	put('EXECUTION_PLAN', 'plan_delivery', { workUnitId: 'pwu_delivery', steps: [{ id: 'step_delivery', stepState: 'SUCCEEDED' }] });
	put('EXECUTION_PLAN', plan, { workUnitId: person, semanticVersion: 1, steps: [{ id: step, stepType: 'TRANSFORMATION', stepState: 'SUCCEEDED' }] });

	// An archive holds each unit’s states in its events: they begin at its proposal.
	for (const pwuId of ['pwu_delivery', person]) proposedUnit<StoredEvent['actor']>(emit, pwuId, 'Synthetic unit', sponsor);
	takenUp<StoredEvent['actor']>(emit, { pwuId: 'pwu_delivery', planId: 'plan_delivery', stepId: 'step_delivery' }, model);
	artifact(delivered, 'work-product', 'text/plain', deliveryBytes, 'pwu_delivery', 'step_delivery#1', model);
	completed('plan_delivery', 'step_delivery', 'attempt_delivery', delivered, 'pwu_delivery', model, { executionProvenance: { executedBy: model } }, []);
	accepted<StoredEvent['actor']>(emit, 'pwu_delivery', sponsor);

	takenUp<StoredEvent['actor']>(emit, { pwuId: person, planId: plan, stepId: step }, sponsor);
	const record: PersonDecisionRecord = { schemaVersion: 1, undertakingId: undertaking, pwuId: person, planId: plan, stepId: step, executionAttemptId: 'attempt_person',
		attemptKey: step + '#1', decisionId: decision, candidate: { fixtureCandidateId: candidate },
		delivery: { artifactId: delivered, semanticVersion: 1, contentHash: deliveryHash } };
	const judgment = { decisionType, subjectObjectIds: [person, plan, delivered, candidate], selectedOption: decisionType === 'APPROVAL' ? 'ACCEPT' : 'REJECT',
		rationale: withResidualRisks('Synthetic rationale.', 'None in this fixture.') };
	const subjectSemanticVersions = { [person]: 1, [plan]: 1, [delivered]: 1, [candidate]: 1 };
	const proposed = emit('DecisionProposed', 'DECISION', decision, { ...judgment, authority: { ...sponsor, displayName: 'Fixture sponsor' }, status: 'PROPOSED' });
	emit('DecisionEffective', 'DECISION', decision, { ...judgment, decisionId: decision, subjectSemanticVersions, effectiveAt: '2026-10-11T00:03:00.000Z' });
	put('DECISION', decision, { ...judgment, authority: sponsor, status: 'EFFECTIVE', subjectSemanticVersions }, proposed);
	artifact(reference, PERSON_DECISION_ARTIFACT_TYPE, 'application/json', writePersonDecisionRecord(record), person, record.attemptKey, sponsor);
	completed(plan, step, record.executionAttemptId, reference, person, sponsor, {
		executionProvenance: { originType: 'HUMAN_DECISION', producingExecutionAttemptId: record.attemptKey, executedBy: { ...sponsor, displayName: 'Fixture sponsor' } },
		structuredResult: { personDecision: record }
	}, [decision]);
	return { objects, events, content };
}

type Fields = Readonly<Record<string, unknown>>;
/** The lane’s own record of that run: `ofPerson` changes what it kept of the person’s unit, `ofRun` what it kept of the run. */
function laneOf(ofPerson: Fields = {}, ofRun: Fields = {}): LaneRows {
	const begun = { status: 200, envelopeType: 'success', timedOutAfterMs: null };
	return {
		run: { mode: 'dry', half: 'B', authoring: { pwaId: 'pwa_parts' }, end: { reason: 'complete' }, units: [{ order: 1, slug: 'root', unitId: 'pwu_root' },
			{ order: 2, slug: 'delivery', unitId: 'pwu_delivery' }, { order: 3, slug: 'person-decision', unitId: person, beginExecute: begun, ...ofPerson }], ...ofRun },
		boot: { startedAt: '2026-10-11T00:00:00.000Z', overlay: { JPWB_DEMO_DB: 'fixture/demo.sqlite' } },
		posts: [], actions: [], archives: [], archiveRead: '06-final', problems: []
	};
}

const isCandidate: VerifyPersonCandidate = ({ record, candidateId }) => record.candidate.fixtureCandidateId === candidate && candidateId === candidate;
const personExecution = { sponsor, verifyCandidate: isCandidate };
const reportOf = (rows: StoreRows, lane: LaneRows = laneOf()): RunReport => buildRunReport(rows, lane, { accountNames, personExecution }).report;
/** The report of a run that went on from `inherited`, the archive as the run before it left it. */
const continuedReportOf = (rows: StoreRows, inherited: StoreRows): RunReport => buildRunReport(rows, laneOf(), { accountNames, personExecution, continuation: {
	pwaId: 'pwa_parts', undertakingId: undertaking, inherited, predecessor: { predecessorId: 'synthetic-predecessor', startedAt: null,
		endReason: 'paused-for-person', endedAt: '2026-10-11T00:05:00.000Z', archiveRead: '06-final', archivesPresent: ['06-final'], inheritedBoundary: '00-inherited' }
} }).report;
const same: RowsEdit = (rows) => rows;

function cellOf(report: RunReport, stage: string, row = 'person-decision') {
	const found = report.matrix.find((cell) => cell.stage === stage && cell.row === row);
	if (found === undefined) throw new Error(`The report has no stage ${stage} cell for ${row}`);
	return found;
}
/** Every completion of the person’s plan that the report’s audit lists as one made by hand. */
function handCompletionsOf(report: RunReport): number {
	const act = report.audit.acts.find((entry) => entry.act === 'completeStep');
	if (act === undefined) throw new Error('The report has no completeStep audit');
	return act.found.filter((finding) => finding.aggregateId === plan).length;
}
const performedLine = (decisionType: string) =>
	`a HUMAN leaf performed its effective ${decisionType} Decision in the exact archived completion; no model execution is required`;
/** What the report makes of the person’s unit, whose row a replacement can rename: its work credited at stage 3, and its completion left to the audit. */
function creditIn(report: RunReport) {
	const row = report.units.find((unit) => unit.unitId === person)?.slug;
	return { performed: cellOf(report, '3', row).basis.includes(performedLine('APPROVAL')), handCompletions: handCompletionsOf(report) };
}
const CREDITED = { performed: true, handCompletions: 0 };
/** The unit was no person’s step when it completed: its completion is one more made by hand. */
const NO_PERSON_STEP = { performed: false, handCompletions: 1 };
/** The completion is a person’s, and it is not the one the unit’s chosen plan and step came to. */
const NOT_THIS_COMPLETION = { performed: false, handCompletions: 0 };

const LATER = 10_000;
const PERSON_PROPOSED = ['DecisionProposed', decision] as const;
/** The judgment's first act: what is recorded before it was there when the sponsor judged. */
const PERSON_JUDGING = ['PwuShapingStarted', person] as const;
const PERSON_HOP: Which = ['PwuStateChanged', person, (payload) => payload.newState === 'EXECUTING' && payload.executionState === 'SUCCEEDED'];
const supersession = (id: string, successor: string, change: Partial<StoredEvent> = {}, fields: Fields = {}) => ({
	eventType: 'PwuSuperseded', aggregateType: 'PROFESSIONAL_WORK_UNIT', aggregateId: id, actor: sponsor,
	payload: { supersedingWorkUnitId: successor, workLifecycleState: 'SUPERSEDED', ...fields }, ...change });
/** The unit is replaced before the person decides: the event, and the state it left. */
const replaced = (id: string, successor: string, change: Partial<StoredEvent> = {}, fields: Fields = {}) => allOf(
	onState(id, { workLifecycleState: 'SUPERSEDED', supersedingWorkUnitId: successor }), added(supersession(id, successor, change, fields), 'before', PERSON_JUDGING));
const planned = { workLifecycleState: 'PROPOSED', executionState: 'NOT_PLANNED', assuranceState: 'UNASSESSED' };
/** The person’s unit has a child, and another unit stands beside it that can replace the child. */
const withChild = allOf(
	withObject(unitObject('pwu_child', { title: 'Child', pwuTypeId: 'type_delivery', parentWorkUnitId: person, ...planned })),
	withObject(unitObject('pwu_next', { title: 'Next', pwuTypeId: 'type_delivery', parentWorkUnitId: 'pwu_root', ...planned })));
const childReplaced = (change: Partial<StoredEvent> = {}, fields: Fields = {}) => allOf(withChild, replaced('pwu_child', 'pwu_next', change, fields));
const elsewhere = (id: string, state: Fields) =>
	withObject(unitObject(id, { undertakingId: 'und_other', title: id, pwuTypeId: 'type_delivery', ...planned, ...state }));
/** Another unit of the Undertaking, no child of the person’s, is replaced before the person decides. */
const siblingReplaced = (change: Partial<StoredEvent> = {}, fields: Fields = {}) => allOf(
	withObject(unitObject('pwu_sibling', { title: 'Sibling', pwuTypeId: 'type_delivery', parentWorkUnitId: 'pwu_root', ...planned })),
	withObject(unitObject('pwu_next', { title: 'Next', pwuTypeId: 'type_delivery', parentWorkUnitId: 'pwu_root', ...planned })),
	replaced('pwu_sibling', 'pwu_next', change, fields));

describe('L17c-7 the report asks whether the unit was a person’s step when it completed', () => {
	it.each<readonly [title: string, edit: RowsEdit]>([
		['a completed leaf declared HUMAN is a person’s step', same],
		['a unit whose one child was replaced before the completion is a person’s step', childReplaced()],
		['a unit beside one that was replaced before the completion is a person’s step', siblingReplaced()],
		['a child in another Undertaking does not make the unit a composite', elsewhere('pwu_foreign', { parentWorkUnitId: person })],
		['a replacement in another Undertaking is not read',
			allOf(elsewhere('pwu_foreign', {}), elsewhere('pwu_foreign_next', {}), replaced('pwu_foreign', 'pwu_foreign_next'))],
		['a replacement recorded on another type of record is not read',
			added(supersession(person, 'pwu_delivery', { aggregateType: 'EXECUTION_PLAN' }), 'before', PERSON_JUDGING)]
	])('L17c-7: %s', (_title, edit) => {
		expect(creditIn(reportOf(edit(recorded())))).toEqual(CREDITED);
	});

	it.each<readonly [title: string, edit: RowsEdit]>([
		['a unit with a current child at the completion was no person’s step', withChild],
		['a unit first recorded after the completion was no person’s step', onObject(person, { firstSequence: LATER })],
		['a unit whose type was first recorded after the completion was no person’s step', onObject('type_person', { firstSequence: LATER })],
		['a child’s replacement with no event ID gives the unit no credit', childReplaced({ eventId: undefined })],
		['a child’s replacement that left it in another state gives the unit no credit', childReplaced({}, { workLifecycleState: 'ABANDONED' })],
		['a child’s replacement by a unit first recorded after the completion gives the unit no credit',
			allOf(childReplaced(), onObject('pwu_next', { firstSequence: LATER }))],
		['a child replaced twice gives the unit no credit', allOf(childReplaced(), added(supersession('pwu_child', 'pwu_next'), 'before', PERSON_JUDGING))],
		['a child and its successor that replace each other give the unit no credit', allOf(childReplaced(), replaced('pwu_next', 'pwu_child'))],
		['a unit itself replaced before the completion was no person’s step', allOf(
			withObject(unitObject('pwu_person_next', { title: 'Person decision again', pwuTypeId: 'type_person', parentWorkUnitId: 'pwu_root', ...planned })),
			replaced(person, 'pwu_person_next'))]
	])('L17c-7: %s', (_title, edit) => {
		expect(creditIn(reportOf(edit(recorded())))).toEqual(NO_PERSON_STEP);
	});

	it.each<readonly [title: string, edit: RowsEdit]>([
		['is malformed', siblingReplaced({}, { unknownField: true })],
		['has no event ID', siblingReplaced({ eventId: undefined })],
		['left it in another state', siblingReplaced({}, { workLifecycleState: 'ABANDONED' })],
		['names a unit first recorded after the completion', allOf(siblingReplaced(), onObject('pwu_next', { firstSequence: LATER }))],
		['is recorded twice', allOf(siblingReplaced(), added(supersession('pwu_sibling', 'pwu_next'), 'before', PERSON_JUDGING))]
	])('L17c-7: a replacement of a unit that is no child is not passed over, and the person’s unit has no credit, when it %s', (_title, edit) => {
		expect(creditIn(reportOf(edit(recorded())))).toEqual(NO_PERSON_STEP);
	});

	it.each<readonly [title: string, edit: RowsEdit]>([
		['a leaf declared HUMAN of another kind than Baseline Acceptance is no person’s step', onState('type_person', { pwuKind: 'REQUIREMENTS_SPECIFICATION' })],
		['a leaf declared HUMAN whose type records no kind is no person’s step', onState('type_person', { pwuKind: undefined })]
	])('L17c-7 (red first): %s', (_title, edit) => {
		expect(creditIn(reportOf(edit(recorded())))).toEqual(NO_PERSON_STEP);
	});

	it('L17c-7: a person’s completion on a unit the report has no row for stays in the audit', () => {
		// Half A reads its five declared units by title, and this Undertaking’s units bear none of them.
		const report = reportOf(recorded(), laneOf({}, { half: 'A' }));
		expect(report.units.map((unit) => unit.unitId)).not.toContain(person);
		expect(handCompletionsOf(report)).toBe(1);
		expect(handCompletionsOf(reportOf(recorded()))).toBe(0);
	});
});

const laterPlan = withObject({ id: 'plan_person_later', objectType: 'EXECUTION_PLAN', firstSequence: LATER,
	state: { workUnitId: person, semanticVersion: 1, steps: [{ id: step, stepType: 'TRANSFORMATION', stepState: 'SUCCEEDED' }] } });
const started = (change: Partial<StoredEvent> = {}, stepId = step) => added({ eventType: 'ExecutionStepStarted', aggregateType: 'EXECUTION_PLAN', aggregateId: plan,
	actor: sponsor, payload: { stepId, stepState: 'RUNNING' }, ...change }, 'after', PERSON_HOP);

describe('L17c-7 the report credits a person’s completion to its own plan, step and attempt alone', () => {
	it.each<readonly [title: string, edit: RowsEdit]>([
		['the last event of the person’s own step is its completion', same],
		['a later start on another plan, of a step with the same ID, is not this step’s', started({ aggregateId: 'plan_delivery' })],
		['a later start of another step of the plan is not this step’s', started({}, 'step_other')],
		['a later step event on another type of record with the plan’s ID is not this step’s', started({ aggregateType: 'PROFESSIONAL_WORK_UNIT' })],
		['a later tactical change that names the step is no end of its attempt', started({ eventType: 'TacticalChangeApplied',
			payload: { executionPlanId: plan, stepId: step, changeType: 'fixture', authorizingPolicyId: 'pol_fixture' } })]
	])('L17c-7: %s', (_title, edit) => {
		expect(creditIn(reportOf(edit(recorded())))).toEqual(CREDITED);
	});

	it.each<readonly [title: string, edit: RowsEdit]>([
		['a step started again after the person’s completion is not credited with it', started()],
		['a step the archive does not hold as SUCCEEDED is not credited', onState(plan, { steps: [{ id: step, stepType: 'TRANSFORMATION', stepState: 'RUNNING' }] })]
	])('L17c-7: %s', (_title, edit) => {
		expect(creditIn(reportOf(edit(recorded())))).toEqual(NOT_THIS_COMPLETION);
	});

	it('L17c-7 (red first): no completion of a step that has a later plan is credited, and the person’s own stays in the audit', () => {
		expect(creditIn(reportOf(laterPlan(recorded())))).toEqual({ performed: false, handCompletions: 1 });
	});
});

/** A declared review: its assessment, its policy, and what it came to. */
type Review = readonly [assessment: string, policy: string, disposition: 'SATISFIED' | 'INCONCLUSIVE' | 'REJECTED'];
const PROMOTION = 'pol_baseline_promotion';
const DISCLOSURE = 'pol_assumption_disclosure';
const reviewer = { actorId: 'assurance-reviewer-1', actorType: 'AGENT', executionInstanceId: 'jpwb-assurance-review' } as const;

/** One event more at the archive’s end, as the page’s next act records it. */
const recordedNext = (eventType: string, aggregateType: string, aggregateId: string, payload: Fields, actor: StoredEvent['actor'] = sponsor): RowsEdit => (rows) => {
	const sequence = rows.events.length + 1;
	return { ...rows, events: [...rows.events,
		{ sequence, eventId: 'evt_parts_' + sequence, actor, eventType, aggregateType, aggregateId, payload, commandId: 'ui-' + sequence }] };
};
/** One assessment of a unit, from its request to its completion. The reviewer makes the disclosure review, and the sponsor every other. */
const judged = (unit: string, [assessmentId, assurancePolicyId, disposition]: Review, validatorId = 'fixture.validator'): RowsEdit => {
	const issuer = assurancePolicyId === DISCLOSURE ? reviewer : sponsor;
	const evaluator = { ...issuer, displayName: 'Fixture evaluator' };
	const subjects = { subjectObjectIds: [unit], subjectSemanticVersions: { [unit]: 1 } };
	const named = { assessmentId, assurancePolicyId, ...subjects };
	const next = (eventType: string, payload: Fields) => recordedNext(eventType, 'ASSURANCE_ASSESSMENT', assessmentId, payload, issuer);
	return allOf(
		// The policy was created before its first assessment.
		(rows) => rows.events.some(({ eventType, aggregateId }) => eventType === 'AssurancePolicyCreated' && aggregateId === assurancePolicyId) ? rows :
			allOf(recordedNext('AssurancePolicyCreated', 'ASSURANCE_POLICY', assurancePolicyId, policyWith(assurancePolicyId, 'FX-01')),
				recordedNext('AssurancePolicyActivated', 'ASSURANCE_POLICY', assurancePolicyId, { policyId: assurancePolicyId }))(rows),
		next('AssuranceAssessmentRequested', AssuranceAssessmentRequestedPayloadSchema.parse({ ...named, policySemanticVersion: 1, claimIds: [] })),
		(rows) => withObject({ id: assessmentId, objectType: 'ASSURANCE_ASSESSMENT', firstSequence: rows.events.length,
			state: { assurancePolicyId, policyVersion: '1.0.0', ...subjects, assessmentState: disposition, evaluator } })(rows),
		next('AssuranceEvidenceRequired', AssuranceEvidenceRequiredPayloadSchema.parse({ assessmentId, assurancePolicyId, requiredEvidenceIds: [] })),
		next('AssuranceEvaluatorSelected', AssuranceEvaluatorSelectedPayloadSchema.parse({ assessmentId, evaluator, independenceRequirement: 'HUMAN' })),
		next('AssuranceAssessmentStarted', AssuranceAssessmentStartedPayloadSchema.parse({ ...named, policyVersion: '1.0.0', claimIds: [] })),
		next('AssuranceCriterionEvaluated', AssuranceCriterionEvaluatedPayloadSchema.parse({ assessmentId, criterionId: 'FX-01',
			result: ({ SATISFIED: 'MET', INCONCLUSIVE: 'UNABLE_TO_DETERMINE', REJECTED: 'NOT_MET' } as const)[disposition] })),
		next('AssuranceAssessmentCompleted', AssuranceAssessmentCompletedPayloadSchema.parse({ ...named, policyVersion: '1.0.0', disposition,
			evidenceConsideredIds: [], observationIds: [], residualUncertainty: [], recommendedControlActions: [], validatorId,
			validatorVersion: '1', independenceResult: 'VERIFIED' })));
};
const reviewed = (review: Review): RowsEdit => judged(person, review);
/** The unit’s next state: the event, and the object as the event left it. */
const unitMoved = (previousState: string, newState: string, assuranceState: string, supportingObjectIds: readonly string[] = []): RowsEdit => allOf(
	recordedNext('PwuStateChanged', 'PROFESSIONAL_WORK_UNIT', person, moveOf(previousState, newState, 'SUCCEEDED', assuranceState, supportingObjectIds)),
	onState(person, { workLifecycleState: newState, assuranceState }));
/** The strictest of the reviews decides the unit’s assurance, and one that did not conclude leaves it being assessed. */
const folded = (reviews: readonly Review[], cited: readonly string[]): RowsEdit => {
	const reaching = (sought: Review[2]) => reviews.filter(([, , disposition]) => disposition === sought).map(([assessment]) => assessment);
	if (reaching('REJECTED').length > 0) return unitMoved('UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'REJECTED', reaching('REJECTED'));
	return reaching('INCONCLUSIVE').length > 0 ? same : unitMoved('UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SATISFIED', cited);
};
/** The sponsor’s Record Assurance: the reviewer’s verdicts, the demonstration sign-off, the sponsor’s own review, and the unit under assurance. */
const recordAssurance = (...reviews: readonly Review[]): RowsEdit => allOf(
	...reviews.filter(([, policy]) => policy !== PROMOTION).map(reviewed), reviewed(['asm_demo', DEMO_POLICY_ID, 'SATISFIED']),
	...reviews.filter(([, policy]) => policy === PROMOTION).map(reviewed),
	unitMoved('EXECUTING', 'EVIDENCE_PENDING', 'EVIDENCE_REQUIRED'), unitMoved('EVIDENCE_PENDING', 'UNDER_ASSURANCE', 'READY_FOR_ASSESSMENT'),
	unitMoved('UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'ASSESSING', ['asm_demo']), folded(reviews, ['asm_demo', ...reviews.map(([assessment]) => assessment)]));
const markSatisfied = unitMoved('UNDER_ASSURANCE', 'SATISFIED', 'SATISFIED');
const PASSED: readonly Review[] = [['asm_disclosure', DISCLOSURE, 'SATISFIED'], ['asm_promotion', PROMOTION, 'SATISFIED']];
const signedOff = allOf(recordAssurance(...PASSED), markSatisfied);
/**
 * The sponsor’s re-run of the declared reviews that did not conclude: the reviewer’s new verdicts, the sponsor’s Decision, the sponsor’s own new
 * verdict, and the unit’s assurance by the latest verdict of each policy, `standing` among them.
 */
const reviewsRerun = (id: string, unconcluded: readonly string[], reviews: readonly Review[], standing: readonly Review[] = []): RowsEdit => {
	const subjectObjectIds = [person, ...unconcluded];
	const judgment = { decisionType: 'REPLAN', subjectObjectIds, selectedOption: DECLARED_RERUN_OPTION, rationale: 'Synthetic re-run.' };
	const authority = { ...sponsor, displayName: 'Fixture sponsor' };
	const subjectSemanticVersions = { [person]: 1 };
	const latest = [...reviews, ...standing];
	return allOf(
		...reviews.filter(([, policy]) => policy !== PROMOTION).map(reviewed),
		recordedNext('DecisionProposed', 'DECISION', id,
			DecisionProposedPayloadSchema.parse({ ...judgment, authority, status: 'PROPOSED', consideredObservationIds: [] })),
		(rows) => withObject({ id, objectType: 'DECISION', firstSequence: rows.events.length,
			state: { ...judgment, authority, status: 'EFFECTIVE', subjectSemanticVersions } })(rows),
		recordedNext('DecisionEffective', 'DECISION', id, DecisionEffectivePayloadSchema.parse({ ...judgment, decisionId: id, subjectSemanticVersions,
			effectiveAt: '2026-10-11T00:04:00.000Z' })),
		...reviews.filter(([, policy]) => policy === PROMOTION).map(reviewed),
		folded(latest, latest.map(([assessment]) => assessment)));
};
/** The sponsor’s Abandon, which leaves the unit’s assurance as it was. */
const abandoned = allOf(recordedNext('PwuAbandoned', 'PROFESSIONAL_WORK_UNIT', person,
	{ abandonmentDecisionId: 'dec_abandon', workLifecycleState: 'ABANDONED' }), onState(person, { workLifecycleState: 'ABANDONED' }));
/** The sponsor withdraws their Decision: the event, and the object as it left it. */
const withdrawn = allOf(recordedNext('DecisionRevoked', 'DECISION', decision,
	DecisionRevokedPayloadSchema.parse({ revocationRationale: 'Synthetic withdrawal.', status: 'REVOKED' })), onState(decision, { status: 'REVOKED' }));

describe('L17c-7 the person’s row of the report, cell by cell', () => {
	const upstream = 'its upstream phase was not assured (the lane’s record)';
	const rejection = 'the REJECTION establishes performed execution and supplies no positive satisfaction or Baseline progression';
	const withdrawal = (made: string) => `a later native revocation withdrew that HUMAN ${made} by this archive's cutoff`;
	it.each<readonly [title: string, decisionType: 'APPROVAL' | 'REJECTION', ofPerson: Fields, basis: readonly string[]]>([
		['an approval’s stage 3 says the Decision and nothing of a rejection', 'APPROVAL', {}, [performedLine('APPROVAL')]],
		['a rejection’s stage 3 says that it satisfies nothing', 'REJECTION', {}, [performedLine('REJECTION'), rejection]],
		['an upstream phase that was not assured is said at stage 3', 'APPROVAL', { upstreamNotAssured: true }, [performedLine('APPROVAL'), upstream]],
		['an upstream phase that was assured is not said at stage 3', 'APPROVAL', { upstreamNotAssured: false }, [performedLine('APPROVAL')]]
	])('L17c-7: %s', (_title, decisionType, ofPerson, basis) => {
		expect(cellOf(reportOf(recorded(decisionType), laneOf(ofPerson)), '3')).toMatchObject({ value: 'as intended', registerIds: [], basis });
	});

	const axes = (lifecycle: string, assurance: string, stepState = 'SUCCEEDED') =>
		`person-decision: lifecycle ${lifecycle}, assurance ${assurance}, step ${stepState}`;
	const facts = (lifecycle: string, assurance: string, decisionType = 'APPROVAL') =>
		`${axes(lifecycle, assurance)}; effective HUMAN ${decisionType} in the exact archived completion`;
	const SIGNED_OFF = 'the archive records the sponsor’s Baseline Promotion assessment, Record Assurance and Mark Satisfied in order';
	it.each<readonly [title: string, edit: RowsEdit, cell: Fields]>([
		['a step its sponsor signed off is as intended', signedOff, { value: 'as intended', registerIds: [], basis: [facts('SATISFIED', 'SATISFIED'), SIGNED_OFF] }],
		['a unit whose step is still running is not counted done',
			allOf(signedOff, onState(plan, { steps: [{ id: step, stepType: 'TRANSFORMATION', stepState: 'RUNNING' }] })),
			{ value: 'broke', registerIds: ['REG-F-511'],
				basis: [`${axes('SATISFIED', 'SATISFIED', 'RUNNING')}, execution SUCCEEDED`, 'a unit that stops can never be run again, only abandoned'] }],
		['a unit that was begun and has no plan is said to have no step', allOf(signedOff, withoutObject(plan)),
			{ value: 'broke', registerIds: ['REG-F-511'],
				basis: [`${axes('SATISFIED', 'SATISFIED', 'none')}, execution SUCCEEDED`, 'a unit that stops can never be run again, only abandoned'] }]
	])('L17c-7: %s', (_title, edit, cell) => {
		expect(cellOf(reportOf(edit(recorded())), '7')).toMatchObject(cell);
	});

	it('L17c-7 (red first): a satisfied leaf declared HUMAN of another kind is not counted done by its approval', () => {
		const otherKind = onState('type_person', { pwuKind: 'REQUIREMENTS_SPECIFICATION' });
		expect(cellOf(reportOf(allOf(signedOff, otherKind)(recorded())), '7')).toMatchObject({ value: 'broke', registerIds: [], basis: [
			axes('SATISFIED', 'SATISFIED'), expect.stringContaining('no model ran for this unit') as unknown, 'the output the archive records for this unit: ' + reference] });
	});

	const NOTHING = 'the archive records neither Record Assurance nor Mark Satisfied of this step';
	const NOT_MARKED = 'Record Assurance is recorded, and Mark Satisfied is not';
	const NOT_CONCLUDED = 'Record Assurance is recorded, and a declared review of this step did not conclude';
	const UNFINISHED = 'a person: the sponsor’s sign-off of this step is not finished';
	const ATTEMPTED = 'its sign-off was attempted and the unit is not SATISFIED';
	it.each<readonly [title: string, edit: RowsEdit, cell: Fields]>([
		['a step with nothing of its sign-off recorded is not reached', same,
			{ value: 'not reached', registerIds: [], basis: [facts('EXECUTING', 'UNASSESSED'), NOTHING] }],
		['a step abandoned before its sign-off is not reached', abandoned,
			{ value: 'not reached', registerIds: [], basis: [facts('ABANDONED', 'UNASSESSED'), NOTHING] }],
		['a step assured and not marked satisfied is owed to a person', recordAssurance(...PASSED),
			{ value: null, owedTo: UNFINISHED, basis: [NOT_MARKED, facts('UNDER_ASSURANCE', 'SATISFIED')] }],
		['a step with a declared review that did not conclude is owed to a person',
			recordAssurance(['asm_disclosure', DISCLOSURE, 'INCONCLUSIVE'], ['asm_promotion', PROMOTION, 'SATISFIED']),
			{ value: null, owedTo: UNFINISHED, basis: [NOT_CONCLUDED, facts('UNDER_ASSURANCE', 'ASSESSING')] }],
		['a step its declared reviews rejected was attempted', recordAssurance(['asm_disclosure', DISCLOSURE, 'REJECTED'], ['asm_promotion', PROMOTION, 'SATISFIED']),
			{ value: 'broke', registerIds: [], basis: [facts('UNDER_ASSURANCE', 'REJECTED'), ATTEMPTED] }],
		['a step abandoned after Record Assurance was attempted', allOf(recordAssurance(...PASSED), abandoned),
			{ value: 'broke', registerIds: [], basis: [facts('ABANDONED', 'SATISFIED'), ATTEMPTED] }],
		['a marked unit whose assurance is no longer SATISFIED is not counted done', allOf(signedOff, onState(person, { assuranceState: 'INVALIDATED' })),
			{ value: 'broke', registerIds: [], basis: [facts('SATISFIED', 'INVALIDATED'), ATTEMPTED] }]
	])('L17c-7 (red first): %s', (_title, edit, cell) => {
		expect(cellOf(reportOf(edit(recorded())), '7')).toMatchObject(cell);
	});

	it.each<readonly [title: string, ofPerson: Fields]>([
		['no sign-off of it', {}],
		['a Record Assurance it pressed', { signOff: { offered: true, recordAssurance: { status: 200, envelopeType: 'success' }, markSatisfied: null } }],
		['a sign-off it held back', { signOff: { offered: true, notPressed: 'Synthetic reason.', recordAssurance: null, markSatisfied: null } }]
	])('L17c-7 (red first): the archive alone says how far a sponsor’s sign-off went when the lane’s row holds %s', (_title, ofPerson) => {
		const read = (edit: RowsEdit) => cellOf(reportOf(edit(recorded()), laneOf(ofPerson)), '7');
		expect(read(same)).toMatchObject({ value: 'not reached', basis: [facts('EXECUTING', 'UNASSESSED'), NOTHING] });
		expect(read(recordAssurance(...PASSED))).toMatchObject({ value: null, basis: [NOT_MARKED, facts('UNDER_ASSURANCE', 'SATISFIED')] });
	});

	const promotionOpen = recordAssurance(['asm_disclosure', DISCLOSURE, 'SATISFIED'], ['asm_promotion', PROMOTION, 'INCONCLUSIVE']);
	const disclosureOpen = recordAssurance(['asm_disclosure', DISCLOSURE, 'INCONCLUSIVE'], ['asm_promotion', PROMOTION, 'SATISFIED']);
	const disclosed: Review = ['asm_disclosure', DISCLOSURE, 'SATISFIED'];
	const promoted: Review = ['asm_promotion', PROMOTION, 'SATISFIED'];
	it.each<readonly [title: string, edit: RowsEdit]>([
		['the sponsor’s own Baseline Promotion review', allOf(promotionOpen,
			reviewsRerun('dec_rerun', ['asm_promotion'], [['asm_promotion_2', PROMOTION, 'SATISFIED']], [disclosed]))],
		['another declared review, the sponsor’s own standing from Record Assurance', allOf(disclosureOpen,
			reviewsRerun('dec_rerun', ['asm_disclosure'], [['asm_disclosure_2', DISCLOSURE, 'SATISFIED']], [promoted]))],
		['both declared reviews', allOf(recordAssurance(['asm_disclosure', DISCLOSURE, 'INCONCLUSIVE'], ['asm_promotion', PROMOTION, 'INCONCLUSIVE']),
			reviewsRerun('dec_rerun', ['asm_disclosure', 'asm_promotion'], [['asm_disclosure_2', DISCLOSURE, 'SATISFIED'], ['asm_promotion_2', PROMOTION, 'SATISFIED']]))],
		['the sponsor’s own review, re-run twice', allOf(promotionOpen,
			reviewsRerun('dec_rerun', ['asm_promotion'], [['asm_promotion_2', PROMOTION, 'INCONCLUSIVE']], [disclosed]),
			reviewsRerun('dec_rerun_2', ['asm_promotion_2'], [['asm_promotion_3', PROMOTION, 'SATISFIED']], [disclosed]))]
	])('L17c-7: a sign-off that a re-run finished is credited as one finished at once, after a re-run of %s', (_title, edit) => {
		expect(cellOf(reportOf(allOf(edit, markSatisfied)(recorded())), '7')).toMatchObject({ value: 'as intended', registerIds: [],
			basis: [facts('SATISFIED', 'SATISFIED'), SIGNED_OFF] });
		expect(cellOf(reportOf(edit(recorded())), '7')).toMatchObject({ value: null, owedTo: UNFINISHED,
			basis: [NOT_MARKED, facts('UNDER_ASSURANCE', 'SATISFIED')] });
	});

	it('L17c-7: a sign-off whose re-run did not conclude either is not finished', () => {
		const again = reviewsRerun('dec_rerun', ['asm_disclosure'], [['asm_disclosure_2', DISCLOSURE, 'INCONCLUSIVE']], [promoted]);
		expect(cellOf(reportOf(allOf(disclosureOpen, again)(recorded())), '7')).toMatchObject({ value: null, owedTo: UNFINISHED,
			basis: [NOT_CONCLUDED, facts('UNDER_ASSURANCE', 'ASSESSING')] });
	});

	it('L17c-7 (red first): the whole run says why a step its sponsor has not finished signing off is not determined', () => {
		const report = reportOf(recordAssurance(...PASSED)(recorded()));
		expect(cellOf(report, '7', 'whole run').basis).toContain('person-decision: not determined — ' + NOT_MARKED);
	});

	const reconciled = (made: string) => ({ value: null, registerIds: [], owedTo: `a person needs to reconcile the impact of the withdrawn Baseline Acceptance ${made} (ASR-15)` });
	it.each<readonly [title: string, edit: RowsEdit, basis: readonly string[]]>([
		['the unit stands satisfied', allOf(signedOff, withdrawn), [withdrawal('approval'), facts('SATISFIED', 'SATISFIED'), SIGNED_OFF]],
		['the unit was challenged since', allOf(signedOff, withdrawn, unitMoved('SATISFIED', 'CHALLENGED', 'SATISFIED')),
			[withdrawal('approval'), facts('CHALLENGED', 'SATISFIED'), SIGNED_OFF]]
	])('L17c-7: an approval withdrawn after its sign-off is said to be withdrawn, and the sign-off to be recorded, when %s', (_title, edit, basis) => {
		expect(cellOf(reportOf(edit(recorded())), '7')).toMatchObject({ ...reconciled('approval'), basis });
	});

	it.each<readonly [title: string, edit: RowsEdit, basis: readonly string[]]>([
		['nothing of its sign-off is recorded', withdrawn, [withdrawal('approval'), facts('EXECUTING', 'UNASSESSED')]],
		['Record Assurance is recorded and Mark Satisfied is not', allOf(recordAssurance(...PASSED), withdrawn),
			[withdrawal('approval'), facts('UNDER_ASSURANCE', 'SATISFIED')]],
		['Mark Satisfied came after the withdrawal', allOf(recordAssurance(...PASSED), withdrawn, markSatisfied),
			[withdrawal('approval'), facts('SATISFIED', 'SATISFIED')]]
	])('L17c-7 (red first): stage 7 says that a withdrawn approval was withdrawn, and credits nothing, when %s', (_title, edit, basis) => {
		expect(cellOf(reportOf(edit(recorded())), '7')).toMatchObject({ ...reconciled('approval'), basis });
	});

	it('L17c-7 (red first): stage 7 says that a withdrawn rejection was withdrawn', () => {
		expect(cellOf(reportOf(withdrawn(recorded('REJECTION'))), '7')).toMatchObject({ ...reconciled('rejection'),
			basis: [withdrawal('rejection'), facts('EXECUTING', 'UNASSESSED', 'REJECTION')] });
	});

	it.each<readonly [title: string, decisionType: 'APPROVAL' | 'REJECTION', edit: RowsEdit, basis: readonly string[]]>([
		['an approval withdrawn before its sign-off', 'APPROVAL', withdrawn, [performedLine('APPROVAL'), withdrawal('approval')]],
		['an approval withdrawn after its sign-off', 'APPROVAL', allOf(signedOff, withdrawn), [performedLine('APPROVAL'), withdrawal('approval')]],
		['a withdrawn rejection', 'REJECTION', withdrawn, [performedLine('REJECTION'), rejection, withdrawal('rejection')]]
	])('L17c-7 (red first): stage 3 says that the step was performed and the Decision withdrawn, for %s', (_title, decisionType, edit, basis) => {
		expect(cellOf(reportOf(edit(recorded(decisionType))), '3')).toMatchObject({ value: 'as intended', registerIds: [], basis });
	});

	const otherWork: RowsEdit = (rows) => withObject({ id: 'art_other_work', objectType: 'ARTIFACT', firstSequence: LATER,
		state: { ...stateOf(rows, reference), artifactType: 'work-product', storageKey: 'fixture/art_other_work' } })(rows);
	const unansweredReviewOf = (subject: string) => withObject({ id: 'asm_review', objectType: 'ASSURANCE_ASSESSMENT', firstSequence: LATER + 1,
		state: { assurancePolicyId: 'floor.reasoning-review', subjectObjectIds: [subject], assessmentState: 'INCONCLUSIVE' } });
	const answeredReviewOf = (subject: string, assessmentState: string) => allOf(
		withObject({ id: 'asm_' + subject, objectType: 'ASSURANCE_ASSESSMENT', firstSequence: LATER + 1,
			state: { assurancePolicyId: 'floor.reasoning-review', subjectObjectIds: [subject], assessmentState } }),
		withObject({ id: 'mex_' + subject, objectType: 'MODEL_EXCHANGE', firstSequence: LATER, state: { plane: 'ASSURANCE',
			assurancePolicyId: 'floor.reasoning-review', subjectObjectId: subject, attemptOrdinal: 1, disposition: 'ACCEPTED' } }));
	const none = '0 commands became evidence';
	it.each<readonly [title: string, decisionType: 'APPROVAL' | 'REJECTION', edit: RowsEdit]>([
		['an approval', 'APPROVAL', same],
		['a rejection', 'REJECTION', same],
		['and does not count a review of that record', 'APPROVAL', unansweredReviewOf(reference)]
	])('L17c-7 (red first): stage 4 of a person’s step says that its output is the sponsor’s Decision record, %s', (_title, decisionType, edit) => {
		expect(cellOf(reportOf(edit(recorded(decisionType))), '4')).toMatchObject({ value: 'not reached', registerIds: [],
			basis: [none, 'its output is the sponsor’s Decision record, which no model review covers'] });
	});

	it('L17c-7: stage 4 counts and judges the reviews of other work the unit recorded, and not one of the Decision’s own record', () => {
		const both = allOf(otherWork, answeredReviewOf('art_other_work', 'SATISFIED'), answeredReviewOf(reference, 'REJECTED'));
		expect(cellOf(reportOf(both(recorded())), '4')).toMatchObject({ value: 'as intended', basis: [none, '1 review, each answered SATISFIED'] });
	});

	it('L17c-7: an unanswered review of other work the unit recorded still breaks stage 4', () => {
		const { value, basis } = cellOf(reportOf(allOf(otherWork, unansweredReviewOf('art_other_work'))(recorded())), '4');
		expect(value).toBe('broke');
		expect(basis).toEqual([none, expect.stringContaining('the review of work product art_other_work is ')]);
	});

	it('L17c-7: a review of other work that was never sent breaks stage 4 though no register entry names why', () => {
		const notSent: RowsEdit = added({ eventType: 'AssuranceObservationRecorded', aggregateType: 'ASSURANCE_OBSERVATION', aggregateId: 'obs_review',
			payload: { assessmentId: 'asm_review', findingCode: 'VALIDATOR_EXECUTION_FAILED', severity: 'MATERIAL', statement: 'Synthetic refusal.' } }, 'after', PERSON_HOP);
		const cell = cellOf(reportOf(allOf(otherWork, unansweredReviewOf('art_other_work'), notSent)(recorded())), '4');
		expect(cell).toMatchObject({ value: 'broke', registerIds: [], basis: [none, 'the review of work product art_other_work is not-sent'] });
	});

	it('L17c-7: a unit that was begun and has no plan never reached its reviews', () => {
		expect(cellOf(reportOf(withoutObject(plan)(recorded())), '4')).toMatchObject({ value: 'not reached', basis: ['the phase never ran'] });
	});

	it('L17c-7: commands that cannot be counted leave stage 4 to a person though the unit has no work product', () => {
		// A model’s unit whose one try got no answer, in a run whose archives hold no listing of the runs captured.
		const unit = 'pwu_unanswered';
		const unanswered = allOf(
			withObject(unitObject(unit, { title: 'Unanswered', pwuTypeId: 'type_delivery', parentWorkUnitId: 'pwu_root',
				workLifecycleState: 'EXECUTING', executionState: 'RUNNING', assuranceState: 'UNASSESSED' })),
			withObject({ id: 'plan_unanswered', objectType: 'EXECUTION_PLAN', firstSequence: LATER,
				state: { workUnitId: unit, steps: [{ id: 'step_unanswered', stepState: 'FAILED' }] } }),
			withObject({ id: 'mex_unanswered', objectType: 'MODEL_EXCHANGE', firstSequence: LATER,
				state: { plane: 'EXECUTION', subjectObjectId: unit, disposition: 'NO_RESPONSE' } }));
		const cell = cellOf(reportOf(unanswered(recorded())), '4', 'unanswered');
		expect(cell).toMatchObject({ value: null, owedTo: K5_OWED });
		expect(cell.basis).toContain('no work product was recorded, so nothing was reviewed');
	});

	it('L17c-7: a step that is not SUCCEEDED has its last work product read at the floor and not an earlier completion’s', () => {
		const second: RowsEdit = (rows) => withObject({ id: 'art_second', objectType: 'ARTIFACT', firstSequence: LATER,
			state: { ...stateOf(rows, delivered), storageKey: 'fixture/art_second' } })(rows);
		const missing = (id: string) => FLOOR_POLICIES.map((policy) => `work product ${id}: ${policy} MISSING`);
		const completed = cellOf(reportOf(second(recorded())), '5a', 'delivery');
		expect(completed).toMatchObject({ value: 'broke', basis: ['the step SUCCEEDED with its floor not satisfied', ...missing(delivered)] });
		const running = allOf(second, onState('plan_delivery', { steps: [{ id: 'step_delivery', stepState: 'RUNNING' }] }));
		const stopped = cellOf(reportOf(running(recorded())), '5a', 'delivery');
		expect(stopped).toMatchObject({ value: 'as intended', basis: ['the step did not complete, and the floor refused it', ...missing('art_second')] });
	});
});

type Shown = NonNullable<StoredContent['declaredWork']>;
/** A model asked about a unit on the assurance plane, its prompt and its answer kept; `declaredWork` is what the prompt showed of the work it was given. */
const asked = (unit: string, assurancePolicyId: string, change: Fields = {}, declaredWork?: Shown): RowsEdit => (rows) => {
	const id = `mex_${unit}_${assurancePolicyId}`;
	const kept = ['prompt', 'answer'].map((part): StoredContent => {
		const bytes = `The ${part} of ${id}.`;
		const [contentHash, byteSize] = ['sha256:' + sha256Hex(bytes), bytes.length];
		return { storageKey: `fixture/${id}/${part}`, contentHash, byteSize, purged: false, actualHash: contentHash, actualSize: byteSize,
			...(declaredWork === undefined ? {} : { declaredWork }) };
	});
	const [materializedInputRef, answerSpanRef] = kept.map(({ storageKey, contentHash, byteSize }) => ({ status: 'STORED', storageKey, contentHash, byteSize }));
	return { ...withObject({ id, objectType: 'MODEL_EXCHANGE', firstSequence: LATER, state: { plane: 'ASSURANCE', assurancePolicyId, subjectObjectId: unit,
		attemptOrdinal: 1, disposition: 'ACCEPTED', materializedInputRef, answerSpanRef, ...change } })(rows), content: [...(rows.content ?? []), ...kept] };
};

describe('L17c-7 what the reviewers of a unit made of others were given of a person’s step below it', () => {
	const INTENT = 'pol_intent_preservation';
	const CUT = '[CUT FOR THIS REVIEW: a synthetic declaration.]';
	/** The root begun and completed, then judged by its declared review, whose one call was shown `declaredWork`. */
	const rootJudged = (declaredWork: Shown): RowsEdit => allOf(
		withObject({ id: 'plan_root', objectType: 'EXECUTION_PLAN', firstSequence: LATER,
			state: { workUnitId: 'pwu_root', steps: [{ id: 'step_root', stepState: 'SUCCEEDED' }] } }),
		judged('pwu_root', ['asm_root', INTENT, 'SATISFIED'], DECLARED_REVIEW_VALIDATORS[0]), onState('pwu_root', satisfied),
		asked('pwu_root', INTENT, {}, declaredWork));
	const whole = rootJudged({ cuts: [], workProducts: ['Delivery'], commands: [] });
	/** A unit recorded by its proposal, one step of it completed, and a unit replaced. */
	const made = (id: string, state: Fields): RowsEdit => allOf(
		recordedNext('PwuProposed', 'PROFESSIONAL_WORK_UNIT', id, { pwuId: id, ...planned, shapeIntegrityState: 'PRESERVED' }),
		(rows) => withObject(unitObject(id, state, rows.events.length))(rows));
	const worked = (id: string, put: Fields): RowsEdit => allOf(
		withObject({ id: 'plan_' + id, objectType: 'EXECUTION_PLAN', firstSequence: LATER, state: { workUnitId: id, steps: [{ id: 'step_' + id, stepState: 'SUCCEEDED' }] } }),
		recordedNext('ExecutionStepSucceeded', 'EXECUTION_PLAN', 'plan_' + id, { executionStepId: 'step_' + id, executionAttemptId: 'attempt_' + id,
			outputArtifactIds: [], proposedEvidenceIds: [], detectedAssumptionIds: [], resultingExecutionState: 'SUCCEEDED', ...put }));
	const replacedBy = (id: string, successor: string): RowsEdit => allOf(
		recordedNext('PwuSuperseded', 'PROFESSIONAL_WORK_UNIT', id, { supersedingWorkUnitId: successor, workLifecycleState: 'SUPERSEDED' }),
		onState(id, { workLifecycleState: 'SUPERSEDED', supersedingWorkUnitId: successor }));
	const between = allOf(
		withObject({ id: 'type_between', objectType: 'PWU_TYPE', firstSequence: 0,
			state: { pwaId: 'pwa_parts', workDischarge: 'HUMAN', permittedChildTypeIds: ['type_delivery', 'type_person'] } }),
		made('pwu_between', { title: 'Release', pwuTypeId: 'type_between', parentWorkUnitId: 'pwu_root', ...satisfied }), worked('pwu_between', {}),
		onState('pwu_delivery', { parentWorkUnitId: 'pwu_between' }), onState(person, { parentWorkUnitId: 'pwu_between' }));
	const checks = allOf(made('pwu_checks', { title: 'Checks', pwuTypeId: 'type_delivery', parentWorkUnitId: 'pwu_root', ...satisfied }),
		worked('pwu_checks', { proposedEvidenceIds: ['evd_checks'] }));
	const decidedAs = (lifecycle: string, assurance: string) =>
		`Person decision contributed none, its output a person’s Decision and no work (lifecycle ${lifecycle}, assurance ${assurance})`;
	const DECIDED = decidedAs('SATISFIED', 'SATISFIED');
	const ALL_SHOWN = `and what their prompts showed of it — ${INTENT} (1 call): all of it, uncut`;
	it.each<readonly [title: string, edit: RowsEdit, given: string]>([
		['the prompt showed all of the work', whole, `the work of Delivery; ${DECIDED}; ${ALL_SHOWN}`],
		['the prompt was cut', rootJudged({ cuts: [CUT], workProducts: ['Delivery'], commands: [] }),
			`the work of Delivery; ${DECIDED}; and what their prompts showed of it — ${INTENT} (1 call): the work products of "Delivery" and no command, ` +
			`cut as the host declared: ${CUT}`],
		['another unit holds no completion',
			allOf(withObject(unitObject('pwu_next', { title: 'Next', pwuTypeId: 'type_delivery', parentWorkUnitId: 'pwu_root', ...planned })), whole),
			`the work of Delivery; Next contributed none, holding no completion (lifecycle PROPOSED, assurance UNASSESSED); ${DECIDED}; ${ALL_SHOWN}`],
		['the archive does not prove who completed the step', allOf(whole, withoutEvent(PERSON_PROPOSED)), `the work of Delivery; ${DECIDED}; ${ALL_SHOWN}`],
		['the sponsor withdrew their Decision since', allOf(whole, withdrawn), `the work of Delivery; ${DECIDED}; ${ALL_SHOWN}`],
		['the archive holds the Decision’s output only by its event and its completion', allOf(whole, withoutObject(reference)), `the work of Delivery; ${DECIDED}; ${ALL_SHOWN}`],
		['a unit made of others, with no work of its own, stands between them', allOf(between, whole), `the work of Delivery; ${DECIDED}; ${ALL_SHOWN}`],
		['another unit ran commands and put out nothing', allOf(checks, whole), `the work of Delivery, Checks; ${DECIDED}; ${ALL_SHOWN}`]
	])('L17c-7 (red first): a person’s step is said to have given no work, where %s', (_title, edit, given) => {
		const report = reportOf(allOf(signedOff, edit)(recorded()));
		expect(cellOf(report, '7', 'whole run').basis[0]).toBe('root: as intended — its declared reviews were given ' + given);
		expect(report.answer.alwaysStated.join('\n')).toContain(`(REG-D-111 (2); root: ${given})`);
	});

	it('L17c-7 (red first): a step whose sponsor rejected the delivery is said to have given no work', () => {
		const report = reportOf(allOf(abandoned, whole)(recorded('REJECTION')));
		expect(report.answer.alwaysStated.join('\n'))
			.toContain(`(REG-D-111 (2); root: the work of Delivery; ${decidedAs('ABANDONED', 'UNASSESSED')}; ${ALL_SHOWN})`);
	});

	/** The root replaced after its review: what its row says that review was given. */
	const rootSince = allOf(made('pwu_root_next', { title: 'Root', pwuTypeId: 'type_root', ...planned }), replacedBy('pwu_root', 'pwu_root_next'));
	it.each<readonly [title: string, before: RowsEdit, since: RowsEdit]>([
		['a unit replaced before the review gave it nothing', allOf(
			made('pwu_first', { title: 'First delivery', pwuTypeId: 'type_delivery', parentWorkUnitId: 'pwu_root', ...satisfied }),
			worked('pwu_first', { outputArtifactIds: [delivered] }), replacedBy('pwu_first', 'pwu_delivery')), same],
		['a unit recorded after the review was not there', same, made('pwu_later', { title: 'Later', pwuTypeId: 'type_delivery', parentWorkUnitId: 'pwu_root', ...planned })],
		['a unit replaced after the review had given it its work', same, allOf(
			made('pwu_second', { title: 'Second delivery', pwuTypeId: 'type_delivery', parentWorkUnitId: 'pwu_root_next', ...planned }), replacedBy('pwu_delivery', 'pwu_second'))],
		['a unit kept from under an earlier root gave the review its work', allOf(
			made('pwu_root_first', { title: 'Root', pwuTypeId: 'type_root', ...satisfied }), onState('pwu_delivery', { parentWorkUnitId: 'pwu_root_first' }),
			replacedBy('pwu_root_first', 'pwu_root')), same]
	])('L17c-7 (red first): the units named are those below it as its review was asked, where %s', (_title, before, since) => {
		const report = reportOf(allOf(before, signedOff, whole, since, rootSince)(recorded()));
		const slug = report.units.find((unit) => unit.unitId === 'pwu_root')?.slug;
		expect(report.answer.alwaysStated.join('\n')).toContain(`(REG-D-111 (2); ${slug}: the work of Delivery; ${DECIDED}; ${ALL_SHOWN})`);
	});

	const shownNothing: Shown = { cuts: [CUT], workProducts: [], commands: [] };
	it('L17c-7: a call made for the root’s own work is not read as one of its reviews', () => {
		const itsOwn = asked('pwu_root', 'pol_none', { plane: 'EXECUTION' }, shownNothing);
		expect(cellOf(reportOf(allOf(signedOff, whole, itsOwn)(recorded())), '7', 'whole run').basis[0])
			.toBe(`root: as intended — its declared reviews were given the work of Delivery; ${DECIDED}; ${ALL_SHOWN}`);
	});

	it('L17c-7: nothing is said of whose work the reviewers of a person’s step were given, as no unit stands below it', () => {
		const byModel = onPayload(['AssuranceAssessmentCompleted', 'asm_promotion'], { validatorId: DECLARED_REVIEW_VALIDATORS[0] });
		const signed = cellOf(reportOf(signedOff(recorded())), '7');
		expect(signed.value).toBe('as intended');
		expect(cellOf(reportOf(allOf(signedOff, byModel, asked(person, PROMOTION, {}, shownNothing))(recorded())), '7')).toEqual(signed);
	});
});

describe('L17c-7 the models asked for a person’s step are its declared reviews’', () => {
	const read = (count: number) => ({ value: 'as intended', registerIds: [], basis: [
		`${count} of ${count} exchange(s) can be read: what each model was asked and what it answered, each holding what its record claims`,
		'standing: the bytes are readable only from the content store (REG-F-528)'] });
	const NONE_ASKED = { value: 'not reached', registerIds: [], basis: ['no model was asked anything for this phase'] };
	const promotionAsked = allOf(signedOff, asked(person, PROMOTION));

	it('L17c-7 (red first): stage 8 of a person’s step counts each call of its declared reviews', () => {
		expect(cellOf(reportOf(promotionAsked(recorded())), '8')).toMatchObject(read(1));
		expect(cellOf(reportOf(allOf(promotionAsked, asked(person, DISCLOSURE))(recorded())), '8')).toMatchObject(read(2));
	});

	it('L17c-7 (red first): a call made before the run this one went on from is counted too', () => {
		const rows = promotionAsked(recorded());
		expect(cellOf(continuedReportOf(rows, rows), '8')).toMatchObject(read(1));
	});

	const below = withObject(unitObject('pwu_below', { title: 'Below', pwuTypeId: 'type_delivery', parentWorkUnitId: person, ...satisfied }));
	it.each<readonly [title: string, edit: RowsEdit, row: string, cell: Fields]>([
		['are counted for a step whose type the archive does not hold, by its Decision', allOf(promotionAsked, withoutObject('type_person')), 'person-decision', read(1)],
		['are not counted for a unit of a person’s type that has another below it', allOf(promotionAsked, below), 'person-decision', NONE_ASKED],
		['are not counted for a unit without a unit below it that no person performs', asked('pwu_delivery', DISCLOSURE), 'delivery', NONE_ASKED]
	])('L17c-7: the calls made before the run this one went on from %s', (_title, edit, row, cell) => {
		const rows = edit(recorded());
		expect(cellOf(continuedReportOf(rows, rows), '8', row)).toMatchObject(cell);
		expect(cellOf(reportOf(rows), '8', row), 'CONTROL — in a run that went on from none').toMatchObject(read(1));
	});

	it('L17c-7 (red first): the calls of its declared reviews are counted where the archive does not prove who completed the step too', () => {
		const rows = allOf(promotionAsked, withoutEvent(PERSON_PROPOSED))(recorded());
		expect(cellOf(reportOf(rows), '3').basis.join('\n')).toContain('could not prove from the archive that the sponsor’s Decision completed its step');
		for (const report of [reportOf(rows), continuedReportOf(rows, rows)]) expect(cellOf(report, '8')).toMatchObject(read(1));
	});

	it('L17c-7 (red first): stage 8 of a unit made of others counts the calls of its declared reviews, and in a run that went on from another this run’s alone', () => {
		const rows = allOf(asked('pwu_delivery', DISCLOSURE), withObject(unitObject('pwu_part', { title: 'Part', pwuTypeId: 'type_delivery',
			parentWorkUnitId: 'pwu_delivery', ...satisfied })))(recorded());
		expect(cellOf(reportOf(rows), '8', 'delivery')).toMatchObject(read(1));
		expect(cellOf(continuedReportOf(rows, rows), '8', 'delivery')).toMatchObject(NONE_ASKED);
	});

	it.each<readonly [title: string, edit: RowsEdit, cell: Fields]>([
		['none where its reviews asked no model', signedOff, NONE_ASKED],
		['none that asked about another unit', allOf(signedOff, asked('pwu_delivery', PROMOTION)), NONE_ASKED],
		['a call on the execution plane once', allOf(signedOff, asked(person, PROMOTION, { plane: 'EXECUTION' })), read(1)]
	])('L17c-7: stage 8 of a person’s step counts %s', (_title, edit, cell) => {
		expect(cellOf(reportOf(edit(recorded())), '8')).toMatchObject(cell);
	});

	it('L17c-7: stage 8 of a unit a model worked on counts the calls it counted before', () => {
		const both = allOf(asked('pwu_delivery', 'pol_none', { plane: 'EXECUTION' }), asked('pwu_delivery', DISCLOSURE));
		expect(cellOf(reportOf(both(recorded())), '8', 'delivery')).toMatchObject(read(1));
	});

	it('L17c-7: stage 8 counts once a call for a unit’s own work that nothing was accepted from', () => {
		const unanswered = asked('pwu_delivery', 'pol_none', { plane: 'EXECUTION', disposition: 'NO_RESPONSE' });
		expect(cellOf(reportOf(unanswered(recorded())), '8', 'delivery')).toMatchObject(read(1));
	});

	it('L17c-7: in a run that went on from another, stage 8 of a unit a model worked on counts the earlier calls of its own work alone', () => {
		const rows = allOf(asked('pwu_delivery', 'pol_none', { plane: 'EXECUTION' }), asked(delivered, DISCLOSURE))(recorded());
		expect(cellOf(reportOf(rows), '8', 'delivery')).toMatchObject(read(2));
		expect(cellOf(continuedReportOf(rows, rows), '8', 'delivery')).toMatchObject(read(1));
	});
});

describe('L17c-7 what a run that ended withheld says of a step the sponsor performed', () => {
	const ROOT_WAITS = 'not started: it waits for "Person decision" (EXECUTING) to be accepted';
	const NOT_OFFERED = 'not started: its row offered no Begin & Execute';
	/** The record of a run that went on after the sponsor’s Decision: the lane presses no person’s step, and the root waits for this one. */
	const lane = (notStarted: string | null = NOT_OFFERED) => laneOf({}, { end: { reason: 'withheld' }, units: [
		{ order: 1, slug: 'root', title: 'Root', unitId: 'pwu_root', beginExecute: null, notStarted: ROOT_WAITS },
		{ order: 2, slug: 'delivery', title: 'Delivery', unitId: 'pwu_delivery', beginExecute: null, notStarted: null,
			recordedState: { lifecycleState: 'SATISFIED' } },
		{ order: 3, slug: 'person-decision', title: 'Person decision', unitId: person, beginExecute: null, notStarted }] });
	const listed = (reason: string) => [{ slug: 'root', title: 'Root', reason: ROOT_WAITS }, { slug: 'person-decision', title: 'Person decision', reason }];
	const BY_SPONSOR = 'performed by the sponsor on the page, not pressed by the lane; stage 7 says how far its sign-off went';

	it.each<readonly [title: string, notStarted: string | null]>([
		['the page’s row offered no start', NOT_OFFERED],
		['the lane recorded no reason', null]
	])('L17c-7 (red first): the step is listed as performed by the sponsor, not as not started, where %s', (_title, notStarted) => {
		const report = reportOf(recorded(), lane(notStarted));
		expect(report.run.withheld).toEqual(listed(BY_SPONSOR));
		expect(renderMarkdown(report)).toContain(`- **Withheld (design D24):** Root — ${ROOT_WAITS}; Person decision — ${BY_SPONSOR}.`);
	});

	it.each<readonly [title: string, decisionType: 'APPROVAL' | 'REJECTION', edit: RowsEdit]>([
		['the sponsor rejected the delivery', 'REJECTION', same],
		['the sponsor withdrew their approval since', 'APPROVAL', withdrawn]
	])('L17c-7: the step is listed as performed by the sponsor, where %s', (_title, decisionType, edit) => {
		expect(reportOf(edit(recorded(decisionType)), lane()).run.withheld).toEqual(listed(BY_SPONSOR));
	});

	it('L17c-7 (red first): a completed step whose Decision is not credited is not listed as not started, and why it is not credited is said', () => {
		const rows = recorded();
		expect(reportOf(withoutEvent(PERSON_PROPOSED)(rows), lane()).run.withheld).toEqual(listed('completed, not pressed by the lane; the report could ' +
			'not prove from the archive that the sponsor’s Decision completed its step'));
		expect(buildRunReport(rows, lane(), { accountNames }).report.run.withheld).toEqual(listed('completed, not pressed by the lane; this report was given ' +
			'no sponsor to check a person’s Decision against, as only the report of a continued run is'));
	});

	it.each<readonly [title: string, edit: RowsEdit, notStarted: string]>([
		['a step the archive does not hold as completed is listed in the lane’s words',
			onState(plan, { steps: [{ id: step, stepType: 'TRANSFORMATION', stepState: 'RUNNING' }] }), NOT_OFFERED],
		['a reason that does not say the step was not started is kept', same, 'the inherited rejected sign-off remains unresolved']
	])('L17c-7: %s', (_title, edit, notStarted) => {
		expect(reportOf(edit(recorded()), lane(notStarted)).run.withheld).toEqual(listed(notStarted));
	});
});

describe('L17c-7 the authoring the person’s steps are listed beside', () => {
	it('L17c-7: the authoring is stated as the lane recorded it', () => {
		const authoring = { pwaId: 'pwa_parts', candidate: { status: 'ACCEPTABLE', candidateHash: 'sha256:candidate', detail: 'Synthetic detail.' },
			authorModel: { configured: 'author-configured', resolved: 'author-resolved' }, reviewer: 'reviewer-recorded' };
		expect(reportOf(recorded(), laneOf({}, { authoring })).authoring).toMatchObject({ pwaId: 'pwa_parts',
			candidate: { status: 'ACCEPTABLE', hash: 'sha256:candidate', detail: 'Synthetic detail.' },
			author: { configured: 'author-configured', resolved: 'author-resolved' }, reviewer: 'reviewer-recorded' });
	});

	it('L17c-7: the author and the reviewer the lane did not name are the ones the store’s own floor names', () => {
		const checkOf = (policy: string, subject: string, state: Fields) => withObject({ id: 'asm_' + policy, objectType: 'ASSURANCE_ASSESSMENT', firstSequence: LATER,
			state: { assurancePolicyId: policy, subjectObjectIds: [subject], assessmentState: 'SATISFIED', ...state } });
		const [first, second, review] = FLOOR_POLICIES;
		const rows = allOf(checkOf(first, 'pwa_parts', { evaluator: { providerId: 'host', modelId: 'checker' } }),
			checkOf(second, 'pwa_parts', { producer: { providerId: 'fixture', modelId: 'author' } }),
			checkOf(review, 'type_root', { evaluator: { providerId: 'fixture', modelId: 'reviewer' } }))(recorded());
		expect(reportOf(rows).authoring).toMatchObject({ author: { configured: null, resolved: 'fixture/author' }, reviewer: 'fixture/reviewer' });
		expect(reportOf(recorded()).authoring).toMatchObject({ author: { configured: null, resolved: null }, reviewer: null });
	});
});

describe('L17c-7 the person’s steps the candidate check named, as the report lists them', () => {
	const named = { typeId: 'type_person', name: 'Decide on the delivery', personStep: true, leaf: true, workDischarge: 'HUMAN' };
	const authoringOf = (types: unknown) =>
		reportOf(recorded(), laneOf({}, { authoring: { pwaId: 'pwa_parts', checks: { types, findings: [], refused: false } } }));

	it('L17c-7: a type the check named a person’s step is listed on one line', () => {
		const report = authoringOf([named, { ...named, typeId: 'type_second', name: 'Sign\r\noff | release' }]);
		expect(report.authoring?.personSteps).toEqual([{ typeId: 'type_person', typeName: 'Decide on the delivery' },
			{ typeId: 'type_second', typeName: 'Sign\r\noff | release' }]);
		const lines = renderMarkdown(report).split('\n').filter((line) => line.includes('Person step on'));
		expect(lines).toEqual(['  - Person step on "Decide on the delivery".', String.raw`  - Person step on "Sign off \| release".`]);
	});

	it.each<readonly [title: string, types: unknown]>([
		['a type the check did not name a person’s step is not listed', [{ ...named, personStep: undefined }]],
		['a composite is not listed as a person’s step', [{ ...named, leaf: false }]],
		['a type that declares its work a model’s is not listed as a person’s step', [{ ...named, workDischarge: 'MODEL' }]],
		['a type with a blank ID is not listed as a person’s step', [{ ...named, typeId: ' ' }]],
		['a type with a blank name is not listed as a person’s step', [{ ...named, name: ' ' }]],
		['checks that hold no list of types name no person’s step', { type_person: named }]
	])('L17c-7: %s', (_title, types) => {
		const report = authoringOf(types);
		expect(report.authoring).not.toBeNull();
		expect(report.authoring).not.toHaveProperty('personSteps');
		expect(renderMarkdown(report)).not.toContain('Person step on');
	});
});
