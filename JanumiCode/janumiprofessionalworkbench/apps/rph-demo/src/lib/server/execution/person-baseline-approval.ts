import {
	ArtifactObjectSchema,
	ArtifactRecordedPayloadSchema,
	DecisionEffectivePayloadSchema,
	DecisionObjectSchema,
	ExecutionStepSucceededPayloadSchema,
	type ActorReference,
	type DecisionObject
} from '@janumipwb/rph-contracts';
import { canonicalJson, sha256Hex } from '@janumipwb/rph-contracts/hash';
import { getObjectOfType, listDecisions, listExecutionPlans, type EngineHandle } from '@janumipwb/rph-engine';
import type { ArtifactStore } from '@janumipwb/rph-ports';
import { baselineAcceptanceType, confirmedBaselineForDelivery } from './person-baseline-candidate.js';
import { PERSON_DECISION_ARTIFACT_TYPE, readPersonDecisionRecord, writePersonDecisionRecord } from './person-decision-record.js';
import { preparePersonDeliveryReview, recordUnchanged, type SelectedDeliveryProduct } from './person-delivery-work-product.js';

/** The candidate's reader below refuses a sponsor who is no person in a session of their own. */
function sameSponsor(recorded: ActorReference, sponsor: ActorReference): boolean {
	return recorded.actorType === sponsor.actorType && recorded.actorId === sponsor.actorId &&
		recorded.executionInstanceId === sponsor.executionInstanceId;
}

/** Whether a Decision is the sponsor's own approval, and in force. */
const isApprovalOf = ({ status, decisionType, selectedOption, authority }: DecisionObject, sponsor: ActorReference): boolean =>
	status === 'EFFECTIVE' && decisionType === 'APPROVAL' && selectedOption === 'ACCEPT' && sameSponsor(authority, sponsor);

/** Whether the record holds the sponsor's own approval of the step, whatever became since of what they approved. */
export const approvedBySponsor = (engine: EngineHandle, undertakingId: string, pwuId: string, sponsor: ActorReference): boolean =>
	getObjectOfType(engine, 'PROFESSIONAL_WORK_UNIT', pwuId)?.undertakingId === undertakingId &&
	listDecisions(engine, { kind: 'WORKSPACE' }).some(({ state }) => {
		const decision = state as unknown as DecisionObject;
		return isApprovalOf(decision, sponsor) && decision.subjectObjectIds[0] === pwuId;
	});

/** Read the effective native Approval and separately recorded delivery choice before a sponsor sign-off. */
export async function readPersonBaselineApproval(
	engine: EngineHandle,
	content: Pick<ArtifactStore, 'get'>,
	undertakingId: string,
	pwuId: string,
	sponsor: ActorReference
) {
	const events = engine.readAllEvents();
	const person = engine.loadObject(pwuId);
	const unit = getObjectOfType(engine, 'PROFESSIONAL_WORK_UNIT', pwuId);
	if (!person || unit?.undertakingId !== undertakingId || unit.executionState !== 'SUCCEEDED' ||
		!baselineAcceptanceType(engine, pwuId)) return undefined;
	const plans = listExecutionPlans(engine).filter(({ state }) => state.workUnitId === pwuId);
	const livePlans = new Set(plans.filter(({ state }) => state.status === 'ACTIVE' || state.status === 'COMPLETED').map(({ id }) => id));
	const success = events.filter((event) =>
		event.aggregateType === 'EXECUTION_PLAN' && livePlans.has(event.aggregateId) && event.eventType === 'ExecutionStepSucceeded'
	).at(-1);
	if (!success || plans.some(({ id, state }) => state.status === 'ACTIVE' && id !== success.aggregateId)) return undefined;
	const planId = success.aggregateId;
	const completed = ExecutionStepSucceededPayloadSchema.safeParse(success.payload);
	if (!sameSponsor(success.actor, sponsor) || !completed.success ||
		completed.data.resultingExecutionState !== 'SUCCEEDED' ||
		completed.data.executionProvenance?.originType !== 'HUMAN_DECISION' ||
		!completed.data.executionProvenance.executedBy ||
		!sameSponsor(completed.data.executionProvenance.executedBy, sponsor)) return undefined;
	const successIndex = events.indexOf(success);
	const result = completed.data.structuredResult as { personDecision?: unknown } | undefined;
	const record = readPersonDecisionRecord(result?.personDecision);
	if (!record || record.undertakingId !== undertakingId || record.pwuId !== pwuId || record.planId !== planId ||
		record.stepId !== completed.data.executionStepId || record.executionAttemptId !== completed.data.executionAttemptId ||
		record.attemptKey !== completed.data.executionProvenance.producingExecutionAttemptId) return undefined;

	const [artifactId] = completed.data.outputArtifactIds;
	if (completed.data.outputArtifactIds.length !== 1) return undefined;
	const stored = engine.loadObject(artifactId);
	const artifact = ArtifactObjectSchema.safeParse(stored?.state);
	const [recording, ...recordedAgain] = events.filter((event) => event.aggregateType === 'ARTIFACT' && event.aggregateId === artifactId &&
		event.eventType === 'ArtifactRecorded');
	const recorded = ArtifactRecordedPayloadSchema.safeParse(recording?.payload);
	if (stored?.objectType !== 'ARTIFACT' || !artifact.success || recordedAgain.length > 0 ||
		!recorded.success || !sameSponsor(recording.actor, sponsor) || events.indexOf(recording) >= successIndex ||
		artifact.data.artifactType !== PERSON_DECISION_ARTIFACT_TYPE || artifact.data.status !== 'recorded' ||
		artifact.data.mediaType !== 'application/json' || artifact.data.securityClassification !== 'unclassified' ||
		artifact.data.producingPwuId !== pwuId || artifact.data.producingExecutionAttemptId !== record.attemptKey ||
		recorded.data.artifactType !== artifact.data.artifactType || recorded.data.storageKey !== artifact.data.storageKey ||
		recorded.data.contentHash !== artifact.data.contentHash || recorded.data.producingPwuId !== pwuId ||
		recorded.data.producingExecutionAttemptId !== record.attemptKey) return undefined;

	const decisionObject = engine.loadObject(record.decisionId);
	const decision = DecisionObjectSchema.safeParse(decisionObject?.state);
	const history = events.filter((event) => event.aggregateType === 'DECISION' && event.aggregateId === record.decisionId);
	const proposal = history.find((event) => event.eventType === 'DecisionProposed');
	const effective = history.find((event) => event.eventType === 'DecisionEffective');
	const effect = DecisionEffectivePayloadSchema.safeParse(effective?.payload);
	if (decisionObject?.objectType !== 'DECISION' || !decision.success || !isApprovalOf(decision.data, sponsor) ||
		!proposal || !effective || !effect.success ||
		events.indexOf(proposal) >= events.indexOf(effective) || events.indexOf(effective) >= events.indexOf(recording) ||
		!sameSponsor(proposal.actor, sponsor) || !sameSponsor(effective.actor, sponsor) ||
		effect.data.decisionId !== record.decisionId || effect.data.decisionType !== decision.data.decisionType ||
		effect.data.selectedOption !== decision.data.selectedOption ||
		canonicalJson(effect.data.subjectObjectIds) !== canonicalJson(decision.data.subjectObjectIds) ||
		canonicalJson(effect.data.subjectSemanticVersions) !== canonicalJson(decision.data.subjectSemanticVersions)) return undefined;

	const selection: SelectedDeliveryProduct = { undertakingId, acceptancePwuId: pwuId, ...record.delivery };
	const confirmed = confirmedBaselineForDelivery(engine, sponsor, selection, proposal.eventId);
	if (!confirmed || canonicalJson(record.candidate) !== canonicalJson(confirmed.descriptor) ||
		canonicalJson(effect.data.subjectObjectIds.slice(0, 4)) !==
			canonicalJson([pwuId, planId, record.delivery.artifactId, confirmed.baselineId])) return undefined;
	const versions = effect.data.subjectSemanticVersions;
	if (versions[pwuId] !== person.semanticVersion || versions[planId] !== engine.loadObject(planId)?.semanticVersion ||
		versions[record.delivery.artifactId] !== record.delivery.semanticVersion ||
		versions[confirmed.baselineId] !== confirmed.baselineSemanticVersion) return undefined;

	const retained = await content.get(artifact.data.storageKey);
	if (retained === undefined || ('sha256:' + sha256Hex(retained)) !== artifact.data.contentHash ||
		retained !== writePersonDecisionRecord(record)) return undefined;
	const reviewed = await preparePersonDeliveryReview(engine, content, selection)?.read();
	if (!reviewed || !recordUnchanged(engine, events)) return undefined;

	return {
		record, decision: decision.data, confirmed, reviewedDelivery: reviewed,
		expectedEventCount: events.length
	};
}
export type PersonBaselineApproval = NonNullable<Awaited<ReturnType<typeof readPersonBaselineApproval>>>;
