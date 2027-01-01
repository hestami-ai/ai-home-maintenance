import { isDeepStrictEqual } from 'node:util';
import { HISTORIAN_VALIDATOR_ID } from '@janumipwb/rph-application';
import {
	ArtifactObjectSchema,
	ArtifactRecordedPayloadSchema,
	BaselineObjectSchema,
	DecisionEffectivePayloadSchema,
	DecisionProposedPayloadSchema,
	EVENTS,
	ExecutionStepSucceededPayloadSchema,
	type AdmitEvidencePayload,
	type AssurancePolicyCreatedPayload
} from '@janumipwb/rph-contracts';
import { canonicalJson, sha256Hex } from '@janumipwb/rph-contracts/hash';
import {
	ACCEPTED_UNIT_STATES,
	baselineAcceptanceCandidateDescriptor,
	isBaselinePromotionPolicy,
	isCurrentUnit,
	readRecordedBaselineAcceptanceConfirmation,
	supersededByTag
} from '@janumipwb/rph-projections';
import { decisionTextsOf, PERSON_DECISION_ARTIFACT_TYPE, readPersonDecisionRecord, writePersonDecisionRecord, type PersonDecisionRecord } from '../../apps/rph-demo/src/lib/server/execution/person-decision-record.js';
import type { StoreRows, StoredEvent, StoredObject } from './run-report-core.js';
import { acceptedDeliveriesOf, RECORDED_ARTIFACT_FIELDS } from '../../apps/rph-demo/src/lib/server/execution/person-delivery-work-product.js';
import { weighableEvidence } from '../../apps/rph-demo/src/lib/server/execution/person-supporting-evidence.js';

export type SponsorIssuer = { readonly actorId: string; readonly actorType: 'HUMAN'; readonly executionInstanceId: string };

export type PerformedPersonDecision = {
	readonly successEventId: string;
	readonly decisionId: string;
	readonly outputArtifactId: string;
	readonly effectiveEventId: string;
	readonly decisionType: 'APPROVAL' | 'REJECTION';
	/** The events by which the judgment admitted the Evidence it considered, where any of it was still to be admitted. */
	readonly admissionEventIds?: readonly string[];
	/** The Decision was revoked after its step completed. */
	readonly withdrawn?: true;
	/** The sponsor's sign-off is recorded in order after the approval and, unless that was withdrawn, still stands. */
	readonly baselineSignoffVerified?: boolean;
};

/** The step, as the caller resolved it: one that a person discharges, and no other unit's parent. */
type PersonStepScope = {
	readonly undertakingId: string;
	readonly pwuId: string;
};

/** What a candidate is checked against: what the Decision says of it, and what was recorded before the judgment, in order. */
type CandidateEvidence = {
	readonly record: PersonDecisionRecord;
	readonly candidateId: string;
	readonly subjectVersions: Readonly<Record<string, number>>;
	readonly beforeJudgment: readonly StoredEvent[];
};

export type VerifyPersonCandidate = (evidence: CandidateEvidence) => boolean;

/** Explicit candidate selection from the authority that supplies the report context. */
export type TrustedNativePersonBaseline = {
	readonly undertakingId: string;
	readonly pwuId: string;
	readonly baselineId: string;
	readonly semanticVersion: number;
	readonly candidateDescriptor: PersonDecisionRecord['candidate'];
	readonly delivery: PersonDecisionRecord['delivery'];
};

/** The independently selected native Baseline and authorized sponsor supplied to a report. */
export interface TrustedPersonDecisionReport {
	readonly sponsor: SponsorIssuer;
	readonly baseline: TrustedNativePersonBaseline;
}

type Rows = Pick<StoreRows, 'events' | 'objects' | 'content'>;
type Fields = Readonly<Record<string, unknown>>;

const PWU = 'PROFESSIONAL_WORK_UNIT';
const PLAN = 'EXECUTION_PLAN';
const POLICY = 'ASSURANCE_POLICY';

/** A schema-valid successful completion's full native identity, shared by all report consumers. */
export function personCompletionKey(success: StoredEvent): string | undefined {
	if (!success.eventId || success.eventType !== 'ExecutionStepSucceeded' || success.aggregateType !== PLAN) return undefined;
	const parsed = ExecutionStepSucceededPayloadSchema.safeParse(success.payload);
	if (!parsed.success || parsed.data.resultingExecutionState !== 'SUCCEEDED') return undefined;
	return JSON.stringify([success.eventId, success.aggregateId, parsed.data.executionStepId, parsed.data.executionAttemptId]);
}

function rec(value: unknown): Fields {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: {};
}

/** What the archive holds where a text belongs: empty where it is no text, for of a damaged value none may be made. */
const text = (value: unknown): string => (typeof value === 'string' ? value : '');

function one<T>(matches: readonly T[]): T | undefined {
	return matches.length === 1 ? matches[0] : undefined;
}

function objectById(rows: Pick<Rows, 'objects'>, type: string, id: string): StoredObject | undefined {
	const item = one(rows.objects.filter((object) => object.id === id));
	return item?.objectType === type ? item : undefined;
}

function isSponsor(value: unknown, sponsor: SponsorIssuer): boolean {
	const actor = rec(value);
	return actor.actorId === sponsor.actorId && actor.actorType === sponsor.actorType &&
		actor.executionInstanceId === sponsor.executionInstanceId;
}

/** Whether the archive identifies this event, and it is well formed by the contract of an act on this kind of record. */
function isWellFormed(event: StoredEvent, kind: string): boolean {
	const definition: (typeof EVENTS)[keyof typeof EVENTS] | undefined = EVENTS[event.eventType as keyof typeof EVENTS];
	return !!event.eventId && definition?.aggregateType === kind && definition.payload.safeParse(event.payload).success;
}

/** Whether an act is one of this record: it stands on it, or it is of the record's kind and names it in this field. No page records one that stands elsewhere. */
function isActOf({ aggregateId, eventType, payload }: StoredEvent, kind: string, field: string, id: string): boolean {
	const definition: (typeof EVENTS)[keyof typeof EVENTS] | undefined = EVENTS[eventType as keyof typeof EVENTS];
	return aggregateId === id || (definition?.aggregateType === kind && payload[field] === id);
}

/** One act of the page, as its event records it: its type, the record it is on, and what it says there every time. */
type Act = readonly [eventType: keyof typeof EVENTS, aggregateType: string, aggregateId: string, says: Fields];

/** Whether these events are these acts of the sponsor's and no other: in this order, each well formed, on its own record and saying what the page has it say. */
function areActs(events: readonly StoredEvent[], acts: readonly Act[], sponsor: SponsorIssuer): boolean {
	return events.length === acts.length && acts.every(([eventType, aggregateType, aggregateId, says], index) => {
		const event = events[index]!;
		return event.eventType === eventType && event.aggregateType === aggregateType && event.aggregateId === aggregateId &&
			isSponsor(event.actor, sponsor) && isWellFormed(event, EVENTS[eventType].aggregateType) &&
			Object.entries(says).every(([field, value]) => isDeepStrictEqual(event.payload[field], value));
	});
}

/** A move of the step. What it cites is said where the page always cites the same. */
function move(
	pwuId: string, previousState: string, newState: string, executionState: string, assuranceState: string, supportingObjectIds?: readonly string[]
): Act {
	return ['PwuStateChanged', PWU, pwuId, {
		previousState, newState, executionState, assuranceState, shapeIntegrityState: 'PRESERVED', ...(supportingObjectIds ? { supportingObjectIds } : {})
	}];
}

const DECIDED = ['decisionType', 'subjectObjectIds', 'selectedOption', 'rationale'] as const;
/** These fields of a record as the archive's object has them. */
const as = (state: Fields, ...fields: readonly string[]): Fields => Object.fromEntries(fields.map((field) => [field, state[field]]));

/** An Evidence that a judgment considers, and what the judgment admits it by where no one had. */
type Considered = { readonly evidenceId: string; readonly admission?: AdmitEvidencePayload };

/**
 * The sponsor's judgment as the page records it, in one batch: the step is taken up with a plan of one step, which starts, admits the Evidence it considers
 * where no one had, records the Decision and writes it down, and succeeds. What the Decision's two acts say of it, the Decision's own object says too.
 */
function judgmentOf(record: PersonDecisionRecord, outputId: string, decision: Fields, considered: readonly Considered[]): readonly Act[] {
	const { pwuId, planId, stepId, executionAttemptId, attemptKey, decisionId } = record;
	const written = writePersonDecisionRecord(record);
	// The proposal names the evidence it rests on only where there is some.
	const consideredEvidenceIds = isDeepStrictEqual(decision.consideredEvidenceIds, []) ? undefined : decision.consideredEvidenceIds;
	return [
		['PwuShapingStarted', PWU, pwuId, { workLifecycleState: 'SHAPING' }],
		['PwuMarkedReady', PWU, pwuId, { workLifecycleState: 'READY', shapeIntegrityState: 'UNKNOWN' }],
		['ExecutionPlanProposed', PLAN, planId, { workUnitId: pwuId, planVersion: 1, stepIds: [stepId], transitionIds: [], status: 'UNDER_REVIEW' }],
		['ExecutionPlanApproved', PLAN, planId, { status: 'APPROVED' }],
		['ExecutionPlanActivated', PLAN, planId, {
			executionPlanId: planId, workUnitId: pwuId, planVersion: 1, authorizedRuntimeBindingIds: [], status: 'ACTIVE'
		}],
		move(pwuId, 'READY', 'PLANNED', 'PLANNED', 'UNASSESSED', [planId]),
		move(pwuId, 'PLANNED', 'EXECUTING', 'QUEUED', 'UNASSESSED', [planId]),
		['ExecutionStepStarted', PLAN, planId, { stepId, stepState: 'RUNNING' }],
		move(pwuId, 'EXECUTING', 'EXECUTING', 'RUNNING', 'UNASSESSED', [planId]),
		...considered.flatMap(({ evidenceId, admission }): Act[] => admission ?
			[['EvidenceAdmitted', 'EVIDENCE', evidenceId, { evidenceId, status: 'ADMISSIBLE', ...admission }]] : []),
		['DecisionProposed', 'DECISION', decisionId, { ...as(decision, ...DECIDED), consideredEvidenceIds, status: 'PROPOSED' }],
		['DecisionEffective', 'DECISION', decisionId, { ...as(decision, ...DECIDED, 'subjectSemanticVersions'), decisionId }],
		['ArtifactRecorded', 'ARTIFACT', outputId, {
			artifactType: PERSON_DECISION_ARTIFACT_TYPE, mediaType: 'application/json', producingPwuId: pwuId, producingExecutionAttemptId: attemptKey,
			contentHash: 'sha256:' + sha256Hex(written), byteSize: Buffer.byteLength(written, 'utf8')
		}],
		['ExecutionStepSucceeded', PLAN, planId, {
			executionStepId: stepId, executionAttemptId, outputArtifactIds: [outputId], noOutputResult: undefined, proposedEvidenceIds: [],
			detectedAssumptionIds: [], structuredResult: { personDecision: record }, resultingExecutionState: 'SUCCEEDED'
		}],
		move(pwuId, 'EXECUTING', 'EXECUTING', 'SUCCEEDED', 'UNASSESSED', [planId, decisionId])
	];
}

/**
 * Where a unit stood after these events, read from its own: an archive keeps its object only as it last stood. Unknown where they are not a unit's history, from
 * its proposal on and each from where the one before it left the unit.
 */
function lifecycleAfter(events: readonly StoredEvent[], pwuId: string): string | undefined {
	let lifecycle: string | undefined;
	for (const event of events) {
		if (event.aggregateType !== PWU || event.aggregateId !== pwuId) continue;
		if (!isWellFormed(event, 'ProfessionalWorkUnit')) return undefined;
		const { pwuId: named = pwuId, previousState = lifecycle, newState = lifecycle, workLifecycleState = newState } = event.payload;
		if ((event.eventType === 'PwuProposed') !== (lifecycle === undefined) || named !== pwuId || previousState !== lifecycle) return undefined;
		lifecycle = text(workLifecycleState);
	}
	return lifecycle;
}

/**
 * What the page offered of the step's inputs after these events, by its own rules: the accepted deliveries, and whether the judged one was among them. An
 * archive keeps each object as it last stood, so a unit's state and successor are read from the events.
 */
function offeredAt({ objects }: Pick<Rows, 'objects'>, events: readonly StoredEvent[], { undertakingId, pwuId, delivery }: PersonDecisionRecord) {
	const ofType = (type: string) => objects.filter(({ objectType }) => objectType === type);
	const pwus = ofType(PWU).flatMap(({ id, state }) => {
		const workLifecycleState = lifecycleAfter(events, id);
		const supersession = events.find((event) => event.eventType === 'PwuSuperseded' && event.aggregateType === PWU && event.aggregateId === id);
		return workLifecycleState === undefined ? [] :
			[{ id, state: { ...state, workLifecycleState, supersedingWorkUnitId: supersession?.payload.supersedingWorkUnitId } }];
	});
	const accepted = acceptedDeliveriesOf({
		pwus, pwuTypes: ofType('PWU_TYPE'), executionPlans: ofType(PLAN), artifacts: ofType('ARTIFACT'),
		events: events.map((event) => ({ ...event, eventId: event.eventId ?? '' }))
	}, undertakingId, pwuId);
	return {
		accepted,
		delivery: accepted.some(({ artifactId, semanticVersion, contentHash, completionEventId }) =>
			isDeepStrictEqual({ artifactId, semanticVersion, contentHash }, delivery) &&
			one(events.filter(({ eventId }) => eventId === completionEventId))?.aggregateType === PLAN)
	};
}

/**
 * Whether a Baseline was the release candidate of this delivery when the sponsor judged it: created once the delivery's unit was accepted, and only that.
 * What the step took then is not asked. The step may be younger, and so may the units it depends on: work sent back replaces them, while a delivery that stood
 * and its candidate remain.
 */
function isCandidate(
	rows: Pick<Rows, 'events' | 'objects'>, baselineId: string, baselineVersion: number, { record, beforeJudgment }: CandidateEvidence
): boolean {
	const baseline = BaselineObjectSchema.safeParse(objectById(rows, 'BASELINE', baselineId)?.state).data;
	if (baseline?.id !== baselineId || baseline.objectType !== 'BASELINE' || baseline.baselineType !== 'RELEASE' ||
		baseline.semanticVersion !== baselineVersion || baseline.lifecycleStatus !== baseline.status) return false;

	const [birth, ...others] = beforeJudgment.filter((event) => event.aggregateId === baselineId);
	const created = EVENTS.BaselineCreated.payload.safeParse(birth?.payload).data;
	const deliveredBy = text(objectById(rows, 'ARTIFACT', record.delivery.artifactId)?.state.producingPwuId);
	if (!birth?.eventId || birth.eventType !== 'BaselineCreated' || birth.aggregateType !== 'BASELINE' || others.length > 0 ||
		created?.status !== 'CANDIDATE' || created.baselineType !== baseline.baselineType ||
		!ACCEPTED_UNIT_STATES.includes(text(lifecycleAfter(beforeJudgment.slice(0, beforeJudgment.indexOf(birth)), deliveredBy)))) return false;
	// A status that its creation did not give it is a later event's.
	if (baseline.status !== 'CANDIDATE' && rows.events.filter((event) => event.aggregateId === baselineId).length === 1) return false;

	const items = new Map(baseline.itemObjectVersions.map((item) => [item.objectId, item]));
	const createdIds = new Set(created.itemObjectIds);
	if (items.size !== baseline.itemObjectVersions.length || createdIds.size !== created.itemObjectIds.length ||
		items.size !== createdIds.size || [...items.keys()].some((objectId) => !createdIds.has(objectId))) return false;
	const member = items.get(record.delivery.artifactId);
	return member?.semanticVersion === record.delivery.semanticVersion &&
		(member.contentHash === undefined || member.contentHash === record.delivery.contentHash);
}

/** Bind the qualified Decision and delivery to an explicitly selected native Baseline. */
export function nativePersonBaselineVerifier(
	rows: Pick<Rows, 'events' | 'objects'>, selection: TrustedNativePersonBaseline
): VerifyPersonCandidate {
	const { undertakingId, pwuId, baselineId, semanticVersion, candidateDescriptor, delivery } = selection;
	return (evidence) => {
		const { record, candidateId, subjectVersions } = evidence;
		const expected = readPersonDecisionRecord({ ...record, undertakingId, pwuId, candidate: candidateDescriptor, delivery });
		return expected !== undefined && canonicalJson(record) === canonicalJson(expected) && candidateId === baselineId &&
			subjectVersions[baselineId] === semanticVersion && isCandidate(rows, baselineId, semanticVersion, evidence);
	};
}

/** Independently authorized scope supplied by the host or the vetted standalone continuation entry. */
export interface TrustedRecordedPersonBaseline {
	readonly sponsor: SponsorIssuer;
	readonly undertakingId: string;
	readonly undertakingSemanticVersion: number;
}

/**
 * Production candidate qualification uses the last native confirmation recorded before the judgment.
 * The Decision supplies comparison pins only; authority and Undertaking version come from trusted scope.
 * Future confirmations do not rewrite an earlier judgment, and a bad latest predecessor never falls back.
 */
export function confirmedNativePersonBaselineVerifier(
	rows: Pick<Rows, 'events' | 'objects'>, authority: TrustedRecordedPersonBaseline
): VerifyPersonCandidate {
	return (evidence) => {
		const { record, candidateId, subjectVersions, beforeJudgment } = evidence;
		const { pwuId, delivery } = record;
		const confirmed = readRecordedBaselineAcceptanceConfirmation(beforeJudgment, {
			issuer: authority.sponsor,
			undertakingId: authority.undertakingId,
			undertakingSemanticVersion: authority.undertakingSemanticVersion,
			pwuId,
			pwuSemanticVersion: subjectVersions[pwuId]!
		}, {
			expectedBinding: {
				baselineId: candidateId, baselineSemanticVersion: subjectVersions[candidateId]!,
				deliveryArtifactId: delivery.artifactId,
				deliveryArtifactSemanticVersion: delivery.semanticVersion,
				deliveryContentHash: delivery.contentHash
			}
		});
		if (!confirmed.ok) return false;
		const { payload: pin, eventIndex } = confirmed.confirmation;
		// The sponsor creates the candidate, of this delivery alone, and then confirms it, once the page offers that delivery of the step.
		const beforeConfirmed = beforeJudgment.slice(0, eventIndex);
		const created = beforeConfirmed.find((event) => event.aggregateId === candidateId);
		const candidate = BaselineObjectSchema.safeParse(objectById(rows, 'BASELINE', candidateId)?.state).data;
		return isSponsor(created?.actor, authority.sponsor) && candidate?.itemObjectVersions.length === 1 &&
			offeredAt(rows, beforeConfirmed, record).delivery && nativePersonBaselineVerifier(rows, {
			undertakingId: pin.undertakingId, pwuId, baselineId: candidateId, semanticVersion: pin.baselineSemanticVersion,
			candidateDescriptor: baselineAcceptanceCandidateDescriptor(confirmed.confirmation), delivery
		})(evidence);
	};
}

/** An Artifact whose object and content are what its one recording among these events says. */
function checkedArtifact(rows: Rows, events: readonly StoredEvent[], artifactId: string) {
	const object = objectById(rows, 'ARTIFACT', artifactId);
	const event = one(events.filter((row) =>
		row.eventType === 'ArtifactRecorded' && row.aggregateType === 'ARTIFACT' && row.aggregateId === artifactId
	));
	if (!object || !event?.eventId) return undefined;
	const parsed = ArtifactRecordedPayloadSchema.safeParse(event.payload);
	if (!parsed.success) return undefined;
	const artifact = parsed.data;
	if (artifact.status !== 'recorded' || RECORDED_ARTIFACT_FIELDS.some((field) => object.state[field] !== artifact[field])) return undefined;
	const { byteSize, contentHash } = artifact;
	const content = one((rows.content ?? []).filter((row) => row.storageKey === artifact.storageKey));
	if (!content || content.purged || content.contentHash !== contentHash || content.actualHash !== contentHash ||
		content.byteSize !== byteSize || content.actualSize !== byteSize) return undefined;
	return { state: object.state, artifact };
}

/** Whether the page offered this unit's recorded work beside the delivery: another unit of the Undertaking, which no other had replaced by the judgment. */
function mayGiveOtherWork(rows: Rows, beforeJudgment: readonly StoredEvent[], producerId: string, record: PersonDecisionRecord): boolean {
	const lifecycle = lifecycleAfter(beforeJudgment, producerId);
	return producerId !== record.pwuId && objectById(rows, PWU, producerId)?.state.undertakingId === record.undertakingId &&
		lifecycle !== undefined && isCurrentUnit(lifecycle);
}

/** The judgment of a step, as its sign-off is read over it. */
type Judged = {
	readonly record: PersonDecisionRecord;
	readonly outputId: string;
	readonly candidateId: string;
	readonly subjectVersion: number;
	readonly consideredEvidenceIds: readonly string[];
	/** The number of the archive's events up to its last act. */
	readonly end: number;
};

/**
 * What a policy said before this act, by its own events: what it was created with, and each later edit over it. A policy can be edited in place, so its object
 * may say something else since. Unknown where these events are not its history: from its creation on, each on its record, identified by the archive, well formed,
 * and naming it.
 * Its `applicability` may be older than its object types: the kernel changes the two together, and an edit's event names the types alone.
 */
export function policyBefore(events: readonly StoredEvent[], policyId: string, act: StoredEvent): AssurancePolicyCreatedPayload | undefined {
	let policy: AssurancePolicyCreatedPayload | undefined;
	for (const event of events.slice(0, events.indexOf(act))) {
		if (!isActOf(event, POLICY, 'policyId', policyId)) continue;
		if (event.aggregateId !== policyId || event.aggregateType !== POLICY || !isWellFormed(event, POLICY) || event.payload.policyId !== policyId ||
			(event.eventType === 'AssurancePolicyCreated') !== (policy === undefined)) return undefined;
		policy = { ...policy, ...event.payload } as AssurancePolicyCreatedPayload;
	}
	return policy;
}

/** Whether a policy was in force before this act, by its own events: the last of them, an edit apart, put it there. The kernel asks for no assessment otherwise. */
function isInForceBefore(events: readonly StoredEvent[], policyId: string, act: StoredEvent): boolean {
	return events.slice(0, events.indexOf(act))
		.filter(({ aggregateId, eventType }) => aggregateId === policyId && eventType !== 'AssurancePolicyEdited').at(-1)?.eventType === 'AssurancePolicyActivated';
}

const listsId = (list: unknown, id: string): boolean => Array.isArray(list) && list.includes(id);

/** The acts of an assessment over the whole archive: those on its record, and any act of another assessment that names this one, which nothing makes. */
const actsOfAssessment = (events: readonly StoredEvent[], assessmentId: string) =>
	events.filter((event) => isActOf(event, 'AssuranceAssessment', 'assessmentId', assessmentId));

/**
 * The first act of the sponsor's Decision to ask the step's reviews again, where that is the last Decision before this act: proposed and in effect, about the
 * step first and this assessment among others, with one reason.
 */
function decidedToAskAgain(events: readonly StoredEvent[], act: StoredEvent, pwuId: string, assessmentId: string, sponsor: SponsorIssuer): StoredEvent | undefined {
	const until = events.slice(0, events.indexOf(act));
	const decisionId = text(until.filter(({ aggregateType }) => aggregateType === 'DECISION').at(-1)?.aggregateId);
	const acts = until.filter(({ aggregateId }) => aggregateId === decisionId);
	const { authority, subjectObjectIds, rationale } = rec(acts[0]?.payload);
	const again = { decisionType: 'REPLAN', selectedOption: 'RERUN_DECLARED_REVIEWS', subjectObjectIds, rationale };
	return isSponsor(authority, sponsor) && text(rationale).trim() !== '' && areActs(acts, [
		['DecisionProposed', 'DECISION', decisionId, { ...again, status: 'PROPOSED' }],
		['DecisionEffective', 'DECISION', decisionId, { ...again, decisionId }]
	], sponsor) && (subjectObjectIds as readonly string[])[0] === pwuId && listsId(subjectObjectIds, assessmentId) ? acts[0] : undefined;
}

/**
 * The sign-off as the page records it: after the judgment, the step's next five moves are those of Record Assurance and Mark Satisfied, and the Baseline
 * Promotion assessment that the fourth cites is the step's latest by its policy until the Mark, as the kernel reads it, which leaves the Historian's out. Each
 * assessment of the step by the Baseline Promotion policy that ended since the judgment is the sponsor's own, and the archive holds no other act of it than the
 * page's. The first is made before the first of these moves; each later one between the third and the fourth, by the sponsor's Decision to ask again after one
 * that did not conclude. Until the Mark, nothing they rest on is undone; the plan, whose one step had ended, may be completed.
 */
function baselineSignoffOf(
	rows: Rows, events: readonly StoredEvent[],
	{ record, outputId, candidateId, subjectVersion, consideredEvidenceIds, end }: Judged, sponsor: SponsorIssuer
): { remainsSatisfied: boolean } | undefined {
	const { pwuId, planId, decisionId } = record;
	const ofStep = events.slice(end).filter((event) => event.aggregateId === pwuId);
	const moves = ofStep.slice(0, 5);
	if (!areActs(moves, [
		move(pwuId, 'EXECUTING', 'EVIDENCE_PENDING', 'SUCCEEDED', 'EVIDENCE_REQUIRED', []),
		move(pwuId, 'EVIDENCE_PENDING', 'UNDER_ASSURANCE', 'SUCCEEDED', 'READY_FOR_ASSESSMENT', []),
		move(pwuId, 'UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SUCCEEDED', 'ASSESSING'),
		move(pwuId, 'UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SUCCEEDED', 'SATISFIED'),
		move(pwuId, 'UNDER_ASSURANCE', 'SATISFIED', 'SUCCEEDED', 'SATISFIED', [])
	], sponsor)) return undefined;

	const [waiting, , assessing, assured, marked] = moves as [StoredEvent, StoredEvent, StoredEvent, StoredEvent, StoredEvent];
	const mark = events.indexOf(marked);
	const beforeMark = events.slice(0, mark);
	const untilMark = events.slice(end, mark);
	if (untilMark.some(({ aggregateId, eventType }) => (aggregateId === planId && eventType !== 'ExecutionPlanCompleted') ||
		aggregateId === decisionId || aggregateId === outputId ||
		(aggregateId === candidateId && (eventType === 'BaselineRevoked' || eventType === 'BaselineSuperseded'))) ||
		!offeredAt(rows, beforeMark, record).delivery) return undefined;

	// Which policy took another's place is what its own events say: the object alone could name any. Of a policy that nothing replaced, this tag names none.
	const versionOf = (id: string) => {
		const policy: Fields | undefined = policyBefore(events, id, marked);
		return policy && { tags: [supersededByTag(text(policy.supersededByPolicyId))] };
	};
	// From its completion on, as the kernel leaves it out: one that the Historian completes only later was open at the Mark.
	const historians = new Set(beforeMark.filter(({ payload }) => payload.validatorId === HISTORIAN_VALIDATOR_ID).map(({ aggregateId }) => aggregateId));
	const isOfStep = ({ aggregateId, payload }: StoredEvent) => listsId(payload.subjectObjectIds, pwuId) && !historians.has(aggregateId);
	const promotions = untilMark.filter((event) => event.eventType === 'AssuranceAssessmentCompleted' && isOfStep(event) &&
		isBaselinePromotionPolicy(text(event.payload.assurancePolicyId), versionOf));
	const promotion = promotions.at(-1);
	if (!promotion || !listsId(assured.payload.supportingObjectIds, promotion.aggregateId)) return undefined;

	const policyId = text(promotion.payload.assurancePolicyId);
	const ofPolicy = new Set(beforeMark.filter((event) => event.payload.assurancePolicyId === policyId && isOfStep(event)).map(({ aggregateId }) => aggregateId));
	if (beforeMark.filter(({ aggregateId }) => ofPolicy.has(aggregateId)).at(-1) !== promotion) return undefined;

	const at = (event: StoredEvent) => events.indexOf(event);
	const isAsThePageRecords = (completed: StoredEvent, index: number): boolean => {
		const { aggregateId: assessmentId } = completed;
		const acts = actsOfAssessment(events, assessmentId);
		const requested = acts[0]!;
		const before = promotions[index - 1];
		const begun = before ? decidedToAskAgain(events, requested, pwuId, before.aggregateId, sponsor) : requested;
		// The page records an assessment in one batch, from its request or the Decision to ask again: no act of another session stands within it.
		if (!begun || at(begun) < (before ? Math.max(at(assessing), at(before)) : end) || at(completed) > at(before ? assured : waiting) ||
			!events.slice(at(begun), at(completed)).every(({ actor }) => isSponsor(actor, sponsor))) return false;
		const policy = policyBefore(events, policyId, requested);
		// Under a policy without criteria a review comes to no conclusion: the one that is credited had some.
		if (policy?.independenceRequirement !== 'HUMAN' || (completed === promotion && policy.criteria.length === 0) || !isInForceBefore(events, policyId, requested)) return false;
		const on = 'ASSURANCE_ASSESSMENT';
		const about = { assessmentId, assurancePolicyId: policyId, subjectObjectIds: [pwuId], subjectSemanticVersions: { [pwuId]: subjectVersion } };
		const asked = { ...about, claimIds: [] };
		const evaluator = acts.find(({ eventType }) => eventType === 'AssuranceEvaluatorSelected')?.payload.evaluator;
		return isSponsor(evaluator, sponsor) && areActs(acts, [
			// The kernel has one version of each policy, and a version of its own is another policy: so its request names the first, and its other two acts the same.
			['AssuranceAssessmentRequested', on, assessmentId, { ...asked, policySemanticVersion: 1 }],
			['AssuranceEvidenceRequired', on, assessmentId, { assessmentId, assurancePolicyId: policyId }],
			['AssuranceEvaluatorSelected', on, assessmentId, { assessmentId, independenceRequirement: 'HUMAN' }],
			['AssuranceAssessmentStarted', on, assessmentId, { ...asked, policyVersion: policy.version }],
			// What each answer says, and whether the verdict is the one they give, is said by the line of the step's declared policies.
			...policy.criteria.map(({ id }): Act => ['AssuranceCriterionEvaluated', on, assessmentId, { assessmentId, criterionId: id }]),
			['AssuranceAssessmentCompleted', on, assessmentId, { ...about, policyVersion: policy.version,
				disposition: completed === promotion ? 'SATISFIED' : 'INCONCLUSIVE', independenceResult: 'VERIFIED', evidenceConsideredIds: consideredEvidenceIds }]
		], sponsor);
	};
	if (!promotions.every(isAsThePageRecords)) return undefined;
	return { remainsSatisfied: ofStep.slice(5).every(({ payload: { newState, workLifecycleState, assuranceState } }) =>
		(newState ?? workLifecycleState ?? 'SATISFIED') === 'SATISFIED' && (assuranceState ?? 'SATISFIED') === 'SATISFIED') };
}

/**
 * Whether the archive says that this step was taken up, or judged, besides this judgment: another plan of it, or another acceptance or rejection of it by the
 * sponsor that took effect. What is only proposed, another session's Decision, and the sponsor's Stop on its rejected round judge nothing of it.
 */
function hasAnotherJudgment({ events, objects }: Rows, { pwuId, planId, decisionId }: PersonDecisionRecord, sponsor: SponsorIssuer): boolean {
	const plans = [
		...events.map(({ aggregateType: type, aggregateId: id, payload: { workUnitId } }) => ({ type, id, workUnitId })),
		...objects.map(({ objectType: type, id, state: { workUnitId } }) => ({ type, id, workUnitId }))
	];
	return plans.some(({ type, id, workUnitId }) => type === PLAN && id !== planId && workUnitId === pwuId) ||
		events.some(({ eventType, aggregateId, actor, payload: { selectedOption, subjectObjectIds } }) =>
			eventType === 'DecisionEffective' && aggregateId !== decisionId && isSponsor(actor, sponsor) &&
			(selectedOption === 'ACCEPT' || selectedOption === 'REJECT') && Array.isArray(subjectObjectIds) && subjectObjectIds[0] === pwuId);
}

/**
 * Qualify one exact archived success: the sponsor's judgment of the step, as the page records it. The caller supplies the step and a trusted sponsor identity;
 * the kind of the step's type is read here, from the archive. The candidate verifier must independently verify the exact candidate and its authorized relation
 * to the bound delivery before the judgment. An inline candidate is never authority.
 */
export function qualifyPersonDecision(
	rows: Rows,
	successEventId: string,
	scope: PersonStepScope,
	sponsor: SponsorIssuer,
	verifyCandidate: VerifyPersonCandidate
): PerformedPersonDecision | undefined {
	const events = [...rows.events].sort((a, b) => a.sequence - b.sequence);
	const success = one(events.filter((event) => event.eventId === successEventId));
	const step = ExecutionStepSucceededPayloadSchema.safeParse(success?.payload).data;
	const record = readPersonDecisionRecord(rec(step?.structuredResult).personDecision);
	if (!success || !step || step.executionProvenance?.originType !== 'HUMAN_DECISION' || !isSponsor(step.executionProvenance.executedBy, sponsor) ||
		record?.undertakingId !== scope.undertakingId || record.pwuId !== scope.pwuId || record.attemptKey !== record.stepId + '#1' ||
		record.attemptKey !== step.executionProvenance.producingExecutionAttemptId) return undefined;

	const unit = objectById(rows, PWU, record.pwuId)?.state;
	const plan = objectById(rows, PLAN, record.planId)?.state;
	const decision = objectById(rows, 'DECISION', record.decisionId)?.state;
	if (unit?.undertakingId !== record.undertakingId || plan?.workUnitId !== record.pwuId || plan.semanticVersion !== 1 ||
		!Array.isArray(plan.steps) || plan.steps.length !== 1 || rec(plan.steps[0]).id !== record.stepId ||
		rec(plan.steps[0]).stepType !== 'TRANSFORMATION' || !decision) return undefined;

	// The judgment begins where the step is taken up.
	const first = events.findIndex(({ eventType, aggregateId }) => eventType === 'PwuShapingStarted' && aggregateId === record.pwuId);
	const beforeJudgment = events.slice(0, first);
	const offered = offeredAt(rows, beforeJudgment, record);
	// Each Evidence it considers is a result of the commands behind a delivery that the page offered then: admitted by then, or admitted by the judgment itself.
	const { consideredEvidenceIds: named } = decision;
	const considered = (Array.isArray(named) ? named.map(text) : []).map((evidenceId): Considered | undefined => {
		const evidence = objectById(rows, 'EVIDENCE', evidenceId)?.state;
		const [weighed] = offered.accepted.flatMap((product) => weighableEvidence(beforeJudgment, evidenceId, evidence, product) ?? []);
		return weighed && { evidenceId, ...weighed };
	});
	if (!considered.every((evidence) => evidence !== undefined)) return undefined;

	const outputId = text(step.outputArtifactIds[0]);
	const acts = judgmentOf(record, outputId, decision, considered);
	const end = first + acts.length;
	const judgment = events.slice(first, end);
	if (!judgment.includes(success) || !areActs(judgment, acts, sponsor)) return undefined;
	if (lifecycleAfter(beforeJudgment, record.pwuId) !== 'PROPOSED' || hasAnotherJudgment(rows, record, sponsor) ||
		beforeJudgment.some(({ aggregateId }) => aggregateId === record.planId || aggregateId === record.decisionId || aggregateId === outputId) ||
		!checkedArtifact(rows, judgment, outputId)) return undefined;

	const said = (eventType: string) => judgment.find((event) => event.eventType === eventType)!;
	const effective = said('DecisionEffective');
	const { authority, consideredEvidenceIds = [] } = DecisionProposedPayloadSchema.parse(said('DecisionProposed').payload);
	const { decisionType, selectedOption, rationale, subjectObjectIds, subjectSemanticVersions } = DecisionEffectivePayloadSchema.parse(effective.payload);
	const { reason, residualRisks } = decisionTextsOf(rationale);
	const withdrawn = events.some(({ eventType, aggregateId }) => eventType === 'DecisionRevoked' && aggregateId === record.decisionId);
	if ((decisionType !== 'APPROVAL' && decisionType !== 'REJECTION') || selectedOption !== (decisionType === 'APPROVAL' ? 'ACCEPT' : 'REJECT') ||
		!reason.trim() || !residualRisks.trim() || !isSponsor(authority, sponsor) || !isSponsor(decision.authority, sponsor) ||
		(decision.status !== 'EFFECTIVE' && !(decision.status === 'REVOKED' && withdrawn))) return undefined;

	// What the Decision is about, as the page lists it: each once, and at the version the archive has of it.
	const supportingProducts = record.schemaVersion === 2 ? record.supportingProducts : [];
	const candidateId = text(subjectObjectIds[3]);
	const about: readonly (readonly [id: string, semanticVersion: unknown])[] = [
		[record.pwuId, unit.semanticVersion], [record.planId, 1], [record.delivery.artifactId, record.delivery.semanticVersion],
		[candidateId, subjectSemanticVersions[candidateId]],
		...supportingProducts.map(({ artifactId, semanticVersion }) => [artifactId, semanticVersion] as const),
		...consideredEvidenceIds.map((id) => [id, objectById(rows, 'EVIDENCE', id)?.state.semanticVersion] as const)
	];
	if (new Set(subjectObjectIds).size !== subjectObjectIds.length || !isDeepStrictEqual(subjectObjectIds, about.map(([id]) => id)) ||
		!isDeepStrictEqual(subjectSemanticVersions, Object.fromEntries(about))) return undefined;

	// The delivery is one of those the page offered: accepted work that the step takes, which it can read. It takes no other.
	const delivery = checkedArtifact(rows, beforeJudgment, record.delivery.artifactId);
	if (delivery?.artifact.mediaType !== 'text/plain' || delivery.artifact.securityClassification !== 'unclassified' || !offered.delivery) return undefined;
	// So is the other work: recorded, which the page can read, of a unit that may give it.
	if (!supportingProducts.every(({ artifactId, semanticVersion, contentHash }) => {
		const work = ArtifactObjectSchema.safeParse(checkedArtifact(rows, beforeJudgment, artifactId)?.state).data;
		// RecordArtifact creates version 1. Native correction/version history is not implemented yet.
		return work?.objectType === 'ARTIFACT' && work.id === artifactId && semanticVersion === 1 && work.semanticVersion === semanticVersion &&
			work.artifactType === 'work-product' && work.mediaType === 'text/plain' && work.securityClassification === 'unclassified' &&
			work.contentHash === contentHash && !!work.producingPwuId && mayGiveOtherWork(rows, beforeJudgment, work.producingPwuId, record);
	})) return undefined;

	try {
		if (verifyCandidate({ record, candidateId, subjectVersions: subjectSemanticVersions, beforeJudgment }) !== true) return undefined;
	} catch {
		return undefined;
	}
	// The sponsor performs Baseline Acceptance alone: a step of another kind, or of a type the archive does not hold, is no person's Decision.
	if (objectById(rows, 'PWU_TYPE', text(unit.pwuTypeId))?.state.pwuKind !== 'PRODUCT_BASELINE_PROMOTION') return undefined;
	// The revocation itself says so: the Decision's own record may still say that it is in force.
	const admissionEventIds = judgment.flatMap(({ eventType, eventId }) => eventType === 'EvidenceAdmitted' ? [eventId!] : []);
	const performed: PerformedPersonDecision = { successEventId, decisionId: record.decisionId, outputArtifactId: outputId,
		effectiveEventId: effective.eventId!, decisionType, ...(admissionEventIds.length > 0 ? { admissionEventIds } : {}), ...(withdrawn ? { withdrawn } : {}) };
	if (decisionType !== 'APPROVAL') return performed;

	const signoff = baselineSignoffOf(rows, events, { record, outputId, candidateId, subjectVersion: subjectSemanticVersions[record.pwuId]!,
		consideredEvidenceIds, end }, sponsor);
	// Of a withdrawn approval it says only that the sign-off is recorded: the report credits none.
	return { ...performed, baselineSignoffVerified: signoff !== undefined && (withdrawn || signoff.remainsSatisfied) };
}
