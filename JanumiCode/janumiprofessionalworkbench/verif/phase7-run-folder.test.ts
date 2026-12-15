// ⭐ `JAN-EXEC` Phase 7 `P7-2` (D1, D2) — THE LIVE EXECUTION LANE'S RUN FOLDER, AND THE ONE SPEC A RUN COLLECTS
// (`docs/_working/DESIGN-the-live-end-to-end-run.md` §6 P7-2; `apps/rph-demo/e2e-live-exec/run-folder.ts`).
//
// The lane is paid and never runs in the gate, so nothing ever ran what its config decides before the server starts.
// This holds it here:
//   · D1 — `phase7.live.ts` alone when `JPWB_LIVE_RUN_DIR` is set, `execution.live.ts` alone when not, and the config
//     wired to that rule, read from its AST;
//   · D2 — each rule the run folder must meet, each refusal asserted by its words, in ONE error from the runner's load;
//     the worker's load checks nothing, because the server has made the store by then; and unset, one folder minted per
//     run, in the runner's load, which the worker's load names rather than minting its own.
//
// ⭑ NO REAL FOLDER IN A REFUSED PLACE IS NEEDED TO ADMIT ONE. Each rule is driven through `RunFolderHost` over a filesystem
// held in memory — folders, files, links and folders that cannot be listed, compared as the declared platform compares
// them — so a folder that meets every rule needs no folder outside the repository and the temporary folder on this host.
// ⭑ AND LINKED WORKTREES: a worktree's `.git` is a FILE, and from a worktree the main checkout is the repository too.
// ⚠ AND THE REAL HOST IS DRIVEN TOO, where only a refusal is asked of it: a real folder inside the repository, one under the
// temporary folder, and one holding a store — each refused by the same words — and the host's own reads, under the
// temporary folder: a link resolved, a file that is no folder, and a file or a missing path that cannot be listed.
// ⚠ ON A COPY OF THE TREE, plant a `.git` at its root: the repository is read from it, so without one the real-host
// repository test is red by its arrangement, and says so.
import { createHash } from 'node:crypto';
import fs, {
	cpSync,
	existsSync,
	linkSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	realpathSync,
	renameSync,
	rmSync,
	statSync,
	symlinkSync,
	unlinkSync,
	writeFileSync
} from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, parse, relative, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import {
	DEFAULT_CONTEXT_ASSEMBLY_POLICY,
	LOOP_CONTEXT_ASSEMBLY_POLICY
} from '@janumipwb/rph-application';
import type { DomainEvent } from '@janumipwb/rph-contracts';
import * as engineApi from '@janumipwb/rph-engine';
import * as persistenceApi from '@janumipwb/rph-persistence';
import {
	authorProductRealizationPwa,
	createEngine,
	SEED_PWA,
	SEED_PWA_VERSION,
	seedAdditivePolicies,
	seedFloorPolicies,
	seedPolicyLibrary,
	type AuthedEngineHandle
} from '@janumipwb/rph-engine';
import {
	createSqliteDriver,
	SqliteArtifactStore,
	SqliteStorageAdapter
} from '@janumipwb/rph-persistence';
import type { Principal } from '@janumipwb/rph-ports';
import { testDirectory } from '@janumipwb/rph-ports/testing';
import { ontology } from '@janumipwb/rph-product-realization-pwa';
import ts from 'typescript';
import { afterAll, describe, expect, it, vi } from 'vitest';
import {
	AUTHORING_REVIEW_ALLOWANCE_VARIABLE,
	LIVE_RUN_DIR_VARIABLE,
	PHASE7_HALF_VARIABLE,
	PHASE7_PAID_VARIABLE,
	PHASE7_PRIOR_CALLS_VARIABLE,
	REVIEWER_MODEL_VARIABLE
} from '../apps/rph-demo/e2e-live-exec/lane-config.js';
import { bootOf, openLane, writeOnce } from '../apps/rph-demo/e2e-live-exec/phase7-operator.js';
import { SESSION_CREDENTIAL, standaloneAuthenticator } from '../apps/rph-demo/src/lib/server/identity.js';
import {
	MINTED_STORE_VARIABLE,
	ONE_UNIT_SPEC,
	PHASE7_SPEC,
	liveExecStore,
	liveExecTestMatch,
	nodeRunFolderHost,
	repositoryOf,
	runFolderProblems,
	type RunFolderHost
} from '../apps/rph-demo/e2e-live-exec/run-folder.js';
import {
	prepareContinuation,
	readVerifiedContinuationBoot,
	reuseContinuation
} from '../scripts/phase7/continuation-custody.js';
import type { ContinuationReceipt } from '../scripts/phase7/continuation-receipt.js';
import { workspaceTreeSha256 } from '../scripts/phase7/node-tests.js';
import {
	CONTENT_STORE,
	processOutputDirectoryOf,
	RECORD_STORE,
	sessionsFolderOf,
	workspaceDirectoryOf
} from '../scripts/phase7/run-archive.js';

/** The root of this drive, or `/`: every path below is built on it, so the fixtures read as this platform's paths. */
const ROOT = parse(resolve('/')).root;
const at = (...segments: string[]) => join(ROOT, ...segments);
const REPO = at('work', 'repo');
const FAKE_CONFIG = join(REPO, 'apps', 'rph-demo', 'playwright.live-exec.config.ts');
const TMP = at('scratch', 'tmp');
/** A folder that meets every rule, in the default fixture. */
const GOOD = at('runs', 'phase7-paid');

interface Fixture {
	readonly platform?: NodeJS.Platform;
	readonly folders?: readonly string[];
	readonly files?: readonly string[];
	/** A path whose links resolve to another. */
	readonly links?: Readonly<Record<string, string>>;
	readonly unlistable?: readonly string[];
	/** Another config: then no `.git` is made for it. By default the config sits in `REPO`, which holds `.git`. */
	readonly configFile?: string;
	/** What `tmpdir()` answers, a folder made too. By default `TMP`. */
	readonly tmpdir?: string;
}

/**
 * A filesystem in memory: each folder and file by its full path, every folder above it made too, listed under its
 * parent and compared as the declared platform compares paths — in any case on win32. `mkdtemp` records what it made.
 */
function fakeHost(fixture: Fixture = {}): RunFolderHost & { readonly minted: string[] } {
	const platform = fixture.platform ?? process.platform;
	const key = (p: string) => (platform === 'win32' ? resolve(p).toLowerCase() : resolve(p));
	const entries = new Map<string, { readonly path: string; readonly folder: boolean }>();
	const add = (path: string, folder: boolean): void => {
		const full = resolve(path);
		if (!entries.has(key(full))) entries.set(key(full), { path: full, folder });
		for (let up = full; dirname(up) !== up;) {
			up = dirname(up);
			if (!entries.has(key(up))) entries.set(key(up), { path: up, folder: true });
		}
	};
	const configFile = fixture.configFile ?? FAKE_CONFIG;
	const temporary = fixture.tmpdir ?? TMP;
	for (const f of [...(fixture.folders ?? []), temporary]) add(f, true);
	if (fixture.configFile === undefined) add(join(REPO, '.git'), true);
	for (const f of [...(fixture.files ?? []), configFile]) add(f, false);
	const minted: string[] = [];
	return {
		platform,
		configFile,
		minted,
		tmpdir: () => temporary,
		exists: (p) => entries.has(key(p)),
		isDirectory: (p) => entries.get(key(p))?.folder ?? false,
		realpath: (p) => resolve(fixture.links?.[resolve(p)] ?? p),
		list: (p) =>
			fixture.unlistable?.some((u) => key(u) === key(p))
				? undefined
				: [...entries.values()]
						.filter((e) => key(dirname(e.path)) === key(p) && key(e.path) !== key(p))
						.map((e) => basename(e.path)),
		mkdtemp: (prefix) => {
			const made = `${prefix}T3st`;
			add(made, true);
			minted.push(made);
			return made;
		}
	};
}

/** The problems with `folder`, as one text, so each refusal is asserted by its words. */
const problemsOf = (folder: string, host: RunFolderHost) =>
	runFolderProblems(folder, host).join('\n');

/** What the runner's load throws for `env`, or `''` when it throws nothing. */
function thrownBy(env: Record<string, string | undefined>, host: RunFolderHost): string {
	try {
		liveExecStore(env, host);
		return '';
	} catch (e) {
		return (e as Error).message;
	}
}

const CONFIG_FILE = fileURLToPath(
	new URL('../apps/rph-demo/playwright.live-exec.config.ts', import.meta.url)
);
const configSource = () =>
	ts.createSourceFile(CONFIG_FILE, readFileSync(CONFIG_FILE, 'utf8'), ts.ScriptTarget.Latest, true);

/** The initializer of every `name:` property in the config, as source text. */
function configProperty(name: string): string[] {
	const sf = configSource();
	const out: string[] = [];
	const visit = (n: ts.Node): void => {
		if (ts.isPropertyAssignment(n) && n.name.getText(sf) === name)
			out.push(n.initializer.getText(sf));
		ts.forEachChild(n, visit);
	};
	visit(sf);
	return out;
}

/** The names the config imports from `specifier`. */
function configImports(specifier: string): string[] {
	return configSource().statements.flatMap((st) =>
		ts.isImportDeclaration(st) &&
		ts.isStringLiteral(st.moduleSpecifier) &&
		st.moduleSpecifier.text === specifier &&
		st.importClause?.namedBindings &&
		ts.isNamedImports(st.importClause.namedBindings)
			? st.importClause.namedBindings.elements.map((e) => (e.propertyName ?? e.name).text)
			: []
	);
}

describe('⭐ P7-2 D1 — one spec per run, chosen by the run folder', () => {
	it('unset: the one-unit spec alone; set, even empty: the Phase 7 spec alone — never both', () => {
		expect(liveExecTestMatch({})).toBe('**/execution.live.ts');
		expect(liveExecTestMatch({ [LIVE_RUN_DIR_VARIABLE]: GOOD })).toBe('**/phase7.live.ts');
		// ⚠ An empty value is refused by the runner's load (below), not read as unset — that would run the one-unit lane.
		expect(liveExecTestMatch({ [LIVE_RUN_DIR_VARIABLE]: '' })).toBe('**/phase7.live.ts');
		// ⭑ Each names ONE file: no wildcard past the `**/` Playwright prefixes, and the one-unit spec is the file on disk.
		for (const spec of [ONE_UNIT_SPEC, PHASE7_SPEC])
			expect(spec.slice(3), spec).not.toMatch(/[*?[{]/);
		expect(existsSync(join(dirname(CONFIG_FILE), 'e2e-live-exec', ONE_UNIT_SPEC.slice(3)))).toBe(
			true
		);
	});

	it('⛔ the config collects by that rule, asked of the whole environment', () => {
		expect(configProperty('testMatch')).toEqual(['liveExecTestMatch(process.env)']);
		expect(configImports('./e2e-live-exec/run-folder').sort()).toEqual([
			'liveExecStore',
			'liveExecTestMatch'
		]);
	});

	it('⛔ the config hands its server the store that rule names, asked of the whole environment', () => {
		expect(configProperty('JPWB_DEMO_DB')).toEqual(['liveExecStore(process.env)']);
	});
});

describe('⭐ P7-2 D2 — the run folder, checked in the runner’s load, every problem named', () => {
	it('⭐ a folder that meets every rule is the run folder: its store is <dir>/demo.sqlite, and no folder is minted', () => {
		const host = fakeHost({
			// ⚠ NEAR MISSES, each admitted: none is a name Pi reads, and none is the store.
			folders: [GOOD, at('runs', '.agentsrc'), at('.pi-old')],
			files: [
				join(GOOD, 'notes.txt'),
				join(GOOD, 'old-demo.sqlite'),
				join(GOOD, 'demo.sqlit'),
				at('runs', 'AGENTS.md.bak'),
				at('runs', 'CLAUDE.md.txt'),
				at('runs', 'my.agents')
			]
		});
		expect(runFolderProblems(GOOD, host)).toEqual([]);
		expect(liveExecStore({ [LIVE_RUN_DIR_VARIABLE]: GOOD }, host)).toBe(join(GOOD, 'demo.sqlite'));
		// Trimmed, as the lane reads every variable.
		expect(liveExecStore({ [LIVE_RUN_DIR_VARIABLE]: `  ${GOOD} ` }, host)).toBe(
			join(GOOD, 'demo.sqlite')
		);
		expect(host.minted).toEqual([]);
	});

	it('⛔ a folder that is not absolute is refused — relative, drive-relative or drive-less — and so is an empty one', () => {
		for (const folder of ['runs', join('runs', 'p7'), '.', 'C:runs', '\\runs'])
			expect(problemsOf(folder, fakeHost()), folder).toContain(
				'it is not absolute, so it resolves against the working folder of whichever process reads it'
			);
		expect(runFolderProblems('', fakeHost())).toEqual(['it is empty.']);
	});

	it('⛔ a folder that does not exist is refused: the server could not make its store', () => {
		expect(problemsOf(at('runs', 'never-made'), fakeHost())).toContain(
			"it does not exist: better-sqlite3 will not make the store's folder, so the server could not boot."
		);
	});

	it('⛔ a file is refused as the run folder', () => {
		const file = at('runs', 'a-file');
		expect(runFolderProblems(file, fakeHost({ files: [file] }))).toContain('it is not a folder.');
	});

	it('⛔ the repository is refused — itself, any folder in it, and a link that resolves into it', () => {
		const link = at('links', 'into-repo');
		for (const [folder, links] of [
			[REPO, {}],
			[join(REPO, 'runs', 'p7'), {}],
			[link, { [link]: join(REPO, 'runs') }]
		] as const) {
			const host = fakeHost({ folders: [folder, join(REPO, 'runs')], links });
			expect(problemsOf(folder, host), folder).toContain(
				`it lies inside a git working tree (${REPO} holds .git): the run's record would sit in the tree`
			);
		}
	});

	it('⛔ a folder WRITTEN inside the repository is refused though its link resolves outside it — the tree lists it by that path', () => {
		const folder = join(REPO, 'runs-link');
		const host = fakeHost({ folders: [folder, GOOD], links: { [folder]: GOOD } });
		expect(problemsOf(folder, host)).toContain(
			`it lies inside a git working tree (${REPO} holds .git)`
		);
		// ⚠ The control: where it resolves, nothing is refused.
		expect(runFolderProblems(GOOD, host)).toEqual([]);
	});

	// ⭐ P7-3 RUNS FROM A LINKED WORKTREE (design §6 P7-3, "a clean worktree at a named commit"), whose `.git` is a FILE
	// naming the main checkout's (`gitdir: …`). The tree the lane runs from is then the worktree, and the main checkout,
	// which the register means by "the repository", lies outside it.
	it('⛔ EVERY git working tree is refused, not only the lane’s own: from a worktree, the main checkout; from the main checkout, a worktree, found by its .git FILE; and another repository', () => {
		const MAIN = at('work', 'main');
		const WORKTREE = at('wt', 'p7');
		const OTHER = at('other', 'repo');
		const configIn = (tree: string) =>
			join(tree, 'apps', 'rph-demo', 'playwright.live-exec.config.ts');
		const fixture = {
			folders: [
				join(MAIN, '.git'),
				join(MAIN, 'runs', 'p7'),
				join(WORKTREE, 'runs'),
				join(OTHER, '.git'),
				join(OTHER, 'runs')
			],
			files: [join(WORKTREE, '.git')]
		};
		const fromWorktree = fakeHost({ ...fixture, configFile: configIn(WORKTREE) });
		expect(repositoryOf(fromWorktree), 'a worktree’s .git is a file').toBe(WORKTREE);
		const fromMain = fakeHost({ ...fixture, configFile: configIn(MAIN) });
		expect(repositoryOf(fromMain)).toBe(MAIN);
		for (const [host, folder, tree] of [
			[fromWorktree, join(MAIN, 'runs', 'p7'), MAIN],
			[fromWorktree, join(WORKTREE, 'runs'), WORKTREE],
			[fromMain, join(WORKTREE, 'runs'), WORKTREE],
			[fromMain, join(OTHER, 'runs'), OTHER]
		] as const)
			expect(problemsOf(folder, host), `${folder}, the lane in ${repositoryOf(host)}`).toContain(
				`it lies inside a git working tree (${tree} holds .git): the run's record would sit in the tree, where only its summaries belong (design §10).`
			);
	});

	it('⛔ with no .git above the config, the repository cannot be found, and the folder is refused, not assumed outside it', () => {
		const host = fakeHost({
			configFile: at('exported', 'apps', 'rph-demo', 'playwright.live-exec.config.ts'),
			folders: [GOOD]
		});
		expect(repositoryOf(host)).toBeUndefined();
		expect(problemsOf(GOOD, host)).toContain(
			'holds .git, so the repository the run folder must lie outside cannot be found.'
		);
	});

	it('⛔ the temporary folder is refused — itself, and any folder in it (REG-F-526)', () => {
		for (const folder of [TMP, join(TMP, 'jpwb-run')])
			expect(problemsOf(folder, fakeHost({ folders: [folder] })), folder).toContain(
				`it lies inside the temporary folder (${TMP}), where every file of the lane's earlier runs is already gone (REG-F-526).`
			);
	});

	it('⛔ the temporary folder is compared with its links resolved: a folder in it, where the name tmpdir() gives is a link to it, is refused', () => {
		const named = at('scratch', 'tmp-link');
		const folder = join(TMP, 'jpwb-run');
		const host = fakeHost({ tmpdir: named, folders: [TMP, folder], links: { [named]: TMP } });
		expect(problemsOf(folder, host)).toContain(`it lies inside the temporary folder (${named})`);
	});

	it('⛔ on Windows the temporary folder is compared in any case, as its filesystem compares it — elsewhere, not', () => {
		const fixture = { tmpdir: at('Scratch', 'Tmp'), folders: [at('scratch', 'tmp', 'run')] };
		const folder = at('scratch', 'tmp', 'run');
		expect(problemsOf(folder, fakeHost({ ...fixture, platform: 'win32' }))).toContain(
			`it lies inside the temporary folder (${at('Scratch', 'Tmp')})`
		);
		expect(problemsOf(folder, fakeHost({ ...fixture, platform: 'linux' }))).not.toContain(
			'it lies inside the temporary folder'
		);
	});

	it('⭐ a folder BESIDE the temporary folder or the repository, its name beginning as theirs does, lies outside it, and is the run folder', () => {
		const besideTmp = at('scratch', 'tmp-runs');
		const besideRepo = at('work', 'repo-runs');
		const host = fakeHost({ folders: [besideTmp, besideRepo] });
		expect(runFolderProblems(besideTmp, host), besideTmp).toEqual([]);
		expect(runFolderProblems(besideRepo, host), besideRepo).toEqual([]);
	});

	it('⛔ a folder already holding a store — any demo.sqlite*, in any case — is refused, the store named', () => {
		for (const name of [
			'demo.sqlite',
			'demo.sqlite-wal',
			'demo.sqlite-shm',
			'demo.sqlite.content.sqlite',
			'demo.sqlite.workspaces',
			'DEMO.SQLITE'
		])
			expect(
				problemsOf(GOOD, fakeHost({ folders: [GOOD], files: [join(GOOD, name)] })),
				name
			).toContain(`it already holds ${name}: a store is seeded only when it is empty`);
	});

	it('⛔ Pi’s context in the folder or ANY folder above it, up to the root, is refused by its path — and a folder there that cannot be listed', () => {
		for (const where of [GOOD, at('runs'), ROOT]) {
			const file = join(where, 'AGENTS.md');
			expect(problemsOf(GOOD, fakeHost({ folders: [GOOD], files: [file] })), where).toContain(
				`${file} is on the path Pi reads its context from by default (REG-F-512).`
			);
		}
		expect(problemsOf(GOOD, fakeHost({ folders: [GOOD], unlistable: [at('runs')] }))).toContain(
			`${at('runs')} cannot be listed`
		);
	});

	it('⛔ in any case — agents.md, Claude.MD, .PI, .Agents — on a filesystem that keeps case too', () => {
		for (const name of ['agents.md', 'Claude.MD', '.PI', '.Agents']) {
			const file = at('runs', name);
			expect(
				problemsOf(GOOD, fakeHost({ platform: 'linux', folders: [GOOD], files: [file] })),
				name
			).toContain(`${file} is on the path Pi reads its context from`);
		}
	});

	it('⛔ each name Pi reads is refused — AGENTS.md, CLAUDE.md, .pi and .agents', () => {
		for (const name of ['AGENTS.md', 'CLAUDE.md', '.pi', '.agents']) {
			const found = at('runs', name);
			expect(problemsOf(GOOD, fakeHost({ folders: [GOOD], files: [found] })), name).toContain(
				`${found} is on the path Pi reads its context from`
			);
		}
	});

	it('⛔ Pi’s path is the folder AS WRITTEN, which Pi walks with no link resolved — so a run folder that is a link is refused for what lies above its name', () => {
		// Pi walks `resolvePath(cwd)` (`pi-coding-agent` `dist/core/resource-loader.js`), and the server makes each phase's
		// working folder under the run folder as written (`workspace-host.ts`).
		const folder = at('links', 'run');
		const target = at('real', 'run');
		const host = fakeHost({
			folders: [folder, target],
			files: [at('links', 'AGENTS.md')],
			links: { [folder]: target }
		});
		expect(problemsOf(folder, host)).toContain(
			`${at('links', 'AGENTS.md')} is on the path Pi reads its context from by default (REG-F-512).`
		);
	});

	it('⛔ the runner’s load throws ONE error: the variable, its value, and every problem', () => {
		const folder = join(TMP, 'run');
		const host = fakeHost({
			folders: [folder],
			files: [join(folder, 'demo.sqlite'), at('scratch', 'CLAUDE.md')]
		});
		const thrown = thrownBy({ [LIVE_RUN_DIR_VARIABLE]: folder }, host);
		expect(thrown).toContain(
			`The live execution lane cannot keep its run in JPWB_LIVE_RUN_DIR=${JSON.stringify(folder)}:`
		);
		expect(thrown).toContain(`it lies inside the temporary folder (${TMP})`);
		expect(thrown).toContain('it already holds demo.sqlite:');
		expect(thrown).toContain(
			`${at('scratch', 'CLAUDE.md')} is on the path Pi reads its context from`
		);
		expect(thrown).toContain('(design §6 P7-2 D2)');
		// ⭐ (the check of E4's polish round, F1) What the rule stands behind: the executor's Pi takes none of what it
		// refuses, `.pi`'s settings among them, since its settings trust no project (`pi-executor.ts`).
		expect(thrown).toContain(
			"the executor's Pi is told to leave them all out, .pi's settings among them, and this rule is the guard behind it."
		);
	});

	it('⭐ the worker’s load checks nothing — the server has made the store by then — where the runner’s, on the same folder, refuses', () => {
		const host = fakeHost({
			folders: [GOOD],
			files: [join(GOOD, 'demo.sqlite'), join(GOOD, 'demo.sqlite-wal')]
		});
		expect(liveExecStore({ [LIVE_RUN_DIR_VARIABLE]: GOOD, TEST_WORKER_INDEX: '0' }, host)).toBe(
			join(GOOD, 'demo.sqlite')
		);
		for (const runner of [{}, { TEST_WORKER_INDEX: '' }])
			expect(
				thrownBy({ [LIVE_RUN_DIR_VARIABLE]: GOOD, ...runner }, host),
				`the runner's load, ${JSON.stringify(runner)}`
			).toContain('it already holds demo.sqlite, demo.sqlite-wal:');
		expect(host.minted).toEqual([]);
	});

	it('⛔ an EMPTY run folder is refused by the runner’s load — never read as unset, which would boot the Phase 7 spec’s server on a store minted under the temporary folder', () => {
		for (const value of ['', '   ']) {
			const host = fakeHost();
			expect(thrownBy({ [LIVE_RUN_DIR_VARIABLE]: value }, host), JSON.stringify(value)).toContain(
				`The live execution lane cannot keep its run in JPWB_LIVE_RUN_DIR=${JSON.stringify(value)}:\n  · it is empty.`
			);
			expect(host.minted, JSON.stringify(value)).toEqual([]);
		}
	});

	it('⛔ the runner’s load mints its own folder though its environment already names one — only a worker’s load takes the hand-off', () => {
		// A runner whose shell kept a store from another run: that store is used, not empty, so the seed would never run.
		const stale = at('stale', 'jpwb-live-exec-old', 'demo.sqlite');
		for (const runner of [{}, { TEST_WORKER_INDEX: '' }]) {
			const host = fakeHost();
			const env: Record<string, string | undefined> = { ...runner, [MINTED_STORE_VARIABLE]: stale };
			const store = liveExecStore(env, host);
			expect(store, JSON.stringify(runner)).toBe(join(TMP, 'jpwb-live-exec-T3st', 'demo.sqlite'));
			expect(env[MINTED_STORE_VARIABLE]).toBe(store);
			expect(host.minted).toHaveLength(1);
		}
	});

	it('⭐ unset: the runner mints ONE folder under the temporary folder and hands it on; the worker’s load names it, minting none', () => {
		const host = fakeHost();
		const env: Record<string, string | undefined> = {};
		const store = liveExecStore(env, host);
		expect(host.minted).toEqual([join(TMP, 'jpwb-live-exec-T3st')]);
		expect(store).toBe(join(TMP, 'jpwb-live-exec-T3st', 'demo.sqlite'));
		expect(env[MINTED_STORE_VARIABLE]).toBe(store);
		// The worker forks with the runner's environment, then loads the config again.
		expect(liveExecStore({ ...env, TEST_WORKER_INDEX: '0' }, host)).toBe(store);
		expect(host.minted, 'the worker minted a folder of its own').toHaveLength(1);
	});
});

describe('⭐ P7-2 D2 — the host as it is: this filesystem, refusing a real folder in each refused place', () => {
	const made: string[] = [];
	const linked: string[] = [];
	afterAll(() => {
		// ⚠ EACH LINK FIRST, AS A LINK — never a recursive delete through one — though each points at a folder made here.
		for (const link of linked) unlinkSync(link);
		for (const folder of made) rmSync(folder, { recursive: true, force: true });
	});
	const madeUnderTmp = () => {
		const folder = mkdtempSync(join(tmpdir(), 'jpwb-run-folder-'));
		made.push(folder);
		return folder;
	};

	it('⛔ a folder inside the repository — found by its .git, above the lane’s own config', () => {
		const host = nodeRunFolderHost();
		expect(existsSync(host.configFile), host.configFile).toBe(true);
		const repository = repositoryOf(host);
		expect(
			repository,
			`no folder above ${host.configFile} holds .git — on a copy of the tree, plant a .git at its root`
		).toBeDefined();
		expect(problemsOf(fileURLToPath(new URL('.', import.meta.url)), host)).toContain(
			`it lies inside a git working tree (${host.realpath(repository!)} holds .git)`
		);
	});

	it('⭑ the host’s own reads, which the rules rest on: a link resolved to its target; a file no folder; a file or a missing path never listed', () => {
		const host = nodeRunFolderHost();
		const folder = madeUnderTmp();
		const inner = join(folder, 'inner');
		mkdirSync(inner);
		const file = join(folder, 'a-file.txt');
		writeFileSync(file, '');
		const link = join(folder, 'link');
		symlinkSync(inner, link, 'junction');
		linked.push(link);
		const missing = join(folder, 'never-made');
		expect(host.realpath(link), 'the link, resolved').toBe(realpathSync.native(inner));
		expect(host.realpath(missing), 'what cannot be resolved, as written').toBe(missing);
		expect([inner, file, missing].map((p) => host.isDirectory(p))).toEqual([true, false, false]);
		expect(host.list(folder)?.slice().sort()).toEqual(['a-file.txt', 'inner', 'link']);
		expect(host.list(file), 'a file cannot be listed').toBeUndefined();
		expect(host.list(missing), 'a missing path cannot be listed').toBeUndefined();
	});

	it('⛔ a folder under the temporary folder', () => {
		expect(problemsOf(madeUnderTmp(), nodeRunFolderHost())).toContain(
			`it lies inside the temporary folder (${tmpdir()})`
		);
	});

	it('⛔ a folder holding a store', () => {
		const folder = madeUnderTmp();
		writeFileSync(join(folder, 'demo.sqlite-wal'), '');
		expect(problemsOf(folder, nodeRunFolderHost())).toContain('it already holds demo.sqlite-wal:');
	});
});

describe('L17c-4a D80 — custody at the runner load before the server starts', () => {
	const SOURCE = 'JPWB_PHASE7_CONTINUE_FROM';
	const RESUME = 'JPWB_PHASE7_CONTINUED';
	const AT = '2026-12-12T11:00:00.000Z';
	const PWA_ID = 'pwa_01ARZ3NDEKTSV4RRFFQ69G5F01';
	const UNDERTAKING_ID = 'und_01ARZ3NDEKTSV4RRFFQ69G5F02';
	const END = { reason: 'paused-for-person', at: AT };
	const WORKSPACE_FILE = 'workspace/workbench-notes.md';
	const SESSION_FILE = 'sessions/assurance-stage.fixture/session.jsonl';
	const MATERIAL = [RECORD_STORE, CONTENT_STORE, WORKSPACE_FILE, SESSION_FILE];
	const roots: { path: string; parent: string }[] = [];

	afterAll(() => {
		for (const { path, parent } of roots) {
			const actual = realpathSync.native(path);
			if (dirname(actual) !== parent || !basename(actual).startsWith('jpwb-d80-custody-'))
				throw new Error('Refusing to remove a path outside the synthetic custody fixture');
			rmSync(actual, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
		}
	});

	const sha256 = (file: string): string =>
		createHash('sha256').update(readFileSync(file)).digest('hex');

	function recordFixtureObject(
		record: ReturnType<typeof createSqliteDriver>,
		id: string,
		objectType: string,
		aggregateType: string,
		eventId: string,
		eventType: string,
		state: Record<string, unknown>,
		payload: Record<string, unknown>
	): void {
		record
			.prepare(
				'INSERT INTO professional_work_objects(id, object_type, aggregate_type, revision, semantic_version, state, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)'
			)
			.run(id, objectType, aggregateType, 1, 1, JSON.stringify(state), AT, AT);
		record
			.prepare(
				'INSERT INTO domain_events(event_id, event_type, aggregate_type, aggregate_id, aggregate_revision, correlation_id, occurred_at, recorded_at, payload) VALUES (?,?,?,?,?,?,?,?,?)'
			)
			.run(
				eventId,
				eventType,
				aggregateType,
				id,
				1,
				'fixture',
				AT,
				AT,
				JSON.stringify({
					eventId,
					eventType,
					aggregateType,
					aggregateId: id,
					payload
				})
			);
	}

	const HISTORIAN = 'pol_historical_consistency';
	const DEFAULT_CONTEXT = 'ctxpol_00000000000000000000000CTX';
	const LOOP_CONTEXT = 'ctxpol_0000000000000000000000CTX2';
	const OTHER_LOOP_CONTEXT = 'ctxpol_0000000000000000000000CTX3';
	const EARLIER_BINDING = 'bind_01ARZ3NDEKTSV4RRFFQ69H17B1';
	const HELD_INTENT = 'int_01ARZ3NDEKTSV4RRFFQ69G5F03';
	const HELD_UNIT = 'pwu_01ARZ3NDEKTSV4RRFFQ69G5F04';
	const HELD_ASSESSMENT = 'asmt_01ARZ3NDEKTSV4RRFFQ69G5F05';
	const LATE_DECISION = 'dec_01ARZ3NDEKTSV4RRFFQ69G5F06';
	const NARROW_APPLICABILITY = {
		objectTypeConditions: ['PROFESSIONAL_WORK_UNIT'],
		pwuKindConditions: ['ARCHITECTURE_DECISION']
	};
	type NativePredecessor = 'legacy' | 'ready' | 'loop ready' | 'historian ready' | 'duplicate loop' | 'conflicting loop' | 'held assessment';
	const predecessorOwner = {
		actorId: 'native-predecessor-owner',
		actorType: 'HUMAN',
		displayName: 'Synthetic predecessor owner',
		executionInstanceId: 'native-custody-fixture',
		tenantId: 'tenant-test',
		organizationId: 'org-test'
	} as const;

	type NativeFixtureCommand = (
		commandType: string,
		targetAggregateType: string,
		targetAggregateId: string,
		payload: unknown
	) => void;

	function withNativeFixtureRecord<T>(
		file: string,
		owner: Principal,
		correlationId: string,
		record: (engine: AuthedEngineHandle, send: NativeFixtureCommand) => T,
		at = AT
	): T {
		const directory = testDirectory([owner]);
		const driver = createSqliteDriver(file);
		try {
			const engine = createEngine({
				ontology,
				authenticate: directory.authenticate,
				now: () => at,
				store: new SqliteStorageAdapter({ driver, now: () => at })
			}).as(directory.credentialFor(owner.actorId));
			const send: NativeFixtureCommand = (commandType, targetAggregateType, targetAggregateId, payload) => {
				const key = [correlationId, commandType, targetAggregateId].join('-');
				const result = engine.dispatch({
					commandId: key,
					commandType,
					commandSchemaVersion: 1,
					targetAggregateType,
					targetAggregateId,
					issuedAt: at,
					correlationId,
					idempotencyKey: key,
					payload
				});
				expect(result.status, result.error?.message ?? commandType).toBe('ACCEPTED');
			};
			const result = record(engine, send);
			engine.recoverOutbox();
			driver.exec('PRAGMA journal_mode = DELETE');
			return result;
		} finally {
			driver.close();
		}
	}

	/** Produce the stopped record through the kernel, including the objects used to identify the archive. */
	function writeNativeRecord(final: string, variant: NativePredecessor) {
		return withNativeFixtureRecord(join(final, RECORD_STORE), predecessorOwner, 'native-predecessor-fixture', (engine, send) => {
			seedFloorPolicies(engine);
			seedAdditivePolicies(engine);
			const canonical = engine.loadObject(HISTORIAN)?.state as Record<string, unknown> | undefined;
			if (canonical?.status !== 'ACTIVE')
				throw new Error('The native predecessor seed did not activate the Historian policy');
			send(
				'CreateContextAssemblyPolicy',
				'CONTEXT_ASSEMBLY_POLICY',
				DEFAULT_CONTEXT,
				DEFAULT_CONTEXT_ASSEMBLY_POLICY
			);
			if (variant === 'ready' || variant === 'loop ready' || variant === 'duplicate loop' || variant === 'conflicting loop')
				send(
					'CreateContextAssemblyPolicy',
					'CONTEXT_ASSEMBLY_POLICY',
					LOOP_CONTEXT,
					variant === 'conflicting loop'
						? {
							...LOOP_CONTEXT_ASSEMBLY_POLICY,
							permittedSources: LOOP_CONTEXT_ASSEMBLY_POLICY.permittedSources.slice(0, -1)
						}
						: LOOP_CONTEXT_ASSEMBLY_POLICY
				);
			if (variant === 'duplicate loop')
				send(
					'CreateContextAssemblyPolicy',
					'CONTEXT_ASSEMBLY_POLICY',
					OTHER_LOOP_CONTEXT,
					LOOP_CONTEXT_ASSEMBLY_POLICY
				);

			authorProductRealizationPwa(engine);
			send('CreateUndertaking', 'UNDERTAKING', UNDERTAKING_ID, {
				undertakingId: UNDERTAKING_ID,
				name: 'Synthetic native continuation',
				description: 'The archived predecessor for native policy preparation',
				pwaId: SEED_PWA,
				pwaVersion: SEED_PWA_VERSION,
				instantiationProfile: 'Standard Product Realization',
				objective: 'Exercise boot from a stopped synthetic Undertaking.',
				intendedOutputProduct: 'A native continuation fixture'
			});
			if (variant === 'held assessment') holdHistorianAssessment(engine, send);
			if (variant !== 'ready' && variant !== 'historian ready') {
				send('EditAssurancePolicy', 'ASSURANCE_POLICY', HISTORIAN, {
					policyId: HISTORIAN,
					applicability: NARROW_APPLICABILITY
				});
			}
			send('RequestRuntimeBinding', 'RUNTIME_BINDING', EARLIER_BINDING, {
				runtimeBindingId: EARLIER_BINDING,
				executionStepId: 'plan_01ARZ3NDEKTSV4RRFFQ69H17B1-s1',
				roleId: 'role-executor',
				requestedCapabilities: [{ capability: 'file-system' }],
				contextAssemblyPolicyId: DEFAULT_CONTEXT_ASSEMBLY_POLICY.policyId
			});
			return { canonicalApplicability: canonical.applicability };
		});
	}

	function holdHistorianAssessment(engine: AuthedEngineHandle, send: NativeFixtureCommand): void {
		const pwa = engine.loadObject(SEED_PWA)?.state as { readonly rootPwuTypeId?: string } | undefined;
		if (!pwa?.rootPwuTypeId) throw new Error('The seeded PWA did not publish its root type');
		const rootType = engine.loadObject(pwa.rootPwuTypeId)?.state as { readonly pwuKind?: string } | undefined;
		if (!rootType?.pwuKind) throw new Error('The published root type has no work-unit kind');
		send('CaptureIntent', 'INTENT', HELD_INTENT, {
			intentId: HELD_INTENT,
			originatingExpression: 'Exercise a continued run with a held historical assessment.',
			ontologyId: 'product-realization-pwa',
			ontologyVersion: SEED_PWA_VERSION
		});
		send('ProposePwu', 'PROFESSIONAL_WORK_UNIT', HELD_UNIT, {
			pwuId: HELD_UNIT,
			pwuKind: rootType.pwuKind,
			title: 'Synthetic root with a held assessment',
			description: 'A native subject for the predecessor’s Historian assessment',
			intentId: HELD_INTENT,
			undertakingId: UNDERTAKING_ID,
			pwuTypeId: pwa.rootPwuTypeId,
			isLocalExtension: false,
			boundaries: {
				inScope: ['Continue from the archived assessment'],
				outOfScope: ['Start execution'],
				permittedChanges: [],
				prohibitedChanges: []
			},
			obligationIds: [],
			constraintIds: [],
			assumptionIds: [],
			expectedOutputs: [{ outputId: 'out_held_historian_subject', kind: 'DOCUMENT' }],
			assurancePolicyIds: [],
			riskProfile: {
				consequence: 'HIGH',
				uncertainty: 'MEDIUM',
				irreversibility: 'MEDIUM',
				securitySensitivity: 'HIGH',
				regulatoryExposure: 'MEDIUM'
			}
		});
		const unit = engine.loadObject(HELD_UNIT);
		const policy = engine.loadObject(HISTORIAN)?.state as { readonly version?: string } | undefined;
		if (!unit || !policy?.version) throw new Error('The native assessment subject or policy version is absent');
		send('RequestAssuranceAssessment', 'ASSURANCE_ASSESSMENT', HELD_ASSESSMENT, {
			assessmentId: HELD_ASSESSMENT,
			assurancePolicyId: HISTORIAN,
			policyVersion: policy.version,
			subjectObjectIds: [HELD_UNIT],
			subjectSemanticVersions: { [HELD_UNIT]: unit.semanticVersion },
			claimIds: []
		});
	}

	function readNativeRecord(path: string) {
		const db = new DatabaseSync(path, { readOnly: true });
		try {
			const events = db.prepare('SELECT payload FROM domain_events ORDER BY global_sequence').all()
				.map(({ payload }) => JSON.parse(String(payload)) as DomainEvent);
			const objects = db.prepare(
				'SELECT id, object_type, revision, semantic_version, state FROM professional_work_objects ORDER BY id'
			).all().map((row) => ({
				id: String(row.id),
				objectType: String(row.object_type),
				revision: Number(row.revision),
				semanticVersion: Number(row.semantic_version),
				state: JSON.parse(String(row.state)) as Record<string, unknown>
			}));
			const receipts = db.prepare('SELECT * FROM command_receipts ORDER BY idempotency_key').all();
			const outbox = db.prepare('SELECT * FROM outbox_messages ORDER BY global_sequence').all();
			const versions = db.prepare(
				'SELECT * FROM professional_work_object_versions ORDER BY id, revision'
			).all();
			return { events, objects, receipts, outbox, versions };
		} finally {
			db.close();
		}
	}

	function writeSyntheticStores(final: string, eventPrefix = 'evt_fixture'): void {
		const recordFile = join(final, RECORD_STORE);
		// Seed a versioned store with the real policies before adding the custody markers below.
		withNativeFixtureRecord(recordFile, predecessorOwner, eventPrefix, seedPolicyLibrary);
		const record = createSqliteDriver(recordFile);
		try {
			const pwa = {
				name: 'Synthetic published architecture',
				version: '1',
				lifecycleState: 'PUBLISHED'
			};
			const undertaking = { name: 'Synthetic undertaking', pwaId: PWA_ID, pwaVersion: '1' };
			recordFixtureObject(
				record,
				PWA_ID,
				'PROFESSIONAL_WORK_ARCHITECTURE',
				'ProfessionalWorkArchitecture',
				`${eventPrefix}_pwa`,
				'PwaCreated',
				pwa,
				{ pwaId: PWA_ID, name: pwa.name, version: pwa.version }
			);
			recordFixtureObject(
				record,
				UNDERTAKING_ID,
				'UNDERTAKING',
				'Undertaking',
				`${eventPrefix}_undertaking`,
				'UndertakingCreated',
				undertaking,
				{ undertakingId: UNDERTAKING_ID, pwaId: PWA_ID, pwaVersion: undertaking.pwaVersion }
			);
			record.exec('PRAGMA journal_mode = DELETE');
		} finally {
			record.close();
		}
		writeSyntheticContentStore(final);
	}

	function writeSyntheticContentStore(final: string): void {
		const content = createSqliteDriver(join(final, CONTENT_STORE));
		try {
			// Create the same content-plane schema the product uses, without any provider.
			new SqliteArtifactStore({ driver: content });
			content.exec('PRAGMA journal_mode = DELETE');
		} finally {
			content.close();
		}
	}

	function setupCustody(nativePredecessor?: NativePredecessor) {
		const parent = realpathSync.native(tmpdir());
		const root = mkdtempSync(join(parent, 'jpwb-d80-custody-'));
		roots.push({ path: root, parent });
		const repo = join(root, 'repo');
		const temporary = join(root, 'tmp');
		mkdirSync(join(repo, '.git'), { recursive: true });
		mkdirSync(temporary);
		const disk = nodeRunFolderHost(join(repo, 'playwright.live-exec.config.ts'));
		// Use actual fixture files, with an isolated view of the host's repo and temp policy.
		const inFixture = (path: string): boolean => {
			const rel = relative(root, path);
			return rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
		};
		const host: RunFolderHost = {
			...disk,
			tmpdir: () => temporary,
			exists: (path) => inFixture(path) && disk.exists(path),
			isDirectory: (path) => inFixture(path) && disk.isDirectory(path),
			list: (path) => (inFixture(path) ? disk.list(path) : [])
		};
		const predecessor = join(root, 'predecessor');
		const final = join(predecessor, 'lane', 'archive', '06-final');
		const current = join(root, 'current');
		mkdirSync(final, { recursive: true });
		mkdirSync(current);
		const pwaId = nativePredecessor === undefined ? PWA_ID : SEED_PWA;
		let native: ReturnType<typeof writeNativeRecord> | undefined;
		if (nativePredecessor === undefined) writeSyntheticStores(final);
		else {
			native = writeNativeRecord(final, nativePredecessor);
			writeSyntheticContentStore(final);
		}
		for (const [name, bytes] of [
			[WORKSPACE_FILE, 'Earlier workspace bytes\r\n'],
			[SESSION_FILE, '{"turn":1}\n']
		] as const) {
			const file = join(final, name);
			mkdirSync(dirname(file), { recursive: true });
			writeFileSync(file, bytes);
		}
		const checks = {
			archived: {
				stores: [RECORD_STORE, CONTENT_STORE].map((name) => ({
					name,
					present: true,
					bytes: statSync(join(final, name)).size,
					sha256: sha256(join(final, name))
				})),
				workspace: { present: true },
				sessions: { present: true },
				processOutput: { present: false },
				tombstones: [] as string[]
			},
			hashes: { treeSha256: workspaceTreeSha256(join(final, 'workspace')) }
		};
		writeFileSync(join(final, 'checks.json'), JSON.stringify(checks));
		writeFileSync(
			join(final, 'introspect.json'),
			JSON.stringify({
				pwas: [
					{
						id: pwaId,
						state: { name: native === undefined ? 'Synthetic published architecture' : 'Product Realization' }
					}
				],
				undertakings: [
					{
						id: UNDERTAKING_ID,
						state: {
							pwaId,
							name: native === undefined ? 'Synthetic undertaking' : 'Synthetic native continuation'
						}
					}
				],
				pwus: [],
				evidence: [],
				artifacts: [],
				modelExchanges: []
			})
		);
		const predecessorRun = join(predecessor, 'lane', 'run.json');
		writeFileSync(
			predecessorRun,
			JSON.stringify({ mode: 'paid', units: [], end: END, problems: [] })
		);
		const predecessorEvidence = () =>
			Object.fromEntries(
				[
					predecessorRun,
					...[...MATERIAL, 'checks.json', 'introspect.json'].map((path) => join(final, path))
				].map((file) => [file, sha256(file)])
			);
		const receipt = join(current, 'lane', 'continues.json');
		const inherited = join(current, 'lane', 'archive', '00-inherited');
		const record = join(current, RECORD_STORE);
		const content = join(current, CONTENT_STORE);
		const workspace = join(workspaceDirectoryOf(record, UNDERTAKING_ID), 'workbench-notes.md');
		const session = join(sessionsFolderOf(record), 'assurance-stage.fixture', 'session.jsonl');
		const liveMaterial = [record, content, workspace, session];
		const baselineFiles = () =>
			MATERIAL.map((path) => ({
				path,
				sha256: sha256(join(final, path)),
				verification: path === RECORD_STORE || path === CONTENT_STORE ? 'recorded' : 'measured'
			}));
		// Stage the recorded result of preparation here so handoff tests need not pass through preparation first.
		function stagePrepared() {
			mkdirSync(inherited, { recursive: true });
			cpSync(final, inherited, { recursive: true });
			writeFileSync(
				join(inherited, 'checks.json'),
				JSON.stringify({
					archivedFiles: baselineFiles(),
					introspectSha256: sha256(join(final, 'introspect.json'))
				})
			);
			for (const [i, file] of liveMaterial.entries()) {
				mkdirSync(dirname(file), { recursive: true });
				cpSync(join(final, MATERIAL[i]!), file);
			}
			writeFileSync(
				receipt,
				JSON.stringify({
					version: 1,
					predecessor: { runFolder: predecessor, end: END },
					pwaId: PWA_ID,
					undertakingId: UNDERTAKING_ID,
					files: baselineFiles()
				})
			);
		}
		return {
			host,
			native,
			predecessor,
			predecessorEvidence,
			final,
			current,
			inherited,
			receipt,
			checks,
			record,
			liveMaterial,
			stagePrepared,
			baselineFiles,
			prepare: { [LIVE_RUN_DIR_VARIABLE]: current, [SOURCE]: predecessor },
			reuse: { [LIVE_RUN_DIR_VARIABLE]: current, [RESUME]: '1' }
		};
	}

	it('prepares a stopped predecessor with historical per-file hashes absent, sealing the inherited evidence and naming both recorded and measured digests', () => {
		const f = setupCustody();
		const original = f.predecessorEvidence();

		expect(liveExecStore(f.prepare, f.host)).toBe(f.record);
		expect(existsSync(f.receipt), 'the runner returned without publishing verified custody').toBe(
			true
		);
		expect(JSON.parse(readFileSync(f.receipt, 'utf8'))).toMatchObject({
			version: 1,
			predecessor: { runFolder: f.predecessor, end: END },
			pwaId: PWA_ID,
			undertakingId: UNDERTAKING_ID,
			files: expect.arrayContaining(f.baselineFiles())
		});
		for (const [i, entry] of f.baselineFiles().entries()) {
			expect(sha256(join(f.inherited, entry.path)), `inherited ${entry.path}`).toBe(entry.sha256);
			expect(sha256(f.liveMaterial[i]!), `working copy of ${entry.path}`).toBe(entry.sha256);
		}
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('records the first continued boot’s policy preparation on the writable copy before returning the store', () => {
		const f = setupCustody('legacy');
		if (f.native === undefined) throw new Error('The fixture did not build a native predecessor');
		const original = f.predecessorEvidence();
		const predecessor = readNativeRecord(join(f.final, RECORD_STORE));
		const historian = predecessor.objects.find(({ id }) => id === HISTORIAN);
		if (historian === undefined) throw new Error('The native predecessor is missing the Historian policy');
		expect(historian.state).toMatchObject({ status: 'ACTIVE', applicability: NARROW_APPLICABILITY });
		expect(historian.state.applicability).not.toEqual(f.native.canonicalApplicability);
		expect(predecessor.objects.some(({ state }) => state.policyId === LOOP_CONTEXT_ASSEMBLY_POLICY.policyId)).toBe(false);
		expect(predecessor.objects.some(({ objectType }) => objectType === 'ASSURANCE_ASSESSMENT')).toBe(false);
		const defaultContext = predecessor.objects.find(({ id }) => id === DEFAULT_CONTEXT);
		const binding = predecessor.objects.find(({ id }) => id === EARLIER_BINDING);
		expect(defaultContext?.state).toMatchObject(DEFAULT_CONTEXT_ASSEMBLY_POLICY);
		expect(binding?.state.contextAssemblyPolicyId).toBe(DEFAULT_CONTEXT_ASSEMBLY_POLICY.policyId);

		const nativeWork: Array<'prefix' | 'append'> = [];
		let openedWriters = 0;
		let writeDepth = 0;
		const open = persistenceApi.createSqliteDriver;
		const writer = vi.spyOn(persistenceApi, 'createSqliteDriver').mockImplementation((filename, options) => {
			const driver = open(filename, options);
			if (filename !== f.record || !options?.openExisting) return driver;
			openedWriters += 1;
			return {
				...driver,
				transaction: (work) => driver.transaction(() => {
					writeDepth += 1;
					try {
						return work();
					} finally {
						writeDepth -= 1;
					}
				}),
				prepare: (sql) => {
					if (sql.includes('AS event_sequence') || sql.startsWith('INSERT INTO domain_events')) {
						expect(writeDepth, 'native prefix reads and event appends share the writer reservation').toBeGreaterThan(0);
						nativeWork.push(sql.includes('AS event_sequence') ? 'prefix' : 'append');
					}
					return driver.prepare(sql);
				}
			};
		});
		try {
			expect(liveExecStore(f.prepare, f.host)).toBe(f.record);
		} finally {
			writer.mockRestore();
		}
		expect(openedWriters).toBe(1);
		expect(nativeWork[0]).toBe('prefix');
		expect(nativeWork.slice(1, -1)).toContain('append');
		expect(nativeWork.at(-1)).toBe('prefix');
		for (const entry of f.baselineFiles())
			expect(sha256(join(f.inherited, entry.path)), entry.path).toBe(entry.sha256);
		expect(f.predecessorEvidence()).toEqual(original);
		const inherited = readNativeRecord(join(f.inherited, RECORD_STORE));
		expect(inherited).toEqual(predecessor);
		const writable = readNativeRecord(f.record);
		expect(writable.events.slice(0, inherited.events.length)).toEqual(inherited.events);
		const preparation = writable.events.slice(inherited.events.length);
		expect(preparation.map(({ eventType }) => eventType), 'native preparation events after 00-inherited').toEqual([
			'DecisionProposed',
			'DecisionEffective',
			'AssurancePolicyEdited',
			'ContextAssemblyPolicyCreated'
		]);

		const proposed = preparation[0]!;
		const approved = preparation[1]!;
		const edited = preparation[2]!;
		const created = preparation[3]!;
		expect(approved.aggregateId).toBe(proposed.aggregateId);
		expect(preparation.map(({ actor }) => [actor.actorType, actor.actorId])).toEqual(
			Array.from({ length: 4 }, () => ['HUMAN', 'local-professional'])
		);
		expect(new Set(preparation.map(({ correlationId }) => correlationId))).toEqual(new Set([proposed.correlationId]));
		expect(proposed.correlationId).not.toBe('');
		const commandIds = preparation.map(({ commandId }) => commandId);
		expect(commandIds.every((id) => id !== undefined && id.length > 0)).toBe(true);
		expect(new Set(commandIds).size).toBe(4);
		expect([edited.causationId, created.causationId]).toEqual([approved.commandId, approved.commandId]);

		const decision = writable.objects.find(({ id }) => id === approved.aggregateId);
		expect(decision?.state).toMatchObject({
			decisionType: 'APPROVAL',
			status: 'EFFECTIVE',
			authority: { actorType: 'HUMAN', actorId: 'local-professional' },
			subjectObjectIds: expect.arrayContaining([HISTORIAN]),
			subjectSemanticVersions: { [HISTORIAN]: historian.semanticVersion },
			rationale: expect.stringContaining('REG-D-166 (3)')
		});
		expect(edited).toMatchObject({
			aggregateId: HISTORIAN,
			aggregateRevision: historian.revision + 1,
			payload: { policyId: HISTORIAN, applicability: f.native.canonicalApplicability }
		});
		expect(writable.objects.find(({ id }) => id === HISTORIAN)).toMatchObject({
			revision: historian.revision + 1,
			semanticVersion: historian.semanticVersion,
			state: { status: 'ACTIVE', version: historian.state.version, applicability: f.native.canonicalApplicability }
		});
		expect(created.aggregateId).toMatch(/^ctxpol_/);
		expect(created.payload).toEqual(LOOP_CONTEXT_ASSEMBLY_POLICY);
		const loops = writable.objects.filter(({ state }) => state.policyId === LOOP_CONTEXT_ASSEMBLY_POLICY.policyId);
		expect(loops.map(({ id }) => id)).toEqual([created.aggregateId]);
		expect(loops[0]?.state).toMatchObject(LOOP_CONTEXT_ASSEMBLY_POLICY);
		expect(writable.objects.find(({ id }) => id === DEFAULT_CONTEXT)).toEqual(defaultContext);
		expect(writable.objects.find(({ id }) => id === EARLIER_BINDING)).toEqual(binding);
		expect(writable.receipts).toHaveLength(predecessor.receipts.length + preparation.length);
		for (const event of preparation)
			expect(writable.receipts).toContainEqual(expect.objectContaining({
				command_id: event.commandId,
				status: 'ACCEPTED',
				produced_event_ids: JSON.stringify([event.eventId])
			}));

		expect(liveExecStore(f.reuse, f.host)).toBe(f.record);
		expect(liveExecStore({ ...f.reuse, TEST_WORKER_INDEX: '0' }, f.host)).toBe(f.record);
		expect(readNativeRecord(f.record)).toEqual(writable);
		for (const entry of f.baselineFiles())
			expect(sha256(join(f.inherited, entry.path)), entry.path).toBe(entry.sha256);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('rolls back the real late N7 batch refusal, then prepares successfully on explicit reuse', () => {
		const f = setupCustody('legacy');
		const original = f.predecessorEvidence();
		prepareContinuation(f.current, f.predecessor);
		const before = readNativeRecord(f.record);
		const seal = join(f.inherited, RECORD_STORE);
		const sealedHash = sha256(seal);
		const receiptHash = sha256(f.receipt);
		expect(before.objects.find(({ id }) => id === DEFAULT_CONTEXT)?.state).toMatchObject(
			DEFAULT_CONTEXT_ASSEMBLY_POLICY
		);
		expect(before.objects.some(({ state }) => state.policyId === LOOP_CONTEXT_ASSEMBLY_POLICY.policyId)).toBe(false);

		const create = engineApi.createEngine;
		let outcome: ReturnType<AuthedEngineHandle['dispatchBatchGuarded']> | undefined;
		let sent: string[] | undefined;
		const spy = vi.spyOn(engineApi, 'createEngine').mockImplementation((deps) => {
			const native = create(deps);
			return {
				...native,
				as(credential) {
					const session = native.as(credential);
					return {
						...session,
						dispatchBatchGuarded(commands, guards, eventCount, postconditions) {
							sent = commands.map(({ commandType }) => commandType);
							const occupied = commands.map((command, index) =>
								index === 3 ? { ...command, targetAggregateId: DEFAULT_CONTEXT } : command
							);
							outcome = session.dispatchBatchGuarded(occupied, guards, eventCount, postconditions);
							return outcome;
						}
					};
				}
			};
		});
		let refusal: string;
		try {
			refusal = thrownBy(f.reuse, f.host);
		} finally {
			spy.mockRestore();
		}
		expect(sent).toEqual([
			'ProposeDecision', 'ApproveDecision', 'EditAssurancePolicy', 'CreateContextAssemblyPolicy'
		]);
		expect(outcome).toMatchObject({ ok: false, failedIndex: 3 });
		expect(outcome?.guardConflict).toBeUndefined();
		expect(outcome?.results.map(({ status }) => status)).toEqual(['ACCEPTED', 'ACCEPTED', 'ACCEPTED', 'CONFLICT']);
		expect(outcome?.results[3]).toMatchObject({
			status: 'CONFLICT',
			error: { code: 'RPH_REVISION_CONFLICT', targetObjectIds: [DEFAULT_CONTEXT] }
		});
		const context = before.objects.find(({ id }) => id === DEFAULT_CONTEXT);
		expect(refusal).toBe(
			'continued boot N7 preparation refused: Revision conflict on ' +
			DEFAULT_CONTEXT + ' (actual revision ' + context?.revision + ')'
		);

		// Reopen after the runner closes the native batch. Receipts and outbox must roll back with the record.
		expect(readNativeRecord(f.record)).toEqual(before);
		expect(sha256(seal)).toBe(sealedHash);
		expect(sha256(f.receipt)).toBe(receiptHash);
		expect(f.predecessorEvidence()).toEqual(original);

		expect(liveExecStore(f.reuse, f.host)).toBe(f.record);
		const recovered = readNativeRecord(f.record);
		expect(recovered.events.slice(0, before.events.length)).toEqual(before.events);
		expect(recovered.events.slice(before.events.length).map(({ eventType }) => eventType)).toEqual([
			'DecisionProposed', 'DecisionEffective', 'AssurancePolicyEdited', 'ContextAssemblyPolicyCreated'
		]);
		expect(sha256(seal)).toBe(sealedHash);
		expect(sha256(f.receipt)).toBe(receiptHash);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('refuses an independent authenticated append after the native N7 event-count snapshot', () => {
		const f = setupCustody('legacy');
		const original = f.predecessorEvidence();
		prepareContinuation(f.current, f.predecessor);
		const receiptHash = sha256(f.receipt);
		const sealedFiles = f.baselineFiles();
		const independentId = 'ctxpol_0000000000000000000000CTX4';
		const independentPolicyId = 'ctx-independent-native-race';
		const independentCommandId = 'native-n7-race-independent-create';
		const before = readNativeRecord(f.record);
		expect(before.objects.find(({ id }) => id === independentId)).toBeUndefined();

		let appendOnly: ReturnType<typeof readNativeRecord> | undefined;
		const open = persistenceApi.createSqliteDriver;
		const spy = vi.spyOn(persistenceApi, 'createSqliteDriver').mockImplementation((filename, options) => {
			if (filename === f.record && options?.openExisting) {
				if (appendOnly) throw new Error('The N7 fixture opened its writer twice');
				// An ordinary command finishes after the read-only snapshot and before N7 reserves its writer.
				const independent = engineApi.createEngine({
					ontology,
					authenticate: standaloneAuthenticator(),
					store: new SqliteStorageAdapter({ filename: f.record })
				});
				try {
					const appended = independent.as(SESSION_CREDENTIAL).dispatch({
						commandId: independentCommandId,
						commandType: 'CreateContextAssemblyPolicy',
						commandSchemaVersion: 1,
						targetAggregateType: 'CONTEXT_ASSEMBLY_POLICY',
						targetAggregateId: independentId,
						issuedAt: new Date().toISOString(),
						correlationId: independentCommandId,
						idempotencyKey: independentCommandId,
						payload: {
							policyId: independentPolicyId,
							permittedSources: DEFAULT_CONTEXT_ASSEMBLY_POLICY.permittedSources
						}
					});
					if (appended.status !== 'ACCEPTED')
						throw new Error(`The independent native append failed: ${appended.error?.message}`);
				} finally {
					independent.close();
				}
				appendOnly = readNativeRecord(f.record);
			}
			return open(filename, options);
		});
		let refusal: string;
		try {
			refusal = thrownBy(f.reuse, f.host);
		} finally {
			spy.mockRestore();
		}
		if (!appendOnly) throw new Error('The independent append did not reach durable storage');
		const [event] = appendOnly.events.slice(before.events.length);
		if (!event) throw new Error('The independent append produced no event');
		expect(appendOnly.events).toEqual([...before.events, expect.objectContaining({
			eventType: 'ContextAssemblyPolicyCreated',
			aggregateId: independentId,
			aggregateType: 'CONTEXT_ASSEMBLY_POLICY',
			actor: expect.objectContaining({ actorType: 'HUMAN', actorId: 'local-professional' }),
			commandId: independentCommandId,
			payload: expect.objectContaining({ policyId: independentPolicyId })
		})]);

		expect(refusal).toBe(
			`continued boot N7 preparation refused: the guard moved at @event-log ` +
			`(expected ${before.events.length}, found ${before.events.length + 1})`
		);
		// Reopening after the refused launch gives exactly the snapshot made by the independent writer.
		const reopened = readNativeRecord(f.record);
		expect(reopened).toEqual(appendOnly);
		expect(reopened.objects.filter(({ id }) => id !== independentId)).toEqual(before.objects);
		expect(reopened.versions.filter(({ id }) => id !== independentId)).toEqual(before.versions);
		expect(reopened.versions.filter(({ id }) => id === independentId)).toHaveLength(1);
		expect(reopened.receipts.filter(({ command_id }) => command_id !== independentCommandId)).toEqual(before.receipts);
		expect(reopened.receipts.filter(({ command_id }) => command_id === independentCommandId)).toMatchObject([
			{ status: 'ACCEPTED', produced_event_ids: JSON.stringify([event.eventId]) }
		]);
		expect(reopened.outbox).toEqual([...before.outbox, expect.objectContaining({ event_id: event.eventId })]);
		expect(sha256(f.receipt)).toBe(receiptHash);
		for (const entry of sealedFiles)
			expect(sha256(join(f.inherited, entry.path)), entry.path).toBe(entry.sha256);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('admits an already ready native predecessor without appending a boot Decision or another policy', () => {
		const f = setupCustody('ready');
		if (f.native === undefined) throw new Error('The fixture did not build a native predecessor');
		const original = f.predecessorEvidence();
		const baseline = readNativeRecord(join(f.final, RECORD_STORE));
		const historian = baseline.objects.find(({ id }) => id === HISTORIAN);
		expect(historian?.state.applicability).toEqual(f.native.canonicalApplicability);
		expect(baseline.objects.filter(({ state }) => state.policyId === LOOP_CONTEXT_ASSEMBLY_POLICY.policyId)).toHaveLength(1);

		expect(liveExecStore(f.prepare, f.host)).toBe(f.record);
		expect(liveExecStore(f.reuse, f.host)).toBe(f.record);

		expect(readNativeRecord(f.record)).toEqual(baseline);
		expect(readNativeRecord(join(f.inherited, RECORD_STORE))).toEqual(baseline);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it.each([
		{ variant: 'loop ready', command: 'EditAssurancePolicy', event: 'AssurancePolicyEdited', editHistorian: true },
		{ variant: 'historian ready', command: 'CreateContextAssemblyPolicy', event: 'ContextAssemblyPolicyCreated', editHistorian: false }
	] as const)('authorizes only $command for a continued predecessor with $variant', async ({ variant, command, event, editHistorian }) => {
		const f = setupCustody(variant);
		if (f.native === undefined) throw new Error('The fixture did not build a native predecessor');
		const original = f.predecessorEvidence();
		const sealed = readNativeRecord(join(f.final, RECORD_STORE));
		const historian = sealed.objects.find(({ id }) => id === HISTORIAN)!;
		const loopsOf = (record: ReturnType<typeof readNativeRecord>) =>
			record.objects.filter(({ state }) => state.policyId === LOOP_CONTEXT_ASSEMBLY_POLICY.policyId);
		const sealedLoops = loopsOf(sealed);
		expect(sealedLoops.map(({ id }) => id)).toEqual(editHistorian ? [LOOP_CONTEXT] : []);
		expect(historian.state.applicability).toEqual(editHistorian ? NARROW_APPLICABILITY : f.native.canonicalApplicability);

		expect(liveExecStore(f.prepare, f.host)).toBe(f.record);
		const working = readNativeRecord(f.record);
		expect(working.events.slice(0, sealed.events.length)).toEqual(sealed.events);
		const preparation = working.events.slice(sealed.events.length);
		expect(preparation.map(({ eventType }) => eventType)).toEqual(['DecisionProposed', 'DecisionEffective', event]);
		const [proposed, approved, change] = preparation;
		expect(approved!.aggregateId).toBe(proposed!.aggregateId);
		expect(approved!.payload).toMatchObject({
			subjectObjectIds: [HISTORIAN],
			subjectSemanticVersions: { [HISTORIAN]: historian.semanticVersion }
		});
		expect(change!.causationId).toBe(approved!.commandId);
		const sealedCommandIds = new Set(sealed.receipts.map(({ command_id }) => command_id));
		const newReceipts = working.receipts.filter(({ command_id }) => !sealedCommandIds.has(command_id));
		expect(newReceipts).toHaveLength(preparation.length);
		expect(preparation.map(({ commandId }) => newReceipts.find(({ command_id }) => command_id === commandId)?.command_type))
			.toEqual(['ProposeDecision', 'ApproveDecision', command]);

		const revision = historian.revision + Number(editHistorian);
		const currentHistorian = working.objects.find(({ id }) => id === HISTORIAN);
		expect(currentHistorian).toMatchObject({
			id: HISTORIAN,
			revision,
			semanticVersion: historian.semanticVersion,
			state: { status: 'ACTIVE', version: historian.state.version, applicability: f.native.canonicalApplicability }
		});
		if (editHistorian) {
			expect(change).toMatchObject({ aggregateId: HISTORIAN, aggregateRevision: revision });
			expect(loopsOf(working)).toEqual(sealedLoops);
		} else {
			expect(currentHistorian).toEqual(historian);
			expect(loopsOf(working)).toEqual([
				expect.objectContaining({ id: change!.aggregateId, revision: 0, state: expect.objectContaining(LOOP_CONTEXT_ASSEMBLY_POLICY) })
			]);
		}
		for (const id of [DEFAULT_CONTEXT, EARLIER_BINDING]) {
			const originalObject = sealed.objects.find((row) => row.id === id);
			expect(originalObject).toBeDefined();
			expect(working.objects.find((row) => row.id === id)).toEqual(originalObject);
		}

		const boot = await bootContinuedPaidHalfB(f, 'prepare');
		expect(boot.refusals).toEqual([]);
		expect(boot.record.continuation).toMatchObject({
			policyRevision: { policyId: HISTORIAN, revision },
			inheritedEventCutoff: { eventCount: sealed.events.length, lastEventId: sealed.events.at(-1)!.eventId }
		});
		expect(readNativeRecord(f.record)).toEqual(working);
		for (const entry of f.baselineFiles())
			expect(sha256(join(f.inherited, entry.path)), entry.path).toBe(entry.sha256);
		expect(sha256(join(f.inherited, 'introspect.json'))).toBe(sha256(join(f.final, 'introspect.json')));
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('refuses repeated logical loop policy ids before making a governed preparation', () => {
		const f = setupCustody('duplicate loop');
		const original = f.predecessorEvidence();
		const baseline = readNativeRecord(join(f.final, RECORD_STORE));
		const repeated = baseline.objects.filter(({ state }) => state.policyId === LOOP_CONTEXT_ASSEMBLY_POLICY.policyId);
		expect(repeated.map(({ id }) => id)).toEqual([LOOP_CONTEXT, OTHER_LOOP_CONTEXT]);
		for (const row of repeated) expect(row.state).toMatchObject(LOOP_CONTEXT_ASSEMBLY_POLICY);

		const refusal = thrownBy(f.prepare, f.host);

		expect(refusal, 'two distinct native aggregates resolved to ctx-default-loop').toMatch(/ctx-default-loop/i);
		expect(refusal).toMatch(/duplicate|multiple|ambiguous|more than one/i);
		expect(f.predecessorEvidence()).toEqual(original);
		if (existsSync(f.record)) {
			const writable = readNativeRecord(f.record);
			expect(writable.events).toEqual(baseline.events);
			expect(writable.objects).toEqual(baseline.objects);
			expect(writable.receipts).toEqual(baseline.receipts);
		}
	});

	it('refuses a native sealed loop policy with one canonical source rule missing', () => {
		const f = setupCustody('conflicting loop');
		const original = f.predecessorEvidence();
		const baseline = readNativeRecord(join(f.final, RECORD_STORE));
		const conflictingRules = LOOP_CONTEXT_ASSEMBLY_POLICY.permittedSources.slice(0, -1);
		expect(baseline.objects.filter(({ state }) => state.policyId === LOOP_CONTEXT_ASSEMBLY_POLICY.policyId))
			.toMatchObject([{
				id: LOOP_CONTEXT,
				state: { lifecycleStatus: 'ACTIVE', permittedSources: conflictingRules }
			}]);
		expect(baseline.events.filter(({ aggregateId }) => aggregateId === LOOP_CONTEXT)).toMatchObject([{
			eventType: 'ContextAssemblyPolicyCreated',
			payload: { policyId: LOOP_CONTEXT_ASSEMBLY_POLICY.policyId, permittedSources: conflictingRules }
		}]);
		expect(baseline.objects.some(({ objectType }) => objectType === 'ASSURANCE_ASSESSMENT')).toBe(false);

		const expected = 'continued boot N7 preparation refused: the sealed record has conflicting ctx-default-loop content';
		expect(thrownBy(f.prepare, f.host)).toBe(expected);
		expect(() => reuseContinuation(f.current)).not.toThrow();
		expect(thrownBy(f.reuse, f.host)).toBe(expected);
		expect(readNativeRecord(f.record)).toEqual(baseline);
		expect(readNativeRecord(join(f.inherited, RECORD_STORE))).toEqual(baseline);
		for (const entry of f.baselineFiles())
			expect(sha256(join(f.inherited, entry.path)), entry.path).toBe(entry.sha256);
		for (const name of [RECORD_STORE, CONTENT_STORE])
			expect(sha256(join(f.current, name)), name).toBe(original[join(f.final, name)]);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('refuses an in-place Historian edit while an assessment of a recorded predecessor unit is held', () => {
		const f = setupCustody('held assessment');
		const original = f.predecessorEvidence();
		const baseline = readNativeRecord(join(f.final, RECORD_STORE));
		const policy = baseline.objects.find(({ id }) => id === HISTORIAN);
		const unit = baseline.objects.find(({ id }) => id === HELD_UNIT);
		const held = baseline.objects.find(({ id }) => id === HELD_ASSESSMENT);
		expect(unit).toMatchObject({ objectType: 'PROFESSIONAL_WORK_UNIT', state: { undertakingId: UNDERTAKING_ID } });
		expect(policy?.state).toMatchObject({ status: 'ACTIVE', applicability: NARROW_APPLICABILITY });
		expect(held).toMatchObject({
			objectType: 'ASSURANCE_ASSESSMENT',
			state: {
				assurancePolicyId: HISTORIAN,
				policyVersion: policy?.state.version,
				subjectObjectIds: [HELD_UNIT],
				subjectSemanticVersions: { [HELD_UNIT]: unit?.semanticVersion }
			}
		});
		const requested = baseline.events.findIndex(({ eventType, aggregateId }) =>
			eventType === 'AssuranceAssessmentRequested' && aggregateId === HELD_ASSESSMENT
		);
		const narrowed = baseline.events.findIndex(({ eventType, aggregateId }) =>
			eventType === 'AssurancePolicyEdited' && aggregateId === HISTORIAN
		);
		expect(requested).toBeGreaterThanOrEqual(0);
		expect(narrowed).toBeGreaterThan(requested);

		const refusal = thrownBy(f.prepare, f.host);

		expect(refusal, 'the selector returned a store with a held Historian assessment').toContain(HELD_ASSESSMENT);
		expect(refusal).toContain(HISTORIAN);
		expect(refusal).toMatch(/held|holds|assessment/i);
		expect(f.predecessorEvidence()).toEqual(original);
		if (existsSync(f.record)) expect(readNativeRecord(f.record)).toEqual(baseline);
		const seal = join(f.inherited, RECORD_STORE);
		if (existsSync(seal)) expect(sha256(seal)).toBe(original[join(f.final, RECORD_STORE)]);
	});

	it('refuses native N7 reuse when the effective Decision receipt no longer binds its payload', () => {
		const f = setupCustody('legacy');
		const original = f.predecessorEvidence();
		expect(liveExecStore(f.prepare, f.host)).toBe(f.record);
		const sealed = join(f.inherited, RECORD_STORE);
		const sealedHash = sha256(sealed);
		const prepared = readNativeRecord(f.record);
		const approval = prepared.events.slice(readNativeRecord(sealed).events.length)
			.find(({ eventType }) => eventType === 'DecisionEffective');
		if (!approval?.commandId) throw new Error('The native preparation has no approval command');
		const receipt = prepared.receipts.find(({ command_id }) => command_id === approval.commandId);
		if (!receipt || typeof receipt.payload_hash !== 'string') throw new Error('The real approval receipt has no payload hash');

		const incorrect = '0'.repeat(64);
		expect(receipt.payload_hash).not.toBe(incorrect);
		const db = new DatabaseSync(f.record);
		try {
			const changed = db.prepare('UPDATE command_receipts SET payload_hash = ? WHERE command_id = ?')
				.run(incorrect, approval.commandId);
			expect(changed.changes).toBe(1);
		} finally {
			db.close();
		}
		const inconsistent = readNativeRecord(f.record);
		expect(inconsistent).toEqual({
			...prepared,
			receipts: prepared.receipts.map((row) => row.command_id === approval.commandId
				? { ...row, payload_hash: incorrect }
				: row)
		});
		const currentHash = sha256(f.record);
		expect(() => reuseContinuation(f.current), 'the raw event prefix and store lineage still verify').not.toThrow();

		const expected = 'the ordered preparation witness does not match DecisionEffective at ' + approval.eventId;
		expect(thrownBy(f.reuse, f.host)).toContain(expected);
		expect(() => readVerifiedContinuationBoot(f.current, 'prepared')).toThrow(expected);
		expect(readNativeRecord(f.record)).toEqual(inconsistent);
		expect(sha256(f.record)).toBe(currentHash);
		expect(sha256(sealed)).toBe(sealedHash);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('refuses reuse when canonical projections were written before their purported N7 approval', () => {
		const f = setupCustody('legacy');
		if (f.native === undefined) throw new Error('The fixture did not build a native predecessor');
		const original = f.predecessorEvidence();
		prepareContinuation(f.current, f.predecessor);
		const seal = join(f.inherited, RECORD_STORE);
		const sealedHash = sha256(seal);
		const inherited = readNativeRecord(seal);
		const canonicalApplicability = f.native.canonicalApplicability;
		const operator = { ...predecessorOwner, actorId: 'local-professional' };
		// These are legal kernel commands. The effective Decision arrives after its purported effects.
		withNativeFixtureRecord(f.record, operator, 'out-of-order-n7-fixture', (engine, send) => {
			const policy = engine.loadObject(HISTORIAN);
			if (!policy) throw new Error('The copied Historian policy is absent');
			send('EditAssurancePolicy', 'ASSURANCE_POLICY', HISTORIAN, {
				policyId: HISTORIAN,
				applicability: canonicalApplicability
			});
			send('CreateContextAssemblyPolicy', 'CONTEXT_ASSEMBLY_POLICY', LOOP_CONTEXT, LOOP_CONTEXT_ASSEMBLY_POLICY);
			const text = {
				selectedOption: 'Prepare the continued boot policies',
				rationale: 'Apply the seed form under REG-D-166 (3).'
			};
			send('ProposeDecision', 'DECISION', LATE_DECISION, {
				...text,
				decisionType: 'APPROVAL',
				subjectObjectIds: [HISTORIAN],
				authority: { actorId: operator.actorId, actorType: operator.actorType, displayName: operator.displayName },
				consideredObservationIds: []
			});
			send('ApproveDecision', 'DECISION', LATE_DECISION, {
				...text,
				consideredEvidenceIds: [],
				consideredObservationIds: [],
				subjectSemanticVersions: { [HISTORIAN]: policy.semanticVersion }
			});
		});
		const misleading = readNativeRecord(f.record);
		expect(misleading.events.slice(0, inherited.events.length)).toEqual(inherited.events);
		const suffix = misleading.events.slice(inherited.events.length);
		expect(suffix.map(({ eventType }) => eventType)).toEqual([
			'AssurancePolicyEdited',
			'ContextAssemblyPolicyCreated',
			'DecisionProposed',
			'DecisionEffective'
		]);
		expect(suffix.every(({ actor, correlationId }) =>
			actor.actorId === operator.actorId && correlationId === 'out-of-order-n7-fixture'
		)).toBe(true);
		expect(misleading.objects.find(({ id }) => id === HISTORIAN)?.state.applicability).toEqual(canonicalApplicability);
		expect(misleading.objects.find(({ id }) => id === LOOP_CONTEXT)?.state).toMatchObject(LOOP_CONTEXT_ASSEMBLY_POLICY);
		expect(misleading.objects.find(({ id }) => id === LATE_DECISION)?.state).toMatchObject({
			decisionType: 'APPROVAL',
			status: 'EFFECTIVE',
			subjectObjectIds: [HISTORIAN]
		});
		expect(() => reuseContinuation(f.current), 'raw custody still holds after the native appends').not.toThrow();

		const refusal = thrownBy(f.reuse, f.host);

		expect(refusal, 'the selector used equal projections without ordered preparation evidence').toMatch(
			/\bN7\b|prepar|witness|approval|caus|order/i
		);
		expect(readNativeRecord(f.record)).toEqual(misleading);
		expect(sha256(seal)).toBe(sealedHash);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('refuses a predecessor whose completed archive disagrees with its recorded store hash, without publishing a receipt', () => {
		const f = setupCustody();
		f.checks.archived.stores[0]!.sha256 = '0'.repeat(64);
		writeFileSync(join(f.final, 'checks.json'), JSON.stringify(f.checks));
		const original = f.predecessorEvidence();

		const refusal = thrownBy(f.prepare, f.host);
		expect(refusal).toMatch(/demo\.sqlite\b/i);
		expect(refusal).toMatch(/digest|hash|sha-?256/i);
		expect(existsSync(f.receipt)).toBe(false);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('refuses a predecessor with an intermediate archive and no completed final archive', () => {
		const f = setupCustody();
		cpSync(f.final, join(dirname(f.final), '04-previous'), { recursive: true });
		unlinkSync(join(f.final, 'checks.json'));

		expect(thrownBy(f.prepare, f.host)).toMatch(/06-final|final archive|checks\.json/i);
		expect(existsSync(f.receipt)).toBe(false);
	});

	function inventoryOf(f: ReturnType<typeof setupCustody>) {
		return [...MATERIAL].sort().map((path) => ({ path, sha256: sha256(join(f.final, path)) }));
	}

	it('imports a modern final inventory and verifies each copied byte against a recorded digest', () => {
		const f = setupCustody();
		const archivedFiles = inventoryOf(f);
		writeFileSync(join(f.final, 'checks.json'), JSON.stringify({ ...f.checks, archivedFiles }));
		const original = f.predecessorEvidence();

		expect(liveExecStore(f.prepare, f.host)).toBe(f.record);
		expect(JSON.parse(readFileSync(f.receipt, 'utf8')).files).toEqual(
			archivedFiles.map((file) => ({ ...file, verification: 'recorded' }))
		);
		for (const [i, path] of MATERIAL.entries()) {
			const originalDigest = original[join(f.final, path)];
			expect(sha256(join(f.inherited, path))).toBe(originalDigest);
			expect(sha256(f.liveMaterial[i]!)).toBe(originalDigest);
		}
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it.each([
		['wrong recorded digest', /SHA-256 differs/i],
		['omitted inventory entry', /unrecorded material/i]
	] as const)('refuses a modern final inventory with a session’s %s before copying', (problem, cause) => {
		const f = setupCustody();
		const inventory = inventoryOf(f);
		const archivedFiles =
			problem === 'omitted inventory entry'
				? inventory.filter(({ path }) => path !== SESSION_FILE)
				: inventory.map((file) =>
						file.path === SESSION_FILE ? { ...file, sha256: '0'.repeat(64) } : file
					);
		writeFileSync(join(f.final, 'checks.json'), JSON.stringify({ ...f.checks, archivedFiles }));
		const original = f.predecessorEvidence();

		const refusal = thrownBy(f.prepare, f.host);
		expect(refusal).toMatch(cause);
		expect(refusal).toContain(SESSION_FILE);
		expect(readdirSync(f.current)).toEqual([]);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('refuses a mismatched legacy workspace tree digest before copying', () => {
		const f = setupCustody();
		f.checks.hashes.treeSha256 = '0'.repeat(64);
		writeFileSync(join(f.final, 'checks.json'), JSON.stringify(f.checks));
		const original = f.predecessorEvidence();

		expect(thrownBy(f.prepare, f.host)).toMatch(/workspace tree SHA-256 differs/i);
		expect(readdirSync(f.current)).toEqual([]);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('refuses a predecessor with an intermediate archive and no final directory before copying', () => {
		const f = setupCustody();
		const previous = join(dirname(f.final), '04-previous');
		const checks = sha256(join(f.final, 'checks.json'));
		renameSync(f.final, previous);

		expect(existsSync(f.final)).toBe(false);
		expect(thrownBy(f.prepare, f.host)).toMatch(/06-final archive is absent/i);
		expect(readdirSync(f.current)).toEqual([]);
		expect(sha256(join(previous, 'checks.json'))).toBe(checks);
	});

	it.each([
		['no terminal end', JSON.stringify({ end: null, units: [] }), /no recorded stopped end/i],
		[
			'a malformed end timestamp',
			JSON.stringify({ end: { reason: END.reason, at: 'not a timestamp' }, units: [] }),
			/no recorded stopped end/i
		],
		['malformed run JSON', '{', /predecessor lane\/run\.json .* JSON/i]
	] as const)('refuses a predecessor with %s before copying', (_problem, run, cause) => {
		const f = setupCustody();
		writeFileSync(join(f.predecessor, 'lane', 'run.json'), run);
		const original = f.predecessorEvidence();

		expect(thrownBy(f.prepare, f.host)).toMatch(cause);
		expect(readdirSync(f.current)).toEqual([]);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	function removeRecordLineage(f: ReturnType<typeof setupCustody>, mutation: 'empty' | 'missing') {
		const record = join(f.final, RECORD_STORE);
		const driver = createSqliteDriver(record);
		try {
			driver.exec(mutation === 'empty' ? 'DELETE FROM domain_events' : 'DROP TABLE domain_events');
			driver.exec('PRAGMA journal_mode = DELETE');
		} finally {
			driver.close();
		}
		const descriptor = f.checks.archived.stores.find(({ name }) => name === RECORD_STORE)!;
		descriptor.bytes = statSync(record).size;
		descriptor.sha256 = sha256(record);
		writeFileSync(join(f.final, 'checks.json'), JSON.stringify(f.checks));
	}

	it.each(['empty', 'missing'] as const)(
		'refuses a predecessor with %s domain_events lineage before copying',
		(mutation) => {
			const f = setupCustody();
			removeRecordLineage(f, mutation);
			const original = f.predecessorEvidence();

			expect.soft(thrownBy(f.prepare, f.host)).toMatch(/06-final record .*domain_events lineage/i);
			expect.soft(readdirSync(f.current)).toEqual([]);
			expect(existsSync(f.receipt)).toBe(false);
			expect(f.predecessorEvidence()).toEqual(original);
		}
	);

	it.each(['empty', 'missing'] as const)(
		'refuses boot from a sealed record with %s domain_events lineage even when its digests agree',
		(mutation) => {
			const f = setupCustody();
			removeRecordLineage(f, mutation);
			f.stagePrepared();
			const original = f.predecessorEvidence();

			expect(() => readVerifiedContinuationBoot(f.current)).toThrow(/inherited record .*domain_events lineage/i);
			expect(f.predecessorEvidence()).toEqual(original);
		}
	);

	it.each([
		['missing file inventory', /inherited checks\.json is missing its file inventory/i],
		['missing snapshot digest', /inherited checks\.json needs an introspect\.json SHA-256/i],
		['invalid snapshot digest', /inherited checks\.json needs an introspect\.json SHA-256/i],
		['missing snapshot', /inherited introspect\.json is absent/i],
		['changed snapshot', /inherited introspect\.json SHA-256 differs/i]
	] as const)('refuses reuse and boot when the sealed v1 capture has a %s', (problem, cause) => {
		const f = setupCustody();
		f.stagePrepared();
		const checksFile = join(f.inherited, 'checks.json');
		const snapshot = join(f.inherited, 'introspect.json');
		const checks = JSON.parse(readFileSync(checksFile, 'utf8')) as {
			archivedFiles?: unknown;
			introspectSha256?: unknown;
		};
		switch (problem) {
			case 'missing file inventory':
				delete checks.archivedFiles;
				break;
			case 'missing snapshot digest':
				delete checks.introspectSha256;
				break;
			case 'invalid snapshot digest':
				checks.introspectSha256 = 'SHA-256 not recorded';
				break;
			case 'missing snapshot':
				unlinkSync(snapshot);
				break;
			case 'changed snapshot':
				writeFileSync(snapshot, '{}');
				break;
		}
		writeFileSync(checksFile, JSON.stringify(checks));
		const original = f.predecessorEvidence();

		expect.soft(thrownBy(f.reuse, f.host)).toMatch(cause);
		expect.soft(() => readVerifiedContinuationBoot(f.current)).toThrow(cause);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	const TOMBSTONE_EXT = '.jpwb-workspace-tombstones.json';
	const OUTPUT_FILE = 'process-output/captures/earlier/stdout.txt';
	const PURGED_WORK = 'purged-notes.txt';
	const PURGED_OUTPUT = 'captures/earlier/discarded.txt';

	it.each([false, true] as const)(
		'copies the same Undertaking process-output and purge records beside their live folders (modern inventory: %s)',
		(modern) => {
			const f = setupCustody();
			const workspace = workspaceDirectoryOf(f.record, UNDERTAKING_ID);
			const output = processOutputDirectoryOf(workspace);
			const tombstones = [workspace, output].map((folder) => basename(folder) + TOMBSTONE_EXT);
			const inputs = [OUTPUT_FILE, ...tombstones];
			const recordPaths = tombstones.map((name) => join(dirname(workspace), name));
			const capture = join(output, 'captures', 'earlier', 'stdout.txt');
			mkdirSync(dirname(join(f.final, OUTPUT_FILE)), { recursive: true });
			writeFileSync(join(f.final, OUTPUT_FILE), 'recorded synthetic output\r\n');
			writeFileSync(join(f.final, tombstones[0]!), JSON.stringify({ [PURGED_WORK]: { byteSize: 25 } }));
			writeFileSync(join(f.final, tombstones[1]!), JSON.stringify({ [PURGED_OUTPUT]: { byteSize: 9 } }));
			f.checks.archived.processOutput.present = true;
			f.checks.archived.tombstones.push(...tombstones);
			const inventory = [...MATERIAL, ...inputs].sort().map((path) => ({
				path,
				sha256: sha256(join(f.final, path))
			}));
			writeFileSync(join(f.final, 'checks.json'), JSON.stringify({
				...f.checks,
				...(modern ? { archivedFiles: inventory } : {})
			}));
			const original = f.predecessorEvidence();

			expect(liveExecStore(f.prepare, f.host)).toBe(f.record);
			const receipt = JSON.parse(readFileSync(f.receipt, 'utf8')) as { files: unknown[] };
			for (const [index, name] of inputs.entries()) {
				const source = sha256(join(f.final, name));
				expect.soft(receipt.files).toContainEqual({
					path: name,
					sha256: source,
					verification: modern ? 'recorded' : 'measured'
				});
				const inherited = join(f.inherited, name);
				const current = [capture, ...recordPaths][index]!;
				expect.soft(existsSync(inherited), name).toBe(true);
				expect.soft(existsSync(current), name).toBe(true);
				if (existsSync(inherited)) expect.soft(sha256(inherited)).toBe(source);
				if (existsSync(current)) expect.soft(sha256(current)).toBe(source);
			}
			expect(existsSync(join(workspace, PURGED_WORK))).toBe(false);
			expect(existsSync(join(output, PURGED_OUTPUT))).toBe(false);
			expect(tombstones.some((name) => existsSync(join(f.current, name)))).toBe(false);
			if (!existsSync(capture)) return;

			// New captures and purge records belong to the writable copy; the sealed copy must hold the earlier bytes.
			writeFileSync(join(output, 'captures', 'earlier', 'later.txt'), 'later synthetic capture');
			writeFileSync(recordPaths[1]!, JSON.stringify({ [PURGED_OUTPUT]: { byteSize: 9 }, 'later.txt': { byteSize: 23 } }));
			expect(liveExecStore(f.reuse, f.host)).toBe(f.record);
			expect(f.predecessorEvidence()).toEqual(original);
			for (const name of inputs) expect(sha256(join(f.inherited, name))).toBe(sha256(join(f.final, name)));
		}
	);

	it.each(['another Undertaking', 'a duplicate name', 'an absent canonical file'] as const)(
		'refuses an archive purge record naming %s before copying',
		(problem) => {
			const f = setupCustody();
			const workspace = workspaceDirectoryOf(f.record, UNDERTAKING_ID);
			const canonical = basename(workspace) + TOMBSTONE_EXT;
			const named = problem === 'another Undertaking' ? 'another-undertaking' + TOMBSTONE_EXT : canonical;
			f.checks.archived.tombstones.push(named);
			if (problem === 'a duplicate name') f.checks.archived.tombstones.push(named);
			if (problem !== 'an absent canonical file') writeFileSync(join(f.final, named), '{}');
			writeFileSync(join(f.final, 'checks.json'), JSON.stringify(f.checks));
			const original = f.predecessorEvidence();

			expect.soft(thrownBy(f.prepare, f.host)).toMatch(/06-final .*purge record/i);
			expect.soft(readdirSync(f.current)).toEqual([]);
			expect(f.predecessorEvidence()).toEqual(original);
		}
	);


	it.each(['inherited', 'working'] as const)(
		'refuses reuse when the %s copy has lost an archive-listed purge record',
		(copy) => {
			const f = setupCustody();
			const workspace = workspaceDirectoryOf(f.record, UNDERTAKING_ID);
			const name = basename(workspace) + TOMBSTONE_EXT;
			const source = join(f.final, name);
			writeFileSync(source, JSON.stringify({ [PURGED_WORK]: { byteSize: 25 } }));
			f.checks.archived.tombstones.push(name);
			writeFileSync(join(f.final, 'checks.json'), JSON.stringify(f.checks));
			const original = sha256(source);
			expect(liveExecStore(f.prepare, f.host)).toBe(f.record);

			const target = join(copy === 'inherited' ? f.inherited : dirname(workspace), name);
			if (existsSync(target)) unlinkSync(target);

			expect(thrownBy(f.reuse, f.host)).toMatch(new RegExp(copy + ' purge record.*is absent', 'i'));
			expect(sha256(source)).toBe(original);
		}
	);
	it('refuses a linked process-output root before copying any writable material', () => {
		const f = setupCustody();
		f.checks.archived.processOutput.present = true;
		writeFileSync(join(f.final, 'checks.json'), JSON.stringify(f.checks));
		symlinkSync(join(f.final, 'workspace'), join(f.final, 'process-output'), 'junction');
		const original = f.predecessorEvidence();

		expect.soft(thrownBy(f.prepare, f.host)).toMatch(/archival material process-output is not a regular file or ordinary directory/i);
		expect.soft(readdirSync(f.current)).toEqual([]);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('publishes the final receipt after copying and verifying the inherited boundary', () => {
		const path = fileURLToPath(new URL('../scripts/phase7/continuation-custody.ts', import.meta.url));
		const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
		const preparation = source.statements.find(
			(node) => ts.isFunctionDeclaration(node) && node.name?.text === 'prepareContinuation'
		);
		if (!preparation) throw new Error('continuation preparation is absent');
		const calls: ts.CallExpression[] = [];
		const visit = (node: ts.Node): void => {
			if (ts.isCallExpression(node)) calls.push(node);
			ts.forEachChild(node, visit);
		};
		visit(preparation);
		const named = (name: string) => calls.filter((call) => call.expression.getText(source) === name);
		const copies = named('copyVerifiedFile');
		const verification = named('verifyInheritedBoundary');
		const publication = named('renameSync').filter(
			(call) => call.arguments[1]?.getText(source) === 'join(lane, CONTINUATION_RECEIPT)'
		);

		expect(copies.length).toBeGreaterThan(0);
		expect(verification).toHaveLength(1);
		expect(publication).toHaveLength(1);
		expect(Math.max(...copies.map(({ end }) => end))).toBeLessThan(verification[0]!.getStart(source));
		expect(verification[0]!.end).toBeLessThan(publication[0]!.getStart(source));
	});

	it('hands the genuinely prepared path to a worker retaining the preparation selector without recopying', () => {
		const f = setupCustody();
		expect(liveExecStore(f.prepare, f.host)).toBe(f.record);
		const receipt = sha256(f.receipt);
		const inherited = sha256(join(f.inherited, WORKSPACE_FILE));
		const working = f.liveMaterial[2]!;
		writeFileSync(working, 'synthetic working change after preparation\n');

		expect(liveExecStore({ ...f.prepare, TEST_WORKER_INDEX: '0' }, f.host)).toBe(f.record);
		expect(readFileSync(working, 'utf8')).toBe('synthetic working change after preparation\n');
		expect(sha256(f.receipt)).toBe(receipt);
		expect(sha256(join(f.inherited, WORKSPACE_FILE))).toBe(inherited);
	});

	it('reads boot identities, inherited exchange IDs and the reviewer count from a genuinely prepared boundary', () => {
		const f = setupCustody();
		const archiveRecord = join(f.final, RECORD_STORE);
		const driver = createSqliteDriver(archiveRecord);
		const reviewerId = 'mex_fixture_01_reviewer';
		const executorId = 'mex_fixture_02_executor';
		try {
			const exchanges = [[reviewerId, 'ASSURANCE'], [executorId, 'EXECUTION']] as const;
			for (const [id, plane] of exchanges) {
				const state = { plane, disposition: 'NO_RESPONSE' };
				recordFixtureObject(
					driver,
					id,
					'MODEL_EXCHANGE',
					'ModelExchange',
					'evt_' + id,
					'ModelExchangeRecorded',
					state,
					state
				);
			}
			driver.exec('PRAGMA journal_mode = DELETE');
		} finally {
			driver.close();
		}
		const descriptor = f.checks.archived.stores.find(({ name }) => name === RECORD_STORE)!;
		descriptor.bytes = statSync(archiveRecord).size;
		descriptor.sha256 = sha256(archiveRecord);
		writeFileSync(join(f.final, 'checks.json'), JSON.stringify(f.checks));

		expect(liveExecStore(f.prepare, f.host)).toBe(f.record);
		// The existing fixture dump lists zero exchanges. The stored rows are the boot boundary.
		expect(readVerifiedContinuationBoot(f.current)).toEqual({
			predecessorId: basename(f.predecessor),
			pwaId: PWA_ID,
			undertakingId: UNDERTAKING_ID,
			inheritedExchangeIds: [reviewerId, executorId],
			inheritedReviewerCalls: 1
		});
	});

	function bootContinuedPaidHalfB(f: ReturnType<typeof setupCustody>, mode: 'prepare' | 'reuse') {
		// The pinned successful readiness replies from phase7-live-spec.test.ts.
		const replies: Record<string, string> = {
			'--version': 'devin 3000.11.234 (92c83011d113)\n',
			'models list': 'GLM-5.3 Flash Max   glm-5-3-flash-max\nGLM-5.3 Flash High   glm-5-3-flash-high\nGPT 5   gpt-5\n'
		};
		return bootOf({
			paid: true,
			env: {
				...f[mode],
				[PHASE7_PAID_VARIABLE]: '1',
				[PHASE7_HALF_VARIABLE]: 'B',
				[PHASE7_PRIOR_CALLS_VARIABLE]: '3',
				JPWB_EXECUTOR: 'pi',
				JPWB_EXECUTOR_MODEL: 'openai-codex/gpt-5.6-sol',
				JPWB_ASSURANCE_TOOL: 'devin',
				[REVIEWER_MODEL_VARIABLE.devin]: 'glm-5-3-flash-high'
			},
			serverEnv: {
				RPH_DEMO_MODE: 'server',
				JPWB_HARNESS: '1',
				JPWB_SEED: 'empty',
				JPWB_DEMO_DB: f.record,
				JPWB_HISTORIAN_CALL_MS: '600000'
			},
			store: f.record,
			run: async (program, args) => {
				const stdout = replies[args.join(' ')];
				if (program !== 'devin' || stdout === undefined)
					throw new Error('unexpected readiness fixture call');
				return { exitCode: 0, stdout, stderr: '', error: null };
			}
		});
	}

	it('refuses strict worker boot on a sealed raw copy until explicit runner reuse prepares N7', async () => {
		const f = setupCustody('legacy');
		const original = f.predecessorEvidence();
		prepareContinuation(f.current, f.predecessor);
		expect(() => reuseContinuation(f.current)).not.toThrow();
		expect(readVerifiedContinuationBoot(f.current)).toMatchObject({
			pwaId: SEED_PWA,
			undertakingId: UNDERTAKING_ID
		});

		const sealedRecord = join(f.inherited, RECORD_STORE);
		const sealed = readNativeRecord(sealedRecord);
		const historian = sealed.objects.find(({ id }) => id === HISTORIAN);
		if (!historian) throw new Error('The inherited Historian policy is missing');
		expect(historian.state).toMatchObject({ status: 'ACTIVE', applicability: NARROW_APPLICABILITY });
		expect(readNativeRecord(f.record)).toEqual(sealed);
		const laneFiles = () => readdirSync(join(f.current, 'lane'), { recursive: true }).sort();
		const laneBefore = laneFiles();
		const inheritedFiles = [
			...f.baselineFiles().map(({ path }) => join(f.inherited, path)),
			join(f.inherited, 'checks.json'),
			join(f.inherited, 'introspect.json')
		];
		const custodyPaths = [f.receipt, ...inheritedFiles];
		const custodyHashes = custodyPaths.map(sha256);
		const rawHashes = f.liveMaterial.map(sha256);

		const refused = await bootContinuedPaidHalfB(f, 'reuse');
		expect(refused.refusals).toEqual([
			"the continued run's inherited boundary could not be verified: " +
			'Error: continued boot N7 preparation is missing before launch'
		]);
		expect(refused.record.refusals).toEqual(refused.refusals);
		expect(refused.record.continuation).toBeUndefined();
		expect(laneFiles()).toEqual(laneBefore);
		expect(readNativeRecord(f.record)).toEqual(sealed);
		expect(f.liveMaterial.map(sha256)).toEqual(rawHashes);
		expect(custodyPaths.map(sha256)).toEqual(custodyHashes);
		expect(f.predecessorEvidence()).toEqual(original);

		expect(liveExecStore(f.reuse, f.host)).toBe(f.record);
		const prepared = readNativeRecord(f.record);
		expect(prepared.events.slice(0, sealed.events.length)).toEqual(sealed.events);
		expect(prepared.events.slice(sealed.events.length).map(({ eventType }) => eventType)).toEqual([
			'DecisionProposed', 'DecisionEffective', 'AssurancePolicyEdited', 'ContextAssemblyPolicyCreated'
		]);
		const preparedHashes = f.liveMaterial.map(sha256);
		const boot = await bootContinuedPaidHalfB(f, 'reuse');
		expect(boot.refusals).toEqual([]);
		expect(boot.record.continuation).toMatchObject({
			pwaId: SEED_PWA,
			undertakingId: UNDERTAKING_ID,
			policyRevision: { policyId: HISTORIAN, revision: historian.revision + 1 },
			inheritedEventCutoff: { eventCount: sealed.events.length, lastEventId: sealed.events.at(-1)?.eventId }
		});
		expect(laneFiles()).toEqual(laneBefore);
		expect(readNativeRecord(f.record)).toEqual(prepared);
		expect(f.liveMaterial.map(sha256)).toEqual(preparedHashes);
		expect(custodyPaths.map(sha256)).toEqual(custodyHashes);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('records the continued preparation’s Historian revision in the boot record and its lane file', async () => {
		const f = setupCustody('legacy');
		const original = f.predecessorEvidence();
		expect(liveExecStore(f.prepare, f.host)).toBe(f.record);
		const sealedPath = join(f.inherited, RECORD_STORE);
		const inherited = readNativeRecord(sealedPath);
		const historian = inherited.objects.find(({ id }) => id === HISTORIAN);
		if (!historian) throw new Error('The sealed predecessor is missing the Historian policy');
		expect(historian.state).toMatchObject({ status: 'ACTIVE', applicability: NARROW_APPLICABILITY });

		const boot = await bootContinuedPaidHalfB(f, 'prepare');
		expect(boot.refusals).toEqual([]);
		expect(boot.record.continuation).toMatchObject({
			predecessorId: basename(f.predecessor),
			pwaId: SEED_PWA,
			undertakingId: UNDERTAKING_ID
		});
		const lane = openLane(f.current);
		writeOnce(lane.boot, boot.record);
		const persisted = JSON.parse(readFileSync(lane.boot, 'utf8')) as typeof boot.record;
		expect(persisted).toEqual(boot.record);
		expect(sha256(sealedPath)).toBe(original[join(f.final, RECORD_STORE)]);
		expect(f.predecessorEvidence()).toEqual(original);

		const expected = { policyId: HISTORIAN, revision: historian.revision + 1 };
		expect(
			[boot.record.continuation?.policyRevision, persisted.continuation?.policyRevision],
			'preparation revision in the returned boot record and lane/boot.json'
		).toEqual([expected, expected]);

		const current = readNativeRecord(f.record);
		expect(current.events.slice(0, inherited.events.length)).toEqual(inherited.events);
		const edits = current.events.slice(inherited.events.length).filter(({ aggregateId, eventType }) =>
			aggregateId === HISTORIAN && eventType === 'AssurancePolicyEdited'
		);
		expect(edits.map(({ aggregateRevision }) => aggregateRevision)).toEqual([expected.revision]);
	});

	it('retains the original boot witness when a later native cycle restores the same active policy', async () => {
		const f = setupCustody('legacy');
		const original = f.predecessorEvidence();
		expect(liveExecStore(f.prepare, f.host)).toBe(f.record);
		const seal = join(f.inherited, RECORD_STORE);
		const inherited = readNativeRecord(seal);
		const prepared = readNativeRecord(f.record);
		const originalEdit = prepared.events.slice(inherited.events.length).find(({ aggregateId, eventType }) =>
			aggregateId === HISTORIAN && eventType === 'AssurancePolicyEdited'
		);
		const policyAtPreparation = prepared.objects.find(({ id }) => id === HISTORIAN);
		const lastPreparedEvent = prepared.events.at(-1);
		if (!originalEdit || !policyAtPreparation || !lastPreparedEvent)
			throw new Error('The selector did not commit the native Historian preparation');
		expect(policyAtPreparation.revision).toBe(originalEdit.aggregateRevision);

		const owner = standaloneAuthenticator().authenticate(SESSION_CREDENTIAL);
		if (!owner.ok) throw new Error('The native professional could not authenticate');
		const later = new Date(Date.parse(lastPreparedEvent.occurredAt) + 60_000).toISOString();
		withNativeFixtureRecord(f.record, owner.principal, 'later-native-historian-cycle', (record, send) => {
			send('SuspendAssurancePolicy', 'ASSURANCE_POLICY', HISTORIAN, { policyId: HISTORIAN });
			expect(record.loadObject(HISTORIAN)?.state).toMatchObject({ status: 'SUSPENDED' });
			send('ActivateAssurancePolicy', 'ASSURANCE_POLICY', HISTORIAN, { policyId: HISTORIAN });
		}, later);
		const subsequent = readNativeRecord(f.record);
		const policyNow = subsequent.objects.find(({ id }) => id === HISTORIAN);
		expect(policyNow).toMatchObject({
			revision: originalEdit.aggregateRevision + 2,
			semanticVersion: policyAtPreparation.semanticVersion,
			state: {
				status: 'ACTIVE',
				applicability: policyAtPreparation.state.applicability,
				version: policyAtPreparation.state.version
			}
		});
		expect(subsequent.events.slice(0, prepared.events.length)).toEqual(prepared.events);
		expect(subsequent.events.slice(prepared.events.length)).toMatchObject([
			{ eventType: 'AssurancePolicySuspended', aggregateId: HISTORIAN, occurredAt: later },
			{ eventType: 'AssurancePolicyActivated', aggregateId: HISTORIAN, occurredAt: later }
		]);

		const boot = await bootContinuedPaidHalfB(f, 'reuse');
		expect(boot.refusals).toEqual([]);
		const lane = openLane(f.current);
		writeOnce(lane.boot, boot.record);
		const persisted = JSON.parse(readFileSync(lane.boot, 'utf8')) as typeof boot.record;
		const historical = { policyId: HISTORIAN, revision: originalEdit.aggregateRevision };
		expect(boot.record.continuation?.policyRevision).toEqual(historical);
		expect(persisted.continuation?.policyRevision).toEqual(historical);
		expect(readNativeRecord(f.record)).toEqual(subsequent);
		expect(sha256(seal)).toBe(original[join(f.final, RECORD_STORE)]);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('refuses continued launch after an authenticated later Historian suspension', () => {
		const f = setupCustody('legacy');
		const original = f.predecessorEvidence();
		expect(liveExecStore(f.prepare, f.host)).toBe(f.record);
		const prepared = readNativeRecord(f.record);
		const historian = prepared.objects.find(({ id }) => id === HISTORIAN);
		const last = prepared.events.at(-1);
		if (!historian || !last) throw new Error('The native preparation is missing');
		expect(historian.state.status).toBe('ACTIVE');
		const later = new Date(Date.parse(last.occurredAt) + 60_000).toISOString();
		const key = 'later-native-historian-suspension';
		const engine = createEngine({
			ontology,
			authenticate: standaloneAuthenticator(),
			now: () => later,
			store: new SqliteStorageAdapter({ filename: f.record, now: () => later })
		});
		try {
			const result = engine.as(SESSION_CREDENTIAL).dispatch({
				commandId: key,
				commandType: 'SuspendAssurancePolicy',
				commandSchemaVersion: 1,
				targetAggregateType: 'ASSURANCE_POLICY',
				targetAggregateId: HISTORIAN,
				issuedAt: later,
				correlationId: key,
				idempotencyKey: key,
				payload: { policyId: HISTORIAN }
			});
			expect(result.status, result.error?.message).toBe('ACCEPTED');
		} finally {
			engine.close();
		}
		const suspended = readNativeRecord(f.record);
		expect(suspended.events).toEqual([...prepared.events, expect.objectContaining({
			eventType: 'AssurancePolicySuspended',
			aggregateId: HISTORIAN,
			commandId: key,
			occurredAt: later,
			actor: expect.objectContaining({ actorType: 'HUMAN', actorId: 'local-professional' })
		})]);
		expect(suspended.objects.find(({ id }) => id === HISTORIAN)).toMatchObject({
			revision: historian.revision + 1,
			semanticVersion: historian.semanticVersion,
			state: {
				status: 'SUSPENDED',
				applicability: historian.state.applicability,
				version: historian.state.version
			}
		});
		const working = [f.record, join(f.current, CONTENT_STORE), f.receipt].map(sha256);
		const expected = 'continued boot N7 preparation refused: the working record must hold ACTIVE pol_historical_consistency';
		expect(thrownBy(f.reuse, f.host)).toBe(expected);
		expect(() => readVerifiedContinuationBoot(f.current, 'prepared')).toThrow(new Error(expected));
		expect(readNativeRecord(f.record)).toEqual(suspended);
		expect([f.record, join(f.current, CONTENT_STORE), f.receipt].map(sha256)).toEqual(working);
		for (const entry of f.baselineFiles())
			expect(sha256(join(f.inherited, entry.path)), entry.path).toBe(entry.sha256);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('refuses current active Historian applicability drift despite the intact native boot witness', () => {
		const f = setupCustody('legacy');
		const original = f.predecessorEvidence();
		expect(liveExecStore(f.prepare, f.host)).toBe(f.record);
		const prepared = readNativeRecord(f.record);
		const historian = prepared.objects.find(({ id }) => id === HISTORIAN);
		const last = prepared.events.at(-1);
		if (!historian || !last) throw new Error('The native preparation is missing');
		expect(historian.state.status).toBe('ACTIVE');
		expect(historian.state.applicability).not.toEqual(NARROW_APPLICABILITY);
		expect(readVerifiedContinuationBoot(f.current, 'prepared')?.policyRevision).toEqual({
			policyId: HISTORIAN,
			revision: historian.revision
		});

		const later = new Date(Date.parse(last.occurredAt) + 60_000).toISOString();
		const key = 'later-active-historian-applicability-edit';
		const engine = createEngine({
			ontology,
			authenticate: standaloneAuthenticator(),
			now: () => later,
			store: new SqliteStorageAdapter({ filename: f.record, now: () => later })
		});
		try {
			const result = engine.as(SESSION_CREDENTIAL).dispatch({
				commandId: key,
				commandType: 'EditAssurancePolicy',
				commandSchemaVersion: 1,
				targetAggregateType: 'ASSURANCE_POLICY',
				targetAggregateId: HISTORIAN,
				expectedRevision: historian.revision,
				issuedAt: later,
				correlationId: key,
				idempotencyKey: key,
				payload: { policyId: HISTORIAN, applicability: NARROW_APPLICABILITY }
			});
			expect(result.status, result.error?.message).toBe('ACCEPTED');
		} finally {
			engine.close();
		}

		const edited = readNativeRecord(f.record);
		const laterRevision = historian.revision + 1;
		expect(edited.events).toEqual([...prepared.events, expect.objectContaining({
			eventType: 'AssurancePolicyEdited',
			aggregateId: HISTORIAN,
			aggregateRevision: laterRevision,
			commandId: key,
			occurredAt: later,
			actor: expect.objectContaining({ actorType: 'HUMAN', actorId: 'local-professional' })
		})]);
		expect(edited.objects.find(({ id }) => id === HISTORIAN)).toMatchObject({
			revision: laterRevision,
			semanticVersion: historian.semanticVersion,
			state: {
				status: 'ACTIVE',
				applicability: NARROW_APPLICABILITY,
				version: historian.state.version
			}
		});
		expect(edited.versions.filter(({ id, revision }) => id !== HISTORIAN || revision !== laterRevision))
			.toEqual(prepared.versions);
		expect(edited.receipts.filter(({ command_id }) => command_id !== key)).toEqual(prepared.receipts);
		expect(edited.outbox.slice(0, prepared.outbox.length)).toEqual(prepared.outbox);

		const workingPaths = [f.record, join(f.current, CONTENT_STORE), f.receipt];
		const workingHashes = workingPaths.map(sha256);
		const expected = 'continued boot N7 preparation refused: ' +
			'the working pol_historical_consistency is not ready at or after its verified preparation revision';
		expect(thrownBy(f.reuse, f.host)).toBe(expected);
		expect(() => readVerifiedContinuationBoot(f.current, 'prepared')).toThrow(new Error(expected));
		expect(readNativeRecord(f.record)).toEqual(edited);
		expect(workingPaths.map(sha256)).toEqual(workingHashes);
		for (const entry of f.baselineFiles())
			expect(sha256(join(f.inherited, entry.path)), entry.path).toBe(entry.sha256);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it.each(['prepare', 'reuse'] as const)(
		'boots continued paid half B via the %s selector without an author model or allowance',
		async (mode) => {
			const f = setupCustody();
			expect(liveExecStore(f.prepare, f.host)).toBe(f.record);
			const current = createSqliteDriver(f.record);
			try {
				const lateExchange = { plane: 'ASSURANCE', disposition: 'NO_RESPONSE' };
				recordFixtureObject(
					current,
					'mex_fixture_after_capture',
					'MODEL_EXCHANGE',
					'ModelExchange',
					'evt_fixture_after_capture',
					'ModelExchangeRecorded',
					lateExchange,
					lateExchange
				);
			} finally {
				current.close();
			}

			const boot = await bootContinuedPaidHalfB(f, mode);
			expect(boot.refusals).toEqual([]);
			expect(boot.record).toMatchObject({
				mode: 'paid',
				half: 'B',
				authorModel: null,
				overlay: { [AUTHORING_REVIEW_ALLOWANCE_VARIABLE]: null },
				readiness: { modelsList: { listed: true } },
				priorReviewerCalls: 3
			});
			const sealed = readNativeRecord(join(f.inherited, RECORD_STORE));
			const historian = sealed.objects.find(({ id }) => id === HISTORIAN);
			if (!historian) throw new Error('The sealed predecessor is missing the Historian policy');
			expect(boot.record.continuation).toEqual({
				predecessorId: basename(f.predecessor),
				pwaId: PWA_ID,
				undertakingId: UNDERTAKING_ID,
				inheritedExchangeIds: [],
				inheritedReviewerCalls: 0,
				inheritedEventCutoff: {
					eventCount: sealed.events.length,
					lastEventId: sealed.events.at(-1)!.eventId
				},
				policyRevision: { policyId: HISTORIAN, revision: historian.revision }
			});
		}
	);

	it('refuses continued paid half B boot with only an unpublished receipt', async () => {
		const f = setupCustody();
		expect(liveExecStore(f.prepare, f.host)).toBe(f.record);
		const unpublished = f.receipt + '.partial';
		renameSync(f.receipt, unpublished);
		const receipt = sha256(unpublished);

		const boot = await bootContinuedPaidHalfB(f, 'prepare');
		expect(boot.refusals).toEqual([expect.stringMatching(/inherited boundary.*continues\.json was not published/)]);
		expect(boot.record.continuation).toBeUndefined();
		expect(existsSync(f.receipt)).toBe(false);
		expect(sha256(unpublished)).toBe(receipt);
	});

	it('admits the same folder after a normal WAL write, without recopying the working store or the inherited history', () => {
		const f = setupCustody();
		f.stagePrepared();
		const original = f.predecessorEvidence();
		const baseline = f.baselineFiles();
		const receiptBefore = sha256(f.receipt);
		const record = createSqliteDriver(f.record);
		try {
			const decision = {
				decisionType: 'APPROVAL',
				subjectObjectIds: [UNDERTAKING_ID],
				selectedOption: 'continue',
				rationale: 'Synthetic handoff choice',
				authority: { actorId: 'fixture-person', actorType: 'HUMAN', displayName: 'Fixture person' },
				status: 'PROPOSED'
			};
			recordFixtureObject(
				record,
				'dec_01ARZ3NDEKTSV4RRFFQ69G5F03',
				'DECISION',
				'Decision',
				'evt_fixture_person',
				'DecisionProposed',
				decision,
				decision
			);
		} finally {
			record.close();
		}
		const workingHash = sha256(f.record);
		expect(workingHash, 'fixture has an ordinary working change').not.toBe(
			sha256(join(f.inherited, RECORD_STORE))
		);

		expect(liveExecStore(f.reuse, f.host)).toBe(f.record);
		expect(liveExecStore({ ...f.reuse, TEST_WORKER_INDEX: '0' }, f.host)).toBe(f.record);
		expect(sha256(f.record)).toBe(workingHash);
		expect(sha256(f.receipt)).toBe(receiptBefore);
		for (const entry of baseline)
			expect(sha256(join(f.inherited, entry.path)), entry.path).toBe(entry.sha256);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('refuses a prepared folder whose current lane boot already exists', () => {
		const f = setupCustody();
		f.stagePrepared();
		const boot = join(f.current, 'lane', 'boot.json');
		writeFileSync(boot, JSON.stringify({ startedAt: AT, mode: 'dry' }));
		const before = sha256(boot);

		expect(thrownBy(f.reuse, f.host)).toMatch(/boot\.json/i);
		expect(sha256(boot)).toBe(before);
	});

	it.each([
		['missing continuation receipt', /continues\.json|receipt|manifest/i],
		['unsupported receipt version', /version/i],
		['missing inherited file', /00-inherited|inherited|workbench-notes\.md/i],
		['changed inherited file', /00-inherited|inherited|workbench-notes\.md/i]
	] as const)('refuses a prepared folder with %s', (problem, expected) => {
		const f = setupCustody();
		f.stagePrepared();
		if (problem === 'missing continuation receipt') {
			unlinkSync(f.receipt);
		} else if (problem === 'unsupported receipt version') {
			writeFileSync(
				f.receipt,
				JSON.stringify({ ...JSON.parse(readFileSync(f.receipt, 'utf8')), version: 2 })
			);
		} else if (problem === 'missing inherited file') {
			unlinkSync(join(f.inherited, WORKSPACE_FILE));
		} else {
			writeFileSync(join(f.inherited, WORKSPACE_FILE), 'Different synthetic checkpoint bytes');
		}
		const original = f.predecessorEvidence();

		expect(thrownBy(f.reuse, f.host)).toMatch(expected);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	function expectReceiptOnlyFileRefusal(
		expected: string,
		editFiles: (files: ContinuationReceipt['files']) => ContinuationReceipt['files']
	): void {
		const f = setupCustody();
		f.stagePrepared();
		const receipt = JSON.parse(readFileSync(f.receipt, 'utf8')) as ContinuationReceipt;
		const checksFile = join(f.inherited, 'checks.json');
		const checksDigest = sha256(checksFile);
		const original = f.predecessorEvidence();
		expect(receipt.files).toEqual(f.baselineFiles());
		expect(liveExecStore(f.reuse, f.host)).toBe(f.record);

		writeFileSync(f.receipt, JSON.stringify({ ...receipt, files: editFiles(receipt.files) }));

		expect(thrownBy(f.reuse, f.host)).toContain(expected);
		expect(sha256(checksFile)).toBe(checksDigest);
		for (const file of receipt.files)
			expect(sha256(join(f.inherited, file.path)), file.path).toBe(file.sha256);
		expect(f.predecessorEvidence()).toEqual(original);
	}

	it('refuses a prepared folder whose receipt alone lists a nonexistent workspace file', () => {
		const path = 'workspace/receipt-only.md';
		expectReceiptOnlyFileRefusal(`continues.json is missing ${path}`, (files) => [
			...files,
			{ path, sha256: '0'.repeat(64), verification: 'measured' }
		]);
	});

	it('refuses a prepared folder whose receipt alone records a different workspace file digest', () => {
		expectReceiptOnlyFileRefusal(`continues.json SHA-256 differs for ${WORKSPACE_FILE}`, (files) =>
			files.map((file) =>
				file.path === WORKSPACE_FILE ? { ...file, sha256: '0'.repeat(64) } : file
			)
		);
	});

	it('refuses an independently created writable store in place of the same continuation', () => {
		const f = setupCustody();
		f.stagePrepared();
		const other = join(dirname(f.predecessor), 'different-run');
		mkdirSync(other);
		writeSyntheticStores(other, 'evt_different_run');
		cpSync(join(other, RECORD_STORE), f.record);
		const workingHash = sha256(f.record);

		expect(thrownBy(f.reuse, f.host)).toMatch(
			/lineage|provenance|predecessor|working (copy|store)|current (copy|store)|record history/i
		);
		expect(sha256(f.record)).toBe(workingHash);
	});

	const CONTENT = {
		tenantPrefix: 'fixture-scope',
		bytes: 'Inherited synthetic artifact',
		mediaType: 'text/plain',
		purgeability: 'PURGEABLE_AT_EXPIRY'
	} as const;
	const CONTENT_NAME = 'fixture-inherited-name';

	async function stagePreparedWithContent(f: ReturnType<typeof setupCustody>) {
		const archivePath = join(f.final, CONTENT_STORE);
		const driver = createSqliteDriver(archivePath);
		const store = new SqliteArtifactStore({ driver });
		let ref: Awaited<ReturnType<SqliteArtifactStore['put']>>;
		try {
			ref = await store.put(CONTENT);
			expect((await store.bindName(CONTENT_NAME, ref.storageKey)).bound).toBe(true);
			driver.exec('PRAGMA journal_mode = DELETE');
		} finally {
			store.close();
		}
		const descriptor = f.checks.archived.stores.find((entry) => entry.name === CONTENT_STORE)!;
		descriptor.bytes = statSync(archivePath).size;
		descriptor.sha256 = sha256(archivePath);
		writeFileSync(join(f.final, 'checks.json'), JSON.stringify(f.checks));
		f.stagePrepared();
		return ref;
	}

	it.each([
		['content record', false],
		['content name', true]
	] as const)('refuses a working content store missing the inherited %s', async (missing, copyRecord) => {
		const f = setupCustody();
		const ref = await stagePreparedWithContent(f);
		const original = f.predecessorEvidence();
		const baseline = f.baselineFiles();
		const other = join(dirname(f.current), 'separate-content.sqlite');
		const alternative = new SqliteArtifactStore({ filename: other });
		try {
			if (copyRecord) expect(await alternative.put(CONTENT)).toEqual(ref);
		} finally {
			alternative.close();
		}
		const current = join(f.current, CONTENT_STORE);
		cpSync(other, current);
		const workingHash = sha256(current);

		expect(thrownBy(f.reuse, f.host)).toContain('inherited ' + missing);
		expect(sha256(current)).toBe(workingHash);
		expect(f.predecessorEvidence()).toEqual(original);
		for (const entry of baseline)
			expect(sha256(join(f.inherited, entry.path)), entry.path).toBe(entry.sha256);
	});

	it('refuses changed media type with the same inherited content key, bytes and name', async () => {
		const f = setupCustody();
		const ref = await stagePreparedWithContent(f);
		const original = f.predecessorEvidence();
		const inherited = sha256(join(f.inherited, CONTENT_STORE));
		const alternativePath = join(dirname(f.current), 'changed-content-metadata.sqlite');
		const alternative = new SqliteArtifactStore({ filename: alternativePath });
		try {
			const mediaType = 'application/octet-stream';
			expect(await alternative.put({ ...CONTENT, mediaType })).toEqual(ref);
			expect(await alternative.stat(ref.storageKey)).toMatchObject({ mediaType });
			expect(await alternative.get(ref.storageKey)).toBe(CONTENT.bytes);
			expect((await alternative.bindName(CONTENT_NAME, ref.storageKey)).bound).toBe(true);
			expect(await alternative.resolveName(CONTENT_NAME)).toEqual(ref);
		} finally {
			alternative.close();
		}
		const working = join(f.current, CONTENT_STORE);
		cpSync(alternativePath, working);
		const workingHash = sha256(working);

		expect(thrownBy(f.reuse, f.host)).toContain('missing an inherited content record');
		expect(sha256(working)).toBe(workingHash);
		expect(sha256(join(f.inherited, CONTENT_STORE))).toBe(inherited);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('admits later working content additions, a lawful purge and restoration of the same bytes', async () => {
		const f = setupCustody();
		const ref = await stagePreparedWithContent(f);
		const content = join(f.current, CONTENT_STORE);
		const working = new SqliteArtifactStore({ filename: content });
		try {
			const added = await working.put({ ...CONTENT, bytes: 'New synthetic artifact' });
			expect((await working.bindName('fixture-later-name', added.storageKey)).bound).toBe(true);
			expect((await working.purge(ref.storageKey)).purged).toBe(true);
			expect(await working.get(ref.storageKey)).toBeUndefined();
			expect(await working.resolveName(CONTENT_NAME)).toEqual(ref);
		} finally {
			working.close();
		}
		const postPurge = sha256(content);
		expect(postPurge).not.toBe(sha256(join(f.inherited, CONTENT_STORE)));
		expect(liveExecStore(f.reuse, f.host)).toBe(f.record);
		expect(sha256(content)).toBe(postPurge);

		const restored = new SqliteArtifactStore({ filename: content });
		try {
			expect(await restored.put(CONTENT)).toEqual(ref);
		} finally {
			restored.close();
		}
		const postRestore = sha256(content);
		expect(liveExecStore(f.reuse, f.host)).toBe(f.record);
		expect(sha256(content)).toBe(postRestore);
	});

	it('admits distinct continuation stores whose exact file identities round to the same number', () => {
		const f = setupCustody();
		f.stagePrepared();
		const inheritedRecord = join(f.inherited, RECORD_STORE);
		const inheritedInode = 2n ** 54n;
		const workingInode = inheritedInode + 1n;
		expect(Number(inheritedInode)).toBe(Number(workingInode));
		const actualLstat = fs.lstatSync;
		// Keep every actual stat property except the two file identities under test.
		const lstat = vi.spyOn(fs, 'lstatSync').mockImplementation((path, options) => {
			const stat = actualLstat(path, options);
			const ino = path === inheritedRecord ? inheritedInode : path === f.record ? workingInode : undefined;
			if (stat && ino !== undefined) {
				Object.assign(stat, options?.bigint ? { dev: 1n, ino } : { dev: 1, ino: Number(ino) });
			}
			return stat;
		});
		syncBuiltinESMExports();
		try {
			expect(liveExecStore(f.reuse, f.host)).toBe(f.record);
		} finally {
			lstat.mockRestore();
			syncBuiltinESMExports();
		}
	});

	it('refuses a working continuation store hard-linked to its inherited archive', () => {
		const f = setupCustody();
		f.stagePrepared();
		const inheritedRecord = join(f.inherited, RECORD_STORE);
		const sealedHash = sha256(inheritedRecord);
		unlinkSync(f.record);
		linkSync(inheritedRecord, f.record);

		expect(thrownBy(f.reuse, f.host)).toContain('the working demo.sqlite shares the inherited archive file');
		expect(sha256(inheritedRecord)).toBe(sealedHash);
	});

	it.each([RECORD_STORE, CONTENT_STORE])(
		'refuses to launch native preparation with a working %s hard-linked to 06-final',
		(store) => {
			const f = setupCustody('legacy');
			const original = f.predecessorEvidence();
			prepareContinuation(f.current, f.predecessor);
			const recordBefore = readNativeRecord(f.record);
			const baseline = f.baselineFiles();
			const working = join(f.current, store);
			const predecessor = join(f.final, store);
			unlinkSync(working);
			linkSync(predecessor, working);
			expect(statSync(working, { bigint: true }).nlink).toBeGreaterThan(1n);

			expect(() => reuseContinuation(f.current)).not.toThrow();
			expect(thrownBy(f.reuse, f.host)).toContain(`the working ${store} has multiple hard links`);

			expect(readNativeRecord(f.record)).toEqual(recordBefore);
			expect(f.predecessorEvidence()).toEqual(original);
			for (const entry of baseline)
				expect(sha256(join(f.inherited, entry.path)), entry.path).toBe(entry.sha256);
		}
	);

	it('refuses a working SQLite journal hard-linked to a file outside the continuation', () => {
		const f = setupCustody('legacy');
		const original = f.predecessorEvidence();
		prepareContinuation(f.current, f.predecessor);
		const sealed = f.baselineFiles();
		const workingPaths = [f.record, join(f.current, CONTENT_STORE), f.receipt];
		const workingHashes = workingPaths.map(sha256);
		const otherRoot = join(dirname(f.current), 'other-store');
		mkdirSync(otherRoot);
		const sentinel = join(otherRoot, 'sentinel');
		// A zero first byte keeps this journal cold so SQLite itself supplies no competing refusal.
		writeFileSync(sentinel, '\0Independent file outside the continuation.\n');
		const sentinelHash = sha256(sentinel);
		const sidecar = `${f.record}-journal`;
		linkSync(sentinel, sidecar);
		expect(statSync(sidecar, { bigint: true }).nlink).toBeGreaterThan(1n);

		const queried = new Set<string>();
		const prepare = DatabaseSync.prototype.prepare;
		const spy = vi.spyOn(DatabaseSync.prototype, 'prepare').mockImplementation(function (
			this: DatabaseSync, sql
		) {
			const database = this.location();
			if (database) queried.add(resolve(database));
			return prepare.call(this, sql);
		});
		let refusal: string;
		try {
			refusal = thrownBy(f.reuse, f.host);
		} finally {
			spy.mockRestore();
		}

		expect(refusal).toBe(`the working ${RECORD_STORE}-journal has multiple hard links`);
		expect([...queried]).toEqual([resolve(f.inherited, RECORD_STORE)]);
		expect(workingPaths.map(sha256)).toEqual(workingHashes);
		expect(sha256(sentinel)).toBe(sentinelHash);
		expect(sha256(sidecar)).toBe(sentinelHash);
		expect(statSync(sidecar, { bigint: true }).nlink).toBeGreaterThan(1n);
		for (const entry of sealed)
			expect(sha256(join(f.inherited, entry.path)), entry.path).toBe(entry.sha256);
		expect(f.predecessorEvidence()).toEqual(original);
	});

	it('refuses a continuation selector without a named Phase 7 run folder and mints nothing', () => {
		for (const env of [{ [SOURCE]: GOOD }, { [RESUME]: '1' }]) {
			const host = fakeHost();
			expect.soft(thrownBy(env, host)).toMatch(/JPWB_LIVE_RUN_DIR/);
			expect.soft(host.minted).toEqual([]);
		}
	});

	it('refuses selecting preparation and reuse at the same time without creating a store', () => {
		const f = setupCustody();

		expect(thrownBy({ ...f.prepare, ...f.reuse }, f.host)).toMatch(
			/both|together|mutually exclusive|conflict/i
		);
		expect(readdirSync(f.current)).toEqual([]);
	});
});
