// JAN-TOOLCUR T0 — the toolchain instruments' predicted reds (DESIGN-toolchain-currency.md §7; roadmap T0).
//
// ⭐ EACH RED TRIPS ONE CONDITION AND ASSERTS ITS MESSAGE, AND EVERY OTHER CONDITION IS ASSERTED GREEN. A red that
// tripped two conditions would prove neither (two guards, one arrangement), so each test runs the REAL tree and
// overrides only the files its red is about (`--override=<path>=<file>`, scripts/toolchain/tree.ts), then asserts the
// whole verdict line by line: its condition FAILED, the others ok.
//
// ⚠ THE CONTROL COMES FIRST. The unmodified tree must pass every condition; without it a red could be the check failing
// on everything. It reads this machine (the Node on PATH, the running Bun, the Edge major, the SonarLint version, and,
// since JAN-SONARCM S4, git's version against its floor), so a machine that drifted reddens it — and `toolchain:check`,
// the gate's first step, has already failed for the same cause.
// ⭐ (package T1a) In the gate's own mode: in the floor lane (`JPWB_TOOLCHAIN_FLOOR_LANE=1`, the floor Node first on
// PATH) every check here runs in floor-lane mode, as the gate's first step does. T0 forced normal mode, so T1a's first
// floor lane failed condition 1 in all ten tests that spawn the check: the Node on PATH, 24.15.0, is not the day-to-day.
//
// Spawned under bun, as the gate runs them: the check reads peer ranges with Bun.semver and compares the running Bun.

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { GIT_FLOOR } from '../scripts/sonar/baseline-history.js';
import { parseMatrix } from '../scripts/toolchain/matrix.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TOOLCHAIN = join(ROOT, 'scripts', 'toolchain');
const TIMEOUT = 120_000;
const CONDITION_IDS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'steps'];

function scratch(): string {
	return mkdtempSync(join(tmpdir(), 'jan-toolcur-'));
}

function put(dir: string, name: string, text: string): string {
	const file = join(dir, name);
	mkdirSync(join(file, '..'), { recursive: true });
	writeFileSync(file, text);
	return file;
}

function real(rel: string): string {
	return readFileSync(join(ROOT, rel), 'utf8');
}

type Json = Record<string, unknown>;

function matrix(): Json {
	return JSON.parse(real('scripts/toolchain/matrix.json')) as Json;
}

function rowOf(m: Json, component: string): Json {
	const row = (m.packages as Json[]).find((p) => p.component === component);
	if (row === undefined) throw new Error(`no ${component} row`);
	return row;
}

function machineRow(m: Json, component: string): Json {
	const row = (m.machine as Json[]).find((t) => t.component === component);
	if (row === undefined) throw new Error(`no machine ${component} row`);
	return row;
}

/** Replace exactly one occurrence, or throw: a fixture that edits nothing would make its red a false one. */
function once(text: string, find: string, replace: string): string {
	const n = text.split(find).length - 1;
	if (n !== 1) throw new Error(`fixture: ${JSON.stringify(find)} occurs ${n} times, not once`);
	return text.replace(find, replace);
}

function run(script: string, args: readonly string[], env: NodeJS.ProcessEnv = {}): { status: number | null; out: string } {
	const r = spawnSync('bun', [join(TOOLCHAIN, script), ...args], {
		cwd: ROOT,
		encoding: 'utf8',
		env: { ...process.env, ...env },
		timeout: TIMEOUT - 10_000
	});
	return { status: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

function check(overrides: Record<string, string>): { status: number | null; out: string } {
	return run(
		'check.ts',
		Object.entries(overrides).map(([rel, file]) => `--override=${rel}=${file}`),
		// The gate's own mode, read as `check.ts` reads it (only '1' is floor-lane mode): never forced to normal mode.
		{ JPWB_TOOLCHAIN_FLOOR_LANE: process.env.JPWB_TOOLCHAIN_FLOOR_LANE === '1' ? '1' : '' }
	);
}

/** Each condition's verdict, from lines like `  2 installed tree and lock: ok (39 installed copies)`. */
function verdicts(out: string): string[] {
	const found: string[] = [];
	for (const line of out.split(/\r?\n/)) {
		const m = /^ {2}(\d|steps) [^:]+: (ok|FAILED)/.exec(line);
		if (m !== null) found.push(`${m[1]}: ${m[2]}`);
	}
	return found.sort((a, b) => a.localeCompare(b));
}

function onlyFailed(id: string): string[] {
	return CONDITION_IDS.map((c) => `${c}: ${c === id ? 'FAILED' : 'ok'}`).sort((a, b) => a.localeCompare(b));
}

/**
 * (JAN-SONARCM S4) Every failure line one condition printed, each without its `      - `: the whole list, which a red
 * asserts whole, so that a red of its own words beside another is not passed as the one asserted.
 */
function failuresOf(out: string, id: string): string[] {
	const lines = out.split(/\r?\n/);
	const at = lines.findIndex((line) => line.startsWith(`  ${id} `) && /: (?:ok|FAILED)/.test(line));
	if (at < 0) return [`(no verdict line for condition ${id})`];
	const found: string[] = [];
	for (const line of lines.slice(at + 1)) {
		if (!line.startsWith('      - ')) break;
		found.push(line.slice('      - '.length));
	}
	return found;
}

describe('JAN-TOOLCUR T0 — toolchain:check, one condition per red', () => {
	it('CONTROL — the unmodified tree passes every condition', { timeout: TIMEOUT }, () => {
		const r = check({});
		expect(verdicts(r.out)).toEqual(onlyFailed('none'));
		expect(r.out).toContain('toolchain:check — every condition holds');
		expect(r.status).toBe(0);
	});

	it('2 — the lock and the tree hold turbo 2.11.11 while the matrix records 2.10.4', { timeout: TIMEOUT }, () => {
		const dir = scratch();
		const lock = put(dir, 'bun.lock', once(real('bun.lock'), '"turbo@2.10.4"', '"turbo@2.11.11"'));
		const installed = JSON.parse(real('node_modules/turbo/package.json')) as Json;
		installed.version = '2.11.11';
		const tree = put(dir, 'turbo-package.json', JSON.stringify(installed));
		const r = check({ 'bun.lock': lock, 'node_modules/turbo/package.json': tree });
		expect(verdicts(r.out)).toEqual(onlyFailed('2'));
		expect(r.out).toContain('turbo: bun.lock resolves 2.11.11; the matrix records 2.10.4');
		expect(r.out).not.toContain('the installed node_modules/turbo is');
		expect(r.status).toBe(1);
	});

	it('2 — node_modules holds turbo 2.11.11 while the lock and the matrix hold 2.10.4', { timeout: TIMEOUT }, () => {
		const dir = scratch();
		const installed = JSON.parse(real('node_modules/turbo/package.json')) as Json;
		installed.version = '2.11.11';
		const tree = put(dir, 'turbo-package.json', JSON.stringify(installed));
		const r = check({ 'node_modules/turbo/package.json': tree });
		expect(verdicts(r.out)).toEqual(onlyFailed('2'));
		expect(r.out).toContain('turbo: the installed node_modules/turbo is 2.11.11; bun.lock records 2.10.4');
		expect(r.status).toBe(1);
	});

	it('3 — a caret where the matrix records exact: elkjs ^0.11.1', { timeout: TIMEOUT }, () => {
		const dir = scratch();
		const app = put(dir, 'app-package.json', once(real('apps/rph-demo/package.json'), '"elkjs": "0.11.1"', '"elkjs": "^0.11.1"'));
		const r = check({ 'apps/rph-demo/package.json': app });
		expect(verdicts(r.out)).toEqual(onlyFailed('3'));
		expect(r.out).toContain('elkjs is declared ^0.11.1 in apps/rph-demo/package.json; its pin style is exact');
		expect(r.status).toBe(1);
	});

	it('1 — the matrix records Bun 1.3.13 (devEngines agrees, so condition 3 stays green)', { timeout: TIMEOUT }, () => {
		const dir = scratch();
		const m = matrix();
		(m.bun as Json).version = '1.3.13';
		const root = JSON.parse(real('package.json')) as Json;
		((root.devEngines as Json).packageManager as Json).version = '1.3.13';
		const r = check({
			'scripts/toolchain/matrix.json': put(dir, 'matrix.json', JSON.stringify(m)),
			'package.json': put(dir, 'package.json', JSON.stringify(root))
		});
		expect(verdicts(r.out)).toEqual(onlyFailed('1'));
		expect(r.out).toContain('the running Bun is 1.3.14; the matrix pins Bun 1.3.13');
		expect(r.status).toBe(1);
	});

	// ⭐ (roadmap T6) Edge's row is recorded only (check none): no lane runs it. The major probe is kept (the review reads
	// Edge through it too), so this red sets the row back to a major check and shows the probe still judges.
	it('7 — an Edge row checked by its major, recording 156, fails', { timeout: TIMEOUT }, () => {
		const dir = scratch();
		const m = matrix();
		Object.assign(machineRow(m, 'edge'), { check: 'major', observed: '156' });
		const r = check({ 'scripts/toolchain/matrix.json': put(dir, 'matrix.json', JSON.stringify(m)) });
		expect(verdicts(r.out)).toEqual(onlyFailed('7'));
		expect(r.out).toMatch(/Edge: the machine has major \d+ installed \([^)]*\); the matrix records 156/);
		expect(r.status).toBe(1);
	});

	it('7 — the matrix records a SonarLint other than the installed one', { timeout: TIMEOUT }, () => {
		const dir = scratch();
		const m = matrix();
		machineRow(m, 'sonarlint').observed = '6.2.0';
		const r = check({ 'scripts/toolchain/matrix.json': put(dir, 'matrix.json', JSON.stringify(m)) });
		expect(verdicts(r.out)).toEqual(onlyFailed('7'));
		expect(r.out).toMatch(/SonarLint: the machine has \S+ \(under ~\/\.devin\/extensions\); the matrix records 6\.2\.0/);
		expect(r.status).toBe(1);
	});

	it('7 — a matrix that checks no machine tool judged nothing, and fails (I6)', { timeout: TIMEOUT }, () => {
		const m = matrix();
		for (const t of m.machine as Json[]) t.check = 'none';
		const r = check({ 'scripts/toolchain/matrix.json': put(scratch(), 'matrix.json', JSON.stringify(m)) });
		expect(verdicts(r.out)).toEqual(onlyFailed('7'));
		expect(r.out).toContain('it judged 0 machine tools: a check over nothing fails (I6)');
		expect(r.status).toBe(1);
	});

	// ⭐ (JAN-SONARCM S4; Design F §6, the lead's answer to (m)) The matrix's git row is checked by its floor, 2.39: the
	// version its probe reads (machine-paths.json's executables.git) against the floor, part by part. Each test runs the
	// committed row, with the probe's command and arguments replaced by a stand-in that prints what a git would print,
	// and keeps the probe's own pattern, so that the pattern is what reads the version here as on the machine. Two change
	// one field of the row, so that the check is seen to read that field from the row (V16A-1): its floor, raised to
	// 2.40, and its probe, naming a stand-in beside machine-paths.json's own git, which this machine runs above the floor.
	function gitPrinting(text: string): { file: string; shown: string } {
		const paths = JSON.parse(real('scripts/toolchain/machine-paths.json')) as { executables: Record<string, Json> };
		const git = paths.executables.git;
		if (git === undefined) throw new Error('machine-paths.json has no git executable');
		const args = ['-e', `process.stdout.write(${JSON.stringify(text)})`];
		Object.assign(git, { command: 'node', args });
		return { file: put(scratch(), 'machine-paths.json', JSON.stringify(paths)), shown: ['node', ...args].join(' ') };
	}

	it('7 — a git older than the floor fails, naming it', { timeout: TIMEOUT }, () => {
		const r = check({ 'scripts/toolchain/machine-paths.json': gitPrinting('git version 2.38.1.windows.1\n').file });
		expect(verdicts(r.out)).toEqual(onlyFailed('7'));
		expect(failuresOf(r.out, '7')).toEqual(["git: the machine runs 2.38.1.windows.1; the matrix's floor is 2.39: install git 2.39 or newer"]);
		expect(r.status).toBe(1);
	});

	it('7 — CONTROL: a git at the floor, 2.39.0, passes', { timeout: TIMEOUT }, () => {
		const r = check({ 'scripts/toolchain/machine-paths.json': gitPrinting('git version 2.39.0\n').file });
		expect(verdicts(r.out)).toEqual(onlyFailed('none'));
		expect(r.out, 'the git row judged beside SonarLint').toContain('  7 machine tools: ok (2 machine tools)');
		expect(r.status).toBe(0);
	});

	it('7 — CONTROL: git 2.100.0 passes, its floor compared part by part, never as text', { timeout: TIMEOUT }, () => {
		const r = check({ 'scripts/toolchain/machine-paths.json': gitPrinting('git version 2.100.0\n').file });
		expect(verdicts(r.out)).toEqual(onlyFailed('none'));
		expect(r.out, 'the git row judged beside SonarLint').toContain('  7 machine tools: ok (2 machine tools)');
		expect(r.status).toBe(0);
	});

	it("7 — the git row's own floor is the one compared: a floor of 2.40 fails git 2.39.0, naming it", { timeout: TIMEOUT }, () => {
		const m = matrix();
		machineRow(m, 'git').floor = '2.40';
		const r = check({
			'scripts/toolchain/matrix.json': put(scratch(), 'matrix.json', JSON.stringify(m)),
			'scripts/toolchain/machine-paths.json': gitPrinting('git version 2.39.0\n').file
		});
		expect(verdicts(r.out)).toEqual(onlyFailed('7'));
		expect(failuresOf(r.out, '7')).toEqual(["git: the machine runs 2.39.0; the matrix's floor is 2.40: install git 2.40 or newer"]);
		expect(r.status).toBe(1);
	});

	it("7 — the git row's own probe is the one run: a probe naming a stand-in that prints 2.38.1 fails, naming it", { timeout: TIMEOUT }, () => {
		const m = matrix();
		machineRow(m, 'git').probe = 'git-stand-in';
		const paths = JSON.parse(real('scripts/toolchain/machine-paths.json')) as { executables: Record<string, Json> };
		const git = paths.executables.git;
		if (git === undefined) throw new Error('machine-paths.json has no git executable');
		paths.executables['git-stand-in'] = { ...git, command: 'node', args: ['-e', `process.stdout.write(${JSON.stringify('git version 2.38.1\n')})`] };
		const r = check({
			'scripts/toolchain/matrix.json': put(scratch(), 'matrix.json', JSON.stringify(m)),
			'scripts/toolchain/machine-paths.json': put(scratch(), 'machine-paths.json', JSON.stringify(paths))
		});
		expect(verdicts(r.out)).toEqual(onlyFailed('7'));
		expect(failuresOf(r.out, '7')).toEqual(["git: the machine runs 2.38.1; the matrix's floor is 2.39: install git 2.39 or newer"]);
		expect(r.status).toBe(1);
	});

	it('7 — a floor row whose probe prints nothing fails, naming the probe', { timeout: TIMEOUT }, () => {
		const probe = gitPrinting('');
		const r = check({ 'scripts/toolchain/machine-paths.json': probe.file });
		expect(verdicts(r.out)).toEqual(onlyFailed('7'));
		expect(failuresOf(r.out, '7')).toEqual([
			`git: \`${probe.shown}\` printed no version that git version (\\S+) reads; the matrix's floor is 2.39: install git 2.39 or newer`
		]);
		expect(r.status).toBe(1);
	});

	it('7 — a floor row whose probe prints no version it can compare (git version unknown) fails', { timeout: TIMEOUT }, () => {
		const probe = gitPrinting('git version unknown\n');
		const r = check({ 'scripts/toolchain/machine-paths.json': probe.file });
		expect(verdicts(r.out)).toEqual(onlyFailed('7'));
		expect(failuresOf(r.out, '7')).toEqual([
			`git: \`${probe.shown}\` printed no version that git version (\\S+) reads; the matrix's floor is 2.39: install git 2.39 or newer`
		]);
		expect(r.status).toBe(1);
	});

	it('7 — a floor row whose probe machine-paths.json does not name fails', { timeout: TIMEOUT }, () => {
		const paths = JSON.parse(real('scripts/toolchain/machine-paths.json')) as { executables: Record<string, Json> };
		delete paths.executables.git;
		const r = check({ 'scripts/toolchain/machine-paths.json': put(scratch(), 'machine-paths.json', JSON.stringify(paths)) });
		expect(verdicts(r.out)).toEqual(onlyFailed('7'));
		expect(failuresOf(r.out, '7')).toEqual([
			'git: machine-paths.json has no executable "git", the row\'s probe, so nothing is compared with its floor 2.39: add it to machine-paths.json\'s executables'
		]);
		expect(r.status).toBe(1);
	});

	// (JAN-SONARCM S4) A floor check is the row's, not git's alone: a floor row carries its own floor and probe (Design F
	// §6 and the build plan speak of git's row only; the reading is the builder's). So python's row, set to one here as
	// the Edge test above sets a major check, is judged by its check alone, and each of its reds names python and its
	// floor, never git's (R16A-2): its probe a stand-in printing `text`, or none in machine-paths.json.
	function pythonFloor(text: string | undefined): { overrides: Record<string, string>; shown: string } {
		const m = matrix();
		Object.assign(machineRow(m, 'python'), { check: 'floor', floor: '3.9' });
		const paths = JSON.parse(real('scripts/toolchain/machine-paths.json')) as { executables: Record<string, Json> };
		const python = paths.executables.python;
		if (python === undefined) throw new Error('machine-paths.json has no python executable');
		const args = ['-e', `process.stdout.write(${JSON.stringify(text ?? '')})`];
		if (text === undefined) delete paths.executables.python;
		else Object.assign(python, { command: 'node', args });
		const overrides = {
			'scripts/toolchain/matrix.json': put(scratch(), 'matrix.json', JSON.stringify(m)),
			'scripts/toolchain/machine-paths.json': put(scratch(), 'machine-paths.json', JSON.stringify(paths))
		};
		return { overrides, shown: ['node', ...args].join(' ') };
	}

	it("7 — a floor row other than git's is judged by its floor, in its own name: python's, floor 3.9, fails at 3.8.10", { timeout: TIMEOUT }, () => {
		const r = check(pythonFloor('Python 3.8.10\n').overrides);
		expect(verdicts(r.out)).toEqual(onlyFailed('7'));
		expect(failuresOf(r.out, '7')).toEqual(["python: the machine runs 3.8.10; the matrix's floor is 3.9: install python 3.9 or newer"]);
		expect(r.status).toBe(1);
	});

	it("7 — a floor row other than git's whose probe prints nothing fails, in its own name: python's", { timeout: TIMEOUT }, () => {
		const probe = pythonFloor('');
		const r = check(probe.overrides);
		expect(verdicts(r.out)).toEqual(onlyFailed('7'));
		expect(failuresOf(r.out, '7')).toEqual([
			`python: \`${probe.shown}\` printed no version that Python (\\S+) reads; the matrix's floor is 3.9: install python 3.9 or newer`
		]);
		expect(r.status).toBe(1);
	});

	it("7 — a floor row other than git's whose probe machine-paths.json does not name fails, in its own name: python's", { timeout: TIMEOUT }, () => {
		const r = check(pythonFloor(undefined).overrides);
		expect(verdicts(r.out)).toEqual(onlyFailed('7'));
		expect(failuresOf(r.out, '7')).toEqual([
			'python: machine-paths.json has no executable "python", the row\'s probe, so nothing is compared with its floor 3.9: add it to machine-paths.json\'s executables'
		]);
		expect(r.status).toBe(1);
	});

	it('4 — typescript 7.0.2 in the matrix, the lock, the tree and the manifests fails only the peer check', { timeout: TIMEOUT }, () => {
		const dir = scratch();
		const m = matrix();
		const ts = rowOf(m, 'typescript');
		ts.locked = '7.0.2';
		ts.declared = { '.': '7.0.2', 'apps/rph-demo': '7.0.2' };
		const installed = JSON.parse(real('node_modules/typescript/package.json')) as Json;
		installed.version = '7.0.2';
		const r = check({
			'scripts/toolchain/matrix.json': put(dir, 'matrix.json', JSON.stringify(m)),
			'bun.lock': put(dir, 'bun.lock', once(real('bun.lock'), '"typescript@5.9.3"', '"typescript@7.0.2"')),
			'node_modules/typescript/package.json': put(dir, 'ts-package.json', JSON.stringify(installed)),
			'package.json': put(dir, 'package.json', once(real('package.json'), '"typescript": "5.9.3"', '"typescript": "7.0.2"')),
			'apps/rph-demo/package.json': put(
				dir,
				'app-package.json',
				once(real('apps/rph-demo/package.json'), '"typescript": "5.9.3"', '"typescript": "7.0.2"')
			)
		});
		expect(verdicts(r.out)).toEqual(onlyFailed('4'));
		expect(r.out).toMatch(/typescript-eslint \S+ declares peer typescript >=\S+ <6\.1\.0; it resolves typescript 7\.0\.2/);
		expect(r.status).toBe(1);
	});

	it('5 — the VS Code floor 1.122.0 runs Node 22.22.1, below a floor of 24.15.0', { timeout: TIMEOUT }, () => {
		const dir = scratch();
		const m = matrix();
		(m.node as Json).floor = '24.15.0';
		Object.assign(m.vscode as Json, { floor: '1.122.0', floorElectron: '39.8.8', floorNode: '22.22.1' });
		const root = JSON.parse(real('package.json')) as Json;
		(root.engines as Json).node = '>=24.15.0';
		const r = check({
			'scripts/toolchain/matrix.json': put(dir, 'matrix.json', JSON.stringify(m)),
			'package.json': put(dir, 'package.json', JSON.stringify(root))
		});
		expect(verdicts(r.out)).toEqual(onlyFailed('5'));
		expect(r.out).toContain('the VS Code floor 1.122.0 runs Node 22.22.1 (Electron 39.8.8), below the Node floor 24.15.0');
		expect(r.out).not.toContain('the day-to-day Node');
		expect(r.status).toBe(1);
	});

	it('steps — a gate step that runs `bun --bun vitest run` where the matrix records node', { timeout: TIMEOUT }, () => {
		const dir = scratch();
		const manifest = once(
			real('package.json'),
			'"test:coverage": "vitest run --coverage --maxWorkers=4"',
			'"test:coverage": "bun --bun vitest run --coverage --maxWorkers=4"'
		);
		const r = check({ 'package.json': put(dir, 'package.json', manifest) });
		expect(verdicts(r.out)).toEqual(onlyFailed('steps'));
		expect(r.out).toContain("gate:fast step 'bun run test:coverage' runs on bun");
		expect(r.out).toContain('the matrix records node');
		expect(r.status).toBe(1);
	});

	it('8 — an empty matrix fails, and nothing else is compared', { timeout: TIMEOUT }, () => {
		const r = check({ 'scripts/toolchain/matrix.json': put(scratch(), 'matrix.json', '') });
		expect(verdicts(r.out)).toEqual(['8: FAILED']);
		expect(r.out).toContain('scripts/toolchain/matrix.json is missing or empty');
		expect(r.status).toBe(1);
	});

	it('8 — a machine-path root that names a user is refused', { timeout: TIMEOUT }, () => {
		const paths = JSON.parse(real('scripts/toolchain/machine-paths.json')) as Json;
		(paths.sonarlint as Json).roots = ['C:/Users/someone/.devin/extensions'];
		const r = check({ 'scripts/toolchain/machine-paths.json': put(scratch(), 'machine-paths.json', JSON.stringify(paths)) });
		expect(verdicts(r.out)).toEqual(['8: FAILED']);
		expect(r.out).toContain('names a user');
		expect(r.status).toBe(1);
	});

	// ── 9 (roadmap T6): the e2e browser, each limb alone ──
	const LIVE = 'apps/rph-demo/playwright.live.config.ts';
	const LIVE_EXEC = 'apps/rph-demo/playwright.live-exec.config.ts';
	const E2E = 'apps/rph-demo/playwright.config.ts';
	const PROJECTS = "use: { ...devices['Desktop Chrome'] } }],";
	function shown(): string {
		const e = matrix().e2eBrowser as Json;
		return `the e2e browser is Playwright's own Chromium ${String(e.browserVersion)} (revision ${String(e.revision)})`;
	}

	it("9 — a config naming channel: 'msedge' fails, naming the config and the browser", { timeout: TIMEOUT }, () => {
		const text = once(real(E2E), PROJECTS, "use: { ...devices['Desktop Chrome'], channel: 'msedge' } }],");
		const r = check({ [E2E]: put(scratch(), 'playwright.config.ts', text) });
		expect(verdicts(r.out)).toEqual(onlyFailed('9'));
		expect(r.out).toMatch(/apps\/rph-demo\/playwright\.config\.ts:\d+ sets a browser channel \(.*msedge.*\)/);
		expect(r.out).toContain(`${shown()}, which no channel selects`);
		expect(r.status).toBe(1);
	});

	it('9 — a config setting an executablePath fails', { timeout: TIMEOUT }, () => {
		const text = once(real(LIVE_EXEC), PROJECTS, "use: { ...devices['Desktop Chrome'], launchOptions: { executablePath: 'C:/x/chrome.exe' } } }],");
		const r = check({ [LIVE_EXEC]: put(scratch(), 'playwright.live-exec.config.ts', text) });
		expect(verdicts(r.out)).toEqual(onlyFailed('9'));
		expect(r.out).toMatch(/apps\/rph-demo\/playwright\.live-exec\.config\.ts:\d+ sets an executablePath/);
		expect(r.status).toBe(1);
	});

	it("9 — browsers.json at a revision other than the row's fails", { timeout: TIMEOUT }, () => {
		const rel = 'node_modules/playwright-core/browsers.json';
		const b = JSON.parse(real(rel)) as { browsers: Json[] };
		const chromium = b.browsers.find((x) => x.name === 'chromium');
		if (chromium === undefined) throw new Error('no chromium in browsers.json');
		const recorded = String((matrix().e2eBrowser as Json).revision);
		chromium.revision = '9999';
		const r = check({ [rel]: put(scratch(), 'browsers.json', JSON.stringify(b)) });
		expect(verdicts(r.out)).toEqual(onlyFailed('9'));
		expect(r.out).toContain(`the e2e browser's revision is 9999 in the tree; the matrix records ${recorded}`);
		expect(r.status).toBe(1);
	});

	it('9 — the row missing a config that is on disk fails', { timeout: TIMEOUT }, () => {
		const m = matrix();
		const e = m.e2eBrowser as Json;
		e.configs = (e.configs as string[]).filter((c) => c !== LIVE);
		const r = check({ 'scripts/toolchain/matrix.json': put(scratch(), 'matrix.json', JSON.stringify(m)) });
		expect(verdicts(r.out)).toEqual(onlyFailed('9'));
		expect(r.out).toContain(`${LIVE} is a Playwright config the matrix's e2e browser row does not list`);
		expect(r.status).toBe(1);
	});

	it('9 — the row naming a config that is not there fails', { timeout: TIMEOUT }, () => {
		const m = matrix();
		const e = m.e2eBrowser as Json;
		e.configs = [...(e.configs as string[]), 'apps/rph-demo/playwright.gone.config.ts'];
		const r = check({ 'scripts/toolchain/matrix.json': put(scratch(), 'matrix.json', JSON.stringify(m)) });
		expect(verdicts(r.out)).toEqual(onlyFailed('9'));
		expect(r.out).toContain("the matrix's e2e browser row lists apps/rph-demo/playwright.gone.config.ts, which is not there");
		expect(r.status).toBe(1);
	});

	it('9 — a row that lists no config judged none, and fails (I6)', { timeout: TIMEOUT }, () => {
		const m = matrix();
		(m.e2eBrowser as Json).configs = [];
		const r = check({ 'scripts/toolchain/matrix.json': put(scratch(), 'matrix.json', JSON.stringify(m)) });
		expect(verdicts(r.out)).toEqual(onlyFailed('9'));
		expect(r.out).toContain("the matrix's e2e browser row lists no Playwright config, so it would judge none (I6)");
		expect(r.status).toBe(1);
	});

	it("9 — CONTROL: a comment that names channel: sets nothing, and condition 9 holds", { timeout: TIMEOUT }, () => {
		const text = once(real(E2E), PROJECTS, `${PROJECTS} // it ran on channel: 'msedge' before T6`);
		const r = check({ [E2E]: put(scratch(), 'playwright.config.ts', text) });
		expect(verdicts(r.out)).toEqual(onlyFailed('none'));
		expect(r.status).toBe(0);
	});

	it('8 — a matrix whose e2eBrowser row lacks its revision is refused', { timeout: TIMEOUT }, () => {
		const m = matrix();
		delete (m.e2eBrowser as Json).revision;
		const r = check({ 'scripts/toolchain/matrix.json': put(scratch(), 'matrix.json', JSON.stringify(m)) });
		expect(verdicts(r.out)).toEqual(['8: FAILED']);
		expect(r.out).toContain('e2eBrowser: no revision');
		expect(r.status).toBe(1);
	});

	// ⭐ (JAN-SONARCM S4; Design F §6, the lead's answer to (m)) A row checked by its floor names the floor its check
	// compares, in numeric parts alone, and the probe that asks the machine its version; each missing one is refused in
	// its own words, the whole list asserted. Each sets the row's check itself, so it reads the loader alone.
	function floorRow(m: Json, fields: Json, drop: readonly string[] = []): Json {
		const git = Object.assign(machineRow(m, 'git'), { check: 'floor', floor: '2.39', probe: 'git' }, fields);
		for (const f of drop) delete git[f];
		return m;
	}

	it('8 — a floor row with no floor is refused', { timeout: TIMEOUT }, () => {
		const m = floorRow(matrix(), {}, ['floor']);
		const r = check({ 'scripts/toolchain/matrix.json': put(scratch(), 'matrix.json', JSON.stringify(m)) });
		expect(verdicts(r.out)).toEqual(['8: FAILED']);
		expect(failuresOf(r.out, '8')).toEqual(['the matrix is not usable: machine git: check "floor" names no floor']);
		expect(r.status).toBe(1);
	});

	it('8 — a floor row whose floor has text after its numbers (2.39+) is refused', { timeout: TIMEOUT }, () => {
		const m = floorRow(matrix(), { floor: '2.39+' });
		const r = check({ 'scripts/toolchain/matrix.json': put(scratch(), 'matrix.json', JSON.stringify(m)) });
		expect(verdicts(r.out)).toEqual(['8: FAILED']);
		expect(failuresOf(r.out, '8')).toEqual(['the matrix is not usable: machine git: floor is "2.39+", not a string of numeric parts such as "2.39"']);
		expect(r.status).toBe(1);
	});

	it('8 — a floor row whose floor is written as engines writes one (>=2.39) is refused', { timeout: TIMEOUT }, () => {
		const m = floorRow(matrix(), { floor: '>=2.39' });
		const r = check({ 'scripts/toolchain/matrix.json': put(scratch(), 'matrix.json', JSON.stringify(m)) });
		expect(verdicts(r.out)).toEqual(['8: FAILED']);
		expect(failuresOf(r.out, '8')).toEqual(['the matrix is not usable: machine git: floor is ">=2.39", not a string of numeric parts such as "2.39"']);
		expect(r.status).toBe(1);
	});

	it('8 — a floor row whose floor is a number (2.39), not a string, is refused', { timeout: TIMEOUT }, () => {
		const m = floorRow(matrix(), { floor: 2.39 });
		const r = check({ 'scripts/toolchain/matrix.json': put(scratch(), 'matrix.json', JSON.stringify(m)) });
		expect(verdicts(r.out)).toEqual(['8: FAILED']);
		expect(failuresOf(r.out, '8')).toEqual(['the matrix is not usable: machine git: floor is 2.39, not a string of numeric parts such as "2.39"']);
		expect(r.status).toBe(1);
	});

	it('8 — a floor row with no probe is refused', { timeout: TIMEOUT }, () => {
		const m = floorRow(matrix(), {}, ['probe']);
		const r = check({ 'scripts/toolchain/matrix.json': put(scratch(), 'matrix.json', JSON.stringify(m)) });
		expect(verdicts(r.out)).toEqual(['8: FAILED']);
		expect(failuresOf(r.out, '8')).toEqual(['the matrix is not usable: machine git: check "floor" names no probe']);
		expect(r.status).toBe(1);
	});

	// (JAN-SONARCM S4) The loader's floor-row rules are the row's too, as condition 7's are (R16A-2's general form):
	// python's row, set to a floor check with no floor, is refused in its own name.
	it("8 — a floor row other than git's with no floor is refused, in its own name: python's", { timeout: TIMEOUT }, () => {
		const m = matrix();
		machineRow(m, 'python').check = 'floor';
		const r = check({ 'scripts/toolchain/matrix.json': put(scratch(), 'matrix.json', JSON.stringify(m)) });
		expect(verdicts(r.out)).toEqual(['8: FAILED']);
		expect(failuresOf(r.out, '8')).toEqual(['the matrix is not usable: machine python: check "floor" names no floor']);
		expect(r.status).toBe(1);
	});
});

// ⭐ (JAN-SONARCM S4; Design F §6, the lead's answer to (m)) One floor, two readers: the Sonar records' reader refuses a
// git below GIT_FLOOR, and the matrix's git row is checked by the same floor through the git probe, as
// verif/sonar-records.test.ts holds the expected kinds' SonarJS to the matrix's pin. The matrix is read by the loader
// `toolchain:check` reads it with.
describe("JAN-SONARCM S4 — the git floor, one value for the matrix and the Sonar records' reader", () => {
	it("GIT FLOOR TIE — the matrix's git row is checked by its floor, GIT_FLOOR, through the git probe", () => {
		const git = parseMatrix(real('scripts/toolchain/matrix.json')).machine.find((t) => t.component === 'git');
		expect({ check: git?.check, floor: git?.floor, probe: git?.probe }).toEqual({ check: 'floor', floor: GIT_FLOOR, probe: 'git' });
	});
});

describe('JAN-TOOLCUR T0 — the boundary population guard, each limb alone', () => {
	const a = 'packages/rph-x/src/a.ts';
	const b = 'packages/rph-x/src/b.ts';
	const c = 'packages/rph-x/src/c.ts';

	function guard(cruised: readonly string[], census: readonly string[]): { status: number | null; out: string } {
		const dir = scratch();
		const cruise = put(dir, 'cruise.json', JSON.stringify({ modules: cruised.map((source) => ({ source })) }));
		const list = put(dir, 'census.txt', `${census.join('\n')}\n`);
		return run('boundary.ts', [`--cruise=${cruise}`, `--census=${list}`]);
	}

	function limbs(out: string): string[] {
		return out.split(/\r?\n/).filter((l) => l.startsWith('  - '));
	}

	it('CONTROL — the cruise and the census agree', { timeout: TIMEOUT }, () => {
		const r = guard([a, b, 'node:fs'], [b, a]);
		expect(r.out).toContain('2 package source files cruised, equal to the 2 git tracks');
		expect(r.status).toBe(0);
	});

	it('0 package modules cruised', { timeout: TIMEOUT }, () => {
		const r = guard(['node:fs', 'apps/x.ts'], [a]);
		expect(limbs(r.out)).toEqual(['  - dependency-cruiser cruised 0 package modules: a boundary check over nothing (F-7, I6)']);
		expect(r.status).toBe(1);
	});

	it('a census path the cruise lacks', { timeout: TIMEOUT }, () => {
		const r = guard([a], [a, b]);
		expect(limbs(r.out)).toEqual([`  - 1 tracked package source file(s) were not cruised: ${b}`]);
		expect(r.status).toBe(1);
	});

	it('a cruised path outside the census', { timeout: TIMEOUT }, () => {
		const r = guard([a, c], [a]);
		expect(limbs(r.out)).toEqual([`  - 1 cruised path(s) are not tracked package source: ${c}`]);
		expect(r.status).toBe(1);
	});

	it('a path the cruise lists twice', { timeout: TIMEOUT }, () => {
		const r = guard([a, a], [a]);
		expect(limbs(r.out)).toEqual([`  - the cruise lists 1 path(s) more than once: ${a} (2 times)`]);
		expect(r.status).toBe(1);
	});
});

describe('JAN-TOOLCUR T0 — the generator and the review', () => {
	it('the committed matrix and its page are one generation of themselves', { timeout: TIMEOUT }, () => {
		const r = run('generate.ts', ['--check']);
		expect(r.out).toContain('the matrix and its page are current');
		expect(r.status).toBe(0);
	});

	it('CONTROL — --check reports a matrix whose generated fields are stale', { timeout: TIMEOUT }, () => {
		const m = matrix();
		rowOf(m, 'turbo').locked = '0.0.0';
		const r = run('generate.ts', ['--check', `--override=scripts/toolchain/matrix.json=${put(scratch(), 'matrix.json', `${JSON.stringify(m, null, '\t')}\n`)}`]);
		expect(r.out).toContain('not current: scripts/toolchain/matrix.json');
		expect(r.status).toBe(1);
	});

	it("T6 — --check reports a matrix whose e2e browser facts browsers.json has moved", { timeout: TIMEOUT }, () => {
		const rel = 'node_modules/playwright-core/browsers.json';
		const b = JSON.parse(real(rel)) as { browsers: Json[] };
		const shell = b.browsers.find((x) => x.name === 'chromium-headless-shell');
		if (shell === undefined) throw new Error('no chromium-headless-shell in browsers.json');
		shell.revision = '9999';
		const r = run('generate.ts', ['--check', `--override=${rel}=${put(scratch(), 'browsers.json', JSON.stringify(b))}`]);
		expect(r.out).toContain('not current: scripts/toolchain/matrix.json');
		expect(r.status).toBe(1);
	});

	function review(lockedEslintJs: string, eslintEol: string): string {
		const dir = scratch();
		const saved = join(dir, 'saved');
		put(
			saved,
			'npm/@eslint__js.json',
			JSON.stringify({
				'dist-tags': { latest: '10.0.1' },
				versions: { '9.39.5': {}, '10.0.0': { deprecated: 'This version should not be used.' }, '10.0.1': {} }
			})
		);
		put(saved, 'endoflife/eslint.json', JSON.stringify({ result: { releases: [{ name: '9', eolFrom: eslintEol }] } }));
		const m = matrix();
		rowOf(m, '@eslint/js').locked = lockedEslintJs;
		const out = join(dir, 'review.md');
		const r = run('review.ts', [
			`--offline=${saved}`,
			'--today=2026-11-16',
			`--out=${out}`,
			`--override=scripts/toolchain/matrix.json=${put(dir, 'matrix.json', JSON.stringify(m))}`
		]);
		expect(r.status).toBe(0);
		return readFileSync(out, 'utf8');
	}

	it('flags @eslint/js 10.0.0, which npm marks deprecated, and an end of life within 90 days', { timeout: TIMEOUT }, () => {
		const text = review('10.0.0', '2026-12-16');
		expect(text).toContain('- DEPRECATED: @eslint/js 10.0.0, the locked version, is marked deprecated by npm: "This version should not be used."');
		expect(text).toContain('- END OF LIFE WITHIN 90 DAYS: eslint (eslint 9) ends 2026-12-16, in 30 days');
	});

	it('CONTROL — the same responses raise neither flag for 9.39.5 and an end of life 197 days away', { timeout: TIMEOUT }, () => {
		const text = review('9.39.5', '2027-06-01');
		expect(text).not.toContain('DEPRECATED:');
		expect(text).not.toContain('END OF LIFE');
		expect(text).toContain('| eslint | eslint 9 | end of life 2027-06-01 (197 days) |');
	});
});
