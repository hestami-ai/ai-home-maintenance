/**
 * Clause 9, THE RUN FOLDER (JAN-SONARCM S4; Design F §6.9, F:L740-745, L756-760; the lead's condition on (o),
 * 2026-11-21; the build plan's Step 13, its part c): git ignores the runner's run folder, `.sonar-remediation/` under
 * the JPWB root (`git check-ignore -q --no-index` of a path inside it, and, by Design F 8.3, of a runner-shaped path,
 * sweeps/x/run.json, through the status wrapper), git lists no path under it, in any case of its name, as untracked and
 * not ignored (8.3, Appendix K's 2: what git add -A would stage), and no path under it
 * is in the index, in HEAD's tree or in a commit of HEAD's history (`git rev-list --full-history HEAD`), so the record
 * stays the only committed form of the server's texts. Its red names the missing rule, or each path and where it is
 * held, with the part of F's way out each place needs. The build plan's four planned reds, `(o) RULE`, `(o) INDEX`,
 * `(o) HEAD` and `(o) HISTORY`, each red alone and each way out followed to green; the build's own reds, each seen red
 * first under a stub that said nothing: the rule by git's behaviour, the path asked held by the index, an answer git
 * cannot give, a merge in progress and one in conflict, a line merged with `-s ours`, another line, every place a path
 * can be held, the questions asked, clause 9's place in the CONTROL; and two guards that assert green, which the stub
 * passed, each seen red under a mutant that drops a pathspec: paths beside the folder, and clause 9 on the real tree.
 * The model has no clause 9 (it came after the model). One of the records tests' area files (the build plan's Q2, as
 * part 7c measured it: from Step 8 each step's scenarios go into a file of their own); the fixtures are
 * `verif/sonar-records-fixture.ts`'s, shared, and clause 9's words are spelled out here, never imported.
 *
 * A user's default ignore file (git/ignore under XDG_CONFIG_HOME, or under .config in the home folder) reaches the
 * tooling's check-ignore in a fixture, as it reaches the real tree's: so each test that wants the rule's red sets the
 * fixture repository's own core.excludesFile to the fixtures' empty file first (`noUserExcludes`), and a line there
 * cannot hold the folder for it. Each list the check gives is asserted whole, each red with its own way out, never a
 * part of it.
 */

import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { OPERATIONS_PAGE, RECORDS_DIR } from '../scripts/sonar/baseline.js';
import { runFolderProblems } from '../scripts/sonar/baseline-history.js';
import { answeringOnce, gitPort, gitStatus, type GitAnswer, type GitPort } from '../scripts/sonar/census.js';
import {
	ATTRIBUTES_FILE,
	control,
	CYCLE6,
	dataCommitted,
	ENV_GRAFTS,
	envSparse,
	GUARD_SAYS,
	JpwbRepo,
	jpwbRepo,
	NO_USER_CONFIG,
	noThrow,
	NUL,
	readErrorOf,
	recording,
	scratchPath,
	short,
	STRAY_SAYS
} from './sonar-records-fixture.js';

const load = createRequire(import.meta.url);
/** runner-core.cjs, as the tests load it: the JPWB root's place below the repository's top, never re-typed. */
const core = load('../scripts/sonar/runner-core.cjs') as typeof import('../scripts/sonar/runner-core.cjs');

/** The real checkout's JPWB root. */
const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** A sample machine path from its parts: a drive, then each part, joined by `/`, so that none is written here. */
const fwd = (drive: string, ...parts: string[]): string => [`${drive}:`, ...parts].join('/');

/** The runner's run folder, from the JPWB root, as clause 9's reds name it (Design F §5.5, §6.9). */
const RUN = '.sonar-remediation';
/** The path inside it whose rules clause 9 asks git (F:L740-741: "a path inside it"), spelled out here. */
const PROBE = `${RUN}/x`;
/** A file the runner writes in a sweep's run folder (`.sonar-remediation/sweeps/<run>/`, Design F §3, §5.2), and the server's text it holds. */
const RUN_JSON = `${RUN}/sweeps/2026-11-18T09-00-00-000Z/run.json`;
const SERVER_TEXT = '{"said": "the server\'s words, as it gave them"}\n';

/** Clause 9's question of the rule, as its red names it (F:L740-741; the build plan's Step 13, :958). */
const RULE_ASKED = `git check-ignore -q --no-index -- ${PROBE}`;
/** A path shaped like the runner's own, sweeps/<x>/run.json under the run folder, whose rules clause 9 asks git too (Design F 8.3 §6.9, Appendix K's 2), spelled out here. */
const RUNNER_PROBE = `${RUN}/sweeps/x/run.json`;
/** Clause 9's question of the runner-shaped path, as its red names it (Design F 8.3 §6.9). */
const RUNNER_ASKED = `git check-ignore -q --no-index -- ${RUNNER_PROBE}`;
/** Clause 9's question of the paths under the run folder, in any case of its name, that git lists as untracked and not ignored (what git add -A stages: Design F 8.3 §6.9), as its red names it. */
const LISTED_ASKED = `git ls-files -z --others --exclude-standard -- :(icase)${RUN}`;
/** Clause 9's way out where git does not ignore a path under the run folder (Design F 8.3, §6's ways out for 9). */
const RULE_WAY = `put ${RUN}/ back in the JPWB root's .gitignore, or remove or narrow the rules that put its paths back`;
/** Where a listed path is held: untracked, and the question that lists it (Design F 8.3 §6.9: "for each listed path, the question that lists it"). */
const LISTED_PLACE = `untracked and not ignored (${LISTED_ASKED} lists it: git add -A would stage it)`;
/** Clause 9's way out for a path a commit of HEAD's history holds (F:L756-760): clause 3's way out, its commit taken out, on the sponsor's word each time for the origin (F:L709-713), then, once a line has merged it, a ruling and a package. */
const HISTORY_WAY =
	"while no line has merged it, take its commit out of this branch's history (the last commit: git reset --keep HEAD~1), and, on the sponsor's word each time (a deletion on the origin is an outward act), delete any remote branch that holds it (git push <remote> --delete <branch>, then git fetch --prune), so that no line merges it later; once a line has merged it, no command clears this: a ruling, then a package";
/** The commits of HEAD's history a red names, each by its 8 digits, in rev-list's order. */
const named = (commits: readonly string[]): string => commits.map(short).join(', ');
/**
 * Clause 9's reds (Design F §6.9, F:L744-745, L756-760; 8.3, Appendix K's 2), spelled out here, never imported: the
 * rule's, git not ignoring the run folder, naming each question asked that exits 1 (a path inside it, then the
 * runner-shaped path), its way out the rule put back or the rules that put its paths back removed or narrowed; and a
 * path's, by where it is held, each with the part of F's way out that place needs: what git lists as untracked and not
 * ignored, the rule's way out, or, where its folder is named in another case, which the rule does not match, the folder
 * renamed (a departure 8.3 does not name, named in order (4)'s G3 record), then, if git still lists it, the rule's way
 * out (order (4)'s G6, finding A-2: rules that put its paths back stay); what the index holds, `git rm -r --cached`;
 * what a commit of HEAD's history holds, the commit taken out; HEAD's tree, which only a commit of its history can give,
 * adding no way of its own.
 */
const RUN_SAYS = {
	rule: `RUN FOLDER: git does not ignore the runner's run folder, ${RUN}/ (${RULE_ASKED} exits 1; ${RUNNER_ASKED} exits 1): ${RULE_WAY}`,
	ruleFor: (asked: readonly string[]): string => `RUN FOLDER: git does not ignore the runner's run folder, ${RUN}/ (${asked.map((q) => `${q} exits 1`).join('; ')}): ${RULE_WAY}`,
	listed: (path: string): string => `RUN FOLDER: ${path}, under the runner's run folder, is ${LISTED_PLACE}: ${RULE_WAY}`,
	listedOtherCase: (path: string): string =>
		`RUN FOLDER: ${path}, under the runner's run folder, is ${LISTED_PLACE}: its folder is named in another case, which the rule does not match: rename it ${RUN}; if git then still lists it, ${RULE_WAY}`,
	listedAndHistory: (path: string, commits: readonly string[]): string =>
		`RUN FOLDER: ${path}, under the runner's run folder, is ${LISTED_PLACE} and in HEAD's history (${named(commits)}): ${RULE_WAY}; ${HISTORY_WAY}`,
	listedTreeAndHistory: (path: string, commits: readonly string[]): string =>
		`RUN FOLDER: ${path}, under the runner's run folder, is ${LISTED_PLACE}, in HEAD's tree and in HEAD's history (${named(commits)}): ${RULE_WAY}; ${HISTORY_WAY}`,
	index: (path: string): string => `RUN FOLDER: ${path}, under the runner's run folder, is in the index: git rm -r --cached -- ${path}`,
	committed: (path: string, commits: readonly string[]): string =>
		`RUN FOLDER: ${path}, under the runner's run folder, is in the index, in HEAD's tree and in HEAD's history (${named(commits)}): git rm -r --cached -- ${path}; ${HISTORY_WAY}`,
	tree: (path: string, commits: readonly string[]): string => `RUN FOLDER: ${path}, under the runner's run folder, is in HEAD's tree and in HEAD's history (${named(commits)}): ${HISTORY_WAY}`,
	indexAndHistory: (path: string, commits: readonly string[]): string =>
		`RUN FOLDER: ${path}, under the runner's run folder, is in the index and in HEAD's history (${named(commits)}): git rm -r --cached -- ${path}; ${HISTORY_WAY}`,
	history: (path: string, commits: readonly string[]): string => `RUN FOLDER: ${path}, under the runner's run folder, is in HEAD's history (${named(commits)}): ${HISTORY_WAY}`
} as const;

/** The fixture repository's own core.excludesFile set to the fixtures' empty file, so that no user's ignore file (git/ignore under XDG_CONFIG_HOME, or the one core.excludesFile names) holds the run folder for the tooling's check-ignore in it. */
function noUserExcludes(R: JpwbRepo): void {
	R.git('config', 'core.excludesFile', NO_USER_CONFIG);
}

/** `path` written with `text` and added with `git add -f`, past the rule that ignores it. */
function addForced(R: JpwbRepo, path: string, text = SERVER_TEXT): void {
	R.write(path, text);
	R.git('add', '-f', '--', path);
}

/** This clone's info/exclude, holding `text` after what it held (`git rev-parse --path-format=absolute --git-path`), which no commit holds. */
function infoExclude(R: JpwbRepo, text: string): void {
	const path = R.git('rev-parse', '--path-format=absolute', '--git-path', 'info/exclude').trim();
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, text, { flag: 'a' });
}

/** A line appended to the JPWB root's .gitattributes in the work tree. */
function appendAttribute(R: JpwbRepo, line: string): void {
	R.write(ATTRIBUTES_FILE, `${R.read(ATTRIBUTES_FILE) ?? ''}${line}\n`);
}

// ── The build plan's four planned reds (Step 13, :965; §5's row, :1191) ─────────────────────────────────────────────

describe("Clause 9's four planned reds: the rule missing, a path in the index, one committed, and one HEAD's history alone holds, each red alone, with its own way out, followed to green (Design F §6.9, F:L740-745, L756-760; the lead's condition on (o))", () => {
	it("(o) RULE — the JPWB root's .gitignore without its .sonar-remediation/ line, in the work tree and once committed: red alone, naming the rule git lacks, its way out the rule put back in the JPWB root's .gitignore, followed to green (Design F §6.9, F:L740-741, L744-745, L756)", () => {
		const R = jpwbRepo('orule');
		noUserExcludes(R);
		expect(noThrow("the code commit's tree: the CONTROL throws nothing", () => control(R)), "the code commit's tree: the rule there, green").toEqual([]);
		R.write('.gitignore', '');
		expect(noThrow('the line taken out of the work tree: the CONTROL throws nothing', () => control(R)), 'the line taken out of the work tree').toEqual([RUN_SAYS.rule]);
		R.commit('the run folder no longer ignored', ['.gitignore']);
		expect(noThrow('and committed: the CONTROL throws nothing', () => control(R)), 'and committed').toEqual([RUN_SAYS.rule]);
		R.write('.gitignore', `${RUN}/\n`);
		expect(noThrow('the rule put back: the CONTROL throws nothing', () => control(R)), "the rule put back in the JPWB root's .gitignore: green").toEqual([]);
	});

	it("(o) INDEX — a file of a sweep's run folder under it added with git add -f, not committed: red alone, naming the path and the index, its way out git rm -r --cached, followed to green, the file kept in the work tree, ignored (Design F §6.9, F:L741-742, L744-745, L756-757)", () => {
		const R = jpwbRepo('oindex');
		addForced(R, RUN_JSON);
		expect(control(R), 'a path under the run folder in the index').toEqual([RUN_SAYS.index(RUN_JSON)]);
		R.git('rm', '-r', '-q', '--cached', '--', RUN_JSON);
		expect([control(R), R.read(RUN_JSON)], 'git rm -r --cached: green, the file kept').toEqual([[], SERVER_TEXT]);
	});

	it("(o) HEAD — a file under the run folder added with git add -f and committed: red alone, naming the path, the index, HEAD's tree and the commit that holds it, its way out git rm -r --cached and that commit taken out of this branch's history; git rm -r --cached leaves HEAD's tree and the commit, named with the commit's way out alone; the commit, the last one, taken out (git reset --keep HEAD~1) is green, the file kept in the work tree (Design F §6.9, F:L741-745, L756-758)", () => {
		const R = jpwbRepo('ohead');
		addForced(R, RUN_JSON);
		const c = R.commitIndex('a run folder file committed');
		expect(control(R), 'a path under the run folder committed').toEqual([RUN_SAYS.committed(RUN_JSON, [c])]);
		R.git('rm', '-r', '-q', '--cached', '--', RUN_JSON);
		expect(control(R), "git rm -r --cached: HEAD's tree and its commit still hold it").toEqual([RUN_SAYS.tree(RUN_JSON, [c])]);
		R.git('reset', '-q', '--keep', 'HEAD~1');
		expect([control(R), R.read(RUN_JSON)], "its commit taken out of this branch's history: green, the file kept").toEqual([[], SERVER_TEXT]);
	});

	it("(o) HISTORY — a file under the run folder committed, then removed with git rm --cached and that committed, so that HEAD's history alone holds it: red alone, naming the path and the commit that holds it, not the removal, which holds none, its way out that commit taken out of this branch's history, followed to green (Design F §6.9, F:L742-745, L757-760)", () => {
		const R = jpwbRepo('ohistory');
		const base = R.head();
		addForced(R, RUN_JSON);
		const c = R.commitIndex('a run folder file committed');
		R.git('rm', '-r', '-q', '--cached', '--', RUN_JSON);
		const removal = R.commitIndex('removed from the index, and that committed');
		expect(
			[R.git('ls-files', '--', RUN), R.git('ls-tree', '-r', '--name-only', 'HEAD', '--', RUN), R.git('rev-list', '--full-history', 'HEAD', '--', RUN)],
			"the index and HEAD's tree hold nothing under it; rev-list lists the removal and the commit"
		).toEqual(['', '', `${removal}\n${c}\n`]);
		expect(control(R), "HEAD's history alone holds it").toEqual([RUN_SAYS.history(RUN_JSON, [c])]);
		R.git('reset', '-q', '--keep', base);
		expect(control(R), "its commit taken out of this branch's history: green").toEqual([]);
	});
});

// ── The build's own reds: the rule, the index, git's answers, operations, the lines, the paths, the questions, the place ──

describe("Clause 9 in the CONTROL: the rule by git's behaviour, each place a path under the run folder can be held, the questions it asks git, and its place in the CONTROL, each red with F's way out (Design F §6.9, F:L740-745, L756-760)", () => {
	it("§6.9 RUN FOLDER RULES — clause 9 reads git's rules by their behaviour, a path inside the run folder asked: a rule that ignores part of it (its sweeps/ alone), or the rule then the folder put back by a negation, is red, the rule's red alone; the rule written without its slash, the rule then the asked path put back (a file whose folder is ignored cannot be), and the rule held only in this clone's info/exclude, in a user's core.excludesFile, or in the repository top's .gitignore by the JPWB root's path, each holds it, since git check-ignore reads them all (Design F §6.9, F:L740-741)", () => {
		const reds: readonly (readonly [string, string])[] = [
			[`${RUN}/sweeps/\n`, RUN_SAYS.ruleFor([RULE_ASKED])],
			[`${RUN}/\n!${RUN}/\n`, RUN_SAYS.rule]
		];
		for (const [rules, red] of reds) {
			const R = jpwbRepo('orulesred');
			noUserExcludes(R);
			R.write('.gitignore', rules);
			expect(control(R), `${JSON.stringify(rules)}: each question asked that exits 1 named (Design F 8.3)`).toEqual([red]);
		}
		const greens: readonly string[] = [`${RUN}\n`, `${RUN}/\n!${PROBE}\n`];
		for (const rules of greens) {
			const R = jpwbRepo('orulesgreen');
			noUserExcludes(R);
			R.write('.gitignore', rules);
			expect(control(R), JSON.stringify(rules)).toEqual([]);
		}
		const I = jpwbRepo('orulesinfo');
		noUserExcludes(I);
		I.write('.gitignore', '');
		infoExclude(I, `${RUN}/\n`);
		expect(control(I), "this clone's info/exclude alone").toEqual([]);
		const U = jpwbRepo('orulesuser');
		const file = scratchPath('orules-user-ignore');
		writeFileSync(file, `${RUN}/\n`);
		U.git('config', 'core.excludesFile', file);
		U.write('.gitignore', '');
		expect(control(U), "a user's core.excludesFile alone").toEqual([]);
		const T = jpwbRepo('orulestop');
		noUserExcludes(T);
		T.write('.gitignore', '');
		writeFileSync(join(T.top, '.gitignore'), `${core.JPWB_PREFIX}${RUN}/\n`);
		expect(control(T), "the repository top's .gitignore, by the JPWB root's path").toEqual([]);
	});

	it("F-R5-2 RUN FOLDER BUT SWEEPS — the rule written in git's everything-but-one-folder form ('.sonar-remediation/*', then '!.sonar-remediation/sweeps/'): git ignores the path inside the folder, but not the runner-shaped one, nor a file the runner writes under sweeps/, which git lists as untracked and not ignored (what git add -A stages); red twice: the rule's, naming the runner-shaped question alone, and the file's, naming the question that lists it, each with 8.3's way out (Design F 8.3 §6.9 and §6's ways out, Appendix K's 2; the lead's condition (o))", () => {
		const R = jpwbRepo('orulesbutsweeps');
		noUserExcludes(R);
		R.write('.gitignore', `${RUN}/*\n!${RUN}/sweeps/\n`);
		R.write(RUN_JSON, SERVER_TEXT);
		expect(
			[
				R.tryGit('check-ignore', '-q', '--no-index', '--', PROBE).status,
				R.tryGit('check-ignore', '-q', '--no-index', '--', RUNNER_PROBE).status,
				R.git('ls-files', '--others', '--exclude-standard', '--', RUN)
			],
			"git ignores the path inside, not the runner-shaped one, and lists the runner's file as untracked, not ignored"
		).toEqual([0, 1, `${RUN_JSON}\n`]);
		expect(control(R), "the runner-shaped question's red, then the runner's file's").toEqual([RUN_SAYS.ruleFor([RUNNER_ASKED]), RUN_SAYS.listed(RUN_JSON)]);
	});

	it("§6.9 RUN FOLDER NO INDEX — the very path clause 9 asks git whether it ignores, added with git add -f: the rule still holds, since git check-ignore --no-index reads the rules alone, where without it git takes a path the index holds as not ignored; and the index's red is alone (Design F §6.9, F:L740-742)", () => {
		const R = jpwbRepo('onoindex');
		addForced(R, PROBE);
		expect([R.tryGit('check-ignore', '-q', '--', PROBE).status, R.tryGit('check-ignore', '-q', '--no-index', '--', PROBE).status], 'git check-ignore: 1 without --no-index, 0 with it').toEqual([1, 0]);
		expect(control(R), "the index's red alone").toEqual([RUN_SAYS.index(PROBE)]);
	});

	it("§6.9 RUN FOLDER ERROR — git check-ignore answering anything but 0 or 1 is an error naming the question and what git said, never a red or a green, in clause 9 and so in the CONTROL: exit 128, exit 2, and a git that ran to no exit (Design F §6, F:L549-552; the build plan's Step 13, :958)", () => {
		const R = jpwbRepo('oerror');
		const port = gitPort(R.root);
		const failing = (answer: GitAnswer): GitPort => ({ ...port, status: (args, input) => (args[0] === 'check-ignore' ? answer : port.status(args, input)) });
		expect(readErrorOf(() => runFolderProblems(failing({ status: 128, out: '', err: 'fatal: a fault\n' }))), 'exit 128').toEqual({ readError: false, message: `${RULE_ASKED} cannot answer: it exited 128: fatal: a fault` });
		expect(readErrorOf(() => runFolderProblems(failing({ status: null, out: '', err: 'spawn failed' }))), 'no exit').toEqual({ readError: false, message: `${RULE_ASKED} cannot answer: it exited null: spawn failed` });
		expect(readErrorOf(() => control(R, failing({ status: 2, out: '', err: 'fatal: another\n' }))), 'the CONTROL: the error, never a verdict').toEqual({
			readError: false,
			message: `${RULE_ASKED} cannot answer: it exited 2: fatal: another`
		});
	});

	it("§6.9 RUN FOLDER OPERATION — while a merge is in progress that brings a file under the run folder from the other line, staged by the merge: red at once, the index alone holding it, with its own way out, 2a silent while the record globs, the baseline and the page hold no change; the merge committed, the merge and the other line's commit hold it too; and a merge whose other line also edits the page's prose: 2a names the merge alone first, with its own way out, then clause 9's red with its own (Design F §6.2a, §6.9, F:L619-623, L747, L756-760)", () => {
		const R = jpwbRepo('runop');
		const base = R.head();
		R.git('checkout', '-q', '-b', 'side');
		addForced(R, RUN_JSON);
		const side = R.commitIndex('side: a run folder file committed');
		R.git('checkout', '-q', 'main');
		R.write('src/b.ts', 'export const b = 1;\n');
		R.commit('main: other work', ['src/b.ts']);
		R.git('merge', '-q', '--no-commit', '--no-ff', 'side');
		expect(control(R), 'the merge in progress, the record globs, the baseline and the page unchanged').toEqual([RUN_SAYS.index(RUN_JSON)]);
		const merge = R.commitIndex('the merge committed');
		expect(control(R), "the merge committed: the merge and the other line's commit hold it").toEqual([RUN_SAYS.committed(RUN_JSON, [merge, side])]);

		const P = jpwbRepo('runopprose');
		P.git('checkout', '-q', '-b', 'prose', base);
		addForced(P, RUN_JSON);
		P.write(OPERATIONS_PAGE, (P.read(OPERATIONS_PAGE) ?? '').replace('Prose the page keeps.', 'Prose the page keeps, and more.'));
		P.git('add', '--', OPERATIONS_PAGE);
		P.commitIndex("prose: a run folder file, and the page's prose");
		P.git('checkout', '-q', 'main');
		P.write('src/b.ts', 'export const b = 1;\n');
		P.commit('main: other work', ['src/b.ts']);
		P.git('merge', '-q', '--no-commit', '--no-ff', 'prose');
		expect(control(P), "the merge in progress, the page changed: 2a's operation red first, then clause 9's").toEqual([STRAY_SAYS.operation('MERGE_HEAD', 'a merge: commit it'), RUN_SAYS.index(RUN_JSON)]);
	});

	it("§6.9 RUN FOLDER CONFLICT — a merge stopped in conflict over a file under the run folder that each line committed its own way: git's index lists the path once a stage, and clause 9 names it once, with the index, HEAD's tree and this line's commit; 2a silent while the record globs, the baseline and the page hold no change (Design F §6.9, F:L742-745, L747)", () => {
		const R = jpwbRepo('runconflict');
		R.git('checkout', '-q', '-b', 'one');
		addForced(R, RUN_JSON, 'one\n');
		R.commitIndex('one: its run.json');
		R.git('checkout', '-q', 'main');
		addForced(R, RUN_JSON, 'two\n');
		const two = R.commitIndex('main: its own run.json');
		expect(R.tryGit('merge', '-q', 'one').status, 'the merge stops in conflict').toBe(1);
		expect(
			R.git('ls-files', '-z', '--', RUN)
				.split(NUL)
				.filter((p) => p !== ''),
			"git's index lists the path once a stage"
		).toEqual([RUN_JSON, RUN_JSON]);
		expect(control(R), 'the path named once').toEqual([RUN_SAYS.committed(RUN_JSON, [two])]);
	});

	it("§6.9 RUN FOLDER SIDE LINE — an orphan line whose root commit holds a file under the run folder alone, merged with -s ours, which keeps this line's tree: the index and HEAD's tree hold nothing under it, and git's default history simplification follows the merge's first parent alone and lists no commit; --full-history follows every parent, so the orphan's root is named, and the merge, which holds nothing under it, is not (Design F §6.9, F:L742-743)", () => {
		const R = jpwbRepo('runsideline');
		R.git('checkout', '-q', '--orphan', 'side');
		R.git('rm', '-r', '-q', '--cached', '--', ':/');
		addForced(R, RUN_JSON);
		R.git('commit', '-q', '-m', "an orphan line's root: a run folder file alone");
		const orphan = R.head();
		R.git('checkout', '-q', '-f', 'main');
		R.git('merge', '-q', '-s', 'ours', '--allow-unrelated-histories', '-m', 'the orphan line merged with -s ours', 'side');
		expect(
			[R.git('ls-files', '--', RUN), R.git('ls-tree', '-r', '--name-only', 'HEAD', '--', RUN), R.git('rev-list', 'HEAD', '--', RUN)],
			"the index and HEAD's tree hold nothing under it; rev-list without --full-history lists nothing"
		).toEqual(['', '', '']);
		expect(control(R), "the orphan's root named").toEqual([RUN_SAYS.history(RUN_JSON, [orphan])]);
	});

	it("§6.9 RUN FOLDER OTHER LINE — a file under the run folder committed on another line, which HEAD's history lacks: green, since clause 9 reads HEAD's history alone, as clause 3 does; this line merging it is red, the merge and the other line's commit named; and the merge, this line's last commit, taken out after git rm -r --cached is green again (Design F §6.9, F:L742-743, L756-758)", () => {
		const R = jpwbRepo('runotherline');
		R.git('checkout', '-q', '-b', 'other');
		addForced(R, RUN_JSON);
		const other = R.commitIndex('other: a run folder file committed');
		R.git('checkout', '-q', 'main');
		expect(R.git('for-each-ref', '--contains', other, '--format=%(refname)'), 'another line holds it').toBe('refs/heads/other\n');
		expect(control(R), "HEAD's history lacks the other line's commit: green").toEqual([]);
		R.git('merge', '-q', '--no-ff', '-m', 'the other line merged', 'other');
		const merge = R.head();
		expect(control(R), 'this line merging it').toEqual([RUN_SAYS.committed(RUN_JSON, [merge, other])]);
		R.git('rm', '-r', '-q', '--cached', '--', RUN_JSON);
		R.git('reset', '-q', '--keep', 'HEAD~1');
		expect(control(R), 'the merge taken out: green').toEqual([]);
	});

	it("§6.9 RUN FOLDER BESIDE — paths beside the run folder are not under it: a file whose name begins with the folder's (.sonar-remediation-notes.md) and a folder of its name deeper in the JPWB root (docs/.sonar-remediation/, which the rule's line ignores too), each added with git add -f and committed: green; and the runner's own file in the run folder, ignored and never staged, green too (Design F §6.9, F:L740-743)", () => {
		const R = jpwbRepo('runbeside');
		addForced(R, `${RUN}-notes.md`, '# notes\n');
		addForced(R, `docs/${RUN}/x.txt`);
		R.commitIndex('beside the run folder, committed');
		R.write(RUN_JSON, SERVER_TEXT);
		expect(R.git('status', '--porcelain', '--untracked-files=all', '--', RUN), "the runner's own file: ignored, git lists nothing").toBe('');
		expect(control(R), 'paths beside the run folder: green').toEqual([]);
	});

	it("§6.9 RUN FOLDER PATHS — each path under the run folder is its own red, in path order, after the rule's, each naming every place that holds it, the commits rev-list lists that hold it newest first, and only the ways out those places need: one in the index, HEAD's tree and three commits; one two commits alone hold; one the index alone; one HEAD's tree and its commits hold, its removal staged; one the index holds again, and its commits; and a later commit that changes nothing under the folder, which rev-list does not list, is named for none, though it holds two of them (Design F §6.9, F:L742-745, L756-760)", () => {
		const R = jpwbRepo('runpaths');
		noUserExcludes(R);
		const [a, b, d, e, f] = ['a.txt', 'b.txt', 'd.txt', 'e.txt', 'f.txt'].map((n) => `${RUN}/${n}`) as [string, string, string, string, string];
		for (const p of [a, b, e, f]) addForced(R, p, 'first\n');
		const c1 = R.commitIndex('a, b, e and f under the run folder');
		addForced(R, a, 'second\n');
		const c2 = R.commitIndex('a changed');
		R.git('rm', '-q', '--cached', '--', b, f);
		const c3 = R.commitIndex('b and f out of the index, and that committed');
		R.write('src/b.ts', 'export const b = 1;\n');
		const c4 = R.commit('a later commit that changes nothing under the run folder', ['src/b.ts']);
		expect(R.git('ls-tree', '-r', '--name-only', c4, '--', RUN), 'the later commit holds a and e').toBe(`${a}\n${e}\n`);
		addForced(R, d, 'first\n');
		addForced(R, f, 'again\n');
		R.git('rm', '-q', '--cached', '--', e);
		R.write('.gitignore', '');
		expect(control(R), 'every place a path under the run folder can be held, and the rule; b and e, out of the index and the rule gone, listed by the question of untracked paths too (Design F 8.3)').toEqual([
			RUN_SAYS.rule,
			RUN_SAYS.committed(a, [c3, c2, c1]),
			RUN_SAYS.listedAndHistory(b, [c2, c1]),
			RUN_SAYS.index(d),
			RUN_SAYS.listedTreeAndHistory(e, [c3, c2, c1]),
			RUN_SAYS.indexAndHistory(f, [c2, c1])
		]);
	});

	it("F-R5-4 RUN FOLDER CASE — a file the runner writes, added by hand with its folder typed in another case (git add -f -- .Sonar-Remediation/sweeps/<run>/run.json, which a case-blind file system finds): the index holds it in that case, and clause 9 names it as it names the folder's own case, in the index, then, committed, in the index, HEAD's tree and HEAD's history (Design F §6.9, F:L828-832; (o), F:L1127-1128)", () => {
		const R = jpwbRepo('runcase');
		noUserExcludes(R);
		R.write(RUN_JSON, SERVER_TEXT);
		const typed = `.Sonar-Remediation${RUN_JSON.slice(RUN.length)}`;
		R.git('add', '-f', '--', typed);
		expect(
			R.git('ls-files', '-z')
				.split('\0')
				.filter((p) => p.toLowerCase().startsWith(`${RUN}/`)),
			'the index holds the path as it was typed'
		).toEqual([typed]);
		expect(control(R), 'in the index').toEqual([RUN_SAYS.index(typed)]);
		const c1 = R.commitIndex("the runner's file, its folder typed in another case");
		expect(control(R), 'committed').toEqual([RUN_SAYS.committed(typed, [c1])]);
	});

	it("G-K2 RUN FOLDER OTHER CASE UNTRACKED — the runner's file written under the run folder made in another case (.SONAR-REMEDIATION/sweeps/<run>/run.json: a case-blind file system keeps the case a folder was made in), in a clone whose core.ignorecase is false: the rule, written in the folder's own case, does not match it, and git lists it as untracked and not ignored to the question asked in any case of the folder's name alone, while both questions of the rule exit 0; red alone, naming the path and the question that lists it, its way out the folder renamed (a way 8.3 does not name, named in order (4)'s G3 record), then, if git still lists it, the rule's (order (4)'s G6, finding A-2); with core.ignorecase true the rule matches it: green (Design F 8.3 §6.9, Appendix K's 2)", () => {
		const R = jpwbRepo('runothercase');
		noUserExcludes(R);
		R.git('config', 'core.ignorecase', 'false');
		const upper = `.SONAR-REMEDIATION${RUN_JSON.slice(RUN.length)}`;
		R.write(upper, SERVER_TEXT);
		expect(
			[
				R.tryGit('check-ignore', '-q', '--no-index', '--', PROBE).status,
				R.tryGit('check-ignore', '-q', '--no-index', '--', RUNNER_PROBE).status,
				R.git('ls-files', '--others', '--exclude-standard', '--', RUN),
				R.git('ls-files', '-z', '--others', '--exclude-standard', '--', `:(icase)${RUN}`)
			],
			'both questions of the rule exit 0; the file is listed in any case of the folder name alone'
		).toEqual([0, 0, '', `${upper}${NUL}`]);
		expect(control(R), 'the path and the question that lists it, red alone').toEqual([RUN_SAYS.listedOtherCase(upper)]);
		R.git('config', 'core.ignorecase', 'true');
		expect(control(R), 'core.ignorecase true: the rule matches the folder in any case, green').toEqual([]);
	});

	it("G6-A2 RUN FOLDER OTHER CASE REOPENED — in a clone whose core.ignorecase is false, the JPWB root's .gitignore ignoring the run folder by rules that put one sweep's folder back (.sonar-remediation/*, !.sonar-remediation/sweeps/, .sonar-remediation/sweeps/*, !.sonar-remediation/sweeps/y/), and the runner's file in that sweep's folder under the run folder made in another case: both questions of the rule exit 0, and git lists the file to the question asked in any case of the folder's name; red alone, its way out the folder renamed, then, if git still lists it, the rule's; followed: renamed, git lists it in the folder's own case, red with the rule's way out alone; the rule that puts the sweep's folder back taken out: green (Design F 8.3 §6.9 and §6's ways out for 9, F:L943-944; order (4)'s G6, finding A-2)", () => {
		const R = jpwbRepo('runothercaseback');
		noUserExcludes(R);
		R.git('config', 'core.ignorecase', 'false');
		const rules = `${RUN}/*\n!${RUN}/sweeps/\n${RUN}/sweeps/*\n`;
		R.write('.gitignore', `${rules}!${RUN}/sweeps/y/\n`);
		const lower = `${RUN}/sweeps/y/run.json`;
		const upper = `.SONAR-REMEDIATION/sweeps/y/run.json`;
		R.write(upper, SERVER_TEXT);
		const listed = (): string => R.git('ls-files', '-z', '--others', '--exclude-standard', '--', `:(icase)${RUN}`);
		expect(
			[R.tryGit('check-ignore', '-q', '--no-index', '--', PROBE).status, R.tryGit('check-ignore', '-q', '--no-index', '--', RUNNER_PROBE).status, listed()],
			'both questions of the rule exit 0; the file listed, in the case its folder was made in'
		).toEqual([0, 0, `${upper}${NUL}`]);
		expect(control(R), "red alone: the folder renamed, then, if git still lists it, the rule's way out").toEqual([RUN_SAYS.listedOtherCase(upper)]);
		renameSync(join(R.root, '.SONAR-REMEDIATION'), join(R.root, `${RUN}-renamed`));
		renameSync(join(R.root, `${RUN}-renamed`), join(R.root, RUN));
		expect(listed(), "renamed: listed in the folder's own case").toBe(`${lower}${NUL}`);
		expect(control(R), "renamed: red with the rule's way out alone").toEqual([RUN_SAYS.listed(lower)]);
		R.write('.gitignore', rules);
		expect(control(R), "the rule that puts the sweep's folder back taken out: green").toEqual([]);
	});

	it("G6-A4 RUNNER QUESTION ERROR — the question of the runner-shaped path answering anything but 0 or 1, while the first question answers 0: an error naming that question and what git said, never a red or a green, in clause 9 and so in the CONTROL: exit 128, a git that ran to no exit, and exit 2 (Design F 8.3 §6.9; §6, F:L549-552; order (4)'s G6, finding A-4)", () => {
		const R = jpwbRepo('runnererror');
		const port = gitPort(R.root);
		const runnerFailing = (answer: GitAnswer): GitPort => ({ ...port, status: (args, input) => (args[0] === 'check-ignore' && args.at(-1) === RUNNER_PROBE ? answer : port.status(args, input)) });
		expect(port.status(['check-ignore', '-q', '--no-index', '--', PROBE]).status, 'the first question: 0').toBe(0);
		expect(readErrorOf(() => runFolderProblems(runnerFailing({ status: 128, out: '', err: 'fatal: a fault\n' }))), 'exit 128').toEqual({ readError: false, message: `${RUNNER_ASKED} cannot answer: it exited 128: fatal: a fault` });
		expect(readErrorOf(() => runFolderProblems(runnerFailing({ status: null, out: '', err: 'spawn failed' }))), 'no exit').toEqual({ readError: false, message: `${RUNNER_ASKED} cannot answer: it exited null: spawn failed` });
		expect(readErrorOf(() => control(R, runnerFailing({ status: 2, out: '', err: 'fatal: another\n' }))), 'the CONTROL: the error, never a verdict').toEqual({
			readError: false,
			message: `${RUNNER_ASKED} cannot answer: it exited 2: fatal: another`
		});
	});

	it("§6.9 RUN FOLDER QUESTIONS — clause 9 asks git exactly this, each question once: on a green tree, check-ignore -q --no-index -- .sonar-remediation/x through the status wrapper, ls-files -z -- :(icase).sonar-remediation, ls-tree -r -z --name-only HEAD, and rev-list --full-history HEAD -- :(icase).sonar-remediation; where HEAD's history holds a path under it, then ls-tree -r -z --name-only <commit> for each commit rev-list lists, in its order: the folder's name in any case, and each tree listed whole, since git ls-tree refuses :(icase) (Design F §6.9, F:L740-743; the build plan's Step 13, :958-961; ENV-2; restated under F-R5-4)", () => {
		const R = jpwbRepo('runquestions');
		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		const six = [
			{ kind: 'status', args: ['check-ignore', '-q', '--no-index', '--', PROBE], input: '' },
			{ kind: 'status', args: ['check-ignore', '-q', '--no-index', '--', RUNNER_PROBE], input: '' },
			{ kind: 'bytes', args: ['ls-files', '-z', '--others', '--exclude-standard', '--', `:(icase)${RUN}`], input: '' },
			{ kind: 'bytes', args: ['ls-files', '-z', '--', `:(icase)${RUN}`], input: '' },
			{ kind: 'bytes', args: ['ls-tree', '-r', '-z', '--name-only', 'HEAD'], input: '' },
			{ kind: 'out', args: ['rev-list', '--full-history', 'HEAD', '--', `:(icase)${RUN}`], input: '' }
		];
		expect(noThrow('a green tree: clause 9 throws nothing', () => runFolderProblems(recording(gitPort(R.root), asked))), 'a green tree').toEqual([]);
		expect(asked, "a green tree's questions: the path inside, the runner-shaped path and the untracked paths first (Design F 8.3), then the index, HEAD's tree and HEAD's history").toEqual(six);
		addForced(R, RUN_JSON);
		const c = R.commitIndex('a run folder file committed');
		R.git('rm', '-r', '-q', '--cached', '--', RUN_JSON);
		const removal = R.commitIndex('removed from the index, and that committed');
		asked.length = 0;
		expect(noThrow('a red tree: clause 9 throws nothing', () => runFolderProblems(recording(gitPort(R.root), asked))), "HEAD's history alone holds it").toEqual([RUN_SAYS.history(RUN_JSON, [c])]);
		expect(asked, "a red tree's questions, each once").toEqual([
			...six,
			...[removal, c].map((commit) => ({ kind: 'bytes', args: ['ls-tree', '-r', '-z', '--name-only', commit], input: '' }))
		]);
	});

	it("§6.9 RUN FOLDER PLACE — clause 9 follows clause 8, in Design F's order, always: before any proper version, after 2b's red, the guard's and clause 8's; once a proper version exists, after the guard's and clause 8's; and the CONTROL's early returns leave it unasked: git and the clone (the environment), a sparse checkout that leaves out the page, and a reading git cannot give (READ:), each given alone (Design F §6, F:L611-612, L722-745)", () => {
		const custody = `${CYCLE6}/triage-main.json`;
		const line = `${custody} text`;
		const attribute = `ATTRIBUTES: ${custody}: git ls-files --eol gives attr/text; it must be attr/-text, as the custody lines set it: remove or narrow the line in ${ATTRIBUTES_FILE}, or put the JPWB line back`;
		const legacy = 'sweep-2026-12-18';
		const R = jpwbRepo('runplacebefore');
		noUserExcludes(R);
		R.write(`${RECORDS_DIR}/${legacy}/run.json`, `{"where": "${fwd('C', 'Users', 'someone', 'run')}"}\n`);
		R.commit('a sweep-* folder with no sweep.json, its run.json holding a machine path', [RECORDS_DIR]);
		appendAttribute(R, line);
		R.write('.gitignore', '');
		expect(control(R), "before any proper version: 2b's red, the guard's, clause 8's, then clause 9's").toEqual([
			`RECORDS: ${legacy} holds files and no sweep.json: if a rule ignores it, git check-ignore -v -- ${RECORDS_DIR}/${legacy}/sweep.json, then git add -f; if the work tree holds it untracked and not ignored, 6.2a's way out for it, which 6.2a names; otherwise git rm -r the folder`,
			GUARD_SAYS.red(legacy, 'run.json: where: a machine path', GUARD_SAYS.redact),
			attribute,
			RUN_SAYS.rule
		]);

		const { R: D, w } = dataCommitted('runplaceafter');
		noUserExcludes(D);
		D.write(`${RECORDS_DIR}/${w.folder}/README.md`, `${w.files['README.md'] ?? ''}- a note: ${fwd('C', 'x', 'y')}\n`);
		D.commit("the record's README given a machine path", [`${RECORDS_DIR}/${w.folder}`]);
		appendAttribute(D, line);
		D.write('.gitignore', '');
		expect(control(D), "once a proper version exists: the guard's red, clause 8's, then clause 9's").toEqual([GUARD_SAYS.red(w.folder, 'README.md:2: a machine path', GUARD_SAYS.redact), attribute, RUN_SAYS.rule]);

		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		const runFolderAsked = (): boolean => asked.some((q) => q.args[0] === 'check-ignore' || q.args.includes(RUN));
		const E = jpwbRepo('runplaceenv');
		E.write('.gitignore', '');
		const grafts = E.git('rev-parse', '--path-format=absolute', '--git-path', 'info/grafts').trim();
		mkdirSync(dirname(grafts), { recursive: true });
		writeFileSync(grafts, `${E.head()}\n`);
		expect([control(E, recording(gitPort(E.root), asked)), runFolderAsked()], 'the environment refused: alone, clause 9 unasked').toEqual([[ENV_GRAFTS], false]);

		const S = jpwbRepo('runplacesparse');
		S.write('.gitignore', '');
		S.commit('the run folder no longer ignored', ['.gitignore']);
		S.sparse([OPERATIONS_PAGE]);
		asked.length = 0;
		expect([control(S, recording(gitPort(S.root), asked)), runFolderAsked()], 'a sparse checkout that leaves out the page: alone, clause 9 unasked').toEqual([[envSparse(OPERATIONS_PAGE)], false]);

		const L = jpwbRepo('runplaceread');
		const path = `${RECORDS_DIR}/sweep-2026-11-18-abcdef12/sweep.json`;
		L.write(path, '{}\n');
		L.commit('a listed sweep.json', [path]);
		L.write('.gitignore', '');
		const blob = L.git('rev-parse', `HEAD:./${path}`).trim();
		const port = gitPort(L.root);
		const losing: GitPort = {
			...port,
			bytes: (args, input) => {
				const out = port.bytes(args, input);
				return args[0] === 'cat-file' ? Buffer.from(out.toString('latin1').replace(`${blob} blob 3\n{}\n\n`, `${blob} missing\n`), 'latin1') : out;
			}
		};
		asked.length = 0;
		expect([control(L, recording(losing, asked)), runFolderAsked()], 'a reading git cannot give: READ: alone, clause 9 unasked').toEqual([[`READ: git cannot give the blob ${blob}: it answered "${blob} missing"`], false]);
	});
});

// ── Clause 9 on the real tree ─────────────────────────────────────────────────────────────────────────────────────

describe("Clause 9 on the real tree, as the worktree holds it (Design F §6.9; the build plan's Step 13, :965, :969)", () => {
	it("§6.9 REAL TREE — clause 9 on the real tree as it stands is green, through the production wrappers, each question asked once: git ignores .sonar-remediation/, by the JPWB root's .gitignore's line, and the index, HEAD's tree and HEAD's history hold no path under it (Design F §6.9, F:L740-745)", () => {
		expect(noThrow('the real tree: clause 9 throws nothing', () => runFolderProblems(answeringOnce(gitPort(ROOT)))), 'the real tree').toEqual([]);
		const rule = gitStatus(ROOT, ['check-ignore', '-v', '--no-index', '--', PROBE]);
		expect([rule.status, rule.out.replace(/:\d+:/, ':<line>:')], "the line that ignores it: the JPWB root's .gitignore's").toEqual([0, `${core.JPWB_PREFIX}.gitignore:<line>:${RUN}/\t${PROBE}\n`]);
	});
});
