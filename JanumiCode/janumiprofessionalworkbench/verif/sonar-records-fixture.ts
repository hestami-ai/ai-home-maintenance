/**
 * The records tests' shared fixtures (JAN-SONARCM S4; Design F §6, §9; the build plan's §3): repositories in the real
 * layout, built once per shape and copied for each test; records written the way a sweep writes them; the CONTROL's
 * call and its words, spelled out, never imported; and the fake runner that drives the real runner's `Run.write` for
 * `--first`. One module, which `verif/sonar-records.test.ts` and each area file the build plan's Q2 splits off import
 * (Q2's projection, at Step 7, past 10 minutes for one file).
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { afterAll, expect, vi } from 'vitest';
import { readReport } from '../scripts/monthly-due.js';
import {
	BASELINE_FILE,
	EXPECTED_KIND,
	expectedNotAnalysed,
	foundOf,
	OPERATIONS_PAGE,
	recordFolderName,
	recordJson,
	RECORDS_DIR,
	RUN_SCHEMA,
	SWEEP_SCHEMA,
	type ExpiredItem,
	type FoundEntry,
	type NotAnalysedKind,
	type RecordProvenance,
	type RunFinding,
	type RunResult,
	type RunResults,
	type SweepRecord
} from '../scripts/sonar/baseline.js';
import { controlProblems, heldCount, ReadError, readHistory, renderBaselineFile, renderPageRegion, type FolderRecord } from '../scripts/sonar/baseline-history.js';
import { gitPort, type GitPort } from '../scripts/sonar/census.js';
import { REGISTER_FILE, REGISTER_SCHEMA, type Entry, type Location, type Pinned, type PinnedFolder, type Term } from '../scripts/sonar/exceptions.js';
import { CENSUS_FILE, censusOf, PROPERTIES_FILE, renderCensus } from '../scripts/sonar/scope.js';
import { EXIT, firstSweep, main as sweepMain, type Outcome, type Spawn, type SweepReport, type SweepSeams } from '../scripts/sonar/sweep.js';

const load = createRequire(import.meta.url);
/** runner-core.cjs and the runner, as the tests load them: the runner's own definitions, never re-typed. */
const core = load('../scripts/sonar/runner-core.cjs') as typeof import('../scripts/sonar/runner-core.cjs');
const cli = load('../scripts/sonar/batch-runner.cjs') as typeof import('../scripts/sonar/batch-runner.cjs');

/**
 * The engine the fixture's records are taken under, and the engine seam's default: the matrix's pins, read from the real
 * matrix, so a SonarLint update moves it with them. Fixed at SonarLint 6.3.0's engine, it broke F-34's CONTROL when S1b
 * moved the pins to 6.4.0: that CONTROL finds the engine as the runner would, from the pins (S4, after the merge).
 */
const PINS = core.pinsFromMatrix(JSON.parse(readFileSync(fileURLToPath(new URL('../scripts/toolchain/matrix.json', import.meta.url)), 'utf8')));
export const ENGINE = { extension: PINS.extension, languageServer: PINS.languageServer, sonarjs: PINS.sonarjs, jre: PINS.jre };
export const hash = (c: string): string => c.repeat(64);
export const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');

/** A copy that shares nothing with its source. */
export function copy<T>(v: T): T {
	return structuredClone(v);
}

/** git's environment for a fixture: none of an outer git's variables, which would point it at another repository. */
export const FIXTURE_ENV: NodeJS.ProcessEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));

/** A commit's first 8 hex digits, as a red names it. */
export const short = (c: string): string => c.slice(0, 8);

/**
 * What each test and hook of a file that imports this module may take: 240 s, where the configs' watchdog is 60 s. These
 * tests build git repositories and run the check on them, and on a machine that other sessions fill they take several
 * times what they take alone: on 2026-12-24 two of the Sonar tests ran past 60 s there, one in each of two runs of the
 * gate, and stopped it. The budget is written here, where their time is spent, so that a file split off from them later
 * has it too; the configs' 60 s stays for every other file (REG-F-169, REG-F-556). It stops a test that hangs: no test
 * here relies on it for speed.
 */
vi.setConfig({ testTimeout: 240_000, hookTimeout: 240_000 });

/** Short roots for the real-layout fixtures, so that a record's deepest path stays well inside Windows' path limit. */
export const layoutScratch = mkdtempSync(join(tmpdir(), 'jsr-'));
afterAll(() => rmSync(layoutScratch, { recursive: true, force: true, maxRetries: 5 }));
let layoutRepos = 0;

/**
 * The global configuration the fixtures' own git calls read: an empty file in their scratch folder, with no system
 * configuration (GIT_CONFIG_NOSYSTEM), so that a key the user's global or system file sets (rebase.backend=apply, which
 * stops a rebase in rebase-apply; core.hooksPath; merge.ff=only; commit.template) reaches no fixture, which keeps only
 * what it pins with -c and its own repository's file (git 2.32 or later; Design F's floor is 2.39, F:L558-561). The
 * tooling's own calls are not the fixture's: they read the user's configuration, and Design F reads git the same whatever
 * it holds (F:L897; F-39's tests pin that with a repository's own file).
 *
 * Neither keeps out an attribute file (V13B-1): git reads a user's default one (git/attributes under XDG_CONFIG_HOME,
 * or under .config in the home folder) wherever core.attributesFile is unset, and the system's wherever
 * GIT_ATTR_NOSYSTEM is not set; under a user's '* text=auto', each fixture's first commit stored cycle-6's custody files
 * LF, and every fixture's CONTROL was red. So this empty file is also each fixture repository's own core.attributesFile,
 * set in its own file from its init on, and in a clone's from its clone on, before anything is committed or checked out:
 * the tooling's calls in it read that key too, as they must, since a fixture's status and the tooling's add would
 * otherwise read its files under different lines. The fixtures' own calls set GIT_ATTR_NOSYSTEM as well; the tooling's
 * still read the system's attribute file, which no repository key replaces (Git for Windows's sets diff alone).
 */
export const NO_USER_CONFIG = join(layoutScratch, 'empty.gitconfig');
writeFileSync(NO_USER_CONFIG, '');

/** A fresh path under the fixtures' scratch folder, named `name` and a number of its own. */
export function scratchPath(name: string): string {
	return join(layoutScratch, `${name}${++layoutRepos}`);
}

export const RULES_FILE = 'scripts/sonar/rules.json';
/** The JPWB root's attribute file (Design F §9's NEW item, F:L899-911), which a fixture's code commit copies from the real tree. */
export const ATTRIBUTES_FILE = '.gitattributes';
/** The subject of a fixture's second commit, the code commit (the model's, f8mock.py:493; the build plan's §3, :387). */
export const CODE_COMMIT = 'the code commit: no baseline yet';
/** The operations page a fixture's first commit holds: §9's two markers, each on its own line, with prose outside them (Design F §6.6). */
export const FIXTURE_PAGE = '# ops\n\n## 9\n\nProse the page keeps.\n\n<!-- recorded sweeps: begin -->\n<!-- recorded sweeps: end -->\n';
/** THE MAIN LINE a fixture declares on its operations page (Design F 8.4 §5.1): `remote`'s `branch`, committed locally on `locals`. */
export interface MainLine {
	readonly remote: string;
	readonly branch: string;
	readonly locals: readonly string[];
}
/** The operations page's line that declares `m`, in its one form (Design F 8.4 §5.1), spelled out here, never imported. */
export const mainLineLine = (m: MainLine): string => `- The main line: the branch \`${m.branch}\` on the remote \`${m.remote}\`, committed locally on ${m.locals.map((l) => `\`${l}\``).join(', ')}.`;
/** A fixture's operations page declaring `m`: FIXTURE_PAGE, then the declaration after a blank line. */
export const pageDeclaring = (m: MainLine): string => `${FIXTURE_PAGE}\n${mainLineLine(m)}\n`;
/** The holder tests' main line: origin's trunk, committed locally on trunk; the constructor points its remote-tracking ref at the code commit, which holds no record. */
export const TRUNK: MainLine = { remote: 'origin', branch: 'trunk', locals: ['trunk'] };
/** A fixture's scope: `src/`, with the one tsconfig at its JPWB root. */
export const FIXTURE_PROPERTIES = 'sonar.sources=src\nsonar.exclusions=\nsonar.test.inclusions=**/*.test.ts\nsonar.typescript.tsconfigPaths=tsconfig.json\n';
/** Every rule key a fixture's findings use. */
export const FIXTURE_RULES = ['javascript:S6551', 'javascript:S7', 'secrets:S6290', ...['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', 'S3776', 'S6551'].map((s) => `typescript:${s}`)];
/** The fixture register's pinned folder, `src/`, and the test that pins it, which holds the pin's words. */
export const FIXTURE_PIN: PinnedFolder = { folder: 'src/', pinnedBy: 'verif/src-pin.test.ts', pin: 'An edit to any file of src/ changes this digest' };
/** A register that lists nothing and that S5's form holds valid: every top-level key `registerProblems` requires. */
export const FIXTURE_REGISTER = {
	schema: REGISTER_SCHEMA,
	exceptions: [],
	baselines: [],
	pinnedFolders: [FIXTURE_PIN],
	sharedNames: { derivedFrom: {}, names: [] },
	markerProof: { runs: [], cases: [] }
};
export const CYCLE6 = `${RECORDS_DIR}/cycle-6`;
/** cycle-6's five custody files, as the lead copied them: Windows line endings, which the README beside them pins by hash (Design F §6.8, §9). */
export const CUSTODY: readonly { readonly name: string; readonly what: string; readonly text: string }[] = [
	{ name: 'triage-main.json', what: 'The first sweep, before any fix', text: '{\r\n "a cycle tool": "not a record",\r\n "sweep": "the first"\r\n}\r\n' },
	{ name: 'triage-merged-1.json', what: 'A re-sweep taken during Tier A/B', text: '{\r\n "a cycle tool": "not a record",\r\n "sweep": "a re-sweep"\r\n}\r\n' },
	{ name: 'triage-final.json', what: 'The sweep after Tier C', text: '{\r\n "a cycle tool": "not a record",\r\n "endings": "Windows, pinned by the lead\'s README"\r\n}\r\n' },
	{ name: 'classify-final.txt', what: 'The findings still open after Tier C, classified', text: 'The classification of the open findings\r\nnone in this fixture\r\n' },
	{ name: 'refute-summary.txt', what: "The Tier D checkers' verdicts", text: 'The refused rule families\r\nnone in this fixture\r\n' }
];

/** cycle-6's README, LF: the custody files' table as the real one holds it, each file's SHA-256 in backticks in its last column. */
export function custodyReadme(): string {
	return [
		"# Sonar cycle 6: the lead's record",
		'',
		'These five files keep their Windows line endings, and the hashes below are of these bytes.',
		'',
		'| File | What it is | Tree | Findings | SHA-256 |',
		'| --- | --- | --- | --- | --- |',
		...CUSTODY.map((c) => `| \`${c.name}\` | ${c.what} | \`a318be36\` | | \`${sha256(c.text)}\` |`),
		''
	].join('\n');
}

export const bytesSha256 = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

/** A git call's answer in a fixture, as text. */
export interface FixtureAnswer {
	readonly status: number | null;
	readonly out: string;
	readonly err: string;
}

export interface LayoutOptions {
	/** `core.autocrlf` for the fixture's own git calls; the tooling's own calls never set it. */
	readonly autocrlf?: 'false' | 'true' | 'input';
	/** Where the JPWB root sits below the repository's top; `''` puts it at the top. */
	readonly prefix?: string;
	/** (v2) An existing repository's top, opened as it is: nothing is written or committed (a clone, or folders renamed on disk). */
	readonly at?: string;
	/** (v4) Whether the code commit holds the real tree's attribute file (it does but where a test asks for a tree without it; the code commit is then empty). */
	readonly attrs?: boolean;
	/** (v7) THE MAIN LINE the code commit's operations page declares (Design F 8.4 §5.1), its remote-tracking ref pointed at the code commit. */
	readonly mainLine?: MainLine;
}

/** The real checkout's JPWB root, whose attribute file a fixture's code commit copies. */
const REAL_ROOT = fileURLToPath(new URL('..', import.meta.url));

/**
 * The real tree's attribute file, its bytes as the real JPWB root's work tree holds them when a fixture is made: what
 * the code commit copies (the build plan's §3, :387), so that a change to the real file, a mutant's among them, reaches
 * every fixture made after it. A real tree without the file is refused, never copied as nothing.
 */
function realAttributes(): Buffer {
	const file = join(REAL_ROOT, ATTRIBUTES_FILE);
	if (!existsSync(file)) throw new Error(`the real tree holds no ${ATTRIBUTES_FILE} at its JPWB root for a fixture's code commit to copy`);
	return readFileSync(file);
}

/**
 * A repository in the real layout (the build plan's `jpwbRepo`, version 1: the layout and its first commit). Its JPWB
 * root sits two folders below its top, as the real checkout's does (Design F §9), and git runs there under none of an
 * outer git's variables, every call by one identity at a time of its own, with the fixture's configuration (which the
 * tooling's own calls never get, but for the core.attributesFile its own repository's file names: NO_USER_CONFIG, from
 * version 5). Its first commit, "the lead's cycle-6 record, CR LF bytes", holds the page, a register
 * S5's form holds valid, `.gitignore`, cycle-6's five CR LF custody files with the LF README that pins them, the scope's
 * properties and tsconfig, a fresh census and the rule set, and no attribute file. Version 2 (Step 6) opens an
 * existing top as it is, clones over `file://`, leaves paths out of a sparse checkout, writes an index entry of any
 * mode, commits the index as it stands, and signs HEAD by hand. Version 3 (Step 7) copies a repository whole, so that
 * a base is built once and each test gets a copy (`baseOf`). Version 4 (Step 13): its second commit, the code commit,
 * holds the real tree's `.gitattributes` alone, copied byte for byte and staged by its own path alone, never by `git
 * add -A`, which would hash again a racily clean custody file under the new lines and hide a fault (B5-9; F:L737-739;
 * the build plan's §3, :387); with `attrs: false` the code commit is empty. Version 5 (Step 13's part b, V13B-1): its own
 * repository's file names an empty core.attributesFile (NO_USER_CONFIG) right after `git init`, and a clone's before
 * its checkout, and its own calls run with GIT_ATTR_NOSYSTEM, so that no user's or system's attribute file changes the
 * bytes it commits, and no user's what the tooling's calls in it read. Version 6 (Step 14's part a): its own
 * repository's file names the same empty file as core.excludesFile, right after `git init`, and a clone's once it is
 * cloned, so that no user's default ignore file (git/ignore under XDG_CONFIG_HOME, or under .config in the home folder)
 * changes what its own calls add, nor what the sweep's check-ignore in it reads (Design F §5.1, F:L238-244).
 */
export class JpwbRepo {
	/** The fixture's clock: each git call a minute and a second after the one before (the model's, f8mock.py). */
	private static clock = 1_900_000_000;
	readonly top: string;
	readonly root: string;
	private readonly autocrlf: NonNullable<LayoutOptions['autocrlf']>;
	/** (v7) The main line its page declares, if any. */
	readonly mainLine: MainLine | undefined;

	constructor(name: string, opts: LayoutOptions = {}) {
		this.top = opts.at ?? join(layoutScratch, `${name}${++layoutRepos}`);
		this.root = join(this.top, ...(opts.prefix ?? core.JPWB_PREFIX).split('/').filter((s) => s !== ''));
		this.autocrlf = opts.autocrlf ?? 'false';
		this.mainLine = opts.mainLine;
		if (opts.at !== undefined) return;
		mkdirSync(this.root, { recursive: true });
		const init = this.spawn(this.top, ['init', '-q', '-b', 'main']);
		if (init.status !== 0) throw new Error(`fixture git init exited ${init.status}: ${init.err}`);
		this.git('config', 'core.attributesFile', NO_USER_CONFIG);
		this.git('config', 'core.excludesFile', NO_USER_CONFIG);
		this.write(OPERATIONS_PAGE, this.page);
		this.write(REGISTER_FILE, `${JSON.stringify(FIXTURE_REGISTER, null, '\t')}\n`);
		this.write(FIXTURE_PIN.pinnedBy, `// ${FIXTURE_PIN.pin}.\n`);
		this.write('.gitignore', '.sonar-remediation/\n');
		for (const c of CUSTODY) this.write(`${CYCLE6}/${c.name}`, c.text);
		this.write(`${CYCLE6}/README.md`, custodyReadme());
		this.write(PROPERTIES_FILE, FIXTURE_PROPERTIES);
		this.write('tsconfig.json', '{}\n');
		const ruleSet = { schema: core.RULE_SET_SCHEMA, repositories: ['javascript', 'secrets', 'typescript'], rules: FIXTURE_RULES, parameters: {} };
		this.write(RULES_FILE, `${JSON.stringify(ruleSet, null, '\t')}\n`);
		this.commit("the lead's cycle-6 record, CR LF bytes");
		if (opts.attrs !== false) {
			this.write(ATTRIBUTES_FILE, realAttributes());
			this.git('add', '--', ATTRIBUTES_FILE);
		}
		this.commitIndex(CODE_COMMIT);
		if (opts.mainLine !== undefined) this.git('update-ref', `refs/remotes/${opts.mainLine.remote}/${opts.mainLine.branch}`, this.head());
	}

	/** (v7) The operations page this fixture's commits start from: FIXTURE_PAGE, with the main line's declaration where it has one. */
	get page(): string {
		return this.mainLine === undefined ? FIXTURE_PAGE : pageDeclaring(this.mainLine);
	}

	/** git in `cwd` with the fixture's configuration, identity and clock, and none of the user's global or system configuration (NO_USER_CONFIG), nor the system's attribute file (GIT_ATTR_NOSYSTEM): its status, its output as bytes, and its error. */
	private spawn(cwd: string, args: readonly string[], input?: string | Uint8Array): { status: number | null; out: Buffer; err: string } {
		JpwbRepo.clock += 61;
		const when = `@${JpwbRepo.clock} +0000`;
		const config = ['-c', 'commit.gpgsign=false', '-c', `core.autocrlf=${this.autocrlf}`, '-c', 'core.longpaths=true', '-c', 'merge.conflictStyle=merge', '-c', 'gc.auto=0'];
		const who = { GIT_AUTHOR_NAME: 'fixture', GIT_AUTHOR_EMAIL: 'fixture@example.invalid', GIT_COMMITTER_NAME: 'fixture', GIT_COMMITTER_EMAIL: 'fixture@example.invalid' };
		// S4036: kept - the tests run the operator's own git, found on PATH, as the tooling they test does; a fixed path would tie them to one machine.
		const r = spawnSync('git', ['-C', cwd, ...config, ...args], {
			input,
			maxBuffer: 1024 * 1024 * 1024,
			windowsHide: true,
			env: { ...FIXTURE_ENV, ...who, GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: NO_USER_CONFIG, GIT_ATTR_NOSYSTEM: '1' }
		});
		return { status: r.status, out: r.stdout ?? Buffer.alloc(0), err: `${r.error?.message ?? ''}${r.stderr?.toString('utf8') ?? ''}`.trim() };
	}

	/** git in the JPWB root, which may fail: its status, output and error, as text. */
	tryGit(...args: string[]): FixtureAnswer {
		const r = this.spawn(this.root, args);
		return { status: r.status, out: r.out.toString('utf8'), err: r.err };
	}

	/** git's output in the JPWB root; throws, naming the command, when git fails. */
	git(...args: string[]): string {
		const r = this.tryGit(...args);
		if (r.status !== 0) throw new Error(`fixture git ${args.join(' ')} exited ${r.status}: ${r.err}`);
		return r.out;
	}

	/** git's output in the JPWB root as bytes; throws when git fails. */
	bytes(...args: string[]): Buffer {
		const r = this.spawn(this.root, args);
		if (r.status !== 0) throw new Error(`fixture git ${args.join(' ')} exited ${r.status}: ${r.err}`);
		return r.out;
	}

	/** `content` written into the object store as a blob; its id. */
	hashObject(content: string | Uint8Array): string {
		const r = this.spawn(this.root, ['hash-object', '-w', '--stdin'], content);
		if (r.status !== 0) throw new Error(`fixture git hash-object exited ${r.status}: ${r.err}`);
		return r.out.toString('utf8').trim();
	}

	/** A file of the JPWB root written with exactly these bytes (a string as UTF-8). */
	write(rel: string, content: string | Uint8Array): void {
		const p = join(this.root, rel);
		mkdirSync(dirname(p), { recursive: true });
		writeFileSync(p, content);
	}

	/** A file's text in the work tree, or undefined. */
	read(rel: string): string | undefined {
		const p = join(this.root, rel);
		return existsSync(p) ? readFileSync(p, 'utf8') : undefined;
	}

	/** Everything (`:/`) or `paths` staged, the census regenerated from the staged files and staged with them (F-12), then committed; the commit. */
	commit(message: string, paths?: readonly string[]): string {
		this.git(...(paths === undefined ? ['add', '-A', '--', ':/'] : ['add', '--', ...paths]));
		return this.commitIndex(message);
	}

	/** (v2) The index committed as it stands, the census regenerated from it first (`commit`'s staging would take out an index entry the work tree has no file for); the commit. */
	commitIndex(message: string): string {
		const tracked = this.git('ls-files', '-z')
			.split('\0')
			.filter((p) => p !== '');
		this.write(CENSUS_FILE, renderCensus(censusOf(this.git('show', `:./${PROPERTIES_FILE}`), tracked)));
		this.git('add', '--', CENSUS_FILE);
		this.git('commit', '-q', '--allow-empty', '-m', message);
		return this.head();
	}

	head(): string {
		return this.git('rev-parse', 'HEAD').trim();
	}

	/** (v2) A clone of this repository over `file://` (so that `--depth` and `--filter` take), with `flags`, opened at its JPWB root. */
	clone(name: string, ...flags: string[]): JpwbRepo {
		const top = join(layoutScratch, `${name}${++layoutRepos}`);
		// (v5) Its own file names the empty core.attributesFile before its checkout, as the constructor's does after `git init` (NO_USER_CONFIG); a flag of the caller's comes after it.
		const r = this.spawn(layoutScratch, ['clone', '-q', '--config', `core.attributesFile=${NO_USER_CONFIG}`, ...flags, pathToFileURL(this.top).href, top]);
		if (r.status !== 0) throw new Error(`fixture git clone exited ${r.status}: ${r.err}`);
		const cloned = new JpwbRepo(name, { at: top, autocrlf: this.autocrlf, ...(this.mainLine === undefined ? {} : { mainLine: this.mainLine }) });
		// (v6) Its own file names the empty core.excludesFile once it is cloned, as the constructor's does after `git init`: a checkout reads no ignore rule.
		cloned.git('config', 'core.excludesFile', NO_USER_CONFIG);
		return cloned;
	}

	/** (v2) A sparse checkout that leaves out each of `paths` (from the JPWB root; a folder ends with `/`) and keeps every other file. */
	sparse(paths: readonly string[]): void {
		const r = this.spawn(this.top, ['sparse-checkout', 'set', '--no-cone', '/*', ...paths.map((p) => `!/${core.JPWB_PREFIX}${p}`)]);
		if (r.status !== 0) throw new Error(`fixture git sparse-checkout exited ${r.status}: ${r.err}`);
	}

	/** (v2) An index entry of `mode` for `oid` at `rel`, a path from the JPWB root (`--cacheinfo` reads its path from the top), with no file in the work tree. */
	indexEntry(mode: string, oid: string, rel: string): void {
		this.git('update-index', '--add', '--cacheinfo', `${mode},${oid},${core.JPWB_PREFIX}${rel}`);
	}

	/** (v2) HEAD made again with a signature header written by hand, in SSH's form and with no key: git's log prints "No signature" for it, and no signing program runs. */
	signHead(): string {
		const raw = this.git('cat-file', 'commit', 'HEAD');
		const at = raw.indexOf('\n\n');
		const commit = this.hashCommit(`${raw.slice(0, at)}\ngpgsig -----BEGIN SSH SIGNATURE-----\n AAAA\n -----END SSH SIGNATURE-----${raw.slice(at)}`);
		this.git('update-ref', 'HEAD', commit);
		return commit;
	}

	/** A commit object written into the object store as these bytes; its id. */
	private hashCommit(text: string): string {
		const r = this.spawn(this.root, ['hash-object', '-t', 'commit', '-w', '--stdin'], text);
		if (r.status !== 0) throw new Error(`fixture git hash-object exited ${r.status}: ${r.err}`);
		return r.out.toString('utf8').trim();
	}

	/**
	 * (v3) A copy of this repository, everything under its top (its git folder too), at a new top of its own, opened at
	 * its JPWB root. Its index is refreshed first: the copied files are new files to the file system, so the index's
	 * record of them is stale, and git would take them as changed (`sparse-checkout set` leaves a file it takes as
	 * changed in the work tree).
	 */
	copy(name: string): JpwbRepo {
		const top = join(layoutScratch, `${name}${++layoutRepos}`);
		cpSync(this.top, top, { recursive: true });
		const refreshed = this.spawn(top, ['update-index', '-q', '--refresh']);
		if (refreshed.status !== 0) throw new Error(`fixture git update-index --refresh exited ${refreshed.status}: ${refreshed.err}`);
		return new JpwbRepo(name, { at: top, autocrlf: this.autocrlf, ...(this.mainLine === undefined ? {} : { mainLine: this.mainLine }) });
	}
}

/**
 * The bases the fixtures copy (the build plan's §3, "Reusing a base": the runtime measure), each built once, on its
 * first use, by what it holds (its key), and never handed out itself: each test gets a copy of its own.
 */
const BASES = new Map<string, { readonly R: JpwbRepo }>();

/** What `build` makes for `key`, made once: its repository a base, which no test is given. */
export function baseOf<T extends { readonly R: JpwbRepo }>(key: string, build: () => T): T {
	const made = BASES.get(key) as T | undefined;
	if (made !== undefined) return made;
	const built = build();
	BASES.set(key, built);
	return built;
}

/** A repository in the real layout, its first commit and its code commit made (`JpwbRepo`, version 4: the code commit holds the real tree's `.gitattributes`, or nothing with `attrs: false`): a copy of the one base of that layout, or, with any option, one made for it (with `at`, an existing top opened as it is, nothing written or committed). */
export function jpwbRepo(name: string, opts: LayoutOptions = {}): JpwbRepo {
	if (Object.keys(opts).length > 0) return new JpwbRepo(name, opts);
	return baseOf('the layout', () => ({ R: new JpwbRepo('base') })).R.copy(name);
}

/** A finding as the runner records it under `/5`: its engine key, its line, and its code, the line as it reads. */
export function runFinding(rule: string, line: number, code: string): RunFinding {
	return { rule, line, column: 1, message: `${rule} at ${line}`, code };
}

/** A `/5` result of a file the analyzer analysed. */
export function analysedResult(...findings: RunFinding[]): RunResult {
	return { status: 'ok', sha256: 'x', findings };
}

/** A `/5` result of a file not analysed, with the runner's kind for why. */
export function unanalysedResult(kind: NotAnalysedKind, ...findings: RunFinding[]): RunResult {
	return { status: 'not analysed', kind, findings };
}

/** What the records' fixtures were taken under. */
export const PROVENANCE: RecordProvenance = { engine: { ...ENGINE }, node: '24.22.3', ruleSet: hash('1'), census: hash('2'), scopeSettings: hash('3') };

/** The numbers of a record that reported nothing. */
export const NO_OUTCOME: SweepRecord['outcome'] = { listed: 0, analysed: 0, notAnalysed: 0, findings: 0, files: 0, new: 0, fallen: 0, kept: 0, expired: 0, expiredMarked: 0 };

/** A sweep's record of schema /1 started at `startedAt`, an instant in UTC (so its date is its first ten characters), every list empty but those given. */
export function sweepRecord(kind: SweepRecord['kind'], startedAt: string, parts: Partial<Omit<SweepRecord, 'schema' | 'kind' | 'date' | 'startedAt'>> = {}): SweepRecord {
	return {
		schema: SWEEP_SCHEMA,
		kind,
		date: startedAt.slice(0, 10),
		startedAt,
		commit: 'c'.repeat(40),
		provenance: copy(PROVENANCE),
		previous: null,
		notAnalysed: [],
		found: [],
		kept: [],
		expired: [],
		expiredMarked: [],
		outcome: NO_OUTCOME,
		...parts
	};
}

/** `let w = 0;`, the line Design F's worked examples hold (§3), as its code; and its identity under S1, as a held count keys it. */
export const W_CODE = 'letw=0;';
export const W = `S1 ${W_CODE}`;

/** `found` of `let w = 0;` under typescript:S1, once, on line 1 of each file given. */
export function foundW(...paths: string[]): FoundEntry[] {
	return [{ rule: 'S1', code: W_CODE, at: paths.map((path) => ({ path, line: 1, key: 'typescript:S1' })) }];
}

/** The item a record lists for a pinned entry of `let w = 0;` past its term (§5.3). */
export function pinOfW(entry: string, path: string, ruling: string, expiry: string, named = 1): ExpiredItem {
	return { entry, ruling, path, key: 'typescript:S1', code: W_CODE, expiry, named };
}

/** §3's held count over the records, as an object. */
export function heldOver(records: readonly SweepRecord[]): Record<string, number> {
	return Object.fromEntries(heldCount(records));
}

/** git's `-z` terminator and the first byte of the history's headers (§6), built from their code points. */
export const NUL = String.fromCodePoint(0);
export const SOH = String.fromCodePoint(1);
/** Object ids for the answers the tests write by hand: 40 hex digits each. */
export const OID = { c1: 'c1'.repeat(20), c2: 'c2'.repeat(20), c3: 'c3'.repeat(20), b1: 'b1'.repeat(20), b2: 'b2'.repeat(20), b3: 'b3'.repeat(20), b4: 'b4'.repeat(20) };
/** §6's question of the history as Design F spells it (F:L573-577), written out here and never imported, so that the pin compares it (F:L585-586). */
export const SPELLED_QUERY: readonly string[] = [
	'-c',
	'log.follow=false',
	'log',
	'--no-show-signature',
	'--no-color',
	'--full-history',
	'--diff-merges=first-parent',
	'--root',
	'--no-renames',
	'--diff-filter=AT',
	'--relative',
	'-z',
	'--raw',
	'--no-abbrev',
	'--format=%x01%H',
	'HEAD',
	'--',
	'docs/operations/sonar-cycles'
];
/** What the check says of a partial clone and of a repository with grafts (§6), and of a sparse checkout that leaves out a file it reads from the work tree. */
export const ENV_PARTIAL =
	'ENV: this clone is partial (a promisor remote, or extensions.partialClone): the check reads every record blob of the history, which a partial clone need not hold: clone it again without --filter';
export const ENV_GRAFTS =
	'ENV: this repository has a grafts file (git rev-parse --path-format=absolute --git-path info/grafts names it), which git honours even under --no-replace-objects, so the history it reads is not the one committed: remove the file';
export const envSparse = (p: string): string => `ENV: a sparse checkout leaves out ${p}: include it (the check reads it from the work tree)`;

/** `f`'s value, its not throwing asserted first under `what`, so that a throw fails the test by that assertion's own words. */
export function noThrow<T>(what: string, f: () => T): T {
	let out: { readonly value: T } | undefined;
	expect(() => {
		out = { value: f() };
	}, what).not.toThrow();
	return (out as { readonly value: T }).value;
}

/** What `f` throws, as whether it is a ReadError and its message; undefined when it throws nothing. */
export function readErrorOf(f: () => unknown): { readonly readError: boolean; readonly message: string } | undefined {
	try {
		f();
		return undefined;
	} catch (e) {
		return { readError: e instanceof ReadError, message: e instanceof Error ? e.message : String(e) };
	}
}

/** A port that answers git's questions as `port` does, each put in `asked` first: its wrapper, its arguments and its input. */
export function recording(port: GitPort, asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[]): GitPort {
	const note = (kind: string, args: readonly string[], input?: string | Uint8Array): void => {
		asked.push({ kind, args: [...args], input: Buffer.from(input ?? '').toString('utf8') });
	};
	return {
		root: port.root,
		out: (args) => {
			note('out', args);
			return port.out(args);
		},
		status: (args, input) => {
			note('status', args, input);
			return port.status(args, input);
		},
		bytes: (args, input) => {
			note('bytes', args, input);
			return port.bytes(args, input);
		},
		readWorkTree: (rel) => port.readWorkTree(rel)
	};
}

/** `wholeRecord`'s results by default: one finding of `const x = 1;` in src/a.ts, analysed. */
const ONE_FINDING: RunResults = { 'src/a.ts': analysedResult(runFinding('typescript:S1', 1, 'const x = 1;')) };

/** A proper record of a sweep of `commit` started at `startedAt`, with the run.json, results.json and README.md beside it that make its folder whole (§3), each as the sweep writes it; its results `results` (one finding of `const x = 1;` by default), every file of them analysed. */
export function wholeRecord(
	kind: SweepRecord['kind'],
	startedAt: string,
	commit: string,
	results: RunResults = ONE_FINDING
): { readonly folder: string; readonly rec: SweepRecord; readonly files: Readonly<Record<string, string>> } {
	const rec = sweepRecord(kind, startedAt, { commit, found: foundOf(results), previous: kind === 'first' ? null : 'sweep-2026-11-18-aaaaaaaa' });
	const run = {
		schema: RUN_SCHEMA,
		status: 'complete',
		startedAt,
		tree: { head: commit, uncommitted: [] },
		node: { version: PROVENANCE.node },
		engine: { ...PROVENANCE.engine },
		ruleSet: { file: RULES_FILE, sha256: PROVENANCE.ruleSet },
		census: { file: CENSUS_FILE, sha256: PROVENANCE.census, scopeSettingsHash: PROVENANCE.scopeSettings }
	};
	const folder = recordFolderName(rec.date, commit);
	return { folder, rec, files: { 'sweep.json': recordJson(rec), 'run.json': recordJson(run), 'results.json': recordJson(results), 'README.md': `# The sweep of ${folder}\n` } };
}

/** A record's files written into its folder of the records folder, but those named in `skip`. */
export function writeRecord(R: JpwbRepo, r: { readonly folder: string; readonly files: Readonly<Record<string, string>> }, skip: readonly string[] = []): void {
	for (const [name, text] of Object.entries(r.files)) if (!skip.includes(name)) R.write(`${RECORDS_DIR}/${r.folder}/${name}`, text);
}

/** The day these fixtures give the CONTROL: the clock's UTC day, passed in (S5's join reads it, from Step 11). */
export const CONTROL_DAY = '2026-12-01';

/** The CONTROL's verdict on a fixture's checkout, through `port` (the production wrappers by default). */
export function control(R: JpwbRepo, port: GitPort = gitPort(R.root)): string[] {
	return controlProblems(port, { today: CONTROL_DAY });
}

/** §3's held count of a fixture's history as the CONTROL reads it, `<rule> <code>` to its count. */
export function heldNow(R: JpwbRepo): Record<string, number> {
	return Object.fromEntries(heldCount(readHistory(gitPort(R.root)).proper().map((v) => v.rec)));
}

/** A record a fixture writes itself (`wholeRecord`'s): its folder, its sweep.json, and its four files' texts. */
export type FixtureRecord = ReturnType<typeof wholeRecord>;

/** BASE-001's item as the data commit writes it (Design F §9): S5's fields, its file, and `record`, the approved record's folder; its ruling the fixture register's (REG-D-990). */
export function base001(record: string): Record<string, unknown> {
	return {
		id: 'BASE-001',
		tool: 'SonarJS',
		kind: 'engine',
		file: BASELINE_FILE,
		record,
		why: "The findings older than the gate, as S4's recorded sweep measured them.",
		risk: 'A held finding is not fixed while it is held.',
		controls: 'The baseline is computed from the records, and the check computes it again.',
		approval: { ruling: 'REG-D-990', kind: 'sponsor' },
		owner: 'the toolchain session',
		term: { temporary: false }
	};
}

/** The fixture register, holding `baselines`, and `exceptions` (none by default). */
export function setBaselines(R: JpwbRepo, baselines: readonly unknown[], exceptions: readonly unknown[] = []): void {
	R.write(REGISTER_FILE, `${JSON.stringify({ ...FIXTURE_REGISTER, exceptions, baselines }, null, '\t')}\n`);
}

/**
 * What a data commit writes beside its records, as `--first` writes it through the history reader (Design F §4,
 * §5.2), written and not committed: the baseline as the records give it, the records of `tree` in HEAD's tree and
 * every record of `evidence` proper versions of the history; the page's cycle lines of `tree`; and BASE-001 naming the
 * only first record of `evidence` (no item when there is none, or more).
 */
export function writeDerived(R: JpwbRepo, tree: readonly FixtureRecord[], evidence: readonly FixtureRecord[] = tree): void {
	const of = (rs: readonly FixtureRecord[]): FolderRecord[] => rs.map((r) => ({ folder: r.folder, rec: r.rec }));
	const firsts = of(evidence).filter((t) => t.rec.kind === 'first');
	const approved = firsts.length === 1 ? firsts[0] : undefined;
	R.write(BASELINE_FILE, renderBaselineFile({ approved, tree: of(tree), evidence: of(evidence).map((t) => t.rec) }));
	R.write(OPERATIONS_PAGE, renderPageRegion(R.page, of(tree)) ?? R.page);
	setBaselines(R, approved === undefined ? [] : [base001(approved.folder)]);
}

/** A data commit's paths: each record's folder, the baseline, the page and the register. */
export function dataPaths(records: readonly FixtureRecord[]): string[] {
	return [...records.map((r) => `${RECORDS_DIR}/${r.folder}`), BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE];
}

/** S0's code (f8scen's X and Y): `const x = 1;` with an S1 finding, `const y = 2;` with an S2 one; and what a record of it holds. */
export const XY_SOURCE = 'const x = 1;\nconst y = 2;\n';
export const XY_RESULTS: RunResults = { 'src/a.ts': analysedResult(runFinding('typescript:S1', 1, 'const x = 1;'), runFinding('typescript:S2', 2, 'const y = 2;')) };
export const XY_HELD = { 'S1 constx=1;': 1, 'S2 consty=2;': 1 };

/**
 * A fixture through its data commit, made by hand (the plan's `start`, before `--first` exists): its code committed,
 * then the first record of that commit, which the test writes itself, with the baseline, the page and BASE-001, in one
 * commit, its CONTROL asserted green. A copy of the one base of its results and source (`baseOf`), made once.
 */
export function dataCommitted(name: string, results: RunResults = XY_RESULTS, source = XY_SOURCE): { readonly R: JpwbRepo; readonly code: string; readonly data: string; readonly w: FixtureRecord } {
	const made = baseOf(`data committed ${JSON.stringify([results, source])}`, () => {
		const R = jpwbRepo('base');
		R.write('src/a.ts', source);
		const code = R.commit('code', ['src/a.ts']);
		const w = wholeRecord('first', '2026-11-18T09:00:00.000Z', code, results);
		writeRecord(R, w);
		writeDerived(R, [w]);
		const data = R.commit('the data commit', dataPaths([w]));
		expect(control(R), 'the data commit, made by hand, is green').toEqual([]);
		return { R, code, data, w };
	});
	return { ...made, R: made.R.copy(name) };
}

/** The CONTROL's words (Design F §6, in the model's tags), spelled out here, never imported. */
export const FIT_BACK = '--fit puts it back, then commit what it staged';
export const FIT_WRITE = '--fit writes it again, then commit what it staged';
export const ITEM_BACK = 'put the item back as the commit that holds it has it, then bun run sonar:exceptions';
export const notProperOrWhole = (folder: string, why: string, way: string): string => `RECORDS: ${folder} in HEAD's tree is not proper or not whole (${why}): ${way}`;
export const NAMED_BY_NONE = 'no proper version names it: git rm -r it';
export const WHOLE_SOMEWHERE = `a listed commit holds a proper version of it whole: ${FIT_BACK}`;
export const WHOLE_NOWHERE = 'no listed commit holds a proper version of it whole: git rm -r it and commit, then --fit (its evidence stays)';
export const notListed = (folder: string): string => `RECORDS: ${folder} in HEAD's tree is not as any commit added it at that path (the reading missed it, or a commit edited it): ${WHOLE_SOMEWHERE}`;
export const recordsStay = (folder: string, adder: string): string => `RECORDS STAY: ${folder}, a proper, whole record (added by ${short(adder)}), has no proper version in HEAD's tree: ${FIT_BACK}`;
export const textNotGiven = (difference: string): string => `BASELINE: its text is not as the records give it (${difference}): ${FIT_WRITE}`;
export const blockNotGiven = (block: string, given: string): string => `BASELINE: its ${block} block is not as the records give it (they give ${given}): ${FIT_WRITE}`;
export const MARKERS_MISSING = `PAGE: its two markers are missing: put them back where they were and stage the page (git add), then --fit; if the page was cut short, git checkout -- ${OPERATIONS_PAGE} first`;
export const PAGE_LINES = `PAGE: the lines between its two markers are not the cycle lines of HEAD's tree's records, by startedAt then folder: ${FIT_WRITE}`;
/** Clause 3's red for none (§6.3, Design F 8.2): its way out, for a proper first record that is not whole, the reset of its commit while no line has merged it (clause 3's one definition), then --first again. */
export const NO_WHOLE_FIRST =
	"APPROVED: no proper, whole first record is in HEAD's history (exactly one must be, BASE-001's): if a proper first record is not whole (a sweep.json committed alone, or a record made by hand whose run's tree is not its commit) and no line has merged it, take its commit out of this branch's history (the last commit: git reset --keep HEAD~1), and, if a remote branch holds it, tell the lead, so that no line merges it later; then run --first again, whose refusal names any holder still left (a ref, a worktree or a stash entry that holds a proper first record HEAD's history lacks); once a line has merged it, no command clears this: the sponsor rules, and a package records the ruling";
/**
 * Clause 3's red for none where HEAD's history holds proper records but no proper first record at all (Design F 8.3
 * §6.3, Appendix K's 6: a record copied or picked from another line): the commits that add them taken out, a remote
 * branch that holds them told to the lead (8.4), or a line that holds the first record merged; --first refuses meanwhile.
 */
export const NO_FIRST_AT_ALL =
	"APPROVED: no proper, whole first record is in HEAD's history (exactly one must be, BASE-001's): HEAD's history holds proper records but no proper first record at all: take the commits that add those records out of this branch's history (the last commit: git reset --keep HEAD~1), and, if a remote branch holds them, tell the lead, so that no line merges them later; or merge a line that holds the first record (BASE-001's data commit; once S4 has landed, the main line); --first refuses while any proper record remains";
/** Clause 3's way out for two first records (§6.3), a remote branch that holds it told to the lead (Design F 8.4). */
export const TWO_FIRSTS_WAY =
	"if one was committed by mistake and no line has merged it, take its commit out of this branch's history (the last commit: git reset --keep HEAD~1), and, if a remote branch holds it, tell the lead, so that no line merges it later; once a line has merged it, no command clears this: the sponsor rules which one BASE-001 approved, and a package records it";

/** The model's marked lines (f8scen's X and Y): a finding of the rule each names, on its line. */
export const LINE_X = 'const x = 1; // @S1\n';
export const LINE_Y = 'const y = 2; // @S2\n';
/** Their identities as a held count keys them: the RSPEC id, and the line's code without white space. */
export const HELD_X = 'S1 constx=1;//@S1';
export const HELD_Y = 'S2 consty=2;//@S2';
/** When the fixtures' first sweeps start: the sweep's one clock reading, in UTC. */
export const SWEPT_AT = '2026-11-18T09:00:00.000Z';
/** The account's names and the home folder the fixtures' sweeps redact and guard with. */
export const SWEEP_NAMES: readonly string[] = ['someone'];
export const SWEEP_HOME = join(layoutScratch, 'home', 'someone');

/** What the fake runner does beside the real runner's work, for one sweep. */
export interface FakeRun {
	/** The sweep's clock reading: the run starts a second after it. */
	readonly at: string;
	/** run.json gains a field the guard does not type (R7-1's UNTYPEDFIELD). */
	readonly extraRunField?: boolean;
	/**
	 * run.json and results.json, once the runner has written them, each changed by this seam and written again as the
	 * runner writes them: a runner that writes what the real one never does, such as a machine path in a path field (the
	 * real runner writes relative paths; T:1925 restated, Step 12's part b).
	 */
	readonly runFiles?: (files: { readonly run: Record<string, unknown>; readonly results: Record<string, unknown> }) => void;
	/** Census files that hit the runner's cap: their status `timeout`, as a file that never settled. */
	readonly timedOut?: readonly string[];
	/** Census files the engine is flaky on (the model's flaky set): each analysed, its findings dropped, its bytes unchanged. */
	readonly flaky?: readonly string[];
	/** Done to the checkout during the scan, before the runner writes its record (a worktree's edit). */
	readonly during?: () => void;
	/** Done during the scan, once the runner has written its record. */
	readonly after?: () => void;
}

/** The server's words for each kind a rule expects (runner-core's signals). */
export const SERVER_SAID: Readonly<Record<string, string>> = { noFile: 'No file to analyze', notIndexed: '0 files indexed', bridgeTookNone: '0 source files to be analyzed' };

/** When the fake engine's log lines say they were written: the server's own form, its time no reader judges. */
const ENGINE_LOG_AT = '[Info - 09:00:00.000]';

/** The line of the server's log that holds its words for each kind a rule expects, in the server's own form (the runner's tests read the same lines). */
const SERVER_LINE: Readonly<Record<string, string>> = {
	noFile: `${ENGINE_LOG_AT} [sonarlint : sonarlint-analysis-scheduler] ${SERVER_SAID.noFile}`,
	notIndexed: `${ENGINE_LOG_AT} [sonarlint : Report about progress of file indexation] ${SERVER_SAID.notIndexed}`,
	bridgeTookNone: `${ENGINE_LOG_AT} [org.sonar.plugins.javascript.bridge.BridgeServerImpl : nodejs-stream-consumer] ${SERVER_SAID.bridgeTookNone}`
};

/** A backslash, built, so that no engine path here is written as a machine path. */
const BACKSLASH = String.fromCodePoint(92);

/**
 * The model's engine markers that Step 12's scenarios use (f8mock.py:106-108, :143-144), each a line's marker for the
 * words the engine adds to that line's finding's message, naming a machine path the line does not hold (f8mock.py:616-
 * 628): @ENGINEPATHC one on drive C:, as a code line's own path may be, read before @ENGINEPATH, whose name it holds;
 * @ENGINEPATH one on drive D:; a path in a home folder, after a quote; one in a Users folder, after a space; a drive
 * path holding a space; a UNC share; and a path under mnt's drive letter. Each path is built from its parts, so that
 * none is written here.
 */
const ENGINE_WORDS: readonly (readonly [string, string])[] = [
	['@ENGINEPATHC', `; declared in ${['C:', 'Users', 'someone', 'FixtureCache', 'Local', 'x', 'lib.d.ts'].join('/')}`],
	['@ENGINEPATH', ` (see ${['D:', 'someone', 'engine', 'rules.json'].join('/')})`],
	['@ENGINEHOME', `; File '${['', 'home', 'someone', 'proj', 'a.ts'].join('/')}' is not in the program`],
	['@ENGINEUSERS', `; declared in ${['', 'Users', 'someone', 'x.js'].join('/')}`],
	['@ENGINEPROGFILES', `; declared in ${['C:', 'Program Files', 'SonarLint', 'x.d.ts'].join('/')}`],
	['@ENGINEUNC', `; see ${['', '', 'server', 'share', 'Users', 'someone', 'x.d.ts'].join(BACKSLASH)}`],
	['@ENGINEMNT', `; see ${['', 'mnt', 'c', 'Users', 'someone', 'x.d.ts'].join('/')}`]
];

/**
 * The message the fake engine gives a finding of `rule` on `line`: the model's, the line quoted (f8mock.py:615); with
 * `@HOMEPATH` a declaration in the sweeping machine's home folder; with one of the model's engine markers its words
 * (ENGINE_WORDS, the first the line holds); or, with `@PARENQUOTE` and none of those, the line's first quoted text in
 * parentheses in place of the quote (f8mock.py:683-685).
 */
export function fakeMessage(rule: string, line: string): string {
	const said = `${rule} on '${line.trim()}'`;
	if (line.includes('@HOMEPATH')) return `${said}; declared in ${join(SWEEP_HOME, 'lib', 'x.d.ts')}`;
	const engine = ENGINE_WORDS.find(([marker]) => line.includes(marker));
	if (engine !== undefined) return `${said}${engine[1]}`;
	if (line.includes('@PARENQUOTE')) return `${rule}: prefer (${/'([^']*)'/.exec(line)?.[1] ?? ''}) here`;
	return said;
}

/** The model's two line markers, `// @TWICE <n>` and `// @QUIET <n>`, each anywhere in a file's text. */
const LINE_MARKERS = { TWICE: /\/\/ @TWICE (\d+)/g, QUIET: /\/\/ @QUIET (\d+)/g } as const;

/** The line numbers, from 1, that a text's `// @<marker> <n>` comments name. */
function markedLines(text: string, marker: keyof typeof LINE_MARKERS): ReadonlySet<number> {
	return new Set([...text.matchAll(LINE_MARKERS[marker])].map((m) => Number(m[1])));
}

/**
 * One census file's result as the fake engine settles it, before the runner judges it (the build plan's marker grammar,
 * f8mock.py's): a file named in `timedOut`, its status `timeout`, as a file that never settled; a file a rule expects
 * not to analyse, by its real size and suffix (`expectedNotAnalysed`), settled with no finding, for the runner's judging
 * to name its kind (`fakeRunner`); any other settled, each `@S<n>` on a line a finding of typescript:S<n> there, built
 * through runner-core's `findingsOf`, so its code is the line sent. `// @TWICE n` reports line n's findings twice and
 * `// @QUIET n` none of them; a line holding `-- EXC-` (a marked site) gives none; and a file of the flaky set gives
 * none, its bytes unchanged.
 */
export function fakeResult(R: JpwbRepo, file: string, o: FakeRun): Record<string, unknown> {
	const bytes = readFileSync(join(R.root, file));
	const sha256 = core.sha256(bytes);
	if (o.timedOut?.includes(file) === true) return { status: 'timeout', sha256, findings: [] };
	if (expectedNotAnalysed(file, bytes.length) !== undefined || o.flaky?.includes(file) === true) return { status: 'ok', sha256, findings: [] };
	const text = bytes.toString('utf8');
	const twice = markedLines(text, 'TWICE');
	const quiet = markedLines(text, 'QUIET');
	const diagnostics = core.splitLines(text).flatMap((line, n) => {
		if (line.includes('-- EXC-') || quiet.has(n + 1)) return [];
		return [...line.matchAll(/@S(\d+)/g)].flatMap((m) => {
			const d = { code: `typescript:S${m[1]}`, message: fakeMessage(`S${m[1]}`, line), severity: 3, range: { start: { line: n, character: 0 }, end: { line: n, character: line.length } } };
			return twice.has(n + 1) ? [d, d] : [d];
		});
	});
	return { status: 'ok', sha256, findings: core.findingsOf(diagnostics, text, R.root) };
}

/**
 * What the fake server's log says of each census file, as runner-core's own evidence reads it (`analysisEvidence`): the
 * JS/TS analyzer's program line naming a file it analyses, or, for a file a rule expects not to analyse, the server's
 * line holding its words for that rule's kind. So the runner's own judging (`judgeResults`) names each such file's kind
 * and the server's words, as the real run's does (Design F §5.5, R6-3: never the runner's own words in a text).
 */
function engineEvidence(R: JpwbRepo, files: readonly string[]): ReturnType<typeof core.analysisEvidence> {
	const evidence = core.analysisEvidence();
	for (const file of files) {
		const at = join(R.root, file);
		const expected = expectedNotAnalysed(file, statSync(at).size);
		const line =
			expected === undefined ? `${ENGINE_LOG_AT} [org.sonar.plugins.javascript.bridge.BridgeServerImpl : nodejs-stream-consumer] Cache MISS: Creating new program for ${at}` : SERVER_LINE[EXPECTED_KIND[expected]];
		evidence.observe(line ?? '', [at]);
	}
	return evidence;
}

/**
 * The fake runner (the build plan's `fakeRunner`): a Spawn for the sweep. `bun run build` succeeds; the runner's scan
 * gives each file of the fixture's committed census its result (`fakeResult`), each then judged by the runner's own
 * `judgeResults` over the fake server's log (`engineEvidence`), then the real runner's own `Run.write` writes run.json
 * and results.json into the sweep's run folder, the tree recorded by the one count over the fixture and the run started
 * a second after the sweep; it exits 0 when every listed file was analysed and 4 otherwise, as the runner does. Any
 * other command is no runner's.
 */
export function fakeRunner(R: JpwbRepo, o: FakeRun): Spawn {
	return (args) => {
		if (JSON.stringify(args) === JSON.stringify(['run', 'build'])) return { status: 0 };
		const [verb, script, flag, dir, all, ...rest] = args;
		if (verb !== 'run' || script !== 'sonar:scan' || flag !== '--out' || dir === undefined || all !== '--all' || rest.length > 0) throw new Error(`the fake runner was asked bun ${args.join(' ')}`);
		o.during?.();
		const censusText = R.read(CENSUS_FILE) ?? '';
		const rulesText = R.read(RULES_FILE) ?? '';
		const census = core.parseCensus(censusText);
		const ruleSet = core.parseRuleSet(rulesText);
		const record = cli.recordOf(ENGINE, join(cli.JPWB_ROOT, RULES_FILE), rulesText, censusText);
		const plan = { root: R.root, pins: {}, ruleSet, census, files: [...census.files], record, earlier: undefined };
		mkdirSync(dir, { recursive: true });
		const run = new cli.Run({ out: dir, all: true, files: undefined, resume: false, rules: join(R.root, RULES_FILE), maxWaitMs: 4_000 }, plan as never) as InstanceType<typeof cli.Run> & Record<string, unknown>;
		const scope = core.scopeSettings(census);
		const settled = Object.fromEntries(census.files.map((f) => [f, fakeResult(R, f, o)]));
		const evidence = engineEvidence(R, census.files);
		run.results = core.judgeResults(settled, new Map(), Number.POSITIVE_INFINITY, (f) => evidence.verdict(join(R.root, f))).results;
		run.diff = { included: [...ruleSet.rules].sort(core.byCodePoint), excluded: [], parameters: {} };
		run.echoes = {
			settings: { includedRules: [...ruleSet.rules].sort(core.byCodePoint), excludedRules: [], ruleParameters: '{}' },
			folder: { analyzerProperties: `{sonar.typescript.tsconfigPaths=${scope.analyzerProperties['sonar.typescript.tsconfigPaths']}}`, testFilePattern: scope.testFilePattern },
			pluginVersion: ENGINE.sonarjs,
			tsconfigs: [...census.tsconfigs],
			activeRules: core.expectedActiveCounts(ruleSet)
		};
		run.startedAt = new Date(Date.parse(o.at) + 1_000).toISOString();
		const analysed = Object.values(run.results).every((r) => (r as { readonly status: string }).status === 'ok');
		run.write(analysed ? 'complete' : 'incomplete');
		if (o.extraRunField === true) {
			const path = join(dir, 'run.json');
			writeFileSync(path, recordJson({ ...(JSON.parse(readFileSync(path, 'utf8')) as object), comment: 'a field the guard has no word for' }));
		}
		if (o.runFiles !== undefined) {
			const written = (name: string): Record<string, unknown> => JSON.parse(readFileSync(join(dir, name), 'utf8')) as Record<string, unknown>;
			const files = { run: written('run.json'), results: written('results.json') };
			o.runFiles(files);
			writeFileSync(join(dir, 'run.json'), recordJson(files.run));
			writeFileSync(join(dir, 'results.json'), recordJson(files.results));
		}
		o.after?.();
		return { status: analysed ? 0 : 4 };
	};
}

/** A fixture's sweep seams: the fake runner, the clock read at `at`, the engine, the account's names and the home folder, then `more`. */
export function seamsAt(R: JpwbRepo, at: string, run: Omit<FakeRun, 'at'> = {}, more: SweepSeams = {}): SweepSeams {
	return { spawn: fakeRunner(R, { at, ...run }), now: () => new Date(at), engine: () => ({ ...ENGINE }), names: () => SWEEP_NAMES, home: () => SWEEP_HOME, ...more };
}

/** `--first` over a fixture's checkout, as the command will run it: its outcome, with what it printed and what it refused with. */
export function firstOn(R: JpwbRepo, seams: SweepSeams): Outcome & { readonly said: string; readonly refused: string } {
	const out: string[] = [];
	const err: string[] = [];
	const o = firstSweep({ root: R.root, out: (s) => out.push(s), err: (s) => err.push(s), seams });
	return { ...o, said: out.join(''), refused: err.join('') };
}

/** The command on a fixture's checkout, `argv` with a report file outside the repository: its exit, the report it wrote, and what it printed and refused with. */
export function commandOn(R: JpwbRepo, argv: readonly string[], seams: SweepSeams): { readonly code: number; readonly report: SweepReport | undefined; readonly said: string; readonly refused: string } {
	const report = join(layoutScratch, `report-${++layoutRepos}.json`);
	const out: string[] = [];
	const err: string[] = [];
	const code = sweepMain([...argv, `--report=${report}`], (s) => out.push(s), (s) => err.push(s), R.root, seams);
	return { code, report: readReport(report), said: out.join(''), refused: err.join('') };
}

/** The record folder an outcome's report names, by its path. */
export function recordOf(o: Outcome): string {
	const record = o.report.record ?? '';
	expect(record.startsWith(`${RECORDS_DIR}/`), `the report names a record: ${JSON.stringify(o.report)}`).toBe(true);
	return record.slice(RECORDS_DIR.length + 1);
}

/** The build plan's `first(R)`: `--first` with no commit, BASE-001 written naming its record beside the register's `exceptions` (none by default), and the four paths committed (the data commit). */
export function firstCommitted(R: JpwbRepo, at = SWEPT_AT, exceptions: readonly unknown[] = []): { readonly folder: string; readonly data: string } {
	const o = firstOn(R, seamsAt(R, at));
	expect(o.report, `--first writes: ${o.refused}`).toMatchObject({ outcome: 'written', mode: 'first' });
	const folder = recordOf(o);
	setBaselines(R, [base001(folder)], exceptions);
	return { folder, data: R.commit('the data commit', [`${RECORDS_DIR}/${folder}`, BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]) };
}

/** The build plan's `start(name, files)`: the repository, its files committed as the code, `first`, and the CONTROL green; a copy of the one base of those files (`baseOf`), made once. */
export function started(name: string, files: Readonly<Record<string, string>>, opts: LayoutOptions = {}): { readonly R: JpwbRepo; readonly code: string; readonly folder: string; readonly data: string } {
	const made = baseOf(`started ${JSON.stringify(files)}${Object.keys(opts).length === 0 ? '' : ` ${JSON.stringify(opts)}`}`, () => {
		const R = jpwbRepo('base', opts);
		for (const [path, text] of Object.entries(files)) R.write(path, text);
		const code = R.commit('code', Object.keys(files));
		const { folder, data } = firstCommitted(R);
		expect(control(R), "the data commit of --first's output is green").toEqual([]);
		return { R, code, folder, data };
	});
	return { ...made, R: made.R.copy(name) };
}

/** A record file of the checkout's work tree, parsed. */
export function recordFile<T>(R: JpwbRepo, folder: string, name: string): T {
	return JSON.parse(R.read(`${RECORDS_DIR}/${folder}/${name}`) ?? 'null') as T;
}

// ── --write's fixtures (S4; Design F §5.1, §5.2, §5.3), the records test's and the area files' ───────────────────

/** When the fixtures' --write sweeps start: a month after their first sweep (the monthly sweep's day), in UTC. */
export const WRITE_AT = '2026-12-18T09:00:00.000Z';
/** The sweep after it, another month on. */
export const WRITE_AFTER = '2027-01-18T09:00:00.000Z';
/** A comment line past SonarJS's 1,000,000 bytes: a file that holds it the JS/TS analyzer takes none of (bridgeTookNone), and the text-and-secrets sensor still reads (F-16, F-28). */
export const PAST_SONARJS = `// ${'x'.repeat(1_000_001)}\n`;
/** A comment line past the server's 5 MiB (5,242,880 bytes): a file that holds it no sensor reads (noFile), the model's `@DROP` at the same path (the build plan's §3). */
export const PAST_SERVER = `// ${'x'.repeat(5_242_881)}\n`;
/** Why a change of the engine, the rule set or the scope settings is refused (D-4). */
export const REBASELINE = 'a re-baseline, which needs its own ruling (D-4) and its own package';

/** The record folder a command's report names, by its path. */
export function reportedFolder(o: { readonly report: SweepReport | undefined }): string {
	const record = o.report?.record ?? '';
	expect(record.startsWith(`${RECORDS_DIR}/`), `the report names a record: ${JSON.stringify(o.report)}`).toBe(true);
	return record.slice(RECORDS_DIR.length + 1);
}

/**
 * The build plan's `sweep(R, 'write', …)`: --write over a fixture's checkout through the command, then its record, the
 * baseline and the page committed, by their paths, and the check asserted green after (B13): its record's folder and
 * the command's outcome.
 */
export function writeCommitted(R: JpwbRepo, at: string, run: Omit<FakeRun, 'at'> = {}, more: SweepSeams = {}): { readonly folder: string; readonly o: ReturnType<typeof commandOn> } {
	const o = commandOn(R, ['--write'], seamsAt(R, at, run, more));
	expect(o.report?.outcome, `--write writes: ${o.refused}`).toBe('written');
	const folder = reportedFolder(o);
	R.commit(`the sweep of ${at}`, [`${RECORDS_DIR}/${folder}`, BASELINE_FILE, OPERATIONS_PAGE]);
	expect(control(R), `the commit of --write's output, ${folder}, is green`).toEqual([]);
	return { folder, o };
}

/** An exception of the fixture register, in S5's form: typescript:S1 under a fixture ESLint name, approved by REG-D-900 (the fixture register's first term), with its place and its term. */
export function exceptionEntry(id: string, place: { readonly pinned: Pinned } | { readonly locations: readonly Location[] }, term: Term): Entry {
	return {
		id,
		tool: 'SonarJS',
		rule: { key: 'typescript:S1', eslintName: 'sonarjs/fixture-rule' },
		finding: 'A fixture finding.',
		why: 'A fixture exception.',
		risk: 'None in a fixture.',
		controls: 'The sweep reads its term.',
		approval: { ruling: 'REG-D-900', kind: 'sponsor' },
		owner: 'the toolchain session',
		term,
		...place
	};
}

/** The model's `W` (f8scen.py): `let w = 0;`, with a finding of typescript:S7 on its line; the line fixed; and its identity as a held count keys it. */
export const LINE_W = 'let w = 0; // @S7\n';
export const LINE_W_FIXED = 'let w = 1;\n';
export const HELD_W = 'S7 letw=0;//@S7';

/**
 * The model's `pin` (f8scen.py): a route (b) entry of the fixture register, in S5's form (`exceptionEntry`'s), pinning
 * `findings` of `line` (as it reads, its line end dropped) in `path` until `expiry`, under `key` (typescript:S7, W's,
 * by default), approved by `ruling` (REG-D-900 by default; its ruling is part of an expired item's whole pin, §3).
 */
export function pinEntry(id: string, path: string, line: string, findings: number, expiry: string, by: { readonly key?: string; readonly ruling?: string } = {}): Entry {
	const e = exceptionEntry(id, { pinned: { path, code: line.replace(/\r?\n$/, ''), findings } }, { temporary: true, expiry });
	return { ...e, rule: { ...e.rule, key: by.key ?? 'typescript:S7' }, approval: { ...e.approval, ruling: by.ruling ?? e.approval.ruling } };
}

/** The model's `set_register` (f8scen.py): the work tree's register holding `exceptions` in place of its own, every other key (BASE-001's item too) as it is. */
export function setExceptions(R: JpwbRepo, exceptions: readonly Entry[]): void {
	const register = JSON.parse(R.read(REGISTER_FILE) ?? '{}') as Readonly<Record<string, unknown>>;
	R.write(REGISTER_FILE, `${JSON.stringify({ ...register, exceptions }, null, '\t')}\n`);
}

/**
 * The model's `two_pins` (f8scen.py; the build plan's `twoPins`): the repository, its files and a register holding
 * `pins` committed as the code, then `first`, BASE-001 written beside the pins, and the CONTROL green; a copy of the one
 * base of those files and pins (`baseOf`), made once.
 */
export function twoPins(name: string, files: Readonly<Record<string, string>>, pins: readonly Entry[]): { readonly R: JpwbRepo; readonly code: string; readonly folder: string; readonly data: string } {
	const made = baseOf(`two pins ${JSON.stringify([files, pins])}`, () => {
		const R = jpwbRepo('base');
		for (const [path, text] of Object.entries(files)) R.write(path, text);
		setExceptions(R, pins);
		const code = R.commit('code', [...Object.keys(files), REGISTER_FILE]);
		const { folder, data } = firstCommitted(R, SWEPT_AT, pins);
		expect(control(R), "the data commit of --first's output, the pins beside BASE-001, is green").toEqual([]);
		return { R, code, folder, data };
	});
	return { ...made, R: made.R.copy(name) };
}

// ── --fit's words and its runs (S4; Design F §5.2), the records test's and the area files' ──────────────────────

/** What --fit says of the folders it put back when the index's records then cannot be read: they stay staged, and nothing else is written. */
const stayStaged = (putBack: readonly string[]): string => `the folders it put back stay staged (${putBack.join(', ')}), and the baseline and the page are not written`;

/** What --fit says (Design F §5.2): each refusal with its way out, and each line it prints of what it staged, spelled out here, never imported. */
export const FIT_SAYS = {
	operation: (name: string, way: string): string => `an operation is in progress (${name}, ${way}); then --fit, then commit`,
	sparseRecords: `ENV: a sparse checkout leaves out ${RECORDS_DIR}: include it, then --fit (--fit puts record folders back there)`,
	markers: `${OPERATIONS_PAGE} is without its two markers (<!-- recorded sweeps: begin --> and <!-- recorded sweeps: end -->, each on a line of its own, the end after the begin): put them back where they were and stage the page (git add), then --fit; if the page was cut short, git checkout -- ${OPERATIONS_PAGE} first`,
	unstaged: `${OPERATIONS_PAGE} holds an edit outside its two markers that is not staged (read as LF): stage the page (git add), then --fit`,
	indexPage: `the index's ${OPERATIONS_PAGE} is without its two markers, so the whole page is compared with it, and the work tree's is not the index's: stage the page (git add), then --fit`,
	readHead: (message: string): string => `HEAD's records cannot be read: READ: ${message}; nothing is put back or written`,
	readIndex: (message: string, putBack: readonly string[]): string =>
		`the index's records cannot be read: READ: ${message}; ${putBack.length === 0 ? 'nothing is written' : stayStaged(putBack)}`,
	records: (reds: readonly string[]): string => `the record folders hold uncommitted changes, each named with 6.2a's way out: ${reds.join('; ')}; then --fit`,
	putBack: (folder: string, source: string): string => `sonar:sweep --fit: staged ${RECORDS_DIR}/${folder}/, put back from ${short(source)}\n`,
	staged: (path: string): string => `sonar:sweep --fit: staged ${path}\n`,
	commit: 'sonar:sweep --fit: commit what it staged\n'
} as const;

/**
 * 6.2a's words (Design F §6.2a, F:L614-687), spelled out here, never imported: each stray case's way out (F:L629-663),
 * the frame of each red (its path, then its own way out), and the baseline's and the page's ways out, alone and beside a
 * stray to delete or another line's sweep (F:L664-666, L681-685).
 */
export const STRAY_SAYS = {
	commitOutput: "commit it (the sweep's or --fit's output)",
	commitData: 'commit it (the data commit)',
	commitStaged: 'commit it',
	newerSchema: 'a record of a schema this reader does not know: commit it on the line whose reader wrote it (its folder names the commit), never here',
	secondFirst: "not this tree's output (a second first record): delete the folder; never commit it",
	otherFirst: (c8: string): string => `a first record of another commit (${c8}): not this tree's recorded sweep: delete the folder; never commit it`,
	unheld: (c8: string): string => `the sweep of a commit this clone does not hold (${c8}): delete the folder; never commit it`,
	otherLine: (c8: string, held: string): string =>
		`the sweep of another line (${c8}, held by ${held}): commit it on its swept commit (git stash push -- ${BASELINE_FILE} ${OPERATIONS_PAGE}, git checkout --detach ${c8}, git stash pop, commit), then bring that commit to its line (git merge --ff-only in the worktree that holds the branch, or git update-ref for a wip ref); never commit it here`,
	noLine: (c8: string): string => `the sweep of a commit no local line holds (${c8}): delete the folder; never commit it`,
	junk: "not a record's file: delete it",
	found: 'commit it (the folder is whole with it)',
	notWholeWithIt: "its folder is not whole with it: delete it (6.2b's way out then puts it back or removes it, as 6.2b says)",
	fitOutput: "commit it (--fit's output)",
	redactOutput: "commit it (--redact's output: clause 7's way out)",
	removal: 'removed, as 6.2b says: commit the removal, then --fit',
	differs: (status: string, path: string): string => `differs from HEAD (${status}): git checkout HEAD -- ${path}`,
	uncommitted: (path: string, way: string): string => `RECORDS: uncommitted ${path}: ${way}`,
	ignored: (path: string): string => `RECORDS: a rule ignores ${path}: git check-ignore -v -- ${path} names the rule; then git add -f`,
	operation: (name: string, way: string): string => `RECORDS: an operation is in progress (${name}, ${way}): 6.2a judges the record folders, the baseline and the page once it is done`,
	baseline: {
		edit: `commit the sweep's or --fit's output, or git checkout HEAD -- ${BASELINE_FILE} for a hand edit (it clears a staged edit too)`,
		none: 'commit it with the record --first wrote, or delete it if no sweep wrote it',
		stray: `a stray record's output: git checkout HEAD -- ${BASELINE_FILE}`,
		strayNone: "a stray record's output: delete it (HEAD holds none)",
		there: `that sweep's output: take it with the record (git stash), or git checkout HEAD -- ${BASELINE_FILE}`,
		thereNone: "that sweep's output: take it with the record (git stash), or delete it (HEAD holds none)"
	},
	page: {
		edit: `its cycle lines are not HEAD's: commit the sweep's or --fit's output, or git checkout HEAD -- ${OPERATIONS_PAGE} for a hand edit (it clears a staged edit too)`,
		stray: `its cycle lines are not HEAD's: a stray record's output: git checkout HEAD -- ${OPERATIONS_PAGE}`,
		there: `its cycle lines are not HEAD's: that sweep's output: take it with the record (git stash), or git checkout HEAD -- ${OPERATIONS_PAGE}`
	},
	/** 2b's way out for a folder the work tree's found files make whole (F:L690-694). */
	foundWay: "the work tree's files of the four names, which HEAD's folder lacks, make it proper and whole: commit the file(s) of it the work tree holds (6.2a names each): the folder is whole with them"
} as const;

/** --fit through the command on a fixture's checkout, its report outside the repository: never a scan (its spawn throws), and each rename it makes put in `renames` before it is made. */
export function fitOn(R: JpwbRepo, renames: [string, string][] = []): ReturnType<typeof commandOn> {
	const spawn: Spawn = (args) => {
		throw new Error(`--fit started bun ${args.join(' ')}: it never scans`);
	};
	const rename = (from: string, to: string): void => {
		renames.push([from, to]);
		renameSync(from, to);
	};
	return commandOn(R, ['--fit'], seamsAt(R, SWEPT_AT, {}, { spawn, rename }));
}

/** --fit refused on a fixture's checkout: exit 2 with its report, one reason, and the checkout's status as it was (nothing put back, written or staged); that reason. */
export function fitRefused(R: JpwbRepo, what: string): string {
	const before = R.git('status', '--porcelain', '--untracked-files=all');
	const o = fitOn(R);
	expect([o.code, o.report?.outcome, o.report?.mode, o.report?.reasons.length], `${what}: refused, with one reason: ${o.refused}`).toEqual([EXIT.REFUSED, 'refused', 'fit', 1]);
	expect(R.git('status', '--porcelain', '--untracked-files=all'), `${what}: nothing put back, written or staged`).toBe(before);
	return o.report?.reasons[0] ?? '';
}

// ── Clause 7's machine-path guard's words (S4; Design F §5.5, §6.7), the records test's and the area files' ──────────

/**
 * Clause 7's machine-path guard's words (Design F §5.5, §6.7, F:L753-755), spelled out here, never imported: its red,
 * the folder, the guard's words for the file and its field or line, then its way out: a sweep.json whose version is not
 * proper (PROPER refuses a path field of it, F:L515-516); a file --redact rewrites, a record's run.json, results.json or
 * README.md one deep (F:L517-526); a file that is not a record's, which --redact never rewrites (6.2b's way out for it,
 * F:L520-521, L697); a proper version's sweep.json, which --redact never touches (F:L526, L534-535); and a record's
 * run.json or results.json that does not parse, which --redact cannot rewrite, so that 6.2b's way out for its folder
 * clears it (carry-later 96; F:L522-526).
 */
export const GUARD_SAYS = {
	red: (folder: string, problem: string, way: string): string => `REGISTER/RECORDS: ${folder}: ${problem}: ${way}`,
	improper: 'the version is not proper, git rm -r it',
	redact: '--redact, then commit',
	remove: "not a record's file, which --redact never rewrites: git rm it",
	evidence: "a proper version's sweep.json, which --redact never touches and 6.2b reads as added: no command clears it: tell the lead",
	unparsed: "it does not parse, so --redact cannot rewrite it: 6.2b's way out for its folder clears it"
} as const;

// ── --redact's words and its runs (S4; Design F §5.5, F:L517-535), the records tests' and the area files' ────────────

/**
 * What --redact says (Design F §5.5, F:L517-535): each refusal with its way out, and each line it prints of what it
 * staged, spelled out here, never imported. It is refused as --fit is (F:L518-519): the environment in §6's own words,
 * each other refusal in --fit's form, naming --redact where --fit's name --fit.
 */
export const REDACT_SAYS = {
	operation: (name: string, way: string): string => `an operation is in progress (${name}, ${way}); then --redact, then commit`,
	sparseRecords: `ENV: a sparse checkout leaves out ${RECORDS_DIR}: include it, then --redact (--redact rewrites record files there)`,
	records: (reds: readonly string[]): string => `the record folders hold uncommitted changes, each named with 6.2a's way out: ${reds.join('; ')}; then --redact`,
	readHead: (message: string): string => `HEAD's records cannot be read: READ: ${message}; nothing is rewritten or staged`,
	staged: (path: string): string => `sonar:sweep --redact: staged ${path}\n`,
	commit: 'sonar:sweep --redact: commit what it staged\n',
	nothing: 'sonar:sweep --redact: clause 7 names no record file it rewrites: nothing is written or staged\n'
} as const;

/** --redact through the command on a fixture's checkout, its report outside the repository: never a scan (its spawn throws), and each rename it makes put in `renames` before it is made. */
export function redactOn(R: JpwbRepo, renames: [string, string][] = []): ReturnType<typeof commandOn> {
	const spawn: Spawn = (args) => {
		throw new Error(`--redact started bun ${args.join(' ')}: it never scans`);
	};
	const rename = (from: string, to: string): void => {
		renames.push([from, to]);
		renameSync(from, to);
	};
	return commandOn(R, ['--redact'], seamsAt(R, SWEPT_AT, {}, { spawn, rename }));
}

/** --redact refused on a fixture's checkout: exit 2 with its report, one reason, no file renamed into place, and the checkout's status as it was (nothing rewritten, written or staged); that reason. */
export function redactRefused(R: JpwbRepo, what: string): string {
	const before = R.git('status', '--porcelain', '--untracked-files=all');
	const renames: [string, string][] = [];
	const o = redactOn(R, renames);
	expect([o.code, o.report?.outcome, o.report?.mode, o.report?.reasons.length, renames], `${what}: refused, with one reason, no file renamed into place: ${o.refused}`).toEqual([
		EXIT.REFUSED,
		'refused',
		'redact',
		1,
		[]
	]);
	expect(R.git('status', '--porcelain', '--untracked-files=all'), `${what}: nothing rewritten, written or staged`).toBe(before);
	return o.report?.reasons[0] ?? '';
}
