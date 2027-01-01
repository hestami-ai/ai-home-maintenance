import {
	BaselineAcceptanceCandidateConfirmedPayloadSchema,
	type BaselineAcceptanceCandidateConfirmedPayload
} from '@janumipwb/rph-contracts';

const CONFIRMED = 'BaselineAcceptanceCandidateConfirmed';
const PWU = 'PROFESSIONAL_WORK_UNIT';

/** Identity supplied by an independently established authority, never discovered from this event stream. */
export interface TrustedBaselineAcceptanceIssuer {
	readonly actorType: 'HUMAN';
	readonly actorId: string;
	readonly executionInstanceId: string;
}

/** Native schema-valid scope/version pins supplied by the caller's current or historical scope resolver. */
export interface TrustedBaselineAcceptanceScope {
	readonly issuer: TrustedBaselineAcceptanceIssuer;
	readonly undertakingId: string;
	readonly undertakingSemanticVersion: number;
	readonly pwuId: string;
	readonly pwuSemanticVersion: number;
}

export type ExpectedBaselineAcceptanceBinding = Pick<BaselineAcceptanceCandidateConfirmedPayload,
	'baselineId' | 'baselineSemanticVersion' | 'deliveryArtifactId' | 'deliveryArtifactSemanticVersion' | 'deliveryContentHash'>;

/** Both DomainEvent and the report's envelope-checked StoredEvent fit this read-only view. */
export interface BaselineAcceptanceConfirmationEvent {
	readonly eventId?: string;
	readonly eventType: string;
	readonly aggregateType: string;
	readonly aggregateId: string;
	readonly actor?: {
		readonly actorId: string;
		readonly actorType: string;
		readonly executionInstanceId?: string;
	};
	readonly payload: unknown;
}

export interface RecordedBaselineAcceptanceConfirmation {
	readonly eventId: string;
	/** Zero-based position in the supplied ordered view; not an aggregate revision or store high-water mark. */
	readonly eventIndex: number;
	readonly payload: Readonly<BaselineAcceptanceCandidateConfirmedPayload>;
}

export type BaselineAcceptanceConfirmationRefusal =
	| 'INVALID_TRUSTED_SCOPE'
	| 'INVALID_EXPECTED_BINDING'
	| 'INVALID_CUTOFF'
	| 'CONFIRMATION_MISSING'
	| 'INVALID_CONFIRMATION_ENVELOPE'
	| 'MALFORMED_CONFIRMATION'
	| 'ISSUER_MISMATCH'
	| 'SCOPE_MISMATCH'
	| 'STALE_CONFIRMATION'
	| 'BINDING_MISMATCH';

const identifier = (value: unknown): value is string =>
	typeof value === 'string' && value.length > 0 && value === value.trim();
const version = (value: unknown): value is number =>
	typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
const hash = (value: unknown): value is string =>
	typeof value === 'string' && /^sha256:[0-9a-f]{64}$/.test(value);

function validBinding(value: unknown): value is ExpectedBaselineAcceptanceBinding {
	if (value === null) return false;
	const pin = value as Record<string, unknown>;
	return identifier(pin.baselineId) && version(pin.baselineSemanticVersion) &&
		identifier(pin.deliveryArtifactId) && version(pin.deliveryArtifactSemanticVersion) && hash(pin.deliveryContentHash);
}

/**
 * Read the latest confirmation for the exact authoritative PWU envelope, then validate it.
 *
 * `events` MUST be the caller's known native commit-ordered event view. This function never sorts by an
 * aggregate sequence or guesses a historical boundary. `beforeEventId`, when supplied, must identify one
 * unique native event in that view; only strictly earlier confirmations are considered. Omission reads the
 * current supplied stream, not a historical snapshot.
 *
 * This proves a recorded confirmation against independently supplied identity/scope/version pins. It does
 * not establish a grant, load current objects, verify RELEASE/CANDIDATE lifecycle or inspect retained bytes.
 * Server and historical report adapters retain those checks. `expectedBinding` optionally compares their
 * independently resolved exact Baseline/delivery pins, without deriving authority from a judgment carrier.
 * A malformed, foreign, stale or wrongly issued latest same-PWU fact refuses; no older fact is retried.
 */
export function readRecordedBaselineAcceptanceConfirmation(
	events: readonly BaselineAcceptanceConfirmationEvent[],
	scope: TrustedBaselineAcceptanceScope,
	options: { readonly beforeEventId?: string; readonly expectedBinding?: ExpectedBaselineAcceptanceBinding } = {}
): { readonly ok: true; readonly confirmation: RecordedBaselineAcceptanceConfirmation } |
	{ readonly ok: false; readonly reason: BaselineAcceptanceConfirmationRefusal } {
	const refuse = (reason: BaselineAcceptanceConfirmationRefusal) => ({ ok: false as const, reason });
	if (!scope || !scope.issuer || scope.issuer.actorType !== 'HUMAN' ||
		!identifier(scope.issuer.actorId) || !identifier(scope.issuer.executionInstanceId) ||
		!identifier(scope.undertakingId) || !version(scope.undertakingSemanticVersion) ||
		!identifier(scope.pwuId) || !version(scope.pwuSemanticVersion)) return refuse('INVALID_TRUSTED_SCOPE');
	if (options.expectedBinding !== undefined && !validBinding(options.expectedBinding)) return refuse('INVALID_EXPECTED_BINDING');

	let before = events.length;
	if (options.beforeEventId !== undefined) {
		if (!identifier(options.beforeEventId)) return refuse('INVALID_CUTOFF');
		const matches = events.flatMap((event, index) => event.eventId === options.beforeEventId ? [index] : []);
		if (matches.length !== 1) return refuse('INVALID_CUTOFF');
		before = matches[0]!;
	}
	let index = -1;
	for (let current = 0; current < before; current += 1) {
		const event = events[current]!;
		// Select by authoritative aggregate identity, not by a payload's self-reported PWU.
		// A wrong aggregate type on that exact identity must refuse rather than reveal an older receipt.
		if (event.eventType === CONFIRMED && event.aggregateId === scope.pwuId) index = current;
	}
	if (index < 0) return refuse('CONFIRMATION_MISSING');
	const event = events[index]!;
	if (event.aggregateType !== PWU || !identifier(event.eventId) ||
		events.slice(0, before).filter((other) => other.eventId === event.eventId).length !== 1) return refuse('INVALID_CONFIRMATION_ENVELOPE');
	const parsed = BaselineAcceptanceCandidateConfirmedPayloadSchema.safeParse(event.payload);
	if (!parsed.success || !identifier(parsed.data.undertakingId) || !identifier(parsed.data.pwuId) ||
		!version(parsed.data.undertakingSemanticVersion) || !version(parsed.data.pwuSemanticVersion) ||
		!validBinding(parsed.data)) return refuse('MALFORMED_CONFIRMATION');
	const payload = parsed.data;
	if (event.actor?.actorType !== 'HUMAN' || event.actor.actorId !== scope.issuer.actorId ||
		event.actor.executionInstanceId !== scope.issuer.executionInstanceId) return refuse('ISSUER_MISMATCH');
	// The event was selected on the scope's own unit, so a payload of another unit differs from both.
	if (payload.pwuId !== scope.pwuId || payload.undertakingId !== scope.undertakingId) return refuse('SCOPE_MISMATCH');
	if (payload.undertakingSemanticVersion !== scope.undertakingSemanticVersion ||
		payload.pwuSemanticVersion !== scope.pwuSemanticVersion) return refuse('STALE_CONFIRMATION');
	const expected = options.expectedBinding;
	if (expected !== undefined && (payload.baselineId !== expected.baselineId ||
		payload.baselineSemanticVersion !== expected.baselineSemanticVersion ||
		payload.deliveryArtifactId !== expected.deliveryArtifactId ||
		payload.deliveryArtifactSemanticVersion !== expected.deliveryArtifactSemanticVersion ||
		payload.deliveryContentHash !== expected.deliveryContentHash)) return refuse('BINDING_MISMATCH');
	return { ok: true, confirmation: { eventId: event.eventId, eventIndex: index, payload: Object.freeze({ ...payload }) } };
}

/** Canonical-JSON-compatible descriptor of the exact chosen receipt, with no free-text candidate fields. */
export function baselineAcceptanceCandidateDescriptor(confirmation: RecordedBaselineAcceptanceConfirmation) {
	const pin = confirmation.payload;
	return Object.freeze({
		confirmationEventId: confirmation.eventId,
		undertakingId: pin.undertakingId,
		undertakingSemanticVersion: pin.undertakingSemanticVersion,
		pwuId: pin.pwuId,
		pwuSemanticVersion: pin.pwuSemanticVersion,
		baselineId: pin.baselineId,
		baselineSemanticVersion: pin.baselineSemanticVersion,
		deliveryArtifactId: pin.deliveryArtifactId,
		deliveryArtifactSemanticVersion: pin.deliveryArtifactSemanticVersion,
		deliveryContentHash: pin.deliveryContentHash
	});
}
