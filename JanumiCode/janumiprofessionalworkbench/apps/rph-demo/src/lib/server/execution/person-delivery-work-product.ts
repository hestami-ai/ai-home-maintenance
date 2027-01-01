import { createHash } from 'node:crypto';
import {
	ArtifactRecordedPayloadSchema,
	type DomainEvent
} from '@janumipwb/rph-contracts';
import { listByType, listExecutionPlans, type EngineHandle, type ObjectRow } from '@janumipwb/rph-engine';
import type { ArtifactStore } from '@janumipwb/rph-ports';
import { deliveryProducerIsEligible, isCurrentUnit } from '@janumipwb/rph-projections';
import { isPersonStep } from './person-step.js';
import { resolveDeliveryProductLineage } from './delivery-product-lineage.js';

/** What is read of a stored row and of an event: the engine's own, or an archive's as the report's reader has it. */
type Row = Pick<ObjectRow, 'id' | 'state'>;
interface DeliveryRecords {
	readonly pwus: readonly Row[];
	readonly pwuTypes: readonly Row[];
	readonly executionPlans: readonly Row[];
	readonly artifacts: readonly Row[];
	readonly events: readonly Pick<DomainEvent, 'eventId' | 'eventType' | 'aggregateId' | 'payload'>[];
	readonly content: Pick<ArtifactStore, 'get'>;
}

export interface SelectedDeliveryProduct {
	readonly undertakingId: string;
	readonly acceptancePwuId: string;
	readonly artifactId: string;
	readonly semanticVersion: number;
	readonly contentHash: string;
}

/** What an Artifact's recording says of it, which its object then holds. */
export const RECORDED_ARTIFACT_FIELDS = ['artifactType', 'mediaType', 'storageProvider', 'storageKey', 'contentHash', 'byteSize',
	'producingPwuId', 'producingExecutionAttemptId', 'securityClassification', 'retentionClass', 'status'] as const;

/** Why a recorded text that is offered cannot be chosen. */
export const TEXT_UNREADABLE = 'Its stored text is missing, or is not what was recorded.';

const text = (value: unknown) => typeof value === 'string' ? value : '';
/** Resolve an explicit D79 work-product selection. Baseline identity and the sponsor's judgment are separate records. */
export async function resolvePersonDeliveryWorkProduct(records: DeliveryRecords, selection: SelectedDeliveryProduct) {
	const resolved = resolvePersonDeliveryProductRecord(records, selection);
	if (!resolved.ok) return resolved;
	if (!allowsPlainTextDeliveryReview(resolved.artifact, records.events)) {
		return { ok: false as const, refusedBecause: 'Only work recorded as unclassified plain text is read here.' };
	}
	const bytes = await readDeliveryProductBytes(records.content, resolved.artifact, selection.contentHash);
	if (bytes === undefined) {
		return { ok: false as const, refusedBecause: TEXT_UNREADABLE };
	}
	return { ok: true as const, product: resolved.product };
}

/** The existing delivery eligibility and native lineage proof, without reading content. */
export function resolvePersonDeliveryProductRecord(
	records: Omit<DeliveryRecords, 'content'>,
	selection: SelectedDeliveryProduct
) {
	const units = records.pwus.filter((unit) => unit.state.undertakingId === selection.undertakingId);
	const consumer = units.find((unit) => unit.id === selection.acceptancePwuId);
	if (!consumer || !isCurrentUnit(text(consumer.state.workLifecycleState)) || !isPersonStep(consumer.id, units, records.pwuTypes)) {
		return { ok: false as const, refusedBecause: 'The selection does not name a current person step in this Undertaking.' };
	}
	const artifact = records.artifacts.find((row) => row.id === selection.artifactId);
	if (!artifact || artifact.state.artifactType !== 'work-product' || artifact.state.status !== 'recorded' ||
		artifact.state.semanticVersion !== selection.semanticVersion || artifact.state.contentHash !== selection.contentHash) {
		return { ok: false as const, refusedBecause: 'The selected work product or its recorded version and hash changed.' };
	}
	const producingPwuId = text(artifact.state.producingPwuId);
	if (!deliveryProducerIsEligible(units, consumer, producingPwuId)) {
		return { ok: false as const, refusedBecause: 'The selected product does not come from accepted current work in the step’s inputs.' };
	}
	const lineage = resolveDeliveryProductLineage(records, artifact, selection.contentHash);
	if (!lineage.ok) return lineage;
	return {
		ok: true as const,
		artifact,
		product: {
			artifactId: artifact.id,
			semanticVersion: selection.semanticVersion,
			contentHash: selection.contentHash,
			...lineage.lineage
		}
	};
}

/**
 * Every recorded work product the resolver above accepts as a delivery of the step, whether or not its text can be read. The report's reader asks this of an
 * archive as well, as it stood at the Decision.
 */
export function acceptedDeliveriesOf(records: Omit<DeliveryRecords, 'content'>, undertakingId: string, acceptancePwuId: string) {
	return records.artifacts.flatMap(({ id: artifactId, state: { semanticVersion, contentHash } }) => {
		if (typeof semanticVersion !== 'number' || typeof contentHash !== 'string') return [];
		const resolved = resolvePersonDeliveryProductRecord(records, { undertakingId, acceptancePwuId, artifactId, semanticVersion, contentHash });
		return resolved.ok ? [resolved.product] : [];
	});
}

/** Require agreement between current metadata and the unique native recording before reading a body. */
function allowsPlainTextDeliveryReview(artifact: Row, events: DeliveryRecords['events']): boolean {
	if (artifact.state.securityClassification !== 'unclassified' || artifact.state.mediaType !== 'text/plain')
		return false;
	const recordings = events.filter((event) => event.eventType === 'ArtifactRecorded' && event.aggregateId === artifact.id);
	const recorded = ArtifactRecordedPayloadSchema.safeParse(recordings[0]?.payload).data;
	return recordings.length === 1 && recorded?.securityClassification === 'unclassified' &&
		recorded.mediaType === 'text/plain' && recorded.status === 'recorded';
}

async function readDeliveryProductBytes(
	content: Pick<ArtifactStore, 'get'>, artifact: Row, expectedHash: string
): Promise<string | undefined> {
	const bytes = await content.get(text(artifact.state.storageKey));
	return bytes !== undefined && 'sha256:' + createHash('sha256').update(bytes, 'utf8').digest('hex') === expectedHash
		? bytes : undefined;
}

/** What the resolver above reads, as the engine records it now. Which artifact is a delivery of this step is the resolver's to decide. */
function personDeliveryRecords(engine: EngineHandle, content: Pick<ArtifactStore, 'get'>) {
	// First: what is recorded while the rest is read then differs from this mark, where the caller checks it.
	const events = engine.readAllEvents();
	return {
		pwus: listByType(engine, 'PROFESSIONAL_WORK_UNIT'),
		pwuTypes: listByType(engine, 'PWU_TYPE'),
		executionPlans: listExecutionPlans(engine),
		artifacts: listByType(engine, 'ARTIFACT'),
		events,
		content
	};
}

/** Whether the engine still holds the events a reading was made from, and no more. Asked after its last content read, and again by an answer that reads on. */
export function recordUnchanged(engine: EngineHandle, events: readonly Pick<DomainEvent, 'eventId'>[]): boolean {
	const current = engine.readAllEvents();
	return current.length === events.length && current.at(-1)?.eventId === events.at(-1)?.eventId;
}

/** An accepted delivery as it is offered: with the reason where it cannot be read, so that it is never said not to exist. */
async function offeredDelivery<Product extends Pick<SelectedDeliveryProduct, 'artifactId' | 'semanticVersion' | 'contentHash'>>(
	records: DeliveryRecords, undertakingId: string, acceptancePwuId: string, product: Product
): Promise<Product & { readonly unreadable?: string }> {
	const { artifactId, semanticVersion, contentHash } = product;
	const resolved = await resolvePersonDeliveryWorkProduct(records, { undertakingId, acceptancePwuId, artifactId, semanticVersion, contentHash });
	return resolved.ok ? product : { ...product, unreadable: resolved.refusedBecause };
}

/** Read the request Undertaking only. Checking an offer never selects one product or changes the work; its caller checks the record's mark. */
export async function offerPersonDeliveryProducts(
	engine: EngineHandle,
	content: Pick<ArtifactStore, 'get'>,
	undertakingId: string,
	acceptancePwuId: string
) {
	const records = personDeliveryRecords(engine, content);
	return Promise.all(acceptedDeliveriesOf(records, undertakingId, acceptancePwuId)
		.map((product) => offeredDelivery(records, undertakingId, acceptancePwuId, product)));
}

/** Resolve one delivery before any content read. Its caller checks the record's mark after the reads. */
export function preparePersonDeliveryReview(
	engine: EngineHandle,
	content: Pick<ArtifactStore, 'get'>,
	selection: SelectedDeliveryProduct
) {
	const records = personDeliveryRecords(engine, content);
	const resolved = resolvePersonDeliveryProductRecord(records, selection);
	if (!resolved.ok) return undefined;

	// The retained native recording and its typed projection must both allow this plain-text view.
	const { artifact, product } = resolved;
	if (!allowsPlainTextDeliveryReview(artifact, records.events)) return undefined;

	const { pwus, pwuTypes, executionPlans, artifacts, events } = records;
	return {
		product,
		records: { pwus, pwuTypes, executionPlans, artifacts, events },
		async read() {
			const bytes = await readDeliveryProductBytes(content, artifact, product.contentHash);
			if (bytes === undefined) return undefined;
			const { artifactId, semanticVersion, contentHash, producingPwuId } = product;
			return { artifactId, semanticVersion, contentHash, producingPwuId, bytes };
		}
	};
}
