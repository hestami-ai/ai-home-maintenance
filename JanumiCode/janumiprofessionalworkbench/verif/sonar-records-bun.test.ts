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
 * Design F 8.3's build added, holds clause 8's pattern the same way.
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { readReport } from '../scripts/monthly-due.js';
import { BASELINE_FILE, OPERATIONS_PAGE, recordFolderName, RECORDS_DIR } from '../scripts/sonar/baseline.js';
import { controlProblems, environmentRefusals } from '../scripts/sonar/baseline-history.js';
import { gitBytes, gitPort } from '../scripts/sonar/census.js';
import { REGISTER_FILE } from '../scripts/sonar/exceptions.js';
import { main as sweepMain } from '../scripts/sonar/sweep.js';
import { CONTROL_DAY, ENV_PARTIAL, FIT_SAYS, jpwbRepo, LINE_W, LINE_X, LINE_Y, pinEntry, setExceptions, started, type JpwbRepo } from './sonar-records-fixture.js';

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
	const r = spawnSync('bun', ['--eval', driver], { cwd: ROOT, encoding: 'utf8', timeout: 50_000, windowsHide: true });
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
});
