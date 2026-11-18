/**
 * The engine baseline and its records, pure (JAN-SONARCM D-4; roadmap S4). `bun run sonar:sweep` runs the engine and
 * writes through this module; the register (`exceptions.ts`), the monthly run (`scripts/monthly-due.ts`) and
 * `verif/sonar-records.test.ts` read through it.
 *
 * THE BASELINE (`verif/floors/sonar-engine.baseline.json`) holds a count per file and full rule key, for files with
 * findings only, so a file it does not list holds none (J1: a held finding is one the sponsor approved, BASE-001). The
 * files the last sweep did not analyse are kept apart from the counts, with their reasons: a file not analysed is never
 * clean (J4). Two blocks say what it stands on: `approved`, fixed at the first write, and `lastSweep`, which each
 * later write moves.
 *
 * WHAT A WRITE MAY DO. The first write makes a baseline where none exists. Each later write lowers counts and never
 * raises one: a rise is a new finding, reported, to be fixed or excepted (D-4). A file the sweep did not analyse keeps
 * its counts. Counts are compared only under the same engine, rule set and scope settings (J2, J3, V-15): under
 * another, a write is refused, since that is a re-baseline, which needs its own ruling (D-4). Node runs the analyzer
 * but is not the engine J3 binds: a different Node is reported, not refused.
 *
 * WHAT A SWEEP EXPECTS NOT TO ANALYSE, by rule and never by a list (each measured by S4's probes, 2026-11-18, under
 * SonarJS `EXPECTATIONS_MEASURED_UNDER`, which a test ties to the matrix's pin): a file over the server's 5 MiB, a
 * declaration file, and a file over SonarJS's 1,000,000 bytes. Any other file not analysed fails the sweep.
 */

import { createHash } from 'node:crypto';

export const BASELINE_FILE = 'verif/floors/sonar-engine.baseline.json';
export const RECORDS_DIR = 'docs/operations/sonar-cycles';
export const SWEEP_COMMAND = 'bun run sonar:sweep';
/** The operations page, whose §9 lists each recorded sweep. */
export const OPERATIONS_PAGE = 'docs/operations/sonarqube.md';
export const BASELINE_NOTE =
	'The engine baseline (JAN-SONARCM D-4; roadmap S4): a count per file and rule key that may only fall, for files with findings; the files the last sweep did not analyse, apart; and what it was taken under. Approved by the register entry BASE-001. Written only by `bun run sonar:sweep`.';
export const BASELINE_GENERATOR = 'bun run sonar:sweep (scripts/sonar/sweep.ts)';

/** The engine a count is taken under (J3). The runner records all four; Node is recorded beside them, and is not one. */
export const ENGINE_FIELDS = ['extension', 'languageServer', 'sonarjs', 'jre'] as const;
export type EngineField = (typeof ENGINE_FIELDS)[number];
export type Engine = Readonly<Record<EngineField, string>>;

/** What a sweep was taken under, and where its record is. */
export interface Provenance {
	readonly record: string;
	readonly commit: string;
	readonly date: string;
	readonly engine: Engine;
	readonly node: string;
	readonly ruleSet: string;
	readonly census: string;
	readonly scopeSettings: string;
}

export type Counts = Readonly<Record<string, Readonly<Record<string, number>>>>;

export interface Baseline {
	readonly note: string;
	readonly generator: string;
	readonly approved: Provenance;
	readonly lastSweep: Provenance;
	readonly notAnalysed: Readonly<Record<string, string>>;
	readonly files: Counts;
}

/** One file's result as the runner writes it (`results.json`, schema `jpwb-sonar-run/2`). */
export interface FileResult {
	readonly status: string;
	readonly sha256?: string;
	readonly reason?: string;
	readonly findings: readonly { readonly rule: string; readonly line: number; readonly column?: number; readonly message: string }[];
}

type Json = Record<string, unknown>;

function isObject(v: unknown): v is Json {
	return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isText(v: unknown): v is string {
	return typeof v === 'string' && v.trim() !== '';
}

const HASH = /^[0-9a-f]{64}$/;
const COMMIT = /^[0-9a-f]{40}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const RULE_KEY = /^[a-z]+:S\d+$/;

/** Code-point order, the census's and the rule set's. */
export function byCodePoint(a: string, b: string): number {
	return Number(a > b) - Number(a < b);
}

// ── The form, and what a baseline was taken under (V-15) ─────────────────────────────────────────────────────────

function provenanceProblems(block: string, p: unknown): string[] {
	if (!isObject(p)) return [`${BASELINE_FILE}: "${block}" must say what the baseline was taken under`];
	const out: string[] = [];
	const engine = isObject(p.engine) ? p.engine : {};
	for (const f of ENGINE_FIELDS) if (!isText(engine[f])) out.push(`${BASELINE_FILE}: "${block}.engine" has no ${f} version`);
	if (typeof p.ruleSet !== 'string' || !HASH.test(p.ruleSet)) out.push(`${BASELINE_FILE}: "${block}.ruleSet" is not the rule set's hash`);
	if (typeof p.census !== 'string' || !HASH.test(p.census)) out.push(`${BASELINE_FILE}: "${block}.census" is not the census's hash`);
	if (typeof p.scopeSettings !== 'string' || !HASH.test(p.scopeSettings)) out.push(`${BASELINE_FILE}: "${block}.scopeSettings" is not a hash`);
	if (!isText(p.record) || !p.record.startsWith(`${RECORDS_DIR}/`)) out.push(`${BASELINE_FILE}: "${block}.record" must name a folder under ${RECORDS_DIR}/`);
	if (typeof p.commit !== 'string' || !COMMIT.test(p.commit)) out.push(`${BASELINE_FILE}: "${block}.commit" is not a commit`);
	if (typeof p.date !== 'string' || !DATE.test(p.date)) out.push(`${BASELINE_FILE}: "${block}.date" is not a date (YYYY-MM-DD)`);
	if (!isText(p.node)) out.push(`${BASELINE_FILE}: "${block}.node" has no Node version`);
	return out;
}

function countsProblems(files: unknown): string[] {
	if (!isObject(files)) return [`${BASELINE_FILE}: "files" must map each file to its counts`];
	const out: string[] = [];
	for (const [file, rules] of Object.entries(files)) {
		if (!isObject(rules) || Object.keys(rules).length === 0) {
			out.push(`${BASELINE_FILE}: ${file}: its counts must name at least one rule (a file with none is not listed)`);
			continue;
		}
		for (const [rule, n] of Object.entries(rules)) {
			if (!RULE_KEY.test(rule)) out.push(`${BASELINE_FILE}: ${file}: "${rule}" is not a rule key`);
			if (!Number.isInteger(n) || (n as number) < 1) out.push(`${BASELINE_FILE}: ${file}: ${rule}'s count must be a whole number above 0`);
		}
	}
	return out;
}

/** Every way a baseline's text fails its form; empty when it holds. */
export function baselineProblems(raw: unknown): string[] {
	if (!isObject(raw)) return [`${BASELINE_FILE} is not a JSON object`];
	const out: string[] = [];
	if (!isText(raw.note) || !isText(raw.generator)) out.push(`${BASELINE_FILE}: "note" and "generator" must be text`);
	out.push(...provenanceProblems('approved', raw.approved), ...provenanceProblems('lastSweep', raw.lastSweep));
	if (!isObject(raw.notAnalysed) || !Object.values(raw.notAnalysed).every(isText)) {
		out.push(`${BASELINE_FILE}: "notAnalysed" must map each file the last sweep did not analyse to its reason`);
	}
	out.push(...countsProblems(raw.files));
	const known = new Set(['note', 'generator', 'approved', 'lastSweep', 'notAnalysed', 'files']);
	for (const k of Object.keys(raw)) if (!known.has(k)) out.push(`${BASELINE_FILE}: unknown field "${k}"`);
	return out;
}

/** A baseline parsed, and its form's problems; `baseline` only when the form holds. */
export function parseBaseline(text: string): { baseline?: Baseline; problems: string[] } {
	let json: unknown;
	try {
		json = JSON.parse(text);
	} catch (e) {
		return { problems: [`${BASELINE_FILE} is not JSON: ${(e as Error).message}`] };
	}
	const problems = baselineProblems(json);
	return problems.length === 0 ? { baseline: json as Baseline, problems } : { problems };
}

function sortedRecord<T>(r: Readonly<Record<string, T>>, map: (v: T) => unknown = (v) => v): Record<string, unknown> {
	return Object.fromEntries(
		Object.keys(r)
			.sort(byCodePoint)
			.map((k) => [k, map(r[k] as T)])
	);
}

function provenanceInOrder(p: Provenance): Provenance {
	const engine = Object.fromEntries(ENGINE_FIELDS.map((f) => [f, p.engine[f]])) as Engine;
	return { record: p.record, commit: p.commit, date: p.date, engine, node: p.node, ruleSet: p.ruleSet, census: p.census, scopeSettings: p.scopeSettings };
}

/** The baseline's one form: its fields in order, paths and rules in code-point order, tabs, and a final newline. */
export function renderBaseline(b: Baseline): string {
	const ordered = {
		note: b.note,
		generator: b.generator,
		approved: provenanceInOrder(b.approved),
		lastSweep: provenanceInOrder(b.lastSweep),
		notAnalysed: sortedRecord(b.notAnalysed),
		files: sortedRecord(b.files, (rules) => sortedRecord(rules))
	};
	return `${JSON.stringify(ordered, null, '\t')}\n`;
}

/**
 * The census's scope settings, apart from its file list: its properties, suffixes and tsconfigs. A file added to the
 * scope is ordinary between two sweeps; a change of these is a re-baseline.
 */
export function scopeSettingsHash(census: { readonly properties?: unknown; readonly suffixes?: unknown; readonly tsconfigs?: unknown }): string {
	const canon = JSON.stringify({ properties: census.properties ?? null, suffixes: census.suffixes ?? null, tsconfigs: census.tsconfigs ?? null });
	return createHash('sha256').update(canon).digest('hex');
}

// ── What a sweep expects not to analyse, by rule ─────────────────────────────────────────────────────────────────

/** The server drops a file over 5 MiB before it is indexed ("No file to analyze"). */
export const SERVER_DROP_BYTES = 5_242_880;
/** SonarJS takes no file over 1,000,000 bytes ("0 source files to be analyzed"); the text-and-secrets sensor still reads it. */
export const SONARJS_SIZE_LIMIT = 1_000_000;
/** The SonarJS under which S4's probes measured these rules; a test ties it to the matrix's pin, so an engine change measures them again. */
export const EXPECTATIONS_MEASURED_UNDER = '14.4.0.46458';

export type ExpectedKind = 'server drop' | 'declaration file' | 'SonarJS size limit';

/** The runner's words for each kind (`runner-core.cjs`, `analysisVerdict`), which a not-analysed file must carry. */
const EVIDENCE: Readonly<Record<ExpectedKind, string>> = {
	'server drop': 'the server took no file to analyse',
	'declaration file': 'the server indexed no file',
	'SonarJS size limit': 'the JS/TS analyzer took no source file'
};

const WHY: Readonly<Record<ExpectedKind, string>> = {
	'server drop': `over the server's 5 MiB limit (${SERVER_DROP_BYTES} bytes)`,
	'declaration file': 'a declaration file, which SonarJS leaves out by default (**/*.d.ts)',
	'SonarJS size limit': `over SonarJS's limit of ${SONARJS_SIZE_LIMIT} bytes`
};

/** Whether, and why, a sweep expects not to analyse a file of this name and size. */
export function expectedNotAnalysed(file: string, bytes: number): ExpectedKind | undefined {
	if (bytes > SERVER_DROP_BYTES) return 'server drop';
	if (file.endsWith('.d.ts')) return 'declaration file';
	if (bytes > SONARJS_SIZE_LIMIT) return 'SonarJS size limit';
	return undefined;
}

function statusText(r: FileResult | undefined): string {
	if (r === undefined) return 'no result';
	return r.reason === undefined ? r.status : `${r.status}: ${r.reason}`;
}

/**
 * The files a sweep did not analyse, each with the rule that expects it, and every way the sweep differs from the
 * rules: a file not analysed that no rule expects (a parse failure among them), and an expected file that was analysed
 * or skipped for another reason.
 */
export function notAnalysedCheck(
	listed: readonly { readonly file: string; readonly bytes: number }[],
	results: Readonly<Record<string, FileResult>>
): { notAnalysed: Record<string, string>; problems: string[] } {
	const notAnalysed: Record<string, string> = {};
	const problems: string[] = [];
	for (const { file, bytes } of listed) {
		const kind = expectedNotAnalysed(file, bytes);
		const r = results[file];
		if (kind === undefined) {
			if (r?.status !== 'ok') {
				problems.push(`${file}: not analysed (${statusText(r)}), and no rule expects it: a new kind of skip needs a register entry before a sweep may hold it`);
			}
			continue;
		}
		if (r?.status === 'not analysed' && r.reason?.startsWith(EVIDENCE[kind]) === true) notAnalysed[file] = WHY[kind];
		else if (r?.status === 'ok') problems.push(`${file}: expected not to be analysed (${WHY[kind]}), but the analyzer named it: the rule does not hold for this engine`);
		else problems.push(`${file}: expected not to be analysed (${WHY[kind]}), but for another reason (${statusText(r)})`);
	}
	return { notAnalysed, problems };
}

// ── Counts, and what a write may do ──────────────────────────────────────────────────────────────────────────────

/** The count per file and full rule key of the files a sweep analysed; a file with no finding is not listed. */
export function countsOf(results: Readonly<Record<string, FileResult>>): Counts {
	const out: Record<string, Record<string, number>> = {};
	for (const [file, r] of Object.entries(results)) {
		if (r.status !== 'ok' || r.findings.length === 0) continue;
		const rules: Record<string, number> = {};
		for (const f of r.findings) rules[f.rule] = (rules[f.rule] ?? 0) + 1;
		out[file] = rules;
	}
	return out;
}

/** The first baseline: exactly the sweep's counts, approved and last swept by the same sweep. */
export function firstBaseline(now: Provenance, notAnalysed: Readonly<Record<string, string>>, counts: Counts): Baseline {
	return { note: BASELINE_NOTE, generator: BASELINE_GENERATOR, approved: now, lastSweep: now, notAnalysed, files: counts };
}

/** Every reason a sweep may not write into this baseline: another engine, rule set or scope settings is a re-baseline. */
export function writeProblems(b: Baseline, now: Provenance): string[] {
	const out: string[] = [];
	const ruling = 'a re-baseline, which needs its own ruling (D-4) and its own package';
	for (const f of ENGINE_FIELDS) {
		if (b.lastSweep.engine[f] !== now.engine[f]) out.push(`the baseline was taken under ${f} ${b.lastSweep.engine[f]}, and this sweep ran ${now.engine[f]}: ${ruling}`);
	}
	if (b.lastSweep.ruleSet !== now.ruleSet) out.push(`the baseline was taken under another rule set: ${ruling}`);
	if (b.lastSweep.scopeSettings !== now.scopeSettings) out.push(`the baseline was taken under other scope settings (the census's properties, suffixes or tsconfigs): ${ruling}`);
	return out;
}

/** Counts moved along renames (old path to new), as git detects them between two trees. */
export function renamed(files: Counts, renames: ReadonlyMap<string, string>): Record<string, Readonly<Record<string, number>>> {
	const out: Record<string, Readonly<Record<string, number>>> = {};
	for (const [file, rules] of Object.entries(files)) out[renames.get(file) ?? file] = rules;
	return out;
}

export interface Rise {
	readonly file: string;
	readonly rule: string;
	readonly held: number;
	readonly found: number;
}

export interface Fall {
	readonly file: string;
	readonly rule: string;
	readonly from: number;
	readonly to: number;
	/** The file's analysed bytes are the last sweep's: only another file, or the build, can have caused the fall. */
	readonly sameBytes: boolean;
}

function compareFile(file: string, held: Readonly<Record<string, number>>, found: Readonly<Record<string, number>>, sameBytes: boolean) {
	const rises: Rise[] = [];
	const falls: Fall[] = [];
	const kept: Record<string, number> = {};
	for (const rule of [...new Set([...Object.keys(held), ...Object.keys(found)])].sort(byCodePoint)) {
		const h = held[rule] ?? 0;
		const f = found[rule] ?? 0;
		if (f > h) rises.push({ file, rule, held: h, found: f });
		if (f < h) falls.push({ file, rule, from: h, to: f, sameBytes });
		const n = Math.min(h, f);
		if (n > 0) kept[rule] = n;
	}
	return { rises, falls, kept };
}

/**
 * A later sweep's write: every count of a file it analysed falls to what it found, never above what was held; a rise
 * is reported as a new finding and not written. A file it did not analyse keeps its counts (J4). A file no longer in
 * the scope leaves the baseline, as a fall.
 */
export function nextBaseline(
	b: Baseline,
	now: Provenance,
	sweep: {
		readonly results: Readonly<Record<string, FileResult>>;
		readonly notAnalysed: Readonly<Record<string, string>>;
		readonly renames: ReadonlyMap<string, string>;
		readonly previousSha256: ReadonlyMap<string, string>;
	}
): { baseline: Baseline; rises: Rise[]; falls: Fall[] } {
	const held = renamed(b.files, sweep.renames);
	const found = countsOf(sweep.results);
	const files: Record<string, Readonly<Record<string, number>>> = {};
	const rises: Rise[] = [];
	const falls: Fall[] = [];
	for (const file of [...new Set([...Object.keys(held), ...Object.keys(found)])].sort(byCodePoint)) {
		const r = sweep.results[file];
		const was = held[file] ?? {};
		if (r === undefined) {
			for (const [rule, n] of Object.entries(was)) falls.push({ file, rule, from: n, to: 0, sameBytes: false });
			continue;
		}
		if (r.status !== 'ok') {
			if (Object.keys(was).length > 0) files[file] = was;
			continue;
		}
		const sameBytes = r.sha256 !== undefined && sweep.previousSha256.get(file) === r.sha256;
		const c = compareFile(file, was, found[file] ?? {}, sameBytes);
		rises.push(...c.rises);
		falls.push(...c.falls);
		if (Object.keys(c.kept).length > 0) files[file] = c.kept;
	}
	return { baseline: { ...b, lastSweep: now, notAnalysed: sweep.notAnalysed, files }, rises, falls };
}

// ── The baseline in the tree (§6's Baseline checks) ──────────────────────────────────────────────────────────────

/** The baseline with deleted files' entries dropped and renamed files' entries moved, without the engine. */
export function prunedBaseline(
	b: Baseline,
	tracked: ReadonlySet<string>,
	renames: ReadonlyMap<string, string>
): { baseline: Baseline; dropped: string[]; moved: [string, string][] } {
	const moved = [...renames].filter(([from]) => b.files[from] !== undefined || b.notAnalysed[from] !== undefined);
	const files = renamed(b.files, renames);
	const notAnalysed = Object.fromEntries(Object.entries(b.notAnalysed).map(([f, why]) => [renames.get(f) ?? f, why]));
	const dropped = [...new Set([...Object.keys(files), ...Object.keys(notAnalysed)])].filter((f) => !tracked.has(f)).sort(byCodePoint);
	for (const f of dropped) {
		delete files[f];
		delete notAnalysed[f];
	}
	return { baseline: { ...b, files, notAnalysed }, dropped, moved };
}

/** Every entry of the baseline that names a file the tree does not track. */
export function untrackedEntries(b: Baseline, tracked: ReadonlySet<string>): string[] {
	return [...new Set([...Object.keys(b.files), ...Object.keys(b.notAnalysed)])].filter((f) => !tracked.has(f)).sort(byCodePoint);
}

/**
 * Every count of a later version above its earlier version's, renames netted (§6: "Counts may only fall"). A version
 * whose `approved` block differs from the earlier one's is a re-baseline, approved by its own register entry, not a
 * rise; the first version has no earlier one.
 */
export function riseProblems(earlier: Baseline | undefined, later: Baseline, renames: ReadonlyMap<string, string>, label: string): string[] {
	if (earlier === undefined) return [];
	if (JSON.stringify(provenanceInOrder(earlier.approved)) !== JSON.stringify(provenanceInOrder(later.approved))) return [];
	const held = renamed(earlier.files, renames);
	const out: string[] = [];
	for (const [file, rules] of Object.entries(later.files)) {
		for (const [rule, n] of Object.entries(rules)) {
			const was = held[file]?.[rule] ?? 0;
			if (n > was) out.push(`${label}: ${file}: ${rule} rose from ${was} to ${n}; a count may only fall (S4; the roadmap's §6)`);
		}
	}
	return out;
}

// ── Records ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** The lines of a committed record that hold a machine path: a drive-letter path, a user folder or a `file:` URI. */
export function machinePathLines(text: string): number[] {
	return text
		.split('\n')
		.map((line, i) => ({ line, n: i + 1 }))
		.filter(({ line }) => /\b[A-Za-z]:[\\/]/.test(line) || /[\\/](Users|home)[\\/]\w/.test(line) || line.includes('file:/'))
		.map(({ n }) => n);
}

/** The day a month after `date` (YYYY-MM-DD): the same day of the next month, or that month's last day. */
export function dueDate(date: string): string {
	const [y, m, d] = date.split('-').map(Number) as [number, number, number];
	const year = m === 12 ? y + 1 : y;
	const month = m === 12 ? 1 : m + 1;
	const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
	return `${year}-${String(month).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}
