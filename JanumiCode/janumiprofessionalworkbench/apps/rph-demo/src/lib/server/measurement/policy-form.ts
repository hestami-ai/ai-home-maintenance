/** The content fields of a stored assurance policy, as `CreateAssurancePolicy` sets them: what is compared with the seed's (the envelope left out). */
export const COMPARED_POLICY_FIELDS = [
	'version',
	'name',
	'purpose',
	'rationale',
	'applicableObjectTypes',
	'applicability',
	'evaluatedClaimTypes',
	'defaultClaimTemplates',
	'requiredEvidence',
	'optionalEvidence',
	'criteria',
	'evaluatorRole',
	'independenceRequirement',
	'findingDefinitions',
	'dispositionRules',
	'remediationRules',
	'escalationRules',
	'waiverRules',
	'permittedControlActions',
	'status'
] as const;

/** A value as JSON with every object's keys in code-unit order: two values are the same content where these are equal. */
function canonical(v: unknown): string {
	if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
	if (typeof v === 'object' && v !== null)
		return `{${Object.keys(v)
			.sort((a, b) => Number(a > b) - Number(a < b))
			.map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`)
			.join(',')}}`;
	return JSON.stringify(v) ?? 'undefined';
}

/** ⭐ D84 — the compared fields of a policy's state, each as stored. */
export const comparedPolicyOf = (state: Record<string, unknown>): Record<string, unknown> =>
	Object.fromEntries(COMPARED_POLICY_FIELDS.map((f) => [f, state[f]] as const));

/** The seed-relative content differences, independent of the policy's storage envelope. */
export function policyFieldDifferences(
	before: Record<string, unknown>,
	seed: Record<string, unknown>
) {
	return COMPARED_POLICY_FIELDS.filter(
		(field) => canonical(before[field]) !== canonical(seed[field])
	);
}
