// ⭐ `JAN-EXEC` Phase 7 `P7-2` — THE RUN'S LANE, HELD WHERE THE GATE CAN SEE IT (DESIGN-the-live-end-to-end-run.md §6 P7-2,
// D1, D3, D4, D5, D8, D11).
//
// `apps/rph-demo/e2e-live-exec/phase7.live.ts` is paid and never runs in the gate: the gate type-checks and lints it,
// and nothing else would see a change to what it does. So this file holds it from SOURCE, read from the AST, never a
// substring grep (`verif/live-exec-lane-config.test.ts`'s way): Playwright's own `test`, its own timeout, dry unless
// paid, every act the operator's own, nothing taken that resets or stipulates, no reviewer model variable named, and
// nothing done when the module loads. And it DRIVES the operator (`e2e-live-exec/phase7-operator.ts`) — the boot and
// devin's readiness through an injected runner, the presses on a page made here, the store's reading of a unit, the
// limit, the POST log — and ⭑ THE RUN ITSELF (`runTheLane`), on hands made here: its order, where it ends, and what it
// writes down. ⭑ Round 2's fix pass moved the run's order out of the spec, where its verification found a dry run that
// never pressed the root, a phase past its allowance that started the next beside it, and the boot's readiness check
// dropped, each passing every test here.
// ⛔ NO PROGRAM BUT NODE ITSELF IS RUN HERE: the readiness check's runner is injected, and the real runner is driven on
// `process.execPath`. No browser, no server and no model.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
	ExecutionPlanSchema,
	ExecutionStepSchema,
	ModelExchangeSchema,
	ProfessionalWorkUnitSchema
} from '@janumipwb/rph-contracts';
import { errors, type Locator, type Page } from '@playwright/test';
import ts from 'typescript';
import { afterAll, describe, expect, it } from 'vitest';
import type { EngineSnapshot } from '../apps/rph-demo/e2e/support/harness.js';
// ⭐ L17b4 (design D93 widened to the boot; the lead's §15.5 (a)) — the one definition a failed readiness call is read by, its kind and names.
import { devinFailureKindAndNames } from '../apps/rph-demo/src/lib/server/tools/devin-reviewer.js';
import {
	AUTHORING_REVIEW_ALLOWANCE_VARIABLE,
	LANE_BUDGET,
	LIVE_RUN_DIR_VARIABLE,
	PHASE7_NEGATIVE_CONTROL_RESERVE,
	PHASE7_PAID_LIMIT,
	PHASE7_PAID_VARIABLE,
	PHASE7_PRIOR_CALLS_VARIABLE,
	PHASE7_RECORD_ASSURANCE_MS,
	// ⭐⭐ L17c-1 (row 38; the lead's ruling N9 (b)) — the cap the lane arms no wait above, to which the boot holds the Historian's time bound.
	PHASE7_TIMEOUT_CEILING_MS,
	PHASE7_UNIT_ALLOWANCE_MS,
	PHASE7_UNIT_REVIEWER_CALLS,
	// ⭐ L17b2 (ruling 15; the lead's §16) — the run plan's workhorse, by this PWA's type.
	PHASE7_WORKHORSE_TYPE,
	// ⭐ L17b2 (§18) — the loop's press bounds, computed from the Historian's own setting the boot recorded.
	phase7AssuranceStageMs,
	phase7HistorianAgainMs,
	REVIEWER_MODEL_VARIABLE
} from '../apps/rph-demo/e2e-live-exec/lane-config.js';
import {
	DEVIN_PROGRAM,
	INHERITED_PREFIXES,
	OVERLAY_KEYS,
	PHASE7_SIGN_OFF_MS,
	PHASE7_UI_MS,
	PHASE7_UNDERTAKING,
	READINESS_CALL_MS,
	actionOfUrl,
	beginExecute,
	bootOf,
	COUNTED_AHEAD,
	DECLARED_RERUN_RATIONALE,
	REJECTED_RERUN_ACT,
	REJECTED_RERUN_RATIONALE,
	declaredRerunOffered,
	DRY_PRESS_NOT_REACHED,
	execFileRunner,
	inheritedVariables,
	lanePaths,
	laneVerdict,
	limitCheck,
	logPosts,
	markSatisfied,
	modelListed,
	openLane,
	outcomeOf,
	overlayOf,
	pressFormAction,
	priorReviewerCalls,
	readinessRefusals,
	recordAssurance,
	recordAssuranceOffered,
	recordedReviewerCalls,
	refusalOf,
	refusedReviewsOf,
	rerunDeclared,
	rejectedRerunOffered,
	rerunRejectedWork,
	// ⭐ L17b2 (D82; the lead's §15.3 (1), §16) — the loop's acts on the page: the stage and the Historian's re-ask.
	historianAgainOffered,
	rerunHistorian,
	runAssuranceStage,
	stageOffered,
	// ⭐ L17b2 (§18) — and the sponsor's case and D72's send-back on the page: 2c's page functions, their tests written first, in 2b.
	sendBackOffered,
	sendWorkBack,
	sponsorDecides,
	wayBackKindOf,
	SEND_BACK_RATIONALE,
	reviewerReadiness,
	reviewerUnderTest,
	runTheLane,
	signOffWorstCase,
	stoppedAfter,
	typesAsTyped,
	unitStateOf,
	unpressed,
	upstreamNotAssured,
	withheldUnitsOf,
	writeOnce,
	type ActionOutcome,
	type ArchiveCall,
	type Boot,
	type EnvelopeType,
	type LaneHands,
	RULE_RATIONALE,
	recover,
	recoveryOffers,
	type RecoveryAct,
	type RecoveryOffers,
	type ProgramRunner,
	type RunRecord,
	type RunUnit,
	type SignOffAct,
	type StartOffer,
	type UnitState
} from '../apps/rph-demo/e2e-live-exec/phase7-operator.js';
import { PHASE7_PWA, PRODUCT_BRIEF, promptMarkers } from '../scripts/phase7/pwa-content.js';
// ⭐ L17b2 (§18; the lead's ruling 14 and §7) — the page's own words for the sponsor's case, so the page test reads what the page shows.
import { isNoActionCase, sendBackCandidatesOf, sponsorDecidesStatement, wayBackChoice, type NoActionCase } from '../apps/rph-demo/src/lib/server/execution/loop-rule.js';
import { STAGE_PART, historianAsksOfRows, stageRecordsOf, type StageEventRow } from '../apps/rph-demo/src/lib/server/assurance/assurance-stage-rows.js';
import { HISTORIAN_VALIDATOR_ID } from '@janumipwb/rph-application';
import { FINAL_ARCHIVE, PHASE7_ARCHIVE_UNITS } from '../scripts/phase7/run-archive.js';
import { scanText } from '../scripts/phase7/archive-scan.js';
import { buildRunReport, renderMarkdown, withheldOf } from '../scripts/phase7/run-report-core.js';
import { readinessUnitOf, replacementCandidates, startReadiness } from '@janumipwb/rph-projections';

const APP = fileURLToPath(new URL('../apps/rph-demo/', import.meta.url));
const SPEC = 'e2e-live-exec/phase7.live.ts';
const OPERATOR = 'e2e-live-exec/phase7-operator.ts';
const CONFIG = 'playwright.live-exec.config.ts';
const MODEL_VARIABLES = ['JPWB_JUDGE_MODEL', 'JPWB_ASSURANCE_MODEL'] as const;

const ROOT = mkdtempSync(join(tmpdir(), 'jpwb-p7-live-spec-'));
afterAll(() => rmSync(ROOT, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));

let seq = 0;
/** A fresh folder of this file's own. */
const folder = (label: string): string => {
	const dir = join(ROOT, `${label}-${++seq}`);
	mkdirSync(dir, { recursive: true });
	return dir;
};

// ── THE SOURCE, READ FROM THE AST ────────────────────────────────────────────────────────────────────────────────────

const parsed = (rel: string) =>
	ts.createSourceFile(rel, readFileSync(`${APP}${rel}`, 'utf8'), ts.ScriptTarget.Latest, true);
const flat = (sf: ts.SourceFile, n: ts.Node) => n.getText(sf).replace(/\s+/g, ' ');

/** Every node of `sf` that `pick` keeps. */
function nodes<T extends ts.Node>(sf: ts.SourceFile, pick: (n: ts.Node) => n is T): T[] {
	const out: T[] = [];
	const visit = (n: ts.Node): void => {
		if (pick(n)) out.push(n);
		ts.forEachChild(n, visit);
	};
	visit(sf);
	return out;
}

/** The names `sf` imports from `specifier`, and whether the import is type-only. */
function importsFrom(
	sf: ts.SourceFile,
	specifier: string
): { names: string[]; typeOnly: boolean }[] {
	return sf.statements.flatMap((st) =>
		ts.isImportDeclaration(st) &&
		ts.isStringLiteral(st.moduleSpecifier) &&
		st.moduleSpecifier.text === specifier &&
		st.importClause?.namedBindings &&
		ts.isNamedImports(st.importClause.namedBindings)
			? [
					{
						names: st.importClause.namedBindings.elements.map(
							(e) => (e.propertyName ?? e.name).text
						),
						typeOnly: st.importClause.isTypeOnly
					}
				]
			: []
	);
}

/** Every module `sf` imports from. */
const specifiersOf = (sf: ts.SourceFile): string[] =>
	sf.statements.flatMap((st) =>
		ts.isImportDeclaration(st) && ts.isStringLiteral(st.moduleSpecifier)
			? [st.moduleSpecifier.text]
			: []
	);

/** The arguments of every call to the bare function `name`, each as source text, whitespace collapsed. */
const callsTo = (sf: ts.SourceFile, name: string): string[][] =>
	nodes(sf, ts.isCallExpression)
		.filter((c) => ts.isIdentifier(c.expression) && c.expression.text === name)
		.map((c) => c.arguments.map((a) => flat(sf, a)));

/** The arguments of every call `object.method(…)`, whitespace collapsed. */
const methodCalls = (sf: ts.SourceFile, object: string, method: string): string[][] =>
	nodes(sf, ts.isCallExpression)
		.filter(
			(c) =>
				ts.isPropertyAccessExpression(c.expression) &&
				c.expression.name.text === method &&
				flat(sf, c.expression.expression) === object
		)
		.map((c) => c.arguments.map((a) => flat(sf, a)));

/** Every call of a method `method`, on whatever. */
const anyMethodCalls = (sf: ts.SourceFile, method: string): ts.CallExpression[] =>
	nodes(sf, ts.isCallExpression).filter(
		(c) => ts.isPropertyAccessExpression(c.expression) && c.expression.name.text === method
	);

/** The initializer of every variable `name` declared in `sf`, whitespace collapsed. */
const initializersOf = (sf: ts.SourceFile, name: string): string[] =>
	nodes(sf, ts.isVariableDeclaration)
		.filter((d) => ts.isIdentifier(d.name) && d.name.text === name && d.initializer !== undefined)
		.map((d) => flat(sf, d.initializer!));

/** The value of every property `name` of every object literal in `sf`, whitespace collapsed. */
const propertiesNamed = (sf: ts.SourceFile, name: string): string[] =>
	nodes(sf, ts.isPropertyAssignment)
		.filter((p) => p.name.getText(sf) === name)
		.map((p) => flat(sf, p.initializer));

/** The function a node sits in, by its name — a declaration's, or the variable a function expression is bound to. */
function enclosingFunction(n: ts.Node): string | undefined {
	for (let at: ts.Node | undefined = n.parent; at !== undefined; at = at.parent) {
		if (ts.isFunctionDeclaration(at) && at.name) return at.name.text;
		if (
			(ts.isArrowFunction(at) || ts.isFunctionExpression(at)) &&
			ts.isVariableDeclaration(at.parent)
		)
			return at.parent.name.getText();
	}
	return undefined;
}

/** Every place `sf` NAMES a reviewer model variable itself: a string, a template, or `process.env` read by name. */
function modelVariablesNamed(sf: ts.SourceFile): string[] {
	const out: string[] = [];
	const at = (n: ts.Node, what: string) =>
		out.push(`${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}: ${what}`);
	const visit = (n: ts.Node): void => {
		if (
			ts.isStringLiteralLike(n) ||
			ts.isTemplateHead(n) ||
			ts.isTemplateMiddle(n) ||
			ts.isTemplateTail(n)
		)
			for (const v of MODEL_VARIABLES) if (n.text.includes(v)) at(n, `the text names ${v}`);
		if (
			ts.isPropertyAccessExpression(n) &&
			(MODEL_VARIABLES as readonly string[]).includes(n.name.text)
		)
			at(n, `reads ${n.getText(sf)}`);
		ts.forEachChild(n, visit);
	};
	visit(sf);
	return out;
}

describe('⛔ the spec, from source: Playwright’s own `test`, its own timeout, dry unless paid, every act the operator’s', () => {
	const sf = parsed(SPEC);

	it('takes `test` from @playwright/test, and from the harness only `gotoHydrated` — whose `test` posts a lane control that 404s outside test mode', () => {
		expect(importsFrom(sf, '@playwright/test').flatMap((i) => i.names)).toContain('test');
		expect(importsFrom(sf, '../e2e/support/harness').flatMap((i) => i.names)).toEqual([
			'gotoHydrated'
		]);
	});

	it('⛔ never resets the engine — a durable store refuses it — and stipulates nothing', () => {
		for (const file of [SPEC, OPERATOR]) {
			const source = parsed(file);
			const imported = specifiersOf(source).flatMap((s) =>
				importsFrom(source, s).flatMap((i) => i.names)
			);
			for (const name of ['resetEngine', 'registerStipulation']) {
				expect(callsTo(source, name), `${file} calls ${name}`).toEqual([]);
				expect(imported, `${file} imports ${name}`).not.toContain(name);
			}
		}
	});

	it('⭐ sets its OWN timeout, once: the setup and four phases’ allowance (D4) — the config’s stays the one-unit lane’s', () => {
		expect(methodCalls(sf, 'test', 'setTimeout')).toEqual([['PHASE7_TEST_TIMEOUT_MS']]);
	});

	it('⛔ D1 — paid only when JPWB_PHASE7_PAID is exactly 1; anything else is dry', () => {
		expect(initializersOf(sf, 'paid')).toEqual(["process.env[PHASE7_PAID_VARIABLE] === '1'"]);
	});

	it('⭐ the run is the operator’s `runTheLane`, booted by `bootOf` on this process’s environment and the run folder’s store, and held to `laneVerdict`', () => {
		expect(callsTo(sf, 'runTheLane')).toHaveLength(1);
		expect(callsTo(sf, 'bootOf')).toEqual([
			['{ paid, env: process.env, serverEnv: test.info().config.webServer?.env, store }']
		]);
		expect(initializersOf(sf, 'store')).toEqual(['join(runFolder, STORE_FILE)']);
		expect(callsTo(sf, 'laneVerdict')).toEqual([['record']]);
		const held = anyMethodCalls(sf, 'toEqual').filter((c) => {
			const asserted = (c.expression as ts.PropertyAccessExpression).expression;
			return (
				ts.isCallExpression(asserted) &&
				flat(sf, asserted.expression) === 'expect' &&
				flat(sf, asserted.arguments[0]!) === 'laneVerdict(record)'
			);
		});
		expect(held.map((c) => c.arguments.map((a) => flat(sf, a)))).toEqual([['[]']]);
	});

	it('⛔ D4, D5 — every act on a unit is the operator’s, on that unit’s own row; the spec waits on no response itself', () => {
		// ⭐ `REG-D-112` (E3's review, finding 5) — the unit's own row BY ITS ID: a title may repeat in half B.
		for (const act of ['beginExecute', 'markSatisfied'])
			expect(callsTo(sf, act), act).toEqual([
				['page', 'unitRowById(page, unit.unitId!)', 'actionFields']
			]);
		// ⭐ R3-B F2 (the lead's delegated decision of 2026-10-16, registered as REG-D-114 (15)) — and Record Assurance waited for
		// up to the bound the lane hands the spec, never one the spec chooses.
		expect(callsTo(sf, 'recordAssurance'), 'recordAssurance').toEqual([
			['page', 'unitRowById(page, unit.unitId!)', 'actionFields', 'timeoutMs']
		]);
		// ⭐ P7-6R R-1f — and the run plan's rule's acts too: the row's offers read, and each act pressed, on the unit's own row.
		expect(callsTo(sf, 'recoveryOffers'), 'recoveryOffers').toEqual([
			['unitRowById(page, unit.unitId!)']
		]);
		expect(callsTo(sf, 'recover'), 'recover').toEqual([
			['page', 'unitRowById(page, unit.unitId!)', 'act', 'actionFields']
		]);
		// ⭐ `E12F` F1, F3 — the dry rehearsal's read, and the rule's declared re-run: each on the unit's own row ⭐ — by its id,
		// as every act's (`REG-D-112`, E3's review finding 5; the merge of E12 and E3).
		expect(callsTo(sf, 'recordAssuranceOffered'), 'recordAssuranceOffered').toEqual([
			['unitRowById(page, unit.unitId!)']
		]);
		expect(callsTo(sf, 'declaredRerunOffered'), 'declaredRerunOffered').toEqual([
			['unitRowById(page, unit.unitId!)']
		]);
		expect(callsTo(sf, 'rerunDeclared'), 'rerunDeclared').toEqual([
			['page', 'unitRowById(page, unit.unitId!)', 'actionFields', 'timeoutMs']
		]);
		// ⭐⭐ Package L16 — D71 (`REG-D-163` (2)) — and the rule's re-run of the work a unit's declared reviews rejected: its offer read, and the
		// act pressed, on the unit's own row, by its id.
		expect(callsTo(sf, 'rejectedRerunOffered'), 'rejectedRerunOffered').toEqual([['unitRowById(page, unit.unitId!)']]);
		expect(callsTo(sf, 'rerunRejectedWork'), 'rerunRejectedWork').toEqual([
			['page', 'unitRowById(page, unit.unitId!)', 'actionFields', 'rationale']
		]);
		expect(anyMethodCalls(sf, 'waitForResponse')).toEqual([]);
		expect(callsTo(sf, 'pressAction')).toEqual([]);
		expect(callsTo(sf, 'pressFormAction')).toEqual([]);
		// ⭐⭐ L17b2 (D82; the lead's §15.3 (1), §16) — and the loop's acts: each offer read, and each act pressed, on the unit's own row, by its id — the
		// stage and the Historian's re-ask waited for the bound the lane hands them, as Record Assurance is; the send-back given the lane's target. Last, so
		// every check above is observed whatever this one finds.
		expect(
			['stageOffered', 'runAssuranceStage', 'historianAgainOffered', 'rerunHistorian', 'sponsorDecides', 'sendBackOffered', 'sendWorkBack'].map((act) => [
				act,
				callsTo(sf, act)
			]),
			'the loop’s acts are not wired on the unit’s own row, by its id'
		).toEqual([
			['stageOffered', [['unitRowById(page, unit.unitId!)']]],
			['runAssuranceStage', [['page', 'unitRowById(page, unit.unitId!)', 'actionFields', 'timeoutMs']]],
			['historianAgainOffered', [['unitRowById(page, unit.unitId!)']]],
			['rerunHistorian', [['page', 'unitRowById(page, unit.unitId!)', 'actionFields', 'timeoutMs']]],
			['sponsorDecides', [['unitRowById(page, unit.unitId!)']]],
			['sendBackOffered', [['unitRowById(page, unit.unitId!)']]],
			['sendWorkBack', [['page', 'unitRowById(page, unit.unitId!)', 'targetId', 'actionFields', 'rationale']]]
		]);
	});

	it('reads the typed way-back choice from the current unit row in the live lane hands', () => {
		const launch = nodes(sf, ts.isCallExpression).filter((call) => ts.isIdentifier(call.expression) && call.expression.text === 'runTheLane');
		const input = launch[0]?.arguments[0];
		const hands = input && ts.isObjectLiteralExpression(input)
			? input.properties.find((property) => ts.isPropertyAssignment(property) && property.name.getText(sf) === 'hands')
			: undefined;
		const binding = hands && ts.isPropertyAssignment(hands) && ts.isObjectLiteralExpression(hands.initializer)
			? hands.initializer.properties.flatMap((property) =>
				ts.isPropertyAssignment(property) && property.name.getText(sf) === 'wayBackKind'
					? [flat(sf, property.initializer)]
					: []
			)
			: [];
		expect(binding, 'the live lane hands must read the typed choice on this unit ID').toEqual([
			'(unit) => wayBackKindOf(unitRowById(page, unit.unitId!))'
		]);
	});

	it('carries the ruled way-back kind from the load result onto the matching Undertaking row', () => {
		const route = 'src/routes/undertakings/[id]/+page';
		const server = parsed(route + '.server.ts');
		const assignments = nodes(server, ts.isIfStatement).filter(
			(statement) => enclosingFunction(statement) === 'load' && flat(server, statement.thenStatement).startsWith('wayBackKindByPwu[')
		);
		expect(
			assignments.map((statement) => [flat(server, statement.expression), flat(server, statement.thenStatement)]),
			'the page must expose the ruled no-action choice for this unit'
		).toEqual([['loop !== undefined && isNoActionCase(loop.choice)', 'wayBackKindByPwu[p.id] = loop.choice.kind;']]);
		const inPage = nodes(server, ts.isShorthandPropertyAssignment).some((property) => {
			const memberOwner = property.parent.parent;
			return property.name.text === 'wayBackKindByPwu' && enclosingFunction(property) === 'load' &&
				ts.isVariableDeclaration(memberOwner) && memberOwner.name.getText(server) === 'page';
		});
		const returned = nodes(server, ts.isReturnStatement)
			.filter((statement) => enclosingFunction(statement) === 'load' && statement.expression !== undefined)
			.map((statement) => flat(server, statement.expression!));
		expect(inPage, 'the typed choices must be part of the page loaded for both sessions').toBe(true);
		expect(returned).toContain('page');
		expect(returned.some((expression) => expression.includes('...page') && expression.includes('sponsorEscalationByPwu'))).toBe(true);
		expect(readFileSync(APP + route + '.svelte', 'utf8'), 'the typed kind must be rendered on the matching PWU row').toMatch(
			/<tr\s+data-pwu-id=\{p\.id\}\s+data-way-back-kind=\{data\.wayBackKindByPwu\[p\.id\]\}\s*>/
		);
	});

	it('⭐ the page is loaded afresh on the Undertaking the setup created, and its overview shown', () => {
		expect(callsTo(sf, 'gotoHydrated')).toEqual([['page', 'undertakingPath']]);
		expect(propertiesNamed(sf, 'showOverview')).toEqual([
			"async () => { await gotoHydrated(page, undertakingPath); await page.getByRole('button', { name: 'overview', exact: true }).click({ timeout: PHASE7_UI_MS }); }"
		]);
	});

	it('⛔ neither the spec nor the operator names a reviewer model variable — the mapping has one home', () => {
		expect(modelVariablesNamed(sf), SPEC).toEqual([]);
		expect(modelVariablesNamed(parsed(OPERATOR)), OPERATOR).toEqual([]);
	});

	it('⛔ the module does nothing when it loads — Playwright loads it twice, in the runner and in the worker', () => {
		const kinds = sf.statements.map((st) =>
			ts.isImportDeclaration(st)
				? 'import'
				: ts.isExpressionStatement(st) &&
					  ts.isCallExpression(st.expression) &&
					  flat(sf, st.expression.expression) === 'test.describe'
					? 'test.describe'
					: flat(sf, st)
		);
		expect([...new Set(kinds)]).toEqual(['import', 'test.describe']);
		expect(kinds.filter((k) => k === 'test.describe')).toHaveLength(1);
	});

	it('⭐ every read of the store goes through a fresh request context: the test takes no pooled `request` (REG-F-501)', () => {
		const body = nodes(sf, ts.isArrowFunction).find(
			(f) => ts.isCallExpression(f.parent) && flat(sf, f.parent.expression) === 'test'
		);
		const bound = body?.parameters[0]?.name;
		expect(
			bound !== undefined && ts.isObjectBindingPattern(bound)
				? bound.elements.map((e) => e.name.getText(sf))
				: undefined
		).toEqual(['page', 'baseURL']);
	});
});

describe('⛔ D4 — the operator bounds every Begin & Execute by one phase’s allowance, and every press by a bound', () => {
	const op = parsed(OPERATOR);

	it('each press waits on its own response with the bound it was given', () => {
		const waits = anyMethodCalls(op, 'waitForResponse');
		expect(waits.map((w) => enclosingFunction(w))).toEqual(['pressFormAction']);
		expect(
			waits.map((w) => (w.arguments[1] === undefined ? 'no bound' : flat(op, w.arguments[1])))
		).toEqual(['{ timeout: timeoutMs }']);
	});

	it('Begin & Execute is pressed with PHASE7_UNIT_ALLOWANCE_MS; the sign-off acts with their own bound', () => {
		const presses = nodes(op, ts.isCallExpression).filter(
			(c) => ts.isIdentifier(c.expression) && c.expression.text === 'pressFormAction'
		);
		expect(
			presses.map((c) => [
				enclosingFunction(c),
				flat(op, c.arguments[1]!),
				flat(op, c.arguments[3]!)
			])
		).toEqual([
			['beginExecute', "'beginExecute'", 'PHASE7_UNIT_ALLOWANCE_MS'],
			// ⭐⭐ `JAN-EXEC` Phase 7 completion E2 (design B8) — ~~'PHASE7_SIGN_OFF_MS'~~: Record Assurance runs the unit's
			// declared reviews now, so it is waited for up to its act and those reviews (~~`PHASE7_RECORD_ASSURANCE_MS`~~ ⭐ the
			// bound the lane gives it, `timeoutMs`, for the unit's declared policies — R3-B F2; the lead's delegated decision of
			// 2026-10-16, registered as REG-D-114 (15)).
			['recordAssurance', "'recordAssurance'", 'timeoutMs'],
			// ⭐ `E12F` F3 — the rule's re-run of the declared reviews that did not conclude: bounded as Record Assurance is, its
			// act and a review of each declared policy.
			['rerunDeclared', "'rerunDeclaredReviews'", 'timeoutMs'],
			// ⭐⭐ Package L16 — D71 (`REG-D-163` (2)) — the rule's re-run of the work a unit's declared reviews rejected: bounded as the rule's
			// re-run of a stopped unit's work is, one phase's allowance (it runs the unit's work again).
			['rerunRejectedWork', "'rerunRejectedWork'", 'PHASE7_UNIT_ALLOWANCE_MS'],
			// ⭐⭐ L17b2 (D82; the lead's §15.3 (6), §16) — the loop's acts, beside D71's: the stage and the Historian's re-ask waited for the bound the lane
			// hands them, computed from the boot's settings (the Historian's own, `JPWB_HISTORIAN_CALL_MS`, unset until D84); the send-back, which calls no
			// model, bounded as a sign-off act is.
			['runAssuranceStage', "'runAssuranceStage'", 'timeoutMs'],
			['rerunHistorian', "'rerunHistorian'", 'timeoutMs'],
			['sendWorkBack', "'sendWorkBack'", 'PHASE7_SIGN_OFF_MS'],
			['markSatisfied', "'markSatisfied'", 'PHASE7_SIGN_OFF_MS'],
			// ⭐ P7-6R R-1f — the rule's acts: an abandonment, bounded as a sign-off act; a re-run, as a phase (a re-run of the
			// work runs the phase again).
			['recover', 'act', 'PHASE7_SIGN_OFF_MS'],
			['recover', 'act', 'PHASE7_UNIT_ALLOWANCE_MS'],
			// ⭐ E3 (C1) — half B's designer acts: "Accept exact candidate", then Submit for Review, Validate and Publish, each
			// bounded as a sign-off act is — none calls a model (`acceptCandidate`, `designerAct`).
			['acceptCandidate', "'acceptAgentCandidate'", 'PHASE7_SIGN_OFF_MS'],
			['designerAct', 'act', 'PHASE7_SIGN_OFF_MS']
		]);
	});

	// ⭐⭐ P7-6 B3 (the fix round) — EVERY FILL AND EVERY CLICK THE LANE MAKES CARRIES ITS OWN BOUND, in the operator and in the
	// spec's hands (whose `showOverview` the rule calls). ⛔ The page's default (`setDefaultTimeout`) is set in the spec, where
	// no test here drives it: a hand that leaned on it was bounded only so long as that one line stood.
	it('⛔ B3 — every fill and every click in the operator and the spec passes an explicit timeout', () => {
		for (const file of [OPERATOR, SPEC]) {
			const sf = parsed(file);
			for (const method of ['fill', 'click'])
				for (const c of anyMethodCalls(sf, method))
					expect(
						c.arguments.map((a) => flat(sf, a)).join(', '),
						`${file}: ${flat(sf, c)}`
					).toMatch(/\btimeout\b/);
		}
		expect(anyMethodCalls(op, 'fill'), 'arrangement: the operator fills the rule’s rationale').not.toEqual([]);
	});

	it('⛔ takes nothing from the harness but its types, and nothing from phase7-pwa, whose imports verif’s program refuses', () => {
		expect(importsFrom(op, '../e2e/support/harness.js')).toEqual([
			{ names: ['EngineSnapshot', 'ObjectRow'], typeOnly: true }
		]);
		expect(specifiersOf(op).filter((s) => s.includes('phase7-pwa'))).toEqual([]);
	});
});

// ── A PAGE MADE HERE, FOR THE PRESSES ────────────────────────────────────────────────────────────────────────────────

const PAGE_URL = 'http://127.0.0.1:4322/undertakings/und_1';
/** A request of `method` to `url`, failing with `errorText` should it fail. */
const requestTo = (url: string, method: string, errorText = 'net::ERR_FAILED') => ({
	url: () => url,
	method: () => method,
	failure: () => ({ errorText })
});
/** A response to a request of `method` to `url`. */
const response = (url: string, method: string) => ({
	url: () => url,
	request: () => requestTo(url, method)
});
const SUCCESS_BODY = '{"type":"success","status":200,"data":"[{}]"}';

/**
 * A fake page whose one response is `answer` — or none: its wait then rejects as Playwright's does at its bound, here
 * after `boundAfterMs` — and whose button's click fails each request in `fails`, in order, as a browser reports a
 * request that failed in transit. It records the wait it was asked for and the failure listeners it holds.
 */
function fakePage(
	answer: { status: number; body: string } | 'none',
	opts: {
		fails?: readonly ReturnType<typeof requestTo>[];
		boundAfterMs?: number;
		clickThrows?: Error;
	} = {}
) {
	const asked: { predicate?: (r: unknown) => boolean; timeout?: number } = {};
	const listeners = new Set<(r: unknown) => void>();
	const page = {
		url: () => PAGE_URL,
		on: (event: string, h: (r: unknown) => void) => {
			if (event === 'requestfailed') listeners.add(h);
		},
		off: (event: string, h: (r: unknown) => void) => {
			if (event === 'requestfailed') listeners.delete(h);
		},
		waitForResponse: (predicate: (r: unknown) => boolean, options?: { timeout?: number }) => {
			asked.predicate = predicate;
			asked.timeout = options?.timeout;
			return answer === 'none'
				? new Promise((_, reject) =>
						setTimeout(
							() => reject(new errors.TimeoutError(`Timeout ${options?.timeout}ms exceeded.`)),
							opts.boundAfterMs ?? 0
						)
					)
				: Promise.resolve({
						status: () => answer.status,
						body: async () => Buffer.from(answer.body, 'utf8')
					});
		}
	};
	let clicked = 0;
	const button = {
		click: async () => {
			clicked += 1;
			if (opts.clickThrows) throw opts.clickThrows;
			for (const failed of opts.fails ?? []) for (const h of [...listeners]) h(failed);
		},
		getByRole: () => button
	};
	return {
		page: page as unknown as Page,
		button: button as unknown as Locator,
		asked,
		clicks: () => clicked,
		listeners: () => listeners.size
	};
}
/** The decoder the spec hands in is `actionFields`; a stand-in that says it was called. */
const decode = () => ({ decodedBy: 'the spec’s decoder' });

describe('⭐ D5 — a press keeps what came back, and a press with NO ANSWER is RETURNED, never thrown', () => {
	it('⛔ Begin & Execute waits one phase’s allowance, on ITS OWN action’s POST', async () => {
		const f = fakePage({ status: 200, body: SUCCESS_BODY });
		const outcome = await beginExecute(f.page, f.button, decode);
		expect(f.asked.timeout).toBe(PHASE7_UNIT_ALLOWANCE_MS);
		expect(f.clicks()).toBe(1);
		expect(f.asked.predicate!(response(`${PAGE_URL}?/beginExecute`, 'POST'))).toBe(true);
		expect(f.asked.predicate!(response(`${PAGE_URL}?/beginExecute`, 'GET'))).toBe(false);
		expect(f.asked.predicate!(response(`${PAGE_URL}?/recordAssurance`, 'POST'))).toBe(false);
		expect(outcome).toEqual({
			status: 200,
			envelopeType: 'success',
			rawBody: SUCCESS_BODY,
			decoded: { decodedBy: 'the spec’s decoder' },
			timedOutAfterMs: null,
			requestFailure: null
		});
		expect(f.listeners(), 'the press left its failure listener on the page').toBe(0);
	});

	it('⛔ a press with no answer within its bound comes back as that, so the run can say so and start nothing beside it (REG-F-535)', async () => {
		const f = fakePage('none');
		const outcome = await pressFormAction(f.page, 'beginExecute', f.button, 1_234, decode);
		expect(outcome).toEqual({
			status: null,
			envelopeType: null,
			rawBody: null,
			decoded: null,
			timedOutAfterMs: 1_234,
			requestFailure: null
		});
		expect(refusalOf(outcome)).toBe('no answer within 1234 ms');
	});

	it('⛔ a POST that FAILS IN TRANSIT comes back AT ONCE as that — never waited out for its bound — and only ITS OWN failure counts', async () => {
		// ⭐ The arrangement round 2's verification drove against headless Edge: the server destroys the POST's socket,
		// the browser reports `net::ERR_EMPTY_RESPONSE` at once, and the response wait runs on to its bound — here 200 ms.
		const f = fakePage('none', {
			boundAfterMs: 200,
			fails: [
				requestTo(`${PAGE_URL}?/beginExecute`, 'GET', 'net::ERR_ABORTED'),
				requestTo(`${PAGE_URL}?/recordAssurance`, 'POST', 'net::ERR_CONNECTION_RESET'),
				requestTo(`${PAGE_URL}?/beginExecute`, 'POST', 'net::ERR_EMPTY_RESPONSE')
			]
		});
		const outcome = await pressFormAction(
			f.page,
			'beginExecute',
			f.button,
			PHASE7_UNIT_ALLOWANCE_MS,
			decode
		);
		expect(
			outcome,
			'the failed POST was waited out, or another request’s failure was taken'
		).toEqual({
			status: null,
			envelopeType: null,
			rawBody: null,
			decoded: null,
			timedOutAfterMs: null,
			requestFailure: 'net::ERR_EMPTY_RESPONSE'
		});
		expect(refusalOf(outcome)).toBe(
			'no answer: the request failed in transit (net::ERR_EMPTY_RESPONSE)'
		);
		expect(f.listeners(), 'the press left its failure listener on the page').toBe(0);
	});

	it('⛔ a click that never lands — its button never came — is THROWN, never read as a press past its bound', async () => {
		const f = fakePage('none', {
			clickThrows: new errors.TimeoutError('locator.click: Timeout 120000ms exceeded.')
		});
		await expect(pressFormAction(f.page, 'beginExecute', f.button, 1_234, decode)).rejects.toThrow(
			'locator.click: Timeout 120000ms exceeded.'
		);
		expect(f.listeners()).toBe(0);
	});

	it('⭐ the envelope’s own verdict, not the HTTP status: a refusal at 200 reads as a failure, decoded by the spec’s decoder', () => {
		const refusal = outcomeOf(
			200,
			'{"type":"failure","status":400,"data":"[{\\"error\\":1},\\"no\\"]"}',
			() => ({
				error: 'Execution failed: BeginPwuShaping'
			})
		);
		expect([refusal.envelopeType, refusalOf(refusal)]).toEqual([
			'failure',
			'Execution failed: BeginPwuShaping'
		]);
	});

	it('⛔ an `error` or redirect envelope keeps SvelteKit’s fields, never the action decoder’s; a body that is no envelope keeps its bytes, with no type', () => {
		const thrown = outcomeOf(500, '{"type":"error","error":{"message":"Internal Error"}}', decode);
		expect([thrown.envelopeType, thrown.decoded]).toEqual([
			'error',
			{ error: { message: 'Internal Error' } }
		]);
		const moved = outcomeOf(200, '{"type":"redirect","status":303,"location":"/"}', decode);
		expect([moved.envelopeType, moved.decoded]).toEqual(['redirect', { location: '/' }]);
		const garbled = outcomeOf(502, '<html>Bad Gateway</html>', decode);
		expect(garbled).toEqual({
			status: 502,
			envelopeType: null,
			rawBody: '<html>Bad Gateway</html>',
			decoded: null,
			timedOutAfterMs: null,
			requestFailure: null
		});
		expect(refusalOf(garbled)).toBe('<html>Bad Gateway</html>');
	});
});

/**
 * A unit's row as the page draws it: its buttons count only once the row is SHOWN (`waitFor` visible), as on a page
 * still drawing; `offered` is how many Record Assurance it then shows. Every wait and click is logged, in order.
 */
function signOffRow(offered: number) {
	const log: string[] = [];
	const asked: { action: string | undefined; timeout: number | undefined }[] = [];
	let shown = false;
	const page = {
		url: () => PAGE_URL,
		on: () => undefined,
		off: () => undefined,
		waitForResponse: (predicate: (r: unknown) => boolean, options?: { timeout?: number }) => {
			asked.push({
				action: ['recordAssurance', 'markSatisfied'].find((a) =>
					predicate(response(`${PAGE_URL}?/${a}`, 'POST'))
				),
				timeout: options?.timeout
			});
			return Promise.resolve({
				status: () => 200,
				body: async () => Buffer.from(SUCCESS_BODY, 'utf8')
			});
		}
	};
	const button = (name: string) => ({
		count: async () => (shown ? (name === 'Record Assurance' ? offered : 1) : 0),
		click: async () => void log.push(`click ${name}`),
		waitFor: async (o: { state: string; timeout: number }) =>
			void log.push(`wait for ${name} ${o.state} ${o.timeout}`)
	});
	const row = {
		waitFor: async (o: { state: string; timeout: number }) => {
			shown = true;
			log.push(`wait for the row ${o.state} ${o.timeout}`);
		},
		getByRole: (_role: string, o: { name: string }) => button(o.name)
	};
	return { page: page as unknown as Page, row: row as unknown as Locator, log, asked };
}

describe('⭐ D5 — the sign-off acts on the page: the row waited for, Mark Satisfied only once Record Assurance has left it', () => {
	it('⛔ Record Assurance waits for the row BEFORE judging it — a row offering it is pressed with ~~its own bound~~ ⭐ the bound it is given, half A’s here, its declared reviews counted (E2), one offering none is not pressed', async () => {
		const offering = signOffRow(1);
		const pressed = await recordAssurance(offering.page, offering.row, decode, PHASE7_RECORD_ASSURANCE_MS);
		expect(pressed?.envelopeType, 'a row that offers Record Assurance read as offering none').toBe(
			'success'
		);
		expect(offering.log).toEqual([
			`wait for the row visible ${PHASE7_UI_MS}`,
			'click Record Assurance'
		]);
		expect(offering.asked).toEqual([{ action: 'recordAssurance', timeout: PHASE7_RECORD_ASSURANCE_MS }]);
		const bare = signOffRow(0);
		expect(await recordAssurance(bare.page, bare.row, decode, PHASE7_RECORD_ASSURANCE_MS)).toBeNull();
		expect(bare.log, 'a row that offers no Record Assurance was pressed').toEqual([
			`wait for the row visible ${PHASE7_UI_MS}`
		]);
	});

	it('⛔ E12F F1 (REG-D-112 (b)) — the dry rehearsal READS the row and presses nothing: the row waited for, Record Assurance counted, no click, no POST', async () => {
		const offering = signOffRow(1);
		expect(await recordAssuranceOffered(offering.row)).toBe(true);
		expect([offering.log, offering.asked], 'the rehearsal pressed something').toEqual([
			[`wait for the row visible ${PHASE7_UI_MS}`],
			[]
		]);
		expect(await recordAssuranceOffered(signOffRow(0).row), 'a row offering none read as offering it').toBe(false);
	});

	it('⛔ Mark Satisfied is pressed only once Record Assurance has LEFT the row — never the EXECUTING row’s own (P7-3)', async () => {
		const r = signOffRow(1);
		const green = await markSatisfied(r.page, r.row, decode);
		expect(green.envelopeType).toBe('success');
		expect(r.log).toEqual([
			`wait for Record Assurance detached ${PHASE7_UI_MS}`,
			'click Mark Satisfied'
		]);
		expect(r.asked).toEqual([{ action: 'markSatisfied', timeout: PHASE7_SIGN_OFF_MS }]);
	});

	it('⛔ R3-B F2 (the lead’s delegated decision of 2026-10-16, registered as REG-D-114 (15)) — Record Assurance and the rule’s re-run of the declared reviews are each waited for up to the bound it is given', async () => {
		// ⛔ PREDICTED RED, read from the code: both presses waited `PHASE7_RECORD_ASSURANCE_MS`, §3.2's four policies' reviews,
		// whatever the unit declared — so a unit of half B's declaring five could be abandoned at 4,140 s with its fifth review
		// still inside its own bound.
		// ⭑ The presses' half only: the bound is handed in here. The lane's half, half B's bound from the unit's own declared
		// policies, is held in `verif/phase7-half-b.test.ts` ('⛔ R3-B F2 — an agent’s unit declaring FIVE policies …').
		const FIVE_REVIEWS = PHASE7_SIGN_OFF_MS + 5 * LANE_BUDGET.reviewerCallsPerTry * LANE_BUDGET.reviewerCallMs;
		const offering = signOffRow(1);
		await recordAssurance(offering.page, offering.row, decode, FIVE_REVIEWS);
		const r = recoveryRow(['rerun-declared-reviews', 'rerun-declared-rationale']);
		await rerunDeclared(r.page, r.row, decode, FIVE_REVIEWS);
		expect([offering.asked, r.asked], 'a press was not waited for up to the bound it was given').toEqual([
			[{ action: 'recordAssurance', timeout: FIVE_REVIEWS }],
			[{ action: 'rerunDeclaredReviews', timeout: FIVE_REVIEWS }]
		]);
	});
});

/**
 * ⭐ P7-6R R-1f — a waiting unit's row as the page draws it (R-1d): the test ids it carries (`offered`), and a log of what
 * the operator did to it — filled which field with what, clicked which button, each with the bound it was given — with
 * every response it waited on.
 * ⭐⭐ P7-6 B3 (the fix round) — ⛔ AND A FIELD OR BUTTON THE ROW DOES NOT CARRY CANNOT BE FILLED OR CLICKED: either waits
 * out its bound and throws, as Playwright's does. Until this, `fill` succeeded on any name, so a press on a field the page
 * never renders — the abandonment's rationale on a unit no longer WAITING (`+page.svelte`) — passed every test, and in the
 * paid lane waited out its bound and threw, ending the run `lane-error` with its final archive never taken. A field's
 * button stands with it: `rerun-review` with `rerun-review-rationale`, and `Abandon`'s field is `abandon-rationale`.
 */
// ⭐ L17b2 (§18) — ~~`function recoveryRow(offered: readonly string[])`~~: and what the row shows — a text per test id (`texts`), and a select's
// options (`options`, each its value and its label) — each read as Playwright reads it, and only once the row is waited for; a select it does not
// carry cannot be chosen in. A caller that passes neither is answered as before.
function recoveryRow(
	offered: readonly string[],
	shows: {
		readonly texts?: Readonly<Record<string, string>>;
		readonly attributes?: Readonly<Record<string, string>>;
		readonly options?: Readonly<Record<string, readonly { readonly value: string; readonly label: string }[]>>;
		readonly responseBody?: string;
		readonly responseTimeout?: boolean;
	} = {}
) {
	const log: string[] = [];
	const asked: { action: string | undefined; timeout: number | undefined }[] = [];
	let shown = false;
	const page = {
		url: () => PAGE_URL,
		on: () => undefined,
		off: () => undefined,
		waitForResponse: (predicate: (r: unknown) => boolean, options?: { timeout?: number }) => {
			asked.push({
				// ⭐ L17b2 — ~~`[…, 'rerunRejectedWork']`~~ and the loop's acts.
				action: ['rerunReview', 'rerunWork', 'abandonPwu', 'rerunDeclaredReviews', 'rerunRejectedWork', 'runAssuranceStage', 'rerunHistorian', 'sendWorkBack'].find((a) =>
					predicate(response(`${PAGE_URL}?/${a}`, 'POST'))
				),
				timeout: options?.timeout
			});
			if (shows.responseTimeout) return Promise.reject(new errors.TimeoutError('no form response'));
			return Promise.resolve({
				status: () => 200,
				body: async () => Buffer.from(shows.responseBody ?? SUCCESS_BODY, 'utf8')
			});
		}
	};
	/** Whether the row carries `name`: an offered test id, a field of one, or the Abandon button beside its field. */
	const carried = (name: string): boolean =>
		offered.some((o) => name === o || name === `${o}-rationale`) ||
		(name === 'Abandon' && offered.includes('abandon-rationale'));
	const absent = (act: string, name: string, o?: { timeout?: number }) =>
		new errors.TimeoutError(`locator.${act}: Timeout ${o?.timeout}ms exceeded waiting for ${name}.`);
	const element = (name: string) => ({
		count: async () => (shown && offered.includes(name) ? 1 : 0),
		click: async (o?: { timeout?: number }) => {
			if (!carried(name)) throw absent('click', name, o);
			log.push(`click ${name} (${o?.timeout})`);
		},
		fill: async (text: string, o?: { timeout?: number }) => {
			if (!carried(name)) throw absent('fill', name, o);
			log.push(`fill ${name}: ${text} (${o?.timeout})`);
		},
		// ⭐ L17b2 (§18) — what the element shows, and a select's choice and options.
		textContent: async (o?: { timeout?: number }) => {
			if (!shown || !offered.includes(name)) throw absent('textContent', name, o);
			return shows.texts?.[name] ?? '';
		},
		innerText: async (o?: { timeout?: number }) => {
			if (!shown || !offered.includes(name)) throw absent('innerText', name, o);
			return shows.texts?.[name] ?? '';
		},
		selectOption: async (value: string | { value?: string }, o?: { timeout?: number }) => {
			if (!shown || !offered.includes(name)) throw absent('selectOption', name, o);
			const chosen = typeof value === 'string' ? value : (value.value ?? '');
			if (!(shows.options?.[name] ?? []).some((x) => x.value === chosen)) throw absent('selectOption', `${name} option ${chosen}`, o);
			log.push(`select ${name}: ${chosen} (${o?.timeout})`);
			return [chosen];
		},
		locator: (selector: string) => {
			if (selector !== 'option') throw new Error(`the fake row reads a select's options alone, not ${selector}`);
			const opts = () => (shown && offered.includes(name) ? (shows.options?.[name] ?? []) : []);
			const option = (x: { readonly value: string; readonly label: string }) => ({
				getAttribute: async (attribute: string) => (attribute === 'value' ? x.value : null),
				textContent: async () => x.label,
				innerText: async () => x.label
			});
			return {
				count: async () => opts().length,
				nth: (i: number) => option(opts()[i] ?? { value: '', label: '' }),
				all: async () => opts().map(option),
				allTextContents: async () => opts().map((x) => x.label),
				allInnerTexts: async () => opts().map((x) => x.label)
			};
		}
	});
	const row = {
		waitFor: async (o: { state: string; timeout: number }) => {
			shown = true;
			log.push(`wait for the row ${o.state} ${o.timeout}`);
		},
		getAttribute: async (name: string, options?: { timeout?: number }) => {
			log.push(`read row attribute ${name} (${options?.timeout})`);
			return shows.attributes?.[name] ?? null;
		},
		getByTestId: (id: string) => element(id),
		getByRole: (_role: string, o: { name: string }) => element(o.name)
	};
	return { page: page as unknown as Page, row: row as unknown as Locator, log, asked };
}

describe('⭐ P7-6R R-1f — the run plan’s rule’s acts on the page: what the row offers, and each act typed and pressed', () => {
	it('⛔ the row is waited for BEFORE its offers are read, and each offer is read by the page’s own test id', async () => {
		const all = recoveryRow(['rerun-review', 'rerun-work', 'abandon-rationale']);
		expect(await recoveryOffers(all.row)).toEqual({
			rerunReview: true,
			rerunWork: true,
			abandon: true
		});
		expect(all.log).toEqual([`wait for the row visible ${PHASE7_UI_MS}`]);
		const concluded = recoveryRow(['rerun-work', 'abandon-rationale']);
		expect(await recoveryOffers(concluded.row)).toEqual({
			rerunReview: false,
			rerunWork: true,
			abandon: true
		});
	});

	it('⛔ each act types the run plan’s rationale into ITS OWN field, presses ITS OWN button, and waits on ITS OWN action — a re-run for a phase’s allowance, an abandonment for a sign-off act’s', async () => {
		const pressed = async (act: 'rerunReview' | 'rerunWork' | 'abandonPwu') => {
			const r = recoveryRow(['rerun-review', 'rerun-work', 'abandon-rationale']);
			expect((await recover(r.page, r.row, act, decode)).envelopeType).toBe('success');
			return [r.log, r.asked];
		};
		// ⭐ P7-6 B3 — each fill and each click with a bound of its own, never the page's default alone.
		expect(await pressed('rerunReview')).toEqual([
			[`fill rerun-review-rationale: ${RULE_RATIONALE.rerunReview} (${PHASE7_UI_MS})`, `click rerun-review (${PHASE7_UI_MS})`],
			[{ action: 'rerunReview', timeout: PHASE7_UNIT_ALLOWANCE_MS }]
		]);
		expect(await pressed('rerunWork')).toEqual([
			[`fill rerun-work-rationale: ${RULE_RATIONALE.rerunWork} (${PHASE7_UI_MS})`, `click rerun-work (${PHASE7_UI_MS})`],
			[{ action: 'rerunWork', timeout: PHASE7_UNIT_ALLOWANCE_MS }]
		]);
		expect(await pressed('abandonPwu')).toEqual([
			[`fill abandon-rationale: ${RULE_RATIONALE.abandonPwu} (${PHASE7_UI_MS})`, `click Abandon (${PHASE7_UI_MS})`],
			[{ action: 'abandonPwu', timeout: PHASE7_SIGN_OFF_MS }]
		]);
	});

	// ⭐⭐ P7-6 B3 (the fix round) — ⛔ THE ABANDONMENT'S FIELD IS RENDERED FOR A WAITING UNIT ONLY (`+page.svelte`: `abandon-
	// rationale` inside `recoveryByPwu`), so a press on a row that does not carry it must FAIL — at the act's own bound —
	// never type into nothing and click. Its bound is explicit, so it cannot wait on whatever the page's default became.
	it('⭐ E12F F3 — the declared re-run: offered by the row’s own test id, the rule’s rationale typed into its own field, its own button pressed, waited for as Record Assurance is', async () => {
		const offering = recoveryRow(['rerun-declared-reviews', 'rerun-declared-rationale']);
		expect(await declaredRerunOffered(offering.row)).toBe(true);
		expect(offering.log).toEqual([`wait for the row visible ${PHASE7_UI_MS}`]);
		expect(await declaredRerunOffered(recoveryRow(['rerun-review']).row), 'another offer read as the declared re-run').toBe(false);
		const r = recoveryRow(['rerun-declared-reviews', 'rerun-declared-rationale']);
		expect((await rerunDeclared(r.page, r.row, decode, PHASE7_RECORD_ASSURANCE_MS)).envelopeType).toBe('success');
		expect([r.log, r.asked], 'the re-run was not typed, pressed, and waited for as Record Assurance is').toEqual([
			[`fill rerun-declared-rationale: ${DECLARED_RERUN_RATIONALE} (${PHASE7_UI_MS})`, `click rerun-declared-reviews (${PHASE7_UI_MS})`],
			[{ action: 'rerunDeclaredReviews', timeout: PHASE7_RECORD_ASSURANCE_MS }]
		]);
	});

	it('⛔ B3 — an abandonment on a row that does NOT carry its field fails, at its own bound, and presses nothing', async () => {
		const r = recoveryRow(['rerun-work']);
		await expect(recover(r.page, r.row, 'abandonPwu', decode)).rejects.toThrow(
			`locator.fill: Timeout ${PHASE7_UI_MS}ms exceeded waiting for abandon-rationale.`
		);
		expect([r.log, r.asked], 'something was pressed on a row that offers no abandonment').toEqual([[], []]);
	});
});

describe('⭐ D3 — the boot record', () => {
	it('⛔ keeps every JPWB_, RPH_ and PI_ variable, its prefix in ANY case — Windows finds `jpwb_agent` as JPWB_AGENT — and nothing else', () => {
		expect(INHERITED_PREFIXES).toEqual(['JPWB_', 'RPH_', 'PI_']);
		expect(
			inheritedVariables({
				JPWB_EXECUTOR: 'pi',
				jpwb_agent: 'mock',
				RPH_DEMO_MODE: 'server',
				PI_CODING_AGENT_DIR: 'D:/pi',
				PATH: '/bin',
				PIPELINE: 'x',
				JPWB_UNSET: undefined
			})
		).toEqual({
			JPWB_EXECUTOR: 'pi',
			PI_CODING_AGENT_DIR: 'D:/pi',
			RPH_DEMO_MODE: 'server',
			jpwb_agent: 'mock'
		});
	});

	it('⛔ a value whose name says it is a secret is kept as its length — and no variable the lane or the server reads is one', () => {
		expect(
			inheritedVariables({
				PI_OPENAI_API_KEY: 'sk-abcdef',
				JPWB_SERVICE_TOKEN: 'xyz',
				JPWB_SEED: 'empty'
			})
		).toEqual({
			JPWB_SEED: 'empty',
			JPWB_SERVICE_TOKEN: '(withheld: 3 characters)',
			PI_OPENAI_API_KEY: '(withheld: 9 characters)'
		});
		const read = [
			...OVERLAY_KEYS,
			'JPWB_ASSURANCE_TOOL',
			...Object.values(REVIEWER_MODEL_VARIABLE),
			'JPWB_EXECUTOR',
			'JPWB_EXECUTOR_MODEL',
			'JPWB_AGY_BIN',
			'JPWB_DEVIN_BIN',
			'JPWB_AGENT',
			'JPWB_AGENT_MODEL',
			'JPWB_REVIEW_SEES_PRIOR',
			'JPWB_LIVE_RUN_DIR',
			'JPWB_PHASE7_PAID',
			PHASE7_PRIOR_CALLS_VARIABLE,
			'PI_CODING_AGENT_DIR'
		];
		const kept = inheritedVariables(Object.fromEntries(read.map((name) => [name, 'value'])));
		expect(Object.entries(kept).filter(([, v]) => v !== 'value')).toEqual([]);
	});

	// ⛔ MOVED 2026-10-26 (`JAN-EXEC` Phase 7, package O; design D26, revision 3) — ~~"the overlay is the five keys …"~~, read as the
	// config's PROPERTY ASSIGNMENTS alone: the config also SPREADS the authoring review's allowance over its server
	// (`...phase7AuthoringReviewAllowanceEnv(process.env)`, package L2), and the boot records it now, so the overlay is six — the five
	// properties and that spread's one key, in the config's order. The lane keys it spreads (`...passthrough`) stay the operator's.
	// ⭐⭐ L17b2 (the lead's ruling 6 (C), with ruling 16; §15.3 (7), accepted at §16) — RESTATED: ~~"the overlay is the … six keys …"~~ — the config passes the
	// Historian's time bound through from the operator's shell (`JPWB_HISTORIAN_CALL_MS: process.env.JPWB_HISTORIAN_CALL_MS ?? ''`, a property, after
	// `JPWB_DEMO_DB`), so that the boot reads it as the server is handed it; the overlay is seven. Its promise is kept whole: the overlay is exactly the
	// config's keys, read from its source, each mapped to what the server was handed or null — over one key more, and its own check added beside the allowance's.
	it('⭐ the overlay is the ~~five~~ ~~six~~ seven keys the config lays over the shell for its server — ⭐ R3-C, PI_OFFLINE among them; ⭐ D26, the allowance it spreads; ⭐ L17b2, the Historian’s time bound it passes through — read from the config’s source', () => {
		const config = parsed(CONFIG);
		const env = nodes(config, ts.isPropertyAssignment).find(
			(p) =>
				p.name.getText(config) === 'env' &&
				ts.isObjectLiteralExpression(p.initializer) &&
				ts.isPropertyAssignment(p.parent.parent) &&
				p.parent.parent.name.getText(config) === 'webServer'
		);
		/** ⭐ D26 — a spread of `phase7AuthoringReviewAllowanceEnv(…)` lays the one key that function hands over. */
		const spreadsTheAllowance = (p: ts.ObjectLiteralElementLike): boolean =>
			ts.isSpreadAssignment(p) &&
			ts.isCallExpression(p.expression) &&
			p.expression.expression.getText(config) === 'phase7AuthoringReviewAllowanceEnv';
		const keys =
			env && ts.isObjectLiteralExpression(env.initializer)
				? env.initializer.properties.flatMap((p) =>
						ts.isPropertyAssignment(p)
							? [p.name.getText(config)]
							: spreadsTheAllowance(p)
								? [AUTHORING_REVIEW_ALLOWANCE_VARIABLE]
								: []
					)
				: [];
		expect([...OVERLAY_KEYS]).toEqual(keys);
		expect(keys, 'the config no longer spreads the allowance where the overlay records it').toContain(
			AUTHORING_REVIEW_ALLOWANCE_VARIABLE
		);
		// ⭐ L17b2 — and the Historian's time bound, passed through.
		expect(keys, 'the config no longer passes the Historian’s time bound where the overlay records it').toContain('JPWB_HISTORIAN_CALL_MS');
		expect(
			overlayOf({
				RPH_DEMO_MODE: 'server',
				JPWB_DEMO_DB: 'D:/run/demo.sqlite',
				JPWB_EXECUTOR: 'pi'
			})
		).toEqual({
			RPH_DEMO_MODE: 'server',
			JPWB_HARNESS: null,
			JPWB_SEED: null,
			JPWB_DEMO_DB: 'D:/run/demo.sqlite',
			// ⭐ L17b2 — ~~six keys, no `JPWB_HISTORIAN_CALL_MS` among them~~: and the Historian's time bound, which the server here was handed none of.
			JPWB_HISTORIAN_CALL_MS: null,
			[AUTHORING_REVIEW_ALLOWANCE_VARIABLE]: null,
			PI_OFFLINE: null
		});
	});

	it('⛔ D8 — a paid run’s prior reviewer calls are a non-negative integer, or refused naming the variable and the limit', () => {
		for (const [given, read] of [
			['0', 0],
			[' 12 ', 12],
			['149', 149]
		] as const)
			expect(priorReviewerCalls({ [PHASE7_PRIOR_CALLS_VARIABLE]: given }), given).toBe(read);
		for (const given of ['-1', '1.5', '', 'twelve', '012', undefined]) {
			const refused = priorReviewerCalls({ [PHASE7_PRIOR_CALLS_VARIABLE]: given });
			expect(refused, String(given)).toBe(
				`${PHASE7_PRIOR_CALLS_VARIABLE}=${JSON.stringify(given ?? null)} is not a non-negative integer. A paid run counts ` +
					`the reviewer calls spent before it (P7-3a's) against the sponsor's limit of ${PHASE7_PAID_LIMIT} (design §6 ` +
					'P7-2 D8; REG-D-102 (4)): set it to that count, 0 if none were spent.'
			);
		}
	});

	it('⛔ the reviewer readied is devin, with its configured model — another wired tool is refused by a rule of THIS SPEC', () => {
		const variable = REVIEWER_MODEL_VARIABLE.devin;
		expect(
			reviewerUnderTest({ JPWB_ASSURANCE_TOOL: ' devin ', [variable]: ' glm-5-3-flash-max ' })
		).toEqual({
			model: 'glm-5-3-flash-max'
		});
		expect(
			reviewerUnderTest({ JPWB_ASSURANCE_TOOL: 'agy', [REVIEWER_MODEL_VARIABLE.agy]: 'm' })
		).toEqual({
			refusal:
				'JPWB_ASSURANCE_TOOL="agy" is refused by a rule of THIS SPEC: its readiness check is devin’s (design §6 ' +
				'P7-2 D3), and Phase 7 is measured with the selected reviewer, devin (REG-D-119, REG-D-102).'
		});
		expect(reviewerUnderTest({ JPWB_ASSURANCE_TOOL: 'devin', [variable]: '  ' })).toEqual({
			refusal: `${variable} is not set.`
		});
	});
});

/**
 * A runner that answers each program call from `answers`, by its arguments, and records each call.
 * ⭐ RESTATED (L17b4, design D93 widened to the boot; the lead's §15.5 (a); `REG-D-198`): ~~`answers: Record<string, { exitCode: number | null; stdout?:
 * string; failure?: string }>`~~ and ~~`stderr: '', failure: a.failure ?? null`~~ — the runner hands on what its program printed and what its run threw,
 * never a failure in words: a call that did not exit 0 throws execFile's error, which the readiness reads by its kind alone. Where an answer gives no
 * error, its exit code is the error's own, as execFile's error carries it.
 */
function scripted(
	answers: Record<string, { exitCode: number | null; stdout?: string; stderr?: string; error?: unknown }>
) {
	const calls: [string, readonly string[], number][] = [];
	const run: ProgramRunner = async (program, args, timeoutMs) => {
		calls.push([program, args, timeoutMs]);
		const a = answers[args.join(' ')] ?? { exitCode: 1 };
		return {
			exitCode: a.exitCode,
			stdout: a.stdout ?? '',
			stderr: a.stderr ?? '',
			error: a.error ?? (a.exitCode === 0 ? null : { code: a.exitCode })
		};
	};
	return { run, calls };
}
/** ⭐ L17b4 (§15.5 (a)) — a home folder named `fixture`, its parts joined here, so that no line of this file holds an absolute path. */
const FIXTURE_HOME = ['C:', 'Users', 'fixture'].join('\\');
/** ⭐ L17b4 (§15.5 (a)) — what devin prints first: its login banner, with a made-up address at example.invalid. */
const BANNER = ' ✓ Logged in as fixture@example.invalid.\n ✓ Organization: Your Organization\n';
/** ⭐ L17b4 (§15.5 (a)) — text shaped as an e-mail address. */
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
/** ⭐ L17b4 (§15.5 (a)) — what execFile rejects with when a readiness call fails: its command line, the program under the home folder, then its stderr. */
function readinessRejection(args: string, o: { readonly code?: unknown; readonly signal?: unknown; readonly killed?: boolean; readonly syscall?: string }): Error {
	const cmd = `${[FIXTURE_HOME, 'tools', 'devin.exe'].join('\\')} ${args}`;
	return Object.assign(new Error(`Command failed: ${cmd}\n${BANNER}Error: it could not finish\n`), {
		code: o.code ?? null,
		killed: o.killed ?? false,
		signal: o.signal ?? null,
		cmd,
		stdout: '',
		stderr: BANNER,
		...(o.syscall === undefined ? {} : { syscall: o.syscall })
	});
}
const READY = {
	'--version': { exitCode: 0, stdout: 'devin 3000.6.14\n' },
	'models list': {
		exitCode: 0,
		stdout: 'GLM-5.3 Flash Max   glm-5-3-flash-max\nGLM-5.3 Flash High   glm-5-3-flash-high\nGPT 5   gpt-5\n'
	}
};

describe('⭐ D3 — devin’s readiness: its version and its model list, the configured model in it, no model called', () => {
	it('⛔ ready: `devin --version` and `devin models list` both exit 0, and the list names the configured model whole', async () => {
		const r = scripted(READY);
		const ready = await reviewerReadiness('glm-5-3-flash-max', r.run);
		expect(r.calls).toEqual([
			[DEVIN_PROGRAM, ['--version'], READINESS_CALL_MS],
			[DEVIN_PROGRAM, ['models', 'list'], READINESS_CALL_MS]
		]);
		expect(ready.modelsList.listed).toBe(true);
		expect(readinessRefusals(ready)).toEqual([]);
	});

	it('⛔ a list that names only a longer id does not list the model, and the refusal names the model and its variable', async () => {
		const r = scripted({
			'--version': { exitCode: 0 },
			'models list': { exitCode: 0, stdout: 'glm-5-3-flash-max-preview\n' }
		});
		expect(readinessRefusals(await reviewerReadiness('glm-5-3-flash-max', r.run))).toEqual([
			`\`devin models list\` does not list "glm-5-3-flash-max", the model ${REVIEWER_MODEL_VARIABLE.devin} ` +
				// ⭐ RESTATED (L17b4, §15.5 (a); `REG-D-198`): ~~`'configures: the account offers no such model, or it is spelt otherwise (its output is in
				// lane/boot.json)'`~~ — the boot record keeps no word of the listing, so the operator is told to run it.
				'configures: the account offers no such model, or it is spelt otherwise (lane/boot.json keeps no word of the listing: run `devin models list` ' +
				'yourself to see it)'
		]);
	});

	// ⭐ RESTATED (L17b4, design D93 widened to the boot; the lead's §15.5 (a); `REG-D-198`): ~~'⭐ a devin that cannot start, or exits otherwise, is refused
	// in its own words'~~ — a failed readiness call is refused by its kind and names, by the one definition at the call's own bound, and never its words.
	it('⭐ a devin that cannot start, or exits otherwise, is refused by its kind alone, never its own words, and the operator told to run it to see them', async () => {
		const r = scripted({
			// ⭐ L17b4 — ~~`'--version': { exitCode: null, failure: 'spawn devin ENOENT' },`~~ ~~`'models list': { exitCode: 2, stdout: 'glm-5-3-flash-max' }`~~
			'--version': { exitCode: null, error: readinessRejection('--version', { code: 'ENOENT', syscall: 'spawn devin' }) },
			'models list': { exitCode: 2, stdout: 'glm-5-3-flash-max', error: readinessRejection('models list', { code: 2 }) }
		});
		expect(readinessRefusals(await reviewerReadiness('glm-5-3-flash-max', r.run))).toEqual([
			// ⭐ L17b4 — ~~`'`devin --version` spawn devin ENOENT',`~~ ~~`'`devin models list` exited 2'`~~
			'`devin --version` could not start: ENOENT (lane/boot.json keeps no word of its output: run `devin --version` yourself to see it)',
			'`devin models list` exited with code 2 (lane/boot.json keeps no word of its output: run `devin models list` yourself to see it)'
		]);
	});

	it('⭐ a whole id only: colour codes dropped, a prefix or a suffix never enough, a blank model never listed', () => {
		const esc = String.fromCodePoint(27);
		expect(modelListed(`${esc}[32mglm-5-3-flash-max${esc}[0m  ready`, 'glm-5-3-flash-max')).toBe(
			true
		);
		expect(modelListed('xglm-5-3-flash-max', 'glm-5-3-flash-max')).toBe(false);
		expect(modelListed('glm-5-3-flash-max-preview', 'glm-5-3-flash-max')).toBe(false);
		expect(modelListed('| openai/gpt-5.6 |', 'openai/gpt-5.6')).toBe(true);
		expect(modelListed('anything', '  ')).toBe(false);
	});

	it('⛔ the real runner: an exit code as the program gave it, a program that never started named, and one that outlasted its bound killed', async () => {
		const exited = await execFileRunner(
			process.execPath,
			['-e', 'process.stdout.write("out"); process.exit(3)'],
			30_000
		);
		// ⭐ RESTATED (L17b4, §15.5 (a); `REG-D-198`): ~~`expect(exited).toEqual({ exitCode: 3, stdout: 'out', stderr: '', failure: null });`~~ — the runner hands
		// on what the run threw (execFile's error), which the readiness reads by its kind alone (`devinFailureKindAndNames`), never a failure in words.
		expect([exited.exitCode, exited.stdout, exited.stderr, devinFailureKindAndNames(exited.error, 30_000)]).toEqual([3, 'out', '', 'exited with code 3']);
		const missing = await execFileRunner(join(ROOT, 'no-such-program'), [], 30_000);
		// ⭐ L17b4 — ~~`expect([missing.exitCode, missing.failure]).toEqual([null, expect.stringContaining('ENOENT')]);`~~
		expect([missing.exitCode, devinFailureKindAndNames(missing.error, 30_000)]).toEqual([null, 'could not start: ENOENT']);
		const started = Date.now();
		const slow = await execFileRunner(process.execPath, ['-e', 'setTimeout(() => {}, 20000)'], 300);
		// ⭐ L17b4 — ~~`expect([slow.exitCode, slow.failure]).toEqual([null, 'killed after 300 ms: it did not finish within its bound']);`~~
		expect([slow.exitCode, devinFailureKindAndNames(slow.error, 300)]).toEqual([null, 'killed by SIGTERM, at its time bound of 300 ms']);
		expect(Date.now() - started).toBeLessThan(15_000);
	});
});

describe('⭐ D3 — the boot: what the run starts from, and EVERY reason it may not go on, at once', () => {
	/** A paid Phase 7 run's keys, as the selected arrangement sets them (~~REG-D-084~~ ⭐ REG-D-119), its run folder named. */
	const keys = {
		JPWB_EXECUTOR: 'pi',
		JPWB_EXECUTOR_MODEL: 'openai-codex/gpt-5.6-sol',
		JPWB_ASSURANCE_TOOL: 'devin',
		[REVIEWER_MODEL_VARIABLE.devin]: 'glm-5-3-flash-high',
		[LIVE_RUN_DIR_VARIABLE]: 'D:/runs/phase7-1',
		[PHASE7_PAID_VARIABLE]: '1'
	};

	it('⭐ a clean boot refuses nothing, and writes down the overlay, the readiness and the prior calls', async () => {
		const store = join(folder('clean-boot'), 'demo.sqlite');
		writeFileSync(store, '');
		const boot = await bootOf({
			paid: true,
			env: { ...keys, [PHASE7_PRIOR_CALLS_VARIABLE]: '3' },
			// ⭐ L17b2 (ruling 6 (C); §16) — ~~the server handed no Historian time bound; devin at 3000.6.14 (`READY`)~~: a clean PAID boot now needs the
			// Historian able to run — its time bound handed to the server (`JPWB_HISTORIAN_CALL_MS`, required, no default: ruling 16) and devin at the version
			// whose tools were measured (ruling 2 (A)) — so this clean boot has both; its promise, a clean boot refusing nothing, is as it was.
			serverEnv: {
				RPH_DEMO_MODE: 'server',
				JPWB_HARNESS: '1',
				JPWB_SEED: 'empty',
				JPWB_DEMO_DB: store,
				JPWB_HISTORIAN_CALL_MS: '600000'
			},
			store,
			run: scripted({ ...READY, '--version': { exitCode: 0, stdout: 'devin 3000.11.234 (92c83011d113)\n' } }).run
		});
		expect(boot.refusals).toEqual([]);
		expect(boot.prior).toBe(3);
		expect([
			boot.record.mode,
			boot.record.overlay.JPWB_DEMO_DB,
			boot.record.readiness?.modelsList.listed,
			boot.record.inherited.JPWB_ASSURANCE_TOOL
		]).toEqual(['paid', store, true, 'devin']);
	});

	it('⛔ devin not ready, a paid run with no prior count, the server’s store elsewhere and none made in the run folder — each refused, all at once', async () => {
		const store = join(folder('refused-boot'), 'demo.sqlite');
		const boot = await bootOf({
			paid: true,
			env: keys,
			// ⭐ L17b2 (ruling 6 (C); §16) — ~~`{ JPWB_DEMO_DB: … }`~~ and the Historian's time bound handed, so this boot's reasons stay its four. Devin's version is
			// unread here (`--version` failed), which the readiness refuses already: no second refusal for it (a reading for Stage 2).
			serverEnv: { JPWB_DEMO_DB: 'D:/elsewhere/demo.sqlite', JPWB_HISTORIAN_CALL_MS: '600000' },
			store,
			// ⭐ RESTATED (L17b4, §15.5 (a); `REG-D-198`): ~~`run: scripted({ ...READY, '--version': { exitCode: null, failure: 'spawn devin ENOENT' } }).run`~~ and
			// ~~`'`devin --version` spawn devin ENOENT',`~~ — the call that could not start throws execFile's error, refused by its kind alone.
			run: scripted({ ...READY, '--version': { exitCode: null, error: readinessRejection('--version', { code: 'ENOENT', syscall: 'spawn devin' }) } }).run
		});
		expect(boot.refusals).toEqual([
			'`devin --version` could not start: ENOENT (lane/boot.json keeps no word of its output: run `devin --version` yourself to see it)',
			priorReviewerCalls({}),
			`the server keeps its store at D:/elsewhere/demo.sqlite, not in the run folder, at ${store}`,
			`${store} does not exist: the server made no store in the run folder`
		]);
		expect(boot.record.refusals).toEqual(boot.refusals);
	});

	// ⭐⭐ L17b2 — the lead's ruling 6 (C), with ruling 2 (A) and 16, as §16 accepted §15.3 (7): A PAID RUN THAT COULD NOT RUN ITS JUDGE IS REFUSED AT ITS
	// BOOT, before any paid call — never found out at its first rejection. Each reason named: the Historian's time bound not handed to the server, and
	// devin's installed version not the one whose tools were measured (3000.11.234), the version found named beside it. ⭑ A reviewer that is not devin is
	// refused at every boot already (`reviewerUnderTest`), held here so that it stays; a dry boot, which makes no paid call, is refused for neither.
	it('⛔ RED FIRST — a paid boot where the Historian could not run is refused, each reason named: its time bound unset (JPWB_HISTORIAN_CALL_MS), and devin’s version not the one whose tools were measured; ⭑ CONTROL: a dry boot is refused for neither, and a reviewer that is not devin is refused as today', async () => {
		const store = join(folder('historian-boot'), 'demo.sqlite');
		writeFileSync(store, '');
		/** Devin at 3000.6.14 (`READY`), not the measured version, and the server handed no Historian time bound. */
		const boot = (paid: boolean, env: Readonly<Record<string, string>> = {}) =>
			bootOf({
				paid,
				env: { ...keys, [PHASE7_PRIOR_CALLS_VARIABLE]: '3', ...env },
				serverEnv: { RPH_DEMO_MODE: 'server', JPWB_HARNESS: '1', JPWB_SEED: 'empty', JPWB_DEMO_DB: store },
				store,
				run: scripted(READY).run
			});
		const historians = (refusals: readonly string[]) => refusals.filter((r) => r.includes('JPWB_HISTORIAN_CALL_MS') || r.includes('3000.11.234'));
		const paid = await boot(true);
		expect
			.soft(paid.refusals.filter((r) => r.includes('JPWB_HISTORIAN_CALL_MS') && r.includes('design D84 measures it')).length, 'a paid boot whose server was handed no Historian time bound was not refused, naming it')
			.toBe(1);
		expect
			.soft(paid.refusals.filter((r) => r.includes('3000.11.234') && r.includes('3000.6.14')).length, 'a paid boot on another devin version than the one measured was not refused, naming both')
			.toBe(1);
		expect.soft(historians((await boot(false)).refusals), 'a dry boot, which makes no paid call, was refused for the Historian').toEqual([]);
		expect
			.soft((await boot(true, { JPWB_ASSURANCE_TOOL: 'agy' })).refusals.some((r) => r.includes('the selected reviewer, devin')), 'a paid boot whose reviewer is not devin was booted')
			.toBe(true);
	});

	// ⭐⭐ L17b2, Stage 3 — a test the mutants owed (the boot's refusal of a time bound the product does not take survived every test: each boot test hands the
	// server '600000' or no bound at all) — A PAID BOOT WHOSE SERVER WAS HANDED A HISTORIAN TIME BOUND THE PRODUCT DOES NOT TAKE IS REFUSED AS AN UNSET ONE IS:
	// not a positive whole number of milliseconds, or above Node's largest timer (`historianCallBound`, the product's own reader), the value as handed and the
	// product's why named. ⭑ The largest bound the product takes is ~~not refused~~ ⭐ not refused as one it does not take: it is refused once, for the
	// stage's wait alone (L17c-1, row 38).
	it('⛔ a paid boot whose server was handed a Historian time bound the product does not take — not a positive whole number of milliseconds, or above Node’s largest timer — is refused, the value and the product’s why named; ⭑ CONTROL: the largest it takes is ~~not refused~~ ⭐ not refused as one it does not take: it is refused once, for the stage’s wait alone (L17c-1, row 38)', async () => {
		const store = join(folder('historian-boot-bound'), 'demo.sqlite');
		writeFileSync(store, '');
		const boot = (bound: string) =>
			bootOf({
				paid: true,
				env: { ...keys, [PHASE7_PRIOR_CALLS_VARIABLE]: '3' },
				serverEnv: { RPH_DEMO_MODE: 'server', JPWB_HARNESS: '1', JPWB_SEED: 'empty', JPWB_DEMO_DB: store, JPWB_HISTORIAN_CALL_MS: bound },
				store,
				run: scripted(READY).run
			});
		const bounds = (refusals: readonly string[]) => refusals.filter((r) => r.includes('JPWB_HISTORIAN_CALL_MS'));
		for (const [bound, why] of [
			['abc', 'is not a positive whole number of milliseconds'],
			['0', 'is not a positive whole number of milliseconds'],
			['2147483648', 'is above 2147483647 ms']
		] as const) {
			const named = bounds((await boot(bound)).refusals);
			expect
				.soft(
					named.filter((r) => r.includes(`the server was handed JPWB_HISTORIAN_CALL_MS=${JSON.stringify(bound)}`) && r.includes(why) && r.includes('design D84 measures it')).length,
					`a paid boot whose server was handed JPWB_HISTORIAN_CALL_MS=${JSON.stringify(bound)} was not refused, the value and why named`
				)
				.toBe(1);
		}
		// ~~expect.soft(bounds((await boot('2147483647')).refusals), '⭑ CONTROL — the largest bound the product takes was refused').toEqual([]);~~
		// ⭐ L17c-1 (row 38): refused once, by the lane's check of the stage's wait, never as a bound the product does not take, naming the lane's cap — read
		// by booleans, as the RED below reads its refusal: a boot refusal can name the store's path.
		expect
			.soft(
				bounds((await boot('2147483647')).refusals).map((r) => [
					r.includes('is not a positive whole number of milliseconds'),
					r.includes('is above 2147483647 ms'),
					r.includes(String(PHASE7_TIMEOUT_CEILING_MS))
				]),
				'⭑ CONTROL — the largest bound the product takes was not refused once, for the stage’s wait alone, naming the lane’s cap'
			)
			.toEqual([[false, false, true]]);
	});

	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 38 (the lead's rulings C6 (a) and N9 (b), 2026-12-08; `REG-F-670`, `REG-F-622`) — A PAID BOOT REFUSES A
	// HISTORIAN TIME BOUND WHOSE STAGE WAIT WOULD PASS THE LANE'S CAP. The lane waits for the round's stage `phase7AssuranceStageMs(h)` and for the Historian
	// asked again `phase7HistorianAgainMs(h)`, each armed with no further term, and arms no wait above `PHASE7_TIMEOUT_CEILING_MS`; the stage's wait is the
	// larger, so the largest h the boot admits is the cap less the stage's wait at 0 (2,146,201,647 ms at `b369669c`). The pair at that edge is computed
	// from those definitions, never typed. ⭑ The check reads only a bound the product takes (`historianCallBound` ok): one the product refuses is refused
	// once, as the test above has it; and a dry boot, which makes no paid call, is refused for neither.
	/** The smallest Historian time bound the paid boot refuses for the stage's wait: the cap, less the stage's wait at 0, and one more. */
	const SMALLEST_REFUSED_BOUND = PHASE7_TIMEOUT_CEILING_MS - phase7AssuranceStageMs(0) + 1;
	/** A boot whose server was handed `bound` as the Historian's time bound, devin at the measured version: clean, but for what the bound brings. */
	const historianBoot = (paid: boolean, bound: string) => {
		const store = join(folder('historian-boot-cap'), 'demo.sqlite');
		writeFileSync(store, '');
		return bootOf({
			paid,
			env: { ...keys, [PHASE7_PRIOR_CALLS_VARIABLE]: '3' },
			serverEnv: { RPH_DEMO_MODE: 'server', JPWB_HARNESS: '1', JPWB_SEED: 'empty', JPWB_DEMO_DB: store, JPWB_HISTORIAN_CALL_MS: bound },
			store,
			run: scripted({ ...READY, '--version': { exitCode: 0, stdout: 'devin 3000.11.234 (92c83011d113)\n' } }).run
		});
	};
	/** The refusals naming the Historian's time bound. */
	const boundRefusals = (refusals: readonly string[]) => refusals.filter((r) => r.includes('JPWB_HISTORIAN_CALL_MS'));

	it('⛔ RED FIRST — a paid boot whose server was handed the smallest Historian time bound whose stage wait would pass the lane’s cap is refused once, the value, the stage’s wait and the cap named', async () => {
		const refusals = (await historianBoot(true, String(SMALLEST_REFUSED_BOUND))).refusals;
		expect(
			boundRefusals(refusals).map((r) => [
				r.includes(`JPWB_HISTORIAN_CALL_MS=${JSON.stringify(String(SMALLEST_REFUSED_BOUND))}`),
				r.includes(String(phase7AssuranceStageMs(SMALLEST_REFUSED_BOUND))),
				r.includes(String(PHASE7_TIMEOUT_CEILING_MS))
			]),
			'a paid boot whose Historian time bound makes the stage’s wait pass the lane’s cap was not refused once, the value, the stage’s wait and the cap named'
		).toEqual([[true, true, true]]);
	});

	it('⭑ CONTROL — the edge: a paid boot handed one less, the largest Historian time bound the stage’s wait admits, refuses nothing', async () => {
		// Each refusal is read by whether it names the Historian's time bound, never quoted: another boot refusal can name the store's path.
		expect(
			(await historianBoot(true, String(SMALLEST_REFUSED_BOUND - 1))).refusals.map((r) =>
				r.includes('JPWB_HISTORIAN_CALL_MS') ? 'a refusal naming JPWB_HISTORIAN_CALL_MS' : 'another refusal'
			),
			'the largest Historian time bound admitted was refused'
		).toEqual([]);
	});

	it('⭑ CONTROL — a Historian time bound the product does not take is refused once, as before: the stage’s check reads only a bound the product takes', async () => {
		const counted: number[] = [];
		for (const bound of ['abc', '0', '2147483648']) counted.push(boundRefusals((await historianBoot(true, bound)).refusals).length);
		expect(counted, 'a Historian time bound the product refuses was refused other than once').toEqual([1, 1, 1]);
	});

	it('⭑ CONTROL — a dry boot handed the smallest bound the paid boot refuses is not refused for it: a dry run makes no paid call', async () => {
		expect(boundRefusals((await historianBoot(false, String(SMALLEST_REFUSED_BOUND))).refusals), 'a dry boot was refused for the Historian’s time bound').toEqual([]);
	});

	// ⭐⭐ L17b4 — design D93 widened to the lane's boot (the lead's §15.5 (a); `L4C-A01`; `REG-D-198`, the sponsor's "Mend in L17b4") — THE BOOT RECORD KEEPS
	// WHAT THE READINESS CHECK DECIDES BY, AND NO WORD OF devin's OUTPUT: the version read (its `<n>.<n>.<n>`, or none); whether the configured model is
	// listed; each call's exit code, and a failed call's kind and names by the one definition at the readiness call's own bound; and each output's length,
	// so an empty listing can be told from one that was read. Driven by its injected runner: no devin is run.
	it('⛔ RED FIRST — L17b4 (§15.5 (a); REG-D-198): the boot record keeps the version read, whether the model is listed, each call’s exit code and kind of failure and each output’s length — and no word of devin’s output, its login banner and a home folder among it', async () => {
		const store = join(folder('boot-words'), 'demo.sqlite');
		writeFileSync(store, '');
		const version = `devin 3000.11.234 (92c83011d113)\n${BANNER}`;
		const listing = `${BANNER}GLM-5.3 Flash High   glm-5-3-flash-high\nGPT 5   gpt-5\n`;
		const boot = (answers: Parameters<typeof scripted>[0]) =>
			bootOf({
				paid: true,
				env: { ...keys, [PHASE7_PRIOR_CALLS_VARIABLE]: '3' },
				serverEnv: { RPH_DEMO_MODE: 'server', JPWB_HARNESS: '1', JPWB_SEED: 'empty', JPWB_DEMO_DB: store, JPWB_HISTORIAN_CALL_MS: '600000' },
				store,
				run: scripted(answers).run
			});
		const ready = await boot({ '--version': { exitCode: 0, stdout: version, stderr: BANNER }, 'models list': { exitCode: 0, stdout: listing } });
		expect(ready.refusals, 'arrangement: the boot is ready').toEqual([]);
		expect.soft(ready.record.readiness, 'the ready boot’s record does not keep what the readiness decides by, and that alone').toEqual({
			devinVersion: { exitCode: 0, failure: null, stdoutLength: version.length, stderrLength: BANNER.length, version: '3000.11.234' },
			modelsList: { exitCode: 0, failure: null, stdoutLength: listing.length, stderrLength: 0, configuredModel: 'glm-5-3-flash-high', listed: true }
		});
		const failing = await boot({
			'--version': { exitCode: 1, stdout: '', stderr: BANNER, error: readinessRejection('--version', { code: 1 }) },
			'models list': { exitCode: null, stdout: listing, stderr: BANNER, error: readinessRejection('models list', { killed: true, signal: 'SIGTERM' }) }
		});
		expect.soft(failing.record.readiness, 'the record of a devin not ready does not keep each call’s kind and lengths alone').toEqual({
			devinVersion: { exitCode: 1, failure: 'exited with code 1', stdoutLength: 0, stderrLength: BANNER.length, version: null },
			modelsList: {
				exitCode: null,
				failure: `killed by SIGTERM, at its time bound of ${READINESS_CALL_MS} ms`,
				stdoutLength: listing.length,
				stderrLength: BANNER.length,
				configuredModel: 'glm-5-3-flash-high',
				listed: false
			}
		});
		const unstarted = await boot({
			'--version': { exitCode: null, error: readinessRejection('--version', { code: 'ENOENT', syscall: 'spawn devin' }) },
			'models list': { exitCode: 0, stdout: `${BANNER}GPT 5   gpt-5\n` }
		});
		expect.soft(unstarted.record.readiness?.devinVersion.failure, 'a readiness call that could not start is not recorded by its kind alone').toBe('could not start: ENOENT');
		for (const [what, b] of [
			['the ready boot', ready],
			['the boot of a devin not ready', failing],
			['the boot of a devin that could not start', unstarted]
		] as const) {
			const text = JSON.stringify(b.record);
			expect.soft(text, `${what}’s record holds devin’s login banner`).not.toMatch(EMAIL);
			expect.soft(text, `${what}’s record holds the home folder`).not.toContain(JSON.stringify(FIXTURE_HOME).slice(1, -1));
			expect.soft(text, `${what}’s record holds execFile’s words`).not.toContain('Command failed');
			expect.soft(text, `${what}’s record holds the listing’s words`).not.toContain('GPT 5');
		}
	});

	// ⭐⭐ L17b4 — design D93 (the lead's §15.5 (b)) — A PAID BOOT WHOSE `devin --version` HOLDS NO VERSION is refused for the Historian, naming its reply's
	// length, never its words: the version is read by the one reading (`devinVersionIn`), and the rule worded by the one definition, which the Historian's
	// own call words it by too.
	it('⛔ RED FIRST — L17b4 (§15.5 (b)): a paid boot whose `devin --version` reply holds no version is refused for the Historian by the reply’s length, never its words', async () => {
		const store = join(folder('boot-no-version'), 'demo.sqlite');
		writeFileSync(store, '');
		const reply = `${BANNER}update available\n`;
		const b = await bootOf({
			paid: true,
			env: { ...keys, [PHASE7_PRIOR_CALLS_VARIABLE]: '3' },
			serverEnv: { RPH_DEMO_MODE: 'server', JPWB_HARNESS: '1', JPWB_SEED: 'empty', JPWB_DEMO_DB: store, JPWB_HISTORIAN_CALL_MS: '600000' },
			store,
			run: scripted({ ...READY, '--version': { exitCode: 0, stdout: reply } }).run
		});
		expect.soft(b.refusals, 'the boot is not refused for the Historian by the reply’s length alone').toEqual([
			'the Historian could not run in this paid run, so a unit its declared reviews reject could not be judged (L17b2 ruling 6 (C)): ' +
				`devin's reply to \`devin --version\` holds no version (${reply.length} characters; devin's own words are not recorded, REG-F-685), and the ` +
				"Historian's two tool lists were measured at 3000.11.234: they are true of that version alone, so it is not run (L17b2 ruling 2 (A))"
		]);
		expect.soft(JSON.stringify(b.record), 'the boot record holds devin’s login banner').not.toMatch(EMAIL);
	});

	// ⭐⭐ L17b4 — design D93 widened to the boot (the lead's §15.5 (a); round 3, l17b4-facts.md §16.6) — A RUNNER THAT HANDS NO ERROR FOR A CALL THAT DID
	// NOT EXIT 0 is read by the exit code it gave, as execFile's error carries it (`readinessCallOf`): its kind is that exit, never none of the kinds.
	it('⛔ RED FIRST — L17b4 (§15.5 (a)): a runner that hands no error for a call that did not exit 0 is recorded, and refused, by the exit code it gave', async () => {
		const run: ProgramRunner = async (_program, args) =>
			args[0] === '--version'
				? { exitCode: 2, stdout: '', stderr: '', error: null }
				: { exitCode: 0, stdout: 'GLM-5.3 Flash Max   glm-5-3-flash-max\n', stderr: '', error: null };
		const r = await reviewerReadiness('glm-5-3-flash-max', run);
		expect.soft(r.devinVersion.failure, 'a failed call with no error is not recorded by the exit it gave').toBe('exited with code 2');
		expect.soft(readinessRefusals(r), 'a failed call with no error is not refused by the exit it gave').toEqual([
			'`devin --version` exited with code 2 (lane/boot.json keeps no word of its output: run `devin --version` yourself to see it)'
		]);
	});
});

// ── THE STORE, AS THE RUN READS IT (`REG-F-540`) ────────────────────────────────────────────────────────────────────

const unitState = (
	lifecycleState: string,
	executionState: string,
	assuranceState: string,
	planStepState: string | null
): UnitState => ({ lifecycleState, executionState, assuranceState, planStepState });
/** What Begin & Execute leaves a unit that completed — the root's TRANSFORMATION too — and one that stopped (K1). */
const COMPLETED = unitState('EXECUTING', 'SUCCEEDED', 'UNASSESSED', 'SUCCEEDED');
const STOPPED = unitState('EXECUTING', 'RUNNING', 'UNASSESSED', 'RUNNING');
/** ⭐ P7-6R R-1b — a phase the floor refused, WAITING for a person's choice. */
const WAITING = unitState('EXECUTING', 'WAITING', 'UNASSESSED', 'WAITING');
/** ⭐ P7-6R R-1c — a waiting phase abandoned: its step cancelled. */
const ABANDONED = unitState('ABANDONED', 'WAITING', 'UNASSESSED', 'CANCELLED');
const ASSURED = unitState('UNDER_ASSURANCE', 'SUCCEEDED', 'SATISFIED', 'SUCCEEDED');
/** ⭐ `E12F` F3 — left under assessment by a declared review that did not conclude (`REG-D-112` (a)). */
const ASSESSING = unitState('UNDER_ASSURANCE', 'SUCCEEDED', 'ASSESSING', 'SUCCEEDED');
const SATISFIED = unitState('SATISFIED', 'SUCCEEDED', 'SATISFIED', 'SUCCEEDED');

describe('⭐ the store, as the run reads it after every act (REG-F-540)', () => {
	it('⛔ a unit’s axes and its LAST plan’s step — each field one the product’s contract declares', () => {
		// ⭑ HELD TO THE PRODUCT: each name read here is a field of the object the dump carries.
		expect(Object.keys(ProfessionalWorkUnitSchema.shape)).toEqual(
			expect.arrayContaining([
				'title',
				'undertakingId',
				'workLifecycleState',
				'executionState',
				'assuranceState'
			])
		);
		expect(Object.keys(ExecutionPlanSchema.shape)).toEqual(
			expect.arrayContaining(['workUnitId', 'steps'])
		);
		expect(Object.keys(ExecutionStepSchema.shape)).toContain('stepState');
		const snap = {
			pwus: [
				{
					id: 'pwu_1',
					state: {
						workLifecycleState: 'EXECUTING',
						executionState: 'SUCCEEDED',
						assuranceState: 'UNASSESSED'
					}
				},
				{ id: 'pwu_2', state: { workLifecycleState: 'PROPOSED' } }
			],
			executionPlans: [
				{ id: 'pln_a', state: { workUnitId: 'pwu_1', steps: [{ stepState: 'FAILED' }] } },
				{ id: 'pln_b', state: { workUnitId: 'pwu_9', steps: [{ stepState: 'RUNNING' }] } },
				{
					id: 'pln_c',
					state: {
						workUnitId: 'pwu_1',
						steps: [{ stepState: 'QUEUED' }, { stepState: 'SUCCEEDED' }]
					}
				}
			]
		} as unknown as EngineSnapshot;
		expect(unitStateOf(snap, 'pwu_1')).toEqual(COMPLETED);
		expect(unitStateOf(snap, 'pwu_2')).toEqual({
			lifecycleState: 'PROPOSED',
			executionState: null,
			assuranceState: null,
			planStepState: null
		});
	});

	it('⛔ D8 — the reviewer calls the store records: EVERY ASSURANCE exchange, thrown and retried ones among them, and no try', () => {
		expect(ModelExchangeSchema.shape.plane.options).toContain('ASSURANCE');
		const exchange = (plane: string, exchangeRole: string, disposition: string) => ({
			id: `mx_${plane}_${exchangeRole}_${disposition}`,
			state: { plane, exchangeRole, disposition }
		});
		const snap = {
			modelExchanges: [
				exchange('EXECUTION', 'INITIAL', 'ACCEPTED'),
				exchange('ASSURANCE', 'INITIAL', 'NO_RESPONSE'),
				exchange('ASSURANCE', 'RETRY', 'ACCEPTED'),
				exchange('ASSURANCE', 'INITIAL', 'REJECTED')
			],
			evidence: [],
			artifacts: []
		} as unknown as EngineSnapshot;
		expect(recordedReviewerCalls(snap), 'the limit counted something other than every call').toBe(
			3
		);
	});

	// ⭐⭐ `JAN-EXEC` Phase 7, package Z2a — D51 (`REG-D-146`): the decision model's requests are ASSURANCE exchanges too, and never a
	// reviewer call — so the lane's limit, read before every paid act, counts none of them (`isDecisionModelExchange`).
	it('⛔ Z2a (D51) — the lane’s limit counts no decision-model request: known by its identity', () => {
		const snap = {
			modelExchanges: [
				{ id: 'mx_r', state: { plane: 'ASSURANCE', exchangeRole: 'INITIAL', disposition: 'ACCEPTED' } },
				...['c00', 's00'].map((k) => ({
					id: `mx_${k}`,
					state: {
						plane: 'ASSURANCE',
						exchangeRole: 'INITIAL',
						disposition: 'ACCEPTED',
						resolvedProvider: { availability: 'REPORTED', evidence: 'PROVIDER_REPORTED', value: 'ollama' }
					}
				}))
			],
			evidence: [],
			artifacts: []
		} as unknown as EngineSnapshot;
		expect(recordedReviewerCalls(snap), 'a decision-model request counted against the paid limit').toBe(1);
	});
});

/**
 * ~~⭐ R3-B's fix round, F1 — WHAT THE ONE RULE COUNTS BEFORE A PHASE, AND BEFORE THE RULE'S RE-RUN OF ITS WORK: a model unit's
 * worst case, each try's review and each reviewed command's, (3 + 32) × 4 = 140; AND BEFORE THE RULE'S RE-RUN OF A STOPPED
 * PHASE'S REVIEW: a re-review's worst case, (1 + 32) × 4 = 132.~~ ⛔ `REG-D-114` (14), as amended 2026-10-16: a phase's whole
 * worst case would refuse every phase once about 306 calls are spent ⭐ (at the limit of 450; ~~at today's 600, once 456 are:
 * 600, less the 4 held back and the phase's 140~~ ~~⭐ at today's 650, once 506 are: 650, less the 4 held back and the
 * phase's 140, P6 package L, F1; `REG-D-120` Q15~~ ~~⭐ at today's 800, once 656 are: 800, less the 4 held back and the
 * phase's 140, package Q, F5; `REG-D-123` Q26~~ ~~⭐ at today's 900, once 756 are: 900, less the 4 held back and the
 * phase's 140, the review in parts, package C, B6; `REG-D-126` Q32~~ ⭐ at today's 1000, once 856 are: 1000, less the 4 held
 * back and the phase's 140, the review in parts, package I, B8b; `REG-D-131` Q37).
 * ~~⭐ `REG-D-114` (14), as amended 2026-10-16 — WHAT THE ONE RULE COUNTS BEFORE A PHASE, BEFORE THE RULE'S RE-RUN OF ITS WORK OR
 * OF ITS REVIEW, AND BEFORE A MODEL ROOT'S PRESS: ONE TRY'S RESERVE, a review of up to `reviewerCallsPerTry` calls — 4, D8's
 * own rule: the lane checks the limit again before every later press.~~ ⛔ SUPERSEDED BY THE SPONSOR'S RULING (`REG-D-135` (4),
 * Q44; design D16): a press's own spend carried the total past the limit, for nothing checked it during the press.
 * ⭐⭐ `JAN-EXEC` Phase 7, package L — D16 — WHAT THE ONE RULE COUNTS BEFORE EACH PRESS: THE PRESS'S WHOLE WORST CASE. Before a
 * phase's Begin & Execute, the rule's re-run of its work and a MODEL root's press, (3 tries + 32 retained command runs) × 6
 * calls = 210; before the rule's re-run of a stopped phase's review, its refused reviews × 6 — and where the store names none
 * (these hands' store holds no review), every review the stopped attempt holds, (1 work product + 32 command runs) × 6 = 198.
 * ⛔ Restated, never read from the lane, so a figure the lane moved fails here.
 */
const WHOLE_PRESS = (3 + 32) * 6;
/** ⭐ D16 — a re-run of a stopped phase's review whose refused reviews the store cannot name: the attempt's every review. */
const REREVIEW_UNREAD = (1 + 32) * 6;
/** ⭐ D16 — what a check says it counted ahead of its act (`LimitCheck.counted`), restated. ~~'one try’s reserve'~~ */
const COUNTED_PRESS = 'its whole press’s worst case, (3 tries + 32 command runs) × 6 calls';
const COUNTED_REREVIEW_UNREAD =
	'its refused reviews’ worst case — the store names none, so every review the attempt holds, (1 work product + 32 command runs) × 6 calls';
const COUNTED_SIGN_OFF = 'its declared reviews’ worst case';

// ⭐⭐ `JAN-EXEC` Phase 7, package L — D16 (`REG-D-135` (4); design D16): before the rule's re-run of a stopped phase's REVIEW the
// lane counts the refused reviews it re-runs × 6 — the server re-runs only those (`rerunReview`, `stoppedUnitOf`'s refusals):
// the stopped attempt's work product and each of its command evidence whose floor is not SATISFIED. Read from the dump as the
// server reads the store; where it names no stopped attempt, NONE — the caller then counts every review the attempt can hold.
describe('⭐⭐ package L — D16: the refused reviews a re-run of a stopped phase’s review re-runs, read from the store', () => {
	const FLOOR = ['floor.schema-invariant', 'floor.identity-provenance', 'floor.reasoning-review'];
	/** The three floor policies' assessments over `subject`, every one SATISFIED but `refusedBy`'s, at `at`. */
	const floorOver = (subject: string, at: string, refusedBy?: string) =>
		FLOOR.map((policy, i) => ({
			id: `asmt_${subject}_${i}_${at}`,
			state: {
				subjectObjectIds: [subject],
				assurancePolicyId: policy,
				assessmentState: policy === refusedBy ? 'INCONCLUSIVE' : 'SATISFIED',
				updatedAt: at
			}
		}));
	/** A unit whose plan's step waits on attempt `step_1#2`, an earlier attempt's work product beside it. */
	const stopped = (stepType = 'MODEL_GENERATION', over: { assessments?: unknown[] } = {}) =>
		({
			executionPlans: [
				{
					id: 'pln_1',
					state: {
						workUnitId: 'pwu_r',
						status: 'ACTIVE',
						steps: [
							{
								id: 'step_1',
								stepType,
								stepState: 'WAITING',
								inputBindings: stepType === 'ASSURANCE_INVOCATION' ? [{ artifactId: 'art_2', required: true }] : []
							}
						]
					}
				}
			],
			artifacts: [
				{ id: 'art_1', state: { producingExecutionAttemptId: 'step_1#1' } },
				{ id: 'art_2', state: { producingExecutionAttemptId: 'step_1#2' } }
			],
			evidence: [
				{ id: 'evd_old', state: { contentReference: { producingExecutionAttemptId: 'step_1#1' } } },
				{ id: 'evd_a', state: { contentReference: { producingExecutionAttemptId: 'step_1#2' } } },
				{ id: 'evd_b', state: { contentReference: { producingExecutionAttemptId: 'step_1#2' } } }
			],
			assessments: over.assessments ?? [
				...floorOver('art_1', '2026-10-25T10:00:00.000Z', 'floor.reasoning-review'),
				...floorOver('evd_old', '2026-10-25T10:00:00.000Z', 'floor.reasoning-review'),
				// The stopped attempt: its work product refused, one command clean, one refused and then — later — still refused.
				...floorOver('art_2', '2026-10-25T11:00:00.000Z', 'floor.reasoning-review'),
				...floorOver('evd_a', '2026-10-25T11:00:00.000Z'),
				...floorOver('evd_b', '2026-10-25T11:00:00.000Z'),
				...floorOver('evd_b', '2026-10-25T11:30:00.000Z', 'floor.reasoning-review')
			]
		}) as unknown as EngineSnapshot;

	it('⭐ the stopped attempt’s work product and command evidence whose LATEST floor is not SATISFIED — never an earlier attempt’s, never a satisfied one', () => {
		// art_2 (refused) and evd_b (its latest assessment refused); evd_a is SATISFIED; art_1 and evd_old are attempt 1's.
		expect(refusedReviewsOf(stopped(), 'pwu_r')).toBe(2);
	});

	it('⭐ a re-review’s waiting step names its work product as its input: the same attempt, the same refusals', () => {
		expect(refusedReviewsOf(stopped('ASSURANCE_INVOCATION'), 'pwu_r')).toBe(2);
	});

	it('⛔ a floor policy with NO assessment leaves the subject refused: MISSING is not SATISFIED', () => {
		const partial = stopped('MODEL_GENERATION', {
			assessments: [
				...floorOver('art_2', '2026-10-25T11:00:00.000Z'),
				...floorOver('evd_a', '2026-10-25T11:00:00.000Z'),
				...floorOver('evd_b', '2026-10-25T11:00:00.000Z').filter((a) => a.state.assurancePolicyId !== 'floor.identity-provenance')
			]
		});
		expect(refusedReviewsOf(partial, 'pwu_r')).toBe(1);
	});

	it('⛔ no stopped attempt in the store — no waiting step, or no work product of it — and it names NONE (undefined), never zero', () => {
		const none = { ...stopped(), executionPlans: [] } as unknown as EngineSnapshot;
		expect(refusedReviewsOf(none, 'pwu_r')).toBeUndefined();
		const noWork = { ...stopped(), artifacts: [] } as unknown as EngineSnapshot;
		expect(refusedReviewsOf(noWork, 'pwu_r')).toBeUndefined();
		expect(refusedReviewsOf(stopped(), 'pwu_other')).toBeUndefined();
	});

	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package N's check, finding 4 (design D9, D16) — ONE ATTEMPT, TWO TRIES: each try records its own work
	 * product (RD6) and each try's runs are joined in the try, each evidence naming its try (`producingTry`). The stop is the
	 * refused try's — the try that made the attempt's last work product — as `stoppedUnitOf` reads it, and `rerunReview`
	 * re-runs that try's refused floors alone. `tryOne` is how try 1's command names its try: by number, or not at all.
	 */
	const twoTries = (tryOne: 'named' | 'unnamed' = 'named') =>
		({
			...stopped(),
			artifacts: [
				{ id: 'art_t1', state: { producingExecutionAttemptId: 'step_1#1' } },
				{ id: 'art_t2', state: { producingExecutionAttemptId: 'step_1#1' } }
			],
			evidence: [
				{
					id: 'evd_t1',
					state: { contentReference: { producingExecutionAttemptId: 'step_1#1', ...(tryOne === 'named' ? { producingTry: 1 } : {}) } }
				},
				{ id: 'evd_t2', state: { contentReference: { producingExecutionAttemptId: 'step_1#1', producingTry: 2 } } }
			],
			assessments: [
				// Try 1: its command refused (its finding went back to the model); try 2: its work product and its command refused.
				...floorOver('art_t1', '2026-10-25T10:00:00.000Z'),
				...floorOver('evd_t1', '2026-10-25T10:00:00.000Z', 'floor.reasoning-review'),
				...floorOver('art_t2', '2026-10-25T11:00:00.000Z', 'floor.reasoning-review'),
				...floorOver('evd_t2', '2026-10-25T11:00:00.000Z', 'floor.reasoning-review')
			]
		}) as unknown as EngineSnapshot;

	it('⛔ package N’s check, finding 4 — a two-try attempt: the REFUSED TRY’s reviews alone, as the server re-runs them — never an earlier try’s', () => {
		// ⛔ RED BEFORE, driven: 3 — every refused command evidence of the attempt, try 1's among them, which `stoppedUnitOf`
		// leaves out and `rerunReview` never re-runs: D16's "refused reviews being re-run × 6" over-counted by one review.
		expect(refusedReviewsOf(twoTries(), 'pwu_r'), 'try 1’s refused command was counted as one the re-run re-runs').toBe(2);
	});

	it('⭑ package N’s check, finding 4 CONTROL — a command naming no try (joined after the loop, before package N) is the attempt’s, as the server reads it', () => {
		expect(refusedReviewsOf(twoTries('unnamed'), 'pwu_r')).toBe(3);
	});
});

describe('⭐ D8 — the limit, and D5 — what the run records of each unit', () => {
	// ⭐ P7-6R — the limit is 200 since `REG-D-105` (1), which amends `REG-D-102` (4)'s 150.
	// ⭑ `REG-D-108` — THE ARITHMETIC IS READ AGAINST THE LIMIT, NOT A COPY OF IT. These cases pinned 200 and went red when the
	// sponsor raised the limit to 230; what they hold is the boundary (one under starts, the limit does not), which a
	// typed number only restates. The limit's VALUE is pinned once, against the register (`live-exec-lane-config.test.ts`).
	// ⭐⭐ ONE RULE (the lead's delegated decision of 2026-10-16, registered as REG-D-114 (14)) — ~~prior + recorded + the reserve
	// must total UNDER the sponsor's limit: one under it starts a phase, the limit does not~~: prior + recorded + the reserve +
	// what the act counts must total AT MOST the limit. ~~Before a phase the act counts its first call, so a phase starts with
	// exactly that call left — the same phases as before — and the record says so.~~ ~~⭐ R3-B's fix round (F1): before a phase
	// the act counts its worst case, a model unit's, so a phase starts only with that many calls left under the limit.~~
	// ⭐ `REG-D-114` (14), as amended 2026-10-16: before a phase the act counts one try's reserve, so a phase starts while one
	// try's review still fits — and the record says what it counted.
	// ⭐ Package L — D16 (`REG-D-135` (4)): ~~a phase starts with one try’s reserve reaching it~~ — with its WHOLE PRESS reaching it.
	it('⛔ ONE RULE — prior + recorded + the reserve + what the act counts must total AT MOST the sponsor’s limit: a phase starts with its whole press reaching it, not past it', () => {
		const L = PHASE7_PAID_LIMIT;
		expect(PHASE7_NEGATIVE_CONTROL_RESERVE).toBe(4);
		expect(limitCheck(L - 4 - WHOLE_PRESS - 45, 45, WHOLE_PRESS, COUNTED_PRESS)).toEqual({
			prior: L - 4 - WHOLE_PRESS - 45,
			recorded: 45,
			reserve: 4,
			ahead: WHOLE_PRESS,
			counted: COUNTED_PRESS,
			total: L,
			limit: L,
			allowed: true
		});
		expect(limitCheck(L - 4 - WHOLE_PRESS - 45, 46, WHOLE_PRESS, COUNTED_PRESS).allowed).toBe(false);
		expect(limitCheck(0, L - 4 - WHOLE_PRESS + 1, WHOLE_PRESS, COUNTED_PRESS).allowed).toBe(false);
		// ⭑ The rule is the same for every act, whatever it counts: at the limit let through, one past it held back.
		expect([limitCheck(L - 20, 0, 16, COUNTED_SIGN_OFF).allowed, limitCheck(L - 20, 1, 16, COUNTED_SIGN_OFF).allowed, limitCheck(L - 4, 0, 0, 'none: it runs no model').allowed]).toEqual([
			true,
			false,
			true
		]);
	});

	const state = (executionState: string, planStepState: string): UnitState => ({
		lifecycleState: 'EXECUTING',
		executionState,
		assuranceState: 'UNASSESSED',
		planStepState
	});

	it('⛔ a unit stopped unless its press was accepted AND the store reads its execution and its step SUCCEEDED (REG-F-540)', () => {
		expect(stoppedAfter('success', state('SUCCEEDED', 'SUCCEEDED'))).toBe(false);
		expect(stoppedAfter('failure', state('RUNNING', 'RUNNING'))).toBe(true);
		expect(
			stoppedAfter('success', state('RUNNING', 'SUCCEEDED')),
			'the envelope alone is not the record'
		).toBe(true);
		expect(stoppedAfter('success', state('SUCCEEDED', 'RUNNING'))).toBe(true);
		expect(stoppedAfter(null, state('SUCCEEDED', 'SUCCEEDED')), 'a press with no answer').toBe(
			true
		);
	});

	// ⛔ MOVED 2026-10-25 (`JAN-EXEC` Phase 7, package M; `REG-D-135` (2); design D6, which names it) — ~~"D5 — a phase ran on an
	// unassured upstream when an EARLIER PHASE stopped; the root is their parent, not their upstream"~~: the old rule read ANY
	// earlier phase's stop (`upstreamNotAssured(units, order)`), so an unrelated stop marked a unit whose own producers were
	// accepted. Its expectations, struck: root stopped -> requirements false; requirements fine -> design false; design
	// stopped -> design false (not its own upstream), implementation and end-to-end TRUE. Restated below on the unit's OWN
	// producers, read from the store.
	it('⭐ THE PREDICTED RED (D6) — `upstreamNotAssured` reads the unit’s OWN producers: false when they are accepted and an UNRELATED unit stopped; true when one of its own is not accepted', () => {
		const snap = (states: Readonly<Record<string, string>>, waits: Readonly<Record<string, string[]>>): EngineSnapshot =>
			({
				pwus: Object.entries(states).map(([id, workLifecycleState]) => ({
					id,
					state: { objectType: 'PROFESSIONAL_WORK_UNIT', workLifecycleState, dependencyIds: waits[id] ?? [] }
				}))
			}) as unknown as EngineSnapshot;
		// The consumer's producer is SATISFIED; an unrelated phase STOPPED (still EXECUTING, waiting).
		const s = snap({ producer: 'SATISFIED', unrelated: 'EXECUTING', consumer: 'PROPOSED' }, { consumer: ['producer'] });
		expect(upstreamNotAssured(s, 'consumer'), 'an unrelated stop marked a unit whose own producer is accepted').toBe(false);
		// ⭑ THE PAIR: its own producer not accepted — EXECUTING, CONDITIONALLY_SATISFIED, ABANDONED — reads true.
		for (const state of ['EXECUTING', 'CONDITIONALLY_SATISFIED', 'ABANDONED'])
			expect(
				upstreamNotAssured(snap({ producer: state, consumer: 'PROPOSED' }, { consumer: ['producer'] }), 'consumer'),
				`its own producer ${state}`
			).toBe(true);
		// ⭑ RECOMPOSED and BASELINED are accepted, as SATISFIED is; a unit that waits for nothing has no upstream to fault.
		for (const state of ['RECOMPOSED', 'BASELINED'])
			expect(upstreamNotAssured(snap({ producer: state, consumer: 'PROPOSED' }, { consumer: ['producer'] }), 'consumer')).toBe(false);
		expect(upstreamNotAssured(snap({ alone: 'PROPOSED' }, {}), 'alone')).toBe(false);
	});

	it('⭐ each unit starts unpressed: no id, no press, no state — `null`, never a `false` that reads as “it ran”', () => {
		expect(unpressed(PHASE7_ARCHIVE_UNITS)[1]).toEqual({
			order: 2,
			slug: 'requirements',
			title: 'Requirements',
			unitId: null,
			archive: '02-requirements',
			beginExecute: null,
			after: null,
			stopped: null,
			upstreamNotAssured: null,
			limitCheck: null,
			recovery: [],
			signOff: null,
			// ⭐ Package M (D4, D6) — and why it was never pressed, null until the run says.
			notStarted: null
		});
	});
});

// ── THE RUN ITSELF, ON HANDS MADE HERE ───────────────────────────────────────────────────────────────────────────────

const answered = (envelopeType: EnvelopeType, status = 200): ActionOutcome => ({
	status,
	envelopeType,
	rawBody: `{"type":"${envelopeType}"}`,
	decoded: {},
	timedOutAfterMs: null,
	requestFailure: null
});
/**
 * ⭐ E12's re-review F1 — what the run record keeps of a sign-off act that was answered (`answered`), and the store after it;
 * ⭐ F4 — with its refusal, in the server's words, when it was not accepted.
 */
const actAnswered = (envelopeType: EnvelopeType, after: UnitState): SignOffAct => ({
	status: 200,
	envelopeType,
	timedOutAfterMs: null,
	requestFailure: null,
	refusal: envelopeType === 'success' ? null : `{"type":"${envelopeType}"}`,
	after
});
const OUTLASTED: ActionOutcome = {
	status: null,
	envelopeType: null,
	rawBody: null,
	decoded: null,
	timedOutAfterMs: PHASE7_UNIT_ALLOWANCE_MS,
	requestFailure: null
};
const LOST_IN_TRANSIT: ActionOutcome = {
	...OUTLASTED,
	timedOutAfterMs: null,
	requestFailure: 'net::ERR_EMPTY_RESPONSE'
};

interface Script {
	readonly paid: boolean;
	readonly prior?: number;
	readonly initialStates?: Readonly<Record<string, UnitState>>;
	readonly dependencies?: Readonly<Record<string, readonly string[]>>;
	readonly currentSlugs?: readonly string[];
	readonly previouslyStaged?: readonly string[];
	readonly inheritedRoundRows?: FixtureRoundRows;
	readonly refusals?: readonly string[];
	/** Each unit's press, by slug: what came back, the store after it, and the reviewer calls it recorded. */
	readonly presses: Readonly<
		Record<string, { outcome: ActionOutcome; after: UnitState; calls?: number }>
	>;
	/**
	 * Each unit's sign-off, by slug: Record Assurance (null: not offered), Mark Satisfied, and the store after each — and
	 * `calls`, the model calls Record Assurance recorded: ~~a sign-off calls no model (D11)~~ ⛔ `E12F` F1: since E2 it asks
	 * the reviewer for one review per declared policy, so a dry run must never press it, and the limit counts what it did.
	 */
	readonly signOffs?: Readonly<
		Record<
			string,
			{
				ra: ActionOutcome | null;
				raAfter?: UnitState;
				ms?: ActionOutcome;
				msAfter?: UnitState;
				calls?: number;
				recorded?: FixtureRoundRows;
				/**
				 * ⭐⭐ Package L16 — D71 (`REG-D-163` (2)) — after a refused Record Assurance with no declared re-run offered: whether the row
				 * offers re-running the work its declared reviews rejected (absent: no such offer, its read not logged, so a script written
				 * before D71 reads its calls as before), what the act came to — its answer, the store after it, the reviewer calls it recorded —
				 * and `again`, the sign-off after it, read as this one is.
				 */
				rejected?: RejectedScript;
				/**
				 * ⭐⭐ L17b2 (D82) — the round's loop (`LoopScript`), as `SignOffScript` has it: this element's type named it nowhere, so a script giving one did not
				 * type-check (`tsc -p verif`), though it ran. A type alone: what the hands read of it is unchanged.
				 */
				loop?: LoopScript;
				/**
				 * ⭐ `E12F` F3 — after a refused Record Assurance: whether the row offers re-running the declared reviews that did
				 * not conclude, and what the re-run came to — its answer, the store after it, the reviewer calls it recorded.
				 */
				rerun?: { offered: boolean; outcome?: ActionOutcome; after?: UnitState; calls?: number };
			}
		>
	>;
	/** The model exchanges the store holds besides reviews: a dry run's must be none. */
	readonly executorExchanges?: number;
	/**
	 * ⭐ Package L — D16 (`REG-D-135` (4)) — the units, by slug, whose store NAMES their stopped attempt's refused reviews, and how
	 * many: the unit's last plan ACTIVE with its step's id and type, the attempt's work product and `n − 1` command evidence, and
	 * each one's floor recorded INCONCLUSIVE (`refusedReviewsOf` reads them as the server does). A unit not named holds none, as
	 * these hands' store always did — so the lane counts every review the attempt could hold.
	 */
	readonly refusedReviews?: Readonly<Record<string, number>>;
	/** The unit titles the setup reads: the five, unless said. */
	readonly titles?: readonly string[];
	/**
	 * ⭐⭐ L17b2 (ruling 15; the lead's §16) — each unit's TYPE's name, by slug, as the store holds it (`pwuTypeId` → `pwuTypes`), where the workhorse is
	 * read: given, the store holds a type per unit, named as said or else as the unit is titled; absent, the store holds no type, as before.
	 */
	readonly typeNames?: Readonly<Record<string, string>>;
	/**
	 * ⭐⭐ L17c-3 (design D79; the lead's §8.71 rulings 53 and 54) — each unit's TYPE's declared discharge, by slug (`workDischarge`: `MODEL`, `HUMAN`), and
	 * §3.2's tree as instantiation records it: given, the store holds a type per unit, as `typeNames` has it (named as said there, else as the unit is
	 * titled), each declaring the discharge said here and none where none is said, and each of the four phases names the root as its parent
	 * (`parentWorkUnitId`); absent, the store holds no parent, and a type only where `typeNames` names the types, as before.
	 */
	readonly discharges?: Readonly<Record<string, string>>;
	/**
	 * ⭐⭐ L17b2 (§18; ruling 16) — the Historian's time bound as the server was handed it (`JPWB_HISTORIAN_CALL_MS`), on the boot's overlay: absent, the
	 * overlay holds none, as before.
	 */
	readonly historianCallMs?: string;
	/** The read, counted from 1, that throws as a server gone would. */
	readonly readThrowsAt?: number;
	/**
	 * ⭐ E12's polish (fix3's F1) — the unit, by slug, whose Mark Satisfied hand throws before it presses, as its wait for
	 * Record Assurance to leave the row does at its bound (`markSatisfied`).
	 */
	readonly markSatisfiedThrowsOn?: string;
	/**
	 * ⭐ P7-6R R-1f — what each unit's row offers after a stop, by slug, and what each recovery act came to: the answer, the
	 * store after it, and the reviewer calls it recorded. A unit not named offers no re-run.
	 */
	readonly recoveries?: Readonly<
		Record<
			string,
			{
				readonly offers: RecoveryOffers;
				/**
				 * ⭐ P7-6 B3 — what the row offers when it is read again, after a re-run; the first offers, unless said. A unit
				 * no longer WAITING offers no abandonment's field (`+page.svelte`).
				 */
				readonly offersAfter?: RecoveryOffers;
				/**
				 * ⭐ P7-6 B3 — `newPlan`: whether the act's server answer DISPATCHED a plan revision, so the store holds a new
				 * plan B (RD5). A re-run does, unless the server refused it before dispatching anything (`false`); an
				 * abandonment never does.
				 */
				readonly acts?: Partial<
					Record<
						RecoveryAct,
						{ outcome: ActionOutcome; after: UnitState; calls?: number; newPlan?: boolean }
					>
				>;
			}
		>
	>;
}

/**
 * ⭐ Package L — D16 — the store a named unit's stopped attempt leaves (`Script.refusedReviews`): attempt `step_pwu_<slug>_1#1`'s
 * work product, `n − 1` command evidence, and each one's three floor policies recorded, the review INCONCLUSIVE — the refusals
 * the server's `rerunReview` re-runs (`stoppedUnitOf`).
 */
function refusedStore(named: Readonly<Record<string, number>>) {
	const artifacts: ObjectRowLike[] = [];
	const evidence: ObjectRowLike[] = [];
	const assessments: ObjectRowLike[] = [];
	for (const [slug, n] of Object.entries(named)) {
		const attempt = `step_pwu_${slug}_1#1`;
		const subjects = [`art_${slug}`, ...Array.from({ length: n - 1 }, (_, k) => `evd_${slug}_${k + 1}`)];
		artifacts.push({ id: subjects[0]!, state: { producingExecutionAttemptId: attempt } });
		for (const id of subjects.slice(1)) evidence.push({ id, state: { contentReference: { producingExecutionAttemptId: attempt } } });
		for (const subject of subjects)
			for (const policy of ['floor.schema-invariant', 'floor.identity-provenance', 'floor.reasoning-review'])
				assessments.push({
					id: `asmt_${subject}_${policy}`,
					state: {
						subjectObjectIds: [subject],
						assurancePolicyId: policy,
						assessmentState: policy === 'floor.reasoning-review' ? 'INCONCLUSIVE' : 'SATISFIED',
						updatedAt: '2026-10-25T11:00:00.000Z'
					}
				});
	}
	return { artifacts, evidence, assessments };
}
type ObjectRowLike = { readonly id: string; readonly state: Record<string, unknown> };

interface FixtureRoundRows {
	readonly events: readonly (StageEventRow & Record<string, unknown>)[];
	readonly assessments: readonly ObjectRowLike[];
	readonly evidence: readonly ObjectRowLike[];
}

interface ContinuedLaneFixture {
	readonly metadata: {
		readonly predecessorId: string;
		readonly pwaId: string;
		readonly undertakingId: string;
		readonly inheritedExchangeIds: readonly string[];
		readonly inheritedReviewerCalls: number;
		readonly inheritedEventCutoff: { readonly eventCount: number; readonly lastEventId: string };
	};
	readonly read: (snapshot: EngineSnapshot) => EngineSnapshot;
	readonly rejectFreshSetup?: boolean;
}

/** A run folder of its own, a store made here, and the hands the run uses, each call logged in order. */
function laneOf(script: Script, continued?: ContinuedLaneFixture) {
	const lane = openLane(folder('lane'));
	const calls: string[] = [];
	/** ⭐ R3-B F2 — each sign-off press the lane asked for, and the bound it gave it. */
	const bounds: [string, number | undefined][] = [];
	const archives: ArchiveCall[] = [];
	const store = new Map<string, UnitState>();
	/** ⭐ P7-6 B3 — each unit's plans: a re-run supersedes the last, whose step it cancels, and adds plan B (RD5). */
	const plans = new Map<string, number>();
	const recoveryReads = new Map<string, number>();
	const observedReplacements = new Map<string, string>();
	const idOf = (slug: string) => `pwu_${slug}`;
	// A continued lane derives its record slugs from title and current order. This fixture's script names rows by their stable IDs.
	const scriptSlugOf = (unit: RunUnit): string =>
		continued !== undefined && unit.unitId?.startsWith('pwu_') ? unit.unitId.slice(4) : unit.slug;
	const axesOf = (state: UnitState | undefined) => ({
		workLifecycleState: state?.lifecycleState ?? 'PROPOSED',
		executionState: state?.executionState ?? 'NOT_STARTED',
		assuranceState: state?.assuranceState ?? 'UNASSESSED'
	});
	for (const [slug, state] of Object.entries(script.initialStates ?? {})) store.set(idOf(slug), state);
	const currentUnits = PHASE7_ARCHIVE_UNITS.filter((unit) => script.currentSlugs?.includes(unit.slug) ?? true);
	let roundRows = script.inheritedRoundRows;
	const appendRoundRows = (added: FixtureRoundRows | undefined): void => {
		if (added === undefined) return;
		roundRows = {
			events: [...(roundRows?.events ?? []), ...added.events],
			assessments: [...(roundRows?.assessments ?? []), ...added.assessments],
			evidence: [...(roundRows?.evidence ?? []), ...added.evidence]
		};
	};
	let reviewerCallCount = 0;
	let reads = 0;
	let onDisk: RunRecord | null = null;
	let onDiskAtMarkSatisfied: RunRecord | null = null;
	const refused = refusedStore(script.refusedReviews ?? {});
	const freshSnapshot = (): EngineSnapshot =>
		({
			undertakings: [{ id: 'und_1', state: { name: PHASE7_UNDERTAKING.name } }],
			pwus: currentUnits.flatMap((u) => {
				const id = idOf(u.slug);
				const visible = {
					id,
					state: {
						// ⭐ Package M (`REG-D-135` (2); design D1, D7) — what instantiation records of §3.2's PWA, which declares no
						// data flow: the root waits for its four phases, and each phase for nothing.
						objectType: 'PROFESSIONAL_WORK_UNIT',
						title: u.title,
						undertakingId: 'und_1',
						dependencyIds:
							script.dependencies?.[u.slug] ??
							(u.slug === 'root' ? currentUnits.filter((part) => part.slug !== 'root').map((part) => idOf(part.slug)) : []),
						inputRequirements: [],
						...axesOf(store.get(id)),
						// ⭐ L17b2 — and its type, where the script names the types (`Script.typeNames`).
						// ⭐ L17c-3 — ~~`...(script.typeNames === undefined ? {} : { pwuTypeId: `pwut_${u.slug}` })`~~: or their discharges (`Script.discharges`);
						// and, where it gives those, a phase's parent, the root, as instantiation records §3.2's tree.
						...(script.typeNames === undefined && script.discharges === undefined ? {} : { pwuTypeId: `pwut_${u.slug}` }),
						...(script.discharges === undefined || u.slug === 'root' ? {} : { parentWorkUnitId: idOf('root') })
					}
				};
				const successor = observedReplacements.get(id);
				if (successor === undefined) return [visible];
				const successorOf = (unitId: string): string => observedReplacements.get(unitId) ?? unitId;
				const parent = visible.state.parentWorkUnitId;
				return [
					{
						id,
						state: { ...visible.state, workLifecycleState: 'SUPERSEDED', supersedingWorkUnitId: successor }
					},
					{
						id: successor,
						state: {
							...visible.state,
							...axesOf(store.get(successor)),
							dependencyIds: visible.state.dependencyIds.map(successorOf),
							...(parent === undefined ? {} : { parentWorkUnitId: successorOf(parent) })
						}
					}
				];
			}),
			executionPlans: [...store].flatMap(([id, s]) =>
				s.planStepState === null
					? []
					: Array.from({ length: plans.get(id) ?? 1 }, (_, i) => {
							const last = i === (plans.get(id) ?? 1) - 1;
							// ⭐ D16 — a unit whose store names its refused reviews: its plans as the server's store holds them.
							const named = script.refusedReviews?.[id.slice('pwu_'.length)] !== undefined;
							return {
								id: i === 0 ? `pln_${id}` : `pln_${id}_${i + 1}`,
								// A superseded plan's step was cancelled with it; the last plan's is the unit's.
								state: {
									workUnitId: id,
									...(named ? { status: last ? 'ACTIVE' : 'SUPERSEDED' } : {}),
									steps: [
										{
											stepState: last ? s.planStepState : 'CANCELLED',
											...(named ? { id: `step_${id}_${i + 1}`, stepType: 'MODEL_GENERATION' } : {})
										}
									]
								}
							};
						})
			),
			modelExchanges: [
				...Array.from({ length: reviewerCallCount }, (_, i) => ({
					id: `mx_review_${i}`,
					state: { plane: 'ASSURANCE', exchangeRole: 'INITIAL', disposition: 'ACCEPTED' }
				})),
				...Array.from({ length: script.executorExchanges ?? 0 }, (_, i) => ({
					id: `mx_try_${i}`,
					state: { plane: 'EXECUTION' }
				}))
			],
			// ⭐ D16 — each named unit's stopped attempt: its work product, its command evidence, and their floors, refused.
			...refused,
			...(roundRows === undefined
				? {}
				: {
						events: roundRows.events,
						assessments: [...refused.assessments, ...roundRows.assessments],
						evidence: [...refused.evidence, ...roundRows.evidence]
					}),
			// ⭐ L17b2 — each unit's type, named as the script says, else as the unit is titled; none where the script names no type.
			// ⭐ L17c-3 — ~~`...(script.typeNames === undefined`~~ ~~`: { pwuTypes: PHASE7_ARCHIVE_UNITS.map((u) => ({ id: `pwut_${u.slug}`, state: { name:
			// script.typeNames?.[u.slug] ?? u.title } })) })`~~: or where it gives the types' discharges (`Script.discharges`), each type declaring the one
			// said, none where none is.
			// ⭐ L17c-3, amendment a (the lead's answer to round 1's question 1) — ~~`? {}`~~ ~~none where the script names no type~~: where it names none,
			// the store holds no type, and the snapshot holds the list empty (`pwuTypes: []`), as the real one always holds it (`EngineSnapshot.pwuTypes`,
			// `apps/rph-demo/e2e/support/harness.ts` 49; `/test-api/introspect`), so the lane reads the snapshot as its type says.
			...(script.typeNames === undefined && script.discharges === undefined
				? { pwuTypes: [] }
				: {
						pwuTypes: currentUnits.map((u) => ({
							id: `pwut_${u.slug}`,
							state: {
								name: script.typeNames?.[u.slug] ?? u.title,
								...(script.discharges?.[u.slug] === undefined ? {} : { workDischarge: script.discharges[u.slug] })
							}
						}))
					})
		}) as unknown as EngineSnapshot;
	const snapshot = (): EngineSnapshot => {
		const current = freshSnapshot();
		return continued?.read(current) ?? current;
	};
	/** ⭐⭐ Package L16 — D71 — how many times each unit's work was re-run after its declared reviews rejected it. */
	const rejectedRounds = new Map<string, number>();
	/**
	 * ⭐⭐ L17b2, Stage 3b — THE HARNESS'S BOUND, FOR A SCRIPT — never the lane's: how many times a script may have D71's re-run of one unit pressed
	 * before this harness stops it (`rerunRejectedWork`). ⛔ The lane has no count ~~(`REG-D-166` (6):~~ (`REG-D-166`'s MEANING (6), the lead's
	 * reading: "There is no retry count", and "the spend limit stays the one hard stop"): this bound is no rule of the run, and holds nothing of the
	 * product. No test's script presses the act more than a few times; the spend limit, 4,600 calls, ~~stops a round that records its whole worst
	 * case (236) after 19~~ ⭐ (L17c-2b; `REG-F-668`, restated 2026-11-20) stops rounds that each record their whole worst case (260) after about 17.
	 */
	const SCRIPTED_ROUNDS_BOUND = 50;
	/** A unit's sign-off script — ⭐ D71: the round after each re-run of its rejected work, where the script gives one. */
	const signOffOf = (unit: RunUnit): SignOffScript => {
		let s: SignOffScript = script.signOffs?.[scriptSlugOf(unit)] ?? { ra: null };
		for (let n = rejectedRounds.get(scriptSlugOf(unit)) ?? 0; n > 0 && s.rejected?.again !== undefined; n--) s = s.rejected.again;
		return s;
	};
	/**
	 * ⭐⭐ L17b2 (D82; the lead's §16) — THE ROUND'S LOOP AS THE PAGE SHOWS IT: a round is the unit's sign-off between two re-runs of its work; its stage,
	 * once pressed, is offered no more (`staged`); before it, no way back and no statement is shown (ruling 3); after it, the script's first offers, and
	 * after each re-ask the next (`loopReads`). A script with no loop reads as before: its D71 offer as its `rejected` says, and no read of the loop logged.
	 */
	const staged = new Set((script.previouslyStaged ?? []).map((slug) => slug + '#0'));
	const loopReads = new Map<string, number>();
	const roundOf = (unit: RunUnit): string => `${scriptSlugOf(unit)}#${rejectedRounds.get(scriptSlugOf(unit)) ?? 0}`;
	const loopNow = (unit: RunUnit): LoopOffers | undefined => {
		const loop = signOffOf(unit).loop;
		return loop === undefined || !staged.has(roundOf(unit)) ? undefined : loop.offers[loopReads.get(roundOf(unit)) ?? 0];
	};
	const hands: LaneHands = {
		setUp: async (note) => {
			calls.push('setUp');
			if (continued?.rejectFreshSetup === true) throw new Error('continued lane attempted fresh setup');
			note(null);
			const titles = script.titles ?? PHASE7_ARCHIVE_UNITS.map((u) => u.title);
			return new Map(
				titles.map((title) => [
					title,
					{
						id: idOf(PHASE7_ARCHIVE_UNITS.find((u) => u.title === title)?.slug ?? title),
						state: { undertakingId: 'und_1' }
					}
				])
			);
		},
		beginExecute: async (unit) => {
			calls.push(`beginExecute ${scriptSlugOf(unit)}`);
			const press = script.presses[scriptSlugOf(unit)];
			if (press === undefined) throw new Error(`the script presses no ${scriptSlugOf(unit)}`);
			store.set(unit.unitId!, press.after);
			reviewerCallCount += press.calls ?? 0;
			return press.outcome;
		},
		showOverview: async () => void calls.push('showOverview'),
		// ⭐ Package M (`REG-D-135` (2); design D3, D6) — THE PAGE'S OFFER, read from the rule the engine's refusal reads
		// (`startReadiness`) over this store, as the page's load reads it: offered where the engine would start the unit.
		startOffers: async (units) => {
			calls.push('startOffers');
			const snap = snapshot();
			const lookup = (id: string) => readinessUnitOf(id, snap.pwus.find((p) => p.id === id)?.state);
			return new Map(
				units.map((u): [string, StartOffer] => {
					if (lookup(u.unitId!)?.workLifecycleState !== 'PROPOSED') return [u.unitId!, { offered: false, reason: null, kinds: [] }];
					const r = startReadiness(u.unitId!, lookup);
					return [u.unitId!, { offered: r.startable, reason: r.reason, kinds: r.kinds }];
				})
			);
		},
		recoveryOffers: async (unit) => {
			calls.push(`recoveryOffers ${scriptSlugOf(unit)}`);
			const read = (recoveryReads.get(scriptSlugOf(unit)) ?? 0) + 1;
			recoveryReads.set(scriptSlugOf(unit), read);
			const recovery = script.recoveries?.[scriptSlugOf(unit)];
			return (
				(read > 1 ? recovery?.offersAfter : undefined) ??
				recovery?.offers ?? {
					rerunReview: false,
					rerunWork: false,
					abandon: false
				}
			);
		},
		recover: async (unit, act) => {
			calls.push(`recover ${scriptSlugOf(unit)} ${act}`);
			const r = script.recoveries?.[scriptSlugOf(unit)]?.acts?.[act];
			if (r === undefined) throw new Error(`the script recovers no ${scriptSlugOf(unit)} by ${act}`);
			// ⭐ P7-6 B3 — a re-run the server dispatched leaves a new plan B in the store; one refused before it, none.
			if (act !== 'abandonPwu' && (r.newPlan ?? true))
				plans.set(unit.unitId!, (plans.get(unit.unitId!) ?? 1) + 1);
			store.set(unit.unitId!, r.after);
			reviewerCallCount += r.calls ?? 0;
			return r.outcome;
		},
		recordAssurance: async (unit, timeoutMs) => {
			calls.push(`recordAssurance ${scriptSlugOf(unit)}`);
			bounds.push([`recordAssurance ${scriptSlugOf(unit)}`, timeoutMs]);
			const s = signOffOf(unit);
			if (s.raAfter) store.set(unit.unitId!, s.raAfter);
			appendRoundRows(s.recorded);
			reviewerCallCount += s.calls ?? 0;
			return s.ra;
		},
		// ⭐ `E12F` F1 — the row read, Record Assurance found or not, NOTHING pressed: no call recorded.
		recordAssuranceOffered: async (unit) => {
			calls.push(`offersRecordAssurance ${scriptSlugOf(unit)}`);
			return signOffOf(unit).ra !== null;
		},
		// ⭐ `E12F` F3 — the row's declared re-run, and the act.
		declaredRerunOffered: async (unit) => {
			calls.push(`offersDeclaredRerun ${scriptSlugOf(unit)}`);
			return signOffOf(unit).rerun?.offered === true;
		},
		rerunDeclared: async (unit, timeoutMs) => {
			calls.push(`rerunDeclared ${scriptSlugOf(unit)}`);
			bounds.push([`rerunDeclared ${scriptSlugOf(unit)}`, timeoutMs]);
			const r = signOffOf(unit).rerun;
			if (r?.outcome === undefined) throw new Error(`the script re-runs no declared review of ${scriptSlugOf(unit)}`);
			if (r.after) store.set(unit.unitId!, r.after);
			reviewerCallCount += r.calls ?? 0;
			return r.outcome;
		},
		// ⭐⭐ Package L16 — D71 — the row's offer of re-running the work its declared reviews rejected, and the act: offered where the script
		// says so, its read logged only then — so a script written before D71 reads its calls as before; the act's re-run makes a new plan B.
		rejectedRerunOffered: async (unit) => {
			const r = signOffOf(unit).rejected;
			if (r === undefined) return false;
			calls.push(`offersRejectedRerun ${scriptSlugOf(unit)}`);
			// ⭐ L17b2 (ruling 3) — ~~`return r.offered;`~~ under a loop, offered only after the round's stage, as the loop's offers say; else as before.
			return signOffOf(unit).loop === undefined ? r.offered : loopNow(unit)?.rerun === true;
		},
		// ⭐⭐ L17b2 (D82; the lead's §15.3 (1), §16) — the round's stage, the Historian asked again, the sponsor's statement and the send-back: each read
		// logged only where the script gives a loop, so a script written before reads its calls as before.
		stageOffered: async (unit) => {
			const loop = signOffOf(unit).loop;
			if (loop === undefined) return false;
			calls.push(`offersStage ${scriptSlugOf(unit)}`);
			return loop.stage !== undefined && !staged.has(roundOf(unit));
		},
		// ⭐ L17b2 (§18) — ~~`async (unit) =>`~~: and the bound the lane hands the press, logged as Record Assurance's is (`bounds`).
		runAssuranceStage: async (unit, timeoutMs) => {
			calls.push(`runAssuranceStage ${scriptSlugOf(unit)}`);
			bounds.push([`runAssuranceStage ${scriptSlugOf(unit)}`, timeoutMs]);
			const stage = signOffOf(unit).loop?.stage;
			if (stage === undefined) throw new Error(`the script stages no ${scriptSlugOf(unit)}`);
			staged.add(roundOf(unit));
			loopReads.set(roundOf(unit), 0);
			appendRoundRows(stage.recorded);
			reviewerCallCount += stage.calls ?? 0;
			return stage.outcome;
		},
		sponsorDecides: async (unit) => {
			if (signOffOf(unit).loop === undefined) return null;
			calls.push(`sponsorDecides ${scriptSlugOf(unit)}`);
			return loopNow(unit)?.sponsorDecides ?? null;
		},
		historianAgainOffered: async (unit) => {
			if (signOffOf(unit).loop === undefined) return false;
			calls.push(`offersHistorianAgain ${scriptSlugOf(unit)}`);
			return loopNow(unit)?.historianAgain !== undefined;
		},
		// ⭐ L17b2 (§18) — ~~`async (unit) =>`~~: and the bound the lane hands the press, logged as Record Assurance's is (`bounds`).
		rerunHistorian: async (unit, timeoutMs) => {
			calls.push(`rerunHistorian ${scriptSlugOf(unit)}`);
			bounds.push([`rerunHistorian ${scriptSlugOf(unit)}`, timeoutMs]);
			const again = loopNow(unit)?.historianAgain;
			if (again === undefined) throw new Error(`the script asks the Historian of ${scriptSlugOf(unit)} nothing again`);
			loopReads.set(roundOf(unit), (loopReads.get(roundOf(unit)) ?? 0) + 1);
			appendRoundRows(again.recorded);
			reviewerCallCount += again.calls ?? 0;
			return again.outcome;
		},
		sendBackOffered: async (unit) => {
			if (signOffOf(unit).loop === undefined) return [];
			calls.push(`offersSendBack ${scriptSlugOf(unit)}`);
			return loopNow(unit)?.sendBack ?? [];
		},
		wayBackKind: (unit) => {
			const kind = loopNow(unit)?.wayBackKind;
			const row = recoveryRow([], kind === undefined ? {} : { attributes: { 'data-way-back-kind': kind } }).row;
			return wayBackKindOf(row);
		},
		sendWorkBack: async (...[unit, targetId, ...formArgs]: Parameters<LaneHands['sendWorkBack']>) => {
			calls.push(`sendWorkBack ${scriptSlugOf(unit)} ${targetId}`);
			const sent = signOffOf(unit).loop?.sendBack;
			if (sent === undefined) throw new Error(`the script sends no work of ${scriptSlugOf(unit)} back`);
			for (const [retired, successor] of Object.entries(sent.observedReplacements ?? {}))
				observedReplacements.set(retired, successor);
			const form = sent.form;
			return form === undefined ? sent.outcome : sendWorkBack(form.page, form.row, targetId, decode, ...formArgs);
		},
		rerunRejectedWork: async (unit) => {
			calls.push(`rerunRejectedWork ${scriptSlugOf(unit)}`);
			const r = signOffOf(unit).rejected;
			if (r?.outcome === undefined) throw new Error(`the script re-runs no rejected work of ${scriptSlugOf(unit)}`);
			plans.set(unit.unitId!, (plans.get(unit.unitId!) ?? 1) + 1);
			if (r.after) store.set(unit.unitId!, r.after);
			reviewerCallCount += r.calls ?? 0;
			// ⭐⭐ L17b2, Stage 3b — THE HARNESS'S OWN BOUND (`SCRIPTED_ROUNDS_BOUND`): D82 bounds the rounds ~~by the spend limit alone~~ ⭐ (L17c-2b, design
			// D106) by the Historian's recorded judgment and the spend limit, each press of the Historian counted once by the round's rule or not answered
			// with success; a script repeats its judgment, so only the limit is left there, and a script's round after its last `again` repeats — so under
			// a rule whose limit never stops (the mutant `PQ7-M235b`, under which it counts no call), or a script whose acts record no call, the scripted
			// lane pressed this act for ever. Its hands answer at once, so no timer ever fired: vitest's own time bound could not end the test, and the
			// mutant runner, which sets none, would never have returned. Past the bound the hand throws, saying so.
			const round = (rejectedRounds.get(scriptSlugOf(unit)) ?? 0) + 1;
			if (round > SCRIPTED_ROUNDS_BOUND)
				throw new Error(
					`the script’s loop does not end: D71’s re-run of ${scriptSlugOf(unit)} was pressed ${SCRIPTED_ROUNDS_BOUND} times, and is pressed again — the spend limit is D82’s one hard stop, and it has not stopped this run`
				);
			rejectedRounds.set(scriptSlugOf(unit), round);
			return r.outcome;
		},
		markSatisfied: async (unit) => {
			calls.push(`markSatisfied ${scriptSlugOf(unit)}`);
			if (scriptSlugOf(unit) === script.markSatisfiedThrowsOn) {
				// ⭐ E12's polish (fix3's F1) — lane/run.json as it stood on disk when the hand threw: what a kill there would leave.
				onDiskAtMarkSatisfied = existsSync(lane.run) ? (JSON.parse(readFileSync(lane.run, 'utf8')) as RunRecord) : null;
				throw new errors.TimeoutError(`locator.waitFor: Timeout ${PHASE7_UI_MS}ms exceeded.`);
			}
			const s = signOffOf(unit);
			if (s.msAfter) store.set(unit.unitId!, s.msAfter);
			return s.ms ?? answered('success');
		},
		read: async () => {
			reads += 1;
			calls.push('read');
			if (reads === script.readThrowsAt) {
				// ⭐ E12's polish — lane/run.json as it stood on disk when the read failed: what a kill there would leave.
				onDisk = existsSync(lane.run) ? (JSON.parse(readFileSync(lane.run, 'utf8')) as RunRecord) : null;
				throw new Error('connect ECONNREFUSED 127.0.0.1:4322');
			}
			const snap = snapshot();
			return { text: JSON.stringify(snap), snapshot: snap };
		},
		archive: async (call) => {
			calls.push(`archive ${call.name}`);
			if (continued !== undefined && call.name === '00-inherited') {
				throw new Error('continued lane attempted to rewrite the inherited boundary');
			}
			archives.push(call);
			return [...call.capturesBefore, `capture-of-${call.name}`];
		},
		screenshot: async (name) => {
			calls.push(`screenshot ${name}`);
			return null;
		},
		...(continued === undefined
			? {}
			: {
					openExisting: async (target: { readonly pwaId: string; readonly undertakingId: string }) => {
						calls.push(`openExisting ${target.pwaId} ${target.undertakingId}`);
					}
				})
	};
	const boot: Boot = {
		record: {
			startedAt: '2026-10-10T00:00:00.000Z',
			mode: script.paid ? 'paid' : 'dry',
			node: process.version,
			inherited: {},
			// ⭐ L17b2 (§18) — ~~`overlayOf(undefined)`~~: and the Historian's time bound as the server was handed it, where the script names one.
			overlay: overlayOf(script.historianCallMs === undefined ? undefined : { JPWB_HISTORIAN_CALL_MS: script.historianCallMs }),
			readiness: null,
			priorReviewerCalls: script.prior ?? 0,
			refusals: script.refusals ?? [],
			...(continued === undefined ? {} : { continuation: continued.metadata })
		},
		refusals: script.refusals ?? [],
		prior: script.prior ?? 0
	};
	return {
		run: () => runTheLane({ boot, lane, hands, flushPosts: () => void calls.push('flushPosts') }),
		calls,
		bounds,
		/** The calls of these kinds, in order. */
		only: (...kinds: string[]) => calls.filter((c) => kinds.some((k) => c.startsWith(k))),
		archives,
		lane,
		written: (): RunRecord => JSON.parse(readFileSync(lane.run, 'utf8')) as RunRecord,
		/** ⭐ E12's polish — lane/run.json as it stood on disk when the `readThrowsAt` read failed; null if none failed. */
		onDiskAtTheFailedRead: (): RunRecord | null => onDisk,
		/** ⭐ E12's polish (fix3's F1) — lane/run.json as it stood on disk when the `markSatisfiedThrowsOn` hand threw. */
		onDiskWhenMarkSatisfiedThrew: (): RunRecord | null => onDiskAtMarkSatisfied,
		action: (name: string) => existsSync(join(lane.actions, `${name}.json`))
	};
}

/** The five presses of a run in which every unit completes. */
const ALL_COMPLETE = Object.fromEntries(
	PHASE7_ARCHIVE_UNITS.map((u) => [u.slug, { outcome: answered('success'), after: COMPLETED }])
);

const CONTINUED_IDENTITIES = {
	predecessorId: 'synthetic-predecessor',
	pwaId: 'pwa_inherited',
	undertakingId: 'und_1'
};

const decisionExchange = (id: string): ObjectRowLike => ({
	id,
	state: {
		plane: 'ASSURANCE',
		exchangeRole: 'INITIAL',
		disposition: 'ACCEPTED',
		resolvedProvider: { availability: 'REPORTED', evidence: 'PROVIDER_REPORTED', value: 'ollama' }
	}
});

const INHERITED_EXCHANGES: readonly ObjectRowLike[] = [
	{ id: 'mx_old_throw', state: { plane: 'ASSURANCE', exchangeRole: 'INITIAL', disposition: 'NO_RESPONSE' } },
	{ id: 'mx_old_retry', state: { plane: 'ASSURANCE', exchangeRole: 'RETRY', disposition: 'ACCEPTED' } },
	{ id: 'mx_old_execution', state: { plane: 'EXECUTION' } },
	decisionExchange('mx_old_local')
];
const NEW_REVIEWER: ObjectRowLike = {
	id: 'mx_current_review',
	state: { plane: 'ASSURANCE', exchangeRole: 'INITIAL', disposition: 'ACCEPTED' }
};
const NEW_EXECUTION: ObjectRowLike = { id: 'mx_current_execution', state: { plane: 'EXECUTION' } };
const NEW_LOCAL = decisionExchange('mx_current_local');

function continuationLane(
	added: readonly ObjectRowLike[] = [],
	options: {
		readonly checkIdentity?: boolean;
		readonly paidPrior?: number;
		readonly observedInherited?: readonly ObjectRowLike[];
		readonly currentEvents?: FixtureRoundRows['events'];
		readonly additionalPwus?: readonly ObjectRowLike[];
		readonly script?: Omit<Script, 'paid' | 'prior'>;
	} = {}
) {
	const inheritedRows = options.script?.inheritedRoundRows ?? CONTINUED_EVENT_PREFIX;
	const lastEventId = inheritedRows.events.at(-1)?.eventId;
	if (typeof lastEventId !== 'string') throw new Error('the continued fixture must seal an identified event prefix');
	const fixture: ContinuedLaneFixture = {
		metadata: {
			...CONTINUED_IDENTITIES,
			inheritedExchangeIds: INHERITED_EXCHANGES.map(({ id }) => id),
			inheritedReviewerCalls: 2,
			inheritedEventCutoff: { eventCount: inheritedRows.events.length, lastEventId }
		},
		rejectFreshSetup: options.checkIdentity === true,
		read: (snap) => {
			const units = snap.pwus.map((unit) =>
				options.checkIdentity === true && (unit.id === 'pwu_requirements' || unit.id === 'pwu_design')
					? { ...unit, state: { ...unit.state, title: 'Repeated phase' } }
					: unit
			);
			return {
				...snap,
				...(options.currentEvents === undefined
					? {}
					: { events: [...inheritedRows.events, ...options.currentEvents, ...snap.events.slice(inheritedRows.events.length)] }),
				pwas: [
					{ id: 'pwa_other', state: { name: 'Shared PWA name', status: 'PUBLISHED' } },
					{ id: CONTINUED_IDENTITIES.pwaId, state: { name: 'Shared PWA name', status: 'PUBLISHED' } }
				],
				undertakings: [
					{ id: 'und_other', state: { name: PHASE7_UNDERTAKING.name, pwaId: 'pwa_other' } },
					{ id: CONTINUED_IDENTITIES.undertakingId, state: { name: PHASE7_UNDERTAKING.name, pwaId: CONTINUED_IDENTITIES.pwaId } }
				],
				pwus: [
					{ id: 'pwu_unrelated_root', state: { title: 'Unrelated root', undertakingId: 'und_other' } },
					...units,
					...(options.additionalPwus ?? [])
				],
				pwuTypes: snap.pwuTypes.map((type) => ({
					...type,
					state: { ...type.state, pwaId: CONTINUED_IDENTITIES.pwaId }
				})),
				modelExchanges: [...(options.observedInherited ?? INHERITED_EXCHANGES), ...added, ...snap.modelExchanges]
			};
		}
	};
	const lane = laneOf(
		{
			paid: options.paidPrior !== undefined,
			...(options.paidPrior === undefined ? {} : { prior: options.paidPrior }),
			presses: ALL_COMPLETE,
			discharges: { root: 'HUMAN', requirements: 'MODEL', design: 'MODEL', implementation: 'MODEL', 'end-to-end': 'MODEL' },
			...options.script,
			inheritedRoundRows: inheritedRows
		},
		fixture
	);
	const inherited = join(lane.lane.archive, '00-inherited');
	mkdirSync(inherited);
	const capture = join(inherited, 'introspect.json');
	const boundary = JSON.stringify({
		modelExchanges: INHERITED_EXCHANGES,
		...inheritedRows
	});
	writeFileSync(capture, boundary);
	return { ...lane, capture, boundary };
}

describe('⭐ L17c-4a rows 16–17 — an offline lane over its inherited store', () => {
	it('⛔ RED FIRST — follows the recorded IDs despite repeated names, skips fresh setup, and leaves the inherited capture intact', async () => {
		const lane = continuationLane([], { checkIdentity: true });
		const record = await lane.run();
		expect(lane.only('openExisting')).toEqual(['openExisting pwa_inherited und_1']);
		expect(lane.only('setUp', 'beginExecute')).toEqual([]);
		expect(record.units.map((unit) => unit.unitId)).toEqual(PHASE7_ARCHIVE_UNITS.map((unit) => `pwu_${unit.slug}`));
		expect(record.units.filter((unit) => unit.title === 'Repeated phase').map((unit) => unit.unitId)).toEqual([
			'pwu_requirements',
			'pwu_design'
		]);
		expect(JSON.parse(readFileSync(lane.lane.boot, 'utf8'))).toMatchObject({ continuation: CONTINUED_IDENTITIES });
		expect(lane.archives.map(({ name }) => name)).toEqual([FINAL_ARCHIVE]);
		expect(readFileSync(lane.capture, 'utf8')).toBe(lane.boundary);
	});

	it('⛔ RED FIRST — a continued dry lane accepts inherited exchanges at the preserved capture boundary', async () => {
		const lane = continuationLane();
		const record = await lane.run();
		expect(record.end?.reason).toBe('dry-run-stop');
		expect(record.dryRun?.modelExchanges, 'an inherited exchange spoiled a dry rehearsal').toBe(0);
		expect(laneVerdict(record)).toEqual([]);
	});

	it.each([
		{ role: 'paid reviewer', exchange: NEW_REVIEWER },
		{ role: 'executor', exchange: NEW_EXECUTION },
		{ role: 'local decision model', exchange: NEW_LOCAL }
	])('⛔ RED FIRST — counts only the post-capture $role exchange already present at first lane read and refuses the dry verdict', async ({ exchange }) => {
		const lane = continuationLane([exchange]);
		const record = await lane.run();
		expect(record.end?.reason).toBe('dry-run-stop');
		expect(record.dryRun?.modelExchanges, 'the exchange count did not respect the capture boundary').toBe(1);
		expect(laneVerdict(record)).toEqual([expect.stringMatching(/\b1\b.*model exchange/i)]);
		expect(readFileSync(lane.capture, 'utf8')).toBe(lane.boundary);
	});

	it('⛔ RED FIRST — an equally sized lane observation can still contain a post-capture exchange', async () => {
		// Simulate an observation that omits one old row, leaving the sealed boundary whole.
		const lane = continuationLane([NEW_EXECUTION], { observedInherited: INHERITED_EXCHANGES.slice(1) });
		const record = await lane.run();
		expect(lane.archives[0]?.dump.snapshot.modelExchanges).toHaveLength(INHERITED_EXCHANGES.length);
		expect(readFileSync(lane.capture, 'utf8')).toBe(lane.boundary);
		expect(record.dryRun?.modelExchanges, 'equal list sizes hid the new exchange').toBe(1);
		expect(laneVerdict(record)).toEqual([expect.stringMatching(/\b1\b.*model exchange/i)]);
	});

	it('⭐ CONTROL — paid limit reads inherited and current paid reviewer calls once, excluding execution and local exchanges', async () => {
		const prior = PHASE7_PAID_LIMIT - PHASE7_NEGATIVE_CONTROL_RESERVE - WHOLE_PRESS - 2;
		const lane = continuationLane([NEW_REVIEWER, NEW_EXECUTION, NEW_LOCAL], { paidPrior: prior });
		const record = await lane.run();
		expect(record.end?.reason).toBe('paid-limit');
		expect(record.units.find((unit) => unit.unitId === 'pwu_requirements')?.limitCheck).toMatchObject({
			prior,
			recorded: 3,
			reserve: PHASE7_NEGATIVE_CONTROL_RESERVE,
			ahead: WHOLE_PRESS,
			total: PHASE7_PAID_LIMIT + 1,
			allowed: false
		});
		expect(lane.only('beginExecute')).toEqual([]);
	});
});
/** Record Assurance and Mark Satisfied, each accepted, the store reading each. */
const GREEN = {
	ra: answered('success'),
	raAfter: ASSURED,
	ms: answered('success'),
	msAfter: SATISFIED
};

/**
 * ⭐ R3-B's fix round, F1 — A PAID RUN THAT REACHES ITS SIGN-OFFS WITH `spent` CALLS, the prior's and the recorded together.
 * Each phase counts ~~its worst case (`UNIT_WORST`)~~ ~~⭐ one try's reserve (`TRY_RESERVE`; `REG-D-114` (14), as amended
 * 2026-10-16)~~ ⭐ its whole press's worst case (`WHOLE_PRESS`; package L, D16; `REG-D-135` (4)) before its press, so a prior near the limit stops the FIRST phase: the run starts from `spent`, or — past the
 * prior that lets each phase through exactly at the limit — from that prior, every phase recording nothing but the LAST,
 * which records the rest: no phase's check comes after it. So each sign-off reads the totals it read when the prior alone
 * was `spent`, the recorded calls in place of part of it.
 * ⛔ RETIRED (package M; `REG-D-135` (2); design D6) — ~~`spentBySignOff(spent)`: the calls spent in the 'end-to-end' press~~:
 * every sign-off no longer comes after every press, so its four users moved to `spentBefore`, below, which spends them in the
 * press the sign-off under test follows.
 */

/**
 * ⭐ `JAN-EXEC` Phase 7, package M (`REG-D-135` (2); design D6) — A PAID RUN WHOSE `slug` PHASE'S SIGN-OFF IS READ WITH `spent`
 * CALLS, the prior's and the recorded together. ⛔ `spentBySignOff` spent them in the LAST phase, because every sign-off came
 * after every press; each unit's sign-off now follows its own press, so the calls are spent before the run, or in `slug`'s own
 * press — and every phase before it passes its own check exactly at the limit, spending nothing.
 */
function spentBefore(slug: string, spent: number) {
	const prior = Math.min(spent, PHASE7_PAID_LIMIT - PHASE7_NEGATIVE_CONTROL_RESERVE - WHOLE_PRESS);
	return {
		prior,
		recorded: spent - prior,
		presses: { ...ALL_COMPLETE, [slug]: { outcome: answered('success'), after: COMPLETED, calls: spent - prior } }
	};
}

describe('⭐⭐ THE RUN, IN ITS ORDER — `runTheLane` on hands made here (D1, D4, D5, D8)', () => {
	it('⛔ a refused boot presses nothing: boot.json and run.json are written, `refused-at-boot`, and the verdict says why', async () => {
		const l = laneOf({
			paid: false,
			refusals: ['`devin --version` spawn devin ENOENT'],
			presses: {}
		});
		const record = await l.run();
		expect(l.calls).toEqual(['flushPosts']);
		expect(existsSync(l.lane.boot)).toBe(true);
		expect(l.written().end?.reason).toBe('refused-at-boot');
		expect(laneVerdict(record)).toEqual([
			"the run ended 'refused-at-boot', not 'dry-run-stop': `devin --version` spawn devin ENOENT"
		]);
	});

	// ── ⛔ MOVED 2026-10-25 (`JAN-EXEC` Phase 7, package M; `REG-D-135` (2); design D7, which names the first of them) ────────
	// HALF A'S DRY REHEARSAL PRESSED THE ROOT FIRST, and these four held it: ~~"⛔ DRY: the root is pressed, its answer kept, its
	// state read from the store and the run archived — then the run stops, before any phase, and the verdict holds the press
	// PROVED (D1, D5)"~~ (`setUp`, `beginExecute root`, `read`, `screenshot 01-root`, `archive 01-root`; the root not stopped;
	// `dry-run-stop`); ~~"⛔ DRY: a root whose press was REFUSED, or a store holding a model exchange, fails the verdict"~~ (the
	// line "the dry run did not prove the root's press: …"); ~~"⛔ DRY, D11 — after the root's archive the ROOT's sign-off is
	// REHEARSED … up to the reviewer call"~~ (the root's row read for Record Assurance, `DRY_SIGN_OFF_NOT_REACHED`, the final
	// archive diffed with `01-root`'s); and ~~"⛔ DRY, D11 — the verdict holds the root's sign-off REHEARSED UP TO THE REVIEWER
	// CALL"~~ (its three shortfall lines). ⛔ Under D7 the root waits for its four phases, each a model's, so a dry run can press
	// NO unit and reach no sign-off. What it rehearses now is THE ORDER — and the same four questions are asked of it below.
	it('⭐ D7 — DRY: NOTHING IS PRESSED. The order is recorded; each row’s offer is read — the four phases offered and recorded not reached in a dry run, the ROOT WITHHELD for its children, in the page’s words; the final archive taken; and the verdict holds the order PROVED (D1, D6, D7)', async () => {
		const l = laneOf({
			paid: false,
			presses: ALL_COMPLETE,
			signOffs: { root: GREEN }
		});
		const record = await l.run();
		expect(l.calls, 'the dry run’s order (D1, D6, D7)').toEqual([
			'setUp',
			// what each unit waits for, read from the store into the record
			'read',
			// the page loaded afresh, and each row's offer read — never pressed
			'showOverview',
			'startOffers',
			'screenshot 06-final',
			'read',
			'archive 06-final',
			'read',
			'flushPosts'
		]);
		expect(l.only('beginExecute', 'recordAssurance', 'offersRecordAssurance'), 'the dry run pressed, or read for a sign-off').toEqual([]);
		expect(record.order, 'the order the run recorded').toEqual({
			dependencies: {
				root: ['requirements', 'design', 'implementation', 'end-to-end'],
				requirements: [],
				design: [],
				implementation: [],
				'end-to-end': []
			},
			pressed: []
		});
		expect(record.units.map((u) => [u.slug, u.beginExecute, u.notStarted])).toEqual([
			[
				'root',
				null,
				'not started: it waits for "Requirements" (PROPOSED), "Design" (PROPOSED), "Implementation and unit tests" (PROPOSED) and "End-to-end verification" (PROPOSED) to be accepted'
			],
			['requirements', null, DRY_PRESS_NOT_REACHED],
			['design', null, DRY_PRESS_NOT_REACHED],
			['implementation', null, DRY_PRESS_NOT_REACHED],
			['end-to-end', null, DRY_PRESS_NOT_REACHED]
		]);
		expect(l.written().units.map((u) => u.notStarted), 'the record written lacks why each was not pressed').toEqual(
			record.units.map((u) => u.notStarted)
		);
		expect(l.archives.map((a) => [a.name, a.unitId, a.capturesBefore]), 'the one archive-and-check cycle').toEqual([
			['06-final', null, []]
		]);
		expect([record.end?.reason, record.dryRun, l.written().end?.reason]).toEqual([
			'dry-run-stop',
			{ modelExchanges: 0 },
			'dry-run-stop'
		]);
		expect(laneVerdict(record)).toEqual([]);
	});

	it('⛔ D7 — DRY: a store holding a model exchange, or a dry run that pressed a unit, fails the verdict — the dry run proves the order, and calls no model', async () => {
		const called = await laneOf({ paid: false, presses: ALL_COMPLETE, executorExchanges: 2 }).run();
		expect(laneVerdict(called)).toEqual(['the dry run recorded 2 model exchange(s)']);
		const green = await laneOf({ paid: false, presses: ALL_COMPLETE }).run();
		const pressed: RunRecord = {
			...green,
			units: green.units.map((u) =>
				u.slug === 'requirements'
					? { ...u, notStarted: null, beginExecute: { status: 200, envelopeType: 'success', timedOutAfterMs: null, requestFailure: null } }
					: u
			)
		};
		expect(laneVerdict(pressed), 'a dry run that pressed a phase').toEqual([
			'the dry run pressed Requirements: a dry run presses no unit, each it would press running a model (D1)'
		]);
	});

	it('⛔ D7 — DRY: the verdict holds the order REHEARSED, each shortfall its own line, with what was read: the order recorded, an offered unit read and not reached, and the root withheld in the page’s words', async () => {
		const green = await laneOf({ paid: false, presses: ALL_COMPLETE }).run();
		expect(laneVerdict(green), 'CONTROL: the rehearsal as the lane records it').toEqual([]);
		expect(laneVerdict({ ...green, order: null }), 'no order recorded').toEqual([
			'the dry run recorded no order: what each unit waits for was not read from the store'
		]);
		expect(
			laneVerdict({ ...green, units: green.units.map((u) => (u.slug === 'root' ? u : { ...u, notStarted: null })) }),
			'no offered unit read and recorded not reached'
		).toEqual(['the dry run rehearsed no press: no unit the page offered was read and recorded not reached in a dry run']);
		expect(
			laneVerdict({ ...green, units: green.units.map((u) => (u.slug === 'root' ? { ...u, notStarted: null } : u)) }),
			'the root not shown withheld'
		).toEqual(['the dry run did not show the root withheld for the units it waits for (D7): nothing recorded']);
	});

	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3 — row 35 (design D79, D82; the lead's §8.71 ruling 55) — THE VERDICT OF A PAUSE, test first: a paid run that ended
	// `paused-for-person` ended as the run plan allows (D82's P7-3: the pause is an allowed ending), so the spec's verdict on its own machinery holds nothing;
	// a dry run is held to `dry-run-stop` as today — it presses nothing (D1), so it cannot reach a pause. The records are a run's own, their end restated,
	// as the dry verdict's tests above restate theirs. At HEAD `laneVerdict` wants `complete` of every paid run (`phase7-operator.ts` 3852 at `697e784a`).
	/** The end's detail of a run paused before a person's step (the lead's §8.71 ruling 54). */
	const PAUSED_BEFORE_DESIGN = 'Design: a person’s step, its type declaring the work HUMAN: not pressed by the lane (D79)';

	it('⛔ RED FIRST — PAID: a run that ended paused for the person ended as the run plan allows, so its verdict holds nothing (D79, D82)', async () => {
		const ran = await laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: { root: GREEN, requirements: GREEN, design: GREEN, implementation: GREEN, 'end-to-end': GREEN }
		}).run();
		const paused: RunRecord = { ...ran, end: { reason: 'paused-for-person', at: ran.end!.at, detail: PAUSED_BEFORE_DESIGN } };
		expect(laneVerdict(paused), 'the paid verdict read the pause as a failure: it is an ending the run plan allows (D82)').toEqual([]);
	});

	it('⭑ CONTROL — DRY: a run that ended paused for the person is held to dry-run-stop as today, its verdict’s one line naming the end and its detail', async () => {
		const green = await laneOf({ paid: false, presses: ALL_COMPLETE }).run();
		const paused: RunRecord = { ...green, end: { reason: 'paused-for-person', at: green.end!.at, detail: PAUSED_BEFORE_DESIGN } };
		expect(laneVerdict(paused), 'a dry run that ended paused was not held to dry-run-stop as today').toEqual([
			`the run ended 'paused-for-person', not 'dry-run-stop': ${PAUSED_BEFORE_DESIGN}`
		]);
	});

	// ⛔ MOVED 2026-10-25 (`JAN-EXEC` Phase 7, package M; `REG-D-135` (2); design D6, D7, which name it) — ~~"⭐ PAID: each phase in
	// order, the limit read before each; a phase that stops is left as found and the later ones run with an unassured
	// upstream; the sign-off takes each completed phase and the root LAST"~~. Its struck expectations: the presses root,
	// requirements, design, implementation, end-to-end; implementation and end-to-end `upstreamNotAssured` TRUE for design's
	// stop; the sign-offs after every press (requirements, implementation, end-to-end, then the root), requirements' read at
	// 10 recorded (total 36) and implementation's at 10 (total 42); the root signed off; the archives 01-root first, each
	// diffed with all before it. ⭐ Restated on the same script: the root waits for its four phases, so it is pressed only
	// once all four are accepted — here never, design having stopped; each phase is signed off right after it ran.
	it('⭐ D6, D7 — PAID: each phase the page offers, one at a time in the tree’s order, the limit read before each; each signed off RIGHT AFTER it ran, before the next press; a phase that stops is left as found, and the phases that do not wait for it still run; the ROOT, waiting for a phase still stopped, is NEVER pressed — recorded not started, in the page’s words', async () => {
		const l = laneOf({
			paid: true,
			prior: 10,
			presses: {
				root: ALL_COMPLETE.root!,
				requirements: { outcome: answered('success'), after: COMPLETED, calls: 3 },
				design: { outcome: answered('failure'), after: STOPPED, calls: 2 },
				implementation: { outcome: answered('success'), after: COMPLETED, calls: 4 },
				'end-to-end': { outcome: answered('success'), after: COMPLETED, calls: 1 }
			},
			signOffs: {
				root: GREEN,
				requirements: GREEN,
				implementation: { ra: answered('failure'), raAfter: COMPLETED },
				'end-to-end': GREEN
			}
		});
		const record = await l.run();
		expect(l.only('beginExecute'), 'the presses: only what the page offered, the root never').toEqual([
			'beginExecute requirements',
			'beginExecute design',
			'beginExecute implementation',
			'beginExecute end-to-end'
		]);
		expect(record.order?.pressed, 'the press order, as the run records it').toEqual([
			'requirements',
			'design',
			'implementation',
			'end-to-end'
		]);
		// ⭐ D6 — `upstreamNotAssured` reads each phase's OWN producers, and §3.2's phases wait for none: design's stop marks
		// nothing it does not produce for.
		expect(record.units.map((u) => [u.slug, u.stopped, u.upstreamNotAssured])).toEqual([
			['root', null, null],
			['requirements', false, false],
			['design', true, false],
			['implementation', false, false],
			['end-to-end', false, false]
		]);
		expect(
			record.units.slice(1).map((u) => u.limitCheck?.recorded),
			'the limit did not read what the store recorded before each phase'
		).toEqual([0, 3, 5, 9]);
		expect(
			l.only('beginExecute', 'showOverview', 'recordAssurance', 'markSatisfied', 'startOffers'),
			'each phase signed off before the next press, the page loaded afresh before every reading of it'
		).toEqual([
			'showOverview',
			'startOffers',
			'beginExecute requirements',
			'showOverview',
			'recordAssurance requirements',
			'markSatisfied requirements',
			'showOverview',
			'startOffers',
			'beginExecute design',
			// ⭐ P7-6R R-1f — the stopped design phase's row, read for the run plan's rule; it offers no re-run here; then its
			// row read for a sign-off it does not offer.
			'showOverview',
			'showOverview',
			'showOverview',
			'startOffers',
			'beginExecute implementation',
			'showOverview',
			'recordAssurance implementation',
			// ⭐ `E12F` F3 — a refused Record Assurance: the page loaded afresh, the row read for a declared re-run (it offers none).
			'showOverview',
			'showOverview',
			'startOffers',
			'beginExecute end-to-end',
			'showOverview',
			'recordAssurance end-to-end',
			'markSatisfied end-to-end',
			'showOverview',
			'startOffers'
		]);
		const [root, requirements, design, implementation] = record.units as [RunUnit, RunUnit, RunUnit, RunUnit];
		expect(requirements.signOff, 'each act’s state is not the store’s, read after it').toEqual({
			offered: true,
			// ⭐ `E12F` F2 — the limit read before it: 10 before, ⭐ (D6) 3 recorded — its own press, the only one before it — 4
			// held back, its own 2 × 6 counted (package L, D13: each declared review up to SIX calls).
			limitCheck: { prior: 10, recorded: 3, reserve: 4, ahead: 12, counted: COUNTED_SIGN_OFF, total: 29, limit: PHASE7_PAID_LIMIT, allowed: true },
			recordAssurance: actAnswered('success', ASSURED),
			rerunDeclared: null,
			rerunLimitCheck: null,
			markSatisfied: actAnswered('success', SATISFIED),
			refused: null,
			notPressed: null
		});
		expect(implementation.signOff).toEqual({
			offered: true,
			// ⭐ D6 — 9 recorded before it (requirements' 3, design's 2, its own 4); 3 × 6 = 18 counted, total 41.
			limitCheck: { prior: 10, recorded: 9, reserve: 4, ahead: 18, counted: COUNTED_SIGN_OFF, total: 41, limit: PHASE7_PAID_LIMIT, allowed: true },
			recordAssurance: actAnswered('failure', COMPLETED),
			rerunDeclared: null,
			rerunLimitCheck: null,
			markSatisfied: null,
			refused: { act: 'Record Assurance', reason: '{"type":"failure"}' },
			notPressed: null
		});
		// ⭐ D6 — the stopped phase's row read, and nothing pressed; the root, never pressed, has no sign-off.
		expect([design.signOff?.offered, design.signOff?.recordAssurance, root.signOff]).toEqual([false, null, null]);
		expect(root.notStarted, 'the root is not recorded not started, in the page’s words').toBe(
			'not started: it waits for "Design" (EXECUTING) and "Implementation and unit tests" (EXECUTING) to be accepted'
		);
		expect(l.action('04-implementation-markSatisfied')).toBe(false);
		expect(l.action('01-root-beginExecute'), 'the root was pressed').toBe(false);
		expect(
			l.archives.map((a) => [a.name, a.unitId, a.refusal, a.capturesBefore]),
			'an archive was not diffed with the one before it, in the order pressed (K5)'
		).toEqual([
			['02-requirements', 'pwu_requirements', null, []],
			['03-design', 'pwu_design', '{"type":"failure"}', ['capture-of-02-requirements']],
			['04-implementation', 'pwu_implementation', null, ['capture-of-02-requirements', 'capture-of-03-design']],
			[
				'05-end-to-end',
				'pwu_end-to-end',
				null,
				['capture-of-02-requirements', 'capture-of-03-design', 'capture-of-04-implementation']
			],
			[
				'06-final',
				null,
				null,
				[
					'capture-of-02-requirements',
					'capture-of-03-design',
					'capture-of-04-implementation',
					'capture-of-05-end-to-end'
				]
			]
		]);
		// ⛔ MOVED 2026-10-26 (`JAN-EXEC` Phase 7, package O; design D24, revision 3) — ~~`['complete', 'complete']`~~ and ~~a verdict
		// of none~~: the root was never pressed, and design was pressed and never signed off, so the run did not complete. It ends
		// `withheld`, each named with the page's reason, and the spec's verdict says the run is not the one it was meant to be.
		expect([record.end?.reason, l.written().end?.reason]).toEqual(['withheld', 'withheld']);
		expect(record.end?.detail).toBe(
			'CLI Product Realization — not started: it waits for "Design" (EXECUTING) and "Implementation and unit tests" ' +
				'(EXECUTING) to be accepted; Design — pressed, and its sign-off never attempted: it stopped, and the lane presses no ' +
				'sign-off of a unit that stopped'
		);
		expect(laneVerdict(record)).toEqual([`the run ended 'withheld', not 'complete': ${record.end?.detail}`]);
		// ⭐ Package O (D24) — AND THE REPORT READS THE SAME LINES FROM THE RECORD THE LANE WROTE, A UNIT THAT STOPPED AMONG THEM: its
		// list is restated, not imported (`withheldOf`; the lane's module loads Playwright), so it is held to the lane's here, where
		// a unit stops — the half-B report test holds the two where none does.
		expect(
			withheldOf(l.written())
				?.map((w) => `${w.title} — ${w.reason}`)
				.join('; '),
			'the report reads a stopped unit otherwise than the lane'
		).toBe(record.end?.detail);
	});

	it('⭐ THE PREDICTED RED (D6), THROUGH THE LANE — a phase pressed after an UNRELATED phase stopped records `upstreamNotAssured` FALSE: §3.2’s phases wait for no other phase, so design’s stop is no upstream of implementation’s', async () => {
		const l = laneOf({
			paid: true,
			presses: { ...ALL_COMPLETE, design: { outcome: answered('failure'), after: STOPPED } },
			signOffs: { requirements: GREEN, implementation: GREEN, 'end-to-end': GREEN }
		});
		const record = await l.run();
		const of = (slug: string) => record.units.find((u) => u.slug === slug)!;
		expect([of('design').stopped, of('implementation').beginExecute?.envelopeType], 'arrangement: design stopped, implementation ran after it').toEqual([
			true,
			'success'
		]);
		expect(of('implementation').upstreamNotAssured, 'an unrelated stop marked a phase whose own producers are accepted').toBe(false);
		expect(of('end-to-end').upstreamNotAssured).toBe(false);
	});

	it('⭐ D7 — PAID: every phase accepted, so the ROOT is offered LAST and pressed, then signed off: the press order the four phases in the tree’s order, the root fifth', async () => {
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: { root: GREEN, requirements: GREEN, design: GREEN, implementation: GREEN, 'end-to-end': GREEN }
		});
		const record = await l.run();
		const last = ['requirements', 'design', 'implementation', 'end-to-end', 'root'];
		expect(l.only('beginExecute'), 'the root was not pressed last').toEqual(last.map((u) => `beginExecute ${u}`));
		expect(record.order?.pressed).toEqual(last);
		expect(l.only('beginExecute', 'markSatisfied'), 'a unit was pressed before the one before it was signed off').toEqual(
			last.flatMap((u) => [`beginExecute ${u}`, `markSatisfied ${u}`])
		);
		expect(record.units.map((u) => [u.slug, u.upstreamNotAssured, u.notStarted])).toEqual([
			['root', false, null],
			['requirements', false, null],
			['design', false, null],
			['implementation', false, null],
			['end-to-end', false, null]
		]);
		expect(l.archives.map((a) => a.name)).toEqual([
			'02-requirements',
			'03-design',
			'04-implementation',
			'05-end-to-end',
			'01-root',
			'06-final'
		]);
		expect([record.end?.reason, laneVerdict(record)]).toEqual(['complete', []]);
	});

	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3 — rows 9 and 35 (design D79, D82; `REG-D-166` (6), (7); `REG-F-644`; the lead's §8.71 rulings 53, 54 and 55;
	// N3 (c)) — THE STOP BEFORE A PERSON'S STEP, test first: before each press, a unit whose type declares the work HUMAN and which has no current child is
	// not pressed (D79, "The lane"). The store holds §3.2's tree with its types declared (`Script.discharges`): the root a HUMAN composite over the four
	// phases, and Design a HUMAN leaf — a type half A's PWA never declares, which only a PWA half B's agent authors can hold, as Baseline Acceptance
	// (`REG-F-644`). Requirements, a MODEL leaf before it in the tree's order, is pressed and signed off as today, its record that of the same store with
	// Design's type declaring MODEL, as §3.2's does. Then the run pauses at Design, neither pressed nor its limit read, and nothing past it is pressed,
	// though the page offers Implementation and End-to-end too (ruling 54). The end is set as the loop's other ends are, so the final archive is taken (`phase7-operator.ts` 3802
	// to 3810), and the paid verdict reads the pause as an ending the run plan allows (ruling 55). At HEAD the main loop's `next` checks no type
	// (`phase7-operator.ts` 3688 to 3690 at `697e784a`), so Design is pressed, and every unit after it.
	it('⛔ RED FIRST — PAID: a leaf whose type declares the work HUMAN is a person’s step, never pressed by the lane: the MODEL leaf before it in the tree’s order pressed and signed off as today; then the run pauses there, the person’s step neither pressed nor its limit read, nothing past it pressed; it ends paused for the person, the step named, its final archive taken, and its paid verdict none (D79)', async () => {
		const run = (designDischarge: string) =>
			laneOf({
				paid: true,
				presses: ALL_COMPLETE,
				signOffs: { root: GREEN, requirements: GREEN, design: GREEN, implementation: GREEN, 'end-to-end': GREEN },
				discharges: { root: 'HUMAN', requirements: 'MODEL', design: designDischarge, implementation: 'MODEL', 'end-to-end': 'MODEL' }
			});
		const l = run('HUMAN');
		const record = await l.run();
		// The same store, Design's type declaring the work MODEL, as §3.2's does: a run with no person's step, which presses what the lane presses today.
		const today = await run('MODEL').run();

		expect([l.only('beginExecute'), record.order?.pressed], 'the person’s step was pressed, or a unit past it').toEqual([
			['beginExecute requirements'],
			['requirements']
		]);
		expect(record.units[1], 'the MODEL leaf before the person’s step was not pressed and signed off as today').toEqual(today.units[1]);
		const design = record.units[2]!;
		expect([design.beginExecute, design.limitCheck, design.signOff], 'the person’s step was pressed, its limit read, or its sign-off attempted').toEqual([
			null,
			null,
			null
		]);
		// ⭐ L17c-3, amendment a (the lead's answer to round 1's question 3) — ruling 54's "on the snapshot `pressCheck` already reads (no further read of the
		// store)", on the hands' log: Requirements' sign-off ends with the read of its Mark Satisfied's answer (`actOf`), and the final archive begins with
		// its screenshot. Between the two the lane makes exactly one read of the store, `pressCheck`'s before Design, and no press.
		const acts = ['beginExecute', 'recordAssurance', 'markSatisfied', 'rerunDeclared', 'recover', 'runAssuranceStage', 'rerunHistorian', 'sendWorkBack', 'rerunRejectedWork'];
		const signedOff = l.calls.indexOf('markSatisfied requirements');
		const between = l.calls.slice(signedOff + 2, l.calls.indexOf('screenshot 06-final'));
		expect(
			{ signOffRead: l.calls[signedOff + 1], reads: between.filter((c) => c === 'read').length, presses: between.filter((c) => acts.includes(c.split(' ')[0]!)) },
			'between Requirements’ sign-off and the final archive the lane read the store more than once, or pressed (ruling 54)'
		).toEqual({ signOffRead: 'read', reads: 1, presses: [] });
		expect([record.end?.reason, record.end?.detail, l.written().end?.reason], 'the run did not end paused for the person, the step named').toEqual([
			'paused-for-person',
			`${titleOf('design')}: a person’s step, its type declaring the work HUMAN: not pressed by the lane (D79)`,
			'paused-for-person'
		]);
		expect(l.archives.map((a) => a.name), 'the final archive was not taken, or a unit past the stop was archived').toEqual(['02-requirements', '06-final']);
		expect(laneVerdict(record), 'the paid verdict read the pause as a failure: it is an ending the run plan allows (D82)').toEqual([]);
	});

	// ⭑ CONTROL (L17c-3; the lead's §8.71 ruling 54: "The root (§3.2's, a HUMAN composite with current children) is pressed as today") — 2759's run on a
	// store whose types are declared (`Script.discharges`): 2759's own store holds no type, so no unit there can be read as a person's step. Here the
	// root's type declares HUMAN and each phase's MODEL, the four phases its current children: the root is no person's step, and is offered last and
	// pressed, the run complete, as today. Green at HEAD, which checks no type; it stays green only where the stop reads a composite's children.
	it('⭑ CONTROL — PAID: §3.2’s tree with its types declared, each phase’s MODEL and the root’s HUMAN: the root, a HUMAN composite whose four phases are its current children, is no person’s step — offered last and pressed, then signed off, the run complete, as today (D79)', async () => {
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: { root: GREEN, requirements: GREEN, design: GREEN, implementation: GREEN, 'end-to-end': GREEN },
			discharges: { root: 'HUMAN', requirements: 'MODEL', design: 'MODEL', implementation: 'MODEL', 'end-to-end': 'MODEL' }
		});
		const record = await l.run();
		const last = ['requirements', 'design', 'implementation', 'end-to-end', 'root'];
		expect(l.only('beginExecute'), 'the root, a HUMAN composite with current children, was not pressed last, or a phase was not pressed').toEqual(
			last.map((u) => `beginExecute ${u}`)
		);
		expect(record.order?.pressed).toEqual(last);
		expect(l.only('beginExecute', 'markSatisfied'), 'a unit, the root among them, was not signed off right after it ran').toEqual(
			last.flatMap((u) => [`beginExecute ${u}`, `markSatisfied ${u}`])
		);
		expect([record.end?.reason, laneVerdict(record)], 'the run did not complete').toEqual(['complete', []]);
	});

	// ── ⭐⭐ `JAN-EXEC` P7-6R R-1f — THE RUN PLAN'S RULE, ACTED AS THE OPERATOR (`REG-D-105` (4)), REHEARSED WITH NO MODEL ───────
	// A review that did not conclude is re-run once; a review that concluded against the work has its work re-run once; a
	// re-run refused again is abandoned. Which re-run is the rule's is read off the row (re-run the review is offered only
	// after a review that did not conclude, R-1d), each act types the rule's own rationale, and the limit is read before
	// each re-run, as between phases (D8).
	it('⭐ REG-D-105 (4) — PAID: a stopped phase whose row offers the review is re-run once by REVIEW; one offering only the work, by WORK; a re-run refused again is ABANDONED; the limit read before each re-run; the recovered phase signed off, the abandoned one not', async () => {
		const l = laneOf({
			paid: true,
			prior: 10,
			presses: {
				root: ALL_COMPLETE.root!,
				requirements: { outcome: answered('failure'), after: WAITING, calls: 2 },
				design: { outcome: answered('failure'), after: WAITING, calls: 2 },
				implementation: { outcome: answered('success'), after: COMPLETED, calls: 4 },
				'end-to-end': { outcome: answered('success'), after: COMPLETED, calls: 1 }
			},
			recoveries: {
				requirements: {
					offers: { rerunReview: true, rerunWork: true, abandon: true },
					acts: { rerunReview: { outcome: answered('success'), after: COMPLETED, calls: 1 } }
				},
				design: {
					offers: { rerunReview: false, rerunWork: true, abandon: true },
					acts: {
						rerunWork: { outcome: answered('failure'), after: WAITING, calls: 3 },
						abandonPwu: { outcome: answered('success'), after: ABANDONED }
					}
				}
			},
			signOffs: {
				root: GREEN,
				requirements: GREEN,
				implementation: GREEN,
				'end-to-end': GREEN
			}
		});
		const record = await l.run();
		expect(
			l.only('beginExecute', 'recoveryOffers', 'recover'),
			'the rule did not act on each stopped phase, in order, before the next started'
		).toEqual([
			// ⛔ MOVED (package M; `REG-D-135` (2); design D7): ~~'beginExecute root'~~ first — the root waits for its phases, and
			// here never starts (D4, below).
			'beginExecute requirements',
			'recoveryOffers requirements',
			'recover requirements rerunReview',
			'beginExecute design',
			'recoveryOffers design',
			'recover design rerunWork',
			// ⭐ P7-6 B3 — the row asked again, on the page loaded afresh, before the abandonment it offers is pressed.
			'recoveryOffers design',
			'recover design abandonPwu',
			'beginExecute implementation',
			'beginExecute end-to-end'
		]);
		// ⚠ A refused re-run leaves the page stale, and its row may predate the re-run's own wait: the abandonment is pressed
		// on the page loaded afresh.
		const reworked = l.calls.indexOf('recover design rerunWork');
		expect(
			l.calls
				.slice(reworked, l.calls.indexOf('recover design abandonPwu'))
				.filter((c) => c === 'showOverview' || c === 'recoveryOffers design'),
			'the abandonment was pressed on the page the refused re-run left, or on a row not asked again'
		).toEqual(['showOverview', 'recoveryOffers design']);
		const [, requirements, design, implementation] = record.units as [
			RunUnit,
			RunUnit,
			RunUnit,
			RunUnit
		];
		expect(
			requirements.recovery.map((r) => [
				r.act,
				r.rationale,
				r.limitCheck?.recorded,
				r.envelopeType,
				r.after
			]),
			'a review that did not conclude is not re-run once, by the rule, after the limit'
		).toEqual([['rerunReview', RULE_RATIONALE.rerunReview, 2, 'success', COMPLETED]]);
		expect(
			design.recovery.map((r) => [
				r.act,
				r.rationale,
				r.limitCheck?.recorded ?? null,
				r.envelopeType
			]),
			'a concluded refusal is not re-run once by its work, then abandoned when refused again'
		).toEqual([
			['rerunWork', RULE_RATIONALE.rerunWork, 5, 'failure'],
			['abandonPwu', RULE_RATIONALE.abandonPwu, null, 'success']
		]);
		// ⭐ P7-6 B3 — what the STORE read each act to: the re-run of the review recovered, the re-run of the work was refused
		// again (a new plan whose step waits), and only that one was abandoned.
		expect([...requirements.recovery, ...design.recovery].map((r) => [r.act, r.reading])).toEqual([
			['rerunReview', 'recovered'],
			['rerunWork', 'refused-again'],
			['abandonPwu', null]
		]);
		for (const rationale of Object.values(RULE_RATIONALE))
			expect(rationale).toMatch(/^The run plan’s rule, REG-D-105 \(4\): /);
		// ⛔ MOVED (package M; design D6): ~~root [false, null]; implementation and end-to-end `upstreamNotAssured` TRUE~~ — the
		// root is never pressed, and the flag reads each phase's OWN producers, of which §3.2's phases have none.
		expect(record.units.map((u) => [u.slug, u.stopped, u.upstreamNotAssured])).toEqual([
			['root', null, null],
			['requirements', false, false],
			['design', true, false],
			['implementation', false, false],
			['end-to-end', false, false]
		]);
		expect(
			implementation.limitCheck?.recorded,
			'the limit before a phase did not count the re-runs'
		).toBe(2 + 1 + 2 + 3);
		// ⭐⭐ P5 package B (F3; the sponsor, 2026-10-18: "Yes, hold the root", REG-D-117 Q7) — AND THE ROOT IS HELD while a phase is
		// ABANDONED: ~~its row read, nothing pressed, and its sign-off recorded not pressed, naming the abandoned phase~~ ⭐⭐ (package
		// M; `REG-D-135` (2); design D4) — the WORKBENCH now holds it: the root waits for the abandoned phase, the page withholds
		// its Begin & Execute and says why, and the lane records it NOT STARTED, in the page's words — never pressed, never signed
		// off. ⛔ RED BEFORE F3, driven: the root's Record Assurance and Mark Satisfied were pressed after the abandonment, as in P5.
		expect(
			l.only('recordAssurance', 'markSatisfied'),
			'the recovered phase was not signed off, the abandoned one was, or the root was signed off beside it'
		).toEqual([
			'recordAssurance requirements',
			'markSatisfied requirements',
			'recordAssurance implementation',
			'markSatisfied implementation',
			'recordAssurance end-to-end',
			'markSatisfied end-to-end'
		]);
		const root = record.units[0]!;
		// ⛔ MOVED (package M; design D4): ~~the root's sign-off recorded held, `notPressed` naming Design ABANDONED and REG-D-117
		// Q7~~ — the root is never pressed, so it has no sign-off; it is recorded not started, its producer named abandoned.
		expect([root.beginExecute, root.signOff], 'the root was pressed, or signed off, over an abandoned phase').toEqual([null, null]);
		expect(root.notStarted, 'the root is not recorded not started, naming the abandoned phase').toBe(
			'not started: its producer "Design" was ABANDONED'
		);
		expect(l.written().units[0]!.notStarted, 'the run record written lacks why the root never started').toBe(root.notStarted);
		expect([l.action('01-root-recordAssurance'), l.action('01-root-markSatisfied')]).toEqual([false, false]);
		for (const file of [
			'02-requirements-rerunReview',
			'03-design-rerunWork',
			'03-design-abandonPwu'
		])
			expect(l.action(file), `lane/actions/${file}.json`).toBe(true);
		// ⛔ MOVED 2026-10-26 (package O; design D24) — ~~`['complete', []]`~~: the root was never pressed — its producer Design
		// ABANDONED — and Design was never signed off, so the run ends `withheld`, each named with the page's reason.
		expect(record.end?.reason).toBe('withheld');
		expect(record.end?.detail).toContain('CLI Product Realization — not started: its producer "Design" was ABANDONED');
		expect(laneVerdict(record)).toEqual([`the run ended 'withheld', not 'complete': ${record.end?.detail}`]);
	});

	it('⛔ REG-D-105 (4), D8 — AT THE LIMIT a stopped phase is NOT re-run: the act is recorded unpressed, and the run ends `paid-limit`', async () => {
		// ⛔ PREDICTED RED, read from the code (R3-B's check, F1): the re-run of the review counted its first call only, so with
		// 131 calls left under the limit, one short of a re-review's worst case, it was pressed. ⭑ The re-run and every phase are
		// scripted, so a lane that presses past the limit is caught by the assertion, not by a script with no press for it.
		// ⭐ `REG-D-114` (14), as amended 2026-10-16 — ~~one call past a re-review's worst case~~: the re-run counts ~~one try's
		// reserve~~ ⭐ (package L, D16; `REG-D-135` (4)) its refused reviews' worst case — these hands' store names none, so every
		// review the attempt holds — and the stopped phase's own press spends one call more than leaves room for it.
		const prior = 0;
		const spent = PHASE7_PAID_LIMIT - PHASE7_NEGATIVE_CONTROL_RESERVE - REREVIEW_UNREAD + 1;
		const l = laneOf({
			paid: true,
			prior,
			presses: {
				...ALL_COMPLETE,
				requirements: { outcome: answered('failure'), after: WAITING, calls: spent }
			},
			recoveries: {
				requirements: {
					offers: { rerunReview: true, rerunWork: true, abandon: true },
					acts: { rerunReview: { outcome: answered('success'), after: COMPLETED } }
				}
			},
			signOffs: { root: GREEN }
		});
		const record = await l.run();
		expect(l.only('recover '), 'a re-run was pressed past the limit').toEqual([]);
		// ⛔ MOVED (package M; `REG-D-135` (2); design D7): ~~['beginExecute root', 'beginExecute requirements']~~ — the root waits
		// for its phases, so requirements is the first press, and the limit stops the run before any other.
		expect(l.only('beginExecute')).toEqual(['beginExecute requirements']);
		expect(record.units[1]!.recovery).toEqual([
			{
				act: 'rerunReview',
				rationale: RULE_RATIONALE.rerunReview,
				// ⭐ The one rule (`REG-D-114` (14)): ~~the re-run's first call~~ ~~⭐ R3-B's fix round (F1): a re-review's worst
				// case~~ ⭐ as amended 2026-10-16: one try's reserve counted, which would pass the limit by one call — ~~total:
				// PHASE7_PAID_LIMIT~~.
				limitCheck: {
					prior,
					recorded: spent,
					reserve: PHASE7_NEGATIVE_CONTROL_RESERVE,
					ahead: REREVIEW_UNREAD,
					counted: COUNTED_REREVIEW_UNREAD,
					total: PHASE7_PAID_LIMIT + 1,
					limit: PHASE7_PAID_LIMIT,
					allowed: false
				},
				status: null,
				envelopeType: null,
				timedOutAfterMs: null,
				requestFailure: null,
				after: null,
				reading: null,
				refusal: null,
				notPressed: `the limit: ${PHASE7_PAID_LIMIT + 1} of ${PHASE7_PAID_LIMIT} reviewer calls (D8)`
			}
		]);
		expect(record.end?.reason).toBe('paid-limit');
	});

	it('⛔ D4 — a re-run with NO ANSWER ends the run there, named for the act: the server may still be running it', async () => {
		const l = laneOf({
			paid: true,
			prior: 0,
			presses: {
				root: ALL_COMPLETE.root!,
				requirements: { outcome: answered('failure'), after: WAITING }
			},
			recoveries: {
				requirements: {
					offers: { rerunReview: false, rerunWork: true, abandon: true },
					acts: { rerunWork: { outcome: OUTLASTED, after: WAITING } }
				}
			}
		});
		const record = await l.run();
		expect(l.only('beginExecute', 'recover')).toEqual([
			// ⛔ MOVED (package M; `REG-D-135` (2); design D7): ~~'beginExecute root'~~ first — the root waits for its phases.
			'beginExecute requirements',
			'recoveryOffers requirements',
			'recover requirements rerunWork'
		]);
		expect([record.end?.reason, record.end?.detail]).toEqual([
			'allowance-exceeded',
			`Requirements's rerunWork outlasted its allowance of ${PHASE7_UNIT_ALLOWANCE_MS} ms`
		]);
		// ⭐ Package M (`REG-D-135` (2); design D6) — AND THE LANE ENDS THERE, AT ONCE: the store read once after the act, and the
		// run ended. ⛔ Since the sign-off follows each press in the one loop, an end the recovery reached and the loop ignored
		// no longer led to a later PRESS — the sign-off's own `reached` check stops the loop — but the lane still read the
		// unit's row beside the re-run the server may still be running, and took the final archive of a unit still running
		// (P76R-M40, measured SURVIVED by this package's first run, 2026-10-26, before this pin).
		expect(l.calls.slice(l.calls.indexOf('recover requirements rerunWork')), 'the lane acted after a re-run with no answer').toEqual([
			'recover requirements rerunWork',
			'read',
			'flushPosts'
		]);
	});

	it('⛔ a stop the row offers no re-run for — a failed step, R-2’s — is left as found, as before R-1', async () => {
		const l = laneOf({
			paid: true,
			prior: 0,
			presses: {
				root: ALL_COMPLETE.root!,
				requirements: { outcome: answered('failure'), after: STOPPED },
				design: { outcome: answered('success'), after: COMPLETED },
				implementation: { outcome: answered('success'), after: COMPLETED },
				'end-to-end': { outcome: answered('success'), after: COMPLETED }
			},
			signOffs: { root: GREEN, design: GREEN, implementation: GREEN, 'end-to-end': GREEN }
		});
		const record = await l.run();
		expect(l.only('recoveryOffers', 'recover')).toEqual(['recoveryOffers requirements']);
		expect(record.units[1]!.recovery).toEqual([]);
		// ⛔ MOVED 2026-10-26 (package O; design D24) — ~~`toBe('complete')`~~: Requirements, left as found, was never signed off, and
		// the root, waiting for it, never offered — so the run ends `withheld`, each named.
		expect(record.end?.reason).toBe('withheld');
		expect(record.end?.detail).toContain('Requirements — pressed, and its sign-off never attempted: it stopped');
	});

	// ── ⭐⭐ P7-6 B3 (the fix round) — THE RULE DECIDES FROM THE STORE, AFTER A RE-RUN, WHAT THE RE-RUN CAME TO ────────────────
	// ⛔ It abandoned on ANY stop after a re-run (`stoppedAfter`), and two kinds of stop are not "a re-run refused again":
	//   · a press the server refused BEFORE dispatching anything — a missing rationale, RD7 unable to rebuild, the reviewer's
	//     preflight — leaves the unit WAITING with NO NEW PLAN: no re-run was made, and the rule abandoned it with a false
	//     rationale, skipping the re-run the row still offered;
	//   · a re-run that leaves the unit RUNNING or FAILED (an executor try that did not run, a refused evidence join, a floor
	//     that threw: R-2's stops) — and the abandonment's field is rendered for a WAITING unit only, so its fill waited out
	//     its bound and threw: the run ended `lane-error`, its final archive never taken.
	// Now: a new plan whose step WAITS is refused again — abandoned, if the row offers it; no new plan, the re-run was not
	// made — the server's words kept, the unit left as found; a new plan not waiting — left as found, and recorded.
	const refusedWith = (error: string): ActionOutcome => ({ ...answered('failure'), decoded: { error } });
	/** ⭐ E12's re-review F4 — a Record Assurance refused, in the server's own words: a declared review did not conclude. */
	const DID_NOT_CONCLUDE =
		"Assurance recorded, and the declared review did not conclude in this PWU's favour: pol_intent_preservation reached INCONCLUSIVE.";
	const FAILED = unitState('EXECUTING', 'FAILED', 'UNASSESSED', 'FAILED');
	const OTHERS_COMPLETE = {
		root: ALL_COMPLETE.root!,
		design: ALL_COMPLETE.design!,
		implementation: ALL_COMPLETE.implementation!,
		'end-to-end': ALL_COMPLETE['end-to-end']!
	};
	const OTHERS_GREEN = { root: GREEN, design: GREEN, implementation: GREEN, 'end-to-end': GREEN };
	const EVERY_OFFER: RecoveryOffers = { rerunReview: true, rerunWork: true, abandon: true };
	const NO_OFFER: RecoveryOffers = { rerunReview: false, rerunWork: false, abandon: false };

	it('⛔ B3 — a re-run the server refused BEFORE DISPATCHING ANYTHING (no new plan in the store) is NOT abandoned: the re-run was not made, the server’s words kept, the unit left as found', async () => {
		const REFUSAL = 'The review cannot be re-run, and the unit keeps waiting: the producing prompt cannot be rebuilt.';
		const l = laneOf({
			paid: true,
			prior: 0,
			presses: { ...OTHERS_COMPLETE, requirements: { outcome: answered('failure'), after: WAITING, calls: 1 } },
			recoveries: {
				requirements: {
					offers: EVERY_OFFER,
					acts: {
						rerunReview: { outcome: refusedWith(REFUSAL), after: WAITING, newPlan: false },
						abandonPwu: { outcome: answered('success'), after: ABANDONED }
					}
				}
			},
			signOffs: OTHERS_GREEN
		});
		const record = await l.run();
		expect(l.only('recover '), 'a re-run that was never made was abandoned as one refused again').toEqual([
			'recover requirements rerunReview'
		]);
		const requirements = record.units[1]!;
		expect(requirements.recovery.map((r) => [r.act, r.reading, r.refusal])).toEqual([
			['rerunReview', 'not-made', REFUSAL]
		]);
		expect([requirements.stopped, requirements.after]).toEqual([true, WAITING]);
		// ⛔ MOVED 2026-10-26 (package O; design D24) — ~~`toBe('complete')`~~: the unit left as found was never signed off, and the
		// root, waiting for it, never offered.
		expect(record.end?.reason).toBe('withheld');
	});

	it('⛔ B3 — a re-run that leaves the unit NOT WAITING — RUNNING or FAILED, an R-2 stop — is left as found and recorded: no abandonment is pressed', async () => {
		for (const after of [STOPPED, FAILED]) {
			const l = laneOf({
				paid: true,
				prior: 0,
				presses: { ...OTHERS_COMPLETE, requirements: { outcome: answered('failure'), after: WAITING } },
				recoveries: {
					requirements: {
						offers: { rerunReview: false, rerunWork: true, abandon: true },
						// A unit no longer WAITING: its row renders no abandonment's field, and no re-run.
						offersAfter: NO_OFFER,
						acts: {
							rerunWork: { outcome: refusedWith('Execution failed: the executor try did not run.'), after },
							abandonPwu: { outcome: answered('success'), after: ABANDONED }
						}
					}
				},
				signOffs: OTHERS_GREEN
			});
			const record = await l.run();
			expect(l.only('recover '), `${after.executionState}: an abandonment was pressed`).toEqual([
				'recover requirements rerunWork'
			]);
			expect(record.units[1]!.recovery.map((r) => [r.act, r.reading, r.after])).toEqual([
				['rerunWork', 'stopped-otherwise', after]
			]);
			// ⛔ MOVED 2026-10-26 (package O; design D24) — ~~`toBe('complete')`~~: the unit left as found was never signed off, and
			// the root, waiting for it, never offered.
			expect(record.end?.reason, after.executionState ?? '').toBe('withheld');
		}
	});

	it('⛔ B3 — refused again, and the row read afresh offers NO abandonment: none is pressed — never a control the row does not offer — and that is recorded', async () => {
		const l = laneOf({
			paid: true,
			prior: 0,
			presses: { ...OTHERS_COMPLETE, requirements: { outcome: answered('failure'), after: WAITING } },
			recoveries: {
				requirements: {
					offers: EVERY_OFFER,
					offersAfter: NO_OFFER,
					acts: {
						rerunReview: { outcome: answered('failure'), after: WAITING },
						abandonPwu: { outcome: answered('success'), after: ABANDONED }
					}
				}
			},
			signOffs: OTHERS_GREEN
		});
		const record = await l.run();
		expect(l.only('recover ')).toEqual(['recover requirements rerunReview']);
		expect(
			record.units[1]!.recovery.map((r) => [r.act, r.reading, r.status, r.notPressed])
		).toEqual([
			['rerunReview', 'refused-again', 200, null],
			['abandonPwu', null, null, 'the row, read again after the re-run, offers no abandonment']
		]);
		// ⛔ MOVED 2026-10-26 (package O; design D24) — ~~`toBe('complete')`~~: the unit refused again and left as found was never
		// signed off, and the root, waiting for it, never offered.
		expect(record.end?.reason).toBe('withheld');
	});

	it('⭑ CONTROL — a WAITING unit whose row offers NO re-run at all is left as found, and never abandoned by the rule', async () => {
		const l = laneOf({
			paid: true,
			prior: 0,
			presses: { ...OTHERS_COMPLETE, requirements: { outcome: answered('failure'), after: WAITING } },
			recoveries: {
				requirements: {
					offers: { rerunReview: false, rerunWork: false, abandon: true },
					acts: { abandonPwu: { outcome: answered('success'), after: ABANDONED } }
				}
			},
			signOffs: OTHERS_GREEN
		});
		const record = await l.run();
		expect(l.only('recoveryOffers', 'recover')).toEqual(['recoveryOffers requirements']);
		expect([record.units[1]!.recovery, record.units[1]!.after]).toEqual([[], WAITING]);
	});

	it('⛔ D4 — a phase PAST ITS ALLOWANCE ends the run there: it is archived, and the next is never pressed beside it, ~~nothing signed off~~ nor its own sign-off (REG-F-535)', async () => {
		const l = laneOf({
			paid: true,
			presses: { ...ALL_COMPLETE, implementation: { outcome: OUTLASTED, after: STOPPED } }
		});
		const record = await l.run();
		// ⛔ MOVED (package M; `REG-D-135` (2); design D6, D7): ~~root, requirements, design, implementation pressed, and no
		// showOverview or Record Assurance after them~~ — the root waits for its phases, and each phase's sign-off follows its
		// own press (these rows offer no Record Assurance: the hand is asked, and nothing pressed). After the press with no
		// answer, nothing: not its sign-off, not the next phase, not a reload.
		expect(l.only('beginExecute', 'recordAssurance', 'showOverview')).toEqual([
			'showOverview',
			'beginExecute requirements',
			'showOverview',
			'recordAssurance requirements',
			'showOverview',
			'beginExecute design',
			'showOverview',
			'recordAssurance design',
			'showOverview',
			'beginExecute implementation'
		]);
		expect(l.archives.map((a) => a.name).at(-1)).toBe('04-implementation');
		expect(record.end).toEqual({
			reason: 'allowance-exceeded',
			at: expect.any(String),
			detail: `Implementation and unit tests's Begin & Execute outlasted its allowance of ${PHASE7_UNIT_ALLOWANCE_MS} ms`
		});
		expect(laneVerdict(record)).toEqual([
			`the run ended 'allowance-exceeded', not 'complete': Implementation and unit tests's Begin & Execute outlasted its allowance of ${PHASE7_UNIT_ALLOWANCE_MS} ms`
		]);
	});

	it('⛔ D4 — a phase whose request FAILED IN TRANSIT ends the run there too, `request-failed`: the server may still be running it', async () => {
		const l = laneOf({
			paid: true,
			presses: { ...ALL_COMPLETE, design: { outcome: LOST_IN_TRANSIT, after: STOPPED } }
		});
		const record = await l.run();
		// ⛔ MOVED (package M; design D7): ~~'beginExecute root'~~ first.
		expect(l.only('beginExecute')).toEqual(['beginExecute requirements', 'beginExecute design']);
		expect(record.units[2]!.beginExecute?.requestFailure).toBe('net::ERR_EMPTY_RESPONSE');
		expect([record.end?.reason, record.end?.detail]).toEqual([
			'request-failed',
			"Design's Begin & Execute failed in transit (net::ERR_EMPTY_RESPONSE): the server may have stopped, or may still be running it"
		]);
	});

	// ⛔ MOVED (package M; `REG-D-135` (2); design D7) — ~~"the ROOT's press with no answer ends the run before any phase, dry or
	// paid"~~ (dry: `allowance-exceeded`, no dry count; paid: `beginExecute root` alone, `request-failed`): the root is pressed
	// LAST now, once its phases are accepted, and never in a dry run. The rule it held — a press with no answer ends the run,
	// the root's included — is restated where the root's press now is.
	it('⛔ D4 — the ROOT’s press with no answer, LAST, ends the run there: nothing is pressed or signed off after it; dry, the root is never pressed', async () => {
		const dry = laneOf({ paid: false, presses: { ...ALL_COMPLETE, root: { outcome: OUTLASTED, after: STOPPED } } });
		const dryRecord = await dry.run();
		expect([dryRecord.end?.reason, dry.only('beginExecute')]).toEqual(['dry-run-stop', []]);
		const paid = laneOf({
			paid: true,
			presses: { ...ALL_COMPLETE, root: { outcome: LOST_IN_TRANSIT, after: STOPPED } },
			signOffs: { root: GREEN, requirements: GREEN, design: GREEN, implementation: GREEN, 'end-to-end': GREEN }
		});
		const paidRecord = await paid.run();
		expect(paid.only('beginExecute').at(-1), 'the root was not the last press').toBe('beginExecute root');
		expect(paid.only('beginExecute', 'recordAssurance').slice(-2), 'something was pressed after the root’s lost press').toEqual([
			'recordAssurance end-to-end',
			'beginExecute root'
		]);
		expect(paidRecord.end?.reason).toBe('request-failed');
	});

	it('⛔ a throw AFTER a press with no answer keeps why the run ended — the archive of a unit still running must not relabel it a lane error', async () => {
		// ~~Reads: after the root; before requirements and after it; before design and after it; before implementation, and
		// — the seventh — after it~~ ⭐ (package M, D6): the order's read; for requirements and design each, its limit, its
		// upstream, after its press and its sign-off's limit (four each); then implementation's limit and upstream, and — the
		// twelfth — after it, as the server gone would leave it.
		const l = laneOf({
			paid: true,
			presses: { ...ALL_COMPLETE, implementation: { outcome: OUTLASTED, after: STOPPED } },
			readThrowsAt: 12
		});
		await expect(l.run()).rejects.toThrow('connect ECONNREFUSED 127.0.0.1:4322');
		expect([l.written().end?.reason, l.written().end?.detail]).toEqual([
			'allowance-exceeded',
			`Implementation and unit tests's Begin & Execute outlasted its allowance of ${PHASE7_UNIT_ALLOWANCE_MS} ms; then: connect ECONNREFUSED 127.0.0.1:4322`
		]);
	});

	it('⛔ D8 — at the sponsor’s limit, counting what the store records, the run ends `paid-limit` before the phase — ~~and what completed is still signed off, the root last~~ and the first sign-off, its own declared reviews counted, would cross it too: held back, and no later one is pressed (E12F F2)', async () => {
		// ⭑ `REG-D-108` — the prior spend is set against the limit, so the design phase is the one that reaches it. ⭐ R3-B's
		// fix round (F1) — ~~prior: PHASE7_PAID_LIMIT - 10, requirements recording 6~~: each phase counts ~~its worst case~~ ⭐
		// one try's reserve (`REG-D-114` (14), as amended 2026-10-16), so the prior lets requirements through exactly at the
		// limit, and requirements spends that reserve: the run then stands at the limit, with the same ~~446~~ ⭐ calls spent as before: the limit less the 4 held back, ~~596 at
		// today's 600 (P5 package C, F2)~~ ~~⭐ 646 at today's 650 (P6 package L, F1; `REG-D-120` Q15)~~ ~~⭐ 796 at today's 800
		// (package Q, F5; `REG-D-123` Q26)~~ ~~⭐ 896 at today's 900 (the review in parts, package C, B6; `REG-D-126` Q32)~~
		// ⭐ 996 at today's 1000 (the review in parts, package I, B8b; `REG-D-131` Q37).
		// ⭐ Package L — D16 (`REG-D-135` (4)): ~~TRY_RESERVE~~ the whole press, counted before requirements and spent by it.
		const prior = PHASE7_PAID_LIMIT - PHASE7_NEGATIVE_CONTROL_RESERVE - WHOLE_PRESS;
		const l = laneOf({
			paid: true,
			prior,
			presses: {
				root: ALL_COMPLETE.root!,
				requirements: { outcome: answered('success'), after: COMPLETED, calls: WHOLE_PRESS }
			},
			signOffs: { root: GREEN, requirements: GREEN }
		});
		const record = await l.run();
		// ⛔ `E12F` F2 — ~~'recordAssurance requirements', 'recordAssurance root'~~: a limit a phase may not cross, a sign-off's
		// worst case added, is crossed by the first sign-off — recorded unpressed, its row read and nothing pressed — and the
		// lane stops there: the root's is never attempted.
		// ⛔ MOVED (package M; `REG-D-135` (2); design D6, D7): ~~'beginExecute root' first; then design's own check read past the
		// limit before any sign-off~~ — the root waits for its phases, and requirements' sign-off follows its own press, so it is
		// the FIRST act the limit stops: design is never checked, nor pressed. (A phase held back by its own check past the limit
		// is the D16 case below.)
		expect(l.only('beginExecute', 'recordAssurance', 'offersRecordAssurance')).toEqual([
			'beginExecute requirements',
			'offersRecordAssurance requirements'
		]);
		expect(record.units.filter((u) => u.signOff !== null).map((u) => [u.slug, u.signOff?.limitCheck?.allowed, u.signOff?.notPressed?.startsWith('the limit: ')])).toEqual([
			['requirements', false, true]
		]);
		expect([record.units[2]!.limitCheck, record.units[2]!.beginExecute], 'design was checked or pressed after the limit stopped the run').toEqual([null, null]);
		expect(record.units[2]!.notStarted).toBe('not started: offered, and the run ended before it was pressed');
		expect(laneVerdict(record)).toEqual(["the run ended 'paid-limit', not 'complete'"]);
	});

	// ── ⛔⛔ `E12F` — THE SIGN-OFF ASKS A REVIEWER SINCE E2: A DRY RUN STOPS BEFORE IT (F1), THE LIMIT SEES IT (F2), AND A REVIEW
	// THAT DID NOT CONCLUDE IS RE-RUN ONCE BY THE RULE (F3) ─────────────────────────────────────────────────────────────────
	// ⛔ MOVED (package M; `REG-D-135` (2); design D7) — ~~"E12F F1 (REG-D-112 (b)) — DRY: the root's sign-off stops BEFORE the
	// reviewer call — Record Assurance found on its row and NOT pressed, recorded not reached in a dry run"~~ (the root's row
	// read, `offersRecordAssurance root`, its sign-off recorded `DRY_SIGN_OFF_NOT_REACHED`): a dry run now presses no unit, so it
	// reaches no sign-off at all. What the case held — a dry sign-off asks no reviewer — holds the more strongly, and is held so.
	it('⛔ E12F F1 (REG-D-112 (b)) — DRY: no sign-off is reached at all, so none asks a reviewer: no Record Assurance read or pressed, no Mark Satisfied, no re-run, no model exchange — the order rehearsed instead (D7)', async () => {
		// ⛔ PREDICTED RED, read from the code: the dry run signed the root off by the paid run's own acts (D11) — Record
		// Assurance pressed, which since E2 asks the reviewer once per declared policy — and the verdict then said "the dry
		// run recorded 2 model exchange(s)": two paid calls, made by the run that may call no model.
		const l = laneOf({ paid: false, presses: ALL_COMPLETE, signOffs: { root: { ...GREEN, calls: 2 }, requirements: { ...GREEN, calls: 2 } } });
		const record = await l.run();
		expect(l.only('recordAssurance', 'markSatisfied', 'rerunDeclared', 'offersRecordAssurance'), 'the dry run reached a sign-off').toEqual([]);
		expect(record.units.map((u) => u.signOff)).toEqual([null, null, null, null, null]);
		expect([l.action('01-root-recordAssurance'), l.action('02-requirements-recordAssurance')]).toEqual([false, false]);
		expect(record.dryRun).toEqual({ modelExchanges: 0 });
		expect(laneVerdict(record), 'a dry run that reached no sign-off failed its verdict').toEqual([]);
	});

	it('⛔ E12F F2 — PAID: the limit is read before EACH SIGN-OFF, its own declared reviews counted at their bound: the last phase passes its check, and a sign-off that would cross the limit is NOT pressed — recorded, no later sign-off pressed, and the run ends `paid-limit`', async () => {
		// ⛔ PREDICTED RED, read from the code: every sign-off pressed — the limit was read before each phase and each re-run,
		// never before a sign-off, whose declared reviews (up to 16 calls for the design phase) it counted nowhere.
		// ⭐ R3-B's fix round (F1) — ~~prior: PHASE7_PAID_LIMIT - 20, each phase recording 1~~: each phase counts ~~its worst
		// case~~ ⭐ one try's reserve (`REG-D-114` (14), as amended 2026-10-16), so the run's calls are spent before it, or in its
		// last phase (`spentBySignOff`), and each sign-off reads the totals it did.
		// ⛔ MOVED (package M; `REG-D-135` (2); design D6): ~~`spentBySignOff(PHASE7_PAID_LIMIT - 16)`, the calls spent in the last
		// phase; the last phase's own check passed; requirements' sign-off at the limit exactly (prior + 0 + 4 + 12), design's
		// 12 over it~~ — each sign-off now follows its own press, so the calls are spent in DESIGN's press (`spentBefore`): its own
		// check passes at the limit exactly, and its sign-off, its 4 × 6 counted, is the act that would cross it.
		const { prior, recorded, presses } = spentBefore('design', PHASE7_PAID_LIMIT - 16);
		const l = laneOf({
			paid: true,
			prior,
			presses,
			signOffs: { root: GREEN, requirements: GREEN, design: GREEN, implementation: GREEN, 'end-to-end': GREEN }
		});
		const record = await l.run();
		expect(record.units[2]!.limitCheck?.allowed, 'arrangement: design passes its own check').toBe(true);
		// ⭐ requirements (2 policies): prior + 0 + 4 + 12, under the limit, pressed; design (4): prior + 198 + 4 + 24, 12 over it,
		// held back — and the lane stops there: implementation and end-to-end are never pressed, and the root never offered.
		expect(l.only('recordAssurance', 'offersRecordAssurance'), 'a sign-off was pressed past the limit, or after it').toEqual([
			'recordAssurance requirements',
			'offersRecordAssurance design'
		]);
		expect(l.only('beginExecute'), 'a phase was pressed after the limit stopped the lane').toEqual([
			'beginExecute requirements',
			'beginExecute design'
		]);
		expect(record.units.map((u) => [u.slug, u.signOff?.limitCheck?.ahead, u.signOff?.limitCheck?.total, u.signOff?.limitCheck?.allowed])).toEqual([
			['root', undefined, undefined, undefined],
			['requirements', 12, prior + 16, true],
			['design', 24, PHASE7_PAID_LIMIT + 12, false],
			['implementation', undefined, undefined, undefined],
			['end-to-end', undefined, undefined, undefined]
		]);
		expect(
			[record.units[0]!.signOff, record.units[3]!.signOff, record.units[4]!.signOff],
			'a sign-off after the limit stopped the lane was attempted'
		).toEqual([null, null, null]);
		expect(record.units[2]!.signOff).toEqual({
			offered: true,
			limitCheck: { prior, recorded, reserve: 4, ahead: 24, counted: COUNTED_SIGN_OFF, total: PHASE7_PAID_LIMIT + 12, limit: PHASE7_PAID_LIMIT, allowed: false },
			recordAssurance: null,
			rerunDeclared: null,
			rerunLimitCheck: null,
			markSatisfied: null,
			refused: null,
			notPressed: `the limit: ${PHASE7_PAID_LIMIT + 12} of ${PHASE7_PAID_LIMIT} reviewer calls, the sign-off's own 24 counted (D8; E12F F2)`
		});
		// ⭐ Package L — D13: ~~[8, 8, 16, 12, 12]~~ — each unit's declared policies × 6.
		expect(PHASE7_ARCHIVE_UNITS.map((u) => signOffWorstCase(u)), 'each unit’s declared policies × reviewerCallsPerTry').toEqual([12, 12, 24, 18, 18]);
		expect([record.end?.reason, laneVerdict(record)]).toEqual(['paid-limit', ["the run ended 'paid-limit', not 'complete'"]]);
	});

	// ── ⭐⭐ ONE LIMIT RULE FOR EVERY CHECK (`REG-D-114` (14), the lead's delegated decision of 2026-10-16) ──────────────────
	// The lane may REACH the limit and never pass it by what it counts: the calls spent before, those the store records, those
	// held back and what the act itself counts must total AT MOST the limit. ⛔ Two rules stood, one per package: E12's checks
	// before a sign-off and before the rule's re-run of its declared reviews let an act through only UNDER the limit; E3's
	// before half B's Send and its root's press let it reach it. They differed only at a total equal to the limit, so each
	// check is held there: the two E12 checks went red at it; ~~the phase's, the re-run's,~~ Send's and the root's are
	// pinned. ~~⭐ R3-B's fix round (F1): the phase's and the re-run's count their WORST CASE now, as the root's does, and each
	// went red one call past the limit — the re-run of a review in `AT THE LIMIT a stopped phase is NOT re-run` — the
	// re-review's held at the limit too.~~ ⭐ `REG-D-114` (14), AS AMENDED 2026-10-16: the phase's, each re-run's and a MODEL
	// root's count ONE TRY'S RESERVE (D8's own rule: the lane checks again before every later press), each held at the limit
	// and one call past it; a sign-off's and a declared re-run's still count their worst case, and Send the authoring floor's.
	it('⛔ ONE RULE — a sign-off whose own worst case brings the total EXACTLY to the limit is pressed; the next, past it, is held back', async () => {
		// ⛔ PREDICTED RED, read from the code: `limitCheck` let a sign-off through only with its total UNDER the limit, so the
		// requirements unit's, its two declared policies' 8 calls bringing the total to the limit exactly, was held back.
		// ⭐ R3-B's fix round (F1) — ~~prior: the limit less the reserve and requirements' 8~~: each phase counts ~~its worst case~~
		// ⭐ one try's reserve, so the calls before the sign-offs are spent before the run (`spentBySignOff`), the same total.
		// ⛔ MOVED (package M; `REG-D-135` (2); design D6): ~~`spentBySignOff`, the calls spent in the last phase; the next, past the
		// limit, design's SIGN-OFF, held back (+ 12)~~ — requirements' sign-off follows its own press, which spends the calls
		// (`spentBefore`); the act after it, past the limit, is design's PRESS, held back; and one call more, requirements' own
		// sign-off is held back.
		const { prior, recorded, presses } = spentBefore(
			'requirements',
			PHASE7_PAID_LIMIT - PHASE7_NEGATIVE_CONTROL_RESERVE - signOffWorstCase(PHASE7_ARCHIVE_UNITS[1]!)
		);
		const l = laneOf({
			paid: true,
			prior,
			presses,
			signOffs: { root: GREEN, requirements: GREEN, design: GREEN, implementation: GREEN, 'end-to-end': GREEN }
		});
		const record = await l.run();
		expect(l.only('recordAssurance', 'markSatisfied', 'beginExecute'), 'a sign-off that reaches the limit was held back').toEqual([
			'beginExecute requirements',
			'recordAssurance requirements',
			'markSatisfied requirements'
		]);
		expect([record.units[1]!.signOff?.limitCheck, record.units[2]!.limitCheck]).toEqual([
			// ⭐ Package L — D13: requirements' 2 × 6.
			{ prior, recorded, reserve: 4, ahead: 12, counted: COUNTED_SIGN_OFF, total: PHASE7_PAID_LIMIT, limit: PHASE7_PAID_LIMIT, allowed: true },
			{ prior, recorded, reserve: 4, ahead: WHOLE_PRESS, counted: COUNTED_PRESS, total: PHASE7_PAID_LIMIT - 12 + WHOLE_PRESS, limit: PHASE7_PAID_LIMIT, allowed: false }
		]);
		expect(record.end?.reason).toBe('paid-limit');
		// ⭑ One call more, and the sign-off itself is past the limit: held back, its row read, nothing pressed.
		const past = spentBefore('requirements', PHASE7_PAID_LIMIT - PHASE7_NEGATIVE_CONTROL_RESERVE - signOffWorstCase(PHASE7_ARCHIVE_UNITS[1]!) + 1);
		const pastLane = laneOf({ paid: true, prior: past.prior, presses: past.presses, signOffs: { requirements: GREEN } });
		const held = await pastLane.run();
		expect([pastLane.only('recordAssurance'), held.units[1]!.signOff?.limitCheck?.total, held.units[1]!.signOff?.limitCheck?.allowed]).toEqual([
			[],
			PHASE7_PAID_LIMIT + 1,
			false
		]);
	});

	it('⛔ ONE RULE — the rule’s re-run of the declared reviews, its worst case bringing the total EXACTLY to the limit, is pressed', async () => {
		// ⛔ PREDICTED RED, read from the code: the re-run's check let it through only UNDER the limit, so design's re-run, its
		// four policies' 16 calls bringing the total to the limit exactly after Record Assurance spent 12, was held back.
		// ⭐ R3-B's fix round (F1) — ~~prior: the limit less the reserve, 16 and 12~~: each phase counts ~~its worst case~~ ⭐ one
		// try's reserve, so the calls before the sign-offs are spent before the run (`spentBySignOff`), the same total.
		// ⭐ Package L — D13: ~~16~~ design's re-run counts 4 × 6 = 24.
		// ⛔ MOVED (package M; design D6): ~~`spentBySignOff`, the calls spent in the last phase, and the run `complete`~~ — the
		// calls are spent in design's own press (`spentBefore`), its sign-off following it; after its re-run the total stands at
		// the limit, so the next phase's press is held back and the run ends `paid-limit`.
		const { prior, recorded, presses } = spentBefore('design', PHASE7_PAID_LIMIT - PHASE7_NEGATIVE_CONTROL_RESERVE - 24 - 12);
		const l = laneOf({
			paid: true,
			prior,
			presses,
			signOffs: {
				root: GREEN,
				requirements: GREEN,
				design: {
					ra: refusedWith(DID_NOT_CONCLUDE),
					raAfter: ASSESSING,
					calls: 12,
					rerun: { offered: true, outcome: answered('success'), after: ASSURED },
					msAfter: SATISFIED
				},
				implementation: GREEN,
				'end-to-end': GREEN
			}
		});
		const record = await l.run();
		expect(l.only('rerunDeclared'), 'a re-run of the declared reviews that reaches the limit was held back').toEqual([
			'rerunDeclared design'
		]);
		expect(record.units[2]!.signOff?.rerunLimitCheck).toEqual({
			prior,
			recorded: recorded + 12,
			reserve: 4,
			ahead: 24,
			counted: COUNTED_SIGN_OFF,
			total: PHASE7_PAID_LIMIT,
			limit: PHASE7_PAID_LIMIT,
			allowed: true
		});
		expect(record.end?.reason).toBe('paid-limit');
	});

	// ~~⛔ REG-D-114 (14), AS AMENDED — before a phase it counts ONE TRY’S RESERVE~~ ⛔ SUPERSEDED (`REG-D-135` (4); design D16).
	it('⛔ D16 (REG-D-135 (4)) — before a phase it counts the press’s WHOLE worst case, (3 tries + 32 command runs) × 6 = 210: a phase is pressed with it reaching the limit exactly, and the next, one call past it, is not', async () => {
		// ⛔ PREDICTED RED (package L), read from the code: before a phase the one rule counted ONE TRY'S RESERVE, 4, so a phase
		// whose whole press passes the limit was pressed, and its own spend could carry the total past the limit (D16).
		// ⛔ PREDICTED RED, read from the code: before a phase the one rule counted the phase's WORST CASE, a model unit's 140
		// (R3-B's fix round, F1), so a phase whose one try's reserve reaches the limit exactly was held back — as every phase
		// would be once about 306 calls are spent ⭐ (at the limit of 450; ~~at today's 600, once 456 are: 600, less the 4 held back
		// and the phase's 140~~ ~~⭐ at today's 650, once 506 are: 650, less the 4 held back and the phase's 140, P6 package L, F1;
		// `REG-D-120` Q15~~ ~~⭐ at today's 800, once 656 are: 800, less the 4 held back and the phase's 140, package Q, F5;
		// `REG-D-123` Q26~~ ~~⭐ at today's 900, once 756 are: 900, less the 4 held back and the phase's 140, the review in parts,
		// package C, B6; `REG-D-126` Q32~~ ⭐ at today's 1000, once 856 are: 1000, less the 4 held back and the phase's 140, the
		// review in parts, package I, B8b; `REG-D-131` Q37) (`REG-D-114` (14), as amended 2026-10-16). ⭑ Every phase is scripted, so a lane
		// that presses one past the limit runs on and is caught here by the assertion, not by a script that has no press for it.
		const prior = PHASE7_PAID_LIMIT - PHASE7_NEGATIVE_CONTROL_RESERVE - WHOLE_PRESS;
		const l = laneOf({
			paid: true,
			prior,
			presses: { ...ALL_COMPLETE, requirements: { outcome: answered('success'), after: COMPLETED, calls: 1 } },
			signOffs: { root: GREEN, requirements: GREEN }
		});
		const record = await l.run();
		// ⛔ MOVED (package M; design D7): ~~'beginExecute root'~~ first — the root waits for its phases.
		expect(l.only('beginExecute'), 'a phase whose whole press reaches the limit was held back, or the next, past it, pressed').toEqual([
			'beginExecute requirements'
		]);
		expect([record.units[1]!.limitCheck, record.units[2]!.limitCheck]).toEqual([
			{ prior, recorded: 0, reserve: 4, ahead: WHOLE_PRESS, counted: COUNTED_PRESS, total: PHASE7_PAID_LIMIT, limit: PHASE7_PAID_LIMIT, allowed: true },
			{ prior, recorded: 1, reserve: 4, ahead: WHOLE_PRESS, counted: COUNTED_PRESS, total: PHASE7_PAID_LIMIT + 1, limit: PHASE7_PAID_LIMIT, allowed: false }
		]);
		expect(record.end?.reason).toBe('paid-limit');
	});

	/**
	 * A paid run whose requirements phase stops, its row offering `rerun`, its own press having spent `spent` calls from none
	 * before the run: the rule's re-run of it is checked against what that press spent, ~~one try's reserve~~ ⭐ (package L,
	 * D16) the re-run's whole worst case ahead — a re-run of the work's whole press, a re-run of the review's refused reviews.
	 */
	const stoppedHaving = (rerun: 'rerunReview' | 'rerunWork', spent: number) =>
		laneOf({
			paid: true,
			prior: 0,
			presses: { ...ALL_COMPLETE, requirements: { outcome: answered('failure'), after: WAITING, calls: spent } },
			recoveries: {
				requirements: {
					offers: { rerunReview: rerun === 'rerunReview', rerunWork: true, abandon: true },
					acts: { [rerun]: { outcome: answered('success'), after: COMPLETED, calls: 1 } }
				}
			},
			signOffs: { root: GREEN, requirements: GREEN }
		});
	/** ⭐ D16 — the calls a stopped phase's press may spend for the re-run's worst case `ahead` to reach the limit exactly. */
	const reaching = (ahead: number) => PHASE7_PAID_LIMIT - PHASE7_NEGATIVE_CONTROL_RESERVE - ahead;

	// ~~⛔ REG-D-114 (14), AS AMENDED — before the rule’s re-run of a stopped phase’s REVIEW it counts ONE TRY’S RESERVE~~ ⛔ SUPERSEDED.
	it('⛔ D16 (REG-D-135 (4)) — before the rule’s re-run of a stopped phase’s REVIEW it counts its refused reviews × 6 — here every review the attempt holds, the store naming none: one reaching the limit exactly is pressed, and one a call past it is not', async () => {
		// ⛔ PREDICTED RED (package L), read from the code: the re-run counted ONE TRY'S RESERVE, 4, so a re-run whose refused
		// reviews pass the limit was pressed. ⭑ The phase's own check passes under either count (its press is the whole of the
		// spend before it), so the red is the re-run's. The re-run and every phase are scripted.
		const at = stoppedHaving('rerunReview', reaching(REREVIEW_UNREAD));
		const pressed = await at.run();
		expect(at.only('recover '), 'a re-run of the review whose refused reviews reach the limit was held back').toEqual([
			'recover requirements rerunReview'
		]);
		expect(pressed.units[1]!.recovery[0]?.limitCheck).toEqual({
			prior: 0,
			recorded: reaching(REREVIEW_UNREAD),
			reserve: 4,
			ahead: REREVIEW_UNREAD,
			counted: COUNTED_REREVIEW_UNREAD,
			total: PHASE7_PAID_LIMIT,
			limit: PHASE7_PAID_LIMIT,
			allowed: true
		});
		// ⭑ Pressed, it spends a call, and the next phase is held back past the limit.
		// ⛔ MOVED (package M; design D7): ~~'beginExecute root'~~ first.
		expect([at.only('beginExecute'), pressed.end?.reason]).toEqual([['beginExecute requirements'], 'paid-limit']);
		const past = stoppedHaving('rerunReview', reaching(REREVIEW_UNREAD) + 1);
		const held = await past.run();
		expect(past.only('recover '), 'a re-run of the review whose refused reviews pass the limit was pressed').toEqual([]);
		expect(held.units[1]!.recovery.map((r) => [r.act, r.limitCheck?.total, r.limitCheck?.allowed, r.notPressed])).toEqual([
			['rerunReview', PHASE7_PAID_LIMIT + 1, false, `the limit: ${PHASE7_PAID_LIMIT + 1} of ${PHASE7_PAID_LIMIT} reviewer calls (D8)`]
		]);
	});

	it('⭐ D16 (REG-D-135 (4)) — where the store NAMES the stopped attempt’s refused reviews, the re-run of the review counts those × 6, never every review the attempt could hold: two named, 12 — at the limit exactly, pressed; a call past it, not', async () => {
		// ⛔ PREDICTED RED (package L): the re-run counted ONE TRY'S RESERVE, 4, whatever the store named. ⭑ The server re-runs the
		// refused reviews alone (`rerunReview`), so counting every review the attempt could hold (198) would refuse a re-run that
		// fits — the count the store names is the press's whole worst case.
		const named = (spent: number) =>
			laneOf({
				paid: true,
				prior: 0,
				refusedReviews: { requirements: 2 },
				presses: { ...ALL_COMPLETE, requirements: { outcome: answered('failure'), after: WAITING, calls: spent } },
				recoveries: {
					requirements: {
						offers: { rerunReview: true, rerunWork: true, abandon: true },
						acts: { rerunReview: { outcome: answered('success'), after: COMPLETED, calls: 1 } }
					}
				},
				signOffs: { root: GREEN, requirements: GREEN }
			});
		const at = named(reaching(2 * 6));
		const pressed = await at.run();
		expect(at.only('recover '), 'a re-run of the review whose two refused reviews reach the limit was held back').toEqual([
			'recover requirements rerunReview'
		]);
		expect(pressed.units[1]!.recovery[0]?.limitCheck).toEqual({
			prior: 0,
			recorded: reaching(2 * 6),
			reserve: 4,
			ahead: 2 * 6,
			counted: 'its refused reviews’ worst case, 2 × 6 calls',
			total: PHASE7_PAID_LIMIT,
			limit: PHASE7_PAID_LIMIT,
			allowed: true
		});
		const past = named(reaching(2 * 6) + 1);
		await past.run();
		expect(past.only('recover '), 'a re-run of the review whose two refused reviews pass the limit was pressed').toEqual([]);
	});

	// ~~⛔ REG-D-114 (14), AS AMENDED — before the rule’s re-run of a stopped phase’s WORK it counts ONE TRY’S RESERVE~~ ⛔ SUPERSEDED.
	it('⛔ D16 (REG-D-135 (4)) — before the rule’s re-run of a stopped phase’s WORK it counts the press’s WHOLE worst case, 210: one reaching the limit exactly is pressed, and one a call past it is not', async () => {
		// ⛔ PREDICTED RED (package L), read from the code: the re-run of the work counted ONE TRY'S RESERVE, 4, so a re-run
		// whose whole press passes the limit was pressed. ⭑ The phase's own check passes under either count, so the red is the
		// re-run's. The re-run and every phase are scripted.
		const at = stoppedHaving('rerunWork', reaching(WHOLE_PRESS));
		const pressed = await at.run();
		expect(at.only('recover '), 'a re-run of the work whose whole press reaches the limit was held back').toEqual([
			'recover requirements rerunWork'
		]);
		expect(pressed.units[1]!.recovery[0]?.limitCheck).toEqual({
			prior: 0,
			recorded: reaching(WHOLE_PRESS),
			reserve: 4,
			ahead: WHOLE_PRESS,
			counted: COUNTED_PRESS,
			total: PHASE7_PAID_LIMIT,
			limit: PHASE7_PAID_LIMIT,
			allowed: true
		});
		const past = stoppedHaving('rerunWork', reaching(WHOLE_PRESS) + 1);
		const held = await past.run();
		expect(past.only('recover '), 'a re-run of the work whose whole press passes the limit was pressed').toEqual([]);
		expect(held.units[1]!.recovery.map((r) => [r.act, r.limitCheck, r.notPressed])).toEqual([
			[
				'rerunWork',
				{ prior: 0, recorded: reaching(WHOLE_PRESS) + 1, reserve: 4, ahead: WHOLE_PRESS, counted: COUNTED_PRESS, total: PHASE7_PAID_LIMIT + 1, limit: PHASE7_PAID_LIMIT, allowed: false },
				`the limit: ${PHASE7_PAID_LIMIT + 1} of ${PHASE7_PAID_LIMIT} reviewer calls (D8)`
			]
		]);
		expect(held.end?.reason).toBe('paid-limit');
	});

	it('⭐ R3-B F2 (the lead’s delegated decision of 2026-10-16, registered as REG-D-114 (15)) — half A’s sign-off presses are each given §3.2’s bound, four policies’ reviews: its values do not change', async () => {
		// ⛔ PREDICTED RED, read from the code: the lane gave its sign-off hands no bound at all — the press chose its own, the
		// same for every unit of either half (`PHASE7_RECORD_ASSURANCE_MS`).
		const l = laneOf({
			paid: true,
			prior: 10,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				requirements: GREEN,
				design: {
					ra: refusedWith(DID_NOT_CONCLUDE),
					raAfter: ASSESSING,
					rerun: { offered: true, outcome: answered('success'), after: ASSURED },
					msAfter: SATISFIED
				},
				implementation: GREEN,
				'end-to-end': GREEN
			}
		});
		await l.run();
		expect(l.bounds, 'a sign-off press of half A was not given §3.2’s bound').toEqual([
			['recordAssurance requirements', PHASE7_RECORD_ASSURANCE_MS],
			['recordAssurance design', PHASE7_RECORD_ASSURANCE_MS],
			['rerunDeclared design', PHASE7_RECORD_ASSURANCE_MS],
			['recordAssurance implementation', PHASE7_RECORD_ASSURANCE_MS],
			['recordAssurance end-to-end', PHASE7_RECORD_ASSURANCE_MS],
			['recordAssurance root', PHASE7_RECORD_ASSURANCE_MS]
		]);
	});

	it('⭐ E12F F3 (REG-D-105 (4), REG-D-112 (a)) — PAID: a Record Assurance refused whose row, read afresh, offers re-running the declared reviews that did not conclude has them re-run ONCE by the rule, the limit read first; accepted, Mark Satisfied follows', async () => {
		// ⛔ PREDICTED RED, read from the code: the refused Record Assurance was recorded and the unit left — UNDER_ASSURANCE and
		// ASSESSING, stranded, as the page then offered it nothing to do.
		const l = laneOf({
			paid: true,
			prior: 10,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				requirements: GREEN,
				design: {
					ra: refusedWith(DID_NOT_CONCLUDE),
					raAfter: ASSESSING,
					calls: 4,
					rerun: { offered: true, outcome: answered('success'), after: ASSURED, calls: 1 },
					msAfter: SATISFIED
				},
				implementation: GREEN,
				'end-to-end': GREEN
			}
		});
		const record = await l.run();
		const onDesign = l.calls.filter((c) => c.endsWith(' design'));
		expect(onDesign, 'the rule did not re-run the declared reviews of a refused sign-off').toEqual([
			'beginExecute design',
			'recordAssurance design',
			'offersDeclaredRerun design',
			'rerunDeclared design',
			'markSatisfied design'
		]);
		const design = record.units[2]!.signOff!;
		expect([design.rerunDeclared, design.rerunLimitCheck?.ahead, design.rerunLimitCheck?.allowed, design.markSatisfied?.after, design.refused]).toEqual([
			actAnswered('success', ASSURED),
			// ⭐ Package L — D13: ~~16~~ 4 × 6.
			24,
			true,
			SATISFIED,
			null
		]);
		// ⭐ E12's re-review F4 — Record Assurance's refusal is KEPT, on its own act, though no refusal stands: the rule's accepted
		// re-run stood in for it, and Mark Satisfied was accepted.
		expect([design.recordAssurance?.refusal, design.rerunDeclared?.refusal, design.markSatisfied?.refusal]).toEqual([
			DID_NOT_CONCLUDE,
			null,
			null
		]);
		expect(l.action('03-design-rerunDeclaredReviews'), 'the re-run’s answer was not kept').toBe(true);
		expect([record.end?.reason, laneVerdict(record)]).toEqual(['complete', []]);
	});

	it('⛔ E12F F3 — a declared re-run refused again is LEFT AS FOUND: never a second re-run, no Mark Satisfied; a row offering none, and one the limit stops, are left as found too', async () => {
		const refusedTwice = await laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				design: { ra: refusedWith(DID_NOT_CONCLUDE), raAfter: ASSESSING, rerun: { offered: true, outcome: answered('failure'), after: ASSESSING } }
			}
		}).run();
		const twice = refusedTwice.units[2]!.signOff!;
		expect([twice.rerunDeclared?.envelopeType, twice.markSatisfied, twice.refused]).toEqual([
			'failure',
			null,
			{ act: 'Re-run the declared reviews', reason: '{"type":"failure"}' }
		]);
		// ⭐ E12's re-review F4 — the refusal that stands is the re-run's; Record Assurance's own is kept on its act.
		expect([twice.recordAssurance?.refusal, twice.rerunDeclared?.refusal]).toEqual([DID_NOT_CONCLUDE, '{"type":"failure"}']);
		const notOffered = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: { root: GREEN, design: { ra: answered('failure'), raAfter: ASSESSING, rerun: { offered: false } } }
		});
		const left = (await notOffered.run()).units[2]!.signOff!;
		expect([left.rerunDeclared, left.refused?.act, notOffered.only('rerunDeclared')]).toEqual([null, 'Record Assurance', []]);
		// ⭐ The limit read before the re-run stops it, as before a phase: recorded, the run ends `paid-limit`, and the lane stops
		// there — the root's sign-off, prior + 12 + 4 + 8, 6 under the limit, which would fit, is never attempted. ⭐ The merge
		// of E12 and E3 — stated against `PHASE7_PAID_LIMIT`, now ~~450~~ ~~⭐ 600 (`REG-D-117` Q10; P5 package C, F2)~~ ~~⭐ 650
		// (`REG-D-120` Q15; P6 package L, F1)~~ ⭐ 800 (`REG-D-123` Q26; package Q, F5):
		// ~~200 + 12 + 4 + 8 = 224~~. ⭐ R3-B's fix round (F1) —
		// ~~prior: PHASE7_PAID_LIMIT - 30~~: each phase counts ~~its worst case~~ ⭐ one try's reserve (`REG-D-114` (14), as
		// amended 2026-10-16), so the calls before the sign-offs are spent before the run, or in its last phase
		// (`spentBySignOff`), and "prior" above is those calls, the same total.
		// ⛔ MOVED (package M; design D6): ~~`spentBySignOff`~~ — spent in design's own press, its sign-off following it.
		const near = spentBefore('design', PHASE7_PAID_LIMIT - 30);
		const limited = laneOf({
			paid: true,
			prior: near.prior,
			presses: near.presses,
			signOffs: {
				root: GREEN,
				design: { ra: answered('failure'), raAfter: ASSESSING, calls: 12, rerun: { offered: true, outcome: answered('success'), after: ASSURED } }
			}
		});
		const stopped = await limited.run();
		const atTheLimit = stopped.units[2]!.signOff!;
		expect([atTheLimit.rerunLimitCheck?.allowed, atTheLimit.rerunDeclared, limited.only('rerunDeclared'), stopped.end?.reason]).toEqual([
			false,
			null,
			[],
			'paid-limit'
		]);
		expect([atTheLimit.notPressed, stopped.units[0]!.signOff, limited.only('recordAssurance root')]).toEqual([
			// ⭐ Package L — D13: ~~+ 2, 16~~ — 30 under, design's 12 spent, 4 held back and its re-run's 4 × 6: 10 over.
			`the limit: ${PHASE7_PAID_LIMIT + 10} of ${PHASE7_PAID_LIMIT} reviewer calls, the sign-off's own 24 counted (D8; E12F F2)`,
			null,
			[]
		]);
		// ⭐ Package M (`REG-D-135` (2); design D6) — AND THE LANE STOPS THERE: no later unit's press is checked, the page's offers
		// are not read again. ⛔ Since the sign-off follows each press in the one loop, a lane that ignored the re-run's limit
		// still ended `paid-limit` — at the NEXT unit's own check, its whole press past the limit — so the run's end alone no
		// longer told the two apart (E12-M64, measured SURVIVED by this package's first run, 2026-10-26, before this pin).
		expect(
			[stopped.units[3]!.limitCheck, stopped.units[4]!.limitCheck],
			'the lane went on to check a later press after the limit stopped the re-run'
		).toEqual([null, null]);
	});

	it('⛔ E12F F3 — a Record Assurance with NO ANSWER is left as found: the rule re-runs nothing beside a press the server may still be running (D4), whatever the row then offers', async () => {
		// ⛔ PREDICTED RED, read from the code: the rule took any Record Assurance short of success — one that outlasted its
		// bound, or whose request failed in transit — for a refusal, read the row afresh and re-ran the declared reviews.
		const unanswered: readonly ActionOutcome[] = [
			{ ...OUTLASTED, timedOutAfterMs: PHASE7_RECORD_ASSURANCE_MS },
			LOST_IN_TRANSIT
		];
		for (const ra of unanswered) {
			const l = laneOf({
				paid: true,
				presses: ALL_COMPLETE,
				signOffs: {
					root: GREEN,
					design: { ra, raAfter: ASSESSING, rerun: { offered: true, outcome: answered('success'), after: ASSURED } }
				}
			});
			const design = (await l.run()).units[2]!.signOff!;
			expect(
				[l.only('offersDeclaredRerun', 'rerunDeclared', 'markSatisfied design'), design.rerunDeclared, design.refused],
				refusalOf(ra)
			).toEqual([[], null, { act: 'Record Assurance', reason: refusalOf(ra) }]);
		}
	});

	// ── ⛔⛔ E12’s re-review F1 (D4; `REG-F-535`) — A SIGN-OFF ACT WITH NO ANSWER ENDS THE RUN THERE ───────────────────────────
	// Since E2 a sign-off act asks the reviewer, and each declared review records its calls only when it finishes: a press
	// beside one still running runs two units' reviews at once, and the limit read before it misses the calls in flight.
	it('⛔ E12’s re-review F1 (D4) — a Record Assurance with NO ANSWER ends the run there: nothing is pressed beside it, the final archive is taken, and the run ends for the act', async () => {
		// ⛔ PREDICTED RED, read from the code: the unanswered press was recorded refused and the lane went on — the page loaded,
		// implementation's limit read without design's calls in flight, its Record Assurance pressed, then the root's — and the
		// run ended `complete`.
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				requirements: GREEN,
				design: { ra: { ...OUTLASTED, timedOutAfterMs: PHASE7_RECORD_ASSURANCE_MS }, raAfter: ASSESSING },
				implementation: GREEN,
				'end-to-end': GREEN
			}
		});
		const record = await l.run();
		expect(
			l.only('recordAssurance', 'offersRecordAssurance', 'offersDeclaredRerun', 'rerunDeclared', 'markSatisfied'),
			'an act was pressed beside a Record Assurance with no answer'
		).toEqual(['recordAssurance requirements', 'markSatisfied requirements', 'recordAssurance design']);
		const detail = `Design's Record Assurance outlasted its allowance of ${PHASE7_RECORD_ASSURANCE_MS} ms`;
		expect(record.end).toEqual({ reason: 'allowance-exceeded', at: expect.any(String), detail });
		// ⭐ The store read after it, then the final archive, which holds the sign-offs made before it — and nothing else.
		expect(l.calls.slice(l.calls.indexOf('recordAssurance design'))).toEqual([
			'recordAssurance design',
			'read',
			'screenshot 06-final',
			'read',
			'archive 06-final',
			'flushPosts'
		]);
		const design = record.units[2]!.signOff!;
		expect([design.recordAssurance, design.refused]).toEqual([
			{ status: null, envelopeType: null, timedOutAfterMs: PHASE7_RECORD_ASSURANCE_MS, requestFailure: null, refusal: null, after: ASSESSING },
			{ act: 'Record Assurance', reason: `no answer within ${PHASE7_RECORD_ASSURANCE_MS} ms` }
		]);
		expect(
			[record.units[3]!.signOff, record.units[4]!.signOff, record.units[0]!.signOff],
			'a sign-off after the unanswered one was attempted'
		).toEqual([null, null, null]);
		expect(l.written().end?.reason).toBe('allowance-exceeded');
		expect(laneVerdict(record)).toEqual([`the run ended 'allowance-exceeded', not 'complete': ${detail}`]);
	});

	it('⛔ E12’s re-review F1 (D4) — and so does the rule’s re-run of the declared reviews with no answer, a Record Assurance lost in transit, and — D4’s general form — a Mark Satisfied with none', async () => {
		const outlasted = (ms: number): ActionOutcome => ({ ...OUTLASTED, timedOutAfterMs: ms });
		const cases = [
			{
				design: {
					ra: answered('failure'),
					raAfter: ASSESSING,
					rerun: { offered: true, outcome: outlasted(PHASE7_RECORD_ASSURANCE_MS), after: ASSESSING }
				},
				last: 'rerunDeclared design',
				end: ['allowance-exceeded', `Design's Re-run the declared reviews outlasted its allowance of ${PHASE7_RECORD_ASSURANCE_MS} ms`]
			},
			{
				design: { ra: LOST_IN_TRANSIT, raAfter: ASSESSING },
				last: 'recordAssurance design',
				end: [
					'request-failed',
					"Design's Record Assurance failed in transit (net::ERR_EMPTY_RESPONSE): the server may have stopped, or may still be running it"
				]
			},
			{
				design: { ...GREEN, ms: outlasted(PHASE7_SIGN_OFF_MS) },
				last: 'markSatisfied design',
				end: ['allowance-exceeded', `Design's Mark Satisfied outlasted its allowance of ${PHASE7_SIGN_OFF_MS} ms`]
			}
		];
		for (const c of cases) {
			const l = laneOf({
				paid: true,
				presses: ALL_COMPLETE,
				signOffs: { root: GREEN, requirements: GREEN, design: c.design, implementation: GREEN, 'end-to-end': GREEN }
			});
			const record = await l.run();
			const acts = l.only('recordAssurance', 'offersRecordAssurance', 'offersDeclaredRerun', 'rerunDeclared', 'markSatisfied');
			expect(acts.slice(acts.indexOf(c.last) + 1), `${c.last}: an act was pressed after it`).toEqual([]);
			expect([record.end?.reason, record.end?.detail], c.last).toEqual(c.end);
			expect(l.archives.at(-1)?.name, `${c.last}: the final archive was not taken`).toBe('06-final');
		}
	});

	it('⛔ E12’s re-review F1 — a throw AFTER a sign-off act with no answer keeps why the run ended: the store read beside reviews still running must not relabel it a lane error', async () => {
		// ⭑ Reads: ~~the root's; two per phase (its limit, its store); requirements' limit, then the store after its Record
		// Assurance and after its Mark Satisfied; design's limit — and, the fourteenth, the store after design's Record
		// Assurance~~ ⭐ (package M, D6): the order's; requirements' limit, upstream and store, its sign-off's limit, and the store
		// after its Record Assurance and after its Mark Satisfied (2 to 7); design's limit, upstream and store, its sign-off's
		// limit — and, the twelfth, the store after design's Record Assurance, as a server gone would leave it.
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				requirements: GREEN,
				design: { ra: { ...OUTLASTED, timedOutAfterMs: PHASE7_RECORD_ASSURANCE_MS }, raAfter: ASSESSING }
			},
			readThrowsAt: 12
		});
		await expect(l.run()).rejects.toThrow('connect ECONNREFUSED 127.0.0.1:4322');
		expect([l.written().end?.reason, l.written().end?.detail]).toEqual([
			'allowance-exceeded',
			`Design's Record Assurance outlasted its allowance of ${PHASE7_RECORD_ASSURANCE_MS} ms; then: connect ECONNREFUSED 127.0.0.1:4322`
		]);
		// ⛔ E12's polish (the confirm's F1 residue) — AND THE ACT AND ITS BOUND ARE KEPT, whatever the read did. ⛔ PREDICTED RED,
		// driven by the confirm: design's sign-off was assigned only when `signOff` returned, so lane/run.json held none, and the
		// report read the lane's own end as a problem with its inputs and design's stage 7 as a sign-off never attempted.
		const kept = l.written().units[2]!.signOff;
		expect(
			[kept?.offered, kept?.limitCheck?.allowed, kept?.recordAssurance, kept?.refused],
			'the act and its bound were lost with the read after it'
		).toEqual([
			true,
			true,
			{ status: null, envelopeType: null, timedOutAfterMs: PHASE7_RECORD_ASSURANCE_MS, requestFailure: null, refusal: null, after: null },
			{ act: 'Record Assurance', reason: `no answer within ${PHASE7_RECORD_ASSURANCE_MS} ms` }
		]);
		// ⭐ And on disk BEFORE the read: a run killed while it hung would leave it too — no catch writes then.
		expect(
			l.onDiskAtTheFailedRead()?.units[2]?.signOff?.recordAssurance?.timedOutAfterMs,
			'the act was not on disk when the read began'
		).toBe(PHASE7_RECORD_ASSURANCE_MS);
	});

	it('⛔ E12’s polish (the confirm’s F1 residue, its general form) — whatever the store read after it does, an act the lane pressed stays in lane/run.json with its bound: the rule’s re-run of the declared reviews, a Mark Satisfied, and a recovery act', async () => {
		const outlasted = (ms: number): ActionOutcome => ({ ...OUTLASTED, timedOutAfterMs: ms });
		const gone = 'connect ECONNREFUSED 127.0.0.1:4322';
		// ⭑ Reads, as above, to design's sign-off's limit (~~13~~ 11, package M); then the store after its refused Record
		// Assurance (~~14~~ 12), the re-run's limit (~~15~~ 13) and — the ~~sixteenth~~ fourteenth — the store after the re-run,
		// which got no answer.
		const rerun = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				requirements: GREEN,
				design: { ra: answered('failure'), raAfter: ASSESSING, rerun: { offered: true, outcome: outlasted(PHASE7_RECORD_ASSURANCE_MS), after: ASSESSING } }
			},
			readThrowsAt: 14
		});
		await expect(rerun.run()).rejects.toThrow(gone);
		const reran = rerun.written().units[2]!.signOff;
		expect([reran?.recordAssurance?.after, reran?.rerunLimitCheck?.allowed, reran?.rerunDeclared, reran?.refused], 'the re-run').toEqual([
			ASSESSING,
			true,
			{ status: null, envelopeType: null, timedOutAfterMs: PHASE7_RECORD_ASSURANCE_MS, requestFailure: null, refusal: null, after: null },
			{ act: 'Re-run the declared reviews', reason: `no answer within ${PHASE7_RECORD_ASSURANCE_MS} ms` }
		]);
		// ⭑ Design's sign-off's limit (~~13~~ 11, package M), the store after its accepted Record Assurance (~~14~~ 12), and — the
		// ~~fifteenth~~ thirteenth — after Mark Satisfied, whose request failed in transit.
		const satisfied = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: { root: GREEN, requirements: GREEN, design: { ...GREEN, ms: LOST_IN_TRANSIT } },
			readThrowsAt: 13
		});
		await expect(satisfied.run()).rejects.toThrow(gone);
		const marked = satisfied.written().units[2]!.signOff;
		expect([satisfied.written().end?.reason, marked?.recordAssurance?.after, marked?.markSatisfied, marked?.refused], 'Mark Satisfied').toEqual([
			'request-failed',
			ASSURED,
			{ status: null, envelopeType: null, timedOutAfterMs: null, requestFailure: 'net::ERR_EMPTY_RESPONSE', refusal: null, after: null },
			{ act: 'Mark Satisfied', reason: 'no answer: the request failed in transit (net::ERR_EMPTY_RESPONSE)' }
		]);
		// ⭑ D4's general form, the run plan's rule — reads: ~~the root's~~ the order's (package M); requirements' limit, upstream
		// and store; the re-run's limit; and — the ~~fifth~~ sixth — the store after the re-run of its review, which got no answer.
		const recovered = laneOf({
			paid: true,
			presses: { ...OTHERS_COMPLETE, requirements: { outcome: answered('failure'), after: WAITING } },
			recoveries: { requirements: { offers: EVERY_OFFER, acts: { rerunReview: { outcome: outlasted(PHASE7_UNIT_ALLOWANCE_MS), after: WAITING } } } },
			signOffs: OTHERS_GREEN,
			readThrowsAt: 6
		});
		await expect(recovered.run()).rejects.toThrow(gone);
		expect(
			recovered.written().units[1]!.recovery.map((r) => [r.act, r.limitCheck?.allowed, r.timedOutAfterMs, r.after, r.reading]),
			'the recovery act'
		).toEqual([['rerunReview', true, PHASE7_UNIT_ALLOWANCE_MS, null, null]]);
		expect(recovered.written().end?.reason).toBe('allowance-exceeded');
		expect(
			recovered.onDiskAtTheFailedRead()?.units[1]?.recovery.map((r) => r.timedOutAfterMs),
			'the recovery act was not on disk when the read began'
		).toEqual([PHASE7_UNIT_ALLOWANCE_MS]);
	});

	it('⛔ E12’s polish (fix3’s F1) — the store read after an accepted Record Assurance completes the act on the unit’s record, written before Mark Satisfied: a throw in Mark Satisfied’s wait leaves lane/run.json the state read, not `after: null`', async () => {
		// ⭑ Requirements' Record Assurance accepted, and the store read after it came back; then its Mark Satisfied hand
		// throws before it presses, as its wait for Record Assurance to leave the row does at its bound. ⛔ PREDICTED RED,
		// driven by the check: the read's state was returned and never written back, so lane/run.json kept the act as it
		// stood before the read, `after` null.
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: { root: GREEN, requirements: GREEN },
			markSatisfiedThrowsOn: 'requirements'
		});
		await expect(l.run()).rejects.toThrow(`locator.waitFor: Timeout ${PHASE7_UI_MS}ms exceeded.`);
		expect(l.calls.slice(l.calls.indexOf('recordAssurance requirements')), 'the throw came after the read').toEqual([
			'recordAssurance requirements',
			'read',
			'markSatisfied requirements',
			'flushPosts'
		]);
		expect(
			[l.written().end?.reason, l.written().units[1]!.signOff?.recordAssurance],
			'the state the read after Record Assurance came back with was lost'
		).toEqual(['lane-error', actAnswered('success', ASSURED)]);
		// ⭐ And on disk before Mark Satisfied: a run killed in its wait gets no catch to write the record.
		expect(
			l.onDiskWhenMarkSatisfiedThrew()?.units[1]?.signOff?.recordAssurance?.after,
			'the state read was not on disk when Mark Satisfied began'
		).toEqual(ASSURED);
	});

	it('⛔ E12’s polish (fix3’s F1, its general form) — and after a REFUSED Record Assurance: a throw before the rule’s re-run of the declared reviews leaves lane/run.json the state read', async () => {
		// ⭑ Reads to requirements' sign-off's limit (~~10~~ 5, package M: the order's, then its limit, upstream and store); the
		// store after its refused Record Assurance (~~11~~ 6); and — the ~~twelfth~~ seventh — the limit before the rule's re-run,
		// which throws as a server gone would. The re-run is never pressed.
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: { root: GREEN, requirements: { ra: answered('failure'), raAfter: ASSESSING, rerun: { offered: true } } },
			readThrowsAt: 7
		});
		await expect(l.run()).rejects.toThrow('connect ECONNREFUSED 127.0.0.1:4322');
		expect(l.calls.slice(l.calls.indexOf('recordAssurance requirements')), 'the throw came after the read').toEqual([
			'recordAssurance requirements',
			'read',
			'showOverview',
			'offersDeclaredRerun requirements',
			'read',
			'flushPosts'
		]);
		expect(
			l.written().units[1]!.signOff?.recordAssurance,
			'the state the read after Record Assurance came back with was lost'
		).toEqual(actAnswered('failure', ASSESSING));
		expect(
			l.onDiskAtTheFailedRead()?.units[1]?.signOff?.recordAssurance?.after,
			'the state read was not on disk when the re-run’s limit was read'
		).toEqual(ASSESSING);
	});

	it('⛔ E12’s polish (fix3’s F1, its general form) — and after the rule’s ACCEPTED re-run of the declared reviews: a throw in Mark Satisfied’s wait leaves lane/run.json the state read after the re-run', async () => {
		// ⭑ Requirements' Record Assurance refused, and the rule's re-run of its declared reviews accepted, the store read
		// after each; then the Mark Satisfied hand throws before it presses.
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				requirements: {
					ra: answered('failure'),
					raAfter: ASSESSING,
					rerun: { offered: true, outcome: answered('success'), after: ASSURED }
				}
			},
			markSatisfiedThrowsOn: 'requirements'
		});
		await expect(l.run()).rejects.toThrow(`locator.waitFor: Timeout ${PHASE7_UI_MS}ms exceeded.`);
		expect(l.calls.slice(l.calls.indexOf('recordAssurance requirements')), 'the throw came after the reads').toEqual([
			'recordAssurance requirements',
			'read',
			'showOverview',
			'offersDeclaredRerun requirements',
			'read',
			'rerunDeclared requirements',
			'read',
			'markSatisfied requirements',
			'flushPosts'
		]);
		const kept = l.written().units[1]!.signOff;
		expect(
			[kept?.recordAssurance, kept?.rerunDeclared],
			'the state the read after the re-run came back with was lost'
		).toEqual([actAnswered('failure', ASSESSING), actAnswered('success', ASSURED)]);
		expect(
			l.onDiskWhenMarkSatisfiedThrew()?.units[1]?.signOff?.rerunDeclared?.after,
			'the state read was not on disk when Mark Satisfied began'
		).toEqual(ASSURED);
	});

	it('⛔ an `error` envelope, and a redirect, reload the page before the store is read; a refusal does not', async () => {
		const l = laneOf({
			paid: true,
			presses: {
				...ALL_COMPLETE,
				requirements: { outcome: answered('error', 500), after: STOPPED },
				design: { outcome: answered('failure'), after: STOPPED },
				implementation: { outcome: answered('redirect'), after: STOPPED }
			},
			signOffs: { root: GREEN, 'end-to-end': GREEN }
		});
		await l.run();
		// ⭐ P7-6R R-1f: after the store is read, the run plan's rule loads the page again to read a stopped phase's choices —
		// AFTER the read, so each press is held to what comes between it and the store's first read.
		const beforeTheRead = (slug: string): string[] => {
			const pressed = l.calls.indexOf(`beginExecute ${slug}`);
			return l.calls
				.slice(pressed + 1, l.calls.indexOf('read', pressed))
				.filter((c) => c === 'showOverview');
		};
		expect(['requirements', 'design', 'implementation'].map(beforeTheRead)).toEqual([
			['showOverview'],
			[],
			['showOverview']
		]);
	});

	it('⛔ a unit whose row offers no Record Assurance is recorded as offered none, and nothing is pressed on it', async () => {
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: { root: GREEN, requirements: { ra: null } }
		});
		const record = await l.run();
		expect(record.units[1]!.signOff).toEqual({
			offered: false,
			// ⭐ `E12F` F2 — read before the row was: it would have allowed the press. ⭐ Package L — D13: ~~8, 12~~ 2 × 6, 16.
			limitCheck: { prior: 0, recorded: 0, reserve: 4, ahead: 12, counted: COUNTED_SIGN_OFF, total: 16, limit: PHASE7_PAID_LIMIT, allowed: true },
			recordAssurance: null,
			rerunDeclared: null,
			rerunLimitCheck: null,
			markSatisfied: null,
			refused: null,
			notPressed: null
		});
		expect(l.only('markSatisfied requirements')).toEqual([]);
	});

	it('⛔ an instantiation that did not build one unit per type ends the run, a lane error saying so, before anything is pressed', async () => {
		const titles = PHASE7_ARCHIVE_UNITS.map((u) => u.title);
		const l = laneOf({ paid: false, presses: ALL_COMPLETE, titles: titles.slice(0, 4) });
		await expect(l.run()).rejects.toThrow('instantiation did not build one unit per type');
		expect(l.only('beginExecute')).toEqual([]);
		expect(l.written().end?.reason).toBe('lane-error');
		expect(l.written().end?.detail).toContain(JSON.stringify(titles[4]));
	});
});

describe('⭐ D5 — every POST the page sends, logged — the refused ones too, which leave nothing in the stores', () => {
	it('⛔ one line per POST, numbered in the order sent, written as each completes; a GET is no line; what is unanswered is flushed', () => {
		const handlers: Record<string, ((x: unknown) => void)[]> = {};
		const page = {
			on: (event: string, h: (x: unknown) => void) => void (handlers[event] ??= []).push(h)
		};
		const fire = (event: string, x: unknown) => handlers[event]?.forEach((h) => h(x));
		const request = (method: string, url: string) => ({
			method: () => method,
			url: () => url,
			failure: () => ({ errorText: 'net::ERR_ABORTED' })
		});
		const file = join(ROOT, 'posts.jsonl');
		const log = logPosts(page as unknown as Page, file);
		const a = request('POST', `${PAGE_URL}?/beginExecute`);
		const b = request('POST', `${PAGE_URL}?/recordAssurance`);
		const c = request('GET', `${PAGE_URL}/__data.json`);
		const d = request('POST', `${PAGE_URL}?/markSatisfied`);
		for (const r of [a, b, c, d]) fire('request', r);
		fire('response', { request: () => b, status: () => 200 });
		fire('response', { request: () => c, status: () => 200 });
		fire('requestfailed', a);
		log.flush();
		const lines = readFileSync(file, 'utf8')
			.trim()
			.split('\n')
			.map((l) => JSON.parse(l) as Record<string, unknown>);
		expect(lines.map(({ at: _at, ...rest }) => rest)).toEqual([
			{ seq: 2, url: `${PAGE_URL}?/recordAssurance`, action: 'recordAssurance', status: 200 },
			{
				seq: 1,
				url: `${PAGE_URL}?/beginExecute`,
				action: 'beginExecute',
				status: null,
				failure: 'net::ERR_ABORTED'
			},
			{
				seq: 3,
				url: `${PAGE_URL}?/markSatisfied`,
				action: 'markSatisfied',
				status: null,
				failure: 'no response before the run ended'
			}
		]);
		expect(lines.every((l) => typeof l.at === 'string')).toBe(true);
	});

	it('⭐ a POST’s action is the one its URL names', () => {
		expect(actionOfUrl(`${PAGE_URL}?/beginExecute`)).toBe('beginExecute');
		expect(actionOfUrl(`${PAGE_URL}?/createType&x=1`)).toBe('createType');
		expect(actionOfUrl(PAGE_URL)).toBeNull();
	});
});

describe('⭐ D2 — the lane writes only under <RUN>/lane, and a run folder serves one run', () => {
	it('⛔ a lane that already holds a boot record is refused, and a lane file is written once', () => {
		const run = join(ROOT, 'run-folder');
		mkdirSync(run);
		const paths = openLane(run);
		expect(paths).toEqual(lanePaths(run));
		writeOnce(paths.boot, { mode: 'dry' });
		expect(() => writeOnce(paths.boot, { mode: 'paid' })).toThrow('EEXIST');
		expect(() => openLane(run)).toThrow(
			`refused: ${paths.boot} already exists — this run folder has served a run, and a run folder serves one (design §6 P7-2 D2)`
		);
		writeFileSync(join(paths.actions, 'x.json'), '{}');
		expect(readFileSync(paths.boot, 'utf8')).toBe('{\n\t"mode": "dry"\n}\n');
	});
});

describe('⭐ the arrangement — the PWA as the designer stored it, read back beside the declaration', () => {
	/** `PHASE7_PWA`'s types as the designer stores them, each with what the form records. */
	function storedTypes(drop?: string): EngineSnapshot {
		const ids = new Map(PHASE7_PWA.types.map((t, i) => [t.name, `typ_${i}`]));
		const pwuTypes = PHASE7_PWA.types.map((t) => ({
			id: ids.get(t.name)!,
			state: {
				pwaId: 'pwa_1',
				name: t.name,
				pwuKind: t.pwuKind,
				purpose: t.purpose,
				workDischarge: t.workDischarge,
				isRoot: t.isRoot === true,
				promptTemplate:
					t.prompt === undefined
						? undefined
						: {
								templateText: t.prompt,
								status: 'ACTIVE',
								declaredPlaceholders: promptMarkers(t.prompt),
								...(t.name === drop ? {} : { outputContract: t.outputContract })
							},
				requiredAssurancePolicyIds: [...t.policyIds],
				permittedChildren: (t.children ?? []).map((c) => ({
					typeId: ids.get(c)!,
					cardinality: 'M1'
				}))
			}
		}));
		return { pwuTypes } as unknown as EngineSnapshot;
	}

	it('⛔ a faithful record reads as declared; one whose output contract the form dropped does not', () => {
		const faithful = typesAsTyped(storedTypes(), 'pwa_1', PHASE7_PWA.types);
		expect(faithful.typed).toEqual(faithful.expected);
		const dropped = typesAsTyped(storedTypes('Design'), 'pwa_1', PHASE7_PWA.types);
		expect(dropped.typed).not.toEqual(dropped.expected);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L7 — design D61 (`REG-D-151` (1)): the fourth run's Undertaking states the product brief, which
// every unit's instruction now states with its intended product. ⛔ PREDICTED RED: at HEAD its objective was one line of its own.
describe('⭐⭐ L7 (D61) — the lane’s Undertaking states the product brief, its intended product still wordfreq', () => {
	it('⛔ its objective is PRODUCT_BRIEF, verbatim — what every unit’s instruction states; its name and intended product unchanged', () => {
		expect(PHASE7_UNDERTAKING.objective, 'the lane’s objective is not the brief').toBe(PRODUCT_BRIEF);
		expect([PHASE7_UNDERTAKING.name, PHASE7_UNDERTAKING.product]).toEqual(['wordfreq realization', 'wordfreq']);
	});
});

/**
 * ⭐⭐ Package L16 — D71 (`REG-D-163` (2)) — one round of a unit's sign-off as the fake hands read it: Record Assurance, Mark Satisfied, the store
 * after each, the reviewer calls, the declared re-run and the re-run of its rejected work.
 */
interface SignOffScript {
	ra: ActionOutcome | null;
	raAfter?: UnitState;
	ms?: ActionOutcome;
	msAfter?: UnitState;
	calls?: number;
	recorded?: FixtureRoundRows;
	rerun?: { offered: boolean; outcome?: ActionOutcome; after?: UnitState; calls?: number };
	rejected?: RejectedScript;
	/** ⭐⭐ L17b2 (D82) — after a refused Record Assurance whose row offers no declared re-run: the round's stage and what the page offers after it. */
	loop?: LoopScript;
}
/**
 * ⭐⭐ L17b2 (D82; the lead's rulings 14, 15 and 20, §16) — ONE ROUND'S LOOP: its stage — what its press came to and the reviewer calls it recorded
 * (absent: not offered) — and what the page offers after it, read afresh: the first entry after the stage, the next after each re-ask; and what the
 * send-back came to, where one is pressed. D71's re-run, offered here (`rerun`), is pressed by the round's `rejected` script, as before.
 */
interface LoopScript {
	readonly stage?: { readonly outcome: ActionOutcome; readonly calls?: number; readonly recorded?: FixtureRoundRows };
	readonly offers: readonly LoopOffers[];
	readonly sendBack?: {
		readonly outcome: ActionOutcome;
		readonly observedReplacements?: Readonly<Record<string, string>>;
		readonly form?: ReturnType<typeof recoveryRow>;
	};
}
/** ⭐⭐ L17b2 — what the page offers once the round's stage has run: the sponsor's statement, the Historian asked again, D71's re-run, the send-back's candidates. */
interface LoopOffers {
	readonly wayBackKind?: NoActionCase['kind'];
	readonly sponsorDecides?: string;
	readonly historianAgain?: { readonly outcome: ActionOutcome; readonly calls?: number; readonly recorded?: FixtureRoundRows };
	readonly rerun?: boolean;
	readonly sendBack?: readonly { readonly id: string; readonly title: string }[];
}
/** ⭐⭐ Package L16 — D71 — the row's offer of re-running the work its declared reviews rejected, what the act came to, and the round after. */
interface RejectedScript {
	offered: boolean;
	outcome?: ActionOutcome;
	after?: UnitState;
	calls?: number;
	again?: SignOffScript;
}

// ⭐⭐ `JAN-EXEC` Phase 7, package L16 — design D71 (`REG-D-163` (2); the live-run design's rule (2), as amended 2026-11-14): a unit its declared
// reviews reject at its sign-off has its work re-run ONCE by the rule, with their findings, the press's whole worst case counted first
// (`REG-D-135` (4)); then its sign-off again, which never presses that act again — a second rejection leaves it as found, and the run ends
// `withheld`, as today (P7-6's rule (3), which abandons, is not extended).
/** ⭐ D71 — a unit its declared reviews rejected at its sign-off: under assurance, its execution SUCCEEDED, its assurance REJECTED. */
const REJECTED = unitState('UNDER_ASSURANCE', 'SUCCEEDED', 'REJECTED', 'SUCCEEDED');
// ⭐⭐ L17b2 — D82 (`REG-D-166` (8); the lead's §16) — ~~ONCE by the rule … a second rejection leaves it as found~~: no count bounds the way back now.
// After each refusal the lane presses the round's assurance stage, its worst case counted first (2: the writer's call and the Historian's; ruling 20,
// as §16 restates it), then the way back the page offers by the round's records, and the sign-off again under the same rule; the Historian's recorded
// judgment and the spend limit bound it (`REG-D-148`). The describe after this one holds the rest of the loop.
/** ⭐ L17b2 — a round's stage, answered, its two reviewer calls recorded: the narrative writer's and the Historian's. */
const STAGED = { outcome: answered('success'), calls: 2 } as const;
/** ⭐ L17b2 — the loop's presses a run made, in order: the stage, the re-ask, the send-back and D71's re-run. */
const loopPresses = (l: ReturnType<typeof laneOf>): string[] => l.only('runAssuranceStage', 'rerunHistorian', 'sendWorkBack', 'rerunRejectedWork');

describe('⭐⭐ L16 (D71) — the rule’s re-run of the work a unit’s declared reviews rejected: ~~once,~~ ⭐ (D82) after the round’s assurance stage, with no count — its whole press counted first', () => {
	// ⭐ L17b2 (D82; the lead’s §16) — RESTATED: ~~"… has it re-run ONCE by the rule, its whole press counted; …"~~ — no count bounds the way back now
	// (`REG-D-166` (8)): the round’s stage first, its two reviewer calls counted before it; then the way back the page offers — here D71’s re-run alone,
	// the diagnosis having named this unit. Its old promise kept: the re-run’s whole press counted, its sign-off again, accepted, Mark Satisfied after
	// it. The title restated by the struck-word convention: `P6X-L16-M45` and `-M47`, which quote it, move with it at Stage 3.
	it('⛔ RED FIRST — PAID: a Record Assurance its declared reviews REJECT, whose row offers re-running the work with their findings, has it re-run ~~ONCE~~ by the rule ⭐ after the round’s assurance stage, each press’s worst case counted first; its sign-off again, accepted, Mark Satisfied follows', async () => {
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				design: {
					ra: answered('failure'),
					raAfter: REJECTED,
					calls: 12,
					// ⭐ L17b2 — the round’s stage, then the page offering D71’s re-run alone.
					loop: { stage: STAGED, offers: [{ rerun: true }] },
					rejected: { offered: true, outcome: answered('success'), after: COMPLETED, calls: 6, again: GREEN }
				}
			}
		});
		const record = await l.run();

		const design = record.units[2]!.signOff!;
		// ⭐ L17b2 — ~~`l.only('rerunRejectedWork', 'offersRejectedRerun')`, 'the rule did not re-run the rejected work once'~~: the loop’s presses, in order.
		expect(loopPresses(l), 'the rule did not press the round’s stage, then re-run the rejected work').toEqual([
			'runAssuranceStage design',
			'rerunRejectedWork design'
		]);
		// ⭐ L17b2 (ruling 20, as §16 restates it) — the stage pressed after its worst case was counted: its two reviewer calls.
		expect(
			[design.stage?.envelopeType, design.stageLimitCheck?.ahead, design.stageLimitCheck?.counted],
			'the stage was not pressed after its worst case was counted'
		).toEqual(['success', 2, COUNTED_AHEAD.assuranceStage]);
		expect(
			[design.rejectedRerun?.envelopeType, design.rejectedRerunLimitCheck?.ahead, design.rejectedRerunLimitCheck?.counted],
			'the re-run was not pressed after its whole press was counted'
		).toEqual(['success', PHASE7_UNIT_REVIEWER_CALLS, COUNTED_AHEAD.wholePress]);
		expect(
			[design.afterRerun?.recordAssurance?.envelopeType, design.afterRerun?.markSatisfied?.after, design.afterRerun?.refused],
			'the sign-off after the re-run did not accept the unit'
		).toEqual(['success', SATISFIED, null]);
		// ⭐ L17b2 — and the stage’s own: ~~three files~~ four.
		expect(
			['03-design-runAssuranceStage', '03-design-rerunRejectedWork', '03-design-recordAssuranceAfterRerun', '03-design-markSatisfiedAfterRerun'].map((a) =>
				l.action(a)
			),
			'the acts after the re-run kept no record of their own'
		).toEqual([true, true, true, true]);
	});

	// ⭐ L17b2 (D82; the lead’s §16) — RESTATED, INVERTED: ~~"rejected again, it is LEFT AS FOUND: the act is never pressed twice, nor its offer read
	// again, and no Mark Satisfied follows"~~ — D82 strikes the count (`REG-D-166` (8)): rejected again, the next round’s stage runs, and the way back its
	// records offer is pressed again; Mark Satisfied follows only a sign-off that accepts the unit. The title restated by the struck-word convention:
	// `P6X-L16-M45` and `-M46`, which quote it, move with it at Stage 3 (M46’s line, *"once"* itself, retires — §16).
	it('⛔ RED FIRST — rejected again, ~~it is LEFT AS FOUND: the act is never pressed twice, nor its offer read again, and no Mark Satisfied follows~~ ⭐ the next round’s stage and its way back, with no count: the act pressed again after that round’s stage, and Mark Satisfied only once a sign-off accepts the unit', async () => {
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				design: {
					ra: answered('failure'),
					raAfter: REJECTED,
					loop: { stage: STAGED, offers: [{ rerun: true }] },
					rejected: {
						offered: true,
						outcome: answered('success'),
						after: COMPLETED,
						again: {
							ra: answered('failure'),
							raAfter: REJECTED,
							loop: { stage: STAGED, offers: [{ rerun: true }] },
							rejected: { offered: true, outcome: answered('success'), after: COMPLETED, again: GREEN }
						}
					}
				}
			}
		});
		const record = await l.run();

		const design = record.units[2]!.signOff!;
		// ⭐ L17b2 — ~~'the rule re-ran the rejected work more than once'~~: each round’s stage, then its way back.
		expect(loopPresses(l), 'the rule did not run each round’s stage and its way back, with no count').toEqual([
			'runAssuranceStage design',
			'rerunRejectedWork design',
			'runAssuranceStage design',
			'rerunRejectedWork design'
		]);
		// ⭐ L17b2 — ~~`[…, design.afterRerun?.rejectedRerun, …]` equal to `['Record Assurance', undefined, null, null]`, 'a unit rejected again was pressed
		// on'~~: rejected again (its refusal kept), the second round’s stage and re-run pressed, and the unit accepted after them — never before.
		expect(
			[
				design.afterRerun?.refused?.act,
				design.afterRerun?.stage?.envelopeType,
				design.afterRerun?.rejectedRerun?.envelopeType,
				design.afterRerun?.afterRerun?.markSatisfied?.after,
				design.afterRerun?.markSatisfied,
				design.markSatisfied
			],
			'a unit rejected again was not taken round the loop again, or was marked satisfied before a sign-off accepted it'
		).toEqual(['Record Assurance', 'success', 'success', SATISFIED, null, null]);
	});

	it('⛔ RED FIRST — the limit refuses the re-run, its whole press counted: not pressed, recorded, and the run ends paid-limit', async () => {
		// ⭐ The arithmetic: design's press fits (prior + 0 recorded + 4 + 210 = limit − 6), its sign-off fits (prior + 4 + 24), and its
		// Record Assurance records 12 calls, so the re-run's whole press does not (prior + 12 + 4 + 210 = limit + 6).
		// ⭐ L17b2 (D82) — and the round’s stage before it: its check fits (prior + 12 + 4 + 2 = limit − 202) and it records its 2 calls, so the re-run’s
		// whole press does not (~~prior + 12 + 4 + 210 = limit + 6~~ prior + 14 + 4 + 210 = limit + 8).
		const l = laneOf({
			paid: true,
			prior: PHASE7_PAID_LIMIT - 220,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				design: {
					ra: answered('failure'),
					raAfter: REJECTED,
					calls: 12,
					loop: { stage: STAGED, offers: [{ rerun: true }] },
					rejected: { offered: true, outcome: answered('success'), after: COMPLETED }
				}
			}
		});
		const record = await l.run();

		const design = record.units[2]!.signOff!;
		// ⭐ L17b2 — the round’s stage first, within the limit. Soft, so the check after it is observed at HEAD, where no stage is pressed.
		expect.soft([design.stageLimitCheck?.allowed, design.stage?.envelopeType], 'arrangement: the round’s stage was pressed first, within the limit').toEqual([
			true,
			'success'
		]);
		expect(
			[design.rejectedRerunLimitCheck?.allowed, design.rejectedRerun, l.only('rerunRejectedWork')],
			'the re-run was pressed past the limit'
		).toEqual([false, undefined, []]);
		// The lane's own spelling, as its other limit notes have it (`the sign-off's own … counted`): an ASCII apostrophe.
		expect(design.notPressed ?? '').toContain("the re-run's whole press counted");
		expect(record.end?.reason).toBe('paid-limit');
		// ⭐⭐ L17b2, Stage 3b (the lead's §33, item 4; brief-3b item 7) — STRENGTHENED (a test gap the mutant found: `limitStopped` blind to the re-run's
		// check SURVIVED this test) — AND THE LANE STOPS THERE: no later unit's press is checked. A lane that went on still ended `paid-limit`, at the next
		// unit's own check (prior + 14 + 4 + 210 = limit + 8), so the run's end alone did not tell the two apart — E12-M64's class, the pin Stage 3 gave the
		// stage's test below. The limb is package L16's.
		expect(
			[record.units[3]!.limitCheck, record.units[4]!.limitCheck],
			'the lane went on to check a later press after the limit refused the re-run'
		).toEqual([null, null]);
	});

	it('⭑ CONTROL — a Record Assurance refused whose row offers no such act is left as found, its record as before', async () => {
		// ⭐ L17b2 — ~~`const record = await laneOf({ … }).run();`~~ the lane kept, so its presses can be read.
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: { root: GREEN, design: { ra: answered('failure'), raAfter: REJECTED, rejected: { offered: false } } }
		});
		const record = await l.run();

		const design = record.units[2]!.signOff!;
		expect([design.refused?.act, 'rejectedRerun' in design, 'afterRerun' in design, 'rejectedRerunLimitCheck' in design]).toEqual([
			'Record Assurance',
			false,
			false,
			false
		]);
		// ⭐ L17b2 (D82) — and, its row offering no stage and no way back either, nothing of the loop is pressed or recorded: its record as before.
		expect(
			['stage' in design, 'stageLimitCheck' in design, 'historianAgain' in design, 'sendBack' in design, 'sponsorDecides' in design, loopPresses(l)],
			'a unit whose row offers nothing of the loop had some of it pressed or recorded'
		).toEqual([false, false, false, false, false, []]);
	});

	it('⛔ RED FIRST — the act on the page: offered by the row’s own test id; the rule’s rationale typed into its own field, its own button pressed, waited for one phase’s allowance', async () => {
		const offering = recoveryRow(['rerun-rejected-work']);
		expect(await rejectedRerunOffered(offering.row), 'the row’s offer was not read by its own test id').toBe(true);
		expect(await rejectedRerunOffered(recoveryRow(['rerun-work']).row), 'another offer read as this act').toBe(false);
		const pressed = recoveryRow(['rerun-rejected-work']);

		expect((await rerunRejectedWork(pressed.page, pressed.row, decode)).envelopeType).toBe('success');

		expect([pressed.log, pressed.asked]).toEqual([
			[`fill rerun-rejected-work-rationale: ${REJECTED_RERUN_RATIONALE} (${PHASE7_UI_MS})`, `click rerun-rejected-work (${PHASE7_UI_MS})`],
			[{ action: 'rerunRejectedWork', timeout: PHASE7_UNIT_ALLOWANCE_MS }]
		]);
		// ⭐ L17b2 (D82; the lead’s §16) — ~~'… as REG-D-163 (2) amends it: … has its work re-run once, with their findings.'~~: no count bounds the way back
		// now (`REG-D-166` (8)), and the rationale the lane types into the person’s Decision says the rule as it stands — after the round’s stage, each time
		// the round’s records offer it. (The run plan’s other *"re-run once"*, `REG-D-105` (4)’s for a stopped unit’s review, is not D82’s and stands.)
		expect(REJECTED_RERUN_RATIONALE, 'the rationale does not name the rule and the ruling').toBe(
			'The run plan’s rule, REG-D-105 (4), as REG-D-163 (2) and D82 amend it: a unit its declared reviews reject at its sign-off has its work re-run with their findings, after the round’s assurance stage, each time the round’s records offer it.'
		);
		expect(REJECTED_RERUN_ACT).toBe('Re-run the work with the reviews’ findings');
	});
});

// ── ⭐⭐ L17b2 — design D82 with D73, D87 and D72 (`REG-D-166` (5), (6), (8); `REG-D-148`; the lead's rulings 6 (C), 14, 15 and 20 on Stage 0, and §16):
// THE LOOP AFTER A DECLARED REJECTION, AS THE LANE PRESSES IT ────────────────────────────────────────────────────────────────────────────────────
//
// ⭑ After a Record Assurance answered with a refusal and no declared re-run offered: the round's assurance stage, its two reviewer calls counted first;
// then the page read afresh — the sponsor deciding ends the run ~~`withheld`~~ ⭐ `paused-for-person` (L17c-3, design D79), the case named in the
// page's words, nothing more pressed; the Historian asked again where offered, its one call counted first, and the page read again; D71's re-run where
// it alone is offered; the send-back to the one candidate offered; and, the way back the person's choice, the candidate whose TYPE is the workhorse's,
// read from the store — none or several: nothing pressed, the run ends ~~`withheld`~~ ⭐ `paused-for-person` (L17c-3, D79), why named. No count
// bounds the rounds; the spend limit is the one hard stop. ⭐ (L17c-2b, design D106) A press of the
// stage or of the re-ask whose Historian ask the round's rule cannot count once is answered as refused, and ends the round as any refused loop press
// does (the test of a refused loop press, below). A run with no rejection presses what it presses today.
/** ⭐ L17b2 — what a page says where the Historian recommends the sponsor's decision, and where it did not conclude twice (the page's words are Stage 2's; the lane carries them). */
const SAID_STUCK = 'The Historian asks for the sponsor’s decision: the same failure comes back, round on round. No way back is offered: the sponsor decides.';
const SAID_TWICE = 'The Historian did not reach a judgment, asked twice. No way back is offered: the sponsor decides.';
/** ⭐ L17b2 — every act the lane presses, as its hands log them: the presses' order, whatever the reads between them. */
const allPresses = (l: ReturnType<typeof laneOf>): string[] =>
	l.only('beginExecute', 'recordAssurance', 'markSatisfied', 'rerunDeclared', 'recover', 'runAssuranceStage', 'rerunHistorian', 'sendWorkBack', 'rerunRejectedWork');
/** ⭐ L17b2 — a unit's title, by its slug, as the run record names it. */
const titleOf = (slug: string): string => PHASE7_ARCHIVE_UNITS.find((u) => u.slug === slug)!.title;

const CONTINUED_EVENT_PREFIX: FixtureRoundRows = {
	events: [
		{
			eventId: 'evt_und_1_created',
			eventType: 'UndertakingCreated',
			aggregateType: 'UNDERTAKING',
			aggregateId: 'und_1',
			payload: { undertakingId: 'und_1', pwaId: CONTINUED_IDENTITIES.pwaId, pwaVersion: 1 }
		}
	],
	assessments: [],
	evidence: []
};

/** Recorded fixture rows consumed by the same readers as the Undertaking page. */
function rejectionRows(slug: string): FixtureRoundRows {
	const unitId = 'pwu_' + slug;
	const assessmentId = 'asmt_' + slug + '_declared';
	const subjectObjectIds = [unitId];
	return {
		events: [
			{
				eventId: 'evt_' + assessmentId + '_complete',
				eventType: 'AssuranceAssessmentCompleted',
				aggregateType: 'ASSURANCE_ASSESSMENT',
				aggregateId: assessmentId,
				payload: { validatorId: 'fixture.declared', subjectObjectIds, recommendedControlActions: [] }
			}
		],
		assessments: [
			{
				id: assessmentId,
				state: {
					objectType: 'ASSURANCE_ASSESSMENT',
					assessmentState: 'REJECTED',
					assurancePolicyId: 'pol_' + slug + '_declared',
					subjectObjectIds
				}
			}
		],
		evidence: []
	};
}

function stageRows(slug: string, named: string | null, historianState = 'SATISFIED'): FixtureRoundRows {
	const unitId = 'pwu_' + slug;
	const roundId = 'asmt_' + slug + '_declared';
	const historianId = 'asmt_' + slug + '_history';
	const evidence = [STAGE_PART.CHAPTER, STAGE_PART.DIAGNOSIS, STAGE_PART.HISTORIAN].map((part) => ({
		id: 'evd_' + slug + '_' + part,
		state: {
			evidenceType: 'SOURCE',
			status: 'PROPOSED',
			producedBy: 'fixture.stage',
			scope: { kind: 'UNDERTAKING', id: 'und_1' },
			capturedAt: '2026-10-10T00:30:00.000Z',
			contentReference: {
				artifactId: 'art_' + slug + '_' + part,
				storageKey: 'synthetic/' + slug + '/' + part,
				contentHash: 'b'.repeat(64),
				stage: {
					part,
					round: roundId,
					undertakingId: 'und_1',
					unitId,
					status: 'recorded',
					...(part === STAGE_PART.DIAGNOSIS && named !== null ? { named } : {}),
					...(part === STAGE_PART.HISTORIAN ? { assessment: historianId } : {})
				}
			},
			limitations: []
		}
	}));
	return {
		events: [
			{
				eventId: 'evt_' + historianId + '_complete',
				eventType: 'AssuranceAssessmentCompleted',
				aggregateType: 'ASSURANCE_ASSESSMENT',
				aggregateId: historianId,
				payload: { validatorId: HISTORIAN_VALIDATOR_ID, subjectObjectIds: [unitId], recommendedControlActions: [] }
			},
			...evidence.map(({ id, state }) => ({
				eventId: 'evt_' + id,
				eventType: 'EvidenceProposed',
				aggregateType: 'EVIDENCE',
				aggregateId: id,
				payload: state
			}))
		],
		assessments: [
			{
				id: historianId,
				state: {
					objectType: 'ASSURANCE_ASSESSMENT',
					assessmentState: historianState,
					assurancePolicyId: 'pol_historical_consistency',
					subjectObjectIds: [unitId]
				}
			}
		],
		evidence
	};
}

function observedWayBack(
	slug: string,
	declared: FixtureRoundRows,
	staged: FixtureRoundRows,
	candidates: readonly { id: string; title: string }[],
	rerunInPlaceOffered: boolean
) {
	const rows = { events: [...declared.events, ...staged.events], evidence: staged.evidence };
	const roundId = 'asmt_' + slug + '_declared';
	const records = stageRecordsOf(rows);
	const diagnosis = records.find((record) => record.part === STAGE_PART.DIAGNOSIS);
	const reading = {
		stageRunning: false,
		stageRan: records.some((record) => record.part === STAGE_PART.CHAPTER),
		stepBackNotRecorded: false,
		historianAsks: historianAsksOfRows(rows, roundId, (id) => staged.assessments.find((row) => row.id === id)?.state),
		diagnosis: diagnosis === undefined ? undefined : { status: diagnosis.status, named: diagnosis.named ?? null },
		rejectedUnitId: 'pwu_' + slug,
		candidates,
		rerunInPlaceOffered
	};
	return { reading, choice: wayBackChoice(reading) };
}

describe('⭐ L17c-4b row 18 — dispatch from the recorded composition', () => {
	const BASELINED = unitState('BASELINED', 'SUCCEEDED', 'SATISFIED', 'SUCCEEDED');

	it('⛔ RED FIRST — records an inherited execution wait and leaves its offered recovery alone while a proposed dependent waits for it', async () => {
		const offeredRecovery = await recoveryOffers(recoveryRow(['rerun-work', 'abandon-rationale']).row);
		expect(offeredRecovery).toEqual({ rerunReview: false, rerunWork: true, abandon: true });
		const lane = continuationLane([], {
			paidPrior: 0,
			script: {
				initialStates: { requirements: BASELINED, design: WAITING },
				dependencies: { 'end-to-end': ['pwu_design'] },
				refusedReviews: { design: 1 },
				presses: { implementation: ALL_COMPLETE.implementation! },
				signOffs: { implementation: GREEN },
				recoveries: {
					design: {
						offers: offeredRecovery,
						acts: {
							rerunWork: { outcome: answered('success'), after: COMPLETED },
							abandonPwu: { outcome: answered('success'), after: ABANDONED }
						}
					}
				}
			}
		});
		const record = await lane.run();

		expect(allPresses(lane).filter((press) => !press.startsWith('recoveryOffers ')), 'an inherited item or its dependency-blocked row was pressed').toEqual([
			'beginExecute implementation',
			'recordAssurance implementation',
			'markSatisfied implementation'
		]);
		const plan = lane.archives.at(-1)?.dump.snapshot.executionPlans.find((row) => row.state.workUnitId === 'pwu_design');
		expect(plan?.state).toMatchObject({ status: 'ACTIVE', steps: [{ stepState: 'WAITING' }] });
		expect.soft(lane.only('recoveryOffers '), 'the waiting plan’s actual recovery offer was not read').toEqual(['recoveryOffers design']);
		expect.soft(record.units.find((row) => row.unitId === 'pwu_requirements')).toMatchObject({
			beginExecute: null,
			signOff: null,
			notStarted: null
		});
		expect(record.units.find((row) => row.unitId === 'pwu_end-to-end')?.notStarted).toBe(
			'not started: it waits for "Design" (EXECUTING) to be accepted'
		);
		expect(record.end?.reason).toBe('withheld');
		expect.soft(record.end?.detail).toMatch(/Design — [^;]*(WAITING|waiting)/);
		expect.soft(record.end?.detail).not.toContain(titleOf('requirements') + ' —');
	});

	it('⛔ RED FIRST — records the latest inherited wait reason for the current plan and step without taking recovery', async () => {
		const offers = await recoveryOffers(recoveryRow(['rerun-work', 'abandon-rationale']).row);
		const reason = 'Waiting for the confirmed design inputs';
		const planId = 'pln_pwu_design';
		const stepId = 'step_pwu_design_1';
		const lane = continuationLane([], {
			paidPrior: 0,
			script: {
				initialStates: { requirements: SATISFIED, design: WAITING, implementation: WAITING, 'end-to-end': SATISFIED },
				refusedReviews: { design: 1, implementation: 1 },
				presses: {},
				recoveries: { design: { offers } },
				inheritedRoundRows: {
					...CONTINUED_EVENT_PREFIX,
					events: [
						...CONTINUED_EVENT_PREFIX.events,
						{
							eventId: 'evt_design_waiting_for_draft',
							eventType: 'ExecutionStepWaiting',
							aggregateType: 'EXECUTION_PLAN',
							aggregateId: planId,
							payload: { stepId, waitReason: 'Waiting for the draft design inputs', stepState: 'WAITING' }
						},
						{
							eventId: 'evt_design_draft_received',
							eventType: 'ExecutionStepWaitResolved',
							aggregateType: 'EXECUTION_PLAN',
							aggregateId: planId,
							payload: { stepId, resolution: 'Draft design inputs received', stepState: 'RUNNING' }
						},
						{
							eventId: 'evt_design_waiting_for_confirmation',
							eventType: 'ExecutionStepWaiting',
							aggregateType: 'EXECUTION_PLAN',
							aggregateId: planId,
							payload: { stepId, waitReason: reason, stepState: 'WAITING' }
						},
						{
							eventId: 'evt_implementation_waiting_for_sandbox',
							eventType: 'ExecutionStepWaiting',
							aggregateType: 'EXECUTION_PLAN',
							aggregateId: 'pln_pwu_implementation',
							payload: { stepId: 'step_pwu_implementation_1', waitReason: 'Waiting for the test environment', stepState: 'WAITING' }
						}
					]
				}
			}
		});
		const record = await lane.run();

		expect(lane.only('recoveryOffers ')).toEqual(['recoveryOffers design', 'recoveryOffers implementation']);
		expect(allPresses(lane).filter((press) => !press.startsWith('recoveryOffers '))).toEqual([]);
		expect(record.end?.reason).toBe('withheld');
		expect(readFileSync(lane.capture, 'utf8')).toBe(lane.boundary);
		expect(record.units.find((unit) => unit.unitId === 'pwu_design')?.inheritedWait).toEqual({
			reason,
			offers: { rerunReview: false, rerunWork: true, abandon: true }
		});
	});

	it('⛔ RED FIRST — completes a continuation whose producers were already accepted without pressing them again', async () => {
		const lane = continuationLane([], {
			paidPrior: 0,
			script: {
				initialStates: {
					requirements: SATISFIED,
					design: BASELINED
				},
				dependencies: { 'end-to-end': ['pwu_design'] },
				presses: ALL_COMPLETE,
				signOffs: { root: GREEN, implementation: GREEN, 'end-to-end': GREEN }
			}
		});
		const record = await lane.run();

		expect(lane.only('beginExecute ')).toEqual(['beginExecute implementation', 'beginExecute end-to-end', 'beginExecute root']);
		expect.soft(record.end?.reason, 'inherited acceptance was treated as a current missing press').toBe('complete');
		for (const slug of ['requirements', 'design']) {
			expect(record.units.find((unit) => unit.unitId === 'pwu_' + slug)).toMatchObject({ beginExecute: null, signOff: null, notStarted: null });
		}
	});

	it('⛔ RED FIRST — an inherited rejected sign-off takes its offered round before a competing Start', async () => {
		const rejected = rejectionRows('design');
		const stage = stageRows('design', 'pwu_design');
		expect(await stageOffered(recoveryRow(['run-assurance-stage']).row)).toBe(true);
		const { choice } = observedWayBack('design', rejected, stage, [], true);
		expect(choice.kind).toBe('RERUN_IN_PLACE');

		const lane = continuationLane([], {
			paidPrior: 0,
			script: {
				initialStates: { requirements: SATISFIED, design: REJECTED, 'end-to-end': BASELINED },
				inheritedRoundRows: rejected,
				presses: ALL_COMPLETE,
				signOffs: {
					root: GREEN,
					implementation: GREEN,
					design: {
						ra: null,
						loop: {
							stage: { ...STAGED, recorded: stage },
							offers: [{ rerun: true, ...(isNoActionCase(choice) ? { wayBackKind: choice.kind } : {}) }]
						},
						rejected: { offered: true, outcome: answered('success'), after: COMPLETED, again: GREEN }
					}
				}
			}
		});
		const record = await lane.run();

		expect(allPresses(lane).slice(0, 5), 'the existing round did not act before the offered independent phase').toEqual([
			'runAssuranceStage design',
			'rerunRejectedWork design',
			'recordAssurance design',
			'markSatisfied design',
			'beginExecute implementation'
		]);
		expect(allPresses(lane).filter((press) => press.endsWith(' design'))).toEqual([
			'runAssuranceStage design',
			'rerunRejectedWork design',
			'recordAssurance design',
			'markSatisfied design'
		]);
		const design = record.units.find((unit) => unit.unitId === 'pwu_design')!;
		expect(lane.action(design.archive + '-beginExecute')).toBe(false);
		expect(lane.action(design.archive + '-recordAssurance')).toBe(false);
		expect(lane.action(design.archive + '-recordAssuranceAfterRerun')).toBe(true);
		const stageAction = JSON.parse(readFileSync(join(lane.lane.actions, design.archive + '-runAssuranceStage.json'), 'utf8')) as unknown;
		expect(stageAction).toMatchObject({ unit: { unitId: 'pwu_design' }, action: 'runAssuranceStage' });
		const rerunAction = JSON.parse(
			readFileSync(join(lane.lane.actions, design.archive + '-rerunRejectedWork.json'), 'utf8')
		) as unknown;
		expect(rerunAction).toMatchObject({ unit: { unitId: 'pwu_design' }, action: 'rerunRejectedWork' });
		expect(readFileSync(lane.capture, 'utf8')).toBe(lane.boundary);
	});

	it('ends a continued lane at its inherited rejected round\'s denied stage before checking a competing Start', async () => {
		const inheritedCalls = 2;
		const prior = PHASE7_PAID_LIMIT - PHASE7_NEGATIVE_CONTROL_RESERVE - inheritedCalls - 1;
		const lane = continuationLane([], {
			paidPrior: prior,
			script: {
				initialStates: { requirements: SATISFIED, design: REJECTED, 'end-to-end': BASELINED },
				inheritedRoundRows: rejectionRows('design'),
				presses: ALL_COMPLETE,
				signOffs: { design: { ra: null, loop: { stage: STAGED, offers: [] } } }
			}
		});

		const record = await lane.run();

		const design = record.units.find(({ unitId }) => unitId === 'pwu_design')!;
		const implementation = record.units.find(({ unitId }) => unitId === 'pwu_implementation')!;
		expect(lane.only('offersStage ')).toEqual(['offersStage design']);
		expect(design.signOff?.stageLimitCheck).toEqual({
			prior,
			recorded: inheritedCalls,
			reserve: PHASE7_NEGATIVE_CONTROL_RESERVE,
			ahead: 2,
			counted: COUNTED_AHEAD.assuranceStage,
			total: PHASE7_PAID_LIMIT + 1,
			limit: PHASE7_PAID_LIMIT,
			allowed: false
		});
		expect(design.signOff?.stage).toBeUndefined();
		expect(lane.action(design.archive + '-runAssuranceStage')).toBe(false);
		expect(allPresses(lane)).toEqual([]);
		expect(implementation.notStarted).toBe('not started: offered, and the run ended before it was pressed');
		expect(implementation.limitCheck, 'the lane checked a competing Start after the inherited stage was refused').toBeNull();
		expect(record.end?.reason).toBe('paid-limit');
		expect(lane.written().end?.reason).toBe('paid-limit');
		expect(lane.archives.map(({ name }) => name)).toEqual([FINAL_ARCHIVE]);
		expect(readFileSync(lane.capture, 'utf8')).toBe(lane.boundary);
	});

	it('⛔ RED FIRST — a recorded stage resumes at the offered Historian re-ask and takes the resulting sponsor pause', async () => {
		const rejected = rejectionRows('design');
		const stage = stageRows('design', null, 'INCONCLUSIVE');
		const first = observedWayBack('design', rejected, stage, [], true);
		expect(first.choice.kind).toBe('ASK_HISTORIAN_AGAIN');
		expect(await historianAgainOffered(recoveryRow(['ask-historian-again']).row)).toBe(true);
		const secondId = 'asmt_design_history_again';
		const secondRecord = stage.evidence.find((row) => row.id === 'evd_design_' + STAGE_PART.HISTORIAN)!;
		const reference = secondRecord.state.contentReference as { stage: Record<string, unknown> };
		const secondEvidence = {
			id: 'evd_design_history_again',
			state: {
				...secondRecord.state,
				contentReference: {
					...reference,
					artifactId: 'art_design_history_again',
					storageKey: 'synthetic/design/historical-assessment-again',
					stage: { ...reference.stage, assessment: secondId }
				}
			}
		};
		const second: FixtureRoundRows = {
			assessments: stage.assessments.map((row) => ({ ...row, id: secondId })),
			evidence: [secondEvidence],
			events: [
				{ ...stage.events[0]!, eventId: 'evt_' + secondId + '_complete', aggregateId: secondId },
				{ ...stage.events.at(-1)!, eventId: 'evt_design_history_again', aggregateId: secondEvidence.id, payload: secondEvidence.state }
			]
		};
		const after = observedWayBack(
			'design',
			rejected,
			{
				events: [...stage.events, ...second.events],
				assessments: [...stage.assessments, ...second.assessments],
				evidence: [...stage.evidence, ...second.evidence]
			},
			[],
			true
		);
		if (after.choice.kind !== 'SPONSOR_DECIDES')
			throw new Error('the two recorded fixture asks did not reach the sponsor’s case');
		const said = sponsorDecidesStatement({ reading: after.reading, choice: after.choice });
		const lane = continuationLane([], {
			paidPrior: 0,
			script: {
				initialStates: { requirements: SATISFIED, design: REJECTED, implementation: SATISFIED, 'end-to-end': BASELINED },
				previouslyStaged: ['design'],
				inheritedRoundRows: {
					...stage,
					events: [...rejected.events, ...stage.events],
					assessments: [...rejected.assessments, ...stage.assessments]
				},
				presses: ALL_COMPLETE,
				signOffs: {
					design: {
						ra: null,
						loop: {
							stage: { ...STAGED, recorded: stage },
							offers: [{ historianAgain: { outcome: answered('success'), calls: 1, recorded: second } }, { sponsorDecides: said }]
						}
					}
				}
			}
		});
		const record = await lane.run();

		expect(allPresses(lane), 'the lane did not start at the recorded round’s actual re-ask').toEqual(['rerunHistorian design']);
		expect(record.end).toMatchObject({ reason: 'paused-for-person', detail: titleOf('design') + ': ' + said });
		expect(lane.archives.at(-1)?.name).toBe(FINAL_ARCHIVE);
		expect(readFileSync(lane.capture, 'utf8')).toBe(lane.boundary);
	});

	it('⭐ CONTROL — a dry continuation keeps the recorded rejection and the boundary without pressing a stage or a Start', async () => {
		const lane = continuationLane([], {
			script: {
				initialStates: { requirements: SATISFIED, design: REJECTED, 'end-to-end': BASELINED },
				inheritedRoundRows: rejectionRows('design'),
				presses: ALL_COMPLETE,
				signOffs: { design: { ra: null, loop: { stage: STAGED, offers: [{ rerun: true }] } } }
			}
		});
		const record = await lane.run();

		expect(allPresses(lane)).toEqual([]);
		expect(record.units.find((unit) => unit.unitId === 'pwu_implementation')?.notStarted).toBe(DRY_PRESS_NOT_REACHED);
		expect(record.dryRun?.modelExchanges).toBe(0);
		expect(record.end?.reason).toBe('dry-run-stop');
		expect(laneVerdict(record)).toEqual([]);

		const current = record.units.find(({ unitId }) => unitId === 'pwu_implementation')!;
		const missingObservation = { ...current, notStarted: null };
		expect(laneVerdict({ ...record, units: [...record.units.filter((u) => u !== current), missingObservation] })).toEqual([
			`the continued dry run recorded no start observation for ${current.title} (${current.unitId})`
		]);
		const retired = { ...missingObservation, unitId: 'pwu_implementation_retired', supersededBy: current.unitId! };
		expect(laneVerdict({ ...record, units: [...record.units, retired] })).toEqual([]);
		expect(lane.archives.at(-1)?.name).toBe(FINAL_ARCHIVE);
		expect(readFileSync(lane.capture, 'utf8')).toBe(lane.boundary);
	});

	it('⛔ RED FIRST — a recomposed inherited composite and its accepted child complete with no new unit presses', async () => {
		const recomposed = {
			eventId: 'evt_und_1_root_recomposed',
			eventType: 'PwuRecomposed',
			aggregateType: 'PROFESSIONAL_WORK_UNIT',
			aggregateId: 'pwu_root',
			payload: { recompositionContractId: 'rcp_fixture_root', workLifecycleState: 'RECOMPOSED' }
		};
		const lane = continuationLane([], {
			paidPrior: 0,
			script: {
				currentSlugs: ['root', 'implementation'],
				initialStates: {
					root: unitState('RECOMPOSED', 'SUCCEEDED', 'SATISFIED', 'SUCCEEDED'),
					implementation: SATISFIED
				},
				inheritedRoundRows: {
					...CONTINUED_EVENT_PREFIX,
					events: [...CONTINUED_EVENT_PREFIX.events, recomposed]
				},
				presses: {}
			}
		});
		const record = await lane.run();

		const final = lane.archives.at(-1);
		expect(final?.name).toBe(FINAL_ARCHIVE);
		expect(final?.dump.snapshot.events).toContainEqual(recomposed);
		expect(final?.dump.snapshot.pwus).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					id: 'pwu_root',
					state: expect.objectContaining({ workLifecycleState: 'RECOMPOSED', dependencyIds: ['pwu_implementation'] })
				}),
				expect.objectContaining({
					id: 'pwu_implementation',
					state: expect.objectContaining({ workLifecycleState: 'SATISFIED', parentWorkUnitId: 'pwu_root' })
				})
			])
		);
		expect(allPresses(lane)).toEqual([]);
		expect(readFileSync(lane.capture, 'utf8')).toBe(lane.boundary);
		expect.soft(record.end?.reason, 'the accepted parent and child were counted as owed current work').toBe('complete');
		expect.soft(withheldUnitsOf(record)).toEqual([]);
		expect.soft(withheldOf(lane.written())).toBeNull();
		for (const unit of record.units) {
			expect(unit).toMatchObject({ beginExecute: null, signOff: null, notStarted: null });
		}
	});

	it('⛔ RED FIRST — shows only the withheld successor after a replacement, even when the retired rows share the new titles', async () => {
		const rootId = 'pwu_root';
		const childId = 'pwu_implementation';
		const nextRootId = 'pwu_root_next';
		const nextChildId = 'pwu_implementation_next';
		const child = { id: childId, title: titleOf('implementation') };
		const declared = rejectionRows('root');
		const stage = stageRows('root', childId);
		const { choice } = observedWayBack('root', declared, stage, [child], false);
		expect(choice).toMatchObject({ kind: 'SEND_BACK', candidate: child });
		const options = sendBackCandidatesOf(choice).map(({ id, title }) => ({ value: id, label: title }));
		const page = recoveryRow(['send-work-back-target', 'send-work-back'], { options: { 'send-work-back-target': options } });
		const offered = await sendBackOffered(page.row);
		expect(offered).toEqual([child]);

		const sent = { ...answered('success'), decoded: { advanced: 'work-sent-back' } };
		const lane = continuationLane([], {
			paidPrior: 0,
			script: {
				currentSlugs: ['root', 'implementation'],
				initialStates: { implementation: SATISFIED },
				inheritedRoundRows: CONTINUED_EVENT_PREFIX,
				presses: {
					root: ALL_COMPLETE.root!,
					implementation_next: ALL_COMPLETE.implementation!,
					root_next: { outcome: answered('failure'), after: WAITING }
				},
				signOffs: {
					root: {
						ra: answered('failure'),
						raAfter: REJECTED,
						recorded: declared,
						loop: {
							stage: { ...STAGED, recorded: stage },
							offers: [{ sendBack: offered, ...(isNoActionCase(choice) ? { wayBackKind: choice.kind } : {}) }],
							// The HTTP answer has no IDs. A later fixture snapshot contains the projected links.
							sendBack: { outcome: sent, observedReplacements: { [rootId]: nextRootId, [childId]: nextChildId } }
						}
					},
					implementation_next: GREEN
				}
			}
		});
		const record = await lane.run();

		expect(loopPresses(lane)).toEqual(['runAssuranceStage root', 'sendWorkBack root pwu_implementation']);
		expect(lane.only('beginExecute ')).toEqual(['beginExecute root', 'beginExecute implementation_next', 'beginExecute root_next']);
		const oldRoot = record.units.find((row) => row.unitId === rootId)!;
		const oldChild = record.units.find((row) => row.unitId === childId)!;
		const nextRoot = record.units.find((row) => row.unitId === nextRootId)!;
		const nextChild = record.units.find((row) => row.unitId === nextChildId)!;
		expect([oldRoot.supersededBy, oldChild.supersededBy]).toEqual([nextRootId, nextChildId]);
		expect([oldRoot.title, oldChild.title]).toEqual([nextRoot.title, nextChild.title]);
		expect(record.order?.dependencies[nextRoot.slug]).toEqual([nextChild.slug]);
		expect(nextChild.signOff?.markSatisfied?.after).toEqual(SATISFIED);
		const nextRootPress = JSON.parse(
			readFileSync(join(lane.lane.actions, nextRoot.archive + '-beginExecute.json'), 'utf8')
		) as unknown;
		expect(nextRootPress).toMatchObject({ unit: { unitId: nextRootId }, action: 'beginExecute' });

		const reason = 'pressed, and its sign-off never attempted: it stopped, and the lane presses no sign-off of a unit that stopped';
		expect(record.end).toMatchObject({ reason: 'withheld', detail: nextRoot.title + ' — ' + reason });
		expect(withheldUnitsOf(record)).toEqual([nextRoot.title + ' — ' + reason]);
		expect(withheldOf(lane.written()), 'the report did not use the same current composition as the lane').toEqual([
			{ slug: nextRoot.slug, title: nextRoot.title, reason }
		]);
		expect(readFileSync(lane.capture, 'utf8')).toBe(lane.boundary);
	});

	it('excludes an unaccepted superseded row while reporting its identically titled withheld successor', () => {
		const implementation = PHASE7_ARCHIVE_UNITS.find((unit) => unit.slug === 'implementation')!;
		const [former, next] = unpressed([implementation, { ...implementation, slug: 'implementation-2' }]);
		const historic = { ...former!, unitId: 'pwu_implementation', recordedState: WAITING };
		const successor = { ...next!, unitId: 'pwu_implementation_next', notStarted: 'not started: the row offered no Start' };
		const run = {
			end: { at: '2026-12-14T00:00:00.000Z', reason: 'withheld', detail: successor.notStarted },
			units: [historic, successor]
		} satisfies Pick<RunRecord, 'end' | 'units'>;
		const current = { slug: successor.slug, title: successor.title, reason: successor.notStarted };

		expect(withheldOf(run), 'without the supersession link both same-title rows are withheld').toEqual([
			{ slug: historic.slug, title: historic.title, reason: 'not started: never pressed' },
			current
		]);
		expect(
			withheldOf({ ...run, units: [{ ...historic, supersededBy: successor.unitId }, successor] }),
			'with the supersession link only the current successor is withheld'
		).toEqual([current]);
	});
});

describe('⭐ L17c-4b row 21 — joined current effects at the inherited boundary', () => {
	it.each([
		{ case: 'complete current D72', option: 'REPLACE_REACHED_WORK', incomplete: false, split: false, consumed: true },
		{ case: 'partial current D72', option: 'REPLACE_REACHED_WORK', incomplete: true, split: false, consumed: false },
		{ case: 'complete current D71 after producer failure', option: 'RERUN_REJECTED_WORK', incomplete: false, split: false, consumed: true },
		{ case: 'D71 reset after an inherited approval', option: 'RERUN_REJECTED_WORK', incomplete: false, split: true, consumed: false }
	] as const)('$case', async ({ option, incomplete, split, consumed }) => {
		const old = 'pwu_history_source';
		const rejecting = 'pwu_history_verification';
		const successor = 'pwu_history_source_next';
		const rejectingNext = 'pwu_history_verification_next';
		const approval = 'dec_history_way_back';
		const verdict = 'asmt_history_rejected';
		const plan = 'plan_history_rejected';
		const replacement = option === 'REPLACE_REACHED_WORK';
		const event = (eventType: string, aggregateType: string, aggregateId: string, payload: Record<string, unknown>) => ({
			eventId: 'evt_' + eventType + '_' + aggregateId,
			eventType,
			aggregateType,
			aggregateId,
			payload
		});
		const proposed = (id: string) => event('PwuProposed', 'PROFESSIONAL_WORK_UNIT', id, { pwuId: id });
		const row = (id: string, title: string, workLifecycleState: string, dependencyIds: string[] = []) => ({
			id,
			state: { undertakingId: CONTINUED_IDENTITIES.undertakingId, title, workLifecycleState, dependencyIds }
		});
		const superseded = (id: string, by: string) => event('PwuSuperseded', 'PROFESSIONAL_WORK_UNIT', id, {
			workLifecycleState: 'SUPERSEDED', supersedingWorkUnitId: by, supersessionDecisionId: approval
		});
		const decision = event('DecisionEffective', 'DECISION', approval, {
			decisionId: approval,
			decisionType: 'REPLAN',
			selectedOption: option,
			subjectObjectIds: [rejecting, verdict, ...(replacement ? [old] : [plan])],
			rationale: 'The prior operator recorded this reason.'
		});
		const effects = replacement
			? [proposed(successor), proposed(rejectingNext), superseded(old, successor), ...(incomplete ? [] : [superseded(rejecting, rejectingNext)])]
			: [
					event('PwuStateChanged', 'PROFESSIONAL_WORK_UNIT', rejecting, {
						previousState: 'UNDER_ASSURANCE',
						newState: 'PLANNED',
						executionState: 'PLANNED',
						assuranceState: 'UNASSESSED',
						supportingObjectIds: [approval, verdict]
					}),
					event('ExecutionStepFailed', 'EXECUTION_PLAN', 'plan_history_retry', { stepState: 'FAILED' })
				];
		const target = { id: 'pwu_requirements', title: titleOf('requirements') };
		const rejection = rejectionRows('design');
		const stage = stageRows('design', null);
		const { choice } = observedWayBack('design', rejection, stage, [target], true);
		if (choice.kind !== 'PERSON_CHOOSES') throw new Error('the next recorded round does not offer a person choice');
		const form = recoveryRow(['rerun-rejected-work', 'send-work-back-target', 'send-work-back'], {
			options: { 'send-work-back-target': sendBackCandidatesOf(choice).map(({ id, title }) => ({ value: id, label: title })) },
			responseTimeout: true
		});
		const sendBack = await sendBackOffered(form.row);
		const rerun = await rejectedRerunOffered(form.row);
		const lane = continuationLane([], {
			paidPrior: 0,
			currentEvents: [...(split ? [] : [decision]), ...effects],
			additionalPwus: [
				row(old, 'Historical Source', replacement ? 'SUPERSEDED' : 'SATISFIED'),
				row(rejecting, 'Historical Verification', replacement && !incomplete ? 'SUPERSEDED' : 'EXECUTING', [old]),
				...(replacement
					? [row(successor, 'Historical Source', 'PROPOSED'), row(rejectingNext, 'Historical Verification', 'PROPOSED', [successor])]
					: [])
			],
			script: {
				initialStates: { requirements: SATISFIED, design: REJECTED, implementation: SATISFIED, 'end-to-end': SATISFIED },
				dependencies: { design: [target.id] },
				previouslyStaged: ['design'],
				typeNames: { requirements: PHASE7_WORKHORSE_TYPE },
				inheritedRoundRows: {
					events: [
						...CONTINUED_EVENT_PREFIX.events,
						proposed(old),
						proposed(rejecting),
						event('ExecutionPlanProposed', 'EXECUTION_PLAN', plan, { workUnitId: rejecting }),
						event('AssuranceAssessmentCompleted', 'ASSURANCE_ASSESSMENT', verdict, {
							assessmentId: verdict, subjectObjectIds: [rejecting], disposition: 'REJECTED'
						}),
						...rejection.events,
						...stage.events,
						...(split ? [decision] : [])
					],
					assessments: [...rejection.assessments, ...stage.assessments],
					evidence: [...rejection.evidence, ...stage.evidence]
				},
				presses: {},
				signOffs: {
					design: {
						ra: null,
						rejected: { offered: rerun },
						loop: { offers: [{ wayBackKind: choice.kind, rerun, sendBack }], sendBack: { form, outcome: OUTLASTED } }
					}
				}
			}
		});

		const record = await lane.run();
		expect(loopPresses(lane)).toEqual(consumed ? ['sendWorkBack design pwu_requirements'] : []);
		expect(form.asked).toEqual(consumed ? [{ action: 'sendWorkBack', timeout: PHASE7_SIGN_OFF_MS }] : []);
		expect(form.log.filter((entry) => /^(select|fill|click)/.test(entry))).toEqual(consumed ? [
			`select send-work-back-target: ${target.id} (${PHASE7_UI_MS})`,
			`fill send-work-back-rationale: ${SEND_BACK_RATIONALE} (${PHASE7_UI_MS})`,
			`click send-work-back (${PHASE7_UI_MS})`
		] : []);
		expect(record.end?.reason).toBe(consumed ? 'allowance-exceeded' : 'paused-for-person');
		expect(lane.only('beginExecute ')).toEqual([]);
		expect(lane.archives.at(-1)?.name).toBe(FINAL_ARCHIVE);
		expect(readFileSync(lane.capture, 'utf8')).toBe(lane.boundary);
		expect(lane.archives.at(-1)?.dump.snapshot.events.find((e) => e.eventId === decision.eventId)).toEqual(decision);
	});
});

const RESUME_TYPES = {
	root: 'HUMAN',
	requirements: 'MODEL',
	design: 'MODEL',
	implementation: 'MODEL',
	'end-to-end': 'MODEL'
};

describe('⭐ L17c-4b row 21 — the first continued way back follows authority, not the count of offers', () => {
	type CaptureForm = (form: ReturnType<typeof recoveryRow>) => void;
	function rootWayBack(named: string | null, continued: true, capture?: CaptureForm): Promise<ReturnType<typeof continuationLane>>;
	function rootWayBack(named: string | null, continued: false, capture?: CaptureForm): Promise<ReturnType<typeof laneOf>>;
	async function rootWayBack(named: string | null, continued: boolean, capture?: CaptureForm) {
		// The actual one-child continued composition admits one D72 target and no D71 route on its HUMAN composite.
		// The ordinary fresh composition still has four children. Only one is of the Source Construction type.
		const slugs = continued ? ['root', 'implementation'] : PHASE7_ARCHIVE_UNITS.map((unit) => unit.slug);
		const graph = slugs.map((slug) => ({
			id: 'pwu_' + slug,
			parentId: slug === 'root' ? undefined : 'pwu_root',
			dependencyIds: slug === 'root' ? slugs.slice(1).map((child) => 'pwu_' + child) : [],
			started: true
		}));
		const candidates = replacementCandidates(graph, 'pwu_root').map((id) => ({ id, title: titleOf(id.slice(4)) }));
		const stored = rejectionRows('root');
		const stage = stageRows('root', named);
		const { choice } = observedWayBack('root', stored, stage, candidates, false);
		expect(choice.kind).toBe(named === null ? 'PERSON_CHOOSES' : 'SEND_BACK');
		const options = sendBackCandidatesOf(choice).map(({ id, title }) => ({ value: id, label: title }));
		const refusedSendBack = answered('failure');
		const page = recoveryRow(['send-work-back-target', 'send-work-back'], {
			options: { 'send-work-back-target': options },
			responseBody: refusedSendBack.rawBody!
		});
		capture?.(page);
		const offered = await sendBackOffered(page.row);
		expect(offered).toHaveLength(continued ? 1 : 4);
		expect(offered.some(({ id }) => id === 'pwu_implementation')).toBe(true);
		expect(await rejectedRerunOffered(page.row)).toBe(false);

		const script = {
			presses: ALL_COMPLETE,
			discharges: RESUME_TYPES,
			typeNames: { implementation: PHASE7_WORKHORSE_TYPE },
			signOffs: {
				requirements: GREEN,
				design: GREEN,
				implementation: GREEN,
				'end-to-end': GREEN,
				root: {
					ra: answered('failure'),
					raAfter: REJECTED,
					recorded: stored,
					loop: {
						stage: { ...STAGED, recorded: stage },
						offers: [{ sendBack: offered, ...(isNoActionCase(choice) ? { wayBackKind: choice.kind } : {}) }],
						sendBack: { outcome: refusedSendBack, ...(capture === undefined ? {} : { form: page }) }
					}
				}
			}
		};
		return continued
			? continuationLane([], {
					paidPrior: 0,
					script: {
						...script,
						currentSlugs: slugs,
						initialStates: { implementation: SATISFIED },
						inheritedRoundRows: CONTINUED_EVENT_PREFIX
					}
				})
			: laneOf({ ...script, paid: true });
	}

	it('⛔ RED FIRST — pauses the first continued round when the only rendered send-back is Source Construction and the diagnosis names none', async () => {
		const lane = await rootWayBack(null, true);
		const record = await lane.run();

		expect(loopPresses(lane), 'the sole form option was mistaken for an authoritative named diagnosis').toEqual(['runAssuranceStage root']);
		const root = record.units.find((unit) => unit.unitId === 'pwu_root')!;
		expect(root.signOff?.sendBack).toBeUndefined();
		expect(root.signOff?.sponsorDecides).toBeUndefined();
		expect(record.end?.reason).toBe('paused-for-person');
		expect(record.end?.detail).toContain(root.title);
		expect(record.end?.detail).toMatch(/first way back|first recovery/i);
		expect(record.end?.detail).toMatch(/diagnosis|Hypothesizer/i);
		expect(record.end?.detail).toMatch(/sponsor.*decid/i);
		expect(lane.action(root.archive + '-sendWorkBack')).toBe(false);
		expect(lane.archives.at(-1)?.name).toBe(FINAL_ARCHIVE);
		expect(readFileSync(lane.capture, 'utf8')).toBe(lane.boundary);
	});

	it('⭐ CONTROL — an eligible diagnosis names the very same singleton and the continued lane presses it', async () => {
		const lane = await rootWayBack('pwu_implementation', true);
		await lane.run();

		expect(loopPresses(lane)).toEqual(['runAssuranceStage root', 'sendWorkBack root pwu_implementation']);
	});

	it('⭐ CONTROL — the ordinary fresh lane still chooses the sole workhorse from an otherwise open person-choice round', async () => {
		const lane = await rootWayBack(null, false);
		await lane.run();

		expect(loopPresses(lane)).toEqual(['runAssuranceStage root', 'sendWorkBack root pwu_implementation']);
	});

	it('⛔ RED FIRST — a named first continued D72 press types its diagnosis authority, and the ordinary fresh fallback types its usual reason', async () => {
		const forms: ReturnType<typeof recoveryRow>[] = [];
		const capture = (form: ReturnType<typeof recoveryRow>) => { forms.push(form); };
		const first = await rootWayBack('pwu_implementation', true, capture);
		const ordinary = await rootWayBack(null, false, capture);
		for (const lane of [first, ordinary]) {
			await lane.run();
			expect(loopPresses(lane)).toEqual(['runAssuranceStage root', 'sendWorkBack root pwu_implementation']);
		}

		const operations = (form: ReturnType<typeof recoveryRow>) => form.log
			.filter((entry) => !entry.startsWith('wait for the row'))
			.map((entry) => entry.replace(/\s+/g, ' '));
		const wanted = (reason: string) => [
			`select send-work-back-target: pwu_implementation (${PHASE7_UI_MS})`,
			`fill send-work-back-rationale: ${reason} (${PHASE7_UI_MS})`,
			`click send-work-back (${PHASE7_UI_MS})`
		];
		for (const form of forms) expect(form.asked).toEqual([{ action: 'sendWorkBack', timeout: PHASE7_SIGN_OFF_MS }]);
		expect(operations(forms[1]!)).toEqual(wanted(SEND_BACK_RATIONALE));
		expect(operations(forms[0]!)).toEqual(
			wanted(SEND_BACK_RATIONALE + ' The recorded diagnosis names the earlier unit selected for replacement. REG-D-166.')
		);
	});

	it('⛔ RED FIRST — the first continued model round pauses with an in-place rerun and one Source Construction send-back', async () => {
		const slug = 'design';
		const earlier = { id: 'pwu_requirements', title: titleOf('requirements') };
		const stored = rejectionRows(slug);
		const stage = stageRows(slug, null);
		const { choice } = observedWayBack(slug, stored, stage, [earlier], true);
		expect(choice).toMatchObject({ kind: 'PERSON_CHOOSES', rerunInPlace: true, candidates: [earlier] });
		const options = sendBackCandidatesOf(choice).map(({ id, title }) => ({ value: id, label: title }));
		const page = recoveryRow(['rerun-rejected-work', 'send-work-back-target', 'send-work-back'], {
			options: { 'send-work-back-target': options }
		});
		const offered = await sendBackOffered(page.row);
		const rerun = await rejectedRerunOffered(page.row);
		expect([rerun, offered]).toEqual([true, [earlier]]);
		const lane = continuationLane([], {
			paidPrior: 0,
			script: {
				initialStates: { requirements: SATISFIED, implementation: SATISFIED, 'end-to-end': SATISFIED },
				inheritedRoundRows: CONTINUED_EVENT_PREFIX,
				dependencies: { design: [earlier.id] },
				typeNames: { requirements: PHASE7_WORKHORSE_TYPE },
				presses: ALL_COMPLETE,
				signOffs: {
					design: {
						ra: answered('failure'),
						raAfter: REJECTED,
						recorded: stored,
						rejected: { offered: rerun, outcome: answered('failure') },
						loop: {
							stage: { ...STAGED, recorded: stage },
							offers: [{ rerun, sendBack: offered, ...(isNoActionCase(choice) ? { wayBackKind: choice.kind } : {}) }],
							sendBack: { outcome: answered('failure') }
						}
					}
				}
			}
		});
		const record = await lane.run();

		expect(loopPresses(lane), 'the first continued round consumed the usual fallback').toEqual(['runAssuranceStage design']);
		expect(record.end?.reason).toBe('paused-for-person');
		expect(lane.archives.at(-1)?.name).toBe(FINAL_ARCHIVE);
	});
});

describe('⭐⭐ L17b2 (D82; rulings 6 (C), 14, 15, 20; §16) — the loop after a declared rejection: the stage, the Historian asked again, the way back the page offers and the workhorse by type, with no count; the two pausing cases end the run ~~withheld~~ ⭐ paused for the person (⭐ L17c-3, D79)', () => {
	it('⛔ RED FIRST — what the stage’s and the re-ask’s counts say: the writer’s and the Historian’s calls counted; the Hypothesizer’s and the Unsticking Agent’s Pi turns named, executor turns the limit does not count (ruling 20, as §16 restates it)', () => {
		const counted = COUNTED_AHEAD as Readonly<Record<string, unknown>>;
		const stage = String(counted.assuranceStage);
		expect(
			['narrative writer', 'Historian', 'Hypothesizer', 'Unsticking Agent', 'executor turns'].filter((w) => !stage.includes(w)),
			`the stage’s count does not say what it counts and what it leaves out: ${stage}`
		).toEqual([]);
		expect(String(counted.historianAgain), 'the re-ask’s count does not name the Historian’s one call').toContain('Historian');
	});

	it('⛔ RED FIRST — PAID: the round’s stage, then the Historian asked again where the page offers it, its one call counted first; then the way back the page offers after it', async () => {
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				design: {
					ra: answered('failure'),
					raAfter: REJECTED,
					calls: 12,
					loop: { stage: STAGED, offers: [{ historianAgain: { outcome: answered('success'), calls: 1 } }, { rerun: true }] },
					rejected: { offered: true, outcome: answered('success'), after: COMPLETED, calls: 6, again: GREEN }
				}
			}
		});
		const record = await l.run();

		const design = record.units[2]!.signOff!;
		expect(loopPresses(l), 'the Historian was not asked again between the stage and the way back').toEqual([
			'runAssuranceStage design',
			'rerunHistorian design',
			'rerunRejectedWork design'
		]);
		expect(
			[design.historianAgain?.envelopeType, design.historianAgainLimitCheck?.ahead, design.historianAgainLimitCheck?.counted],
			'the re-ask was not pressed after its one call was counted'
		).toEqual(['success', 1, COUNTED_AHEAD.historianAgain]);
		expect(
			[design.afterRerun?.markSatisfied?.after, l.action('03-design-runAssuranceStage'), l.action('03-design-rerunHistorian')],
			'the unit was not accepted after the way back, or the stage or the re-ask kept no record of its own'
		).toEqual([SATISFIED, true, true]);
	});

	it('⛔ RED FIRST — the Historian recommending the sponsor’s decision: the page offers no way back and says the sponsor decides; the lane presses nothing more and ends the run ~~withheld~~ ⭐ paused for the person, the case named in the page’s words, ⭐ its paid verdict none (ruling 14; ⭐ D79)', async () => {
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: { root: GREEN, design: { ra: answered('failure'), raAfter: REJECTED, calls: 12, loop: { stage: STAGED, offers: [{ sponsorDecides: SAID_STUCK }] } } }
		});
		const record = await l.run();

		const presses = allPresses(l);
		expect([presses.at(-1), loopPresses(l)], 'the lane pressed something after the stage, or no stage').toEqual(['runAssuranceStage design', ['runAssuranceStage design']]);
		expect(record.units[2]!.signOff?.sponsorDecides, 'the page’s statement that the sponsor decides was not recorded').toBe(SAID_STUCK);
		// ⭐ RESTATED (L17c-3; D79; C1 (a), N4 (a)): ~~expect([record.end?.reason, record.end?.detail ?? ''], 'the run did not end withheld, the case named in the page’s words').toEqual(['withheld', expect.stringContaining(`${titleOf('design')}: ${SAID_STUCK}`)]);~~
		expect([record.end?.reason, record.end?.detail ?? ''], 'the run did not end paused for the person, the case named in the page’s words').toEqual([
			'paused-for-person',
			expect.stringContaining(`${titleOf('design')}: ${SAID_STUCK}`)
		]);
		expect(laneVerdict(record), 'the paid verdict read the pause as a failure: it is an ending the run plan allows (D82)').toEqual([]);
	});

	it('⛔ RED FIRST — the Historian not concluded twice: asked again once, then the page says the sponsor decides; the lane presses nothing more and ends the run ~~withheld~~ ⭐ paused for the person, the case named in the page’s words, ⭐ its paid verdict none (ruling 14; ⭐ D79)', async () => {
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				design: {
					ra: answered('failure'),
					raAfter: REJECTED,
					calls: 12,
					loop: { stage: STAGED, offers: [{ historianAgain: { outcome: answered('success'), calls: 1 } }, { sponsorDecides: SAID_TWICE }] }
				}
			}
		});
		const record = await l.run();

		const presses = allPresses(l);
		expect([presses.at(-1), loopPresses(l)], 'the lane pressed something after the second ask, or asked otherwise').toEqual([
			'rerunHistorian design',
			['runAssuranceStage design', 'rerunHistorian design']
		]);
		// ⭐ RESTATED (L17c-3; D79; C1 (a), N4 (a)): ~~expect([record.end?.reason, record.end?.detail ?? ''], 'the run did not end withheld, the case named in the page’s words').toEqual(['withheld', expect.stringContaining(`${titleOf('design')}: ${SAID_TWICE}`)]);~~
		expect([record.end?.reason, record.end?.detail ?? ''], 'the run did not end paused for the person, the case named in the page’s words').toEqual([
			'paused-for-person',
			expect.stringContaining(`${titleOf('design')}: ${SAID_TWICE}`)
		]);
		expect(laneVerdict(record), 'the paid verdict read the pause as a failure: it is an ending the run plan allows (D82)').toEqual([]);
	});

	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3 — design D79 and D73 amended (C1 (a); the lead's §8.71 rulings 52 and 57) — THE THIRD SPONSOR'S CASE, test
	// first: the step-back the round's recurrence brings has no record in this round, and the page says the sponsor decides in its own words
	// (`sponsorDecidesStatement`, its `STEP_BACK_NOT_RECORDED` case, as the page shows it, `sponsor-decides`; package L17c-2's row 3). The lane's one site
	// reads the page's statement for all three cases (`paused`, called at `phase7-operator.ts` 3534), and no test held this one through the lane. At HEAD
	// `paused` ends the run `withheld` (3404 at `697e784a`).
	it('⛔ RED FIRST — the step-back not recorded: the page says the sponsor decides, the step-back the round’s recurrence brings having no record; the lane presses nothing more and ends the run paused for the person, the page’s statement whole in its detail, and its paid verdict none (D79)', async () => {
		const said = sponsorDecidesStatement({ reading: { historianAsks: [] } as never, choice: { kind: 'SPONSOR_DECIDES', because: 'STEP_BACK_NOT_RECORDED' } });
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: { root: GREEN, design: { ra: answered('failure'), raAfter: REJECTED, calls: 12, loop: { stage: STAGED, offers: [{ sponsorDecides: said }] } } }
		});
		const record = await l.run();

		expect(
			[said.includes('the step-back it brings has no record in this round'), said.includes('the sponsor decides')],
			'arrangement: the page’s statement does not name the missing step-back and say the sponsor decides'
		).toEqual([true, true]);
		const presses = allPresses(l);
		expect([presses.at(-1), loopPresses(l)], 'the lane pressed something after the stage, or no stage').toEqual(['runAssuranceStage design', ['runAssuranceStage design']]);
		expect(record.units[2]!.signOff?.sponsorDecides, 'the page’s statement that the sponsor decides was not recorded').toBe(said);
		expect([record.end?.reason, record.end?.detail], 'the run did not end paused for the person, the page’s statement whole in its detail').toEqual([
			'paused-for-person',
			`${titleOf('design')}: ${said}`
		]);
		expect(laneVerdict(record), 'the paid verdict read the pause as a failure: it is an ending the run plan allows (D82)').toEqual([]);
	});

	it('⛔ RED FIRST — the page offering the send-back to one earlier unit alone (the diagnosis named it): the work sent back there, whatever its type, the act kept', async () => {
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				design: {
					ra: answered('failure'),
					raAfter: REJECTED,
					calls: 12,
					loop: {
						stage: STAGED,
						offers: [{ sendBack: [{ id: 'pwu_requirements', title: titleOf('requirements') }] }],
						sendBack: { outcome: answered('success') }
					}
				}
			}
		});
		const record = await l.run();

		const sent = record.units[2]!.signOff?.sendBack;
		expect(loopPresses(l), 'the work was not sent back to the one unit the page offers').toEqual(['runAssuranceStage design', 'sendWorkBack design pwu_requirements']);
		expect([sent?.targetId, sent?.targetTitle, sent?.act?.envelopeType, l.action('03-design-sendWorkBack')], 'the send-back was not recorded').toEqual([
			'pwu_requirements',
			titleOf('requirements'),
			'success',
			true
		]);
	});

	it('⛔ RED FIRST — the way back the person’s choice: the work sent back to the candidate whose TYPE is the workhorse’s, Source Construction, read from the store, never a title; none of that type, or more than one: nothing pressed, the run ends ~~withheld~~ ⭐ paused for the person, why named, ⭐ its paid verdict none (ruling 15; ⭐ D79)', async () => {
		expect(PHASE7_WORKHORSE_TYPE, 'the workhorse is not the type the sponsor named').toBe('Source Construction');
		/** The person's choice: D71's re-run beside two candidates — the first TITLED as the workhorse's type, never of it unless the store says so. */
		const choice = (typeNames: Readonly<Record<string, string>>) =>
			laneOf({
				paid: true,
				presses: ALL_COMPLETE,
				typeNames,
				signOffs: {
					root: GREEN,
					design: {
						ra: answered('failure'),
						raAfter: REJECTED,
						calls: 12,
						loop: {
							stage: STAGED,
							offers: [
								{
									rerun: true,
									sendBack: [
										{ id: 'pwu_requirements', title: 'Source Construction' },
										{ id: 'pwu_implementation', title: titleOf('implementation') }
									]
								}
							],
							sendBack: { outcome: answered('success') }
						},
						rejected: { offered: true, outcome: answered('success'), after: COMPLETED, calls: 6, again: GREEN }
					}
				}
			});
		const one = choice({ implementation: 'Source Construction' });
		const oneRecord = await one.run();
		expect.soft(loopPresses(one), 'the work was not sent back to the one candidate of the workhorse’s type').toEqual([
			'runAssuranceStage design',
			'sendWorkBack design pwu_implementation'
		]);
		expect.soft(oneRecord.units[2]!.signOff?.sendBack?.targetId, 'the send-back is not recorded with its target').toBe('pwu_implementation');
		for (const [typeNames, why] of [
			[{}, 'no candidate of the type Source Construction'],
			[{ requirements: 'Source Construction', implementation: 'Source Construction' }, '2 candidates of the type Source Construction']
		] as const) {
			const l = choice(typeNames);
			const record = await l.run();
			expect.soft([allPresses(l).at(-1), loopPresses(l)], `${why}: the lane pressed a way back, or something after the stage`).toEqual([
				'runAssuranceStage design',
				['runAssuranceStage design']
			]);
			const detail = record.end?.detail ?? '';
			// ⭐ RESTATED (L17c-3; D79; C1 (a), N4 (a)): ~~expect.soft([record.end?.reason, detail.includes(`${titleOf('design')}: the way back is the person`), detail.includes(why)], `${why}: the run did not end withheld, why named`).toEqual(['withheld', true, true]);~~
			expect.soft(
				[record.end?.reason, detail.includes(`${titleOf('design')}: the way back is the person`), detail.includes(why)],
				`${why}: the run did not end paused for the person, why named`
			).toEqual([
				'paused-for-person',
				true,
				true
			]);
			expect.soft(laneVerdict(record), `${why}: the paid verdict read the pause as a failure: it is an ending the run plan allows (D82)`).toEqual([]);
		}
	});

	it('⛔ RED FIRST — the limit refuses the round’s stage, its two reviewer calls counted: not pressed, recorded, and the run ends paid-limit', async () => {
		// The arithmetic: as the re-run’s in the describe above, but Record Assurance records 215 calls, so the stage’s check does not fit (prior + 215 + 4 + 2
		// = limit + 1), while the press and the sign-off before it did (limit − 6, limit − 192).
		const l = laneOf({
			paid: true,
			prior: PHASE7_PAID_LIMIT - 220,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				design: {
					ra: answered('failure'),
					raAfter: REJECTED,
					calls: 215,
					loop: { stage: STAGED, offers: [{ rerun: true }] },
					rejected: { offered: true, outcome: answered('success'), after: COMPLETED }
				}
			}
		});
		const record = await l.run();

		const design = record.units[2]!.signOff!;
		expect(
			[design.stageLimitCheck?.allowed, design.stageLimitCheck?.ahead, design.stageLimitCheck?.counted, loopPresses(l)],
			'the stage was pressed past the limit, or its count was not its two calls'
		).toEqual([false, 2, COUNTED_AHEAD.assuranceStage, []]);
		expect([record.end?.reason, (design.notPressed ?? '') !== ''], 'the run did not end paid-limit, the stage’s refusal recorded').toEqual(['paid-limit', true]);
		// ⭐⭐ L17b2, Stage 3 — STRENGTHENED (a test gap the mutants found: `limitStopped` blind to the stage's check survived this test) — AND THE LANE STOPS
		// THERE: no later unit's press is checked. A lane that went on still ended `paid-limit`, at the next unit's own check (prior + 215 + 4 + 210 = limit +
		// 209), so the run's end alone did not tell the two apart — E12-M64's class, held as the declared re-run's test above holds it.
		expect(
			[record.units[3]!.limitCheck, record.units[4]!.limitCheck],
			'the lane went on to check a later press after the limit refused the round’s stage'
		).toEqual([null, null]);
	});

	// ⭐⭐ L17b2, Stage 3 — a test the mutants owed (the Historian asked again pressed past its limit, and `limitStopped` blind to the re-ask's check, each
	// survived every test: every re-ask the tests script ran with the limit far off) — THE LIMIT REFUSES THE HISTORIAN ASKED AGAIN, ITS ONE CALL COUNTED. The
	// arithmetic, as the stage's above: Record Assurance records 214 calls, so the stage's check fits (prior + 214 + 4 + 2 = the limit, which the lane may
	// reach) and the stage records its 2, while the re-ask's does not (prior + 216 + 4 + 1 = limit + 1). And the lane stops there: no later unit's press is
	// checked.
	it('⛔ the limit refuses the Historian asked again, its one call counted: not pressed, recorded, the run ends paid-limit, and no later unit’s press is checked', async () => {
		const l = laneOf({
			paid: true,
			prior: PHASE7_PAID_LIMIT - 220,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				design: {
					ra: answered('failure'),
					raAfter: REJECTED,
					calls: 214,
					loop: { stage: STAGED, offers: [{ historianAgain: { outcome: answered('success'), calls: 1 } }, { rerun: true }] },
					rejected: { offered: true, outcome: answered('success'), after: COMPLETED }
				}
			}
		});
		const record = await l.run();

		const design = record.units[2]!.signOff!;
		expect.soft([design.stageLimitCheck?.allowed, design.stage?.envelopeType], 'arrangement: the round’s stage was pressed first, within the limit').toEqual([true, 'success']);
		expect(
			[design.historianAgainLimitCheck?.allowed, design.historianAgainLimitCheck?.ahead, design.historianAgainLimitCheck?.counted, loopPresses(l)],
			'the Historian was asked again past the limit, or its count was not its one call'
		).toEqual([false, 1, COUNTED_AHEAD.historianAgain, ['runAssuranceStage design']]);
		expect([record.end?.reason, (design.notPressed ?? '') !== ''], 'the run did not end paid-limit, the re-ask’s refusal recorded').toEqual(['paid-limit', true]);
		expect(
			[record.units[3]!.limitCheck, record.units[4]!.limitCheck],
			'the lane went on to check a later press after the limit refused the Historian asked again'
		).toEqual([null, null]);
	});

	// ⭐⭐ L17b2, Stage 3b (the lead's §33, item 4; brief-3b items 8 to 11) — TESTS THE MUTANTS OWED, each driven as a mutant first and each SURVIVING
	// every test above: the send-back's rationale was read only against itself; no script made the rejected unit the workhorse, or offered D71's re-run
	// beside exactly one candidate; and every scripted stage, re-ask and send-back answered success.
	it('⛔ RED FIRST — the send-back’s rationale names the rule, the rulings that amend it and its two cases, word for word (its words are 2c’s: the lead’s §27, reading 13)', () => {
		expect(SEND_BACK_RATIONALE, 'the rationale does not name the rule, the rulings that amend it and its two cases').toBe(
			'The run plan’s rule, REG-D-105 (4), as D82 amends it (REG-D-166 (5), (8)): a unit its declared reviews reject at its sign-off has its work sent back by replacement, after the round’s assurance stage, to the unit the round’s records name — or, where the way back is the person’s choice, to the one candidate of this PWA’s workhorse type, Source Construction.'
		);
	});

	/** D71's re-run as a loop's script presses it: answered, the unit's work completed, its sign-off again accepted. */
	const RERUN_ACCEPTED = { offered: true, outcome: answered('success'), after: COMPLETED, calls: 6, again: GREEN } as const;
	/** A rejected Design whose round's loop is `loop`, under the type names given (absent: none named). */
	const rejectedDesign = (loop: LoopScript, typeNames?: Readonly<Record<string, string>>) =>
		laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			...(typeNames === undefined ? {} : { typeNames }),
			signOffs: { root: GREEN, design: { ra: answered('failure'), raAfter: REJECTED, calls: 12, loop, rejected: RERUN_ACCEPTED } }
		});
	const REQUIREMENTS = { id: 'pwu_requirements', title: titleOf('requirements') } as const;
	const IMPLEMENTATION = { id: 'pwu_implementation', title: titleOf('implementation') } as const;

	it('⛔ RED FIRST — the way back the person’s choice, the rejected unit itself the one unit of the workhorse’s type: where the page offers its re-run, its own work re-run in place, never sent back; ⭑ where the page does not offer it, the unit is no candidate — nothing pressed, the run ends ~~withheld~~ ⭐ paused for the person, why named, ⭐ its paid verdict none (ruling 15; ⭐ D79)', async () => {
		const lane = (rerun: boolean) =>
			rejectedDesign(
				{ stage: STAGED, offers: [{ ...(rerun ? { rerun: true } : {}), sendBack: [REQUIREMENTS, IMPLEMENTATION] }], sendBack: { outcome: answered('success') } },
				{ design: PHASE7_WORKHORSE_TYPE }
			);
		const offered = lane(true);
		const offeredRecord = await offered.run();
		expect.soft(loopPresses(offered), 'its re-run offered: the rejected unit’s own work was not re-run in place, alone').toEqual([
			'runAssuranceStage design',
			'rerunRejectedWork design'
		]);
		expect.soft(offeredRecord.units[2]!.signOff?.sendBack, 'its re-run offered: the work was sent back though the rejected unit itself was the choice').toBeUndefined();
		const notOffered = lane(false);
		const notOfferedRecord = await notOffered.run();
		expect.soft([allPresses(notOffered).at(-1), loopPresses(notOffered)], '⭑ its re-run not offered: the lane pressed a way back, or something after the stage').toEqual([
			'runAssuranceStage design',
			['runAssuranceStage design']
		]);
		const detail = notOfferedRecord.end?.detail ?? '';
		// ⭐ RESTATED (L17c-3; D79; C1 (a), N4 (a)): ~~expect.soft([notOfferedRecord.end?.reason, detail.includes(`${titleOf('design')}: the way back is the person`), detail.includes('no candidate of the type Source Construction')], '⭑ its re-run not offered: the run did not end withheld, why named').toEqual(['withheld', true, true]);~~
		expect.soft(
			[notOfferedRecord.end?.reason, detail.includes(`${titleOf('design')}: the way back is the person`), detail.includes('no candidate of the type Source Construction')],
			'⭑ its re-run not offered: the run did not end paused for the person, why named'
		).toEqual(['paused-for-person', true, true]);
		expect.soft(laneVerdict(notOfferedRecord), '⭑ its re-run not offered: the paid verdict read the pause as a failure: it is an ending the run plan allows (D82)').toEqual([]);
	});

	it('⛔ RED FIRST — D71’s re-run offered beside exactly one send-back candidate is the person’s choice, by type: the rejected unit the workhorse — its own work re-run in place; the candidate the workhorse — the work sent back to it; neither — nothing pressed, the run ends ~~withheld~~ ⭐ paused for the person, why named, ⭐ its paid verdict none (ruling 15; ⭐ D79)', async () => {
		const lane = (typeNames: Readonly<Record<string, string>>) =>
			rejectedDesign({ stage: STAGED, offers: [{ rerun: true, sendBack: [REQUIREMENTS] }], sendBack: { outcome: answered('success') } }, typeNames);
		const own = lane({ design: PHASE7_WORKHORSE_TYPE });
		await own.run();
		expect.soft(loopPresses(own), 'the rejected unit the workhorse: its own work was not re-run in place — the one candidate was taken').toEqual([
			'runAssuranceStage design',
			'rerunRejectedWork design'
		]);
		const other = lane({ requirements: PHASE7_WORKHORSE_TYPE });
		await other.run();
		expect.soft(loopPresses(other), 'the candidate the workhorse: the work was not sent back to it').toEqual([
			'runAssuranceStage design',
			'sendWorkBack design pwu_requirements'
		]);
		const neither = lane({});
		const record = await neither.run();
		expect.soft([allPresses(neither).at(-1), loopPresses(neither)], 'neither the workhorse: the lane pressed a way back, or something after the stage').toEqual([
			'runAssuranceStage design',
			['runAssuranceStage design']
		]);
		// ⭐ RESTATED (L17c-3; D79; C1 (a), N4 (a)): ~~expect.soft([record.end?.reason, (record.end?.detail ?? '').includes('no candidate of the type Source Construction')], 'neither the workhorse: the run did not end withheld, why named').toEqual(['withheld', true]);~~
		expect.soft(
			[record.end?.reason, (record.end?.detail ?? '').includes('no candidate of the type Source Construction')],
			'neither the workhorse: the run did not end paused for the person, why named'
		).toEqual(['paused-for-person', true]);
		expect.soft(laneVerdict(record), 'neither the workhorse: the paid verdict read the pause as a failure: it is an ending the run plan allows (D82)').toEqual([]);
	});

	// ⭐⭐ L17b2, Stage 3b — THE HARNESS'S OWN BOUND, HELD (Part I's title pass met a mutant, `PQ7-M235b`, under which this file never ended: the limit
	// counted no call, so the scripted loop — unbounded since D82 — spun for ever, and no timer could fire). Here the script's acts record no call, so the
	// limit never stops the run on the code either: the harness stops it at its bound, saying so.
	it('⭑ THE HARNESS ITSELF — a script whose loop the limit never stops is stopped by the harness at its fiftieth re-run of the unit’s work, saying so, where it would have spun for ever', async () => {
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				design: {
					ra: answered('failure'),
					raAfter: REJECTED,
					loop: { stage: { outcome: answered('success') }, offers: [{ rerun: true }] },
					rejected: { offered: true, outcome: answered('success'), after: COMPLETED }
				}
			}
		});
		const ended = await l.run().then(
			(record) => `the run ended ${record.end?.reason ?? 'with no end'}`,
			(e: unknown) => (e instanceof Error ? e.message : String(e))
		);
		expect(ended, 'a scripted loop the limit never stops was not stopped by the harness').toContain('the script’s loop does not end: D71’s re-run of design was pressed 50 times');
		expect(l.only('rerunRejectedWork').length, 'the harness did not stop it at its bound').toBe(51);
	});

	// ⭑ THE RULE THE LANE ALREADY KEEPS for a sign-off act (P7-6's rules; E12F F3 and E12's re-review F1, above): an act the server REFUSES is left as
	// found — the refusal that stands is that act's, by its own name; nothing follows it for the unit, and the run ends `withheld`, the units that wait
	// for it never started. An act with NO ANSWER ends the run there, named for the act (D4): the server may still be running it. The loop's three
	// presses follow it (`loopPress`, `sendBack`).
	/** The loop's three presses, each as a script whose press comes to `outcome`: its name, its script, the presses up to it, and its act's name. */
	const loopPressesComingTo = (outcome: ActionOutcome) =>
		[
			['the round’s stage', { stage: { outcome }, offers: [{ rerun: true }] }, ['runAssuranceStage design'], 'Run the assurance stage'],
			[
				'the Historian asked again',
				{ stage: STAGED, offers: [{ historianAgain: { outcome } }, { rerun: true }] },
				['runAssuranceStage design', 'rerunHistorian design'],
				'Ask the Historian again'
			],
			[
				'the send-back',
				{ stage: STAGED, offers: [{ sendBack: [REQUIREMENTS] }], sendBack: { outcome } },
				['runAssuranceStage design', 'sendWorkBack design pwu_requirements'],
				'Send the work back'
			]
		] as const satisfies readonly (readonly [string, LoopScript, readonly string[], string])[];

	it('⛔ RED FIRST — a loop press the server refuses stops the round there, the refusal recorded under its own act’s name — the round’s stage, the Historian asked again, the send-back: nothing of the round is pressed after it, no Mark Satisfied follows, and the run ends withheld, the root that waits for the unit never started', async () => {
		for (const [which, loop, presses, act] of loopPressesComingTo(answered('failure'))) {
			const l = rejectedDesign(loop);
			const record = await l.run();
			const design = record.units[2]!.signOff!;
			expect.soft(loopPresses(l), `${which}, refused: the round did not stop there`).toEqual(presses);
			expect.soft(design.refused, `${which}, refused: the refusal is not recorded under its own act’s name`).toEqual({ act, reason: '{"type":"failure"}' });
			expect.soft(
				[design.markSatisfied, record.units[0]!.beginExecute, record.end?.reason],
				`${which}, refused: Mark Satisfied followed, the root that waits for the unit was started, or the run did not end withheld`
			).toEqual([null, null, 'withheld']);
		}
	});

	it('⛔ RED FIRST — a loop press with NO ANSWER ends the run there, named for its own act — the round’s stage, the Historian asked again, the send-back, each outlasting its bound or lost in transit: nothing more is pressed, and the refusal that stands is that act’s (D4)', async () => {
		const BOUND = 123_456;
		const unanswered = [
			['outlasting its bound', { ...OUTLASTED, timedOutAfterMs: BOUND }, 'allowance-exceeded', (act: string) => `${titleOf('design')}'s ${act} outlasted its allowance of ${BOUND} ms`],
			[
				'lost in transit',
				LOST_IN_TRANSIT,
				'request-failed',
				(act: string) => `${titleOf('design')}'s ${act} failed in transit (net::ERR_EMPTY_RESPONSE): the server may have stopped, or may still be running it`
			]
		] as const;
		for (const [how, outcome, reason, detailOf] of unanswered)
			for (const [which, loop, presses, act] of loopPressesComingTo(outcome)) {
				const l = rejectedDesign(loop);
				const record = await l.run();
				expect.soft([record.end?.reason, record.end?.detail], `${which}, ${how}: the run did not end there, named for its own act`).toEqual([reason, detailOf(act)]);
				expect.soft(allPresses(l).at(-1), `${which}, ${how}: the lane pressed something after a press with no answer`).toBe(presses.at(-1));
				expect.soft(record.units[2]!.signOff?.refused?.act, `${which}, ${how}: the refusal that stands is not that act’s`).toBe(act);
			}
	});

	it('⭑ CONTROL (D82) — a run with no rejection presses what it presses today: no stage, no re-ask, no send-back, nor any of their offers read', async () => {
		const script = (loop: boolean) => ({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: { root: GREEN, design: { ...GREEN, ...(loop ? { loop: { stage: STAGED, offers: [{ rerun: true }] } } : {}) } }
		});
		const withLoop = laneOf(script(true));
		await withLoop.run();
		const without = laneOf(script(false));
		await without.run();

		expect(
			withLoop.only('offersStage', 'runAssuranceStage', 'offersHistorianAgain', 'rerunHistorian', 'sponsorDecides', 'offersSendBack', 'sendWorkBack'),
			'the loop was read or pressed in a run with no rejection'
		).toEqual([]);
		expect(withLoop.calls, 'a run with no rejection pressed otherwise than today').toEqual(without.calls);
	});

	it('⛔ RED FIRST — the stage and the Historian’s re-ask on the page: each offered by the row’s own test id, the row waited for first; each its own button pressed, no rationale asked, waited for the bound the lane hands it', async () => {
		const offering = recoveryRow(['run-assurance-stage', 'ask-historian-again']);
		const other = recoveryRow(['rerun-rejected-work']);
		expect(
			[await stageOffered(offering.row), await historianAgainOffered(offering.row), await stageOffered(other.row), await historianAgainOffered(other.row)],
			'an offer was not read by its own test id, or another offer was read as it'
		).toEqual([true, true, false, false]);
		const staged = recoveryRow(['run-assurance-stage']);
		const asked = recoveryRow(['ask-historian-again']);

		expect([(await runAssuranceStage(staged.page, staged.row, decode, 1_234_000)).envelopeType, (await rerunHistorian(asked.page, asked.row, decode, 567_000)).envelopeType]).toEqual([
			'success',
			'success'
		]);

		expect([staged.log, staged.asked, asked.log, asked.asked], 'an act was not its own button, pressed with no rationale and waited for the bound handed it').toEqual([
			[`click run-assurance-stage (${PHASE7_UI_MS})`],
			[{ action: 'runAssuranceStage', timeout: 1_234_000 }],
			[`click ask-historian-again (${PHASE7_UI_MS})`],
			[{ action: 'rerunHistorian', timeout: 567_000 }]
		]);
	});

	it('reads the three typed way-back choices and rejects an absent or unrecognized row attribute', async () => {
		for (const [kind, expected] of [
			['PERSON_CHOOSES', 'PERSON_CHOOSES'],
			['RERUN_IN_PLACE', 'RERUN_IN_PLACE'],
			['SEND_BACK', 'SEND_BACK'],
			[null, null],
			['SPONSOR_DECIDES', null],
			['unknown', null]
		] as const) {
			const fixture = recoveryRow([], { attributes: kind === null ? {} : { 'data-way-back-kind': kind } });
			expect.soft(await wayBackKindOf(fixture.row), 'typed choice read from row attribute ' + kind).toBe(expected);
			expect.soft(fixture.log).toEqual([`read row attribute data-way-back-kind (${PHASE7_UI_MS})`]);
		}
	});

	// ⭐⭐ L17b2 (§18; the lead's ruling 14 and §7) — THE SPONSOR'S CASE ON THE PAGE, test first: the statement is the page's (`+page.svelte`,
	// `sponsor-decides`), worded by the product (`sponsorDecidesStatement`), so this test reads what the page shows — the case, and for
	// REQUEST_HUMAN_DECISION the Historian's reason as it gave it — and holds that the lane reads it whole, by its own test id, once the row is shown.
	it('⛔ RED FIRST — the sponsor’s case on the page: read by the row’s own test id once the row is waited for, the page’s statement whole — the case, and the Historian’s reason as it gave it; none where the row says nothing', async () => {
		const REASON = 'The loop is stuck: the same failure, round on round.';
		const asks = (reason: string) => ({ historianAsks: [{ concluded: true, recommendedControlAction: { action: 'REQUEST_HUMAN_DECISION', reason } }] });
		const stuck = sponsorDecidesStatement({ reading: asks(REASON) as never, choice: { kind: 'SPONSOR_DECIDES', because: 'REQUEST_HUMAN_DECISION' } });
		const twice = sponsorDecidesStatement({
			reading: { historianAsks: [{ concluded: false, recommendedControlAction: null }, { concluded: false, recommendedControlAction: null }] } as never,
			choice: { kind: 'SPONSOR_DECIDES', because: 'NOT_CONCLUDED_TWICE' }
		});
		expect(
			[stuck.includes('asks for the sponsor’s decision'), stuck.includes(REASON), twice.includes('did not reach a judgment'), twice.includes('twice')],
			'arrangement: the page’s statement names its case, and the reason where the Historian gave one'
		).toEqual([true, true, true, true]);
		expect([stuck, twice].every((s) => s.includes('the sponsor decides')), 'arrangement: the page’s statement says the sponsor decides').toBe(true);
		const read: (string | null)[] = [];
		for (const said of [stuck, twice]) read.push(await sponsorDecides(recoveryRow(['sponsor-decides'], { texts: { 'sponsor-decides': said } }).row));
		const quiet = recoveryRow(['run-assurance-stage']);
		read.push(await sponsorDecides(quiet.row));
		expect(read, 'the sponsor’s case was not read whole by the row’s own test id, or was read where the row says nothing').toEqual([stuck, twice, null]);
		// ⭐ L17b2, after the independent review of the committed code (Codex's L17B2C-A01; the lead's r26a) — and the third case beside the other two: the
		// step-back a recurrence brings has no record in the round. The lane reads it whole, as it reads them, and so ends the run ~~withheld~~ ⭐ paused
		// for the person (L17c-3, D79) as for them.
		const noStepBack = sponsorDecidesStatement({ reading: { historianAsks: [] } as never, choice: { kind: 'SPONSOR_DECIDES', because: 'STEP_BACK_NOT_RECORDED' } });
		expect(
			[noStepBack.includes('the step-back it brings has no record in this round'), noStepBack.includes('the sponsor decides')],
			'arrangement: the third case’s statement names its case and says the sponsor decides'
		).toEqual([true, true]);
		expect(
			await sponsorDecides(recoveryRow(['sponsor-decides'], { texts: { 'sponsor-decides': noStepBack } }).row),
			'the third sponsor’s case was not read whole by the row’s own test id'
		).toBe(noStepBack);
	});

	// ⭐⭐ L17b2 (§18; D72; §17.13 (2)) — D72'S SEND-BACK ON THE PAGE, test first: its candidates read from the row's own select
	// (`send-work-back-target`, each `<option value={c.id}>{c.title}</option>`, `+page.svelte`), in their order; the act choosing the target in that
	// select, typing the rule's rationale into its own field, pressing its own button, and waiting for the bound of a sign-off act (it calls no model).
	it('⛔ RED FIRST — D72’s send-back on the page: its candidates read from the row’s own select, each option’s value and label, in order; the act chooses the target there, types the rule’s rationale into its own field, presses its own button, waited for a sign-off act’s bound', async () => {
		const CANDIDATES = [
			{ value: 'pwu_source', label: 'Source Construction' },
			{ value: 'pwu_tests', label: 'Unit Test Suite' }
		];
		const offering = recoveryRow(['send-work-back-target', 'send-work-back'], { options: { 'send-work-back-target': CANDIDATES } });
		expect(await sendBackOffered(offering.row), 'the candidates were not read from the row’s own select, value and label, in order').toEqual([
			{ id: 'pwu_source', title: 'Source Construction' },
			{ id: 'pwu_tests', title: 'Unit Test Suite' }
		]);
		expect(await sendBackOffered(recoveryRow(['rerun-rejected-work']).row), 'a row with no send-back offered one').toEqual([]);
		const pressed = recoveryRow(['send-work-back-target', 'send-work-back'], { options: { 'send-work-back-target': CANDIDATES } });

		expect((await sendWorkBack(pressed.page, pressed.row, 'pwu_tests', decode)).envelopeType).toBe('success');

		expect(
			[pressed.log.filter((l) => !l.startsWith('wait for the row')), pressed.asked],
			'the act did not choose the target in its own select, type the rationale into its own field and press its own button, waited for a sign-off act’s bound'
		).toEqual([
			[
				`select send-work-back-target: pwu_tests (${PHASE7_UI_MS})`,
				`fill send-work-back-rationale: ${SEND_BACK_RATIONALE} (${PHASE7_UI_MS})`,
				`click send-work-back (${PHASE7_UI_MS})`
			],
			[{ action: 'sendWorkBack', timeout: PHASE7_SIGN_OFF_MS }]
		]);
	});

	// ⭐⭐ L17b2 (§18; §27 reading 5) — THE LANE HANDS EACH LOOP PRESS THAT CALLS A MODEL THE BOUND COMPUTED FROM THE BOOT'S RECORD: the Historian's
	// setting as the server was handed it (the boot's overlay, `JPWB_HISTORIAN_CALL_MS`), read by the product's own reader (`historianCallBound`). A server
	// handed none runs no Historian, so its term is none: a paid boot is refused there (ruling 6 (C)), and only a boot made by hand reaches the loop so.
	it('⛔ RED FIRST — the stage and the Historian’s re-ask are each waited for the bound computed from the Historian’s setting the boot recorded; a server handed none runs no Historian, its term none', async () => {
		const script = (historianCallMs?: string): Script => ({
			paid: true,
			presses: ALL_COMPLETE,
			...(historianCallMs === undefined ? {} : { historianCallMs }),
			signOffs: {
				root: GREEN,
				design: {
					ra: answered('failure'),
					raAfter: REJECTED,
					calls: 12,
					loop: { stage: STAGED, offers: [{ historianAgain: { outcome: answered('success'), calls: 1 } }, { rerun: true }] },
					rejected: { offered: true, outcome: answered('success'), after: COMPLETED, calls: 6, again: GREEN }
				}
			}
		});
		const handed = laneOf(script('600000'));
		await handed.run();
		const none = laneOf(script());
		await none.run();
		const loopBounds = (l: ReturnType<typeof laneOf>) =>
			l.bounds.filter(([act]) => act.startsWith('runAssuranceStage') || act.startsWith('rerunHistorian'));
		expect([loopBounds(handed), loopBounds(none)], 'a loop press was not waited for the bound computed from the boot’s record').toEqual([
			[
				['runAssuranceStage design', phase7AssuranceStageMs(600_000)],
				['rerunHistorian design', phase7HistorianAgainMs(600_000)]
			],
			[
				['runAssuranceStage design', phase7AssuranceStageMs(0)],
				['rerunHistorian design', phase7HistorianAgainMs(0)]
			]
		]);
	});

	// ⭐⭐ L17b2 (§18 (5); §17.13 (5)) — WRITE-ONCE ACROSS ROUNDS. A round is a unit's sign-off between two re-runs of its work, and each round's acts keep
	// files of their own: the first round's as named before (`recordAssurance`, `runAssuranceStage`, `rerunRejectedWork`, …), the round after the first
	// re-run D71's (`…AfterRerun`), and the round after the n-th re-run `…AfterRerun<n>`. So no act's file is refused as written before (`writeOnce`, a
	// refusal that would end the run `lane-error`), and none is overwritten.
	it('⛔ RED FIRST — writeOnce: each round’s acts keep files of their own — the first round’s as named before, the round after the first re-run …AfterRerun, after the n-th …AfterRerun<n> — so a unit rejected three times, then accepted, keeps every act of every round, and the run completes', async () => {
		/** One round its declared reviews reject: its stage, then D71's re-run the page offers alone, then `again`, the round after it. */
		const rejectedOnce = (again: SignOffScript): SignOffScript => ({
			ra: answered('failure'),
			raAfter: REJECTED,
			loop: { stage: STAGED, offers: [{ rerun: true }] },
			rejected: { offered: true, outcome: answered('success'), after: COMPLETED, again }
		});
		const l = laneOf({
			paid: true,
			presses: ALL_COMPLETE,
			signOffs: {
				root: GREEN,
				requirements: GREEN,
				design: rejectedOnce(rejectedOnce(rejectedOnce(GREEN))),
				implementation: GREEN,
				'end-to-end': GREEN
			}
		});
		const record = await l.run();

		const round = ['runAssuranceStage design', 'rerunRejectedWork design'];
		expect(loopPresses(l), 'each round’s stage and way back were not pressed, round on round').toEqual([...round, ...round, ...round]);
		const kept = ['', 'AfterRerun', 'AfterRerun2'].flatMap((suffix) =>
			['recordAssurance', 'runAssuranceStage', 'rerunRejectedWork'].map((act) => `03-design-${act}${suffix}`)
		);
		expect(
			[...kept, '03-design-recordAssuranceAfterRerun3', '03-design-markSatisfiedAfterRerun3'].filter((name) => !l.action(name)),
			'a round’s act kept no file of its own'
		).toEqual([]);
		expect(
			[record.end?.reason, record.units[2]!.signOff?.afterRerun?.afterRerun?.afterRerun?.markSatisfied?.after],
			'a round’s file collided, or the unit was not accepted at its fourth sign-off'
		).toEqual(['complete', SATISFIED]);
	});

	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 4 (`REG-F-677`, as restated 2026-11-21: "the lane keeps each press it pays for") — A SECOND PRESS OF
	// ONE ACT IN ONE ROUND, KEPT UNDER A NAME OF ITS OWN. The round's loop asks the Historian again each time the page offers it (a `for (;;)`), and each
	// press is paid for before its file is written; at `b369669c` the second press of one round takes the first's name, `writeOnce` refuses it (`EEXIST`,
	// phase7-operator.ts 3385) after the call was paid for, and the catch (3716 to 3724) ends the run `lane-error`. The lead's decision for this package:
	// the k-th press (k ≥ 2) of one act in one round on one unit is kept as `<NN>-<slug>-<action><roundSuffix>-<k>.json`, its record's `action` still
	// `<action><roundSuffix>`, with `press: k`; the first press's file and record stay byte for byte as they were, with no `press`.
	/** Design's record of a press answered with success, its fields in the order the lane writes them (`actionRecordOf`), written out here. */
	const designPress = (action: string) => {
		const design = PHASE7_ARCHIVE_UNITS.find((u) => u.slug === 'design')!;
		return {
			unit: { order: design.order, slug: design.slug, title: design.title, unitId: 'pwu_design' },
			action,
			status: 200,
			envelopeType: 'success',
			timedOutAfterMs: null,
			requestFailure: null,
			rawBody: '{"type":"success"}',
			decoded: {}
		};
	};
	/** That record's bytes as the lane writes a file (`writeOnce`): JSON, tab-indented, one newline after. */
	const designPressBytes = (action: string): string => `${JSON.stringify(designPress(action), null, '\t')}\n`;
	/** One round its declared reviews reject: its stage, the Historian asked again `asks` times, then D71's re-run, then `again`, the round after it. */
	const askedAgain = (asks: number, again: SignOffScript): SignOffScript => ({
		ra: answered('failure'),
		raAfter: REJECTED,
		calls: 12,
		loop: {
			stage: STAGED,
			offers: [...Array.from({ length: asks }, () => ({ historianAgain: { outcome: answered('success'), calls: 1 } })), { rerun: true }]
		},
		rejected: { offered: true, outcome: answered('success'), after: COMPLETED, calls: 6, again }
	});
	/** A paid run whose design is signed off as `design` says, every other unit accepted at its first sign-off. */
	const designLane = (design: SignOffScript) =>
		laneOf({ paid: true, presses: ALL_COMPLETE, signOffs: { root: GREEN, requirements: GREEN, design, implementation: GREEN, 'end-to-end': GREEN } });
	/**
	 * The run, as these tests read it: whether it threw, and its record — what it returned, or, where it threw, the record it wrote, or null where it
	 * wrote none. Never the read's error or the run's: each would name the run's folder, which holds the account's name.
	 */
	const ranOf = async (l: ReturnType<typeof designLane>): Promise<{ readonly threw: boolean; readonly record: RunRecord | null }> => {
		try {
			return { threw: false, record: await l.run() };
		} catch {
			return { threw: true, record: existsSync(l.lane.run) ? l.written() : null };
		}
	};
	/**
	 * A run's end as a failure message says it: its reason, then, of its detail, the error's code and the last file it names, by its base name alone —
	 * never the detail itself, whose error names the file by its path (at `b369669c`: "lane-error, EEXIST, 03-design-rerunHistorian.json").
	 */
	const endSaid = (end: { readonly reason: string; readonly detail?: string } | null | undefined): string => {
		if (end === null || end === undefined) return 'none';
		const detail = end.detail ?? '';
		const code = /\b(E[A-Z]+): /.exec(detail)?.[1];
		const file = detail.match(/[^\\/'"\s]+\.json/g)?.at(-1);
		return [end.reason, code, file].filter((x): x is string => x !== undefined).join(', ');
	};

	it('⛔ RED FIRST — the Historian asked again twice in one round keeps both presses: the first as named before, byte for byte, the second as …-2.json, its record the same act with press: 2 — and the run does not end lane-error', async () => {
		const l = designLane(askedAgain(2, GREEN));
		const { record } = await ranOf(l);
		const read = (name: string) => (l.action(name) ? readFileSync(join(l.lane.actions, `${name}.json`), 'utf8') : null);
		const second = read('03-design-rerunHistorian-2');
		expect(l.only('rerunHistorian'), 'arrangement: the hands offered the re-ask twice in one round, and the lane pressed it twice').toEqual([
			'rerunHistorian design',
			'rerunHistorian design'
		]);
		expect(
			[record?.end?.reason, read('03-design-rerunHistorian'), second === null ? null : JSON.parse(second)],
			`the second press of one act in one round was not kept under a name of its own, or the run ended lane-error (its end: ${endSaid(record?.end)})`
		).toEqual(['complete', designPressBytes('rerunHistorian'), { ...designPress('rerunHistorian'), press: 2 }]);
	});

	it('⭑ CONTROL — one re-ask in a round, in the first round and in the round after the first re-run, keeps one file each, named by its round and written byte for byte as before, and no file of a later press', async () => {
		const l = designLane(askedAgain(1, askedAgain(1, GREEN)));
		const { threw, record } = await ranOf(l);
		const read = (name: string) => (l.action(name) ? readFileSync(join(l.lane.actions, `${name}.json`), 'utf8') : null);
		expect(
			[
				threw,
				record?.end?.reason,
				read('03-design-rerunHistorian'),
				read('03-design-rerunHistorianAfterRerun'),
				existsSync(l.lane.actions) ? readdirSync(l.lane.actions).filter((f) => /-\d+\.json$/.test(f)) : null
			],
			`a single re-ask’s file was not as before, a later press’s file was written, or the run threw (its end: ${endSaid(record?.end)})`
		).toEqual([false, 'complete', designPressBytes('rerunHistorian'), designPressBytes('rerunHistorianAfterRerun'), []]);
	});

	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 4 (round 2e; the lead's check, 2026-12-08) — A THIRD PRESS, NUMBERED ON FROM WHAT THE FOLDER HOLDS:
	// `pressFile` gives a later press the first name not yet written, so the third press of one act in one round is `…-3.json`. T4 presses twice, so a
	// pick that always gave `-2` would pass it; here the third press would take the second's name, `writeOnce` would refuse it as written before, and
	// the run would end lane-error.
	it('⛔ the Historian asked again three times in one round keeps every press: the first and the second as T4 has them, the third as …-3.json, byte for byte the same act with press: 3 — and the run completes', async () => {
		const l = designLane(askedAgain(3, GREEN));
		const { record } = await ranOf(l);
		const read = (name: string) =>
			l.action(name) ? readFileSync(join(l.lane.actions, `${name}.json`), 'utf8') : null;
		const second = read('03-design-rerunHistorian-2');
		expect(
			l.only('rerunHistorian'),
			'arrangement: the hands offered the re-ask three times in one round, and the lane pressed it three times'
		).toEqual(['rerunHistorian design', 'rerunHistorian design', 'rerunHistorian design']);
		expect(
			[
				endSaid(record?.end),
				read('03-design-rerunHistorian'),
				second === null ? null : JSON.parse(second),
				read('03-design-rerunHistorian-3')
			],
			'a third press of one act in one round was not kept under a name of its own, byte for byte, or the run did not complete'
		).toEqual([
			'complete',
			designPressBytes('rerunHistorian'),
			{ ...designPress('rerunHistorian'), press: 2 },
			`${JSON.stringify({ ...designPress('rerunHistorian'), press: 3 }, null, '\t')}\n`
		]);
	});

	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 4 (round 2e; the lead's check, 2026-12-08) — THE ONE WRITER, BY CENSUS: every unit writer keeps its
	// press through `keepPress`, so the operator calls `writeOnce` in four places alone — `keepPress`, with the file `pressFile` picked; the two
	// authoring acts' (`00-authoring-…`), which are no unit's; and the boot record — and names an action file (`actionFile`) in `pressFile` alone.
	// Seven of the eight unit writers press once a round, so a writer put back to `writeOnce(actionFile(…), actionRecordOf(…))` would pass every test
	// that presses; it reddens this.
	/**
	 * Where `sf` writes a lane file and where it names an action file, read as code: each call of `writeOnce`, by the function it sits in
	 * (`enclosingFunction`) and its first argument's text, whitespace collapsed; and each call of `actionFile`, by the function it sits in. One reader,
	 * for the operator and for its CONTROL's fixture alike.
	 */
	const laneFileWrites = (sf: ts.SourceFile) => {
		const calls = (name: string) =>
			nodes(sf, ts.isCallExpression).filter(
				(c) => ts.isIdentifier(c.expression) && c.expression.text === name
			);
		return {
			writeOnce: calls('writeOnce').map((c) => [
				enclosingFunction(c) ?? 'no function',
				c.arguments[0] === undefined ? '' : flat(sf, c.arguments[0])
			]),
			actionFile: calls('actionFile').map((c) => enclosingFunction(c) ?? 'no function')
		};
	};

	it('⛔ the one writer, by census: the operator calls writeOnce in four places alone — keepPress’s file, the two authoring acts’ and the boot record’s — and actionFile in pressFile alone', () => {
		expect(
			laneFileWrites(parsed(OPERATOR)),
			'a lane file is written, or an action file named, somewhere other than the one writer'
		).toEqual({
			writeOnce: [
				['keepPress', 'file'],
				['authorThePwa', "join(lane.actions, '00-authoring-acceptAgentCandidate.json')"],
				['authorThePwa', 'join(lane.actions, `00-authoring-${act}.json`)'],
				['runTheLane', 'lane.boot']
			],
			actionFile: ['pressFile', 'pressFile']
		});
	});

	it('⭑ CONTROL — the census’s own reader lists a unit writer that writes its action file itself: a fixture’s writeOnce(actionFile(…), actionRecordOf(…)) for Begin & Execute is read as that call, in its function', () => {
		const fixture = ts.createSourceFile(
			'fixture.ts',
			[
				'export async function runTheLane(lane: unknown, unit: unknown): Promise<void> {',
				'\tconst beginExecute = async (outcome: unknown): Promise<void> => {',
				"\t\twriteOnce(actionFile(lane, unit, 'beginExecute'), actionRecordOf(unit, 'beginExecute', outcome));",
				'\t};',
				'\tawait beginExecute(null);',
				'}'
			].join('\n'),
			ts.ScriptTarget.Latest,
			true
		);
		expect(
			laneFileWrites(fixture),
			'the census’s reader did not list a unit writer’s own write of its action file'
		).toEqual({
			writeOnce: [['beginExecute', "actionFile(lane, unit, 'beginExecute')"]],
			actionFile: ['beginExecute']
		});
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3, round 3, step 1b — design D79, "The lane" (`REG-D-166` (6), (7); `REG-F-644`; the lead's §8.71 ruling 54 and
// §8.88 ruling 81 (1)) — RULING 54'S ORDER WHERE IT BITES: before each press `pressCheck` checks the person's step on the snapshot it reads, "before any limit is
// read" (`phase7-operator.ts`, the comment above `pressCheck`), so a person's step reached while its phase's limit is refused there is a pause, never the
// limit's end. The stop test (its `it(` at 2799) reaches its person's step far from the limit, so a check that read the phase's limit first and returned only
// a refusal (`if (unit !== root) { const c = limitCheck(…); if (!c.allowed) return c; }` above the person's check) passes it, and round 3's step 1 found no
// test that tells the two apart. Here the refusal is staged through `prior`, as the D16 test stages its own (its `it(` at 3571): the prior lets Requirements,
// a MODEL leaf, through exactly at the limit, its whole press counted (D16), and its press records one call, so the next phase's check, its whole press
// counted again, stands one call past the limit. Design is that phase, a HUMAN leaf, as in the stop test's store (`Script.discharges`). The same store with
// Design's type declaring MODEL ends at the limit before Design, its check refused one call past it: the limit the test stages bites there.
describe('⭐⭐ L17c-3 (D79; the lead’s §8.71 ruling 54 and §8.88 ruling 81 (1)) — ruling 54’s order where it bites: a person’s step reached while its phase’s limit is refused there', () => {
	it('⭐ ruling 81 (1), the order of ruling 54: PAID — a person’s step reached while its phase’s limit is refused there is checked first: the run ends paused for the person, the step named, never at the limit; the step neither pressed, nor its limit read, nor its sign-off attempted; its final archive taken — where the same store, the step’s type declaring MODEL, ends at the limit before that step (D79; D8)', async () => {
		// The prior lets Requirements through exactly at the limit, its whole press counted (D16), and its press records one call: so Design's check, its whole
		// press counted, stands one call past the limit.
		const prior = PHASE7_PAID_LIMIT - PHASE7_NEGATIVE_CONTROL_RESERVE - WHOLE_PRESS;
		const run = (designDischarge: string) =>
			laneOf({
				paid: true,
				prior,
				presses: { ...ALL_COMPLETE, requirements: { outcome: answered('success'), after: COMPLETED, calls: 1 } },
				signOffs: { root: GREEN, requirements: GREEN, design: GREEN, implementation: GREEN, 'end-to-end': GREEN },
				discharges: { root: 'HUMAN', requirements: 'MODEL', design: designDischarge, implementation: 'MODEL', 'end-to-end': 'MODEL' }
			});
		// The same store, Design's type declaring the work MODEL: the phase's limit is read at Design and refuses it, so the run ends at the limit before Design.
		const model = run('MODEL');
		const atTheLimit = await model.run();
		expect(
			[model.only('beginExecute'), atTheLimit.units[2]!.beginExecute, atTheLimit.units[2]!.limitCheck, atTheLimit.end?.reason],
			'arrangement: the same store, Design’s type declaring MODEL, did not end at the limit before Design, its check refused one call past the limit'
		).toEqual([
			['beginExecute requirements'],
			null,
			{ prior, recorded: 1, reserve: 4, ahead: WHOLE_PRESS, counted: COUNTED_PRESS, total: PHASE7_PAID_LIMIT + 1, limit: PHASE7_PAID_LIMIT, allowed: false },
			'paid-limit'
		]);

		const l = run('HUMAN');
		const record = await l.run();
		expect([l.only('beginExecute'), record.order?.pressed], 'the person’s step was pressed, or a unit past it').toEqual([['beginExecute requirements'], ['requirements']]);
		expect(record.units[1], 'Requirements was not pressed and signed off as in the same store with Design’s type declaring MODEL').toEqual(atTheLimit.units[1]);
		expect([record.end?.reason, record.end?.detail, l.written().end?.reason], 'the run did not end paused for the person, the step named: the phase’s limit was read before the person’s check').toEqual([
			'paused-for-person',
			`${titleOf('design')}: a person’s step, its type declaring the work HUMAN: not pressed by the lane (D79)`,
			'paused-for-person'
		]);
		expect(
			record.units.flatMap((u) => [u.limitCheck, u.signOff?.limitCheck ?? null]).filter((c) => c !== null && !c.allowed),
			'a limit check the run recorded refused its act: the run met the limit'
		).toEqual([]);
		const design = record.units[2]!;
		expect([design.beginExecute, design.limitCheck, design.signOff], 'the person’s step was pressed, its limit read, or its sign-off attempted').toEqual([null, null, null]);
		expect(l.archives.map((a) => a.name), 'the final archive was not taken, or a unit past the stop was archived').toEqual(['02-requirements', '06-final']);
	});
});

describe('⭐ L17c-4b ruling 129 — private and shareable inherited wait evidence', () => {
	it.each([
		{ kind: 'plain text', reason: 'private wait reason: completion shape failed' },
		{
			kind: 'host path',
			reason: 'private wait reason: synthetic ' + ['C:', 'Users', 'fixture-operator', 'secret.txt'].join('\\')
		},
		{ kind: 'no reason', reason: null }
	])('records the latest matching inherited wait reason privately with $kind', async ({ reason }) => {
		const waiting = (id: string, aggregateId: string, stepId: string, waitReason: string | null) => ({
			eventId: id,
			eventType: 'ExecutionStepWaiting',
			aggregateType: 'EXECUTION_PLAN',
			aggregateId,
			payload: { stepId, ...(waitReason === null ? {} : { waitReason }) }
		});
		const activePlan = 'pln_pwu_design';
		const activeStep = 'step_pwu_design_1';
		const offers = { rerunReview: false, rerunWork: true, abandon: true };
		const lane = continuationLane([], {
			paidPrior: 0,
			script: {
				initialStates: { requirements: SATISFIED, design: WAITING, implementation: SATISFIED, 'end-to-end': SATISFIED },
				refusedReviews: { design: 1 },
				presses: {},
				recoveries: { design: { offers, acts: {} } },
				inheritedRoundRows: {
					...CONTINUED_EVENT_PREFIX,
					events: [
						...CONTINUED_EVENT_PREFIX.events,
						waiting('evt_old_match', activePlan, activeStep, 'older matched reason'),
						waiting('evt_latest_match', activePlan, activeStep, reason),
						waiting('evt_wrong_step', activePlan, 'step_other', 'do not use this other step'),
						waiting('evt_wrong_plan', 'pln_other', activeStep, 'do not use this other plan')
					]
				}
			}
		});
		const result = await lane.run();
		const stored = lane.written();
		const unit = stored.units.find(({ unitId }) => unitId === 'pwu_design');
		expect(unit?.inheritedWait).toEqual({ reason, offers });
		expect(lane.only('recoveryOffers ')).toEqual(['recoveryOffers design']);
		expect(lane.only('rerunWork ', 'rerunReview ', 'abandonPwu ')).toEqual([]);
		expect(result.end?.reason).toBe('withheld');

		const { report } = buildRunReport(
			{ objects: [], events: [], content: null },
			{ run: stored, boot: undefined, actions: [], archives: [], archiveRead: FINAL_ARCHIVE, posts: [], problems: [] },
			{ accountNames: ['fixture-operator'] }
		);
		const pointer = 'The stored wait reason is in the lane’s record (lane/run.json)';
		const safe = {
			slug: 'design',
			title: titleOf('design'),
			reason: 'Inherited active execution is WAITING for the operator. Offered recovery: re-run the work, abandon the unit.' +
				(reason === null ? '' : ' ' + pointer)
		};
		expect(report.run.withheld).toContainEqual(safe);
		const markdown = renderMarkdown(report);
		expect(markdown).toContain(safe.reason);
		expect(markdown.includes(pointer)).toBe(reason !== null);
		for (const text of [JSON.stringify(report), markdown]) {
			expect(text).not.toContain('private wait reason');
			expect(text).not.toContain('older matched reason');
			expect(text).not.toContain('do not use this other');
			expect(scanText(text, 'synthetic report', ['fixture-operator'])).toEqual([]);
		}
	});
});
