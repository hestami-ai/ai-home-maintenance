// D79's bounded supporting Evidence: native command results beside a verified delivery, which the sponsor's Decision admits where no one has.
import { isDeepStrictEqual } from 'node:util';
import { FLOOR_POLICY_IDS } from '@janumipwb/rph-assurance';
import {
	EvidenceAdmittedPayloadSchema, EvidenceObjectSchema, EvidenceProposedPayloadSchema, ExecutionStepSucceededPayloadSchema,
	type AdmitEvidencePayload, type DomainEvent, type EvidenceType
} from '@janumipwb/rph-contracts';
import { listByType, type EngineHandle } from '@janumipwb/rph-engine';
import type { ArtifactStore } from '@janumipwb/rph-ports';
import { isCurrentUnit } from '@janumipwb/rph-projections';
import { commandLine } from '../assurance/process-result-render.js';
import {
	acceptedDeliveriesOf, preparePersonDeliveryReview, recordUnchanged, type SelectedDeliveryProduct
} from './person-delivery-work-product.js';
import { prepareSupportingProductsForReview, type SelectedSupportingPersonProduct } from './person-other-supporting-products.js';
import { isPersonStep } from './person-step.js';

interface Row { readonly id: string; readonly state: Readonly<Record<string, unknown>> }
/** An event as the engine gives it, or as an archive kept it: one whose row did not match its envelope has no ID there, and proves nothing here. */
interface NativeEvent extends Pick<DomainEvent, 'eventType' | 'aggregateType' | 'aggregateId' | 'payload'> { readonly eventId?: string | undefined }
type VerifiedDeliveryProduct = ReturnType<typeof acceptedDeliveriesOf>[number];
export interface SupportingEvidenceRecords {
	readonly pwus: readonly Row[];
	readonly pwuTypes: readonly Row[];
	readonly evidenceById: (id: string) => unknown;
	readonly events: readonly NativeEvent[];
}
export interface SelectedPersonEvidence {
	readonly evidenceId: string;
	readonly semanticVersion: number;
}
export interface SupportingEvidenceChoice extends SelectedPersonEvidence {
	readonly evidenceType: EvidenceType;
	readonly producingPwuId: string;
	/** What the sponsor's Decision admits it by, where it considers it; absent where it was admitted before. */
	readonly admission?: AdmitEvidencePayload;
	/** The command that was run and how it ended, in the words its Evidence is minted with; absent where the record states no command. */
	readonly run?: { readonly command: string; readonly ended: string };
}
const text = (value: unknown) => typeof value === 'string' ? value : '';

/** What an Evidence of a delivery's commands is held to: the unit and the attempt that made it, and the completion that names it. */
type CommandProducer = Pick<VerifiedDeliveryProduct, 'producingPwuId' | 'producingExecutionAttemptId' | 'completionEventId'>;

function commandEvidenceScope(producingPwuId: string): string {
	return 'commands run by the executing model for work unit ' + producingPwuId;
}

const byEvidenceId = (left: SupportingEvidenceChoice, right: SupportingEvidenceChoice) => left.evidenceId < right.evidenceId ? -1 : 1;

/** The completion behind an accepted delivery, and its place in the record. The delivery stays accepted whatever becomes of its plan afterwards. */
function completionOf(events: readonly NativeEvent[], product: CommandProducer) {
	const index = events.findIndex((event) => event.eventId === product.completionEventId);
	return { index, evidenceIds: ExecutionStepSucceededPayloadSchema.safeParse(events[index]?.payload).data?.proposedEvidenceIds ?? [] };
}

/** The results of the commands behind one accepted delivery that a Decision may weigh. */
function commandEvidenceOf(records: SupportingEvidenceRecords, product: VerifiedDeliveryProduct): readonly SupportingEvidenceChoice[] {
	return [...new Set(completionOf(records.events, product).evidenceIds)].flatMap((evidenceId) => {
		const evidence = EvidenceObjectSchema.safeParse(records.evidenceById(evidenceId)).data;
		const weighed = evidence && weighableEvidence(records.events, evidenceId, evidence, product);
		if (!weighed) return [];
		const { semanticVersion, evidenceType } = evidence;
		return [{ evidenceId, semanticVersion, evidenceType, producingPwuId: product.producingPwuId, ...weighed, ...recordedRun(evidence.contentReference) }];
	});
}

/** Nothing validates these fields, so an end that is neither a code nor a signal's null is said not to be recorded, never read as a success. */
export function recordedRun({ command, exitCode, timedOut }: Readonly<Record<string, unknown>>): Pick<SupportingEvidenceChoice, 'run'> {
	if (!Array.isArray(command)) return {};
	const ended = typeof exitCode === 'number' || exitCode === null ? `exit ${exitCode ?? 'null (terminated by a signal)'}` : 'exit not recorded';
	return { run: { command: commandLine(command.map(String)), ended: ended + (timedOut === true ? ' TIMED OUT' : '') } };
}

/** Pure snapshot reader, for the opening and for the review of one delivery. Products come from the live D79 resolver, never from submitted IDs. */
export function supportingEvidenceOf(
	records: SupportingEvidenceRecords, undertakingId: string, personPwuId: string,
	deliveryProducts: readonly VerifiedDeliveryProduct[]
): readonly SupportingEvidenceChoice[] {
	const units = records.pwus.filter((unit) => unit.state.undertakingId === undertakingId);
	const current = units.filter((unit) => isCurrentUnit(text(unit.state.workLifecycleState)));
	if (!current.some((unit) => unit.id === personPwuId) || !isPersonStep(personPwuId, units, records.pwuTypes)) return [];
	const unitIds = new Set(current.map((unit) => unit.id));
	return deliveryProducts.filter((product) => unitIds.has(product.producingPwuId))
		.flatMap((product) => commandEvidenceOf(records, product)).sort(byEvidenceId);
}

/** The caller's one before/after event mark bounds delivery verification and these synchronous metadata reads together. */
export function offerPersonSupportingEvidence(
	engine: EngineHandle, undertakingId: string, personPwuId: string, deliveryProducts: readonly VerifiedDeliveryProduct[],
	events: readonly NativeEvent[]
): readonly SupportingEvidenceChoice[] {
	return supportingEvidenceOf({
		pwus: listByType(engine, 'PROFESSIONAL_WORK_UNIT'), pwuTypes: listByType(engine, 'PWU_TYPE'), events,
		evidenceById: (id) => engine.loadObject(id)?.state
	}, undertakingId, personPwuId, deliveryProducts);
}

/**
 * The host's recorded scope and RD6 producing attempt must agree with the verified delivery's native origin.
 * Neither a free scope string nor a forward Claim link grants visibility on its own.
 */
function isRecordedFor(recorded: unknown, product: CommandProducer): boolean {
	const { scope, contentReference } = (recorded ?? {}) as { scope?: unknown; contentReference?: { producingExecutionAttemptId?: unknown } };
	return scope === commandEvidenceScope(product.producingPwuId) &&
		contentReference?.producingExecutionAttemptId === product.producingExecutionAttemptId;
}

/** The floor's review of this one Evidence's identity and provenance: the last that concluded, where it found them sound. An admission rests on it. */
function identityReviewOf(events: readonly NativeEvent[], evidenceId: string): string | undefined {
	const review = events.filter(({ eventType, payload }) => {
		if (eventType !== 'AssuranceAssessmentCompleted') return false;
		const { assurancePolicyId, subjectObjectIds } = payload as { assurancePolicyId?: unknown; subjectObjectIds?: unknown };
		return assurancePolicyId === FLOOR_POLICY_IDS.IDENTITY_PROVENANCE && isDeepStrictEqual(subjectObjectIds, [evidenceId]);
	}).at(-1);
	return review?.eventId && (review.payload as { disposition?: unknown }).disposition === 'SATISFIED' ? review.aggregateId : undefined;
}

/**
 * Whether an Evidence, its object as recorded, is a result of the commands behind one delivery that a Decision may weigh: that delivery's completion names it,
 * and it was recorded and proposed over the delivery's own unit and attempt. Nothing more was recorded of it than its admission, over the same unit; where
 * nothing was, the Decision that weighs it admits it, by the floor's review of its identity. The live review asks this of the engine's events, and the
 * report's reader of the events before the archived Decision, so each admits what the other does.
 */
export function weighableEvidence(
	events: readonly NativeEvent[], evidenceId: string, recorded: unknown, product: CommandProducer
): Pick<SupportingEvidenceChoice, 'admission'> | undefined {
	const completion = completionOf(events, product);
	if (!completion.evidenceIds.includes(evidenceId) || !isRecordedFor(recorded, product)) return undefined;

	const [proposal, admittance, ...later] = events.filter((event) => event.aggregateType === 'EVIDENCE' && event.aggregateId === evidenceId);
	const proposed = EvidenceProposedPayloadSchema.safeParse(proposal?.payload).data;
	if (!proposal?.eventId || proposal.eventType !== 'EvidenceProposed' || later.length > 0 || events.indexOf(proposal) >= completion.index ||
		proposed?.status !== 'PROPOSED' || !isRecordedFor(proposed, product)) return undefined;

	const admittedScope = commandEvidenceScope(product.producingPwuId);
	if (!admittance) {
		const admissibilityAssessmentId = identityReviewOf(events, evidenceId);
		return admissibilityAssessmentId === undefined ? undefined : { admission: { admissibilityAssessmentId, admittedScope, admittedClaimIds: [] } };
	}
	const admitted = EvidenceAdmittedPayloadSchema.safeParse(admittance.payload).data;
	return admittance.eventId && admittance.eventType === 'EvidenceAdmitted' && admitted?.evidenceId === evidenceId && admitted.status === 'ADMISSIBLE' &&
		admitted.admittedScope === admittedScope ? {} : undefined;
}

/** What the sponsor is told where their selection no longer matches the record, or something of it can no longer be read. */
export const MATERIALS_CHANGED = 'The selected delivery or supporting materials changed. Reopen the person step.';

/** Verify all reviewed materials under one record mark, the count of events they were read from. The caller owns sponsor admission. */
export async function reviewPersonDeliveryMaterials(
	engine: EngineHandle,
	content: Pick<ArtifactStore, 'get'>,
	selection: SelectedDeliveryProduct,
	selectedEvidence: readonly SelectedPersonEvidence[],
	selectedSupportingProducts: readonly SelectedSupportingPersonProduct[] = []
) {
	if (new Set(selectedEvidence.map(({ evidenceId }) => evidenceId)).size !== selectedEvidence.length) return undefined;

	const prepared = preparePersonDeliveryReview(engine, content, selection);
	if (!prepared) return undefined;
	const { records } = prepared;
	if (records.pwus.find(({ id }) => id === selection.acceptancePwuId)?.state.workLifecycleState !== 'PROPOSED') return undefined;

	const { undertakingId, acceptancePwuId } = selection;
	const available = supportingEvidenceOf({ ...records, evidenceById: (id) => engine.loadObject(id)?.state }, undertakingId, acceptancePwuId,
		acceptedDeliveriesOf(records, undertakingId, acceptancePwuId));
	const selected: SupportingEvidenceChoice[] = [];
	for (const { evidenceId, semanticVersion } of selectedEvidence) {
		const choice = available.find((evidence) => evidence.evidenceId === evidenceId);
		if (!choice || choice.semanticVersion !== semanticVersion) return undefined;
		selected.push(choice);
	}

	const supporting = prepareSupportingProductsForReview(engine, content, selection, records.events, selectedSupportingProducts);
	if (!supporting) return undefined;
	const [reviewedProduct, products] = await Promise.all([prepared.read(), supporting.read()]);
	if (!reviewedProduct || !products || !recordUnchanged(engine, records.events)) return undefined;
	return {
		product: reviewedProduct,
		availableEvidence: available,
		selectedEvidence: selected,
		availableSupportingProducts: products.available,
		selectedSupportingProducts: products.selected
	};
}
