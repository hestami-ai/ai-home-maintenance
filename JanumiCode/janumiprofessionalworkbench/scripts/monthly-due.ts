/**
 * `bun run monthly:due` — the monthly Sonar sweep, run by the gate when it is due (JAN-SONARCM D-4; roadmap S4; the
 * sponsor's ruling of 2026-11-18, "gate runs it when due as you recommend"). `gate:tail` runs it after its own steps,
 * so it runs only when the whole gate has passed.
 *
 * When a month has passed since the baseline's last sweep (the same day of the next month, or that month's last day),
 * on a clean, committed tree, outside the floor lane, with no operation or bisect in progress (named alone, in the
 * sweep's own words, before the tree's count: Design F §5.1, F:L222), with the engine installed, and with no other
 * worktree of this clone holding the due date's claim, it runs `bun run sonar:sweep -- --write --report=<file>`, and
 * reads what the sweep did from that report, never from its exit code (F-12 of "The review of S4's code, and its
 * fixes"). A sweep that wrote leaves its record, the falls and a line of the operations page in the tree, for this
 * session to commit: `bun run mutants` refuses a changed tree until then. New findings, and the notes on the running
 * exceptions, are listed and fail nothing (Design F §5.3); an agent named by the sponsor manages what the sweep found.
 * A sweep refused, or not as the rules expect, wrote nothing, and its claim holds by its cause, so that no later gate
 * pays the 25 minutes again for the same answer (F-23, F-43): the commit it was refused on, and every commit whose tree
 * holds the files it named as they were; for files that only timed out, or for a defect of the sweep, which names no
 * file (Design F §5.4), every gate for a day; for an edit or a commit made while it ran, nothing. Every gate prints
 * each refusal first, but one the worktree caused, and the managing agent removes the claim's file once it is resolved.
 * Every claim of the due date is read. A sweep that crashed lets the next gate try again, but one that crashed after
 * its record was renamed into place, whose record the step names: commit the record, then `--fit` (Design F §5.2).
 * Otherwise the step prints that the sweep is due and why it did not run. It exits 0 whatever the sweep found or
 * refused, and when git or the file system fails under it: only a defect in this step's own code fails the gate. The
 * gate fails on no date; this one step's work starts on one.
 *
 * The currency review stays out of the gate (the sponsor's ruling; REG-Q-049): `bun run toolchain:review` is the
 * managing agent's command. This step is a marked interim carrier (REG-D-012 (3)): its authority-transfer plan is a
 * scheduled CI job, in the sponsor's words "It might move to the continuous integration (CI) once that is setup".
 */

import { spawnSync } from 'node:child_process';
import { existsSync, linkSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { BASELINE_FILE, core, dueDate, nextDay, OPERATIONS_PAGE, parseBaselineFile, recordFolderName, RECORDS_DIR, type BaselineFile } from './sonar/baseline.js';
import { operationRefusal } from './sonar/baseline-history.js';
import { gitOut, gitPort, JPWB_ROOT } from './sonar/census.js';
import type { SweepReport } from './sonar/sweep.js';

/**
 * What a refused claim holds, by its cause (F-43; Design F §5.4): the files a sweep not as the rules expect named, or
 * that any other refusal after the scan named, each by its blob at the commit it was refused on, so that every commit
 * whose tree holds them as they were is held; 'timeout', where each of a run's files only timed out, the machine's
 * cause, and 'defect', a defect of the sweep (its own guard, or its own PROPER and WHOLE), which names no file: each
 * holds every gate for a day; 'worktree', for a refusal the worktree caused during the scan (an edit, or a commit),
 * which holds nothing. With none, a refusal holds its own commit.
 */
export type ClaimCause = { readonly files: Readonly<Record<string, string>> } | 'timeout' | 'defect' | 'worktree';

/** A claim on one due date's sweep, kept in the clone's shared git folder so that every worktree sees it. */
export interface Claim {
	readonly worktree: string;
	readonly head: string;
	readonly startedAt: string;
	readonly status: 'running' | 'written' | 'refused' | 'failed';
	readonly record?: string;
	readonly reason?: string;
	readonly cause?: ClaimCause;
}

/**
 * The claims on each due date. A claim is a numbered file, made only if no other has that number, and the newest
 * number is the claim being run (F-12): taking one over is as atomic as taking it first, and a late write from a sweep
 * that was taken over lands in its own older file. Every claim of a due date is read (F-43).
 */
export interface ClaimStore {
	/** The newest claim on a due date, with its number, or undefined where none is. */
	read(due: string): { readonly claim: Claim; readonly generation: number } | undefined;
	/** Every claim on a due date, oldest first. */
	list(due: string): readonly { readonly claim: Claim; readonly generation: number }[];
	/** Takes the number after `after`, only if no one has: the number taken, or undefined. */
	take(due: string, claim: Claim, after: number): number | undefined;
	/** Writes a claim at its own number. */
	update(due: string, generation: number, claim: Claim): void;
	/** The file a numbered claim is in. */
	file(due: string, generation: number): string;
	/** The file the sweep of a numbered claim writes its report into. */
	report(due: string, generation: number): string;
}

export interface DueDeps {
	readonly today: string;
	readonly now: number;
	readonly floorLane: boolean;
	readonly worktree: string;
	readonly readBaseline: () => BaselineFile | undefined;
	/**
	 * An operation or a bisect in progress, in the sweep's own words (Design F §5.1, F:L222: the history reader's
	 * `operationRefusal`, one definition), or undefined while neither is: refused alone, before the count of uncommitted
	 * paths, as the sweep refuses it (the lead's ruling of 2026-11-29 16:29Z).
	 */
	readonly operation: () => string | undefined;
	readonly uncommitted: () => readonly string[];
	readonly head: () => string;
	readonly engineProblem: () => string | undefined;
	readonly claims: ClaimStore;
	readonly recordPresent: (claim: Claim) => boolean;
	/**
	 * Whether this checkout's work tree holds a record folder (Design F §5.2, F:L292-294): a sweep that crashed after its
	 * record was renamed into place left it there, untracked, and the crash's words look for it, never in a commit.
	 */
	readonly recordInTree: (record: string) => boolean;
	/** The blob of each path at a commit (F-43): what a refused claim's files are compared with. */
	readonly filesAt: (head: string, paths: readonly string[]) => Readonly<Record<string, string>>;
	/** Runs the sweep, its report written to `report`; its exit code, for the message alone. */
	readonly sweep: (report: string) => number;
	/** Removes a report file before its sweep, so a claim number used again never reads an earlier sweep's (F-25). */
	readonly discardReport: (path: string) => void;
	readonly readReport: (path: string) => SweepReport | undefined;
	readonly out: (s: string) => void;
}

/** A running claim older than this did not finish: its sweep died, and another gate may run it. */
export const STALE_CLAIM_MS = 3 * 60 * 60 * 1000;

/**
 * A refused sweep whose files only timed out holds every gate this long: the machine refused it, not the tree (F-43);
 * and so does one refused by a defect of the sweep, which names no file (Design F §5.4: held for a day as the timeout is).
 */
export const TIMEOUT_HOLD_MS = 24 * 60 * 60 * 1000;

/** Why a refused claim that holds every gate for a day holds it, by its cause, in the words its gate prints (F-43; Design F §5.4). */
const HELD_FOR_A_DAY = { timeout: 'timed out on the machine, not on the tree', defect: 'was a defect of the sweep, which names no file' } as const;

/** Whether a commit's tree holds a refused claim's files as they were. */
function sameFiles(was: Readonly<Record<string, string>>, now: Readonly<Record<string, string>>): boolean {
	const paths = Object.keys(was);
	return paths.length > 0 && paths.every((p) => now[p] === was[p]);
}

/**
 * Why an existing claim stops this gate, on its commit `head`, from sweeping; or undefined when it does not hold.
 * `recordPresent` is whether the claim's record stands: a written claim's, or for a running claim past its hours, the
 * record its sweep would have written (F-44). `filesAt` gives the blobs at `head` of a refused claim's files (F-43).
 */
export function claimHolds(
	claim: Claim,
	now: number,
	recordPresent: boolean,
	head: string,
	filesAt?: (paths: readonly string[]) => Readonly<Record<string, string>>
): string | undefined {
	const age = now - Date.parse(claim.startedAt);
	if (claim.status === 'running') {
		if (age < STALE_CLAIM_MS) return `${claim.worktree} began this sweep at ${claim.startedAt} and is running it`;
		return recordPresent ? `${claim.worktree}'s sweep at ${claim.startedAt} wrote its record, though its claim was never marked so; that record lands with its branch` : undefined;
	}
	if (claim.status === 'written') return recordPresent ? `${claim.worktree} ran it at ${claim.startedAt}; its record, ${claim.record ?? '?'}, lands with that branch` : undefined;
	if (claim.status !== 'refused' || claim.cause === 'worktree') return undefined;
	if (claim.cause === 'timeout' || claim.cause === 'defect') {
		if (age >= TIMEOUT_HOLD_MS) return undefined;
		return `the refused sweep above ${HELD_FOR_A_DAY[claim.cause]}; it holds every gate until ${new Date(Date.parse(claim.startedAt) + TIMEOUT_HOLD_MS).toISOString()}`;
	}
	if (claim.head === head) return `the refused sweep above holds this commit, ${head.slice(0, 8)}; a gate on a commit without its cause tries again`;
	const files = claim.cause?.files;
	if (files !== undefined && filesAt !== undefined && sameFiles(files, filesAt(Object.keys(files)))) {
		return `the refused sweep above holds this commit too, ${head.slice(0, 8)}: its tree holds the files that sweep named, as they were (${Object.keys(files).join(', ')})`;
	}
	return undefined;
}

/** What every gate on a due date says first about a refused claim, whatever its commit (F-23): a defect of the sweep in its own words (Design F §5.4, F:L415). */
export function refusedNotice(claim: Claim, file: string): string {
	const what = claim.cause === 'defect' ? 'was refused by a defect of the sweep' : 'was refused or not as the rules expect';
	return `${PREFIX} ${claim.worktree}'s sweep at ${claim.startedAt}, on ${claim.head.slice(0, 8)}, ${what}, and wrote nothing (${claim.reason ?? 'no reason recorded'}). An agent named by the sponsor resolves it, then removes ${file}.\n`;
}

const PREFIX = 'monthly:due —';

function notRun(d: DueDeps, due: string, why: string): number {
	d.out(`${PREFIX} the Sonar sweep has been due since ${due}; not run here: ${why}\n`);
	return 0;
}

/**
 * What a gate whose sweep wrote prints: the files it wrote, what it found, and the report's notes on the running
 * exceptions, each under "nothing here fails on them" (Design F §5.3, F:L390-391; §9, F:L958-959).
 */
function banner(d: DueDeps, record: string, newFindings: number, notes: readonly string[]): void {
	const lines = [
		`${PREFIX} the monthly Sonar sweep ran (the sponsor's ruling of 2026-11-18). It wrote:`,
		`    ${record}/`,
		`    ${BASELINE_FILE}`,
		`    ${OPERATIONS_PAGE} (one line)`,
		'  Commit these files in their own commit: `bun run mutants` refuses a changed tree until then.',
		newFindings === 0 ? '  It found nothing new.' : `  It found ${newFindings} new finding(s), listed in its record; nothing here fails on them.`,
		...(notes.length === 0 ? [] : ['  It leaves notes on the running exceptions, listed in its report; nothing here fails on them:', ...notes.map((n) => `    ${n}`)]),
		'  An agent named by the sponsor manages what the sweep found.'
	];
	d.out(`${lines.join('\n')}\n`);
}

/** Paths that changed in the tree while a sweep that recorded nothing ran: its own, or the session's (F-25), by the step's one count (Design F §5.1). */
function leftovers(d: DueDeps): void {
	const paths = d.uncommitted();
	if (paths.length === 0) return;
	d.out(
		`${PREFIX} ${paths.length} path(s) changed in the tree while the sweep ran: ${paths.join(', ')}. The sweep recorded nothing, so any of them it wrote is no recorded sweep: put those back before the next commit\n`
	);
}

/**
 * The records a claim's sweep would have written (F-44; Design F §5.4, F:L421-422): `sweep-<its day>-<its head, 8
 * digits>`, its day its start's, and the next day's, for a sweep that started past midnight; each by recordFolderName, the
 * one name a record folder has.
 */
function recordsOfRun(claim: Claim): string[] {
	const day = claim.startedAt.slice(0, 10);
	return [day, nextDay(day)].map((date) => `${RECORDS_DIR}/${recordFolderName(date, claim.head)}`);
}

/** Whether a claim's record stands: a written claim's, or for a running claim past its hours, the one its sweep would have written (F-44). */
function presentFor(d: DueDeps, claim: Claim): boolean {
	if (claim.status === 'written') return d.recordPresent(claim);
	if (claim.status !== 'running' || d.now - Date.parse(claim.startedAt) < STALE_CLAIM_MS) return false;
	return recordsOfRun(claim).some((record) => d.recordPresent({ ...claim, record }));
}

/** Takes this due date's claim: its number; or why a claim already on it holds it. Every claim of the due date is read (F-43). */
function claimed(d: DueDeps, due: string, mine: Claim): { readonly generation: number } | { readonly why: string } {
	const all = d.claims.list(due);
	const filesAt = (paths: readonly string[]): Readonly<Record<string, string>> => d.filesAt(mine.head, paths);
	for (const { claim, generation } of all) {
		const why = claimHolds(claim, d.now, presentFor(d, claim), mine.head, filesAt);
		if (why !== undefined) return { why: `${why} (its claim: ${d.claims.file(due, generation)})` };
	}
	const generation = d.claims.take(due, mine, all.at(-1)?.generation ?? 0);
	return generation === undefined ? { why: "another worktree took this due date's claim at the same moment" } : { generation };
}

/**
 * What a refused sweep's claim holds, from its report (F-43; Design F §5.4), read in this order (the build plan's Step
 * 15): the worktree's refusal during the scan; a defect of the sweep, which names no file; a run not as the rules
 * expect that names files, 'timeout' where each only timed out, or its files; any other refusal after the scan that
 * names files, its files (F:L419-421); and none otherwise, so that a refusal holds its own commit.
 */
export function causeOf(report: SweepReport, filesAt: (paths: readonly string[]) => Readonly<Record<string, string>>): ClaimCause | undefined {
	if (report.worktree === true) return 'worktree';
	if (report.defect === true) return 'defect';
	if (report.files === undefined || report.files.length === 0) return undefined;
	if (report.outcome === 'unexpected') return report.timedOut === true ? 'timeout' : { files: filesAt(report.files) };
	return report.afterScan === true ? { files: filesAt(report.files) } : undefined;
}

/** What a refused sweep's claim holds, in the words its gate prints (F-43). */
function holdWords(cause: ClaimCause | undefined, head: string, file: string): string {
	const resolve = `an agent named by the sponsor resolves it, then removes ${file}`;
	if (cause === 'worktree') return 'The worktree caused it during the scan, so its claim holds nothing: the next gate on a clean tree sweeps again';
	if (cause === 'timeout') return `Its files only timed out, on the machine, so its claim holds every gate for a day; ${resolve}`;
	if (cause === 'defect') return `It was a defect of the sweep, which names no file, so its claim holds every gate for a day; ${resolve}`;
	const names = cause === undefined ? [] : Object.keys(cause.files);
	const were = names.length === 1 ? 'it was' : 'they were';
	const files = names.length === 0 ? '' : `, and every commit whose tree holds ${names.join(', ')} as ${were}`;
	return `Its claim holds this commit, ${head.slice(0, 8)}${files}: no later gate on one runs it again; ${resolve}`;
}

function sweepNow(d: DueDeps, due: string, mine: Claim, generation: number): void {
	const reportFile = d.claims.report(due, generation);
	try {
		d.discardReport(reportFile);
	} catch (e) {
		d.claims.update(due, generation, { ...mine, status: 'failed', reason: `its report could not be cleared before the sweep (${e instanceof Error ? e.message : String(e)})` });
		throw e;
	}
	const code = d.sweep(reportFile);
	const report = d.readReport(reportFile);
	if (report?.outcome === 'written' && report.record !== undefined) {
		banner(d, report.record, report.newFindings ?? 0, report.notes ?? []);
		d.claims.update(due, generation, { ...mine, status: 'written', record: report.record });
		return;
	}
	if (report !== undefined && report.outcome !== 'crashed' && report.outcome !== 'written') {
		const reason = report.reasons.join('; ');
		const cause = causeOf(report, (paths) => d.filesAt(mine.head, paths));
		d.claims.update(due, generation, { ...mine, status: 'refused', reason, ...(cause === undefined ? {} : { cause }) });
		d.out(`${PREFIX} the Sonar sweep wrote nothing (${report.outcome}: ${reason}). ${holdWords(cause, mine.head, d.claims.file(due, generation))}\n`);
		leftovers(d);
		return;
	}
	const reason = report === undefined ? `it exited ${code} and left no report` : `it crashed: ${report.reasons.join('; ')}`;
	d.claims.update(due, generation, { ...mine, status: 'failed', reason });
	const record = recordsOfRun(mine).find((r) => d.recordInTree(r));
	if (record !== undefined) {
		d.out(`${PREFIX} the Sonar sweep did not finish (${reason}); the sweep crashed after its record was renamed into place: commit the record, ${record}/, then --fit\n`);
		return;
	}
	d.out(`${PREFIX} the Sonar sweep did not finish (${reason}); nothing was recorded, and the next gate tries again\n`);
	leftovers(d);
}

/** The reason a claim file that is not JSON is read with: a sweep that did not finish, which the managing agent removes (F-44). */
const BROKEN_CLAIM = 'its claim file is not JSON';

/** The step: whether the sweep is due and may run here, and if so, the sweep. Always 0. */
export function runDue(d: DueDeps): number {
	const b = d.readBaseline();
	if (b === undefined) {
		d.out(`${PREFIX} no engine baseline yet; the first sweep is \`bun run sonar:sweep -- --first\`\n`);
		return 0;
	}
	if (b.lastSweep === null) {
		d.out(`${PREFIX} not due here: HEAD's tree holds no record (the check names \`--fit\`)\n`);
		return 0;
	}
	const due = dueDate(b.lastSweep.date);
	if (d.today < due) {
		d.out(`${PREFIX} the Sonar sweep is next due on ${due} (last swept ${b.lastSweep.date})\n`);
		return 0;
	}
	for (const { claim, generation } of d.claims.list(due)) {
		const file = d.claims.file(due, generation);
		if (claim.reason === BROKEN_CLAIM) d.out(`${PREFIX} ${file} is not JSON: it is read as a sweep that did not finish; the managing agent removes it\n`);
		else if (claim.status === 'refused' && claim.cause !== 'worktree') d.out(refusedNotice(claim, file));
	}
	if (d.floorLane) return notRun(d, due, 'the floor lane runs the floor Node, and the runner runs only on the day-to-day one');
	const operation = d.operation();
	if (operation !== undefined) return notRun(d, due, operation);
	const dirty = d.uncommitted().length;
	if (dirty > 0) return notRun(d, due, `the tree has ${dirty} uncommitted path(s), and a sweep's record names a commit`);
	const engine = d.engineProblem();
	if (engine !== undefined) return notRun(d, due, engine);
	const mine: Claim = { worktree: d.worktree, head: d.head(), startedAt: new Date(d.now).toISOString(), status: 'running' };
	const taken = claimed(d, due, mine);
	if ('why' in taken) return notRun(d, due, taken.why);
	sweepNow(d, due, mine, taken.generation);
	return 0;
}

// ── The step on a checkout ───────────────────────────────────────────────────────────────────────────────────────

/** A failure of git or the file system under the step: printed, and the step exits 0. */
class StepEnvironmentError extends Error {}

function env<T>(what: string, f: () => T): T {
	try {
		return f();
	} catch (e) {
		throw new StepEnvironmentError(`${what}: ${e instanceof Error ? e.message : String(e)}`);
	}
}

/** The clone's shared folder for claims, under its common git folder, which every worktree of it shares. */
export function claimFolder(root: string): string {
	const common = gitOut(root, ['rev-parse', '--git-common-dir']).trim();
	return join(isAbsolute(common) ? common : join(root, common), 'jpwb-monthly');
}

function generationOf(due: string, file: string): number | undefined {
	const prefix = `sonar-sweep-${due}.`;
	if (!file.startsWith(prefix) || !file.endsWith('.json') || file.endsWith('.report.json')) return undefined;
	const n = file.slice(prefix.length, -'.json'.length);
	return /^[1-9]\d*$/.test(n) ? Number(n) : undefined;
}

/** Removes a staged claim file; one that cannot be removed is left, since no claim has its name (F-44). */
function discardStaged(tmp: string): boolean {
	try {
		rmSync(tmp, { force: true });
		return true;
	} catch {
		return false;
	}
}

/**
 * The claims, as numbered files in `folder`; a claim is made whole before it appears, by a link that fails if one has
 * its number. A claim file that cannot be read throws, as the environment's failure; one that is not JSON is read as a
 * sweep that did not finish (F-44).
 */
export function fileClaims(folder: string): ClaimStore {
	const name = (due: string, generation: number): string => join(folder, `sonar-sweep-${due}.${generation}.json`);
	const staged = (generation: number, claim: Claim): string => {
		mkdirSync(folder, { recursive: true });
		const tmp = join(folder, `.claim-${process.pid}-${Date.now()}-${generation}.tmp`);
		writeFileSync(tmp, JSON.stringify(claim));
		return tmp;
	};
	const list = (due: string): { claim: Claim; generation: number }[] => {
		const numbers = existsSync(folder) ? readdirSync(folder).flatMap((f) => generationOf(due, f) ?? []) : [];
		numbers.sort((a, b) => a - b);
		return numbers.map((generation): { claim: Claim; generation: number } => {
			const text = readFileSync(name(due, generation), 'utf8');
			try {
				return { claim: JSON.parse(text) as Claim, generation };
			} catch {
				return { claim: { worktree: '?', head: '?', startedAt: new Date(0).toISOString(), status: 'failed', reason: BROKEN_CLAIM }, generation };
			}
		});
	};
	return {
		read: (due) => list(due).at(-1),
		list,
		take(due, claim, after) {
			const generation = after + 1;
			const tmp = staged(generation, claim);
			try {
				linkSync(tmp, name(due, generation));
				return generation;
			} catch (e) {
				if ((e as NodeJS.ErrnoException).code === 'EEXIST') return undefined;
				throw e;
			} finally {
				discardStaged(tmp);
			}
		},
		update(due, generation, claim) {
			renameSync(staged(generation, claim), name(due, generation));
		},
		file: name,
		report: (due, generation) => join(folder, `sonar-sweep-${due}.${generation}.report.json`)
	};
}

/** The blob of each path at a commit, from `git ls-tree` (F-43). */
export function blobsAt(root: string, head: string, paths: readonly string[]): Record<string, string> {
	const out: Record<string, string> = {};
	if (paths.length === 0) return out;
	for (const entry of gitOut(root, ['ls-tree', '-z', head, '--', ...paths]).split('\0')) {
		const tab = entry.indexOf('\t');
		const blob = tab < 0 ? undefined : entry.slice(0, tab).split(' ')[2];
		if (blob !== undefined) out[entry.slice(tab + 1)] = blob;
	}
	return out;
}

/** Why the engine is not here, or undefined where the runner would find it: the matrix's pins and the engine's own folder (runner-core's `findEngine`, through baseline.ts's one bridge; the sweep it starts asks for the files' bytes too). */
function engineProblem(root: string): string | undefined {
	try {
		const matrix = JSON.parse(readFileSync(join(root, 'scripts/toolchain/matrix.json'), 'utf8')) as unknown;
		const machine = JSON.parse(readFileSync(join(root, 'scripts/toolchain/machine-paths.json'), 'utf8')) as unknown;
		core.findEngine(core.sonarLintPaths(machine), core.pinsFromMatrix(matrix));
		return undefined;
	} catch (e) {
		return `the engine is not here (${e instanceof Error ? e.message : String(e)})`;
	}
}

/**
 * The baseline file in Design F §4's form, as its readers read it (`parseBaselineFile`), or undefined where none is: its
 * lastSweep dates the next sweep. A read that fails is the file system's, and printed (F-25); a baseline that fails its
 * form is a defect, and throws.
 */
function readBaseline(root: string): BaselineFile | undefined {
	const path = join(root, BASELINE_FILE);
	if (!existsSync(path)) return undefined;
	const parsed = parseBaselineFile(env('reading the baseline', () => readFileSync(path, 'utf8')));
	if (parsed.baseline === undefined) throw new Error(`monthly:due: ${parsed.problems.join('; ')}`);
	return parsed.baseline;
}

/**
 * Whether a written claim's record stands: in the worktree that wrote it, or in any commit of the clone, a merge among
 * them, whatever the user's git config says (F-39): `log.follow` would leave merges out of one path's log.
 */
export function recordPresent(root: string, claim: Claim): boolean {
	if (claim.record === undefined) return false;
	if (existsSync(join(claim.worktree, claim.record, 'run.json'))) return true;
	return gitOut(root, ['-c', 'log.follow=false', 'log', '--no-show-signature', '--no-color', '--all', '--format=%H', '-1', '--', `${claim.record}/run.json`]).trim() !== '';
}

/** Whether this gate runs in the floor lane, which runs the floor Node. */
export function floorLaneOf(environment: Readonly<Record<string, string | undefined>>): boolean {
	return environment.JPWB_TOOLCHAIN_FLOOR_LANE === '1';
}

/** The sweep the step runs: a write, with its report. */
export function sweepArgs(report: string): string[] {
	return ['run', 'sonar:sweep', '--write', `--report=${report}`];
}

/** A sweep's report, or undefined where it left none, or one that is not a report. */
export function readReport(path: string): SweepReport | undefined {
	try {
		const r = JSON.parse(readFileSync(path, 'utf8')) as SweepReport;
		return typeof r.outcome === 'string' && Array.isArray(r.reasons) ? r : undefined;
	} catch {
		return undefined;
	}
}

/** What a test may stand in for in the step on a checkout (F-45): the sweep's spawn, and the environment it reads. */
export interface StepSeams {
	readonly spawn?: (args: readonly string[]) => number | null;
	readonly environment?: Readonly<Record<string, string | undefined>>;
}

/**
 * The checkout's uncommitted paths by §5.1's one count (Design F §5.1, F:L224-229; §9, F:L958): runner-core's
 * countUncommitted, which the sweep before its scan and the runner's record of its tree call too, given the production
 * git wrappers in `root`, the JPWB root's place below the top, and the work tree's text of the baseline and the page.
 */
function uncommittedIn(root: string): string[] {
	const port = gitPort(root);
	return core.countUncommitted((args) => port.status(args), core.JPWB_PREFIX, (rel) => port.readWorkTree(rel));
}

/** bun, run in the checkout with these arguments, its output the user's: its exit status. */
function bunIn(root: string): (args: readonly string[]) => number | null {
	return (args) => spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit', windowsHide: true }).status;
}

/** The step's dependencies on a checkout, each failure of git or the file system turned into one the step prints. */
export function stepOn(root: string, out: (s: string) => void, now = Date.now(), seams: StepSeams = {}): DueDeps {
	const claims = fileClaims(env('the claims folder', () => claimFolder(root)));
	const spawn = seams.spawn ?? bunIn(root);
	return {
		today: new Date(now).toISOString().slice(0, 10),
		now,
		floorLane: floorLaneOf(seams.environment ?? process.env),
		worktree: root,
		readBaseline: () => readBaseline(root),
		operation: () => env('looking for an operation in progress', () => operationRefusal(gitPort(root))),
		uncommitted: () => env('git status', () => uncommittedIn(root)),
		head: () => env('git rev-parse', () => gitOut(root, ['rev-parse', 'HEAD']).trim()),
		engineProblem: () => engineProblem(root),
		claims: {
			read: (due) => env('reading the claims', () => claims.read(due)),
			list: (due) => env('reading the claims', () => claims.list(due)),
			take: (due, claim, after) => env('taking the claim', () => claims.take(due, claim, after)),
			update: (due, generation, claim) => env('writing the claim', () => claims.update(due, generation, claim)),
			file: claims.file,
			report: claims.report
		},
		recordPresent: (c) => env('looking for the record', () => recordPresent(root, c)),
		recordInTree: (record) => existsSync(join(root, record)),
		filesAt: (head, paths) => env('git ls-tree', () => blobsAt(root, head, paths)),
		sweep: (report) => spawn(sweepArgs(report)) ?? 1,
		discardReport: (path) => env('clearing the report', () => rmSync(path, { force: true })),
		readReport,
		out
	};
}

/** The step on its dependencies: a failure of git or the file system is printed, and the step exits 0 (F-26). */
export function runStep(deps: () => DueDeps, out: (s: string) => void): number {
	try {
		return runDue(deps());
	} catch (e) {
		if (!(e instanceof StepEnvironmentError)) throw e;
		out(`${PREFIX} the step could not finish here (${e.message}); it fails no gate\n`);
		return 0;
	}
}

export function main(root = JPWB_ROOT, out: (s: string) => void = (s) => process.stdout.write(s)): number {
	return runStep(() => stepOn(root, out), out);
}

if (import.meta.main) process.exit(main());
