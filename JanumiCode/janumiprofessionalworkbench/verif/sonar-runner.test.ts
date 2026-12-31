/**
 * The Sonar runner's committed checks (JAN-SONARCM D-1; roadmap S1): the scope census (V-3(a)), no machine path in
 * the tooling (V-2), and every decision the runner makes before and while it drives the engine — the pinned engine
 * (V-1's four limbs), the rule set and the server's echo of it (V-4's mechanism), the census's files and tsconfigs,
 * and the output folder (V-20, J4). Each predicted red is a fixture that fails alone, with its own message, while the
 * real inputs pass. The runs of the real engine are one-off proofs saved with the server's echo, not tests here.
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, posix as posixPath, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import {
	fieldKind,
	guardProblems,
	recordJson,
	redact,
	redactedReadmeBytes,
	redactRecordFile,
	scopeSettingsHash,
	SWEEP_SCHEMA,
	type RedactionContext
} from '../scripts/sonar/baseline.js';
import { trackedFiles } from '../scripts/sonar/census.js';
import { engineOfRecord, main as engineMain } from '../scripts/sonar/engine.js';
import { CENSUS_FILE, censusDrift, censusOf, PROPERTIES_FILE, sonarPattern, type Census } from '../scripts/sonar/scope.js';

type Core = typeof import('../scripts/sonar/runner-core.cjs');
type RunnerCli = typeof import('../scripts/sonar/batch-runner.cjs');

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const load = createRequire(import.meta.url);
const core = load('../scripts/sonar/runner-core.cjs') as Core;
const cli = load('../scripts/sonar/batch-runner.cjs') as RunnerCli;

const read = (rel: string): string => readFileSync(join(ROOT, rel), 'utf8');
/** A backslash, built, so that no sample path here is written as a machine path. */
const BACKSLASH = String.fromCodePoint(92);

const fwd = (drive: string, ...parts: string[]): string => [`${drive}:`, ...parts].join('/');
const bwd = (drive: string, ...parts: string[]): string => [`${drive}:`, ...parts].join(BACKSLASH);
const fileUri = (drive: string, ...parts: string[]): string => new URL(`file:///${fwd(drive, ...parts)}`).href;
const committedCensus = JSON.parse(read(CENSUS_FILE)) as Census;
const properties = read(PROPERTIES_FILE);
const matrix = JSON.parse(read('scripts/toolchain/matrix.json')) as unknown;
const machinePaths = JSON.parse(read('scripts/toolchain/machine-paths.json')) as { sonarlint: Record<string, unknown> };
const pins = core.pinsFromMatrix(matrix);

const scratch: string[] = [];
function tempDir(label: string): string {
	const d = mkdtempSync(join(tmpdir(), `jpwb-sonar-${label}-`));
	scratch.push(d);
	return d;
}
afterAll(() => {
	for (const d of scratch) rmSync(d, { recursive: true, force: true });
});

/**
 * The global configuration the tests' own fixture git reads here (treeFixture's), never the runner's: an empty file in
 * this file's scratch folder, with no system configuration (GIT_CONFIG_NOSYSTEM), so that a key the user's global or
 * system file sets (core.hooksPath to a hook that refuses every commit, measured: ROUTES every field was red under it)
 * reaches no fixture. The runner's own calls read the user's configuration (F:L897).
 */
const OWN_GIT_CONFIG = join(tempDir('gitconfig'), 'empty.gitconfig');
writeFileSync(OWN_GIT_CONFIG, '');

/** The refusal message a call throws; fails the test when it throws nothing or something else. */
function refusalOf(fn: () => unknown): string {
	try {
		fn();
	} catch (e) {
		expect(e).toBeInstanceOf(core.Refusal);
		return (e as Error).message;
	}
	throw new Error('expected a refusal, and the call returned');
}

describe('the scope census (V-3(a))', () => {
	const tracked = trackedFiles(ROOT);
	const fresh = censusOf(properties, tracked);

	it('is exactly what sonar-project.properties selects from the tracked files', () => {
		expect(censusDrift(committedCensus, fresh)).toEqual([]);
	});

	it('PREDICTED RED: a new scripts/*.ts not in the census is named, with the command that fixes it', () => {
		const grown = censusOf(properties, [...tracked, 'scripts/sonar-census-red.ts']);
		expect(censusDrift(committedCensus, grown)).toEqual([
			`${CENSUS_FILE}: 1 file(s) in scope but not in the census: scripts/sonar-census-red.ts. Run \`bun run sonar:census\` and commit the result.`
		]);
	});

	it('PREDICTED RED: a census file that left the scope is named', () => {
		const gone = committedCensus.files[0] ?? '';
		const shrunk = censusOf(
			properties,
			tracked.filter((p) => p !== gone)
		);
		expect(censusDrift(committedCensus, shrunk)).toEqual([
			`${CENSUS_FILE}: 1 file(s) in the census but no longer in scope: ${gone}. Run \`bun run sonar:census\` and commit the result.`
		]);
	});

	it('leaves out the tests, the .svelte files and the excluded folders, and keeps the analysable suffixes', () => {
		const leftOut = censusOf(properties, ['apps/a/b.test.ts', 'apps/a/c.svelte', 'apps/a/dist/d.js', 'apps/a/__tests__/e.ts', 'apps/a/f.md', 'apps/a/g.cjs', 'docs/h.ts']);
		expect(leftOut.files).toEqual(['apps/a/g.cjs']);
		expect(leftOut.counts.leftOut).toEqual({
			'.svelte (no analyzer)': 1,
			'excluded by **/*.test.ts': 1,
			'excluded by **/__tests__/**': 1,
			'excluded by **/dist/**': 1
		});
	});

	it("records the tsconfigs the properties' globs match, which the runner holds the server's list to", () => {
		expect(committedCensus.tsconfigs).toContain('tsconfig.json');
		expect(committedCensus.tsconfigs).toContain('scripts/tsconfig.json');
		expect(committedCensus.tsconfigs.filter((t) => t.includes('.svelte-kit') || t.startsWith('docs/'))).toEqual([]);
	});

	it("follows Sonar's wildcards: * within a segment, ** across segments", () => {
		expect(sonarPattern('**/dist/**').test('apps/x/dist/a.js')).toBe(true);
		expect(sonarPattern('**/dist/**').test('apps/distx/a.js')).toBe(false);
		expect(sonarPattern('**/*.test.ts').test('b.test.ts')).toBe(true);
		expect(sonarPattern('**/*.test.ts').test('a/b.test.ts')).toBe(true);
		expect(sonarPattern('**/*.test.ts').test('a/b.test.tsx')).toBe(false);
		expect(sonarPattern('packages/*/tsconfig.json').test('packages/a/tsconfig.json')).toBe(true);
		expect(sonarPattern('packages/*/tsconfig.json').test('packages/a/b/tsconfig.json')).toBe(false);
		expect(sonarPattern('tsconfig.json').test('apps/tsconfig.json')).toBe(false);
		expect(() => sonarPattern('a[b]')).toThrow('is not supported here');
	});
});

/** Every line of `text` holding an absolute machine path: a drive letter, or a POSIX home. */
function machinePathLines(text: string): number[] {
	return text
		.split('\n')
		.map((line, i) => ({ line, n: i + 1 }))
		.filter(({ line }) => /\b[A-Za-z]:[\\/]/.test(line) || /(^|[\s'"`(])\/(Users|home)\/\w/.test(line))
		.map(({ n }) => n);
}

describe('no machine path in the committed Sonar tooling (V-2, J5)', () => {
	const files = trackedFiles(ROOT).filter((p) => p.startsWith('scripts/sonar/'));

	it('holds for every tracked file under scripts/sonar/', () => {
		expect(files.length).toBeGreaterThanOrEqual(6);
		const hits = files.map((f) => ({ f, lines: machinePathLines(read(f)) })).filter((x) => x.lines.length > 0);
		expect(hits).toEqual([]);
	});

	it('PREDICTED RED: a copy of the runner holding an absolute drive path is caught, at its line', () => {
		const runner = read('scripts/sonar/batch-runner.cjs').split('\n');
		runner.splice(3, 0, "const EXT_BASE = 'C:/Users/someone/.devin/extensions';");
		expect(machinePathLines(runner.join('\n'))).toEqual([4]);
		expect(machinePathLines("const p = '/home/someone/x';")).toEqual([1]);
	});
});

/**
 * A disposable SonarLint extension folder, as the committed layout describes one, with each fact overridable. Its
 * folders are named for the pins, as the real ones are named for their versions, so a runner that took a version from
 * a folder's name instead of the file that states it would agree with the pins, and fail the limb that refuses that
 * file's other version (JAN-SONARCM S1b, after its review: the folders had kept the 6.3.0 names when the pins moved).
 */
function extensionFixture(over: { version?: string; languageServer?: string; sonarjs?: string; jre?: string; folderVersion?: string } = {}): string {
	const root = tempDir('ext');
	const dir = join(root, `sonarsource.sonarlint-vscode-${over.folderVersion ?? pins.extension}-win32-x64`);
	const jre = join(dir, 'jre', `${pins.jre}-win32-x86_64.tar`);
	for (const d of [join(jre, 'bin'), join(dir, 'server'), join(dir, 'eslint-bridge'), join(dir, 'analyzers')]) mkdirSync(d, { recursive: true });
	writeFileSync(
		join(dir, 'package.json'),
		JSON.stringify({
			name: 'sonarlint-vscode',
			version: over.version ?? pins.extension,
			jarDependencies: [
				{ artifactId: 'sonarlint-language-server', version: over.languageServer ?? pins.languageServer },
				{ artifactId: 'sonar-javascript-plugin', version: over.sonarjs ?? pins.sonarjs }
			]
		})
	);
	writeFileSync(join(jre, 'release'), `JAVA_VERSION="${over.jre ?? pins.jre}"\nMODULES="java.base"\n`);
	for (const f of [join(jre, 'bin', 'java.exe'), join(dir, 'server', 'sonarlint-ls.jar'), join(dir, 'analyzers', 'sonarjs.jar')]) writeFileSync(f, '');
	return root;
}

/** The committed machine paths, with the roots pointed at a fixture through an environment variable. */
function fixturePaths(): ReturnType<Core['sonarLintPaths']> {
	return core.sonarLintPaths({ sonarlint: { ...machinePaths.sonarlint, roots: ['%JPWB_SONAR_FIXTURE%'] } });
}
const at = (root: string) => ({ env: { JPWB_SONAR_FIXTURE: root }, home: root, platform: 'win32' });
/** A version as a pattern that matches its text alone. */
const literal = (v: string) => v.replaceAll('.', String.raw`\.`);
/** Another build of a pinned version: its last part one more, every earlier part the pin's. */
const nextBuild = (v: string) => v.replace(/\d+$/, (n) => String(Number(n) + 1));
/** The build before a pinned version: its last part one less, every earlier part the pin's. */
const prevBuild = (v: string) => v.replace(/\d+$/, (n) => String(Number(n) - 1));

describe('the pinned engine (V-1)', () => {
	it('reads its pins from the matrix rows the runner checks', () => {
		expect(pins).toEqual({ extension: '6.5.0', languageServer: '6.5.0.80029', sonarjs: '14.6.0.46571', jre: '21.0.13.1', node: expect.any(String) });
	});

	it("finds the pinned extension in the committed layout, with the files it starts the server from", () => {
		const engine = core.findEngine(fixturePaths(), pins, at(extensionFixture()));
		expect(engine.versions).toEqual({ extension: pins.extension, languageServer: pins.languageServer, sonarjs: pins.sonarjs, jre: pins.jre });
		expect(engine.java.replaceAll('\\', '/')).toMatch(new RegExp(`/jre/${literal(pins.jre)}-win32-x86_64\\.tar/bin/java\\.exe$`));
		expect(engine.analyzers.map((a) => a.replaceAll('\\', '/').split('/').pop())).toEqual(['sonarjs.jar']);
	});

	it('takes the pinned extension, never the highest installed', () => {
		const root = extensionFixture();
		const above = `${Number(pins.extension.split('.')[0]) + 1}.0.0`;
		const higher = extensionFixture({ version: above, folderVersion: above });
		const both = core.sonarLintPaths({ sonarlint: { ...machinePaths.sonarlint, roots: ['%A%', '%B%'] } });
		const engine = core.findEngine(both, pins, { env: { A: higher, B: root }, home: root, platform: 'win32' });
		expect(engine.versions.extension).toBe(pins.extension);
	});

	it("PREDICTED RED (limb 1): an extension whose package.json names another version is refused, both versions named", () => {
		// The folder is named for the pin; its package.json names another version, and the package.json decides. A version
		// above the pin and one below it, so a selection that refuses one side only fails here (S1b's second review, T3,
		// whose general form reaches this limb too).
		for (const other of ['9.9.9', `${Number(pins.extension.split('.')[0]) - 1}.0.0`]) {
			expect(refusalOf(() => core.findEngine(fixturePaths(), pins, at(extensionFixture({ version: other })))), other).toMatch(
				new RegExp(
					`^SonarLint ${literal(pins.extension)}, the matrix's pin, is not installed under %JPWB_SONAR_FIXTURE%: found ${literal(other)} \\(sonarsource\\.sonarlint-vscode-${literal(pins.extension)}-win32-x64\\)$`
				)
			);
		}
	});

	it('PREDICTED RED (limb 2): another language server is refused, both versions named', () => {
		// another build above the pin and one below it: a comparison that refuses one side only fails here (S1b's second
		// review, T3)
		for (const other of [nextBuild(pins.languageServer), prevBuild(pins.languageServer)]) {
			expect(refusalOf(() => core.findEngine(fixturePaths(), pins, at(extensionFixture({ languageServer: other })))), other).toMatch(
				new RegExp(`bundles language server ${literal(other)}; the matrix pins ${literal(pins.languageServer)}$`)
			);
		}
	});

	it('PREDICTED RED (limb 3): another SonarJS is refused, both versions named', () => {
		// another build above the pin and one below it: a comparison that refuses one side only fails here (S1b's second
		// review, T3)
		for (const other of [nextBuild(pins.sonarjs), prevBuild(pins.sonarjs)]) {
			expect(refusalOf(() => core.findEngine(fixturePaths(), pins, at(extensionFixture({ sonarjs: other })))), other).toMatch(
				new RegExp(`bundles SonarJS ${literal(other)}; the matrix pins ${literal(pins.sonarjs)}$`)
			);
		}
	});

	it('PREDICTED RED (limb 4): another bundled JRE is refused, both versions named', () => {
		// Every part the pin has and one more, so only the whole text tells them apart; and a build below the pin, so a
		// comparison that refuses one side only fails here (S1b's second review, T3). The JRE's folder is named for the pin,
		// its release file names the other version.
		for (const other of [`${pins.jre}.1`, prevBuild(pins.jre)]) {
			expect(refusalOf(() => core.findEngine(fixturePaths(), pins, at(extensionFixture({ jre: other })))), other).toMatch(
				new RegExp(`bundles JRE ${literal(other)}; the matrix pins ${literal(pins.jre)}$`)
			);
		}
	});

	it('refuses the runner under Bun, or on a Node other than the matrix records', () => {
		expect(core.nodeProblem(pins, { ...process.versions, node: pins.node, bun: '1.3.14' })).toBe(`the runner runs under Bun 1.3.14; run it with node ${pins.node}`);
		const other = { ...process.versions, node: '24.15.0' };
		delete (other as { bun?: string }).bun;
		expect(core.nodeProblem(pins, other)).toBe(`the runner runs on Node 24.15.0; the matrix's day-to-day Node is ${pins.node}`);
		const same = { ...process.versions, node: pins.node };
		delete (same as { bun?: string }).bun;
		expect(core.nodeProblem(pins, same)).toBeUndefined();
	});
});

/**
 * The engine of record in a folder of its own (JAN-SONARCM S1d; docs/_working/DESIGN-toolchain-currency.md, Appendix B3):
 * its files against the committed list, and the command that places it. A small extension built in scratch stands in for
 * the real one, and a scratch root holds what the command reads: the committed matrix, the committed machine paths with the engine's
 * folder named by a variable, and the list of the small extension's files, made here and not by the code under test.
 */
describe('the engine of record in its own folder (JAN-SONARCM S1d)', () => {
	const LIST = `docs/operations/sonar-engine/${pins.extension}/files.sha256.tsv`;
	const PLACED = `sonarsource.sonarlint-vscode-${pins.extension}`;
	const JRE = `jre/${pins.jre}-win32-x86_64.tar`;
	/** The small extension's engine files: what the committed layout names, each with a text of its own. */
	const ENGINE_FILES: Readonly<Record<string, string>> = {
		'server/sonarlint-ls.jar': 'the language server',
		[`${JRE}/release`]: `JAVA_VERSION="${pins.jre}"\n`,
		[`${JRE}/bin/java.exe`]: 'java for Windows',
		[`${JRE}/bin/java`]: 'java elsewhere',
		'analyzers/sonarjs.jar': 'SonarJS',
		'analyzers/sonartext.jar': 'the text analyzer',
		'eslint-bridge/package/bin/server.cjs': 'the bridge'
	};

	function write(dir: string, files: Readonly<Record<string, string>>): void {
		for (const [rel, text] of Object.entries(files)) {
			mkdirSync(join(dir, rel, '..'), { recursive: true });
			writeFileSync(join(dir, rel), text);
		}
	}

	/** Every file under `dir`, with `/`, in one order. */
	function filesIn(dir: string): string[] {
		if (!existsSync(dir)) return [];
		return readdirSync(dir, { recursive: true, withFileTypes: true })
			.filter((e) => !e.isDirectory())
			.map((e) => join(e.parentPath, e.name).slice(dir.length + 1).replaceAll(sep, '/'))
			.sort((a, b) => (a < b ? -1 : 1));
	}

	/** An extension folder of the pinned version, by default named as an unpacked package names one: its engine and the rest, which is the IDE's. */
	function source(extension: string = pins.extension, name = 'extension'): string {
		const dir = join(tempDir('source'), name);
		write(dir, {
			...ENGINE_FILES,
			'extension.js': "the IDE's part",
			'analyzers.txt': "the IDE's part, whatever its name begins with",
			'webview/page.html': "the IDE's part too",
			'package.json': JSON.stringify({
				version: extension,
				jarDependencies: [
					{ artifactId: 'sonarlint-language-server', version: pins.languageServer },
					{ artifactId: 'sonar-javascript-plugin', version: pins.sonarjs }
				]
			})
		});
		return dir;
	}

	/** A root the command reads, and the folder its machine paths name for the engine, which is not made yet. The IDE's folder is a variable's that nothing sets: a machine without the IDE. */
	function repository(roots: readonly string[] = ['%JPWB_ENGINE_HOME%'], ide = '%JPWB_IDE_HOME%'): { root: string; home: string } {
		const root = tempDir('engine-root');
		const home = join(tempDir('engine-home'), 'sonar-engine');
		const listed = source();
		write(root, {
			'scripts/toolchain/matrix.json': read('scripts/toolchain/matrix.json'),
			'scripts/toolchain/machine-paths.json': JSON.stringify({ sonarlint: { ...machinePaths.sonarlint, roots, ide: [ide] } }),
			[LIST]: filesIn(listed)
				.map((rel) => {
					const bytes = readFileSync(join(listed, rel));
					return `${rel}\t${bytes.length}\t${createHash('sha256').update(bytes).digest('hex')}\n`;
				})
				.join('')
		});
		vi.stubEnv('JPWB_ENGINE_HOME', home);
		return { root, home };
	}

	/** How a refusal begins where the engine's folder is there and is no engine of record. */
	function notMade(home: string): string {
		return `the engine's folder cannot be made (EEXIST: file already exists, mkdir '${join(home, PLACED)}'), and what is there is not the engine of record`;
	}

	/** The command's exit code and what it printed. */
	function command(root: string, args: readonly string[], copy?: (from: string, to: string) => void): { code: number; said: string } {
		let said = '';
		const code = engineMain(args, (s) => (said += s), root, copy);
		return { code, said };
	}

	afterEach(() => vi.unstubAllEnvs());

	it('--from places the files in the folders the runner loads from and the package.json, nothing else, and --check then finds the engine there', () => {
		const { root, home } = repository();
		const before = command(root, ['--check']);
		expect([before.code, before.said], 'before: no engine there').toEqual([
			1,
			`sonar engine: SonarLint ${pins.extension}, the matrix's pin, is not installed under %JPWB_ENGINE_HOME%: found none\n`
		]);
		const from = source();
		const placed = command(root, ['--from', from]);
		expect([placed.code, placed.said]).toEqual([0, `sonar engine: SonarLint ${pins.extension} (SonarJS ${pins.sonarjs}) placed in ${join(home, PLACED)}: 7 files, each as ${LIST} lists it\n`]);
		expect(readdirSync(home), 'one folder, named for its version').toEqual([PLACED]);
		expect(filesIn(join(home, PLACED))).toEqual([...Object.keys(ENGINE_FILES), 'package.json'].sort((a, b) => (a < b ? -1 : 1)));
		for (const rel of filesIn(join(home, PLACED))) expect(readFileSync(join(home, PLACED, rel)), rel).toEqual(readFileSync(join(from, rel)));
		const after = command(root, ['--check']);
		expect([after.code, after.said]).toEqual([0, `sonar engine: SonarLint ${pins.extension} (SonarJS ${pins.sonarjs}) is in ${join(home, PLACED)}: 7 files, each as ${LIST} lists it\n`]);
	});

	it('--from takes a folder of any name, and only that folder', () => {
		const { root, home } = repository();
		const from = source(pins.extension, 'SonarLint (copy) [1]');
		for (const beside of ['SonarLint copy 1', 'SonarLint (copy) [1].old', 'old SonarLint (copy) [1]']) {
			write(join(from, '..', beside), { 'package.json': JSON.stringify({ version: pins.extension }) });
		}
		expect(command(root, ['--from', from])).toMatchObject({ code: 0 });
		expect(readdirSync(home)).toEqual([PLACED]);
	});

	it.runIf(process.platform === 'win32')('--from takes a folder typed in another case, as Windows opens it', () => {
		const { root, home } = repository();
		expect(command(root, ['--from', source(pins.extension, 'extension').toUpperCase()])).toMatchObject({ code: 0 });
		expect(readdirSync(home)).toEqual([PLACED]);
	});

	it('--from places the engine in the home folder where the machine paths begin with ~, as the committed ones do', () => {
		expect(machinePaths.sonarlint.roots, 'the committed form').toEqual([expect.stringMatching(/^~\//)]);
		const { root, home } = repository(['~/sonar-engine']);
		const profile = tempDir('profile');
		for (const name of ['USERPROFILE', 'HOME']) vi.stubEnv(name, profile);
		expect(homedir(), 'the home folder of this test, before anything is placed there').toBe(profile);
		expect(command(root, ['--from', source()]).code).toBe(0);
		expect(readdirSync(join(profile, 'sonar-engine'))).toEqual([PLACED]);
		expect(existsSync(home)).toBe(false);
	});

	it('--from takes a folder by its relative path, and names it in full where it refuses it', () => {
		const { root } = repository();
		const [good, other] = [source(), source('9.9.9')];
		const here = process.cwd();
		try {
			process.chdir(other);
			expect(command(root, ['--from', '.']).said.startsWith(`sonar engine: ${process.cwd()} is not the engine of record: `)).toBe(true);
			process.chdir(join(good, 'jre'));
			expect(command(root, ['--from', '..'])).toMatchObject({ code: 0 });
		} finally {
			process.chdir(here);
		}
	});

	it('PREDICTED RED: machine paths whose engine folder is nowhere on this machine are refused, and nothing is written', () => {
		const { root, home } = repository();
		vi.stubEnv('JPWB_ENGINE_HOME', '');
		expect(command(root, ['--from', source()])).toEqual({
			code: 1,
			said: "sonar engine: %JPWB_ENGINE_HOME%, the engine's folder in the machine paths, names no folder on this machine\n"
		});
		expect(existsSync(home)).toBe(false);
	});

	it('PREDICTED RED: machine paths or a matrix that cannot be read are refused, naming the file', () => {
		const { root } = repository();
		writeFileSync(join(root, 'scripts/toolchain/machine-paths.json'), '{');
		for (const args of [['--check'], ['--from', source()]]) {
			const r = command(root, args);
			expect([r.code, r.said.startsWith('sonar engine: scripts/toolchain/machine-paths.json: ')], args[0]).toEqual([1, true]);
		}
		rmSync(join(root, 'scripts/toolchain/matrix.json'));
		expect(command(root, ['--check'])).toEqual({ code: 1, said: 'sonar engine: scripts/toolchain/matrix.json is missing\n' });
	});

	it('--from copies nothing where the engine is there already, and says so', () => {
		const { root, home } = repository();
		expect(command(root, ['--from', source()]).code).toBe(0);
		const again = command(root, ['--from', join(home, 'no such folder')], () => {
			throw new Error('nothing is to be copied');
		});
		expect([again.code, again.said]).toEqual([0, `sonar engine: SonarLint ${pins.extension} (SonarJS ${pins.sonarjs}) is in ${join(home, PLACED)}: 7 files, each as ${LIST} lists it\n`]);
	});

	it('PREDICTED RED: --from refuses a folder that is not the pinned engine, file for file, and leaves nothing behind', () => {
		const { root, home } = repository();
		const altered = (edit: (dir: string) => void): string => {
			const dir = source();
			edit(dir);
			return dir;
		};
		const other = source('9.9.9');
		const nowhere = join(tempDir('source'), 'extension');
		const bare = altered((d) => rmSync(join(d, 'package.json')));
		const cases: readonly (readonly [string, string, string])[] = [
			['another version', other, `SonarLint ${pins.extension}, the matrix's pin, is not installed under ${dirname(other)}: found 9.9.9 (extension)`],
			['no such folder', nowhere, `ENOENT: no such file or directory, realpath '${nowhere}'`],
			['a folder with no package.json', bare, `SonarLint ${pins.extension}, the matrix's pin, is not installed under ${dirname(bare)}: found none`],
			['a file missing', altered((d) => rmSync(join(d, 'analyzers/sonartext.jar'))), `the files in extension are not the ones ${LIST} lists: 1 missing (analyzers/sonartext.jar)`],
			['a whole folder missing', altered((d) => rmSync(join(d, 'analyzers'), { recursive: true })), `the files in extension are not the ones ${LIST} lists: 2 missing (analyzers/sonarjs.jar, analyzers/sonartext.jar)`],
			[
				'three files added, each of them named',
				altered((d) => write(d, { 'analyzers/a.jar': '', 'analyzers/b.jar': '', 'analyzers/c.jar': '' })),
				`the files in extension are not the ones ${LIST} lists: 3 not listed (analyzers/a.jar, analyzers/b.jar, analyzers/c.jar)`
			],
			[
				'four files added, three of them named',
				altered((d) => write(d, { 'analyzers/a.jar': '', 'analyzers/b.jar': '', 'analyzers/c.jar': '', 'analyzers/d.jar': '' })),
				`the files in extension are not the ones ${LIST} lists: 4 not listed (analyzers/a.jar, analyzers/b.jar, analyzers/c.jar, ...)`
			],
			['a file added', altered((d) => write(d, { 'analyzers/sonarphp.jar': 'x' })), `the files in extension are not the ones ${LIST} lists: 1 not listed (analyzers/sonarphp.jar)`],
			['a file cut short', altered((d) => write(d, { 'analyzers/sonarjs.jar': '' })), `the files in extension are not the ones ${LIST} lists: 1 of another size (analyzers/sonarjs.jar)`],
			['a file of another size', altered((d) => write(d, { 'analyzers/sonarjs.jar': 'SonarJS!' })), `the files in extension are not the ones ${LIST} lists: 1 of another size (analyzers/sonarjs.jar)`],
			['a file of the same size and other content', altered((d) => write(d, { 'analyzers/sonarjs.jar': 'sonarJS' })), `the files in extension are not the ones ${LIST} lists: 1 of other content (analyzers/sonarjs.jar)`]
		];
		for (const [what, from, why] of cases) {
			const r = command(root, ['--from', from]);
			expect([r.code, r.said], what).toEqual([1, `sonar engine: ${from} is not the engine of record: ${why}\n`]);
			expect(filesIn(home), `${what}: nothing left behind`).toEqual([]);
		}
	});

	it.each([
		['eslint-bridge', 'eslint-bridge/package/bin/server.cjs'],
		['server', 'server/sonarlint-ls.jar']
	])('PREDICTED RED: a linked folder is refused, by the link itself, never read through: %s', (folder, file) => {
		const { root, home } = repository();
		const from = source();
		const elsewhere = join(tempDir('linked'), folder);
		renameSync(join(from, folder), elsewhere);
		symlinkSync(elsewhere, join(from, folder), 'junction');
		const r = command(root, ['--from', from]);
		expect([r.code, r.said]).toEqual([1, `sonar engine: ${from} is not the engine of record: the files in extension are not the ones ${LIST} lists: 1 missing (${file}); 1 no plain file (${folder})\n`]);
		expect(filesIn(home)).toEqual([]);
	});

	/** Why an engine's folder that lies in the IDE's is refused. */
	function inIde(folder: string, ide: string): string {
		return `${folder} lies in the IDE's folder ${ide}, where the IDE updates and deletes engines: this one needs a folder of its own`;
	}

	it("PREDICTED RED: an engine's folder that is a link into the IDE's folder is refused, though its files are the listed ones", () => {
		const committed = '~/.devin/extensions';
		expect(machinePaths.sonarlint.ide, 'the committed form').toEqual([committed]);
		const { root, home } = repository(undefined, committed);
		const profile = tempDir('profile');
		const installed = join(profile, '.devin/extensions', `${PLACED}-win32-x64`);
		mkdirSync(dirname(installed), { recursive: true });
		renameSync(source(), installed);
		mkdirSync(home, { recursive: true });
		symlinkSync(installed, join(home, PLACED), 'junction');
		const another = tempDir('another-profile');
		mkdirSync(join(another, '.devin/extensions'), { recursive: true });
		for (const name of ['USERPROFILE', 'HOME']) vi.stubEnv(name, another);
		expect(command(root, ['--check']).code, 'CONTROL: the same link, where the IDE has another folder').toBe(0);
		for (const name of ['USERPROFILE', 'HOME']) vi.stubEnv(name, profile);
		const refused = { code: 1, said: `sonar engine: ${inIde(join(home, PLACED), committed)}\n` };
		expect(command(root, ['--check'])).toEqual(refused);
		expect(command(root, ['--from', installed]), 'nor is it named for removal: it is no copy of ours').toEqual(refused);
		expect(filesIn(installed), 'the IDE keeps its own').toHaveLength(11);
	});

	it("PREDICTED RED: nothing is copied where the engine's folder is the IDE's by a link", () => {
		const { root, home } = repository();
		const ide = tempDir('ide');
		vi.stubEnv('JPWB_IDE_HOME', ide);
		symlinkSync(ide, home, 'junction');
		const r = command(root, ['--from', source()], () => {
			throw new Error('nothing is to be copied');
		});
		expect(r).toEqual({ code: 1, said: `sonar engine: the engine's folder cannot be made (${inIde(home, '%JPWB_IDE_HOME%')}). No file was written\n` });
		expect(readdirSync(ide)).toEqual([]);
	});

	it.each([
		['is not on this machine', (home: string) => join(home, '..', 'no such folder')],
		["is another, with whose name the engine's begins", (home: string) => home.replace(/-engine$/, '')]
	])("CONTROL — an engine is placed and found where the IDE's folder %s", (_what, ideOf) => {
		const { root, home } = repository();
		const ide = ideOf(home);
		expect(ide).not.toBe(home);
		if (home.startsWith(ide)) mkdirSync(ide);
		vi.stubEnv('JPWB_IDE_HOME', ide);
		expect(command(root, ['--from', source()]).code).toBe(0);
		expect(command(root, ['--check']).code).toBe(0);
	});

	it('PREDICTED RED: a copy whose bytes did not arrive is taken back, and refused', () => {
		const { root, home } = repository();
		const r = command(root, ['--from', source()], (from, to) => {
			copyFileSync(from, to);
			if (to.endsWith('sonarjs.jar')) writeFileSync(to, 'sonarJS');
		});
		expect([r.code, r.said]).toEqual([
			1,
			`sonar engine: the copy was taken back, and nothing is left of it: the files in ${PLACED} are not the ones ${LIST} lists: 1 of other content (analyzers/sonarjs.jar)\n`
		]);
		expect(readdirSync(home)).toEqual([]);
	});

	it('PREDICTED RED: a copy that fails is taken back, in the words of its failure', () => {
		const { root, home } = repository();
		const r = command(root, ['--from', source()], (from, to) => {
			if (to.endsWith('sonarjs.jar')) throw new Error('no space left');
			copyFileSync(from, to);
		});
		expect([r.code, r.said]).toEqual([1, 'sonar engine: the copy was taken back, and nothing is left of it: no space left\n']);
		expect(readdirSync(home)).toEqual([]);
	});

	it.runIf(process.platform === 'win32')('PREDICTED RED: where a copy fails and cannot be taken back, both reasons are told', () => {
		const { root, home } = repository();
		const target = join(home, PLACED);
		const here = process.cwd();
		try {
			const r = command(root, ['--from', source()], () => {
				process.chdir(target); // Windows removes no folder that a program stands in
				throw new Error('no space left');
			});
			expect(r.code).toBe(1);
			const [before, after] = [`sonar engine: the copy failed: no space left. What it had copied is still in ${target}, and could not be removed (`, '): remove that folder and run this again\n'];
			expect([r.said.startsWith(before), r.said.endsWith(after)], r.said).toEqual([true, true]);
			expect(r.said.slice(before.length, -after.length)).toMatch(/^E[A-Z]+\b/);
		} finally {
			process.chdir(here);
		}
	});

	it('PREDICTED RED: where the folder cannot be made and none is there, the reason is told, and no folder is named for removal', () => {
		const { root, home } = repository();
		writeFileSync(home, 'a file in the place of the folder');
		expect(command(root, ['--from', source()])).toEqual({ code: 1, said: `sonar engine: the engine's folder cannot be made (EEXIST: file already exists, mkdir '${home}'). No file was written\n` });
	});

	it('PREDICTED RED: a copy that was stopped is no engine, and no later run writes into it: package.json comes last', () => {
		const { root, home } = repository();
		const written: string[] = [];
		expect(
			command(root, ['--from', source()], (from, to) => {
				written.push(to);
				copyFileSync(from, to);
			}).code
		).toBe(0);
		expect(written.at(-1), 'the last file written').toBe(join(home, PLACED, 'package.json'));
		expect(written.filter((p) => p.endsWith('package.json'))).toHaveLength(1);
		rmSync(join(home, PLACED, 'package.json'));
		const left = filesIn(home);
		const noneIn = (where: string): string => `SonarLint ${pins.extension}, the matrix's pin, is not installed under ${where}: found none`;
		expect(command(root, ['--check'])).toEqual({ code: 1, said: `sonar engine: ${noneIn('%JPWB_ENGINE_HOME%')}\n` });
		expect(command(root, ['--from', source()])).toEqual({
			code: 1,
			said: `sonar engine: ${notMade(home)} (${noneIn(home)}): a copy that was stopped, one still being made, or files changed since. No file was written; where no copy is being made and nothing in that folder is needed, remove it and run this again\n`
		});
		expect(filesIn(home), 'as it was').toEqual(left);
	});

	it('PREDICTED RED: of two copies at once only the first is made, and the second does not touch it', () => {
		const { root, home } = repository();
		const from = source();
		const second: { code: number; said: string }[] = [];
		const first = command(root, ['--from', from], (a, b) => {
			if (second.length === 0) second.push(command(root, ['--from', from]));
			copyFileSync(a, b);
		});
		expect(second.map((r) => [r.code, r.said.startsWith(`sonar engine: ${notMade(home)} (`)])).toEqual([[1, true]]);
		expect(first.code).toBe(0);
		expect(command(root, ['--check']).code).toBe(0);
	});

	it('PREDICTED RED: an engine that another run finished meanwhile is told as it is, there and whole, never named for removal', () => {
		const { root, home } = repository();
		const from = source();
		const sha256 = core.sha256;
		const first: number[] = [];
		const hashing = vi.spyOn(core, 'sha256').mockImplementation((bytes) => {
			if (first.length === 0) {
				first.push(-1);
				first.push(command(root, ['--from', from]).code);
			}
			return sha256(bytes);
		});
		try {
			expect(command(root, ['--from', from])).toEqual({
				code: 0,
				said: `sonar engine: SonarLint ${pins.extension} (SonarJS ${pins.sonarjs}) placed in ${join(home, PLACED)}: 7 files, each as ${LIST} lists it\n`
			});
		} finally {
			hashing.mockRestore();
		}
		expect(first, 'the other run, whole within this one').toEqual([-1, 0]);
	});

	it("PREDICTED RED: another version's package.json that does not parse is told with its folder, and the good engine beside it is not named for removal", () => {
		const { root, home } = repository(['%JPWB_ENGINE_HOME%', '%JPWB_NO_SUCH_HOME%']);
		expect(command(root, ['--from', source()]).code).toBe(0);
		write(join(home, 'sonarsource.sonarlint-vscode-99.0.0'), { 'package.json': '{' });
		let words = '';
		try {
			JSON.parse('{');
		} catch (e) {
			words = (e as Error).message;
		}
		expect(words).not.toBe('');
		for (const args of [['--check'], ['--from', source()]]) {
			expect(command(root, args), args[0]).toEqual({ code: 1, said: `sonar engine: the package.json of a SonarLint folder under %JPWB_ENGINE_HOME%, %JPWB_NO_SUCH_HOME% does not parse: ${words}\n` });
		}
		expect(filesIn(join(home, PLACED))).toHaveLength(8);
	});

	it('PREDICTED RED: a byte altered since is found by --check and never repaired, and names and sizes alone do not show it', () => {
		const { root, home } = repository();
		expect(command(root, ['--from', source()]).code).toBe(0);
		writeFileSync(join(home, PLACED, 'analyzers/sonarjs.jar'), 'sonarJS');
		const why = `the files in ${PLACED} are not the ones ${LIST} lists: 1 of other content (analyzers/sonarjs.jar)`;
		expect(command(root, ['--check'])).toEqual({ code: 1, said: `sonar engine: ${why}\n` });
		const again = command(root, ['--from', source()]);
		expect([again.code, again.said.startsWith(`sonar engine: ${notMade(home)} (${why})`)]).toEqual([1, true]);
		expect(readFileSync(join(home, PLACED, 'analyzers/sonarjs.jar'), 'utf8')).toBe('sonarJS');
		const readText = (rel: string): string => readFileSync(join(root, rel), 'utf8');
		expect(engineOfRecord(readText, 'bytes')).toEqual({ problem: why });
		expect(engineOfRecord(readText, 'sizes')).toMatchObject({ engine: { dir: join(home, PLACED), versions: { extension: pins.extension } } });
	});

	it('PREDICTED RED: a pinned version with no committed list is refused', () => {
		const { root, home } = repository();
		expect(command(root, ['--from', source()]).code).toBe(0);
		rmSync(join(root, LIST));
		expect(command(root, ['--check'])).toEqual({
			code: 1,
			said: `sonar engine: ${LIST} is missing, so nothing says which files SonarLint ${pins.extension}'s engine has\n`
		});
		expect(filesIn(home)).toHaveLength(8);
	});

	it("PREDICTED RED: the pinned version there twice is refused, and --from takes its own copy back", () => {
		const { root, home } = repository();
		write(join(home, `${PLACED}-win32-x64`), { ...ENGINE_FILES, 'analyzers/sonarjs.jar': 'another', 'package.json': readFileSync(join(source(), 'package.json'), 'utf8') });
		const r = command(root, ['--from', source()]);
		expect([r.code, r.said]).toEqual([
			1,
			`sonar engine: the copy was taken back, and nothing is left of it: SonarLint ${pins.extension}, the matrix's pin, is installed 2 times under %JPWB_ENGINE_HOME%: found ${pins.extension} (${PLACED}), ${pins.extension} (${PLACED}-win32-x64)\n`
		]);
		expect(readdirSync(home)).toEqual([`${PLACED}-win32-x64`]);
	});

	it('a wrong command line is refused with the usage, and nothing is read or written', () => {
		const usage = 'usage: bun run scripts/sonar/engine.ts --check | --from <folder>\n';
		for (const args of [[], ['--from'], ['--check', 'more'], ['--from', 'a', 'b'], ['--place', 'a']]) {
			expect(command(join(tempDir('empty'), 'no repository'), args), args.join(' ')).toEqual({ code: 2, said: usage });
		}
	});
});

const CATALOGUE = {
	TypeScript: [
		{ key: 'typescript:S1', activeByDefault: true },
		{ key: 'typescript:S2', activeByDefault: false },
		{ key: 'typescript:S3', activeByDefault: true }
	],
	JavaScript: [{ key: 'javascript:S1', activeByDefault: true }],
	Java: [{ key: 'java:S1', activeByDefault: true }]
};

function ruleSet(rules: string[], parameters: Record<string, Record<string, string>> = {}) {
	return { schema: core.RULE_SET_SCHEMA, repositories: ['javascript', 'typescript'], rules, parameters };
}

describe('the rule set and what the server is sent (V-4, offline)', () => {
	it('the committed rule set is usable, and its counts are its own', () => {
		const text = read('scripts/sonar/rules.json');
		const rs = core.parseRuleSet(text);
		expect((JSON.parse(text) as { counts: unknown }).counts).toEqual(core.expectedActiveCounts(rs));
	});

	it('refuses a rule set that cannot be used, naming each reason', () => {
		expect(core.ruleSetProblems(ruleSet(['typescript:S1', 'typescript:S1', 'java:S1']))).toEqual([
			'rule typescript:S1 is listed twice',
			'rule "java:S1" is not in a listed repository'
		]);
		expect(core.ruleSetProblems(ruleSet([]))).toEqual(['rules is empty: a rule set with no rules analyses nothing (J4)']);
		expect(core.ruleSetProblems(ruleSet(['typescript:S1'], { 'typescript:S9': { max: '3' } }))).toEqual([
			'parameters name typescript:S9, which the rule set does not list'
		]);
	});

	it("PREDICTED RED (Design F 8.2 §5.1) — the one judge of rules.json's text, which the runner applies at its start and the sweep before its check: text that is not JSON, named so, never in JSON.parse's own words (they differ by runtime); then each reason ruleSetProblems gives, joined; a usable set, none", () => {
		expect(typeof core.ruleSetTextProblem, 'the judge, exported from runner-core.cjs').toBe('function');
		expect(core.ruleSetTextProblem(JSON.stringify(ruleSet(['typescript:S1']))), 'a usable set').toBeUndefined();
		expect(core.ruleSetTextProblem('{ not json\n'), 'text that is not JSON').toBe('the rule set is not usable: the rule set is not JSON');
		expect(core.ruleSetTextProblem(''), 'an empty file').toBe('the rule set is not usable: the rule set is not JSON');
		expect(core.ruleSetTextProblem('5\n'), 'JSON that is not an object').toBe('the rule set is not usable: the rule set is not a JSON object');
		expect(core.ruleSetTextProblem(JSON.stringify({ ...ruleSet(['typescript:S1']), rules: 5 })), 'rules a number').toBe(
			'the rule set is not usable: rules is empty: a rule set with no rules analyses nothing (J4)'
		);
		expect(core.ruleSetTextProblem(JSON.stringify(ruleSet(['typescript:S1', 'typescript:S1', 'java:S1']))), 'each reason, joined').toBe(
			'the rule set is not usable: rule typescript:S1 is listed twice; rule "java:S1" is not in a listed repository'
		);
	});

	it("PREDICTED RED (Design F 8.2 §5.1) — the runner refuses rules.json's text that is not JSON by its Refusal, in the judge's words, where JSON.parse's SyntaxError made it crash (the sponsor's ruling of 2026-12-08); its other refusals keep their words, and a usable set is parsed as before", () => {
		expect(refusalOf(() => core.parseRuleSet('{ not json\n')), 'text that is not JSON').toBe('the rule set is not usable: the rule set is not JSON');
		expect(refusalOf(() => core.parseRuleSet(JSON.stringify({ ...ruleSet(['typescript:S1']), rules: 5 }))), 'rules a number').toBe(
			'the rule set is not usable: rules is empty: a rule set with no rules analyses nothing (J4)'
		);
		expect(core.parseRuleSet(JSON.stringify(ruleSet(['typescript:S1']))), 'a usable set, parsed').toEqual(ruleSet(['typescript:S1']));
	});

	it("reads the governed repositories from the server's catalogue, nothing else", () => {
		const c = core.catalogueOf(CATALOGUE, ['javascript', 'typescript']);
		expect([...c.all].sort()).toEqual(['javascript:S1', 'typescript:S1', 'typescript:S2', 'typescript:S3']);
		expect([...c.defaults].sort()).toEqual(['javascript:S1', 'typescript:S1', 'typescript:S3']);
	});

	it('sends the differences D-1 names: listed but off by default, on; defaults not listed, off', () => {
		const c = core.catalogueOf(CATALOGUE, ['javascript', 'typescript']);
		const diff = core.rulesDiff(ruleSet(['javascript:S1', 'typescript:S1', 'typescript:S2'], { 'typescript:S1': { max: '3' } }), c);
		expect(diff).toEqual({ included: ['typescript:S2'], excluded: ['typescript:S3'], parameters: { 'typescript:S1': { max: '3' } } });
		expect(core.rulesConfiguration(diff)).toEqual({
			'typescript:S2': { level: 'on' },
			'typescript:S3': { level: 'off' },
			'typescript:S1': { level: 'on', parameters: { max: '3' } }
		});
	});

	it('sends nothing when the rule set equals the defaults', () => {
		const c = core.catalogueOf(CATALOGUE, ['javascript', 'typescript']);
		expect(core.rulesDiff(ruleSet(['javascript:S1', 'typescript:S1', 'typescript:S3']), c)).toEqual({ included: [], excluded: [], parameters: {} });
	});

	it('PREDICTED RED: a listed rule the engine does not have is refused by name', () => {
		const c = core.catalogueOf(CATALOGUE, ['javascript', 'typescript']);
		expect(refusalOf(() => core.rulesDiff(ruleSet(['typescript:S1', 'typescript:S9999']), c))).toBe(
			'the rule set names rules this engine does not have: typescript:S9999'
		);
	});
});

/** The server's settings line as it logs it (measured 2026-11-17; the Node path replaced). */
const ECHO =
	'[Debug - 14:00:17.378] Global settings updated: WorkspaceSettings[analysisExcludes=,automaticAnalysis=true,connections={},disableTelemetry=true,excludedRules=[typescript:S3776],focusOnNewCode=false,ideLabsEnabled=false,includedRules=[],pathToNodeExecutable=<node>,ruleParameters={},showVerboseLogs=false]';

describe("the server's echoes (V-4, V-3(b), J2)", () => {
	const sent = { included: [] as string[], excluded: ['typescript:S3776'], parameters: {} };

	it('reads the rule settings the server applied', () => {
		expect(core.parseSettingsEcho(ECHO)).toEqual({ includedRules: [], excludedRules: ['typescript:S3776'], ruleParameters: '{}' });
		expect(core.parseSettingsEcho('Global settings updated: something else')).toBeUndefined();
	});

	it('accepts an echo equal to what was sent', () => {
		expect(core.echoProblems(sent, core.parseSettingsEcho(ECHO)!)).toEqual([]);
	});

	it('PREDICTED RED: an echo whose excluded rules differ', () => {
		expect(core.echoProblems({ ...sent, excluded: ['typescript:S3776', 'typescript:S107'] }, core.parseSettingsEcho(ECHO)!)).toEqual([
			'excluded rules: sent ["typescript:S107","typescript:S3776"], echoed ["typescript:S3776"]'
		]);
	});

	it('PREDICTED RED: an echo whose included rules differ', () => {
		expect(core.echoProblems({ ...sent, included: ['typescript:S2'] }, core.parseSettingsEcho(ECHO)!)).toEqual([
			'included rules: sent ["typescript:S2"], echoed []'
		]);
	});

	it('PREDICTED RED: parameters the echo does not hold, and parameters echoed when none were sent', () => {
		const withParams = { ...sent, parameters: { 'typescript:S107': { max: '3' } } };
		const echoed = core.parseSettingsEcho(ECHO.replace('includedRules=[]', 'includedRules=[typescript:S107]'))!;
		expect(core.echoProblems(withParams, echoed)).toEqual(['rule parameters of typescript:S107: typescript:S107, max=3 not echoed in {}']);
		const nested = core.parseSettingsEcho(ECHO.replace('ruleParameters={}', 'ruleParameters={typescript:S107={max=3}}'))!;
		expect(nested.ruleParameters).toBe('{typescript:S107={max=3}}');
		expect(core.echoProblems(sent, nested)).toEqual(['rule parameters: sent none, echoed {typescript:S107={max=3}}']);
	});

	it('reads the scope settings the server applied, and holds them to what was sent', () => {
		const line =
			"[Debug] Workspace folder 'WorkspaceFolder[name=jpwb,uri=file:///Q:/w/jpwb]' configuration updated: WorkspaceFolderSettings[analyzerProperties={sonar.typescript.tsconfigPaths=tsconfig.json,packages/*/tsconfig.json},connectionId=<null>,pathToCompileCommands=<null>,projectKey=<null>,testFilePattern={**/*.test.ts,**/__tests__/**}]";
		const echo = core.parseFolderEcho(line)!;
		expect(echo).toEqual({ analyzerProperties: '{sonar.typescript.tsconfigPaths=tsconfig.json,packages/*/tsconfig.json}', testFilePattern: '{**/*.test.ts,**/__tests__/**}' });
		const sent = { analyzerProperties: { 'sonar.typescript.tsconfigPaths': 'tsconfig.json,packages/*/tsconfig.json' }, testFilePattern: '{**/*.test.ts,**/__tests__/**}' };
		expect(core.folderEchoProblems(sent, echo)).toEqual([]);
	});

	it('PREDICTED RED: a folder echo whose test pattern or analyzer property differs', () => {
		const echo = { analyzerProperties: '{}', testFilePattern: '<null>' };
		const sent = { analyzerProperties: { 'sonar.typescript.tsconfigPaths': 'tsconfig.json' }, testFilePattern: '**/*.test.ts' };
		expect(core.folderEchoProblems(sent, echo)).toEqual([
			'analyzer properties: sent {sonar.typescript.tsconfigPaths=tsconfig.json}, echoed {}',
			'test pattern: sent **/*.test.ts, echoed <null>'
		]);
	});

	it('reads the tsconfigs the server found, relative to the root, and its SonarJS version', () => {
		const line = '[Info] Found 2 tsconfig.json file(s): [Q:/w/jpwb/scripts/tsconfig.json, Q:/w/jpwb/tsconfig.json]';
		expect(core.parseFoundTsconfigs(line, 'Q:\\w\\jpwb')).toEqual(['scripts/tsconfig.json', 'tsconfig.json']);
		expect(core.parsePluginVersion('[Info] Plugin version: [14.4.0.46458]')).toBe('14.4.0.46458');
	});

	it("checks each analysis's active-rule counts in the governed repositories", () => {
		const counts = core.parseActiveRules('  activeRules: [23 kubernetes, 30 secrets, 425 javascript, 439 typescript, 26 cloudformation]')!;
		expect(counts).toMatchObject({ secrets: 30, javascript: 425, typescript: 439 });
		expect(core.activeRuleProblems({ javascript: 425, secrets: 30, typescript: 440 }, counts)).toEqual([
			'typescript: the rule set has 440 rules, the analysis ran 439'
		]);
		expect(core.activeRuleProblems({ javascript: 425, secrets: 30, typescript: 439 }, counts)).toEqual([]);
	});
});

describe('the files and the scope settings', () => {
	const census = core.parseCensus(read(CENSUS_FILE));

	it('analyses census files, and names any file outside the census', () => {
		const inside = census.files[0] ?? '';
		expect(core.selectFiles(census, ROOT, [inside, join(ROOT, inside), 'docs/x.ts'])).toEqual({ files: [inside], outside: ['docs/x.ts'] });
		expect(core.selectFiles(census, ROOT, undefined).files).toEqual(census.files);
	});

	it("gives the server the properties' tsconfig globs and test pattern", () => {
		expect(core.scopeSettings(census)).toEqual({
			analyzerProperties: { 'sonar.typescript.tsconfigPaths': 'tsconfig.json,packages/*/tsconfig.json,apps/*/tsconfig.json,verif/tsconfig.json,scripts/tsconfig.json' },
			testFilePattern: '{**/*.test.ts,**/__tests__/**}'
		});
	});

	it('refuses a census that lists nothing (J4)', () => {
		expect(refusalOf(() => core.parseCensus(JSON.stringify({ ...census, files: [] })))).toBe('the scope census is not usable: it lists no file (J4)');
	});
});

describe('the output folder (V-20, J4)', () => {
	it('takes a new or empty folder, and refuses a used one without --resume', () => {
		const d = tempDir('out');
		expect(core.outputFolderProblem(join(d, 'new'), false)).toBeUndefined();
		expect(core.outputFolderProblem(d, false)).toBeUndefined();
		writeFileSync(join(d, 'run.json'), '{}');
		expect(core.outputFolderProblem(d, false)).toBe(`the output folder ${d} is not empty: a run writes into a new, empty folder (or pass --resume)`);
		expect(core.outputFolderProblem(d, true)).toBe(`--resume: ${d} holds no earlier run (no results.json)`);
		writeFileSync(join(d, 'results.json'), '{}');
		expect(core.outputFolderProblem(d, true)).toBeUndefined();
	});

	it('PREDICTED RED: a resumed file whose bytes changed gets no earlier result', () => {
		const earlier = { 'a.ts': { status: 'ok', judged: true, sha256: core.sha256('old'), findings: [{ rule: 'typescript:S1' }] }, 'b.ts': { status: 'timeout', sha256: core.sha256('b') } };
		expect(core.reusableResult(earlier, 'a.ts', core.sha256('old'))).toBe(earlier['a.ts']);
		expect(core.reusableResult(earlier, 'a.ts', core.sha256('new'))).toBeUndefined();
		expect(core.reusableResult(earlier, 'b.ts', core.sha256('b'))).toBeUndefined();
	});

	it('PREDICTED RED (F-4) — a resumed "ok" that was never judged is analysed again: a run wrote it before its lines were read', () => {
		const unjudged = { 'a.ts': { status: 'ok', sha256: core.sha256('old'), findings: [] } };
		expect(core.reusableResult(unjudged, 'a.ts', core.sha256('old'))).toBeUndefined();
	});

	it('refuses to resume under another engine, rule set or census', () => {
		const now = { engine: { sonarjs: '14.4.0.46458' }, ruleSet: { sha256: 'r' }, census: { sha256: 'c' } };
		const schema = core.RUN_SCHEMA;
		expect(core.resumeProblems({ schema, engine: { sonarjs: '14.4.0.46458' }, ruleSet: { sha256: 'r' }, census: { sha256: 'c' } }, now)).toEqual([]);
		expect(core.resumeProblems({ schema, engine: { sonarjs: '14.5.0' }, ruleSet: { sha256: 'x' }, census: { sha256: 'y' } }, now)).toEqual([
			'engine sonarjs: earlier 14.5.0, now 14.4.0.46458',
			'the rule set changed',
			'the scope census changed'
		]);
	});

	it("G-K3 LF FINGERPRINT — the rule set's and the scope census's fingerprint is one function, the sha256 of the text with each CR LF pair made LF: a CR LF checkout's text and the LF text give one fingerprint, the LF text's sha256, so --resume over a CR LF checkout of the same inputs finds nothing changed; a lone CR, and LF then CR, are kept, and CR CR LF keeps its first CR (Design F 8.3 §3, §5.1, §9, Appendix K's 3; the sponsor's rulings of 2026-12-09)", () => {
		expect(typeof core.textSha256, "runner-core's one fingerprint function").toBe('function');
		const lf = '{\n\t"rules": ["typescript:S1"]\n}\n';
		const crlf = lf.replaceAll('\n', '\r\n');
		expect([core.textSha256(crlf), core.textSha256(lf)], "CR LF and LF: the LF text's sha256").toEqual([core.sha256(lf), core.sha256(lf)]);
		const earlier = { schema: core.RUN_SCHEMA, engine: { sonarjs: '14.4.0.46458' }, ruleSet: { sha256: core.textSha256(lf) }, census: { sha256: core.textSha256(lf) } };
		const now = { engine: { sonarjs: '14.4.0.46458' }, ruleSet: { sha256: core.textSha256(crlf) }, census: { sha256: core.textSha256(crlf) } };
		expect(core.resumeProblems(earlier, now), '--resume: an LF run, resumed over a CR LF checkout').toEqual([]);
		expect([core.textSha256('a\rb\n\rc\r'), core.textSha256('a\r\r\nb')], 'a lone CR, and LF then CR, kept; CR CR LF, its last pair made LF').toEqual([core.sha256('a\rb\n\rc\r'), core.sha256('a\r\nb')]);
	});

	it("8.4 RECORD OF — the runner's record of its engine, rule set and census is built by one function, run here without the engine: the engine's versions as found, the rule set's file from the JPWB root with /, the census's file, and each text's fingerprint core.textSha256's, so LF and CR LF checkouts of the same inputs give one record (Design F 8.4, §9's runner item; G-K3-M4's and G-K3-M5's anchor)", () => {
		const rules = '{\n\t"rules": ["typescript:S1"]\n}\n';
		const census = '{\n\t"files": ["src/a.ts"]\n}\n';
		const crlf = (text: string): string => text.replaceAll('\n', '\r\n');
		const engine = { extension: '4.31.0.0', sonarjs: '14.6.0.46571' };
		const at = join(cli.JPWB_ROOT, 'scripts', 'sonar', 'rules.json');
		const want = { engine, ruleSet: { file: 'scripts/sonar/rules.json', sha256: core.sha256(rules) }, census: { file: 'scripts/sonar/scope-census.json', sha256: core.sha256(census) } };
		expect(cli.recordOf(engine, at, rules, census), 'LF texts').toEqual(want);
		expect(cli.recordOf(engine, at, crlf(rules), crlf(census)), 'CR LF texts: the same record').toEqual(want);
		expect(cli.recordOf(engine, join(cli.JPWB_ROOT, 'verif', 'fixtures', 'rules.json'), rules, census).ruleSet.file, 'another rules file: its path from the JPWB root, with /').toBe('verif/fixtures/rules.json');
	});

	for (const schema of ['jpwb-sonar-run/1', 'jpwb-sonar-run/2', 'jpwb-sonar-run/3', 'jpwb-sonar-run/4']) {
		it(`F-4 /5 — refuses to resume a run recorded as ${schema}, an earlier schema than the runner's (S4, F-4, F-48)`, () => {
			const now = { engine: { sonarjs: '14.4.0.46458' }, ruleSet: { sha256: 'r' }, census: { sha256: 'c' } };
			expect(core.RUN_SCHEMA).toBe('jpwb-sonar-run/5');
			expect(core.resumeProblems({ schema, engine: { sonarjs: '14.4.0.46458' }, ruleSet: { sha256: 'r' }, census: { sha256: 'c' } }, now)).toEqual([
				`the earlier run's record is "${schema}", not jpwb-sonar-run/5: a reused result must be one this schema's runner wrote (S4, F-4)`
			]);
		});
	}

	it('exits 3 for nothing, 4 for a listed file not analysed, 0 for all (J4)', () => {
		expect([core.exitCodeFor(0, 0), core.exitCodeFor(3, 2), core.exitCodeFor(3, 3)]).toEqual([3, 4, 0]);
	});
});

describe("judging, and the runner's settling, driven through its Run class (S4, F-3 and F-4)", () => {
	const rules = read('scripts/sonar/rules.json');
	const files = ['scripts/sonar/scope.ts', 'scripts/sonar/census.ts'];
	const at = '[Info - 10:00:00.000]';
	const startOf = (...uris: string[]): string =>
		`${at} [sonarlint : sonarlint-analysis-scheduler] Starting analysis with configuration: [\n  inputFiles: [\n${uris.map((u) => `    ${u} (UTF-8) [ts]\n`).join('')}  ]\n]\n`;
	const detected = `${at} [sonarlint : sonarlint-analysis-scheduler] Analysis detected 0 issues and 0 Security Hotspots in 300ms`;
	const noFile = `${at} [sonarlint : sonarlint-analysis-scheduler] No file to analyze`;
	const hit = (p: string): string => `${at} [org.sonar.plugins.javascript.bridge.BridgeServerImpl : nodejs-stream-consumer] Cache HIT: Reusing program for ${p} (521 files, no changes)`;

	afterEach(() => {
		vi.useRealTimers();
	});

	/** A Run with no server: its messages go nowhere, and it never stops the process. Over the JPWB root, or a root and files of the test's own. */
	function driven(maxWaitMs = 4_000, over: { readonly root?: string; readonly files?: readonly string[] } = {}): InstanceType<RunnerCli['Run']> & Record<string, any> {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setImmediate', 'Date'] });
		const listed = [...(over.files ?? files)];
		const plan = {
			root: over.root,
			pins: core.pinsFromMatrix(matrix),
			ruleSet: core.parseRuleSet(rules),
			census: committedCensus,
			files: listed,
			record: { engine: {}, ruleSet: { file: 'scripts/sonar/rules.json', sha256: core.sha256(rules) }, census: { file: CENSUS_FILE, sha256: 'c' } },
			earlier: undefined
		};
		const run = new cli.Run({ out: tempDir('driven'), all: false, files: undefined, resume: false, rules: join(ROOT, 'scripts/sonar/rules.json'), maxWaitMs }, plan as never) as InstanceType<RunnerCli['Run']> & Record<string, any>;
		for (const m of ['notify', 'send', 'stop', 'refuse', 'finish']) run[m] = vi.fn();
		run.queue = [...listed];
		run.next();
		return run;
	}

	it('PREDICTED RED (F-3, RUN-4) — a dropped file, whose own analysis lists no input and ends 100 ms after it opens, settles: it does not wait for the cap', () => {
		const run = driven();
		for (const line of [startOf(), noFile]) run.onLog(line);
		vi.advanceTimersByTime(100);
		run.onLog(detected);
		vi.advanceTimersByTime(1_600);
		expect(run.results[files[0] as string]?.status).toBe('ok');
		run.judgeAnalysis();
		expect(run.results[files[0] as string]).toMatchObject({ status: 'not analysed', kind: 'noFile', said: 'No file to analyze', judged: true });
	});

	it('PREDICTED RED (F-3, RUN-5, F-34) — the late line of a file that ran past its cap, 1 s into the next file\'s window, does not settle the next file; the next file\'s own line does', () => {
		const run = driven(10_000);
		const first = run.current?.uri as string;
		run.onLog(startOf(first));
		vi.advanceTimersByTime(10_000);
		expect(run.results[files[0] as string]?.status).toBe('timeout');
		vi.advanceTimersByTime(1);
		const second = run.current?.uri as string;
		expect(second).not.toBe(first);
		vi.advanceTimersByTime(1_000);
		run.onLog(detected);
		vi.advanceTimersByTime(2_000);
		expect(
			run.results[files[1] as string],
			"the first file's late line, 1 s into the second file's window (past the 700 ms the old rule waited), then 2 s (past the 1.5 s it would settle in), within the second file's cap"
		).toBeUndefined();
		const secondPath = join(ROOT, files[1] as string);
		for (const line of [startOf(second), hit(secondPath), detected]) run.onLog(line);
		vi.advanceTimersByTime(1_600);
		expect(run.results[files[1] as string]?.status).toBe('ok');
		run.judgeAnalysis();
		expect(run.results[files[1] as string]).toMatchObject({ status: 'ok', judged: true });
	});

	it("PREDICTED RED (F-3, RUN-5) — an analysis that begins after its file ran past its cap, listing that file, is that file's: its line does not settle the next file", () => {
		const run = driven(10_000);
		const first = run.current?.uri as string;
		vi.advanceTimersByTime(10_000);
		expect(run.results[files[0] as string]?.status).toBe('timeout');
		vi.advanceTimersByTime(1);
		const second = run.current?.uri as string;
		expect(second).not.toBe(first);
		for (const line of [startOf(first), detected]) run.onLog(line);
		vi.advanceTimersByTime(2_000);
		expect(
			run.results[files[1] as string],
			"the first file's analysis, begun while the second file was open: its list names the first file, and the file open when it began is the second"
		).toBeUndefined();
		const secondPath = join(ROOT, files[1] as string);
		for (const line of [startOf(second), hit(secondPath), detected]) run.onLog(line);
		vi.advanceTimersByTime(1_600);
		expect(run.results[files[1] as string]?.status).toBe('ok');
	});

	it("8.5 PREDICTED RED (F-3; S1c's item 200) — an analysis that begins after its file ran past its cap with none of its own begun, listing no input (the server dropped the closed file), is that file's: it does not settle the next file, whose own analysis does (Design F 8.5's runner bullet: the server analyses one request at a time, in order)", () => {
		const run = driven(10_000);
		const first = run.current?.uri as string;
		vi.advanceTimersByTime(10_000);
		expect(run.results[files[0] as string]?.status).toBe('timeout');
		vi.advanceTimersByTime(1);
		const second = run.current?.uri as string;
		expect(second).not.toBe(first);
		for (const line of [startOf(), detected]) run.onLog(line);
		vi.advanceTimersByTime(2_000);
		expect(
			run.results[files[1] as string],
			"the first file's late analysis, its input list empty, begun while the second file was open: not the second file's"
		).toBeUndefined();
		const secondPath = join(ROOT, files[1] as string);
		for (const line of [startOf(second), hit(secondPath), detected]) run.onLog(line);
		vi.advanceTimersByTime(1_600);
		expect(run.results[files[1] as string]?.status).toBe('ok');
		run.judgeAnalysis();
		expect(run.results[files[1] as string]).toMatchObject({ status: 'ok', judged: true });
	});

	it("8.5 LATE ONCE (F-3; S1c's item 200) — the late file is held for one analysis: the next analysis listing no input is the open file's, which it settles, judged noFile (Design F 8.5's runner bullet: the runner forgets the late file when the next analysis begins)", () => {
		const run = driven(10_000);
		const first = run.current?.uri as string;
		vi.advanceTimersByTime(10_000);
		expect(run.results[files[0] as string]?.status).toBe('timeout');
		vi.advanceTimersByTime(1);
		expect(run.current?.uri).not.toBe(first);
		for (const line of [startOf(), detected]) run.onLog(line);
		vi.advanceTimersByTime(2_000);
		expect(run.results[files[1] as string], "the first file's late analysis, its input list empty, settles nothing").toBeUndefined();
		for (const line of [startOf(), noFile]) run.onLog(line);
		vi.advanceTimersByTime(100);
		run.onLog(detected);
		vi.advanceTimersByTime(1_600);
		expect(run.results[files[1] as string]?.status, "the second file's own analysis, which lists no input, settles it").toBe('ok');
		run.judgeAnalysis();
		expect(run.results[files[1] as string]).toMatchObject({ status: 'not analysed', kind: 'noFile', said: 'No file to analyze', judged: true });
	});

	it("8.5 LATE FILE FAILS CLOSED (F-3; S1c's item 200) — the runner bullet's two cases: after two late files in a row, the runner holding one, the first's late analysis is read as the second's and the second's as the open file's, which then settles by an analysis that took no file, judged noFile; and where the late file's analysis never comes, the open file's own analysis, listing no input, is read as the late file's, and the open file runs to its cap (Design F 8.5's runner bullet)", () => {
		const three = [...files, 'scripts/sonar/exceptions.ts'];
		const run = driven(10_000, { files: three });
		vi.advanceTimersByTime(10_000);
		vi.advanceTimersByTime(1);
		vi.advanceTimersByTime(10_000);
		vi.advanceTimersByTime(1);
		expect(three.map((f) => run.results[f]?.status), 'two files past their caps, none of their own analysis begun').toEqual(['timeout', 'timeout', undefined]);
		for (const line of [startOf(), noFile]) run.onLog(line);
		vi.advanceTimersByTime(100);
		run.onLog(detected);
		vi.advanceTimersByTime(1_600);
		expect(run.results[three[2] as string], "the first file's late analysis, read as the second's, settles nothing").toBeUndefined();
		for (const line of [startOf(), noFile]) run.onLog(line);
		vi.advanceTimersByTime(100);
		run.onLog(detected);
		vi.advanceTimersByTime(1_600);
		expect(run.results[three[2] as string]?.status, "the second file's late analysis, read as the open file's, settles it").toBe('ok');
		run.judgeAnalysis();
		expect(run.results[three[2] as string], 'judged as an analysis that took no file: not analysed').toMatchObject({ status: 'not analysed', kind: 'noFile', judged: true });
		const never = driven(10_000);
		vi.advanceTimersByTime(10_000);
		vi.advanceTimersByTime(1);
		for (const line of [startOf(), noFile]) never.onLog(line);
		vi.advanceTimersByTime(100);
		never.onLog(detected);
		vi.advanceTimersByTime(1_600);
		expect(never.results[files[1] as string], "the open file's own analysis, read as the late file's, settles nothing").toBeUndefined();
		vi.advanceTimersByTime(10_000);
		expect(never.results[files[1] as string]?.status, 'the open file runs to its cap').toBe('timeout');
	});

	it("8.5 CONTROL (F-3, RUN-4) — after a file that ran past its cap once its own analysis had begun, an analysis listing no input is the open file's: a dropped next file settles at once, judged noFile (Design F 8.5's runner bullet)", () => {
		const run = driven(10_000);
		const first = run.current?.uri as string;
		run.onLog(startOf(first));
		vi.advanceTimersByTime(10_000);
		expect(run.results[files[0] as string]?.status).toBe('timeout');
		vi.advanceTimersByTime(1);
		run.onLog(detected);
		expect(run.results[files[1] as string], "the first file's own late line settles nothing").toBeUndefined();
		for (const line of [startOf(), noFile]) run.onLog(line);
		vi.advanceTimersByTime(100);
		run.onLog(detected);
		vi.advanceTimersByTime(1_600);
		expect(run.results[files[1] as string]?.status).toBe('ok');
		run.judgeAnalysis();
		expect(run.results[files[1] as string]).toMatchObject({ status: 'not analysed', kind: 'noFile', said: 'No file to analyze', judged: true });
	});

	it('PREDICTED RED (F-19, FR-1) — through the Run: a failure of the whole JS/TS analysis is a failure of the file its analysis began with', () => {
		const run = driven();
		const firstPath = join(ROOT, files[0] as string);
		const failed = '[Error - 10:00:00.000] [org.sonar.plugins.javascript.analysis.JsTsSensor : sonarlint-analysis-scheduler] Failure during analysis';
		for (const line of [startOf(run.current?.uri as string), hit(firstPath), failed, detected]) run.onLog(line);
		vi.advanceTimersByTime(1_600);
		expect(run.results[files[0] as string]?.status).toBe('ok');
		run.judgeAnalysis();
		expect(run.results[files[0] as string]).toMatchObject({ status: 'not analysed', kind: 'sensor', said: 'Failure during analysis', judged: true });
	});

	it('PREDICTED RED (F-47, R3R-4) — through the Run: a batched analysis that fails as a whole fails each file it lists, the one settled before it too', () => {
		const run = driven();
		const first = run.current?.uri as string;
		run.onNotification({ method: 'textDocument/publishDiagnostics', params: { uri: first, diagnostics: [] } });
		vi.advanceTimersByTime(2_500);
		expect(run.results[files[0] as string]?.status).toBe('ok');
		vi.advanceTimersByTime(1);
		const second = run.current?.uri as string;
		expect([second !== undefined, second !== first]).toEqual([true, true]);
		vi.advanceTimersByTime(800);
		const failed = '[Error - 10:00:00.000] [org.sonar.plugins.javascript.analysis.JsTsSensor : sonarlint-analysis-scheduler] Failure during analysis';
		for (const line of [startOf(first, second), hit(join(ROOT, files[0] as string)), failed, detected]) run.onLog(line);
		vi.advanceTimersByTime(1_600);
		run.judgeAnalysis();
		const whole = { status: 'not analysed', kind: 'sensor', said: 'Failure during analysis', judged: true };
		expect(run.results[files[0] as string], 'named by its program line, and in the batch that failed').toMatchObject(whole);
		expect(run.results[files[1] as string]).toMatchObject(whole);
	});

	it("F-47, R3R-4 — a whole-analysis failure of an analysis begun after its file ran past its cap is that file's, not the next file's", () => {
		const run = driven(10_000);
		const first = run.current?.uri as string;
		vi.advanceTimersByTime(10_000);
		vi.advanceTimersByTime(1);
		const second = run.current?.uri as string;
		expect([second !== undefined, second !== first]).toEqual([true, true]);
		const failed = '[Error - 10:00:00.000] [org.sonar.plugins.javascript.analysis.JsTsSensor : sonarlint-analysis-scheduler] Failure during analysis';
		for (const line of [startOf(first), failed]) run.onLog(line);
		for (const line of [startOf(second), hit(join(ROOT, files[1] as string)), detected]) run.onLog(line);
		vi.advanceTimersByTime(1_600);
		run.judgeAnalysis();
		expect(run.results[files[1] as string]).toMatchObject({ status: 'ok', judged: true });
	});

	it('PREDICTED RED (F-4) — a write mid-run judges the files settled at least JUDGE_AFTER_MS before, and leaves a file settled since unjudged', () => {
		expect(cli.JUDGE_AFTER_MS).toBe(10_000);
		const judged = core.judgeResults(
			{ 'a.ts': { status: 'ok', findings: [] }, 'b.ts': { status: 'ok', findings: [] }, 'c.ts': { status: 'ok', reused: true, judged: true, findings: [] }, 'd.ts': { status: 'timeout', findings: [] } },
			new Map([
				['a.ts', 1_000],
				['b.ts', 9_000]
			]),
			5_000,
			(file: string) => (file === 'a.ts' ? { analysed: false, kind: 'notNamed' } : { analysed: true })
		);
		expect(judged.results).toEqual({
			'a.ts': { status: 'not analysed', kind: 'notNamed', judged: true, findings: [] },
			'b.ts': { status: 'ok', findings: [] },
			'c.ts': { status: 'ok', reused: true, judged: true, findings: [] },
			'd.ts': { status: 'timeout', findings: [] }
		});
		expect(judged.notAnalysed).toEqual([{ file: 'a.ts', kind: 'notNamed' }]);
		const failed = core.judgeResults({ 'e.ts': { status: 'ok', findings: [] } }, new Map(), Number.POSITIVE_INFINITY, () => ({ analysed: false, kind: 'parse', said: 'at line 2: x' }));
		expect([failed.results['e.ts'], failed.notAnalysed], "a failure's kind, and the server's words").toEqual([
			{ status: 'not analysed', kind: 'parse', said: 'at line 2: x', judged: true, findings: [] },
			[{ file: 'e.ts', kind: 'parse', said: 'at line 2: x' }]
		]);
		const atEnd = core.judgeResults({ 'b.ts': { status: 'ok', findings: [] } }, new Map(), Number.POSITIVE_INFINITY, () => ({ analysed: true }));
		expect(atEnd.results['b.ts']).toEqual({ status: 'ok', judged: true, findings: [] });
	});

	it('PREDICTED RED (F-4) — the runner\'s own write mid-run judges before it writes: results.json marks a file settled 10 s before as judged, and not one settled since', () => {
		const run = driven();
		const firstPath = join(ROOT, files[0] as string);
		for (const line of [startOf(run.current?.uri as string), hit(firstPath), detected]) run.onLog(line);
		vi.advanceTimersByTime(1_600);
		run.write('running');
		const early = JSON.parse(readFileSync(join(run.args.out as string, 'results.json'), 'utf8')) as Record<string, { judged?: boolean }>;
		expect(early[files[0] as string]?.judged, 'settled under 10 s ago').toBeUndefined();
		vi.advanceTimersByTime(cli.JUDGE_AFTER_MS);
		run.write('running');
		const later = JSON.parse(readFileSync(join(run.args.out as string, 'results.json'), 'utf8')) as Record<string, { judged?: boolean; status?: string }>;
		expect(later[files[0] as string]).toMatchObject({ status: 'ok', judged: true });
	});

	it('PREDICTED RED (F-4) — the runner\'s own write mid-run judges through judgeResults, with its settling times', () => {
		const run = driven();
		const firstPath = join(ROOT, files[0] as string);
		for (const line of [startOf(run.current?.uri as string), hit(firstPath), detected]) run.onLog(line);
		vi.advanceTimersByTime(1_600);
		expect(run.results[files[0] as string]?.judged).toBeUndefined();
		run.judgeAnalysis(Date.now() - cli.JUDGE_AFTER_MS);
		expect(run.results[files[0] as string]?.judged, 'settled under 10 s ago').toBeUndefined();
		vi.advanceTimersByTime(cli.JUDGE_AFTER_MS);
		run.judgeAnalysis(Date.now() - cli.JUDGE_AFTER_MS);
		expect(run.results[files[0] as string]).toMatchObject({ status: 'ok', judged: true });
	});

	/** A diagnostic as the server publishes one: its rule key, message and severity, on a line (numbered from 0). */
	const diagnostic = (line: number, message = `on line ${line}`) => ({ code: 'typescript:S1', message, severity: 3, range: { start: { line, character: 2 }, end: { line, character: 3 } } });

	it("§2 CODE — a finding's code is its line of the text the runner sent, split at CR LF, a lone CR and LF and never at U+2028, a line past the last read as empty; through the Run, the text sent with didOpen, never the file read again", () => {
		const sent = 'a\r\nb\rc\nd\u2028e';
		const found = core.findingsOf([0, 1, 2, 3, 9].map((n) => diagnostic(n)), sent, ['X:', 'repo'].join(BACKSLASH));
		expect(found.map((f) => f.code)).toEqual(['a', 'b', 'c', 'd\u2028e', '']);
		expect(found[0], 'the finding as the runner records it, its line ending removed').toEqual({ rule: 'typescript:S1', line: 1, column: 3, message: 'on line 0', severity: 3, code: 'a' });
		expect(core.findingsOf([diagnostic(0)], ' \tconst  x = 1; ', 'r')[0]?.code, 'its white space kept: the identity removes it, the record does not').toBe(' \tconst  x = 1; ');
		const root = tempDir('code');
		writeFileSync(join(root, 'a.ts'), sent);
		const run = driven(4_000, { root, files: ['a.ts'] });
		const opened = (run.notify as ReturnType<typeof vi.fn>).mock.calls.find(([method]) => method === 'textDocument/didOpen')?.[1] as { textDocument: { text: string } } | undefined;
		expect(opened?.textDocument.text, 'the text the runner sent').toBe(sent);
		writeFileSync(join(root, 'a.ts'), 'x\ny\nz\n');
		run.onNotification({ method: 'textDocument/publishDiagnostics', params: { uri: run.current?.uri, diagnostics: [0, 1, 2, 3, 9].map((n) => diagnostic(n)) } });
		vi.advanceTimersByTime(2_500);
		const recorded = (run.results['a.ts'] as { findings: { code: string }[] } | undefined)?.findings.map((f) => f.code);
		expect(recorded, 'the lines of the text sent, though the file was written again since').toEqual(['a', 'b', 'c', 'd\u2028e', '']);
	});

	it('Q4 IMPACTS — what the server sends beside a diagnostic, its impacts, is not recorded: not in a finding findingsOf makes, and, through the Run, not in the results.json it writes', () => {
		/** A diagnostic with impacts beside it, as a server may send them (their shape is unmeasured: the plan's Q4). */
		const withImpacts = (line: number) => ({ ...diagnostic(line), data: { impacts: [{ softwareQuality: 'MAINTAINABILITY', severity: 'MEDIUM' }] } });
		expect(core.findingsOf([withImpacts(0)], 'a', 'r'), 'the finding findingsOf makes').toEqual([{ rule: 'typescript:S1', line: 1, column: 3, message: 'on line 0', severity: 3, code: 'a' }]);
		const run = driven();
		run.onNotification({ method: 'textDocument/publishDiagnostics', params: { uri: run.current?.uri, diagnostics: [withImpacts(0)] } });
		vi.advanceTimersByTime(2_500);
		run.write('incomplete');
		const written = JSON.parse(readFileSync(join(run.args.out as string, 'results.json'), 'utf8')) as Record<string, { findings?: unknown[] }>;
		expect(written[files[0] as string]?.findings, "results.json's finding, as the Run recorded it").toEqual([{ rule: 'typescript:S1', line: 1, column: 3, message: 'on line 0', severity: 3, code: expect.any(String) }]);
	});

	it("R6-3 KINDS — each of the nine kinds renders the runner's words for it beside the server's, as the reason it wrote before /5; through the Run, a file not analysed carries its kind and the server's words, in both files, and no reason", () => {
		const kinds: readonly (readonly [string, string | undefined, string])[] = [
			['parse', 'at line 2: Expression expected.', 'the analyzer could not parse it: "at line 2: Expression expected."'],
			['analyze', 'TypeError: x', 'the analyzer failed on it: "TypeError: x"'],
			['sensor', 'Failure during analysis', 'the JS/TS analysis failed as a whole: "Failure during analysis"'],
			['unsaved', 'at line 7', 'the analyzer could not save a finding in it: "at line 7"'],
			['skipped', 'Skipping analysis result for unknown file path', 'the analyzer skipped its result: "Skipping analysis result for unknown file path"'],
			['noFile', 'No file to analyze', 'the server took no file to analyse ("No file to analyze")'],
			['notIndexed', '0 files indexed', 'the server indexed no file ("0 files indexed")'],
			['bridgeTookNone', '0 source files to be analyzed', 'the JS/TS analyzer took no source file ("0 source files to be analyzed")'],
			['notNamed', undefined, 'no line of the JS/TS analyzer named it']
		];
		expect(Object.keys(core.KIND_WORDS).sort(), 'the nine kinds').toEqual(kinds.map(([kind]) => kind).sort());
		for (const [kind, said, text] of kinds) expect(core.notAnalysedText({ kind, said }), kind).toBe(text);
		expect(core.notAnalysedText({ kind: 'noFile' }), 'an input list that was empty, and no words of the server').toBe('the server took no file to analyse');
		expect(core.notAnalysedText({ kind: 'later', said: 'x' }), 'a kind this runner does not know').toBe('the runner\'s kind "later" ("x")');
		const run = driven();
		for (const line of [startOf(), noFile]) run.onLog(line);
		vi.advanceTimersByTime(100);
		run.onLog(detected);
		vi.advanceTimersByTime(1_600);
		run.judgeAnalysis();
		const result = run.results[files[0] as string] as Record<string, unknown>;
		expect(result).toMatchObject({ status: 'not analysed', kind: 'noFile', said: 'No file to analyze', judged: true });
		expect(Object.keys(result), 'a /5 result holds no reason').not.toContain('reason');
		run.write('incomplete');
		const written = JSON.parse(readFileSync(join(run.args.out as string, 'run.json'), 'utf8')) as { files: { notAnalysed: unknown[] } };
		expect(written.files.notAnalysed, "run.json's files not analysed").toEqual([
			{ file: files[0], status: 'not analysed', kind: 'noFile', said: 'No file to analyze' },
			{ file: files[1], status: 'not reached' }
		]);
		const results = JSON.parse(readFileSync(join(run.args.out as string, 'results.json'), 'utf8')) as Record<string, Record<string, unknown>>;
		expect(Object.keys(results[files[0] as string] ?? {}), "results.json's result").not.toContain('reason');
	});

	it("B7-7 ROOT — through the Run, a finding's message has the checkout's root written <root>, and a failure's words keep the root as the server wrote them", () => {
		const run = driven();
		const uri = run.current?.uri as string;
		const dependency = join(ROOT, 'node_modules', 'x', 'index.js');
		run.onLog(`[Warn - 10:00:00.000] [org.sonar.plugins.javascript.analysis.AnalysisProcessor : sonarlint-analysis-scheduler] Failed to analyze file [[uri=${uri}]]: Error: Cannot find module '${dependency}'`);
		run.onNotification({ method: 'textDocument/publishDiagnostics', params: { uri, diagnostics: [diagnostic(0, `'${dependency}' imported multiple times.`)] } });
		vi.advanceTimersByTime(2_500);
		run.judgeAnalysis();
		const result = run.results[files[0] as string] as { status: string; kind?: string; said?: string; findings: { message: string }[] };
		expect(result.findings.map((f) => f.message), 'the message').toEqual([`'${['<root>', 'node_modules', 'x', 'index.js'].join(sep)}' imported multiple times.`]);
		expect([result.kind, result.said], "the failure's words, as the server wrote them").toEqual(['analyze', `Error: Cannot find module '${dependency}'`]);
	});

	it("CENSUS HASH — the runner's record holds the census's scope-settings hash under its own name: the one function's, which baseline.ts gives the sweep", () => {
		const run = driven();
		run.write('complete');
		const written = JSON.parse(readFileSync(join(run.args.out as string, 'run.json'), 'utf8')) as { census: Record<string, unknown> };
		expect(written.census.scopeSettingsHash, "runner-core's").toBe(core.scopeSettingsHash(committedCensus));
		expect(written.census.scopeSettingsHash, "baseline.ts's").toBe(scopeSettingsHash(committedCensus));
	});
});

describe("the runner's arguments", () => {
	it('needs an output folder and exactly one of --all and --files', () => {
		expect(refusalOf(() => cli.parseArgs(['--all']))).toBe('usage: --out <new folder> is required');
		expect(refusalOf(() => cli.parseArgs(['--out', 'x']))).toBe('usage: give exactly one of --all and --files <list>');
		expect(refusalOf(() => cli.parseArgs(['--out', 'x', '--all', '--files', 'y']))).toBe('usage: give exactly one of --all and --files <list>');
		expect(refusalOf(() => cli.parseArgs(['--out', 'x', '--all', '--frobnicate']))).toBe('usage: unknown argument --frobnicate');
		const a = cli.parseArgs(['--out', 'x', '--all']);
		expect(a.rules.replaceAll('\\', '/')).toMatch(/scripts\/sonar\/rules\.json$/);
		expect([a.all, a.resume, a.maxWaitMs]).toEqual([true, false, 120_000]);
	});
});

describe('what the server analysed (JAN-SONARCM S4): the analyzer names each file it analyses, and nothing else is proof', () => {
	// Each line is in the server's own form, as the probes of 2026-11-18 logged it (roadmap S4, "What the probes
	// measured"); only the checkout's path is made up. S1's runner took "Analysis detected 0 issues" for proof, and the
	// server logs it for a file it dropped too.
	const ROOT_FWD = fwd('X', 'repo');
	const at = '[Info - 10:00:00.000]';
	const start = (...uris: string[]): string =>
		`${at} [sonarlint : sonarlint-analysis-scheduler] Starting analysis with configuration: [\n  baseDir: X:\\repo\n  activeRules: [440 typescript]\n  inputFiles: [\n${uris.map((u) => `    ${u} (UTF-8) [ts]\n`).join('')}  ]\n]\n`;
	const indexed = (n: number): string => `${at} [sonarlint : Report about progress of file indexation] ${n} ${n === 1 ? 'file' : 'files'} indexed`;
	const bridge = (n: number): string =>
		`${at} [org.sonar.plugins.javascript.bridge.BridgeServerImpl : nodejs-stream-consumer] ${n} ${n === 1 ? 'source file' : 'source files'} to be analyzed`;
	const secrets = `${at} [org.sonar.plugins.common.MultiFileProgressReport : Progress of the text and secrets analysis] 1 source file to be analyzed for the text and secrets analysis`;
	const hit = (p: string): string => `${at} [org.sonar.plugins.javascript.bridge.BridgeServerImpl : nodejs-stream-consumer] Cache HIT: Reusing program for ${p} (521 files, no changes)`;
	const miss = (p: string, tail = ' (+ 118 additional root files)'): string =>
		`${at} [org.sonar.plugins.javascript.bridge.BridgeServerImpl : nodejs-stream-consumer] Cache MISS: Creating new program for ${p}${tail}`;
	const parseFailed = (uri: string): string =>
		`[Warn - 10:00:00.000] [org.sonar.plugins.javascript.analysis.AnalysisProcessor : sonarlint-analysis-scheduler] Failed to parse file [[uri=${uri}]] at line 2: Expression expected.`;
	const noFile = `${at} [sonarlint : sonarlint-analysis-scheduler] No file to analyze`;
	const detected = (n: number): string => `${at} [sonarlint : sonarlint-analysis-scheduler] Analysis detected ${n} issues and 0 Security Hotspots in 300ms`;

	/** One file's analysis: its lines observed, in the order given, while it is the file open. */
	function judge(file: string, lines: readonly string[]): { analysed: boolean; kind?: string; said?: string } {
		const ev = core.analysisEvidence();
		for (const l of lines) ev.observe(l, file);
		return ev.verdict(file);
	}

	it('CONTROL — a file the analyzer names, by a program line of either kind, is analysed', () => {
		const a = `${ROOT_FWD}/scripts/a.ts`;
		const uri = `file:///${a}`;
		expect(judge(a, [start(uri), indexed(1), bridge(1), miss(a), secrets, detected(1)])).toEqual({ analysed: true });
		expect(judge(a, [start(uri), indexed(1), bridge(1), hit(a), detected(0)])).toEqual({ analysed: true });
		expect(judge(a, [start(uri), indexed(1), bridge(1), miss(a, ''), detected(0)])).toEqual({ analysed: true });
	});

	it('PREDICTED RED — the server took no file: no input file, and "No file to analyze" (a file over its 5 MiB limit)', () => {
		const tookNone = { analysed: false, kind: 'noFile', said: 'No file to analyze' };
		const ledger = `${ROOT_FWD}/scripts/mutants/ledger.ts`;
		expect(judge(ledger, [start(), noFile, detected(0)])).toEqual(tookNone);
		// Each signal alone says it: the analysis listing no input file, which gives no words of the server's, and the
		// server's own words.
		expect(judge(ledger, [start(), detected(0)]), 'no input file alone').toEqual({ analysed: false, kind: 'noFile' });
		expect(judge(ledger, [noFile, detected(0)]), '"No file to analyze" alone').toEqual(tookNone);
	});

	it('PREDICTED RED — the server indexed no file (SonarJS leaves out **/*.d.ts)', () => {
		const a = `${ROOT_FWD}/apps/x/src/app.d.ts`;
		expect(judge(a, [start(`file:///${a}`), indexed(0), secrets, detected(0)])).toEqual({ analysed: false, kind: 'notIndexed', said: '0 files indexed' });
	});

	it("PREDICTED RED — indexed, but the analyzer took no source file (SonarJS's 1,000,000-byte limit); the text-and-secrets count is not the analyzer's", () => {
		const a = `${ROOT_FWD}/scripts/big.ts`;
		expect(judge(a, [start(`file:///${a}`), indexed(1), bridge(0), secrets, detected(0)])).toEqual({
			analysed: false,
			kind: 'bridgeTookNone',
			said: '0 source files to be analyzed'
		});
	});

	it('PREDICTED RED — a parse failure after the program line: the analyzer named the file but did not analyse it', () => {
		const a = `${ROOT_FWD}/scripts/syntax.ts`;
		expect(judge(a, [start(`file:///${a}`), indexed(1), bridge(1), hit(a), parseFailed(`file:///${a}`), detected(0)])).toEqual({
			analysed: false,
			kind: 'parse',
			said: 'at line 2: Expression expected.'
		});
	});

	const analyzeFailed = (uri: string, tail: string): string =>
		`[Warn - 10:00:00.000] [org.sonar.plugins.javascript.analysis.AnalysisProcessor : sonarlint-analysis-scheduler] Failed to analyze file [[uri=${uri}]]${tail}`;

	it('PREDICTED RED (F-1) — the analyzer failed on a file it named: TypeScript\'s failure, and a failure with no line', () => {
		const a = `${ROOT_FWD}/scripts/fails.ts`;
		const uri = `file:///${a}`;
		expect(judge(a, [start(uri), indexed(1), bridge(1), hit(a), analyzeFailed(uri, ' from TypeScript: Debug Failure. False expression.'), detected(0)])).toEqual({
			analysed: false,
			kind: 'analyze',
			said: 'from TypeScript: Debug Failure. False expression.'
		});
		expect(judge(a, [start(uri), indexed(1), bridge(1), miss(a), analyzeFailed(uri, ': TypeError: Cannot read properties of undefined'), detected(0)])).toEqual({
			analysed: false,
			kind: 'analyze',
			said: 'TypeError: Cannot read properties of undefined'
		});
		expect(core.parseAnalysisFailure(analyzeFailed(uri, ': x'))).toEqual({ path: core.comparablePath(a), kind: 'analyze', said: 'x' });
		expect(core.parseAnalysisFailure(parseFailed(uri))).toEqual({ path: core.comparablePath(a), kind: 'parse', said: 'at line 2: Expression expected.' });
	});

	// F-19's four messages are the pinned jars' own strings (S4's second review); no probe logged one, so the rest of
	// each line below is made up, in the form of the lines around it.
	const wholeFailures: readonly (readonly [string, string])[] = [
		[
			'[Error - 10:00:00.000] [org.sonar.plugins.javascript.bridge.BridgeServerImpl : sonarlint-analysis-scheduler] Failed to get response from analysis\njava.util.concurrent.CompletionException: java.net.http.HttpTimeoutException: request timed out',
			'Failed to get response from analysis'
		],
		['[Error - 10:00:00.000] [org.sonar.plugins.javascript.analysis.JsTsSensor : sonarlint-analysis-scheduler] Failure during analysis', 'Failure during analysis'],
		[
			'[Error - 10:00:00.000] [org.sonar.plugins.javascript.bridge.BridgeServerImpl : nodejs-stream-consumer] Received error from analyzer runtime: Debug Failure. False expression.',
			'Received error from analyzer runtime: Debug Failure. False expression.'
		],
		["[Error - 10:00:00.000] [sonarlint : sonarlint-analysis-scheduler] Error executing sensor: 'JavaScript/TypeScript/CSS analysis'", "Error executing sensor: 'JavaScript/TypeScript/CSS analysis'"]
	];

	it('PREDICTED RED (F-19, FR-1) — the JS/TS analysis failed as a whole, in each of its four forms: the file it ran on is not analysed, in the engine\'s words to the end of its line', () => {
		const a = `${ROOT_FWD}/scripts/whole.ts`;
		const uri = `file:///${a}`;
		for (const [line, words] of wholeFailures) {
			expect(judge(a, [start(uri), indexed(1), bridge(1), hit(a), line, detected(0)]), words).toEqual({ analysed: false, kind: 'sensor', said: words });
			expect(core.parseSensorFailure(line)).toBe(words);
		}
		for (const line of [start(uri), indexed(1), bridge(1), hit(a), miss(a), secrets, noFile, detected(3), parseFailed(uri)]) expect(core.parseSensorFailure(line), line).toBeUndefined();
	});

	it('PREDICTED RED (F-47, R3R-4) — the files an analysis is for: each it lists, or the file open when an empty one began; a failure of the whole batch fails each', () => {
		const a = `${ROOT_FWD}/scripts/a.ts`;
		const b = `${ROOT_FWD}/scripts/b.ts`;
		const [ca, cb] = [core.comparablePath(a), core.comparablePath(b)];
		expect(core.analysisFilesOf({ files: [ca, cb], openAtStart: cb })).toEqual([ca, cb]);
		expect(core.analysisFilesOf({ files: [], openAtStart: cb })).toEqual([cb]);
		expect(core.analysisFilesOf(undefined)).toEqual([]);
		const [line, words] = wholeFailures[1] as readonly [string, string];
		const ev = core.analysisEvidence();
		for (const l of [start(`file:///${a}`, `file:///${b}`), hit(a), line, detected(0)]) ev.observe(l, [ca, cb]);
		const whole = { analysed: false, kind: 'sensor', said: words };
		expect([ev.verdict(a), ev.verdict(b)]).toEqual([whole, whole]);
	});

	it("PREDICTED RED (F-48, R3R-5) — a finding SonarJS could not save, or a result it skipped, leaves the file not analysed, in the engine's words; a suppressed issue's line and a resolution's do not", () => {
		const a = `${ROOT_FWD}/scripts/a.ts`;
		const uri = `file:///${a}`;
		const warn = '[Warn - 10:00:00.000] [org.sonar.plugins.javascript.analysis.AnalysisProcessor : sonarlint-analysis-scheduler]';
		expect(judge(a, [start(uri), indexed(1), bridge(1), hit(a), `${warn} Failed to save issue in ${uri} at line 7`, detected(1)])).toEqual({
			analysed: false,
			kind: 'unsaved',
			said: 'at line 7'
		});
		const skipped = '[Warn - 10:00:00.000] [org.sonar.plugins.javascript.analysis.WebSensor : sonarlint-analysis-scheduler] Skipping analysis result for unknown file path: X:\\repo\\scripts\\A.ts';
		expect(judge(a, [start(uri), indexed(1), bridge(1), hit(a), skipped, detected(0)])).toEqual({
			analysed: false,
			kind: 'skipped',
			said: 'Skipping analysis result for unknown file path'
		});
		for (const harmless of [`${warn} Failed to save suppressed issue in ${uri} at line 7`, `${warn} Failed to save issue resolution in ${uri} at line 7`]) {
			expect(judge(a, [start(uri), indexed(1), bridge(1), hit(a), harmless, detected(0)]), harmless).toEqual({ analysed: true });
		}
	});

	it("F-19 — a file's own failure keeps its own words, whichever line comes first", () => {
		const a = `${ROOT_FWD}/scripts/fails.ts`;
		const uri = `file:///${a}`;
		const own = { analysed: false, kind: 'analyze', said: 'TypeError: x' };
		const whole = (wholeFailures[1] as readonly [string, string])[0];
		expect(judge(a, [start(uri), hit(a), analyzeFailed(uri, ': TypeError: x'), whole, detected(0)])).toEqual(own);
		expect(judge(a, [start(uri), hit(a), whole, analyzeFailed(uri, ': TypeError: x'), detected(0)])).toEqual(own);
	});

	it('PREDICTED RED (F-2) — a file named by "Recreating program with changes from" is analysed', () => {
		const a = `${ROOT_FWD}/scripts/bom.ts`;
		const recreating = `${at} [org.sonar.plugins.javascript.bridge.BridgeServerImpl : nodejs-stream-consumer] Cache HIT: Recreating program with changes from ${a} (521 files, no changes)`;
		expect(judge(a, [start(`file:///${a}`), indexed(1), bridge(1), recreating, detected(0)])).toEqual({ analysed: true });
	});

	it('F-3 — an analysis starts with its input files: one, or none for a file the server dropped', () => {
		const a = `${ROOT_FWD}/apps/x/src/routes/[id]/a.ts`;
		expect(core.parseAnalysisStart(start(`file:///${ROOT_FWD}/apps/x/src/routes/%5Bid%5D/a.ts`))).toEqual([core.comparablePath(a)]);
		expect(core.parseAnalysisStart(start())).toEqual([]);
		expect(core.parseAnalysisStart(detected(0))).toBeUndefined();
		expect(core.analysisFileOf({ files: [core.comparablePath(a)], openAtStart: undefined })).toBe(core.comparablePath(a));
		expect(core.analysisFileOf({ files: [], openAtStart: fwd('x', 'repo', 'b.ts') })).toBe(fwd('x', 'repo', 'b.ts'));
		expect(core.analysisFileOf(undefined)).toBeUndefined();
	});

	it('PREDICTED RED (F-3) — "Analysis detected" settles the open file only when the analysis it ends is that file\'s', () => {
		const open = 'X:\\repo\\scripts\\b.ts';
		expect(core.detectedSettles({ analysisFile: fwd('x', 'repo', 'scripts', 'b.ts'), openFile: open, sinceOpenMs: 100 }), 'its own, early').toBe(true);
		expect(core.detectedSettles({ analysisFile: fwd('x', 'repo', 'scripts', 'a.ts'), openFile: open, sinceOpenMs: 9_000 }), "another file's, late").toBe(false);
		expect(core.detectedSettles({ analysisFile: undefined, openFile: open, sinceOpenMs: 100 }), 'no start seen: the earlier rule').toBe(false);
		expect(core.detectedSettles({ analysisFile: undefined, openFile: open, sinceOpenMs: 900 })).toBe(true);
	});

	it('PREDICTED RED — no line of the analyzer at all', () => {
		const a = `${ROOT_FWD}/scripts/quiet.ts`;
		expect(judge(a, [start(`file:///${a}`), indexed(1), secrets, detected(0)])).toEqual({ analysed: false, kind: 'notNamed' });
	});

	it("PREDICTED RED — a program line's words from another logger do not count: only the JS/TS analyzer's", () => {
		const a = `${ROOT_FWD}/scripts/a.ts`;
		const other = `${at} [org.sonar.plugins.common.MultiFileProgressReport : Progress of the text and secrets analysis] Cache HIT: Reusing program for ${a}`;
		expect(judge(a, [start(`file:///${a}`), indexed(1), other])).toEqual({ analysed: false, kind: 'notNamed' });
	});

	it('PREDICTED RED — a program line naming another file does not count for the file open', () => {
		const a = `${ROOT_FWD}/scripts/a.ts`;
		expect(judge(a, [start(`file:///${a}`), indexed(1), bridge(1), hit(`${ROOT_FWD}/scripts/b.ts`), detected(0)])).toEqual({
			analysed: false,
			kind: 'notNamed'
		});
	});

	it('a program line that comes after "Analysis detected", even with the next file open, still counts for the file it names', () => {
		const a = `${ROOT_FWD}/scripts/a.ts`;
		const b = `${ROOT_FWD}/scripts/b.ts`;
		const ev = core.analysisEvidence();
		for (const l of [start(`file:///${a}`), indexed(1), bridge(1), detected(0)]) ev.observe(l, a);
		for (const l of [miss(a), start(`file:///${b}`), indexed(1), bridge(1), hit(b), detected(0)]) ev.observe(l, b);
		expect([ev.verdict(a), ev.verdict(b)]).toEqual([{ analysed: true }, { analysed: true }]);
	});

	it('matches a path with [id], either drive-letter case and either slash, and decodes a URI', () => {
		const open = 'X:\\repo\\apps\\x\\src\\routes\\[id]\\+page.server.ts';
		const named = fwd('x', 'repo', 'apps', 'x', 'src', 'routes', '[id]', '+page.server.ts');
		const uri = fileUri('X', 'repo', 'apps', 'x', 'src', 'routes', '%5Bid%5D', '+page.server.ts');
		expect(judge(open, [start(uri), indexed(1), bridge(1), hit(named)])).toEqual({ analysed: true });
		expect(judge(open, [hit(named), parseFailed(uri)]).analysed).toBe(false);
		expect(core.uriPath(fileUri('E', 'a', '%5Bid%5D', 'b.ts'))).toBe(fwd('E', 'a', '[id]', 'b.ts'));
	});

	it("writes the checkout's path in a message as <root>, in each form, and leaves any other text alone", () => {
		const root = 'X:\\repo\\pkg';
		expect(core.rootRelativeMessage("'X:\\repo\\pkg\\node_modules\\@a\\dist\\index.js' imported multiple times.", root)).toBe(
			"'<root>\\node_modules\\@a\\dist\\index.js' imported multiple times."
		);
		expect(core.rootRelativeMessage(`see ${fwd('x', 'repo', 'pkg', 'a.ts')} and ${fileUri('X', 'repo', 'pkg', 'b.ts')}`, root)).toBe('see <root>/a.ts and <root>/b.ts');
		expect(core.rootRelativeMessage('Y:\\other\\pkg\\a.ts, and a plain message', root)).toBe('Y:\\other\\pkg\\a.ts, and a plain message');
	});

	it("8.4 R1-4 ROOT ENDS — the checkout's path is written <root> only where its folder ends, by the sweep's rule (FOLDER_ENDS: a separator, a line end, the text's end, or a character no file name holds): a sibling folder whose name begins with the root's last segment is left whole, a machine path for the sweep's redaction, never <root>-old (Design F 8.4, §9's runner item; R1-4)", () => {
		const root = fwd('E', 'work', 'jpwb');
		const siblings = [`see ${fwd('E', 'work', 'jpwb-old', 'node_modules', 'x', 'index.d.ts')}`, `see ${bwd('e', 'work', 'jpwb-old', 'x.ts')}`, `see ${fileUri('E', 'work', 'jpwb-old', 'x.ts')}`, `see ${fwd('E', 'work', 'jpwbx')} and ${fwd('E', 'work', 'jpwb.bak', 'y.ts')}`];
		expect(
			siblings.map((m) => core.rootRelativeMessage(m, root)),
			'a sibling folder, in each form: left whole'
		).toEqual(siblings);
		const ends = [`see ${fwd('E', 'work', 'jpwb', 'x.ts')}`, `see ${bwd('e', 'work', 'jpwb', 'x.ts')}`, `see ${fileUri('E', 'work', 'jpwb', 'x.ts')}`, `the folder ${fwd('E', 'work', 'jpwb')}`, `in "${fwd('E', 'work', 'jpwb')}": none`, `${fwd('E', 'work', 'jpwb')}\n${fwd('E', 'work', 'jpwb')}\r\n`, `see ${fwd('E', 'work', 'jpwb-old', 'a.ts')} and ${fwd('E', 'work', 'jpwb', 'b.ts')}`];
		expect(
			ends.map((m) => core.rootRelativeMessage(m, root)),
			"where its folder ends: a slash, a backslash, the URI's own, the text's end, a character no file name holds, a line end; each occurrence judged alone"
		).toEqual(['see <root>/x.ts', 'see <root>\\x.ts', 'see <root>/x.ts', 'the folder <root>', 'in "<root>": none', '<root>\n<root>\r\n', `see ${fwd('E', 'work', 'jpwb-old', 'a.ts')} and <root>/b.ts`]);
	});
});

describe("Design F's shared pieces: the splitter, white space, a finding's identity and the PATH test (S4; Design F §2, §5.5)", () => {
	it('§2 SPLITTER — a text splits where the engine splits it, at CR LF, at a lone CR and at LF, never at U+2028, and a line past the last reads as empty', () => {
		const lines = core.splitLines('a\r\nb\rc\nd\u2028e\n');
		expect(lines).toEqual(['a', 'b', 'c', 'd\u2028e', '']);
		expect(core.lineAt(lines, 3)).toBe('d\u2028e');
		expect(core.lineAt(lines, 5), 'past the last line').toBe('');
		expect(core.lineAt(lines, 9), 'far past it').toBe('');
		expect(core.asLf('a\r\nb\rc\nd\u2028e'), 'read as LF').toBe('a\nb\nc\nd\u2028e');
	});

	it("§2 WHITESPACE — a code loses every character JavaScript's \\s matches, and no other: U+0085 and U+001C stay", () => {
		expect(core.withoutWhiteSpace(' \t\u00a0\ufeffa\u2028b\u3000')).toBe('ab');
		expect(core.withoutWhiteSpace('a\u0085b\u001cc'), "not JavaScript's white space").toBe('a\u0085b\u001cc');
		expect(core.withoutWhiteSpace.toString(), 'a global code-unit whitespace scan').toMatch(/\/\\s\/g\b/u);
	});

	it("§2 IDENTITY — a finding is its rule's RSPEC id and its line without white space, so typescript:S6551 and javascript:S6551 on one line are one identity", () => {
		const ts = core.identityOf('typescript:S6551', 'const label = String(a.assurancePolicyId);');
		const js = core.identityOf('javascript:S6551', '\tconst label =  String(a.assurancePolicyId); ');
		expect(ts).toEqual({ rule: 'S6551', code: 'constlabel=String(a.assurancePolicyId);' });
		expect(js, 'the file renamed from JavaScript').toEqual(ts);
		expect(core.identityKey(js.rule, js.code)).toBe('S6551 constlabel=String(a.assurancePolicyId);');
		expect(core.rspecId('secrets:S6290')).toBe('S6290');
	});

	it('§5.5 PATH TEST — a repository path as git writes it passes: not empty, not from /, no backslash, no colon, no control character, no segment empty, . or ..', () => {
		const fail = ['', '/x', 'a\\b', 'C:x', 'a//b', 'a/', './a', 'a/./b', 'a/../b', '..', 'a\u0001b', 'a\u007fb', 'a\u0085b'];
		const pass = ['src/routes/(app)/home/x.ts', '**/tmp/**', 'src/a.ts', 'apps/x/src/routes/[id]/+page.server.ts', 'src/café.ts', '.gitignore'];
		expect(
			fail.filter((p) => core.isRepositoryPath(p)),
			'passed, and should fail'
		).toEqual([]);
		expect(
			pass.filter((p) => !core.isRepositoryPath(p)),
			'failed, and should pass'
		).toEqual([]);
		expect(core.isRepositoryPath(undefined), 'not a string').toBe(false);
	});
});

describe("Design F §5.5: the record's machine-path guard — the forms, the redaction, the field table and the guard (S4)", () => {
	const B = BACKSLASH;
	/** A POSIX path from its parts, each after a `/`. */
	const posix = (...parts: string[]): string => ['', ...parts].join('/');
	const ESC = String.fromCodePoint(27);
	/** The sweeping account of these tests, as the model has it (f8mock.py): its one name and its home folder; and a checkout's JPWB root. */
	const NAMES = ['someone'];
	const HOME = fwd('C', 'Users', 'someone');
	const CHECKOUT_ROOT = bwd('X', 'wt', 'JanumiCode', 'janumiprofessionalworkbench');
	const AT = { names: NAMES, home: HOME, root: CHECKOUT_ROOT };
	/** The guard as the sweep runs it, the account's names included, and as clause 7 runs it, without them. */
	const SWEEP = { names: NAMES, sweep: true } as const;
	const CLAUSE_7 = { sweep: false } as const;
	/** A finding's message as the model's fake runner gives one, the engine's words after it. */
	const message = (tail: string): string => `S3 on 'const g = 1;'${tail}`;
	/** The README's cell form (sweep.ts): `|` as `&#124;`, and each line end, CR or LF, a space. */
	const cellOf = (s: string): string => s.replaceAll('|', '&#124;').replace(/\r\n|\r|\n/g, ' ');

	/** The two files of a record a finding's message reaches, as the sweep writes them: results.json, and README.md's finding line. */
	function recordWith(msg: string): { name: string; text: string }[] {
		const results = { 'src/g.ts': { status: 'ok', sha256: core.sha256('g'), judged: true, findings: [{ rule: 'typescript:S3', line: 1, column: 1, message: msg, severity: 3, code: 'const g = 1; // @S3' }] } };
		const readme = ['# The Sonar sweep of 2026-12-18', '', '## Findings, by file', '', '### `src/g.ts`', '', `- typescript:S3 1:1 ${cellOf(msg)}`, ''].join('\n');
		return [
			{ name: 'results.json', text: recordJson(results) },
			{ name: 'README.md', text: readme }
		];
	}

	/** The needles a record still holds: each as it is, with `/` written `\/`, and with each backslash doubled (f8scen.py's `leaks`). */
	function leaks(files: readonly { readonly text: string }[], needles: readonly string[]): string[] {
		const text = files.map((f) => f.text).join('\n');
		return needles.filter((n) => text.includes(n) || text.includes(n.replaceAll('/', `${B}/`)) || text.includes(n.replaceAll(B, B + B)));
	}

	/**
	 * A shape for one part of §5.5's rules: its label, a message's tail, and either the needles no record may hold after
	 * it or the tail the redaction must write in its place; in its own context, or this describe block's account.
	 */
	type PartSample = { readonly label: string; readonly tail: string; readonly ctx?: RedactionContext } & ({ readonly needles: readonly string[] } | { readonly want: string });

	/**
	 * The labels of the samples that fail, each redacted alone on its line: a needle the record still holds, a tail the
	 * redaction did not write, or a record the guard at the sweep refuses with the context's names. A test over a table
	 * of them fails naming every part that broke, never only the first.
	 */
	function failingParts(samples: readonly PartSample[]): string[] {
		return samples
			.filter((s) => {
				const ctx = s.ctx ?? AT;
				const out = redact(message(s.tail), ctx);
				const files = recordWith(out);
				const held = 'needles' in s ? leaks(files, s.needles).length > 0 : out !== message(s.want);
				return held || guardProblems(files, { names: ctx.names ?? [], sweep: true }).length > 0;
			})
			.map((s) => s.label);
	}

	/** A shape where no machine path begins: the redaction writes it as it is. */
	const keptAs = (label: string, text: string, ctx?: RedactionContext): PartSample => ({ label, tail: `; see ${text}`, want: `; see ${text}`, ...(ctx === undefined ? {} : { ctx }) });

	/** The sixth review's shapes (f8scen.py's REDACT7): each engine message's tail, and the needles no record may hold after it. */
	const REDACT7: readonly (readonly [string, string, readonly string[]])[] = [
		['uripath', `; Cannot read '/${fwd('E', 'wt-x', 'node_modules', '@types', 'node', 'fs.d.ts')}'`, [`/${fwd('E', 'wt-x')}`, 'wt-x/node_modules']],
		['proguri', `; Using '/${fwd('C', 'Program Files', 'nodejs', 'node.exe')}' as the runtime`, ['Program Files/nodejs', fwd('C', 'Program')]],
		['ntpath', `; readlink gave ${B}??${B}${bwd('E', 'wt-x', 'node_modules', '.store', 'x')}`, [bwd('E', 'wt-x'), `wt-x${B}node_modules`]],
		['longpath', `; open '${B}${B}?${B}${bwd('E', 'wt-x', 'node_modules', '.cache', 'x.json')}'`, [bwd('E', 'wt-x'), `wt-x${B}node_modules`]],
		['vscode', `; Failed: vscode-${['file:', '', 'vscode-app', 'e%3A', 'wt-x', 'node_modules', 'x.js'].join('/')}`, ['e%3A/wt-x', 'vscode-app/e']],
		['xfile', `; see x-${['file:', '', '', fwd('E', 'wt-x', 'x.js')].join('/')}`, [fwd('E', 'wt-x')]],
		['usersuri', `; declared in /${fwd('C', 'Users', 'Public', 'x.js')}`, [posixPath.join('Users', 'Public')]],
		['dtmp', `; log /${fwd('D', 'tmp', 'sonar', 'x.log')}`, [fwd('D', 'tmp'), 'tmp/sonar']],
		['escnl', `; Received error from analyzer runtime: {"error":"Cannot find module${B}n${fwd('E', 'wt-x', 'node_modules', 'x.js')}"}`, [fwd('E', 'wt-x'), 'wt-x/node_modules']],
		['ansi', `; ${ESC}[31m${fwd('D', 'builds', 'hestami', 'node.exe')}${ESC}[0m failed`, [fwd('D', 'builds'), 'builds/hestami']],
		['homepfx', `; loaded ${bwd('C', 'Users', 'someone-admin', 'secret-project', 'x.ts')}`, ['someone-admin', 'secret-project']],
		['hsperf', `; Cannot open ${bwd('C', 'Users', 'someone', 'FixtureCache', 'Local', 'Temp', 'hsperfdata_someone', '1234')}`, ['hsperfdata_someone', `someone${B}1234`]],
		['underscore', "; 'tmp_someone' is assigned a value but never used.", ['tmp_someone']]
	];

	for (const [label, tail, needles] of REDACT7) {
		it(`R6-1 REDACT7 ${label} — the sweep records, and no fragment of the path is left: the record holds <machine path>, and the guard, with the account's names, holds it clean`, () => {
			const files = recordWith(redact(message(tail), AT));
			expect(leaks(files, needles), 'the needles the record still holds').toEqual([]);
			expect(files[0]?.text, 'results.json').toContain('<machine path>');
			expect(guardProblems(files, SWEEP), 'the guard at the sweep').toEqual([]);
		});
	}

	/** The fifth review's shapes (f8scen.py's REDACTSPAN): a path holding a space or an apostrophe, one ending at a name, a relative climb into the profile, two lines. */
	const REDACTSPAN: readonly (readonly [string, string, readonly string[], string])[] = [
		['spaceuser', `; declared in ${fwd('C', 'Users', 'John Smith', 'FixtureCache', 'Local', 'x', 'lib.d.ts')}`, ['John Smith', 'Smith/FixtureCache'], ''],
		['apos', `; File ${fwd('C', 'Users', "O'Brien", 'proj', 'tsconfig.json')} not found`, ["O'Brien", 'Brien/proj'], ''],
		['x86', `; declared in ${fwd('C', 'Program Files (x86)', 'SonarLint', 'x.d.ts')}`, ['Files (x86)', 'x86)/SonarLint'], ''],
		['twospace', `; declared in ${fwd('C', 'Users', 'Ann Marie Smith', 'FixtureCache', 'x.d.ts')}`, ['Ann Marie', 'Marie Smith', 'Smith/FixtureCache'], ''],
		['nameend', `; Cannot write file in ${bwd('C', 'Users', 'Mei Chen')}`, ['Mei Chen', ' Chen'], ''],
		['climb', `; see ${['..', '..', '..', 'Users', 'someone', 'x.d.ts'].join(B)}`, [`Users${B}someone`, 'someone'], ''],
		['twolines', `\nat ${bwd('C', 'Program Files', 'nodejs', 'node.exe')} --max-old-space-size=4096\nand the rest of the reason`, [`Program Files${B}nodejs`, `nodejs${B}node.exe`], 'and the rest of the reason']
	];

	for (const [label, tail, needles, kept] of REDACTSPAN) {
		it(`R5-1 REDACTSPAN ${label} — no fragment of the path in the record: a machine path is redacted from where it begins to the end of its line, and the guard holds the record clean`, () => {
			const files = recordWith(redact(message(tail), AT));
			expect(leaks(files, needles), 'the needles the record still holds').toEqual([]);
			expect(files[0]?.text, "the message's text after its line").toContain(kept);
			expect(guardProblems(files, SWEEP), 'the guard at the sweep').toEqual([]);
		});
	}

	it('R5-1 REDACTSPAN profile — the home folder is written <home>, and the rest of the message is kept', () => {
		const out = redact(message(`; declared in ${bwd('C', 'Users', 'someone', '.devin', 'extensions', 'x', 'lib.d.ts')}, as installed`), AT);
		expect(out).toBe(message(`; declared in <home>${B}.devin${B}extensions${B}x${B}lib.d.ts, as installed`));
		const files = recordWith(out);
		expect(leaks(files, ['someone']), "the account's name").toEqual([]);
		expect(guardProblems(files, SWEEP), 'the guard at the sweep').toEqual([]);
	});

	it('B7-2 ESCSEP — a home-like form whose separators are escaped slashes or doubled backslashes, as a JSON text writes them, is redacted from its first character', () => {
		const cache = ['', 'tmp', 'sonarlint-x', 'a.log'].join(`${B}/`);
		const home = ['', 'Users', 'mary', 'x'].join(B + B);
		const files = recordWith(redact(message(`; config {"cache":"${cache}","home":"${home}"}`), AT));
		expect(leaks(files, ['sonarlint-x', 'mary']), 'the needles the record still holds').toEqual([]);
		expect(guardProblems(files, SWEEP), 'the guard at the sweep').toEqual([]);
		// Each folder alone on its line as well, so that the cut of the one before it never hides it.
		for (const [field, folder, needle] of [
			['cache', cache, 'sonarlint-x'],
			['home', home, 'mary']
		] as const) {
			const alone = recordWith(redact(message(`; config {"${field}":"${folder}"}`), AT));
			expect(leaks(alone, [needle]), `the ${field} folder alone on its line`).toEqual([]);
			expect(guardProblems(alone, SWEEP), `the guard at the sweep, the ${field} folder alone`).toEqual([]);
		}
	});

	it('§5.5 HOMESEP — a home-like form is found whichever separator it is written with, a slash, a backslash, an escaped slash or a doubled backslash: each folder alone on its line is redacted from its first character, and the guard holds the record clean', () => {
		for (const separator of ['/', B, `${B}/`, B + B]) {
			const files = recordWith(redact(message(`; see ${['', 'Users', 'mary', 'x.ts'].join(separator)}`), AT));
			expect(leaks(files, ['mary']), `the home folder written with ${JSON.stringify(separator)}`).toEqual([]);
			expect(guardProblems(files, SWEEP), `the guard at the sweep, ${JSON.stringify(separator)}`).toEqual([]);
		}
	});

	it("§5.5 EACHFORM — each form where a machine path begins is found on its own, alone on its line: a drive, file:/, a backslash share, a forward share, the users, home, root and tmp folders, var's folders, private, mnt's drive letter and msys's; the record holds no part of it, and the guard holds it clean", () => {
		const forms: readonly (readonly [string, string, readonly string[]])[] = [
			['a drive', fwd('D', 'work', 'x.ts'), ['work/x.ts']],
			['file:/', ['file:', '', '', 'srv', 'app', 'x.ts'].join('/'), ['srv/app']],
			['a backslash share', [B, 'server', 'share', 'x.json'].join(B), [`server${B}share`]],
			['a forward share', ['', '', 'server', 'share', 'x.json'].join('/'), ['server/share']],
			['users', posix('Users', 'mary', 'x.ts'), ['mary']],
			['home', posix('home', 'mary', 'x.ts'), ['mary']],
			['root', posix('root', '.config', 'x.json'), ['root/.config']],
			['tmp', posix('tmp', 'mary', 'x.log'), ['mary']],
			["var's folders", posix('var', 'folders', 'zz', 'T', 'x.log'), ['var/folders', 'folders/zz']],
			['private', posix('private', 'etc', 'x.conf'), ['private/etc']],
			["mnt's drive letter", posix('mnt', 'd', 'work', 'x.ts'), ['mnt/d', 'd/work']],
			["msys's drive letter", posix('c', 'Users', 'mary', 'x.ts'), ['c/Users', 'mary']]
		];
		for (const [label, path, needles] of forms) {
			const files = recordWith(redact(message(`; see ${path}`), AT));
			expect(leaks(files, needles), `${label}: the needles the record still holds`).toEqual([]);
			expect(guardProblems(files, SWEEP), `${label}: the guard at the sweep`).toEqual([]);
		}
	});

	it("§5.5 FORMPARTS — each part of a form Design F names decides on its own, alone on its line: msys's drive letter before a home folder; file:/, var's folders, private and mnt's drive letter in upper case; a drive letter in lower case; a share whose leading run is four times its separator; the record holds no part of it, and the guard holds it clean", () => {
		const parts: readonly (readonly [string, string, readonly string[]])[] = [
			["msys's drive letter before home", posix('c', 'home', 'mary', 'x.ts'), ['c/home', 'mary']],
			['file:/ in upper case', ['FILE:', '', '', 'srv', 'app', 'x.ts'].join('/'), ['srv/app']],
			["var's folders in upper case", posix('VAR', 'FOLDERS', 'zz', 'T', 'x.log'), ['VAR/FOLDERS', 'FOLDERS/zz']],
			['private in upper case', posix('PRIVATE', 'etc', 'x.conf'), ['PRIVATE/etc']],
			["mnt's drive letter in upper case", posix('MNT', 'D', 'work', 'x.ts'), ['MNT/D', 'D/work']],
			['a drive letter in lower case', fwd('d', 'work', 'x.ts'), ['work/x.ts']],
			['a share whose leading run is four times its separator', [B + B + B, 'server', 'share', 'x.json'].join(B), [`server${B}share`]]
		];
		for (const [label, path, needles] of parts) {
			const files = recordWith(redact(message(`; see ${path}`), AT));
			expect(leaks(files, needles), `${label}: the needles the record still holds`).toEqual([]);
			expect(guardProblems(files, SWEEP), `${label}: the guard at the sweep`).toEqual([]);
		}
	});

	it("§5.5 LITERALPARTS — each part of the literals Design F names decides on its own, alone on its line: the root and the home folder; a slash, a backslash and a doubled backslash, and a spelling that mixes them; the file:/// form and pathToFileURL's; case-blind in ASCII letters and in no other; the longest spelling first; each place a folder ends; and never a root folder", () => {
		const spaced = fwd('C', 'Users', 'Ann Lee');
		const home = bwd('C', 'Users', 'someone');
		const samples: readonly PartSample[] = [
			{ label: 'the home folder, with slashes', tail: `; see ${fwd('C', 'Users', 'someone', 'x.ts')}`, want: '; see <home>/x.ts' },
			{ label: 'the home folder, with backslashes', tail: `; see ${bwd('C', 'Users', 'someone', 'x.ts')}`, want: `; see <home>${B}x.ts` },
			{ label: 'the home folder, with doubled backslashes', tail: `; see ${['C:', 'Users', 'someone', 'x.ts'].join(B + B)}`, want: `; see <home>${B}${B}x.ts` },
			{ label: 'the home folder, its separators mixed', tail: `; see ${fwd('C', 'Users')}${B}someone/x.ts`, want: '; see <home>/x.ts' },
			{ label: "the checkout's root", tail: `; see ${CHECKOUT_ROOT}${B}src${B}a.ts`, want: `; see <root>${B}src${B}a.ts` },
			{ label: 'the file:/// form', tail: `; see file:///${fwd('C', 'Users', 'Ann Lee', 'x.ts')}`, want: '; see <home>/x.ts', ctx: { home: spaced } },
			{ label: "pathToFileURL's form", tail: `; see ${pathToFileURL(spaced).href}/x.ts`, want: '; see <home>/x.ts', ctx: { home: spaced } },
			{ label: 'case-blind in ASCII letters', tail: `; see ${fwd('c', 'users', 'SOMEONE', 'x.ts')}`, want: '; see <home>/x.ts' },
			{ label: 'not case-blind beyond ASCII', tail: `; see ${fwd('C', 'Users', 'JOSÉ', 'x.ts')}`, want: '; see <machine path>', ctx: { home: fwd('C', 'Users', 'josé') } },
			{ label: 'the longest spelling first', tail: `; see file:///${fwd('C', 'Users', 'someone', 'x.ts')}`, want: '; see <home>/x.ts' },
			{
				label: 'the root below the home, the longer first',
				tail: `; see ${bwd('C', 'Users', 'someone', 'wt', 'x', 'src', 'a.ts')}`,
				want: `; see <root>${B}src${B}a.ts`,
				ctx: { home, root: bwd('C', 'Users', 'someone', 'wt', 'x') }
			},
			...['/', B, '"', '<', '>', '|', '?', '*', ':'].map((c): PartSample => ({ label: `its folder ending at ${c}`, tail: `; see ${home}${c}x`, want: `; see <home>${c}x` })),
			{ label: 'its folder ending at a CR', tail: `; see ${home}\rnext`, want: '; see <home>\rnext' },
			{ label: 'its folder ending at an LF', tail: `; see ${home}\nnext`, want: '; see <home>\nnext' },
			{ label: "its folder ending at the text's end", tail: `; see ${home}`, want: '; see <home>' },
			{ label: 'never the root folder /', tail: `; see ${posix('x', 'y.ts')}`, want: `; see ${posix('x', 'y.ts')}`, ctx: { home: '/' } },
			{ label: "never a drive's root", tail: `; see ${bwd('C', 'x', 'y.ts')}`, want: '; see <machine path>', ctx: { root: `C:${B}` } }
		];
		expect(failingParts(samples), 'the parts whose sample the record still holds, the redaction did not write, or the guard refuses').toEqual([]);
	});

	it("§5.5 SEARCHPARTS — each form searched on its own and at every position decides on its own, alone on its line: a home folder after a drive its begin test refuses; a home folder at the character of a share its test refuses; a share inside a share its test refuses", () => {
		const samples: readonly PartSample[] = [
			{ label: 'a home folder after a drive its test refuses', tail: `; see x${fwd('C', 'Users', 'mary', 'x.ts')}`, want: '; see xC:<machine path>', ctx: {} },
			{ label: 'a home folder at the character of a share its test refuses', tail: `; see 1:${B}${B}tmp${B}x`, want: '; see 1:<machine path>', ctx: {} },
			{ label: 'a share inside a share its test refuses', tail: `; see x${B.repeat(4)}srv$${B}${B}share${B}x.json`, want: `; see x${B.repeat(4)}srv$<machine path>`, ctx: {} }
		];
		expect(failingParts(samples), 'the parts whose sample the record still holds, the redaction did not write, or the guard refuses').toEqual([]);
	});

	it("§5.5 BEGINPARTS — each begin test's every part decides on its own, alone on its line: where a test refuses a start the text is kept, for the drive and file:/ after an ASCII letter of either case or a digit; a share after each character its test names, inside a longer run, or with no name character; a forward share after each; a home-like folder after a letter of any script, a digit, each of _ . - / \\ ) ] * + @, and right after <root> or <home>", () => {
		const slashed = (...parts: string[]): string => parts.join('/');
		const samples: readonly PartSample[] = [
			keptAs('a drive letter after a lower-case letter (a URL)', slashed('https:', '', 'example.invalid', 'x')),
			keptAs('a drive letter after an upper-case letter', slashed('HTTPS:', '', 'EXAMPLE.INVALID', 'X')),
			keptAs('a drive letter after a digit', `2${fwd('c', 'x')}`),
			keptAs('file:/ after a lower-case letter', slashed('profile:', 'x')),
			keptAs('file:/ after an upper-case letter', slashed('PROFILE:', 'x')),
			keptAs('file:/ after a digit', slashed('2file:', 'x')),
			...['A', 'a', '1', '_', '.'].map((c) => keptAs(`a share after ${c}`, `${c}${B}${B}b${B}c`)),
			keptAs('a share after a colon', `1:${B}${B}b${B}c`),
			keptAs('a share after a backslash', `x${B.repeat(4)}b${B}c`),
			keptAs('a share with no name character', `${B}${B}srv${B} x`),
			...['SRC', 'src', 'v2', 'x_'].map((w) => keptAs(`a forward share after ${w}`, slashed(w, '', 'lib', 'x'))),
			keptAs('a forward share after a colon', `:${slashed('', '', 'example.invalid', 'x')}`),
			keptAs('a forward share after a slash', slashed('', '', '', 'srv', 'share', 'x')),
			keptAs('a home-like folder after an ASCII letter', `src${posix('tmp', 'x')}`),
			keptAs('after a letter of another script', `café${posix('home', 'x')}`),
			keptAs('after a letter outside the BMP', `\u{1d49c}${posix('home', 'x')}`),
			keptAs('after a digit', `v2${posix('tmp', 'x')}`),
			...['_', '.', '-', '/', B, ')', ']', '*', '+', '@'].map((c) => keptAs(`after ${c}`, `x${c}${posix('tmp', 'x')}`)),
			{ label: 'right after the <root> token', tail: `; see ${CHECKOUT_ROOT}${posix('tmp', 'x')}`, want: `; see <root>${posix('tmp', 'x')}` },
			{ label: 'right after the <home> token', tail: `; see ${posix('Users', 'someone', 'tmp', 'x')}`, want: `; see <home>${posix('tmp', 'x')}`, ctx: { home: posix('Users', 'someone') } }
		];
		expect(failingParts(samples), 'the parts whose sample the record still holds, the redaction did not write, or the guard refuses').toEqual([]);
	});

	it("F-R6-2 BEGINAFTERUNDERSCORE — the drive and file:/ begin after an underscore, a word character but no ASCII letter or digit: each found and written <machine path>, alone on its line (Design F §5.5, F:L519-521)", () => {
		const samples: readonly PartSample[] = [
			{ label: 'a drive after _', tail: `; see x_${fwd('D', 'work', 'x.ts')}`, want: '; see x_<machine path>' },
			{ label: 'file:/ after _', tail: `; see x_${['file:', '', '', 'srv', 'app', 'x.ts'].join('/')}`, want: '; see x_<machine path>' }
		];
		expect(failingParts(samples), 'the parts whose sample the record still holds, the redaction did not write, or the guard refuses').toEqual([]);
	});

	it('§5.5 ESCAPEPARTS — each escape a form begins after decides on its own, alone on its line: each JSON escape of a letter, the escaped slash, \\u with hex digits of either case, a JSON escape and a JSON-escaped colour sequence whose backslash is itself escaped', () => {
		const drive = fwd('D', 'work', 'x.ts');
		const samples: readonly PartSample[] = [
			...['n', 't', 'b', 'f', 'r'].map((c): PartSample => ({ label: `after ${B}${c}`, tail: `; see ${B}${c}${drive}`, needles: ['work/x.ts'] })),
			{ label: `after ${B}/`, tail: `; see ${[B, B, `tmp${B}`, `mary${B}`, 'x'].join('/')}`, needles: ['mary'] },
			{ label: `after ${B}u and lower-case hex digits`, tail: `; see ${B}u00e9${drive}`, needles: ['work/x.ts'] },
			{ label: `after ${B}u and upper-case hex digits`, tail: `; see ${B}u00E9${drive}`, needles: ['work/x.ts'] },
			{ label: 'after a JSON escape whose backslash is escaped', tail: `; see ${B}${B}n${drive}`, needles: ['work/x.ts'] },
			{ label: 'after a JSON-escaped colour sequence whose backslash is escaped', tail: `; see ${B}${B}u001b[31m${drive}`, needles: ['work/x.ts'] }
		];
		expect(failingParts(samples), 'the parts whose sample the record still holds, the redaction did not write, or the guard refuses').toEqual([]);
	});

	it('§5.5 UNCPARTS — each part of a share Design F names decides on its own, alone on its line: a host of each kind of character, the device prefix, and a share at one depth of JSON escaping', () => {
		const share = (host: string): string => [B, host, 'share', 'x.json'].join(B);
		const samples: readonly PartSample[] = [
			{ label: 'a host in upper case', tail: `; see ${share('SERVER')}`, needles: ['SERVER'] },
			{ label: 'a host with a digit', tail: `; see ${share('srv01')}`, needles: ['srv01'] },
			{ label: 'a host with _', tail: `; see ${share('my_srv')}`, needles: ['my_srv'] },
			{ label: 'a host with $', tail: `; see ${share('srv$')}`, needles: ['srv$'] },
			{ label: 'a host with -', tail: `; see ${share('my-srv')}`, needles: ['my-srv'] },
			{ label: 'the device prefix, its host a dot', tail: `; see ${[B, '.', 'pipe', 'sonar-x'].join(B)}`, needles: ['pipe', 'sonar-x'] },
			{ label: 'a share at one depth of JSON escaping', tail: `; see ${[B + B, 'server', 'share', 'x.json'].join(B + B)}`, needles: ['server', 'share'] }
		];
		expect(failingParts(samples), 'the parts whose sample the record still holds, the redaction did not write, or the guard refuses').toEqual([]);
	});

	it("§5.5 HOMEPARTS — each home-like form's case and drive letter decide on their own, alone on its line: users, home, root and tmp in upper case; msys's home in upper case; msys's and mnt's drive letter in upper case", () => {
		const samples: readonly PartSample[] = [
			{ label: 'users in upper case', tail: `; see ${posix('USERS', 'mary', 'x.ts')}`, needles: ['mary'] },
			{ label: 'home in upper case', tail: `; see ${posix('HOME', 'mary', 'x.ts')}`, needles: ['mary'] },
			{ label: 'root in upper case', tail: `; see ${posix('ROOT', '.config', 'x.json')}`, needles: ['ROOT/.config'] },
			{ label: 'tmp in upper case', tail: `; see ${posix('TMP', 'mary', 'x.log')}`, needles: ['mary'] },
			{ label: "msys's home in upper case", tail: `; see ${posix('c', 'HOME', 'mary', 'x.ts')}`, needles: ['c/HOME', 'mary'] },
			{ label: "msys's drive letter in upper case", tail: `; see ${posix('C', 'Users', 'mary', 'x.ts')}`, needles: ['C/Users', 'mary'] },
			{ label: "mnt's drive letter in upper case", tail: `; see ${posix('mnt', 'D', 'work', 'x.ts')}`, needles: ['mnt/D', 'D/work'] }
		];
		expect(failingParts(samples), 'the parts whose sample the record still holds, the redaction did not write, or the guard refuses').toEqual([]);
	});

	it("§5.5 NAMEPARTS — each rule of the account's names decides on its own, alone on its line: in any case; lower-cased where U+0130 makes the spelling longer; never inside a longer word, before or after; after an escape; never inside <root>, <home> or <machine path>; cut to the end of its line", () => {
		const user = 'İpek';
		const ann = { names: ['ann'] };
		const samples: readonly PartSample[] = [
			{ label: 'a name in another case', tail: '; owned by SOMEONE', needles: ['SOMEONE'] },
			{ label: 'a name holding U+0130, written lower-cased', tail: `; see ${['..', '..', user.toLowerCase(), 'x.ts'].join(B)}`, needles: ['pek'], ctx: { names: [user] } },
			...['JOANN', 'joann', '2ann', 'ANNEX', 'annex', 'ann2'].map((w) => keptAs(`a name inside ${w}`, `${w} here`, ann)),
			{ label: 'a name right after an escape', tail: `; owner:${B}nsomeone`, needles: ['someone'] },
			{ label: 'a name that is the word of <root>', tail: `; see ${CHECKOUT_ROOT}${B}src${B}a.ts`, want: `; see <root>${B}src${B}a.ts`, ctx: { names: ['root'], root: CHECKOUT_ROOT } },
			{ label: 'a name that is the word of <home>', tail: `; see ${bwd('C', 'Users', 'someone', 'x.ts')}`, want: `; see <home>${B}x.ts`, ctx: { names: ['home'], home: HOME } },
			{ label: 'a name that is a word of <machine path>', tail: `; see ${fwd('D', 'x', 'y.ts')}`, want: '; see <machine path>', ctx: { names: ['machine'] } },
			{ label: 'a name cut to the end of its line', tail: `; see ${['..', '..', 'Users', 'someone', 'secret-project', 'x.ts'].join(B)}`, needles: ['secret-project'] }
		];
		expect(failingParts(samples), 'the parts whose sample the record still holds, the redaction did not write, or the guard refuses').toEqual([]);
	});

	it('§5.5 LINEPARTS — a machine path is cut to the end of its line, at a CR, an LF or a CR LF, alone on its line: the line after it is kept', () => {
		const at = bwd('C', 'x', 'y.ts');
		const samples: readonly PartSample[] = [
			{ label: 'a line ending at a CR', tail: `; at ${at}\rand the rest`, want: '; at <machine path>\rand the rest', ctx: {} },
			{ label: 'a line ending at an LF', tail: `; at ${at}\nand the rest`, want: '; at <machine path>\nand the rest', ctx: {} },
			{ label: 'a line ending at a CR LF', tail: `; at ${at}\r\nand the rest`, want: '; at <machine path>\r\nand the rest', ctx: {} }
		];
		expect(failingParts(samples), 'the parts whose sample the record still holds, the redaction did not write, or the guard refuses').toEqual([]);
	});

	it('§5.5 NOLOOKBEHIND — no begin test is written as a lookbehind: the forms module, read as its source, holds none, so each test reads the characters before a match in code (R5-3)', () => {
		const source = read('scripts/sonar/runner-core.cjs');
		const from = source.indexOf("// ── the record's machine-path guard");
		const to = source.indexOf('module.exports = {');
		expect(from, 'the forms module').toBeGreaterThan(0);
		expect(to, 'the end of the module').toBeGreaterThan(from);
		expect(source.slice(from, to).match(/\(\?<[=!]/g) ?? [], 'a lookbehind in the forms module').toEqual([]);
	});

	it('§5.5 LONGESCAPE — a form begins where an escape of any length ends: a colour sequence longer than 40 characters, JSON-escaped and raw, before a drive path, is cut there; the record holds <machine path> and no part of the path, and the guard holds it clean', () => {
		const path = fwd('D', 'builds', 'hestami', 'node.exe');
		// A 24-bit foreground and background, JSON-escaped; and bold, italic, underline and strike with three 24-bit colours, raw.
		const json = `${B}u001b[38;2;255;255;255;48;2;255;255;255m`;
		const raw = `${ESC}[1;3;4;9;38;2;255;255;255;48;2;255;255;255;58;2;255;255;255m`;
		expect([json.length, raw.length], 'each sequence longer than 40 characters').toEqual([41, 61]);
		for (const [label, sequence] of [
			['JSON-escaped', json],
			['raw', raw]
		] as const) {
			const out = redact(message(`; ${sequence}${path} failed`), AT);
			const files = recordWith(out);
			expect(leaks(files, ['builds/hestami', 'hestami/node.exe']), `${label}: the needles the record still holds`).toEqual([]);
			expect(out, label).toBe(message(`; ${sequence}<machine path>`));
			expect(guardProblems(files, SWEEP), `${label}: the guard at the sweep`).toEqual([]);
		}
	});

	it("B7-3 LONGUNC — a UNC share behind the long-path prefix, whose host is a question mark, is redacted with its server and its share", () => {
		const files = recordWith(redact(message(`; open '${B}${B}?${B}UNC${B}server${B}share${B}x.json'`), AT));
		expect(leaks(files, [`server${B}share`, `share${B}x.json`]), 'the needles the record still holds').toEqual([]);
		expect(guardProblems(files, SWEEP), 'the guard at the sweep').toEqual([]);
	});

	it('B7-3 ROUTEMSG — a route path in a message is kept: a home-like form right after a route folder is not where a machine path begins, and the guard holds the record clean', () => {
		const msg = message('; see routes/(app)/home/+page.svelte');
		const out = redact(msg, AT);
		expect(out, 'the message, as it was').toBe(msg);
		expect(guardProblems(recordWith(out), SWEEP), 'the guard at the sweep').toEqual([]);
	});

	it("R7-3 TOKENNAME — on an account named path, the name is never matched inside the redaction's own <machine path>: the message holds the token, and the guard with the names holds it clean", () => {
		const names = ['path'];
		const out = redact(message(` (see ${fwd('D', 'someone', 'engine', 'rules.json')})`), { names, home: fwd('C', 'Users', 'path') });
		expect(out).toBe(message(' (see <machine path>'));
		expect(guardProblems(recordWith(out), { names, sweep: true }), 'the guard at the sweep, with the names').toEqual([]);
	});

	it("§5.5 NAMECUT — a name that ends where a cut begins, before a machine path or before another of the account's names, is cut as well: the cut moves to the name, so the guard with the names never refuses what the redaction wrote", () => {
		const shapes: readonly (readonly [string, string, readonly string[], string])[] = [
			['before a drive path', `; Cannot open josé${bwd('C', 'x', 'y.ts')} now`, ['josé'], '; Cannot open <machine path>'],
			['before a file URI', `; Cannot open josé${['file:', '', '', fwd('E', 'x', 'y.ts')].join('/')}`, ['josé'], '; Cannot open <machine path>'],
			['before a drive path, forward', `; see andré${fwd('D', 'w')}`, ['andré'], '; see <machine path>'],
			['before another name', `; see joséjsmith${B}a`, ['josé', 'jsmith'], '; see <machine path>']
		];
		for (const [label, tail, names, redacted] of shapes) {
			const out = redact(message(tail), { names });
			expect(guardProblems(recordWith(out), { names, sweep: true }), `${label}: the guard at the sweep, with the names, over what the redaction wrote`).toEqual([]);
			expect(out, label).toBe(message(redacted));
		}
	});

	it("R6-7 ROOTCASE — the checkout's root, typed in another case, is still its literal: the message keeps <root> and the path below it, never cut at the drive letter", () => {
		const out = redact(message(`; '${CHECKOUT_ROOT.toUpperCase()}${B}node_modules${B}x${B}index.js' imported multiple times.`), AT);
		expect(out).toBe(message(`; '<root>${B}node_modules${B}x${B}index.js' imported multiple times.`));
		expect(guardProblems(recordWith(out), SWEEP), 'the guard at the sweep').toEqual([]);
	});

	it("8.4 R1-4 SIBLING THROUGH — an engine message naming a sibling folder of the checkout whose name begins with the root's last segment (R1-4's case): the runner leaves it whole, and the sweep's redaction writes it as a machine path, so the record holds no part of it and no <root>-old (Design F 8.4, §9's runner item)", () => {
		const sibling = `${CHECKOUT_ROOT}-old`;
		const raw = message(`; '${sibling}${B}node_modules${B}x${B}index.d.ts' imported multiple times.`);
		const runner = core.rootRelativeMessage(raw, CHECKOUT_ROOT);
		expect(runner, 'the runner: left whole').toBe(raw);
		const files = recordWith(redact(runner, AT));
		expect(leaks(files, [sibling, '<root>-old']), 'the needles the record still holds').toEqual([]);
		expect(files[0]?.text, 'results.json').toContain('<machine path>');
		expect(guardProblems(files, SWEEP), 'the guard at the sweep').toEqual([]);
	});

	it('RDG guard unc — an engine message naming a UNC share: the record holds <machine path>, and no part of the share; the sweep records, redacted', () => {
		const share = `${B}${B}server${B}share`;
		const files = recordWith(redact(message(`; see ${share}${B}Users${B}someone${B}x.d.ts`), AT));
		expect(leaks(files, [share]), 'the needles the record still holds').toEqual([]);
		expect(files[0]?.text, 'results.json').toContain('<machine path>');
		expect(guardProblems(files, SWEEP), 'the guard at the sweep').toEqual([]);
	});

	it("R7-2 OSNAME — an account whose name holds U+0130: searched as the OS spells it as well as lower-cased, the name is redacted, and the guard with the names flags the raw text", () => {
		const user = 'İpek';
		expect(user.toLowerCase().length, 'lower-cased, U+0130 is one code unit longer').toBe(user.length + 1);
		// The names the sweep gives for this user: archive-scan's, lower-cased, and the OS's own spelling (the plan's R20).
		const names = [user.toLowerCase(), user];
		const raw = ['Cannot open ..', '..', user, 'proj', 'x.ts'].join(B);
		expect(redact(raw, { names, home: bwd('C', 'Users', user) }), 'redacted').toBe(['Cannot open ..', '..', '<machine path>'].join(B));
		expect(core.accountStarts(raw, [user.toLowerCase()]), 'the lower-cased name alone, matched without regard to case, does not find the OS spelling').toEqual([]);
		expect(guardProblems(recordWith(raw), { names, sweep: true }), 'the guard at the sweep, over the raw text').toEqual(['results.json: ["src/g.ts"].findings[0].message: the account\'s name']);
	});

	it("GUARD KINDS — each field judged by its kind: route folders and a glob pass in a path field and a machine path fails there; a README's repository-path spans are taken out first; a field the table does not name is refused at the sweep and text-tested at clause 7; the account's names are judged in a server text alone", () => {
		const runWith = (fields: Record<string, unknown>) => [{ name: 'run.json', text: recordJson({ schema: core.RUN_SCHEMA, ...fields }) }];
		const routes = ['src/routes/(app)/home/x.ts', 'src/routes/{slug}/home/x.ts', 'src/routes/[id]/private/x.ts', 'src/someone/x.ts'];
		expect(guardProblems(runWith({ census: { files: routes, testFilePattern: '{**/*.test.ts,**/tmp/**}' } }), SWEEP), 'route folders, a folder named as the account is, and a glob through every tmp folder, in path fields').toEqual([]);
		expect(guardProblems(runWith({ census: { files: ['src/a.ts', fwd('C', 'x', 'src', 'a.ts')], testFilePattern: `${posix('home', 'someone')}/**` } }), CLAUSE_7), 'a machine path in a path field').toEqual([
			'run.json: census.files[1]: not a repository path',
			'run.json: census.testFilePattern: not a repository path'
		]);
		const readme = ['# The Sonar sweep', '', '### `src/routes/{slug}/home/x.ts`', '', '- `src/routes/[id]/private/x.ts` 2', `- a note: ${fwd('C', 'x', 'y')}`, `- and \`${posix('home', 'someone', 'x')}\``, ''].join('\n');
		expect(guardProblems([{ name: 'README.md', text: readme }], CLAUSE_7), "README.md: its repository-path spans taken out; a span that is not one, and the rest of each line, by the text test").toEqual([
			'README.md:6: a machine path',
			'README.md:7: a machine path'
		]);
		expect(guardProblems(runWith({ comment: 'a note' }), SWEEP), 'a field the table does not name, at the sweep').toEqual(['run.json: comment: a field the guard does not type: a defect of the sweep']);
		expect(guardProblems(runWith({ comment: 'a note' }), CLAUSE_7), 'at clause 7: the text test').toEqual([]);
		expect(guardProblems(runWith({ comment: `see ${fwd('C', 'x')}` }), CLAUSE_7), 'at clause 7: the text test').toEqual(['run.json: comment: a machine path']);
		const resultsWith = (msg: string) => [{ name: 'results.json', text: recordJson({ 'src/someone/x.ts': { status: 'ok', findings: [{ rule: 'typescript:S1', line: 1, message: msg, code: 'const someone = 1;' }] } }) }];
		expect(guardProblems(resultsWith("'x' is assigned a value but never used."), SWEEP), "the account's name in a key and in a code, at the sweep").toEqual([]);
		expect(guardProblems(resultsWith("'tmp_someone' is assigned a value but never used."), SWEEP), "the account's name in a server text, at the sweep").toEqual([
			'results.json: ["src/someone/x.ts"].findings[0].message: the account\'s name'
		]);
		expect(guardProblems(resultsWith("'tmp_someone' is assigned a value but never used."), CLAUSE_7), 'at clause 7, without the names').toEqual([]);
	});

	it("F-R1-1 KINDS BY ROW — each string field of run.json, results.json and sweep.json judged at the sweep by the kind Design F's list gives it (F:L553-566), each by three values alone in that field: a climb, a machine path and the account's name; a path refuses the first two, a server text the last two, any other text the machine path alone, and a code and the rule set's sent none of them; the schema fields, which choose the table, apart (Design F §5.5, F:L1121-1122, F:L1140-1141)", () => {
		/** What the guard does with each value, by the field's kind: refused (true) or passed. */
		const SAYS: Readonly<Record<string, readonly boolean[]>> = { path: [true, true, false], server: [false, true, true], text: [false, true, false], none: [false, false, false] };
		const values = ['../x/y.ts', fwd('C', 'Users', 'someone', 'x.ts'), 'someone'];
		/** Design F's kinds (F:L553-566): the path fields, the three server texts, code and sent judged not at all, and every other string text. */
		const ROWS: readonly (readonly [string, string, string])[] = [
			...(
				[
					['status', 'text'], ['refusal', 'text'], ['startedAt', 'text'], ['writtenAt', 'text'], ['tree.head', 'text'], ['tree.uncommitted[]', 'path'],
					['node.version', 'text'], ['engine.extension', 'text'], ['engine.languageServer', 'text'], ['engine.sonarjs', 'text'], ['engine.jre', 'text'],
					['engine.sonarjsLogged', 'text'], ['ruleSet.file', 'path'], ['ruleSet.sha256', 'text'], ['ruleSet.repositories[]', 'text'], ['ruleSet.sent', 'none'],
					['ruleSet.echo.includedRules[]', 'text'], ['ruleSet.echo.excludedRules[]', 'text'], ['ruleSet.echo.ruleParameters', 'server'], ['census.file', 'path'],
					['census.sha256', 'text'], ['census.files[]', 'path'], ['census.analyzerProperties{}', 'path'], ['census.testFilePattern', 'path'],
					['census.scopeSettingsHash', 'text'], ['census.echo.analyzerProperties', 'path'], ['census.echo.testFilePattern', 'path'], ['census.tsconfigs[]', 'path'],
					['census.serverTsconfigs[]', 'path'], ['files.notAnalysed[].file', 'path'], ['files.notAnalysed[].status', 'text'], ['files.notAnalysed[].kind', 'text'],
					['files.notAnalysed[].said', 'server']
				] as const
			).map(([p, k]) => ['run.json', p, k] as const),
			...(
				[
					['{key}', 'path'], ['{}.status', 'text'], ['{}.sha256', 'text'], ['{}.kind', 'text'], ['{}.said', 'server'], ['{}.findings[].rule', 'text'],
					['{}.findings[].message', 'server'], ['{}.findings[].code', 'none']
				] as const
			).map(([p, k]) => ['results.json', p, k] as const),
			...(
				[
					['kind', 'text'], ['date', 'text'], ['startedAt', 'text'], ['commit', 'text'], ['provenance.engine.extension', 'text'],
					['provenance.engine.languageServer', 'text'], ['provenance.engine.sonarjs', 'text'], ['provenance.engine.jre', 'text'], ['provenance.node', 'text'],
					['provenance.ruleSet', 'text'], ['provenance.census', 'text'], ['provenance.scopeSettings', 'text'], ['previous', 'path'], ['notAnalysed[].path', 'path'],
					['notAnalysed[].kind', 'text'], ['found[].rule', 'text'], ['found[].code', 'none'], ['found[].at[].path', 'path'], ['found[].at[].key', 'text'],
					['kept[].path', 'path'], ['kept[].key', 'text'], ['kept[].code', 'none'], ['expired[].entry', 'text'], ['expired[].ruling', 'text'],
					['expired[].path', 'path'], ['expired[].key', 'text'], ['expired[].code', 'none'], ['expired[].expiry', 'text'], ['expiredMarked[].entry', 'text'],
					['expiredMarked[].path', 'path']
				] as const
			).map(([p, k]) => ['sweep.json', p, k] as const)
		];
		/** A JSON value holding `value` alone at `pattern`: each `[]` an array of it, each `{}` a map from a repository path to it, `{key}` the map's key. */
		const holding = (pattern: string, value: string): unknown =>
			(pattern.match(/\{key\}|\{\}|\[\]|[A-Za-z_$][\w$]*/g) ?? []).reduceRight<unknown>((inner, step) => {
				if (step === '[]') return [inner];
				if (step === '{}') return { 'src/a.ts': inner };
				if (step === '{key}') return { [value]: {} };
				return { [step]: inner };
			}, value);
		const schemaOf: Readonly<Record<string, object>> = { 'run.json': { schema: core.RUN_SCHEMA }, 'results.json': {}, 'sweep.json': { schema: SWEEP_SCHEMA } };
		const fileWith = (name: string, pattern: string, value: string) => [{ name, text: recordJson({ ...schemaOf[name], ...(holding(pattern, value) as object) }) }];
		const wrong = ROWS.filter(([name, pattern, kind]) => JSON.stringify(values.map((v) => guardProblems(fileWith(name, pattern, v), SWEEP).length > 0)) !== JSON.stringify(SAYS[kind])).map(
			([name, pattern, kind]) => `${name} ${pattern} (${kind})`
		);
		expect(wrong, "the fields the guard does not judge by Design F's kind").toEqual([]);
	});

	/** Every string a JSON value holds, each by its path from the top: its keys and its indices. */
	function stringLeaves(value: unknown, at: readonly (string | number)[] = []): (string | number)[][] {
		if (typeof value === 'string') return [[...at]];
		if (Array.isArray(value)) return value.flatMap((v: unknown, i) => stringLeaves(v, [...at, i]));
		if (value !== null && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => stringLeaves(v, [...at, k]));
		return [];
	}

	/** A string's field as the build plan lists them: each index `[]`, each key of results.json's file map or of the analyzer properties `{}`, and the rule set's `sent` one field. */
	function shapeOf(file: string, p: readonly (string | number)[]): string {
		const steps = p[0] === 'ruleSet' && p[1] === 'sent' ? ['ruleSet', 'sent'] : p;
		let shape = '';
		steps.forEach((s, i) => {
			if (typeof s === 'number') shape += '[]';
			else if ((file === 'results.json' && i === 0) || steps[i - 1] === 'analyzerProperties') shape += '{}';
			else shape += shape === '' ? s : `.${s}`;
		});
		return shape;
	}

	/** Every string field the runner's write gives under /5, as the build plan lists them (its Step 3). */
	const EVERY_RUN_FIELD = [
		...[
			'schema',
			'status',
			'refusal',
			'startedAt',
			'writtenAt',
			'tree.head',
			'tree.uncommitted[]',
			'node.version',
			'engine.extension',
			'engine.languageServer',
			'engine.sonarjs',
			'engine.jre',
			'engine.sonarjsLogged',
			'ruleSet.file',
			'ruleSet.sha256',
			'ruleSet.repositories[]',
			'ruleSet.sent',
			'ruleSet.echo.includedRules[]',
			'ruleSet.echo.excludedRules[]',
			'ruleSet.echo.ruleParameters',
			'census.file',
			'census.sha256',
			'census.files[]',
			'census.analyzerProperties{}',
			'census.testFilePattern',
			'census.scopeSettingsHash',
			'census.echo.analyzerProperties',
			'census.echo.testFilePattern',
			'census.tsconfigs[]',
			'census.serverTsconfigs[]',
			'files.notAnalysed[].file',
			'files.notAnalysed[].status',
			'files.notAnalysed[].kind',
			'files.notAnalysed[].said'
		].map((f) => `run.json ${f}`),
		...['{}.status', '{}.sha256', '{}.kind', '{}.said', '{}.findings[].rule', '{}.findings[].message', '{}.findings[].code'].map((f) => `results.json ${f}`)
	];

	/** git in `root` as the tests' own fixture runs it, never the tooling's: its fixed identity and pins, none of an outer git's variables, and none of the user's global or system configuration (OWN_GIT_CONFIG); its output, or a throw naming the command. */
	function fixtureGit(root: string, ...args: string[]): string {
		const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_'))), GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: OWN_GIT_CONFIG };
		const config = ['-c', 'user.name=fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false'];
		const r = spawnSync('git', ['-C', root, ...config, ...args], { encoding: 'utf8', env, windowsHide: true });
		if (r.status !== 0) throw new Error(`fixture git ${args.join(' ')} exited ${r.status}: ${r.stderr}`);
		return r.stdout;
	}

	/** A repository of the test's own, one file committed and one left untracked: a root whose tree, as the runner records it, has a head and an uncommitted path. */
	function treeFixture(): string {
		const root = tempDir('fields');
		fixtureGit(root, 'init', '-q', '-b', 'main');
		writeFileSync(join(root, 'a.ts'), 'const a = 1;\n');
		fixtureGit(root, 'add', '--', 'a.ts');
		fixtureGit(root, 'commit', '-q', '-m', 'a');
		writeFileSync(join(root, 'scratch.ts'), 'const s = 1;\n');
		return root;
	}

	it("FIXTURE CONFIG TREE — treeFixture's own git reads none of the user's global or system configuration: each key it sees comes from what it pins with -c or from the repository's own file, so that a user's key (core.hooksPath to a hook that refuses every commit, under which ROUTES every field was red) reaches no test of it; the runner's own calls are not the fixture's (F:L897)", () => {
		const origins = fixtureGit(treeFixture(), 'config', '--list', '--show-origin', '--name-only')
			.split('\n')
			.filter((l) => l !== '')
			.map((l) => l.slice(0, l.indexOf('\t')));
		expect(new Set(origins.map((o) => (o.endsWith('.git/config') ? "the repository's own file" : o))), "where each key the fixture's git sees comes from").toEqual(new Set(['command line:', "the repository's own file"]));
	});

	it("ROUTES every field — the runner's own write, over a plan that sets every optional /5 field, written incomplete and then refused: every string it writes is a field the table names, and the guard at the sweep holds both files clean", () => {
		const out = tempDir('fields-out');
		const routes = ['src/routes/(app)/home/page.ts', 'src/routes/{slug}/home/page.ts', 'src/routes/[id]/private/page.ts'];
		const committed = core.parseCensus(read(CENSUS_FILE));
		const census = {
			...committed,
			files: [...committed.files, ...routes].sort(),
			properties: { ...committed.properties, 'sonar.test.inclusions': ['**/*.test.ts', 'src/old~/tmp/**'] }
		};
		const scope = core.scopeSettings(census);
		const rules = read('scripts/sonar/rules.json');
		const plan = {
			root: treeFixture(),
			pins,
			ruleSet: core.parseRuleSet(rules),
			census,
			files: [...routes, 'src/big.ts', 'src/unreached.ts'],
			record: {
				engine: { extension: pins.extension, languageServer: pins.languageServer, sonarjs: pins.sonarjs, jre: pins.jre },
				ruleSet: { file: 'scripts/sonar/rules.json', sha256: core.sha256(rules) },
				census: { file: CENSUS_FILE, sha256: core.sha256('census') }
			},
			earlier: undefined
		};
		const args = { out, all: true, files: undefined, resume: false, rules: join(ROOT, 'scripts/sonar/rules.json'), maxWaitMs: 4_000 };
		const run = new cli.Run(args, plan as never) as InstanceType<RunnerCli['Run']> & Record<string, any>;
		const sha = core.sha256('x');
		const [app, slug, id] = routes as [string, string, string];
		run.results = {
			[app]: {
				status: 'ok',
				sha256: sha,
				judged: true,
				findings: [{ rule: 'typescript:S1128', line: 1, column: 8, message: "Remove this unused import of 'x'.", severity: 3, code: `import x from '${fwd('C', 'fixtures', 'x')}';` }]
			},
			[slug]: { status: 'ok', sha256: sha, judged: true, reused: true, findings: [] },
			[id]: { status: 'timeout', sha256: sha, findings: [] },
			'src/big.ts': {
				status: 'not analysed',
				sha256: sha,
				kind: 'bridgeTookNone',
				said: '0 source files to be analyzed',
				judged: true,
				findings: [{ rule: 'secrets:S6290', line: 2, column: 1, message: 'Make sure this secret is not disclosed.', severity: 2, code: "const token = 'x';" }]
			}
		};
		run.diff = { included: ['typescript:S107'], excluded: ['typescript:S3776'], parameters: { 'typescript:S107': { max: '3' } } };
		run.echoes = {
			settings: { includedRules: ['typescript:S107'], excludedRules: ['typescript:S3776'], ruleParameters: '{typescript:S107={max=3}}' },
			folder: { analyzerProperties: `{sonar.typescript.tsconfigPaths=${scope.analyzerProperties['sonar.typescript.tsconfigPaths']}}`, testFilePattern: scope.testFilePattern },
			pluginVersion: pins.sonarjs,
			tsconfigs: ['scripts/tsconfig.json', 'tsconfig.json'],
			activeRules: { javascript: 425, secrets: 30, typescript: 440 }
		};
		const seen = new Set<string>();
		for (const [status, refusal] of [
			['incomplete', undefined],
			['refused', 'the language server exited (1) before the run finished']
		] as const) {
			run.write(status, refusal);
			const files = ['run.json', 'results.json'].map((name) => ({ name, text: readFileSync(join(out, name), 'utf8') }));
			for (const f of files) {
				const leaves = stringLeaves(JSON.parse(f.text));
				expect(
					leaves.filter((p) => fieldKind(f.name, core.RUN_SCHEMA, p) === undefined).map((p) => p.join(' ')),
					`${status}: the strings of ${f.name} the table does not name`
				).toEqual([]);
				for (const p of leaves) seen.add(`${f.name} ${shapeOf(f.name, p)}`);
			}
			expect(guardProblems(files, SWEEP), `${status}: the guard at the sweep`).toEqual([]);
		}
		expect([...seen].sort(), 'every string field the run schema /5 writes, each set by the plan').toEqual([...EVERY_RUN_FIELD].sort());
	});

	/** Every string field of the sweep schema /1 (Design F §3; the build plan's §2.3). */
	const EVERY_SWEEP_FIELD = [
		'schema',
		'kind',
		'date',
		'startedAt',
		'commit',
		'provenance.engine.extension',
		'provenance.engine.languageServer',
		'provenance.engine.sonarjs',
		'provenance.engine.jre',
		'provenance.node',
		'provenance.ruleSet',
		'provenance.census',
		'provenance.scopeSettings',
		'previous',
		'notAnalysed[].path',
		'notAnalysed[].kind',
		'found[].rule',
		'found[].code',
		'found[].at[].path',
		'found[].at[].key',
		'kept[].path',
		'kept[].key',
		'kept[].code',
		'expired[].entry',
		'expired[].ruling',
		'expired[].path',
		'expired[].key',
		'expired[].code',
		'expired[].expiry',
		'expiredMarked[].entry',
		'expiredMarked[].path'
	];

	it('SWEEPFIELDS — a sweep.json with every /1 field set: every string it holds is a field the table names, and the guard at the sweep holds it clean', () => {
		const hash = core.sha256('h');
		const record = {
			schema: SWEEP_SCHEMA,
			kind: 'write',
			date: '2026-12-18',
			startedAt: '2026-12-18T12:00:00.000Z',
			commit: 'a'.repeat(40),
			provenance: { engine: { extension: pins.extension, languageServer: pins.languageServer, sonarjs: pins.sonarjs, jre: pins.jre }, node: '24.22.3', ruleSet: hash, census: hash, scopeSettings: hash },
			previous: 'sweep-2026-11-18-aaaaaaaa',
			notAnalysed: [{ path: 'src/big.ts', kind: 'bridgeTookNone' }],
			found: [{ rule: 'S1', code: 'constx=1;//@S1', at: [{ path: 'src/routes/{slug}/home/page.ts', line: 1, key: 'typescript:S1' }] }],
			kept: [{ path: 'src/big.ts', key: 'typescript:S2', code: 'consty=2;//@S2', count: 1, perLine: 1 }],
			expired: [{ entry: 'EXC-001', ruling: 'REG-D-900', path: 'src/p.ts', key: 'typescript:S7', code: 'letw=0;//@S7', expiry: '2026-12-01', named: 1 }],
			expiredMarked: [{ entry: 'EXC-002', path: 'src/q.ts', sites: 1 }],
			outcome: { listed: 4, analysed: 3, notAnalysed: 1, findings: 1, files: 1, new: 0, fallen: 0, kept: 1, expired: 1, expiredMarked: 1 }
		};
		const leaves = stringLeaves(record);
		expect(
			leaves.filter((p) => fieldKind('sweep.json', SWEEP_SCHEMA, p) === undefined).map((p) => p.join(' ')),
			'the strings of sweep.json the table does not name'
		).toEqual([]);
		expect([...new Set(leaves.map((p) => shapeOf('sweep.json', p)))].sort(), 'every string field of /1, each set').toEqual([...EVERY_SWEEP_FIELD].sort());
		expect(guardProblems([{ name: 'sweep.json', text: recordJson(record) }], SWEEP), 'the guard at the sweep').toEqual([]);
	});

	it("REDACTFILE — --redact's rewrite: a message cut from its machine path to its line's end, and a key and a path field the PATH test refuses, each replaced whole; a README line cut where a machine path begins outside its repository-path spans; the output parses and the guard holds it clean; sweep.json, and a file that does not parse, give nothing; a clean file comes back as it is", () => {
		const leak = fwd('C', 'Users', 'someone', 'w', 'src', 'a.ts');
		const other = bwd('D', 'w', 'b.ts');
		const results = {
			[leak]: { status: 'ok', findings: [] },
			'src/a.ts': { status: 'ok', findings: [{ rule: 'typescript:S1128', line: 1, column: 1, message: `Remove this import of ${leak} (it is unused)\nand keep this line`, code: `import a from '${leak}';` }] },
			[other]: { status: 'ok', findings: [] }
		};
		const text = recordJson(results);
		expect(guardProblems([{ name: 'results.json', text }], CLAUSE_7), 'what clause 7 names').toEqual([
			'results.json: {key 1}: not a repository path',
			'results.json: ["src/a.ts"].findings[0].message: a machine path',
			'results.json: {key 3}: not a repository path'
		]);
		const rewritten = redactRecordFile('results.json', text) ?? '';
		const parsed = JSON.parse(rewritten) as Record<string, unknown>;
		expect(Object.keys(parsed), 'each key the PATH test refuses, replaced whole, in its place; a second one numbered').toEqual(['<machine path>', 'src/a.ts', '<machine path> 2']);
		expect(parsed['src/a.ts'], "the message cut to its line's end, its next line kept; the code as it was").toEqual({
			status: 'ok',
			findings: [{ rule: 'typescript:S1128', line: 1, column: 1, message: 'Remove this import of <machine path>\nand keep this line', code: `import a from '${leak}';` }]
		});
		expect(rewritten, 'written as the sweep writes it').toBe(recordJson(parsed));
		expect(guardProblems([{ name: 'results.json', text: rewritten }], CLAUSE_7), 'the guard holds what the redaction wrote').toEqual([]);
		const run = recordJson({ schema: core.RUN_SCHEMA, census: { files: ['src/a.ts', bwd('D', 'w', 'someone', 'old', 'a.ts')], testFilePattern: '**/*.test.ts' } });
		const runRewritten = redactRecordFile('run.json', run) ?? '';
		expect((JSON.parse(runRewritten) as { census: { files: string[] } }).census.files, 'a path field the PATH test refuses, whole').toEqual(['src/a.ts', '<machine path>']);
		expect(guardProblems([{ name: 'run.json', text: runRewritten }], CLAUSE_7), 'the guard holds what the redaction wrote').toEqual([]);
		const readme = [
			'# The Sonar sweep',
			'### `src/routes/{slug}/home/x.ts` see ' + posix('home', 'someone', 'x'),
			'- typescript:S1 1:1 a message',
			`- a note: ${bwd('C', 'Users', 'someone', 'w', 'notes.txt')} holds the old run`,
			'the end'
		];
		const readmeRewritten = redactRecordFile('README.md', `${readme.join('\r\n')}\r\n`);
		expect(readmeRewritten, 'each line cut where its machine path begins, its line end kept').toBe(
			`${['# The Sonar sweep', '### `src/routes/{slug}/home/x.ts` see <machine path>', '- typescript:S1 1:1 a message', '- a note: <machine path>', 'the end'].join('\r\n')}\r\n`
		);
		expect(guardProblems([{ name: 'README.md', text: readmeRewritten ?? '' }], CLAUSE_7), 'the guard holds what the redaction wrote').toEqual([]);
		expect(redactRecordFile('sweep.json', recordJson({ schema: SWEEP_SCHEMA, previous: leak })), 'sweep.json: never touched').toBeUndefined();
		expect(redactRecordFile('results.json', '{'), 'a file that does not parse').toBeUndefined();
		const clean = recordJson({ 'src/a.ts': { status: 'ok', findings: [] } });
		expect(redactRecordFile('results.json', clean), 'a clean file').toBe(clean);
		const otherForm = '{"src/a.ts":{"status":"ok","findings":[]}}';
		expect(redactRecordFile('results.json', otherForm), 'a clean file in another form, byte for byte').toBe(otherForm);
	});

	it("REDACTBYTES — --redact's README.md rewrite by its bytes: each line the guard names cut where its machine path begins outside its repository-path spans, written <machine path>, and every other byte kept, each line end (CR LF, a lone CR, LF), a BOM and the bytes that are not UTF-8 among them; a cut after characters past ASCII lands on its own byte; for a file that is UTF-8 it is the UTF-8 of redactRecordFile's README.md, and for one that is not, the guard's lossy reading of what it writes is redactRecordFile's over the guard's reading, which the guard holds clean", () => {
		const lossy = new TextDecoder('utf-8', { ignoreBOM: true });
		const lines = [
			'\ufeff# The Sonar sweep',
			`### \`src/a.ts\` see ${posix('home', 'someone', 'x')}`,
			`- é ü 漢 ${fwd('C', 'Users', 'someone', 'x')} tail`,
			'- typescript:S1 1:1 a message'
		];
		const text = `${lines[0]}\r\n${lines[1]}\r${lines[2]}\n${lines[3]}\r\n`;
		const out = Buffer.from(redactedReadmeBytes(Buffer.from(text), text));
		expect(out.toString('utf8'), 'UTF-8: each line cut where its machine path begins, a cut after characters past ASCII on its own byte, the BOM and each line end kept').toBe(
			`${lines[0]}\r\n### \`src/a.ts\` see <machine path>\r- é ü 漢 <machine path>\n${lines[3]}\r\n`
		);
		expect(out.subarray(0, 3).toString('hex'), 'UTF-8: the BOM kept, its three bytes first').toBe('efbbbf');
		expect(out.toString('utf8'), "UTF-8: the UTF-8 of redactRecordFile's README.md").toBe(redactRecordFile('README.md', text));
		const bad = Buffer.concat([
			Buffer.from('a '),
			Buffer.from([0xff]),
			Buffer.from(` ${fwd('C', 'x', 'y')}\r\n`),
			Buffer.from([0xc3]),
			Buffer.from(` ${bwd('D', 'z')} more\n`),
			Buffer.from('clean '),
			Buffer.from([0xfe]),
			Buffer.from('\r')
		]);
		const read = lossy.decode(bad);
		const rewritten = Buffer.from(redactedReadmeBytes(bad, read));
		const want = Buffer.concat([
			Buffer.from('a '),
			Buffer.from([0xff]),
			Buffer.from(' <machine path>\r\n'),
			Buffer.from([0xc3]),
			Buffer.from(' <machine path>\n'),
			Buffer.from('clean '),
			Buffer.from([0xfe]),
			Buffer.from('\r')
		]);
		expect(rewritten.toString('hex'), 'not UTF-8: each line cut where its machine path begins, and every other byte kept').toBe(want.toString('hex'));
		expect(lossy.decode(rewritten), "the guard's lossy reading of it: redactRecordFile's over the guard's reading").toBe(redactRecordFile('README.md', read));
		expect(guardProblems([{ name: 'README.md', text: lossy.decode(rewritten) }], CLAUSE_7), 'the guard holds it clean').toEqual([]);
		const clean = Buffer.concat([Buffer.from('# clean '), Buffer.from([0xff]), Buffer.from('\n')]);
		expect(Buffer.from(redactedReadmeBytes(clean, lossy.decode(clean))).toString('hex'), 'a clean file, byte for byte').toBe(clean.toString('hex'));
	});
});
