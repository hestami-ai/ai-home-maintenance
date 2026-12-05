/**
 * Q5's catch-up tests, census batch A (JAN-SONARCM S4; Design F §0, §3, §4, §5.2, §5.3, §6, §7; the build plan's Q5,
 * "Carry them as tests", and Step 16's part b): the verdicts of the model's scenarios R4, R2, R3, IDEM, EV2, EV6, GO9
 * and S6DEL (`f8scen.py`) that the census by content (2026-11-29, batch A; carry-later 125) found no test holds whole,
 * re-measured on this part's tree first. Each runs through the fake runner and real git in the real layout, asserts
 * Design F's form where the model's differs (the whole list the check gives, where the model accepts any red of a
 * clause), and is seen red under a mutant of the behaviour it pins (specs/step16b.json). One of the records tests' area
 * files (the build plan's Q2; carry-later 150: Q5's catch-up parts go into area files of their own, never the records
 * test); the fixtures are `verif/sonar-records-fixture.ts`'s, shared.
 *
 * Every sweep passes its clock, the engine, the account's names and the home folder (B7: the gate strips USERNAME and
 * USERPROFILE, and Bun names an unnamed user `unknown`), and every sweep whose output is committed asserts the check
 * green after (B13). Every --fit is the command's, with no scan. Each history shape is built once, as a base, and each
 * test takes a copy of it, so that a verdict's red and the way out after it are tests of their own.
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASELINE_FILE, OPERATIONS_PAGE, RECORD_NAMES, RECORDS_DIR, type BaselineFile } from '../scripts/sonar/baseline.js';
import { pageRegion, readHistory } from '../scripts/sonar/baseline-history.js';
import { gitPort } from '../scripts/sonar/census.js';
import { REGISTER_FILE } from '../scripts/sonar/exceptions.js';
import { EXIT } from '../scripts/sonar/sweep.js';
import {
	baseOf,
	blockNotGiven,
	commandOn,
	control,
	FIT_SAYS,
	fitOn,
	HELD_W,
	HELD_X,
	HELD_Y,
	heldNow,
	LINE_W,
	LINE_W_FIXED,
	LINE_X,
	LINE_Y,
	notProperOrWhole,
	PAGE_LINES,
	pinEntry,
	recordsStay,
	reportedFolder,
	seamsAt,
	setExceptions,
	started,
	SWEPT_AT,
	textNotGiven,
	twoPins,
	WHOLE_SOMEWHERE,
	WRITE_AFTER,
	WRITE_AT,
	writeCommitted,
	type JpwbRepo
} from './sonar-records-fixture.js';

/** When a fixture's sweep of `day` starts, at `time` (UTC): the model's sweeps go by their day and their clock (f8scen.py). */
const sweptAt = (day: string, time = '09:00:00'): string => `${day}T${time}.000Z`;

/** The model's X and Y (f8scen.py), X's line fixed and Y's kept: the fix a later record sees. */
const X_FIXED = `const x = 1;\n${LINE_Y}`;

/** Clause 5's red where a baseline still holds x, which a record in HEAD's history found fixed (Design F §6.5). */
const X_GONE = textNotGiven('S1 `constx=1;//@S1`: the file holds 1, the records give 0');

/** x as a --write reports it new, at line 1 of src/a.ts (Design F §5.2). */
const X_NEW = 'new: S1 `constx=1;//@S1`: 1, at src/a.ts:1';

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

// ── Merges: each line's records bound the merge, and a merge that leaves a record out (Design F §7) ─────────────────

/**
 * The model's R4 (f8scen.py), FITMID's shape: x and y at BASE-001; side fixes x and commits its --write of 2026-12-18
 * at 10:00; main commits other work and its own --write of 2026-12-18 at 11:00; main merges side, which stops on the
 * baseline and the page, both taken whole as main has them (`git checkout --ours`), and the merge committed. Built once;
 * each test gets a copy, with the side's record folder and main's.
 */
function mergedOursTaken(name: string): { readonly R: JpwbRepo; readonly side: string; readonly main: string } {
	const made = baseOf('q5a: two swept lines merged, the baseline and the page ours', () => {
		const { R } = started('base', { 'src/a.ts': LINE_X + LINE_Y });
		R.git('checkout', '-q', '-b', 'side');
		R.write('src/a.ts', X_FIXED);
		R.commit('side fixes x', ['src/a.ts']);
		const side = writeCommitted(R, sweptAt('2026-12-18', '10:00:00')).folder;
		R.git('checkout', '-q', 'main');
		R.write('src/b.ts', 'export const z = 3;\n');
		R.commit('main: other work', ['src/b.ts']);
		const main = writeCommitted(R, sweptAt('2026-12-18', '11:00:00')).folder;
		expect(R.tryGit('merge', '--no-edit', 'side').status, 'the merge stops on the baseline and the page').not.toBe(0);
		R.git('checkout', '--ours', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.git('add', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.commitIndex("side merged, the baseline and the page taken whole as main has them");
		return { R, side, main };
	});
	return { ...made, R: made.R.copy(name) };
}

/**
 * The model's side line of R2 and R3 (f8scen.py): x at BASE-001; a branch side fixes x and commits its --write of
 * 2026-12-18, so the side's own ordinary sweep commit adds its record; main checked out again, where nothing moved.
 * Built once; each base after it takes a copy, with the side's record folder and its sweep's commit.
 */
function sideSwept(name: string): { readonly R: JpwbRepo; readonly folder: string; readonly sweep: string } {
	const made = baseOf('q5a: a side line swept, x fixed there', () => {
		const { R } = started('base', { 'src/a.ts': LINE_X });
		R.git('checkout', '-q', '-b', 'side');
		R.write('src/a.ts', 'const x = 1;\n');
		R.commit('side fixes x', ['src/a.ts']);
		const { folder } = writeCommitted(R, WRITE_AT);
		const sweep = R.head();
		R.git('checkout', '-q', 'main');
		return { R, folder, sweep };
	});
	return { ...made, R: made.R.copy(name) };
}

/** The model's R2 (f8scen.py): main merges the side line with `-s ours`, so main's tree keeps neither the side's fix nor its record. */
function mergedSOurs(name: string): ReturnType<typeof sideSwept> {
	const made = baseOf('q5a: the side line merged -s ours', () => {
		const s = sideSwept('base');
		s.R.git('merge', '-q', '-s', 'ours', '--no-edit', 'side');
		return s;
	});
	return { ...made, R: made.R.copy(name) };
}

/**
 * The model's R3 (f8scen.py): main merges the side line with `--no-commit --no-ff`, restores docs and verif as HEAD
 * holds them (`git restore --source=HEAD --staged --worktree`), and commits: the merge keeps the side's fix in a.ts and
 * drops its record, its baseline and its page.
 */
function mergedByRestore(name: string): ReturnType<typeof sideSwept> {
	const made = baseOf('q5a: the side line merged, its record left out by a restore', () => {
		const s = sideSwept('base');
		s.R.git('merge', '-q', '--no-commit', '--no-ff', 'side');
		s.R.git('restore', '--source=HEAD', '--staged', '--worktree', '--', 'docs', 'verif');
		s.R.commitIndex("side merged, its record, baseline and page left out by a restore of main's");
		return s;
	});
	return { ...made, R: made.R.copy(name) };
}

describe("merges through the rules: each line's records bound the merge, a baseline taken whole from one side is red until --fit, and a merge that leaves the other line's record out (-s ours, a restore) is RECORDS STAY until --fit puts it back (S4; Design F §0, §5.2, §6.2e, §6.5, §6.6, §7)", () => {
	it("R4 red — two swept lines merged, the baseline and the page taken whole as main has them, the merge committed: the side's record, now in HEAD's history and tree, found x fixed, so the check is red, clause 5 naming x (the file holds 1, the records give 0) and clause 6 the page, which lacks the side's cycle line; clause 4 is silent, main's lastSweep being the records' newest (Design F §6.5, §6.6, §7's merge)", () => {
		const { R } = mergedOursTaken('r4red');
		expect(control(R), "red until --fit: the side's record bounds x, and the page lacks its line").toEqual([X_GONE, PAGE_LINES]);
	});

	it("R4 back — after that merge and --fit, x written back into a.ts by hand on main and committed: the side's record still bounds x, though main's own newer record (lastSweep) found x, so the next --write reports x NEW and y alone stays held (Design F §5.2, §7)", () => {
		const { R } = mergedOursTaken('r4back');
		fitCommitted(R, 'after the merge commit');
		expect(heldNow(R), "x not held after --fit: the side's record found it fixed").toEqual({ [HELD_Y]: 1 });
		R.write('src/a.ts', LINE_X + LINE_Y);
		R.commit('x written back by hand', ['src/a.ts']);
		const { o } = writeCommitted(R, WRITE_AFTER);
		expect([o.code, o.report?.newFindings, newLines(o.said)], "x, written back, is new: the record after its fix bounds it, whichever record is lastSweep").toEqual([EXIT.NEW_FINDINGS, 1, [X_NEW]]);
		expect(heldNow(R), 'y alone held').toEqual({ [HELD_Y]: 1 });
	});

	it("R2 — a side line's own ordinary sweep commit adds its record, and main merges the side with -s ours, keeping neither its fix nor its record: the record is in HEAD's history, read through the merge, and HEAD's tree holds no version of its folder, so the check is red, RECORDS STAY naming the side's sweep commit, and clause 5 beside it, main's baseline still holding x (Design F §0, §6.2e, §7)", () => {
		const { R, folder, sweep } = mergedSOurs('r2');
		expect(R.git('ls-tree', '--name-only', 'HEAD', '--', recordDir(folder)), "main's tree holds no version of the side's record").toBe('');
		expect(control(R), "red: the side's record stays evidence, and main's baseline is above what the records give").toEqual([recordsStay(folder, sweep), X_GONE]);
	});

	it("R2 fit — then --fit puts the side's record back into main's tree from the side's own sweep commit, which holds it whole, and one commit of what it staged is green, x not held (Design F §5.2, §6.2e)", () => {
		const { R, folder, sweep } = mergedSOurs('r2fit');
		const o = fitOn(R);
		expect([o.code, o.report?.outcome], `--fit writes: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		expect(o.said.split('\n')[0], "the side's record put back from its own sweep commit").toBe(FIT_SAYS.putBack(folder, sweep).trimEnd());
		R.commitIndex("--fit's output: the side's record put back");
		expect(control(R), 'one commit of what --fit staged is green').toEqual([]);
		expect(heldNow(R), 'x is not held').toEqual({});
		expect(
			R.git('ls-tree', '-r', '--name-only', 'HEAD', '--', recordDir(folder))
				.split('\n')
				.filter((l) => l !== ''),
			"the side's record whole in main's tree"
		).toEqual(RECORD_NAMES.map((n) => `${recordDir(folder)}/${n}`).sort());
	});

	it("R3 — main merges the side line with --no-commit --no-ff, restores docs and verif as HEAD holds them, and commits: the merge keeps the side's fix in a.ts and drops its record, so the check is red, RECORDS STAY naming the side's sweep commit, and clause 5 beside it, main's baseline still holding x (Design F §6.2e, §7: '-s ours, a restore')", () => {
		const { R, folder, sweep } = mergedByRestore('r3');
		expect(
			[R.git('show', 'HEAD:./src/a.ts'), R.git('ls-tree', '--name-only', 'HEAD', '--', recordDir(folder))],
			"the merge kept the side's fix and left its record out"
		).toEqual(['const x = 1;\n', '']);
		expect(control(R), "red: the side's record stays evidence, and main's baseline is above what the records give").toEqual([recordsStay(folder, sweep), X_GONE]);
	});

	it("R3 back — after that merge, --fit, its output committed, and x written back into a.ts by hand (the merge had brought the side's fix): the side's record found x fixed, so the next --write reports x NEW, and none is held (Design F §5.2, §7)", () => {
		const { R } = mergedByRestore('r3back');
		fitCommitted(R, "the side's record put back");
		expect(heldNow(R), 'x not held after --fit').toEqual({});
		R.write('src/a.ts', LINE_X);
		R.commit('x written back by hand', ['src/a.ts']);
		const { o } = writeCommitted(R, sweptAt('2027-01-20'));
		expect([o.code, o.report?.newFindings, newLines(o.said)], "x, written back, is new: the side's record bounds it, not BASE-001's").toEqual([EXIT.NEW_FINDINGS, 1, [X_NEW]]);
		expect(heldNow(R), 'none held').toEqual({});
	});
});

// ── --fit on a green tree, and a sweep.json put back alone (Design F §3, §4, §5.2, §6.2b) ─────────────────────────

/**
 * The model's EV2 (f8scen.py): x and y at BASE-001; x fixed and the --write of 2026-12-18 committed (the sweep's
 * commit); git revert of that commit takes the record out of the tree; then its sweep.json alone is put back (`git
 * checkout <the sweep's commit> -- <folder>/sweep.json`) and committed. Built once; each test gets a copy, with the
 * record's folder and the sweep's commit.
 */
function sweepJsonAlone(name: string): { readonly R: JpwbRepo; readonly folder: string; readonly swept: string } {
	const made = baseOf("q5a: a reverted record's sweep.json put back alone", () => {
		const { R } = started('base', { 'src/a.ts': LINE_X + LINE_Y });
		R.write('src/a.ts', X_FIXED);
		R.commit('fix x', ['src/a.ts']);
		const { folder } = writeCommitted(R, WRITE_AT);
		const swept = R.head();
		R.git('revert', '--no-edit', swept);
		R.git('checkout', swept, '--', `${recordDir(folder)}/sweep.json`);
		R.commitIndex("the record's sweep.json put back alone");
		return { R, folder, swept };
	});
	return { ...made, R: made.R.copy(name) };
}

describe('--fit leaves a green tree as it is, and puts a folder back whole from the commit that holds it whole (S4; Design F §3, §4, §5.2, §6.2b)', () => {
	it("IDEM — x twice at BASE-001, one copy fixed and the --write of 2026-12-18 committed, x held 1 of 2: --fit run twice, with no commit, writes the baseline and the page byte for byte as committed each time, leaves nothing to commit, and the check stays green (Design F §0, §4, §5.2)", () => {
		const { R } = started('idem', { 'src/a.ts': LINE_X + LINE_X });
		R.write('src/a.ts', LINE_X);
		R.commit('one of the two copies of x fixed', ['src/a.ts']);
		writeCommitted(R, WRITE_AT);
		expect(heldNow(R), 'the --write lowered x: held 1 of 2').toEqual({ [HELD_X]: 1 });
		const files = [BASELINE_FILE, OPERATIONS_PAGE].map((p) => join(R.root, p));
		const committed = files.map((f) => readFileSync(f));
		for (const run of ['first', 'second']) {
			const o = fitOn(R);
			expect([o.code, o.report?.outcome], `the ${run} --fit writes: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
			expect(
				files.map((f) => readFileSync(f)),
				`after the ${run} --fit, the baseline and the page byte for byte as committed`
			).toEqual(committed);
			expect(R.git('status', '--porcelain', '--untracked-files=all'), `after the ${run} --fit, nothing to commit`).toBe('');
			expect(control(R), `after the ${run} --fit, green`).toEqual([]);
		}
	});

	it("EV-2 red — a sweep's commit reverted, then its sweep.json alone put back and committed: the folder in HEAD's tree is not whole, so 2b names it with its way out, a listed commit holding a proper version whole (--fit), and no RECORDS STAY, HEAD's tree holding a proper version of the folder by name; beside it the reverted baseline's lastSweep block and its x, and the page (Design F §3's WHOLE, §6.2b, §6.4 to §6.6)", () => {
		const { R, folder } = sweepJsonAlone('ev2red');
		expect(control(R), "red: the folder not whole as HEAD's tree holds it, and the baseline and the page not the records'").toEqual([
			notProperOrWhole(folder, 'its run.json is missing, or is not a JSON object', WHOLE_SOMEWHERE),
			blockNotGiven('lastSweep', folder),
			X_GONE,
			PAGE_LINES
		]);
	});

	it("EV-2 fit — then --fit puts the folder back whole from the sweep's commit, the newest listed commit that holds a proper version of it whole, past the newer commit that put its sweep.json back alone; one commit of what it staged is green, and x is not held (Design F §3, §5.2)", () => {
		const { R, folder, swept } = sweepJsonAlone('ev2fit');
		const o = fitOn(R);
		expect([o.code, o.report?.outcome], `--fit writes: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		expect(o.said.split('\n')[0], "put back from the sweep's commit, past the commit that holds the sweep.json alone").toBe(FIT_SAYS.putBack(folder, swept).trimEnd());
		R.commitIndex("--fit's output: the folder put back whole");
		expect(control(R), 'one commit of what --fit staged is green').toEqual([]);
		expect(heldNow(R), 'x not held; y is').toEqual({ [HELD_Y]: 1 });
	});
});

// ── APPROVED by kind, a skipped sweep commit, and a deleted expired entry (Design F §0, §3, §4, §5.3, §7) ────────────

/** The model's P1 (f8scen.py): EXC-001 pins p.ts's `let w = 0;` until 2026-12-01. */
const P1 = pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2026-12-01');

/** Whether a rebase is stopped in this checkout: rebase-merge/ or rebase-apply/ in its git folder (Design F §5.2's states). */
function rebasing(R: JpwbRepo): boolean {
	return ['rebase-merge', 'rebase-apply'].some((d) => existsSync(R.git('rev-parse', '--path-format=absolute', '--git-path', d).trim()));
}

describe("what a record is evidence of: APPROVED is the only proper, whole first version whatever the clocks, a record goes with the commit that adds it, and an expired item stays expired once its entry is deleted (S4; Design F §0, §3, §4, §5.3, §7)", () => {
	it("EV-6 — a --write on the first record's own day whose clock reads 08:30, before the first record's start at 09:00, its output committed: green, since APPROVED compares first versions only and a write record is never one; BASE-001's record is the approved record and, the newest by startedAt, lastSweep too, and the page lists the --write's cycle line before BASE-001's (Design F §4, §6.3, limit 7)", () => {
		const { R, folder: base } = started('ev6', { 'src/a.ts': LINE_X + LINE_Y });
		R.write('src/b.ts', 'export const z = 3;\n');
		R.commit('later work', ['src/b.ts']);
		const at = sweptAt('2026-11-18', '08:30:00');
		expect(at < SWEPT_AT, "the --write's clock reads before the first record's start, on its day").toBe(true);
		const o = commandOn(R, ['--write'], seamsAt(R, at));
		expect(o.report?.outcome, `--write writes: ${o.refused}`).toBe('written');
		const folder = reportedFolder(o);
		R.commit(`the sweep of ${at}`, [recordDir(folder), BASELINE_FILE, OPERATIONS_PAGE]);
		expect(control(R), 'green: a write record that starts before the first record is never the approved record').toEqual([]);
		expect(readHistory(gitPort(R.root)).approved()?.folder, "the approved record is BASE-001's").toBe(base);
		const baseline = JSON.parse(R.read(BASELINE_FILE) ?? '{}') as BaselineFile;
		expect([baseline.approved?.record, baseline.lastSweep?.record], "the baseline's approved block names BASE-001's record, and lastSweep, the newest by startedAt, is BASE-001's too").toEqual([base, base]);
		const lines = pageRegion(R.read(OPERATIONS_PAGE) ?? '')?.lines ?? [];
		expect(
			lines.map((l) => [folder, base].find((f) => l.includes(f))),
			"the page's cycle lines by startedAt: the --write's, at 08:30, first"
		).toEqual([folder, base]);
	});

	it("GO-9 words — a side line's sweep commit and main's own, each committed, then git rebase main on the side, which stops at the sweep's commit, and git rebase --skip: the skipped commit takes its record out of HEAD's history, so no commit there adds it, x is held again though a.ts holds its fix, and the check is green, unable to see the loss: §7's never skip a sweep commit is the only guard (Design F §0, §7's rebase)", () => {
		const { R } = started('go9', { 'src/a.ts': LINE_X + LINE_Y });
		R.git('checkout', '-q', '-b', 'side');
		R.write('src/a.ts', X_FIXED);
		R.commit('side fixes x', ['src/a.ts']);
		const side = writeCommitted(R, sweptAt('2026-12-18', '10:00:00')).folder;
		const sweep = R.head();
		R.git('checkout', '-q', 'main');
		R.write('src/b.ts', 'export const z = 3;\n');
		R.commit('main: other work', ['src/b.ts']);
		writeCommitted(R, sweptAt('2026-12-18', '11:00:00'));
		R.git('checkout', '-q', 'side');
		expect(R.tryGit('rebase', 'main').status, "git rebase main stops at the side's sweep commit").not.toBe(0);
		let skips = 0;
		while (rebasing(R) && skips < 10) {
			R.tryGit('-c', 'core.editor=true', 'rebase', '--skip');
			skips += 1;
		}
		expect([skips, rebasing(R), R.tryGit('merge-base', '--is-ancestor', sweep, 'HEAD').status], "the rebase skipped the sweep's commit and ended: that commit is no longer in HEAD's history").toEqual([1, false, 1]);
		expect(R.read('src/a.ts'), "a.ts holds the side's fix, rebased").toBe(X_FIXED);
		expect(
			readHistory(gitPort(R.root)).adds.filter((a) => a.folder === side),
			"no commit in HEAD's history adds the side's record"
		).toEqual([]);
		expect(heldNow(R), 'x held again: the record that found it fixed went with its commit').toEqual({ [HELD_X]: 1, [HELD_Y]: 1 });
		expect(control(R), "green: the check reads HEAD's history alone, so it cannot see the loss").toEqual([]);
	});

	it("S6DEL — p.ts and q.ts each hold w, EXC-001 pinning p.ts's until 2026-12-01: the --write of 2026-12-18 expires it (held 1); EXC-001 deleted and committed (green: an expired entry may go); then q.ts's twin, never pinned, fixed and committed: the --write of 2027-01-18 holds none and reports p.ts's w NEW, the twin's fix never letting the expired finding back in, since N* reads the 12-18 record's item for good (Design F §3, §5.3)", () => {
		const { R } = twoPins('s6del', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		expect(heldNow(R), 'held 2 at BASE-001').toEqual({ [HELD_W]: 2 });
		writeCommitted(R, WRITE_AT);
		expect(heldNow(R), 'EXC-001 expired by the 12-18 sweep: held 2 − 1').toEqual({ [HELD_W]: 1 });
		setExceptions(R, []);
		R.commit('the expired EXC-001 deleted', [REGISTER_FILE]);
		expect(control(R), "green: an expired entry may go, its record keeping its expiry").toEqual([]);
		R.write('src/q.ts', LINE_W_FIXED);
		R.commit("q.ts's twin, never pinned, fixed", ['src/q.ts']);
		const { o } = writeCommitted(R, WRITE_AFTER);
		expect([o.code, o.report?.newFindings, newLines(o.said)], "p.ts's w is new: held min(2, 2, 1) − 1").toEqual([EXIT.NEW_FINDINGS, 1, ['new: S7 `letw=0;//@S7`: 1, at src/p.ts:1']]);
		expect(heldNow(R), 'none held').toEqual({});
	});
});
