// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2026-12-25 — A POLICY'S LATER VERSIONS. *New version* gives a policy a new ID and marks the old
// one, by a tag, superseded by it. So a policy that is needed whatever its version is found along those tags, from its first version on.
//
// Pure + browser-safe, like the rest of rph-projections: each reader hands in its own lookup of the recorded policies.
import { liveEndOf } from './unit-supersession.js';

const SUPERSEDED_BY = 'superseded-by:';

/** The tag a policy carries once another one supersedes it (`SupersedeAssurancePolicy`). */
export const supersededByTag = (policyId: string): string => SUPERSEDED_BY + policyId;

type PolicyState = Readonly<Record<string, unknown>> | undefined;

/** The ID in that tag; undefined of a policy nothing supersedes. */
const supersederOf = (policy: PolicyState): string | undefined =>
	(Array.isArray(policy?.tags) ? policy.tags : []).map(String).find((tag) => tag.startsWith(SUPERSEDED_BY))?.slice(SUPERSEDED_BY.length);

/** The Baseline Promotion policy's first version, as the product's own PWA declares it. */
const BASELINE_PROMOTION = 'pol_baseline_promotion';

/**
 * Whether a policy is the Baseline Promotion policy, whatever its version: the first one, or a recorded policy that supersedes it, link by link. The walk
 * ends at the policy asked about, or where no recorded policy follows; links that run in a cycle lead to no policy.
 */
export function isBaselinePromotionPolicy(policyId: string, policyOf: (id: string) => PolicyState): boolean {
	const end = liveEndOf(BASELINE_PROMOTION, (id) => {
		const next = id === policyId ? undefined : supersederOf(policyOf(id));
		return next !== undefined && policyOf(next) ? next : undefined;
	});
	return end.ok && end.id === policyId;
}
