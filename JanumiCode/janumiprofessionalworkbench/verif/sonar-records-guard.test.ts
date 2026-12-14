/**
 * Clause 7's machine-path guard, end to end (JAN-SONARCM S4; Design F §5.5, §6.7; the build plan's Step 12, its part
 * a): §5.5's one guard in the CONTROL, over every regular file, at any depth, of each record folder and each `sweep-*`
 * folder of HEAD's tree, without the account's names, a file that is not UTF-8 decoded lossily and still guarded (the
 * build plan's R8), before any proper version as well as after, each red with its way out (F:L753-755): the build's own
 * reds, each seen red first under a stub that gave the wrong answer (no guard at all, or, for the three that assert an
 * absence, a guard over every folder and entry with this machine's names), and each limb under a mutant of its own;
 * and the model's scenarios of an engine path in a finding's message (`f8scen.py`'s GUARD, SW4, ENGPATHC and
 * EXTRAFILE), each through the fake runner and real git in the real layout, each seen red under its control first (the
 * build plan's §3, "Seen red first"; `controls-map.tsv`'s refuseguard, oldpatterns and anyfiles).
 *
 * The record fields' table, end to end (Step 12's part b; Design F §5.2, §5.5, F:L280-283, L488-515): the sweep's own
 * guard over the four files it would write, a path field that fails the PATH test a defect of the sweep with nothing
 * written (T:1925 restated; the machine path put there by the fake runner's `runFiles` seam, since the real runner
 * writes relative paths); clause 7's side of the table, a field it does not name taken to the text test, without the
 * names; and the model's scenarios of the table (`f8scen.py`'s ROUTES, GLOBSCOPE, UNTYPEDFIELD and ACCOUNTPATH), each
 * seen red under its control first (`controls-map.tsv`'s v7table, untyped, opentable and accountall) and under a mutant
 * of each place it holds. One of the records tests' area files (the build plan's Q2, as part 7c measured it: from Step 8
 * each step's scenarios go into a file of their own), which Step 12's part c (--redact) may use too. The fixtures are
 * `verif/sonar-records-fixture.ts`'s, shared, and the guard's words are its GUARD_SAYS, spelled out there.
 *
 * --redact, end to end (Step 12's part c; Design F §5.5, §6.2a, F:L517-535, L676-677): the command, with no scan,
 * refused as --fit is (its environment, an operation in progress, a sparse records folder, and any change in the record
 * globs but its own output; and HEAD's records git cannot give, in READ: words), each refusal with its way out and
 * nothing rewritten, written or staged, each seen red first under the command's own refusal of a mode not built; the
 * change refusal held on both sides of the line F draws at "but its own output": its own output passes, and each other
 * way out 6.2a gives a change in the record globs refuses it (REDACT CHANGES: an untracked file that is not a record's,
 * an ignored file and an edit; REDACT OTHER OUTPUT: each other output it tells to commit; REDACT STRAYS: each stray and
 * each found file it tells to delete, and 6.2b's removal), each case of the last two seen red under a mutant that
 * passes its words alone (the part's verifier's V12C-1); then
 * each file clause 7's guard names with --redact's way out, and no other, rewritten by the one redaction, written beside
 * its place and renamed into it, staged and printed, which 6.2a names "commit it (--redact's output: clause 7's way
 * out)" and which, committed, leaves the check green and the record proper and whole; and the model's scenario
 * REDACTCMD, seen red under its control first (`controls-map.tsv`'s redactv7). Its words are the fixture's REDACT_SAYS.
 *
 * Every sweep passes its clock, the engine, the account's names and the home folder (B7), and every sweep whose output
 * is committed asserts the check green after it (B13). Each list the check gives is asserted whole, each red with its
 * own way out, never a part of it. Each sample machine path is built from its parts, so that none is written here, and
 * so is each repository path or pattern in which the text test reads a start (a route folder, a scope pattern).
 */

import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { accountNames } from '../scripts/phase7/archive-scan.js';
import { BASELINE_FILE, byCodePoint, OPERATIONS_PAGE, RECORD_NAMES, recordFolderName, recordJson, RECORDS_DIR, type RunResults, type SweepRecord } from '../scripts/sonar/baseline.js';
import { committedProblems, JPWB_PREFIX, readHistory, redactedChange, SHALLOW_CLONE } from '../scripts/sonar/baseline-history.js';
import { gitPort } from '../scripts/sonar/census.js';
import { REGISTER_FILE } from '../scripts/sonar/exceptions.js';
import { CENSUS_FILE, PROPERTIES_FILE } from '../scripts/sonar/scope.js';
import { EXIT } from '../scripts/sonar/sweep.js';
import {
	base001,
	commandOn,
	control,
	dataCommitted,
	dataPaths,
	fakeMessage,
	firstOn,
	fitOn,
	FIXTURE_PROPERTIES,
	GUARD_SAYS,
	HELD_Y,
	heldNow,
	jpwbRepo,
	LINE_X,
	LINE_Y,
	NAMED_BY_NONE,
	notProperOrWhole,
	pinOfW,
	recordFile,
	recording,
	recordOf,
	REDACT_SAYS,
	redactOn,
	redactRefused,
	reportedFolder,
	seamsAt,
	setBaselines,
	short,
	started,
	STRAY_SAYS,
	SWEEP_NAMES,
	SWEPT_AT,
	sweepRecord,
	WHOLE_NOWHERE,
	WHOLE_SOMEWHERE,
	wholeRecord,
	WRITE_AT,
	writeCommitted,
	writeDerived,
	writeRecord,
	XY_HELD,
	XY_RESULTS,
	XY_SOURCE,
	type FixtureRecord,
	type JpwbRepo
} from './sonar-records-fixture.js';

const load = createRequire(import.meta.url);
/** runner-core.cjs, as the tests load it: the runner's own definitions (the PATH test, the forms, the name test, the census and the scope settings), never re-typed. */
const core = load('../scripts/sonar/runner-core.cjs') as typeof import('../scripts/sonar/runner-core.cjs');

/** A backslash, built, so that no sample path here is written as a machine path. */
const B = String.fromCodePoint(92);
/** A sample machine path from its parts: a drive, then each part, joined by `/`. */
const fwd = (drive: string, ...parts: string[]): string => [`${drive}:`, ...parts].join('/');
/** The same, joined by backslashes. */
const bwd = (drive: string, ...parts: string[]): string => [`${drive}:`, ...parts].join(B);
/** A POSIX path from its parts, each after a `/`. */
const posix = (...parts: string[]): string => ['', ...parts].join('/');

/** 6.2b's words for a folder of HEAD's tree (Design F §6.2b), spelled out here, never imported: a file that is not a record's, an entry that is not a regular file, and a `sweep-*` folder with no sweep.json (version 8.3's words, Appendix K's 7). */
const notRecordFile = (folder: string, names: string): string =>
	`RECORDS: ${folder} holds ${names}, not a record's file (a record folder holds exactly run.json, results.json, sweep.json and README.md): git rm it`;
const notRegular = (folder: string, names: string): string => `RECORDS: ${folder} holds ${names}, not a regular file (a symlink or a gitlink): git rm it`;
const noSweepJson = (folder: string): string =>
	`RECORDS: ${folder} holds files and no sweep.json: if a rule ignores it, git check-ignore -v -- ${RECORDS_DIR}/${folder}/sweep.json, then git add -f; if the work tree holds it untracked and not ignored, 6.2a's way out for it, which 6.2a names; otherwise git rm -r the folder`;

/** A path under the records folder: a folder, or a file of it. */
const recordPath = (folder: string, name?: string): string => `${RECORDS_DIR}/${folder}${name === undefined ? '' : `/${name}`}`;

/** Every file of a record folder as HEAD holds it, its four names each '' where HEAD holds none, joined (f8scen.py's record_text). */
function recordText(R: JpwbRepo, folder: string): string {
	return RECORD_NAMES.map((name) => {
		const shown = R.tryGit('show', `HEAD:./${recordPath(folder, name)}`);
		return shown.status === 0 ? shown.out : '';
	}).join('\n');
}

/** The needles the committed record still holds: each as it is, with each `/` written `\/`, and with each backslash doubled (f8scen.py's leaks). */
function leaks(R: JpwbRepo, folder: string, needles: readonly string[]): string[] {
	const text = recordText(R, folder);
	return needles.filter((n) => text.includes(n) || text.includes(n.replaceAll('/', `${B}/`)) || text.includes(n.replaceAll(B, B + B)));
}

// ── The fake engine's markers (the model's, f8mock.py) ───────────────────────────────────────────────────────────────

describe("The fake engine's markers this part's scenarios use (f8mock.py:106-108, :143-144, :616-628, :683-685)", () => {
	it("FAKE ENGINE MARKERS — each marker's message is the model's: the line quoted, then the engine's words naming a machine path the line does not hold (@ENGINEPATH on drive D:, @ENGINEPATHC on drive C:, which holds @ENGINEPATH's name and is read first, a path in a home folder after a quote, one in a Users folder after a space, a drive path holding a space, a UNC share, a path under mnt's drive letter); @PARENQUOTE the line's first quoted text in parentheses; a line with no marker quoted alone", () => {
		const line = (marker: string): string => `const g = 1; // @S3 ${marker}`;
		const said = (marker: string): string => `S3 on '${line(marker)}'`;
		const markers = ['@ENGINEPATH', '@ENGINEPATHC', '@ENGINEHOME', '@ENGINEUSERS', '@ENGINEPROGFILES', '@ENGINEUNC', '@ENGINEMNT'];
		expect(
			markers.map((m) => fakeMessage('S3', `${line(m)}\n`)),
			"each engine marker's message"
		).toEqual([
			`${said('@ENGINEPATH')} (see ${fwd('D', 'someone', 'engine', 'rules.json')})`,
			`${said('@ENGINEPATHC')}; declared in ${fwd('C', 'Users', 'someone', 'FixtureCache', 'Local', 'x', 'lib.d.ts')}`,
			`${said('@ENGINEHOME')}; File '${posix('home', 'someone', 'proj', 'a.ts')}' is not in the program`,
			`${said('@ENGINEUSERS')}; declared in ${posix('Users', 'someone', 'x.js')}`,
			`${said('@ENGINEPROGFILES')}; declared in ${fwd('C', 'Program Files', 'SonarLint', 'x.d.ts')}`,
			`${said('@ENGINEUNC')}; see ${['', '', 'server', 'share', 'Users', 'someone', 'x.d.ts'].join(B)}`,
			`${said('@ENGINEMNT')}; see ${posix('mnt', 'c', 'Users', 'someone', 'x.d.ts')}`
		]);
		expect(
			[fakeMessage('S6', `resolve('${fwd('C', 'jpwb-probe-a')}', folder); // @S6 @PARENQUOTE\n`), fakeMessage('S6', 'resolve(folder); // @S6 @PARENQUOTE\n'), fakeMessage('S3', `${line('')}\n`)],
			'@PARENQUOTE, with a quoted text and with none; and no marker'
		).toEqual([`S6: prefer (${fwd('C', 'jpwb-probe-a')}) here`, 'S6: prefer () here', `S3 on '${line('').trim()}'`]);
	});
});

// ── Clause 7's machine-path guard in the CONTROL (Design F §5.5, §6.7; the build plan's R8) ────────────────────────

describe("Clause 7's machine-path guard in the CONTROL: every regular file, at any depth, of each record folder and each sweep-* folder of HEAD's tree, without the names (Design F §5.5, §6.7; R8)", () => {
	it("§6.7 GUARD FILES — a proper record, whole as the data commit added it, whose run.json, results.json and README.md each hold a machine path, committed: 6.2b names its folder first, not whole as HEAD's tree holds it, since its run's list of uncommitted paths now has a member (Design F 8.2 §3), with --fit's way out, since the data commit holds its version whole; then the check names each file, its field or line, with --redact's way out, in the guard's order (Design F §5.5, F:L753-754)", () => {
		const { R, w } = dataCommitted('guardfiles');
		const run = JSON.parse(w.files['run.json'] ?? '{}') as { tree: { uncommitted: string[] } };
		run.tree.uncommitted = [fwd('C', 'x', 'src', 'a.ts')];
		const results = JSON.parse(w.files['results.json'] ?? '{}') as RunResults;
		const finding = results['src/a.ts']?.findings[0];
		const messaged = { ...results, 'src/a.ts': { ...results['src/a.ts'], findings: [{ ...finding, message: `S1 at 1; declared in ${fwd('C', 'x', 'lib.d.ts')}` }, ...(results['src/a.ts']?.findings.slice(1) ?? [])] } };
		R.write(recordPath(w.folder, 'run.json'), recordJson(run));
		R.write(recordPath(w.folder, 'results.json'), recordJson(messaged));
		R.write(recordPath(w.folder, 'README.md'), `${w.files['README.md'] ?? ''}- a note: ${fwd('C', 'x', 'y')}\n`);
		R.commit('three record files given a machine path', [recordPath(w.folder)]);
		expect(control(R), "6.2b's red, then each file the guard names, by its field or line, with its way out").toEqual([
			notProperOrWhole(w.folder, "its run's tree had 1 uncommitted path(s) at its end", WHOLE_SOMEWHERE),
			GUARD_SAYS.red(w.folder, 'README.md:2: a machine path', GUARD_SAYS.redact),
			GUARD_SAYS.red(w.folder, 'results.json: ["src/a.ts"].findings[0].message: a machine path', GUARD_SAYS.redact),
			GUARD_SAYS.red(w.folder, 'run.json: tree.uncommitted[0]: not a repository path', GUARD_SAYS.redact)
		]);
	});

	it("§6.7 GUARD DEEPER — a file that is not a record's, one deep or deeper, in a record folder: 6.2b names both, and the guard reads each, every file at any depth, with its way out, git rm it, since --redact never rewrites such a file (Design F §6.2b, F:L520-521, L697; the build plan's §6, item 9)", () => {
		const { R, w } = dataCommitted('guarddeeper');
		R.write(recordPath(w.folder, 'notes.txt'), `written on ${bwd('X', 'work', 'jpwb')}\n`);
		R.write(recordPath(w.folder, 'sub/README.md'), `# A note\n\nsee \`src/a.ts\` at ${posix('home', 'someone', 'x')}\n`);
		R.commit('a fifth file, and a deeper one, each holding a machine path', [recordPath(w.folder)]);
		expect(control(R), 'both files, each named by 6.2b and by the guard').toEqual([
			notRecordFile(w.folder, 'notes.txt, sub/README.md'),
			GUARD_SAYS.red(w.folder, 'notes.txt:1: a machine path', GUARD_SAYS.remove),
			GUARD_SAYS.red(w.folder, 'sub/README.md:3: a machine path', GUARD_SAYS.remove)
		]);
	});

	it("§6.7 GUARD FOLDERS — a sweep-* folder that holds no sweep.json, and a record folder whose name is not of the sweep-* form: the guard reads each, folder by folder, beside 6.2b's red for each (Design F §6.2b, §6.7, F:L513-514, L688, L698-699)", () => {
		const { R, w } = dataCommitted('guardfolders');
		const legacy = 'sweep-2026-12-18';
		R.write(recordPath(legacy, 'run.json'), `{"where": "${fwd('C', 'Users', 'someone', 'run')}"}\n`);
		R.write(recordPath('notes', 'sweep.json'), '{}\n');
		R.write(recordPath('notes', 'README.md'), `- see ${fwd('C', 'x')}\n`);
		R.commit('a sweep-* folder with no sweep.json, and a folder named otherwise with one', [RECORDS_DIR]);
		expect(control(R), "each folder's 6.2b red, then the guard's, folder by folder").toEqual([
			noSweepJson(legacy),
			notProperOrWhole('notes', 'its schema is undefined, not jpwb-sonar-sweep/1', NAMED_BY_NONE),
			GUARD_SAYS.red('notes', 'README.md:1: a machine path', GUARD_SAYS.redact),
			GUARD_SAYS.red(legacy, 'run.json: where: a machine path', GUARD_SAYS.redact)
		]);
		expect(w.folder < legacy, "the record's own folder, clean, sorts between them").toBe(true);
	});

	it('§6.7 GUARD OUTSIDE — files under the records folder outside a record folder or a sweep-* folder are never read: cycle-6/, a folder one deep with no sweep.json, and a file of the records folder itself, each holding a machine path, committed: the check is green (Design F §6.2a, F:L686-687)', () => {
		const { R } = dataCommitted('guardoutside');
		const machine = `see ${fwd('C', 'Users', 'someone', 'x')}\n`;
		R.write(recordPath('cycle-6', 'notes.txt'), machine);
		R.write(recordPath('drafts', 'x.txt'), machine);
		R.write(recordPath('notes.md'), machine);
		R.commit('machine paths outside the guarded folders', [RECORDS_DIR]);
		expect(control(R), 'never read: green').toEqual([]);
	});

	it("§6.7 GUARD REGULAR — a symlink whose target is a machine path, and a gitlink, in a record folder: 6.2b names both, not regular files, and the guard reads neither, never a read error (Design F §6.2b; the plan's Step 12, regular files only)", () => {
		const { R, w, code } = dataCommitted('guardregular');
		R.indexEntry('120000', R.hashObject(fwd('C', 'Users', 'someone', 'x.txt')), recordPath(w.folder, 'link'));
		R.indexEntry('160000', code, recordPath(w.folder, 'sub'));
		R.commitIndex('a symlink and a gitlink in the record folder');
		R.git('checkout', '--', recordPath(w.folder, 'link'), recordPath(w.folder, 'sub'));
		expect(R.git('status', '--porcelain', '--untracked-files=all'), 'the work tree as HEAD holds it').toBe('');
		expect(control(R), "6.2b's red alone").toEqual([notRegular(w.folder, 'link, sub')]);
	});

	it("§6.7 GUARD NAMES — the account's names alone, in a record's server text and its README, the fixtures' and this machine's own: no red of clause 7's, which judges without the names, since they belong to the machine that swept (Design F §5.5, F:L513-515)", () => {
		const { R, w } = dataCommitted('guardnames');
		const names = [...new Set(['someone', ...accountNames()])];
		const results = JSON.parse(w.files['results.json'] ?? '{}') as RunResults;
		const finding = results['src/a.ts']?.findings[0];
		const said = names.map((n) => `'tmp_${n}' is assigned a value but never used.`).join(' ');
		R.write(recordPath(w.folder, 'results.json'), recordJson({ ...results, 'src/a.ts': { ...results['src/a.ts'], findings: [{ ...finding, message: said }, ...(results['src/a.ts']?.findings.slice(1) ?? [])] } }));
		R.write(recordPath(w.folder, 'README.md'), `${w.files['README.md'] ?? ''}- swept by ${names.join(', ')}\n`);
		R.commit("the account's names in a record", [recordPath(w.folder)]);
		expect(control(R), 'without the names: green').toEqual([]);
	});

	it('§6.7 GUARD NOT UTF-8 — a record\'s README.md that is not UTF-8, holding a machine path: decoded lossily, which keeps ASCII intact, it is still guarded, and named with its way out; its folder stays proper and whole (the build plan\'s R8; Design F §6.7, F:L722-723)', () => {
		const { R, w } = dataCommitted('guardutf8');
		R.write(recordPath(w.folder, 'README.md'), Buffer.concat([Buffer.from(`${w.files['README.md'] ?? ''}`), Buffer.from([0xff, 0xfe]), Buffer.from(` see ${fwd('C', 'x')}\n`)]));
		R.commit('a README.md that is not UTF-8', [recordPath(w.folder)]);
		expect(control(R), 'the guard, and nothing else').toEqual([GUARD_SAYS.red(w.folder, 'README.md:2: a machine path', GUARD_SAYS.redact)]);
	});

	it("§6.7 GUARD BEFORE — before any proper version, a sweep-* folder that holds no sweep.json and a machine path: the guard holds always, not only once a proper version exists, beside 6.2b's red (Design F §6.1, F:L611-612)", () => {
		const R = jpwbRepo('guardbefore');
		const legacy = 'sweep-2026-11-18';
		R.write(recordPath(legacy, 'run.json'), `{"where": "${fwd('C', 'Users', 'someone', 'run')}"}\n`);
		R.commit('a sweep-* folder with no sweep.json, before any record', [RECORDS_DIR]);
		expect(control(R), "6.2b's red, and the guard's").toEqual([noSweepJson(legacy), GUARD_SAYS.red(legacy, 'run.json: where: a machine path', GUARD_SAYS.redact)]);
	});

	it("§6.7 GUARD SWEEP PATH — a record folder whose sweep.json holds a machine path in a path field: PROPER refuses it, so 6.2b names the folder not proper, and the guard names the field, the version not proper: git rm -r it (Design F §3, §5.5, F:L515-516, L753)", () => {
		const { R } = dataCommitted('guardsweeppath');
		const machine = fwd('C', 'x', 'src', 'a.ts');
		const rec = sweepRecord('write', '2026-12-18T09:00:00.000Z', { commit: 'a'.repeat(40), found: [{ rule: 'S1', code: 'constx=1;', at: [{ path: machine, line: 1, key: 'typescript:S1' }] }] });
		const folder = 'sweep-2026-12-18-aaaaaaaa';
		R.write(recordPath(folder, 'sweep.json'), recordJson(rec));
		R.commit('a sweep.json whose path field holds a machine path', [RECORDS_DIR]);
		expect(control(R), "6.2b's red, and the guard's").toEqual([
			notProperOrWhole(folder, 'its found[].at[].path is not a repository path', NAMED_BY_NONE),
			GUARD_SAYS.red(folder, 'sweep.json: found[0].at[0].path: not a repository path', GUARD_SAYS.improper)
		]);
	});

	it("§6.7 GUARD SWEEP TEXT — a proper, whole record whose sweep.json holds a machine path in a text field (an expired item's ruling): the guard names it, and since --redact never touches sweep.json and 6.2b reads it as added, its way out is the lead (Design F §5.5, F:L526, L534-535)", () => {
		const { R, code, w } = dataCommitted('guardsweeptext');
		const later = wholeRecord('write', '2026-12-18T09:00:00.000Z', code, XY_RESULTS);
		const rec = { ...later.rec, expired: [pinOfW('EXC-001', 'src/p.ts', `REG-D-900, see ${fwd('C', 'x')}`, '2026-12-01')] };
		const forged = { ...later, rec, files: { ...later.files, 'sweep.json': recordJson(rec) } };
		writeRecord(R, forged);
		writeDerived(R, [w, forged]);
		R.commit('a later record, an item of its sweep.json holding a machine path', dataPaths([forged]));
		expect(control(R), "the guard's red alone").toEqual([GUARD_SAYS.red(later.folder, 'sweep.json: expired[0].ruling: a machine path', GUARD_SAYS.evidence)]);
	});

	it("§6.7 GUARD UNTYPED — a proper, whole record committed by hand whose run.json (schema /5) holds a string field the table does not name, which the sweep refuses as a defect (R7-1 UNTYPEDFIELD): clause 7, without the names, takes it to the text test, so the check is green while its text holds no machine path, and red, with --redact's way out, once it holds one (Design F §5.5, F:L503, L508-515)", () => {
		const { R, w } = dataCommitted('guarduntyped');
		const run = JSON.parse(w.files['run.json'] ?? '{}') as Record<string, unknown>;
		R.write(recordPath(w.folder, 'run.json'), recordJson({ ...run, comment: 'a field the guard has no word for' }));
		R.commit('a field the table does not name in run.json, its text plain', [recordPath(w.folder)]);
		expect(control(R), 'its text plain: the text test finds no machine path, so the check is green').toEqual([]);
		R.write(recordPath(w.folder, 'run.json'), recordJson({ ...run, comment: `written on ${bwd('X', 'work', 'jpwb')}` }));
		R.commit('the same field, its text holding a machine path', [recordPath(w.folder)]);
		expect(control(R), "a machine path in its text: the guard's red, with its way out").toEqual([GUARD_SAYS.red(w.folder, 'run.json: comment: a machine path', GUARD_SAYS.redact)]);
	});
});

// ── The model's scenarios of an engine path in a message (f8scen.py's GUARD, SW4, ENGPATHC and EXTRAFILE) ───────────

describe("The model's scenarios of an engine path in a finding's message: the sweep redacts it and records, and clause 7 holds the record clean (f8scen.py's GUARD, SW4, ENGPATHC, EXTRAFILE)", () => {
	/** f8scen.py's GUARD: each engine marker, its line, and the needles no committed record may hold after the sweep. */
	const GUARD_CASES = [
		{ label: 'home', what: 'a path in a home folder, after a quote', line: 'const a = 1; // @S1 @ENGINEHOME\n', needles: [posix('home', 'someone')] },
		{ label: 'users', what: 'a path in a Users folder, after a space', line: 'const b = 2; // @S2 @ENGINEUSERS\n', needles: [posix('Users', 'someone')] },
		{ label: 'progfiles', what: 'a drive path holding a space, on a line holding one of its own', line: `const p = '${fwd('C', 'Program Files', 'foo')}'; // @S3 @ENGINEPROGFILES\n`, needles: ['Files/SonarLint', 'SonarLint/x.d.ts'] },
		{ label: 'unc', what: 'a UNC share', line: 'const u = 4; // @S4 @ENGINEUNC\n', needles: [['', '', 'server', 'share'].join(B)] },
		{ label: 'mnt', what: "a path under mnt's drive letter", line: 'const n = 5; // @S5 @ENGINEMNT\n', needles: [posix('mnt', 'c', 'Users', 'someone')] }
	];

	for (const c of GUARD_CASES) {
		it(`RDG guard ${c.label} — an engine message naming ${c.what}: the sweep records, redacted: the committed record holds <machine path> and no part of the path, and the check is green after its commit (f8scen.py's GUARD)`, () => {
			const { R } = started('guard', { 'src/a.ts': LINE_X });
			R.write('src/g.ts', c.line);
			R.commit(`an engine path (${c.label}) in a message`, ['src/g.ts']);
			const { folder } = writeCommitted(R, WRITE_AT);
			expect(leaks(R, folder, c.needles), 'the needles the committed record still holds').toEqual([]);
			expect(recordText(R, folder).includes('<machine path>'), 'the record holds <machine path>').toBe(true);
		});
	}

	it("RDG-4 paren — a message quoting its own line's path in parentheses: with no keep rule, the quote is redacted, so the README holds <machine path> and not the path, while the line's code keeps it; the sweep records (f8scen.py's GUARD, guard-paren)", () => {
		const { R } = started('guard', { 'src/a.ts': LINE_X });
		const probe = fwd('C', 'jpwb-probe-a');
		R.write('src/g.ts', `resolve('${probe}', folder); // @S6 @PARENQUOTE\n`);
		R.commit("the line's own path quoted in parentheses", ['src/g.ts']);
		const { folder } = writeCommitted(R, WRITE_AT);
		const readme = R.git('show', `HEAD:./${recordPath(folder, 'README.md')}`);
		expect([readme.includes(probe), readme.includes('<machine path>'), recordText(R, folder).includes(probe)], "the README: the path out and the token in; the record's code keeps the path").toEqual([false, true, true]);
	});

	it("RDG-7 pipe — a self-quoted literal holding a drive path and a pipe: its message redacted from the path to its line's end, and the README's finding line exactly cell() of that message; the check green (f8scen.py's GUARD, guard-pipe)", () => {
		const { R, folder } = started('pipe', { 'src/a.ts': `const s = '${fwd('C', 'a|b')}'; // @S7\n` });
		expect(control(R), 'green').toEqual([]);
		const message = recordFile<RunResults>(R, folder, 'results.json')['src/a.ts']?.findings.map((f) => f.message);
		const readme = (R.read(recordPath(folder, 'README.md')) ?? '').split('\n').filter((l) => l.startsWith('- typescript:S7'));
		expect([message, readme], "the record's message, and the README's finding line").toEqual([["S7 on 'const s = '<machine path>"], ["- typescript:S7 1:1 S7 on 'const s = '<machine path>"]]);
	});

	/** f8scen.py's SW4: a line holding a drive path of its own. */
	const SW4_LINE = `const p = String(path.parse('${fwd('C', 'x')}')); // @S6551\n`;

	it("SW-4 exempt — a line holding a drive path of its own: the line keeps its path in its code, the identity whole, and its message is redacted, never refused (f8scen.py's SW4)", () => {
		const { R, folder } = started('sw4', { 'src/a.ts': SW4_LINE });
		expect(heldNow(R), 'held by its whole line, the path in its code').toEqual({ [`S6551 constp=String(path.parse('${fwd('C', 'x')}'));//@S6551`]: 1 });
		const finding = recordFile<RunResults>(R, folder, 'results.json')['src/a.ts']?.findings[0];
		expect([finding?.code, finding?.message], 'its code the line, its message redacted').toEqual([SW4_LINE.trimEnd(), "S6551 on 'const p = String(path.parse('<machine path>"]);
	});

	it("SW-4 redacted — an engine path in a message that its line does not hold: the sweep records, the message redacted, and the committed record holds <machine path> and no part of the path (f8scen.py's SW4)", () => {
		const { R } = started('sw4', { 'src/a.ts': SW4_LINE });
		R.write('src/b.ts', 'const q = 1; // @S3 @ENGINEPATH\n');
		R.commit('an engine path in a message', ['src/b.ts']);
		const { folder } = writeCommitted(R, WRITE_AT);
		expect(leaks(R, folder, [fwd('D', 'someone')]), 'the needles the committed record still holds').toEqual([]);
		expect(recordText(R, folder).includes('<machine path>'), 'the record holds <machine path>').toBe(true);
	});

	it("ENGPATHC — a line holding a drive path, its message adding an engine path on the same drive: the engine's path is redacted with the rest of its line, and the line's own path stays in its code (f8scen.py's ENGPATHC)", () => {
		const { R } = started('engc', { 'src/a.ts': LINE_X });
		const own = fwd('C', 'fixtures', 'a');
		R.write('src/b.ts', `const where = String(path.parse('${own}')); // @S6551 @ENGINEPATHC\n`);
		R.commit('a line holding a path, its message adding an engine path on the same drive', ['src/b.ts']);
		const { folder } = writeCommitted(R, WRITE_AT);
		expect([leaks(R, folder, [fwd('C', 'Users', 'someone')]), recordText(R, folder).includes(own)], "the engine's path out; the line's own path in").toEqual([[], true]);
	});

	it("RDG-6 EXTRAFILE — a fifth file in a record folder is red, a record folder holding exactly its four files; with a machine path in it, the guard names it as well, reading every file; and a sweep-* folder in today's form with no sweep.json is red twice, for that and for the machine path its run.json holds (f8scen.py's EXTRAFILE)", () => {
		const { R, folder } = started('extrafile', { 'src/a.ts': LINE_X });
		R.write(recordPath(folder, 'notes.txt'), 'a note\n');
		R.commit('a fifth file in the record folder', [recordPath(folder)]);
		const fifth = control(R);
		R.write(recordPath(folder, 'notes.txt'), `written on ${bwd('X', 'work', 'jpwb')}\n`);
		R.commit('with a machine path in it', [recordPath(folder)]);
		const notes = control(R);
		const legacy = 'sweep-2026-12-18';
		R.write(recordPath(legacy, 'run.json'), `{"where": "${fwd('C', 'Users', 'someone', 'run')}"}\n`);
		R.commit("a folder in today's form, no sweep.json", [recordPath(legacy)]);
		const today = control(R);
		const notesRed = GUARD_SAYS.red(folder, 'notes.txt:1: a machine path', GUARD_SAYS.remove);
		expect.soft(fifth, 'the fifth file: red, a record folder holds exactly its four files').toEqual([notRecordFile(folder, 'notes.txt')]);
		expect.soft(notes, 'the fifth file with a machine path: red, and the guard reads it').toEqual([notRecordFile(folder, 'notes.txt'), notesRed]);
		expect.soft(today, "today's form: red twice, no sweep.json, and the machine path its run.json holds").toEqual([
			noSweepJson(legacy),
			notRecordFile(folder, 'notes.txt'),
			notesRed,
			GUARD_SAYS.red(legacy, 'run.json: where: a machine path', GUARD_SAYS.redact)
		]);
	});
});

// ── The sweep's own guard over the record it would write (T:1925 restated; Design F §5.2, §5.5) ────────────────────

/** The sweep's words when its own guard refuses the record it would write (Design F §5.2, F:L280-283), spelled out here, never imported; the guard's words for each field follow them. */
const OWN_GUARD = 'after its scan, its own guard refuses the record it would write, a defect of the sweep (it redacts every server text): ';

/** Nothing a sweep writes is in the checkout: no record folder `folder`, and the status as the commit left it (no baseline written, the page as HEAD holds it). */
function nothingWritten(R: JpwbRepo, folder: string): [boolean, string] {
	return [existsSync(join(R.root, RECORDS_DIR, folder)), R.git('status', '--porcelain', '--untracked-files=all')];
}

describe("The sweep's own guard over the four files it would write (T:1925 restated): a path field that fails the PATH test is a defect of the sweep, and nothing is written (Design F §5.2, §5.5, F:L280-283, L490-499)", () => {
	it("§5.2 OWN GUARD PATH FIRST — --first, its run.json given a machine path in a path field (the census's tsconfigs) by the fake runner's seam, since the real runner writes relative paths: refused after its scan, its own guard naming the field, a defect of the sweep, and nothing written: no record folder, no baseline, the page as HEAD holds it (T:1925 restated; Design F §5.2, §5.5)", () => {
		const R = jpwbRepo('ownguardfirst');
		R.write('src/a.ts', LINE_X);
		const code = R.commit('code', ['src/a.ts']);
		const machine = bwd('X', 'work', 'jpwb', 'tsconfig.json');
		const o = firstOn(
			R,
			seamsAt(R, SWEPT_AT, {
				runFiles: ({ run }) => {
					(run.census as { tsconfigs: string[] }).tsconfigs = [machine];
				}
			})
		);
		expect([o.code, o.report], 'refused after its scan, its own guard naming the field: a defect of the sweep').toEqual([
			EXIT.REFUSED,
			{ outcome: 'refused', mode: 'first', reasons: [`${OWN_GUARD}run.json: census.tsconfigs[0]: not a repository path`], afterScan: true, defect: true }
		]);
		expect([...nothingWritten(R, recordFolderName('2026-11-18', code)), existsSync(join(R.root, BASELINE_FILE))], 'nothing written: no record folder, the page as HEAD holds it, no baseline').toEqual([false, '', false]);
	});

	it("§5.2 OWN GUARD PATH WRITE — --write, its results.json given a key that fails the PATH test (a machine path, holding no finding) by the fake runner's seam, since the real runner writes relative paths: refused after its scan, its own guard naming the key, a defect of the sweep, and nothing written: no record folder, the baseline and the page as HEAD holds them (T:1925 restated; Design F §5.2, §5.5)", () => {
		const { R } = started('ownguardwrite', { 'src/a.ts': LINE_X });
		R.write('src/b.ts', LINE_Y);
		const code = R.commit('a new file', ['src/b.ts']);
		const machine = bwd('X', 'work', 'jpwb', 'src', 'b.ts');
		const o = commandOn(
			R,
			['--write'],
			seamsAt(R, WRITE_AT, {
				runFiles: ({ results }) => {
					results[machine] = { status: 'ok', sha256: 'x'.repeat(64), findings: [] };
				}
			})
		);
		expect([o.code, o.report], 'refused after its scan, its own guard naming the key: a defect of the sweep').toEqual([
			EXIT.REFUSED,
			{ outcome: 'refused', mode: 'write', reasons: [`${OWN_GUARD}results.json: {key 3}: not a repository path`], afterScan: true, defect: true }
		]);
		expect(nothingWritten(R, recordFolderName('2026-12-18', code)), 'nothing written: no record folder, the baseline and the page as HEAD holds them').toEqual([false, '']);
	});

	it("F-R1-5 BACKTICK PATH — a scope file whose path holds a backtick before a home-like folder (src/a`/home/x.ts), a repository path the PATH test passes, with a finding: --first records it, its README's spans never leaving part of the path to the text test (Design F §5.5, F:L1140)", () => {
		const R = jpwbRepo('backtickpath');
		const path = 'src/a`/home/x.ts';
		R.write(path, 'const t = 1; // @S1\n');
		R.commit('code', [path]);
		expect(R.read(CENSUS_FILE)?.includes(path), 'the census lists it').toBe(true);
		const o = firstOn(R, seamsAt(R, SWEPT_AT));
		expect([o.report?.outcome, o.refused], 'a path holding a backtick, recorded').toEqual(['written', '']);
	});
});

// ── The model's scenarios of the record fields' table (f8scen.py's ROUTES, GLOBSCOPE, UNTYPEDFIELD and ACCOUNTPATH) ──

describe("The model's scenarios of the record fields' table: each string field judged by its kind, the table total, end to end (f8scen.py's ROUTES, GLOBSCOPE, UNTYPEDFIELD, ACCOUNTPATH)", () => {
	/** --write through the command, its outcome asserted in the scenario's own words (`what`, with what it refused with), then its output committed by its paths and the check asserted green after (B13): its record's folder. */
	function sweptAndCommitted(R: JpwbRepo, what: string): string {
		const o = commandOn(R, ['--write'], seamsAt(R, WRITE_AT));
		expect(o.report?.outcome, `${what}: ${o.refused}`).toBe('written');
		const folder = reportedFolder(o);
		R.commit(`the sweep of ${WRITE_AT}`, [recordPath(folder), BASELINE_FILE, OPERATIONS_PAGE]);
		expect(control(R), `the commit of the sweep's output, ${folder}: the check, the guard among it, green`).toEqual([]);
		return folder;
	}

	/** Each place a committed record writes a repository path, as its work tree holds it (Design F §5.5, F:L492-497, L504-505): results.json's keys, the census's files in run.json, the places of sweep.json's found (sorted), and the README's headings. */
	function recordedPaths(R: JpwbRepo, folder: string): Readonly<Record<'results' | 'census' | 'found' | 'headings', readonly string[]>> {
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		return {
			results: Object.keys(recordFile<RunResults>(R, folder, 'results.json')),
			census: recordFile<{ readonly census: { readonly files: readonly string[] } }>(R, folder, 'run.json').census.files,
			found: rec.found.flatMap((e) => e.at.map((a) => a.path)).sort(byCodePoint),
			headings: (R.read(recordPath(folder, 'README.md')) ?? '').split('\n').filter((l) => l.startsWith('### '))
		};
	}

	/** What recordedPaths gives for a record of `paths`, each file holding one finding: each path, by code point, in every place, and a README heading for each. */
	function pathsAt(paths: readonly string[]): Readonly<Record<'results' | 'census' | 'found' | 'headings', readonly string[]>> {
		const all = [...paths].sort(byCodePoint);
		return { results: all, census: all, found: all, headings: all.map((p) => `### \`${p}\``) };
	}

	/** f8scen.py's ROUTES: three route folders, each holding a finding, each path built from its parts: (app) above home/, {slug} above home/, and [id] above private/. The PATH test passes all three; the text test reads a start in the second alone (a closing brace is none of the signs its begin test refuses). */
	const route = (...parts: string[]): string => ['src', 'routes', ...parts].join('/');
	const ROUTE_FILES: Readonly<Record<string, string>> = {
		[route('(app)', 'home', 'page.ts')]: 'const h = 1; // @S4\n',
		[route('{slug}', 'home', 'page.ts')]: 'const k = 1; // @S5\n',
		[route('[id]', 'private', 'page.ts')]: 'const q = 1; // @S6\n'
	};

	it("R6-2 ROUTES — three route folders, (app) above home/, {slug} above home/ and [id] above private/, each holding a finding: the sweep records each path, judged by the PATH test where the record writes it (results.json's keys, the census's files, sweep.json's found, and the README's headings, their spans taken out first), and the check is green after its commit (f8scen.py's ROUTES; Design F §5.5, F:L490-497, L504-505)", () => {
		const routes = Object.keys(ROUTE_FILES);
		expect(
			routes.map((p) => [core.isRepositoryPath(p), core.machineStarts(p).length > 0]),
			'each route passes the PATH test, and the text test reads a start in the {slug} folder alone'
		).toEqual([
			[true, false],
			[true, true],
			[true, false]
		]);
		const { R } = started('routes', { 'src/a.ts': LINE_X });
		for (const [path, text] of Object.entries(ROUTE_FILES)) R.write(path, text);
		R.commit('three route folders, each holding a finding');
		const folder = sweptAndCommitted(R, 'the sweep records the route paths');
		expect(recordedPaths(R, folder), 'each path where the record writes one, as git writes it').toEqual(pathsAt(['src/a.ts', ...routes]));
	});

	/** f8scen.py's GLOBSCOPE: a second test inclusion, a glob through a tmp folder after a tilde, built from its parts; the runner sends the two as one pattern in braces (runner-core's scopeSettings). The PATH test passes the pattern; the text test reads a start in it (a tilde is none of the signs its begin test refuses). */
	const TILDE_GLOB = ['src', 'old~', 'tmp', '**'].join('/');
	const SCOPE_PATTERN = `{**/*.test.ts,${TILDE_GLOB}}`;

	it("R6-2 GLOBSCOPE — a scope whose test pattern holds a glob through a tmp folder after a tilde, from the first sweep on: each sweep records the census's pattern and the census's echo of it as the runner sent them, each judged by the PATH test and never redacted, and the check is green after each commit (f8scen.py's GLOBSCOPE; Design F §5.5, F:L494-499)", () => {
		const R = jpwbRepo('globscope');
		R.write(PROPERTIES_FILE, FIXTURE_PROPERTIES.replace('sonar.test.inclusions=**/*.test.ts\n', `sonar.test.inclusions=**/*.test.ts,${TILDE_GLOB}\n`));
		R.write('src/a.ts', LINE_X);
		R.commit('code, its scope pattern holding a glob through a tmp folder', [PROPERTIES_FILE, 'src/a.ts']);
		const census = core.parseCensus(R.read(CENSUS_FILE) ?? '');
		expect(
			[census.properties['sonar.test.inclusions'], core.scopeSettings(census).testFilePattern, core.isRepositoryPath(SCOPE_PATTERN), core.machineStarts(SCOPE_PATTERN).length > 0],
			"the fixture's census holds the two inclusions, and the runner sends them as one pattern in braces, which the PATH test passes and in which the text test reads a start"
		).toEqual([['**/*.test.ts', TILDE_GLOB], SCOPE_PATTERN, true, true]);
		const first = firstOn(R, seamsAt(R, SWEPT_AT));
		expect(first.report.outcome, `--first records the pattern: ${first.refused}`).toBe('written');
		const folder = recordOf(first);
		setBaselines(R, [base001(folder)]);
		R.commit('the data commit', [recordPath(folder), BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
		expect(control(R), 'the data commit: the check, the guard among it, green').toEqual([]);
		R.write('src/b.ts', LINE_Y);
		R.commit('a new file', ['src/b.ts']);
		const later = sweptAndCommitted(R, '--write records the pattern');
		const sent = (f: string): string[] => {
			const { census: c } = recordFile<{ readonly census: { readonly testFilePattern: string; readonly echo: { readonly testFilePattern: string } } }>(R, f, 'run.json');
			return [c.testFilePattern, c.echo.testFilePattern];
		};
		expect([sent(folder), sent(later)], "each record: the census's pattern and its echo, as the runner sent them, never redacted").toEqual([
			[SCOPE_PATTERN, SCOPE_PATTERN],
			[SCOPE_PATTERN, SCOPE_PATTERN]
		]);
	});

	it("R7-1 UNTYPEDFIELD — --write, its run.json holding a string field the table does not name (the fake runner's extraRunField): the table is total, so its own guard refuses it before the write, a defect of the sweep, and nothing is written: no record folder, the baseline and the page as HEAD holds them (f8scen.py's UNTYPEDFIELD; T:1925 restated; Design F §5.5, F:L508-510)", () => {
		const { R } = started('untypedfield', { 'src/a.ts': LINE_X });
		R.write('src/b.ts', LINE_Y);
		const code = R.commit('a new file', ['src/b.ts']);
		const o = commandOn(R, ['--write'], seamsAt(R, WRITE_AT, { extraRunField: true }));
		expect([o.code, o.report], 'refused before the write, the field the guard does not type: a defect of the sweep').toEqual([
			EXIT.REFUSED,
			{ outcome: 'refused', mode: 'write', reasons: [`${OWN_GUARD}run.json: comment: a field the guard does not type: a defect of the sweep`], afterScan: true, defect: true }
		]);
		expect(nothingWritten(R, recordFolderName('2026-12-18', code)), 'nothing written: no record folder, the baseline and the page as HEAD holds them').toEqual([false, '']);
	});

	it("V6 ACCOUNTPATH — a file in a folder named as the sweeping account is: the sweep records its path, the account's names judged in the engine's texts alone, never in a path (results.json's key, the census's files, sweep.json's found, the README's heading), and the check is green after its commit (f8scen.py's ACCOUNTPATH; Design F §5.5, F:L500-501)", () => {
		const named = ['src', ...SWEEP_NAMES, 'x.ts'].join('/');
		expect([named, core.isRepositoryPath(named), core.accountStarts(named, SWEEP_NAMES).length > 0], "the path passes the PATH test, and the name test finds the account's name in it, were it judged there").toEqual(['src/someone/x.ts', true, true]);
		const { R } = started('accountpath', { 'src/a.ts': LINE_X });
		R.write(named, 'const s = 1; // @S8\n');
		R.commit("a file in a folder whose name is the sweeping account's", [named]);
		const folder = sweptAndCommitted(R, "the sweep records the account's folder");
		expect(recordedPaths(R, folder), 'its path where the record writes one, as git writes it').toEqual(pathsAt(['src/a.ts', named]));
	});
});

// ── --redact, through the command and with no scan (Design F §5.5, §6.2a, F:L517-535; Step 12's part c) ─────────────

/** git's path for `name` in a fixture's checkout (`git rev-parse --path-format=absolute --git-path`), where an operation keeps its state. */
function gitPathOf(R: JpwbRepo, name: string): string {
	return R.git('rev-parse', '--path-format=absolute', '--git-path', name).trim();
}

/** The file of a loose object of a fixture's checkout, by its id: removed, git cannot give the object. */
function looseObject(R: JpwbRepo, oid: string): string {
	return join(R.top, '.git', 'objects', oid.slice(0, 2), oid.slice(2));
}

/** A fixture's checkout's info/exclude, holding `pattern` as a line of its own besides what it held. */
function exclude(R: JpwbRepo, pattern: string): void {
	const at = gitPathOf(R, 'info/exclude');
	mkdirSync(dirname(at), { recursive: true });
	appendFileSync(at, `${pattern}\n`);
}

/** 6.2a's reds over a fixture's checkout and one reading of HEAD's records (Design F §6.2a), every one of them. */
function committedOf(R: JpwbRepo): string[] {
	const port = gitPort(R.root);
	return committedProblems(port, readHistory(port));
}

/** The token --redact writes where it cuts or replaces (runner-core's), spelled out here. */
const TOKEN = '<machine path>';

/** A record whose three files --redact rewrites each hold a machine path, committed by hand, and those three files as committed. */
interface Leaked {
	readonly R: JpwbRepo;
	readonly w: FixtureRecord;
	readonly run: string;
	readonly results: string;
	readonly readme: string;
}

/**
 * A record of a data commit made by hand (`dataCommitted`), whole, with a machine path committed by hand in each of the
 * three files --redact rewrites, each built from its parts (the model's three leaks, f8scen.py's REDACTCMD): a path field
 * of run.json (its tree's uncommitted paths), a server text of results.json (its first finding's message) and a line of
 * README.md.
 */
function leakedRecord(name: string): Leaked {
	const { R, w } = dataCommitted(name);
	const run = JSON.parse(w.files['run.json'] ?? '{}') as { readonly tree: Readonly<Record<string, unknown>> };
	const results = JSON.parse(w.files['results.json'] ?? '{}') as RunResults;
	const a = results['src/a.ts'];
	const findings = (a?.findings ?? []).map((f, i) => (i === 0 ? { ...f, message: `S1 at 1; declared in ${fwd('C', 'x', 'lib.d.ts')}` } : f));
	const leaked = {
		run: recordJson({ ...run, tree: { ...run.tree, uncommitted: [fwd('C', 'x', 'src', 'a.ts')] } }),
		results: recordJson({ ...results, 'src/a.ts': { ...a, findings } }),
		readme: `${w.files['README.md'] ?? ''}- a note: ${fwd('C', 'x', 'y')}\n`
	};
	R.write(recordPath(w.folder, 'run.json'), leaked.run);
	R.write(recordPath(w.folder, 'results.json'), leaked.results);
	R.write(recordPath(w.folder, 'README.md'), leaked.readme);
	R.commit('a machine path in each of the three files --redact rewrites', [recordPath(w.folder)]);
	return { R, w, ...leaked };
}

/** Clause 7's reds of a `leakedRecord`, in the guard's order (README.md, results.json, run.json), each with --redact's way out. */
function leakedReds(folder: string): string[] {
	return [
		GUARD_SAYS.red(folder, 'README.md:2: a machine path', GUARD_SAYS.redact),
		GUARD_SAYS.red(folder, 'results.json: ["src/a.ts"].findings[0].message: a machine path', GUARD_SAYS.redact),
		GUARD_SAYS.red(folder, 'run.json: tree.uncommitted[0]: not a repository path', GUARD_SAYS.redact)
	];
}

/** The three files of a record --redact rewrites, by their paths, in the guard's order: README.md, results.json, run.json. */
function threeOf(folder: string): string[] {
	return ['README.md', 'results.json', 'run.json'].map((name) => recordPath(folder, name));
}

/** 6.2a's red for each of a record folder's four files, each with the one way out `way`, in the order 6.2a names them (by bytes: README.md, results.json, run.json, sweep.json). */
function eachTold(folder: string, way: string): string[] {
	return [...threeOf(folder), recordPath(folder, 'sweep.json')].map((p) => STRAY_SAYS.uncommitted(p, way));
}

/** A commit this clone does not hold: 40 lower-case hex digits that name no object (the records test's). */
const UNHELD = 'abcdef12'.repeat(5);

/** What --redact prints when it stages `paths`: each path, then the word to commit. */
function stagedSaid(paths: readonly string[]): string {
	return [...paths.map((p) => REDACT_SAYS.staged(p)), REDACT_SAYS.commit].join('');
}

/** `git status --porcelain`'s lines for paths staged and not changed again in the work tree, each from the repository's top. */
function stagedLines(paths: readonly string[]): string {
	return paths.map((p) => `M  ${JPWB_PREFIX}${p}\n`).join('');
}

describe("Design F's --redact, through the command and with no scan: refused as --fit is, each refusal with its way out and nothing rewritten, written or staged; then each file clause 7's guard names with --redact's way out, and no other, rewritten by the one redaction, written beside its place and renamed into it, staged and printed (Design F §5.5, §6.2a, F:L517-535, L676-677)", () => {
	it("§5.5 REDACT REFUSALS — --redact is refused as --fit is, in Design F's order, each with its way out, and rewrites, writes and stages nothing: the environment §6 refuses; an operation in progress, named alone; a sparse checkout that leaves out the records folder; a change in the two record globs, named with 6.2a's way out; each before every one after it, then put right in turn, and --redact writes (Design F §5.5, F:L518-519)", () => {
		const { R, w } = leakedRecord('redactrefusals');
		// A shallow clone with a merge in progress: the environment, first.
		const shallow = R.clone('redactrefusalsc', '--depth', '1');
		writeFileSync(gitPathOf(shallow, 'MERGE_HEAD'), `${shallow.head()}\n`);
		expect(redactRefused(shallow, 'a shallow clone, a merge in progress'), 'the environment, before every other').toBe(`ENV: ${SHALLOW_CLONE}`);
		// The checkout itself: the records folder left out of a sparse checkout, a file that is not a record's written
		// beside the record, and a merge in progress.
		const junk = recordPath(w.folder, 'desktop.ini');
		R.sparse([`${RECORDS_DIR}/`]);
		R.write(junk, '[.ShellClassInfo]\n');
		writeFileSync(gitPathOf(R, 'MERGE_HEAD'), `${R.head()}\n`);
		expect(redactRefused(R, 'every refusal after the environment'), 'the operation, alone, before every other').toBe(REDACT_SAYS.operation('MERGE_HEAD', 'a merge: commit it'));
		rmSync(gitPathOf(R, 'MERGE_HEAD'));
		expect(redactRefused(R, 'the sparse checkout and the change'), 'the sparse checkout, before the change').toBe(REDACT_SAYS.sparseRecords);
		R.git('sparse-checkout', 'disable');
		expect(redactRefused(R, 'the change'), "the change in the record globs, with 6.2a's way out").toBe(REDACT_SAYS.records([STRAY_SAYS.uncommitted(junk, STRAY_SAYS.junk)]));
		rmSync(join(R.root, junk));
		const o = redactOn(R);
		expect([o.code, o.report, o.said], `put right in turn, --redact writes: ${o.refused}`).toEqual([EXIT.WRITTEN, { outcome: 'written', mode: 'redact', reasons: [] }, stagedSaid(threeOf(w.folder))]);
	});

	it("§5.5 REDACT STATES — while an operation is in progress, --redact names its state alone, before any other refusal, with its own way out: each of Design F's seven, found by its --git-path; two at once, the first in Design F's order (Design F §5.2, §5.5, F:L296-304, L518-519)", () => {
		const { R, w } = leakedRecord('redactstates');
		const DIRECTORIES = new Set(['rebase-merge', 'rebase-apply', 'sequencer']);
		const make = (name: string): void => {
			if (DIRECTORIES.has(name)) mkdirSync(gitPathOf(R, name), { recursive: true });
			else writeFileSync(gitPathOf(R, name), `${R.head()}\n`);
		};
		const ways: Readonly<Record<string, string>> = {
			MERGE_HEAD: 'a merge: commit it',
			SQUASH_MSG: 'a squash merge: commit it if anything is staged; otherwise, or to drop it, `git reset --merge`, which keeps unstaged and untracked work',
			CHERRY_PICK_HEAD: 'a cherry-pick: commit it, or `git cherry-pick --continue`',
			REVERT_HEAD: 'a revert: commit it, or `git revert --continue`',
			'rebase-merge': 'a rebase: `git rebase --continue` or `--abort`',
			'rebase-apply': 'a rebase or `git am`: `git rebase --continue` or `--abort`; or `git am --continue` or `--abort`',
			sequencer:
				'several picks or reverts in progress: `git cherry-pick --continue` applies the rest to the branch checked out now, `git cherry-pick --quit` stops them and keeps what was done; `git revert` likewise'
		};
		// Each state beside a later refusal, a file that is not a record's beside the record: the state is named alone.
		const junk = recordPath(w.folder, 'desktop.ini');
		R.write(junk, '[.ShellClassInfo]\n');
		for (const [name, way] of Object.entries(ways)) {
			make(name);
			expect(redactRefused(R, name), name).toBe(REDACT_SAYS.operation(name, way));
			rmSync(gitPathOf(R, name), { recursive: true, force: true });
		}
		make('sequencer');
		make('CHERRY_PICK_HEAD');
		expect(redactRefused(R, 'a pick stopped among several'), 'the first in the order, named alone').toBe(REDACT_SAYS.operation('CHERRY_PICK_HEAD', ways.CHERRY_PICK_HEAD ?? ''));
		rmSync(gitPathOf(R, 'CHERRY_PICK_HEAD'));
		rmSync(gitPathOf(R, 'sequencer'), { recursive: true, force: true });
		expect(redactRefused(R, 'no operation'), 'then the change').toBe(REDACT_SAYS.records([STRAY_SAYS.uncommitted(junk, STRAY_SAYS.junk)]));
	});

	it("§5.5 REDACT SPARSE — a sparse checkout that leaves out the records folder, where --redact rewrites record files, is refused in --redact's words; one that leaves out the page and the baseline is not, since --redact reads HEAD's records through git and writes neither: it writes (Design F §5.5, F:L518-519, L569-570; W6-8)", () => {
		const { R, w } = leakedRecord('redactsparse');
		R.sparse([`${RECORDS_DIR}/`]);
		expect(redactRefused(R, 'the records folder left out'), 'refused, with its way out: it rewrites record files there').toBe(REDACT_SAYS.sparseRecords);
		R.sparse([OPERATIONS_PAGE, BASELINE_FILE]);
		const o = redactOn(R);
		expect([o.code, o.said], `the page and the baseline left out, the records folder in: --redact writes: ${o.refused}`).toEqual([EXIT.WRITTEN, stagedSaid(threeOf(w.folder))]);
	});

	it("§5.5 REDACT CHANGES — each kind of change in the two record globs refuses --redact, named with 6.2a's way out: an untracked file, an ignored file of a record's name, and an edit, unstaged or staged; a change outside them, which 6.2a names, is not its refusal: an edit of the baseline and of the page's cycle lines, which --redact never writes: it writes (Design F §5.5, §6.2a, F:L518-520, L614-616)", () => {
		const { R, w, run } = leakedRecord('redactchanges');
		const junk = recordPath(w.folder, 'desktop.ini');
		R.write(junk, '[.ShellClassInfo]\n');
		expect(redactRefused(R, 'an untracked file'), 'untracked').toBe(REDACT_SAYS.records([STRAY_SAYS.uncommitted(junk, STRAY_SAYS.junk)]));
		rmSync(join(R.root, junk));
		const ignored = recordPath('sweep-2026-12-20-bbbbbbbb', 'run.json');
		exclude(R, 'sweep-2026-12-20-*/');
		R.write(ignored, '{}\n');
		expect(redactRefused(R, "an ignored file of a record's name"), 'ignored').toBe(REDACT_SAYS.records([STRAY_SAYS.ignored(ignored)]));
		rmSync(join(R.root, recordPath('sweep-2026-12-20-bbbbbbbb')), { recursive: true, force: true });
		const runPath = recordPath(w.folder, 'run.json');
		R.write(runPath, `${run}\n`);
		expect(redactRefused(R, 'an edit, not staged'), 'unstaged').toBe(REDACT_SAYS.records([STRAY_SAYS.uncommitted(runPath, STRAY_SAYS.differs('M', runPath))]));
		R.git('add', '--', runPath);
		expect(redactRefused(R, 'an edit, staged'), 'staged').toBe(REDACT_SAYS.records([STRAY_SAYS.uncommitted(runPath, STRAY_SAYS.differs('M', runPath))]));
		R.git('reset', '-q', '--hard', 'HEAD');
		R.write(BASELINE_FILE, `${R.read(BASELINE_FILE) ?? ''}\n`);
		R.write(OPERATIONS_PAGE, (R.read(OPERATIONS_PAGE) ?? '').replace('<!-- recorded sweeps: end -->', '- a line by hand\n<!-- recorded sweeps: end -->'));
		expect(committedOf(R), "6.2a names the baseline's and the page's edits").toEqual([
			STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.edit),
			STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.edit)
		]);
		const o = redactOn(R);
		expect([o.code, o.said], `the baseline and the page are not --redact's refusal: it writes: ${o.refused}`).toEqual([EXIT.WRITTEN, stagedSaid(threeOf(w.folder))]);
	});

	it("§5.5 REDACT OTHER OUTPUT — each output but --redact's own that 6.2a tells to commit, a change in the two record globs, refuses --redact, named with 6.2a's way out, and nothing is rewritten, written or staged: in Design F's order, a record of a schema this reader does not know; the record --first wrote before any proper version, the data commit being made; a sweep's record of HEAD, not committed; a folder git staged (git cherry-pick -n of another line's fix and sweep); another line's sweep; a README.md lost before its commit, then found; and --fit's repair, staged; once --fit's repair is committed, --redact runs (Design F §5.5, §6.2a, F:L518-520, L627-675)", () => {
		// A record of the data commit's tree, written by hand into a folder HEAD's tree does not hold, of a newer schema.
		const { R, data } = dataCommitted('redactother');
		const later = wholeRecord('write', WRITE_AT, data, XY_RESULTS);
		const laterDir = join(R.root, recordPath(later.folder));
		writeRecord(R, { folder: later.folder, files: { ...later.files, 'sweep.json': recordJson({ ...later.rec, schema: 'jpwb-sonar-sweep/2' }) } });
		expect(redactRefused(R, 'a record of a newer schema'), 'a record of a schema this reader does not know').toBe(REDACT_SAYS.records(eachTold(later.folder, STRAY_SAYS.newerSchema)));
		rmSync(laterDir, { recursive: true, force: true });
		// Before any proper version: the record --first wrote, with the baseline, the page and BASE-001, not committed.
		const D = jpwbRepo('redactotherdata');
		D.write('src/a.ts', XY_SOURCE);
		const code = D.commit('code', ['src/a.ts']);
		const own = wholeRecord('first', SWEPT_AT, code, XY_RESULTS);
		writeRecord(D, own);
		writeDerived(D, [own]);
		expect(redactRefused(D, "the data commit's record, not committed"), 'the record --first wrote, before any proper version').toBe(REDACT_SAYS.records(eachTold(own.folder, STRAY_SAYS.commitData)));
		// The same record as the sweep writes it: a sweep's record of HEAD, not committed.
		writeRecord(R, later);
		expect(redactRefused(R, "a sweep's record of HEAD, not committed"), "a sweep's output").toBe(REDACT_SAYS.records(eachTold(later.folder, STRAY_SAYS.commitOutput)));
		rmSync(laterDir, { recursive: true, force: true });
		// Another line, work: its fix, and its sweep of that fix committed on it; then main again.
		R.git('checkout', '-q', '-b', 'work');
		R.write('src/a.ts', 'const x = 1;\n');
		const fx = R.commit('work fixes y', ['src/a.ts']);
		const swept = wholeRecord('write', WRITE_AT, fx);
		writeRecord(R, swept);
		const sw = R.commit("work's sweep", [recordPath(swept.folder)]);
		R.git('checkout', '-q', 'main');
		R.git('cherry-pick', '-n', fx, sw);
		expect(redactRefused(R, "work's fix and sweep picked with git cherry-pick -n"), 'a folder git staged').toBe(REDACT_SAYS.records(eachTold(swept.folder, STRAY_SAYS.commitStaged)));
		R.git('reset', '-q', '--hard', 'HEAD');
		writeRecord(R, swept);
		expect(redactRefused(R, "work's sweep, untracked on main"), "another line's sweep").toBe(REDACT_SAYS.records(eachTold(swept.folder, STRAY_SAYS.otherLine(short(fx), 'refs/heads/work'))));
		// A later record committed without its README.md, then the README.md found.
		const found = dataCommitted('redactotherfound');
		const lost = wholeRecord('write', WRITE_AT, found.R.head(), XY_RESULTS);
		writeRecord(found.R, lost, ['README.md']);
		writeDerived(found.R, [found.w, lost]);
		found.R.commit('a later record committed without its README.md', dataPaths([lost]));
		found.R.write(recordPath(lost.folder, 'README.md'), lost.files['README.md'] ?? '');
		expect(redactRefused(found.R, 'a README.md lost before its commit, then found'), 'a found README.md').toBe(
			REDACT_SAYS.records([STRAY_SAYS.uncommitted(recordPath(lost.folder, 'README.md'), STRAY_SAYS.found)])
		);
		// A results.json that does not parse, holding a machine path, committed: 6.2b's way out, --fit, puts the folder back
		// from the data commit, staged.
		const fit = dataCommitted('redactotherfit');
		const results = recordPath(fit.w.folder, 'results.json');
		fit.R.write(results, `{\n "src/a.ts": "see ${fwd('C', 'x')}"\n`);
		fit.R.commit('a results.json that does not parse, holding a machine path', [recordPath(fit.w.folder)]);
		const put = fitOn(fit.R);
		expect([put.code, put.report?.outcome], `--fit puts the folder back, staged: ${put.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		expect(redactRefused(fit.R, "--fit's repair, staged"), "--fit's output").toBe(REDACT_SAYS.records([STRAY_SAYS.uncommitted(results, STRAY_SAYS.fitOutput)]));
		fit.R.commitIndex("--fit's output");
		const o = redactOn(fit.R);
		expect([o.code, o.said], `--fit's output committed: --redact runs, with nothing to rewrite: ${o.refused}`).toEqual([EXIT.WRITTEN, REDACT_SAYS.nothing]);
	});

	it("§5.5 REDACT STRAYS — each change in the two record globs that 6.2a tells to delete, as a stray record or as a file its folder is not whole with, or to commit as 6.2b's removal, refuses --redact, named with that way out, and nothing is rewritten, written or staged: in Design F's order, a second first record; before any proper version, a first record of a commit this clone does not hold; the sweep of a commit this clone does not hold; the sweep of a commit no local line holds; a README.md found in a folder that is not whole with it; and 6.2b's removal of a folder it condemns, staged (Design F §5.5, §6.2a, F:L518-520, L634-680)", () => {
		// Records written by hand into folders HEAD's tree does not hold, each removed after.
		const { R, code } = dataCommitted('redactstrays');
		const probe = wholeRecord('first', '2026-11-17T09:00:00.000Z', code, XY_RESULTS);
		writeRecord(R, probe);
		expect(redactRefused(R, "a probe's first record of the data commit's code"), 'a second first record').toBe(REDACT_SAYS.records(eachTold(probe.folder, STRAY_SAYS.secondFirst)));
		rmSync(join(R.root, recordPath(probe.folder)), { recursive: true, force: true });
		// Before any proper version: a first record of a commit this clone does not hold.
		const D = jpwbRepo('redactstraysbefore');
		D.write('src/a.ts', XY_SOURCE);
		D.commit('code', ['src/a.ts']);
		const otherFirst = wholeRecord('first', '2026-11-16T09:00:00.000Z', UNHELD, XY_RESULTS);
		writeRecord(D, otherFirst);
		expect(redactRefused(D, 'a first record of a commit this clone does not hold, before any proper version'), 'a first record of another commit').toBe(
			REDACT_SAYS.records(eachTold(otherFirst.folder, STRAY_SAYS.otherFirst(short(UNHELD))))
		);
		const unheld = wholeRecord('write', WRITE_AT, UNHELD, XY_RESULTS);
		writeRecord(R, unheld);
		expect(redactRefused(R, "another clone's sweep"), 'the sweep of a commit this clone does not hold').toBe(REDACT_SAYS.records(eachTold(unheld.folder, STRAY_SAYS.unheld(short(UNHELD)))));
		rmSync(join(R.root, recordPath(unheld.folder)), { recursive: true, force: true });
		// A commit made, then dropped from main: this clone holds it, and no local line does.
		R.write('src/a.ts', 'const x = 1;\n');
		const dropped = R.commit('fix y, then dropped', ['src/a.ts']);
		R.git('reset', '-q', '--hard', 'HEAD~1');
		const ofDropped = wholeRecord('write', WRITE_AT, dropped);
		writeRecord(R, ofDropped);
		expect(redactRefused(R, 'the sweep of a commit dropped from main'), 'the sweep of a commit no local line holds').toBe(REDACT_SAYS.records(eachTold(ofDropped.folder, STRAY_SAYS.noLine(short(dropped)))));
		// A later record committed without its README.md and run.json: its README.md found, then 6.2b's removal of the folder.
		const L = dataCommitted('redactstrayslost');
		const lost = wholeRecord('write', WRITE_AT, L.R.head(), XY_RESULTS);
		writeRecord(L.R, lost, ['README.md', 'run.json']);
		writeDerived(L.R, [L.w, lost]);
		L.R.commit('a later record committed without its README.md and run.json', dataPaths([lost]));
		const readme = recordPath(lost.folder, 'README.md');
		L.R.write(readme, lost.files['README.md'] ?? '');
		expect(redactRefused(L.R, 'a README.md found, its run.json still lost'), 'a file found in a folder that is not whole with it').toBe(
			REDACT_SAYS.records([STRAY_SAYS.uncommitted(readme, STRAY_SAYS.notWholeWithIt)])
		);
		rmSync(join(L.R.root, readme));
		L.R.git('rm', '-r', '-q', '--', recordPath(lost.folder));
		expect(redactRefused(L.R, "6.2b's removal, staged"), "6.2b's removal of a folder it condemns").toBe(
			REDACT_SAYS.records(['results.json', 'sweep.json'].map((name) => STRAY_SAYS.uncommitted(recordPath(lost.folder, name), STRAY_SAYS.removal)))
		);
	});

	it("§5.5 REDACT BASELINE — before any record, a baseline file a rule ignores, untracked, which 6.2a names as ignored, is not --redact's refusal: the baseline is outside the two record globs, and --redact never stages it (--fit, whose git add of the baseline would fail, refuses it): --redact rewrites a sweep-* folder's run.json (Design F §5.5, §6.2a, F:L518-520, L614-616, L624-626)", () => {
		const R = jpwbRepo('redactbaseline');
		const legacy = 'sweep-2026-11-18';
		R.write(recordPath(legacy, 'run.json'), `{"where": "${fwd('C', 'Users', 'someone', 'run')}"}\n`);
		R.commit('a sweep-* folder with no sweep.json, before any record', [RECORDS_DIR]);
		exclude(R, 'sonar-engine.baseline.json');
		R.write(BASELINE_FILE, '{}\n');
		expect(committedOf(R), '6.2a names the ignored baseline').toEqual([STRAY_SAYS.ignored(BASELINE_FILE)]);
		const o = redactOn(R);
		expect([o.code, o.said], `the ignored baseline is not --redact's refusal: it writes: ${o.refused}`).toEqual([EXIT.WRITTEN, stagedSaid([recordPath(legacy, 'run.json')])]);
	});

	it("§5.5 REDACT READ — a blob of HEAD's tree git cannot give, which --redact's reading asks before its change check, refuses it with its READ: words, never a crash, and nothing is rewritten, written or staged (Design F §5.5, §6; ENV-1)", () => {
		const { R, w } = leakedRecord('redactread');
		const blob = R.git('rev-parse', `HEAD:./${recordPath(w.folder, 'run.json')}`).trim();
		rmSync(looseObject(R, blob));
		expect(redactRefused(R, "a blob of HEAD's tree lost"), 'its READ: words').toBe(REDACT_SAYS.readHead(`git cannot give the blob ${blob}: it answered "${blob} missing"`));
	});

	it("§5.5 REDACT REWRITE — each file clause 7's guard names with --redact's way out (a record's run.json, results.json and README.md, each holding a machine path committed by hand), and no other, is rewritten by the one redaction: in the JSON files the string the guard refuses, a path field whole and a server text from its machine path to its line's end, each written as the sweep writes it; in README.md the line from where its machine path begins; sweep.json never touched; each written beside its place and renamed into it, staged, and printed in the guard's order, then the word to commit; exit 0 and its report. 6.2a then names each commit it (--redact's output: clause 7's way out), beside 6.2b's red and the guard's reds of HEAD's tree; a second run before the commit, its own output no refusal, writes and stages the same; committed, the guard is green and a run after has nothing to rewrite, but 6.2b's red stays, since the token is a member of the run's list of uncommitted paths (Design F 8.2 §3, §5.5), its way out --fit, since the data commit holds the version whole; --fit's output committed, the check is green, the record proper and whole (Design F §5.5, §6.2a, F:L517-528, L676-677)", () => {
		const { R, w, run, results } = leakedRecord('redactrewrite');
		const at = (name: string): string => recordPath(w.folder, name);
		const notWholeThere = notProperOrWhole(w.folder, "its run's tree had 1 uncommitted path(s) at its end", WHOLE_SOMEWHERE);
		expect(control(R), "the leaks committed: 6.2b's red, then the guard names each file").toEqual([notWholeThere, ...leakedReds(w.folder)]);
		const sweepJson = R.read(at('sweep.json'));
		const renames: [string, string][] = [];
		const o = redactOn(R, renames);
		expect([o.code, o.report, o.said], `exit 0, its report, and each path it staged: ${o.refused}`).toEqual([EXIT.WRITTEN, { outcome: 'written', mode: 'redact', reasons: [] }, stagedSaid(threeOf(w.folder))]);
		const runWas = JSON.parse(run) as { readonly tree: Readonly<Record<string, unknown>> };
		const resultsWas = JSON.parse(results) as RunResults;
		const a = resultsWas['src/a.ts'];
		const findings = (a?.findings ?? []).map((f, i) => (i === 0 ? { ...f, message: `S1 at 1; declared in ${TOKEN}` } : f));
		expect([R.read(at('README.md')), R.read(at('results.json')), R.read(at('run.json')), R.read(at('sweep.json'))], 'each file as the one redaction writes it, and sweep.json as it was').toEqual([
			`${w.files['README.md'] ?? ''}- a note: ${TOKEN}\n`,
			recordJson({ ...resultsWas, 'src/a.ts': { ...a, findings } }),
			recordJson({ ...runWas, tree: { ...runWas.tree, uncommitted: [TOKEN] } }),
			sweepJson
		]);
		expect(renames, 'each written beside its place, then renamed into it').toEqual(threeOf(w.folder).map((p) => [`${join(R.root, p)}.sweep-new`, join(R.root, p)]));
		expect(R.git('status', '--porcelain', '--untracked-files=all'), 'each staged, and nothing else').toBe(stagedLines(threeOf(w.folder)));
		const redacted = [...threeOf(w.folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.redactOutput)), notWholeThere, ...leakedReds(w.folder)];
		expect(control(R), "6.2a names each commit it, then 6.2b's red and the guard's reds of HEAD's tree").toEqual(redacted);
		const again = redactOn(R);
		expect([again.code, again.said], `a second run before the commit: its own output does not refuse it, and it stages the same: ${again.refused}`).toEqual([EXIT.WRITTEN, stagedSaid(threeOf(w.folder))]);
		expect([R.git('status', '--porcelain', '--untracked-files=all'), control(R)], 'the same files, staged, and the same check').toEqual([stagedLines(threeOf(w.folder)), redacted]);
		R.commitIndex("--redact's output");
		expect(control(R), "committed: the guard green, and 6.2b's red stays, the token a member of the run's list").toEqual([notWholeThere]);
		expect(heldNow(R), 'the record proper: its held count as before').toEqual(XY_HELD);
		const after: [string, string][] = [];
		const done = redactOn(R, after);
		expect([done.code, done.report, done.said, after, R.git('status', '--porcelain', '--untracked-files=all')], 'run after the commit: nothing to rewrite, and nothing written or staged').toEqual([
			EXIT.WRITTEN,
			{ outcome: 'written', mode: 'redact', reasons: [] },
			REDACT_SAYS.nothing,
			[],
			''
		]);
		const fit = fitOn(R);
		expect([fit.code, fit.report?.outcome], `6.2b's way out, --fit: ${fit.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		R.commitIndex("--fit's output");
		expect([control(R), R.read(at('run.json')), heldNow(R)], 'put back as the data commit holds it: green, the record proper and whole').toEqual([[], w.files['run.json'], XY_HELD]);
	});

	it("§5.5 REDACT TREE — --redact never changes a WHOLE verdict (Design F 8.2 §5.5; the lead's test): a write record made by hand beside BASE-001's, whose run.json lists one machine path as an uncommitted path at its run's end, committed, then --fit's output: 6.2b names it, whole at no listed commit, its way out git rm -r it and commit, then --fit, and the guard names that field, with --redact's way out; --redact writes the redaction's token in its place, still a member of the list, so, committed, the guard is green and 6.2b's red stays; removed as 6.2b says, then --fit's output: green, and its version stays evidence", () => {
		const { R } = dataCommitted('redacttree');
		const later = wholeRecord('write', '2026-11-19T09:00:00.000Z', R.head(), XY_RESULTS);
		const run = JSON.parse(later.files['run.json'] ?? '{}') as { readonly tree: Readonly<Record<string, unknown>> };
		const runWith = (member: string): string => recordJson({ ...run, tree: { ...run.tree, uncommitted: [member] } });
		const runPath = recordPath(later.folder, 'run.json');
		writeRecord(R, { folder: later.folder, files: { ...later.files, 'run.json': runWith(fwd('C', 'x', 'src', 'a.ts')) } });
		R.commit("a write record made by hand whose run's tree had a machine path uncommitted at its end", [recordPath(later.folder)]);
		const fitted = (what: string): string[] => {
			const o = fitOn(R);
			expect([o.code, o.report?.outcome], `${what}: --fit writes: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
			R.commitIndex(`--fit's output: ${what}`);
			return control(R);
		};
		const notWhole = notProperOrWhole(later.folder, "its run's tree had 1 uncommitted path(s) at its end", WHOLE_NOWHERE);
		expect(fitted('the record'), "6.2b's red, whole at no listed commit, then the guard's, its way out --redact").toEqual([
			notWhole,
			GUARD_SAYS.red(later.folder, 'run.json: tree.uncommitted[0]: not a repository path', GUARD_SAYS.redact)
		]);
		const o = redactOn(R);
		expect([o.code, o.said, R.read(runPath)], `--redact writes the token in the field's place, and stages it: ${o.refused}`).toEqual([EXIT.WRITTEN, stagedSaid([runPath]), runWith(TOKEN)]);
		R.commitIndex("--redact's output");
		expect(control(R), "committed: the guard green, and 6.2b's red stays, the token a member of the list").toEqual([notWhole]);
		R.git('rm', '-r', '-q', '--', recordPath(later.folder));
		R.commitIndex('the record removed, as 6.2b says');
		expect(fitted('the record removed'), 'removed and committed, then --fit: green').toEqual([]);
		expect(readHistory(gitPort(R.root)).proper().map((v) => v.folder), 'its version stays evidence, proper').toContain(later.folder);
	});

	it("§5.5 REDACT LITERAL — --redact stages each path it wrote and no other, each read literally: a record folder whose name holds a pattern's brackets, beside the folder that pattern would match, whose README.md holds an edit outside the two record globs, which --redact never stages (Design F §5.5, F:L526; git's literal pathspec)", () => {
		const { R } = dataCommitted('redactliteral');
		const bracketed = 'n[1]';
		R.write(recordPath(bracketed, 'sweep.json'), '{}\n');
		R.write(recordPath(bracketed, 'README.md'), `- see ${fwd('C', 'x')}\n`);
		R.write(recordPath('n1', 'sweep.json'), '{}\n');
		R.write(recordPath('n1', 'README.md'), '- a note\n');
		R.commit('two record folders, the name of one a pattern that matches the other', [RECORDS_DIR]);
		R.write(recordPath('n1', 'README.md'), '- a note, edited by hand\n');
		const o = redactOn(R);
		expect([o.code, o.said], `the bracketed folder's README.md alone: ${o.refused}`).toEqual([EXIT.WRITTEN, stagedSaid([recordPath(bracketed, 'README.md')])]);
		expect(R.git('status', '--porcelain', '--untracked-files=all'), "its README.md staged, and the other folder's edit not").toBe(
			` M ${JPWB_PREFIX}${recordPath('n1', 'README.md')}\nM  ${JPWB_PREFIX}${recordPath(bracketed, 'README.md')}\n`
		);
	});
});

// ── The model's scenario of --redact, and its reach (f8scen.py's REDACTCMD; Design F §5.5, F:L517-535, L1033-1034) ────

describe("The model's scenario of --redact (f8scen.py's REDACTCMD), and --redact's reach: exactly the files clause 7's guard gives its way out, each kind of them, and none it names with another (Design F §5.5, §6.2a, §6.2b, F:L517-535, L676-677, L1033-1034)", () => {
	it("R7-7 REDACTCMD — a --write record, then three leaks a later form of the guard would have caught committed in it by hand, a finding's message in results.json, a census path in run.json and a README line, each machine path built from its parts: the check names exactly those three, each with --redact's way out; --redact rewrites exactly those three files, and stages and prints them; the check then says commit it (--redact's output: clause 7's way out) for each, never git checkout HEAD --; committed, it is green, the record whole and x's fix kept; run again, --redact has nothing to do, and none of the three leaks is left in the record's text (f8scen.py's REDACTCMD; Design F §5.5, §6.2a, F:L517-535, L676-677)", () => {
		const leak1 = fwd('C', 'Users', 'someone', 'w', 'src', 'a.ts');
		const leak2 = fwd('D', 'w', 'someone', 'old', 'a.ts');
		const leak3 = bwd('C', 'Users', 'someone', 'w', 'notes.txt');
		const { R } = started('redactcmd', { 'src/a.ts': LINE_X + LINE_Y });
		R.write('src/a.ts', `const x = 1;\n${LINE_Y}`);
		R.commit('fix x', ['src/a.ts']);
		const { folder } = writeCommitted(R, WRITE_AT);
		const at = (name: string): string => recordPath(folder, name);
		const results = recordFile<RunResults>(R, folder, 'results.json');
		const first = Object.keys(results)
			.sort(byCodePoint)
			.find((p) => (results[p]?.findings.length ?? 0) > 0);
		expect(first, 'the first file, by path, that holds a finding').toBe('src/a.ts');
		const result = results[first ?? ''];
		const findings = (result?.findings ?? []).map((f, i) => (i === 0 ? { ...f, message: `Remove this import of ${leak1} (it is unused)` } : f));
		R.write(at('results.json'), recordJson({ ...results, [first ?? '']: { ...result, findings } }));
		const run = recordFile<{ readonly census: { readonly files: string[] } }>(R, folder, 'run.json');
		run.census.files.push(leak2);
		R.write(at('run.json'), recordJson(run));
		const readme = `${R.read(at('README.md')) ?? ''}- a note: ${leak3} holds the old run\n`;
		R.write(at('README.md'), readme);
		R.commit('three leaks a later form of the guard would have caught, committed in the record', [recordPath(folder)]);
		const reds = [
			GUARD_SAYS.red(folder, `README.md:${core.splitLines(readme).length - 1}: a machine path`, GUARD_SAYS.redact),
			GUARD_SAYS.red(folder, `results.json: [${JSON.stringify(first)}].findings[0].message: a machine path`, GUARD_SAYS.redact),
			GUARD_SAYS.red(folder, `run.json: census.files[${run.census.files.length - 1}]: not a repository path`, GUARD_SAYS.redact)
		];
		expect(control(R), "the leaks committed: exactly the three guard reds, each with --redact's way out").toEqual(reds);
		const three = threeOf(folder);
		const o = redactOn(R);
		expect([o.code, o.report, o.said], `--redact rewrites exactly those three files, and stages and prints them: ${o.refused}`).toEqual([
			EXIT.WRITTEN,
			{ outcome: 'written', mode: 'redact', reasons: [] },
			stagedSaid(three)
		]);
		expect(R.git('status', '--porcelain', '--untracked-files=all'), 'the three staged, and nothing else').toBe(stagedLines(three));
		expect(control(R), "--redact ran: 6.2a says commit it (--redact's output: clause 7's way out) for each, never git checkout HEAD --, beside the guard's reds of HEAD's tree").toEqual([
			...three.map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.redactOutput)),
			...reds
		]);
		R.commitIndex("--redact's output");
		expect(control(R), 'committed: green').toEqual([]);
		expect(heldNow(R), "the record whole, and x's fix kept").toEqual({ [HELD_Y]: 1 });
		const again = redactOn(R);
		expect([again.code, again.said, R.git('status', '--porcelain', '--untracked-files=all')], 'run again: nothing to do').toEqual([EXIT.WRITTEN, REDACT_SAYS.nothing, '']);
		expect(leaks(R, folder, [leak1, leak2, leak3]), "none of the three leaks left in the record's text").toEqual([]);
	});

	it("§5.5 REDACT KINDS — each other kind the guard gives --redact's way out, committed by hand in a whole record: a key of results.json that holds no finding, a server text of the rule set's echo, a path value of the census's analyzer properties, a run.json field the table does not name, and a text field of run.json: --redact rewrites run.json and results.json, each as the one redaction gives it, and not the README.md, which the guard passes; 6.2a names each commit it; committed, the check is green and the record proper and whole (Design F §5.5, F:L490-505, L517-528)", () => {
		const { R, w } = dataCommitted('redactkinds');
		const at = (name: string): string => recordPath(w.folder, name);
		const run = JSON.parse(w.files['run.json'] ?? '{}') as Readonly<Record<string, Readonly<Record<string, unknown>>>>;
		const results = JSON.parse(w.files['results.json'] ?? '{}') as RunResults;
		const unanalysable = { status: 'ok', sha256: 'x', findings: [] };
		const kinds = (o: { readonly parameters: string; readonly property: string; readonly comment: string; readonly refusal: string }): Readonly<Record<string, unknown>> => ({
			...run,
			ruleSet: { ...run.ruleSet, echo: { ruleParameters: o.parameters } },
			census: { ...run.census, analyzerProperties: { 'sonar.x': o.property } },
			comment: o.comment,
			refusal: o.refusal
		});
		R.write(at('run.json'), recordJson(kinds({ parameters: `{see ${fwd('C', 'y')}}`, property: fwd('C', 'z'), comment: `written on ${bwd('X', 'work', 'jpwb')}`, refusal: `stopped at ${fwd('C', 'x')}` })));
		R.write(at('results.json'), recordJson({ ...results, [bwd('X', 'work', 'src', 'b.ts')]: unanalysable }));
		R.commit("a machine path in each other kind the guard gives --redact's way out", [recordPath(w.folder)]);
		const reds = [
			GUARD_SAYS.red(w.folder, 'results.json: {key 2}: not a repository path', GUARD_SAYS.redact),
			GUARD_SAYS.red(w.folder, 'run.json: ruleSet.echo.ruleParameters: a machine path', GUARD_SAYS.redact),
			GUARD_SAYS.red(w.folder, 'run.json: census.analyzerProperties["sonar.x"]: not a repository path', GUARD_SAYS.redact),
			GUARD_SAYS.red(w.folder, 'run.json: comment: a machine path', GUARD_SAYS.redact),
			GUARD_SAYS.red(w.folder, 'run.json: refusal: a machine path', GUARD_SAYS.redact)
		];
		expect(control(R), "the guard names each, with --redact's way out").toEqual(reds);
		const readme = R.read(at('README.md'));
		const o = redactOn(R);
		const two = [at('results.json'), at('run.json')];
		expect([o.code, o.said], `run.json and results.json rewritten, and the README.md not: ${o.refused}`).toEqual([EXIT.WRITTEN, stagedSaid(two)]);
		expect([R.read(at('results.json')), R.read(at('run.json')), R.read(at('README.md'))], 'each as the one redaction gives it, and the README.md as it was').toEqual([
			recordJson({ ...results, [TOKEN]: unanalysable }),
			recordJson(kinds({ parameters: `{see ${TOKEN}`, property: TOKEN, comment: `written on ${TOKEN}`, refusal: `stopped at ${TOKEN}` })),
			readme
		]);
		expect(control(R), "6.2a names each commit it, beside the guard's reds of HEAD's tree").toEqual([...two.map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.redactOutput)), ...reds]);
		R.commitIndex("--redact's output");
		expect(control(R), 'committed: green').toEqual([]);
		expect(heldNow(R), 'the record proper and whole: its held count as before').toEqual(XY_HELD);
	});

	it("§5.5 REDACT LEAVES — a file the guard names with another way out is never --redact's: a file that is not a record's, one deep (notes.txt) or deeper (sub/README.md), which 6.2b names (git rm it), and a sweep.json whose version is not proper (git rm -r it): --redact has nothing to rewrite, writes and stages nothing, and the check is as it was (Design F §5.5, F:L520-521, L526, L697, L753)", () => {
		const { R, w } = dataCommitted('redactleaves');
		R.write(recordPath(w.folder, 'notes.txt'), `written on ${bwd('X', 'work', 'jpwb')}\n`);
		R.write(recordPath(w.folder, 'sub/README.md'), `# A note\n\nsee \`src/a.ts\` at ${posix('home', 'someone', 'x')}\n`);
		const improper = 'sweep-2026-12-19-aaaaaaaa';
		const found = [{ rule: 'S1', code: 'constx=1;', at: [{ path: fwd('C', 'x', 'src', 'a.ts'), line: 1, key: 'typescript:S1' }] }];
		R.write(recordPath(improper, 'sweep.json'), recordJson(sweepRecord('write', '2026-12-19T09:00:00.000Z', { commit: 'a'.repeat(40), found })));
		R.commit('files the guard names with other ways out', [RECORDS_DIR]);
		const reds = [
			notRecordFile(w.folder, 'notes.txt, sub/README.md'),
			notProperOrWhole(improper, 'its found[].at[].path is not a repository path', NAMED_BY_NONE),
			GUARD_SAYS.red(w.folder, 'notes.txt:1: a machine path', GUARD_SAYS.remove),
			GUARD_SAYS.red(w.folder, 'sub/README.md:3: a machine path', GUARD_SAYS.remove),
			GUARD_SAYS.red(improper, 'sweep.json: found[0].at[0].path: not a repository path', GUARD_SAYS.improper)
		];
		expect(control(R), "each named with its own way out, none of them --redact's").toEqual(reds);
		const renames: [string, string][] = [];
		const o = redactOn(R, renames);
		expect([o.code, o.report, o.said, renames, R.git('status', '--porcelain', '--untracked-files=all')], 'nothing to rewrite: nothing written or staged').toEqual([
			EXIT.WRITTEN,
			{ outcome: 'written', mode: 'redact', reasons: [] },
			REDACT_SAYS.nothing,
			[],
			''
		]);
		expect(control(R), 'the check as it was').toEqual(reds);
	});

	it("§5.5 REDACT EVIDENCE — a proper version's sweep.json holding a machine path in a text field (an expired item's ruling), whose way out is the lead, since --redact never touches sweep.json: --redact has nothing to rewrite, writes and stages nothing, and the check is as it was (Design F §5.5, F:L526, L534-535)", () => {
		const { R, code, w } = dataCommitted('redactevidence');
		const later = wholeRecord('write', '2026-12-18T09:00:00.000Z', code, XY_RESULTS);
		const rec = { ...later.rec, expired: [pinOfW('EXC-001', 'src/p.ts', `REG-D-900, see ${fwd('C', 'x')}`, '2026-12-01')] };
		const forged = { ...later, rec, files: { ...later.files, 'sweep.json': recordJson(rec) } };
		writeRecord(R, forged);
		writeDerived(R, [w, forged]);
		R.commit('a later record, an item of its sweep.json holding a machine path', dataPaths([forged]));
		const reds = [GUARD_SAYS.red(later.folder, 'sweep.json: expired[0].ruling: a machine path', GUARD_SAYS.evidence)];
		expect(control(R), "the guard's red alone, its way out the lead").toEqual(reds);
		const renames: [string, string][] = [];
		const o = redactOn(R, renames);
		expect([o.code, o.said, renames, R.git('status', '--porcelain', '--untracked-files=all')], 'nothing to rewrite: nothing written or staged').toEqual([EXIT.WRITTEN, REDACT_SAYS.nothing, [], '']);
		expect(control(R), 'the check as it was').toEqual(reds);
	});

	it("§5.5 REDACT FOLDERS — a sweep-* folder that holds no sweep.json, and a record folder whose name is not of the sweep-* form, each holding a machine path, each 6.2b's red too: --redact rewrites each file the guard gives its way out, the run.json of no known schema by the text test; 6.2a names the sweep-* folder's file commit it, and not the other's, which is outside the two record globs; committed, the guard's reds are gone and 6.2b's stay, each with its own way out, which then clears it (git rm -r) (Design F §5.5, §6.2a, §6.2b, F:L520-521, L614-616, L698-699)", () => {
		const { R } = dataCommitted('redactfolders');
		const legacy = 'sweep-2026-12-18';
		R.write(recordPath(legacy, 'run.json'), `{"where": "${fwd('C', 'Users', 'someone', 'run')}"}\n`);
		R.write(recordPath('notes', 'sweep.json'), '{}\n');
		R.write(recordPath('notes', 'README.md'), `- see ${fwd('C', 'x')}\n`);
		R.commit('a sweep-* folder with no sweep.json, and a folder named otherwise with one', [RECORDS_DIR]);
		const sixB = [noSweepJson(legacy), notProperOrWhole('notes', 'its schema is undefined, not jpwb-sonar-sweep/1', NAMED_BY_NONE)];
		const guard = [GUARD_SAYS.red('notes', 'README.md:1: a machine path', GUARD_SAYS.redact), GUARD_SAYS.red(legacy, 'run.json: where: a machine path', GUARD_SAYS.redact)];
		expect(control(R), "6.2b's reds, then the guard's").toEqual([...sixB, ...guard]);
		const two = [recordPath('notes', 'README.md'), recordPath(legacy, 'run.json')];
		const o = redactOn(R);
		expect([o.code, o.said], `each file the guard gives --redact's way out: ${o.refused}`).toEqual([EXIT.WRITTEN, stagedSaid(two)]);
		expect(
			two.map((p) => R.read(p)),
			'each as the one redaction gives it: the README line cut, and the run.json of no known schema by the text test, written as the sweep writes it'
		).toEqual([`- see ${TOKEN}\n`, recordJson({ where: TOKEN })]);
		expect(control(R), "6.2a names the sweep-* folder's file commit it, and not the other's, outside the record globs; then 6.2b's reds, and the guard's of HEAD's tree").toEqual([
			STRAY_SAYS.uncommitted(recordPath(legacy, 'run.json'), STRAY_SAYS.redactOutput),
			...sixB,
			...guard
		]);
		R.commitIndex("--redact's output");
		expect(control(R), "committed: the guard's reds gone, and 6.2b's stay").toEqual(sixB);
		R.git('rm', '-r', '-q', '--', recordPath(legacy), recordPath('notes'));
		R.commitIndex("6.2b's way out: the two folders removed");
		expect(control(R), "6.2b's way out taken: green").toEqual([]);
	});

	it("§5.5 REDACT BEFORE — before any proper version, a sweep-* folder that holds no sweep.json and a machine path: --redact rewrites its run.json, which 6.2a names commit it; committed, the guard's red is gone and 6.2b's stays, which git rm -r then clears (Design F §5.5, §6.1, §6.2b, F:L611-612, L698-699)", () => {
		const R = jpwbRepo('redactbefore');
		const legacy = 'sweep-2026-11-18';
		const run = recordPath(legacy, 'run.json');
		R.write(run, `{"where": "${fwd('C', 'Users', 'someone', 'run')}"}\n`);
		R.commit('a sweep-* folder with no sweep.json, before any record', [RECORDS_DIR]);
		const guard = GUARD_SAYS.red(legacy, 'run.json: where: a machine path', GUARD_SAYS.redact);
		expect(control(R), "6.2b's red, and the guard's").toEqual([noSweepJson(legacy), guard]);
		const o = redactOn(R);
		expect([o.code, o.said], `--redact rewrites the run.json: ${o.refused}`).toEqual([EXIT.WRITTEN, stagedSaid([run])]);
		expect(control(R), "6.2a names it commit it; then 6.2b's red, and the guard's of HEAD's tree").toEqual([STRAY_SAYS.uncommitted(run, STRAY_SAYS.redactOutput), noSweepJson(legacy), guard]);
		R.commitIndex("--redact's output");
		expect(control(R), "committed: the guard's red gone, and 6.2b's stays").toEqual([noSweepJson(legacy)]);
		R.git('rm', '-r', '-q', '--', recordPath(legacy));
		R.commitIndex("6.2b's way out: the folder removed");
		expect(control(R), "6.2b's way out taken: green").toEqual([]);
	});
});

// ── --redact over a file that is not as the sweep writes it (the build plan's R8; carry-later 96) ─────────────────────

describe("--redact over a record file that is not as the sweep writes it: a README.md that is not UTF-8, rewritten by its bytes, and a JSON file that does not parse, which it cannot rewrite; and the questions 6.2a asks of --redact's output (the build plan's R8; Design F §5.5, §6.2a, §6.2b, F:L519-528, L676-677)", () => {
	it("§5.5 REDACT NOT UTF-8 — a record's README.md that is not UTF-8, holding a machine path, which the guard reads lossily (R8) and names with --redact's way out: --redact rewrites it by its bytes, the line cut where the guard's reading finds the machine path and every other byte kept, the two that are not UTF-8 among them; 6.2a names its only change commit it (--redact's output); committed, the check is green, the record proper and whole, its bytes as --redact wrote them (the build plan's R8; Design F §5.5, §6.2a, F:L519-528, L676-677)", () => {
		const { R, w } = dataCommitted('redactutf8');
		const at = recordPath(w.folder, 'README.md');
		const head = Buffer.from(w.files['README.md'] ?? '');
		const invalid = Buffer.from([0xff, 0xfe]);
		R.write(at, Buffer.concat([head, invalid, Buffer.from(` see ${fwd('C', 'x')}\n`)]));
		R.commit('a README.md that is not UTF-8, holding a machine path', [recordPath(w.folder)]);
		const red = GUARD_SAYS.red(w.folder, 'README.md:2: a machine path', GUARD_SAYS.redact);
		expect(control(R), "the guard's red alone, with --redact's way out").toEqual([red]);
		const o = redactOn(R);
		expect([o.code, o.said], `--redact rewrites it: ${o.refused}`).toEqual([EXIT.WRITTEN, stagedSaid([at])]);
		expect(control(R), "6.2a names its only change commit it, beside the guard's red of HEAD's tree").toEqual([STRAY_SAYS.uncommitted(at, STRAY_SAYS.redactOutput), red]);
		const want = Buffer.concat([head, invalid, Buffer.from(` see ${TOKEN}\n`)]).toString('hex');
		expect(
			[readFileSync(join(R.root, at)).toString('hex'), R.bytes('show', `:./${at}`).toString('hex')],
			'the work tree and the index: the line cut where its machine path begins, and every other byte kept, the two that are not UTF-8 among them'
		).toEqual([want, want]);
		R.commitIndex("--redact's output");
		expect(control(R), 'committed: green').toEqual([]);
		expect([R.bytes('show', `HEAD:./${at}`).toString('hex'), heldNow(R)], 'committed as --redact wrote it, and the record proper and whole').toEqual([want, XY_HELD]);
	});

	it("F-R1-3 REDACT JSON NOT UTF-8 — a record's results.json, and in another record its run.json, committed by hand not valid UTF-8 (a byte 0xFF in one string) and holding a machine path in another: it does not parse, since JSON is UTF-8, so 6.2b names its folder not whole, and clause 7, reading it lossily, names its machine path with the way out of a file that does not parse, never --redact's; --redact never rewrites it, every byte kept in the work tree and the index; --fit puts the folder back, as 6.2b says, and, committed, both reds are gone (Design F 8.3 §5.5, Appendix K's 10; §6.2b)", () => {
		/** A record file's JSON with its one `BYTE` made the byte 0xFF, which no UTF-8 reads. */
		const withByte = (json: string): Buffer => {
			const [before, after] = json.split('BYTE');
			return Buffer.concat([Buffer.from(before ?? ''), Buffer.from([0xff]), Buffer.from(after ?? '')]);
		};
		const cases: readonly { readonly name: string; readonly problem: string; readonly bytes: (files: Readonly<Record<string, string>>) => Buffer }[] = [
			{
				name: 'results.json',
				problem: 'results.json: ["src/a.ts"].findings[0].message: a machine path',
				bytes: (files) => {
					const results = JSON.parse(files['results.json'] ?? '{}') as Record<string, { findings: { message: string }[] }>;
					const [x, y] = results['src/a.ts']?.findings ?? [];
					if (x === undefined || y === undefined) throw new Error('the fixture holds two findings in src/a.ts');
					x.message = `see ${fwd('C', 'x', 'lib.d.ts')}`;
					y.message = 'one byte here: BYTE';
					return withByte(recordJson(results));
				}
			},
			{
				name: 'run.json',
				problem: 'run.json: comment: a machine path',
				bytes: (files) => withByte(recordJson({ ...(JSON.parse(files['run.json'] ?? '{}') as Record<string, unknown>), comment: `written on ${bwd('X', 'work', 'jpwb')}`, note: 'one byte here: BYTE' }))
			}
		];
		for (const c of cases) {
			const { R, w } = dataCommitted(`redactjsonutf8${c.name.replace('.json', '')}`);
			const at = recordPath(w.folder, c.name);
			R.write(at, c.bytes(w.files));
			R.commit(`a ${c.name} that is not UTF-8, holding a machine path`, [recordPath(w.folder)]);
			expect(control(R), `${c.name}: 6.2b's red, and the guard's, its way out 6.2b's`).toEqual([
				notProperOrWhole(w.folder, `its ${c.name} is missing, or is not a JSON object`, WHOLE_SOMEWHERE),
				GUARD_SAYS.red(w.folder, c.problem, GUARD_SAYS.unparsed)
			]);
			const committed = R.bytes('show', `HEAD:./${at}`).toString('hex');
			const o = redactOn(R);
			expect([o.code, o.said, R.git('status', '--porcelain', '--untracked-files=all')], `${c.name}: --redact never rewrites it: ${o.refused}`).toEqual([EXIT.WRITTEN, REDACT_SAYS.nothing, '']);
			expect([readFileSync(join(R.root, at)).toString('hex'), R.bytes('show', `:./${at}`).toString('hex')], `${c.name}: the work tree and the index, byte for byte as committed, its 0xFF kept`).toEqual([committed, committed]);
			const fit = fitOn(R);
			expect([fit.code, fit.report?.outcome], `${c.name}: 6.2b's way out, --fit: ${fit.refused}`).toEqual([EXIT.WRITTEN, 'written']);
			R.commitIndex("--fit's output");
			expect(control(R), `${c.name}: committed, 6.2b's and the guard's reds gone`).toEqual([]);
		}
	});

	it("F-R1-6 REDACT PROTO KEY — a record's results.json committed by hand with a file-map key __proto__ (a repository path the PATH test passes) beside a finding's message holding a machine path: --redact cuts the message, and keeps every key, __proto__ among them (Design F §5.5, F:L599-600)", () => {
		const { R, w } = dataCommitted('redactproto');
		const at = recordPath(w.folder, 'results.json');
		const results = JSON.parse(w.files['results.json'] ?? '{}') as Record<string, { findings: { message: string }[] }>;
		const [x] = results['src/a.ts']?.findings ?? [];
		if (x === undefined) throw new Error('the fixture holds a finding in src/a.ts');
		x.message = `see ${fwd('C', 'x', 'lib.d.ts')}`;
		R.write(at, recordJson(results).replace(/^\{\n/, '{\n "__proto__": {\n  "status": "ok",\n  "findings": []\n },\n'));
		R.commit('a results.json holding a key __proto__ and a machine path', [recordPath(w.folder)]);
		redactOn(R);
		const index = JSON.parse(R.bytes('show', `:./${at}`).toString('utf8')) as Record<string, { findings: { message: string }[] }>;
		expect([Object.keys(index), index['src/a.ts']?.findings[0]?.message], "the index's results.json after --redact: every key kept, the message cut").toEqual([['__proto__', 'src/a.ts'], 'see <machine path>']);
	});

	it("§6.7 GUARD UNPARSED — a record's results.json that does not parse, holding a machine path: the guard reads it line by line and names it, and since --redact cannot rewrite a JSON file that does not parse, its way out is 6.2b's, which names the folder not whole: --redact has nothing to rewrite; --fit puts the folder back from the listed commit that holds it whole, and, committed, both reds are gone (carry-later 96; Design F §5.5, §6.2b, F:L522-526, L695)", () => {
		const { R, w } = dataCommitted('guardunparsed');
		R.write(recordPath(w.folder, 'results.json'), `{\n "src/a.ts": "see ${fwd('C', 'x')}"\n`);
		R.commit('a results.json that does not parse, holding a machine path', [recordPath(w.folder)]);
		const reds = [
			notProperOrWhole(w.folder, 'its results.json is missing, or is not a JSON object', WHOLE_SOMEWHERE),
			GUARD_SAYS.red(w.folder, 'results.json:2: a machine path', GUARD_SAYS.unparsed)
		];
		expect(control(R), "6.2b's red, and the guard's, its way out 6.2b's").toEqual(reds);
		const o = redactOn(R);
		expect([o.code, o.said, R.git('status', '--porcelain', '--untracked-files=all')], `--redact has nothing it can rewrite: ${o.refused}`).toEqual([EXIT.WRITTEN, REDACT_SAYS.nothing, '']);
		const fit = fitOn(R);
		expect([fit.code, fit.report?.outcome], `6.2b's way out, --fit: ${fit.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		R.commitIndex("--fit's output");
		expect(control(R), "committed: 6.2b's and the guard's reds gone").toEqual([]);
	});

	it("§6.2a REDACTED GIT — whether a record file's change is --redact's output, 6.2a asks git two questions beside the reading, each argument pinned: the index's entries of the records folder (git ls-files -s -z), and the blob id of the output (git hash-object --stdin, its bytes on stdin, so no filter and nothing written); the work tree is read as bytes; the output in the index alone is not it, nor in the work tree alone (Design F §6.2a, F:L676-677)", () => {
		const { R, w } = leakedRecord('redactedgit');
		const at = recordPath(w.folder, 'results.json');
		const o = redactOn(R);
		expect(o.code, `--redact rewrites it: ${o.refused}`).toBe(EXIT.WRITTEN);
		const want = R.read(at) ?? '';
		const asked: { kind: string; args: readonly string[]; input: string }[] = [];
		const port = gitPort(R.root);
		expect(redactedChange(recording(port, asked), readHistory(port), w.folder, at), 'its output, in the work tree and in the index').toBe(true);
		expect(asked, 'its two questions, each argument pinned').toEqual([
			{ kind: 'bytes', args: ['ls-files', '-s', '-z', '--', RECORDS_DIR], input: '' },
			{ kind: 'bytes', args: ['hash-object', '--stdin'], input: want }
		]);
		R.write(at, `${want}\n`);
		expect(redactedChange(port, readHistory(port), w.folder, at), 'its output in the index alone, the work tree edited after').toBe(false);
		R.write(at, want);
		R.git('reset', '-q', '--', at);
		expect(R.git('status', '--porcelain', '--', at), 'its output in the work tree alone, the index as HEAD holds it').toBe(` M ${JPWB_PREFIX}${at}\n`);
		expect(redactedChange(port, readHistory(port), w.folder, at), 'its output in the work tree alone').toBe(false);
	});
});
