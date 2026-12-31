/**
 * `bun run sonar:sweep -- (--first | --write | --fit | --next-id | --redact) [--report=<file>]` — the Sonar sweep, its
 * record, and the engine baseline computed from the records (JAN-SONARCM D-4; roadmap S4; S4's Design F, SONARCM
 * Appendix D; "The review of S4's code, and its fixes", whose fixes Design F keeps).
 *
 *   --first    BASE-001's sweep: writes the first record, whose found is the baseline exactly, only where HEAD's history
 *              holds no proper record and no ref, worktree or stash entry holds a proper first record it lacks.
 *   --write    sweeps the tree and writes its record, then the baseline and the page's cycle lines as every record
 *              gives them: a finding the records do not hold is reported new, never held. The monthly sweep (the gate
 *              runs it when due: `scripts/monthly-due.ts`), and a package's own on its last commit.
 *   --fit      no scan: puts back each record folder HEAD's tree should hold (after a merge, a revert or a deletion)
 *              from the newest listed commit that holds it whole, writes the baseline and the page's cycle lines, and
 *              stages what it wrote; then commit. Refused during an operation, or while the record folders hold a change.
 *   --next-id  no scan: prints the id a new exception takes, one more than any the register, any version of it in
 *              HEAD's history, or any proper record holds.
 *   --redact   no scan: rewrites, by the one redaction, each record file of HEAD's tree the check names for a machine
 *              path (never a sweep.json), and stages what it wrote; then commit.
 *   --report=<file>  also writes what the command did there, as JSON, for the monthly step to read (F-12).
 *
 * A sweep runs on a clean, committed tree the check passes, after `bun run build` (a workspace package's types come from
 * its built `dist`), with S1's runner (`bun run sonar:scan`, under the matrix's Node), into a new folder under
 * `.sonar-remediation/sweeps/`, which git ignores: the runner keeps the server's texts there as the server gave them.
 * Before the scan it refuses what Design F §5.1 lists, in its order: §6's environment and a sparse checkout first, then
 * an operation or a bisect in progress, named alone (the lead's ruling of 2026-11-29). Its record,
 * `docs/operations/sonar-cycles/sweep-<date>-<commit8>/`, holds the runner's `run.json` and `results.json`, each server
 * text redacted, its own `sweep.json` and a README; it writes nothing until its own output passes the record's
 * machine-path guard and PROPER and WHOLE; then it renames the record's folder into place from its run folder, and
 * writes the baseline and the page, each beside its place and renamed into it. A line between the two markers of
 * `docs/operations/sonarqube.md` §9 lists each record of HEAD's tree.
 *
 * exit: 0 written; 1 written, with new findings, each listed in the record (nothing here fails on them); 2 refused,
 * nothing written; 3 nothing analysable; 4 not as the rules expect: a file not analysed for a reason no rule expects,
 * or a file a rule expects was analysed, and nothing is written (F-10); 5 crashed: an error that is not a refusal.
 */

import { spawnSync } from 'node:child_process';
import { lstatSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { homedir, userInfo } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { accountNames, noAccountName, type UserRecord } from '../phase7/archive-scan.js';
import {
	approvedEngineProblems,
	BASELINE_FILE,
	byCodePoint,
	core,
	counted as isSelected,
	ENGINE_FIELDS,
	EXPECTED_KIND,
	expectedNotAnalysed,
	foundOf,
	guardProblems,
	identityKeyOf,
	improperReason,
	itemKey,
	keptOf,
	notAnalysedCheck,
	OPERATIONS_PAGE,
	pathSpan,
	presentOf,
	RECORD_NAMES,
	recordFolderName,
	recordJson,
	RECORDS_DIR,
	redact,
	RUN_SCHEMA,
	runProvenance,
	runTreeOf,
	scopeSettingsHash,
	SWEEP_SCHEMA,
	wholeReason,
	type BaselinePlace,
	type Engine,
	type FoundEntry,
	type IdentityKey,
	type NotAnalysedEntry,
	type RecordProvenance,
	type RedactionContext,
	type RunRecord as RunFile,
	type RunResults,
	type SweepOutcome,
	type SweepRecord
} from './baseline.js';
import {
	controlProblems,
	environmentRefusals,
	expiredMarkedOf,
	expiredOf,
	firstsElsewhere,
	foldersToPutBack,
	heldCount,
	holderNames,
	holdersOf,
	indexBits,
	mainLineHere,
	mainLineHolds,
	mainLineRefs,
	MARKERS_WAY,
	nextIdOf,
	NoIdLeft,
	NotARegister,
	operationInProgress,
	operationRefusal,
	pageRegion,
	pageWithRecords,
	placesOf,
	readHistory,
	ReadError,
	recordChangeProblems,
	RECORDS_BEGIN,
	RECORDS_END,
	redactChangeProblems,
	redactionsOf,
	renderBaselineFile,
	renderPageRegion,
	ruleKeysOf,
	runningNotes,
	sparseRefusals,
	workTreeIds,
	type PageRegion,
	type PutBack,
	type Reading,
	type Redaction
} from './baseline-history.js';
import { answeringOnce, freshCensus, gitPort, JPWB_ROOT, type GitPort } from './census.js';
import { engineOfRecord } from './engine.js';
import { parseRegister, pinnedJoinOf, REGISTER_FILE, scanScope, type Marker, type Register } from './exceptions.js';
import { CENSUS_FILE, censusDrift, PROPERTIES_FILE, type Census } from './scope.js';

export { RUN_SCHEMA };

export const EXIT = Object.freeze({ WRITTEN: 0, NEW_FINDINGS: 1, REFUSED: 2, NOTHING: 3, UNEXPECTED: 4, CRASHED: 5 });

/**
 * What a refusal says of itself, for its report (Design F §5.4): `worktree`, the worktree caused it during the scan,
 * an edit or a commit (F-43); `afterScan`, it came after the runner returned; `defect`, it is a defect of the sweep (its
 * own guard, or its own PROPER and WHOLE); `files`, the files it names, which its claim holds by.
 */
export interface RefusalHow {
	readonly worktree?: boolean;
	readonly afterScan?: boolean;
	readonly defect?: boolean;
	readonly files?: readonly string[];
}

/** A refusal: nothing is written. `how`: what it says of itself, for its report. */
export class SweepRefusal extends Error {
	constructor(
		message: string,
		readonly how: RefusalHow = {}
	) {
		super(message);
	}
}

/** The runner's record, as far as a sweep reads it. */
export interface RunRecord {
	readonly schema?: string;
	readonly status?: string;
	readonly startedAt?: string;
	readonly writtenAt?: string;
	/** The tree the run ran on: its head, and its uncommitted paths at the run's end by §5.1's one count (`/5`). */
	readonly tree?: { readonly head?: string; readonly uncommitted?: readonly string[] };
	readonly node?: { readonly version?: string };
	readonly engine?: Readonly<Record<string, string | undefined>>;
	readonly ruleSet?: { readonly file?: string; readonly sha256?: string };
	readonly census?: { readonly file?: string; readonly sha256?: string };
	readonly files?: { readonly listed?: number };
}

// ── What a run is taken under ────────────────────────────────────────────────────────────────────────────────────

/** A run's record against its form: what it must say it ran under, and that it finished (F-4). */
function recordProblemsOf(run: RunRecord): string[] {
	const out: string[] = [];
	if (run.schema !== RUN_SCHEMA) out.push(`the run's record is ${JSON.stringify(run.schema)}, not ${RUN_SCHEMA}`);
	if (run.status !== 'complete' && run.status !== 'incomplete') out.push(`the run did not finish (its record says ${JSON.stringify(run.status)})`);
	for (const f of ENGINE_FIELDS) if (typeof run.engine?.[f] !== 'string' || run.engine[f] === '') out.push(`the run records no ${f} version`);
	if (typeof run.ruleSet?.sha256 !== 'string') out.push("the run records no rule set's hash");
	if (typeof run.census?.sha256 !== 'string') out.push("the run records no census's hash");
	if (typeof run.node?.version !== 'string') out.push('the run records no Node version');
	return out;
}

// ── The record ───────────────────────────────────────────────────────────────────────────────────────────────────

/** A README cell's or line's text (Design F §3): `|` written `&#124;`, and each line end, CR LF, a lone CR or LF, one space. */
export function cell(s: string): string {
	return s.replaceAll('|', '&#124;').replaceAll(/\r\n|\r|\n/g, ' ');
}

/** A mode of the command (Design F §5): the first sweep, a later one, the baseline and the page put back, the next exception id, and the record redacted. */
export type SweepMode = 'first' | 'write' | 'fit' | 'next-id' | 'redact';

// ── The command ──────────────────────────────────────────────────────────────────────────────────────────────────

/** What one run of bun did: its exit status (null when it did not exit), the signal that ended it, or why it never started (F-49). */
export interface SpawnResult {
	readonly status: number | null;
	readonly signal?: string | null;
	readonly error?: string;
}

/** bun, run in the checkout with these arguments, its output the user's (F-24, F-49). */
export type Spawn = (args: readonly string[]) => SpawnResult;

/** What a sweep did, written to `--report=<file>` for the monthly run to read in place of an exit code (F-12). */
export interface SweepReport {
	readonly outcome: 'written' | 'refused' | 'unexpected' | 'nothing' | 'crashed';
	readonly mode: SweepMode;
	/** The record written, dated by the sweep itself. */
	readonly record?: string;
	/** The new findings of a --write that wrote. */
	readonly newFindings?: number;
	readonly reasons: readonly string[];
	/** For a sweep not as the rules expect: the files it names, and whether each of them only timed out (F-43). */
	readonly files?: readonly string[];
	readonly timedOut?: boolean;
	/** For a refusal the run's worktree caused during the scan, an edit or a commit (F-43). */
	readonly worktree?: boolean;
	/** For a refusal, or a run not as the rules expect, that came after the runner returned (Design F §5.4). */
	readonly afterScan?: boolean;
	/** For a refusal that is a defect of the sweep: its own guard, or its own PROPER and WHOLE (Design F §5.4). */
	readonly defect?: boolean;
	/** For a sweep that wrote: what it leaves the running pinned entries (Design F §5.3, THE NOTES), each listed, failing nothing; absent when it leaves nothing. */
	readonly notes?: readonly string[];
}

export interface Outcome {
	readonly code: number;
	readonly report: SweepReport;
}

/** The rule set the runner sends, whose hash a baseline records. */
const RULES_FILE = 'scripts/sonar/rules.json';

/**
 * The JSON file `rel` (its path from the JPWB root `root`), parsed: one that does not parse is an error that names the
 * file before the parser's words, so that a crash text says which file (Design F 8.4, R3-4), for every caller: the
 * census, and the runner's run.json and results.json. (The toolchain's matrix and machine paths are read by engine.ts,
 * which names them the same way.)
 */
function readJson<T>(root: string, rel: string): T {
	const text = readFileSync(join(root, rel), 'utf8');
	try {
		return JSON.parse(text) as T;
	} catch (e) {
		throw new Error(`${rel}: ${e instanceof Error ? e.message : String(e)}`);
	}
}

/**
 * The engine the runner would find here: the matrix's pins and the engine's own folder (runner-core's `findEngine`,
 * through baseline.ts's one bridge), and, since JAN-SONARCM S1d, each of its files held to the committed list by its
 * bytes (`engine.ts`), so that a recorded sweep is tied to the engine its record names. The `engine` seam's own:
 * `--write` checks it against the approved record's before its scan (Design F §5.1; S4's build plan, Step 8).
 */
export function engineHere(root: string): Engine {
	const found = engineOfRecord(gitPort(root).readWorkTree, 'bytes');
	if ('problem' in found) throw new SweepRefusal(`the engine is not here (${found.problem})`);
	return found.engine.versions;
}

function bunIn(root: string): Spawn {
	return (args) => {
		const r = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit', windowsHide: true });
		return { status: r.status ?? null, signal: r.signal ?? null, ...(r.error === undefined ? {} : { error: r.error.message }) };
	};
}

/** How a run of bun that did not exit 0 ended, in words (F-49): it did not start, it was killed, or it exited with its code. */
export function endedText(r: SpawnResult): string {
	if (r.error !== undefined) return `did not start (${r.error})`;
	const by = r.signal ? ` by ${r.signal}` : '';
	if (r.status === null) return `was killed${by}`;
	return `exited ${r.status}`;
}

/**
 * What the runner's exit is to a sweep (F-24): 0, and 4 (files not analysed, which afterScan checks against the
 * rules), a run to read; 3, nothing analysable; any other a crash, since a server that did not answer in time, or
 * died, would likely pass on the next try.
 */
export function runnerExit(code: number): 'read' | 'nothing' | 'crashed' {
	if (code === 3) return 'nothing';
	return code === 0 || code === 4 ? 'read' : 'crashed';
}

/** A sweep's run folder under `.sonar-remediation/sweeps/`, named by an instant: its ISO form with `:` and `.` written `-`. */
function runFolderOf(t: Date): string {
	return t.toISOString().replaceAll(':', '-').replaceAll('.', '-');
}

/** `bun run build`, then the runner over the whole census into `dir`; whether it found nothing analysable. A failure of either is thrown as a crash (F-24). */
function scanInto(spawn: Spawn, dir: string): boolean {
	const build = spawn(['run', 'build']);
	if (build.status !== 0 || build.error !== undefined) throw new Error(`\`bun run build\` failed (it ${endedText(build)}): a sweep reads the built packages`);
	const run = spawn(['run', 'sonar:scan', '--out', dir, '--all']);
	const exit = run.status === null || run.error !== undefined ? 'crashed' : runnerExit(run.status);
	if (exit === 'crashed') {
		if (run.error !== undefined) throw new Error(`the runner ${endedText(run)}`);
		throw new Error(run.status === null ? `the runner ${endedText(run)}; its folder is ${dir}` : `the runner ${endedText(run)}: see ${join(dir, 'run.json')}`);
	}
	return exit === 'nothing';
}

/**
 * Each mode by its flag. Read by the table's own keys alone (`Object.hasOwn`): a plain object's prototype answers
 * `constructor`, `toString` and `__proto__` as well, and the command would take each for a mode.
 */
const MODES: Readonly<Record<string, SweepMode>> = { '--first': 'first', '--write': 'write', '--fit': 'fit', '--next-id': 'next-id', '--redact': 'redact' };

/** How the command is used, printed for a use it does not take. */
const USAGE = 'usage: bun run sonar:sweep -- (--first | --write | --fit | --next-id | --redact) [--report=<file>]';

/** The command's mode and report file, or undefined for a use it does not take. */
export function parseCommand(argv: readonly string[]): { readonly mode: SweepMode; readonly report?: string } | undefined {
	const report = argv.find((a) => a.startsWith('--report='))?.slice('--report='.length);
	const rest = argv.filter((a) => !a.startsWith('--report='));
	const flag = rest.length === 1 ? rest[0] : undefined;
	const mode = flag !== undefined && Object.hasOwn(MODES, flag) ? MODES[flag] : undefined;
	if (mode === undefined || report === '') return undefined;
	return report === undefined ? { mode } : { mode, report };
}

function errorText(e: unknown): string {
	return e instanceof Error ? e.message : String(e);
}

/** A refusal's report: its reason, and what it says of itself (Design F §5.4). */
function refusedReport(mode: SweepReport['mode'], e: SweepRefusal): SweepReport {
	const { worktree, afterScan, defect, files } = e.how;
	return {
		outcome: 'refused',
		mode,
		reasons: [e.message],
		...(worktree === true ? { worktree: true } : {}),
		...(afterScan === true ? { afterScan: true } : {}),
		...(defect === true ? { defect: true } : {}),
		...(files !== undefined && files.length > 0 ? { files } : {})
	};
}

/** An error's outcome: a refusal exits 2, and any other error 5, "crashed", since 1 means "written, with new findings" (F-12). */
function outcomeOfError(mode: SweepReport['mode'], e: unknown, err: (s: string) => void): Outcome {
	if (e instanceof SweepRefusal) {
		err(`sonar:sweep refused: ${e.message}\n`);
		return { code: EXIT.REFUSED, report: refusedReport(mode, e) };
	}
	err(`sonar:sweep crashed: ${errorText(e)}\n`);
	return { code: EXIT.CRASHED, report: { outcome: 'crashed', mode, reasons: [errorText(e)] } };
}

// ── Design F's --first (S4; Design F §3, §5.1, §5.2, §5.4, §5.5) ─────────────────────────────────────────────────
//
// The command's --first (`firstSweep`). One clock reading names the record, its date and its run folder. §5.1's core
// refuses before the 25-minute scan. After it, the run's tree, its kinds and its own record are judged; the record's
// four files are written as the sweep writes them, each server text redacted, then guarded with the account's names and
// checked PROPER and WHOLE by the reader's own functions; the baseline and the page are computed through the history
// reader with the sweep's own record. Only then is anything written, each file beside its place and renamed into it.
// Every refusal and error ends in an outcome.

/**
 * What a sweep takes from outside itself, each with its production default: bun, for the build and the runner; the
 * clock, read once (§3); the engine here, for `--write`'s check (Step 8); the account's names and the home folder, for
 * the redaction and the guard (§5.5); a rename and a wait, for the retry (§5.2, W6-9); and, for a test's defective
 * sweep alone, its own record changed before its self-checks (ZEROKEPT, KEPTDUP, KEPTLANG).
 */
export interface SweepSeams {
	readonly spawn?: Spawn;
	readonly now?: () => Date;
	readonly engine?: () => Engine;
	readonly names?: () => readonly string[];
	readonly home?: () => string;
	readonly rename?: (from: string, to: string) => void;
	readonly sleep?: (ms: number) => void;
	readonly ownRecord?: (rec: SweepRecord) => SweepRecord;
}

/** Where a sweep of Design F runs, where it writes what it says and what it refuses, and its seams. */
export interface SweepContext {
	readonly root: string;
	readonly out: (s: string) => void;
	readonly err: (s: string) => void;
	readonly seams?: SweepSeams;
}

/** The OS's record of the user the sweep runs as, or none where it cannot be read, as archive-scan reads it. */
function osUser(): UserRecord {
	try {
		const { username, homedir: home } = userInfo();
		return { username, homedir: home };
	} catch {
		return {};
	}
}

/** The last segment of a path, by either separator, that is not empty, or undefined. */
function leafOf(path: string | undefined): string | undefined {
	let leaf: string | undefined;
	for (const segment of path?.split(/[\\/]/) ?? []) {
		if (segment !== '') leaf = segment;
	}
	return leaf;
}

/**
 * The account's names the sweep redacts and guards with (Design F §5.5; the build plan's R20): archive-scan's
 * `accountNames` (the user record's name, its home folder's last segment, USERPROFILE's and USERNAME, trimmed and lower
 * case, a name shorter than two and Bun's placeholder `unknown` dropped), and beside each, where the OS spells it
 * otherwise, that spelling (R7-2: a name holding U+0130 lower-cases one code unit longer, so no case-blind match finds
 * the account's own spelling). Empty when none can be told; §5.1 then refuses before the scan (`namesBefore`).
 */
export function accountSpellings(env: Readonly<Record<string, string | undefined>> = process.env, user: UserRecord = osUser()): string[] {
	const names = accountNames(env, user);
	const spelled = [user.username, leafOf(user.homedir), leafOf(env.USERPROFILE), env.USERNAME]
		.map((n) => n?.trim())
		.filter((n): n is string => n !== undefined && names.includes(n.toLowerCase()));
	return [...new Set([...names, ...spelled])];
}

/** The errors a rename on Windows gives while another process holds a file inside the folder, or the target, open (W6-9). */
const HELD_OPEN: ReadonlySet<string> = new Set(['EPERM', 'EACCES', 'EBUSY']);
/** How long the sweep waits before it tries a held rename again. */
const RENAME_WAIT_MS = 100;

/** A wait, synchronous, as each of the sweep's writes is. */
function sleepFor(ms: number): void {
	Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/** An error's code, as the file system names it, or its words where it has none. */
function codeOf(e: unknown): string {
	const code = e instanceof Error ? (e as NodeJS.ErrnoException).code : undefined;
	return typeof code === 'string' ? code : errorText(e);
}

/**
 * A rename, tried again on EPERM, EACCES or EBUSY through `budgetMs` of waits, 10 seconds, as graceful-fs does (Design F
 * §5.2; W6-9: a virus scanner or an indexer that opens the fresh results.json holds it, measured on Node 24.22.3 and Bun
 * 1.3.14); any other error, or one still there once the budget is spent, is thrown.
 */
export function renameWithRetry(from: string, to: string, seams: SweepSeams = {}, budgetMs = 10_000): void {
	const rename = seams.rename ?? renameSync;
	const sleep = seams.sleep ?? sleepFor;
	let waited = 0;
	for (;;) {
		try {
			rename(from, to);
			return;
		} catch (e) {
			if (!HELD_OPEN.has(codeOf(e)) || waited >= budgetMs) throw e;
			const ms = Math.min(RENAME_WAIT_MS, budgetMs - waited);
			sleep(ms);
			waited += ms;
		}
	}
}

/** The sweep's one clock reading, and what is named by it (Design F §3): its startedAt, its UTC day (Q8) and its run folder. */
interface Clock {
	readonly startedAt: string;
	readonly date: string;
	readonly run: string;
}

/** The clock, read once. */
function readClock(now: () => Date): Clock {
	const t = now();
	const startedAt = t.toISOString();
	return { startedAt, date: startedAt.slice(0, 10), run: runFolderOf(t) };
}

/**
 * What a sweep stands on once §5.1's core has passed: the commit it sweeps, the census, its record's folder, S5's
 * register as its form and pinned join checked it, and rules.json's text as the runner reads it, judged usable before
 * the check (Design F 8.2 §5.1), which --write hashes for its check of the approved record's rule set.
 */
interface Core {
	readonly head: string;
	readonly census: Census;
	readonly folder: string;
	readonly register: Register;
	readonly rules: string;
}

/**
 * What a sweep stands on once every refusal of §5.1 has passed: its core, and the account's names, read once at their
 * place among the refusals (F:L246, L476-478), which the redaction and the sweep's own guard use after the scan.
 */
interface Ready extends Core {
	readonly names: readonly string[];
}

/**
 * What --write stands on besides (§5.1, §5.2): the approved record's provenance, which its run's own is checked against
 * again after the scan (R17); the previous record, lastSweep; and every proper version's record (HELD BEFORE's).
 */
interface WriteReady extends Ready {
	readonly approved: RecordProvenance;
	readonly previous: PreviousRecord;
	readonly evidence: readonly SweepRecord[];
}

/** The check red, as a refusal before the scan says it (Design F §5.1). */
const CHECK_RED = 'the check is red, and a sweep records only a tree the check holds green';

/** The first of `checks` that finds a problem refuses, its problems joined; none refuses when none does. */
function refuseFirstOf(checks: readonly (() => readonly string[])[]): void {
	for (const check of checks) {
		const problems = check();
		if (problems.length > 0) throw new SweepRefusal(problems.join('; '));
	}
}

/**
 * §5.1's first two items, each refusal alone, in Design F's order (F:L220-223, F:L222 as the lead's ruling of 2026-11-29
 * 16:29Z amends it): §6's environment, git and the clone it reads, alone and first; then a sparse checkout that leaves
 * out the page or the baseline, in the check's words, or the records folder, in the sweep's own; then, before every
 * refusal after it, an operation or a bisect in progress, named alone, in the words the monthly step gives too (the
 * history reader's `operationRefusal`); then a scope file with an index bit. Each is git's view of the checkout before a
 * count of it can be read: a skip-worktree file the work tree may lack, an assume-unchanged one whose edits git status
 * hides, and an operation stopped part way, whose files the one count would name with a way out that drops its change.
 */
function environmentOf(port: GitPort): string[] {
	const environment = environmentRefusals(port);
	if (environment.length > 0) return environment;
	const sparse = [...sparseRefusals(port, [OPERATIONS_PAGE, BASELINE_FILE]), ...sparseRecordsOf(port)];
	if (sparse.length > 0) return sparse;
	const operation = operationRefusal(port);
	return operation === undefined ? indexBitsOf(port) : [operation];
}

/** The sweep's refusal of a sparse checkout that leaves out the records folder (F:L221-222; W6-8): the sweep writes its record there, and git add would refuse it; the check reads the records through git, so it is the sweep's and --fit's alone. */
const SPARSE_RECORDS = `ENV: a sparse checkout leaves out ${RECORDS_DIR}: include it (the sweep writes its record there, and git add would refuse it)`;

/** §5.1 (F:L221-222): a sparse checkout that leaves out the records folder, by the check's own reading of git's skip-worktree tags (`sparseRefusals`), in the sweep's words. */
function sparseRecordsOf(port: GitPort): string[] {
	const leftOut = sparseRefusals(port, [RECORDS_DIR]);
	return leftOut.length === 0 ? [] : [SPARSE_RECORDS];
}

/**
 * A scope file with an index bit (F:L223), named with its bits and its way out: git's own command for each bit, one a
 * call, since `git update-index` keeps one such flag a call and drops the other (measured on git 2.53.0: given
 * `--no-assume-unchanged --no-skip-worktree`, it clears the first alone).
 */
function bitWay(path: string, bits: readonly string[]): string {
	const ways = bits.map((bit) => `git update-index --no-${bit} -- ${path}`);
	return `${path} (${bits.join(' and ')}: ${ways.join(', then ')})`;
}

/**
 * §5.1 (F:L223): each scope file with the assume-unchanged or skip-worktree bit (`git ls-files -v`), named with its bits
 * and its way out: either bit keeps git status from listing the file's edits, so the one count after it could call a
 * tree the commit it is not. The scope's files are the census's, read from the work tree as the sweep reads the census;
 * a census that does not parse names no file here (the one count after it names it when it is not HEAD's: a census in
 * conflict, say), and the sweep reads it after the count as before.
 */
function indexBitsOf(port: GitPort): string[] {
	const bits = indexBits(port, scopeFilesOf(port.readWorkTree(CENSUS_FILE)));
	if (bits.length === 0) return [];
	return [`a scope file carries an index bit, which hides its edits from git status, and a record names a commit: ${bits.map((b) => bitWay(b.path, b.bits)).join('; ')}`];
}

/** The census's files, from its text as the work tree holds it; none where there is no census or it does not parse as one. */
function scopeFilesOf(text: string | undefined): ReadonlySet<string> {
	let census: unknown;
	try {
		census = JSON.parse(text ?? 'null') as unknown;
	} catch {
		// A census in conflict, or edited by hand: the one count after the index bits names it where it is not HEAD's.
		return new Set();
	}
	const files = isJsonObject(census) ? census.files : undefined;
	return new Set(Array.isArray(files) ? files.filter((f): f is string => typeof f === 'string') : []);
}

/** §5.1's one count (runner-core's): every uncommitted path, each named with its way out, since a record names a commit. */
function uncommittedOf(port: GitPort): string[] {
	const dirty = core.countUncommitted((args) => port.status(args), core.JPWB_PREFIX, (rel) => port.readWorkTree(rel));
	if (dirty.length === 0) return [];
	const named = dirty.map((p) => `${p}: commit it, or git checkout HEAD -- ${p}`).join('; ');
	return [`a record names a commit, and the tree holds uncommitted paths: ${named}`];
}

/** F-12's: the committed census fresh for the tree, so that the scope the record names is the one committed; each difference in the census's own words, its way out with it. */
function staleCensusOf(root: string, census: Census): string[] {
	return censusDrift(census, freshCensus(root));
}

/**
 * Design F 8.2 §5.1's rule set: rules.json's text as the runner reads it, judged by the runner's own judge
 * (runner-core.cjs's `ruleSetTextProblem`), refused in its words, before the check, which reads the set's keys (clause
 * 7), and so before a scan whose runner would refuse it; its text, which --write hashes.
 */
function ruleSetOf(port: GitPort): string {
	const text = port.readWorkTree(RULES_FILE);
	if (text === undefined) throw new SweepRefusal(`${RULES_FILE} cannot be read, and the sweep judges its rule set before the check`);
	const problem = core.ruleSetTextProblem(text);
	if (problem !== undefined) throw new SweepRefusal(problem);
	return text;
}

/** The check (Design F §6), any clause red, on the sweep's day. */
function checkRedOf(port: GitPort, today: string): string[] {
	const reds = controlProblems(port, { today });
	return reds.length === 0 ? [] : [`${CHECK_RED}: ${reds.join('; ')}`];
}

/**
 * S5's form, then its pinned join on the sweep's day (Design F §5.1, §5.3; R19): read and checked before the scan,
 * never after it, each fault refused with its words; the register it checked, whose entries past their term --write
 * lists (§5.3). Its rule keys are read by clause 7's own reader, `ruleKeysOf`, the set already judged usable (Design F
 * 8.2 §5.1).
 */
function s5Of(port: GitPort, census: Census, date: string): Register {
	const text = port.readWorkTree(REGISTER_FILE);
	if (text === undefined) throw new SweepRefusal(`${REGISTER_FILE} cannot be read, and S5's register is checked before the scan`);
	const parsed = parseRegister(text, ruleKeysOf(port));
	if (parsed.register === undefined) throw new SweepRefusal(`S5's form: ${parsed.problems.join('; ')}`);
	const joined = pinnedJoinOf(parsed.register, census.files.map((path) => ({ path, text: port.readWorkTree(path) ?? '' })), date);
	if (joined.length > 0) throw new SweepRefusal(`S5's join on ${date}: ${joined.join('; ')}`);
	return parsed.register;
}

/** A use of one reading of the history before the scan, every use inside the one catch, since WHOLE can ask git late: a reading git cannot give is the check's red (READ:). */
function readingBefore<T>(port: GitPort, use: (reading: Reading) => T): T {
	try {
		return use(readHistory(port));
	} catch (e) {
		if (e instanceof ReadError) throw new SweepRefusal(`${CHECK_RED}: READ: ${e.message}`);
		throw e;
	}
}

/** §5.1: a record of today's name, in HEAD's tree or among the versions its history holds. */
function todaysRecordOf(port: GitPort, folder: string): string[] {
	const held = readingBefore(port, (r) => r.tree.has(folder) || [...r.versions.values()].some((v) => v.folder === folder));
	return held ? [`a record of today's name, ${folder}, is already in HEAD's tree or among the versions its history holds: this commit was swept today`] : [];
}

/**
 * §5.1 (F:L248-255), one bullet of Design F's and two refusals: --first when any proper version exists, refused alone as
 * a later sweep's, whatever another line holds; or, when none does, when §6's query run with --all and each stash
 * entry's commit lists a proper first version HEAD's history lacks (`heldElsewhereOf`).
 */
function properBeforeFirstOf(port: GitPort): string[] {
	const proper = readingBefore(port, (r) => r.proper().map((v) => v.folder));
	return proper.length === 0 ? heldElsewhereOf(port) : [`--first is the first sweep, and HEAD's history holds a proper record already (${proper.join(', ')}): a later sweep is --write`];
}

/**
 * What the --all clause says when no question of the sweep's names a holder that --all reaches (refs/stash written with
 * no reflog, which git stash list lists no entry of and §5.1 never names among the refs): how to find it.
 */
const NO_HOLDER_NAMED = 'nothing this sweep can name: no stash entry, ref or worktree it reads holds it, and git log --all reaches it (git log --all --source names the ref it reaches it by)';

/**
 * §5.1 (F:L248-255 of version 8.1; Design F 8.5): --first when §6's query, run with --all and each stash entry's commit
 * in place of HEAD, lists a proper first version HEAD's history lacks (`firstsElsewhere`), since a line that merged it
 * would hold two first records (§6.3): refused, naming each such version's folder with the commits that add it, and
 * every holder of those commits, so that a first sweep runs again only once no ref, worktree or stash entry holds an old
 * one (§9's redo, F:L981-987 of version 8.1). THE MAIN LINE is read then (`mainLineHere`): where it cannot be read (the
 * operations page declares it nowhere or twice, or its remote-tracking ref is not here), each holder is named bare, and
 * no way out is told (fail closed). Otherwise the versions are taken one by one (version 8.5): those its remote-tracking
 * ref holds (`mainLineHolds`) in one problem, their holders named bare, then the one way out, the merge of the main
 * line; the others in a second problem after it, each holder with its own way out (`holdersOf`), the refs and the
 * worktrees carrying the main line's names told to the lead; the refusal joins the two as it joins any check's problems.
 * Asked by `properBeforeFirstOf` once HEAD's history holds no proper version.
 */
function heldElsewhereOf(port: GitPort): string[] {
	const elsewhere = firstsElsewhere(port, readingBefore(port, (r) => r.versions));
	if (elsewhere.length === 0) return [];
	const versionText = (v: (typeof elsewhere)[number]): string => `${v.folder} (added by ${v.adders.map((c) => c.slice(0, 8)).join(', ')})`;
	const said = (versions: typeof elsewhere): string =>
		`--first is the first sweep, and a proper first record HEAD's history lacks is held elsewhere (a line that merged it would hold two first records): ${versions.map((v) => versionText(v)).join(', ')}, held by `;
	const addersOf = (versions: typeof elsewhere): string[] => versions.flatMap((v) => v.adders);
	const named = (holders: readonly string[]): string => (holders.length > 0 ? holders.join('; ') : NO_HOLDER_NAMED);
	const main = mainLineHere(port);
	if ('why' in main) return [`${said(elsewhere)}${named(holderNames(port, addersOf(elsewhere)))}: ${main.why}, so this sweep tells no holder's way out: tell the lead`];
	const held = elsewhere.filter((v) => mainLineHolds(port, v, main.ref));
	const others = elsewhere.filter((v) => !held.includes(v));
	return [
		...(held.length > 0
			? [`${said(held)}${named(holderNames(port, addersOf(held)))}: the main line holds this first record: merge it (git merge ${main.line.remote}/${main.line.branch}), whose history then holds the record, then run --write, not --first`]
			: []),
		...(others.length > 0 ? [`${said(others)}${named(holdersOf(port, addersOf(others), mainLineRefs(main.line)))}`] : [])
	];
}

/**
 * §5.1 (F:L234-235; W7-7: a rename onto it fails with EPERM on Windows): a folder of today's record name already in the
 * work tree, empty or not, or anything else at its place. Its files git would list are counted as uncommitted before it,
 * so what reaches this is a folder git lists nothing of: empty, or holding ignored files or empty folders alone.
 */
function todaysFolderOf(root: string, folder: string): string[] {
	if (!occupied(join(root, RECORDS_DIR, folder))) return [];
	return [`a folder of today's record name, ${RECORDS_DIR}/${folder}, is already in the work tree, empty or not (a rename onto it fails on Windows): remove it, then sweep again`];
}

/** Whether anything is at `path` (a folder, a file, or a link, dangling or not). */
function occupied(path: string): boolean {
	try {
		lstatSync(path);
		return true;
	} catch (e) {
		if ((e as NodeJS.ErrnoException).code === 'ENOENT') return false;
		throw e;
	}
}

/**
 * §5.1 (F:L236-237): each census path or scope setting that fails §5.5's PATH test (runner-core's `isRepositoryPath`,
 * the guard's own), named by the field of run.json the runner writes it into, so that a path the guard would refuse
 * after the scan costs no scan. The fields the sweep can know before its scan (F:L494-495): the census's `files` and
 * `tsconfigs`, and the scope settings as the runner sends them (`scopeSettings`), the test pattern and each analyzer
 * property's value. The server's echo of them and its tsconfigs (`serverTsconfigs`) come only from the scan, and the
 * guard reads them after it. None can fail today: git prints none, and the committed patterns pass.
 */
export function censusPathProblems(census: Census): string[] {
	const scope = core.scopeSettings({ schema: census.schema, properties: Object.fromEntries(Object.entries(census.properties).map(([k, v]) => [k, [...v]])), files: [...census.files], tsconfigs: [...census.tsconfigs] });
	const fields: (readonly [string, string])[] = [
		...census.files.map((p) => ['census.files[]', p] as const),
		...census.tsconfigs.map((p) => ['census.tsconfigs[]', p] as const),
		['census.testFilePattern', scope.testFilePattern],
		...Object.entries(scope.analyzerProperties).map(([key, value]) => [`census.analyzerProperties[${JSON.stringify(key)}]`, value] as const)
	];
	const failed = fields.filter(([, value]) => !core.isRepositoryPath(value)).map(([field, value]) => `${field} ${JSON.stringify(value)}`);
	if (failed.length === 0) return [];
	const way = `put it right (a scope setting in ${PROPERTIES_FILE}, then bun run sonar:census), commit it, then sweep again`;
	return [`a census path or scope setting is not a repository path (§5.5's PATH test), so the guard would refuse the run's record after the scan: ${failed.join('; ')}: ${way}`];
}

/**
 * §5.1 (F:L238-244; the fourth review's FIT-2: git add drops an ignored file silently): an ignore rule that would leave
 * a file of this record out of its commit. `git check-ignore -- <the four file paths of today's record>` (the file
 * paths, never the folder; at --first the baseline's too, untracked until the data commit), decided by its exit status
 * alone, through the status wrapper: 0, a path is ignored; 1, none is; anything else, an error that refuses. Not `-v`,
 * which also exits 0 for a path that a negated rule puts back (W5-3), and not `--no-index`, which misses a rule held only
 * in the index. The refusal names each rule, from `git check-ignore -v` on the ignored paths alone (git takes `-z` only
 * with `--stdin`, so each line is read as git prints it: the rule's file, line and pattern, a tab, then the path).
 */
export function ignoreRuleProblems(port: GitPort, folder: string, first: boolean): string[] {
	const paths = [...RECORD_NAMES.map((name) => `${RECORDS_DIR}/${folder}/${name}`), ...(first ? [BASELINE_FILE] : [])];
	const asked = port.status(['check-ignore', '--', ...paths]);
	if (asked.status === 1) return [];
	if (asked.status !== 0) return [`git check-ignore cannot say whether a rule ignores a file of this record: it exited ${asked.status}: ${asked.err.trim()}`];
	const ignored = core.splitLines(asked.out).filter((p) => p !== '');
	const named = port.status(['check-ignore', '-v', '--', ...ignored]);
	if (named.status !== 0) return [`git check-ignore -v cannot name the rule that ignores ${ignored.join(', ')}: it exited ${named.status}: ${named.err.trim()}`];
	const rules = core
		.splitLines(named.out)
		.filter((line) => line !== '')
		.map((line) => {
			const tab = line.lastIndexOf('\t');
			return tab < 0 ? line : `${line.slice(tab + 1)} (${line.slice(0, tab)})`;
		});
	return [`an ignore rule would leave a file of this record out of its commit (git add leaves an ignored file out, silently): ${rules.join('; ')}: change the rule, then sweep again`];
}

/**
 * §5.1 (F:L246, L476-478): the account's names the redaction and the sweep's own guard use, computed once, here, at
 * their place among the refusals before the scan; none told is refused before the scan, in archive-scan's words
 * (`noAccountName`; REG-F-545). And a name that holds a code unit Bun's regular expressions read with a following
 * character as one (`core.bunMisreadUnits`, read by code units) is refused there too, since the redaction and the guard
 * find the names by such an expression (Design F 8.8 §5.1; Appendix P, reader (4)): the red names each such unit of the
 * first such name, by its code point and its place in the name, and never the name.
 */
function namesBefore(c: SweepContext): readonly string[] {
	const names = (c.seams?.names ?? accountSpellings)();
	if (names.length === 0) throw new SweepRefusal(`${noAccountName("the record's server texts")}: set USERNAME to the account's name, then sweep again`);
	for (const name of names) {
		const units = core.bunMisreadUnits(name);
		if (units.length === 0) continue;
		const words = core.bunMisreadWords(units, 'position');
		throw new SweepRefusal(
			`one of the account's names ${words.holds}, so the redaction, which finds the account's names by such an expression, cannot be trusted to find it: sweep under an account whose names hold no such character`
		);
	}
	return names;
}

/** §5.1's last: the operations page with its two markers, read by lines (§2's splitter), between which its cycle lines go. */
function markersOf(port: GitPort): string[] {
	const page = port.readWorkTree(OPERATIONS_PAGE);
	if (page !== undefined && pageRegion(page) !== undefined) return [];
	return [`${OPERATIONS_PAGE} is without its two markers (${RECORDS_BEGIN} and ${RECORDS_END}, each on a line of its own, the end after the begin): put them back where they were, and commit the page`];
}

/**
 * §5.1's core, which --first and --write share, in Design F's order (F:L220-244, read as an order, as the build plan's
 * Step 7 built its first part; F:L222 as the lead's ruling of 2026-11-29 16:29Z amends it), each refused before the
 * 25-minute scan with its way out: the environment §6 refuses, then a sparse checkout that leaves out the page, the
 * baseline or the records folder, then an operation or a bisect in progress, named alone, then a scope file with an
 * index bit; uncommitted paths, by the one count, and a census that is not fresh (F-12); the rule set as the runner
 * reads it, judged by the runner's own judge of its text (Design F 8.2); the check red, any clause, and S5's form and
 * pinned join on the sweep's day; a folder of today's record name in the work tree; a census path or scope setting the
 * PATH test refuses; and an ignore rule that would leave a file of this record (at --first, `first`, the baseline too)
 * out of its commit. One port, each question asked once: the mode's own refusals after the core ask through it too.
 */
function beforeScan(port: GitPort, root: string, clock: Clock, first: boolean): Core {
	refuseFirstOf([() => environmentOf(port), () => uncommittedOf(port)]);
	const census = readJson<Census>(root, CENSUS_FILE);
	refuseFirstOf([() => staleCensusOf(root, census)]);
	const rules = ruleSetOf(port);
	refuseFirstOf([() => checkRedOf(port, clock.date)]);
	const register = s5Of(port, census, clock.date);
	const head = port.out(['rev-parse', 'HEAD']).trim();
	const folder = recordFolderName(clock.date, head);
	refuseFirstOf([() => todaysFolderOf(root, folder), () => censusPathProblems(census), () => ignoreRuleProblems(port, folder, first)]);
	return { head, census, folder, register, rules };
}

/** §5.1 for --first, after the core, in Design F's order: no account name; a record of today's name in HEAD's tree or among the versions; any proper version, or a proper first record HEAD's history lacks that a ref, a worktree or a stash entry holds; and the operations page without its two markers. */
function beforeFirstScan(c: SweepContext, clock: Clock): Ready {
	const port = answeringOnce(gitPort(c.root));
	const ready = beforeScan(port, c.root, clock, true);
	const names = namesBefore(c);
	refuseFirstOf([() => todaysRecordOf(port, ready.folder), () => properBeforeFirstOf(port), () => markersOf(port)]);
	return { ...ready, names };
}

/** --write where HEAD's history holds no proper record (§5.1's "--write when no version exists"): a version that is not proper is no evidence (§3). */
const NO_RECORD_YET = "--write is a later sweep, and HEAD's history holds no proper record: the first sweep is --first";

/**
 * §5.1: an engine, rule set or scope settings that are not the approved record's (D-4, F-12; a re-baseline needs its own
 * ruling). The engine as the runner would find it here (the `engine` seam, `engineHere` by default); the rule set's
 * fingerprint and the scope settings' hash as the runner records them: `core.textSha256` of rules.json's text, as the
 * core read and judged it, each CR LF read as LF (Design F 8.2 §5.1; 8.3, Appendix K's 3: one function, the runner's),
 * and the one `scopeSettingsHash` of the committed census (the sweep's half of the census hash, F:L912-915).
 */
function approvedEngineOf(c: SweepContext, ready: Core, approved: RecordProvenance): string[] {
	const engine = (c.seams?.engine ?? (() => engineHere(c.root)))();
	return approvedEngineProblems(approved, { engine, ruleSet: core.textSha256(ready.rules), scopeSettings: scopeSettingsHash(ready.census) });
}

/**
 * §5.1 for --write, after the core, in Design F's order: an engine, rule set or scope settings that are not the
 * approved record's; no account name; a record of today's name; --write when no version exists (no proper one: with
 * the check green, an approved record and a record of HEAD's tree both exist exactly when a proper version does, so
 * without one the engine check before it has nothing to judge); and the operations page without its two markers.
 */
function beforeWriteScan(c: SweepContext, clock: Clock): WriteReady {
	const port = answeringOnce(gitPort(c.root));
	const ready = beforeScan(port, c.root, clock, false);
	const { approved, previous, evidence } = readingBefore(port, priorAt);
	refuseFirstOf([() => (approved === undefined ? [] : approvedEngineOf(c, ready, approved))]);
	const names = namesBefore(c);
	refuseFirstOf([() => todaysRecordOf(port, ready.folder)]);
	if (approved === undefined || previous === undefined) throw new SweepRefusal(NO_RECORD_YET);
	refuseFirstOf([() => markersOf(port)]);
	return { ...ready, names, approved, previous, evidence };
}

/** A refusal after the runner returned (Design F §5.4). */
const AFTER_SCAN: RefusalHow = { afterScan: true };
/** A refusal after the scan that is a defect of the sweep: its own guard, or its own PROPER and WHOLE (Design F §5.2, §5.4). */
const DEFECT: RefusalHow = { afterScan: true, defect: true };

/** The run's tree against the commit swept (Design F §5.2): the worktree's doing during the scan, an edit or a commit (F-43); its head and its members, by WHOLE's one definition (Design F 8.2 §3, `runTreeOf`). */
export function scanTreeProblems(run: RunFile, head: string): string[] {
	const out: string[] = [];
	const tree = runTreeOf(run, head);
	if (!tree.head) out.push(`the run analysed ${run.tree?.head ?? 'no recorded commit'}, not ${head}`);
	if (tree.uncommitted.length > 0) out.push(`the run's tree had ${tree.uncommitted.length} uncommitted path(s) at its end (${tree.uncommitted.join(', ')}): a record names a commit`);
	return out;
}

/** The run's own record (F-4, F-12): of schema `/5`, finished, what it ran under, and the list of its tree's uncommitted paths, by WHOLE's one definition against the commit swept (Design F 8.2 §3, `runTreeOf`). */
export function runRecordProblems(run: RunFile, head: string): string[] {
	const list = runTreeOf(run, head).listed ? [] : ["the run's record has no list of its tree's uncommitted paths: a record names a commit"];
	return [...recordProblemsOf(run), ...list];
}

/** A run not as the rules expect (F-10), after the scan: nothing written, exit 4, its files named, and whether each only timed out (F-43). */
function unexpectedOf(c: SweepContext, mode: SweepReport['mode'], check: ReturnType<typeof notAnalysedCheck>, dir: string): Outcome {
	for (const p of check.problems) c.out(`not as the rules expect: ${p}\n`);
	c.out(`sonar:sweep --${mode}: nothing written; the runner's own record of this run is in ${dir}\n`);
	const files = check.unexpected.map((u) => u.file);
	return { code: EXIT.UNEXPECTED, report: { outcome: 'unexpected', mode, reasons: check.problems, files, timedOut: check.unexpected.every((u) => u.timedOut), afterScan: true } };
}

/** The run not as the rules expect (F-10), as `judgedRun` finds it: its check, printed and reported (exit 4) only once the tree is known not to have moved since the runner's count (`readAfterScan`). */
interface NotAsExpected {
	readonly check: ReturnType<typeof notAnalysedCheck>;
}

/**
 * The run as the runner left it in its folder, judged after the scan, as --first and --write judge it (Design F §5.2,
 * §5.4; R12): its tree first (the worktree's refusal), then its files not analysed by their kind (exit 4: that check
 * returned), then its own record; what it holds, read once, for the record's files.
 */
function judgedRun(c: SweepContext, ready: Core, dir: string): Scanned | NotAsExpected {
	const at = relative(c.root, dir).replaceAll('\\', '/');
	const raw = readJson<Readonly<Record<string, unknown>>>(c.root, `${at}/run.json`);
	const run = raw as RunFile;
	const results = readJson<RunResults>(c.root, `${at}/results.json`);
	const tree = scanTreeProblems(run, ready.head);
	if (tree.length > 0) throw new SweepRefusal(`after its scan, ${tree.join('; ')}`, { worktree: true, afterScan: true });
	const listed = ready.census.files.map((file) => ({ file, bytes: statSync(join(c.root, file)).size }));
	const check = notAnalysedCheck(listed, results);
	if (check.problems.length > 0) return { check };
	const own = runRecordProblems(run, ready.head);
	if (own.length > 0) throw new SweepRefusal(`after its scan, ${own.join('; ')}`, AFTER_SCAN);
	return { raw, results, listed, why: check.notAnalysed };
}

/**
 * The tree against the commit swept once more, once the sweep has read it after the runner's last count (F-R3-2,
 * F-R3-3): HEAD, and §5.1's one count, which the runner's record of its tree and the sweep before its scan call too.
 * Each way it moved, in the worktree refusal's words; none while it is still the commit swept.
 */
function movedSinceCount(port: GitPort, head: string): string[] {
	const out: string[] = [];
	const now = port.out(['rev-parse', 'HEAD']).trim();
	if (now !== head) out.push(`HEAD moved to ${now} after the runner's count, from ${head}, the commit swept: a record names a commit`);
	const dirty = core.countUncommitted((args) => port.status(args), core.JPWB_PREFIX, (rel) => port.readWorkTree(rel));
	if (dirty.length > 0) out.push(`the tree had ${dirty.length} uncommitted path(s) after the runner's count (${dirty.join(', ')}): a record names a commit`);
	return out;
}

/** The worktree's refusal after the scan, where the tree moved since the runner's count (`movedSinceCount`). */
function refuseIfMoved(c: SweepContext, head: string): void {
	const moved = movedSinceCount(gitPort(c.root), head);
	if (moved.length > 0) throw new SweepRefusal(`after its scan, ${moved.join('; ')}`, { worktree: true, afterScan: true });
}

/**
 * The sweep's reads after the runner's last count of the tree (Design F §5.2: KEPT counts a file's lines at the commit
 * swept, S5's scan reads its markers, the page its cycle lines; F-R3-2, F-R3-3): the work tree is the commit swept only
 * while nothing moves it, so the tree is asked again once the reads are done, or have failed, and a tree that moved is
 * the worktree's refusal after the scan, in place of what the reads made or met: a change made during the scan is never
 * a defect, nor a record.
 */
function readAfterScan<T>(c: SweepContext, head: string, read: () => T): T {
	let made: T;
	try {
		made = read();
	} catch (e) {
		if (!(e instanceof SweepRefusal && e.how.worktree === true)) refuseIfMoved(c, head);
		throw e;
	}
	refuseIfMoved(c, head);
	return made;
}

/** A parsed JSON value that is an object. */
function isJsonObject(v: unknown): v is Record<string, unknown> {
	return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** run.json as the record holds it (Design F §5.5): each not-analysed file's `said` and the rule-set echo's `ruleParameters` redacted, the rest as the runner wrote it. */
function redactedRun(raw: Readonly<Record<string, unknown>>, ctx: RedactionContext): Record<string, unknown> {
	const run = structuredClone(raw) as Record<string, unknown>;
	const files = isJsonObject(run.files) ? run.files : {};
	for (const x of Array.isArray(files.notAnalysed) ? (files.notAnalysed as unknown[]) : []) {
		if (isJsonObject(x) && typeof x.said === 'string') x.said = redact(x.said, ctx);
	}
	const echo = isJsonObject(run.ruleSet) ? run.ruleSet.echo : undefined;
	if (isJsonObject(echo) && typeof echo.ruleParameters === 'string') echo.ruleParameters = redact(echo.ruleParameters, ctx);
	return run;
}

/** results.json as the record holds it (Design F §5.5): each file's `said` and each finding's `message` redacted. */
function redactedResults(results: RunResults, ctx: RedactionContext): RunResults {
	const redacted = Object.entries(results).map(([path, r]) => {
		const said = r.said === undefined ? {} : { said: redact(r.said, ctx) };
		return [path, { ...r, ...said, findings: r.findings.map((f) => ({ ...f, message: redact(f.message, ctx) })) }] as const;
	});
	return Object.fromEntries(redacted);
}

/** The files the census lists, each with its size, which the rules for what is not analysed read. */
type Listed = readonly { readonly file: string; readonly bytes: number }[];

/** Each listed file a rule expects not to analyse, with that rule's kind (§3 `notAnalysed`; R3), by path. */
function notAnalysedOf(listed: Listed): NotAnalysedEntry[] {
	return listed
		.flatMap(({ file, bytes }) => {
			const kind = expectedNotAnalysed(file, bytes);
			return kind === undefined ? [] : [{ path: file, kind: EXPECTED_KIND[kind] }];
		})
		.sort((a, b) => byCodePoint(a.path, b.path));
}

/** The numbers a record's outcome shows of its run (§3 `outcome`; R4): the files listed and analysed, those not analysed, and what it found, in how many files. */
function runNumbers(listed: Listed, results: RunResults, found: readonly FoundEntry[], notAnalysed: readonly NotAnalysedEntry[]): Pick<SweepOutcome, 'listed' | 'analysed' | 'notAnalysed' | 'findings' | 'files'> {
	return {
		listed: listed.length,
		analysed: Object.values(results).filter((r) => r.status === 'ok').length,
		notAnalysed: notAnalysed.length,
		findings: found.reduce((n, e) => n + e.at.length, 0),
		files: new Set(found.flatMap((e) => e.at.map((a) => a.path))).size
	};
}

/**
 * --first's record (Design F §3, §5.2): its found everything the run found, under F-16's selection; each file not
 * analysed as a rule expects, with that rule's kind; it keeps and expires nothing; its outcome the numbers its cycle line
 * shows, none new and none fallen, since the baseline is its found, exactly.
 */
function firstRecordOf(clock: Clock, head: string, run: RunFile, results: RunResults, listed: Listed): SweepRecord {
	const found = foundOf(results);
	const notAnalysed = notAnalysedOf(listed);
	const outcome = { ...runNumbers(listed, results, found, notAnalysed), new: 0, fallen: 0, kept: 0, expired: 0, expiredMarked: 0 };
	return { schema: SWEEP_SCHEMA, kind: 'first', date: clock.date, startedAt: clock.startedAt, commit: head, provenance: runProvenance(run), previous: null, notAnalysed, found, kept: [], expired: [], expiredMarked: [], outcome };
}

// ── --write's record: KEPT, EXPIRED and EXPIRED MARKED, and the held count before and after (Design F §5.2, §5.3) ──

/** One identity a --write reports (Design F §5.2): its RSPEC id and code, how many, and where (for NEW, every place of it in this record; for a fall, its places in the previous record). */
export interface ReportedIdentity {
	readonly rule: string;
	readonly code: string;
	readonly count: number;
	readonly at: readonly BaselinePlace[];
}

/** A fall, and whether it is reported apart (§5.2): the bytes of every file its places are in unchanged, and no new expiry of this sweep's its cause. */
export interface Fall extends ReportedIdentity {
	readonly sameBytes: boolean;
}

/** What a --write's record shows against every record before it (§5.2): NEW and FALLEN by identity, and the sites of its expired marked entries, each a new finding (F-31). */
export interface Comparison {
	readonly new: readonly ReportedIdentity[];
	readonly fallen: readonly Fall[];
	readonly markedSites: number;
}

/** The previous record, lastSweep, as --write reads it (§5.2): its folder, its record, and its results.json as the reading holds it (for the unchanged-bytes report), or undefined where it holds none. */
export interface PreviousRecord {
	readonly folder: string;
	readonly rec: SweepRecord;
	readonly results: RunResults | undefined;
}

/** An identity's key as its RSPEC id and its code: the key is `<rule> <code>`, and neither part holds a space (§2). */
function identityParts(id: IdentityKey): { readonly rule: string; readonly code: string } {
	const at = id.indexOf(' ');
	return { rule: id.slice(0, at), code: id.slice(at + 1) };
}

/** Two reported identities in (rule, code) order, by code point, as the baseline lists them (§4). */
function byReported(a: ReportedIdentity, b: ReportedIdentity): number {
	return byCodePoint(a.rule, b.rule) || byCodePoint(a.code, b.code);
}

/** The identities this record newly expires (§5.2): of each item it lists that no earlier record lists, by its whole pin (`itemKey`). */
function newlyExpired(evidence: readonly SweepRecord[], rec: SweepRecord): Set<IdentityKey> {
	const listed = new Set(evidence.flatMap((r) => r.expired.map((x) => itemKey(x))));
	return new Set(rec.expired.filter((x) => !listed.has(itemKey(x))).map((x) => identityKeyOf(x.key, x.code)));
}

/** Whether the bytes of every file of `at` did not change (§5.2): its results.json sha256 the same in the previous record's and in this run's. Never where the previous one is not read, or there is no place. */
function sameBytes(at: readonly BaselinePlace[], was: RunResults | undefined, now: RunResults): boolean {
	if (was === undefined || at.length === 0) return false;
	return at.every(({ path }) => {
		const before = was[path]?.sha256;
		return before !== undefined && before === now[path]?.sha256;
	});
}

/**
 * What a --write's record shows against every record before it (Design F §5.2), by §3's held count: HELD BEFORE over
 * every other proper version (`evidence`), and HELD over those and this record. NEW = found + kept − HELD, where above 0,
 * with every place of the identity in this record; FALLEN = HELD BEFORE − HELD, where above 0, with its places in the
 * previous record, reported apart when this sweep does not newly expire the identity and every file of those places kept
 * its bytes: another file or the build changed, not it. Nothing is judged on that. Each marked site of an expired marked
 * entry is new too (F-31).
 */
export function comparisonOf(evidence: readonly SweepRecord[], rec: SweepRecord, previous: PreviousRecord, results: RunResults): Comparison {
	const before = heldCount(evidence);
	const held = heldCount([...evidence, rec]);
	const here = placesOf(rec);
	const there = placesOf(previous.rec);
	const expiredNow = newlyExpired(evidence, rec);
	const news: ReportedIdentity[] = [];
	for (const [id, n] of presentOf(rec)) {
		const count = n - (held.get(id) ?? 0);
		if (count > 0) news.push({ ...identityParts(id), count, at: here.get(id) ?? [] });
	}
	const fallen: Fall[] = [];
	for (const [id, n] of before) {
		const count = n - (held.get(id) ?? 0);
		if (count <= 0) continue;
		const at = there.get(id) ?? [];
		fallen.push({ ...identityParts(id), count, at, sameBytes: !expiredNow.has(id) && sameBytes(at, previous.results, results) });
	}
	news.sort(byReported);
	fallen.sort(byReported);
	return { new: news, fallen, markedSites: rec.expiredMarked.reduce((n, x) => n + x.sites, 0) };
}

/** What --write's record is computed from (§5.2, §5.3): its clock reading, the commit swept, the run's two files as the record holds them, the census files with their sizes, the previous record, every proper version's record, the register S5's checks read before the scan, the markers S5's scan finds in the census files, and each file's text at the commit swept. */
export interface WriteInputs {
	readonly date: string;
	readonly startedAt: string;
	readonly head: string;
	readonly run: RunFile;
	readonly results: RunResults;
	readonly listed: Listed;
	readonly previous: PreviousRecord;
	readonly evidence: readonly SweepRecord[];
	readonly register: Register;
	readonly markers: readonly Marker[];
	readonly textOf: (path: string) => string | undefined;
}

/** The numbers a record is first made with, before its outcome is computed from it. */
const NO_NUMBERS: SweepOutcome = { listed: 0, analysed: 0, notAnalysed: 0, findings: 0, files: 0, new: 0, fallen: 0, kept: 0, expired: 0, expiredMarked: 0 };

/**
 * --write's record (Design F §3, §5.2, §5.3), and what it shows against the records before it (`comparisonOf`): its
 * found everything the run found, under F-16's selection; each file not analysed as a rule expects, with that rule's
 * kind; KEPT, from the previous record (lastSweep), in each of those files, by its lines at the commit swept; EXPIRED,
 * each pinned entry past its term as its whole pin; EXPIRED MARKED, each marked entry past its term by file, with its
 * sites; and its outcome: NEW with the marked sites (F-31), FALLEN, what it kept, and the pinned and the marked entries
 * it expired, which the cycle line counts together as the expired exceptions (F-42). Beside them, each entry's rule as
 * the register gives it, by its id (`entryRules`): a record holds no rule for a marked entry (§3), and the README names
 * an expired marked entry by its rule (F:L128-129), as the report does.
 */
export function writeRecordOf(w: WriteInputs): { readonly rec: SweepRecord; readonly comparison: Comparison; readonly entryRules: Readonly<Record<string, string>> } {
	const found = foundOf(w.results);
	const notAnalysed = notAnalysedOf(w.listed);
	const kept = keptOf(w.previous.rec, notAnalysed, w.textOf);
	const expired = expiredOf(w.register, w.date);
	const expiredMarked = expiredMarkedOf(w.register, w.markers, w.date);
	const provenance = runProvenance(w.run);
	const made: SweepRecord = { schema: SWEEP_SCHEMA, kind: 'write', date: w.date, startedAt: w.startedAt, commit: w.head, provenance, previous: w.previous.folder, notAnalysed, found, kept, expired, expiredMarked, outcome: NO_NUMBERS };
	const comparison = comparisonOf(w.evidence, made, w.previous, w.results);
	const outcome: SweepOutcome = {
		...runNumbers(w.listed, w.results, found, notAnalysed),
		new: comparison.new.reduce((n, x) => n + x.count, 0) + comparison.markedSites,
		fallen: comparison.fallen.reduce((n, x) => n + x.count, 0),
		kept: kept.reduce((n, k) => n + k.count, 0),
		expired: expired.length,
		expiredMarked: new Set(expiredMarked.map((x) => x.entry)).size
	};
	const entryRules = Object.fromEntries(w.register.exceptions.map((e) => [e.id, e.rule.key] as const));
	return { rec: { ...made, outcome }, comparison, entryRules };
}

/** What the record's README shows (Design F §3): its folder, its record, the runner's two files as the record holds them, the rule's words for each file not analysed, and for --write what its record shows against the records before it, with each register entry's rule. */
export interface ReadmeInput {
	readonly folder: string;
	readonly rec: SweepRecord;
	readonly run: RunFile;
	readonly results: RunResults;
	/** Each file not analysed as the rules expect, with the rule's words for why (`notAnalysedCheck`'s). */
	readonly why: Readonly<Record<string, string>>;
	/** A --write's: what its record shows against the records before it (`comparisonOf`). */
	readonly comparison?: Comparison;
	/** A --write's: each entry's rule as the register gives it, by its id (`writeRecordOf`), by which an expired marked entry's lines name its rule, since its record holds none (§3). */
	readonly entryRules?: Readonly<Record<string, string>>;
}

function readmeHead(s: ReadmeInput): string[] {
	const p = s.rec.provenance;
	const o = s.rec.outcome;
	return [
		`# The Sonar sweep of ${s.rec.date}`,
		'',
		"Written by `bun run sonar:sweep` (JAN-SONARCM D-4; roadmap S4). The runner's own record is `run.json` and its results",
		"are `results.json`; the sweep's own is `sweep.json`. Each server text in them is redacted.",
		'',
		'| | |',
		'| --- | --- |',
		`| Record | ${pathSpan(`${RECORDS_DIR}/${s.folder}`)} |`,
		`| Tree | \`${s.rec.commit}\`, no uncommitted path |`,
		`| Engine | SonarLint ${p.engine.extension} (language server ${p.engine.languageServer}), SonarJS ${p.engine.sonarjs}, JRE ${p.engine.jre} |`,
		`| Node | ${p.node} |`,
		`| Rule set | ${pathSpan(s.run.ruleSet?.file ?? '?')}, sha256 \`${p.ruleSet}\` |`,
		`| Scope | ${pathSpan(s.run.census?.file ?? '?')}, sha256 \`${p.census}\`: ${o.listed} files, ${o.analysed} analysed |`,
		`| Time | ${cell(s.run.startedAt ?? '?')} to ${cell(s.run.writtenAt ?? '?')} |`,
		`| Findings | ${o.findings} in ${o.files} files |`
	];
}

function readmeNotAnalysed(s: ReadmeInput): string[] {
	const out = ['', '## Not analysed, as the rules expect', ''];
	if (s.rec.notAnalysed.length === 0) return [...out, 'None.'];
	out.push('| File | Why | The server |', '| --- | --- | --- |');
	for (const { path } of s.rec.notAnalysed) {
		const r = s.results[path];
		out.push(`| ${pathSpan(path)} | ${cell(s.why[path] ?? '')} | ${cell(r === undefined ? 'no result' : core.notAnalysedText(r))} |`);
	}
	return out;
}

function readmeFindings(s: ReadmeInput): string[] {
	const out = ['', '## Findings, by file', ''];
	for (const path of Object.keys(s.results).sort(byCodePoint)) {
		const r = s.results[path];
		const shown = r === undefined ? [] : r.findings.filter((f) => isSelected(r, f.rule));
		if (shown.length === 0) continue;
		out.push(`### ${pathSpan(path)}`, '');
		for (const f of shown) out.push(`- ${f.rule} ${f.line}:${f.column ?? 1} ${cell(f.message)}`);
		out.push('');
	}
	return out;
}

/** A place as the README writes it (§3): its path in its code span (`pathSpan`), with the line a finding is on, or what was kept in it. */
function placeWords(p: BaselinePlace): string {
	return 'line' in p ? `${pathSpan(p.path)} line ${p.line}` : `${pathSpan(p.path)} (kept ${p.kept})`;
}

/** An entry's rule as the register gives it (`entryRules`), or `?` where it gives none: the README and the report name an expired marked entry by it. */
function ruleOfEntry(rules: Readonly<Record<string, string>> | undefined, entry: string): string {
	return rules?.[entry] ?? '?';
}

/** One part of the README's comparison: its heading line, `<what>: none.` where it lists nothing, then its lines. */
function againstPart(what: string, count: number, heading: string, lines: readonly string[]): string[] {
	return count === 0 && lines.length === 0 ? ['', `${what}: none.`] : ['', `${what}: ${heading}`, '', ...lines];
}

/** A comparison of nothing: what a README shows against the records when it is given none. */
const NO_COMPARISON: Comparison = { new: [], fallen: [], markedSites: 0 };

/**
 * A --write's README against the records (Design F §3, F:L128-129): what is new, what fell, was kept or expired, each
 * by rule, place and count, with no message and no code, an expired marked entry by its rule as the register gives it
 * (`entryRules`); its counts the record's outcome, which the report and the cycle line read too (F-42).
 */
function readmeAgainst(s: ReadmeInput): string[] {
	const o = s.rec.outcome;
	const c = s.comparison ?? NO_COMPARISON;
	const news = [
		...c.new.map((n) => `- ${n.rule}: ${n.count}, at ${n.at.map(placeWords).join(', ')}`),
		...s.rec.expiredMarked.map((m) => `- ${m.entry}'s marked sites, past its term: ${ruleOfEntry(s.entryRules, m.entry)}, ${m.sites} in ${pathSpan(m.path)}`)
	];
	const apart = ' (reported apart: the bytes of its files did not change, so another file or the build changed, not these)';
	const falls = c.fallen.map((f) => `- ${f.rule}: ${f.count}, where the last sweep found or kept it: ${f.at.map(placeWords).join(', ')}${f.sameBytes ? apart : ''}`);
	const kept = s.rec.kept.map((k) => `- ${pathSpan(k.path)}: ${k.key}, ${k.count}`);
	const expired = [
		...s.rec.expired.map((x) => `- ${x.entry}, pinned, its expiry ${x.expiry}: ${x.key} in ${pathSpan(x.path)}, ${x.named} named`),
		...s.rec.expiredMarked.map((m) => `- ${m.entry}, marked: ${ruleOfEntry(s.entryRules, m.entry)} in ${pathSpan(m.path)}, ${m.sites} site(s)`)
	];
	const exceptions = o.expired + o.expiredMarked;
	return [
		'',
		'## Against the records',
		...againstPart('New', o.new, `${o.new} finding(s), not held: each is to be fixed, or excepted.`, news),
		...againstPart('Fallen', o.fallen, `${o.fallen} finding(s), held no more.`, falls),
		...againstPart('Kept', o.kept, `${o.kept} finding(s), in files this sweep did not analyse.`, kept),
		...againstPart('Expired', exceptions, `${exceptions} exception(s) past their term; each finding of theirs is new.`, expired)
	];
}

/**
 * The record's README, for people (Design F §3; today's form): what was swept and under what; each file not analysed,
 * the rule's words beside the server's; for --first the baseline, its found exactly, and for --write what it shows
 * against the records; and each finding of F-16's selection, `- <key> <line>:<column> <message>` under its file's
 * heading, its message as the record holds it (redacted), through `cell`. Every repository path in its CommonMark code
 * span (`pathSpan`: Design F 8.3 §3, Appendix K's 11), which the guard reads back whole.
 */
export function renderReadme(s: ReadmeInput): string {
	const baseline = ['', '## The baseline', '', `The first engine baseline, \`BASE-001\`, is what this sweep found, exactly (${pathSpan(BASELINE_FILE)}).`];
	const compared = s.rec.kind === 'first' ? baseline : readmeAgainst(s);
	const lines = [...readmeHead(s), ...readmeNotAnalysed(s), ...compared, ...readmeFindings(s)];
	return `${lines.join('\n').trimEnd()}\n`;
}

/** A record's four files, by name, as the sweep writes them. */
type RecordTexts = Readonly<Record<(typeof RECORD_NAMES)[number], string>>;

/** What the run left in its folder, read once after the scan: run.json as it is, results.json, the files the census lists with their sizes, and the rule's words for each file not analysed. */
interface Scanned {
	readonly raw: Readonly<Record<string, unknown>>;
	readonly results: RunResults;
	readonly listed: Listed;
	readonly why: Readonly<Record<string, string>>;
}

/** A sweep's own record as its maker makes it: --first's, or --write's with what it shows against the records before it and each register entry's rule, by its id (`writeRecordOf`). */
interface MadeRecord {
	readonly rec: SweepRecord;
	readonly comparison?: Comparison;
	readonly entryRules?: Readonly<Record<string, string>>;
}

/** A sweep's own record, made from the run's two files as the record holds them (redacted). */
type RecordMaker = (run: RunFile, results: RunResults) => MadeRecord;

/**
 * The record's four files as the sweep writes them (Design F §3, §5.5): the runner's two, each server text redacted
 * (the literals, the forms, and the account's names), the sweep's own record, made from them by `make`, and the README
 * from them; with what --write's record shows against the records before it, and each register entry's rule.
 * `ownRecord`, a test's defective sweep, changes the record before either self-check reads it.
 */
function recordTexts(c: SweepContext, folder: string, s: Scanned, names: readonly string[], make: RecordMaker): Omit<MadeRecord, 'rec'> & { readonly texts: RecordTexts } {
	const seams = c.seams ?? {};
	const ctx: RedactionContext = { root: c.root, home: (seams.home ?? homedir)(), names };
	const run = redactedRun(s.raw, ctx) as RunFile;
	const results = redactedResults(s.results, ctx);
	const made = make(run, results);
	const rec = seams.ownRecord?.(made.rec) ?? made.rec;
	const texts = {
		'run.json': recordJson(run),
		'results.json': recordJson(results),
		'sweep.json': recordJson(rec),
		'README.md': renderReadme({ folder, rec, run, results, why: s.why, comparison: made.comparison, entryRules: made.entryRules })
	};
	return { texts, comparison: made.comparison, entryRules: made.entryRules };
}

/**
 * The sweep's two checks of its own output, each with the reader's own function (Design F §5.2): §5.5's guard over the
 * four files it is about to write, with the account's names, then PROPER and WHOLE on its record as written. A failure
 * of either is a defect of the sweep.
 */
function ownChecks(texts: RecordTexts, folder: string, names: readonly string[]): void {
	const guard = guardProblems(
		RECORD_NAMES.map((name) => ({ name, text: texts[name] })),
		{ names, sweep: true }
	);
	if (guard.length > 0) throw new SweepRefusal(`after its scan, its own guard refuses the record it would write, a defect of the sweep (it redacts every server text): ${guard.join('; ')}`, DEFECT);
	const rec = JSON.parse(texts['sweep.json']) as unknown;
	const why = improperReason(rec, folder) ?? wholeReason(rec as SweepRecord, { run: JSON.parse(texts['run.json']) as unknown, results: JSON.parse(texts['results.json']) as unknown, readme: true });
	if (why !== undefined) throw new SweepRefusal(`after its scan, its own record is not proper or not whole (${why}): a defect of the sweep`, DEFECT);
}

/** The baseline and the page's cycle lines, rendered from one reading with the sweep's own record (Design F §4, §6.6). */
function baselineAndPage(port: GitPort, reading: Reading): { readonly baseline: string; readonly page: string } {
	const tree = reading.treeRecords();
	const baseline = renderBaselineFile({ approved: reading.approved(), tree, evidence: reading.proper().map((v) => v.rec) });
	const page = renderPageRegion(port.readWorkTree(OPERATIONS_PAGE) ?? '', tree);
	if (page === undefined) throw new SweepRefusal(`after its scan, ${OPERATIONS_PAGE} has lost its two markers: put them back where they were, and sweep again`, AFTER_SCAN);
	return { baseline, page };
}

/**
 * The baseline and the page as the history reader renders them with the sweep's own record (Design F §4, §6.6), read
 * after the scan through a port of their own (the questions before it are 25 minutes old), every use of the reading
 * inside the one catch: WHOLE asks git at a candidate only when a use needs it, so a ReadError can come late. git
 * unable to give the reading refuses the sweep after its scan, with nothing written.
 */
function derivedTexts(root: string, folder: string, rec: SweepRecord): { readonly baseline: string; readonly page: string } {
	const port = answeringOnce(gitPort(root));
	try {
		const reading = readHistory(port, { extra: { folder, rec } });
		return baselineAndPage(port, reading);
	} catch (e) {
		if (e instanceof ReadError) throw new SweepRefusal(`after its scan, the baseline cannot be computed: READ: ${e.message}; nothing is written`, AFTER_SCAN);
		throw e;
	}
}

/** A file written as a new file beside its place, then renamed into it (Design F §4, §5.2, §5.5), so that no reader sees half of it: a text, or bytes as they are. */
function writeBeside(path: string, text: string | Uint8Array, seams: SweepSeams): void {
	mkdirSync(dirname(path), { recursive: true });
	const beside = `${path}.sweep-new`;
	writeFileSync(beside, text);
	renameWithRetry(beside, path, seams);
}

/**
 * The writes (Design F §3, §4, §5.2): the four files into a new folder inside the run's own folder, renamed into place,
 * a rename that still fails naming the checked record's place with its way out; then the baseline and the page, each
 * written beside its place and renamed into it. A failure after the record's rename leaves the record in place,
 * untracked, and its crash says the way out.
 */
function writeRecorded(c: SweepContext, clock: Clock, folder: string, texts: RecordTexts, derived: { readonly baseline: string; readonly page: string }): void {
	const seams = c.seams ?? {};
	const staged = join(c.root, '.sonar-remediation', 'sweeps', clock.run, 'record');
	mkdirSync(staged);
	for (const name of RECORD_NAMES) writeFileSync(join(staged, name), texts[name]);
	const into = join(c.root, RECORDS_DIR, folder);
	mkdirSync(dirname(into), { recursive: true });
	try {
		renameWithRetry(staged, into, seams);
	} catch (e) {
		const place = `.sonar-remediation/sweeps/${clock.run}/record/`;
		throw new SweepRefusal(
			`after its scan, its record could not be renamed into place (${codeOf(e)}): it is checked, proper and whole, in ${place}: move it into place by hand, as ${RECORDS_DIR}/${folder}, commit it, then --fit, then commit what it staged`,
			AFTER_SCAN
		);
	}
	try {
		writeBeside(join(c.root, BASELINE_FILE), derived.baseline, seams);
		writeBeside(join(c.root, OPERATIONS_PAGE), derived.page, seams);
	} catch (e) {
		throw new Error(`${errorText(e)}: the record ${RECORDS_DIR}/${folder} is in place, untracked: commit it, then --fit, then commit what it staged`);
	}
}

/**
 * THE NOTES (Design F §5.3, F:L390-394): what a sweep leaves the running pinned entries, for its report (and, from the
 * build plan's Step 15, the monthly banner), failing nothing (F:L290-292): the history reader's `runningNotes` over every
 * proper version's record and the sweep's own, the register S5's checks read before the scan, the new baseline's held
 * count (§3, over those records) and the sweep's own record.
 */
function notesOf(register: Register, evidence: readonly SweepRecord[], rec: SweepRecord): string[] {
	const records = [...evidence, rec];
	return runningNotes(records, register, heldCount(records), rec);
}

/** A written sweep's report's `notes` (Design F §5.3): the field only where the sweep leaves a note. */
function notesField(notes: readonly string[]): Pick<SweepReport, 'notes'> {
	return notes.length > 0 ? { notes } : {};
}

/** What a sweep makes after the runner's count, before it writes (Design F §5.2): the record's four files, its own record, the baseline and the page. */
interface Made {
	readonly texts: RecordTexts;
	readonly rec: SweepRecord;
	readonly derived: { readonly baseline: string; readonly page: string };
}

/** --first's reads after the runner's count: the run judged; the record's files, guarded and checked as its own; the baseline and the page. */
function firstMade(c: SweepContext, clock: Clock, ready: Ready, dir: string): NotAsExpected | Made {
	const judged = judgedRun(c, ready, dir);
	if ('check' in judged) return judged;
	const { names } = ready;
	const { texts } = recordTexts(c, ready.folder, judged, names, (run, results) => ({ rec: firstRecordOf(clock, ready.head, run, results, judged.listed) }));
	ownChecks(texts, ready.folder, names);
	const rec = JSON.parse(texts['sweep.json']) as SweepRecord;
	return { texts, rec, derived: derivedTexts(c.root, ready.folder, rec) };
}

/**
 * --first after its scan, from the runner's folder (Design F §5.2, §5.4, §5.5): the run's tree first (the worktree's
 * refusal), then the files not analysed by their kind (exit 4), then the run's own record; the record's files, guarded
 * and checked as its own; the baseline and the page; the tree asked again (`readAfterScan`); then the writes, and its
 * report with its notes.
 */
function afterFirstScan(c: SweepContext, clock: Clock, ready: Ready, dir: string): Outcome {
	const made = readAfterScan(c, ready.head, () => firstMade(c, clock, ready, dir));
	if ('check' in made) return unexpectedOf(c, 'first', made.check, dir);
	writeRecorded(c, clock, ready.folder, made.texts, made.derived);
	c.out(`sonar:sweep --first: wrote ${RECORDS_DIR}/${ready.folder}/, ${BASELINE_FILE} and the cycle lines of ${OPERATIONS_PAGE}; commit them with BASE-001's item naming ${ready.folder} (the data commit)\n`);
	const notes = notesField(notesOf(ready.register, [], made.rec));
	return { code: EXIT.WRITTEN, report: { outcome: 'written', mode: 'first', record: `${RECORDS_DIR}/${ready.folder}`, newFindings: 0, reasons: [], ...notes } };
}

/**
 * Design F's `--first` (§5.1, §5.2, §5.4), as the command runs it: the clock read once; §5.1's core, refused before
 * the scan; the scan, through the spawn seam; after it, the run judged, the record's files redacted, guarded and
 * checked, the baseline and the page through the history reader, then the writes. Its found is everything the run
 * found, it keeps and expires nothing, and the baseline is its found, exactly (§5.2). Every refusal and error ends in
 * its outcome, never a throw: written 0, refused 2, nothing analysable 3, not as the rules expect 4, crashed 5.
 */
export function firstSweep(c: SweepContext): Outcome {
	return sweepRun(c, 'first', (clock) => beforeFirstScan(c, clock), (clock, ready, dir) => afterFirstScan(c, clock, ready, dir));
}

/**
 * A sweep as the command runs it, whatever its mode (Design F §3, §5.1, §5.2): the clock read once; the mode's refusals
 * before the scan; the scan, through the spawn seam; then the mode's work after it. Every refusal and error ends in its
 * outcome, never a throw: written 0 (or 1, written with new findings), refused 2, nothing analysable 3, not as the
 * rules expect 4, crashed 5.
 */
function sweepRun<R>(c: SweepContext, mode: SweepReport['mode'], before: (clock: Clock) => R, after: (clock: Clock, ready: R, dir: string) => Outcome): Outcome {
	const seams = c.seams ?? {};
	const clock = readClock(seams.now ?? (() => new Date()));
	try {
		const ready = before(clock);
		const dir = join(c.root, '.sonar-remediation', 'sweeps', clock.run);
		if (scanInto(seams.spawn ?? bunIn(c.root), dir)) return { code: EXIT.NOTHING, report: { outcome: 'nothing', mode, reasons: ['the runner found nothing analysable'] } };
		return after(clock, ready, dir);
	} catch (e) {
		return outcomeOfError(mode, e, c.err);
	}
}

// ── Design F's --write (S4; Design F §5.1, §5.2, §5.3, §5.4) ──────────────────────────────────────────────────────
//
// The command's --write (`writeSweep`), the monthly sweep and a package's own: §5.1's core, shared with --first, then
// its own refusals before the scan; after the scan, the run judged as --first judges it, then its own engine against the
// approved record's again (R17), Node reported; its record, with KEPT, EXPIRED and EXPIRED MARKED, the held count before
// and after it, NEW and FALLEN, redacted, guarded and checked as --first's is; the baseline and the page through the
// history reader with it; then the writes, and its report. A record never gives a finding more room (§3).

/**
 * The previous record (lastSweep: the newest proper record of HEAD's tree, by startedAt then folder), with its
 * results.json as the reading holds it; every proper version's record, over which HELD BEFORE is counted (§5.2); and
 * the approved record's provenance (§5.1). Read once before the scan: a commit made during it is refused after it (the
 * run's tree.head), so the history is the one swept.
 */
function priorAt(reading: Reading): { readonly approved: RecordProvenance | undefined; readonly previous: PreviousRecord | undefined; readonly evidence: readonly SweepRecord[] } {
	const last = reading.treeRecords().at(-1);
	const blob = last?.files.get('results.json');
	const text = blob === undefined ? undefined : reading.text(blob);
	const previous = last === undefined ? undefined : { folder: last.folder, rec: last.rec, results: text === undefined ? undefined : (JSON.parse(text) as RunResults) };
	return { approved: reading.approved()?.rec.provenance, previous, evidence: reading.proper().map((v) => v.rec) };
}

/**
 * A file's text in the clean work tree, at the commit swept, decoded as the runner decodes the text it sends (Buffer's
 * `toString('utf8')`, each byte that is not UTF-8 read as U+FFFD): KEPT counts its lines by it, and S5's scan reads its
 * markers in it (§5.2, §5.3). The census is fresh and the tree clean, so each census file is there.
 */
function workTreeText(root: string): (path: string) => string {
	return (path) => readFileSync(join(root, path)).toString('utf8');
}

/** What --write says of its record (§5.2): each identity NEW, with every place of it; each marked site past its term, new (F-31), by its entry's rule (`entryRules`), as the README names it; and each fall reported apart. */
function writeSaid(c: SweepContext, rec: SweepRecord, comparison: Comparison, entryRules: Readonly<Record<string, string>> | undefined): void {
	const where = (p: BaselinePlace): string => ('line' in p ? `${p.path}:${p.line}` : `${p.path} (kept ${p.kept})`);
	for (const n of comparison.new) c.out(`new: ${n.rule} \`${n.code}\`: ${n.count}, at ${n.at.map(where).join(', ')}\n`);
	for (const m of rec.expiredMarked) c.out(`new: ${m.entry}'s marked sites, past its term: ${ruleOfEntry(entryRules, m.entry)}, ${m.sites} in ${m.path}\n`);
	for (const f of comparison.fallen.filter((x) => x.sameBytes)) {
		const files = [...new Set(f.at.map((p) => p.path))];
		c.out(`fallen apart: ${f.rule} \`${f.code}\`: ${f.count}: the bytes of ${files.join(', ')} did not change, so another file or the build changed, not these\n`);
	}
}

/** --write's made: --first's, with the run's provenance and what its record shows against the records before it. */
interface WriteMade extends Made, Omit<MadeRecord, 'rec'> {
	readonly ran: RecordProvenance;
}

/**
 * --write's reads after the runner's count: the run judged; its engine against the approved record's again (R17); KEPT
 * and S5's markers read from the work tree; the record's files, guarded and checked as its own; the baseline and the page.
 */
function writeMade(c: SweepContext, clock: Clock, ready: WriteReady, dir: string): NotAsExpected | WriteMade {
	const judged = judgedRun(c, ready, dir);
	if ('check' in judged) return judged;
	const ran = runProvenance(judged.raw as RunFile);
	const again = approvedEngineProblems(ready.approved, ran);
	if (again.length > 0) throw new SweepRefusal(`after its scan, ${again.join('; ')}`, AFTER_SCAN);
	const { names } = ready;
	const textOf = workTreeText(c.root);
	const markers = scanScope(ready.census.files.map((path) => ({ path, text: textOf(path) }))).markers;
	const made = (run: RunFile, results: RunResults) =>
		writeRecordOf({ date: clock.date, startedAt: clock.startedAt, head: ready.head, run, results, listed: judged.listed, previous: ready.previous, evidence: ready.evidence, register: ready.register, markers, textOf });
	const { texts, ...shown } = recordTexts(c, ready.folder, judged, names, made);
	ownChecks(texts, ready.folder, names);
	const rec = JSON.parse(texts['sweep.json']) as SweepRecord;
	return { texts, rec, derived: derivedTexts(c.root, ready.folder, rec), ran, ...shown };
}

/**
 * --write after its scan, from the runner's folder (Design F §5.1, §5.2, §5.4, §5.5): the run judged as --first's is;
 * then its own engine, rule set and scope settings against the approved record's again (R17: a refusal after the scan
 * that names no file); its record, made over the previous record and every proper version, guarded and checked as its
 * own; the baseline and the page; the tree asked again (`readAfterScan`); a Node not the approved record's reported,
 * never refused; then the writes. Exit 1 when its record holds anything new (F-31: the marked sites past their term
 * among it), 0 otherwise.
 */
function afterWriteScan(c: SweepContext, clock: Clock, ready: WriteReady, dir: string): Outcome {
	const made = readAfterScan(c, ready.head, () => writeMade(c, clock, ready, dir));
	if ('check' in made) return unexpectedOf(c, 'write', made.check, dir);
	if (made.ran.node !== ready.approved.node) c.out(`note: the approved record was taken on Node ${ready.approved.node}, and this sweep's run on Node ${made.ran.node}: Node is not the engine J3 binds, so it is reported, never refused\n`);
	writeRecorded(c, clock, ready.folder, made.texts, made.derived);
	c.out(`sonar:sweep --write: wrote ${RECORDS_DIR}/${ready.folder}/, ${BASELINE_FILE} and the cycle lines of ${OPERATIONS_PAGE}; commit them in their own commit\n`);
	writeSaid(c, made.rec, made.comparison ?? NO_COMPARISON, made.entryRules);
	const newFindings = made.rec.outcome.new;
	const notes = notesField(notesOf(ready.register, ready.evidence, made.rec));
	return { code: newFindings > 0 ? EXIT.NEW_FINDINGS : EXIT.WRITTEN, report: { outcome: 'written', mode: 'write', record: `${RECORDS_DIR}/${ready.folder}`, newFindings, reasons: [], ...notes } };
}

/**
 * Design F's `--write` (§5.1, §5.2, §5.3, §5.4), as the command runs it: the clock read once; §5.1's core and its own
 * refusals before the scan; the scan; after it, the run judged, its engine checked again, its record made, redacted,
 * guarded and checked, the baseline and the page through the history reader, then the writes. Its record keeps, in each
 * file it did not analyse, what the previous record found or kept there; lists each exception past its term; and is held
 * with every proper record before it: a finding is held no more often than every record found or kept it, less every
 * expired pin (§3).
 */
export function writeSweep(c: SweepContext): Outcome {
	return sweepRun(c, 'write', (clock) => beforeWriteScan(c, clock), (clock, ready, dir) => afterWriteScan(c, clock, ready, dir));
}

// ── Design F's --fit (S4; Design F §5.2, §6) ──────────────────────────────────────────────────────────────────────
//
// The command's --fit (`fitSweep`), with no scan. Its refusals, in the build plan's order (its Steps 9 and 10), each
// before every one after it: the environment §6 refuses; an operation in progress, its state named alone with its own
// way out; a sparse checkout that leaves out the page, the baseline or the records folder; a change of any kind in the
// two record globs of 6.2a, each named with 6.2a's own way out (the baseline and the page are --fit's to write); the
// page without its two markers (6.6's way out); and an edit of the page outside its markers that is not staged. Then
// HEAD's records, read once: each record folder RECORDS STAY requires, and each of HEAD's tree that 2b fails, is put
// back from its source (R13), with no overlay; then a fresh port reads the index, and the baseline (when a proper
// version exists) and the page are written LF, each beside its place and renamed into it, both are staged, and every
// path staged is printed. Every use of each reading is inside the catch that refuses a ReadError in --fit's own words:
// WHOLE asks git at a candidate only when a use needs it.

/** --fit's refusal while an operation is in progress (Design F §5.2): its state, the first found in Design F's order, named alone, with its own way out. */
function operationOf(port: GitPort): string[] {
	const op = operationInProgress(port);
	return op === undefined ? [] : [`an operation is in progress (${op.name}, ${op.way}); then --fit, then commit`];
}

/**
 * --fit's refusal of a sparse checkout (Design F §5.2): one that leaves out the page or the baseline, in the check's
 * words, since the check reads both from the work tree; and one that leaves out the records folder, where --fit puts
 * record folders back (W6-8: the check reads the records through git, so only --fit and the sweep refuse that).
 */
function fitSparseOf(port: GitPort): string[] {
	const records = sparseRefusals(port, [RECORDS_DIR]).length === 0 ? [] : [`ENV: a sparse checkout leaves out ${RECORDS_DIR}: include it, then --fit (--fit puts record folders back there)`];
	return [...sparseRefusals(port, [OPERATIONS_PAGE, BASELINE_FILE]), ...records];
}

/**
 * --fit's refusal while the two record globs of 6.2a hold any change, staged, unstaged, untracked or ignored (Design F
 * §5.2, F:L305-306; W5-9): each named with 6.2a's own way out for it, by the history reader's `recordChangeProblems`,
 * the check's own; the baseline and the page are --fit's to write. HEAD's records, read for it, refuse --fit in --fit's
 * own READ: words when git cannot give them, every use of the reading inside the catch.
 */
function fitRecordsOf(port: GitPort): string[] {
	let reds: string[];
	try {
		reds = recordChangeProblems(port, readHistory(port));
	} catch (e) {
		if (e instanceof ReadError) throw new SweepRefusal(`HEAD's records cannot be read: READ: ${e.message}; nothing is put back or written`);
		throw e;
	}
	return reds.length === 0 ? [] : [`the record folders hold uncommitted changes, each named with 6.2a's way out: ${reds.join('; ')}; then --fit`];
}

/** The lines of a page's region outside its markers, as one text: the lines up to the begin marker's and from the end marker's on. */
function outsideOf(region: PageRegion): string {
	return JSON.stringify([region.head, region.tail]);
}

/**
 * --fit's last two refusals (Design F §5.2), in their order, each thrown: the work tree's page without its two markers,
 * read by lines (§2's splitter), with 6.6's way out; then an edit of the page outside its markers that is not staged,
 * the page read as text, CR LF read as LF: its lines outside the markers against the index's page's (`git show
 * :./<page>`, as the one count reads it). When the index's page lacks its markers, or the index holds none, the whole
 * page is compared with it, and differs: the work tree's holds its markers. The work tree's page's region, which
 * --fit's cycle lines are written into, when neither refuses.
 */
function fitPageRegion(port: GitPort): PageRegion {
	const region = pageRegion(port.readWorkTree(OPERATIONS_PAGE) ?? '');
	if (region === undefined) {
		throw new SweepRefusal(`${OPERATIONS_PAGE} is without its two markers (${RECORDS_BEGIN} and ${RECORDS_END}, each on a line of its own, the end after the begin): ${MARKERS_WAY}`);
	}
	const staged = port.status(['show', `:./${OPERATIONS_PAGE}`]);
	const index = staged.status === 0 ? pageRegion(staged.out) : undefined;
	if (index === undefined) {
		throw new SweepRefusal(`the index's ${OPERATIONS_PAGE} is without its two markers, so the whole page is compared with it, and the work tree's is not the index's: stage the page (git add), then --fit`);
	}
	if (outsideOf(region) !== outsideOf(index)) throw new SweepRefusal(`${OPERATIONS_PAGE} holds an edit outside its two markers that is not staged (read as LF): stage the page (git add), then --fit`);
	return region;
}

/**
 * HEAD's records, read once (Design F §5.2), and the record folders --fit puts back, each with its source (the history
 * reader's `foldersToPutBack`, by the check's own 2b and 2e judgements): every use of the reading inside the one catch,
 * since WHOLE asks git at a candidate only when a use needs it, so a ReadError can come late.
 */
function putBackPlan(port: GitPort): readonly PutBack[] {
	try {
		return foldersToPutBack(readHistory(port));
	} catch (e) {
		if (e instanceof ReadError) throw new SweepRefusal(`HEAD's records cannot be read: READ: ${e.message}; nothing is put back or written`);
		throw e;
	}
}

/**
 * Each record folder put back from its source (Design F §5.2): `git restore --source=<commit> --staged --worktree --
 * docs/operations/sonar-cycles/<folder>`, in the index and in the work tree, with no overlay, so that a file the source
 * lacks goes.
 */
function putBack(root: string, plan: readonly PutBack[]): void {
	const git = gitPort(root);
	for (const { folder, source } of plan) git.out(['restore', `--source=${source}`, '--staged', '--worktree', '--', `${RECORDS_DIR}/${folder}`]);
}

/** What --fit writes (Design F §4, §5.2): the baseline, where a proper version exists, and the page. */
interface Fitted {
	readonly baseline: string | undefined;
	readonly page: string;
}

/**
 * The baseline and the page as the history reader renders them from the index's records once the folders are put back
 * (Design F §5.2), read through a port of its own, since the restore changed the index: the baseline only where a proper
 * version exists, the page's cycle lines written into the region --fit checked. Every use of the reading inside the one
 * catch, since APPROVED asks WHOLE at a candidate: git unable to give the reading refuses, the folders put back staged
 * (`staged`, their paths), and nothing more written.
 */
function fittedTexts(root: string, region: PageRegion, staged: readonly string[]): Fitted {
	const port = answeringOnce(gitPort(root));
	try {
		const reading = readHistory(port, { tree: 'INDEX' });
		const tree = reading.treeRecords();
		const evidence = reading.proper().map((v) => v.rec);
		const baseline = evidence.length === 0 ? undefined : renderBaselineFile({ approved: reading.approved(), tree, evidence });
		return { baseline, page: pageWithRecords(region, tree) };
	} catch (e) {
		if (!(e instanceof ReadError)) throw e;
		const done = staged.length === 0 ? 'nothing is written' : `the folders it put back stay staged (${staged.join(', ')}), and the baseline and the page are not written`;
		throw new SweepRefusal(`the index's records cannot be read: READ: ${e.message}; ${done}`);
	}
}

/**
 * --fit's writes (Design F §4, §5.2): the baseline, where a proper version exists, and the page, LF, each written as a
 * new file beside its place and renamed into it, then both staged; the paths it staged.
 */
function writeFitted(c: SweepContext, fitted: Fitted): string[] {
	const written = [...(fitted.baseline === undefined ? [] : [{ path: BASELINE_FILE, text: fitted.baseline }]), { path: OPERATIONS_PAGE, text: fitted.page }];
	for (const { path, text } of written) writeBeside(join(c.root, path), text, c.seams ?? {});
	const paths = written.map(({ path }) => path);
	gitPort(c.root).out(['add', '--', ...paths]);
	return paths;
}

/**
 * Design F's `--fit` (§5.2), as the command runs it, with no scan: its refusals, each before every one after it; then
 * the folders HEAD's records need put back from their sources; then the baseline and the page from a fresh reading of
 * the index, written LF beside their places and renamed, and staged; every path staged printed, each folder put back
 * with its source. Every refusal and error ends in its outcome, never a throw: written 0, refused 2, crashed 5.
 */
export function fitSweep(c: SweepContext): Outcome {
	try {
		const port = answeringOnce(gitPort(c.root));
		refuseFirstOf([() => environmentRefusals(port), () => operationOf(port), () => fitSparseOf(port)]);
		refuseFirstOf([() => fitRecordsOf(port)]);
		const region = fitPageRegion(port);
		const plan = putBackPlan(port);
		putBack(c.root, plan);
		const staged = writeFitted(c, fittedTexts(c.root, region, plan.map(({ folder }) => `${RECORDS_DIR}/${folder}/`)));
		for (const { folder, source } of plan) c.out(`sonar:sweep --fit: staged ${RECORDS_DIR}/${folder}/, put back from ${source.slice(0, 8)}\n`);
		for (const path of staged) c.out(`sonar:sweep --fit: staged ${path}\n`);
		c.out('sonar:sweep --fit: commit what it staged\n');
		return { code: EXIT.WRITTEN, report: { outcome: 'written', mode: 'fit', reasons: [] } };
	} catch (e) {
		return outcomeOfError('fit', e, c.err);
	}
}

// ── Design F's --next-id (S4; Design F §5.3, F:L324-333) ─────────────────────────────────────────────────────────
//
// The command's --next-id (`nextIdSweep`), with no scan: the id a NEW exception takes, printed before a ruling is
// drafted, by the history reader's one function, which R-EXP's ways out print too. Refused as §6 refuses its
// environment (the build plan's Q7: on a shallow or grafted clone it could hand out an id twice), where it cannot read
// the register, whose ids count, or HEAD's records, and past EXC-999 (R18).

/**
 * The register as --next-id reads it, from the work tree: its JSON, which reads as a register, every id of it counting
 * (`workTreeIds`); a register it cannot read refused, naming why, before HEAD's records are read: no file, not JSON,
 * or JSON that does not read as a register (the build's reading, Appendix L: read as holding no id, it would not
 * fail closed).
 */
function registerForNextId(port: GitPort): unknown {
	const text = port.readWorkTree(REGISTER_FILE);
	if (text === undefined) throw new SweepRefusal(`${REGISTER_FILE} cannot be read (there is no such file), and --next-id reads the ids it holds: put it back, then --next-id`);
	let register: unknown;
	try {
		register = JSON.parse(text) as unknown;
	} catch {
		// The parser's words quote the text, line breaks and all: the fault is named as the check names it.
		throw new SweepRefusal(`${REGISTER_FILE} cannot be read (it does not parse as JSON), and --next-id reads the ids it holds: put it right, then --next-id`);
	}
	try {
		workTreeIds(register);
	} catch (e) {
		if (e instanceof NotARegister) throw new SweepRefusal(e.message);
		throw e;
	}
	return register;
}

/** `nextIdOf` over one reading of HEAD's records, every use of it inside the catch: a reading git cannot give refused in READ: words, and no id left refused in R18's (`NoIdLeft`'s). */
function nextIdOver(port: GitPort, register: unknown): string {
	try {
		return nextIdOf(port, register, readHistory(port));
	} catch (e) {
		if (e instanceof ReadError) throw new SweepRefusal(`HEAD's records cannot be read: READ: ${e.message}; no id is printed`);
		if (e instanceof NoIdLeft) throw new SweepRefusal(e.message);
		throw e;
	}
}

/**
 * Design F's `--next-id` (§5.3), as the command runs it, with no scan and writing nothing: its refusals, each before
 * every one after it (the environment §6 refuses, then a register it cannot read); then one more than the highest id
 * the register holds, that any version of it in HEAD's history held, or that any proper record lists in `expired` or
 * in `expiredMarked`, printed EXC- and three digits on a line of its own, exit 0. Every refusal and error ends in its
 * outcome, never a throw: written 0, refused 2, crashed 5.
 */
export function nextIdSweep(c: SweepContext): Outcome {
	try {
		const port = answeringOnce(gitPort(c.root));
		refuseFirstOf([() => environmentRefusals(port)]);
		const id = nextIdOver(port, registerForNextId(port));
		c.out(`${id}\n`);
		return { code: EXIT.WRITTEN, report: { outcome: 'written', mode: 'next-id', reasons: [] } };
	} catch (e) {
		return outcomeOfError('next-id', e, c.err);
	}
}

// ── Design F's --redact (S4; Design F §5.5, §6.2a, F:L513-535, L676-677) ──────────────────────────────────────────
//
// The command's --redact (`redactSweep`), with no scan: clause 7's way out for a machine path in a committed record
// (version 8.1). Refused as --fit is (F:L518-519), each refusal before every one after it: the environment §6 refuses;
// an operation in progress, its state named alone with its own way out; a sparse checkout that leaves out the records
// folder, where it writes; then HEAD's records, read once, in READ: words where git cannot give them, and any change in
// the two record globs of 6.2a but its own output, each named with 6.2a's own way out. Then each file clause 7's guard
// names with --redact's way out (the history reader's `redactionsOf`, from the guard's own judgement), rewritten by the
// one redaction, written beside its place and renamed into it, then staged, each path read literally; every path
// staged printed, then the word to commit. It never touches sweep.json, nor a file the guard passes or names with
// another way out. A run with nothing to rewrite writes and stages nothing, says so, and exits 0.

/** --redact's refusal while an operation is in progress (F:L518-519): its state, the first found in Design F's order, named alone, with its own way out. */
function redactOperationOf(port: GitPort): string[] {
	const op = operationInProgress(port);
	return op === undefined ? [] : [`an operation is in progress (${op.name}, ${op.way}); then --redact, then commit`];
}

/** --redact's refusal of a sparse checkout that leaves out the records folder, where it rewrites record files (F:L518-519; W6-8); the page and the baseline it neither reads from the work tree nor writes. */
function redactSparseOf(port: GitPort): string[] {
	return sparseRefusals(port, [RECORDS_DIR]).length === 0 ? [] : [`ENV: a sparse checkout leaves out ${RECORDS_DIR}: include it, then --redact (--redact rewrites record files there)`];
}

/**
 * HEAD's records, read once (Design F §5.5): refused while the two record globs hold any change but --redact's own
 * output, each named with 6.2a's way out (`redactChangeProblems`), and in --redact's own READ: words when git cannot
 * give them, every use of the reading inside the one catch; else the files it rewrites, with what it writes in each.
 */
function redactPlan(port: GitPort): readonly Redaction[] {
	try {
		const reading = readHistory(port);
		const reds = redactChangeProblems(port, reading);
		if (reds.length > 0) throw new SweepRefusal(`the record folders hold uncommitted changes, each named with 6.2a's way out: ${reds.join('; ')}; then --redact`);
		return redactionsOf(reading);
	} catch (e) {
		if (e instanceof ReadError) throw new SweepRefusal(`HEAD's records cannot be read: READ: ${e.message}; nothing is rewritten or staged`);
		throw e;
	}
}

/**
 * --redact's writes (F:L520-526): each file written beside its place and renamed into it, then all staged, each path
 * read literally (`:(literal)`), so that no other file a path's brackets would match is staged with it; the paths staged.
 */
function writeRedacted(c: SweepContext, plan: readonly Redaction[]): string[] {
	if (plan.length === 0) return [];
	for (const { path, bytes } of plan) writeBeside(join(c.root, path), bytes, c.seams ?? {});
	const written = plan.map(({ path }) => path);
	gitPort(c.root).out(['add', '--', ...written.map((path) => `:(literal)${path}`)]);
	return written;
}

/**
 * Design F's `--redact` (§5.5, version 8.1), as the command runs it, with no scan: its refusals, each before every one
 * after it; then each file clause 7's guard names with --redact's way out, rewritten by the one redaction, written
 * beside its place and renamed into it, and staged; every path staged printed, then the word to commit; or, with none,
 * the word that it had nothing to rewrite. Every refusal and error ends in its outcome, never a throw: written 0, refused
 * 2, crashed 5.
 */
export function redactSweep(c: SweepContext): Outcome {
	try {
		const port = answeringOnce(gitPort(c.root));
		refuseFirstOf([() => environmentRefusals(port), () => redactOperationOf(port), () => redactSparseOf(port)]);
		const staged = writeRedacted(c, redactPlan(port));
		for (const path of staged) c.out(`sonar:sweep --redact: staged ${path}\n`);
		c.out(staged.length === 0 ? 'sonar:sweep --redact: clause 7 names no record file it rewrites: nothing is written or staged\n' : 'sonar:sweep --redact: commit what it staged\n');
		return { code: EXIT.WRITTEN, report: { outcome: 'written', mode: 'redact', reasons: [] } };
	} catch (e) {
		return outcomeOfError('redact', e, c.err);
	}
}

/** A mode's run: --first's and --write's sweeps, --fit, --next-id and --redact, each Design F's; none is left that a later step builds. */
function outcomeOfMode(mode: SweepMode, c: SweepContext): Outcome {
	if (mode === 'first') return firstSweep(c);
	if (mode === 'write') return writeSweep(c);
	if (mode === 'fit') return fitSweep(c);
	if (mode === 'next-id') return nextIdSweep(c);
	return redactSweep(c);
}

/**
 * The command. `--first`, `--write`, `--fit`, `--next-id` and `--redact` are Design F's (`firstSweep`, `writeSweep`,
 * `fitSweep`, `nextIdSweep`, `redactSweep`), their seams `seams`. With `--report=<file>`, what it did is written there
 * too, for a caller to read in place of the exit code.
 */
export function main(argv: readonly string[], out: (s: string) => void, err: (s: string) => void, root = JPWB_ROOT, seams: SweepSeams = {}): number {
	const command = parseCommand(argv);
	if (command === undefined) {
		err(`${USAGE}\n`);
		return EXIT.REFUSED;
	}
	const outcome = outcomeOfMode(command.mode, { root, out, err, seams });
	if (command.report === undefined) return outcome.code;
	try {
		writeFileSync(command.report, `${JSON.stringify(outcome.report, null, 1)}\n`);
		return outcome.code;
	} catch (e) {
		err(`sonar:sweep: its report could not be written to ${command.report} (${errorText(e)})\n`);
		return EXIT.CRASHED;
	}
}

if (import.meta.main) process.exit(main(process.argv.slice(2), (s) => process.stdout.write(s), (s) => process.stderr.write(s)));
