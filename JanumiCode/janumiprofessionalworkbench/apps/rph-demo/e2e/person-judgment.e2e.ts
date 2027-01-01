import { expect, type Locator, type Page } from '@playwright/test';
import { test, resetEngine, introspect, gotoHydrated, registerStipulation, type EngineSnapshot, type ObjectRow } from './support/harness';
import {
	actionFields, createDraftPwa, createUndertakingThroughForm, pressAction, publishThroughDesigner, typePwuTypes, unitRowById, type ActionEnvelope
} from './support/phase7-pwa';
import { sponsorPage } from './support/sponsor';

// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79 (`REG-D-240`; `REG-F-540`) — THE SPONSOR JUDGES A DELIVERY AND SIGNS IT OFF, IN A BROWSER.
//
// The route tests render the sponsor's page on the server and send what its form would send. What only a browser does is held here: the page keeps what was
// ticked and typed for each delivery, through an answer still on its way, a refusal, another tab and another delivery; the Decision considers what is ticked
// when it is pressed; and after a refused act the page offers what the record holds, with no reload by the test.
//
// The ordinary user makes the work through the page, as the five-unit spec does, by the fixture executor. The sponsor has a browser context of their own
// (`support/sponsor.ts`). Baseline Acceptance's declared review is not stipulated at first, so the declared stand-in answers it INCONCLUSIVE.

const PROMPT = 'Do this work: {purpose}';
const made = { pwuKind: 'REQUIREMENT_DEFINITION', workDischarge: 'MODEL', prompt: PROMPT, policyIds: [] } as const;
const PWA = {
	name: 'Sponsor judgment', domain: 'software product',
	types: [
		{ ...made, name: 'Delivery', purpose: 'Make the delivery.', outputs: 'delivery' },
		{ ...made, name: 'Handbook', purpose: 'Write the handbook.', outputs: 'handbook' },
		{ ...made, name: 'Investigation', purpose: 'Look into it.' },
		{ ...made, name: 'Survey', purpose: 'Ask the users.' },
		{ name: 'Baseline Acceptance', pwuKind: 'PRODUCT_BASELINE_PROMOTION', purpose: 'Judge the delivery.', workDischarge: 'HUMAN', inputs: 'delivery, handbook',
			policyIds: ['pol_baseline_promotion'] },
		{ name: 'Realization', pwuKind: 'PRODUCT_REALIZATION', purpose: 'Make and judge the delivery.', workDischarge: 'HUMAN', isRoot: true,
			children: ['Delivery', 'Handbook', 'Investigation', 'Survey', 'Baseline Acceptance'], policyIds: [] }
	]
} as const;
const UNDERTAKING = { name: 'A delivery for the sponsor', objective: 'Make one delivery and judge it.', product: 'a delivery' };

const unitOf = (snap: EngineSnapshot, title: string): ObjectRow => {
	const found = snap.pwus.filter(({ state }) => state.title === title);
	expect(found, `arrangement: one unit titled ${title}`).toHaveLength(1);
	return found[0]!;
};
const answeredBy = (envelope: ActionEnvelope) => ({ type: envelope.type, error: actionFields(envelope).error });
const TAKEN = { type: 'success', error: undefined };
const overview = async (page: Page, path: string) => {
	await gotoHydrated(page, path);
	await page.getByRole('button', { name: 'overview', exact: true }).click();
};

test.describe('L17c-7 (D79) — the sponsor’s form and sign-off, in a browser', () => {
	test.beforeEach(async ({ request }) => {
		await resetEngine(request, 'empty');
	});

	test('⛔ RED FIRST — the page keeps what the sponsor ticks and types for each delivery, the Decision considers what is ticked, and a refused act shows what is open next', async ({
		page, browser, baseURL, request
	}) => {
		test.setTimeout(180_000);

		// ── 1. THE WORK, MADE THROUGH THE PAGE: two deliveries accepted, two other works recorded and not accepted ────────────
		const pwaId = await createDraftPwa(page, request, PWA);
		await registerStipulation(request, pwaId, 'WORK_PRODUCT');
		await typePwuTypes(page, request, PWA.types);
		await publishThroughDesigner(page, request, pwaId);
		await createUndertakingThroughForm(page, UNDERTAKING);
		const path = new URL(page.url()).pathname;
		const units = await introspect(request);
		const press = async (title: string, action: string, name: string) => {
			const button = unitRowById(page, unitOf(units, title).id).getByRole('button', { name, exact: true });
			expect(answeredBy(await pressAction(page, action, button)), `arrangement: ${name} on ${title}`).toEqual(TAKEN);
		};
		const accept = async (title: string) => {
			await press(title, 'recordAssurance', 'Record Assurance');
			await press(title, 'markSatisfied', 'Mark Satisfied');
		};
		for (const title of ['Delivery', 'Handbook', 'Investigation', 'Survey']) await press(title, 'beginExecute', 'Begin & Execute');
		for (const title of ['Delivery', 'Handbook']) await accept(title);
		const stepId = unitOf(units, 'Baseline Acceptance').id;

		// ── 2. THE SPONSOR OPENS THE DELIVERY AND TICKS BOTH OTHER WORKS ────────────────────────────
		const sponsor = await sponsorPage(browser, baseURL!);
		await overview(sponsor, path);
		const step = unitRowById(sponsor, stepId);
		const form = step.getByTestId('person-delivery-form');
		const work = (title: string) => form.getByRole('checkbox', { name: new RegExp(`^${title} `) });
		const [decision, rationale, risks] = [form.getByLabel('Decision'), form.getByLabel('Rationale'), form.getByLabel('Residual risks')];
		const pressed = async (action: string, button: string) =>
			answeredBy(await pressAction(sponsor, action, step.getByRole('button', { name: button, exact: true })));
		const open = async (title: string) => {
			expect(await pressed('beginExecute', 'Begin & Execute')).toEqual(TAKEN);
			const listed = step.getByTestId('person-delivery').getByRole('listitem').filter({ hasText: new RegExp(`^\\s*${title}\\s`) });
			expect(answeredBy(await pressAction(sponsor, 'reviewPersonDelivery', listed.getByRole('button', { name: 'Review work product', exact: true })))).toEqual(TAKEN);
		};
		await open('Delivery');
		// red first: the words could not be written before a candidate was confirmed.
		await expect(decision).toBeVisible();
		await expect(form.getByText('To record this decision, confirm a release candidate of this delivery.')).toBeVisible();
		await work('Investigation').check();
		await work('Survey').check();
		const bothTicked = async () => {
			await expect(work('Investigation')).toBeChecked();
			await expect(work('Survey')).toBeChecked();
		};

		// ── 3. THE CANDIDATE, CREATED AND CONFIRMED ON THE SAME FORM: the ticks stay ───────────────────────────
		expect(await pressed('createPersonReleaseCandidate', 'Create release candidate')).toEqual(TAKEN);
		await bothTicked();
		expect(await pressed('confirmPersonReleaseCandidate', 'Confirm candidate')).toEqual(TAKEN);
		await expect(form.getByTestId('confirmed-release-candidate')).toBeVisible();
		await bothTicked();

		// ── 4. A DECISION THE WORKBENCH REFUSES: the words and the ticks stay, and the other work's state is read again ───────
		const refused = 'It does what was asked.\n\nResidual risks\nNone that I know of.';
		await decision.selectOption('APPROVAL');
		await rationale.fill(refused);
		await risks.fill('Only one platform was tried.');
		await expect(form.getByText('its unit is EXECUTING'), 'arrangement: neither other work is accepted').toHaveCount(2);
		await accept('Investigation');
		expect(await pressed('recordPersonDecision', 'Record your decision')).toEqual({
			type: 'failure', error: expect.stringMatching(/^Take the line “Residual risks” out of the rationale: /)
		});
		const asTyped = async () => {
			await expect(decision).toHaveValue('APPROVAL');
			await expect(rationale).toHaveValue(refused);
			await expect(risks).toHaveValue('Only one platform was tried.');
			await bothTicked();
		};
		await expect(sponsor.getByRole('alert')).toContainText('Take the line “Residual risks” out of the rationale');
		await asTyped();
		// red first: the state beside a work came from the page's data, which a refused press did not load again (`REG-F-540`).
		await expect(form.getByText('its unit is SATISFIED')).toHaveCount(1);

		// ── 5. A LOOK AT ANOTHER TAB: red first, the form came back as its last answer had it ─────────────────────────
		const longer = refused + ' And one more thought.';
		await rationale.fill(longer);
		await work('Survey').uncheck();
		await sponsor.getByRole('button', { name: 'assurance', exact: true }).click();
		await expect(form).toHaveCount(0);
		await sponsor.getByRole('button', { name: 'overview', exact: true }).click();
		await expect(rationale).toHaveValue(longer);
		await expect(decision).toHaveValue('APPROVAL');
		await expect(risks).toHaveValue('Only one platform was tried.');
		await expect(work('Investigation')).toBeChecked();
		await expect(work('Survey')).not.toBeChecked();

		// ── 5b. AN ANSWER ON ITS WAY: red first, it undid what was typed and ticked while the page waited for it ──────────────────────
		let [arrived, answer] = [() => {}, () => {}];
		const [asked, held] = [new Promise<void>((resolve) => { arrived = resolve; }), new Promise<void>((resolve) => { answer = resolve; })];
		const check = (url: URL) => url.search === '?/reviewPersonDelivery';
		await sponsor.route(check, async (route) => {
			arrived();
			await held;
			await route.continue();
		});
		const answered = pressed('reviewPersonDelivery', 'Check selected materials');
		await asked;
		await rationale.fill(longer + ' Typed while the page waited.');
		await work('Survey').check();
		answer();
		expect(await answered).toEqual(TAKEN);
		await sponsor.unroute(check);
		await expect(form.getByText('1 selected for this delivery'), 'the answer is drawn').toBeVisible();
		await expect(rationale).toHaveValue(longer + ' Typed while the page waited.');
		await expect(work('Survey')).toBeChecked();
		await work('Survey').uncheck();

		// ── 5c. ANOTHER DELIVERY, AND BACK: red first, the first one's words and ticks were gone. Each has a draft of its own ──────────────
		await open('Handbook');
		await expect(work('Investigation')).not.toBeChecked();
		await expect(decision).toHaveValue('');
		await expect(rationale).toHaveValue('');
		await rationale.fill('The handbook is good.');
		await open('Delivery');
		await expect(rationale).toHaveValue(longer + ' Typed while the page waited.');
		await expect(decision).toHaveValue('APPROVAL');
		await expect(risks).toHaveValue('Only one platform was tried.');
		await expect(work('Investigation')).toBeChecked();
		await expect(work('Survey')).not.toBeChecked();

		// ── 6. THE DECISION: it considers what is ticked when it is pressed ───────────────────────────────
		await rationale.fill('It does what was asked.');
		expect(await pressed('recordPersonDecision', 'Record your decision')).toEqual(TAKEN);
		await expect(step.getByText('Decision recorded')).toBeVisible();
		const judged = await introspect(request);
		const workOf = (title: string) => judged.artifacts.find(({ state }) => state.producingPwuId === unitOf(units, title).id)!.id;
		const [approval, ...others] = judged.decisions.filter(({ state }) => state.decisionType === 'APPROVAL' && (state.subjectObjectIds as string[]).includes(stepId));
		expect(others).toEqual([]);
		expect(approval!.state.subjectObjectIds).toEqual(expect.arrayContaining([workOf('Delivery'), workOf('Investigation')]));
		expect(approval!.state.subjectObjectIds).not.toContain(workOf('Survey'));

		// ── 7. A SIGN-OFF THAT DOES NOT CONCLUDE: red first, the page kept Record Assurance and hid the re-run (`REG-F-540`) ───────
		const elsewhere = await sponsor.context().newPage();
		await overview(elsewhere, path);
		expect(await pressed('recordAssurance', 'Record Assurance')).toMatchObject({ type: 'failure' });
		const reviewsOpen = async (row: Locator) => {
			await expect(row.getByTestId('rerun-declared-reviews')).toBeVisible();
			await expect(row.getByRole('button', { name: 'Record Assurance', exact: true })).toHaveCount(0);
		};
		await reviewsOpen(step);
		// red first: a refused Abandon in another window left that window as it was before the sign-off.
		const stale = unitRowById(elsewhere, stepId);
		await expect(stale.getByRole('button', { name: 'Record Assurance', exact: true }), 'arrangement: the other window is older').toBeVisible();
		await stale.getByTestId('abandon-rationale').fill(' ');
		expect(answeredBy(await pressAction(elsewhere, 'abandonPwu', stale.getByRole('button', { name: 'Abandon', exact: true })))).toEqual({
			type: 'failure', error: 'Say why this step is abandoned: your reason is recorded in your Decision.'
		});
		await reviewsOpen(stale);

		// ── 8. THE REVIEW ASKED AGAIN, AND THE STEP SIGNED OFF ────────────────────────────────────
		await registerStipulation(request, pwaId, 'DECLARED_POLICY');
		await step.getByTestId('rerun-declared-rationale').fill('It gave no answer.');
		expect(await pressed('rerunDeclaredReviews', 'Re-run the declared reviews')).toEqual(TAKEN);
		expect(await pressed('markSatisfied', 'Mark Satisfied')).toEqual(TAKEN);
		expect(unitOf(await introspect(request), 'Baseline Acceptance').state).toMatchObject({
			workLifecycleState: 'SATISFIED', assuranceState: 'SATISFIED', executionState: 'SUCCEEDED'
		});
		await sponsor.context().close();
	});
});
