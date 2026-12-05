/**
 * --fit's scenarios (JAN-SONARCM S4; Design F §3, §4, §5.2, §6; the build plan's Step 9, its part b): the model's
 * scenarios that run --fit (`f8scen.py`), each through the fake runner and real git in the real layout, each seen red
 * under its control first (the build plan's §3, "Seen red first"; `controls-map.tsv`). One of the records tests' area
 * files (the build plan's Q2, as part 7c measured it: from Step 8 each step's scenarios go into a file of their own);
 * the fixtures are `verif/sonar-records-fixture.ts`'s, shared.
 *
 * Every sweep passes its clock, the engine, the account's names and the home folder (B7: the gate strips USERNAME and
 * USERPROFILE, and Bun names an unnamed user `unknown`), and every sweep whose output is committed asserts the check
 * green after (B13). Every --fit is the command's, with no scan; where the model commits what --fit staged, the test
 * commits the index as it stands and asserts the check green after, so that each later clause re-checks every earlier
 * scenario.
 */

import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BASELINE_FILE, byCodePoint, OPERATIONS_PAGE, RECORD_NAMES, recordJson, RECORDS_DIR, type RunResults, type SweepRecord } from '../scripts/sonar/baseline.js';
import { JPWB_PREFIX } from '../scripts/sonar/baseline-history.js';
import { REGISTER_FILE, type Entry } from '../scripts/sonar/exceptions.js';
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
	GUARD_SAYS,
	HELD_W,
	HELD_X,
	HELD_Y,
	heldNow,
	JpwbRepo,
	jpwbRepo,
	LINE_W,
	LINE_W_FIXED,
	LINE_X,
	LINE_Y,
	NAMED_BY_NONE,
	notListed,
	notProperOrWhole,
	PAGE_LINES,
	pinEntry,
	recordFile,
	recordsStay,
	reportedFolder,
	seamsAt,
	setExceptions,
	short,
	started,
	STRAY_SAYS,
	SWEPT_AT,
	textNotGiven,
	TWO_FIRSTS_WAY,
	twoPins,
	WHOLE_NOWHERE,
	WRITE_AFTER,
	WRITE_AT,
	writeCommitted,
	type FakeRun
} from './sonar-records-fixture.js';

/** When a fixture's sweep of `day` starts, at `time` (UTC): the model's sweeps go by their day and their clock (f8scen.py). */
const sweptAt = (day: string, time = '09:00:00'): string => `${day}T${time}.000Z`;

/** The model's X and Y (f8scen.py), X's line fixed and Y's kept: the fix a later record sees. */
const X_FIXED = `const x = 1;\n${LINE_Y}`;

/** How a sweep refused before its scan says the check is red (Design F §5.1), before the check's own words. */
const CHECK_RED = 'the check is red, and a sweep records only a tree the check holds green: ';

/** What a --write printed as new: each identity, its count and every place of it in its record (Design F §5.2). */
function newLines(said: string): string[] {
	return said.split('\n').filter((line) => line.startsWith('new: '));
}

/**
 * The model's `m.sweep(r, 'write', …, commit=False)` (f8scen.py): --write over a fixture's checkout through the
 * command, written, and its output left uncommitted; its record's folder.
 */
function writtenOnly(R: JpwbRepo, at: string, run: Omit<FakeRun, 'at'> = {}): string {
	const o = commandOn(R, ['--write'], seamsAt(R, at, run));
	expect(o.report?.outcome, `--write writes: ${o.refused}`).toBe('written');
	return reportedFolder(o);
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

/** A record folder's path under the records folder. */
const recordDir = (folder: string): string => `${RECORDS_DIR}/${folder}`;

// ── The history --fit reads: the pinned query, every argument of it, and the objects as committed (Design F §3, §6) ──

/**
 * The model's `merge_added` (f8scen.py): x fixed on a side line, main's other work after it; route B: --write on the
 * side, then main merged into it with the sweep's output, so the merge commit adds the record; route A: main merged
 * into the side, then --write of that merge, its output amended into it. main checked out after; the record's folder,
 * and the first record's. One base per route, built once, and a copy for each test.
 */
function mergeAdded(name: string, route: 'A' | 'B'): { readonly R: JpwbRepo; readonly folder: string; readonly first: string } {
	const made = baseOf(`merge added ${route}`, () => {
		const { R, folder: first } = started('base', { 'src/a.ts': LINE_X + LINE_Y });
		R.git('checkout', '-q', '-b', 'side');
		R.write('src/a.ts', X_FIXED);
		R.commit('side fixes x', ['src/a.ts']);
		R.git('checkout', '-q', 'main');
		R.write('src/b.ts', 'export const z = 3;\n');
		R.commit('main: other work', ['src/b.ts']);
		R.git('checkout', '-q', 'side');
		let folder: string;
		if (route === 'B') {
			folder = writtenOnly(R, WRITE_AT);
			R.git('merge', '--no-ff', '--no-commit', 'main');
			R.commit("main merged into the side with the sweep's output: the merge commit adds the record");
		} else {
			R.git('merge', '--no-ff', '--no-edit', 'main');
			folder = writtenOnly(R, WRITE_AT);
			R.git('add', '-A', '--', ':/');
			R.git('commit', '-q', '--amend', '--no-edit');
		}
		R.git('checkout', '-q', 'main');
		return { R, folder, first };
	});
	return { R: made.R.copy(name), folder: made.folder, first: made.first };
}

describe("the history --fit reads, as the check reads it: every argument of the pinned query, the objects as they were committed, and the JPWB root where the reader expects it (S4; Design F §3, §5.2, §6)", () => {
	it("R1 — a record a revert took out of the tree, with the fix it saw, stays evidence: RECORDS STAY is red, and a sweep is refused before its scan while it is; --fit puts it back, and x, which that record found fixed, is new at the next sweep, never held (Design F §3, §5.1, §6.2e)", () => {
		const { R } = started('r1', { 'src/a.ts': LINE_X + LINE_Y });
		R.write('src/a.ts', X_FIXED);
		const fix = R.commit('fix x', ['src/a.ts']);
		const { folder } = writeCommitted(R, WRITE_AT);
		const s1 = R.head();
		R.git('revert', '--no-edit', s1);
		R.git('revert', '--no-edit', fix);
		expect(control(R), 'red: the reverted record stays evidence').toContain(recordsStay(folder, s1));
		const reasons = writeRefusedBeforeScan(R, sweptAt('2026-12-18', '15:00:00'));
		expect(
			[reasons.length, reasons[0]?.startsWith(CHECK_RED), reasons[0]?.includes(recordsStay(folder, s1))],
			'refused before its scan: the check red, naming the record that stays'
		).toEqual([1, true, true]);
		fitCommitted(R, 'the reverted record put back');
		const { o } = writeCommitted(R, sweptAt('2026-12-18', '16:00:00'));
		expect([o.report?.newFindings, newLines(o.said)], "x, which the 12-18 record found fixed, is new").toEqual([1, ['new: S1 `constx=1;//@S1`: 1, at src/a.ts:1']]);
		expect(heldNow(R), 'x is not held; y is').toEqual({ [HELD_Y]: 1 });
	});

	for (const route of ['B', 'A'] as const) {
		it(`EV-1 ${route} — a record a merge commit adds against its first parent (route ${route}: ${route === 'B' ? 'swept on the side, then main merged in with its output' : 'main merged into the side, then that merge swept and its output amended into it'}) is read from history, so the side is green; main merging the side -s ours is red, RECORDS STAY, and x, main's still, is new at main's next sweep; the side reverting its merge with -m 1 is red, RECORDS STAY, and once --fit puts it back x is not held (Design F §3, §6)`, () => {
			const { R, folder } = mergeAdded(`ev1${route}`, route);
			R.git('checkout', '-q', 'side');
			expect(R.git('log', '-1', '--format=%p').trim().split(' ').length, "the side's head: a merge commit, two parents").toBe(2);
			const added = R.head();
			expect(
				R.git('ls-tree', '--name-only', `${added}~1`, '--', `${recordDir(folder)}/sweep.json`),
				'its first parent lacks the record, so the merge commit adds it'
			).toBe('');
			expect(control(R), 'the side: the merge-added record is read from history, the self-check passes').toEqual([]);
			R.git('checkout', '-q', 'main');
			R.git('merge', '-q', '-s', 'ours', '--no-edit', 'side');
			expect(control(R), 'main merged the side -s ours: red, the merge-added record stays evidence').toContain(recordsStay(folder, added));
			fitCommitted(R, "the side's record put back on main");
			const next = writeCommitted(R, WRITE_AFTER);
			expect(newLines(next.o.said), "x, main's still, is new at main's next sweep").toEqual(['new: S1 `constx=1;//@S1`: 1, at src/a.ts:1']);
			R.git('checkout', '-q', 'side');
			R.git('revert', '--no-edit', '-m', '1', 'HEAD');
			expect(control(R), 'the side reverts its merge with -m 1: red, the record stays evidence').toContain(recordsStay(folder, added));
			fitCommitted(R, 'the record put back on the side');
			expect(heldNow(R), 'x is not held after --fit; y is').toEqual({ [HELD_Y]: 1 });
		});
	}

	it("EV-1 (c) — a merge-added record deleted on its own line is red, RECORDS STAY, not only the baseline: --fit puts it back, and x, which it found fixed, is not held (Design F §3, §6.2e)", () => {
		const { R, folder, first } = mergeAdded('ev1c', 'B');
		R.git('checkout', '-q', 'side');
		const added = R.head();
		expect(control(R), 'the side, before the deletion').toEqual([]);
		R.git('rm', '-r', '-q', '--', recordDir(folder));
		R.commitIndex('the record deleted');
		expect(control(R), 'red: RECORDS STAY, beside the baseline and the page').toEqual([
			recordsStay(folder, added),
			blockNotGiven('lastSweep', first),
			textNotGiven("its lastSweep block is not the records'"),
			PAGE_LINES
		]);
		fitCommitted(R, 'the deleted record put back');
		expect(heldNow(R), '--fit puts it back and does not raise x').toEqual({ [HELD_Y]: 1 });
	});

	it("GO-4 — a record's sweep.json and results.json replaced by forged ones (git replace), after reverts took the record and its fix out of the tree: every question is asked of the objects as committed (--no-replace-objects on every call), so --fit puts the true record back, and the true record still bounds x (Design F §6, ENV-2)", () => {
		const { R, folder: first } = started('go4', { 'src/a.ts': LINE_X + LINE_Y });
		R.write('src/a.ts', X_FIXED);
		const fix = R.commit('fix x', ['src/a.ts']);
		const { folder } = writeCommitted(R, WRITE_AT);
		const s = R.head();
		const dir = recordDir(folder);
		const blobOf = (name: string): string => R.git('rev-parse', '--verify', `${s}:./${dir}/${name}`).trim();
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		const res = recordFile<RunResults>(R, folder, 'results.json');
		const firstRes = recordFile<RunResults>(R, first, 'results.json');
		const forgedRec = recordJson({ ...rec, found: recordFile<SweepRecord>(R, first, 'sweep.json').found });
		const forgedRes = recordJson({ ...res, 'src/a.ts': { ...res['src/a.ts'], findings: firstRes['src/a.ts']?.findings ?? [] } });
		const trueBlobs = [blobOf('sweep.json'), blobOf('results.json')] as const;
		R.git('revert', '--no-edit', s);
		R.git('revert', '--no-edit', fix);
		R.git('replace', trueBlobs[0], R.hashObject(forgedRec));
		R.git('replace', trueBlobs[1], R.hashObject(forgedRes));
		expect([R.git('cat-file', '-p', trueBlobs[0]), R.git('cat-file', '-p', trueBlobs[1])], "git asked without --no-replace-objects gives the forged record: its found holds x again").toEqual([forgedRec, forgedRes]);
		fitCommitted(R, 'the record put back, its objects as committed');
		expect(
			[recordFile<SweepRecord>(R, folder, 'sweep.json'), recordFile<RunResults>(R, folder, 'results.json')],
			'the true record put back, never the forged one'
		).toEqual([rec, res]);
		expect(heldNow(R), 'the true record still bounds x (replace refs ignored)').toEqual({ [HELD_Y]: 1 });
	});

	it("TYPECHANGE — a record whose sweep.json was first committed as a symlink, then turned into the genuine file by a type change, then deleted with its folder: the type change added the genuine blob as a regular file, so it is a version (--diff-filter=AT), RECORDS STAY is red, and --fit puts it back; x stays off (Design F §3, §6)", () => {
		const { R } = started('typechange', { 'src/a.ts': LINE_X + LINE_Y });
		R.write('src/a.ts', X_FIXED);
		R.commit('fix x', ['src/a.ts']);
		const folder = writtenOnly(R, WRITE_AT);
		const dir = recordDir(folder);
		const genuine = readFileSync(join(R.root, dir, 'sweep.json'));
		const dummy = R.hashObject('not-a-record');
		rmSync(join(R.root, dir, 'sweep.json'));
		R.git('add', '--', dir, BASELINE_FILE, OPERATIONS_PAGE);
		R.indexEntry('120000', dummy, `${dir}/sweep.json`);
		R.commitIndex("C1: a symlink at the record's sweep.json");
		R.write(`${dir}/sweep.json`, genuine);
		R.indexEntry('100644', R.hashObject(genuine), `${dir}/sweep.json`);
		const c2 = R.commitIndex('C2: the genuine sweep.json, a type change');
		expect(R.git('diff', '--name-status', `${c2}~1`, c2, '--', `${dir}/sweep.json`).slice(0, 2), 'git lists the change as a type change').toBe('T\t');
		expect(control(R), 'after the type change: the genuine blob a version, its folder whole at C2, green').toEqual([]);
		R.git('rm', '-r', '-q', '--', dir);
		R.commitIndex('C3: the folder deleted');
		expect(control(R), 'red: the genuine blob a type change added is a version').toContain(recordsStay(folder, c2));
		fitCommitted(R, 'the record put back from C2');
		expect(heldNow(R), 'x stays off').toEqual({ [HELD_Y]: 1 });
	});

	it("RDG-8 GITLINKCAND — a record folder re-added with a gitlink at its run.json is named in HEAD's tree, not a regular file; removed again, RECORDS STAY reads the candidates, where the gitlink means the folder is not whole there, never a read error: --fit puts it back from the commit that holds it whole (Design F §3, §6)", () => {
		const { R } = started('gitlinkcand', { 'src/a.ts': LINE_X + LINE_Y });
		R.write('src/a.ts', X_FIXED);
		R.commit('fix x', ['src/a.ts']);
		const { folder } = writeCommitted(R, WRITE_AT);
		const swept = R.head();
		const dir = recordDir(folder);
		const real = new Map<string, Buffer>(RECORD_NAMES.map((n) => [n, readFileSync(join(R.root, dir, n))]));
		R.git('rm', '-r', '-q', '--', dir);
		R.commitIndex('the record folder removed');
		for (const n of ['sweep.json', 'results.json', 'README.md']) R.write(`${dir}/${n}`, real.get(n) ?? '');
		R.git('add', '--', dir);
		R.indexEntry('160000', R.head(), `${dir}/run.json`);
		const relinked = R.commitIndex('the folder re-added, its run.json a gitlink');
		// The work tree as HEAD holds it: git checks a gitlink out as an empty folder. With no folder there, git lists the
		// gitlink as deleted in the work tree, and 6.2a names it beside 2b's red (F:L679-680), as the model's run does.
		R.git('checkout', '--', `${dir}/run.json`);
		expect(R.git('status', '--porcelain', '--untracked-files=all'), 'the work tree as HEAD holds it').toBe('');
		expect(control(R), 'a gitlink at run.json in HEAD: named, not a regular file').toEqual([`RECORDS: ${folder} holds run.json, not a regular file (a symlink or a gitlink): git rm it`]);
		R.git('rm', '-r', '-q', '--cached', '--', dir);
		rmSync(join(R.root, dir), { recursive: true, force: true });
		R.commitIndex('the folder removed again');
		expect(control(R), "the folder gone: RECORDS STAY, its version whole at the sweep's commit").toContain(recordsStay(folder, relinked));
		const o = fitCommitted(R, 'the folder put back');
		expect(o.said.split('\n')[0], 'from the commit that holds it whole, the gitlink a candidate not whole there').toBe(FIT_SAYS.putBack(folder, swept).trimEnd());
		expect(heldNow(R), 'x stays off').toEqual({ [HELD_Y]: 1 });
	});

	it("ROOTMOVE — a flaky line's record merged in holds nothing, and --fit gives held 0; then the JPWB root moved in the tree: the check and --fit both refuse, the reader expecting the root where it was, so --fit never raises a count the history below the old root lowered (Design F §6, limit 12)", () => {
		const { R } = started('rootmove', { 'src/a.ts': LINE_X + LINE_Y });
		R.git('branch', 'other');
		writeCommitted(R, sweptAt('2026-12-18', '10:00:00'));
		R.git('checkout', '-q', 'other');
		writeCommitted(R, sweptAt('2026-12-18', '10:05:00'), { flaky: ['src/a.ts'] });
		R.git('checkout', '-q', 'main');
		R.tryGit('merge', '--no-edit', 'other');
		R.git('checkout', '--ours', '--', RECORDS_DIR, BASELINE_FILE, OPERATIONS_PAGE);
		R.commit("other merged, ours taken: one record folder, other's version of it in history");
		fitCommitted(R, "the flaky line's record merged");
		expect(heldNow(R), "other's record found nothing: held 0").toEqual({});
		const top = new JpwbRepo('rootmovetop', { at: R.top, prefix: '' });
		const moved = 'JanumiCode/jpwb/';
		top.git('mv', JPWB_PREFIX.slice(0, -1), moved.slice(0, -1));
		top.git('commit', '-q', '-m', 'the JPWB root moved');
		const R2 = new JpwbRepo('rootmoved', { at: R.top, prefix: moved });
		const refusal = `ENV: the JPWB root is ${moved}, not ${JPWB_PREFIX}, where the records' reader expects it: moving it is its own package (limit 12)`;
		expect(control(R2), 'refused: the reader expects the root where it was').toEqual([refusal]);
		expect(fitRefused(R2, 'the JPWB root moved'), '--fit refused alike, and never raises').toBe(refusal);
	});
});

// ── PROPER and WHOLE, and where --fit puts a record folder back from (Design F §3, §5.2, §6.2b, §6.2e) ─────────────

describe('PROPER and WHOLE as --fit and the check read them: all four files, every path field a repository path, and a version whole at any listed commit that adds a file of its folder (S4; Design F §3, §5.2, §6.2b, §6.2e)', () => {
	it("B5-6 NOREADME — a record committed without its README.md, lost before the commit, is not whole: WHOLE needs all four files, and 6.2b's way out is its own, git rm -r it and commit, then --fit; its sweep.json stays evidence, so x's fall stays (Design F §3, §6.2b)", () => {
		const { R } = started('noreadme', { 'src/a.ts': LINE_X + LINE_Y });
		R.write('src/a.ts', X_FIXED);
		R.commit('fix x', ['src/a.ts']);
		const folder = writtenOnly(R, WRITE_AT);
		const dir = recordDir(folder);
		rmSync(join(R.root, dir, 'README.md'));
		R.commit('the output without its README.md (lost before the commit)', [dir, BASELINE_FILE, OPERATIONS_PAGE]);
		expect(control(R), "red, with 6.2b's own way out").toEqual([notProperOrWhole(folder, 'its README.md is missing', WHOLE_NOWHERE)]);
		R.git('rm', '-r', '-q', '--', dir);
		R.commitIndex('the folder removed, as the red says');
		fitCommitted(R, 'after the removal');
		expect(heldNow(R), "x's fall stays: its sweep.json is evidence").toEqual({ [HELD_Y]: 1 });
	});

	it("B6-8 PATHFIELD — a record whose path fields hold a machine path, committed, is not proper: PROPER requires every path field of sweep.json to pass the PATH test, so it is no evidence, and 6.2b says git rm -r it, as clause 7's guard does of sweep.json's field, while it gives results.json's key --redact's way out; removed, --fit clears it, and x stays held as BASE-001 found it (Design F §3, §5.5, §6.2b, §6.7)", () => {
		const { R, folder: first } = started('pathfield', { 'src/a.ts': LINE_X });
		const folder = writtenOnly(R, WRITE_AT);
		const dir = recordDir(folder);
		const machine = ['C:', 'x'].join('/');
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		R.write(`${dir}/sweep.json`, recordJson({ ...rec, found: rec.found.map((e) => ({ ...e, at: e.at.map((a) => ({ ...a, path: `${machine}/${a.path}` })) })) }));
		const results = recordFile<RunResults>(R, folder, 'results.json');
		R.write(`${dir}/results.json`, recordJson(Object.fromEntries(Object.entries(results).map(([path, r]) => [`${machine}/${path}`, r]))));
		R.commit('a forged record whose path fields hold a machine path, committed', [dir, BASELINE_FILE, OPERATIONS_PAGE]);
		// The whole list (carry-later 42): 6.2b's red, the baseline's and the page's, which name the record no proper version
		// holds, and clause 7's guard over the folder, each machine path with its way out (F:L753-755).
		expect(control(R), 'not proper: a path field fails the PATH test, and no proper version names it; the guard names each machine path').toEqual([
			notProperOrWhole(folder, 'its found[].at[].path is not a repository path', NAMED_BY_NONE),
			blockNotGiven('lastSweep', first),
			textNotGiven("its lastSweep block is not the records'"),
			PAGE_LINES,
			GUARD_SAYS.red(folder, 'results.json: {key 1}: not a repository path', GUARD_SAYS.redact),
			GUARD_SAYS.red(folder, 'sweep.json: found[0].at[0].path: not a repository path', GUARD_SAYS.improper)
		]);
		R.git('rm', '-r', '-q', '--', dir);
		R.commitIndex('the folder removed, as 6.2b says');
		fitCommitted(R, 'after the removal');
		expect(heldNow(R), 'such a record is no evidence: x held as BASE-001 found it').toEqual({ [HELD_X]: 1 });
	});

	it("SPLIT — a --write's output committed in two commits, its sweep.json with the baseline and the page first and the rest of its folder after: the version is whole at the second commit, so once both are reverted RECORDS STAY is red; --fit puts the folder back from the commit that completed it, and x stays off (Design F §3, §6.2e)", () => {
		const { R } = started('split', { 'src/a.ts': LINE_X + LINE_Y });
		R.write('src/a.ts', X_FIXED);
		R.commit('fix x', ['src/a.ts']);
		const folder = writtenOnly(R, WRITE_AT);
		const dir = recordDir(folder);
		const c1 = R.commit('the sweep.json with the baseline and the page', [`${dir}/sweep.json`, BASELINE_FILE, OPERATIONS_PAGE]);
		// 6.2a names each file of the rest, the folder whole with them, and 2b names the folder in the tree not whole, for
		// its missing run.json, with its way out: commit them (F:L664-670, L690-694).
		expect(control(R), 'the record half committed: red, each file of the rest to commit, its folder in the tree not whole').toEqual([
			...['README.md', 'results.json', 'run.json'].map((n) => STRAY_SAYS.uncommitted(`${dir}/${n}`, STRAY_SAYS.found)),
			notProperOrWhole(folder, 'its run.json is missing, or is not a JSON object', STRAY_SAYS.foundWay)
		]);
		const c2 = R.commit('the rest of the record', [dir]);
		expect(control(R), "the rest committed: HEAD's folder whole, green").toEqual([]);
		R.git('revert', '--no-edit', c2);
		R.git('revert', '--no-edit', c1);
		expect(control(R), 'both halves reverted: red, the version is whole at the second commit, so it must stay').toEqual([
			recordsStay(folder, c1),
			textNotGiven('S1 `constx=1;//@S1`: the file holds 1, the records give 0')
		]);
		const o = fitCommitted(R, 'both halves reverted');
		expect(o.said.split('\n')[0], 'put back from the commit that completed it').toBe(FIT_SAYS.putBack(folder, c2).trimEnd());
		expect(heldNow(R), 'x stays off').toEqual({ [HELD_Y]: 1 });
	});
});

// ── The held count after --fit: N* over each expired item by its whole pin (Design F §3) ─────────────────────────

/** The model's pins of p.ts's and s.ts's `let w = 0;` (f8scen.py): EXC-001 on two lines, each the next free id there. */
const pinOn = (path: string, findings: number, expiry: string, ruling: string): Entry => pinEntry('EXC-001', path, LINE_W, findings, expiry, { ruling });

/**
 * The model's two lines of PARALLELID and PARALLELIDSAME (f8scen.py): `files` committed and swept first (`started`),
 * a branch b cut there; on main the register pins `a` and --write sweeps at 10:00 on 2026-12-18; on b it pins `b`
 * instead and --write sweeps at 11:00; then main merges b, the register written whole with `exceptions` and BASE-001's
 * item as HEAD has it, the baseline and the page taken as main has them; and --fit, its output committed, green.
 */
function twoLinesOneId(name: string, files: Readonly<Record<string, string>>, a: Entry, b: Entry, exceptions: readonly Entry[]): JpwbRepo {
	const { R } = started(name, files);
	R.git('branch', 'b');
	setExceptions(R, [a]);
	R.commit(`line A: EXC-001 pins ${a.pinned?.path} (the next free id)`, [REGISTER_FILE]);
	writeCommitted(R, sweptAt('2026-12-18', '10:00:00'));
	R.git('checkout', '-q', 'b');
	setExceptions(R, [b]);
	R.commit(`line B: EXC-001 pins ${b.pinned?.path} (the next free id there too)`, [REGISTER_FILE]);
	writeCommitted(R, sweptAt('2026-12-18', '11:00:00'));
	R.git('checkout', '-q', 'main');
	R.tryGit('merge', '--no-edit', 'b');
	const register = JSON.parse(R.git('show', `HEAD:./${REGISTER_FILE}`)) as Readonly<Record<string, unknown>>;
	R.write(REGISTER_FILE, `${JSON.stringify({ ...register, exceptions }, null, '\t')}\n`);
	R.git('checkout', '--ours', '--', BASELINE_FILE, OPERATIONS_PAGE);
	R.commit("b merged: the register written whole, the baseline and the page main's");
	fitCommitted(R, 'after the merge');
	return R;
}

describe("the held count over every proper version after --fit: the least found and kept, less N*, each expired item told from another by the entry's whole pin and taken at its largest named (S4; Design F §3)", () => {
	it("EVD-1 SW1NAMEDMERGE — EXC-001's count corrected to 2 on a side line before its term, the twin fixed on main: each line's --write expires the one entry, at named 2 on the side and 1 on main; merged, then the fix reverted, the largest counts, and w is held 0 (Design F §3's worked EVD-1)", () => {
		const { R } = twoPins('namedmerge', { 'src/p.ts': LINE_W + LINE_W, 'src/r.ts': LINE_W }, [pinOn('src/p.ts', 1, '2026-12-01', 'REG-D-900')]);
		expect(heldNow(R), 'held 3').toEqual({ [HELD_W]: 3 });
		R.git('checkout', '-q', '-b', 'side');
		setExceptions(R, [pinOn('src/p.ts', 2, '2026-12-01', 'REG-D-900')]);
		R.commit("side: EXC-001's count corrected to 2 before its term", [REGISTER_FILE]);
		writeCommitted(R, sweptAt('2026-12-18', '10:00:00'));
		R.git('checkout', '-q', 'main');
		R.write('src/r.ts', LINE_W_FIXED);
		const fix = R.commit('main: the twin fixed', ['src/r.ts']);
		writeCommitted(R, sweptAt('2026-12-18', '11:00:00'));
		expect(heldNow(R), 'on main: held min(3, 2) − 1').toEqual({ [HELD_W]: 1 });
		R.tryGit('merge', '--no-edit', 'side');
		R.git('checkout', '--ours', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.commit('the side merged, the baseline and the page ours');
		fitCommitted(R, 'after the merge');
		expect(heldNow(R), 'one item, at its largest named, 2: held min(3, 3, 2) − 2').toEqual({});
		R.git('revert', '--no-edit', fix);
		writeCommitted(R, WRITE_AFTER);
		expect(heldNow(R), 'the fix reverted: held min(3, 3, 2, 3) − 2').toEqual({});
	});

	for (const shape of ['drop', 'renumber'] as const) {
		it(`B5-1 PARALLELID ${shape} — two lines each pin another file's w under EXC-001, the next free id on each, and each line's --write expires its pin; merged, ${shape === 'drop' ? "one pin kept" : 'the other pin renumbered EXC-002'}: both expiries count, the whole pin holding the path, so w is held 1 (r.ts's), and ${shape === 'drop' ? 'still 1 after the next sweep' : 'never above it after (its second listing falls r.ts early: limit 13)'} (Design F §3's worked B5-1)`, () => {
			const a = pinOn('src/p.ts', 1, '2026-12-01', 'REG-D-900');
			const b = pinOn('src/s.ts', 1, '2026-12-01', 'REG-D-901');
			const R = twoLinesOneId(`parallelid${shape}`, { 'src/p.ts': LINE_W, 'src/s.ts': LINE_W, 'src/r.ts': LINE_W }, a, b, shape === 'drop' ? [a] : [a, { ...b, id: 'EXC-002' }]);
			expect(heldNow(R), 'both expiries count: held 3 − 2').toEqual({ [HELD_W]: 1 });
			writeCommitted(R, WRITE_AFTER);
			expect(heldNow(R), shape === 'drop' ? 'the kept pin expires again, the same item: held 1' : "EXC-002's item is a third: held 3 − 3").toEqual(shape === 'drop' ? { [HELD_W]: 1 } : {});
		});
	}

	/** B6-1's three shapes: two pins of p.ts under EXC-001 on two lines, their expiries and their rulings. */
	const SAME_FILE = {
		'2E2R': { expiries: ['2026-12-01', '2026-12-10'], rulings: ['REG-D-900', 'REG-D-901'], differ: 'their expiries and their rulings differ' },
		'1E2R': { expiries: ['2026-12-01', '2026-12-01'], rulings: ['REG-D-900', 'REG-D-901'], differ: 'one expiry, their rulings differ' },
		'2E1R': { expiries: ['2026-12-01', '2026-12-10'], rulings: ['REG-D-900', 'REG-D-900'], differ: 'their expiries differ, one ruling' }
	} as const;

	for (const [shape, s] of Object.entries(SAME_FILE)) {
		it(`B6-1 PARALLELIDSAME ${shape} — two lines each pin one of p.ts's two lines of w under EXC-001 (${s.differ}), and each line's --write expires its pin; merged, one kept: both expiries count, by the entry's whole pin, so w is held 1 (r.ts's) (Design F §3)`, () => {
			const a = pinOn('src/p.ts', 1, s.expiries[0], s.rulings[0]);
			const b = pinOn('src/p.ts', 1, s.expiries[1], s.rulings[1]);
			const R = twoLinesOneId(`pidsame${shape}`, { 'src/p.ts': LINE_W + LINE_W, 'src/r.ts': LINE_W }, a, b, [a]);
			expect(heldNow(R), 'two items: held 3 − 2').toEqual({ [HELD_W]: 1 });
		});
	}
});

// ── APPROVED (Design F §4, §6.3) ───────────────────────────────────────────────────────────────────────────────────

describe('APPROVED, the only proper, whole first version, through --fit: two first records stay red until a ruling, and --fit holds no finding one of them lacks (S4; Design F §4, §6.3)', () => {
	it("F2b — two clones each make a first record of their own line, and one line merges the other, taking its register and baseline: red, two first records, which one BASE-001 approved needs a ruling; with its own register back and --fit, still red until a ruling, and w, which one first record lacks, is not held (Design F §4, §6.3)", () => {
		const R = jpwbRepo('f2b');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		R.git('branch', 'side');
		const B = R.clone('f2bb');
		B.git('checkout', '-q', 'side');
		B.write('src/w.ts', LINE_W);
		B.commit('w', ['src/w.ts']);
		const theirs = firstCommitted(B, sweptAt('2026-11-19'));
		expect(control(B), "the side's data commit, in its clone, is green").toEqual([]);
		const ours = firstCommitted(R, SWEPT_AT);
		expect(control(R), "main's data commit is green").toEqual([]);
		R.git('fetch', '-q', pathToFileURL(B.top).href, 'side:side');
		R.tryGit('merge', '--no-edit', 'side');
		R.git('checkout', '--theirs', '--', BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE);
		R.commit("the side merged, its register and baseline taken");
		const blob = (folder: string): string => short(R.git('rev-parse', `HEAD:./${recordDir(folder)}/sweep.json`).trim());
		const each = [`${ours.folder}:${blob(ours.folder)}`, `${theirs.folder}:${blob(theirs.folder)}`].sort(byCodePoint);
		const approved = `APPROVED: 2 first records (${each.join(', ')}): ${TWO_FIRSTS_WAY}`;
		expect(control(R), "red: two first records, which one BASE-001 approved needs a ruling").toContain(approved);
		R.git('checkout', 'HEAD~1', '--', REGISTER_FILE);
		const o = fitOn(R);
		expect([o.code, o.report?.outcome], `--fit writes: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		R.commitIndex("--fit's output, the register left as it was checked out");
		expect(control(R), 'still red until a ruling').toContain(approved);
		expect(heldNow(R), 'w, which one first record lacks, is not held').toEqual({ [HELD_X]: 1 });
	});
});

// ── --fit's own rules: the page as text, the operations it refuses during, what it stages, and no overlay ───────────

describe("--fit's own rules: the page read as text, an operation in progress refused before anything, everything it writes staged, and each folder put back with no overlay (S4; Design F §5.2, §6.5, §6.6)", () => {
	it("FIT-1 CRLFPAGE — the page edited in prose and written CR LF, committed: the page is compared as text, CR LF read as LF, so the check is green, --fit runs, and the sweep after it records (Design F §5.2, §6.5, §6.6)", () => {
		const { R } = started('crlfpage', { 'src/a.ts': LINE_X + LINE_Y });
		const page = R.read(OPERATIONS_PAGE) ?? '';
		R.write(OPERATIONS_PAGE, page.replace('Prose the page keeps.', 'Prose the page keeps.\n\nA sentence more.').replaceAll('\n', '\r\n'));
		R.commit('a prose edit, the page written CR LF (a text-mode write)', [OPERATIONS_PAGE]);
		expect(readFileSync(join(R.root, OPERATIONS_PAGE)).includes('\r\n'), 'the page in the work tree holds CR LF').toBe(true);
		expect(control(R), 'green: the page compared as text').toEqual([]);
		fitCommitted(R, 'the page CR LF');
		R.write('src/a.ts', X_FIXED);
		R.commit('fix x', ['src/a.ts']);
		const { o } = writeCommitted(R, WRITE_AT);
		expect(o.code, 'the sweep records').toBe(EXIT.WRITTEN);
		expect(heldNow(R), 'x fell').toEqual({ [HELD_Y]: 1 });
	});

	it("FIT-3 SEQPICK — two of a side line's sweep commits cherry-picked onto main, the first stopped on the baseline and the page and committed by hand: sequencer/ remains, so --fit is refused, naming it with its ways out, --continue and --quit (Design F §5.2, W5-7)", () => {
		const { R } = started('seqpick', { 'src/a.ts': LINE_X + LINE_Y });
		R.git('checkout', '-q', '-b', 'side');
		R.write('src/a.ts', X_FIXED);
		R.commit('side fixes x', ['src/a.ts']);
		writeCommitted(R, sweptAt('2026-12-18', '10:00:00'));
		const s1 = R.head();
		R.write('src/a.ts', 'const x = 1;\nconst y = 2;\n');
		R.commit('side fixes y', ['src/a.ts']);
		writeCommitted(R, sweptAt('2026-12-19', '10:00:00'));
		const s2 = R.head();
		R.git('checkout', '-q', 'main');
		R.write('src/b.ts', 'export const z = 3;\n');
		R.commit('main work', ['src/b.ts']);
		writeCommitted(R, sweptAt('2026-12-18', '11:00:00'));
		expect(R.tryGit('cherry-pick', s1, s2).status, 'the picks stop at the first').not.toBe(0);
		R.git('checkout', '--ours', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.commit('the first pick committed by hand, ours taken');
		expect(
			fitRefused(R, 'between the picks'),
			'refused: sequencer/ remains, named alone with its ways out'
		).toBe(
			FIT_SAYS.operation(
				'sequencer',
				'several picks or reverts in progress: `git cherry-pick --continue` applies the rest to the branch checked out now, `git cherry-pick --quit` stops them and keeps what was done; `git revert` likewise'
			)
		);
	});

	it("FITMID — a merge stopped on the baseline and the page, ours taken and staged: --fit is refused while the merge is in progress, naming it alone with its way out; the merge committed, --fit runs, green, and x, which the merged side's record found fixed, is not held (Design F §5.2)", () => {
		const { R } = started('fitmid', { 'src/a.ts': LINE_X + LINE_Y });
		R.git('checkout', '-q', '-b', 'side');
		R.write('src/a.ts', X_FIXED);
		R.commit('side fixes x', ['src/a.ts']);
		writeCommitted(R, sweptAt('2026-12-18', '10:00:00'));
		R.git('checkout', '-q', 'main');
		R.write('src/b.ts', 'export const z = 3;\n');
		R.commit('main work', ['src/b.ts']);
		writeCommitted(R, sweptAt('2026-12-18', '11:00:00'));
		expect(R.tryGit('merge', '--no-edit', 'side').status, 'the merge stops on the baseline and the page').not.toBe(0);
		R.git('checkout', '--ours', '--', BASELINE_FILE, OPERATIONS_PAGE);
		R.git('add', '--', BASELINE_FILE, OPERATIONS_PAGE);
		expect(fitRefused(R, 'during the merge'), 'refused: the merge in progress, named alone').toBe(FIT_SAYS.operation('MERGE_HEAD', 'a merge: commit it'));
		R.commitIndex('the merge committed, ours taken');
		fitCommitted(R, 'after the merge commit');
		expect(heldNow(R), 'x not held').toEqual({ [HELD_Y]: 1 });
	});

	it("FITSTAGE — the sweep's commit reverted: --fit puts its record back and writes the baseline and the page, and stages all it wrote, leaving nothing unstaged or untracked, so one plain commit with no git add is green (Design F §5.2)", () => {
		const { R } = started('fitstage', { 'src/a.ts': LINE_X + LINE_Y });
		R.write('src/a.ts', X_FIXED);
		R.commit('fix x', ['src/a.ts']);
		const { folder } = writeCommitted(R, WRITE_AT);
		R.git('revert', '--no-edit', 'HEAD');
		expect(control(R), "the sweep's commit reverted: red, RECORDS STAY").toContain(recordsStay(folder, R.git('rev-parse', 'HEAD~1').trim()));
		const o = fitOn(R);
		expect([o.code, o.report?.outcome], `--fit writes: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		const status = R.git('status', '--porcelain', '--untracked-files=all')
			.split('\n')
			.filter((l) => l !== '');
		expect(
			status.map((l) => l.slice(3)).sort(byCodePoint),
			'what --fit wrote: the record put back, the baseline and the page'
		).toEqual([...RECORD_NAMES.map((n) => `${JPWB_PREFIX}${recordDir(folder)}/${n}`), `${JPWB_PREFIX}${BASELINE_FILE}`, `${JPWB_PREFIX}${OPERATIONS_PAGE}`].sort(byCodePoint));
		expect(
			status.filter((l) => l[1] !== ' '),
			'every path staged: nothing unstaged or untracked'
		).toEqual([]);
		R.git('commit', '-q', '-m', "--fit's output, as it staged it");
		expect(control(R), 'one plain commit, with no git add, is green').toEqual([]);
	});

	it("FIT-10 OVERLAYFIT — one commit edits a record's sweep.json and adds a fifth file beside it: --fit puts the folder back as its commit held it, by git restore with no overlay, so the fifth file goes; one commit of it is green (Design F §5.2)", () => {
		const { R, folder } = started('overlayfit', { 'src/a.ts': LINE_X });
		const dir = recordDir(folder);
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		R.write(`${dir}/sweep.json`, recordJson({ ...rec, outcome: { ...rec.outcome, findings: 99 } }));
		R.write(`${dir}/notes.txt`, 'a note\n');
		R.commit("one commit edits the record's sweep.json and adds a fifth file", [dir]);
		const red = control(R);
		expect(red, "the fifth file, not a record's").toContain(
			`RECORDS: ${folder} holds notes.txt, not a record's file (a record folder holds exactly run.json, results.json, sweep.json and README.md): git rm it`
		);
		expect(red, 'the sweep.json, not as any commit added it').toContain(notListed(folder));
		fitCommitted(R, 'edited, with a fifth file');
		expect(
			[existsSync(join(R.root, dir, 'notes.txt')), R.git('ls-files', '--', `${dir}/notes.txt`)],
			'the fifth file gone, from the work tree and the index (no overlay)'
		).toEqual([false, '']);
		expect(recordFile<SweepRecord>(R, folder, 'sweep.json'), 'the sweep.json as its commit held it').toEqual(rec);
	});
});
