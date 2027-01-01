import { canonicalJson } from '@janumipwb/rph-contracts/hash';

type CanonicalJson = null | boolean | number | string | readonly CanonicalJson[] | CanonicalObject;
type CanonicalObject = { readonly [key: string]: CanonicalJson };

export type DeliveryWorkPin = {
	readonly artifactId: string;
	readonly semanticVersion: number;
	readonly contentHash: string;
};

type PersonDecisionCommon = {
	readonly undertakingId: string;
	readonly pwuId: string;
	readonly planId: string;
	readonly stepId: string;
	readonly executionAttemptId: string;
	readonly attemptKey: string;
	readonly decisionId: string;
	readonly candidate: CanonicalObject;
	readonly delivery: DeliveryWorkPin;
};

export type PersonDecisionRecord = PersonDecisionCommon & (
	| { readonly schemaVersion: 1 }
	| { readonly schemaVersion: 2; readonly supportingProducts: readonly DeliveryWorkPin[] }
);

export { PERSON_DECISION_ARTIFACT_TYPE } from './person-step.js';

/** A Decision keeps its residual risks in its one recorded rationale, after this heading: no field of its own holds them (`REG-F-214`). */
const RESIDUAL_RISKS = '\n\nResidual risks\n';
export const withResidualRisks = (rationale: string, residualRisks: string): string => rationale + RESIDUAL_RISKS + residualRisks;
/** The two texts of a recorded rationale, as the person gave them: why they decided so, and the residual risks, empty where it names none. */
export function decisionTextsOf(recorded: string): { readonly reason: string; readonly residualRisks: string } {
	const at = recorded.indexOf(RESIDUAL_RISKS);
	return at < 0 ? { reason: recorded, residualRisks: '' } : { reason: recorded.slice(0, at), residualRisks: recorded.slice(at + RESIDUAL_RISKS.length) };
}
export const residualRisksOf = (recorded: string): string => decisionTextsOf(recorded).residualRisks;

/** A plain record: a list and an instance of a class have another prototype. */
function object(value: unknown): Record<string, unknown> | undefined {
	if (typeof value !== 'object' || value === null) return undefined;
	const prototype = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null ? (value as Record<string, unknown>) : undefined;
}

function identifier(value: unknown): value is string {
	return typeof value === 'string' && value.length > 0 && value === value.trim();
}

function canonicalValue(value: unknown, parents: Set<object>): value is CanonicalJson {
	if (value === null || typeof value === 'boolean' || typeof value === 'string') return true;
	if (typeof value === 'number') return Number.isSafeInteger(value);
	const record = Array.isArray(value) ? value : object(value);
	if (!record || parents.has(record)) return false;
	parents.add(record);
	const valid = Array.isArray(record)
		? Object.keys(record).length === record.length && Array.from(record).every((entry) => canonicalValue(entry, parents))
		: Object.values(record).every((entry) => canonicalValue(entry, parents));
	parents.delete(record);
	return valid;
}

/** The exact recorded version of one work product, and no field beside it. */
function workPin(value: unknown): DeliveryWorkPin | undefined {
	const pin = object(value);
	if (!pin || Object.keys(pin).length !== 3) return undefined;
	const { artifactId, semanticVersion, contentHash } = pin;
	if (!identifier(artifactId) || typeof semanticVersion !== 'number' || !Number.isSafeInteger(semanticVersion) || semanticVersion < 1 ||
		typeof contentHash !== 'string' || !/^sha256:[0-9a-f]{64}$/.test(contentHash)) return undefined;
	return { artifactId, semanticVersion, contentHash };
}

/** The fields of the first form; the second has its supporting work beside them. Each is read below, so a count finds one too many. */
const FIRST_FORM_FIELDS = 10;

export function readPersonDecisionRecord(value: unknown): PersonDecisionRecord | undefined {
	const record = object(value);
	if (!record || (record.schemaVersion !== 1 && record.schemaVersion !== 2) ||
		Object.keys(record).length !== (record.schemaVersion === 1 ? FIRST_FORM_FIELDS : FIRST_FORM_FIELDS + 1)) return undefined;
	const { undertakingId, pwuId, planId, stepId, executionAttemptId, attemptKey, decisionId } = record;
	if (
		!identifier(undertakingId) || !identifier(pwuId) || !identifier(planId) || !identifier(stepId) ||
		!identifier(executionAttemptId) || !identifier(attemptKey) || !identifier(decisionId) ||
		!attemptKey.startsWith(stepId + '#') || !/^[1-9]\d*$/.test(attemptKey.slice(stepId.length + 1))
	) return undefined;
	const candidate = object(record.candidate);
	const delivery = workPin(record.delivery);
	if (!canonicalValue(candidate, new Set()) || !delivery) return undefined;
	const common = { undertakingId, pwuId, planId, stepId, executionAttemptId, attemptKey, decisionId, candidate, delivery };
	if (record.schemaVersion === 1) return { schemaVersion: 1, ...common };
	const requested = record.supportingProducts;
	if (!Array.isArray(requested) || Object.keys(requested).length !== requested.length) return undefined;
	const supportingProducts = Array.from(requested).flatMap((entry) => workPin(entry) ?? []);
	// One short when an entry is no pin, and when one names a product again.
	if (new Set(supportingProducts.map(({ artifactId }) => artifactId)).size !== requested.length) return undefined;
	return { schemaVersion: 2, ...common, supportingProducts };
}

export function writePersonDecisionRecord(value: PersonDecisionRecord): string {
	const record = readPersonDecisionRecord(value);
	if (!record) throw new Error('The performed HUMAN Decision output is not a canonical D79 record.');
	return canonicalJson(record);
}
