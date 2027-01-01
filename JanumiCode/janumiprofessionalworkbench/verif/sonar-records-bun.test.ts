/**
 * BUN SMOKE (JAN-SONARCM S4; Design F §5.2, §5.3, §6; the build plan's Step 17 and its risk B1, "Bun against Node"):
 * the sweep runs under Bun (`bun run sonar:sweep`), while the CONTROL and every other test of the records run under
 * Node (vitest). Each test here runs one piece of the tooling twice, on two copies of one fixture: once in this process
 * (Node) and once in a Bun of its own (`bun --eval`, importing the same module the command loads), and asserts the two
 * alike. `--next-id` and `--fit` through the command's own `main`: their exit, what they print and refuse with, their
 * report, and the files and the index they leave (B1's `renameSync` over a file, `spawnSync` with git's whole answer,
 * and `git restore` and `git add` through the tooling's wrappers). A blob over 1 MiB through `gitBytes` (`maxBuffer:
 * Infinity`): every byte. The check over a committed record whose sweep.json is not UTF-8: read as bytes, split by the
 * sizes, then decoded strictly (`TextDecoder` with `fatal` and `ignoreBOM`, R11), so that it does not parse and is no
 * evidence, never a read error, under both runtimes. And the partial-clone question (§6): the same pattern reaches git
 * under both, and a promisor remote is refused under both; and so clause 8's one reading of git's configuration (Design
 * F 8.3): the same pattern under both, and a filter driver named unset red under both.
 *
 * One of the records tests' area files (the build plan's Q2; carry-later 150: later tests go into area files of their
 * own, never the records test); the fixtures are `verif/sonar-records-fixture.ts`'s, shared. Its tests are checks (the
 * build plan's section 5, "Bun against Node ... none (a check)"): the first four were each seen red first against a
 * stub that ran nothing under Bun. Step 17's fix gave two of them mutants of their own: NOT UTF-8's sweep.json is JSON
 * once its byte that is not UTF-8 is decoded leniently, so that a Bun that ignored `fatal` gives a red of its own (the
 * bytes it had first parse under neither reading, and such a Bun passed); and PROMISOR, which that fix added, holds the
 * string the partial-clone question gives git, which the code writes as `String.raw` since Sonar's S7780. CONFIG, which
 * Design F 8.3's build added, holds clause 8's pattern the same way. Design F 8.8 added two (Appendix P: Bun reads a pair
 * as one, readers (4) and (5)): A NAME, an account name that holds a unit the refusal names, refused before the scan; and
 * A NAME AFTER A UNIT, the redaction's search for the account's names, and the sweep's guard. Neither asserts Bun's
 * defect: each compares Bun with Node, or with Node's values, and holds on a Bun without it.
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { readReport } from '../scripts/monthly-due.js';
import { BASELINE_FILE, guardProblems, OPERATIONS_PAGE, recordFolderName, recordJson, RECORDS_DIR, redact } from '../scripts/sonar/baseline.js';
import { controlProblems, environmentRefusals } from '../scripts/sonar/baseline-history.js';
import { gitBytes, gitPort } from '../scripts/sonar/census.js';
import { REGISTER_FILE } from '../scripts/sonar/exceptions.js';
import { main as sweepMain, type SweepSeams } from '../scripts/sonar/sweep.js';
import { CONTROL_DAY, ENV_PARTIAL, FIT_SAYS, jpwbRepo, LINE_W, LINE_X, LINE_Y, pinEntry, setExceptions, started, SWEPT_AT, type JpwbRepo } from './sonar-records-fixture.js';

/** The JPWB root of this checkout, where the modules the command loads live. */
const ROOT = fileURLToPath(new URL('../', import.meta.url));
/** A module of `scripts/sonar/`, as a URL a Bun of its own can import. */
const moduleUrl = (name: string): string => pathToFileURL(join(ROOT, 'scripts', 'sonar', name)).href;

/** Each run's report file, outside every fixture repository. */
const reports = mkdtempSync(join(tmpdir(), 'jsb-'));
let reported = 0;
afterAll(() => {
	rmSync(reports, { recursive: true, force: true, maxRetries: 5 });
});

/** What one run of the command gave: its exit, what it printed and refused with, and the report it wrote. */
interface Ran {
	readonly code: number;
	readonly out: string;
	readonly err: string;
	readonly report: unknown;
}

/**
 * `body`, an async function's body that ends by printing one JSON value, run in a Bun of its own (`bun --eval`, from
 * this checkout's JPWB root): the value it printed. The Bun is the one PATH finds, as `bun run sonar:sweep` is.
 */
function underBun(body: string): unknown {
	const driver = `(async () => {\n${body}\n})().catch((e) => { process.stderr.write(String(e && e.stack ? e.stack : e)); process.exitCode = 3; });`;
	// 200 s: a Bun that hangs ends before its test's own budget (240 s, from the fixture), and is named here.
	const r = spawnSync('bun', ['--eval', driver], { cwd: ROOT, encoding: 'utf8', timeout: 200_000, windowsHide: true });
	expect([r.status, r.error?.message, r.stderr], 'arrangement: the Bun driver ran').toEqual([0, undefined, '']);
	return JSON.parse(r.stdout) as unknown;
}

/** The command's `main` on `root` with `argv` and a report file of its own, in this process (Node), with no seam: as the command runs. */
function commandUnderNode(root: string, argv: readonly string[]): Ran {
	const report = join(reports, `node-${++reported}.json`);
	const out: string[] = [];
	const err: string[] = [];
	const code = sweepMain([...argv, `--report=${report}`], (s) => out.push(s), (s) => err.push(s), root);
	return { code, out: out.join(''), err: err.join(''), report: readReport(report) };
}

/** The same, in a Bun of its own. */
function commandUnderBun(root: string, argv: readonly string[]): Ran {
	const report = join(reports, `bun-${++reported}.json`);
	const ran = underBun(
		[
			`const { main } = await import(${JSON.stringify(moduleUrl('sweep.ts'))});`,
			'const out = [];',
			'const err = [];',
			`const code = main(${JSON.stringify([...argv, `--report=${report}`])}, (s) => out.push(s), (s) => err.push(s), ${JSON.stringify(root)});`,
			"process.stdout.write(JSON.stringify({ code, out: out.join(''), err: err.join('') }));"
		].join('\n')
	) as Omit<Ran, 'report'>;
	return { ...ran, report: readReport(report) };
}

/** What a run left in its checkout: git's status, the index's entries of the records folder, the baseline and the page, and the bytes of the two files, by their sha256. */
function leftIn(R: JpwbRepo): readonly string[] {
	const sha = (rel: string): string => createHash('sha256').update(readFileSync(join(R.root, rel))).digest('hex');
	return [R.git('status', '--porcelain', '--untracked-files=all'), R.git('ls-files', '-s', '--', RECORDS_DIR, BASELINE_FILE, OPERATIONS_PAGE), sha(BASELINE_FILE), sha(OPERATIONS_PAGE)];
}

// ── Design F 8.8: the account's names and the redaction's search (Appendix P: Bun reads a pair as one, readers (4) and (5)) ──

/** A code point as a string: a lone surrogate too, which a file cannot carry. */
const cp = (n: number): string => String.fromCodePoint(n);

/** `value` as an expression of a Bun of its own's source, in ASCII alone: its JSON (a lone surrogate escaped), in base64. */
function dataFor(value: unknown): string {
	return `JSON.parse(Buffer.from(${JSON.stringify(Buffer.from(JSON.stringify(value)).toString('base64'))}, 'base64').toString())`;
}

/** What `--first` gave with the account's names a test chose, and how many times it started a process: never, where it refused before its scan. */
interface NamedRan extends Ran {
	readonly spawned: number;
}

/** `--first` through the command's main on `root`, in this process (Node): the account's names `names`, the clock at SWEPT_AT, and a spawn that starts nothing and fails, counting its calls. */
function firstNamedUnderNode(root: string, names: readonly string[]): NamedRan {
	const report = join(reports, `node-${++reported}.json`);
	const out: string[] = [];
	const err: string[] = [];
	let spawned = 0;
	const seams: SweepSeams = {
		names: () => names,
		now: () => new Date(SWEPT_AT),
		spawn: () => {
			spawned += 1;
			return { status: 9 };
		}
	};
	const code = sweepMain(['--first', `--report=${report}`], (s) => out.push(s), (s) => err.push(s), root, seams);
	return { code, out: out.join(''), err: err.join(''), report: readReport(report), spawned };
}

/** The same, in a Bun of its own. */
function firstNamedUnderBun(root: string, names: readonly string[]): NamedRan {
	const report = join(reports, `bun-${++reported}.json`);
	const ran = underBun(
		[
			`const { main } = await import(${JSON.stringify(moduleUrl('sweep.ts'))});`,
			'const out = [];',
			'const err = [];',
			'let spawned = 0;',
			`const names = ${dataFor(names)};`,
			`const seams = { names: () => names, now: () => new Date(${JSON.stringify(SWEPT_AT)}), spawn: () => { spawned += 1; return { status: 9 }; } };`,
			`const code = main(${JSON.stringify(['--first', `--report=${report}`])}, (s) => out.push(s), (s) => err.push(s), ${JSON.stringify(root)}, seams);`,
			"process.stdout.write(JSON.stringify({ code, out: out.join(''), err: err.join(''), spawned }));"
		].join('\n')
	) as Omit<NamedRan, 'report'>;
	return { ...ran, report: readReport(report) };
}

/** The fullwidth A, then bc: a name whose first unit is in U+FC00 to U+FFFF, which a unit before it hid from the search under Bun (lead-note-33). */
const FULLWIDTH_NAME = `${cp(0xff21)}bc`;

/**
 * The redaction's search (Design F 8.8 §5.5; Appendix P, reader (5); the lead's answers-31 and -32): what each case is,
 * its text, the account's name, and where the name is found, in UTF-16 code units from 0, or none where it is not.
 */
const AFTER_A_UNIT: readonly { readonly what: string; readonly text: string; readonly name: string; readonly at?: number }[] = [
	{ what: 'U+FB01 before the name', text: `x ${cp(0xfb01)}${FULLWIDTH_NAME} y`, name: FULLWIDTH_NAME, at: 3 },
	{ what: 'a lone U+D800 before the name', text: `x ${cp(0xd800)}${FULLWIDTH_NAME} y`, name: FULLWIDTH_NAME, at: 3 },
	{ what: 'CONTROL: a space before the name', text: `x  ${FULLWIDTH_NAME} y`, name: FULLWIDTH_NAME, at: 3 },
	{ what: 'CONTROL: U+F7FF before the name', text: `x ${cp(0xf7ff)}${FULLWIDTH_NAME} y`, name: FULLWIDTH_NAME, at: 3 },
	{ what: 'CONTROL: A before the name, which is then no name', text: `x A${FULLWIDTH_NAME} y`, name: FULLWIDTH_NAME },
	{ what: 'CONTROL: some one, U+FB01 in the place of its space', text: `x some${cp(0xfb01)}one y`, name: 'some one' },
	{ what: 'CONTROL: some one, a lone U+D800 in the place of its space', text: `x some${cp(0xd800)}one y`, name: 'some one' },
	{ what: 'CONTROL: some one', text: 'x some one y', name: 'some one', at: 2 },
	{ what: 'CONTROL: a genuine final space in a supplied spelling', text: 'x sample !', name: 'sample ', at: 2 },
	{ what: 'a blanked unit at the end of a candidate', text: `x sample${cp(0xfb01)} !`, name: 'sample ' },
	{ what: 'the overlap: a a, after a and U+FB01', text: `a${cp(0xfb01)}a a`, name: 'a a', at: 2 },
	{ what: 'the overlap: jo jo, after jo and U+FB01', text: `jo${cp(0xfb01)}jo jo`, name: 'jo jo', at: 3 }
];

/** Where results.json holds its one finding's message, in the template below. */
const MESSAGE_SLOT = '"@MSG@"';

/** results.json of one finding, its message in MESSAGE_SLOT's place, as the sweep writes it. */
const RESULTS_TEMPLATE = recordJson({ 'src/g.ts': { status: 'ok', sha256: 'x', findings: [{ rule: 'S1', line: 1, column: 1, message: '@MSG@', code: 'x' }] } });

/** The guard's red for the account's name in that message. */
const NAME_IN_MESSAGE = 'results.json: ["src/g.ts"].findings[0].message: the account\'s name';

/** results.json of one finding whose message is `message`, as the guard is given it. */
function resultsOf(message: string): { readonly name: string; readonly text: string }[] {
	return [{ name: 'results.json', text: RESULTS_TEMPLATE.replace(MESSAGE_SLOT, () => JSON.stringify(message)) }];
}

/** What the redaction writes of `text`, the account's name `name`, and what the sweep's guard says of the record as it was and as the redaction wrote it, in this process (Node). */
function searched(text: string, name: string): [string, string[], string[]] {
	const redacted = redact(text, { names: [name] });
	return [redacted, guardProblems(resultsOf(text), { names: [name], sweep: true }), guardProblems(resultsOf(redacted), { names: [name], sweep: true })];
}

/** The same of each case of AFTER_A_UNIT, in a Bun of its own. */
function searchedUnderBun(): [string, string[], string[]][] {
	return underBun(
		[
			`const { guardProblems, redact } = await import(${JSON.stringify(moduleUrl('baseline.ts'))});`,
			`const template = ${dataFor(RESULTS_TEMPLATE)};`,
			`const cases = ${dataFor(AFTER_A_UNIT.map(({ text, name }) => [text, name]))};`,
			`const resultsOf = (message) => [{ name: 'results.json', text: template.replace(${JSON.stringify(MESSAGE_SLOT)}, () => JSON.stringify(message)) }];`,
			'const searched = ([text, name]) => {',
			'const redacted = redact(text, { names: [name] });',
			'return [redacted, guardProblems(resultsOf(text), { names: [name], sweep: true }), guardProblems(resultsOf(redacted), { names: [name], sweep: true })];',
			'};',
			'process.stdout.write(JSON.stringify(cases.map(searched)));'
		].join('\n')
	) as [string, string[], string[]][];
}

describe('BUN SMOKE: the sweep runs under Bun, the check and these tests under Node; each piece run under both, on copies of one fixture, gives the same answer (S4; Design F §5.2, §5.3, §6; the build plan\'s risk B1)', () => {
	it("BUN SMOKE NEXT ID — `--next-id` through the command's main, on copies of one fixture whose register holds EXC-001: under Bun it exits, prints and reports as under Node, the next id, EXC-002 (Design F §5.3)", () => {
		const { R } = started('bunnext', { 'src/p.ts': LINE_W });
		setExceptions(R, [pinEntry('EXC-001', 'src/p.ts', LINE_W, 1, '2027-12-01')]);
		R.commit('EXC-001 pins p.ts', [REGISTER_FILE]);
		const node = commandUnderNode(R.copy('bunnextnode').root, ['--next-id']);
		expect(node, 'under Node: the next id, EXC-002, written').toEqual({ code: 0, out: 'EXC-002\n', err: '', report: { outcome: 'written', mode: 'next-id', reasons: [] } });
		expect(commandUnderBun(R.copy('bunnextbun').root, ['--next-id']), 'under Bun: the same exit, words and report').toEqual(node);
	});

	it("BUN SMOKE FIT — `--fit` through the command's main, on copies of one fixture whose first record folder a commit removed: under Bun it puts the folder back from the data commit, writes and stages the baseline and the page, and exits, prints and reports as under Node, the files and the index it leaves the same (Design F §5.2)", () => {
		const { R, folder, data } = started('bunfit', { 'src/a.ts': LINE_X + LINE_Y });
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${folder}`);
		R.commit('the first record lost');
		const nodeSide = R.copy('bunfitnode');
		const bunSide = R.copy('bunfitbun');
		const node = commandUnderNode(nodeSide.root, ['--fit']);
		expect([node.code, node.out.split('\n')[0], node.err, node.report], 'under Node: the record put back from the data commit, written').toEqual([0, FIT_SAYS.putBack(folder, data).trimEnd(), '', { outcome: 'written', mode: 'fit', reasons: [] }]);
		expect(commandUnderBun(bunSide.root, ['--fit']), 'under Bun: the same exit, words and report').toEqual(node);
		expect(leftIn(bunSide), 'under Bun: the same status, index entries, baseline and page').toEqual(leftIn(nodeSide));
	});

	it('BUN SMOKE BYTES — a blob of 1.5 MiB read through gitBytes (cat-file, maxBuffer: Infinity) under Bun is every byte of it, as under Node (Design F §6; the build plan\'s risk B1)', () => {
		const R = jpwbRepo('bunbytes');
		const big = `${'0123456789abcdef'.repeat(64)}\n`.repeat(1536);
		R.write('src/big.txt', big);
		R.commit('a file of 1.5 MiB', ['src/big.txt']);
		const args = ['cat-file', 'blob', 'HEAD:./src/big.txt'];
		const bytes = gitBytes(R.root, args);
		const node = { length: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
		expect(node, 'under Node: every byte of the file').toEqual({ length: Buffer.byteLength(big), sha256: createHash('sha256').update(big).digest('hex') });
		const bun = underBun(
			[
				`const { gitBytes } = await import(${JSON.stringify(moduleUrl('census.ts'))});`,
				"const { createHash } = await import('node:crypto');",
				`const bytes = gitBytes(${JSON.stringify(R.root)}, ${JSON.stringify(args)});`,
				"process.stdout.write(JSON.stringify({ length: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }));"
			].join('\n')
		);
		expect(bun, 'under Bun: the same bytes').toEqual(node);
	});

	it("BUN SMOKE NOT UTF-8 — the check over a committed record folder whose sweep.json is not UTF-8: under Bun it gives the reds it gives under Node, the version read strictly, so that it does not parse and is no evidence, never a read error (Design F §3's READING, R11)", () => {
		const { R } = started('bunutf8', { 'src/a.ts': LINE_X + LINE_Y });
		const folder = recordFolderName('2026-12-18', R.head());
		// {"schema":"<0xff>"} and LF: JSON once its one byte that is not UTF-8 is decoded leniently (its schema then U+FFFD),
		// so that a reading that is not strict gives a red of its own ("its schema is ..."), never this one.
		R.write(`${RECORDS_DIR}/${folder}/sweep.json`, Uint8Array.from([0x7b, 0x22, 0x73, 0x63, 0x68, 0x65, 0x6d, 0x61, 0x22, 0x3a, 0x22, 0xff, 0x22, 0x7d, 0x0a]));
		R.commit('a sweep.json that is not UTF-8', [`${RECORDS_DIR}/${folder}/sweep.json`]);
		const node = controlProblems(gitPort(R.root), { today: CONTROL_DAY });
		expect(node.length > 0 && node.every((red) => !red.startsWith('READ:')) && node.some((red) => red.includes(folder) && red.includes('(it does not parse)')), `under Node: red, naming ${folder} as a version that does not parse, and no read error: ${JSON.stringify(node)}`).toBe(true);
		const bun = underBun(
			[
				`const { controlProblems } = await import(${JSON.stringify(moduleUrl('baseline-history.ts'))});`,
				`const { gitPort } = await import(${JSON.stringify(moduleUrl('census.ts'))});`,
				`process.stdout.write(JSON.stringify(controlProblems(gitPort(${JSON.stringify(R.root)}), { today: ${JSON.stringify(CONTROL_DAY)} })));`
			].join('\n')
		);
		expect(bun, 'under Bun: the same reds').toEqual(node);
	});

	it("BUN SMOKE PROMISOR — the partial-clone question gives git its pattern as one string under Bun and under Node, `^remote\\..+\\.promisor$` byte for byte (since Step 17's Sonar fix, S7780, the code writes it as String.raw), and a promisor remote is refused under both (Design F §6)", () => {
		const R = jpwbRepo('bunpromisor');
		R.git('config', 'remote.origin.promisor', 'yes');
		const port = gitPort(R.root);
		const asked: (readonly string[])[] = [];
		const refusals = environmentRefusals({
			...port,
			status: (args, input) => {
				asked.push(args);
				return port.status(args, input);
			}
		});
		const node = { patterns: asked.filter((args) => args.includes('--get-regexp')), refusals };
		expect(node, 'under Node: the pattern as written, and the promisor remote refused').toEqual({ patterns: [['config', '--type=bool', '--get-regexp', '^remote\\..+\\.promisor$']], refusals: [ENV_PARTIAL] });
		const bun = underBun(
			[
				`const { environmentRefusals } = await import(${JSON.stringify(moduleUrl('baseline-history.ts'))});`,
				`const { gitPort } = await import(${JSON.stringify(moduleUrl('census.ts'))});`,
				`const port = gitPort(${JSON.stringify(R.root)});`,
				'const asked = [];',
				'const refusals = environmentRefusals({ ...port, status: (args, input) => { asked.push(args); return port.status(args, input); } });',
				"process.stdout.write(JSON.stringify({ patterns: asked.filter((args) => args.includes('--get-regexp')), refusals }));"
			].join('\n')
		);
		expect(bun, 'under Bun: the same string reaches git, and the same refusal').toEqual(node);
	});

	it("BUN SMOKE CONFIG — clause 8's one reading of git's configuration gives git its pattern as one string under Bun and under Node, `^filter\\.unset\\.|^attr\\.tree$` byte for byte (the code writes it as String.raw, as PROMISOR's, since Sonar's S7780), and a filter driver named unset is red under both, the same one red (Design F 8.3 §6.8, Appendix K's 1 and 9)", () => {
		const R = jpwbRepo('bunconfig');
		R.git('config', 'filter.unset.clean', 'cat');
		/** Clause 8's red for the setting, in the words the attribute tests' ATTR_SAYS.filterUnset gives it (8.3). */
		const setRed =
			"ATTRIBUTES: git config sets filter.unset.clean, a filter driver named unset, which git runs for a filter=unset line though check-attr gives that file's filter as unset: remove it (git config --show-origin --get-all filter.unset.clean names the file that sets it)";
		const port = gitPort(R.root);
		const asked: (readonly string[])[] = [];
		const reds = controlProblems(
			{
				...port,
				status: (args, input) => {
					asked.push(args);
					return port.status(args, input);
				}
			},
			{ today: CONTROL_DAY }
		);
		const node = { patterns: asked.filter((args) => args.includes('-z') && args.includes('--get-regexp')), reds };
		expect(node, 'under Node: the pattern as written, asked once, and the setting red').toEqual({ patterns: [['config', '-z', '--get-regexp', '^filter\\.unset\\.|^attr\\.tree$']], reds: [setRed] });
		const bun = underBun(
			[
				`const { controlProblems } = await import(${JSON.stringify(moduleUrl('baseline-history.ts'))});`,
				`const { gitPort } = await import(${JSON.stringify(moduleUrl('census.ts'))});`,
				`const port = gitPort(${JSON.stringify(R.root)});`,
				'const asked = [];',
				`const reds = controlProblems({ ...port, status: (args, input) => { asked.push(args); return port.status(args, input); } }, { today: ${JSON.stringify(CONTROL_DAY)} });`,
				"process.stdout.write(JSON.stringify({ patterns: asked.filter((args) => args.includes('-z') && args.includes('--get-regexp')), reds }));"
			].join('\n')
		);
		expect(bun, 'under Bun: the same string reaches git, and the same red').toEqual(node);
	});

	it("BUN SMOKE A NAME BUN READS WITH THE NEXT AS ONE — `--first` through the command's main, on copies of one fixture, with an account name that holds U+FB01 (the names seam), a unit Bun's regular expressions read with a following character as one character: refused before the scan, which never starts, the red naming the unit by its code point and its place in the name, and never the name; under Bun it exits, prints and reports as under Node (Design F 8.8 §5.1; Appendix P: Bun reads a pair as one, reader (4); the lead's answers-30, 4)", () => {
		const R = jpwbRepo('bunname');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const names = [`some${cp(0xfb01)}one`];
		const refused =
			"one of the account's names holds U+FB01 at position 5, which Bun's regular expressions read with a following character as one character, so the redaction, which finds the account's names by such an expression, cannot be trusted to find it: sweep under an account whose names hold no such character";
		const node = firstNamedUnderNode(R.copy('bunnamenode').root, names);
		expect(node, 'under Node: refused before the scan, which never started').toEqual({ code: 2, out: '', err: `sonar:sweep refused: ${refused}\n`, report: { outcome: 'refused', mode: 'first', reasons: [refused] }, spawned: 0 });
		expect(firstNamedUnderBun(R.copy('bunnamebun').root, names), 'under Bun: the same exit, words and report, and no scan').toEqual(node);
	});

	it("BUN SMOKE A NAME AFTER A UNIT BUN READS WITH THE NEXT AS ONE — the redaction (redact) and the sweep's guard (guardProblems) find an account's name whose first unit is in U+FC00 to U+FFFF, the fullwidth A then bc, after U+FB01 and after a lone U+D800, units Bun's regular expressions read with a following character as one character, under Bun as under Node: the redaction cuts from the name to the line's end, and the guard is red on the record as it was and silent on what the redaction wrote (CONTROLS: a space and U+F7FF before the name, found; A before it, which is then no name, found under neither; the name some one, with U+FB01 and with a lone U+D800 in the place of its space, found under neither, and in x some one y found at 2); and a find that covers a unit the search blanked is dropped, so that a true find it overlaps stands: in a, U+FB01, a a the name a a is found at 2 alone, and in jo, U+FB01, jo jo the name jo jo at 3 alone; a supplied spelling with a final space finds an actual space and leaves an ending blanked unit untouched (Design F 8.8 §5.5; Appendix P: Bun reads a pair as one, reader (5); the lead's answers-31 and -32)", () => {
		const expected = AFTER_A_UNIT.map(({ what, text, at }) => [what, at === undefined ? text : `${text.slice(0, at)}<machine path>`, at === undefined ? [] : [NAME_IN_MESSAGE], []]);
		const node = AFTER_A_UNIT.map(({ what, text, name }) => [what, ...searched(text, name)]);
		expect(node, "under Node: what the redaction writes, and the guard's reds on the record before and after it").toEqual(expected);
		const bun = searchedUnderBun();
		expect(
			AFTER_A_UNIT.map(({ what }, i) => [what, ...(bun[i] ?? [])]),
			'under Bun: the same'
		).toEqual(node);
	});
});
