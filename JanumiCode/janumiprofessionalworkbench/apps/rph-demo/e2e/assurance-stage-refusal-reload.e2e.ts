import { expect, type APIRequestContext } from '@playwright/test';
import {
	test,
	resetEngine,
	introspect,
	gotoHydrated,
	registerStipulation,
	type EngineSnapshot,
	type ObjectRow
} from './support/harness';
import {
	actionFields,
	createDraftPwa,
	createUndertakingThroughForm,
	pressAction,
	publishThroughDesigner,
	typePwuTypes,
	unitRowById,
	type ActionEnvelope
} from './support/phase7-pwa';
import { PHASE7_REQUIREMENTS, PHASE7_ROOT, type Phase7PwaDeclaration } from '../../../scripts/phase7/pwa-content';

// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2b — design D106 (1) (`REG-D-231`; `REG-F-540`) — T12: AFTER A PRESS OF THE ASSURANCE STAGE ANSWERED AS
// REFUSED, THE PAGE RELOADS ITS DATA, SO IT OFFERS WHAT THE STORE HOLDS.
//
// D106 answers a press of the stage, or of "Ask the Historian again", as refused where its ask of the Historian was not counted once — after the stage
// has run and its chapter is recorded. At `6fa6e5c2`, both forms use the plain `use:enhance` (`+page.svelte` 446 to 450 and 455 to 459), which reloads the page's data
// after a success alone (`@sveltejs/kit` 2.70.4, `src/runtime/app/forms.js` 99 to 107); a failure gets `applyAction` alone (111 to 117). So after such
// a refusal the page would keep its load from before the press: the stage still offered, though the store no longer offers it, and the re-ask not yet
// offered, though the store now offers it (`REG-F-540`, the page stale after a refused action). D106 gives both forms one callback that, after a
// failure, reloads the page's data itself. This test presses the stage alone; T12b, in the route test, holds both forms to the callback.
//
// ── THE STAGING, NAMED BEFORE THE TEST WAS WRITTEN (the lead's ruling 4) ─────────────────────────────────────────────────────────────────────────
// A unit whose round offers the stage is one UNDER_ASSURANCE, its execution SUCCEEDED and its assurance REJECTED, a governing declared policy's latest
// verdict over it REJECTED, and no chapter record of that round (`assuranceStageOffer`, `assurance-stage.ts` 89 to 108 at `6fa6e5c2`). The suite reaches it so:
//   1. through the page, as the operator, as the five-unit spec does: a PWA of the Requirements phase under the root (`scripts/phase7/pwa-content.ts`),
//      its work products' review stipulated, published; an Undertaking of it; the phase's Begin & Execute, answered with success;
//   2. its Record Assurance, through the page, its declared reviews left unstipulated, so the declared stand-in answers each INCONCLUSIVE: the press is
//      answered as refused, and the unit stays UNDER_ASSURANCE, ASSESSING and SUCCEEDED (`+page.server.ts`, `declaredHop`: an INCONCLUSIVE fold moves
//      nothing). ⚠ The declared stand-in never answers REJECTED (`declared-policy-review.ts`: it judges nothing), so
//   3. the rejection is staged through `/test-api/dispatch`, the bus the page uses (`src/routes/test-api/dispatch/+server.ts`), as the suite stages
//      state: Requirement Coverage's assessment of the unit — at the policy version and the unit version its INCONCLUSIVE verdict was recorded at —
//      requested, begun, one BLOCKING finding, completed REJECTED; then the hop the sign-off makes on a REJECTED fold, the unit's assurance REJECTED,
//      citing that verdict and its finding (`declaredHop`'s REJECTED arm). Its latest verdict is then REJECTED, and its round is that assessment.
//   4. the page loaded afresh: its row offers the stage.
//
// ── THE PRESS, AND ITS ANSWER MADE A REFUSAL ON ITS WAY BACK ───────────────────────────────────────────────────────────────────────────────────────
// `page.route` on the action's URL fetches the server's own answer (`route.fetch`), so the stage runs on the server and records its chapter, and
// answers the browser with a failure in SvelteKit's own wire form: HTTP 200, `{"type":"failure","status":400,"data":…}`, its `data` the `devalue`
// form of `{ error }` that `actionFields` decodes. A plain object as `data` would make the browser's parse throw and show the error page, and the row
// would then be missing for the wrong reason; the alert, which the error page does not render, is checked first.
//
// ── WHAT IS EXPECTED, ON THE PAGE THE PRESS WAS MADE FROM, WHICH THE TEST DOES NOT RELOAD ──────────────────────────────────────────────────────────
// The alert holds the refusal's words (`+page.svelte` 208 at `6fa6e5c2`); the unit's row is present; it offers no `run-assurance-stage`; and, the sign that its
// data was reloaded, it offers `ask-historian-again`: in this lane the stage's Historian is not run (the Historian is a devin session, and the lane's
// selected reviewer is the stand-in: `historian-part.ts` 209 to 212 at `6fa6e5c2`), so the round holds one ask that did not conclude, and the round's rule offers the
// Historian again (`loop-rule.ts`, `wayBackChoice`; `assurance-stage-rows.ts`, `historianAsksCase`). What the store then offers is read first by a fresh page of its own, which is not the page under test (an arrangement).
// ⛔ Red at HEAD: a failure gets no reload (forms.js 99 to 107), so the row keeps the stage's button (`+page.svelte` 446 to 450 at `6fa6e5c2`) and shows no re-ask.

/** The PWA: the Requirements phase under the root, as §3.2 declares each. */
const PWA: Phase7PwaDeclaration = {
	name: 'Stage refusal reload',
	domain: 'software product',
	types: [PHASE7_REQUIREMENTS, { ...PHASE7_ROOT, children: [PHASE7_REQUIREMENTS.name] }]
};
const UNDERTAKING = {
	name: 'wordfreq requirements, rejected',
	objective: 'Build wordfreq, a Node.js command-line tool that prints the N most frequent words.',
	product: 'wordfreq'
};
/** The declared policy whose REJECTED verdict is staged: one of the two the Requirements phase declares. */
const COVERAGE = 'pol_requirement_coverage';
/** The staged verdict, which is the round the stage answers, and its finding. */
const ROUND = 'assess_01ARZ3NDEKTSV4RRFFQ69G5PD1';
const FINDING = 'obs_01ARZ3NDEKTSV4RRFFQ69G5PD2';
/** The refusal the browser is given in place of the server's answer: D106's opening words, then the test's. */
const REFUSAL =
	'The assurance stage ran, and its ask of the Historian was not counted once: this refusal is the test’s, given to the browser in place of the server’s answer';
/** SvelteKit's wire form of `fail(400, { error: REFUSAL })`: HTTP 200, and `data` the `devalue` string of `{ error }`. */
const REFUSED_BODY = JSON.stringify({ type: 'failure', status: 400, data: JSON.stringify([{ error: 1 }, REFUSAL]) });

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const ids = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
/** A unit's three axes as one value — lifecycle, assurance, execution — so a red names all three. */
const axes = (u: ObjectRow | undefined): string[] => [
	str(u?.state.workLifecycleState),
	str(u?.state.assuranceState),
	str(u?.state.executionState)
];

/** The unit titled `title` in this test's Undertaking. */
function unitOf(snap: EngineSnapshot, title: string): ObjectRow | undefined {
	const undertaking = snap.undertakings.find((u) => u.state.name === UNDERTAKING.name);
	return snap.pwus.find((p) => p.state.undertakingId === undertaking?.id && p.state.title === title);
}

/** The round's stage records, each as `<part>: <status>`, as the stage's reader reads them (SOURCE evidence naming a stage). */
function stagePartsOf(snap: EngineSnapshot, roundId: string): string[] {
	return snap.evidence.flatMap((e) => {
		const stage = ((e.state.contentReference ?? {}) as { stage?: { part?: unknown; round?: unknown; status?: unknown } }).stage;
		return e.state.evidenceType === 'SOURCE' && stage !== undefined && stage.round === roundId ? [`${str(stage.part)}: ${str(stage.status)}`] : [];
	});
}

/**
 * Requirement Coverage's REJECTED verdict over `unitId`, at the policy version and the unit version `inconclusive` was recorded at, with one BLOCKING
 * finding; then the unit's assurance REJECTED, citing both, as the sign-off's hop on a REJECTED fold does.
 */
async function stageRejectedVerdict(request: APIRequestContext, unitId: string, inconclusive: ObjectRow): Promise<void> {
	const subject = {
		subjectObjectIds: [unitId],
		subjectSemanticVersions: inconclusive.state.subjectSemanticVersions as Record<string, unknown>
	};
	const policyVersion = inconclusive.state.policyVersion;
	const finding = {
		findingCode: 'RC-01',
		severity: 'BLOCKING',
		statement: 'A mandatory outcome is not represented by any requirement (staged by the test).'
	};
	const res = await request.post('/test-api/dispatch', {
		data: {
			steps: [
				[
					'RequestAssuranceAssessment',
					'ASSURANCE_ASSESSMENT',
					ROUND,
					{ assessmentId: ROUND, assurancePolicyId: COVERAGE, policyVersion, ...subject, claimIds: [] }
				],
				['BeginAssuranceAssessment', 'ASSURANCE_ASSESSMENT', ROUND, {}],
				['RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', FINDING, { assessmentId: ROUND, observationType: 'FINDING', ...finding }],
				[
					'CompleteAssuranceAssessment',
					'ASSURANCE_ASSESSMENT',
					ROUND,
					{
						validatorResult: {
							validatorId: `e2e.staged-${COVERAGE}`,
							validatorVersion: '1',
							policyId: COVERAGE,
							policyVersion,
							assessmentId: ROUND,
							...subject,
							claimResults: [],
							evidenceConsideredIds: [],
							evidenceRejected: [],
							observations: [{ ...finding, subjectObjectIds: [unitId] }],
							dispositionRecommendation: 'REJECTED',
							recommendedControlActions: [],
							residualUncertainty: [],
							limitations: [],
							executionProvenance: {}
						}
					}
				],
				[
					'ChangePwuState',
					'PROFESSIONAL_WORK_UNIT',
					unitId,
					{
						previousState: 'UNDER_ASSURANCE',
						newState: 'UNDER_ASSURANCE',
						executionState: 'SUCCEEDED',
						assuranceState: 'REJECTED',
						shapeIntegrityState: 'PRESERVED',
						reasonCode: 'CONTROLLER',
						supportingObjectIds: [ROUND, FINDING]
					}
				]
			]
		}
	});
	const outcome = (await res.json()) as { ok: boolean };
	expect(outcome.ok, `arrangement: the staging was refused: ${JSON.stringify(outcome)}`).toBe(true);
}

// As the five-unit spec: a trace of actions, network and console on failure, with no DOM snapshots, so a failed test's teardown fits its slot.
test.use({ trace: { mode: 'retain-on-failure', snapshots: false, screenshots: false } });

/** The warm-up's own bound, the five-unit spec's: the cold compile of the pages the test drives. */
const WARM_UP_MS = 180_000;

test.describe('L17c-2b (D106 (1); `REG-F-540`) — the stage’s form reloads the page’s data after a refusal', () => {
	test.beforeAll(async ({ browser, request }) => {
		test.setTimeout(WARM_UP_MS);
		// As the five-unit spec: each page the test drives loaded once before it, over the reference seed, so the test pays no cold compile.
		await resetEngine(request, 'reference');
		const seeded = await introspect(request);
		const page = await browser.newPage();
		for (const path of ['/', `/pwa/${seeded.pwas[0]!.id}`, '/undertakings', `/undertakings/${seeded.undertakings[0]!.id}`])
			await gotoHydrated(page, path);
		await page.close();
	});

	test.beforeEach(async ({ request }) => {
		await resetEngine(request, 'empty');
	});

	test('⛔ RED FIRST — L17c-2b (D106 (1); `REG-F-540`): after a press of the stage answered as refused, the page offers what the store holds with no reload by the test — the stage no longer offered — and shows the refusal', async ({
		page,
		request
	}) => {
		test.setTimeout(60_000);

		// ── 1. THE UNIT, RUN THROUGH THE PAGE: its work products' review stipulated, its declared reviews not ────────────────────────────────────────
		const pwaId = await createDraftPwa(page, request, PWA);
		await registerStipulation(request, pwaId, 'WORK_PRODUCT');
		await typePwuTypes(page, request, PWA.types);
		await publishThroughDesigner(page, request, pwaId);
		await createUndertakingThroughForm(page, UNDERTAKING);
		const unitId = unitOf(await introspect(request), PHASE7_REQUIREMENTS.name)?.id ?? '';
		expect(unitId, 'arrangement: the Undertaking holds no Requirements unit').not.toBe('');
		const row = unitRowById(page, unitId);
		const ran = await pressAction(page, 'beginExecute', row.getByRole('button', { name: 'Begin & Execute', exact: true }));
		expect(ran.type, `arrangement: Begin & Execute was refused: ${str(actionFields(ran).error)}`).toBe('success');
		const recordAssurance = row.getByRole('button', { name: 'Record Assurance', exact: true });
		await expect(recordAssurance, 'arrangement: the unit is not offered its sign-off').toBeVisible();

		// ── 2. ITS SIGN-OFF, THROUGH THE PAGE: each declared review INCONCLUSIVE, the unit left under assessment ───────────────────────────────────
		const signed = await pressAction(page, 'recordAssurance', recordAssurance);
		expect(signed.type, 'arrangement: the sign-off was answered with success').toBe('failure');
		expect(str(actionFields(signed).error), 'arrangement: the sign-off was refused for another reason').toContain(
			"Assurance recorded, and the declared review did not conclude in this PWU's favour"
		);
		const assessed = await introspect(request);
		expect(axes(unitOf(assessed, PHASE7_REQUIREMENTS.name)), 'arrangement: the unit is not under assessment').toEqual([
			'UNDER_ASSURANCE',
			'ASSESSING',
			'SUCCEEDED'
		]);
		const inconclusive = assessed.assessments.filter(
			(a) => a.state.assurancePolicyId === COVERAGE && ids(a.state.subjectObjectIds).includes(unitId)
		);
		expect(
			inconclusive.map((a) => str(a.state.assessmentState)),
			'arrangement: Requirement Coverage’s one verdict over the unit is not INCONCLUSIVE'
		).toEqual(['INCONCLUSIVE']);

		// ── 3. THE REJECTION, STAGED THROUGH THE BUS: its latest verdict REJECTED, and its assurance REJECTED ─────────────────────────────────────
		await stageRejectedVerdict(request, unitId, inconclusive[0]!);
		const rejected = await introspect(request);
		expect(axes(unitOf(rejected, PHASE7_REQUIREMENTS.name)), 'arrangement: the unit is not rejected at its sign-off').toEqual([
			'UNDER_ASSURANCE',
			'REJECTED',
			'SUCCEEDED'
		]);
		expect(
			str(rejected.assessments.find((a) => a.id === ROUND)?.state.assessmentState),
			'arrangement: the staged verdict is not REJECTED'
		).toBe('REJECTED');

		// ── 4. THE PAGE LOADED AFRESH: the stage offered, the re-ask not ─────────────────────────────────────────────────────────────────────────
		const path = new URL(page.url()).pathname;
		await gotoHydrated(page, path);
		await page.getByRole('button', { name: 'overview', exact: true }).click();
		const stageButton = row.getByTestId('run-assurance-stage');
		await expect(stageButton, 'arrangement: the page does not offer the stage on the rejected unit').toBeVisible();
		await expect(row.getByTestId('ask-historian-again'), 'arrangement: the page offers the re-ask before the stage has run').toHaveCount(0);

		// ── 5. THE PRESS: the stage runs on the server, and the browser is answered with a refusal ────────────────────────────────────────────────
		const stageUrl = new URL('?/runAssuranceStage', page.url()).href;
		const served: { envelope?: ActionEnvelope; thrown?: string } = {};
		await page.route(
			(url) => url.href === stageUrl,
			async (route) => {
				try {
					served.envelope = (await (await route.fetch()).json()) as ActionEnvelope;
				} catch (e) {
					served.thrown = String(e);
				}
				await route.fulfill({ status: 200, contentType: 'application/json', body: REFUSED_BODY });
			}
		);
		const answered = await pressAction(page, 'runAssuranceStage', stageButton);
		expect([answered.type, actionFields(answered).error], 'arrangement: the browser was not given the refusal').toEqual(['failure', REFUSAL]);
		expect(served.thrown, 'arrangement: the server’s own answer could not be read').toBeUndefined();
		expect(
			[served.envelope?.type, served.envelope === undefined ? undefined : actionFields(served.envelope).advanced],
			'arrangement: the stage did not run on the server'
		).toEqual(['success', 'assurance-stage']);
		const parts = stagePartsOf(await introspect(request), ROUND);
		expect(
			parts.some((p) => p.startsWith('narrative-chapter: ')),
			`arrangement: the round holds no chapter record, so the store still offers the stage (its records: ${parts.join('; ') || 'none'})`
		).toBe(true);
		// What the store now offers, read by a fresh page of its own — not the page under test, which is never reloaded.
		const fresh = await page.context().newPage();
		await gotoHydrated(fresh, path);
		await fresh.getByRole('button', { name: 'overview', exact: true }).click();
		await expect(unitRowById(fresh, unitId).getByTestId('ask-historian-again'), 'arrangement: a fresh load does not offer the re-ask').toBeVisible();
		await expect(unitRowById(fresh, unitId).getByTestId('run-assurance-stage'), 'arrangement: a fresh load still offers the stage').toHaveCount(0);
		await fresh.close();

		// ── 6. THE PAGE THE PRESS WAS MADE FROM: the refusal shown, and what the store holds offered ───────────────────────────────────────────────
		await expect(page.getByRole('alert').filter({ hasText: REFUSAL }), 'the page does not show the refusal').toBeVisible();
		await expect(row, 'the unit’s row is not on the page').toBeVisible();
		// ⛔ Red at HEAD: the plain `use:enhance` reloads nothing after a failure (forms.js 99 to 107), so the row keeps the stage's button.
		await expect(
			row.getByTestId('run-assurance-stage'),
			'the page still offers the stage the store no longer offers: its data was not reloaded after the refusal'
		).toHaveCount(0);
		await expect(
			row.getByTestId('ask-historian-again'),
			'the page does not offer the re-ask the store now offers: its data was not reloaded after the refusal'
		).toBeVisible();
	});
});
