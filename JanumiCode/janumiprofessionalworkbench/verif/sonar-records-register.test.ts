/**
 * Clause 7's register rules, the notes and --next-id (JAN-SONARCM S4; Design F §5.3, §6.7; the build plan's Step 11):
 * S5's form and its pinned join on the day the CONTROL is given, R-EXP and R-RUN, what a sweep's report notes of the
 * running entries, and the next exception id. One of the records tests' area files (the build plan's Q2, as part 7c
 * measured it: from Step 8 each step's scenarios go into a file of their own); the fixtures are
 * `verif/sonar-records-fixture.ts`'s, shared. Step 11 is built in six parts (the fifth, e, the table of every reader
 * of the records' versions; the sixth, f, a census by search of every expression that could combine several records'
 * values): part a's tests here are the build's own reds, each seen red first against the code before it existed, and
 * the model's scenarios of R-EXP and the held count that are pure (`f8scen.py`'s RENAMEAFTER, EVD-2 and B5-1 REUSESAME,
 * over records the tests write themselves); parts b, c and d add the model's scenarios that run through the fake runner
 * and real git (b R-EXP's and --next-id's, c R-RUN's sums, d S5's join's, R-RUN's count's and the notes'), each seen
 * red first under its control or under a mutant of its own, and parts b and c more of the build's own reds, each seen
 * red first under a mutant of the code (--next-id's lenient reading, which versions R-EXP and R-RUN read, in each of
 * R-RUN's two readings of them, and which record each of R-EXP's forms names); part e's, in the last describe, the cases
 * of the table of every reader of the records' versions, each side seen red first under a mutant of the code: HEAD's
 * tree's records or every version, proper or not, whole at some commit or not, every record's item or value or one
 * record's alone, and R-RUN's floor; and part f's eight, in the same describe, each side its census found a probe
 * survive, seen red first under a mutant of the code: '§5.2 SAME BYTES EVERY RECORD —', '§6.1 ANY PROPER VERSION —',
 * '§6.2b VERSIONS LISTED —', '§6.2b VERSIONS WAY —', '§6.2a CASE 1 EVERY VERSION —', '§6.1 PENDING EVERY FOLDER —',
 * '§6.2a BESIDE EVERY VERDICT —' and '§6.2a CASE 7 EVERY ADDITION —'.
 *
 * Every sweep passes its clock, the engine, the account's names and the home folder (B7), and every sweep or --fit
 * whose output is committed asserts the check after it (B13): green, but where the red that commit leaves is the
 * scenario (SW-1 J2b's data commit, R-RUN's; EVD-1 TWOLINES's --fit after its merge, R-EXP's). Each list the check
 * gives is asserted whole.
 */

import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASELINE_FILE, byCodePoint, foundOf, OPERATIONS_PAGE, recordFolderName, recordJson, RECORDS_DIR, type FoundEntry, type SweepRecord } from '../scripts/sonar/baseline.js';
import {
	controlProblems,
	expiredCount,
	expiredOf,
	heldCount,
	nextIdFrom,
	nextIdOf,
	nStar,
	readHistory,
	rExpProblems,
	rRunProblems,
	runningNotes,
	SHALLOW_CLONE,
	strayWay,
	type FolderRecord,
	type StrayVerdict
} from '../scripts/sonar/baseline-history.js';
import { gitPort } from '../scripts/sonar/census.js';
import { main as exceptionsMain, PAGE_FILE, REGISTER_FILE, renderPage, RULINGS_FILE, type Entry, type Pinned, type Register } from '../scripts/sonar/exceptions.js';
import { comparisonOf, EXIT, type Spawn } from '../scripts/sonar/sweep.js';
import {
	analysedResult,
	base001,
	blockNotGiven,
	commandOn,
	control,
	dataCommitted,
	exceptionEntry,
	firstOn,
	fitOn,
	FIXTURE_REGISTER,
	HELD_W,
	heldNow,
	heldOver,
	ITEM_BACK,
	jpwbRepo,
	LINE_W,
	LINE_W_FIXED,
	NAMED_BY_NONE,
	notProperOrWhole,
	PAGE_LINES,
	pinEntry,
	pinOfW,
	recordFile,
	recordOf,
	recording,
	recordsStay,
	reportedFolder,
	runFinding,
	seamsAt,
	setBaselines,
	setExceptions,
	short,
	started,
	STRAY_SAYS,
	SWEPT_AT,
	sweepRecord,
	textNotGiven,
	twoPins,
	WHOLE_NOWHERE,
	WHOLE_SOMEWHERE,
	wholeRecord,
	WRITE_AFTER,
	WRITE_AT,
	writeCommitted,
	writeDerived,
	writeRecord,
	XY_RESULTS,
	XY_SOURCE,
	type JpwbRepo
} from './sonar-records-fixture.js';

/** The model's P1 (f8scen.py): EXC-001 pins p.ts's `let w = 0;` until 2026-12-01, under REG-D-900. */
const P1 = pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2026-12-01');
/** The model's P2 (f8scen.py): EXC-002 pins s.ts's `let w = 0;` until 2027-02-01, under REG-D-900. */
const P2 = pinEntry('EXC-002', 'src/s.ts', LINE_W, 1, '2027-02-01');
/** The model's K (f8scen.py's REPOINT): `let k = 5;`, another line with a finding of typescript:S7; and its identity as a held count keys it. */
const LINE_K = 'let k = 5; // @S7\n';
const HELD_K = 'S7 letk=5;//@S7';
/** When the model's fourth sweep starts (f8scen.py's B5-1 REUSESAME): two months after WRITE_AFTER, past a 2027-03-01 term. */
const WRITE_MARCH = '2027-03-18T09:00:00.000Z';

/** A pinned entry with its pin changed by `change` (its path, its code or its count). */
function repinned(e: Entry, change: Partial<Pinned>): Entry {
	if (e.pinned === undefined) throw new Error(`${e.id} is not a pinned entry`);
	return { ...e, pinned: { ...e.pinned, ...change } };
}

/** The fixture register holding `entries`, as S5's form and the register rules read it. */
function registerOf(entries: readonly Entry[]): Register {
	return { ...FIXTURE_REGISTER, exceptions: entries } as unknown as Register;
}

/** A record's found as the fake engine finds it in `files` (the model's marker grammar, f8mock.py): each `@S<n>` on a line a finding of typescript:S<n> on it, under F-16's selection (`foundOf`). */
function foundIn(files: Readonly<Record<string, string>>): FoundEntry[] {
	const results = Object.fromEntries(
		Object.entries(files).map(([path, text]) => [path, analysedResult(...text.split('\n').flatMap((line, i) => [...line.matchAll(/@S(\d+)/g)].map((m) => runFinding(`typescript:S${m[1]}`, i + 1, line))))])
	);
	return foundOf(results);
}

/** How many pure records the tests have made: each takes a commit of its own. */
let swept = 0;

/**
 * The record a sweep of `files` started at `at` writes, pure (the model's `m.sweep`, over records the test makes itself):
 * its found by the fake engine's grammar, and at a --write, EXPIRED of the register's `entries` on its day (`expiredOf`,
 * the sweep's own); its folder named by its date and a commit of its own.
 */
function sweptRecord(kind: SweepRecord['kind'], at: string, files: Readonly<Record<string, string>>, entries: readonly Entry[] = []): FolderRecord {
	const commit = (++swept).toString(16).padStart(2, '0').repeat(20);
	const rec = sweepRecord(kind, at, { commit, found: foundIn(files), expired: kind === 'write' ? expiredOf(registerOf(entries), at.slice(0, 10)) : [] });
	return { folder: recordFolderName(rec.date, commit), rec };
}

/** What a --write of `rec` reports as NEW over the records before it (§5.2: found + kept − HELD), by the sweep's own `comparisonOf`: each identity with its count. */
function newOf(before: readonly FolderRecord[], rec: FolderRecord): Record<string, number> {
	const last = before.at(-1) ?? rec;
	const comparison = comparisonOf(
		before.map((r) => r.rec),
		rec.rec,
		{ folder: last.folder, rec: last.rec, results: undefined },
		{}
	);
	return Object.fromEntries(comparison.new.map((n) => [`${n.rule} ${n.code}`, n.count]));
}

/**
 * R-EXP over `records` (`rExpProblems`), as clause 7 asks it of a register holding `entries`: each path in `tree` a file
 * the work tree holds, and its ways out printing --next-id's answer over the register, `records` and `versions`, the
 * register's versions in HEAD's history (`nextIdFrom`, the pure part of --next-id's one function).
 */
function rExpOf(records: readonly FolderRecord[], entries: readonly Entry[], tree: readonly string[], versions: readonly Entry[][]): string[] {
	const register = registerOf(entries);
	const nextId = (): string =>
		nextIdFrom(
			register,
			records.map((r) => r.rec),
			versions.map((v) => registerOf(v))
		);
	return rExpProblems(records, register, (path) => tree.includes(path), nextId);
}

/** R-EXP's third form (F:L360-362) for EXC-001, which `record` expired as P1's whole pin, with the next id `next`. */
const otherSite = (record: string, next: string): string =>
	`EXC-001 was expired by ${record} as src/p.ts \`letw=0;//@S7\`: an id a record has expired never pins another site: put it back as that record gives it, or remove it; a new pin takes ${next}, and a ruling that approves it`;

/** The CONTROL's verdict on a fixture's checkout on `day`, the clock's UTC day it is given (Design F §5.3, §6). */
function checkOn(R: JpwbRepo, day: string): string[] {
	return controlProblems(gitPort(R.root), { today: day });
}

/** --next-id through the command on a fixture's checkout, its report outside the repository: never a scan (its spawn throws), and nothing written. */
function nextIdOn(R: JpwbRepo): ReturnType<typeof commandOn> {
	const before = R.git('status', '--porcelain', '--untracked-files=all');
	const spawn: Spawn = (args) => {
		throw new Error(`--next-id started bun ${args.join(' ')}: it never scans`);
	};
	const o = commandOn(R, ['--next-id'], seamsAt(R, SWEPT_AT, {}, { spawn }));
	expect(R.git('status', '--porcelain', '--untracked-files=all'), '--next-id writes nothing').toBe(before);
	return o;
}

/** What --next-id says when it prints `id`: exit 0, the id alone on its line, nothing refused, and its report. */
const prints = (id: string): unknown[] => [EXIT.WRITTEN, `${id}\n`, '', { outcome: 'written', mode: 'next-id', reasons: [] }];

/** What --next-id said on a fixture's checkout (`nextIdOn`): its exit, what it printed, what it refused with, and its report. */
function nextIdSaid(R: JpwbRepo): unknown[] {
	const o = nextIdOn(R);
	return [o.code, o.said, o.refused, o.report];
}

/**
 * The model's marked entries (f8scen.py's MARKEDREUSE and MARKEDEXPIRED), in S5's form (`exceptionEntry`'s): a marked
 * entry of typescript:S9 with its one site in `path`, approved by `ruling` until `expiry`.
 */
function markedEntry(id: string, path: string, expiry: string, ruling: string): Entry {
	const e = exceptionEntry(id, { locations: [{ path, markers: 1 }] }, { temporary: true, expiry });
	return { ...e, rule: { ...e.rule, key: 'typescript:S9' }, approval: { ...e.approval, ruling } };
}

/**
 * A marked site citing `id`, in S5's marker form (`MARKER_FORM`), which S5's scan of the census files reads (the build
 * plan's §6, item 6; `sonar-records.test.ts`'s `markedSites`): the marker on its own line, before the line it excepts,
 * of which the engine reports nothing. The model's site is the substring `-- EXC-nnn` on the excepted line itself
 * (f8scen.py's `const n = 1; // @S9 -- EXC-002 kept on purpose`), which S5's scan reads as no marker.
 */
const markedSite = (id: string): string => `// eslint-disable-next-line sonarjs/fixture-rule -- ${id} kept on purpose\nconst n = 1;\n`;

/** When a fixture's sweep of `day` starts, at `time` (UTC): the model's sweeps go by their day and their clock (f8scen.py). */
const sweptAt = (day: string, time = '09:00:00'): string => `${day}T${time}.000Z`;

/**
 * The model's `fit(r)` with the check it returns (f8scen.py's TWOLINES): --fit through the command, with no scan,
 * written; then one commit of the index as --fit staged it (no `git add`); and the CONTROL's verdict after, red or not.
 */
function fitThenCheck(R: JpwbRepo, what: string): string[] {
	const o = fitOn(R);
	expect([o.code, o.report?.outcome], `${what}: --fit writes: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
	R.commitIndex(`--fit's output: ${what}`);
	return control(R);
}

/** The fixture register, written into the work tree with `extra` beside its keys (S5's form refuses a key it has no word for). */
function registerWith(R: JpwbRepo, extra: Readonly<Record<string, unknown>>): void {
	const register = JSON.parse(R.read(REGISTER_FILE) ?? '{}') as Readonly<Record<string, unknown>>;
	R.write(REGISTER_FILE, `${JSON.stringify({ ...register, ...extra }, null, '\t')}\n`);
}

/** What a --write printed as NEW (§5.2): each identity's line, with every place of it. */
function newLines(said: string): string[] {
	return said.split('\n').filter((line) => line.startsWith('new: '));
}

/**
 * R-RUN's red through the CONTROL (REGISTER:), in Design F's words (F:L375-377), for `rule` `code`: the running pins
 * `pins` naming `named`, of the `found` BASE-001 found, `expired` of them expired by the records, so at most `room`.
 */
function rRunRed(rule: string, code: string, pins: readonly string[], named: number, found: number, expired: number, room: number): string {
	return `REGISTER: ${rule} \`${code}\`: the running pins ${pins.join(', ')} pin ${named} finding(s); BASE-001 found ${found}, and the records have expired ${expired} of them, so at most ${room} can be pinned: each finding BASE-001 found is pinned once at most (lower or remove a running pin)`;
}

/** The model's A and C (f8scen.py's SW1): `let a = 1;` and `let c = 3;`, each with a finding of typescript:S7 on its line; and A's identity as a held count keys it. */
const LINE_A = 'let a = 1; // @S7\n';
const LINE_C = 'let c = 3; // @S7\n';
const HELD_A = 'S7 leta=1;//@S7';

/** The model's TYPO (f8scen.py): EXC-001 pinning p.ts's `let w = 0;` until 2026-12-01, its code one semicolon short. */
const TYPO_W = 'let w = 0 // @S7';
/** TYPO's reds through the CONTROL: S5's join, while its expiry has not passed, and R-RUN, BASE-001 never having found that code. */
const TYPO_JOIN = `REGISTER: EXC-001: its pinned file src/p.ts holds no line \`${TYPO_W}\`: fix its path or code`;
const TYPO_SUM = rRunRed('S7', 'letw=0//@S7', ['EXC-001'], 1, 0, 0, 0);

/**
 * The model's TYPO (f8scen.py), for TYPO sum here and TYPO join (Step 11's part d): p.ts's w through its data commit
 * (`started`), then EXC-001 pinning it with its code one semicolon short (`TYPO_W`), committed.
 */
function typoed(name: string): JpwbRepo {
	const { R } = started(name, { 'src/p.ts': LINE_W });
	setExceptions(R, [pinEntry('EXC-001', 'src/p.ts', TYPO_W, 1, '2026-12-01')]);
	R.commit('a pinned entry, its code one semicolon short', [REGISTER_FILE]);
	return R;
}

/** S5's join's red for P1 through the CONTROL, while its expiry has not passed and p.ts holds no line of its code, in the code's words with Design F's way out (F:L339-341, L751). */
const P1_JOIN = 'REGISTER: EXC-001: its pinned file src/p.ts holds no line `let w = 0; // @S7`: fix its path or code';

/** p.ts's first line in the model's MOVED (f8scen.py), which stays when the pinned line below it moves. */
const KEEP = 'export const keep = 1;\n';

/**
 * The model's MOVED (f8scen.py), for MOVED join and MOVED expiry: p.ts holds `export const keep = 1;` and w, P1
 * pinning w, through its data commit (`twoPins`); then w moved to p2.ts, committed, the entry still naming p.ts.
 */
function moved(name: string): JpwbRepo {
	const { R } = twoPins(name, { 'src/p.ts': `${KEEP}${LINE_W}` }, [P1]);
	R.write('src/p.ts', KEEP);
	R.write('src/p2.ts', LINE_W);
	R.commit('the pinned line moved to another file', ['src/p.ts', 'src/p2.ts']);
	return R;
}

/**
 * The model's PATHTWICE (f8scen.py; the sixth review's E6-3) to its landing: `files`, and P1 with `others` beside it,
 * through their data commit (`twoPins`); on pkg, p.ts renamed to p2.ts and P1 following it (S5's join), then pkg's
 * --write (of 2026-12-17 by default, `days.pkg`), which lists P1 at p2.ts; on main, main's --write (of 2026-12-18 by
 * default, `days.main`), which lists it at p.ts; pkg merged
 * into main, the baseline and the page, which both lines wrote and which alone conflict, taken as ours; then --fit and
 * one commit of what it staged. The checkout, the CONTROL's verdict after it, and every proper version's record.
 */
function pathTwice(
	name: string,
	files: Readonly<Record<string, string>>,
	others: readonly Entry[],
	days: { readonly pkg: string; readonly main: string } = { pkg: sweptAt('2026-12-17'), main: WRITE_AT }
): { readonly R: JpwbRepo; readonly reds: string[]; readonly records: SweepRecord[] } {
	const { R } = twoPins(name, files, [P1, ...others]);
	R.git('checkout', '-q', '-b', 'pkg');
	R.git('mv', 'src/p.ts', 'src/p2.ts');
	setExceptions(R, [repinned(P1, { path: 'src/p2.ts' }), ...others]);
	R.commit("pkg renames the pinned file; its entry follows (S5's join)", ['src/p2.ts', REGISTER_FILE]);
	writeCommitted(R, days.pkg);
	R.git('checkout', '-q', 'main');
	writeCommitted(R, days.main);
	expect(R.tryGit('merge', '--no-edit', '-q', 'pkg').status, 'pkg merged into main: a conflict').toBe(1);
	expect(
		R.git('diff', '--name-only', '--relative', '--diff-filter=U')
			.split('\n')
			.filter((p) => p !== ''),
		'the baseline and the page alone conflict'
	).toEqual([OPERATIONS_PAGE, BASELINE_FILE]);
	R.git('checkout', '--ours', '--', BASELINE_FILE, OPERATIONS_PAGE);
	R.commit('pkg merged, the baseline and the page ours');
	const reds = fitThenCheck(R, 'the landing');
	return {
		R,
		reds,
		records: readHistory(gitPort(R.root))
			.proper()
			.map((v) => v.rec)
	};
}

describe("clause 7, S5's part: S5's form and its pinned join on the day the CONTROL is given, before any proper version and once one exists (S4; Design F §5.3, §6.7; R19)", () => {
	it("§6.7 S5 FORM — clause 7 runs S5's form whatever the records hold: a register whose form S5 refuses is red, each fault REGISTER: in S5's own words, before any proper version and once one exists, and nothing more of the register is judged until its form holds (its join, R-EXP and R-RUN)", () => {
		const R = jpwbRepo('s5form');
		R.write('src/p.ts', LINE_W);
		setExceptions(R, [{ ...P1, term: { temporary: false, expiry: '2026-12-01' } }]);
		R.commit('a permanent pinned entry that carries an expiry', ['src/p.ts', REGISTER_FILE]);
		const permanent = 'REGISTER: EXC-001: a permanent entry (temporary: false) takes no expiry';
		expect(control(R), 'before any proper version').toEqual([permanent]);
		setExceptions(R, []);
		registerWith(R, { stray: 'a key S5 has no word for' });
		expect(control(R), 'a key S5 has no word for, in the work tree').toEqual([`REGISTER: ${REGISTER_FILE}: unknown top-level key "stray"`]);
		const { R: D, w } = dataCommitted('s5formdata');
		// A pinned code no line of src/a.ts holds, of a finding BASE-001 never found: S5's join and R-RUN would each be red.
		const q = exceptionEntry('EXC-001', { pinned: { path: 'src/a.ts', code: 'const q = 9;', findings: 1 } }, { temporary: false, expiry: '2027-06-01' });
		setBaselines(D, [base001(w.folder)], [q]);
		D.commit('a permanent pinned entry that carries an expiry, beside BASE-001', [REGISTER_FILE]);
		expect(control(D), 'once a proper version exists: its form alone, the rest of the register not judged').toEqual([permanent]);
	});

	it("§6.7 S5 JOIN — clause 7 runs S5's pinned join on the day the CONTROL is given, whatever the records hold: a pinned entry whose file holds no line of its code is red through its expiry's own day and not joined the day after, before any proper version and once one exists; one outside the Sonar scope and the declared pinned folders is red alike; one whose file holds its line is green (F:L334-344, L722)", () => {
		const R = jpwbRepo('s5join');
		R.write('src/p.ts', LINE_W);
		R.write('docs/q.ts', LINE_W);
		setExceptions(R, [P1]);
		R.commit('code, and EXC-001 pinning its line', ['src/p.ts', 'docs/q.ts', REGISTER_FILE]);
		expect([checkOn(R, '2026-12-01'), checkOn(R, '2026-12-02')], 'its line in its file: green on its expiry day and after').toEqual([[], []]);
		R.write('src/p.ts', LINE_W_FIXED);
		R.commit("EXC-001's line fixed", ['src/p.ts']);
		expect(checkOn(R, '2026-12-01'), 'its line gone, on its expiry day').toEqual(['REGISTER: EXC-001: its pinned file src/p.ts holds no line `let w = 0; // @S7`: fix its path or code']);
		expect(checkOn(R, '2026-12-02'), 'its line gone, the day after: not joined').toEqual([]);
		setExceptions(R, [pinEntry('EXC-001', 'docs/q.ts', LINE_W, 1, '2026-12-01')]);
		expect(checkOn(R, '2026-12-01'), 'a pinned file outside the scope, on its expiry day').toEqual([
			'REGISTER: EXC-001: its pinned file docs/q.ts is not in the Sonar scope',
			'REGISTER: EXC-001: docs/q.ts is under no folder the register declares pinned'
		]);
		expect(checkOn(R, '2026-12-02'), 'the day after: not joined').toEqual([]);
		const { R: D, w } = dataCommitted('s5joindata');
		setBaselines(D, [base001(w.folder)], [exceptionEntry('EXC-001', { pinned: { path: 'src/a.ts', code: 'const x = 1;', findings: 1 } }, { temporary: true, expiry: '2026-12-01' })]);
		D.commit("EXC-001 pins x's line, beside BASE-001", [REGISTER_FILE]);
		expect(checkOn(D, '2026-12-01'), 'once a proper version exists: its line in its file').toEqual([]);
		D.write('src/a.ts', 'const x = 2;\nconst y = 2;\n');
		D.commit("x's line edited", ['src/a.ts']);
		expect(checkOn(D, '2026-12-01'), 'its line gone, on its expiry day').toEqual(['REGISTER: EXC-001: its pinned file src/a.ts holds no line `const x = 1;`: fix its path or code']);
		expect(checkOn(D, '2026-12-02'), 'the day after: not joined').toEqual([]);
	});

	it("(n) CONTROL — the day moved past an expiry on a fixture the check passes: the CONTROL's verdict is the same on the expiry's own day and on the day after, a passing day only taking an entry out of S5's join, never turning anything red (F:L336-344; the lead's first condition on (n))", () => {
		const { R } = twoPins('nday', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		const last = checkOn(R, '2026-12-01');
		expect(last, "on P1's expiry, a fixture the check passes").toEqual([]);
		expect(checkOn(R, '2026-12-02'), 'the day after: the same verdict').toEqual(last);
	});

	it("F-R4-3 BOTH CHECKS ONE FIXTURE — one checkout both checks pass, the records' own fixture with the decision register and the exceptions page beside it, holding a pinned entry and a marked entry that each expire on 2026-12-01: the day moved to 2026-12-02 changes neither the CONTROL's verdict nor --check's problems or exit code, and --check notes both expiries as passed (Design F §5.3, F:L396-399; the lead's first condition on (n))", () => {
		const marked = exceptionEntry('EXC-002', { locations: [{ path: 'src/m.ts', markers: 1 }] }, { temporary: true, expiry: '2026-12-01' });
		const markedFile = '// eslint-disable-next-line sonarjs/fixture-rule -- EXC-002 a fixture exception\nlet m = 0;\n';
		const { R } = twoPins('nboth', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W, 'src/m.ts': markedFile }, [P1, marked]);
		const rulings = [
			'# A decision register (a fixture)',
			'',
			'## Rulings',
			'',
			'### REG-D-990 — SPONSOR RULING: the engine baseline',
			'',
			'BASE-001, the engine baseline, is approved.',
			'',
			'- Approves: BASE-001 SonarJS engine baseline `verif/floors/sonar-engine.baseline.json`; Not temporary.',
			'',
			'**Status:** RULED.',
			'',
			'### REG-D-900 — SPONSOR RULING: two exceptions',
			'',
			'EXC-001 and EXC-002 are approved until 2026-12-01.',
			'',
			'- Approves: EXC-001 typescript:S7 (`sonarjs/fixture-rule`) pinned at `src/p.ts`, line `let w = 0; // @S7` (1); Temporary: expiry 2026-12-01.',
			'- Approves: EXC-002 typescript:S1 (`sonarjs/fixture-rule`) at `src/m.ts` (1); Temporary: expiry 2026-12-01.',
			'',
			'**Status:** RULED.',
			''
		].join('\n');
		R.write(RULINGS_FILE, rulings);
		R.write(PAGE_FILE, renderPage(JSON.parse(R.read(REGISTER_FILE) ?? '{}') as Register));
		R.commit('the decision register and the exceptions page', [RULINGS_FILE, PAGE_FILE]);
		const both = (day: string): { readonly control: string[]; readonly exit: number; readonly err: string[]; readonly notes: string[] } => {
			const out: string[] = [];
			const err: string[] = [];
			const exit = exceptionsMain(['--check', `--root=${R.root}`], (s) => out.push(s), (s) => err.push(s), () => new Date(`${day}T12:00:00Z`));
			return { control: checkOn(R, day), exit, err, notes: out.filter((s) => s.startsWith('note:')) };
		};
		const last = both('2026-12-01');
		const after = both('2026-12-02');
		expect(last, "on the expiries' own day: a fixture both checks pass, nothing passed").toEqual({ control: [], exit: 0, err: [], notes: [] });
		expect(after.notes, '--check reads the day it is given: the day after, both expiries have passed').toEqual(['note: EXC-001: its expiry, 2026-12-01, has passed\n', 'note: EXC-002: its expiry, 2026-12-01, has passed\n']);
		expect({ control: after.control, exit: after.exit, err: after.err }, 'the day after: the same verdicts').toEqual({ control: last.control, exit: last.exit, err: last.err });
	});

	it("F-R3-1 CONTROL REVIEW DATE — the CONTROL on a fixture it passes, holding a pinned entry whose term has a review date and no expiry: its verdict is the same on the review date and on the day after, a review date turning nothing red (Design F §5.3, F:L397-399; the CONTROL alike)", () => {
		const reviewed: Entry = { ...pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2026-12-01'), term: { temporary: true, review: '2026-12-01' } };
		const { R } = twoPins('nreview', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [reviewed]);
		const last = checkOn(R, '2026-12-01');
		expect(last, 'on its review date, a fixture the check passes').toEqual([]);
		expect(checkOn(R, '2026-12-02'), 'the day after: the same verdict').toEqual(last);
	});
});

describe('clause 7, the register rules: R-EXP and R-RUN, pure and through the CONTROL once a proper version exists (S4; Design F §5.3, §6.7)', () => {
	it("§5.3 R-EXP FORMS — R-EXP, pure: a pinned entry whose id a proper version lists in `expired` is one of those items, naming no more than its largest `named`, or red in one of its four forms, each naming the earliest record that lists the item it describes (R7), the fourth form the earliest that lists it at its largest `named`, the M its words give (F:L363); a marked entry under such an id is red; an entry no record has expired is not R-EXP's; --next-id's answer is asked only by the ways out that print it (F:L345-363)", () => {
		const files = { 'src/p.ts': `${LINE_W}${LINE_W}${LINE_K}`, 'src/q.ts': LINE_W };
		const two = pinEntry('EXC-001', 'src/p.ts', LINE_W, 2, '2026-12-01');
		const first = sweptRecord('first', SWEPT_AT, files);
		const passed = sweptRecord('write', WRITE_AT, files, [two]);
		const again = sweptRecord('write', WRITE_AFTER, files, [two]);
		const records = [again, first, passed];
		let asked = 0;
		const rexp = (entries: readonly Entry[], tree = ['src/p.ts', 'src/q.ts']): string[] =>
			rExpProblems(records, registerOf(entries), (path) => tree.includes(path), () => {
				asked += 1;
				return 'EXC-042';
			});
		expect([rexp([two]), rexp([repinned(two, { findings: 1 })])], 'as the record gives it, and its count lowered').toEqual([[], []]);
		expect(rexp([repinned(two, { findings: 3 })]), 'its count raised: the fourth form').toEqual([
			`EXC-001 names 3; ${passed.folder} expired it naming 2: an expired entry's count never rises (lower it back, or remove it)`
		]);
		expect(rexp([repinned(two, { path: 'src/p2.ts' })], ['src/p2.ts', 'src/q.ts']), "its file moved after the record, no file at the record's path: the first form").toEqual([
			`EXC-001 was expired by ${passed.folder} as src/p.ts; the entry now names src/p2.ts (its file moved after that record): put the record's path back, or remove the entry (limit 11)`
		]);
		const renewal = `EXC-001 was expired by ${passed.folder} (expiry 2026-12-01, REG-D-900): an expired pin is not renewed or re-filed, and its finding is not pinned again (limit 11): put it back as that record gives it, or remove it`;
		expect(rexp([{ ...two, term: { temporary: true, expiry: '2027-06-01' } }]), 'renewed: the second form').toEqual([renewal]);
		expect(rexp([{ ...two, approval: { ruling: 'REG-D-901', kind: 'sponsor' } }]), 'its ruling changed: the second form').toEqual([renewal]);
		expect(asked, 'no way out so far prints a new id').toBe(0);
		const repointed = `EXC-001 was expired by ${passed.folder} as src/p.ts \`letw=0;//@S7\`: an id a record has expired never pins another site: put it back as that record gives it, or remove it; a new pin takes EXC-042, and a ruling that approves it`;
		expect(rexp([repinned(two, { path: 'src/q.ts' })]), "pointed at q.ts's line, while a file stands at the record's path: the third form").toEqual([repointed]);
		expect(rexp([pinEntry('EXC-001', 'src/p.ts', LINE_K, 1, '2026-12-01')]), "pointed at another line of its file: the third form").toEqual([repointed]);
		expect(rexp([exceptionEntry('EXC-001', { locations: [{ path: 'src/q.ts', markers: 1 }] }, { temporary: true, expiry: '2027-06-01' })]), 'a marked entry under the expired id').toEqual([
			"EXC-001: an id a pin's record has expired takes no new exception: renumber the entry and its markers (--next-id), under a ruling that approves the new id (EXC-042)"
		]);
		expect(asked, 'the third form and the marked entry each print --next-id\'s answer').toBe(3);
		expect(rexp([two, pinEntry('EXC-002', 'src/q.ts', LINE_W, 9, '2026-12-01')]), 'an entry no record has expired is not R-EXP\'s').toEqual([]);
		// One item listed by two records at two counts (two lines' --write each expired EXC-001, one line's register naming 1,
		// the other's 2): R-EXP reads the item at its LARGEST named, so the entry may name 2, and never 3 (F:L346-347). Its
		// fourth form names the record that named 2, though the one that named 1 is earlier: "<record> expired it naming M"
		// is true only of a record that named M (F:L363), and the plan's R7, the earliest record that lists the id, would
		// name the other.
		const one = repinned(two, { findings: 1 });
		const low = sweptRecord('write', WRITE_AT, files, [one]);
		const high = sweptRecord('write', WRITE_AT, files, [two]);
		const largest = (entries: readonly Entry[]): string[] => rExpProblems([first, high, low], registerOf(entries), (path) => path === 'src/p.ts' || path === 'src/q.ts', () => 'EXC-042');
		expect([low, high].map((r) => r.rec.expired.map((x) => [x.entry, x.named])), 'the one item, at named 1 and at named 2').toEqual([[['EXC-001', 1]], [['EXC-001', 2]]]);
		expect([largest([one]), largest([two])], 'the entry naming 1 or 2: no more than the largest').toEqual([[], []]);
		expect(largest([repinned(two, { findings: 3 })]), 'naming 3: the fourth form, against the largest, naming the record that gives it').toEqual([
			`EXC-001 names 3; ${high.folder} expired it naming 2: an expired entry's count never rises (lower it back, or remove it)`
		]);
		// Two records listing two items under one id (two lines each pinned a site under EXC-001, each line's --write
		// expiring its own pin), the earlier one's item not the entry's: the second form names the record whose item is at
		// the entry's path and code, the first the record whose item differs from the entry only in its path, as their words
		// give that record's item (F:L353-359), never the earliest record that lists the id (the plan's R7).
		const atQ = sweptRecord('write', WRITE_AT, files, [pinEntry('EXC-001', 'src/q.ts', LINE_W, 1, '2026-12-10')]);
		const atP = sweptRecord('write', WRITE_AFTER, files, [two]);
		const twoItems = (entries: readonly Entry[], tree: readonly string[]): string[] => rExpProblems([first, atQ, atP], registerOf(entries), (path) => tree.includes(path), () => 'EXC-042');
		expect(twoItems([{ ...two, term: { temporary: true, expiry: '2027-06-01' } }], ['src/p.ts', 'src/q.ts']), "p.ts's pin renewed: the second form, naming the record of p.ts's item").toEqual([
			`EXC-001 was expired by ${atP.folder} (expiry 2026-12-01, REG-D-900): an expired pin is not renewed or re-filed, and its finding is not pinned again (limit 11): put it back as that record gives it, or remove it`
		]);
		expect(twoItems([repinned(two, { path: 'src/p2.ts' })], ['src/p2.ts', 'src/q.ts']), "p.ts's pin moved to p2.ts, no file at p.ts: the first form, naming the record of p.ts's item").toEqual([
			`EXC-001 was expired by ${atP.folder} as src/p.ts; the entry now names src/p2.ts (its file moved after that record): put the record's path back, or remove the entry (limit 11)`
		]);
	});

	it("F-R4-4 R-EXP RULE — R-EXP compares an entry's rule with its record's item: an expired pin whose rule alone is changed (typescript:S7 to typescript:S1), its path, code, ruling and expiry the item's, is red, one red naming the record, never one of the items, in the other-site form, its way out printing the next id: the renewal form is for an entry whose path, rule and code are the item's, so a change of rule alone takes the other-site form (Design F 8.3 §5.3, F:L474-479; Appendix K's 4, F:L1701-1702; restated in order (4)'s G6, finding B-1, since 8.3 settled the form version 8.2 left a design question)", () => {
		const files = { 'src/p.ts': `${LINE_W}${LINE_W}${LINE_K}`, 'src/q.ts': LINE_W };
		const two = pinEntry('EXC-001', 'src/p.ts', LINE_W, 2, '2026-12-01');
		const first = sweptRecord('first', SWEPT_AT, files);
		const passed = sweptRecord('write', WRITE_AT, files, [two]);
		const red = rExpProblems([first, passed], registerOf([{ ...two, rule: { ...two.rule, key: 'typescript:S1' } }]), (path) => path === 'src/p.ts' || path === 'src/q.ts', () => 'EXC-042');
		expect(red, 'its rule alone changed: one red, naming the record, in the other-site form').toEqual([
			`EXC-001 was expired by ${passed.folder} as src/p.ts \`letw=0;//@S7\`: an id a record has expired never pins another site: put it back as that record gives it, or remove it; a new pin takes EXC-042, and a ruling that approves it`
		]);
	});

	it("§6.7 R-EXP — clause 7 runs R-EXP once a proper version exists, REGISTER:, after BASE-001 and S5's join: an expired pin renewed, raised, or reused by a marked entry is red, naming the record that expired it, the marked entry's way out printing --next-id's answer from the register's history and the records; put back as the record gives it, or removed, it is green; and two ways out in one run ask git the register's history once (ENV-2)", () => {
		const { R } = twoPins('rexp', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		const { folder } = writeCommitted(R, WRITE_AT);
		setExceptions(R, [{ ...P1, approval: { ruling: 'REG-D-901', kind: 'sponsor' }, term: { temporary: true, expiry: '2027-06-01' } }]);
		expect(control(R), 'P1 renewed under a new ruling').toEqual([
			`REGISTER: EXC-001 was expired by ${folder} (expiry 2026-12-01, REG-D-900): an expired pin is not renewed or re-filed, and its finding is not pinned again (limit 11): put it back as that record gives it, or remove it`
		]);
		setExceptions(R, [repinned(P1, { findings: 2 })]);
		expect(control(R), 'P1 raised').toEqual([`REGISTER: EXC-001 names 2; ${folder} expired it naming 1: an expired entry's count never rises (lower it back, or remove it)`]);
		setExceptions(R, [exceptionEntry('EXC-001', { locations: [{ path: 'src/q.ts', markers: 1 }] }, { temporary: true, expiry: '2027-06-01' })]);
		expect(control(R), 'a marked entry under the expired id').toEqual([
			"REGISTER: EXC-001: an id a pin's record has expired takes no new exception: renumber the entry and its markers (--next-id), under a ruling that approves the new id (EXC-002)"
		]);
		setExceptions(R, [P1]);
		expect(control(R), 'put back as the record gives it').toEqual([]);
		setExceptions(R, []);
		expect(control(R), 'removed: the records keep its expiry').toEqual([]);
		R.git('mv', 'src/p.ts', 'src/p2.ts');
		setExceptions(R, [pinEntry('EXC-001', 'src/p2.ts', LINE_W, 1, '2026-12-01')]);
		R.commit('p.ts renamed after its term (git mv staged it), and the expired entry pointed at the new path', ['src/p2.ts', REGISTER_FILE]);
		expect(control(R), "its file renamed after the record, no file at the record's path in the work tree").toEqual([
			`REGISTER: EXC-001 was expired by ${folder} as src/p.ts; the entry now names src/p2.ts (its file moved after that record): put the record's path back, or remove the entry (limit 11)`
		]);
		// Two ways out that print a new id in one run of the CONTROL, through a port with no answeringOnce: git is asked the
		// register's history, and each version of it, once (ENV-2), and each way out prints an id of its own, --next-id's
		// answer, then the id after it, in the order the reds name the entries (Design F 8.3 §5.3, Appendix K's 5).
		const { R: T } = twoPins('rexptwice', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1, pinEntry('EXC-002', 'src/q.ts', LINE_W, 1, '2026-12-01')]);
		writeCommitted(T, WRITE_AT);
		const marked = (id: string, path: string): Entry => exceptionEntry(id, { locations: [{ path, markers: 1 }] }, { temporary: true, expiry: '2027-06-01' });
		setExceptions(T, [marked('EXC-001', 'src/q.ts'), marked('EXC-002', 'src/p.ts')]);
		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		const renumber = (id: string, next: string): string =>
			`REGISTER: ${id}: an id a pin's record has expired takes no new exception: renumber the entry and its markers (--next-id), under a ruling that approves the new id (${next})`;
		expect(control(T, recording(gitPort(T.root), asked)), 'a marked entry under each of two expired ids').toEqual([renumber('EXC-001', 'EXC-003'), renumber('EXC-002', 'EXC-004')]);
		const history = JSON.stringify(['rev-list', '--full-history', '--parents', 'HEAD', '--', REGISTER_FILE]);
		expect(asked.filter((q) => JSON.stringify(q.args) === history).length, "the register's history asked once").toBe(1);
		const questions = asked.map((q) => JSON.stringify(q));
		expect(
			questions.filter((q, i) => questions.indexOf(q) !== i),
			'no question twice'
		).toEqual([]);
	});

	it("F-R4-5 FOLLOW BOTH — two R-EXP ways out in one run of the CONTROL, each a marked entry under an expired id, each told to renumber under the new id it prints: followed both as printed, one line has handed out no id twice (Design F §5.3, F:L386-390: 'So one line never hands out an id twice'; §7, F:L872-873)", () => {
		const { R: T } = twoPins('rexpfollowboth', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1, pinEntry('EXC-002', 'src/q.ts', LINE_W, 1, '2026-12-01')]);
		writeCommitted(T, WRITE_AT);
		const marked = (id: string, path: string): Entry => exceptionEntry(id, { locations: [{ path, markers: 1 }] }, { temporary: true, expiry: '2027-06-01' });
		setExceptions(T, [marked('EXC-001', 'src/q.ts'), marked('EXC-002', 'src/p.ts')]);
		const told = control(T).map((r) => /under a ruling that approves the new id \((EXC-\d+)\)$/u.exec(r)?.[1] ?? r);
		expect(told.length, 'a marked entry under each of two expired ids: two ways out').toBe(2);
		setExceptions(T, [marked(told[0] ?? '', 'src/q.ts'), marked(told[1] ?? '', 'src/p.ts')]);
		expect([new Set(told).size, control(T)], 'each renumbered as its way out printed: two ids, and nothing red').toEqual([2, []]);
	});

	it("F-R4-6 CASE RENAME — an expired pin's file renamed in case alone after its term (git mv src/p.ts src/P.ts), the entry pointed at the new path and committed: no file stands at the record's path, so R-EXP's first form (its file moved), never the third, on a case-blind file system as on any other (Design F §5.3, F:L414-417)", () => {
		const { R } = twoPins('rexpcase', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		const { folder } = writeCommitted(R, WRITE_AT);
		R.git('mv', 'src/p.ts', 'src/P.ts');
		setExceptions(R, [pinEntry('EXC-001', 'src/P.ts', LINE_W, 1, '2026-12-01')]);
		R.commit('p.ts renamed in case alone after its term, and the expired entry pointed at the new path', ['src/P.ts', REGISTER_FILE]);
		expect(
			R.git('ls-files', '--', 'src/')
				.split('\n')
				.filter((p) => p !== ''),
			"git's index after the rename"
		).toEqual(['src/P.ts', 'src/q.ts']);
		expect(control(R), 'its file renamed in case alone after the record').toEqual([
			`REGISTER: EXC-001 was expired by ${folder} as src/p.ts; the entry now names src/P.ts (its file moved after that record): put the record's path back, or remove the entry (limit 11)`
		]);
	});

	it("§6.7 R-EXP EVIDENCE — clause 7's R-EXP reads every proper version, whether HEAD's tree holds its folder or not and whether or not a commit holds it whole, and no version that is not proper: the expired EXC-001 renewed while the record that expired it is out of the tree (its sweep's commit reverted) is red beside RECORDS STAY and the baseline; a running pin whose id only a version that is not proper lists, its folder removed, is green; and the expired EXC-001 renewed while the record that expired it is a sweep.json committed alone, which no commit holds whole, then removed as 6.2b says, is red alone (F:L135-137, L164-166, L345-346, L589-591, L695-697, L761, L772-773)", () => {
		const { R } = twoPins('rexpgone', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		const { folder } = writeCommitted(R, WRITE_AT);
		const adder = R.head();
		R.git('revert', '--no-edit', 'HEAD');
		setExceptions(R, [{ ...P1, term: { temporary: true, expiry: '2027-06-01' } }]);
		R.commit('the expired EXC-001 renewed, the sweep that expired it reverted', [REGISTER_FILE]);
		expect(control(R), 'renewed while the record that expired it is out of the tree').toEqual([
			recordsStay(folder, adder),
			textNotGiven('S7 `letw=0;//@S7`: the file holds 2, the records give 1'),
			`REGISTER: EXC-001 was expired by ${folder} (expiry 2026-12-01, REG-D-900): an expired pin is not renewed or re-filed, and its finding is not pinned again (limit 11): put it back as that record gives it, or remove it`
		]);
		// P1's item as a --write lists it, at its old expiry, in a record whose folder its date does not name (so not proper),
		// beside a running EXC-001 that pins P1's site until 2027-06-01; the folder committed, then removed.
		const { R: I } = twoPins('rexpimproper', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2027-06-01')]);
		const item = { entry: 'EXC-001', ruling: 'REG-D-900', path: 'src/p.ts', key: 'typescript:S7', code: 'letw=0;//@S7', expiry: '2026-12-01', named: 1 };
		const improper = sweepRecord('write', WRITE_AFTER, { commit: I.head(), expired: [item] });
		const misnamed = recordFolderName(WRITE_AT.slice(0, 10), improper.commit);
		I.write(`${RECORDS_DIR}/${misnamed}/sweep.json`, recordJson(improper));
		I.commit('a record whose folder its date does not name, so not proper, listing EXC-001 in expired', [`${RECORDS_DIR}/${misnamed}`]);
		I.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${misnamed}`);
		I.commitIndex("the folder removed: its version stays in HEAD's history, and is no evidence");
		expect(
			[...readHistory(gitPort(I.root)).versions.values()].filter((v) => v.folder === misnamed).map((v) => v.why),
			"its version, in HEAD's history and not proper"
		).toEqual([`its folder is ${misnamed}; its date and commit name it ${recordFolderName(improper.date, improper.commit)}`]);
		expect(control(I), 'a running pin whose id only a version that is not proper lists').toEqual([]);
		// P1's item in a proper record whose sweep.json was committed alone, so no commit holds it whole, then removed as
		// 6.2b says: its evidence stays (F:L695-697), and R-EXP reads it, though WHOLE is asked only by RECORDS STAY, 6.2b
		// and APPROVED (F:L589-591), so 2e asks no folder back for it.
		const { R: N } = twoPins('rexpnotwhole', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		const alone = sweepRecord('write', WRITE_AT, { commit: N.head(), found: foundIn({ 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }), expired: [item] });
		const lone = recordFolderName(alone.date, alone.commit);
		N.write(`${RECORDS_DIR}/${lone}/sweep.json`, recordJson(alone));
		N.commit('a proper record committed alone, which no commit holds whole, listing EXC-001 in expired', [`${RECORDS_DIR}/${lone}`]);
		N.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${lone}`);
		N.commitIndex("the folder removed, as 6.2b says: its version stays in HEAD's history, and is evidence");
		const reading = readHistory(gitPort(N.root));
		expect(
			[...reading.versions.values()].filter((v) => v.folder === lone).map((v) => [v.why, reading.whole(v)]),
			"its version, in HEAD's history, proper, and whole at no commit"
		).toEqual([[undefined, undefined]]);
		expect(fitThenCheck(N, 'the lone record removed'), "--fit's output committed: green, no folder asked back").toEqual([]);
		setExceptions(N, [{ ...P1, term: { temporary: true, expiry: '2027-06-01' } }]);
		expect(control(N), 'renewed while the record that expired it is proper but whole at no commit').toEqual([
			`REGISTER: EXC-001 was expired by ${lone} (expiry 2026-12-01, REG-D-900): an expired pin is not renewed or re-filed, and its finding is not pinned again (limit 11): put it back as that record gives it, or remove it`
		]);
	});

	it("§5.3 R-RUN — R-RUN, pure: for each identity a running pin names (its id listed by no record's `expired`), the running pins name no more than the approved record found of it less the records' expired count of it, each (entry, identity) once at its largest `named` (`expiredCount`, coarser than N*), never below 0; a pin for a finding the approved record never found is red; with no approved record it waits (F:L364-378)", () => {
		const files = { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W, 'src/r.ts': LINE_W };
		const first = sweptRecord('first', SWEPT_AT, files);
		// EXC-001's pin listed under two whole pins, its path changed before its term on one of two lines that each swept past it (E6-3).
		const one = sweptRecord('write', WRITE_AT, files, [P1]);
		const other = sweptRecord('write', WRITE_AT, files, [pinEntry('EXC-001', 'src/q.ts', LINE_W, 1, '2026-12-01')]);
		const records = [first.rec, one.rec, other.rec];
		expect([Object.fromEntries(expiredCount(records)), Object.fromEntries(nStar(records))], "EXC-001 listed twice: its expired count 1, N*'s whole pins 2").toEqual([{ [HELD_W]: 1 }, { [HELD_W]: 2 }]);
		const running = (n: number): Register => registerOf([pinEntry('EXC-002', 'src/r.ts', LINE_W, n, '2027-06-01')]);
		expect(rRunProblems(records, running(2), first.rec), 'found 3, expired 1: 2 can be pinned').toEqual([]);
		expect(rRunProblems(records, running(3), first.rec), 'three pinned').toEqual([
			'S7 `letw=0;//@S7`: the running pins EXC-002 pin 3 finding(s); BASE-001 found 3, and the records have expired 1 of them, so at most 2 can be pinned: each finding BASE-001 found is pinned once at most (lower or remove a running pin)'
		]);
		expect(rRunProblems(records, running(3), undefined), 'no approved record: R-RUN waits for the ruling').toEqual([]);
		expect(rRunProblems(records, registerOf([repinned(P1, { findings: 9 })]), first.rec), 'an expired pin still in the register is not running: R-EXP judges it').toEqual([]);
		expect(rRunProblems(records, registerOf([pinEntry('EXC-003', 'src/p.ts', 'let w = 0 // @S7', 1, '2027-06-01')]), first.rec), 'a typo, a finding BASE-001 never found').toEqual([
			'S7 `letw=0//@S7`: the running pins EXC-003 pin 1 finding(s); BASE-001 found 0, and the records have expired 0 of them, so at most 0 can be pinned: each finding BASE-001 found is pinned once at most (lower or remove a running pin)'
		]);
	});

	it("§6.7 R-RUN — clause 7 runs R-RUN once a proper version exists, REGISTER:, after R-EXP: two running pins naming more of an identity than BASE-001 found are red with their sum, and green once lowered; while APPROVED is red (BASE-001 naming another record), R-RUN waits for the ruling", () => {
		const { R, folder } = twoPins('rrun', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2027-06-01')]);
		const pins = (n: number): Entry[] => [pinEntry('EXC-001', 'src/p.ts', LINE_W, n, '2027-06-01'), pinEntry('EXC-002', 'src/q.ts', LINE_W, 1, '2027-06-01')];
		setExceptions(R, pins(2));
		expect(control(R), 'three pinned of the two BASE-001 found').toEqual([
			'REGISTER: S7 `letw=0;//@S7`: the running pins EXC-001, EXC-002 pin 3 finding(s); BASE-001 found 2, and the records have expired 0 of them, so at most 2 can be pinned: each finding BASE-001 found is pinned once at most (lower or remove a running pin)'
		]);
		const elsewhere = 'sweep-2026-11-19-aaaaaaaa';
		setBaselines(R, [base001(elsewhere)], pins(2));
		expect(control(R), 'APPROVED red: R-RUN waits').toEqual([
			`APPROVED: the approved record is ${folder}, and BASE-001 names ${elsewhere}: ${ITEM_BACK}`,
			`REGISTER: BASE-001: it names the record ${elsewhere}, and its baseline file's approved record is ${folder}: ${ITEM_BACK}`
		]);
		setBaselines(R, [base001(folder)], pins(1));
		expect(control(R), 'lowered: two pinned of two').toEqual([]);
	});

	it("§6.7 R-RUN EVIDENCE — clause 7's R-RUN reads every proper version, whether HEAD's tree holds its folder or not and whether or not a commit holds it whole, and no version that is not proper, in both its readings of them, which entries are running and the expired count: EXC-002 pinning q.ts's w naming 2 beside EXC-001's item in a record out of the tree (its sweep's commit reverted) is red beside RECORDS STAY and the baseline, EXC-001 removed or kept, and lowered to 1 it leaves those two alone; EXC-002 naming 1 beside a record that is not proper, which lists EXC-001's item at named 2, its folder removed, is green, and naming 2 beside the running EXC-001 it is red, the two naming 3; and EXC-002 naming 2 beside EXC-001's item in a sweep.json committed alone, which no commit holds whole, then removed as 6.2b says, is red alone, EXC-001 removed or kept (F:L135-137, L164-166, L364-371, L589-591, L695-697, L761, L772-773)", () => {
		const rrun = (named: number, f: number, m: number, room: number, pins = ['EXC-002']): string => rRunRed('S7', 'letw=0;//@S7', pins, named, f, m, room);
		const q = (n: number): Entry => pinEntry('EXC-002', 'src/q.ts', LINE_W, n, '2027-06-01');
		// P1's item as a --write past its term lists it (EXPIRED's own `expiredOf`): its whole pin, named 1.
		const [item] = expiredOf(registerOf([P1]), WRITE_AT.slice(0, 10));
		if (item === undefined) throw new Error("P1's term has passed on WRITE_AT's day: EXPIRED lists its item");
		// P1's item in a proper, whole record that HEAD's tree no longer holds: its sweep's commit reverted (F:L772-773).
		const { R } = twoPins('rrungone', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		const { folder } = writeCommitted(R, WRITE_AT);
		const adder = R.head();
		R.git('revert', '--no-edit', 'HEAD');
		setExceptions(R, [q(2)]);
		R.commit("EXC-001 removed, and EXC-002 pinning q.ts's w naming 2, the sweep that expired EXC-001 reverted", [REGISTER_FILE]);
		const gone = [recordsStay(folder, adder), textNotGiven('S7 `letw=0;//@S7`: the file holds 2, the records give 1')];
		expect(control(R), 'EXC-002 naming 2, the record that expired EXC-001 out of the tree').toEqual([...gone, rrun(2, 2, 1, 1)]);
		// EXC-001 kept: an entry whose id a proper version lists in `expired` is not running, whether HEAD's tree holds that
		// version's folder or not (F:L365).
		setExceptions(R, [P1, q(2)]);
		expect(control(R), 'EXC-001 kept beside EXC-002 naming 2: EXC-001 is not running').toEqual([...gone, rrun(2, 2, 1, 1)]);
		setExceptions(R, [P1, q(1)]);
		expect(control(R), "EXC-002 lowered to 1, as R-RUN's red says: RECORDS STAY and the baseline alone").toEqual(gone);
		// P1's item at named 2 in a record whose folder its date does not name (so not proper), committed, then removed.
		const { R: I } = twoPins('rrunimproper', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		const improper = sweepRecord('write', WRITE_AFTER, { commit: I.head(), expired: [{ ...item, named: 2 }] });
		const misnamed = recordFolderName(WRITE_AT.slice(0, 10), improper.commit);
		I.write(`${RECORDS_DIR}/${misnamed}/sweep.json`, recordJson(improper));
		I.commit('a record whose folder its date does not name, so not proper, listing EXC-001 in expired at named 2', [`${RECORDS_DIR}/${misnamed}`]);
		I.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${misnamed}`);
		I.commitIndex("the folder removed: its version stays in HEAD's history, and is no evidence");
		expect(
			[...readHistory(gitPort(I.root)).versions.values()].filter((v) => v.folder === misnamed).map((v) => v.why),
			"its version, in HEAD's history and not proper"
		).toEqual([`its folder is ${misnamed}; its date and commit name it ${recordFolderName(improper.date, improper.commit)}`]);
		setExceptions(I, [q(1)]);
		expect(control(I), 'EXC-002 running beside a record that is not proper, which lists EXC-001 at named 2').toEqual([]);
		// EXC-001 running too, since only a version that is not proper lists it: the two name 3 of BASE-001's 2, none expired.
		setExceptions(I, [P1, q(2)]);
		expect(control(I), 'EXC-002 naming 2 beside EXC-001, which only a version that is not proper lists').toEqual([rrun(3, 2, 0, 2, ['EXC-001', 'EXC-002'])]);
		// P1's item in a proper record whose sweep.json was committed alone, so no commit holds it whole, then removed as
		// 6.2b says: its evidence stays (F:L695-697), and R-RUN reads it, though WHOLE is asked only by RECORDS STAY, 6.2b
		// and APPROVED (F:L589-591).
		const { R: N } = twoPins('rrunnotwhole', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		const alone = sweepRecord('write', WRITE_AT, { commit: N.head(), found: foundIn({ 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }), expired: [item] });
		const lone = recordFolderName(alone.date, alone.commit);
		N.write(`${RECORDS_DIR}/${lone}/sweep.json`, recordJson(alone));
		N.commit('a proper record committed alone, which no commit holds whole, listing EXC-001 in expired', [`${RECORDS_DIR}/${lone}`]);
		N.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${lone}`);
		N.commitIndex("the folder removed, as 6.2b says: its version stays in HEAD's history, and is evidence");
		const reading = readHistory(gitPort(N.root));
		expect(
			[...reading.versions.values()].filter((v) => v.folder === lone).map((v) => [v.why, reading.whole(v)]),
			"its version, in HEAD's history, proper, and whole at no commit"
		).toEqual([[undefined, undefined]]);
		expect(fitThenCheck(N, 'the lone record removed'), "--fit's output committed: green, no folder asked back").toEqual([]);
		setExceptions(N, [q(2)]);
		expect(control(N), 'EXC-002 naming 2, the record that expired EXC-001 proper but whole at no commit').toEqual([rrun(2, 2, 1, 1)]);
		setExceptions(N, [P1, q(2)]);
		expect(control(N), 'EXC-001 kept beside EXC-002 naming 2: EXC-001 is not running, its record whole at no commit').toEqual([rrun(2, 2, 1, 1)]);
	});
});

describe("the model's scenarios of R-EXP and the held count, pure: each over the records its sweeps write and the register as each commit leaves it, R-EXP asked as clause 7 asks it (f8scen.py; S4, Design F §3, §5.3)", () => {
	it("RENAMEAFTER — an expired pin's entry edited to follow its file's rename after the record that expired it is red, R-EXP's first form, naming that record and the path it expired; removed instead, as the red says, it is green; and, by identity, the renamed finding is not held when its twin is fixed: held 0, NEW 1 (the model's RENAMEAFTER)", () => {
		const files = { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W };
		const first = sweptRecord('first', SWEPT_AT, files);
		const passed = sweptRecord('write', WRITE_AT, files, [P1]);
		const renamed = [pinEntry('EXC-001', 'src/p2.ts', LINE_W, 1, '2026-12-01')];
		const versions = [[P1], renamed];
		expect(rExpOf([first, passed], renamed, ['src/p2.ts', 'src/q.ts'], versions), "the entry pointed at the renamed file, whose old path holds none").toEqual([
			`EXC-001 was expired by ${passed.folder} as src/p.ts; the entry now names src/p2.ts (its file moved after that record): put the record's path back, or remove the entry (limit 11)`
		]);
		expect(rExpOf([first, passed], [], ['src/p2.ts', 'src/q.ts'], [...versions, []]), 'the entry removed instead, as the red says').toEqual([]);
		const fixed = sweptRecord('write', WRITE_AFTER, { 'src/p2.ts': LINE_W, 'src/q.ts': LINE_W_FIXED });
		expect([heldOver([first, passed, fixed].map((r) => r.rec)), newOf([first, passed], fixed)], 'the twin fixed: held 0, and the renamed finding NEW').toEqual([{}, { [HELD_W]: 1 }]);
	});

	/** EVD-2 (f8scen.py's REPOINT), each shape: the expired EXC-001 edited, red at the edit naming EXC-002; put back, with the new pin under EXC-002, green; the new pin expired at its term. */
	function evd2(shape: 'repoint' | 'reuse' | 'repointsame'): void {
		const files: Readonly<Record<string, string>> = shape === 'repointsame' ? { 'src/p.ts': LINE_W, 'src/s.ts': LINE_W, 'src/r.ts': LINE_W } : { 'src/p.ts': `${LINE_W}${LINE_K}` };
		const first = sweptRecord('first', SWEPT_AT, files);
		const passed = sweptRecord('write', WRITE_AT, files, [P1]);
		const edited = {
			repoint: pinEntry('EXC-001', 'src/p.ts', LINE_K, 1, '2026-12-01'),
			reuse: pinEntry('EXC-001', 'src/p.ts', LINE_K, 1, '2027-01-01'),
			repointsame: pinEntry('EXC-001', 'src/s.ts', LINE_W, 1, '2026-12-01')
		}[shape];
		const tree = Object.keys(files);
		expect(rExpOf([first, passed], [edited], tree, [[P1], [edited]]), `${shape}: red at the edit, naming EXC-002`).toEqual([otherSite(passed.folder, 'EXC-002')]);
		const pin2 = shape === 'repointsame' ? pinEntry('EXC-002', 'src/s.ts', LINE_W, 1, '2027-01-01') : pinEntry('EXC-002', 'src/p.ts', LINE_K, 1, '2027-01-01');
		expect(rExpOf([first, passed], [P1, pin2], tree, [[P1], [edited], [P1, pin2]]), `${shape}: EXC-001 put back, the new pin under EXC-002`).toEqual([]);
		const after = sweptRecord('write', WRITE_AFTER, files, [P1, pin2]);
		const held = heldOver([first, passed, after].map((r) => r.rec));
		if (shape === 'repointsame') expect(held, "repointsame: EXC-002's term over, r.ts's alone held").toEqual({ [HELD_W]: 1 });
		else expect(held[HELD_K], `${shape}: EXC-002's term over, k's line not held`).toBeUndefined();
	}

	it("EVD-2 repoint — the expired EXC-001's code edited to another line of its file, its term unchanged and past: red at the edit, R-EXP's third form naming EXC-002; put back, with the new pin under EXC-002, green; at the new pin's term its line is not held (the model's EVD-2 repoint)", () => {
		evd2('repoint');
	});

	it("EVD-2 reuse — EXC-001 deleted and a new EXC-001 pinning another line of its file until 2027-01-01: red, R-EXP's third form naming EXC-002; under EXC-002 the new pin expires at its term, its line not held (the model's EVD-2 reuse)", () => {
		evd2('reuse');
	});

	it("EVD-2 repointsame — the expired EXC-001 pointed at another file's line of the same text, its term past: red, R-EXP's third form naming EXC-002 (a file still stands at the record's path, so no move); under EXC-002 the new pin expires at its term: held 1 (the model's EVD-2 repointsame, B5-1's REPOINTSAME)", () => {
		evd2('repointsame');
	});

	it("EVD-2 CONTROLID — the expired EXC-001 pointed at a line with no finding, its term moved: red, R-EXP's third form: an expired entry is never pointed elsewhere or renewed (the model's EVD-2 CONTROLID)", () => {
		const files = { 'src/p.ts': `${LINE_W}let z = 9; // the wrong line\n` };
		const first = sweptRecord('first', SWEPT_AT, files);
		const passed = sweptRecord('write', WRITE_AT, files, [P1]);
		const wrong = pinEntry('EXC-001', 'src/p.ts', 'let z = 9; // the wrong line', 1, '2027-06-01');
		expect(rExpOf([first, passed], [wrong], ['src/p.ts'], [[P1], [wrong]]), 'a reused id naming a finding the baseline does not hold').toEqual([otherSite(passed.folder, 'EXC-002')]);
	});

	/** B5-1 REUSESAME (f8scen.py), its shapes with R-EXP asked: EXC-001 removed after its term and a new exception filed under it again, pinning another site of the line until 2027-03-01 under REG-D-901. */
	function reuseSame(shape: 'reuse' | 'samefile'): void {
		const files: Readonly<Record<string, string>> = shape === 'samefile' ? { 'src/p.ts': `${LINE_W}${LINE_W}`, 'src/r.ts': LINE_W } : { 'src/p.ts': LINE_W, 'src/s.ts': LINE_W, 'src/r.ts': LINE_W };
		const first = sweptRecord('first', SWEPT_AT, files);
		const passed = sweptRecord('write', WRITE_AT, files, [P1]);
		expect(heldOver([first.rec, passed.rec]), `${shape}: P1 expired, held 2`).toEqual({ [HELD_W]: 2 });
		const reused = pinEntry('EXC-001', shape === 'samefile' ? 'src/p.ts' : 'src/s.ts', LINE_W, 1, '2027-03-01', { ruling: 'REG-D-901' });
		const versions = [[P1], [reused]];
		const red = rExpOf([first, passed], [reused], Object.keys(files), versions);
		if (shape === 'samefile') {
			// The record's own site re-filed under its id reads as a renewal: the renewal form, with no new-id tail (E7-6); the twin is pinned under the id --next-id prints.
			expect(red, 'samefile: red at the reused id, the renewal form').toEqual([
				`EXC-001 was expired by ${passed.folder} (expiry 2026-12-01, REG-D-900): an expired pin is not renewed or re-filed, and its finding is not pinned again (limit 11): put it back as that record gives it, or remove it`
			]);
			expect(nextIdFrom(registerOf([reused]), [first.rec, passed.rec], versions.map((v) => registerOf(v))), "samefile: --next-id's answer").toBe('EXC-002');
		} else expect(red, 'reuse: red at the reused id, naming EXC-002').toEqual([otherSite(passed.folder, 'EXC-002')]);
		const filed = { ...reused, id: 'EXC-002' };
		expect(rExpOf([first, passed], [filed], Object.keys(files), [...versions, [filed]]), `${shape}: filed under EXC-002, as the red says`).toEqual([]);
		const january = sweptRecord('write', WRITE_AFTER, files, [filed]);
		const march = sweptRecord('write', WRITE_MARCH, files, [filed]);
		expect(
			[heldOver([first, passed, january].map((r) => r.rec)), heldOver([first, passed, january, march].map((r) => r.rec))],
			`${shape}: under EXC-002, 2 until its term, then 1 (only r.ts was never pinned)`
		).toEqual([{ [HELD_W]: 2 }, { [HELD_W]: 1 }]);
	}

	it('B5-1 REUSESAME reuse — EXC-001 removed after its term and a new exception filed under EXC-001 again, pinning s.ts\'s line of the same text: red at the reused id, R-EXP\'s third form naming EXC-002; under EXC-002 held 2, 2, then 1 (the model\'s B5-1 REUSESAME reuse)', () => {
		reuseSame('reuse');
	});

	it("B5-1 REUSESAME samefile — the new exception under EXC-001 pins the record's own file's other site of the line: red in the renewal form, with no new-id tail, and --next-id prints EXC-002; filed under it, held 2, 2, then 1 (the model's B5-1 REUSESAME samefile, version 8's E7-6)", () => {
		reuseSame('samefile');
	});

	it("B5-1 REUSESAME keyonly — the whole-pin key alone, R-EXP not asked: the reused id EXC-001 pinning s.ts's line until 2027-03-01 under REG-D-901 is a second item by its path, ruling and expiry, so the held count goes 2, 2, then 1 (the model's B5-1 REUSESAME keyonly)", () => {
		const files = { 'src/p.ts': LINE_W, 'src/s.ts': LINE_W, 'src/r.ts': LINE_W };
		const first = sweptRecord('first', SWEPT_AT, files);
		const passed = sweptRecord('write', WRITE_AT, files, [P1]);
		const reused = pinEntry('EXC-001', 'src/s.ts', LINE_W, 1, '2027-03-01', { ruling: 'REG-D-901' });
		const january = sweptRecord('write', WRITE_AFTER, files, [reused]);
		const march = sweptRecord('write', WRITE_MARCH, files, [reused]);
		expect(march.rec.expired.map((x) => [x.entry, x.path, x.ruling, x.expiry]), "the March sweep lists the reused id's own item").toEqual([['EXC-001', 'src/s.ts', 'REG-D-901', '2027-03-01']]);
		expect(
			[first, passed, january, march].map((_, i, all) => heldOver(all.slice(0, i + 1).map((r) => r.rec))),
			'BASE-001 3; then 2, 2, then 1: two items of one id'
		).toEqual([{ [HELD_W]: 3 }, { [HELD_W]: 2 }, { [HELD_W]: 2 }, { [HELD_W]: 1 }]);
	});
});

describe("the notes: what a sweep leaves the running entries, listed in its report and failing nothing (S4; Design F §5.2, §5.3, F:L290-292, L390-394)", () => {
	it("§5.3 NOTES — the notes, pure: an entry naming more of its identity in its file than the sweep found there (a count raised by mistake, E5-2); an identity the new baseline holds fewer of than its running entries name (limit 13: its finding is new early); two or more running entries that together name more of their identity in one file than the sweep found there, each named (B6-10); an entry a record has expired is not running; and nothing to note gives none", () => {
		const files = { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W };
		const first = sweptRecord('first', SWEPT_AT, files);
		const notes = (records: readonly SweepRecord[], entries: readonly Entry[]): string[] => runningNotes(records, registerOf(entries), heldCount(records), records.at(-1) as SweepRecord);
		const pin = (id: string, path: string, n: number): Entry => pinEntry(id, path, LINE_W, n, '2027-06-01');
		expect(notes([first.rec], [pin('EXC-001', 'src/p.ts', 1), pin('EXC-002', 'src/q.ts', 1)]), 'each pin naming what the sweep found').toEqual([]);
		expect(notes([first.rec], [pin('EXC-001', 'src/p.ts', 2)]), 'a count raised by mistake').toEqual(['EXC-001 names 2 finding(s) of S7 `letw=0;//@S7` in src/p.ts; this sweep found 1 there']);
		expect(notes([first.rec], [pin('EXC-001', 'src/p.ts', 1), pin('EXC-002', 'src/q.ts', 2)]), "q.ts's raised, and its identity over the baseline").toEqual([
			'EXC-002 names 2 finding(s) of S7 `letw=0;//@S7` in src/q.ts; this sweep found 1 there',
			'EXC-001, EXC-002 pin 3 finding(s) of S7 `letw=0;//@S7`; the baseline now holds 2: new early (limit 13)'
		]);
		expect(notes([first.rec], [pin('EXC-001', 'src/p.ts', 1), pin('EXC-002', 'src/p.ts', 1)]), 'two entries over one file, each named').toEqual([
			'EXC-001+EXC-002 name 2 finding(s) of S7 `letw=0;//@S7` in src/p.ts together; this sweep found 1 there'
		]);
		const passed = sweptRecord('write', WRITE_AT, files, [P1]);
		expect(notes([first.rec, passed.rec], [repinned(P1, { findings: 3 })]), 'an entry a record has expired is not running').toEqual([]);
	});

	it("F-C-2 NOTES BY FILE AND IDENTITY — the third kind of note sums per file and identity: two running entries in one file, each pinning its own identity and naming the one finding the sweep found of it there, give no note (Design F §5.3, F:L454-455; B6-10, F:L1349)", () => {
		const first = sweptRecord('first', SWEPT_AT, { 'src/p.ts': `${LINE_W}${LINE_K}` });
		const records = [first.rec];
		const entries = [pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2027-06-01'), pinEntry('EXC-002', 'src/p.ts', LINE_K, 1, '2027-06-01')];
		expect(runningNotes(records, registerOf(entries), heldCount(records), first.rec), 'two identities in one file, each pinned once and found once').toEqual([]);
	});

	it("§5.3 NOTES REPORT — --first's report and --write's list in `notes` what each sweep leaves the running entries, and nothing fails on them: EXC-001 naming two of p.ts's one finding, both sweeps written and the check green; a sweep that leaves nothing to note reports no notes", () => {
		const R = jpwbRepo('notesreport');
		R.write('src/p.ts', LINE_W);
		R.write('src/q.ts', LINE_W);
		const raised = pinEntry('EXC-001', 'src/p.ts', LINE_W, 2, '2027-06-01');
		setExceptions(R, [raised]);
		R.commit('code, and EXC-001 naming two of p.ts', ['src/p.ts', 'src/q.ts', REGISTER_FILE]);
		const note = 'EXC-001 names 2 finding(s) of S7 `letw=0;//@S7` in src/p.ts; this sweep found 1 there';
		const first = firstOn(R, seamsAt(R, SWEPT_AT));
		expect([first.code, first.report.outcome, first.report.notes], `--first: written, with its notes: ${first.refused}`).toEqual([EXIT.WRITTEN, 'written', [note]]);
		const folder = recordOf(first);
		setBaselines(R, [base001(folder)], [raised]);
		R.commit('the data commit', [`${RECORDS_DIR}/${folder}`, BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
		expect(control(R), 'the data commit: nothing fails on the note').toEqual([]);
		const { o } = writeCommitted(R, WRITE_AT);
		expect([o.code, o.report?.notes], '--write: written, with its notes').toEqual([EXIT.WRITTEN, [note]]);
		setExceptions(R, [repinned(raised, { findings: 1 })]);
		R.commit('EXC-001 lowered to the one p.ts holds', [REGISTER_FILE]);
		const later = writeCommitted(R, WRITE_AFTER);
		expect([later.o.code, later.o.report === undefined ? 'no report' : Object.keys(later.o.report).includes('notes')], 'nothing to note: no notes').toEqual([EXIT.WRITTEN, false]);
	});
});

describe("--next-id: the id a new exception takes, printed with no scan before a ruling is drafted (S4; Design F §5.3, F:L324-333; the build plan's R18 and Q7)", () => {
	/** The fixture register holding `entries`, written whole, whatever the work tree holds at its path. */
	function writeRegister(R: JpwbRepo, entries: readonly Entry[]): void {
		R.write(REGISTER_FILE, `${JSON.stringify({ ...FIXTURE_REGISTER, exceptions: entries }, null, '\t')}\n`);
	}

	/** A pinned entry of p.ts's line under `id`, running until 2027-06-01. */
	const runningPin = (id: string): Entry => pinEntry(id, 'src/p.ts', LINE_W, 1, '2027-06-01');

	it("§5.3 NEXT ID — --next-id prints one more than the highest id the register holds, that any version of it in HEAD's history held (a side line's too, which git's default simplification would not walk), or that a proper record lists in expired or in expiredMarked (each list alone, and a version whose folder HEAD's tree no longer holds, but never one only a version that is not proper lists), EXC- and three digits, EXC-001 where no id is, and exits 0 with no scan, writing nothing; each version read leniently; no id of a line HEAD's history lacks; its questions of git exactly rev-list --full-history HEAD and the register, then cat-file blob of the register at each commit listed", () => {
		const R = jpwbRepo('nextid');
		const printed = (): unknown[] => {
			const o = nextIdOn(R);
			return [o.code, o.said, o.refused, o.report];
		};
		expect(printed(), 'no id in the register, in any version of it or in any record: EXC-001').toEqual(prints('EXC-001'));
		R.write('src/p.ts', LINE_W);
		writeRegister(R, [runningPin('EXC-001')]);
		R.commit('code, and EXC-001', ['src/p.ts', REGISTER_FILE]);
		expect(printed(), 'the register holds EXC-001').toEqual(prints('EXC-002'));
		writeRegister(R, [runningPin('EXC-001'), runningPin('EXC-004')]);
		R.commit('EXC-004 added', [REGISTER_FILE]);
		writeRegister(R, [runningPin('EXC-001')]);
		R.commit('EXC-004 removed before its term: no record lists it', [REGISTER_FILE]);
		expect(printed(), 'an id an earlier version of the register held').toEqual(prints('EXC-005'));
		R.write(REGISTER_FILE, 'not a register\n');
		R.commit('the register committed as no JSON', [REGISTER_FILE]);
		writeRegister(R, [runningPin('EXC-001')]);
		R.commit('the register put back', [REGISTER_FILE]);
		expect(printed(), 'a version that is not JSON, read leniently, holds no id').toEqual(prints('EXC-005'));
		R.git('rm', '-q', '--', REGISTER_FILE);
		R.commitIndex('the register removed');
		writeRegister(R, [runningPin('EXC-001')]);
		R.commit('the register added again', [REGISTER_FILE]);
		expect(printed(), 'a commit that removed the register, read leniently, holds no version').toEqual(prints('EXC-005'));
		// Each list of the records decides the answer alone: EXC-007 in one record's expired, then EXC-009 in a later one's
		// expiredMarked; and a proper version counts though HEAD's tree no longer holds its folder (a sweep.json alone is never
		// whole, so 2e does not ask for it back; --next-id judges no clause of the check).
		const recorded = (rec: SweepRecord, message: string): string => {
			const folder = recordFolderName(rec.date, rec.commit);
			R.write(`${RECORDS_DIR}/${folder}/sweep.json`, recordJson(rec));
			R.commit(message, [`${RECORDS_DIR}/${folder}`]);
			return folder;
		};
		recorded(sweepRecord('write', WRITE_AT, { commit: R.head(), expired: [pinOfW('EXC-007', 'src/p.ts', 'REG-D-900', '2026-12-01')] }), 'a proper record listing EXC-007 in expired');
		expect(printed(), 'an id a proper record lists in expired alone').toEqual(prints('EXC-008'));
		const later = recorded(sweepRecord('write', WRITE_AFTER, { commit: R.head(), expiredMarked: [{ entry: 'EXC-009', path: 'src/p.ts', sites: 1 }] }), 'a later proper record listing EXC-009 in expiredMarked');
		expect(printed(), 'an id a later proper record lists in expiredMarked alone').toEqual(prints('EXC-010'));
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${later}`);
		R.commitIndex("the later record's folder deleted: its version stays in HEAD's history");
		expect(printed(), "an id a proper version lists that HEAD's tree no longer holds").toEqual(prints('EXC-010'));
		const improper = sweepRecord('write', WRITE_AFTER, { commit: R.head(), expired: [pinOfW('EXC-050', 'src/p.ts', 'REG-D-900', '2027-01-01')] });
		const misnamed = recordFolderName(WRITE_AT.slice(0, 10), improper.commit);
		R.write(`${RECORDS_DIR}/${misnamed}/sweep.json`, recordJson(improper));
		R.commit('a record whose folder its date does not name, so not proper, listing EXC-050 in expired', [`${RECORDS_DIR}/${misnamed}`]);
		expect(printed(), 'an id only a version that is not proper lists: no evidence, so not counted').toEqual(prints('EXC-010'));
		R.git('checkout', '-q', '-b', 'side');
		writeRegister(R, [runningPin('EXC-001'), runningPin('EXC-012')]);
		const sideAdd = R.commit('side: EXC-012 added', [REGISTER_FILE]);
		writeRegister(R, [runningPin('EXC-001')]);
		R.commit('side: EXC-012 removed before its term', [REGISTER_FILE]);
		R.git('checkout', '-q', 'main');
		R.git('merge', '--no-ff', '-q', '-m', "side merged, its register the same as main's", 'side');
		const listed = (...args: string[]): string[] => R.git('rev-list', ...args, 'HEAD', '--', REGISTER_FILE).split('\n');
		expect([listed().includes(sideAdd), listed('--full-history').includes(sideAdd)], "the side line's version: walked by --full-history alone").toEqual([false, true]);
		expect(printed(), "a side line's version, merged by a commit whose register is main's").toEqual(prints('EXC-013'));
		R.git('checkout', '-q', '-b', 'other');
		writeRegister(R, [runningPin('EXC-001'), runningPin('EXC-020')]);
		R.commit('other: EXC-020 added, on a line never merged', [REGISTER_FILE]);
		R.git('checkout', '-q', 'main');
		R.git('branch', REGISTER_FILE);
		expect(R.tryGit('rev-list', '--full-history', 'HEAD', REGISTER_FILE).status, "a ref named as the register's path: without --, git takes the path for a revision too").toBe(128);
		expect(R.tryGit('cat-file', '-e', `HEAD:${REGISTER_FILE}`).status, "the register's path from the repository's top names nothing: the JPWB root is two folders below it").not.toBe(0);
		expect(printed(), "a line HEAD's history lacks, and a ref named as the register's path").toEqual(prints('EXC-013'));
		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		const port = recording(gitPort(R.root), asked);
		const reading = readHistory(port);
		const from = asked.length;
		expect(nextIdOf(port, JSON.parse(R.read(REGISTER_FILE) ?? 'null'), reading), "its one function's answer").toBe('EXC-013');
		const commits = R.git('rev-list', '--full-history', '--parents', 'HEAD', '--', REGISTER_FILE)
			.split('\n')
			.filter((c) => c !== '')
			.map((line) => line.split(' ')[0] ?? '');
		expect(
			asked.slice(from).map((a) => [a.kind, ...a.args]),
			'its questions of git, exactly'
		).toEqual([['out', 'rev-list', '--full-history', '--parents', 'HEAD', '--', 'docs/operations/sonar-exceptions.json'], ...commits.map((c) => ['status', 'cat-file', 'blob', `${c}:./docs/operations/sonar-exceptions.json`])]);
	});

	it("§5.3 NEXT ID LENIENT — --next-id reads each version of the register and each record as PROPER reads it: a version that does not read as a register (its exceptions not a list, or entries that are no entry with a text id) counts every EXC- and three digits its raw text holds (Design F 8.4 §5.3), and in a version that reads as one, an id outside S5's form, EXC- and three digits (EXC-50, EXC-0500), is none; a proper record that leaves out expiredMarked, as schema /1 lets it, counts its expired ids", () => {
		const R = jpwbRepo('nextidlenient');
		R.write('src/p.ts', LINE_W);
		writeRegister(R, [runningPin('EXC-001')]);
		R.commit('code, and EXC-001', ['src/p.ts', REGISTER_FILE]);
		const printed = (): unknown[] => {
			const o = nextIdOn(R);
			return [o.code, o.said, o.refused, o.report];
		};
		/** `register` committed as a version of the register, then the register put back (a version holding EXC-001). */
		const committedAs = (register: unknown, message: string): void => {
			R.write(REGISTER_FILE, `${JSON.stringify(register, null, '\t')}\n`);
			R.commit(message, [REGISTER_FILE]);
			writeRegister(R, [runningPin('EXC-001')]);
			R.commit('the register put back', [REGISTER_FILE]);
		};
		committedAs({ ...FIXTURE_REGISTER, exceptions: { id: 'EXC-090' } }, 'the register committed with its exceptions not a list');
		expect(printed(), 'a version whose exceptions are not a list: the ids its raw text holds, EXC-090').toEqual(prints('EXC-091'));
		committedAs({ ...FIXTURE_REGISTER, exceptions: [null, 'EXC-091', { id: 92 }, runningPin('EXC-001')] }, 'the register committed with entries that are no entry with a text id');
		expect(printed(), 'entries that are no entry with a text id: the ids its raw text holds, EXC-091 and EXC-001').toEqual(prints('EXC-092'));
		committedAs({ ...FIXTURE_REGISTER, exceptions: [runningPin('EXC-001'), { ...runningPin('EXC-001'), id: 'EXC-50' }, { ...runningPin('EXC-001'), id: 'EXC-0500' }] }, "ids outside S5's form committed: EXC-50 and EXC-0500");
		expect(printed(), "a version that reads as a register: an id outside S5's form, EXC- and three digits, is not an id").toEqual(prints('EXC-092'));
		// A record of schema /1 may leave out expiredMarked (PROPER reads it as none): its expired ids count all the same.
		const unmarked = sweepRecord('write', WRITE_AT, { commit: R.head(), expired: [pinOfW('EXC-111', 'src/p.ts', 'REG-D-900', '2026-12-01')] });
		const folder = recordFolderName(unmarked.date, unmarked.commit);
		R.write(`${RECORDS_DIR}/${folder}/sweep.json`, recordJson(Object.fromEntries(Object.entries(unmarked).filter(([key]) => key !== 'expiredMarked'))));
		R.commit('a proper record that leaves out expiredMarked, listing EXC-111 in expired', [`${RECORDS_DIR}/${folder}`]);
		expect(readHistory(gitPort(R.root)).proper().map((v) => [v.folder, 'expiredMarked' in (v.rec as object)]), 'the record is proper, with no expiredMarked').toEqual([[folder, false]]);
		expect(printed(), 'a proper record with no expiredMarked: its expired ids count').toEqual(prints('EXC-112'));
	});

	it("8.4 NEXT ID RAW — a version of the register that does not read as a register (here, text cut short) counts every EXC- and three digits its raw text holds, a superset of the ids it held, so that no id only such a version held is handed out again (Design F 8.4 §5.3; the lead's answers-8, reading 2)", () => {
		const R = jpwbRepo('nextidraw');
		R.write('src/p.ts', LINE_W);
		writeRegister(R, [runningPin('EXC-001')]);
		R.commit('code, and EXC-001', ['src/p.ts', REGISTER_FILE]);
		R.write(REGISTER_FILE, '{ "exceptions": [ { "id": "EXC-050" }, cut short\n');
		R.commit('the register committed cut short, holding EXC-050', [REGISTER_FILE]);
		writeRegister(R, [runningPin('EXC-001')]);
		R.commit('the register put back', [REGISTER_FILE]);
		expect(nextIdSaid(R), 'the id its raw text holds counts').toEqual(prints('EXC-051'));
	});

	it("8.4 NEXT ID PURE — nextIdFrom, the count over parsed versions, reads a version that does not read as a register as --next-id reads its text: every EXC- and three digits its JSON holds (its exceptions not a list, or entries that are no entry with a text id); a version that is none holds no id (Design F 8.4 §5.3; the lead's answers-8, reading 2)", () => {
		const next = (version: unknown): string => nextIdFrom(registerOf([]), [], [version]);
		expect([
			next({ ...FIXTURE_REGISTER, exceptions: { id: 'EXC-090' } }),
			next({ ...FIXTURE_REGISTER, exceptions: [null, 'EXC-091', { id: 92 }] }),
			next(undefined)
		]).toEqual(['EXC-091', 'EXC-092', 'EXC-001']);
	});

	it("8.4 NEXT ID WORK TREE — --next-id refuses a work-tree register that parses as JSON but does not read as a register, as it refuses one that does not parse: its exceptions not a list, an entry that is no object, an entry with no text id; exit 2 with its report, no id printed and nothing written; nextIdFrom, the pure part, throws on each rather than count it; put right, the register is read and the id printed (CONTROL) (the build's reading, Appendix L)", () => {
		const R = jpwbRepo('nextidtree');
		R.write('src/p.ts', LINE_W);
		writeRegister(R, [runningPin('EXC-001')]);
		R.commit('code, and EXC-001', ['src/p.ts', REGISTER_FILE]);
		const why = `${REGISTER_FILE} cannot be read (it does not read as a register: an object whose exceptions are a list of objects, each with a text id), and --next-id reads the ids it holds: put it right, then --next-id`;
		const shapes: readonly (readonly [string, unknown])[] = [
			['its exceptions not a list', { ...FIXTURE_REGISTER, exceptions: { id: 'EXC-090' } }],
			['an entry that is no object', { ...FIXTURE_REGISTER, exceptions: [null, runningPin('EXC-001')] }],
			['an entry with no text id', { ...FIXTURE_REGISTER, exceptions: [runningPin('EXC-001'), { ...runningPin('EXC-001'), id: 92 }] }]
		];
		for (const [what, register] of shapes) {
			R.write(REGISTER_FILE, `${JSON.stringify(register, null, '\t')}\n`);
			expect(nextIdSaid(R), what).toEqual([EXIT.REFUSED, '', `sonar:sweep refused: ${why}\n`, { outcome: 'refused', mode: 'next-id', reasons: [why] }]);
			expect(() => nextIdFrom(register, [], []), `${what}: nextIdFrom`).toThrow(why);
		}
		writeRegister(R, [runningPin('EXC-001')]);
		expect(nextIdSaid(R), 'CONTROL: the register put right').toEqual(prints('EXC-002'));
	});

	it("§5.3 NEXT ID REFUSALS — --next-id refuses, exit 2 with its report, printing no id and writing nothing: as §6 refuses its environment (Q7: a shallow clone could hand out an id twice), a register it cannot read (not JSON, or no file), and EXC-999 used, since S5's id form is EXC- and three digits (R18), though with EXC-998 the highest it prints EXC-999, the last id that form takes; and clause 7's R-EXP, whose way out prints the same function's answer, says there is none", () => {
		const R = jpwbRepo('nextidno');
		R.write('src/p.ts', LINE_W);
		writeRegister(R, [runningPin('EXC-001')]);
		R.commit('code, and EXC-001', ['src/p.ts', REGISTER_FILE]);
		const refusedWith = (repo: JpwbRepo, what: string): string => {
			const o = nextIdOn(repo);
			expect([o.code, o.said, o.report?.outcome, o.report?.mode, o.report?.reasons.length], `${what}: refused, no id printed, one reason`).toEqual([EXIT.REFUSED, '', 'refused', 'next-id', 1]);
			expect(o.refused, `${what}: said as refused`).toBe(`sonar:sweep refused: ${o.report?.reasons[0] ?? ''}\n`);
			return o.report?.reasons[0] ?? '';
		};
		expect(refusedWith(R.clone('nextidshallow', '--depth', '1'), 'a shallow clone'), 'the environment').toBe(`ENV: ${SHALLOW_CLONE}`);
		R.write(REGISTER_FILE, 'not a register\n');
		expect(refusedWith(R, 'a register that is not JSON'), 'not JSON').toBe(`${REGISTER_FILE} cannot be read (it does not parse as JSON), and --next-id reads the ids it holds: put it right, then --next-id`);
		rmSync(join(R.root, REGISTER_FILE));
		expect(refusedWith(R, 'no register'), 'no file').toBe(`${REGISTER_FILE} cannot be read (there is no such file), and --next-id reads the ids it holds: put it back, then --next-id`);
		writeRegister(R, [runningPin('EXC-998')]);
		const last = nextIdOn(R);
		expect([last.code, last.said, last.refused, last.report], "EXC-998 the highest: EXC-999, the last id S5's form takes").toEqual(prints('EXC-999'));
		writeRegister(R, [runningPin('EXC-999')]);
		const none = "no exception id is left: EXC-999 has been used, and S5's id form is EXC- and three digits; a wider form is its own package";
		expect(refusedWith(R, 'EXC-999 used'), 'past EXC-999 (R18)').toBe(none);
		const { R: T } = twoPins('nextidrexp', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		writeCommitted(T, WRITE_AT);
		setExceptions(T, [exceptionEntry('EXC-001', { locations: [{ path: 'src/q.ts', markers: 1 }] }, { temporary: true, expiry: '2027-06-01' }), pinEntry('EXC-999', 'src/q.ts', LINE_W, 1, '2027-06-01')]);
		expect(control(T), "R-EXP's way out, past EXC-999").toEqual([
			`REGISTER: EXC-001: an id a pin's record has expired takes no new exception: renumber the entry and its markers (--next-id), under a ruling that approves the new id (none, since ${none})`
		]);
	});

	it("G-K5 IDS RUN OUT — two R-EXP ways out in one run of the CONTROL, each a marked entry under an expired id, EXC-998 the highest id the register holds: the first prints EXC-999, the last id S5's form takes, and the second R-EXP's words for no id left, never EXC-999 again; --next-id prints the first one's id (Design F 8.3 §5.3, Appendix K's 5; the build plan's R18)", () => {
		// src/r.ts's W is the finding EXC-998 pins: with p.ts's and q.ts's alone, both expired by the record, no finding
		// BASE-001 found is left to pin, and the pin count is red beside R-EXP's two.
		const { R: T } = twoPins('idsrunout', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W, 'src/r.ts': LINE_W }, [P1, pinEntry('EXC-002', 'src/q.ts', LINE_W, 1, '2026-12-01')]);
		writeCommitted(T, WRITE_AT);
		const marked = (id: string, path: string): Entry => exceptionEntry(id, { locations: [{ path, markers: 1 }] }, { temporary: true, expiry: '2027-06-01' });
		setExceptions(T, [marked('EXC-001', 'src/q.ts'), marked('EXC-002', 'src/p.ts'), pinEntry('EXC-998', 'src/r.ts', LINE_W, 1, '2027-06-01')]);
		const none = "no exception id is left: EXC-999 has been used, and S5's id form is EXC- and three digits; a wider form is its own package";
		const renumber = (id: string, next: string): string =>
			`REGISTER: ${id}: an id a pin's record has expired takes no new exception: renumber the entry and its markers (--next-id), under a ruling that approves the new id (${next})`;
		expect(control(T), 'a marked entry under each of two expired ids, EXC-998 the highest').toEqual([renumber('EXC-001', 'EXC-999'), renumber('EXC-002', `none, since ${none}`)]);
		expect(nextIdSaid(T), "--next-id: the first way out's id").toEqual(prints('EXC-999'));
	});

	it("G6-B2 R-EXP PINNED IDS — two R-EXP ways out in one run of the CONTROL, each a PINNED entry under an expired id pointed at another site while a file stands at its record's path: the first prints --next-id's answer, EXC-003, and the second the id after it, EXC-004, in the order the reds name the entries, never one id twice (Design F 8.3 §5.3, F:L440-442; Appendix K's 5, F:L1703; order (4)'s G6, finding B-2: the marked entries' tests alone held it)", () => {
		const { R: T } = twoPins('rexppinnedids', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W, 'src/s.ts': LINE_W, 'src/t.ts': LINE_W }, [P1, pinEntry('EXC-002', 'src/q.ts', LINE_W, 1, '2026-12-01')]);
		const { folder } = writeCommitted(T, WRITE_AT);
		setExceptions(T, [pinEntry('EXC-001', 'src/s.ts', LINE_W, 1, '2027-03-01', { ruling: 'REG-D-901' }), pinEntry('EXC-002', 'src/t.ts', LINE_W, 1, '2027-03-01', { ruling: 'REG-D-901' })]);
		const elsewhere = (id: string, path: string, next: string): string =>
			`REGISTER: ${id} was expired by ${folder} as ${path} \`letw=0;//@S7\`: an id a record has expired never pins another site: put it back as that record gives it, or remove it; a new pin takes ${next}, and a ruling that approves it`;
		expect(control(T), 'each pointed at another site: EXC-003, then EXC-004').toEqual([elsewhere('EXC-001', 'src/p.ts', 'EXC-003'), elsewhere('EXC-002', 'src/q.ts', 'EXC-004')]);
		expect(nextIdSaid(T), "--next-id: the first way out's id").toEqual(prints('EXC-003'));
	});
});

describe("the model's scenarios of R-EXP and --next-id through the fake runner and real git: each sweep the command's --write, its output committed and the check green after, and the register as each commit leaves it (f8scen.py; S4, Design F §3, §5.3)", () => {
	it("E5-2 RAISEAFTER — the expired EXC-001's count raised to 3 by mistake after the record that expired it: red at the raise, R-EXP's fourth form naming that record; lowered back as the red says, green, and the next sweep holds r.ts's and s.ts's twins: held 2 (the model's E5-2 RAISEAFTER)", () => {
		const { R } = twoPins('raiseafter', { 'src/p.ts': LINE_W, 'src/r.ts': LINE_W, 'src/s.ts': LINE_W }, [P1]);
		const { folder } = writeCommitted(R, WRITE_AT);
		setExceptions(R, [repinned(P1, { findings: 3 })]);
		R.commit("the expired EXC-001's count raised to 3 by mistake", [REGISTER_FILE]);
		expect(control(R), 'an expired count raised').toEqual([`REGISTER: EXC-001 names 3; ${folder} expired it naming 1: an expired entry's count never rises (lower it back, or remove it)`]);
		setExceptions(R, [P1]);
		R.commit('lowered back, as the red says', [REGISTER_FILE]);
		expect(control(R), 'lowered back').toEqual([]);
		writeCommitted(R, WRITE_AFTER);
		expect(heldNow(R), "r.ts's and s.ts's twins stay held").toEqual({ [HELD_W]: 2 });
	});

	it("E5-3 TYPOEXPIRY — a new pinned entry whose expiry was typed in the past (2026-01-01 for 2027-01-01) is expired by the next --write; its date corrected after that record is red, R-EXP's second form, since the corrected date holds nothing and the gate says so; put back as the record gives it, green (the model's E5-3 TYPOEXPIRY)", () => {
		const { R } = started('typoexpiry', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W });
		const typo = pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2026-01-01');
		setExceptions(R, [typo]);
		R.commit('a new pinned entry, its expiry typed in the past (2026 for 2027)', [REGISTER_FILE]);
		const { folder } = writeCommitted(R, WRITE_AT);
		setExceptions(R, [pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2027-01-01')]);
		R.commit('the date corrected after a record listed it', [REGISTER_FILE]);
		expect(control(R), 'the expiry corrected').toEqual([
			`REGISTER: EXC-001 was expired by ${folder} (expiry 2026-01-01, REG-D-900): an expired pin is not renewed or re-filed, and its finding is not pinned again (limit 11): put it back as that record gives it, or remove it`
		]);
		setExceptions(R, [typo]);
		R.commit('put back as that record gives it', [REGISTER_FILE]);
		expect(control(R), 'put back').toEqual([]);
	});

	it("E7-3 IDCLEAN — one id taken on two lines, one line's expired entry removed before the merge: main pins p.ts under EXC-001, its --write expires it, and main removes it; b pins q.ts under EXC-001, the next free id there; git merges the register cleanly, and R-EXP is red at the landing, its third form naming EXC-002, which --next-id prints; the running pin renumbered EXC-002, green (the model's E7-3 IDCLEAN, its second case)", () => {
		const { R } = started('idclean', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W, 'src/r.ts': LINE_W });
		R.git('branch', 'b');
		setExceptions(R, [P1]);
		R.commit('main: EXC-001 pins p.ts', [REGISTER_FILE]);
		const { folder } = writeCommitted(R, WRITE_AT);
		setExceptions(R, []);
		R.commit('main: the expired EXC-001 removed (it may go: the record keeps it)', [REGISTER_FILE]);
		R.git('checkout', '-q', 'b');
		setExceptions(R, [pinEntry('EXC-001', 'src/q.ts', LINE_W, 1, '2027-06-01')]);
		R.commit('b: EXC-001 pins q.ts, the next free id on b', [REGISTER_FILE]);
		R.git('checkout', '-q', 'main');
		expect(R.tryGit('merge', '--no-edit', '-q', 'b').status, 'b merged into main: git merges the register cleanly').toBe(0);
		expect(control(R), 'at the landing').toEqual([`REGISTER: ${otherSite(folder, 'EXC-002')}`]);
		expect(nextIdSaid(R), "--next-id: R-EXP's way out's id").toEqual(prints('EXC-002'));
		setExceptions(R, [pinEntry('EXC-002', 'src/q.ts', LINE_W, 1, '2027-06-01', { ruling: 'REG-D-901' })]);
		R.commit('section 7: the running pin takes EXC-002, under a ruling that names it', [REGISTER_FILE]);
		expect(control(R), 'renumbered').toEqual([]);
	});

	it("E6-7 MARKEDREUSE — EXC-001 pinned and EXC-002 marked, each to 2026-12-01, expired by one --write, EXC-001 in its expired and EXC-002's site in its expiredMarked; both removed, and a marked entry filed under EXC-001: red, an id a pin's record has expired takes no new exception, its way out printing EXC-003; the next id over the register and the records counts the expiredMarked ids, EXC-003, and --next-id prints it (the model's E6-7 MARKEDREUSE, version 8's E7-4)", () => {
		const { R } = twoPins('markedreuse', { 'src/p.ts': LINE_W, 'src/q.ts': markedSite('EXC-002') }, [P1, markedEntry('EXC-002', 'src/q.ts', '2026-12-01', 'REG-D-900')]);
		const { folder } = writeCommitted(R, WRITE_AT);
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		expect([rec.expired.map((x) => x.entry), rec.expiredMarked], "the --write's record: EXC-001 in expired, EXC-002's site in expiredMarked").toEqual([['EXC-001'], [{ entry: 'EXC-002', path: 'src/q.ts', sites: 1 }]]);
		setExceptions(R, [markedEntry('EXC-001', 'src/q.ts', '2027-06-01', 'REG-D-901')]);
		R.commit('EXC-001 and EXC-002 removed; a marked entry takes the id EXC-001', [REGISTER_FILE]);
		expect(control(R), 'a marked entry under an id a record expired as a pin').toEqual([
			"REGISTER: EXC-001: an id a pin's record has expired takes no new exception: renumber the entry and its markers (--next-id), under a ruling that approves the new id (EXC-003)"
		]);
		// The model asks its next_free_id over the proper records and the register alone (f8scen.py's MARKEDREUSE): here the
		// register's history holds EXC-002 too, so only that part of --next-id's one function shows the expiredMarked ids count.
		const records = readHistory(gitPort(R.root))
			.proper()
			.map((v) => v.rec);
		expect(nextIdFrom(JSON.parse(R.read(REGISTER_FILE) ?? 'null'), records, []), 'the next id over the register and the records: their expiredMarked ids count').toBe('EXC-003');
		expect(nextIdSaid(R), "--next-id, the register's history read too").toEqual(prints('EXC-003'));
	});

	it("E7-4 MARKEDEXPIRED — the expired pin EXC-001 continued as a marked exception under its own id and its old ruling, with a new expiry: red, an id a pin's record has expired takes no new exception, marked or pinned, its way out naming the renumbering and printing EXC-002 (the model's E7-4 MARKEDEXPIRED)", () => {
		const { R } = twoPins('markedexpired', { 'src/p.ts': LINE_W, 'src/q.ts': markedSite('EXC-001') }, [P1]);
		writeCommitted(R, WRITE_AT);
		setExceptions(R, [markedEntry('EXC-001', 'src/q.ts', '2027-12-01', 'REG-D-900')]);
		R.commit('the expired pin continued as a marked exception under its own id and its old ruling, a new expiry', [REGISTER_FILE]);
		expect(control(R), 'a marked entry under an id a pin record expired').toEqual([
			"REGISTER: EXC-001: an id a pin's record has expired takes no new exception: renumber the entry and its markers (--next-id), under a ruling that approves the new id (EXC-002)"
		]);
	});

	it("E7-6 RENEWWORDS — the expired pin renewed in place after its record, under a new ruling: red in R-EXP's renewal form, put it back or remove it, with no 'a new pin takes' tail that would lead into R-RUN (the model's E7-6 RENEWWORDS)", () => {
		const { R } = twoPins('renewwords', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		const { folder } = writeCommitted(R, WRITE_AT);
		setExceptions(R, [pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2027-06-01', { ruling: 'REG-D-901' })]);
		R.commit('the expired pin renewed in place after its record', [REGISTER_FILE]);
		const reds = control(R);
		expect(reds, 'a renewal after the record').toEqual([
			`REGISTER: EXC-001 was expired by ${folder} (expiry 2026-12-01, REG-D-900): an expired pin is not renewed or re-filed, and its finding is not pinned again (limit 11): put it back as that record gives it, or remove it`
		]);
		expect(
			reds.filter((r) => r.includes('a new pin takes')),
			'no new-id tail'
		).toEqual([]);
	});

	it("E7-3 NEXTIDHIST — EXC-002 removed before its term, so no record lists it, and EXC-001 expired by a --write: --next-id prints EXC-003, since an earlier version of the register held EXC-002, which is never handed out again; EXC-001 pointed at another site is red, R-EXP's third form naming EXC-003; filed under EXC-003, as --next-id prints, green (the model's E7-3 NEXTIDHIST)", () => {
		const { R } = twoPins('nextidhist', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W, 'src/s.ts': LINE_W }, [P1, pinEntry('EXC-002', 'src/q.ts', LINE_W, 1, '2027-06-01')]);
		setExceptions(R, [P1]);
		R.commit('EXC-002 removed before its term: no record lists it', [REGISTER_FILE]);
		const { folder } = writeCommitted(R, WRITE_AT);
		expect(nextIdSaid(R), '--next-id, past the id an earlier version of the register held').toEqual(prints('EXC-003'));
		setExceptions(R, [pinEntry('EXC-001', 'src/s.ts', LINE_W, 1, '2027-03-01', { ruling: 'REG-D-901' })]);
		R.commit('EXC-001 pointed at another site', [REGISTER_FILE]);
		expect(control(R), 'an expired id at another site').toEqual([`REGISTER: ${otherSite(folder, 'EXC-003')}`]);
		setExceptions(R, [pinEntry('EXC-003', 'src/s.ts', LINE_W, 1, '2027-03-01', { ruling: 'REG-D-901' })]);
		R.commit('filed under EXC-003, as --next-id prints', [REGISTER_FILE]);
		expect(control(R), 'renumbered').toEqual([]);
	});

	it("EVD-1 ONEENTRYCOUNT — p.ts's two findings of w and r.ts's twin, EXC-001 pinning one of p.ts's: one --write expires it, the twin is fixed and swept; EXC-001's count then corrected to 2 is red, R-EXP's fourth form, since an expired entry's count never rises; put back, and p.ts's second finding pinned under EXC-002, its term past, green; the fix reverted and swept, both of p.ts's pinned findings expire and r.ts's is a fix a record saw: held 0 (the model's EVD-1 ONEENTRYCOUNT)", () => {
		const { R } = twoPins('onecount', { 'src/p.ts': `${LINE_W}${LINE_W}`, 'src/r.ts': LINE_W }, [P1]);
		const { folder } = writeCommitted(R, WRITE_AT);
		R.write('src/r.ts', LINE_W_FIXED);
		const fix = R.commit('the twin fixed', ['src/r.ts']);
		writeCommitted(R, WRITE_AFTER);
		setExceptions(R, [repinned(P1, { findings: 2 })]);
		R.commit("EXC-001's count corrected to 2", [REGISTER_FILE]);
		expect(control(R), 'an expired count raised').toEqual([`REGISTER: EXC-001 names 2; ${folder} expired it naming 1: an expired entry's count never rises (lower it back, or remove it)`]);
		setExceptions(R, [P1, pinEntry('EXC-002', 'src/p.ts', LINE_W, 1, '2026-12-01', { ruling: 'REG-D-901' })]);
		R.commit("EXC-001 put back; p.ts's second finding pinned as EXC-002, its term past", [REGISTER_FILE]);
		expect(control(R), 'the second finding under its own entry').toEqual([]);
		R.git('revert', '--no-edit', fix);
		writeCommitted(R, sweptAt('2027-02-18'));
		expect(heldNow(R), "under EXC-002 p.ts's two pinned findings expire, and r.ts's is a fix a record saw: held 0").toEqual({});
	});

	it("EVD-1 TWOLINES — EXC-001 renewed before its term on one line, whose --write then expires EXC-002; the other line's --write expires EXC-001 at its old term; merged and --fit, the renewal is void, and R-EXP is red at the merge, naming it in its second form; removed as the red says, green, and w is held 0 (the model's EVD-1 TWOLINES)", () => {
		const { R } = twoPins('twolines', { 'src/p.ts': LINE_W, 'src/s.ts': LINE_W }, [P1, P2]);
		R.git('checkout', '-q', '-b', 'renew');
		setExceptions(R, [pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2027-06-01'), P2]);
		R.commit('EXC-001 renewed before its term, on one line', [REGISTER_FILE]);
		writeCommitted(R, sweptAt('2027-02-18'));
		R.git('checkout', '-q', 'main');
		const { folder } = writeCommitted(R, WRITE_AT);
		R.tryGit('merge', '--no-edit', 'renew');
		R.git('checkout', '--ours', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.commit('renew merged, the baseline and the page ours');
		expect(fitThenCheck(R, 'after the merge'), 'the renewal void at the merge').toEqual([
			`REGISTER: EXC-001 was expired by ${folder} (expiry 2026-12-01, REG-D-900): an expired pin is not renewed or re-filed, and its finding is not pinned again (limit 11): put it back as that record gives it, or remove it`
		]);
		setExceptions(R, [P2]);
		R.commit('the void renewal removed, as the red says', [REGISTER_FILE]);
		expect(control(R), 'EXC-001 removed').toEqual([]);
		expect(heldNow(R), 'held 0').toEqual({});
	});
});

describe("the model's scenarios of R-RUN's sums through the fake runner and real git: each sweep the command's --first or --write, its output committed and the check asserted after it (green, but for the data commit that R-RUN turns red at once), the register as each commit leaves it, and R-RUN's reds in Design F's words (f8scen.py; S4, Design F §3, §5.2, §5.3, F:L290-292, L364-378, L390-394)", () => {
	it("BLD-3 TWOPINFIX — p.ts's and q.ts's w pinned, EXC-001 until 2026-12-01 and EXC-002 until 2027-06-01: the --write past EXC-001's term expires it; p.ts's w fixed and EXC-001 removed, green; the next --write records, never refused on the register, q.ts's w new early and its report noting EXC-002, and the check stays green, since a sweep never turns the register red (R-RUN's sum is unchanged by an expiry); EXC-002 removed, green (the model's BLD-3 TWOPINFIX, and TWOPINFIX after)", () => {
		const running = pinEntry('EXC-002', 'src/q.ts', LINE_W, 1, '2027-06-01');
		const { R } = twoPins('twopinfix', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1, running]);
		writeCommitted(R, WRITE_AT);
		R.write('src/p.ts', LINE_W_FIXED);
		setExceptions(R, [running]);
		R.commit('the expired finding fixed; EXC-001 removed', ['src/p.ts', REGISTER_FILE]);
		expect(control(R), 'before the sweep').toEqual([]);
		const { o } = writeCommitted(R, WRITE_AFTER);
		expect([o.code, o.report?.newFindings, newLines(o.said), o.report?.notes], "the sweep records: q.ts's w new early, and its report notes EXC-002 (limit 13)").toEqual([
			EXIT.NEW_FINDINGS,
			1,
			['new: S7 `letw=0;//@S7`: 1, at src/q.ts:1'],
			['EXC-002 pin 1 finding(s) of S7 `letw=0;//@S7`; the baseline now holds 0: new early (limit 13)']
		]);
		expect(heldNow(R), 'held 0').toEqual({});
		setExceptions(R, []);
		R.commit('EXC-002 removed', [REGISTER_FILE]);
		expect(control(R), 'EXC-002 removed: green (limit 13: its finding is new early)').toEqual([]);
	});

	it("EVD-5 QUIETFIX — EXC-001 pins p.ts's parseArgs declaration (typescript:S3776) until 2027-06-01; the body changed, so the line's finding goes and the line stays: green before the sweep; the --write records, never refused on the register, and the check stays green, its report noting EXC-001 twice, as naming more than the sweep found in p.ts and more than the new baseline holds (limit 13) (the model's EVD-5 QUIETFIX)", () => {
		const line = 'export function parseArgs(argv) { // @S3776';
		const code = 'exportfunctionparseArgs(argv){//@S3776';
		const { R } = twoPins('quietfix', { 'src/p.ts': `${line}\n` }, [pinEntry('EXC-001', 'src/p.ts', line, 1, '2027-06-01', { key: 'typescript:S3776' })]);
		R.write('src/p.ts', `${line}\n// @QUIET 1\n`);
		R.commit("the body changed: the declaration line's finding goes, the line stays", ['src/p.ts']);
		expect(control(R), 'before the sweep').toEqual([]);
		const { o } = writeCommitted(R, WRITE_AT);
		expect([o.code, o.report?.newFindings, o.report?.notes], 'the sweep records, and its report notes EXC-001').toEqual([
			EXIT.WRITTEN,
			0,
			[`EXC-001 names 1 finding(s) of S3776 \`${code}\` in src/p.ts; this sweep found 0 there`, `EXC-001 pin 1 finding(s) of S3776 \`${code}\`; the baseline now holds 0: new early (limit 13)`]
		]);
		expect(heldNow(R), 'held 0').toEqual({});
	});

	it("E5-3 REKEY alone — p.ts's w alone, pinned by EXC-001: the --write past its term expires it; EXC-001 removed and the expired finding approved again under EXC-002: red, R-RUN, since BASE-001 found 1 and a record has expired it (an expired finding is never held again); EXC-002 removed, as the red says, green (the model's E5-3 REKEY alone)", () => {
		const { R } = twoPins('rekeyalone', { 'src/p.ts': LINE_W }, [P1]);
		writeCommitted(R, WRITE_AT);
		setExceptions(R, [pinEntry('EXC-002', 'src/p.ts', LINE_W, 1, '2027-06-01', { ruling: 'REG-D-901' })]);
		R.commit('EXC-001 removed; the expired finding approved again under EXC-002', [REGISTER_FILE]);
		expect(control(R), 'an expired finding pinned again').toEqual([rRunRed('S7', 'letw=0;//@S7', ['EXC-002'], 1, 1, 1, 0)]);
		setExceptions(R, []);
		R.commit('EXC-002 removed, as the red says', [REGISTER_FILE]);
		expect(control(R), 'EXC-002 removed').toEqual([]);
	});

	it("E5-3 REKEY twin — p.ts's and q.ts's w, EXC-001 pinning p.ts's: the --write past its term expires it, and q.ts's twin stays held; EXC-001 removed and the expired finding approved again under EXC-002: green, since it pins q.ts's twin, a finding BASE-001 found that no record has expired (F:L373-375); at its term it expires too: held 0 (the model's E5-3 REKEY twin)", () => {
		const { R } = twoPins('rekeytwin', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		writeCommitted(R, WRITE_AT);
		expect(heldNow(R), "q.ts's twin held").toEqual({ [HELD_W]: 1 });
		setExceptions(R, [pinEntry('EXC-002', 'src/p.ts', LINE_W, 1, '2027-06-01', { ruling: 'REG-D-901' })]);
		R.commit('EXC-001 removed; the expired finding approved again under EXC-002', [REGISTER_FILE]);
		expect(control(R), "an expired finding pinned again, BASE-001's twin not yet pinned").toEqual([]);
		writeCommitted(R, sweptAt('2027-07-18'));
		expect(heldNow(R), 'at its term it expires too: held 0').toEqual({});
	});

	it("SW-1 J1 — p.ts's w pinned by EXC-001, and a newer S7 line, `let v = 9;`, added above it after BASE-001: the --write past EXC-001's term lists its item by its own code, so the pinned finding expires, never the newer line's: held 0, w and v each new once (the model's SW-1 J1, the third review's)", () => {
		const { R } = twoPins('sw1j1', { 'src/p.ts': LINE_W }, [P1]);
		R.write('src/p.ts', `let v = 9; // @S7\n${LINE_W}`);
		R.commit('a newer S7 line above the pinned one', ['src/p.ts']);
		const { folder, o } = writeCommitted(R, WRITE_AT);
		expect(
			recordFile<SweepRecord>(R, folder, 'sweep.json').expired.map((x) => [x.entry, x.path, x.code, x.named]),
			"the record's item, by EXC-001's own code"
		).toEqual([['EXC-001', 'src/p.ts', 'letw=0;//@S7', 1]]);
		expect([heldNow(R), newLines(o.said)], 'held 0; the pinned finding new, and the newer line new').toEqual([{}, ['new: S7 `letv=9;//@S7`: 1, at src/p.ts:1', 'new: S7 `letw=0;//@S7`: 1, at src/p.ts:2']]);
	});

	it("SW-1 J2 — p.ts holds a and c, both S7, and q.ts holds a too; EXC-001 pins p.ts's a and EXC-002 p.ts's c, both until 2026-12-01: the --write past their term lists each by its own code and count, and q.ts's a, never pinned, stays held: held a 1, and a and c each new once (the model's SW-1 J2, the third review's)", () => {
		const { R } = twoPins('sw1j2', { 'src/p.ts': `${LINE_A}${LINE_C}`, 'src/q.ts': LINE_A }, [pinEntry('EXC-001', 'src/p.ts', LINE_A, 1, '2026-12-01'), pinEntry('EXC-002', 'src/p.ts', LINE_C, 1, '2026-12-01')]);
		const { folder, o } = writeCommitted(R, WRITE_AT);
		expect(
			recordFile<SweepRecord>(R, folder, 'sweep.json').expired.map((x) => [x.entry, x.path, x.code, x.named]),
			"the record's items, each by its entry's own code and count"
		).toEqual([
			['EXC-001', 'src/p.ts', 'leta=1;//@S7', 1],
			['EXC-002', 'src/p.ts', 'letc=3;//@S7', 1]
		]);
		expect([heldNow(R), newLines(o.said)], "both of p.ts's expire; q.ts's a, never pinned, stays held").toEqual([
			{ [HELD_A]: 1 },
			['new: S7 `leta=1;//@S7`: 1, at src/p.ts:1, src/q.ts:1', 'new: S7 `letc=3;//@S7`: 1, at src/p.ts:2']
		]);
	});

	it("SW-1 J2b — p.ts holds a once, and EXC-001 and EXC-002 each pin it, until 2026-12-01: --first records, never refused on the register, its report noting the two naming 2 of the 1 it found; after the data commit the check is red at once, R-RUN, since they name 2 and BASE-001 found 1; EXC-002 removed, as the red says, green (the model's SW-1 J2b, the third review's)", () => {
		const R = jpwbRepo('sw1j2b');
		R.write('src/p.ts', LINE_A);
		const one = pinEntry('EXC-001', 'src/p.ts', LINE_A, 1, '2026-12-01');
		const two = pinEntry('EXC-002', 'src/p.ts', LINE_A, 1, '2026-12-01');
		setExceptions(R, [one, two]);
		R.commit('code, and two entries pinning one finding', ['src/p.ts', REGISTER_FILE]);
		const first = firstOn(R, seamsAt(R, SWEPT_AT));
		expect([first.code, first.report.outcome, first.report.notes], `--first: written, with its notes: ${first.refused}`).toEqual([
			EXIT.WRITTEN,
			'written',
			[
				'EXC-001, EXC-002 pin 2 finding(s) of S7 `leta=1;//@S7`; the baseline now holds 1: new early (limit 13)',
				'EXC-001+EXC-002 name 2 finding(s) of S7 `leta=1;//@S7` in src/p.ts together; this sweep found 1 there'
			]
		]);
		const folder = recordOf(first);
		setBaselines(R, [base001(folder)], [one, two]);
		R.commit('the data commit', [`${RECORDS_DIR}/${folder}`, BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
		expect(control(R), 'two entries naming one finding, after the data commit').toEqual([rRunRed('S7', 'leta=1;//@S7', ['EXC-001', 'EXC-002'], 2, 1, 0, 1)]);
		setExceptions(R, [one]);
		R.commit('EXC-002 removed, as the red says', [REGISTER_FILE]);
		expect(control(R), 'EXC-002 removed').toEqual([]);
	});

	it("SW-1 V2c — p.ts holds a and c, both S7, and never changes; EXC-001 pins c until 2026-12-01 and EXC-002 a until 2027-06-30: the --write past EXC-001's term expires c alone, a held while EXC-002 runs; the --write past EXC-002's term expires a too: held 0 (the model's SW-1 V2c, the third review's)", () => {
		const { R } = twoPins('sw1v2c', { 'src/p.ts': `${LINE_A}${LINE_C}` }, [pinEntry('EXC-001', 'src/p.ts', LINE_C, 1, '2026-12-01'), pinEntry('EXC-002', 'src/p.ts', LINE_A, 1, '2027-06-30')]);
		writeCommitted(R, WRITE_AT);
		const held = heldNow(R);
		writeCommitted(R, sweptAt('2027-07-18'));
		expect([held, heldNow(R)], "EXC-001's c expires first, a held while EXC-002 runs; then both").toEqual([{ [HELD_A]: 1 }, {}]);
	});

	it("SUMCOPY — p.ts's w pinned by EXC-001 until 2027-06-01; a copy in pcopy.ts after BASE-001, pinned by EXC-002: red, R-RUN, since the two name 2 and BASE-001 found 1 (limit 9's later copy); EXC-002 removed, as the red says, green (the model's SUMCOPY)", () => {
		const kept = pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2027-06-01');
		const { R } = twoPins('sumcopy', { 'src/p.ts': LINE_W }, [kept]);
		R.write('src/pcopy.ts', LINE_W);
		setExceptions(R, [kept, pinEntry('EXC-002', 'src/pcopy.ts', LINE_W, 1, '2026-12-01')]);
		R.commit('a new copy, pinned', ['src/pcopy.ts', REGISTER_FILE]);
		expect(control(R), 'an entry for a finding the baseline never held').toEqual([rRunRed('S7', 'letw=0;//@S7', ['EXC-001', 'EXC-002'], 2, 1, 0, 1)]);
		setExceptions(R, [kept]);
		R.commit('EXC-002 removed, as the red says', [REGISTER_FILE]);
		expect(control(R), 'EXC-002 removed').toEqual([]);
	});

	it("TYPO sum — p.ts's w through its data commit, and EXC-001 pinning it with its code one semicolon short: red at once by R-RUN, since it names a finding BASE-001 never found, beside S5's join on its expiry's own day, and alone the day after, which the join no longer asks; its code corrected, green (the model's TYPO, its sum; TYPO join is Step 11's part d's)", () => {
		const R = typoed('typosum');
		expect(control(R), "on its expiry's own day: S5's join, then R-RUN").toEqual([TYPO_JOIN, TYPO_SUM]);
		expect(checkOn(R, '2026-12-02'), "the day after its expiry, which S5's join no longer asks: R-RUN alone").toEqual([TYPO_SUM]);
		setExceptions(R, [P1]);
		R.commit('its code corrected', [REGISTER_FILE]);
		expect(control(R), 'its code corrected').toEqual([]);
	});
});

describe("the model's scenarios of S5's join, R-RUN's count and the notes through the fake runner and real git: each --write and --fit through the command, its output committed and the check green after it, the register as each commit leaves it, and S5's join asked on the days its fixtures pass, an expiry's own day and the days after it (f8scen.py; S4, Design F §3, §5.3, §7, F:L334-344, L364-378, L390-394)", () => {
	it("TYPO join — p.ts's w through its data commit, and EXC-001 pinning it with its code one semicolon short: red at once by S5's join, since its file holds no such line, in the code's words with Design F's way out (fix its path or code), beside R-RUN's red, on the model's day and on its expiry's own day; a --write before the expiry is refused before its scan, the check red with both; its code fixed, as the red says, green (the model's TYPO, its join)", () => {
		const R = typoed('typojoin');
		expect([checkOn(R, '2026-11-18'), control(R)], "the model's day and its expiry's own day: S5's join, red at once, then R-RUN").toEqual([
			[TYPO_JOIN, TYPO_SUM],
			[TYPO_JOIN, TYPO_SUM]
		]);
		const asked: string[] = [];
		const spawn: Spawn = (args) => {
			asked.push(args.join(' '));
			throw new Error(`the --write started bun ${args.join(' ')}: it is refused before its scan`);
		};
		const o = commandOn(R, ['--write'], seamsAt(R, sweptAt('2026-11-25'), {}, { spawn }));
		expect([o.code, o.report?.reasons, asked], 'a --write before the expiry: refused before its scan, which never starts (neither the build nor the runner), the check red').toEqual([
			EXIT.REFUSED,
			[`the check is red, and a sweep records only a tree the check holds green: ${TYPO_JOIN}; ${TYPO_SUM}`],
			[]
		]);
		setExceptions(R, [P1]);
		R.commit('its code fixed, as the red says', [REGISTER_FILE]);
		expect(control(R), 'its code fixed').toEqual([]);
	});

	it("MOVED join — p.ts holds `export const keep = 1;` and w, EXC-001 pinning w until 2026-12-01; w moved to p2.ts after BASE-001: red at the move by S5's join, since p.ts holds no line of its code, in the code's words with Design F's way out (fix its path or code), R-RUN green, since BASE-001 found w; the entry following its line to p2.ts, as the red says, green (the model's MOVED, its join)", () => {
		const R = moved('movedjoin');
		expect(control(R), 'the pinned line moved to another file').toEqual([P1_JOIN]);
		setExceptions(R, [repinned(P1, { path: 'src/p2.ts' })]);
		R.commit('the entry follows its line, as the red says', [REGISTER_FILE]);
		expect(control(R), 'the entry follows its line').toEqual([]);
	});

	it("MOVED expiry — p.ts holds `export const keep = 1;` and w, EXC-001 pinning w until 2026-12-01; w moved to p2.ts after BASE-001, and the entry following it: held 1 while its term runs; the --write past its term lists EXC-001 at p2.ts, its whole pin, and by identity the moved finding is held no more: held 0, and w new once, at p2.ts (the model's MOVED, its expiry)", () => {
		const R = moved('movedexpiry');
		setExceptions(R, [repinned(P1, { path: 'src/p2.ts' })]);
		R.commit('the entry follows its line', [REGISTER_FILE]);
		const held = heldNow(R);
		const { folder, o } = writeCommitted(R, WRITE_AT);
		expect(
			recordFile<SweepRecord>(R, folder, 'sweep.json').expired.map((x) => [x.entry, x.path, x.code, x.named]),
			"the record's item, at the path the entry followed"
		).toEqual([['EXC-001', 'src/p2.ts', 'letw=0;//@S7', 1]]);
		expect([held, heldNow(R), newLines(o.said)], 'held 1 while its term ran; past it, held 0, and the moved finding new once').toEqual([{ [HELD_W]: 1 }, {}, ['new: S7 `letw=0;//@S7`: 1, at src/p2.ts:1']]);
	});

	it("E5-5 EXPFIXSTAY — p.ts's and q.ts's w, EXC-001 pinning p.ts's until 2026-12-01: the --write past its term expires it; p.ts's w fixed after that record, its entry left in the register as history: green the day after its expiry and on the sweep's day, since S5's join asks only an entry whose expiry has not passed and R-EXP lets an expired entry stay; on its expiry's own day, which the join still asks, its line gone is red (the model's E5-5 EXPFIXSTAY)", () => {
		const { R } = twoPins('expfixstay', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		writeCommitted(R, WRITE_AT);
		R.write('src/p.ts', LINE_W_FIXED);
		R.commit('the expired finding fixed; its entry left in the register as history', ['src/p.ts']);
		expect([checkOn(R, '2026-12-01'), checkOn(R, '2026-12-02'), checkOn(R, '2026-12-18')], "an expired entry whose line is gone: on its expiry's own day, the day after, and the sweep's day").toEqual([[P1_JOIN], [], []]);
	});

	it("B6-7 DAYJOIN — p.ts's and q.ts's w, EXC-001 pinning p.ts's until 2026-12-01; p.ts deleted after its term, before any --write: green on the day after its expiry, the clock's UTC day the CONTROL is given, since an entry past its expiry is not joined; on its expiry's own day, which the join still asks, its deleted file is red, out of the Sonar scope (the model's B6-7 DAYJOIN)", () => {
		const { R } = twoPins('dayjoin', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		R.git('rm', '-q', '--', 'src/p.ts');
		R.commitIndex('the pinned file deleted after its term, before any --write');
		expect([checkOn(R, '2026-12-01'), checkOn(R, '2026-12-02')], "its expiry's own day, and the day after").toEqual([['REGISTER: EXC-001: its pinned file src/p.ts is not in the Sonar scope'], []]);
	});

	it("B6-10 OVERPINSUM — p.ts, s.ts and r.ts each hold w; EXC-001 and EXC-002, under REG-D-901, each pin p.ts's one w until 2026-12-01: green, since R-RUN judges by identity and the two name 2 of the 3 BASE-001 found; the --write of 2026-11-25 records, and the check stays green, its report noting the two entries that together name more of w in p.ts than it found there, each of them named (the model's B6-10 OVERPINSUM)", () => {
		const { R } = twoPins('overpinsum', { 'src/p.ts': LINE_W, 'src/s.ts': LINE_W, 'src/r.ts': LINE_W }, [P1, pinEntry('EXC-002', 'src/p.ts', LINE_W, 1, '2026-12-01', { ruling: 'REG-D-901' })]);
		expect(control(R), "two running entries each pin p.ts's one line").toEqual([]);
		const { o } = writeCommitted(R, sweptAt('2026-11-25'));
		expect([o.code, o.report?.notes], 'the sweep records, and its report notes the two entries together').toEqual([
			EXIT.WRITTEN,
			['EXC-001+EXC-002 name 2 finding(s) of S7 `letw=0;//@S7` in src/p.ts together; this sweep found 1 there']
		]);
	});

	it("E6-3 PATHTWICE twin — p.ts's and r.ts's w, EXC-001 pinning p.ts's until 2026-12-01 and r.ts's never pinned: on pkg EXC-001 follows p.ts renamed to p2.ts, and each line's --write past its term lists it, pkg's at p2.ts and main's at p.ts; at the landing --fit is green, the entry one of the items the records list for its id; and N* counts the two listings twice, so r.ts's twin falls early (limit 13): held 0, never above the right count, 1 (the model's E6-3 PATHTWICE twin)", () => {
		const { R, reds, records } = pathTwice('pathtwicetwin', { 'src/p.ts': LINE_W, 'src/r.ts': LINE_W }, []);
		expect([reds, Object.fromEntries(expiredCount(records)), Object.fromEntries(nStar(records)), heldNow(R)], "at the landing: green; R-RUN's expired count 1 and N* 2; held 0").toEqual([[], { [HELD_W]: 1 }, { [HELD_W]: 2 }, {}]);
	});

	it("E6-3 PATHTWICE runningtwin — p.ts's and t.ts's w, EXC-001 pinning p.ts's until 2026-12-01 and EXC-003 t.ts's until 2027-06-01: on pkg EXC-001 follows p.ts renamed to p2.ts, and each line's --write past its term lists it, pkg's at p2.ts and main's at p.ts; at the landing --fit is green, since R-RUN's expired count takes each (entry, identity) once, 1, so the running EXC-003 fits in the 2 BASE-001 found and is never refused for the double listing; and w is held 0, N* counting the two listings twice, never above the right count, 1 (the model's E6-3 PATHTWICE runningtwin)", () => {
		const { R, reds, records } = pathTwice('pathtwicerunning', { 'src/p.ts': LINE_W, 'src/t.ts': LINE_W }, [pinEntry('EXC-003', 'src/t.ts', LINE_W, 1, '2027-06-01')]);
		expect([reds, Object.fromEntries(expiredCount(records)), Object.fromEntries(nStar(records)), heldNow(R)], "at the landing: green; R-RUN's expired count 1 and N* 2; held 0").toEqual([[], { [HELD_W]: 1 }, { [HELD_W]: 2 }, {}]);
	});

	it("E6-3 PATHTWICE alone — p.ts's w alone, pinned by EXC-001 until 2026-12-01: on pkg EXC-001 follows p.ts renamed to p2.ts, and each line's --write past its term lists it, pkg's at p2.ts and main's at p.ts; at the landing --fit is green, though N* (2) passes the 1 BASE-001 found, since R-RUN judges no identity a running entry does not name; and w is held 0, never below, the baseline listing no finding (the model's E6-3 PATHTWICE alone)", () => {
		const { R, reds, records } = pathTwice('pathtwicealone', { 'src/p.ts': LINE_W }, []);
		const baseline = JSON.parse(R.read(BASELINE_FILE) ?? 'null') as { readonly findings?: unknown } | null;
		expect([reds, Object.fromEntries(expiredCount(records)), Object.fromEntries(nStar(records)), heldNow(R), baseline?.findings], "at the landing: green; R-RUN's expired count 1 and N* 2; held 0, and the baseline's findings none").toEqual([
			[],
			{ [HELD_W]: 1 },
			{ [HELD_W]: 2 },
			{},
			[]
		]);
	});
});

// ── Step 11's part e: which versions each reader of the records reads (carry-step11e) ──────────────────────────────

/** A record folder's four files' paths, in the order git's status lists them (by bytes: README.md, results.json, run.json, sweep.json). */
const fourPaths = (folder: string): string[] => ['README.md', 'results.json', 'run.json', 'sweep.json'].map((n) => `${RECORDS_DIR}/${folder}/${n}`);

/** 6.2a's verdict (`strayWay`) on a folder of a fixture's checkout, through the production wrappers, over one reading of HEAD's records. */
function strayOf(R: JpwbRepo, folder: string): StrayVerdict | undefined {
	const port = gitPort(R.root);
	return strayWay(port, readHistory(port), folder);
}

/** A record's sweep.json committed into `folder` alone, with no run.json, results.json or README.md beside it. */
function committedAlone(R: JpwbRepo, folder: string, rec: SweepRecord, what: string): void {
	R.write(`${RECORDS_DIR}/${folder}/sweep.json`, recordJson(rec));
	R.commit(`${what}, its sweep.json committed alone`, [`${RECORDS_DIR}/${folder}`]);
}

/** A record folder removed with `git rm -r` and the index committed, as 2b says for a folder no proper version names or one no listed commit holds whole: its version stays in HEAD's history. */
function removedAs2bSays(R: JpwbRepo, folder: string, what: string): void {
	R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${folder}`);
	R.commitIndex(`${what}: the folder removed, as 2b says; its version stays in HEAD's history`);
}

/** The paths of a fixture's checkout that a merge left conflicted, from the JPWB root. */
function conflicted(R: JpwbRepo): string[] {
	return R.git('diff', '--name-only', '--relative', '--diff-filter=U')
		.split('\n')
		.filter((p) => p !== '');
}

/** The register's exceptions as the work tree holds them. */
function exceptionsNow(R: JpwbRepo): Entry[] {
	return (JSON.parse(R.read(REGISTER_FILE) ?? 'null') as { readonly exceptions: Entry[] }).exceptions;
}

describe("Step 11's part e: which versions each reader of the records reads, each side a case through the fake runner and real git — HEAD's tree's records or every version HEAD's history added, proper or not, whole at some commit or not, and every record's item or value or one record's alone (carry-step11e; S4, Design F §3, §4, §5.1, §5.2, §5.3, §6)", () => {
	it("§6.1 IMPROPER BEFORE — before any proper version, a version that is not proper is none (no evidence): p.ts's w, and a first record of its commit whose folder its date does not name, committed, then removed as 2b says: the check green, clause 1's, with no baseline and no BASE-001; --first writes, never refused as if a proper version existed; its output before the data commit is this tree's (6.2a: commit it, the data commit), never a second first record; the data commit green (F:L164-166, L248, L606-612, L634-641)", () => {
		const R = jpwbRepo('improperbefore');
		R.write('src/p.ts', LINE_W);
		const code = R.commit('code', ['src/p.ts']);
		const improper = sweepRecord('first', SWEPT_AT, { commit: code, found: foundIn({ 'src/p.ts': LINE_W }) });
		const misnamed = recordFolderName('2026-11-17', code);
		R.write(`${RECORDS_DIR}/${misnamed}/sweep.json`, recordJson(improper));
		R.commit('a first record whose folder its date does not name, so not proper, before any proper version', [`${RECORDS_DIR}/${misnamed}`]);
		expect(control(R), "in HEAD's tree: 2b, no proper version names it").toEqual([
			notProperOrWhole(misnamed, `its folder is ${misnamed}; its date and commit name it ${recordFolderName(improper.date, code)}`, NAMED_BY_NONE)
		]);
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${misnamed}`);
		R.commitIndex('the folder removed, as 2b says');
		expect(control(R), 'removed: green, as before any proper version').toEqual([]);
		const never: Spawn = (args) => {
			throw new Error(`a refused --write started bun ${args.join(' ')}`);
		};
		const write = commandOn(R, ['--write'], seamsAt(R, WRITE_AT, {}, { spawn: never }));
		expect([write.code, write.report?.reasons], '--write before any proper version: refused before its scan, HEAD\'s history holding no proper record (part 8a\'s reading of "when no version exists")').toEqual([
			EXIT.REFUSED,
			["--write is a later sweep, and HEAD's history holds no proper record: the first sweep is --first"]
		]);
		const o = firstOn(R, seamsAt(R, SWEPT_AT));
		expect([o.code, o.report.outcome], `--first writes, no proper version existing: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		const folder = recordOf(o);
		setBaselines(R, [base001(folder)]);
		expect(control(R), "--first's output before the data commit: this tree's, commit it (the data commit)").toEqual([
			...fourPaths(folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.commitData)),
			STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.none),
			STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.edit)
		]);
		R.commit('the data commit', [`${RECORDS_DIR}/${folder}`, BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
		expect(control(R), 'the data commit').toEqual([]);
	});

	it("§6.2a CASE 3 READS — 6.2a's case 3 reads every proper version HEAD's history holds, whether HEAD's tree holds its folder or not and whether or not a commit holds it whole: a probe's first record of HEAD, left untracked, is a second first record (delete the folder, never commit it), never the data commit's, while BASE-001's whole record is out of HEAD's tree, and while the only proper version is a first record's sweep.json committed alone, whole at no commit (F:L634-641)", () => {
		const { R, w } = dataCommitted('case3tree');
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${w.folder}`);
		R.commitIndex("BASE-001's record folder removed: its version stays in HEAD's history");
		const out = readHistory(gitPort(R.root));
		expect(
			[out.tree.has(w.folder), out.proper().map((v) => [v.folder, out.whole(v) !== undefined])],
			"BASE-001's record folder out of HEAD's tree; its version proper, and whole at a listed commit"
		).toEqual([false, [[w.folder, true]]]);
		const probe = wholeRecord('first', sweptAt('2026-11-19'), R.head(), XY_RESULTS);
		writeRecord(R, probe);
		expect(strayOf(R, probe.folder), "a probe's first record of HEAD, BASE-001's whole record out of the tree").toEqual({ kind: 'delete', words: STRAY_SAYS.secondFirst });
		const L = jpwbRepo('case3lone');
		L.write('src/a.ts', XY_SOURCE);
		const code = L.commit('code', ['src/a.ts']);
		const lone = wholeRecord('first', SWEPT_AT, code, XY_RESULTS);
		L.write(`${RECORDS_DIR}/${lone.folder}/sweep.json`, lone.files['sweep.json'] ?? '');
		L.commit("a first record's sweep.json committed alone, whole at no commit", [`${RECORDS_DIR}/${lone.folder}`]);
		const only = readHistory(gitPort(L.root));
		expect(
			only.proper().map((v) => [v.folder, only.whole(v)]),
			"the only proper version: the first record's sweep.json committed alone, whole at no listed commit"
		).toEqual([[lone.folder, undefined]]);
		const second = wholeRecord('first', sweptAt('2026-11-19'), L.head(), XY_RESULTS);
		writeRecord(L, second);
		expect(strayOf(L, second.folder), "a probe's first record of HEAD, the only proper version whole at no commit").toEqual({ kind: 'delete', words: STRAY_SAYS.secondFirst });
	});

	it("§6.2a CASE 1 READS — 6.2a's case 1 reads every version §6's query lists, whether or not a commit holds it whole and proper or not: a record folder HEAD's tree does not hold, put back in the work tree as the commit that added it holds it, is commit it (the sweep's or --fit's output), its sweep.json a second first record's committed alone, whole at no commit, and one of a schema this reader does not know (F:L629-633)", () => {
		const { R: L } = dataCommitted('case1lone');
		const lone = wholeRecord('first', sweptAt('2026-11-19'), L.head(), XY_RESULTS);
		L.write(`${RECORDS_DIR}/${lone.folder}/sweep.json`, lone.files['sweep.json'] ?? '');
		const alone = L.commit("a second first record's sweep.json committed alone, whole at no commit", [`${RECORDS_DIR}/${lone.folder}`]);
		L.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${lone.folder}`);
		L.commitIndex("its folder removed: its version stays in HEAD's history");
		const history = readHistory(gitPort(L.root));
		expect(
			[...history.versions.values()].filter((v) => v.folder === lone.folder).map((v) => [v.why, history.whole(v)]),
			"its version: a second first record's sweep.json committed alone, proper, and whole at no listed commit"
		).toEqual([[undefined, undefined]]);
		L.git('restore', `--source=${alone}`, '--staged', '--worktree', '--', `${RECORDS_DIR}/${lone.folder}`);
		expect(strayOf(L, lone.folder), 'put back as the commit that added it holds it: a version the query lists, whole at no commit').toEqual({ kind: 'commit', words: STRAY_SAYS.commitOutput });
		const { R: U } = dataCommitted('case1unknown');
		const unknown = 'sweep-2026-12-01-abcdef12';
		U.write(`${RECORDS_DIR}/${unknown}/sweep.json`, '{"schema": "jpwb-sonar-sweep/9"}\n');
		const added = U.commit('a version of a schema this reader does not know', [`${RECORDS_DIR}/${unknown}`]);
		U.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${unknown}`);
		U.commitIndex("its folder removed: its version stays in HEAD's history");
		expect(
			[...readHistory(gitPort(U.root)).versions.values()].filter((v) => v.folder === unknown).map((v) => v.why),
			'its version: of a schema this reader does not know'
		).toEqual(['a schema this reader does not know']);
		U.git('restore', `--source=${added}`, '--staged', '--worktree', '--', `${RECORDS_DIR}/${unknown}`);
		expect(strayOf(U, unknown), 'put back as the commit that added it holds it: a version the query lists, of a schema this reader does not know').toEqual({ kind: 'commit', words: STRAY_SAYS.commitOutput });
	});

	it("§5.2 WRITE LONE — --fit and a --write read every proper version, whether HEAD's tree holds its folder or not and whether or not a commit holds it whole, but for lastSweep and the page, HEAD's tree's (or the index's) records: p.ts's and q.ts's w, EXC-001 naming both until 2027-02-01; a proper record of 2027-02-18 that found w in p.ts alone and lists EXC-001 past its term, its sweep.json committed alone (whole at no commit): --fit puts nothing back and writes it into lastSweep and the page, 2b's red alone; removed as 6.2b says, and --fit: green, w held 0; the --write of 2027-01-18 takes the data commit's record, HEAD's tree's newest, as its previous one, holds w at 0 before and after it, so both of its w are new, notes nothing (EXC-001 is not running: a proper version lists it), and its baseline and page, committed, are green (F:L203-205, L264, L271, L309-312, L365, L390-394)", () => {
		const pinned = pinEntry('EXC-001', 'src/p.ts', LINE_W, 2, '2027-02-01');
		const { R, folder: first } = twoPins('writelone', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [pinned]);
		const lone = sweepRecord('write', sweptAt('2027-02-18'), { commit: R.head(), previous: first, found: foundIn({ 'src/p.ts': LINE_W }), expired: expiredOf(registerOf([pinned]), '2027-02-18') });
		const alone = recordFolderName(lone.date, lone.commit);
		committedAlone(R, alone, lone, 'a proper record whole at no commit');
		expect(fitThenCheck(R, 'the lone record in the tree'), "--fit puts nothing back (no listed commit holds it whole), its lastSweep and its page the index's records, the lone one among them: 2b's red alone").toEqual([
			notProperOrWhole(alone, 'its run.json is missing, or is not a JSON object', WHOLE_NOWHERE)
		]);
		removedAs2bSays(R, alone, 'the lone record');
		expect(fitThenCheck(R, 'the lone record removed'), "--fit's output committed: green, no folder asked back").toEqual([]);
		expect(heldNow(R), 'w held 0: the lone record found it in p.ts alone and expired EXC-001 naming 2').toEqual({});
		const { folder, o } = writeCommitted(R, WRITE_AFTER);
		expect([o.code, o.report?.newFindings, newLines(o.said), o.report?.notes, recordFile<SweepRecord>(R, folder, 'sweep.json').previous], "lastSweep the previous record; both of w new; no note").toEqual([
			EXIT.NEW_FINDINGS,
			2,
			['new: S7 `letw=0;//@S7`: 2, at src/p.ts:1, src/q.ts:1'],
			undefined,
			first
		]);
		expect(heldNow(R), 'w held 0 after it').toEqual({});
	});

	it("§5.2 WRITE IMPROPER — a version that is not proper is no evidence and no record of HEAD's tree to the check, to --fit or to a --write: p.ts's and q.ts's w, EXC-001 naming both until 2027-06-01; a record whose folder its date does not name (so not proper), which found w in p.ts alone and lists EXC-001 at named 2, committed: --fit puts nothing back and writes lastSweep and the page without it, 2b's red alone; removed as 2b says: green; --fit's output committed, green, w held 2, as BASE-001 found it; the --write of 2027-01-18 holds w at 2 before and after it, so neither of its w is new, and notes EXC-001, which only that version lists, so that it is running, naming 2 of the 1 it found in p.ts (F:L164-166, L205, L271, L312, L365, L390-393)", () => {
		const pinned = pinEntry('EXC-001', 'src/p.ts', LINE_W, 2, '2027-06-01');
		const { R } = twoPins('writeimproper', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [pinned]);
		const improper = sweepRecord('write', WRITE_AT, { commit: R.head(), found: foundIn({ 'src/p.ts': LINE_W }), expired: expiredOf(registerOf([pinned]), '2027-06-02') });
		const misnamed = recordFolderName(SWEPT_AT.slice(0, 10), improper.commit);
		committedAlone(R, misnamed, improper, 'a record whose folder its date does not name');
		expect(fitThenCheck(R, 'the record that is not proper, in the tree'), "--fit puts nothing back (no proper version names the folder), its lastSweep and its page without it: 2b's red alone").toEqual([
			notProperOrWhole(misnamed, `its folder is ${misnamed}; its date and commit name it ${recordFolderName(improper.date, improper.commit)}`, NAMED_BY_NONE)
		]);
		removedAs2bSays(R, misnamed, 'the record that is not proper');
		expect(control(R), 'removed: green').toEqual([]);
		expect(fitThenCheck(R, 'the record that is not proper removed'), "--fit's output committed: green").toEqual([]);
		expect(heldNow(R), 'w held 2, as BASE-001 found it').toEqual({ [HELD_W]: 2 });
		const { o } = writeCommitted(R, WRITE_AFTER);
		expect([o.code, o.report?.newFindings, newLines(o.said), o.report?.notes], 'neither of w new; EXC-001 noted, running').toEqual([
			EXIT.WRITTEN,
			0,
			[],
			['EXC-001 names 2 finding(s) of S7 `letw=0;//@S7` in src/p.ts; this sweep found 1 there']
		]);
		expect(heldNow(R), 'w held 2 after it').toEqual({ [HELD_W]: 2 });
	});

	it("§5.3 NOTES RUNNING — the notes' running entries are those no proper version lists in expired, the sweep's own record among them: p.ts's and q.ts's w, EXC-001 pinning p.ts's until 2026-12-01 and EXC-002 q.ts's until 2027-06-01; the --write of 2026-12-18 expires EXC-001, so EXC-002 runs alone, naming 1 of the 1 the new baseline holds: one w new, and no note (F:L365, L390-394)", () => {
		const { R } = twoPins('notesrunning', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1, pinEntry('EXC-002', 'src/q.ts', LINE_W, 1, '2027-06-01')]);
		const { folder, o } = writeCommitted(R, WRITE_AT);
		expect([recordFile<SweepRecord>(R, folder, 'sweep.json').expired.map((x) => x.entry), heldNow(R)], 'the --write of 2026-12-18 expires EXC-001; w held 1').toEqual([['EXC-001'], { [HELD_W]: 1 }]);
		expect([o.code, o.report?.newFindings, o.report?.notes], "EXC-001 expired by the sweep's own record: one w new, and no note").toEqual([EXIT.NEW_FINDINGS, 1, undefined]);
	});

	it("§6.7 R-EXP EARLIEST — R-EXP judges a pinned entry against the items of every proper version that lists its id, not the earliest record's alone: the model's PATHTWICE with its two --writes' days swapped, main's of 2026-12-17 listing P1 at p.ts and pkg's of 2026-12-18 at p2.ts, so that the register keeps the item of the later record, pkg's; at the landing --fit is green, the entry one of those items (F:L345-347; carry-step11e item 2)", () => {
		const { R, reds, records } = pathTwice('rexpearliest', { 'src/p.ts': LINE_W, 'src/r.ts': LINE_W }, [], { pkg: WRITE_AT, main: sweptAt('2026-12-17') });
		const listed = records.flatMap((r) => r.expired.map((x) => `${r.date} ${x.entry} ${x.path}`)).sort(byCodePoint);
		expect(listed, "two records list P1: main's, the earlier, at p.ts; pkg's, the later, at p2.ts").toEqual(['2026-12-17 EXC-001 src/p.ts', '2026-12-18 EXC-001 src/p2.ts']);
		expect(
			exceptionsNow(R).map((e) => `${e.id} ${e.pinned?.path ?? ''}`),
			"the register keeps pkg's item, the later record's"
		).toEqual(['EXC-001 src/p2.ts']);
		expect(reds, 'at the landing: green').toEqual([]);
	});

	it("§5.3 NEXT ID EVERY RECORD — --next-id reads the ids of every proper record, not one record's alone: a proper record listing EXC-009 in expired, then a later one listing EXC-004: it prints EXC-010 (F:L327: 'that any proper record lists in expired or in expiredMarked')", () => {
		const R = jpwbRepo('nextidevery');
		R.write('src/p.ts', LINE_W);
		R.write(REGISTER_FILE, `${JSON.stringify({ ...FIXTURE_REGISTER, exceptions: [pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2027-06-01')] }, null, '\t')}\n`);
		R.commit('code, and EXC-001', ['src/p.ts', REGISTER_FILE]);
		for (const [at, id] of [
			[WRITE_AT, 'EXC-009'],
			[WRITE_AFTER, 'EXC-004']
		] as const) {
			const rec = sweepRecord('write', at, { commit: R.head(), expired: [pinOfW(id, 'src/p.ts', 'REG-D-900', '2026-12-01')] });
			const folder = recordFolderName(rec.date, rec.commit);
			R.write(`${RECORDS_DIR}/${folder}/sweep.json`, recordJson(rec));
			R.commit(`a proper record listing ${id} in expired`, [`${RECORDS_DIR}/${folder}`]);
		}
		expect(nextIdSaid(R), "the earlier record's EXC-009, though the later one lists EXC-004").toEqual(prints('EXC-010'));
	});

	it("§6.7 R-RUN COUNT LARGEST — R-RUN's expired count takes each (entry, identity), and N* each item, at its largest named over every proper version, never one record's: p.ts's two w, which BASE-001 found, P1 pinning one of them until 2026-12-01, raised to 2 on b before its term; main's --write of 2026-12-17 expires it naming 1 and b's of 2026-12-18 naming 2; merged with main's register (P1 naming 1: one of the items, no more than its largest named), and --fit; the --write of 2027-01-18 lists it naming 1 again, so that the earliest record and the newest each name 1 and the largest is 2: w held 0; a new pin of w, EXC-002, is red, BASE-001's 2 less the records' 2 leaving no room; removed, as the red says, green (F:L170, L366-368; carry-step11e item 2 (d))", () => {
		const { R } = twoPins('rruncount', { 'src/p.ts': `${LINE_W}${LINE_W}` }, [P1]);
		R.git('checkout', '-q', '-b', 'b');
		setExceptions(R, [repinned(P1, { findings: 2 })]);
		R.commit('b: EXC-001 raised to 2 before its term', [REGISTER_FILE]);
		writeCommitted(R, WRITE_AT);
		R.git('checkout', '-q', 'main');
		writeCommitted(R, sweptAt('2026-12-17'));
		expect(R.tryGit('merge', '--no-edit', '-q', 'b').status, 'b merged into main: a conflict').toBe(1);
		expect(conflicted(R), 'the baseline and the page alone conflict').toEqual([OPERATIONS_PAGE, BASELINE_FILE]);
		R.git('checkout', 'HEAD', '--', REGISTER_FILE);
		R.git('checkout', '--ours', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.commit("b merged: the register main's (EXC-001 naming 1), the baseline and the page ours");
		expect(fitThenCheck(R, 'the landing'), 'at the landing: green').toEqual([]);
		writeCommitted(R, WRITE_AFTER);
		const records = readHistory(gitPort(R.root))
			.proper()
			.map((v) => v.rec);
		expect(
			records.flatMap((r) => r.expired.map((x) => `${r.date} ${x.entry} ${x.named}`)).sort(byCodePoint),
			"EXC-001 listed naming 1 (the earliest record), 2 and 1 (the newest)"
		).toEqual(['2026-12-17 EXC-001 1', '2026-12-18 EXC-001 2', '2027-01-18 EXC-001 1']);
		expect(
			[Object.fromEntries(expiredCount(records)), Object.fromEntries(nStar(records)), heldNow(R)],
			"R-RUN's expired count and N* of w each take EXC-001 at its largest named, 2: w held 0"
		).toEqual([{ [HELD_W]: 2 }, { [HELD_W]: 2 }, {}]);
		setExceptions(R, [P1, pinEntry('EXC-002', 'src/p.ts', LINE_W, 1, '2027-06-01', { ruling: 'REG-D-901' })]);
		R.commit('a new pin of w, EXC-002', [REGISTER_FILE]);
		expect(control(R), "a new pin of w: BASE-001's 2 less the records' 2, so at most 0 can be pinned").toEqual([rRunRed('S7', 'letw=0;//@S7', ['EXC-002'], 1, 2, 2, 0)]);
		setExceptions(R, [P1]);
		R.commit('EXC-002 removed, as the red says', [REGISTER_FILE]);
		expect(control(R), 'EXC-002 removed').toEqual([]);
	});

	it("§6.7 R-RUN FLOOR — R-RUN's room for an identity is what BASE-001 found of it less the records' expired count of it, never below 0, and an identity no running pin names is not judged (F:L364-372, E6-4): p.ts's w, which BASE-001 found once, pinned by EXC-001 on main and by EXC-002 in its place on b, each until 2026-12-01, each line's --write past the term expiring its own pin; merged, and --fit, the records' expired count of w is 2, above BASE-001's 1, and the check is green, no running pin naming w; a new pin of w, EXC-003, is red, so at most 0 can be pinned; removed, as the red says, green (carry-step11e item 3)", () => {
		const { R } = twoPins('rrunfloor', { 'src/p.ts': LINE_W }, [P1]);
		R.git('checkout', '-q', '-b', 'b');
		setExceptions(R, [pinEntry('EXC-002', 'src/p.ts', LINE_W, 1, '2026-12-01', { ruling: 'REG-D-901' })]);
		R.commit("b: EXC-002 pins p.ts's w in EXC-001's place", [REGISTER_FILE]);
		writeCommitted(R, sweptAt('2026-12-17'));
		R.git('checkout', '-q', 'main');
		writeCommitted(R, WRITE_AT);
		expect(R.tryGit('merge', '--no-edit', '-q', 'b').status, 'b merged into main: a conflict').toBe(1);
		expect(conflicted(R), "the baseline and the page alone conflict; the register merges as b has it").toEqual([OPERATIONS_PAGE, BASELINE_FILE]);
		R.git('checkout', '--ours', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.commit('b merged, the baseline and the page ours');
		const records = readHistory(gitPort(R.root))
			.proper()
			.map((v) => v.rec);
		expect(
			[records.flatMap((r) => r.expired.map((x) => x.entry)).sort(byCodePoint), Object.fromEntries(expiredCount(records))],
			"each line's record expires its own pin of w: the records' expired count of w is 2"
		).toEqual([['EXC-001', 'EXC-002'], { [HELD_W]: 2 }]);
		expect(fitThenCheck(R, 'the landing'), 'at the landing: green, no running pin naming w, so a double listing alone is never red (E6-4)').toEqual([]);
		expect(heldNow(R), "w held 0: two expiries of BASE-001's one finding, never below 0").toEqual({});
		const merged = exceptionsNow(R);
		expect(
			merged.map((e) => e.id),
			"the register as the merge left it: b's expired EXC-002"
		).toEqual(['EXC-002']);
		setExceptions(R, [...merged, pinEntry('EXC-003', 'src/p.ts', LINE_W, 1, '2027-06-01', { ruling: 'REG-D-901' })]);
		R.commit('a new pin of w, EXC-003', [REGISTER_FILE]);
		expect(control(R), "a new pin of w: BASE-001's 1 less the records' 2, never below 0, so at most 0 can be pinned").toEqual([rRunRed('S7', 'letw=0;//@S7', ['EXC-003'], 1, 1, 2, 0)]);
		setExceptions(R, merged);
		R.commit('EXC-003 removed, as the red says', [REGISTER_FILE]);
		expect(control(R), 'EXC-003 removed').toEqual([]);
	});

	it("§6.2b LISTED — 2b's listed test reads every version §6's query lists at the folder's path, whether or not a listed commit holds it whole: a write record whose run did not finish (its run.json's status failed), committed, is whole neither as HEAD's tree holds it nor at the commit that added it, so --fit puts nothing back and 2b is red, its way out git rm -r it and commit, then --fit; its run.json then written back whole and committed alone, a modification §6's query does not list, HEAD's tree holds the folder proper and whole, its sweep.json blob listed at that path, though no listed commit holds that version whole: green (F:L154-157, L575, L589-591, L688-690)", () => {
		const { R } = dataCommitted('listed2b');
		const later = wholeRecord('write', sweptAt('2026-11-19'), R.head(), XY_RESULTS);
		const run = JSON.parse(later.files['run.json'] ?? '{}') as Readonly<Record<string, unknown>>;
		writeRecord(R, { folder: later.folder, files: { ...later.files, 'run.json': recordJson({ ...run, status: 'failed' }) } });
		R.commit('a write record whose run did not finish, its four files committed', [`${RECORDS_DIR}/${later.folder}`]);
		expect(fitThenCheck(R, 'the record whose run did not finish'), "whole neither as HEAD's tree holds it nor at the commit that added it: --fit puts nothing back, 2b's red alone").toEqual([
			notProperOrWhole(later.folder, 'its run did not finish: its status is "failed"', WHOLE_NOWHERE)
		]);
		R.write(`${RECORDS_DIR}/${later.folder}/run.json`, later.files['run.json'] ?? '');
		R.commit('its run.json written back whole and committed alone, a modification', [`${RECORDS_DIR}/${later.folder}/run.json`]);
		const reading = readHistory(gitPort(R.root));
		expect(
			[...reading.versions.values()].filter((v) => v.folder === later.folder).map((v) => [v.blob === reading.tree.get(later.folder)?.get('sweep.json'), v.why, reading.whole(v)]),
			"its one version, the sweep.json blob HEAD's tree holds: proper, and whole at no listed commit (§6's query lists no modification)"
		).toEqual([[true, undefined, undefined]]);
		expect(control(R), "as HEAD's tree holds it, proper and whole, its sweep.json blob listed at that path: green").toEqual([]);
	});

	it("§6.2b TREE BY HAND — WHOLE's limb of the run's tree reaches 2b (Design F 8.2 §3, §6.2b; REG-D-223): a write record made by hand beside BASE-001's, whose run.json lists one uncommitted path at its run's end, committed, is whole neither as HEAD's tree holds it nor at the commit that added it, so --fit puts nothing back and 2b is red, naming that limb, its way out git rm -r it and commit, then --fit; so removed, the check is green, and its version stays evidence", () => {
		const { R } = dataCommitted('treebyhand');
		const later = wholeRecord('write', sweptAt('2026-11-19'), R.head(), XY_RESULTS);
		const run = JSON.parse(later.files['run.json'] ?? '{}') as Readonly<Record<string, unknown>>;
		writeRecord(R, { folder: later.folder, files: { ...later.files, 'run.json': recordJson({ ...run, tree: { head: later.rec.commit, uncommitted: ['src/a.ts'] } }) } });
		R.commit("a write record made by hand whose run's tree had an uncommitted path at its end, its four files committed", [`${RECORDS_DIR}/${later.folder}`]);
		expect(fitThenCheck(R, "the record whose run's tree was not its commit"), "whole neither as HEAD's tree holds it nor at the commit that added it: --fit puts nothing back, 2b's red alone").toEqual([
			notProperOrWhole(later.folder, "its run's tree had 1 uncommitted path(s) at its end", WHOLE_NOWHERE)
		]);
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${later.folder}`);
		R.commitIndex('the record removed, as 2b says');
		expect(fitThenCheck(R, 'the record removed'), 'removed and committed, then --fit: green').toEqual([]);
		expect(readHistory(gitPort(R.root)).proper().map((v) => v.folder), 'its version stays evidence, proper').toContain(later.folder);
	});

	it("§5.2 WRITE LISTED — a --write reads HEAD's tree's records for its previous record and for the page it writes, whether or not a listed commit holds their versions whole: p.ts's w; the --write of 2026-12-18, its output committed with its run.json's status failed, is 2b's red alone, its way out git rm -r it and commit, then --fit; its run.json then written back whole and committed alone, a modification §6's query does not list, HEAD's tree holds that record proper and whole while no listed commit holds its version whole, and the check is green; the --write of 2027-01-18 takes that record, lastSweep, as its previous one, and its output committed, the page holding that record's cycle line, is green (F:L205, L264, L282-283, L589-591, L718-719)", () => {
		const { R } = started('writelisted', { 'src/p.ts': LINE_W });
		const o = commandOn(R, ['--write'], seamsAt(R, WRITE_AT));
		expect(o.report?.outcome, `--write writes: ${o.refused}`).toBe('written');
		const folder = reportedFolder(o);
		const runPath = `${RECORDS_DIR}/${folder}/run.json`;
		const finished = R.read(runPath) ?? '';
		R.write(runPath, recordJson({ ...(JSON.parse(finished) as Readonly<Record<string, unknown>>), status: 'failed' }));
		R.commit("the --write's output committed, its run.json's status failed", [`${RECORDS_DIR}/${folder}`, BASELINE_FILE, OPERATIONS_PAGE]);
		expect(control(R), "whole neither as HEAD's tree holds it nor at the commit that added it: 2b's red alone").toEqual([notProperOrWhole(folder, 'its run did not finish: its status is "failed"', WHOLE_NOWHERE)]);
		R.write(runPath, finished);
		R.commit('its run.json written back whole and committed alone, a modification', [runPath]);
		const reading = readHistory(gitPort(R.root));
		expect(
			[...reading.versions.values()].filter((v) => v.folder === folder).map((v) => [v.blob === reading.tree.get(folder)?.get('sweep.json'), v.why, reading.whole(v)]),
			"its one version, the sweep.json blob HEAD's tree holds: proper, and whole at no listed commit (§6's query lists no modification)"
		).toEqual([[true, undefined, undefined]]);
		expect(control(R), "as HEAD's tree holds it, proper and whole, its sweep.json blob listed at that path: green").toEqual([]);
		const next = writeCommitted(R, WRITE_AFTER);
		expect(recordFile<SweepRecord>(R, next.folder, 'sweep.json').previous, "the --write's previous record: lastSweep, the newest record of HEAD's tree, though no listed commit holds its version whole").toBe(folder);
	});

	it("§5.3 NOTES CLOCK — the notes' running entries are those no proper version lists in expired, the sweep's own record among them, whatever the records' order by startedAt: p.ts's and q.ts's w, EXC-002 pinning q.ts's until 2027-06-01; the --write of 2027-01-18 expires nothing; EXC-001 then pins p.ts's until 2026-12-01, its term already past (as E5-3 TYPOEXPIRY types one), green; a --write whose clock runs behind that record's (2026-12-18; limit 7, wrong clocks), its previous record that newer one, expires EXC-001, so EXC-002 runs alone, naming 1 of the 1 the new baseline holds: one w new, and no note, though the newest record by startedAt lists no id (F:L365, L390-394, L827-828; carry-step11e item 2 (d))", () => {
		const q2 = pinEntry('EXC-002', 'src/q.ts', LINE_W, 1, '2027-06-01');
		const { R } = twoPins('notesclock', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [q2]);
		const ahead = writeCommitted(R, WRITE_AFTER);
		const newest = recordFile<SweepRecord>(R, ahead.folder, 'sweep.json');
		expect([newest.startedAt, newest.expired], 'the --write of 2027-01-18 expires nothing').toEqual([WRITE_AFTER, []]);
		setExceptions(R, [P1, q2]);
		R.commit("EXC-001 pins p.ts's w, its term already past", [REGISTER_FILE]);
		expect(control(R), 'EXC-001 beside EXC-002: green').toEqual([]);
		const { folder, o } = writeCommitted(R, WRITE_AT);
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		expect(
			[rec.startedAt, rec.previous, rec.expired.map((x) => x.entry), heldNow(R)],
			"the --write of 2026-12-18, behind the newest record: its previous record that one (lastSweep), EXC-001 expired, w held 1"
		).toEqual([WRITE_AT, ahead.folder, ['EXC-001'], { [HELD_W]: 1 }]);
		expect([o.code, o.report?.newFindings, o.report?.notes], "EXC-001 expired by the sweep's own record, which is not the newest: one w new, and no note").toEqual([EXIT.NEW_FINDINGS, 1, undefined]);
	});

	it("§5.2 SAME BYTES EVERY RECORD — the unchanged-bytes report's new expiries are the items no other proper version lists, every record's, not one record's alone: p.ts's and q.ts's w, EXC-001 pinning p.ts's until 2026-12-01; the --write of 2026-12-18 expires it; EXC-001 removed, green (an expired entry may go), and the --write of 2027-01-18 lists nothing; EXC-001 put back as the record of 2026-12-18 gives it, green, w held 1; the --write of 2027-02-18, the engine no longer reporting q.ts's w while q.ts's bytes stay the same, lists EXC-001's item again, which it does not newly expire, since the record of 2026-12-18 lists it: w, held 0 after it, falls by 1 from its previous record, the one of 2027-01-18, whose places of w are all in files whose bytes did not change, so the fall is reported apart, and one w is new (F:L271-275, L345-348, L397; carry-step11f item 1)", () => {
		const { R } = twoPins('sameevery', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		const expiring = writeCommitted(R, WRITE_AT);
		const item = recordFile<SweepRecord>(R, expiring.folder, 'sweep.json').expired;
		expect(
			item.map((x) => x.entry),
			'the --write of 2026-12-18 expires EXC-001'
		).toEqual(['EXC-001']);
		setExceptions(R, []);
		R.commit('EXC-001 removed: an expired entry may go', [REGISTER_FILE]);
		expect(control(R), 'EXC-001 removed: green').toEqual([]);
		const between = writeCommitted(R, WRITE_AFTER);
		expect(recordFile<SweepRecord>(R, between.folder, 'sweep.json').expired, 'the --write of 2027-01-18 lists nothing').toEqual([]);
		setExceptions(R, [P1]);
		R.commit('EXC-001 put back as the record of 2026-12-18 gives it', [REGISTER_FILE]);
		expect([control(R), heldNow(R)], 'EXC-001 put back as its record gives it: green, w held 1').toEqual([[], { [HELD_W]: 1 }]);
		const { folder, o } = writeCommitted(R, sweptAt('2027-02-18'), { flaky: ['src/q.ts'] });
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		const qBytes = (at: string): string | undefined => recordFile<Readonly<Record<string, { readonly sha256?: string }>>>(R, at, 'results.json')['src/q.ts']?.sha256;
		expect(
			[rec.found.flatMap((e) => e.at.map((a) => `${a.path}:${a.line}`)), qBytes(folder) === qBytes(between.folder), rec.expired, rec.previous, rec.outcome.fallen, heldNow(R)],
			"the --write of 2027-02-18: w found in p.ts alone, q.ts's bytes its previous record's, EXC-001's item listed again, its previous record the one of 2027-01-18, one w fallen, w held 0"
		).toEqual([['src/p.ts:1'], true, item, between.folder, 1, {}]);
		expect(
			[o.code, o.report?.newFindings, o.said.split('\n').filter((line) => line.startsWith('fallen apart: '))],
			"w's fall reported apart: this sweep does not newly expire EXC-001's item, which the record of 2026-12-18 lists; and one w new"
		).toEqual([EXIT.NEW_FINDINGS, 1, ['fallen apart: S7 `letw=0;//@S7`: 1: the bytes of src/p.ts, src/q.ts did not change, so another file or the build changed, not these']]);
	});

	it("§6.1 ANY PROPER VERSION — clause 1's branch, --first's refusal, 6.2a's case 3 and --fit's baseline each ask whether some proper version exists among every version HEAD's history added, not of the newest version alone or the earliest's: p.ts's w; a first record whose folder its date does not name (so not proper) committed, then removed as 2b says; --first, and the data commit; a write record whose folder its date does not name committed, then removed as 2b says, so that the newest and the earliest versions are not proper and BASE-001's between them is; the check green, by clauses F-8 to 7; --first refused, HEAD's history holding a proper record; a probe's first record of HEAD, left untracked, a second first record (delete the folder, never commit it); and, the baseline deleted from the work tree, --fit writes it again: its output committed, green (F:L164-166, L248, L312, L606-612, L634-636; carry-step11f item 2)", () => {
		const R = jpwbRepo('anyproper');
		R.write('src/p.ts', LINE_W);
		const code = R.commit('code', ['src/p.ts']);
		const early = sweepRecord('first', SWEPT_AT, { commit: code, found: foundIn({ 'src/p.ts': LINE_W }) });
		const earliest = recordFolderName('2026-11-17', code);
		committedAlone(R, earliest, early, 'a first record whose folder its date does not name');
		removedAs2bSays(R, earliest, 'the first record that is not proper');
		const first = firstOn(R, seamsAt(R, SWEPT_AT));
		expect([first.code, first.report.outcome], `--first writes, no proper version existing: ${first.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		const base = recordOf(first);
		setBaselines(R, [base001(base)]);
		R.commit('the data commit', [`${RECORDS_DIR}/${base}`, BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
		const late = sweepRecord('write', WRITE_AT, { commit: R.head(), previous: base, found: foundIn({ 'src/p.ts': LINE_W }) });
		const newest = recordFolderName(SWEPT_AT.slice(0, 10), late.commit);
		committedAlone(R, newest, late, 'a write record whose folder its date does not name');
		removedAs2bSays(R, newest, 'the write record that is not proper');
		const reading = readHistory(gitPort(R.root));
		expect(
			[...reading.versions.values()].map((v) => [v.folder, v.why === undefined]),
			"the versions, newest first: the newest and the earliest not proper, BASE-001's between them proper"
		).toEqual([
			[newest, false],
			[base, true],
			[earliest, false]
		]);
		expect(control(R), 'the check green, by clauses F-8 to 7: a proper version exists').toEqual([]);
		const never: Spawn = (args) => {
			throw new Error(`a refused --first started bun ${args.join(' ')}`);
		};
		const again = commandOn(R, ['--first'], seamsAt(R, sweptAt('2026-11-20'), {}, { spawn: never }));
		expect([again.code, again.report?.reasons], "--first refused before its scan: HEAD's history holds a proper record").toEqual([
			EXIT.REFUSED,
			[`--first is the first sweep, and HEAD's history holds a proper record already (${base}): a later sweep is --write`]
		]);
		const probe = wholeRecord('first', sweptAt('2026-11-19'), R.head(), XY_RESULTS);
		writeRecord(R, probe);
		expect(strayOf(R, probe.folder), "a probe's first record of HEAD, left untracked: a second first record").toEqual({ kind: 'delete', words: STRAY_SAYS.secondFirst });
		rmSync(join(R.root, RECORDS_DIR, probe.folder), { recursive: true, maxRetries: 5 });
		rmSync(join(R.root, BASELINE_FILE));
		expect(fitThenCheck(R, 'the baseline deleted from the work tree'), '--fit writes the baseline again, a proper version existing: its output committed, green').toEqual([]);
	});

	it("§6.2b VERSIONS LISTED — 2b's listed test reads every version §6's query lists at the folder's path, not the folder's newest version alone or its earliest: p.ts's w; the --write of 2026-12-18, committed; its folder removed, then its four files added again, its sweep.json's startedAt half an hour later: two proper, whole versions of that folder, HEAD's tree holding the newer, and the check green; the first version's sweep.json then put back in HEAD's tree, a modification §6's query does not list: HEAD's tree holds the earlier version, listed at that path, and the check is green (F:L135-137, L688-690; carry-step11f item 2)", () => {
		const { R } = started('versionslisted', { 'src/p.ts': LINE_W });
		const { folder } = writeCommitted(R, WRITE_AT);
		const added = R.head();
		const files = Object.fromEntries(['README.md', 'results.json', 'run.json', 'sweep.json'].map((n) => [n, R.read(`${RECORDS_DIR}/${folder}/${n}`) ?? '']));
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${folder}`);
		R.commitIndex("the record's folder removed");
		const later = { ...(JSON.parse(files['sweep.json'] ?? '{}') as SweepRecord), startedAt: sweptAt('2026-12-18', '09:30:00') };
		writeRecord(R, { folder, files: { ...files, 'sweep.json': recordJson(later) } });
		R.commit("the record's four files added again, its sweep.json a second version", [`${RECORDS_DIR}/${folder}`]);
		const versions = (): unknown[] => {
			const reading = readHistory(gitPort(R.root));
			return [...reading.versions.values()].filter((v) => v.folder === folder).map((v) => [v.why, reading.whole(v) !== undefined, v.blob === reading.tree.get(folder)?.get('sweep.json')]);
		};
		expect([versions(), control(R)], "two proper, whole versions of the folder, the newer first, HEAD's tree holding the newer: green").toEqual([
			[
				[undefined, true, true],
				[undefined, true, false]
			],
			[]
		]);
		R.git('checkout', added, '--', `${RECORDS_DIR}/${folder}/sweep.json`);
		R.commit("the first version's sweep.json put back in HEAD's tree, a modification", [`${RECORDS_DIR}/${folder}/sweep.json`]);
		expect([versions(), control(R)], "the same two versions, HEAD's tree holding the earlier, listed at that path: green").toEqual([
			[
				[undefined, true, false],
				[undefined, true, true]
			],
			[]
		]);
	});

	it("§6.2b VERSIONS WAY — 2b's way out and --fit's repair read every version of the folder and every listed commit that adds a file of it, not the newest alone or the earliest: XY's data commit; a write record's sweep.json whose date is not its startedAt's day (not proper) committed alone: 2b, no proper version names it; removed, then that record whole, with the baseline and the page, committed, green; its run.json's status then edited to failed and committed: 2b, a listed commit holds its proper version whole, --fit puts it back; --fit, before its commit, is its repair: commit it (--fit's output), 2b's red standing beside it until it is committed; committed, green; its folder removed and its four files added again, its sweep.json's startedAt the next day (not proper), committed: 2b, a listed commit holds an earlier proper version whole, --fit puts it back, with RECORDS STAY's, the lastSweep block's, the baseline's and the page's reds beside it; --fit, before its commit, is its repair: commit it (--fit's output); committed, green (F:L135-137, L309-311, L673-675, L690-697, L706-707, L715-719, L747-749; carry-step11f item 2)", () => {
		const { R, w: base } = dataCommitted('versionsway');
		const rec = wholeRecord('write', WRITE_AT, R.head(), XY_RESULTS);
		const path = (name: string): string => `${RECORDS_DIR}/${rec.folder}/${name}`;
		const nextDay = (time: string): SweepRecord => ({ ...rec.rec, startedAt: sweptAt('2026-12-19', time) });
		const dayWhy = 'its date 2026-12-18 is not the UTC day of its startedAt, 2026-12-19';
		const failedWhy = 'its run did not finish: its status is "failed"';
		committedAlone(R, rec.folder, nextDay('09:00:00'), 'a write record whose date is not its startedAt day');
		expect(control(R), 'not proper, the only version of the folder: no proper version names it').toEqual([notProperOrWhole(rec.folder, dayWhy, NAMED_BY_NONE)]);
		removedAs2bSays(R, rec.folder, 'the write record that is not proper');
		writeRecord(R, rec);
		writeDerived(R, [base, rec]);
		const whole = R.commit('the write record, whole, with the baseline and the page', [`${RECORDS_DIR}/${rec.folder}`, BASELINE_FILE, OPERATIONS_PAGE]);
		expect(control(R), 'the write record committed whole: green').toEqual([]);
		const run = JSON.parse(rec.files['run.json'] ?? '{}') as Readonly<Record<string, unknown>>;
		R.write(path('run.json'), recordJson({ ...run, status: 'failed' }));
		R.commit("its run.json's status edited to failed", [path('run.json')]);
		expect(control(R), "not whole as HEAD's tree holds it: a listed commit holds its proper version whole, --fit puts it back").toEqual([notProperOrWhole(rec.folder, failedWhy, WHOLE_SOMEWHERE)]);
		expect(fitOn(R).code, '--fit writes, the run.json edited').toBe(EXIT.WRITTEN);
		expect(control(R), "--fit's repair, before its commit: the index's folder as a listed commit holds it whole, 2b's red standing beside it until it is committed").toEqual([
			STRAY_SAYS.uncommitted(path('run.json'), STRAY_SAYS.fitOutput),
			notProperOrWhole(rec.folder, failedWhy, WHOLE_SOMEWHERE)
		]);
		R.commitIndex("--fit's repair");
		expect(control(R), "--fit's repair of the run.json committed: green").toEqual([]);
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${rec.folder}`);
		R.commitIndex("the write record's folder removed");
		writeRecord(R, { folder: rec.folder, files: { ...rec.files, 'sweep.json': recordJson(nextDay('10:00:00')) } });
		R.commit('its four files added again, its sweep.json of the next day', [`${RECORDS_DIR}/${rec.folder}`]);
		const nextDayReds = [
			notProperOrWhole(rec.folder, dayWhy, WHOLE_SOMEWHERE),
			recordsStay(rec.folder, whole),
			blockNotGiven('lastSweep', base.folder),
			textNotGiven("its lastSweep block is not the records'"),
			PAGE_LINES
		];
		expect(control(R), "not proper, the newest version of the folder: a listed commit holds an earlier proper version whole, --fit puts it back, with RECORDS STAY's, the lastSweep block's, the baseline's and the page's reds beside it").toEqual(nextDayReds);
		expect(fitOn(R).code, '--fit writes, the sweep.json of the next day').toBe(EXIT.WRITTEN);
		expect(control(R), "--fit's repair, before its commit: the index's folder as an earlier listed commit holds it whole, the five reds standing beside it until it is committed").toEqual([
			STRAY_SAYS.uncommitted(path('sweep.json'), STRAY_SAYS.fitOutput),
			...nextDayReds
		]);
		R.commitIndex("--fit's repair");
		expect(control(R), "--fit's repair of the sweep.json committed: green").toEqual([]);
	});

	it("§6.2a CASE 1 EVERY VERSION — 6.2a's case 1 reads every version §6's query lists at the folder's path, not the folder's newest version alone or its earliest: XY's data commit; BASE-001's record folder removed, then its sweep.json alone added again with its startedAt half an hour later (a second proper version of that folder, whole at no commit), then removed again: put back in the work tree as the data commit holds it, it is commit it (the sweep's or --fit's output), and so it is put back as the later commit holds it, never a second first record to delete (F:L629-636; carry-step11f item 2)", () => {
		const { R, data, w } = dataCommitted('case1every');
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${w.folder}`);
		R.commitIndex("BASE-001's record folder removed");
		committedAlone(R, w.folder, { ...w.rec, startedAt: sweptAt('2026-11-18', '09:30:00') }, "BASE-001's sweep.json, half an hour later");
		const alone = R.head();
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${w.folder}`);
		R.commitIndex('the later sweep.json removed');
		const reading = readHistory(gitPort(R.root));
		expect(
			[reading.tree.has(w.folder), [...reading.versions.values()].filter((v) => v.folder === w.folder).map((v) => [v.why, reading.whole(v)])],
			"HEAD's tree holds no folder of that name; its two proper versions, the later whole at no commit, the earlier at the data commit"
		).toEqual([
			false,
			[
				[undefined, undefined],
				[undefined, data]
			]
		]);
		const putBack = (source: string): StrayVerdict | undefined => {
			R.git('restore', `--source=${source}`, '--staged', '--worktree', '--', `${RECORDS_DIR}/${w.folder}`);
			const verdict = strayOf(R, w.folder);
			R.git('rm', '-r', '-q', '-f', '--', `${RECORDS_DIR}/${w.folder}`);
			return verdict;
		};
		expect([putBack(data), putBack(alone)], 'put back as the data commit holds it, and as the later commit holds it: a version the query lists at that path, each').toEqual([
			{ kind: 'commit', words: STRAY_SAYS.commitOutput },
			{ kind: 'commit', words: STRAY_SAYS.commitOutput }
		]);
	});

	it("§6.1 PENDING EVERY FOLDER — clause 1 says nothing while 6.2a holds this tree's uncommitted proper first record, asked of every uncommitted record folder, not of the first 6.2a meets alone or the last: p.ts's w committed; --first with no commit, and BASE-001 written into the register naming its record; beside it an uncommitted record folder whose sweep.json is not proper, named before the record's folder, then after it: clause 1 silent both times, 6.2a naming the record's files commit it (the data commit) and the other's commit it (the sweep's or --fit's output), and the baseline and the page as the data commit's; then the data commit, green (F:L606-610, L629-663; carry-step11f item 2)", () => {
		const R = jpwbRepo('pendingevery');
		R.write('src/p.ts', LINE_W);
		R.commit('code', ['src/p.ts']);
		const o = firstOn(R, seamsAt(R, SWEPT_AT));
		expect([o.code, o.report.outcome], `--first writes: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		const folder = recordOf(o);
		setBaselines(R, [base001(folder)]);
		const beside = (other: string): string[] => {
			R.write(`${RECORDS_DIR}/${other}/sweep.json`, '{}\n');
			const reds = control(R);
			rmSync(join(R.root, RECORDS_DIR, other), { recursive: true, maxRetries: 5 });
			return reds;
		};
		const pending = (other: string): string[] => {
			const record = fourPaths(folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.commitData));
			const improper = STRAY_SAYS.uncommitted(`${RECORDS_DIR}/${other}/sweep.json`, STRAY_SAYS.commitOutput);
			const files = byCodePoint(other, folder) < 0 ? [improper, ...record] : [...record, improper];
			return [...files, STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.none), STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.edit)];
		};
		const before = 'sweep-2026-11-17-abcdef12';
		const after = 'sweep-2026-11-19-abcdef12';
		expect([beside(before), beside(after)], "the record not yet committed, beside another uncommitted record folder named before it, then after it: clause 1 silent both times").toEqual([pending(before), pending(after)]);
		R.commit('the data commit', [`${RECORDS_DIR}/${folder}`, BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
		expect(control(R), 'the data commit').toEqual([]);
	});

	it("§6.2a BESIDE EVERY VERDICT — what the baseline's and the page's reds stand beside is read from every folder 6.2a judges, not the first it meets alone or the last: XY's data commit, its baseline and its page edited; another line's sweep, a write record of that line's commit, named before a probe's second first record of the data commit's code, then after it: each folder's files red with its own way out, the other line's sweep's (commit it on its swept commit, never here) and the second first record's (delete the folder, never commit it), and, beside a stray to delete both times, the baseline's and the page's reds say a stray record's output (F:L634-635, L653-659, L664-666; carry-step11f item 2)", () => {
		const { R, code } = dataCommitted('besideevery');
		const baseline = JSON.parse(R.read(BASELINE_FILE) ?? 'null') as Readonly<Record<string, unknown>>;
		R.write(BASELINE_FILE, `${JSON.stringify({ ...baseline, findings: [] }, null, '\t')}\n`);
		R.write(OPERATIONS_PAGE, (R.read(OPERATIONS_PAGE) ?? '').replace('the first engine baseline, BASE-001', 'a stray line'));
		R.git('checkout', '-q', '-b', 'work');
		R.write('src/a.ts', 'const x = 1;\n');
		const fx = R.commit('work fixes y', ['src/a.ts']);
		R.git('checkout', '-q', 'main');
		const probe = wholeRecord('first', sweptAt('2026-11-17'), code, XY_RESULTS);
		const beside = (at: string): string[] => {
			const there = wholeRecord('write', at, fx, XY_RESULTS);
			writeRecord(R, probe);
			writeRecord(R, there);
			const reds = control(R);
			for (const f of [probe.folder, there.folder]) rmSync(join(R.root, RECORDS_DIR, f), { recursive: true, maxRetries: 5 });
			return reds;
		};
		const besideReds = (at: string): string[] => {
			const folder = wholeRecord('write', at, fx, XY_RESULTS).folder;
			const other = fourPaths(folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.otherLine(short(fx), 'refs/heads/work')));
			const second = fourPaths(probe.folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.secondFirst));
			return [
				...(byCodePoint(folder, probe.folder) < 0 ? [...other, ...second] : [...second, ...other]),
				STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.stray),
				STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.stray),
				textNotGiven('S1 `constx=1;`: the file holds 0, the records give 1'),
				PAGE_LINES
			];
		};
		expect([beside(sweptAt('2026-11-16')), beside(sweptAt('2026-11-18'))], "another line's sweep named before the probe's, then after it: each folder's files with its own way out, and beside a stray to delete both times").toEqual([
			besideReds(sweptAt('2026-11-16')),
			besideReds(sweptAt('2026-11-18'))
		]);
	});

	it("§6.2a CASE 7 EVERY ADDITION — 6.2a's case 7 reads every commit of a local ref that adds the folder's sweep.json at its path, not the newest alone or the earliest: p.ts's w; on a side line, its fix and its --write committed, then that record's folder removed and its four files added again, its sweep.json's startedAt half an hour later; on main, git cherry-pick -n of the fix and the first sweep's commit, and then of the fix, both sweeps' commits and the removal between them: staged by git both times, commit it (F:L651-652; R21; carry-step11f item 2)", () => {
		const { R } = started('case7every', { 'src/p.ts': LINE_W });
		R.git('checkout', '-q', '-b', 'side');
		R.write('src/p.ts', LINE_W_FIXED);
		const fix = R.commit('side fixes w', ['src/p.ts']);
		const { folder } = writeCommitted(R, WRITE_AT);
		const sweep = R.head();
		const files = Object.fromEntries(['README.md', 'results.json', 'run.json', 'sweep.json'].map((n) => [n, R.read(`${RECORDS_DIR}/${folder}/${n}`) ?? '']));
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${folder}`);
		const removal = R.commitIndex("side: the record's folder removed");
		const later = { ...(JSON.parse(files['sweep.json'] ?? '{}') as SweepRecord), startedAt: sweptAt('2026-12-18', '09:30:00') };
		writeRecord(R, { folder, files: { ...files, 'sweep.json': recordJson(later) } });
		const again = R.commit("side: the record's four files added again, its sweep.json a second version", [`${RECORDS_DIR}/${folder}`]);
		R.git('checkout', '-q', 'main');
		const picked = (...commits: string[]): StrayVerdict | undefined => {
			R.git('cherry-pick', '-n', ...commits);
			const verdict = strayOf(R, folder);
			R.git('reset', '-q', '--hard', 'HEAD');
			return verdict;
		};
		expect([picked(fix, sweep), picked(fix, sweep, removal, again)], 'git cherry-pick -n: the folder staged by git, its sweep.json blob one a commit of a local ref adds at that path, the earlier, then the later').toEqual([
			{ kind: 'commit', words: STRAY_SAYS.commitStaged },
			{ kind: 'commit', words: STRAY_SAYS.commitStaged }
		]);
	});
});

// ── The reused number (S4; Design F 8.4 §5.3, O1 in the option's words) ─────────────────────────────────────────────

/** A decision register holding a heading for each of `ids`, in that order, each with one live Status (a fixture: the reused-number check reads which headings it holds). */
function rulingsHolding(...ids: readonly string[]): string {
	return ['# A decision register (a fixture)', '', '## Rulings', '', ...ids.flatMap((id) => [`### ${id} — SPONSOR RULING: a fixture ruling`, '', '**Status:** RULED.', '', `${id}'s words.`, '']), ''].join('\n');
}

/** The marked entry EXC-005 of src/m.ts until 2027-06-01, approved by `ruling`: the CONTROL reads S5's form and its pinned join alone, so no marker is needed. */
const reusedEntry = (ruling: string): Entry => markedEntry('EXC-005', 'src/m.ts', '2027-06-01', ruling);

/** The reused-number red (Design F 8.4 §5.3), REGISTER:, for `id`, which left the register at the commit `at` while the decision register held `ruling`. */
const reusedRed = (id: string, at: string, ruling: string): string =>
	`REGISTER: ${id} left the register at ${short(at)}, and its ruling ${ruling} was filed by then: a reused number needs a new ruling: cite a ruling filed after it left that approves its line, or take --next-id's id under a ruling that approves it`;

/** The reused-number red where the decision register cannot be read at the commit `at` where `id` left. */
const reusedUnread = (id: string, at: string): string =>
	`REGISTER: ${id} left the register at ${short(at)}, where the decision register cannot be read: a reused number needs a new ruling: take --next-id's id under a ruling that approves it`;

/** A fixture whose register held EXC-005 under REG-D-990, the ruling filed with it, then lost it: the commit where it left. */
function leftOnce(name: string): { readonly R: JpwbRepo; readonly left: string } {
	const R = jpwbRepo(name);
	R.write('src/m.ts', 'let m = 0;\n');
	R.write(RULINGS_FILE, rulingsHolding('REG-D-990'));
	setExceptions(R, [reusedEntry('REG-D-990')]);
	R.commit('EXC-005 under REG-D-990, the ruling filed with it', ['src/m.ts', RULINGS_FILE, REGISTER_FILE]);
	expect(control(R), 'held under the ruling filed with it: green').toEqual([]);
	setExceptions(R, []);
	const left = R.commit('EXC-005 removed', [REGISTER_FILE]);
	expect(control(R), 'removed: green').toEqual([]);
	return { R, left };
}

describe("the reused number: an id that has left the register is red when it is held again, until it cites a ruling filed after it left that approves its line (S4; Design F 8.4 §5.3, O1 in the option's words; the sponsor's ruling of 2026-12-11)", () => {
	it("8.4 REUSED — EXC-005 held under REG-D-990, removed, then held again under REG-D-990: red, naming the commit where it left and the ruling the decision register held there; REG-D-991 filed after, the entry still citing REG-D-990: red alike; under REG-D-991: green (the round trip)", () => {
		const { R, left } = leftOnce('reused');
		setExceptions(R, [reusedEntry('REG-D-990')]);
		R.commit('EXC-005 held again under REG-D-990', [REGISTER_FILE]);
		expect(control(R), 'held again under the ruling the decision register held where it left').toEqual([reusedRed('EXC-005', left, 'REG-D-990')]);
		R.write(RULINGS_FILE, rulingsHolding('REG-D-990', 'REG-D-991'));
		R.commit('REG-D-991 filed, after EXC-005 left', [RULINGS_FILE]);
		expect(control(R), 'REG-D-991 filed, the entry still citing REG-D-990: red alike').toEqual([reusedRed('EXC-005', left, 'REG-D-990')]);
		setExceptions(R, [reusedEntry('REG-D-991')]);
		R.commit('EXC-005 under REG-D-991', [REGISTER_FILE]);
		expect(control(R), 'under a ruling filed after it left: green').toEqual([]);
	});

	it("8.4 REUSED SAME COMMIT — a ruling filed in the commit where the id leaves is held at that commit, so the id stays red under it (failing closed: the lead's reading, answers-6)", () => {
		const R = jpwbRepo('reusedsame');
		R.write(RULINGS_FILE, rulingsHolding('REG-D-990'));
		setExceptions(R, [reusedEntry('REG-D-990')]);
		R.commit('EXC-005 under REG-D-990', [RULINGS_FILE, REGISTER_FILE]);
		R.write(RULINGS_FILE, rulingsHolding('REG-D-990', 'REG-D-991'));
		setExceptions(R, []);
		const left = R.commit('EXC-005 removed, and REG-D-991 filed in the same commit', [RULINGS_FILE, REGISTER_FILE]);
		setExceptions(R, [reusedEntry('REG-D-991')]);
		R.commit('EXC-005 held again under REG-D-991', [REGISTER_FILE]);
		expect(control(R), 'a ruling filed where it left').toEqual([reusedRed('EXC-005', left, 'REG-D-991')]);
	});

	it("8.4 REUSED TWICE — an id that left twice needs a ruling filed after its second leaving: under REG-D-991, filed after the first, green; removed again and held again under it: red, naming the second leaving; a ruling held at both leavings is named at the later; under REG-D-992, filed after both: green (the lead's reading, answers-6)", () => {
		const { R } = leftOnce('reusedtwice');
		R.write(RULINGS_FILE, rulingsHolding('REG-D-990', 'REG-D-991'));
		setExceptions(R, [reusedEntry('REG-D-991')]);
		R.commit('REG-D-991 filed, and EXC-005 held again under it', [RULINGS_FILE, REGISTER_FILE]);
		expect(control(R), 'under a ruling filed after its first leaving: green').toEqual([]);
		setExceptions(R, []);
		const second = R.commit('EXC-005 removed again', [REGISTER_FILE]);
		setExceptions(R, [reusedEntry('REG-D-991')]);
		R.commit('EXC-005 held again under REG-D-991', [REGISTER_FILE]);
		expect(control(R), 'REG-D-991, held where it left the second time').toEqual([reusedRed('EXC-005', second, 'REG-D-991')]);
		setExceptions(R, [reusedEntry('REG-D-990')]);
		R.commit('EXC-005 under REG-D-990, held at both leavings', [REGISTER_FILE]);
		expect(control(R), 'REG-D-990, held at both: named at the later').toEqual([reusedRed('EXC-005', second, 'REG-D-990')]);
		R.write(RULINGS_FILE, rulingsHolding('REG-D-990', 'REG-D-991', 'REG-D-992'));
		setExceptions(R, [reusedEntry('REG-D-992')]);
		R.commit('REG-D-992 filed after the second leaving, and cited', [RULINGS_FILE, REGISTER_FILE]);
		expect(control(R), 'under a ruling filed after both: green').toEqual([]);
	});

	it("8.4 REUSED UNREAD — where the decision register cannot be read at the commit where the id left (no commit holds it then), the entry is red whatever ruling it cites, a ruling filed later among them; the way out is a new id, --next-id's, under a ruling that approves it: green (Design F 8.4 §5.3)", () => {
		const R = jpwbRepo('reusedunread');
		setExceptions(R, [reusedEntry('REG-D-990')]);
		R.commit('EXC-005 under REG-D-990, no decision register committed', [REGISTER_FILE]);
		setExceptions(R, []);
		const left = R.commit('EXC-005 removed', [REGISTER_FILE]);
		setExceptions(R, [reusedEntry('REG-D-990')]);
		R.commit('EXC-005 held again', [REGISTER_FILE]);
		expect(control(R), 'the decision register unread where it left').toEqual([reusedUnread('EXC-005', left)]);
		R.write(RULINGS_FILE, rulingsHolding('REG-D-990', 'REG-D-991'));
		setExceptions(R, [reusedEntry('REG-D-991')]);
		R.commit('REG-D-991 filed now, and cited', [RULINGS_FILE, REGISTER_FILE]);
		expect(control(R), 'a ruling filed after it left: still red, since that leaving cannot be judged').toEqual([reusedUnread('EXC-005', left)]);
		expect(nextIdSaid(R), "--next-id's answer").toEqual(prints('EXC-006'));
		setExceptions(R, [{ ...reusedEntry('REG-D-991'), id: 'EXC-006' }]);
		R.commit('the entry renumbered to EXC-006, under REG-D-991', [REGISTER_FILE]);
		expect(control(R), "--next-id's id: green").toEqual([]);
	});

	it("8.4 REUSED NOT A REGISTER — a version of the register that does not read as one holds no id here, so each id the version before it held has left there (failing closed: the lead's reading, answers-8): the register committed as text that is not JSON, then put back holding EXC-005 under REG-D-990: red, naming that commit", () => {
		const R = jpwbRepo('reusednotregister');
		R.write(RULINGS_FILE, rulingsHolding('REG-D-990'));
		setExceptions(R, [reusedEntry('REG-D-990')]);
		const held = R.commit('EXC-005 under REG-D-990', [RULINGS_FILE, REGISTER_FILE]);
		R.write(REGISTER_FILE, 'not a register\n');
		const broken = R.commit('the register committed as text that is not JSON', [REGISTER_FILE]);
		R.git('checkout', held, '--', REGISTER_FILE);
		R.commit('the register put back, holding EXC-005', [REGISTER_FILE]);
		expect(control(R), 'left where the register read as none').toEqual([reusedRed('EXC-005', broken, 'REG-D-990')]);
	});

	it("8.5 REUSED BROKEN PARENT — a version of the register that does not read as one holds, as the version before a commit, every EXC- and three digits its raw text holds (--next-id's reading), so an id only it held leaves at the next version that lacks it; as the version an id leaves at it still holds none, though its text names the id (Design F 8.5 §5.3; the lead's ruling Q4, failing closed both ways)", () => {
		const P = jpwbRepo('reusedbrokenparent');
		P.write(RULINGS_FILE, rulingsHolding('REG-D-990'));
		setExceptions(P, []);
		const empty = P.commit('the register holding no entry, REG-D-990 filed', [RULINGS_FILE, REGISTER_FILE]);
		P.write(REGISTER_FILE, '{"exceptions": [{"id": "EXC-005"\n');
		P.commit('EXC-005 written into a register that does not parse', [REGISTER_FILE]);
		P.git('checkout', empty, '--', REGISTER_FILE);
		const left = P.commit('the register put right, without EXC-005', [REGISTER_FILE]);
		setExceptions(P, [reusedEntry('REG-D-990')]);
		P.commit('EXC-005 held again under REG-D-990', [REGISTER_FILE]);
		expect(control(P), 'held only by the broken version: it left at the next version that lacks it').toEqual([reusedRed('EXC-005', left, 'REG-D-990')]);
		const C = jpwbRepo('reusedbrokenchild');
		C.write(RULINGS_FILE, rulingsHolding('REG-D-990'));
		setExceptions(C, [reusedEntry('REG-D-990')]);
		const held = C.commit('EXC-005 under REG-D-990', [RULINGS_FILE, REGISTER_FILE]);
		C.write(REGISTER_FILE, '{"exceptions": [{"id": "EXC-005"\n');
		const broken = C.commit('the register cut short, its text still naming EXC-005', [REGISTER_FILE]);
		C.git('checkout', held, '--', REGISTER_FILE);
		C.commit('the register put back, holding EXC-005', [REGISTER_FILE]);
		expect(control(C), 'the broken version as the one it leaves at: it holds none, though its text names the id').toEqual([reusedRed('EXC-005', broken, 'REG-D-990')]);
	});

	it("8.4 REUSED EXPIRED MARKED — an id a record lists in expiredMarked alone is not R-EXP's (E6-7), so it keeps the reused-number red: EXC-002, marked, expired by a --write, removed, then held again under the ruling the decision register held where it left: red; and EXC-001, in the record's expired, is R-EXP's alone (Design F 8.4 §5.3; the lead's answers-8, Q5)", () => {
		const { R } = twoPins('reusedmarked', { 'src/p.ts': LINE_W, 'src/q.ts': markedSite('EXC-002') }, [P1, markedEntry('EXC-002', 'src/q.ts', '2026-12-01', 'REG-D-900')]);
		const { folder } = writeCommitted(R, WRITE_AT);
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		expect([rec.expired.map((x) => x.entry), rec.expiredMarked.map((x) => x.entry)], "the --write's record: EXC-001 in expired, EXC-002 in expiredMarked").toEqual([['EXC-001'], ['EXC-002']]);
		R.write(RULINGS_FILE, rulingsHolding('REG-D-900', 'REG-D-990'));
		R.commit('the decision register', [RULINGS_FILE]);
		setExceptions(R, []);
		const left = R.commit('EXC-001 and EXC-002 removed', [REGISTER_FILE]);
		setExceptions(R, [markedEntry('EXC-002', 'src/q.ts', '2027-06-01', 'REG-D-900')]);
		R.commit('EXC-002 held again, marked, under REG-D-900', [REGISTER_FILE]);
		expect(control(R), 'an expiredMarked id held again').toEqual([reusedRed('EXC-002', left, 'REG-D-900')]);
		setExceptions(R, [markedEntry('EXC-001', 'src/q.ts', '2027-06-01', 'REG-D-900'), markedEntry('EXC-002', 'src/q.ts', '2027-06-01', 'REG-D-900')]);
		R.commit('EXC-001 held again as well, marked, under REG-D-900', [REGISTER_FILE]);
		expect(control(R), "an expired id held again: R-EXP's alone, beside the expiredMarked id's red").toEqual([
			reusedRed('EXC-002', left, 'REG-D-900'),
			"REGISTER: EXC-001: an id a pin's record has expired takes no new exception: renumber the entry and its markers (--next-id), under a ruling that approves the new id (EXC-003)"
		]);
	});

	it("8.4 REUSED MERGE — a merge that brings back an id one line removed holds it again: line a removes EXC-005, line b keeps it, b merged into a keeping it: red, naming a's removal, since that commit lacks it while its parent held it (failing closed; told to the lead with part H's report)", () => {
		const R = jpwbRepo('reusedmerge');
		R.write(RULINGS_FILE, rulingsHolding('REG-D-990'));
		setExceptions(R, [reusedEntry('REG-D-990')]);
		R.commit('EXC-005 under REG-D-990', [RULINGS_FILE, REGISTER_FILE]);
		const a = R.git('rev-parse', '--abbrev-ref', 'HEAD').trim();
		R.git('branch', 'b');
		setExceptions(R, []);
		const left = R.commit('a: EXC-005 removed', [REGISTER_FILE]);
		R.git('checkout', '-q', 'b');
		R.write('src/n.ts', 'let n = 1;\n');
		R.commit('b: another file, EXC-005 kept', ['src/n.ts']);
		R.git('checkout', '-q', a);
		R.git('merge', '-q', '--no-ff', '--no-commit', 'b');
		setExceptions(R, [reusedEntry('REG-D-990')]);
		R.git('add', '--', REGISTER_FILE);
		R.commitIndex("b merged into a, keeping b's EXC-005");
		expect(R.git('rev-list', '--parents', '-n', '1', 'HEAD').trim().split(' '), 'a merge commit: two parents').toHaveLength(3);
		expect(control(R), "held again by the merge, left at a's removal").toEqual([reusedRed('EXC-005', left, 'REG-D-990')]);
	});

	it("8.4 REUSED NO QUESTION — the register holding no entry, the check asks git nothing of the register's history, of a version of it, or of the decision register (the cost on the real tree, whose register holds none: Design F 8.4 §5.3)", () => {
		const R = jpwbRepo('reusednoentry');
		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		expect(control(R, recording(gitPort(R.root), asked)), 'green').toEqual([]);
		expect(asked.length, 'the recording port is asked: the CONTROL reads git through it').toBeGreaterThan(0);
		expect(
			asked.filter((q) => (q.args.includes('rev-list') && q.args.includes(REGISTER_FILE)) || q.args.some((a) => a.endsWith(`:./${REGISTER_FILE}`) || a.includes(RULINGS_FILE))),
			"no question of the register's history, of a version of it, or of the decision register"
		).toEqual([]);
	});

	it("8.4 REUSED ONE READING — the reused-number red and an R-EXP way out that prints --next-id's answer, in one run of the CONTROL through a port with no answeringOnce: the reused number's red first, then R-EXP's; the register's history asked once, with --parents, and no question twice (ENV-2); EXC-001, which left and is held again but is in a record's expired, is R-EXP's alone", () => {
		const { R } = twoPins('reusedonce', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		writeCommitted(R, WRITE_AT);
		R.write(RULINGS_FILE, rulingsHolding('REG-D-900', 'REG-D-990'));
		setExceptions(R, [markedEntry('EXC-005', 'src/q.ts', '2027-06-01', 'REG-D-900')]);
		R.commit('the decision register; EXC-001 removed, EXC-005 marked under REG-D-900', [RULINGS_FILE, REGISTER_FILE]);
		setExceptions(R, []);
		const left = R.commit('EXC-005 removed', [REGISTER_FILE]);
		setExceptions(R, [markedEntry('EXC-001', 'src/q.ts', '2027-06-01', 'REG-D-900'), markedEntry('EXC-005', 'src/q.ts', '2027-06-01', 'REG-D-900')]);
		R.commit('a marked entry under the expired EXC-001, and EXC-005 held again', [REGISTER_FILE]);
		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		expect(control(R, recording(gitPort(R.root), asked)), 'both reds, in their order').toEqual([
			reusedRed('EXC-005', left, 'REG-D-900'),
			"REGISTER: EXC-001: an id a pin's record has expired takes no new exception: renumber the entry and its markers (--next-id), under a ruling that approves the new id (EXC-006)"
		]);
		const history = JSON.stringify(['rev-list', '--full-history', '--parents', 'HEAD', '--', REGISTER_FILE]);
		expect(asked.filter((q) => JSON.stringify(q.args) === history).length, "the register's history asked once").toBe(1);
		const questions = asked.map((q) => JSON.stringify(q));
		expect(
			questions.filter((q, i) => questions.indexOf(q) !== i),
			'no question twice'
		).toEqual([]);
	});
});
