// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2026-12-31 (`REG-F-029`; `REG-F-209`) — WHAT THE PAGE SAYS OF THE POLICIES A UNIT DECLARES: its
// assurance tab lists each of them, and one that the kernel leaves out is said not to govern, with the kernel's own reason, instead of being called
// required. The rows are the load's own, over records that the Workbench's acts and commands made.
import { vi } from 'vitest';

const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});
// A page drawn on the server opens on its first tab, `graph`, and no press can open another: here it opens on the tab under test. Nothing else is changed.
vi.mock('svelte', async (importOriginal) => {
	const actual = await importOriginal<typeof import('svelte')>();
	const untrack = <T>(read: () => T): T => {
		const said = actual.untrack(read);
		return said === 'graph' ? ('assurance' as T) : said;
	};
	return { ...actual, untrack };
});

import { getObject, selectGoverningPolicies } from '@janumipwb/rph-engine';
import { render } from 'svelte/server';
import { writable } from 'svelte/store';
import { beforeAll, describe, expect, it } from 'vitest';
import { load } from '../../../routes/undertakings/[id]/+page.server.js';
import UndertakingPage from '../../../routes/undertakings/[id]/+page.svelte';
import { THEME_CONTEXT } from '../../theme.js';
import { DEMO_POLICY_PAYLOAD } from '../assurance/demo-policy.js';
import { mintUiId } from '../workbench.js';
import { assessed, onPolicy, openPersonStep, recorded, wordsOf } from './person-record.testing.js';

const PROMOTION = 'pol_baseline_promotion';
const INTENT = 'pol_intent_preservation';
/** Of the catalog's policies, one whose own rule names other kinds of unit than the step's. */
const PROPAGATION = 'pol_constraint_propagation';
/** The policy `assessed` asks under. */
const FIXTURE = 'pol_fixture_any';
const REQUIRED = 'REQUIRED — UNASSESSED';

let step: Awaited<ReturnType<typeof openPersonStep>>;
beforeAll(async () => {
	step = await openPersonStep(presentation, { policies: async () => {
		recorded('a policy of the fixture’s own', [
			['CreateAssurancePolicy', 'ASSURANCE_POLICY', FIXTURE, { ...DEMO_POLICY_PAYLOAD, policyId: FIXTURE, name: 'Fixture' }],
			['ActivateAssurancePolicy', 'ASSURANCE_POLICY', FIXTURE, { policyId: FIXTURE }]
		]);
		return [PROMOTION, INTENT, PROPAGATION, FIXTURE];
	} });
	await onPolicy('suspendPolicy', INTENT);
	assessed(step.engine, [step.personId]);
});

interface Loaded { readonly applicablePolicies: readonly { readonly rows: readonly object[] }[] }
/** What the page says of each policy that the unit of this title declares: the last cell of its row. `told` is what the rows of the load are told otherwise. */
async function saidOf(title: string, told: object = {}): Promise<Record<string, string>> {
	const locals = { sponsorSession: { ok: false, code: 'RPH_AUTHORITY_INSUFFICIENT' } };
	const data = (await load({ params: { id: step.undertakingId }, locals } as never)) as Loaded;
	const applicablePolicies = data.applicablePolicies.map((unit) => ({ ...unit, rows: unit.rows.map((row) => ({ ...row, ...told })) }));
	const { body } = render(UndertakingPage, {
		props: { data: { ...data, applicablePolicies } as never, form: null }, context: new Map([[THEME_CONTEXT, { theme: writable('dark') }]])
	});
	const [, table = '', ...others] = body.split(`>Applicable policies — ${title}</h3>`);
	expect([table === '', others], 'arrangement: the tab shows one table of the unit').toEqual([false, []]);
	return Object.fromEntries(table.slice(0, table.indexOf('</table>')).split('</tr>').map((row) => wordsOf(row, 'td')).filter(({ length }) => length > 0)
		.map(([policyId, , said]) => [policyId, said]));
}

describe('L17c-7 (D79, amended 2026-12-31) — what the page says of the policies a unit declares', () => {
	// red first: each was called REQUIRED — UNASSESSED.
	it.each([
		['a suspended policy', INTENT, 'NOT_ACTIVE — status is SUSPENDED'],
		['a policy whose own rule leaves out units of this kind', PROPAGATION, 'NOT_APPLICABLE']
	])('L17c-7 (red first): %s is said not to govern, for the kernel’s reason', async (_which, policyId, reason) => {
		expect(selectGoverningPolicies(step.engine, step.personId).excluded, 'arrangement').toContainEqual({ policyId, reason });
		expect((await saidOf('Baseline Acceptance'))[policyId]).toBe('DOES NOT GOVERN: ' + reason);
	});

	it('L17c-7 (red first): a policy that is not in the store is said not to govern', async () => {
		const [pwuId, policyId] = [mintUiId('pwu'), 'pol_fixture_absent'];
		const title = 'Proposed by a command: ' + pwuId;
		const { pwuKind, description, intentId, parentWorkUnitId, boundaries, riskProfile, undertakingId, pwuTypeId } = getObject(step.engine, step.supporting.pwuId)!;
		recorded('a unit that declares a policy the store has not', [['ProposePwu', 'PROFESSIONAL_WORK_UNIT', pwuId, {
			pwuId, pwuKind, title, description, intentId, parentWorkUnitId, boundaries, riskProfile, undertakingId, pwuTypeId, isLocalExtension: false,
			obligationIds: [], constraintIds: [], assumptionIds: [], expectedOutputs: [], assurancePolicyIds: [policyId]
		}]]);
		expect(await saidOf(title)).toEqual({ [policyId]: 'DOES NOT GOVERN: ABSENT — declared but not an object in the store' });
	});

	it('L17c-7: a policy that governs the unit is called required until it has an assessment', async () => {
		expect(await saidOf('Baseline Acceptance')).toMatchObject({ [PROMOTION]: REQUIRED, [FIXTURE]: 'SATISFIED' });
	});

	it('L17c-7: a policy with an assessment keeps its verdict once it is suspended', async () => {
		await onPolicy('suspendPolicy', FIXTURE);
		expect(selectGoverningPolicies(step.engine, step.personId).selected, 'arrangement').toEqual([PROMOTION]);
		expect((await saidOf('Baseline Acceptance'))[FIXTURE]).toBe('SATISFIED');
		await onPolicy('activatePolicy', FIXTURE);
	});

	it('L17c-7: where the load gives no outcome of the kernel’s, a policy without an assessment is called required', async () => {
		expect(await saidOf('Baseline Acceptance', { applicabilityOutcome: undefined }))
			.toEqual({ [PROMOTION]: REQUIRED, [INTENT]: REQUIRED, [PROPAGATION]: REQUIRED, [FIXTURE]: 'SATISFIED' });
	});
});
