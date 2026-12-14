/**
 * Q5's catch-up tests, census batch D (JAN-SONARCM S4; Design F §3, §5.2, §5.3, §7, §8; the build plan's Q5, "Carry
 * them as tests", and Step 16's part e): the verdicts of the model's scenarios DELAFTER, UNIONLOSS, NAMEDLOWER, FIXAFTER,
 * RAISEBEFORE, LANDREFILE, RENAMEPIN, RENUMBEREXP, LIMIT14, MERGEPROSE and BIGLEAK (`f8scen.py`) that the census by
 * content (2026-11-29, batch D; carry-later 125) found no test holds whole, re-measured on this part's tree first (the
 * batch's two others are held: RENUMBEREXP twin since Step 9 by the fit test's 'B5-1 PARALLELID drop', and README since
 * Step 12 by the guard test's 'RDG-7 pipe'). Each runs through the fake runner and real git in the real layout, asserts
 * Design F's form where the model's differs (the whole list the check gives, where the model asks only whether some red
 * is there; the check asked past the term where F's way out says the join is not asked then; a re-filing and a renewal
 * under a ruling that names the new expiry), and is seen red under a mutant of the behaviour it pins
 * (specs/step16e.json). One of the records tests' area files (the build plan's Q2; carry-later 150: Q5's catch-up parts
 * go into area files of their own, never the records test); the fixtures are `verif/sonar-records-fixture.ts`'s, shared.
 *
 * Every sweep passes its clock, the engine, the account's names and the home folder (B7: the gate strips USERNAME and
 * USERPROFILE, and Bun names an unnamed user `unknown`), and every sweep whose output is committed asserts the check
 * green after (B13). Every --fit is the command's, with no scan. A history shape two tests share is built once, as a
 * base, and each test takes a copy of it.
 */

import { describe, expect, it } from 'vitest';
import { BASELINE_FILE, OPERATIONS_PAGE, RECORDS_DIR, type RunResults, type SweepRecord } from '../scripts/sonar/baseline.js';
import { controlProblems, pageRegion } from '../scripts/sonar/baseline-history.js';
import { gitPort } from '../scripts/sonar/census.js';
import { REGISTER_FILE, type Entry, type Pinned } from '../scripts/sonar/exceptions.js';
import { EXIT } from '../scripts/sonar/sweep.js';
import {
	base001,
	baseOf,
	control,
	firstOn,
	fitOn,
	HELD_W,
	heldNow,
	jpwbRepo,
	LINE_W,
	LINE_W_FIXED,
	LINE_X,
	LINE_Y,
	PAST_SONARJS,
	pinEntry,
	recordFile,
	recordOf,
	seamsAt,
	setBaselines,
	setExceptions,
	started,
	SWEPT_AT,
	twoPins,
	WRITE_AFTER,
	WRITE_AT,
	writeCommitted,
	type JpwbRepo
} from './sonar-records-fixture.js';

/** When a fixture's sweep of `day` starts, at `time` (UTC): the model's sweeps go by their day and their clock (f8scen.py). */
const sweptAt = (day: string, time = '09:00:00'): string => `${day}T${time}.000Z`;

/** A record folder's path under the records folder. */
const recordDir = (folder: string): string => `${RECORDS_DIR}/${folder}`;

/** What a --write printed as new: each identity, its count and every place of it in its record (Design F §5.2). */
function newLines(said: string): string[] {
	return said.split('\n').filter((line) => line.startsWith('new: '));
}

/**
 * The model's `fit(r)` (f8scen.py): --fit through the command, with no scan, written; then one commit of the index as
 * --fit staged it (no `git add`), and the check green after (B13). Its outcome.
 */
function fitCommitted(R: JpwbRepo, what: string): ReturnType<typeof fitOn> {
	const o = fitOn(R);
	expect([o.code, o.report?.outcome], `${what}: --fit writes: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
	R.commitIndex(`--fit's output: ${what}`);
	expect(control(R), `${what}: one commit of what --fit staged is green`).toEqual([]);
	return o;
}

/** The CONTROL's verdict on a fixture's checkout on `day`, the clock's UTC day it is given (Design F §5.3, §6). */
function checkOn(R: JpwbRepo, day: string): string[] {
	return controlProblems(gitPort(R.root), { today: day });
}

/** A pinned entry with its pin changed by `change` (its path or its count). */
function repinned(e: Entry, change: Partial<Pinned>): Entry {
	if (e.pinned === undefined) throw new Error(`${e.id} is not a pinned entry`);
	return { ...e, pinned: { ...e.pinned, ...change } };
}

/** The paths of a fixture's checkout that a merge left conflicted, from the JPWB root, in git's order. */
function conflicted(R: JpwbRepo): string[] {
	return R.git('diff', '--name-only', '--relative', '--diff-filter=U')
		.split('\n')
		.filter((p) => p !== '');
}

/** A record's README.md in the work tree, by its lines. */
function readmeLines(R: JpwbRepo, folder: string): string[] {
	return (R.read(`${recordDir(folder)}/README.md`) ?? '').split('\n');
}

/** The entries a record lists in `expired`, by id. */
function expiredEntries(R: JpwbRepo, folder: string): string[] {
	return recordFile<SweepRecord>(R, folder, 'sweep.json').expired.map((x) => x.entry);
}

/**
 * R-RUN's red through the CONTROL (REGISTER:), in Design F's words (F:L375-377), for `rule` `code`: the running pins
 * `pins` naming `named`, of the `found` BASE-001 found, `expired` of them expired by the records, so at most `room`.
 */
function rRunRed(rule: string, code: string, pins: readonly string[], named: number, found: number, expired: number, room: number): string {
	return `REGISTER: ${rule} \`${code}\`: the running pins ${pins.join(', ')} pin ${named} finding(s); BASE-001 found ${found}, and the records have expired ${expired} of them, so at most ${room} can be pinned: each finding BASE-001 found is pinned once at most (lower or remove a running pin)`;
}

// ── Limit 13: a held twin falls early (Design F §3, §5.2, §5.3, §7, limit 13) ───────────────────────────────────────

/** The model's P1 (f8scen.py): EXC-001 pins p.ts's `let w = 0;` until 2026-12-01, approved by the fixture register's first term, REG-D-900. */
const P1 = pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2026-12-01');

/** The model's P2 (f8scen.py): EXC-002 pins s.ts's `let w = 0;` until 2027-02-01. */
const P2 = pinEntry('EXC-002', 'src/s.ts', LINE_W, 1, '2027-02-01');

/** w as DELAFTER's and FIXAFTER's --write of 2027-01-18 reports it new: one of it, at q.ts's line alone (Design F §5.2). */
const W_NEW_Q = 'new: S7 `letw=0;//@S7`: 1, at src/q.ts:1';

/**
 * The model's DELAFTER and FIXAFTER (f8scen.py) to their first --write: p.ts's and q.ts's w, EXC-001 pinning p.ts's
 * until 2026-12-01 in the register from the code commit (two_pins), and the --write of 2026-12-18, past its term,
 * committed. Built once; each test gets a copy.
 */
function expiredBesideTwin(name: string): JpwbRepo {
	const made = baseOf("q5d: p.ts's and q.ts's w, EXC-001 pinning p.ts's, swept past its term", () => {
		const { R } = twoPins('base', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		writeCommitted(R, WRITE_AT);
		return { R };
	});
	return made.R.copy(name);
}

describe("limit 13, a held twin falling early: the expired finding's file deleted, or its line fixed; a pinned line and its entry removed, then put back by a revert, before its term; an expired entry's count lowered after a fix; and a running entry's count raised within what BASE-001 found (S4; Design F §3, §5.2, §5.3, §7, limit 13)", () => {
	it("DELAFTER — p.ts's and q.ts's w, EXC-001 pinning p.ts's until 2026-12-01: the --write of 2026-12-18 expires it, held 1 (q.ts's); then p.ts deleted and EXC-001 removed from the register in one commit, green; the --write of 2027-01-18 reports q.ts's w NEW, once, at q.ts alone, and its one fall, where the last sweep found it, not apart, since p.ts's bytes went with it; held 0: the held twin falls early when the expired finding's file is deleted, safe, never late (Design F §3, §5.2, §7: a file deleted; limit 13)", () => {
		const R = expiredBesideTwin('delafter');
		expect(heldNow(R), "EXC-001 expired by the 12-18 sweep: held 1, q.ts's").toEqual({ [HELD_W]: 1 });
		R.git('rm', '-q', '--', 'src/p.ts');
		setExceptions(R, []);
		R.commit('the pinned file and its expired entry deleted', [REGISTER_FILE]);
		expect(control(R), 'the deletion committed: green (an expired entry may go)').toEqual([]);
		const { folder, o } = writeCommitted(R, WRITE_AFTER);
		expect([o.code, o.report?.newFindings, newLines(o.said)], "q.ts's w new, once, at q.ts alone").toEqual([EXIT.NEW_FINDINGS, 1, [W_NEW_Q]]);
		expect(
			[readmeLines(R, folder), o.said.split('\n').filter((line) => line.startsWith('fallen apart: '))],
			"one fall, where the last sweep found it, and not apart: p.ts's bytes went with it"
		).toEqual([expect.arrayContaining(['Fallen: 1 finding(s), held no more.', '- S7: 1, where the last sweep found or kept it: `src/p.ts` line 1, `src/q.ts` line 1']), []]);
		expect(heldNow(R), 'held 0').toEqual({});
	});

	it("FIXAFTER — p.ts's and q.ts's w, EXC-001 pinning p.ts's until 2026-12-01: the --write of 2026-12-18 expires it, held 1 (q.ts's); then p.ts's w fixed, as its NEW report asks, and EXC-001 removed in one commit, green; the --write of 2027-01-18 reports q.ts's w NEW, once, at q.ts alone, with no note, no entry pinning the twin; held 0: the held twin falls early, limit 13's commonest trigger (Design F §3, §5.2, limit 13)", () => {
		const R = expiredBesideTwin('fixafter');
		expect(heldNow(R), "EXC-001 expired by the 12-18 sweep: held 1, q.ts's").toEqual({ [HELD_W]: 1 });
		R.write('src/p.ts', LINE_W_FIXED);
		setExceptions(R, []);
		R.commit('the expired finding fixed, as its NEW report asks; EXC-001 removed', ['src/p.ts', REGISTER_FILE]);
		expect(control(R), 'the fix committed: green').toEqual([]);
		const { o } = writeCommitted(R, WRITE_AFTER);
		expect([o.code, o.report?.newFindings, newLines(o.said), o.report?.notes], "q.ts's w new, once, at q.ts alone, and no note").toEqual([EXIT.NEW_FINDINGS, 1, [W_NEW_Q], undefined]);
		expect(heldNow(R), 'held 0').toEqual({});
	});

	it("UNIONLOSS — p.ts's, s.ts's and r.ts's w (held 3), EXC-001 pinning p.ts's until 2026-12-01 and EXC-002 s.ts's until 2027-02-01: in one commit s.ts's line replaced and EXC-002 removed, before its term; the --write of 2026-12-18 expires EXC-001 alone: held 1; that commit reverted, s.ts's line and EXC-002 back before EXC-002's term: red, a reused number (Design F 8.4 §5.3), whose way out, the fixture holding no decision register, is a new id; s.ts's pin under EXC-003: green; the --write of 2027-02-18 expires both, and all three of w are NEW: held 0, r.ts's twin, never pinned and never fixed, falling early, reported new, never held (Design F §3, limit 13's UNIONLOSS)", () => {
		const { R } = twoPins('unionloss', { 'src/p.ts': LINE_W, 'src/s.ts': LINE_W, 'src/r.ts': LINE_W }, [P1, P2]);
		expect(heldNow(R), 'held 3 at BASE-001').toEqual({ [HELD_W]: 3 });
		R.write('src/s.ts', 'export const none = 0;\n');
		setExceptions(R, [P1]);
		const c1 = R.commit("s.ts's line and EXC-002 removed, before its term", ['src/s.ts', REGISTER_FILE]);
		const one = writeCommitted(R, WRITE_AT);
		expect([expiredEntries(R, one.folder), heldNow(R)], 'EXC-001 expired, w found twice: held min(3, 2) − 1').toEqual([['EXC-001'], { [HELD_W]: 1 }]);
		R.git('revert', '--no-edit', c1);
		expect(control(R), "the revert: s.ts's line and EXC-002 back before its term, an id that left the register held again").toEqual([
			`REGISTER: EXC-002 left the register at ${c1.slice(0, 8)}, where the decision register cannot be read: a reused number needs a new ruling: take --next-id's id under a ruling that approves it`
		]);
		setExceptions(R, [P1, { ...P2, id: 'EXC-003' }]);
		R.commit("s.ts's pin under a new id, EXC-003, before its term", [REGISTER_FILE]);
		expect(control(R), "s.ts's pin under a new id: green").toEqual([]);
		const two = writeCommitted(R, sweptAt('2027-02-18'));
		expect(expiredEntries(R, two.folder), 'both expired').toEqual(['EXC-001', 'EXC-003']);
		expect([two.o.code, two.o.report?.newFindings, newLines(two.o.said)], 'all three new').toEqual([EXIT.NEW_FINDINGS, 3, ['new: S7 `letw=0;//@S7`: 3, at src/p.ts:1, src/r.ts:1, src/s.ts:1']]);
		expect(heldNow(R), "held min(3, 2, 3) − 2: r.ts's twin fell early").toEqual({});
	});

	it("NAMEDLOWER — p.ts's two w and q.ts's one (held 3), EXC-001 pinning p.ts's two until 2026-12-01: the --write of 2026-12-18 expires it naming 2, held 1 (q.ts's); then one of p.ts's two fixed and EXC-001 lowered to 1, in one commit, green; the --write of 2027-01-18 lists the item again naming 1, and N* takes it at its largest named, 2: held 0, q.ts's twin, never pinned and never fixed, falling early, the price of limit 11's largest named (Design F §3, §5.3, limits 11 and 13)", () => {
		const { R } = twoPins('namedlower', { 'src/p.ts': LINE_W + LINE_W, 'src/q.ts': LINE_W }, [pinEntry('EXC-001', 'src/p.ts', LINE_W, 2, '2026-12-01')]);
		const one = writeCommitted(R, WRITE_AT);
		expect([recordFile<SweepRecord>(R, one.folder, 'sweep.json').expired.map((x) => x.named), heldNow(R)], "the item named 2: held 3 − 2, q.ts's").toEqual([[2], { [HELD_W]: 1 }]);
		R.write('src/p.ts', LINE_W + LINE_W_FIXED);
		setExceptions(R, [pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2026-12-01')]);
		R.commit("one of p.ts's two expired findings fixed; EXC-001 lowered to 1", ['src/p.ts', REGISTER_FILE]);
		expect(control(R), 'the lowered count committed: green').toEqual([]);
		const two = writeCommitted(R, WRITE_AFTER);
		expect(recordFile<SweepRecord>(R, two.folder, 'sweep.json').expired.map((x) => x.named), 'the item listed again, naming 1').toEqual([1]);
		expect(heldNow(R), 'held min(3, 3, 2) − 2: N* takes the item at its largest named').toEqual({});
	});

	it("E5-2 RAISEBEFORE — p.ts's, r.ts's and s.ts's w (held 3), EXC-001 pinning p.ts's one until 2026-12-01: its count raised to 3 before its term, committed: green, by the register's words a pin of BASE-001's three (R-RUN: 3 within 3); the --write of 2026-11-25, before its term, notes EXC-001 naming 3 in p.ts where it found 1, and fails nothing, w held 3; the --write of 2026-12-18 lists the item naming 3: held 0, the never-pinned twins r.ts and s.ts expiring with it (Design F §5.3's R-RUN, notes and EXPIRED; limit 13)", () => {
		const { R } = twoPins('raisebefore', { 'src/p.ts': LINE_W, 'src/r.ts': LINE_W, 'src/s.ts': LINE_W }, [P1]);
		setExceptions(R, [repinned(P1, { findings: 3 })]);
		R.commit("the running EXC-001's count raised to 3 before its term", [REGISTER_FILE]);
		expect(control(R), "a running count raised within BASE-001's three: green").toEqual([]);
		const before = writeCommitted(R, sweptAt('2026-11-25'));
		expect([before.o.code, before.o.report?.notes], 'the --write before its term notes the raised count, and fails nothing').toEqual([
			EXIT.WRITTEN,
			['EXC-001 names 3 finding(s) of S7 `letw=0;//@S7` in src/p.ts; this sweep found 1 there']
		]);
		expect(heldNow(R), 'held 3').toEqual({ [HELD_W]: 3 });
		const past = writeCommitted(R, WRITE_AT);
		expect(recordFile<SweepRecord>(R, past.folder, 'sweep.json').expired, 'the item, naming 3').toEqual([
			{ entry: 'EXC-001', ruling: 'REG-D-900', path: 'src/p.ts', key: 'typescript:S7', code: 'letw=0;//@S7', expiry: '2026-12-01', named: 3 }
		]);
		expect(heldNow(R), 'held 3 − 3: the twins expired with it').toEqual({});
	});
});

// ── Where the register can turn red: a landing from a line that swept nothing (Design F §5.3, §7; E6-1, E6-2) ────────

/**
 * The model's LANDREFILE and RENAMEPIN (f8scen.py) on main: `files`, EXC-001 pinning p.ts's w until 2026-12-01 in the
 * register from the code commit (two_pins), and main's --write of 2026-12-18, past its term, committed. Built once per
 * `files`; each test gets a copy, with the data commit, where pkg is cut, and main's record's folder.
 */
function mainSwept(name: string, files: Readonly<Record<string, string>>): { readonly R: JpwbRepo; readonly data: string; readonly folder: string } {
	const made = baseOf(`q5d: main swept past EXC-001's term ${JSON.stringify(files)}`, () => {
		const { R, data } = twoPins('base', files, [P1]);
		const { folder } = writeCommitted(R, WRITE_AT);
		return { R, data, folder };
	});
	return { ...made, R: made.R.copy(name) };
}

/**
 * pkg's line to its landing (the model's LANDREFILE and RENAMEPIN): pkg cut at the data commit, `edit` made there and
 * committed (it gives the paths it changed), the check green on pkg, which sweeps nothing; then main checked out, and pkg
 * merged into it with no conflict at all (git's exit 0).
 */
function landed(R: JpwbRepo, data: string, what: string, edit: () => readonly string[]): void {
	R.git('checkout', '-q', '-b', 'pkg', data);
	R.commit(`pkg, before the term: ${what}`, edit());
	expect(control(R), `pkg, ${what}: green`).toEqual([]);
	R.git('checkout', '-q', 'main');
	expect(R.tryGit('merge', '--no-edit', '-q', 'pkg').status, 'pkg merged into main with no conflict at all').toBe(0);
}

describe('where the register can turn red: a line that swept nothing re-files, renews, raises or follows the rename of a pinned entry before its term, and lands with no conflict at all after the other line expired it (S4; Design F §5.3, §7; E6-1, E6-2)', () => {
	it("E6-1 LANDREFILE refile — p.ts's w, EXC-001 pinning it until 2026-12-01; on pkg, cut at the data commit, EXC-001 removed and the line re-filed as EXC-002 until 2027-06-01 under a ruling that names it (REG-D-901), green there, and pkg sweeps nothing; main's --write of 2026-12-18 expires EXC-001; pkg merged into main with no conflict at all: red at the landing, R-RUN alone, since EXC-002 pins the one finding BASE-001 found, which main's record has expired; EXC-001 put back as its record gives it: green (Design F §5.3: where the register can turn red, E6-1)", () => {
		const { R, data } = mainSwept('landrefile', { 'src/p.ts': LINE_W });
		landed(R, data, 'EXC-001 re-filed as EXC-002', () => {
			setExceptions(R, [pinEntry('EXC-002', 'src/p.ts', LINE_W, 1, '2027-06-01', { ruling: 'REG-D-901' })]);
			return [REGISTER_FILE];
		});
		expect(control(R), 'at the landing').toEqual([rRunRed('S7', 'letw=0;//@S7', ['EXC-002'], 1, 1, 1, 0)]);
		setExceptions(R, [P1]);
		R.commit('EXC-001 put back as its record gives it, as the red says', [REGISTER_FILE]);
		expect(control(R), 'put back').toEqual([]);
	});

	it("E6-1 LANDREFILE inplace — p.ts's w, EXC-001 pinning it until 2026-12-01; on pkg, cut at the data commit, EXC-001 renewed in place, its expiry moved to 2027-06-01 under a ruling that names it (REG-D-901), green there, and pkg sweeps nothing; main's --write of 2026-12-18 expires EXC-001; pkg merged into main with no conflict at all: red at the landing, R-EXP's second form alone, the renewal void; EXC-001 put back as its record gives it: green (Design F §5.3's window and R-EXP, E6-1)", () => {
		const { R, data, folder } = mainSwept('landinplace', { 'src/p.ts': LINE_W });
		landed(R, data, 'EXC-001 renewed in place', () => {
			setExceptions(R, [pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2027-06-01', { ruling: 'REG-D-901' })]);
			return [REGISTER_FILE];
		});
		expect(control(R), 'at the landing').toEqual([
			`REGISTER: EXC-001 was expired by ${folder} (expiry 2026-12-01, REG-D-900): an expired pin is not renewed or re-filed, and its finding is not pinned again (limit 11): put it back as that record gives it, or remove it`
		]);
		setExceptions(R, [P1]);
		R.commit('EXC-001 put back as its record gives it, as the red says', [REGISTER_FILE]);
		expect(control(R), 'put back').toEqual([]);
	});

	it("E6-1 LANDREFILE raise — p.ts's two w, EXC-001 pinning one until 2026-12-01; on pkg, cut at the data commit, its count raised to 2, the same expiry and ruling, green there (2 within BASE-001's 2), and pkg sweeps nothing; main's --write of 2026-12-18 expires EXC-001 naming 1; pkg merged into main with no conflict at all: red at the landing, R-EXP's fourth form alone, an expired entry's count never rising; EXC-001 put back naming 1: green (Design F §5.3's R-EXP, E6-1)", () => {
		const { R, data, folder } = mainSwept('landraise', { 'src/p.ts': LINE_W + LINE_W });
		landed(R, data, "EXC-001's count raised to 2", () => {
			setExceptions(R, [repinned(P1, { findings: 2 })]);
			return [REGISTER_FILE];
		});
		expect(control(R), 'at the landing').toEqual([`REGISTER: EXC-001 names 2; ${folder} expired it naming 1: an expired entry's count never rises (lower it back, or remove it)`]);
		setExceptions(R, [P1]);
		R.commit('EXC-001 put back naming 1, as the red says', [REGISTER_FILE]);
		expect(control(R), 'put back').toEqual([]);
	});

	it("E6-2 RENAMEPIN — p.ts's w, EXC-001 pinning it until 2026-12-01; on pkg, cut at the data commit, p.ts renamed to p2.ts with git mv and the entry following it, green there, and pkg sweeps nothing; main's --write of 2026-12-18 expires EXC-001 at p.ts; pkg merged into main with no conflict at all: asked past the term, red, R-EXP's first form alone, naming the moved file and its way out, put the record's path back; that path put back, where no file stands: green past the term, the join not asked then (Design F §5.3's R-EXP, §7: a pinned file renamed, E6-2)", () => {
		const { R, data, folder } = mainSwept('renamepin', { 'src/p.ts': LINE_W });
		landed(R, data, 'p.ts renamed to p2.ts, its entry following', () => {
			R.git('mv', 'src/p.ts', 'src/p2.ts');
			setExceptions(R, [repinned(P1, { path: 'src/p2.ts' })]);
			return ['src/p2.ts', REGISTER_FILE];
		});
		expect(checkOn(R, '2026-12-18'), 'at the landing, past the term').toEqual([
			`REGISTER: EXC-001 was expired by ${folder} as src/p.ts; the entry now names src/p2.ts (its file moved after that record): put the record's path back, or remove the entry (limit 11)`
		]);
		setExceptions(R, [P1]);
		R.commit("the record's path put back, as the red says", [REGISTER_FILE]);
		expect([R.read('src/p.ts'), checkOn(R, '2026-12-18')], "the record's path put back, no file standing there: green past the term").toEqual([undefined, []]);
	});
});

// ── Two lines that take one id, or mint one pin, meet at the merge (Design F §3, §7, limit 14) ────────────────────────

/**
 * Two lines of one history (the model's RENUMBEREXP and LIMIT14): `files` committed and swept first (`started`), a
 * branch b cut there; on main the register pins `a` and --write sweeps at 10:00 on 2026-12-18; on b it pins `b` instead
 * and --write sweeps at 11:00; then main checked out, b not yet merged. Built once per shape; each test gets a copy.
 */
function twoLinesSwept(name: string, files: Readonly<Record<string, string>>, a: Entry, b: Entry): JpwbRepo {
	const made = baseOf(`q5d: two lines swept ${JSON.stringify([files, a, b])}`, () => {
		const { R } = started('base', files);
		R.git('branch', 'b');
		setExceptions(R, [a]);
		R.commit(`line A pins ${a.id} in ${a.pinned?.path}`, [REGISTER_FILE]);
		writeCommitted(R, sweptAt('2026-12-18', '10:00:00'));
		R.git('checkout', '-q', 'b');
		setExceptions(R, [b]);
		R.commit(`line B pins ${b.id} in ${b.pinned?.path}`, [REGISTER_FILE]);
		writeCommitted(R, sweptAt('2026-12-18', '11:00:00'));
		R.git('checkout', '-q', 'main');
		return { R };
	});
	return made.R.copy(name);
}

/** The `expired` list of each record folder of `day` that `ref`'s tree holds, in git's tree order: what that line's sweeps of the day expired. */
function expiredOn(R: JpwbRepo, ref: string, day: string): unknown[] {
	return R.git('ls-tree', '--full-tree', '--name-only', `${ref}:./${RECORDS_DIR}`)
		.split('\n')
		.filter((folder) => folder.startsWith(`sweep-${day}-`))
		.map((folder) => (JSON.parse(R.git('show', `${ref}:./${RECORDS_DIR}/${folder}/sweep.json`)) as SweepRecord).expired);
}

/** The model's RENUMBEREXP alone (f8scen.py): EXC-001 pinning p.ts's w on main, under REG-D-900, the next free id there. */
const RENUMBER_A = pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2026-12-01');
/** And on b, EXC-001 pinning s.ts's w under REG-D-901, the next free id there too. */
const RENUMBER_B = pinEntry('EXC-001', 'src/s.ts', LINE_W, 1, '2026-12-01', { ruling: 'REG-D-901' });

/**
 * The model's RENUMBEREXP alone to its --fit (Design F §7's register conflict): p.ts's and s.ts's w, and no twin, the two
 * lines swept (`twoLinesSwept`); b merged into main, the register, the page and the baseline conflicting; the register
 * written whole with main's pin alone, as HEAD has it but for its exceptions (b's pin, which b's record has expired,
 * dropped, never renumbered), the baseline and the page main's; the merge committed, and --fit's output committed, green.
 */
function renumberDropped(name: string): JpwbRepo {
	const R = twoLinesSwept(name, { 'src/p.ts': LINE_W, 'src/s.ts': LINE_W }, RENUMBER_A, RENUMBER_B);
	expect(R.tryGit('merge', '--no-edit', '-q', 'b').status, 'b merged into main: a conflict').toBe(1);
	expect(conflicted(R), 'the register, the page and the baseline conflict').toEqual([REGISTER_FILE, OPERATIONS_PAGE, BASELINE_FILE]);
	const register = JSON.parse(R.git('show', `HEAD:./${REGISTER_FILE}`)) as Readonly<Record<string, unknown>>;
	R.write(REGISTER_FILE, `${JSON.stringify({ ...register, exceptions: [RENUMBER_A] }, null, '\t')}\n`);
	R.git('checkout', '--ours', '--', BASELINE_FILE, OPERATIONS_PAGE);
	R.commit("b merged: b's expired pin dropped, the baseline and the page main's");
	fitCommitted(R, 'after the merge');
	return R;
}

describe('two lines that take one id, or mint one pin, meet at the merge: a pin some line has already expired dropped from the register, not renumbered; and two identical pins read as one (S4; Design F §3, §7, limit 14)', () => {
	it("E6-5 RENUMBEREXP alone — p.ts's and s.ts's w (held 2), and no twin; two lines each pin one under EXC-001, the next free id on each, main p.ts's under REG-D-900 and b s.ts's under REG-D-901, each until 2026-12-01, and each line's --write of 2026-12-18 expires its pin; b merged into main, the register, the page and the baseline conflicting; the register written with main's pin alone, b's, which b's record has expired, dropped and never renumbered, the baseline and the page main's; --fit's output committed, green: both expiries count, by the whole pin, so w is held 0 (Design F §7's register conflict, §3's N*)", () => {
		const R = renumberDropped('renumberexp');
		expect(heldNow(R), 'both expiries count: held 2 − 2').toEqual({});
	});

	it("E6-5 RENUMBEREXP alone next — after that merge, b's expired pin dropped and --fit's output committed, the --write of 2027-01-18 lists main's pin again, the same item, and its output committed is green: w held 0, no twin left to fall (Design F §7, §3's N*)", () => {
		const R = renumberDropped('renumbernext');
		const { folder } = writeCommitted(R, WRITE_AFTER);
		expect(recordFile<SweepRecord>(R, folder, 'sweep.json').expired, "main's pin listed again, the same item").toEqual([
			{ entry: 'EXC-001', ruling: 'REG-D-900', path: 'src/p.ts', key: 'typescript:S7', code: 'letw=0;//@S7', expiry: '2026-12-01', named: 1 }
		]);
		expect(heldNow(R), 'held 0').toEqual({});
	});

	it("E6-9 LIMIT14 — p.ts's two w (held 2); two lines each mint the same pin, EXC-005 pinning one of them until 2026-12-01 under the same ruling, and each line's --write of 2026-12-18 expires it; b merged into main: git merges the two identical entries into one by itself, the page and the baseline alone conflicting, taken as ours, the register as git merged it; --fit's output committed, green: the two pins are one item, so one finding is held past its term, w held 1 (Design F limit 14)", () => {
		const e = pinEntry('EXC-005', 'src/p.ts', LINE_W, 1, '2026-12-01');
		const R = twoLinesSwept('limit14', { 'src/p.ts': LINE_W + LINE_W }, e, e);
		const item = { entry: 'EXC-005', ruling: 'REG-D-900', path: 'src/p.ts', key: 'typescript:S7', code: 'letw=0;//@S7', expiry: '2026-12-01', named: 1 };
		expect([expiredOn(R, 'main', '2026-12-18'), expiredOn(R, 'b', '2026-12-18')], "each line's --write of 2026-12-18 lists the same pin, its whole item: two records, one item").toEqual([[[item]], [[item]]]);
		expect(R.tryGit('merge', '--no-edit', '-q', 'b').status, 'b merged into main: a conflict').toBe(1);
		expect(conflicted(R), 'the page and the baseline alone conflict: git merges the identical entries itself').toEqual([OPERATIONS_PAGE, BASELINE_FILE]);
		R.git('checkout', '--ours', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.commit('b merged, the baseline and the page ours, the register as git merged it');
		expect((JSON.parse(R.read(REGISTER_FILE) ?? 'null') as { readonly exceptions: Entry[] }).exceptions, 'one entry').toEqual([e]);
		fitCommitted(R, 'after the merge');
		expect(heldNow(R), 'one item: held 2 − 1').toEqual({ [HELD_W]: 1 });
	});
});

// ── A merge of two lines that both changed the page (Design F §7) ─────────────────────────────────────────────────────

/**
 * The model's settle_page (f8scen.py; Design F §7's merge): the page's conflicts settled in their lines alone, each
 * conflict's first side kept, and every line outside a conflict kept as git merged it.
 */
function settledPage(page: string): string {
	const out: string[] = [];
	let side: 'first' | 'second' | undefined;
	for (const line of page.split('\n')) {
		if (line.startsWith('<<<<<<< ')) side = 'first';
		else if (side !== undefined && line.startsWith('=======')) side = 'second';
		else if (side !== undefined && line.startsWith('>>>>>>> ')) side = undefined;
		else if (side !== 'second') out.push(line);
	}
	return out.join('\n');
}

describe("a merge of two lines that both changed the page, the other line in its prose: the baseline taken whole, the page settled in its conflicted lines alone, then --fit (S4; Design F §7)", () => {
	it("W6-3 MERGEPROSE — x and y in a.ts at BASE-001; on x1, x fixed and a paragraph added to the page's prose under its heading 9, committed, and x1's --write of 2026-12-17; on main, the page's title edited, committed, and main's --write of 2026-12-18; x1 merged into main conflicts in the page and the baseline alone; the baseline taken whole as ours, the page settled in its conflicted lines alone, each conflict's first side, its other lines kept as git merged them; the merge committed, then --fit's output committed, green: the page keeps both lines' prose around the three records' cycle lines (Design F §7's merge: never take the whole page from one side)", () => {
		const { R } = started('mergeprose', { 'src/a.ts': LINE_X + LINE_Y });
		R.git('checkout', '-q', '-b', 'x1');
		R.write('src/a.ts', `const x = 1;\n${LINE_Y}`);
		R.write(OPERATIONS_PAGE, (R.read(OPERATIONS_PAGE) ?? '').replace('## 9\n', '## 9\n\nX1 adds this paragraph.\n'));
		R.commit('X1 fixes x and adds a paragraph to the page', ['src/a.ts', OPERATIONS_PAGE]);
		writeCommitted(R, sweptAt('2026-12-17'));
		R.git('checkout', '-q', 'main');
		R.write(OPERATIONS_PAGE, (R.read(OPERATIONS_PAGE) ?? '').replace('# ops\n', '# ops, as the main line edits it\n'));
		R.commit("the main line edits the page's title", [OPERATIONS_PAGE]);
		writeCommitted(R, WRITE_AT);
		expect(R.tryGit('merge', '--no-edit', '-q', 'x1').status, 'x1 merged into main: a conflict').toBe(1);
		expect(conflicted(R), 'the page and the baseline alone conflict').toEqual([OPERATIONS_PAGE, BASELINE_FILE]);
		R.git('checkout', '--ours', '--', BASELINE_FILE);
		R.write(OPERATIONS_PAGE, settledPage(R.read(OPERATIONS_PAGE) ?? ''));
		R.commit('x1 merged: the baseline ours, the page settled in its conflicted lines alone');
		fitCommitted(R, 'after the merge');
		const region = pageRegion(R.read(OPERATIONS_PAGE) ?? '');
		expect([region?.head, region?.lines.length, region?.tail], "both lines' prose kept around the three records' cycle lines").toEqual([
			['# ops, as the main line edits it', '', '## 9', '', 'X1 adds this paragraph.', '', 'Prose the page keeps.', '', '<!-- recorded sweeps: begin -->'],
			3,
			['<!-- recorded sweeps: end -->', '']
		]);
	});
});

// ── F-16's selection, one function for the sweep's found and the check's WHOLE (Design F §3, §5.2) ─────────────────────

/** The model's BIGLEAK line (f8scen.py): a secret, which the text-and-secrets sensor finds as secrets:S6290, on a line that also names a TypeScript rule, typescript:S1; its identity as the secret, as a held count keys it. */
const LINE_LEAK = 'const k = "abc"; // @SECRET @S1\n';
const HELD_LEAK = 'S6290 constk="abc";//@SECRET@S1';

/**
 * The fake runner's `runFiles` for BIGLEAK: f.ts's results.json findings as the model's analyser lists them, both on
 * its line 2, past SonarJS's limit's one comment line: the text-and-secrets sensor's secret and a TypeScript finding,
 * each as the runner writes a finding. The fake engine has no such sensor (it gives a file a rule expects not to analyse
 * no finding), so the run is given both (the census's note).
 */
function bothListed(files: { readonly results: Record<string, unknown> }): void {
	const f = files.results['src/f.ts'] as { findings: unknown[] };
	const code = LINE_LEAK.trimEnd();
	f.findings = [
		{ rule: 'secrets:S6290', line: 2, column: 1, message: 'a secret on its line', code },
		{ rule: 'typescript:S1', line: 2, column: 1, message: 'S1 on its line', code }
	];
}

describe("F-16's selection, one function for the sweep's found and the check's WHOLE: a file the JS/TS analyzer took none of, whose results.json lists another sensor's finding and a TypeScript one (S4; Design F §3, §5.2)", () => {
	it("EV-4 BIGLEAK — one file, f.ts, past SonarJS's limit, which the JS/TS analyzer takes none of (bridgeTookNone) and the text-and-secrets sensor reads, its results.json listing on line 2 both a secret (secrets:S6290) and a TypeScript finding (typescript:S1): --first writes, and its data commit is green, the record whole, since the sweep's found and the check's WHOLE use one F-16 selection; its found is the secret alone, and so is the baseline, never the TypeScript finding of the file the analyzer skipped (Design F §3, §5.2; the model's EV-4(c))", () => {
		const R = jpwbRepo('bigleak');
		R.write('src/f.ts', `${PAST_SONARJS}${LINE_LEAK}`);
		R.commit('code', ['src/f.ts']);
		const first = firstOn(R, seamsAt(R, SWEPT_AT, { runFiles: bothListed }));
		expect(first.report, `--first writes: ${first.refused}`).toMatchObject({ outcome: 'written', mode: 'first' });
		const folder = recordOf(first);
		setBaselines(R, [base001(folder)]);
		R.commit('the data commit', [recordDir(folder), BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
		expect(control(R), "the data commit of --first's output: green, its record whole").toEqual([]);
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		const results = recordFile<RunResults>(R, folder, 'results.json');
		expect([rec.notAnalysed, results['src/f.ts']?.findings.map((x) => x.rule), rec.found], 'f.ts not analysed by the JS/TS analyzer, both listed, the secret alone found').toEqual([
			[{ path: 'src/f.ts', kind: 'bridgeTookNone' }],
			['secrets:S6290', 'typescript:S1'],
			[{ rule: 'S6290', code: 'constk="abc";//@SECRET@S1', at: [{ path: 'src/f.ts', line: 2, key: 'secrets:S6290' }] }]
		]);
		expect((JSON.parse(R.read(BASELINE_FILE) ?? 'null') as { readonly findings: unknown }).findings, 'the baseline holds the secret alone').toEqual([
			{ rule: 'S6290', code: 'constk="abc";//@SECRET@S1', count: 1, at: [{ path: 'src/f.ts', line: 2 }] }
		]);
		expect(heldNow(R), 'S6290 held 1, and no TypeScript finding').toEqual({ [HELD_LEAK]: 1 });
	});
});
