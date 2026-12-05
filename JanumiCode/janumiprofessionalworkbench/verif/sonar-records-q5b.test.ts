/**
 * Q5's catch-up tests, census batch B (JAN-SONARCM S4; Design F §3, §5.1, §5.2, §6, §7, §9; the build plan's Q5, "Carry
 * them as tests", and Step 16's part c): the verdicts of the model's scenarios REBASESTOP, NOMARKERS, MARKERSBACK, R8,
 * SW7, RENAME, CHERRY, SQUASH, STASHHEAD and REDOMIXED (`f8scen.py`) that the census by content (2026-11-29, batch B;
 * carry-later 125) found no test holds whole, re-measured on this part's tree first. Each runs through the fake runner
 * and real git in the real layout, asserts Design F's form where the model's differs (the whole list the check gives,
 * where the model accepts any red of a clause; the refusal's own words, where the model looks for a phrase of them), and
 * is seen red under a mutant of the behaviour it pins (specs/step16c.json). One of the records tests' area files (the
 * build plan's Q2; carry-later 150: Q5's catch-up parts go into area files of their own, never the records test); the
 * fixtures are `verif/sonar-records-fixture.ts`'s, shared.
 *
 * Every sweep passes its clock, the engine, the account's names and the home folder (B7: the gate strips USERNAME and
 * USERPROFILE, and Bun names an unnamed user `unknown`), and every sweep whose output is committed asserts the check
 * green after (B13). Every --fit is the command's, with no scan. A history shape two tests share is built once, as a
 * base, and each test takes a copy of it, so that a verdict's red and the way out after it are tests of their own.
 */

import { cpSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASELINE_FILE, OPERATIONS_PAGE, RECORDS_DIR } from '../scripts/sonar/baseline.js';
import { pageRegion, RECORDS_END } from '../scripts/sonar/baseline-history.js';
import { EXIT, type Spawn } from '../scripts/sonar/sweep.js';
import {
	baseOf,
	blockNotGiven,
	commandOn,
	control,
	firstCommitted,
	FIT_SAYS,
	fitOn,
	fitRefused,
	HELD_X,
	HELD_Y,
	heldNow,
	LINE_X,
	LINE_Y,
	MARKERS_MISSING,
	NAMED_BY_NONE,
	notProperOrWhole,
	PAGE_LINES,
	recordsStay,
	reportedFolder,
	seamsAt,
	started,
	textNotGiven,
	WRITE_AFTER,
	WRITE_AT,
	writeCommitted,
	type JpwbRepo
} from './sonar-records-fixture.js';

/** When a fixture's sweep of `day` starts, at `time` (UTC): the model's sweeps go by their day and their clock (f8scen.py). */
const sweptAt = (day: string, time = '09:00:00'): string => `${day}T${time}.000Z`;

/** The model's X fixed (f8scen.py's `'const x = 1;\n'`): the line's finding gone. */
const X_FIXED = 'const x = 1;\n';

/** The model's X and Y, X's line fixed and Y's kept: the fix a later record sees. */
const X_FIXED_Y = `${X_FIXED}${LINE_Y}`;

/** Clause 5's red where a baseline still holds x, which a record in HEAD's history found fixed (Design F §6.5). */
const X_GONE = textNotGiven('S1 `constx=1;//@S1`: the file holds 1, the records give 0');

/** x as a --write reports it new, at line 1 of src/a.ts (Design F §5.2). */
const X_NEW = 'new: S1 `constx=1;//@S1`: 1, at src/a.ts:1';

/** The name the model gives a record folder made by hand (f8scen.py's SW7 and RENAME): a date and eight digits no commit has. */
const HAND_NAMED = 'sweep-2026-11-30-00000000';

/** How a sweep refused before its scan says the check is red (Design F §5.1), before the check's own words. */
const CHECK_RED = 'the check is red, and a sweep records only a tree the check holds green: ';

/**
 * rebase-merge/'s way out as --fit names it (Design F §5.2's states, spelled out here, never imported): the rebase's
 * own words, as the build gives them and the other tests of its states assert them (OPERATION_STATES; carry-later 125).
 */
const REBASE_WAY = 'a rebase: `git rebase --continue` or `--abort`';

/** What the check says of the baseline and the page once BASE-001's record folder has left HEAD's tree (W6-1 RESTOREFIRST's): clause 4's lastSweep block, the records giving none; clause 5's x, its places not the records'; clause 6's cycle lines. */
const WITHOUT_ITS_RECORD: readonly string[] = [blockNotGiven('lastSweep', 'none'), textNotGiven("S1 `constx=1;//@S1`: its places are not the records'"), PAGE_LINES];

/** A record folder's path under the records folder. */
const recordDir = (folder: string): string => `${RECORDS_DIR}/${folder}`;

/** What a --write printed as new: each identity, its count and every place of it in its record (Design F §5.2). */
function newLines(said: string): string[] {
	return said.split('\n').filter((line) => line.startsWith('new: '));
}

/** Whether `name` is in the checkout's git folder (`git rev-parse --path-format=absolute --git-path`), as Design F §5.2 finds an operation's state. */
function inGitFolder(R: JpwbRepo, name: string): boolean {
	return existsSync(R.git('rev-parse', '--path-format=absolute', '--git-path', name).trim());
}

/** HEAD's tree's entry for a record folder, as `git ls-tree --name-only` names it: its path, or '' where HEAD's tree holds none. */
function inHeadTree(R: JpwbRepo, folder: string, commit = 'HEAD'): string {
	return R.git('ls-tree', '--name-only', commit, '--', recordDir(folder)).trim();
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

/** --write refused before its scan, which never starts, and nothing written: its report's reasons. */
function writeRefusedBeforeScan(R: JpwbRepo, at: string): readonly string[] {
	const before = R.git('status', '--porcelain', '--untracked-files=all');
	const seams = seamsAt(R, at);
	let spawned = 0;
	const spawn: Spawn = (args) => {
		spawned += 1;
		return (seams.spawn as Spawn)(args);
	};
	const o = commandOn(R, ['--write'], { ...seams, spawn });
	expect([o.code, o.report?.outcome, spawned], `--write is refused before its scan: ${o.said}`).toEqual([EXIT.REFUSED, 'refused', 0]);
	expect(R.git('status', '--porcelain', '--untracked-files=all'), 'nothing written').toBe(before);
	return o.report?.reasons ?? [];
}

/**
 * The model's side line (f8scen.py): a branch `name` off HEAD, `fixed` written into src/a.ts and committed, its --write
 * at `at` committed there, and main checked out again: its fix, its sweep's commit, and the sweep's record.
 */
function sideLine(R: JpwbRepo, name: string, fixed: string, at: string): { readonly fix: string; readonly sweep: string; readonly folder: string } {
	R.git('checkout', '-q', '-b', name);
	R.write('src/a.ts', fixed);
	const fix = R.commit(`${name} fixes x`, ['src/a.ts']);
	const { folder } = writeCommitted(R, at);
	const sweep = R.head();
	R.git('checkout', '-q', 'main');
	return { fix, sweep, folder };
}

// ── Record folders by name: a hand copy, and a folder moved with git mv (Design F §5.1, §6.2b, §6.2e) ──────────────

/**
 * The model's RENAME (f8scen.py): x at BASE-001; its record folder moved with git mv to sweep-2026-11-30-00000000, and
 * committed. Built once; each test gets a copy, with BASE-001's record folder and its data commit.
 */
function movedCommitted(name: string): { readonly R: JpwbRepo; readonly folder: string; readonly data: string } {
	const made = baseOf('q5b: the record folder moved with git mv, committed', () => {
		const { R, folder, data } = started('base', { 'src/a.ts': LINE_X });
		R.git('mv', '--', recordDir(folder), recordDir(HAND_NAMED));
		R.commitIndex('the record folder renamed with git mv');
		return { R, folder, data };
	});
	return { ...made, R: made.R.copy(name) };
}

describe('record folders by name: a hand copy committed refuses a sweep before its scan, and a folder moved with git mv is red twice, a copy no proper version names and a record that must stay, until the copy is removed and --fit puts the record back (S4; Design F §5.1, §6.2b, §6.2e)', () => {
	it("SW-7 — BASE-001's record folder copied by hand, its four files, under the name sweep-2026-11-30-00000000, and committed: the copy's sweep.json is not proper in that folder, so the check is red, 2b naming the copy with its way out, no proper version names it, git rm -r it; --write is refused before its scan, the check red naming it, and nothing is written; the copy removed as 2b says and committed, green (Design F §5.1, §6.2b)", () => {
		const { R, folder } = started('sw7', { 'src/a.ts': LINE_X });
		cpSync(join(R.root, recordDir(folder)), join(R.root, recordDir(HAND_NAMED)), { recursive: true });
		R.commit('a hand copy of the record folder', [recordDir(HAND_NAMED)]);
		const copied = notProperOrWhole(HAND_NAMED, `its folder is ${HAND_NAMED}; its date and commit name it ${folder}`, NAMED_BY_NONE);
		expect(control(R), 'the hand copy, committed').toEqual([copied]);
		expect(writeRefusedBeforeScan(R, sweptAt('2026-12-18', '12:00:00')), 'refused before its scan: the check red, naming the copy alone').toEqual([`${CHECK_RED}${copied}`]);
		R.git('rm', '-r', '-q', '--', recordDir(HAND_NAMED));
		R.commitIndex('the hand copy removed, as 2b says');
		expect(control(R), 'the copy removed and committed').toEqual([]);
	});

	it("RENAME red — BASE-001's record folder moved with git mv to sweep-2026-11-30-00000000 and committed: the check is red, 2b naming the moved copy, which no proper version names (git rm -r it), and RECORDS STAY naming the original, whose proper version HEAD's tree holds by no name of its own, though the moved copy holds its sweep.json byte for byte; beside them the baseline's lastSweep block and its x, and the page (Design F §3, §6.2b, §6.2e)", () => {
		const { R, folder, data } = movedCommitted('renamered');
		expect(control(R), 'the record folder moved, committed').toEqual([
			notProperOrWhole(HAND_NAMED, `its folder is ${HAND_NAMED}; its date and commit name it ${folder}`, NAMED_BY_NONE),
			recordsStay(folder, data),
			...WITHOUT_ITS_RECORD
		]);
	});

	it("RENAME — then the moved copy removed with git rm -r and committed: RECORDS STAY and the baseline and the page alone, the copy's version, not proper, never red once it has left the tree; --fit puts the record back from BASE-001's data commit, and one commit of what it staged is green, x held as BASE-001 found it: two steps (Design F §3, §5.2, §6.2b, §6.2e)", () => {
		const { R, folder, data } = movedCommitted('rename');
		R.git('rm', '-r', '-q', '--', recordDir(HAND_NAMED));
		R.commitIndex('the moved copy removed, as 2b says');
		expect(control(R), 'the moved copy removed, committed').toEqual([recordsStay(folder, data), ...WITHOUT_ITS_RECORD]);
		const o = fitCommitted(R, 'the moved copy removed, then --fit');
		expect(o.said.split('\n')[0], "the record put back from BASE-001's data commit").toBe(FIT_SAYS.putBack(folder, data).trimEnd());
		expect(heldNow(R), 'x held, as BASE-001 found it').toEqual({ [HELD_X]: 1 });
	});
});

// ── History shapes, read through the rules (Design F §3, §6, §7, §9) ─────────────────────────────────────────────────

/**
 * The model's R8 (f8scen.py): x at BASE-001; a side line fixes x and commits its --write of 2026-12-18, then reverts that
 * sweep's commit and the fix; main commits other work, then merges the side with a true merge (--no-ff), which brings no
 * record into the tree: a second-parent line's record deleted before its merge. Built once; each test gets a copy, with
 * the side's record folder and its sweep's commit.
 */
function revertedSideMerged(name: string): { readonly R: JpwbRepo; readonly folder: string; readonly sweep: string } {
	const made = baseOf("q5b: a side line's record deleted before its merge", () => {
		const { R } = started('base', { 'src/a.ts': LINE_X });
		R.git('checkout', '-q', '-b', 'side');
		R.write('src/a.ts', X_FIXED);
		const fix = R.commit('side fixes x', ['src/a.ts']);
		const { folder } = writeCommitted(R, WRITE_AT);
		const sweep = R.head();
		R.git('revert', '--no-edit', sweep);
		R.git('revert', '--no-edit', fix);
		R.git('checkout', '-q', 'main');
		R.write('src/b.ts', 'export const z = 3;\n');
		R.commit('main: other work', ['src/b.ts']);
		R.git('merge', '--no-ff', '--no-edit', 'side');
		return { R, folder, sweep };
	});
	return { ...made, R: made.R.copy(name) };
}

describe("history shapes through the rules: a second-parent line's record deleted before its merge, a sweep's commit picked alone, a squash whose swept commit is gone, a lane at a stash made with -u, and section 9's redo by git reset --keep (S4; Design F §3, §6, §7, §9)", () => {
	it("R8 — a side line's sweep committed, then that sweep's commit and its fix reverted there, and main merging the side with a true merge (--no-ff), which brings no record into the tree: the side's record, reached only through the merge's second parent, is still evidence, so the check is red, RECORDS STAY naming the side's sweep commit, and clause 5 beside it, main's baseline still holding x (Design F §6, §6.2b's history shapes, §6.2e, §7)", () => {
		const { R, folder, sweep } = revertedSideMerged('r8');
		expect(
			[R.git('log', '-1', '--format=%p').trim().split(' ').length, inHeadTree(R, folder, 'HEAD^1'), inHeadTree(R, folder, 'HEAD^2'), inHeadTree(R, folder)],
			"a true merge, two parents, and neither its first parent, the side's tip nor the merge holds the side's record"
		).toEqual([2, '', '', '']);
		expect(control(R), "red: the side's record stays evidence, and main's baseline is above what the records give").toEqual([recordsStay(folder, sweep), X_GONE]);
	});

	it("R8 next — after that merge, --fit puts the side's record back from its own sweep commit, and one commit of what it staged is green, x not held; then main's next --write reports x, still in main's code, NEW: the side's record bounds it, and none is held (Design F §5.2, §7)", () => {
		const { R, folder, sweep } = revertedSideMerged('r8next');
		const o = fitCommitted(R, "the side's record put back on main");
		expect(o.said.split('\n')[0], "the side's record put back from its own sweep commit").toBe(FIT_SAYS.putBack(folder, sweep).trimEnd());
		expect(heldNow(R), "x not held: the side's record found it fixed").toEqual({});
		const { o: next } = writeCommitted(R, WRITE_AFTER);
		expect([next.code, next.report?.newFindings, newLines(next.said)], "x, still in main's code, is new: the side's record bounds it").toEqual([EXIT.NEW_FINDINGS, 1, [X_NEW]]);
		expect(heldNow(R), 'none held').toEqual({});
	});

	it("CHERRY — x and y at BASE-001; line B fixes x and commits its --write of 2026-12-18; on main, B's sweep commit alone is cherry-picked, without the fix it swept, and applies cleanly: the check is green, B's record proper, whole and listed at its path, and the baseline and the page as B's sweep wrote them; --fit and its commit green; main's next --write reports x, still in main's code, NEW, a safe loss, since the picked record bounds main by B's findings; y alone held (Design F §5.2, §7's cherry-pick)", () => {
		const { R } = started('cherry', { 'src/a.ts': LINE_X + LINE_Y });
		const B = sideLine(R, 'B', X_FIXED_Y, WRITE_AT);
		expect(R.tryGit('cherry-pick', B.sweep).status, "B's sweep commit alone picked onto main: it applies cleanly").toBe(0);
		expect([R.read('src/a.ts'), inHeadTree(R, B.folder)], "main's a.ts still holds x, and main's tree holds B's record").toEqual([LINE_X + LINE_Y, recordDir(B.folder)]);
		expect(control(R), "green: B's record proper, whole and listed at its path, the baseline and the page B's sweep's").toEqual([]);
		fitCommitted(R, "B's sweep commit picked");
		const { o } = writeCommitted(R, WRITE_AFTER);
		expect([o.code, o.report?.newFindings, newLines(o.said)], "x, still in main's code, is new: a safe loss, the picked record bounding main by B's findings").toEqual([EXIT.NEW_FINDINGS, 1, [X_NEW]]);
		expect(heldNow(R), 'y alone held').toEqual({ [HELD_Y]: 1 });
	});

	it("SQUASH — a side line fixes x and commits its --write of 2026-12-18; main runs git merge --squash side and commits it, green; then the side branch is deleted, the reflog expired and git gc --prune=now run, so that the swept commit no longer exists: the check is still green, since nothing it reads needs the swept commit (no tree at a swept commit is read), and x's fall is kept (Design F §6, §7's squash merge; FB-2b, FS-9)", () => {
		const { R } = started('squash', { 'src/a.ts': LINE_X });
		const side = sideLine(R, 'side', X_FIXED, WRITE_AT);
		R.git('merge', '-q', '--squash', 'side');
		R.git('commit', '-q', '-m', 'the side line squashed');
		expect(control(R), 'the squash committed, the side line kept').toEqual([]);
		R.git('branch', '-q', '-D', 'side');
		R.git('reflog', 'expire', '--expire=now', '--all');
		R.git('gc', '-q', '--prune=now');
		expect(
			[side.fix, side.sweep].map((c) => R.tryGit('cat-file', '-e', `${c}^{commit}`).status === 0),
			"the swept commit and the side's sweep commit are no longer in the clone"
		).toEqual([false, false]);
		expect(control(R), 'green: nothing the check reads needs the swept commit').toEqual([]);
		expect(heldNow(R), "x's fall kept").toEqual({});
	});

	it("FIT-9 STASHHEAD — x fixed and committed, --write run and its output left uncommitted, then git stash push -u and git checkout --detach stash@{0}, a lane at the stash commit, read with log.showRoot=false: the stash's untracked-files commit, a root reached as the stash commit's third parent, added the record in HEAD's history, and HEAD's tree lacks it, so the check is red, RECORDS STAY naming that root, beside the baseline and the page the sweep wrote; --fit puts the record back from that root, and one commit of what it staged is green, x's fall kept (Design F §6, §7's stash lane)", () => {
		const { R, folder: base } = started('stashhead', { 'src/a.ts': LINE_X });
		R.write('src/a.ts', X_FIXED);
		R.commit('fix x', ['src/a.ts']);
		const o = commandOn(R, ['--write'], seamsAt(R, sweptAt('2026-12-18', '12:00:00')));
		expect(o.report?.outcome, `--write writes: ${o.refused}`).toBe('written');
		const folder = reportedFolder(o);
		R.git('stash', 'push', '-u', '-q');
		R.git('checkout', '-q', '--detach', 'stash@{0}');
		R.git('config', 'log.showRoot', 'false');
		const untracked = R.git('rev-parse', 'HEAD^3').trim();
		expect(
			[R.git('rev-list', '--parents', '-n', '1', untracked).trim().split(' ').length, inHeadTree(R, folder), inHeadTree(R, folder, untracked)],
			"the stash's untracked-files commit is a root that holds the record, and HEAD's tree lacks it"
		).toEqual([1, '', recordDir(folder)]);
		expect(control(R), 'a lane at the stash commit: red').toEqual([recordsStay(folder, untracked), blockNotGiven('lastSweep', base), textNotGiven("its lastSweep block is not the records'"), PAGE_LINES]);
		const fit = fitCommitted(R, 'the lane at the stash commit');
		expect(fit.said.split('\n')[0], "the record put back from the stash's untracked-files commit").toBe(FIT_SAYS.putBack(folder, untracked).trimEnd());
		expect(heldNow(R), "x's fall kept").toEqual({});
	});

	it("W6-6 REDOMIXED — x at the code commit, then --first and its data commit; a branch t2 at the code commit moves the main line, adding y; main reset to the code commit with git reset --keep, t2 merged, and --first run again a week later: the reset and the merge both succeed, the check is green before --first and after its data commit, and x and y are each held 1, no holder of the dropped data commit left (Design F §5.1, §9's redo)", () => {
		const { R, code } = started('redomixed', { 'src/a.ts': LINE_X });
		R.git('branch', 't2', code);
		R.git('checkout', '-q', 't2');
		R.write('src/b.ts', LINE_Y);
		R.commit('the main line moves (T2)', ['src/b.ts']);
		R.git('checkout', '-q', 'main');
		expect([R.tryGit('reset', '-q', '--keep', code).status, R.tryGit('merge', '--no-edit', 't2').status], "git reset --keep to the code commit, then t2 merged: both succeed").toEqual([0, 0]);
		expect(control(R), "before --first again: no record, no baseline, and the register's baselines empty again").toEqual([]);
		firstCommitted(R, sweptAt('2026-11-25'));
		expect(control(R), "section 9's redo done: green").toEqual([]);
		expect(heldNow(R), 'x and y each held 1').toEqual({ [HELD_X]: 1, [HELD_Y]: 1 });
	});
});

// ── --fit's words, where a commit by hand leaves the state behind (Design F §5.2, §6.6, §7's rebase) ─────────────────

/**
 * The model's REBASESTOP (f8scen.py): x and y at BASE-001; a side line fixes x and commits its --write of 2026-12-18 at
 * 10:00; main commits other work and its own --write of 2026-12-18 at 11:00; main checked out again. Built once; the
 * test gets a copy, with the side's record folder.
 */
function twoLinesSwept(name: string): { readonly R: JpwbRepo; readonly side: string } {
	const made = baseOf('q5b: a side line and main, each swept', () => {
		const { R } = started('base', { 'src/a.ts': LINE_X + LINE_Y });
		const { folder: side } = sideLine(R, 'side', X_FIXED_Y, sweptAt('2026-12-18', '10:00:00'));
		R.write('src/b.ts', 'export const z = 3;\n');
		R.commit('main: other work', ['src/b.ts']);
		writeCommitted(R, sweptAt('2026-12-18', '11:00:00'));
		return { R, side };
	});
	return { ...made, R: made.R.copy(name) };
}

/**
 * The model's NOMARKERS and MARKERSBACK (f8scen.py): x at BASE-001; an edit of the page drops its end marker, and it is
 * committed, so that the work tree's page, the index's and HEAD's each lack it. Built once; each test gets a copy, with
 * the page as BASE-001's data commit holds it.
 */
function markersLostCommitted(name: string): { readonly R: JpwbRepo; readonly page: string } {
	const made = baseOf('q5b: the end marker lost, committed', () => {
		const { R } = started('base', { 'src/a.ts': LINE_X });
		const page = R.read(OPERATIONS_PAGE) ?? '';
		R.write(OPERATIONS_PAGE, page.replace(`${RECORDS_END}\n`, ''));
		R.commit('an edit of the page dropped its end marker', [OPERATIONS_PAGE]);
		return { R, page };
	});
	return { ...made, R: made.R.copy(name) };
}

describe("--fit's words where a commit by hand leaves the state behind: a stop committed inside a rebase, and the page's end marker lost and committed, each refused in its own words with its way out, and the markers' way out run to a green commit (S4; Design F §5.2, §6.6, §7's rebase)", () => {
	it("FIT-5 NOMARKERS — the page's end marker dropped and committed, so that neither the work tree's page nor the index's holds its two markers: the check is red, 6.6 naming its way out, put them back and stage the page (git add); --fit is refused in 6.6's words, the work tree's page judged first, never the index's whole-page words (Design F §5.2, §6.6)", () => {
		const { R } = markersLostCommitted('nomarkers');
		expect(
			[pageRegion(R.read(OPERATIONS_PAGE) ?? ''), pageRegion(R.git('show', `:./${OPERATIONS_PAGE}`))],
			"neither the work tree's page nor the index's holds its two markers"
		).toEqual([undefined, undefined]);
		expect(control(R), 'the end marker lost, committed: 6.6 names its way out').toEqual([MARKERS_MISSING]);
		expect(fitRefused(R, 'the end marker lost, committed'), "--fit refused in 6.6's words: put them back, and stage the page").toBe(FIT_SAYS.markers);
	});

	it("W5-5 MARKERSBACK — the page's end marker dropped and committed, then the page written back with its markers and not staged: the first --fit is refused, the index's page lacking its markers, so the whole page compared, stage the page (git add); once it is staged, --fit writes, and one commit of what it staged is green, the page as BASE-001's data commit holds it, its cycle line between its markers (Design F §5.2, §6.6)", () => {
		const { R, page } = markersLostCommitted('markersback');
		expect(control(R), 'the end marker lost, committed').toEqual([MARKERS_MISSING]);
		R.write(OPERATIONS_PAGE, page);
		expect(fitRefused(R, 'the markers put back, not staged'), "the index's page without its markers: the whole page compared, stage the page").toBe(FIT_SAYS.indexPage);
		R.git('add', '--', OPERATIONS_PAGE);
		fitCommitted(R, 'the markers put back and staged, as 6.6 says');
		expect(
			[R.read(OPERATIONS_PAGE), R.git('show', `HEAD:./${OPERATIONS_PAGE}`)],
			"the page as BASE-001's data commit holds it, its cycle line between its markers, in the work tree and committed"
		).toEqual([page, page]);
	});

	it("FIT-4 REBASESTOP — a side line's sweep commit and main's own, each committed, then git rebase main on the side, which stops at the sweep's commit on the baseline and the page; ours taken for both and the stop committed by hand with git commit, which leaves rebase-merge/ in place: --fit is refused, naming the rebase alone with its way out, git rebase --continue, and puts back, writes and stages nothing; the rebase aborted, the side is green as it was (Design F §5.2, §7's rebase)", () => {
		const { R, side } = twoLinesSwept('rebasestop');
		R.git('checkout', '-q', 'side');
		expect(R.tryGit('rebase', 'main').status, "git rebase main stops at the side's sweep commit").not.toBe(0);
		R.git('checkout', '--ours', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.git('add', '-A', '--', ':/');
		R.git('commit', '-q', '--no-edit');
		expect(
			[inGitFolder(R, 'rebase-merge'), R.git('ls-files', '-u'), inHeadTree(R, side)],
			"the stop committed by hand: rebase-merge/ stays, no conflict is left, and the commit holds the side's record"
		).toEqual([true, '', recordDir(side)]);
		expect(fitRefused(R, 'a stop committed by hand inside the rebase'), 'the rebase, named alone, with its own way out').toBe(FIT_SAYS.operation('rebase-merge', REBASE_WAY));
		R.git('rebase', '--abort');
		expect(control(R), 'the rebase aborted: the side as it was, green').toEqual([]);
	});
});
