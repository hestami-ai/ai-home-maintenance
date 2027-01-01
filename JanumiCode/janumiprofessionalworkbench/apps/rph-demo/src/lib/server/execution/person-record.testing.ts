// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — A PERSON'S STEP RECORDED BY THE WORKBENCH'S OWN ACTS, AND THE RECORD READ WITH ONE FACT TOLD OTHERWISE:
// what the tests of the person step's readers and writer share. The pages' actions, the stage's batches and the sponsor's admitted session record it
// all on the test engine; no model and no program runs. An edit that finds nothing to change throws, so no case can pass because its change never
// happened.
// ⚠ THE CALLER sets RPH_DEMO_MODE and the sponsor's session digest before this module loads (`vi.hoisted`), and passes the presentation they match.
import {
	createValidatorRegistry, FLOOR_POLICY_IDS, identityProvenanceValidatorInstance, reasoningReviewResultFromJudgement, runFloorAndPlanRecording,
	schemaInvariantValidatorInstance, type Identity
} from '@janumipwb/rph-assurance';
import type { DomainEvent } from '@janumipwb/rph-contracts';
import { sha256Hex } from '@janumipwb/rph-contracts/hash';
import { driveAssessmentToAssessing, getObject, listPwus, recordAssuranceRecordingPlan, type EngineHandle } from '@janumipwb/rph-engine';
import type { StoredObject } from '@janumipwb/rph-ports';
import { writable } from 'svelte/store';
import { expect } from 'vitest';
import type { StoreRows } from '../../../../../../scripts/phase7/run-report-core.js';
import { actions as undertakings } from '../../../routes/undertakings/+page.server.js';
import { actions, load } from '../../../routes/undertakings/[id]/+page.server.js';
import { DEMO_POLICY_PAYLOAD } from '../assurance/demo-policy.js';
import { THEME_CONTEXT, type ThemeContext } from '../../theme.js';
import { reasoningReviewCriteria } from '../floor.js';
import { actingActor } from '../identity.js';
import { EXECUTION_TENANT_PREFIX, runSteps, type Step } from '../stage-deps.js';
import { admitSponsorSession, getArtifactStore, getEngine, hostNow, mintUiId, resetEngine, uiSession, type SponsorSession } from '../workbench.js';
import { beginExecuteSteps, chg } from './begin-execute-steps.js';
import { actionEvent } from './begin-execute.testing.js';
import { baselineConfirmationInput } from './person-baseline-candidate.js';
import { submitPersonJudgment, type PersonJudgmentSubmission } from './person-decision-writer.js';

export const RISK = {
	'risk.consequence': 'LOW', 'risk.uncertainty': 'LOW', 'risk.irreversibility': 'LOW', 'risk.securitySensitivity': 'LOW', 'risk.regulatoryExposure': 'NONE'
};
export const DELIVERY_TEXT = 'The delivery of the fixture Undertaking.';
export const SUPPORTING_TEXT = 'An investigation beside the delivery.';

/** One batch of steps, as the page commits it. */
export const recorded = (what: string, steps: readonly Step[]) => expect(runSteps(steps), 'arrangement: ' + what).toBeNull();

const [EXECUTOR, REVIEWER] = ['fixture-executor', 'fixture-reviewer'].map((modelId) => ({ actorType: 'AGENT', agentId: modelId, modelId })) as [Identity, Identity];
/** The floor's three reviews of one Evidence, recorded as the Workbench records them of every command a model ran: the ID of the one of its identity. */
async function floorReviewed(evidenceId: string): Promise<string> {
	const registry = createValidatorRegistry();
	registry.register(schemaInvariantValidatorInstance);
	registry.register(identityProvenanceValidatorInstance);
	const criteria = reasoningReviewCriteria(uiSession());
	const judgement = { findings: criteria.map(({ id }) => ({ criterionId: id, failed: false, statement: 'met' })), recommendation: 'SATISFIED' as const };
	registry.register({ policyId: FLOOR_POLICY_IDS.REASONING_REVIEW, validatorId: 'fixture.reasoning-review',
		evaluate: async (subject) => reasoningReviewResultFromJudgement(subject, REVIEWER, 'fixture.reasoning-review', judgement, criteria) });
	const plan = await runFloorAndPlanRecording(
		{ subjectId: evidenceId, objectType: 'EVIDENCE', semanticVersion: 1, isAiProduced: true, producer: EXECUTOR },
		{ schemaInvariant: { schemaValid: true, invariantViolations: [] },
			identityProvenance: { hasStableId: true, hasSemanticVersion: true, hasProvenance: true, hasProducer: true, traceComplete: true } },
		registry
	);
	const { assessmentIds } = recordAssuranceRecordingPlan(uiSession(), plan, {
		issuedAt: hostNow(), correlationId: 'fixture-floor:' + evidenceId, idPrefix: mintUiId('prfloor'), newId: mintUiId
	});
	return assessmentIds[plan.assessments.findIndex(({ policyId }) => policyId === FLOOR_POLICY_IDS.IDENTITY_PROVENANCE)]!;
}
/** The Evidence admitted by the Workbench's user, by the review named. No live run has recorded such an act: the sponsor's Decision admits what it considers. */
export const admittedByHand = (evidenceId: string, pwuId: string, admissibilityAssessmentId: string) => recorded('the Evidence is admitted', [
	['AdmitEvidence', 'EVIDENCE', evidenceId, { admissibilityAssessmentId, admittedScope: commandScope(pwuId), admittedClaimIds: [] }]
]);
const commandScope = (pwuId: string) => 'commands run by the executing model for work unit ' + pwuId;

/**
 * The unit's work done, as a live run records it: its plan run to its end, with one recorded text and the Evidence of a command it ran, which states that
 * command where `ran` gives it, and which nobody has admitted. `structuredResult` is what its completion states.
 */
export async function performed(pwuId: string, pwuTypeId: string, bytes: string, ran: object = {}, structuredResult: object = {}) {
	const [planId, stepId, artifactId, evidenceId] = [mintUiId('plan'), mintUiId('step'), mintUiId('art'), mintUiId('evd')];
	const producingExecutionAttemptId = stepId + '#1';
	const scope = commandScope(pwuId);
	const executedBy = actingActor(uiSession());
	const { storageProvider, storageKey, contentHash, byteSize } = await getArtifactStore().put({
		tenantPrefix: EXECUTION_TENANT_PREFIX, bytes, mediaType: 'text/plain', purgeability: 'RETAINED_BY_PARTICIPATION'
	});
	recorded('the work begins', beginExecuteSteps({ pwuId, planId, stepId, pwuTypeId, isModelStep: false, binding: undefined, bindingId: '' }));
	recorded('the work is recorded', [
		['RecordArtifact', 'ARTIFACT', artifactId, { artifactId, artifactType: 'work-product', mediaType: 'text/plain', storageProvider, storageKey, contentHash,
			byteSize, producingPwuId: pwuId, producingExecutionAttemptId, securityClassification: 'unclassified', retentionClass: 'retained-by-participation',
			status: 'recorded' }],
		['ProposeEvidence', 'EVIDENCE', evidenceId, { evidenceId, evidenceType: 'OBSERVATION', contentReference: { storageKey, producingExecutionAttemptId, ...ran },
			producedBy: executedBy, scope, limitations: ['A fixture command.'], capturedAt: '2026-12-24T00:00:00.000Z', supportsClaimIds: [], contradictsClaimIds: [] }]
	]);
	const identityReviewId = await floorReviewed(evidenceId);
	recorded('the work completes', [
		['CompleteExecutionStep', 'EXECUTION_PLAN', planId, { executionStepId: stepId, executionAttemptId: mintUiId('attempt'), resultStatus: 'SUCCEEDED',
			outputArtifactIds: [artifactId], proposedEvidenceIds: [evidenceId], detectedAssumptionIds: [], structuredResult,
			executionProvenance: { originType: 'DERIVED', executedBy } }],
		chg(pwuId, 'EXECUTING', 'EXECUTING', 'SUCCEEDED', 'UNASSESSED', 'PRESERVED', [planId])
	]);
	return { pwuId, planId, stepId, evidenceId, identityReviewId, producingPwuId: pwuId, artifactId, semanticVersion: 1, contentHash, storageKey };
}

/** What a case asks of its Undertaking before the sponsor's step is open. */
export interface PersonStepArrangement {
	/** More accepted work, `more`: a handbook, which the step requires as well, a page below it, and a survey the step does not require. Each has Evidence that
	 *  states the command that was run, the survey's too; the page's has been admitted, and no other. */
	readonly wide?: boolean;
	/** The kind of the other unit, the investigation: a requirement's definition unless another is given. */
	readonly supportingKind?: string;
	/** Asked, before the PWA is made, for the policies the step's type declares. */
	readonly policies?: () => Promise<readonly string[]>;
	/** Done first, with the delivery's unit: it answers what the Evidence of that work states of the command that was run, and its completion of the work. */
	readonly beforeTheWork?: (deliveryUnitId: string) => Promise<{ readonly ran?: object; readonly structuredResult?: object }>;
}

/**
 * An Undertaking whose Baseline Acceptance step is open to the sponsor: its delivery made and accepted, another unit's work recorded and not accepted,
 * and one release candidate of the delivery created and confirmed. `judge` records the sponsor's Decision over them.
 */
export async function openPersonStep(
	presentation: string,
	{ wide = false, supportingKind = 'REQUIREMENT_DEFINITION', policies = async () => ['pol_baseline_promotion'], beforeTheWork = async () => ({}) }: PersonStepArrangement = {}
) {
	resetEngine('empty');
	const requiredAssurancePolicyIds = await policies();
	const [pwaId, deliveryType, supportingType, personTypeId, rootType] = [mintUiId('pwa'), ...['', '', '', ''].map(() => mintUiId('pwut'))] as [string, string, string, string, string];
	const define = (pwuTypeId: string, state: Readonly<Record<string, unknown>>): Step => ['DefinePwuType', 'PWU_TYPE', pwuTypeId, {
		pwuTypeId, pwaId, isRoot: false, permittedChildTypeIds: [], requiredInputs: [], requiredOutputs: [], requiredAssurancePolicyIds: [], ...state
	}];
	const types = wide ? { handbook: mintUiId('pwut'), page: mintUiId('pwut'), survey: mintUiId('pwut') } : undefined;
	const children = [deliveryType, supportingType, personTypeId, ...(types ? [types.handbook, types.survey] : [])];
	recorded('the PWA is published', [
		['CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { pwaId, name: 'Fixture', description: 'A delivery and a person’s step.', domain: 'software', version: '0.1.0' }],
		define(deliveryType, { pwuKind: 'REQUIREMENT_DEFINITION', name: 'Delivery', purpose: 'Make the delivery.', workDischarge: 'UNDECLARED', requiredOutputs: ['delivery'] }),
		define(supportingType, { pwuKind: supportingKind, name: 'Investigation', purpose: 'Look into it.', workDischarge: 'UNDECLARED' }),
		define(personTypeId, { pwuKind: 'PRODUCT_BASELINE_PROMOTION', name: 'Baseline Acceptance', purpose: 'Judge the delivery.', workDischarge: 'HUMAN',
			requiredInputs: wide ? ['delivery', 'handbook'] : ['delivery'], requiredAssurancePolicyIds }),
		...(types ? [
			define(types.handbook, { pwuKind: 'REQUIREMENT_DEFINITION', name: 'Handbook', purpose: 'Write the handbook.', workDischarge: 'UNDECLARED',
				requiredOutputs: ['handbook'], permittedChildTypeIds: [types.page], permittedChildren: [{ typeId: types.page, cardinality: 'M1' }] }),
			define(types.page, { pwuKind: 'REQUIREMENT_DEFINITION', name: 'Page', purpose: 'Write a page.', workDischarge: 'UNDECLARED' }),
			define(types.survey, { pwuKind: 'REQUIREMENT_DEFINITION', name: 'Survey', purpose: 'Ask the users.', workDischarge: 'UNDECLARED' })
		] : []),
		define(rootType, { pwuKind: 'PRODUCT_REALIZATION', name: 'Realization', purpose: 'Make and judge the delivery.', workDischarge: 'HUMAN', isRoot: true,
			permittedChildTypeIds: children, permittedChildren: children.map((typeId) => ({ typeId, cardinality: 'M1' })) }),
		['SubmitPwaForReview', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['ValidatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['PublishPwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { rootPwuTypeId: rootType }]
	]);
	const { created: undertakingId = '' } = await undertakings.create(actionEvent('create', { name: 'Fixture Undertaking', pwaId, ...RISK }) as never) as { created?: string };
	const engine = getEngine();
	const unitOf = (typeId: string) => listPwus(engine, undertakingId).find(({ state }) => state.pwuTypeId === typeId)!.id;
	const personId = unitOf(personTypeId);

	const accepted = async (typeId: string, bytes: string, ran?: object, structuredResult?: object) => {
		const done = await performed(unitOf(typeId), typeId, bytes, ran, structuredResult);
		for (const act of ['recordAssurance', 'markSatisfied'] as const)
			expect(await actions[act](actionEvent(act, { pwuId: done.pwuId }) as never), 'arrangement: ' + act).toMatchObject({ advanced: expect.any(String) });
		return done;
	};
	const { ran, structuredResult } = await beforeTheWork(unitOf(deliveryType));
	const work = await accepted(deliveryType, DELIVERY_TEXT, ran, structuredResult);
	const more = types ? {
		page: await accepted(types.page, 'A page of the handbook.', { command: ['node', '--test', 'a page.js'], exitCode: 0, timedOut: false }),
		handbook: await accepted(types.handbook, 'The handbook.', { command: ['node', 'links.js'], exitCode: 1, timedOut: false }),
		survey: await accepted(types.survey, 'What the users said.', { command: ['node', 'count.js'], exitCode: 0, timedOut: false })
	} : undefined;
	if (more) admittedByHand(more.page.evidenceId, more.page.pwuId, more.page.identityReviewId);
	const supporting = await performed(unitOf(supportingType), supportingType, SUPPORTING_TEXT);

	const admission = admitSponsorSession(presentation);
	if (!admission.ok) throw new Error('arrangement: the sponsor’s session was not admitted');
	const sponsor = admission.session;
	const pinOf = ({ artifactId, semanticVersion, contentHash }: typeof work) => ({ artifactId, semanticVersion, contentHash });
	const delivery = { undertakingId, acceptancePwuId: personId, ...pinOf(work) };
	const baselineId = mintUiId('base');
	expect(sponsor.dispatchBatch([{ commandType: 'CreateBaseline', targetAggregateType: 'BASELINE', targetAggregateId: baselineId,
		payload: { baselineType: 'RELEASE', itemObjectIds: [work.artifactId] } }], engine.readAllEvents().length).ok, 'arrangement: the release candidate').toBe(true);
	const candidate = baselineConfirmationInput(engine, delivery, { id: baselineId, semanticVersion: 1 })!;
	const confirmation = sponsor.confirmBaselineAcceptanceCandidate(candidate, engine.readAllEvents().length);
	const confirmationEventId = confirmation.results[0]?.producedEventIds[0];
	if (!confirmation.ok || !confirmationEventId) throw new Error('arrangement: the candidate was not confirmed');

	const submission: PersonJudgmentSubmission = {
		delivery, selectedEvidence: [{ evidenceId: work.evidenceId, semanticVersion: 1 }], selectedSupportingProducts: [pinOf(supporting)],
		confirmationEventId, decisionType: 'APPROVAL', rationale: 'The delivery meets its criteria.', residualRisks: 'Only the fixture was judged.'
	};
	/** An act of the sponsor's that begins now. */
	const act = () => ({ sponsor, expectedEventCount: engine.readAllEvents().length });
	const judge = async (change: Partial<PersonJudgmentSubmission> = {}) => {
		const judged = await submitPersonJudgment({ ...submission, ...change }, act(), getArtifactStore());
		if (!judged.ok) throw new Error('arrangement: the judgment was refused: ' + judged.reason);
		return judged;
	};
	return { engine, sponsor, undertakingId, personId, personTypeId, work, supporting, more, delivery, baselineId, candidate, confirmationEventId, submission, act, judge };
}

/** One press of the PWA page's own action on a policy, at the revision its form shows: the ID of the policy it made, or of the one it changed. */
export async function onPolicy(
	act: 'createPolicy' | 'activatePolicy' | 'editPolicy' | 'newPolicyVersion' | 'suspendPolicy', policyId: string, fields: Readonly<Record<string, string>> = {}
): Promise<string> {
	const { actions: pwa } = await import('../../../routes/pwa/[id]/+page.server.js');
	const expectedRevision = String(getEngine().loadObject(policyId)?.revision);
	const answer = await pwa[act](actionEvent(act, { policyId, expectedRevision, ...fields }) as never) as
		{ readonly status?: number; readonly newVersion?: string; readonly createdPolicy?: string };
	if (answer.status !== undefined) throw new Error(`arrangement: ${act} of ${policyId}: ${JSON.stringify(answer)}`);
	return answer.newVersion ?? answer.createdPolicy ?? policyId;
}
/** The Baseline Promotion policy so many versions on, each made from the one before by the PWA page. */
export async function promotionPolicyOn(versions: number): Promise<string> {
	let policyId = 'pol_baseline_promotion';
	for (let made = 0; made < versions; made += 1) policyId = await onPolicy('newPolicyVersion', policyId);
	return policyId;
}

/**
 * An assessment of `subjects` with one finding, completed, under a policy of the fixture's own that may assess each kind of object: as the reviewers of
 * Baseline Acceptance are shown it. Where that policy asks for another agent than the producer, the kernel ends the assessment instead.
 */
export function assessed(engine: EngineHandle, subjects: readonly string[], independenceRequirement: 'NONE' | 'DIFFERENT_AGENT' = 'NONE') {
	const [policyId, state] = independenceRequirement === 'NONE' ? ['pol_fixture_any', 'SATISFIED'] : ['pol_fixture_independent', 'INDEPENDENCE_VIOLATION'];
	const [assessmentId, observationId] = [mintUiId('asm'), mintUiId('obs')];
	const versions = Object.fromEntries(subjects.map((id) => [id, 1]));
	const statement = 'A note on ' + subjects.join();
	const evaluator = actingActor(uiSession());
	const steps: Step[] = getObject(engine, policyId) ? [] : [
		['CreateAssurancePolicy', 'ASSURANCE_POLICY', policyId, {
			...DEMO_POLICY_PAYLOAD, policyId, name: 'Fixture', independenceRequirement,
			applicableObjectTypes: ['PROFESSIONAL_WORK_UNIT', 'BASELINE', 'ARTIFACT'] }],
		['ActivateAssurancePolicy', 'ASSURANCE_POLICY', policyId, { policyId }]
	];
	driveAssessmentToAssessing((...command) => steps.push(command), {
		assessmentId, assurancePolicyId: policyId, policyVersion: DEMO_POLICY_PAYLOAD.version, subjectObjectIds: [...subjects], subjectSemanticVersions: versions, claimIds: []
	});
	recorded('an assessment of ' + subjects.join(), [
		...steps,
		['RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', observationId, {
			assessmentId, observationType: 'FINDING', findingCode: 'DEMO_UNFIT', severity: 'ADVISORY', statement }],
		['CompleteAssuranceAssessment', 'ASSURANCE_ASSESSMENT', assessmentId, {
			validatorResult: {
				validatorId: 'fixture', validatorVersion: '1', policyId, policyVersion: DEMO_POLICY_PAYLOAD.version, assessmentId, subjectObjectIds: subjects,
				subjectSemanticVersions: versions, claimResults: [], evidenceConsideredIds: [], evidenceRejected: [], observations: [],
				dispositionRecommendation: 'SATISFIED', recommendedControlActions: [], residualUncertainty: [], limitations: [], executionProvenance: { evaluator }
			},
			producer: evaluator
		}]
	]);
	return {
		id: assessmentId, policy: policyId, state, subjects: versions,
		findings: [{ code: 'DEMO_UNFIT', severity: 'ADVISORY', disposition: 'OPEN', statement }]
	};
}

/** What an engine has recorded: its objects by ID, its events in order, and the content its Artifacts point to. */
export interface PersonRecord {
	readonly objects: ReadonlyMap<string, StoredObject>;
	readonly events: readonly DomainEvent[];
	readonly content: ReadonlyMap<string, string>;
}
type Fields = Readonly<Record<string, unknown>>;
export type RecordEdit = (record: PersonRecord) => PersonRecord;

export async function recordOf(engine: EngineHandle): Promise<PersonRecord> {
	const events = engine.readAllEvents();
	const objects = new Map([...new Set(events.map(({ aggregateId }) => aggregateId))].flatMap((id) => {
		const row = engine.loadObject(id);
		return row ? [[id, row] as const] : [];
	}));
	const content = new Map<string, string>();
	for (const { objectType, state } of objects.values()) {
		const key = objectType === 'ARTIFACT' ? String((state as Fields).storageKey) : undefined;
		const bytes = key && await getArtifactStore().get(key);
		if (key && bytes !== undefined) content.set(key, bytes!);
	}
	return { events, objects, content };
}

/** A record as the run report reads it from an archive of the store: the rows `readStores` (`scripts/phase7/run-report.ts`) makes of it, each through JSON. */
export function archiveOf({ objects, events, content }: PersonRecord): StoreRows {
	const rows = {
		events: events.map(({ eventId, actor, eventType, aggregateType, aggregateId, commandId, correlationId, payload }, at) => ({
			sequence: at + 1, eventId, actor, eventType, aggregateType, aggregateId, commandId: commandId ?? null, correlationId: correlationId ?? null, payload
		})),
		objects: [...objects].map(([id, { objectType, state }]) =>
			({ id, objectType, state, firstSequence: events.findIndex(({ aggregateId }) => aggregateId === id) + 1 })),
		content: [...content].map(([storageKey, bytes]) => {
			const [contentHash, byteSize] = ['sha256:' + sha256Hex(bytes), Buffer.byteLength(bytes, 'utf8')];
			return { storageKey, contentHash, byteSize, purged: false, actualHash: contentHash, actualSize: byteSize };
		})
	};
	return JSON.parse(JSON.stringify(rows)) as StoreRows;
}

/** The engine and the content store of a record; `later` is what the engine reads from the `from`th look at its events on, the first being 1. */
export function hostOf(record: PersonRecord, later?: { readonly record: PersonRecord; readonly from: number }) {
	let looks = 0;
	const now = () => later && looks >= later.from ? later.record : record;
	const reads: string[] = [];
	return {
		engine: { loadObject: (id: string) => now().objects.get(id), readAllEvents: () => { looks += 1; return [...now().events]; } } as unknown as EngineHandle,
		content: { get: async (key: string) => { reads.push(key); return record.content.get(key); } },
		/** The content keys read so far, and how often the events were looked at. */
		reads, looks: () => looks
	};
}

/** The fields with a value: a record leaves an absent one out. */
const present = (fields: Fields): Record<string, unknown> => Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
/** One event of the record: its type, the record it is on and, where that has several of the type, which one its payload shows. */
export type Which = readonly [eventType: string, aggregateId: string, where?: (payload: Fields) => boolean];

export function eventAt({ events }: PersonRecord, [eventType, aggregateId, where]: Which): DomainEvent {
	const found = events.filter((event) => event.eventType === eventType && event.aggregateId === aggregateId && (where?.(event.payload as Fields) ?? true));
	if (found.length !== 1) throw new Error(`The record has ${found.length} ${eventType} of ${aggregateId}, not one`);
	return found[0]!;
}
function rowOf({ objects }: PersonRecord, id: string): StoredObject {
	const row = objects.get(id);
	if (!row) throw new Error(`The record has no object ${id}`);
	return row;
}

export const allOf = (...edits: readonly RecordEdit[]): RecordEdit => (record) => edits.reduce((now, edit) => edit(now), record);
export const onRow = (id: string, change: Partial<StoredObject>): RecordEdit => (record) =>
	({ ...record, objects: new Map([...record.objects, [id, { ...rowOf(record, id), ...change }]]) });
export const onState = (id: string, change: Fields): RecordEdit => (record) =>
	onRow(id, { state: present({ ...(rowOf(record, id).state as Fields), ...change }) })(record);
export const withoutObject = (id: string): RecordEdit => (record) => {
	rowOf(record, id);
	return { ...record, objects: new Map([...record.objects].filter(([key]) => key !== id)) };
};
export const onEvent = (which: Which, change: { readonly [Field in keyof DomainEvent]?: unknown }): RecordEdit => (record) => {
	const changed = eventAt(record, which);
	return { ...record, events: record.events.map((event) => event === changed ? present({ ...event, ...change }) as unknown as DomainEvent : event) };
};
export const onPayload = (which: Which, change: Fields): RecordEdit => (record) =>
	onEvent(which, { payload: present({ ...(eventAt(record, which).payload as Fields), ...change }) })(record);
export const withoutEvent = (which: Which): RecordEdit => (record) => {
	const gone = eventAt(record, which);
	return { ...record, events: record.events.filter((event) => event !== gone) };
};
/** One fact of an Artifact, the same in its recording and in its object. */
export const onArtifact = (id: string, change: Fields): RecordEdit => allOf(onPayload(['ArtifactRecorded', id], change), onState(id, change));
export const onContent = (artifactId: string, bytes: string | undefined): RecordEdit => (record) => {
	const key = String((rowOf(record, artifactId).state as Fields).storageKey);
	if (!record.content.has(key)) throw new Error(`The record keeps no content of ${artifactId}`);
	return { ...record, content: new Map([...record.content].flatMap(([k, now]) => k !== key ? [[k, now]] : bytes === undefined ? [] : [[k, bytes]])) };
};

type Side = 'before' | 'after';
const placed = (events: readonly DomainEvent[], event: DomainEvent, side: Side, beside: DomainEvent) => {
	const at = events.indexOf(beside) + (side === 'before' ? 0 : 1);
	return [...events.slice(0, at), event, ...events.slice(at)];
};
export const moved = (which: Which, side: Side, beside: Which): RecordEdit => (record) => {
	const event = eventAt(record, which);
	const other = eventAt(record, beside);
	return { ...record, events: placed(record.events.filter((entry) => entry !== event), event, side, other) };
};
/** An event as recorded, once more beside another one, with its own ID and what differs. */
export const again = (which: Which, change: { readonly [Field in keyof DomainEvent]?: unknown }, side: Side = 'after', beside: Which = which): RecordEdit => (record) =>
	({ ...record, events: placed(record.events, { ...eventAt(record, which), eventId: 'evt_again_' + record.events.length, ...change } as DomainEvent, side, eventAt(record, beside)) });
/** The object an event records, recorded once more under another ID with what differs. */
export const withObject = (id: string, birth: Which, change: Fields = {}): RecordEdit => (record) => {
	const from = eventAt(record, birth).aggregateId;
	const objects = new Map([...record.objects, [id, rowOf(record, from)] as const]);
	return allOf(onState(id, { id, ...change }), again(birth, { aggregateId: id }))({ ...record, objects });
};
/** The record grown by one event. */
export const grown: RecordEdit = (record) => ({ ...record, events: [...record.events, { ...record.events.at(-1)!, eventId: 'evt_grown' }] });
/** The record with another last event, no longer than it was. */
export const replacedAtItsEnd: RecordEdit = (record) => ({ ...record, events: [...record.events.slice(0, -1), { ...record.events.at(-1)!, eventId: 'evt_replaced' }] });

/** The Undertaking's page as the server renders it for the sponsor from its own load; `form` is the answer of the action just pressed. */
export async function pageShownTo(sponsor: SponsorSession, undertakingId: string, form: unknown = null): Promise<string> {
	const data = await load({ params: { id: undertakingId }, locals: { sponsorSession: { ok: true, session: sponsor } } } as never);
	const [{ render }, { default: Page }] = await Promise.all([import('svelte/server'), import('../../../routes/undertakings/[id]/+page.svelte')]);
	const theme: ThemeContext = { theme: writable('light'), setTheme: () => {}, toggleTheme: () => {} };
	return render(Page, { props: { data, form } as never, context: new Map([[THEME_CONTEXT, theme]]) }).body.replace(/<!--.*?-->/gs, '');
}
/** The one element of rendered markup whose opening tag holds these words, `data-testid="…"` for one, whole. */
export function elementOf(html: string, attribute: string): string {
	const [found, ...others] = [...html.matchAll(/<([a-z0-9]+)\b[^>]*>/g)].filter(([tag]) => tag.includes(attribute));
	if (!found || others.length > 0) throw new Error(`The page has ${found ? others.length + 1 : 0} elements with ${attribute}, not one`);
	let depth = 0;
	for (const tag of html.slice(found.index).matchAll(new RegExp(`<(/?)${found[1]}\\b[^>]*>`, 'g'))) {
		depth += tag[1] ? -1 : 1;
		if (depth === 0) return html.slice(found.index, found.index + tag.index + tag[0].length);
	}
	throw new Error(`The element with ${attribute} is not closed`);
}
/** The elements of one kind in rendered markup, none of them inside another of its kind, each as the words it shows. */
export const wordsOf = (html: string, element: string): string[] =>
	[...html.matchAll(new RegExp(`<${element}\\b[^>]*>(.*?)</${element}>`, 'gs'))].map(([, inside = '']) => wordsIn(inside));
const asRead = (escaped: string): string => escaped.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&amp;', '&');
export const wordsIn = (html: string): string => asRead(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

/** One control of a rendered form as a browser reads it: its opening tag, its name and its value. */
const controlOf = (tag: string) => {
	const said = (attribute: string) => new RegExp(`\\s${attribute}="([^"]*)"`).exec(tag)?.[1];
	const has = (attribute: string) => new RegExp(`\\s${attribute}(?=[\\s=/>])`).test(tag);
	return { name: asRead(said('name') ?? ''), value: asRead(said('value') ?? ''), kind: said('type'), action: said('formaction') ?? said('action'), has };
};
/** What a reader leaves on a rendered page before they press: the boxes ticked, by their values, and what is typed or chosen, by the control's name. */
export interface LeftOnThePage { readonly ticked: readonly string[]; readonly typed?: Readonly<Record<string, string>> }
/** What the form of the one button with these words holds then, as a browser sends it: the action the button names, and the form's own controls. */
export function sentByPressing(html: string, button: string, { ticked, typed = {} }: LeftOnThePage): { readonly action: string; readonly body: FormData } {
	const forms = [...html.matchAll(/<form\b[^>]*>.*?<\/form>/gs)].map(([form]) => form).filter((form) => wordsOf(form, 'button').includes(button));
	const [form = ''] = forms;
	if (forms.length !== 1) throw new Error(`The page has ${forms.length} forms with a button “${button}”, not one`);
	const boxes = [...html.matchAll(/<input\b[^>]*>/g)].map(([tag]) => controlOf(tag)).filter(({ kind, has }) => kind === 'checkbox' && !has('disabled'));
	const missing = ticked.filter((value) => !boxes.some((box) => box.value === value));
	if (missing.length > 0) throw new Error('The page has no box to tick for ' + missing.join());
	const body = new FormData();
	for (const [tag] of form.matchAll(/<(?:input|select|textarea)\b[^>]*>/g)) {
		const { name, value, kind, has } = controlOf(tag);
		const isSent = kind !== 'checkbox' || (ticked.includes(value) && !has('disabled'));
		if (name && isSent) body.append(name, typed[name] ?? value);
	}
	const [pressed = ''] = [...form.matchAll(/<button\b[^>]*>.*?<\/button>/gs)].map(([one]) => one).filter((one) => wordsIn(one) === button);
	const { name, value, action = controlOf(form.slice(0, form.indexOf('>') + 1)).action } = controlOf(pressed.slice(0, pressed.indexOf('>') + 1));
	if (name) body.append(name, value);
	return { action: String(action).replace('?/', ''), body };
}
