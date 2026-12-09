/**
 * --write's scenarios (JAN-SONARCM S4; Design F §3, §5.1, §5.2, §5.3; the build plan's Step 8, its part b): the model's
 * scenarios of the sweep that writes (`f8scen.py`), each through the fake runner and real git in the real layout, each
 * seen red under its control first (the build plan's §3, "Seen red first"). One of the records tests' area files (the
 * build plan's Q2, as part 7c measured it: from Step 8 each step's scenarios go into a file of their own); the fixtures
 * are `verif/sonar-records-fixture.ts`'s, shared.
 *
 * Every sweep passes its clock, the engine, the account's names and the home folder (B7: the gate strips USERNAME and
 * USERPROFILE, and Bun names an unnamed user `unknown`), and every sweep whose output is committed asserts the check
 * green after (B13), so that each later clause re-checks every earlier scenario.
 */

import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BASELINE_FILE, byCodePoint, OPERATIONS_PAGE, recordJson, RECORDS_DIR, scopeSettingsHash, type BaselineFile, type RunRecord as RunFile, type RunResults, type SweepRecord } from '../scripts/sonar/baseline.js';
import { readHistory } from '../scripts/sonar/baseline-history.js';
import { gitPort } from '../scripts/sonar/census.js';
import { REGISTER_FILE } from '../scripts/sonar/exceptions.js';
import { CENSUS_FILE, type Census } from '../scripts/sonar/scope.js';
import { EXIT, type Spawn, type SweepSeams } from '../scripts/sonar/sweep.js';
import {
	baseOf,
	commandOn,
	control,
	ENGINE,
	fakeRunner,
	FIT_SAYS,
	fitOn,
	HELD_W,
	HELD_Y,
	heldNow,
	jpwbRepo,
	layoutScratch,
	LINE_W,
	LINE_W_FIXED,
	LINE_X,
	LINE_Y,
	notListed,
	PAST_SERVER,
	PAST_SONARJS,
	pinEntry,
	REBASELINE,
	recordFile,
	seamsAt,
	SERVER_SAID,
	setExceptions,
	sha256,
	short,
	started,
	SWEPT_AT,
	TWO_FIRSTS_WAY,
	twoPins,
	WRITE_AFTER,
	WRITE_AT,
	writeCommitted,
	type FakeRun,
	type JpwbRepo
} from './sonar-records-fixture.js';

const load = createRequire(import.meta.url);
/** runner-core.cjs, as the tests load it: the runner's own definitions, never re-typed. */
const core = load('../scripts/sonar/runner-core.cjs') as typeof import('../scripts/sonar/runner-core.cjs');

/** A run folder's file, parsed. */
function runFile<T>(dir: string, name: string): T {
	return JSON.parse(readFileSync(join(dir, name), 'utf8')) as T;
}

/** When a fixture's sweep of `day` starts, at WRITE_AT's hour: the model's sweeps go by their day (f8scen.py). */
const sweptAt = (day: string): string => `${day}T09:00:00.000Z`;

/** How --write's pre-scan says the check is red (Design F §5.1), before the check's own words. */
const CHECK_RED = 'the check is red, and a sweep records only a tree the check holds green: ';

/** What a refused sweep leaves as it was: the records folder, the baseline, the page, and git's status. */
function untouched(R: JpwbRepo): unknown[] {
	return [readdirSync(join(R.root, RECORDS_DIR)).sort(byCodePoint), R.read(BASELINE_FILE), R.read(OPERATIONS_PAGE), R.git('status', '--porcelain', '--untracked-files=all')];
}

/**
 * The model's refused `m.sweep(r, 'write', …)` (f8scen.py): --write over a fixture's checkout through the command,
 * refused, and nothing written; its outcome, with how many times it ran bun (none, when it refused before the scan).
 */
function writeRefused(R: JpwbRepo, at: string, run: Omit<FakeRun, 'at'> = {}, more: SweepSeams = {}): ReturnType<typeof commandOn> & { readonly spawned: number } {
	const before = untouched(R);
	const seams = seamsAt(R, at, run, more);
	let spawned = 0;
	const spawn: Spawn = (args) => {
		spawned += 1;
		return (seams.spawn as Spawn)(args);
	};
	const o = commandOn(R, ['--write'], { ...seams, spawn });
	expect([o.code, o.report?.outcome], `--write is refused: ${o.said}`).toEqual([EXIT.REFUSED, 'refused']);
	expect(untouched(R), 'nothing written').toEqual(before);
	return { ...o, spawned };
}

/** What a --write printed as new: each identity, its count and every place of it in its record (Design F §5.2). */
function newLines(said: string): string[] {
	return said.split('\n').filter((line) => line.startsWith('new: '));
}

/** The model's pins (f8scen.py's P1 and P2): EXC-001 pins p.ts's `let w = 0;` until 2026-12-01, EXC-002 s.ts's until 2027-02-01. */
const P1 = pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2026-12-01');
const P2 = pinEntry('EXC-002', 'src/s.ts', LINE_W, 1, '2027-02-01');

describe("the fake runner's grammar: what the fake engine reports of each census file, and the runner's own judging of what it did not analyse (the build plan's §3; the model's marker grammar, f8mock.py)", () => {
	it("FAKE RUNNER — each @S<n> a finding of typescript:S<n> on its line; `// @TWICE n` reports line n's twice, `// @QUIET n` none of line n's, and a line holding `-- EXC-` none; a flaky file's findings dropped, its bytes unchanged; and each file a rule expects not to analyse judged by the runner's own functions from the server's words for it", () => {
		const R = jpwbRepo('fakerunner');
		const a = ['const a = 1; // @S1', 'const b = 2; // @S2 @S3', 'const c = 3; // @S4', 'const d = 4; // @S5 -- EXC-001 kept', '// @TWICE 2', '// @QUIET 3', ''].join('\n');
		const flaky = 'const e = 5; // @S6\n';
		R.write('src/a.ts', a);
		R.write('src/b.ts', flaky);
		R.write('src/c.d.ts', 'export type T = 1; // @S8\n');
		R.write('src/d.ts', `${PAST_SONARJS}const f = 6; // @S9\n`);
		R.write('src/e.ts', `${PAST_SERVER}const g = 7; // @S9\n`);
		R.commit('the fake engine\'s grammar', ['src/a.ts', 'src/b.ts', 'src/c.d.ts', 'src/d.ts', 'src/e.ts']);
		const dir = join(R.root, '.sonar-remediation', 'sweeps', 'fake');
		mkdirSync(dir, { recursive: true });
		const ran = fakeRunner(R, { at: SWEPT_AT, flaky: ['src/b.ts'] })(['run', 'sonar:scan', '--out', dir, '--all']);
		expect(ran, 'the runner exits 4: files not analysed').toEqual({ status: 4 });
		const results = runFile<Record<string, { status: string; sha256: string; kind?: string; said?: string; judged?: boolean; findings: { rule: string; line: number; code: string }[] }>>(dir, 'results.json');
		expect(
			results['src/a.ts']?.findings.map((f) => `${f.rule} ${f.line} ${f.code}`),
			"a.ts: line 2's findings twice, none of line 3 (@QUIET) or line 4 (-- EXC-)"
		).toEqual(['typescript:S1 1 const a = 1; // @S1', 'typescript:S2 2 const b = 2; // @S2 @S3', 'typescript:S2 2 const b = 2; // @S2 @S3', 'typescript:S3 2 const b = 2; // @S2 @S3', 'typescript:S3 2 const b = 2; // @S2 @S3']);
		expect(
			[results['src/b.ts']?.status, results['src/b.ts']?.findings, results['src/b.ts']?.sha256],
			"b.ts, the flaky set's: analysed, its findings dropped, its bytes unchanged"
		).toEqual(['ok', [], sha256(flaky)]);
		expect(
			Object.fromEntries(['src/c.d.ts', 'src/d.ts', 'src/e.ts'].map((f) => [f, [results[f]?.status, results[f]?.kind, results[f]?.said, results[f]?.findings]])),
			"each file a rule expects not to analyse: its kind and the server's words, by the runner's own judging"
		).toEqual({
			'src/c.d.ts': ['not analysed', 'notIndexed', '0 files indexed', []],
			'src/d.ts': ['not analysed', 'bridgeTookNone', '0 source files to be analyzed', []],
			'src/e.ts': ['not analysed', 'noFile', 'No file to analyze', []]
		});
		expect(
			Object.values(results).map((r) => r.judged),
			'every file judged, as the runner marks a judged result'
		).toEqual([true, true, true, true, true]);
		const run = runFile<{ files: { notAnalysed: unknown[] } }>(dir, 'run.json');
		expect(run.files.notAnalysed, "run.json's files not analysed, the runner's own Run.write").toEqual([
			{ file: 'src/c.d.ts', status: 'not analysed', kind: 'notIndexed', said: '0 files indexed' },
			{ file: 'src/d.ts', status: 'not analysed', kind: 'bridgeTookNone', said: '0 source files to be analyzed' },
			{ file: 'src/e.ts', status: 'not analysed', kind: 'noFile', said: 'No file to analyze' }
		]);
	});
});

// ── The sweep's own record, checked before it writes (Design F §3 PROPER and WHOLE, §5.2 KEPT) ─────────────────────

/** The model's KEPTLANG and KEPTDUP line (f8scen.py): `const v = String(o);`, with a finding of typescript:S6551. */
const LINE_V = 'const v = String(o); // @S6551\n';
/** What a --write keeps of it once its file grows past SonarJS's limit: the previous record's one finding, on one line (§5.2 KEPT). */
const KEPT_V = { path: 'src/f.ts', key: 'typescript:S6551', code: 'constv=String(o);//@S6551', count: 1, perLine: 1 };
/** The sweep's refusal of its own record when it keeps `v` in f.ts twice: a defect of the sweep (§5.2). */
const KEPT_TWICE = "after its scan, its own record is not proper or not whole (kept: src/f.ts holds S6551 `constv=String(o);//@S6551` twice): a defect of the sweep";

/** Kept entries in the record's order, (path, key, code) by code point (§3). */
function byKept(a: SweepRecord['kept'][number], b: SweepRecord['kept'][number]): number {
	return byCodePoint(a.path, b.path) || byCodePoint(a.key, b.key) || byCodePoint(a.code, b.code);
}

/** The model's KEPTLANG and KEPTDUP fixture: `v` held once in f.ts, then f.ts grown past SonarJS's limit (the model's `@BIG`) and committed; one base, a copy for each test. */
function keptGrown(name: string): JpwbRepo {
	const made = baseOf('kept grown', () => {
		const { R } = started('base', { 'src/f.ts': LINE_V });
		R.write('src/f.ts', `${PAST_SONARJS}${LINE_V}`);
		R.commit('f grows past the analyzer', ['src/f.ts']);
		return { R };
	});
	return made.R.copy(name);
}

/** A test's defective sweep (the `ownRecord` seam): its own record changed by `defect`, after `seen` takes the kept list the sweep made. */
function ownRecordWith(seen: { kept?: SweepRecord['kept'] }, defect: (rec: SweepRecord) => SweepRecord): SweepSeams {
	return {
		ownRecord: (rec) => {
			seen.kept = rec.kept;
			return defect(rec);
		}
	};
}

describe("--write's own record, checked PROPER and WHOLE with the reader's own functions before anything is written: KEPT by (path, identity), its least per line, and no entry of 0 (S4; Design F §3, §5.2)", () => {
	it("E5-7 KEPTLANG — a sweep whose own record keeps one identity in one file under two language keys is refused after its scan, before it writes: kept is unique by (path, identity), the identity's rule the RSPEC id, so typescript:S6551 and javascript:S6551 are one (Design F §3); a defect of the sweep, and nothing is written", () => {
		const R = keptGrown('keptlang');
		const seen: { kept?: SweepRecord['kept'] } = {};
		const twin = (rec: SweepRecord): SweepRecord => ({ ...rec, kept: [...rec.kept, ...rec.kept.map((k) => ({ ...k, key: k.key.replace(/^typescript:/, 'javascript:') }))].sort(byKept) });
		const o = writeRefused(R, WRITE_AT, {}, ownRecordWith(seen, twin));
		expect(seen.kept, "the sweep's own kept, before the defect: v, once").toEqual([KEPT_V]);
		expect(o.report, 'refused after its scan, a defect of the sweep').toEqual({ outcome: 'refused', mode: 'write', reasons: [KEPT_TWICE], afterScan: true, defect: true });
	});

	it('BLD-13 KEPTDUP — a sweep whose own record keeps one identity in one file twice, under one key, is refused after its scan, before it writes: kept is unique by (path, identity) (Design F §3); a defect of the sweep, and nothing is written', () => {
		const R = keptGrown('keptdup');
		const seen: { kept?: SweepRecord['kept'] } = {};
		const o = writeRefused(R, WRITE_AT, {}, ownRecordWith(seen, (rec) => ({ ...rec, kept: [...rec.kept, ...rec.kept].sort(byKept) })));
		expect(seen.kept, "the sweep's own kept, before the defect: v, once").toEqual([KEPT_V]);
		expect(o.report, 'refused after its scan, a defect of the sweep').toEqual({ outcome: 'refused', mode: 'write', reasons: [KEPT_TWICE], afterScan: true, defect: true });
	});

	it("PERLINE — KEPT's q is the least number of findings of an identity on one line of the file: a line that held two of w and one that held one, the two-finding line deleted while the file is not analysed, keeps one, not two; so the copy another file holds at the next sweep is new (Design F §5.2)", () => {
		const lineW = 'const w = String(a); // @S6551\n';
		const held = 'S6551 constw=String(a);//@S6551';
		const { R } = started('perline', { 'src/f.ts': `// @TWICE 2\n${lineW}${lineW}` });
		expect(heldNow(R), 'held 3: two on line 2, one on line 3').toEqual({ [held]: 3 });
		R.write('src/f.ts', `${PAST_SONARJS}// @TWICE 9\n${lineW}`);
		R.commit('the two-finding line deleted while f is not analysed', ['src/f.ts']);
		const one = writeCommitted(R, WRITE_AT);
		expect(recordFile<SweepRecord>(R, one.folder, 'sweep.json').kept, 'kept: the least per line, on its one line').toEqual([
			{ path: 'src/f.ts', key: 'typescript:S6551', code: 'constw=String(a);//@S6551', count: 1, perLine: 1 }
		]);
		expect(heldNow(R), 'held 1').toEqual({ [held]: 1 });
		R.write('src/f.ts', lineW);
		R.write('src/g.ts', lineW);
		R.commit('f analysed again; a new copy in g', ['src/f.ts', 'src/g.ts']);
		const two = writeCommitted(R, WRITE_AFTER);
		expect([two.o.code, two.o.report?.newFindings], 'one new').toEqual([EXIT.NEW_FINDINGS, 1]);
		expect(newLines(two.o.said), 'the copy in g is new, with every place of its identity').toEqual(['new: S6551 `constw=String(a);//@S6551`: 1, at src/f.ts:1, src/g.ts:1']);
		expect(heldNow(R), 'held 1, still').toEqual({ [held]: 1 });
	});

	it("ZEROKEPT — a sweep whose own record keeps an entry of count 0 is refused after its scan, before it writes: it checks its own record PROPER and WHOLE with the reader's own functions (Design F §3, §5.2); a defect of the sweep, and nothing is written", () => {
		const { R } = started('zerokept', { 'src/a.ts': LINE_X + LINE_Y });
		R.write('src/a.ts', `${PAST_SERVER}${LINE_Y}`);
		R.commit("x's line deleted while a.ts is read by no sensor", ['src/a.ts']);
		const zero = { path: 'src/a.ts', key: 'typescript:S1', code: 'constx=1;//@S1', count: 0, perLine: 1 };
		const seen: { kept?: SweepRecord['kept'] } = {};
		const o = writeRefused(R, WRITE_AT, {}, ownRecordWith(seen, (rec) => ({ ...rec, kept: [zero, ...rec.kept] })));
		expect(seen.kept, "the sweep's own kept, before the defect: y alone, x's line gone").toEqual([{ path: 'src/a.ts', key: 'typescript:S2', code: 'consty=2;//@S2', count: 1, perLine: 1 }]);
		expect(o.report, 'refused after its scan, a defect of the sweep').toEqual({
			outcome: 'refused',
			mode: 'write',
			reasons: ["after its scan, its own record is not proper or not whole (kept: src/a.ts's typescript:S1 `constx=1;//@S1`: its count and perLine must be whole numbers of at least 1): a defect of the sweep"],
			afterScan: true,
			defect: true
		});
	});
});

// ── What a run is taken under, and the account's names (Design F §3, §5.5, §9) ───────────────────────────────────

describe("what --write's record says of its run: the runner's kind and the server's words for a file not analysed, whatever the account is named, and the scope settings' one hash (S4; Design F §3, §5.5, §9)", () => {
	it("R6-3 ACCOUNTSERVER — on an account named server, a file the server did not index is recorded by the runner's kind and the server's own words, which no redaction cuts: the runner writes its own words, which name the server, into no text; the README renders them from the kind; the sweep records, and x's fix falls (Design F §5.5)", () => {
		const { R } = started('accountserver', { 'src/a.ts': LINE_X, 'src/big.d.ts': 'const b = 1;\n' });
		R.write('src/a.ts', 'const x = 1;\n');
		R.commit('fix x', ['src/a.ts']);
		const server: SweepSeams = { names: () => ['server'], home: () => join(layoutScratch, 'home', 'server') };
		const { folder } = writeCommitted(R, WRITE_AT, {}, server);
		const want = { status: 'not analysed', kind: 'notIndexed', said: SERVER_SAID.notIndexed };
		const big = recordFile<RunResults>(R, folder, 'results.json')['src/big.d.ts'];
		expect({ status: big?.status, kind: big?.kind, said: big?.said }, "results.json: the runner's kind and the server's words").toEqual(want);
		expect(recordFile<RunFile>(R, folder, 'run.json').files?.notAnalysed, "run.json's files not analysed").toEqual([{ file: 'src/big.d.ts', ...want }]);
		expect((R.read(`${RECORDS_DIR}/${folder}/README.md`) ?? '').split('\n'), "the README: the runner's words from the kind, beside the server's").toContain(
			'| `src/big.d.ts` | a declaration file, which SonarJS leaves out by default (**/*.d.ts) | the server indexed no file ("0 files indexed") |'
		);
		expect(heldNow(R), 'x fell').toEqual({});
	});

	it("F-R1-2 SAID REDACTED — the server texts the runner writes beside a finding's message, a not-analysed file's said in run.json and in results.json and the rule-set echo's ruleParameters, each holding the sweeping account's home folder, are redacted by the sweep before its guard: --write records, each with <home> in the home folder's place (Design F §5.5, F:L488-490)", () => {
		const { R } = started('saidredacted', { 'src/a.ts': LINE_X, 'src/big.d.ts': 'const b = 1;\n' });
		R.write('src/a.ts', 'const x = 1;\n');
		R.commit('fix x', ['src/a.ts']);
		const home = join(layoutScratch, 'home', 'someone');
		const o = commandOn(
			R,
			['--write'],
			seamsAt(R, WRITE_AT, {
				runFiles: ({ run, results }) => {
					for (const x of (run.files as { notAnalysed: { said?: string }[] }).notAnalysed) x.said = `${SERVER_SAID.notIndexed} under ${home}`;
					(run.ruleSet as { echo: { ruleParameters: string } }).echo.ruleParameters = `x=${home}`;
					(results['src/big.d.ts'] as { said?: string }).said = `${SERVER_SAID.notIndexed} under ${home}`;
				}
			})
		);
		expect(o.report?.outcome, `--write records: ${o.refused}`).toBe('written');
		const folder = (o.report?.record ?? '').slice(RECORDS_DIR.length + 1);
		const run = recordFile<RunFile>(R, folder, 'run.json');
		expect(
			[run.files?.notAnalysed?.map((x) => x.said), (run.ruleSet as { readonly echo?: { readonly ruleParameters?: string } } | undefined)?.echo?.ruleParameters, recordFile<RunResults>(R, folder, 'results.json')['src/big.d.ts']?.said],
			"each server text, <home> in the home folder's place"
		).toEqual([[`${SERVER_SAID.notIndexed} under <home>`], 'x=<home>', `${SERVER_SAID.notIndexed} under <home>`]);
	});

	it("CENSUS HASH sweep — one census, one scope-settings hash: run.json's census.scopeSettingsHash, which the runner writes, is the sweep's provenance hash in its record and in the baseline, at --first and at --write, and the one function's over the committed census; so --write's own half, its hash of that census before its scan, is the approved record's, and it writes (Design F §9, F:L912-915)", () => {
		const { R, folder: first } = started('censushash', { 'src/a.ts': LINE_X });
		const census = JSON.parse(R.read(CENSUS_FILE) ?? '{}') as Census;
		const hash = core.scopeSettingsHash(census);
		expect(scopeSettingsHash(census), "baseline.ts's is runner-core's").toBe(hash);
		const hashes = (folder: string): unknown[] => [recordFile<RunFile>(R, folder, 'run.json').census?.scopeSettingsHash, recordFile<SweepRecord>(R, folder, 'sweep.json').provenance.scopeSettings];
		expect(hashes(first), "--first: run.json's, and its record's provenance").toEqual([hash, hash]);
		const { folder } = writeCommitted(R, WRITE_AT);
		expect(hashes(folder), "--write: run.json's, and its record's provenance").toEqual([hash, hash]);
		const b = JSON.parse(R.read(BASELINE_FILE) ?? '{}') as BaselineFile;
		expect([b.approved?.provenance.scopeSettings, b.lastSweep?.provenance.scopeSettings], "the baseline's approved and lastSweep blocks").toEqual([hash, hash]);
	});
});

// ── The approved record and the history it is read from (Design F §3, §4, §5.1, §6) ────────────────────────────────

/** A record file as the sweep wrote it, its JSON changed by `edit`, written back as the sweep writes it. */
function editRecordFile<T>(R: JpwbRepo, folder: string, name: string, edit: (v: T) => T): void {
	R.write(`${RECORDS_DIR}/${folder}/${name}`, recordJson(edit(recordFile<T>(R, folder, name))));
}

/** run.json's engine, as the runner records it. */
type RunEngine = { readonly engine: Readonly<Record<string, string>> };

describe("the approved record, and the history it is read from: an engine not the approved record's, a record edited in place or forged again under its name, and a root commit that holds every record (S4; Design F §3, §4, §5.1, §6)", () => {
	/** Another SonarJS than the fixtures' engine, as a forger would claim it. */
	const forged = { ...ENGINE, sonarjs: '15.0.0.1' };
	const underForged: SweepSeams = { engine: () => ({ ...forged }) };

	it("BD-7 — --write under another SonarJS than the approved record's is refused before its scan; the tree's record then edited in place to claim that engine, its run.json beside it, is red, not as any commit added it at its path (§6.2b); and --write under that engine stays refused, the check red (Design F §5.1, §6)", () => {
		const { R, folder } = started('bd7', { 'src/a.ts': LINE_X });
		const engine = writeRefused(R, WRITE_AT, {}, underForged);
		expect([engine.report?.reasons, engine.spawned], "refused before its scan, which never started: not the approved record's engine").toEqual([
			[`the approved record was taken under sonarjs ${ENGINE.sonarjs}, and this sweep runs ${forged.sonarjs}: ${REBASELINE}`],
			0
		]);
		editRecordFile<SweepRecord>(R, folder, 'sweep.json', (rec) => ({ ...rec, provenance: { ...rec.provenance, engine: { ...rec.provenance.engine, sonarjs: forged.sonarjs } } }));
		editRecordFile<RunEngine>(R, folder, 'run.json', (run) => ({ ...run, engine: { ...run.engine, sonarjs: forged.sonarjs, sonarjsLogged: forged.sonarjs } }));
		R.commit('provenance edited in the tree record and its run.json', [`${RECORDS_DIR}/${folder}`]);
		const red = control(R);
		expect(red, 'red: the tree record is not as a commit added it').toContain(notListed(folder));
		const stands = writeRefused(R, WRITE_AFTER, {}, underForged);
		expect(
			[stands.report?.reasons.length, stands.report?.reasons[0]?.startsWith(CHECK_RED), stands.report?.reasons[0]?.includes(notListed(folder)), stands.spawned],
			'the refusal stands, before its scan: the check red, naming the edit'
		).toEqual([1, true, true, 0]);
	});

	it("FORGESAME — the first record deleted, then added again under its name with its engine and its start edited consistently, is a second proper, whole first record: APPROVED is red, naming both by blob, since the genuine one stays in history (§6.3); --fit, which has nothing to put back, writes the baseline and the page as the records give them, and APPROVED stays red; and --write under the forged engine is refused before its scan, the check red (Design F §4, §5.1, §5.2)", () => {
		const { R, folder, data } = started('forgesame', { 'src/a.ts': LINE_X });
		const dir = `${RECORDS_DIR}/${folder}`;
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		R.git('rm', '-r', '-q', '--', dir);
		R.commitIndex('the first record deleted');
		R.git('checkout', 'HEAD~1', '--', dir);
		editRecordFile<SweepRecord>(R, folder, 'sweep.json', (r) => ({ ...r, startedAt: `${rec.date}T00:00:00.000Z`, provenance: { ...r.provenance, engine: { ...r.provenance.engine, sonarjs: forged.sonarjs } } }));
		editRecordFile<RunEngine & { readonly startedAt: string }>(R, folder, 'run.json', (run) => ({ ...run, startedAt: `${rec.date}T00:00:01.000Z`, engine: { ...run.engine, sonarjs: forged.sonarjs, sonarjsLogged: forged.sonarjs } }));
		const forgery = R.commit('re-added, its provenance edited and its start earlier, consistently', [dir]);
		const blob = (commit: string): string => R.git('rev-parse', `${commit}:./${dir}/sweep.json`).trim();
		const each = [`${folder}:${short(blob(data))}`, `${folder}:${short(blob(forgery))}`].sort(byCodePoint);
		const approved = `APPROVED: 2 first records (${each.join(', ')}): ${TWO_FIRSTS_WAY}`;
		expect(control(R), 'APPROVED red: two first records, the genuine one in history').toContain(approved);
		const fit = fitOn(R);
		expect([fit.code, fit.report?.outcome, fit.said], `--fit writes, with nothing to put back: ${fit.refused}`).toEqual([
			EXIT.WRITTEN,
			'written',
			[FIT_SAYS.staged(BASELINE_FILE), FIT_SAYS.staged(OPERATIONS_PAGE), FIT_SAYS.commit].join('')
		]);
		R.commitIndex("--fit's output");
		expect(control(R), "--fit's output committed: APPROVED stays red, the genuine record in history").toContain(approved);
		const o = writeRefused(R, WRITE_AT, {}, underForged);
		expect(
			[o.report?.reasons.length, o.report?.reasons[0]?.startsWith(CHECK_RED), o.report?.reasons[0]?.includes(approved), o.spawned],
			'--write under the forged engine refused before its scan: the check red, naming the two first records'
		).toEqual([1, true, true, 0]);
	});

	it("GO-5 root — a one-commit snapshot of the tree, its root commit adding every record, read with log.showRoot=false: the root commit's additions are read (--root), so the check is green and x's fix stays fallen (Design F §6)", () => {
		const { R } = started('go5', { 'src/a.ts': LINE_X });
		R.write('src/a.ts', 'const x = 1;\n');
		R.commit('fix', ['src/a.ts']);
		writeCommitted(R, WRITE_AT);
		R.git('checkout', '-q', '--orphan', 'snap');
		R.git('commit', '-q', '-m', 'a one-commit snapshot of the tree');
		R.git('config', 'log.showRoot', 'false');
		const adds = readHistory(gitPort(R.root)).adds;
		expect([R.git('rev-list', '--count', 'HEAD').trim(), adds.length, new Set(adds.map((a) => a.commit)).size], 'one commit, the root, which adds both records').toEqual(['1', 2, 1]);
		expect(control(R), 'green').toEqual([]);
		expect(heldNow(R), "x's fix stays fallen").toEqual({});
	});
});

// ── The one count of uncommitted paths (Design F §5.1, §5.2) ───────────────────────────────────────────────────────

describe('the one count of uncommitted paths, before the scan and in the runner\'s record of its tree: the baseline and the page by their text read as LF in the index and the work tree, each against HEAD (S4; Design F §5.1, §5.2)', () => {
	it("W5-4 CRLFTOUCH — the page rewritten CR LF by a tool, its text unchanged: git lists it, and the one count counts it neither before the scan nor in the runner's record of its tree after it; the check is green, and --write writes (Design F §5.1, §5.2)", () => {
		const { R } = started('crlftouch', { 'src/a.ts': LINE_X + LINE_Y });
		R.write('src/a.ts', `const x = 1;\n${LINE_Y}`);
		R.commit('fix x', ['src/a.ts']);
		R.write(OPERATIONS_PAGE, (R.read(OPERATIONS_PAGE) ?? '').replaceAll('\n', '\r\n'));
		expect(R.git('status', '--porcelain', '--', OPERATIONS_PAGE), 'git lists the page, its line endings alone rewritten').toBe(` M ${core.JPWB_PREFIX}${OPERATIONS_PAGE}\n`);
		expect(control(R), 'green').toEqual([]);
		const { folder } = writeCommitted(R, WRITE_AT);
		expect(recordFile<RunFile>(R, folder, 'run.json').tree?.uncommitted, "the runner's record of its tree").toEqual([]);
		expect(heldNow(R), 'x fell, y held').toEqual({ [HELD_Y]: 1 });
	});

	it('W6-2 STAGEDPAGE — a prose edit of the page, staged, is counted before the scan as the runner would count it after: --write is refused at once, naming the page with its way out, and never starts its scan (Design F §5.1; W6-2\'s shape (c))', () => {
		const { R } = started('stagedpage', { 'src/a.ts': LINE_X + LINE_Y });
		R.write('src/a.ts', `const x = 1;\n${LINE_Y}`);
		R.commit('fix x', ['src/a.ts']);
		R.write(OPERATIONS_PAGE, (R.read(OPERATIONS_PAGE) ?? '').replace('Prose the page keeps.', 'Prose the page keeps, staged.'));
		R.git('add', '--', OPERATIONS_PAGE);
		const o = writeRefused(R, WRITE_AT);
		expect([o.report?.reasons, o.spawned], 'refused before its scan, which never started').toEqual([
			[`a record names a commit, and the tree holds uncommitted paths: ${OPERATIONS_PAGE}: commit it, or git checkout HEAD -- ${OPERATIONS_PAGE}`],
			0
		]);
	});
});

// ── The held count: the least found and kept over every proper version, minus N* (Design F §3, §5.2) ──────────────

describe('the held count over every proper version: the least found and kept, less N*, each expired item at its largest named; NEW and FALLEN against it, and the unchanged-bytes report (S4; Design F §3, §5.2)', () => {
	it("BLD-1 FIXBEFORECOPY — a twin fixed before a copy appears: the held count takes the least over every proper version (the 11-25 sweep's, after the fix), less the expiry, so once EXC-001's term ends w is held 0 and both its findings are new (Design F §3)", () => {
		const { R } = twoPins('fixbeforecopy', { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W }, [P1]);
		R.write('src/q.ts', LINE_W_FIXED);
		R.commit("q.ts's twin fixed", ['src/q.ts']);
		writeCommitted(R, sweptAt('2026-11-25'));
		expect(heldNow(R), "held 1: the 11-25 sweep's").toEqual({ [HELD_W]: 1 });
		R.write('src/r.ts', LINE_W);
		R.commit('a new copy in r.ts', ['src/r.ts']);
		writeCommitted(R, sweptAt('2026-11-30'));
		const { o } = writeCommitted(R, WRITE_AT);
		expect(heldNow(R), 'held 0').toEqual({});
		expect([o.report?.newFindings, newLines(o.said)], 'both new').toEqual([2, ['new: S7 `letw=0;//@S7`: 2, at src/p.ts:1, src/r.ts:1']]);
	});

	/** How each TWOENTRY shape brings the fixed line back. */
	const LINE_BACK = { revert: 'the fix reverted', copy: 'a new copy in q.ts', merge: 'merged from a side line cut before the fix' } as const;

	for (const shape of ['revert', 'copy', 'merge'] as const) {
		it(`EVD-1 TWOENTRY ${shape} — p.ts and s.ts pinned (EXC-001 to 2026-12-01, EXC-002 to 2027-02-01) and r.ts holding their line unpinned: r.ts fixed before EXC-001's term ends, then the line back (${LINE_BACK[shape]}); once both pins expire, w is held 0, the twin a fix a record saw (Design F §3's worked EVD-1)`, () => {
			const { R } = twoPins(`twoentry${shape}`, { 'src/p.ts': LINE_W, 'src/s.ts': LINE_W, 'src/r.ts': LINE_W }, [P1, P2]);
			expect(heldNow(R), 'held 3').toEqual({ [HELD_W]: 3 });
			if (shape === 'merge') R.git('branch', 'side');
			R.write('src/r.ts', LINE_W_FIXED);
			const fix = R.commit("r.ts's twin fixed", ['src/r.ts']);
			writeCommitted(R, WRITE_AT);
			expect(heldNow(R), 'r.ts fixed, EXC-001 expired: held min(3, 2) − 1').toEqual({ [HELD_W]: 1 });
			if (shape === 'revert') R.git('revert', '--no-edit', fix);
			else if (shape === 'copy') {
				R.write('src/q.ts', LINE_W);
				R.commit('a new copy in q.ts', ['src/q.ts']);
			} else {
				R.git('checkout', '-q', 'side');
				R.write('src/t.ts', LINE_W);
				R.commit('side, cut before the fix: a copy in t.ts', ['src/t.ts']);
				R.git('checkout', '-q', 'main');
				R.git('merge', '-q', '--no-edit', 'side');
			}
			writeCommitted(R, WRITE_AFTER);
			writeCommitted(R, sweptAt('2027-02-18'));
			expect(heldNow(R), 'both pins expired, and the twin is a fix a record saw: held 0').toEqual({});
		});
	}

	it("EVD-1 BETWEEN — a fall seen between two expiries is counted with the later one: r.ts's twin fixed after EXC-001's term and reverted after EXC-002's, w is held 0 (Design F §3)", () => {
		const { R } = twoPins('between', { 'src/p.ts': LINE_W, 'src/s.ts': LINE_W, 'src/r.ts': LINE_W }, [P1, P2]);
		writeCommitted(R, WRITE_AT);
		expect(heldNow(R), 'EXC-001 expired: held 3 − 1').toEqual({ [HELD_W]: 2 });
		R.write('src/r.ts', LINE_W_FIXED);
		const fix = R.commit('the twin fixed between the two expiries', ['src/r.ts']);
		writeCommitted(R, WRITE_AFTER);
		expect(heldNow(R), 'the fix seen: held min(3, 3, 2) − 1').toEqual({ [HELD_W]: 1 });
		R.git('revert', '--no-edit', fix);
		writeCommitted(R, sweptAt('2027-02-18'));
		expect(heldNow(R), 'both pins expired: held min(3, 3, 2, 3) − 2').toEqual({});
	});

	/** The model's `sw1copy` (f8scen.py): p.ts pinned by EXC-001 (and q.ts holding the line, never pinned, in A4), then a copy appended to `copy` after BASE-001, and three sweeps: 11-25, 12-18 and 01-18. */
	function sw1Copy(name: string, copy: string, heldTwice = false): { readonly R: JpwbRepo; readonly expired: ReturnType<typeof writeCommitted>; readonly after: ReturnType<typeof writeCommitted> } {
		const { R } = twoPins(name, heldTwice ? { 'src/p.ts': LINE_W, 'src/q.ts': LINE_W } : { 'src/p.ts': LINE_W }, [P1]);
		R.write(copy, `${R.read(copy) ?? ''}${LINE_W}`);
		R.commit('a copy of the line, after BASE-001', [copy]);
		writeCommitted(R, sweptAt('2026-11-25'));
		const expired = writeCommitted(R, WRITE_AT);
		const after = writeCommitted(R, WRITE_AFTER);
		return { R, expired, after };
	}

	it("SW-1 A1 — a copy of the pinned line in another file: past EXC-001's term the least found (BASE-001's 1) less the expiry holds w 0, and both its findings are new at each sweep after (Design F §3's worked SW-1)", () => {
		const { R, expired, after } = sw1Copy('sw1a1', 'src/q.ts');
		expect(heldNow(R), 'held 0').toEqual({});
		expect([expired.o.report?.newFindings, after.o.report?.newFindings], 'NEW 2 at each').toEqual([2, 2]);
		expect([newLines(expired.o.said), newLines(after.o.said)], 'each with every place of w').toEqual([['new: S7 `letw=0;//@S7`: 2, at src/p.ts:1, src/q.ts:1'], ['new: S7 `letw=0;//@S7`: 2, at src/p.ts:1, src/q.ts:1']]);
	});

	it('SW-1 A2 — a copy of the pinned line in the pinned file itself: past its term w is held 0, and both its findings are new (Design F §3)', () => {
		const { R, expired } = sw1Copy('sw1a2', 'src/p.ts');
		expect(heldNow(R), 'held 0').toEqual({});
		expect([expired.o.report?.newFindings, newLines(expired.o.said)], 'NEW 2').toEqual([2, ['new: S7 `letw=0;//@S7`: 2, at src/p.ts:1, src/p.ts:2']]);
	});

	it("SW-1 A4 — w held twice at BASE-001 (p.ts pinned, q.ts never), then a new copy in r.ts: past EXC-001's term w is held 1, q.ts's, and two of its findings are new (Design F §3)", () => {
		const { R, expired } = sw1Copy('sw1a4', 'src/r.ts', true);
		expect(heldNow(R), "held 1: q.ts's, never pinned").toEqual({ [HELD_W]: 1 });
		expect([expired.o.report?.newFindings, newLines(expired.o.said)], 'NEW 2').toEqual([2, ['new: S7 `letw=0;//@S7`: 2, at src/p.ts:1, src/q.ts:1, src/r.ts:1']]);
	});

	/** EXC-001 pinning p.ts's two findings of w, and the same entry's count lowered to 1 after its term (the model's LOWERUNSAFE). */
	const PIN_TWO = pinEntry('EXC-001', 'src/p.ts', LINE_W, 2, '2026-12-01');
	const PIN_LOWERED = pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2026-12-01');

	it("BLD-4 LOWERUNSAFE lower — an expired entry's count lowered after its term, in the commit that fixes q.ts's never-pinned twin: N* takes each item at its LARGEST named, so only p.ts's two expired findings are present, and none is held (Design F §3)", () => {
		const { R } = twoPins('lower', { 'src/p.ts': LINE_W + LINE_W, 'src/q.ts': LINE_W }, [PIN_TWO]);
		writeCommitted(R, WRITE_AT);
		expect(heldNow(R), 'EXC-001 expired at 2: held 3 − 2').toEqual({ [HELD_W]: 1 });
		R.write('src/q.ts', LINE_W_FIXED);
		setExceptions(R, [PIN_LOWERED]);
		R.commit("q.ts fixed; the expired EXC-001's count lowered to 1", ['src/q.ts', REGISTER_FILE]);
		writeCommitted(R, WRITE_AFTER);
		expect(heldNow(R), 'named is the largest: held min(3, 3, 2) − 2').toEqual({});
	});

	it("BLD-4 LOWERUNSAFE lowerremove — an expired entry's count lowered, swept, then the entry removed and q.ts's twin fixed: N* keeps the item at its largest named, from the history, so none is held (Design F §3)", () => {
		const { R } = twoPins('lowerremove', { 'src/p.ts': LINE_W + LINE_W, 'src/q.ts': LINE_W }, [PIN_TWO]);
		writeCommitted(R, WRITE_AT);
		setExceptions(R, [PIN_LOWERED]);
		R.commit("the expired EXC-001's count lowered to 1", [REGISTER_FILE]);
		writeCommitted(R, WRITE_AFTER);
		expect(heldNow(R), 'named is the largest, 2: held 3 − 2').toEqual({ [HELD_W]: 1 });
		setExceptions(R, []);
		R.commit('EXC-001 removed', [REGISTER_FILE]);
		R.write('src/q.ts', LINE_W_FIXED);
		R.commit('q.ts fixed', ['src/q.ts']);
		writeCommitted(R, sweptAt('2027-02-18'));
		expect(heldNow(R), 'the item at its largest named, 2, from the history: held min(3, 3, 3, 2) − 2').toEqual({});
	});

	it("SAMEBYTES2 — an expiry's fall in a file whose bytes did not change is counted under expired, never reported apart: this sweep newly expires the identity (Design F §5.2)", () => {
		const { R } = twoPins('samebytes2', { 'src/p.ts': LINE_W }, [P1]);
		const { folder, o } = writeCommitted(R, WRITE_AT);
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		expect([rec.outcome.fallen, rec.outcome.expired, rec.outcome.new], 'w falls, its pin expired, and its finding is new').toEqual([1, 1, 1]);
		expect(o.said, 'the report: no fall apart').not.toContain('fallen apart');
		const readme = (R.read(`${RECORDS_DIR}/${folder}/README.md`) ?? '').split('\n');
		expect(readme, "the README's fall, not reported apart").toContain('- S7: 1, where the last sweep found or kept it: `src/p.ts` line 1');
		expect(heldNow(R), 'held 0').toEqual({});
	});
});
