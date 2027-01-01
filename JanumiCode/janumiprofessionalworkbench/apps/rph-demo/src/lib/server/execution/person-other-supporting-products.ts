// D79 / PER-8: preserved recorded work of current units, available to the sponsor for inspection.
import { createHash } from 'node:crypto';
import { ArtifactObjectSchema, ArtifactRecordedPayloadSchema, type DomainEvent } from '@janumipwb/rph-contracts';
import { listByType, listExecutionPlans, listPwus, type EngineHandle } from '@janumipwb/rph-engine';
import type { ArtifactStore } from '@janumipwb/rph-ports';
import { isCurrentUnit } from '@janumipwb/rph-projections';
import { isPersonStep } from './person-step.js';
import {
	RECORDED_ARTIFACT_FIELDS, recordUnchanged, resolvePersonDeliveryProductRecord, TEXT_UNREADABLE, type SelectedDeliveryProduct
} from './person-delivery-work-product.js';

export interface SelectedSupportingPersonProduct {
	readonly artifactId: string;
	readonly semanticVersion: number;
	readonly contentHash: string;
}
export interface OtherSupportingWorkProduct extends SelectedSupportingPersonProduct {
	readonly producingPwuId: string;
	/** Why its text cannot be read, and so why it cannot be chosen; absent where it can. */
	readonly unreadable?: string;
}
/** A product offered beside a chosen delivery: another accepted delivery of the step's inputs, or other recorded work, an earlier try's draft included. */
export interface SupportingWorkProductChoice extends OtherSupportingWorkProduct {
	readonly acceptedDelivery: boolean;
}
const text = (value: unknown) => typeof value === 'string' ? value : '';

/** The step's Undertaking, and its other current units: the recorded work of each may support the step's judgment. */
function otherProductScope(engine: EngineHandle, undertakingId: string, personPwuId: string) {
	const units = listPwus(engine, undertakingId);
	const types = listByType(engine, 'PWU_TYPE');
	const current = units.filter((unit) => isCurrentUnit(text(unit.state.workLifecycleState))).map(({ id }) => id);
	if (!current.includes(personPwuId) || !isPersonStep(personPwuId, units, types)) return undefined;
	return { units, types, producerIds: new Set(current.filter((id) => id !== personPwuId)) };
}

/** Use the typed projection and its exact native recording together for an offer or an explicit read. */
function otherProductRecords(engine: EngineHandle, producerIds: ReadonlySet<string>, events: readonly DomainEvent[]) {
	const recordings = new Map<string, DomainEvent[]>();
	for (const event of events) {
		if (event.aggregateType !== 'ARTIFACT' || event.eventType !== 'ArtifactRecorded') continue;
		recordings.set(event.aggregateId, [...(recordings.get(event.aggregateId) ?? []), event]);
	}
	return [...recordings].flatMap(([artifactId, [recording, ...again]]) => {
		const source = ArtifactRecordedPayloadSchema.safeParse(recording?.payload).data;
		if (again.length > 0 || source?.artifactType !== 'work-product' || source.status !== 'recorded' ||
			source.securityClassification !== 'unclassified' || !source.producingPwuId || !producerIds.has(source.producingPwuId)) return [];
		const row = engine.loadObject(artifactId);
		const artifact = ArtifactObjectSchema.safeParse(row?.state).data;
		if (!row || artifact?.objectType !== 'ARTIFACT' || artifact.id !== artifactId || artifact.semanticVersion !== row.semanticVersion ||
			!/^sha256:[0-9a-f]{64}$/.test(artifact.contentHash) || RECORDED_ARTIFACT_FIELDS.some((field) => artifact[field] !== source[field])) return [];
		const choice: OtherSupportingWorkProduct = {
			artifactId, semanticVersion: row.semanticVersion, contentHash: artifact.contentHash, producingPwuId: source.producingPwuId
		};
		return [{ id: artifactId, state: artifact, choice }];
	});
}

/** Offer the reviewable supporting records. The step's accepted deliveries are offered as deliveries. The caller checks the record's mark after the reads. */
export async function offerOtherPersonWorkProducts(
	engine: EngineHandle, content: Pick<ArtifactStore, 'get'>, undertakingId: string, personPwuId: string, events: readonly DomainEvent[]
): Promise<readonly OtherSupportingWorkProduct[]> {
	const records = readyOtherProductRecords(engine, undertakingId, personPwuId, events)?.filter(({ acceptedDelivery }) => !acceptedDelivery) ?? [];
	return Promise.all(records.map(async (record) => ({ ...record.choice, ...await textOf(content, record) })));
}

/** Prepare reviewable supporting records without reading content or selecting a delivery, each with whether it is an accepted delivery of the step's inputs. */
function readyOtherProductRecords(
	engine: EngineHandle, undertakingId: string, personPwuId: string, events: readonly DomainEvent[]
) {
	const scope = otherProductScope(engine, undertakingId, personPwuId);
	if (!scope) return undefined;
	const executionPlans = listExecutionPlans(engine);
	return otherProductRecords(engine, scope.producerIds, events).flatMap((record) => {
		const { choice, state: { mediaType, storageKey, byteSize } } = record;
		if (mediaType !== 'text/plain' || !storageKey || byteSize === undefined || byteSize < 0) return [];

		const delivery = resolvePersonDeliveryProductRecord({
			pwus: scope.units, pwuTypes: scope.types, executionPlans, artifacts: [record], events
		}, { undertakingId, acceptancePwuId: personPwuId, ...choice });
		return [{ choice, acceptedDelivery: delivery.ok, storageKey, byteSize }];
	});
}

type ReadyOtherProduct = NonNullable<ReturnType<typeof readyOtherProductRecords>>[number];

async function readSupportingText(content: Pick<ArtifactStore, 'get'>, record: ReadyOtherProduct) {
	const bytes = await content.get(record.storageKey);
	if (bytes === undefined || Buffer.byteLength(bytes, 'utf8') !== record.byteSize ||
		'sha256:' + createHash('sha256').update(bytes, 'utf8').digest('hex') !== record.choice.contentHash) return undefined;
	return bytes;
}

/** Whether a record's text can be read, said beside it where it cannot, so that nothing is offered only to be refused. */
const textOf = async (content: Pick<ArtifactStore, 'get'>, record: ReadyOtherProduct): Promise<Pick<OtherSupportingWorkProduct, 'unreadable'>> =>
	await readSupportingText(content, record) === undefined ? { unreadable: TEXT_UNREADABLE } : {};

/** Pin all submitted supporting products before any body read. The caller checks the record's mark after the reads. */
export function prepareSupportingProductsForReview(
	engine: EngineHandle,
	content: Pick<ArtifactStore, 'get'>,
	selection: SelectedDeliveryProduct,
	events: readonly DomainEvent[],
	selectedSupportingProducts: readonly SelectedSupportingPersonProduct[]
) {
	if (new Set(selectedSupportingProducts.map(({ artifactId }) => artifactId)).size !== selectedSupportingProducts.length) {
		return undefined;
	}
	const records = readyOtherProductRecords(engine, selection.undertakingId, selection.acceptancePwuId, events);
	if (!records) return undefined;
	const available = records.filter(({ choice }) => choice.artifactId !== selection.artifactId);
	const byId = new Map(available.map((record) => [record.choice.artifactId, record]));
	const selected: ReadyOtherProduct[] = [];
	for (const { artifactId, semanticVersion, contentHash } of selectedSupportingProducts) {
		const record = byId.get(artifactId);
		if (!record || record.choice.semanticVersion !== semanticVersion || record.choice.contentHash !== contentHash) return undefined;
		selected.push(record);
	}
	return {
		/** Every reviewable record beside the delivery, and those selected; nothing where the text of a selected one cannot be read. */
		async read() {
			const choices = new Map(await Promise.all(available.map(async (record): Promise<[ReadyOtherProduct, SupportingWorkProductChoice]> =>
				[record, { ...record.choice, acceptedDelivery: record.acceptedDelivery, ...await textOf(content, record) }])));
			const chosen = selected.map((record) => choices.get(record)!);
			return chosen.some(({ unreadable }) => unreadable !== undefined) ? undefined : { available: [...choices.values()], selected: chosen };
		}
	};
}

/** Read the exact retained body of one supporting product within the same event boundary. */
export async function reviewOtherPersonWorkProduct(
	engine: EngineHandle,
	content: Pick<ArtifactStore, 'get'>,
	selection: SelectedDeliveryProduct
) {
	const events = engine.readAllEvents();
	const record = readyOtherProductRecords(engine, selection.undertakingId, selection.acceptancePwuId, events)
		?.find(({ choice, acceptedDelivery }) => !acceptedDelivery && choice.artifactId === selection.artifactId);
	if (!record || record.choice.semanticVersion !== selection.semanticVersion || record.choice.contentHash !== selection.contentHash) {
		return undefined;
	}
	const bytes = await readSupportingText(content, record);
	return bytes === undefined || !recordUnchanged(engine, events) ? undefined : { ...record.choice, bytes };
}
