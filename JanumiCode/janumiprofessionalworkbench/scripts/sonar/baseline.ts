/**
 * The engine baseline and its records, pure (JAN-SONARCM D-4; roadmap S4; S4's Design F, SONARCM Appendix D).
 * `bun run sonar:sweep` runs the engine and writes through this module; the history reader (`baseline-history.ts`),
 * the register (`exceptions.ts`), the monthly run (`scripts/monthly-due.ts`) and the records tests read through it.
 *
 * A FINDING'S IDENTITY (Design F §2; the sponsor's rulings of 2026-11-19): its rule, the RSPEC id after the engine key's
 * colon, and its code, the text of its line with every white-space character removed; never its message, its file or
 * its line number. The splitter, white space and the identity are runner-core.cjs's, reached through the one typed
 * bridge, `core`.
 *
 * THE RECORDS (§3) are the evidence. Each sweep writes one folder, `docs/operations/sonar-cycles/sweep-<date>-<commit8>/`:
 * the runner's run.json and results.json (the run schema `/5`), the sweep's own sweep.json (`jpwb-sonar-sweep/1`: what
 * it found per identity, what it kept in a file it could not analyse, the pinned exceptions it expired) and a README.
 * Here are the record's schema and its pure judgements: PROPER (`improperReason`) and WHOLE (`wholeReason`), F-16's
 * selection of the findings a sweep counts (`counted`, `foundOf`), KEPT (`keptOf`), the expected kinds of a file not
 * analysed, and §5.5's redaction and guard over the record's total field table, with --redact's rewrite.
 *
 * THE BASELINE (`verif/floors/sonar-engine.baseline.json`, §4) is computed from the records and never edited by hand:
 * an identity is held as many times as the least that any proper record found or kept of it, less what every pinned
 * exception a record has expired names, never below 0 (§3's held count, which the history reader computes and renders).
 * Its four blocks name the approved record (BASE-001's, the one proper, whole first record), the last sweep, the files
 * that sweep did not analyse (never clean: J4) and each held identity with its count; `parseBaselineFile` reads its
 * form. Counts are compared only under the approved record's engine, rule set and scope settings (J2, J3, V-15): under
 * another, a sweep is refused, since that is a re-baseline, which needs its own ruling (D-4). Node runs the analyzer
 * but is not the engine J3 binds: a different Node is reported, not refused.
 *
 * WHAT A SWEEP EXPECTS NOT TO ANALYSE, by rule and never by a list (each measured by S4's probes, last on 2026-12-11,
 * under SonarJS `EXPECTATIONS_MEASURED_UNDER`, which a test ties to the matrix's pin): a file over the server's 5 MiB,
 * a declaration file, and a file over SonarJS's 1,000,000 bytes. Any other file not analysed fails the sweep.
 */

import { createRequire } from 'node:module';

/**
 * `runner-core.cjs`, typed by its JSDoc: the one bridge from this tooling (Bun) to the definitions it shares with the
 * runner (Node), so that both read a finding, a line, a path and git alike (S4, Design F §9's shared pieces).
 */
export const core = createRequire(import.meta.url)('./runner-core.cjs') as typeof import('./runner-core.cjs');

/** The engine baseline (runner-core's, re-exported). */
export const BASELINE_FILE = core.BASELINE_FILE;
export const RECORDS_DIR = 'docs/operations/sonar-cycles';
export const SWEEP_COMMAND = 'bun run sonar:sweep';
/** The operations page, whose §9 lists each recorded sweep (runner-core's, re-exported). */
export const OPERATIONS_PAGE = core.OPERATIONS_PAGE;
/**
 * The runner's record: `runner-core.cjs`'s RUN_SCHEMA, re-exported, one value. `/5` (Design F §3): each finding carries
 * its code, the line of the text the runner sent; a file not analysed carries its kind, the runner's fixed word for why,
 * and the server's words where it gave them (`said`), never the runner's words in a text (R6-3); run.json's tree holds
 * its uncommitted paths by §5.1's one count, and its census block the scope settings' hash. A `/4` record carried a
 * reason in the runner's words, and its tree's uncommitted paths as a number; its runner read each line the pinned
 * SonarJS logs where it fails on a file, fails a whole analysis, skips a result or drops a finding, charging a line that
 * names no file to each file of the analysis it comes in, and the record lists its census's files (S4, F-19, F-46, F-47,
 * F-48); `--resume` reuses only a judged result (F-4). A `/3` record read neither the dropped finding nor the skipped
 * result, and charged a batch's failure to one file; a `/2` record read no failure line; a `/1` record took "Analysis
 * detected 0 issues" for analysed.
 */
export const RUN_SCHEMA = core.RUN_SCHEMA;

/** The engine a count is taken under (J3). The runner records all four; Node is recorded beside them, and is not one. */
export const ENGINE_FIELDS = ['extension', 'languageServer', 'sonarjs', 'jre'] as const;
export type EngineField = (typeof ENGINE_FIELDS)[number];
export type Engine = Readonly<Record<EngineField, string>>;

/** Why the runner did not analyse a file: runner-core's kinds (Design F §5.5). */
export type NotAnalysedKind = import('./runner-core.cjs').NotAnalysedKind;

/** One file's result as the runner writes it (`results.json`, schema `jpwb-sonar-run/5`). */
export interface FileResult {
	readonly status: string;
	readonly sha256?: string;
	/** A file not analysed: the runner's word for why, and the server's own words where it gave them. */
	readonly kind?: NotAnalysedKind;
	readonly said?: string;
	readonly judged?: boolean;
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

/** Code-point order, the census's and the rule set's. */
export function byCodePoint(a: string, b: string): number {
	return Number(a > b) - Number(a < b);
}

/**
 * The census's scope settings, apart from its file list: its properties, suffixes and tsconfigs. A file added to the
 * scope is ordinary between two sweeps; a change of these is a re-baseline. runner-core's, re-exported, so that the
 * runner's record and the sweep's provenance hash one census alike.
 */
export const scopeSettingsHash = core.scopeSettingsHash;

// ── What a sweep expects not to analyse, by rule ─────────────────────────────────────────────────────────────────

/** The server drops a file over 5 MiB before it is indexed ("No file to analyze"). */
export const SERVER_DROP_BYTES = 5_242_880;
/** SonarJS takes no file over 1,000,000 bytes ("0 source files to be analyzed"); the text-and-secrets sensor still reads it. */
export const SONARJS_SIZE_LIMIT = 1_000_000;
/** The SonarJS under which S4's probes last measured these rules (14.4.0.46458, SonarLint 6.3.0, on 2026-11-18; 14.5.0.46527, SonarLint 6.4.0, on 2026-12-04, after S1b moved the engine; 14.6.0.46571, SonarLint 6.5.0, on 2026-12-11, after S1c moved the engine); a test ties it to the matrix's pin, so an engine change measures them again. */
export const EXPECTATIONS_MEASURED_UNDER = '14.6.0.46571';

export type ExpectedKind = 'server drop' | 'declaration file' | 'SonarJS size limit';

/**
 * The runner's kind (`runner-core.cjs`, `analysisVerdict`) a file each rule expects not to analyse must carry. It is
 * judged by its kind, never by a text's first words, which the sweep's redaction may cut (Design F §5.5, R6-3).
 */
export const EXPECTED_KIND: Readonly<Record<ExpectedKind, 'noFile' | 'notIndexed' | 'bridgeTookNone'>> = {
	'server drop': 'noFile',
	'declaration file': 'notIndexed',
	'SonarJS size limit': 'bridgeTookNone'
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
	return r.kind === undefined ? r.status : `${r.status}: ${core.notAnalysedText(r)}`;
}

/**
 * The files a sweep did not analyse, each with the rule that expects it, and every way the sweep differs from the
 * rules: a file not analysed that no rule expects (a parse failure among them), and an expected file that was analysed
 * or skipped for another reason.
 */
export function notAnalysedCheck(
	listed: readonly { readonly file: string; readonly bytes: number }[],
	results: Readonly<Record<string, FileResult>>
): { notAnalysed: Record<string, string>; problems: string[]; unexpected: { file: string; timedOut: boolean }[] } {
	const notAnalysed: Record<string, string> = {};
	const problems: string[] = [];
	const unexpected: { file: string; timedOut: boolean }[] = [];
	const differs = (file: string, r: FileResult | undefined, problem: string): void => {
		problems.push(problem);
		unexpected.push({ file, timedOut: r?.status === 'timeout' });
	};
	for (const { file, bytes } of listed) {
		const kind = expectedNotAnalysed(file, bytes);
		const r = results[file];
		if (kind === undefined) {
			if (r?.status !== 'ok') {
				differs(
					file,
					r,
					`${file}: not analysed (${statusText(r)}), and no rule expects it: a new kind of skip needs its own rule beside the three in expectedNotAnalysed (scripts/sonar/baseline.ts), with its ruling, or a fix to the file, before a sweep may hold it`
				);
			}
			continue;
		}
		if (r?.status === 'not analysed' && r.kind === EXPECTED_KIND[kind]) notAnalysed[file] = WHY[kind];
		else if (r?.status === 'ok') differs(file, r, `${file}: expected not to be analysed (${WHY[kind]}), but the analyzer named it: the rule does not hold for this engine`);
		else differs(file, r, `${file}: expected not to be analysed (${WHY[kind]}), but for another reason (${statusText(r)})`);
	}
	return { notAnalysed, problems, unexpected };
}

// ── The sensors that read a file the JS/TS analyzer did not (F-16, F-28) ─────────────────────────────────────────

/** A JavaScript or TypeScript rule: one the JS/TS analyzer reports, which a file it did not analyse cannot show. */
export const JS_TS_RULE = /^(javascript|typescript):/;

/**
 * Whether another sensor read a file the JS/TS analyzer did not analyse: only a file over SonarJS's 1,000,000 bytes,
 * which the text-and-secrets sensor still reads. A file the server dropped, or did not index, is read by none (F-28).
 */
export function readByAnotherSensor(r: FileResult): boolean {
	return r.status !== 'ok' && r.kind === EXPECTED_KIND['SonarJS size limit'];
}

// ── The record's machine-path guard, and the redaction (Design F §5.5) ──────────────────────────────────────────

/** The sweep's own record, `sweep.json` (Design F §3). */
export const SWEEP_SCHEMA = 'jpwb-sonar-sweep/1';
/** A record folder's four files (Design F §3). */
export const RECORD_NAMES = ['run.json', 'results.json', 'sweep.json', 'README.md'] as const;

/**
 * How the guard judges a string field (Design F §5.5): a repository `path` by the PATH test; a `server` text, the
 * engine's own words, by the text test, with the account's names at the sweep; any other `text` by the text test,
 * patterns only; `none` not at all (a finding's `code` and the rule set's `sent`, which are repository content).
 */
export type FieldKind = 'path' | 'server' | 'text' | 'none';

/** run.json's string fields under `/5`, every one `Run.write()` gives (batch-runner.cjs). */
const RUN_FIELDS: Readonly<Record<string, FieldKind>> = {
	schema: 'text',
	status: 'text',
	refusal: 'text',
	startedAt: 'text',
	writtenAt: 'text',
	'tree.head': 'text',
	'tree.uncommitted[]': 'path',
	'node.version': 'text',
	'engine.extension': 'text',
	'engine.languageServer': 'text',
	'engine.sonarjs': 'text',
	'engine.jre': 'text',
	'engine.sonarjsLogged': 'text',
	'ruleSet.file': 'path',
	'ruleSet.sha256': 'text',
	'ruleSet.repositories[]': 'text',
	'ruleSet.sent': 'none',
	'ruleSet.echo.includedRules[]': 'text',
	'ruleSet.echo.excludedRules[]': 'text',
	'ruleSet.echo.ruleParameters': 'server',
	'census.file': 'path',
	'census.sha256': 'text',
	'census.files[]': 'path',
	'census.analyzerProperties{}': 'path',
	'census.testFilePattern': 'path',
	'census.scopeSettingsHash': 'text',
	'census.echo.analyzerProperties': 'path',
	'census.echo.testFilePattern': 'path',
	'census.tsconfigs[]': 'path',
	'census.serverTsconfigs[]': 'path',
	'files.notAnalysed[].file': 'path',
	'files.notAnalysed[].status': 'text',
	'files.notAnalysed[].kind': 'text',
	'files.notAnalysed[].said': 'server'
};

/** results.json's string fields under `/5`: the file map's keys, and each file's result. */
const RESULTS_FIELDS: Readonly<Record<string, FieldKind>> = {
	'{key}': 'path',
	'{}.status': 'text',
	'{}.sha256': 'text',
	'{}.kind': 'text',
	'{}.said': 'server',
	'{}.findings[].rule': 'text',
	'{}.findings[].message': 'server',
	'{}.findings[].code': 'none'
};

/** sweep.json's string fields under `/1` (Design F §3). */
const SWEEP_FIELDS: Readonly<Record<string, FieldKind>> = {
	schema: 'text',
	kind: 'text',
	date: 'text',
	startedAt: 'text',
	commit: 'text',
	'provenance.engine.extension': 'text',
	'provenance.engine.languageServer': 'text',
	'provenance.engine.sonarjs': 'text',
	'provenance.engine.jre': 'text',
	'provenance.node': 'text',
	'provenance.ruleSet': 'text',
	'provenance.census': 'text',
	'provenance.scopeSettings': 'text',
	previous: 'path',
	'notAnalysed[].path': 'path',
	'notAnalysed[].kind': 'text',
	'found[].rule': 'text',
	'found[].code': 'none',
	'found[].at[].path': 'path',
	'found[].at[].key': 'text',
	'kept[].path': 'path',
	'kept[].key': 'text',
	'kept[].code': 'none',
	'expired[].entry': 'text',
	'expired[].ruling': 'text',
	'expired[].path': 'path',
	'expired[].key': 'text',
	'expired[].code': 'none',
	'expired[].expiry': 'text',
	'expiredMarked[].entry': 'text',
	'expiredMarked[].path': 'path'
};

/**
 * THE FIELD TABLE, TOTAL (Design F §5.5, R7-1): every string field the run schema `/5` and the sweep schema `/1` write,
 * keyed by (file, schema), then by JSON path: the fields joined by `.`, `[]` for an array's element, `{}` for a map's
 * value, and `{key}` for a map's key. The sweep's own pre-write check refuses a string field it does not name. run.json's
 * other maps (the rule set's counts and the server's active rules, `findings.byRule`) hold numbers, and their keys are
 * not judged.
 */
export const RECORD_FIELDS: ReadonlyMap<string, ReadonlyMap<string, FieldKind>> = new Map([
	[`run.json\t${RUN_SCHEMA}`, new Map(Object.entries(RUN_FIELDS))],
	[`results.json\t${RUN_SCHEMA}`, new Map(Object.entries(RESULTS_FIELDS))],
	[`sweep.json\t${SWEEP_SCHEMA}`, new Map(Object.entries(SWEEP_FIELDS))]
]);

/** One (file, schema)'s fields, and the patterns at which it holds a map (each pattern a `{` follows). */
interface FieldTable {
	readonly rows: ReadonlyMap<string, FieldKind>;
	readonly maps: ReadonlySet<string>;
}

function mapsOf(rows: ReadonlyMap<string, FieldKind>): Set<string> {
	const maps = new Set<string>();
	for (const pattern of rows.keys()) {
		for (let at = pattern.indexOf('{'); at >= 0; at = pattern.indexOf('{', at + 1)) maps.add(pattern.slice(0, at));
	}
	return maps;
}

const FIELD_TABLES: ReadonlyMap<string, FieldTable> = new Map([...RECORD_FIELDS].map(([key, rows]) => [key, { rows, maps: mapsOf(rows) }]));
const NO_FIELDS: FieldTable = { rows: new Map(), maps: new Set() };

function tableOf(file: string, schema: string | undefined): FieldTable {
	return FIELD_TABLES.get(`${file}\t${schema}`) ?? NO_FIELDS;
}

/** A record's field name as the table writes it: one that holds none of a path's syntax. */
const FIELD_NAME = /^[A-Za-z_$][\w$]*$/;

/** The pattern one step below `pattern`: an element, a map's value, or a named field; undefined off the table's paths. */
function stepPattern(table: FieldTable, pattern: string | undefined, step: string | number): string | undefined {
	if (pattern === undefined) return undefined;
	if (typeof step === 'number') return `${pattern}[]`;
	if (table.maps.has(pattern)) return `${pattern}{}`;
	if (!FIELD_NAME.test(step)) return undefined;
	return pattern === '' ? step : `${pattern}.${step}`;
}

/**
 * How the field table types the string at `path` (its keys and indices from the top) of a record file under a schema:
 * its kind, `none` for every string below a field the table does not judge, or undefined for a field it does not name.
 */
export function fieldKind(file: string, schema: string | undefined, path: readonly (string | number)[]): FieldKind | undefined {
	const table = tableOf(file, schema);
	let pattern: string | undefined = '';
	for (const step of path) {
		if (table.rows.get(pattern) === 'none') return 'none';
		pattern = stepPattern(table, pattern, step);
		if (pattern === undefined) return undefined;
	}
	return table.rows.get(pattern);
}

/** A record's JSON file as the sweep writes it: one space of indent, and a final newline. */
export function recordJson(value: unknown): string {
	return `${JSON.stringify(value, null, 1)}\n`;
}

/** The sweeping machine's facts for the redaction: the checkout's JPWB root, its home folder, and the account's names. */
export interface RedactionContext {
	readonly root?: string;
	readonly home?: string;
	readonly names?: readonly string[];
}

/** Where a machine path or one of the account's names begins in `t`, in order. */
function startsIn(t: string, names: readonly string[]): number[] {
	return [...core.machineStarts(t), ...core.accountStarts(t, names)].sort((a, b) => a - b);
}

/** Where the line that `at` is on begins: after the last CR or LF before it, or at the text's start. */
function lineStart(text: string, at: number): number {
	for (let i = at; i > 0; i--) {
		const c = text.charAt(i - 1);
		if (c === '\r' || c === '\n') return i;
	}
	return 0;
}

/**
 * Where a line is cut whose text before its first start is `before`: at that start, or earlier, while the line before
 * the cut, followed by the token, holds a start before the cut. A name that ends where a cut begins was hidden by the
 * letter after it (`josé` before a drive letter), and once the token follows it, the guard, which reads what the
 * redaction wrote, finds it. Each move is to an earlier place, so this ends whatever the starts are.
 */
function cutWithin(before: string, names: readonly string[]): number {
	let cut = before.length;
	let first = startsIn(`${before}${core.MACHINE_PATH_TOKEN}`, names)[0];
	while (first !== undefined && first < cut) {
		cut = first;
		first = startsIn(`${before.slice(0, cut)}${core.MACHINE_PATH_TOKEN}`, names)[0];
	}
	return cut;
}

/** `t` with each line cut from the first of `starts` on it (or earlier, `cutWithin`) to its end, written `<machine path>`. */
function cutToLineEnds(t: string, starts: readonly number[], names: readonly string[]): string {
	let out = '';
	let last = 0;
	for (const start of starts) {
		if (start < last) continue;
		const from = lineStart(t, start);
		out += `${t.slice(last, from + cutWithin(t.slice(from, start), names))}${core.MACHINE_PATH_TOKEN}`;
		last = core.lineEnd(t, start);
	}
	return `${out}${t.slice(last)}`;
}

/**
 * A server text as the sweep writes it into the record (Design F §5.5): first the literals, the checkout's root written
 * `<root>` and the home folder `<home>`, each in every spelling and only where its folder ends; then each machine path,
 * where one of runner-core's forms begins, and each of the account's names, from its first character to the end of its
 * line (the next CR or LF), written `<machine path>`, the cut moved earlier where what it wrote would hold a name
 * (`cutWithin`). So the guard cannot refuse what the redaction wrote, and an engine path in a message never refuses a
 * sweep.
 */
export function redact(text: string, ctx: RedactionContext): string {
	const lits = [...core.literalSpellings(ctx.home, core.HOME_TOKEN), ...core.literalSpellings(ctx.root, core.ROOT_TOKEN)];
	const names = ctx.names ?? [];
	const t = core.replaceLiterals(text, lits);
	return cutToLineEnds(t, startsIn(t, names), names);
}

/** The guard's words for a string field the table does not name, at the sweep (Design F §5.5). */
const UNTYPED = 'a field the guard does not type: a defect of the sweep';

/** The record files the field table types. */
const TABLE_FILES: ReadonlySet<string> = new Set(['run.json', 'results.json', 'sweep.json']);

function parsedJson(text: string): { readonly value: unknown } | undefined {
	try {
		return { value: JSON.parse(text) as unknown };
	} catch {
		return undefined;
	}
}

function schemaField(value: unknown): string | undefined {
	return isObject(value) && typeof value.schema === 'string' ? value.schema : undefined;
}

/** The run schema results.json is typed under: its folder's run.json's, or this runner's where that gives none. */
function runSchemaOf(files: readonly { readonly name: string; readonly text: string }[]): string {
	const run = files.find((f) => f.name === 'run.json');
	return (run === undefined ? undefined : schemaField(parsedJson(run.text)?.value)) ?? RUN_SCHEMA;
}

/** A key's place in a problem: a field name, a repository path quoted, or any other key by its ordinal, never its text. */
function keyPlace(key: string, ordinal: number, place: string): string {
	if (FIELD_NAME.test(key)) return place === '' ? key : `.${key}`;
	return core.isRepositoryPath(key) ? `[${JSON.stringify(key)}]` : `{key ${ordinal}}`;
}

interface Judging {
	readonly file: string;
	readonly table: FieldTable;
	readonly names: readonly string[];
	readonly sweep: boolean;
	readonly out: string[];
}

function judgeString(j: Judging, s: string, kind: FieldKind | undefined, place: string): void {
	const at = place === '' ? j.file : `${j.file}: ${place}`;
	if (kind === 'none') return;
	if (kind === 'path') {
		if (!core.isRepositoryPath(s)) j.out.push(`${at}: not a repository path`);
		return;
	}
	if (kind === undefined && j.sweep) {
		j.out.push(`${at}: ${UNTYPED}`);
		return;
	}
	if (core.machineStarts(s).length > 0) j.out.push(`${at}: a machine path`);
	else if (kind === 'server' && core.accountStarts(s, j.names).length > 0) j.out.push(`${at}: the account's name`);
}

function judgeJson(j: Judging, value: unknown, pattern: string | undefined, place: string): void {
	const kind = pattern === undefined ? undefined : j.table.rows.get(pattern);
	if (kind === 'none') return;
	if (typeof value === 'string') {
		judgeString(j, value, kind, place);
		return;
	}
	if (Array.isArray(value)) {
		value.forEach((v: unknown, i) => judgeJson(j, v, stepPattern(j.table, pattern, i), `${place}[${i}]`));
		return;
	}
	if (!isObject(value)) return;
	const keyKind = pattern !== undefined && j.table.maps.has(pattern) ? j.table.rows.get(`${pattern}{key}`) : undefined;
	let ordinal = 0;
	for (const [key, v] of Object.entries(value)) {
		ordinal += 1;
		if (keyKind !== undefined) judgeString(j, key, keyKind, `${place}{key ${ordinal}}`);
		judgeJson(j, v, stepPattern(j.table, pattern, key), `${place}${keyPlace(key, ordinal, place)}`);
	}
}

/**
 * A repository path as the README writes it (Design F 8.3 §3, Appendix K's 11): a CommonMark code span whose fence is
 * one backtick longer than the path's longest run of backticks, so that no backtick in it ends the span; both ends
 * padded with one space where the path begins or ends with a backtick or a space, which CommonMark takes off again
 * (one from each end, where both hold one), so that the span's content is the path exactly. `codeSpans` reads it back,
 * its pair. (A path of spaces alone, which no file the census lists can be, would not read back.)
 */
export function pathSpan(path: string): string {
	const fence = '`'.repeat(Math.max(0, ...[...path.matchAll(/`+/g)].map((m) => m[0].length)) + 1);
	const pad = /^[` ]|[` ]$/.test(path) ? ' ' : '';
	return `${fence}${pad}${path}${pad}${fence}`;
}

/** A code span of a README line as CommonMark reads it: where it begins and ends in the line, its fences included, and its content as CommonMark gives it. */
interface CodeSpan {
	readonly start: number;
	readonly end: number;
	readonly content: string;
}

/** The length of the run of backticks that begins at `at` in `line`. */
function backticksAt(line: string, at: number): number {
	let end = at;
	while (line[end] === '`') end++;
	return end - at;
}

/** Where the run of exactly `n` backticks after `from` begins, the next that long (CommonMark §6.1: it closes a span its length opened), or -1 for none; inside a span a backslash is text. */
function closingRun(line: string, from: number, n: number): number {
	for (let at = line.indexOf('`', from); at !== -1; ) {
		const run = backticksAt(line, at);
		if (run === n) return at;
		at = line.indexOf('`', at + run);
	}
	return -1;
}

/** A code span's text as CommonMark gives its content (§6.1): one space taken from each end where both ends hold one, unless it is spaces alone. */
function spanContent(text: string): string {
	return text.startsWith(' ') && text.endsWith(' ') && /[^ ]/.test(text) ? text.slice(1, -1) : text;
}

/**
 * The code spans of a README line, as CommonMark reads them (Design F 8.3 §5.5: "each CommonMark code span", Appendix
 * K's 11; CommonMark 0.31.2 §6.1, §2.4): a run of backticks opens a span that the next run of the same length closes,
 * and opens none where no such run follows (its backticks are then text); outside a span a backslash makes the
 * character after it text, so an escaped backtick opens nothing (a backslash before any other character changes no
 * span). The line is read alone: CommonMark's raw HTML, autolinks and blocks are not read.
 */
function codeSpans(line: string): CodeSpan[] {
	const spans: CodeSpan[] = [];
	let at = 0;
	while (at < line.length) {
		if (line[at] === '\\') {
			at += 2;
			continue;
		}
		if (line[at] !== '`') {
			at += 1;
			continue;
		}
		const n = backticksAt(line, at);
		const close = closingRun(line, at + n, n);
		if (close === -1) {
			at += n;
			continue;
		}
		spans.push({ start: at, end: close + n, content: spanContent(line.slice(at + n, close)) });
		at = close + n;
	}
	return spans;
}

/** A line with each code span whose content, as CommonMark gives it (`codeSpans`), passes the PATH test, a repository path, replaced by `fill` of the span as the line writes it. */
function withoutPathSpans(line: string, fill: (span: string) => string): string {
	let out = '';
	let at = 0;
	for (const s of codeSpans(line)) {
		const written = line.slice(s.start, s.end);
		out += line.slice(at, s.start) + (core.isRepositoryPath(s.content) ? fill(written) : written);
		at = s.end;
	}
	return out + line.slice(at);
}

/**
 * THE GUARD, one function (Design F §5.5): every string of each file judged by its kind. A JSON file the table types (a
 * record's run.json, results.json or sweep.json that parses) by the field table, under its schema (results.json under
 * its folder's run.json's); README.md line by line (§2's splitter), each repository-path span replaced by a space, then
 * the text test, patterns only; any other file line by line, by the text test. At the sweep (`sweep`), with the
 * account's names, a string field the table does not name is "a field the guard does not type: a defect of the sweep";
 * at clause 7, without the names, it takes the text test. A problem names the file and the field, never its text.
 */
export function guardProblems(files: readonly { readonly name: string; readonly text: string }[], opts: { readonly names?: readonly string[]; readonly sweep: boolean }): string[] {
	return guardProblemsByFile(files, opts).flatMap((f) => f.problems);
}

/** THE GUARD's problems file by file (`guardProblems`, in its order: by name), each file with what the guard says of it, so that clause 7 can name each file's way out (Design F §6.7, F:L753-755). */
export function guardProblemsByFile(
	files: readonly { readonly name: string; readonly text: string }[],
	opts: { readonly names?: readonly string[]; readonly sweep: boolean }
): { readonly name: string; readonly problems: readonly string[] }[] {
	const runSchema = runSchemaOf(files);
	const byFile: { readonly name: string; readonly problems: readonly string[] }[] = [];
	for (const f of [...files].sort((a, b) => byCodePoint(a.name, b.name))) {
		const out: string[] = [];
		const json = TABLE_FILES.has(f.name) ? parsedJson(f.text) : undefined;
		if (json !== undefined) {
			const table = tableOf(f.name, f.name === 'results.json' ? runSchema : schemaField(json.value));
			judgeJson({ file: f.name, table, names: opts.names ?? [], sweep: opts.sweep, out }, json.value, '', '');
		} else {
			const readme = f.name === 'README.md';
			core.splitLines(f.text).forEach((line, i) => {
				if (core.machineStarts(readme ? withoutPathSpans(line, () => ' ') : line).length > 0) out.push(`${f.name}:${i + 1}: a machine path`);
			});
		}
		byFile.push({ name: f.name, problems: out });
	}
	return byFile;
}

interface Rewrite {
	readonly table: FieldTable;
	changed: boolean;
}

function redactedString(rw: Rewrite, s: string, kind: FieldKind | undefined): string {
	if (kind === 'none') return s;
	if (kind === 'path') {
		if (core.isRepositoryPath(s)) return s;
		rw.changed = true;
		return core.MACHINE_PATH_TOKEN;
	}
	if (core.machineStarts(s).length === 0) return s;
	rw.changed = true;
	return redact(s, {});
}

/** The token for a key the PATH test refuses: `<machine path>`, numbered where that key is already taken. */
function keyToken(taken: ReadonlySet<string>): string {
	let n = 1;
	while (taken.has(n === 1 ? core.MACHINE_PATH_TOKEN : `${core.MACHINE_PATH_TOKEN} ${n}`)) n += 1;
	return n === 1 ? core.MACHINE_PATH_TOKEN : `${core.MACHINE_PATH_TOKEN} ${n}`;
}

function redactedJson(rw: Rewrite, value: unknown, pattern: string | undefined): unknown {
	const kind = pattern === undefined ? undefined : rw.table.rows.get(pattern);
	if (kind === 'none') return value;
	if (typeof value === 'string') return redactedString(rw, value, kind);
	if (Array.isArray(value)) return value.map((v: unknown, i) => redactedJson(rw, v, stepPattern(rw.table, pattern, i)));
	if (!isObject(value)) return value;
	const pathKeys = pattern !== undefined && rw.table.maps.has(pattern) && rw.table.rows.get(`${pattern}{key}`) === 'path';
	const entries = Object.entries(value);
	const taken = new Set(entries.map(([key]) => key).filter((key) => !pathKeys || core.isRepositoryPath(key)));
	// Each key an own property of the object written, `__proto__` among them: `Object.fromEntries` defines it, where an
	// assignment would set the object's prototype and drop the key from the file (F-R1-6).
	const out: [string, unknown][] = [];
	for (const [key, v] of entries) {
		let written = key;
		if (pathKeys && !core.isRepositoryPath(key)) {
			written = keyToken(taken);
			taken.add(written);
			rw.changed = true;
		}
		out.push([written, redactedJson(rw, v, stepPattern(rw.table, pattern, key))]);
	}
	return Object.fromEntries(out);
}

/** The line end §2's splitter found at `at`: CR LF, a lone CR or LF, or none at the text's end. */
function lineEndingAt(text: string, at: number): string {
	return text.startsWith('\r\n', at) ? '\r\n' : text.charAt(at);
}

/**
 * Where clause 7's redaction cuts a README line (Design F §5.5): where a machine path begins outside the line's
 * repository-path spans, each span blanked to its own length so that the line's places stand; undefined for a line that
 * holds none. The guard names exactly the lines this cuts: it blanks each span to one space, and a start right after a
 * span reads a space before it either way, which no begin test and no escape takes for anything but a space.
 */
function readmeCut(line: string): number | undefined {
	return core.machineStarts(withoutPathSpans(line, (span) => ' '.repeat(span.length)))[0];
}

/** README.md with each line cut where a machine path begins outside its repository-path spans; each line end kept. */
function redactedReadme(text: string): string {
	let out = '';
	let at = 0;
	for (const line of core.splitLines(text)) {
		const ending = lineEndingAt(text, at + line.length);
		const first = readmeCut(line);
		out += first === undefined ? line : line.slice(0, first) + core.MACHINE_PATH_TOKEN;
		out += ending;
		at += line.length + ending.length;
	}
	return out;
}

/** UTF-8, as --redact writes a record file. */
const UTF8 = new TextEncoder();
/** The token clause 7's redaction writes, in UTF-8. */
const TOKEN_BYTES = UTF8.encode(core.MACHINE_PATH_TOKEN);
/** The two bytes §2's splitter ends a line at. */
const CR = 13;
const LF = 10;

/** How wide the line end at `at` of `bytes` is, as §2's splitter reads it: CR LF 2, a lone CR or LF 1, the bytes' end 0. */
function lineEndWidth(bytes: Uint8Array, at: number): number {
	if (at === bytes.length) return 0;
	return bytes[at] === CR && bytes[at + 1] === LF ? 2 : 1;
}

/** `bytes` split as §2's splitter splits a text (CR LF, a lone CR, or LF), each line with its line end; the last line has none. */
function byteLines(bytes: Uint8Array): { readonly line: Uint8Array; readonly end: Uint8Array }[] {
	const lines: { readonly line: Uint8Array; readonly end: Uint8Array }[] = [];
	let at = 0;
	for (;;) {
		let end = at;
		while (end < bytes.length && bytes[end] !== CR && bytes[end] !== LF) end += 1;
		const width = lineEndWidth(bytes, end);
		lines.push({ line: bytes.subarray(at, end), end: bytes.subarray(end, end + width) });
		if (width === 0) return lines;
		at = end + width;
	}
}

/** How many ASCII characters `text` holds before `at` (each code unit of a pair, read alone, is past ASCII). */
function asciiBefore(text: string, at: number): number {
	let n = 0;
	for (let i = 0; i < at; i += 1) if ((text.codePointAt(i) ?? 0x80) < 0x80) n += 1;
	return n;
}

/** Where, in a line's bytes, its ASCII byte of rank `rank` (from 0) stands. */
function asciiByteAt(line: Uint8Array, rank: number): number {
	let seen = 0;
	for (let i = 0; i < line.length; i += 1) {
		const b = line[i];
		if (b !== undefined && b < 0x80) {
			if (seen === rank) return i;
			seen += 1;
		}
	}
	return line.length;
}

/**
 * README.md as --redact rewrites it, by its bytes (Design F §5.5, F:L524-525; §6.2a, F:L676-677: its only change clause
 * 7's replacement): `text` is the file as clause 7's guard reads it (UTF-8, or, where the bytes are not UTF-8, decoded
 * lossily, an invalid sequence read as U+FFFD and every ASCII byte kept: the build plan's R8), and `bytes` is the file's
 * own. Each line the guard names is cut where `readmeCut` finds its machine path in the guard's reading of it, and
 * written `<machine path>`; every other byte is kept, line ends and bytes that are not UTF-8 among them. A cut falls on
 * an ASCII character (each of runner-core's forms begins with one), which the lossy reading keeps one for one with its
 * byte, in order, so the cut's byte is the line's ASCII byte of the same rank. For a file that is UTF-8, it gives the
 * UTF-8 of `redactRecordFile`'s README.md.
 */
export function redactedReadmeBytes(bytes: Uint8Array, text: string): Uint8Array {
	const lines = core.splitLines(text);
	const parts: Uint8Array[] = [];
	byteLines(bytes).forEach(({ line, end }, i) => {
		const read = lines[i] ?? '';
		const cut = readmeCut(read);
		if (cut === undefined) parts.push(line, end);
		else parts.push(line.subarray(0, asciiByteAt(line, asciiBefore(read, cut))), TOKEN_BYTES, end);
	});
	return Buffer.concat(parts);
}

/**
 * `--redact`'s rewrite of one record file (Design F §5.5, version 8.1), by this section's one redaction, without the
 * account's names (clause 7 judges without them): in run.json and results.json, each string the guard refuses, a server
 * or text field from where its machine path begins to the end of its line in that string, and a path field or a key of
 * results.json that the PATH test refuses, whole, the file then written as the sweep writes it; in README.md, each line
 * from where a machine path begins outside its repository-path spans. A file with nothing to redact comes back as it is.
 * Undefined for sweep.json (a path field there makes the version improper: `git rm -r` clears it), for any other file,
 * and for a JSON file that does not parse. `runSchema`: results.json's folder's run.json's schema.
 */
export function redactRecordFile(name: string, text: string, runSchema: string = RUN_SCHEMA): string | undefined {
	if (name === 'README.md') return redactedReadme(text);
	if (name !== 'run.json' && name !== 'results.json') return undefined;
	const json = parsedJson(text);
	if (json === undefined) return undefined;
	const rw: Rewrite = { table: tableOf(name, name === 'results.json' ? runSchema : schemaField(json.value)), changed: false };
	const value = redactedJson(rw, json.value, '');
	return rw.changed ? recordJson(value) : text;
}

/**
 * What --redact writes for one file of a folder clause 7's guard reads (Design F §5.5, version 8.1), from the file as the
 * guard read it: `files` are the folder's files as the guard read them (`guardProblemsByFile`'s input), so that
 * results.json is typed under its folder's run.json's schema as the guard types it; `name` is the file, and `bytes` its
 * own. A run.json or results.json by `redactRecordFile`, written as the sweep writes it, in UTF-8; README.md by its bytes
 * (`redactedReadmeBytes`). Undefined for any other file, and for a JSON file that does not parse.
 */
export function redactedRecordBytes(files: readonly { readonly name: string; readonly text: string }[], name: string, bytes: Uint8Array): Uint8Array | undefined {
	const text = files.find((f) => f.name === name)?.text ?? '';
	if (name === 'README.md') return redactedReadmeBytes(bytes, text);
	const json = redactRecordFile(name, text, runSchemaOf(files));
	return json === undefined ? undefined : UTF8.encode(json);
}

// ── The sweep's record: its schema, F-16's selection, KEPT, PROPER and WHOLE (Design F §3, §5.2) ──────────────────

/** `jpwb-sonar-sweep/<n>`, the record's schema family: a version of a number this reader does not know is red wherever it is (§3). */
export const SWEEP_SCHEMA_FAMILY = /^jpwb-sonar-sweep\/(\d+)$/;
/** A record folder's name: `sweep-<the UTC day of its startedAt>-<the first 8 hex digits of the commit it swept>` (§3). */
export const RECORD_FOLDER = /^sweep-(\d{4}-\d{2}-\d{2})-([0-9a-f]{8})$/;

/** A record folder's name, from the record's date and the commit it swept. */
export function recordFolderName(date: string, commit: string): string {
	return `sweep-${date}-${commit.slice(0, 8)}`;
}

/**
 * An instant as the records write it (Q8): `YYYY-MM-DDTHH:mm:ss`, with three digits of milliseconds or none, then `Z`
 * or an offset `±HH:mm`, each field in its range (the hour 00 to 23: ECMAScript's `T24:00`, the next day's midnight,
 * is not one) and the day a calendar day. The sweep and the runner write `toISOString()`'s form, which is one of these.
 * The pattern and the day are read before `Date.parse`, so that what is an instant never rests on a runtime's own
 * reading: `Date.parse` alone, in Bun and in Node, reads `2026-02-30T00:00:00Z` as 2 March, `T24:00:00` as the next
 * midnight, and a time with no zone in the machine's own time zone.
 */
const INSTANT = /^(\d{4})-(\d{2})-(\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;

/** A day's midnight, UTC, its year as written (`setUTCFullYear`: `Date.UTC` reads a year below 100 as 19xx); a day past its month's last rolls over. */
function midnightOf(y: number, m: number, d: number): Date {
	const time = new Date(0);
	time.setUTCFullYear(y, m - 1, d);
	return time;
}

/** An instant's time (milliseconds since the epoch), or undefined for a string that is not an instant as the records write it. */
export function instantOf(s: string): number | undefined {
	const m = INSTANT.exec(s);
	if (m === null) return undefined;
	const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
	const day = midnightOf(y, mo, d);
	if (day.getUTCFullYear() !== y || day.getUTCMonth() !== mo - 1 || day.getUTCDate() !== d) return undefined;
	return Date.parse(s);
}

/** The UTC day (`YYYY-MM-DD`) of an instant: a record's date is the UTC day of its startedAt (§3). Undefined for a string that is not one. */
export function utcDayOf(instant: string): string | undefined {
	const t = instantOf(instant);
	return t === undefined ? undefined : new Date(t).toISOString().slice(0, 10);
}

/** The day after a day (`YYYY-MM-DD`): a runner that started past midnight started on the day after its sweep's date (F-32). */
export function nextDay(date: string): string {
	const [y, m, d] = date.split('-').map(Number) as [number, number, number];
	return midnightOf(y, m, d + 1).toISOString().slice(0, 10);
}

/** A finding's identity as one string, runner-core's `identityKey(rule, code)` (Design F §2): its RSPEC id, a space, and its code, which holds no white space. */
export type IdentityKey = `${string} ${string}`;

/** An engine rule key and a line, as one identity's key: through runner-core's one identity function (§2). */
export function identityKeyOf(key: string, code: string): IdentityKey {
	const { rule, code: text } = core.identityOf(key, code);
	return core.identityKey(rule, text) as IdentityKey;
}

/** One finding as the runner records it under `/5` (results.json): its code is the line it is reported on (§2, §3). */
export interface RunFinding {
	readonly rule: string;
	readonly line: number;
	readonly column?: number;
	readonly message: string;
	readonly severity?: number;
	readonly code: string;
}

/** One file's result under `/5` (results.json): a file not analysed carries its kind, and the server's words where it gave them. */
export interface RunResult {
	readonly status: string;
	readonly sha256?: string;
	readonly kind?: NotAnalysedKind;
	readonly said?: string;
	readonly judged?: boolean;
	readonly reused?: boolean;
	readonly findings: readonly RunFinding[];
}

/** results.json under `/5`: each listed file's result, by its path from the JPWB root. */
export type RunResults = Readonly<Record<string, RunResult>>;

/** run.json under `/5`, as far as the record's tooling reads it (batch-runner.cjs's `write()`). */
export interface RunRecord {
	readonly schema?: string;
	readonly status?: string;
	readonly refusal?: string;
	readonly startedAt?: string;
	readonly writtenAt?: string;
	readonly tree?: { readonly head?: string; readonly uncommitted?: readonly string[] };
	readonly node?: { readonly version?: string };
	readonly engine?: Readonly<Record<string, string | undefined>>;
	readonly ruleSet?: { readonly file?: string; readonly sha256?: string };
	readonly census?: { readonly file?: string; readonly sha256?: string; readonly scopeSettingsHash?: string };
	readonly files?: { readonly listed?: number; readonly notAnalysed?: readonly { readonly file: string; readonly status: string; readonly kind?: string; readonly said?: string }[] };
}

/** What a record was taken under (§3): the engine's fields, Node, the rule set's and the census's sha256, and the scope settings' hash. */
export interface RecordProvenance {
	readonly engine: Engine;
	readonly node: string;
	readonly ruleSet: string;
	readonly census: string;
	readonly scopeSettings: string;
}

/** One finding of an identity a record found: where, and under which engine key. */
export interface FoundPlace {
	readonly path: string;
	readonly line: number;
	readonly key: string;
}

/** One identity a record found (§3 `found`): its RSPEC id, its code without white space, and each finding of it. */
export interface FoundEntry {
	readonly rule: string;
	readonly code: string;
	readonly at: readonly FoundPlace[];
}

/** One identity a record kept in a file it did not analyse (§3 `kept`, §5.2 KEPT). */
export interface KeptEntry {
	readonly path: string;
	readonly key: string;
	readonly code: string;
	readonly count: number;
	readonly perLine: number;
}

/** A pinned entry past its term, as a record lists it: its whole pin, and its own count of findings (§3 `expired`, §5.3). */
export interface ExpiredItem {
	readonly entry: string;
	readonly ruling: string;
	readonly path: string;
	readonly key: string;
	readonly code: string;
	readonly expiry: string;
	readonly named: number;
}

/** A marked entry past its term, by file: its sites there, each a new finding at each sweep (§3 `expiredMarked`; F-31). */
export interface ExpiredMarked {
	readonly entry: string;
	readonly path: string;
	readonly sites: number;
}

/** Why a record's file was not analysed: the runner's kind each rule expects (`EXPECTED_KIND`). */
export type RecordedKind = (typeof EXPECTED_KIND)[ExpectedKind];

/** A file a record did not analyse, and why (§3 `notAnalysed`; R3). */
export interface NotAnalysedEntry {
	readonly path: string;
	readonly kind: RecordedKind;
}

/**
 * The numbers the sweep reported, for the record's cycle line (§3 `outcome`; R4); nothing is judged on them. `findings`
 * and `files`: what it found, and the files they are in; `new`: NEW, each marked site of an expired marked entry with
 * it (F-31); `kept`: what it kept; `expired`: the pinned entries it expired; `expiredMarked`: the marked entries it
 * expired (the cycle line counts both, as the expired exceptions).
 */
export interface SweepOutcome {
	readonly listed: number;
	readonly analysed: number;
	readonly notAnalysed: number;
	readonly findings: number;
	readonly files: number;
	readonly new: number;
	readonly fallen: number;
	readonly kept: number;
	readonly expired: number;
	readonly expiredMarked: number;
}

/** A sweep's own record, `sweep.json`, schema `/1` (Design F §3): everything the check reads. */
export interface SweepRecord {
	readonly schema: typeof SWEEP_SCHEMA;
	readonly kind: 'first' | 'write';
	readonly date: string;
	readonly startedAt: string;
	readonly commit: string;
	readonly provenance: RecordProvenance;
	/** The folder of the record the sweep took as the previous one (lastSweep), or null for `first`. */
	readonly previous: string | null;
	readonly notAnalysed: readonly NotAnalysedEntry[];
	readonly found: readonly FoundEntry[];
	readonly kept: readonly KeptEntry[];
	readonly expired: readonly ExpiredItem[];
	readonly expiredMarked: readonly ExpiredMarked[];
	readonly outcome: SweepOutcome;
}

/** Where the baseline says an identity is, for people only (§4): where lastSweep found it, or a file it kept it in. */
export type BaselinePlace = { readonly path: string; readonly line: number } | { readonly path: string; readonly kept: number };

/** One identity the baseline holds (§4 `findings`): its held count, and where lastSweep found or kept it. */
export interface BaselineFinding {
	readonly rule: string;
	readonly code: string;
	readonly count: number;
	readonly at: readonly BaselinePlace[];
}

/** The engine baseline file (Design F §4): exactly these four blocks, in this order; there is no other field. */
export interface BaselineFile {
	readonly approved: { readonly record: string; readonly provenance: RecordProvenance; readonly count: number } | null;
	readonly lastSweep: { readonly record: string; readonly date: string; readonly provenance: RecordProvenance } | null;
	readonly notAnalysed: readonly NotAnalysedEntry[];
	readonly findings: readonly BaselineFinding[];
}

/**
 * F-16's selection (Design F §3; F-16, F-28): whether a file's finding of a rule is found. Every finding of a file the
 * analyzer analysed; in one the JS/TS analyzer took none of (over SonarJS's 1,000,000 bytes), another sensor's (text
 * and secrets), which did read it, and not its JavaScript or TypeScript ones; in a file the server dropped, or did not
 * index, none. One function for the sweep's `found` and the check's.
 */
export function counted(r: RunResult, rule: string): boolean {
	return r.status === 'ok' || (readByAnotherSensor(r) && !JS_TS_RULE.test(rule));
}

/** Two identities in (rule, code) order, by code point (R10). */
function byIdentity(a: { readonly rule: string; readonly code: string }, b: { readonly rule: string; readonly code: string }): number {
	return byCodePoint(a.rule, b.rule) || byCodePoint(a.code, b.code);
}

/** Two of an identity's findings in (path, line, key) order. */
function byPlace(a: FoundPlace, b: FoundPlace): number {
	return byCodePoint(a.path, b.path) || a.line - b.line || byCodePoint(a.key, b.key);
}

/**
 * A record's `found` (§3): one entry per identity, sorted by (rule, code), each finding of it in the files F-16's
 * selection counts as `{path, line, key}`, sorted by (path, line, key). One function, shared by the sweep and the check.
 */
export function foundOf(results: RunResults): FoundEntry[] {
	const by = new Map<IdentityKey, { readonly rule: string; readonly code: string; readonly at: FoundPlace[] }>();
	for (const [path, r] of Object.entries(results)) {
		for (const f of r.findings) {
			if (!counted(r, f.rule)) continue;
			const { rule, code } = core.identityOf(f.rule, f.code);
			const key = identityKeyOf(f.rule, f.code);
			const entry = by.get(key) ?? { rule, code, at: [] };
			entry.at.push({ path, line: f.line, key: f.rule });
			by.set(key, entry);
		}
	}
	const entries = [...by.values()].sort(byIdentity);
	return entries.map((e) => ({ rule: e.rule, code: e.code, at: [...e.at].sort(byPlace) }));
}

/** Adds `n` to an identity's count in `counts`. */
function addTo(counts: Map<IdentityKey, number>, key: IdentityKey, n: number): void {
	counts.set(key, (counts.get(key) ?? 0) + n);
}

/** F_V (§3's held count): how many of each identity a record found, plus how many it kept. */
export function presentOf(rec: SweepRecord): Map<IdentityKey, number> {
	const out = new Map<IdentityKey, number>();
	for (const e of rec.found) addTo(out, identityKeyOf(e.rule, e.code), e.at.length);
	for (const k of rec.kept) addTo(out, identityKeyOf(k.key, k.code), k.count);
	return out;
}

/**
 * An expired item's key: the entry's whole pin, its id, its ruling, its path, its rule as the RSPEC id, its code without
 * white space, and its expiry (§3; B5-1, E6-8): the key's language prefix tells no two apart. N* and PROPER key items by it.
 */
export function itemKey(x: ExpiredItem): string {
	return JSON.stringify([x.entry, x.ruling, x.path, core.rspecId(x.key), core.withoutWhiteSpace(x.code), x.expiry]);
}

/**
 * Whether the sensors that read a file not analysed for `kind` leave a rule unread (§5.2 KEPT, §3 WHOLE; F-16, F-28): a
 * file the server dropped, or did not index, no sensor read, so every rule; one the JS/TS analyzer took none of, the
 * text-and-secrets sensor read, so only its JavaScript and TypeScript rules. A kind this reader does not know leaves none.
 */
export function leftUnread(kind: string, key: string): boolean {
	if (kind === EXPECTED_KIND['server drop'] || kind === EXPECTED_KIND['declaration file']) return true;
	return kind === EXPECTED_KIND['SonarJS size limit'] && JS_TS_RULE.test(key);
}

/**
 * What a previous record holds of one identity in one file: the engine key it is kept under (the least by code point,
 * where it has two), its code, P, and the number of its findings on each line that holds one, or its kept `perLine`.
 */
interface Held {
	key: string;
	readonly code: string;
	count: number;
	readonly perLine: number[];
}

/** What `previous` found or kept in `path`, of the rules the sensors of a file not analysed for `kind` leave unread, by identity. */
function heldIn(previous: SweepRecord, path: string, kind: string): Map<IdentityKey, Held> {
	const out = new Map<IdentityKey, Held>();
	const take = (id: IdentityKey, key: string, code: string, count: number, perLine: readonly number[]): void => {
		const h = out.get(id) ?? { key, code: core.withoutWhiteSpace(code), count: 0, perLine: [] };
		if (byCodePoint(key, h.key) < 0) h.key = key;
		h.count += count;
		h.perLine.push(...perLine);
		out.set(id, h);
	};
	for (const e of previous.found) {
		const places = e.at.filter((a) => a.path === path && leftUnread(kind, a.key));
		const first = places[0];
		if (first === undefined) continue;
		const lines = new Map<number, number>();
		for (const a of places) lines.set(a.line, (lines.get(a.line) ?? 0) + 1);
		const key = places.reduce((least, a) => (byCodePoint(a.key, least) < 0 ? a.key : least), first.key);
		take(identityKeyOf(e.rule, e.code), key, e.code, places.length, [...lines.values()]);
	}
	for (const k of previous.kept) if (k.path === path && leftUnread(kind, k.key)) take(identityKeyOf(k.key, k.code), k.key, k.code, k.count, [k.perLine]);
	return out;
}

/**
 * KEPT (§5.2; J4, F-16, F-28), from the PREVIOUS record (lastSweep): for each file this sweep did not analyse, each
 * identity of the rules its sensors leave unread that the previous record found or kept there, kept as the smaller of
 * P and L × q. P: how many the previous record found or kept of it in the file. L: how many lines of the file, at the
 * commit swept (`textOf`, read by §2's splitter), have its code. q: the previous record's `perLine` for it there, the
 * LEAST number of findings of it on one line of the file that holds one: from where it found them, or its kept entry's
 * own. An entry of 0 is not written. Sorted by (path, key, code).
 */
export function keptOf(previous: SweepRecord, notAnalysed: readonly NotAnalysedEntry[], textOf: (path: string) => string | undefined): KeptEntry[] {
	const out: KeptEntry[] = [];
	for (const { path, kind } of notAnalysed) {
		const text = textOf(path);
		const lines = text === undefined ? [] : core.splitLines(text).map((line) => core.withoutWhiteSpace(line));
		for (const h of heldIn(previous, path, kind).values()) {
			const perLine = Math.min(...h.perLine);
			const count = Math.min(h.count, lines.filter((line) => line === h.code).length * perLine);
			if (count > 0) out.push({ path, key: h.key, code: h.code, count, perLine });
		}
	}
	out.sort((a, b) => byCodePoint(a.path, b.path) || byCodePoint(a.key, b.key) || byCodePoint(a.code, b.code));
	return out;
}

/** What PROPER says of a version whose schema is `jpwb-sonar-sweep/<n>` for an `n` this reader does not know: red wherever it is (§3, §6.2d). */
export const UNKNOWN_SCHEMA = 'a schema this reader does not know';

/**
 * PROPER (Design F §3), fixed for good for schema `/1`: why a version, read from its folder, is not proper, or undefined
 * when it is (`UNKNOWN_SCHEMA` for a schema of the family this reader does not know). `rec` is its `sweep.json` parsed,
 * or undefined where it does not parse (it is not UTF-8, read strictly, or not JSON).
 */
export function improperReason(rec: unknown, folder: string): string | undefined {
	if (rec === undefined) return 'it does not parse';
	if (!isObject(rec)) return 'it is not a JSON object';
	if (rec.schema !== SWEEP_SCHEMA) {
		const family = typeof rec.schema === 'string' && SWEEP_SCHEMA_FAMILY.test(rec.schema);
		return family ? UNKNOWN_SCHEMA : `its schema is ${JSON.stringify(rec.schema)}, not ${SWEEP_SCHEMA}`;
	}
	const form = formProblem(rec);
	if (form !== undefined) return `its ${form} is not of schema /1's form`;
	const r = rec as unknown as SweepRecord;
	return headProblem(r, folder) ?? foundProblem(r) ?? keptProblem(r) ?? expiredProblem(r) ?? firstProblem(r) ?? pathProblem(r);
}

/** A whole number of at least 1. */
function isWhole(v: unknown): v is number {
	return typeof v === 'number' && Number.isInteger(v) && v >= 1;
}

/** A list whose every element is a JSON object. */
function isListOf(v: unknown): v is readonly Json[] {
	return Array.isArray(v) && v.every(isObject);
}

/** The first field of a `found` list not of its form, by its JSON path, or undefined. */
function foundForm(found: readonly Json[]): string | undefined {
	for (const e of found) {
		if (typeof e.rule !== 'string') return 'found[].rule';
		if (typeof e.code !== 'string') return 'found[].code';
		if (!isListOf(e.at)) return 'found[].at';
		if (e.at.some((a) => !Number.isInteger(a.line))) return 'found[].at[].line';
		if (e.at.some((a) => typeof a.key !== 'string')) return 'found[].at[].key';
	}
	return undefined;
}

/**
 * The record's form: the first field of a schema-/1 record, by its JSON path, that is not of the type its reader reads
 * it as (the fields §3 lists, each a text, a list of objects, or a whole line), or undefined. The limbs below judge the
 * rest (a count, a path, an item's fields).
 */
function formProblem(rec: Json): string | undefined {
	for (const f of ['kind', 'date', 'startedAt', 'commit'] as const) if (typeof rec[f] !== 'string') return f;
	for (const f of ['notAnalysed', 'found', 'kept', 'expired'] as const) if (!isListOf(rec[f])) return f;
	if (rec.expiredMarked !== undefined && !isListOf(rec.expiredMarked)) return 'expiredMarked';
	const kept = rec.kept as readonly Json[];
	if (kept.some((k) => typeof k.key !== 'string')) return 'kept[].key';
	if (kept.some((k) => typeof k.code !== 'string')) return 'kept[].code';
	return foundForm(rec.found as readonly Json[]);
}

/**
 * PROPER's commit, folder, date and kind (§3): the commit 40 lower-case hex digits, as git writes a commit's id (F:L110)
 * and as RECORD_FOLDER reads its first 8, the folder named by the date and the commit, the date the UTC day of
 * startedAt.
 */
function headProblem(r: SweepRecord, folder: string): string | undefined {
	if (!COMMIT.test(r.commit)) return `its commit ${JSON.stringify(r.commit)} is not 40 lower-case hex digits, as git writes a commit's id`;
	const named = recordFolderName(r.date, r.commit);
	if (folder !== named) return `its folder is ${folder}; its date and commit name it ${named}`;
	const day = utcDayOf(r.startedAt);
	if (day === undefined) return 'its startedAt is not an instant';
	if (day !== r.date) return `its date ${r.date} is not the UTC day of its startedAt, ${day}`;
	const kind: string = r.kind;
	if (kind !== 'first' && kind !== 'write') return `its kind ${JSON.stringify(kind)} is neither first nor write`;
	return undefined;
}

/** PROPER's `found` (§3): each identity once, with at least one finding. */
function foundProblem(r: SweepRecord): string | undefined {
	const seen = new Set<IdentityKey>();
	for (const e of r.found) {
		if (e.at.length === 0) return `found: ${e.rule} \`${e.code}\` holds no finding`;
		const id = identityKeyOf(e.rule, e.code);
		if (seen.has(id)) return `found: ${e.rule} \`${e.code}\` is listed twice`;
		seen.add(id);
	}
	return undefined;
}

/** PROPER's `kept` (§3; E5-7): each (path, identity) once, its count and perLine whole numbers of at least 1, its code without white space. */
function keptProblem(r: SweepRecord): string | undefined {
	const seen = new Set<string>();
	for (const k of r.kept) {
		const { rule, code } = core.identityOf(k.key, k.code);
		const at = JSON.stringify([k.path, rule, code]);
		if (seen.has(at)) return `kept: ${k.path} holds ${rule} \`${code}\` twice`;
		seen.add(at);
	}
	for (const k of r.kept) {
		if (!isWhole(k.count) || !isWhole(k.perLine)) return `kept: ${k.path}'s ${k.key} \`${k.code}\`: its count and perLine must be whole numbers of at least 1`;
		if (core.withoutWhiteSpace(k.code) !== k.code) return `kept: ${k.path}'s ${k.key} code \`${k.code}\` holds white space`;
	}
	return undefined;
}

/** The six text fields of an expired item's whole pin (§3). */
const PIN_FIELDS = ['entry', 'ruling', 'path', 'key', 'code', 'expiry'] as const;

/** PROPER's `expired` (§3; B5-1, E6-8): each item whole, once by its whole pin, its `named` a whole number of at least 1, its code without white space. */
function expiredProblem(r: SweepRecord): string | undefined {
	if (r.expired.some((x) => PIN_FIELDS.some((f) => typeof x[f] !== 'string'))) return 'expired: an item lacks its entry, ruling, path, key, code or expiry';
	const seen = new Set<string>();
	for (const x of r.expired) {
		if (seen.has(itemKey(x))) return `expired: ${x.entry}'s item is listed twice, by its whole pin`;
		seen.add(itemKey(x));
	}
	for (const x of r.expired) {
		if (!isWhole(x.named)) return `expired: ${x.entry}'s named must be a whole number of at least 1`;
		if (core.withoutWhiteSpace(x.code) !== x.code) return `expired: ${x.entry}'s code \`${x.code}\` holds white space`;
	}
	return undefined;
}

/** A record's `expiredMarked`, which a record of schema `/1` may leave out. */
function markedOf(r: SweepRecord): readonly ExpiredMarked[] {
	return (r.expiredMarked as readonly ExpiredMarked[] | undefined) ?? [];
}

/** PROPER (§3, §5.2): a first record keeps and expires nothing, a marked entry included (`--first` computes neither EXPIRED nor EXPIRED MARKED). */
function firstProblem(r: SweepRecord): string | undefined {
	if (r.kind === 'first' && (r.kept.length > 0 || r.expired.length > 0 || markedOf(r).length > 0)) return 'it is a first record, and it keeps or expires something';
	return undefined;
}

/** Each path field of a record, by its JSON path, with its value (§3: PROPER; §5.5's field table). */
function pathFields(r: SweepRecord): [string, unknown][] {
	const previous: [string, unknown][] = r.previous === null || r.previous === undefined ? [] : [['previous', r.previous]];
	return [
		...r.found.flatMap((e) => e.at.map((a): [string, unknown] => ['found[].at[].path', a.path])),
		...r.kept.map((k): [string, unknown] => ['kept[].path', k.path]),
		...r.expired.map((x): [string, unknown] => ['expired[].path', x.path]),
		...markedOf(r).map((x): [string, unknown] => ['expiredMarked[].path', x.path]),
		...r.notAnalysed.map((x): [string, unknown] => ['notAnalysed[].path', x.path]),
		...previous
	];
}

/** PROPER (§3; B6-8): every path field of sweep.json passes §5.5's PATH test. */
function pathProblem(r: SweepRecord): string | undefined {
	const bad = pathFields(r).find(([, p]) => !core.isRepositoryPath(p));
	return bad === undefined ? undefined : `its ${bad[0]} is not a repository path`;
}

/**
 * What a run was taken under, as a record's provenance holds it (§3: the sweep copies it from run.json, and WHOLE
 * compares the two): run.json's engine fields, Node, the rule set's and the census's sha256, and the scope settings' hash.
 */
export function runProvenance(run: RunRecord): RecordProvenance {
	return {
		engine: Object.fromEntries(ENGINE_FIELDS.map((f) => [f, run.engine?.[f] ?? ''])) as Engine,
		node: run.node?.version ?? '',
		ruleSet: run.ruleSet?.sha256 ?? '',
		census: run.census?.sha256 ?? '',
		scopeSettings: run.census?.scopeSettingsHash ?? ''
	};
}

/** A provenance's fields by name, in their order: each engine field, Node, the rule set's and the census's hashes, and the scope settings'. */
function provenanceFields(p: unknown): [string, unknown][] {
	const q = isObject(p) ? p : {};
	const engine = isObject(q.engine) ? q.engine : {};
	return [...ENGINE_FIELDS.map((f): [string, unknown] => [`engine.${f}`, engine[f]]), ['node', q.node], ['ruleSet', q.ruleSet], ['census', q.census], ['scopeSettings', q.scopeSettings]];
}

/** The first field of a record's provenance that is not its run's, the run's a text, or undefined (§3 WHOLE). */
function provenanceDifference(recorded: unknown, run: RunRecord): string | undefined {
	const want = provenanceFields(recorded);
	return provenanceFields(runProvenance(run)).find(([, v], i) => !isText(v) || v !== want[i]?.[1])?.[0];
}

/** Whether a parsed results.json is a run's results as F-16's selection reads them: each file's status, and each finding's rule, line and code. */
function isRunResults(v: unknown): v is RunResults {
	const isFinding = (f: Json): boolean => typeof f.rule === 'string' && Number.isInteger(f.line) && typeof f.code === 'string';
	return isObject(v) && Object.values(v).every((r) => isObject(r) && typeof r.status === 'string' && isListOf(r.findings) && r.findings.every(isFinding));
}

/** A JSON value as one text, each object's keys in code-point order: two values that are the same JSON give the same text. */
export function canonicalJson(v: unknown): string {
	return JSON.stringify(v, (_key, value: unknown) => (isObject(value) ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => byCodePoint(a, b))) : value));
}

/**
 * The run's tree against a commit (Design F 8.2 §3; REG-D-223; the lead's rulings B1 to B3): WHOLE's three limbs of it,
 * one definition, each reported apart. `head`: its head is the commit; `listed`: it holds a list of its uncommitted
 * paths (a run.json whose tree holds none, or holds a value that is not a list, has none); `uncommitted`: that list's
 * members, any value a member (a path, the redaction's token, an empty string, a value that is not a string), and none
 * where it has no list. WHOLE takes all three; the sweep's judgement of its tree after the scan takes the head and the
 * members, and its judgement of the run's own record takes the list.
 */
export interface RunTree {
	readonly head: boolean;
	readonly listed: boolean;
	readonly uncommitted: readonly unknown[];
}

/** A run's {@link RunTree} against `commit`, from its record as parsed: any JSON value at its tree is read, never a throw. */
export function runTreeOf(run: { readonly tree?: { readonly head?: unknown; readonly uncommitted?: unknown } }, commit: string): RunTree {
	const list = run.tree?.uncommitted;
	return { head: run.tree?.head === commit, listed: Array.isArray(list), uncommitted: Array.isArray(list) ? list : [] };
}

/** WHOLE's limbs of the run (§3; F-7, F-32): a finished run of schema `/5`, its tree the record's commit by its three limbs (Design F 8.2 §3, `runTreeOf`), under its provenance, started on its date or the day after. */
function runProblem(rec: SweepRecord, run: RunRecord): string | undefined {
	if (run.schema !== RUN_SCHEMA) return `its run is of the schema ${JSON.stringify(run.schema)}, not ${RUN_SCHEMA}`;
	if (run.status !== 'complete' && run.status !== 'incomplete') return `its run did not finish: its status is ${JSON.stringify(run.status)}`;
	const tree = runTreeOf(run, rec.commit);
	if (!tree.head) return "its commit is not its run's tree.head";
	if (!tree.listed) return "its run has no list of its tree's uncommitted paths";
	if (tree.uncommitted.length > 0) return `its run's tree had ${tree.uncommitted.length} uncommitted path(s) at its end`;
	const differs = provenanceDifference(rec.provenance, run);
	if (differs !== undefined) return `its provenance is not its run's: ${differs}`;
	const day = typeof run.startedAt === 'string' ? utcDayOf(run.startedAt) : undefined;
	if (day !== rec.date && day !== nextDay(rec.date)) return `its run started on ${day ?? 'no day'}, not on ${rec.date} or the day after`;
	return undefined;
}

/** WHOLE's limbs of the findings (§3; F-16, F-21, F-28): found exactly results.json's under F-16's selection, and each kept file one it did not analyse, for a kind whose sensors leave that rule unread. */
function findingsProblem(rec: SweepRecord, results: unknown): string | undefined {
	if (!isRunResults(results)) return "its results.json is not a run's results";
	if (canonicalJson(foundOf(results)) !== canonicalJson(rec.found)) return "its found is not its results.json's findings under F-16's selection";
	const kinds = new Map<string, string>(rec.notAnalysed.map((x) => [x.path, x.kind]));
	for (const k of rec.kept) {
		const kind = kinds.get(k.path);
		if (kind === undefined) return `it keeps ${k.path}, which its notAnalysed does not list`;
		if (!leftUnread(kind, k.key)) return `it keeps ${k.key} in ${k.path}, which a sensor that read it runs (${kind})`;
	}
	return undefined;
}

/**
 * WHOLE (Design F §3), judged on one folder's files beside a proper version's `sweep.json`: why the folder is not whole,
 * or undefined when it is. `run` and `results`: run.json and results.json parsed, or undefined where the folder holds
 * none (or one that does not parse); `readme`: whether it holds README.md.
 */
export function wholeReason(rec: SweepRecord, files: { readonly run?: unknown; readonly results?: unknown; readonly readme: boolean }): string | undefined {
	const { run, results } = files;
	if (!isObject(run)) return 'its run.json is missing, or is not a JSON object';
	if (!isObject(results)) return 'its results.json is missing, or is not a JSON object';
	if (!files.readme) return 'its README.md is missing';
	return runProblem(rec, run as RunRecord) ?? findingsProblem(rec, results);
}

/**
 * The sweep's engine, rule set and scope settings against the APPROVED record's (Design F §5.1; D-4, F-12, J2, J3): any
 * other is a re-baseline, which needs its own ruling. Node runs the analyzer, but is not the engine J3 binds: it is
 * reported, never refused.
 */
export function approvedEngineProblems(approved: RecordProvenance, here: { readonly engine: Engine; readonly ruleSet: string; readonly scopeSettings: string }): string[] {
	const out: string[] = [];
	const ruling = 'a re-baseline, which needs its own ruling (D-4) and its own package';
	for (const f of ENGINE_FIELDS) {
		if (approved.engine[f] !== here.engine[f]) out.push(`the approved record was taken under ${f} ${approved.engine[f]}, and this sweep runs ${here.engine[f]}: ${ruling}`);
	}
	if (approved.ruleSet !== here.ruleSet) out.push(`the approved record was taken under another rule set: ${ruling}`);
	if (approved.scopeSettings !== here.scopeSettings) out.push(`the approved record was taken under other scope settings (the census's properties, suffixes or tsconfigs): ${ruling}`);
	return out;
}

// ── The baseline file's form, for its readers (Design F §4) ───────────────────────────────────────────────────────

/** The baseline's four blocks, in their order (§4). */
const BASELINE_BLOCKS = ['approved', 'lastSweep', 'notAnalysed', 'findings'] as const;
const RECORDED_KINDS: ReadonlySet<string> = new Set(Object.values(EXPECTED_KIND));

function recordProvenanceProblems(block: string, p: unknown): string[] {
	if (!isObject(p)) return [`${BASELINE_FILE}: "${block}.provenance" must say what the record was taken under`];
	const out: string[] = [];
	const engine = isObject(p.engine) ? p.engine : {};
	for (const f of ENGINE_FIELDS) if (!isText(engine[f])) out.push(`${BASELINE_FILE}: "${block}.provenance.engine" has no ${f} version`);
	if (!isText(p.node)) out.push(`${BASELINE_FILE}: "${block}.provenance.node" has no Node version`);
	for (const f of ['ruleSet', 'census', 'scopeSettings'] as const) {
		const v = p[f];
		if (typeof v !== 'string' || !HASH.test(v)) out.push(`${BASELINE_FILE}: "${block}.provenance.${f}" is not a hash`);
	}
	return out;
}

/** The `approved` and `lastSweep` blocks' form: null, or a record folder's name with its provenance, and the approved count or the last sweep's date. */
function baselineBlockProblems(block: 'approved' | 'lastSweep', v: unknown): string[] {
	if (v === null) return [];
	if (!isObject(v)) return [`${BASELINE_FILE}: "${block}" must be null or an object`];
	const out: string[] = [];
	if (typeof v.record !== 'string' || !RECORD_FOLDER.test(v.record)) out.push(`${BASELINE_FILE}: "${block}.record" must name a record folder, sweep-<date>-<commit8>`);
	if (block === 'approved' && !(Number.isInteger(v.count) && (v.count as number) >= 0)) out.push(`${BASELINE_FILE}: "approved.count" must be a whole number`);
	if (block === 'lastSweep' && (typeof v.date !== 'string' || !DATE.test(v.date))) out.push(`${BASELINE_FILE}: "lastSweep.date" is not a date (YYYY-MM-DD)`);
	return [...out, ...recordProvenanceProblems(block, v.provenance)];
}

/** One `findings` entry's form: its identity, a count of at least 1, and its places for people. */
function baselineFindingProblems(e: unknown, i: number): string[] {
	if (!isObject(e) || !isText(e.rule) || typeof e.code !== 'string' || !isWhole(e.count)) return [`${BASELINE_FILE}: findings[${i}] must hold its rule, its code and a count of at least 1`];
	const place = (a: unknown): boolean => isObject(a) && core.isRepositoryPath(a.path) && (isWhole(a.line) || isWhole(a.kept));
	return Array.isArray(e.at) && e.at.every(place) ? [] : [`${BASELINE_FILE}: findings[${i}].at must list its places, each a path with its line or its kept count`];
}

/** Every way a baseline file's text fails §4's form; empty when it holds. */
function baselineFileProblems(raw: unknown): string[] {
	if (!isObject(raw)) return [`${BASELINE_FILE} is not a JSON object`];
	const out: string[] = [];
	if (JSON.stringify(Object.keys(raw)) !== JSON.stringify(BASELINE_BLOCKS)) out.push(`${BASELINE_FILE}: its blocks must be exactly ${BASELINE_BLOCKS.join(', ')}, in that order`);
	out.push(...baselineBlockProblems('approved', raw.approved), ...baselineBlockProblems('lastSweep', raw.lastSweep));
	const listed = raw.notAnalysed;
	if (!Array.isArray(listed) || !listed.every((x) => isObject(x) && core.isRepositoryPath(x.path) && typeof x.kind === 'string' && RECORDED_KINDS.has(x.kind))) {
		out.push(`${BASELINE_FILE}: "notAnalysed" must list each file the last sweep did not analyse, with its kind`);
	}
	if (Array.isArray(raw.findings)) out.push(...raw.findings.flatMap((e: unknown, i) => baselineFindingProblems(e, i)));
	else out.push(`${BASELINE_FILE}: "findings" must be a list`);
	return out;
}

/** A baseline file parsed in §4's form, for its readers (the monthly step, S5's join), and its form's problems; `baseline` only when the form holds. */
export function parseBaselineFile(text: string): { baseline?: BaselineFile; problems: string[] } {
	let json: unknown;
	try {
		json = JSON.parse(text);
	} catch (e) {
		return { problems: [`${BASELINE_FILE} is not JSON: ${(e as Error).message}`] };
	}
	const problems = baselineFileProblems(json);
	return problems.length === 0 ? { baseline: json as BaselineFile, problems } : { problems };
}

/** The day a month after `date` (YYYY-MM-DD): the same day of the next month, or that month's last day. */
export function dueDate(date: string): string {
	const [y, m, d] = date.split('-').map(Number) as [number, number, number];
	const year = m === 12 ? y + 1 : y;
	const month = m === 12 ? 1 : m + 1;
	const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
	return `${year}-${String(month).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}
