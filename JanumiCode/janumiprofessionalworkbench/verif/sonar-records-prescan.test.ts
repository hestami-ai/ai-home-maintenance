/**
 * §5.1's remaining refusals before the scan (JAN-SONARCM S4; Design F §5.1, F:L219-257, L476-478; the build plan's Step
 * 14, its parts a and c): a sparse checkout that leaves out the records folder, with the environment; then, before every
 * refusal after it, an operation or a bisect in progress, named alone (F:L222, where the lead's ruling of 2026-11-29
 * 16:29Z moved it); a scope file with the assume-unchanged or skip-worktree bit; a folder of today's record name already
 * in the work tree, empty or not; a census path or scope setting that fails §5.5's PATH test; an ignore rule that would
 * leave a file of this record out of its commit, decided by `git check-ignore`'s exit status alone and named by `-v` on
 * the ignored paths alone; and no account name the redaction can use, the names read once, at their place. Each refusal
 * is asserted whole, with its way out, and with no scan started (the sweep's build and runner never asked), for --first
 * and --write in Design F's order, F's list read as an order (the build plan's Step 7 built its first part so); and the
 * operation or bisect for the monthly step too, refused before its count of uncommitted paths in the sweep's own words.
 *
 * The model's planned reds, each seen red first under its control: `W7-9 BISECTSWEEP` and `W7-7 EMPTYFOLDER`
 * (v7refuse), `W6-8 SPARSEREC` (sparsev6), `FIT-2 IGNORED` (noignorecheck), `W5-3 NEGATION` (negv) and, under the plan's
 * Q5, `BITS`; the build's own, `§5.1 CENSUS PATH` and `§5.1 NO NAME`, each seen red first under a stub that refused
 * nothing; and the build's reds for each limb, the order and the git questions. The lead's ruling's own (part c), each
 * seen red first under the order before it: `§5.1 OPERATION FIRST` at a rebase, a merge and a cherry-pick each stopped on
 * a conflict, whose output never holds the one count's `git checkout HEAD --`, and `W7-9 MONTHLY` (the build plan's Step
 * 15 red, built here), with their control, `§5.1 OPERATION CONTROL`. One of the records tests' area files (the build
 * plan's Q2): the fixtures are `verif/sonar-records-fixture.ts`'s, shared, and the sweep's words are spelled out here,
 * never imported.
 *
 * Design F 8.2 adds the rule set (§5.1; the lead's ruling of 2026-12-07, and the sponsor's of 2026-12-08 for the
 * runner): a committed `rules.json` the runner cannot use is refused before the check, in the runner's own words, from
 * its one judge of the text in runner-core.cjs, where the sweep crashed or scanned. The build's predicted reds, `§5.1 RULE
 * SET NOT JSON`, `NUMBER`, `DELETED` and `BEFORE THE CHECK`, each seen red first at the code before it.
 *
 * A user's default ignore file (git/ignore under XDG_CONFIG_HOME, or under .config in the home folder) would reach the
 * sweep's own check-ignore in a fixture, as it reaches the real tree's, and every sweep's here would read it: so the
 * fixture repository names the fixtures' empty file as its own core.excludesFile from its init on, and a clone from its
 * clone on (`JpwbRepo`, version 6), and `§5.1 FIXTURE EXCLUDES` shows a user's rule reaching none of them.
 */

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runStep, stepOn, type DueDeps } from '../scripts/monthly-due.js';
import { BASELINE_FILE, OPERATIONS_PAGE, recordFolderName, RECORDS_DIR, type RunResults } from '../scripts/sonar/baseline.js';
import { bisectInProgress, indexBits, operationInProgress, RECORDS_BEGIN, RECORDS_END, sparseRefusals } from '../scripts/sonar/baseline-history.js';
import { gitPort, gitStatus, type GitAnswer, type GitPort } from '../scripts/sonar/census.js';
import { REGISTER_FILE } from '../scripts/sonar/exceptions.js';
import { CENSUS_FILE, censusOf, PROPERTIES_FILE } from '../scripts/sonar/scope.js';
import { censusPathProblems, EXIT, ignoreRuleProblems, type Spawn, type SweepSeams } from '../scripts/sonar/sweep.js';
import {
	commandOn,
	control,
	ENGINE,
	ENV_GRAFTS,
	envSparse,
	FIXTURE_ENV,
	FIXTURE_PAGE,
	FIXTURE_PROPERTIES,
	firstOn,
	heldNow,
	jpwbRepo,
	JpwbRepo,
	LINE_W,
	LINE_X,
	LINE_Y,
	noThrow,
	pinEntry,
	recordFile,
	recording,
	RULES_FILE,
	scratchPath,
	seamsAt,
	setExceptions,
	started,
	SWEPT_AT,
	WRITE_AT,
	writeCommitted
} from './sonar-records-fixture.js';

const load = createRequire(import.meta.url);
/** runner-core.cjs, as the tests load it: the JPWB root's place below the repository's top, never re-typed. */
const core = load('../scripts/sonar/runner-core.cjs') as typeof import('../scripts/sonar/runner-core.cjs');

/** A backslash, built, so that no sample path here is written as a machine path. */
const BACKSLASH = String.fromCodePoint(92);

/** The model's X fixed (f8scen.py's `r.write('src/a.ts', 'const x = 1;\n')`): the line's finding gone. */
const X_FIXED = 'const x = 1;\n';

/** The day of the fixtures' --first sweeps and of their --write sweeps, as a record's folder names it. */
const FIRST_DAY = SWEPT_AT.slice(0, 10);
const WRITE_DAY = WRITE_AT.slice(0, 10);

/** A path under the records folder: a record folder, or a file of it. */
const recordPath = (folder: string, name?: string): string => `${RECORDS_DIR}/${folder}${name === undefined ? '' : `/${name}`}`;

/** The test pattern of the fixture's properties, and one that climbs out of the JPWB root, which the PATH test refuses. */
const TEST_PATTERN = 'sonar.test.inclusions=**/*.test.ts';
const CLIMBING_PATTERN = 'sonar.test.inclusions=../shared/**/*.test.ts';

/**
 * What the sweep says before its scan (Design F §5.1), spelled out here, never imported: each refusal of this part with
 * its way out, and the earlier ones the order tests meet beside them.
 */
const SAYS = {
	sparseRecords: `ENV: a sparse checkout leaves out ${RECORDS_DIR}: include it (the sweep writes its record there, and git add would refuse it)`,
	bits: (...files: readonly string[]): string => `a scope file carries an index bit, which hides its edits from git status, and a record names a commit: ${files.join('; ')}`,
	bit: (path: string, bits: readonly string[]): string => `${path} (${bits.join(' and ')}: ${bits.map((b) => `git update-index --no-${b} -- ${path}`).join(', then ')})`,
	operation: (name: string, way: string): string => `an operation is in progress (${name}, ${way}): finish it first: a record names a commit`,
	bisect: 'a bisect is in progress (BISECT_LOG: git bisect reset ends it): finish it first: a record names a commit',
	folder: (folder: string): string =>
		`a folder of today's record name, ${recordPath(folder)}, is already in the work tree, empty or not (a rename onto it fails on Windows): remove it, then sweep again`,
	censusPath: (...fields: readonly string[]): string =>
		`a census path or scope setting is not a repository path (§5.5's PATH test), so the guard would refuse the run's record after the scan: ${fields.join('; ')}: put it right (a scope setting in ${PROPERTIES_FILE}, then bun run sonar:census), commit it, then sweep again`,
	ignored: (...named: readonly string[]): string =>
		`an ignore rule would leave a file of this record out of its commit (git add leaves an ignored file out, silently): ${named.join('; ')}: change the rule, then sweep again`,
	ignoreError: (status: number | null, err: string): string => `git check-ignore cannot say whether a rule ignores a file of this record: it exited ${status}: ${err}`,
	ruleError: (paths: readonly string[], status: number | null, err: string): string => `git check-ignore -v cannot name the rule that ignores ${paths.join(', ')}: it exited ${status}: ${err}`,
	noName:
		"no account name could be found — not the user record's name or home folder, nor USERPROFILE or USERNAME — so the record's server texts cannot be checked for it (REG-F-536): set USERNAME to the account's name, then sweep again",
	uncommitted: (...paths: readonly string[]): string => `a record names a commit, and the tree holds uncommitted paths: ${paths.map((p) => `${p}: commit it, or git checkout HEAD -- ${p}`).join('; ')}`,
	checkRed: (...reds: readonly string[]): string => `the check is red, and a sweep records only a tree the check holds green: ${reds.join('; ')}`,
	ruleSet: (problem: string): string => `the rule set is not usable: ${problem}`,
	noRuleSet: `${RULES_FILE} cannot be read, and the sweep judges its rule set before the check`,
	markers: `${OPERATIONS_PAGE} is without its two markers (${RECORDS_BEGIN} and ${RECORDS_END}, each on a line of its own, the end after the begin): put them back where they were, and commit the page`,
	engine: (field: string, was: string, now: string): string => `the approved record was taken under ${field} ${was}, and this sweep runs ${now}: a re-baseline, which needs its own ruling (D-4) and its own package`
} as const;

/** The four file paths of a record folder, in the order the sweep asks git of them (its RECORD_NAMES). */
const fourAsked = (folder: string): string[] => ['run.json', 'results.json', 'sweep.json', 'README.md'].map((n) => recordPath(folder, n));

/**
 * The sweep over a fixture's checkout through the command, `mode` at its day (`at`), with `more` among its seams,
 * refused before its scan: its exit and outcome, and its spawn never asked (no build, no scan); its reasons, joined as
 * '§5.1 BEFORE THE SCAN' joins them.
 */
function refusedBefore(what: string, R: JpwbRepo, mode: '--first' | '--write', more: SweepSeams = {}, at = mode === '--first' ? SWEPT_AT : WRITE_AT): string {
	let spawned = 0;
	const seams = seamsAt(R, at, {}, more);
	const spawn: Spawn = (args) => {
		spawned += 1;
		return (seams.spawn as Spawn)(args);
	};
	const o = commandOn(R, [mode], { ...seams, spawn });
	expect([o.code, o.report?.outcome, o.report?.mode, spawned], `${what}: refused before its scan, which never started: ${o.refused}`).toEqual([EXIT.REFUSED, 'refused', mode.slice(2), 0]);
	return (o.report?.reasons ?? []).join(' | ');
}

/** This clone's info/exclude (`git rev-parse --path-format=absolute --git-path`), which no commit holds. */
function excludeFile(R: JpwbRepo): string {
	return R.git('rev-parse', '--path-format=absolute', '--git-path', 'info/exclude').trim();
}

/** `pattern` appended to this clone's info/exclude as a line of its own; the rule as `git check-ignore -v` names it, its file as git writes it from the repository's top, its line and its pattern. */
function excludeRule(R: JpwbRepo, pattern: string): string {
	const path = excludeFile(R);
	const was = existsSync(path) ? readFileSync(path, 'utf8') : '';
	const text = was === '' || was.endsWith('\n') ? was : `${was}\n`;
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, `${text}${pattern}\n`);
	const lines = text === '' ? 0 : text.split('\n').length - 1;
	return `.git/info/exclude:${lines + 1}:${pattern}`;
}

/** This clone's info/exclude emptied of every rule a test wrote, as git's own template left it (its comment lines). */
function clearExcludes(R: JpwbRepo): void {
	const path = excludeFile(R);
	writeFileSync(path, readFileSync(path, 'utf8').replaceAll(/^[^#\n].*\n/gm, ''));
}

/** The started fixture's code, its finding of x then fixed and committed: the model's `r.write('src/a.ts', 'const x = 1;\n'); r.commit('fix x')`; the commit. */
function fixedX(R: JpwbRepo): string {
	R.write('src/a.ts', X_FIXED);
	return R.commit('fix x', ['src/a.ts']);
}

/**
 * The one count's way out, which no output of the sweep's or the monthly step's holds while an operation is in progress:
 * at a merge, a rebase or a cherry-pick stopped on a conflict, `git checkout HEAD -- <it>` takes HEAD's side of the file
 * and drops the change the operation applies to it (the lead's ruling of 2026-11-29 16:29Z, its point 3).
 */
const DROPS_THE_CHANGE = 'git checkout HEAD --';

/**
 * The sweep over a fixture's checkout through the command, `mode` at its day, refused before its scan by `reason` alone:
 * its exit, its whole report (the outcome, the mode and that one reason, and nothing else), its whole output (nothing
 * printed but the one refusal) and its spawn never asked, each asserted; that whole output, the report's JSON with it.
 */
function refusedAlone(what: string, R: JpwbRepo, mode: '--first' | '--write', reason: string): string {
	let spawned = 0;
	const seams = seamsAt(R, mode === '--first' ? SWEPT_AT : WRITE_AT);
	const spawn: Spawn = (args) => {
		spawned += 1;
		return (seams.spawn as Spawn)(args);
	};
	const o = commandOn(R, [mode], { ...seams, spawn });
	expect([o.code, o.report, o.said, o.refused, spawned], `${what}: refused before its scan, by this alone`).toEqual([
		EXIT.REFUSED,
		{ outcome: 'refused', mode: mode.slice(2), reasons: [reason] },
		'',
		`sonar:sweep refused: ${reason}\n`,
		0
	]);
	return [o.said, o.refused, JSON.stringify(o.report)].join('\n');
}

/** §5.1's one count over a fixture's checkout (runner-core's, through the tooling's own git): the paths it would name. */
function countedNow(R: JpwbRepo): string[] {
	return core.countUncommitted((args) => gitStatus(R.root, args), core.JPWB_PREFIX, (rel) => R.read(rel));
}

/**
 * A checkout's two lines of `src/a.ts` from its HEAD: `side`, whose commit sets x to 2, and main, checked out, whose
 * commit fixes x (the model's `fix x`); so a merge of side, a rebase onto it and a cherry-pick of it each stop on a
 * conflict in src/a.ts, which the one count would name.
 */
function twoLines(R: JpwbRepo): void {
	R.git('checkout', '-q', '-b', 'side');
	R.write('src/a.ts', 'const x = 2;\n');
	R.commit('side sets x to 2', ['src/a.ts']);
	R.git('checkout', '-q', 'main');
	fixedX(R);
}

/** An operation the lead's ruling names, stopped on a conflict by `twoLines`: how git starts it, the state it leaves (§5.2's), its way out, spelled out here, and how it is ended. */
interface Stopped {
	readonly tag: string;
	readonly what: string;
	readonly start: readonly string[];
	readonly state: string;
	readonly way: string;
	readonly end: readonly string[];
}

/** The three operations the lead's ruling names (its point 5), each stopped on a conflict in src/a.ts, in the ruling's order. */
const STOPPED: readonly Stopped[] = [
	{ tag: 'REBASE', what: 'a rebase stopped on a conflict', start: ['rebase', '-q', 'side'], state: 'rebase-merge', way: 'a rebase: `git rebase --continue` or `--abort`', end: ['rebase', '--abort'] },
	{ tag: 'MERGE', what: 'a merge stopped on a conflict', start: ['merge', '-q', 'side'], state: 'MERGE_HEAD', way: 'a merge: commit it', end: ['merge', '--abort'] },
	{ tag: 'PICK', what: 'a cherry-pick stopped on a conflict', start: ['cherry-pick', 'side'], state: 'CHERRY_PICK_HEAD', way: 'a cherry-pick: commit it, or `git cherry-pick --continue`', end: ['cherry-pick', '--abort'] }
];

/** `s` started on a checkout of `twoLines`: git stops on the conflict, its state in progress, and the one count would name the conflicted file. */
function stopOn(R: JpwbRepo, s: Stopped): void {
	expect(R.tryGit(...s.start).status, `${s.what}: git stops`).not.toBe(0);
	expect([operationInProgress(gitPort(R.root))?.name, countedNow(R)], `${s.what}: ${s.state} in progress, and src/a.ts, which the one count would name`).toEqual([s.state, ['src/a.ts']]);
}

/** The monthly step's day in these tests: a month after the fixtures' first sweeps (SWEPT_AT's), its due day. */
const MONTHLY_AT = Date.parse(WRITE_AT);
/** What the monthly step prints when it does not run on that day, before its reason. */
const MONTHLY_NOT_RUN = `monthly:due — the Sonar sweep has been due since ${WRITE_DAY}; not run here: `;

/**
 * The monthly step on a fixture's checkout as the gate runs it (`runStep` over `stepOn`: each dependency its own reading of
 * the checkout, through git and the file system), on its due day and outside the floor lane (an empty environment), its
 * sweep's spawn recorded and never run, `more` in place of its own dependencies: what it printed, and each sweep it started.
 */
function monthlyOn(R: JpwbRepo, more: Partial<DueDeps> = {}): { readonly lines: readonly string[]; readonly swept: readonly (readonly string[])[] } {
	const lines: string[] = [];
	const swept: string[][] = [];
	const spawn = (args: readonly string[]): number => {
		swept.push([...args]);
		return 1;
	};
	const code = runStep(() => ({ ...stepOn(R.root, (s) => lines.push(s), MONTHLY_AT, { spawn, environment: {} }), ...more }), (s) => lines.push(s));
	expect(code, 'the monthly step exits 0').toBe(0);
	return { lines, swept };
}

// ── The model's planned reds (the build plan's Step 14, :988-990; its §5 rows :1080, :1103, :1115 and :1133) ─────────

describe("§5.1's refusals the model's scenarios hold: a bisect, a folder of today's record name, a sparse records folder, an ignore rule, a negation that ignores nothing, and an index bit, each refused before the scan with its way out, or, for the negation, the sweep run (Design F §5.1, F:L220-244)", () => {
	it('W7-9 BISECTSWEEP — a bisect in progress refuses --write before its scan, its way out named: finish it first, a record names a commit (the gate\'s monthly step swept a bisect\'s midpoint, and every later check was red); the bisect reset, --write writes, and its output committed is green (Design F §5.1, F:L222)', () => {
		const { R } = started('bisectsweep', { 'src/a.ts': LINE_X });
		R.write('src/b.ts', 'export const b = 2;\n');
		R.commit('more code', ['src/b.ts']);
		R.git('bisect', 'start');
		expect(bisectInProgress(gitPort(R.root)), 'git bisect start writes BISECT_LOG').toBe(true);
		expect(refusedBefore('a bisect in progress', R, '--write'), 'the bisect, with its way out').toBe(SAYS.bisect);
		R.git('bisect', 'reset');
		writeCommitted(R, WRITE_AT);
	});

	it("W7-7 EMPTYFOLDER — a folder of today's record name already in the work tree refuses --write before its scan, empty or not (a rename onto it fails with EPERM on Windows): empty; holding an empty folder; holding a file a rule ignores, which 6.2a passes as no record's file and the one count does not list; and a file at its place that a rule ignores; removed, --write writes, and its output committed is green (Design F §5.1, F:L234-235)", () => {
		const { R } = started('emptyfolder', { 'src/a.ts': LINE_X });
		R.write('src/b.ts', 'export const b = 2;\n');
		const head = R.commit('more code', ['src/b.ts']);
		const folder = recordFolderName(WRITE_DAY, head);
		const at = join(R.root, RECORDS_DIR, folder);
		mkdirSync(at, { recursive: true });
		expect(refusedBefore("an empty folder of today's record name", R, '--write'), 'empty').toBe(SAYS.folder(folder));
		mkdirSync(join(at, 'sub'));
		expect(refusedBefore("a folder of today's record name holding an empty folder", R, '--write'), 'holding an empty folder').toBe(SAYS.folder(folder));
		rmSync(join(at, 'sub'), { recursive: true });
		excludeRule(R, 'Thumbs.db');
		writeFileSync(join(at, 'Thumbs.db'), 'a system file\n');
		expect([control(R), R.git('status', '--porcelain', '--untracked-files=all')], "6.2a passes an ignored file that is no record's, and git status lists nothing").toEqual([[], '']);
		expect(refusedBefore("a folder of today's record name holding a file a rule ignores", R, '--write'), 'holding a file a rule ignores').toBe(SAYS.folder(folder));
		rmSync(at, { recursive: true });
		excludeRule(R, folder);
		writeFileSync(at, 'a file at the folder\'s place, which a rule ignores\n');
		expect([control(R), R.git('status', '--porcelain', '--untracked-files=all')], 'a file of the name, which a rule ignores: the check green, and git status lists nothing').toEqual([[], '']);
		expect(refusedBefore("a file at today's record folder's place, which a rule ignores", R, '--write'), 'anything at its place').toBe(SAYS.folder(folder));
		rmSync(at);
		clearExcludes(R);
		writeCommitted(R, WRITE_AT);
	});

	it('W6-8 SPARSEREC — a sparse checkout that leaves out the records folder refuses --write before its scan, in the sweep\'s words (it writes its record there, and git add would refuse it), while the check, which reads the records through git, is green; one that leaves out the page too names both, the page\'s in the check\'s words first; the checkout made whole, --write writes, and its output committed is green (Design F §5.1, F:L220-222, L569-570)', () => {
		const { R } = started('sparserec', { 'src/a.ts': LINE_X + LINE_Y });
		R.write('src/a.ts', X_FIXED + LINE_Y);
		R.commit('fix x', ['src/a.ts']);
		R.sparse([`${RECORDS_DIR}/`]);
		expect(control(R), 'the check reads the records through git: green').toEqual([]);
		expect(refusedBefore('the records folder left out', R, '--write'), "the records folder, in the sweep's words").toBe(SAYS.sparseRecords);
		R.sparse([`${RECORDS_DIR}/`, OPERATIONS_PAGE]);
		expect(refusedBefore('the records folder and the page left out', R, '--write'), "both: the page's in the check's words, then the records folder's").toBe([envSparse(OPERATIONS_PAGE), SAYS.sparseRecords].join('; '));
		R.git('sparse-checkout', 'disable');
		writeCommitted(R, WRITE_AT);
	});

	it("FIT-2 IGNORED — a rule that ignores sweep.json (this clone's info/exclude) refuses --write before its scan, naming the file of today's record it would leave out of its commit and the rule, as git check-ignore -v gives it (git add drops an ignored file silently); the rule changed, --write writes, and its output committed is green (Design F §5.1, F:L238-244)", () => {
		const { R } = started('ignored', { 'src/a.ts': LINE_X });
		const folder = recordFolderName(WRITE_DAY, fixedX(R));
		const rule = excludeRule(R, 'sweep.json');
		expect(control(R), 'green: no record file is ignored yet').toEqual([]);
		expect(refusedBefore('a rule that ignores sweep.json', R, '--write'), 'the file, and the rule that ignores it').toBe(SAYS.ignored(`${recordPath(folder, 'sweep.json')} (${rule})`));
		clearExcludes(R);
		writeCommitted(R, WRITE_AT);
	});

	it('W5-3 NEGATION — a negation that puts the record files back (*.json, then !**/sweep-*/*.json, in info/exclude) ignores nothing, and --write runs: git check-ignore exits 1 for the four files, where -v exits 0, naming the negation; its output committed is green, and x stays off (Design F §5.1, F:L241-243)', () => {
		const { R } = started('negation', { 'src/a.ts': LINE_X });
		const folder = recordFolderName(WRITE_DAY, fixedX(R));
		excludeRule(R, '*.json');
		excludeRule(R, '!**/sweep-*/*.json');
		const asked = fourAsked(folder);
		expect([R.tryGit('check-ignore', '--', ...asked).status, R.tryGit('check-ignore', '-v', '--', ...asked).status], 'check-ignore exits 1, where -v exits 0').toEqual([1, 0]);
		writeCommitted(R, WRITE_AT);
		expect(heldNow(R), 'x stays off').toEqual({});
	});

	it("BITS — a scope file with an index bit refuses --write before its scan, each named in git's order with its bits and its way out, since git status no longer lists its edits: assume-unchanged, with an edit git hides; skip-worktree beside it; both on one file, cleared one bit a command (update-index keeps one such flag a call); a file outside the census with a bit is not named; each way out followed, the hidden edit is the one count's, put back; a census that does not parse (one in conflict) names no scope file, and the one count names it, never a crash; put back, --write writes (Design F §5.1, F:L223; the build plan's Q5)", () => {
		const { R } = started('bits', { 'src/a.ts': LINE_X, 'src/b.ts': LINE_Y });
		R.git('update-index', '--assume-unchanged', '--', 'src/a.ts');
		R.write('src/a.ts', `${LINE_X}export const z = 3;\n`);
		expect(R.git('status', '--porcelain', '--untracked-files=all'), 'git status lists no edit of a file assumed unchanged').toBe('');
		expect(refusedBefore('a scope file assumed unchanged, edited', R, '--write'), 'assume-unchanged').toBe(SAYS.bits(SAYS.bit('src/a.ts', ['assume-unchanged'])));
		R.git('update-index', '--skip-worktree', '--', 'src/b.ts');
		R.git('update-index', '--assume-unchanged', '--', 'tsconfig.json');
		expect(refusedBefore('a scope file skip-worktree beside it, and a file outside the census assumed unchanged', R, '--write'), "both scope files, in git's order; tsconfig.json not").toBe(
			SAYS.bits(SAYS.bit('src/a.ts', ['assume-unchanged']), SAYS.bit('src/b.ts', ['skip-worktree']))
		);
		R.git('update-index', '--assume-unchanged', '--', 'src/b.ts');
		expect(R.git('ls-files', '-v', '--', 'src/b.ts'), 'git tags a file with both bits s').toBe('s src/b.ts\n');
		expect(refusedBefore('a scope file with both bits', R, '--write'), 'both bits, each cleared by its own command').toBe(
			SAYS.bits(SAYS.bit('src/a.ts', ['assume-unchanged']), SAYS.bit('src/b.ts', ['assume-unchanged', 'skip-worktree']))
		);
		R.git('update-index', '--no-assume-unchanged', '--', 'src/a.ts');
		R.git('update-index', '--no-assume-unchanged', '--', 'src/b.ts');
		R.git('update-index', '--no-skip-worktree', '--', 'src/b.ts');
		expect(refusedBefore('the bits cleared, the edit seen', R, '--write'), 'the hidden edit, now the one count\'s').toBe(SAYS.uncommitted('src/a.ts'));
		R.git('checkout', 'HEAD', '--', 'src/a.ts');
		R.write(CENSUS_FILE, '<<<<<<< ours\n{}\n=======\n{}\n>>>>>>> theirs\n');
		expect(refusedBefore('a census that does not parse', R, '--write'), 'it names no scope file here, and the one count names it').toBe(SAYS.uncommitted(CENSUS_FILE));
		R.git('checkout', 'HEAD', '--', CENSUS_FILE);
		writeCommitted(R, WRITE_AT);
	});
});

// ── The build's own reds: a census path, no account name (the build plan's Step 14, :991; its §5 table, :1192) ───────

describe("§5.1's refusals the build adds: a census path or scope setting the PATH test refuses, and no account name the redaction can use, the names read once (Design F §5.1, F:L236-237, L246, L476-478, L490-499)", () => {
	it('§5.1 CENSUS PATH — a scope setting that fails the PATH test, the census fresh, refuses --first before its scan, naming the field of run.json the runner would write it into, so that a path the guard would refuse after the scan costs no scan: a test pattern that climbs out of the JPWB root; beside it an analyzer property that does; put right, --first writes (Design F §5.1, F:L236-237, L490-499)', () => {
		const R = jpwbRepo('censuspath');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		R.write(PROPERTIES_FILE, FIXTURE_PROPERTIES.replace(TEST_PATTERN, CLIMBING_PATTERN));
		R.commit('a test pattern that climbs out of the JPWB root', [PROPERTIES_FILE]);
		expect(control(R), 'the check reads no scope setting: green').toEqual([]);
		const pattern = 'census.testFilePattern "../shared/**/*.test.ts"';
		expect(refusedBefore('a test pattern that climbs out', R, '--first'), 'the test pattern').toBe(SAYS.censusPath(pattern));
		R.write(PROPERTIES_FILE, FIXTURE_PROPERTIES.replace(TEST_PATTERN, CLIMBING_PATTERN).replace('tsconfigPaths=tsconfig.json', 'tsconfigPaths=../other/tsconfig.json,tsconfig.json'));
		R.commit('and an analyzer property that climbs out', [PROPERTIES_FILE]);
		expect(refusedBefore('a test pattern and an analyzer property that climb out', R, '--first'), "both, in Design F's order (F:L494-495)").toBe(
			SAYS.censusPath(pattern, 'census.analyzerProperties["sonar.typescript.tsconfigPaths"] "../other/tsconfig.json,tsconfig.json"')
		);
		R.write(PROPERTIES_FILE, FIXTURE_PROPERTIES);
		R.commit('the properties put right', [PROPERTIES_FILE]);
		const o = firstOn(R, seamsAt(R, SWEPT_AT));
		expect(o.report.outcome, `put right, --first writes: ${o.refused}`).toBe('written');
	});

	it("§5.1 CENSUS PATH FIELDS — the PATH test reads each field the sweep can know before its scan, each named by the field of run.json the runner writes it into, in Design F's order (F:L494-495): the census's files (a backslash, a climb), its tsconfigs (a path from the file system's root), the test pattern and each analyzer property's value; a census git gives passes, and so does a list whose later item climbs, each value read whole as the guard reads it (Design F §5.1, F:L236-237, L494-495)", () => {
		const census = censusOf(FIXTURE_PROPERTIES, ['src/a.ts', 'tsconfig.json']);
		expect([census.files, census.tsconfigs, censusPathProblems(census)], "a census git gives: none").toEqual([['src/a.ts'], ['tsconfig.json'], []]);
		const listed = censusOf(FIXTURE_PROPERTIES.replace(TEST_PATTERN, `${TEST_PATTERN},../shared/**/*.test.ts`).replace('tsconfigPaths=tsconfig.json', 'tsconfigPaths=tsconfig.json,../other/tsconfig.json'), ['src/a.ts', 'tsconfig.json']);
		expect(censusPathProblems(listed), 'a later item that climbs: each value read whole, its climb no segment of its own').toEqual([]);
		const odd = censusOf(FIXTURE_PROPERTIES.replace(TEST_PATTERN, CLIMBING_PATTERN).replace('tsconfigPaths=tsconfig.json', 'tsconfigPaths=/abs/tsconfig.json'), ['src/a.ts', 'tsconfig.json']);
		const bad = { ...odd, files: ['src/a.ts', `src${BACKSLASH}b.ts`, 'src/../c.ts'], tsconfigs: ['tsconfig.json', '/abs/tsconfig.json'] };
		expect(censusPathProblems(bad), 'each field, in Design F\'s order (F:L494-495)').toEqual([
			SAYS.censusPath(
				`census.files[] ${JSON.stringify(`src${BACKSLASH}b.ts`)}`,
				'census.files[] "src/../c.ts"',
				'census.tsconfigs[] "/abs/tsconfig.json"',
				'census.testFilePattern "../shared/**/*.test.ts"',
				'census.analyzerProperties["sonar.typescript.tsconfigPaths"] "/abs/tsconfig.json"'
			)
		]);
	});

	it("§5.1 NO NAME — no account name the redaction can use refuses before the scan, in archive-scan's noAccountName words with the way out, at --first and at --write, after --write's engine check (Design F §5.1, F:L246, L476-478; REG-F-545)", () => {
		const R = jpwbRepo('noname');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const none = { names: (): readonly string[] => [] };
		expect(refusedBefore('no account name, at --first', R, '--first', none), '--first').toBe(SAYS.noName);
		const { R: W } = started('nonamewrite', { 'src/a.ts': LINE_X });
		fixedX(W);
		expect(refusedBefore('no account name, at --write', W, '--write', none), '--write').toBe(SAYS.noName);
		expect(refusedBefore('another engine, and no account name', W, '--write', { ...none, engine: () => ({ ...ENGINE, sonarjs: '14.5.0.1' }) }), "--write's engine first").toBe(
			SAYS.engine('sonarjs', ENGINE.sonarjs, '14.5.0.1')
		);
	});

	it("§5.1 NAMES ONCE — the account's names are read once, before the scan, and the redaction and the sweep's own guard use that reading: a names seam that gives another name at each reading is asked once by --first and once by --write, and each record's message holds its line's name redacted by the first reading (Design F §5.1, F:L476-478)", () => {
		const R = jpwbRepo('namesonce');
		R.write('src/a.ts', 'const someone = 1; // @S1\n');
		const code = R.commit('code', ['src/a.ts']);
		let readings = 0;
		const names = (): readonly string[] => (++readings === 1 ? ['someone'] : ['nobody']);
		const first = commandOn(R, ['--first'], seamsAt(R, SWEPT_AT, {}, { names }));
		expect([first.report?.outcome, readings], `--first writes, its names read once: ${first.refused}`).toEqual(['written', 1]);
		const folder = recordFolderName(FIRST_DAY, code);
		expect(recordFile<RunResults>(R, folder, 'results.json')['src/a.ts']?.findings[0]?.message, "the message, its name redacted by the reading").toBe("S1 on 'const <machine path>");
		const { R: W } = started('namesoncewrite', { 'src/a.ts': 'const someone = 1; // @S1\n' });
		W.write('src/b.ts', 'export const b = 2;\n');
		const head = W.commit('more code', ['src/b.ts']);
		readings = 0;
		const write = commandOn(W, ['--write'], seamsAt(W, WRITE_AT, {}, { names }));
		expect([write.report?.outcome, readings], `--write writes, its names read once: ${write.refused}`).toEqual(['written', 1]);
		expect(recordFile<RunResults>(W, recordFolderName(WRITE_DAY, head), 'results.json')['src/a.ts']?.findings[0]?.message, "the message, its name redacted by the reading").toBe("S1 on 'const <machine path>");
	});
});

// ── The rule set, judged before the check (Design F 8.2 §5.1; the lead's ruling, the sponsor's for the runner) ──────

/**
 * A fixture's repository, its code committed, then its rule set as `rules` makes it from the usable one (deleted where
 * it gives none), committed, so that no uncommitted path stands before it: the check green, which reads only a list's
 * keys, the register naming none; and the usable rule set it held.
 */
function withRuleSet(name: string, rules: (usable: string) => string | undefined): { readonly R: JpwbRepo; readonly usable: string } {
	const R = jpwbRepo(name);
	R.write('src/a.ts', LINE_X);
	R.commit('code', ['src/a.ts']);
	const usable = R.read(RULES_FILE) ?? '';
	const text = rules(usable);
	if (text === undefined) {
		R.git('rm', '-q', '--', RULES_FILE);
		R.commitIndex('the rule set deleted');
	} else {
		R.write(RULES_FILE, text);
		R.commit('a rule set the runner cannot use', [RULES_FILE]);
	}
	expect(control(R), "the check reads only a list's keys, and the register names none: green").toEqual([]);
	return { R, usable };
}

describe("§5.1's rule set (Design F 8.2 §5.1): rules.json as the runner reads it, judged before the check by the runner's own judge of its text (runner-core.cjs), and refused in the runner's words, so that no sweep crashes on it or scans with a rule set the runner refuses", () => {
	it("§5.1 RULE SET NOT JSON — a committed rules.json that is not JSON, the check green, refuses --first before its scan, in the runner's words, where the sweep crashed (exit 5) on JSON.parse's SyntaxError; put right, --first writes", () => {
		const { R, usable } = withRuleSet('rulesetjson', () => '{ not json\n');
		expect(refusedBefore('a rule set that is not JSON', R, '--first'), "the runner's words").toBe(SAYS.ruleSet('the rule set is not JSON'));
		R.write(RULES_FILE, usable);
		R.commit('the rule set put back', [RULES_FILE]);
		const o = firstOn(R, seamsAt(R, SWEPT_AT));
		expect(o.report.outcome, `put right, --first writes: ${o.refused}`).toBe('written');
	});

	it("§5.1 RULE SET NUMBER — a committed rules.json whose rules is a number, the check green (it reads a list's keys alone), refuses --first before its scan, in the runner's words, where the sweep crashed (exit 5) on a TypeError", () => {
		const { R } = withRuleSet('rulesetnumber', (usable) => `${JSON.stringify({ ...(JSON.parse(usable) as Record<string, unknown>), rules: 5 }, null, '\t')}\n`);
		expect(refusedBefore('a rule set whose rules is a number', R, '--first'), "the runner's words").toBe(SAYS.ruleSet('rules is empty: a rule set with no rules analyses nothing (J4)'));
	});

	it('§5.1 RULE SET DELETED — rules.json deleted, the deletion committed, the check green, refuses --first before its scan, where the sweep started a scan with no rule set for the runner to read', () => {
		const { R } = withRuleSet('rulesetdeleted', () => undefined);
		expect(refusedBefore('no rule set', R, '--first'), 'the file').toBe(SAYS.noRuleSet);
	});

	it("§5.1 RULE SET BEFORE THE CHECK — a rules.json that is not JSON, and a register entry citing a rule: the check is red in S5's words, which point at the register, since it reads no rule keys; the sweep refuses --first before the check, in the rule set's own words, which name what is at fault (the lead's ruling: the rule set before the check)", () => {
		const R = jpwbRepo('rulesetcheck');
		R.write('src/p.ts', LINE_W);
		setExceptions(R, [pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2027-12-01')]);
		R.commit('code, and a pin citing typescript:S7', ['src/p.ts', REGISTER_FILE]);
		expect(control(R), 'the rule set usable: green').toEqual([]);
		const usable = R.read(RULES_FILE) ?? '';
		R.write(RULES_FILE, '{ not json\n');
		R.commit('a rule set that is not JSON', [RULES_FILE]);
		expect(control(R), "the check, in S5's words, which point at the register").toEqual([`REGISTER: EXC-001: rule typescript:S7 is not in the committed rule set (${RULES_FILE})`]);
		expect(refusedBefore('a rule set that is not JSON, and the check red', R, '--first'), 'the rule set, before the check').toBe(SAYS.ruleSet('the rule set is not JSON'));
		R.write(RULES_FILE, usable);
		R.commit('the rule set put back', [RULES_FILE]);
		expect(control(R), 'put back: green').toEqual([]);
	});
});

// ── Each limb, and the operation's place among them (Design F §5.1, F:L222-244) ──────────────────────────────────────

describe("§5.1's limbs: each operation state, the operation before the one count and the check (the lead's ruling of 2026-11-29 16:29Z), the baseline's rule at --first, the rules named by -v on the ignored paths alone, a rule held only in the index, and git's answers that are neither 0 nor 1 (Design F §5.1, §5.2, F:L222-244, L295-304)", () => {
	it("§5.1 OPERATION — an operation in progress refuses --write before its scan, its state named alone with its own way out (§5.2's), before every refusal after the sparse checkouts (the lead's ruling of 2026-11-29 16:29Z): a merge stopped before its commit, MERGE_HEAD; a rebase stopped by its exec, rebase-merge; a merge or a rebase stopped in conflict, named alone too, though the one count would name each path it holds uncommitted; and a merge stopped before its commit during a bisect names both, the operation first; each ended, --write writes (Design F §5.1, F:L222, L295-304)", () => {
		const { R } = started('operation', { 'src/a.ts': LINE_X });
		R.git('checkout', '-q', '-b', 'side');
		R.write('src/b.ts', 'export const b = 2;\n');
		R.commit('side work', ['src/b.ts']);
		R.git('checkout', '-q', 'main');
		fixedX(R);
		R.git('merge', '-q', '-s', 'ours', '--no-commit', 'side');
		expect(R.git('status', '--porcelain', '--untracked-files=all'), 'the merge holds nothing to commit').toBe('');
		expect(refusedBefore('a merge stopped before its commit', R, '--write'), 'MERGE_HEAD').toBe(SAYS.operation('MERGE_HEAD', 'a merge: commit it'));
		R.git('merge', '--abort');
		expect(R.tryGit('rebase', '-q', '--exec', 'false', 'HEAD~1').status, 'the rebase stops at its exec').not.toBe(0);
		expect(R.git('status', '--porcelain', '--untracked-files=all'), 'the rebase holds nothing to commit').toBe('');
		expect(refusedBefore('a rebase stopped by its exec', R, '--write'), 'rebase-merge').toBe(SAYS.operation('rebase-merge', 'a rebase: `git rebase --continue` or `--abort`'));
		R.git('rebase', '--abort');
		R.git('checkout', '-q', 'side');
		R.write('src/a.ts', 'const x = 2;\n');
		R.commit('side changes x', ['src/a.ts']);
		R.git('checkout', '-q', 'main');
		expect(R.tryGit('merge', '-q', 'side').status, 'the merge stops in conflict').not.toBe(0);
		expect(countedNow(R), "what the one count would name: the census both lines regenerated, the conflicted file, the side's new file").toEqual(['scripts/sonar/scope-census.json', 'src/a.ts', 'src/b.ts']);
		expect(refusedBefore('a merge stopped in conflict', R, '--write'), 'the merge alone, before the one count').toBe(SAYS.operation('MERGE_HEAD', 'a merge: commit it'));
		R.git('merge', '--abort');
		expect(R.tryGit('rebase', '-q', 'side').status, "the rebase onto the side stops in conflict at x's fix").not.toBe(0);
		expect(countedNow(R), 'what the one count would name: the conflicted file').toEqual(['src/a.ts']);
		expect(refusedBefore('a rebase stopped in conflict', R, '--write'), 'the rebase alone, before the one count').toBe(SAYS.operation('rebase-merge', 'a rebase: `git rebase --continue` or `--abort`'));
		R.git('rebase', '--abort');
		R.git('bisect', 'start');
		R.git('merge', '-q', '-s', 'ours', '--no-commit', 'side');
		const port = gitPort(R.root);
		expect([operationInProgress(port)?.name, bisectInProgress(port), R.git('status', '--porcelain', '--untracked-files=all')], 'a merge stopped before its commit during a bisect: MERGE_HEAD and BISECT_LOG, and nothing to commit').toEqual(['MERGE_HEAD', true, '']);
		expect(refusedBefore('a merge stopped before its commit during a bisect', R, '--write'), 'both, the operation first').toBe([SAYS.operation('MERGE_HEAD', 'a merge: commit it'), SAYS.bisect].join('; '));
		R.git('merge', '--abort');
		R.git('bisect', 'reset');
		writeCommitted(R, WRITE_AT);
	});

	it("§5.1 OPERATION BEFORE THE CHECK — a bisect while the check is red is refused as the bisect alone, before the check's red (the lead's ruling of 2026-11-29 16:29Z; the model asks an operation first too): a baseline file and no record, committed, then a bisect started: the bisect; the bisect reset, the check's red (Design F §5.1, F:L222, L230)", () => {
		const R = jpwbRepo('opbefore');
		R.write('src/a.ts', LINE_X);
		R.write(BASELINE_FILE, '{}\n');
		R.commit('code, and a baseline file with no record', ['src/a.ts', BASELINE_FILE]);
		R.git('bisect', 'start');
		const red = 'BEFORE: a baseline file, and no record: delete it (git rm it if HEAD holds it)';
		expect([control(R), bisectInProgress(gitPort(R.root))], 'the check red, during a bisect').toEqual([[red], true]);
		expect(refusedBefore('the check red during a bisect', R, '--first'), "the bisect alone, before the check's red").toBe(SAYS.bisect);
		R.git('bisect', 'reset');
		expect(refusedBefore('the bisect reset', R, '--first'), "then the check's red").toBe(SAYS.checkRed(red));
	});

	it("§5.1 IGNORED BASELINE — at --first the baseline's path is asked too, untracked until the data commit: a rule that ignores it refuses --first before its scan, naming it and the rule; at --write the baseline is tracked and not asked, and the same rule leaves --write to write (Design F §5.1, F:L239-240)", () => {
		const R = jpwbRepo('ignoredbaseline');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const rule = excludeRule(R, 'sonar-engine.baseline.json');
		expect(refusedBefore('a rule that ignores the baseline, at --first', R, '--first'), 'the baseline, and the rule').toBe(SAYS.ignored(`${BASELINE_FILE} (${rule})`));
		const { R: W } = started('ignoredbaselinewrite', { 'src/a.ts': LINE_X });
		fixedX(W);
		excludeRule(W, 'sonar-engine.baseline.json');
		writeCommitted(W, WRITE_AT);
	});

	it("§5.1 IGNORED RULES — the rules are named by git check-ignore -v on the ignored paths alone, each path with its rule in the sweep's order: *.json with run.json put back by a negation names results.json and sweep.json by *.json, and never run.json's negation; a folder rule names all four files (Design F §5.1, F:L238-244)", () => {
		const { R } = started('ignoredrules', { 'src/a.ts': LINE_X });
		const folder = recordFolderName(WRITE_DAY, fixedX(R));
		const json = excludeRule(R, '*.json');
		excludeRule(R, '!**/sweep-*/run.json');
		expect(refusedBefore('*.json, run.json put back', R, '--write'), "the two files *.json ignores, and no negation").toBe(
			SAYS.ignored(`${recordPath(folder, 'results.json')} (${json})`, `${recordPath(folder, 'sweep.json')} (${json})`)
		);
		clearExcludes(R);
		const each = excludeRule(R, 'sweep-*/');
		expect(refusedBefore('a folder rule', R, '--write'), 'all four files, each with the folder rule').toBe(SAYS.ignored(...fourAsked(folder).map((p) => `${p} (${each})`)));
	});

	it("§5.1 IGNORED INDEX — a rule held only in the index (a .gitignore whose file a skip-worktree entry keeps out of the work tree, which git status does not list) refuses --write before its scan, since git check-ignore reads the index's rules when asked without --no-index, naming the rule by the index's file (Design F §5.1, F:L242-244)", () => {
		const { R } = started('ignoredindex', { 'src/a.ts': LINE_X });
		R.write('docs/operations/.gitignore', 'sweep.json\n');
		R.commit('a rule for sweep.json, in a .gitignore of its own', ['docs/operations/.gitignore']);
		R.git('update-index', '--skip-worktree', '--', 'docs/operations/.gitignore');
		rmSync(join(R.root, 'docs', 'operations', '.gitignore'));
		const folder = recordFolderName(WRITE_DAY, fixedX(R));
		expect([R.git('status', '--porcelain', '--untracked-files=all'), control(R)], 'git status lists nothing, and the check is green').toEqual(['', []]);
		expect(refusedBefore('a rule held only in the index', R, '--write'), 'the rule, by the index\'s file').toBe(SAYS.ignored(`${recordPath(folder, 'sweep.json')} (${core.JPWB_PREFIX}docs/operations/.gitignore:1:sweep.json)`));
	});

	it("§5.1 IGNORE ERROR — git check-ignore's answer decides by its status alone: 1, no rule; 0, then -v names the rule; anything else, an error that refuses, naming the status and git's words, never 'none ignored'; and -v unable to answer refuses too (Design F §5.1, §6, F:L241-242, L549-552)", () => {
		const R = jpwbRepo('ignoreerror');
		const real = gitPort(R.root);
		const folder = 'sweep-2026-12-18-abcdef12';
		/** The production port, but git check-ignore's answers, the first call's and then -v's, given by `answers`. */
		const answering = (...answers: GitAnswer[]): GitPort => ({
			...real,
			status: (args, input) => (args[0] === 'check-ignore' ? (answers.shift() ?? { status: 99, out: '', err: 'asked again' }) : real.status(args, input))
		});
		const git128 = { status: 128, out: '', err: 'fatal: not a git repository\n' };
		expect(ignoreRuleProblems(answering({ status: 1, out: '', err: '' }), folder, false), 'exit 1: no rule').toEqual([]);
		expect(ignoreRuleProblems(answering(git128), folder, false), 'exit 128: an error that refuses').toEqual([SAYS.ignoreError(128, 'fatal: not a git repository')]);
		expect(ignoreRuleProblems(answering({ status: null, out: '', err: 'spawn git ENOENT' }), folder, true), 'no exit: an error that refuses').toEqual([SAYS.ignoreError(null, 'spawn git ENOENT')]);
		const sweepJson = recordPath(folder, 'sweep.json');
		expect(ignoreRuleProblems(answering({ status: 0, out: `${sweepJson}\n`, err: '' }, git128), folder, false), '-v unable to answer').toEqual([SAYS.ruleError([sweepJson], 128, 'fatal: not a git repository')]);
		expect(ignoreRuleProblems(answering({ status: 0, out: `${sweepJson}\n`, err: '' }, { status: 0, out: `.git/info/exclude:7:sweep.json\t${sweepJson}\n`, err: '' }), folder, false), 'exit 0, then -v').toEqual([
			SAYS.ignored(`${sweepJson} (.git/info/exclude:7:sweep.json)`)
		]);
	});

	it("§5.1 GIT QUESTIONS — the questions this part's refusals ask git, each argument pinned: the index bits, ls-files -v -z with no pathspec; the records folder's sparse checkout, ls-files -v -z over it; the operation states and BISECT_LOG, each by rev-parse --path-format=absolute --git-path; the ignore rule, check-ignore -- over the four file paths (the baseline's too at --first), with no -v and no --no-index, then -v over the ignored alone (Design F §5.1, §6, F:L222-223, L238-244)", () => {
		const R = jpwbRepo('gitquestions');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const folder = 'sweep-2026-12-18-abcdef12';
		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		const port = recording(gitPort(R.root), asked);
		expect([indexBits(port, new Set(['src/a.ts'])), sparseRefusals(port, [RECORDS_DIR]), operationInProgress(port), bisectInProgress(port), ignoreRuleProblems(port, folder, true)], 'none, on a clean code commit').toEqual([[], [], undefined, false, []]);
		const rule = excludeRule(R, 'sweep.json');
		expect(ignoreRuleProblems(port, folder, false), 'a rule').toEqual([SAYS.ignored(`${recordPath(folder, 'sweep.json')} (${rule})`)]);
		const states = ['MERGE_HEAD', 'SQUASH_MSG', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply', 'sequencer'];
		expect(asked, 'each question, with its wrapper, its arguments and no input').toEqual([
			{ kind: 'bytes', args: ['ls-files', '-v', '-z'], input: '' },
			{ kind: 'bytes', args: ['ls-files', '-v', '-z', '--', RECORDS_DIR], input: '' },
			{ kind: 'out', args: ['rev-parse', '--path-format=absolute', ...states.flatMap((s) => ['--git-path', s])], input: '' },
			{ kind: 'out', args: ['rev-parse', '--path-format=absolute', '--git-path', 'BISECT_LOG'], input: '' },
			{ kind: 'status', args: ['check-ignore', '--', ...fourAsked(folder), BASELINE_FILE], input: '' },
			{ kind: 'status', args: ['check-ignore', '--', ...fourAsked(folder)], input: '' },
			{ kind: 'status', args: ['check-ignore', '-v', '--', recordPath(folder, 'sweep.json')], input: '' }
		]);
	});
});

// ── The order (Design F §5.1, F:L220-257, read as an order) ─────────────────────────────────────────────────────────

describe("§5.1's order, Design F's list read as an order: one checkout holding every refusal at once, each refused before every one after it, then put right in turn, at --first and at --write (Design F §5.1, F:L220-257)", () => {
	it("§5.1 ORDER FIRST — --first, every refusal at once: the records folder left out; a bisect; a scope file assumed unchanged; an untracked file; a folder of today's record name; a test pattern that climbs out; a rule that ignores sweep.json; no account name; the page without its end marker; each refused before every one after it, put right in turn, and --first writes (Design F §5.1, F:L220-257, F:L222 as the lead's ruling of 2026-11-29 16:29Z amends it)", () => {
		const R = jpwbRepo('orderfirst');
		R.write('src/a.ts', LINE_X);
		R.write(PROPERTIES_FILE, FIXTURE_PROPERTIES.replace(TEST_PATTERN, CLIMBING_PATTERN));
		R.write(OPERATIONS_PAGE, FIXTURE_PAGE.replace(`${RECORDS_END}\n`, ''));
		const head = R.commit('code, a test pattern that climbs out, and the page without its end marker', ['src/a.ts', PROPERTIES_FILE, OPERATIONS_PAGE]);
		expect(control(R), 'before any record: green').toEqual([]);
		const folder = recordFolderName(FIRST_DAY, head);
		R.sparse([`${RECORDS_DIR}/`]);
		R.git('update-index', '--assume-unchanged', '--', 'src/a.ts');
		R.write('src/c.ts', 'export const c = 3;\n');
		R.git('bisect', 'start');
		mkdirSync(join(R.root, RECORDS_DIR, folder), { recursive: true });
		const rule = excludeRule(R, 'sweep.json');
		const none = { names: (): readonly string[] => [] };
		const refused = (what: string): string => refusedBefore(what, R, '--first', none);
		expect(refused('every refusal at once'), 'the environment: the records folder left out').toBe(SAYS.sparseRecords);
		R.git('sparse-checkout', 'disable');
		expect(refused('the records folder back'), 'the bisect, alone').toBe(SAYS.bisect);
		R.git('bisect', 'reset');
		expect(refused('the bisect reset'), 'the index bit').toBe(SAYS.bits(SAYS.bit('src/a.ts', ['assume-unchanged'])));
		R.git('update-index', '--no-assume-unchanged', '--', 'src/a.ts');
		expect(refused('the bit cleared'), 'the untracked file').toBe(SAYS.uncommitted('src/c.ts'));
		rmSync(join(R.root, 'src', 'c.ts'));
		expect(refused('the file removed'), "today's folder").toBe(SAYS.folder(folder));
		rmSync(join(R.root, RECORDS_DIR, folder), { recursive: true });
		expect(refused('the folder removed'), 'the test pattern').toBe(SAYS.censusPath('census.testFilePattern "../shared/**/*.test.ts"'));
		R.write(PROPERTIES_FILE, FIXTURE_PROPERTIES);
		const fixed = R.commit('the test pattern put right', [PROPERTIES_FILE]);
		expect(refused('the pattern put right'), 'the ignore rule').toBe(SAYS.ignored(`${recordPath(recordFolderName(FIRST_DAY, fixed), 'sweep.json')} (${rule})`));
		clearExcludes(R);
		expect(refused('the rule taken out'), 'no account name').toBe(SAYS.noName);
		expect(refusedBefore('the names given', R, '--first'), 'the page without its end marker').toBe(SAYS.markers);
		R.write(OPERATIONS_PAGE, FIXTURE_PAGE);
		R.commit('the page put right', [OPERATIONS_PAGE]);
		const o = firstOn(R, seamsAt(R, SWEPT_AT));
		expect(o.report.outcome, `each put right, --first writes: ${o.refused}`).toBe('written');
	});

	it("§5.1 ORDER WRITE — --write, every refusal at once beside a proper record: the records folder left out; a bisect; a scope file assumed unchanged; an untracked file; a folder of today's record name; a test pattern that climbs out; a rule that ignores sweep.json; another engine; no account name; each refused before every one after it, put right in turn, and --write writes (Design F §5.1, F:L220-257, F:L222 as the lead's ruling of 2026-11-29 16:29Z amends it)", () => {
		const { R } = started('orderwrite', { 'src/a.ts': LINE_X });
		R.write('src/a.ts', X_FIXED);
		R.write(PROPERTIES_FILE, FIXTURE_PROPERTIES.replace(TEST_PATTERN, CLIMBING_PATTERN));
		const head = R.commit('fix x, and a test pattern that climbs out', ['src/a.ts', PROPERTIES_FILE]);
		expect(control(R), 'green').toEqual([]);
		const folder = recordFolderName(WRITE_DAY, head);
		R.sparse([`${RECORDS_DIR}/`]);
		R.git('update-index', '--assume-unchanged', '--', 'src/a.ts');
		R.write('src/c.ts', 'export const c = 3;\n');
		R.git('bisect', 'start');
		mkdirSync(join(R.root, RECORDS_DIR, folder), { recursive: true });
		const rule = excludeRule(R, 'sweep.json');
		const other = { names: (): readonly string[] => [], engine: () => ({ ...ENGINE, sonarjs: '14.5.0.1' }) };
		const refused = (what: string, more: SweepSeams = other): string => refusedBefore(what, R, '--write', more);
		expect(refused('every refusal at once'), 'the environment: the records folder left out').toBe(SAYS.sparseRecords);
		R.git('sparse-checkout', 'disable');
		expect(refused('the records folder back'), 'the bisect, alone').toBe(SAYS.bisect);
		R.git('bisect', 'reset');
		expect(refused('the bisect reset'), 'the index bit').toBe(SAYS.bits(SAYS.bit('src/a.ts', ['assume-unchanged'])));
		R.git('update-index', '--no-assume-unchanged', '--', 'src/a.ts');
		expect(refused('the bit cleared'), 'the untracked file').toBe(SAYS.uncommitted('src/c.ts'));
		rmSync(join(R.root, 'src', 'c.ts'));
		expect(refused('the file removed'), "today's folder").toBe(SAYS.folder(folder));
		rmSync(join(R.root, RECORDS_DIR, folder), { recursive: true });
		expect(refused('the folder removed'), 'the test pattern').toBe(SAYS.censusPath('census.testFilePattern "../shared/**/*.test.ts"'));
		R.write(PROPERTIES_FILE, FIXTURE_PROPERTIES);
		const fixed = R.commit('the test pattern put right', [PROPERTIES_FILE]);
		expect(refused('the pattern put right'), 'the ignore rule').toBe(SAYS.ignored(`${recordPath(recordFolderName(WRITE_DAY, fixed), 'sweep.json')} (${rule})`));
		clearExcludes(R);
		expect(refused('the rule taken out'), 'the engine').toBe(SAYS.engine('sonarjs', ENGINE.sonarjs, '14.5.0.1'));
		expect(refused('the engine the approved record\'s', { names: other.names }), 'no account name').toBe(SAYS.noName);
		writeCommitted(R, WRITE_AT);
	});
});

// ── The lead's ruling of 2026-11-29 16:29Z: an operation or a bisect first, named alone (Design F §5.1, F:L222) ───────

describe("the lead's ruling of 2026-11-29 16:29Z: an operation or a bisect in progress is refused right after §6's environment and the sparse checkouts, named alone, before the index bits, the one count and the check, by the sweep and by the monthly step alike, whose outputs never say git checkout HEAD -- then (Design F §5.1, F:L222)", () => {
	for (const s of STOPPED) {
		it(`§5.1 OPERATION FIRST ${s.tag} — ${s.what} (${s.state}) refuses --write and --first before their scan with the operation alone, its own way out named (§5.2's), though the one count would name the conflicted file: the whole refusal, and no output of either holds git checkout HEAD --, which would drop the change the ${s.tag.toLowerCase()} applies; ended, each writes (Design F §5.1, F:L222; the lead's ruling of 2026-11-29 16:29Z)`, () => {
			const { R } = started(`opfirst${s.tag.toLowerCase()}`, { 'src/a.ts': LINE_X });
			twoLines(R);
			const F = jpwbRepo(`opfirstf${s.tag.toLowerCase()}`);
			F.write('src/a.ts', LINE_X);
			F.commit('code', ['src/a.ts']);
			twoLines(F);
			const reason = SAYS.operation(s.state, s.way);
			for (const [X, mode] of [
				[R, '--write'],
				[F, '--first']
			] as const) {
				stopOn(X, s);
				expect(refusedAlone(`${s.what}, at ${mode}`, X, mode, reason), `${s.what}, at ${mode}: no output holds ${DROPS_THE_CHANGE}`).not.toContain(DROPS_THE_CHANGE);
				X.git(...s.end);
			}
			writeCommitted(R, WRITE_AT);
			const o = firstOn(F, seamsAt(F, SWEPT_AT));
			expect(o.report.outcome, `ended, --first writes: ${o.refused}`).toBe('written');
		});
	}

	it("W7-9 MONTHLY — the monthly step, due, by its own reading of the checkout (stepOn's, through git), refuses before its count of uncommitted paths and never starts the sweep, at a rebase, a merge and a cherry-pick each stopped on a conflict and at a bisect beside an untracked file, each named alone in the sweep's own words, its way out with it, and no output of it holds git checkout HEAD --; each ended, it starts the sweep (Design F §5.1, F:L222; the lead's ruling of 2026-11-29 16:29Z, its point 4; the build plan's Step 15)", () => {
		const { R } = started('monthlyop', { 'src/a.ts': LINE_X });
		twoLines(R);
		for (const s of STOPPED) {
			stopOn(R, s);
			const ran = monthlyOn(R);
			expect(ran, `${s.what}: the operation alone, and no sweep started`).toEqual({ lines: [`${MONTHLY_NOT_RUN}${SAYS.operation(s.state, s.way)}\n`], swept: [] });
			expect(ran.lines.join(''), `${s.what}: no output holds ${DROPS_THE_CHANGE}`).not.toContain(DROPS_THE_CHANGE);
			R.git(...s.end);
		}
		R.write('src/c.ts', 'export const c = 3;\n');
		R.git('bisect', 'start');
		expect([bisectInProgress(gitPort(R.root)), countedNow(R)], 'a bisect, beside an untracked file the one count would name').toEqual([true, ['src/c.ts']]);
		expect(monthlyOn(R), 'the bisect alone, and no sweep started').toEqual({ lines: [`${MONTHLY_NOT_RUN}${SAYS.bisect}\n`], swept: [] });
		R.git('bisect', 'reset');
		rmSync(join(R.root, 'src', 'c.ts'));
		const ended = monthlyOn(R, { engineProblem: () => undefined });
		expect(ended.swept.map((args) => args.slice(0, 3)), `each ended, the engine here: the sweep started once: ${ended.lines.join('')}`).toEqual([['run', 'sonar:sweep', '--write']]);
	});

	it("§5.1 OPERATION AFTER THE ENVIRONMENT — §6's environment comes before the operation, alone and first: a repository with a grafts file and a merge stopped on a conflict refuses --write before its scan with the environment alone; the grafts file removed, the merge alone (Design F §5.1, F:L220-222; the lead's ruling of 2026-11-29 16:29Z, its point 1)", () => {
		const { R } = started('opafterenv', { 'src/a.ts': LINE_X });
		twoLines(R);
		const merge = STOPPED.find((s) => s.state === 'MERGE_HEAD') as Stopped;
		stopOn(R, merge);
		const grafts = R.git('rev-parse', '--path-format=absolute', '--git-path', 'info/grafts').trim();
		writeFileSync(grafts, '');
		refusedAlone('a grafts file, and a merge stopped on a conflict', R, '--write', ENV_GRAFTS);
		rmSync(grafts);
		refusedAlone('the grafts file removed', R, '--write', SAYS.operation(merge.state, merge.way));
		R.git(...merge.end);
	});

	it("§5.1 OPERATION CONTROL — with no operation or bisect in progress, an uncommitted path is refused as it was before the ruling: by --write and by --first before their scan, in the one count's words, its way out git checkout HEAD -- <it> with it; and by the monthly step, due, before it starts the sweep, in its own count's words (Design F §5.1, F:L222-229; the lead's ruling of 2026-11-29 16:29Z, its point 5)", () => {
		/** `X` refused at `mode` by its uncommitted src/a.ts alone, in the one count's words, with no operation or bisect in progress. */
		const asBefore = (X: JpwbRepo, mode: '--first' | '--write'): void => {
			const port = gitPort(X.root);
			expect([operationInProgress(port), bisectInProgress(port), countedNow(X)], `at ${mode}: no operation, no bisect, and the one count names src/a.ts`).toEqual([undefined, false, ['src/a.ts']]);
			expect(refusedAlone(`an uncommitted path, at ${mode}`, X, mode, SAYS.uncommitted('src/a.ts')), `at ${mode}: the one count's way out, as before`).toContain(`${DROPS_THE_CHANGE} src/a.ts`);
		};
		// --first first, on a checkout with no record, so that a sweep refusing with no operation in progress meets this check
		// before any fixture's own first sweep (a started base's) does.
		const F = jpwbRepo('opcontrolf');
		F.write('src/a.ts', LINE_X);
		F.commit('code', ['src/a.ts']);
		F.write('src/a.ts', 'const x = 2;\n');
		asBefore(F, '--first');
		const { R } = started('opcontrol', { 'src/a.ts': LINE_X });
		R.write('src/a.ts', 'const x = 2;\n');
		asBefore(R, '--write');
		expect(monthlyOn(R), "the monthly step, due: its own count's words, and no sweep started").toEqual({ lines: [`${MONTHLY_NOT_RUN}the tree has 1 uncommitted path(s), and a sweep's record names a commit\n`], swept: [] });
	});
});

// ── The fixtures and a user's ignore file (carry-later 126 (f), 130 (d)) ────────────────────────────────────────────

describe("the fixtures and a user's ignore file: no user's default ignore file reaches a fixture's git, its own or the tooling's, so that every sweep's ignore check here reads the fixture's rules alone (Design F §5.1, F:L238-244; the build plan's §3, §7 B7)", () => {
	it("§5.1 FIXTURE EXCLUDES — under a user's default ignore file (git/ignore under XDG_CONFIG_HOME) that ignores sweep.json and every .json, a fixture made fresh and a clone of it: git check-ignore of a record's sweep.json exits 1 in the fixture's own git and in the tooling's, in each, and --first writes in each (Design F §5.1, F:L238-244; JpwbRepo version 6)", () => {
		const home = scratchPath('userexcludes');
		mkdirSync(join(home, 'git'), { recursive: true });
		writeFileSync(join(home, 'git', 'ignore'), 'sweep.json\n*.json\n');
		const envs = [FIXTURE_ENV, process.env];
		const was = envs.map((env) => env.XDG_CONFIG_HOME);
		for (const env of envs) env.XDG_CONFIG_HOME = home;
		try {
			const R = noThrow("a fixture made fresh under the user's ignore file", () => new JpwbRepo('fixtureexcludes'));
			R.write('src/a.ts', LINE_X);
			R.commit('code', ['src/a.ts']);
			const C = noThrow('its clone', () => R.clone('fixtureexcludesc'));
			const asked = ['check-ignore', '--', recordPath('sweep-2026-11-18-abcdef12', 'sweep.json')];
			expect([R.tryGit(...asked).status, C.tryGit(...asked).status, gitStatus(R.root, asked).status, gitStatus(C.root, asked).status], "the fixture's own git and the tooling's, in each: no rule").toEqual([1, 1, 1, 1]);
			for (const [what, X] of [['the fixture', R], ['its clone', C]] as const) {
				const o = firstOn(X, seamsAt(X, SWEPT_AT));
				expect(o.report.outcome, `${what}: --first writes: ${o.refused}`).toBe('written');
			}
		} finally {
			for (const [i, env] of envs.entries()) {
				const v = was[i];
				if (v === undefined) delete env.XDG_CONFIG_HOME;
				else env.XDG_CONFIG_HOME = v;
			}
		}
	});
});
