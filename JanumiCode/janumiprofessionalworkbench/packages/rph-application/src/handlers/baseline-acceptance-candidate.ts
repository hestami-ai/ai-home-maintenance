import {
	ArtifactObjectSchema,
	ArtifactRecordedPayloadSchema,
	BaselineAcceptanceCandidateConfirmedPayloadSchema,
	BaselineCreatedPayloadSchema,
	BaselineObjectSchema,
	type ArtifactObject,
	type BaselineAcceptanceCandidateConfirmedPayload,
	type ConfirmBaselineAcceptanceCandidatePayload,
	type DomainEvent
} from '@janumipwb/rph-contracts';
import { contentHash } from '@janumipwb/rph-contracts/hash';
import {
	deliveryProducerIsEligible,
	isPersonStep,
	readinessUnitOf,
	resolveDeliveryProductLineage,
	startReadiness
} from '@janumipwb/rph-projections';
import {
	commitState,
	loadOrReject,
	makeEvent,
	nextEnvelope,
	reject,
	type CommandHandler
} from './kit.js';

const PWU = 'PROFESSIONAL_WORK_UNIT';
const CONFIRMED = 'BaselineAcceptanceCandidateConfirmed';

/** The retained recording must precede and agree with the birth of the exact native candidate. */
function nativeRecordsMatch(
	events: readonly DomainEvent[],
	candidate: BaselineAcceptanceCandidateConfirmedPayload,
	artifact: Pick<ArtifactObject, 'storageKey' | 'producingPwuId' | 'producingExecutionAttemptId'>
): boolean {
	const recordings = events.filter(
		(event) =>
			event.aggregateType === 'ARTIFACT' &&
			event.aggregateId === candidate.deliveryArtifactId &&
			event.eventType === 'ArtifactRecorded'
	);
	const births = events.filter(
		(event) =>
			event.aggregateType === 'BASELINE' &&
			event.aggregateId === candidate.baselineId &&
			event.eventType === 'BaselineCreated'
	);
	const [recording, recordedAgain] = recordings;
	const [birth, bornAgain] = births;
	if (!recording || recordedAgain || !birth || bornAgain || events.indexOf(recording) >= events.indexOf(birth)) return false;

	const recorded = ArtifactRecordedPayloadSchema.safeParse(recording.payload);
	const created = BaselineCreatedPayloadSchema.safeParse(birth.payload);
	return (
		recorded.success &&
		recorded.data.artifactType === 'work-product' &&
		recorded.data.status === 'recorded' &&
		recorded.data.storageKey === artifact.storageKey &&
		recorded.data.contentHash === candidate.deliveryContentHash &&
		recorded.data.producingPwuId === artifact.producingPwuId &&
		recorded.data.producingExecutionAttemptId === artifact.producingExecutionAttemptId &&
		created.success &&
		created.data.baselineType === 'RELEASE' &&
		created.data.status === 'CANDIDATE' &&
		created.data.itemObjectIds.length === 1 && created.data.itemObjectIds[0] === candidate.deliveryArtifactId
	);
}

/** D79 binds the sponsor’s selection before execution or judgment changes the person step. */
export const confirmBaselineAcceptanceCandidate: CommandHandler = (ctx, command, payload) => {
	const pwuId = command.targetAggregateId;
	const candidate: BaselineAcceptanceCandidateConfirmedPayload = {
		...(payload as ConfirmBaselineAcceptanceCandidatePayload),
		pwuId
	};
	const refuse = (message: string) =>
		reject(command, 'RPH_VALIDATION_SEMANTIC_FAILED', message, [pwuId]);
	if (command.targetAggregateType !== PWU) {
		return refuse('Baseline candidate confirmation targets a Professional Work Unit.');
	}

	return ctx.store.transaction(() => {
		if (
			command.issuedBy.actorType !== 'HUMAN' ||
			ctx.authorizeBaselineAcceptanceCandidate?.(command.issuedBy, Object.freeze(candidate)) !==
				true
		) {
			return reject(
				command,
				'RPH_AUTHORITY_INSUFFICIENT',
				'Baseline candidate confirmation requires authority for this exact Undertaking, person step and candidate.',
				[pwuId]
			);
		}

		const pwu = loadOrReject(ctx, command, pwuId);
		if (!pwu.ok) return pwu.result;
		const undertaking = ctx.store.loadObject(candidate.undertakingId);
		const pwuTypeId = pwu.state.pwuTypeId;
		if (typeof pwuTypeId !== 'string')
			return refuse('The Baseline Acceptance step has no current type.');
		const type = ctx.store.loadObject(pwuTypeId);
		const typeState = type?.state as Record<string, unknown> | undefined;
		if (
			undertaking?.objectType !== 'UNDERTAKING' ||
			undertaking.semanticVersion !== candidate.undertakingSemanticVersion ||
			pwu.state.objectType !== PWU ||
			pwu.state.undertakingId !== candidate.undertakingId ||
			pwu.semanticVersion !== candidate.pwuSemanticVersion ||
			pwu.state.workLifecycleState !== 'PROPOSED' ||
			type?.objectType !== 'PWU_TYPE' ||
			!typeState ||
			typeState.pwuKind !== 'PRODUCT_BASELINE_PROMOTION'
		) {
			return refuse('The current Undertaking or proposed Baseline Acceptance step does not match.');
		}

		const events = ctx.store.readAllEvents();
		const unitsById = new Map([[pwuId, pwu.state]]);
		const unitIds = new Set(
			events.filter((event) => event.aggregateType === PWU).map((event) => event.aggregateId)
		);
		for (const id of unitIds) {
			const unit = ctx.store.loadObject(id);
			const state = unit?.state as Record<string, unknown> | undefined;
			if (unit?.objectType === PWU && state?.undertakingId === candidate.undertakingId)
				unitsById.set(id, state);
		}
		const units = [...unitsById].map(([id, state]) => ({ id, state }));
		const consumer = { id: pwuId, state: pwu.state };
		if (
			!isPersonStep(pwuId, units, [{ id: pwuTypeId, state: typeState }]) ||
			!startReadiness(pwuId, (id) => readinessUnitOf(id, unitsById.get(id))).startable
		) {
			return refuse('Baseline candidate confirmation requires a startable person leaf.');
		}

		const baselineObject = ctx.store.loadObject(candidate.baselineId);
		const baseline = BaselineObjectSchema.safeParse(baselineObject?.state);
		const [member, ...others] = baseline.data?.itemObjectVersions ?? [];
		if (
			baselineObject?.objectType !== 'BASELINE' ||
			baselineObject.semanticVersion !== candidate.baselineSemanticVersion ||
			baseline.data?.baselineType !== 'RELEASE' ||
			baseline.data.status !== 'CANDIDATE' ||
			others.length > 0 ||
			member?.objectId !== candidate.deliveryArtifactId ||
			member.semanticVersion !== candidate.deliveryArtifactSemanticVersion ||
			(member.contentHash !== undefined && member.contentHash !== candidate.deliveryContentHash)
		) {
			return refuse('Select a current RELEASE candidate containing the exact delivery version.');
		}

		const artifactObject = ctx.store.loadObject(candidate.deliveryArtifactId);
		const artifact = ArtifactObjectSchema.safeParse(artifactObject?.state);
		if (
			artifactObject?.objectType !== 'ARTIFACT' ||
			artifactObject.semanticVersion !== candidate.deliveryArtifactSemanticVersion ||
			!artifact.success ||
			artifact.data.status !== 'recorded' ||
			artifact.data.artifactType !== 'work-product' ||
			!/^sha256:[a-f0-9]{64}$/.test(candidate.deliveryContentHash) ||
			artifact.data.contentHash !== candidate.deliveryContentHash ||
			!artifact.data.storageKey ||
			!artifact.data.producingPwuId ||
			!artifact.data.producingExecutionAttemptId ||
			!deliveryProducerIsEligible(units, consumer, artifact.data.producingPwuId) ||
			!nativeRecordsMatch(events, candidate, artifact.data)
		) {
			return refuse(
				'The selected candidate delivery must match the recorded product of accepted input work.'
			);
		}

		const plans = new Set(
			events
				.filter((event) => event.aggregateType === 'EXECUTION_PLAN')
				.map((event) => event.aggregateId)
		);
		const executionPlans = [...plans].flatMap((id) => {
			const plan = ctx.store.loadObject(id);
			return plan?.objectType === 'EXECUTION_PLAN' ? [{ id, state: plan.state as Record<string, unknown> }] : [];
		});
		const lineage = resolveDeliveryProductLineage(
			{ executionPlans, events },
			{ id: candidate.deliveryArtifactId, state: artifact.data },
			candidate.deliveryContentHash
		);
		if (!lineage.ok) return refuse(lineage.refusedBecause);

		const prior = events
			.filter(
				(event) =>
					event.aggregateType === PWU &&
					event.aggregateId === pwuId &&
					event.eventType === CONFIRMED
			)
			.at(-1);
		const priorCandidate = BaselineAcceptanceCandidateConfirmedPayloadSchema.safeParse(
			prior?.payload
		);
		if (
			prior?.actor.actorType === 'HUMAN' &&
			prior.actor.actorId === command.issuedBy.actorId &&
			prior.actor.executionInstanceId === command.issuedBy.executionInstanceId &&
			priorCandidate.success &&
			contentHash(priorCandidate.data) === contentHash(candidate)
		) {
			return {
				commandId: command.commandId,
				status: 'DUPLICATE',
				producedEventIds: [prior.eventId]
			};
		}

		const newRevision = pwu.revision + 1;
		return commitState(ctx, command, {
			objectType: PWU,
			aggregateId: pwuId,
			expectedRevision: pwu.revision,
			newRevision,
			newSemanticVersion: pwu.semanticVersion,
			nextState: nextEnvelope(pwu.state, command, newRevision),
			event: makeEvent(ctx, command, {
				eventType: CONFIRMED,
				aggregateType: PWU,
				aggregateId: pwuId,
				aggregateRevision: newRevision,
				payload: candidate
			})
		});
	});
};
