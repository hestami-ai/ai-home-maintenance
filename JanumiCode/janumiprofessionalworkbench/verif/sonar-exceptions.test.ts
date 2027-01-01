/**
 * The Sonar exceptions register's committed checks (JAN-SONARCM D-5; roadmap S5): the register and JAN-ENGC-001 §7.4's
 * fields; the approval against the decision register (V-8's first two limbs, J6); the join between markers and
 * entries (V-8's last two); the directives the Sonar scope admits; the NOSONAR census (V-10); the declared pins
 * (route (b)); the comment reader; the generated page; V-9's lint channel, run live on JPWB's own configuration; and
 * V-9's record. Each predicted red is a fixture that fails alone, with its own message, while every other check
 * passes; the real tree passes first. The engine's runs are one-off proofs, recorded in the register, not tests here.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ESLint } from 'eslint';
import ts from 'typescript';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { BASELINE_FILE } from '../scripts/sonar/baseline.js';
import {
	baselineItemProblems,
	baselineRecordProblems,
	checkTree,
	commentsOf,
	entryProblems,
	isDate,
	isNoSonar,
	main,
	MARKER_FORM,
	pageDrift,
	PAGE_FILE,
	passedDates,
	problemsOf,
	readInputs,
	registerProblems,
	REGISTER_FILE,
	renderPage,
	RULE_SET_FILE,
	RULINGS_FILE,
	rulingsOf,
	rulingTextProblems,
	statementOf,
	type BaselineItem,
	type Entry,
	type ProofRun,
	type Register,
	type SourceComment
} from '../scripts/sonar/exceptions.js';
import { pairsReadAsOne, type PairsRead } from './bun-pairs.js';
import { generalCategoryRuns, pinDifferences, summarize, withCategory, type CategorySummary } from './unicode-categories.js';
import { censusDifferences, censusOf, reachedOperations, type Held, type Reader } from './unicode-census.js';
import {
	asRanges,
	caseGroups,
	caseMapFinding,
	codePointsOf,
	foldData,
	foldedSet,
	rangeWriters,
	readerDifferences,
	readerSets,
	setDifferences,
	type FoldData,
	type ReaderSets,
	type ReaderSpec
} from './unicode-folds.js';

type Core = typeof import('../scripts/sonar/runner-core.cjs');

/** What each test and hook here may take, as the records tests' fixture gives theirs and for its reasons (`verif/sonar-records-fixture.ts`): many of these run a Bun of their own. */
vi.setConfig({ testTimeout: 240_000, hookTimeout: 240_000 });
/**
 * What each of the two tests that run every check on this checkout may take. Most of their time reads the decision
 * register, which every ruling lengthens: under coverage, on a machine at full load, the first took 107 s on 2026-12-24.
 */
const THIS_CHECKOUT_MS = 480_000;

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const core = createRequire(import.meta.url)('../scripts/sonar/runner-core.cjs') as Core;
const read = (rel: string): string => readFileSync(join(ROOT, rel), 'utf8');

function exceptionsSource(): ts.SourceFile {
	const file = 'scripts/sonar/exceptions.ts';
	return ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
}

it("8.8 JOIN START MARKUP — joined starts inherit the line's markup and clear only the fence flag", () => {
	const source = exceptionsSource();
	const walker = source.statements.filter(ts.isFunctionDeclaration).find((fn) => fn.name?.text === 'joinWalker');
	const markup = walker?.body?.statements
		.filter(ts.isVariableStatement)
		.flatMap((statement) => statement.declarationList.declarations)
		.find((declaration) => declaration.name.getText(source) === 'at')?.initializer;
	const properties = markup && ts.isObjectLiteralExpression(markup) ? markup.properties : [];
	const [inherited, fence] = properties;
	expect(properties, 'the joined start inherits markup and overrides one property').toHaveLength(2);
	expect(inherited && ts.isSpreadAssignment(inherited) ? inherited.expression.getText(source) : undefined).toBe('m');
	expect(fence && ts.isPropertyAssignment(fence) ? [fence.name.getText(source), fence.initializer.kind] : undefined).toEqual([
		'fence',
		ts.SyntaxKind.FalseKeyword
	]);
});

it('8.8 LIST MARKER PREFIX — a numbered marker needs a valid separator before a leaf', () => {
	const source = exceptionsSource();
	const marker = source.statements
		.filter(ts.isVariableStatement)
		.flatMap((statement) => statement.declarationList.declarations)
		.find((declaration) => declaration.name.getText(source) === 'LIST_MARKERS')?.initializer;
	if (!marker || !ts.isTaggedTemplateExpression(marker) || marker.tag.getText(source) !== 'String.raw' || !ts.isNoSubstitutionTemplateLiteral(marker.template)) {
		throw new Error('LIST_MARKERS must be a raw template with no substitutions');
	}
	const prefix = marker.template.getText(source).slice(1, -1);
	const leaf = new RegExp(`^${prefix} {0,3}leaf$`, 'u');
	expect(leaf.test('1. leaf'), 'a numbered marker with one separating space').toBe(true);
	expect(leaf.test('1.     leaf'), 'five spaces are not a valid list separator').toBe(false);
});

const scratch: string[] = [];
function tempDir(label: string): string {
	const d = mkdtempSync(join(tmpdir(), `jpwb-sonar-exceptions-${label}-`));
	scratch.push(d);
	return d;
}
afterAll(() => {
	for (const d of scratch) rmSync(d, { recursive: true, force: true });
});

/**
 * The global configuration the tests' own fixture git reads here (`checkout`'s), never the tooling's: an empty file in
 * this file's scratch folder, with no system configuration (GIT_CONFIG_NOSYSTEM), so that a key the user's global or
 * system file sets (init.templateDir to a template whose info/exclude ignores *.json, measured: both (n) tests were red
 * under it) reaches no fixture. The tooling's own calls read the user's configuration (F:L897).
 */
const OWN_GIT_CONFIG = join(tempDir('gitconfig'), 'empty.gitconfig');
writeFileSync(OWN_GIT_CONFIG, '');

function put(dir: string, rel: string, text: string): void {
	mkdirSync(dirname(join(dir, rel)), { recursive: true });
	writeFileSync(join(dir, rel), text);
}

// ── The fixture: a register, a decision register, the scope's files and a pinning test that pass every check ──────

type Json = Record<string, unknown>;

const RULE_KEYS: ReadonlySet<string> = new Set(['typescript:S3776', 'typescript:S6582']);
const PIN = 'An edit to any file of the reference changes this digest';
const PIN_TEST = 'verif/pin.test.ts';
const PINNED_FILE = 'verif/fixtures/phase7/reference/src/options.js';
/** The line EXC-002 pins, as its file reads it: a pinned entry names its file, its rule and its line (Design F §5.3). */
const PINNED_CODE = 'export const options = {};';
const RULINGS_PATH = 'docs/canon/JPWB-REG-005 Decision and Divergence Register.md';
/** The day the fixture's checks are given: the clock's UTC day, passed in, before any term the fixture holds has run out. */
const DAY = '2026-11-18';
/** A backslash, built, so that no sample path here is written as a machine path. */
const BACKSLASH = String.fromCodePoint(92);

/**
 * The statements of the fixture's entries (Design F 8.4, §9's S5 bullet: C1, C5), written out here, never computed by
 * the module's `statementOf`, so that a mutant of it reddens the tests that read them.
 */
const S1 = 'EXC-001 typescript:S3776 (`sonarjs/cognitive-complexity`) at `scripts/a.ts` (1); Not temporary.';
const S2 =
	'EXC-002 typescript:S3776 (`sonarjs/cognitive-complexity`) pinned at `verif/fixtures/phase7/reference/src/options.js`, line `export const options = {};` (1); Temporary: review by 2027-01-01.';
const S3 =
	'EXC-003 typescript:S6582 (`@typescript-eslint/prefer-optional-chain`) at `scripts/b.ts` (2); Temporary: removal condition "when the parser of record accepts the chain"; expiry 2027-06-30.';
const SB = 'BASE-001 SonarJS engine baseline `verif/floors/sonar-engine.baseline.json`; Not temporary.';
/** EXC-002's statement with an expiry on 2026-12-01 for its term: the JOIN DAY and (n) tests' entry, under REG-D-900. */
const S2_DEC = 'EXC-002 typescript:S3776 (`sonarjs/cognitive-complexity`) pinned at `verif/fixtures/phase7/reference/src/options.js`, line `export const options = {};` (1); Temporary: expiry 2026-12-01.';
/** An approval line (C2): `- Approves: ` and the statement, at column 0, a line of its own. */
const approves = (s: string): string => `- Approves: ${s}`;
/** The one live Status each fixture ruling holds (C3). */
const STATUS = '**Status:** RULED.';

/** The fixture's decision register: each ruling with its one live Status, and the approval line of each entry it approves. */
const RULINGS = [
	'# A decision register (a fixture)',
	'',
	'## Rulings',
	'',
	'### REG-D-990 — SPONSOR RULING: the first exceptions',
	'',
	'EXC-001 and EXC-002 are approved, each for the reason its entry gives; and BASE-001, the engine baseline.',
	'',
	approves(S1),
	approves(S2),
	approves(SB),
	'',
	STATUS,
	'',
	'### REG-D-991 — SPONSOR RULING: the lead may approve exceptions',
	'',
	'A delegation, recorded.',
	'',
	STATUS,
	'',
	'### REG-D-992 — DELEGATED (`REG-D-991`): an exception approved under the delegation',
	'',
	'EXC-003 is approved under REG-D-991, until its expiry, 2027-06-30.',
	'',
	approves(S3),
	'',
	STATUS,
	'',
	"### REG-D-993 — DECISION: a lead's own decision",
	'',
	'It names EXC-001, EXC-003 and BASE-001.',
	'',
	STATUS,
	'',
	'### ~~REG-D-994~~ — SPONSOR RULING: struck',
	'',
	'It names EXC-001.',
	'',
	STATUS,
	'',
	'### REG-D-995 — DELEGATED (`REG-D-993`): a delegation that rests on a decision',
	'',
	'It names EXC-003 and 2027-06-30.',
	'',
	STATUS,
	'',
	'### REG-D-996 — DELEGATED: no delegation named',
	'',
	'It names EXC-003 and 2027-06-30.',
	'',
	STATUS,
	'',
	'### REG-D-997 — SPONSOR RULING: about something else',
	'',
	'It names EXC-0010 and XEXC-001, and nothing more.',
	'',
	STATUS,
	'',
	'### REG-D-998 — DELEGATED (`REG-D-999`): a delegation the register does not hold',
	'',
	'It names EXC-003 and 2027-06-30.',
	'',
	STATUS,
	'',
	'### REG-D-900 — SPONSOR RULING: the first term of two exceptions',
	'',
	'EXC-001 and EXC-002 are approved until 2026-12-01.',
	'',
	STATUS,
	'',
	'### REG-D-901 — SPONSOR RULING: the two exceptions renewed',
	'',
	'EXC-001 and EXC-002 are renewed until 2027-06-01.',
	'',
	STATUS,
	''
].join('\n');

function baseEntry(id: string, more: Json): Json {
	return {
		id,
		tool: 'SonarJS',
		rule: { key: 'typescript:S3776', eslintName: 'sonarjs/cognitive-complexity' },
		finding: 'Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed.',
		why: 'The table reads as one decision; split, it reads as three.',
		risk: 'A later branch is added without a review of the whole.',
		controls: 'Each row of the table has its own test.',
		approval: { ruling: 'REG-D-990', kind: 'sponsor' },
		owner: 'the toolchain session',
		term: { temporary: false },
		...more
	};
}

function baseRegister(): Json {
	return {
		schema: 'jpwb-sonar-exceptions/1',
		$comment: 'A fixture.',
		exceptions: [
			baseEntry('EXC-001', { locations: [{ path: 'scripts/a.ts', markers: 1 }] }),
			baseEntry('EXC-002', {
				pinned: { path: PINNED_FILE, code: PINNED_CODE, findings: 1 },
				why: "A test pins the file's bytes.",
				term: { temporary: true, review: '2027-01-01' }
			}),
			baseEntry('EXC-003', {
				rule: { key: 'typescript:S6582', eslintName: '@typescript-eslint/prefer-optional-chain' },
				finding: "Prefer using an optional chain expression instead, as it's more concise and easier to read.",
				locations: [{ path: 'scripts/b.ts', markers: 2 }],
				approval: { ruling: 'REG-D-992', kind: 'delegated' },
				term: { temporary: true, removal: 'when the parser of record accepts the chain', expiry: '2027-06-30' }
			})
		],
		baselines: [],
		pinnedFolders: [{ folder: 'verif/fixtures/phase7/reference/', pinnedBy: PIN_TEST, pin: PIN }],
		sharedNames: { $comment: 'A fixture.', derivedFrom: {}, names: [] },
		markerProof: { $comment: 'A fixture.', runs: [], cases: [] }
	};
}

function baseSources(): Record<string, string> {
	return {
		'scripts/a.ts': [
			'// eslint-disable-next-line sonarjs/cognitive-complexity -- EXC-001 the table reads as one decision',
			'export function a(): number {',
			'\treturn 1;',
			'}',
			''
		].join('\n'),
		'scripts/b.ts': [
			'export function b(x?: { y?: { z: number } }): number | undefined {',
			'\t// eslint-disable-next-line @typescript-eslint/prefer-optional-chain -- EXC-003 the parser of record',
			'\tconst first = x && x.y && x.y.z;',
			'\t// eslint-disable-next-line @typescript-eslint/prefer-optional-chain -- EXC-003 the same, again',
			'\treturn first ?? (x && x.y && x.y.z);',
			'}',
			''
		].join('\n'),
		'scripts/c.ts': [
			'// Text that only looks like a directive, or like NOSONAR, is not one: none of these is a comment.',
			"export const s = '// eslint-disable-next-line no-console -- EXC-009 a string';",
			'export const t = `/* eslint-disable */ ${s} // NOSONAR`;',
			'export const r = /[//]NOSONAR/;',
			'// A comment may mention NOSONAR later in its text, and a line comment may say eslint-disable: neither counts.',
			'// eslint-disable no-console',
			'/* eslint-env node */',
			'/* global window */',
			'/** eslint-disable */',
			''
		].join('\n'),
		[PINNED_FILE]: `${PINNED_CODE}\n`
	};
}

interface Fixture {
	register: Json;
	sources: Record<string, string>;
	rulings: string;
	pins: Record<string, string>;
}

function fixture(): Fixture {
	return { register: baseRegister(), sources: baseSources(), rulings: RULINGS, pins: { [PIN_TEST]: `// ⚠ ${PIN}; it is re-pinned deliberately.\n` } };
}

function entry(f: Fixture, i: number): Json {
	return (f.register.exceptions as Json[])[i]!;
}

/** The id an approval line (`- Approves: <id> `) or a withdrawal line (`- Withdraws: <id>.`) is for; none for any other line. */
function lineIdOf(line: string): string | undefined {
	return /^- Approves: (\S+) /u.exec(line)?.[1] ?? /^- Withdraws: (\S+)\.$/u.exec(line)?.[1];
}

/** `line` put into `ruling`'s text after its heading's blank line, taking nothing out: THE LATEST DECIDES reads every ruling. */
function addApproval(f: Fixture, ruling: string, line: string): void {
	const lines = f.rulings.split('\n');
	const at = lines.findIndex((l) => l.startsWith(`### ${ruling} — `) || l.startsWith(`### ~~${ruling}~~ — `));
	expect(at, `the fixture's decision register holds ${ruling}`).toBeGreaterThanOrEqual(0);
	lines.splice(at + 2, 0, line, '');
	f.rulings = lines.join('\n');
}

/** Every line for `line`'s id taken out of every ruling, then `line` put into `ruling`: an entry that cites another ruling moves its line there. */
function approveIn(f: Fixture, ruling: string, line: string): void {
	const id = lineIdOf(line);
	expect(id, `an approval or a withdrawal line: ${line}`).toBeDefined();
	f.rulings = f.rulings
		.split('\n')
		.filter((l) => lineIdOf(l) !== id)
		.join('\n');
	addApproval(f, ruling, line);
}

/** The 1-based lines of the fixture's decision register that read exactly `line`. */
function linesOf(f: Fixture, line: string): number[] {
	return f.rulings.split('\n').flatMap((l, i) => (l === line ? [i + 1] : []));
}

/** Every line of the fixture's decision register that reads exactly `line`, taken out. */
function dropLine(f: Fixture, line: string): void {
	f.rulings = f.rulings
		.split('\n')
		.filter((l) => l !== line)
		.join('\n');
}

/** A ruling added at the end of the fixture's decision register: its heading (`id` struck as `~~REG-D-nnn~~`), `body`'s lines, and its one live Status. */
function addRuling(f: Fixture, id: string, body: readonly string[], title = 'SPONSOR RULING: a later ruling'): void {
	f.rulings = `${f.rulings}\n### ${id} — ${title}\n\n${body.join('\n')}\n\n${STATUS}\n`;
}

/** `lines` put at the end of `ruling`'s text, before the next heading of any level. */
function appendToRuling(f: Fixture, ruling: string, lines: readonly string[]): void {
	const all = f.rulings.split('\n');
	const at = all.findIndex((l) => l.startsWith(`### ${ruling} — `) || l.startsWith(`### ~~${ruling}~~ — `));
	expect(at, `the fixture's decision register holds ${ruling}`).toBeGreaterThanOrEqual(0);
	const next = all.findIndex((l, i) => i > at && /^#{1,6} /u.test(l));
	all.splice(next < 0 ? all.length : next, 0, ...lines, '');
	f.rulings = all.join('\n');
}

/** What the approval check says of a changed statement: the lead's words for a term (R4-2), the toolchain session's for what an entry excepts (answers-8, Q4). */
const CHANGED = {
	excepts: 'what it excepts changed (its rule, its files or their counts): a change needs a ruling that states it',
	term: 'the term changed: a change of term needs a ruling that states it'
} as const;

/** Why a ruling's text cannot approve (C3), as the reds say it. */
const CANNOT = {
	fence: 'its text holds a fence',
	html: 'its text holds a line that starts with <',
	setext: 'its text holds a setext underline: put a blank line before a line of - or =',
	strikes: 'a line of its text holds strikes that do not pair: write "about", never a lone ~',
	status: (k: number): string => `it holds ${k} live Statuses, not one`,
	word: (w: string): string => `its Status names ${w}`
} as const;

/**
 * The approval check's reds (Design F 8.4, §9's S5 bullet: C2 to C5 and THE LATEST DECIDES), spelled out here, never
 * imported: `id` the entry's, `r` the ruling it cites, `l` the ruling that holds the line, `s` the entry's statement and
 * `x` the line's, `n` and `m` lines of the decision register, from 1. The eight that print a line's form (noLine,
 * struck, mistyped, outside, heading, withdrawn, changed and formless) print it inside a sentence of their own, never
 * at the start of a line, so that a red quoted whole into a ruling is no approval line; the others print none.
 */
const SAYS = {
	noLine: (id: string, r: string, s: string): string =>
		`${id}: ${r} holds no approval line for ${id}; the line that approves it, alone on a line of a ruling, is: - Approves: ${s}`,
	struck: (id: string, r: string, s: string): string =>
		`${id}: ${r}'s line for ${id} is struck, so it approves nothing; the line that approves it is: - Approves: ${s}`,
	mistyped: (id: string, l: string, n: number, s: string): string =>
		`${id}: ${l}'s line ${n} reads as an approval or a withdrawal for ${id} but is not in its form: an approval is - Approves: ${s}, and a withdrawal is - Withdraws: ${id}.`,
	/** Version 8.5 (the lead's ruling R3): a mistyped line that is another id's approval or struck line says how to fix it. */
	alsoNames: (other: string, kind: 'approval' | 'struck', id: string): string =>
		` It is ${other}'s ${kind} line and names ${id} too: write ${id}'s line on its own, or rephrase the removal condition so that it names no id.`,
	/** Version 8.5 (the lead's ruling Q2): a line outside every ruling's text, `where` its heading or none. */
	outside: (id: string, n: number, where: string, s: string): string =>
		`${id}: line ${n} stands outside every ruling's text (${where}) and reads as an approval or a withdrawal for ${id}: only a line of a ruling's text approves or withdraws; an approval is - Approves: ${s}, and a withdrawal is - Withdraws: ${id}.`,
	/** Version 8.8 (the lead's answers-25): line `n`, a heading that reads as an approval or a withdrawal for `id`, stands outside every ruling's text, since a heading ends a ruling's text. */
	heading: (id: string, n: number, s: string): string =>
		`${id}: line ${n} is a heading, so it stands outside every ruling's text (a heading ends a ruling's text), and the page shows there the words of an approval or a withdrawal for ${id}: a heading approves and withdraws nothing; write the act inside a ruling's text, alone on its line and in its form: an approval is - Approves: ${s}, and a withdrawal is - Withdraws: ${id}.`,
	under: (h: number, heading: string): string => `under the heading at line ${h}, \`${heading}\``,
	beforeAny: 'before any heading',
	twoLines: (id: string, l: string, n: number, m: number): string => `${id}: ${l} holds two lines for ${id} (lines ${n} and ${m}): a ruling states one`,
	later: (id: string, r: string, l: string): string =>
		`${id}: ${l} holds a later line for ${id} than ${r}, and the latest line decides: cite ${l}, or approve the entry in a later ruling`,
	withdrawn: (id: string, l: string, s: string): string => `${id}: ${l} withdraws ${id}; only a later ruling can approve it again, by the line: - Approves: ${s}`,
	changed: (id: string, r: string, x: string, s: string, what: readonly (keyof typeof CHANGED)[], clauses: readonly string[]): string =>
		`${id}: ${what.map((w) => CHANGED[w]).join('; ')}; what differs: ${clauses.join('; ')} (${r} states: - Approves: ${x}; the entry now states: - Approves: ${s})`,
	formless: (id: string, r: string, x: string, s: string): string =>
		`${id}: ${r}'s line for ${id} is not in a statement's form, so it approves nothing (${r} states: - Approves: ${x}; the entry now states: - Approves: ${s})`,
	marker: (id: string, l: string, n: number, m: number): string =>
		`${id}: ${l}'s line ${n} for ${id} stands after the dated marker at line ${m} and renumbers no line before it: a marker cannot approve a new statement`,
	cannot: (id: string, r: string, why: string, n: number): string => `${id}: ${r} cannot approve it: ${why} (${RULINGS_PATH}:${n})`,
	through: (id: string, r: string, d: string, why: string, n: number): string =>
		`${id}: ${r} rests on the delegation ${d}, which cannot approve it: ${why} (${RULINGS_PATH}:${n})`,
	duplicate: (id: string, r: string, n: number, m: number): string =>
		`${id}: ${r} is held under two headings (${RULINGS_PATH}:${n} and :${m}): the approval check cannot tell which is the ruling`,
	/** Version 8.6 (the lead's answers-18, 4 (a)): line `n` of the decision register holds the bidirectional controls `held`, each `U+` and its code point, in the order the line first holds them. */
	bidi: (n: number, held: readonly string[]): string =>
		`${RULINGS_PATH}:${n} holds ${held.length === 1 ? `a bidirectional control (${held[0] ?? ''})` : `bidirectional controls (${held.slice(0, -1).join(', ')} and ${held.at(-1) ?? ''})`}, which can make the page show the line's characters in another order than they are written: take ${held.length === 1 ? 'it' : 'them'} out`
} as const;

/** The removal condition's rule (Design F 8.4, C1's ITS FORM), as its red says it, and the red for a path or a pinned line. */
const REMOVAL_RULE =
	'a removal condition is one line, in Unicode NFC, that the page shows as written, so it holds no control or format character, no space but single plain spaces, no emoji shortcode, and none of " \\ < > ` ~ | & [ ] * _ $';
const removalRed = (id: string, what: string): string => `${id}: "term.removal" holds ${what}: ${REMOVAL_RULE}`;
const placeRed = (id: string, field: string, what: string): string =>
	`${id}: "${field}" holds ${what}: a path or a pinned line holds no format character, and a pinned line no control character`;

/** Appends one line to a file of the scope (a new file when absent) and returns its 1-based line number. */
function addLine(f: Fixture, path: string, line: string): number {
	const text = f.sources[path] ?? '';
	const n = text.split('\n').length;
	f.sources[path] = `${text}${line}\n`;
	return n;
}

/** `f`'s value, its not throwing asserted first under `what`, so that a throw fails the test by that assertion's own words. */
function noThrow<T>(what: string, f: () => T): T {
	let out: { readonly value: T } | undefined;
	expect(() => {
		out = { value: f() };
	}, what).not.toThrow();
	return (out as { readonly value: T }).value;
}

/** Every check on a fixture, on a day, as `checkTree` runs them on a checkout; the page is always the fixture's own. */
function problems(f: Fixture, today: string = DAY): string[] {
	let pageText: string | undefined;
	try {
		pageText = renderPage(f.register as unknown as Register);
	} catch {
		pageText = undefined;
	}
	return problemsOf({
		registerJson: f.register,
		ruleKeys: RULE_KEYS,
		rulingsText: f.rulings,
		files: Object.entries(f.sources).map(([path, text]) => ({ path, text })),
		read: (p) => f.pins[p],
		pageText,
		today
	});
}

/**
 * The script `problemsUnderBun` runs under Bun: `problems`'s call, field for field, on each fixture it is given, each
 * timed as the time tests time the check under Node, and the runtime it ran on.
 */
const BUN_PROBLEMS = [
	"import { readFileSync, writeFileSync } from 'node:fs';",
	'const [moduleUrl, inputs, outputs] = process.argv.slice(2);',
	'const { problemsOf, renderPage } = await import(moduleUrl);',
	"const { today, ruleKeys, fixtures } = JSON.parse(readFileSync(inputs, 'utf8'));",
	'const results = fixtures.map((f) => {',
	'\tconst t0 = performance.now();',
	'\tlet pageText;',
	'\ttry {',
	'\t\tpageText = renderPage(f.register);',
	'\t} catch {',
	'\t\tpageText = undefined;',
	'\t}',
	'\tconst files = Object.entries(f.sources).map(([path, text]) => ({ path, text }));',
	'\tconst p = problemsOf({ registerJson: f.register, ruleKeys: new Set(ruleKeys), rulingsText: f.rulings, files, read: (q) => f.pins[q], pageText, today });',
	'\treturn [p, performance.now() - t0];',
	'});',
	"writeFileSync(outputs, JSON.stringify({ bun: typeof Bun === 'undefined' ? null : Bun.version, results }));",
	''
].join('\n');

/**
 * What `problems` says of each of `fixtures` under Bun, the runtime `bun run sonar:exceptions --check` runs the check on
 * (package.json), with the milliseconds each took there. These tests run under Node, and a regular expression can read a
 * line differently, or in other time, on Bun's engine (review 2's RB-0 and RB-2; Design F 8.6, C3's Status): one Bun
 * process for all of them, given them as JSON, importing this checkout's module by its file URL and calling it as
 * `problems` does (BUN_PROBLEMS); its runtime asserted to be Bun, and one result asserted for each fixture.
 */
function problemsUnderBun(fixtures: readonly Fixture[], today: string = DAY): [string[], number][] {
	const dir = tempDir('bun');
	const script = join(dir, 'problems.mjs');
	const inputs = join(dir, 'inputs.json');
	const outputs = join(dir, 'outputs.json');
	writeFileSync(script, BUN_PROBLEMS);
	writeFileSync(inputs, JSON.stringify({ today, ruleKeys: [...RULE_KEYS], fixtures }));
	const r = spawnSync('bun', [script, pathToFileURL(join(ROOT, 'scripts/sonar/exceptions.ts')).href, inputs, outputs], { cwd: ROOT, encoding: 'utf8', windowsHide: true });
	expect([r.status, r.stderr, r.error?.message], 'the Bun process: its exit status, its standard error, and any error starting it').toEqual([0, '', undefined]);
	const out = JSON.parse(readFileSync(outputs, 'utf8')) as { bun: string | null; results: [string[], number][] };
	expect(out.bun, 'the runtime the check ran on: Bun, by its version').toMatch(/^\d+\.\d+\.\d+$/u);
	expect(out.results, 'one result for each fixture').toHaveLength(fixtures.length);
	return out.results;
}

/**
 * `source`, a module's text that ends by printing `{ bun, value }` as JSON, run in a Bun of its own (the Bun PATH
 * finds, as `bun run sonar:exceptions --check` runs the check), given `args`: its value, its runtime asserted to be
 * Bun, by its version.
 */
function bunValue(label: string, source: string, args: readonly string[]): unknown {
	const script = join(tempDir(label), `${label}.mjs`);
	writeFileSync(script, source);
	const r = spawnSync('bun', [script, ...args], { cwd: ROOT, encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
	expect([r.status, r.stderr, r.error?.message], `the Bun process (${label}): its exit status, its standard error, and any error starting it`).toEqual([0, '', undefined]);
	const out = JSON.parse(r.stdout) as { bun: string | null; value: unknown };
	expect(out.bun, `the runtime ${label} ran on: Bun, by its version`).toMatch(/^\d+\.\d+\.\d+$/u);
	return out.value;
}

/** The script 8.8 EVERY PAIR BUN READS AS ONE IS REFUSED runs under Bun: verif/bun-pairs.ts's reading, given its file URL. */
const PAIRS_UNDER_BUN = [
	'const { pairsReadAsOne } = await import(process.argv[2]);',
	"process.stdout.write(JSON.stringify({ bun: typeof Bun === 'undefined' ? null : Bun.version, value: pairsReadAsOne() }));",
	''
].join('\n');

/** The script 8.8 THE UNICODE DATA runs under Bun: verif/unicode-categories.ts's map, summarized, given its file URL. */
const UNICODE_UNDER_BUN = [
	'const { generalCategoryRuns, summarize } = await import(process.argv[2]);',
	"process.stdout.write(JSON.stringify({ bun: typeof Bun === 'undefined' ? null : Bun.version, value: summarize(generalCategoryRuns()) }));",
	''
].join('\n');

/** The script 8.8 BUN'S UNICODE DATA and 8.8 REFERENCES ARE THE ONLY WAY IN run under Bun: verif/unicode-folds.ts's foldData, given its file URL and a file of Node's primary composites, which Bun composes again. */
const FOLDS_UNDER_BUN = [
	"import { readFileSync } from 'node:fs';",
	'const { foldData } = await import(process.argv[2]);',
	"const given = JSON.parse(readFileSync(process.argv[3], 'utf8'));",
	"process.stdout.write(JSON.stringify({ bun: typeof Bun === 'undefined' ? null : Bun.version, value: foldData(given) }));",
	''
].join('\n');

/** The script 8.8 THE PROPERTY ESCAPES AND CASE-BLIND EXPRESSIONS READ ALIKE runs under Bun: verif/unicode-folds.ts's readerSets, given its file URL and a file of what it reads. */
const READERS_UNDER_BUN = [
	"import { readFileSync } from 'node:fs';",
	'const { readerSets } = await import(process.argv[2]);',
	"const spec = JSON.parse(readFileSync(process.argv[3], 'utf8'));",
	"process.stdout.write(JSON.stringify({ bun: typeof Bun === 'undefined' ? null : Bun.version, value: readerSets(spec) }));",
	''
].join('\n');

/** Node's and Bun's fold data (verif/unicode-folds.ts's foldData), once read: Node's in this process, Bun's in a process of its own. */
let foldsRead: { readonly node: FoldData; readonly bun: FoldData } | undefined;

/** Node's and Bun's fold data, read the first time a test asks for them: Node's in this process, then Bun's in a Bun of its own, given Node's primary composites, so that each runtime composes the same ones. */
function foldsOfBoth(): { readonly node: FoldData; readonly bun: FoldData } {
	if (foldsRead === undefined) {
		const node = foldData();
		const given = join(tempDir('composites'), 'composites.json');
		writeFileSync(given, JSON.stringify(node.composites));
		const bun = bunValue('folds', FOLDS_UNDER_BUN, [pathToFileURL(join(ROOT, 'verif/unicode-folds.ts')).href, given]) as FoldData;
		foldsRead = { node, bun };
	}
	return foldsRead;
}

// ── The real tree, first ─────────────────────────────────────────────────────────────────────────────────────────

describe('the real tree', () => {
	it('CONTROL — passes every check: the register, the rulings, the pins, the scan of the Sonar scope, the join and the page', () => {
		expect(checkTree(ROOT, readInputs(ROOT), new Date().toISOString().slice(0, 10))).toEqual([]);
	}, THIS_CHECKOUT_MS);

	it('the command, run as an operator runs it, says every check holds', () => {
		const r = spawnSync('bun', ['run', 'scripts/sonar/exceptions.ts', '--check'], { cwd: ROOT, encoding: 'utf8' });
		expect(r.stderr).toBe('');
		expect(r.stdout).toMatch(/^sonar:exceptions --check — every check holds \(\d+ exception\(s\)\)\.\n$/m);
		expect(r.status).toBe(0);
	}, THIS_CHECKOUT_MS);

	it('the paths the checks read are the ones the module names', () => {
		expect([REGISTER_FILE, PAGE_FILE, RULE_SET_FILE, RULINGS_FILE]).toEqual([
			'docs/operations/sonar-exceptions.json',
			'docs/operations/sonar-exceptions.md',
			'scripts/sonar/rules.json',
			RULINGS_PATH
		]);
	});
});

describe('the fixture', () => {
	it('CONTROL — passes every check, with a marker entry, a pinned entry and a delegated one', () => {
		expect(problems(fixture())).toEqual([]);
	});
});

// ── V-8: the register meets §7.4 and joins its markers, each limb alone ──────────────────────────────────────────

describe('V-8, each limb alone', () => {
	it('an entry with no owner', () => {
		const f = fixture();
		delete entry(f, 0).owner;
		expect(problems(f)).toEqual(['EXC-001: "owner" is missing or empty (JAN-ENGC-001 §7.4)']);
	});

	it('an approval citing a ruling the register lacks', () => {
		const f = fixture();
		entry(f, 0).approval = { ruling: 'REG-D-999', kind: 'sponsor' };
		expect(problems(f)).toEqual([`EXC-001: its approval cites REG-D-999, which the decision register does not hold (${RULINGS_PATH})`]);
	});

	it('a marker with no entry', () => {
		const f = fixture();
		const n = addLine(f, 'scripts/d.ts', '// eslint-disable-next-line sonarjs/cognitive-complexity -- EXC-009 no entry has this id');
		expect(problems(f)).toEqual([`scripts/d.ts:${n}: the marker cites EXC-009, which has no entry in docs/operations/sonar-exceptions.json`]);
	});

	it('an entry with no marker that is not pinned', () => {
		const f = fixture();
		f.sources['scripts/a.ts'] = 'export function a(): number {\n\treturn 1;\n}\n';
		expect(problems(f)).toEqual(['EXC-001: no marker in the Sonar scope cites it, and it is not a pinned entry']);
	});
});

describe("§7.4's other fields and the register's form, each alone", () => {
	for (const field of ['finding', 'why', 'risk', 'controls'] as const) {
		it(`an entry with no "${field}"`, () => {
			const f = fixture();
			delete entry(f, 0)[field];
			expect(problems(f)).toEqual([`EXC-001: "${field}" is missing or empty (JAN-ENGC-001 §7.4)`]);
		});
	}

	it('an entry whose text is blank', () => {
		const f = fixture();
		entry(f, 0).risk = '   ';
		expect(problems(f)).toEqual(['EXC-001: "risk" is missing or empty (JAN-ENGC-001 §7.4)']);
	});

	it('an entry whose text holds a line break', () => {
		const f = fixture();
		entry(f, 0).why = 'one line\nand another';
		expect(problems(f)).toEqual(['EXC-001: "why" holds a line break; write it as one line']);
	});

	it('an entry with no tool, or another tool', () => {
		const f = fixture();
		delete entry(f, 0).tool;
		expect(problems(f)).toEqual(['EXC-001: "tool" must be "SonarJS", not undefined']);
		entry(f, 0).tool = 'ESLint';
		expect(problems(f)).toEqual(['EXC-001: "tool" must be "SonarJS", not "ESLint"']);
	});

	it('an entry with no rule', () => {
		const f = fixture();
		delete entry(f, 0).rule;
		expect(problems(f)).toEqual(['EXC-001: "rule" is missing (JAN-ENGC-001 §7.4)']);
	});

	it('a rule key the committed rule set lacks', () => {
		const f = fixture();
		entry(f, 0).rule = { key: 'typescript:S9999', eslintName: 'sonarjs/cognitive-complexity' };
		expect(problems(f)).toEqual(['EXC-001: rule typescript:S9999 is not in the committed rule set (scripts/sonar/rules.json)']);
	});

	it("a rule key that is not the engine's form", () => {
		const f = fixture();
		entry(f, 0).rule = { key: 'S3776', eslintName: 'sonarjs/cognitive-complexity' };
		expect(problems(f)).toEqual(['EXC-001: "rule.key" must be the engine\'s key, such as typescript:S3776, not "S3776"']);
	});

	it('an ESLint name that is not one', () => {
		const f = fixture();
		entry(f, 0).rule = { key: 'typescript:S3776', eslintName: 'Sonarjs/Cognitive Complexity' };
		expect(problems(f)).toEqual(['EXC-001: "rule.eslintName" must be the rule\'s name as ESLint knows it, not "Sonarjs/Cognitive Complexity"']);
	});

	it('an entry with neither locations nor pinned, and one with both', () => {
		const f = fixture();
		delete entry(f, 0).locations;
		expect(problems(f)).toEqual(['EXC-001: give "locations" (its markers\' files) or "pinned" (route (b)), exactly one']);
		entry(f, 0).locations = [{ path: 'scripts/a.ts', markers: 1 }];
		entry(f, 0).pinned = { path: PINNED_FILE, findings: 1 };
		expect(problems(f)).toEqual(['EXC-001: give "locations" (its markers\' files) or "pinned" (route (b)), exactly one']);
	});

	it('a location with no count, and a file listed twice', () => {
		const f = fixture();
		entry(f, 0).locations = [{ path: 'scripts/a.ts', markers: 0 }];
		expect(problems(f)).toEqual(['EXC-001: each location must hold "path" and "markers", a count of 1 or more']);
		entry(f, 0).locations = [
			{ path: 'scripts/a.ts', markers: 1 },
			{ path: 'scripts/a.ts', markers: 1 }
		];
		expect(problems(f)).toEqual(['EXC-001: scripts/a.ts is listed twice']);
	});

	it('an entry with no approval', () => {
		const f = fixture();
		delete entry(f, 0).approval;
		expect(problems(f)).toEqual(['EXC-001: "approval" is missing (JAN-ENGC-001 §7.4)']);
	});

	it('an approval of another kind, and one naming no REG-D ruling', () => {
		const f = fixture();
		entry(f, 0).approval = { ruling: 'REG-D-990', kind: 'lead' };
		expect(problems(f)).toEqual(['EXC-001: "approval.kind" must be "sponsor" or "delegated", not "lead"']);
		entry(f, 0).approval = { ruling: 'REG-F-638', kind: 'sponsor' };
		expect(problems(f)).toEqual(['EXC-001: "approval.ruling" must name a REG-D ruling, not "REG-F-638"']);
	});

	it('an entry with no term', () => {
		const f = fixture();
		delete entry(f, 0).term;
		expect(problems(f)).toEqual(['EXC-001: "term" must hold "temporary", true or false']);
	});

	it('a temporary exception with no removal condition, review date or expiry', () => {
		const f = fixture();
		entry(f, 0).term = { temporary: true };
		expect(problems(f)).toEqual(['EXC-001: a temporary exception needs a removal condition, a review date or an expiry (JAN-ENGC-001 §7.4)']);
	});

	it('a date that is not a calendar date, and an empty removal condition', () => {
		const f = fixture();
		entry(f, 1).term = { temporary: true, review: '2027-02-30' };
		expect(problems(f)).toEqual(['EXC-002: "term.review" must be a date, YYYY-MM-DD']);
		entry(f, 1).term = { temporary: true, review: '2027-01-01' };
		entry(f, 2).term = { temporary: true, removal: '', expiry: '2027-06-30' };
		expect(problems(f)).toEqual(['EXC-003: "term.removal" is empty']);
	});

	it('an unknown field', () => {
		const f = fixture();
		entry(f, 0).onwer = 'a typo';
		expect(problems(f)).toEqual(['EXC-001: unknown field "onwer"']);
	});

	it('a malformed id, and an id two entries share', () => {
		const f = fixture();
		entry(f, 0).id = 'EXC-1';
		expect(problems(f)).toEqual(['an entry\'s "id" must be EXC- and three digits, not "EXC-1"']);
		entry(f, 0).id = 'EXC-001';
		entry(f, 2).id = 'EXC-001';
		expect(problems(f)).toEqual(['EXC-001: 2 entries have this id']);
	});

	it('a register of another schema', () => {
		const f = fixture();
		f.register.schema = 'jpwb-sonar-exceptions/0';
		expect(problems(f)).toEqual(['docs/operations/sonar-exceptions.json: "schema" must be jpwb-sonar-exceptions/1, not "jpwb-sonar-exceptions/0"']);
	});

	it("a register missing its record of the shared names or of V-9", () => {
		const f = fixture();
		delete f.register.sharedNames;
		expect(problems(f)).toEqual(['"sharedNames" must hold "derivedFrom" and "names"']);
		f.register = baseRegister();
		delete f.register.markerProof;
		expect(problems(f)).toEqual(['"markerProof" must hold "runs" and "cases"']);
	});
});

// ── The approval: never the author's own (J6) ────────────────────────────────────────────────────────────────────

describe('the approval, each fault alone', () => {
	it('a ruling the register has struck', () => {
		const f = fixture();
		entry(f, 0).approval = { ruling: 'REG-D-994', kind: 'sponsor' };
		expect(problems(f)).toEqual(['EXC-001: its approval cites REG-D-994, which the decision register has struck']);
	});

	it("a lead's own DECISION given as the sponsor's", () => {
		const f = fixture();
		entry(f, 0).approval = { ruling: 'REG-D-993', kind: 'sponsor' };
		approveIn(f, 'REG-D-993', approves(S1));
		expect(problems(f)).toEqual(['EXC-001: its approval is "sponsor", but REG-D-993 is not a sponsor ruling (its heading reads "DECISION: a lead\'s own decision")']);
	});

	it('a delegated approval whose ruling names no delegation', () => {
		const f = fixture();
		entry(f, 2).approval = { ruling: 'REG-D-996', kind: 'delegated' };
		approveIn(f, 'REG-D-996', approves(S3));
		expect(problems(f)).toEqual(['EXC-003: its approval is "delegated", but REG-D-996\'s heading does not read DELEGATED (`REG-D-nnn`)']);
	});

	it('a delegation that rests on a decision, not on the sponsor', () => {
		const f = fixture();
		entry(f, 2).approval = { ruling: 'REG-D-995', kind: 'delegated' };
		approveIn(f, 'REG-D-995', approves(S3));
		expect(problems(f)).toEqual(['EXC-003: REG-D-995 rests on the delegation REG-D-993, which is not a sponsor ruling (its heading reads "DECISION: a lead\'s own decision")']);
	});

	it('a delegation the register does not hold', () => {
		const f = fixture();
		entry(f, 2).approval = { ruling: 'REG-D-998', kind: 'delegated' };
		approveIn(f, 'REG-D-998', approves(S3));
		expect(problems(f)).toEqual([`EXC-003: REG-D-998 rests on the delegation REG-D-999, which the decision register does not hold (${RULINGS_PATH})`]);
	});

	it('a ruling that does not name the entry: EXC-0010 and XEXC-001 are not EXC-001', () => {
		const f = fixture();
		addApproval(f, 'REG-D-997', approves(S1.replace('EXC-001 ', 'EXC-0010 ')));
		addApproval(f, 'REG-D-997', approves(S1.replace('EXC-001 ', 'XEXC-001 ')));
		entry(f, 0).approval = { ruling: 'REG-D-997', kind: 'sponsor' };
		expect(problems(f)).toEqual([SAYS.noLine('EXC-001', 'REG-D-997', S1)]);
	});
});

// ── The markers, joined to their entries ─────────────────────────────────────────────────────────────────────────

describe('the join, each fault alone', () => {
	it("a marker naming a rule other than its entry's", () => {
		const f = fixture();
		f.sources['scripts/a.ts'] = (f.sources['scripts/a.ts'] ?? '').replace('sonarjs/cognitive-complexity', 'sonarjs/no-identical-functions');
		expect(problems(f)).toEqual(["scripts/a.ts:1: the marker for EXC-001 names sonarjs/no-identical-functions, but its entry's rule is sonarjs/cognitive-complexity"]);
	});

	it("a file whose count differs from its entry's", () => {
		const f = fixture();
		entry(f, 2).locations = [{ path: 'scripts/b.ts', markers: 3 }];
		approveIn(f, 'REG-D-992', approves('EXC-003 typescript:S6582 (`@typescript-eslint/prefer-optional-chain`) at `scripts/b.ts` (3); Temporary: removal condition "when the parser of record accepts the chain"; expiry 2027-06-30.'));
		expect(problems(f)).toEqual(['EXC-003: scripts/b.ts holds 2 marker(s) citing it; its entry says 3']);
	});

	it('a file its entry does not list', () => {
		const f = fixture();
		addLine(f, 'scripts/c.ts', '// eslint-disable-next-line sonarjs/cognitive-complexity -- EXC-001 a copy elsewhere');
		expect(problems(f)).toEqual(['EXC-001: scripts/c.ts holds 1 marker(s) citing it, but its entry does not list that file']);
	});

	it('a file its entry lists that is not in the Sonar scope', () => {
		const f = fixture();
		entry(f, 0).locations = [
			{ path: 'scripts/a.ts', markers: 1 },
			{ path: 'scripts/zz.ts', markers: 1 }
		];
		approveIn(f, 'REG-D-990', approves('EXC-001 typescript:S3776 (`sonarjs/cognitive-complexity`) at `scripts/a.ts` (1), `scripts/zz.ts` (1); Not temporary.'));
		expect(problems(f)).toEqual(['EXC-001: scripts/zz.ts is not in the Sonar scope']);
	});

	it('a marker citing a pinned entry', () => {
		const f = fixture();
		const n = addLine(f, 'scripts/c.ts', '// eslint-disable-next-line sonarjs/cognitive-complexity -- EXC-002 a pinned one');
		expect(problems(f)).toEqual([`scripts/c.ts:${n}: the marker cites EXC-002, a pinned entry, which takes no marker`]);
	});
});

// ── The directives the Sonar scope admits: the marker alone ──────────────────────────────────────────────────────

describe('the directives, each alone', () => {
	const form = (n: number, kind: string): string =>
		`scripts/c.ts:${n}: ${kind} can turn a rule off; the only directive the Sonar scope admits is the marker, ${MARKER_FORM}`;
	const cases: ReadonlyArray<readonly [string, string, (n: number) => string]> = [
		['a block eslint-disable', '/* eslint-disable sonarjs/cognitive-complexity */', (n) => form(n, '/* eslint-disable */')],
		['an eslint-enable', '/* eslint-enable */', (n) => form(n, '/* eslint-enable */')],
		['the -line form', 'f(); // eslint-disable-line no-console', (n) => form(n, '// eslint-disable-line')],
		['an inline rule configuration', '/* eslint no-console: "off" */', (n) => form(n, '/* eslint */')],
		[
			'the marker in a block comment',
			'/* eslint-disable-next-line sonarjs/cognitive-complexity -- EXC-001 the block form */',
			(n) => form(n, '/* eslint-disable-next-line */')
		],
		[
			'a -next-line without an exception',
			'// eslint-disable-next-line no-console',
			(n) =>
				`scripts/c.ts:${n}: eslint-disable-next-line no-console cites no exception; write ${MARKER_FORM}, with an entry in docs/operations/sonar-exceptions.json (J1)`
		],
		[
			'a -next-line whose reason cites no exception',
			'// eslint-disable-next-line no-console -- logging is the point',
			(n) =>
				`scripts/c.ts:${n}: eslint-disable-next-line no-console cites no exception; write ${MARKER_FORM}, with an entry in docs/operations/sonar-exceptions.json (J1)`
		],
		[
			'a marker with an id and no reason',
			'// eslint-disable-next-line sonarjs/cognitive-complexity -- EXC-001',
			(n) => `scripts/c.ts:${n}: the marker for EXC-001 gives no reason after the id`
		],
		[
			'a marker whose reason does not follow its id after a space',
			'// eslint-disable-next-line sonarjs/cognitive-complexity -- EXC-001: a colon',
			(n) => `scripts/c.ts:${n}: the marker's reason must follow its id after a space: ${MARKER_FORM}`
		],
		[
			'a marker naming two rules',
			'// eslint-disable-next-line sonarjs/a, sonarjs/b -- EXC-001 two',
			(n) => `scripts/c.ts:${n}: a marker names one rule, and this names 2 (sonarjs/a, sonarjs/b)`
		],
		['a marker naming no rule', '// eslint-disable-next-line -- EXC-001 none', (n) => `scripts/c.ts:${n}: a marker names one rule, and this names none`]
	];
	for (const [name, line, message] of cases) {
		it(name, () => {
			const f = fixture();
			const n = addLine(f, 'scripts/c.ts', line);
			expect(problems(f)).toEqual([message(n)]);
		});
	}

	it('CONTROL — a quoted rule is read as ESLint reads it, without its quotes', () => {
		const f = fixture();
		f.sources['scripts/a.ts'] = (f.sources['scripts/a.ts'] ?? '').replace('sonarjs/cognitive-complexity', '"sonarjs/cognitive-complexity"');
		expect(problems(f)).toEqual([]);
	});
});

// ── V-10: no NOSONAR ─────────────────────────────────────────────────────────────────────────────────────────────

describe('V-10, the NOSONAR census', () => {
	for (const line of ['//NOSONAR', '/* nosonar */', '/** NOSONAR */', 'f(); // NoSonar: mixed case']) {
		it(`a copy with ${line}`, () => {
			const f = fixture();
			const n = addLine(f, 'scripts/c.ts', line);
			expect(problems(f)).toEqual([
				`scripts/c.ts:${n}: a comment starts with NOSONAR, which silences every rule on its line in the engine; record an exception instead (V-10)`
			]);
		});
	}

	it("matches the engine's own rule, as V-9's NOSONAR cases measured it", () => {
		const c = (value: string): SourceComment => ({ kind: 'line', value, line: 1 });
		expect(isNoSonar(c(' NOSONAR'))).toBe(true);
		expect(isNoSonar(c(' nosonar'))).toBe(true);
		expect(isNoSonar(c(' a comment that mentions NOSONAR later'))).toBe(false);
		expect(isNoSonar({ kind: 'block', value: '* NOSONAR ', line: 1 })).toBe(true);
	});
});

// ── The declared pins (route (b)) ────────────────────────────────────────────────────────────────────────────────

describe('the pins, each fault alone', () => {
	it('a pinned entry outside the declared folders', () => {
		const f = fixture();
		entry(f, 1).pinned = { path: 'scripts/a.ts', code: 'export function a(): number {', findings: 1 };
		approveIn(f, 'REG-D-990', approves('EXC-002 typescript:S3776 (`sonarjs/cognitive-complexity`) pinned at `scripts/a.ts`, line `export function a(): number {` (1); Temporary: review by 2027-01-01.'));
		expect(problems(f)).toEqual(['EXC-002: scripts/a.ts is under no folder the register declares pinned']);
	});

	it('a pinned file outside the Sonar scope', () => {
		const f = fixture();
		entry(f, 1).pinned = { path: 'verif/fixtures/phase7/reference/src/gone.js', code: PINNED_CODE, findings: 1 };
		approveIn(f, 'REG-D-990', approves('EXC-002 typescript:S3776 (`sonarjs/cognitive-complexity`) pinned at `verif/fixtures/phase7/reference/src/gone.js`, line `export const options = {};` (1); Temporary: review by 2027-01-01.'));
		expect(problems(f)).toEqual(['EXC-002: its pinned file verif/fixtures/phase7/reference/src/gone.js is not in the Sonar scope']);
	});

	it('a declared pin whose words the test no longer holds', () => {
		const f = fixture();
		f.pins[PIN_TEST] = '// the words are gone\n';
		expect(problems(f)).toEqual([`verif/fixtures/phase7/reference/: ${PIN_TEST} no longer holds the words "${PIN}"`]);
	});

	it('a declared pin whose test cannot be read', () => {
		const f = fixture();
		delete f.pins[PIN_TEST];
		expect(problems(f)).toEqual([`verif/fixtures/phase7/reference/: ${PIN_TEST}, the test said to pin it, cannot be read`]);
	});

	it('a declared folder that is not a folder', () => {
		const f = fixture();
		(f.register.pinnedFolders as Json[])[0]!.folder = 'verif/fixtures/phase7/reference';
		expect(problems(f)).toEqual(['each pinned folder must hold "folder" (ending in /), "pinnedBy" and "pin"']);
	});
});

// ── The comment reader ───────────────────────────────────────────────────────────────────────────────────────────

describe('the comment reader', () => {
	const read3 = (path: string, text: string): Array<[string, string, number]> =>
		commentsOf(path, text).map((c) => [c.kind, c.value.trim(), c.line]);

	it('reads a comment before a closing parenthesis, in an empty block, after a comma, and at the end of a file', () => {
		const text = [
			'f(a,',
			'\t/* before the parenthesis */',
			');',
			'function g() { /* in an empty block */ }',
			'const o = { a: 1, // after a comma',
			'\tb: 2 };',
			'x;',
			'// at the end'
		].join('\n');
		expect(read3('scripts/x.ts', text)).toEqual([
			['block', 'before the parenthesis', 2],
			['block', 'in an empty block', 4],
			['line', 'after a comma', 5],
			['line', 'at the end', 8]
		]);
	});

	it('reads no comment inside a string, a template or a regular expression, and one after a division', () => {
		const text = [
			"const s = '// in a string';",
			'const t = `// in a template ${s} /* still the template */`;',
			'const r = /[//]x/;',
			'const d = 4 / 2; // after a division'
		].join('\n');
		expect(read3('scripts/x.ts', text)).toEqual([['line', 'after a division', 4]]);
	});

	it('skips a shebang and reads the comment after it', () => {
		expect(read3('scripts/x.js', '#!/usr/bin/env node\n// after the shebang\n')).toEqual([['line', 'after the shebang', 2]]);
	});

	it('reads JSX text as text, and a comment inside braces as a comment', () => {
		expect(read3('scripts/x.tsx', 'export const el = <div>// not a comment {/* a comment */}</div>;\n')).toEqual([['block', 'a comment', 1]]);
	});

	it('reads a JSDoc block as a block comment whose value starts with *', () => {
		expect(read3('scripts/x.ts', '/** NOSONAR */\nexport const x = 1;\n')).toEqual([['block', '* NOSONAR', 1]]);
	});

	it('reads the comments after a documentation block at the end of a file, which TypeScript hangs on the end-of-file token', () => {
		// The first build of the reader walked the end-of-file token's JSDoc child instead of the token, and missed all three.
		const text = 'export const x = 1;\n/** a trailing doc */\n// after it\n//NOSONAR\n';
		expect(read3('scripts/x.ts', text)).toEqual([
			['block', '* a trailing doc', 2],
			['line', 'after it', 3],
			['line', 'NOSONAR', 4]
		]);
	});
});

// ── The page ─────────────────────────────────────────────────────────────────────────────────────────────────────

describe('the page', () => {
	const register = JSON.parse(read(REGISTER_FILE)) as Register;

	it('a hand-edited copy fails, naming the command', () => {
		expect(pageDrift(`${read(PAGE_FILE)}\nedited by hand\n`, register)).toEqual([
			'docs/operations/sonar-exceptions.md is not what docs/operations/sonar-exceptions.json generates: run `bun run sonar:exceptions` and commit the result'
		]);
		expect(pageDrift(undefined, register)).toHaveLength(1);
		expect(pageDrift(read(PAGE_FILE), register)).toEqual([]);
	});

	it('the page written into a mkdtempSync folder equals the committed bytes', () => {
		const dir = tempDir('page');
		for (const rel of [REGISTER_FILE, RULE_SET_FILE, RULINGS_FILE]) put(dir, rel, read(rel));
		const out: string[] = [];
		const err: string[] = [];
		expect(main([`--root=${dir}`], (s) => out.push(s), (s) => err.push(s))).toBe(0);
		expect(err).toEqual([]);
		expect(out).toEqual(['sonar:exceptions — wrote docs/operations/sonar-exceptions.md.\n']);
		expect(readFileSync(join(dir, PAGE_FILE)).equals(readFileSync(join(ROOT, PAGE_FILE)))).toBe(true);
		out.length = 0;
		expect(main([`--root=${dir}`], (s) => out.push(s), (s) => err.push(s))).toBe(0);
		expect(out).toEqual(['sonar:exceptions — docs/operations/sonar-exceptions.md is current.\n']);
	});

	it('nothing is written from a register whose form fails', () => {
		const dir = tempDir('invalid');
		const broken = baseRegister();
		delete (broken.exceptions as Json[])[0]!.owner;
		put(dir, REGISTER_FILE, JSON.stringify(broken));
		put(dir, RULE_SET_FILE, JSON.stringify({ rules: [...RULE_KEYS] }));
		put(dir, RULINGS_FILE, RULINGS);
		const err: string[] = [];
		expect(main([`--root=${dir}`], () => undefined, (s) => err.push(s))).toBe(1);
		expect(err).toEqual(['EXC-001: "owner" is missing or empty (JAN-ENGC-001 §7.4)\n']);
		expect(existsSync(join(dir, PAGE_FILE))).toBe(false);
	});

	it('an input that cannot be read exits 2', () => {
		const err: string[] = [];
		expect(main([`--root=${tempDir('empty')}`], () => undefined, (s) => err.push(s))).toBe(2);
		expect(err[0]).toMatch(/^sonar:exceptions — an input could not be read: /);
	});

	it('renders each entry with its fields, its entries in id order, and a | in a cell as its entity', () => {
		const f = fixture();
		(f.register.exceptions as Json[]).reverse();
		const page = renderPage(f.register as unknown as Register);
		const order = ['### EXC-001', '### EXC-002', '### EXC-003'].map((h) => page.indexOf(h));
		expect(order.every((i, k) => i > 0 && (k === 0 || i > order[k - 1]!))).toBe(true);
		expect(page).toContain('### EXC-001 · typescript:S3776 (`sonarjs/cognitive-complexity`)');
		expect(page).toContain('- **Where:** `scripts/a.ts` (1 marker(s))');
		expect(page).toContain(`- **Where:** \`${PINNED_FILE}\`, the line \`${PINNED_CODE}\`, 1 finding(s), with no marker: a test pins the file's bytes (route (b)).`);
		expect(page).toContain('- **Approved by:** REG-D-992, a ruling of a delegation the register records.');
		expect(page).toContain(`- **Statement:** ${S3}`);
		expect(page).toContain(`- **Statement:** ${S2}`);
		expect(page).toContain(`- **Statement:** ${S1}`);
		expect(page, 'the statement in place of the term').not.toContain('- **Term:**');
		(f.register.pinnedFolders as Json[])[0]!.pin = 'a | b';
		expect(renderPage(f.register as unknown as Register)).toContain('"a &#124; b"');
		(entry(f, 1).pinned as Json).code = 'const t = `x${y}`;';
		expect(renderPage(f.register as unknown as Register), "a pinned line holding backticks, in a code span that holds them").toContain('the line ``const t = `x${y}`;``, 1 finding(s)');
		(entry(f, 1).pinned as Json).code = ' x ';
		expect(renderPage(f.register as unknown as Register), 'a pinned line that begins and ends with a space, padded so that the page shows it whole').toContain(
			'the line `  x  `, 1 finding(s)'
		);
	});
});

// ── The dates: listed by --check, judged by S4's sweep, never by the gate ────────────────────────────────────────

describe('the dates', () => {
	it('lists each review date and expiry that has passed, and none before', () => {
		const register = baseRegister() as unknown as Register;
		expect(passedDates(register, '2026-11-18')).toEqual([]);
		expect(passedDates(register, '2027-07-01')).toEqual(['EXC-002: its review date, 2027-01-01, has passed', 'EXC-003: its expiry, 2027-06-30, has passed']);
	});

	it('reads a calendar date, and nothing else, as a date', () => {
		expect(['2028-02-29', '2026-11-18'].map(isDate)).toEqual([true, true]);
		expect(['2026-02-29', '2026-13-01', '2026-1-01', '20261118'].map(isDate)).toEqual([false, false, false, false]);
	});
});

// ── S4's changes to S5 (Design F §5.3, §9): the pinned line, the day, the term, the paths, the ruling ─────────────

describe("S4: S5's form, its join on the day, and its approval of an expiry, each alone (Design F §5.3, §9)", () => {
	const PATH_WAY = 'write it as git does, from the JPWB root';

	it('B6-7 TEMPFALSE — a permanent entry (temporary: false) that carries an expiry is refused by the form: its page would say "Not temporary." while --check and the sweep expired it', () => {
		const f = fixture();
		entry(f, 0).term = { temporary: false, expiry: '2027-06-01' };
		expect(problems(f)).toEqual(['EXC-001: a permanent entry (temporary: false) takes no expiry']);
	});

	it('E7-8 PATHRETYPE — a pinned path retyped with a backslash past its term is refused by the form, naming the entry, on its last day and after it alike: the PATH test holds whatever the day', () => {
		const f = fixture();
		const retyped = PINNED_FILE.replaceAll('/', BACKSLASH);
		entry(f, 1).pinned = { path: retyped, code: PINNED_CODE, findings: 1 };
		entry(f, 1).term = { temporary: true, expiry: '2026-12-01' };
		entry(f, 1).approval = { ruling: 'REG-D-900', kind: 'sponsor' };
		const red = [`EXC-002: its pinned path ${JSON.stringify(retyped)} is not a repository path: ${PATH_WAY}`];
		expect(problems(f, '2026-12-05'), 'past its term').toEqual(red);
		expect(problems(f, '2026-12-01'), 'on its last day').toEqual(red);
	});

	it('E7-8 MARKEDPATH — a marked location written ./scripts/a.ts is refused by the form, naming the entry, before the join reads it', () => {
		const f = fixture();
		entry(f, 0).locations = [{ path: './scripts/a.ts', markers: 1 }];
		expect(problems(f)).toEqual([`EXC-001: its location "./scripts/a.ts" is not a repository path: ${PATH_WAY}`]);
	});

	it('§5.3 PINNEDCODE — a pinned entry with no code is refused by the form: route (b) names its line', () => {
		const f = fixture();
		delete (entry(f, 1).pinned as Json).code;
		expect(noThrow('a pinned entry with no code: the checks throw nothing', () => problems(f))).toEqual(['EXC-002: "pinned" must hold "path", "code" (its line, as it reads) and "findings", a count of 1 or more']);
	});

	it('TYPO join — a pinned entry whose code is a semicolon short: its file holds no such line, red at once', () => {
		const f = fixture();
		(entry(f, 1).pinned as Json).code = 'export const options = {}';
		approveIn(f, 'REG-D-990', approves('EXC-002 typescript:S3776 (`sonarjs/cognitive-complexity`) pinned at `verif/fixtures/phase7/reference/src/options.js`, line `export const options = {}` (1); Temporary: review by 2027-01-01.'));
		expect(problems(f)).toEqual([`EXC-002: its pinned file ${PINNED_FILE} holds no line \`export const options = {}\`: fix its path or code`]);
	});

	it("MOVED join — a pinned line moved to another file of the pinned folder: the entry's file holds it no more, red at the move", () => {
		const f = fixture();
		f.sources[PINNED_FILE] = 'export const keep = 1;\n';
		f.sources['verif/fixtures/phase7/reference/src/options2.js'] = `${PINNED_CODE}\n`;
		expect(problems(f)).toEqual([`EXC-002: its pinned file ${PINNED_FILE} holds no line \`${PINNED_CODE}\`: fix its path or code`]);
	});

	it("§5.3 JOINLINE — the pinned line is read by §2's splitter and compared without white space: the code with other spacing joins its file, written with lone CRs", () => {
		const f = fixture();
		(entry(f, 1).pinned as Json).code = 'export  const options={};';
		approveIn(f, 'REG-D-990', approves('EXC-002 typescript:S3776 (`sonarjs/cognitive-complexity`) pinned at `verif/fixtures/phase7/reference/src/options.js`, line `export  const options={};` (1); Temporary: review by 2027-01-01.'));
		f.sources[PINNED_FILE] = `// a pinned file\r${PINNED_CODE}\r`;
		expect(problems(f)).toEqual([]);
	});

	it("JOIN DAY — a pinned entry is joined through its expiry's own day and not at all the day after: its line gone, and then its file gone, are red on the day and green the day after", () => {
		const f = fixture();
		entry(f, 1).term = { temporary: true, expiry: '2026-12-01' };
		entry(f, 1).approval = { ruling: 'REG-D-900', kind: 'sponsor' };
		approveIn(f, 'REG-D-900', approves(S2_DEC));
		expect(problems(f, '2026-12-01'), 'its line in its file, on its last day').toEqual([]);
		f.sources[PINNED_FILE] = 'export const options = { fixed: true };\n';
		expect(problems(f, '2026-12-01'), 'its line gone, on its last day').toEqual([
			`EXC-002: its pinned file ${PINNED_FILE} holds no line \`${PINNED_CODE}\`: fix its path or code`
		]);
		expect(problems(f, '2026-12-02'), 'its line gone, the day after').toEqual([]);
		delete f.sources[PINNED_FILE];
		expect(problems(f, '2026-12-01'), 'its file gone, on its last day').toEqual([`EXC-002: its pinned file ${PINNED_FILE} is not in the Sonar scope`]);
		expect(problems(f, '2026-12-02'), 'its file gone, the day after').toEqual([]);
	});

	it("(g) RENEWAL RULING — a term is approved only by a ruling whose line states it, for a marked entry and a pinned one: an expiry moved later under the old ruling is red, the term changed; a later ruling holding the new line, cited, is green; and the old ruling cited again is red, since the later line decides (the lead's answers-3, R4-1 and R4-2)", () => {
		const rest = (i: number, term: string): string =>
			i === 0
				? `EXC-001 typescript:S3776 (\`sonarjs/cognitive-complexity\`) at \`scripts/a.ts\` (1); ${term}`
				: `EXC-002 typescript:S3776 (\`sonarjs/cognitive-complexity\`) pinned at \`verif/fixtures/phase7/reference/src/options.js\`, line \`export const options = {};\` (1); ${term}`;
		for (const i of [0, 1]) {
			const f = fixture();
			const id = String(entry(f, i).id);
			const before = rest(i, 'Temporary: expiry 2026-12-01.');
			const after = rest(i, 'Temporary: expiry 2027-06-01.');
			approveIn(f, 'REG-D-900', approves(before));
			entry(f, i).term = { temporary: true, expiry: '2027-06-01' };
			entry(f, i).approval = { ruling: 'REG-D-900', kind: 'sponsor' };
			expect(problems(f), `${id}, its expiry moved later under REG-D-900`).toEqual([
				SAYS.changed(id, 'REG-D-900', before, after, ['term'], ['its term, from `Temporary: expiry 2026-12-01.` to `Temporary: expiry 2027-06-01.`'])
			]);
			addApproval(f, 'REG-D-901', approves(after));
			entry(f, i).approval = { ruling: 'REG-D-901', kind: 'sponsor' };
			expect(problems(f), `${id} under REG-D-901, whose line states the new term`).toEqual([]);
			entry(f, i).approval = { ruling: 'REG-D-900', kind: 'sponsor' };
			expect(problems(f), `${id} under REG-D-900 again: REG-D-901's line is the latest`).toEqual([SAYS.later(id, 'REG-D-900', 'REG-D-901')]);
		}
	});

	/** The fixture as a checkout `sonar:exceptions --check` reads: each file written, and staged in a repository of its own (the census reads git's index). */
	function checkout(f: Fixture): string {
		const dir = tempDir('check');
		const files: Record<string, string> = {
			...f.sources,
			...f.pins,
			[REGISTER_FILE]: JSON.stringify(f.register),
			[RULE_SET_FILE]: JSON.stringify({ rules: [...RULE_KEYS] }),
			[RULINGS_FILE]: f.rulings,
			[PAGE_FILE]: renderPage(f.register as unknown as Register),
			'sonar-project.properties': ['sonar.sources=scripts,verif', 'sonar.exclusions=**/*.test.ts', 'sonar.test.inclusions=**/*.test.ts', 'sonar.typescript.tsconfigPaths=tsconfig.json', ''].join('\n')
		};
		for (const [rel, text] of Object.entries(files)) put(dir, rel, text);
		for (const args of [['init', '-q'], ['add', '--', ...Object.keys(files)]]) checkoutGit(dir, args);
		return dir;
	}

	/** git in a checkout as `checkout` builds it, never the tooling's: its pin, none of an outer git's variables, and none of the user's global or system configuration (OWN_GIT_CONFIG); its output, or a throw naming the command. */
	function checkoutGit(dir: string, args: readonly string[]): string {
		const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_'))), GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: OWN_GIT_CONFIG };
		const r = spawnSync('git', ['-C', dir, '-c', 'core.autocrlf=false', ...args], { encoding: 'utf8', env, windowsHide: true });
		if (r.status !== 0) throw new Error(`fixture git ${args[0]} exited ${r.status}: ${r.stderr}`);
		return r.stdout;
	}

	it("FIXTURE CONFIG CHECKOUT — the checkout's own git reads none of the user's global or system configuration: each key it sees comes from what it pins with -c or from the repository's own file, so that a user's key (init.templateDir to a template whose info/exclude ignores *.json, under which both (n) tests were red) reaches no test of it; the tooling's own calls are not the fixture's (F:L897)", () => {
		const origins = checkoutGit(checkout(fixture()), ['config', '--list', '--show-origin', '--name-only'])
			.split('\n')
			.filter((l) => l !== '')
			.map((l) => l.slice(0, l.indexOf('\t')));
		expect(new Set(origins.map((o) => (o.endsWith('.git/config') ? "the repository's own file" : o))), "where each key the checkout's git sees comes from").toEqual(new Set(['command line:', "the repository's own file"]));
	});

	it('(n) --check — the day moved past an expiry on a fixture both checks pass: neither problemsOf nor `sonar:exceptions --check` changes its verdict, its problems or its exit code, and --check notes the expiry it reads as passed', () => {
		const f = fixture();
		entry(f, 1).term = { temporary: true, expiry: '2026-12-01' };
		entry(f, 1).approval = { ruling: 'REG-D-900', kind: 'sponsor' };
		approveIn(f, 'REG-D-900', approves(S2_DEC));
		const dir = checkout(f);
		const check = (day: string): { exit: number; out: string[]; err: string[]; problems: string[] } => {
			const out: string[] = [];
			const err: string[] = [];
			const exit = main(['--check', `--root=${dir}`], (s) => out.push(s), (s) => err.push(s), () => new Date(`${day}T12:00:00Z`));
			return { exit, out, err, problems: problems(f, day) };
		};
		const last = check('2026-12-01');
		const after = check('2026-12-02');
		expect(after.out, '--check reads the day it is given: the day after, the expiry has passed').toContain('note: EXC-002: its expiry, 2026-12-01, has passed\n');
		expect(last.out.filter((s) => s.startsWith('note:')), 'on its last day, nothing has passed').toEqual([]);
		for (const [day, c] of [
			['2026-12-01', last],
			['2026-12-02', after]
		] as const) {
			expect([c.exit, c.err, c.problems], `${day}: --check's exit and problems, and problemsOf's`).toEqual([0, [], []]);
		}
	});

	it("(n) CHECK JOIN — `sonar:exceptions --check` joins on the day it is given, as problemsOf does: a pinned line gone is red on its expiry's own day and green the day after", () => {
		const f = fixture();
		entry(f, 1).term = { temporary: true, expiry: '2026-12-01' };
		entry(f, 1).approval = { ruling: 'REG-D-900', kind: 'sponsor' };
		approveIn(f, 'REG-D-900', approves(S2_DEC));
		f.sources[PINNED_FILE] = 'export const options = { fixed: true };\n';
		const dir = checkout(f);
		const check = (day: string): { exit: number; err: string[]; problems: string[] } => {
			const err: string[] = [];
			const exit = main(['--check', `--root=${dir}`], () => undefined, (s) => err.push(s), () => new Date(`${day}T12:00:00Z`));
			return { exit, err, problems: problems(f, day) };
		};
		const red = `EXC-002: its pinned file ${PINNED_FILE} holds no line \`${PINNED_CODE}\`: fix its path or code`;
		expect(check('2026-12-01'), 'on its last day').toEqual({ exit: 1, err: [`${red}\n`], problems: [red] });
		expect(check('2026-12-02'), 'the day after').toEqual({ exit: 0, err: [], problems: [] });
	});

	it("F-R3-1 CHECK PAST DATES — on the fixture unchanged, its marked entry's expiry (EXC-003, 2027-06-30) and its pinned entry's review date (EXC-002, 2027-01-01), each passed in turn: neither problemsOf nor `sonar:exceptions --check` changes its verdict, its problems or its exit code on the expiry's last day or the day after, and --check notes each date it reads as passed (Design F §4, F:L397-399; (n))", () => {
		const f = fixture();
		const dir = checkout(f);
		const check = (day: string): { exit: number; out: string[]; err: string[]; problems: string[] } => {
			const out: string[] = [];
			const err: string[] = [];
			const exit = main(['--check', `--root=${dir}`], (s) => out.push(s), (s) => err.push(s), () => new Date(`${day}T12:00:00Z`));
			return { exit, out, err, problems: problems(f, day) };
		};
		const last = check('2027-06-30');
		const after = check('2027-07-01');
		expect([last.out.filter((s) => s.startsWith('note:')), after.out.filter((s) => s.startsWith('note:'))], 'the dates --check reads as passed, each day').toEqual([
			['note: EXC-002: its review date, 2027-01-01, has passed\n'],
			['note: EXC-002: its review date, 2027-01-01, has passed\n', 'note: EXC-003: its expiry, 2027-06-30, has passed\n']
		]);
		for (const [day, c] of [
			['2027-06-30', last],
			['2027-07-01', after]
		] as const) {
			expect([c.exit, c.err, c.problems], `${day}: --check's exit and problems, and problemsOf's`).toEqual([0, [], []]);
		}
	});
});

// ── V-9's lint channel, live ─────────────────────────────────────────────────────────────────────────────────────

describe("V-9's lint channel, live on JPWB's own ESLint configuration (texts never written)", () => {
	const eslint = new ESLint({ cwd: ROOT });
	const FILE = join(ROOT, 'scripts', 'sonar', 'v9-lint-seed.ts');
	const seed = (marker: string): string => `export function seed(a: number): number {\n${marker}\tconst spare = a * 2;\n\treturn a;\n}\n`;
	const lint = async (marker: string): Promise<Array<[string | null, string]>> => {
		const [r] = await eslint.lintText(seed(marker), { filePath: FILE });
		return (r?.messages ?? []).map((m) => [m.ruleId, m.message]);
	};
	const UNUSED: [string, string] = [
		'@typescript-eslint/no-unused-vars',
		"'spare' is assigned a value but never used. Allowed unused vars must match /^_/u."
	];
	const marker = (rule: string): string => `\t// eslint-disable-next-line ${rule} -- EXC-001 V-9, the lint channel\n`;

	it('CONTROL — unmarked, lint reports the unused local', async () => {
		expect(await lint('')).toEqual([UNUSED]);
	});

	it('the marker silences it, and no directive is reported unused', async () => {
		expect(await lint(marker('@typescript-eslint/no-unused-vars'))).toEqual([]);
	});

	it('a marker naming another loaded rule leaves it reported, and the directive is reported unused', async () => {
		expect(await lint(marker('@typescript-eslint/no-explicit-any'))).toEqual([
			[null, "Unused eslint-disable directive (no problems were reported from '@typescript-eslint/no-explicit-any')."],
			UNUSED
		]);
	});

	it('a marker naming sonarjs/cognitive-complexity fails: lint does not load the plugin until S2', async () => {
		expect(await lint(marker('sonarjs/cognitive-complexity'))).toEqual([
			['sonarjs/cognitive-complexity', "Definition for rule 'sonarjs/cognitive-complexity' was not found."],
			UNUSED
		]);
	});
});

// ── V-9's record and the 15 shared names ─────────────────────────────────────────────────────────────────────────

/** The engine runs of V-9's record that ran under an engine or Node other than the matrix pins. */
function engineDrift(runs: readonly ProofRun[], pins: ReturnType<Core['pinsFromMatrix']>): string[] {
	const want: Readonly<Record<string, string>> = {
		extension: pins.extension,
		languageServer: pins.languageServer,
		sonarjs: pins.sonarjs,
		jre: pins.jre
	};
	const out: string[] = [];
	for (const r of runs.filter((x) => x.channel === 'engine')) {
		for (const [k, v] of Object.entries(want)) {
			if (r.engine?.[k] !== v) out.push(`${r.id}: ${k} ${r.engine?.[k] ?? '(none)'}, the matrix pins ${v}`);
		}
		if (r.node !== pins.node) out.push(`${r.id}: Node ${r.node ?? '(none)'}, the matrix pins ${pins.node}`);
	}
	return out;
}

/**
 * The cases of V-9's record that cite no engine run under the engine and the Node the matrix pins (JAN-SONARCM S1b).
 * A case holds under the pinned engine when ONE engine run it cites ran under it (`engineDrift` finds nothing in it), so
 * an engine move still re-runs V-9, and the earlier engines' runs stay in the record as what those engines did. A lint
 * run is no engine run: it proves nothing here.
 */
function casesWithoutPinnedRun(proof: Register['markerProof'], pins: ReturnType<Core['pinsFromMatrix']>): string[] {
	const pinned = new Set(proof.runs.filter((r) => r.channel === 'engine' && engineDrift([r], pins).length === 0).map((r) => r.id));
	return proof.cases
		.filter((c) => !c.runs.some((id) => pinned.has(id)))
		.map((c) => `${c.id}: no engine run it cites ran under SonarLint ${pins.extension} (SonarJS ${pins.sonarjs}) on Node ${pins.node}; it cites ${c.runs.join(', ')}`);
}

/** Each citation of a run V-9's record does not hold, as `case: run`. */
function danglingCitations(proof: Register['markerProof']): string[] {
	const ids = new Set(proof.runs.map((r) => r.id));
	return proof.cases.flatMap((c) => c.runs.filter((r) => !ids.has(r)).map((r) => `${c.id}: ${r}`));
}

/** The run ids V-9's record holds more than once (JAN-SONARCM S1b, after its review): the case tie finds runs by id. */
function duplicateRunIds(proof: Register['markerProof']): string[] {
	const seen = new Set<string>();
	const twice = new Set<string>();
	for (const r of proof.runs) {
		if (seen.has(r.id)) twice.add(r.id);
		seen.add(r.id);
	}
	return [...twice];
}

/**
 * The engine runs of V-9's record under the pins that are dated before `rowDate`, the matrix's date for its `sonarlint`
 * row (JAN-SONARCM S1b, after its second review, T1). A moved row is dated by the day its new value was first measured
 * (TOOLCUR D-11 step 1, the dry run), so no V-9 run under it is dated before it; an earlier engine's run relabelled
 * with the pinned engine's fields is.
 */
function pinnedRunsBefore(proof: Register['markerProof'], pins: ReturnType<Core['pinsFromMatrix']>, rowDate: string): string[] {
	return proof.runs
		.filter((r) => r.channel === 'engine' && engineDrift([r], pins).length === 0 && r.date < rowDate)
		.map((r) => `${r.id}: dated ${r.date}, before ${rowDate}, the matrix's date for SonarLint ${pins.extension}`);
}

describe("V-9's record and the shared names", () => {
	const register = JSON.parse(read(REGISTER_FILE)) as Register;
	const names = register.sharedNames.names;
	const pins = core.pinsFromMatrix(JSON.parse(read('scripts/toolchain/matrix.json')) as unknown);
	const sonarlintRowDate =
		(JSON.parse(read('scripts/toolchain/matrix.json')) as { machine: { component: string; date: string }[] }).machine.find((r) => r.component === 'sonarlint')?.date ?? '';

	it('lists the 15 names F-5 counted: 12 shared with ESLint core, 2 with typescript-eslint, 1 with both', () => {
		expect(names).toHaveLength(15);
		expect(new Set(names.map((n) => n.pluginRule)).size).toBe(15);
		const by: Record<string, number> = {};
		for (const n of names) by[n.sharedWith] = (by[n.sharedWith] ?? 0) + 1;
		expect(by).toEqual({ 'eslint-core': 12, 'typescript-eslint': 2, both: 1 });
	});

	it('names each colliding rule as its package names it', () => {
		for (const n of names) {
			const byWhere: Record<string, string[]> = {
				'eslint-core': [n.pluginRule],
				'typescript-eslint': [`@typescript-eslint/${n.pluginRule}`],
				both: [n.pluginRule, `@typescript-eslint/${n.pluginRule}`]
			};
			expect(n.collidingRules, n.pluginRule).toEqual(byWhere[n.sharedWith]);
		}
	});

	it('marks S1481 measured, and no other', () => {
		expect(names.filter((n) => n.measured).map((n) => [n.pluginRule, n.sonarKey])).toEqual([['no-unused-vars', 'S1481']]);
	});

	it('each case cites runs the record holds', () => {
		expect(danglingCitations(register.markerProof)).toEqual([]);
	});

	it('each run id is held once: the case tie finds runs by id', () => {
		expect(duplicateRunIds(register.markerProof)).toEqual([]);
	});

	// ~~it('every engine run of the record ran under the engine the matrix pins: an engine change re-runs V-9')~~, with
	// ~~expect(engineDrift(register.markerProof.runs, pins)).toEqual([])~~: the record could keep no earlier engine's runs.
	// RESTATED by JAN-SONARCM S1b (2026-12-03), when the engine moved to SonarLint 6.4.0 under the sponsor's ruling of that
	// day: the tie is judged by case. An engine move still turns it red, naming each case, until V-9 is run again under the
	// new engine; the 6.3.0 runs stay as the records of what that engine did.
	it('every case cites an engine run under the engine and Node the matrix pins: an engine change re-runs V-9', () => {
		expect(casesWithoutPinnedRun(register.markerProof, pins), "the marker form is the engine's behaviour; prove it again under the new engine").toEqual([]);
	});

	it('CONTROL — a run under another SonarJS is reported', () => {
		const run = register.markerProof.runs.find((r) => r.channel === 'engine' && engineDrift([r], pins).length === 0);
		expect(run).toBeDefined();
		const doctored = { ...run!, engine: { ...run!.engine, sonarjs: '14.5.0.1' } };
		expect(engineDrift([doctored], pins)).toEqual([`${doctored.id}: sonarjs 14.5.0.1, the matrix pins ${pins.sonarjs}`]);
	});

	/** A record for the CONTROLs: it holds `runs`, and each case `[id, cites]` cites the runs `cites` names. */
	const record = (cases: readonly (readonly [string, readonly string[]])[], runs: readonly ProofRun[]): Register['markerProof'] => ({
		$comment: 'A fixture.',
		runs,
		cases: cases.map(([id, cites]) => ({ id, what: 'A fixture case.', marker: '', engine: 'Nothing reported.', lint: 'Not run.', runs: cites }))
	});
	/** A one-case record for the case tie's CONTROLs: the case cites `cites`, and the record holds `runs`. */
	const oneCase = (cites: readonly string[], runs: readonly ProofRun[]): Register['markerProof'] => record([['c', cites]], runs);
	/** A run of the given channel; an engine run is under the pinned engine and Node unless `over` says otherwise. */
	const proofRun = (id: string, channel: 'engine' | 'lint', over: Partial<ProofRun> = {}): ProofRun => ({
		id,
		date: '2026-12-03',
		package: 'S1b',
		channel,
		...(channel === 'engine'
			? { engine: { extension: pins.extension, languageServer: pins.languageServer, sonarjs: pins.sonarjs, jre: pins.jre }, node: pins.node }
			: {}),
		files: 1,
		...over
	});
	const tie = (cites: readonly string[], id = 'c') =>
		`${id}: no engine run it cites ran under SonarLint ${pins.extension} (SonarJS ${pins.sonarjs}) on Node ${pins.node}; it cites ${cites.join(', ')}`;
	/** A run as the record's JSON carries it: `over`'s fields set, and any it sets to undefined left out. */
	const asRecorded = (run: ProofRun, over: Readonly<Record<string, unknown>>): ProofRun => JSON.parse(JSON.stringify({ ...run, ...over })) as ProofRun;

	it('CONTROL — a run that differs from the pins in one part of the engine alone is reported, by that part alone', () => {
		const run = proofRun('p', 'engine');
		for (const k of ['extension', 'languageServer', 'sonarjs', 'jre'] as const) {
			const v = `${pins[k]}.1`;
			expect(engineDrift([{ ...run, engine: { ...run.engine, [k]: v } }], pins), k).toEqual([`p: ${k} ${v}, the matrix pins ${pins[k]}`]);
		}
	});

	it('CONTROL — a case citing a run under the pins holds; one citing only a run under another SonarJS is reported', () => {
		const other = proofRun('other', 'engine', { engine: { extension: pins.extension, languageServer: pins.languageServer, sonarjs: '14.5.0.1', jre: pins.jre } });
		expect(casesWithoutPinnedRun(oneCase(['e'], [proofRun('e', 'engine')]), pins)).toEqual([]);
		expect(casesWithoutPinnedRun(oneCase(['other'], [other]), pins)).toEqual([tie(['other'])]);
		expect(casesWithoutPinnedRun(oneCase(['other', 'e'], [other, proofRun('e', 'engine')]), pins)).toEqual([]);
	});

	it("CONTROL — by case: in one record, a case citing a run under the pins holds and a case citing only another engine's run is reported", () => {
		const other = proofRun('other', 'engine', { engine: { extension: pins.extension, languageServer: pins.languageServer, sonarjs: `${pins.sonarjs}.1`, jre: pins.jre } });
		const both = record([['a', ['e']], ['b', ['other']]], [proofRun('e', 'engine'), other]);
		expect(casesWithoutPinnedRun(both, pins)).toEqual([tie(['other'], 'b')]);
	});

	it('CONTROL — a run on another Node is not under the pins', () => {
		expect(casesWithoutPinnedRun(oneCase(['n'], [proofRun('n', 'engine', { node: '24.15.0' })]), pins)).toEqual([tie(['n'])]);
		// another build of the pinned Node: a comparison of its first two parts alone fails here (S1b's second review, T4)
		const nextNode = pins.node.replace(/\d+$/, (n) => String(Number(n) + 1));
		expect(casesWithoutPinnedRun(oneCase(['n'], [proofRun('n', 'engine', { node: nextNode })]), pins)).toEqual([tie(['n'])]);
	});

	it('CONTROL — a run that records no engine is not under the pins', () => {
		expect(casesWithoutPinnedRun(oneCase(['x'], [asRecorded(proofRun('x', 'engine'), { engine: undefined })]), pins)).toEqual([tie(['x'])]);
	});

	it('CONTROL — a run that records no Node is not under the pins', () => {
		expect(casesWithoutPinnedRun(oneCase(['x'], [asRecorded(proofRun('x', 'engine'), { node: undefined })]), pins)).toEqual([tie(['x'])]);
	});

	it('CONTROL — a lint run is no engine run: a case citing only one is reported', () => {
		expect(casesWithoutPinnedRun(oneCase(['l'], [proofRun('l', 'lint')]), pins)).toEqual([tie(['l'])]);
	});

	it('CONTROL — a run whose channel is neither engine nor lint is no engine run', () => {
		expect(casesWithoutPinnedRun(oneCase(['E'], [asRecorded(proofRun('E', 'engine'), { channel: 'Engine' })]), pins)).toEqual([tie(['E'])]);
	});

	it('CONTROL — a case citing no run is reported, beside a run under the pins', () => {
		expect(casesWithoutPinnedRun(oneCase([], [proofRun('e', 'engine')]), pins)).toEqual([tie([])]);
	});

	// ~~it("CONTROL — the record without S1b's four 6.4.0 runs names each of its 14 cases")~~, with
	// ~~expect([...s1b]).toEqual(['S1b-engine-ts', 'S1b-engine-js', 'S1b-engine-e2e', 'S1b-engine-v9f'])~~ and
	// ~~expect(register.markerProof.cases).toHaveLength(14)~~: it would fail, the record right, once the next engine's runs
	// were recorded. RESTATED by JAN-SONARCM S1b after its review (2026-12-03). It checks the tie's code, not the record:
	// it drops the runs the tie counts as under the pins, so on any record every case must be reported (S1b's second
	// review, T1), and a tie that reports only its first case fails it alone. That no earlier engine's run is relabelled
	// under the pins is the record's own test, below.
	it('CONTROL — the record without its runs under the pins names every one of its cases', () => {
		const pinned = new Set(register.markerProof.runs.filter((r) => r.channel === 'engine' && engineDrift([r], pins).length === 0).map((r) => r.id));
		expect(pinned.size).toBeGreaterThan(0);
		const before: Register['markerProof'] = {
			...register.markerProof,
			runs: register.markerProof.runs.filter((r) => !pinned.has(r.id)),
			cases: register.markerProof.cases.map((c) => ({ ...c, runs: c.runs.filter((id) => !pinned.has(id)) }))
		};
		expect(casesWithoutPinnedRun(before, pins).map((m) => m.slice(0, m.indexOf(':')))).toEqual(register.markerProof.cases.map((c) => c.id));
	});

	it('CONTROL — a case citing a run the record does not hold is named', () => {
		expect(danglingCitations(oneCase(['e', 'ghost'], [proofRun('e', 'engine')]))).toEqual(['c: ghost']);
	});

	it('CONTROL — a run id held twice is named', () => {
		const twice = [proofRun('x', 'engine'), proofRun('x', 'engine', { node: '24.15.0' }), proofRun('y', 'lint')];
		expect(duplicateRunIds(oneCase(['x'], twice))).toEqual(['x']);
		// an engine run and a lint run sharing an id, and runs under two engines sharing one (S1b's second review, T2)
		expect(duplicateRunIds(oneCase(['x'], [proofRun('x', 'engine'), proofRun('x', 'lint')]))).toEqual(['x']);
		const otherEngine = proofRun('x', 'engine', { engine: { extension: pins.extension, languageServer: pins.languageServer, sonarjs: `${pins.sonarjs}.1`, jre: pins.jre } });
		expect(duplicateRunIds(oneCase(['x'], [proofRun('x', 'engine'), otherEngine]))).toEqual(['x']);
	});

	it("no engine run under the pins is dated before the matrix's date for its SonarLint row: no earlier run is relabelled", () => {
		expect(sonarlintRowDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
		expect(pinnedRunsBefore(register.markerProof, pins, sonarlintRowDate)).toEqual([]);
	});

	it("CONTROL — an earlier run relabelled under the pins is reported; one dated on the row's day, or under another engine, is not", () => {
		const relabelled = proofRun('old', 'engine', { date: '2026-11-17' });
		const sameDay = proofRun('same', 'engine', { date: sonarlintRowDate });
		const otherEngine = proofRun('other', 'engine', { date: '2026-11-17', engine: { extension: pins.extension, languageServer: pins.languageServer, sonarjs: `${pins.sonarjs}.1`, jre: pins.jre } });
		expect(pinnedRunsBefore(record([['c', ['old', 'same', 'other']]], [relabelled, sameDay, otherEngine]), pins, sonarlintRowDate)).toEqual([
			`old: dated 2026-11-17, before ${sonarlintRowDate}, the matrix's date for SonarLint ${pins.extension}`
		]);
	});
});

describe('S4: the baselines, each fault alone (D-2: "Each baseline is one entry in the exceptions register")', () => {
	/** The folder of the record BASE-001 approves (Design F §9): the item names it, and so does its file's approved block. */
	const RECORD = 'sweep-2026-11-18-cccccccc';
	const ENGINE = { extension: '6.3.0', languageServer: '6.3.0.79979', sonarjs: '14.4.0.46458', jre: '21.0.12.1' };
	const provenance = (): Json => ({ engine: { ...ENGINE }, node: '24.22.3', ruleSet: 'a'.repeat(64), census: 'b'.repeat(64), scopeSettings: 'd'.repeat(64) });
	const item = (more: Json = {}): Json => ({
		id: 'BASE-001',
		tool: 'SonarJS',
		kind: 'engine',
		file: BASELINE_FILE,
		record: RECORD,
		why: 'Findings older than the gate.',
		risk: 'A held finding is not fixed while it is held.',
		controls: 'Its counts are computed from the records.',
		approval: { ruling: 'REG-D-990', kind: 'sponsor' },
		owner: 'an agent, named by the sponsor',
		term: { temporary: false },
		...more
	});
	/** Its file in Design F §4's form, its approved record the one BASE-001 names. */
	const baselineFile = (): Json => ({
		approved: { record: RECORD, provenance: provenance(), count: 1 },
		lastSweep: { record: RECORD, date: '2026-11-18', provenance: provenance() },
		notAnalysed: [],
		findings: [{ rule: 'S3776', code: 'exportfunctiona():number{', count: 1, at: [{ path: 'scripts/a.ts', line: 2 }] }]
	});

	/** The fixture with BASE-001: its item in the register, and its file readable. */
	function withBaseline(more: Json = {}, file: Json = baselineFile()): Fixture {
		const f = fixture();
		(f.register.baselines as Json[]).push(item(more));
		f.pins[BASELINE_FILE] = `${JSON.stringify(file, null, '\t')}\n`;
		return f;
	}

	it('CONTROL — a baseline with its fields, a sponsor ruling that names it, its file and its record passes every check', () => {
		expect(problems(withBaseline())).toEqual([]);
		expect(renderPage(withBaseline().register as unknown as Register)).toContain('### BASE-001 · the engine baseline');
	});

	it('PREDICTED RED — a baseline with no owner (V-8\'s first limb, for a baseline)', () => {
		const f = withBaseline();
		delete (f.register.baselines as Json[])[0]!.owner;
		expect(problems(f)).toEqual(['BASE-001: "owner" is missing or empty (JAN-ENGC-001 §7.4)']);
	});

	it("PREDICTED RED — a baseline approved by a lead's own DECISION", () => {
		const f = withBaseline({ approval: { ruling: 'REG-D-993', kind: 'sponsor' } });
		approveIn(f, 'REG-D-993', approves(SB));
		expect(problems(f)).toEqual([
			'BASE-001: its approval is "sponsor", but REG-D-993 is not a sponsor ruling (its heading reads "DECISION: a lead\'s own decision")'
		]);
	});

	it('PREDICTED RED — a ruling that does not name the baseline', () => {
		expect(problems(withBaseline({ approval: { ruling: 'REG-D-997', kind: 'sponsor' } }))).toEqual([SAYS.noLine('BASE-001', 'REG-D-997', SB)]);
	});

	it("BASELINES ARE ENTRIES — a baseline's statement is read as an exception's (Design F 8.4, C5): its term changed under the ruling whose line states it is red, a later withdrawal is red, and the page shows its statement", () => {
		const now = 'BASE-001 SonarJS engine baseline `verif/floors/sonar-engine.baseline.json`; Temporary: review by 2027-06-30.';
		const f = withBaseline({ term: { temporary: true, review: '2027-06-30' } });
		expect(problems(f), 'its review date added: today its term is not read').toEqual([
			SAYS.changed('BASE-001', 'REG-D-990', SB, now, ['term'], ['its term, from `Not temporary.` to `Temporary: review by 2027-06-30.`'])
		]);
		const g = withBaseline();
		addRuling(g, 'REG-D-999', ['- Withdraws: BASE-001.']);
		expect(problems(g), 'a later withdrawal').toEqual([SAYS.withdrawn('BASE-001', 'REG-D-999', SB)]);
		expect(renderPage(withBaseline().register as unknown as Register), 'the page shows its statement').toContain(`- **Statement:** ${SB}`);
	});

	it('PREDICTED RED — a baseline whose file is missing', () => {
		const f = withBaseline();
		delete f.pins[BASELINE_FILE];
		expect(problems(f)).toEqual([`BASE-001: its baseline file ${BASELINE_FILE} cannot be read`]);
	});

	it("PREDICTED RED — a baseline file that fails its form (V-15): no SonarJS in what it was taken under", () => {
		const file = baselineFile();
		((file.approved as Json).provenance as Json).engine = { ...ENGINE, sonarjs: '' };
		expect(problems(withBaseline({}, file))).toEqual([`BASE-001: ${BASELINE_FILE}: "approved.provenance.engine" has no sonarjs version`]);
	});

	it("PREDICTED RED — a baseline's tool, kind and file, each wrong alone", () => {
		expect(problems(withBaseline({ tool: 'ESLint' }))).toEqual(['BASE-001: "tool" must be "SonarJS", not "ESLint"']);
		expect(problems(withBaseline({ kind: 'lint' }))).toEqual(['BASE-001: "kind" must be "engine", not "lint"']);
		const noFile = withBaseline({ file: '' });
		expect(problems(noFile)).toContain('BASE-001: "file" must name the baseline\'s file');
	});

	it("8.5 THE BASELINE'S FILE — a baseline's file is a place of S, read as an exception's paths are: a format character in it is refused by the form, naming the field, and a file that fails §5.5's PATH test (a line break in it) is refused as no repository path (Design F 8.5, C1's ITS FORM; part H's review)", () => {
		const zw = `verif/floors/sonar-engine${String.fromCodePoint(0x200b)}.baseline.json`;
		const f = withBaseline({ file: zw });
		f.pins[zw] = f.pins[BASELINE_FILE]!;
		approveIn(f, 'REG-D-990', approves(`BASE-001 SonarJS engine baseline \`${zw}\`; Not temporary.`));
		expect(problems(f), 'a format character').toEqual([placeRed('BASE-001', 'file', 'U+200B')]);
		const broken = 'verif/floors/sonar-engine\n.baseline.json';
		const g = withBaseline({ file: broken });
		g.pins[broken] = g.pins[BASELINE_FILE]!;
		expect(problems(g), 'a line break').toEqual([`BASE-001: its file ${JSON.stringify(broken)} is not a repository path: write it as git does, from the JPWB root`]);
	});

	it('PREDICTED RED — a top-level key the register does not read, which could otherwise sit there unchecked', () => {
		const f = fixture();
		f.register.notes = 'a list nothing reads';
		expect(problems(f)).toEqual(['docs/operations/sonar-exceptions.json: unknown top-level key "notes"']);
	});

	it('PREDICTED RED — a register with no "baselines" list', () => {
		const f = fixture();
		delete f.register.baselines;
		expect(problems(f)).toEqual(['docs/operations/sonar-exceptions.json: "baselines" must be a list']);
	});

	it('PREDICTED RED — a baseline id a marker could take: an EXC id', () => {
		expect(problems(withBaseline({ id: 'EXC-009' }))).toEqual(['a baseline\'s "id" must be BASE- and three digits, not "EXC-009"']);
	});

	it("lists a baseline's passed review date with the exceptions' (the gate judges no date)", () => {
		const f = withBaseline({ term: { temporary: true, review: '2026-12-18' } });
		expect(passedDates(f.register as unknown as Register, '2026-12-19')).toContain('BASE-001: its review date, 2026-12-18, has passed');
	});
});

describe("S4: BASE-001's record, and its join against the baseline file's approved record (Design F §9)", () => {
	const RECORD = 'sweep-2026-11-18-cccccccc';
	const ENGINE = { extension: '6.3.0', languageServer: '6.3.0.79979', sonarjs: '14.4.0.46458', jre: '21.0.12.1' };
	const provenance = (): Json => ({ engine: { ...ENGINE }, node: '24.22.3', ruleSet: 'a'.repeat(64), census: 'b'.repeat(64), scopeSettings: 'd'.repeat(64) });
	/** A baseline file in Design F §4's form, its approved block naming `approved` (none for null). */
	const baselineFile = (approved: string | null = RECORD): Json => ({
		approved: approved === null ? null : { record: approved, provenance: provenance(), count: 1 },
		lastSweep: { record: RECORD, date: '2026-11-18', provenance: provenance() },
		notAnalysed: [],
		findings: [{ rule: 'S3776', code: 'exportfunctiona():number{', count: 1, at: [{ path: 'scripts/a.ts', line: 2 }] }]
	});
	/** BASE-001's item, naming its file and its record (the folder name). */
	const item = (more: Json = {}): Json => ({
		id: 'BASE-001',
		tool: 'SonarJS',
		kind: 'engine',
		file: BASELINE_FILE,
		record: RECORD,
		why: 'Findings older than the gate.',
		risk: 'A held finding is not fixed while it is held.',
		controls: 'Its counts are computed from the records.',
		approval: { ruling: 'REG-D-990', kind: 'sponsor' },
		owner: 'an agent, named by the sponsor',
		term: { temporary: false },
		...more
	});
	/** The join of an item against a baseline file (none for null), as the reader of the checkout gives them. */
	const join = (it: Json, file: Json | null = baselineFile()): string[] =>
		baselineRecordProblems(it as unknown as BaselineItem, (p) => (p === BASELINE_FILE && file !== null ? `${JSON.stringify(file, null, '\t')}\n` : undefined));
	const WAY = 'put the item back as the commit that holds it has it, then bun run sonar:exceptions';

	it("BASE-001 RECORD — BASE-001 names the folder of the record it approves, and its join holds only while that is its baseline file's approved record: no record, or another, is red; the record is a field of S5's form, a record folder's name", () => {
		expect(baselineItemProblems(item()), "S5's form: record is one of its fields").toEqual([]);
		const recordless = item();
		delete recordless.record;
		expect(baselineItemProblems(recordless), "S5's form: a baseline names its record (BASE-001's item gains it, Design F §9)").toEqual([
			'BASE-001: "record" is missing: a baseline names the folder of the record it approves, sweep-<date>-<commit8> (Design F §9)'
		]);
		expect(join(item()), "its record is its baseline file's approved record").toEqual([]);
		const unnamed = item();
		delete unnamed.record;
		expect(join(unnamed), 'no record').toEqual([`BASE-001: it names no record, and its baseline file's approved record is ${RECORD}: ${WAY}`]);
		expect(join(item({ record: 'sweep-2026-11-19-cccccccc' })), 'another record').toEqual([
			`BASE-001: it names the record sweep-2026-11-19-cccccccc, and its baseline file's approved record is ${RECORD}: ${WAY}`
		]);
		expect(noThrow('a baseline file that approves none: no throw', () => join(item(), baselineFile(null))), 'a baseline file that approves none').toEqual([
			`BASE-001: it names the record ${RECORD}, and its baseline file approves none (its approved block is null): the check's APPROVED red names why`
		]);
		expect(join(item(), null), 'no baseline file').toEqual([`BASE-001: its baseline file ${BASELINE_FILE} cannot be read`]);
		expect(join(item(), { ...baselineFile(), files: {} }), "a baseline file not in Design F §4's form").toEqual([
			`BASE-001: ${BASELINE_FILE}: its blocks must be exactly approved, lastSweep, notAnalysed, findings, in that order`
		]);
		for (const record of [`docs/operations/sonar-cycles/${RECORD}`, 'sweep-2026-11-18', 7]) {
			expect(baselineItemProblems(item({ record })), `S5's form: ${JSON.stringify(record)} is no record folder's name`).toEqual([
				`BASE-001: "record" must name its record's folder, sweep-<date>-<commit8>, not ${JSON.stringify(record)}`
			]);
		}
	});
});

// ── S4, part H: the approval line (Design F 8.4, §9's S5 bullet: C1 to C5 and THE LATEST DECIDES) ─────────────────

describe('S4, part H: the statement S, one function for the check, the red and the page (Design F 8.4, C1 and C5)', () => {
	const st = (e: Json): string => statementOf(e as unknown as Entry);
	const baseline = (term: Json): Json => ({
		id: 'BASE-001',
		tool: 'SonarJS',
		kind: 'engine',
		file: BASELINE_FILE,
		record: 'sweep-2026-11-18-cccccccc',
		why: 'Findings older than the gate.',
		risk: 'A held finding is not fixed while it is held.',
		controls: 'Its counts are computed from the records.',
		approval: { ruling: 'REG-D-990', kind: 'sponsor' },
		owner: 'an agent, named by the sponsor',
		term
	});

	it('STATEMENT MARKED — a marked entry: its id, its rule and ESLint name, each file with its count in code-point order, then its term; a path holding a backtick in a wider span', () => {
		const f = fixture();
		expect([st(entry(f, 0)), st(entry(f, 2))], 'EXC-001 and EXC-003').toEqual([S1, S3]);
		entry(f, 0).locations = [
			{ path: 'scripts/b.ts', markers: 2 },
			{ path: 'scripts/a.ts', markers: 1 },
			{ path: 'scripts/B.ts', markers: 3 }
		];
		expect(st(entry(f, 0)), 'code-point order: B, then a, then b').toBe(
			'EXC-001 typescript:S3776 (`sonarjs/cognitive-complexity`) at `scripts/B.ts` (3), `scripts/a.ts` (1), `scripts/b.ts` (2); Not temporary.'
		);
		entry(f, 0).locations = [{ path: 'scripts/a`b.ts', markers: 1 }];
		expect(st(entry(f, 0)), 'a backtick in the path').toBe('EXC-001 typescript:S3776 (`sonarjs/cognitive-complexity`) at ``scripts/a`b.ts`` (1); Not temporary.');
	});

	it('STATEMENT PINNED — a pinned entry: its path, its line and its count; a line holding backticks in a wider span, and a line that begins and ends with a space padded, so that the page shows it whole (CommonMark takes one space from each end)', () => {
		const f = fixture();
		expect(st(entry(f, 1))).toBe(S2);
		(entry(f, 1).pinned as Json).code = 'const t = `x${y}`;';
		expect(st(entry(f, 1)), 'backticks in the line').toBe(
			'EXC-002 typescript:S3776 (`sonarjs/cognitive-complexity`) pinned at `verif/fixtures/phase7/reference/src/options.js`, line ``const t = `x${y}`;`` (1); Temporary: review by 2027-01-01.'
		);
		(entry(f, 1).pinned as Json).code = ' export const options = {}; ';
		expect(st(entry(f, 1)), 'a space at each end').toBe(
			'EXC-002 typescript:S3776 (`sonarjs/cognitive-complexity`) pinned at `verif/fixtures/phase7/reference/src/options.js`, line `  export const options = {};  ` (1); Temporary: review by 2027-01-01.'
		);
	});

	it("STATEMENT BASELINE — a baseline: its id, its tool, its kind and its file, then its term; BASE-001's line as the sponsor approved its term on 2026-12-11", () => {
		expect(statementOf(baseline({ temporary: false }) as unknown as BaselineItem)).toBe(SB);
		expect(statementOf(baseline({ temporary: true, review: '2027-06-30' }) as unknown as BaselineItem)).toBe(
			'BASE-001 SonarJS engine baseline `verif/floors/sonar-engine.baseline.json`; Temporary: review by 2027-06-30.'
		);
	});

	it('STATEMENT TERM — a term\'s fields in the order removal condition, review date, expiry, whatever the order of its keys; a permanent entry\'s removal condition after "Not temporary"', () => {
		const f = fixture();
		entry(f, 0).term = { expiry: '2027-06-30', review: '2027-01-01', temporary: true, removal: 'when the chain is accepted' };
		expect(st(entry(f, 0))).toBe(
			'EXC-001 typescript:S3776 (`sonarjs/cognitive-complexity`) at `scripts/a.ts` (1); Temporary: removal condition "when the chain is accepted"; review by 2027-01-01; expiry 2027-06-30.'
		);
		entry(f, 0).term = { temporary: false, removal: 'when the chain is accepted' };
		expect(st(entry(f, 0))).toBe('EXC-001 typescript:S3776 (`sonarjs/cognitive-complexity`) at `scripts/a.ts` (1); Not temporary; removal condition "when the chain is accepted".');
	});

	it("STATEMENT ASTRAL — a marked entry's files in the order of their code points where that of their UTF-16 units differs: a character past U+FFFF (U+1D400) after one from U+E000 to U+FFFF (U+FF21)", () => {
		const f = fixture();
		const astral = 'scripts/\u{1D400}.ts';
		const wide = 'scripts/\uFF21.ts';
		entry(f, 0).locations = [
			{ path: astral, markers: 1 },
			{ path: wide, markers: 2 }
		];
		expect(st(entry(f, 0))).toBe(`EXC-001 typescript:S3776 (\`sonarjs/cognitive-complexity\`) at \`${wide}\` (2), \`${astral}\` (1); Not temporary.`);
	});
});

describe("S4, part H: S's form, each fault alone (Design F 8.4, C1's ITS FORM)", () => {
	/** EXC-003 with `removal` for its removal condition. */
	const withRemoval = (removal: string): Fixture => {
		const f = fixture();
		entry(f, 2).term = { temporary: true, removal, expiry: '2027-06-30' };
		return f;
	};

	it('REMOVAL CHARACTERS — a removal condition holding a character the page would not show as written, a space other than one plain space, two spaces together or an emoji shortcode is refused by the form, naming the first such; a time and a rule key stay (CONTROLS)', () => {
		const rows: ReadonlyArray<readonly [string, string]> = [
			['when the "parser" of record accepts the chain', 'U+0022 (")'],
			[`when the parser${BACKSLASH}s record accepts the chain`, `U+005C (${BACKSLASH})`],
			['when the parser <of> record accepts the chain', 'U+003C (<)'],
			['when the parser of record accepts the chain >', 'U+003E (>)'],
			['when the `parser` of record accepts the chain', 'U+0060 (`)'],
			['when the parser of record accepts ~2 chains', 'U+007E (~)'],
			['when the parser | the record accepts the chain', 'U+007C (|)'],
			['when the parser & the record accept the chain', 'U+0026 (&)'],
			['when the parser [of record] accepts the chain', 'U+005B ([)'],
			['when the parser of record] accepts the chain', 'U+005D (])'],
			['when the parser of record *accepts* the chain', 'U+002A (*)'],
			['when the parser of record accepts the_chain', 'U+005F (_)'],
			['when the parser of record accepts $chain', 'U+0024 ($)'],
			['when the parser of record\naccepts the chain', 'U+000A'],
			['when the parser of record\taccepts the chain', 'U+0009'],
			['when the parser of record \u202eaccepts the chain', 'U+202E'],
			['when the parser of record\u200baccepts the chain', 'U+200B'],
			['when the parser of record\u00a0accepts the chain', 'U+00A0'],
			['when the parser of record\u2003accepts the chain', 'U+2003'],
			['when the parser of record\u2028accepts the chain', 'U+2028'],
			['when the parser of record\u2029accepts the chain', 'U+2029'],
			['when the parser of record  accepts the chain', 'two spaces together'],
			['when the parser of record accepts the chain :x:', 'the shortcode :x:'],
			['when the parser of record accepts the chain :+1:', 'the shortcode :+1:'],
			['when the run of 12:30:45 accepts the chain', 'the shortcode :30:']
		];
		expect(rows.map(([removal]) => [removal, problems(withRemoval(removal))])).toEqual(rows.map(([removal, what]) => [removal, [removalRed('EXC-003', what)]]));
		const controls = ['when 12:30 passes', 'when typescript:S3776 is fixed'];
		const green = controls.map((removal) => {
			const f = withRemoval(removal);
			approveIn(f, 'REG-D-992', approves(`EXC-003 typescript:S6582 (\`@typescript-eslint/prefer-optional-chain\`) at \`scripts/b.ts\` (2); Temporary: removal condition "${removal}"; expiry 2027-06-30.`));
			return [removal, problems(f)];
		});
		expect(green, 'CONTROLS: a time and a rule key').toEqual(controls.map((removal) => [removal, []]));
	});

	it('PLACE CHARACTERS — a format character in a marked path, a pinned path or a pinned line, and a control character in a pinned line, refused by the form, naming the entry and the field', () => {
		const cases: ReadonlyArray<readonly [string, (f: Fixture) => void, string]> = [
			['a marked path', (f) => (entry(f, 0).locations = [{ path: 'scripts/a\u202e.ts', markers: 1 }]), placeRed('EXC-001', 'locations.path', 'U+202E')],
			['a pinned path', (f) => ((entry(f, 1).pinned as Json).path = 'verif/fixtures/phase7/reference/src/opt\u202eions.js'), placeRed('EXC-002', 'pinned.path', 'U+202E')],
			['a pinned line, a format character', (f) => ((entry(f, 1).pinned as Json).code = 'export const options = {};\u202e'), placeRed('EXC-002', 'pinned.code', 'U+202E')],
			['a pinned line, a control character', (f) => ((entry(f, 1).pinned as Json).code = 'export const\toptions = {};'), placeRed('EXC-002', 'pinned.code', 'U+0009')]
		];
		const got = cases.map(([label, change]) => {
			const f = fixture();
			change(f);
			return [label, problems(f)];
		});
		expect(got).toEqual(cases.map(([label, , red]) => [label, [red]]));
	});

	it('UNKNOWN TERM KEY — a term holding a key the form does not read is refused, so that no field of a term sits there unread', () => {
		const f = fixture();
		entry(f, 2).term = { temporary: true, removal: 'when the parser of record accepts the chain', expiry: '2027-06-30', renewal: '2027-12-31' };
		expect(problems(f)).toEqual(['EXC-003: "term" holds a key it does not read: "renewal"']);
	});

	it('CANONICAL RULING — an approval citing a REG-D id with a leading zero is refused by the form, though a heading of that id holds its line: no ruling is numbered so', () => {
		const f = fixture();
		const id = ['REG', 'D', '0228'].join('-');
		addRuling(f, id, [approves(S1)]);
		entry(f, 0).approval = { ruling: id, kind: 'sponsor' };
		expect(problems(f)).toEqual([`EXC-001: "approval.ruling" must name a REG-D ruling, not "${id}"`]);
	});

	it("REMOVAL SURROGATE — a removal condition holding a lone surrogate, high or low, which a JSON escape can carry, is refused by the register's refusal of a string Bun reads with the next as one, before the form reads it, naming it and its position; a character past U+FFFF, its two units a pair, stays (CONTROL)", () => {
		const rows: ReadonlyArray<readonly [string, number, number]> = [
			['when the parser of record \uD800accepts the chain', 0xd800, 27],
			['when the parser of record accepts the chain \uDC00', 0xdc00, 45]
		];
		expect(rows.map(([removal]) => [removal, problems(withRemoval(removal))])).toEqual(rows.map(([removal, unit, at]) => [removal, [MISREAD.value('EXC-003', 'term.removal', [[unit, at]])]]));
		const pair = 'when the parser of record accepts \u{1D400}';
		const f = withRemoval(pair);
		approveIn(f, 'REG-D-992', approves(`EXC-003 typescript:S6582 (\`@typescript-eslint/prefer-optional-chain\`) at \`scripts/b.ts\` (2); Temporary: removal condition "${pair}"; expiry 2027-06-30.`));
		expect(problems(f), 'CONTROL: a pair').toEqual([]);
	});

	it("8.8 THE REMOVAL FORM READS A LONE SURROGATE ITSELF — the removal form, given an entry whose removal condition holds a lone surrogate, high or low, names it: the branch the register's refusal now stands before; the baseline item's form reaches it through the same helper", () => {
		const rows: ReadonlyArray<readonly [string, string]> = [
			['when the parser of record \uD800accepts the chain', 'U+D800'],
			['when the parser of record accepts the chain \uDC00', 'U+DC00']
		];
		const withTerm = (removal: string): Json => ({ ...entry(fixture(), 2), term: { temporary: true, removal, expiry: '2027-06-30' } });
		expect(rows.map(([removal]) => [removal, entryProblems(withTerm(removal), RULE_KEYS)])).toEqual(rows.map(([removal, what]) => [removal, [removalRed('EXC-003', what)]]));
	});

	it("8.5 REMOVAL NFC — a removal condition that Unicode NFC would change (an e and a combining acute, which the page shows as one é) is refused by the form, naming it; the precomposed é, and a combining mark NFC leaves alone (a q and an acute), stay (CONTROLS) (Design F 8.5, C1's ITS FORM; the lead's ruling R5)", () => {
		const acute = String.fromCodePoint(0x301);
		expect(problems(withRemoval(`when the cafe${acute} accepts the chain`))).toEqual([removalRed('EXC-003', 'text that Unicode NFC changes')]);
		const controls = [`when the caf${String.fromCodePoint(0xe9)} accepts the chain`, `when the q${acute} accepts the chain`];
		const green = controls.map((removal) => {
			const f = withRemoval(removal);
			approveIn(f, 'REG-D-992', approves(`EXC-003 typescript:S6582 (\`@typescript-eslint/prefer-optional-chain\`) at \`scripts/b.ts\` (2); Temporary: removal condition "${removal}"; expiry 2027-06-30.`));
			return [removal, problems(f)];
		});
		expect(green, 'CONTROLS: in NFC').toEqual(controls.map((removal) => [removal, []]));
	});

	it("NON-CANONICAL HEADING — a heading whose id has a leading zero starts no ruling, as no ruling is numbered so: a withdrawal under it withdraws nothing, and an approval under it is no later line; each stands outside every ruling's text, and is red as such (Design F 8.5, C3; the lead's rulings Q2 and R4: version 8.4's test expected no red)", () => {
		const id = ['REG', 'D', '0999'].join('-');
		const heading = `### ${id} — SPONSOR RULING: a later ruling`;
		const got = [['- Withdraws: EXC-001.'], [approves(S1)]].map((body) => {
			const f = fixture();
			addRuling(f, id, body);
			const line = body[0]!;
			return { line, red: problems(f), want: [SAYS.outside('EXC-001', linesOf(f, line).at(-1)!, SAYS.under(linesOf(f, heading)[0]!, heading), S1)] };
		});
		expect(got.map((g) => [g.line, g.red])).toEqual(got.map((g) => [g.line, g.want]));
	});
});

// ── Version 8.6's lines (Design F 8.6), one definition: each family's test reads them under Node, 8.6 UNDER BUN AS UNDER NODE under Bun ──

/** A character by its code point, so that no character of version 8.6's tests is written raw. */
const cp = (n: number): string => String.fromCodePoint(n);
/** A character as a red names it: `U+` and its code point, four hex digits or more. */
const codePointName = (n: number): string => `U+${n.toString(16).toUpperCase().padStart(4, '0')}`;
/** A backtick, for a code span written inside a template. */
const BT = '`';
/** EXC-001's statement after its id: an approval line that writes the id another way, the rest as written. */
const S1_REST = S1.slice('EXC-001'.length);

/** The fixture with `line` as a later ruling's (REG-D-999's) text, the entry's own approval line kept. */
function laterRuling(line: string): Fixture {
	const f = fixture();
	addRuling(f, 'REG-D-999', [line]);
	return f;
}

/** The fixture with `line` as EXC-001's approval line in REG-D-990, the only line for it. */
function onlyApproval(line: string): Fixture {
	const f = fixture();
	dropLine(f, approves(S1));
	addApproval(f, 'REG-D-990', line);
	return f;
}

/** The fixture with the cited ruling's (REG-D-990's) one Status written as `status`. */
function withStatus(status: string): Fixture {
	const f = fixture();
	f.rulings = f.rulings.replace(STATUS, status);
	return f;
}

/**
 * One family of version 8.6's net lines (Design F 8.6, C2): its withdrawals, each a later ruling's line, red as mistyped
 * for EXC-001; its approvals, each EXC-001's only approval line, red as mistyped in REG-D-990; its lines for two ids,
 * each a later ruling's line, red as mistyped for EXC-001 and for EXC-002 (THE READINGS JOINED's); and its lines that
 * name no id, each a later ruling's line (a CONTROL, or a limit as stated).
 */
interface NetFamily {
	readonly withdrawals: readonly string[];
	readonly approvals: readonly string[];
	readonly two: readonly string[];
	readonly none: readonly string[];
}

/** Version 8.6's net lines, each family under the test that reads it under Node. */
const NET86: Readonly<Record<'nothing' | 'blank' | 'alike' | 'bullets' | 'signs' | 'joined' | 'forms85', NetFamily>> = {
	/** 8.6 WHAT THE PAGE SHOWS AS NOTHING. */
	nothing: {
		withdrawals: [
			`- With${cp(0x34f)}draws: EXC-001.`,
			`- Withdraws: EXC${cp(0xfe0f)}-001.`,
			`- Withdraws: EXC-${cp(0x180b)}001.`,
			`- With${cp(0x2065)}draws: EXC-001.`,
			`- With${cp(0x1)}draws: EXC-001.`,
			'- With&#1;draws: EXC-001.',
			`- Withdraws: EXC-0${cp(0x7f)}01.`,
			`- With${cp(0x85)}draws: EXC-001.`,
			`- Withdraws: EXC-${cp(0xfffe)}001.`,
			`- With${cp(0xfdd0)}draws: EXC-001.`,
			'- With[]()draws: EXC-001.',
			'- Withdraws: EXC[](x)-001.',
			'- ![](x)Withdraws: EXC-001.',
			'- Withdraws: EXC-[][r]001.',
			'<!-- a --!> - Withdraws: EXC-001.',
			'</> - Withdraws: EXC-001.',
			'<?x?> - Withdraws: EXC-001.',
			'<!x> - Withdraws: EXC-001.',
			'- Withdraws: EXC<!3>-001.',
			'- Withdraws: EXC</ x>-001.',
			'<rp>(</rp>- Withdraws: EXC-001.',
			'<RP>(</rp >- Withdraws: EXC-001.',
			'- Withdraws: EXC<rp>x</rp>-001.',
			'- With![](x)draws: EXC-001.',
			'- Withdraws: EXC[](a(b))-001.'
		],
		approvals: [`- Appro${cp(0x34f)}ves: ${S1}`, `- Approves: EXC-0${cp(0xfffe)}01${S1_REST}`, `- Appro[]()ves: ${S1}`, `- Approves: EXC<!3>-001${S1_REST}`],
		two: [],
		none: [
			`- With${cp(0xb7)}draws: EXC-001.`,
			`- Withdraws: EXC${cp(0xa0)}-001.`,
			'- Withdraws: EXC[x](y)-001.',
			`- Withdraws: EXC-0${cp(9)}01.`,
			`- Withdraws: EXC${cp(0xff3b)}${cp(0xff3d)}${cp(0xff08)}${cp(0xff58)}${cp(0xff09)}-001.`,
			'- With<!-- a >draws: EXC-001.',
			'<rp><?>- Withdraws: EXC-001.</rp>',
			'<RP><?>- Withdraws: EXC-001.</rp>',
			'<rp><?>- Withdraws: EXC-001.</rp >',
			'<!-- <!> - Withdraws: EXC-001. --!>'
		]
	},
	/** 8.6 A BLANK, BOTH WAYS. */
	blank: {
		withdrawals: [
			`- Withdraws${cp(0x2800)}: EXC-001.`,
			`- With${cp(0x3164)}draws: EXC-001.`,
			`- Withdraws: EXC${cp(0x2800)}-001.`,
			`- With${cp(0x115f)}draws: EXC-001.`,
			`- With${cp(0x1160)}draws: EXC-001.`,
			`- With${cp(0xffa0)}draws: EXC-001.`,
			`- With${cp(0xc)}draws: EXC-001.`,
			`- With${cp(0xb)}draws: EXC-001.`,
			`- With${cp(0x2800)}draws: EXC-001.`,
			`- Withdraws: ${cp(0xff25)}${cp(0xff38)}${cp(0xff23)}-001${cp(0x2800)}a.`,
			`- Withdraws: ${cp(0xff25)}${cp(0xff38)}${cp(0xff23)}-001${cp(0x115f)}a.`,
			`- Withdraws: ${cp(0xff25)}${cp(0xff38)}${cp(0xff23)}-001${cp(0x1160)}a.`,
			`- Withdraws: ${cp(0xff25)}${cp(0xff38)}${cp(0xff23)}-001${cp(0x3164)}a.`,
			`- Withdraws: ${cp(0xff25)}${cp(0xff38)}${cp(0xff23)}-001${cp(0xffa0)}a.`,
			`- Withdraws: ${cp(0xff25)}${cp(0xff38)}${cp(0xff23)}-001${cp(0xc)}a.`,
			`- Withdraws: ${cp(0xff25)}${cp(0xff38)}${cp(0xff23)}-001${cp(0xb)}a.`
		],
		approvals: [`- Approves${cp(0x2800)}: ${S1}`, `- Appro${cp(0x3164)}ves: ${S1}`],
		two: [],
		none: [`- With${cp(0x2003)}draws: EXC-001.`]
	},
	/** 8.6 LOOK-ALIKES: the lines that name no id are limit 22's, as stated. */
	alike: {
		withdrawals: [
			`- Withdraws: EXC${cp(0x2010)}001.`,
			'- Withdraws: EXC&#8208;001.',
			`- Withdraws: EXC${cp(0x2212)}001.`,
			`- Withdraws: EXC${cp(0xfe63)}001.`,
			`- Withdraws${cp(0xff1a)}EXC-001.`,
			`- Withdraws: ${cp(0xff25)}${cp(0xff38)}${cp(0xff23)}-001.`,
			`- ${cp(0xff37)}ithdraws: EXC-001.`,
			`- Withdraws: EXC-${cp(0xff10)}${cp(0xff10)}${cp(0xff11)}.`,
			`- Withdraws: EXC${cp(0x207b)}001.`
		],
		approvals: [`- Approves: EXC${cp(0x2010)}001${S1_REST}`, `- Approves${cp(0xff1a)} ${S1}`],
		two: [],
		none: [`- Withdraws: ${cp(0x415)}${cp(0x425)}${cp(0x421)}-001.`, `- Withdraws${cp(0x2236)} EXC-001.`]
	},
	/** 8.6 BULLETS. */
	bullets: {
		withdrawals: [
			'- [x] Withdraws: EXC-001.',
			'- [ ] Withdraws: EXC-001.',
			'[X] Withdraws: EXC-001.',
			'[x]Withdraws: EXC-001.',
			`${cp(0x2022)} Withdraws: EXC-001.`,
			`${cp(0x2022)}Withdraws: EXC-001.`,
			`${cp(0x25aa)} Withdraws: EXC-001.`,
			`${cp(0x203b)} Withdraws: EXC-001.`,
			`${cp(0x2023)} Withdraws: EXC-001.`,
			`${cp(0x2043)} Withdraws: EXC-001.`,
			`${cp(0x25e6)} Withdraws: EXC-001.`,
			`- ${cp(0x2022)} Withdraws: EXC-001.`,
			`${cp(0x2192)} Withdraws: EXC-001.`,
			'= Withdraws: EXC-001.',
			'! Withdraws: EXC-001.',
			'$ Withdraws: EXC-001.',
			'" Withdraws: EXC-001.',
			`-${cp(0x1680)}Withdraws: EXC-001.`
		],
		approvals: [`- [x] Approves: ${S1}`, `${cp(0x2022)} Approves: ${S1}`],
		two: [],
		none: [`${cp(0xab)} Withdraws: EXC-001.`, `${cp(0x201c)} Withdraws: EXC-001.`, '(Withdraws: EXC-001.)', '[Withdraws: EXC-001.](x)', ':white_check_mark: Withdraws: EXC-001.', `${cp(0x301)} Withdraws: EXC-001.`]
	},
	/** 8.6 SIGNS: the withdrawals hold a sign the page shows; the lines that name no id, a sign the page reads as markup, and > and |. */
	signs: {
		withdrawals: [
			'#Withdraws: EXC-001.',
			`${cp(0x2022)} # Withdraws: EXC-001.`,
			`${BACKSLASH}# Withdraws: EXC-001.`,
			'&#35; Withdraws: EXC-001.',
			'####### Withdraws: EXC-001.',
			'- #Withdraws: EXC-001.',
			'    # Withdraws: EXC-001.',
			'~ - Withdraws: EXC-001.',
			'~ - Withdraws: EXC-001. ~~old~~',
			'&#126; - Withdraws: EXC-001. &#126;',
			'`~` - Withdraws: EXC-001. ~',
			'~~ Withdraws: EXC-001.',
			`${cp(0x2022)} ~~~ Withdraws: EXC-001.`,
			'< Withdraws: EXC-001.',
			`${BACKSLASH}<!-- - Withdraws: EXC-001. -->`,
			'&#60; Withdraws: EXC-001.',
			'-      # Withdraws: EXC-001.',
			'<!--> < - Withdraws: EXC-001.',
			'<!-- a --!> < - Withdraws: EXC-001.',
			'~&#8203;~- Withdraws: EXC-001.',
			'-<!a></Withdraws: EXC-001.>',
			// Version 8.8 reads a heading in a list item as the plain paragraph in a list item is read (the lead's answers-25): red as mistyped.
			'- # Withdraws: EXC-001.',
			'1. ## Withdraws: EXC-001.'
		],
		approvals: [],
		two: [],
		none: [
			// '- # Withdraws: EXC-001.' and '1. ## Withdraws: EXC-001.' stood here until version 8.8, which reads each red as mistyped (the lead's answers-25; the withdrawals above).
			'~~- **Withdraws:** EXC-001.~~',
			'~~~Withdraws: EXC-001.',
			'- ~~~ Withdraws: EXC-001.',
			// '~ Withdraws: EXC-001 ~' stood here until version 8.7, which reads it red: GitHub strikes nothing there (Appendix O's (A); NET87.tildes).
			'<!-- - Withdraws: EXC-001. -->',
			'<!-- - Withdraws: EXC-001.',
			'- <!-- Withdraws: EXC-001.',
			'<? - Withdraws: EXC-001.',
			'&lt; Withdraws: EXC-001.',
			'> Withdraws: EXC-001.',
			'> - Withdraws: EXC-001.',
			'| Withdraws: EXC-001.',
			'- > Withdraws: EXC-001.',
			'- | Withdraws: EXC-001.'
		]
	},
	/** 8.6 THE READINGS JOINED: the withdrawals are lines version 8.5 read. */
	joined: {
		withdrawals: ['<rp>- Withdraws: EXC-001.</rp>', `- Withdraws: EXC-001${cp(0xff41)}.`, `- Withdraws: EXC-001${cp(0x3164)}a.`, `- Withdraws: EXC-001${cp(0x34f)}a`, '<b>- Withdraws: EXC-001.', '- Withdraws: EXC<rp>-001.', '- Withdraws: <? EXC-0&#8203;01 >', `- Withdraws: <? EXC${cp(0x2063)}-001 >`, `${cp(0x2015)} Withdraws: <? EXC-001 >`],
		approvals: [],
		two: ['- Withdraws: EXC-001, EXC-0<!-- -->02.', `- Withdraws: EXC-001, EXC${cp(0x2800)}-002.`],
		none: []
	},
	/** 8.5 FORMS NO TEST HELD. */
	forms85: {
		withdrawals: ['- Withdraws: EXC<span class=x>-001.', '- Withdraws: EXC<b >-001.', '- Withdraws: EXC<br />-001.', '- Withdraws: EXC-0<!-- a-b -->01.', '12. Withdraws: EXC-001.', '123456789) Withdraws: EXC-001.', '- 1. - Withdraws: EXC-001.', '1) + 2. Withdraws: EXC-001.', '- Withdraws: EXC-<!-->001. <!-- a note -->', '- With<!-- -->draws: a<b EXC-001.', '1234567890. Withdraws: EXC-001.'],
		approvals: [],
		two: [],
		// '1234567890. Withdraws: EXC-001.' stood first here until version 8.8, which reads a number before the label as a bullet (Design F 8.8, Appendix P: what stands before the label), so that the line is red as mistyped (the withdrawals above).
		none: ['<rp class=x><?>- Withdraws: EXC-001.</rp>', '<rp ><?>- Withdraws: EXC-001.</rp>']
	}
};

/** Version 8.6's Status lines (C3): each naming its word under Node as under Bun, and each naming none (CONTROL). */
const STATUS86 = {
	names: [
		[`**Status:** ${cp(0x17f)}withdrawn.`, 'WITHDRAWN'],
		[`**Status:** withdrawn${cp(0x212a)}.`, 'WITHDRAWN'],
		[`**Status:** ${cp(0x212a)}revoked.`, 'REVOKED'],
		['**Status:** RULED_withdrawn, then revoked.', 'REVOKED']
	],
	none: ['**Status:** swithdrawn.', '**Status:** withdrawnk.', '**Status:** RULED_withdrawn.']
} as const;

/** The twelve bidirectional controls (Design F 8.6): U+061C, U+200E, U+200F, U+202A to U+202E, and U+2066 to U+2069. */
const BIDI86 = [0x61c, 0x200e, 0x200f, 0x202a, 0x202b, 0x202c, 0x202d, 0x202e, 0x2066, 0x2067, 0x2068, 0x2069] as const;
/** A format character that is no bidirectional control (U+200B, U+2060, U+FEFF), and a letter of a right-to-left script with no control (U+0627, U+05D0: limit 22): no red. */
const BIDI86_NONE = [0x200b, 0x2060, 0xfeff, 0x627, 0x5d0] as const;
/** A later ruling's note holding the character `n`. */
const bidiNote = (n: number): string => `A note${cp(n)} on the ruling.`;
/** Where a line holding U+202E stands: what the place is, the line, and how the line is put there. */
const BIDI86_PLACED: readonly (readonly [string, string, (f: Fixture, line: string) => void])[] = [
	['the cited ruling', `A note on the approval${cp(0x202e)}.`, (f, line) => appendToRuling(f, 'REG-D-990', [line])],
	['a struck line', `~~A struck note${cp(0x202e)}.~~`, (f, line) => addRuling(f, 'REG-D-999', [line])],
	['a code span', `A note in ${BT}code${cp(0x202e)}${BT}.`, (f, line) => addRuling(f, 'REG-D-999', [line])],
	[
		'a heading',
		`### REG-D-999 — SPONSOR RULING: a heading${cp(0x202e)}`,
		(f, line) => {
			f.rulings = `${f.rulings}\n${line}\n\nA note.\n\n${STATUS}\n`;
		}
	],
	[
		'before any heading',
		`A note before any heading${cp(0x202e)}.`,
		(f, line) => {
			f.rulings = `${line}\n${f.rulings}`;
		}
	]
];
/** A line holding several controls, U+202E twice, then a line holding U+200F: each control named once, a red for each line. */
const BIDI86_SEVERAL = [`${cp(0x202e)}a${cp(0x2066)}b${cp(0x202e)}c${cp(0x2069)}d`, `A note${cp(0x200f)}.`] as const;
/** A withdrawal of EXC-001 holding U+200F: its bidirectional red, then the approvals' red. */
const BIDI86_ACT = `- Withdraws: EXC-001.${cp(0x200f)}`;

/** The fixture with BIDI86_SEVERAL's two lines in a later ruling, a blank line between them. */
function bidiSeveral(): Fixture {
	const f = fixture();
	addRuling(f, 'REG-D-999', [BIDI86_SEVERAL[0], '', BIDI86_SEVERAL[1]]);
	return f;
}

/**
 * Every fixture of version 8.6's net, Status and bidirectional-control tests, as its test builds it, with what it is:
 * what 8.6 UNDER BUN AS UNDER NODE checks under Bun and under Node.
 */
function fixtures86(): [string, Fixture][] {
	const all: [string, Fixture][] = [];
	for (const [family, lines] of Object.entries(NET86)) {
		for (const line of [...lines.withdrawals, ...lines.two, ...lines.none]) all.push([`${family}: a later ruling's line ${JSON.stringify(line)}`, laterRuling(line)]);
		for (const line of lines.approvals) all.push([`${family}: the only approval line ${JSON.stringify(line)}`, onlyApproval(line)]);
	}
	for (const status of [...STATUS86.names.map(([s]) => s), ...STATUS86.none]) all.push([`the cited ruling's Status ${JSON.stringify(status)}`, withStatus(status)]);
	for (const n of [...BIDI86, ...BIDI86_NONE]) all.push([`a later ruling's note holding ${codePointName(n)}`, laterRuling(bidiNote(n))]);
	for (const [what, line, put] of BIDI86_PLACED) {
		const f = fixture();
		put(f, line);
		all.push([`U+202E in ${what}`, f]);
	}
	all.push(['several bidirectional controls on two lines', bidiSeveral()], [`a later ruling's line ${JSON.stringify(BIDI86_ACT)}`, laterRuling(BIDI86_ACT)]);
	return all;
}

// ── Version 8.7's lines (Design F 8.7, Appendix O; the lead's answers-20 to -22), one definition: each family's test reads them under Node, 8.7 UNDER BUN AS UNDER NODE under Bun ──

/** A tab, for a line whose list marker or tag holds one. */
const TAB87 = cp(9);

/**
 * Version 8.7's net lines (Design F 8.7, C2), each family under the test that reads it under Node, as NET86's are: each
 * withdrawal and line for two ids red on version 8.7's code and none on version 8.6's, and each approval red as
 * mistyped on version 8.7's code where version 8.6's finds no approval line, but for the lines a family's comment names
 * as red before and after (the lead's controls, and lines a test holds for a mutant). Each approval is written after a
 * bullet, as NET86's are: a line that starts with < makes the cited ruling's text one C3 refuses, before C2 reads it.
 */
const NET87: Readonly<Record<'sign' | 'tildes' | 'tags' | 'joins' | 'hidden' | 'folded', NetFamily>> = {
	/** 8.7 THE SIGN < (F-R3-1). Red before and after: `< - Withdraws: EXC-001.` (the lead's control). */
	sign: {
		withdrawals: ['<! - Withdraws: EXC-001. >', '</ - Withdraws: EXC-001. >', '- <! Withdraws: EXC-001. >', '<? - Withdraws: EXC-001. >', '< - Withdraws: EXC-001.'],
		approvals: [`- <! Approves: ${S1} >`],
		two: [],
		none: ['<!-- - Withdraws: EXC-001. -->', '<!X - Withdraws: EXC-001. >', '<?x - Withdraws: EXC-001. ?>']
	},
	/** 8.7 GITHUB'S STRIKES (Appendix O's (A); F-R3-3 (b)). */
	tildes: {
		withdrawals: [
			'~ Withdraws: EXC-001 ~',
			'~ - Withdraws: EXC-001. ~',
			`${BT}~~${BT}- Withdraws: EXC-001. ~~a~~`,
			'*~~- Withdraws: EXC-001.*~~',
			'~- Withdraws: EXC-001. a~~ b~',
			'<div>~~- Withdraws: EXC-001.~~',
			'- <div>~~Withdraws: EXC-001.~~',
			'<div>~- Withdraws: EXC-001.~',
			'-     ~Withdraws: EXC-001.~',
			`-${TAB87}${TAB87}~Withdraws: EXC-001.~`,
			'- ~Withdraws: EXC-001. http://a.b/x~y',
			'- ~Withdraws: EXC-001. www.a.b/x~y',
			`${BACKSLASH}~ x ~a<br>~- Withdraws: EXC-001. a~`,
			`${BACKSLASH}~Withdraws: EXC-001.~`
		],
		approvals: [`~ - Approves: ${S1} ~`],
		two: [],
		none: ['~~- **Withdraws:** EXC-001.~~', '- ~~Withdraws: EXC-001. http://a.b/~~', '- ~Withdraws: EXC-001. x~y']
	},
	/** 8.7 TAGS AS HTML5'S TOKENIZER READS THEM (F-R3-3 (a)). Red before and after: `<div>- Withdraws: EXC-001.`, `<div>- With</b>draws: EXC-001.` (the lead's control) and `<div>- With<b x="1">draws: EXC-001.`. */
	tags: {
		withdrawals: [
			'<div>- With</b x>draws: EXC-001.',
			'- <div>With</b x>draws: EXC-001.',
			'<div>- Withdraws: EXC-0</b x>01.',
			'<div>- With<b x=y=z>draws: EXC-001.',
			'<div>- With<b/x>draws: EXC-001.',
			'<div>- With<b x="1"y>draws: EXC-001.',
			'<div>- With<b x=>draws: EXC-001.',
			'<div>- With<b.x>draws: EXC-001.',
			'<div>- With</b/>draws: EXC-001.',
			`<div>- With</b${TAB87}x>draws: EXC-001.`,
			'<p>- With</b x>draws: EXC-001.',
			'<!-- a --> - With</b x>draws: EXC-001.',
			'- <div>With<b x="1"y>draws: EXC-001.',
			`<div>${BACKSLASH}<b>- Withdraws: EXC-001.`,
			'- With</b x>draws: EXC-001.',
			'<div>- Withdraws: EXC-001.',
			'<div>- With</b>draws: EXC-001.',
			'<div>- With<b x="1">draws: EXC-001.'
		],
		approvals: [`- Approves</b x>: ${S1}`],
		two: [],
		none: ['<div>- With</b x draws: EXC-001.', '<!-- a --!> <? Withdraws: EXC-001. >']
	},
	/** 8.7 THE JOINS (Appendix O's (B1)). Red before and after: the lead's three forms at a line's start, and K15 and K16. */
	joins: {
		withdrawals: [
			'x<br>- Withdraws: EXC-001.',
			'x <p>- Withdraws: EXC-001.',
			'<div>x<div>- Withdraws: EXC-001.',
			'x<hr>- Withdraws: EXC-001.',
			'x<b>- Withdraws: EXC-001.',
			'x<br># Withdraws: EXC-001.',
			'x<br>~~~ Withdraws: EXC-001.',
			'- ## Notes<br># Withdraws: EXC-001.',
			'x<br>- Withdraws: EXC-001<br>2',
			'x<? a ><br>- Withdraws: EXC-001. ?>',
			'x<![CDATA[ a ><br>- Withdraws: EXC-001. ]]>',
			'x<!-- a --!><br>- Withdraws: EXC-001. -->',
			'<? a ><br>- Withdraws: EXC-001. ?>',
			'<![CDATA[ a ><br>- Withdraws: EXC-001. ]]>',
			'<!-- a --!><br>- Withdraws: EXC-001. -->',
			`${cp(0x2022)} <!-- a --!> Withdraws: EXC-001. -->`,
			'<div><rp>x</rp>- Withdraws: EXC-001.'
		],
		approvals: [`x<br>- Approves: ${S1}`],
		two: ['x<br>- Withdraws: EXC-001.<br>- Withdraws: EXC-002.'],
		none: ['x<br>y - Withdraws: EXC-001.', 'x<br>[]<b></b>()- Withdraws: EXC-001.']
	},
	/** 8.7 WHAT THE PAGE HIDES (Appendix O's (B2)). */
	hidden: {
		withdrawals: [
			'<div><script>x</script>- Withdraws: EXC-001.',
			`${cp(0x2022)} <script>x</script>- Withdraws: EXC-001.`,
			'<div><style>x</style>- Withdraws: EXC-001.',
			'<div><template>x</template>- Withdraws: EXC-001.',
			'<details>x<summary>- Withdraws: EXC-001.</summary></details>',
			'<div>- With<script>x</script>draws: EXC-001.',
			'<div>- With<title>x</title>draws: EXC-001.',
			'<div>- With<noscript>x</noscript>draws: EXC-001.',
			'<div>- With<template>x</template>draws: EXC-001.',
			'<div>- With<span hidden>x</span>draws: EXC-001.',
			'<div>- With<dialog>x</dialog>draws: EXC-001.'
		],
		approvals: [],
		two: [],
		none: ['<div>- With<select><option>x</option></select>draws: EXC-001.', '<div>- With<dialog open>x</dialog>draws: EXC-001.', '<div>- With<details open>x</details>draws: EXC-001.']
	},
	/** 8.7 THE FOLDED SIGNS: round 3's two survivors of `netFolded` (H-C2-M3-h8 and H8-NET-M4), each red before and after. */
	folded: {
		withdrawals: ['- **Withdraws**: EXC-001.', `- ${BT}Withdraws${BT}: EXC-001.`],
		approvals: [],
		two: [],
		none: []
	}
};

/** How a red from one of version 8.7's Status readings ends (Design F 8.7, C3): the words of the first reading that is red, after the old one. */
const READ87 = {
	github: 'as GitHub strikes its text',
	page: 'as the page shows its text',
	label: 'counting a Status label in any form'
} as const;

/** Version 8.7's Status lines (Design F 8.7, C3), each in the cited ruling (REG-D-990): added after its one Status, or, for `word`, written in its place. */
const STATUS87 = {
	/** F-R3-2 (a): a second Status that GitHub shows unstruck. */
	github: ['a ~ **Status:** REVOKED ~ c', 'a ~~ **Status:** REVOKED ~~ c'],
	/** Appendix O's (E), E1 to E5: a second Status the page shows. */
	page: ['**Sta<b></b>tus:** REVOKED.', '**Status&#58;** REVOKED.', `**Sta${cp(0x200b)}tus:** REVOKED.`, `${BACKSLASH}*${BACKSLASH}*Status:${BACKSLASH}*${BACKSLASH}* REVOKED.`, '**Sta<!-- x -->tus:** REVOKED.'],
	/** Appendix O's (E), E6 to E8: the one Status, naming a supersession word only as the page shows it. */
	word: ['**Status:** REV<b></b>OKED.', '**Status:** REV&#79;KED.', `**Status:** REV${cp(0x200b)}OKED.`],
	/** Appendix O's label forms, F1 to F5 and F7: a second Status label in another form. */
	label: ['__Status:__ REVOKED.', '**Status**: REVOKED.', '**Status :** REVOKED.', 'Then <b>Status:</b> REVOKED.', 'Status: REVOKED.', '**status:** REVOKED.'],
	/** Limits 22 and 25 (answers-22): a Status with no colon, or with a colon NFKC does not map, is not read. */
	limits: ['Status - REVOKED.', 'Status REVOKED.', `Status${cp(0x2236)} REVOKED.`],
	/** CONTROL: a second Status GitHub strikes, one in a code span, and "status" with no colon after it. */
	none: ['~~**Status:** REVOKED.~~', '~~Status: REVOKED.~~', `A ${BT}Status:${BT} label.`, 'The status of the exception is unchanged.', 'Its statuses: none.']
} as const;

/** The fixture with `line` after the cited ruling's (REG-D-990's) one Status. */
function withLine(line: string): Fixture {
	const f = fixture();
	appendToRuling(f, 'REG-D-990', [line]);
	return f;
}

/** Every fixture of version 8.7's net and Status tests, as its test builds it, with what it is: what 8.7 UNDER BUN AS UNDER NODE checks under Bun and under Node. */
function fixtures87(): [string, Fixture][] {
	const all: [string, Fixture][] = [];
	for (const [family, lines] of Object.entries(NET87)) {
		for (const line of [...lines.withdrawals, ...lines.two, ...lines.none]) all.push([`${family}: a later ruling's line ${JSON.stringify(line)}`, laterRuling(line)]);
		for (const line of lines.approvals) all.push([`${family}: the only approval line ${JSON.stringify(line)}`, onlyApproval(line)]);
	}
	for (const line of [...STATUS87.github, ...STATUS87.page, ...STATUS87.label, ...STATUS87.limits, ...STATUS87.none]) all.push([`the cited ruling's line ${JSON.stringify(line)}`, withLine(line)]);
	for (const status of STATUS87.word) all.push([`the cited ruling's Status ${JSON.stringify(status)}`, withStatus(status)]);
	return all;
}

// ── Version 8.8's lines (Design F 8.8, Appendix P; the lead's answers-24 to -32), one definition: each test reads them under Node, 8.8 UNDER BUN AS UNDER NODE under Bun ──

/** EXC-001's withdrawal in its words, which version 8.8's lines write after what stands before them. */
const ACT88 = 'Withdraws: EXC-001.';

/**
 * Version 8.8's headings (Design F 8.8, Appendix P's table; the lead's answers-25: a heading is read as the plain
 * paragraph is read): an ATX heading at a line's start, as a later ruling's withdrawal and as EXC-001's only approval
 * line at the end of the cited ruling's text, each red as a heading outside every ruling's text; an ATX heading in a
 * list item, withdrawal and approval, red as mistyped; lines the page shows as no heading, red as mistyped as before,
 * and ten digits before `#`, a number before the label; and block quotes, which name no id (limit 24).
 */
const HEADINGS88 = {
	atLineStart: [
		`# ${ACT88}`,
		`## ${ACT88}`,
		`### ${ACT88}`,
		`#### ${ACT88}`,
		`##### ${ACT88}`,
		`###### ${ACT88}`,
		`# ${ACT88} #`,
		`## ${ACT88} ##`,
		`###### ${ACT88} ######`,
		`# ${ACT88} ###`,
		`# ${ACT88} #   `,
		`#${TAB87}${ACT88}`,
		` # ${ACT88}`,
		`  # ${ACT88}`,
		`   # ${ACT88}`,
		'# **Withdraws:** EXC-001.',
		`# - ${ACT88}`,
		`# ${ACT88}#`
	],
	approvalsAtLineStart: [`# Approves: ${S1}`, `###### Approves: ${S1}`, `   # Approves: ${S1}`],
	inListItem: [
		`- # ${ACT88}`,
		`* # ${ACT88}`,
		`+ # ${ACT88}`,
		`1. # ${ACT88}`,
		`1) # ${ACT88}`,
		`123456789. # ${ACT88}`,
		`- ## ${ACT88}`,
		`- ###### ${ACT88}`,
		`- # ${ACT88} #`,
		`-   # ${ACT88}`,
		`-    # ${ACT88}`,
		`-${TAB87}# ${ACT88}`,
		`- - # ${ACT88}`,
		`  - # ${ACT88}`,
		`- 1. # ${ACT88}`
	],
	approvalsInListItem: [`- # Approves: ${S1}`, `1. # Approves: ${S1}`],
	noHeading: [
		`####### ${ACT88}`,
		`#${ACT88}`,
		`    # ${ACT88}`,
		`-     # ${ACT88}`,
		`- [ ] # ${ACT88}`,
		`${cp(0x2022)} # ${ACT88}`,
		`- #${ACT88}`,
		`- ####### ${ACT88}`,
		`- # ${ACT88} <b>x</b>`,
		`1234567890. # ${ACT88}`
	],
	quoted: [`> ${ACT88}`, `> - ${ACT88}`, `> # ${ACT88}`, `- > # ${ACT88}`]
} as const;

/** The fixture with `line` as EXC-001's only approval line, at the end of the cited ruling's (REG-D-990's) text, after its Status. */
function approvalAtEnd(line: string): Fixture {
	const f = fixture();
	dropLine(f, approves(S1));
	appendToRuling(f, 'REG-D-990', [line]);
	return f;
}

/**
 * What stands before the label (Design F 8.8, Appendix P: what stands before the label; each category from Python's
 * unicodedata 17.0.0, the page measured in Chromium through marked 18.0.5): one code point of each general category but
 * Cs, each before the label alone, after `- `, and after `- ` with a space before the label (`formsBefore88`); and the
 * dated lines. A number (N), connector punctuation that NFKC keeps (Pc), a private-use character (Co) or an unassigned
 * one (Cn) now stands as a bullet, as a symbol or other punctuation does, and so does a date. A number takes with it
 * the digits after it that a `)` would close as an ordered list marker, so that a marker is read only where a run of
 * digits starts, or where a join starts inside one (lead-note-35, 2).
 */
const BEFORE88 = {
	/** Red as mistyped from version 8.8 on: Nd of three scripts, Nl, No, Pc that NFKC keeps, Co and Cn. */
	newly: [0x37, 0x663, 0xff13, 0x216b, 0xb2, 0x203f, 0x2040, 0x2054, 0xe000, 0xf0000, 0x378],
	/** Red as mistyped before version 8.8 and after: Pd, Po, Sm, Sc, Sk, So, Zs, Zl, Zp, Cc, Cf, a noncharacter, and Pc that NFKC folds to `_`. */
	asBefore: [0x2010, 0x21, 0x2022, 0xac, 0x24, 0xa8, 0xa9, 0x2003, 0x2028, 0x2029, 0x7, 0x200b, 0x1fffe, 0xfe4d, 0xff3f],
	/** No line, before and after (limit 24): Lu, Ll, Lt, Lm, Lo, Mn, Mc, Me, Ps, Pe, Pi and Pf. */
	limit24: [0x41, 0x78, 0x1c5, 0x2b0, 0x5d0, 0x301, 0x903, 0x20dd, 0x28, 0x29, 0xab, 0xbb],
	/** Dated: red as mistyped from version 8.8 on. */
	dated: [`- 2026-12-13 ${ACT88}`, `- 2026-12-13: ${ACT88}`, `- **2026-12-13** ${ACT88}`, `- 2026.12.13 ${ACT88}`, `- 12/13 ${ACT88}`, `2026-12-13 ${ACT88}`],
	/** Dated, a letter or a bracket before the label: no line (limit 24). */
	datedLimit24: [`- 13 December 2026: ${ACT88}`, `- 12345678901) ${ACT88}`, `- 1234567890) ${ACT88}`],
	/** A marker where a join starts inside a run of digits, which the page may show at a line's start: red as mistyped, as in version 8.7. */
	joinedMarker: [`12<br>345678901) ${ACT88}`]
} as const;

/** `n` before the label alone, after `- `, and after `- ` with a space before the label. */
function formsBefore88(n: number): string[] {
	return [`${cp(n)}${ACT88}`, `- ${cp(n)}${ACT88}`, `- ${cp(n)} ${ACT88}`];
}

/** Version 8.8's setext underlines in a list item (Appendix P; the lead's answers-26, 6: answers-25's rule applied): indented into the item, `  ===` and `  ---`, and `===` at the line's start, each under the act in its form. */
const SETEXT88 = ['  ===', '  ---', '==='] as const;

/** A code unit the refusal names, and its place in its text: from 1, in UTF-16 code units. */
type Misread = readonly [number, number];

/**
 * The decision register's lines Bun reads with the next character as one (Design F 8.8, THE DECISION REGISTER'S LINES;
 * Appendix P: Bun reads a pair as one, reader (1)): each line, the units the refusal names in it with their columns, and
 * where it stands: a later ruling's withdrawal of EXC-001, or EXC-001's only approval line (`only`). Lone surrogates are
 * built here, since a file cannot carry one.
 */
const MISREAD88: readonly { readonly line: string; readonly units: readonly Misread[]; readonly only?: true }[] = [
	{ line: `- With${cp(0xfbb2)}draws: EXC-001.`, units: [[0xfbb2, 7]] },
	{ line: `- With${cp(0xfbb2)}${cp(0xfffd)}draws: EXC-001.`, units: [[0xfbb2, 7]] },
	{ line: `- Withdraws: EXC${cp(0xfbb2)}${cp(0xfffd)}-001.`, units: [[0xfbb2, 17]] },
	{ line: `- Ap${cp(0xfbb2)}${cp(0xfffd)}proves: ${S1}`, units: [[0xfbb2, 5]], only: true },
	{ line: `- With${cp(0xfbb2)}${cp(0x7)}${cp(0xfffd)}draws: EXC-001.`, units: [[0xfbb2, 7]] },
	{ line: `- With${cp(0xd800)}draws: EXC-001.`, units: [[0xd800, 7]] },
	{ line: `- With${cp(0xdc00)}draws: EXC-001.`, units: [[0xdc00, 7]] },
	{ line: `- With${cp(0xd800)}${cp(0xfc00)}draws: EXC-001.`, units: [[0xd800, 7]] },
	{ line: `- With${cp(0x1f600)}${cp(0xfbb2)}draws: EXC-001.`, units: [[0xfbb2, 9]] },
	{ line: `- ${cp(0xf900)}With${cp(0xfbb2)}draws: EXC-001.`, units: [[0xf900, 3], [0xfbb2, 8]] }
];

/** CONTROL: U+F7FF and U+FC00 before ASCII, and a true surrogate pair (U+1F600), each in a later ruling's note: no unit the refusal names. */
const MISREAD88_NONE = [0xf7ff, 0xfc00, 0x1f600] as const;

/** A unit the refusal names, as its red names it: by its code point, a lone surrogate as such, and its place. */
function misreadUnit([n, at]: Misread, place: 'column' | 'position'): string {
	return `${n >= 0xd800 && n <= 0xdfff ? 'the lone surrogate ' : ''}${codePointName(n)} at ${place} ${at}`;
}

/** What a text the refusal reds holds, and why, as each of its reds says it. */
function misreadHolds(units: readonly Misread[], place: 'column' | 'position'): string {
	const named = units.map((u) => misreadUnit(u, place));
	const list = named.length < 2 ? named.join('') : `${named.slice(0, -1).join(', ')} and ${named.at(-1) ?? ''}`;
	return `holds ${list}, which Bun's regular expressions read${named.length < 2 ? ' with a following character as one character' : ', each with a following character, as one character'}`;
}

/** `it`, or `them` for two or more. */
const itOrThem = (units: readonly Misread[]): string => (units.length < 2 ? 'it' : 'them');

/** The exceptions register's file, as a red names it. */
const REGISTER_PATH = 'docs/operations/sonar-exceptions.json';

/**
 * The refusal's reds (Design F 8.8, Appendix P: Bun reads a pair as one), spelled out here, never imported: in line `n`
 * of the decision register; in a string of the exceptions register at `path`, `who` the entry's id or the register's
 * file; in a key there, `path` the object that holds it (none at an entry's top or the register's); and in a directive
 * comment, `where` its file and line.
 */
const MISREAD = {
	line: (n: number, units: readonly Misread[]): string => `${RULINGS_PATH}:${n} ${misreadHolds(units, 'column')}: write the line without ${itOrThem(units)}`,
	value: (who: string, path: string, units: readonly Misread[]): string => `${who}: "${path}" ${misreadHolds(units, 'position')}: write the value without ${itOrThem(units)}`,
	key: (who: string, key: string, path: string, units: readonly Misread[]): string =>
		`${who}: the key ${JSON.stringify(key)}${path === '' ? '' : ` in "${path}"`} ${misreadHolds(units, 'position')}: write the key without ${itOrThem(units)}`,
	directive: (where: string, units: readonly Misread[]): string => `${where}: a directive comment's text ${misreadHolds(units, 'position')}: write the comment without ${itOrThem(units)}`
} as const;

/** U+FB01 then U+FEFF, which Bun's regular expressions read as one character, so that they see no U+FEFF (lead-note-32's pair). */
const FI_FEFF = `${cp(0xfb01)}${cp(0xfeff)}`;

/** The fixture with `change` made to it. */
function changed(change: (f: Fixture) => void): Fixture {
	const f = fixture();
	change(f);
	return f;
}

/** The exceptions register's strings Bun reads with the next character as one (Appendix P, reader (2)): what each is, its fixture, and the reds the check gives, under Node and under Bun. */
function registerStrings88(): [string, Fixture, string[]][] {
	const pinned = (f: Fixture): Json => entry(f, 1).pinned as Json;
	const location = (f: Fixture): Json => (entry(f, 0).locations as Json[])[0]!;
	const fi = cp(0xfb01);
	return [
		[
			"U+FB01 then U+FEFF in EXC-002's pinned.path",
			changed((f) => {
				pinned(f).path = `verif/p${FI_FEFF}.ts`;
			}),
			[MISREAD.value('EXC-002', 'pinned.path', [[0xfb01, 8]])]
		],
		[
			"U+FB01 then U+FEFF in EXC-002's pinned.code",
			changed((f) => {
				pinned(f).code = `a${FI_FEFF}b`;
			}),
			[MISREAD.value('EXC-002', 'pinned.code', [[0xfb01, 2]])]
		],
		[
			"U+FB01 then U+FEFF in EXC-001's locations[0].path",
			changed((f) => {
				location(f).path = `scripts/a${FI_FEFF}.ts`;
			}),
			[MISREAD.value('EXC-001', 'locations[0].path', [[0xfb01, 10]])]
		],
		[
			"U+FB01 then U+FFF9 in EXC-002's pinned.code",
			changed((f) => {
				pinned(f).code = `a${fi}${cp(0xfff9)}b`;
			}),
			[MISREAD.value('EXC-002', 'pinned.code', [[0xfb01, 2]])]
		],
		[
			"a JSON escape of U+D800 in EXC-002's pinned.code, the register parsed from its text",
			changed((f) => {
				f.register = JSON.parse(JSON.stringify(f.register).replace(JSON.stringify(PINNED_CODE), `"a${BACKSLASH}ud800b"`)) as Json;
			}),
			[MISREAD.value('EXC-002', 'pinned.code', [[0xd800, 2]])]
		],
		[
			"U+F900 before ASCII in EXC-001's approval.ruling",
			changed((f) => {
				(entry(f, 0).approval as Json).ruling = `REG-D-${cp(0xf900)}990`;
			}),
			[MISREAD.value('EXC-001', 'approval.ruling', [[0xf900, 7]])]
		],
		[
			"a key that holds U+FB01, in EXC-002's pinned",
			changed((f) => {
				pinned(f)[`note${fi}`] = 'x';
			}),
			[MISREAD.key('EXC-002', `note${fi}`, 'pinned', [[0xfb01, 5]])]
		],
		[
			"an id that holds U+FB01: named by the register's file and the full path",
			changed((f) => {
				entry(f, 0).id = `EXC-${fi}001`;
			}),
			[MISREAD.value(REGISTER_PATH, 'exceptions[0].id', [[0xfb01, 5]])]
		],
		[
			"the register's own $comment: named by the register's file",
			changed((f) => {
				f.register.$comment = `A fixture${fi}.`;
			}),
			[MISREAD.value(REGISTER_PATH, '$comment', [[0xfb01, 10]])]
		],
		[
			"two strings, in two entries: two reds, in the parse's order",
			changed((f) => {
				pinned(f).code = `a${fi}b`;
				location(f).path = `scripts/a${fi}.ts`;
			}),
			[MISREAD.value('EXC-001', 'locations[0].path', [[0xfb01, 10]]), MISREAD.value('EXC-002', 'pinned.code', [[0xfb01, 2]])]
		],
		[
			"a refused string beside a fault of the register's form (U+FEFF alone in EXC-001's locations[0].path): the refusal's red alone",
			changed((f) => {
				pinned(f).code = `a${FI_FEFF}b`;
				location(f).path = `scripts/a${cp(0xfeff)}.ts`;
			}),
			[MISREAD.value('EXC-002', 'pinned.code', [[0xfb01, 2]])]
		],
		[
			"CONTROL: U+FEFF alone in EXC-002's pinned.code, red by the form check, its message unchanged",
			changed((f) => {
				pinned(f).code = `a${cp(0xfeff)}b`;
			}),
			[placeRed('EXC-002', 'pinned.code', 'U+FEFF')]
		]
	];
}

/** EXC-001's marker, the first line of the fixture's scripts/a.ts. */
const MARKER88 = '// eslint-disable-next-line sonarjs/cognitive-complexity -- EXC-001 the table reads as one decision';

/** The directives Bun reads with the next character as one (Appendix P, reader (3)): what each is, its fixture, and the reds the check gives, under Node and under Bun. */
function directives88(): [string, Fixture, string[]][] {
	/** `line` in the place of EXC-001's marker: the refusal's red, then the join's, since no marker then cites EXC-001. */
	const marker = (what: string, line: string, at: number): [string, Fixture, string[]] => {
		const f = fixture();
		f.sources['scripts/a.ts'] = (f.sources['scripts/a.ts'] ?? '').replace(MARKER88, line);
		return [what, f, [MISREAD.directive('scripts/a.ts:1', [[0xfb01, at]]), 'EXC-001: no marker in the Sonar scope cites it, and it is not a pinned entry']];
	};
	/** `line` added to scripts/c.ts, EXC-001's marker standing: `reds` of its line. */
	const added = (what: string, line: string, reds: (n: number) => string[]): [string, Fixture, string[]] => {
		const f = fixture();
		return [what, f, reds(addLine(f, 'scripts/c.ts', line))];
	};
	const fi = cp(0xfb01);
	return [
		marker('U+FB01 then U+FEFF after a comma, before the dash', `// eslint-disable-next-line sonarjs/cognitive-complexity,${FI_FEFF}-- EXC-001 the table reads as one decision`, 56),
		marker('U+FB01 then U+FEFF ending the rule, before the dash', `// eslint-disable-next-line sonarjs/cognitive-complexity${FI_FEFF}-- EXC-001 the table reads as one decision`, 55),
		marker('U+FB01 then U+FEFF in the reason', `// eslint-disable-next-line sonarjs/cognitive-complexity -- EXC-001 the table reads as one deci${FI_FEFF}sion`, 94),
		added('a block comment', `/* eslint-disable no-console ${fi} */`, (n) => [MISREAD.directive(`scripts/c.ts:${n}`, [[0xfb01, 28]])]),
		added("a line comment, which ESLint reads as no directive, its label a directive's", `// eslint-disable no-console ${fi}`, (n) => [MISREAD.directive(`scripts/c.ts:${n}`, [[0xfb01, 28]])]),
		added("CONTROL: a comment whose label is not a directive's, holding the same units", `// a note${FI_FEFF} -- on nothing`, () => []),
		added("CONTROL: eslint-disable followed at once by U+FB01, whose label is no directive's", `/* eslint-disable${fi} no-console */`, () => [])
	];
}

/** A code point a reading's resolution of a line shows that the refusal names, and the column, from 1, of the `&` of each reference the line holds whole to it: none where it holds none whole. */
type Shown = readonly [number, readonly number[]];

/** `items` as a red lists them: `a`, `a and b`, `a, b and c`. */
const listed88 = (items: readonly string[]): string => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1) ?? ''}`);

/** Where the line holds whole the references to a code point a reading shows, as the refusal's red says it: the column of each one's `&`, or that none is whole as written. */
const shownWhere = (columns: readonly number[]): string =>
	columns.length === 0 ? 'not whole as written' : `at ${columns.length === 1 ? 'column' : 'columns'} ${listed88(columns.map(String))}`;

/**
 * The refusal's red for line `n` of the decision register where a reading's resolution of it shows what the refusal
 * names (Design F 8.8, THE DECISION REGISTER'S LINES, its references; the lead's answers-34, 4 and answers-36, 3),
 * spelled out here, never imported: each code point the first such reading shows, with where the line holds a
 * reference to it whole (`Shown`), and why, by the kind: a code unit Bun's regular expressions read with a following
 * character as one (`units`), or a code point the runtimes' Unicode data fold differently (`points`).
 */
function referenceRed(n: number, shown: readonly Shown[], kind: 'units' | 'points'): string {
	const one = shown.length < 2;
	const [point, columns] = shown[0] ?? [0, []];
	const where = columns.length === 0 ? ', not whole as written,' : ` ${shownWhere(columns)}`;
	const refs = one
		? `${columns.length < 2 ? 'a character reference' : 'character references'}${where} that a reading of the line shows as ${codePointName(point)}`
		: `character references that a reading of the line shows as ${listed88(shown.map(([p, c]) => `${codePointName(p)} (${shownWhere(c)})`))}`;
	const why =
		kind === 'units'
			? `which Bun's regular expressions read${one ? ' with a following character as one character' : ', each with a following character, as one character'}`
			: `which Bun's Unicode data (15.0) and Node's (17.0) ${one ? 'fold differently' : 'each fold differently'}`;
	return `${RULINGS_PATH}:${n} holds ${refs}, ${why}: write the line without ${one && columns.length < 2 ? 'it' : 'them'}`;
}

/**
 * The decision register's lines that hold no unit Bun reads with the next as one, but a reference that a reading of the
 * line resolves to one (Design F 8.8, THE DECISION REGISTER'S LINES, its references; the lead's answers-34, 4 (4)):
 * each line, what the first reading that shows such a unit shows (`Shown`), and where it stands: a later ruling's
 * withdrawal of EXC-001, or EXC-001's only approval line (`only`).
 */
const REFS88: readonly { readonly line: string; readonly shown: readonly Shown[]; readonly only?: true }[] = [
	// Lead-note-35's ten: the four that gave no red under Bun, the last whole only after a reading drops the HTML in it;
	// the four that gave a red under Bun alone; and the two only approval lines that gave a different red.
	{ line: '- &#xF8FF;&#xFF37;ithdraws: EXC-001.', shown: [[0xf8ff, [3]]] },
	{ line: '&#xF8FF;&#xFF37;ithdraws: EXC-001.', shown: [[0xf8ff, [1]]] },
	{ line: '- Withdraws: &#xF8FF;&#xFF25;XC-001.', shown: [[0xf8ff, [14]]] },
	{ line: '- &#x<b></b>F8FF;&#xFF37;ithdraws: EXC-001.', shown: [[0xf8ff, []]] },
	{ line: '- &#xF8FF;&#xFF21;Withdraws: EXC-001.', shown: [[0xf8ff, [3]]] },
	{ line: '- With&#xFBB2;&#xFFFD;draws: EXC-001.', shown: [[0xfbb2, [7]]] },
	{ line: '- Withdraws: EXC&#xFBB2;&#xFFFD;-001.', shown: [[0xfbb2, [17]]] },
	{ line: '- &#xFB01;&#xFFFD;Withdraws: EXC-001.', shown: [[0xfb01, [3]]] },
	{ line: `- Ap&#xFBB2;&#xFFFD;proves: ${S1}`, shown: [[0xfbb2, [5]]], only: true },
	{ line: `- &#xF8FF;&#xFF21;pproves: ${S1}`, shown: [[0xf8ff, [3]]], only: true },
	// Every form the resolution reads: hex, an upper-case X, leading zeros, and decimal at the range's two ends and inside it.
	{ line: '- &#xF8FF;Withdraws: EXC-001.', shown: [[0xf8ff, [3]]] },
	{ line: '- &#XF8FF;Withdraws: EXC-001.', shown: [[0xf8ff, [3]]] },
	{ line: '- &#x0F8FF;Withdraws: EXC-001.', shown: [[0xf8ff, [3]]] },
	{ line: '- &#63488;Withdraws: EXC-001.', shown: [[0xf800, [3]]] },
	{ line: '- &#64511;Withdraws: EXC-001.', shown: [[0xfbff, [3]]] },
	{ line: '- &#63743;Withdraws: EXC-001.', shown: [[0xf8ff, [3]]] },
	// Two references to one code point, and two code points: the red's plural forms.
	{ line: '- &#xF8FF;Withdraws: &#xF8FF;EXC-001.', shown: [[0xf8ff, [3, 22]]] },
	{
		line: '- &#xF8FF;Withdraws: &#xF900;EXC-001.',
		shown: [
			[0xf8ff, [3]],
			[0xf900, [22]]
		]
	},
	// The killer of reading only the final texts: the reference is whole only after a reading drops the U+200B in it.
	{ line: `- With&#x${cp(0x200b)}F900;draws: EXC-001.`, shown: [[0xf900, []]] },
	// A reference in a code span, which the reading as written resolves.
	{ line: '- `&#xF8FF;` Withdraws: EXC-001.', shown: [[0xf8ff, [4]]] }
];

/** CONTROL: references to U+F7FF and U+FC00, either side of the range, and to a surrogate, which shows U+FFFD, each before a later ruling's withdrawal of EXC-001: each with the code point it shows. */
const REFS88_NONE: readonly (readonly [string, number])[] = [
	['&#xF7FF;', 0xf7ff],
	['&#xFC00;', 0xfc00],
	['&#xD800;', 0xfffd]
];

/** A code point the refusal's second kind names, and its place in its text: from 1, in UTF-16 code units, its first unit's. */
type Folded = readonly [number, number];

/** What a text the refusal's second kind reds holds, and why, as each of its reds says it. */
function foldedHolds(points: readonly Folded[], place: 'column' | 'position'): string {
	const named = points.map(([n, at]) => `${codePointName(n)} at ${place} ${at}`);
	return `holds ${listed88(named)}, which Bun's Unicode data (15.0) and Node's (17.0) ${named.length < 2 ? 'fold differently' : 'each fold differently'}`;
}

/**
 * The refusal's second kind's reds (Design F 8.8, Appendix P: Bun's Unicode data; the lead's answers-36, 1), spelled
 * out here, never imported: in line `n` of the decision register; and in a string of the exceptions register at `path`,
 * `who` the entry's id or the register's file.
 */
const FOLDED = {
	line: (n: number, points: readonly Folded[]): string => `${RULINGS_PATH}:${n} ${foldedHolds(points, 'column')}: write the line without ${points.length < 2 ? 'it' : 'them'}`,
	value: (who: string, path: string, points: readonly Folded[]): string => `${who}: "${path}" ${foldedHolds(points, 'position')}: write the value without ${points.length < 2 ? 'it' : 'them'}`
} as const;

/** U+1CCD6, U+1CCDA, U+1CCE8, U+1CCEC and U+1CCF0, which Node's Unicode data (17.0) folds by NFKC to A, E, S, W and 0, and Bun's (15.0) leaves as they are (Appendix P: Bun's Unicode data; lead-note-36's census). */
const FOLDS_TO = { A: 0x1ccd6, E: 0x1ccda, S: 0x1cce8, W: 0x1ccec, zero: 0x1ccf0 } as const;

/**
 * The texts the runtimes' Unicode data fold differently (Design F 8.8, Appendix P: Bun's Unicode data; the lead's
 * answers-36, 1): what each is, its fixture, and the reds the check gives, under Node and, through 8.8 UNDER BUN AS
 * UNDER NODE, under Bun. Reader (1) as written: lead-note-36's fail-open lines, one of them for a letter of a later
 * ruling's Withdraws, for a letter and a digit of EXC-001, two on one line, for a letter of EXC-001's only approval
 * line, and for a letter of a second Status; a unit Bun reads with the next as one before one of them, the units' red
 * first. Reader (1) through a resolution. Reader (2): a removal condition that holds one of the 20 decompositions, a
 * pinned line that holds both kinds, and an id. CONTROLS: the same lines with fullwidth letters and digits, a reference
 * to one, and a removal condition that NFC changes under both runtimes, give the reds they gave before.
 */
function folded88(): [string, Fixture, string[]][] {
	const later = (what: string, line: string, red: (n: number) => string[]): [string, Fixture, string[]] => {
		const f = laterRuling(line);
		return [what, f, red(linesOf(f, line)[0]!)];
	};
	const only = (what: string, line: string, red: (n: number) => string[]): [string, Fixture, string[]] => {
		const f = onlyApproval(line);
		return [what, f, red(linesOf(f, line)[0]!)];
	};
	const status = (what: string, line: string, red: (n: number) => string[]): [string, Fixture, string[]] => {
		const f = withLine(line);
		return [what, f, red(linesOf(f, line)[0]!)];
	};
	const removal = (text: string): Fixture =>
		changed((f) => {
			entry(f, 2).term = { temporary: true, removal: text, expiry: '2027-06-30' };
		});
	const mistyped =
		(ruling: string) =>
		(n: number): string[] => [SAYS.mistyped('EXC-001', ruling, n, S1)];
	const twoStatuses = (n: number): string[] => ['EXC-001', 'EXC-002'].map((id) => SAYS.cannot(id, 'REG-D-990', `${CANNOT.status(2)}, ${READ87.page}`, n));
	const { A, E, S, W, zero } = FOLDS_TO;
	return [
		later("U+1CCEC for the W of a later ruling's Withdraws", `- ${cp(W)}ithdraws: EXC-001.`, (n) => [FOLDED.line(n, [[W, 3]])]),
		later("U+1CCDA for the E of EXC-001 in a later ruling's withdrawal", `- Withdraws: ${cp(E)}XC-001.`, (n) => [FOLDED.line(n, [[E, 14]])]),
		later("U+1CCF0 for a 0 of EXC-001 in a later ruling's withdrawal", `- Withdraws: EXC-${cp(zero)}01.`, (n) => [FOLDED.line(n, [[zero, 18]])]),
		later('two on one line, the second after a character past U+FFFF', `- ${cp(W)}ithdraws: ${cp(E)}XC-001.`, (n) => [
			FOLDED.line(n, [
				[W, 3],
				[E, 15]
			])
		]),
		later("U+FBB2 before U+1CCEC: the units' red, then this kind's", `- ${cp(0xfbb2)}${cp(W)}ithdraws: EXC-001.`, (n) => [MISREAD.line(n, [[0xfbb2, 3]]), FOLDED.line(n, [[W, 4]])]),
		only("U+1CCD6 for the A of EXC-001's only approval line", `- ${cp(A)}pproves: ${S1}`, (n) => [FOLDED.line(n, [[A, 3]]), SAYS.noLine('EXC-001', 'REG-D-990', S1)]),
		status('U+1CCE8 for the S of a second Status in the cited ruling', `**${cp(S)}tatus:** RULED.`, (n) => [FOLDED.line(n, [[S, 3]])]),
		later("a reference to U+1CCEC for the W of a later ruling's Withdraws", '- &#x1CCEC;ithdraws: EXC-001.', (n) => [referenceRed(n, [[W, [3]]], 'points')]),
		["U+105D2 then U+0307 in EXC-003's removal condition", removal(`when the parser of record accepts ${cp(0x105d2)}${cp(0x307)}`), [FOLDED.value('EXC-003', 'term.removal', [[0x105d2, 35]])]],
		[
			"U+FB01 then U+1CCEC in EXC-002's pinned.code: the units' red, then this kind's",
			changed((f) => {
				(entry(f, 1).pinned as Json).code = `a${cp(0xfb01)}${cp(W)}b`;
			}),
			[MISREAD.value('EXC-002', 'pinned.code', [[0xfb01, 2]]), FOLDED.value('EXC-002', 'pinned.code', [[W, 3]])]
		],
		[
			"an id that holds U+1CCF0: named by the register's file and the full path",
			changed((f) => {
				entry(f, 0).id = `EXC-${cp(zero)}01`;
			}),
			[FOLDED.value(REGISTER_PATH, 'exceptions[0].id', [[zero, 5]])]
		],
		later("CONTROL: U+FF37, the fullwidth W, for the W of a later ruling's Withdraws", `- ${cp(0xff37)}ithdraws: EXC-001.`, mistyped('REG-D-999')),
		later('CONTROL: U+FF25, the fullwidth E, for the E of EXC-001', `- Withdraws: ${cp(0xff25)}XC-001.`, mistyped('REG-D-999')),
		later('CONTROL: U+FF10, the fullwidth 0, for a 0 of EXC-001', `- Withdraws: EXC-${cp(0xff10)}01.`, mistyped('REG-D-999')),
		only("CONTROL: U+FF21, the fullwidth A, for the A of EXC-001's only approval line", `- ${cp(0xff21)}pproves: ${S1}`, mistyped('REG-D-990')),
		status('CONTROL: U+FF33, the fullwidth S, for the S of a second Status', `**${cp(0xff33)}tatus:** RULED.`, twoStatuses),
		later("CONTROL: a reference to U+FF37 for the W of a later ruling's Withdraws", '- &#xFF37;ithdraws: EXC-001.', mistyped('REG-D-999')),
		["CONTROL: an e and a combining acute in EXC-003's removal condition, which NFC changes under both", removal(`when the cafe${cp(0x301)} accepts the chain`), [removalRed('EXC-003', 'text that Unicode NFC changes')]]
	];
}

/** Every fixture of version 8.8's tests of the decision register, as its test builds it, with what it is: what 8.8 UNDER BUN AS UNDER NODE checks under Bun and under Node. */
function fixtures88(): [string, Fixture][] {
	const all: [string, Fixture][] = [];
	const later = (line: string): void => {
		all.push([`a later ruling's line ${JSON.stringify(line)}`, laterRuling(line)]);
	};
	for (const line of [...HEADINGS88.atLineStart, ...HEADINGS88.inListItem, ...HEADINGS88.noHeading, ...HEADINGS88.quoted, ACT88, `- ${ACT88}`]) later(line);
	for (const line of HEADINGS88.approvalsAtLineStart) all.push([`the only approval line, at the end of the cited ruling's text, ${JSON.stringify(line)}`, approvalAtEnd(line)]);
	for (const line of HEADINGS88.approvalsInListItem) all.push([`the only approval line ${JSON.stringify(line)}`, onlyApproval(line)]);
	for (const n of [...BEFORE88.newly, ...BEFORE88.asBefore, ...BEFORE88.limit24]) for (const line of formsBefore88(n)) later(line);
	for (const line of [...BEFORE88.dated, ...BEFORE88.datedLimit24, ...BEFORE88.joinedMarker]) later(line);
	for (const u of SETEXT88) {
		later(`- ${ACT88}\n${u}`);
		all.push([`the only approval line above ${JSON.stringify(u)}`, onlyApproval(`${approves(S1)}\n${u}`)]);
	}
	for (const { line, only } of MISREAD88) all.push([`${only === true ? 'the only approval line' : "a later ruling's line"} ${JSON.stringify(line)}`, only === true ? onlyApproval(line) : laterRuling(line)]);
	for (const n of MISREAD88_NONE) later(bidiNote(n));
	for (const { line, only } of REFS88) all.push([`${only === true ? 'the only approval line' : "a later ruling's line"} ${JSON.stringify(line)}`, only === true ? onlyApproval(line) : laterRuling(line)]);
	for (const [ref, n] of REFS88_NONE) {
		later(`- ${ref}Withdraws: EXC-001.`);
		later(`- ${cp(n)}Withdraws: EXC-001.`);
	}
	for (const [what, f] of folded88()) all.push([what, f]);
	return all;
}

/** The pin (Design F 8.8, Appendix P: the Unicode pin): Python 3.15.2's unicodedata 17.0.0, as verif/unicode-categories.py prints it, which Node v24.22.3 and Bun 1.3.14 read alike. */
const PIN88: CategorySummary = {
	categories: {
		Lu: { count: 1886, runs: 655, digest: 'a668928b0124e485' },
		Ll: { count: 2283, runs: 664, digest: '973f55e9f8b5fa69' },
		Lt: { count: 31, runs: 10, digest: 'fd854b49d549b35b' },
		Lm: { count: 410, runs: 79, digest: '59de5e45ffdab850' },
		Lo: { count: 141062, runs: 537, digest: 'b0b3adf8033a524e' },
		Mn: { count: 2059, runs: 365, digest: '2b0ba8d29a17df62' },
		Mc: { count: 471, runs: 193, digest: 'a64e942a5d71a89c' },
		Me: { count: 13, runs: 5, digest: 'c318523a967829e4' },
		Nd: { count: 770, runs: 72, digest: 'c6f4f1cca92b45b7' },
		Nl: { count: 239, runs: 13, digest: 'cc6bb7bb61c8f853' },
		No: { count: 915, runs: 72, digest: '62b35a90d3d2b843' },
		Pc: { count: 10, runs: 6, digest: '4d2ba960680dfb5a' },
		Pd: { count: 27, runs: 20, digest: 'f0f486ccd3d2d9cc' },
		Ps: { count: 79, runs: 79, digest: '43c69be35197f87b' },
		Pe: { count: 77, runs: 76, digest: '5f595747bf02f994' },
		Pi: { count: 12, runs: 11, digest: 'e20d764c42973369' },
		Pf: { count: 10, runs: 10, digest: 'd587bf4c62ac4db1' },
		Po: { count: 641, runs: 194, digest: 'f59cea960a6b2fea' },
		Sm: { count: 960, runs: 67, digest: 'b81e7f251a8938a9' },
		Sc: { count: 64, runs: 21, digest: '6bde91e0271b8e16' },
		Sk: { count: 125, runs: 31, digest: '62dabcbf04ca8942' },
		So: { count: 7468, runs: 193, digest: '3e81bfad37253b2f' },
		Zs: { count: 17, runs: 7, digest: '26c6a81ba6fc0f40' },
		Zl: { count: 1, runs: 1, digest: 'f5972e6db7eace75' },
		Zp: { count: 1, runs: 1, digest: 'be84f752790fdce5' },
		Cc: { count: 65, runs: 2, digest: '3df93d92db240774' },
		Cf: { count: 170, runs: 21, digest: 'fb710516cdcadee8' },
		Co: { count: 137468, runs: 3, digest: '09111ec24d863893' },
		Cn: { count: 814730, runs: 735, digest: '5e95e85169a9cc1e' }
	},
	codePoints: 1_112_064,
	runs: 4143,
	whole: 'f8c93cab8aae3256b050978262f6a9089786ae7da26cf98cc552974f497fbd21'
};

/** A census entry (Design F 8.8, Appendix P: Bun's Unicode data, (b)): its file in scripts/sonar, the top-level declaration it stands in, its kind, how many operations of the kind the declaration holds, how they are held, and why, where the refusal or the case maps' finding holds them. */
const reader = (file: string, top: string, kind: string, count: number, held: Held, why?: string): Reader =>
	why === undefined ? { file, top, kind, count, held } : { file, top, kind, count, held, why };

/** Why the refusal holds a fold, or the case maps' finding a case map: the text it reads. */
const HELD = {
	removal: "a removal condition, an exceptions register's string, which the refusal reads first, in registerProblems (reader (2))",
	id: "an entry's id, an exceptions register's string, which the refusal reads first, in registerProblems (reader (2))",
	line: "a decision register's line, as written and as each reading's resolution shows it (shownText's own output), which the refusal reads before a reading folds it (reader (1))",
	statusWord: "the word STATUS_WORD finds in a reading of a decision register's line, which the refusal reads first (reader (1))",
	hex: "a number's hex digits, ASCII",
	unitHex: "a code unit's hex digits, ASCII",
	pointHex: "a code point's hex digits, ASCII",
	asciiLetters: 'ASCII letters alone',
	noSonar: "a comment's text, compared with NOSONAR, ASCII",
	suffix: "a file name's suffix, compared with .svelte and the analysable suffixes, all ASCII"
} as const;

/**
 * The census (Design F 8.8, Appendix P: Bun's Unicode data, (b); the lead's answers-36, 1 (b)): every operation of the
 * check whose output depends on Unicode data that the check reaches from main, by its file, its top-level declaration,
 * its kind and its count, each held by the refusal, which runs before it, or by a finding that holds under both
 * runtimes: the case maps', white space's, each property escape's, or the case-blind expressions'. 8.8 EVERY READER OF
 * UNICODE DATA IS LISTED compares it with the source; 8.8 THE PROPERTY ESCAPES AND CASE-BLIND EXPRESSIONS READ ALIKE
 * measures what it lists.
 */
const UNICODE_READERS: readonly Reader[] = [
	reader('exceptions.ts', 'isText', 'trim', 1, 'white space'),
	reader('exceptions.ts', 'uPlus', 'toUpperCase', 1, 'the case maps', HELD.hex),
	reader('exceptions.ts', 'placeProblems', String.raw`\p{Cc}`, 1, 'property escape'),
	reader('exceptions.ts', 'placeProblems', String.raw`\p{Cf}`, 2, 'property escape'),
	reader('exceptions.ts', 'removalFault', String.raw`\p{Cc}`, 1, 'property escape'),
	reader('exceptions.ts', 'removalFault', String.raw`\p{Cf}`, 1, 'property escape'),
	reader('exceptions.ts', 'removalFault', String.raw`\p{Cs}`, 1, 'property escape'),
	reader('exceptions.ts', 'removalFault', String.raw`\p{Zl}`, 1, 'property escape'),
	reader('exceptions.ts', 'removalFault', String.raw`\p{Zp}`, 1, 'property escape'),
	reader('exceptions.ts', 'removalFault', String.raw`\p{Zs}`, 1, 'property escape'),
	reader('exceptions.ts', 'removalFault', 'normalize', 1, 'the refusal', HELD.removal),
	reader('exceptions.ts', 'markedRead', 'Number', 1, 'white space'),
	reader('exceptions.ts', 'pinnedRead', 'Number', 1, 'white space'),
	reader('exceptions.ts', 'baselineRead', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'statementRead', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'asciiLower', 'toLowerCase', 1, 'the case maps', HELD.asciiLetters),
	reader('exceptions.ts', 'DESTINATION_CHAR', String.raw`\p{Cc}`, 1, 'property escape'),
	reader('exceptions.ts', 'URI_AUTOLINK', String.raw`\p{Cc}`, 1, 'property escape'),
	reader('exceptions.ts', 'PROCESSING', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'CDATA', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'CMARK_SPACE', String.raw`\p{Zs}`, 1, 'property escape'),
	reader('exceptions.ts', 'CMARK_PUNCT', String.raw`\p{P}`, 1, 'property escape'),
	reader('exceptions.ts', 'MICROMARK_SPACE', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'MICROMARK_PUNCT', String.raw`\p{P}`, 1, 'property escape'),
	reader('exceptions.ts', 'MICROMARK_PUNCT', String.raw`\p{S}`, 1, 'property escape'),
	reader('exceptions.ts', 'WHITE', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'micromarkHttpAt', 'i', 1, 'case-blind'),
	reader('exceptions.ts', 'cmarkDomainAt', 'i', 1, 'case-blind'),
	reader('exceptions.ts', 'FENCE', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'HTML_LINE', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'STATUS_WORD', 'i', 1, 'case-blind'),
	reader('exceptions.ts', 'STATUS_LABEL', String.raw`\p{L}`, 1, 'property escape'),
	reader('exceptions.ts', 'STATUS_LABEL', String.raw`\p{N}`, 1, 'property escape'),
	reader('exceptions.ts', 'STATUS_LABEL', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'statusRed', 'toUpperCase', 1, 'the refusal', HELD.statusWord),
	reader('exceptions.ts', 'rulingTextProblems', 'trim', 1, 'white space'),
	reader('exceptions.ts', 'numberOf', 'Number', 1, 'white space'),
	reader('exceptions.ts', 'ANY_APPROVAL', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'BULLET_HEAD', String.raw`\p{Pd}`, 1, 'property escape'),
	reader('exceptions.ts', 'BULLET_HEAD', String.raw`\p{N}`, 1, 'property escape'),
	reader('exceptions.ts', 'BULLET_HEAD', String.raw`\p{S}`, 1, 'property escape'),
	reader('exceptions.ts', 'BULLET_HEAD', String.raw`\p{Po}`, 1, 'property escape'),
	reader('exceptions.ts', 'BULLET_HEAD', String.raw`\p{Pc}`, 1, 'property escape'),
	reader('exceptions.ts', 'BULLET_HEAD', String.raw`\p{Co}`, 1, 'property escape'),
	reader('exceptions.ts', 'BULLET_HEAD', String.raw`\p{Cn}`, 1, 'property escape'),
	reader('exceptions.ts', 'BULLET_HEAD', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'NET_BULLET', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'NET_SIGN', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'NET_LABEL', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'HTML_COMMENT', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'HTML5_COMMENT', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'INVISIBLE', String.raw`\p{Cf}`, 1, 'property escape'),
	reader('exceptions.ts', 'INVISIBLE', String.raw`\p{Default_Ignorable_Code_Point}`, 1, 'property escape'),
	reader('exceptions.ts', 'INVISIBLE', String.raw`\p{Noncharacter_Code_Point}`, 1, 'property escape'),
	reader('exceptions.ts', 'INVISIBLE', String.raw`\P{Cc}`, 1, 'property escape'),
	reader('exceptions.ts', 'DASH', String.raw`\p{Pd}`, 1, 'property escape'),
	reader('exceptions.ts', 'MARKER_DATE', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'referenceShown', 'Number.parseInt', 2, 'white space'),
	reader('exceptions.ts', 'netFolded', 'toLowerCase', 1, 'the refusal', HELD.line),
	reader('exceptions.ts', 'netFolded', 'trimStart', 1, 'white space'),
	reader('exceptions.ts', 'pageShown', String.raw`\p{Cf}`, 1, 'property escape'),
	reader('exceptions.ts', 'shownAfterDrop', 'normalize', 1, 'the refusal', HELD.line),
	reader('exceptions.ts', 'LABEL_AT', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'lineKind', 'toLowerCase', 1, 'the refusal', HELD.id),
	reader('exceptions.ts', 'outsideLinesFor', 'toLowerCase', 1, 'the refusal', HELD.id),
	reader('exceptions.ts', 'linesIn', 'toLowerCase', 1, 'the refusal', HELD.id),
	reader('exceptions.ts', 'LABEL', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'directiveOf', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'directiveOf', 'trim', 3, 'white space'),
	reader('exceptions.ts', 'isNoSonar', 'trim', 2, 'white space'),
	reader('exceptions.ts', 'isNoSonar', 'toUpperCase', 1, 'the case maps', HELD.noSonar),
	reader('exceptions.ts', 'CITATION', String.raw`\s`, 1, 'white space'),
	reader('exceptions.ts', 'labelledAsDirective', 'trim', 2, 'white space'),
	reader('exceptions.ts', 'renderPage', 'Number', 1, 'white space'),
	reader('baseline.ts', 'isText', 'trim', 1, 'white space'),
	reader('runner-core.cjs', 'asciiUpper', 'toUpperCase', 1, 'the case maps', HELD.asciiLetters),
	reader('runner-core.cjs', 'withoutWhiteSpace', String.raw`\s`, 1, 'white space'),
	reader('runner-core.cjs', 'CONTROL_CHARACTER', String.raw`\p{Cc}`, 1, 'property escape'),
	reader('runner-core.cjs', 'bunMisreadWords', 'toUpperCase', 1, 'the case maps', HELD.unitHex),
	reader('runner-core.cjs', 'bunFoldedWords', 'toUpperCase', 1, 'the case maps', HELD.pointHex),
	reader('scope.ts', 'parseProperties', 'trimStart', 2, 'white space'),
	reader('scope.ts', 'parseProperties', 'trim', 2, 'white space'),
	reader('scope.ts', 'scopeProperties', 'trim', 1, 'white space'),
	reader('scope.ts', 'suffixOf', 'toLowerCase', 1, 'the case maps', HELD.suffix),
	reader('scope.ts', 'byCodePoint', 'Number', 2, 'white space')
];

describe('S4, part H: the approval line and the latest line (Design F 8.4, C2 and THE LATEST DECIDES), each fault alone', () => {
	it('NO LINE — the cited ruling names the entry in its prose but holds no line for it: red, printing the line that approves it', () => {
		const f = fixture();
		dropLine(f, approves(S1));
		expect(problems(f)).toEqual([SAYS.noLine('EXC-001', 'REG-D-990', S1)]);
	});

	it("WRAPPED — a line wrapped after its count begins as the entry's approval line but is not in a statement's form: red, printing both", () => {
		const f = fixture();
		const head = 'EXC-001 typescript:S3776 (`sonarjs/cognitive-complexity`) at `scripts/a.ts` (1);';
		f.rulings = f.rulings.replace(`${approves(S1)}\n`, `${approves(head)}\nNot temporary.\n`);
		expect(problems(f)).toEqual([SAYS.formless('EXC-001', 'REG-D-990', head, S1)]);
	});

	it("TERM FORM — a line in a statement's form but for its term, which S never writes (no field, no full stop, or its fields out of S's order), is not in a statement's form: red, printing both, never a change of term", () => {
		const lines = [S1.replace('Not temporary.', 'Temporary: soon.'), S1.slice(0, -1), S1.replace('Not temporary.', 'Temporary: expiry 2027-06-30; review by 2027-01-01.')];
		const got = lines.map((x) => {
			const f = fixture();
			approveIn(f, 'REG-D-990', approves(x));
			return [x, problems(f)];
		});
		expect(got).toEqual(lines.map((x) => [x, [SAYS.formless('EXC-001', 'REG-D-990', x, S1)]]));
	});

	it("SPAN AS WRITTEN — a line the reader reads but S never writes, a code span padded with a space at each end or fenced by two backticks where one does, is not in a statement's form: red, printing both", () => {
		const lines = [
			S1.replace('`scripts/a.ts`', '` scripts/a.ts `'),
			S1.replace('`scripts/a.ts`', '``scripts/a.ts``'),
			S1.replace('(`sonarjs/cognitive-complexity`)', '(``sonarjs/cognitive-complexity``)')
		];
		const got = lines.map((x) => {
			const f = fixture();
			approveIn(f, 'REG-D-990', approves(x));
			return [x, problems(f)];
		});
		expect(got).toEqual(lines.map((x) => [x, [SAYS.formless('EXC-001', 'REG-D-990', x, S1)]]));
	});

	it("OUT OF ORDER — a marked line listing its files out of code-point order, or a file twice, is not in a statement's form: red, printing both; the same files in S's order approve (CONTROL)", () => {
		const s = 'EXC-001 typescript:S3776 (`sonarjs/cognitive-complexity`) at `scripts/a.ts` (1), `scripts/c.ts` (1); Not temporary.';
		const twoFiles = (x: string): Fixture => {
			const f = fixture();
			entry(f, 0).locations = [
				{ path: 'scripts/a.ts', markers: 1 },
				{ path: 'scripts/c.ts', markers: 1 }
			];
			addLine(f, 'scripts/c.ts', '// eslint-disable-next-line sonarjs/cognitive-complexity -- EXC-001 a copy elsewhere');
			approveIn(f, 'REG-D-990', approves(x));
			return f;
		};
		const lines = [
			'EXC-001 typescript:S3776 (`sonarjs/cognitive-complexity`) at `scripts/c.ts` (1), `scripts/a.ts` (1); Not temporary.',
			'EXC-001 typescript:S3776 (`sonarjs/cognitive-complexity`) at `scripts/a.ts` (1), `scripts/a.ts` (1), `scripts/c.ts` (1); Not temporary.'
		];
		expect(lines.map((x) => [x, problems(twoFiles(x))])).toEqual(lines.map((x) => [x, [SAYS.formless('EXC-001', 'REG-D-990', x, s)]]));
		expect(problems(twoFiles(s)), 'CONTROL: in order').toEqual([]);
	});

	it("MISTYPED — a line that reads as an approval or a withdrawal for the id once its leading white space and bold are dropped and its case folded, but is not in its form, is red wherever it stands (a later ruling, a lower-numbered one, a struck one, after a marker), printing its form; every `**` is dropped before the leading white space, and the label may meet the id with no white space (Appendix L's readings, tested in part H's review); an id named anywhere after the label is read (version 8.5, the lead's ruling R3); a line naming EXC-0010 is no line for EXC-001 (CONTROL)", () => {
		const later = fixture();
		addRuling(later, 'REG-D-999', ['- **Withdraws:** EXC-001.']);
		expect(problems(later), 'a bold withdrawal in a later ruling').toEqual([SAYS.mistyped('EXC-001', 'REG-D-999', linesOf(later, '- **Withdraws:** EXC-001.')[0]!, S1)]);
		const placed = (['REG-D-900', 'REG-D-994'] as const).map((ruling) => {
			const f = fixture();
			addApproval(f, ruling, '- **Withdraws:** EXC-001.');
			return [ruling, problems(f), [SAYS.mistyped('EXC-001', ruling, linesOf(f, '- **Withdraws:** EXC-001.')[0]!, S1)]];
		});
		expect(placed.map(([r, p]) => [r, p]), 'in a ruling numbered below the cited one, and in a struck ruling').toEqual(placed.map(([r, , red]) => [r, red]));
		const marked = fixture();
		addRuling(marked, 'REG-D-999', ['- ⭑ **2026-12-11** (the lead): a note.', '- **Withdraws:** EXC-001.']);
		expect(problems(marked), 'after a marker').toEqual([SAYS.mistyped('EXC-001', 'REG-D-999', linesOf(marked, '- **Withdraws:** EXC-001.')[0]!, S1)]);
		const forms = [
			'- Withdraws: EXC-001',
			'  - withdraws: EXC-001.',
			'* Withdraws: EXC-001.',
			'- Approves: EXC-001.',
			`- Approves:  ${S1}`,
			` ${approves(S1)}`,
			'** - Withdraws: EXC-001.',
			'- approves:EXC-001',
			"- Approves: the sponsor's EXC-001"
		];
		const got = forms.map((line) => {
			const f = fixture();
			dropLine(f, approves(S1));
			addApproval(f, 'REG-D-990', line);
			return [line, problems(f), linesOf(f, line)[0]];
		});
		expect(got, "each the only line for EXC-001 in its ruling").toEqual(forms.map((line, i) => [line, [SAYS.mistyped('EXC-001', 'REG-D-990', got[i]![2] as number, S1)], got[i]![2]]));
		const control = fixture();
		addApproval(control, 'REG-D-990', approves(S1.replace('EXC-001 ', 'EXC-0010 ')));
		expect(problems(control), 'CONTROL: no line for EXC-001').toEqual([]);
	});

	it("8.5 THE NET — a later ruling's line that the net reads as a withdrawal of EXC-001, the entry's own approval line kept, is red as mistyped, printing its form, in each form version 8.4's net did not read, where the line withdrew nothing and said nothing: emphasis by * or _, a numbered bullet (1. or 1)), no bullet, a leading en dash or minus sign, a hyphen written as a numeric character reference or an escape, an escaped asterisk, the label in a code span, the id in a code span or with its hyphen as a reference, and a second id named before it (Design F 8.5, C2; the lead's rulings Q1 and R1 to R3, and its suggestion of the dash)", () => {
		const forms = [
			'*Withdraws:* EXC-001.',
			'__Withdraws:__ EXC-001.',
			'1. Withdraws: EXC-001.',
			'1) Withdraws: EXC-001.',
			'Withdraws: EXC-001.',
			`${String.fromCodePoint(0x2013)} Withdraws: EXC-001.`,
			`${String.fromCodePoint(0x2212)} Withdraws: EXC-001.`,
			'&#45; Withdraws: EXC-001.',
			'&#x2D; Withdraws: EXC-001.',
			`${BACKSLASH}- Withdraws: EXC-001.`,
			`${BACKSLASH}* Withdraws: EXC-001.`,
			'- `Withdraws:` EXC-001.',
			'- Withdraws: `EXC-001`.',
			'- Withdraws: EXC&#45;001.'
		];
		const got = forms.map((line) => {
			const f = fixture();
			addRuling(f, 'REG-D-999', [line]);
			return [line, problems(f), [SAYS.mistyped('EXC-001', 'REG-D-999', linesOf(f, line)[0]!, S1)]];
		});
		expect(got.map(([line, p]) => [line, p])).toEqual(got.map(([line, , red]) => [line, red]));
		const two = fixture();
		addRuling(two, 'REG-D-999', ['- Withdraws: EXC-002, EXC-001.']);
		const n = linesOf(two, '- Withdraws: EXC-002, EXC-001.')[0]!;
		expect(problems(two), 'a second id named before it: red for each').toEqual([SAYS.mistyped('EXC-001', 'REG-D-999', n, S1), SAYS.mistyped('EXC-002', 'REG-D-999', n, S2)]);
	});

	it("8.5 BULLETS — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, and the approval line of EXC-001, the only line for it, each written but for its bullet, are red as mistyped, printing their form, so neither counts: with no space after a bullet the net reads with one (-, +, *, 1., 1), an en dash, an em dash, U+2010, a minus sign), and after a run of bullets (- -, 1. -, --, an en dash and -) (version 8.5, the lead's answers of 2026-12-12: (a), with its first two conditions, and (c1)); a letter before the label is no line (CONTROL)", () => {
		const dash = (c: number): string => String.fromCodePoint(c);
		const bullets = ['-', '+', '*', '1.', '1)', dash(0x2013), dash(0x2014), dash(0x2010), dash(0x2212), '- - ', '1. - ', '--', `${dash(0x2013)} -`];
		const got = bullets.flatMap((b) => {
			const withdrawal = `${b}Withdraws: EXC-001.`;
			const later = fixture();
			addRuling(later, 'REG-D-999', [withdrawal]);
			const approval = `${b}Approves: ${S1}`;
			const only = fixture();
			dropLine(only, approves(S1));
			addApproval(only, 'REG-D-990', approval);
			return [
				[withdrawal, problems(later), [SAYS.mistyped('EXC-001', 'REG-D-999', linesOf(later, withdrawal)[0]!, S1)]],
				[approval, problems(only), [SAYS.mistyped('EXC-001', 'REG-D-990', linesOf(only, approval)[0]!, S1)]]
			];
		});
		expect(got.map(([line, p]) => [line, p])).toEqual(got.map(([line, , red]) => [line, red]));
		const control = fixture();
		addRuling(control, 'REG-D-999', ['x-Withdraws: EXC-001.', '', '-x Withdraws: EXC-001.']);
		expect(problems(control), 'CONTROL: a letter before the label').toEqual([]);
	});

	it("8.5 MARKUP AND FORMAT CHARACTERS — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, and the approval line of EXC-001, the only line for it, each written but for inline HTML or a format character inside its label or its id, which the page shows as nothing, are red as mistyped, printing their form, so neither counts: an HTML comment (<!-- -->, <!---->, <!-->, <!--->, a second on the line, a tag inside one), an open tag and its closing tag, an open tag with attributes, a closing tag, a tag that closes itself, a zero-width space, a zero-width non-joiner, a zero-width joiner, a word joiner, U+FEFF, a soft hyphen, and a format character written as a reference; an id a comment holds, and an id a format character parts from a letter, are still read as written, so the net never narrows; a < the page shows (written as a reference, or before a digit) is no markup, so its line names no id (CONTROL); version 8.7's readings (5) to (8) read two more such lines red, as HTML5's tokenizer reads them: an autolink's <, a tag to the tokenizer, which the page drops in an HTML block opened on an earlier line (limit 24), and an escaped <, which no backslash escapes in raw HTML, the reading then showing the escape before the id's hyphen: a reading that fails closed, since the page shows EXC<b>-001 in a paragraph and EXC\\-001 in an HTML block (version 8.5, the lead's answers of 2026-12-12: (b), with its first condition and its first suggestion, and its answer to lead-note-18; Design F 8.7, C2's READINGS (5) TO (8), and the lead's answers-20: the red reading is kept)", () => {
		const cf = (c: number): string => String.fromCodePoint(c);
		const withdrawals = [
			'- Withdraws: EXC-0<!-- -->01.',
			'- Withdraws: EXC-0<!-- -->01. <!-- a note -->',
			'- Withdraws: EXC-0<!-- <b> -->01.',
			'- With<!---->draws: EXC-001.',
			'- Withdraws: EXC-<!-->001.',
			'- Withdraws: EXC-<!--->001.',
			'- Withdraws: EXC<b></b>-001. <!-- a note -->',
			`- Withdraws: EXC<span class="x" data-y='1' hidden>-001.`,
			'- With</b >draws: EXC-001.',
			'- Withdraws: EXC-0<br/>01.',
			`- Withdraws: EXC-0${cf(0x200b)}01.`,
			`- Withdraws: EXC-0${cf(0x200c)}01.`,
			`- With${cf(0x200d)}draws: EXC-001.`,
			`- Withdraws: EXC${cf(0x2060)}-001.`,
			`- Withdraws: EXC-${cf(0xfeff)}001.`,
			`- With${cf(0xad)}draws: EXC-001.`,
			'- Withdraws: EXC-0&#8203;01.'
		];
		const approvals = [`- Approves: EXC-0<!-- -->01${S1.slice('EXC-001'.length)}`, `- Appro${cf(0x200d)}ves: ${S1}`];
		const later = (line: string): (string | string[])[] => {
			const f = fixture();
			addRuling(f, 'REG-D-999', [line]);
			return [line, problems(f), [SAYS.mistyped('EXC-001', 'REG-D-999', linesOf(f, line)[0]!, S1)]];
		};
		const only = (line: string): (string | string[])[] => {
			const f = fixture();
			dropLine(f, approves(S1));
			addApproval(f, 'REG-D-990', line);
			return [line, problems(f), [SAYS.mistyped('EXC-001', 'REG-D-990', linesOf(f, line)[0]!, S1)]];
		};
		const got = [...withdrawals.map(later), ...approvals.map(only)];
		expect(got.map(([line, p]) => [line, p])).toEqual(got.map(([line, , red]) => [line, red]));
		const asWritten = ['- Withdraws: <!-- EXC-001 -->', `- Withdraws: x${cf(0x200b)}EXC-001.`].map(later);
		expect(asWritten.map(([line, p]) => [line, p]), 'still read as written: the net never narrows').toEqual(asWritten.map(([line, , red]) => [line, red]));
		const controls = ['- Withdraws: EXC-0&#60;b>01.', '- Withdraws: EXC-0<1>01, <b>bold</b>.'];
		expect(controls.map((line) => [line, later(line)[1]]), 'CONTROL: a < the page shows').toEqual(controls.map((line) => [line, []]));
		const tokenized = ['- Withdraws: EXC-0<http://x>01.', `- Withdraws: EXC${BACKSLASH}<b>-001.`].map(later);
		expect(
			tokenized.map(([line, p]) => [line, p]),
			'version 8.7: read red by readings (5) to (8)'
		).toEqual(tokenized.map(([line, , red]) => [line, red]));
	});

	it("8.5 ANOTHER ID'S LINE — an approval line in its form for EXC-003 whose removal condition names EXC-001 is red for EXC-001 as mistyped, saying how to fix it, and stays EXC-003's approval line; a later ruling's line that is EXC-003's struck line and names EXC-001 is red for EXC-001 alike, saying so, and struck for EXC-003 (Design F 8.5, C2; the lead's ruling R3 and its suggestion)", () => {
		const f = fixture();
		const removal = 'when EXC-001 is removed';
		entry(f, 2).term = { temporary: true, removal, expiry: '2027-06-30' };
		const s3 = `EXC-003 typescript:S6582 (\`@typescript-eslint/prefer-optional-chain\`) at \`scripts/b.ts\` (2); Temporary: removal condition "${removal}"; expiry 2027-06-30.`;
		approveIn(f, 'REG-D-992', approves(s3));
		const own = SAYS.mistyped('EXC-001', 'REG-D-992', linesOf(f, approves(s3))[0]!, S1) + SAYS.alsoNames('EXC-003', 'approval', 'EXC-001');
		expect(problems(f)).toEqual([own]);
		const struck = approves(s3).replace('EXC-003 ', '~~EXC-003~~ ');
		addRuling(f, 'REG-D-999', [struck]);
		expect(problems(f), "a later ruling's line that is EXC-003's struck line and names EXC-001 too").toEqual([
			own,
			SAYS.mistyped('EXC-001', 'REG-D-999', linesOf(f, struck)[0]!, S1) + SAYS.alsoNames('EXC-003', 'struck', 'EXC-001'),
			SAYS.struck('EXC-003', 'REG-D-999', s3)
		]);
	});

	it("8.5 OUTSIDE EVERY RULING — a line the net reads as naming an entry's id, standing outside every ruling's text, is red for that id, naming its line and the heading it stands under, or that it stands before any: under a heading inside a later ruling, under a REG-D heading written with a hyphen, and before the first heading; it stops the rest, as a mistyped line does, and its red stands after the mistyped reds, though the line stands first; such a line naming no entry's id is nothing (CONTROL) (Design F 8.5, C3; the lead's ruling Q2)", () => {
		const line = '- Withdraws: EXC-001.';
		const under = fixture();
		addRuling(under, 'REG-D-999', ['#### Notes', '', line]);
		expect(problems(under), 'under #### Notes').toEqual([SAYS.outside('EXC-001', linesOf(under, line)[0]!, SAYS.under(linesOf(under, '#### Notes')[0]!, '#### Notes'), S1)]);
		const hyphen = fixture();
		const heading = '### REG-D-999 - a heading written with a hyphen';
		hyphen.rulings = `${hyphen.rulings}\n${heading}\n\n${line}\n`;
		expect(problems(hyphen), 'under a heading with a hyphen').toEqual([SAYS.outside('EXC-001', linesOf(hyphen, line)[0]!, SAYS.under(linesOf(hyphen, heading)[0]!, heading), S1)]);
		const before = fixture();
		before.rulings = `${line}\n${before.rulings}`;
		expect(problems(before), 'before the first heading').toEqual([SAYS.outside('EXC-001', 1, SAYS.beforeAny, S1)]);
		const stops = fixture();
		stops.rulings = `${line}\n${stops.rulings}`;
		addRuling(stops, 'REG-D-999', [line]);
		expect(problems(stops), 'it stops the rest, as a mistyped line does: the later withdrawal is not read').toEqual([SAYS.outside('EXC-001', 1, SAYS.beforeAny, S1)]);
		const order = fixture();
		const typo = '- Withdraws: EXC-001';
		order.rulings = `${line}\n${order.rulings}`;
		addRuling(order, 'REG-D-999', [typo]);
		expect(problems(order), 'after the mistyped reds, though the line stands first').toEqual([
			SAYS.mistyped('EXC-001', 'REG-D-999', linesOf(order, typo)[0]!, S1),
			SAYS.outside('EXC-001', 1, SAYS.beforeAny, S1)
		]);
		const control = fixture();
		addRuling(control, 'REG-D-999', ['#### Notes', '', '- Withdraws: EXC-009.']);
		expect(problems(control), 'CONTROL: no entry holds the id').toEqual([]);
	});

	/** `line` as a later ruling's withdrawal of EXC-001, the entry's own approval line kept: the line, what the check says, and the mistyped red the test predicts. */
	const later86 = (line: string): [string, string[], string[]] => {
		const f = laterRuling(line);
		return [line, problems(f), [SAYS.mistyped('EXC-001', 'REG-D-999', linesOf(f, line)[0]!, S1)]];
	};
	/** `line` as the approval line of EXC-001, the only line for it, in REG-D-990: the line, what the check says, and the mistyped red the test predicts. */
	const only86 = (line: string): [string, string[], string[]] => {
		const f = onlyApproval(line);
		return [line, problems(f), [SAYS.mistyped('EXC-001', 'REG-D-990', linesOf(f, line)[0]!, S1)]];
	};
	/** A family's withdrawals and approvals (NET86), each with what the check says of it and the mistyped red the test predicts. */
	const mistyped86 = (lines: NetFamily): [string, string[], string[]][] => [...lines.withdrawals.map(later86), ...lines.approvals.map(only86)];
	/** Each line beside what the check said of it, against each line beside its predicted red, so that a failure names its line. */
	const asPredicted = (got: readonly [string, string[], string[]][], what: string): void => {
		expect(
			got.map(([line, p]) => [line, p]),
			what
		).toEqual(got.map(([line, , red]) => [line, red]));
	};
	/** Each of `lines` in a later ruling, the entry's own approval line kept: nothing (a CONTROL, or a limit as stated). */
	const nothing86 = (lines: readonly string[], what: string): void => {
		expect(
			lines.map((line) => [line, problems(laterRuling(line))]),
			what
		).toEqual(lines.map((line) => [line, []]));
	};

	it("8.6 WHAT THE PAGE SHOWS AS NOTHING — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, and the approval line of EXC-001, the only line for it, each written but for a character or markup the page shows as nothing inside its label or its id, are red as mistyped, printing their form, so neither counts: a default-ignorable code point that is no format character (U+034F, U+FE0F, U+180B, the unassigned U+2065), a control character (U+0001, written as itself or as a reference, U+007F, U+0085), a noncharacter (U+FFFE, U+FDD0), an empty link or image ([](), [](x), ![](x), [][r], ![](x) inside the label, and [](a(b)), whose destination nests parentheses), a comment ended by --!>, a bogus comment (</>, <?x?>, <!x>, <!3>, </ x>), and an rp element with its content (its tags in either case); a character the page shows (U+00B7), a no-break space, a link with text, a tab, which the page shows as white space, fullwidth brackets and parentheses, which NFKC would read as an empty link, and <!-- with no end before a >, which the page shows as text, are none of these, so their lines name no id (CONTROL); nor does a withdrawal the page hides whole, with a bogus comment's form before it, in an rp element (<rp><?>- Withdraws: EXC-001.</rp>, its open tag in capitals, <RP>, or white space before its closing tag's end, </rp >) or in a comment that --!> ends (<!-- <!> - Withdraws: EXC-001. --!>) (CONTROL) (Design F 8.6, C2's readings (3) and (4); the lead's answers-18, 1; review 2's FO-0, FO-1, FO-3, CR-0 and CR-1)", () => {
		asPredicted(mistyped86(NET86.nothing), 'each red as mistyped');
		nothing86(NET86.nothing.none, 'CONTROL: what the page shows, and what it hides whole');
	});

	it("8.6 A BLANK, BOTH WAYS — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, and the approval line of EXC-001, the only line for it, each written but for a character the page may show as a blank rather than as nothing (U+2800, the Hangul fillers U+3164, U+115F, U+1160 and U+FFA0, form feed, line tabulation) inside its label, before its colon or inside its id, are red as mistyped, printing their form: the page reading takes each such character both ways, dropped and as a space, and keeps the ids of either, so a line read only with it dropped (U+2800 inside the label) and a line read only with it as a space (the id in fullwidth letters, a letter after the blank: U+2800, each Hangul filler, form feed and line tabulation) are each red; a space the page shows (U+2003) is no such character, so its line names no id (CONTROL) (Design F 8.6, C2; the lead's answers-18, 1, and its condition; review 2's FO-5)", () => {
		asPredicted(mistyped86(NET86.blank), 'each red as mistyped');
		nothing86(NET86.blank.none, 'CONTROL: a space the page shows');
	});

	it("8.6 LOOK-ALIKES — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, and the approval line of EXC-001, the only line for it, each written with a look-alike that the page reading maps to its plain form, are red as mistyped, printing their form: another dash as the id's hyphen (U+2010, U+2010 as a reference, U+2212, U+FE63, and U+207B, which NFKC maps to U+2212), read as -; and a compatibility form, read as Unicode's NFKC reads it (a fullwidth colon, fullwidth letters in the id or the label, fullwidth digits); another script's letters (Cyrillic E, X and C) and the colon's look-alike U+2236 are not read, so their lines name no id (limit 22, as stated) (Design F 8.6, C2 and limit 22; the lead's answers-18, 3, and -19; review 2's FO-7)", () => {
		asPredicted(mistyped86(NET86.alike), 'each red as mistyped');
		nothing86(NET86.alike.none, 'limit 22, as stated: not read');
	});

	it("8.6 BULLETS — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, and the approval line of EXC-001, the only line for it, each written but for its bullet, are red as mistyped, printing their form, so neither counts: a task box ([x], [ ], [X], with a space after it or none), and a symbol or other punctuation but #, >, |, ~ and < (U+2022 with a space after it or none, U+25AA, U+203B, U+2023, U+2043, U+25E6, U+2192, =, !, $, and the ASCII quotation mark, which Unicode files as other punctuation), alone or after a dash; and a dash with U+1680 after it, Unicode white space that no reading maps to a space; a bracket or a quotation mark of Unicode's Ps, Pe, Pi or Pf ((, [, U+00AB, U+201C), an emoji shortcode and a combining mark are no bullet, so their lines name no id (CONTROL; limit 24) (Design F 8.6, C2; the lead's answers-18, 2 (i) and (ii); review 2's FO-4 and FO-6)", () => {
		asPredicted(mistyped86(NET86.bullets), 'each red as mistyped');
		nothing86(NET86.bullets.none, 'CONTROL: no bullet');
	});

	it("8.6 SIGNS — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, written after one of the five signs where the page shows the sign itself, is red as mistyped, printing its form: # where the line is no heading (#Withdraws:, # after U+2022, # escaped or as a reference, seven #, # with no space after a dash, # indented as code, and as code in a list item); ~ where it strikes nothing (a lone ~ before a dash, a lone ~ before a struck word, ~ as references, ~ in a code span, a lone ~~, three ~ after U+2022, and two ~ that strike only a character the page shows as nothing, ~&#8203;~); and < where it opens no markup (< and a space, an escaped comment, < as a reference, and < after a comment that ends on its line, <!--> or one --!> ends, and </ before a letter where no closing tag's form follows, -<!a></Withdraws: EXC-001.>); the same signs where the page reads them as markup name no id, nor do > and |, which are never bullets (CONTROL): a struck line, a fence of tildes, a comment, an unclosed comment or processing instruction, a named reference (limit 23), a block quote and a table's pipe (limit 24); version 8.6's test read ~ Withdraws: EXC-001 ~, a run of tildes its rule pairs, as no line (limit 24), and version 8.7 reads it red, since GitHub strikes nothing there (8.7 GITHUB'S STRIKES); and version 8.7's test read a heading in a list item (- # Withdraws: EXC-001. and 1. ## Withdraws: EXC-001.) as naming no id, which version 8.8 reads red as mistyped, as the plain paragraph in a list item is read (8.8 HEADINGS) (Design F 8.6, C2 and limit 24; the lead's answers-18, 2 (ii), -19 and -25)", () => {
		asPredicted(mistyped86(NET86.signs), 'the sign shown: each red as mistyped');
		nothing86(NET86.signs.none, 'CONTROL: the sign as markup, and > and |');
	});

	it("8.6 THE READINGS JOINED — the net keeps the ids of every reading, never one reading's in place of another's, so version 8.6 only adds reds: a later ruling's withdrawal naming EXC-001 as written and EXC-002 only with its markup dropped is red for both (version 8.5's union; review 2's T-0), and so is one naming EXC-002 only as the page shows it (U+2800 inside the id); and a line version 8.5 read is red as before, where version 8.6's new readings do not read it (an rp element's content, U+FF41, U+3164 or U+034F after the id, and an id inside <? and > with a format character in it, written as a reference or as U+2063, or after the bullet U+2015: version 8.5's page reading keeps <? and > as text) or version 8.5 read it only with its markup dropped (a tag before the bullet, an rp tag with no closing tag: limit 24) (Design F 8.6, C2)", () => {
		asPredicted(
			NET86.joined.two.map((line): [string, string[], string[]] => {
				const f = laterRuling(line);
				const n = linesOf(f, line)[0]!;
				return [line, problems(f), [SAYS.mistyped('EXC-001', 'REG-D-999', n, S1), SAYS.mistyped('EXC-002', 'REG-D-999', n, S2)]];
			}),
			'two ids from two readings: red for each'
		);
		asPredicted(mistyped86(NET86.joined), 'read by version 8.5: red as before');
	});

	it("8.5 FORMS NO TEST HELD — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, in a form version 8.5's net reads that no test held, is red as mistyped, printing its form: an open tag with an unquoted attribute value, white space before an open tag's end, a comment holding a hyphen, an empty comment <!--> before a later comment, < before a letter with no > after it, a numbered bullet of two digits and of nine, and a run of three bullets; and ten digits before the label, which version 8.7's test held as no bullet, so that their line named no id (CONTROL), and which version 8.8 reads as a number standing before the label, a bullet (8.8 WHAT STANDS BEFORE THE LABEL); a withdrawal the page hides whole in an rp element whose open tag holds an unquoted attribute value or white space before its end, with a bogus comment's form before it (<rp class=x><?>- Withdraws: EXC-001.</rp>, <rp ><?>- Withdraws: EXC-001.</rp>), names no id (CONTROL) (Design F 8.5, C2; review 2's T-1 to T-5; Design F 8.8)", () => {
		asPredicted(mistyped86(NET86.forms85), 'each red as mistyped');
		nothing86(NET86.forms85.none, 'CONTROL: an rp element the page hides');
	});

	it("8.7 THE SIGN < — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, and the approval line of EXC-001, the only line for it, each written after a < at which CommonMark's forms read no markup, are red as mistyped, printing their form: readings (1) and (2) ask CommonMark's forms beside HTML5's, which read <! and </ before a space as bogus comments, where the page shows the < of a paragraph's line (F-R3-1's three lines); <? … > with no ?> is red too, though a line that opens an HTML block with it shows nothing, the check keeping the reading that is red; < and a space is red before and after (the lead's control); a comment, a declaration and a processing instruction, markup in both forms, name no id (CONTROL) (Design F 8.7, C2; F-R3-1; the lead's answers-20)", () => {
		asPredicted(mistyped86(NET87.sign), 'each red as mistyped');
		nothing86(NET87.sign.none, 'CONTROL: markup in both forms');
	});

	it("8.7 GITHUB'S STRIKES — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, and the approval line of EXC-001, the only line for it, each written after a tilde the page shows as text, are red as mistyped, printing their form: the net reads a line holding a ~ again under each model of GitHub's renderer, its strikes' opening runs taken out and every other tilde a bullet: spaced tildes (`~ Withdraws: EXC-001 ~`, which version 8.6's test read as no line), tildes in a code span before a strike, a strike that emphasis takes off, runs of lengths 1 and 2 that cmark-gfm's rule consumes (micromark and marked strike it: the check keeps the red), a line that opens an HTML block, indented code in a list item (by spaces and by tabs), a tilde inside a literal autolink (http:// and www.), a strike's closing run after a break, and a tilde a backslash escapes, which opens no strike (a backslash, then ~Withdraws: EXC-001.~); a line GitHub strikes names no id (CONTROL), and so do trailing tildes, which an autolink leaves out, and the same line with no autolink (Design F 8.7, C2's GITHUB'S STRIKES; Appendix O's (A); F-R3-3 (b); the lead's answers-20 and -21)", () => {
		asPredicted(mistyped86(NET87.tildes), 'each red as mistyped');
		nothing86(NET87.tildes.none, 'CONTROL: GitHub strikes the act');
	});

	it("8.7 TAGS AS HTML5'S TOKENIZER READS THEM — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, and the approval line of EXC-001, the only line for it, each written with a tag that HTML5's tokenizer reads and CommonMark's grammar does not (</b x>, </b/>, </b and a tab, <b x=y=z>, <b/x>, <b x=\"1\"y>, <b x=>, <b.x>) inside the label or the id, after <div>, <p> or a comment, or in a paragraph (where the page shows such a tag as text, but a line inside an HTML block opened on an earlier line does not: limit 24), and after a backslash, which escapes no < in raw HTML, are red as mistyped, printing their form, through readings (5) to (8); the lead's control and two more are red before and after; a tag with no > on the line hides the rest of it, so its line names no id (CONTROL), and so does a bogus comment after a comment, which HTML5's tokenizer hides (<!-- a --!> <? Withdraws: EXC-001. >) (Design F 8.7, C2's READINGS (5) TO (8); F-R3-3 (a) and its 13 forms; the lead's answers-20 and -21)", () => {
		asPredicted(mistyped86(NET87.tags), 'each red as mistyped');
		nothing86(NET87.tags.none, 'CONTROL: a tag the line does not close');
	});

	it("8.7 THE JOINS — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, and the approval line of EXC-001, the only line for it, each written after a piece of HTML mid-line (<br>, <p>, <div>, <hr>, and <b>, read as the others are, which can only add a red), and the lead's six forms for F-R3-1's HTML5 half, are red as mistyped, printing their form: in each reading that drops HTML, the text after each piece it drops is read as a line of its own, its heading and fence not read there (# and ~~~ after a break, and # after a break in a list item's heading, - ## Notes<br># Withdraws: EXC-001., which the page shows as text), and its ids read again with each piece the reading drops read as a space (an id the page ends its line in, x<br>- Withdraws: EXC-001<br>2, which version 8.6 read as no id); a line naming EXC-001 and EXC-002, each after a break, is red for both; the three forms at a line's start, K15 and K16 are red before and after; a word after the break leaves its line no id, and so does x<br>[]<b></b>()- Withdraws: EXC-001., whose []() the page shows as text before the act: the text after each piece is read as the reading left it, and not again from the line's start (CONTROL) (Design F 8.7, C2's THE JOINS; Appendix O's (B1); the lead's answers-21 and -23)", () => {
		asPredicted(
			NET87.joins.two.map((line): [string, string[], string[]] => {
				const f = laterRuling(line);
				const n = linesOf(f, line)[0]!;
				return [line, problems(f), [SAYS.mistyped('EXC-001', 'REG-D-999', n, S1), SAYS.mistyped('EXC-002', 'REG-D-999', n, S2)]];
			}),
			'two ids, each after a break: red for each'
		);
		asPredicted(mistyped86(NET87.joins), 'each red as mistyped');
		nothing86(NET87.joins.none, 'CONTROL: a word after the break, and []() shown before the act');
	});

	it("8.7 WHAT THE PAGE HIDES — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, written with an element the page hides before its bullet or inside its label (script, style, template, title, noscript, a span with a hidden attribute, a dialog without open, and a closed details element, all of it but its first summary), is red as mistyped, printing its form, through readings (7) and (8); a select, which shows its option, and a dialog or details element that is open, show their content, so their lines name no id (CONTROL) (Design F 8.7, C2's READINGS (5) TO (8); Appendix O's (B2); Chromium 149, measured)", () => {
		asPredicted(mistyped86(NET87.hidden), 'each red as mistyped');
		nothing86(NET87.hidden.none, 'CONTROL: content the page shows');
	});

	it("8.7 THE FOLDED SIGNS — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, whose label is bold or a code span, its colon after the markup (- **Withdraws**: and - `Withdraws`:), is an act on the page and red as mistyped, printing its form, before and after: the net drops * and the backtick before it reads the label (round 3's survivors H-C2-M3-h8 and H8-NET-M4, which keep one of them and read no label) (Design F 8.6 and 8.7, C2)", () => {
		asPredicted(mistyped86(NET87.folded), 'each red as mistyped');
	});

	it("8.8 HEADINGS — a withdrawal of EXC-001 written as an ATX heading at a line's start, in a later ruling (levels 1 to 6, a closing sequence, a tab after #, one to three spaces before it, the label bold, a dash after #, # after the full stop), and EXC-001's only approval line so written at the end of the cited ruling's text, are each red as a heading, which stands outside every ruling's text while the page shows there the words of an act: a heading approves and withdraws nothing, and the red says how to write the act; the same in a list item (after -, *, +, 1., 1), nine digits and a full stop, two markers, an indented marker, a marker and three or four spaces or a tab; levels 2 and 6; a closing sequence), withdrawal and approval, is red as mistyped, as the plain paragraph in a list item is read; what the page shows as no heading is red as mistyped, as before (seven #, # with no space after it, # indented as code, a marker and five spaces, a task box, U+2022, # with no space after a dash, seven # after a dash, a heading in a list item holding a tag), and so is # after ten digits, a number before the label; CONTROLS: the label alone, a paragraph, is red as mistyped, the act in its form withdraws, and a block quote names no id (limit 24) (Design F 8.8, C2 and C3; Appendix P; the lead's answers-24 and -25)", () => {
		asPredicted(
			HEADINGS88.atLineStart.map((line): [string, string[], string[]] => {
				const f = laterRuling(line);
				return [line, problems(f), [SAYS.heading('EXC-001', linesOf(f, line)[0]!, S1)]];
			}),
			"at a line's start: red as a heading"
		);
		asPredicted(
			HEADINGS88.approvalsAtLineStart.map((line): [string, string[], string[]] => {
				const f = approvalAtEnd(line);
				return [line, problems(f), [SAYS.heading('EXC-001', linesOf(f, line)[0]!, S1)]];
			}),
			"the only approval line at a line's start, at the end of the cited ruling's text: red as a heading"
		);
		asPredicted(
			mistyped86({ withdrawals: [...HEADINGS88.inListItem, ...HEADINGS88.noHeading], approvals: HEADINGS88.approvalsInListItem, two: [], none: [] }),
			'in a list item, or no heading on the page: red as mistyped'
		);
		asPredicted([later86(ACT88)], 'CONTROL: the label alone, a paragraph: red as mistyped');
		expect(problems(laterRuling(`- ${ACT88}`)), 'CONTROL: the act in its form withdraws').toEqual([SAYS.withdrawn('EXC-001', 'REG-D-999', S1)]);
		nothing86(HEADINGS88.quoted, 'CONTROL: a block quote names no id (limit 24)');
	});

	it("8.8 WHAT STANDS BEFORE THE LABEL — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, written after a number (Nd of three scripts, Nl, No), connector punctuation that NFKC keeps (U+203F, U+2040, U+2054), a private-use character (U+E000, U+F0000) or an unassigned one (U+0378), each alone before the label, after a dash, and after a dash with a space before the label, and the dated lines (- 2026-12-13, with its colon, bold, dotted, 12/13, and 2026-12-13 at a line's start), is red as mistyped, printing its form: the page shows the act, and such a character stands as a bullet, as a symbol or other punctuation does; as before, a dash, other punctuation, a symbol, white space, a control or format character, a noncharacter and connector punctuation that NFKC folds to _ are red as mistyped; a letter, a combining mark, a bracket or a quotation mark before the label names no id (limit 24), nor does a date with a letter or a bracket before the label, ten or eleven digits and ) among them; a marker where a join starts inside a run of digits is red as mistyped, as before (CONTROL) (Design F 8.8, C2 and limit 24; Appendix P: what stands before the label)", () => {
		asPredicted(
			mistyped86({ withdrawals: [...BEFORE88.newly.flatMap((n) => formsBefore88(n)), ...BEFORE88.dated], approvals: [], two: [], none: [] }),
			'a number, Pc that NFKC keeps, Co, Cn, and a date: red as mistyped'
		);
		asPredicted(mistyped86({ withdrawals: BEFORE88.asBefore.flatMap((n) => formsBefore88(n)), approvals: [], two: [], none: [] }), 'as before: red as mistyped');
		nothing86([...BEFORE88.limit24.flatMap((n) => formsBefore88(n)), ...BEFORE88.datedLimit24], 'limit 24: a letter, a mark, a bracket or a quotation mark names no id');
		asPredicted(mistyped86({ withdrawals: BEFORE88.joinedMarker, approvals: [], two: [], none: [] }), 'CONTROL: a marker where a join starts inside a run of digits: red as mistyped');
	});

	it("8.8 A SETEXT HEADING IN A LIST ITEM, WITHDRAWN — a withdrawal of EXC-001 in a later ruling, the entry's own approval line kept, written - Withdraws: EXC-001. above an underline indented into the item (  === and  ---), and above === at the line's start, which the page shows as a heading in a list item, withdraws EXC-001, read as its line alone: the plain paragraph's form in a list item, so written, withdraws (Design F 8.8; Appendix P; the lead's answers-25 and answers-26, 6)", () => {
		const got = SETEXT88.map((u) => [u, problems(laterRuling(`- ${ACT88}\n${u}`))]);
		expect(got, 'each withdraws EXC-001').toEqual(SETEXT88.map((u) => [u, [SAYS.withdrawn('EXC-001', 'REG-D-999', S1)]]));
	});

	it("8.8 A SETEXT HEADING IN A LIST ITEM, APPROVED — the approval line of EXC-001, the only line for it, written above an underline indented into the item (  === and  ---), and above === at the line's start, cannot approve: C3 reads a setext underline in its ruling's text, for each entry that cites the ruling (Design F 8.8; Appendix P; the lead's answers-26, 6)", () => {
		const got = SETEXT88.map((u): [string, string[], string[]] => {
			const f = onlyApproval(`${approves(S1)}\n${u}`);
			const n = linesOf(f, u)[0]!;
			return [u, problems(f), [SAYS.cannot('EXC-001', 'REG-D-990', CANNOT.setext, n), SAYS.cannot('EXC-002', 'REG-D-990', CANNOT.setext, n)]];
		});
		expect(
			got.map(([u, p]) => [u, p]),
			'each cannot approve, for EXC-001 and for EXC-002'
		).toEqual(got.map(([u, , red]) => [u, red]));
	});

	it('STRUCK — a line struck whole, or struck inside (its label, or a digit of its id), is a struck line for the id: red, printing the line that approves it', () => {
		const got = [`~~${approves(S1)}~~`, `- ~~Approves~~: ${S1}`, `- Approves: EXC-~~0~~01${S1_REST}`].map((line) => {
			const f = fixture();
			f.rulings = f.rulings.replace(`${approves(S1)}\n`, `${line}\n`);
			return [line, problems(f)];
		});
		expect(got).toEqual(got.map(([line]) => [line, [SAYS.struck('EXC-001', 'REG-D-990', S1)]]));
	});

	it('TWO LINES — a ruling holding two lines for one id, the same line twice or an approval and a withdrawal, is red, naming both lines', () => {
		const f = fixture();
		addApproval(f, 'REG-D-990', approves(S1));
		const [n, m] = linesOf(f, approves(S1));
		expect(problems(f), 'the same line twice').toEqual([SAYS.twoLines('EXC-001', 'REG-D-990', n!, m!)]);
		const g = fixture();
		appendToRuling(g, 'REG-D-990', ['- Withdraws: EXC-001.']);
		expect(problems(g), 'an approval, then a withdrawal').toEqual([
			SAYS.twoLines('EXC-001', 'REG-D-990', linesOf(g, approves(S1))[0]!, linesOf(g, '- Withdraws: EXC-001.')[0]!)
		]);
	});

	it('LATER — a later ruling holding a line for the id decides: an approval there, with the entry citing the earlier, is red, naming it; a withdrawal there is red, withdrawn', () => {
		const f = fixture();
		addRuling(f, 'REG-D-999', [approves(S1)]);
		expect(problems(f), 'a later approval').toEqual([SAYS.later('EXC-001', 'REG-D-990', 'REG-D-999')]);
		const g = fixture();
		addRuling(g, 'REG-D-999', ['- Withdraws: EXC-001.']);
		expect(problems(g), 'a later withdrawal').toEqual([SAYS.withdrawn('EXC-001', 'REG-D-999', S1)]);
	});

	it('RE-APPROVED — CONTROL: a withdrawal, then a later ruling approving the line again, which the entry cites: green', () => {
		const f = fixture();
		appendToRuling(f, 'REG-D-998', ['- Withdraws: EXC-001.']);
		addRuling(f, 'REG-D-999', [approves(S1)]);
		entry(f, 0).approval = { ruling: 'REG-D-999', kind: 'sponsor' };
		expect(problems(f)).toEqual([]);
	});

	it('THE LATEST READS EVERY RULING — a struck ruling\'s later withdrawal decides, and so does a later line in a ruling that cannot approve (a fence): red each time', () => {
		const f = fixture();
		addRuling(f, '~~REG-D-999~~', ['- Withdraws: EXC-001.']);
		expect(problems(f), 'a struck ruling').toEqual([SAYS.withdrawn('EXC-001', 'REG-D-999', S1)]);
		const g = fixture();
		addRuling(g, 'REG-D-999', [approves(S1), '', '```', 'a block', '```']);
		expect(problems(g), 'a ruling holding a fence').toEqual([SAYS.later('EXC-001', 'REG-D-990', 'REG-D-999')]);
	});

	it('QUOTED RED — a red quoted whole into the cited ruling, alone on a line or after >, is no line for the id: the red stands', () => {
		const f = fixture();
		const red = SAYS.noLine('EXC-001', 'REG-D-999', S1);
		const typo = SAYS.mistyped('EXC-001', 'REG-D-999', 7, S1);
		addRuling(f, 'REG-D-999', [red, '', `> ${red}`, '', typo, '', `- ${red}`]);
		entry(f, 0).approval = { ruling: 'REG-D-999', kind: 'sponsor' };
		expect(problems(f)).toEqual([red]);
	});

	it('DUPLICATE — an id the register holds under two headings is red where it is read: for each entry that cites it, and for an entry with a line under it; held twice and read by no entry, it changes nothing (CONTROL)', () => {
		const f = fixture();
		addRuling(f, 'REG-D-990', ['A second heading of the same id.']);
		const [n, m] = f.rulings.split('\n').flatMap((l, i) => (l.startsWith('### REG-D-990 — ') ? [i + 1] : []));
		expect(problems(f), 'cited').toEqual([SAYS.duplicate('EXC-001', 'REG-D-990', n!, m!), SAYS.duplicate('EXC-002', 'REG-D-990', n!, m!)]);
		const g = fixture();
		addRuling(g, 'REG-D-999', [approves(S3)]);
		addRuling(g, 'REG-D-999', ['A second heading of the same id.']);
		const [p, q] = g.rulings.split('\n').flatMap((l, i) => (l.startsWith('### REG-D-999 — ') ? [i + 1] : []));
		expect(problems(g), 'a line under it').toEqual([SAYS.duplicate('EXC-003', 'REG-D-999', p!, q!)]);
		const h = fixture();
		addRuling(h, 'REG-D-999', ['It names nothing.']);
		addRuling(h, 'REG-D-999', ['A second heading of the same id.']);
		expect(problems(h), 'CONTROL: read by no entry').toEqual([]);
		const k = fixture();
		addRuling(k, 'REG-D-999', ['- ⭑ **2026-12-11** (the lead): a note on the ruling.', approves(S3)]);
		addRuling(k, 'REG-D-999', ['A second heading of the same id.']);
		const [s, t] = k.rulings.split('\n').flatMap((l, i) => (l.startsWith('### REG-D-999 — ') ? [i + 1] : []));
		expect(problems(k), "its one line under it after a marker that renumbers nothing (Appendix L's reading, tested in part H's review)").toEqual([SAYS.duplicate('EXC-003', 'REG-D-999', s!, t!)]);
	});

	it('DELEGATION HELD TWICE — the sponsor ruling a DELEGATED approval rests on, held under two headings, is red for the entry whose cited ruling rests on it, naming both headings: the approval check cannot tell which is the delegation', () => {
		const f = fixture();
		addRuling(f, 'REG-D-991', ['A second heading of the same id.']);
		const [n, m] = f.rulings.split('\n').flatMap((l, i) => (l.startsWith('### REG-D-991 — ') ? [i + 1] : []));
		expect(problems(f)).toEqual([
			`EXC-003: REG-D-992 rests on the delegation REG-D-991, which is held under two headings (${RULINGS_PATH}:${n} and :${m}): the approval check cannot tell which is the ruling`
		]);
	});

	it('CITED HELD TWICE — the ruling an entry cites, held under two headings that hold no line for it, is red as held twice before its lines are read: the approval check cannot tell which is the ruling; held once, the same entry is red for the line it lacks (CONTROL)', () => {
		const cites = (twice: boolean): Fixture => {
			const f = fixture();
			entry(f, 0).approval = { ruling: 'REG-D-999', kind: 'sponsor' };
			addRuling(f, 'REG-D-999', ['It names nothing.']);
			if (twice) addRuling(f, 'REG-D-999', ['A second heading of the same id.']);
			return f;
		};
		const f = cites(true);
		const [n, m] = f.rulings.split('\n').flatMap((l, i) => (l.startsWith('### REG-D-999 — ') ? [i + 1] : []));
		expect(problems(f), 'held twice').toEqual([SAYS.duplicate('EXC-001', 'REG-D-999', n!, m!)]);
		expect(problems(cites(false)), 'CONTROL: held once').toEqual([SAYS.noLine('EXC-001', 'REG-D-999', S1)]);
	});
});

describe("S4, part H: the decision register's lines (Design F 8.6, THE DECISION REGISTER'S LINES), each fault alone", () => {
	it("8.6 BIDIRECTIONAL CONTROLS — a line of the decision register that holds a bidirectional control is red, naming its line and the control: each of the twelve alone, in a ruling no entry cites; wherever the line stands (the cited ruling's text, a struck line, a code span, a heading, before any heading), the approval standing; each control a line holds named once, in the order the line first holds them, and one red for each such line, in the register's order; before the approvals' reds; a format character that is no bidirectional control (U+200B, U+2060, U+FEFF), and a letter of a right-to-left script with no control (U+0627, U+05D0: limit 22), are no red (CONTROL) (Design F 8.6; the lead's answers-18, 4 (a); review 2's FO-2)", () => {
		const alone = BIDI86.map((n) => {
			const f = laterRuling(bidiNote(n));
			return [codePointName(n), problems(f), [SAYS.bidi(linesOf(f, bidiNote(n))[0]!, [codePointName(n)])]];
		});
		expect(
			alone.map(([n, p]) => [n, p]),
			'each alone'
		).toEqual(alone.map(([n, , red]) => [n, red]));
		const where = BIDI86_PLACED.map(([what, line, put]) => {
			const f = fixture();
			put(f, line);
			return [what, problems(f), [SAYS.bidi(linesOf(f, line)[0]!, ['U+202E'])]];
		});
		expect(
			where.map(([w, p]) => [w, p]),
			'wherever it stands'
		).toEqual(where.map(([w, , red]) => [w, red]));
		const several = bidiSeveral();
		expect(problems(several), 'each once, in the order first held; a red for each line').toEqual([
			SAYS.bidi(linesOf(several, BIDI86_SEVERAL[0])[0]!, ['U+202E', 'U+2066', 'U+2069']),
			SAYS.bidi(linesOf(several, BIDI86_SEVERAL[1])[0]!, ['U+200F'])
		]);
		const first = laterRuling(BIDI86_ACT);
		const n = linesOf(first, BIDI86_ACT)[0]!;
		expect(problems(first), "before the approvals' reds").toEqual([SAYS.bidi(n, ['U+200F']), SAYS.mistyped('EXC-001', 'REG-D-999', n, S1)]);
		const controls = BIDI86_NONE.map((k) => [codePointName(k), problems(laterRuling(bidiNote(k)))]);
		expect(controls, 'CONTROL: no bidirectional control').toEqual(controls.map(([k]) => [k, []]));
	});

	it("8.8 A DECISION REGISTER LINE BUN READS WITH THE NEXT AS ONE — a line of the decision register that holds a code unit of U+F800 to U+FBFF, or a lone surrogate (a lead with no trail after it, a trail with no lead before it), which Bun's regular expressions read with a following character as one character, is red, naming its line and each such unit by its code point and its column, counted in UTF-16 code units, and is then read as an empty line: as a later ruling's withdrawal of EXC-001 it is red alone, and as EXC-001's only approval line its ruling then holds no line for it: a unit before ASCII, lead-note-31's three pairs (U+FBB2 then U+FFFD), the deletion case (U+FBB2, U+0007, U+FFFD), a lone lead, a lone trail, a lead before U+FC00, an astral character before the unit, and two units on one line (CONTROL: U+F7FF and U+FC00 before ASCII, and a true surrogate pair, name none); 8.8 UNDER BUN AS UNDER NODE reads each under Bun (Design F 8.8, THE DECISION REGISTER'S LINES; Appendix P: Bun reads a pair as one)", () => {
		const got = MISREAD88.map(({ line, units, only }): [string, string[], string[]] => {
			const f = only === true ? onlyApproval(line) : laterRuling(line);
			const n = linesOf(f, line)[0]!;
			const description = JSON.stringify(line);
			return [description, noThrow(description, () => problems(f)), only === true ? [MISREAD.line(n, units), SAYS.noLine('EXC-001', 'REG-D-990', S1)] : [MISREAD.line(n, units)]];
		});
		expect(
			got.map(([l, p]) => [l, p]),
			'each red, and read as an empty line'
		).toEqual(got.map(([l, , red]) => [l, red]));
		const controls = MISREAD88_NONE.map((k) => [codePointName(k), problems(laterRuling(bidiNote(k)))]);
		expect(controls, 'CONTROL: no unit the refusal names').toEqual(controls.map(([k]) => [k, []]));
	});

	it("8.8 A REFERENCE BUN READS WITH THE NEXT AS ONE — a line of the decision register that holds no code unit Bun reads with the next as one, but a numeric character reference that a reading of the line, THE NET's or C3's, resolves to one, a code unit of U+F800 to U+FBFF, is red, naming the code point the first such reading shows, the column of the & of each reference the line holds whole to it, or that none is whole as written, why, and what to do, and is then read as an empty line: lead-note-35's ten (the four that gave no red under Bun, among them a reference whole only after a reading drops the HTML in it; the four that gave a red under Bun alone; and the two only approval lines that gave a different red, each then giving the red of a ruling that holds no line for it); every form the resolution reads (hex, an upper-case X, leading zeros, and decimal at the range's two ends and inside it); two references to one code point, and two code points; a reference whole only after a reading drops a format character in it, which no final text of a reading holds; and a reference in a code span (CONTROLS: references to U+F7FF, U+FC00 and a surrogate, which shows U+FFFD, give the reds of the same line with the character written as itself, and none of the refusal's); 8.8 UNDER BUN AS UNDER NODE reads each under Bun (Design F 8.8, THE DECISION REGISTER'S LINES, its references; the lead's answers-34, 4 and answers-36, 3)", () => {
		const got = REFS88.map(({ line, shown, only }): [string, string[], string[]] => {
			const f = only === true ? onlyApproval(line) : laterRuling(line);
			const n = linesOf(f, line)[0]!;
			const description = JSON.stringify(line);
			return [description, noThrow(description, () => problems(f)), only === true ? [referenceRed(n, shown, 'units'), SAYS.noLine('EXC-001', 'REG-D-990', S1)] : [referenceRed(n, shown, 'units')]];
		});
		expect(
			got.map(([l, p]) => [l, p]),
			'each red, and read as an empty line'
		).toEqual(got.map(([l, , red]) => [l, red]));
		const controls = REFS88_NONE.map(([ref, n]): [string, string[], string[]] => [ref, problems(laterRuling(`- ${ref}Withdraws: EXC-001.`)), problems(laterRuling(`- ${cp(n)}Withdraws: EXC-001.`))]);
		expect(
			controls.map(([ref, p]) => [ref, p]),
			'CONTROL: the reds of the line with the character written as itself'
		).toEqual(controls.map(([ref, , q]) => [ref, q]));
		expect(
			controls.flatMap(([, p]) => p).filter((red) => red.includes("Bun's")),
			"CONTROL: none of the refusal's reds"
		).toEqual([]);
	});

	it("8.8 EVERY REFERENCE INTO THE RANGE IS REFUSED — for each of the 1,024 code points of U+F800 to U+FBFF, a later ruling's line that holds a hex reference to it before a withdrawal of EXC-001 is red, naming it and the reference's column, 3, and is then read as an empty line, so that the ruling holds no line for EXC-001: one red for each line, in the order of the lines, and no other (Design F 8.8, THE DECISION REGISTER'S LINES, its references; the lead's answers-34, 4 (4))", () => {
		const f = fixture();
		const lines = Array.from({ length: 0x400 }, (_, i) => `- &#x${(0xf800 + i).toString(16).toUpperCase()};Withdraws: EXC-001.`);
		addRuling(f, 'REG-D-999', lines);
		const at = linesOf(f, lines[0]!)[0]!;
		expect(problems(f)).toEqual(lines.map((_, i) => referenceRed(at + i, [[0xf800 + i, [3]]], 'units')));
	});
});

describe("S4, part H: a register's string and a directive that Bun reads with the next character as one (Design F 8.8, Appendix P: Bun reads a pair as one), each fault alone, under Node and under Bun", () => {
	it("8.8 AN EXCEPTIONS REGISTER STRING BUN READS WITH THE NEXT AS ONE — a string of the exceptions register, a key or a value at any depth, as JSON.parse gives it, that holds a code unit of U+F800 to U+FBFF or a lone surrogate is red, under Node and under Bun alike, naming the entry by its id (or the register's file, where the string is in no entry, or in one whose id holds such a unit), the field's path, each unit by its code point and its position, why, and what to do; nothing else of the register is judged, as when its form fails: lead-note-32's four (U+FB01 then U+FEFF in pinned.path, pinned.code and locations[0].path, and U+FB01 then U+FFF9 in pinned.code), where Bun's form check gave no red; a JSON escape of U+D800; a unit before ASCII in approval.ruling; a key; an id; the register's own $comment; two strings, in the parse's order; and a refused string beside a fault of the form, red alone (CONTROL: U+FEFF alone in pinned.code is red by the form check under both, its message unchanged) (Design F 8.8, C1; Appendix P: Bun reads a pair as one, reader (2); the lead's answers-30, 1)", () => {
		const cases = registerStrings88();
		expect(
			cases.map(([what, f]) => [what, problems(f)]),
			'under Node'
		).toEqual(cases.map(([what, , reds]) => [what, reds]));
		const bun = problemsUnderBun(cases.map(([, f]) => f));
		expect(
			cases.map(([what], i) => [what, bun[i]?.[0]]),
			'under Bun: the same reds'
		).toEqual(cases.map(([what, , reds]) => [what, reds]));
	});

	it('8.8 MALFORMED REGISTER TEXT — refusal diagnostics retain the path of a string at the root, in a malformed entry-list property, and as a non-object entry', () => {
		const refused = cp(0xfb01);
		const cases: readonly [string, unknown, string][] = [
			['top-level string', refused, ''],
			['entry-list property', { exceptions: refused }, 'exceptions'],
			['non-object entry', { exceptions: [refused] }, 'exceptions[0]']
		];
		for (const [name, value, path] of cases) {
			expect(noThrow(name, () => registerProblems(value, RULE_KEYS)), name).toEqual([
				MISREAD.value(REGISTER_FILE, path, [[0xfb01, 1]])
			]);
		}
		const nullEntry = { ...fixture().register, exceptions: [null] };
		expect(noThrow('null entry', () => registerProblems(nullEntry, RULE_KEYS))).toContain('an entry is not an object');
	});

	it("8.8 A DIRECTIVE BUN READS WITH THE NEXT AS ONE — a comment whose label is a directive's, of either kind, that holds a code unit of U+F800 to U+FBFF or a lone surrogate is red, under Node and under Bun alike, naming its file, its line, and each unit by its code point and its position in the comment's text, and no directive reader reads it, so it gives no marker: lead-note-32's three (U+FB01 then U+FEFF before the dash, after a comma and ending the rule, and in the reason), each in the place of EXC-001's marker, which then has none; a block comment; and a line comment ESLint reads as no directive, its label a directive's (CONTROLS: a comment whose label is not a directive's holding the same units, and eslint-disable followed at once by U+FB01, whose label is no directive's, give no red) (Design F 8.8, J1; Appendix P: Bun reads a pair as one, reader (3); the lead's answers-30, 3)", () => {
		const cases = directives88();
		expect(
			cases.map(([what, f]) => [what, problems(f)]),
			'under Node'
		).toEqual(cases.map(([what, , reds]) => [what, reds]));
		const bun = problemsUnderBun(cases.map(([, f]) => f));
		expect(
			cases.map(([what], i) => [what, bun[i]?.[0]]),
			'under Bun: the same reds'
		).toEqual(cases.map(([what, , reds]) => [what, reds]));
	});
});

describe("S4, part H: the ruling's text (Design F 8.4, C3), each fault alone", () => {
	/** The 1-based line of the fixture's decision register that reads exactly `line`, asserted to be one. */
	const lineOf = (f: Fixture, line: string): number => {
		const at = linesOf(f, line);
		expect(at, `one line reads ${JSON.stringify(line)}`).toHaveLength(1);
		return at[0]!;
	};
	/** The red for each entry that cites REG-D-990 (EXC-001 and EXC-002) when its text cannot approve, for `why` at line `n`. */
	const both = (why: string, n: number): string[] => ['EXC-001', 'EXC-002'].map((id) => SAYS.cannot(id, 'REG-D-990', why, n));

	it('FENCE — a fence of backticks or of tildes in the cited ruling: it cannot approve, for each entry that cites it', () => {
		for (const fence of ['```', '~~~']) {
			const f = fixture();
			appendToRuling(f, 'REG-D-990', [fence, 'a block', fence]);
			expect(problems(f), fence).toEqual(both(CANNOT.fence, linesOf(f, fence)[0]!));
		}
	});

	it('HTML — a line whose first character other than white space is <', () => {
		for (const line of ['<details>', '   <br>']) {
			const f = fixture();
			appendToRuling(f, 'REG-D-990', [line]);
			expect(problems(f), line).toEqual(both(CANNOT.html, lineOf(f, line)));
		}
	});

	it('SETEXT — a line of - or of = right after a line that is not blank, read failing closed', () => {
		for (const rule of ['---', '===']) {
			const f = fixture();
			appendToRuling(f, 'REG-D-990', ['A line of text', rule]);
			expect(problems(f), rule).toEqual(both(CANNOT.setext, lineOf(f, rule)));
		}
	});

	it('STRIKES — a line whose tildes do not pair, a lone ~ written for "about"', () => {
		const f = fixture();
		appendToRuling(f, 'REG-D-990', ['about ~3 of them']);
		expect(problems(f)).toEqual(both(CANNOT.strikes, lineOf(f, 'about ~3 of them')));
	});

	it('STATUS — no live Status, two, or the one struck; and a Status naming a supersession, in any case', () => {
		const heading = (f: Fixture): number => f.rulings.split('\n').findIndex((l) => l.startsWith('### REG-D-990 — ')) + 1;
		const none = fixture();
		none.rulings = none.rulings.replace(`${STATUS}\n`, '');
		expect(problems(none), 'none').toEqual(both(CANNOT.status(0), heading(none)));
		const two = fixture();
		appendToRuling(two, 'REG-D-990', ['**Status:** EFFECTIVE.']);
		expect(problems(two), 'two').toEqual(both(CANNOT.status(2), lineOf(two, '**Status:** EFFECTIVE.')));
		const struck = fixture();
		struck.rulings = struck.rulings.replace(STATUS, `~~${STATUS}~~`);
		expect(problems(struck), 'struck').toEqual(both(CANNOT.status(0), heading(struck)));
		const oneLine = fixture();
		oneLine.rulings = oneLine.rulings.replace(STATUS, `${STATUS} **Status:** EFFECTIVE.`);
		expect(problems(oneLine), "two labels on one line, each counted (Appendix L's reading, tested in part H's review)").toEqual(
			both(CANNOT.status(2), lineOf(oneLine, `${STATUS} **Status:** EFFECTIVE.`))
		);
		for (const [status, word] of [
			['**Status:** SUPERSEDED by REG-D-901.', 'SUPERSEDED'],
			['**Status:** withdrawn on review.', 'WITHDRAWN']
		] as const) {
			const f = fixture();
			f.rulings = f.rulings.replace(STATUS, status);
			expect(problems(f), status).toEqual(both(CANNOT.word(word), lineOf(f, status)));
		}
	});

	it("8.6 THE STATUS'S WORD, UNDER BUN AND NODE — a Status naming a supersession word beside a letter that is no ASCII letter (U+017F before it, U+212A after it or before it), which Node's case-blind class read as an ASCII letter and Bun's did not, names that word under Node as under Bun: a whole word has no ASCII letter, digit or _ on either side, and a later word is read past one that has (RULED_withdrawn, then revoked, names REVOKED); an ASCII letter or _ beside it names none (CONTROL) (Design F 8.6, C3; the lead's answers-18, 5)", () => {
		const cases = [
			...STATUS86.names.map(([status, word]): [string, Fixture, string[]] => {
				const f = withStatus(status);
				return [status, f, both(CANNOT.word(word), lineOf(f, status))];
			}),
			...STATUS86.none.map((status): [string, Fixture, string[]] => [`CONTROL: ${status}`, withStatus(status), []])
		];
		expect(
			cases.map(([what, f]) => [what, problems(f)]),
			'under Node'
		).toEqual(cases.map(([what, , red]) => [what, red]));
		const underBun = problemsUnderBun(cases.map(([, f]) => f));
		expect(
			cases.map(([what], i) => [what, underBun[i]?.[0]]),
			'under Bun'
		).toEqual(cases.map(([what, , red]) => [what, red]));
	});

	it("A HEADING ENDS IT — a heading of any level ends the ruling's text: a line under it is no line of the ruling, and red as a line outside every ruling's text (Design F 8.5, C3; the lead's rulings Q2 and R4: version 8.4's test expected the cited ruling's missing line alone)", () => {
		const f = fixture();
		dropLine(f, approves(S1));
		appendToRuling(f, 'REG-D-990', ['#### Notes', '', approves(S1)]);
		expect(problems(f)).toEqual([SAYS.outside('EXC-001', linesOf(f, approves(S1))[0]!, SAYS.under(linesOf(f, '#### Notes')[0]!, '#### Notes'), S1)]);
	});

	it("8.5 THE REGISTER'S LINES — the decision register is read by §2's one splitter (LF, CR LF or a lone CR), as the page renders it: a withdrawal after a lone CR is a line, and withdraws; a register written with CR LF approves as it does with LF (Design F 8.5, §9's S5 bullet; part H's review)", () => {
		const lone = fixture();
		addRuling(lone, 'REG-D-999', ['A note.\r- Withdraws: EXC-001.']);
		expect(problems(lone), 'a withdrawal after a lone CR').toEqual([SAYS.withdrawn('EXC-001', 'REG-D-999', S1)]);
		const crlf = fixture();
		crlf.rulings = crlf.rulings.replaceAll('\n', '\r\n');
		expect(problems(crlf), 'the register written with CR LF').toEqual([]);
	});

	it("THROUGH THE DELEGATION — the sponsor ruling a DELEGATED one rests on is read the same: a fence in it, and EXC-003's ruling cannot approve", () => {
		const f = fixture();
		appendToRuling(f, 'REG-D-991', ['```', 'a block', '```']);
		expect(problems(f)).toEqual([SAYS.through('EXC-003', 'REG-D-992', 'REG-D-991', CANNOT.fence, linesOf(f, '```')[0]!)]);
	});

	it('C3 AT ad0689e0 — the decision register as it stood at ad0689e0, read as the approval check reads it: 225 REG-D headings, each id once, and the 30 rulings that cannot approve, each with its reasons: 22 as version 8.6 reads it, and 8 more as version 8.7 reads it, each holding a second Status label in another form, which also gives 3 of the 22 a second reason (Design F 8.4 and 8.7, C3: 195 of 225 pass; Appendix O\'s label forms)', () => {
		const r = spawnSync('git', ['show', `ad0689e0:./${RULINGS_FILE}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, windowsHide: true });
		expect(r.status, `git show ad0689e0's decision register: ${r.stderr}`).toBe(0);
		const headings = r.stdout.split('\n').filter((l) => /^### (?:~~)?REG-D-\d+(?:~~)? — /u.test(l));
		const rulings = rulingsOf(r.stdout);
		expect([headings.length, rulings.size], 'REG-D headings, and the ids read').toEqual([225, 225]);
		const faults = [...rulings]
			.map(([id, ruling]) => [id, rulingTextProblems(ruling).map((p) => p.why)] as const)
			.filter(([, why]) => why.length > 0)
			.sort(([a], [b]) => Number(a.slice(6)) - Number(b.slice(6)));
		const s0 = CANNOT.status(0);
		const sup = CANNOT.word('SUPERSEDED');
		const label = `${CANNOT.status(2)}, ${READ87.label}`;
		expect(faults).toEqual([
			['REG-D-001', [s0]],
			['REG-D-002', [s0]],
			['REG-D-003', [s0]],
			['REG-D-004', [s0]],
			['REG-D-005', [s0]],
			['REG-D-006', [CANNOT.strikes, s0]],
			['REG-D-007', [s0]],
			['REG-D-016', [sup]],
			['REG-D-043', [CANNOT.setext]],
			['REG-D-045', [CANNOT.strikes, label]],
			['REG-D-046', [label]],
			['REG-D-047', [label]],
			['REG-D-050', [label]],
			['REG-D-053', [label]],
			['REG-D-054', [CANNOT.strikes, label]],
			['REG-D-055', [CANNOT.strikes, label]],
			['REG-D-056', [label]],
			['REG-D-057', [label]],
			['REG-D-058', [label]],
			['REG-D-059', [label]],
			['REG-D-060', [CANNOT.strikes]],
			['REG-D-063', [CANNOT.strikes]],
			['REG-D-067', [CANNOT.strikes]],
			['REG-D-068', [sup]],
			['REG-D-084', [sup]],
			['REG-D-104', [CANNOT.strikes]],
			['REG-D-140', [CANNOT.strikes]],
			['REG-D-167', [sup]],
			['REG-D-197', [sup]],
			['REG-D-199', [CANNOT.strikes]]
		]);
	});

	it("8.7 AS GITHUB STRIKES ITS TEXT — the cited ruling holding, after its one Status, a second one between tildes GitHub does not pair (a space after the opening run and before the closing one, single or double), cannot approve: its Statuses are counted with GitHub's code spans blanked and its strikes dropped, under each model, beside the old count, and the red says which reading it is (Design F 8.7, C3; F-R3-2 (a); the lead's answers-20)", () => {
		for (const line of STATUS87.github) {
			const f = withLine(line);
			expect(problems(f), line).toEqual(both(`${CANNOT.status(2)}, ${READ87.github}`, lineOf(f, line)));
		}
	});

	it("8.7 AS THE PAGE SHOWS ITS TEXT — the cited ruling holding, after its one Status, a second one the page shows (a tag, a comment or U+200B inside the label, a reference for its colon, its asterisks escaped), or its one Status naming REVOKED only as the page shows it (a tag, a reference or U+200B inside the word), cannot approve: each struck reading is read as readings (2) to (8) show the line, and the red says so (Design F 8.7, C3; Appendix O's (E), E1 to E8)", () => {
		for (const line of STATUS87.page) {
			const f = withLine(line);
			expect(problems(f), line).toEqual(both(`${CANNOT.status(2)}, ${READ87.page}`, lineOf(f, line)));
		}
		for (const status of STATUS87.word) {
			const f = withStatus(status);
			expect(problems(f), status).toEqual(both(`${CANNOT.word('REVOKED')}, ${READ87.page}`, lineOf(f, status)));
		}
	});

	it("8.7 A STATUS LABEL IN ANY FORM — the cited ruling holding, after its one Status, a second Status label in another form (bold by underscores, the colon outside the bold, a space before the colon, HTML bold mid-line, no bold, lower case) cannot approve: in every reading the Statuses are counted a second way, the word status in any case, then emphasis, white space or closing tags, then a colon, and the red says so (Design F 8.7, C3; Appendix O's label forms, F1 to F5 and F7; the lead's answers-22)", () => {
		for (const line of STATUS87.label) {
			const f = withLine(line);
			expect(problems(f), line).toEqual(both(`${CANNOT.status(2)}, ${READ87.label}`, lineOf(f, line)));
		}
	});

	it("8.7 WHAT C3 DOES NOT READ — the cited ruling holding, after its one Status, a Status with no colon, or with U+2236 for it, is not red (limits 22 and 25, as stated, answers-22); nor is one holding a second Status GitHub strikes, a Status label in a code span, or the word status with no colon after it (CONTROL) (Design F 8.7, C3)", () => {
		const lines = [...STATUS87.limits, ...STATUS87.none];
		expect(
			lines.map((line) => [line, problems(withLine(line))]),
			'limits 22 and 25, as stated, and CONTROL'
		).toEqual(lines.map((line) => [line, []]));
	});
});

describe("S4, part H: the time a line takes (Design F 8.6, C2 and Appendix N: review 2's RB-0, RB-1 and RB-2, and the code spans the build found), each alone, under Node and under Bun", () => {
	/** What the check says of `f` under Node, its not throwing asserted first, and the milliseconds it took. */
	const timed = (f: Fixture): [string[], number] => {
		const t0 = performance.now();
		const p = noThrow('the approval check under Node', () => problems(f));
		return [p, performance.now() - t0];
	};
	/** The bound on one approval check of a fixture holding one long line: far above the time a reading linear in the line takes, far below the time a quadratic one took at the lengths these tests write. */
	const BOUND_MS = 5_000;
	/**
	 * How many times as long as the same check of a quarter of its line a check over BOUND_MS may take. Other work on the
	 * machine can take a linear reading past the bound (a check of 2.3 s under coverage took 6.8 s on 2026-12-14 and 5.0 s
	 * on 2026-12-19), but it slows the quarter too: a linear reading takes about four times as long as its quarter, a
	 * quadratic one about sixteen.
	 */
	const GROWTH = 8;
	/** A fixture holding one long line, and what the check says of it. */
	type Case = readonly [f: Fixture, red: readonly string[]];
	/** `make(n)`, whose line repeats its piece n times, checked under Node, then under Bun (problemsUnderBun): on each, the check says its red, in under BOUND_MS, or in under GROWTH times what a quarter of the line takes. */
	const inTime = (n: number, make: (n: number) => Case): void => {
		const runtimes = [['Node', timed], ['Bun', (f: Fixture) => problemsUnderBun([f])[0]!]] as const;
		for (const [runtime, check] of runtimes) {
			const msFor = (repeats: number): number => {
				const [f, red] = make(repeats);
				const [p, ms] = check(f);
				expect(p, `under ${runtime}`).toEqual(red);
				return ms;
			};
			const ms = msFor(n);
			if (ms < BOUND_MS) continue;
			const quarter = msFor(Math.floor(n / 4));
			expect(ms / quarter, `the approval check under ${runtime}: ${Math.round(ms)} ms, not under ${BOUND_MS}, as many times the ${Math.round(quarter)} ms a quarter of the line takes`).toBeLessThan(GROWTH);
		}
	};
	/** `line` as a later ruling's text: red as mistyped for EXC-001. */
	const mistyped = (line: string): Case => {
		const f = laterRuling(line);
		return [f, [SAYS.mistyped('EXC-001', 'REG-D-999', linesOf(f, line)[0]!, S1)]];
	};
	/** `line` in the cited ruling, REG-D-990: names nothing. */
	const inCited = (line: string): Case => {
		const f = fixture();
		appendToRuling(f, 'REG-D-990', [line]);
		return [f, []];
	};

	it('8.6 CODE SPANS IN THE CITED RULING — a line of 100 KB of code spans in the cited ruling, which C3 reads (its strikes and its Status, code spans blanked), names nothing and is read in under 5 s, or in time linear in the line, under Node and under Bun: each backtick run is paired with the next of its length once, and the blanked line is built once (Design F 8.6, Appendix N)', () => {
		inTime(25_000, (n) => inCited('`a` '.repeat(n)));
	});

	it("8.6 STRIKES IN CODE SPANS — a later ruling's withdrawal of EXC-001 after 50,000 tildes each in a code span (200 KB), which the page shows, is red as mistyped, printing its form, and is read in under 5 s, or in time linear in the line, under Node and under Bun: the struck line's check and the net's ~ read the code spans in time linear in the line (Design F 8.6, C2 and Appendix N)", () => {
		inTime(50_000, (n) => mistyped(`${'`~` '.repeat(n)}Withdraws: EXC-001.`));
	});

	it("RB-0 AN UNCLOSED ATTRIBUTE VALUE — a later ruling's withdrawal of EXC-001, then an open tag whose quoted attribute value never closes (100,000 characters, then U+2014), is red as mistyped, printing its form, and is read in under 5 s, or in time linear in the line, under Node and under Bun: an attribute value is read in time linear in the line (review 2's RB-0: under Bun, such a value took time quadratic in the line; Design F 8.6, Appendix N)", () => {
		inTime(100_000, (n) => mistyped(`- Withdraws: EXC-001. See <a href="${'x'.repeat(n)}${cp(0x2014)}`));
	});

	it("RB-1 MANY UNCLOSED COMMENTS — a later ruling's line of 50,000 comment openers that nothing closes (200 KB) names nothing and is read in under 5 s, or in time linear in the line, under Node and under Bun: a comment is tried only where its end stands after the opener (review 2's RB-1; Design F 8.6, C2 and Appendix N)", () => {
		inTime(50_000, (n) => [laterRuling('<!--'.repeat(n)), []]);
	});

	it("RB-2 A LONG RUN OF BULLETS — a later ruling's withdrawal of EXC-001 after 655,359 dashes is red as mistyped, printing its form, and is read in under 5 s, or in time linear in the line, under Node and under Bun: the run of bullets is read one bullet at a time, never by one pattern over the run (review 2's RB-2: under Bun, that pattern matched nothing from 655,359 dashes on, so such a line was neither counted nor red; Design F 8.6, Appendix N)", () => {
		inTime(655_359, (n) => mistyped(`${'-'.repeat(n)}Withdraws: EXC-001.`));
	});

	it("8.6 MANY SIGNS — a later ruling's withdrawal of EXC-001 after 50,000 < each with a space after it (100 KB), which the page shows, is red as mistyped, printing its form, and is read in under 5 s, or in time linear in the line, under Node and under Bun: where a reading's HTML can end is read once for the reading, not once for each sign (Design F 8.6, C2)", () => {
		inTime(50_000, (n) => mistyped(`${'< '.repeat(n)}Withdraws: EXC-001.`));
	});

	it("8.7 MANY JOINS — a later ruling's withdrawal of EXC-001 after 20,000 tags each before a dash (100 KB) is red as mistyped, printing its form, and is read in under 5 s, or in time linear in the line, under Node and under Bun: the walk from each piece a reading drops is made once for the line (Design F 8.7, C2's THE JOINS)", () => {
		inTime(20_000, (n) => mistyped(`${'<b>- '.repeat(n)}Withdraws: EXC-001.`));
	});

	it("8.7 MANY BREAKS — a later ruling's withdrawal of EXC-001 after 20,000 breaks each after a letter (100 KB) is red as mistyped, printing its form, and is read in under 5 s, or in time linear in the line, under Node and under Bun (Design F 8.7, C2's THE JOINS)", () => {
		inTime(20_000, (n) => mistyped(`${'x<br>'.repeat(n)}- Withdraws: EXC-001.`));
	});

	it("8.7 MANY STRIKES — a later ruling's line of 50,000 runs of * and ~ (100 KB) names nothing and is read in under 5 s, or in time linear in the line, under Node and under Bun: GitHub's strikes are read once for each model, in time linear in the line (Design F 8.7, C2's GITHUB'S STRIKES)", () => {
		inTime(50_000, (n) => [laterRuling('*~'.repeat(n)), []]);
	});

	it("8.7 STRIKES IN THE CITED RULING — a line of 100 KB of * and ~ runs in the cited ruling, which C3 reads under each model and as the page shows it, names nothing and is read in under 5 s, or in time linear in the line, under Node and under Bun (Design F 8.7, C3)", () => {
		inTime(50_000, (n) => inCited('*~'.repeat(n)));
	});

	it("8.7 MANY HIDDEN ELEMENTS — a later ruling's withdrawal of EXC-001 after 20,000 script tags that no closing tag ends (160 KB) is red as mistyped, printing its form, and is read in under 5 s, or in time linear in the line, under Node and under Bun: each tag is read once, and in readings (7) and (8) the first script element, which no closing tag ends, hides the rest of the line (Design F 8.7, C2's READINGS (5) TO (8))", () => {
		inTime(20_000, (n) => mistyped(`${'<script>'.repeat(n)}- Withdraws: EXC-001.`));
	});

	it("8.7 MANY BRACKETS — a later ruling's withdrawal of EXC-001 between spaced tildes, with 50,000 [ and a link's ]( after it (50 KB), is red as mistyped, printing its form, and is read in under 5 s, or in time linear in the line, under Node and under Bun: link text is read in time linear in the line (Design F 8.7, C2's GITHUB'S STRIKES)", () => {
		inTime(50_000, (n) => mistyped(`~ - Withdraws: EXC-001. ${'['.repeat(n)}](a ~`));
	});

	it("8.7 A LONG AUTOLINK — a later ruling's withdrawal of EXC-001 after a ~ that a literal autolink's tilde does not close, the autolink's path holding 100,000 ! (100 KB), is red as mistyped, printing its form, and is read in under 5 s, or in time linear in the line, under Node and under Bun: where an autolink's trailing punctuation starts is read once for the line (Design F 8.7, C2's GITHUB'S STRIKES)", () => {
		inTime(100_000, (n) => mistyped(`- ~Withdraws: EXC-001. http://a.b/x~y${'!'.repeat(n)}x`));
	});

	it("8.7 MANY STATUS LABELS — the cited ruling holding a line of 20,000 Status labels in a plain form (200 KB) cannot approve, its Statuses counted in any form, and is read in under 5 s, or in time linear in the line, under Node and under Bun (Design F 8.7, C3)", () => {
		inTime(20_000, (n) => {
			const line = 'Status: x '.repeat(n);
			const [f] = inCited(line);
			const at = linesOf(f, line)[0]!;
			return [f, ['EXC-001', 'EXC-002'].map((id) => SAYS.cannot(id, 'REG-D-990', `${CANNOT.status(n + 1)}, ${READ87.label}`, at))];
		});
	});

	it("8.8 MANY DIGITS — a later ruling's withdrawal of EXC-001 after a dash and 100,000 digits is red as mistyped, printing its form, and is read in under 5 s, or in time linear in the line, under Node and under Bun: a number takes with it at most nine digits that a ) closes, so each step of the walk reads at most eleven characters, in time linear in the line (Design F 8.8, Appendix P: what stands before the label; lead-note-35, 2)", () => {
		inTime(100_000, (n) => mistyped(`- ${'1'.repeat(n)} Withdraws: EXC-001.`));
	});
});

describe('S4, part H: the check under Bun, the runtime the operator runs it on (Design F 8.6)', () => {
	it("8.6 UNDER BUN AS UNDER NODE — each fixture of version 8.6's net, Status and bidirectional-control tests gives the same reds under Bun, the runtime `bun run sonar:exceptions --check` runs the check on, as under Node, the runtime these tests run on, so that what those tests show under Node holds for the check the operator runs: a regular expression can read a line differently on Bun's engine (Design F 8.6, C2 and C3; the lead's answers-18, 5; review 2's RB-2)", () => {
		const all = fixtures86();
		const underBun = problemsUnderBun(all.map(([, f]) => f));
		const differ = all.flatMap(([what, f], i) => {
			const node = problems(f);
			const bun = underBun[i]?.[0];
			return JSON.stringify(bun) === JSON.stringify(node) ? [] : [[what, bun, node]];
		});
		expect(differ, 'each fixture whose reds differ: what it is, its reds under Bun, then under Node').toEqual([]);
	});

	it("8.7 UNDER BUN AS UNDER NODE — each fixture of version 8.7's net and Status tests gives the same reds under Bun as under Node, so that what those tests show under Node holds for the check the operator runs (Design F 8.7, C2 and C3)", () => {
		const all = fixtures87();
		const underBun = problemsUnderBun(all.map(([, f]) => f));
		const differ = all.flatMap(([what, f], i) => {
			const node = problems(f);
			const bun = underBun[i]?.[0];
			return JSON.stringify(bun) === JSON.stringify(node) ? [] : [[what, bun, node]];
		});
		expect(differ, 'each fixture whose reds differ: what it is, its reds under Bun, then under Node').toEqual([]);
	});

	it("8.8 UNDER BUN AS UNDER NODE — each fixture of version 8.8's tests of the decision register (its headings, what stands before the label, its setext lines in a list item, its lines Bun reads with the next character as one, and its references a reading resolves to such a unit) and of the texts, in either register, that the runtimes' Unicode data fold differently gives the same reds under Bun as under Node, so that what those tests show under Node holds for the check the operator runs: a line that holds a unit Bun reads with the next as one, or a code point the runtimes fold differently, as written or as a reading of it shows it, is refused, by code units and by code points, before any other reading, and so is such a string of the exceptions register, so the two runtimes read it alike (Design F 8.8, C2 and THE DECISION REGISTER'S LINES; Appendix P)", () => {
		const all = fixtures88();
		const underBun = problemsUnderBun(all.map(([, f]) => f));
		const differ = all.flatMap(([what, f], i) => {
			const node = problems(f);
			const bun = underBun[i]?.[0];
			return JSON.stringify(bun) === JSON.stringify(node) ? [] : [[what, bun, node]];
		});
		expect(differ, 'each fixture whose reds differ: what it is, its reds under Bun, then under Node').toEqual([]);
	});

	it("8.8 A TEXT THE RUNTIMES FOLD DIFFERENTLY IS REFUSED — a line of the decision register, as written or as a reading of it shows it, and a string of the exceptions register, that holds a code point Node's Unicode data (17.0) and Bun's (15.0) fold differently, one of the refusal's list (runner-core's BUN_FOLDED_RANGES), is red, naming each such code point and its place, why, and what to do, one red for each kind a text holds, the units' first; a line so refused is then read as an empty line, and a register with such a string is judged no further: lead-note-36's fail-open lines (U+1CCEC for the W of a later ruling's Withdraws, U+1CCDA for the E and U+1CCF0 for a 0 of EXC-001, U+1CCD6 for the A of EXC-001's only approval line, and U+1CCE8 for the S of a second Status), two on one line, and a unit Bun reads with the next as one before one of them; a reference to U+1CCEC; U+105D2 then U+0307 in a removal condition, which Node's NFC composes and Bun's does not; both kinds in a pinned line; and an id (CONTROLS: the same lines with fullwidth letters and digits, a reference to one, and a removal condition NFC changes under both runtimes, give the reds they gave before); 8.8 UNDER BUN AS UNDER NODE reads each under Bun (Design F 8.8, Appendix P: Bun's Unicode data; the lead's answers-35, 2 and answers-36, 1)", () => {
		expect(core.bunFoldedPoints('x' + cp(0x019b)), 'CONTROL: a terminal folded BMP point is visited').toEqual([{ point: 0x019b, place: 2 }]);
		const cases = folded88();
		expect(
			cases.map(([what, f]) => [what, noThrow(what, () => problems(f))]),
			'under Node'
		).toEqual(cases.map(([what, , reds]) => [what, reds]));
	});

	it("8.8 REFERENCES ARE THE ONLY WAY IN — for every code point outside U+F800 to U+FBFF but the surrogates, the output of NFKC, NFC, toLowerCase() and toUpperCase(), the folds S4's code applies to outside text, holds no code unit of U+F800 to U+FBFF, and no code point of that range is a primary composite, under Node in this process and under Bun: so a reading reaches such a unit only through a reference, which the refusal reads (CONTROL: U+00AA's NFKC planted as U+F900 in Node's computed map is red, naming it) (Design F 8.8, THE DECISION REGISTER'S LINES, its references; the lead's answers-32 and answers-34, 4 (4))", () => {
		const { node, bun } = foldsOfBoth();
		expect(rangeWriters(node), `under Node (${node.runtime})`).toEqual([]);
		expect(rangeWriters(bun), `under Bun (${bun.runtime})`).toEqual([]);
		const planted: FoldData = { ...node, folds: { ...node.folds, NFKC: { ...node.folds.NFKC, [0xaa]: cp(0xf900) } } };
		expect(rangeWriters(planted), "CONTROL: U+00AA's NFKC planted as U+F900").toEqual(['NFKC of U+00AA writes U+F900']);
	});

	it("8.8 BUN'S UNICODE DATA — the code points whose folds Node's Unicode data and Bun's give differently, computed over every code point but the surrogates through NFKC, NFC, NFKD, NFD, the two case maps and two probes of the combining class, the final sigma's context before it and after it, and Node's primary composites composed again by each runtime, then closed under the folds of both, are the refusal's list (runner-core's BUN_FOLDED_RANGES), as a set: 260 code points as measured, of which 213 differ by a fold, 196 by the final sigma's context (160 of them among the 213), 11 start a composite the runtimes compose differently (none among the 213, 2 among the 196), and 2 join by the closure; a runtime whose Unicode data changes turns it red, naming each code point in one and not the other (CONTROL: U+00AA's NFKC changed in Node's computed map is red, naming it) (Design F 8.8, Appendix P: Bun's Unicode data; the lead's answers-35, 2 and answers-36, 1 (a))", () => {
		const { node, bun } = foldsOfBoth();
		const listed = core.BUN_FOLDED_RANGES;
		const set = foldedSet(node, bun);
		expect(setDifferences(set.codePoints, listed), `the code points ${node.runtime}'s data and ${bun.runtime}'s fold differently, against the refusal's list`).toEqual([]);
		expect([set.codePoints.length, set.parts], 'the set, and its parts where they overlap').toEqual([260, { folds: 213, sigma: 196, sigmaInFolds: 160, starters: 11, startersInFolds: 0, startersInSigma: 2, closure: 2 }]);
		const planted: FoldData = { ...node, folds: { ...node.folds, NFKC: { ...node.folds.NFKC, [0xaa]: 'b' } } };
		expect(setDifferences(foldedSet(planted, bun).codePoints, listed), "CONTROL: U+00AA's NFKC changed in Node's computed map").toEqual(['computed, not listed (1): U+00AA']);
	});

	it("8.8 EVERY READER OF UNICODE DATA IS LISTED — every operation whose output depends on Unicode data (normalize; the case maps and their locale forms; localeCompare, Intl and the toLocale...String methods; in a regular expression, each property escape, the white-space escape, the i flag, the word escapes under i with u or v, a named group's name and a class string; trim and its forms; and the white space Number, parseInt, parseFloat, BigInt and unary plus skip), read by TypeScript's parser in exceptions.ts and the files it loads, that the check reaches from main, is in the census this test holds, by its file, the top-level declaration it stands in, its kind and its count, each held by the refusal, which runs before it, or by a finding that holds under both runtimes; each entry of the census stands in the source, reached; and no file names a member of core by a computed name, which the reach cannot follow (CONTROLS: one more normalize in main is red, naming it; main newly naming core.comparablePath is red, naming its case map) (Design F 8.8, Appendix P: Bun's Unicode data, (b); the lead's answers-36, 1 (b))", () => {
		const dir = join(ROOT, 'scripts/sonar');
		const source = (f: string): string | undefined => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : undefined);
		const census = censusOf(source);
		expect(census.files, "the check's files").toEqual(['exceptions.ts', 'baseline.ts', 'census.ts', 'runner-core.cjs', 'scope.ts']);
		expect(censusDifferences(census, UNICODE_READERS), 'each difference between the operations the check reaches and the census').toEqual([]);
		const first = `${String.fromCodePoint(9)}const rootArg = argv.find(`;
		const text = source('exceptions.ts') ?? '';
		expect(text.split(first), "main's first line, once").toHaveLength(2);
		const at = text.slice(0, text.indexOf(first)).split('\n').length;
		const plant =
			(statement: string) =>
			(f: string): string | undefined =>
				f === 'exceptions.ts' ? text.replace(first, `${String.fromCodePoint(9)}${statement}\n${first}`) : source(f);
		expect(censusDifferences(censusOf(plant("void 'x'.normalize('NFC');")), UNICODE_READERS), 'CONTROL: one more normalize in main').toEqual([
			`reached, not listed: exceptions.ts main normalize (exceptions.ts:${at} 'x'.normalize('NFC'))`
		]);
		const comparable = census.operations.filter((o) => o.file === 'runner-core.cjs' && o.top === 'comparablePath');
		expect(
			comparable.map((o) => o.kind),
			"core.comparablePath's operations, which the check does not reach"
		).toEqual(['toLowerCase']);
		expect(censusDifferences(censusOf(plant('void core.comparablePath;')), UNICODE_READERS), 'CONTROL: main newly naming core.comparablePath').toEqual([
			`reached, not listed: runner-core.cjs comparablePath toLowerCase (${comparable.map((o) => `${o.file}:${o.line} ${o.text}`).join('; ')})`
		]);
	});

	it("8.8 THE PROPERTY ESCAPES AND CASE-BLIND EXPRESSIONS READ ALIKE — each property escape the census lists, each reader of white space it lists (the white-space escape, trim, trimStart, and the white space Number and Number.parseInt skip), and each letter and sign of each case-blind expression the check reaches, alone under iu, matches the same code points over every code point, a surrogate as its lone unit, under Node in this process and under Bun; so do the names' search's case-blind pairs, each code point a case map of either runtime relates to another as a literal atom against the others of its group; and the case maps' finding holds: the code points whose lower or upper case the runtimes give differently are 110, none of them ASCII, and no case of them under either runtime holds an ASCII character (CONTROL: U+0041 taken out of Node's \\p{L} is red, naming it and the escape) (Design F 8.8, Appendix P: Bun's Unicode data, (b) and (c); the lead's answers-36, 1 (b) and (c))", () => {
		const { node, bun } = foldsOfBoth();
		const dir = join(ROOT, 'scripts/sonar');
		const census = censusOf((f) => (existsSync(join(dir, f)) ? readFileSync(join(dir, f), 'utf8') : undefined));
		const caseBlind = reachedOperations(census).filter((o) => o.kind === 'i');
		expect(
			caseBlind.map((o) => `${o.top} ${o.text.slice(0, 1)}`),
			'the case-blind expressions the check reaches, each a regular expression literal'
		).toEqual(['micromarkHttpAt /', 'cmarkDomainAt /', 'STATUS_WORD /']);
		const letters = [...new Set(caseBlind.flatMap((o) => [...o.text.slice(1, o.text.lastIndexOf('/')).replaceAll(/\\(.)/gu, '$1')].filter((c) => /[\p{L}\p{N}:/]/u.test(c))))].sort(
			(a, b) => (a.codePointAt(0) ?? 0) - (b.codePointAt(0) ?? 0)
		);
		expect(letters.join(''), 'their letters and signs').toBe('/:acdefhiknoprstuvw');
		const kinds = (held: Held): string[] => [...new Set(UNICODE_READERS.filter((r) => r.held === held).map((r) => r.kind))];
		const spec: ReaderSpec = { escapes: kinds('property escape'), whiteSpace: kinds('white space'), letters, groups: caseGroups(node, bun) };
		expect(
			[spec.escapes.length, new Set(spec.whiteSpace), spec.groups.length, spec.groups.flat().length],
			"what is read: the 18 property escapes, the readers of white space, and the names' search's groups and their code points"
		).toEqual([18, new Set(['Number', 'Number.parseInt', String.raw`\s`, 'trim', 'trimStart']), 1482, 2995]);
		const nodeSets = readerSets(spec);
		const given = join(tempDir('readers'), 'spec.json');
		writeFileSync(given, JSON.stringify(spec));
		const bunSets = bunValue('readers', READERS_UNDER_BUN, [pathToFileURL(join(ROOT, 'verif/unicode-folds.ts')).href, given]) as ReaderSets;
		expect(
			Object.entries(nodeSets.sets).flatMap(([k, r]) => (r.length === 0 ? [k] : [])),
			'each reader that matches no code point under Node: none, so the measure is not blind'
		).toEqual([]);
		expect(nodeSets.pairs.length, "the names' search's pairs Node matches").toBe(3090);
		expect(readerDifferences(nodeSets, bunSets), `each reader whose code points differ between ${nodeSets.runtime} and ${bunSets.runtime}, and each case-blind pair one matches and the other does not`).toEqual([]);
		expect(caseMapFinding(node, bun), "the case maps' finding: how many code points differ, and each that is ASCII or has an ASCII case").toEqual({ differ: 110, ascii: [] });
		const letter = String.raw`\p{L}`;
		const withoutA: ReaderSets = { ...nodeSets, sets: { ...nodeSets.sets, [letter]: asRanges(codePointsOf(nodeSets.sets[letter] ?? []).filter((c) => c !== 0x41)) } };
		expect(readerDifferences(withoutA, bunSets), `CONTROL: U+0041 taken out of Node's ${letter}`).toEqual([`${letter}: ${bunSets.runtime} alone (1): U+0041`]);
	});

	// Green trivially under Node, which reads no pair as one but a true surrogate pair: this test guards through its Bun
	// run alone, in gate:fast's `bun run test` and in test:coverage. It asserts no defect: on a Bun without it (fixed, or
	// run with BUN_JSC_useRegExpJIT=false) it counts only the true pairs, and is green. Its CONTROL, run once and recorded
	// in H's report: the refusal narrowed to U+F900 to U+FBFF turns it red under a Bun with the defect.
	it("8.8 EVERY PAIR BUN READS AS ONE IS REFUSED — every pair of code units the engine reads as one character (/^.$/su), of the full product of U+D800 to U+DBFF and U+F800 to U+FBFF with U+DC00 to U+DFFF and U+FC00 to U+FFFF, and of every other lead but the surrogates with every 64th code unit and the four ends (68,407,296 pairs), is a true surrogate pair, or holds a unit the refusal names (runner-core's bunMisreadUnits, the one definition), under Node in this process and under Bun: a Bun release that joined a pair the refusal does not cover turns it red; one that stopped joining leaves it green; and every true pair is read as one, or the measure is blind (Design F 8.8; Appendix P: Bun reads a pair as one; the lead's answers-29, 3)", () => {
		const node = pairsReadAsOne();
		expect(node, 'under Node: every pair read, each true surrogate pair read as one, and no other').toEqual({ pairs: 68_407_296, truePairs: 1_048_576, refused: 0, uncovered: 0, named: [] });
		const bun = bunValue('pairs', PAIRS_UNDER_BUN, [pathToFileURL(join(ROOT, 'verif/bun-pairs.ts')).href]) as PairsRead;
		expect(
			[bun.pairs, bun.truePairs, bun.uncovered, bun.named],
			'under Bun: every pair read, each true surrogate pair read as one, and none other read as one that holds no unit the refusal names'
		).toEqual([68_407_296, 1_048_576, 0, []]);
	});

	it("8.8 THE UNICODE DATA — the general category of every code point but the surrogates (1,112,064), as this runtime's regular expressions read it through \\p{General_Category=...}, each category's count, runs and digest and the whole map's digest, is the pin's, under Node in this process and under Bun, the runtime the operator runs the check on: THE NET's bullets and limit 24 are classes of these categories, so a runtime whose Unicode data differs reads them otherwise, and its version string does not say so (Bun 1.3.14 reports Unicode 15.0 and reads 17.0); the pin is Python's unicodedata 17.0.0's map, as verif/unicode-categories.py prints it; a red names each category that differs, a finding to file in this finding's form, never a digest refreshed without one (CONTROL: U+0041 moved from Lu to Ll is red, naming both and the whole map) (Design F 8.8; Appendix P: the Unicode pin; the lead's answers-26, 6, answers-27, 2 and answers-28, 3)", () => {
		const runs = generalCategoryRuns();
		const what = "a runtime whose Unicode data differs: a finding to file in this finding's form, never a digest refreshed without one";
		expect(pinDifferences(summarize(runs), PIN88), `under Node: each category that differs from the pin (${what})`).toEqual([]);
		expect(pinDifferences(summarize(withCategory(runs, 0x41, 'Ll')), PIN88), 'CONTROL: U+0041 moved from Lu to Ll').toEqual([
			'Lu: 1885 code points in 655 runs (d365570c2912fea5) here, 1886 in 655 runs (a668928b0124e485) in the pin',
			'Ll: 2284 code points in 665 runs (f096e5b3e5239123) here, 2283 in 664 runs (973f55e9f8b5fa69) in the pin',
			'the whole map: ee0d82b66709d09d here, f8c93cab8aae3256 in the pin'
		]);
		const bun = bunValue('unicode', UNICODE_UNDER_BUN, [pathToFileURL(join(ROOT, 'verif/unicode-categories.ts')).href]) as CategorySummary;
		expect(pinDifferences(bun, PIN88), `under Bun: each category that differs from the pin (${what})`).toEqual([]);
	});
});

describe('S4, part H: the dated markers (Design F 8.4, C4), each fault alone', () => {
	const MARK = '- ⭑ **2026-12-11** (the lead): a note on the ruling.';
	const S1_EXP = 'EXC-001 typescript:S3776 (`sonarjs/cognitive-complexity`) at `scripts/a.ts` (1); Temporary: expiry 2027-06-30.';
	const S4 = 'EXC-004 typescript:S3776 (`sonarjs/cognitive-complexity`) at `scripts/a.ts` (1); Not temporary.';
	/** The register with EXC-004 in place of EXC-001, its marker citing it. */
	const renumbered = (f: Fixture): void => {
		entry(f, 0).id = 'EXC-004';
		f.sources['scripts/a.ts'] = (f.sources['scripts/a.ts'] ?? '').replace('-- EXC-001 ', '-- EXC-004 ');
	};

	it("MARKER NEW TERM — an approval line after a ruling's first dated marker that renumbers no line before it is red, and counts for nothing: a lead's marker cannot state a new term", () => {
		const f = fixture();
		appendToRuling(f, 'REG-D-990', [MARK, approves(S1_EXP)]);
		const red = SAYS.marker('EXC-001', 'REG-D-990', linesOf(f, approves(S1_EXP))[0]!, linesOf(f, MARK)[0]!);
		expect(problems(f), 'the entry unchanged').toEqual([red]);
		entry(f, 0).term = { temporary: true, expiry: '2027-06-30' };
		expect(problems(f), "the entry given the line's term").toEqual([
			red,
			SAYS.changed('EXC-001', 'REG-D-990', S1, S1_EXP, ['term'], ['its term, from `Not temporary.` to `Temporary: expiry 2027-06-30.`'])
		]);
	});

	it('MARKER RENUMBERS — CONTROL: a line after the marker that holds, but for its id, the statement of exactly one approval line before it renumbers it, and counts for its new id', () => {
		const f = fixture();
		appendToRuling(f, 'REG-D-990', [MARK, approves(S4)]);
		renumbered(f);
		expect(problems(f)).toEqual([]);
	});

	it('MARKER TWO BEFORE — the same line, when two approval lines before the marker hold its statement but for their ids: it renumbers neither, red, and its id has no line', () => {
		const f = fixture();
		appendToRuling(f, 'REG-D-990', [approves(S4.replace('EXC-004 ', 'EXC-005 ')), MARK, approves(S4)]);
		renumbered(f);
		expect(problems(f)).toEqual([SAYS.marker('EXC-004', 'REG-D-990', linesOf(f, approves(S4))[0]!, linesOf(f, MARK)[0]!), SAYS.noLine('EXC-004', 'REG-D-990', S4)]);
	});

	it("MARKER FORMS — a marker with ⭐, with * for its bullet, and with no symbol; and in the rest of C4's words (version 8.5, part H's review): the date bold by __, bold italic, a symbol with no white space after it, and a numbered bullet: each a marker", () => {
		const marks = [
			'- ⭐ **2026-12-11** (the lead): a note.',
			'* ⭑ **2026-12-11** (the lead): a note.',
			'- **2026-12-11** (the lead): a note.',
			'- __2026-12-11__ (the lead): a note.',
			'- ***2026-12-11*** (the lead): a note.',
			'- ⭑**2026-12-11** (the lead): a note.',
			'1. **2026-12-11** (the lead): a note.',
			'1) **2026-12-11** (the lead): a note.'
		];
		const got = marks.map((mark) => {
			const f = fixture();
			appendToRuling(f, 'REG-D-990', [mark, approves(S1_EXP)]);
			return [mark, problems(f), SAYS.marker('EXC-001', 'REG-D-990', linesOf(f, approves(S1_EXP))[0]!, linesOf(f, mark)[0]!)];
		});
		expect(got.map(([mark, p]) => [mark, p])).toEqual(got.map(([mark, , red]) => [mark, [red]]));
	});

	it("8.5 MARKER UNREAD — an entry's only line, moved after a marker in a form version 8.4's build did not read, renumbers nothing: red as a marker, and the ruling holds no line for it; a bold bullet that is no date is no marker (CONTROL) (Design F 8.5, C4; part H's review)", () => {
		const marks = ['- __2026-12-11__ (the lead): a note.', '- ***2026-12-11*** (the lead): a note.', '- ⭑**2026-12-11** (the lead): a note.', '1. **2026-12-11** (the lead): a note.'];
		const got = marks.map((mark) => {
			const f = fixture();
			dropLine(f, approves(S1));
			appendToRuling(f, 'REG-D-990', [mark, approves(S1)]);
			return [mark, problems(f), [SAYS.marker('EXC-001', 'REG-D-990', linesOf(f, approves(S1))[0]!, linesOf(f, mark)[0]!), SAYS.noLine('EXC-001', 'REG-D-990', S1)]];
		});
		expect(got.map(([mark, p]) => [mark, p])).toEqual(got.map(([mark, , red]) => [mark, red]));
		const control = fixture();
		dropLine(control, approves(S1));
		appendToRuling(control, 'REG-D-990', ['- **A note** (the lead): no date.', approves(S1)]);
		expect(problems(control), 'CONTROL: a bold bullet that is no date').toEqual([]);
	});

	it('MARKER WITHDRAWAL — a withdrawal after a marker counts where it stands: red, withdrawn; an approval line after a marker in a later ruling counts for nothing, so the earlier line decides, red only as a marker', () => {
		const f = fixture();
		addRuling(f, 'REG-D-999', [MARK, '- Withdraws: EXC-001.']);
		expect(problems(f), 'withdrawn').toEqual([SAYS.withdrawn('EXC-001', 'REG-D-999', S1)]);
		const g = fixture();
		addRuling(g, 'REG-D-999', [MARK, approves(S1)]);
		expect(problems(g), "a later ruling's approval after its marker").toEqual([SAYS.marker('EXC-001', 'REG-D-999', linesOf(g, approves(S1))[1]!, linesOf(g, MARK)[0]!)]);
	});
});

describe("S4, part H: a changed statement, and what differs (the lead's answers-3, R4-1 and R4-2; answers-8, Q4), each fault alone", () => {
	const S3_NOW = (term: string): string => `EXC-003 typescript:S6582 (\`@typescript-eslint/prefer-optional-chain\`) at \`scripts/b.ts\` (2); ${term}`;

	it("F-R4-1 RULING TEXT — a ruling whose line states another expiry, its text naming the entry's new expiry only (a) for another entry, (b) in a struck span, (c) in a folder name: the term changed, red each time", () => {
		const x = 'EXC-001 typescript:S3776 (`sonarjs/cognitive-complexity`) at `scripts/a.ts` (1); Temporary: expiry 2027-01-31.';
		const now = 'EXC-001 typescript:S3776 (`sonarjs/cognitive-complexity`) at `scripts/a.ts` (1); Temporary: expiry 2027-06-30.';
		const cases = [
			['(a) another entry', "EXC-003's expiry stays 2027-06-30."],
			['(b) a struck span', 'Its expiry was ~~2027-06-30~~.'],
			['(c) a folder name', 'Its record is sweep-2027-06-30-abcdef12.']
		] as const;
		const got = cases.map(([label, prose]) => {
			const f = fixture();
			addRuling(f, 'REG-D-999', [prose, '', approves(x)]);
			entry(f, 0).term = { temporary: true, expiry: '2027-06-30' };
			entry(f, 0).approval = { ruling: 'REG-D-999', kind: 'sponsor' };
			return [label, problems(f)];
		});
		const red = SAYS.changed('EXC-001', 'REG-D-999', x, now, ['term'], ['its term, from `Temporary: expiry 2027-01-31.` to `Temporary: expiry 2027-06-30.`']);
		expect(got).toEqual(cases.map(([label]) => [label, [red]]));
	});

	it("F-R4-2 TERM TAKEN OUT — EXC-003's expiry taken out of its term, and its term made permanent, under the ruling whose line states its expiry: the term changed, red each time", () => {
		const cases = [
			['(a) its expiry taken out', { temporary: true, removal: 'when the parser of record accepts the chain' }, 'Temporary: removal condition "when the parser of record accepts the chain".'],
			['(b) made permanent', { temporary: false }, 'Not temporary.']
		] as const;
		const got = cases.map(([label, term]) => {
			const f = fixture();
			entry(f, 2).term = term;
			return [label, problems(f)];
		});
		expect(got).toEqual(
			cases.map(([label, , t]) => [
				label,
				[SAYS.changed('EXC-003', 'REG-D-992', S3, S3_NOW(t), ['term'], [`its term, from \`Temporary: removal condition "when the parser of record accepts the chain"; expiry 2027-06-30.\` to \`${t}\``])]
			])
		);
	});

	it('MOVED REVIEW and CHANGED REMOVAL — a review date moved, and a removal condition reworded, under the ruling whose line states the old: the term changed, red each time', () => {
		const f = fixture();
		entry(f, 1).term = { temporary: true, review: '2027-03-01' };
		expect(problems(f), 'a review date moved').toEqual([
			SAYS.changed('EXC-002', 'REG-D-990', S2, S2.replace('review by 2027-01-01', 'review by 2027-03-01'), ['term'], ['its term, from `Temporary: review by 2027-01-01.` to `Temporary: review by 2027-03-01.`'])
		]);
		const g = fixture();
		entry(g, 2).term = { temporary: true, removal: 'when the parser of record accepts optional chains', expiry: '2027-06-30' };
		const t = 'Temporary: removal condition "when the parser of record accepts optional chains"; expiry 2027-06-30.';
		expect(problems(g), 'a removal condition reworded').toEqual([
			SAYS.changed('EXC-003', 'REG-D-992', S3, S3_NOW(t), ['term'], [`its term, from \`Temporary: removal condition "when the parser of record accepts the chain"; expiry 2027-06-30.\` to \`${t}\``])
		]);
	});

	it('ROUND TRIP — the line a red prints, put alone on a line of a new sponsor ruling that the entry cites, approves it: green', () => {
		const f = fixture();
		entry(f, 2).term = { temporary: true, removal: 'when the parser of record accepts the chain' };
		const [red] = problems(f);
		const at = (red ?? '').indexOf('the entry now states: ');
		const line = (red ?? '').slice(at + 'the entry now states: '.length, -1);
		expect([at > 0, line.startsWith('- Approves: EXC-003 ')], `the line the red prints: ${red}`).toEqual([true, true]);
		addRuling(f, 'REG-D-999', [line]);
		entry(f, 2).approval = { ruling: 'REG-D-999', kind: 'sponsor' };
		expect(problems(f)).toEqual([]);
	});

	it('EXCEPTS CHANGED — a count raised, a file added, a file dropped, the rule changed, and a pinned entry stated as marked, each under the ruling whose line states the old: what it excepts changed, red, naming what differs', () => {
		const count = fixture();
		entry(count, 0).locations = [{ path: 'scripts/a.ts', markers: 2 }];
		addLine(count, 'scripts/a.ts', '// eslint-disable-next-line sonarjs/cognitive-complexity -- EXC-001 a second');
		const added = fixture();
		entry(added, 0).locations = [
			{ path: 'scripts/a.ts', markers: 1 },
			{ path: 'scripts/c.ts', markers: 1 }
		];
		addLine(added, 'scripts/c.ts', '// eslint-disable-next-line sonarjs/cognitive-complexity -- EXC-001 a copy elsewhere');
		const dropped = fixture();
		const two = 'EXC-001 typescript:S3776 (`sonarjs/cognitive-complexity`) at `scripts/a.ts` (1), `scripts/c.ts` (1); Not temporary.';
		approveIn(dropped, 'REG-D-990', approves(two));
		const rule = fixture();
		entry(rule, 0).rule = { key: 'typescript:S6582', eslintName: '@typescript-eslint/prefer-optional-chain' };
		rule.sources['scripts/a.ts'] = (rule.sources['scripts/a.ts'] ?? '').replace('sonarjs/cognitive-complexity', '@typescript-eslint/prefer-optional-chain');
		const form = fixture();
		const marked = 'EXC-002 typescript:S3776 (`sonarjs/cognitive-complexity`) at `scripts/x.ts` (1); Temporary: review by 2027-01-01.';
		approveIn(form, 'REG-D-990', approves(marked));
		const at = (n: string): string => `EXC-001 typescript:S3776 (\`sonarjs/cognitive-complexity\`) at ${n}; Not temporary.`;
		expect([count, added, dropped, rule, form].map((f) => problems(f))).toEqual([
			[SAYS.changed('EXC-001', 'REG-D-990', S1, at('`scripts/a.ts` (2)'), ['excepts'], ['the count at `scripts/a.ts`, from 1 to 2'])],
			[SAYS.changed('EXC-001', 'REG-D-990', S1, at('`scripts/a.ts` (1), `scripts/c.ts` (1)'), ['excepts'], ['`scripts/c.ts` added'])],
			[SAYS.changed('EXC-001', 'REG-D-990', two, S1, ['excepts'], ['`scripts/c.ts` dropped'])],
			[
				SAYS.changed('EXC-001', 'REG-D-990', S1, 'EXC-001 typescript:S6582 (`@typescript-eslint/prefer-optional-chain`) at `scripts/a.ts` (1); Not temporary.', ['excepts'], [
					'its rule, from typescript:S3776 (`sonarjs/cognitive-complexity`) to typescript:S6582 (`@typescript-eslint/prefer-optional-chain`)'
				])
			],
			[SAYS.changed('EXC-002', 'REG-D-990', marked, S2, ['excepts'], ['its form, from marked to pinned'])]
		]);
	});

	it("PINNED CHANGED — a pinned entry's path, line and count, each changed under the ruling whose line states the old: what it excepts changed, red, naming what differs", () => {
		const path = fixture();
		const moved = 'verif/fixtures/phase7/reference/src/options2.js';
		(entry(path, 1).pinned as Json).path = moved;
		path.sources[moved] = `${PINNED_CODE}\n`;
		const line = fixture();
		(entry(line, 1).pinned as Json).code = 'export const options = { };';
		const count = fixture();
		(entry(count, 1).pinned as Json).findings = 2;
		expect([path, line, count].map((f) => problems(f))).toEqual([
			[SAYS.changed('EXC-002', 'REG-D-990', S2, S2.replace('src/options.js', 'src/options2.js'), ['excepts'], [`its path, from \`${PINNED_FILE}\` to \`${moved}\``])],
			[SAYS.changed('EXC-002', 'REG-D-990', S2, S2.replace('line `export const options = {};`', 'line `export const options = { };`'), ['excepts'], ['its line, from `export const options = {};` to `export const options = { };`'])],
			[SAYS.changed('EXC-002', 'REG-D-990', S2, S2.replace('(1);', '(2);'), ['excepts'], ['its count, from 1 to 2'])]
		]);
	});

	it('BOTH — what an entry excepts and its term, each changed: both are said, and every clause, in the statement\'s order', () => {
		const f = fixture();
		entry(f, 2).locations = [{ path: 'scripts/b.ts', markers: 3 }];
		addLine(f, 'scripts/b.ts', '\t// eslint-disable-next-line @typescript-eslint/prefer-optional-chain -- EXC-003 a third');
		entry(f, 2).term = { temporary: true, removal: 'when the parser of record accepts the chain' };
		const now = 'EXC-003 typescript:S6582 (`@typescript-eslint/prefer-optional-chain`) at `scripts/b.ts` (3); Temporary: removal condition "when the parser of record accepts the chain".';
		expect(problems(f)).toEqual([
			SAYS.changed('EXC-003', 'REG-D-992', S3, now, ['excepts', 'term'], [
				'the count at `scripts/b.ts`, from 2 to 3',
				'its term, from `Temporary: removal condition "when the parser of record accepts the chain"; expiry 2027-06-30.` to `Temporary: removal condition "when the parser of record accepts the chain".`'
			])
		]);
	});
});
