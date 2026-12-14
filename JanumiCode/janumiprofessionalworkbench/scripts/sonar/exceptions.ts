/**
 * `bun run sonar:exceptions` — the Sonar exceptions register's checks, and the page generated from it (JAN-SONARCM D-5,
 * V-8 and V-10; roadmap S5).
 *
 * A Sonar finding left in place on purpose is an entry in `docs/operations/sonar-exceptions.json`, with JAN-ENGC-001
 * §7.4's fields, approved by a register ruling that holds its statement in an approval line, and its site carries the
 * marker `// eslint-disable-next-line <rule> -- EXC-nnn <reason>`. `docs/operations/sonarqube.md` §8 is the procedure.
 *
 * The checks are pure, so the tests hand them fixtures; `checkTree` runs them all on a checkout, on the day it is given:
 * - the register's form, and each entry's fields (V-8's first limb: an entry with no owner): a pinned entry names its
 *   path, its line as the line reads (`code`) and its count; every pinned path and every marked location is a
 *   repository path by Design F §5.5's PATH test, whatever the day; a permanent entry takes no expiry (S4, Design F
 *   §5.3); and what the entry's statement shows is shown as written: its term holds no key it does not read, its
 *   removal condition no character the page would not show as written and nothing Unicode NFC would change, and its
 *   places no format character (Design F 8.4, C1's ITS FORM; version 8.5);
 * - each approval (V-8's second limb; J6; Design F 8.4, C1 to C5 and THE LATEST DECIDES): a `REG-D` ruling the decision
 *   register holds under one heading, not struck, the sponsor's or a recorded delegation's, whose text, and its
 *   delegation's, can approve (C3), and which holds the latest line for the entry's id that any ruling holds: its
 *   approval line, `- Approves: ` and the entry's statement (`statementOf`), compared whole (C2); a line THE NET reads
 *   as approving or withdrawing the id is red in any other form, and wherever it stands outside every ruling's text
 *   (C2, C3; version 8.5); a marker's later line counts only where it renumbers (C4), and a baseline is read as an
 *   exception is (C5);
 * - each declared pin: the folder a test pins, its pin's words still in that test (route (b));
 * - the scan of the Sonar scope: every ESLint directive that can turn a rule off is a marker; each marker joins its
 *   entry, and each entry has its markers (V-8's third and fourth limbs), or, for a pinned entry whose expiry has not
 *   passed on the day, its file in the scope, under a declared pinned folder, holding its line; no comment starts with
 *   NOSONAR (V-10);
 * - the page, byte for byte what the register generates;
 * - each baseline (S4; D-2's record, "Each baseline is one entry in the exceptions register"): its §7.4 fields, its
 *   file a repository path holding no format character, as an exception's places are (version 8.5), the record it
 *   approves and its approval, as an exception's, and its join: its file holds the baseline's form (Design F §4), and
 *   the file's `approved` block names the record the item names (Design F §9).
 *
 * THE DAY is the clock's UTC day, computed once per run and passed in. It decides S5's join alone, and a passing day
 * only takes a pinned entry out of the join, never turns anything red (Design F §5.3; the lead's condition on (n)).
 *
 * usage: bun run sonar:exceptions [--check] [--root=<dir>]
 * exit:  0 the page written (or, with --check, every check holds); 1 a defect, each printed, and nothing written;
 *        2 an input could not be read.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { core, parseBaselineFile, RECORD_FOLDER } from './baseline.js';
import { freshCensus, JPWB_ROOT } from './census.js';

export const REGISTER_FILE = 'docs/operations/sonar-exceptions.json';
export const PAGE_FILE = 'docs/operations/sonar-exceptions.md';
export const RULINGS_FILE = 'docs/canon/JPWB-REG-005 Decision and Divergence Register.md';
export const RULE_SET_FILE = 'scripts/sonar/rules.json';
export const REGISTER_SCHEMA = 'jpwb-sonar-exceptions/1';
export const EXCEPTIONS_COMMAND = 'bun run sonar:exceptions';
export const MARKER_FORM = '// eslint-disable-next-line <rule> -- EXC-nnn <reason>';

// ── The register's form ───────────────────────────────────────────────────────────────────────────────────────────

export type ApprovalKind = 'sponsor' | 'delegated';

export interface Approval {
	readonly ruling: string;
	readonly kind: ApprovalKind;
}

/** JAN-ENGC-001 §7.4: "an owner and a removal condition, review date, or expiry when the exception is temporary". */
export interface Term {
	readonly temporary: boolean;
	readonly removal?: string;
	readonly review?: string;
	readonly expiry?: string;
}

/** A file whose markers cite the entry, and how many. */
export interface Location {
	readonly path: string;
	readonly markers: number;
}

/**
 * Route (b): a finding in a file whose bytes a test pins, located by path, rule and line, with no marker: `code` is
 * the line as it reads, which the join finds by its text without white space (Design F §2, §5.3), and `findings` the
 * entry's count.
 */
export interface Pinned {
	readonly path: string;
	readonly code: string;
	readonly findings: number;
}

export interface Entry {
	readonly id: string;
	readonly tool: string;
	readonly rule: { readonly key: string; readonly eslintName: string };
	readonly finding: string;
	readonly locations?: readonly Location[];
	readonly pinned?: Pinned;
	readonly why: string;
	readonly risk: string;
	readonly controls: string;
	readonly approval: Approval;
	readonly owner: string;
	readonly term: Term;
}

/** A baseline (S4): findings older than the gate, held as Design F computes them from the records, in its file. */
export interface BaselineItem {
	readonly id: string;
	readonly tool: string;
	readonly kind: string;
	readonly file: string;
	/** The folder of the record it approves (Design F §9): S5's form requires it, and its join, that it is the baseline file's `approved.record`. */
	readonly record: string;
	readonly why: string;
	readonly risk: string;
	readonly controls: string;
	readonly approval: Approval;
	readonly owner: string;
	readonly term: Term;
}

export interface PinnedFolder {
	readonly folder: string;
	readonly pinnedBy: string;
	readonly pin: string;
}

export interface SharedName {
	readonly pluginRule: string;
	readonly sonarKey: string;
	readonly languages: readonly string[];
	readonly sharedWith: string;
	readonly collidingRules: readonly string[];
	readonly measured: boolean;
	readonly effect: string;
}

export interface ProofRun {
	readonly id: string;
	readonly date: string;
	readonly package: string;
	readonly channel: 'engine' | 'lint';
	readonly tree?: string;
	readonly engine?: Readonly<Record<string, string>>;
	readonly node?: string;
	readonly ruleSetSha256?: string;
	readonly censusSha256?: string;
	readonly versions?: Readonly<Record<string, string>>;
	readonly config?: string;
	readonly files: number;
}

export interface ProofCase {
	readonly id: string;
	readonly what: string;
	readonly marker: string;
	readonly engine: string;
	readonly lint: string;
	readonly runs: readonly string[];
}

export interface Register {
	readonly schema: string;
	readonly $comment: string;
	readonly exceptions: readonly Entry[];
	readonly baselines: readonly BaselineItem[];
	readonly pinnedFolders: readonly PinnedFolder[];
	readonly sharedNames: {
		readonly $comment: string;
		readonly derivedFrom: Readonly<Record<string, string>>;
		readonly names: readonly SharedName[];
	};
	readonly markerProof: { readonly $comment: string; readonly runs: readonly ProofRun[]; readonly cases: readonly ProofCase[] };
}

const ENTRY_FIELDS = new Set([
	'id',
	'tool',
	'rule',
	'finding',
	'locations',
	'pinned',
	'why',
	'risk',
	'controls',
	'approval',
	'owner',
	'term'
]);
const TEXT_FIELDS = ['finding', 'why', 'risk', 'controls', 'owner'] as const;
const BASELINE_TEXT_FIELDS = ['why', 'risk', 'controls', 'owner'] as const;
const BASELINE_FIELDS = new Set(['id', 'tool', 'kind', 'file', 'record', ...BASELINE_TEXT_FIELDS, 'approval', 'term']);
const BASELINE_ID = /^BASE-\d{3}$/;
/** The register's top-level keys; any other is refused, so nothing can sit in the file unread. */
const REGISTER_KEYS = new Set(['schema', '$comment', 'exceptions', 'baselines', 'pinnedFolders', 'sharedNames', 'markerProof']);
/** An exception's id: EXC- and three digits. `--next-id` reads every version of the register by it (Design F §5.3). */
export const ID = /^EXC-\d{3}$/;
const RULE_KEY = /^(?:javascript|typescript):S\d+$/;
const ESLINT_NAME = /^(?:@[a-z0-9][a-z0-9._-]*\/)?(?:[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9-]*$/;
/** A `REG-D` id as the decision register numbers its rulings: three digits, or more with no leading zero (Design F 8.4, C3: an id with a leading zero, as `0228` after `REG-D-`, is no ruling's). */
const RULING = /^REG-D-(?:\d{3}|[1-9]\d{3,})$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** The keys a term holds; any other is refused, so that no field of a term sits there unread (Design F 8.4, C1's ITS FORM). */
const TERM_KEYS = new Set(['temporary', 'removal', 'review', 'expiry']);

type Json = Record<string, unknown>;

function isObject(v: unknown): v is Json {
	return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isText(v: unknown): v is string {
	return typeof v === 'string' && v.trim() !== '';
}

function isCount(v: unknown): v is number {
	return typeof v === 'number' && Number.isInteger(v) && v >= 1;
}

/** A calendar date written `YYYY-MM-DD` (2026-02-30 is not one). */
export function isDate(v: unknown): v is string {
	if (typeof v !== 'string' || !DATE.test(v)) return false;
	const [y, m, d] = v.split('-').map(Number) as [number, number, number];
	const t = new Date(Date.UTC(y, m - 1, d));
	return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

function textProblems(id: string, e: Json, fields: readonly string[] = TEXT_FIELDS): string[] {
	const out: string[] = [];
	for (const field of fields) {
		const v = e[field];
		if (!isText(v)) out.push(`${id}: "${field}" is missing or empty (JAN-ENGC-001 §7.4)`);
		else if (/[\r\n]/.test(v)) out.push(`${id}: "${field}" holds a line break; write it as one line`);
	}
	return out;
}

function ruleProblems(id: string, rule: unknown, ruleKeys: ReadonlySet<string>): string[] {
	if (!isObject(rule)) return [`${id}: "rule" is missing (JAN-ENGC-001 §7.4)`];
	const out: string[] = [];
	const { key, eslintName } = rule;
	if (typeof key !== 'string' || !RULE_KEY.test(key)) {
		out.push(`${id}: "rule.key" must be the engine's key, such as typescript:S3776, not ${JSON.stringify(key)}`);
	} else if (!ruleKeys.has(key)) {
		out.push(`${id}: rule ${key} is not in the committed rule set (${RULE_SET_FILE})`);
	}
	if (typeof eslintName !== 'string' || !ESLINT_NAME.test(eslintName)) {
		out.push(`${id}: "rule.eslintName" must be the rule's name as ESLint knows it, not ${JSON.stringify(eslintName)}`);
	}
	return out;
}

/** The way out for a path the PATH test refuses (Design F §5.5: a path as git writes it, relative to the JPWB root). */
const PATH_WAY = 'write it as git does, from the JPWB root';

/** A character as a red names it: `U+` and its code point, four hex digits or more. */
function uPlus(c: string): string {
	return `U+${(c.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`;
}

/** What a place of S holds no more than (Design F 8.4, C1's ITS FORM): its other characters are §5.5's PATH test's. */
const PLACE_RULE = 'a path or a pinned line holds no format character, and a pinned line no control character';

/** The red for a path, or a pinned line, holding the first format character, or control character, of `s`: none when it holds neither. */
function placeProblems(id: string, field: string, s: string, controls: boolean): string[] {
	const c = (controls ? /[\p{Cc}\p{Cf}]/u : /\p{Cf}/u).exec(s)?.[0];
	return c === undefined ? [] : [`${id}: "${field}" holds ${uPlus(c)}: ${PLACE_RULE}`];
}

/**
 * An entry's place: its markers' files, or its pinned file and line (route (b)). Every pinned path and every marked
 * location must pass §5.5's PATH test, whatever the day, so a path retyped after its term is refused here, naming the
 * entry, before any join reads it (Design F §5.3; E7-8); and none holds a format character, nor a pinned line a control
 * character, so that the statement shows each as written (Design F 8.4, C1's ITS FORM).
 */
function locationProblems(id: string, e: Json): string[] {
	const hasLocations = e.locations !== undefined;
	const hasPinned = e.pinned !== undefined;
	if (hasLocations === hasPinned) return [`${id}: give "locations" (its markers' files) or "pinned" (route (b)), exactly one`];
	if (hasPinned) {
		const p = e.pinned;
		if (!isObject(p) || !isText(p.path) || !isText(p.code) || !isCount(p.findings)) {
			return [`${id}: "pinned" must hold "path", "code" (its line, as it reads) and "findings", a count of 1 or more`];
		}
		return [
			...(core.isRepositoryPath(p.path) ? [] : [`${id}: its pinned path ${JSON.stringify(p.path)} is not a repository path: ${PATH_WAY}`]),
			...placeProblems(id, 'pinned.path', p.path, false),
			...placeProblems(id, 'pinned.code', p.code, true)
		];
	}
	if (!Array.isArray(e.locations) || e.locations.length === 0) return [`${id}: "locations" must list at least one file`];
	const out: string[] = [];
	const seen = new Set<string>();
	for (const l of e.locations as unknown[]) {
		if (!isObject(l) || !isText(l.path) || !isCount(l.markers)) {
			out.push(`${id}: each location must hold "path" and "markers", a count of 1 or more`);
			continue;
		}
		if (!core.isRepositoryPath(l.path)) out.push(`${id}: its location ${JSON.stringify(l.path)} is not a repository path: ${PATH_WAY}`);
		out.push(...placeProblems(id, 'locations.path', l.path, false));
		if (seen.has(l.path)) out.push(`${id}: ${l.path} is listed twice`);
		seen.add(l.path);
	}
	return out;
}

function approvalFormProblems(id: string, a: unknown): string[] {
	if (!isObject(a)) return [`${id}: "approval" is missing (JAN-ENGC-001 §7.4)`];
	const out: string[] = [];
	if (typeof a.ruling !== 'string' || !RULING.test(a.ruling)) {
		out.push(`${id}: "approval.ruling" must name a REG-D ruling, not ${JSON.stringify(a.ruling)}`);
	}
	if (a.kind !== 'sponsor' && a.kind !== 'delegated') {
		out.push(`${id}: "approval.kind" must be "sponsor" or "delegated", not ${JSON.stringify(a.kind)}`);
	}
	return out;
}

/** The removal condition's rule (Design F 8.4, C1's ITS FORM; the lead's answers of 2026-12-11 and answers-8, Q1; version 8.5, the lead's ruling R5), as its red says it. */
const REMOVAL_RULE =
	'a removal condition is one line, in Unicode NFC, that the page shows as written, so it holds no control or format character, no space but single plain spaces, no emoji shortcode, and none of " \\ < > ` ~ | & [ ] * _ $';
/** The characters a removal condition never holds: `"` ends its quotation in S; the rest the rendered register would not show as written. */
const REMOVAL_REFUSED = new Set(['"', '\\', '<', '>', '`', '~', '|', '&', '[', ']', '*', '_', '$']);
/** An emoji shortcode: a colon, ASCII letters, digits, `+` or `-`, and a colon (`12:30` and a rule key are none; `12:30:45` holds `:30:`). */
const SHORTCODE = /^:[A-Za-z0-9+-]+:/u;

/**
 * The first thing in a removal condition the page would not show as written, as its red names it: a refused character,
 * a control, format or surrogate character, a space character but the plain space (U+2028 and U+2029 among them), two
 * spaces together, or an emoji shortcode; then text that Unicode NFC would change, which renders as the text NFC gives
 * does (version 8.5, the lead's ruling R5: an `e` and a combining acute render as `é`); none when it holds nothing such.
 */
function removalFault(s: string): string | undefined {
	for (let i = 0; i < s.length; ) {
		const c = String.fromCodePoint(s.codePointAt(i) ?? 0);
		if (REMOVAL_REFUSED.has(c)) return `${uPlus(c)} (${c})`;
		if (/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(c) || (/\p{Zs}/u.test(c) && c !== ' ')) return uPlus(c);
		if (s.startsWith('  ', i)) return 'two spaces together';
		const shortcode = SHORTCODE.exec(s.slice(i))?.[0];
		if (shortcode !== undefined) return `the shortcode ${shortcode}`;
		i += c.length;
	}
	return s.normalize('NFC') === s ? undefined : 'text that Unicode NFC changes';
}

function termProblems(id: string, t: unknown): string[] {
	if (!isObject(t) || typeof t.temporary !== 'boolean') return [`${id}: "term" must hold "temporary", true or false`];
	const out: string[] = Object.keys(t)
		.filter((k) => !TERM_KEYS.has(k))
		.map((k) => `${id}: "term" holds a key it does not read: ${JSON.stringify(k)}`);
	for (const field of ['review', 'expiry'] as const) {
		if (t[field] !== undefined && !isDate(t[field])) out.push(`${id}: "term.${field}" must be a date, YYYY-MM-DD`);
	}
	if (t.removal !== undefined && !isText(t.removal)) out.push(`${id}: "term.removal" is empty`);
	const fault = isText(t.removal) ? removalFault(t.removal) : undefined;
	if (fault !== undefined) out.push(`${id}: "term.removal" holds ${fault}: ${REMOVAL_RULE}`);
	// The page prints such an entry "Not temporary.", while --check and the sweep would expire it (Design F §5.3, B6-7).
	if (t.temporary === false && t.expiry !== undefined) out.push(`${id}: a permanent entry (temporary: false) takes no expiry`);
	if (t.temporary && t.removal === undefined && t.review === undefined && t.expiry === undefined) {
		out.push(`${id}: a temporary exception needs a removal condition, a review date or an expiry (JAN-ENGC-001 §7.4)`);
	}
	return out;
}

/** One entry's §7.4 fields and form. The rule key must be in the committed rule set. */
export function entryProblems(entry: unknown, ruleKeys: ReadonlySet<string>): string[] {
	if (!isObject(entry)) return ['an entry is not an object'];
	const id = typeof entry.id === 'string' && ID.test(entry.id) ? entry.id : undefined;
	if (id === undefined) return [`an entry's "id" must be EXC- and three digits, not ${JSON.stringify(entry.id)}`];
	const unknown = Object.keys(entry).filter((k) => !ENTRY_FIELDS.has(k));
	return [
		...unknown.map((k) => `${id}: unknown field "${k}"`),
		...(entry.tool === 'SonarJS' ? [] : [`${id}: "tool" must be "SonarJS", not ${JSON.stringify(entry.tool)}`]),
		...ruleProblems(id, entry.rule, ruleKeys),
		...textProblems(id, entry),
		...locationProblems(id, entry),
		...approvalFormProblems(id, entry.approval),
		...termProblems(id, entry.term)
	];
}

/**
 * A baseline's `record` (S4, Design F §9): the folder of the record it approves, `sweep-<date>-<commit8>`, as the
 * baseline file's `approved.record` names it. The register's BASE-001 item gains it, and the data commit writes the item
 * whole with it (F:L937, L971-973), so the form requires it; its join (`baselineRecordProblems`) holds it to the file.
 */
function recordFieldProblems(id: string, item: Json): string[] {
	if (item.record === undefined) return [`${id}: "record" is missing: a baseline names the folder of the record it approves, sweep-<date>-<commit8> (Design F §9)`];
	if (typeof item.record === 'string' && RECORD_FOLDER.test(item.record)) return [];
	return [`${id}: "record" must name its record's folder, sweep-<date>-<commit8>, not ${JSON.stringify(item.record)}`];
}

/**
 * A baseline's file (version 8.5, part H's review): a place of S, read as an exception's paths are: §5.5's PATH test, and
 * no format character (C1's ITS FORM).
 */
function baselineFileProblems(id: string, file: unknown): string[] {
	if (!isText(file)) return [`${id}: "file" must name the baseline's file`];
	return [...(core.isRepositoryPath(file) ? [] : [`${id}: its file ${JSON.stringify(file)} is not a repository path: ${PATH_WAY}`]), ...placeProblems(id, 'file', file, false)];
}

/** One baseline's form (S4): an id no marker can cite, the engine's tool and kind, its file, its record's folder, and §7.4's fields. */
export function baselineItemProblems(item: unknown): string[] {
	if (!isObject(item)) return ['a baseline is not an object'];
	const id = typeof item.id === 'string' && BASELINE_ID.test(item.id) ? item.id : undefined;
	if (id === undefined) return [`a baseline's "id" must be BASE- and three digits, not ${JSON.stringify(item.id)}`];
	const unknown = Object.keys(item).filter((k) => !BASELINE_FIELDS.has(k));
	return [
		...unknown.map((k) => `${id}: unknown field "${k}"`),
		...(item.tool === 'SonarJS' ? [] : [`${id}: "tool" must be "SonarJS", not ${JSON.stringify(item.tool)}`]),
		...(item.kind === 'engine' ? [] : [`${id}: "kind" must be "engine", not ${JSON.stringify(item.kind)}`]),
		...baselineFileProblems(id, item.file),
		...recordFieldProblems(id, item),
		...textProblems(id, item, BASELINE_TEXT_FIELDS),
		...approvalFormProblems(id, item.approval),
		...termProblems(id, item.term)
	];
}

function pinnedFolderProblems(folders: unknown): string[] {
	if (!Array.isArray(folders)) return ['"pinnedFolders" must be a list'];
	const out: string[] = [];
	for (const f of folders as unknown[]) {
		if (!isObject(f) || !isText(f.folder) || !f.folder.endsWith('/') || !isText(f.pinnedBy) || !isText(f.pin)) {
			out.push('each pinned folder must hold "folder" (ending in /), "pinnedBy" and "pin"');
		}
	}
	return out;
}

function recordProblems(r: Json): string[] {
	const out: string[] = [];
	const shared = r.sharedNames;
	if (!isObject(shared) || !Array.isArray(shared.names) || !isObject(shared.derivedFrom)) {
		out.push('"sharedNames" must hold "derivedFrom" and "names"');
	}
	const proof = r.markerProof;
	if (!isObject(proof) || !Array.isArray(proof.runs) || !Array.isArray(proof.cases)) {
		out.push('"markerProof" must hold "runs" and "cases"');
	}
	return out;
}

/** The lists whose entries a red of the register's strings names by id, each with its ids' form. */
const ENTRY_LISTS: ReadonlyMap<string, RegExp> = new Map([
	['exceptions', ID],
	['baselines', BASELINE_ID]
]);

/**
 * The refusal's words for `text`, each place called `place` (Design F 8.8, Appendix P): one for each kind it holds, the
 * code units Bun's regular expressions read with a following character as one (`core.bunMisreadUnits`) first, then the
 * code points whose folds Bun's Unicode data and Node's give differently (`core.bunFoldedPoints`); none where it holds
 * neither. Read by code units and code points, never by a regular expression.
 */
function refusedWords(text: string, place: string): { readonly holds: string; readonly it: string }[] {
	const units = core.bunMisreadUnits(text);
	const points = core.bunFoldedPoints(text);
	return [...(units.length === 0 ? [] : [core.bunMisreadWords(units, place)]), ...(points.length === 0 ? [] : [core.bunFoldedWords(points, place)])];
}

/** A key's reds, one for each kind `refusedWords` finds in `key`: named in the object at `path`, with no `in` at an entry's top or the register's. */
function misreadKey(who: string, key: string, path: string, out: string[]): void {
	for (const words of refusedWords(key, 'position')) {
		out.push(`${who}: the key ${JSON.stringify(key)}${path === '' ? '' : ` in "${path}"`} ${words.holds}: write the key without ${words.it}`);
	}
}

/** `misreadStrings`' walk of `value`, at `path`: each string's red, and each key's before its value's, naming `who`. */
function misreadIn(value: unknown, who: string, path: string, out: string[]): void {
	if (typeof value === 'string') {
		for (const words of refusedWords(value, 'position')) out.push(`${who}: "${path}" ${words.holds}: write the value without ${words.it}`);
		return;
	}
	if (Array.isArray(value)) {
		value.forEach((v: unknown, i) => misreadIn(v, who, `${path}[${i}]`, out));
		return;
	}
	if (!isObject(value)) return;
	for (const [key, v] of Object.entries(value)) {
		misreadKey(who, key, path, out);
		misreadIn(v, who, path === '' ? key : `${path}.${key}`, out);
	}
}

/**
 * Each string of the register as `JSON.parse` gave it, a key or a value at any depth, in the parse's order (an object's
 * keys in their order, each before its value; a list's items in order), that holds a code unit Bun's regular expressions
 * read with a following character as one (Design F 8.8, Appendix P: Bun reads a pair as one, reader (2)), or a code
 * point whose folds Bun's Unicode data and Node's give differently (Appendix P: Bun's Unicode data): its reds, one for
 * each kind (`refusedWords`), after the parse and before any form check. A JSON escape gives such a unit that the
 * file's text does not hold as such. A red names an entry of `exceptions` or `baselines` by its id where that is a
 * string of its list's form that holds neither kind, the string by its path in the entry; any other by the register's
 * file, the path from the register's top. A path joins keys with `.`, a list's index in brackets.
 */
function misreadStrings(r: unknown): string[] {
	const out: string[] = [];
	if (!isObject(r)) {
		misreadIn(r, REGISTER_FILE, '', out);
		return out;
	}
	for (const [key, value] of Object.entries(r)) {
		misreadKey(REGISTER_FILE, key, '', out);
		const form = ENTRY_LISTS.get(key);
		if (form === undefined || !Array.isArray(value)) {
			misreadIn(value, REGISTER_FILE, key, out);
			continue;
		}
		value.forEach((e: unknown, i) => {
			const id = isObject(e) ? e.id : undefined;
			const named = typeof id === 'string' && refusedWords(id, 'position').length === 0 && form.test(id);
			misreadIn(e, named ? id : REGISTER_FILE, named ? '' : `${key}[${i}]`, out);
		});
	}
	return out;
}

/**
 * The register's own form: first, each string Bun would read otherwise than Node, by its regular expressions or by its
 * Unicode data (version 8.8, `misreadStrings`: when any, its reds alone, and nothing else of the register is judged);
 * then its schema, each entry's fields, unique ids, and its declared pins' form.
 */
export function registerProblems(r: unknown, ruleKeys: ReadonlySet<string>): string[] {
	const misread = misreadStrings(r);
	if (misread.length > 0) return misread;
	if (!isObject(r)) return [`${REGISTER_FILE} is not a JSON object`];
	if (r.schema !== REGISTER_SCHEMA) return [`${REGISTER_FILE}: "schema" must be ${REGISTER_SCHEMA}, not ${JSON.stringify(r.schema)}`];
	if (!Array.isArray(r.exceptions)) return [`${REGISTER_FILE}: "exceptions" must be a list`];
	if (!Array.isArray(r.baselines)) return [`${REGISTER_FILE}: "baselines" must be a list`];
	const out: string[] = Object.keys(r)
		.filter((k) => !REGISTER_KEYS.has(k))
		.map((k) => `${REGISTER_FILE}: unknown top-level key "${k}"`);
	const ids = new Map<string, number>();
	for (const e of r.exceptions as unknown[]) {
		out.push(...entryProblems(e, ruleKeys));
		if (isObject(e) && typeof e.id === 'string') ids.set(e.id, (ids.get(e.id) ?? 0) + 1);
	}
	for (const b of r.baselines as unknown[]) {
		out.push(...baselineItemProblems(b));
		if (isObject(b) && typeof b.id === 'string') ids.set(b.id, (ids.get(b.id) ?? 0) + 1);
	}
	for (const [id, n] of ids) if (n > 1) out.push(`${id}: ${n} entries have this id`);
	out.push(...pinnedFolderProblems(r.pinnedFolders), ...recordProblems(r));
	return out;
}

// ── The statement (Design F 8.4, C1 and C5) ───────────────────────────────────────────────────────────────────────

/** What a statement excepts, in its form: an exception's rule (its key, its ESLint name in a code span) or a baseline's tool and kind, and its places or its file. */
type Excepted =
	| { readonly form: 'marked'; readonly what: string; readonly locations: readonly Location[] }
	| { readonly form: 'pinned'; readonly what: string; readonly pinned: Pinned }
	| { readonly form: 'baseline'; readonly what: string; readonly file: string };

/** What a statement says, as S writes it: what the entry excepts, and its term. */
type Stated = Excepted & { readonly term: string };

/** Two strings in the order of their code points (not of their UTF-16 units). */
function codePointOrder(a: string, b: string): number {
	const x = [...a];
	const y = [...b];
	for (let i = 0; i < Math.min(x.length, y.length); i++) {
		const d = (x[i]?.codePointAt(0) ?? 0) - (y[i]?.codePointAt(0) ?? 0);
		if (d !== 0) return d;
	}
	return x.length - y.length;
}

/** An entry's statement, read from its fields: an exception's rule (its key, its ESLint name in a code span) or a baseline's tool and kind; its places; its term. */
function statedOf(e: Entry | BaselineItem): Stated {
	const term = termText(e.term);
	if ('file' in e) return { form: 'baseline', what: `${e.tool} ${e.kind}`, file: e.file, term };
	const what = `${e.rule.key} (${codeSpan(e.rule.eslintName)})`;
	if (e.pinned !== undefined) return { form: 'pinned', what, pinned: e.pinned, term };
	return { form: 'marked', what, locations: [...(e.locations ?? [])].sort((a, b) => codePointOrder(a.path, b.path)), term };
}

/** What a statement excepts, as S writes it: a marked exception's files in code-point order, each with its count; a pinned one's path, line and count; a baseline's file. */
function exceptedText(s: Excepted): string {
	switch (s.form) {
		case 'baseline':
			return `${s.what} baseline ${codeSpan(s.file)}`;
		case 'pinned':
			return `${s.what} pinned at ${codeSpan(s.pinned.path)}, line ${codeSpan(s.pinned.code)} (${s.pinned.findings})`;
		default: {
			const files = s.locations.map((l) => `${codeSpan(l.path)} (${l.markers})`).join(', ');
			return `${s.what} at ${files}`;
		}
	}
}

/**
 * An entry's statement S (Design F 8.4, C1 and C5), exceptions and baselines alike: its id, a space, what it excepts,
 * `; ` and its term. One function: the approval check compares it, its reds print it, and the page shows it.
 */
export function statementOf(e: Entry | BaselineItem): string {
	return `${e.id} ${exceptedText(statedOf(e))}; ${termText(e.term)}`;
}

const REMOVAL_FIELD = 'removal condition "[^"]*"';
const REVIEW_FIELD = String.raw`review by \d{4}-\d{2}-\d{2}`;
const EXPIRY_FIELD = String.raw`expiry \d{4}-\d{2}-\d{2}`;
/** A term as S writes it (`termText`): `Temporary: ` and one field or more, or `Not temporary` and any, each at most once and in S's order, then `.`. */
const TERM_TEXT = new RegExp(
	String.raw`^(?:Temporary: (?:${REMOVAL_FIELD}(?:; ${REVIEW_FIELD})?(?:; ${EXPIRY_FIELD})?|${REVIEW_FIELD}(?:; ${EXPIRY_FIELD})?|${EXPIRY_FIELD})|Not temporary(?:; ${REMOVAL_FIELD})?(?:; ${REVIEW_FIELD})?(?:; ${EXPIRY_FIELD})?)\.$`,
	'u'
);

/** The code span that starts at `at` in `s`: its content as CommonMark reads it (one space taken from each end when both are spaces and it is not all spaces), and where it ends. */
function codeSpanAt(s: string, at: number): { readonly text: string; readonly end: number } | undefined {
	const open = /^`+/u.exec(s.slice(at))?.[0].length;
	if (open === undefined) return undefined;
	const close = [...s.slice(at + open).matchAll(/`+/gu)].find((m) => m[0].length === open);
	if (close === undefined) return undefined;
	const inner = s.slice(at + open, at + open + close.index);
	const text = inner.startsWith(' ') && inner.endsWith(' ') && /[^ ]/u.test(inner) ? inner.slice(1, -1) : inner;
	return { text, end: at + open + close.index + open };
}

/** A cursor over a line: each step takes what it reads at the cursor, or nothing. */
interface Reader {
	/** Takes `t`. */
	readonly lit: (t: string) => boolean;
	/** Takes a match of `re` (anchored by `^`): its first group, or the match. */
	readonly re: (re: RegExp) => string | undefined;
	/** Takes a code span: its content, as CommonMark reads it. */
	readonly span: () => string | undefined;
	/** What is left, taking nothing. */
	readonly rest: () => string;
}

function readerOf(s: string): Reader {
	let at = 0;
	return {
		lit: (t) => {
			if (!s.startsWith(t, at)) return false;
			at += t.length;
			return true;
		},
		re: (re) => {
			const m = re.exec(s.slice(at));
			if (m === null) return undefined;
			at += m[0].length;
			return m[1] ?? m[0];
		},
		span: () => {
			const c = codeSpanAt(s, at);
			if (c === undefined) return undefined;
			at = c.end;
			return c.text;
		},
		rest: () => s.slice(at)
	};
}

/** A marked statement's places, read after ` at `: each a code span and its count, joined by `, `, their paths in code-point order (S's order); none when one is not. */
function markedRead(r: Reader, what: string): Excepted | undefined {
	const locations: Location[] = [];
	do {
		const path = r.span();
		const markers = r.re(/^ \((\d+)\)/u);
		if (path === undefined || markers === undefined) return undefined;
		const last = locations.at(-1);
		if (last !== undefined && codePointOrder(last.path, path) >= 0) return undefined;
		locations.push({ path, markers: Number(markers) });
	} while (r.lit(', '));
	return { form: 'marked', what, locations };
}

/** A pinned statement's place, read after ` pinned at `: its path, its line and its count. */
function pinnedRead(r: Reader, what: string): Excepted | undefined {
	const path = r.span();
	const code = path !== undefined && r.lit(', line ') ? r.span() : undefined;
	const findings = code === undefined ? undefined : r.re(/^ \((\d+)\)/u);
	return path === undefined || code === undefined || findings === undefined ? undefined : { form: 'pinned', what, pinned: { path, code, findings: Number(findings) } };
}

/** What an exception's statement excepts, read after its rule key and ` (`: its ESLint name, then its places, marked or pinned. */
function exceptionRead(r: Reader, key: string): Excepted | undefined {
	const name = r.span();
	if (name === undefined || !r.lit(')')) return undefined;
	const what = `${key} (${codeSpan(name)})`;
	if (r.lit(' pinned at ')) return pinnedRead(r, what);
	return r.lit(' at ') ? markedRead(r, what) : undefined;
}

/** What a baseline's statement excepts, read after its tool: its kind, ` baseline ` and its file. */
function baselineRead(r: Reader, tool: string): Excepted | undefined {
	const kind = r.re(/^(\S+) baseline /u);
	const file = kind === undefined ? undefined : r.span();
	return kind === undefined || file === undefined ? undefined : { form: 'baseline', what: `${tool} ${kind}`, file };
}

/**
 * A ruling's line read back as a statement for `id`, or none where it is not one (Design F 8.4, THE LATEST DECIDES: "A
 * ruling's line that is not in a statement's form is said to be so"): read, then written again as S writes it, and
 * kept only when that gives the line itself, its places in code-point order and its term in S's form.
 */
function statementRead(x: string, id: string): Stated | undefined {
	const r = readerOf(x);
	const first = r.lit(`${id} `) ? r.re(/^(\S+) /u) : undefined;
	if (first === undefined) return undefined;
	const excepted = r.lit('(') ? exceptionRead(r, first) : baselineRead(r, first);
	if (excepted === undefined || !r.lit('; ')) return undefined;
	const stated: Stated = { ...excepted, term: r.rest() };
	return TERM_TEXT.test(stated.term) && `${id} ${exceptedText(stated)}; ${stated.term}` === x ? stated : undefined;
}

/** What differs between two marked statements' places, in S's order: each file added or dropped, and each count changed. */
function locationsDiffer(was: readonly Location[], now: readonly Location[]): string[] {
	const paths = [...new Set([...was, ...now].map((l) => l.path))].sort(codePointOrder);
	return paths.flatMap((path) => {
		const a = was.find((l) => l.path === path)?.markers;
		const b = now.find((l) => l.path === path)?.markers;
		if (a === undefined) return [`${codeSpan(path)} added`];
		if (b === undefined) return [`${codeSpan(path)} dropped`];
		return a === b ? [] : [`the count at ${codeSpan(path)}, from ${a} to ${b}`];
	});
}

/** What differs between two pinned statements' places, in S's order: its path, its line, its count. */
function pinnedDiffer(was: Pinned, now: Pinned): string[] {
	return [
		...(was.path === now.path ? [] : [`its path, from ${codeSpan(was.path)} to ${codeSpan(now.path)}`]),
		...(was.code === now.code ? [] : [`its line, from ${codeSpan(was.code)} to ${codeSpan(now.code)}`]),
		...(was.findings === now.findings ? [] : [`its count, from ${was.findings} to ${now.findings}`])
	];
}

/** What differs between two statements' places, or their forms where those differ. */
function placesDiffer(was: Excepted, now: Excepted): string[] {
	if (was.form === 'marked' && now.form === 'marked') return locationsDiffer(was.locations, now.locations);
	if (was.form === 'pinned' && now.form === 'pinned') return pinnedDiffer(was.pinned, now.pinned);
	if (was.form === 'baseline' && now.form === 'baseline') return was.file === now.file ? [] : [`its file, from ${codeSpan(was.file)} to ${codeSpan(now.file)}`];
	return [`its form, from ${was.form} to ${now.form}`];
}

/**
 * What differs between what a ruling's statement excepts and what the entry's now does, one clause each, in S's order
 * (the lead's answers-8, Q4): its rule (a baseline's tool and kind), its form, then its places.
 */
function exceptsDiffer(was: Excepted, now: Excepted): string[] {
	if ((was.form === 'baseline') !== (now.form === 'baseline')) return [`its form, from ${was.form} to ${now.form}`];
	const what = was.what === now.what ? [] : [`${now.form === 'baseline' ? 'its tool and kind' : 'its rule'}, from ${was.what} to ${now.what}`];
	return [...what, ...placesDiffer(was, now)];
}

// ── The decision register (Design F 8.4, C3) ─────────────────────────────────────────────────────────────────────

/** A `REG-D` ruling as the decision register holds it. */
export interface Ruling {
	readonly id: string;
	readonly struck: boolean;
	/** Its heading's words after the id and ` — `. */
	readonly title: string;
	/** The 1-based line of its heading in the decision register. */
	readonly line: number;
	/** Its text, line by line: its heading's line, then each line before the next heading of any level. */
	readonly lines: readonly string[];
	/** The 1-based line of each heading of its id, in the register's order: under two, the approval check cannot tell which is the ruling. */
	readonly headings: readonly number[];
}

/**
 * A line outside every ruling's text (C3; version 8.5): its 1-based line, its text, the heading it stands under, none
 * before any heading, and whether it is itself a heading that starts no ruling (version 8.8: the lead's answers-25).
 */
export interface OutsideLine {
	readonly line: number;
	readonly text: string;
	readonly heading: { readonly line: number; readonly text: string } | undefined;
	readonly isHeading: boolean;
}

/** The decision register as the approval check reads it: each id's ruling (its first heading's), every ruling in the register's order, an id under two headings twice, and every line outside every ruling's text, each heading that starts no ruling among them (version 8.8; version 8.5 left out every heading's line). */
export interface DecisionRegister {
	readonly rulings: ReadonlyMap<string, Ruling>;
	readonly all: readonly Ruling[];
	readonly outside: readonly OutsideLine[];
}

/** A ruling's heading: `### `, its canonical id (`~~REG-D-nnn~~` where the register has struck it), ` — ` and its words. */
const HEADING = /^### (~~)?(REG-D-(?:\d{3}|[1-9]\d{3,}))(?:~~)? — (.*)$/su;
/** An ATX heading's start, after up to three spaces: one to six `#`, then a space, a tab or the line's end (CommonMark's), which ends a ruling's text (version 8.6; since version 8.8 THE NET reads no heading as markup). */
const HEADING_START = String.raw` {0,3}#{1,6}(?:[ \t]|$)`;
/** A heading of any level, `#` to `######` (CommonMark's ATX heading): it ends a ruling's text. */
const ANY_HEADING = new RegExp(`^${HEADING_START}`, 'u');

/**
 * The decision register read, by lines as §2's splitter reads them (LF, CR LF or a lone CR; version 8.5): each `REG-D`
 * ruling's text runs from its heading to the line before the next heading of any level; every other line stands
 * outside every ruling's text, under the last heading before it, or before any, a heading that starts no ruling among
 * them (version 8.8: the lead's answers-25), so that THE NET reads it as the plain paragraph is read.
 */
export function decisionRegisterOf(markdown: string): DecisionRegister {
	const found: { id: string; struck: boolean; title: string; line: number; lines: string[] }[] = [];
	const outside: OutsideLine[] = [];
	let current: (typeof found)[number] | undefined;
	let heading: OutsideLine['heading'];
	core.splitLines(markdown).forEach((line, i) => {
		if (!ANY_HEADING.test(line)) {
			if (current === undefined) outside.push({ line: i + 1, text: line, heading, isHeading: false });
			else current.lines.push(line);
			return;
		}
		const m = HEADING.exec(line);
		if (m === null) outside.push({ line: i + 1, text: line, heading, isHeading: true });
		heading = { line: i + 1, text: line };
		current = m === null ? undefined : { id: m[2] ?? '', struck: m[1] !== undefined, title: m[3] ?? '', line: i + 1, lines: [line] };
		if (current !== undefined) found.push(current);
	});
	const headings = new Map<string, number[]>();
	for (const r of found) headings.set(r.id, [...(headings.get(r.id) ?? []), r.line]);
	const all = found.map((r) => ({ ...r, headings: headings.get(r.id) ?? [r.line] }));
	const rulings = new Map<string, Ruling>();
	for (const r of all) if (!rulings.has(r.id)) rulings.set(r.id, r);
	return { rulings, all, outside };
}

/** The decision register's `REG-D` rulings by id, each its first heading's: the approval check's reading, which §5.3's reused number reads too. */
export function rulingsOf(markdown: string): Map<string, Ruling> {
	return new Map(decisionRegisterOf(markdown).rulings);
}

/** The [start, end) of each code span of a line, as CommonMark pairs backtick runs of one length: each run, from the first, to the next run of its length, where one follows; read in time linear in the line, each run's next of its length found once, from the line's end (version 8.6). */
function codeSpanRanges(line: string): (readonly [number, number])[] {
	const runs = [...line.matchAll(/`+/gu)].map((m) => [m.index, m[0].length] as const);
	const nextOfLength: number[] = [];
	const latest = new Map<number, number>();
	for (let j = runs.length - 1; j >= 0; j -= 1) {
		const n = runs[j]?.[1] ?? 0;
		nextOfLength[j] = latest.get(n) ?? -1;
		latest.set(n, j);
	}
	const out: (readonly [number, number])[] = [];
	for (let i = 0; i < runs.length; ) {
		const [start, n] = runs[i] ?? [0, 0];
		const close = nextOfLength[i] ?? -1;
		if (close < 0) {
			i += 1;
			continue;
		}
		out.push([start, (runs[close]?.[0] ?? 0) + n]);
		i = close + 1;
	}
	return out;
}

/** The line with each code span's characters blanked, so that nothing inside a code span is read as a strike or a Status: built once, left to right (version 8.6). */
function codeBlanked(line: string): string {
	let out = '';
	let last = 0;
	for (const [a, b] of codeSpanRanges(line)) {
		out += `${line.slice(last, a)}${' '.repeat(b - a)}`;
		last = b;
	}
	return out + line.slice(last);
}

/** The [start, length] of each strike of a line: a run of one or two tildes outside code spans, as GitHub reads one. */
function strikesOf(line: string): (readonly [number, number])[] {
	return [...codeBlanked(line).matchAll(/~+/gu)].filter((m) => m[0].length <= 2).map((m) => [m.index, m[0].length] as const);
}

/** Whether a line's strikes do not pair by length: an odd count of single tildes, or of double ones. */
function strikesUnpaired(line: string): boolean {
	const runs = strikesOf(line);
	return runs.filter(([, n]) => n === 1).length % 2 === 1 || runs.filter(([, n]) => n === 2).length % 2 === 1;
}

/** Each strike of a line that pairs: a strike (`strikesOf`) to the next of its length, as the opener's start, the closer's start and their length: one reading, which `unstruck` and THE NET read (version 8.6). */
function strikePairs(line: string): (readonly [number, number, number])[] {
	const out: (readonly [number, number, number])[] = [];
	let open: readonly [number, number] | undefined;
	for (const [start, n] of strikesOf(line)) {
		if (open === undefined) open = [start, n];
		else if (open[1] === n) {
			out.push([open[0], start, n]);
			open = undefined;
		}
	}
	return out;
}

/** The line as it shows unstruck: code spans blanked, and each struck span (`strikePairs`) dropped with its strikes. */
function unstruck(line: string): string {
	const b = codeBlanked(line);
	let out = '';
	let last = 0;
	for (const [open, close, n] of strikePairs(line)) {
		out += b.slice(last, open);
		last = close + n;
	}
	return out + b.slice(last);
}

/** The line with its strikes taken out and the struck text kept: a line struck whole or inside, read as written under its strikes (C2). */
function strikesDropped(line: string): string {
	let out = '';
	let last = 0;
	for (const [start, n] of strikesOf(line)) {
		out += line.slice(last, start);
		last = start + n;
	}
	return out + line.slice(last);
}

// ── GitHub's strikes (Design F 8.7, C2's GITHUB'S STRIKES; Appendix O's (A), F-R3-3 (b)): one definition, which THE NET and C3 read ──

/** A model of GitHub's renderer for its strikes (version 8.7): cmark-gfm's, as its source reads (GitHub's own engine, 0.29.0.gfm), or micromark's (4.0.2, with micromark-extension-gfm 3.0.0), which aims to match it and was run beside it. */
type StrikeModel = 'cmark' | 'micromark';
const STRIKE_MODELS: readonly StrikeModel[] = ['cmark', 'micromark'];

/** A line lower-cased in ASCII alone, so that its length and every other character are the line's. */
function asciiLower(l: string): string {
	return l.replaceAll(/[A-Z]/gu, (c) => c.toLowerCase());
}

/** CommonMark's block names for an HTML block of kind 6: 0.29's, which cmark-gfm reads, and 0.31's, which micromark reads (`search` added, `source` taken out), together. */
const BLOCK_NAMES: ReadonlySet<string> = new Set(
	'address article aside base basefont blockquote body caption center col colgroup dd details dialog dir div dl dt fieldset figcaption figure footer form frame frameset h1 h2 h3 h4 h5 h6 head header hr html iframe legend li link main menu menuitem nav noframes ol optgroup option p param search section source summary table tbody td tfoot th thead title tr track ul'.split(
		' '
	)
);
/** A leaf block at its first character, lower-cased in ASCII, that opens an HTML block of CommonMark's kinds 1 to 5. */
const LEAF_RAW_HTML = /^(?:<(?:pre|script|style|textarea)(?:[ \t>]|$)|<!--|<\?|<![a-z]|<!\[cdata\[)/u;
/** A leaf block at its first character that opens a fence: three backticks or more with no backtick after them, or three tildes or more. */
const LEAF_RAW_FENCE = /^(?:`{3,}[^`]*$|~{3,})/u;
/** An HTML block's tag of kind 6 at a leaf block's first character, lower-cased in ASCII, its name captured: `<` or `</`, a name, then white space, `>`, `/>` or the line's end. */
const BLOCK_TAG = /^<\/?([a-z][a-z0-9]*)(?:[ \t>]|\/>|$)/u;
/** A backslash escape, as a pattern's source: a backslash and one ASCII punctuation character. */
const ESCAPE_SOURCE = String.raw`\\[!-/:-@[-\x60{-~]`;
/** A link reference definition's label, its `:` and the white space after it (CommonMark 0.31.2, 4.7): a label not blank. */
const DEFINITION_LABEL = /^\[(?![ \t]*\])(?:[^\\[\]]|\\.)+\]:[ \t]*/u;
/** A link reference definition's destination in `<` and `>`. */
const DEFINITION_ANGLE = /^<(?:[^<>\\]|\\.)*>/u;
/** One character of a raw destination: none of a control character, a space, a parenthesis or a backslash; an escape; or a backslash before no ASCII punctuation. */
const DESTINATION_CHAR = String.raw`(?:[^\p{Cc} ()\\]|${ESCAPE_SOURCE}|\\(?![!-/:-@[-\x60{-~]))`;
/** A link reference definition's raw destination: its characters, and parentheses that pair, one level deep. */
const DEFINITION_RAW = new RegExp(String.raw`^(?:${DESTINATION_CHAR}|\(${DESTINATION_CHAR}*\))+`, 'u');
/** What may follow a link reference definition's destination, to the line's end, one pattern for each form: white space alone, or a title in `"`, `'` or parentheses after white space. */
const DEFINITION_TITLES: readonly RegExp[] = [/^[ \t]*$/u, /^[ \t]+"(?:[^"\\]|\\.)*"[ \t]*$/u, /^[ \t]+'(?:[^'\\]|\\.)*'[ \t]*$/u, /^[ \t]+\((?:[^()\\]|\\.)*\)[ \t]*$/u];

/** Whether a leaf block, from its first character, is a link reference definition alone on its line, which the page shows nothing of. */
function isDefinition(leaf: string): boolean {
	const label = DEFINITION_LABEL.exec(leaf)?.[0].length;
	if (label === undefined) return false;
	const rest = leaf.slice(label);
	const destination = (rest.startsWith('<') ? DEFINITION_ANGLE : DEFINITION_RAW).exec(rest)?.[0].length;
	if (destination === undefined) return false;
	const after = rest.slice(destination);
	return DEFINITION_TITLES.some((title) => title.test(after));
}

/** Whether a leaf block, from its first character, reads no inline markup: an HTML block of CommonMark's kinds 1 to 6, a fence (`LEAF_RAW_HTML`, `LEAF_RAW_FENCE`, `BLOCK_TAG`), or a link reference definition (`isDefinition`). */
function leafPlain(leaf: string): boolean {
	const lower = asciiLower(leaf);
	const name = BLOCK_TAG.exec(lower)?.[1];
	return LEAF_RAW_HTML.test(lower) || LEAF_RAW_FENCE.test(lower) || (name !== undefined && BLOCK_NAMES.has(name)) || isDefinition(leaf);
}

/** Each column of a line, as the index of the character it reads: a tab reads to the next column of four. */
function columnsOf(l: string): number[] {
	const at: number[] = [];
	for (let i = 0; i < l.length; i += 1) {
		at.push(i);
		if (l[i] === '\t') while (at.length % 4 !== 0) at.push(i);
	}
	return at;
}

/** How many columns a list marker at column `s` takes: `-`, `+` or `*`, or 1 to 9 digits and `.` or `)`; 0 where none stands there (`ch` reads a column). */
function listMarkerWidth(ch: (k: number) => string, s: number): number {
	const c = ch(s);
	if (c === '-' || c === '+' || c === '*') return 1;
	let w = 0;
	while (w < 9 && /^\d$/u.test(ch(s + w))) w += 1;
	return w > 0 && (ch(s + w) === '.' || ch(s + w) === ')') ? w + 1 : 0;
}

/**
 * The first character of a line's first leaf block, as CommonMark reads the block quote markers and list markers
 * before it (0.31.2, 5.1 and 5.2), its tabs read to columns of four; or -1 where that leaf reads no inline markup:
 * indented code (four columns of white space, or a list marker and five), a fence, an HTML block of kinds 1 to 6 or a
 * link reference definition (`leafPlain`), or none, the line blank after its markers.
 */
function inlineStartOf(l: string): number {
	const at = columnsOf(l);
	const ch = (k: number): string => {
		const c = k < at.length ? l.charAt(at[k] ?? 0) : '';
		return c === '\t' ? ' ' : c;
	};
	const spacesFrom = (k: number): number => {
		let e = k;
		while (ch(e) === ' ') e += 1;
		return e;
	};
	/** Where what follows a container marker at column `s` starts; undefined where none stands there; -1 where the leaf after it is indented code or none. */
	const afterMarker = (s: number): number | undefined => {
		if (ch(s) === '>') return ch(s + 1) === ' ' ? s + 2 : s + 1;
		const w = listMarkerWidth(ch, s);
		if (w === 0 || (s + w < at.length && ch(s + w) !== ' ')) return undefined;
		const e = spacesFrom(s + w);
		return e >= at.length || e - (s + w) >= 5 ? -1 : e;
	};
	let k = 0;
	for (;;) {
		const s = spacesFrom(k);
		if (s >= at.length || s - k >= 4) return -1;
		const next = afterMarker(s);
		if (next === undefined) {
			const o = at[s] ?? 0;
			return leafPlain(l.slice(o)) ? -1 : o;
		}
		if (next < 0) return -1;
		k = next;
	}
}

/** One ASCII punctuation character: what a backslash escapes. */
const ASCII_PUNCT = /^[!-/:-@[-`{-~]$/u;
/** A URI autolink at a `<` (CommonMark 0.31.2, 6.5): a scheme, `:`, and no space, `<`, `>` or ASCII control character, to `>`. */
const URI_AUTOLINK = /^<[A-Za-z][A-Za-z0-9+.-]{1,31}:(?:[^ <>\p{Cc}]|[\x80-\x9f])*>/u;
/** An email autolink at a `<` (CommonMark 0.31.2, 6.5). */
const EMAIL_AUTOLINK = /^<[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*>/u;
/** A processing instruction at a `<` (CommonMark 0.31.2, 6.6). */
const PROCESSING = /^<\?[\s\S]*?\?>/u;
/** A declaration at a `<` (CommonMark 0.31.2, 6.6). */
const DECLARATION = /^<![A-Za-z][^>]*>/u;
/** A CDATA section at a `<` (CommonMark 0.31.2, 6.6). */
const CDATA = /^<!\[CDATA\[[\s\S]*?\]\]>/u;
/** White space beside a delimiter run, as cmark-gfm reads it: Unicode's Zs, tab, line feed, form feed and carriage return. */
const CMARK_SPACE = /^[\t\n\f\r\p{Zs}]$/u;
/** Punctuation beside a delimiter run, as cmark-gfm reads it: ASCII's, and Unicode's P. */
const CMARK_PUNCT = /^[!-/:-@[-`{-~\p{P}]$/u;
/** White space beside a delimiter run, as micromark reads it: JavaScript's `\s`, read on one UTF-16 code unit. */
const MICROMARK_SPACE = /^\s$/u;
/** Punctuation beside a delimiter run, as micromark reads it: Unicode's P and S, read on one UTF-16 code unit. */
const MICROMARK_PUNCT = /^[\p{P}\p{S}]$/u;

/** A run of `*`, `_` or one or two tildes, as GitHub's inline parser reads it: where it stands, its character, its length as scanned and what is left of it, and whether it can open or close. */
interface Delim {
	readonly at: number;
	readonly char: string;
	readonly orig: number;
	len: number;
	readonly open: boolean;
	readonly close: boolean;
}

/** One strike: its opening run's start, its closing run's start, and the runs' length. */
type Strike = readonly [number, number, number];

/** A line as GitHub's inline parser reads it, under one model: its strikes, and its code spans' [start, end). */
interface GithubLine {
	readonly strikes: readonly Strike[];
	readonly code: readonly (readonly [number, number])[];
}

/** Whether `l[i]` is the low half of a surrogate pair whose high half is `l[i - 1]`: the code point at `l[i - 1]` is past U+FFFF. */
function isLowSurrogate(l: string, i: number): boolean {
	return (l.codePointAt(i - 1) ?? 0) > 0xffff;
}

/** What stands beside a delimiter run, at `l[i - 1]` (`before`) or `l[i]`: 1 white space (the line's start and end among it), 2 punctuation, 0 any other; a code point under cmark-gfm's model, one UTF-16 code unit under micromark's. */
function sideOf(model: StrikeModel, l: string, i: number, before: boolean, start: number): 0 | 1 | 2 {
	if (before ? i <= start : i >= l.length) return 1;
	let ch: string;
	if (model === 'micromark') ch = l.charAt(before ? i - 1 : i);
	else if (before) ch = isLowSurrogate(l, i - 1) ? l.slice(i - 2, i) : l.charAt(i - 1);
	else ch = String.fromCodePoint(l.codePointAt(i) ?? 0);
	const [space, punct] = model === 'micromark' ? [MICROMARK_SPACE, MICROMARK_PUNCT] : [CMARK_SPACE, CMARK_PUNCT];
	if (space.test(ch)) return 1;
	return punct.test(ch) ? 2 : 0;
}

/** micromark's attention markers: a run of `*` or `_` before one of them can open, and after one can close (micromark's default `*` and `_`, and the GFM extension's `~`). */
const ATTENTION_MARKERS = '~*_';

/** The run `l[at..end)` of `char` as a delimiter: CommonMark's flanking rules, with micromark's own rule that a `*` or `_` beside one of its attention markers opens or closes. */
function delimOf(model: StrikeModel, l: string, at: number, end: number, char: string, start: number): Delim {
	const b = sideOf(model, l, at, true, start);
	const a = sideOf(model, l, end, false, start);
	let open = a === 0 || (a === 2 && b !== 0);
	let close = b === 0 || (b === 2 && a !== 0);
	if (model === 'micromark' && char !== '~') {
		open ||= end < l.length && ATTENTION_MARKERS.includes(l.charAt(end));
		close ||= at > start && ATTENTION_MARKERS.includes(l.charAt(at - 1));
	}
	if (char === '_') {
		const opens = open;
		open = opens && (b !== 0 || !close);
		close = close && (a !== 0 || !opens);
	}
	return { at, char, orig: end - at, len: end - at, open, close };
}

/** Each run of backticks of a line, and for each the start of the next run of its length, and of the next one backtick shorter (a run whose first backtick a backslash escapes): so that a code span's end is found once. */
function ticksOf(l: string): (i: number) => readonly [number, number] {
	const starts: number[] = [];
	const lens: number[] = [];
	for (const m of l.matchAll(/`+/gu)) {
		starts.push(m.index);
		lens.push(m[0].length);
	}
	const index = new Map(starts.map((s, k) => [s, k]));
	const nextSame: number[] = [];
	const nextLess: number[] = [];
	const latest = new Map<number, number>();
	for (let k = starts.length - 1; k >= 0; k -= 1) {
		const len = lens[k] ?? 0;
		nextSame[k] = latest.get(len) ?? -1;
		nextLess[k] = latest.get(len - 1) ?? -1;
		latest.set(len, k);
	}
	return (i) => {
		const k = index.get(i);
		const r = k ?? index.get(i - 1);
		if (r === undefined) return [1, -1];
		const close = (k === undefined ? nextLess : nextSame)[r] ?? -1;
		return [(lens[r] ?? 1) - (k === undefined ? 1 : 0), close < 0 ? -1 : (starts[close] ?? -1)];
	};
}

/** Where the line's HTML forms can end, read once: its last `-->`, `?>`, `]]>` and `>`, and CommonMark's ends. */
interface Tails {
	readonly ends: Ends;
	readonly pi: number;
	readonly cdata: number;
	readonly gt: number;
}

function tailsOf(l: string): Tails {
	return { ends: endsOf(l, false), pi: l.lastIndexOf('?>'), cdata: l.lastIndexOf(']]>'), gt: l.lastIndexOf('>') };
}

/** Where an autolink or raw HTML at `l[i]`, a `<`, ends (CommonMark 0.31.2, 6.5 and 6.6: an open or closing tag, a comment, a processing instruction, a declaration or a CDATA section), complete on the line; `i` where none starts there. */
function inlineHtmlEnd(l: string, i: number, t: Tails): number {
	const auto = lengthAt(URI_AUTOLINK, l, i) || lengthAt(EMAIL_AUTOLINK, l, i);
	if (auto > 0) return i + auto;
	const tag = htmlEnd(l, i, t.ends);
	if (tag > i) return tag;
	if (l.startsWith('<?', i)) return t.pi >= i + 2 ? i + lengthAt(PROCESSING, l, i) : i;
	if (l.startsWith('<![CDATA[', i)) return t.cdata >= i + 9 ? i + lengthAt(CDATA, l, i) : i;
	if (l[i + 1] === '!') return t.gt > i ? i + lengthAt(DECLARATION, l, i) : i;
	return i;
}

/** What an inline link's parts are read from, read once for the line: the depth of unescaped parentheses before each place; for each place, the first unescaped `)` at its depth, the first ASCII control character or space, the end of its run of spaces and tabs, and the next unescaped `<` or `>`, `"`, `'`, and `(` or `)`. */
interface LinkTables {
	readonly depth: Int32Array;
	readonly close: Int32Array;
	readonly stop: Int32Array;
	readonly spaces: Int32Array;
	readonly angle: Int32Array;
	readonly dq: Int32Array;
	readonly sq: Int32Array;
	readonly paren: Int32Array;
}

/** Which characters of a line a backslash escapes (1): each ASCII punctuation character after a backslash that is not itself escaped. */
function escapedOf(l: string): Uint8Array {
	const esc = new Uint8Array(l.length + 1);
	let i = 0;
	while (i < l.length) {
		if (l[i] === '\\' && ASCII_PUNCT.test(l.charAt(i + 1))) {
			esc[i + 1] = 1;
			i += 2;
		} else i += 1;
	}
	return esc;
}

/** What a parenthesis does to the depth: `(` 1, `)` -1, any other character 0. */
function parenStep(c: string): number {
	if (c === '(') return 1;
	return c === ')' ? -1 : 0;
}

/** `a[i]` set to `i` where `hit`, and otherwise to `a[i + 1]`: the next place at or after `i` that hits, read from the line's end. */
function nextHit(a: Int32Array, i: number, hit: boolean): void {
	a[i] = hit ? i : (a[i + 1] ?? -1);
}

function linkTablesOf(l: string): LinkTables {
	const n = l.length;
	const esc = escapedOf(l);
	const depth = new Int32Array(n + 1);
	for (let i = 0; i < n; i += 1) depth[i + 1] = (depth[i] ?? 0) + (esc[i] === 1 ? 0 : parenStep(l.charAt(i)));
	const t: LinkTables = {
		depth,
		close: new Int32Array(n + 1).fill(-1),
		stop: new Int32Array(n + 1).fill(n),
		spaces: new Int32Array(n + 1).fill(n),
		angle: new Int32Array(n + 1).fill(-1),
		dq: new Int32Array(n + 1).fill(-1),
		sq: new Int32Array(n + 1).fill(-1),
		paren: new Int32Array(n + 1).fill(-1)
	};
	const firstClose = new Map<number, number>();
	const fill = (i: number): void => {
		const c = l.charAt(i);
		const plain = esc[i] !== 1;
		const d = depth[i] ?? 0;
		if (plain && c === ')') firstClose.set(d, i);
		t.close[i] = firstClose.get(d) ?? -1;
		const code = l.codePointAt(i) ?? Number.NaN;
		nextHit(t.stop, i, code <= 0x20 || code === 0x7f);
		nextHit(t.spaces, i, c !== ' ' && c !== '\t');
		nextHit(t.angle, i, plain && (c === '<' || c === '>'));
		nextHit(t.dq, i, plain && c === '"');
		nextHit(t.sq, i, plain && c === "'");
		nextHit(t.paren, i, plain && (c === '(' || c === ')'));
	};
	for (let i = n - 1; i >= 0; i -= 1) fill(i);
	return t;
}

/** Where an inline link's destination at `l[i]` ends: in `<` and `>`, or raw, to its first space or control character, where that stands at the depth the destination started at; -1 where none does. */
function destinationEnd(l: string, i: number, t: LinkTables): number {
	if (l[i] === '<') {
		const q = t.angle[i + 1] ?? -1;
		return q >= 0 && l[q] === '>' ? q + 1 : -1;
	}
	const stop = t.stop[i] ?? l.length;
	return stop === i || t.depth[stop] !== t.depth[i] ? -1 : stop;
}

/** Where a link title opening at `l[i]` closes: the next unescaped `"` after `"`, `'` after `'`, or `)` after `(` (a `(` before it closes none); -1 where none does. */
function titleCloseOf(l: string, i: number, t: LinkTables): number {
	const c = l[i];
	if (c === '"') return t.dq[i + 1] ?? -1;
	if (c === "'") return t.sq[i + 1] ?? -1;
	if (c !== '(') return -1;
	const q = t.paren[i + 1] ?? -1;
	return q >= 0 && l[q] === ')' ? q : -1;
}

/** Where an inline link ends after its destination ends at `dest`: its `)`, or white space, a title and its `)`; -1 where none does. */
function titleEnd(l: string, dest: number, t: LinkTables): number {
	const i = t.spaces[dest] ?? l.length;
	if (l[i] === ')') return i + 1;
	if (i === dest) return -1;
	const q = titleCloseOf(l, i, t);
	if (q < 0) return -1;
	const e = t.spaces[q + 1] ?? l.length;
	return l[e] === ')' ? e + 1 : -1;
}

/** Where an inline link's `(`, destination, title and `)` end, right after a `]` at `p - 1` (CommonMark 0.31.2, 6.3); -1 where none does. A reference link needs a definition, which stands on another line, so the line alone reads none. */
function linkEnd(l: string, p: number, t: LinkTables): number {
	if (l[p] !== '(') return -1;
	const i = t.spaces[p + 1] ?? l.length;
	if (l[i] === ')') return i + 1;
	const close = l[i] === '<' ? -1 : (t.close[i] ?? -1);
	if (close >= 0 && close < (t.stop[i] ?? l.length)) return close + 1;
	const dest = destinationEnd(l, i, t);
	return dest < 0 ? -1 : titleEnd(l, dest, t);
}

/** Every opener at or after `at` taken off each of `stacks`. */
function spendFrom(stacks: readonly Delim[][], at: number): void {
	for (const s of stacks) while ((s.at(-1)?.at ?? -1) >= at) s.pop();
}

/** The strikes of runs that pair as micromark pairs tildes: each closing run, left to right, takes the nearest opening run of its own length before it, and every run between them is spent. */
function strikePass(runs: readonly Delim[]): Strike[] {
	const out: Strike[] = [];
	const open: [Delim[], Delim[]] = [[], []];
	for (const c of runs) {
		const o = c.close ? open[c.orig - 1]?.at(-1) : undefined;
		if (o === undefined) {
			if (c.open) open[c.orig - 1]?.push(c);
			continue;
		}
		out.push([o.at, c.at, c.orig]);
		spendFrom(open, o.at);
	}
	return out;
}

/** Stacks of opening runs, one for each class a closing run's rule of three asks about, so that the nearest opener is found in constant time: push one, find the nearest of a character at or after a floor that a closer takes, and spend every opener after a place (and the one at it, where `self`). */
interface Openers {
	readonly push: (d: Delim) => void;
	readonly nearest: (char: string, floor: number, fits: (o: Delim) => boolean) => Delim | undefined;
	readonly spend: (at: number, self: boolean) => void;
}

function openersOf(keyOf: (d: Delim) => string): Openers {
	const stacks = new Map<string, Delim[]>();
	return {
		push(d) {
			const k = keyOf(d);
			const s = stacks.get(k);
			if (s === undefined) stacks.set(k, [d]);
			else s.push(d);
		},
		nearest(char, floor, fits) {
			let best: Delim | undefined;
			for (const s of stacks.values()) {
				const o = s.at(-1);
				if (o?.char !== char || o.at < floor || !fits(o)) continue;
				if (best === undefined || o.at > best.at) best = o;
			}
			return best;
		},
		spend(at, self) {
			for (const s of stacks.values()) while ((s.at(-1)?.at ?? -1) > at || (self && s.at(-1)?.at === at)) s.pop();
		}
	};
}

/** Whether the opener `o` and the closer `c` may pair under the rule of three (CommonMark 0.31.2, 6.2, rule 9), as cmark-gfm reads it, from the runs' lengths as scanned. */
function threeAllowsScanned(o: Delim, c: Delim): boolean {
	return !((o.close || c.open) && c.orig % 3 !== 0 && (o.orig + c.orig) % 3 === 0);
}

/** Whether the opener `o` and the closer `c` may pair under the rule of three, as micromark reads it, from the sizes left of the runs. */
function threeAllowsLeft(o: Delim, c: Delim): boolean {
	return !((o.close || c.open) && c.len % 3 !== 0 && (o.len + c.len) % 3 === 0);
}

/** The strikes of runs as cmark-gfm's process_emphasis pairs them on one stack: each closing run, left to right, takes the nearest opener of its character the rule of three allows, above the floor its character and length's last failed closer set; emphasis spends the runs between; two tilde runs strike where their lengths are equal, and where they are not, both and every run between are spent and nothing is struck. */
function cmarkPairs(runs: readonly Delim[]): Strike[] {
	const out: Strike[] = [];
	const openers = openersOf((d) => `${d.char}${d.orig % 3}${d.close ? 1 : 0}`);
	const floors = new Map<string, number>();
	/** The tilde runs `o` and `c` struck where their lengths are equal, and both spent. */
	const strike = (o: Delim, c: Delim): true => {
		if (o.orig === c.orig) out.push([o.at, c.at, c.orig]);
		openers.spend(o.at, true);
		return true;
	};
	/** Whether the closer `c` is spent, pairing with openers as process_emphasis does. */
	const spends = (c: Delim): boolean => {
		const floorKey = `${c.char}${c.orig % 3}`;
		while (c.close) {
			const o = openers.nearest(c.char, floors.get(floorKey) ?? -1, (x) => threeAllowsScanned(x, c));
			if (o === undefined) {
				floors.set(floorKey, c.at);
				return false;
			}
			openers.spend(o.at, false);
			if (c.char === '~') return strike(o, c);
			const use = c.len >= 2 && o.len >= 2 ? 2 : 1;
			o.len -= use;
			c.len -= use;
			if (o.len === 0) openers.spend(o.at, true);
			if (c.len === 0) return true;
		}
		return false;
	};
	for (const c of runs) if (!spends(c) && c.open) openers.push(c);
	return out;
}

/** The strikes of runs as micromark pairs them where its emphasis is resolved first: emphasis pairs as micromark's attention pairs it (the nearest opener of its marker the rule of three allows, by the sizes left), the tildes inside each pair strike among themselves alone, and those outside every pair strike after. */
function emphasisFirst(runs: readonly Delim[]): Strike[] {
	const out: Strike[] = [];
	const openers = openersOf((d) => `${d.char}${d.len % 3}${d.close ? 1 : 0}`);
	const pending: Delim[] = [];
	/** The runs pending after the opener `o` taken off, and its tildes struck among themselves alone. */
	const strikeInside = (o: Delim): void => {
		const inside: Delim[] = [];
		while ((pending.at(-1)?.at ?? -1) > o.at) inside.push(pending.pop() as Delim);
		inside.reverse();
		out.push(...strikePass(inside.filter((d) => d.char === '~')));
	};
	/** Whether the closer `c` is spent, pairing with openers as micromark's attention does. */
	const spends = (c: Delim): boolean => {
		while (c.close) {
			const o = openers.nearest(c.char, -1, (x) => threeAllowsLeft(x, c));
			if (o === undefined) return false;
			strikeInside(o);
			openers.spend(o.at, true);
			const use = o.len > 1 && c.len > 1 ? 2 : 1;
			o.len -= use;
			c.len -= use;
			if (o.len > 0) openers.push(o);
			else pending.pop();
			if (c.len === 0) return true;
		}
		return false;
	};
	for (const c of runs) {
		if (c.char === '~') pending.push(c);
		else if (!spends(c) && c.open) {
			openers.push(c);
			pending.push(c);
		}
	}
	out.push(...strikePass(pending.filter((d) => d.char === '~')));
	return out;
}

/** The strikes of runs in one span under `model`: cmark-gfm's one stack; or micromark's, tildes first where they are (`strike`: a link's text, or a line whose first run is a tilde run), emphasis first otherwise. */
function pairRuns(runs: readonly Delim[], model: StrikeModel, first: 'strike' | 'emphasis'): Strike[] {
	if (model === 'cmark') return cmarkPairs(runs);
	return first === 'strike' ? strikePass(runs.filter((d) => d.char === '~')) : emphasisFirst(runs);
}

/** GFM's literal autolinks on one line, read once: where micromark's trail of punctuation starts, at each index and at the line's end; where each model's domain, read from each index, stops; where cmark-gfm's link, from each index, meets white space or `<`; the last `.` at or before each index; and how many `_` stand before each. */
interface LiteralTables {
	readonly trail: readonly boolean[];
	readonly mmStop: readonly number[];
	readonly cmStop: readonly number[];
	readonly cmEnd: readonly number[];
	readonly lastDot: readonly number[];
	readonly unders: readonly number[];
}

/** An ASCII letter. */
const ASCII_ALPHA = /^[A-Za-z]$/u;
/** An ASCII letter or digit. */
const ASCII_ALNUM = /^[A-Za-z0-9]$/u;
/** A character of an email address's first part, as micromark reads one (its `gfmAtext`). */
const ATEXT = /^[A-Za-z0-9+\-._]$/u;
/** White space as cmark-gfm's `cmark_isspace` reads it: ASCII's. */
const ASCII_SPACE = /^[\t\n\v\f\r ]$/u;
/** One character of white space, as JavaScript reads it. */
const WHITE = /^\s$/u;
/** The punctuation a trail of micromark's literal autolink holds, each character continuing it. */
const TRAIL_PUNCT = `!"')*,.:;?_~`;

/** Whether a domain stops at `l[i]` under cmark-gfm's model: white space or punctuation but `_`, `.` and `-`, read on a code point, the low half of a surrogate pair never. */
function cmarkStopsAt(l: string, i: number): boolean {
	const c = l.charAt(i);
	if (isLowSurrogate(l, i) || c === '_' || c === '.' || c === '-') return false;
	const cp = String.fromCodePoint(l.codePointAt(i) ?? 0);
	return CMARK_SPACE.test(cp) || CMARK_PUNCT.test(cp);
}

/** The last `.` at or before each index of a line, and how many `_` stand before each. */
function dotsAndUnders(l: string): { readonly lastDot: number[]; readonly unders: number[] } {
	const lastDot: number[] = [];
	const unders: number[] = [0];
	let dot = -1;
	let count = 0;
	for (let i = 0; i < l.length; i += 1) {
		if (l[i] === '.') dot = i;
		lastDot.push(dot);
		if (l[i] === '_') count += 1;
		unders.push(count);
	}
	return { lastDot, unders };
}

function literalTablesOf(l: string): LiteralTables {
	const n = l.length;
	const trail: boolean[] = new Array<boolean>(n + 1).fill(true);
	const alphaEnd: number[] = new Array<number>(n + 1).fill(n);
	const mmStop: number[] = new Array<number>(n + 1).fill(n);
	const cmStop: number[] = new Array<number>(n + 1).fill(n);
	const cmEnd: number[] = new Array<number>(n + 1).fill(n);
	/** Whether a trail of punctuation that micromark leaves out of a link starts at `l[i]` and runs to white space, `<` or the line's end. */
	const trailAt = (i: number, c: string): boolean => {
		if (TRAIL_PUNCT.includes(c)) return trail[i + 1] ?? true;
		if (c === '&') {
			const e = alphaEnd[i + 1] ?? n;
			return e > i + 1 && l.charAt(e) === ';' && (trail[e + 1] ?? true);
		}
		if (c === ']') {
			const d = l.charAt(i + 1);
			return d === '' || d === '(' || d === '[' || WHITE.test(d) || (trail[i + 1] ?? true);
		}
		return c === '<' || WHITE.test(c);
	};
	for (let i = n - 1; i >= 0; i -= 1) {
		const c = l.charAt(i);
		alphaEnd[i] = ASCII_ALPHA.test(c) ? (alphaEnd[i + 1] ?? n) : i;
		trail[i] = trailAt(i, c);
		const mm = c === '.' || c === '_' ? (trail[i] ?? true) : WHITE.test(c) || (c !== '-' && MICROMARK_PUNCT.test(c));
		mmStop[i] = mm ? i : (mmStop[i + 1] ?? n);
		cmStop[i] = cmarkStopsAt(l, i) ? i : (cmStop[i + 1] ?? n);
		cmEnd[i] = ASCII_SPACE.test(c) || c === '<' ? i : (cmEnd[i + 1] ?? n);
	}
	return { trail, mmStop, cmStop, cmEnd, ...dotsAndUnders(l) };
}

/** Whether a domain `l[p..e)` holds a `_` in its last two parts, split at `.`: a domain neither model links. */
function underscoreInLastTwo(t: LiteralTables, p: number, e: number): boolean {
	const d1 = e > p ? (t.lastDot[e - 1] ?? -1) : -1;
	let from = p;
	if (d1 >= p) {
		const d2 = d1 > p ? (t.lastDot[d1 - 1] ?? -1) : -1;
		if (d2 >= p) from = d2 + 1;
	}
	return (t.unders[e] ?? 0) - (t.unders[from] ?? 0) > 0;
}

/** micromark's email autolink at `l[i]` (its `tokenizeEmailAutolink`): where it ends, or -1. */
function micromarkEmailEnd(l: string, i: number): number {
	let j = i;
	while (ATEXT.test(l.charAt(j))) j += 1;
	if (l.charAt(j) !== '@') return -1;
	j += 1;
	let dot = false;
	let data = false;
	for (;;) {
		const c = l.charAt(j);
		if (c === '.' && ASCII_ALNUM.test(l.charAt(j + 1))) dot = true;
		else if (c === '-' || c === '_' || ASCII_ALNUM.test(c)) data = true;
		else break;
		j += 1;
	}
	return data && dot && ASCII_ALPHA.test(l.charAt(j - 1)) ? j : -1;
}

/** micromark's path of a www or http(s) autolink, from its domain's stop (its `tokenizePath`): where it ends. */
function micromarkPathEnd(l: string, from: number, t: LiteralTables): number {
	let open = 0;
	let close = 0;
	for (let i = from; i < l.length; i += 1) {
		const c = l.charAt(i);
		if (c === '(') open += 1;
		else if (c === ')' && close < open) close += 1;
		else if (`!"&')*,.:;<?]_~`.includes(c)) {
			if (t.trail[i] === true) return i;
			if (c === ')') close += 1;
		} else if (WHITE.test(c)) return i;
	}
	return l.length;
}

/** micromark's email autolink at `l[i]`, after `prev`: where it ends, or -1. */
function micromarkEmailAt(l: string, i: number, prev: string): number {
	return ATEXT.test(l.charAt(i)) && prev !== '/' && !ATEXT.test(prev) ? micromarkEmailEnd(l, i) : -1;
}

/** micromark's www autolink at `l[i]`, after `prev`: `www.` in any case after the line's start, a space, a tab, `(`, `*`, `_`, `[`, `]` or `~`, its domain with no `_` in its last two parts; where its path ends, or -1. */
function micromarkWwwAt(l: string, i: number, prev: string, t: LiteralTables): number {
	const c = l.charAt(i);
	if (c !== 'w' && c !== 'W') return -1;
	if (!(prev === '' || '\t (*_[]~'.includes(prev)) || !/^[wW]{3}\./u.test(l.slice(i, i + 4)) || i + 4 >= l.length) return -1;
	const e = t.mmStop[i] ?? l.length;
	return underscoreInLastTwo(t, i, e) ? -1 : micromarkPathEnd(l, e, t);
}

/** micromark's http(s) autolink at `l[i]`, after `prev`: `http://` or `https://` in any case after no ASCII letter, then no control character, white space or punctuation, its domain with no `_` in its last two parts; where its path ends, or -1. */
function micromarkHttpAt(l: string, i: number, prev: string, t: LiteralTables): number {
	const c = l.charAt(i);
	if ((c !== 'h' && c !== 'H') || ASCII_ALPHA.test(prev)) return -1;
	const m = /^https?:\/\//iu.exec(l.slice(i, i + 8));
	if (m === null) return -1;
	const d = i + m[0].length;
	const x = l.codePointAt(d) ?? Number.NaN;
	if (d >= l.length || x < 32 || x === 127 || WHITE.test(l.charAt(d)) || MICROMARK_PUNCT.test(l.charAt(d))) return -1;
	const e = t.mmStop[d] ?? l.length;
	return underscoreInLastTwo(t, d, e) ? -1 : micromarkPathEnd(l, e, t);
}

/**
 * micromark's literal autolink at `l[i]` (micromark-extension-gfm-autolink-literal 2.1.0, as it runs here), outside
 * link text: an email address; `www.`; or `http://` or `https://` (each its own rule). Where it ends, or -1.
 */
function micromarkLiteralEnd(l: string, i: number, start: number, t: LiteralTables): number {
	const prev = i > start ? l.charAt(i - 1) : '';
	const email = micromarkEmailAt(l, i, prev);
	if (email > 0) return email;
	const www = micromarkWwwAt(l, i, prev, t);
	return www >= 0 ? www : micromarkHttpAt(l, i, prev, t);
}

/** Where cmark-gfm's literal autolink at `l[i]`, after `prev`, starts its domain: `www.` after the line's start, ASCII white space, `*`, `_`, `~` or `(`; or after `http://`, `https://` or `ftp://` in any case, after no ASCII letter and before a letter or digit; -1 where none. */
function cmarkDomainAt(l: string, i: number, prev: string): number {
	if (l.startsWith('www.', i) && (prev === '' || '*_~('.includes(prev) || ASCII_SPACE.test(prev))) return i;
	if (ASCII_ALPHA.test(prev)) return -1;
	const m = /^(?:https?|ftp):\/\//iu.exec(l.slice(i, i + 9));
	return m !== null && ASCII_ALNUM.test(l.charAt(i + m[0].length)) ? i + m[0].length : -1;
}

/** How many `(` and `)` stand in `l[i..e)`. */
function parenCounts(l: string, i: number, e: number): { opens: number; closes: number } {
	let opens = 0;
	let closes = 0;
	for (let k = i; k < e; k += 1) {
		if (l[k] === '(') opens += 1;
		else if (l[k] === ')') closes += 1;
	}
	return { opens, closes };
}

/** Where an entity reference that ends with the `;` at `l[e - 1]` starts, after `l[i]`: its `&`; or `e - 1`, the `;` alone, where none does. */
function entityStart(l: string, i: number, e: number): number {
	let k = e - 2;
	while (k > i && ASCII_ALPHA.test(l.charAt(k))) k -= 1;
	return k < e - 2 && l.charAt(k) === '&' ? k : e - 1;
}

/** Where cmark-gfm's literal autolink from `l[i]` to `end` ends, less its trailing `?`, `!`, `.`, `,`, `:`, `*`, `_` and `~`, an unbalanced `)` and an entity reference; -1 where nothing is left. */
function cmarkTrimmedEnd(l: string, i: number, end: number): number {
	let e = end;
	const counts = parenCounts(l, i, e);
	while (e > i) {
		const c = l.charAt(e - 1);
		if (c === ')') {
			if (counts.closes <= counts.opens) break;
			counts.closes -= 1;
			e -= 1;
		} else if ('?!.,:*_~'.includes(c)) e -= 1;
		else if (c === ';') e = entityStart(l, i, e);
		else break;
	}
	return e > i ? e : -1;
}

/**
 * cmark-gfm's literal autolink at `l[i]` (its autolink extension, as I read its source, and the GFM spec 0.29's
 * section 6.9), outside link text: from its domain's start (`cmarkDomainAt`), its domain with no `_` in its last two
 * parts, to ASCII white space or `<`, trimmed (`cmarkTrimmedEnd`). Where it ends, or -1.
 */
function cmarkLiteralEnd(l: string, i: number, start: number, t: LiteralTables): number {
	const domain = cmarkDomainAt(l, i, i > start ? l.charAt(i - 1) : '');
	if (domain < 0 || underscoreInLastTwo(t, domain, t.cmStop[domain + 1] ?? l.length)) return -1;
	return cmarkTrimmedEnd(l, i, t.cmEnd[i] ?? l.length);
}

/** Where a literal autolink that starts at `l[i]` ends, under `model`, or -1. */
function literalEnd(model: StrikeModel, l: string, i: number, start: number, t: LiteralTables): number {
	return model === 'micromark' ? micromarkLiteralEnd(l, i, start, t) : cmarkLiteralEnd(l, i, start, t);
}

/** A character a literal autolink can start at, under either model. */
const LITERAL_START = /^[A-Za-z0-9+\-._]$/u;

/** Link text open on a line: whether it is an image's, whether a link may still close it, and how many delimiter runs stood before it. */
interface Bracket {
	readonly image: boolean;
	active: boolean;
	readonly runs: number;
}

/**
 * A line as GitHub's inline parser reads it under `model` (Design F 8.7, C2's GITHUB'S STRIKES): none for a line whose
 * first block opens an HTML block or a fence; otherwise read after its list markers, left to right: a literal autolink
 * outside link text is text; a backslash before ASCII punctuation makes it text; a run of backticks opens a code span
 * to the next run of its length, or is text; a `<` opens an autolink or raw HTML complete on the line; `[` or `![`
 * opens link text, which an inline link closes, its runs paired inside it alone, its destination and title read as
 * nothing; and each run of `*`, `_`, or one or two tildes, is a delimiter. Its strikes, and its code spans.
 */
function githubLine(l: string, model: StrikeModel): GithubLine {
	const strikes: Strike[] = [];
	const code: (readonly [number, number])[] = [];
	const start = inlineStartOf(l);
	if (start < 0) return { strikes, code };
	let ticks: ((i: number) => readonly [number, number]) | undefined;
	let tails: Tails | undefined;
	let links: LinkTables | undefined;
	let lits: LiteralTables | undefined;
	const runs: Delim[] = [];
	const brackets: Bracket[] = [];
	let first: 'strike' | 'emphasis' | undefined;
	const codeSpan = (i: number): number => {
		ticks ??= ticksOf(l);
		const [len, close] = ticks(i);
		if (close < 0) return i + len;
		code.push([i, close + len]);
		return close + len;
	};
	const html = (i: number): number => {
		tails ??= tailsOf(l);
		const end = inlineHtmlEnd(l, i, tails);
		return end > i ? end : i + 1;
	};
	const open = (i: number, image: boolean): number => {
		brackets.push({ image, active: true, runs: runs.length });
		return i + (image ? 2 : 1);
	};
	/** A link closed: no link text before it may hold another link. */
	const deactivate = (): void => {
		for (let k = brackets.length - 1; k >= 0; k -= 1) {
			const o = brackets[k];
			if (o === undefined || o.image) continue;
			if (!o.active) break;
			o.active = false;
		}
	};
	const close = (i: number): number => {
		const b = brackets.pop();
		let end = -1;
		if (b?.active === true) {
			links ??= linkTablesOf(l);
			end = linkEnd(l, i + 1, links);
		}
		if (b === undefined || end <= 0) return i + 1;
		strikes.push(...pairRuns(runs.splice(b.runs), model, 'strike'));
		if (!b.image) deactivate();
		return end;
	};
	const run = (i: number, c: string): number => {
		let j = i + 1;
		while (l[j] === c) j += 1;
		if (c !== '~' || j - i <= 2) {
			first ??= c === '~' ? 'strike' : 'emphasis';
			runs.push(delimOf(model, l, i, j, c, start));
		}
		return j;
	};
	const literal = (i: number): number => {
		if (brackets.length > 0 || !LITERAL_START.test(l.charAt(i))) return -1;
		lits ??= literalTablesOf(l);
		return literalEnd(model, l, i, start, lits);
	};
	const step = (i: number): number => {
		const lit = literal(i);
		if (lit > i) return lit;
		const c = l.charAt(i);
		if (c === '\\') return i + (ASCII_PUNCT.test(l.charAt(i + 1)) ? 2 : 1);
		if (c === '`') return codeSpan(i);
		if (c === '<') return html(i);
		if (c === '[' || (c === '!' && l[i + 1] === '[')) return open(i, c === '!');
		if (c === ']') return close(i);
		if (c === '*' || c === '_' || c === '~') return run(i, c);
		return i + 1;
	};
	for (let i = start; i < l.length; ) i = step(i);
	strikes.push(...pairRuns(runs, model, first ?? 'strike'));
	return { strikes, code };
}

/**
 * U+2045, a bracket (Ps): what a strike's opening run becomes in a variant, no bullet (limit 24 names a bracket), so
 * that a walk stops at it. Every reading keeps it (no reading drops it, and NFKC and case leave it alone), it has no
 * role in Markdown or HTML, and Bun's regular expressions read it alone; a line that holds one reads as the marker
 * does. U+E000, a private-use character, stood here until version 8.8, which reads a private-use character as a
 * bullet.
 */
const STRUCK = String.fromCodePoint(0x2045);

/** The line with each strike's opening run (`g`) replaced by as many U+2045 (`STRUCK`), every other character kept, its closing run among them: a walk that meets a closing run reads it as a tilde (Design F 8.7). */
function strikeVariant(l: string, g: GithubLine): string {
	const opens = g.strikes.map(([o, , n]) => [o, n] as const).sort((x, y) => x[0] - y[0]);
	let out = '';
	let last = 0;
	for (const [at, n] of opens) {
		out += `${l.slice(last, at)}${STRUCK.repeat(n)}`;
		last = at + n;
	}
	return out + l.slice(last);
}

/** The line as GitHub shows it unstruck: its code spans (`g`) blanked, and each struck span dropped with its runs. */
function githubUnstruck(l: string, g: GithubLine): string {
	let blanked = '';
	let last = 0;
	for (const [a, e] of g.code) {
		blanked += `${l.slice(last, a)}${' '.repeat(e - a)}`;
		last = e;
	}
	blanked += l.slice(last);
	const spans = g.strikes.map(([o, c, n]) => [o, c + n] as const).sort((x, y) => x[0] - y[0]);
	let out = '';
	last = 0;
	for (const [a, e] of spans) {
		if (a >= last) out += blanked.slice(last, a);
		last = Math.max(last, e);
	}
	return out + blanked.slice(last);
}

/** Why a ruling's text cannot approve (C3), and the 1-based line of the decision register that shows it. */
export interface TextProblem {
	readonly why: string;
	readonly line: number;
}

const FENCE = /^\s*(?:`{3,}|~{3,})/u;
const HTML_LINE = /^\s*</u;
const SETEXT_UNDERLINE = /^ {0,3}(?:=+|-+)[ \t]*$/u;
const STATUS = /\*\*Status:\*\*/gu;
/** A supersession word a ruling's Status can name, in any case (C3). */
const STATUS_WORD = /superseded|reversed|withdrawn|revoked|rescinded/giu;
/** A word's character beside a status word: an ASCII letter, digit or `_` (`\w` without the `i` flag), so that a Status reads the same under Bun and under Node (under the `i` flag, Bun's ranges in a class do not fold U+017F or U+212A, and Node's do: version 8.6, answers-18, 5). */
const ASCII_WORD = /\w/u;
const TEXT_WHY = {
	fence: 'its text holds a fence',
	html: 'its text holds a line that starts with <',
	setext: 'its text holds a setext underline: put a blank line before a line of - or =',
	strikes: 'a line of its text holds strikes that do not pair: write "about", never a lone ~'
} as const;

/** The first supersession word a Status's text names as a word of its own, in any case, an ASCII word's character on neither side (C3; version 8.6); undefined where there is none. */
function statusWordOf(text: string): string | undefined {
	for (const m of text.matchAll(STATUS_WORD)) {
		if (!ASCII_WORD.test(text.charAt(m.index - 1)) && !ASCII_WORD.test(text.charAt(m.index + m[0].length))) return m[0];
	}
	return undefined;
}

/** A Status label in any form (C3, version 8.7; Appendix O's label forms): the word `status` with no letter or digit before it, then any run of `*`, `_`, white space and closing `b`, `strong`, `em` or `i` tags, then `:`; read on a text lower-cased in ASCII, so that its case is any and Bun and Node read it alike. */
const STATUS_LABEL = /(?<![\p{L}\p{N}])status(?:[\s*_]|<\/(?:b|strong|em|i)\s*>)*:/gu;
/** How a red from one of C3's readings other than the old one ends (Design F 8.7, C3): the first red reading's words. */
const STATUS_READ = {
	github: 'as GitHub strikes its text',
	page: 'as the page shows its text',
	label: 'counting a Status label in any form'
} as const;

/** The page's readings of a struck reading `x` of a line, before THE NET folds them (C3, version 8.7; Appendix O's (E)): (2)'s (`pageShown`), (3)'s and (4)'s (`seenShown`), and (5) to (8)'s (`tokenShown`), which are (3)'s and (4)'s where `x` holds no `<`. */
function pageShownOf(x: string): string[] {
	const seen0 = seenShown(x, '');
	const seen1 = seenShown(x, ' ');
	const kept = [pageShown(x), seen0, seen1];
	if (!x.includes('<')) return [...kept, seen0, seen1, seen0, seen1];
	return [...kept, tokenShown(x, '', false), tokenShown(x, ' ', false), tokenShown(x, '', true), tokenShown(x, ' ', true)];
}

/** How many texts C3 reads a line in (`statusTextsOf`), and where each kind of them starts: the old struck reading first, then GitHub's two, then the page's 21. */
const STATUS_TEXTS = { github: 1, page: 3, all: 24 } as const;

/** A line's texts as C3 reads them (Design F 8.7, C3), at one index each on every line: the old struck reading (`unstruck`); GitHub's under each model (`githubUnstruck`; F-R3-2 (a)), the old one where the line holds no `~` and no backtick; then each one's page readings (`pageShownOf`), read once for each text. */
function statusTextsOf(l: string): string[] {
	const old = unstruck(l);
	const struck = /[~`]/u.test(l) ? [old, ...STRIKE_MODELS.map((model) => githubUnstruck(l, githubLine(l, model)))] : [old, old, old];
	const pages = new Map<string, string[]>();
	const pagesOf = (x: string): string[] => {
		let p = pages.get(x);
		if (p === undefined) {
			p = pageShownOf(x);
			pages.set(x, p);
		}
		return p;
	};
	return [...struck, ...struck.flatMap((x) => pagesOf(x))];
}

/** A Status C3 reads: its 1-based line of the decision register, and its line's text after its label. */
interface Status {
	readonly line: number;
	readonly text: string;
}

/** The Statuses of a ruling's text in C3's reading `k` (`statusTextsOf`): each match of `re` in each line's text, matched on the text lower-cased in ASCII where `lower` (`STATUS_LABEL`), with what follows it to the end of its line. */
function statusesIn(r: Ruling, texts: readonly (readonly string[])[], k: number, re: RegExp, lower: boolean): Status[] {
	return texts.flatMap((t, j) => {
		const text = t[k] ?? '';
		return [...(lower ? asciiLower(text) : text).matchAll(re)].map((m) => ({ line: r.line + j, text: text.slice(m.index + m[0].length) }));
	});
}

/** What C3 says of a ruling's Statuses in one reading (Design F 8.4): that it holds other than one, the heading's line named for none and the second's for more; or that its one Status names a supersession word (`statusWordOf`); undefined where it says neither. */
function statusRed(r: Ruling, statuses: readonly Status[]): TextProblem | undefined {
	if (statuses.length !== 1) return { why: `it holds ${statuses.length} live Statuses, not one`, line: statuses[1]?.line ?? r.line };
	const [status] = statuses;
	const word = status === undefined ? undefined : statusWordOf(status.text);
	return status === undefined || word === undefined ? undefined : { why: `its Status names ${word.toUpperCase()}`, line: status.line };
}

/**
 * C3's red for a ruling's Statuses (Design F 8.4 and 8.7, C3), or none: the old reading's (`**Status:**` counted, code
 * spans blanked and struck spans dropped), as version 8.6 says it; else the first red of GitHub's struck readings, then
 * of the page's readings, counting `**Status:**`, then of every reading, the old one first, counting a Status label in
 * any form (`STATUS_LABEL`), the red saying which (`STATUS_READ`).
 */
function statusProblem(r: Ruling): TextProblem | undefined {
	const texts = r.lines.map((l) => statusTextsOf(l));
	const red = (k: number, label: boolean): TextProblem | undefined => statusRed(r, statusesIn(r, texts, k, label ? STATUS_LABEL : STATUS, label));
	const old = red(0, false);
	if (old !== undefined) return old;
	const readings: readonly [number, number, boolean, string][] = [
		[STATUS_TEXTS.github, STATUS_TEXTS.page, false, STATUS_READ.github],
		[STATUS_TEXTS.page, STATUS_TEXTS.all, false, STATUS_READ.page],
		[0, STATUS_TEXTS.all, true, STATUS_READ.label]
	];
	for (const [from, to, label, said] of readings) {
		for (let k = from; k < to; k += 1) {
			const p = red(k, label);
			if (p !== undefined) return { why: `${p.why}, ${said}`, line: p.line };
		}
	}
	return undefined;
}

/**
 * Why a ruling's text cannot approve (Design F 8.4 and 8.7, C3), each kind once, at its first line, in the order the
 * text shows them, then its Status: its text holds a fence, a line whose first character other than white space is
 * `<`, a setext underline (a line of `=` or `-` alone right after a line that is not blank, read failing closed), or a
 * line whose strikes do not pair; or it holds other than one live Status, or its one live Status names SUPERSEDED,
 * REVERSED, WITHDRAWN, REVOKED or RESCINDED, a whole word in any case (the first it names), in any of C3's readings
 * (`statusProblem`). A struck heading is the approval check's own question, before this one. C3's readings throw
 * `ShownMisread` on a line whose references a reading shows as what the refusal refuses (version 8.8): the check gives
 * this only lines the refusal has read (`misreadLines`), and a caller that gives it others may meet that error.
 */
export function rulingTextProblems(r: Ruling): TextProblem[] {
	const out: TextProblem[] = [];
	const add = (why: string, line: number): void => {
		if (!out.some((p) => p.why === why)) out.push({ why, line });
	};
	r.lines.forEach((l, k) => {
		const line = r.line + k;
		if (FENCE.test(l)) add(TEXT_WHY.fence, line);
		if (HTML_LINE.test(l)) add(TEXT_WHY.html, line);
		if (k > 0 && SETEXT_UNDERLINE.test(l) && (r.lines[k - 1] ?? '').trim() !== '') add(TEXT_WHY.setext, line);
		if (strikesUnpaired(l)) add(TEXT_WHY.strikes, line);
	});
	const status = statusProblem(r);
	return status === undefined ? out : [...out, status];
}

// ── The approval (V-8's second limb; J6; Design F 8.4, C2 to C5 and THE LATEST DECIDES) ─────────────────────────

const DELEGATED = /^DELEGATED \(`(REG-D-\d+)`\)/;
const SPONSOR_RULING = 'SPONSOR RULING';

function headingOf(r: Ruling): string {
	return r.title.length > 60 ? `${r.title.slice(0, 60)}...` : r.title;
}

/** `items` joined as a sentence lists them: `a and b`, `a, b and c`. */
function andList(items: readonly string[]): string {
	return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1) ?? ''}`;
}

/** Two, or the count. */
function howMany(n: number): string {
	return n === 2 ? 'two' : String(n);
}

/** Where the decision register holds an id under two headings or more, as a red names them. */
function headingsText(r: Ruling): string {
	const places = r.headings.map((n, i) => (i === 0 ? `${RULINGS_FILE}:${n}` : `:${n}`));
	return `${howMany(r.headings.length)} headings (${andList(places)})`;
}

/** A ruling's number, by which every line for an id is read (THE LATEST DECIDES): its ids are canonical, so the number is the id. */
function numberOf(r: Ruling): number {
	return Number(r.id.slice('REG-D-'.length));
}

/** A delegation the approval rests on: a sponsor ruling the decision register holds under one heading, not struck. */
function delegationProblem(id: string, ruling: string, delegation: string, rulings: ReadonlyMap<string, Ruling>): string | undefined {
	const d = rulings.get(delegation);
	const what = `${id}: ${ruling} rests on the delegation ${delegation}`;
	if (d === undefined) return `${what}, which the decision register does not hold (${RULINGS_FILE})`;
	if (d.headings.length > 1) return `${what}, which is held under ${headingsText(d)}: the approval check cannot tell which is the ruling`;
	if (d.struck) return `${what}, which the decision register has struck`;
	if (!d.title.startsWith(SPONSOR_RULING)) return `${what}, which is not a sponsor ruling (its heading reads "${headingOf(d)}")`;
	return undefined;
}

function kindProblem(entry: Entry | BaselineItem, r: Ruling, rulings: ReadonlyMap<string, Ruling>): string | undefined {
	const { id, approval } = entry;
	if (approval.kind === 'sponsor') {
		return r.title.startsWith(SPONSOR_RULING)
			? undefined
			: `${id}: its approval is "sponsor", but ${approval.ruling} is not a sponsor ruling (its heading reads "${headingOf(r)}")`;
	}
	const d = DELEGATED.exec(r.title);
	if (d === null) return `${id}: its approval is "delegated", but ${approval.ruling}'s heading does not read DELEGATED (\`REG-D-nnn\`)`;
	return delegationProblem(id, approval.ruling, d[1] ?? '', rulings);
}

/** C3 for the ruling an entry cites, and for the sponsor ruling a DELEGATED one rests on when that ruling stands (its kind's red says why when it does not). */
function cannotApprove(entry: Entry | BaselineItem, r: Ruling, rulings: ReadonlyMap<string, Ruling>): string[] {
	const { id } = entry;
	const cited = rulingTextProblems(r).map((p) => `${id}: ${r.id} cannot approve it: ${p.why} (${RULINGS_FILE}:${p.line})`);
	const delegation = entry.approval.kind === 'delegated' ? DELEGATED.exec(r.title)?.[1] : undefined;
	const d = delegation === undefined ? undefined : rulings.get(delegation);
	if (delegation === undefined || d === undefined || delegationProblem(id, r.id, delegation, rulings) !== undefined) return cited;
	return [...cited, ...rulingTextProblems(d).map((p) => `${id}: ${r.id} rests on the delegation ${d.id}, which cannot approve it: ${p.why} (${RULINGS_FILE}:${p.line})`)];
}

/** A line of a ruling for an id (C2): its approval line, a withdrawal, a struck line, or a mistyped one. */
interface IdLine {
	readonly kind: 'approval' | 'withdrawal' | 'struck' | 'mistyped';
	readonly ruling: Ruling;
	/** The 1-based line of the decision register. */
	readonly line: number;
	/** The line as written. */
	readonly text: string;
	/** An approval line's text after `- Approves: `: the statement it states. */
	readonly stated: string;
}

const APPROVES = '- Approves: ';
/** An approval line for any id: its id, and its statement but for its id (C4's renumbering reads it). */
const ANY_APPROVAL = /^- Approves: (\S+) (.*)$/su;
/** An entry's id, an exception's or a baseline's: what an approval line's first word is when R3's words name it. */
const ANY_ID = /^(?:EXC|BASE)-\d{3}$/u;
/** A backslash escape (a backslash and an ASCII punctuation character) or a numeric character reference, decimal or hex, read left to right as CommonMark reads them (the lead's ruling R1). */
const SHOWN = /\\([!-/:-@[-`{-~])|&#(?:(\d{1,7})|[xX]([0-9a-fA-F]{1,6}));/gu;
/** One bullet of THE NET's run, at the start of what is left of a line as a reading gives it, but for the signs the page can read as markup: a dash (`-`, another of Unicode's Pd category, or U+2212), `+`, 1 to 9 digits and `.` or `)`, a task box (`[ ]` or `[x]`), a number (N) with the digits after it that a `)` would close as 1 to 9 digits, or a symbol (S), other punctuation (Po), connector punctuation (Pc), a private-use character (Co) or an unassigned one (Cn), but `#`, `>`, `|`, `~` and `<`; with white space after it or none (the lead's rulings Q1 and R2 and its suggestion of the dash with R1; its answers of 2026-12-12, (a) and (c1); version 8.6: answers-18, 2; version 8.8, what stands before the label: the page shows the act after a number, a date, connector punctuation, a private-use or an unassigned character as after a symbol, and limit 24 names none of them). A number takes the digits a `)` would close, so that the walk never stands inside a run of numbers where an ordered list marker would be read: a marker is read only where a run starts (`12345678901)` is eleven digits and then `)`, which limit 24 names); `.` needs no such care, being other punctuation. Each step reads at most eleven characters, so the walks stay linear in the line (lead-note-35, 2). */
const BULLET_HEAD = String.raw`(?:[+\p{Pd}\u2212]|\d{1,9}[.)]|\[[\sx]\]|\p{N}(?:\d{1,9}(?=\)))?|(?![#>|~<])[\p{S}\p{Po}\p{Pc}\p{Co}\p{Cn}])`;
/** One bullet of THE NET's run (`BULLET_HEAD`) and the white space after it, at the start of what is left of a reading. */
const NET_BULLET = new RegExp(String.raw`^${BULLET_HEAD}\s*`, 'u');
/** One bullet of THE NET's run (`BULLET_HEAD`), the white space after it apart, where a join's walk stands (version 8.7, THE JOINS): one definition with `NET_BULLET`. */
const BULLET_HEAD_AT = new RegExp(BULLET_HEAD, 'uy');
/** A run of `#`, a run of `~` or a `<`, with white space after it or none: a bullet where the page shows the sign itself (`signShows`); `>` and `|` are never one (version 8.6: answers-18, 2 (ii); `|`, limit 24). */
const NET_SIGN = /^(?:#+|~+|<)\s*/u;
/** A run of tildes. */
const TILDES = /^~+/u;
/** THE NET's label, after a line's run of bullets or none: a label; white space or none; `:`; and the rest of the line. */
const NET_LABEL = /^(?:approves|withdraws)\s*:(.*)$/su;
/** An id THE NET reads after the label, its case folded: `exc-` or `base-` and three digits, no letter, digit, `_` or `-` on either side (R3). */
const NET_ID = /(?<![a-z0-9_-])(?:exc|base)-\d{3}(?![a-z0-9_-])/gu;
/** An HTML comment at a `<` (CommonMark 0.31.2, 6.6): `<!-->`, `<!--->`, or `<!--` to the first `-->`. */
const HTML_COMMENT = /^<!--(?:-?>|[\s\S]*?-->)/u;
/** An HTML comment as HTML5 reads one, as the page does where the comment is raw HTML: as `HTML_COMMENT`, or to the first `--!>` where that comes first (version 8.6). */
const HTML5_COMMENT = /^<!--(?:-?>|[\s\S]*?--!?>)/u;
/** A bogus comment at a `<`, as HTML5 reads one in an HTML block: `</` not before a letter, `<!` not before `--`, or `<?`, to its first `>`; a processing instruction, a declaration and a CDATA section among them (version 8.6). */
const BOGUS_COMMENT = /^<(?:\/(?![A-Za-z])|!(?!--)|\?)[^>]*>/u;
/** An rp element's closing tag, in a line lower-cased in ASCII: the page shows nothing of an rp element (version 8.6). */
const RP_CLOSE = /<\/rp[ \t]*>/u;
/** Every closing rp tag of a line lower-cased in ASCII (`endsOf`): `RP_CLOSE`'s, one definition (version 8.7: answers-20). */
const RP_CLOSE_ALL = new RegExp(RP_CLOSE.source, 'gu');
/** A closing tag at a `<`: `</`, a tag name, white space or none, and `>`. */
const CLOSING_TAG = /^<\/[A-Za-z][A-Za-z0-9-]*[ \t]*>/u;
/** An open tag's `<` and its tag name. */
const OPEN_TAG = /^<[A-Za-z][A-Za-z0-9-]*/u;
/** An attribute's name, after an open tag's name or another attribute, white space before it. */
const ATTRIBUTE_NAME = /^[ \t]+[A-Za-z_:][\w.:-]*/u;
/** An attribute's value, after its name: `=`, white space or none on either side, and the value, unquoted, in single quotes or in double quotes; a quoted value's closing quote is captured as optional, so that a value with none is never backtracked over (`valueLength` refuses it). */
const ATTRIBUTE_VALUE = /^[ \t]*=[ \t]*(?:[^ \t"'=<>`]+|'[^']*('?)|"[^"]*("?))/u;
/** An open tag's end: white space or none, `/` or none, and `>`. */
const OPEN_TAG_END = /^[ \t]*\/?>/u;
/** A character the page shows as nothing, which THE NET's page reading drops: a format character (Cf), a default-ignorable code point, a noncharacter, or a control character but tab (version 8.6: answers-18, 1); 32 format characters show a mark (U+0600 and U+06DD among them), and dropping one can only add a red. */
const INVISIBLE = /[\p{Cf}\p{Default_Ignorable_Code_Point}\p{Noncharacter_Code_Point}]|[^\P{Cc}\t]/gu;
/** A character the page may show as a blank rather than as nothing, which the page reading takes both ways, dropped and as a space (version 8.6: answers-18, 1): U+2800, the Hangul fillers U+115F, U+1160, U+3164 and U+FFA0, form feed and line tabulation. */
const BLANK = /[\u2800\u115F\u1160\u3164\uFFA0\f\v]/gu;
/** An empty link or image, which the page shows as nothing: `[]` or `![]`, then a destination in parentheses (one level of nested parentheses in it) or a label in brackets (version 8.6: answers-18, 1). */
const EMPTY_LINK = /!?\[\](?:\((?:[^()]|\([^()]*\))*\)|\[[^\]]*\])/gu;
/** A dash, which the page reading takes as `-`: Unicode's Pd, or U+2212 (version 8.6: answers-18, 3 (i)). */
const DASH = /[\p{Pd}\u2212]/gu;
/** CommonMark's list markers before a line's first block: up to three spaces, `-`, `+`, `*`, or 1 to 9 digits and `.` or `)`, then one to four spaces or a tab and no more, any number of times (version 8.6). */
const LIST_MARKERS = String.raw`(?: {0,3}(?:[-+*]|\d{1,9}[.)])(?: {1,4}|\t)(?![ \t]))*`;
/** A line whose first block, after its list markers, opens a fence of tildes: a run of three tildes or more is markup. */
const LEAF_FENCE = new RegExp(`^${LIST_MARKERS} {0,3}~{3,}`, 'u');
/** A line whose first block, after its list markers, opens an HTML comment or a processing instruction (CommonMark's HTML blocks of kinds 2 and 3). */
const LEAF_HTML = new RegExp(String.raw`^${LIST_MARKERS} {0,3}<(?:!--|\?)`, 'u');
/** A dated marker's bullet (C4): `-`, `*`, `+`, or 1 to 9 digits and `.` or `)`, and white space after it. */
const MARKER_BULLET = /^[ \t]*(?:[-*+]|\d{1,9}[.)])[ \t]+/u;
/** What follows a dated marker's bullet (C4): its first bold text a date, bold by `**` or `__`, bold italic among them, after a symbol of up to three characters, with white space after it or none, or after no symbol (version 8.5). */
const MARKER_DATE = /^(?:[^\s*_]{1,3}[ \t]*)?(?:\*\*\*?|___?)\d{4}-\d{2}-\d{2}/u;

/** Whether a ruling's line is a dated marker (C4): a bullet, then a date as its first bold text (`MARKER_BULLET`, `MARKER_DATE`). */
function isMarker(l: string): boolean {
	const bullet = MARKER_BULLET.exec(l)?.[0];
	return bullet !== undefined && MARKER_DATE.test(l.slice(bullet.length));
}

/** The code point a numeric character reference shows, from its decimal digits `dec`, or else its hex digits `hex` (`SHOWN`'s captures; C2, the lead's ruling R1): U+FFFD for U+0000, a surrogate or past U+10FFFF, as CommonMark has it. One definition: `shownText` shows it, and the refusal's red finds a line's references to a code point by it (`referenceColumns`). */
function referenceShown(dec: string | undefined, hex: string | undefined): number {
	const n = dec === undefined ? Number.parseInt(hex ?? '', 16) : Number.parseInt(dec, 10);
	return n === 0 || (n >= 0xd800 && n <= 0xdfff) || n > 0x10ffff ? 0xfffd : n;
}

/**
 * What `shownText` throws where its output holds what the refusal refuses (Design F 8.8, THE DECISION REGISTER'S
 * LINES, its references): the code units Bun's regular expressions read with a following character as one (`units`)
 * and the code points whose folds Bun's Unicode data and Node's give differently (`points`), each once, in the order
 * the output first holds it. The refusal catches it (`shownMisreadOf`); no reading reads such an output.
 */
class ShownMisread extends Error {
	readonly units: readonly number[];
	readonly points: readonly number[];
	constructor(units: readonly number[], points: readonly number[]) {
		super(`a reading's resolution of references shows ${[...units, ...points].map((c) => uPlus(String.fromCodePoint(c))).join(', ')}`);
		this.name = 'ShownMisread';
		this.units = units;
		this.points = points;
	}
}

/**
 * A line as the page shows its backslash escapes and numeric character references (C2; the lead's ruling R1), each
 * reference its code point (`referenceShown`). Named references are limit 23's. Its output is read by both of the
 * refusal's kinds before it is returned (Design F 8.8, its references): where it holds a code unit Bun's regular
 * expressions read with a following character as one, or a code point whose folds Bun's Unicode data and Node's give
 * differently, it throws `ShownMisread`, naming them, so that no reading reads it.
 */
function shownText(l: string): string {
	const shown = l.replaceAll(SHOWN, (_: string, escaped: string | undefined, dec: string | undefined, hex: string | undefined) => {
		if (escaped !== undefined) return escaped;
		return String.fromCodePoint(referenceShown(dec, hex));
	});
	const units = core.bunMisreadUnits(shown);
	const points = core.bunFoldedPoints(shown);
	if (units.length > 0 || points.length > 0) throw new ShownMisread([...new Set(units.map((u) => u.unit))], [...new Set(points.map((p) => p.point))]);
	return shown;
}

/** How many characters of `l`, from `l[i]` on, `re` (anchored by `^`) matches; 0 where it does not. */
function lengthAt(re: RegExp, l: string, i: number): number {
	return re.exec(l.slice(i))?.[0].length ?? 0;
}

/** How many characters of `l`, from `l[at]` on, an attribute's value takes (`ATTRIBUTE_VALUE`); 0 where none is, a quoted value with no closing quote among them. */
function valueLength(l: string, at: number): number {
	const m = ATTRIBUTE_VALUE.exec(l.slice(at));
	return m === null || m[1] === '' || m[2] === '' ? 0 : m[0].length;
}

/** Which HTML a reading drops, and where a line's forms of it can end, read once for the line so that each `<` is read in time linear in it: CommonMark's comments and tags, with the line's last `-->` (version 8.5's reading); or HTML5's forms too (`html5`, version 8.6), with the line's last `-->` or `--!>`, its last `>` and its last closing rp tag, and the line lower-cased in ASCII alone, so that its length is the line's. */
interface Ends {
	readonly html5: boolean;
	readonly comment: number;
	readonly gt: number;
	readonly rp: number;
	readonly lower: string;
}

function endsOf(l: string, html5: boolean): Ends {
	if (!html5) return { html5, comment: l.lastIndexOf('-->'), gt: -1, rp: -1, lower: '' };
	const lower = asciiLower(l);
	return {
		html5,
		comment: Math.max(l.lastIndexOf('-->'), l.lastIndexOf('--!>')),
		gt: l.lastIndexOf('>'),
		rp: [...lower.matchAll(RP_CLOSE_ALL)].at(-1)?.index ?? -1,
		lower
	};
}

/** Where the raw inline HTML at `l[i]`, a `<`, ends (CommonMark 0.31.2, 6.6; and HTML5's own forms where `e` says so, version 8.6): a comment, a closing tag, a bogus comment, or an open tag and its attributes, an rp element's with its content and its closing tag; `i` where none starts there. A comment, or a bogus comment, is tried only where `<!-->` or `<!--->` stands, or where its end (`e`) stands after the opener, so that an opener with none after it costs nothing. */
function htmlEnd(l: string, i: number, e: Ends): number {
	const commentForm = e.html5 ? HTML5_COMMENT : HTML_COMMENT;
	const comment = l.startsWith('<!-->', i) || l.startsWith('<!--->', i) || e.comment >= i + 4 ? lengthAt(commentForm, l, i) : 0;
	const whole = Math.max(comment, lengthAt(CLOSING_TAG, l, i), e.gt > i ? lengthAt(BOGUS_COMMENT, l, i) : 0);
	if (whole > 0) return i + whole;
	let at = i + lengthAt(OPEN_TAG, l, i);
	if (at === i) return i;
	const rp = e.html5 && at - i === 3 && e.lower.startsWith('<rp', i);
	let name = lengthAt(ATTRIBUTE_NAME, l, at);
	while (name > 0) {
		at += name;
		at += valueLength(l, at);
		name = lengthAt(ATTRIBUTE_NAME, l, at);
	}
	const end = lengthAt(OPEN_TAG_END, l, at);
	if (end === 0) return i;
	return rp ? rpEnd(at + end, e) : at + end;
}

/** Where an rp element whose open tag ends at `from` ends: after the first closing rp tag from `from` on, its content dropped with it; `from` where the line holds none after it (limit 24). */
function rpEnd(from: number, e: Ends): number {
	if (e.rp < from) return from;
	const m = RP_CLOSE.exec(e.lower.slice(from));
	return m === null ? from : from + m.index + m[0].length;
}

/** `l` with its raw inline HTML dropped, read left to right: each comment, closing tag and open tag whose `<` has no backslash before it (the lead's answers of 2026-12-12, (b)); with `html5`, HTML5's forms of them too, each bogus comment, and an rp element's content (version 8.6); `mark` left where each piece is dropped (version 8.7, THE JOINS). */
function htmlDropped(l: string, html5: boolean, mark = ''): string {
	const e = endsOf(l, html5);
	let out = '';
	let from = 0;
	let i = l.indexOf('<');
	while (i >= 0) {
		const end = l[i - 1] === '\\' ? i : htmlEnd(l, i, e);
		if (end > i) {
			out += `${l.slice(from, i)}${mark}`;
			from = end;
		}
		i = l.indexOf('<', Math.max(end, i + 1));
	}
	return out + l.slice(from);
}

// ── HTML5's tokenizer (Design F 8.7, C2's READINGS (5) TO (8); F-R3-3 (a), Appendix O's (B2)): one definition, which THE NET and C3 read ──

/** A tag as HTML5's tokenizer reads it: where it ends (-1 where the line holds no end, so that it hides the rest of the line), its name and its attributes' names, lower-cased in ASCII, and whether it closes. */
interface TagRead {
	readonly end: number;
	readonly name: string;
	readonly closing: boolean;
	readonly attributes: readonly string[];
}

/** White space in a tag, as HTML5's tokenizer reads it: tab, line feed, form feed and space. */
function tagSpace(c: string): boolean {
	return c === '\t' || c === '\n' || c === '\f' || c === ' ';
}

/** Where the run of a tag's white space (`tagSpace`) that starts at `l[from]` ends. */
function tagSpacesEnd(l: string, from: number): number {
	let j = from;
	while (tagSpace(l.charAt(j))) j += 1;
	return j;
}

/** Whether `c` ends a tag's name or an attribute's name: white space, `/` or `>` (the line's end apart). */
function endsTagName(c: string): boolean {
	return tagSpace(c) || c === '/' || c === '>';
}

/** Where an attribute's name that starts at `l[from]` ends (13.2.5.33 and 13.2.5.34: a `=` it starts with is its own, and it runs to white space, `/`, `>`, `=` or the line's end); its name, lower-cased in ASCII, added to `attributes`. */
function attributeNameEnd(l: string, from: number, attributes: string[]): number {
	let j = l[from] === '=' ? from + 1 : from;
	while (j < l.length && !endsTagName(l.charAt(j)) && l[j] !== '=') j += 1;
	attributes.push(asciiLower(l.slice(from, j)));
	return j;
}

/** Where an attribute's value after its `=`, at `l[from]`, ends (13.2.5.36 to 13.2.5.39): white space first; a value in `"` or `'` to its closing quote, or the line's end where none is; an unquoted value to white space, `>` or the line's end; none before `>`. */
function attributeValueEnd(l: string, from: number): number {
	const j = tagSpacesEnd(l, from);
	const q = l.charAt(j);
	if (q === '"' || q === "'") {
		const close = l.indexOf(q, j + 1);
		return close < 0 ? l.length : close + 1;
	}
	let k = j;
	while (k < l.length && l[k] !== '>' && !tagSpace(l.charAt(k))) k += 1;
	return k;
}

/** Where a tag whose name ends at `l[from]` ends, as HTML5's tokenizer reads its attributes (13.2.5.32 to 13.2.5.40): after the first `>` that stands outside a quoted value; -1 where the line holds none. Each attribute's name is added to `attributes`. */
function tagEnd(l: string, from: number, attributes: string[]): number {
	let j = from;
	for (;;) {
		j = tagSpacesEnd(l, j);
		const c = l.charAt(j);
		if (c === '') return -1;
		if (c === '>') return j + 1;
		if (c === '/') {
			j += 1;
			if (l[j] === '>') return j + 1;
		} else {
			j = tagSpacesEnd(l, attributeNameEnd(l, j, attributes));
			if (l[j] === '=') j = attributeValueEnd(l, j + 1);
		}
	}
}

/** An ASCII letter, which a tag's name starts with. */
const TAG_LETTER = /^[A-Za-z]$/u;

/** The tag at `l[i]`, a `<` before an ASCII letter or `</` before one, as HTML5's tokenizer reads it (13.2.5.6 to 13.2.5.40); undefined where none starts there. */
function tagAt(l: string, i: number): TagRead | undefined {
	const closing = l[i + 1] === '/';
	const start = i + (closing ? 2 : 1);
	if (!TAG_LETTER.test(l.charAt(start))) return undefined;
	let j = start;
	while (j < l.length && !endsTagName(l.charAt(j))) j += 1;
	const attributes: string[] = [];
	return { end: tagEnd(l, j, attributes), name: asciiLower(l.slice(start, j)), closing, attributes };
}

/** The elements whose content the page hides (Chromium 149, measured): the HTML standard's that show nothing and have content, noscript, iframe, audio, video and canvas. A dialog without `open`, an element with a `hidden` attribute, and a details element without `open` (all but its first summary) are read apart. */
const HIDDEN_ELEMENTS: ReadonlySet<string> = new Set(['datalist', 'head', 'noembed', 'noframes', 'rp', 'script', 'style', 'template', 'title', 'noscript', 'iframe', 'audio', 'video', 'canvas']);
/** The void elements: each is its tag alone, so it hides nothing after it. */
const VOID_ELEMENTS: ReadonlySet<string> = new Set(['area', 'base', 'basefont', 'bgsound', 'br', 'col', 'embed', 'frame', 'hr', 'image', 'img', 'input', 'keygen', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

/** Whether the start tag `t` opens an element whose content the reading drops: an rp element in readings (5) and (6) (`all` false), as readings (3) and (4) drop one; and in (7) and (8) every element the page hides. */
function hidesContent(t: TagRead, all: boolean): boolean {
	if (t.closing || VOID_ELEMENTS.has(t.name)) return false;
	if (!all) return t.name === 'rp';
	return HIDDEN_ELEMENTS.has(t.name) || t.attributes.includes('hidden') || (t.name === 'dialog' && !t.attributes.includes('open'));
}

/** The first closing tag, or start tag, of a name at or after a place on a line, as [its start, its end] (its end the line's end where the tag has none); undefined where none is. */
type TagFind = (name: string, closing: boolean, from: number) => readonly [number, number] | undefined;

/** Where a line's tags of one name start, searched once for each name (`TagFind`): a search from a place before the last one found finds it again in constant time, so the searches take time linear in the line. */
function tagFinder(l: string, lower: string): TagFind {
	const last = new Map<string, { readonly from: number; readonly found: readonly [number, number] | undefined }>();
	return (name, closing, from) => {
		const key = `${closing ? '/' : ''}${name}`;
		const was = last.get(key);
		if (was !== undefined && from >= was.from && (was.found === undefined || from <= was.found[0])) return was.found;
		const opener = `<${key}`;
		let found: readonly [number, number] | undefined;
		for (let c = lower.indexOf(opener, from); c >= 0 && found === undefined; c = lower.indexOf(opener, c + 1)) {
			const after = lower.charAt(c + opener.length);
			if (after !== '' && !endsTagName(after)) continue;
			const t = tagAt(l, c);
			found = [c, t === undefined || t.end < 0 ? l.length : t.end];
		}
		last.set(key, { from, found });
		return found;
	};
}

/** Where a comment or a bogus comment at `l[i]` ends, as readings (3) and (4) read them (`htmlEnd` in HTML5's forms); `i` where none starts there. */
function commentEnd(l: string, i: number, e: Ends): number {
	const comment = l.startsWith('<!-->', i) || l.startsWith('<!--->', i) || e.comment >= i + 4 ? lengthAt(HTML5_COMMENT, l, i) : 0;
	const bogus = e.gt > i ? lengthAt(BOGUS_COMMENT, l, i) : 0;
	return i + Math.max(comment, bogus);
}

/** What the tokenizer's reading drops at a `<`: to `end`; and, for a details element without `open`, the place its first summary's closing tag ends and the place the element ends, between which it drops the rest (`tail`). */
interface Dropped {
	readonly end: number;
	readonly tail?: { readonly at: number; readonly to: number };
}

/** What a details element without `open`, whose start tag is `t`, drops in readings (7) and (8): all of it but its first summary, to the end of its first closing tag, or the line's end. */
function closedDetails(t: TagRead, find: TagFind, n: number): Dropped {
	const shut = find('details', true, t.end) ?? [n, n];
	const summary = find('summary', false, t.end);
	if (summary === undefined || summary[0] >= shut[0]) return { end: shut[1] };
	const summaryClose = find('summary', true, summary[1]);
	return summaryClose !== undefined && summaryClose[1] <= shut[0] ? { end: summary[0], tail: { at: summaryClose[1], to: shut[1] } } : { end: summary[0] };
}

/** What the tokenizer's reading drops at `l[i]`, a `<`: a tag (to the line's end where it has no `>`), and the content of an element `hidesContent` names; or a comment or a bogus comment (`commentEnd`). */
function droppedAt(l: string, i: number, all: boolean, e: Ends, find: TagFind): Dropped {
	const t = tagAt(l, i);
	if (t === undefined) return { end: commentEnd(l, i, e) };
	if (t.end < 0) return { end: l.length };
	if (all && !t.closing && t.name === 'details' && !t.attributes.includes('open')) return closedDetails(t, find, l.length);
	if (hidesContent(t, all)) return { end: find(t.name, true, t.end)?.[1] ?? l.length };
	return { end: t.end };
}

/**
 * `l` with its HTML dropped as HTML5's tokenizer reads a tag (Design F 8.7, readings (5) to (8)): each tag (`<` or `</`
 * before an ASCII letter, to the first `>` outside a quoted attribute value, or to the line's end where none is), no
 * backslash escaping it; each comment and bogus comment as readings (3) and (4) read them; and the content of each
 * element `hidesContent` names, to the end of the first closing tag of its name after it, or the line's end (`all`: a
 * details element without `open` keeps its first summary). `mark` is left where each piece is dropped.
 */
function tokenizerDropped(l: string, all: boolean, mark: string): string {
	const e = endsOf(l, true);
	const find = tagFinder(l, e.lower);
	let out = '';
	let from = 0;
	let tail: Dropped['tail'];
	let i = l.indexOf('<');
	while (i >= 0 || tail !== undefined) {
		if (tail !== undefined && (i < 0 || i >= tail.at)) {
			if (from <= tail.at) out += `${l.slice(from, tail.at)}${mark}`;
			from = Math.max(from, tail.to);
			tail = undefined;
			i = l.indexOf('<', from);
			continue;
		}
		const d = droppedAt(l, i, all, e, find);
		tail = d.tail ?? tail;
		if (d.end > i) {
			out += `${l.slice(from, i)}${mark}`;
			from = d.end;
		}
		i = l.indexOf('<', Math.max(d.end, i + 1));
	}
	return out + l.slice(from);
}

/** Every `*`, `_` and backtick dropped from `t`, its leading white space dropped, and its case folded. */
function netFolded(t: string): string {
	return t.replaceAll(/[*_`]/gu, '').trimStart().toLowerCase();
}

/** A line as THE NET reads it as written (C2): as the page shows its escapes and references, then `netFolded`. */
function netText(l: string): string {
	return netFolded(shownText(l));
}

/** A line as version 8.5 read the page, before THE NET folds it (C2's reading (2); C3's page readings, version 8.7): its raw inline HTML dropped (CommonMark's forms), `mark` left where each piece is, then as the page shows its escapes and references, every format character (Unicode's Cf) dropped. */
function pageShown(l: string, mark = ''): string {
	return shownText(htmlDropped(l, false, mark)).replaceAll(/\p{Cf}/gu, '');
}

/** A line as THE NET reads it with its markup dropped, as version 8.5 read the page (C2; the lead's answers of 2026-12-12, (b) and its first suggestion): `pageShown`, then `netFolded`. Version 8.6 keeps it as it was, so that its own readings only add ids. */
function pageText(l: string, mark = ''): string {
	return netFolded(pageShown(l, mark));
}

/** `t` as the page shows the characters it shows as nothing or as a blank: each of `BLANK` as `blank`, dropped or a space, then every other of `INVISIBLE` dropped (version 8.6: answers-18, 1). */
function seen(t: string, blank: string): string {
	return t.replaceAll(BLANK, blank).replaceAll(INVISIBLE, '');
}

/** What the page shows of a line whose HTML a reading has dropped (`dropped`, from the line as `seen` reads it): its escapes and references shown, `seen` again (a reference can spell such a character), each empty link or image dropped, Unicode NFKC, and every dash read as `-` (version 8.6: answers-18, 1 and 3); one definition, which readings (3) to (8) read. */
function shownAfterDrop(dropped: string, blank: string): string {
	return seen(shownText(dropped), blank).replaceAll(EMPTY_LINK, '').normalize('NFKC').replaceAll(DASH, '-');
}

/** A line as the page shows it, before THE NET folds it (C2's readings (3) and (4); C3's page readings, version 8.7): `seen`, its raw inline HTML dropped (HTML5's forms among it), `mark` left where each piece is, then `shownAfterDrop`. */
function seenShown(l: string, blank: string, mark = ''): string {
	return shownAfterDrop(htmlDropped(seen(l, blank), true, mark), blank);
}

/** A line as THE NET reads it as the page shows it (C2; version 8.6: answers-18, 1 and 3): `seenShown`, then `netFolded`. */
function seenText(l: string, blank: string, mark = ''): string {
	return netFolded(seenShown(l, blank, mark));
}

/** A line as the page shows it with its tags read as HTML5's tokenizer reads them, before THE NET folds it (C2's readings (5) to (8); C3's page readings; version 8.7): as `seenShown`, but its HTML dropped by `tokenizerDropped` (`all`: each element the page hides dropped with its content too). */
function tokenShown(l: string, blank: string, all: boolean, mark = ''): string {
	return shownAfterDrop(tokenizerDropped(seen(l, blank), all, mark), blank);
}

/** A line as THE NET reads it in readings (5) to (8) (C2, version 8.7; F-R3-3 (a) and Appendix O's (B2)): `tokenShown`, then `netFolded`. */
function tokenText(l: string, blank: string, all: boolean, mark = ''): string {
	return netFolded(tokenShown(l, blank, all, mark));
}

/** Which of the signs a line as written makes markup, read from the line alone (version 8.6: answers-18, 2 (ii); limit 24 names what needs the lines around it); since version 8.8, never `#`: a heading is read as the plain paragraph is. */
interface Markup {
	/** Its first block opens a fence of tildes (`LEAF_FENCE`): a run of three tildes or more is markup. */
	readonly fence: boolean;
	/** Its first block opens a comment that no `-->` or `--!>` ends on the line, or a processing instruction that no `>` follows (`LEAF_HTML`): the page hides the rest of the line, and every `<` is markup. */
	readonly hidden: boolean;
	/** Whether it holds a strike that pairs (`strikePairs`), read only when a run of bullets meets one or two tildes. */
	readonly struck: () => boolean;
}

function markupOf(l: string): Markup {
	const html = LEAF_HTML.exec(l)?.[0];
	const rest = l.slice(html?.length ?? 0);
	let struck: boolean | undefined;
	return {
		fence: LEAF_FENCE.test(l),
		hidden: html !== undefined && (html.endsWith('?') ? !rest.includes('>') : !/(?:^-?>)|--!?>/u.test(rest)),
		struck: () => (struck ??= strikePairs(l).length > 0)
	};
}

/** A reading's own state for its signs: whether HTML the page reads as markup may still stand in it (in the reading as written, and in version 8.5's page reading, which drops CommonMark's forms alone); whether every run of one or two tildes shows (a variant's, version 8.7); and, each read at most once, where its HTML forms end, HTML5's and CommonMark's, and where its strikes open. */
interface SignState {
	readonly htmlStands: boolean;
	readonly tildesShow: boolean;
	ends?: Ends;
	cmEnds?: Ends;
	openers?: ReadonlySet<number>;
}

/** Whether a run of `run` tildes at `t[i]` shows as itself, so is a bullet (`signShows`): a run of three or more unless the line opens a fence of them; a run of one or two in a variant (version 8.7), and otherwise unless the line holds a strike that pairs and this run opens one in the reading too. */
function tildeRunShows(t: string, i: number, run: number, m: Markup, s: SignState): boolean {
	if (run > 2) return !m.fence;
	if (s.tildesShow) return true;
	s.openers ??= new Set(strikePairs(t).map(([open]) => open));
	return !(m.struck() && s.openers.has(i));
}

/** Whether the sign at `t[i]` (`#`, a run of `run` tildes, or `<`) shows as itself, so is a bullet, in a reading of a line whose markup is `m` (version 8.6: answers-18, 2 (ii)): `#` always, since version 8.8 reads a heading as the plain paragraph is read (the lead's answers-25); tildes as `tildeRunShows` reads them; `<` unless the line's first block hides the rest of it, or, in a reading where HTML may still stand, both CommonMark's forms (version 8.5's) and HTML5's read markup at it (`htmlEnd`; version 8.7, F-R3-1: version 8.6 asked HTML5's alone). */
function signShows(t: string, i: number, run: number, m: Markup, s: SignState): boolean {
	if (t[i] === '#') return true;
	if (t[i] === '~') return tildeRunShows(t, i, run, m, s);
	if (m.hidden) return false;
	if (!s.htmlStands) return true;
	s.cmEnds ??= endsOf(t, false);
	s.ends ??= endsOf(t, true);
	return htmlEnd(t, i, s.cmEnds) === i || htmlEnd(t, i, s.ends) === i;
}

/** How many characters of `t`, from `t[i]` on, one bullet of THE NET's run takes, white space after it included: `NET_BULLET`, or a sign `signShows` reads as a bullet; 0 where none is. */
function bulletAt(t: string, i: number, m: Markup, s: SignState): number {
	const bullet = lengthAt(NET_BULLET, t, i);
	if (bullet > 0) return bullet;
	const sign = lengthAt(NET_SIGN, t, i);
	return sign > 0 && signShows(t, i, lengthAt(TILDES, t, i), m, s) ? sign : 0;
}

/** What follows the label on a reading `t` of a line whose markup is `m`, where the reading is in THE NET's shape: a run of bullets or none, read one at a time so that a run of any length is read, under Bun as under Node, then `NET_LABEL`; undefined for any other reading. */
function afterLabel(t: string, m: Markup, htmlStands: boolean, tildesShow: boolean): string | undefined {
	const s: SignState = { htmlStands, tildesShow };
	let i = 0;
	for (let step = bulletAt(t, 0, m, s); step > 0; step = bulletAt(t, i, m, s)) i += step;
	return NET_LABEL.exec(t.slice(i))?.[1];
}

/** THE NET's readings of a line (C2): as written (`netText`); with its markup dropped, as version 8.5 read the page (`pageText`); as the page shows it, twice, each character the page may show as a blank dropped in the first and read as a space in the second (`seenText`; version 8.6: answers-18, 1); and, on a line that holds a `<`, (5) to (8), as (3) and (4) with its tags read as HTML5's tokenizer reads them, then with each element the page hides dropped with its content too (`tokenText`; version 8.7, F-R3-3 (a) and Appendix O's (B2)). One definition, which the ids and `foldedOf` read. */
function readingsOf(l: string): readonly string[] {
	const kept = [netText(l), pageText(l), seenText(l, ''), seenText(l, ' ')];
	if (!l.includes('<')) return kept;
	return [...kept, tokenText(l, '', false), tokenText(l, ' ', false), tokenText(l, '', true), tokenText(l, ' ', true)];
}

/** U+E001, a private-use character: what a reading that drops HTML leaves where it drops a piece, so that THE JOINS read the text after it (version 8.7). A line that holds U+E001 itself, or a reference to it, is read as if a piece stood there, which can only add a red. */
const MARK = String.fromCodePoint(0xe001);

/** A line's readings that drop HTML, each with `MARK` where it drops a piece (C2's THE JOINS, version 8.7): (2), (3), (4), and (5) to (8); none for a line that holds no `<`. */
function markedReadingsOf(l: string): readonly string[] {
	if (!l.includes('<')) return [];
	return [pageText(l, MARK), seenText(l, '', MARK), seenText(l, ' ', MARK), tokenText(l, '', false, MARK), tokenText(l, ' ', false, MARK), tokenText(l, '', true, MARK), tokenText(l, ' ', true, MARK)];
}

/** A line's variants (C2's GITHUB'S STRIKES, version 8.7): under each model of GitHub's renderer, the line with each strike's opening run taken out (`strikeVariant`), each variant once; none for a line that holds no `~`. */
function variantsOf(l: string): readonly string[] {
	if (!l.includes('~')) return [];
	return [...new Set(STRIKE_MODELS.map((model) => strikeVariant(l, githubLine(l, model))))];
}

/** A text THE NET walks (C2, version 8.7): a reading of the line, or of a variant of it; whether HTML the page reads as markup may still stand in it; whether its tildes show (a variant's); and whether it holds `MARK` where it drops HTML, so that it is walked from its joins. */
interface NetRead {
	readonly text: string;
	readonly htmlStands: boolean;
	readonly tildesShow: boolean;
	readonly marked: boolean;
}

/** The texts THE NET walks for a line, or for a variant of it (`tildesShow`): its readings (`readingsOf`), HTML standing in the first two, and its marked readings (`markedReadingsOf`), HTML standing in the first. */
function readsOf(l: string, tildesShow: boolean): NetRead[] {
	const plain = readingsOf(l).map((text, k) => ({ text, htmlStands: k < 2, tildesShow, marked: false }));
	return [...plain, ...markedReadingsOf(l).map((text, k) => ({ text, htmlStands: k === 0, tildesShow, marked: true }))];
}

/** Every text THE NET walks for a line (C2, version 8.7): the line's (`readsOf`), and each variant's (`variantsOf`). One definition, which the ids and `foldedOf` read. */
function netReadsOf(l: string): NetRead[] {
	return [...readsOf(l, false), ...variantsOf(l).flatMap((v) => readsOf(v, true))];
}

/** Every id THE NET reads in what follows a label (`NET_ID`). */
function idsIn(rest: string | undefined): string[] {
	return [...(rest ?? '').matchAll(NET_ID)].map((x) => x[0]);
}

/** THE NET's label where a join's walk stops (version 8.7): `NET_LABEL`'s, to its colon, read at a place. */
const LABEL_AT = /(?:approves|withdraws)\s*:/uy;

/** The end of each run at each place of `t`: where the run of the characters `is` takes, from that place, ends. */
function runEnds(t: string, is: (c: string) => boolean): Int32Array {
	const end = new Int32Array(t.length + 1);
	end[t.length] = t.length;
	for (let i = t.length - 1; i >= 0; i -= 1) end[i] = is(t.charAt(i)) ? (end[i + 1] ?? t.length) : i;
	return end;
}

/** A marked reading as THE JOINS read it: its text with each `MARK` dropped (`r`), and with each read as a space (`s`); where each place of `r` stands in the marked text, and so in `s` (`at`); and the places of `r` a walk starts at: the line's start, and each place after a `MARK`. */
interface Joined {
	readonly r: string;
	readonly s: string;
	readonly at: Int32Array;
	readonly starts: readonly number[];
}

function joinedOf(text: string): Joined {
	const at = new Int32Array(text.length + 1);
	const starts: number[] = [0];
	let n = 0;
	for (let k = 0; k < text.length; k += 1) {
		if (text[k] !== MARK) {
			at[n] = k;
			n += 1;
		} else if (starts.at(-1) !== n) starts.push(n);
	}
	at[n] = text.length;
	return { r: text.replaceAll(MARK, ''), s: text.replaceAll(MARK, ' '), at, starts };
}

/**
 * THE JOINS' walk over `r` (C2, version 8.7), for the marked readings of a line whose markup is `m`: for a place, where
 * the label ends that the walk from it reaches, its white space dropped first, then each bullet as `bulletAt` reads one,
 * but that a run of three tildes or more shows there (the line's fence is its first block's alone; `#` shows wherever
 * it stands since version 8.8); -1 where it reaches none. Each place's walk is made once, each run of white space, `#` and tildes is
 * measured once, and each place's label is read once, so the walks take time linear in the line.
 */
function joinWalker(r: string, m: Markup, s: SignState): (p: number) => number {
	const ws = runEnds(r, (c) => WHITE.test(c));
	const hashes = runEnds(r, (c) => c === '#');
	const tildes = runEnds(r, (c) => c === '~');
	const at: Markup = { ...m, fence: false };
	const stops = new Int32Array(r.length + 1).fill(-1);
	const labels = new Map<number, number>();
	/** How many characters a sign takes at `r[i]` where it shows, white space after it excluded; 0 where none does. */
	const sign = (i: number): number => {
		const c = r[i];
		let run = 0;
		if (c === '#') run = (hashes[i] ?? i) - i;
		else if (c === '~') run = (tildes[i] ?? i) - i;
		else if (c === '<') run = 1;
		return run > 0 && signShows(r, i, run, at, s) ? run : 0;
	};
	/** How many characters one bullet takes at `r[i]`, white space after it included; 0 where none is. */
	const bullet = (i: number): number => {
		BULLET_HEAD_AT.lastIndex = i;
		const head = BULLET_HEAD_AT.exec(r)?.[0].length ?? sign(i);
		return head > 0 ? (ws[i + head] ?? r.length) - i : 0;
	};
	/** Where the walk from `p` stops, read once for each place it passes. */
	const stop = (p: number): number => {
		const passed: number[] = [];
		let i = p;
		while ((stops[i] ?? i) < 0) {
			const b = bullet(i);
			if (b === 0) stops[i] = i;
			else {
				passed.push(i);
				i += b;
			}
		}
		const e = stops[i] ?? i;
		for (const q of passed) stops[q] = e;
		return e;
	};
	return (p) => {
		const e = stop(ws[p] ?? p);
		let label = labels.get(e);
		if (label === undefined) {
			LABEL_AT.lastIndex = e;
			const found = LABEL_AT.exec(r);
			label = found === null ? -1 : e + found[0].length;
			labels.set(e, label);
		}
		return label;
	};
}

/** The ids THE JOINS read in a marked reading `text` of a line whose markup is `m` (C2, version 8.7): the ids after the first label a walk reaches (`joinWalker`), from the line's start or after a piece of HTML the reading drops, read with each piece dropped and as a space, so that an id the page ends a line with is read; none where no walk reaches a label. A label that starts after another is read in what follows the first. */
function joinedIds(text: string, m: Markup, htmlStands: boolean, tildesShow: boolean): string[] {
	const j = joinedOf(text);
	const walk = joinWalker(j.r, m, { htmlStands, tildesShow });
	let label = -1;
	for (const p of j.starts) {
		const e = walk(p);
		if (e >= 0 && (label < 0 || e < label)) label = e;
	}
	if (label < 0) return [];
	return [...idsIn(j.r.slice(label)), ...idsIn(j.s.slice((j.at[label - 1] ?? 0) + 1))];
}

/** The ids THE NET reads a line as approving or withdrawing (C2; the lead's rulings Q1 and R3, its answers of 2026-12-12, answers-18, and version 8.7): every id after its label, its case folded, in any text it walks (`netReadsOf`): each reading from its start, and each marked reading from its joins (`joinedIds`), so the texts after the first only add ids; none for any other line. */
function shapedIds(l: string): string[] {
	const m = markupOf(l);
	return netReadsOf(l).flatMap((x) => (x.marked ? joinedIds(x.text, m, x.htmlStands, x.tildesShow) : idsIn(afterLabel(x.text, m, x.htmlStands, x.tildesShow))));
}

/**
 * Each ruling's lines as THE NET reads them (`foldedLine`), made once: a line that is any kind of line for an id holds
 * the id in one of them (the id holds no `~`, `*`, `_` or backtick), so the approval check reads no other line further,
 * and the decision register's lines, about 44,000, are read once, not once for each entry.
 */
const FOLDED = new WeakMap<Ruling, readonly string[]>();

/** Every text THE NET walks for a line (`netReadsOf`), a marked one with its marks dropped and as spaces, joined, and every `~` taken out: so that it holds every id any walk reads (one definition). */
function foldedLine(l: string): string {
	return netReadsOf(l)
		.flatMap((x) => (x.marked ? [x.text.replaceAll(MARK, ''), x.text.replaceAll(MARK, ' ')] : [x.text]))
		.join('\n')
		.replaceAll('~', '');
}

function foldedOf(r: Ruling): readonly string[] {
	let folded = FOLDED.get(r);
	if (folded === undefined) {
		folded = r.lines.map((l) => foldedLine(l));
		FOLDED.set(r, folded);
	}
	return folded;
}

/** What a line is for `id` (C2): its approval line, a withdrawal, a struck line, a mistyped one (any other line THE NET reads as naming the id), or none. */
function lineKind(l: string, id: string): IdLine['kind'] | undefined {
	if (l.startsWith(`${APPROVES}${id} `)) return 'approval';
	if (l === `- Withdraws: ${id}.`) return 'withdrawal';
	const plain = strikesDropped(l);
	if (plain.startsWith(`${APPROVES}${id} `) || plain === `- Withdraws: ${id}.`) return 'struck';
	return shapedIds(l).includes(id.toLowerCase()) ? 'mistyped' : undefined;
}

/** How a mistyped line's red says to fix it, where the line is another id's approval line or struck line (the lead's suggestion with R3); none otherwise. */
function ownerFix(l: string, id: string): string {
	const approval = ANY_APPROVAL.exec(l)?.[1] ?? '';
	const struck = ANY_APPROVAL.exec(strikesDropped(l))?.[1] ?? '';
	let owner: string | undefined;
	if (ANY_ID.test(approval)) owner = `${approval}'s approval line`;
	else if (ANY_ID.test(struck)) owner = `${struck}'s struck line`;
	return owner === undefined ? '' : ` It is ${owner} and names ${id} too: write ${id}'s line on its own, or rephrase the removal condition so that it names no id.`;
}

/** THE NET's ids of each line outside every ruling's text, read once for each register (version 8.5). */
const OUTSIDE_IDS = new WeakMap<DecisionRegister, readonly (readonly string[])[]>();

function outsideIdsOf(register: DecisionRegister): readonly (readonly string[])[] {
	let ids = OUTSIDE_IDS.get(register);
	if (ids === undefined) {
		ids = register.outside.map((o) => shapedIds(o.text));
		OUTSIDE_IDS.set(register, ids);
	}
	return ids;
}

/** The lines outside every ruling's text that THE NET reads as naming `id` (C3; the lead's ruling Q2), in the register's order. */
function outsideLinesFor(register: DecisionRegister, id: string): OutsideLine[] {
	const ids = outsideIdsOf(register);
	const lower = id.toLowerCase();
	return register.outside.filter((_, i) => (ids[i] ?? []).includes(lower));
}

/** Where a line outside every ruling's text stands, as its red names it. */
function whereOutside(o: OutsideLine): string {
	return o.heading === undefined ? 'before any heading' : `under the heading at line ${o.heading.line}, ${codeSpan(o.heading.text)}`;
}

/**
 * Every line for `id` in one ruling (C2), and C4's reading of its dated markers: from the ruling's first marker on, an
 * approval line counts only when exactly one approval line before that marker holds the same statement but for its
 * id; otherwise it is red and counts for nothing. A withdrawal, a struck line and a mistyped one stand wherever they
 * stand.
 */
function linesIn(r: Ruling, id: string): { readonly lines: IdLine[]; readonly markers: string[] } {
	const folded = foldedOf(r);
	const lower = id.toLowerCase();
	const lines: IdLine[] = [];
	const markers: string[] = [];
	if (!folded.some((l) => l.includes(lower))) return { lines, markers };
	const marker = r.lines.findIndex((l) => isMarker(l));
	r.lines.forEach((l, k) => {
		const kind = k === 0 || !(folded[k] ?? '').includes(lower) ? undefined : lineKind(l, id);
		if (kind === undefined) return;
		const line = r.line + k;
		const stated = kind === 'approval' ? l.slice(APPROVES.length) : '';
		if (kind === 'approval' && marker >= 0 && k > marker) {
			const rest = stated.slice(id.length + 1);
			const before = r.lines.slice(0, marker).filter((b) => ANY_APPROVAL.exec(b)?.[2] === rest);
			if (before.length !== 1) {
				markers.push(`${id}: ${r.id}'s line ${line} for ${id} stands after the dated marker at line ${r.line + marker} and renumbers no line before it: a marker cannot approve a new statement`);
				return;
			}
		}
		lines.push({ kind, ruling: r, line, text: l, stated });
	});
	return { lines, markers };
}

/** The red for the line that decides when it is not the entry's approval line in the cited ruling (THE LATEST DECIDES), or none. */
function latestProblem(id: string, s: string, cited: Ruling, latest: IdLine | undefined, now: Stated): string | undefined {
	const add = `- Approves: ${s}`;
	if (latest === undefined || numberOf(latest.ruling) < numberOf(cited)) {
		return `${id}: ${cited.id} holds no approval line for ${id}; the line that approves it, alone on a line of a ruling, is: ${add}`;
	}
	const l = latest.ruling.id;
	if (latest.kind === 'withdrawal') return `${id}: ${l} withdraws ${id}; only a later ruling can approve it again, by the line: ${add}`;
	if (latest.kind === 'struck') return `${id}: ${l}'s line for ${id} is struck, so it approves nothing; the line that approves it is: ${add}`;
	if (numberOf(latest.ruling) > numberOf(cited)) {
		return `${id}: ${l} holds a later line for ${id} than ${cited.id}, and the latest line decides: cite ${l}, or approve the entry in a later ruling`;
	}
	if (latest.stated === s) return undefined;
	const beside = `(${l} states: - Approves: ${latest.stated}; the entry now states: ${add})`;
	const was = statementRead(latest.stated, id);
	if (was === undefined) return `${id}: ${l}'s line for ${id} is not in a statement's form, so it approves nothing ${beside}`;
	const excepts = exceptsDiffer(was, now);
	const term = was.term === now.term ? [] : [`its term, from ${codeSpan(was.term)} to ${codeSpan(now.term)}`];
	const what = [
		...(excepts.length > 0 ? ['what it excepts changed (its rule, its files or their counts): a change needs a ruling that states it'] : []),
		...(term.length > 0 ? ['the term changed: a change of term needs a ruling that states it'] : [])
	];
	return `${id}: ${what.join('; ')}; what differs: ${[...excepts, ...term].join('; ')} ${beside}`;
}

/**
 * The lines for an entry's id in every ruling the register holds, struck rulings among them (C2, C4 and THE LATEST
 * DECIDES): a line under an id held under two headings is red for that id, wherever it stands, and stops the rest;
 * then a mistyped line is red, by REG-D number, and a line outside every ruling's text that THE NET reads as naming the
 * id, by line (C3; version 8.5), and either stops the rest; then each marker's red; then a ruling holding two counted
 * lines for the id is red; and the latest counted line, by REG-D number, decides: it must be the entry's approval line
 * in the ruling it cites.
 */
function lineProblems(entry: Entry | BaselineItem, cited: Ruling, register: DecisionRegister): string[] {
	const { id } = entry;
	const s = statementOf(entry);
	const read = register.all.map((r) => ({ ruling: r, ...linesIn(r, id) }));
	const found = read.flatMap((x) => x.lines);
	const held = read.filter((x) => x.ruling.headings.length > 1 && x.lines.length + x.markers.length > 0).map((x) => x.ruling);
	const twice = [...new Map(held.map((r) => [r.id, r])).values()];
	if (twice.length > 0) {
		twice.sort((a, b) => numberOf(a) - numberOf(b));
		return twice.map((r) => `${id}: ${r.id} is held under ${headingsText(r)}: the approval check cannot tell which is the ruling`);
	}
	const byNumber = (a: IdLine, b: IdLine): number => numberOf(a.ruling) - numberOf(b.ruling) || a.line - b.line;
	const forms = `an approval is - Approves: ${s}, and a withdrawal is - Withdraws: ${id}.`;
	const mistyped = found.filter((l) => l.kind === 'mistyped').sort(byNumber);
	const outside = outsideLinesFor(register, id);
	if (mistyped.length > 0 || outside.length > 0) {
		return [
			...mistyped.map((l) => `${id}: ${l.ruling.id}'s line ${l.line} reads as an approval or a withdrawal for ${id} but is not in its form: ${forms}${ownerFix(l.text, id)}`),
			...outside.map((o) =>
				o.isHeading
					? `${id}: line ${o.line} is a heading, so it stands outside every ruling's text (a heading ends a ruling's text), and the page shows there the words of an approval or a withdrawal for ${id}: a heading approves and withdraws nothing; write the act inside a ruling's text, alone on its line and in its form: ${forms}`
					: `${id}: line ${o.line} stands outside every ruling's text (${whereOutside(o)}) and reads as an approval or a withdrawal for ${id}: only a line of a ruling's text approves or withdraws; ${forms}`
			)
		];
	}
	const markers = read.flatMap((x) => x.markers);
	const two = [...new Set(found.map((l) => l.ruling))]
		.map((r) => found.filter((l) => l.ruling === r))
		.filter((ls) => ls.length > 1)
		.map((ls) => `${id}: ${ls[0]?.ruling.id ?? ''} holds ${howMany(ls.length)} lines for ${id} (lines ${andList(ls.map((l) => String(l.line)))}): a ruling states one`);
	if (two.length > 0) return [...markers, ...two];
	const latest = [...found].sort(byNumber).at(-1);
	const red = latestProblem(id, s, cited, latest, statedOf(entry));
	return [...markers, ...(red === undefined ? [] : [red])];
}

/** A bidirectional control: U+061C, U+200E, U+200F, U+202A to U+202E, or U+2066 to U+2069 (version 8.6: answers-18, 4 (a)). */
const BIDI_CONTROL = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/gu;

/**
 * One red for each line of the decision register that holds a bidirectional control, naming its line and each control
 * it holds, in the order the line first holds them (version 8.6: answers-18, 4 (a)): such a control can make the page
 * show the line's characters in another order than they are written, so no reading of the line is the page's.
 */
function controlProblems(markdown: string): string[] {
	return core.splitLines(markdown).flatMap((line, i) => {
		const held = [...new Set(line.match(BIDI_CONTROL))].map(uPlus);
		if (held.length === 0) return [];
		const what = held.length === 1 ? `a bidirectional control (${held[0] ?? ''})` : `bidirectional controls (${andList(held)})`;
		return [`${RULINGS_FILE}:${i + 1} holds ${what}, which can make the page show the line's characters in another order than they are written: take ${held.length === 1 ? 'it' : 'them'} out`];
	});
}

/**
 * One entry's approval against the decision register (V-8's second limb; Design F 8.4). Not the author: the sponsor,
 * or a delegation the sponsor made. The ruling it cites is held under one heading and not struck; its kind is the
 * approval's; its text, and the text of the sponsor ruling a DELEGATED one rests on, can approve (C3); and the latest
 * line for its id in any ruling is its approval line there: `- Approves: ` and its statement, compared whole, so that a
 * change of what it excepts or of its term needs a ruling that states it (the lead's answers-3, R4-1 and R4-2). A red
 * that prints the line that approves it prints it inside a sentence of its own, never at the start of a line.
 */
export function approvalProblems(entry: Entry | BaselineItem, register: DecisionRegister): string[] {
	const { id, approval } = entry;
	const r = register.rulings.get(approval.ruling);
	if (r === undefined) return [`${id}: its approval cites ${approval.ruling}, which the decision register does not hold (${RULINGS_FILE})`];
	if (r.headings.length > 1) return [`${id}: ${r.id} is held under ${headingsText(r)}: the approval check cannot tell which is the ruling`];
	if (r.struck) return [`${id}: its approval cites ${approval.ruling}, which the decision register has struck`];
	const kind = kindProblem(entry, r, register.rulings);
	const cannot = cannotApprove(entry, r, register.rulings);
	return [...(kind === undefined ? [] : [kind]), ...(cannot.length > 0 ? cannot : lineProblems(entry, r, register))];
}

// ── The comments of a file ───────────────────────────────────────────────────────────────────────────────────────

export interface SourceComment {
	readonly kind: 'line' | 'block';
	/** The text between the delimiters, as ESLint's `comment.value`. */
	readonly value: string;
	/** 1-based. */
	readonly line: number;
}

const KINDS: Readonly<Record<string, ts.ScriptKind>> = {
	'.ts': ts.ScriptKind.TS,
	'.mts': ts.ScriptKind.TS,
	'.cts': ts.ScriptKind.TS,
	'.tsx': ts.ScriptKind.TSX,
	'.js': ts.ScriptKind.JS,
	'.mjs': ts.ScriptKind.JS,
	'.cjs': ts.ScriptKind.JS,
	'.jsx': ts.ScriptKind.JSX
};

function scriptKind(path: string): ts.ScriptKind {
	const dot = path.lastIndexOf('.');
	return KINDS[dot === -1 ? '' : path.slice(dot)] ?? ts.ScriptKind.TS;
}

function isJsDoc(node: ts.Node): boolean {
	return node.kind >= ts.SyntaxKind.FirstJSDocNode && node.kind <= ts.SyntaxKind.LastJSDocNode;
}

/**
 * Every token of the parse, in order. A JSDoc block is a child of the node it documents, and its text is also that
 * node's leading trivia, so JSDoc children are left out: the end-of-file token carries a documentation block at the
 * end of a file as JSDoc, and counted as a child it hid the token, and every comment before it, from the walk.
 */
function leaves(node: ts.Node, sf: ts.SourceFile, out: ts.Node[]): void {
	const children = node.getChildren(sf).filter((c) => !isJsDoc(c));
	if (children.length === 0) out.push(node);
	else for (const c of children) leaves(c, sf, out);
}

/**
 * Every comment of a file, from TypeScript's parse: each token's leading comments (those after a line break) and its
 * trailing ones (those on its own line), so text inside a string, a template or a regular expression is never read as
 * a comment. JSX text is not trivia, and a range that starts inside it is dropped.
 */
export function commentsOf(path: string, text: string): SourceComment[] {
	const sf = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, scriptKind(path));
	const tokens: ts.Node[] = [];
	leaves(sf, sf, tokens);
	const jsxText = tokens.filter((t) => t.kind === ts.SyntaxKind.JsxText || t.kind === ts.SyntaxKind.JsxTextAllWhiteSpaces);
	const inJsxText = (pos: number): boolean => jsxText.some((t) => pos >= t.pos && pos < t.end);
	const ranges = new Map<number, ts.CommentRange>();
	for (const t of tokens) {
		const leading = inJsxText(t.pos) ? [] : (ts.getLeadingCommentRanges(text, t.pos) ?? []);
		for (const r of [...leading, ...(ts.getTrailingCommentRanges(text, t.end) ?? [])]) {
			if (!inJsxText(r.pos)) ranges.set(r.pos, r);
		}
	}
	return [...ranges.values()]
		.sort((a, b) => a.pos - b.pos)
		.map((r) => {
			const line = r.kind === ts.SyntaxKind.SingleLineCommentTrivia;
			return {
				kind: line ? 'line' : 'block',
				value: text.slice(r.pos + 2, line ? r.end : r.end - 2),
				line: sf.getLineAndCharacterOfPosition(r.pos).line + 1
			};
		});
}

// ── Directives, as ESLint 9.39.5 reads them ──────────────────────────────────────────────────────────────────────

export interface Directive {
	readonly label: string;
	readonly rules: readonly string[];
	readonly justification: string;
}

/** `@eslint/plugin-kit`'s `directivesPattern` and ESLint's own set of directive labels (`lib/shared/directives.js`). */
const LABEL = /^([a-z]+(?:-[a-z]+)*)(?:\s|$)/u;
const ESLINT_LABEL = /^(eslint(?:-env|-enable|-disable(?:(?:-next)?-line)?)?|exported|globals?)$/u;
/** The labels that can turn a rule off: the four disable/enable forms and an inline rule configuration. */
const TURNS_RULES_OFF = new Set(['eslint', 'eslint-disable', 'eslint-enable', 'eslint-disable-line', 'eslint-disable-next-line']);

/** A comment's directive, split as `ConfigCommentParser.parseDirective` and `parseListConfig` split it. */
export function directiveOf(comment: SourceComment): Directive | undefined {
	const dash = /\s-{2,}\s/u.exec(comment.value);
	const directivePart = (dash === null ? comment.value : comment.value.slice(0, dash.index)).trim();
	const justification = dash === null ? '' : comment.value.slice(dash.index + dash[0].length).trim();
	const m = LABEL.exec(directivePart);
	if (m === null) return undefined;
	const label = m[1]!;
	if (!ESLINT_LABEL.test(label)) return undefined;
	// ESLint reads a line comment as a directive only in the two `-line` forms (`getInlineConfigNodes`).
	if (comment.kind === 'line' && label !== 'eslint-disable-line' && label !== 'eslint-disable-next-line') return undefined;
	const rules = directivePart
		.slice(m.index + label.length)
		.split(',')
		.map((r) => r.trim().replace(/^(['"]?)(.*)\1$/su, '$2'))
		.filter((r) => r !== '');
	return { label, rules, justification };
}

export function turnsRulesOff(d: Directive): boolean {
	return TURNS_RULES_OFF.has(d.label);
}

/** The engine's own NOSONAR rule (SonarJS 14.4's bundle, and the same function in 14.5's and 14.6's: JAN-SONARCM S1b, S1c): the text, less one leading `*`, trimmed, starts with it. */
export function isNoSonar(comment: SourceComment): boolean {
	const v = comment.value.startsWith('*') ? comment.value.slice(1).trim() : comment.value.trim();
	return v.toUpperCase().startsWith('NOSONAR');
}

// ── The scan of the Sonar scope, and the join ────────────────────────────────────────────────────────────────────

export interface Marker {
	readonly path: string;
	readonly line: number;
	readonly rule: string;
	readonly id: string;
}

export interface Scan {
	readonly markers: readonly Marker[];
	readonly problems: readonly string[];
}

const CITED_ID = /^EXC-\d{3}/u;
const CITATION = /^(EXC-\d{3})(?:\s+(\S.*))?$/su;

function directiveProblem(path: string, c: SourceComment, d: Directive): string | Marker {
	const where = `${path}:${c.line}`;
	if (d.label !== 'eslint-disable-next-line' || c.kind !== 'line') {
		const form = c.kind === 'line' ? `// ${d.label}` : `/* ${d.label} */`;
		return `${where}: ${form} can turn a rule off; the only directive the Sonar scope admits is the marker, ${MARKER_FORM}`;
	}
	if (d.rules.length === 0) return `${where}: a marker names one rule, and this names none`;
	if (d.rules.length > 1) return `${where}: a marker names one rule, and this names ${d.rules.length} (${d.rules.join(', ')})`;
	const rule = d.rules[0]!;
	const cited = CITATION.exec(d.justification);
	if (cited === null && CITED_ID.test(d.justification)) {
		return `${where}: the marker's reason must follow its id after a space: ${MARKER_FORM}`;
	}
	if (cited === null) {
		return `${where}: eslint-disable-next-line ${rule} cites no exception; write ${MARKER_FORM}, with an entry in ${REGISTER_FILE} (J1)`;
	}
	if (cited[2] === undefined) return `${where}: the marker for ${cited[1]} gives no reason after the id`;
	return { path, line: c.line, rule, id: cited[1]! };
}

/** A lower-case ASCII letter or a hyphen: a unit of a directive's label. */
function isLabelUnit(unit: number): boolean {
	return (unit >= 0x61 && unit <= 0x7a) || unit === 0x2d;
}

/**
 * Whether a comment's label is a directive's, of either kind, read by code units (Design F 8.8, Appendix P, reader (3)):
 * its text, trimmed, starts with a run of lower-case ASCII letters and hyphens that ESLINT_LABEL names whole, then white
 * space or the text's end. On every text this is the label `directiveOf` reads: the run holds no white space, so the
 * dash's split, which starts at white space, never cuts it; and LABEL reads the same run, which ends where the run ends.
 */
function labelledAsDirective(value: string): boolean {
	const text = value.trim();
	let end = 0;
	while (end < text.length && isLabelUnit(text.charCodeAt(end))) end += 1;
	return end > 0 && text.charAt(end).trim() === '' && ESLINT_LABEL.test(text.slice(0, end));
}

/**
 * The red of a comment whose label is a directive's that holds a code unit Bun's regular expressions read with a
 * following character as one (Design F 8.8, Appendix P: Bun reads a pair as one, reader (3)), read by code units before
 * any directive reader reads it (the dash's split, LABEL, ESLINT_LABEL, the rules' split, CITED_ID and CITATION);
 * undefined for any other comment.
 */
function misreadDirective(c: SourceComment): string | undefined {
	if (!labelledAsDirective(c.value)) return undefined;
	const units = core.bunMisreadUnits(c.value);
	if (units.length === 0) return undefined;
	const words = core.bunMisreadWords(units, 'position');
	return `a directive comment's text ${words.holds}: write the comment without ${words.it}`;
}

/** One file's markers, its other directives that can turn a rule off, and its NOSONAR comments; first, a comment whose label is a directive's that holds a unit Bun reads with the next as one, which is red and which no directive reader then reads, so it gives no marker (version 8.8, `misreadDirective`). */
export function scanFile(path: string, text: string): Scan {
	const markers: Marker[] = [];
	const problems: string[] = [];
	for (const c of commentsOf(path, text)) {
		const where = `${path}:${c.line}`;
		const misread = misreadDirective(c);
		if (misread !== undefined) {
			problems.push(`${where}: ${misread}`);
			continue;
		}
		if (isNoSonar(c)) {
			problems.push(`${where}: a comment starts with NOSONAR, which silences every rule on its line in the engine; record an exception instead (V-10)`);
			continue;
		}
		const d = directiveOf(c);
		if (d === undefined || !turnsRulesOff(d)) continue;
		const r = directiveProblem(path, c, d);
		if (typeof r === 'string') problems.push(r);
		else markers.push(r);
	}
	return { markers, problems };
}

export interface ScopeFile {
	readonly path: string;
	readonly text: string;
}

export function scanScope(files: readonly ScopeFile[]): Scan {
	const scans = files.map((f) => scanFile(f.path, f.text));
	return { markers: scans.flatMap((s) => s.markers), problems: scans.flatMap((s) => s.problems) };
}

function countsByPath(markers: readonly Marker[]): Map<string, number> {
	const counts = new Map<string, number>();
	for (const m of markers) counts.set(m.path, (counts.get(m.path) ?? 0) + 1);
	return counts;
}

function markerEntryProblems(entries: ReadonlyMap<string, Entry>, markers: readonly Marker[]): string[] {
	const out: string[] = [];
	for (const m of markers) {
		const e = entries.get(m.id);
		const where = `${m.path}:${m.line}`;
		if (e === undefined) out.push(`${where}: the marker cites ${m.id}, which has no entry in ${REGISTER_FILE}`);
		else if (e.pinned !== undefined) out.push(`${where}: the marker cites ${m.id}, a pinned entry, which takes no marker`);
		else if (m.rule !== e.rule.eslintName) {
			out.push(`${where}: the marker for ${m.id} names ${m.rule}, but its entry's rule is ${e.rule.eslintName}`);
		}
	}
	return out;
}

function locationJoinProblems(e: Entry, found: ReadonlyMap<string, number>, scope: ReadonlySet<string>): string[] {
	const locations = e.locations ?? [];
	if (found.size === 0) return [`${e.id}: no marker in the Sonar scope cites it, and it is not a pinned entry`];
	const out: string[] = [];
	for (const l of locations) {
		if (!scope.has(l.path)) out.push(`${e.id}: ${l.path} is not in the Sonar scope`);
		else if ((found.get(l.path) ?? 0) !== l.markers) {
			out.push(`${e.id}: ${l.path} holds ${found.get(l.path) ?? 0} marker(s) citing it; its entry says ${l.markers}`);
		}
	}
	const listed = new Set(locations.map((l) => l.path));
	for (const [path, n] of found) {
		if (!listed.has(path)) out.push(`${e.id}: ${path} holds ${n} marker(s) citing it, but its entry does not list that file`);
	}
	return out;
}

/** Whether a file's text holds a line whose code is `code`: each line read by §2's splitter, both without white space. */
function holdsLine(text: string, code: string): boolean {
	const want = core.withoutWhiteSpace(code);
	return core.splitLines(text).some((line) => core.withoutWhiteSpace(line) === want);
}

/**
 * A pinned entry's join, on the day (Design F §5.3): while its expiry has not passed, its file is in the Sonar scope,
 * under a declared pinned folder, and holds its line, so that a typo or a line moved to another file is red at once.
 * Past its expiry it is not joined at all: its line may have been fixed, as its NEW report asks, or its file deleted,
 * and the records judge it (R-EXP and R-RUN).
 */
function pinnedJoinProblems(
	e: Entry,
	pinned: Pinned,
	folders: readonly PinnedFolder[],
	scope: ReadonlySet<string>,
	textOf: (path: string) => string | undefined,
	today: string
): string[] {
	if (e.term.expiry !== undefined && hasPassed(e.term.expiry, today)) return [];
	const out: string[] = [];
	if (!scope.has(pinned.path)) out.push(`${e.id}: its pinned file ${pinned.path} is not in the Sonar scope`);
	if (!folders.some((f) => pinned.path.startsWith(f.folder))) {
		out.push(`${e.id}: ${pinned.path} is under no folder the register declares pinned`);
	}
	const text = textOf(pinned.path);
	if (text !== undefined && !holdsLine(text, pinned.code)) out.push(`${e.id}: its pinned file ${pinned.path} holds no line \`${pinned.code}\`: fix its path or code`);
	return out;
}

/**
 * The join on the day: each marker to its entry, each entry to its markers or, while its term runs, its pinned file's
 * line (V-8's third and fourth limbs; Design F §5.3). The scope's files carry their texts, for the pinned lines.
 */
export function joinProblems(register: Register, markers: readonly Marker[], files: readonly ScopeFile[], today: string): string[] {
	const entries = new Map(register.exceptions.map((e) => [e.id, e]));
	const texts = new Map(files.map((f) => [f.path, f.text]));
	const scope: ReadonlySet<string> = new Set(texts.keys());
	const out = markerEntryProblems(entries, markers);
	for (const e of register.exceptions) {
		if (e.pinned !== undefined) out.push(...pinnedJoinProblems(e, e.pinned, register.pinnedFolders, scope, (p) => texts.get(p), today));
		else out.push(...locationJoinProblems(e, countsByPath(markers.filter((m) => m.id === e.id)), scope));
	}
	return out;
}

/**
 * S5's pinned join alone, on the day (Design F §5.3; the build plan's R19): each pinned entry whose expiry has not
 * passed is in the Sonar scope, under a declared pinned folder, and its file holds its line. With S5's form, what the
 * sweep checks before its scan (§5.1) and the CONTROL's clause 7 reads (§6.7); the markers' join stays `--check`'s.
 */
export function pinnedJoinOf(register: Register, files: readonly ScopeFile[], today: string): string[] {
	const texts = new Map(files.map((f) => [f.path, f.text]));
	const scope: ReadonlySet<string> = new Set(texts.keys());
	return register.exceptions.flatMap((e) => (e.pinned === undefined ? [] : pinnedJoinProblems(e, e.pinned, register.pinnedFolders, scope, (p) => texts.get(p), today)));
}

/** The way out for a baseline item that does not name its approved record (Design F §6, "How each red clears": 3 or 7's BASE-001 item); the CONTROL's clause 3 and F-8 name it too. */
export const BASELINE_ITEM_WAY = `put the item back as the commit that holds it has it, then ${EXCEPTIONS_COMMAND}`;

/**
 * A baseline's join (S4; Design F §9): its file holds the baseline's form (§4), and the record the item names,
 * `record`, is the file's `approved.record`. Pure, over the item and the files: the CONTROL alone computes the approved
 * record from history (§6.3), and runs this join for its clause 7 ("BASE-001 names this file and its record"), over the
 * register as the work tree holds it, so an item it is handed may lack its record: the join names that too.
 */
export function baselineRecordProblems(item: BaselineItem, read: (path: string) => string | undefined): string[] {
	const text = read(item.file);
	if (text === undefined) return [`${item.id}: its baseline file ${item.file} cannot be read`];
	const parsed = parseBaselineFile(text);
	if (parsed.baseline === undefined) return parsed.problems.map((p) => `${item.id}: ${p}`);
	const approved = parsed.baseline.approved;
	const named = item.record === undefined ? 'no record' : `the record ${item.record}`;
	if (approved === null) return [`${item.id}: it names ${named}, and its baseline file approves none (its approved block is null): the check's APPROVED red names why`];
	if (item.record !== approved.record) return [`${item.id}: it names ${named}, and its baseline file's approved record is ${approved.record}: ${BASELINE_ITEM_WAY}`];
	return [];
}

/** Each declared pin's words must still be in the test that pins the folder. `read` gives a file's text, or undefined. */
export function pinProblems(folders: readonly PinnedFolder[], read: (path: string) => string | undefined): string[] {
	const out: string[] = [];
	for (const f of folders) {
		const text = read(f.pinnedBy);
		if (text === undefined) out.push(`${f.folder}: ${f.pinnedBy}, the test said to pin it, cannot be read`);
		else if (!text.includes(f.pin)) out.push(`${f.folder}: ${f.pinnedBy} no longer holds the words "${f.pin}"`);
	}
	return out;
}

/**
 * Whether a date (`YYYY-MM-DD`) has passed on `today`: it is before the day. One function for --check's notes, S5's
 * join and the sweep's EXPIRED (Design F §5.3: S5's reading, an expiry date before the sweep's date).
 */
export function hasPassed(date: string, today: string): boolean {
	return date < today;
}

/**
 * The dates that have passed on `today` (YYYY-MM-DD): listed by --check as notes, and judged by S4's sweep. The gate
 * reads the day for S5's join alone, where a passing day only takes a pinned entry out (Design F §5.3).
 */
export function passedDates(register: Register, today: string): string[] {
	const out: string[] = [];
	for (const e of [...register.exceptions, ...register.baselines]) {
		if (e.term.expiry !== undefined && hasPassed(e.term.expiry, today)) out.push(`${e.id}: its expiry, ${e.term.expiry}, has passed`);
		if (e.term.review !== undefined && hasPassed(e.term.review, today)) out.push(`${e.id}: its review date, ${e.term.review}, has passed`);
	}
	return out;
}

// ── The page ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** A table cell's text: a `|` would end the cell, so it is written as its HTML entity. */
function cell(s: string): string {
	return s.replaceAll('|', '&#124;');
}

function code(s: string): string {
	return s === '' ? '(none)' : `\`${s}\``;
}

/**
 * A term as S writes it (Design F 8.4, C1): `Temporary: ` and its fields joined by `; `, or `Not temporary` and each
 * field after `; `, then `.`; the fields, each one present, in the order removal condition, review date, expiry.
 */
function termText(t: Term): string {
	const fields = [
		...(t.removal === undefined ? [] : [`removal condition "${t.removal}"`]),
		...(t.review === undefined ? [] : [`review by ${t.review}`]),
		...(t.expiry === undefined ? [] : [`expiry ${t.expiry}`])
	];
	if (t.temporary) return `Temporary: ${fields.join('; ')}.`;
	const each = fields.map((f) => `; ${f}`).join('');
	return `Not temporary${each}.`;
}

/**
 * A code span that holds `s` whatever it holds: fenced by one backtick more than its longest run, and padded by a space
 * at each end when `s` begins or ends with a backtick or a space, since CommonMark takes one space from each end of a
 * span that begins and ends with one, so that the page shows `s` whole.
 */
function codeSpan(s: string): string {
	const fence = '`'.repeat(Math.max(0, ...[...s.matchAll(/`+/g)].map((m) => m[0].length)) + 1);
	const pad = /^[` ]|[` ]$/u.test(s) ? ' ' : '';
	return `${fence}${pad}${s}${pad}${fence}`;
}

function whereText(e: Entry): string {
	if (e.pinned !== undefined) {
		return `${code(e.pinned.path)}, the line ${codeSpan(e.pinned.code)}, ${e.pinned.findings} finding(s), with no marker: a test pins the file's bytes (route (b)).`;
	}
	return (e.locations ?? []).map((l) => `${code(l.path)} (${l.markers} marker(s))`).join(', ');
}

function approver(a: Approval): string {
	return a.kind === 'sponsor' ? 'the sponsor' : 'a delegation the register records';
}

function entrySection(e: Entry): string[] {
	const by = approver(e.approval);
	return [
		`### ${e.id} · ${e.rule.key} (${code(e.rule.eslintName)})`,
		'',
		`- **Finding:** ${e.finding}`,
		`- **Where:** ${whereText(e)}`,
		`- **Why it stays:** ${e.why}`,
		`- **Risk:** ${e.risk}`,
		`- **Compensating controls:** ${e.controls}`,
		`- **Approved by:** ${e.approval.ruling}, a ruling of ${by}.`,
		`- **Owner:** ${e.owner}`,
		`- **Statement:** ${statementOf(e)}`,
		''
	];
}

function baselineSection(b: BaselineItem): string[] {
	return [
		`### ${b.id} · the ${b.kind} baseline`,
		'',
		`- **File:** ${code(b.file)}`,
		`- **Why it is held:** ${b.why}`,
		`- **Risk:** ${b.risk}`,
		`- **Compensating controls:** ${b.controls}`,
		`- **Approved by:** ${b.approval.ruling}, a ruling of ${approver(b.approval)}.`,
		`- **Owner:** ${b.owner}`,
		`- **Statement:** ${statementOf(b)}`,
		''
	];
}

const SHARED_WITH: Readonly<Record<string, string>> = {
	'eslint-core': 'ESLint core',
	'typescript-eslint': 'typescript-eslint',
	both: 'ESLint core and typescript-eslint'
};

function runText(r: ProofRun): string {
	if (r.channel === 'lint') {
		const versions = Object.entries(r.versions ?? {})
			.map(([k, v]) => `${k} ${v}`)
			.join(', ');
		return `| ${r.id} | ${r.date} | lint | ${cell(versions)}; ${cell(r.config ?? '')} | ${r.files} |`;
	}
	const engine = Object.entries(r.engine ?? {})
		.map(([k, v]) => `${k} ${v}`)
		.join(', ');
	const facts = `tree ${r.tree ?? ''}; ${engine}; Node ${r.node ?? ''}; rule set sha256 ${r.ruleSetSha256 ?? ''}; census sha256 ${r.censusSha256 ?? ''}`;
	return `| ${r.id} | ${r.date} | engine | ${cell(facts)} | ${r.files} |`;
}

/** The page, generated from the register: nothing on it is written by hand. */
export function renderPage(register: Register): string {
	const entries = [...register.exceptions].sort((a, b) => (a.id < b.id ? -1 : Number(a.id > b.id)));
	const lines = [
		'# Sonar exceptions — JPWB',
		'',
		`<!-- Generated from ${REGISTER_FILE} by \`${EXCEPTIONS_COMMAND}\`; do not edit by hand. -->`,
		'',
		"The Sonar findings JPWB leaves in place on purpose, each under JAN-ENGC-001 §7.4 and approved by a register ruling that holds its statement in an approval line. The procedure is `docs/operations/sonarqube.md` §8. The source is " +
			`\`${REGISTER_FILE}\`; \`verif/sonar-exceptions.test.ts\` joins it with the markers in the Sonar scope and checks this page against it.`,
		'',
		"Each entry's statement, below, is what its ruling approves: the ruling holds a line of its own that reads `- Approves: ` and the statement, and no later ruling holds a line for its id. A change to what an entry excepts, or to its term, needs a ruling that states the new statement. An entry whose id has left the register is red when it is held again, however it came back (a reused number), until it cites a ruling filed after the id left that approves its line; where the decision register cannot be read at a commit where the id left, it is red whatever it cites, and takes a new id from `bun run sonar:sweep -- --next-id`.",
		'',
		`At a site, a finding left in place carries the marker \`${MARKER_FORM}\`. No other ESLint directive that can turn a rule off is admitted in the Sonar scope, and no comment may start with NOSONAR.`,
		'',
		'## Exceptions',
		'',
		...(entries.length === 0 ? ['No exception is recorded.', ''] : entries.flatMap(entrySection)),
		'## Baselines',
		'',
		'Findings older than the gate, each recognised by its rule and the text of its line, held as counts that may only fall (JAN-SONARCM D-2 and D-4, Appendix D; REG-D-188). Each baseline is one item, with its file; the procedure is `docs/operations/sonarqube.md` §9.',
		'',
		...(register.baselines.length === 0 ? ['No baseline is recorded.', ''] : register.baselines.flatMap(baselineSection)),
		'## Folders whose bytes a test pins',
		'',
		'A finding in these folders cannot take a marker without re-pinning the test, so its entry is `pinned`: located by path, rule and line, and held by the engine baseline (route (b)).',
		'',
		'| Folder | Pinned by | The pin, in the test\'s words |',
		'| --- | --- | --- |',
		...register.pinnedFolders.map((f) => `| ${code(f.folder)} | ${code(f.pinnedBy)} | "${cell(f.pin)}" |`),
		'',
		`## The ${register.sharedNames.names.length} rule names the plugin shares with ESLint core or typescript-eslint`,
		'',
		`${register.sharedNames.$comment} Derived from ${Object.entries(register.sharedNames.derivedFrom)
			.map(([k, v]) => `${k} ${v}`)
			.join(', ')}.`,
		'',
		'| Plugin rule | Sonar key | Languages | Shared with | Effect of a marker naming the shared rule |',
		'| --- | --- | --- | --- | --- |',
		...register.sharedNames.names.map(
			(n) =>
				`| ${code(n.pluginRule)} | ${n.sonarKey} | ${n.languages.join(', ')} | ${n.collidingRules.map(code).join(', ')} (${SHARED_WITH[n.sharedWith] ?? n.sharedWith}) | ${cell(n.effect)} |`
		),
		'',
		'## The marker proof (V-9)',
		'',
		register.markerProof.$comment,
		'',
		'| Case | Marker | Engine | Lint | Runs |',
		'| --- | --- | --- | --- | --- |',
		...register.markerProof.cases.map(
			(c) => `| ${cell(c.what)} | ${code(cell(c.marker))} | ${cell(c.engine)} | ${cell(c.lint)} | ${c.runs.join(', ')} |`
		),
		'',
		'### The runs',
		'',
		'| Run | Date | Channel | Configuration | Files |',
		'| --- | --- | --- | --- | --- |',
		...register.markerProof.runs.map(runText),
		''
	];
	return lines.join('\n');
}

/** The committed page against what the register generates. */
export function pageDrift(committedPage: string | undefined, register: Register): string[] {
	if (committedPage === renderPage(register)) return [];
	return [`${PAGE_FILE} is not what ${REGISTER_FILE} generates: run \`${EXCEPTIONS_COMMAND}\` and commit the result`];
}

// ── The tree ─────────────────────────────────────────────────────────────────────────────────────────────────────

export interface Inputs {
	readonly registerText: string;
	readonly ruleKeys: ReadonlySet<string>;
	readonly rulingsText: string;
	readonly pageText: string | undefined;
}

function readOptional(path: string): string | undefined {
	try {
		return readFileSync(path, 'utf8');
	} catch {
		return undefined;
	}
}

/** The register, the rule set's keys, the decision register and the page, read from a checkout. Throws if one of the first three is unreadable. */
export function readInputs(root: string): Inputs {
	const rules = JSON.parse(readFileSync(join(root, RULE_SET_FILE), 'utf8')) as { rules: string[] };
	return {
		registerText: readFileSync(join(root, REGISTER_FILE), 'utf8'),
		ruleKeys: new Set(rules.rules),
		rulingsText: readFileSync(join(root, RULINGS_FILE), 'utf8'),
		pageText: readOptional(join(root, PAGE_FILE))
	};
}

/** The register parsed and its form checked; `register` only when the form holds. */
export function parseRegister(text: string, ruleKeys: ReadonlySet<string>): { register?: Register; problems: string[] } {
	let json: unknown;
	try {
		json = JSON.parse(text);
	} catch (e) {
		return { problems: [`${REGISTER_FILE} is not JSON: ${(e as Error).message}`] };
	}
	const problems = registerProblems(json, ruleKeys);
	return problems.length === 0 ? { register: json as Register, problems } : { problems };
}

/**
 * What every check reads: the register as parsed, the rule set's keys, the decision register, the scope's files, a
 * reader for the tests that pin folders, the committed page, and the day the join is given (`YYYY-MM-DD`: the clock's
 * UTC day, computed once per run; Design F §5.3).
 */
export interface CheckInputs {
	readonly registerJson: unknown;
	readonly ruleKeys: ReadonlySet<string>;
	readonly rulingsText: string;
	readonly files: readonly ScopeFile[];
	readonly read: (path: string) => string | undefined;
	readonly pageText: string | undefined;
	readonly today: string;
}

/** The column, from 1, of the `&` of each numeric character reference `line` holds whole, as written, that shows code point `p`: `SHOWN` run over the line, left to right as CommonMark reads it, each reference's code point `referenceShown`'s. */
function referenceColumns(line: string, p: number): number[] {
	return [...line.matchAll(SHOWN)].filter((m) => m[1] === undefined && referenceShown(m[2], m[3]) === p).map((m) => m.index + 1);
}

/** Where a line holds whole the references to a code point, as the refusal's red says it: `at column 3`, `at columns 3 and 22`, or, where it holds none whole, `not whole as written`. */
function columnsWhere(columns: readonly number[]): string {
	if (columns.length === 0) return 'not whole as written';
	return `at ${columns.length === 1 ? 'column' : 'columns'} ${core.listedNames(columns.map(String))}`;
}

/**
 * The refusal's red, but for its place, for the code points `shown`, of one kind, `why` its words, that a reading's
 * resolution of the references in `line` shows (Design F 8.8, its references; the lead's answers-36, 3): each code
 * point, with where the line holds a reference to it whole (`columnsWhere`).
 */
function referenceRed(line: string, shown: readonly number[], why: (one: boolean) => string): string {
	const named = shown.map((p) => ({ name: uPlus(String.fromCodePoint(p)), columns: referenceColumns(line, p) }));
	const first = named[0];
	if (named.length > 1 || first === undefined) {
		const list = core.listedNames(named.map((n) => `${n.name} (${columnsWhere(n.columns)})`));
		return `holds character references that a reading of the line shows as ${list}, ${why(false)}: write the line without them`;
	}
	const several = first.columns.length > 1;
	const where = first.columns.length === 0 ? `, ${columnsWhere(first.columns)},` : ` ${columnsWhere(first.columns)}`;
	return `holds ${several ? 'character references' : 'a character reference'}${where} that a reading of the line shows as ${first.name}, ${why(true)}: write the line without ${several ? 'them' : 'it'}`;
}

/**
 * What the first resolution of references that a reading of THE NET or C3 makes of `line` shows of what the refusal
 * refuses (`ShownMisread`), or none: every reading of the line, as the checks make them (`netReadsOf`, `statusTextsOf`),
 * so that the refusal reads every resolution they make, and none they do not. Any other error is thrown on.
 */
function shownMisreadOf(line: string): ShownMisread | undefined {
	try {
		netReadsOf(line);
		statusTextsOf(line);
	} catch (e) {
		if (e instanceof ShownMisread) return e;
		throw e;
	}
	return undefined;
}

/**
 * A decision register's line's reds by the refusal, but for their place (Design F 8.8, THE DECISION REGISTER'S LINES):
 * as written, one for each kind it holds (`refusedWords`); where it holds neither, one for each kind that the first
 * resolution of references a reading makes of it shows (`shownMisreadOf`), the units' first; none where neither does.
 */
function lineReds(line: string): string[] {
	const written = refusedWords(line, 'column');
	if (written.length > 0) return written.map((w) => `${w.holds}: write the line without ${w.it}`);
	const shown = shownMisreadOf(line);
	if (shown === undefined) return [];
	return [
		...(shown.units.length === 0 ? [] : [referenceRed(line, shown.units, core.bunMisreadWhy)]),
		...(shown.points.length === 0 ? [] : [referenceRed(line, shown.points, core.bunFoldedWhy)])
	];
}

/**
 * The decision register's lines the refusal refuses (Design F 8.8, THE DECISION REGISTER'S LINES; Appendix P: Bun reads
 * a pair as one, reader (1), and Bun's Unicode data), each read before any other reading of the text (`lineReds`): as
 * written, by code units and code points, and in every resolution of its references that a reading makes. Each such
 * line's reds; and the text every other reading is given, each such line empty and the lines joined by LF, so that
 * each line keeps its number (§2's splitter splits the join as it split the text), or the text as written where no
 * line is refused.
 */
function misreadLines(text: string): { readonly reds: readonly string[]; readonly text: string } {
	const reds: string[] = [];
	const lines = core.splitLines(text).map((line, i) => {
		const found = lineReds(line);
		for (const red of found) reds.push(`${RULINGS_FILE}:${i + 1} ${red}`);
		return found.length === 0 ? line : '';
	});
	return reds.length === 0 ? { reds, text } : { reds, text: lines.join('\n') };
}

/** Every check, pure: the register's form first (nothing else is judged on a register whose form fails), then the decision register's lines (version 8.6; since version 8.8, first, each line that holds, as written or as a reading's resolution of its references shows it, a unit Bun reads with the next as one or a code point whose folds Bun's Unicode data and Node's give differently, red, which every other reading then reads as an empty line: `misreadLines`), the rulings, the declared pins, the scan and its join on the day, and the page. */
export function problemsOf(c: CheckInputs): string[] {
	const form = registerProblems(c.registerJson, c.ruleKeys);
	if (form.length > 0) return form;
	const register = c.registerJson as Register;
	const lines = misreadLines(c.rulingsText);
	const decisions = decisionRegisterOf(lines.text);
	const scan = scanScope(c.files);
	return [
		...lines.reds,
		...controlProblems(lines.text),
		...register.exceptions.flatMap((e) => approvalProblems(e, decisions)),
		...register.baselines.flatMap((b) => [...approvalProblems(b, decisions), ...baselineRecordProblems(b, c.read)]),
		...pinProblems(register.pinnedFolders, c.read),
		...scan.problems,
		...joinProblems(register, scan.markers, c.files, c.today),
		...pageDrift(c.pageText, register)
	];
}

/** Every check on a checkout, on `today` (`YYYY-MM-DD`), its scope computed as S1's census computes it. */
export function checkTree(root: string, inputs: Inputs, today: string): string[] {
	let registerJson: unknown;
	try {
		registerJson = JSON.parse(inputs.registerText);
	} catch (e) {
		return [`${REGISTER_FILE} is not JSON: ${(e as Error).message}`];
	}
	return problemsOf({
		registerJson,
		ruleKeys: inputs.ruleKeys,
		rulingsText: inputs.rulingsText,
		files: freshCensus(root).files.map((path) => ({ path, text: readFileSync(join(root, path), 'utf8') })),
		read: (p) => readOptional(join(root, p)),
		pageText: inputs.pageText,
		today
	});
}

/** The command. `now` is the clock, read once by --check for the day its join and its notes are given (a test's seam). */
export function main(argv: readonly string[], out: (s: string) => void, err: (s: string) => void, now: () => Date = () => new Date()): number {
	const rootArg = argv.find((a) => a.startsWith('--root='));
	const root = rootArg === undefined ? JPWB_ROOT : rootArg.slice('--root='.length);
	let inputs: Inputs;
	try {
		inputs = readInputs(root);
	} catch (e) {
		err(`sonar:exceptions — an input could not be read: ${(e as Error).message}\n`);
		return 2;
	}
	if (argv.includes('--check')) {
		const today = now().toISOString().slice(0, 10);
		const problems = checkTree(root, inputs, today);
		for (const p of problems) err(`${p}\n`);
		const parsed = parseRegister(inputs.registerText, inputs.ruleKeys);
		for (const n of parsed.register === undefined ? [] : passedDates(parsed.register, today)) out(`note: ${n}\n`);
		if (problems.length > 0) return 1;
		out(`sonar:exceptions --check — every check holds (${parsed.register?.exceptions.length ?? 0} exception(s)).\n`);
		return 0;
	}
	const parsed = parseRegister(inputs.registerText, inputs.ruleKeys);
	if (parsed.register === undefined) {
		for (const p of parsed.problems) err(`${p}\n`);
		return 1;
	}
	const page = renderPage(parsed.register);
	if (page === inputs.pageText) {
		out(`sonar:exceptions — ${PAGE_FILE} is current.\n`);
		return 0;
	}
	writeFileSync(join(root, PAGE_FILE), page);
	out(`sonar:exceptions — wrote ${PAGE_FILE}.\n`);
	return 0;
}

if (import.meta.main) process.exit(main(process.argv.slice(2), (s) => process.stdout.write(s), (s) => process.stderr.write(s)));
