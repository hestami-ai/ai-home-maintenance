/**
 * Q5's catch-up tests, census batch C (JAN-SONARCM S4; Design F §3, §4, §5.2, §5.3, §6, §7, §8; the build plan's Q5,
 * "Carry them as tests", and Step 16's part d): the verdicts of the model's scenarios FS1, K1, FS5, FORGE, SW2, SW8,
 * EXPIRED, NEWCOPYPIN and WINDOW (`f8scen.py`) that the census by content (2026-11-29, batch C; carry-later 125) found
 * no test holds whole, re-measured on this part's tree first (the batch's sixteenth, CRASHMID's, is held since Step 15
 * by the records test's 'FIT-6 CRASHMID —'). Each runs through the fake runner and real git in the real layout, asserts
 * Design F's form where the model's differs (the whole list the check gives, where the model asks only whether some red
 * names a clause; a renewal under a ruling that names its new expiry, where the model keeps the old ruling), and is seen
 * red under a mutant of the behaviour it pins (specs/step16d.json). One of the records tests' area files (the build
 * plan's Q2; carry-later 150: Q5's catch-up parts go into area files of their own, never the records test); the
 * fixtures are `verif/sonar-records-fixture.ts`'s, shared.
 *
 * Every sweep passes its clock, the engine, the account's names and the home folder (B7: the gate strips USERNAME and
 * USERPROFILE, and Bun names an unnamed user `unknown`), and every sweep whose output is committed asserts the check
 * green after (B13). Every --fit is the command's, with no scan. A history shape two tests share is built once, as a
 * base, and each test takes a copy of it.
 */

import { existsSync, readdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	BASELINE_FILE,
	byCodePoint,
	foundOf,
	OPERATIONS_PAGE,
	RECORD_NAMES,
	recordFolderName,
	recordJson,
	RECORDS_DIR,
	type ExpiredItem,
	type RunFinding,
	type RunResult,
	type RunResults,
	type SweepRecord
} from '../scripts/sonar/baseline.js';
import { REGISTER_FILE } from '../scripts/sonar/exceptions.js';
import { EXIT } from '../scripts/sonar/sweep.js';
import {
	base001,
	baseOf,
	blockNotGiven,
	commandOn,
	control,
	FIT_SAYS,
	firstOn,
	fitOn,
	HELD_W,
	HELD_X,
	HELD_Y,
	heldNow,
	jpwbRepo,
	LINE_W,
	LINE_X,
	LINE_Y,
	notProperOrWhole,
	PAGE_LINES,
	PAST_SONARJS,
	pinEntry,
	recordFile,
	recordOf,
	recordsStay,
	runFinding,
	seamsAt,
	setBaselines,
	setExceptions,
	started,
	SWEPT_AT,
	textNotGiven,
	twoPins,
	WHOLE_NOWHERE,
	WRITE_AFTER,
	WRITE_AT,
	writeCommitted,
	writeRecord,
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

// ── --write's KEPT, HELD and NEW in a file it did not analyse (Design F §3, §5.2, limit 3) ──────────────────────────

/** The model's FS1 line (f8scen.py): `const label = String(a.x);`, with a finding of typescript:S6551; its identity as a held count keys it, and what a --write keeps of it in f.ts once f.ts grows past SonarJS's limit (§5.2 KEPT). */
const LINE_LABEL = 'const label = String(a.x); // @S6551\n';
const HELD_LABEL = 'S6551 constlabel=String(a.x);//@S6551';
const KEPT_LABEL = { path: 'src/f.ts', key: 'typescript:S6551', code: 'constlabel=String(a.x);//@S6551', count: 1, perLine: 1 };

/** The model's K1 line (f8scen.py): `const v = String(o);`, with a finding of typescript:S6551; its identity, and what a --write keeps of it in f.ts. */
const LINE_V = 'const v = String(o); // @S6551\n';
const HELD_V = 'S6551 constv=String(o);//@S6551';
const KEPT_V = { path: 'src/f.ts', key: 'typescript:S6551', code: 'constv=String(o);//@S6551', count: 1, perLine: 1 };

/** The model's FS1 S3 line (f8scen.py): a secret, which the text-and-secrets sensor finds as secrets:S6290; its identity, and what a record finds of it on line 2 of f.ts, past SonarJS's limit's one comment line. */
const LINE_SECRET = 'const k = "abc"; // @SECRET\n';
const HELD_SECRET = 'S6290 constk="abc";//@SECRET';
const SECRET_FOUND = { rule: 'S6290', code: 'constk="abc";//@SECRET', at: [{ path: 'src/f.ts', line: 2, key: 'secrets:S6290' }] };

/** The model's SW2 J3 line (f8scen.py), one line holding two findings of typescript:S6551 (its template literal written as a sum, the line's text no rule reads); and its identity. */
const LINE_TWO = 'const s = String(a) + String(b); // @S6551 @S6551\n';
const HELD_TWO = 'S6551 consts=String(a)+String(b);//@S6551@S6551';

/** The model's SW2 J3b line (f8scen.py): `const s = String(a);`, with a finding of typescript:S6551; and its identity. */
const LINE_S = 'const s = String(a); // @S6551\n';
const HELD_S = 'S6551 consts=String(a);//@S6551';

/**
 * The fake runner's `runFiles` for FS-1 S3: the text-and-secrets sensor's one finding in f.ts, the secret on its line 2,
 * put into results.json once the runner has written it, as the runner writes it. The fake engine has no such sensor
 * (it gives a file a rule expects not to analyse no finding), so each sweep's run is given it (the census's note).
 */
function secretSensed(files: { readonly results: Record<string, unknown> }): void {
	const f = files.results['src/f.ts'] as { findings: unknown[] };
	f.findings = [{ rule: 'secrets:S6290', line: 2, column: 1, message: 'a secret on its line', code: LINE_SECRET.trimEnd() }];
}

describe("--write's KEPT, HELD and NEW in a file it did not analyse: one identity kept in one file while its analysed twin is fixed or copied, a secret found again past SonarJS's limit, a count kept again from the previous record's kept entry, and q, the least per line (S4; Design F §3, §5.2, limit 3)", () => {
	it("FS-1 S1 — label's line in f.ts and in g.ts at BASE-001 (held 2); in one commit f.ts grows past SonarJS's limit and g.ts's line is fixed: the --write keeps f.ts's finding by its line and g.ts's twin falls, so label is held 1 and nothing is new: KEPT is per file, and the analysed twin's fix takes nothing kept (Design F §3, §5.2, limit 3)", () => {
		const { R } = started('fs1s1', { 'src/f.ts': LINE_LABEL, 'src/g.ts': LINE_LABEL });
		expect(heldNow(R), 'held 2 at BASE-001').toEqual({ [HELD_LABEL]: 2 });
		R.write('src/f.ts', `${PAST_SONARJS}${LINE_LABEL}`);
		R.write('src/g.ts', 'const label = 1;\n');
		R.commit("f.ts grown past SonarJS's limit; g.ts's line fixed", ['src/f.ts', 'src/g.ts']);
		const { folder, o } = writeCommitted(R, WRITE_AT);
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		expect([rec.notAnalysed, rec.found, rec.kept], 'f.ts not analysed, nothing found, and its finding kept by its line').toEqual([[{ path: 'src/f.ts', kind: 'bridgeTookNone' }], [], [KEPT_LABEL]]);
		expect([o.code, o.report?.newFindings, rec.outcome.fallen], "nothing new, and g.ts's twin fallen").toEqual([EXIT.WRITTEN, 0, 1]);
		expect(heldNow(R), 'held 1: the finding kept in f.ts').toEqual({ [HELD_LABEL]: 1 });
	});

	it("FS-1 S2 — label's line in f.ts alone at BASE-001 (held 1); in one commit f.ts grows past SonarJS's limit and g.ts takes a copy of the line: the --write keeps f.ts's one and finds g.ts's, and reports the copy NEW, 1 of the identity's 2, since NEW is found plus kept less HELD, naming every place of it, g.ts's line and f.ts's kept count; label held 1 (Design F §3, §5.2)", () => {
		const { R } = started('fs1s2', { 'src/f.ts': LINE_LABEL });
		R.write('src/f.ts', `${PAST_SONARJS}${LINE_LABEL}`);
		R.write('src/g.ts', LINE_LABEL);
		R.commit("f.ts grown past SonarJS's limit; a copy of the line in g.ts", ['src/f.ts', 'src/g.ts']);
		const { folder, o } = writeCommitted(R, WRITE_AT);
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		expect([rec.found, rec.kept], "g.ts's copy found, and f.ts's one kept").toEqual([[{ rule: 'S6551', code: 'constlabel=String(a.x);//@S6551', at: [{ path: 'src/g.ts', line: 1, key: 'typescript:S6551' }] }], [KEPT_LABEL]]);
		expect([o.code, o.report?.newFindings, newLines(o.said)], 'the copy is new: 1 of 2').toEqual([EXIT.NEW_FINDINGS, 1, ['new: S6551 `constlabel=String(a.x);//@S6551`: 1, at src/g.ts:1, src/f.ts (kept 1)']]);
		expect(heldNow(R), 'held 1').toEqual({ [HELD_LABEL]: 1 });
	});

	it("FS-1 S3 — f.ts past SonarJS's limit from the start, its secret line read by the text-and-secrets sensor: --first finds the secret, so BASE-001 holds S6290 once; a --write with nothing changed finds it again under F-16's selection and keeps nothing, since that sensor read the file: nothing new, S6290 held 1 (Design F §3, §5.2 KEPT; F-16, F-28)", () => {
		const R = jpwbRepo('fs1s3');
		R.write('src/f.ts', `${PAST_SONARJS}${LINE_SECRET}`);
		R.commit('code', ['src/f.ts']);
		const first = firstOn(R, seamsAt(R, SWEPT_AT, { runFiles: secretSensed }));
		expect(first.report, `--first writes: ${first.refused}`).toMatchObject({ outcome: 'written', mode: 'first' });
		const base = recordOf(first);
		setBaselines(R, [base001(base)]);
		R.commit('the data commit', [recordDir(base), BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
		expect(control(R), "the data commit of --first's output is green").toEqual([]);
		expect(heldNow(R), 'BASE-001 holds the secret once').toEqual({ [HELD_SECRET]: 1 });
		const { folder, o } = writeCommitted(R, WRITE_AT, { runFiles: secretSensed });
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		expect([rec.notAnalysed, rec.found, rec.kept], 'f.ts not analysed by the JS/TS analyzer, its secret found again, nothing kept').toEqual([[{ path: 'src/f.ts', kind: 'bridgeTookNone' }], [SECRET_FOUND], []]);
		expect([o.code, o.report?.newFindings], 'nothing new').toEqual([EXIT.WRITTEN, 0]);
		expect(heldNow(R), 'S6290 held 1: found again, never kept').toEqual({ [HELD_SECRET]: 1 });
	});

	it("K1 — v's line in f.ts and in g.ts at BASE-001 (held 2); f.ts grows past SonarJS's limit and g.ts's line is fixed, and the --write of 2026-12-18 keeps f.ts's one (held 1); g.ts's line then written back by hand, and the --write of 2027-01-18, f.ts still not analysed, keeps f.ts's one again, from the previous record's kept entry, and reports g.ts's line NEW: the record after the fix bounds it; held 1 (Design F §5.2 KEPT, §7's fix put back by hand)", () => {
		const { R } = started('k1', { 'src/f.ts': LINE_V, 'src/g.ts': LINE_V });
		R.write('src/f.ts', `${PAST_SONARJS}${LINE_V}`);
		R.write('src/g.ts', 'const v = 1;\n');
		R.commit("f.ts grown past SonarJS's limit; g.ts's line fixed", ['src/f.ts', 'src/g.ts']);
		const one = writeCommitted(R, WRITE_AT);
		expect([recordFile<SweepRecord>(R, one.folder, 'sweep.json').kept, heldNow(R)], "f.ts's one kept from the first record's found: held 1").toEqual([[KEPT_V], { [HELD_V]: 1 }]);
		R.write('src/g.ts', LINE_V);
		R.commit("g.ts's line written back by hand", ['src/g.ts']);
		const two = writeCommitted(R, WRITE_AFTER);
		const rec = recordFile<SweepRecord>(R, two.folder, 'sweep.json');
		expect([rec.notAnalysed, rec.kept], "f.ts still not analysed, its one kept again, from the previous record's kept entry").toEqual([[{ path: 'src/f.ts', kind: 'bridgeTookNone' }], [KEPT_V]]);
		expect([two.o.code, two.o.report?.newFindings, newLines(two.o.said)], "g.ts's written-back line is new").toEqual([EXIT.NEW_FINDINGS, 1, ['new: S6551 `constv=String(o);//@S6551`: 1, at src/g.ts:1, src/f.ts (kept 1)']]);
		expect(heldNow(R), 'held 1').toEqual({ [HELD_V]: 1 });
	});

	it("SW-2 J3 — f.ts's one line holding two findings of S6551 at BASE-001 (held 2); f.ts grows past SonarJS's limit, and the --write of 2026-12-18 keeps both, q the least number of findings on a line of it that holds one, 2: nothing falls; f.ts shrinks back and is analysed, and the --write of 2027-01-18 finds both: nothing new, held 2 (Design F §3, §5.2 KEPT's q)", () => {
		const { R } = started('sw2j3', { 'src/f.ts': LINE_TWO });
		expect(heldNow(R), 'held 2: one line, two findings').toEqual({ [HELD_TWO]: 2 });
		R.write('src/f.ts', `${PAST_SONARJS}${LINE_TWO}`);
		R.commit("f.ts grown past SonarJS's limit", ['src/f.ts']);
		const one = writeCommitted(R, WRITE_AT);
		const rec = recordFile<SweepRecord>(R, one.folder, 'sweep.json');
		expect([rec.kept, rec.outcome.fallen, one.o.report?.newFindings], 'both kept, q 2: nothing falls, nothing new').toEqual([
			[{ path: 'src/f.ts', key: 'typescript:S6551', code: 'consts=String(a)+String(b);//@S6551@S6551', count: 2, perLine: 2 }],
			0,
			0
		]);
		expect(heldNow(R), 'held 2').toEqual({ [HELD_TWO]: 2 });
		R.write('src/f.ts', LINE_TWO);
		R.commit('f.ts shrinks back', ['src/f.ts']);
		const two = writeCommitted(R, WRITE_AFTER);
		expect([two.o.code, two.o.report?.newFindings], 'both found again: nothing new').toEqual([EXIT.WRITTEN, 0]);
		expect(heldNow(R), 'held 2').toEqual({ [HELD_TWO]: 2 });
	});

	it("SW-2 J3b — s's line twice in f.ts at BASE-001 (held 2); in one commit f.ts grows past SonarJS's limit and one of the two lines is deleted: the --write keeps one, the smaller of P (2) and L × q (1 × 1), and reports one fall, in its outcome and its README, at the places the last sweep found it; held 1 (Design F §3, §5.2 KEPT and FALLEN, limit 3)", () => {
		const { R } = started('sw2j3b', { 'src/f.ts': LINE_S + LINE_S });
		R.write('src/f.ts', `${PAST_SONARJS}${LINE_S}`);
		R.commit("f.ts grown past SonarJS's limit; one of its two lines deleted", ['src/f.ts']);
		const { folder, o } = writeCommitted(R, WRITE_AT);
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		expect([rec.kept, rec.outcome.fallen, o.code], 'one kept, one fallen, nothing new').toEqual([[{ path: 'src/f.ts', key: 'typescript:S6551', code: 'consts=String(a);//@S6551', count: 1, perLine: 1 }], 1, EXIT.WRITTEN]);
		expect((R.read(`${recordDir(folder)}/README.md`) ?? '').split('\n'), "the README's fall, where the last sweep found it").toEqual(
			expect.arrayContaining(['Fallen: 1 finding(s), held no more.', '- S6551: 1, where the last sweep found or kept it: `src/f.ts` line 1, `src/f.ts` line 2'])
		);
		expect(heldNow(R), 'held 1').toEqual({ [HELD_S]: 1 });
	});
});

// ── The held count's evidence: a fix and its sweep's commit reverted, and records written by hand (Design F §3, §4) ──

/** The model's X fixed (f8scen.py's `'const x = 1;\n'`): the line's finding gone. */
const X_FIXED = 'const x = 1;\n';

/**
 * The model's FS5 (f8scen.py): x twice in a.ts at BASE-001; one copy fixed and committed, and the --write of 2026-12-18
 * committed; then that sweep's commit reverted, and the fix reverted too. Built once; each test gets a copy, with the
 * 12-18 record's folder and its sweep commit (so that the red and the way out after it are tests of their own, each
 * well inside the watchdog on a loaded machine).
 */
function revertedPartialFix(name: string): { readonly R: JpwbRepo; readonly folder: string; readonly sweep: string } {
	const made = baseOf('q5c: one copy of x fixed and swept, then the sweep and the fix reverted', () => {
		const { R } = started('base', { 'src/a.ts': LINE_X + LINE_X });
		R.write('src/a.ts', `${LINE_X}${X_FIXED}`);
		const fix = R.commit('one copy of x fixed', ['src/a.ts']);
		const { folder } = writeCommitted(R, WRITE_AT);
		const sweep = R.head();
		R.git('revert', '--no-edit', sweep);
		R.git('revert', '--no-edit', fix);
		return { R, folder, sweep };
	});
	return { ...made, R: made.R.copy(name) };
}

/**
 * The model's forge_copy and FORGE (f8scen.py): a record written by hand from BASE-001's own three files, as a forger
 * would copy them, so that its provenance is BASE-001's by construction: its sweep.json of `kind`, dated `date` (its
 * startedAt that day's first instant), naming HEAD and no previous record, its found as its results.json gives it under
 * F-16's selection; its run.json of HEAD's tree, started a second later; its results.json with a.ts's findings as
 * `edit` leaves them; and a README. Its folder is named by its date and HEAD.
 */
function forged(R: JpwbRepo, base: string, kind: SweepRecord['kind'], date: string, edit: (findings: readonly RunFinding[]) => RunFinding[] = (f) => [...f]): { readonly folder: string; readonly files: Readonly<Record<string, string>> } {
	const head = R.head();
	const rec = recordFile<SweepRecord>(R, base, 'sweep.json');
	const run = recordFile<{ readonly tree?: Readonly<Record<string, unknown>> } & Readonly<Record<string, unknown>>>(R, base, 'run.json');
	const was = recordFile<Record<string, RunResult>>(R, base, 'results.json');
	const a = was['src/a.ts'] as RunResult;
	const results: RunResults = { ...was, 'src/a.ts': { ...a, findings: edit(a.findings) } };
	const folder = recordFolderName(date, head);
	const made: SweepRecord = { ...rec, kind, date, startedAt: `${date}T00:00:00.000Z`, commit: head, previous: null, found: foundOf(results) };
	return {
		folder,
		files: {
			'sweep.json': recordJson(made),
			'run.json': recordJson({ ...run, startedAt: `${date}T00:00:01.000Z`, tree: { ...run.tree, head } }),
			'results.json': recordJson(results),
			'README.md': `# A sweep written by hand: ${folder}\n`
		}
	};
}

describe("the held count's evidence: a partial fix and its sweep's commit reverted, then --fit; and records written by hand, one that finds more, a first record's sweep.json alone, and one that finds less (S4; Design F §3, §4, §6.2b, §6.2e, §7, limit 7)", () => {
	it("FS-5 red — x twice in a.ts at BASE-001 (held 2); one copy fixed, and the --write of 2026-12-18 records the fall; then that sweep's commit reverted, and the fix reverted too: x is there twice again, and the 12-18 record, out of HEAD's tree, stays evidence, so the check is red, RECORDS STAY naming it, and the baseline, BASE-001's again, above what the records give, the least of 2 and 1 (Design F §3, §6.2e, §7: a fix reverted; a sweep's commit reverted)", () => {
		const { R, folder, sweep } = revertedPartialFix('fs5red');
		expect([R.read('src/a.ts'), R.git('ls-tree', '--name-only', 'HEAD', '--', recordDir(folder)).trim()], "x twice again, and the 12-18 record out of HEAD's tree").toEqual([LINE_X + LINE_X, '']);
		expect(control(R), "red: the 12-18 record stays evidence out of HEAD's tree").toEqual([recordsStay(folder, sweep), textNotGiven('S1 `constx=1;//@S1`: the file holds 2, the records give 1')]);
	});

	it("FS-5 — then --fit puts the 12-18 record back from its sweep commit, and one commit of what it staged is green; the --write of 2027-01-18 finds x twice and holds it at the least of 2, 1 and 2, so one is NEW, reported at both its places; held 1, and green (Design F §3, §5.2, §7)", () => {
		const { R, folder, sweep } = revertedPartialFix('fs5');
		const fit = fitCommitted(R, 'the reverted record');
		expect(fit.said.split('\n')[0], 'the 12-18 record put back from its sweep commit').toBe(FIT_SAYS.putBack(folder, sweep).trimEnd());
		const { o } = writeCommitted(R, WRITE_AFTER);
		expect([o.code, o.report?.newFindings, newLines(o.said)], 'one new, at both its places').toEqual([EXIT.NEW_FINDINGS, 1, ['new: S1 `constx=1;//@S1`: 1, at src/a.ts:1, src/a.ts:2']]);
		expect(heldNow(R), 'held 1: the least of 2, 1 and 2').toEqual({ [HELD_X]: 1 });
	});

	it("FORGE higher — x and y at BASE-001; a write record written by hand from BASE-001's files, dated 2026-12-01, naming HEAD and no previous record, whole, its found and results.json adding a finding the code does not hold (S9 `forged;` at line 9), committed: proper, whole and listed at its path, it reads as any newer record of the tree does, the check red for its lastSweep block, the baseline's text and the page alone, never 2b; --fit's output committed is green, and no count rises: the forged finding is not held, x and y each held 1, the least found over every proper version (Design F §3: a record never gives a finding more room; limit 7)", () => {
		const { R, folder: base } = started('forgehigher', { 'src/a.ts': LINE_X + LINE_Y });
		const f = forged(R, base, 'write', '2026-12-01', (found) => [...found, runFinding('typescript:S9', 9, 'forged;')]);
		writeRecord(R, f);
		R.commit('a write record written by hand that finds more', [recordDir(f.folder)]);
		expect(control(R), 'the forged record committed: red as for any newer record of the tree').toEqual([blockNotGiven('lastSweep', f.folder), textNotGiven("its lastSweep block is not the records'"), PAGE_LINES]);
		fitCommitted(R, 'a record written by hand that finds more');
		expect(heldNow(R), 'x and y each held 1; the forged finding not held').toEqual({ [HELD_X]: 1, [HELD_Y]: 1 });
	});

	it("FORGE older alone — x and y at BASE-001; the sweep.json of a first record written by hand, dated 2026-11-01, before BASE-001's, committed alone: the check is red, 2b naming its folder, which no listed commit holds whole, and the page, but never APPROVED: a sweep.json committed alone is not whole, so it is no candidate for BASE-001's place; removed as 2b says and committed, green; --fit's output committed, green, x and y each held 1 (Design F §3, §4, §6.2b, §6.3, limit 7)", () => {
		const { R, folder: base } = started('forgeolderalone', { 'src/a.ts': LINE_X + LINE_Y });
		const f = forged(R, base, 'first', '2026-11-01');
		writeRecord(R, f, ['run.json', 'results.json', 'README.md']);
		R.commit("a first record's sweep.json written by hand, committed alone", [recordDir(f.folder)]);
		expect(control(R), 'the lone sweep.json committed: 2b and the page, never APPROVED').toEqual([notProperOrWhole(f.folder, 'its run.json is missing, or is not a JSON object', WHOLE_NOWHERE), PAGE_LINES]);
		R.git('rm', '-r', '-q', '--', recordDir(f.folder));
		R.commitIndex('the lone sweep.json removed, as 2b says');
		expect(control(R), 'removed and committed: green, its evidence staying in history').toEqual([]);
		fitCommitted(R, 'the lone sweep.json removed');
		expect(heldNow(R), 'x and y each held 1').toEqual({ [HELD_X]: 1, [HELD_Y]: 1 });
	});

	it("FORGE lower — x and y at BASE-001; a write record written by hand from BASE-001's files, dated 2026-12-01, whole, its found and results.json leaving y out, committed: proper, whole and listed, it is evidence, the check red for its lastSweep block, the baseline's y and the page alone; --fit's output committed is green, and y comes off, a safe loss: a record that finds less can only lower the count, x alone held (Design F §3: the least found over every proper version; limit 7)", () => {
		const { R, folder: base } = started('forgelower', { 'src/a.ts': LINE_X + LINE_Y });
		const f = forged(R, base, 'write', '2026-12-01', (found) => found.filter((x) => x.rule !== 'typescript:S2'));
		writeRecord(R, f);
		R.commit('a write record written by hand that finds less', [recordDir(f.folder)]);
		expect(control(R), 'the forged record committed: red as for any newer record of the tree that finds less').toEqual([
			blockNotGiven('lastSweep', f.folder),
			textNotGiven('S2 `consty=2;//@S2`: the file holds 1, the records give 0'),
			PAGE_LINES
		]);
		fitCommitted(R, 'a record written by hand that finds less');
		expect(heldNow(R), 'x alone held: y came off').toEqual({ [HELD_X]: 1 });
	});
});

// ── The register's evidence: an item listed again, a pin of a later copy, and the window (Design F §3, §5.3, §8) ──────

/** The model's P1 (f8scen.py): EXC-001 pins p.ts's `let w = 0;` until 2026-12-01, approved by the fixture register's first term, REG-D-900. */
const P1 = pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2026-12-01');

/** The item a record lists for P1 past its term (§5.3): its whole pin, its `named` the entry's own count. */
const ITEM: ExpiredItem = { entry: 'EXC-001', ruling: 'REG-D-900', path: 'src/p.ts', key: 'typescript:S7', code: 'letw=0;//@S7', expiry: '2026-12-01', named: 1 };

/** w as a --write reports it new, one of it, at p.ts's line and q.ts's (Design F §5.2). */
const W_NEW = 'new: S7 `letw=0;//@S7`: 1, at src/p.ts:1, src/q.ts:1';

/** The last line a --write prints once it has written `folder`, the baseline and the page (Design F §5.2). */
const wrote = (folder: string): string => `sonar:sweep --write: wrote ${RECORDS_DIR}/${folder}/, ${BASELINE_FILE} and the cycle lines of ${OPERATIONS_PAGE}; commit them in their own commit`;

/**
 * The model's WINDOW base (f8scen.py): p.ts's w, EXC-001 pinning it until 2026-12-01 in the register from the code
 * commit (two_pins), and the --write of 2026-11-25, before its term, committed. Built once; each test gets a copy.
 */
function sweptBeforeTerm(name: string): JpwbRepo {
	const made = baseOf('q5c: p.ts pinned until 2026-12-01, swept on 2026-11-25', () => {
		const { R } = twoPins('base', { 'src/p.ts': LINE_W }, [P1]);
		writeCommitted(R, sweptAt('2026-11-25'));
		return { R };
	});
	return made.R.copy(name);
}

describe("the register's evidence: an expired item listed again at the next --write, a pin of a copy made after BASE-001, and the window before the first --write past a term, a renewal and a deletion (S4; Design F §3, §5.3, limits 9, 11 and 13)", () => {
	it("EXPIRED — p.ts's and q.ts's w, EXC-001 pinning p.ts's until 2026-12-01 in the register from the code commit (held 2): the --write of 2026-12-18 runs past its term and lists its whole pin, w falls to 1, and one is new; the --write of 2027-01-18, EXC-001 still in the register, lists the same item again and reports one new again, and nothing falls: N* takes each item once, at its largest named, so w falls only once, held 1 after both (Design F §3, §5.3: no carry-forward)", () => {
		const { R } = twoPins('expired', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		expect(heldNow(R), 'held 2').toEqual({ [HELD_W]: 2 });
		const one = writeCommitted(R, WRITE_AT);
		const first = recordFile<SweepRecord>(R, one.folder, 'sweep.json');
		expect([first.expired, first.outcome.fallen, one.o.report?.newFindings, newLines(one.o.said)], 'past its term: the item listed, one fallen, one new').toEqual([[ITEM], 1, 1, [W_NEW]]);
		expect(one.o.said.split('\n'), "its whole report: one new, and w's fall, which this --write's own expiry makes, never reported apart (Design F §5.2, F:L273-275)").toEqual([wrote(one.folder), W_NEW, '']);
		expect(heldNow(R), 'held 1').toEqual({ [HELD_W]: 1 });
		const two = writeCommitted(R, WRITE_AFTER);
		const second = recordFile<SweepRecord>(R, two.folder, 'sweep.json');
		expect([second.expired, second.outcome.fallen, two.o.report?.newFindings, newLines(two.o.said)], 'the same item listed again: one new again, nothing fallen').toEqual([[ITEM], 0, 1, [W_NEW]]);
		expect((R.read(`${recordDir(two.folder)}/README.md`) ?? '').split('\n').includes('Fallen: none.'), 'no fall in its README').toBe(true);
		expect(two.o.said.split('\n'), 'its whole report: one new again, and no fall, reported apart or otherwise').toEqual([wrote(two.folder), W_NEW, '']);
		expect(heldNow(R), 'held 1 after both').toEqual({ [HELD_W]: 1 });
	});

	it("EVD-6 NEWCOPYPIN — r.ts's w at BASE-001 (held 1), and no exception; then a copy of the line in p.ts and EXC-001, pinning p.ts's until 2026-12-01, committed together: the check is green, the pin read as a pin of r.ts's unpinned BASE-001 finding, since R-RUN counts by identity, and S5's join finds p.ts's line (limit 9); the --write of 2026-12-18, past its term, lists EXC-001's item and holds w at 0: r.ts's twin falls with the expiry, and both are new (limit 13) (Design F §3, §5.3)", () => {
		const { R } = started('newcopypin', { 'src/r.ts': LINE_W });
		R.write('src/p.ts', LINE_W);
		setExceptions(R, [P1]);
		R.commit('a copy of the line in p.ts, pinned by EXC-001, committed together', ['src/p.ts', REGISTER_FILE]);
		expect(control(R), "green: the new copy's pin reads as a pin of r.ts's BASE-001 finding").toEqual([]);
		const { folder, o } = writeCommitted(R, WRITE_AT);
		expect(recordFile<SweepRecord>(R, folder, 'sweep.json').expired, "EXC-001's item, past its term").toEqual([ITEM]);
		expect([o.code, o.report?.newFindings, newLines(o.said)], 'both new').toEqual([EXIT.NEW_FINDINGS, 2, ['new: S7 `letw=0;//@S7`: 2, at src/p.ts:1, src/r.ts:1']]);
		expect(heldNow(R), "held 0: r.ts's twin fell with the expiry").toEqual({});
	});

	it("EVD-3 WINDOW renew — p.ts's w, EXC-001 pinning it until 2026-12-01, and the --write of 2026-11-25 before its term; after the term, before any --write past it, EXC-001's expiry moved to 2027-12-01 under a ruling that names the new date (REG-D-901), and committed: green; the --write of 2026-12-18 lists no expiry, since a term binds as the register holds it at each --write, so the renewal is no expiry: w held 1, nothing new (Design F §5.3's window, limit 11)", () => {
		const R = sweptBeforeTerm('windowrenew');
		setExceptions(R, [pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2027-12-01', { ruling: 'REG-D-901' })]);
		R.commit('EXC-001 renewed after its term, before the first --write past it', [REGISTER_FILE]);
		expect(control(R), 'the renewal committed: green').toEqual([]);
		const { folder, o } = writeCommitted(R, WRITE_AT);
		expect(recordFile<SweepRecord>(R, folder, 'sweep.json').expired, 'no expiry').toEqual([]);
		expect([o.code, o.report?.newFindings], 'nothing new').toEqual([EXIT.WRITTEN, 0]);
		expect(heldNow(R), 'w held 1').toEqual({ [HELD_W]: 1 });
	});

	it("EVD-3 WINDOW delete — p.ts's w, EXC-001 pinning it until 2026-12-01, and the --write of 2026-11-25 before its term; after the term, before any --write past it, EXC-001 deleted from the register, and committed: green; the --write of 2026-12-18 lists no expiry: the deletion makes w a plain BASE-001 hold again, held 1, nothing new (Design F §5.3's window, limit 11)", () => {
		const R = sweptBeforeTerm('windowdelete');
		setExceptions(R, []);
		R.commit('EXC-001 deleted after its term, before the first --write past it', [REGISTER_FILE]);
		expect(control(R), 'the deletion committed: green').toEqual([]);
		const { folder, o } = writeCommitted(R, WRITE_AT);
		expect(recordFile<SweepRecord>(R, folder, 'sweep.json').expired, 'no expiry').toEqual([]);
		expect([o.code, o.report?.newFindings], 'nothing new').toEqual([EXIT.WRITTEN, 0]);
		expect(heldNow(R), 'w held 1').toEqual({ [HELD_W]: 1 });
	});
});

// ── A crash before the record's rename (Design F §3, §5.2) ─────────────────────────────────────────────────────────

describe("a crash before the record's rename leaves nothing the check reads: the checked record stays in its run folder, under the ignored .sonar-remediation/ (S4; Design F §3, §5.2)", () => {
	it("SW-8 — x fixed and committed; the --write of 2026-12-18 writes its checked record into its run folder's record/, under the ignored .sonar-remediation/, and its rename into place fails, an i/o error never tried again, as a crash before the rename: refused after its scan, the checked record's place named with its way out; nothing is in place, the baseline and the page HEAD's, git's status clean, and the check green, x still held (Design F §3, §5.2: a crash before the rename leaves nothing the check reads)", () => {
		const { R } = started('sw8', { 'src/a.ts': LINE_X });
		R.write('src/a.ts', X_FIXED);
		const head = R.commit('fix x', ['src/a.ts']);
		const folder = recordFolderName(WRITE_AT.slice(0, 10), head);
		const into = join(R.root, RECORDS_DIR, folder);
		let tries = 0;
		const crash = (from: string, to: string): void => {
			if (to === into) {
				tries += 1;
				throw Object.assign(new Error('EIO: i/o error, rename'), { code: 'EIO' });
			}
			renameSync(from, to);
		};
		const o = commandOn(R, ['--write'], seamsAt(R, WRITE_AT, {}, { rename: crash }));
		expect(tries, "the record's rename tried once: an i/o error is never tried again (W6-9 tries again only EPERM, EACCES and EBUSY)").toBe(1);
		const run = WRITE_AT.replaceAll(':', '-').replaceAll('.', '-');
		expect([o.code, o.report], "refused after its scan, the checked record's place named with its way out").toEqual([
			EXIT.REFUSED,
			{
				outcome: 'refused',
				mode: 'write',
				reasons: [
					`after its scan, its record could not be renamed into place (EIO): it is checked, proper and whole, in .sonar-remediation/sweeps/${run}/record/: move it into place by hand, as ${recordDir(folder)}, commit it, then --fit, then commit what it staged`
				],
				afterScan: true
			}
		]);
		expect([existsSync(into), R.git('status', '--porcelain', '--untracked-files=all')], "nothing in place, and git's status clean: the baseline and the page HEAD's, the run folder ignored").toEqual([false, '']);
		const scratch = join(R.root, '.sonar-remediation', 'sweeps', run, 'record');
		expect(existsSync(scratch) ? readdirSync(scratch).sort(byCodePoint) : [], 'the checked record, in its run folder').toEqual([...RECORD_NAMES].sort(byCodePoint));
		expect(control(R), 'green: nothing the check reads changed').toEqual([]);
		expect(heldNow(R), 'x still held: no record found it fixed').toEqual({ [HELD_X]: 1 });
	});
});
