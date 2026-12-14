/**
 * 6.2a's scenarios, the stray rule's (JAN-SONARCM S4; Design F §6.2a, §6.2b, §5.2; the build plan's Step 10, its parts b
 * and c): the model's scenarios of what the record folders, the baseline and the page hold that HEAD does not
 * (`f8scen.py`), each through the fake runner and real git in the real layout, each seen red under its control first
 * (the build plan's §3, "Seen red first"; `controls-map.tsv`). One of the records tests' area files (the build plan's
 * Q2, as part 7c measured it: from Step 8 each step's scenarios go into a file of their own); the fixtures are
 * `verif/sonar-records-fixture.ts`'s, shared, and 6.2a's words are its STRAY_SAYS, spelled out there.
 *
 * Every sweep passes its clock, the engine, the account's names and the home folder (B7: the gate strips USERNAME and
 * USERPROFILE, and Bun names an unnamed user `unknown`), and every sweep whose output is committed asserts the check
 * green after (B13). Where the model sweeps without a commit, the test runs --write through the command and leaves its
 * output in the work tree; each list the check gives is asserted whole, each red with its own way out, never a part of
 * it; and each scenario ends with the check green (its output committed, or its stray dealt with as its red says), so
 * that a broken fixture shows at once.
 */

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASELINE_FILE, OPERATIONS_PAGE, recordJson, RECORDS_DIR, type SweepRecord } from '../scripts/sonar/baseline.js';
import { RECORDS_END } from '../scripts/sonar/baseline-history.js';
import { REGISTER_FILE } from '../scripts/sonar/exceptions.js';
import { EXIT, type Spawn } from '../scripts/sonar/sweep.js';
import {
	base001,
	blockNotGiven,
	commandOn,
	control,
	CYCLE6,
	FIT_SAYS,
	fitOn,
	fitRefused,
	firstCommitted,
	firstOn,
	FIT_WRITE,
	HELD_X,
	HELD_Y,
	heldNow,
	ITEM_BACK,
	jpwbRepo,
	LINE_X,
	LINE_Y,
	MARKERS_MISSING,
	NAMED_BY_NONE,
	NO_FIRST_AT_ALL,
	notListed,
	notProperOrWhole,
	PAGE_LINES,
	recordFile,
	recordOf,
	recordsStay,
	reportedFolder,
	scratchPath,
	seamsAt,
	setBaselines,
	short,
	started,
	STRAY_SAYS,
	SWEPT_AT,
	textNotGiven,
	TWO_FIRSTS_WAY,
	WHOLE_NOWHERE,
	WHOLE_SOMEWHERE,
	WRITE_AT,
	writeCommitted,
	type JpwbRepo
} from './sonar-records-fixture.js';

/** A path under the records folder: a record folder, or a file of it. */
const recordPath = (folder: string, name?: string): string => `${RECORDS_DIR}/${folder}${name === undefined ? '' : `/${name}`}`;

/** A record's four files' paths, in the order git's status lists them (by bytes: README.md, results.json, run.json, sweep.json). */
const fourPaths = (folder: string): string[] => ['README.md', 'results.json', 'run.json', 'sweep.json'].map((n) => recordPath(folder, n));

/** The model's X fixed (f8scen.py's `r.write('src/a.ts', 'const x = 1;\n')`): the line's finding gone. */
const X_FIXED = 'const x = 1;\n';

/** The model's `m.sweep(r, 'write', …, commit=False)`: --write over a fixture's checkout through the command, its output left in the work tree; its record's folder. */
function sweptNotCommitted(R: JpwbRepo, at = WRITE_AT): string {
	const o = commandOn(R, ['--write'], seamsAt(R, at));
	expect(o.report?.outcome, `--write writes: ${o.refused}`).toBe('written');
	return reportedFolder(o);
}

/** The model's `exclude_path` (f8scen.py): a rule appended to this clone's info/exclude (`git rev-parse --git-path`), which no commit holds. */
function exclude(R: JpwbRepo, rule: string): void {
	const path = R.git('rev-parse', '--path-format=absolute', '--git-path', 'info/exclude').trim();
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, rule, { flag: 'a' });
}

/** What the check says of a baseline and a page that hold a later sweep HEAD's tree does not hold (Design F §6.4 to §6.6): clause 4's lastSweep block, the records giving `base` (BASE-001's folder), clause 5's text, first differing at `difference`, and clause 6's cycle lines. */
function laterSweepUnheld(base: string, difference: string): string[] {
	return [blockNotGiven('lastSweep', base), textNotGiven(difference), PAGE_LINES];
}

/** Clause 5's first difference for the model's X once it is fixed and swept: the baseline holds it 0, HEAD's records give 1. */
const X_FELL = 'S1 `constx=1;//@S1`: the file holds 0, the records give 1';

/** 6.2b's red for a folder in HEAD's tree that holds files and no sweep.json (Design F 8.3 §6.2b, Appendix K's 7): git add -f if a rule ignores it, 6.2a's way out for it if the work tree holds it untracked and not ignored, otherwise git rm -r the folder. */
const noSweepJson = (folder: string): string =>
	`RECORDS: ${folder} holds files and no sweep.json: if a rule ignores it, git check-ignore -v -- ${recordPath(folder, 'sweep.json')}, then git add -f; if the work tree holds it untracked and not ignored, 6.2a's way out for it, which 6.2a names; otherwise git rm -r the folder`;

/** A sweep's refusal while the check is red: these words, then the check's reds joined by '; ' (Design F §5.1). */
const CHECK_RED = 'the check is red, and a sweep records only a tree the check holds green: ';

describe("6.2a's scenarios, first group: the status, ignore and stray scenarios of the model, each through the fake runner and real git, each list the check gives asserted whole (S4; Design F §6.2a, §6.2b, §5.2)", () => {
	it("EV-7 UNCOMMITTED — a sweep's output not committed is red until it is: the record's four files, the baseline and the page each named with 6.2a's way out, commit it; committed by its paths with the record left out, still red, the record untracked; all committed, green, and x not held (Design F §6.2a)", () => {
		const { R, folder: base } = started('uncommitted', { 'src/a.ts': LINE_X });
		R.write('src/a.ts', X_FIXED);
		R.commit('fix', ['src/a.ts']);
		const folder = sweptNotCommitted(R);
		expect(control(R), 'swept, not committed').toEqual([
			...fourPaths(folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.commitOutput)),
			STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.edit),
			STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.edit),
			...laterSweepUnheld(base, X_FELL)
		]);
		R.commit('sweep', [BASELINE_FILE, OPERATIONS_PAGE]);
		expect(control(R), 'committed by path, the record left out: still red, the record untracked').toEqual([
			...fourPaths(folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.commitOutput)),
			...laterSweepUnheld(base, X_FELL)
		]);
		R.commit('the record too');
		expect(control(R), 'all committed').toEqual([]);
		expect(heldNow(R), 'x not held').toEqual({});
	});

	it("SW-7 FITUNCOMMITTED — the sweep's commit reverted, then --fit with no commit: --fit's output, the record put back and staged and the baseline and the page written, is red until it is committed, the baseline not HEAD's (Design F §6.2a, §5.2)", () => {
		const { R, folder: base } = started('fituncommitted', { 'src/a.ts': LINE_X + LINE_Y });
		R.write('src/a.ts', `${X_FIXED}${LINE_Y}`);
		R.commit('fix x', ['src/a.ts']);
		const { folder } = writeCommitted(R, WRITE_AT);
		const swept = R.head();
		R.git('revert', '--no-edit', 'HEAD');
		const o = fitOn(R);
		expect([o.code, o.report?.outcome], `--fit writes: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		expect(control(R), "--fit's output not yet committed").toEqual([
			...fourPaths(folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.commitOutput)),
			STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.edit),
			STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.edit),
			recordsStay(folder, swept),
			...laterSweepUnheld(base, "its lastSweep block is not the records'")
		]);
		R.commitIndex("--fit's output, as it staged it");
		expect(control(R), "--fit's output committed").toEqual([]);
		expect(heldNow(R), 'x fell, y held').toEqual({ [HELD_Y]: 1 });
	});

	it("E0 — E0's new file under the records folder, which is no record's, and an edit of a cycle-6 custody file, neither committed: green, since 6.2a reads the two record globs and the baseline alone, and --fit runs beside them (Design F §6.2a, F:L686-687)", () => {
		const { R } = started('e0', { 'src/a.ts': LINE_X });
		R.write(`${RECORDS_DIR}/cycle-6-dispositions.json`, '{"rows": []}\n');
		const custody = `${CYCLE6}/triage-final.json`;
		R.write(custody, (R.read(custody) ?? '').replace('pinned', 'held'));
		expect(R.git('status', '--porcelain', '--untracked-files=all', '--', RECORDS_DIR).split('\n').filter((l) => l !== '').map((l) => l.slice(0, 2)), 'git lists both').toEqual([' M', '??']);
		expect(control(R), "E0's new file and a cycle-6 edit, not committed").toEqual([]);
		const o = fitOn(R);
		expect([o.code, o.report?.outcome], `--fit runs beside them: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		expect(control(R), 'after --fit').toEqual([]);
	});

	it("PLAINSTATUS — under status.showUntrackedFiles=no, a sweep committed with git commit -a leaves its new record untracked: 6.2a names each of its files all the same (--untracked-files=all), and --fit is refused until the record is committed; committed, green (Design F §6.2a, F:L614, L897)", () => {
		const { R, folder: base } = started('plainstatus', { 'src/a.ts': LINE_X });
		R.git('config', 'status.showUntrackedFiles', 'no');
		R.write('src/a.ts', X_FIXED);
		R.commit('fix', ['src/a.ts']);
		const folder = sweptNotCommitted(R);
		R.git('commit', '-q', '-a', '-m', 'git commit -a: the new record left untracked');
		expect(R.git('status', '--porcelain'), "git's own status, under the config, lists nothing").toBe('');
		const reds = fourPaths(folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.commitOutput));
		expect(control(R), 'the record untracked, under status.showUntrackedFiles=no').toEqual([...reds, ...laterSweepUnheld(base, X_FELL)]);
		expect(fitRefused(R, 'an untracked record under status.showUntrackedFiles=no'), '--fit refused until the record is committed').toBe(FIT_SAYS.records(reds));
		R.commit('the record committed', [recordPath(folder)]);
		expect(control(R), 'committed').toEqual([]);
	});

	it("W5-1 FOLDERIGNORE — a sweep's output committed with git add -A after a folder rule (sweep-*/) arrived: the record's folder is left out, and 6.2a names each of its four files (--ignored=traditional, never the folder alone) with its way out, git check-ignore -v names the rule, then git add -f, and --fit refuses; git add -f the record, committed: green, and x stays off (Design F §6.2a, F:L617-626)", () => {
		const { R, folder: base } = started('folderignore', { 'src/a.ts': LINE_X });
		R.write('src/a.ts', X_FIXED);
		R.commit('fix x', ['src/a.ts']);
		const folder = sweptNotCommitted(R);
		exclude(R, 'sweep-*/\n');
		R.commit('the output committed with git add -A, after a folder rule arrived (another worktree wrote it)');
		const named = fourPaths(folder).map((p) => STRAY_SAYS.ignored(p));
		expect(control(R), "committed; the record's folder ignored by a folder rule").toEqual([...named, ...laterSweepUnheld(base, X_FELL)]);
		expect(fitRefused(R, "the record's folder ignored by a folder rule"), '--fit refuses').toBe(FIT_SAYS.records(named));
		R.git('add', '-f', '--', recordPath(folder));
		R.git('commit', '-q', '-m', 'git add -f the record, as the red says');
		expect(control(R), 'after git add -f').toEqual([]);
		expect(heldNow(R), 'x stays off').toEqual({});
	});

	it("FIT-2 IGNORED2 — the sweep, then a rule that ignores sweep.json, then its output added by its paths (the test plan's order, where the model turns the pre-scan off): git add leaves the ignored sweep.json out, silently; 6.2a names it, a rule ignores it, and 2b names the folder that holds no sweep.json; git add -f it, committed: green, and x stays off (Design F §6.2a, §6.2b, F:L698-699)", () => {
		const { R, folder: base } = started('ignored2', { 'src/a.ts': LINE_X });
		R.write('src/a.ts', X_FIXED);
		R.commit('fix x', ['src/a.ts']);
		const folder = sweptNotCommitted(R);
		exclude(R, 'sweep.json\n');
		R.commit('the output by its paths: git add leaves the ignored sweep.json out, silently', [recordPath(folder), BASELINE_FILE, OPERATIONS_PAGE]);
		expect(control(R), 'committed, sweep.json left out by the rule').toEqual([
			STRAY_SAYS.ignored(recordPath(folder, 'sweep.json')),
			noSweepJson(folder),
			...laterSweepUnheld(base, X_FELL)
		]);
		R.git('add', '-f', '--', recordPath(folder, 'sweep.json'));
		R.git('commit', '-q', '-m', 'git add -f the record');
		expect(control(R), 'after git add -f').toEqual([]);
		expect(heldNow(R), 'x stays off').toEqual({});
	});

	it("W5-2 STRAYFIRST — a probe's first record of the code commit, left untracked in the lane beside BASE-001's: 6.2a tells each of its files a second first record, delete the folder, never commit it, and never the sweep's commit it; committed by mistake, APPROVED's red names git reset --keep HEAD~1, and the reset clears it (Design F §6.2a, §6.3)", () => {
		const R = jpwbRepo('strayfirst');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const probe = firstOn(R, seamsAt(R, '2026-11-17T09:00:00.000Z'));
		expect(probe.report, `the probe's --first writes: ${probe.refused}`).toMatchObject({ outcome: 'written', mode: 'first' });
		const folder = recordOf(probe);
		const aside = scratchPath('strayfirstaside');
		cpSync(join(R.root, recordPath(folder)), aside, { recursive: true });
		rmSync(join(R.root, recordPath(folder)), { recursive: true, force: true });
		R.git('checkout', '--', OPERATIONS_PAGE);
		rmSync(join(R.root, BASELINE_FILE));
		const { folder: approved } = firstCommitted(R);
		expect(control(R), "BASE-001's data commit").toEqual([]);
		cpSync(aside, join(R.root, recordPath(folder)), { recursive: true });
		expect(control(R), "a probe's first record left untracked in the lane").toEqual(fourPaths(folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.secondFirst)));
		R.git('add', '--', recordPath(folder));
		R.git('commit', '-q', '-m', 'committed anyway, by mistake');
		const blob = (f: string): string => short(R.git('rev-parse', `HEAD:./${recordPath(f, 'sweep.json')}`).trim());
		expect(control(R), 'committed by mistake').toEqual([
			`APPROVED: 2 first records (${[`${folder}:${blob(folder)}`, `${approved}:${blob(approved)}`].join(', ')}): ${TWO_FIRSTS_WAY}`,
			blockNotGiven('approved', 'none'),
			textNotGiven("its approved block is not the records'"),
			PAGE_LINES
		]);
		R.git('reset', '-q', '--keep', 'HEAD~1');
		expect(control(R), 'git reset --keep HEAD~1, as the red says').toEqual([]);
	});

	it("W5-2 STRAYWRITE — an experiment's sweep, on its branch exp, its record left in the work tree and its baseline and page stashed, seen from main: the sweep of another line, held by exp, never delete the folder (version 7); on exp, the stash popped and the output committed: green; main green, x and y held (Design F §6.2a, F:L653-659)", () => {
		const { R } = started('straywrite', { 'src/a.ts': LINE_X, 'src/b.ts': LINE_Y });
		R.git('checkout', '-q', '-b', 'exp');
		rmSync(join(R.root, 'src/a.ts'));
		const exp = R.commit('an experiment deletes a.ts');
		const folder = sweptNotCommitted(R);
		R.git('stash', 'push', '-q', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.git('checkout', '-q', 'main');
		expect(control(R), "on main with the experiment's uncommitted output").toEqual(fourPaths(folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.otherLine(short(exp), 'refs/heads/exp'))));
		R.git('checkout', '-q', 'exp');
		R.git('stash', 'pop', '-q');
		R.commit('the experiment keeps its own sweep', [recordPath(folder), BASELINE_FILE, OPERATIONS_PAGE]);
		expect(control(R), 'committed on exp').toEqual([]);
		R.git('checkout', '-q', 'main');
		expect(control(R), 'main afterwards').toEqual([]);
		expect(heldNow(R), 'x and y held').toEqual({ [HELD_X]: 1, [HELD_Y]: 1 });
	});

	it("W5-9 JUNKFILE — desktop.ini in a committed record folder: not a record's file, delete it, from 6.2a and from --fit, which refuses with 6.2a's own way out; deleted, green (Design F §6.2a, F:L671-672, §5.2)", () => {
		const { R, folder } = started('junkfile', { 'src/a.ts': LINE_X });
		const junk = recordPath(folder, 'desktop.ini');
		R.write(junk, '[.ShellClassInfo]\n');
		const red = STRAY_SAYS.uncommitted(junk, STRAY_SAYS.junk);
		expect(control(R), 'desktop.ini in a committed record folder').toEqual([red]);
		expect(fitRefused(R, 'desktop.ini in a committed record folder'), "--fit names its own way out").toBe(FIT_SAYS.records([red]));
		rmSync(join(R.root, junk));
		expect(control(R), 'deleted, as it says').toEqual([]);
	});
});

// ── 6.2a's scenarios, second group: the operations, the version 6 and 7 strays, the pending data commit and the found README ──

/** When a fixture's sweep of `day` starts, at `time` (UTC): the model's sweeps go by their day and their clock (f8scen.py). */
const sweptAt = (day: string, time = '09:00:00'): string => `${day}T${time}.000Z`;

/** The model's z (f8scen.py's `'const z = 3; // @S9\n'`): a finding of typescript:S9 on its line; and the line fixed. */
const LINE_Z = 'const z = 3; // @S9\n';
const Z_FIXED = 'const z = 3;\n';

/** The ways out of the operations §5.2 names (F:L297-304) that these scenarios stop in, spelled out here, never imported. */
const OPERATION_WAY = {
	SQUASH_MSG: 'a squash merge: commit it if anything is staged; otherwise, or to drop it, `git reset --merge`, which keeps unstaged and untracked work',
	'rebase-merge': 'a rebase: `git rebase --continue` or `--abort`',
	CHERRY_PICK_HEAD: 'a cherry-pick: commit it, or `git cherry-pick --continue`'
} as const;

/** Clause 1's red for a baseline file before any record (Design F §6.1; W6-6). */
const BEFORE_FILE = 'BEFORE: a baseline file, and no record: delete it (git rm it if HEAD holds it)';

/** What JavaScript's JSON.parse says of a text that is not JSON, as clause 7's BASE-001 red quotes it for a baseline an operation left with its conflict marked. */
function notJsonBecause(text: string): string {
	try {
		JSON.parse(text);
		return 'it parses';
	} catch (e) {
		return e instanceof Error ? e.message : String(e);
	}
}

/**
 * What the check says while an operation stopped on the baseline and the page (Design F §6): 6.2a names the operation
 * alone, first, with its own way out (F:L619-623, L747-748); clause 5 finds the conflicted baseline not in its form, 6
 * the conflicted cycle lines not HEAD's tree's records', and 7's BASE-001 its baseline file not JSON (clause 4 reads only
 * a baseline that parses).
 */
function stoppedOn(R: JpwbRepo, name: keyof typeof OPERATION_WAY): string[] {
	return [
		STRAY_SAYS.operation(name, OPERATION_WAY[name]),
		textNotGiven('it is not in its form'),
		PAGE_LINES,
		`REGISTER: BASE-001: ${BASELINE_FILE} is not JSON: ${notJsonBecause(R.read(BASELINE_FILE) ?? '')}`
	];
}

/**
 * The model's `fit(r)` (f8scen.py): --fit through the command, with no scan, written; then one commit of the index as
 * --fit staged it (no `git add`), and the check green after (B13).
 */
function fitCommitted(R: JpwbRepo, what: string): void {
	const o = fitOn(R);
	expect([o.code, o.report?.outcome], `${what}: --fit writes: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
	R.commitIndex(`--fit's output: ${what}`);
	expect(control(R), `${what}: one commit of what --fit staged is green`).toEqual([]);
}

/** The model's side line (f8scen.py): a branch `name` off the data commit that fixes x, its sweep committed there, and main checked out again: its fix and its sweep's commit, and the sweep's record. */
function sideSwept(R: JpwbRepo, name: string, at: string): { readonly fix: string; readonly sweep: string; readonly folder: string } {
	R.git('checkout', '-q', '-b', name);
	R.write('src/a.ts', `${X_FIXED}${LINE_Y}`);
	const fix = R.commit(`${name} fixes x`, ['src/a.ts']);
	const { folder } = writeCommitted(R, at);
	const sweep = R.head();
	R.git('checkout', '-q', 'main');
	return { fix, sweep, folder };
}

/** The model's x fixed on HEAD's line (`r.write('src/a.ts', 'const x = 1;\n' + Y)`, `r.commit('fix x')`), then --write through the command with its output left in the work tree: its record's folder. */
function fixedThenSwept(R: JpwbRepo): string {
	R.write('src/a.ts', `${X_FIXED}${LINE_Y}`);
	R.commit('fix x', ['src/a.ts']);
	return sweptNotCommitted(R);
}

/** The reds 6.2a gives each of a record's four files, each with the same way out. */
const eachFile = (folder: string, way: string): string[] => fourPaths(folder).map((p) => STRAY_SAYS.uncommitted(p, way));

/**
 * The model's PENDINGDATA (f8scen.py), one shape: the code committed, `--first` with no commit and BASE-001 written into
 * the register naming its record (the model's `add_base001`), the register committed first in shape `two`; the check
 * while the data commit is being made, whole; then the data commit, green.
 */
function pendingData(shape: 'one' | 'two'): void {
	const R = jpwbRepo(`pendingdata${shape}`);
	R.write('src/a.ts', LINE_X);
	R.commit('code', ['src/a.ts']);
	const o = firstOn(R, seamsAt(R, SWEPT_AT));
	expect(o.report, `--first writes: ${o.refused}`).toMatchObject({ outcome: 'written', mode: 'first' });
	const folder = recordOf(o);
	setBaselines(R, [base001(folder)]);
	if (shape === 'two') R.commit("the data commit's register item first", [REGISTER_FILE]);
	expect(control(R), `the data commit being made in ${shape} commit(s), the record not yet committed`).toEqual([
		...eachFile(folder, STRAY_SAYS.commitData),
		STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.none),
		STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.edit)
	]);
	R.commit('the data commit', [recordPath(folder), BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
	expect(control(R), 'committed').toEqual([]);
}

describe("6.2a's scenarios, second group: the operation, version 6 and 7 stray, pending data commit and found README scenarios of the model, each through the fake runner and real git, each list the check gives asserted whole (S4; Design F §6.2a, §6.1, §6.2b, §5.2)", () => {
	it("W6-1 SQUASHDEL — a side line's sweep committed, then git merge --squash side on main, before its commit: 6.2a names the squash alone (SQUASH_MSG, its own way out), never delete the folder, and clauses 4 to 6 the squashed baseline and page; --fit refuses, naming the squash alone; committed as the check says: green, x's fall kept (Design F §6.2a, F:L619-623, §5.2)", () => {
		const { R, folder: base } = started('squashdel', { 'src/a.ts': LINE_X + LINE_Y });
		sideSwept(R, 'side', WRITE_AT);
		R.git('merge', '-q', '--squash', 'side');
		expect(control(R), 'git merge --squash side, before its commit').toEqual([STRAY_SAYS.operation('SQUASH_MSG', OPERATION_WAY.SQUASH_MSG), ...laterSweepUnheld(base, X_FELL)]);
		expect(fitRefused(R, 'the squash before its commit'), '--fit refuses, naming the squash alone').toBe(FIT_SAYS.operation('SQUASH_MSG', OPERATION_WAY.SQUASH_MSG));
		R.git('commit', '-q', '-m', 'the squash, committed as the check says');
		expect(control(R), 'the squash committed').toEqual([]);
		expect(heldNow(R), "x's fall kept").toEqual({ [HELD_Y]: 1 });
	});

	it("W6-1 REBASEDEL — a topic line's sweep and main's own, each committed, then git rebase main on the topic, which stops at the sweep's commit on the baseline and the page: the check names the rebase alone in 6.2a, never delete the folder, first; ours taken and the rebase continued, then --fit: green, x's and z's falls both kept (Design F §6.2a, F:L619-623, L747-749)", () => {
		const { R } = started('rebasedel', { 'src/a.ts': LINE_X + LINE_Y, 'src/b.ts': LINE_Z });
		sideSwept(R, 'topic', sweptAt('2026-12-18', '10:00:00'));
		R.write('src/b.ts', Z_FIXED);
		R.commit('main fixes z', ['src/b.ts']);
		writeCommitted(R, sweptAt('2026-12-19', '10:00:00'));
		R.git('checkout', '-q', 'topic');
		expect(R.tryGit('rebase', 'main').status, "git rebase main stops at the sweep's commit").not.toBe(0);
		expect(control(R), "the rebase stopped on the baseline and the page: 6.2a names it alone, first").toEqual(stoppedOn(R, 'rebase-merge'));
		R.git('checkout', '--ours', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.git('add', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.git('-c', 'core.editor=true', 'rebase', '--continue');
		fitCommitted(R, 'the rebase continued, ours taken');
		expect(heldNow(R), "x's and z's falls both kept").toEqual({ [HELD_Y]: 1 });
	});

	it("W6-1 RESTOREFIRST — BASE-001's record folder removed by mistake and committed: RECORDS STAY; --fit puts it back, staged, and before its commit 6.2a tells each of its files commit it (the sweep's or --fit's output: its sweep.json blob is one the history lists at that path), never a second first record; committed: green (Design F §6.2a, F:L629-630, §6.2e, §5.2)", () => {
		const { R, folder, data } = started('restorefirst', { 'src/a.ts': LINE_X });
		R.git('rm', '-r', '-q', '--', recordPath(folder));
		R.commit("BASE-001's record folder removed by mistake");
		const gone = [recordsStay(folder, data), blockNotGiven('lastSweep', 'none'), textNotGiven("S1 `constx=1;//@S1`: its places are not the records'"), PAGE_LINES];
		expect(control(R), 'the first record removed, and committed').toEqual(gone);
		const o = fitOn(R);
		expect([o.code, o.report?.outcome], `--fit puts it back: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		expect(control(R), "--fit's restore, before its commit").toEqual([...eachFile(folder, STRAY_SAYS.commitOutput), ...gone]);
		R.commitIndex("--fit's restore, committed");
		expect(control(R), 'committed').toEqual([]);
		expect(heldNow(R), 'x held, as BASE-001 found it').toEqual({ [HELD_X]: 1 });
	});

	it("W6-1 PICKSTOP — a side line's fix and its sweep's commit cherry-picked onto main after main's own sweep, stopped at the sweep's commit on the baseline and the page: the check names the pick alone in 6.2a (CHERRY_PICK_HEAD, the first of the states found), never delete the folder, first; ours taken and the pick continued, then --fit: green, x's fall kept (Design F §6.2a, F:L619-623, §5.2)", () => {
		const { R } = started('pickstop', { 'src/a.ts': LINE_X + LINE_Y, 'src/b.ts': LINE_Z });
		const side = sideSwept(R, 'side', sweptAt('2026-12-18', '10:00:00'));
		R.write('src/b.ts', Z_FIXED);
		R.commit('main fixes z', ['src/b.ts']);
		writeCommitted(R, sweptAt('2026-12-19', '10:00:00'));
		expect(R.tryGit('cherry-pick', side.fix, side.sweep).status, "git cherry-pick <fix> <sweep> stops at the sweep's commit").not.toBe(0);
		expect(control(R), 'the pick stopped on the baseline and the page: 6.2a names it alone, first').toEqual(stoppedOn(R, 'CHERRY_PICK_HEAD'));
		R.git('checkout', '--ours', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.git('add', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.git('-c', 'core.editor=true', 'cherry-pick', '--continue');
		fitCommitted(R, 'the pick continued, ours taken');
		expect(heldNow(R), "x's fall kept").toEqual({ [HELD_Y]: 1 });
	});

	it("W6-5 CARRIED — a work line's sweep, its record left in the work tree and its baseline and page stashed, seen from main: the sweep of another line, held by work, commit it on its swept commit, never here, never delete the folder; on work, the stash popped and the output committed: both lines green, x off on work (Design F §6.2a, F:L653-659)", () => {
		const { R } = started('carried', { 'src/a.ts': LINE_X + LINE_Y });
		R.git('checkout', '-q', '-b', 'work');
		R.write('src/a.ts', `${X_FIXED}${LINE_Y}`);
		const fix = R.commit('work fixes x', ['src/a.ts']);
		const folder = sweptNotCommitted(R);
		R.git('stash', 'push', '-q', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.git('checkout', '-q', 'main');
		expect(control(R), "on main, work's uncommitted record carried across the checkout").toEqual(eachFile(folder, STRAY_SAYS.otherLine(short(fix), 'refs/heads/work')));
		R.git('checkout', '-q', 'work');
		R.git('stash', 'pop', '-q');
		R.commit('the record committed on its own line, as the check says', [recordPath(folder), BASELINE_FILE, OPERATIONS_PAGE]);
		expect(control(R), 'committed on work').toEqual([]);
		expect(heldNow(R), 'x off on work').toEqual({ [HELD_Y]: 1 });
		R.git('checkout', '-q', 'main');
		expect(control(R), 'main afterwards').toEqual([]);
	});

	it("W6-5 AMENDBEFORE — the swept commit's message amended before its sweep was committed: the record's commit is no longer HEAD or an ancestor, but its JPWB tree is HEAD's outside the sweep's outputs, so 6.2a tells its files commit it (the sweep's or --fit's output), never delete the folder; committed on the amended commit: green, x's fall kept (Design F §6.2a, F:L646-650)", () => {
		const { R, folder: base } = started('amendbefore', { 'src/a.ts': LINE_X + LINE_Y });
		const folder = fixedThenSwept(R);
		R.git('commit', '-q', '--amend', '-m', 'fix x (its message reworded before the sweep was committed)');
		expect(control(R), 'the swept commit amended, its message only').toEqual([
			...eachFile(folder, STRAY_SAYS.commitOutput),
			STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.edit),
			STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.edit),
			...laterSweepUnheld(base, X_FELL)
		]);
		R.commit('the output committed on the amended commit', [recordPath(folder), BASELINE_FILE, OPERATIONS_PAGE]);
		expect(control(R), 'committed').toEqual([]);
		expect(heldNow(R), "x's fall kept").toEqual({ [HELD_Y]: 1 });
	});

	it("B6-5 STRAYGONE — an experiment's sweep, its record left in the work tree, its baseline and page stashed, then the stash dropped and its branch deleted, seen from main: the sweep of a commit no local line holds, delete the folder, never commit it; deleted: green, x and y held (Design F §6.2a, F:L660-661)", () => {
		const { R } = started('straygone', { 'src/a.ts': LINE_X, 'src/b.ts': LINE_Y });
		R.git('checkout', '-q', '-b', 'exp');
		rmSync(join(R.root, 'src/a.ts'));
		const exp = R.commit('an experiment deletes a.ts');
		const folder = sweptNotCommitted(R);
		R.git('stash', 'push', '-q', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.git('checkout', '-q', 'main');
		R.git('branch', '-q', '-D', 'exp');
		R.git('stash', 'drop', '-q');
		expect(control(R), "on main, a record of a commit no local line holds (the experiment's branch deleted)").toEqual(eachFile(folder, STRAY_SAYS.noLine(short(exp))));
		rmSync(join(R.root, recordPath(folder)), { recursive: true, force: true });
		expect(control(R), 'deleted, as the red says').toEqual([]);
		expect(heldNow(R), 'x and y stay held').toEqual({ [HELD_X]: 1, [HELD_Y]: 1 });
	});

	it("B6-5 UNKNOWNCOMMIT — a record folder copied in from another clone, of a commit this clone does not hold: the sweep of a commit this clone does not hold, delete the folder, never commit it, the commit's existence asked first; deleted: green, x held (Design F §6.2a, F:L642-645)", () => {
		const { R } = started('unknowncommit', { 'src/a.ts': LINE_X });
		const { R: other } = started('unknowncommitother', { 'src/a.ts': LINE_X });
		other.write('src/a.ts', X_FIXED);
		const fix = other.commit('another clone fixes x', ['src/a.ts']);
		const folder = sweptNotCommitted(other);
		cpSync(join(other.root, recordPath(folder)), join(R.root, recordPath(folder)), { recursive: true });
		expect(R.tryGit('cat-file', '-e', `${fix}^{commit}`).status, 'this clone does not hold the commit').not.toBe(0);
		expect(control(R), 'a record folder copied in from another clone, of a commit this clone lacks').toEqual(eachFile(folder, STRAY_SAYS.unheld(short(fix))));
		rmSync(join(R.root, recordPath(folder)), { recursive: true, force: true });
		expect(control(R), 'deleted, as the red says').toEqual([]);
		expect(heldNow(R), 'x stays held').toEqual({ [HELD_X]: 1 });
	});

	it("W6-6 BEFOREWAYS — a stray baseline file before any record: clause 1 says delete it, and 6.2a, HEAD holding none, commit it with the record --first wrote or delete it, never git checkout HEAD -- it; deleted: green (Design F §6.1, §6.2a, F:L681-683)", () => {
		const R = jpwbRepo('beforeways');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		R.write(BASELINE_FILE, '{}\n');
		expect(control(R), 'a stray baseline file before any record').toEqual([STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.none), BEFORE_FILE]);
		rmSync(join(R.root, BASELINE_FILE));
		expect(control(R), 'deleted, as the red says').toEqual([]);
	});

	it("W6-4 RMTHENFIT — a sweep's record committed without its README.md: 6.2b, no listed commit holds it whole, git rm -r it and commit, then --fit; followed word for word, the removal staged is 6.2b's own way out in 6.2a (commit the removal, then --fit), then committed, then --fit: green, and x's fall stays, the record's evidence (Design F §6.2b, §6.2a, F:L678-679, L695-697)", () => {
		const { R, folder: base } = started('rmthenfit', { 'src/a.ts': LINE_X + LINE_Y });
		const folder = fixedThenSwept(R);
		rmSync(join(R.root, recordPath(folder, 'README.md')));
		R.commit('the output without its README', [recordPath(folder), BASELINE_FILE, OPERATIONS_PAGE]);
		const notWhole = notProperOrWhole(folder, 'its README.md is missing', WHOLE_NOWHERE);
		expect(control(R), 'a record committed without its README.md').toEqual([notWhole]);
		R.git('rm', '-r', '-q', '--', recordPath(folder));
		expect(control(R), 'git rm -r it, as 6.2b says: the removal staged').toEqual([...['results.json', 'run.json', 'sweep.json'].map((n) => STRAY_SAYS.uncommitted(recordPath(folder, n), STRAY_SAYS.removal)), notWhole]);
		R.commitIndex('the removal committed, as 6.2b says');
		expect(control(R), "the removal committed: the baseline and the page are --fit's to write").toEqual(laterSweepUnheld(base, "its lastSweep block is not the records'"));
		fitCommitted(R, 'then --fit, as 6.2b says');
		expect(heldNow(R), "x's fall stays").toEqual({ [HELD_Y]: 1 });
	});

	it("W6-4 MARKERSLOST — an uncommitted prose edit of the page that also lost its end marker: 6.6's way out alone, put the markers back and stage the page, then --fit, and 6.2a says nothing of the page; done word for word: green, the prose edit kept (Design F §6.2a, F:L684-685, §6.6)", () => {
		const { R } = started('markerslost', { 'src/a.ts': LINE_X });
		const edited = (R.read(OPERATIONS_PAGE) ?? '').replace('Prose the page keeps.', 'Prose the page keeps, edited.');
		R.write(OPERATIONS_PAGE, edited.replace(`${RECORDS_END}\n`, ''));
		expect(control(R), 'an uncommitted prose edit that also lost the end marker').toEqual([MARKERS_MISSING]);
		R.write(OPERATIONS_PAGE, edited);
		R.git('add', '--', OPERATIONS_PAGE);
		fitCommitted(R, 'the markers put back and the page staged, as 6.6 says');
		expect(R.read(OPERATIONS_PAGE), 'the prose edit kept').toBe(edited);
	});

	it("B6-2 STRAYANCESTOR bypath — a sweep's baseline and page committed by their paths first, its record left in the work tree, HEAD one commit past the swept commit: a sweep of an ancestor of HEAD, commit it (the sweep's or --fit's output), never delete it or carry it to another line; committed: green, x's fall kept (Design F §6.2a, F:L646-650)", () => {
		const { R, folder: base } = started('strayancbypath', { 'src/a.ts': LINE_X + LINE_Y });
		const folder = fixedThenSwept(R);
		R.commit('the baseline and the page committed by their paths first', [BASELINE_FILE, OPERATIONS_PAGE]);
		expect(control(R), 'the record left uncommitted, HEAD one commit past the swept commit').toEqual([...eachFile(folder, STRAY_SAYS.commitOutput), ...laterSweepUnheld(base, X_FELL)]);
		R.commit('the record committed', [recordPath(folder)]);
		expect(control(R), 'committed').toEqual([]);
		expect(heldNow(R), "x's fall kept").toEqual({ [HELD_Y]: 1 });
	});

	it("B6-2 STRAYANCESTOR otherwork — other work committed first, the sweep's output left in the work tree, HEAD one commit past the swept commit and its tree another outside the sweep's outputs: a sweep of an ancestor of HEAD, commit it (the sweep's or --fit's output), never delete it or carry it to another line; committed: green, x's fall kept (Design F §6.2a, F:L646-650)", () => {
		const { R, folder: base } = started('strayancotherwork', { 'src/a.ts': LINE_X + LINE_Y });
		const folder = fixedThenSwept(R);
		R.write('notes.md', 'other work\n');
		R.commit('other work committed first', ['notes.md']);
		expect(control(R), 'the output left uncommitted, HEAD one commit past the swept commit').toEqual([
			...eachFile(folder, STRAY_SAYS.commitOutput),
			STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.edit),
			STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.edit),
			...laterSweepUnheld(base, X_FELL)
		]);
		R.commit('the record committed', [recordPath(folder), BASELINE_FILE, OPERATIONS_PAGE]);
		expect(control(R), 'committed').toEqual([]);
		expect(heldNow(R), "x's fall kept").toEqual({ [HELD_Y]: 1 });
	});

	it("W7-1 PROBEFIRSTPRE — a probe's first record of the code K, carried into M, S4's final tree, before BASE-001: a first record of another commit (K), not this tree's recorded sweep, delete the folder, never commit it; deleted, and the recorded sweep made on M: green, BASE-001 M's, y held and x not (Design F §6.2a, F:L636-641)", () => {
		const R = jpwbRepo('probefirstpre');
		R.write('src/a.ts', LINE_X + LINE_Y);
		const k = R.commit('K: the code a probe swept', ['src/a.ts']);
		const probe = firstOn(R, seamsAt(R, '2026-11-17T09:00:00.000Z'));
		expect(probe.report, `the probe's --first writes: ${probe.refused}`).toMatchObject({ outcome: 'written', mode: 'first' });
		const folder = recordOf(probe);
		const aside = scratchPath('probefirstpreaside');
		cpSync(join(R.root, recordPath(folder)), aside, { recursive: true });
		rmSync(join(R.root, recordPath(folder)), { recursive: true, force: true });
		R.git('checkout', '--', OPERATIONS_PAGE);
		rmSync(join(R.root, BASELINE_FILE));
		R.write('src/a.ts', `${X_FIXED}${LINE_Y}`);
		R.commit("M: S4's final tree (x fixed)", ['src/a.ts']);
		cpSync(aside, join(R.root, recordPath(folder)), { recursive: true });
		expect(control(R), "a probe's first record of the ancestor K, carried into M before BASE-001").toEqual(eachFile(folder, STRAY_SAYS.otherFirst(short(k))));
		rmSync(join(R.root, recordPath(folder)), { recursive: true, force: true });
		firstCommitted(R);
		expect(control(R), 'deleted, as the red says; the recorded sweep made on M').toEqual([]);
		expect(heldNow(R), "BASE-001 is M's: y held, x not").toEqual({ [HELD_Y]: 1 });
	});

	it("W7-3 FOLDAMEND — git commit -a --amend folds the sweep's baseline and page into the swept commit, its record left untracked: the trees compared without the sweep's own outputs are the same, so 6.2a tells its files commit it (the sweep's or --fit's output), never delete the folder; committed: green, x's fall kept (Design F §6.2a, F:L646-650)", () => {
		const { R, folder: base } = started('foldamend', { 'src/a.ts': LINE_X + LINE_Y });
		const folder = fixedThenSwept(R);
		R.git('commit', '-q', '-a', '--amend', '--no-edit');
		expect(control(R), "git commit -a --amend: the sweep's baseline and page folded into the swept commit, the record untracked").toEqual([...eachFile(folder, STRAY_SAYS.commitOutput), ...laterSweepUnheld(base, X_FELL)]);
		R.commit('the record committed', [recordPath(folder)]);
		expect(control(R), 'committed').toEqual([]);
		expect(heldNow(R), "x's fall kept").toEqual({ [HELD_Y]: 1 });
	});

	it("W7-4 PICKN — git cherry-pick -n of a side line's fix and its sweep's commit onto main: staged, and no state file: the folder's files all staged, none untracked, its sweep.json blob one a local ref's commit adds there, so git staged it: commit it, never another line's sweep; the picks committed, then --fit: green, x's fall kept (Design F §6.2a, F:L651-652; R21)", () => {
		const { R, folder: base } = started('pickn', { 'src/a.ts': LINE_X + LINE_Y });
		const side = sideSwept(R, 'side', sweptAt('2026-12-18', '10:00:00'));
		R.git('cherry-pick', '-n', side.fix, side.sweep);
		expect(control(R), 'git cherry-pick -n <fix> <sweep>: staged, and no state file').toEqual([
			...eachFile(side.folder, STRAY_SAYS.commitStaged),
			STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.edit),
			STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.edit),
			...laterSweepUnheld(base, X_FELL)
		]);
		R.git('commit', '-q', '-m', 'the picks, committed');
		fitCommitted(R, 'the picks committed');
		expect(heldNow(R), "x's fall kept").toEqual({ [HELD_Y]: 1 });
	});

	it("W7-2 WIPCARRY — a lane detached on a wip line sweeps, its record left in the work tree and its baseline and page stashed, seen from main: the sweep of another line, held by wip/lane, commit it on its swept commit, never here, never delete the folder; detached on its swept commit, the stash popped, committed and the wip line moved to it (git update-ref): both lines green, x off on the wip line (Design F §6.2a, F:L653-659)", () => {
		const { R } = started('wipcarry', { 'src/a.ts': LINE_X + LINE_Y });
		R.git('checkout', '-q', '--detach');
		R.write('src/a.ts', `${X_FIXED}${LINE_Y}`);
		const lane = R.commit('a lane, detached on a wip line, fixes x', ['src/a.ts']);
		R.git('update-ref', 'refs/wip/lane', lane);
		const folder = sweptNotCommitted(R);
		R.git('stash', 'push', '-q', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.git('checkout', '-q', 'main');
		expect(control(R), "on main, the wip lane's uncommitted record carried across the checkout").toEqual(eachFile(folder, STRAY_SAYS.otherLine(short(lane), 'refs/wip/lane')));
		R.git('checkout', '-q', '--detach', lane);
		R.git('stash', 'pop', '-q');
		const swept = R.commit('the record committed on its swept commit, as the check says', [recordPath(folder), BASELINE_FILE, OPERATIONS_PAGE]);
		R.git('update-ref', 'refs/wip/lane', swept);
		expect(control(R), 'the wip line, after its commit').toEqual([]);
		expect(heldNow(R), 'x off on the wip line').toEqual({ [HELD_Y]: 1 });
		R.git('checkout', '-q', 'main');
		expect(control(R), 'main afterwards').toEqual([]);
	});

	it("W7-8 NEWSCHEMA — a record of a newer jpwb-sonar-sweep schema carried into a line with the older reader: a record of a schema this reader does not know, commit it on the line whose reader wrote it, never here; committed on a line of its own with this reader, it is red there, 2b and 2d, wherever it is; main, the folder gone with that line: green (Design F §6.2a, F:L631-633, §6.2d)", () => {
		const { R } = started('newschema', { 'src/a.ts': LINE_X });
		const folder = sweptNotCommitted(R);
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		R.write(recordPath(folder, 'sweep.json'), recordJson({ ...rec, schema: 'jpwb-sonar-sweep/2' }));
		R.git('checkout', '--', BASELINE_FILE, OPERATIONS_PAGE);
		expect(control(R), 'a record of a newer schema, carried into a line with the older reader').toEqual(eachFile(folder, STRAY_SAYS.newerSchema));
		R.git('checkout', '-q', '-b', 'newer');
		R.commit("the newer schema's record, committed on a line of its own", [recordPath(folder)]);
		const blob = short(R.git('rev-parse', `HEAD:./${recordPath(folder, 'sweep.json')}`).trim());
		expect(control(R), 'committed there, with this reader: red wherever it is').toEqual([
			notProperOrWhole(folder, 'a schema this reader does not know', NAMED_BY_NONE),
			`RECORDS: ${folder}'s sweep.json ${blob} is of a jpwb-sonar-sweep schema this reader does not know: red wherever it is, until a package gives this reader that schema`
		]);
		R.git('checkout', '-q', 'main');
		expect(control(R), 'main, the folder gone with its line').toEqual([]);
	});

	it("W7-5 FITREPAIR — a record's sweep.json edited by hand and committed (2b: not as any commit added it), then --fit's repair, before its commit: the staged change leaves the index's folder as the data commit holds it whole, so 6.2a says commit it (--fit's output), never git checkout HEAD -- it, which would undo the repair; committed: green (Design F §6.2a, F:L673-675, §5.2)", () => {
		const { R, folder } = started('fitrepair', { 'src/a.ts': LINE_X });
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		R.write(recordPath(folder, 'sweep.json'), recordJson({ ...rec, outcome: { ...rec.outcome, files: 99 } }));
		R.commit("a record's sweep.json edited by hand, and committed", [recordPath(folder, 'sweep.json')]);
		expect(control(R), 'the hand edit committed').toEqual([notListed(folder), PAGE_LINES]);
		const o = fitOn(R);
		expect([o.code, o.report?.outcome], `--fit repairs it: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		expect(control(R), "--fit's repair of a folder HEAD's tree holds, before its commit").toEqual([STRAY_SAYS.uncommitted(recordPath(folder, 'sweep.json'), STRAY_SAYS.fitOutput), notListed(folder), PAGE_LINES]);
		R.commitIndex("--fit's repair, committed");
		expect(control(R), 'committed').toEqual([]);
	});

	it("F-R2-1 NOTLISTEDNONE — a record folder of HEAD's tree, proper and whole, whose sweep.json blob no commit added at that path and whose only listed version is improper, is named with 2b's way out for a folder no proper version names, git rm -r it; that way followed, then --fit's output committed: green (Design F §6.2b, F:L764-773)", () => {
		const { R } = started('notlistednone', { 'src/a.ts': LINE_X });
		const b = sweptNotCommitted(R);
		const rec = recordFile<SweepRecord>(R, b, 'sweep.json');
		R.write(recordPath(b, 'sweep.json'), recordJson({ ...rec, previous: posix.join('C:/', 'Users', 'someone', 'x') }));
		R.commit('a later record, its sweep.json improper', [recordPath(b), BASELINE_FILE, OPERATIONS_PAGE]);
		R.write(recordPath(b, 'sweep.json'), recordJson(rec));
		R.commit('its sweep.json mended by hand', [recordPath(b, 'sweep.json')]);
		expect(control(R), 'no proper version names it').toEqual([`RECORDS: ${b} in HEAD's tree is not as any commit added it at that path (the reading missed it, or a commit edited it): ${NAMED_BY_NONE}`]);
		R.git('rm', '-q', '-r', '--', recordPath(b));
		R.commitIndex('the folder no proper version names, removed');
		fitCommitted(R, 'no proper version: removed');
	});

	it("F-R2-1 NOTLISTEDNOWHERE — a record folder of HEAD's tree, proper and whole, whose sweep.json blob no commit added at that path and whose proper version no listed commit holds whole (its sweep.json committed alone, then edited as the rest was added), is named with 2b's way out for that, git rm -r it and commit, then --fit; that way followed: green (Design F §6.2b, F:L764-773)", () => {
		const { R: S } = started('notlistednowhere', { 'src/a.ts': LINE_X });
		const c = sweptNotCommitted(S);
		const its = recordFile<SweepRecord>(S, c, 'sweep.json');
		S.git('reset', '-q');
		S.write(recordPath(c, 'sweep.json'), `${JSON.stringify(its, null, 2)}\n`);
		S.commit('its sweep.json alone, in another layout', [recordPath(c, 'sweep.json')]);
		S.write(recordPath(c, 'sweep.json'), recordJson(its));
		S.commit('the rest of the record, its sweep.json written again', [recordPath(c), BASELINE_FILE, OPERATIONS_PAGE]);
		expect(control(S), 'a proper version, whole at no listed commit').toEqual([`RECORDS: ${c} in HEAD's tree is not as any commit added it at that path (the reading missed it, or a commit edited it): ${WHOLE_NOWHERE}`]);
		S.git('rm', '-q', '-r', '--', recordPath(c));
		S.commitIndex('the folder whole at no listed commit, removed');
		fitCommitted(S, 'whole nowhere: removed');
	});

	it("W7-13 PENDINGDATA one — the data commit being made in one commit, the record --first wrote not yet committed: clause 1 says nothing, since 6.2a holds this tree's uncommitted first record, which it tells to commit (the data commit), and the baseline, HEAD holding none, to commit with it; committed: green (Design F §6.1, F:L606-610, §6.2a, F:L640-641)", () => {
		pendingData('one');
	});

	it("W7-13 PENDINGDATA two — the data commit being made in two commits, the register's BASE-001 first, the record --first wrote not yet committed: clause 1 says nothing all the same, and 6.2a tells the record to commit (the data commit), its commit's tree HEAD's outside the data commit's paths; committed: green (Design F §6.1, F:L606-610, §6.2a, F:L636-641)", () => {
		pendingData('two');
	});

	it("W7-6 READMEFOUND found — a sweep's output committed with its README.md lost before the commit (2b: not whole, no listed commit holds it whole), then README.md found again, untracked: 6.2a and 6.2b both say commit it, the folder being whole with it, never git rm -r; committed: green, x's fix kept (Design F §6.2a, F:L667-670, §6.2b, F:L690-694)", () => {
		const { R } = started('readmefoundfound', { 'src/a.ts': LINE_X + LINE_Y });
		const folder = fixedThenSwept(R);
		const readme = R.read(recordPath(folder, 'README.md')) ?? '';
		rmSync(join(R.root, recordPath(folder, 'README.md')));
		R.commit('the sweep committed, README.md lost before the commit', [recordPath(folder), BASELINE_FILE, OPERATIONS_PAGE]);
		expect(control(R), 'README.md lost').toEqual([notProperOrWhole(folder, 'its README.md is missing', WHOLE_NOWHERE)]);
		R.write(recordPath(folder, 'README.md'), readme);
		expect(control(R), 'README.md found again, untracked').toEqual([STRAY_SAYS.uncommitted(recordPath(folder, 'README.md'), STRAY_SAYS.found), notProperOrWhole(folder, 'its README.md is missing', STRAY_SAYS.foundWay)]);
		R.commit('README.md committed', [recordPath(folder, 'README.md')]);
		expect(control(R), 'README.md committed').toEqual([]);
		expect(heldNow(R), "x's fix kept").toEqual({ [HELD_Y]: 1 });
	});

	it("W7-6 READMEFOUND twolost — the same, with run.json lost too and still lost: the folder is not whole even with the found README.md, so 6.2a says delete it, and 6.2b git rm -r it and commit, then --fit; followed word for word: green, and x's fix stays, the record's evidence (Design F §6.2a, F:L667-670, §6.2b, F:L695-697)", () => {
		const { R } = started('readmefoundtwolost', { 'src/a.ts': LINE_X + LINE_Y });
		const folder = fixedThenSwept(R);
		const readme = R.read(recordPath(folder, 'README.md')) ?? '';
		for (const lost of ['README.md', 'run.json']) rmSync(join(R.root, recordPath(folder, lost)));
		R.commit('the sweep committed, README.md and run.json lost before the commit', [recordPath(folder), BASELINE_FILE, OPERATIONS_PAGE]);
		const notWhole = notProperOrWhole(folder, 'its run.json is missing, or is not a JSON object', WHOLE_NOWHERE);
		R.write(recordPath(folder, 'README.md'), readme);
		expect(control(R), 'README.md found again, untracked; run.json still lost').toEqual([STRAY_SAYS.uncommitted(recordPath(folder, 'README.md'), STRAY_SAYS.notWholeWithIt), notWhole]);
		rmSync(join(R.root, recordPath(folder, 'README.md')));
		expect(control(R), "the found README.md deleted, as 6.2a says: 6.2b's red alone").toEqual([notWhole]);
		R.git('rm', '-r', '-q', '--', recordPath(folder));
		R.commitIndex('git rm -r it and commit, as 6.2b says');
		fitCommitted(R, 'then --fit, as 6.2b says');
		expect(heldNow(R), "x's fix stays").toEqual({ [HELD_Y]: 1 });
	});

	it("F-R2-4 SWEEP.JSON LEFT OUT — the sweep's output committed but its sweep.json left untracked, no rule ignoring it: 6.2a's stray verdict for it, commit it, is the folder's one way out, and 6.2b's red for a folder that holds files and no sweep.json names 6.2a's way out for a sweep.json the work tree holds untracked and not ignored, never git rm -r the folder alone; committed, as 6.2a says: green, x's fix kept (Design F 8.3 §6.2b, Appendix K's 7; §6.2a; W7-6 settled the same for the record's other three files)", () => {
		const { R, folder: base } = started('sweepjsonleftout', { 'src/a.ts': LINE_X + LINE_Y });
		const folder = fixedThenSwept(R);
		R.commit('the sweep committed, its sweep.json left out', [...['README.md', 'run.json', 'results.json'].map((n) => recordPath(folder, n)), BASELINE_FILE, OPERATIONS_PAGE]);
		expect(control(R), 'committed, sweep.json left untracked, no rule ignoring it').toEqual([
			STRAY_SAYS.uncommitted(recordPath(folder, 'sweep.json'), STRAY_SAYS.commitOutput),
			noSweepJson(folder),
			...laterSweepUnheld(base, X_FELL)
		]);
		R.commit('sweep.json committed, as 6.2a says', [recordPath(folder, 'sweep.json')]);
		expect(control(R), 'sweep.json committed').toEqual([]);
		expect(heldNow(R), "x's fix kept").toEqual({ [HELD_Y]: 1 });
	});

	it("G-K7 SECOND FIRST LEFT OUT — a probe's first record of the code commit, its README.md, results.json and run.json committed by mistake beside BASE-001's, its sweep.json left untracked, no rule ignoring it: 6.2a's stray verdict for that sweep.json is a second first record, delete the folder, never commit it, and 6.2b's red for the folder that holds files and no sweep.json names 6.2a's way out for it, never commit it; the folder deleted from the index and the work tree, as 6.2a says, and the removal committed: green (Design F 8.3 §6.2b, Appendix K's 7; §6.2a)", () => {
		const R = jpwbRepo('secondfirstleftout');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const probe = firstOn(R, seamsAt(R, '2026-11-17T09:00:00.000Z'));
		expect(probe.report, `the probe's --first writes: ${probe.refused}`).toMatchObject({ outcome: 'written', mode: 'first' });
		const folder = recordOf(probe);
		const aside = scratchPath('secondfirstleftoutaside');
		cpSync(join(R.root, recordPath(folder)), aside, { recursive: true });
		rmSync(join(R.root, recordPath(folder)), { recursive: true, force: true });
		R.git('checkout', '--', OPERATIONS_PAGE);
		rmSync(join(R.root, BASELINE_FILE));
		firstCommitted(R);
		expect(control(R), "BASE-001's data commit").toEqual([]);
		cpSync(aside, join(R.root, recordPath(folder)), { recursive: true });
		R.commit("the probe's record committed by mistake, its sweep.json left out", ['README.md', 'results.json', 'run.json'].map((n) => recordPath(folder, n)));
		expect(control(R), "the probe's folder committed without its sweep.json, which stands untracked").toEqual([STRAY_SAYS.uncommitted(recordPath(folder, 'sweep.json'), STRAY_SAYS.secondFirst), noSweepJson(folder)]);
		R.git('rm', '-r', '-q', '--', recordPath(folder));
		rmSync(join(R.root, recordPath(folder)), { recursive: true, force: true });
		R.commitIndex('the folder deleted, as 6.2a says, and the removal committed');
		expect(control(R), 'the removal committed').toEqual([]);
	});

	it("F-R2-5 FOUND BESIDE FIT — a record committed whole, then a later commit that takes out its README.md and run.json, and README.md written back, untracked: 6.2a's red for it says delete it, and that 6.2b's way out then puts the folder back or removes it, as 6.2b says, where 6.2b's says --fit puts it back; deleted, as 6.2a says, then --fit, as 6.2b says: green, x's fix kept (Design F 8.3 §6.2a, Appendix K's 8; §6.2b)", () => {
		const { R } = started('foundbesidefit', { 'src/a.ts': LINE_X + LINE_Y });
		const folder = fixedThenSwept(R);
		R.commit('the sweep committed whole', [recordPath(folder), BASELINE_FILE, OPERATIONS_PAGE]);
		const readme = R.read(recordPath(folder, 'README.md')) ?? '';
		R.git('rm', '-q', '--', recordPath(folder, 'README.md'), recordPath(folder, 'run.json'));
		R.commitIndex('README.md and run.json taken out by a later commit');
		R.write(recordPath(folder, 'README.md'), readme);
		const notWhole = notProperOrWhole(folder, 'its run.json is missing, or is not a JSON object', WHOLE_SOMEWHERE);
		expect(control(R), 'README.md written back, untracked; run.json still out').toEqual([STRAY_SAYS.uncommitted(recordPath(folder, 'README.md'), STRAY_SAYS.notWholeWithIt), notWhole]);
		rmSync(join(R.root, recordPath(folder, 'README.md')));
		expect(control(R), "README.md deleted, as 6.2a says: 6.2b's red alone").toEqual([notWhole]);
		fitCommitted(R, '--fit puts it back, as 6.2b says');
		expect(heldNow(R), "x's fix kept").toEqual({ [HELD_Y]: 1 });
	});

	it("F-R2-3 NO FIRST AT ALL — a line that holds the code but not BASE-001's data commit, onto which a later sweep's record is brought: HEAD's history holds a proper record and no first record at all, and APPROVED's none names its own way out (take out the commits that add those records, a remote branch that holds them told to the lead, or merge a line that holds the first record; --first refuses meanwhile), never the way out of a first record that is not whole; --first is refused before its scan by the check's red, whole. The line the record came from merged: green; or, from the record's commit again, that commit taken out by git reset --keep HEAD~1: green, and then --first refused before its scan by §5.1, whole, since main holds the first record HEAD's history lacks (a line that merged it would hold two first records), whose one way out, with the main line declared as origin's main and its remote-tracking ref at main's tip, is the merge of the main line (Design F 8.4), and origin/main merged as it says: green (Design F 8.3 §6.3, Appendix K's 6; §5.1)", () => {
		const { R, code, folder: first, data } = started('nofirstatall', { 'src/a.ts': LINE_X + LINE_Y }, { mainLine: { remote: 'origin', branch: 'main', locals: ['main'] } });
		const folder = fixedThenSwept(R);
		const swept = R.commit('the sweep committed', [recordPath(folder), BASELINE_FILE, OPERATIONS_PAGE]);
		R.git('update-ref', 'refs/remotes/origin/main', swept);
		R.git('checkout', '-q', '-b', 'noline', code);
		R.git('checkout', swept, '--', recordPath(folder));
		R.commitIndex("a later sweep's record brought onto a line without BASE-001's data commit");
		// Clause 1's two F-8 reds and clause 6's stand beside clause 3's, each with its own clause's way out, as 2b's does
		// beside APPROVED's none in §6.3 APPROVED NONE; clause 3's way out clears all four (below).
		const reds = [`F-8: a proper record exists, and no baseline file: ${FIT_WRITE}`, `F-8: a proper record exists, and the register lists no BASE-001: ${ITEM_BACK}`, NO_FIRST_AT_ALL, PAGE_LINES];
		expect(control(R), "HEAD's history holds a proper record and no first record at all").toEqual(reds);
		let spawned = 0;
		const seams = seamsAt(R, SWEPT_AT);
		const spawn: Spawn = (args) => {
			spawned += 1;
			return (seams.spawn as Spawn)(args);
		};
		const o = firstOn(R, { ...seams, spawn });
		expect([o.code, o.report.outcome, spawned], `refused before the scan, which never started: ${o.refused}`).toEqual([EXIT.REFUSED, 'refused', 0]);
		expect(o.report.reasons.join(' | '), "the check's refusal, whole").toBe(`${CHECK_RED}${reds.join('; ')}`);
		R.git('merge', '-q', '--no-edit', 'main');
		expect(control(R), 'the line that holds the first record merged, as the way out says: green').toEqual([]);
		R.git('reset', '-q', '--keep', 'HEAD~1');
		expect(control(R), "the merge taken back out: the record's commit again").toEqual(reds);
		R.git('reset', '-q', '--keep', 'HEAD~1');
		expect(control(R), "the record's commit taken out, as the way out says: green").toEqual([]);
		// The line holds no proper version now, but main holds BASE-001's first record, which HEAD's history lacks:
		// --first would make a second first record, so §5.1 refuses it, and the line takes the first record by the merge.
		spawned = 0;
		const again = firstOn(R, { ...seams, spawn });
		expect([again.code, again.report.outcome, spawned], `--first after the take-out: refused before the scan, which never started: ${again.refused}`).toEqual([EXIT.REFUSED, 'refused', 0]);
		expect(again.report.reasons.join(' | '), "§5.1's refusal, whole: main named as the holder of the first record HEAD's history lacks").toBe(
			`--first is the first sweep, and a proper first record HEAD's history lacks is held elsewhere (a line that merged it would hold two first records): ${first} (added by ${short(data)}), held by refs/heads/main; refs/remotes/origin/main: the main line holds this first record: merge it (git merge origin/main), whose history then holds the record, then run --write, not --first`
		);
		R.git('merge', '-q', '--no-edit', 'origin/main');
		expect(control(R), 'the main line merged, as the way out says: green').toEqual([]);
	});
});
