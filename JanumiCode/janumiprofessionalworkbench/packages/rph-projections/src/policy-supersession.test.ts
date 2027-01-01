import { describe, expect, it } from 'vitest';
import { isBaselinePromotionPolicy, supersededByTag } from './policy-supersession.js';

const FIRST = 'pol_baseline_promotion';
type States = Readonly<Record<string, Readonly<Record<string, unknown>>>>;
/** A recorded policy, superseded by another one where that is given. */
const policy = (supersededBy?: string) => ({ name: 'Baseline Promotion', tags: supersededBy === undefined ? [] : [supersededByTag(supersededBy)] });
const isIt = (policyId: string, recorded: States) => isBaselinePromotionPolicy(policyId, (id) => recorded[id]);

describe('L17c-7 (D79, amended 2026-12-25) — the Baseline Promotion policy, whatever its version', () => {
	it('L17c-7: the tag of a superseded policy names the policy that supersedes it, in the form the records hold', () => {
		expect(supersededByTag('pol_next')).toBe('superseded-by:pol_next');
	});

	it.each<readonly [string, string, States]>([
		['L17c-7: the first version is the policy', FIRST, { [FIRST]: policy() }],
		['L17c-7: the first version is the policy where the record holds no policy', FIRST, {}],
		['L17c-7: the first version is the policy still, once another one supersedes it', FIRST, { [FIRST]: policy('pol_next'), pol_next: policy() }],
		['L17c-7: the version that supersedes it is the policy', 'pol_next', { [FIRST]: policy('pol_next'), pol_next: policy() }],
		['L17c-7: a version two on is the policy', 'pol_later', { [FIRST]: policy('pol_next'), pol_next: policy('pol_later'), pol_later: policy() }],
		['L17c-7: a version between two others is the policy', 'pol_next', { [FIRST]: policy('pol_next'), pol_next: policy('pol_later'), pol_later: policy() }],
		['L17c-7: the version is found by its tag beside other tags', 'pol_next', { [FIRST]: { tags: ['library', supersededByTag('pol_next')] }, pol_next: policy() }],
		['L17c-7: a version on a chain that runs in a cycle is the policy', 'pol_next', { [FIRST]: policy('pol_next'), pol_next: policy(FIRST) }]
	])('%s', (_title, policyId, recorded) => {
		expect(isIt(policyId, recorded)).toBe(true);
	});

	it.each<readonly [string, string, States]>([
		['L17c-7: a policy that only has the same name is not the policy', 'pol_other', { [FIRST]: policy(), pol_other: policy() }],
		['L17c-7: a policy beside the chain of versions is not the policy', 'pol_other', { [FIRST]: policy('pol_next'), pol_next: policy(), pol_other: policy() }],
		['L17c-7: a policy that supersedes another policy is not the policy', 'pol_next', { [FIRST]: policy(), pol_other: policy('pol_next'), pol_next: policy() }],
		['L17c-7: a policy whose ID the tag only begins with is not the policy', 'pol_next', { [FIRST]: policy('pol_next_one'), pol_next_one: policy(), pol_next: policy() }],
		['L17c-7: a policy another kind of tag names is not the policy', 'pol_next', { [FIRST]: { tags: ['see:superseded-by:pol_next'] }, pol_next: policy() }],
		['L17c-7: a tag that names no recorded policy leads nowhere', 'pol_next', { [FIRST]: policy('pol_next') }],
		['L17c-7: a link through a policy that is not recorded leads nowhere', 'pol_later', { [FIRST]: policy('pol_next'), pol_later: policy() }],
		['L17c-7: a first version recorded with no tags leads nowhere', 'pol_next', { [FIRST]: {}, pol_next: policy() }],
		['L17c-7: a chain that runs in a cycle ends, and leads to no other policy', 'pol_other', { [FIRST]: policy('pol_next'), pol_next: policy(FIRST), pol_other: policy() }],
		['L17c-7: a chain that comes back to a later version ends, and leads to no other policy', 'pol_other',
			{ [FIRST]: policy('pol_next'), pol_next: policy('pol_later'), pol_later: policy('pol_next'), pol_other: policy() }]
	])('%s', (_title, policyId, recorded) => {
		expect(isIt(policyId, recorded)).toBe(false);
	});
});
