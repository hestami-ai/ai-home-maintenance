/**
 * `bun run sonar:sweep -- (--first | --write | --prune)` — the full Sonar sweep and the engine baseline (JAN-SONARCM
 * D-4; roadmap S4).
 *
 *   --first  sweeps the tree and writes the first baseline, only where none exists, with its record.
 *   --write  sweeps the tree, writes the falls into the baseline, and records the sweep; a rise is reported as a new
 *            finding and not written. The monthly sweep: the gate runs it when due (`scripts/monthly-due.ts`).
 *   --prune  without the engine: drops a deleted file's entries and moves a renamed file's, since the last sweep.
 *
 * A sweep runs on a clean, committed tree, after `bun run build` (a workspace package's types come from its built
 * `dist`), with S1's runner (`bun run sonar:scan`, under the matrix's Node), into a new folder under
 * `.sonar-remediation/sweeps/`, which git ignores: the server's log holds machine paths. Its record,
 * `docs/operations/sonar-cycles/sweep-<date>/`, keeps the runner's `run.json` and `results.json`, and a README; a
 * line in `docs/operations/sonarqube.md` §9 lists it.
 *
 * exit: 0 written; 1 written, with new findings, each listed in the record (nothing here fails on them); 2 refused,
 * nothing written; 3 nothing analysable; 4 written, but a file was not analysed for a reason no rule expects, or a
 * file a rule expects was analysed (for --first, nothing is written).
 */

import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
	BASELINE_FILE,
	byCodePoint,
	countsOf,
	ENGINE_FIELDS,
	firstBaseline,
	machinePathLines,
	nextBaseline,
	notAnalysedCheck,
	OPERATIONS_PAGE,
	parseBaseline,
	prunedBaseline,
	RECORDS_DIR,
	renderBaseline,
	scopeSettingsHash,
	writeProblems,
	type Baseline,
	type Engine,
	type Fall,
	type FileResult,
	type Provenance,
	type Rise
} from './baseline.js';
import { freshCensus, JPWB_ROOT, trackedFiles } from './census.js';
import { parseRegister, readInputs, type Register } from './exceptions.js';
import { gitOut } from './git.js';
import { CENSUS_FILE, censusDrift, type Census } from './scope.js';

/** The line in §9 of the operations page under which each recorded sweep's line is appended. */
export const CYCLE_MARKER = '<!-- recorded sweeps: `bun run sonar:sweep` appends one line below for each -->';
export const RUN_SCHEMA = 'jpwb-sonar-run/2';

export const EXIT = Object.freeze({ WRITTEN: 0, NEW_FINDINGS: 1, REFUSED: 2, NOTHING: 3, UNEXPECTED: 4 });

/** A refusal: nothing is written. */
export class SweepRefusal extends Error {}

/** The runner's record, as far as a sweep reads it. */
export interface RunRecord {
	readonly schema?: string;
	readonly status?: string;
	readonly startedAt?: string;
	readonly writtenAt?: string;
	readonly tree?: { readonly head?: string; readonly uncommittedPaths?: number };
	readonly node?: { readonly version?: string };
	readonly engine?: Readonly<Record<string, string | undefined>>;
	readonly ruleSet?: { readonly file?: string; readonly sha256?: string };
	readonly census?: { readonly file?: string; readonly sha256?: string };
	readonly files?: { readonly listed?: number };
}

// ── What a run is taken under ────────────────────────────────────────────────────────────────────────────────────

/** Every reason a run's record cannot stand under a baseline (V-15, J2): it must say what it ran under, on what tree. */
export function runProblems(run: RunRecord, head: string): string[] {
	const out: string[] = [];
	if (run.schema !== RUN_SCHEMA) out.push(`the run's record is ${JSON.stringify(run.schema)}, not ${RUN_SCHEMA}`);
	if (run.status !== 'complete' && run.status !== 'incomplete') out.push(`the run did not finish (its record says ${JSON.stringify(run.status)})`);
	for (const f of ENGINE_FIELDS) if (typeof run.engine?.[f] !== 'string' || run.engine[f] === '') out.push(`the run records no ${f} version`);
	if (typeof run.ruleSet?.sha256 !== 'string') out.push("the run records no rule set's hash");
	if (typeof run.census?.sha256 !== 'string') out.push("the run records no census's hash");
	if (typeof run.node?.version !== 'string') out.push('the run records no Node version');
	if (run.tree?.head !== head) out.push(`the run analysed ${run.tree?.head ?? 'no recorded commit'}, not ${head}`);
	if (run.tree?.uncommittedPaths !== 0) out.push(`the run's tree had ${run.tree?.uncommittedPaths ?? 'an unknown number of'} uncommitted paths: a record names a commit`);
	return out;
}

/** What a run was taken under, as a baseline records it. */
export function provenanceOf(run: RunRecord, record: string, date: string, census: Census): Provenance {
	const engine = Object.fromEntries(ENGINE_FIELDS.map((f) => [f, run.engine?.[f] ?? ''])) as Engine;
	return {
		record,
		commit: run.tree?.head ?? '',
		date,
		engine,
		node: run.node?.version ?? '',
		ruleSet: run.ruleSet?.sha256 ?? '',
		census: run.census?.sha256 ?? '',
		scopeSettings: scopeSettingsHash(census)
	};
}

// ── Expired exceptions (carried from S5) ─────────────────────────────────────────────────────────────────────────

export interface Expired {
	readonly id: string;
	readonly expiry: string;
	readonly sites: readonly { readonly path: string; readonly count: number }[];
	readonly pinned: boolean;
}

/**
 * The exceptions whose expiry is before the sweep's date, with their sites. The engine never reports a marked finding
 * (V-9), so an expired exception's findings come from the register: each marked site is a new finding, and a pinned
 * entry's findings are no longer held. The gate judges no date; this is the sweep's own.
 */
export function expiredExceptions(register: Register, date: string): Expired[] {
	const out: Expired[] = [];
	for (const e of register.exceptions) {
		if (e.term.expiry === undefined || e.term.expiry >= date) continue;
		const sites = e.pinned === undefined ? (e.locations ?? []).map((l) => ({ path: l.path, count: l.markers })) : [{ path: e.pinned.path, count: e.pinned.findings }];
		out.push({ id: e.id, expiry: e.term.expiry, sites, pinned: e.pinned !== undefined });
	}
	return out;
}

// ── Renames, from git's name-status ──────────────────────────────────────────────────────────────────────────────

/** Old path to new, from `git diff -M --name-status`'s rename lines (`R<score>\told\tnew`). */
export function parseRenames(nameStatus: string): Map<string, string> {
	const out = new Map<string, string>();
	for (const line of nameStatus.split('\n')) {
		const [status, from, to] = line.split('\t');
		if (status?.startsWith('R') === true && from !== undefined && to !== undefined) out.set(from, to.trimEnd());
	}
	return out;
}

// ── The record ───────────────────────────────────────────────────────────────────────────────────────────────────

function cell(s: string): string {
	return s.replaceAll('|', '&#124;').replaceAll('\n', ' ');
}

/** A sweep that writes: the first baseline, or a later write. */
export type SweepMode = 'first' | 'write';

function siteText(t: { readonly path: string; readonly count: number }): string {
	return `\`${t.path}\` ${t.count}`;
}

export interface SweepSummary {
	readonly now: Provenance;
	readonly run: RunRecord;
	readonly results: Readonly<Record<string, FileResult>>;
	readonly listed: number;
	readonly notAnalysed: Readonly<Record<string, string>>;
	readonly problems: readonly string[];
	readonly mode: SweepMode;
	readonly rises: readonly Rise[];
	readonly falls: readonly Fall[];
	readonly expired: readonly Expired[];
}

function headerLines(s: SweepSummary): string[] {
	const e = s.now.engine;
	const counted = Object.values(s.results).filter((r) => r.status === 'ok');
	const total = counted.reduce((n, r) => n + r.findings.length, 0);
	return [
		`# The Sonar sweep of ${s.now.date}`,
		'',
		"Written by `bun run sonar:sweep` (JAN-SONARCM D-4; roadmap S4). The runner's own record is `run.json`, and its",
		"results are `results.json`, each message with the checkout's path written as `<root>`.",
		'',
		'| | |',
		'| --- | --- |',
		`| Tree | \`${s.now.commit}\`, no uncommitted path |`,
		`| Engine | SonarLint ${e.extension} (language server ${e.languageServer}), SonarJS ${e.sonarjs}, JRE ${e.jre} |`,
		`| Node | ${s.now.node} |`,
		`| Rule set | \`${s.run.ruleSet?.file ?? '?'}\`, sha256 \`${s.now.ruleSet}\` |`,
		`| Scope | \`${s.run.census?.file ?? '?'}\`, sha256 \`${s.now.census}\`: ${s.listed} files, ${counted.length} analysed |`,
		`| Time | ${s.run.startedAt ?? '?'} to ${s.run.writtenAt ?? '?'} |`,
		`| Findings | ${total} in ${counted.filter((r) => r.findings.length > 0).length} files |`
	];
}

function notAnalysedLines(s: SweepSummary): string[] {
	const files = Object.keys(s.notAnalysed).sort(byCodePoint);
	const out = ['', '## Not analysed, as the rules expect', ''];
	if (files.length === 0) return [...out, 'None.'];
	out.push('| File | Why | The server |', '| --- | --- | --- |');
	for (const f of files) out.push(`| \`${f}\` | ${cell(s.notAnalysed[f] ?? '')} | ${cell(s.results[f]?.reason ?? '')} |`);
	return out;
}

function comparisonLines(s: SweepSummary): string[] {
	if (s.mode === 'first') return ['', '## The baseline', '', 'The first engine baseline, `BASE-001`, is these counts (`verif/floors/sonar-engine.baseline.json`).'];
	const out = ['', '## Against the baseline', ''];
	out.push(`New findings: ${s.rises.reduce((n, r) => n + r.found - r.held, 0)}, not written; each is to be fixed or excepted.`);
	for (const r of s.rises) out.push(`- \`${r.file}\` ${r.rule}: held ${r.held}, found ${r.found}`);
	out.push('', `Falls: ${s.falls.length}, written.`);
	for (const f of s.falls) out.push(`- \`${f.file}\` ${f.rule}: ${f.from} to ${f.to}${f.sameBytes ? ' (its bytes unchanged: another file or the build caused it)' : ''}`);
	out.push('', `Expired exceptions: ${s.expired.length}; their findings are new.`);
	for (const x of s.expired) out.push(`- ${x.id}, expired ${x.expiry}: ${x.sites.map(siteText).join(', ')}${x.pinned ? ' (pinned: no longer held)' : ''}`);
	return out;
}

function problemLines(s: SweepSummary): string[] {
	if (s.problems.length === 0) return [];
	return ['', '## Not as the rules expect (the sweep exits 4)', '', ...s.problems.map((p) => `- ${cell(p)}`)];
}

function findingLines(s: SweepSummary): string[] {
	const out = ['', '## Findings, by file', ''];
	for (const f of Object.keys(s.results).sort(byCodePoint)) {
		const r = s.results[f];
		if (r?.status !== 'ok' || r.findings.length === 0) continue;
		out.push(`### \`${f}\``, '');
		for (const x of r.findings) out.push(`- ${x.rule} ${x.line}:${x.column ?? 1} ${cell(x.message)}`);
		out.push('');
	}
	return out;
}

/** The record's README: what was swept, under what, what was not analysed, the baseline, and every finding. */
export function renderReadme(s: SweepSummary): string {
	const lines = [...headerLines(s), ...notAnalysedLines(s), ...comparisonLines(s), ...problemLines(s), ...findingLines(s)];
	return `${lines.join('\n').trimEnd()}\n`;
}

/** The one line §9 of the operations page gains for a recorded sweep. */
export function cycleLine(s: SweepSummary): string {
	const counted = Object.values(s.results).filter((r) => r.status === 'ok');
	const total = counted.reduce((n, r) => n + r.findings.length, 0);
	const withFindings = counted.filter((r) => r.findings.length > 0).length;
	const outcome = s.mode === 'first' ? 'the first engine baseline, BASE-001' : `${s.rises.length} new, ${s.falls.length} fallen, ${s.expired.length} expired`;
	const name = s.now.record.slice(RECORDS_DIR.length + 1);
	return `- ${s.now.date}: [${name}](sonar-cycles/${name}/README.md), \`${s.now.commit.slice(0, 8)}\`, SonarJS ${s.now.engine.sonarjs}: ${s.listed} files, ${counted.length} analysed, ${Object.keys(s.notAnalysed).length} not (by rule); ${total} findings in ${withFindings} files; ${outcome}.`;
}

/** The operations page with a cycle line appended under §9's marker, after the lines already there. */
export function withCycleLine(page: string, line: string): string {
	const lines = page.split('\n');
	const at = lines.indexOf(CYCLE_MARKER);
	if (at < 0) throw new SweepRefusal(`${OPERATIONS_PAGE} has no line ${CYCLE_MARKER}`);
	let end = at + 1;
	while (lines[end]?.startsWith('- ') === true) end++;
	lines.splice(end, 0, line);
	return lines.join('\n');
}

// ── The command ──────────────────────────────────────────────────────────────────────────────────────────────────

interface Context {
	readonly root: string;
	readonly out: (s: string) => void;
}

function readJson<T>(path: string): T {
	return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function today(): string {
	return new Date().toISOString().slice(0, 10);
}

/** A clean, committed tree and a fresh census, or a refusal; the commit. */
function treeReady(root: string): { head: string; census: Census } {
	const dirty = gitOut(root, ['status', '--porcelain', '--', '.']).split('\n').filter((l) => l.trim() !== '');
	if (dirty.length > 0) throw new SweepRefusal(`the tree has ${dirty.length} uncommitted path(s), starting ${dirty[0]?.trim()}: a sweep's record names a commit, so commit or stash first`);
	const census = readJson<Census>(join(root, CENSUS_FILE));
	const drift = censusDrift(census, freshCensus(root));
	if (drift.length > 0) throw new SweepRefusal(`the scope census is stale (${drift[0]}): run \`bun run sonar:census\` and commit it`);
	return { head: gitOut(root, ['rev-parse', 'HEAD']).trim(), census };
}

function readBaseline(root: string): Baseline | undefined {
	const path = join(root, BASELINE_FILE);
	if (!existsSync(path)) return undefined;
	const parsed = parseBaseline(readFileSync(path, 'utf8'));
	if (parsed.baseline === undefined) throw new SweepRefusal(parsed.problems.join('; '));
	return parsed.baseline;
}

/** `bun run build`, then the runner over the whole census, into a new ignored folder; the folder, or a refusal. */
function runEngine(c: Context): { dir: string; code: number } {
	const build = spawnSync(process.execPath, ['run', 'build'], { cwd: c.root, stdio: 'inherit', windowsHide: true });
	if (build.status !== 0) throw new SweepRefusal('`bun run build` failed: a sweep reads the built packages');
	const dir = join(c.root, '.sonar-remediation', 'sweeps', new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-'));
	const scan = spawnSync(process.execPath, ['run', 'sonar:scan', '--out', dir, '--all'], { cwd: c.root, stdio: 'inherit', windowsHide: true });
	const code = scan.status ?? 1;
	if (code === 3) return { dir, code };
	if (code !== 0 && code !== 4) throw new SweepRefusal(`the runner exited ${code}: see ${join(dir, 'run.json')}`);
	return { dir, code };
}

function writeRecord(root: string, record: string, runDir: string, readme: string): void {
	for (const name of ['run.json', 'results.json']) {
		const lines = machinePathLines(readFileSync(join(runDir, name), 'utf8'));
		if (lines.length > 0) throw new SweepRefusal(`${name} would carry a machine path into the record (its line ${lines[0]})`);
	}
	mkdirSync(join(root, record), { recursive: true });
	copyFileSync(join(runDir, 'run.json'), join(root, record, 'run.json'));
	copyFileSync(join(runDir, 'results.json'), join(root, record, 'results.json'));
	writeFileSync(join(root, record, 'README.md'), readme);
}

function previousSha256(root: string, b: Baseline): Map<string, string> {
	const path = join(root, b.lastSweep.record, 'results.json');
	if (!existsSync(path)) return new Map();
	const results = readJson<Record<string, FileResult>>(path);
	return new Map(Object.entries(results).flatMap(([f, r]) => (r.sha256 === undefined ? [] : [[f, r.sha256] as [string, string]])));
}

function register(root: string): Register {
	const inputs = readInputs(root);
	const parsed = parseRegister(inputs.registerText, inputs.ruleKeys);
	if (parsed.register === undefined) throw new SweepRefusal(`the exceptions register fails its form: ${parsed.problems.join('; ')}`);
	return parsed.register;
}

/** Why this mode cannot write here: --first only where no baseline is, and --write only where one is. */
export function modeProblem(mode: SweepMode, exists: boolean): string | undefined {
	if (mode === 'first' && exists) return `${BASELINE_FILE} exists: --first writes a baseline only where none exists, and a later sweep is --write`;
	if (mode === 'write' && !exists) return `${BASELINE_FILE} does not exist: the first sweep is --first`;
	return undefined;
}

function sweep(c: Context, mode: SweepMode): number {
	const { head, census } = treeReady(c.root);
	const existing = readBaseline(c.root);
	const wrongMode = modeProblem(mode, existing !== undefined);
	if (wrongMode !== undefined) throw new SweepRefusal(wrongMode);
	const date = today();
	const record = `${RECORDS_DIR}/sweep-${date}`;
	if (existsSync(join(c.root, record))) throw new SweepRefusal(`${record} exists: one sweep is recorded a day`);
	const { dir, code } = runEngine(c);
	if (code === 3) return EXIT.NOTHING;
	const run = readJson<RunRecord>(join(dir, 'run.json'));
	const results = readJson<Record<string, FileResult>>(join(dir, 'results.json'));
	const problemsOfRun = runProblems(run, head);
	if (problemsOfRun.length > 0) throw new SweepRefusal(problemsOfRun.join('; '));
	const now = provenanceOf(run, record, date, census);
	const check = notAnalysedCheck(
		census.files.map((file) => ({ file, bytes: statSync(join(c.root, file)).size })),
		results
	);
	const base = { now, run, results, listed: census.files.length, notAnalysed: check.notAnalysed, problems: check.problems };
	if (mode === 'first') return writeFirst(c, { ...base, mode, rises: [], falls: [], expired: [] }, dir);
	return writeNext(c, existing as Baseline, base, dir);
}

function writeFirst(c: Context, s: SweepSummary, dir: string): number {
	if (s.problems.length > 0) {
		for (const p of s.problems) c.out(`not as the rules expect: ${p}\n`);
		c.out('sonar:sweep --first: nothing written; the first baseline holds only a sweep the rules account for\n');
		return EXIT.UNEXPECTED;
	}
	writeRecord(c.root, s.now.record, dir, renderReadme(s));
	writeFileSync(join(c.root, BASELINE_FILE), renderBaseline(firstBaseline(s.now, s.notAnalysed, countsOf(s.results))));
	const page = join(c.root, OPERATIONS_PAGE);
	writeFileSync(page, withCycleLine(readFileSync(page, 'utf8'), cycleLine(s)));
	c.out(`sonar:sweep --first: wrote ${s.now.record}/, ${BASELINE_FILE} and a line in ${OPERATIONS_PAGE}\n`);
	return EXIT.WRITTEN;
}

function writeNext(c: Context, b: Baseline, base: Omit<SweepSummary, 'mode' | 'rises' | 'falls' | 'expired'>, dir: string): number {
	const refused = writeProblems(b, base.now);
	if (refused.length > 0) throw new SweepRefusal(refused.join('; '));
	if (b.lastSweep.node !== base.now.node) c.out(`note: the baseline was last swept on Node ${b.lastSweep.node}, this sweep on ${base.now.node}: reported, not refused\n`);
	const renames = new Map<string, string>(parseRenames(gitOut(c.root, ['diff', '-M', '--name-status', '--relative', b.lastSweep.commit, base.now.commit])));
	const next = nextBaseline(b, base.now, { results: base.results, notAnalysed: base.notAnalysed, renames, previousSha256: previousSha256(c.root, b) });
	const expired = expiredExceptions(register(c.root), base.now.date);
	const s: SweepSummary = { ...base, mode: 'write', rises: next.rises, falls: next.falls, expired };
	writeRecord(c.root, s.now.record, dir, renderReadme(s));
	writeFileSync(join(c.root, BASELINE_FILE), renderBaseline(next.baseline));
	const page = join(c.root, OPERATIONS_PAGE);
	writeFileSync(page, withCycleLine(readFileSync(page, 'utf8'), cycleLine(s)));
	c.out(`sonar:sweep --write: wrote ${s.now.record}/, ${BASELINE_FILE} and a line in ${OPERATIONS_PAGE}\n`);
	for (const r of s.rises) c.out(`new: ${r.file} ${r.rule}, held ${r.held}, found ${r.found}\n`);
	for (const x of s.expired) c.out(`expired: ${x.id} (${x.expiry}): its findings are new\n`);
	if (s.problems.length > 0) {
		for (const p of s.problems) c.out(`not as the rules expect: ${p}\n`);
		return EXIT.UNEXPECTED;
	}
	return s.rises.length > 0 || s.expired.length > 0 ? EXIT.NEW_FINDINGS : EXIT.WRITTEN;
}

function prune(c: Context): number {
	const b = readBaseline(c.root);
	if (b === undefined) throw new SweepRefusal(`${BASELINE_FILE} does not exist: there is nothing to prune`);
	const renames = parseRenames(gitOut(c.root, ['diff', '-M', '--name-status', '--relative', b.lastSweep.commit]));
	const p = prunedBaseline(b, new Set(trackedFiles(c.root)), renames);
	if (p.dropped.length === 0 && p.moved.length === 0) {
		c.out('sonar:sweep --prune: every entry names a tracked file; nothing to prune\n');
		return EXIT.WRITTEN;
	}
	writeFileSync(join(c.root, BASELINE_FILE), renderBaseline(p.baseline));
	for (const [from, to] of p.moved) c.out(`moved: ${from} -> ${to}\n`);
	for (const f of p.dropped) c.out(`dropped: ${f}\n`);
	c.out(`sonar:sweep --prune: ${BASELINE_FILE} written; commit it with the change that moved the files\n`);
	return EXIT.WRITTEN;
}

export function main(argv: readonly string[], out: (s: string) => void, err: (s: string) => void, root = JPWB_ROOT): number {
	const modes = ['--first', '--write', '--prune'].filter((m) => argv.includes(m));
	const unknown = argv.filter((a) => !['--first', '--write', '--prune'].includes(a));
	if (modes.length !== 1 || unknown.length > 0) {
		err('usage: bun run sonar:sweep -- (--first | --write | --prune)\n');
		return EXIT.REFUSED;
	}
	const c: Context = { root, out };
	try {
		if (modes[0] === '--prune') return prune(c);
		return sweep(c, modes[0] === '--first' ? 'first' : 'write');
	} catch (e) {
		if (!(e instanceof SweepRefusal)) throw e;
		err(`sonar:sweep refused: ${e.message}\n`);
		return EXIT.REFUSED;
	}
}

if (import.meta.main) process.exit(main(process.argv.slice(2), (s) => process.stdout.write(s), (s) => process.stderr.write(s)));
