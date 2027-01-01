import {
	BaselineObjectSchema,
	type ActorReference,
	type BaselineAcceptanceCandidateConfirmedPayload
} from '@janumipwb/rph-contracts';
import { getObjectOfType, listBaselines, type EngineHandle } from '@janumipwb/rph-engine';
import {
	baselineAcceptanceCandidateDescriptor,
	readRecordedBaselineAcceptanceConfirmation
} from '@janumipwb/rph-projections';
import type { SelectedDeliveryProduct } from './person-delivery-work-product.js';

export interface ReleaseCandidate {
	readonly id: string;
	readonly semanticVersion: number;
}

/** A candidate is created, confirmed and decided on as one. */
const UNDECIDED: readonly string[] = ['CANDIDATE'];
/** What an approved one may be by the time its approval is read: still a candidate, or as far as its own promotion has taken it. */
const SINCE_APPROVED: readonly string[] = [...UNDECIDED, 'UNDER_REVIEW', 'APPROVED', 'AUTHORITATIVE'];

function releaseCandidate(engine: EngineHandle, id: string, delivery: SelectedDeliveryProduct, statuses = UNDECIDED): ReleaseCandidate | undefined {
	const stored = engine.loadObject(id);
	if (stored?.objectType !== 'BASELINE') return undefined;
	const parsed = BaselineObjectSchema.safeParse(stored.state);
	if (!parsed.success || parsed.data.baselineType !== 'RELEASE' || !statuses.includes(parsed.data.status))
		return undefined;
	const items = parsed.data.itemObjectVersions;
	const [item] = items;
	if (items.length !== 1 || item?.objectId !== delivery.artifactId || item.semanticVersion !== delivery.semanticVersion ||
		(item.contentHash !== undefined && item.contentHash !== delivery.contentHash)) return undefined;
	return { id, semanticVersion: stored.semanticVersion };
}

export function baselineAcceptanceType(engine: EngineHandle, pwuId: string): boolean {
	const person = getObjectOfType(engine, 'PROFESSIONAL_WORK_UNIT', pwuId);
	if (typeof person?.pwuTypeId !== 'string') return false;
	return getObjectOfType(engine, 'PWU_TYPE', person.pwuTypeId)?.pwuKind === 'PRODUCT_BASELINE_PROMOTION';
}

export function releaseCandidatesForDelivery(engine: EngineHandle, delivery: SelectedDeliveryProduct): readonly ReleaseCandidate[] {
	return listBaselines(engine, { kind: 'UNDERTAKING', undertakingId: delivery.undertakingId })
		.flatMap(({ id }) => releaseCandidate(engine, id, delivery) ?? []);
}

/** What the sponsor confirms: the chosen candidate, the delivery, the unit and the Undertaking, each at its version now. The handler owns admission. */
export function baselineConfirmationInput(
	engine: EngineHandle,
	delivery: SelectedDeliveryProduct,
	baseline: ReleaseCandidate
): BaselineAcceptanceCandidateConfirmedPayload | undefined {
	const person = engine.loadObject(delivery.acceptancePwuId);
	const undertaking = engine.loadObject(delivery.undertakingId);
	const candidate = releaseCandidate(engine, baseline.id, delivery);
	if (person?.objectType !== 'PROFESSIONAL_WORK_UNIT' || undertaking?.objectType !== 'UNDERTAKING' ||
		candidate?.semanticVersion !== baseline.semanticVersion) return undefined;
	return {
		undertakingId: delivery.undertakingId,
		undertakingSemanticVersion: undertaking.semanticVersion,
		pwuId: delivery.acceptancePwuId,
		pwuSemanticVersion: person.semanticVersion,
		baselineId: candidate.id,
		baselineSemanticVersion: candidate.semanticVersion,
		deliveryArtifactId: delivery.artifactId,
		deliveryArtifactSemanticVersion: delivery.semanticVersion,
		deliveryContentHash: delivery.contentHash
	};
}

/**
 * The candidate the sponsor confirmed for a delivery, for their judgment; a later or stale confirmation requires another review. With `beforeEventId`, the
 * Decision made on it, the one confirmed before that Decision: its own promotion may have moved it on since, and the approval stands.
 */
export function confirmedBaselineForDelivery(
	engine: EngineHandle,
	sponsor: ActorReference,
	delivery: SelectedDeliveryProduct,
	beforeEventId?: string
) {
	const person = engine.loadObject(delivery.acceptancePwuId);
	const undertaking = engine.loadObject(delivery.undertakingId);
	const { actorId, actorType, executionInstanceId } = sponsor;
	if (person?.objectType !== 'PROFESSIONAL_WORK_UNIT' || undertaking?.objectType !== 'UNDERTAKING' ||
		actorType !== 'HUMAN' || !executionInstanceId) return undefined;
	const resolved = readRecordedBaselineAcceptanceConfirmation(engine.readAllEvents(), {
		issuer: { actorId, actorType, executionInstanceId },
		pwuId: delivery.acceptancePwuId,
		pwuSemanticVersion: person.semanticVersion,
		undertakingId: delivery.undertakingId,
		undertakingSemanticVersion: undertaking.semanticVersion
	}, { beforeEventId });
	if (!resolved.ok) return undefined;
	const { eventId, payload } = resolved.confirmation;
	if (payload.deliveryArtifactId !== delivery.artifactId ||
		payload.deliveryArtifactSemanticVersion !== delivery.semanticVersion ||
		payload.deliveryContentHash !== delivery.contentHash) return undefined;
	const statuses = beforeEventId === undefined ? UNDECIDED : SINCE_APPROVED;
	if (releaseCandidate(engine, payload.baselineId, delivery, statuses)?.semanticVersion !== payload.baselineSemanticVersion) return undefined;
	return {
		eventId,
		baselineId: payload.baselineId,
		baselineSemanticVersion: payload.baselineSemanticVersion,
		descriptor: baselineAcceptanceCandidateDescriptor(resolved.confirmation)
	};
}
