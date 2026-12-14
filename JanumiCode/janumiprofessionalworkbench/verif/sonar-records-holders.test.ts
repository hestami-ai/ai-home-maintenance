/**
 * --first's holders (JAN-SONARCM S4; Design F §5.1, F:L248-255; §9's redo, F:L976-987; the build plan's Step 14, its
 * part b): --first refuses while §6's query, run with --all and each stash entry's commit in place of HEAD, lists a
 * proper first version HEAD's history lacks, since a line that merged it would hold two first records (§6.3). The
 * refusal names each such version's folder, with the commits that add it, and every holder of those commits with its
 * own way out: each stash entry that holds one (git stash list --format="%gd %H", git merge-base --is-ancestor), highest
 * number first, "git stash drop each, in this order", never refs/stash, whose deletion drops every entry; each other ref
 * (git for-each-ref --contains), a remote-tracking ref or a ref carrying one of THE MAIN LINE's names told to the lead
 * (Design F 8.4: no way out prints a deletion on a remote); and each worktree whose HEAD holds one (git worktree list
 * --porcelain). Where THE MAIN LINE, declared on the operations page, holds the record, every holder's way out is its
 * merge; where the page declares it nowhere or twice, or its remote-tracking ref is not here, no holder's way out is
 * told (Design F 8.4 §5.1). The fixtures here declare origin's trunk (TRUNK), its ref at the code commit, unless a
 * test says otherwise. Each refusal is asserted whole, with no scan started, and each way out is followed to a green
 * --first.
 *
 * The model's planned reds, each seen red first under its control: `R5-10 STASHDEEP` (stashtop), `W5-6 STASHTWO`
 * (stashorder) and `FIT-7 STASHHOLDER` (stashref); under the plan's Q5, `FC4`, `SW6`, `DETACHED` and `REMOTEHOLDER`,
 * each seen red under a mutant of its own limb; and the build's reds for each other limb, the order and the git
 * questions. One of the records tests' area files (the build plan's Q2): the fixtures are
 * `verif/sonar-records-fixture.ts`'s, shared, and the sweep's words are spelled out here, never imported.
 *
 * What a test adds stays inside the fixture's own folders and reads no user's configuration: a stash entry is made by
 * the fixture's own git (its configuration, identity and clock); a linked worktree's folder is a scratch path under the
 * fixtures' scratch folder, its administrative files in the fixture's git folder, and a test removes each it adds; a
 * remote is a bare repository under the same scratch folder, named in the fixture's own configuration. The fixtures'
 * scratch folder is removed after the file's tests.
 */

import { rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { OPERATIONS_PAGE, RECORDS_DIR } from '../scripts/sonar/baseline.js';
import { firstsElsewhere, holdersOf, ReadError, readHistory, RECORDS_BEGIN, RECORDS_END } from '../scripts/sonar/baseline-history.js';
import { gitPort, type GitPort } from '../scripts/sonar/census.js';
import { EXIT, type Spawn } from '../scripts/sonar/sweep.js';
import {
	commandOn,
	control,
	firstCommitted,
	firstOn,
	FIXTURE_PAGE,
	heldNow,
	HELD_X,
	HELD_Y,
	jpwbRepo,
	JpwbRepo,
	LINE_X,
	LINE_Y,
	mainLineLine,
	noThrow,
	recordOf,
	recording,
	scratchPath,
	seamsAt,
	short,
	SPELLED_QUERY,
	started,
	SWEPT_AT,
	TRUNK,
	wholeRecord,
	writeRecord
} from './sonar-records-fixture.js';

/** The holder tests' layout: origin's trunk declared on the page, its remote-tracking ref at the code commit (TRUNK). */
const ON_TRUNK = { mainLine: TRUNK } as const;

/** When the refused --first sweeps of these tests start: a week after the fixtures' first sweep (f8scen's 2026-11-25). */
const AGAIN_AT = '2026-11-25T09:00:00.000Z';
/** The day of STASHDEEP's old first output (f8scen's 2026-11-17): the day before the fixtures' first sweep. */
const OLD_AT = '2026-11-17T09:00:00.000Z';

/**
 * What --first says of a proper first record HEAD's history lacks (Design F §5.1, F:L248-255), spelled out here, never
 * imported: the versions, each with the commits that add it, then every holder with its own way out.
 */
const SAYS = {
	elsewhere: (versions: readonly string[], holders: readonly string[]): string =>
		`--first is the first sweep, and a proper first record HEAD's history lacks is held elsewhere (a line that merged it would hold two first records): ${versions.join(', ')}, held by ${holders.join('; ')}`,
	version: (folder: string, ...adders: readonly string[]): string => `${folder} (added by ${adders.map(short).join(', ')})`,
	entries: (...names: readonly string[]): string => `${names.join(', ')} (git stash drop each, in this order)`,
	ref: (ref: string): string => `${ref} (delete the ref)`,
	lead: (ref: string): string => `${ref} (tell the lead)`,
	merge: (elsewhere: string, remote: string, branch: string): string =>
		`${elsewhere}: the main line holds this first record: merge it (git merge ${remote}/${branch}), whose history then holds the record, then run --write, not --first`,
	closed: (elsewhere: string, why: string): string => `${elsewhere}: ${why}, so this sweep tells no holder's way out: tell the lead`,
	mainLineNone: `${OPERATIONS_PAGE} declares no main line in its one form (- The main line: the branch \`<branch>\` on the remote \`<remote>\`, committed locally on \`<local>\`.)`,
	mainLineTwice: (lines: string): string => `${OPERATIONS_PAGE} declares the main line on more than one line (lines ${lines})`,
	mainLineNoRef: (ref: string): string => `the main line's remote-tracking ref ${ref} is not here`,
	symbolic: (ref: string, target: string): string => `${ref} (a symbolic ref to ${target}: it goes with that ref)`,
	checkedOut: (ref: string, worktree: string): string =>
		`${ref} (delete the ref once the worktree ${worktree}, which has it checked out, holds another commit or is removed: git refuses to delete a branch a worktree has checked out)`,
	worktree: (path: string): string => `the worktree ${path} (its HEAD: check out another commit there, or remove it)`,
	mainWorktree: (path: string, branch: string): string => `the worktree ${path} (its HEAD is ${branch}, a branch of the main line: tell the lead)`,
	noHolder: 'nothing this sweep can name: no stash entry, ref or worktree it reads holds it, and git log --all reaches it (git log --all --source names the ref it reaches it by)',
	proper: (folder: string): string => `--first is the first sweep, and HEAD's history holds a proper record already (${folder}): a later sweep is --write`,
	markers: `${OPERATIONS_PAGE} is without its two markers (${RECORDS_BEGIN} and ${RECORDS_END}, each on a line of its own, the end after the begin): put them back where they were, and commit the page`
} as const;

/** --first over a fixture's checkout through the command at `at`, refused before its scan: its exit and outcome, its spawn never asked (no build, no scan); its reasons, joined. */
function refusedFirst(what: string, R: JpwbRepo, at = AGAIN_AT): string {
	let spawned = 0;
	const seams = seamsAt(R, at);
	const spawn: Spawn = (args) => {
		spawned += 1;
		return (seams.spawn as Spawn)(args);
	};
	const o = commandOn(R, ['--first'], { ...seams, spawn });
	expect([o.code, o.report?.outcome, o.report?.mode, spawned], `${what}: refused before its scan, which never started: ${o.refused}`).toEqual([EXIT.REFUSED, 'refused', 'first', 0]);
	return (o.report?.reasons ?? []).join(' | ');
}

/** The model's `first(r, …)` once every holder is cleared: --first writes at `at`, its data commit made, the CONTROL green, and the held count `held`. */
function firstAgain(what: string, R: JpwbRepo, held: Readonly<Record<string, number>>, at = AGAIN_AT): void {
	firstCommitted(R, at);
	expect(control(R), `${what}: the data commit of --first's output is green`).toEqual([]);
	expect(heldNow(R), `${what}: the held count`).toEqual(held);
}

/** The model's "the main line moves" (f8scen): the branch reset to the code commit, which takes the data commit out of HEAD's history, and y committed on it. */
function mainLineMoves(R: JpwbRepo, code: string): void {
	R.git('reset', '-q', '--hard', code);
	R.write('src/b.ts', LINE_Y);
	R.commit('the main line moves', ['src/b.ts']);
}

/**
 * A linked worktree of the fixture's repository, added by the fixture's own git (`git worktree add` with `options`) at a
 * scratch path of its own under the fixtures' scratch folder, at `commitish`: that path, and the worktree's path as git
 * gives it (`git rev-parse --show-toplevel` there), which is how a refusal names it.
 */
function worktreeAt(R: JpwbRepo, name: string, options: readonly string[], commitish: string): { readonly at: string; readonly path: string } {
	const at = scratchPath(name);
	R.git('worktree', 'add', '-q', ...options, at, commitish);
	return { at, path: R.git('-C', at, 'rev-parse', '--show-toplevel').trim() };
}

/** Each stash entry's reflog subject, newest first, as `git stash list` shows them. */
function stashSubjects(R: JpwbRepo): string[] {
	return R.git('stash', 'list', '--format=%gs')
		.split('\n')
		.filter((l) => l !== '');
}

// ── The model's planned reds: the stash entries (the build plan's Step 14, :988-990; its §5 rows :1117, :1118, :1141) ──

describe("--first's holders, the stash entries: §6's query run with --all and each stash entry's commit, and each entry that holds the record named highest number first, never as refs/stash (Design F §5.1, F:L248-252)", () => {
	it('R5-10 STASHDEEP — an old first output stashed with -u, below another entry, refuses --first before its scan: --all walks only the stash\'s top entry, so the query asks each entry\'s commit too, and the refusal names the record, added by the commit -u made of the untracked files, and its entry, stash@{1}; that entry dropped, --first writes, and the entry above it is kept (Design F §5.1, F:L248-252)', () => {
		const R = jpwbRepo('stashdeep', ON_TRUNK);
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const old = firstOn(R, seamsAt(R, OLD_AT));
		expect(old.report.outcome, `the old --first writes: ${old.refused}`).toBe('written');
		const folder = recordOf(old);
		R.git('stash', 'push', '-u', '-q', '-m', 'the old first output, stashed with -u');
		R.write('notes.md', 'x\n');
		R.git('add', '--', 'notes.md');
		R.git('stash', 'push', '-q', '-m', 'another stash above it');
		const untracked = R.git('rev-parse', 'stash@{1}^3').trim();
		expect(refusedFirst('an old first record in a stash entry below the top', R, SWEPT_AT), 'the record, added by the untracked files\' commit, and its entry').toBe(
			SAYS.elsewhere([SAYS.version(folder, untracked)], [SAYS.entries('stash@{1}')])
		);
		R.git('stash', 'drop', '-q', 'stash@{1}');
		firstAgain('that entry dropped', R, { [HELD_X]: 1 }, SWEPT_AT);
		expect(stashSubjects(R), 'the entry above it is kept').toEqual(['On main: another stash above it']);
	});

	it('W5-6 STASHTWO — five stash entries, two of them made on the old data commit, refuse --first before its scan, naming those two highest number first, stash@{3} then stash@{1}, to be dropped in that order (each drop renumbers the entries above it); dropped in the order named, the three made on the code commit stay, and --first writes (Design F §5.1, F:L250-252)', () => {
		const { R, code, folder, data } = started('stashtwo', { 'src/a.ts': LINE_X }, ON_TRUNK);
		for (const [i, base] of [code, data, code, data, code].entries()) {
			R.git('checkout', '-q', '--detach', base);
			R.write(`n${i}.md`, `${i}\n`);
			R.git('add', '--', `n${i}.md`);
			R.git('stash', 'push', '-q', '-m', `work ${i} on ${base === data ? 'D' : 'C'}`);
		}
		R.git('checkout', '-q', 'main');
		mainLineMoves(R, code);
		expect(refusedFirst('two stash entries made on the old data commit', R), 'the two, highest number first').toBe(SAYS.elsewhere([SAYS.version(folder, data)], [SAYS.entries('stash@{3}', 'stash@{1}')]));
		R.git('stash', 'drop', '-q', 'stash@{3}');
		R.git('stash', 'drop', '-q', 'stash@{1}');
		expect(stashSubjects(R), 'dropped in the order named: the three made on the code commit stay').toEqual(['On (no branch): work 4 on C', 'On (no branch): work 2 on C', 'On (no branch): work 0 on C']);
		firstAgain('both dropped', R, { [HELD_X]: 1, [HELD_Y]: 1 });
	});

	it("FIT-7 STASHHOLDER — a stash entry made on the old data commit, the stash's top entry, refuses --first before its scan, named by its entry, stash@{0}, never as refs/stash (which for-each-ref lists as holding it: deleting it would drop every entry); dropped, --first writes, and the unrelated entry made before the first sweep is kept (Design F §5.1, F:L250-252)", () => {
		const R = jpwbRepo('stashholder', ON_TRUNK);
		R.write('src/a.ts', LINE_X);
		const code = R.commit('code', ['src/a.ts']);
		R.write('notes.md', 'unrelated\n');
		R.git('add', '--', 'notes.md');
		R.git('stash', 'push', '-q', '-m', 'an unrelated stash on the code commit');
		const { folder, data } = firstCommitted(R);
		R.write('notes2.md', 'made on the data commit\n');
		R.git('add', '--', 'notes2.md');
		R.git('stash', 'push', '-q', '-m', 'made on the data commit');
		mainLineMoves(R, code);
		expect(R.git('for-each-ref', '--contains', data, '--format=%(refname)'), 'refs/stash, the top entry, is the one ref that holds it').toBe('refs/stash\n');
		expect(refusedFirst('the stash\'s top entry made on the old data commit', R), 'its entry, never refs/stash').toBe(SAYS.elsewhere([SAYS.version(folder, data)], [SAYS.entries('stash@{0}')]));
		R.git('stash', 'drop', '-q', 'stash@{0}');
		firstAgain('the entry dropped', R, { [HELD_X]: 1, [HELD_Y]: 1 });
		expect(stashSubjects(R), 'the unrelated entry is kept').toEqual(['On main: an unrelated stash on the code commit']);
	});
});

// ── The build's own reds for the stash entries: the git questions and git's answers ─────────────────────────────────

/** A port that answers `git stash list` with `stash`, and asks git for every other question. */
function stashAnswering(port: GitPort, stash: (args: readonly string[]) => string | undefined): GitPort {
	return { ...port, out: (args) => stash(args) ?? port.out(args) };
}

describe("--first's holders, the stash entries' questions: each asked as Design F spells it, and each answer read in git's form (Design F §5.1, F:L248-252; §6, F:L549-552)", () => {
	it("§5.1 HOLDERS STASH PIN — the stash entries' commits are asked with git stash list --format=%H and given to §6's query, run with --all, as revisions in git's order, its answer's blobs read in one batch; each entry with git stash list --format=\"%gd %H\", and each asked whether it holds an adding commit with git merge-base --is-ancestor <commit> <entry>, through the status wrapper (Design F §5.1, F:L248-252; §6, F:L549-552)", () => {
		const { R, code, data, folder } = started('stashpin', { 'src/a.ts': LINE_X }, ON_TRUNK);
		R.write('notes.md', 'on the data commit\n');
		R.git('add', '--', 'notes.md');
		R.git('stash', 'push', '-q', '-m', 'made on the data commit');
		R.git('checkout', '-q', '--detach', code);
		R.write('notes.md', 'on the code commit\n');
		R.git('add', '--', 'notes.md');
		R.git('stash', 'push', '-q', '-m', 'made on the code commit');
		R.git('checkout', '-q', 'main');
		mainLineMoves(R, code);
		const [top = '', below = ''] = R.git('stash', 'list', '--format=%H').split('\n');
		const blob = R.git('rev-parse', `${data}:./${RECORDS_DIR}/${folder}/sweep.json`).trim();
		const port = gitPort(R.root);
		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		const head = SPELLED_QUERY.indexOf('HEAD');
		const elsewhere = firstsElsewhere(recording(port, asked), readHistory(port).versions);
		expect([elsewhere, asked], 'the stash entries\' commits, then the query with them, then the batch of the blobs it lists that HEAD lacks').toEqual([
			[{ folder, blob, adders: [data] }],
			[
				{ kind: 'out', args: ['stash', 'list', '--format=%H'], input: '' },
				{ kind: 'bytes', args: [...SPELLED_QUERY.slice(0, head), '--all', top, below, ...SPELLED_QUERY.slice(head + 1)], input: '' },
				{ kind: 'bytes', args: ['cat-file', '--batch'], input: `${blob}\n` }
			]
		]);
		asked.length = 0;
		const holders = noThrow('the stash entries: holdersOf throws nothing', () => holdersOf(recording(port, asked), [data]));
		expect(holders, 'the entry made on the data commit').toEqual([SAYS.entries('stash@{1}')]);
		expect(
			asked.filter((a) => a.args[0] === 'stash' || (a.args[0] === 'merge-base' && [top, below].includes(a.args.at(-1) ?? ''))),
			'the entries, then each asked whether it holds the adding commit'
		).toEqual([
			{ kind: 'out', args: ['stash', 'list', '--format=%gd %H'], input: '' },
			{ kind: 'status', args: ['merge-base', '--is-ancestor', data, top], input: '' },
			{ kind: 'status', args: ['merge-base', '--is-ancestor', data, below], input: '' }
		]);
	});

	it("§5.1 HOLDERS LACKS — the --all answer's versions are judged as HEAD's are: a version HEAD's history holds (its folder and its blob) is not one it lacks, but another blob at a folder it holds is, and so is a blob it holds at a folder not its own; of those it lacks only a proper first is listed, never one that is not proper or a proper write record; each with the commit that adds it; called directly, since the sweep asks it only once HEAD's history holds no proper version (Design F §3, F:L135-138; §5.1, F:L248-250)", () => {
		const { R, code, folder: own } = started('holderslacks', { 'src/a.ts': LINE_X }, ON_TRUNK);
		const wrong = 'sweep-2026-11-24-00000000';
		R.git('checkout', '-q', '-b', 'other', code);
		const again = wholeRecord('first', '2026-11-18T10:00:00.000Z', code);
		const moved = wholeRecord('first', '2026-11-19T09:00:00.000Z', code);
		const first = wholeRecord('first', '2026-11-20T09:00:00.000Z', code);
		const misnamed = wholeRecord('first', '2026-11-21T09:00:00.000Z', code);
		const write = wholeRecord('write', '2026-11-22T09:00:00.000Z', code);
		writeRecord(R, again);
		writeRecord(R, moved);
		writeRecord(R, first);
		writeRecord(R, { folder: 'sweep-2026-11-23-00000000', files: misnamed.files });
		writeRecord(R, write);
		const other = R.commit('five records on another line', [`${RECORDS_DIR}/${again.folder}`, `${RECORDS_DIR}/${moved.folder}`, `${RECORDS_DIR}/${first.folder}`, `${RECORDS_DIR}/sweep-2026-11-23-00000000`, `${RECORDS_DIR}/${write.folder}`]);
		R.git('checkout', '-q', 'main');
		writeRecord(R, { folder: wrong, files: moved.files });
		R.commit("the other line's 11-19 record at a folder not its own", [`${RECORDS_DIR}/${wrong}`]);
		const port = gitPort(R.root);
		const held = readHistory(port).versions;
		const blobAt = (commit: string, folder: string): string => R.git('rev-parse', `${commit}:./${RECORDS_DIR}/${folder}/sweep.json`).trim();
		expect([...held.values()].map((v) => [v.folder, v.blob, v.why === undefined]), "HEAD's history holds its own first record, proper, and the other line's 11-19 record at a folder not its own, where it is not proper").toEqual([
			[wrong, blobAt(other, moved.folder), false],
			[own, blobAt('HEAD', own), true]
		]);
		expect([again.folder, blobAt(other, own) === blobAt('HEAD', own)], "the other line's record of HEAD's own folder: another startedAt, so another blob").toEqual([own, false]);
		const elsewhere = firstsElsewhere(port, held);
		expect(elsewhere, "another blob at a folder HEAD's history holds is one it lacks: a version is its folder and its blob").toContainEqual({ folder: own, blob: blobAt(other, own), adders: [other] });
		expect(elsewhere, "a blob HEAD's history holds at a folder not its own is one it lacks at its own folder").toContainEqual({ folder: moved.folder, blob: blobAt(other, moved.folder), adders: [other] });
		expect(elsewhere, "the other line's three proper first records alone, each with its commit, in the order its commit's raw diff lists their paths").toEqual([
			{ folder: own, blob: blobAt(other, own), adders: [other] },
			{ folder: moved.folder, blob: blobAt(other, moved.folder), adders: [other] },
			{ folder: first.folder, blob: blobAt(other, first.folder), adders: [other] }
		]);
	});

	it("§5.1 HOLDERS KEYS — the versions HEAD's history lacks are told apart as HEAD's are, by folder and blob: one blob at two folders is two versions, so a proper first at its own folder is listed though its commit's raw diff lists the same blob before it at a folder not its own, where it is not proper; and two blobs at one folder are two, so a proper first is listed though a newer commit, on a third line, adds a proper write record at its folder; each with the commits that add it there, and those alone (Design F §3, F:L135-138; §5.1, F:L248-250)", () => {
		const { R, code } = started('holderskeys', { 'src/a.ts': LINE_X }, ON_TRUNK);
		const early = 'sweep-2026-11-17-00000000';
		const moved = wholeRecord('first', '2026-11-19T09:00:00.000Z', code);
		const first = wholeRecord('first', '2026-11-20T09:00:00.000Z', code);
		const rewrite = wholeRecord('write', '2026-11-20T10:00:00.000Z', code);
		const versionsHere = (): unknown[] => [...readHistory(gitPort(R.root)).versions.values()].map((v) => [v.folder, v.blob, v.why === undefined, (v.rec as { readonly kind: string }).kind]);
		R.git('checkout', '-q', '-b', 'other', code);
		writeRecord(R, { folder: early, files: moved.files });
		writeRecord(R, moved);
		writeRecord(R, first);
		const other = R.commit('three records on another line', [`${RECORDS_DIR}/${early}`, `${RECORDS_DIR}/${moved.folder}`, `${RECORDS_DIR}/${first.folder}`]);
		const onOther = versionsHere();
		R.git('checkout', '-q', '-b', 'later', code);
		writeRecord(R, rewrite);
		const later = R.commit('a write record at the 11-20 folder, on a third line', [`${RECORDS_DIR}/${rewrite.folder}`]);
		const onLater = versionsHere();
		R.git('checkout', '-q', 'main');
		const blobAt = (commit: string, folder: string): string => R.git('rev-parse', `${commit}:./${RECORDS_DIR}/${folder}/sweep.json`).trim();
		const when = (commit: string): number => Number(R.git('show', '-s', '--format=%ct', commit).trim());
		expect(
			[onOther, onLater, blobAt(later, first.folder) === blobAt(other, first.folder), when(later) > when(other)],
			"the premises, each line's versions as the history reader reads HEAD's: one blob at the 11-17 and 11-19 folders, not proper at the first and a proper first at its own, and a proper first at the 11-20 folder; on a third line a proper write record there, another blob, its commit the newer"
		).toEqual([
			[
				[early, blobAt(other, moved.folder), false, 'first'],
				[moved.folder, blobAt(other, moved.folder), true, 'first'],
				[first.folder, blobAt(other, first.folder), true, 'first']
			],
			[[first.folder, blobAt(later, first.folder), true, 'write']],
			false,
			true
		]);
		const port = gitPort(R.root);
		const elsewhere = firstsElsewhere(port, readHistory(port).versions);
		expect(elsewhere, 'one blob at two folders is two versions: the proper first at its own folder is listed').toContainEqual({ folder: moved.folder, blob: blobAt(other, moved.folder), adders: [other] });
		expect(elsewhere, 'two blobs at one folder are two versions: the proper first is listed though a newer commit adds a write record there').toContainEqual({ folder: first.folder, blob: blobAt(other, first.folder), adders: [other] });
		expect(elsewhere, "the two proper first records alone, each with the commit that adds it there, in the order the commit's raw diff lists their paths").toEqual([
			{ folder: moved.folder, blob: blobAt(other, moved.folder), adders: [other] },
			{ folder: first.folder, blob: blobAt(other, first.folder), adders: [other] }
		]);
	});

	it("§5.1 HOLDERS STASH FORM — git stash list's answer for the entries is read in git's form, stash@{<n>} and a commit's 40 hex digits a line, and any other line is a ReadError naming it, never an entry skipped; an entry that holds a commit is asked of git, its answer 0, 1 or else as merge-base gives it, so that git unable to answer is an error naming it, never a holder dropped (Design F §5.1, F:L250-252; §6, F:L549-552)", () => {
		const { R, code, data } = started('stashform', { 'src/a.ts': LINE_X }, ON_TRUNK);
		R.write('notes.md', 'on the data commit\n');
		R.git('add', '--', 'notes.md');
		R.git('stash', 'push', '-q', '-m', 'made on the data commit');
		mainLineMoves(R, code);
		const port = gitPort(R.root);
		const top = R.git('rev-parse', 'stash@{0}').trim();
		const entries = (answer: string): GitPort => stashAnswering(port, (args) => (args.join(' ') === 'stash list --format=%gd %H' ? answer : undefined));
		expect(holdersOf(entries(`stash@{0} ${top}\n`), [data]), "an answer in git's form").toEqual([SAYS.entries('stash@{0}')]);
		const thrown = (answer: string): unknown => {
			try {
				return holdersOf(entries(answer), [data]);
			} catch (e) {
				return e instanceof ReadError ? `ReadError: ${e.message}` : e;
			}
		};
		expect(thrown(`stash@{0} ${top.slice(0, 12)}\n`), 'an abbreviated commit').toBe(`ReadError: git stash list's answer is not in its form: "stash@{0} ${top.slice(0, 12)}"`);
		expect(thrown(`stash@{2026-11-25 09:00:00 +0000} ${top}\n`), "a selector by date, which --date would give").toBe(`ReadError: git stash list's answer is not in its form: "stash@{2026-11-25 09:00:00 +0000} ${top}"`);
		const missing = '1234567890'.repeat(4);
		const error = (() => {
			try {
				return JSON.stringify(holdersOf(entries(`stash@{0} ${missing}\n`), [data]));
			} catch (e) {
				return e instanceof Error ? e.message : String(e);
			}
		})();
		expect(error, 'an entry git cannot answer for: an error naming it').toMatch(new RegExp(`^git merge-base --is-ancestor ${data} ${missing} cannot answer: it exited 128: `));
	});
});

// ── Under the plan's Q5: the refs and the worktrees (the build plan's Step 14, :990; Q5, :34; Q6, :35) ──────────────

describe("--first's holders, the refs and the worktrees: each other ref that holds the record, a remote-tracking one told to the lead, and each worktree whose HEAD holds it (Design F §5.1, F:L248-255; the build plan's Q5 and Q6)", () => {
	it("FC4 — --first again, HEAD's history holding the data commit, is refused before its scan as a later sweep's; after a reset that leaves no ref holding the old data commit (ORIG_HEAD and HEAD's reflog still name it, and its object is still in the store: --all walks none of them), --first runs and holds its own tree, x alone (Design F §5.1, F:L248-250)", () => {
		const { R, folder, data } = started('fc4', { 'src/a.ts': LINE_X }, ON_TRUNK);
		R.write('src/b.ts', LINE_Y);
		R.commit('the main line adds y', ['src/b.ts']);
		expect(refusedFirst('--first again', R), "HEAD's history holds a proper record").toBe(SAYS.proper(folder));
		R.git('reset', '-q', '--hard', `${data}~1`);
		expect(
			[R.git('for-each-ref', '--contains', data, '--format=%(refname)'), R.tryGit('cat-file', '-e', `${data}^{commit}`).status, R.tryGit('merge-base', '--is-ancestor', data, 'ORIG_HEAD').status, R.git('reflog', '--format=%H').split('\n').includes(data)],
			'no ref holds the old data commit; the store, ORIG_HEAD and the reflog do'
		).toEqual(['', 0, 0, true]);
		firstAgain('after the reset', R, { [HELD_X]: 1 });
	});

	it('SW6 — another branch holding the old first record refuses --first before its scan, naming refs/heads/lane with its way out, delete the ref; once it is deleted, --first runs and holds x and y (Design F §5.1, F:L253)', () => {
		const { R, code, folder, data } = started('sw6', { 'src/a.ts': LINE_X }, ON_TRUNK);
		R.git('branch', 'lane', data);
		mainLineMoves(R, code);
		expect(refusedFirst('another branch holds the old first record', R), 'the branch, with its way out').toBe(SAYS.elsewhere([SAYS.version(folder, data)], [SAYS.ref('refs/heads/lane')]));
		R.git('branch', '-q', '-D', 'lane');
		firstAgain('the branch deleted', R, { [HELD_X]: 1, [HELD_Y]: 1 });
	});

	it("DETACHED — a detached worktree at the old data commit refuses --first before its scan, naming the worktree by its path as git gives it, with its way out (check out another commit there, or remove it), and never the worktree the sweep runs in; once it is removed, --first runs (Design F §5.1, F:L254-255)", () => {
		const { R, code, folder, data } = started('detached', { 'src/a.ts': LINE_X }, ON_TRUNK);
		const wt = worktreeAt(R, 'detwt', ['--detach'], data);
		mainLineMoves(R, code);
		expect(refusedFirst('a detached worktree at the old data commit', R), 'the worktree, with its way out').toBe(SAYS.elsewhere([SAYS.version(folder, data)], [SAYS.worktree(wt.path)]));
		R.git('worktree', 'remove', '--force', wt.at);
		firstAgain('the worktree removed', R, { [HELD_X]: 1, [HELD_Y]: 1 });
	});

	it("REMOTEHOLDER — a remote-tracking ref holding the old data commit refuses --first before its scan, naming it with its way out, tell the lead, never a printed deletion on a remote (Design F 8.4); the ref deleted alone, a fetch brings it back, refused again alike; the branch deleted on its remote, as the lead would, then pruned, --first runs (Design F §5.1, F:L253-254; the build plan's Q6)", () => {
		const { R, code, folder, data } = started('remoteholder', { 'src/a.ts': LINE_X }, ON_TRUNK);
		const origin = scratchPath('origin');
		R.git('init', '-q', '--bare', origin);
		R.git('remote', 'add', 'origin', pathToFileURL(origin).href);
		R.git('push', '-q', 'origin', `${data}:refs/heads/old-s4`);
		R.git('fetch', '-q', 'origin');
		mainLineMoves(R, code);
		const says = SAYS.elsewhere([SAYS.version(folder, data)], [SAYS.lead('refs/remotes/origin/old-s4')]);
		expect(refusedFirst('a remote-tracking ref holds the old data commit', R), 'a remote branch: tell the lead').toBe(says);
		R.git('update-ref', '-d', 'refs/remotes/origin/old-s4');
		R.git('fetch', '-q', 'origin');
		expect(refusedFirst('the remote-tracking ref deleted alone, then a fetch', R), 'a fetch brings it back').toBe(says);
		R.git('push', '-q', 'origin', '--delete', 'old-s4');
		R.git('fetch', '-q', '--prune');
		firstAgain('the branch deleted on its remote, then pruned', R, { [HELD_X]: 1, [HELD_Y]: 1 });
		rmSync(origin, { recursive: true, force: true, maxRetries: 5 });
	});
});

describe("--first's holders, each kind and each worktree: every ref kind's way out, a branch another worktree has checked out, worktrees that are prunable, locked or unborn, a holder no question names, two records and their commits, and the clause's place (Design F §5.1, F:L247-257)", () => {
	it("§5.1 HOLDERS KINDS — each other kind of ref that holds the old data commit is named, in for-each-ref's order (by name), with its own way out: a branch, a filter-branch backup, a tag and a wip ref, delete the ref; a remote-tracking ref, told to the lead (Design F 8.4), its name read whole though its branch's holds a slash (as S4's own, toolchain/s4-design-f, does); a symbolic ref (refs/remotes/origin/HEAD) goes with the ref it points to, named beside it; each cleared, the symbolic ref left dangling, --first runs (Design F §5.1, F:L253-254)", () => {
		const { R, code, folder, data } = started('holderkinds', { 'src/a.ts': LINE_X }, ON_TRUNK);
		R.git('branch', 'lane', data);
		R.git('tag', 't1', data);
		R.git('update-ref', 'refs/original/refs/heads/main', data);
		R.git('update-ref', 'refs/wip/s4-seed', data);
		R.git('update-ref', 'refs/remotes/origin/toolchain/s4-old', data);
		R.git('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/toolchain/s4-old');
		mainLineMoves(R, code);
		expect(refusedFirst('every kind of ref holds the old data commit', R), 'each ref, by name, with its own way out').toBe(
			SAYS.elsewhere(
				[SAYS.version(folder, data)],
				[
					SAYS.ref('refs/heads/lane'),
					SAYS.ref('refs/original/refs/heads/main'),
					SAYS.symbolic('refs/remotes/origin/HEAD', 'refs/remotes/origin/toolchain/s4-old'),
					SAYS.lead('refs/remotes/origin/toolchain/s4-old'),
					SAYS.ref('refs/tags/t1'),
					SAYS.ref('refs/wip/s4-seed')
				]
			)
		);
		for (const ref of ['refs/heads/lane', 'refs/original/refs/heads/main', 'refs/remotes/origin/toolchain/s4-old', 'refs/tags/t1', 'refs/wip/s4-seed']) R.git('update-ref', '-d', ref);
		expect(R.git('symbolic-ref', 'refs/remotes/origin/HEAD').trim(), 'the symbolic ref is left, dangling').toBe('refs/remotes/origin/toolchain/s4-old');
		firstAgain('each cleared', R, { [HELD_X]: 1, [HELD_Y]: 1 });
	});

	it("§5.1 HOLDERS CHECKED OUT — a branch that another worktree has checked out, holding the old data commit, is named as a ref, to be deleted once that worktree no longer has it (git refuses to delete a branch a worktree has checked out), and the worktree beside it, with its own way out; git branch -D refuses, naming the worktree; the worktree checks out another commit, the branch is deleted, and --first runs (Design F §5.1, F:L253-255)", () => {
		const { R, code, folder, data } = started('checkedout', { 'src/a.ts': LINE_X }, ON_TRUNK);
		R.git('branch', 'lane', data);
		const wt = worktreeAt(R, 'lanewt', [], 'lane');
		mainLineMoves(R, code);
		expect(refusedFirst('a branch another worktree has checked out holds the old data commit', R), 'the ref, its deletion after the worktree, and the worktree').toBe(
			SAYS.elsewhere([SAYS.version(folder, data)], [SAYS.checkedOut('refs/heads/lane', wt.path), SAYS.worktree(wt.path)])
		);
		const deleted = R.tryGit('branch', '-D', 'lane');
		expect([deleted.status, deleted.err.includes(wt.path)], "git refuses to delete it, naming the worktree").toEqual([1, true]);
		R.git('-C', wt.at, 'checkout', '-q', '--detach', code);
		R.git('branch', '-q', '-D', 'lane');
		firstAgain('the worktree on another commit, the branch deleted', R, { [HELD_X]: 1, [HELD_Y]: 1 });
		R.git('worktree', 'remove', '--force', wt.at);
	});

	it("§5.1 HOLDERS WORKTREES — every worktree whose HEAD holds the old data commit is named, in git's order, one whose folder is gone (prunable) and a locked one among them; a worktree whose branch is unborn (its HEAD git's null id) holds no commit and is passed, never asked of merge-base; pruned, unlocked and removed, --first runs, the unborn one still there (Design F §5.1, F:L254-255)", () => {
		const { R, code, folder, data } = started('holderwts', { 'src/a.ts': LINE_X }, ON_TRUNK);
		const gone = worktreeAt(R, 'wt1-prunable', ['--detach'], data);
		const unborn = worktreeAt(R, 'wt2-unborn', ['-b', 'unborn'], code);
		const locked = worktreeAt(R, 'wt3-locked', ['--detach'], data);
		rmSync(gone.at, { recursive: true, force: true, maxRetries: 5 });
		R.git('update-ref', '-d', 'refs/heads/unborn');
		R.git('worktree', 'lock', '--reason', 'kept', locked.at);
		mainLineMoves(R, code);
		expect(R.git('worktree', 'list', '--porcelain').includes(`worktree ${unborn.path}\nHEAD ${'0'.repeat(40)}\n`), "the unborn one's HEAD is git's null id").toBe(true);
		expect(refusedFirst('a prunable and a locked worktree at the old data commit', R), 'both, in git\'s order; the unborn one passed').toBe(
			SAYS.elsewhere([SAYS.version(folder, data)], [SAYS.worktree(gone.path), SAYS.worktree(locked.path)])
		);
		R.git('worktree', 'prune');
		R.git('worktree', 'unlock', locked.at);
		R.git('worktree', 'remove', '--force', locked.at);
		firstAgain('pruned, unlocked and removed', R, { [HELD_X]: 1, [HELD_Y]: 1 });
		R.git('worktree', 'remove', '--force', unborn.at);
	});

	it("§5.1 HOLDERS NONE NAMED — a holder no question of the sweep's names (refs/stash made with no reflog: git stash list lists no entry, and refs/stash is never named among the refs) still refuses --first before its scan, its words saying so and how to find it (git log --all --source names the ref it reaches it by); that ref deleted, --first runs (Design F §5.1, F:L248-255)", () => {
		const { R, code, folder, data } = started('nonenamed', { 'src/a.ts': LINE_X }, ON_TRUNK);
		R.git('update-ref', 'refs/stash', data);
		mainLineMoves(R, code);
		expect([R.git('stash', 'list'), R.tryGit('reflog', 'exists', 'refs/stash').status], 'git stash list lists no entry: refs/stash has no reflog').toEqual(['', 1]);
		expect(refusedFirst('refs/stash with no reflog holds the old data commit', R), 'no holder named, and how to find it').toBe(SAYS.elsewhere([SAYS.version(folder, data)], [SAYS.noHolder]));
		expect(R.git('log', '--all', '--source', '--format=%S', '--', `${RECORDS_DIR}/${folder}/sweep.json`).trim(), 'git log --all --source names the ref').toBe('refs/stash');
		R.git('update-ref', '-d', 'refs/stash');
		firstAgain('that ref deleted', R, { [HELD_X]: 1, [HELD_Y]: 1 });
	});

	it("§5.1 HOLDERS TWO — two first records HEAD's history lacks, one added by two commits (a pick of it onto another line), are each named with every commit that adds it, newest first, and every holder of any of those commits is named once, in its kind's order: a stash entry that holds one of them alone, a branch that holds two (one question of for-each-ref, every commit given), and the pick's branch; each cleared, --first runs (Design F §5.1, F:L248-255)", () => {
		const { R, code, folder, data } = started('holderstwo', { 'src/a.ts': LINE_X }, ON_TRUNK);
		R.git('checkout', '-q', '-b', 'lane', data);
		const second = wholeRecord('first', '2026-11-20T09:00:00.000Z', code);
		writeRecord(R, second);
		const added = R.commit('a second first record, on the line', [`${RECORDS_DIR}/${second.folder}`]);
		R.git('checkout', '-q', '-b', 'picked', code);
		R.git('cherry-pick', added);
		const picked = R.head();
		R.git('checkout', '-q', '--detach', data);
		R.write('notes.md', 'on the data commit\n');
		R.git('add', '--', 'notes.md');
		R.git('stash', 'push', '-q', '-m', 'made on the data commit');
		R.git('checkout', '-q', 'main');
		mainLineMoves(R, code);
		expect(refusedFirst('two first records, one added by two commits', R), 'each record with every commit that adds it, and each holder once').toBe(
			SAYS.elsewhere([SAYS.version(second.folder, picked, added), SAYS.version(folder, data)], [SAYS.entries('stash@{0}'), SAYS.ref('refs/heads/lane'), SAYS.ref('refs/heads/picked')])
		);
		R.git('stash', 'drop', '-q', 'stash@{0}');
		R.git('branch', '-q', '-D', 'lane', 'picked');
		firstAgain('each cleared', R, { [HELD_X]: 1, [HELD_Y]: 1 });
	});

	it("§5.1 HOLDERS ORDER — the --all clause is asked where Design F puts it, with --first's 'any proper version': after it, so that a proper record in HEAD's history is refused alone, as a later sweep's, whatever another line holds; and before the page's markers, so that a page without them, beside another line's first record, is refused for the record; that line deleted, the page's own refusal comes (Design F §5.1, F:L247-257)", () => {
		const { R, code, folder } = started('holdersorder', { 'src/a.ts': LINE_X }, ON_TRUNK);
		const other = wholeRecord('first', '2026-11-20T09:00:00.000Z', code);
		R.git('checkout', '-q', '-b', 'other', code);
		writeRecord(R, other);
		const added = R.commit('a first record on another line', [`${RECORDS_DIR}/${other.folder}`]);
		R.git('checkout', '-q', 'main');
		expect(refusedFirst("a proper record in HEAD's history, and another line's first record", R), "the proper record's refusal alone").toBe(SAYS.proper(folder));
		R.git('reset', '-q', '--hard', code);
		R.write(OPERATIONS_PAGE, (R.read(OPERATIONS_PAGE) ?? '').replace(`${RECORDS_END}\n`, ''));
		R.commit('the page without its end marker', [OPERATIONS_PAGE]);
		expect(refusedFirst("another line's first record, and the page without its markers", R), 'the record, before the page').toBe(SAYS.elsewhere([SAYS.version(other.folder, added)], [SAYS.ref('refs/heads/other')]));
		R.git('branch', '-q', '-D', 'other');
		expect(refusedFirst('the page without its markers', R), "then the page's own").toBe(SAYS.markers);
	});

	it("§5.1 HOLDERS REFS PIN — the worktrees are asked with git worktree list --porcelain, each worktree's HEAD with git merge-base --is-ancestor <commit> <HEAD> through the status wrapper, for each commit in the order given until one holds, the sweep's own worktree among them; then the refs in one question, git for-each-ref with --contains for each commit, in the order given, and --format=%(refname) %(symref) (Design F §5.1, F:L253-255)", () => {
		const { R, code, data } = started('refspin', { 'src/a.ts': LINE_X }, ON_TRUNK);
		const wt = worktreeAt(R, 'pinwt', ['--detach'], data);
		mainLineMoves(R, code);
		const head = R.head();
		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		holdersOf(recording(gitPort(R.root), asked), [data, code]);
		expect(
			asked.filter((a) => a.args[0] !== 'stash'),
			'the worktrees, each HEAD asked of each commit until one holds, then the refs'
		).toEqual([
			{ kind: 'out', args: ['worktree', 'list', '--porcelain'], input: '' },
			{ kind: 'status', args: ['merge-base', '--is-ancestor', data, head], input: '' },
			{ kind: 'status', args: ['merge-base', '--is-ancestor', code, head], input: '' },
			{ kind: 'status', args: ['merge-base', '--is-ancestor', data, data], input: '' },
			{ kind: 'out', args: ['for-each-ref', '--contains', data, '--contains', code, '--format=%(refname) %(symref)'], input: '' }
		]);
		R.git('worktree', 'remove', '--force', wt.at);
	});
});

describe("THE MAIN LINE's ways out: the merge where the main line holds the record, tell the lead for its names and for any remote branch, and no way out where it cannot be read (S4; Design F 8.4 §5.1; the sponsor's ruling of 2026-12-11)", () => {
	it("8.4 MAIN LINE MERGE — the main line's remote-tracking ref holding the old data commit: --first is refused before its scan, naming every holder with no way out of its own, then the one way out, the merge of the main line, whose history then holds the record, then --write; merged as it says, --first is refused as a later sweep's (Design F 8.4 §5.1)", () => {
		const { R, code, folder, data } = started('mainmerge', { 'src/a.ts': LINE_X }, ON_TRUNK);
		R.git('branch', 'lane', data);
		R.git('update-ref', 'refs/remotes/origin/trunk', data);
		mainLineMoves(R, code);
		expect(refusedFirst('the main line holds the old data commit', R), 'every holder, then the merge').toBe(
			SAYS.merge(SAYS.elsewhere([SAYS.version(folder, data)], ['refs/heads/lane', 'refs/remotes/origin/trunk']), 'origin', 'trunk')
		);
		R.git('merge', '-q', '--no-edit', 'origin/trunk');
		expect(refusedFirst('the main line merged', R), "HEAD's history holds the record: --write, not --first").toBe(SAYS.proper(folder));
	});

	it("8.4 MAIN LINE'S NAMES — a ref carrying one of the main line's names (its local branch trunk) and remote-tracking refs (another remote's trunk, and origin's lane) holding the old data commit while the main line's remote-tracking ref does not (a local branch of the main line before its push): each told to tell the lead, never to delete it, while a branch of no such name keeps its own way out (Design F 8.4 §5.1)", () => {
		const { R, code, folder, data } = started('mainnames', { 'src/a.ts': LINE_X }, ON_TRUNK);
		R.git('branch', 'lane', data);
		R.git('branch', 'trunk', data);
		R.git('update-ref', 'refs/remotes/origin/lane', data);
		R.git('update-ref', 'refs/remotes/upstream/trunk', data);
		mainLineMoves(R, code);
		expect(refusedFirst("the main line's names hold the old data commit, the main line not", R), 'by name: each its way out').toBe(
			SAYS.elsewhere(
				[SAYS.version(folder, data)],
				[SAYS.ref('refs/heads/lane'), SAYS.lead('refs/heads/trunk'), SAYS.lead('refs/remotes/origin/lane'), SAYS.lead('refs/remotes/upstream/trunk')]
			)
		);
	});

	it("8.4 MAIN LINE'S OWN LOCAL — a local branch the page names for the main line, whose name is not its branch's (as the real page's is not), holding the old data commit while the main line's remote-tracking ref does not: told to tell the lead, never to delete it", () => {
		const { R, code, folder, data } = started('mainlocal', { 'src/a.ts': LINE_X }, { mainLine: { remote: 'origin', branch: 'trunk', locals: ['p7'] } });
		R.git('branch', 'p7', data);
		mainLineMoves(R, code);
		expect(refusedFirst("the main line's local branch holds the old data commit, the main line not", R), 'told to the lead').toBe(
			SAYS.elsewhere([SAYS.version(folder, data)], [SAYS.lead('refs/heads/p7')])
		);
	});

	it("8.5 MAIN LINE HOLDS ONE OF TWO — two first records HEAD's history lacks, on two lines, the main line's remote-tracking ref holding the one and not the other, and a local branch holding the one alone: one refusal in two parts, joined as any check's problems are, the versions taken one by one, the merge's part first, naming the one's holders bare, so that none of them is told to delete itself, then the other's, each holder with its own way out (Design F 8.5 §5.1; part H's review: version 8.4's build told every holder its own way out unless the main line held both)", () => {
		const { R, code, folder, data } = started('mainoneoftwo', { 'src/a.ts': LINE_X }, ON_TRUNK);
		R.git('update-ref', 'refs/remotes/origin/trunk', data);
		R.git('branch', 'feature', data);
		R.git('checkout', '-q', '-b', 'lane', code);
		const second = wholeRecord('first', '2026-11-20T09:00:00.000Z', code);
		writeRecord(R, second);
		const added = R.commit('a first record on another line', [`${RECORDS_DIR}/${second.folder}`]);
		R.git('checkout', '-q', 'main');
		mainLineMoves(R, code);
		expect(refusedFirst('the main line holds one of the two', R), "the merge for the main line's record, then the other's holders, each with its own way out").toBe(
			[
				SAYS.merge(SAYS.elsewhere([SAYS.version(folder, data)], ['refs/heads/feature', 'refs/remotes/origin/trunk']), 'origin', 'trunk'),
				SAYS.elsewhere([SAYS.version(second.folder, added)], [SAYS.ref('refs/heads/lane')])
			].join('; ')
		);
	});

	it("8.5 MAIN LINE HOLDS ONE ADDER — a first record added by two commits (a pick of it onto another line), the main line's remote-tracking ref holding the pick alone: the main line holds the record, since one of the commits that add it is the main line's, so every holder is told the merge (Design F 8.5 §5.1: one of the version's adding commits)", () => {
		const { R, code } = started('mainoneadder', { 'src/a.ts': LINE_X }, ON_TRUNK);
		R.git('checkout', '-q', '-b', 'lane', code);
		const second = wholeRecord('first', '2026-11-20T09:00:00.000Z', code);
		writeRecord(R, second);
		const added = R.commit('a first record on another line', [`${RECORDS_DIR}/${second.folder}`]);
		R.git('checkout', '-q', '-b', 'picked', code);
		R.git('cherry-pick', added);
		const picked = R.head();
		R.git('update-ref', 'refs/remotes/origin/trunk', picked);
		R.git('checkout', '-q', 'main');
		mainLineMoves(R, code);
		expect(refusedFirst('the main line holds one of the two commits that add the record', R), 'every holder, then the merge').toBe(
			SAYS.merge(SAYS.elsewhere([SAYS.version(second.folder, picked, added)], ['refs/heads/lane', 'refs/heads/picked', 'refs/remotes/origin/trunk']), 'origin', 'trunk')
		);
	});

	it("8.5 MAIN LINE'S WORKTREE — a worktree whose HEAD is a branch the main line names (its local branch trunk), holding the old data commit while the main line's remote-tracking ref does not: told to tell the lead, as that branch's ref is, never to check out another commit or to be removed (Design F 8.5 §5.1; the lead's ruling Q3; a worktree on another branch keeps its own way out: DETACHED and the checked-out branch's tests above)", () => {
		const { R, code, folder, data } = started('mainworktree', { 'src/a.ts': LINE_X }, ON_TRUNK);
		R.git('branch', 'trunk', data);
		const wt = worktreeAt(R, 'mainwt', [], 'trunk');
		mainLineMoves(R, code);
		expect(refusedFirst("a worktree on the main line's local branch holds the old data commit", R), 'the branch and its worktree, each told to the lead').toBe(
			SAYS.elsewhere([SAYS.version(folder, data)], [SAYS.lead('refs/heads/trunk'), SAYS.mainWorktree(wt.path, 'refs/heads/trunk')])
		);
		R.git('worktree', 'remove', '--force', wt.at);
	});

	it("8.4 MAIN LINE FAILS CLOSED — the operations page declaring no main line, declaring it on two lines, or naming a remote-tracking ref that is not here: --first is refused naming each holder with no way out, saying why, and advising no deletion; declared once with its ref here, each holder has its own way out again (Design F 8.4 §5.1)", () => {
		const { R, code, folder, data } = started('mainclosed', { 'src/a.ts': LINE_X });
		R.git('branch', 'lane', data);
		mainLineMoves(R, code);
		const held = SAYS.elsewhere([SAYS.version(folder, data)], ['refs/heads/lane']);
		expect(refusedFirst('no main line declared', R), 'none').toBe(SAYS.closed(held, SAYS.mainLineNone));
		const page = R.read(OPERATIONS_PAGE) ?? '';
		expect(page, "the code commit's page").toBe(FIXTURE_PAGE);
		const next = page.split('\n').length;
		R.write(OPERATIONS_PAGE, `${page}${mainLineLine(TRUNK)}\n${mainLineLine(TRUNK)}\n`);
		R.commit('the main line declared on two lines', [OPERATIONS_PAGE]);
		expect(refusedFirst('the main line declared on two lines', R), 'two').toBe(SAYS.closed(held, SAYS.mainLineTwice(`${next} and ${next + 1}`)));
		R.write(OPERATIONS_PAGE, `${page}${mainLineLine(TRUNK)}\n`);
		R.commit('the main line declared once', [OPERATIONS_PAGE]);
		expect(refusedFirst('declared once, its remote-tracking ref not here', R), 'no ref').toBe(SAYS.closed(held, SAYS.mainLineNoRef('refs/remotes/origin/trunk')));
		R.git('update-ref', 'refs/remotes/origin/trunk', code);
		expect(refusedFirst('declared once, its ref here, not holding the record', R), "each holder's own way out").toBe(SAYS.elsewhere([SAYS.version(folder, data)], [SAYS.ref('refs/heads/lane')]));
	});
});
