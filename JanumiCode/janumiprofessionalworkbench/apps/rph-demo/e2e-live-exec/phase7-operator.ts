// ⭐ `JAN-EXEC` Phase 7 `P7-2` — THE OPERATOR'S HANDS IN THE RUN'S LANE, THE RUN'S ORDER, AND WHAT THE LANE WRITES DOWN
// (`docs/_working/DESIGN-the-live-end-to-end-run.md` §6 P7-2, D3, D4, D5, D8, D11).
//
// `phase7.live.ts` runs the run; this holds what it does with its hands, in what order, and what it records, so that
// `verif/phase7-live-spec.test.ts` drives each rule with no browser and no model:
//   · THE BOOT (D3) — the inherited `JPWB_*`, `RPH_*` and `PI_*` variables, the config's overlay, the node version, and
//     the reviewer's READINESS: `devin --version` and `devin models list`, run as the product runs devin, each bounded,
//     the configured model required in the list, no model called — and every reason the run may not go on, at once;
//   · THE ACTS on the Undertaking page — Begin & Execute, Record Assurance, Mark Satisfied — the gate's
//     (`e2e/phase7-five-unit.e2e.ts`) restated for a lane where a press can take hours and a refusal must not end the run:
//     each waits on its own action's response, BOUNDED, and keeps its status and raw body (D5);
//   · THE RUN'S ORDER (`runTheLane`; D4, D5, D8, D11) — ~~the root, then each phase only after the one before has
//     answered, the limit before each phase ⭐ and each sign-off (`E12F` F2), a press with no answer ending the run, then
//     the sign-offs, the root last, and the final archive; dry, no phase at all, and the root's sign-off alone (D11), ⭐
//     rehearsed up to the reviewer call and never pressed (`E12F` F1, `REG-D-112` (b)).~~ ⭐⭐ `JAN-EXEC` Phase 7, package M
//     (`REG-D-135` (2); design D6, D7): ONLY WHAT THE PAGE OFFERS, ONE UNIT AT A TIME — the page offers Begin & Execute where
//     the engine would start the unit, every unit it waits for accepted — the first in the tree's order when it offers
//     several; each unit's execution, its recovery by the run plan's rule, then its sign-off, BEFORE the next press; a unit
//     never offered recorded not started, with the page's reason; a loop ending the run before any press
//     (`order-unresolvable`); the limit before every press; the final archive. So the root, which waits for its children,
//     runs LAST. Dry, nothing is pressed: the first unit the page offers is a model's. ⭑ It lived in the spec until
//     round 2's fix pass, where nothing could drive it: a dry run that never pressed the root, and a phase past its
//     allowance that started the next beside it, both passed every test. It runs here on HANDS the spec builds from
//     the page, so verif drives it on hands of its own;
//   · the store's reads after every act, each through a FRESH request context (`REG-F-540`, `REG-F-501`); the limit
//     (D8); and every POST the page sends (D5), because the stores keep accepted acts only.
// ⛔ NOTHING HERE IMPORTS `e2e/support/phase7-pwa.ts`: its imports carry no extension, which verif's NodeNext program
// refuses (driven, 2026-10-09). So the spec hands the acts the two helpers of it they need — a unit's row (~~`unitRow`~~ ⭐
// `unitRowById`, `REG-D-112`: by the unit's id, a title may repeat) and the envelope's decoder (`actionFields`) — and each
// sibling here is named WITH its extension, as `run-folder.ts` does.
// ⚠ AND IT TAKES NO `test`: the spec takes Playwright's own, and this lane stipulates nothing.
import { execFile } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
	errors,
	expect,
	request as apiRequest,
	type APIRequestContext,
	type Locator,
	type Page,
	type Request,
	type Response
} from '@playwright/test';
import type { EngineSnapshot, ObjectRow } from '../e2e/support/harness.js';
import {
	PHASE7_PWA,
	PRODUCT_BRIEF,
	promptMarkers,
	type Phase7TypeDeclaration
} from '../../../scripts/phase7/pwa-content.js';
// ⭐ E3 — half B's request, the order its units are read in, the floor's dispositions, and the candidate checks (C1-C4).
import { candidateChecks, type CandidateChecks } from '../../../scripts/phase7/candidate-checks.js';
import {
	readVerifiedContinuationBoot,
	type VerifiedContinuationBoot
} from '../../../scripts/phase7/continuation-custody.js';
import {
	acceptedState,
	AUTHORING_FLOOR_POLICIES,
	correlationsOf,
	dependenciesOf,
	floorDispositions,
	PHASE7_HALF_B_REQUEST,
	slugOf,
	TURN_SETTLED,
	unitsInTreeOrder,
	type FloorDisposition,
	type TreeUnit
} from '../../../scripts/phase7/half-b.js';
// ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72 (`REG-D-166` (1)) — the supersession links' resolver: the lane reads the CURRENT composition
// through it — its tree, what each unit waits for, its upstream check, and the units a replacement proposed after the run began.
import {
	effectiveDependencyIds,
	effectiveParentId,
	isCurrentUnit,
	replacementCandidates,
	replacementReach,
	successorLinkOf,
	type ReachUnit
} from '@janumipwb/rph-projections';
import {
	archiveName,
	FINAL_ARCHIVE,
	PHASE7_ARCHIVE_UNITS,
	reviewerCalls,
	type ArchiveUnit
} from '../../../scripts/phase7/run-archive.js';
import {
	AUTHOR_MODEL_VARIABLE,
	AUTHORING_REVIEW_ALLOWANCE_VARIABLE,
	CONTINUED_VARIABLE,
	CONTINUE_FROM_VARIABLE,
	LANE_BUDGET,
	laneKeysRefusal,
	phase7Half,
	phase7AuthoringAllowanceMs,
	phase7AuthoringReviewAllowance,
	// ⭐⭐ L17b2 (D82; ruling 20, as §16 restates it) — what the round's assurance stage and the Historian asked again count.
	PHASE7_ASSURANCE_STAGE_REVIEWER_CALLS,
	phase7HalfBAuthoringTimeoutMs,
	phase7HalfBTestTimeoutMs,
	PHASE7_CANDIDATE_POLL_MS,
	PHASE7_DECLARED_POLICIES_PER_UNIT,
	PHASE7_HISTORIAN_AGAIN_REVIEWER_CALLS,
	// ⭐⭐ L17b2 (D82; §18) — the loop's press bounds, from the Historian's time bound the boot recorded.
	phase7AssuranceStageMs,
	phase7HistorianAgainMs,
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 38 (the lead's ruling N9 (b); `REG-F-622`) — the cap the lane holds a wait under, which the paid boot
	// holds those press bounds to.
	PHASE7_TIMEOUT_CEILING_MS,
	PHASE7_NEGATIVE_CONTROL_RESERVE,
	PHASE7_INTROSPECT_MS,
	PHASE7_PAID_LIMIT,
	PHASE7_PRIOR_CALLS_VARIABLE,
	PHASE7_RECORD_ASSURANCE_MS,
	phase7RecordAssuranceMs,
	PHASE7_SIGN_OFF_MS,
	PHASE7_UI_MS,
	PHASE7_UNIT_ALLOWANCE_MS,
	PHASE7_UNIT_REVIEWER_CALLS,
	PHASE7_REVIEWED_COMMANDS,
	// ⭐⭐ L17b2 (D82; ruling 15) — the run plan's workhorse, by this PWA's type.
	PHASE7_WORKHORSE_TYPE,
	phase7RereviewReviewerCalls,
	REVIEWER_MODEL_VARIABLE,
	wiredReviewer,
	type Phase7Half
} from './lane-config.js';
// ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — the lead's ruling 6 (C), with rulings 2 (A) and 16 — THE HISTORIAN'S TWO RULES, BY THE PRODUCT'S OWN READERS: its
// time bound's setting and reader, and devin's version's reader — so the paid boot never words either rule a second time, and the lane's press bounds read
// the bound the boot recorded.
// ⭐ L17b4 — design D93 widened to the boot (the lead's §15.5 (a), (b); `REG-D-198`) — ~~`historianVersionRefusal`~~: the version's one reading
// (`devinVersionIn`) and the rule's one wording from what was read (`historianVersionRefusalOf`), so the boot keeps the version alone, never the reply.
import {
	HISTORIAN_CALL_MS_VARIABLE,
	devinVersionIn,
	historianCallBound,
	historianVersionRefusalOf
} from '../src/lib/server/tools/devin-historian.js';
// ⭐ L17b4 (§15.5 (a); `REG-D-198`) — the one definition a failed readiness call is recorded by: its kind and names, never devin's words.
import { devinFailureKindAndNames } from '../src/lib/server/tools/devin-reviewer.js';
// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3 — design D79 (the lead's §8.71 rulings 53 and 54) — A PERSON'S STEP, by the one predicate the page will read too
// (package L17c-7): a unit whose type declares the work HUMAN, which no current unit has as its parent, is never pressed (`pressCheck`). ⚠ A pure module:
// it loads no engine.
import { isPersonStep } from '../src/lib/server/execution/person-step.js';
import type { NoActionCase } from '../src/lib/server/execution/loop-rule.js';
import { RERUN_REJECTED_WORK } from '../src/lib/server/execution/rejected-rerun.js';
import { REPLACE_REACHED_WORK } from '../src/lib/server/execution/send-back.js';

// ── THE BOUNDS THE LANE'S OWN ACTS WAIT ──────────────────────────────────────────────────────────────────────────────
// ⛔ THIS LANE SETS NO ACTION TIMEOUT, so every wait without one runs to the test's: ~~43~~ ~~85~~ ~~103~~ ~~108.7~~ ~~116.6~~ ⭐ 424.2 hours
// (`lane-config.ts`: 1,527,240 s — restated at L17b2, the lead's §33 (1): the figure here was three sums old). Each
// act below that calls no model is bounded here, as an allowance, and Begin & Execute by `PHASE7_UNIT_ALLOWANCE_MS`.

// ⭐ `P76F-C` C8 — the UI's bound and a sign-off act's are DEFINED in `lane-config.ts` now, so the spec's timeout counts every
// ~~act~~ ⛔ `P76F-D` D4: ~~every PHASE AND RECOVERY act~~ ⭐ L17b2 (the lead's §31 (2), §33 (1)) — the root's run and each phase's, the limit's
// reads, each phase's one recovery, the sign-offs and the final screenshot and read, each by the bound it waits (`PHASE7_TEST_TIMEOUT_MS`), and NO
// round of D82's loop, nor any D71 re-run: the spend limit bounds those, by calls, not by time (`lane-config.ts` says so) — the setup's acts only
// within an allowance their bounds pass (`PHASE7_SETUP_MS`); re-exported here, where each act names it.
// ⭐ L17c-2b (design D106; `REG-F-677`) — the spend limit bounds those as `lane-config.ts` says, since each press of the stage or of the re-ask
// adds one ask the round's rule counts, or is not answered with success, which ends the round (`loopPress`).
export { PHASE7_SIGN_OFF_MS, PHASE7_UI_MS };
/** One readiness call (`devin --version`, `devin models list`). */
export const READINESS_CALL_MS = 120_000;
/** One read of the server's dump, which carries the whole event log — ⭐ `P76F-C` C8: `lane-config.ts`'s, by reference. */
export const INTROSPECT_MS = PHASE7_INTROSPECT_MS;

/**
 * The Undertaking of §3.2's PWA, as the lane creates it for both halves, and the gate's half-B rehearsal too
 * (`e2e/phase7-half-b.e2e.ts`). ~~Its objective reaches no prompt (`REG-F-510`).~~ ⭐⭐ `JAN-EXEC` Phase 7, package L7 — design
 * D61 (`REG-D-151` (1)): its objective is the product brief, verbatim (`PRODUCT_BRIEF`), which every unit's instruction now
 * states with its intended product, `wordfreq`. ⚠ Half A's units, whose prompts carry the brief already, read it twice (D61).
 */
export const PHASE7_UNDERTAKING = {
	name: 'wordfreq realization',
	objective: PRODUCT_BRIEF,
	product: 'wordfreq'
} as const;

/** Strings in code-unit order: the same on every host and locale. */
const byCodeUnit = (a: string, b: string): number => Number(a > b) - Number(a < b);
const str = (v: unknown): string => (typeof v === 'string' ? v : '');

// ── THE BOOT RECORD (D3) ─────────────────────────────────────────────────────────────────────────────────────────────

/** The prefixes of the variables the boot record keeps. ⭑ `PI_` because Pi reads its own (`PI_CODING_AGENT_DIR`). */
export const INHERITED_PREFIXES = ['JPWB_', 'RPH_', 'PI_'] as const;

/** A variable whose NAME says it holds a secret: the boot record keeps its length, never its value. */
const SECRET_NAME = /KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL/i;

/**
 * Every variable of `env` the boot record keeps, by name. ⚠ The prefix is matched in ANY case: on Windows a variable is
 * found by any spelling of its name, so `jpwb_agent` reaches the server as `JPWB_AGENT` would. ⛔ A value whose name
 * says it is a secret is kept as its length: the record outlives the run, and no variable the server reads is one.
 */
export function inheritedVariables(
	env: Readonly<Record<string, string | undefined>>
): Record<string, string> {
	return Object.fromEntries(
		Object.entries(env)
			.filter(
				(entry): entry is [string, string] =>
					entry[1] !== undefined &&
					INHERITED_PREFIXES.some((prefix) => entry[0].toUpperCase().startsWith(prefix))
			)
			.sort(([a], [b]) => byCodeUnit(a, b))
			.map(([name, value]) => [
				name,
				SECRET_NAME.test(name) ? `(withheld: ${value.length} characters)` : value
			])
	);
}

/**
 * What the config lays over the operator's shell for the server (`playwright.live-exec.config.ts`, `webServer.env`).
 * ⭐ R3-C — `PI_OFFLINE` among it (the lead's delegated decision of 2026-10-16, registered as REG-D-114 (19)), so the
 * boot records whether the config ran the server's Pi offline.
 * ⭐⭐ `JAN-EXEC` Phase 7, package O — D26 (design revision 3; `l2-facts.md`) — AND THE AUTHORING REVIEW'S ALLOWANCE, which the
 * config spreads over the server for a paid half-B run (`phase7AuthoringReviewAllowanceEnv`), in the config's own order, before
 * `PI_OFFLINE`: so the boot records what the server was handed, and refuses a paid half-B boot handed another than the
 * computed one (`bootOf`).
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — the lead's ruling 6 (C), with ruling 16 (§15.3 (7)) — AND THE HISTORIAN'S TIME BOUND, which the config passes
 * through from the operator's shell (`JPWB_HISTORIAN_CALL_MS`), in the config's own order, after `JPWB_DEMO_DB`: so the boot reads the bound as the server
 * is handed it — refusing a paid run whose server could not run its Historian (`historianRefusals`) — and the lane computes the loop's press bounds from
 * the bound the boot recorded.
 */
export const OVERLAY_KEYS = [
	'RPH_DEMO_MODE',
	'JPWB_HARNESS',
	'JPWB_SEED',
	'JPWB_DEMO_DB',
	HISTORIAN_CALL_MS_VARIABLE,
	AUTHORING_REVIEW_ALLOWANCE_VARIABLE,
	'PI_OFFLINE'
] as const;
export type Overlay = Readonly<Record<(typeof OVERLAY_KEYS)[number], string | null>>;

/** The overlay, read from the config's `webServer.env` as this worker loaded it; null where it sets nothing. */
export function overlayOf(serverEnv: Readonly<Record<string, string>> | undefined): Overlay {
	return Object.fromEntries(OVERLAY_KEYS.map((key) => [key, serverEnv?.[key] ?? null])) as Overlay;
}

/**
 * ⭐ D8 — the reviewer calls spent before this run (P7-3a's), as the operator gives them: a non-negative integer, or
 * why it is not one. Required of a paid run only.
 */
export function priorReviewerCalls(
	env: Readonly<Record<string, string | undefined>>
): number | string {
	const given = env[PHASE7_PRIOR_CALLS_VARIABLE];
	const trimmed = given?.trim() ?? '';
	if (/^(?:0|[1-9]\d*)$/.test(trimmed) && Number.isSafeInteger(Number(trimmed)))
		return Number(trimmed);
	return (
		`${PHASE7_PRIOR_CALLS_VARIABLE}=${JSON.stringify(given ?? null)} is not a non-negative integer. A paid run counts ` +
		`the reviewer calls spent before it (P7-3a's) against the sponsor's limit of ${PHASE7_PAID_LIMIT} (design §6 ` +
		'P7-2 D8; REG-D-102 (4)): set it to that count, 0 if none were spent.'
	);
}

/**
 * One program run: its exit code, or null when it never exited by itself, ~~with why~~ and what its run threw. ⛔ L17b4 (design D93 widened to the boot;
 * the lead's §15.5 (a); `REG-D-198`): held in memory for the readiness to read, NEVER kept — the boot record keeps what the readiness decides by alone
 * (`ReadinessCall`).
 */
export interface ProgramRun {
	readonly exitCode: number | null;
	readonly stdout: string;
	readonly stderr: string;
	// ~~/** Why it has no exit code: it could not start, or it outlasted its bound and was killed. */~~ ~~`readonly failure: string | null;`~~, its words
	// execFile's own where it could not start — the program's path, and devin's stderr after it.
	/** What its run threw (execFile's error) where it did not exit 0, read by its kind alone (`devinFailureKindAndNames`); null where it exited 0. */
	readonly error: unknown;
}

/** Runs `program` with `args`, bounded by `timeoutMs`. Injected, so verif drives the readiness check with no devin. */
export type ProgramRunner = (
	program: string,
	args: readonly string[],
	timeoutMs: number
) => Promise<ProgramRun>;

/**
 * ⭐ A program run as the product runs devin (`src/lib/server/tools/devin-reviewer.ts`, `devinPrint`): `execFile`, no
 * shell, the same buffer, the window hidden — so a devin the product could not start, this cannot start either.
 */
export const execFileRunner: ProgramRunner = (program, args, timeoutMs) =>
	new Promise((resolve) => {
		execFile(
			program,
			[...args],
			{ timeout: timeoutMs, maxBuffer: 16 * 1024 * 1024, windowsHide: true },
			(error, stdout, stderr) => {
				const ran = { stdout: String(stdout), stderr: String(stderr) };
				// ~~`if (error === null) return resolve({ exitCode: 0, ...ran, failure: null });`~~
				if (error === null) return resolve({ exitCode: 0, ...ran, error: null });
				// A program that exited carries its exit code; one that never started, or was killed, carries none.
				const code = (error as { code?: unknown }).code;
				// ⭐ L17b4 (§15.5 (a); `REG-D-198`) — ~~`if (typeof code === 'number') return resolve({ exitCode: code, ...ran, failure: null });`~~ ~~`const killed =
				// (error as { killed?: boolean }).killed === true;`~~ ~~`resolve({ exitCode: null, ...ran, failure: killed ? `killed after ${timeoutMs} ms: it did
				// not finish within its bound` : error.message });`~~ — execFile's message names the program's own path and holds its stderr: what the run threw
				// is handed on whole, and read by its kind alone.
				resolve({ exitCode: typeof code === 'number' ? code : null, ...ran, error });
			}
		);
	});

/** The program the product runs as devin when nothing replaces it — and this lane refuses a replacement (`REG-F-441`). */
export const DEVIN_PROGRAM = 'devin';

/** A terminal colour code: an escape, `[`, its parameters and its letter. */
const COLOUR_CODE = new RegExp(String.raw`${String.fromCodePoint(27)}\[[0-9;]*[A-Za-z]`, 'g');

/**
 * Does `listing` — `devin models list`'s output — name `model`, as a whole id? ⚠ A WHOLE id: `glm-5-3-flash-max` is not
 * listed by `glm-5-3-flash-max-preview`. Colour codes are dropped first, though `execFile` hands a CLI no terminal.
 * ⚠ The listing's layout was never seen here — no devin is run outside the operator's own runs — so this asks only that
 * the id stand whole among the characters an id is made of.
 */
export function modelListed(listing: string, model: string): boolean {
	const id = model.trim();
	if (id === '') return false;
	return listing
		.replace(COLOUR_CODE, '')
		.split(/[^A-Za-z0-9._/:-]+/)
		.includes(id);
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b4 — design D93 widened to the lane's boot (the lead's §15.5 (a); `L4C-A01`; `REG-D-198`, the sponsor's "Mend in
 * L17b4") — ONE READINESS CALL, AS THE BOOT RECORD KEEPS IT: what the readiness check decides by, and NO WORD OF devin's OUTPUT. ⛔ Before, the record kept
 * each call's whole stdout and stderr, on success too: `devin --version` and `devin models list`, unmeasured here, may print devin's login banner, which
 * names the user's e-mail address.
 */
export interface ReadinessCall {
	/** Its exit code; null where it never exited by itself. */
	readonly exitCode: number | null;
	/** For a call that did not exit 0: its kind and names, by the one definition (`devinFailureKindAndNames`), at the readiness call's own bound. */
	readonly failure: string | null;
	/** The length of each output, in characters: so an empty listing can be told from one that was read. */
	readonly stdoutLength: number;
	readonly stderrLength: number;
}

/**
 * ⭐ D3 — devin's readiness, as the boot record keeps it. ⭐ L17b4 (§15.5 (a)) — ~~`readonly devinVersion: ProgramRun;`~~ ~~`readonly modelsList: ProgramRun &
 * { … }`~~: each call as `ReadinessCall` keeps it, with the version read (its `<n>.<n>.<n>`, by the one reading, `devinVersionIn`, or none) and whether the
 * configured model is listed.
 */
export interface Readiness {
	readonly devinVersion: ReadinessCall & { readonly version: string | null };
	readonly modelsList: ReadinessCall & { readonly configuredModel: string; readonly listed: boolean };
}

/** ⭐ L17b4 (§15.5 (a)) — one readiness call as the record keeps it: its exit code, a failure's kind and names at the call's own bound, its outputs' lengths. */
function readinessCallOf(p: ProgramRun): ReadinessCall {
	return {
		exitCode: p.exitCode,
		// Where a runner hands no error, its exit code is the error's own, as execFile's error carries it.
		failure: p.exitCode === 0 ? null : devinFailureKindAndNames(p.error ?? { code: p.exitCode }, READINESS_CALL_MS),
		stdoutLength: p.stdout.length,
		stderrLength: p.stderr.length
	};
}

/** ⭐ D3 — devin's readiness: its version, and the model list holding the configured model. No model is called. */
export async function reviewerReadiness(
	model: string,
	run: ProgramRunner = execFileRunner
): Promise<Readiness> {
	const devinVersion = await run(DEVIN_PROGRAM, ['--version'], READINESS_CALL_MS);
	const list = await run(DEVIN_PROGRAM, ['models', 'list'], READINESS_CALL_MS);
	// ⭐ L17b4 (§15.5 (a); `REG-D-198`) — ~~`devinVersion,`~~ ~~`modelsList: { ...list, configuredModel: model, listed: … }`~~: each output read here, in
	// memory, and kept as what it decides by alone.
	return {
		devinVersion: {
			...readinessCallOf(devinVersion),
			version: devinVersion.exitCode === 0 ? (devinVersionIn(devinVersion.stdout) ?? null) : null
		},
		modelsList: {
			...readinessCallOf(list),
			configuredModel: model,
			listed: list.exitCode === 0 && modelListed(list.stdout, model)
		}
	};
}

/** ⭐ L17b4 (§15.5 (a)) — where the operator is sent to see what the boot record does not keep: the call itself, run by hand. */
const runItYourself = (what: string, of: string): string => `(lane/boot.json keeps no word of ${of}: run \`${what}\` yourself to see it)`;

/** Why the readiness check refuses the run, one line each; none when devin is ready. */
export function readinessRefusals(r: Readiness): string[] {
	// ⭐ L17b4 (§15.5 (a); `REG-D-198`) — ~~``p.exitCode === 0 ? [] : [`\`${what}\` ${p.failure ?? 'exited ' + String(p.exitCode)}`]``~~: a failed call is
	// refused by its kind and names alone, the operator told to run it to see its words.
	const ran = (what: string, p: ReadinessCall) =>
		p.exitCode === 0 ? [] : [`\`${what}\` ${p.failure ?? `exited ${String(p.exitCode)}`} ${runItYourself(what, 'its output')}`];
	return [
		...ran(`${DEVIN_PROGRAM} --version`, r.devinVersion),
		...ran(`${DEVIN_PROGRAM} models list`, r.modelsList),
		...(r.modelsList.exitCode === 0 && !r.modelsList.listed
			? [
					`\`${DEVIN_PROGRAM} models list\` does not list ${JSON.stringify(r.modelsList.configuredModel)}, the ` +
						`model ${REVIEWER_MODEL_VARIABLE.devin} configures: the account offers no such model, or it is ` +
						// ⭐ L17b4 (§15.5 (a)) — ~~`'spelt otherwise (its output is in lane/boot.json)'`~~: the record keeps no word of the listing.
						`spelt otherwise ${runItYourself(`${DEVIN_PROGRAM} models list`, 'the listing')}`
				]
			: [])
	];
}

/**
 * ⭐ D3 — the reviewer this run is readied for: devin and its configured model, or why not. ⚠ A RULE OF THIS SPEC: the
 * design's readiness check is devin's (§6 P7-2 D3), and the run is measured with the selected reviewer, devin
 * (~~`REG-D-084`~~ ⭐ `REG-D-119`, `REG-D-102`), so another wired tool is refused here rather than run unready.
 */
export function reviewerUnderTest(
	env: Readonly<Record<string, string | undefined>>
): { readonly model: string } | { readonly refusal: string } {
	const tool = wiredReviewer(env.JPWB_ASSURANCE_TOOL);
	if (tool !== 'devin')
		return {
			refusal:
				`JPWB_ASSURANCE_TOOL=${JSON.stringify(env.JPWB_ASSURANCE_TOOL ?? null)} is refused by a rule of THIS SPEC: its ` +
				'readiness check is devin’s (design §6 P7-2 D3), and Phase 7 is measured with the selected reviewer, devin ' +
				'(REG-D-119, REG-D-102).'
		};
	const model = env[REVIEWER_MODEL_VARIABLE[tool]]?.trim();
	return model ? { model } : { refusal: `${REVIEWER_MODEL_VARIABLE[tool]} is not set.` };
}

/** `lane/boot.json`: what the run starts from (D3). */
export interface BootRecord {
	readonly startedAt: string;
	readonly mode: 'dry' | 'paid';
	/**
	 * ⭐ E3 (C1) — the half the run is: `A`, §3.2's PWA typed by the operator; `B`, the live agent authors it. null when
	 * `JPWB_PHASE7_HALF` names no half this lane knows, which the boot refuses. ⚠ Absent from a record written before E3,
	 * which is half A's.
	 */
	readonly half?: Phase7Half | null;
	/** ⭐ E3 (C3) — the author's model as configured (`JPWB_AGENT_MODEL`), trimmed; null when unset. Required in half B. */
	readonly authorModel?: string | null;
	readonly node: string;
	readonly inherited: Record<string, string>;
	readonly overlay: Overlay;
	readonly readiness: Readiness | null;
	readonly priorReviewerCalls: number | string;
	readonly refusals: readonly string[];
	/** D80: the verified inherited identities, event and exchange cutoffs, and actual preparation revision. */
	readonly continuation?: VerifiedContinuationBoot;
}

export interface Boot {
	readonly record: BootRecord;
	/** Why the run may not go on, one each, all at once; none when it may. */
	readonly refusals: readonly string[];
	/** The reviewer calls spent before the run (D8): a number whenever a paid run is not refused. */
	readonly prior: number | string;
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package O — D26 (design revision 3; `l2-facts.md`; the lead's decision, flagged for the sponsor) — WHY A
 * PAID HALF-B BOOT MAY NOT GO ON FOR THE ALLOWANCE ITS SERVER WAS HANDED: one that is not the allowance this run computes
 * (`phase7AuthoringReviewAllowance`: the limit less the calls spent before the run and the negative control's reserve), none
 * included. ⛔ Send's check counts the COMPUTED allowance (`authorThePwa`), so a server handed another — a config changed, or one
 * that read the shell otherwise — would bound the authoring review by a figure the check never counted. ⚠ Half A, the dry run,
 * and a paid run whose prior calls cannot be read (refused already, the config handing it none to count) are not asked here.
 */
function allowanceRefusal(
	paid: boolean,
	half: Phase7Half | undefined,
	prior: number | string,
	handed: string | null
): string[] {
	if (!paid || half !== 'B' || typeof prior !== 'number') return [];
	const computed = String(phase7AuthoringReviewAllowance(prior));
	if (handed === computed) return [];
	const handedAs =
		handed === null
			? `no ${AUTHORING_REVIEW_ALLOWANCE_VARIABLE}`
			: `${AUTHORING_REVIEW_ALLOWANCE_VARIABLE}=${JSON.stringify(handed)}`;
	return [
		`the server was handed ${handedAs}, ` +
			`not the ${computed} this paid half-B run computes — the limit of ${PHASE7_PAID_LIMIT} less the ${prior} calls spent ` +
			`before the run and the negative control’s ${PHASE7_NEGATIVE_CONTROL_RESERVE} (REG-F-580; design D20, D26): Send’s check ` +
			'counts the computed allowance, so a server handed another would bound the authoring review by a figure that check ' +
			'never counted'
	];
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — the lead's ruling 6 (C), with rulings 2 (A) and 16 (§15.3 (7), accepted at §16; §18 (6)) — WHY A PAID RUN MAY
 * NOT GO ON FOR ITS JUDGE: the Historian, which judges a unit its declared reviews reject (D73, D86), could not run in it — and a paid run that cannot run
 * its judge must not find that out at its first rejection. ~~Each refusal names~~ ⭐ Each of its first two refusals names what was found, in the product's
 * own words, read by the product's own readers (`src/lib/server/tools/devin-historian.ts`), never a second wording of either rule:
 *   · its time bound as the server was handed it (the overlay's `JPWB_HISTORIAN_CALL_MS`, required, with no default) not one the product takes
 *     (`historianCallBound`: unset — `HISTORIAN_BOUND_UNSET`, "its time bound is not set: design D84 measures it" — not a positive whole number of
 *     milliseconds, or above Node's largest timer);
 *   · devin's version, as the readiness read it, not the one whose tools were measured (~~`historianVersionRefusal`~~ ⭐ `historianVersionRefusalOf`, L17b4
 *     §15.5 (b), from the version the record keeps and the reply's length — naming both versions, or the reply's length where it holds none) — read only
 *     where `devin --version` exited 0: one that failed is refused once, by the readiness, naming that failure, never a second time (§18 (6)).
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 38 (the lead's rulings C6 (a) and N9 (b), 2026-12-08; `REG-F-670`; `REG-F-622`) — and a third, the lane's
 * own rule, worded here: a time bound the product takes whose wait the lane would arm past its cap (`stageWaitPastTheCap`), refused once, naming the
 * value as handed, the round's stage's wait and the cap. One the product does not take is refused once, by the first, and never by this.
 * ⚠ A reviewer that is not devin is refused at every boot already (`reviewerUnderTest`). A dry run is refused for none of these: it makes no paid call.
 */
function historianRefusals(paid: boolean, overlay: Overlay, readiness: Readiness | null): string[] {
	if (!paid) return [];
	const handed = overlay[HISTORIAN_CALL_MS_VARIABLE];
	const bound = historianCallBound({ [HISTORIAN_CALL_MS_VARIABLE]: handed ?? undefined });
	// ⛔ §18 (6) — read only where `devin --version` ran: one that failed is refused once, by the readiness, naming that failure — never a second time, for
	// a version it never read.
	// ⭐ L17b4 (the lead's §15.5 (a), (b); `REG-D-198`) — ~~`historianVersionRefusal(readiness.devinVersion.stdout)`~~: the record keeps no reply, so the rule is
	// worded from what it keeps — the version read, and the reply's length — by the one wording the Historian's call words it by.
	const version =
		readiness === null || readiness.devinVersion.exitCode !== 0
			? undefined
			: historianVersionRefusalOf({ version: readiness.devinVersion.version ?? undefined, length: readiness.devinVersion.stdoutLength });
	const cannot = 'the Historian could not run in this paid run, so a unit its declared reviews reject could not be judged (L17b2 ruling 6 (C)): ';
	const handedAs = handed === null ? `no ${HISTORIAN_CALL_MS_VARIABLE}` : `${HISTORIAN_CALL_MS_VARIABLE}=${JSON.stringify(handed)}`;
	// ⭐⭐ L17c-1 — row 38 — read only where the product takes the bound: the lane's waits are computed from that bound alone.
	const stageWait = bound.ok ? stageWaitPastTheCap(bound.ms) : null;
	return [
		...(bound.ok ? [] : [`${cannot}the server was handed ${handedAs} — ${bound.why}`]),
		...(stageWait === null
			? []
			: [
					`${cannot}the server was handed ${handedAs} — the lane would wait ${stageWait} ms for the round’s assurance stage (phase7AssuranceStageMs), ` +
						`past the cap of ${PHASE7_TIMEOUT_CEILING_MS} ms it holds a wait under (PHASE7_TIMEOUT_CEILING_MS), one second below Node’s largest timer, ` +
						'past which a timer is set to 1 ms and fires at once (REG-F-622; REG-F-670)'
				]),
		...(version === undefined ? [] : [`${cannot}${version}`])
	];
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 38 (the lead's rulings C6 (a) and N9 (b), 2026-12-08; `REG-F-670`; `REG-F-622`) — THE ROUND'S STAGE'S WAIT
 * FOR A HISTORIAN TIME BOUND `ms` THE PRODUCT TAKES, WHERE A WAIT THE LANE ARMS FOR THE HISTORIAN WOULD PASS ITS CAP; null where neither would. Each wait
 * is the lane's own, by the one definition it waits by (`loopRound`): the round's assurance stage's, `phase7AssuranceStageMs`, and the Historian asked
 * again's, `phase7HistorianAgainMs` — so the waits and this check share one definition each. The cap is `PHASE7_TIMEOUT_CEILING_MS`, the one the lane
 * holds its timeout under (`REG-F-622`). The stage's wait is the longer by those definitions — the writer's call and a second helper turn beside the
 * re-ask's terms — so where either passes the cap, it does, and it is the wait the refusal names. ⚠ The check holds only where a wait is armed with no
 * further term (design D82, as amended 2026-12-08).
 */
function stageWaitPastTheCap(ms: number): number | null {
	const stage = phase7AssuranceStageMs(ms);
	return stage > PHASE7_TIMEOUT_CEILING_MS || phase7HistorianAgainMs(ms) > PHASE7_TIMEOUT_CEILING_MS
		? stage
		: null;
}

/**
 * ⭐ D3 — THE BOOT: what the run starts from, and every reason it may not go on. ⛔ Each refusal is the run's, and
 * none is left to the run to find later: the lane's keys (`laneKeysRefusal`), the reviewer this spec readies, devin's
 * readiness, a paid run's prior calls (D8), a server whose store is not the run folder's, and a store the server did
 * not make there (§6 P7-2: "The spec asserts that `<dir>/demo.sqlite` exists"). D80 also requires the inherited
 * boundary for a continuation. ⭑ `run` is injected, so verif boots with no devin.
 */
export async function bootOf(b: {
	readonly paid: boolean;
	readonly env: Readonly<Record<string, string | undefined>>;
	/** The config's `webServer.env`, as this worker loaded it. */
	readonly serverEnv: Readonly<Record<string, string>> | undefined;
	/** `<RUN>/demo.sqlite`: where the server must keep its store. */
	readonly store: string;
	readonly run?: ProgramRunner;
}): Promise<Boot> {
	const overlay = overlayOf(b.serverEnv);
	const reviewer = reviewerUnderTest(b.env);
	const readiness = 'model' in reviewer ? await reviewerReadiness(reviewer.model, b.run) : null;
	const prior = priorReviewerCalls(b.env);
	const keys = laneKeysRefusal(b.env);
	const continued = b.env[CONTINUED_VARIABLE] === '1' || b.env[CONTINUE_FROM_VARIABLE] !== undefined;
	let continuation: BootRecord['continuation'];
	const continuationRefusals: string[] = [];
	if (continued) {
		try {
			continuation = readVerifiedContinuationBoot(dirname(b.store), 'prepared');
			if (continuation === undefined) continuationRefusals.push('the continued run has no verified inherited boundary');
		} catch (error) {
			continuationRefusals.push(`the continued run's inherited boundary could not be verified: ${String(error)}`);
		}
	}
	const refusals = [
		...continuationRefusals,
		...(keys === undefined ? [] : [keys]),
		...('refusal' in reviewer ? [reviewer.refusal] : []),
		...(readiness === null ? [] : readinessRefusals(readiness)),
		// ⭐⭐ L17b2 — ruling 6 (C) — A PAID RUN WHOSE HISTORIAN COULD NOT RUN: refused here, before any paid call.
		...historianRefusals(b.paid, overlay, readiness),
		...(b.paid && typeof prior === 'string' ? [prior] : []),
		// ⭐⭐ Package O — D26 — A PAID HALF-B SERVER HANDED ANOTHER AUTHORING-REVIEW ALLOWANCE THAN THE ONE THIS RUN COMPUTES.
		...(continued
			? []
			: allowanceRefusal(b.paid, phase7Half(b.env), prior, overlay[AUTHORING_REVIEW_ALLOWANCE_VARIABLE])),
		...(overlay.JPWB_DEMO_DB === b.store
			? []
			: [
					`the server keeps its store at ${String(overlay.JPWB_DEMO_DB)}, not in the run folder, at ${b.store}`
				]),
		...(existsSync(b.store)
			? []
			: [`${b.store} does not exist: the server made no store in the run folder`])
	];
	return {
		record: {
			startedAt: new Date().toISOString(),
			mode: b.paid ? 'paid' : 'dry',
			half: phase7Half(b.env) ?? null,
			authorModel: (b.env[AUTHOR_MODEL_VARIABLE] ?? '').trim() || null,
			node: process.version,
			inherited: inheritedVariables(b.env),
			overlay,
			readiness,
			priorReviewerCalls: prior,
			refusals,
			...(continuation === undefined ? {} : { continuation })
		},
		refusals,
		prior
	};
}

// ── THE LANE'S OWN FILES ─────────────────────────────────────────────────────────────────────────────────────────────

/** `<RUN>/lane/` and what the spec writes there — and nowhere else: the server owns the rest of the run folder. */
export interface LanePaths {
	readonly lane: string;
	readonly boot: string;
	readonly run: string;
	readonly posts: string;
	readonly actions: string;
	readonly archive: string;
	readonly screenshots: string;
}

export function lanePaths(runFolder: string): LanePaths {
	const lane = join(runFolder, 'lane');
	return {
		lane,
		boot: join(lane, 'boot.json'),
		run: join(lane, 'run.json'),
		posts: join(lane, 'posts.jsonl'),
		actions: join(lane, 'actions'),
		archive: join(lane, 'archive'),
		screenshots: join(lane, 'screenshots')
	};
}

/** Make the lane's folders. ⛔ A lane that already holds a boot record is refused: a run folder serves one run (D2). */
export function openLane(runFolder: string): LanePaths {
	const paths = lanePaths(runFolder);
	if (existsSync(paths.boot))
		throw new Error(
			`refused: ${paths.boot} already exists — this run folder has served a run, and a run folder serves one (design §6 P7-2 D2)`
		);
	for (const folder of [paths.lane, paths.actions, paths.archive, paths.screenshots])
		mkdirSync(folder, { recursive: true });
	return paths;
}

const json = (value: unknown): string => `${JSON.stringify(value, null, '\t')}\n`;

/** Write a lane file once: one that exists is refused. */
export function writeOnce(file: string, value: unknown): void {
	writeFileSync(file, json(value), { flag: 'wx' });
}

/** The run record is written again after every unit, so a run cut off mid-way still leaves what it had reached. */
export function writeRunRecord(paths: LanePaths, record: RunRecord): void {
	writeFileSync(paths.run, json(record));
}

/** `lane/actions/<NN>-<slug>-<action>.json`. */
export const actionFile = (paths: LanePaths, unit: ArchiveUnit, action: string): string =>
	join(paths.actions, `${archiveName(unit.order, unit.slug)}-${action}.json`);

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 4 (`REG-F-677`, as restated 2026-11-21: "the lane keeps each press it pays for"; the lead's decision,
 * `l17c/l17c-facts.md` §7.1 (1)) — WHERE ONE PRESS OF AN ACT ON A UNIT IS KEPT, PICKED BEFORE IT IS WRITTEN: the first name not yet written in the
 * actions folder, in order — the plain name (`actionFile`), then `<NN>-<slug>-<action>-2.json`, `-3`, and so on — and the press's number, null for the
 * plain name. `action` carries its round's suffix (`roundSuffix`), so a press is numbered among the presses of one act in one round on one unit. The
 * name rests on what the folder holds, never on what the lane remembers: a lane started over a folder that already holds presses (D79's continued run)
 * numbers on from them. ⛔ Never picked by catching `EEXIST`: `writeOnce` still refuses a file written before, so a name taken between the pick and the
 * write is refused, never written over. Every unit writer keeps its press through it (`keepPress`).
 */
export function pressFile(
	paths: LanePaths,
	unit: ArchiveUnit,
	action: string
): { readonly file: string; readonly press: number | null } {
	const plain = actionFile(paths, unit, action);
	if (!existsSync(plain)) return { file: plain, press: null };
	for (let press = 2; ; press += 1) {
		const file = actionFile(paths, unit, `${action}-${press}`);
		if (!existsSync(file)) return { file, press };
	}
}

// ── THE RUN RECORD ───────────────────────────────────────────────────────────────────────────────────────────────────

/** A unit's three axes and its plan step, as the STORE holds them (`REG-F-540`). */
export interface UnitState {
	readonly lifecycleState: string | null;
	readonly executionState: string | null;
	readonly assuranceState: string | null;
	readonly planStepState: string | null;
}

/**
 * ⭐ D8's check before a ~~phase~~ paid act: the calls spent before, those this run's store records, those held back, ⭐ and
 * what the act itself counts.
 */
export interface LimitCheck {
	readonly prior: number;
	readonly recorded: number;
	readonly reserve: number;
	/**
	 * ⭐ `E12F` F2 — before a SIGN-OFF, the act's own worst case, counted in `total`: its unit's declared policies, each a
	 * review of up to `reviewerCallsPerTry` calls (`signOffWorstCase`). ~~Absent before a phase and before the rule's re-run of
	 * a phase (`recoverByRule`), as before.~~ ⭐ ONE RULE (the lead's delegated decision of 2026-10-16, registered as
	 * REG-D-114 (14), as amended 2026-10-16) — ON EVERY CHECK, what the act itself counts: before Send the authoring floor's worst case, before half B's
	 * root a MODEL root's (none for a root that runs no model), and before a phase and the rule's re-run of one ~~their first
	 * call (`PHASE7_PHASE_FIRST_CALL`)~~ ~~⭐ their worst case (R3-B's fix round, F1): a model unit's before a phase and before
	 * the rule's re-run of its work (`PHASE7_UNIT_REVIEWER_CALLS`), a re-review's before the rule's re-run of its review
	 * (`PHASE7_REREVIEW_REVIEWER_CALLS`).~~ ~~⭐ `REG-D-114` (14), as amended 2026-10-16: before a phase, the rule's re-run of its
	 * work or of its review, and a MODEL root's press, one try's reserve (`PHASE7_TRY_RESERVE`).~~ ⭐⭐ Package L — D16
	 * (`REG-D-135` (4)): before EVERY press, its whole worst case — a phase's, the rule's re-run of its work and a MODEL root's,
	 * (3 tries + 32 command runs) × 6 (`PHASE7_UNIT_REVIEWER_CALLS`); the rule's re-run of a review, its refused reviews × 6
	 * (`phase7RereviewReviewerCalls`).
	 */
	readonly ahead: number;
	/**
	 * ⭐ `REG-D-114` (14), as amended 2026-10-16 — WHAT `ahead` COUNTED, in words (`COUNTED_AHEAD`), so the run report says what
	 * each check counted: ~~one try's reserve~~ ⭐ (package L, D16) a press's whole worst case, an act's worst case, or none.
	 */
	readonly counted: string;
	readonly total: number;
	readonly limit: number;
	readonly allowed: boolean;
}

export type EnvelopeType = 'success' | 'failure' | 'redirect' | 'error';

export interface RunUnit extends ArchiveUnit {
	/** null until the Undertaking is created and the unit read from the store. */
	unitId: string | null;
	readonly archive: string;
	/** null until pressed, and for a unit never pressed. */
	beginExecute: {
		readonly status: number | null;
		readonly envelopeType: EnvelopeType | null;
		readonly timedOutAfterMs: number | null;
		readonly requestFailure: string | null;
	} | null;
	after: UnitState | null;
	/** null for a unit never pressed. */
	stopped: boolean | null;
	/** ⭐ D5 — an earlier phase stopped, so this one ran on an upstream nothing assured; the store has no such field. */
	upstreamNotAssured: boolean | null;
	limitCheck: LimitCheck | null;
	/**
	 * ⭐ `JAN-EXEC` P7-6R R-1f — what the run plan's rule did as the operator after this phase stopped (`REG-D-105` (4)), in
	 * order: empty for a phase that did not stop, and for one whose row offered no re-run.
	 */
	recovery: RecoveryRecord[];
	signOff: SignOffRecord | null;
	/** Current store reading of a continued unit that this lane has not begun. */
	recordedState?: UnitState;
	/** The inherited active wait and the recovery choices read from its own page row. */
	inheritedWait?: { readonly reason: string | null; readonly offers: RecoveryOffers };
	/**
	 * ⭐ `JAN-EXEC` Phase 7, package M (`REG-D-135` (2); design D4, D6) — WHY THE LANE NEVER PRESSED IT, in the page's own words
	 * where the page withheld it (`not started: …`), or the run's where the run ended first; null for a unit pressed.
	 */
	notStarted: string | null;
	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72 (`REG-D-166` (1)) — THE UNIT THAT SUPERSEDED IT, where a replacement made on the page
	 * superseded it during the run, as the store links it (`discoveredUnits`); absent for a unit no replacement touched. The lane never presses it
	 * again (the page offers Begin & Execute on a PROPOSED row alone) and never waits on it (`withheldUnitsOf`): its successor carries its
	 * work.
	 */
	supersededBy?: string;
}

/** ⭐ P7-6R R-1f — one act the run plan's rule made on a stopped phase, and the unit as the STORE read it after. */
export interface RecoveryRecord {
	readonly act: RecoveryAct;
	/** The rationale typed, the run plan's rule's own (`RULE_RATIONALE`). */
	readonly rationale: string;
	/** ⭐ D8 — checked before each re-run, as between phases; null for an abandonment, which calls no model. */
	readonly limitCheck: LimitCheck | null;
	/** null when the act was not pressed — the limit stopped it, or the row did not offer it (`notPressed`). */
	readonly status: number | null;
	readonly envelopeType: EnvelopeType | null;
	readonly timedOutAfterMs: number | null;
	readonly requestFailure: string | null;
	/**
	 * null when the act was not pressed — ⭐ E12's polish — or while the store read after it has not come back: the act is kept
	 * before that read (`recoveryAct`), so a read that throws leaves it here with its bound.
	 */
	readonly after: UnitState | null;
	/**
	 * ⭐ P7-6 B3 — what the STORE says a re-run came to, read after it (`rerunReading`); null for an abandonment, for a re-run
	 * not pressed, for one with no answer (the run ends there), ⭐ and while that read has not come back.
	 */
	readonly reading: RerunReading | null;
	/** ⭐ P7-6 B3 — the server's refusal, in its own words, of an act it answered with anything but success; else null. */
	readonly refusal: string | null;
	/** ⭐ P7-6 B3 — why the act was not pressed: the limit (D8), or a row that did not offer it; null when it was. */
	readonly notPressed: string | null;
}

/**
 * ⭐⭐ P7-6 B3 (the fix round) — WHAT A RE-RUN CAME TO, READ FROM THE STORE, never from its envelope (`REG-F-540`):
 *   · `recovered` — a new plan B, its step and the unit SUCCEEDED;
 *   · `refused-again` — a new plan B whose step WAITS, the unit WAITING: the review refused the re-run as it refused the
 *     first (RD5), and only this is "a re-run that is refused again" (`REG-D-105` (4)) — the one reading the rule abandons;
 *   · `not-made` — NO new plan: the server refused the press before dispatching anything (a missing rationale, RD7 unable
 *     to rebuild, the reviewer's preflight), so no re-run was made, and the unit waits as it did;
 *   · `stopped-otherwise` — a new plan B, the unit not waiting: R-2's stops (an executor try that did not run, a refused
 *     evidence join, a floor that threw), for which the page offers no choice, abandonment's field included.
 */
export type RerunReading = 'recovered' | 'refused-again' | 'not-made' | 'stopped-otherwise';

/**
 * ⭑ `request-failed` — ~~a Begin & Execute whose request failed in transit (round 2's fix pass; `pressFormAction`)~~ ⭐ E12's
 * polish (the confirm's EndReason finding) — ~~ANY ACT THE LANE PRESSES~~ ⭐ E12's polish (fix3's F2): ANY ACT THE LANE
 * PRESSES THROUGH `pressFormAction`, each a form action of the Undertaking page, whose request failed in transit, and ⭑
 * `allowance-exceeded`, any that gave no answer within its bound: both are `unansweredEnd`'s, for a Begin & Execute (round 2's
 * fix pass; `pressFormAction`), a recovery act the rule pressed (P7-6R R-1f), and a sign-off act — Record Assurance, the rule's
 * re-run of the declared reviews, Mark Satisfied (E12's re-review F1) — and a throw after one keeps its reason. ⚠ The
 * set-up's presses (`setUp`) are plain clicks, not pressed through `pressFormAction`: a request of theirs that fails in
 * transit never ends a run `request-failed`.
 */
export type EndReason =
	| 'complete'
	| 'dry-run-stop'
	| 'paid-limit'
	| 'allowance-exceeded'
	| 'request-failed'
	| 'refused-at-boot'
	| 'lane-error'
	/**
	 * ⭐ E3 (C1) — half B's authoring stopped short of a published PWA: the turn left no candidate, or one the floor did
	 * not assure; the acceptance, or a designer act after it, was refused; or the PWA did not read PUBLISHED. Nothing can
	 * run after it. ⚠ A RESULT, recorded with the server's own words — and still not the end a paid run was meant to reach.
	 */
	| 'authoring-stopped'
	/**
	 * ⭐ R4 (the lead's round-4 item 2) — paid, half B's root has a type the lane cannot find or read (`typeUnreadableOf`):
	 * whether its press runs a model, and so what the limit must count before it, cannot be decided, so it is never pressed.
	 * ⚠ A RESULT, recorded with why — and not the end a paid run was meant to reach.
	 */
	| 'root-type-unreadable'
	/**
	 * ⭐ `JAN-EXEC` Phase 7, package M (`REG-D-135` (2); design D5) — a unit sits in a LOOP of what units wait for: no unit of it
	 * can ever start, and the page names the loop. The run ends here, after the authoring archive and before ANY press. ⛔ It
	 * never falls back to the tree's order. ⚠ A RESULT, recorded with the page's words.
	 */
	| 'order-unresolvable'
	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package O (design D24, revision 3; the lead's decision, flagged for the sponsor) — the lane pressed
	 * everything the page offered, and the run still holds a unit never pressed, the page having never offered it Begin & Execute,
	 * or a unit pressed whose sign-off was never attempted (`withheldUnitsOf`). Each is named in the end's detail, with the page's
	 * reason. ⛔ Package M's lane ended such a run `complete`: it broke out of its loop when the page offered nothing more, so a
	 * paid run that never offered its root read as complete. ⚠ A RESULT, recorded with the page's words — and not the end a paid
	 * run was meant to reach (`laneVerdict`).
	 */
	| 'withheld'
	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3 — design D79 and D82's P7-3 (`REG-D-166` (6), (7); the lead's §8.71 rulings 52 and 54) — THE RUN PAUSED FOR
	 * THE PERSON: before a person's step — a unit whose type declares the work HUMAN and which no current unit has as its parent, which the lane never
	 * presses (`isPersonStep`, read in `pressCheck`) — or where the round's loop presses nothing more (`paused`): the sponsor decides, or the way back is
	 * the person's choice and no single candidate is of the workhorse's type. The end's detail names the unit and what is asked of the person, and the
	 * final archive is taken. ⚠ AN ENDING THE RUN PLAN ALLOWS (D82): a paid run's verdict holds nothing for it (`laneVerdict`; ruling 55).
	 */
	| 'paused-for-person';

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package M (`REG-D-135` (2); design D6) — THE ORDER, AS THE RUN RECORDS IT: what each unit waits for,
 * as instantiation recorded it, and the order the lane pressed in. The run report reads the press order from here.
 */
export interface LaneOrder {
	/** Each unit's dependency units, by slug — by id where the run holds no unit of that id — read from the store. */
	readonly dependencies: Readonly<Record<string, readonly string[]>>;
	/** The units pressed, by slug, in the order the lane pressed them. */
	readonly pressed: string[];
}

export interface RunRecord {
	readonly mode: 'dry' | 'paid';
	/** ⭐ E3 (C1) — the half this run is; absent from a record written before E3, which is half A's. */
	readonly half?: Phase7Half;
	/** D80: this lane started from the existing composition in the inherited store. */
	readonly continued?: true;
	/** ⭐ E3 (C2) — §3.2's five in fresh half A. Read from the store in fresh half B and on continuation. */
	units: RunUnit[];
	/** ⭐ E3 (C1, C4) — what the authoring half did and found; null in half A and on continuation. */
	authoring?: AuthoringRecord | null;
	/** The dry-run count must be zero (D1). A continuation counts the exchanges since 00-inherited (D80). */
	dryRun: { readonly modelExchanges: number } | null;
	/** null while the run is under way. */
	end: { readonly reason: EndReason; readonly at: string; readonly detail?: string } | null;
	/** What the lane could not do and went on without — a screenshot, say — one line each. */
	readonly problems: string[];
	/** ⭐ Package M (D6) — the order: null until the units are read; absent from a record written before package M. */
	order?: LaneOrder | null;
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package M (`REG-D-135` (2); design D3, D6) — WHAT THE PAGE OFFERS ON A UNIT'S ROW: Begin & Execute, or
 * why not — the page's reason and its kinds (`waiting`, `abandoned`, `unknown`, ~~`unproduced`,~~ `loop`; ⛔ package O, D21: an
 * input no unit produces is expected from outside and withholds nothing), which the load reads
 * from the rule the engine's refusal reads. A row of a unit that is not PROPOSED offers neither: not offered, no reason.
 */
export interface StartOffer {
	readonly offered: boolean;
	readonly reason: string | null;
	readonly kinds: readonly string[];
}

/** The page's words before a withheld unit's reason (`+page.svelte`, `start-withheld`). */
const WITHHELD_PREFIX = 'Not startable yet: ';

/** ⭐ Package M (D6) — what the row in `row` offers, read and never pressed. */
export async function startOfferOf(row: Locator): Promise<StartOffer> {
	await row.waitFor({ timeout: PHASE7_UI_MS });
	if ((await row.getByRole('button', { name: 'Begin & Execute', exact: true }).count()) > 0)
		return { offered: true, reason: null, kinds: [] };
	const withheld = row.getByTestId('start-withheld');
	if ((await withheld.count()) === 0) return { offered: false, reason: null, kinds: [] };
	const text = (await withheld.innerText({ timeout: PHASE7_UI_MS })).trim();
	const kinds = ((await withheld.getAttribute('data-withheld', { timeout: PHASE7_UI_MS })) ?? '')
		.split(' ')
		.filter((k) => k !== '');
	const reason = (text.startsWith(WITHHELD_PREFIX) ? text.slice(WITHHELD_PREFIX.length) : text).replace(/\.$/, '');
	return { offered: false, reason, kinds };
}

/**
 * ⭐ Package M (D6) — WHY A UNIT THE PAGE OFFERS IS NOT PRESSED IN A DRY RUN. Under D7 the root, which runs no model, waits for
 * its children and runs last, and every unit the page offers before it is a model's — so a dry run presses no unit at all.
 */
export const DRY_PRESS_NOT_REACHED =
	'not pressed in a dry run: a dry run calls no model, and the first unit the page offers runs one — the root, which runs none, waits for its children (REG-D-112 (b); REG-D-135 (2)); the page was loaded afresh, the row read and Begin & Execute found on it';

/** ⭐ Package M (D4, D6) — a unit the page never offered: not started, with the page's own reason. */
export const notStartedBecause = (o: StartOffer | undefined): string => {
	if (o?.reason !== null && o?.reason !== undefined) return `not started: ${o.reason}`;
	return o?.offered === true
		? 'not started: offered, and the run ended before it was pressed'
		: 'not started: its row offered no Begin & Execute';
};

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package O — D24 (design revision 3) — WHAT A RUN THAT ENDED ITS PRESSES STILL HOLDS UNDONE, one line per
 * unit, in the run's order: each unit never pressed, with the page's reason as the lane recorded it (`notStarted`); each pressed
 * unit whose sign-off was never attempted — its Record Assurance never pressed — and why. Empty when every unit was pressed and
 * its sign-off attempted: the one run `complete` may name. ⚠ An ATTEMPT, never an acceptance: a sign-off pressed and refused
 * counts as attempted, and the units that wait for that unit are then never offered, and named here.
 */
export function withheldUnitsOf(record: Pick<RunRecord, 'units'>): string[] {
	return record.units.flatMap((u) => {
		// ⭐⭐ Package L17a — D72 — a unit a replacement superseded is never waited on: its successor carries its work.
		if (u.supersededBy !== undefined || acceptedState(u.recordedState?.lifecycleState ?? '')) return [];
		if (u.beginExecute === null) return [`${u.title} — ${u.notStarted ?? 'not started: never pressed'}`];
		if ((u.signOff?.recordAssurance ?? null) !== null) return [];
		const why =
			u.stopped === true
				? 'it stopped, and the lane presses no sign-off of a unit that stopped'
				: 'its row offered no Record Assurance';
		return [`${u.title} — pressed, and its sign-off never attempted: ${why}`];
	});
}

/** The run record's units before anything is pressed. */
export function unpressed(units: readonly ArchiveUnit[]): RunUnit[] {
	return units.map((u) => ({
		...u,
		unitId: null,
		archive: archiveName(u.order, u.slug),
		beginExecute: null,
		after: null,
		stopped: null,
		upstreamNotAssured: null,
		limitCheck: null,
		recovery: [],
		signOff: null,
		notStarted: null
	}));
}

/** New lane records for units whose identities the store already holds. */
function unpressedTree(units: readonly TreeUnit[]): RunUnit[] {
	return unpressed(units.map(({ order, slug, title }) => ({ order, slug, title }))).map((unit, index) => ({
		...unit,
		unitId: units[index]!.unitId
	}));
}

/**
 * ⭐ D8 — before each phase: prior + recorded + reserve must total UNDER the sponsor's limit (`REG-D-102` (4)). ⭐ `E12F` F2 —
 * and before each sign-off, and before the rule's re-run of its declared reviews, with that act's own worst case (`ahead`)
 * counted too: since E2 Record Assurance asks the reviewer for one review per declared policy (`REG-D-110` (3)), so a
 * sign-off is a paid act the limit must see before it is pressed.
 * ⭐⭐ ONE RULE FOR EVERY CHECK THE LANE MAKES (the lead's delegated decision of 2026-10-16, registered as REG-D-114 (14)):
 * the calls spent before, those the store records, those held back AND WHAT THE ACT ITSELF COUNTS (`ahead`) must total AT
 * MOST the limit — the lane may reach it, and never pass it by what it counts. ⛔ Two rules stood, one per package: this
 * function let an act through only UNDER the limit, so a sign-off whose worst case brought the total exactly to the limit
 * was held back, while E3's `limitCheckAhead`, before half B's Send and its root's press (`REG-D-112`, E3's review finding
 * 2), let such an act through; its callers call this one now. ~~⚠ Before a phase, and the rule's re-run of one, the act
 * counts its first call only (`PHASE7_PHASE_FIRST_CALL`): D8 never counted a phase's worst case, so a phase let through may
 * still spend past the limit.~~ ~~⭐ R3-B's fix round, F1 — before a phase, and before the rule's re-run of one, the act
 * counts its WORST CASE too, as every other check does: a model unit's before a phase and before a re-run of its work
 * (`PHASE7_UNIT_REVIEWER_CALLS`), a re-review's before a re-run of its review (`PHASE7_REREVIEW_REVIEWER_CALLS`). ⛔ It
 * counted their first call only, so a phase let through with one call left could spend up to 139 past the limit.~~
 * ~~⭐⭐ `REG-D-114` (14), AS AMENDED 2026-10-16 — before a phase, the rule's re-run of its work or of its review, and a MODEL
 * root's press, the act counts ONE TRY'S RESERVE (`PHASE7_TRY_RESERVE`), D8's own rule: the lane checks again before every
 * later press. ⛔ Their whole worst case would refuse every phase once about 306 calls are spent ⭐ (at the limit of 450;
 * ~~at today's 600, once 456 are: 600, less the 4 held back and the phase's 140~~ ~~⭐ at today's 650, once 506 are: 650,
 * less the 4 held back and the phase's 140, P6 package L, F1; `REG-D-120` Q15~~ ~~⭐ at today's 800, once 656 are: 800, less
 * the 4 held back and the phase's 140, package Q, F5; `REG-D-123` Q26~~ ~~⭐ at today's 900, once 756 are: 900, less the 4
 * held back and the phase's 140, the review in parts, package C, B6; `REG-D-126` Q32~~ ⭐ at today's 1000, once 856 are: 1000,
 * less the 4 held back and the phase's 140, the review in parts, package I, B8b; `REG-D-131` Q37). ⚠ So a phase's own spend
 * can carry the total past the limit, for nothing checks it during the press; the run report says so. A sign-off and the
 * rule's re-run of its declared reviews still count their worst case, and Send the authoring floor's.~~ ⭐ And the check
 * records what it counted, in words (`counted`, `COUNTED_AHEAD`).
 * ⭐⭐ `JAN-EXEC` Phase 7, package L — D16 (`REG-D-135` (4), Q44; design D16) — THE SPONSOR'S RULING REPLACES THE ONE TRY'S RESERVE:
 * before EACH press the lane counts that press's WHOLE worst case — a phase's Begin & Execute, the rule's re-run of its work and
 * a MODEL root's press, (3 tries + 32 command runs) × 6 = 210; the rule's re-run of a review, the refused reviews it re-runs × 6;
 * a sign-off and the rule's re-run of its declared reviews, the declared reviews × 6; Send, the authoring floor's worst case at
 * 6 calls a review — with the negative control's 4 held back in each. Reaching the limit is allowed; passing it is refused~~, so
 * the recorded exchanges cannot pass it~~ ⭐ by what is counted. ⛔ The struck sentences above, that a phase's own spend can carry
 * the total past the limit, held of the one try's reserve, and hold no longer. ~~⚠ Package L's check, finding 1 — SAVE SEND'S
 * COUNT, WHICH IS NOT A BOUND: before Send no candidate exists, so `authorThePwa` counts the floor for the types anticipated
 * (`PHASE7_AUTHORING_ANTICIPATED_PARTS`), and a turn that stages more spends its floor's reviews inside the Send press, where
 * nothing is checked — `AuthoringRecord.inventoryCheck` says so after, and refuses nothing. The report's caveat states it.~~
 * ⭐⭐ Package L2 — D20 (`REG-F-580`; `REG-D-135` (4)) — AND SEND'S COUNT IS A BOUND NOW: `authorThePwa` counts the allowance the
 * lane hands the authoring review (`phase7AuthoringReviewAllowance`), which every round of the authoring floor reserves its
 * worst case against before its first reviewer call, so the Send press cannot spend past what its check counted.
 */
export function limitCheck(prior: number, recorded: number, ahead: number, counted: string): LimitCheck {
	const total = prior + recorded + PHASE7_NEGATIVE_CONTROL_RESERVE + ahead;
	return {
		prior,
		recorded,
		reserve: PHASE7_NEGATIVE_CONTROL_RESERVE,
		ahead,
		counted,
		total,
		limit: PHASE7_PAID_LIMIT,
		allowed: total <= PHASE7_PAID_LIMIT
	};
}

/**
 * ⭐ `REG-D-114` (14), as amended 2026-10-16 — WHAT EACH CHECK COUNTED AHEAD OF ITS ACT, as the record says it
 * (`LimitCheck.counted`) and the run report prints it: ~~one try's reserve before a phase, the rule's re-run of its work or of
 * its review, and a MODEL root's press~~ ⭐ (package L, D16; `REG-D-135` (4)) the press's whole worst case before a phase, the
 * rule's re-run of its work and a MODEL root's press, and the refused reviews before the rule's re-run of a review; none before
 * a root that runs no model; an act's worst case before a sign-off and
 * the rule's re-run of its declared reviews (`signOffWorstCase`), and before Send (~~`PHASE7_AUTHORING_REVIEWER_CALLS`~~ ~~⭐ the
 * review in parts, B6: `phase7AuthoringReviewerCalls`, for the inventory anticipated — and, once the turn has settled, for
 * the inventory it staged, Send's check counted again, `AuthoringRecord.inventoryCheck`~~ ⭐ package L2, D20: the allowance the
 * lane hands the authoring review, `phase7AuthoringReviewAllowance`; no inventory is counted again).
 */
export const COUNTED_AHEAD = {
	// ~~tryReserve: 'one try’s reserve',~~ ⛔ Package L — D16 (`REG-D-135` (4)): no check counts one try's reserve.
	/** ⭐ D16 — a phase's Begin & Execute, the rule's re-run of its work, a MODEL root's press: `PHASE7_UNIT_REVIEWER_CALLS`. */
	wholePress: `its whole press’s worst case, (${LANE_BUDGET.tries} tries + ${PHASE7_REVIEWED_COMMANDS} command runs) × ${LANE_BUDGET.reviewerCallsPerTry} calls`,
	/** ⭐ D16 — the rule's re-run of a stopped phase's review, its refused reviews read from the store (`refusedReviewsOf`). */
	refusedReviews: (refused: number) =>
		`its refused reviews’ worst case, ${refused} × ${LANE_BUDGET.reviewerCallsPerTry} calls`,
	/** ⭐ D16 — the same, where the store names none: every review the stopped attempt could hold (`phase7RereviewReviewerCalls`). */
	refusedReviewsUnread: `its refused reviews’ worst case — the store names none, so every review the attempt holds, (1 work product + ${PHASE7_REVIEWED_COMMANDS} command runs) × ${LANE_BUDGET.reviewerCallsPerTry} calls`,
	noModel: 'none: it runs no model',
	declaredReviews: 'its declared reviews’ worst case',
	// ~~authoringFloor: `the authoring floor’s worst case, for ${PHASE7_AUTHORING_ANTICIPATED_PARTS} anticipated types`,~~
	// ~~stagedInventory: 'the authoring floor’s worst case, for the types its turn staged'~~ ⛔ Package L2 — D20 (`REG-F-580`):
	// Send counts the allowance it hands over, and no inventory is counted again; a record made before says them as it was made.
	/** ⭐ D20 — Send: the allowance the lane hands the authoring review (`phase7AuthoringReviewAllowance`). */
	authoringAllowance: 'the allowance the lane hands the authoring review, which no round of its floor may pass',
	/**
	 * ⭐⭐ L17b2 — D82 (ruling 20, as the lead's §16 restates it) — the round's assurance stage: its reviewer calls (`PHASE7_ASSURANCE_STAGE_REVIEWER_CALLS`),
	 * and, named, the helpers' turns the limit leaves out.
	 */
	assuranceStage:
		`its ${PHASE7_ASSURANCE_STAGE_REVIEWER_CALLS} reviewer calls, the narrative writer’s one and the Historian’s one, neither repaired — the ` +
		'Hypothesizer’s turn and, on an open recurrence, the Unsticking Agent’s are Pi executor turns, which the reviewer-call limit does not count, as it ' +
		'counts no Begin & Execute’s',
	/** ⭐⭐ L17b2 — the Historian asked again: its one call (`PHASE7_HISTORIAN_AGAIN_REVIEWER_CALLS`), and, named, the Unsticking Agent's turn it can bring. */
	historianAgain:
		`its ${PHASE7_HISTORIAN_AGAIN_REVIEWER_CALLS} reviewer call, the Historian’s, never repaired — the Unsticking Agent’s turn, which a re-ask that ` +
		'records a recurrence brings, is a Pi executor turn the reviewer-call limit does not count'
} as const;

/**
 * ⭐⭐ `E12F` F2 (the E12 package review's second finding) — A SIGN-OFF'S WORST CASE, IN REVIEWER CALLS: its unit's declared
 * policies (§3.2's PWA, read by the unit's title — `PHASE7_DECLARED_POLICIES_PER_UNIT`, the most any unit carries, should a
 * title not be found), each reviewed once (`REG-D-110` (3)) in up to `LANE_BUDGET.reviewerCallsPerTry` calls — its call,
 * retry and repair. ⛔ The declared reviews at sign-off were outside the paid limit: the limit was read before each phase and
 * each re-run, and a sign-off — up to 16 calls for the design phase — was pressed with no check at all. ⚠ AN UPPER BOUND:
 * the server reviews those of the type's policies that govern the unit (`governingDeclaredPolicies`), and the rule's re-run
 * of the declared reviews only those that did not conclude — counted, before that re-run, at this same bound.
 * ⭐⭐ The merge of E12 and E3 (J1) — OR THE POLICIES THE STORE SAYS THE UNIT DECLARES (`declaredInStore`), which the lane
 * hands in for half B: its units are the agent's, so by title §3.2's PWA names none of them — or, should an agent's type
 * share a §3.2 name, another — and each was counted at the fallback of four, short for a unit that declares more.
 */
export function signOffWorstCase(unit: ArchiveUnit, declaredInStore?: readonly string[]): number {
	const declared =
		declaredInStore?.length ??
		PHASE7_PWA.types.find((t) => t.name === unit.title)?.policyIds.length ??
		PHASE7_DECLARED_POLICIES_PER_UNIT;
	return declared * LANE_BUDGET.reviewerCallsPerTry;
}

/** The strings of a stored list; nothing for anything else. */
const stringsOf = (v: unknown): string[] =>
	Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

/**
 * ⭐⭐ The merge of E12 and E3 (J1) — THE POLICIES A UNIT DECLARES, AS THE STORE HOLDS THEM: its own `assurancePolicyIds` and
 * its type's `requiredAssurancePolicyIds`, each counted once — the kernel's DECLARED half (`declaredAssurancePolicyIds`,
 * rph-domain), restated because this module imports no package of the engine. ⚠ An upper bound of what its sign-off
 * reviews: the server reviews those that also exist, are ACTIVE and admit the unit (`selectGoverningPolicies`).
 */
export function declaredPolicyIdsOf(snap: EngineSnapshot, unitId: string): readonly string[] {
	const unit = snap.pwus.find((p) => p.id === unitId);
	const type = snap.pwuTypes.find((t) => t.id === str(unit?.state.pwuTypeId));
	return [
		...new Set([
			...stringsOf(unit?.state.assurancePolicyIds),
			...stringsOf(type?.state.requiredAssurancePolicyIds)
		])
	];
}

/**
 * A unit STOPPED unless its press was accepted AND the store reads its execution and its plan step SUCCEEDED — the
 * envelope alone is not the record (`REG-F-540`).
 */
export function stoppedAfter(envelopeType: EnvelopeType | null, state: UnitState): boolean {
	return !(
		envelopeType === 'success' &&
		state.executionState === 'SUCCEEDED' &&
		state.planStepState === 'SUCCEEDED'
	);
}

/**
 * ⭐ D5 — ~~did a phase before `order` stop? The root is the phases' parent, not their upstream.~~ ⭐⭐ `JAN-EXEC` Phase 7, package
 * M (`REG-D-135` (2); design D6): IS ANY UNIT THIS ONE WAITS FOR NOT ACCEPTED, as the store reads it now — its own producers and
 * children, as instantiation recorded them (`dependencyIds`), each SATISFIED, RECOMPOSED or BASELINED or not (`acceptedState`).
 * ⛔ It read whether an EARLIER phase had stopped, any phase, so an unrelated stop marked a unit whose own producers were
 * accepted. ⚠ The engine starts a unit only when this is false, so a unit the lane pressed reads false; it is read before the
 * press, from the store, never inferred from that.
 */
export function upstreamNotAssured(snap: EngineSnapshot, unitId: string): boolean {
	const lifecycleOf = (id: string): string => str(snap.pwus.find((p) => p.id === id)?.state.workLifecycleState);
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72 (`REG-D-166` (1)) — what it waits for, read through the supersession links.
	const waitsFor = dependenciesOf(currentUnitRows(snap.pwus).filter((p) => p.id === unitId)).get(unitId) ?? [];
	return waitsFor.some((id) => !acceptedState(lifecycleOf(id)));
}

/** ⭐ Package M (D6) — what each unit waits for, by slug (by id for one the run holds no unit of), as the store recorded it. */
export function dependenciesBySlug(snap: EngineSnapshot, units: readonly RunUnit[]): Record<string, string[]> {
	const slugOf = new Map(units.map((u) => [u.unitId, u.slug]));
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72 (`REG-D-166` (1)) — as read through the supersession links: a superseded unit has none.
	const recorded = dependenciesOf(currentUnitRows(snap.pwus));
	return Object.fromEntries(
		units.map((u) => [u.slug, (recorded.get(u.unitId ?? '') ?? []).map((id) => slugOf.get(id) ?? id)])
	);
}

// ── THE STORE'S READS (`REG-F-540`) ──────────────────────────────────────────────────────────────────────────────────

/** The server's dump, as it answered and as parsed. */
export interface Dump {
	readonly text: string;
	readonly snapshot: EngineSnapshot;
}

/**
 * ⭐ READ THROUGH A FRESH REQUEST CONTEXT, disposed after: a connection pooled and left idle about 6 s can be reset by
 * the server (`REG-F-501`), and this lane retries nothing — an archive's minutes of copying would idle every pool.
 */
export async function withFreshRequest<T>(
	baseURL: string,
	act: (request: APIRequestContext) => Promise<T>
): Promise<T> {
	const request = await apiRequest.newContext({ baseURL, timeout: INTROSPECT_MS });
	try {
		return await act(request);
	} finally {
		await request.dispose();
	}
}

/** GET `/test-api/introspect`, through a fresh context: the dump's text as it answered, and parsed. */
export async function freshIntrospect(baseURL: string): Promise<Dump> {
	return withFreshRequest(baseURL, async (request) => {
		const res = await request.get('/test-api/introspect');
		const text = await res.text();
		expect(res.ok(), `introspect answered ${res.status()}`).toBe(true);
		return { text, snapshot: JSON.parse(text) as EngineSnapshot };
	});
}

/** The units of one Undertaking, by title. ⚠ Scoped HERE: the dump is unscoped by design. */
export function unitsOf(snap: EngineSnapshot, undertakingName: string): Map<string, ObjectRow> {
	const undertaking = snap.undertakings.find((u) => u.state.name === undertakingName);
	return new Map(
		snap.pwus
			.filter((p) => undertaking !== undefined && p.state.undertakingId === undertaking.id)
			.map((p) => [str(p.state.title), p])
	);
}

/** A unit's LAST plan in the store, or undefined. ⚠ A loop, not `findLast`, which verif's ES2022 program does not have. */
function lastPlanOf(snap: EngineSnapshot, unitId: string): ObjectRow | undefined {
	let plan: ObjectRow | undefined;
	for (const p of snap.executionPlans) if (p.state.workUnitId === unitId) plan = p;
	return plan;
}

/** ⭐ P7-6 B3 — the id of a unit's last plan in the store, or null: what a re-run's new plan B is told apart from. */
export const planIdOf = (snap: EngineSnapshot, unitId: string): string | null =>
	lastPlanOf(snap, unitId)?.id ?? null;

/** A unit's axes and its plan step, from the store; null where it holds none. */
export function unitStateOf(snap: EngineSnapshot, unitId: string): UnitState {
	const unit = snap.pwus.find((p) => p.id === unitId);
	// Its LAST plan, and that plan's last step: each Begin & Execute mints one plan of one step, and each re-run one more
	// (P7-6R RD5), the plan it superseded left with its step cancelled.
	const plan = lastPlanOf(snap, unitId);
	const steps = (plan?.state.steps as { stepState?: unknown }[] | undefined) ?? [];
	const at = (v: unknown) => str(v) || null;
	return {
		lifecycleState: at(unit?.state.workLifecycleState),
		executionState: at(unit?.state.executionState),
		assuranceState: at(unit?.state.assuranceState),
		planStepState: at(steps.at(-1)?.stepState)
	};
}

const payloadOf = (event: Record<string, unknown>): Record<string, unknown> =>
	(event.payload ?? {}) as Record<string, unknown>;

function inheritedEventCount(
	snapshot: EngineSnapshot,
	cutoff: VerifiedContinuationBoot['inheritedEventCutoff']
): number {
	if (
		cutoff === undefined ||
		!Number.isSafeInteger(cutoff.eventCount) ||
		cutoff.eventCount < 1 ||
		!cutoff.lastEventId ||
		snapshot.events[cutoff.eventCount - 1]?.eventId !== cutoff.lastEventId
	)
		throw new Error('the continued run does not show the verified inherited event boundary');
	return cutoff.eventCount;
}

/** Match the Decision's older PWU subjects to a D72 reach that was available at approval. */
function replacementTargetsAt(
	rejectingId: string,
	earlier: ReadonlySet<string>,
	units: readonly ReachUnit[]
): Set<string> | undefined {
	let targets: Set<string> | undefined;
	for (const candidate of replacementCandidates(units, rejectingId)) {
		if (!earlier.has(candidate)) continue;
		const reach = new Set(replacementReach(units, candidate));
		if (
			![...earlier].every((unit) => reach.has(unit)) ||
			[...reach].some((unit) => unit !== rejectingId && !earlier.has(unit))
		)
			continue;
		// Both matches must contain every named earlier unit. Only their inclusion
		// of the rejecting unit could differ.
		if (targets !== undefined && targets.size !== reach.size) return undefined;
		targets = reach;
	}
	return targets;
}

/** D80: only an effective current REPLAN followed by its own current D71 or D72 effect consumes the first choice. */
function hasCurrentWayBack(snapshot: EngineSnapshot, continuation: VerifiedContinuationBoot): boolean {
	const inheritedCount = inheritedEventCount(snapshot, continuation.inheritedEventCutoff);
	const pwus = new Map(snapshot.pwus.map((unit) => [unit.id, unit]));
	const scoped = new Map(
		snapshot.pwus.filter((unit) => unit.state.undertakingId === continuation.undertakingId).map((unit) => [unit.id, unit])
	);
	const reruns = new Map<string, string[]>();
	const replacements = new Map<string, { approvedAt: number; remaining: Set<string> }>();
	const proposedAt = new Map<string, number>();
	const rejectedBy = new Map<string, string[]>();
	// Ordered proposals, plans and effective links reconstruct the D72 composition
	// at approval. The snapshot still holds the write-once shape of retired PWUs.
	const planned = new Set<string>();
	const successors = new Map<string, string>();
	const successorOf = (id: string): string | undefined => successors.get(id);
	for (const [position, event] of snapshot.events.entries()) {
		const id = str(event.aggregateId);
		const payload = payloadOf(event);
		if (event.eventType === 'PwuProposed' && event.aggregateType === 'PROFESSIONAL_WORK_UNIT' && payload.pwuId === id)
			proposedAt.set(id, position);
		if (
			event.eventType === 'AssuranceAssessmentCompleted' &&
			event.aggregateType === 'ASSURANCE_ASSESSMENT' &&
			payload.assessmentId === id &&
			payload.disposition === 'REJECTED'
		)
			rejectedBy.set(id, stringsOf(payload.subjectObjectIds));
		if (event.eventType === 'ExecutionPlanProposed' && event.aggregateType === 'EXECUTION_PLAN')
			planned.add(str(payload.workUnitId));
		if (event.eventType === 'PwuSuperseded' && event.aggregateType === 'PROFESSIONAL_WORK_UNIT') {
			const successor = str(payload.supersedingWorkUnitId);
			if (successor) successors.set(id, successor);
		}
		if (position < inheritedCount) continue;
		if (event.eventType === 'DecisionEffective' && event.aggregateType === 'DECISION') {
			const option = str(payload.selectedOption);
			const subjects = stringsOf(payload.subjectObjectIds);
			if (!id || id !== payload.decisionId || payload.decisionType !== 'REPLAN') continue;
			if (option === RERUN_REJECTED_WORK && subjects.some((subject) => scoped.has(subject)))
				reruns.set(id, subjects);
			if (option === REPLACE_REACHED_WORK) {
				// D72 records the rejecting PWU first as authority, then the verdicts,
				// stage records and every other replaced PWU. Only the first may be
				// named without a matching write. Its PWU shape is write-once.
				const [rejectingId, ...otherSubjects] = subjects;
				const rejecting = scoped.get(rejectingId ?? '');
				const earlier = new Set(otherSubjects.filter((subject) => pwus.has(subject) || proposedAt.has(subject)));
				if (
					rejecting === undefined ||
					!otherSubjects.some((subject) => rejectedBy.get(subject)?.includes(rejecting.id) === true) ||
					earlier.size === 0 ||
					!proposedAt.has(rejecting.id) ||
					successors.has(rejecting.id) ||
					[...earlier].some((subject) => !scoped.has(subject) || !proposedAt.has(subject) || successors.has(subject))
				)
					continue;
				const units = [...scoped.values()]
					.filter((unit) => proposedAt.has(unit.id) && !successors.has(unit.id))
					.map((unit): ReachUnit => ({
						id: unit.id,
						parentId: effectiveParentId(str(unit.state.parentWorkUnitId) || undefined, successorOf),
						dependencyIds: effectiveDependencyIds(stringsOf(unit.state.dependencyIds), successorOf),
						started: planned.has(unit.id)
					}));
				const remaining = replacementTargetsAt(rejecting.id, earlier, units);
				if (remaining !== undefined) replacements.set(id, { approvedAt: position, remaining });
			}
		}
		if (event.aggregateType !== 'PROFESSIONAL_WORK_UNIT' || !scoped.has(id)) continue;
		if (event.eventType === 'PwuSuperseded' && payload.workLifecycleState === 'SUPERSEDED') {
			const replacement = replacements.get(str(payload.supersessionDecisionId));
			const successor = str(payload.supersedingWorkUnitId);
			const successorProposedAt = proposedAt.get(successor);
			if (
				replacement !== undefined &&
				successorProposedAt !== undefined &&
				successorProposedAt > replacement.approvedAt &&
				scoped.has(successor) &&
				replacement.remaining.delete(id) &&
				replacement.remaining.size === 0
			)
				return true;
		}
		if (
			event.eventType === 'PwuStateChanged' &&
			payload.previousState === 'UNDER_ASSURANCE' &&
			payload.newState === 'PLANNED' &&
			payload.executionState === 'PLANNED' &&
			payload.assuranceState === 'UNASSESSED'
		) {
			const support = stringsOf(payload.supportingObjectIds);
			if (support.some((decisionId) => {
				const subjects = reruns.get(decisionId);
				return subjects?.includes(id) === true &&
					support.some((verdict) => subjects.includes(verdict) && rejectedBy.get(verdict)?.includes(id) === true);
			}))
				return true;
		}
	}
	return false;
}

/** Read the latest recorded wait reason for the step the active plan still holds in WAITING. */
function activeWaitOf(snapshot: EngineSnapshot, unitId: string): { reason: string | null } | null {
	const plan = snapshot.executionPlans
		.filter((plan) => plan.state.workUnitId === unitId && plan.state.status === 'ACTIVE')
		.at(-1);
	if (plan === undefined) return null;
	const steps = (plan.state.steps as { id?: string; stepState?: string }[] | undefined) ?? [];
	const step = steps.filter((step) => step.stepState === 'WAITING').at(-1);
	if (step === undefined) return null;
	const waiting = snapshot.events
		.filter((event) =>
			event.eventType === 'ExecutionStepWaiting' &&
			event.aggregateId === plan.id &&
			step.id !== undefined &&
			payloadOf(event).stepId === step.id
		)
		.at(-1);
	return { reason: waiting === undefined ? null : str(payloadOf(waiting).waitReason) || null };
}

function inheritedWaitSummary({ rerunReview, rerunWork, abandon }: RecoveryOffers): string {
	const choices = [
		...(rerunReview ? ['re-run the review'] : []),
		...(rerunWork ? ['re-run the work'] : []),
		...(abandon ? ['abandon the unit'] : [])
	];
	return 'Inherited active execution is WAITING for the operator. ' +
		(choices.length === 0 ? 'The unit offers no recovery.' : 'Offered recovery: ' + choices.join(', ') + '.');
}

/**
 * ⭐ P7-6 B3 — what a re-run came to (`RerunReading`), from the store read after it and the unit's last plan before it.
 * ⛔ The plan decides first: with no new plan, nothing was dispatched, whatever state the unit reads.
 */
export function rerunReading(planBefore: string | null, snap: EngineSnapshot, unitId: string): RerunReading {
	const plan = planIdOf(snap, unitId);
	if (plan === null || plan === planBefore) return 'not-made';
	const s = unitStateOf(snap, unitId);
	if (s.executionState === 'SUCCEEDED' && s.planStepState === 'SUCCEEDED') return 'recovered';
	if (s.executionState === 'WAITING' && s.planStepState === 'WAITING') return 'refused-again';
	return 'stopped-otherwise';
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L — D16 (`REG-D-135` (4); design D16) — THE REFUSED REVIEWS A RE-RUN OF A STOPPED UNIT'S REVIEW
 * RE-RUNS, read from the store as the server reads it (`stopped-unit-recovery.ts` `stoppedUnitOf`, whose refusals `rerunReview`
 * re-runs): the unit's ACTIVE plan's WAITING step; its attempt — a re-review's step names its work product as its input, a
 * producer step's attempt is the one its last work product names; that attempt's work product and its command evidence; each
 * of them refused unless its latest assessment under every floor policy is SATISFIED (latest by `updatedAt`, a tie to the last
 * seen — the floor gate's rule). ⛔ `undefined` — never zero — when the store names no stopped attempt (no waiting step, or no
 * work product of it): the caller then counts every review the attempt could hold (`phase7RereviewReviewerCalls`).
 * ⭐⭐ `JAN-EXEC` Phase 7, package N's check, finding 4 (design D9, D16) — ~~that attempt's work product and its command
 * evidence~~ that attempt's work product and THE COMMAND EVIDENCE OF ITS TRY, as `stoppedUnitOf` reads it since package N: each
 * try records its own work product (RD6), so the work product's try is its place among its attempt's, and each command's
 * evidence names its try (`producingTry`); evidence naming none was joined after the loop, before package N, and is the
 * attempt's. ⛔ Every refused command evidence of the attempt was counted, an earlier try's among them, which `rerunReview`
 * never re-runs: more than D16's "refused reviews being re-run × 6".
 * ⚠ RESTATED, because this module imports no package of the engine, as `declaredPolicyIdsOf` restates the kernel's union; the
 * floor's policies are the authoring floor's three (`AUTHORING_FLOOR_POLICIES`), which `verif/phase7-half-b.test.ts` holds to
 * the product.
 */
export function refusedReviewsOf(snap: EngineSnapshot, unitId: string): number | undefined {
	const step = snap.executionPlans
		.filter((p) => p.state.workUnitId === unitId && p.state.status === 'ACTIVE')
		.flatMap((p) => (p.state.steps as Record<string, unknown>[] | undefined) ?? [])
		.find((x) => x.stepState === 'WAITING');
	if (step === undefined) return undefined;
	const attemptOf = (artifactId: string): string => str(snap.artifacts.find((a) => a.id === artifactId)?.state.producingExecutionAttemptId);
	let workProductId: string;
	if (step.stepType === 'ASSURANCE_INVOCATION')
		workProductId = str((step.inputBindings as { artifactId?: unknown }[] | undefined)?.[0]?.artifactId);
	else {
		const ofStep = snap.artifacts.filter((a) => str(a.state.producingExecutionAttemptId).startsWith(`${str(step.id)}#`));
		workProductId = ofStep.at(-1)?.id ?? '';
	}
	const attempt = workProductId === '' ? '' : attemptOf(workProductId);
	if (attempt === '') return undefined;
	const workProductTry =
		snap.artifacts.filter((a) => str(a.state.producingExecutionAttemptId) === attempt).findIndex((a) => a.id === workProductId) + 1;
	const subjects = [
		workProductId,
		...snap.evidence
			.filter((e) => {
				const ref = e.state.contentReference as { producingExecutionAttemptId?: unknown; producingTry?: unknown } | undefined;
				if (ref?.producingExecutionAttemptId !== attempt) return false;
				return typeof ref.producingTry !== 'number' || ref.producingTry === workProductTry;
			})
			.map((e) => e.id)
	];
	const satisfied = (subject: string): boolean =>
		AUTHORING_FLOOR_POLICIES.every((policy) => {
			let latest: { at: string; state: string } | undefined;
			for (const a of snap.assessments) {
				const over = (a.state.subjectObjectIds as unknown[] | undefined) ?? [];
				if (!over.includes(subject) || a.state.assurancePolicyId !== policy) continue;
				const at = str(a.state.updatedAt);
				if (latest === undefined || at >= latest.at) latest = { at, state: str(a.state.assessmentState) };
			}
			return latest?.state === 'SATISFIED';
		});
	return subjects.filter((subject) => !satisfied(subject)).length;
}

/** ⭐ D8 — the reviewer calls this run's store records: every ASSURANCE exchange, a lower bound (`run-archive.ts`). */
export const recordedReviewerCalls = (snap: EngineSnapshot): number =>
	reviewerCalls(snap, null).recorded.calls;

/**
 * The arrangement before anything runs: each type of `declared` as the designer stored it, beside the declaration —
 * the gate's `expectTheTypesTyped`, restated. ⭑ Read back from the STORE, so a form that dropped a field shows here,
 * and not hours later as a symptom.
 */
export function typesAsTyped(
	snap: EngineSnapshot,
	pwaId: string,
	declared: readonly Phase7TypeDeclaration[]
): { readonly typed: unknown[]; readonly expected: unknown[] } {
	const types = snap.pwuTypes.filter((t) => t.state.pwaId === pwaId);
	const idOf = new Map(types.map((t) => [str(t.state.name), t.id]));
	const byName = (a: { name: string }, b: { name: string }) => byCodeUnit(a.name, b.name);
	const typed = types
		.map((t) => {
			const prompt = t.state.promptTemplate as
				| {
						templateText?: string;
						status?: string;
						declaredPlaceholders?: string[];
						outputContract?: string;
				  }
				| undefined;
			const children =
				(t.state.permittedChildren as { typeId: string; cardinality: string }[] | undefined) ?? [];
			return {
				name: str(t.state.name),
				pwuKind: str(t.state.pwuKind),
				purpose: str(t.state.purpose),
				workDischarge: str(t.state.workDischarge),
				isRoot: t.state.isRoot === true,
				prompt: prompt ? `${prompt.status}: ${prompt.templateText}` : 'none',
				outputContract: prompt?.outputContract ?? 'none',
				markers: [...(prompt?.declaredPlaceholders ?? [])].sort(byCodeUnit),
				policyIds: ((t.state.requiredAssurancePolicyIds as string[] | undefined) ?? [])
					.map(String)
					.sort(byCodeUnit),
				children: children.map((c) => `${c.typeId}:${c.cardinality}`).sort(byCodeUnit)
			};
		})
		.sort(byName);
	const expected = declared
		.map((t) => ({
			name: t.name,
			pwuKind: t.pwuKind,
			purpose: t.purpose,
			workDischarge: t.workDischarge,
			isRoot: t.isRoot === true,
			prompt: t.prompt === undefined ? 'none' : `ACTIVE: ${t.prompt}`,
			outputContract: t.outputContract ?? 'none',
			markers: promptMarkers(t.prompt ?? '').sort(byCodeUnit),
			policyIds: [...t.policyIds].sort(byCodeUnit),
			children: (t.children ?? []).map((name) => `${idOf.get(name)}:M1`).sort(byCodeUnit)
		}))
		.sort(byName);
	return { typed, expected };
}

// ── THE ACTS ON THE UNDERTAKING PAGE (D5) ────────────────────────────────────────────────────────────────────────────

/** SvelteKit's answer to an enhanced form action, as `e2e/support/phase7-pwa.ts`'s `ActionEnvelope` has it. */
export interface Envelope {
	readonly type: string;
	readonly status?: number;
	readonly data?: string;
	readonly error?: unknown;
	readonly location?: unknown;
}

/** The envelope's decoder — `actionFields`, handed in by the spec (the header says why). */
export type Decode = (envelope: Envelope) => Record<string, unknown>;

/** What one press of a form action came to: as the server answered it, or that no answer came, and how. */
export interface ActionOutcome {
	readonly status: number | null;
	readonly envelopeType: EnvelopeType | null;
	readonly rawBody: string | null;
	readonly decoded: Record<string, unknown> | null;
	/** Set when no answer came within the bound: the server may still be running the act (`REG-F-535`). */
	readonly timedOutAfterMs: number | null;
	/** ⭐ Set when the request FAILED IN TRANSIT — a reset connection, a server gone — with the browser's own reason. */
	readonly requestFailure: string | null;
}

/** A press that came to no answer: nothing was received. */
const NO_ANSWER: ActionOutcome = {
	status: null,
	envelopeType: null,
	rawBody: null,
	decoded: null,
	timedOutAfterMs: null,
	requestFailure: null
};

const ENVELOPE_TYPES: readonly EnvelopeType[] = ['success', 'failure', 'redirect', 'error'];

/** The envelope a body holds, or undefined when it holds none. */
function envelopeIn(rawBody: string): Envelope | undefined {
	try {
		const parsed = JSON.parse(rawBody) as unknown;
		return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
			? (parsed as Envelope)
			: undefined;
	} catch {
		return undefined;
	}
}

/** An envelope's fields: the action's own, decoded, for an answer it returned; what SvelteKit put there otherwise. */
function fieldsOf(type: EnvelopeType, envelope: Envelope, decode: Decode): Record<string, unknown> {
	if (type === 'error') return { error: envelope.error ?? null };
	if (type === 'redirect') return { location: envelope.location ?? null };
	return decode(envelope);
}

/**
 * ⭐ A press's outcome from its HTTP status and raw body. ⛔ `res.ok()` IS NOT ACCEPTANCE: an enhanced form is answered
 * at HTTP 200 for a refusal too (`REG-F-426`), so the envelope's `type` is the action's own verdict — and a body that
 * is no envelope at all is kept, with no type.
 */
export function outcomeOf(status: number, rawBody: string, decode: Decode): ActionOutcome {
	const envelope = envelopeIn(rawBody);
	const envelopeType = ENVELOPE_TYPES.find((t) => t === envelope?.type) ?? null;
	const decoded =
		envelope === undefined || envelopeType === null
			? null
			: fieldsOf(envelopeType, envelope, decode);
	return { status, envelopeType, rawBody, decoded, timedOutAfterMs: null, requestFailure: null };
}

/** The refusal an outcome carries, in the action's own words where it gave some. */
export function refusalOf(o: ActionOutcome): string {
	if (o.timedOutAfterMs !== null) return `no answer within ${o.timedOutAfterMs} ms`;
	if (o.requestFailure !== null)
		return `no answer: the request failed in transit (${o.requestFailure})`;
	const error = o.decoded?.error;
	if (typeof error === 'string' && error !== '') return error;
	return o.rawBody ?? `HTTP ${String(o.status)}`;
}

/**
 * ⭐ Press `button` and wait for ITS action's response, within `timeoutMs` — and keep what came back: the status and
 * the raw body, whatever the envelope says. ⚠ The wait is on the response, not the click: `.click()` resolves when the
 * click is dispatched (`JAN-CRITREAD` J1-4). ⛔ A press with NO ANSWER is RETURNED, not thrown, in either of its kinds:
 * one that outlasts its bound, and one whose request FAILS IN TRANSIT. The second is RACED beside the wait, because
 * Playwright's response wait ends only on its timeout, a crash or the page closing — driven against headless Edge
 * (round 2's verification, 2026-10-09): a POST whose socket the server destroyed failed at 215 ms and was waited out
 * for its whole bound, which for Begin & Execute is 10.6 hours; raced, driven the same way (2026-10-10), it came back
 * failed in 363 ms. Either way the run's record must say which, and the server may still be running the act, so
 * nothing may be started beside it (`REG-F-535`). ⚠ The browser may send such a POST twice — Edge re-sent it once on a
 * reused connection in both drives — so the server can see a second Begin & Execute the page never asked for.
 */
export async function pressFormAction(
	page: Page,
	action: string,
	button: Locator,
	timeoutMs: number,
	decode: Decode
): Promise<ActionOutcome> {
	const url = new URL(`?/${action}`, page.url()).href;
	const ours = (r: Request) => r.url() === url && r.method() === 'POST';
	const answered = page.waitForResponse((r) => ours(r.request()), { timeout: timeoutMs });
	// ⚠ Handled at once, so a click that fails cannot leave this wait's rejection unhandled hours later.
	answered.catch(() => undefined);
	let lose: (failure: string) => void = () => undefined;
	const lost = new Promise<string>((resolve) => (lose = resolve));
	// ⚠ ITS OWN request only: any other that fails — a stray GET, another action — says nothing of this press.
	const onFailed = (r: Request) => {
		if (ours(r)) lose(r.failure()?.errorText ?? 'the request failed');
	};
	page.on('requestfailed', onFailed);
	try {
		// ⛔ THE CLICK IS NOT THE WAIT: a click that times out — its button never came — is thrown, never read as a
		// press that outlasted its allowance. ⭐ P7-6 B3 — and its bound is its own, `PHASE7_UI_MS`, never the page's default
		// alone, which the spec sets where nothing here can see it.
		await button.click({ timeout: PHASE7_UI_MS });
		const first = await Promise.race([
			answered.then((response) => ({ response })),
			lost.then((failure) => ({ failure }))
		]).catch((e: unknown) => {
			if (e instanceof errors.TimeoutError) return { timedOut: true } as const;
			throw e;
		});
		if ('timedOut' in first) return { ...NO_ANSWER, timedOutAfterMs: timeoutMs };
		if ('failure' in first) return { ...NO_ANSWER, requestFailure: first.failure };
		return outcomeOf(
			first.response.status(),
			(await first.response.body()).toString('utf8'),
			decode
		);
	} finally {
		page.off('requestfailed', onFailed);
	}
}

/**
 * ⭐ Begin & Execute on the unit in `row` — waited for up to ONE PHASE'S ALLOWANCE (D4): the root's too, though it
 * runs no model, so that every Begin & Execute is bounded the same way.
 */
export function beginExecute(page: Page, row: Locator, decode: Decode): Promise<ActionOutcome> {
	return pressFormAction(
		page,
		'beginExecute',
		row.getByRole('button', { name: 'Begin & Execute', exact: true }),
		PHASE7_UNIT_ALLOWANCE_MS,
		decode
	);
}

/**
 * ⭐ Record Assurance on the unit in `row` — or null when the row offers none: a unit that did not complete offers
 * none. ⚠ THE ROW IS WAITED FOR FIRST (round 2's fix pass): counted at once, a row the page has not drawn yet, or one an
 * `error` envelope's error page has replaced, read as "not offered" — a sign-off never pressed, which the report reads
 * as one attempted and refused (driven against headless Edge, 2026-10-09).
 */
export async function recordAssurance(
	page: Page,
	row: Locator,
	decode: Decode,
	/**
	 * ⭐ The bound the press is waited for, the lane's (`runTheLane`, `signOffLimit`; the lead's delegated decision of
	 * 2026-10-16, registered as REG-D-114 (15)): §3.2's four policies' in half A (`PHASE7_RECORD_ASSURANCE_MS`), the
	 * unit's own declared policies' in half B (`phase7RecordAssuranceMs`).
	 */
	timeoutMs: number
): Promise<ActionOutcome | null> {
	// ⭐ `E12F` F1 — the row's wait and the reading of its offer are `recordAssuranceOffered`'s, the dry run's rehearsal: so
	// what a dry run rehearses is this press's own code, up to the press.
	if (!(await recordAssuranceOffered(row))) return null;
	// ⭐⭐ `JAN-EXEC` Phase 7 completion E2 (design B8) — ~~`PHASE7_SIGN_OFF_MS`~~: the press runs a declared review of each of the
	// unit's policies now (`REG-D-110` (3)), so it is waited for up to its act AND those reviews (~~`PHASE7_RECORD_ASSURANCE_MS`~~
	// ⭐ `timeoutMs`, for the policies the lane counted).
	const assure = row.getByRole('button', { name: 'Record Assurance', exact: true });
	return pressFormAction(page, 'recordAssurance', assure, timeoutMs, decode);
}

/**
 * ⭐⭐ `E12F` F1 (`REG-D-112` (b)) — WHETHER THE UNIT'S ROW OFFERS RECORD ASSURANCE, READ AND NEVER PRESSED: the row waited
 * for first, then its button counted — `recordAssurance`'s own first steps. A dry run's sign-off stops here: the press
 * would ask a reviewer.
 */
export async function recordAssuranceOffered(row: Locator): Promise<boolean> {
	await row.waitFor({ state: 'visible', timeout: PHASE7_UI_MS });
	return (await row.getByRole('button', { name: 'Record Assurance', exact: true }).count()) > 0;
}

/**
 * ⭐⭐ `E12F` F3 (`REG-D-112` (a)) — WHETHER THE UNIT'S ROW OFFERS RE-RUNNING ITS DECLARED REVIEWS THAT DID NOT CONCLUDE, by
 * the page's own test id, the row waited for first. ⭑ The page offers exactly what the server accepts (`declaredRerunOffer`):
 * a unit left under assessment by an INCONCLUSIVE declared verdict, and none of them REJECTED.
 */
export async function declaredRerunOffered(row: Locator): Promise<boolean> {
	await row.waitFor({ state: 'visible', timeout: PHASE7_UI_MS });
	return (await row.getByTestId('rerun-declared-reviews').count()) > 0;
}

/**
 * ⭐⭐ `E12F` F3 — THE RULE'S RE-RUN OF THE UNIT'S DECLARED REVIEWS that did not conclude: its rationale typed into its own
 * field, its own button pressed, waited for as Record Assurance is — its act and a review of each of the unit's declared
 * policies (~~`PHASE7_RECORD_ASSURANCE_MS`~~ ⭐ `timeoutMs`, Record Assurance's bound as the lane gives it: the lead's
 * delegated decision of 2026-10-16, registered as REG-D-114 (15)). Each fill and click bounded by `PHASE7_UI_MS`.
 */
export async function rerunDeclared(page: Page, row: Locator, decode: Decode, timeoutMs: number): Promise<ActionOutcome> {
	await row.getByTestId('rerun-declared-rationale').fill(DECLARED_RERUN_RATIONALE, { timeout: PHASE7_UI_MS });
	return pressFormAction(
		page,
		'rerunDeclaredReviews',
		row.getByTestId('rerun-declared-reviews'),
		timeoutMs,
		decode
	);
}

/**
 * ⭐ Mark Satisfied on the unit in `row`, pressed only once Record Assurance has LEFT the row — the gate's one wait
 * (`attemptSignOff`, `e2e/phase7-five-unit.e2e.ts`): the EXECUTING row offers a Mark Satisfied of its own, so a press
 * before the re-render an accepted Record Assurance brings would be Mark Satisfied without Record Assurance, which P7-3
 * forbids. ⛔ `runTheLane` presses this only after an ACCEPTED Record Assurance ⭐ — or, `E12F` F3, after the rule's ACCEPTED
 * re-run of the declared reviews a refused one left inconclusive (`REG-D-112` (a)), whose row offers no Record Assurance.
 */
/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L16 — D71 (`REG-D-163` (2)) — WHETHER THE UNIT'S ROW OFFERS RE-RUNNING THE WORK ITS DECLARED REVIEWS
 * REJECTED, by the page's own test id, the row waited for first. ⭑ The page offers exactly what the server accepts (`rejectedRerunOffer`).
 */
export async function rejectedRerunOffered(row: Locator): Promise<boolean> {
	await row.waitFor({ state: 'visible', timeout: PHASE7_UI_MS });
	return (await row.getByTestId('rerun-rejected-work').count()) > 0;
}

/**
 * ⭐⭐ Package L16 — D71 — THE RULE'S RE-RUN OF THE WORK A UNIT'S DECLARED REVIEWS REJECTED: its rationale typed into its own field, its own
 * button pressed, waited for up to ONE PHASE'S ALLOWANCE (D4), as the rule's re-run of a stopped unit's work is (`recover`): it runs the
 * unit's work again. Each fill and click bounded by `PHASE7_UI_MS`.
 */
export async function rerunRejectedWork(
	page: Page,
	row: Locator,
	decode: Decode,
	rationale = REJECTED_RERUN_RATIONALE
): Promise<ActionOutcome> {
	await row.getByTestId('rerun-rejected-work-rationale').fill(rationale, { timeout: PHASE7_UI_MS });
	return pressFormAction(page, 'rerunRejectedWork', row.getByTestId('rerun-rejected-work'), PHASE7_UNIT_ALLOWANCE_MS, decode);
}

// ── ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — design D82 with D72, D73 and D87 (`REG-D-166` (5), (6), (8); the lead's rulings 3, 7, 14 and §16, accepting
// §15.3 (1)) — THE LOOP'S ACTS ON THE PAGE ────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Each offer is read off the unit's row by the page's own test id, the row waited for first, as D71's is; each act presses its own button. The page offers
// exactly what the server accepts: the round's rule, read from the record (`wayBackOffer`, `src/lib/server/execution/loop-rule.ts`), filters its offers.

/** ⭐⭐ L17b2 — whether the unit's row offers the round's assurance stage (`run-assurance-stage`), the row waited for first. */
export async function stageOffered(row: Locator): Promise<boolean> {
	await row.waitFor({ state: 'visible', timeout: PHASE7_UI_MS });
	return (await row.getByTestId('run-assurance-stage').count()) > 0;
}

/**
 * ⭐⭐ L17b2 — THE ROUND'S ASSURANCE STAGE: its own button pressed — it records no Decision and moves no state, so it asks no rationale — waited for up to
 * `timeoutMs`, the bound the lane computes from the boot's settings (`phase7AssuranceStageMs`). Its click bounded by `PHASE7_UI_MS`.
 */
export function runAssuranceStage(page: Page, row: Locator, decode: Decode, timeoutMs: number): Promise<ActionOutcome> {
	return pressFormAction(page, 'runAssuranceStage', row.getByTestId('run-assurance-stage'), timeoutMs, decode);
}

/** ⭐⭐ L17b2 (ruling 7) — whether the unit's row offers asking the Historian again (`ask-historian-again`), the row waited for first. */
export async function historianAgainOffered(row: Locator): Promise<boolean> {
	await row.waitFor({ state: 'visible', timeout: PHASE7_UI_MS });
	return (await row.getByTestId('ask-historian-again').count()) > 0;
}

/**
 * ⭐⭐ L17b2 (ruling 7) — THE HISTORIAN ASKED AGAIN: its own button pressed, no rationale asked, waited for up to `timeoutMs`, the bound the lane computes
 * (`phase7HistorianAgainMs`). Its click bounded by `PHASE7_UI_MS`.
 */
export function rerunHistorian(page: Page, row: Locator, decode: Decode, timeoutMs: number): Promise<ActionOutcome> {
	return pressFormAction(page, 'rerunHistorian', row.getByTestId('ask-historian-again'), timeoutMs, decode);
}

/**
 * ⭐⭐ L17b2 (ruling 14; §7) — THE SPONSOR'S CASE, AS THE PAGE STATES IT: the `sponsor-decides` element's text, read whole once the row is waited for — the
 * page's own words (`sponsorDecidesStatement`), which name the case and, for `REQUEST_HUMAN_DECISION`, the Historian's reason as it gave it — or null
 * where the row says nothing. ⭑ Its text content, not its rendered text: the words as the page holds them.
 */
export async function sponsorDecides(row: Locator): Promise<string | null> {
	await row.waitFor({ state: 'visible', timeout: PHASE7_UI_MS });
	const said = row.getByTestId('sponsor-decides');
	if ((await said.count()) === 0) return null;
	return (await said.textContent({ timeout: PHASE7_UI_MS })) ?? '';
}

/** The server rule's choice, with no diagnosis text. The forms remain the source of actual availability. */
export async function wayBackKindOf(row: Locator): Promise<NoActionCase['kind'] | null> {
	const kind = await row.getAttribute('data-way-back-kind', { timeout: PHASE7_UI_MS });
	switch (kind) {
		case 'RERUN_IN_PLACE':
		case 'SEND_BACK':
		case 'PERSON_CHOOSES':
			return kind;
		default:
			return null;
	}
}

/** ⭐⭐ L17b2 (D72) — one unit the row offers the work sent back to: its option's value, the unit's id, and its label, its title as the page shows it. */
export interface SendBackOption {
	readonly id: string;
	readonly title: string;
}

/**
 * ⭐⭐ L17b2 (D72; §18) — THE UNITS THE ROW OFFERS THE WORK SENT BACK TO: the `send-work-back-target` select's options, in their order, each its value and
 * its label, once the row is waited for; none where the row offers no send-back. Each read bounded by `PHASE7_UI_MS`.
 */
export async function sendBackOffered(row: Locator): Promise<readonly SendBackOption[]> {
	await row.waitFor({ state: 'visible', timeout: PHASE7_UI_MS });
	const select = row.getByTestId('send-work-back-target');
	if ((await select.count()) === 0) return [];
	return Promise.all(
		(await select.locator('option').all()).map(async (option) => ({
			id: (await option.getAttribute('value', { timeout: PHASE7_UI_MS })) ?? '',
			title: (await option.textContent({ timeout: PHASE7_UI_MS })) ?? ''
		}))
	);
}

/**
 * ⭐⭐ L17b2 (D72; §17.13 (2), accepted at §18) — THE WORK SENT BACK, BY REPLACEMENT, TO `targetId`: the row waited for; the target chosen in its own
 * select; the rule's rationale typed into its own field (`SEND_BACK_RATIONALE`); its own button pressed — each bounded by `PHASE7_UI_MS` — and waited for
 * as a sign-off act is (`PHASE7_SIGN_OFF_MS`): it calls no model, its one batch recording the person's Decision, the new units and the supersessions.
 */
export async function sendWorkBack(
	page: Page,
	row: Locator,
	targetId: string,
	decode: Decode,
	rationale = SEND_BACK_RATIONALE
): Promise<ActionOutcome> {
	await row.waitFor({ state: 'visible', timeout: PHASE7_UI_MS });
	await row.getByTestId('send-work-back-target').selectOption(targetId, { timeout: PHASE7_UI_MS });
	await row.getByTestId('send-work-back-rationale').fill(rationale, { timeout: PHASE7_UI_MS });
	return pressFormAction(page, 'sendWorkBack', row.getByTestId('send-work-back'), PHASE7_SIGN_OFF_MS, decode);
}

export async function markSatisfied(
	page: Page,
	row: Locator,
	decode: Decode
): Promise<ActionOutcome> {
	await row
		.getByRole('button', { name: 'Record Assurance', exact: true })
		.waitFor({ state: 'detached', timeout: PHASE7_UI_MS });
	return pressFormAction(
		page,
		'markSatisfied',
		row.getByRole('button', { name: 'Mark Satisfied', exact: true }),
		PHASE7_SIGN_OFF_MS,
		decode
	);
}

// ── ⭐⭐ `JAN-EXEC` P7-6R R-1f — THE RUN PLAN'S RULE, ACTED AS THE OPERATOR (`REG-D-105` (4)) ────────────────────────────
//
// The paid run is unattended, so the person's choice at a stop (`REG-D-104` (1)) is made by a rule the sponsor approved
// in the run plan (`DESIGN-the-stopped-unit-recovery.md` §5): a review that did not conclude is re-run once; a review that
// concluded against the work has its work re-run once, with the findings; a re-run refused again is abandoned.
// ⛔ THE LANE IS THE OPERATOR, NEVER THE ENGINE: each act posts the page's own form, with the rule's rationale typed, so
// each choice is recorded as the operator's Decision. ⭑ Which re-run is the rule's is read off the ROW — Re-run the review
// is offered only after a review that did not conclude (RD3) — so the lane asks the page the question the server answers.

/** ⭐ P7-6R R-1f — what a waiting unit's row offers (R-1d): read off the row, once it is drawn. */
export interface RecoveryOffers {
	readonly rerunReview: boolean;
	readonly rerunWork: boolean;
	readonly abandon: boolean;
}

/** The page's three acts on a waiting unit, by their form actions. */
export type RecoveryAct = 'rerunReview' | 'rerunWork' | 'abandonPwu';

/**
 * ⭐ THE RATIONALE EACH ACT TYPES: the run plan's rule, naming itself, so a reader of the Decision learns that the operator
 * followed a rule the sponsor approved and which limb of it this was (`REG-D-105` (4)).
 */
export const RULE_RATIONALE: Readonly<Record<RecoveryAct, string>> = {
	rerunReview: 'The run plan’s rule, REG-D-105 (4): a review that did not conclude is re-run once.',
	rerunWork:
		'The run plan’s rule, REG-D-105 (4): a review that concluded against the work has its work re-run once, with the findings.',
	abandonPwu: 'The run plan’s rule, REG-D-105 (4): a re-run that is refused again is abandoned.'
};

// ~~⭐ R3-B's fix round, F1 — WHAT THE ONE RULE COUNTS OF EACH RE-RUN, its worst case in reviewer calls (`RERUN_WORST_CASE`): a
// re-review's (`PHASE7_REREVIEW_REVIEWER_CALLS`), the floors run again over the refused work with no producer; and a model
// unit's for the work run again, the whole unit (`PHASE7_UNIT_REVIEWER_CALLS`).~~ ⛔ Removed by `REG-D-114` (14), as amended
// 2026-10-16: the rule's re-run of either counts one try's reserve (`PHASE7_TRY_RESERVE`), as a phase does
// (`recoverByRule`). An abandonment calls no model, and is not checked. ⭐ Package L — D16 (`REG-D-135` (4)): that reserve is
// gone — the re-run of the work counts the unit's whole press (`PHASE7_UNIT_REVIEWER_CALLS`), the re-run of the review the refused
// reviews it re-runs (`refusedReviewsOf`, `phase7RereviewReviewerCalls`).

/** ⭐ P7-6R R-1f — the choices the row offers, once it is drawn. ⚠ Waited for first, as `recordAssurance` waits. */
export async function recoveryOffers(row: Locator): Promise<RecoveryOffers> {
	await row.waitFor({ timeout: PHASE7_UI_MS, state: 'visible' });
	const offered = async (testId: string): Promise<boolean> =>
		(await row.getByTestId(testId).count()) > 0;
	return {
		rerunReview: await offered('rerun-review'),
		rerunWork: await offered('rerun-work'),
		abandon: await offered('abandon-rationale')
	};
}

/**
 * ⭐ P7-6R R-1f — one recovery act on the unit in `row`, the run plan's rationale typed into the act's own field. ⚠ A re-run
 * is waited for up to ONE PHASE'S ALLOWANCE (D4): a re-run of the work runs the phase again, and a re-review runs its
 * floors. An abandonment calls no model, and is bounded as a sign-off act is.
 * ⭐ P7-6 B3 — EACH FILL AND CLICK IS BOUNDED BY `PHASE7_UI_MS`, its own: a field the row does not carry (the abandonment's
 * is rendered for a WAITING unit only) fails there, thrown, never waited on for as long as the page's default says.
 * ⛔ The rule asks the row before it presses (`recoverByRule`); this bound is what holds if the row changed between.
 */
export async function recover(
	page: Page,
	row: Locator,
	act: RecoveryAct,
	decode: Decode
): Promise<ActionOutcome> {
	if (act === 'abandonPwu') {
		await row.getByTestId('abandon-rationale').fill(RULE_RATIONALE[act], { timeout: PHASE7_UI_MS });
		return pressFormAction(
			page,
			act,
			row.getByRole('button', { name: 'Abandon', exact: true }),
			PHASE7_SIGN_OFF_MS,
			decode
		);
	}
	const testId = act === 'rerunReview' ? 'rerun-review' : 'rerun-work';
	await row.getByTestId(`${testId}-rationale`).fill(RULE_RATIONALE[act], { timeout: PHASE7_UI_MS });
	return pressFormAction(page, act, row.getByTestId(testId), PHASE7_UNIT_ALLOWANCE_MS, decode);
}

// ── ⭐ E3 (C1) — HALF B'S ACTS ON THE DESIGNER PAGE ───────────────────────────────────────────────────────────────────
// Each fill and click carries its own bound (P7-6 B3), and each form action is pressed through `pressFormAction`, so its
// status and raw body are kept and a press with no answer is returned, never thrown — as every act on the Undertaking page.

/**
 * ⭐ C1 — the request typed into the designer's chat, and Send pressed. ⛔ NOTHING WAITS HERE, and the page is not moved:
 * the turn streams to this page, and is discarded if it leaves (`cleanupFailedTurn`). The lane waits on the store.
 */
export async function sendToAgent(page: Page, request: string): Promise<void> {
	await page.getByTestId('agent-input').fill(request, { timeout: PHASE7_UI_MS });
	await page.getByRole('button', { name: 'Send', exact: true }).click({ timeout: PHASE7_UI_MS });
}

/** `promise`, or `fallback` once `ms` have passed — whichever comes first. The timer is always cleared. */
async function within<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	try {
		return await Promise.race([
			promise,
			new Promise<T>((resolve) => {
				timer = setTimeout(() => resolve(fallback), ms);
			})
		]);
	} finally {
		clearTimeout(timer);
	}
}

/**
 * ⭐⭐ C1, C3 — THE TURN ON THE PAGE: Send pressed (`sendToAgent`), and the turn's own stream KEPT as the page receives it
 * — the one place its producer is said (`producerOfStream`). The stream's response is taken from the page's own
 * `response` event, never waited on: the lane waits on the store. ⚠ Its body is complete only when the turn ends, which
 * it has when `producer` is asked (the candidate has settled); a body that does not come within a UI act's bound reads
 * as no producer, recorded as such.
 */
export function agentTurnOn(page: Page): {
	readonly send: (request: string) => Promise<void>;
	readonly producer: () => Promise<string | null>;
} {
	let stream: Promise<string> = Promise.resolve('');
	return {
		send: async (request) => {
			stream = new Promise<string>((resolve) => {
				const onResponse = (response: Response): void => {
					const sent = response.request();
					if (sent.method() !== 'POST' || !new URL(sent.url()).pathname.endsWith('/agent')) return;
					page.off('response', onResponse);
					response.text().then(resolve, () => resolve(''));
				};
				page.on('response', onResponse);
			});
			await sendToAgent(page, request);
		},
		producer: async () => producerOfStream(await within(stream, PHASE7_UI_MS, ''))
	};
}

/** ⭐ C1 — whether the page's turn is still running: its Send button reads "Working…" while the turn streams. */
export async function turnRunning(page: Page): Promise<boolean> {
	return (await page.getByRole('button', { name: /^Working/ }).count()) > 0;
}

/**
 * ⭐ C1 — "Accept exact candidate", pressed and waited for as a sign-off act is: it replays the turn's commands into the
 * store and calls no model (`commitAuthoringTurn`). The form carries the hash the page shows, and the server accepts only
 * that one (`REG-D-070` §5.4's exact-hash check).
 */
export function acceptCandidate(page: Page, decode: Decode): Promise<ActionOutcome> {
	return pressFormAction(
		page,
		'acceptAgentCandidate',
		page.getByRole('button', { name: 'Accept exact candidate', exact: true }),
		PHASE7_SIGN_OFF_MS,
		decode
	);
}

/** The designer's button for each act after the acceptance: "Submit for Review →", "Validate →", "Publish". */
const DESIGNER_BUTTON: Readonly<Record<DesignerAct, RegExp>> = {
	submitForReview: /^Submit for Review/,
	validate: /^Validate/,
	publish: /^Publish$/
};

/** ⭐ C1 — Submit for Review, Validate or Publish, pressed and waited for as a sign-off act is: none calls a model. */
export function designerAct(page: Page, act: DesignerAct, decode: Decode): Promise<ActionOutcome> {
	return pressFormAction(
		page,
		act,
		page.getByRole('button', { name: DESIGNER_BUTTON[act] }),
		PHASE7_SIGN_OFF_MS,
		decode
	);
}

/** What the run record keeps of one sign-off act: its status and envelope, and the unit as the STORE read it after. */
export interface SignOffAct {
	readonly status: number | null;
	readonly envelopeType: EnvelopeType | null;
	/**
	 * ⭐ E12's re-review F1 (D4) — set when no answer came within the act's bound, or its request failed in transit: the
	 * server may still be running it, and the run ended there (`unansweredEnd`).
	 */
	readonly timedOutAfterMs: number | null;
	readonly requestFailure: string | null;
	/**
	 * ⭐ E12's re-review F4 — the server's refusal, in its own words, of an act it answered with anything but success; else
	 * null. Kept on the act, so a Record Assurance refused before the rule's re-run keeps its reason whatever follows it.
	 */
	readonly refusal: string | null;
	/**
	 * ⭐ D5 — read after the act (`REG-F-540`): an envelope is not the record. ⭐ E12's polish (the confirm's F1 residue) — null
	 * while that read has not come back: the act is kept on the unit's record before it (`actOf`), so a read that throws — the
	 * server gone — leaves the act here with its bound, and no state. ⭐ E12's polish (fix3's F1) — once it comes back, the act
	 * on the record is completed with the state it read, and written.
	 */
	readonly after: UnitState | null;
}

/**
 * What the run record keeps of a sign-off: each act, with its own refusal, and ~~the first refused, if one was~~ ⭐ E12's
 * re-review F4 — the refusal that STANDS (`refused`), if one does: the rule's re-run follows a refused Record Assurance, so
 * "the first" was never what the record kept.
 */
export interface SignOffRecord {
	/** Whether the row offered Record Assurance at all: a unit that did not complete offers none. */
	readonly offered: boolean;
	/**
	 * ⭐ `E12F` F2 — THE LIMIT, read before Record Assurance with the sign-off's own worst case counted (`signOffWorstCase`,
	 * D8). null dry — a dry run presses nothing that calls a model (`REG-D-112` (b)).
	 */
	readonly limitCheck: LimitCheck | null;
	readonly recordAssurance: SignOffAct | null;
	/**
	 * ⭐ `E12F` F3 (`REG-D-105` (4), applied by `REG-D-112` (a)) — THE RULE'S ONE RE-RUN of the declared reviews that did not
	 * conclude: pressed only when Record Assurance ANSWERED with a refusal and the row, read afresh, offers it, the limit read
	 * first (`rerunLimitCheck`). null when not pressed. A re-run refused is left as found: never a second.
	 */
	readonly rerunDeclared: SignOffAct | null;
	readonly rerunLimitCheck: LimitCheck | null;
	readonly markSatisfied: SignOffAct | null;
	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package L16 — D71 (`REG-D-163` (2)) — the limit read before the rule's re-run of the work the unit's declared
	 * reviews rejected, that press's whole worst case counted (`REG-D-135` (4)). ⚠ ABSENT where none was read, so the record of a unit its
	 * declared reviews never rejected is the one it was before, field for field.
	 */
	readonly rejectedRerunLimitCheck?: LimitCheck;
	/**
	 * ⭐⭐ Package L16 — D71 — the rule's re-run of the work its declared reviews rejected, ~~at most ONCE per unit~~ ⭐⭐ (L17b2, D82: no count bounds the
	 * way back) the way back of the round it is pressed in; absent where none was pressed.
	 */
	readonly rejectedRerun?: SignOffAct;
	/**
	 * ⭐⭐ Package L16 — D71 — the unit's sign-off after that re-run: its declared reviews asked again, of the new work, ~~and that act never again
	 * (a second rejection leaves the unit as found, and the run ends `withheld`, as today)~~ ⭐⭐ (L17b2, D82) under the same rule — a second rejection is
	 * the next round, its stage and its way back, nested here again; absent where no re-run ran.
	 */
	readonly afterRerun?: SignOffRecord;
	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — D82 (ruling 20, as §16 restates it) — the limit read before the round's assurance stage, its two reviewer
	 * calls counted (`COUNTED_AHEAD.assuranceStage`). ⚠ ABSENT where none was read, as every field of the loop below: a record no loop touched is the one it
	 * was before, field for field.
	 */
	readonly stageLimitCheck?: LimitCheck;
	/** ⭐⭐ L17b2 — D82 — the round's assurance stage, pressed where the row offered it (`runAssuranceStage`). */
	readonly stage?: SignOffAct;
	/** ⭐⭐ L17b2 — D73 (ruling 7) — the limit read before the Historian asked again, its one call counted (`COUNTED_AHEAD.historianAgain`). */
	readonly historianAgainLimitCheck?: LimitCheck;
	/** ⭐⭐ L17b2 — D73 (ruling 7) — the Historian asked again, where the page offered it after the round's stage (`rerunHistorian`). */
	readonly historianAgain?: SignOffAct;
	/**
	 * ⭐⭐ L17b2 — D72 — the work sent back, by replacement: its target as the page offered it, by id and by the title the page showed, and the act. The
	 * faulty unit's successor is signed off under the same rule as its own unit of the run's list (`supersededBy` links them).
	 */
	readonly sendBack?: { readonly targetId: string; readonly targetTitle: string; readonly act: SignOffAct };
	/**
	 * ⭐⭐ L17b2 — ruling 14 — the page's statement that the sponsor decides, whole, as it showed it (`sponsorDecides`): the Historian recommends the
	 * sponsor's decision, or did not conclude twice. Nothing is pressed after it, and the run ends ~~`withheld`~~ ⭐ `paused-for-person` (L17c-3; design
	 * D79; the lead's §8.71 ruling 52), the statement in its detail.
	 */
	readonly sponsorDecides?: string;
	/**
	 * ⭐ E12's re-review F4 — THE REFUSAL THAT STANDS: the last act pressed, when it was refused or got no answer — what left
	 * the sign-off unfinished. null when none does: nothing was pressed, or the sign-off was accepted, a Record Assurance the
	 * rule's accepted re-run stood in for included (its own reason stays on its act, `SignOffAct.refusal`).
	 */
	readonly refused: {
		// ⭐⭐ L17b2 — and the loop's three acts, by the page's words for them.
		readonly act:
			| 'Record Assurance'
			| 'Re-run the declared reviews'
			| 'Mark Satisfied'
			| typeof REJECTED_RERUN_ACT
			| typeof STAGE_ACT
			| typeof HISTORIAN_AGAIN_ACT
			| typeof SEND_BACK_ACT;
		readonly reason: string;
	} | null;
	/**
	 * ⭐ `E12F` F1, F2 — WHY AN ACT THAT ASKS A REVIEWER WAS NOT PRESSED: a dry run (`DRY_SIGN_OFF_NOT_REACHED`, `REG-D-112`
	 * (b)), or the limit (D8), which then stops the lane. null when nothing the row offered was held back.
	 */
	readonly notPressed: string | null;
}

/**
 * ⭐⭐ `E12F` F1 (the E12 package review's first finding; `REG-D-112` (b): *a dry run calls no model*) — WHAT A DRY RUN'S
 * SIGN-OFF RECORDS IN PLACE OF RECORD ASSURANCE: not reached. ⛔ Since E2 Record Assurance asks the reviewer for one review per
 * declared policy (`REG-D-110` (3)), so the dry run's sign-off of the root by the paid run's own acts (D11) would have asked
 * it to review each of the root's two — paid calls, which `laneVerdict`'s *"the dry run recorded N model exchange(s)"*
 * would then have counted. Everything before the press is rehearsed: the page loaded afresh, the root's row waited for,
 * and Record Assurance found on it — never pressed.
 * ⛔ `JAN-EXEC` Phase 7, package M (`REG-D-135` (2); design D7) — NO LONGER RECORDED: a dry run presses no unit, the root
 * waiting for its children, so it reaches no sign-off to hold back. Kept as the words a record written before package M holds.
 */
export const DRY_SIGN_OFF_NOT_REACHED =
	'not reached in a dry run: Record Assurance asks the reviewer to judge each of the unit’s declared policies, and a dry run calls no model (REG-D-112 (b)); the page was loaded afresh, the row waited for and Record Assurance found on it, and nothing was pressed';

/**
 * ⭐⭐ `JAN-EXEC` Phase 7 P5, package B (F3; the sponsor, 2026-10-18: *"Yes, hold the root"*, ⭐ `REG-D-117` Q7, its boundary
 * `REG-D-118` (3)) — WHAT THE ROOT'S SIGN-OFF
 * RECORDS WHILE A PHASE IS ABANDONED, the store's reading after the phase's last act: not pressed, naming each such phase.
 * ⛔ P5's lane signed its root off seven minutes after its end-to-end phase was abandoned — two paid reviews, and a green
 * root that said nothing true of the product. ⚠ The lane's rule, not the product's: the page still offers the sign-off
 * (`e2e/phase7-five-unit.e2e.ts`, prediction (a)). A phase that stopped and was left as found, never abandoned, holds nothing.
 * ⭐ P5 package C (F6) — the record names the ruling beside the sponsor's words: ~~(the sponsor, 2026-10-18: "Yes, hold the
 * root")~~.
 * ⛔ `JAN-EXEC` Phase 7, package M (`REG-D-135` (2); design D4) — NO LONGER RECORDED: the workbench itself now leaves a unit
 * unstarted while a unit it waits for is ABANDONED, the root among them, so the lane never reaches a root to hold — it is
 * recorded not started, with the page's reason. Kept as the words a record written before package M holds.
 */
export const rootHeldOverAbandoned = (titles: readonly string[]): string =>
	`the root is held, not signed off: ${titles.join(', ')} ${titles.length === 1 ? 'is' : 'are'} ABANDONED, and the lane ` +
	'signs no root off while a phase is (the sponsor, 2026-10-18: "Yes, hold the root", REG-D-117 Q7)';

/**
 * ⭐ `E12F` F3 — THE RATIONALE THE RULE TYPES when it re-runs a unit's declared reviews that did not conclude: the run plan's
 * rule, naming itself and the decision that extends it, so a reader of the Decision learns which limb this was.
 */
export const DECLARED_RERUN_RATIONALE =
	'The run plan’s rule, REG-D-105 (4), as REG-D-112 (a) extends it to the declared reviews: a declared review that did not conclude is re-run once.';

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L16 — D71 (`REG-D-163` (2)) — WHAT THE RULE TYPES BEFORE IT RE-RUNS THE WORK A UNIT'S DECLARED REVIEWS
 * REJECTED: the run plan's rule, naming itself and the ruling that amends it (the live-run design's rule (2), as amended 2026-11-14).
 * ⭐⭐ L17b2 — D82 (`REG-D-166` (8); the lead's §18 (3)) — ~~"… as REG-D-163 (2) amends it: a unit its declared reviews reject at its sign-off has its
 * work re-run once, with their findings."~~: no count bounds the way back now, so the rationale says the rule as it stands — after the round's assurance
 * stage, each time the round's records offer it. (The run plan's other "re-run once", `REG-D-105` (4)'s for a stopped unit's review, is not D82's.)
 */
export const REJECTED_RERUN_RATIONALE =
	'The run plan’s rule, REG-D-105 (4), as REG-D-163 (2) and D82 amend it: a unit its declared reviews reject at its sign-off has its work re-run with their findings, after the round’s assurance stage, each time the round’s records offer it.';

/**
 * ⭐⭐ L17b2 — D82 with D72 (`REG-D-166` (1), (5), (8); the lead's §27 reading 13: its words are 2c's) — WHAT THE RULE TYPES BEFORE IT SENDS THE WORK BACK:
 * the run plan's rule, naming itself, the rulings and its two cases — the unit the round's records name, or, the way back the person's choice, the
 * workhorse by this PWA's type (`PHASE7_WORKHORSE_TYPE`). The page appends its citation of `REG-D-166` (1) to the Decision's rationale (D72).
 */
export const SEND_BACK_RATIONALE =
	'The run plan’s rule, REG-D-105 (4), as D82 amends it (REG-D-166 (5), (8)): a unit its declared reviews reject at its sign-off has its work sent ' +
	'back by replacement, after the round’s assurance stage, to the unit the round’s records name — or, where the way back is the person’s choice, to ' +
	`the one candidate of this PWA’s workhorse type, ${PHASE7_WORKHORSE_TYPE}.`;

/** ⭐⭐ Package L16 — D71 — the act's name, as the lane's record and the report name it. */
export const REJECTED_RERUN_ACT = 'Re-run the work with the reviews’ findings';

/** ⭐⭐ Package L16 — D71 — the suffix of the action files of the unit's sign-off after that re-run (`markSatisfiedAfterRerun`, …). */
export const AFTER_RERUN = 'AfterRerun';

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — D82 (§18 (5); §17.13 (5)) — WRITE-ONCE ACROSS ROUNDS: the suffix of the action files of a unit's sign-off after the
 * n-th re-run of its work — none for its first (today's names), `AfterRerun` after the first re-run (D71's `AFTER_RERUN`, which the run report reads),
 * and `AfterRerun<n>` after the n-th — so a later round's files never collide with an earlier one's (`writeOnce` refuses a file written before), and
 * every act of every round is kept. ~~⚠ The run report's audit reads the first two (`AFTER_RERUN_SUFFIX`); a later round's are design D81's to read.~~
 * ⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 31 (design D81): the run report's audit reads every round's, each act's round from its record's `action`
 * (`roundOf`, `scripts/phase7/run-report-core.ts`). ⭐ And row 4: a later press of one act in one round is kept under a name of its own (`pressFile`).
 */
export function roundSuffix(n: number): string {
	if (n === 0) return '';
	return n === 1 ? AFTER_RERUN : `${AFTER_RERUN}${n}`;
}

/** ⭐⭐ L17b2 — D82 — the loop's acts' names, as the page's buttons say them and as the lane's record names them (`SignOffRecord.refused`). */
export const STAGE_ACT = 'Run the assurance stage';
export const HISTORIAN_AGAIN_ACT = 'Ask the Historian again';
export const SEND_BACK_ACT = 'Send the work back';

/**
 * ⭐⭐ L17b2 — D82 (ruling 15) — THE NAME OF A UNIT'S TYPE, AS THE STORE HOLDS IT: the unit's `pwuTypeId`, then that type's `name` — never the unit's
 * title, nor the title the page shows; null where the store names no type for it, or holds no type of that id.
 */
export function typeNameOf(snap: EngineSnapshot, unitId: string): string | null {
	const typeId = str(snap.pwus.find((p) => p.id === unitId)?.state.pwuTypeId);
	if (typeId === '') return null;
	return str(snap.pwuTypes.find((t) => t.id === typeId)?.state.name) || null;
}

/** `lane/actions/…`'s body: the unit, the action, and what came back, raw and decoded. */
export const actionRecordOf = (unit: RunUnit, action: string, o: ActionOutcome) => ({
	unit: { order: unit.order, slug: unit.slug, title: unit.title, unitId: unit.unitId },
	action,
	status: o.status,
	envelopeType: o.envelopeType,
	timedOutAfterMs: o.timedOutAfterMs,
	requestFailure: o.requestFailure,
	rawBody: o.rawBody,
	decoded: o.decoded
});

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 4 (`REG-F-677`, as restated 2026-11-21; the lead's decision, `l17c/l17c-facts.md` §7.1 (1)) — ONE PRESS
 * OF `action` ON `unit`, KEPT: its record (`actionRecordOf`) written once (`writeOnce`) under the name `pressFile` picks before the write. The first
 * press's file and record are byte for byte as before, with no `press`; the k-th (k ≥ 2) of one act in one round on one unit is `…-<k>.json`, its
 * record's `action` the same, and `press: k` after its other fields. So a press the lane paid for is never refused as written before, and the run
 * never ends `lane-error` for it. The one writer of every unit's action files: Begin & Execute, the recovery acts, each act of a sign-off's round.
 */
function keepPress(paths: LanePaths, unit: RunUnit, action: string, o: ActionOutcome): void {
	const { file, press } = pressFile(paths, unit, action);
	const record = actionRecordOf(unit, action, o);
	writeOnce(file, press === null ? record : { ...record, press });
}

// ── ⭐⭐ `JAN-EXEC` Phase 7 completion programme, E3 — HALF B: THE PWA AUTHORED THROUGH THE PAGE ─────────────────────────
// (`docs/_working/DESIGN-phase-7-completion.md` §4 C1 to C4, C6; `REG-D-109`, `REG-D-110` (4); `REG-F-506`'s remedy 1.)
//
// The live authoring lane could not pass (`REG-F-506`): it waited on a canonical conversation, which a staged turn writes
// only into its fork, and it never accepted, submitted, validated or published. Half B does what its remedy says — waits
// on the CANDIDATE's status (`/test-api/introspect`, `authoringCandidates[].summary.status`) and accepts the exact hash —
// and goes on to Submit, Validate and Publish, then the Undertaking, whose units it reads from the PUBLISHED PWA (C2).
// ⛔ THE PAGE STAYS WHERE THE TURN IS: the turn streams to the designer page, and one whose page leaves is discarded
// (`routes/pwa/[id]/agent/+server.ts`, `cleanupFailedTurn`), so every read while it runs goes through a fresh request
// context (`REG-F-540`), never the page. ⛔ AND IT STIPULATES NOTHING (`REG-F-477`): the floor is the selected reviewer's.

/** ⭐ C1 — the designer's acts after the acceptance, by their form actions, in the order the PWA's lifecycle takes them. */
export type DesignerAct = 'submitForReview' | 'validate' | 'publish';
export const DESIGNER_ACTS: readonly DesignerAct[] = ['submitForReview', 'validate', 'publish'];

/** ⭐ C1 — the page's and the clock's hands in half B, which the spec builds from the page and verif builds of its own. */
export interface AuthoringHands {
	/** Create the draft PWA through the home page's form, and open it in the designer: its id, read from the store. */
	readonly createDraft: () => Promise<string>;
	/** Type the request into the designer's chat and press Send (`sendToAgent`) — and stay on the page. */
	readonly send: (request: string) => Promise<void>;
	/** Whether the page's turn is still running (`turnRunning`): asked only while no candidate is staged. */
	readonly turnRunning: () => Promise<boolean>;
	/**
	 * ⭐ C3 — the producer the turn named in its own stream (`agentTurnOn`), as `<provider>/<model>`, or null. ⚠ THE STREAM
	 * IS THE ONLY PLACE IT IS SAID: the store records no author for a turn (design §4: *"Its own calls leave no record in
	 * the store"*), the authoring floor's assessments carry no `producer`, and the page's log loses its status line when
	 * the turn ends — each found by the gate's rehearsal of this lane, 2026-10-11.
	 */
	readonly producerLine: () => Promise<string | null>;
	/** Press "Accept exact candidate" (`acceptCandidate`). */
	readonly accept: () => Promise<ActionOutcome>;
	/** Press Submit for Review, Validate or Publish (`designerAct`). */
	readonly lifecycle: (act: DesignerAct) => Promise<ActionOutcome>;
	/** Create the Undertaking of the published PWA through the portfolio's form, and show its overview. */
	readonly createUndertaking: () => Promise<void>;
	/** Wait `ms` between two reads of the candidate. */
	readonly pause: (ms: number) => Promise<void>;
	/** The clock the allowance is measured on. */
	readonly now: () => number;
}

/** ⭐ C1 — a staged candidate as the store's introspect reads it (`authoringCandidates[].summary`). */
export interface CandidateReading {
	readonly status: string;
	readonly candidateHash: string | null;
	/** Why the turn stopped, in the floor's words (`REG-F-447`); null when it did not. */
	readonly detail: string | null;
	readonly remediationAction: string | null;
	readonly commandCount: number;
}

/** One of the designer's acts in half B, as the run record keeps it. */
export interface DesignerActRecord {
	readonly act: 'acceptAgentCandidate' | DesignerAct;
	readonly status: number | null;
	readonly envelopeType: EnvelopeType | null;
	readonly timedOutAfterMs: number | null;
	readonly requestFailure: string | null;
	/** The server's refusal, in its own words, of an act it answered with anything but success; else null. */
	readonly refusal: string | null;
}

/** ⭐ E3 (C1, C3, C4) — `lane/run.json`'s record of half B's authoring: what was asked, what came of it, what was found. */
export interface AuthoringRecord {
	/** The request sent, verbatim (`PHASE7_HALF_B_REQUEST`). */
	readonly request: string;
	pwaId: string | null;
	/** Whether Send was pressed: never, in the dry rehearsal (C6). */
	sent: boolean;
	/**
	 * ⭐ `REG-D-112` (finding 2) — the limit, checked BEFORE SEND with ~~the authoring floor's worst case counted
	 * (~~`PHASE7_AUTHORING_REVIEWER_CALLS`~~ ⭐ the review in parts, B6: `phase7AuthoringReviewerCalls`, for the inventory
	 * anticipated, `PHASE7_AUTHORING_ANTICIPATED_PARTS`)~~ ⭐ (package L2, D20) the allowance the lane hands the authoring review
	 * counted (`phase7AuthoringReviewAllowance`); null when nothing was to be sent — the dry rehearsal stops before it.
	 */
	limitCheck: LimitCheck | null;
	/** The store's reads of the candidate while the turn ran. */
	polls: number;
	/** The candidate as last read. */
	candidate: CandidateReading | null;
	/**
	 * ⭐ The review in parts, B6 (`REG-D-125`; design D9, D11) — THE INVENTORY THE TURN STAGED: the most types any read of the
	 * candidate held, ~~which every review round of the turn reviews as parts~~ ⭐ (package C's check) the largest staged
	 * inventory, the one the wait's allowance (`allowanceMs`) ~~, the units' timeout and Send's check counted again
	 * (`inventoryCheck`) are~~ ⭐ and the units' timeout are (package L2, D20) derived from. ⚠ Not every round's inventory: where
	 * ~~the refinement~~ ⭐ a refinement adds or removes a type, one of the turn's ~~two~~ ⭐ rounds (at most three since package L12, D67)
	 * reviewed fewer types. 0 until a type is staged.
	 */
	parts: number;
	/**
	 * ⭐ B6 (design D9) — the allowance the wait was held to when it stopped: derived from `parts`, and refreshed whenever a
	 * read staged more (`phase7AuthoringAllowanceMs`); null until the lane waits.
	 */
	allowanceMs: number | null;
	/**
	 * ~~⭐ B6 (design D11; roadmap 9a.7, "Spend reserve") — SEND'S CHECK, COUNTED AGAIN FOR THE INVENTORY THE TURN STAGED, made
	 * once the turn settled: the calls spent before the run and those recorded before Send, the reserve, and the authoring
	 * floor's worst case for `parts` (`COUNTED_AHEAD.stagedInventory`); null where the turn staged no more than was anticipated,
	 * or did not settle. ⚠ It refuses nothing: the floor's rounds run inside the Send press, where the lane checks nothing
	 * (`REG-D-114` (14)), so this says whether the reserve held — a larger candidate never inherits the smaller estimate
	 * unsaid — and the next check, before the root's press, counts the calls the store records.~~
	 * ⛔ NEVER SET NOW (package L2, D20; `REG-F-580`): Send's check counts the allowance the lane hands the authoring review, which
	 * every round of its floor reserves against, so no estimate stands to be counted again for a larger candidate. Kept, null, so
	 * the record keeps its shape and the run report reads a run recorded before D20 as it was made.
	 */
	inventoryCheck: LimitCheck | null;
	/**
	 * ⭐ The floor's dispositions of the candidate, ~~each policy's latest assessment~~ ⭐ (the review in parts, B6) of its latest
	 * round, read from the turn's fork: the PWA's two deterministic assessments, and the Reasoning Review as the aggregate of
	 * its complete part set, each of the candidate's types and its review in the round (`FloorDisposition.parts`).
	 */
	floor: FloorDisposition[];
	/**
	 * ⭐ C3 — the author's model: as configured (`JPWB_AGENT_MODEL`), and as the page's turn named the model it resolved
	 * (`producerLine`) — which may differ, unannounced (`REG-F-509`).
	 */
	readonly authorModel: { readonly configured: string | null; resolved: string | null };
	/** The reasoning review's evaluator, as the floor recorded it. */
	reviewer: string | null;
	/** ⭐ The acceptance — and the hash the server says it accepted (`acceptedCandidate`), which no store keeps (`REG-F-504`). */
	accept: (DesignerActRecord & { readonly acceptedHash: string | null }) | null;
	/** "Types as accepted": each type as the store holds it once the commit replayed the turn (C2's `typesAsTyped`). */
	typesAsAccepted: unknown[] | null;
	/** ⭐ C4 — the candidate checks, recorded before Submit; they refuse nothing (`REG-D-110` (4)). */
	checks: CandidateChecks | null;
	/** Submit for Review, Validate and Publish, as each was answered. */
	lifecycle: DesignerActRecord[];
	/** Whether the store read the PWA PUBLISHED after Publish; null before. */
	published: boolean | null;
	/**
	 * ⭐ C2 — what reading the units from the published PWA said did not fit (`unitsInTreeOrder`), one line each; ⭐ and,
	 * `REG-D-112` (finding 5), each title more than one unit bears, which the lane tells apart by id (`runUnitsOf`).
	 */
	unitProblems: string[];
	/**
	 * ⭐ `REG-D-112` (E3's re-review, finding 3) — why the authoring's archive, taken at an END of the authoring, failed, in its
	 * own words; null when it did not (`authorThenArchive`). The end is kept as itself, and the dry verdict refuses on this.
	 */
	archiveFailure: string | null;
}

/** ⭐ C1 — an empty authoring record, before anything is done. */
export const authoringRecordOf = (request: string, configured: string | null): AuthoringRecord => ({
	request,
	pwaId: null,
	sent: false,
	limitCheck: null,
	polls: 0,
	candidate: null,
	parts: 0,
	allowanceMs: null,
	inventoryCheck: null,
	floor: [],
	authorModel: { configured, resolved: null },
	reviewer: null,
	accept: null,
	typesAsAccepted: null,
	checks: null,
	lifecycle: [],
	published: null,
	unitProblems: [],
	archiveFailure: null
});

/** The staged candidate of `pwaId`, read off the dump — or null when none is staged. */
export function candidateOf(snap: EngineSnapshot, pwaId: string): CandidateReading | null {
	const staged = (snap.authoringCandidates ?? []).find((c) => c.pwaId === pwaId);
	if (staged === undefined) return null;
	const summary = staged.summary as unknown as Record<string, unknown>;
	return {
		status: str(summary.status),
		candidateHash: str(summary.candidateHash) || null,
		detail: str(summary.detail) || null,
		remediationAction: str(summary.remediationAction) || null,
		commandCount: typeof summary.commandCount === 'number' ? summary.commandCount : 0
	};
}

/**
 * The hash the acceptance names: the action's own `acceptedCandidate`, else the one its raw body carries — and only an
 * acceptance answered success names one. ⛔ ~~Any answer's body~~ (the check of 241158f4, finding 1): a refusal's words
 * name hashes too — "Acceptance hash does not match the exact candidate (…)" — and the first was recorded as accepted.
 */
export function acceptedHashOf(o: ActionOutcome): string | null {
	if (o.envelopeType !== 'success') return null;
	const named = o.decoded?.acceptedCandidate;
	if (typeof named === 'string' && named !== '') return named;
	return /sha256:[0-9a-f]{64}/.exec(o.rawBody ?? '')?.[0] ?? null;
}

/** One designer act as the run record keeps it. */
const designerActOf = (act: DesignerActRecord['act'], o: ActionOutcome): DesignerActRecord => ({
	act,
	status: o.status,
	envelopeType: o.envelopeType,
	timedOutAfterMs: o.timedOutAfterMs,
	requestFailure: o.requestFailure,
	refusal: o.envelopeType === 'success' || o.envelopeType === null ? null : refusalOf(o)
});

/** "Types as accepted" (C2): each of the PWA's types as the store holds them — `typesAsTyped`'s reading, held to nothing. */
export const typesAsAccepted = (snap: EngineSnapshot, pwaId: string): unknown[] =>
	typesAsTyped(snap, pwaId, []).typed;

/**
 * ⭐⭐ C2 — THE RUN'S UNITS, READ FROM THE PUBLISHED PWA: the Undertaking's units in the tree's order, the root first
 * (`unitsInTreeOrder`), and each unit's row BY ITS ID. ⚠ Nothing is refused: what does not fit the tree is listed, and
 * run (`problems`).
 * ⭐⭐ `REG-D-112` (E3's review, finding 5) — ~~Two units of one title are refused, as a lane error: the lane addresses a
 * unit by its row's title (`unitRow`), and could not tell them apart.~~ ⛔ A TITLE MAY REPEAT, and the refusal ended a paid
 * run `lane-error` after its authoring's spend: instantiation names each unit after its type (`planComposition`), so a
 * type more than one parent permits is built once under each, one title on each. The lane now tells units apart by ID —
 * here, in the run record, and on the page (`unitRowById`) — and each repeated title is REPORTED, never refused.
 */
export function runUnitsOf(
	snap: EngineSnapshot,
	pwaId: string,
	undertakingName: string
) {
	return runUnitsForUndertaking(snap, pwaId, snap.undertakings.find((u) => u.state.name === undertakingName)?.id);
}

/** D80: a continued run resolves its exact Undertaking and PWA before reading the composition. */
function runUnitsForUndertaking(
	snap: EngineSnapshot,
	pwaId: string,
	undertakingId: string | undefined
): {
	readonly units: readonly TreeUnit[];
	/** The Undertaking's units, BY ID. */
	readonly rows: ReadonlyMap<string, ObjectRow>;
	readonly problems: readonly string[];
} {
	const units = snap.pwus.filter(
		(p) => undertakingId !== undefined && p.state.undertakingId === undertakingId
	);
	const tree = unitsInTreeOrder(
		// ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72 (`REG-D-166` (1)) — the CURRENT composition, its parents read through the links.
		currentUnitRows(units),
		snap.pwuTypes.filter((t) => t.state.pwaId === pwaId)
	);
	const titles = tree.units.map((u) => u.title);
	const repeated = [...new Set(titles.filter((t, i) => titles.indexOf(t) !== i))].map(
		(title) =>
			`${titles.filter((t) => t === title).length} units are titled ${JSON.stringify(title)} — a type more than one ` +
			'parent permits is built once under each, and two types may share a name — so the lane tells them apart by ' +
			'id, never by the title their rows show (REG-D-112)'
	);
	return { units: tree.units, rows: new Map(units.map((u) => [u.id, u])), problems: [...tree.problems, ...repeated] };
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72 (`REG-D-166` (1)) — THE UNDERTAKING'S CURRENT UNITS, AS THE LANE READS ITS TREE AND WHAT EACH
 * UNIT WAITS FOR: the units not superseded (`isCurrentUnit`), each its parent and its dependencies read through the supersession links
 * (`effectiveParentId`, `effectiveDependencyIds`). ⭑ For an Undertaking no replacement touched, its own rows, field for field. ⚠ The run
 * report's readers (`half-b.ts`'s `unitsInTreeOrder`, `treeAgainstPlan`, `dependenciesOf`) are left as they were, byte for byte: the report's
 * readings of a replacement are design D81's (package L17c).
 */
export function currentUnitRows(units: readonly ObjectRow[]): ObjectRow[] {
	const successorOf = (id: string): string | undefined => successorLinkOf(units.find((u) => u.id === id)?.state);
	return units
		.filter((u) => isCurrentUnit(str(u.state.workLifecycleState)))
		.map((u) => {
			const parent = effectiveParentId(str(u.state.parentWorkUnitId) || undefined, successorOf);
			const state = Object.fromEntries(Object.entries(u.state).filter(([field]) => field !== 'parentWorkUnitId'));
			return {
				...u,
				state: {
					...state,
					...(parent === undefined ? {} : { parentWorkUnitId: parent }),
					dependencyIds: effectiveDependencyIds(stringsOf(u.state.dependencyIds), successorOf)
				}
			};
		});
}

/** `slug`, or `slug-2`, `slug-3` … — the first `taken` does not hold, which it then takes; a reserved one is `<slug>-unit`, as `half-b.ts`'s. */
function slugAmong(slug: string, taken: Set<string>): string {
	const base = slug === 'root' || slug === 'final' ? `${slug}-unit` : slug;
	let candidate = base;
	for (let n = 2; taken.has(candidate); n += 1) candidate = `${base}-${n}`;
	taken.add(candidate);
	return candidate;
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72 (`REG-D-166` (1)) — WHAT A REPLACEMENT MADE ON THE PAGE CHANGED, AS THE LANE TAKES IT INTO ITS
 * RECORD: each unit of the record the store reads superseded, with its successor (`superseded`); and each unit of the Undertaking's CURRENT
 * composition, in its tree's order (`currentUnitRows`, `unitsInTreeOrder`), that the record does not hold — unpressed, numbered after the
 * record's last, its slug its title's, unique among the record's (`added`). ⭑ Where the current composition holds no unit the record does not,
 * nothing is placed, and the PWA's types are not read. Pure: the lane appends the one and marks the other (`runTheLane`).
 */
export function discoveredUnits(
	snap: EngineSnapshot,
	undertakingId: string,
	record: readonly RunUnit[]
): { readonly added: RunUnit[]; readonly superseded: readonly { readonly unitId: string; readonly by: string }[] } {
	const units = snap.pwus.filter((p) => p.state.undertakingId === undertakingId);
	const current = currentUnitRows(units);
	const held = new Set(record.map((u) => u.unitId));
	const superseded = record.flatMap((u) => {
		const row = units.find((p) => p.id === u.unitId);
		const by = successorLinkOf(row?.state);
		return row !== undefined && by !== undefined && !isCurrentUnit(str(row.state.workLifecycleState)) ? [{ unitId: row.id, by }] : [];
	});
	if (current.every((u) => held.has(u.id))) return { added: [], superseded };
	const pwaId = str(snap.undertakings.find((u) => u.id === undertakingId)?.state.pwaId);
	const tree = unitsInTreeOrder(
		current,
		snap.pwuTypes.filter((t) => t.state.pwaId === pwaId)
	);
	const taken = new Set(record.map((u) => u.slug));
	let order = record.reduce((most, u) => Math.max(most, u.order), 0);
	const added = tree.units
		.filter((t) => !held.has(t.unitId))
		.map((t): RunUnit => {
			order += 1;
			const [unit] = unpressed([{ order, slug: slugAmong(slugOf(t.title), taken), title: t.title }]);
			return { ...unit!, unitId: t.unitId };
		});
	return { added, superseded };
}

/** Where half B's authoring ended short of its units: the run's end, and why. */
interface AuthoringEnd {
	readonly end: RunEnd;
}

/**
 * ⭐ C1 — WAIT ON THE CANDIDATE'S STATUS, through the store, until the turn settles (`TURN_SETTLED`): read, and if it has
 * not, pause and read again, for up to the authoring allowance (C3). ⛔ The page is never asked to move. Ends:
 *   · `allowance-exceeded` — the turn outlasted its allowance: the page still holds it, and nothing is pressed beside it;
 *   · `authoring-stopped` — no candidate is staged after the first pause and the page's turn is over: the server refused
 *     the turn before it began (its words are on the page's agent log).
 * ⭐⭐ The review in parts, B6 (`REG-D-125`; design D9; roadmap 9a.7, "Wait") — THE ALLOWANCE IS THE STAGED INVENTORY'S, refreshed
 * at every read: each read counts the types the candidate holds, the most any read held is the turn's inventory
 * (`AuthoringRecord.parts`), and the deadline is the allowance for it from the wait's start (`phase7AuthoringAllowanceMs`) —
 * so a type the refinement adds extends it, and one it removes does not shorten it, its first round having reviewed it. Each
 * larger allowance is carried into the spec's timeout (`extendTimeout`, `phase7HalfBAuthoringTimeoutMs`). ⛔ It was one
 * constant, 2,400 s: two reviews at their retry bounds, where a sixteen-type candidate's two rounds are 32 (design D9) — ⭐ and its three
 * rounds, since package L12 (D67), 48.
 */
async function waitForTheCandidate(
	author: AuthoringHands,
	read: LaneHands['read'],
	authoring: AuthoringRecord,
	pwaId: string,
	save: () => void,
	extendTimeout: ((ms: number) => void) | undefined
): Promise<{ readonly snapshot: EngineSnapshot } | AuthoringEnd> {
	const start = author.now();
	authoring.allowanceMs = phase7AuthoringAllowanceMs(authoring.parts);
	for (;;) {
		const { snapshot } = await read();
		authoring.polls += 1;
		authoring.candidate = candidateOf(snapshot, pwaId);
		const staged = (snapshot.authoringCandidates ?? []).find((c) => c.pwaId === pwaId)?.pwuTypes.length ?? 0;
		if (staged > authoring.parts) {
			authoring.parts = staged;
			const allowance = phase7AuthoringAllowanceMs(staged);
			if (allowance > authoring.allowanceMs) {
				authoring.allowanceMs = allowance;
				extendTimeout?.(phase7HalfBAuthoringTimeoutMs(staged));
			}
		}
		save();
		if (authoring.candidate !== null && TURN_SETTLED.has(authoring.candidate.status))
			return { snapshot };
		if (authoring.candidate === null && authoring.polls > 1 && !(await author.turnRunning()))
			return {
				end: {
					reason: 'authoring-stopped',
					detail:
						'the page’s turn ended and no candidate was staged: the server refused the turn before it began (its ' +
						'words are on the designer’s agent log)'
				}
			};
		const deadline = start + authoring.allowanceMs;
		if (author.now() >= deadline)
			return {
				end: {
					reason: 'allowance-exceeded',
					detail:
						`the authoring turn outlasted its allowance of ${authoring.allowanceMs} ms for ${Math.max(1, authoring.parts)} ` +
						`part(s), its candidate read ${authoring.candidate?.status ?? 'none'}: the page still holds it, and nothing ` +
						'is pressed beside it (design §4 C3, the review in parts D9)'
				}
			};
		await author.pause(PHASE7_CANDIDATE_POLL_MS);
	}
}

/**
 * ⭐ C1 — what the floor recorded of the staged candidate — its dispositions and its reviewer — and, ⭐ C3, the author the
 * page's turn named. ⚠ THE FLOOR'S ASSESSMENTS NAME NO PRODUCER: `recordAssuranceRecordingPlan` completes each with no
 * `producer` (`packages/rph-engine/src/record-assurance.ts`), so the store says nothing of who authored the candidate the
 * floor judged. ⭐ `REG-D-112` (finding 8): ~~the turn's status line, `pi agent · <provider>/<id>` (`pi-agent.ts`), is the
 * one place it is said~~ — the author is READ FROM THE TURN'S OWN STREAM, its `producer` event (`producerOfStream`), the one
 * place it is said: the page's log loses the status line when the turn ends. The floor's producer is asked only after,
 * should the product ever record one; today it never has.
 */
async function recordTheFloor(
	authoring: AuthoringRecord,
	snapshot: EngineSnapshot,
	pwaId: string,
	author: AuthoringHands
): Promise<void> {
	const staged = (snapshot.authoringCandidates ?? []).find((c) => c.pwaId === pwaId);
	// ⭐ The review in parts, B3 (`REG-D-125`): the Reasoning Review is each type's, the staged candidate's types read here.
	// ⭐ B6 — and of ONE round, the complete part set: each assessment's token read off the candidate's own completions.
	authoring.floor = floorDispositions(
		staged?.assessments ?? [],
		pwaId,
		staged?.pwuTypes ?? [],
		correlationsOf(staged?.completionEvents ?? []),
		// ⭐⭐ `JAN-EXEC` Phase 7, package L4 — D56 (`REG-F-620`) — and the candidate's own observations, so a part refused before
		// any call is recorded with the validator's words.
		staged?.observationEvents ?? []
	);
	authoring.authorModel.resolved =
		(await author.producerLine()) ?? authoring.floor.find((f) => f.producer !== null)?.producer ?? null;
	authoring.reviewer =
		authoring.floor.find((f) => f.policyId === 'floor.reasoning-review')?.evaluator ?? null;
}

/**
 * ⭐ C3 — the producer a turn's stream names: its `producer` event, which the agent emits with the model it RESOLVED
 * (`src/lib/server/agent/pi-agent.ts`: *"emit the resolved identity structurally"*), as `<provider>/<model>`; the first,
 * should a refinement pass emit it again; null when the stream holds none.
 */
export function producerOfStream(stream: string): string | null {
	for (const line of stream.split('\n')) {
		if (!line.startsWith('data: ')) continue;
		let event: { kind?: unknown; producer?: { modelId?: unknown; providerId?: unknown } };
		try {
			event = JSON.parse(line.slice('data: '.length)) as typeof event;
		} catch {
			continue;
		}
		if (event.kind !== 'producer') continue;
		const model = str(event.producer?.modelId);
		const provider = str(event.producer?.providerId);
		return provider !== '' && model !== '' ? `${provider}/${model}` : model || provider || null;
	}
	return null;
}

/** An act with no answer, or one refused, ends the authoring: the end it reached, or null for an accepted act. */
function designerEnd(o: ActionOutcome, act: string): RunEnd | null {
	const unanswered = unansweredEnd('the PWA', o, act);
	if (unanswered !== null) return unanswered;
	if (o.envelopeType === 'success') return null;
	return { reason: 'authoring-stopped', detail: `the PWA's ${act} was refused: ${refusalOf(o)}` };
}

/**
 * ⭐⭐ C1 — HALF B'S AUTHORING, IN ITS ORDER (design §4 C1; `REG-F-506`'s remedy 1):
 *   1. the draft, created through the page — and ⛔ DRY, THE REHEARSAL STOPS HERE, BEFORE SEND: authoring is a model call
 *      (C6). The turn itself is rehearsed in the gate, with the mock agent (`e2e/phase7-half-b.e2e.ts`);
 *   1b. ⭐ `REG-D-112` (E3's review, finding 2) — THE LIMIT, BEFORE SEND (D8), ~~the authoring floor's worst case counted~~
 *      (~~`limitCheckAhead`~~ ⭐ `limitCheck`, the one rule; ~~`PHASE7_AUTHORING_REVIEWER_CALLS`~~ ~~⭐ the review in parts, B6:
 *      `phase7AuthoringReviewerCalls`, for the inventory anticipated~~ ⭐ package L2, D20: the allowance the lane hands the
 *      authoring review, `phase7AuthoringReviewAllowance`, with the calls already recorded): past it the run ends
 *      `paid-limit`, nothing sent;
 *   2. the request, sent from the designer's chat, the page held where it is;
 *   3. the candidate's status, waited on through the store (`waitForTheCandidate`), ⭐ B6 its allowance the staged
 *      inventory's ~~, and, where it staged more than was anticipated, Send's check counted again for it~~ (⛔ D20); the floor's dispositions and its
 *      reviewer recorded, ~~the producer the floor judged (the author's model)~~ ⭐ `REG-D-112` (finding 8) — and the
 *      author's model as THE TURN'S OWN STREAM named it (`producerLine`): the floor's assessments name no producer. A
 *      candidate not READY_TO_COMMIT is accepted by no one: the run ends `authoring-stopped`, with the floor's own words;
 *   4. "Accept exact candidate", pressed and kept;
 *   5. ⭐ C4 — THE CANDIDATE CHECKS, on the accepted candidate as the store now holds it, before Submit — recorded and
 *      reported, REFUSING NOTHING (`REG-D-110` (4)): a trap plays out live, and the run report says which;
 *   6. Submit for Review, Validate and Publish, each pressed and kept, then the store read for PUBLISHED;
 *   7. the Undertaking, and its units READ FROM THE PUBLISHED PWA (C2), root first, then the tree's order — ⭐ each by its
 *      ID (`REG-D-112`, finding 5), the rows returned by id.
 * ⛔ An act with no answer, or one refused, ends the run there, recorded; nothing after it is pressed. ⭐ Whichever way it
 * ends, the lane then archives the store (`authorThenArchive`): ~~no end of the authoring is left unreported~~ ⭐
 * `REG-D-112` (E3's re-review, finding 3) — and the end is recorded as itself: an archive that fails there is recorded
 * beside it (`archiveFailure`), never thrown over it.
 */
export async function authorThePwa(r: {
	readonly record: RunRecord;
	readonly authoring: AuthoringRecord;
	readonly author: AuthoringHands;
	readonly read: LaneHands['read'];
	readonly lane: LanePaths;
	readonly dry: boolean;
	readonly undertakingName: string;
	/** ⭐ `REG-D-112` (finding 2) — the reviewer calls spent before the run (D8), which the limit before Send counts. */
	readonly prior: number;
	/** ⭐ The review in parts, B6 (design D9) — the spec's timeout, set afresh as the wait derives a larger allowance. */
	readonly extendTimeout?: (ms: number) => void;
}): Promise<{ readonly rows: ReadonlyMap<string, ObjectRow>; readonly snapshot: EngineSnapshot } | AuthoringEnd> {
	const { authoring, author, read, lane } = r;
	const save = () => writeRunRecord(lane, r.record);
	const pwaId = await author.createDraft();
	authoring.pwaId = pwaId;
	save();
	if (r.dry)
		return {
			end: {
				reason: 'dry-run-stop',
				detail: 'half B’s dry rehearsal stops before Send: authoring is a model call (design §4 C6)'
			}
		};
	// ⭐ `REG-D-112` (finding 2) — THE LIMIT BEFORE SEND: the authoring floor's reviews are the first calls half B spends.
	// ~~⭐ The review in parts, B6 (design D11) — counted for the inventory anticipated: before Send, no candidate exists.~~
	// ⭐⭐ Package L2 — D20 (`REG-F-580`; `REG-D-135` (4)) — COUNTED FOR THE ALLOWANCE THE LANE HANDS THE AUTHORING REVIEW: the limit
	// less the calls spent before the run and the negative control's 4, which the config lays over the server for a paid half-B
	// run (`phase7AuthoringReviewAllowanceEnv`) and which every round of the floor reserves its worst case against before its
	// first reviewer call. So the Send press cannot spend past what this counts, whatever the inventory the agent authors; with
	// the calls already recorded counted too, a check that would pass the limit presses nothing.
	const before = (await read()).snapshot;
	authoring.limitCheck = limitCheck(
		r.prior,
		recordedReviewerCalls(before),
		phase7AuthoringReviewAllowance(r.prior),
		COUNTED_AHEAD.authoringAllowance
	);
	save();
	if (!authoring.limitCheck.allowed)
		return {
			end: {
				reason: 'paid-limit',
				detail:
					`the limit, before Send: ${authoring.limitCheck.total} of ${authoring.limitCheck.limit} reviewer calls, the ` +
					`allowance of ${authoring.limitCheck.ahead} the lane hands the authoring review counted (D8; REG-D-112; design D20)`
			}
		};
	await author.send(authoring.request);
	authoring.sent = true;
	const waited = await waitForTheCandidate(author, read, authoring, pwaId, save, r.extendTimeout);
	if ('end' in waited) return waited;
	// ~~⭐ The review in parts, B6 (design D11; roadmap 9a.7, "Spend reserve") — A LARGER CANDIDATE NEVER INHERITS THE SMALLER
	// ESTIMATE UNSAID: where the turn staged more types than Send's check counted, that check is counted again for the
	// inventory it staged, and recorded (`AuthoringRecord.inventoryCheck`).~~ ⛔ Package L2 — D20: Send counted the allowance, the
	// bound every round keeps to, so no estimate stands to be counted again (`AuthoringRecord.inventoryCheck` stays null).
	await recordTheFloor(authoring, waited.snapshot, pwaId, author);
	save();
	const staged = authoring.candidate!;
	if (staged.status !== 'READY_TO_COMMIT')
		return {
			end: {
				reason: 'authoring-stopped',
				detail:
					`the candidate is ${staged.status}, so no one can accept it` +
					(staged.detail === null ? '' : `: ${staged.detail}`)
			}
		};
	const accepted = await author.accept();
	writeOnce(join(lane.actions, '00-authoring-acceptAgentCandidate.json'), {
		action: 'acceptAgentCandidate',
		...accepted
	});
	authoring.accept = {
		...designerActOf('acceptAgentCandidate', accepted),
		acceptedHash: acceptedHashOf(accepted)
	};
	save();
	const acceptEnd = designerEnd(accepted, 'Accept exact candidate');
	if (acceptEnd !== null) return { end: acceptEnd };
	// ⭐ C4 — ON THE ACCEPTED CANDIDATE, BEFORE SUBMIT, AND NEVER A REFUSAL.
	const acceptedStore = (await read()).snapshot;
	authoring.typesAsAccepted = typesAsAccepted(acceptedStore, pwaId);
	authoring.checks = candidateChecks(
		acceptedStore.pwuTypes.filter((t) => t.state.pwaId === pwaId),
		acceptedStore.assurancePolicies,
		// ⭐⭐ Package L7 — the lead's decision of 2026-11-11 (to be recorded with D61): the Undertaking the lane creates after these
		// checks, so each instruction is measured as its unit is given it.
		PHASE7_UNDERTAKING
	);
	save();
	for (const act of DESIGNER_ACTS) {
		const outcome = await author.lifecycle(act);
		writeOnce(join(lane.actions, `00-authoring-${act}.json`), { action: act, ...outcome });
		authoring.lifecycle.push(designerActOf(act, outcome));
		save();
		const actEnd = designerEnd(outcome, act);
		if (actEnd !== null) return { end: actEnd };
	}
	const pwa = (await read()).snapshot.pwas.find((p) => p.id === pwaId);
	authoring.published = pwa?.state.publicationStatus === 'PUBLISHED';
	save();
	if (!authoring.published)
		return {
			end: {
				reason: 'authoring-stopped',
				detail: `Publish was answered, and the store reads the PWA ${str(pwa?.state.publicationStatus) || 'absent'}`
			}
		};
	await author.createUndertaking();
	// ⭐ The store as the units were read from it, returned beside their rows: half B's timeout is counted from the policies
	// they declare in it (the lead's delegated decision of 2026-10-16, registered as REG-D-114 (15)).
	const { snapshot } = await read();
	const { units, rows, problems } = runUnitsOf(snapshot, pwaId, r.undertakingName);
	authoring.unitProblems = [...problems];
	// ⭐ `REG-D-112` (finding 5) — EACH UNIT BY ITS ID from the start: two of one title are two units.
	r.record.units = unpressedTree(units);
	save();
	return { rows, snapshot };
}

/**
 * ⭐⭐ `REG-D-112` (E3's review, finding 1) — HALF B'S AUTHORING, THEN ITS ARCHIVE: `authorThePwa`, and then — WHATEVER IT
 * CAME TO — the store archived as the authoring left it (`archiveAuthoring`, into `lane/archive/00-authoring`): its
 * candidate not assured, its allowance outlasted, the dry stop, a refused act, the limit before Send, a throw; and once
 * the units are read, before the root's press. ⛔ Before, no archive was taken until the root's, so a run that stopped
 * during authoring left no store, and the run report refused it (`run-report.ts`: *"no archive under lane/archive holds
 * a demo.sqlite"*). Returns the rows by id, or the authoring's end with the dump the archive took — or, when that archive
 * failed, the store read again, or null if it cannot be.
 * ⚠ A THROW IS ARCHIVED TOO, as far as it can be: an archive that fails then is noted, never thrown over the throw it
 * follows, which ends the run `lane-error` in its own words. ⭐⭐ `REG-D-112` (E3's re-review, finding 3) — AND SO IS AN
 * END: an archive that fails at one is recorded (`archiveFailure`) and noted, never thrown over the end. ⛔ It was thrown,
 * and the run ended `lane-error` in the archive's words: the limit before Send, the floor's own words, the allowance or
 * the dry stop lost from `record.end`. ⚠ Once the units are read, a failed archive still throws: the run ends there,
 * `lane-error`, before the root's press.
 */
async function authorThenArchive(r: {
	readonly record: RunRecord;
	readonly authoring: AuthoringRecord;
	readonly hands: LaneHands;
	readonly lane: LanePaths;
	readonly boot: Boot;
	readonly note: (problem: string | null) => void;
}): Promise<
	| { readonly rows: ReadonlyMap<string, ObjectRow>; readonly snapshot: EngineSnapshot }
	| (AuthoringEnd & { readonly dump: Dump | null })
> {
	const { author, archiveAuthoring, read } = r.hands;
	if (author === undefined || archiveAuthoring === undefined)
		throw new Error(
			'half B was asked for, and the spec handed the lane no authoring hands, or no authoring archive (design §4 C1; REG-D-112)'
		);
	const archived = async (): Promise<Dump> => {
		const dump = await read();
		await archiveAuthoring(dump);
		return dump;
	};
	let authored: Awaited<ReturnType<typeof authorThePwa>>;
	try {
		authored = await authorThePwa({
			record: r.record,
			authoring: r.authoring,
			author,
			read,
			lane: r.lane,
			dry: r.boot.record.mode === 'dry',
			undertakingName: PHASE7_UNDERTAKING.name,
			prior: r.boot.prior as number,
			extendTimeout: r.hands.extendTimeout
		});
	} catch (e) {
		await archived().catch((failed: unknown) =>
			r.note(`the authoring archive, after a throw: ${failed instanceof Error ? failed.message : String(failed)}`)
		);
		throw e;
	}
	if (!('end' in authored)) {
		await archived();
		return authored;
	}
	const { end } = authored;
	const dump = await archived().catch(async (failed: unknown) => {
		r.authoring.archiveFailure = failed instanceof Error ? failed.message : String(failed);
		r.note(`the authoring archive, at the authoring’s end (${end.reason}): ${r.authoring.archiveFailure}`);
		// ⚠ The store read again, for the dry stop's count: an archive opens it read-only, and leaves it as it was.
		return read().catch(() => null);
	});
	return { end, dump };
}

/** ⭐ `REG-D-112` (finding 2) — the discharge a unit's TYPE declares, as the runner reads it: `UNDECLARED` when none. */
export function dischargeOf(snap: EngineSnapshot, unitId: string): string {
	const unit = snap.pwus.find((p) => p.id === unitId);
	return str(snap.pwuTypes.find((t) => t.id === str(unit?.state.pwuTypeId))?.state.workDischarge) || 'UNDECLARED';
}

/**
 * ⭐⭐ R4 (the lead's round-4 item 2) — WHY THE LANE CANNOT READ THE DISCHARGE A UNIT'S TYPE DECLARES, or null when it can:
 * the unit is not in the store, it names no type, the store holds no type of that id, or the type's `workDischarge` is there
 * and no string — the run report's reading of a root it fails closed on (`run-report-core.ts`, `typeUnreadable`). ⚠ A type
 * read that names no discharge is READ: `UNDECLARED` (`dischargeOf`), a type that runs no model. ⛔ `dischargeOf` alone reads
 * each of the four as `UNDECLARED` too, so a root whose type the lane could not find counted none ahead and was pressed.
 */
export function typeUnreadableOf(snap: EngineSnapshot, unitId: string): string | null {
	const unit = snap.pwus.find((p) => p.id === unitId);
	if (unit === undefined) return `the unit ${unitId} is not in the store`;
	const typeId = str(unit.state.pwuTypeId);
	if (typeId === '') return `the unit ${unitId} names no type`;
	const type = snap.pwuTypes.find((t) => t.id === typeId);
	if (type === undefined) return `${typeId} is not in the store`;
	const declared = type.state.workDischarge;
	return declared === undefined || declared === null || typeof declared === 'string'
		? null
		: `${typeId} declares a workDischarge that is no word: ${JSON.stringify(declared)}`;
}

/**
 * ⭐⭐ `REG-D-112` (E3's review, finding 2) — D8 BEFORE HALF B'S ROOT IS PRESSED: the agent's root may declare MODEL — §3.2's
 * runs none — and then its press runs a model and its reviews, so ~~a MODEL root's worst case is counted
 * (`PHASE7_UNIT_REVIEWER_CALLS`)~~ ~~⭐ `REG-D-114` (14), as amended 2026-10-16: a MODEL root counts one try's reserve
 * (`PHASE7_TRY_RESERVE`), as a phase does~~ ⭐⭐ package L, D16 (`REG-D-135` (4)): a MODEL root counts its whole press's worst
 * case (`PHASE7_UNIT_REVIEWER_CALLS`), as a phase does; a root that declares anything else runs no model, and counts none. ⭐ By
 * the one rule (`limitCheck`; the lead's delegated decision of 2026-10-16, registered as REG-D-114 (14), as amended 2026-10-16).
 */
export function rootLimitCheck(prior: number, snap: EngineSnapshot, rootId: string): LimitCheck {
	const recorded = recordedReviewerCalls(snap);
	return dischargeOf(snap, rootId) === 'MODEL'
		? limitCheck(prior, recorded, PHASE7_UNIT_REVIEWER_CALLS, COUNTED_AHEAD.wholePress)
		: limitCheck(prior, recorded, 0, COUNTED_AHEAD.noModel);
}

// ── THE RUN'S ORDER (D4, D5, D8) ─────────────────────────────────────────────────────────────────────────────────────

/** Where the run ended, and why. */
export interface RunEnd {
	readonly reason: EndReason;
	readonly detail: string;
}

/**
 * ⛔ D4 — a Begin & Execute with NO ANSWER ends the run there, in either kind: it outlasted its allowance, or its
 * request failed in transit. Either way the server may still be running the unit, so the next is never started beside
 * it (`REG-F-535`, `REG-F-527`). Null for a press that was answered, whatever it said. ⭐ So does ~~any other act the lane
 * presses with no answer~~ ⭐ E12's polish (fix3's F2): any other act the lane presses through `pressFormAction` with no
 * answer, named by `act`: a recovery act the rule presses, and ⭐ E12's re-review F1 — a sign-off act.
 */
export function unansweredEnd(
	title: string,
	o: ActionOutcome,
	act = 'Begin & Execute'
): RunEnd | null {
	if (o.timedOutAfterMs !== null)
		return {
			reason: 'allowance-exceeded',
			detail: `${title}'s ${act} outlasted its allowance of ${o.timedOutAfterMs} ms`
		};
	if (o.requestFailure !== null)
		return {
			reason: 'request-failed',
			detail:
				`${title}'s ${act} failed in transit (${o.requestFailure}): the server may have stopped, or ` +
				'may still be running it'
		};
	return null;
}

/** One archive the run asks its hands for (`archiveUnit`). */
export interface ArchiveCall {
	/** `<NN>-<slug>`, or `06-final`. */
	readonly name: string;
	readonly undertakingId: string;
	/** null for the final archive. */
	readonly unitId: string | null;
	/** The unit's Begin & Execute refusal, when it was refused. */
	readonly refusal: string | null;
	readonly dump: Dump;
	/** ⭐ The capture folders the PREVIOUS archive held: the folders name no unit, so K5 diffs each archive with the last. */
	readonly capturesBefore: readonly string[];
}

/**
 * ⭐ What the run does with the page and the server — its HANDS, which the spec builds from the page and verif builds
 * of its own, so the run's order is driven with no browser, no server and no model.
 */
export interface LaneHands {
	/** Type the PWA, publish it, create the Undertaking, and read its units from the store, by title. */
	readonly setUp: (
		note: (problem: string | null) => void
	) => Promise<ReadonlyMap<string, ObjectRow>>;
	/** Open the Undertaking selected by the continuation's verified identities (D80). */
	readonly openExisting?: (target: { readonly pwaId: string; readonly undertakingId: string }) => Promise<void>;
	/** Begin & Execute on the unit's row (`beginExecute`). */
	readonly beginExecute: (unit: RunUnit) => Promise<ActionOutcome>;
	/** Load the Undertaking page afresh and show its overview, whose rows carry the acts. */
	readonly showOverview: () => Promise<void>;
	/**
	 * ⭐ `JAN-EXEC` Phase 7, package M (`REG-D-135` (2); design D6) — what the overview's row of each of `units` offers, by unit id:
	 * Begin & Execute, or the page's reason for withholding it (`startOfferOf`), read and never pressed.
	 */
	readonly startOffers: (units: readonly RunUnit[]) => Promise<ReadonlyMap<string, StartOffer>>;
	/**
	 * Record Assurance on the unit's row, or null when the row offers none (`recordAssurance`) — ⭐ waited for up to
	 * `timeoutMs`, the bound the lane gives it for the unit's declared policies (the lead's delegated decision of
	 * 2026-10-16, registered as REG-D-114 (15)).
	 */
	readonly recordAssurance: (unit: RunUnit, timeoutMs: number) => Promise<ActionOutcome | null>;
	/** ⭐ `E12F` F1 — whether the unit's row offers Record Assurance, read and never pressed (`recordAssuranceOffered`). */
	readonly recordAssuranceOffered: (unit: RunUnit) => Promise<boolean>;
	/** ⭐ `E12F` F3 — whether the unit's row offers re-running its declared reviews that did not conclude (`declaredRerunOffered`). */
	readonly declaredRerunOffered: (unit: RunUnit) => Promise<boolean>;
	/**
	 * ⭐ `E12F` F3 — the rule's re-run of the unit's declared reviews that did not conclude (`rerunDeclared`), ⭐ waited for up
	 * to `timeoutMs`, as Record Assurance is.
	 */
	readonly rerunDeclared: (unit: RunUnit, timeoutMs: number) => Promise<ActionOutcome>;
	/** ⭐⭐ Package L16 — D71 — the row's offer of re-running the work its declared reviews rejected, and the act (`REG-D-163` (2)). */
	readonly rejectedRerunOffered: (unit: RunUnit) => Promise<boolean>;
	readonly rerunRejectedWork: (unit: RunUnit, rationale?: string) => Promise<ActionOutcome>;
	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — D82 (the lead's §15.3 (1), §16) — THE LOOP'S HANDS on the unit's row: the round's assurance stage and the
	 * Historian asked again, each waited for up to `timeoutMs`, the bound the lane computes from the boot's settings (`phase7AssuranceStageMs`,
	 * `phase7HistorianAgainMs`); the sponsor's case, the page's words or null; and D72's send-back, its candidates and the act to the one the lane chose.
	 */
	readonly stageOffered: (unit: RunUnit) => Promise<boolean>;
	readonly runAssuranceStage: (unit: RunUnit, timeoutMs: number) => Promise<ActionOutcome>;
	readonly historianAgainOffered: (unit: RunUnit) => Promise<boolean>;
	readonly rerunHistorian: (unit: RunUnit, timeoutMs: number) => Promise<ActionOutcome>;
	readonly sponsorDecides: (unit: RunUnit) => Promise<string | null>;
	readonly sendBackOffered: (unit: RunUnit) => Promise<readonly SendBackOption[]>;
	readonly wayBackKind: (unit: RunUnit) => Promise<NoActionCase['kind'] | null>;
	readonly sendWorkBack: (unit: RunUnit, targetId: string, rationale?: string) => Promise<ActionOutcome>;
	/** Mark Satisfied on the unit's row, once Record Assurance has left it (`markSatisfied`). */
	readonly markSatisfied: (unit: RunUnit) => Promise<ActionOutcome>;
	/** ⭐ P7-6R R-1f — what the unit's row offers after a stop (`recoveryOffers`). */
	readonly recoveryOffers: (unit: RunUnit) => Promise<RecoveryOffers>;
	/** ⭐ P7-6R R-1f — one recovery act on the unit's row, the run plan's rationale typed (`recover`). */
	readonly recover: (unit: RunUnit, act: RecoveryAct) => Promise<ActionOutcome>;
	/** The server's dump, through a fresh request context (`freshIntrospect`). */
	readonly read: () => Promise<Dump>;
	/** Archive the run as it stands and check it (`archiveUnit`): the capture folders the archive holds. */
	readonly archive: (call: ArchiveCall) => Promise<readonly string[]>;
	/** A screenshot into the lane's own folder; why not, if not. */
	readonly screenshot: (name: string) => Promise<string | null>;
	/** ⭐ E3 (C1) — half B's hands on the designer page and the clock; a half-B run without them is a lane error. */
	readonly author?: AuthoringHands;
	/**
	 * ⭐ `REG-D-112` (E3's review, finding 1) — archive the store as half B's authoring left it, into
	 * `lane/archive/00-authoring` (`archiveAuthoring`), whatever way the authoring ended. A half-B run without it is a lane
	 * error, as one without `author` is.
	 */
	readonly archiveAuthoring?: (dump: Dump) => Promise<void>;
	/**
	 * ⭐ E3 (C3) — set the test's timeout afresh, from its start: half B's, once its units are read
	 * (`phase7HalfBTestTimeoutMs`). Half A never calls it.
	 */
	readonly extendTimeout?: (ms: number) => void;
}

/**
 * ⭐⭐ THE RUN, IN ITS ORDER (D4, D5, D8, D11) — and its record, written as it goes, so a run cut off part-way leaves what
 * it reached:
 *   1. the boot record; a refused boot ends the run there, `refused-at-boot`, with nothing pressed;
 *   2. the PWA and the Undertaking (`setUp`), and its units — one per type, or the run ends here; ⭐ in half B, the PWA
 *      authored through the page and its units read from it, each by its id, and ⭐ `REG-D-112` the store ARCHIVED however
 *      the authoring ended (`authorThenArchive`, `00-authoring`) — and, paid, the LIMIT before the agent's root is pressed,
 *      a MODEL root's ~~worst case~~ ⭐ one try's reserve counted (`rootLimitCheck`; `REG-D-114` (14), as amended 2026-10-16),
 *      ⭐ and a root whose type the lane cannot find or read never pressed: the run ends `root-type-unreadable`, why in its
 *      detail (`typeUnreadableOf`; the lead's round-4 item 2);
 *   3. ~~Begin & Execute on the ROOT, then on each PHASE in order, each only after the one before has answered~~ ⭐⭐
 *      `JAN-EXEC` Phase 7, package M (`REG-D-135` (2); design D4-D7) — THE ORDER THE PAGE OFFERS: what each unit waits for is
 *      read from the store into the record (`order.dependencies`); a unit the page withholds for a LOOP ends the run
 *      `order-unresolvable` before any press, never a fallback to the tree's order (D5); then, ONE UNIT AT A TIME, the first
 *      in the tree's order of those the page OFFERS — the engine would start it: every unit it waits for accepted — is
 *      pressed (`order.pressed`), its answer kept raw, its state READ FROM THE STORE (`REG-F-540`), the run archived and
 *      checked. ⛔ A press with NO ANSWER ends the run there (`unansweredEnd`, D4). Before each press, the LIMIT, its whole
 *      worst case counted (D8, D16), or the run ends `paid-limit`; half B's root's type unreadable, `root-type-unreadable`.
 *      ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3 — design D79 (the lead's §8.71 ruling 54) — and before the limit, on the same read of the store, A
 *      PERSON'S STEP — a unit whose type declares the work HUMAN, which no current unit has as its parent (`isPersonStep`) — is never pressed: the run
 *      ends `paused-for-person` there, the step named, nothing past it pressed, and its final archive taken.
 *      A unit the page never offers is recorded not started, with the page's reason (`notStarted`; D4). ⛔ DRY, NOTHING IS
 *      PRESSED (D1): the root, which runs no model, waits for its children, and every unit the page offers before it is a
 *      model's — each offered row read and recorded not reached in a dry run (`DRY_PRESS_NOT_REACHED`);
 *   3b. ⭐ P7-6R R-1f — A UNIT THAT STOPPED AT ITS REVIEW IS RECOVERED BY THE RUN PLAN'S RULE, AS THE OPERATOR, before
 *      anything else is pressed (`REG-D-105` (4); `recoverByRule`): re-run the review if the row offers it, else re-run the
 *      work, the LIMIT checked first (D8); and a re-run refused again is abandoned. ⛔ A re-run with no answer
 *      ends the run as a Begin & Execute with none does (D4); ⭐ P7-6 B3 — "refused again" is the STORE's reading (a new
 *      plan whose step waits), and a re-run never made, or one that left the unit RUNNING or FAILED, is left as found;
 *   4. SIGN-OFF: ~~each phase that completed, then the root LAST~~ ⭐ (package M, D6) EACH UNIT'S, RIGHT AFTER ITS EXECUTION
 *      AND RECOVERY AND BEFORE THE NEXT PRESS — so a unit that waits for it can be offered — the page loaded afresh, the
 *      store read after every act, every refusal recorded and none asserted; a unit still stopped offers none, its row read
 *      and nothing pressed. Then, when the page offers nothing more, the final archive, `06-final`, and the run ends
 *      `complete` ⭐ — package O, D24: ONLY WHEN EVERY UNIT WAS PRESSED AND ITS SIGN-OFF ATTEMPTED; ~~`complete`~~ otherwise
 *      `withheld`, each unit never pressed or never signed off named, with the page's reason (`withheldUnitsOf`). ⭐ `E12F` F2 —
 *      THE LIMIT BEFORE EACH SIGN-OFF, its own worst case counted (`signOffWorstCase`): one that
 *      would cross it is not pressed, nor is anything after it, and the run ends `paid-limit`. ⭐ `E12F` F3 — A RECORD
 *      ASSURANCE ANSWERED WITH A REFUSAL, whose row, read afresh, then offers re-running the declared reviews that did not
 *      conclude, has them re-run ONCE by the rule (`REG-D-105` (4), `REG-D-112` (a)), the limit read first; accepted, Mark
 *      Satisfied follows; refused, the unit is left as found. ⛔ E12's re-review F1 — A SIGN-OFF ACT WITH NO ANSWER ENDS THE
 *      RUN THERE, as a Begin & Execute with none does (`unansweredEnd`, D4): its unit's declared reviews may still be running,
 *      so nothing is pressed beside them, and the final archive is taken. ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — D82, after D71 (`REG-D-166` (5),
 *      (6), (8); `REG-D-163` (2)) — A RECORD ASSURANCE ITS DECLARED REVIEWS REJECT, whose row offers no declared re-run: THE ROUND'S LOOP
 *      (`loopRound`) — the round's assurance stage, then the page read afresh: the sponsor's case, the Historian asked again, and the way back it offers
 *      (D71's re-run, D72's send-back, or the workhorse by this PWA's type where the way back is the person's choice) — each press's worst case counted
 *      first, with no count of the rounds; the sign-off again after every re-run; where it presses nothing more, the run ends ~~`withheld`~~ ⭐
 *      `paused-for-person` (L17c-3; design D79; the lead's §8.71 ruling 52), the case
 *      named. ~~DRY, THE ROOT'S SIGN-OFF STOPS BEFORE THE
 *      REVIEWER CALL (`REG-D-112` (b)) … the sign-off recorded `DRY_SIGN_OFF_NOT_REACHED`~~ ⛔ Package M (D7): a dry run
 *      presses no unit, so it reaches no sign-off;
 *   5. DRY, the model exchanges the store holds — read only now, AFTER the final archive, so that a model call anything
 *      here made is counted — and the run ends `dry-run-stop` (D1, D11).
 * ⛔ A throw ends the run `lane-error`, its record written before it is rethrown — save after a press with no answer,
 * whose end it keeps: the archive of a unit still running can fail, and must not relabel why the run ended.
 */
export async function runTheLane(r: {
	readonly boot: Boot;
	readonly lane: LanePaths;
	readonly hands: LaneHands;
	/** Writes out every POST still unanswered (`logPosts`). */
	readonly flushPosts: () => void;
}): Promise<RunRecord> {
	const { boot, lane, hands } = r;
	const continuation = boot.record.continuation;
	// ⭐ E3 (C1) — THE HALF, as the boot read it; a record written before E3 has none, and is half A's.
	const half: Phase7Half = boot.record.half ?? 'A';
	const record: RunRecord = {
		mode: boot.record.mode,
		half,
		...(continuation === undefined ? {} : { continued: true }),
		// ⭐ E3 (C2), D80 — fresh half A's five, declared. Read the others from the store.
		units: continuation === undefined && half === 'A' ? unpressed(PHASE7_ARCHIVE_UNITS) : [],
		authoring:
			continuation === undefined && half === 'B'
				? authoringRecordOf(PHASE7_HALF_B_REQUEST, boot.record.authorModel ?? null)
				: null,
		dryRun: null,
		end: null,
		problems: []
	};
	const end = (reason: EndReason, detail?: string): RunRecord => {
		record.end = {
			reason,
			at: new Date().toISOString(),
			...(detail === undefined ? {} : { detail })
		};
		r.flushPosts();
		writeRunRecord(lane, record);
		return record;
	};
	const note = (problem: string | null): void => {
		if (problem !== null) record.problems.push(problem);
	};
	/**
	 * The end a press with no answer reached, kept for a throw after it. ⭐⭐ L17b2 (ruling 14) — or the end the loop reached where it presses nothing
	 * more (`paused`): the sponsor decides, or the workhorse cannot be chosen — ~~`withheld`~~ ⭐ `paused-for-person` (L17c-3; design D79; the lead's
	 * §8.71 ruling 52), its case named; the run's loop then breaks, as for an act with no answer, and the final archive is taken. ⭐⭐ L17c-3 (ruling 54) —
	 * or the pause before a person's step (`pressCheck`), set here by the main loop, which then breaks the same way.
	 */
	const reached: { end: RunEnd | null } = { end: null };
	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 (§18; the lead's §27 reading 5) — THE HISTORIAN'S TIME BOUND, AS THE BOOT RECORDED WHAT THE SERVER WAS HANDED (its
	 * overlay), read by the product's own reader (`historianCallBound`): the loop's press bounds are computed from it (`phase7AssuranceStageMs`,
	 * `phase7HistorianAgainMs`). ⚠ A server handed none, or one the product does not take, runs no Historian, so its term is none: a paid boot is refused
	 * there (`historianRefusals`), and only a boot made by hand reaches the loop so.
	 */
	const historianBound = historianCallBound({
		[HISTORIAN_CALL_MS_VARIABLE]: boot.record.overlay[HISTORIAN_CALL_MS_VARIABLE] ?? undefined
	});
	const historianCallMs = historianBound.ok ? historianBound.ms : 0;
	writeOnce(lane.boot, boot.record);
	if (boot.refusals.length > 0) return end('refused-at-boot', boot.refusals.join('\n'));

	try {
		// ── 2. THE PWA AND THE UNDERTAKING ──────────────────────────────────────────────────────────────────────────
		// D80 — on continuation, open the recorded Undertaking and read its current composition by ID.
		// ⭐⭐ E3 (C1, C2) — HALF B AUTHORS IT THROUGH THE PAGE (`authorThePwa`), and its units are READ FROM THE PUBLISHED
		// PWA — ⭐ `REG-D-112` (finding 5) each BY ITS ID, which the record already holds — so what instantiation built
		// against the PWA's tree is the report's stage 2. Half A types §3.2's PWA, and holds the store to its five by their
		// titles, as before. ⭐ `REG-D-112` (finding 1) — and however half B's authoring ends, its store is archived first
		// (`authorThenArchive`), so even a run that stopped there is reported.
		let rowOf: (u: RunUnit) => ObjectRow | undefined;
		if (continuation !== undefined) {
			const { pwaId, undertakingId } = continuation;
			const { snapshot } = await hands.read();
			inheritedEventCount(snapshot, continuation.inheritedEventCutoff);
			if (!snapshot.pwas.some((pwa) => pwa.id === pwaId))
				throw new Error(`the continued run's recorded PWA ${pwaId} is absent from the store`);
			const undertaking = snapshot.undertakings.find((row) => row.id === undertakingId);
			if (undertaking?.state.pwaId !== pwaId)
				throw new Error(
					`the continued run's recorded Undertaking ${undertakingId} is absent or does not belong to PWA ${pwaId}`
				);
			const { units, rows, problems } = runUnitsForUndertaking(snapshot, pwaId, undertakingId);
			if (units.length === 0)
				throw new Error(`the continued run's recorded Undertaking ${undertakingId} has no current units`);
			record.units = unpressedTree(units);
			record.problems.push(...problems);
			rowOf = (u) => rows.get(u.unitId!);
			if (hands.openExisting === undefined) throw new Error('the lane cannot open an existing Undertaking');
			await hands.openExisting({ pwaId, undertakingId });
		} else if (record.authoring === null || record.authoring === undefined) {
			const created = await hands.setUp(note);
			const titles = [...created.keys()].sort(byCodeUnit);
			const declared = record.units.map((u) => u.title).sort(byCodeUnit);
			if (titles.join('\n') !== declared.join('\n'))
				throw new Error(
					`instantiation did not build one unit per type: the store holds ${JSON.stringify(titles)}, not ` +
						JSON.stringify(declared)
				);
			rowOf = (u) => created.get(u.title);
		} else {
			const authored = await authorThenArchive({ record, authoring: record.authoring, hands, lane, boot, note });
			if ('end' in authored) {
				// ⛔ DRY (C6), THE MODEL EXCHANGES ARE COUNTED AT THE STOP — on the dump the archive took there: the rehearsal sent
				// nothing, and the store must say so. With no dump, none is counted, and the verdict says the count is unread.
				if (authored.end.reason === 'dry-run-stop' && authored.dump !== null)
					record.dryRun = { modelExchanges: authored.dump.snapshot.modelExchanges.length };
				return end(authored.end.reason, authored.end.detail);
			}
			if (record.units.length === 0)
				return end('authoring-stopped', 'the Undertaking of the published PWA holds no unit: instantiation built none');
			rowOf = (u) => authored.rows.get(u.unitId!);
			// ⭐ C3 — THE TIMEOUT, RE-COUNTED FOR THE AGENT'S UNITS: the phases are the root's and the tree's, not §3.2's four. ⭐ And
			// each unit's sign-off for the policies the store says it declares (the lead's delegated decision of 2026-10-16,
			// registered as REG-D-114 (15)), read from the store the units were read from, the root's first.
			// ⭐ The review in parts, B6 (design D9) — and the authoring's share for the inventory its turn staged.
			hands.extendTimeout?.(
				phase7HalfBTestTimeoutMs(
					record.units.map((u) => declaredPolicyIdsOf(authored.snapshot, u.unitId!).length),
					record.authoring.parts
				)
			);
		}
		for (const u of record.units) u.unitId = rowOf(u)!.id;
		const root = record.units[0]!;
		const inheritedUnitIds = new Set(continuation === undefined ? [] : record.units.map((unit) => unit.unitId));
		const undertakingId = continuation?.undertakingId ?? str(rowOf(root)!.state.undertakingId);
		writeRunRecord(lane, record);

		// ── 3. EACH UNIT: BEGIN & EXECUTE, THE STORE READ, THE RUN ARCHIVED AND CHECKED ─────────────────────────────
		let capturesBefore: readonly string[] = [];
		const archive = async (
			name: string,
			unitId: string | null,
			refusal: string | null,
			dump: Dump
		): Promise<void> => {
			capturesBefore = await hands.archive({
				name,
				undertakingId,
				unitId,
				refusal,
				dump,
				capturesBefore
			});
		};
		/**
		 * ⭐ P7-6R R-1f — ONE RECOVERY ACT on a stopped phase: pressed with the run plan's rationale, its answer kept, the unit
		 * read from the STORE after it (`REG-F-540`), and the run record written. The end a press with no answer reached, or
		 * null. ⚠ No archive of its own: the unit's archive was taken after its Begin & Execute, and the final archive holds
		 * what the recovery added.
		 */
		const recoveryAct = async (
			unit: RunUnit,
			act: RecoveryAct,
			check: LimitCheck | null,
			/** ⭐ P7-6 B3 — the unit's last plan before a re-run, which its new plan B is told apart from; null for an abandonment. */
			planBefore: string | null
		): Promise<RunEnd | null> => {
			const outcome = await hands.recover(unit, act);
			keepPress(lane, unit, act, outcome);
			reached.end = unansweredEnd(unit.title, outcome, act);
			const answered = reached.end === null;
			// ⛔ E12's polish (the confirm's F1 residue, its general form) — THE ACT IS KEPT BEFORE THE STORE IS READ, as `run` keeps
			// a Begin & Execute's: a read that throws — or the page's reload before it — leaves the act and its bound in
			// lane/run.json, its `after` and `reading` null. ⛔ It was pushed only after the read, so such a throw lost it, and the
			// report's check of the lane's end found no act that outlasted its bound.
			const kept: RecoveryRecord = {
				act,
				rationale: RULE_RATIONALE[act],
				limitCheck: check,
				status: outcome.status,
				envelopeType: outcome.envelopeType,
				timedOutAfterMs: outcome.timedOutAfterMs,
				requestFailure: outcome.requestFailure,
				after: null,
				reading: null,
				refusal: answered && outcome.envelopeType !== 'success' ? refusalOf(outcome) : null,
				notPressed: null
			};
			unit.recovery.push(kept);
			writeRunRecord(lane, record);
			// ⚠ As a press: an `error` envelope or a redirect leaves the row gone, so the page is loaded afresh first.
			const rowGone = !['success', 'failure'].includes(outcome.envelopeType ?? '');
			if (reached.end === null && rowGone) await hands.showOverview();
			const { snapshot } = await hands.read();
			const after = unitStateOf(snapshot, unit.unitId!);
			// The kept act, completed by the read.
			unit.recovery.splice(-1, 1, {
				...kept,
				after,
				// ⭐ P7-6 B3 — READ FROM THE STORE: what the re-run came to, which is what the rule decides by.
				reading: act !== 'abandonPwu' && answered ? rerunReading(planBefore, snapshot, unit.unitId!) : null
			});
			unit.after = after;
			unit.stopped = stoppedAfter(outcome.envelopeType, after);
			writeRunRecord(lane, record);
			return reached.end;
		};
		/** An act the rule did not press, and why — the limit (D8), or a row that did not offer it (P7-6 B3). */
		const notPressed = (unit: RunUnit, act: RecoveryAct, check: LimitCheck | null, why: string): void => {
			unit.recovery.push({
				act,
				rationale: RULE_RATIONALE[act],
				limitCheck: check,
				status: null,
				envelopeType: null,
				timedOutAfterMs: null,
				requestFailure: null,
				after: null,
				reading: null,
				refusal: null,
				notPressed: why
			});
			writeRunRecord(lane, record);
		};
		/**
		 * ⭐⭐ P7-6R R-1f — THE RUN PLAN'S RULE ON ONE STOPPED PHASE (`REG-D-105` (4)): the row read afresh; re-run the review
		 * if the row offers it — a review that did not conclude — else re-run the work, with the findings; the LIMIT checked
		 * before the re-run, as between phases (D8); and a re-run refused again is abandoned. Returns the end a press with no
		 * answer reached, `'paid-limit'` when the limit stopped the re-run, or null.
		 * ⚠ A STOP THE ROW OFFERS NO RE-RUN FOR — a step that failed, which is R-2's; a substituted reviewer — is left as found,
		 * as before R-1, and never abandoned by the rule.
		 * ⭐⭐ P7-6 B3 (the fix round) — "REFUSED AGAIN" IS READ FROM THE STORE (`rerunReading`), never from "it stopped". ⛔ The
		 * rule abandoned on any stop after the re-run, and two are no such refusal: a press the server refused before
		 * dispatching anything (`not-made`: no plan B, the unit waiting as before — abandoned under a false rationale, the row's
		 * other re-run skipped), and a re-run that left the unit RUNNING or FAILED (`stopped-otherwise`, R-2's — whose row
		 * renders no abandonment's field, so the fill threw and ended the run `lane-error`, the final archive never taken).
		 * Each of those is left as found, recorded with the server's words. ⛔ And the abandonment is pressed only when the
		 * row, read again, OFFERS it: never a control the row does not offer.
		 */
		const recoverByRule = async (unit: RunUnit): Promise<RunEnd | 'paid-limit' | null> => {
			await hands.showOverview();
			const offers = await hands.recoveryOffers(unit);
			if (!offers.rerunReview && !offers.rerunWork) return null;
			const rerun: Exclude<RecoveryAct, 'abandonPwu'> = offers.rerunReview ? 'rerunReview' : 'rerunWork';
			const { snapshot } = await hands.read();
			// ⭐ The one rule (the lead's delegated decision of 2026-10-16, registered as REG-D-114 (14), as amended 2026-10-16): ~~the re-run's first
			// call~~ ~~⭐ R3-B's fix round (F1): the re-run's worst case (`RERUN_WORST_CASE`)~~ ⭐ `REG-D-114` (14), as amended
			// 2026-10-16: one try's reserve, as before a phase — the lane checks again before every later press.
			// ⭐⭐ Package L — D16 (`REG-D-135` (4)): ~~one try's reserve~~ — the re-run's WHOLE worst case: a re-run of the work runs the
			// unit again, its whole press; a re-run of the review re-runs the refused reviews alone, each up to 6 calls, read from
			// the store as the server reads them — and where the store names none, every review the stopped attempt could hold.
			const recorded = recordedReviewerCalls(snapshot);
			const refused = rerun === 'rerunReview' ? refusedReviewsOf(snapshot, unit.unitId!) : undefined;
			const reRunAhead = rerun === 'rerunWork' ? PHASE7_UNIT_REVIEWER_CALLS : phase7RereviewReviewerCalls(refused);
			let reRunCounted: string;
			if (rerun === 'rerunWork') reRunCounted = COUNTED_AHEAD.wholePress;
			else if (refused === undefined) reRunCounted = COUNTED_AHEAD.refusedReviewsUnread;
			else reRunCounted = COUNTED_AHEAD.refusedReviews(refused);
			const check = limitCheck(boot.prior as number, recorded, reRunAhead, reRunCounted);
			if (!check.allowed) {
				notPressed(unit, rerun, check, `the limit: ${check.total} of ${check.limit} reviewer calls (D8)`);
				return 'paid-limit';
			}
			const rerunEnd = await recoveryAct(unit, rerun, check, planIdOf(snapshot, unit.unitId!));
			// ⭐ B3 — only a re-run the store reads as REFUSED AGAIN goes on to the abandonment; any other is left as found.
			if (rerunEnd !== null || unit.recovery.at(-1)?.reading !== 'refused-again') return rerunEnd;
			// ⚠ LOADED AFRESH: a refusal leaves the page stale, and the row it shows may predate the re-run's own wait.
			await hands.showOverview();
			if (!(await hands.recoveryOffers(unit)).abandon) {
				notPressed(unit, 'abandonPwu', null, 'the row, read again after the re-run, offers no abandonment');
				return null;
			}
			return recoveryAct(unit, 'abandonPwu', null, null);
		};

		/** Begin & Execute on `unit`, then its state and its archive; the end it reached, if it reached one. */
		const run = async (unit: RunUnit): Promise<RunEnd | null> => {
			const outcome = await hands.beginExecute(unit);
			keepPress(lane, unit, 'beginExecute', outcome);
			unit.beginExecute = {
				status: outcome.status,
				envelopeType: outcome.envelopeType,
				timedOutAfterMs: outcome.timedOutAfterMs,
				requestFailure: outcome.requestFailure
			};
			reached.end = unansweredEnd(unit.title, outcome);
			// ⚠ An `error` envelope renders the error page, and a redirect leaves the page: either way the next unit's row
			// is gone, so the page is loaded again. A refusal (`failure`) leaves the page stale but its rows in place.
			if (
				reached.end === null &&
				outcome.envelopeType !== 'success' &&
				outcome.envelopeType !== 'failure'
			)
				await hands.showOverview();
			const dump = await hands.read();
			unit.after = unitStateOf(dump.snapshot, unit.unitId!);
			unit.stopped = stoppedAfter(outcome.envelopeType, unit.after);
			note(await hands.screenshot(unit.archive));
			await archive(
				unit.archive,
				unit.unitId,
				outcome.envelopeType === 'failure' ? refusalOf(outcome) : null,
				dump
			);
			writeRunRecord(lane, record);
			return reached.end;
		};

		// ⛔ `JAN-EXEC` Phase 7, package M (`REG-D-135` (2); design D6, D7) — ~~THE ROOT FIRST, THEN EACH PHASE IN THE TREE'S
		// ORDER, THE SIGN-OFFS AT THE END~~: the press-and-sign-off loop below, after the sign-off's acts it uses. ⛔ Pressed in
		// the tree's order, run-12's root ran before the phases whose work it was to reconcile (`REG-F-578`).
		const dry = boot.record.mode === 'dry';
		let reason: EndReason = dry ? 'dry-run-stop' : 'complete';

		// ── 4. SIGN-OFF: ~~each phase that completed, then the root, LAST~~ ⭐ (package M, D6) each unit's, right after its
		// execution and its recovery, before the next press — every refusal recorded ─────────────────────────────────────
		// ~~⭐ DRY TOO, BY THESE SAME ACTS (D11): no phase was pressed, so none completed, and the root is signed off alone.~~
		// ~~⛔ `E12F` F1 (`REG-D-112` (b)) — DRY, THE ROOT'S SIGN-OFF IS REHEARSED UP TO THE REVIEWER CALL AND NO FURTHER: since E2
		// Record Assurance asks the reviewer for one review per declared policy, and a dry run calls no model.~~ ⛔ Package M (D7):
		// a dry run presses no unit — the root waits for its children, each a model's — so it reaches no sign-off at all.
		/**
		 * The act's status and envelope, or that no answer came, and ⭐ its refusal in the server's words (E12's re-review F4) —
		 * ⭐ E12's polish — the store not read yet (`after` null).
		 */
		const pressedAct = (o: ActionOutcome): SignOffAct => ({
			status: o.status,
			envelopeType: o.envelopeType,
			timedOutAfterMs: o.timedOutAfterMs,
			requestFailure: o.requestFailure,
			refusal:
				o.timedOutAfterMs === null && o.requestFailure === null && o.envelopeType !== 'success' ? refusalOf(o) : null,
			after: null
		});
		/**
		 * The act, and the unit as the store reads it now (`REG-F-540`). ⛔ E12's polish (the confirm's F1 residue) — THE ACT IS
		 * KEPT ON THE UNIT'S RECORD FIRST (`kept`: the sign-off as it stands with this act), as `run` keeps a Begin & Execute's:
		 * the record was assigned only when `signOff` returned, so a read that threw — the server gone beside reviews still
		 * running — left lane/run.json no sign-off for the unit, and the report read the lane's own end as a problem with its
		 * inputs and the unit's sign-off as never attempted. ⛔ E12's polish (fix3's F1) — AND COMPLETED ON IT BY THE READ, and
		 * written, as `recoveryAct` completes its kept act: the read's state was only returned, so a throw in a later step,
		 * before the next act was kept — Mark Satisfied's wait, say — left lane/run.json the act with `after` null beside a
		 * read that had come back.
		 */
		const actOf = async (
			unit: RunUnit,
			o: ActionOutcome,
			kept: (act: SignOffAct) => SignOffRecord
		): Promise<SignOffAct> => {
			const act = pressedAct(o);
			unit.signOff = kept(act);
			writeRunRecord(lane, record);
			const done: SignOffAct = { ...act, after: unitStateOf((await hands.read()).snapshot, unit.unitId!) };
			unit.signOff = kept(done);
			writeRunRecord(lane, record);
			return done;
		};
		const none = {
			limitCheck: null,
			recordAssurance: null,
			rerunDeclared: null,
			rerunLimitCheck: null,
			markSatisfied: null,
			refused: null,
			notPressed: null
		} as const;
		/**
		 * ⭐⭐ `JAN-EXEC` Phase 7, package L16 — D71 — ONE ROUND OF A UNIT'S SIGN-OFF: ~~the first, which may press the rule's re-run of work its
		 * declared reviews rejected; or the one after that re-run, which never does (`rejectedRerun: false`), its action files suffixed
		 * (`AFTER_RERUN`)~~ ⭐⭐ (L17b2, D82: `REG-D-166` (8) — no count bounds the way back) any round, its NUMBER `n` — 0 for the unit's first sign-off,
		 * n after the n-th re-run of its work — its action files suffixed by it (`roundSuffix`), its record kept inside the round's before (`wrap`).
		 */
		interface SignOffRound {
			readonly n: number;
			readonly suffix: string;
			readonly wrap: (r: SignOffRecord) => SignOffRecord;
		}
		const FIRST_SIGN_OFF: SignOffRound = { n: 0, suffix: roundSuffix(0), wrap: (r) => r };
		/**
		 * ⭐ `E12F` F2 — the limit, read from the store now, with `unit`'s sign-off worst case counted (D8). ⭐ The merge of E12
		 * and E3 (J1) — in half B that worst case is the policies the PUBLISHED PWA's units declare, read from the same store
		 * (`declaredPolicyIdsOf`): the agent's units are no types of §3.2's PWA. ⭐⭐ AND THE BOUND THE PRESS IS WAITED FOR
		 * (`pressMs`; the lead's delegated decision of 2026-10-16, registered as REG-D-114 (15)), from the same count — Record
		 * Assurance's, and the rule's re-run's of the declared reviews: in half B for the unit's own declared policies
		 * (`phase7RecordAssuranceMs`), in half A §3.2's four policies' (`PHASE7_RECORD_ASSURANCE_MS`), unchanged. ⛔ Every
		 * press waited §3.2's four policies' reviews, so a unit of half B's declaring five could be abandoned at 4,140 s with
		 * its fifth review inside its own bound.
		 */
		const signOffLimit = async (unit: RunUnit): Promise<{ readonly check: LimitCheck; readonly pressMs: number }> => {
			const { snapshot } = await hands.read();
			const declared = half === 'B' ? declaredPolicyIdsOf(snapshot, unit.unitId!) : undefined;
			const ahead = signOffWorstCase(unit, declared);
			return {
				check: limitCheck(boot.prior as number, recordedReviewerCalls(snapshot), ahead, COUNTED_AHEAD.declaredReviews),
				pressMs: declared === undefined ? PHASE7_RECORD_ASSURANCE_MS : phase7RecordAssuranceMs(declared.length)
			};
		};
		const overLimit = (check: LimitCheck): string =>
			`the limit: ${check.total} of ${check.limit} reviewer calls, the sign-off's own ${check.ahead ?? 0} counted (D8; E12F F2)`;
		/**
		 * Mark Satisfied, after an ACCEPTED Record Assurance or an accepted re-run of the declared reviews — ⭐ E12's polish —
		 * `before`, the sign-off as it then stands, keeping the act before the store is read (`actOf`). ⛔ E12's re-review F1 —
		 * with no answer it ends the run, as ~~every act the lane presses~~ ⭐ E12's polish (fix3's F2): every act the lane presses
		 * through `pressFormAction` does (D4); the end is set before the store is read, so a read that fails keeps it.
		 */
		const satisfy = async (
			unit: RunUnit,
			before: SignOffRecord,
			round: SignOffRound
		): Promise<{ act: SignOffAct; refused: SignOffRecord['refused'] }> => {
			const green = await hands.markSatisfied(unit);
			keepPress(lane, unit, `markSatisfied${round.suffix}`, green);
			reached.end = unansweredEnd(unit.title, green, 'Mark Satisfied');
			const refused: SignOffRecord['refused'] =
				green.envelopeType === 'success' ? null : { act: 'Mark Satisfied', reason: refusalOf(green) };
			return { act: await actOf(unit, green, (act) => round.wrap({ ...before, markSatisfied: act, refused })), refused };
		};
		/**
		 * ⭐ Record Assurance, then — only if it was ACCEPTED — Mark Satisfied, asserting neither (D5). ⭐ `E12F` F1 — DRY, the
		 * row read and nothing pressed. ⭐ `E12F` F2 — the limit read first, its worst case counted; refused, nothing is pressed
		 * (the loop below then stops the lane). ⭐ `E12F` F3 — a Record Assurance ANSWERED with a refusal whose row, read
		 * afresh, offers re-running the declared reviews that did not conclude: re-run once by the rule, the limit read first;
		 * accepted, Mark Satisfied; refused, left as found. ⛔ E12's re-review F1 — an act with NO ANSWER sets the run's end
		 * (`reached`) before the store is read, and nothing more is pressed (the loop below then ends the run). ⭐⭐ L17b2 — D82 — a refused Record
		 * Assurance whose row offers no declared re-run: the round's loop (`loopRound`).
		 */
		const signOff = async (unit: RunUnit, round: SignOffRound = FIRST_SIGN_OFF): Promise<SignOffRecord> => {
			const { check, pressMs } = await signOffLimit(unit);
			if (!check.allowed) {
				const offered = await hands.recordAssuranceOffered(unit);
				return { ...none, offered, limitCheck: check, notPressed: offered ? overLimit(check) : null };
			}
			const assured = await hands.recordAssurance(unit, pressMs);
			if (assured === null) return { ...none, offered: false, limitCheck: check };
			keepPress(lane, unit, `recordAssurance${round.suffix}`, assured);
			const refusedAssurance = { act: 'Record Assurance' as const, reason: refusalOf(assured) };
			/** ⭐ E12's polish — the sign-off as it stands with Record Assurance: kept on the unit before each store read after it. */
			const assuredRecord = (act: SignOffAct): SignOffRecord => ({
				...none,
				offered: true,
				limitCheck: check,
				recordAssurance: act,
				refused: assured.envelopeType === 'success' ? null : refusedAssurance
			});
			// ⛔ E12's re-review F1 (D4; `REG-F-535`) — A RECORD ASSURANCE WITH NO ANSWER ENDS THE RUN: its declared reviews may
			// still be running on the server, and each records its calls only when it finishes, so a press beside them would run
			// two units' reviews at once against a limit read short of their calls.
			reached.end = unansweredEnd(unit.title, assured, 'Record Assurance');
			const assuredAct = await actOf(unit, assured, (act) => round.wrap(assuredRecord(act)));
			if (assured.envelopeType === 'success') {
				const green = await satisfy(unit, assuredRecord(assuredAct), round);
				return { ...none, offered: true, limitCheck: check, recordAssurance: assuredAct, markSatisfied: green.act, refused: green.refused };
			}
			const asRefused = assuredRecord(assuredAct);
			// ⛔ ONLY AN ANSWERED REFUSAL: a press with no answer may still be running its reviews on the server (D4), so the rule
			// presses nothing beside it, and ⭐ E12's re-review F1 — the run ends there.
			if (reached.end !== null) return asRefused;
			// ⭐ `E12F` F3 — THE RULE (`REG-D-105` (4), `REG-D-112` (a)): ⚠ the page loaded afresh, as the rule's own reads are —
			// a refusal leaves it stale. A row offering no declared re-run is left as found.
			await hands.showOverview();
			if (!(await hands.declaredRerunOffered(unit))) {
				// ⭐⭐ `JAN-EXEC` Phase 7, package L16 — D71 (`REG-D-163` (2)) — A UNIT ITS DECLARED REVIEWS REJECTED: its work re-run ~~ONCE~~ by the
				// rule, with their findings, the press's whole worst case counted first (`REG-D-135` (4)); then its sign-off again, ~~which never
				// presses this act again — a second rejection leaves it as found, and the run ends `withheld`, as today~~ (P7-6's rule (3), which
				// abandons, is not extended). ⭐⭐ L17b2 — D82 (`REG-D-166` (8)) — ~~`if (!round.rejectedRerun || !(await hands.rejectedRerunOffered(unit))) return
				// asRefused;`~~: AND BEFORE ANY WAY BACK, THE ROUND'S ASSURANCE STAGE — the round's loop, with no count (`loopRound`).
				return loopRound(unit, asRefused, round);
			}
			const rerun = await signOffLimit(unit);
			const rerunCheck = rerun.check;
			if (!rerunCheck.allowed) return { ...asRefused, rerunLimitCheck: rerunCheck, notPressed: overLimit(rerunCheck) };
			const again = await hands.rerunDeclared(unit, rerun.pressMs);
			keepPress(lane, unit, `rerunDeclaredReviews${round.suffix}`, again);
			/** ⭐ E12's polish — and as it stands with the rule's re-run: kept on the unit before each store read after it. */
			const rerunRecord = (act: SignOffAct): SignOffRecord => ({
				...asRefused,
				rerunLimitCheck: rerunCheck,
				rerunDeclared: act,
				refused: again.envelopeType === 'success' ? null : { act: 'Re-run the declared reviews', reason: refusalOf(again) }
			});
			// ⛔ E12's re-review F1 (D4) — the rule's re-run with no answer ends the run too: its reviews may still be running.
			reached.end = unansweredEnd(unit.title, again, 'Re-run the declared reviews');
			const againAct = await actOf(unit, again, (act) => round.wrap(rerunRecord(act)));
			if (again.envelopeType !== 'success') return rerunRecord(againAct);
			const green = await satisfy(unit, rerunRecord(againAct), round);
			return {
				...rerunRecord(againAct),
				markSatisfied: green.act,
				refused: green.refused
			};
		};
		/**
		 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — the lead's ruling 14 (§17.13 (4), accepted at §18) — WHERE THE LOOP PRESSES NOTHING MORE: the sponsor
		 * decides — the Historian recommends the sponsor's decision, or did not conclude twice — or the way back is the person's choice and the workhorse
		 * cannot be chosen. The run ends ~~`withheld`~~ ⭐ `paused-for-person` (L17c-3; design D79; the lead's §8.71 ruling 52), its detail `<title>: <why>`
		 * (for the sponsor's case, the page's statement, whole), and is archived as at
		 * every end: the end is set as an act with no answer sets it (`reached`), so the run's loop breaks, takes the final archive and ends there. ⛔ ~~No new
		 * end reason: `paused-for-person` is design D79's, package L17c's.~~ ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3 (design D79; the lead's §8.71 ruling 52) —
		 * THE END REASON IS D79'S OWN, `paused-for-person`: an ending the run plan allows (D82), which the paid verdict reads so (`laneVerdict`, ruling 55).
		 * The details are as before, byte for byte; D24's `withheld` stays the end of a run that left a unit never pressed or never signed off.
		 */
		const paused = (unit: RunUnit, rec: SignOffRecord, round: SignOffRound, detail: string): SignOffRecord => {
			// ⭐⭐ L17c-3 (D79; ruling 52) — ~~`reached.end = { reason: 'withheld', detail };`~~: the run paused for the person, its detail unchanged.
			reached.end = { reason: 'paused-for-person', detail };
			unit.signOff = round.wrap(rec);
			writeRunRecord(lane, record);
			return rec;
		};
		/** One press of the round's loop that calls a model: its limit, its act, and what it writes (`loopPress`). */
		interface LoopPress {
			/** The form action, and its action file's stem. */
			readonly action: 'runAssuranceStage' | 'rerunHistorian';
			readonly act: typeof STAGE_ACT | typeof HISTORIAN_AGAIN_ACT;
			readonly ahead: number;
			readonly counted: string;
			/** What the limit's note says it counted. */
			readonly countedNote: string;
			readonly press: () => Promise<ActionOutcome>;
			/** The record's fields for it: its limit check, and its act where it was pressed. */
			readonly fields: (check: LimitCheck, act?: SignOffAct) => Partial<SignOffRecord>;
		}
		/**
		 * ⭐⭐ L17b2 — D82 (ruling 20; §18) — ONE PRESS OF THE ROUND'S LOOP THAT CALLS A MODEL — the stage, or the Historian asked again: the limit read
		 * first, its worst case counted (refused: nothing pressed, its note recorded, and the run ends `paid-limit` by `limitStopped`); the press, waited for
		 * the bound its caller computed; kept before the store is read (`actOf`), its action file the round's own (`<action><suffix>`). Answered with success,
		 * the page is loaded afresh, as the rule's reads are; refused, or with no answer, the round stops there, the refusal standing (its act's name the
		 * page's), and an act with no answer sets the run's end (D4). ⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 4 (`REG-F-677`, as restated 2026-11-21) — and
		 * a later press of one act in the round, the Historian asked again a second time, kept under a name of its own, `<action><suffix>-<k>` (`keepPress`).
		 */
		const loopPress = async (
			unit: RunUnit,
			before: SignOffRecord,
			round: SignOffRound,
			p: LoopPress
		): Promise<{ readonly rec: SignOffRecord; readonly stopped: boolean }> => {
			const { snapshot } = await hands.read();
			const check = limitCheck(boot.prior as number, recordedReviewerCalls(snapshot), p.ahead, p.counted);
			if (!check.allowed)
				return {
					stopped: true,
					rec: { ...before, ...p.fields(check), notPressed: `the limit: ${check.total} of ${check.limit} reviewer calls, ${p.countedNote} counted (D8; REG-D-135 (4); D82)` }
				};
			const outcome = await p.press();
			keepPress(lane, unit, `${p.action}${round.suffix}`, outcome);
			const pressed = (act: SignOffAct): SignOffRecord => ({
				...before,
				...p.fields(check, act),
				refused: outcome.envelopeType === 'success' ? before.refused : { act: p.act, reason: refusalOf(outcome) }
			});
			reached.end = unansweredEnd(unit.title, outcome, p.act);
			const rec = pressed(await actOf(unit, outcome, (act) => round.wrap(pressed(act))));
			if (outcome.envelopeType !== 'success' || reached.end !== null) return { rec, stopped: true };
			await hands.showOverview();
			return { rec, stopped: false };
		};
		/**
		 * ⭐⭐ L17b2 — D82 with D72 (`REG-D-166` (1), (5); §15.3 (3)) — THE WORK SENT BACK, BY REPLACEMENT, TO `target`: pressed with the rule's rationale
		 * (`SEND_BACK_RATIONALE`), waited for as a sign-off act; it calls no model, so no limit is read before it, as none is before an abandonment or Mark
		 * Satisfied (§15.3 (3) counts it none). Kept before the store is read, its action file the round's own (`sendWorkBack<suffix>`), recorded with its
		 * target as the page offered it (`sendBack`). Answered with success, the faulty unit is superseded, and the lane's discovery takes its replacement in
		 * once the page offers no unit the run already holds (`follow`); refused, or with no answer, the round stops there, the refusal standing.
		 */
		const sendBack = async (
			unit: RunUnit,
			before: SignOffRecord,
			round: SignOffRound,
			target: SendBackOption,
			rationale?: string
		): Promise<SignOffRecord> => {
			const sent = await hands.sendWorkBack(unit, target.id, rationale);
			keepPress(lane, unit, `sendWorkBack${round.suffix}`, sent);
			const withSent = (act: SignOffAct): SignOffRecord => ({
				...before,
				sendBack: { targetId: target.id, targetTitle: target.title, act },
				refused: sent.envelopeType === 'success' ? before.refused : { act: SEND_BACK_ACT, reason: refusalOf(sent) }
			});
			reached.end = unansweredEnd(unit.title, sent, SEND_BACK_ACT);
			return withSent(await actOf(unit, sent, (act) => round.wrap(withSent(act))));
		};
		/**
		 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — design D82 with D72, D73 and D87 (`REG-D-166` (5), (6), (8); `REG-D-148`; the lead's rulings 3, 14, 15 and 20,
		 * §16 accepting §15.3 (2)) — THE ROUND'S LOOP, after a Record Assurance answered with a refusal whose row offers no declared re-run:
		 *   1. the round's assurance stage, where the row offers it — its two reviewer calls counted first, waited for up to the bound the boot's settings
		 *      give it (`phase7AssuranceStageMs`); refused, or with no answer, the round stops there;
		 *   2. then the page, read afresh: the sponsor's case — nothing more is pressed, the run ends ~~`withheld`~~ ⭐ `paused-for-person` (L17c-3; design
		 *      D79; the lead's §8.71 ruling 52), the page's statement named (`paused`); the
		 *      Historian asked again where offered — its one call counted first, waited for `phase7HistorianAgainMs` — then the page read again; else the way
		 *      back it offers: D71's re-run alone (`rerunRejected`); the send-back to the one unit offered, whatever its type (`sendBack`); or, the way back
		 *      the person's choice, the one candidate whose TYPE is the workhorse's (`PHASE7_WORKHORSE_TYPE`, read from the store by `typeNameOf`), or D71's
		 *      re-run where the rejected unit is itself of that type — none of that type, or more than one: nothing pressed, the run ends ~~`withheld`~~ ⭐
		 *      `paused-for-person` (L17c-3; D79), why named;
		 *   3. the sign-off again after every re-run, under this same rule (`rerunRejected`'s next round); after a send-back, the replacement taken in by the
		 *      lane's discovery (`follow`, L17a's) and pressed in the page's order, the faulty unit's successor signed off under this same rule.
		 * No count bounds the rounds: the spend limit does, each press's worst case counted first (`REG-D-135` (4)). ⭐ L17c-2b (design D106; `REG-F-677`) —
		 * Within a round the Historian's recorded judgment ends its asks (D73), since each press of the stage or of the re-ask adds one ask the round's rule
		 * counts, or is not answered with success and `loopPress` stops the round there. A row that offers nothing of it — no stage, no statement, no re-ask and
		 * no way back — is left as found, as before.
		 */
		const loopRound = async (unit: RunUnit, asRefused: SignOffRecord, round: SignOffRound): Promise<SignOffRecord> => {
			let rec = asRefused;
			// ── 1. THE ROUND'S ASSURANCE STAGE, where the row offers it (D72's "When"; ruling 3: no way back is offered before it).
			if (await hands.stageOffered(unit)) {
				const staged = await loopPress(unit, rec, round, {
					action: 'runAssuranceStage',
					act: STAGE_ACT,
					ahead: PHASE7_ASSURANCE_STAGE_REVIEWER_CALLS,
					counted: COUNTED_AHEAD.assuranceStage,
					countedNote: `the stage's ${PHASE7_ASSURANCE_STAGE_REVIEWER_CALLS} reviewer calls`,
					press: () => hands.runAssuranceStage(unit, phase7AssuranceStageMs(historianCallMs)),
					fields: (check, act) => ({ stageLimitCheck: check, ...(act === undefined ? {} : { stage: act }) })
				});
				if (staged.stopped) return staged.rec;
				rec = staged.rec;
			}
			// ── 2. THE PAGE, READ AFRESH: the sponsor's case; the Historian asked again, then read again; then the way back it offers.
			for (;;) {
				const said = await hands.sponsorDecides(unit);
				if (said !== null) return paused(unit, { ...rec, sponsorDecides: said }, round, `${unit.title}: ${said}`);
				if (!(await hands.historianAgainOffered(unit))) break;
				const asked = await loopPress(unit, rec, round, {
					action: 'rerunHistorian',
					act: HISTORIAN_AGAIN_ACT,
					ahead: PHASE7_HISTORIAN_AGAIN_REVIEWER_CALLS,
					counted: COUNTED_AHEAD.historianAgain,
					countedNote: `the Historian's ${PHASE7_HISTORIAN_AGAIN_REVIEWER_CALLS} call`,
					press: () => hands.rerunHistorian(unit, phase7HistorianAgainMs(historianCallMs)),
					fields: (check, act) => ({ historianAgainLimitCheck: check, ...(act === undefined ? {} : { historianAgain: act }) })
				});
				if (asked.stopped) return asked.rec;
				rec = asked.rec;
			}
			const rerunOffered = await hands.rejectedRerunOffered(unit);
			const candidates = await hands.sendBackOffered(unit);
			if (!rerunOffered && candidates.length === 0) return rec;
			if (continuation !== undefined && !hasCurrentWayBack((await hands.read()).snapshot, continuation)) {
				const kind = await hands.wayBackKind(unit);
				if (kind === 'PERSON_CHOOSES')
					return paused(unit, rec, round, `${unit.title}: First way back: the recorded diagnosis names no eligible unit. The sponsor decides.`);
				if (kind === 'RERUN_IN_PLACE' && rerunOffered && candidates.length === 0)
					return rerunRejected(unit, rec, round, REJECTED_RERUN_RATIONALE +
						'\n\nThe recorded diagnosis names the rejected unit. REG-D-166.');
				if (kind === 'SEND_BACK' && !rerunOffered && candidates.length === 1)
					return sendBack(unit, rec, round, candidates[0]!, SEND_BACK_RATIONALE +
						'\n\nThe recorded diagnosis names the earlier unit selected for replacement. REG-D-166.');
				throw new Error('the first continued way back has no matching recorded choice and form');
			}
			// D82's ordinary choices apply on a fresh lane and after a committed continued way back.
			if (candidates.length === 0) return rerunRejected(unit, rec, round);
			if (!rerunOffered && candidates.length === 1) return sendBack(unit, rec, round, candidates[0]!);
			// ── THE PERSON'S CHOICE (ruling 15): the one candidate of the workhorse's TYPE, read from the store — the rejected unit itself, by D71's re-run, among
			// them where the page offers that re-run.
			const { snapshot } = await hands.read();
			const ofType = [...(rerunOffered ? [{ id: unit.unitId!, title: unit.title }] : []), ...candidates].filter(
				(c) => typeNameOf(snapshot, c.id) === PHASE7_WORKHORSE_TYPE
			);
			if (ofType.length !== 1) {
				const found = ofType.length === 0 ? 'no candidate' : `${ofType.length} candidates`;
				return paused(unit, rec, round, `${unit.title}: the way back is the person’s choice, and ${found} of the type ${PHASE7_WORKHORSE_TYPE}`);
			}
			const chosen = ofType[0]!;
			return chosen.id === unit.unitId ? rerunRejected(unit, rec, round) : sendBack(unit, rec, round, chosen);
		};
		/**
		 * ⭐⭐ `JAN-EXEC` Phase 7, package L16 — D71 (`REG-D-163` (2); the live-run design's rule (2), as amended 2026-11-14) — THE RULE'S RE-RUN
		 * OF THE WORK A UNIT'S DECLARED REVIEWS REJECTED, ~~ONCE~~ ⭐⭐ (L17b2, D82) EACH TIME THE ROUND'S RECORDS OFFER IT: the limit read first, the re-run's
		 * WHOLE press counted (`REG-D-135` (4); it runs the unit's work again, `PHASE7_UNIT_REVIEWER_CALLS`); the act pressed and kept, its action file the
		 * round's own (`rerunRejectedWork<suffix>`); answered with success — the work ran again and its step completed — the unit's sign-off again
		 * (`signOff`, ~~its round `rejectedRerun: false`, so never this act again~~ ⭐⭐ the next round, under the same rule), the page loaded afresh;
		 * answered otherwise, left as found (a re-run stopped at its floor included: no rule is extended to it — the builder's reading).
		 * ⛔ A press with no answer sets the run's end (D4), and nothing more is pressed. ⭐⭐ L17b2 — a re-run answered with success leaves the round's
		 * refusal standing (~~`refused: null`~~): the round's sign-off is unfinished, and the round after it says what followed (`afterRerun`).
		 */
		const rerunRejected = async (
			unit: RunUnit,
			asRefused: SignOffRecord,
			round: SignOffRound,
			rationale?: string
		): Promise<SignOffRecord> => {
			const { snapshot } = await hands.read();
			const check = limitCheck(
				boot.prior as number,
				recordedReviewerCalls(snapshot),
				PHASE7_UNIT_REVIEWER_CALLS,
				COUNTED_AHEAD.wholePress
			);
			if (!check.allowed)
				return {
					...asRefused,
					rejectedRerunLimitCheck: check,
					notPressed: `the limit: ${check.total} of ${check.limit} reviewer calls, the re-run's whole press counted (D8; REG-D-135 (4); REG-D-163 (2))`
				};
			const again = await hands.rerunRejectedWork(unit, rationale);
			keepPress(lane, unit, `rerunRejectedWork${round.suffix}`, again);
			const pressedRecord = (act: SignOffAct): SignOffRecord => ({
				...asRefused,
				rejectedRerunLimitCheck: check,
				rejectedRerun: act,
				refused: again.envelopeType === 'success' ? asRefused.refused : { act: REJECTED_RERUN_ACT, reason: refusalOf(again) }
			});
			reached.end = unansweredEnd(unit.title, again, REJECTED_RERUN_ACT);
			const againAct = await actOf(unit, again, (act) => round.wrap(pressedRecord(act)));
			if (again.envelopeType !== 'success' || reached.end !== null) return pressedRecord(againAct);
			// ⭐ ITS SIGN-OFF AGAIN — the declared reviews asked again, of the new work — ~~and never this act again~~ ⭐⭐ (L17b2, D82) the next round, under
			// the same rule, its files its own (`roundSuffix`). ⚠ LOADED AFRESH.
			await hands.showOverview();
			const next = round.n + 1;
			const after = await signOff(unit, {
				n: next,
				suffix: roundSuffix(next),
				wrap: (r) => round.wrap({ ...pressedRecord(againAct), afterRerun: r })
			});
			return { ...pressedRecord(againAct), afterRerun: after };
		};
		/**
		 * ⭐⭐ Package L16 — D71 — whether a limit check refused a press of this sign-off, or of the one after its re-run (D8). ⭐⭐ L17b2 — D82 — or the
		 * round's stage, or the Historian asked again, in any round.
		 */
		const limitStopped = (r: SignOffRecord | undefined): boolean =>
			r !== undefined &&
			(r.limitCheck?.allowed === false ||
				r.rerunLimitCheck?.allowed === false ||
				r.rejectedRerunLimitCheck?.allowed === false ||
				r.stageLimitCheck?.allowed === false ||
				r.historianAgainLimitCheck?.allowed === false ||
				limitStopped(r.afterRerun));
		// ── 3. ⭐⭐ THE ORDER — ONLY WHAT THE PAGE OFFERS, ONE UNIT AT A TIME (`JAN-EXEC` Phase 7, package M; `REG-D-135` (2); design
		// D4-D7) ──────────────────────────────────────────────────────────────────────────────────────────────────────────
		// The page offers Begin & Execute where the engine would start the unit — every unit it waits for ACCEPTED~~, nothing it
		// requires unproduced~~ (⛔ struck 2026-10-26, package O, D21: an input expected from outside withholds nothing)
		// (`MarkPwuReady`; the page's offer reads the same rule). So the lane presses nothing the engine
		// would refuse, and the root, which waits for its children, runs last. ⭑ The tree's order breaks ties only.
		// ⛔ ~~P5 package B (F3) — a phase the store read ABANDONED held the root's sign-off (`rootHeldOverAbandoned`)~~: an
		// abandoned producer now leaves its consumers unstarted, the root among them (D4), so no root is signed off over one.
		record.order = { dependencies: dependenciesBySlug((await hands.read()).snapshot, record.units), pressed: [] };
		writeRunRecord(lane, record);
		let currentUnits: readonly RunUnit[] = record.units;
		const currentRoot = (): RunUnit => currentUnits[0] ?? root;
		/** ⭐ D4, D6 — every unit the lane did not press, recorded not started, with what the page last showed of it. */
		const notStartedFrom = (offers: ReadonlyMap<string, StartOffer>): void => {
			for (const u of currentUnits) {
				if (u.beginExecute !== null || u.notStarted !== null || acceptedState(u.recordedState?.lifecycleState ?? '')) continue;
				const offer = offers.get(u.unitId!);
				if (u.recordedState?.executionState === 'WAITING' && u.inheritedWait !== undefined)
					u.notStarted = inheritedWaitSummary(u.inheritedWait.offers);
				else if (u.recordedState?.assuranceState === 'REJECTED')
					u.notStarted = 'the inherited rejected sign-off remains unresolved';
				else
					u.notStarted = dry && offer?.offered === true ? DRY_PRESS_NOT_REACHED : notStartedBecause(offer);
			}
			writeRunRecord(lane, record);
		};
		/**
		 * ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72 (`REG-D-166` (1)) — WHAT A REPLACEMENT MADE ON THE PAGE CHANGED, TAKEN INTO THE RECORD
		 * (`discoveredUnits`): each unit it proposed appended, unpressed; each unit it superseded marked so; and the order's record of what each
		 * unit waits for read again, through the links (`dependenciesBySlug`) — a superseded unit, out of the current composition, waits for none
		 * there, and its `supersededBy` says why. True when anything was appended or marked.
		 */
		const follow = (snapshot: EngineSnapshot): boolean => {
			const found = discoveredUnits(snapshot, undertakingId, record.units);
			const marked = found.superseded.filter((s) => {
				const unit = record.units.find((u) => u.unitId === s.unitId);
				if (unit === undefined || unit.supersededBy === s.by) return false;
				unit.supersededBy = s.by;
				return true;
			});
			if (found.added.length === 0 && marked.length === 0) return false;
			record.units.push(...found.added);
			record.order = { dependencies: dependenciesBySlug(snapshot, record.units), pressed: record.order?.pressed ?? [] };
			writeRunRecord(lane, record);
			return true;
		};
		/** D80: refresh successor IDs and tree order, keeping retired entries in the historical lane record. */
		const refreshContinued = (snapshot: EngineSnapshot): void => {
			if (continuation === undefined) return;
			follow(snapshot);
			const byId = new Map(record.units.map((unit) => [unit.unitId, unit]));
			const { units } = runUnitsForUndertaking(snapshot, continuation.pwaId, undertakingId);
			currentUnits = units.map(({ unitId }) => byId.get(unitId)!);
			for (const unit of currentUnits) {
				if (unit.beginExecute !== null || !inheritedUnitIds.has(unit.unitId)) continue;
				unit.recordedState = unitStateOf(snapshot, unit.unitId!);
				if (acceptedState(unit.recordedState.lifecycleState ?? '')) unit.notStarted = null;
			}
		};
		/** Read the actual current rows. A continued execution wait belongs to the active operator. */
		const offersNow = async (): Promise<ReadonlyMap<string, StartOffer>> => {
			await hands.showOverview();
			if (continuation !== undefined) {
				const { snapshot } = await hands.read();
				refreshContinued(snapshot);
				if (!dry) {
					for (const unit of currentUnits) {
						if (
							unit.signOff !== null ||
							unit.recordedState?.lifecycleState !== 'EXECUTING' ||
							unit.recordedState.executionState !== 'WAITING' ||
							unit.inheritedWait !== undefined
						)
							continue;
						const waiting = activeWaitOf(snapshot, unit.unitId!);
						if (waiting !== null)
							unit.inheritedWait = { ...waiting, offers: await hands.recoveryOffers(unit) };
					}
					writeRunRecord(lane, record);
				}
			}
			return hands.startOffers(currentUnits);
		};
		let offers = await offersNow();
		// ⛔ D5 — A LOOP ENDS THE RUN BEFORE ANY PRESS: no unit of it can ever start, and the page names it. ⛔ NEVER A FALLBACK
		// TO THE TREE'S ORDER, which would start a unit whose producers the loop holds unaccepted forever.
		const looped = currentUnits.filter((u) => offers.get(u.unitId!)?.kinds.includes('loop') === true);
		if (looped.length > 0) {
			notStartedFrom(offers);
			const loopedReasons = looped
				.map((u) => `${u.title} — ${offers.get(u.unitId!)?.reason ?? 'in a loop'}`)
				.join('; ');
			return end(
				'order-unresolvable',
				`${loopedReasons}: no unit of a ` +
					'loop can ever start, so nothing is pressed and the tree’s order is never used instead (D5; REG-D-135 (2))'
			);
		}
		/**
		 * ⭐ D8, D16 (`REG-D-135` (4)) — THE CHECK BEFORE A PRESS: a phase counts its whole press's worst case; half B's root, the
		 * agent's, a MODEL root's whole press or none (`rootLimitCheck`), and a root whose type the lane cannot read is never
		 * pressed (`root-type-unreadable`; the lead's round-4 item 2); §3.2's root runs no model, and half A's is unchecked.
		 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3 — design D79, "The lane" (`REG-D-166` (6), (7); `REG-F-644`; the lead's §8.71 ruling 54) — AND FIRST, ON THE
		 * SAME READ AND BEFORE ANY LIMIT IS READ, A PERSON'S STEP (`isPersonStep`): a unit whose type declares the work HUMAN, which no current unit has as its
		 * parent, is never pressed — the check answers the pause (`pause`), its detail naming the step, and the loop below ends the run there, its final
		 * archive taken. §3.2's root, a HUMAN composite with current children, is no person's step, and is checked as before.
		 */
		const pressCheck = async (unit: RunUnit): Promise<LimitCheck | null | RunEnd | { readonly pause: RunEnd }> => {
			const { snapshot } = await hands.read();
			if (isPersonStep(unit.unitId!, snapshot.pwus, snapshot.pwuTypes))
				return {
					pause: {
						reason: 'paused-for-person',
						detail: `${unit.title}: a person’s step, its type declaring the work HUMAN: not pressed by the lane (D79)`
					}
				};
			if (unit !== currentRoot())
				return limitCheck(
					boot.prior as number,
					recordedReviewerCalls(snapshot),
					PHASE7_UNIT_REVIEWER_CALLS,
					COUNTED_AHEAD.wholePress
				);
			if (half !== 'B' && continuation === undefined) return null;
			const unreadable = typeUnreadableOf(snapshot, unit.unitId!);
			if (unreadable !== null)
				return {
					reason: 'root-type-unreadable',
					detail:
						`the root’s type cannot be read (${unreadable}): whether its press runs a model, and so what the limit must ` +
						'count before it, cannot be decided, so it is not pressed (D8; REG-D-112, finding 2)'
				};
			return rootLimitCheck(boot.prior as number, snapshot, unit.unitId!);
		};
		/** Enter the existing sign-off loop at the page's current offer, with no replay of its inherited presses. */
		const resumeRejection = async (): Promise<RunUnit | undefined> => {
			const inheritedSignOff: SignOffRecord = { ...none, offered: false };
			for (const unit of currentUnits) {
				const state = unit.recordedState;
				if (
					unit.signOff !== null ||
					state?.lifecycleState !== 'UNDER_ASSURANCE' ||
					state.executionState !== 'SUCCEEDED' ||
					state.assuranceState !== 'REJECTED'
				)
					continue;
				const resumed = await loopRound(unit, inheritedSignOff, FIRST_SIGN_OFF);
				if (resumed === inheritedSignOff && reached.end === null) continue;
				unit.signOff = resumed;
				writeRunRecord(lane, record);
				return unit;
			}
			return undefined;
		};
		for (;;) {
			// ⛔ DRY, NOTHING IS PRESSED (D1): every unit the page offers first is a model's, and the root waits for them (D7).
			if (dry) break;
			const resumed = continuation === undefined ? undefined : await resumeRejection();
			if (resumed !== undefined) {
				if (reached.end !== null) break;
				if (limitStopped(resumed.signOff ?? undefined)) {
					reason = 'paid-limit';
					break;
				}
				offers = await offersNow();
				continue;
			}
			// ⭐ D6 — THE NEXT PRESS: of the units the page offers and the lane has not pressed, the first in the tree's order.
			const next = currentUnits.find(
				(u) =>
					u.beginExecute === null &&
					u.notStarted === null &&
					!acceptedState(u.recordedState?.lifecycleState ?? '') &&
					offers.get(u.unitId!)?.offered === true
			);
			if (next === undefined) {
				// ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72 (`REG-D-166` (1)) — BEFORE THE PRESSES END, A REPLACEMENT MADE ON THE PAGE IS
				// FOLLOWED: the store read once more, and each unit it proposed taken into the record (`follow`); a unit taken in, the page is asked
				// again, and the units it offers are pressed in its order. ⭑ The lane presses nothing new itself in L17a: L17b's rule presses the act.
				if (!follow((await hands.read()).snapshot)) break;
				offers = await offersNow();
				continue;
			}
			const checked = await pressCheck(next);
			// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3 — design D79 (the lead's §8.71 ruling 54) — A PERSON'S STEP: not pressed, nor its limit read, nor
			// anything past it; the run pauses here. ⛔ Never by the return below, which takes no final archive: the end is set as the loop's own pauses set
			// it (`reached`, as `paused` does), so the loop breaks, the final archive is taken, and the run ends there, after it.
			if (checked !== null && 'pause' in checked) {
				reached.end = checked.pause;
				break;
			}
			if (checked !== null && 'reason' in checked) {
				notStartedFrom(offers);
				return end(checked.reason, checked.detail);
			}
			next.limitCheck = checked;
			writeRunRecord(lane, record);
			if (checked !== null && !checked.allowed) {
				// ⛔ Round 4's check, F2 — for the root, the end's words say what the check counted (`counted`), and cite the
				// ruling the count is, `REG-D-135` (4).
				if (next === currentRoot()) {
					notStartedFrom(offers);
					return end(
						'paid-limit',
						`the limit, before the root’s press: ${checked.total} of ${checked.limit} reviewer calls, ` +
							`${checked.ahead} ahead (${checked.counted}) counted (D8; REG-D-112; REG-D-135 (4))`
					);
				}
				reason = 'paid-limit';
				break;
			}
			next.upstreamNotAssured = upstreamNotAssured((await hands.read()).snapshot, next.unitId!);
			record.order.pressed.push(next.slug);
			// ⛔ D4 — A PRESS WITH NO ANSWER ENDS THE RUN THERE: the server may still be running the unit (`REG-F-535`).
			const ended = await run(next);
			if (ended !== null) {
				notStartedFrom(offers);
				return end(ended.reason, ended.detail);
			}
			// ⭐ P7-6R R-1f — a unit that stopped is recovered by the run plan's rule before anything else is pressed.
			if (next.stopped === true) {
				const recovered = await recoverByRule(next);
				if (recovered === 'paid-limit') {
					reason = 'paid-limit';
					break;
				}
				if (recovered !== null) {
					notStartedFrom(offers);
					return end(recovered.reason, recovered.detail);
				}
			}
			// ⭐⭐ D6 — ITS SIGN-OFF, BEFORE THE NEXT PRESS (the lead's decision, flagged in `REG-D-135`): Record Assurance, then Mark
			// Satisfied, each with the limit read first (package L) — a unit that waits for this one is offered only once it is
			// accepted. A unit still stopped offers none: its row is read, and nothing pressed. ⚠ LOADED AFRESH: after an `error`
			// envelope the page is the error page, and after a redirect it is another page (round 2's fix pass).
			await hands.showOverview();
			next.signOff =
				next.stopped === false ? await signOff(next) : { ...none, offered: await hands.recordAssuranceOffered(next) };
			writeRunRecord(lane, record);
			// ⛔ E12's re-review F1 (D4; `REG-F-535`) — A SIGN-OFF ACT WITH NO ANSWER: nothing is pressed beside it, and the run ends
			// for it once the final archive is taken.
			if (reached.end !== null) break;
			// ⛔ `E12F` F2 — THE LIMIT REFUSED THIS SIGN-OFF, OR THE RULE'S RE-RUN IN IT: the run ends `paid-limit`, and nothing
			// later is pressed (D8).
			// ⭐⭐ Package L16 — D71 — or the rule's re-run of its rejected work, or a press of its sign-off after that re-run.
			if (limitStopped(next.signOff)) {
				reason = 'paid-limit';
				break;
			}
			offers = await offersNow();
		}
		if (continuation === undefined) notStartedFrom(offers);
		note(await hands.screenshot(FINAL_ARCHIVE));
		const final = await hands.read();
		if (continuation !== undefined) {
			refreshContinued(final.snapshot);
			notStartedFrom(offers);
		}
		await archive(FINAL_ARCHIVE, null, null, final);
		// D1, D80: read after the final archive. Exclude the IDs in the immutable capture, including when
		// a new exchange was already present at the lane's first read.
		if (dry) {
			const { modelExchanges } = (await hands.read()).snapshot;
			if (continuation === undefined) {
				record.dryRun = { modelExchanges: modelExchanges.length };
			} else {
				const inherited = new Set(continuation.inheritedExchangeIds);
				record.dryRun = { modelExchanges: modelExchanges.filter(({ id }) => !inherited.has(id)).length };
			}
		}
		if (reached.end !== null) return end(reached.end.reason, reached.end.detail);
		// ⭐⭐ `JAN-EXEC` Phase 7, package O — D24 (design revision 3) — `complete` ONLY WHEN EVERY UNIT WAS PRESSED AND ITS SIGN-OFF
		// ATTEMPTED: a run whose presses ended with a unit the page never offered, or one pressed and never signed off, ends
		// `withheld`, each unit named with the page's reason (`withheldUnitsOf`). ⛔ It ended `complete`, whatever it never pressed.
		const withheld = reason === 'complete' ? withheldUnitsOf(record) : [];
		return withheld.length > 0 ? end('withheld', withheld.join('; ')) : end(reason);
	} catch (e) {
		const why = e instanceof Error ? e.message : String(e);
		if (record.end === null)
			end(
				reached.end?.reason ?? 'lane-error',
				reached.end === null ? why : `${reached.end.detail}; then: ${why}`
			);
		throw e;
	}
}

/**
 * ~~⭐ D11 — why the dry run's sign-off of the root is not PROVED …~~ ~~⛔⛔ `E12F` F1 (`REG-D-112` (b)) — why the dry run's
 * REHEARSAL of the root's sign-off is not what a dry run's must be (`rootSignOffShortfalls`)~~ ⛔⛔ `JAN-EXEC` Phase 7,
 * package M (`REG-D-135` (2); design D6, D7) — A DRY RUN NO LONGER PRESSES THE ROOT, OR SIGNS IT OFF: the root waits for its
 * children, and each of half A's is a model's, so a dry run presses nothing. What it rehearses instead is THE ORDER: why it
 * is not the one it was meant to be, one line each; none when it is — the order recorded (what each unit waits for); NOTHING
 * pressed; the units the page offered read and recorded not reached in a dry run (`DRY_PRESS_NOT_REACHED`), one at least; and
 * the root withheld, the page's reason recorded (`notStarted`), as D7 moves it last. D80's continued rehearsal
 * records what the page actually offered on each current unit, even when no unit can start or the root is offered.
 */
function dryOrderShortfalls(record: RunRecord): string[] {
	const pressed = record.units.filter((u) => u.beginExecute !== null).map((u) => u.title);
	const shortfalls = [
		...(record.order === null || record.order === undefined
			? ['the dry run recorded no order: what each unit waits for was not read from the store']
			: []),
		...(pressed.length === 0
			? []
			: [`the dry run pressed ${pressed.join(', ')}: a dry run presses no unit, each it would press running a model (D1)`])
	];
	if (record.continued === true)
		return [
			...shortfalls,
			...record.units
				.filter(
					(unit) =>
						unit.supersededBy === undefined &&
						!acceptedState(unit.recordedState?.lifecycleState ?? '') &&
						unit.beginExecute === null &&
						unit.notStarted === null
				)
				.map((unit) => `the continued dry run recorded no start observation for ${unit.title} (${unit.unitId})`)
		];
	const root = record.units[0];
	if (!record.units.some((u) => u.notStarted === DRY_PRESS_NOT_REACHED))
		shortfalls.push('the dry run rehearsed no press: no unit the page offered was read and recorded not reached in a dry run');
	if (root?.beginExecute !== null || root.notStarted?.startsWith('not started: ') !== true)
		shortfalls.push(
			`the dry run did not show the root withheld for the units it waits for (D7): ${root?.notStarted ?? 'nothing recorded'}`
		);
	return shortfalls;
}

/**
 * ⭐ E3 (C6) — why half B's dry rehearsal is not the one it was meant to be, one line each: it made the agent's draft,
 * pressed no Send — authoring is a model call — and the store, read at the stop, holds no model exchange. ⭐ `REG-D-112`
 * (E3's re-review, finding 3) — AND ITS ARCHIVE WAS TAKEN: one that fails at the stop is recorded beside it
 * (`archiveFailure`), no longer the `lane-error` this verdict refused, and the authoring archive is the one
 * archive-and-check cycle half B's rehearsal reaches.
 */
function halfBDryShortfalls(record: RunRecord): string[] {
	const a = record.authoring;
	const exchanges = record.dryRun?.modelExchanges ?? null;
	const archiveFailure = a?.archiveFailure ?? null;
	return [
		...(a?.pwaId ? [] : ['the dry run made no draft for the agent to author into']),
		...(a?.sent === false
			? []
			: ['the dry run sent the request: authoring is a model call, and a dry run calls none (design §4 C6)']),
		...(exchanges === 0
			? []
			: [`the dry run recorded ${exchanges ?? 'an unread number of'} model exchange(s)`]),
		...(archiveFailure === null
			? []
			: [`the dry run’s authoring archive failed, so the archive it rehearses is not proved: ${archiveFailure}`])
	];
}

/**
 * ⭐ WHAT THE SPEC ASSERTS OF ITS OWN MACHINERY, once the record is written: why this run is not the run it was meant to
 * be, one line each; none when it is. ~~PAID, it must COMPLETE.~~ ⭐⭐ (`JAN-EXEC` Phase 7, package L17c-3; design D79, D82; the lead's §8.71
 * ruling 55) PAID, it must COMPLETE, or end `paused-for-person`: a pause is an ending the run plan allows (D82's P7-3), so it holds nothing. DRY, it
 * must stop where a dry run stops, having PROVED THE
 * ROOT'S PRESS (§6 P7-2: "the dry run also proves one press, its saved response and one archive-and-check cycle"):
 * answered `success`, the store reading its execution and its step SUCCEEDED — AND THE ROOT'S SIGN-OFF REHEARSED UP TO THE
 * REVIEWER CALL (~~design §6 P7-2 D11: … Record Assurance and Mark Satisfied each answered `success`, and the store … reading
 * the root SATISFIED~~ ⛔ `E12F` F1, `REG-D-112` (b)): its row offering Record Assurance, nothing pressed, the sign-off
 * recorded not reached in a dry run — and no model exchange recorded, counted after the sign-off.
 * ⚠ Everything the run is FOR — which phase completed, what each review said — is the report's, never asserted here.
 */
export function laneVerdict(record: RunRecord): string[] {
	const wanted: EndReason = record.mode === 'paid' ? 'complete' : 'dry-run-stop';
	const ended = record.end;
	// ⭐⭐ L17c-3 (D79, D82; ruling 55) — a paid run that ended paused for the person ended as the run plan allows: nothing to say of it. ⛔ A dry run
	// presses nothing (D1), so it cannot reach a pause: it is held to `dry-run-stop`, as before.
	if (record.mode === 'paid' && ended?.reason === 'paused-for-person') return [];
	if (ended?.reason !== wanted) {
		const endedAs = ended === null ? 'with no end recorded' : `'${ended.reason}'`;
		return [
			`the run ended ${endedAs}, not '${wanted}'` +
				(ended?.detail === undefined ? '' : `: ${ended.detail}`)
		];
	}
	if (record.mode === 'paid') return [];
	// ⭐ E3 (C6) — HALF B'S DRY REHEARSAL STOPS BEFORE SEND, so what it proves is the draft, and that nothing was sent.
	if (record.half === 'B' && record.continued !== true) return halfBDryShortfalls(record);
	// ⛔ Package M (`REG-D-135` (2); design D7) — ~~the root's press proved, and its sign-off rehearsed up to the reviewer call~~:
	// the root runs last, after its children, so a dry run proves THE ORDER instead (`dryOrderShortfalls`).
	return [
		...dryOrderShortfalls(record),
		...(record.dryRun?.modelExchanges === 0
			? []
			: [
					`the dry run recorded ${record.dryRun?.modelExchanges ?? 'an unread number of'} model exchange(s)`
				])
	];
}

// ── EVERY POST THE PAGE SENDS (D5) ───────────────────────────────────────────────────────────────────────────────────

/** One line of `lane/posts.jsonl`. */
export interface PostLine {
	readonly seq: number;
	readonly at: string;
	readonly url: string;
	readonly action: string | null;
	/** null when no response came: the request failed, or the run ended first. */
	readonly status: number | null;
	readonly failure?: string;
}

/** The named action a form POST's URL carries (`?/beginExecute`), or null. */
export function actionOfUrl(url: string): string | null {
	const search = new URL(url).search;
	return search.startsWith('?/') ? (search.slice(2).split('&')[0] ?? '') || null : null;
}

/**
 * ⭐ Log every POST `page` sends to `file`, one line each as it completes, numbered in the order sent — refused ones
 * included, which leave no event and no receipt in the stores. `flush` writes the ones still unanswered.
 */
export function logPosts(page: Page, file: string): { readonly flush: () => void } {
	let seq = 0;
	const open = new Map<Request, { seq: number; url: string; action: string | null }>();
	const write = (line: PostLine) => appendFileSync(file, `${JSON.stringify(line)}\n`);
	const done = (r: Request, status: number | null, failure?: string) => {
		const sent = open.get(r);
		if (sent === undefined) return;
		open.delete(r);
		write({
			seq: sent.seq,
			at: new Date().toISOString(),
			url: sent.url,
			action: sent.action,
			status,
			...(failure === undefined ? {} : { failure })
		});
	};
	page.on('request', (r) => {
		if (r.method() === 'POST')
			open.set(r, { seq: ++seq, url: r.url(), action: actionOfUrl(r.url()) });
	});
	page.on('response', (res) => done(res.request(), res.status()));
	page.on('requestfailed', (r) => done(r, null, r.failure()?.errorText ?? 'failed'));
	return {
		// ⚠ Deleting a Map's current entry while iterating it is safe, so the unanswered are written as they are met.
		flush: () => {
			for (const r of open.keys()) done(r, null, 'no response before the run ended');
		}
	};
}

/** A full-page screenshot into the lane's own folder, never the gallery the gate's setup deletes; why not, if not. */
export async function screenshot(page: Page, file: string): Promise<string | null> {
	try {
		await page.screenshot({ path: file, fullPage: true, timeout: PHASE7_UI_MS });
		return null;
	} catch (e) {
		return `screenshot ${file}: ${e instanceof Error ? e.message : String(e)}`;
	}
}
