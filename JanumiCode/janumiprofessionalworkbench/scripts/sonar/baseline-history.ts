/**
 * The engine baseline's history reader (JAN-SONARCM D-4; roadmap S4; S4's Design F, SONARCM Appendix D). Every
 * judgement that reads the records through git lives here, so that the sweep, `--fit`, `--next-id`, `--redact`, the
 * monthly step and the CONTROL (`verif/sonar-records.test.ts`) run the same code, on the real tree and on the fixture
 * histories the tests build in temporary folders. Git and the work tree come in through a `GitPort` (`census.ts`'s
 * wrappers): this module runs no program itself.
 *
 * WHAT IT HOLDS. The pinned history query (§6: every file a commit in HEAD's history added under the records folder,
 * read in order, its blobs read once in one cat-file batch, strictly decoded) and the reading built from it: each
 * record version, proper or not and whole at a listed commit or not, and HEAD's tree's and the index's records. Over
 * it: §3's held count (the least any proper version found or kept, less N*) and §4's render of the baseline and of the
 * page's cycle lines, which the sweep and `--fit` write through it; the register's rules, R-EXP and R-RUN, the notes on
 * the running entries, and the next exception id (§5.3); the environment §6 refuses (git's floor, a shallow, partial or
 * grafted clone, the JPWB root moved or renamed in case, a sparse checkout) and the operation states with their ways
 * out (§5.2), shared with the sweep's refusal before its scan and the monthly step's; 6.2a's stray rule for a record
 * folder left uncommitted, and `--fit`'s sources; §5.1's holders of a proper first record HEAD's history lacks, each
 * stash entry, ref and worktree with its own way out; the guard's reading of every record and sweep-* folder (§5.5) and
 * `--redact`'s plan; clauses 8 (the attribute) and 9 (the runner's folder); and `controlProblems`, the CONTROL's verdict
 * over the nine clauses of §6.
 */

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { compareVersions } from '../toolchain/matrix.js';
import {
	BASELINE_FILE,
	byCodePoint,
	canonicalJson,
	core,
	ENGINE_FIELDS,
	guardProblemsByFile,
	identityKeyOf,
	improperReason,
	instantOf,
	itemKey,
	OPERATIONS_PAGE,
	presentOf,
	RECORD_NAMES,
	RECORDS_DIR,
	redactedRecordBytes,
	redactRecordFile,
	UNKNOWN_SCHEMA,
	wholeReason,
	type BaselineFile,
	type BaselineFinding,
	type BaselinePlace,
	type ExpiredItem,
	type ExpiredMarked,
	type IdentityKey,
	type RecordProvenance,
	type SweepRecord
} from './baseline.js';
import { answeringOnce, type GitPort } from './census.js';
import {
	BASELINE_ITEM_WAY,
	baselineRecordProblems,
	EXCEPTIONS_COMMAND,
	hasPassed,
	ID,
	PAGE_FILE as EXCEPTIONS_PAGE,
	pinnedJoinOf,
	REGISTER_FILE,
	registerProblems,
	RULE_SET_FILE,
	RULINGS_FILE,
	rulingsOf,
	type BaselineItem,
	type Entry,
	type Marker,
	type Pinned,
	type Register,
	type ScopeFile
} from './exceptions.js';
import { censusOf, PROPERTIES_FILE } from './scope.js';

function short(commit: string): string {
	return /^[0-9a-f]{40}$/.test(commit) ? commit.slice(0, 8) : commit;
}

/** What the checks say of a shallow clone, whose history they cannot read (S4's design review, ENV-6). */
export const SHALLOW_CLONE = "this clone is shallow, and the baseline's checks read its whole history: fetch it all (git fetch --unshallow; in CI, a checkout with fetch-depth: 0)";

// ── Design F's history, its pure parts: the held count, the baseline's one form, the page's cycle lines, and the
// register rules (Design F §3, §4, §5.3, §6.5, §6.6, §6.7) ─────────────────────────────────────────────────────────
//
// One module owns §3's count, §4's render, the page's cycle lines, R-EXP and R-RUN (F:L214-215, L723-724); the sweep,
// `--fit` and the CONTROL take them from here. Each function here is pure: the reader on git (Design F §6) gives it the
// records.

/** A parsed JSON value that is an object (a record's field may hold anything: PROPER does not judge every field). */
function isJsonObject(v: unknown): v is Readonly<Record<string, unknown>> {
	return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** A record with its folder's name: a proper version, a record of HEAD's tree, or the sweep's own before it is committed. */
export interface FolderRecord {
	readonly folder: string;
	readonly rec: SweepRecord;
}

/** Records in the order the baseline and the page read them (§4, §6.6): by startedAt, an instant, then by folder name. */
export function recordOrder(a: FolderRecord, b: FolderRecord): number {
	const x = instantOf(a.rec.startedAt) ?? Number.NEGATIVE_INFINITY;
	const y = instantOf(b.rec.startedAt) ?? Number.NEGATIVE_INFINITY;
	return Number(x > y) - Number(x < y) || byCodePoint(a.folder, b.folder);
}

/** Over every expired item of the records, each told from another by `keyOf` and taken at its LARGEST `named`: the sum per identity. */
function largestNamed(records: readonly SweepRecord[], keyOf: (x: ExpiredItem) => string): Map<IdentityKey, number> {
	const items = new Map<string, { readonly identity: IdentityKey; readonly named: number }>();
	for (const r of records) {
		for (const x of r.expired) {
			const key = keyOf(x);
			items.set(key, { identity: identityKeyOf(x.key, x.code), named: Math.max(items.get(key)?.named ?? 0, x.named) });
		}
	}
	const out = new Map<IdentityKey, number>();
	for (const { identity, named } of items.values()) out.set(identity, (out.get(identity) ?? 0) + named);
	return out;
}

/**
 * N* (§3), per identity: the sum of `named` over every distinct expired item any of `records` lists, each item told
 * from another by its whole pin (`itemKey`) and taken at the LARGEST `named` any record gives it.
 */
export function nStar(records: readonly SweepRecord[]): Map<IdentityKey, number> {
	return largestNamed(records, itemKey);
}

/**
 * R-RUN's EXPIRED COUNT (§5.3), per identity: as N*, but each (entry, identity) taken once, coarser than N*'s whole pin
 * on purpose (E6-3): a pin listed twice, its path or ruling changed before its term on one of two lines, counts once.
 */
export function expiredCount(records: readonly SweepRecord[]): Map<IdentityKey, number> {
	return largestNamed(records, (x) => JSON.stringify([x.entry, identityKeyOf(x.key, x.code)]));
}

/**
 * THE HELD COUNT (§3), over the record of every proper version, whole or not (and the sweep's own, for HELD): for each
 * identity, the LEAST F_V (found plus kept) over every one of them, an identity a record lacks counting 0 there, minus
 * N*, never below 0. Only an identity held at least once is given.
 */
export function heldCount(records: readonly SweepRecord[]): Map<IdentityKey, number> {
	const out = new Map<IdentityKey, number>();
	if (records.length === 0) return out;
	const present = records.map((r) => presentOf(r));
	const nstar = nStar(records);
	const ids = new Set<IdentityKey>([...present.flatMap((p) => [...p.keys()]), ...nstar.keys()]);
	for (const id of [...ids].sort(byCodePoint)) {
		const least = present.reduce((n, p) => Math.min(n, p.get(id) ?? 0), Number.POSITIVE_INFINITY);
		const held = least - (nstar.get(id) ?? 0);
		if (held > 0) out.set(id, held);
	}
	return out;
}

/** What §4's computation reads (the reader on git gives it). */
export interface BaselineSources {
	/** APPROVED: the only proper, whole `first` version (§4, §6.3), or none. */
	readonly approved: FolderRecord | undefined;
	/** The proper records of HEAD's tree (or the index's, for `--fit`): lastSweep is the newest. */
	readonly tree: readonly FolderRecord[];
	/** The record of every proper version, whole or not, with the sweep's own before it is committed: §3's evidence. */
	readonly evidence: readonly SweepRecord[];
}

/** A record's provenance as the baseline writes it (§4): each engine field, Node, the rule set's and the census's hashes, the scope settings', in that order. */
function provenanceBlock(p: unknown): RecordProvenance {
	if (!isJsonObject(p)) return p as RecordProvenance;
	const engine = p.engine;
	const ordered = isJsonObject(engine) ? Object.fromEntries(ENGINE_FIELDS.map((f) => [f, engine[f]])) : engine;
	return { engine: ordered, node: p.node, ruleSet: p.ruleSet, census: p.census, scopeSettings: p.scopeSettings } as RecordProvenance;
}

/** Each identity's RSPEC id and code, as the records found or kept it. */
function identitiesOf(records: readonly SweepRecord[]): Map<IdentityKey, { readonly rule: string; readonly code: string }> {
	const out = new Map<IdentityKey, { readonly rule: string; readonly code: string }>();
	const add = (key: string, code: string): void => {
		const id = identityKeyOf(key, code);
		if (!out.has(id)) out.set(id, core.identityOf(key, code));
	};
	for (const r of records) {
		for (const e of r.found) add(e.rule, e.code);
		for (const k of r.kept) add(k.key, k.code);
	}
	return out;
}

/** Where a record found each identity, `{path, line}` by (path, line), then each file it kept it in, `{path, kept}` by path (§4, for people; and a --write's report of what is new and what fell, §5.2). */
export function placesOf(rec: SweepRecord): Map<IdentityKey, BaselinePlace[]> {
	const lines = new Map<IdentityKey, { readonly path: string; readonly line: number }[]>();
	for (const e of rec.found) {
		const id = identityKeyOf(e.rule, e.code);
		lines.set(id, [...(lines.get(id) ?? []), ...e.at.map((a) => ({ path: a.path, line: a.line }))]);
	}
	const files = new Map<IdentityKey, { readonly path: string; readonly kept: number }[]>();
	for (const k of rec.kept) {
		const id = identityKeyOf(k.key, k.code);
		files.set(id, [...(files.get(id) ?? []), { path: k.path, kept: k.count }]);
	}
	const out = new Map<IdentityKey, BaselinePlace[]>();
	for (const id of new Set([...lines.keys(), ...files.keys()])) {
		const found = [...(lines.get(id) ?? [])].sort((a, b) => byCodePoint(a.path, b.path) || a.line - b.line);
		const kept = [...(files.get(id) ?? [])].sort((a, b) => byCodePoint(a.path, b.path));
		out.set(id, [...found, ...kept]);
	}
	return out;
}

/**
 * The engine baseline as §4 computes it from the records: `approved`, the approved record's folder, provenance and
 * count (the findings it found), or null (R5); `lastSweep`, the newest record of the tree (by startedAt, then folder):
 * its folder, date and provenance, or null (R5); `notAnalysed`, lastSweep's list, by path; and `findings`, each identity
 * held at least once, by (rule, code), with its held count and where lastSweep found or kept it.
 */
export function baselineFileOf(s: BaselineSources): BaselineFile {
	const last = [...s.tree].sort(recordOrder).at(-1);
	const identities = identitiesOf(s.evidence);
	const places = last === undefined ? new Map<IdentityKey, BaselinePlace[]>() : placesOf(last.rec);
	const findings: BaselineFinding[] = [];
	for (const [id, count] of heldCount(s.evidence)) {
		const i = identities.get(id);
		if (i !== undefined) findings.push({ rule: i.rule, code: i.code, count, at: places.get(id) ?? [] });
	}
	findings.sort((a, b) => byCodePoint(a.rule, b.rule) || byCodePoint(a.code, b.code));
	const notAnalysed = last === undefined ? [] : last.rec.notAnalysed.map((x) => ({ path: x.path, kind: x.kind }));
	notAnalysed.sort((a, b) => byCodePoint(a.path, b.path) || byCodePoint(a.kind, b.kind));
	const a = s.approved;
	return {
		approved: a === undefined ? null : { record: a.folder, provenance: provenanceBlock(a.rec.provenance), count: a.rec.found.reduce((n, e) => n + e.at.length, 0) },
		lastSweep: last === undefined ? null : { record: last.folder, date: last.rec.date, provenance: provenanceBlock(last.rec.provenance) },
		notAnalysed,
		findings
	};
}

/** The engine baseline in its one rendered form (§4): JSON with tabs, LF throughout, and a final newline. */
export function renderBaselineFile(s: BaselineSources): string {
	return `${JSON.stringify(baselineFileOf(s), null, '\t')}\n`;
}

/**
 * Clause 5's words (§6.5): where a baseline's text first differs from the one the records give (`want`), both read as
 * JSON. An identity it lists twice comes first ("listed twice"); then the first identity, by (rule, code), whose count
 * differs, then the first whose places do; then the first block that differs; otherwise its text alone, its form.
 */
export function firstDifference(have: string, want: string): string {
	const h = findingsIn(have);
	if (h === undefined) return 'it is not in its form';
	const seen = new Set<string>();
	for (const e of h.findings) {
		const id = JSON.stringify([e.rule, e.code]);
		if (seen.has(id)) return `${e.rule} \`${e.code}\` is listed twice; the records give one entry`;
		seen.add(id);
	}
	const w = findingsIn(want) ?? { raw: {}, findings: [] };
	return entryDifference(h.findings, w.findings) ?? blockDifference(h.raw, w.raw) ?? 'its text is not the one rendered form';
}

/** A findings entry of a baseline's text as clause 5 reads it: its identity as text, and its count and places as the text holds them. */
interface ListedFinding {
	readonly rule: string;
	readonly code: string;
	readonly count?: unknown;
	readonly at?: unknown;
}

/** The first identity, by (rule, code), whose count differs between two baselines' findings; then the first whose places do. */
function entryDifference(had: readonly ListedFinding[], given: readonly ListedFinding[]): string | undefined {
	const byId = (list: readonly ListedFinding[]): Map<string, ListedFinding> => new Map(list.map((e) => [JSON.stringify([e.rule, e.code]), e]));
	const h = byId(had);
	const g = byId(given);
	const ids = [...new Set([...h.keys(), ...g.keys()])].map((id) => JSON.parse(id) as [string, string]).sort(([r1, c1], [r2, c2]) => byCodePoint(r1, r2) || byCodePoint(c1, c2));
	for (const [rule, code] of ids) {
		const id = JSON.stringify([rule, code]);
		const n = h.get(id)?.count ?? 0;
		const m = g.get(id)?.count ?? 0;
		if (n !== m) return `${rule} \`${code}\`: the file holds ${JSON.stringify(n)}, the records give ${JSON.stringify(m)}`;
	}
	for (const [rule, code] of ids) {
		const id = JSON.stringify([rule, code]);
		if (canonicalJson(h.get(id)?.at) !== canonicalJson(g.get(id)?.at)) return `${rule} \`${code}\`: its places are not the records'`;
	}
	return undefined;
}

/** The first of the baseline's other blocks that differs between two baselines. */
function blockDifference(had: Readonly<Record<string, unknown>>, given: Readonly<Record<string, unknown>>): string | undefined {
	const block = (['approved', 'lastSweep', 'notAnalysed'] as const).find((b) => canonicalJson(had[b]) !== canonicalJson(given[b]));
	return block === undefined ? undefined : `its ${block} block is not the records'`;
}

/** A baseline's text read as JSON: the object, and its findings, each an object with its rule and code as text; or undefined. */
function findingsIn(text: string): { readonly raw: Readonly<Record<string, unknown>>; readonly findings: readonly ListedFinding[] } | undefined {
	let raw: unknown;
	try {
		raw = JSON.parse(text);
	} catch {
		return undefined;
	}
	if (!isJsonObject(raw) || !Array.isArray(raw.findings)) return undefined;
	const findings: unknown[] = raw.findings;
	return findings.every((e) => isJsonObject(e) && typeof e.rule === 'string' && typeof e.code === 'string') ? { raw, findings: findings as ListedFinding[] } : undefined;
}

/** The operations page's two markers (§6.6): the cycle lines of HEAD's tree's records stand between them, each marker a whole line. */
export const RECORDS_BEGIN = '<!-- recorded sweeps: begin -->';
export const RECORDS_END = '<!-- recorded sweeps: end -->';

/** A number of a record's outcome as its cycle line shows it: `?` where the record holds none. */
function shownNumber(v: unknown): string {
	return typeof v === 'number' ? String(v) : '?';
}

/**
 * A record's one line in §9 of the operations page (today's line), from its sweep.json and its folder's name alone, so
 * that the check computes it again (§3 `outcome`, which holds every number it shows; R4). A write's expired exceptions
 * are its pinned and marked entries together; its new findings count each marked site (F-31, F-42). One line, whatever
 * a field holds.
 */
export function cycleLine(folder: string, rec: SweepRecord): string {
	const o: Readonly<Record<string, unknown>> = isJsonObject(rec.outcome) ? rec.outcome : {};
	const pinned = o.expired;
	const marked = o.expiredMarked;
	const expired = typeof pinned === 'number' && typeof marked === 'number' ? String(pinned + marked) : '?';
	const outcome = rec.kind === 'first' ? 'the first engine baseline, BASE-001' : `${shownNumber(o.new)} new, ${shownNumber(o.fallen)} fallen, ${expired} expired`;
	const engine: Readonly<Record<string, unknown>> = isJsonObject(rec.provenance) && isJsonObject(rec.provenance.engine) ? rec.provenance.engine : {};
	const sonarjs = typeof engine.sonarjs === 'string' ? engine.sonarjs : '?';
	const line = `- ${rec.date}: [${folder}](sonar-cycles/${folder}/README.md), \`${rec.commit.slice(0, 8)}\`, SonarJS ${sonarjs}: ${shownNumber(o.listed)} files, ${shownNumber(o.analysed)} analysed, ${shownNumber(o.notAnalysed)} not (by rule); ${shownNumber(o.findings)} findings in ${shownNumber(o.files)} files; ${outcome}.`;
	return core.splitLines(line).join(' ');
}

/** The operations page read by lines around its region (§6.6): the lines up to the begin marker's, the lines between the markers, and the lines from the end marker's on. */
export interface PageRegion {
	readonly head: readonly string[];
	readonly lines: readonly string[];
	readonly tail: readonly string[];
}

/**
 * The operations page read by lines (§2's splitter, so CR LF reads as LF), around its region (§6.6; R6): the lines up to
 * the begin marker's, the lines between the markers, and the lines from the end marker's on. Undefined unless the page
 * holds exactly one begin marker line and one end marker line, the end after the begin: "its two markers are missing".
 */
export function pageRegion(page: string): PageRegion | undefined {
	const lines = core.splitLines(page);
	const begins = lines.flatMap((line, i) => (line === RECORDS_BEGIN ? [i] : []));
	const ends = lines.flatMap((line, i) => (line === RECORDS_END ? [i] : []));
	const [begin] = begins;
	const [end] = ends;
	if (begins.length !== 1 || ends.length !== 1 || begin === undefined || end === undefined || end < begin) return undefined;
	return { head: lines.slice(0, begin + 1), lines: lines.slice(begin + 1, end), tail: lines.slice(end) };
}

/** The page with its region recomputed (§6.6): the cycle lines of `tree`'s records, in record order, the page written LF. Undefined without its markers. */
export function renderPageRegion(page: string, tree: readonly FolderRecord[]): string | undefined {
	const region = pageRegion(page);
	return region === undefined ? undefined : pageWithRecords(region, tree);
}

/** A page's region (`pageRegion`'s) with its lines recomputed (§6.6): the cycle lines of `tree`'s records, in record order, the page written LF. `--fit` writes into the region it checked. */
export function pageWithRecords(region: PageRegion, tree: readonly FolderRecord[]): string {
	const lines = [...tree].sort(recordOrder).map((t) => cycleLine(t.folder, t.rec));
	return [...region.head, ...lines, ...region.tail].join('\n');
}

// ── EXPIRED and the register rules (Design F §5.3, §6.7) ───────────────────────────────────────────────────────────

/** An expired item's order (R15): by (entry, path, key, code, expiry). */
function byItem(a: ExpiredItem, b: ExpiredItem): number {
	return byCodePoint(a.entry, b.entry) || byCodePoint(a.path, b.path) || byCodePoint(a.key, b.key) || byCodePoint(a.code, b.code) || byCodePoint(a.expiry, b.expiry);
}

/**
 * EXPIRED (§5.3), at a `--write` on the sweep's `date`: each pinned entry of the register whose expiry has passed
 * (S5's reading, `hasPassed`: an expiry date before the sweep's date), as its whole pin, its `named` the entry's own
 * `findings`. No carry-forward: §3's N* reads every version's items.
 */
export function expiredOf(register: Register, date: string): ExpiredItem[] {
	const out: ExpiredItem[] = [];
	for (const e of register.exceptions) {
		const p = e.pinned;
		const expiry = e.term.expiry;
		if (p === undefined || expiry === undefined || !hasPassed(expiry, date)) continue;
		out.push({ entry: e.id, ruling: e.approval.ruling, path: p.path, key: e.rule.key, code: core.withoutWhiteSpace(p.code), expiry, named: p.findings });
	}
	out.sort(byItem);
	return out;
}

/**
 * EXPIRED MARKED (§5.3; F-31, F-42), at a `--write` on the sweep's `date`: each marked entry whose expiry has passed, by
 * file, with its sites there, the markers S5's scan of the scope finds citing it. Each site is a new finding.
 */
export function expiredMarkedOf(register: Register, markers: readonly Marker[], date: string): ExpiredMarked[] {
	const out: ExpiredMarked[] = [];
	for (const e of register.exceptions) {
		const expiry = e.term.expiry;
		if (e.pinned !== undefined || expiry === undefined || !hasPassed(expiry, date)) continue;
		const sites = new Map<string, number>();
		for (const m of markers) if (m.id === e.id) sites.set(m.path, (sites.get(m.path) ?? 0) + 1);
		for (const [path, n] of sites) out.push({ entry: e.id, path, sites: n });
	}
	out.sort((a, b) => byCodePoint(a.entry, b.entry) || byCodePoint(a.path, b.path));
	return out;
}

/** An expired item, with the folder of a record that lists it. */
interface Listed {
	readonly folder: string;
	readonly item: ExpiredItem;
}

/** Every expired item of `versions`, by its entry's id, each with its record's folder, the records in their order (R7: the earliest names it). */
function listedById(versions: readonly FolderRecord[]): Map<string, Listed[]> {
	const out = new Map<string, Listed[]>();
	for (const v of [...versions].sort(recordOrder)) {
		for (const item of v.rec.expired) out.set(item.entry, [...(out.get(item.entry) ?? []), { folder: v.folder, item }]);
	}
	return out;
}

/** R-EXP's red for one pinned entry whose id a proper version has expired, in its form (§5.3), or undefined when the entry is one of its items, naming no more. */
function expiredPinProblem(e: Entry, p: Pinned, items: readonly Listed[], exists: (path: string) => boolean, nextId: () => string): string | undefined {
	const id = identityKeyOf(e.rule.key, p.code);
	const pin = (x: ExpiredItem): boolean => x.ruling === e.approval.ruling && identityKeyOf(x.key, x.code) === id && x.expiry === e.term.expiry;
	const same = items.filter(({ item }) => pin(item) && item.path === p.path);
	if (same.length > 0) {
		const most = Math.max(...same.map(({ item }) => item.named));
		const by = same.find(({ item }) => item.named === most);
		if (p.findings <= most || by === undefined) return undefined;
		return `${e.id} names ${p.findings}; ${by.folder} expired it naming ${most}: an expired entry's count never rises (lower it back, or remove it)`;
	}
	const moved = items.find(({ item }) => pin(item));
	if (moved !== undefined && !exists(moved.item.path)) {
		return `${e.id} was expired by ${moved.folder} as ${moved.item.path}; the entry now names ${p.path} (its file moved after that record): put the record's path back, or remove the entry (limit 11)`;
	}
	const renewed = items.find(({ item }) => item.path === p.path && identityKeyOf(item.key, item.code) === id);
	if (renewed !== undefined) {
		return `${e.id} was expired by ${renewed.folder} (expiry ${renewed.item.expiry}, ${renewed.item.ruling}): an expired pin is not renewed or re-filed, and its finding is not pinned again (limit 11): put it back as that record gives it, or remove it`;
	}
	const [first] = items;
	if (first === undefined) return undefined;
	return `${e.id} was expired by ${first.folder} as ${first.item.path} \`${first.item.code}\`: an id a record has expired never pins another site: put it back as that record gives it, or remove it; a new pin takes ${nextId()}, and a ruling that approves it`;
}

/**
 * R-EXP (§5.3; clause 7, once a proper version exists): a PINNED entry whose id some proper version lists in `expired`
 * is, in the register, one of those items (its ruling, path, rule, code and expiry), and names no more findings than
 * that item's largest `named`; a MARKED entry under such an id is red too. Each red names the earliest record (by
 * startedAt, then folder) that lists the item it describes (R7), the fourth form the earliest that lists it at its
 * largest `named`, the M its words give (F:L363), and a way out. `exists`: whether a file stands in the work tree at a
 * path. `nextId`: the id a way out prints (F:L329), called once by each red that prints one, in the reds' order, each
 * call the next id (Design F 8.3 §5.3, Appendix K's 5).
 */
export function rExpProblems(versions: readonly FolderRecord[], register: Register, exists: (path: string) => boolean, nextId: () => string): string[] {
	const listed = listedById(versions);
	const out: string[] = [];
	for (const e of register.exceptions) {
		const items = listed.get(e.id);
		if (items === undefined) continue;
		if (e.pinned === undefined) {
			out.push(`${e.id}: an id a pin's record has expired takes no new exception: renumber the entry and its markers (--next-id), under a ruling that approves the new id (${nextId()})`);
			continue;
		}
		const red = expiredPinProblem(e, e.pinned, items, exists, nextId);
		if (red !== undefined) out.push(red);
	}
	return out;
}

// ── The next exception id (Design F §5.3, F:L324-333; the build plan's R18 and Q7) ──────────────────────────────────

/**
 * §5.3's one question of the register's history, for the next id and for the reused number alike (Design F 8.4): each
 * commit of HEAD's history that changed the register, and every merge, each with its parents rewritten to the
 * register's history, as `git rev-list --full-history --parents HEAD -- docs/operations/sonar-exceptions.json` lists
 * them, newest first, so that a side line's versions count (F:L325-326), never git's default simplification, and a
 * version can be set beside its parents' (where an id left the register). At ee4ee1d8 it lists 75 commits, 11 without
 * --parents: the merges are the cost of reading where an id left.
 */
export const REGISTER_HISTORY_ARGS: readonly string[] = Object.freeze(['rev-list', '--full-history', '--parents', 'HEAD', '--', REGISTER_FILE]);

/** Why there is no next id (R18): every id S5's form takes, EXC- and three digits, has been used. --next-id refuses with its words, and R-EXP's ways out print them. */
export class NoIdLeft extends Error {
	constructor() {
		super("no exception id is left: EXC-999 has been used, and S5's id form is EXC- and three digits; a wider form is its own package");
		this.name = 'NoIdLeft';
	}
}

/**
 * Why --next-id reads no id from the work tree's register though it parses (§5.3; the build's reading, Appendix L): it
 * does not read as a register (`registerIds`). Read as holding no id, it would not fail closed (the lead's answers-8,
 * reading 2); unlike a version in HEAD's history, the work tree can be put right. --next-id refuses with its words, as
 * it refuses a register that does not parse.
 */
export class NotARegister extends Error {
	constructor() {
		super(`${REGISTER_FILE} cannot be read (it does not read as a register: an object whose exceptions are a list of objects, each with a text id), and --next-id reads the ids it holds: put it right, then --next-id`);
		this.name = 'NotARegister';
	}
}

/**
 * A version of the register's entries' ids, in its order, where it reads as a register (Design F 8.4 §5.3): a JSON
 * object whose `exceptions` is a list of objects, each with a text id; undefined where it does not (not JSON, or any
 * entry that is no object with a text id). The one reading of a version, which --next-id's count and the reused
 * number's check both take.
 */
function registerIds(version: unknown): string[] | undefined {
	if (!isJsonObject(version) || !Array.isArray(version.exceptions)) return undefined;
	const ids: string[] = [];
	for (const e of version.exceptions as readonly unknown[]) {
		if (!isJsonObject(e) || typeof e.id !== 'string') return undefined;
		ids.push(e.id);
	}
	return ids;
}

/**
 * The work tree's register's ids, for --next-id's count (§5.3): its entries' ids, where it reads as a register
 * (`registerIds`, the one reading of a version); NotARegister where it does not, which --next-id refuses before it
 * reads HEAD's records (the build's reading, Appendix L). R-EXP's ways out read only a register S5's form holds.
 */
export function workTreeIds(register: unknown): string[] {
	const ids = registerIds(register);
	if (ids === undefined) throw new NotARegister();
	return ids;
}

/** EXC- and three digits, wherever a text holds them. */
const RAW_ID = /EXC-\d{3}/g;

/**
 * The ids --next-id counts in a version of the register (Design F 8.4 §5.3; the lead's answers-8, reading 2): its
 * entries' ids where it reads as a register (`registerIds`); where it does not, every EXC- and three digits its text
 * holds, a superset of the ids it held, so that no id only such a version held is handed out again.
 */
function countedIds(version: unknown, text: string): string[] {
	return registerIds(version) ?? text.match(RAW_ID) ?? [];
}

/** The ids a record lists in `expired` and in `expiredMarked`, which a record of schema `/1` may leave out. */
function idsListedBy(rec: SweepRecord): string[] {
	const marked = (rec.expiredMarked as readonly ExpiredMarked[] | undefined) ?? [];
	return [...rec.expired.map((x) => x.entry), ...marked.map((x) => x.entry)];
}

/** The number of the last id S5's form takes, EXC-999 (R18). */
const LAST_ID_NUMBER = 999;

/** The id S5's form writes for the number `n` (§5.3): EXC- and three digits. Past EXC-999 there is none (R18): NoIdLeft. */
function idNumbered(n: number): string {
	if (n > LAST_ID_NUMBER) throw new NoIdLeft();
	return `EXC-${String(n).padStart(3, '0')}`;
}

/**
 * The next exception id's number (§5.3), pure: one more than the highest id that `register` holds, that any of
 * `versionIds` (the ids --next-id counts in each of the register's versions in HEAD's history: `countedIds`) holds, or
 * that any of `records` lists in `expired` or in `expiredMarked` (E6-7, E7-3); 1 where none is. Each id is read by S5's
 * id form, `ID`, its one definition. Past 999 as well: `idNumbered` refuses it.
 */
function nextIdNumber(register: unknown, records: readonly SweepRecord[], versionIds: readonly (readonly string[])[]): number {
	let highest = 0;
	for (const id of [...workTreeIds(register), ...versionIds.flat(), ...records.flatMap((r) => idsListedBy(r))]) {
		if (ID.test(id)) highest = Math.max(highest, Number(id.slice('EXC-'.length)));
	}
	return highest + 1;
}

/**
 * The next exception id (§5.3), pure: `nextIdNumber`'s over the register, the records and the register's `versions`
 * (each a parsed version, its text its JSON's), written EXC- and three digits; EXC-001 where none is. So one line never
 * hands out an id twice, not even one an entry held and lost before its term. Past EXC-999 there is none (R18):
 * NoIdLeft.
 */
export function nextIdFrom(register: unknown, records: readonly SweepRecord[], versions: readonly unknown[]): string {
	return idNumbered(
		nextIdNumber(
			register,
			records,
			versions.map((v) => countedIds(v, v === undefined ? '' : JSON.stringify(v)))
		)
	);
}

/** One commit of the register's history (REGISTER_HISTORY_ARGS): the commit, its parents there, and its version's text, undefined where that commit holds no register (one that removed it). */
interface RegisterVersion {
	readonly commit: string;
	readonly parents: readonly string[];
	readonly text: string | undefined;
}

/**
 * The register's history, read when first asked and then kept: each commit REGISTER_HISTORY_ARGS lists, with its
 * parents, and its version's text as `git cat-file blob <commit>:./docs/operations/sonar-exceptions.json` gives it
 * (through the status wrapper). One reading in a run of the CONTROL, which --next-id's count and the reused number's
 * check share, so that each question goes to git once (ENV-2).
 */
function registerHistoryOf(port: GitPort): () => readonly RegisterVersion[] {
	let read: readonly RegisterVersion[] | undefined;
	return () => {
		read ??= answerLines(port.out(REGISTER_HISTORY_ARGS)).map((line) => {
			const [commit = '', ...parents] = line.split(' ');
			const answer = port.status(['cat-file', 'blob', `${commit}:./${REGISTER_FILE}`]);
			return { commit, parents, text: answer.status === 0 ? answer.out : undefined };
		});
		return read;
	};
}

/**
 * `--next-id`'s answer (§5.3), its one function, which R-EXP's ways out print too: `nextIdFrom`'s count over the
 * register as `register` holds it, every version of it in HEAD's history (`countedIds`), and the record of every proper
 * version of `reading`. Throws NoIdLeft past EXC-999 (R18).
 */
export function nextIdOf(port: GitPort, register: unknown, reading: Reading): string {
	return idNumbered(nextIdNumberOf(registerHistoryOf(port), register, reading));
}

/** `nextIdOf`'s number, over the register's history `history`, before `idNumbered` writes it or refuses it past EXC-999: R-EXP's ways out count on from it (Design F 8.3 §5.3, Appendix K's 5). */
function nextIdNumberOf(history: () => readonly RegisterVersion[], register: unknown, reading: Reading): number {
	return nextIdNumber(
		register,
		reading.proper().map((v) => v.rec),
		history().map((v) => (v.text === undefined ? [] : countedIds(jsonOf(v.text), v.text)))
	);
}

/** What every reused-number red says before its way out (Design F 8.4 §5.3). */
const REUSED_WAY = 'a reused number needs a new ruling:';

/**
 * The reused number (§5.3; Design F 8.4, O1 in the option's words): an entry whose id has left the register is red
 * until it cites a ruling whose heading the decision register held at no commit where its id left. An id leaves at a
 * commit of the register's history whose version lacks it while a parent's version held it; a version that does not
 * read as a register (`registerIds`) holds no id as the version an id leaves at, so every id its parents held leaves
 * there, and holds the ids its raw text holds as a parent's version, by --next-id's reading (`countedIds`, one
 * definition), so that an id it held leaves where a later version drops it (version 8.5, the lead's ruling Q4: fail
 * closed both ways); a merge that keeps an id one parent lacks takes nothing out. The decision register is read at each
 * such commit (`git cat-file`), and its
 * headings by the approval check's reader (`rulingsOf`, one definition); where it cannot be read, the entry is red
 * whatever it cites. Each red names the latest such commit (rev-list's first) where the cited ruling was held or the
 * decision register cannot be read. An id a proper version lists in `expired` is R-EXP's alone (E6-7: the skip, read by
 * R-EXP's own function, `listedById`); one a record lists in `expiredMarked` alone is judged here. The history is read only while the register holds an entry
 * this check judges, so a register with none asks git nothing (the real tree's cost).
 */
function reusedNumberProblems(port: GitPort, history: () => readonly RegisterVersion[], register: Register, reading: Reading): string[] {
	const skipped = listedById(reading.proper());
	const judged = register.exceptions.filter((e) => !skipped.has(e.id));
	if (judged.length === 0) return [];
	const versions = history();
	const held = new Map(versions.map((v) => [v.commit, new Set(registerIds(jsonOf(v.text)) ?? [])] as const));
	const heldBefore = new Map(versions.map((v) => [v.commit, new Set(v.text === undefined ? [] : countedIds(jsonOf(v.text), v.text))] as const));
	const rulingsAt = new Map<string, ReadonlySet<string> | undefined>();
	const rulingsHeldAt = (commit: string): ReadonlySet<string> | undefined => {
		if (!rulingsAt.has(commit)) {
			const answer = port.status(['cat-file', 'blob', `${commit}:./${RULINGS_FILE}`]);
			rulingsAt.set(commit, answer.status === 0 ? new Set(rulingsOf(answer.out).keys()) : undefined);
		}
		return rulingsAt.get(commit);
	};
	const out: string[] = [];
	for (const e of judged) {
		const left = versions.filter((v) => !(held.get(v.commit)?.has(e.id) ?? false) && v.parents.some((p) => heldBefore.get(p)?.has(e.id) ?? false));
		for (const v of left) {
			const rulings = rulingsHeldAt(v.commit);
			if (rulings === undefined) {
				out.push(`REGISTER: ${e.id} left the register at ${short(v.commit)}, where the decision register cannot be read: ${REUSED_WAY} take --next-id's id under a ruling that approves it`);
				break;
			}
			if (rulings.has(e.approval.ruling)) {
				out.push(`REGISTER: ${e.id} left the register at ${short(v.commit)}, and its ruling ${e.approval.ruling} was filed by then: ${REUSED_WAY} cite a ruling filed after it left that approves its line, or take --next-id's id under a ruling that approves it`);
				break;
			}
		}
	}
	return out;
}

/** Every entry id some record lists in `expired`. */
function expiredIds(records: readonly SweepRecord[]): Set<string> {
	return new Set(records.flatMap((r) => r.expired.map((x) => x.entry)));
}

/** A running pinned entry (§5.3: its id no record lists in `expired`), with its identity. */
interface RunningPin {
	readonly id: string;
	readonly pinned: Pinned;
	readonly identity: IdentityKey;
	readonly rule: string;
	readonly code: string;
}

/** The register's running pinned entries, in its order. */
function runningPins(records: readonly SweepRecord[], register: Register): RunningPin[] {
	const listed = expiredIds(records);
	return register.exceptions.flatMap((e) => {
		const p = e.pinned;
		if (p === undefined || listed.has(e.id)) return [];
		return [{ id: e.id, pinned: p, identity: identityKeyOf(e.rule.key, p.code), ...core.identityOf(e.rule.key, p.code) }];
	});
}

/** Running pins grouped by `keyOf`, the groups in (rule, code) order and then by key: each group's pins, in the register's order. */
function pinsBy(pins: readonly RunningPin[], keyOf: (p: RunningPin) => string): RunningPin[][] {
	const groups = new Map<string, RunningPin[]>();
	for (const p of pins) groups.set(keyOf(p), [...(groups.get(keyOf(p)) ?? []), p]);
	const ordered = [...groups.entries()].sort(([ka, [a]], [kb, [b]]) => byCodePoint(a?.rule ?? '', b?.rule ?? '') || byCodePoint(a?.code ?? '', b?.code ?? '') || byCodePoint(ka, kb));
	return ordered.map(([, group]) => group);
}

/**
 * R-RUN (§5.3; clause 7, once a proper version exists): for each identity some running pinned entry names, what the
 * running entries name of it is no more than the approved record (BASE-001) found of it, less the records' EXPIRED
 * COUNT of it, never below 0. While APPROVED is red (no approved record), R-RUN waits for the ruling.
 */
export function rRunProblems(records: readonly SweepRecord[], register: Register, approved: SweepRecord | undefined): string[] {
	if (approved === undefined) return [];
	const found = presentOf(approved);
	const expired = expiredCount(records);
	const out: string[] = [];
	for (const group of pinsBy(runningPins(records, register), (p) => p.identity)) {
		const [one] = group;
		if (one === undefined) continue;
		const named = group.reduce((n, p) => n + p.pinned.findings, 0);
		const f = found.get(one.identity) ?? 0;
		const m = expired.get(one.identity) ?? 0;
		const room = Math.max(0, f - m);
		if (named > room) {
			out.push(
				`${one.rule} \`${one.code}\`: the running pins ${group.map((p) => p.id).join(', ')} pin ${named} finding(s); BASE-001 found ${f}, and the records have expired ${m} of them, so at most ${room} can be pinned: each finding BASE-001 found is pinned once at most (lower or remove a running pin)`
			);
		}
	}
	return out;
}

/**
 * THE NOTES (§5.3): what a sweep leaves the running pinned entries, for its report and the monthly banner, failing
 * nothing. Each entry naming more findings of its identity in its file than the sweep (`rec`) found or kept there (a
 * count raised by mistake, E5-2); each identity the new baseline (`held`) holds fewer of than its running entries name
 * (limit 13: its finding is new early); and two or more running entries that together name more of their identity in
 * one file than the sweep found there, each of them named (B6-10). `records`: every proper version's, with the sweep's.
 */
export function runningNotes(records: readonly SweepRecord[], register: Register, held: ReadonlyMap<IdentityKey, number>, rec: SweepRecord): string[] {
	const pins = runningPins(records, register);
	const found = foundIn(rec);
	return [...entryNotes(pins, found), ...identityNotes(pins, held), ...fileNotes(pins, found)];
}

/** What a sweep's record found or kept of a running pin's identity in its pinned file. */
function foundIn(rec: SweepRecord): (p: RunningPin) => number {
	const here = new Map<string, number>();
	const add = (path: string, id: IdentityKey, n: number): void => {
		const at = JSON.stringify([path, id]);
		here.set(at, (here.get(at) ?? 0) + n);
	};
	for (const e of rec.found) for (const a of e.at) add(a.path, identityKeyOf(e.rule, e.code), 1);
	for (const k of rec.kept) add(k.path, identityKeyOf(k.key, k.code), k.count);
	return (p) => here.get(JSON.stringify([p.pinned.path, p.identity])) ?? 0;
}

/** How many findings a group of running pins names together. */
function namedBy(group: readonly RunningPin[]): number {
	return group.reduce((n, p) => n + p.pinned.findings, 0);
}

/** THE NOTES' first kind: each entry naming more findings of its identity in its file than the sweep found there (E5-2). */
function entryNotes(pins: readonly RunningPin[], found: (p: RunningPin) => number): string[] {
	return pins.filter((p) => p.pinned.findings > found(p)).map((p) => `${p.id} names ${p.pinned.findings} finding(s) of ${p.rule} \`${p.code}\` in ${p.pinned.path}; this sweep found ${found(p)} there`);
}

/** THE NOTES' second kind: each identity the new baseline holds fewer of than its running entries name (limit 13). */
function identityNotes(pins: readonly RunningPin[], held: ReadonlyMap<IdentityKey, number>): string[] {
	const out: string[] = [];
	for (const group of pinsBy(pins, (p) => p.identity)) {
		const [one] = group;
		const h = one === undefined ? 0 : (held.get(one.identity) ?? 0);
		if (one !== undefined && namedBy(group) > h) out.push(`${group.map((p) => p.id).join(', ')} pin ${namedBy(group)} finding(s) of ${one.rule} \`${one.code}\`; the baseline now holds ${h}: new early (limit 13)`);
	}
	return out;
}

/** THE NOTES' third kind: two or more running entries that together name more of their identity in one file than the sweep found there (B6-10). */
function fileNotes(pins: readonly RunningPin[], found: (p: RunningPin) => number): string[] {
	const out: string[] = [];
	for (const group of pinsBy(pins, (p) => JSON.stringify([p.pinned.path, p.identity]))) {
		const [one] = group;
		if (one !== undefined && group.length > 1 && namedBy(group) > found(one)) {
			out.push(`${group.map((p) => p.id).join('+')} name ${namedBy(group)} finding(s) of ${one.rule} \`${one.code}\` in ${one.pinned.path} together; this sweep found ${found(one)} there`);
		}
	}
	return out;
}

// ── Design F's history on git: the pinned query, its answer read in order, the batch reader, the trees, one reading of
// the records, the states, and the environment the check refuses (Design F §3 READING, §5.1, §5.2, §6) ────────────────
//
// Every question goes to git through a GitPort (census.ts). The CONTROL and the sweep pass the production wrappers, each
// call `-C <root> --no-optional-locks --no-replace-objects` in git's environment for the tooling (ENV-5), wrapped in
// `answeringOnce` (ENV-2); a reading also asks each of its own questions once, whatever its port.

/** Where the reader expects the JPWB root below the repository's top: `git rev-parse --show-prefix` must give it (§6). runner-core's, one definition (R2). */
export const JPWB_PREFIX: string = core.JPWB_PREFIX;

/**
 * §6's one question of the history, exactly (F:L573-577): every file any commit in HEAD's history added under the records
 * folder, or turned into a regular file, with its blob, its new mode and its path from the JPWB root, each commit's
 * entries after a header of 0x01 and its 40 hex digits. Never `--first-parent`, and never `-m`. The CONTROL pins it, its
 * arguments compared, since no fixture can tell `--full-history` missing beside `--diff-merges=first-parent`
 * (F:L585-586).
 */
export const HISTORY_QUERY_ARGS: readonly string[] = Object.freeze([
	'-c',
	'log.follow=false',
	'log',
	'--no-show-signature',
	'--no-color',
	'--full-history',
	'--diff-merges=first-parent',
	'--root',
	'--no-renames',
	'--diff-filter=AT',
	'--relative',
	'-z',
	'--raw',
	'--no-abbrev',
	'--format=%x01%H',
	'HEAD',
	'--',
	RECORDS_DIR
]);

/**
 * The query's arguments: §6's (`HISTORY_QUERY_ARGS`), or §5.1's form for `--first`, which asks the same of every ref and
 * of each stash entry's commit (`git stash list --format=%H`) in place of HEAD: `--all` walks only the stash's top
 * entry (R5-10).
 */
export function historyQueryArgs(form?: { readonly all: true; readonly stash: readonly string[] }): string[] {
	if (form === undefined) return [...HISTORY_QUERY_ARGS];
	const head = HISTORY_QUERY_ARGS.indexOf('HEAD');
	return [...HISTORY_QUERY_ARGS.slice(0, head), '--all', ...form.stash, ...HISTORY_QUERY_ARGS.slice(head + 1)];
}

/** The oldest git measured to answer every command here as §6 says (R7-5: 2.39.2, 2.45.2 and 2.47.1 answered byte for byte as 2.53.0 does); the toolchain matrix's git row checks it too. */
export const GIT_FLOOR = '2.39';

/** git's answer for the history, a blob or a tree is not one the reader can read: an error that stops the check, naming what (§3 READING; ENV-1). */
export class ReadError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'ReadError';
	}
}

/** One file the history's answer lists (§6): the commit that added it, its blob, its new mode and its path from the JPWB root. */
export interface Addition {
	readonly commit: string;
	readonly blob: string;
	readonly mode: string;
	readonly path: string;
}

/** The bytes git writes as `-z`'s terminator, as a header's first byte, as a line's end and before a listed path. */
const NUL = 0;
const SOH = 1;
const LF = 10;
const TAB = 9;
/** A commit's or a blob's id: 40 hex digits (§6). */
const OBJECT_ID = /^[0-9a-f]{40}$/;
/** An entry's meta as `--raw --no-abbrev` writes it: `:<old mode> <new mode> <old id> <new id> <status>`. */
const RAW_META = /^:([0-7]{6}) ([0-7]{6}) ([0-9a-f]{40}) ([0-9a-f]{40}) ([A-Z])$/;
/** A regular file's two modes (§3, §6): an entry of any other (a folder, a symlink, a gitlink) is never a record's file. */
const REGULAR_MODES: ReadonlySet<string> = new Set(['100644', '100755']);
/** The four files of a record folder (§3). */
const RECORD_FILES: ReadonlySet<string> = new Set(RECORD_NAMES);

/** One decoder for the paths of git's answers (the history's and the trees'; `-z` never quotes them): each path taken whole, an invalid sequence read as U+FFFD, a leading U+FEFF kept. */
const PATHS = new TextDecoder('utf-8', { ignoreBOM: true });

/** A path's bytes, as git writes them, as text (`PATHS`). */
function pathText(bytes: Uint8Array): string {
	return PATHS.decode(bytes);
}

/** `bytes` split at each NUL, the piece after the last NUL included (empty when they end with one). */
function splitAtNul(bytes: Uint8Array): Uint8Array[] {
	const pieces: Uint8Array[] = [];
	let from = 0;
	for (let at = bytes.indexOf(NUL); at !== -1; at = bytes.indexOf(NUL, from)) {
		pieces.push(bytes.subarray(from, at));
		from = at + 1;
	}
	pieces.push(bytes.subarray(from));
	return pieces;
}

/** A header's or an entry's token without the LFs git writes before it (after a header's NUL, before its first entry: R5-7); never a path's. */
function withoutLeadingLf(token: Uint8Array): Uint8Array {
	let at = 0;
	while (at < token.length && token[at] === LF) at++;
	return token.subarray(at);
}

/** The ReadError of an answer to §6's query that is not in its form. */
function queryFormError(detail: string): ReadError {
	return new ReadError(`the history query's answer is not in its form: ${detail}`);
}

/** A header's commit: its 40 hex digits after 0x01. */
function headerCommit(token: Uint8Array): string {
	const commit = pathText(token.subarray(1));
	if (!OBJECT_ID.test(commit)) throw queryFormError('a header that names no commit');
	return commit;
}

/** An entry, read under the header before it, with the path after it: an addition when its new mode is a regular file's. */
function entryOf(token: Uint8Array, commit: string | undefined, path: Uint8Array | undefined): Addition | undefined {
	const meta = RAW_META.exec(pathText(token));
	if (meta === null) throw queryFormError('a token that is neither a header nor an entry');
	if (commit === undefined) throw queryFormError('an entry before any header');
	if (path === undefined) throw queryFormError('an entry without its path');
	const mode = meta[2] ?? '';
	return REGULAR_MODES.has(mode) ? { commit, blob: meta[4] ?? '', mode, path: pathText(path) } : undefined;
}

/**
 * §6's query's answer read in order, byte by byte as git writes it: for each commit that lists something, 0x01, its 40
 * hex digits and NUL, an LF before its first entry, then each entry `:meta NUL path NUL` (a commit that lists nothing
 * prints nothing: R5-7). Each entry is read under the header before it; each path is taken whole, whatever bytes it
 * holds (0x01 and LF too); an entry is an addition only when its new mode is a regular file's. An answer in any other
 * form is a ReadError: never split at 0x01, which a path may hold (RDG-10).
 */
export function parseAdditions(out: Uint8Array): Addition[] {
	if (out.length > 0 && out.at(-1) !== NUL) throw queryFormError('an answer cut short (it does not end with NUL)');
	const tokens = splitAtNul(out).slice(0, -1);
	const additions: Addition[] = [];
	let commit: string | undefined;
	for (let i = 0; i < tokens.length; i++) {
		const token = withoutLeadingLf(tokens[i] as Uint8Array);
		if (token[0] === SOH) {
			commit = headerCommit(token);
		} else {
			const addition = entryOf(token, commit, tokens[i + 1]);
			if (addition !== undefined) additions.push(addition);
			i++;
		}
	}
	return additions;
}

/** A blob's header in git's batch answer: `<oid> blob <size>`. */
const BLOB_HEADER = /^([0-9a-f]{40}) blob (\d+)$/;

/** A blob's bytes decoded as UTF-8, strictly, a leading BOM kept so that it does not parse (R11): its text, or undefined where they are not UTF-8 (no evidence, never a read error: §3 READING). */
function strictText(bytes: Uint8Array): string | undefined {
	try {
		return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
	} catch {
		return undefined;
	}
}

/**
 * §3 READING: each of `oids`, asked once, through `git cat-file --batch` (`port.bytes`: its input on stdin, its answer as
 * bytes with no fixed cap, R5-2), split by the sizes git gives, then each decoded as UTF-8 strictly: its text, or
 * undefined for a blob that is not UTF-8. git's answer for each must be `<that oid> blob <size>`, that many bytes and an
 * LF; any other (missing, another blob's or another type's, a short read, no answer) is a ReadError naming the blob
 * (ENV-1). `lossy`, where it is given, takes the text of each blob that is not UTF-8, decoded as git's paths are (an
 * invalid sequence read as U+FFFD, ASCII kept), for clause 7's guard, which reads such a file still (the build plan's R8);
 * and `raw`, where it is given, such a blob's own bytes, which --redact keeps where it rewrites one (Design F §5.5).
 */
export function readBlobs(port: GitPort, oids: readonly string[], lossy?: Map<string, string>, raw?: Map<string, Uint8Array>): Map<string, string | undefined> {
	const asked = [...new Set(oids)];
	const texts = new Map<string, string | undefined>();
	if (asked.length === 0) return texts;
	const answer = port.bytes(['cat-file', '--batch'], asked.map((oid) => `${oid}\n`).join(''));
	let at = 0;
	for (const oid of asked) {
		const lf = answer.indexOf(LF, at);
		if (lf === -1) throw new ReadError(`git cat-file --batch gave no answer for the blob ${oid}`);
		const header = pathText(answer.subarray(at, lf));
		const m = BLOB_HEADER.exec(header);
		if (m?.[1] !== oid) throw new ReadError(`git cannot give the blob ${oid}: it answered "${header}"`);
		const end = lf + 1 + Number(m[2]);
		if (answer[end] !== LF) throw new ReadError(`a short read of the blob ${oid}: git gave fewer than its ${m[2]} bytes`);
		texts.set(oid, strictText(answer.subarray(lf + 1, end)));
		if (texts.get(oid) === undefined) lossy?.set(oid, pathText(answer.subarray(lf + 1, end)));
		if (texts.get(oid) === undefined) raw?.set(oid, Uint8Array.from(answer.subarray(lf + 1, end)));
		at = end + 1;
	}
	return texts;
}

/** One entry of a tree or of the index: its mode, its type (`blob`, `tree` or `commit`), its id and its path from the JPWB root. */
export interface TreeEntry {
	readonly mode: string;
	readonly type: string;
	readonly oid: string;
	readonly path: string;
}

/** An `ls-tree -z` entry's head: `<mode> SP <type> SP <oid>`, before its TAB and path. */
const TREE_HEAD = /^([0-7]{6}) (blob|tree|commit) ([0-9a-f]{40})$/;
/** An `ls-files -s -z` entry's head: `<mode> SP <oid> SP <stage>`. */
const INDEX_HEAD = /^([0-7]{6}) ([0-9a-f]{40}) ([0-3])$/;

/** git's `-z` list of entries, each `<head> TAB <path> NUL`, read as bytes: each head by `read`, each path whole by the one path decoder. Any other form is a ReadError naming the command. */
function listedEntries(out: Uint8Array, command: string, read: (head: string) => Omit<TreeEntry, 'path'> | undefined): TreeEntry[] {
	if (out.length > 0 && out.at(-1) !== NUL) throw new ReadError(`the answer of ${command} is not in its form: it does not end with NUL`);
	const entries: TreeEntry[] = [];
	for (const token of splitAtNul(out).slice(0, -1)) {
		const tab = token.indexOf(TAB);
		const head = tab === -1 ? undefined : read(pathText(token.subarray(0, tab)));
		if (head === undefined) throw new ReadError(`the answer of ${command} is not in its form: ${JSON.stringify(pathText(token))}`);
		entries.push({ ...head, path: pathText(token.subarray(tab + 1)) });
	}
	return entries;
}

/**
 * A tree's entries under the records folder (§6), each with its mode, type, id and path, read as bytes and never strictly
 * decoded: every file of HEAD's tree (or any tree-ish's), `git ls-tree -r -z <treeish> -- docs/operations/sonar-cycles`;
 * or, given a folder, its own entries at a candidate, `git ls-tree -z <commit> -- docs/operations/sonar-cycles/<folder>/`
 * (no `-r`: a sub-folder is an entry of type `tree`).
 */
export function treeEntries(port: GitPort, treeish: string, folder?: string): TreeEntry[] {
	const args = folder === undefined ? ['ls-tree', '-r', '-z', treeish, '--', RECORDS_DIR] : ['ls-tree', '-z', treeish, '--', `${RECORDS_DIR}/${folder}/`];
	return listedEntries(port.bytes(args), `git ${args.join(' ')}`, (head) => {
		const m = TREE_HEAD.exec(head);
		return m === null ? undefined : { mode: m[1] ?? '', type: m[2] ?? '', oid: m[3] ?? '' };
	});
}

/** The index's entries under the records folder (for `--fit`, which reads what it staged): `git ls-files -s -z -- docs/operations/sonar-cycles`, a gitlink of type `commit`, every other of type `blob`; an unmerged path is listed once per stage, as git lists it. */
export function indexEntries(port: GitPort): TreeEntry[] {
	const args = ['ls-files', '-s', '-z', '--', RECORDS_DIR];
	return listedEntries(port.bytes(args), `git ${args.join(' ')}`, (head) => {
		const m = INDEX_HEAD.exec(head);
		if (m === null) return undefined;
		const mode = m[1] ?? '';
		return { mode, type: mode === '160000' ? 'commit' : 'blob', oid: m[2] ?? '' };
	});
}

/** Whether an entry is a regular file (§3, §6). */
function isRegular(e: TreeEntry): boolean {
	return REGULAR_MODES.has(e.mode);
}

/**
 * A record VERSION (§3): a `sweep.json` blob at `docs/operations/sonar-cycles/<one folder>/sweep.json` that a commit in
 * HEAD's history added as a regular file. `adders`: the commits that added it there, newest first; `rec`: its record,
 * parsed, or undefined where it does not parse (it is not UTF-8, read strictly, or not JSON); `why`: why it is not
 * proper, or undefined when it is.
 */
export interface RecordVersion {
	readonly folder: string;
	readonly blob: string;
	readonly adders: readonly string[];
	readonly rec: unknown;
	readonly why: string | undefined;
}

/** A proper version (§3). */
export interface ProperVersion extends RecordVersion {
	readonly rec: SweepRecord;
	readonly why: undefined;
}

/** The sweep's own record before it is committed: `--first` and `--write` read the history with it, to render the baseline and the page. */
export interface ExtraRecord {
	readonly folder: string;
	readonly rec: SweepRecord;
}

/** A proper record of HEAD's tree (or of the index), with its folder's regular files one deep, by name. */
export interface TreeRecord {
	readonly folder: string;
	readonly rec: SweepRecord;
	readonly files: ReadonlyMap<string, string>;
}

/** One reading of the records (§3, §6): the history, HEAD's tree (or the index), and what is computed from them, each question to git asked once. */
export interface Reading {
	/** Each `sweep.json` the history adds one folder deep, newest first, each commit's in git's order. */
	readonly adds: readonly { readonly commit: string; readonly folder: string; readonly blob: string }[];
	/** WHOLE's candidates (F:L590-592): for each folder one deep, the listed commits that add a file of it one deep, newest first. */
	readonly folderAdders: ReadonlyMap<string, readonly string[]>;
	/** The versions, by `versionKey(folder, blob)`, in the order the history first lists each. */
	readonly versions: ReadonlyMap<string, RecordVersion>;
	/** The record folders of the tree (one deep, holding a `sweep.json`), each with its regular files one deep: name -> blob. */
	readonly tree: ReadonlyMap<string, ReadonlyMap<string, string>>;
	/** A record folder's entries one deep that are not regular files (a symlink, a gitlink). */
	readonly irregular: ReadonlyMap<string, readonly string[]>;
	/** The `sweep-*` folders of the tree that hold files but no `sweep.json`. */
	readonly missing: readonly string[];
	/** A record folder's files that are not a record's: another name one deep, or any path deeper (§6.2b). */
	readonly others: ReadonlyMap<string, readonly string[]>;
	/** Every regular file, at any depth, of each record folder and each `sweep-*` folder of the tree: the guard reads them (§5.5, §6.7). */
	readonly guarded: ReadonlyMap<string, ReadonlyMap<string, string>>;
	/** A blob's text as this reading read it (UTF-8, strictly), or undefined: not UTF-8, or not read. */
	text(blob: string): string | undefined;
	/** A blob's text as clause 7's guard reads it: its text, read strictly, or, for a blob that is not UTF-8, decoded lossily, an invalid sequence read as U+FFFD and ASCII kept (the build plan's R8); undefined for a blob this reading did not read. */
	guardedText(blob: string): string | undefined;
	/** A blob's own bytes, as --redact keeps them where it rewrites a file that is not UTF-8 (Design F §5.5); undefined for a blob this reading did not read. */
	blobBytes(blob: string): Uint8Array | undefined;
	/** WHOLE (§3): the newest listed commit that adds a file of the version's folder and holds its `sweep.json` with the folder whole there; undefined for none, or for a version that is not proper. */
	whole(v: RecordVersion): string | undefined;
	/** WHOLE at one commit (§3): whether it holds the version's `sweep.json` with the folder whole there; false for a version that is not proper. */
	wholeAt(commit: string, v: RecordVersion): boolean;
	/** A record folder's entries one deep at a commit, as WHOLE reads them there (`git ls-tree -z <commit> -- <folder>/`, asked once per commit and folder). */
	entriesAt(commit: string, folder: string): readonly TreeEntry[];
	/** The proper versions, and the sweep's own record last (its blob `NO_BLOB`). */
	proper(): readonly ProperVersion[];
	/** The proper records of the tree, and the sweep's own, by startedAt, then folder (`recordOrder`). */
	treeRecords(): readonly TreeRecord[];
	/** The proper, whole `first` versions, and the sweep's own record if it is a `first` (§4, §6.3). */
	firsts(): readonly ProperVersion[];
	/** APPROVED (§4, §6.3): the only proper, whole `first` version, or undefined when there is none or more than one. */
	approved(): ProperVersion | undefined;
}

/** The blob of the sweep's own record, which is not committed yet: none. */
export const NO_BLOB = '';

/** A version's key: its folder and its blob. */
export function versionKey(folder: string, blob: string): string {
	return JSON.stringify([folder, blob]);
}

/** A JSON text, parsed; undefined where there is none or it is not JSON. */
function jsonOf(text: string | undefined): unknown {
	if (text === undefined) return undefined;
	try {
		return JSON.parse(text) as unknown;
	} catch {
		return undefined;
	}
}

/** A path under the records folder as its folder one deep and the rest of its path there; undefined for a path of no folder of it (a file of the records folder itself). */
function recordPlace(path: string): { readonly folder: string; readonly rest: string } | undefined {
	const top = `${RECORDS_DIR}/`;
	if (!path.startsWith(top)) return undefined;
	const below = path.slice(top.length);
	const slash = below.indexOf('/');
	if (slash <= 0 || slash === below.length - 1) return undefined;
	return { folder: below.slice(0, slash), rest: below.slice(slash + 1) };
}

/** The history's additions as §3 reads them: each `sweep.json` added one folder deep, newest first, and each folder's adders (the listed commits that add a file of it one deep), newest first. */
function additionsOf(additions: readonly Addition[]): { readonly adds: Reading['adds']; readonly folderAdders: ReadonlyMap<string, readonly string[]> } {
	const adds: { commit: string; folder: string; blob: string }[] = [];
	const folderAdders = new Map<string, string[]>();
	for (const a of additions) {
		const place = recordPlace(a.path);
		if (place === undefined || place.rest.includes('/')) continue;
		const adders = folderAdders.get(place.folder) ?? [];
		if (!adders.includes(a.commit)) adders.push(a.commit);
		folderAdders.set(place.folder, adders);
		if (place.rest === 'sweep.json') adds.push({ commit: a.commit, folder: place.folder, blob: a.blob });
	}
	return { adds, folderAdders };
}

/** An entry of a folder one deep under the records folder, by the rest of its path there. */
interface Held {
	readonly rest: string;
	readonly entry: TreeEntry;
}

/** Each folder one deep under the records folder that the tree (or the index) holds, with its entries at any depth. */
function foldersOf(entries: readonly TreeEntry[]): Map<string, Held[]> {
	const folders = new Map<string, Held[]>();
	for (const entry of entries) {
		const place = recordPlace(entry.path);
		if (place === undefined) continue;
		const held = folders.get(place.folder) ?? [];
		held.push({ rest: place.rest, entry });
		folders.set(place.folder, held);
	}
	return folders;
}

/** What one record folder holds (§6.2b): its regular files one deep by name, its entries one deep that are not regular files, and its files that are not a record's (another name one deep, or any path deeper). */
function recordFolderOf(held: readonly Held[]): { readonly files: Map<string, string>; readonly odd: string[]; readonly foreign: string[] } {
	const direct = held.filter((h) => !h.rest.includes('/'));
	const odd = direct.filter((h) => !isRegular(h.entry)).map((h) => h.rest);
	const foreign = held.filter((h) => h.rest.includes('/') || (isRegular(h.entry) && !RECORD_FILES.has(h.rest))).map((h) => h.rest);
	odd.sort(byCodePoint);
	foreign.sort(byCodePoint);
	return { files: new Map(direct.filter((h) => isRegular(h.entry)).map((h) => [h.rest, h.entry.oid])), odd, foreign };
}

/** The tree's record folders (one deep, each holding a `sweep.json` of any mode), what each holds, the `sweep-*` folders without one, and every regular file the guard reads (§6.2b, §5.5). */
function treeOf(entries: readonly TreeEntry[]): Pick<Reading, 'tree' | 'irregular' | 'missing' | 'others' | 'guarded'> {
	const tree = new Map<string, Map<string, string>>();
	const irregular = new Map<string, string[]>();
	const missing: string[] = [];
	const others = new Map<string, string[]>();
	const guarded = new Map<string, Map<string, string>>();
	const folders = foldersOf(entries);
	const names = [...folders.keys()];
	names.sort(byCodePoint);
	for (const folder of names) {
		const held = folders.get(folder) ?? [];
		const isRecord = held.some((h) => h.rest === 'sweep.json');
		const isSweep = folder.startsWith('sweep-');
		if (isSweep && !isRecord) missing.push(folder);
		if (isSweep || isRecord) guarded.set(folder, new Map(held.filter((h) => isRegular(h.entry)).map((h) => [h.rest, h.entry.oid])));
		if (!isRecord) continue;
		const { files, odd, foreign } = recordFolderOf(held);
		tree.set(folder, files);
		if (odd.length > 0) irregular.set(folder, odd);
		if (foreign.length > 0) others.set(folder, foreign);
	}
	return { tree, irregular, missing, others, guarded };
}

/** The texts of the blobs one reading has read: each blob asked once (`readBlobs`), so that WHOLE reads the unique blobs, never every candidate's (F:L598-600: 28.7 MB against 143.7 MB at ten years). */
interface BlobTexts {
	read(oids: readonly string[]): void;
	text(oid: string): string | undefined;
	/** The blob's text as clause 7's guard reads it: strictly, or, for a blob that is not UTF-8, lossily (R8). */
	guardedText(oid: string): string | undefined;
	/** The blob's own bytes: its text's UTF-8, or, for a blob that is not UTF-8, its bytes as git gave them (--redact's). */
	bytes(oid: string): Uint8Array | undefined;
}

/** UTF-8, as a blob's text that was read strictly is its bytes again. */
const UTF8 = new TextEncoder();

function blobTexts(port: GitPort): BlobTexts {
	const texts = new Map<string, string | undefined>();
	const lossy = new Map<string, string>();
	const raw = new Map<string, Uint8Array>();
	return {
		read: (oids) => {
			const unread = oids.filter((oid) => !texts.has(oid));
			for (const [oid, text] of readBlobs(port, unread, lossy, raw)) texts.set(oid, text);
		},
		text: (oid) => texts.get(oid),
		bytes: (oid) => {
			const text = texts.get(oid);
			return text === undefined ? raw.get(oid) : UTF8.encode(text);
		},
		guardedText: (oid) => texts.get(oid) ?? lossy.get(oid)
	};
}

/** The versions of the history's additions (§3), each with its adders newest first, its record parsed and why it is not proper. */
function versionsOf(adds: Reading['adds'], text: (oid: string) => string | undefined): Map<string, RecordVersion> {
	const versions = new Map<string, RecordVersion & { readonly adders: string[] }>();
	for (const a of adds) {
		const key = versionKey(a.folder, a.blob);
		const known = versions.get(key);
		if (known === undefined) {
			const rec = jsonOf(text(a.blob));
			versions.set(key, { folder: a.folder, blob: a.blob, adders: [a.commit], rec, why: improperReason(rec, a.folder) });
		} else known.adders.push(a.commit);
	}
	return versions;
}

/**
 * WHOLE at the candidates (§3, §6): whether a listed commit holds a proper version's folder whole, its entries there
 * (`git ls-tree` without `-r`, asked once per commit and folder) all regular files, its `sweep.json` the version's blob,
 * and the folder whole by `wholeReason`, each blob read once across every candidate. A sub-folder, a symlink or a
 * gitlink there means not whole there, never an error.
 */
function wholeAtCandidates(port: GitPort, blobs: BlobTexts): { readonly wholeAt: (commit: string, v: RecordVersion) => boolean; readonly entriesAt: (commit: string, folder: string) => TreeEntry[] } {
	const asked = new Map<string, TreeEntry[]>();
	const entriesAt = (commit: string, folder: string): TreeEntry[] => {
		const key = JSON.stringify([commit, folder]);
		let entries = asked.get(key);
		if (entries === undefined) {
			const top = `${RECORDS_DIR}/${folder}/`;
			entries = treeEntries(port, commit, folder).filter((e) => e.path.startsWith(top) && !e.path.slice(top.length).includes('/'));
			asked.set(key, entries);
		}
		return entries;
	};
	const wholeAt = (commit: string, v: RecordVersion): boolean => {
		const entries = entriesAt(commit, v.folder);
		if (entries.some((e) => !isRegular(e))) return false;
		const files = new Map(entries.map((e) => [e.path.slice(RECORDS_DIR.length + v.folder.length + 2), e.oid]));
		if (files.get('sweep.json') !== v.blob) return false;
		const run = files.get('run.json');
		const results = files.get('results.json');
		blobs.read([run, results].filter((oid): oid is string => oid !== undefined));
		const text = (oid: string | undefined): string | undefined => (oid === undefined ? undefined : blobs.text(oid));
		return wholeReason(v.rec as SweepRecord, { run: jsonOf(text(run)), results: jsonOf(text(results)), readme: files.has('README.md') }) === undefined;
	};
	return { wholeAt, entriesAt };
}

/**
 * One reading of the records (§3, §6), each question to git asked once: §6's query of HEAD's history, read in order;
 * HEAD's tree (`git ls-tree -r`), or the index for `--fit`; one batch of every version's blob and every file the guard
 * reads, strictly decoded; WHOLE computed only where it is asked, at the candidates, newest first. WHOLE's questions,
 * and any ReadError of theirs, come when `whole`, `firsts` or `approved` is asked, after this returns: a caller that
 * refuses a ReadError keeps every use of the reading inside its catch, as the CONTROL does. `extra`: the sweep's own
 * record before it is committed, a proper version and a record of the tree beside the committed ones.
 */
export function readHistory(port: GitPort, opts: { readonly tree?: 'HEAD' | 'INDEX'; readonly extra?: ExtraRecord } = {}): Reading {
	const { adds, folderAdders } = additionsOf(parseAdditions(port.bytes(historyQueryArgs())));
	const held = treeOf(opts.tree === 'INDEX' ? indexEntries(port) : treeEntries(port, 'HEAD'));
	const blobs = blobTexts(port);
	blobs.read([...adds.map((a) => a.blob), ...[...held.guarded.values()].flatMap((files) => [...files.values()])]);
	const versions = versionsOf(adds, (oid) => blobs.text(oid));
	const candidates = wholeAtCandidates(port, blobs);
	const wholeAt = (commit: string, v: RecordVersion): boolean => v.why === undefined && candidates.wholeAt(commit, v);
	const extra: ProperVersion[] = opts.extra === undefined ? [] : [{ folder: opts.extra.folder, blob: NO_BLOB, adders: [], rec: opts.extra.rec, why: undefined }];
	const whole = (v: RecordVersion): string | undefined => (v.why === undefined ? (folderAdders.get(v.folder) ?? []).find((commit) => wholeAt(commit, v)) : undefined);
	const proper = (): ProperVersion[] => [...[...versions.values()].filter((v): v is ProperVersion => v.why === undefined), ...extra];
	const firsts = (): ProperVersion[] => [...[...versions.values()].filter((v): v is ProperVersion => v.why === undefined && (v.rec as SweepRecord).kind === 'first' && whole(v) !== undefined), ...extra.filter((v) => v.rec.kind === 'first')];
	const treeRecords = (): TreeRecord[] => {
		const records: TreeRecord[] = [];
		for (const [folder, files] of held.tree) {
			const blob = files.get('sweep.json');
			const rec = jsonOf(blob === undefined ? undefined : blobs.text(blob));
			if (blob !== undefined && improperReason(rec, folder) === undefined) records.push({ folder, rec: rec as SweepRecord, files });
		}
		for (const v of extra) records.push({ folder: v.folder, rec: v.rec, files: new Map() });
		records.sort(recordOrder);
		return records;
	};
	return {
		adds,
		folderAdders,
		versions,
		...held,
		text: (blob) => blobs.text(blob),
		guardedText: (blob) => blobs.guardedText(blob),
		blobBytes: (blob) => blobs.bytes(blob),
		whole,
		wholeAt,
		entriesAt: candidates.entriesAt,
		proper,
		treeRecords,
		firsts,
		approved: () => {
			const all = firsts();
			return all.length === 1 ? all[0] : undefined;
		}
	};
}

/** `git rev-parse --path-format=absolute --git-path <name>` for each name, in one question: each path as git gives it. */
function gitPaths(port: GitPort, names: readonly string[]): string[] {
	const out = port.out(['rev-parse', '--path-format=absolute', ...names.flatMap((name) => ['--git-path', name])]);
	return out.split('\n').slice(0, names.length);
}

/** What the check says of a partial clone (§6). */
const PARTIAL_CLONE =
	'ENV: this clone is partial (a promisor remote, or extensions.partialClone): the check reads every record blob of the history, which a partial clone need not hold: clone it again without --filter';
/** What the check says of a repository with grafts (§6). */
const GRAFTED =
	'ENV: this repository has a grafts file (git rev-parse --path-format=absolute --git-path info/grafts names it), which git honours even under --no-replace-objects, so the history it reads is not the one committed: remove the file';

/** §6's floor: why git's answer to `git version` is refused, or undefined for git at or above GIT_FLOOR, the versions compared part by part (`compareVersions`, one definition with the toolchain matrix's git row). */
function floorRefusal(answer: string): string | undefined {
	const said = answer.trim();
	const version = /^git version (\d.*)$/.exec(said)?.[1];
	if (version === undefined) return `ENV: git's version cannot be read (git version answered ${JSON.stringify(said)}): install git ${GIT_FLOOR} or newer`;
	if (compareVersions(version, GIT_FLOOR) < 0) return `ENV: git ${version} is older than ${GIT_FLOOR}, the oldest measured to answer every command the check asks: install git ${GIT_FLOOR} or newer`;
	return undefined;
}

/** Whether this clone is partial (§6): a remote that is a promisor (`remote.<name>.promisor`, read as git reads a bool), or `extensions.partialClone` set. git's config answering anything but 0 or 1 is an error, never "not partial". */
function partialClone(port: GitPort): boolean {
	const promisors = port.status(['config', '--type=bool', '--get-regexp', String.raw`^remote\..+\.promisor$`]);
	const extension = port.status(['config', '--get', 'extensions.partialClone']);
	for (const a of [promisors, extension]) {
		if (a.status !== 0 && a.status !== 1) throw new Error(`git config cannot say whether this clone is partial: it exited ${a.status}: ${a.err}`);
	}
	const promised = promisors.status === 0 && promisors.out.split('\n').some((line) => line.endsWith(' true'));
	return promised || (extension.status === 0 && extension.out.trim() !== '');
}

/** §6's pin of the JPWB root's place: `git rev-parse --show-prefix` must give JPWB_PREFIX. Folders renamed in case alone are renamed back; any other place is a move, its own package (limit 12). */
function prefixRefusal(prefix: string): string | undefined {
	if (prefix === JPWB_PREFIX) return undefined;
	if (prefix.toLowerCase() === JPWB_PREFIX.toLowerCase()) return `ENV: the JPWB root's folders on disk differ in case from the tree's (git rev-parse --show-prefix gives ${prefix}): rename them back to ${JPWB_PREFIX}`;
	return `ENV: the JPWB root is ${prefix === '' ? "the repository's top" : prefix}, not ${JPWB_PREFIX}, where the records' reader expects it: moving it is its own package (limit 12)`;
}

/**
 * What §6 refuses of the environment it reads, each with its way out (and §5.1 before its scan): git older than its
 * floor, alone, since an older git need not answer the rest as §6 says; a shallow clone (ENV-6); a partial clone; a
 * repository with grafts (`--git-path info/grafts`, which in a linked worktree is the common directory's file, and which
 * git honours even under `--no-replace-objects`); and the JPWB root not where the reader expects it.
 */
export function environmentRefusals(port: GitPort): string[] {
	const floor = floorRefusal(port.out(['version']));
	if (floor !== undefined) return [floor];
	const [shallow, prefix = '', grafts = ''] = port.out(['rev-parse', '--is-shallow-repository', '--show-prefix', '--path-format=absolute', '--git-path', 'info/grafts']).split('\n');
	const out: string[] = [];
	if (shallow === 'true') out.push(`ENV: ${SHALLOW_CLONE}`);
	if (partialClone(port)) out.push(PARTIAL_CLONE);
	if (existsSync(grafts)) out.push(GRAFTED);
	const where = prefixRefusal(prefix);
	if (where !== undefined) out.push(where);
	return out;
}

/**
 * §6 (and §5.1, W6-8): each of `paths` (a file, or a folder) that a sparse checkout leaves out of the work tree, named
 * once when git tags any file of it skip-worktree (`git ls-files -v`: `S`, or `s` when it is assumed unchanged too): the
 * check reads the page and the baseline from the work tree.
 */
export function sparseRefusals(port: GitPort, paths: readonly string[]): string[] {
	if (paths.length === 0) return [];
	const listed = splitAtNul(port.bytes(['ls-files', '-v', '-z', '--', ...paths])).map(pathText);
	const skipped = listed.filter((e) => /^[Ss] /.test(e)).map((e) => e.slice(2));
	const within = (p: string, file: string): boolean => {
		const base = p.endsWith('/') ? p.slice(0, -1) : p;
		return file === base || file.startsWith(`${base}/`);
	};
	return paths.filter((p) => skipped.some((file) => within(p, file))).map((p) => `ENV: a sparse checkout leaves out ${p}: include it (the check reads it from the work tree)`);
}

/** The bits an index entry can carry that keep git status from listing a file's edits (§5.1, F:L223), each by its name. */
export type IndexBit = 'assume-unchanged' | 'skip-worktree';

/**
 * §5.1 (F:L223): each file of `scope` (the census's files) that git tags with an index bit, in git's order, with its
 * bits (`git ls-files -v`: a lower-case tag, assume-unchanged; `S`, skip-worktree; `s`, both). Either bit keeps git
 * status from listing the file's edits, so the one count after it could call a tree the commit it is not. One question
 * of every file under the JPWB root, with no pathspec, kept to `scope` here: the census's paths given to git would near
 * Windows' 32,767-character command line (22,275 characters for 501 files on 2026-11-29), and a path's brackets would
 * match as a glob. Paths are read as the sparse checkout's are, `-z` and the one decoder.
 */
export function indexBits(port: GitPort, scope: ReadonlySet<string>): { readonly path: string; readonly bits: readonly IndexBit[] }[] {
	const out: { readonly path: string; readonly bits: readonly IndexBit[] }[] = [];
	for (const entry of splitAtNul(port.bytes(['ls-files', '-v', '-z'])).map(pathText)) {
		const tag = entry.slice(0, 1);
		const path = entry.slice(2);
		if (!scope.has(path)) continue;
		const bits: IndexBit[] = [...(tag === tag.toUpperCase() ? [] : (['assume-unchanged'] as const)), ...(tag.toUpperCase() === 'S' ? (['skip-worktree'] as const) : [])];
		if (bits.length > 0) out.push({ path, bits });
	}
	return out;
}

/** The operations in progress §5.2 names, each by its file or folder under `git rev-parse --git-path`, in Design F's order, each with its own way out (F:L297-304). */
export const OPERATION_STATES: readonly { readonly name: string; readonly way: string }[] = [
	{ name: 'MERGE_HEAD', way: 'a merge: commit it' },
	{ name: 'SQUASH_MSG', way: 'a squash merge: commit it if anything is staged; otherwise, or to drop it, `git reset --merge`, which keeps unstaged and untracked work' },
	{ name: 'CHERRY_PICK_HEAD', way: 'a cherry-pick: commit it, or `git cherry-pick --continue`' },
	{ name: 'REVERT_HEAD', way: 'a revert: commit it, or `git revert --continue`' },
	{ name: 'rebase-merge', way: 'a rebase: `git rebase --continue` or `--abort`' },
	{ name: 'rebase-apply', way: 'a rebase or `git am`: `git rebase --continue` or `--abort`; or `git am --continue` or `--abort`' },
	{
		name: 'sequencer',
		way: 'several picks or reverts in progress: `git cherry-pick --continue` applies the rest to the branch checked out now, `git cherry-pick --quit` stops them and keeps what was done; `git revert` likewise'
	}
];

/** The first operation in progress, in OPERATION_STATES' order (`git rev-parse --path-format=absolute --git-path`, one question), named alone with its way out; undefined for none. */
export function operationInProgress(port: GitPort): { readonly name: string; readonly way: string } | undefined {
	const paths = gitPaths(port, OPERATION_STATES.map((s) => s.name));
	return OPERATION_STATES.find((_, i) => existsSync(paths[i] ?? ''));
}

/** Whether a bisect is in progress (§5.1, W7-9): `BISECT_LOG` under `git rev-parse --path-format=absolute --git-path`. */
export function bisectInProgress(port: GitPort): boolean {
	const [log = ''] = gitPaths(port, ['BISECT_LOG']);
	return existsSync(log);
}

/** How §5.1's refusal of an operation or a bisect in progress ends (F:L222): a record names a commit, so the operation is finished first. */
export const FINISH_IT = 'finish it first: a record names a commit';

/**
 * §5.1's refusal of an operation or a bisect in progress (F:L222, where the lead's ruling of 2026-11-29 16:29Z placed it;
 * W7-9: the gate's monthly step swept a bisect's midpoint, and every later check was red), defined once: the sweep gives it
 * before every refusal of its own but §6's environment and the sparse checkouts, and the monthly step before its count of
 * uncommitted paths, each alone. It names the operation, §5.2's states, the first found named with its own way out
 * (`operationInProgress`, as --fit names it), and a bisect (`bisectInProgress`, BISECT_LOG), each "finish it first: a
 * record names a commit", both when both hold, the operation first; undefined while neither is. Given alone, since the one
 * count's way out, `git checkout HEAD -- <it>`, would drop the change a merge, a rebase or a pick stopped on a conflict
 * applies to that file. --fit and --redact name the operation with their own endings, and refuse no bisect.
 */
export function operationRefusal(port: GitPort): string | undefined {
	const op = operationInProgress(port);
	const named = [
		...(op === undefined ? [] : [`an operation is in progress (${op.name}, ${op.way}): ${FINISH_IT}`]),
		...(bisectInProgress(port) ? [`a bisect is in progress (BISECT_LOG: git bisect reset ends it): ${FINISH_IT}`] : [])
	];
	return named.length === 0 ? undefined : named.join('; ');
}

// ── 6.2a, COMMITTED: the stray rule (Design F §6.2a; F:L614-687) ───────────────────────────────────────────────────
//
// What the two record globs and the baseline hold that HEAD does not, and the page's cycle lines where they are not
// HEAD's, each red naming its path and its own way out, in Design F's order: an operation in progress, named alone; an
// ignored record's file; a file of a record folder HEAD's tree does not hold, by the stray rule's ten cases; a file of
// the four names found in a folder HEAD's tree holds; a file that is not a record's; --fit's repair; --redact's output;
// 6.2b's own removal; any other change; then the baseline and the page, beside a stray to delete or another line's
// sweep. One function for the check (2a, whose reds come first), --fit's refusal over the two record globs, and
// --redact's (Step 12). The work tree's record files are read as bytes and decoded strictly, as a record's blob is
// (F:L163; R11).

/** 6.2a's two record globs (F:L614-616): every file of a `sweep-*` folder, at any depth, and each folder's `sweep.json` one deep. */
export const RECORD_GLOBS: readonly string[] = [`:(glob)${RECORDS_DIR}/sweep-*/**`, `:(glob)${RECORDS_DIR}/*/sweep.json`];

/**
 * 6.2a's question (F:L614-616): git's status over the two record globs and the baseline, each untracked file by name,
 * no rename, and each ignored file by name, an ignored folder's too (`--ignored=traditional` with
 * `--untracked-files=all`, where `matching` lists only the folder: W5-1).
 */
const COMMITTED_ARGS: readonly string[] = ['status', '--porcelain', '-z', '--untracked-files=all', '--no-renames', '--ignored=traditional', '--', ...RECORD_GLOBS, BASELINE_FILE];
/** While an operation is in progress (F:L619-623): whether the two record globs, the baseline or the page hold a change. */
const OPERATION_ARGS: readonly string[] = ['status', '--porcelain', '-z', '--untracked-files=all', '--no-renames', '--', ...RECORD_GLOBS, BASELINE_FILE, OPERATIONS_PAGE];
/** A data commit's own paths (F:L636-638): the records folder, the baseline, the page, the register and S5's page. */
const DATA_COMMIT_PATHS: readonly string[] = [RECORDS_DIR, BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE, EXCEPTIONS_PAGE];
/** The sweep's own outputs (F:L647-649): the records folder, the baseline and the page. */
const SWEEP_OUTPUTS: readonly string[] = [RECORDS_DIR, BASELINE_FILE, OPERATIONS_PAGE];
/** The files `--redact` rewrites (§5.5): a record's run.json, results.json and README.md, never its sweep.json. */
const REDACTABLE: ReadonlySet<string> = new Set(['run.json', 'results.json', 'README.md']);

/** The stray rule's ways out and 6.2a's other words (F:L624-685), Design F's. */
const STRAY = {
	commitOutput: "commit it (the sweep's or --fit's output)",
	commitData: 'commit it (the data commit)',
	commitStaged: 'commit it',
	newerSchema: 'a record of a schema this reader does not know: commit it on the line whose reader wrote it (its folder names the commit), never here',
	secondFirst: "not this tree's output (a second first record): delete the folder; never commit it",
	otherFirst: (c8: string): string => `a first record of another commit (${c8}): not this tree's recorded sweep: delete the folder; never commit it`,
	unheld: (c8: string): string => `the sweep of a commit this clone does not hold (${c8}): delete the folder; never commit it`,
	otherLine: (c8: string, held: string): string =>
		`the sweep of another line (${c8}, held by ${held}): commit it on its swept commit (git stash push -- ${BASELINE_FILE} ${OPERATIONS_PAGE}, git checkout --detach ${c8}, git stash pop, commit), then bring that commit to its line (git merge --ff-only in the worktree that holds the branch, or git update-ref for a wip ref); never commit it here`,
	noLine: (c8: string): string => `the sweep of a commit no local line holds (${c8}): delete the folder; never commit it`,
	junk: "not a record's file: delete it",
	found: 'commit it (the folder is whole with it)',
	notWholeWithIt: "its folder is not whole with it: delete it (6.2b's way out then puts it back or removes it, as 6.2b says)",
	fitOutput: "commit it (--fit's output)",
	redactOutput: "commit it (--redact's output: clause 7's way out)",
	removal: 'removed, as 6.2b says: commit the removal, then --fit',
	differs: (status: string, path: string): string => `differs from HEAD (${status}): git checkout HEAD -- ${path}`
} as const;

/** What the baseline's and the page's reds stand beside (F:L664-666): a stray to delete, another line's sweep, or neither. */
type Beside = 'stray' | 'there' | 'none';

/** The baseline's way out (F:L664-666, L681-683), by what it stands beside and whether HEAD holds a baseline ("delete it" where it holds none). */
const BASELINE_WAYS: Readonly<Record<'held' | 'none', Readonly<Record<Beside, string>>>> = {
	held: {
		stray: `a stray record's output: git checkout HEAD -- ${BASELINE_FILE}`,
		there: `that sweep's output: take it with the record (git stash), or git checkout HEAD -- ${BASELINE_FILE}`,
		none: `commit the sweep's or --fit's output, or git checkout HEAD -- ${BASELINE_FILE} for a hand edit (it clears a staged edit too)`
	},
	none: {
		stray: "a stray record's output: delete it (HEAD holds none)",
		there: "that sweep's output: take it with the record (git stash), or delete it (HEAD holds none)",
		none: 'commit it with the record --first wrote, or delete it if no sweep wrote it'
	}
};

/** The page's way out for its cycle lines (F:L664-666, L684-685: as the baseline's), by what they stand beside. */
const PAGE_WAYS: Readonly<Record<Beside, string>> = {
	stray: `its cycle lines are not HEAD's: a stray record's output: git checkout HEAD -- ${OPERATIONS_PAGE}`,
	there: `its cycle lines are not HEAD's: that sweep's output: take it with the record (git stash), or git checkout HEAD -- ${OPERATIONS_PAGE}`,
	none: `its cycle lines are not HEAD's: commit the sweep's or --fit's output, or git checkout HEAD -- ${OPERATIONS_PAGE} for a hand edit (it clears a staged edit too)`
};

/** 6.2a's verdict on a record folder HEAD's tree does not hold, judged by its own `sweep.json` in the work tree (F:L627-663): commit it here, delete it, or commit it on another line; Design F's words for each case. */
export interface StrayVerdict {
	readonly kind: 'commit' | 'delete' | 'there';
	readonly words: string;
}

/** A verdict that says commit it, with its words. */
const commitIt = (words: string): StrayVerdict => ({ kind: 'commit', words });
/** A verdict that says delete the folder, with its words. */
const deleteIt = (words: string): StrayVerdict => ({ kind: 'delete', words });

/** One entry of `git status --porcelain -z`: its two status letters, and its path from the JPWB root (git prints it from the repository's top: F:L602-604). */
interface StatusEntry {
	readonly xy: string;
	readonly path: string;
}

/** git's status for `args`, read as bytes, each path taken whole by the one path decoder and stripped of the JPWB root's prefix. */
function statusEntries(port: GitPort, args: readonly string[]): StatusEntry[] {
	return splitAtNul(port.bytes(args))
		.map(pathText)
		.filter((e) => e !== '')
		.map((e) => {
			const at = e.slice(3);
			return { xy: e.slice(0, 2), path: at.startsWith(JPWB_PREFIX) ? at.slice(JPWB_PREFIX.length) : at };
		});
}

/** The errors that mean the work tree holds no file at a path. */
const NO_FILE: ReadonlySet<string> = new Set(['ENOENT', 'ENOTDIR', 'EISDIR']);

/** A work tree file's bytes, or undefined where the work tree holds no file there. */
function workTreeBytes(port: GitPort, rel: string): Buffer | undefined {
	try {
		return readFileSync(join(port.root, rel));
	} catch (e) {
		if (NO_FILE.has((e as NodeJS.ErrnoException).code ?? '')) return undefined;
		throw e;
	}
}

/** A work tree file's text, decoded as a record's blob is (UTF-8, strictly, a BOM kept: R11): undefined for no file, or bytes that are not UTF-8. */
function workTreeText(port: GitPort, rel: string): string | undefined {
	const bytes = workTreeBytes(port, rel);
	return bytes === undefined ? undefined : strictText(bytes);
}

/** §5.1's one count's test of the baseline or the page (runner-core's, one definition; R14): whether its text, read as LF, in the index and in the work tree, is HEAD's. */
function textIsHeadsIn(port: GitPort, rel: string): boolean {
	return core.textIsHeads((args) => port.status(args), rel, (r) => port.readWorkTree(r));
}

/** A question decided by its exit status (F:L549-552): 0 yes, 1 no, anything else git unable to answer, an error naming it. */
function yesOrNo(port: GitPort, args: readonly string[]): boolean {
	const a = port.status(args);
	if (a.status === 0 || a.status === 1) return a.status === 0;
	throw new Error(`git ${args.join(' ')} cannot answer: it exited ${a.status}: ${a.err.trim()}`);
}

/** Whether this clone holds the commit (`git cat-file -e <commit>^{commit}`, through the status wrapper), asked before any other question of it (B7-5: `diff`, `merge-base` and `for-each-ref --contains` exit 128 on one it lacks). */
function commitHeld(port: GitPort, commit: string): boolean {
	const args = ['cat-file', '-e', `${commit}^{commit}`];
	const a = port.status(args);
	if (a.status === null) throw new Error(`git ${args.join(' ')} ran to no exit: ${a.err.trim()}`);
	return a.status === 0;
}

/** Whether the commit's JPWB tree is HEAD's outside `excluded` (`git diff --quiet <commit> HEAD -- . ':(exclude)<each>'`). */
function sameOutside(port: GitPort, commit: string, excluded: readonly string[]): boolean {
	return yesOrNo(port, ['diff', '--quiet', commit, 'HEAD', '--', '.', ...excluded.map((p) => `:(exclude)${p}`)]);
}

/** Each branch checked out in another worktree than this one (`git worktree list --porcelain`), by its ref, with that worktree's path as git gives it. */
function branchesElsewhere(port: GitPort): Map<string, string> {
	const here = port.out(['rev-parse', '--show-toplevel']).trim();
	const out = new Map<string, string>();
	let path: string | undefined;
	for (const line of port.out(['worktree', 'list', '--porcelain']).split('\n')) {
		if (line.startsWith('worktree ')) path = line.slice('worktree '.length);
		else if (line.startsWith('branch ') && path !== undefined && path !== here) out.set(line.slice('branch '.length), path);
	}
	return out;
}

/**
 * The local lines that hold a commit (F:L653-659; `git for-each-ref --contains <commit> refs/heads/ refs/wip/`), as a red
 * names them: every such ref by its full name, so that a branch (`refs/heads/wip/x`) and a wip ref (`refs/wip/x`) are
 * told apart, and with them the way out (`git merge --ff-only` for a branch, `git update-ref` for a wip ref), as
 * `holdersOf` names them; then each branch of them checked out in another worktree, with that worktree; '' for none.
 */
function lineHolders(port: GitPort, commit: string): string {
	const refs = port
		.out(['for-each-ref', '--contains', commit, '--format=%(refname)', 'refs/heads/', 'refs/wip/'])
		.split('\n')
		.filter((r) => r !== '');
	if (refs.length === 0) return '';
	const elsewhere = branchesElsewhere(port);
	const worktrees = refs.flatMap((ref) => {
		const at = elsewhere.get(ref);
		return at === undefined ? [] : [`${ref} in the worktree ${at}`];
	});
	return [refs.join(', '), ...worktrees].join('; ');
}

/**
 * Whether git staged the folder (F:L651-652; R21): its files all staged, none untracked, and its `sweep.json` blob one a
 * commit of some local ref adds at that path (§6's query with `--all`): `git cherry-pick -n` leaves no state file (W7-4).
 */
function stagedByGit(port: GitPort, folder: string, blob: string): boolean {
	const entries = statusEntries(port, ['status', '--porcelain', '-z', '--untracked-files=all', '--no-renames', '--', `${RECORDS_DIR}/${folder}`]);
	if (entries.length === 0 || entries.some((e) => e.xy === '??')) return false;
	const path = `${RECORDS_DIR}/${folder}/sweep.json`;
	return parseAdditions(port.bytes(historyQueryArgs({ all: true, stash: [] }))).some((a) => a.path === path && a.blob === blob);
}

/** Cases 3 and 4 (F:L634-641): a proper first record, a second one while HEAD's history holds a proper version; before any, another commit's unless its tree is HEAD's outside the data commit's paths. */
function firstStray(port: GitPort, reading: Reading, rec: SweepRecord): StrayVerdict {
	if ([...reading.versions.values()].some((v) => v.why === undefined)) return deleteIt(STRAY.secondFirst);
	if (!commitHeld(port, rec.commit) || !sameOutside(port, rec.commit, DATA_COMMIT_PATHS)) return deleteIt(STRAY.otherFirst(short(rec.commit)));
	return commitIt(STRAY.commitData);
}

/** Cases 5 to 9 (F:L642-661): a proper write record, judged by its commit, the commit's existence asked first. */
function writeStray(port: GitPort, folder: string, blob: string, rec: SweepRecord): StrayVerdict {
	const c8 = short(rec.commit);
	if (!commitHeld(port, rec.commit)) return deleteIt(STRAY.unheld(c8));
	const head = port.out(['rev-parse', 'HEAD']).trim();
	if (rec.commit === head || yesOrNo(port, ['merge-base', '--is-ancestor', rec.commit, 'HEAD']) || sameOutside(port, rec.commit, SWEEP_OUTPUTS)) return commitIt(STRAY.commitOutput);
	if (stagedByGit(port, folder, blob)) return commitIt(STRAY.commitStaged);
	const holders = lineHolders(port, rec.commit);
	return holders === '' ? deleteIt(STRAY.noLine(c8)) : { kind: 'there', words: STRAY.otherLine(c8, holders) };
}

/**
 * The stray rule (Design F §6.2a, F:L627-663): an untracked or added record folder HEAD's tree does not hold, judged by
 * its own `sweep.json` in the work tree, in Design F's order: (1) its blob (`git hash-object`) one §6's query lists at
 * that path: a record --fit or git put back, commit it; (2) a `jpwb-sonar-sweep` schema this reader does not know: commit
 * it on its own line; (3) a proper first record while HEAD's history holds a proper version: delete it; (4) one before
 * any, of another commit's tree: delete it, or HEAD's own: commit it (the data commit); for a proper write record, (5) a
 * commit this clone does not hold: delete it; (6) HEAD, an ancestor, or the same tree outside the sweep's outputs: commit
 * it; (7) staged by git: commit it; (8) a commit some local line holds: commit it there; (9) one no local line holds:
 * delete it; (10) anything else (no `sweep.json`, or one that is not proper): commit it, and 6.2b judges it once
 * committed. Undefined for a record folder HEAD's tree holds: no stray.
 */
export function strayWay(port: GitPort, reading: Reading, folder: string): StrayVerdict | undefined {
	if (reading.tree.has(folder)) return undefined;
	const sweepJson = `${RECORDS_DIR}/${folder}/sweep.json`;
	const bytes = workTreeBytes(port, sweepJson);
	if (bytes === undefined) return commitIt(STRAY.commitOutput);
	const blob = port.out(['hash-object', '--', sweepJson]).trim();
	if (reading.versions.has(versionKey(folder, blob))) return commitIt(STRAY.commitOutput);
	const rec = jsonOf(strictText(bytes));
	const why = improperReason(rec, folder);
	if (why === UNKNOWN_SCHEMA) return { kind: 'there', words: STRAY.newerSchema };
	if (why !== undefined) return commitIt(STRAY.commitOutput);
	const r = rec as SweepRecord;
	return r.kind === 'first' ? firstStray(port, reading, r) : writeStray(port, folder, blob, r);
}

/**
 * W7-6 (F:L667-670): whether a record folder HEAD's tree holds without some of the four files is proper and whole with
 * the files of those names the work tree holds (a README.md lost before its commit, then found): HEAD's file for each
 * name its folder holds, the work tree's for each it lacks.
 */
export function foundWhole(port: GitPort, reading: Reading, folder: string): boolean {
	const held = reading.tree.get(folder);
	if (held === undefined || RECORD_NAMES.every((n) => held.has(n))) return false;
	const at = (name: string): string => `${RECORDS_DIR}/${folder}/${name}`;
	const text = (name: string): string | undefined => {
		const blob = held.get(name);
		return blob === undefined ? workTreeText(port, at(name)) : reading.text(blob);
	};
	const readme = held.has('README.md') || workTreeBytes(port, at('README.md')) !== undefined;
	const rec = jsonOf(text('sweep.json'));
	return readme && improperReason(rec, folder) === undefined && wholeReason(rec as SweepRecord, { run: jsonOf(text('run.json')), results: jsonOf(text('results.json')), readme }) === undefined;
}

/** A folder's entries as one text, so that two are compared exactly: each entry's path, mode and id, by path. */
function entriesKey(entries: readonly TreeEntry[]): string {
	const each = entries.map((e) => [e.path, e.mode, e.oid] as const);
	each.sort((a, b) => byCodePoint(a[0], b[0]));
	return JSON.stringify(each);
}

/** W7-5 (F:L673-675): whether the index's folder is exactly as a listed commit (one that adds a file of it) holds it whole: --fit's repair, which `git checkout HEAD --` would undo. */
export function indexFolderWhole(port: GitPort, reading: Reading, folder: string): boolean {
	const top = `${RECORDS_DIR}/${folder}/`;
	const index = entriesKey(indexEntries(port).filter((e) => e.path.startsWith(top)));
	return (reading.folderAdders.get(folder) ?? []).some((commit) => {
		const at = reading.entriesAt(commit, folder);
		const sweep = at.find((e) => e.path === `${top}sweep.json`);
		const v = sweep === undefined ? undefined : reading.versions.get(versionKey(folder, sweep.oid));
		return entriesKey(at) === index && v !== undefined && reading.wholeAt(commit, v);
	});
}

/** The id git gives a blob of `bytes` (`git hash-object --stdin`: no path, so no filter, and no -w, so nothing written). */
function blobIdOf(port: GitPort, bytes: Uint8Array): string {
	return port.bytes(['hash-object', '--stdin'], bytes).toString('utf8').trim();
}

/**
 * R7-7 (F:L676-677): whether a committed record file's text, in the work tree and in the index, is `--redact`'s output
 * over HEAD's, its only change clause 7's replacement: the file is one --redact rewrites (`redactionsOf`, from the
 * guard's own judgement, by the one redaction), and both hold exactly its bytes, the index's entry the blob of those
 * bytes and the work tree's file those bytes. So --redact's output of a README.md that is not UTF-8, which it rewrites by
 * its bytes, is its output here too (the build plan's R8), and a file the guard passes is never.
 */
export function redactedChange(port: GitPort, reading: Reading, folder: string, path: string): boolean {
	const want = redactionsOf(reading).find((r) => r.folder === folder && r.path === path)?.bytes;
	if (want === undefined) return false;
	const staged = indexEntries(port).find((e) => e.path === path);
	if (staged === undefined) return false;
	return staged.oid === blobIdOf(port, want) && workTreeBytes(port, path)?.equals(want) === true;
}

/** W6-4 (F:L678-679): whether 6.2b condemns a folder of HEAD's tree, so that a removal of its files is 6.2b's own way out: a record folder not proper or not whole there, or a `sweep-*` folder that holds files but no `sweep.json`. */
export function condemned(reading: Reading, folder: string): boolean {
	const files = reading.tree.get(folder);
	return files === undefined ? reading.missing.includes(folder) : treeFolderReason(reading, folder, files) !== undefined;
}

/** Whether a path is a record's file by its PLACE (F:L624-625): one of the four names, in a folder one deep under the records folder. */
function recordFilePlace(path: string): boolean {
	const place = recordPlace(path);
	return place !== undefined && RECORD_FILES.has(place.rest);
}

/** 6.2a's red for a path: the path, then its own way out (F:L623). */
function uncommitted(path: string, way: string): string {
	return `RECORDS: uncommitted ${path}: ${way}`;
}

/** An ignored path (F:L624-626): a record's file by its place, the baseline or a folder is named; any other (an editor's, the system's) is not a record's, and is passed. */
function ignoredRed(path: string): string | undefined {
	if (!path.endsWith('/') && !recordFilePlace(path) && path !== BASELINE_FILE) return undefined;
	return `RECORDS: a rule ignores ${path}: git check-ignore -v -- ${path} names the rule; then git add -f`;
}

/** A red of 6.2a, and where it falls: the two record globs (--fit refuses on these alone), the baseline, or the page; and, for a red of 6.2a's listing, the path it names. */
interface CommittedRed {
	readonly place: 'records' | 'baseline' | 'page';
	readonly text: string;
	readonly path?: string;
}

/** The stray verdict of a folder, judged once in a run of 6.2a. */
type VerdictOf = (folder: string) => StrayVerdict | undefined;

/** A file of a record folder HEAD's tree does not hold, untracked or added (F:L627-663, L671-672): its folder's stray verdict; a file that is not a record's, in a folder told to commit, is to be deleted. */
function strayFileRed(path: string, rest: string, verdict: StrayVerdict): string {
	return uncommitted(path, verdict.kind === 'commit' && !RECORD_FILES.has(rest) ? STRAY.junk : verdict.words);
}

/**
 * An untracked or added file of a record folder HEAD's tree holds (F:L667-675): --fit's repair (an addition the index's
 * folder, whole as a listed commit holds it, makes); a file that is not a record's, to be deleted; a file of the four
 * names the folder lacks, found, by whether the folder is whole with it; a name the folder holds is the untracked half of
 * that file's removal from the index, which its own entry names.
 */
function heldFileRed(port: GitPort, reading: Reading, e: StatusEntry, folder: string, rest: string): string | undefined {
	if (e.xy.startsWith('A') && indexFolderWhole(port, reading, folder)) return uncommitted(e.path, STRAY.fitOutput);
	if (!RECORD_FILES.has(rest)) return uncommitted(e.path, STRAY.junk);
	if (reading.tree.get(folder)?.has(rest) === true) return undefined;
	return uncommitted(e.path, foundWhole(port, reading, folder) ? STRAY.found : STRAY.notWholeWithIt);
}

/**
 * A committed file of a record folder changed (F:L673-680), `rest` its name within its folder: a staged change that leaves
 * a folder HEAD's tree holds as a listed commit holds it whole, --fit's repair, whatever the file; then, for a record's
 * file alone (one of the four names: F:L624-625), `--redact`'s output; a removal in the index in a folder 6.2b condemns,
 * its own way out; any other change, `git checkout HEAD -- <it>`. A file that is not a record's is passed: 2b names it
 * (F:L697, `git rm` it), and `git checkout HEAD -- it` would undo that removal (the loop F removed at W7-5 and W7-6).
 */
function changedFileRed(port: GitPort, reading: Reading, e: StatusEntry, folder: string, rest: string): string | undefined {
	if (!e.xy.startsWith(' ') && reading.tree.has(folder) && indexFolderWhole(port, reading, folder)) return uncommitted(e.path, STRAY.fitOutput);
	if (!RECORD_FILES.has(rest)) return undefined;
	if (e.xy.includes('M') && redactedChange(port, reading, folder, e.path)) return uncommitted(e.path, STRAY.redactOutput);
	if (e.xy.startsWith('D') && condemned(reading, folder)) return uncommitted(e.path, STRAY.removal);
	return uncommitted(e.path, STRAY.differs(e.xy.trim(), e.path));
}

/** One entry of 6.2a's listing that is not ignored and not the baseline: its red, or undefined where 6.2a passes it. */
function entryRed(port: GitPort, reading: Reading, e: StatusEntry, verdictOf: VerdictOf): string | undefined {
	const place = recordPlace(e.path);
	if (place === undefined) return uncommitted(e.path, STRAY.junk);
	const added = e.xy === '??' || e.xy.startsWith('A');
	if (!added) return changedFileRed(port, reading, e, place.folder, place.rest);
	const verdict = verdictOf(place.folder);
	return verdict === undefined ? heldFileRed(port, reading, e, place.folder, place.rest) : strayFileRed(e.path, place.rest, verdict);
}

/** What the baseline's and the page's reds stand beside (F:L664-666): a stray to delete before another line's sweep. */
function besideOf(verdicts: readonly StrayVerdict[]): Beside {
	if (verdicts.some((v) => v.kind === 'delete')) return 'stray';
	return verdicts.some((v) => v.kind === 'there') ? 'there' : 'none';
}

/**
 * 6.2a's page (F:L616-617, L684-685): whether the page's text between its two markers, read as LF, is not HEAD's. A
 * work tree's page without its markers is 6.6's, which names the way out that keeps a prose edit; HEAD's page without
 * its markers (or none) holds no cycle line.
 */
function pageChanged(port: GitPort): boolean {
	const work = port.readWorkTree(OPERATIONS_PAGE);
	const region = work === undefined ? undefined : pageRegion(work);
	if (region === undefined) return false;
	const head = port.status(['show', `HEAD:./${OPERATIONS_PAGE}`]);
	const headLines = head.status === 0 ? (pageRegion(head.out)?.lines ?? []) : [];
	return JSON.stringify(region.lines) !== JSON.stringify(headLines);
}

/**
 * 6.2a while an operation is in progress (F:L619-623; W6-1, B6-5, B7-8): when the two record globs, the baseline or the
 * page hold a change (the baseline and the page by the one count's text test), that operation alone, with its own way
 * out; with no change there, nothing.
 */
function operationReds(port: GitPort, op: { readonly name: string; readonly way: string }): CommittedRed[] {
	const changed = statusEntries(port, OPERATION_ARGS).some((e) => !((e.path === BASELINE_FILE || e.path === OPERATIONS_PAGE) && textIsHeadsIn(port, e.path)));
	return changed ? [{ place: 'records', text: `RECORDS: an operation is in progress (${op.name}, ${op.way}): 6.2a judges the record folders, the baseline and the page once it is done` }] : [];
}

/**
 * 6.2a's listing judged entry by entry (F:L624-680): the reds of the two record globs, the stray verdicts it judged (of
 * the files untracked or added in folders HEAD's tree does not hold), and whether the baseline is listed (by the one
 * count's text test, in any status: R14; an ignored baseline is named as ignored).
 */
function listingReds(port: GitPort, reading: Reading, verdictOf: VerdictOf): { readonly reds: CommittedRed[]; readonly judged: StrayVerdict[]; readonly baselineListed: boolean } {
	const reds: CommittedRed[] = [];
	const judged: StrayVerdict[] = [];
	const judging: VerdictOf = (folder) => {
		const verdict = verdictOf(folder);
		if (verdict !== undefined) judged.push(verdict);
		return verdict;
	};
	let baselineListed = false;
	for (const e of statusEntries(port, COMMITTED_ARGS)) {
		if (e.path === BASELINE_FILE && e.xy !== '!!') {
			baselineListed ||= !textIsHeadsIn(port, BASELINE_FILE);
		} else {
			const text = e.xy === '!!' ? ignoredRed(e.path) : entryRed(port, reading, e, judging);
			if (text !== undefined) reds.push({ place: 'records', text, path: e.path });
		}
	}
	return { reds, judged, baselineListed };
}

/** The baseline's red (F:L664-666, L681-683): its way out by what it stands beside, and whether HEAD holds a baseline. */
function baselineRed(port: GitPort, beside: Beside): CommittedRed {
	const head = port.status(['show', `HEAD:./${BASELINE_FILE}`]).status === 0 ? 'held' : 'none';
	return { place: 'baseline', text: uncommitted(BASELINE_FILE, BASELINE_WAYS[head][beside]) };
}

/** 6.2a's reds (F:L614-687), in Design F's order: the operation alone; else each entry of its listing, then the baseline, then the page. */
function committedReds(port: GitPort, reading: Reading, verdictOf: VerdictOf): CommittedRed[] {
	const op = operationInProgress(port);
	if (op !== undefined) return operationReds(port, op);
	const { reds, judged, baselineListed } = listingReds(port, reading, verdictOf);
	const beside = besideOf(judged);
	if (baselineListed) reds.push(baselineRed(port, beside));
	if (pageChanged(port)) reds.push({ place: 'page', text: uncommitted(OPERATIONS_PAGE, PAGE_WAYS[beside]) });
	return reds;
}

/** W7-13 (F:L608-610): whether 6.2a holds an uncommitted proper first record, ignored or not, that is this tree's output (its stray verdict, commit it): the data commit is being made. */
function pendingIn(port: GitPort, reading: Reading, verdictOf: VerdictOf): boolean {
	const folders = new Set<string>();
	for (const e of statusEntries(port, COMMITTED_ARGS)) {
		const folder = recordPlace(e.path)?.folder;
		if (folder !== undefined && !reading.tree.has(folder)) folders.add(folder);
	}
	return [...folders].some((folder) => {
		const rec = jsonOf(workTreeText(port, `${RECORDS_DIR}/${folder}/sweep.json`));
		return improperReason(rec, folder) === undefined && (rec as SweepRecord).kind === 'first' && verdictOf(folder)?.kind === 'commit';
	});
}

/** One run of 6.2a over a checkout and one reading of its records: each question to git asked once (ENV-2), each stray folder judged once. */
function committedRun(port: GitPort, reading: Reading): { readonly reds: () => CommittedRed[]; readonly pending: () => boolean } {
	const git = answeringOnce(port);
	const verdicts = new Map<string, StrayVerdict | undefined>();
	const verdictOf: VerdictOf = (folder) => {
		if (!verdicts.has(folder)) verdicts.set(folder, strayWay(git, reading, folder));
		return verdicts.get(folder);
	};
	return { reds: () => committedReds(git, reading, verdictOf), pending: () => pendingIn(git, reading, verdictOf) };
}

/** 6.2a, COMMITTED (Design F §6.2a): every red, each naming its path and its own way out, in Design F's order; the check's 2a, which comes first. */
export function committedProblems(port: GitPort, reading: Reading): string[] {
	return committedRun(port, reading)
		.reds()
		.map((r) => r.text);
}

/** 6.2a's reds over the two record globs alone, the baseline's and the page's left out: `--fit`'s refusal (F:L305-306; W5-9). */
export function recordChangeProblems(port: GitPort, reading: Reading): string[] {
	return committedRun(port, reading)
		.reds()
		.filter((r) => r.place === 'records')
		.map((r) => r.text);
}

/**
 * `--redact`'s refusal (F:L518-520): 6.2a's reds over the two record globs, each with 6.2a's own way out, but those of
 * --redact's own output (R7-7: a committed record file whose text, in the work tree and in the index, is its output over
 * HEAD's), so that a second --redact before the commit writes the same again. The baseline's and the page's are left
 * out, an ignored baseline's among them, which --fit's refusal names: neither is in the record globs, and --redact
 * writes neither.
 */
export function redactChangeProblems(port: GitPort, reading: Reading): string[] {
	return committedRun(port, reading)
		.reds()
		.filter((r) => r.place === 'records' && r.path !== BASELINE_FILE && r.text !== uncommitted(r.path ?? '', STRAY.redactOutput))
		.map((r) => r.text);
}

/** W7-13 (F:L608-610): whether 6.2a holds an uncommitted proper first record that is this tree's output, so that clause 1 says nothing. */
export function pendingFirst(port: GitPort, reading: Reading): boolean {
	return committedRun(port, reading).pending();
}

// ── §5.1, --first's holders: the records every ref, worktree and stash entry holds (Design F §5.1, F:L248-255) ──────
//
// --first refuses while §6's query, run with --all and each stash entry's commit in place of HEAD (`git stash list
// --format=%H`; --all walks only the stash's top entry, R5-10), lists a proper first version HEAD's history lacks: a line
// that merged it would hold two first records (§6.3). The refusal names every holder of the commits that add such a
// version, each with its own way out (`holdersOf`). git's --all walks every ref this worktree sees and the HEAD of every
// worktree (measured on git 2.53.0: a prunable or a locked one's too, and never another worktree's own refs, which
// for-each-ref here does not list either), so the stash's entries, the refs and the worktrees' HEADs are every holder it
// reaches.

/** A proper first version HEAD's history lacks (§5.1, F:L248-250): its folder, its blob, and the commits the --all answer lists as adding it there, newest first. */
export interface FirstElsewhere {
	readonly folder: string;
	readonly blob: string;
	readonly adders: readonly string[];
}

/** The lines of a short text answer of git's, the LF after the last one dropped. */
function answerLines(text: string): string[] {
	return text.split('\n').filter((line) => line !== '');
}

/**
 * §5.1 (F:L248-250): each proper first version that §6's query, run with --all and each stash entry's commit in place of
 * HEAD (`historyQueryArgs`' form, the commits as `git stash list --format=%H` gives them, in its order), lists and HEAD's
 * history lacks: one whose folder and blob `held` (HEAD's own reading's versions) does not hold. The answer is read as
 * §6's is, by the same parser and the same reading of each `sweep.json` one folder deep (`additionsOf`); each such blob
 * is read in one batch, strictly, and judged by the same PROPER (§3), its kind `first`. Each with the commits that add
 * it there, as the answer lists them.
 */
export function firstsElsewhere(port: GitPort, held: ReadonlyMap<string, RecordVersion>): FirstElsewhere[] {
	const stash = answerLines(port.out(['stash', 'list', '--format=%H']));
	const { adds } = additionsOf(parseAdditions(port.bytes(historyQueryArgs({ all: true, stash }))));
	const lacking = new Map<string, { readonly folder: string; readonly blob: string; readonly adders: string[] }>();
	for (const a of adds) {
		const key = versionKey(a.folder, a.blob);
		if (held.has(key)) continue;
		const known = lacking.get(key);
		if (known === undefined) lacking.set(key, { folder: a.folder, blob: a.blob, adders: [a.commit] });
		else known.adders.push(a.commit);
	}
	const texts = readBlobs(port, [...lacking.values()].map((v) => v.blob));
	return [...lacking.values()].filter((v) => {
		const rec = jsonOf(texts.get(v.blob));
		return improperReason(rec, v.folder) === undefined && (rec as SweepRecord).kind === 'first';
	});
}

/** A stash entry's line as `git stash list --format="%gd %H"` gives it: its name, `stash@{<n>}`, and its commit. */
const STASH_ENTRY = /^stash@\{(\d+)\} ([0-9a-f]{40})$/;

/** Each stash entry, as git lists them, newest first: its number and its commit; a line in any other form is a ReadError naming it. */
function stashEntries(port: GitPort): { readonly n: number; readonly commit: string }[] {
	return answerLines(port.out(['stash', 'list', '--format=%gd %H'])).map((line) => {
		const m = STASH_ENTRY.exec(line);
		if (m === null) throw new ReadError(`git stash list's answer is not in its form: "${line}"`);
		return { n: Number(m[1]), commit: m[2] ?? '' };
	});
}

/** A ref as `git for-each-ref --format="%(refname) %(symref)"` gives it (a ref's name holds no space): its name, and the ref it points to when it is a symbolic one. */
interface RefLine {
	readonly ref: string;
	readonly symref: string;
}

/** Each ref that holds any of `commits` (`git for-each-ref --contains <each>`, one question: git lists each ref once, by name), but refs/stash. */
function refsHolding(port: GitPort, commits: readonly string[]): RefLine[] {
	const lines = answerLines(port.out(['for-each-ref', ...commits.flatMap((c) => ['--contains', c]), '--format=%(refname) %(symref)']));
	return lines.map((line) => ({ ref: line.slice(0, line.indexOf(' ')), symref: line.slice(line.indexOf(' ') + 1) })).filter((r) => r.ref !== 'refs/stash');
}

/** git's null object id: the HEAD `git worktree list --porcelain` gives a worktree whose branch is unborn (made with --orphan, or its branch deleted under it), and so holds no commit. */
const NO_COMMIT = '0'.repeat(40);

/** A worktree as `git worktree list --porcelain` gives it: its path as git gives it, its HEAD (git's null id for none: an unborn branch, or a bare repository's), and the branch it has checked out. */
interface WorktreeLine {
	readonly path: string;
	readonly head: string;
	readonly branch: string | undefined;
}

/** Each worktree in git's order (`git worktree list --porcelain`: a `worktree <path>` line begins each, its `HEAD <id>` and `branch <ref>` lines after it; a path is read whole, to the line's end). */
function worktreeList(port: GitPort): WorktreeLine[] {
	const out: { path: string; head: string; branch: string | undefined }[] = [];
	for (const line of answerLines(port.out(['worktree', 'list', '--porcelain']))) {
		const last = out.at(-1);
		if (line.startsWith('worktree ')) out.push({ path: line.slice('worktree '.length), head: NO_COMMIT, branch: undefined });
		else if (last !== undefined && line.startsWith('HEAD ')) last.head = line.slice('HEAD '.length);
		else if (last !== undefined && line.startsWith('branch ')) last.branch = line.slice('branch '.length);
	}
	return out;
}

/** A remote-tracking ref: one under refs/remotes/, which a fetch would bring back. */
const REMOTE_TRACKING = 'refs/remotes/';

/**
 * A ref's own way out (§5.1, F:L253-254 of version 8.1; Design F 8.4): a symbolic ref goes with the ref it points to, which holds the
 * same commit and is named beside it; a remote-tracking ref, or a ref THE MAIN LINE names (`mainLineRefs`), tell the
 * lead, never told to delete anything, since no way out prints a command that deletes a branch on a remote, an outward
 * act (a fetch would bring a remote-tracking ref back; 8.3 printed one, on the sponsor's word each time); a branch a
 * holding worktree has checked out is deleted once that worktree no longer has it, since git refuses to delete such a
 * branch (measured on git 2.53.0); any other: delete the ref.
 */
function refWay(r: RefLine, checkedOut: ReadonlyMap<string, string>, mainLine: ReadonlySet<string>): string {
	if (r.symref !== '') return `a symbolic ref to ${r.symref}: it goes with that ref`;
	if (r.ref.startsWith(REMOTE_TRACKING) || mainLine.has(r.ref)) return 'tell the lead';
	const worktree = checkedOut.get(r.ref);
	if (worktree !== undefined) return `delete the ref once the worktree ${worktree}, which has it checked out, holds another commit or is removed: git refuses to delete a branch a worktree has checked out`;
	return 'delete the ref';
}

/** The holders of some commits, as §5.1's questions find them: the stash entries, highest number first; the refs, in for-each-ref's order (by name); and the worktrees, in git's order. */
interface Holders {
	readonly entries: readonly { readonly n: number; readonly commit: string }[];
	readonly refs: readonly RefLine[];
	readonly worktrees: readonly WorktreeLine[];
}

/**
 * §5.1 (F:L250-255): every holder of `commits` (the commits that add a proper first version HEAD's history lacks), as
 * git's questions find them, in this order: the stash entries that hold one (`git stash list --format="%gd %H"`, then
 * `git merge-base --is-ancestor <commit> <entry>` through the status wrapper), highest number first, never refs/stash,
 * whose deletion drops every entry; each worktree whose HEAD holds one (`git worktree list --porcelain`), a worktree
 * whose HEAD is git's null id holding nothing and never asked of merge-base, which exits 128 on it, the sweep's own
 * worktree asked as any other (it never holds one, since its HEAD's history is the one read); then each other ref that
 * holds one (`git for-each-ref --contains`, one question).
 */
function holdersFound(port: GitPort, commits: readonly string[]): Holders {
	const holds = (tip: string): boolean => commits.some((c) => yesOrNo(port, ['merge-base', '--is-ancestor', c, tip]));
	const entries = stashEntries(port).filter((e) => holds(e.commit));
	entries.sort((a, b) => b.n - a.n);
	const worktrees = worktreeList(port).filter((w) => w.head !== NO_COMMIT && holds(w.head));
	return { entries, refs: refsHolding(port, commits), worktrees };
}

/** The stash entries of `holders`, as one holder names them: highest number first, to be dropped in that order, since each drop renumbers the entries above it (W5-6). */
function entriesNamed(holders: Holders): string[] {
	return holders.entries.length === 0 ? [] : [holders.entries.map((e) => `stash@{${e.n}}`).join(', ')];
}

/**
 * §5.1 (F:L250-255 of version 8.1; Design F 8.5): every holder of `commits`, each with its own way out, in Design F's
 * order (each holder of more than one of them named once): the stash entries, in one item, "git stash drop each, in this
 * order"; each other ref, with its kind's way out (`refWay`), a ref `mainLine` holds (THE MAIN LINE's names,
 * `mainLineRefs`; none unless given) told to the lead; then each worktree whose HEAD holds one: one whose HEAD is a
 * branch `mainLine` holds told to the lead, as that branch's ref is (the lead's ruling Q3, by the same names), any other
 * to check out another commit there, or be removed.
 */
export function holdersOf(port: GitPort, commits: readonly string[], mainLine: ReadonlySet<string> = new Set()): string[] {
	const holders = holdersFound(port, commits);
	const checkedOut = new Map(holders.worktrees.flatMap((w) => (w.branch === undefined ? [] : [[w.branch, w.path] as const])));
	return [
		...entriesNamed(holders).map((e) => `${e} (git stash drop each, in this order)`),
		...holders.refs.map((r) => `${r.ref} (${refWay(r, checkedOut, mainLine)})`),
		...holders.worktrees.map((w) =>
			w.branch !== undefined && mainLine.has(w.branch)
				? `the worktree ${w.path} (its HEAD is ${w.branch}, a branch of the main line: tell the lead)`
				: `the worktree ${w.path} (its HEAD: check out another commit there, or remove it)`
		)
	];
}

/** Every holder of `commits`, in `holdersOf`'s order, each named bare: the one way out is told after them all (Design F 8.4 §5.1: the main line's merge, or none where it cannot be read). */
export function holderNames(port: GitPort, commits: readonly string[]): string[] {
	const holders = holdersFound(port, commits);
	return [...entriesNamed(holders), ...holders.refs.map((r) => r.ref), ...holders.worktrees.map((w) => `the worktree ${w.path}`)];
}

// ── THE MAIN LINE (Design F 8.4 §5.1; the sponsor's ruling of 2026-12-11) ────────────────────────────────────────────

/** THE MAIN LINE as the operations page declares it: the branch on the remote that is the main line, and the local branches it is committed on. */
export interface MainLine {
	readonly remote: string;
	readonly branch: string;
	readonly locals: readonly string[];
}

/** The one form of the operations page's line that declares THE MAIN LINE, as a refusal names it (§5.1). */
const MAIN_LINE_FORM = '- The main line: the branch `<branch>` on the remote `<remote>`, committed locally on `<local>`.';

/** That form, read whole, as a line: each name in a code span, never empty, with no white space and no backtick; the local branches joined by ", ". */
const MAIN_LINE = /^- The main line: the branch `([^`\s]+)` on the remote `([^`\s]+)`, committed locally on (`[^`\s]+`(?:, `[^`\s]+`)*)\.$/;

/** Line numbers as a refusal lists them: "4 and 6", "4, 5 and 7". */
function lineNumbers(ns: readonly number[]): string {
	return ns.length < 2 ? ns.join('') : `${ns.slice(0, -1).join(', ')} and ${ns.at(-1) ?? ''}`;
}

/**
 * THE MAIN LINE as `page` (the operations page's text) declares it (Design F 8.4 §5.1): its one line of MAIN_LINE_FORM,
 * read whole, by lines as §2's splitter reads them (LF, CR LF or a lone CR); where the page holds no such line, or more
 * than one, none is declared, and why, by those lines' numbers.
 */
export function mainLineOf(page: string): { readonly declared: MainLine } | { readonly undeclared: string } {
	const found: { readonly n: number; readonly line: MainLine }[] = [];
	core.splitLines(page).forEach((text, i) => {
		const m = MAIN_LINE.exec(text);
		if (m !== null) found.push({ n: i + 1, line: { remote: m[2] ?? '', branch: m[1] ?? '', locals: (m[3] ?? '').split(', ').map((l) => l.slice(1, -1)) } });
	});
	const [one, ...more] = found;
	if (one === undefined) return { undeclared: `${OPERATIONS_PAGE} declares no main line in its one form (${MAIN_LINE_FORM})` };
	if (more.length > 0) return { undeclared: `${OPERATIONS_PAGE} declares the main line on more than one line (lines ${lineNumbers(found.map((f) => f.n))})` };
	return { declared: one.line };
}

/** The refs that carry one of THE MAIN LINE's names (§5.1): `refs/heads/<name>` and `refs/remotes/<remote>/<name>`, for its branch and each of its local branches. */
export function mainLineRefs(line: MainLine): Set<string> {
	return new Set([line.branch, ...line.locals].flatMap((n) => [`refs/heads/${n}`, `refs/remotes/${line.remote}/${n}`]));
}

/**
 * THE MAIN LINE as --first's refusal reads it (§5.1): the line the work tree's operations page declares (`mainLineOf`),
 * with its remote-tracking ref, `refs/remotes/<remote>/<branch>`, here (`git show-ref --verify --quiet`, through the
 * status wrapper: 0 here, 1 not); or why it cannot be read, so that no holder is told a way out (fail closed). Asked only
 * once a proper first record HEAD's history lacks is held elsewhere.
 */
export function mainLineHere(port: GitPort): { readonly line: MainLine; readonly ref: string } | { readonly why: string } {
	const read = mainLineOf(port.readWorkTree(OPERATIONS_PAGE) ?? '');
	if ('undeclared' in read) return { why: read.undeclared };
	const ref = `refs/remotes/${read.declared.remote}/${read.declared.branch}`;
	return yesOrNo(port, ['show-ref', '--verify', '--quiet', ref]) ? { line: read.declared, ref } : { why: `the main line's remote-tracking ref ${ref} is not here` };
}

/** Whether `ref` holds the version `v`: one of the commits that add it is an ancestor of the ref (`git merge-base --is-ancestor`, through the status wrapper), so that merging it brings the record (§5.1; version 8.5: asked of each version). */
export function mainLineHolds(port: GitPort, v: FirstElsewhere, ref: string): boolean {
	return v.adders.some((c) => yesOrNo(port, ['merge-base', '--is-ancestor', c, ref]));
}

// ── The CONTROL: the check's verdict on a checkout (Design F §6) ─────────────────────────────────────────────────
//
// In Design F's order: git and the clone it reads (the environment), a sparse checkout that leaves out the page or the
// baseline, and a reading git cannot give, each alone and first; then 2a, the stray rule, first while it is red; 2b, 2c
// and 2d; clause 1, before any proper version (silent while 6.2a holds this tree's uncommitted first record), or F-8
// once one exists; then 2e, 3, 4, 5, 6 and clause 7's BASE-001; then clause 7's S5, always, and its R-EXP and R-RUN
// once a proper version exists; then clause 7's machine-path guard, always, before any proper version as well as after
// (F:L611-612). Each red carries its tag (the model's, for the tests) and its way out.
// Still to come: clauses 8 and 9 (Step 13).

/** The way out where `--fit` puts a record folder back (Design F §6, "How each red clears": 2b, 2e, 4, 5 and 6). */
const FIT_PUTS_BACK = '--fit puts it back, then commit what it staged';
/** The way out where `--fit` writes the baseline or the page's cycle lines again. */
const FIT_WRITES = '--fit writes it again, then commit what it staged';
/** A record folder's four files, as a red names them (§3). */
const RECORD_FILE_LIST = `${RECORD_NAMES.slice(0, -1).join(', ')} and ${RECORD_NAMES.at(-1) ?? ''}`;
/** 6.6's way out for a page without its two markers (W5-5): the check's clause 6 says it, and so does `--fit`'s refusal (Design F §5.2). */
export const MARKERS_WAY = `put them back where they were and stage the page (git add), then --fit; if the page was cut short, git checkout -- ${OPERATIONS_PAGE} first`;
/** Clause 6's red for a page without its two markers (§6.6; W5-5). */
const MARKERS_MISSING = `PAGE: its two markers are missing: ${MARKERS_WAY}`;
/**
 * The way out for a commit of HEAD's history that no line has merged yet (§6.3, F:L709-713): its commit taken out of
 * this branch's history, and, if a remote branch holds it, tell the lead, so that no line merges it later (Design F 8.4:
 * no way out prints a command that deletes a branch on a remote, an outward act; 8.3 printed one, on the sponsor's word
 * each time). One definition, which clause 3's way out and clause 9's both give (§6.9, F:L757-758: "as 3's way out").
 */
const TAKE_ITS_COMMIT_OUT =
	"take its commit out of this branch's history (the last commit: git reset --keep HEAD~1), and, if a remote branch holds it, tell the lead, so that no line merges it later";
/** Clause 3's way out for two first records (§6.3): a mistake no line has merged first, a remote branch that holds it told to the lead (Design F 8.4). */
const TWO_FIRSTS_WAY = `if one was committed by mistake and no line has merged it, ${TAKE_ITS_COMMIT_OUT}; once a line has merged it, no command clears this: the sponsor rules which one BASE-001 approved, and a package records it`;
/**
 * Clause 3's way out for none (Design F 8.2 §6.3: the lead's ruling on REG-D-223's open points, measured in order (4)
 * with its words in the refusal by the sponsor's ruling of 2026-12-08): two or more's, for a proper first record that is
 * not whole, then --first again, whose refusal (§5.1) names any holder still left.
 */
const NO_FIRST_WAY = `if a proper first record is not whole (a sweep.json committed alone, or a record made by hand whose run's tree is not its commit) and no line has merged it, ${TAKE_ITS_COMMIT_OUT}; then run --first again, whose refusal names any holder still left (a ref, a worktree or a stash entry that holds a proper first record HEAD's history lacks); once a line has merged it, no command clears this: the sponsor rules, and a package records the ruling`;
/**
 * Clause 3's way out for none where HEAD's history holds proper records but no proper first record at all (Design F
 * 8.3 §6.3, Appendix K's 6: a later record brought onto a line without the first's): the commits that add those records
 * taken out, a remote branch that holds them told to the lead (TAKE_ITS_COMMIT_OUT's form, for many commits: Design F
 * 8.4), or a line that holds the first record merged, the main line once S4 has landed (§5.1); --first refuses
 * meanwhile (§5.1: HEAD's history holds a proper record already).
 */
const NO_FIRST_AT_ALL_WAY =
	"HEAD's history holds proper records but no proper first record at all: take the commits that add those records out of this branch's history (the last commit: git reset --keep HEAD~1), and, if a remote branch holds them, tell the lead, so that no line merges them later; or merge a line that holds the first record (BASE-001's data commit; once S4 has landed, the main line); --first refuses while any proper record remains";

/** Clause 3's way out for none (§6.3; Design F 8.3, Appendix K's 6): 8.2's where a proper first version exists, not whole; where none exists at all, NO_FIRST_AT_ALL_WAY. */
function noFirstWay(reading: Reading): string {
	return reading.proper().some((v) => v.rec.kind === 'first') ? NO_FIRST_WAY : NO_FIRST_AT_ALL_WAY;
}

/** Why a record folder of HEAD's tree is not proper or not whole as the tree holds it (§3, §6.2b), from its regular files one deep; undefined when it is both. */
function treeFolderReason(reading: Reading, folder: string, files: ReadonlyMap<string, string>): string | undefined {
	const text = (name: string): string | undefined => {
		const blob = files.get(name);
		return blob === undefined ? undefined : reading.text(blob);
	};
	const rec = jsonOf(text('sweep.json'));
	return improperReason(rec, folder) ?? wholeReason(rec as SweepRecord, { run: jsonOf(text('run.json')), results: jsonOf(text('results.json')), readme: files.has('README.md') });
}

/**
 * 2b's judgement of one record folder of HEAD's tree (or of the index), from its regular files one deep (§6.2b): why it
 * is not proper or not whole as the tree holds it; or, where it is both, that its sweep.json blob is not one the history
 * lists at that path; undefined where it holds. The check's 2b names each with its way out, by what the history holds
 * of it (asAddedWay, one for both kinds: F:L764-773), and `--fit` puts back each that a listed commit holds whole
 * (§5.2): one judgement for both.
 */
function asAddedFault(reading: Reading, folder: string, files: ReadonlyMap<string, string>): { readonly why: string } | { readonly unlisted: true } | undefined {
	const why = treeFolderReason(reading, folder, files);
	if (why !== undefined) return { why };
	return reading.versions.has(versionKey(folder, files.get('sweep.json') ?? NO_BLOB)) ? undefined : { unlisted: true };
}

/** 2b's way out (F:L690-694) for a record folder the work tree's files of the four names, which HEAD's folder lacks, make proper and whole: commit them, since a removal would take the record out of the tree (W7-6). */
const FOUND_WAY = "the work tree's files of the four names, which HEAD's folder lacks, make it proper and whole: commit the file(s) of it the work tree holds (6.2a names each): the folder is whole with them";

/** 2b's way out for a record folder of HEAD's tree that is not proper or not whole, in Design F's order (F:L690-697): by what the history holds of it, and by the files of it the work tree holds (`foundWhole`). */
function asAddedWay(port: GitPort, reading: Reading, folder: string): string {
	const proper = [...reading.versions.values()].filter((v) => v.folder === folder && v.why === undefined);
	if (proper.length === 0) return 'no proper version names it: git rm -r it';
	if (foundWhole(port, reading, folder)) return FOUND_WAY;
	if (proper.some((v) => reading.whole(v) !== undefined)) return `a listed commit holds a proper version of it whole: ${FIT_PUTS_BACK}`;
	return 'no listed commit holds a proper version of it whole: git rm -r it and commit, then --fit (its evidence stays)';
}

/**
 * 2b, AS ADDED (§6.2b): each record folder of HEAD's tree holds exactly the four files, each a regular file, and is,
 * as HEAD's tree holds it, proper and whole, its sweep.json blob listed at that path; and a `sweep-*` folder of the
 * tree holds a sweep.json. A folder with an entry that is not a regular file is named for that alone: WHOLE is not
 * judged over its files until it is a regular file or gone. A `sweep-*` folder with no sweep.json: where a rule ignores
 * it, force-added; where the work tree holds it untracked and not ignored, 6.2a's way out for it, its stray verdict, as
 * W7-6 settled for the other three files (Design F 8.3 §6.2b, Appendix K's 7); otherwise the folder removed.
 */
function asAddedProblems(port: GitPort, reading: Reading): string[] {
	const out: string[] = [];
	for (const [folder, names] of reading.irregular) out.push(`RECORDS: ${folder} holds ${names.join(', ')}, not a regular file (a symlink or a gitlink): git rm it`);
	for (const folder of reading.missing) {
		out.push(
			`RECORDS: ${folder} holds files and no sweep.json: if a rule ignores it, git check-ignore -v -- ${RECORDS_DIR}/${folder}/sweep.json, then git add -f; if the work tree holds it untracked and not ignored, 6.2a's way out for it, which 6.2a names; otherwise git rm -r the folder`
		);
	}
	for (const [folder, names] of reading.others) out.push(`RECORDS: ${folder} holds ${names.join(', ')}, not a record's file (a record folder holds exactly ${RECORD_FILE_LIST}): git rm it`);
	for (const [folder, files] of reading.tree) {
		if (reading.irregular.has(folder)) continue;
		const fault = asAddedFault(reading, folder, files);
		if (fault === undefined) continue;
		const way = asAddedWay(port, reading, folder);
		out.push(
			'why' in fault
				? `RECORDS: ${folder} in HEAD's tree is not proper or not whole (${fault.why}): ${way}`
				: `RECORDS: ${folder} in HEAD's tree is not as any commit added it at that path (the reading missed it, or a commit edited it): ${way}`
		);
	}
	return out;
}

/** 2c (§6.2c): record folders of HEAD's tree whose names differ only in case, each group named once. */
function caseTwinProblems(reading: Reading): string[] {
	const groups = new Map<string, string[]>();
	for (const folder of reading.tree.keys()) groups.set(folder.toLowerCase(), [...(groups.get(folder.toLowerCase()) ?? []), folder]);
	return [...groups.values()].filter((names) => names.length > 1).map((names) => `RECORDS: the record folders ${names.join(', ')} differ only in case: git rm -r --cached the stray one`);
}

/** 2d (§6.2d; §3): each version, anywhere in HEAD's history, of a `jpwb-sonar-sweep` schema this reader does not know: red wherever it is, until its reader comes (F:L759-760). */
function unknownSchemaProblems(reading: Reading): string[] {
	return [...reading.versions.values()]
		.filter((v) => v.why === UNKNOWN_SCHEMA)
		.map((v) => `RECORDS: ${v.folder}'s sweep.json ${short(v.blob)} is of a jpwb-sonar-sweep schema this reader does not know: red wherever it is, until a package gives this reader that schema`);
}

/** The register's baseline items, as the CONTROL reads them from the work tree (clause 1, F-8, 3 and 7), or why it cannot read them: S5's form judges the rest. */
function baselineItemsOf(text: string | undefined): { readonly items: readonly Readonly<Record<string, unknown>>[] } | { readonly unread: string } {
	if (text === undefined) return { unread: 'there is no such file' };
	const register = jsonOf(text);
	if (register === undefined) return { unread: 'it does not parse as JSON' };
	if (!isJsonObject(register) || !Array.isArray(register.baselines)) return { unread: 'it holds no "baselines" list' };
	return { items: register.baselines.filter(isJsonObject) };
}

/** Clause 1 (§6.1), before any proper version: no baseline file, and no baseline in the register (W6-6); the clause says nothing while 6.2a holds this tree's uncommitted first record (its caller asks `pendingFirst`). */
function beforeProblems(baselineText: string | undefined, items: readonly unknown[]): string[] {
	const out: string[] = [];
	if (baselineText !== undefined) out.push('BEFORE: a baseline file, and no record: delete it (git rm it if HEAD holds it)');
	if (items.length > 0) out.push("BEFORE: the register lists a baseline, and no record: take BASE-001's item out of the register");
	return out;
}

/**
 * 2e's judgement (§6.2e): each proper, whole version with no proper version of its folder in HEAD's tree (or in the
 * index), by name. The check's 2e names each, and `--fit` puts each one's folder back (§5.2): one judgement for both.
 */
function recordsStayVersions(reading: Reading): ProperVersion[] {
	const inTree = new Set(reading.treeRecords().map((t) => t.folder));
	return reading.proper().filter((v) => !inTree.has(v.folder) && reading.whole(v) !== undefined);
}

/** 2e, RECORDS STAY (§6.2e): each proper, whole version has a proper version of its folder in HEAD's tree, by name. */
function recordsStayProblems(reading: Reading): string[] {
	return recordsStayVersions(reading).map((v) => `RECORDS STAY: ${v.folder}, a proper, whole record (added by ${short(v.adders[0] ?? '')}), has no proper version in HEAD's tree: ${FIT_PUTS_BACK}`);
}

/** A record folder `--fit` puts back, and its source: the newest listed commit that holds a proper version of that folder whole (Design F §5.2; R13). */
export interface PutBack {
	readonly folder: string;
	readonly source: string;
}

/** The newest listed commit that holds a proper version of `folder` whole: one source per folder, over every proper version of it (R13; F:L309-311), or undefined where none does. */
function putBackSource(reading: Reading, folder: string): string | undefined {
	const whole = new Set([...reading.versions.values()].filter((v) => v.folder === folder && v.why === undefined).map((v) => reading.whole(v)));
	return (reading.folderAdders.get(folder) ?? []).find((commit) => whole.has(commit));
}

/**
 * The record folders `--fit` puts back (Design F §5.2), by name, each with its source: each folder 2e's judgement
 * requires in HEAD's tree, and each record folder of the tree that 2b's judgement fails (not proper, not whole, or not
 * listed at its path), as the check judges them; its source the newest listed commit that holds a proper version of
 * that folder whole (R13). A folder that no listed commit holds whole has no source and stays as it is: the check's 2b
 * names its way out.
 */
export function foldersToPutBack(reading: Reading): PutBack[] {
	const folders = new Set(recordsStayVersions(reading).map((v) => v.folder));
	for (const [folder, files] of reading.tree) if (asAddedFault(reading, folder, files) !== undefined) folders.add(folder);
	const names = [...folders];
	names.sort(byCodePoint);
	return names.flatMap((folder) => {
		const source = putBackSource(reading, folder);
		return source === undefined ? [] : [{ folder, source }];
	});
}

/** What BASE-001's item names as its record, as a red shows it. */
function namedRecord(base: Readonly<Record<string, unknown>>): string {
	if (base.record === undefined) return 'no record';
	return typeof base.record === 'string' ? base.record : JSON.stringify(base.record);
}

/** Clause 3, APPROVED (§6.3): exactly one proper, whole first version exists, and BASE-001 names it by folder name. */
function approvedProblems(reading: Reading, base: Readonly<Record<string, unknown>> | undefined): string[] {
	const firsts = reading.firsts();
	if (firsts.length > 1) {
		const each = firsts.map((v) => `${v.folder}:${short(v.blob)}`).sort(byCodePoint);
		return [`APPROVED: ${firsts.length} first records (${each.join(', ')}): ${TWO_FIRSTS_WAY}`];
	}
	const [approved] = firsts;
	if (approved === undefined) return [`APPROVED: no proper, whole first record is in HEAD's history (exactly one must be, BASE-001's): ${noFirstWay(reading)}`];
	if (base === undefined || base.record === approved.folder) return [];
	return [`APPROVED: the approved record is ${approved.folder}, and BASE-001 names ${namedRecord(base)}: ${BASELINE_ITEM_WAY}`];
}

/** Clause 4, THE BLOCKS (§6.4): `approved`, `lastSweep` and `notAnalysed` of a baseline file that parses as an object are as §4 computes them (one that does not parse is clause 5's). */
function baselineBlockProblems(baseline: unknown, want: BaselineFile): string[] {
	if (!isJsonObject(baseline)) return [];
	const given = { approved: want.approved?.record ?? 'none', lastSweep: want.lastSweep?.record ?? 'none', notAnalysed: "lastSweep's list" };
	return (['approved', 'lastSweep', 'notAnalysed'] as const)
		.filter((b) => canonicalJson(baseline[b]) !== canonicalJson(want[b]))
		.map((b) => `BASELINE: its ${b} block is not as the records give it (they give ${given[b]}): ${FIT_WRITES}`);
}

/** Clause 6, THE PAGE (§6.6): between its two markers, read by §2's splitter, exactly the cycle lines of HEAD's tree's records, by startedAt then folder. */
function pageProblems(page: string | undefined, reading: Reading): string[] {
	const region = page === undefined ? undefined : pageRegion(page);
	if (region === undefined) return [MARKERS_MISSING];
	const want = reading.treeRecords().map((t) => cycleLine(t.folder, t.rec));
	if (JSON.stringify(region.lines) === JSON.stringify(want)) return [];
	return [`PAGE: the lines between its two markers are not the cycle lines of HEAD's tree's records, by startedAt then folder: ${FIT_WRITES}`];
}

/** Clause 7's BASE-001 (§6.7; F:L937-939): BASE-001 names this file, and its record is its baseline file's approved record, by S5's one join. */
function baseOneProblems(base: Readonly<Record<string, unknown>> | undefined, baselineText: string | undefined): string[] {
	if (base === undefined) return [];
	if (base.file !== BASELINE_FILE) return [`REGISTER: BASE-001 names the file ${JSON.stringify(base.file)}, not ${BASELINE_FILE}: ${BASELINE_ITEM_WAY}`];
	if (baselineText === undefined) return [];
	return baselineRecordProblems(base as unknown as BaselineItem, (path) => (path === BASELINE_FILE ? baselineText : undefined)).map((p) => `REGISTER: ${p}`);
}

/** Clauses F-8 to 7, once a proper version exists (§6.1's "Once one exists", 2e, 3 to 6, and 7's BASE-001). */
function recordedProblems(port: GitPort, reading: Reading, baselineText: string | undefined, items: readonly Readonly<Record<string, unknown>>[] | undefined): string[] {
	const base = items?.find((b) => b.id === 'BASE-001');
	const out: string[] = [];
	if (baselineText === undefined) out.push(`F-8: a proper record exists, and no baseline file: ${FIT_WRITES}`);
	if (items !== undefined && base === undefined) out.push(`F-8: a proper record exists, and the register lists no BASE-001: ${BASELINE_ITEM_WAY}`);
	out.push(...recordsStayProblems(reading), ...approvedProblems(reading, base));
	if (baselineText !== undefined) {
		const sources = { approved: reading.approved(), tree: reading.treeRecords(), evidence: reading.proper().map((v) => v.rec) };
		const have = core.asLf(baselineText);
		const want = renderBaselineFile(sources);
		out.push(...baselineBlockProblems(jsonOf(baselineText), baselineFileOf(sources)));
		if (have !== want) out.push(`BASELINE: its text is not as the records give it (${firstDifference(have, want)}): ${FIT_WRITES}`);
	}
	out.push(...pageProblems(port.readWorkTree(OPERATIONS_PAGE), reading), ...baseOneProblems(base, baselineText));
	return out;
}

// ── Clause 7, THE REGISTER: S5's form and its pinned join on the day (Design F §5.3, §6.7; R19) ─────────────────────
//
// What clause 7 runs of S5 (R19): its form, and on a register its form holds, its pinned join on the day the CONTROL is
// given, both always, before any proper version too (F:L611-612). S5's approvals, its markers' join and its page stay
// `sonar:exceptions --check`'s and its own CONTROL's. Each red is REGISTER: with S5's own words, its way out with them
// ("fix its path or code" for the join, F:L751).

/**
 * The committed rule set's keys as the work tree holds them, which S5's form reads (its `rules`), read leniently: none
 * where the file cannot be read. The one reader: the sweep's own S5 reads its keys here too, after its judge of the
 * text has held the set usable (Design F 8.2 §5.1).
 */
export function ruleKeysOf(port: GitPort): ReadonlySet<string> {
	const rules = jsonOf(port.readWorkTree(RULE_SET_FILE));
	return new Set(isJsonObject(rules) && Array.isArray(rules.rules) ? rules.rules.filter((k): k is string => typeof k === 'string') : []);
}

/**
 * The files of the Sonar scope S5's pinned join reads, as `sonar:exceptions --check` computes the scope (S1's census of
 * the properties and the tracked files, `git ls-files -z`), each with its text in the work tree: only the pinned
 * entries' files, since the join asks no other (F:L338-340), and git is asked nothing where the register pins none.
 */
function pinnedScopeFiles(port: GitPort, register: Register): ScopeFile[] {
	const pinned = new Set(register.exceptions.flatMap((e) => (e.pinned === undefined ? [] : [e.pinned.path])));
	if (pinned.size === 0) return [];
	const tracked = port
		.out(['ls-files', '-z'])
		.split('\0')
		.filter((p) => p !== '');
	const scope = censusOf(port.readWorkTree(PROPERTIES_FILE) ?? '', tracked).files.filter((p) => pinned.has(p));
	return scope.map((path) => ({ path, text: port.readWorkTree(path) ?? '' }));
}

/**
 * Clause 7's S5 (§5.3, §6.7; R19): S5's form, its faults named alone, and, on a register its form holds, S5's pinned
 * join on `today`, the clock's UTC day the CONTROL is given (a passing day only takes an entry out of the join, never
 * turns anything red: the lead's first condition on (n)); each fault REGISTER: with S5's words. The register as S5's
 * form holds it, for R-EXP and R-RUN; none where its form fails.
 */
function s5Clause(port: GitPort, registerJson: unknown, today: string): { readonly problems: readonly string[]; readonly register?: Register } {
	const form = registerProblems(registerJson, ruleKeysOf(port));
	if (form.length > 0) return { problems: form.map((p) => `REGISTER: ${p}`) };
	const register = registerJson as Register;
	return { problems: pinnedJoinOf(register, pinnedScopeFiles(port, register), today).map((p) => `REGISTER: ${p}`), register };
}

/** An id as R-EXP's ways out print it: the id `next` writes, or, where none is left (R18), that none is and why. */
function nextIdWords(next: () => string): string {
	try {
		return next();
	} catch (e) {
		if (e instanceof NoIdLeft) return `none, since ${e.message}`;
		throw e;
	}
}

/**
 * Whether a file stands at a repository path in the work tree, as git names paths (F-R4-6): each segment found byte for
 * byte in its folder's listing, then a file there. A read by the path opens `src/P.ts` for `src/p.ts` on a case-blind
 * file system, where git's index holds `src/P.ts` alone.
 */
function fileStandsAt(root: string, path: string): boolean {
	let at = root;
	for (const segment of path.split('/')) {
		if (statSync(at, { throwIfNoEntry: false })?.isDirectory() !== true || !readdirSync(at).includes(segment)) return false;
		at = join(at, segment);
	}
	return statSync(at, { throwIfNoEntry: false })?.isFile() === true;
}

/**
 * Clause 7's R-EXP and R-RUN (§5.3, §6.7), once a proper version exists, over a register S5's form holds, each red
 * REGISTER:: R-EXP over every proper version, a file standing at a record's path where the work tree holds one there,
 * its ways out printing successive ids (Design F 8.3 §5.3, Appendix K's 5): the first that prints one `--next-id`'s
 * answer, each after it the id after the last printed, in the order the reds print them, and past EXC-999 R18's words
 * for none (`nextIdNumberOf`, asked only by a red that prints an id, and once in the run however many print one: ENV-2);
 * then R-RUN against the approved record, waiting while APPROVED is red (F:L367: for the ruling).
 */
function registerRuleProblems(port: GitPort, reading: Reading, register: Register, registerJson: unknown, approvedHolds: boolean, history: () => readonly RegisterVersion[]): string[] {
	const versions = reading.proper();
	const exists = (path: string): boolean => fileStandsAt(port.root, path);
	let next: number | undefined;
	const nextId = (): string => {
		const n = next ?? nextIdNumberOf(history, registerJson, reading);
		next = n + 1;
		return nextIdWords(() => idNumbered(n));
	};
	const approved = approvedHolds ? reading.approved()?.rec : undefined;
	const reds = [
		...rExpProblems(versions, register, exists, nextId),
		...rRunProblems(
			versions.map((v) => v.rec),
			register,
			approved
		)
	];
	return reds.map((p) => `REGISTER: ${p}`);
}

// ── Clause 7, THE REGISTER: no record or `sweep-*` folder holds a machine path, by §5.5's one guard (Design F §5.5,
// §6.7; the build plan's R8) ──────────────────────────────────────────────────────────────────────────────────
//
// The guard the sweep runs on the four files it is about to write (baseline.ts's `guardProblemsByFile`, one function),
// here over every regular file, at any depth, of each record folder and each `sweep-*` folder of HEAD's tree
// (`Reading.guarded`), without the account's names, which belong to the machine that swept (F:L513-515); always,
// before any proper version as well as after (F:L611-612). A file that is not UTF-8 is decoded lossily, which keeps
// ASCII intact, and is still guarded (R8). Files under the records folder outside such folders (cycle-6/, a file of the
// records folder itself) are not read (F:L686-687). Each red names the folder, the file and its field or line, never
// its text, and its way out (F:L753-755).

/** Clause 7's guard's ways out (Design F §6, "How each red clears", F:L753-755), the commands without backticks. */
const GUARD_WAYS = {
	/** A sweep.json whose version is not proper: PROPER refuses a path field of it (§3), so it is no evidence, and git rm -r clears it (F:L515-516, L753). */
	improper: 'the version is not proper, git rm -r it',
	/** Anything else in a file --redact rewrites, a record's run.json, results.json or README.md: a server text, a README line, a path field of run.json, a key of results.json (F:L517-526, L753-754). */
	redact: '--redact, then commit',
	/** A file that is not a record's (another name one deep, or any deeper path), which --redact never rewrites (F:L520-521): 6.2b's way out for it (F:L697). */
	remove: "not a record's file, which --redact never rewrites: git rm it",
	/** A proper version's sweep.json, which --redact never touches (F:L526) and 6.2b reads as added: a leak no command takes back (F:L534-535). */
	evidence: "a proper version's sweep.json, which --redact never touches and 6.2b reads as added: no command clears it: tell the lead",
	/** A record's run.json or results.json that does not parse, not valid UTF-8 included (Design F 8.3 §5.5), which --redact cannot rewrite (F:L522-524: its strings, the file then written as the sweep writes it); 6.2b names its folder, not whole or not proper, and 6.2b's way out puts the file back or takes it out (carry-later 96). */
	unparsed: "it does not parse, so --redact cannot rewrite it: 6.2b's way out for its folder clears it"
} as const;

/**
 * Clause 7's way out for a file the guard names in a folder of HEAD's tree (F:L753-755): a sweep.json by whether its
 * version is proper; a file --redact rewrites by its name, one deep (REDACTABLE, the one list), unless the one redaction
 * cannot rewrite it, a JSON file that does not parse, its bytes read as UTF-8 strictly, since JSON is UTF-8 (Design F
 * 8.3 §5.5, Appendix K's 10: one that is not valid UTF-8 does not parse, though the guard reads it lossily); README.md,
 * which --redact rewrites by its bytes, takes --redact's way whatever its bytes; any other as not a record's.
 */
function guardWay(reading: Reading, folder: string, name: string): string {
	if (name === 'sweep.json') {
		const blob = reading.guarded.get(folder)?.get(name);
		const sweepText = blob === undefined ? undefined : reading.text(blob);
		return improperReason(jsonOf(sweepText), folder) === undefined ? GUARD_WAYS.evidence : GUARD_WAYS.improper;
	}
	const own = reading.guarded.get(folder)?.get(name);
	const text = own === undefined ? undefined : reading.text(own);
	if (REDACTABLE.has(name) && redactRecordFile(name, text ?? '') === undefined) return GUARD_WAYS.unparsed;
	return REDACTABLE.has(name) ? GUARD_WAYS.redact : GUARD_WAYS.remove;
}

/** A file of HEAD's tree clause 7's guard names (§5.5, §6.7): its folder, its path below the folder, what the guard says of it, its way out, and its folder's files as the guard read them. */
interface GuardedFile {
	readonly folder: string;
	readonly name: string;
	readonly problems: readonly string[];
	readonly way: string;
	readonly texts: readonly { readonly name: string; readonly text: string }[];
}

/**
 * Clause 7's machine-path guard (§5.5, §6.7), file by file: §5.5's one guard over each record folder and `sweep-*` folder
 * of HEAD's tree, in the folders' order, without the names, a file that is not UTF-8 read lossily (R8); each file it
 * names, with what it says of it and its way out. The CONTROL's reds and --redact's rewrite are both read from it, one
 * judgement, so that --redact rewrites exactly the files the guard gives its way out (F:L1033-1034).
 */
function guardedFiles(reading: Reading): GuardedFile[] {
	const out: GuardedFile[] = [];
	for (const [folder, files] of reading.guarded) {
		const texts = [...files].map(([name, blob]) => ({ name, text: reading.guardedText(blob) ?? '' }));
		for (const f of guardProblemsByFile(texts, { sweep: false })) {
			if (f.problems.length > 0) out.push({ folder, name: f.name, problems: f.problems, way: guardWay(reading, folder, f.name), texts });
		}
	}
	return out;
}

/** Clause 7's machine-path guard's reds (§5.5, §6.7), in the guard's order: each the folder, the guard's words and the file's way out. */
function machinePathProblems(reading: Reading): string[] {
	return guardedFiles(reading).flatMap((g) => g.problems.map((p) => `REGISTER/RECORDS: ${g.folder}: ${p}: ${g.way}`));
}

/** A record file --redact rewrites (Design F §5.5): its folder, its name, its path from the JPWB root, and the bytes it writes there. */
export interface Redaction {
	readonly folder: string;
	readonly name: string;
	readonly path: string;
	readonly bytes: Uint8Array;
}

/**
 * --redact's rewrite (Design F §5.5, F:L517-528; version 8.1): each file clause 7's guard names in HEAD's tree with
 * --redact's way out (a record's run.json, results.json or README.md, one deep in a record folder or a `sweep-*` folder:
 * `guardWay`'s), and no other, in the guard's order, rewritten from the file as the guard read it by the one redaction
 * (`redactedRecordBytes`): so a clean file is never written again, sweep.json never, and the guard holds what it wrote.
 */
export function redactionsOf(reading: Reading): Redaction[] {
	const out: Redaction[] = [];
	for (const g of guardedFiles(reading)) {
		const blob = g.way === GUARD_WAYS.redact ? reading.guarded.get(g.folder)?.get(g.name) : undefined;
		const own = blob === undefined ? undefined : reading.blobBytes(blob);
		const bytes = own === undefined ? undefined : redactedRecordBytes(g.texts, g.name, own);
		if (bytes !== undefined) out.push({ folder: g.folder, name: g.name, path: `${RECORDS_DIR}/${g.folder}/${g.name}`, bytes });
	}
	return out;
}

// ── Clause 8, THE ATTRIBUTE, by its behaviour, not its file's text (Design F §6.8, §9) ─────────────────────────────
//
// What git does to the files whose bytes the check reads (F:L726-739): `git check-attr -z` over the baseline, the page
// and cycle-6's five custody files gives the baseline and the page text set, eol lf, and filter, ident and
// working-tree-encoding unset, as their own lines of the JPWB .gitattributes set them, and each custody file filter,
// ident and working-tree-encoding unset, as the custody lines set them (§9); each custody file's attribute column in
// `git ls-files --eol` is exactly `-text`, since check-attr's `unset` is both `-text` and the value `unset` (Design F 8.3,
// R6-1); git's configuration, read once, sets no filter driver named `unset`, which git would run for a `filter=unset`
// line that check-attr prints as `unset` (8.3); and HEAD's custody blobs are the CR LF bytes cycle-6/README.md pins,
// each by its SHA-256 (the model checks one custody file for any CR LF: the build plan's §6, item 5). A repository line
// wins over a user's (core.attributesFile) and the system's attribute files, so neither turns it red; a line that would
// change them is red at once, whatever the timing: one in this clone's info/attributes, in a .gitattributes deeper than
// the JPWB root, or later in the JPWB file, a clean filter included. Each red of the attributes names each file that can
// hold such a line, and F's way out (F:L755-756), after attr.tree or GIT_ATTR_SOURCE where set, each a source to unset
// (8.3, R5-5); each red of the bytes a way out that clears it, the README's row where it pins none (F:L750's form); each
// filter driver named `unset` its own red, naming the setting. Always, before any proper version as well as after
// (F:L611-612), after clause 7's guard, in Design F's order.

/** cycle-6's folder, the lead's record of Sonar cycle 6, which no record's reader reads (Design F §6.2a, §9). */
const CYCLE6 = `${RECORDS_DIR}/cycle-6`;

/** cycle-6's five custody files, the folder's top-level `.json` and `.txt` files, in its README's order: the CR LF bytes the lead copied, which the custody lines keep (Design F §6.8, §9; F:L905-906). */
const CUSTODY_FILES: readonly string[] = ['triage-main.json', 'triage-merged-1.json', 'triage-final.json', 'classify-final.txt', 'refute-summary.txt'].map((name) => `${CYCLE6}/${name}`);

/** cycle-6's README, whose table pins each custody file's bytes by its SHA-256 (Design F §6.8). */
const CUSTODY_README = `${CYCLE6}/README.md`;

/** The five attributes clause 8 reads, in the order it asks git them (F:L726-727). */
const ATTRIBUTE_NAMES: readonly string[] = ['text', 'eol', 'filter', 'ident', 'working-tree-encoding'];

/** The files clause 8 reads: the baseline, the page, then the five custody files. */
const ATTRIBUTE_PATHS: readonly string[] = [BASELINE_FILE, OPERATIONS_PAGE, ...CUSTODY_FILES];

/** Clause 8's question (F:L726-727; the build plan's Step 13): the five attributes of each file it reads, git's answer NUL-separated. */
const ATTRIBUTE_ARGS: readonly string[] = ['check-attr', '-z', ...ATTRIBUTE_NAMES, '--', ...ATTRIBUTE_PATHS];

/** What the baseline's and the page's own lines set (F:L727-729), as `git check-attr` names each value. */
const OWN_LINE: Readonly<Record<string, string>> = { text: 'set', eol: 'lf', filter: 'unset', ident: 'unset', 'working-tree-encoding': 'unset' };

/**
 * What the custody lines set for each custody file that check-attr's values tell (F:L729-730 of version 8.1; Design F 8.3 §6.8):
 * filter, ident and working-tree-encoding unset. Its text is read from its attribute column (CUSTODY_COLUMN), since
 * check-attr's `unset` is both `-text` and the value `unset`, which leaves the file to its eol (R6-1); its eol is not
 * read, since a file whose text is unset has no line ending git converts.
 */
const CUSTODY_LINES: Readonly<Record<string, string>> = { filter: 'unset', ident: 'unset', 'working-tree-encoding': 'unset' };

/** Clause 8's question of the custody files' attribute column (Design F 8.3 §6.8, Appendix K's 1): `git ls-files --eol -z` over the five, each entry `i/<index> w/<work tree> attr/<column>`, a TAB, its path and a NUL; a file the index does not hold has none. */
const EOL_ARGS: readonly string[] = ['ls-files', '--eol', '-z', '--', ...CUSTODY_FILES];

/** The attribute column the custody lines give each custody file (Design F 8.3 §6.8): exactly `-text`, which `binary` gives too (measured in order (4)'s G2); any other, empty included, is red. */
const CUSTODY_COLUMN = '-text';

/** The field of an `ls-files --eol` entry that holds its attribute column, padded by git with spaces to 17. */
const ATTR_FIELD = 'attr/';

/**
 * Clause 8's one reading of git's configuration (Design F 8.3 §6.8 and §6's ways out, Appendix K's 1 and 9), through
 * the status wrapper, since git exits 1 where none is set: each setting of a filter driver named `unset`, which git
 * runs for a `filter=unset` line though check-attr prints that file's filter as `unset` (R6-1), and attr.tree, which
 * can make git read attributes from another tree (R5-5). The pattern is written as `String.raw`, as the partial-clone
 * question's is (Sonar's S7780); BUN SMOKE CONFIG holds its bytes under Bun and under Node.
 */
const CONFIG_ARGS: readonly string[] = ['config', '-z', '--get-regexp', String.raw`^filter\.unset\.|^attr\.tree$`];

/** The configuration key clause 8's ways out name first, as a source to unset, where it is set (Appendix K's 9). */
const ATTR_TREE = 'attr.tree';

/** Clause 8's way out for attr.tree where it is set, worded true on every git (order (4)'s G2: 2.45.2 and later honour it, 2.39.2 does not). */
const ATTR_TREE_WAY = `unset ${ATTR_TREE}, which can make git read attributes from another tree (git config --show-origin --get-all ${ATTR_TREE} names the file that sets it)`;

/** Clause 8's way out for GIT_ATTR_SOURCE where the environment the tooling runs git in sets it, worded as ATTR_TREE_WAY is. */
const ATTR_SOURCE_WAY = 'unset GIT_ATTR_SOURCE in the environment, which can make git read attributes from another tree';

/** A row of cycle-6's README's table: `| `<file>` | … | `<SHA-256>` |`, the file's name and its SHA-256. */
const PIN_ROW = /^\| `([^`]+)` \|.*\| `([0-9a-f]{64})` \|$/;

/** An object's header in git's batch answer: `<oid> <type> <size>`. */
const OBJECT_HEADER = /^[0-9a-f]{40} (blob|tree|commit|tag) (\d+)$/;

/** This clone's info/attributes as clause 8's red names it (F:L737), with how to find it: in a linked worktree it is the common directory's. */
const INFO_ATTRIBUTES = "this clone's info/attributes (git rev-parse --path-format=absolute --git-path info/attributes names it)";

/** The bytes red's way out where cycle-6's README pins no SHA-256 for a custody file, or another than its bytes' where its row changed: the row put back as the commit that holds it has it, then the README committed (F:L750's form). */
const ROW_WAY = `put its row back in ${CUSTODY_README} as the commit that holds it has it, then commit ${CUSTODY_README}`;

/**
 * git check-attr -z's answer (F:L726-727): for each file and attribute asked, `<path> NUL <attribute> NUL <value> NUL`,
 * the value `set`, `unset`, `unspecified` or the string a line gives; each file's values, by attribute. An answer in any
 * other form, or one that leaves out a value asked, is a ReadError naming the command.
 */
function attributesIn(out: Uint8Array): Map<string, Map<string, string>> {
	const notInForm = (detail: string): ReadError => new ReadError(`the answer of git ${ATTRIBUTE_ARGS.join(' ')} is not in its form: ${detail}`);
	if (out.length > 0 && out.at(-1) !== NUL) throw notInForm('it does not end with NUL');
	const fields = splitAtNul(out).slice(0, -1).map(pathText);
	if (fields.length % 3 !== 0) throw notInForm(`${fields.length} fields, not a path, an attribute and a value each`);
	const values = new Map(ATTRIBUTE_PATHS.map((p) => [p, new Map<string, string>()]));
	for (let i = 0; i < fields.length; i += 3) {
		const [path = '', name = '', value = ''] = fields.slice(i, i + 3);
		const of = values.get(path);
		if (of === undefined || !ATTRIBUTE_NAMES.includes(name)) throw notInForm(`a value of ${JSON.stringify(name)} for ${JSON.stringify(path)}, which it was not asked`);
		of.set(name, value);
	}
	const missing = ATTRIBUTE_PATHS.flatMap((p) => ATTRIBUTE_NAMES.filter((a) => values.get(p)?.has(a) !== true).map((a) => `${p}'s ${a}`));
	if (missing.length > 0) throw notInForm(`no value for ${missing.join(', ')}`);
	return values;
}

/**
 * git ls-files --eol -z's answer (Design F 8.3 §6.8): each custody file the index holds, its attribute column, the
 * spaces git pads it with taken off. A file the index does not hold has no entry: `columnReds` judges it by whether
 * HEAD holds it (order (4)'s G6, finding A-1). An answer in any other form (cut short, an entry with no TAB before its
 * path or no attr/ field, or one for a path it was not asked) is a ReadError naming the command.
 */
function columnsIn(out: Uint8Array): Map<string, string> {
	const notInForm = (detail: string): ReadError => new ReadError(`the answer of git ${EOL_ARGS.join(' ')} is not in its form: ${detail}`);
	if (out.length > 0 && out.at(-1) !== NUL) throw notInForm('it does not end with NUL');
	const columns = new Map<string, string>();
	for (const entry of splitAtNul(out).slice(0, -1).map(pathText)) {
		const tab = entry.indexOf('\t');
		if (tab === -1) throw notInForm('an entry with no TAB before its path');
		const field = entry.lastIndexOf(ATTR_FIELD, tab);
		if (field === -1) throw notInForm(`an entry with no ${ATTR_FIELD} field`);
		const path = entry.slice(tab + 1);
		if (!CUSTODY_FILES.includes(path)) throw notInForm(`a line for ${JSON.stringify(path)}, which it was not asked`);
		columns.set(path, entry.slice(field + ATTR_FIELD.length, tab).trimEnd());
	}
	return columns;
}

/**
 * The keys git's configuration sets that CONFIG_ARGS asks (Design F 8.3 §6.8, Appendix K's 1 and 9), one for each
 * setting, in git's order (the system's file, the user's, the clone's, the worktree's), each `-z` entry's text up to
 * the LF before its value (`<key>` LF `<value>` NUL, or `<key>` NUL for one with no value); none where git exits 1. An
 * exit but 0 or 1, or an answer that does not end with NUL, is a ReadError naming the command.
 */
function configuredKeys(port: GitPort): string[] {
	const a = port.status(CONFIG_ARGS);
	if (a.status === 1) return [];
	if (a.status !== 0) throw new ReadError(`git ${CONFIG_ARGS.join(' ')} cannot answer: it exited ${a.status}: ${a.err.trim()}`);
	if (!a.out.endsWith('\0')) throw new ReadError(`the answer of git ${CONFIG_ARGS.join(' ')} is not in its form: it does not end with NUL`);
	return a.out
		.split('\0')
		.slice(0, -1)
		.map((entry) => entry.split('\n', 1)[0] ?? '');
}

/**
 * Whether a name in the environment the tooling runs git in is GIT_ATTR_SOURCE as git reads it: by its exact name, or,
 * on Windows, in any ASCII case, since git for Windows reads a variable's name in any case (git 2.53.0 read
 * git_attr_source and Git_Attr_Source as GIT_ATTR_SOURCE: measured in order (4)'s G6, finding K-2). The one comparison
 * (`core.sameEnvName`), which git's environment for the tooling takes too (Design F 8.4, §9's runner item).
 */
function namesAttrSource(name: string): boolean {
	return core.sameEnvName(name, 'GIT_ATTR_SOURCE');
}

/**
 * The sources of attributes that clause 8's ways out name first, as sources to unset, where each is set (Design F 8.3
 * §6.8 and §6's ways out, Appendix K's 9): attr.tree, where the configuration read lists it, then GIT_ATTR_SOURCE, where
 * the environment the tooling runs git in sets it (`gitEnvironment`'s, which keeps it), in any case git reads.
 */
function attributeSettings(keys: readonly string[]): string[] {
	return [...(keys.includes(ATTR_TREE) ? [ATTR_TREE_WAY] : []), ...(Object.keys(core.gitEnvironment()).some(namesAttrSource) ? [ATTR_SOURCE_WAY] : [])];
}

/** Each folder's `.gitattributes` from the JPWB root down to `path`'s own folder, the root's first (F:L737-738). */
function attributeFilesDown(path: string): string[] {
	const folders = path.split('/').slice(0, -1);
	return Array.from({ length: folders.length + 1 }, (_, k) => [...folders.slice(0, k), '.gitattributes'].join('/'));
}

/**
 * The files clause 8's red names for a file it reads (F:L736-738): this clone's info/attributes when it exists (`git
 * rev-parse --path-format=absolute --git-path info/attributes`, the common directory's in a linked worktree), then each
 * `.gitattributes` from the JPWB root down to the file's folder that the work tree holds or the index lists (git reads
 * the index's where the work tree has none: `git ls-files -z`); git is asked only once a red needs them, once in the run.
 */
function attributeSourcesOf(port: GitPort): (path: string) => string[] {
	let known: { readonly info: boolean; readonly held: ReadonlySet<string> } | undefined;
	const read = (): { readonly info: boolean; readonly held: ReadonlySet<string> } => {
		const [info = ''] = gitPaths(port, ['info/attributes']);
		const candidates = [...new Set(ATTRIBUTE_PATHS.flatMap(attributeFilesDown))];
		const listed = new Set(splitAtNul(port.bytes(['ls-files', '-z', '--', ...candidates])).map(pathText));
		return { info: existsSync(info), held: new Set(candidates.filter((c) => listed.has(c) || port.readWorkTree(c) !== undefined)) };
	};
	return (path) => {
		known ??= read();
		const held = known.held;
		return [...(known.info ? [INFO_ATTRIBUTES] : []), ...attributeFilesDown(path).filter((c) => held.has(c))];
	};
}

/**
 * Clause 8's way out (F:L755-756), naming the files its red names: remove or narrow the line in one of them, or put the
 * JPWB line back; where no such file holds a line, the JPWB line back. First, each setting named where it is set
 * (`settings`, their ways out: Design F 8.3, Appendix K's 9), since no line in a file clears a red it causes.
 */
function attributeWay(sources: readonly string[], settings: readonly string[]): string {
	const lines = sources.length === 0 ? 'no attribute file from the JPWB root down holds a line for it: put the JPWB line back' : `remove or narrow the line in ${sources.join(' or ')}, or put the JPWB line back`;
	return settings.length === 0 ? lines : `${settings.join('; ')}; then, if this red stays, ${lines}`;
}

/** git's five values for a file, as clause 8's red gives them, in the order it asks them. */
function valuesText(got: ReadonlyMap<string, string>): string {
	return ATTRIBUTE_NAMES.map((a) => `${a} ${got.get(a) ?? ''}`).join(', ');
}

/** Whether git's values for a file are each that `want` names. */
function attributesHold(got: ReadonlyMap<string, string>, want: Readonly<Record<string, string>>): boolean {
	return Object.entries(want).every(([a, v]) => got.get(a) === v);
}

/**
 * HEAD's blob at each of `paths`, through one `git cat-file --batch` over `HEAD:./<path>` (`port.bytes`, its answer as
 * bytes): its bytes, or undefined where HEAD holds no file there (git answers `missing`) or holds another type. An answer
 * in any other form (none for a name, a header not in its form, a short read) is a ReadError naming the name.
 */
function headBlobs(port: GitPort, paths: readonly string[]): Map<string, Buffer | undefined> {
	const answer = port.bytes(['cat-file', '--batch'], paths.map((p) => `HEAD:./${p}\n`).join(''));
	const blobs = new Map<string, Buffer | undefined>();
	let at = 0;
	for (const p of paths) {
		const name = `HEAD:./${p}`;
		const lf = answer.indexOf(LF, at);
		if (lf === -1) throw new ReadError(`git cat-file --batch gave no answer for ${name}`);
		const header = pathText(answer.subarray(at, lf));
		at = lf + 1;
		if (header.endsWith(' missing')) {
			blobs.set(p, undefined);
			continue;
		}
		const m = OBJECT_HEADER.exec(header);
		if (m === null) throw new ReadError(`git cannot give ${name}: it answered "${header}"`);
		const end = at + Number(m[2]);
		if (answer[end] !== LF) throw new ReadError(`a short read of ${name}: git gave fewer than its ${m[2]} bytes`);
		blobs.set(p, m[1] === 'blob' ? answer.subarray(at, end) : undefined);
		at = end + 1;
	}
	return blobs;
}

/**
 * Why HEAD's blob of a custody file is not the bytes the README pins (`pin`, its SHA-256, or undefined where it pins
 * none), or undefined where it is: a README that pins none first, whether or not HEAD holds the file, since nothing is
 * checked against no pin and its way out is the row's alone (`bytesWay`); then a file HEAD does not hold; then another
 * SHA-256.
 */
function bytesFault(blob: Buffer | undefined, pin: string | undefined): string | undefined {
	if (pin === undefined) return "HEAD's README pins no SHA-256 for it";
	if (blob === undefined) return 'HEAD holds no file there';
	const got = core.sha256(blob);
	return got === pin ? undefined : `its SHA-256 is ${got}, and the README pins ${pin}`;
}

/**
 * The bytes red's way out (F:L750, L755-756), one that clears it, by what `bytesFault` found: where HEAD's README pins
 * no SHA-256 for the file, its row put back (ROW_WAY) alone, since no attribute line and no commit of bytes gives it a
 * pin; where HEAD holds no file there, the attribute lines' way out (`lines`, asked only then), then the bytes the
 * README pins committed again, since F's way out alone cannot change a blob HEAD already holds; and where both are
 * there and differ, either may have changed: the same, or, where its row changed, the row put back.
 */
function bytesWay(blob: Buffer | undefined, pin: string | undefined, lines: () => string): string {
	if (pin === undefined) return ROW_WAY;
	const again = `${lines()}; then commit the bytes it pins again`;
	return blob === undefined ? again : `${again}, or, where its row changed, ${ROW_WAY}`;
}

/** cycle-6's README's pins (Design F §6.8): each row of its table, read by §2's splitter, a custody file's name to its SHA-256; the first row of a name holds. */
function custodyPins(text: string): Map<string, string> {
	const pins = new Map<string, string>();
	for (const line of core.splitLines(text)) {
		const m = PIN_ROW.exec(line);
		if (m !== null && !pins.has(m[1] ?? '')) pins.set(m[1] ?? '', m[2] ?? '');
	}
	return pins;
}

/** Clause 8's reds of git's values (F:L727-730): the baseline and the page, each where they are not as its own line sets them; then each custody file where they are not as the custody lines set them. `way`: a file's way out. */
function valueReds(values: ReadonlyMap<string, ReadonlyMap<string, string>>, way: (path: string) => string): string[] {
	const own = [BASELINE_FILE, OPERATIONS_PAGE].flatMap((path) => {
		const got = values.get(path) ?? new Map<string, string>();
		return attributesHold(got, OWN_LINE) ? [] : [`ATTRIBUTES: ${path}: ${valuesText(got)}; it must be text set and eol lf, with filter, ident and working-tree-encoding unset, as its own line sets them: ${way(path)}`];
	});
	const custody = CUSTODY_FILES.flatMap((path) => {
		const got = values.get(path) ?? new Map<string, string>();
		return attributesHold(got, CUSTODY_LINES) ? [] : [`ATTRIBUTES: ${path}: ${valuesText(got)}; it must be filter, ident and working-tree-encoding unset, as the custody lines set them: ${way(path)}`];
	});
	return [...own, ...custody];
}

/** An attribute column as clause 8's red names it (Design F 8.3 §6.8): `attr/<column>`, an empty one with what it means, since it leaves the file to core.autocrlf. */
function columnWords(column: string): string {
	return column === '' ? `${ATTR_FIELD} (empty: the file is left to core.autocrlf)` : `${ATTR_FIELD}${column}`;
}

/**
 * Clause 8's red for a custody file HEAD holds and the index does not (order (4)'s G6, finding A-1): git ls-files --eol
 * gives it no line, so its column cannot be read, and a line that would change its bytes at its next add would be read
 * by nothing; its way out the file put back in the index, which `git restore --staged` does from HEAD.
 */
function notInIndexRed(path: string): string {
	return `ATTRIBUTES: ${path}: git ls-files --eol gives no line for it, since the index does not hold it though HEAD does, so its attribute column cannot be read; it must be ${ATTR_FIELD}${CUSTODY_COLUMN}, as the custody lines set it: put it back in the index (git restore --staged -- ${path})`;
}

/**
 * Clause 8's reds of the custody files' attribute columns (Design F 8.3 §6.8, Appendix K's 1): each custody file the
 * index holds whose column is not exactly CUSTODY_COLUMN, naming the command and the column read (`way`: a file's way
 * out); and each the index does not hold while HEAD does (`inHead`: whether HEAD holds a file at a path), whose column
 * git cannot give (`notInIndexRed`). A custody file neither holds is the bytes red's alone.
 */
function columnReds(columns: ReadonlyMap<string, string>, way: (path: string) => string, inHead: (path: string) => boolean): string[] {
	return CUSTODY_FILES.flatMap((path) => {
		const column = columns.get(path);
		if (column === undefined) return inHead(path) ? [notInIndexRed(path)] : [];
		return column === CUSTODY_COLUMN ? [] : [`ATTRIBUTES: ${path}: git ls-files --eol gives ${columnWords(column)}; it must be ${ATTR_FIELD}${CUSTODY_COLUMN}, as the custody lines set it: ${way(path)}`];
	});
}

/**
 * Clause 8's reds of the bytes (F:L730-731, L750): each custody file whose blob in HEAD (`blobs`, `headBlobs`'s one
 * batch read of HEAD's README and the custody files) is not the CR LF bytes cycle-6/README.md (HEAD's) pins, HEAD
 * holding no file there or its README no pin for it included, each with a way out that clears it (`bytesWay`, `way` a
 * file's way out).
 */
function bytesReds(blobs: ReadonlyMap<string, Buffer | undefined>, way: (path: string) => string): string[] {
	const readme = blobs.get(CUSTODY_README);
	const pins = readme === undefined ? new Map<string, string>() : custodyPins(pathText(readme));
	const pinOf = (path: string): string | undefined => pins.get(path.slice(CYCLE6.length + 1));
	return CUSTODY_FILES.flatMap((path) => {
		const fault = bytesFault(blobs.get(path), pinOf(path));
		return fault === undefined ? [] : [`ATTRIBUTES: HEAD's ${path} does not keep the CR LF bytes ${CUSTODY_README} pins (${fault}): ${bytesWay(blobs.get(path), pinOf(path), () => way(path))}`];
	});
}

/** Clause 8's red for a filter driver named `unset` that git's configuration sets (Design F 8.3 §6.8, Appendix K's 1): the setting named, never its value, and the command that names the file that sets it. */
function filterUnsetRed(key: string): string {
	return `ATTRIBUTES: git config sets ${key}, a filter driver named unset, which git runs for a filter=unset line though check-attr gives that file's filter as unset: remove it (git config --show-origin --get-all ${key} names the file that sets it)`;
}

/**
 * Clause 8, THE ATTRIBUTE (Design F §6.8, §9; F:L726-739; 8.3): its reds, in this order, each of the attributes with the
 * files that can hold its line and F's way out (F:L755-756), after attr.tree or GIT_ATTR_SOURCE where set: git's values
 * (`valueReds`); then the custody files' attribute columns (`columnReds`); then the bytes (`bytesReds`); then one red
 * for each setting of a filter driver named `unset`, in git's order. git is asked check-attr, ls-files --eol and its
 * configuration once each, then one batch read of HEAD's blobs, which the columns ask first where the index does not
 * hold a custody file (order (4)'s G6, finding A-1); the files a red names only for a red that names them, once. An
 * answer git gives in another form is a ReadError.
 */
export function attributeProblems(port: GitPort): string[] {
	const values = attributesIn(port.bytes(ATTRIBUTE_ARGS));
	const columns = columnsIn(port.bytes(EOL_ARGS));
	const keys = configuredKeys(port);
	const sources = attributeSourcesOf(port);
	const settings = attributeSettings(keys);
	const way = (path: string): string => attributeWay(sources(path), settings);
	let read: Map<string, Buffer | undefined> | undefined;
	const blobs = (): Map<string, Buffer | undefined> => (read ??= headBlobs(port, [CUSTODY_README, ...CUSTODY_FILES]));
	return [...valueReds(values, way), ...columnReds(columns, way, (path) => blobs().get(path) !== undefined), ...bytesReds(blobs(), way), ...keys.filter((k) => k !== ATTR_TREE).map(filterUnsetRed)];
}

// ── Clause 9, THE RUN FOLDER (Design F §6.9; the lead's condition on (o), 2026-11-21) ──────────────────────────────
//
// The runner writes the server's texts as the server gave them into its own run folder, `.sonar-remediation/` under
// the JPWB root (§5.5, F:L428-432), so the record stays the only committed form of them while git ignores that folder
// and nothing under it is committed or staged (F:L740-745). Clause 9 asks git whether its rules ignore a path inside the
// folder and a path shaped like the runner's own (`git check-ignore -q --no-index`, through the status wrapper: 0 holds,
// 1 is red, anything else git unable to answer, an error naming it; Design F 8.3), which paths under it git lists as
// untracked and not ignored (`git ls-files -z --others --exclude-standard`, 8.3), and which the index (`git ls-files
// -z`), HEAD's tree (`git ls-tree -r -z --name-only HEAD`) and HEAD's history hold (`git rev-list --full-history HEAD`,
// then each commit it lists read as HEAD's tree is), the folder's name in any case. Its red names the missing rule, each
// question that exits 1, or each path and where it is held, with the part of F's way out each place needs (F:L756-760).
// Always, before any proper version as well as after: it reads no record, and the runner writes its run folder at every
// scan, the first sweep's included. After clause 8, in Design F's order.

/** The runner's run folder, from the JPWB root (Design F §5.5, §6.9): the server's texts as the server gave them, which git ignores and nothing stages. */
const RUN_FOLDER = '.sonar-remediation';

/**
 * The path inside the run folder whose rules clause 9 asks git (F:L740-741, "a path inside it"): a name directly in it,
 * with no suffix and none the runner writes, so that a rule that ignores only part of the folder (its sweeps/, a suffix)
 * leaves it unignored. A path inside the folder, never the folder's own: git checks each folder above a path against
 * the rules as a folder, and the rule written `.sonar-remediation/` matches only a folder, which git cannot take the
 * folder's own path for while the work tree lacks it (measured on git 2.53.0: exit 1 for the folder's own path, 0 for a
 * path inside it).
 */
const RUN_FOLDER_PROBE = `${RUN_FOLDER}/x`;

/** Clause 9's question of the rule (F:L740-741): whether git's rules ignore a path inside the run folder, by the rules alone (`--no-index`: to git a path the index holds is never ignored). */
const RUN_FOLDER_RULE_ARGS: readonly string[] = ['check-ignore', '-q', '--no-index', '--', RUN_FOLDER_PROBE];

/** A path shaped like the runner's own, `sweeps/<x>/run.json` under the run folder (Design F 8.3 §6.9, Appendix K's 2), whose rules clause 9 asks too: a rule that ignores the folder but puts its sweeps/ back leaves it unignored. */
const RUNNER_PROBE = `${RUN_FOLDER}/sweeps/x/run.json`;

/** Clause 9's question of the rule for the runner-shaped path (Design F 8.3 §6.9), asked as the first is. */
const RUNNER_RULE_ARGS: readonly string[] = ['check-ignore', '-q', '--no-index', '--', RUNNER_PROBE];

/**
 * The run folder's name in clause 9's questions of the index and of HEAD's history: in any case (`:(icase)`, git's ASCII
 * fold), since on a case-blind file system the runner writes into the folder in whatever case the work tree holds it, and
 * `git add -f` keeps the case typed (F-R5-4). The wrappers leave out the variables that change what a pathspec means.
 */
const RUN_FOLDER_ANY_CASE = `:(icase)${RUN_FOLDER}`;

/** Clause 9's question of the work tree (Design F 8.3 §6.9, Appendix K's 2): each path under the run folder, in any case of its name, that git lists as untracked and not ignored, what `git add -A` would stage, NUL-separated. */
const RUN_FOLDER_LISTED_ARGS: readonly string[] = ['ls-files', '-z', '--others', '--exclude-standard', '--', RUN_FOLDER_ANY_CASE];

/** Clause 9's question of the index (F:L742): each path the index holds under the run folder, in any case of its name, NUL-separated (a path in conflict once a stage). */
const RUN_FOLDER_INDEX_ARGS: readonly string[] = ['ls-files', '-z', '--', RUN_FOLDER_ANY_CASE];

/** Clause 9's question of HEAD's history (F:L742-743): each commit of it that changes a path under the run folder, in any case of its name, every parent of a merge followed (`--full-history`: git's default follows only a parent whose tree there is the merge's). */
const RUN_FOLDER_HISTORY_ARGS: readonly string[] = ['rev-list', '--full-history', 'HEAD', '--', RUN_FOLDER_ANY_CASE];

/** Clause 9's question of a tree (F:L742-743): each path HEAD's tree, or a commit's, holds from the JPWB root, NUL-separated, for `underRunFolder` to keep (`git ls-tree` refuses `:(icase)`, measured on git 2.53.0). */
function runFolderTreeArgs(treeish: string): string[] {
	return ['ls-tree', '-r', '-z', '--name-only', treeish];
}

/** Whether a path from the JPWB root is the run folder's or under it, its first segment the folder's name in any ASCII case, as `:(icase)` matches it (F-R5-4). */
function underRunFolder(path: string): boolean {
	const [first = ''] = path.split('/', 1);
	return first.replace(/[A-Z]/g, (ch) => ch.toLowerCase()) === RUN_FOLDER;
}

/** git's `-z` answer of paths, as paths, each taken whole by the one path decoder, in git's order (`ls-files` lists a path in conflict once a stage). */
function zPaths(out: Uint8Array): string[] {
	return splitAtNul(out)
		.map(pathText)
		.filter((p) => p !== '');
}

/** Clause 9's way out where git does not ignore a path under the run folder (F:L756 of version 8.1; Design F 8.3, §6's ways out for 9): the rule put back, or the rules that put its paths back removed or narrowed. */
const RUN_FOLDER_RULE_WAY = `put ${RUN_FOLDER}/ back in the JPWB root's .gitignore, or remove or narrow the rules that put its paths back`;

/** Where a listed path is held (Design F 8.3 §6.9): untracked and not ignored, with the question that lists it. */
const RUN_FOLDER_LISTED_PLACE = `untracked and not ignored (git ${RUN_FOLDER_LISTED_ARGS.join(' ')} lists it: git add -A would stage it)`;

/**
 * Clause 9's way out for a listed path whose first segment names the run folder in another case (a departure 8.3 does
 * not name, named in order (4)'s G3 record): the rule, written in the folder's own case, does not match it where
 * core.ignorecase is false, so putting the rule back cannot clear it; the folder renamed can, then, where git still
 * lists the path, the rule's way out, since rules that put the folder's paths back reach it once it is renamed (order
 * (4)'s G6, finding A-2).
 */
const RUN_FOLDER_OTHER_CASE_WAY = `its folder is named in another case, which the rule does not match: rename it ${RUN_FOLDER}; if git then still lists it, ${RUN_FOLDER_RULE_WAY}`;

/** Clause 9's red for the rule (F:L744-745, L756 of version 8.1; Design F 8.3 §6.9): each of its questions that exits 1 named, the path inside the run folder's, then the runner-shaped path's; none where both exit 0. */
function runFolderRuleRed(port: GitPort): string[] {
	const unignored = [RUN_FOLDER_RULE_ARGS, RUNNER_RULE_ARGS].filter((args) => !yesOrNo(port, args));
	if (unignored.length === 0) return [];
	return [`RUN FOLDER: git does not ignore the runner's run folder, ${RUN_FOLDER}/ (${unignored.map((args) => `git ${args.join(' ')} exits 1`).join('; ')}): ${RUN_FOLDER_RULE_WAY}`];
}

/** Clause 9's way out for a listed path (Design F 8.3 §6.9): the rule's, or, where its folder is named in another case, the folder renamed, then, if git still lists it, the rule's. */
function listedWay(path: string): string {
	return path.startsWith(`${RUN_FOLDER}/`) ? RUN_FOLDER_RULE_WAY : RUN_FOLDER_OTHER_CASE_WAY;
}

/**
 * Clause 9's way out for a path a commit of HEAD's history holds (F:L756-760): its commit taken out of this branch's
 * history before any line merges it, as clause 3's way out (`TAKE_ITS_COMMIT_OUT`, one definition: the reset, and, if
 * a remote branch holds it, tell the lead: Design F 8.4); once a line has merged it, a ruling, then a package.
 */
const RUN_FOLDER_HISTORY_WAY = `while no line has merged it, ${TAKE_ITS_COMMIT_OUT}; once a line has merged it, no command clears this: a ruling, then a package`;

/** Where clause 9 finds a path under the run folder held (F:L742-743 of version 8.1; Design F 8.3 §6.9): listed as untracked and not ignored, in the index, in HEAD's tree, and the commits of HEAD's history that hold it, by 8 digits. */
interface RunFolderHolds {
	readonly listed: boolean;
	readonly index: boolean;
	readonly head: boolean;
	readonly commits: readonly string[];
}

/** Clause 9's red for a path under the run folder (F:L744-745, L756-760 of version 8.1; Design F 8.3 §6.9): every place that holds it, in this order, the listing first, and the part of F's way out each needs. */
function heldRed(path: string, holds: RunFolderHolds): string {
	const history = holds.commits.length > 0;
	const places = [...(holds.listed ? [RUN_FOLDER_LISTED_PLACE] : []), ...(holds.index ? ['in the index'] : []), ...(holds.head ? ["in HEAD's tree"] : []), ...(history ? [`in HEAD's history (${holds.commits.join(', ')})`] : [])];
	const ways = [...(holds.listed ? [listedWay(path)] : []), ...(holds.index ? [`git rm -r --cached -- ${path}`] : []), ...(history ? [RUN_FOLDER_HISTORY_WAY] : [])];
	const where = places.length > 1 ? `${places.slice(0, -1).join(', ')} and ${places.at(-1) ?? ''}` : (places[0] ?? '');
	return `RUN FOLDER: ${path}, under the runner's run folder, is ${where}: ${ways.join('; ')}`;
}

/**
 * Clause 9, THE RUN FOLDER (Design F §6.9; F:L740-745, L756-760; 8.3): its reds, in F's order: the rule's, where git's
 * rules do not ignore a path inside the run folder or the runner-shaped path, each question that exits 1 named; then
 * each path under it that git lists as untracked and not ignored, or that the index, HEAD's tree or a commit of HEAD's
 * history holds, in path order, each once (the listing, the index's stages, HEAD's tree and the commits are sets of
 * paths), naming every place that holds it (the commits rev-list lists that hold it, by 8 digits, in rev-list's order,
 * newest first), with the part of F's way out each needs (`heldRed`): for a listed path the rule's (`listedWay`); `git
 * rm -r --cached` what the index holds, which, committed, takes it out of HEAD's tree; and each commit that holds it
 * taken out of this branch's history. HEAD's tree adds no way of its own: a path it holds is held by a commit rev-list
 * lists, and `git rm --cached` of a path the index no longer holds fails. A status git gives check-ignore but 0 or 1 is
 * an error naming it, never a verdict.
 */
export function runFolderProblems(port: GitPort): string[] {
	const rule = runFolderRuleRed(port);
	const listed = new Set(zPaths(port.bytes(RUN_FOLDER_LISTED_ARGS)));
	const index = new Set(zPaths(port.bytes(RUN_FOLDER_INDEX_ARGS)));
	const head = new Set(zPaths(port.bytes(runFolderTreeArgs('HEAD'))).filter(underRunFolder));
	const commits = new Map<string, string[]>();
	for (const commit of port.out(RUN_FOLDER_HISTORY_ARGS).split('\n').filter((c) => c !== '')) {
		for (const path of zPaths(port.bytes(runFolderTreeArgs(commit))).filter(underRunFolder)) commits.set(path, [...(commits.get(path) ?? []), short(commit)]);
	}
	const paths = [...new Set([...listed, ...index, ...head, ...commits.keys()])].sort(byCodePoint);
	return [...rule, ...paths.map((path) => heldRed(path, { listed: listed.has(path), index: index.has(path), head: head.has(path), commits: commits.get(path) ?? [] }))];
}

/**
 * The clauses over one reading, in Design F's order: 2a, which comes first while it is red (F:L747); 2b, 2c and 2d;
 * then clause 1 before any proper version, silent while 6.2a holds this tree's uncommitted first record (W7-13), or F-8
 * to 7's BASE-001 once one exists; then clause 7's S5, its form and its pinned join on `today`, always; then, on a
 * register S5's form holds, the reused number (Design F 8.4 §5.3), always; and, once a proper version exists, on such
 * a register, clause 7's R-EXP and R-RUN. 2a and clause 1 share one run of 6.2a; the reused number and `--next-id`'s
 * answer share one reading of the register's history (`registerHistoryOf`: ENV-2). Clause 7's machine-path guard
 * follows them (`clauseProblems`).
 */
function clausesBeforeTheGuard(port: GitPort, reading: Reading, today: string): string[] {
	const committed = committedRun(port, reading);
	const out = [
		...committed.reds().map((r) => r.text),
		...asAddedProblems(port, reading),
		...caseTwinProblems(reading),
		...unknownSchemaProblems(reading)
	];
	const baselineText = port.readWorkTree(BASELINE_FILE);
	const registerText = port.readWorkTree(REGISTER_FILE);
	const register = baselineItemsOf(registerText);
	if ('unread' in register) out.push(`REGISTER: ${REGISTER_FILE} cannot be read as S5's register (${register.unread}): ${EXCEPTIONS_COMMAND} --check names its form's faults`);
	const items = 'items' in register ? register.items : undefined;
	const registerJson = jsonOf(registerText);
	const s5 = items === undefined ? { problems: [] } : s5Clause(port, registerJson, today);
	const history = registerHistoryOf(port);
	const reused = s5.register === undefined ? [] : reusedNumberProblems(port, history, s5.register, reading);
	if (reading.proper().length === 0) return [...out, ...(committed.pending() ? [] : beforeProblems(baselineText, items ?? [])), ...s5.problems, ...reused];
	const recorded = recordedProblems(port, reading, baselineText, items);
	if (s5.register === undefined) return [...out, ...recorded, ...s5.problems];
	const approvedHolds = approvedProblems(reading, items?.find((b) => b.id === 'BASE-001')).length === 0;
	return [...out, ...recorded, ...s5.problems, ...reused, ...registerRuleProblems(port, reading, s5.register, registerJson, approvedHolds, history)];
}

/** The clauses over one reading (`clausesBeforeTheGuard`), then clause 7's machine-path guard, clause 8, the attribute, and clause 9, the run folder, in Design F's order, which hold always, before any proper version as well as after (F:L611-612, L722-745). */
function clauseProblems(port: GitPort, reading: Reading, today: string): string[] {
	return [...clausesBeforeTheGuard(port, reading, today), ...machinePathProblems(reading), ...attributeProblems(port), ...runFolderProblems(port)];
}

/**
 * The CONTROL (Design F §6): every way the checkout's records, its baseline, its page and BASE-001 fail to hold
 * together; empty when they hold. git and the clone it reads, and a sparse checkout that leaves out the page or the
 * baseline, are each refused alone, first (ENV-6). An answer git cannot give for a blob of the reading is refused
 * alone as well (ENV-1): one read with the history, or one WHOLE reads at a candidate only when a clause asks it
 * (F:L160-162, L589-595), so every clause runs inside the one catch. Each question goes to `port` once (ENV-2: the
 * reading asks each of its own once, whatever its port). `today`, the clock's UTC day passed in, is the day clause 7's
 * S5 join is given (F:L334-337), which it reads alone.
 */
export function controlProblems(port: GitPort, opts: { readonly today: string }): string[] {
	const environment = environmentRefusals(port);
	if (environment.length > 0) return environment;
	const sparse = sparseRefusals(port, [OPERATIONS_PAGE, BASELINE_FILE]);
	if (sparse.length > 0) return sparse;
	try {
		return clauseProblems(port, readHistory(port), opts.today);
	} catch (e) {
		if (e instanceof ReadError) return [`READ: ${e.message}`];
		throw e;
	}
}
