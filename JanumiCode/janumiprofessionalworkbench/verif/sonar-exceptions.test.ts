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
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { afterAll, describe, expect, it } from 'vitest';
import { BASELINE_FILE } from '../scripts/sonar/baseline.js';
import {
	baselineItemProblems,
	baselineRecordProblems,
	checkTree,
	commentsOf,
	isDate,
	isNoSonar,
	main,
	MARKER_FORM,
	pageDrift,
	PAGE_FILE,
	passedDates,
	problemsOf,
	readInputs,
	REGISTER_FILE,
	renderPage,
	RULE_SET_FILE,
	RULINGS_FILE,
	type BaselineItem,
	type ProofRun,
	type Register,
	type SourceComment
} from '../scripts/sonar/exceptions.js';

type Core = typeof import('../scripts/sonar/runner-core.cjs');

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const core = createRequire(import.meta.url)('../scripts/sonar/runner-core.cjs') as Core;
const read = (rel: string): string => readFileSync(join(ROOT, rel), 'utf8');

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

const RULINGS = [
	'# A decision register (a fixture)',
	'',
	'## Rulings',
	'',
	'### REG-D-990 — SPONSOR RULING: the first exceptions',
	'',
	'EXC-001 and EXC-002 are approved, each for the reason its entry gives; and BASE-001, the engine baseline.',
	'',
	'### REG-D-991 — SPONSOR RULING: the lead may approve exceptions',
	'',
	'A delegation, recorded.',
	'',
	'### REG-D-992 — DELEGATED (`REG-D-991`): an exception approved under the delegation',
	'',
	'EXC-003 is approved under REG-D-991, until its expiry, 2027-06-30.',
	'',
	"### REG-D-993 — DECISION: a lead's own decision",
	'',
	'It names EXC-001, EXC-003 and BASE-001.',
	'',
	'### ~~REG-D-994~~ — SPONSOR RULING: struck',
	'',
	'It names EXC-001.',
	'',
	'### REG-D-995 — DELEGATED (`REG-D-993`): a delegation that rests on a decision',
	'',
	'It names EXC-003 and 2027-06-30.',
	'',
	'### REG-D-996 — DELEGATED: no delegation named',
	'',
	'It names EXC-003 and 2027-06-30.',
	'',
	'### REG-D-997 — SPONSOR RULING: about something else',
	'',
	'It names EXC-0010 and XEXC-001, and nothing more.',
	'',
	'### REG-D-998 — DELEGATED (`REG-D-999`): a delegation the register does not hold',
	'',
	'It names EXC-003 and 2027-06-30.',
	'',
	'### REG-D-900 — SPONSOR RULING: the first term of two exceptions',
	'',
	'EXC-001 and EXC-002 are approved until 2026-12-01.',
	'',
	'### REG-D-901 — SPONSOR RULING: the two exceptions renewed',
	'',
	'EXC-001 and EXC-002 are renewed until 2027-06-01.',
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

// ── The real tree, first ─────────────────────────────────────────────────────────────────────────────────────────

describe('the real tree', () => {
	it('CONTROL — passes every check: the register, the rulings, the pins, the scan of the Sonar scope, the join and the page', () => {
		expect(checkTree(ROOT, readInputs(ROOT), new Date().toISOString().slice(0, 10))).toEqual([]);
	});

	it('the command, run as an operator runs it, says every check holds', () => {
		const r = spawnSync('bun', ['run', 'scripts/sonar/exceptions.ts', '--check'], { cwd: ROOT, encoding: 'utf8' });
		expect(r.stderr).toBe('');
		expect(r.stdout).toMatch(/^sonar:exceptions --check — every check holds \(\d+ exception\(s\)\)\.\n$/m);
		expect(r.status).toBe(0);
	});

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
		expect(problems(f)).toEqual(['EXC-001: its approval is "sponsor", but REG-D-993 is not a sponsor ruling (its heading reads "DECISION: a lead\'s own decision")']);
	});

	it('a delegated approval whose ruling names no delegation', () => {
		const f = fixture();
		entry(f, 2).approval = { ruling: 'REG-D-996', kind: 'delegated' };
		expect(problems(f)).toEqual(['EXC-003: its approval is "delegated", but REG-D-996\'s heading does not read DELEGATED (`REG-D-nnn`)']);
	});

	it('a delegation that rests on a decision, not on the sponsor', () => {
		const f = fixture();
		entry(f, 2).approval = { ruling: 'REG-D-995', kind: 'delegated' };
		expect(problems(f)).toEqual(['EXC-003: REG-D-995 rests on the delegation REG-D-993, which is not a sponsor ruling (its heading reads "DECISION: a lead\'s own decision")']);
	});

	it('a delegation the register does not hold', () => {
		const f = fixture();
		entry(f, 2).approval = { ruling: 'REG-D-998', kind: 'delegated' };
		expect(problems(f)).toEqual([`EXC-003: REG-D-998 rests on the delegation REG-D-999, which the decision register does not hold (${RULINGS_PATH})`]);
	});

	it('a ruling that does not name the entry: EXC-0010 and XEXC-001 are not EXC-001', () => {
		const f = fixture();
		entry(f, 0).approval = { ruling: 'REG-D-997', kind: 'sponsor' };
		expect(problems(f)).toEqual(['EXC-001: REG-D-997 does not name EXC-001']);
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
		expect(problems(f)).toEqual(['EXC-002: scripts/a.ts is under no folder the register declares pinned']);
	});

	it('a pinned file outside the Sonar scope', () => {
		const f = fixture();
		entry(f, 1).pinned = { path: 'verif/fixtures/phase7/reference/src/gone.js', code: PINNED_CODE, findings: 1 };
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
		expect(page).toContain('- **Term:** Temporary: removal condition: when the parser of record accepts the chain; expiry 2027-06-30.');
		expect(page).toContain('- **Term:** Temporary: review by 2027-01-01.');
		expect(page).toContain('- **Term:** Not temporary.');
		(f.register.pinnedFolders as Json[])[0]!.pin = 'a | b';
		expect(renderPage(f.register as unknown as Register)).toContain('"a &#124; b"');
		(entry(f, 1).pinned as Json).code = 'const t = `x${y}`;';
		expect(renderPage(f.register as unknown as Register), "a pinned line holding backticks, in a code span that holds them").toContain('the line ``const t = `x${y}`;``, 1 finding(s)');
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
		f.sources[PINNED_FILE] = `// a pinned file\r${PINNED_CODE}\r`;
		expect(problems(f)).toEqual([]);
	});

	it("JOIN DAY — a pinned entry is joined through its expiry's own day and not at all the day after: its line gone, and then its file gone, are red on the day and green the day after", () => {
		const f = fixture();
		entry(f, 1).term = { temporary: true, expiry: '2026-12-01' };
		entry(f, 1).approval = { ruling: 'REG-D-900', kind: 'sponsor' };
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

	it("(g) RENEWAL RULING — an expiry is approved only by a ruling that names it, for a marked entry and a pinned one: an expiry moved later under the old ruling is red, and a ruling that names the new date is green", () => {
		for (const i of [0, 1]) {
			const f = fixture();
			const id = String(entry(f, i).id);
			entry(f, i).term = { temporary: true, expiry: '2027-06-01' };
			entry(f, i).approval = { ruling: 'REG-D-900', kind: 'sponsor' };
			expect(problems(f), `${id}, its expiry moved later under REG-D-900`).toEqual([
				`${id}'s expiry 2027-06-01 is not named by REG-D-900: a renewal needs a ruling that names it`
			]);
			entry(f, i).approval = { ruling: 'REG-D-901', kind: 'sponsor' };
			expect(problems(f), `${id} under REG-D-901, which names the date`).toEqual([]);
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
		expect(problems(withBaseline({ approval: { ruling: 'REG-D-993', kind: 'sponsor' } }))).toEqual([
			'BASE-001: its approval is "sponsor", but REG-D-993 is not a sponsor ruling (its heading reads "DECISION: a lead\'s own decision")'
		]);
	});

	it('PREDICTED RED — a ruling that does not name the baseline', () => {
		expect(problems(withBaseline({ approval: { ruling: 'REG-D-997', kind: 'sponsor' } }))).toEqual(['BASE-001: REG-D-997 does not name BASE-001']);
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
