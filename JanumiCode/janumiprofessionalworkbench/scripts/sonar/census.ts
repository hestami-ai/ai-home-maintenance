/**
 * `bun run sonar:census` — writes `scripts/sonar/scope-census.json`, the Sonar scope's census, from
 * `sonar-project.properties` and the tracked files (JAN-SONARCM D-1, V-3(a); roadmap S1).
 *
 * Run it after adding, removing or renaming a file in the scope's four roots, and commit the result:
 * `verif/sonar-runner.test.ts` fails, naming the file, while the census differs from what the properties select.
 *
 * It also holds the one place JAN-SONARCM's TypeScript tooling runs git (S4; Design F §6): `gitOut` for a short text
 * answer, `gitStatus` for a question git answers by its exit status, and `gitBytes` for an answer read as bytes with no
 * cap, each in git's cleaned environment (ENV-5), with no optional lock and no replace ref (ENV-2); and the `GitPort`
 * the sweep, the monthly step and the CONTROL read git through (`gitPort`, and `answeringOnce`, which asks each
 * question once in a run).
 *
 * usage: bun run sonar:census [--check]
 * exit:  0 written (or, with --check, already fresh); 1 with --check, the census is stale (each difference printed).
 */

import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { core } from './baseline.js';
import { CENSUS_FILE, censusDrift, censusOf, PROPERTIES_FILE, renderCensus, type Census } from './scope.js';

export const JPWB_ROOT = fileURLToPath(new URL('../..', import.meta.url));

/**
 * The variables git's environment for this tooling leaves out, and that environment (ENV-5): runner-core.cjs's, one
 * definition, re-exported, so that the runner (Node) and this tooling (Bun) run git alike (S4, Design F §9; B7-13).
 */
export const GIT_VARIABLES_LEFT_OUT: readonly string[] = core.GIT_VARIABLES_LEFT_OUT;
export const gitEnvironment = core.gitEnvironment;

/**
 * What every git call of this tooling begins with: no optional lock, so that a read never writes the index, and no
 * replace ref, so that every question is asked of the objects as they were committed (Design F §6; ENV-2).
 */
export const GIT_GLOBAL_OPTIONS = ['--no-optional-locks', '--no-replace-objects'] as const;

/** A git call's answer: its exit status (null when git ran to no exit), its output and its error, as text. */
export interface GitAnswer {
	readonly status: number | null;
	readonly out: string;
	readonly err: string;
}

/** The 64 MiB a text answer may take. */
const TEXT_BUFFER = 64 * 1024 * 1024;

/** git in `root`, in git's environment for the tooling, after GIT_GLOBAL_OPTIONS: its output as bytes. */
function runGit(root: string, args: readonly string[], input: string | Uint8Array | undefined, maxBuffer: number): SpawnSyncReturns<Buffer> {
	// S4036: kept - repository tooling asks the operator's own git, found on PATH, about the tree; a fixed path would tie the tooling to one machine (V-2).
	return spawnSync('git', ['-C', root, ...GIT_GLOBAL_OPTIONS, ...args], { input, maxBuffer, windowsHide: true, env: gitEnvironment() });
}

/** What a failed call says: the spawn's error, or git's. */
function failureOf(r: SpawnSyncReturns<Buffer>): string {
	return r.error?.message ?? r.stderr?.toString('utf8') ?? '';
}

/**
 * git's output in `root` for `args`, for a short text answer; throws, naming the command, when git exits with anything
 * but 0. With gitStatus and gitBytes beside it, the one place JAN-SONARCM's TypeScript tooling runs git: S1 kept it
 * here for the census, and S4's sweep, check and monthly run import it from here rather than add their own (roadmap
 * S4, J6; Design F §6).
 */
export function gitOut(root: string, args: readonly string[]): string {
	const r = runGit(root, args, undefined, TEXT_BUFFER);
	if (r.error !== undefined || r.status !== 0) throw new Error(`git ${args.join(' ')} failed in ${root}: ${failureOf(r)}`);
	return r.stdout.toString('utf8');
}

/**
 * git's answer in `root` for a call decided by its exit status (`git check-ignore`, `git merge-base --is-ancestor`,
 * `git cat-file -e`): the status with the output, and never a throw, so that each caller reads 0, 1 and anything else
 * as its own words say (Design F §6; B6-8: gitOut would refuse every sweep on check-ignore's 1). A call that ran to no
 * exit has the status null.
 */
export function gitStatus(root: string, args: readonly string[], input?: string): GitAnswer {
	const r = runGit(root, args, input, TEXT_BUFFER);
	return { status: r.error === undefined ? r.status : null, out: r.stdout?.toString('utf8') ?? '', err: failureOf(r) };
}

/**
 * git's output in `root` as bytes, for `cat-file --batch`: its input on stdin, no encoding, and no fixed cap on its
 * output (Bun's and Node's default of 1 MiB failed at the fourth record: R5-2); throws, naming the command, when git
 * exits with anything but 0 (Design F §6).
 */
export function gitBytes(root: string, args: readonly string[], input?: string | Uint8Array): Buffer {
	const r = runGit(root, args, input, Infinity);
	if (r.error !== undefined || r.status !== 0) throw new Error(`git ${args.join(' ')} failed in ${root}: ${failureOf(r)}`);
	return r.stdout;
}

/** One checkout's git and work tree, as the history reader, the CONTROL and the sweep read them. */
export interface GitPort {
	/** The checkout's JPWB root. */
	readonly root: string;
	out(args: readonly string[]): string;
	status(args: readonly string[], input?: string): GitAnswer;
	bytes(args: readonly string[], input?: string | Uint8Array): Buffer;
	/** A file's text in the work tree, as UTF-8, or undefined where the work tree holds no file there. */
	readWorkTree(rel: string): string | undefined;
}

/** The errors that mean the work tree holds no file at a path. */
const NO_FILE = new Set(['ENOENT', 'ENOTDIR', 'EISDIR']);

/** The production wrappers in `root`: the port the CONTROL and the sweep both use. */
export function gitPort(root: string): GitPort {
	return {
		root,
		out: (args) => gitOut(root, args),
		status: (args, input) => gitStatus(root, args, input),
		bytes: (args, input) => gitBytes(root, args, input),
		readWorkTree: (rel) => {
			try {
				return readFileSync(join(root, rel), 'utf8');
			} catch (e) {
				if (NO_FILE.has((e as NodeJS.ErrnoException).code ?? '')) return undefined;
				throw e;
			}
		}
	};
}

/** An answer kept for a question: the value, or the failure. */
type Kept = { readonly value: unknown } | { readonly failure: unknown };

/**
 * A port that asks git each question once (ENV-2: each question asked once in a run): a question is its wrapper, its
 * arguments and its input's bytes, and its first answer, or its first failure, is given again. The work tree is no
 * question to git, and is read each time. One reading takes one; `--fit` takes a fresh one after its restore.
 */
export function answeringOnce(port: GitPort): GitPort {
	const kept = new Map<string, Kept>();
	const once = <T>(question: readonly unknown[], ask: () => T): T => {
		const key = JSON.stringify(question);
		let k = kept.get(key);
		if (k === undefined) {
			try {
				k = { value: ask() };
			} catch (error_) {
				k = { failure: error_ };
			}
			kept.set(key, k);
		}
		if ('failure' in k) throw k.failure;
		return k.value as T;
	};
	const bytesOf = (input: string | Uint8Array | undefined): string => Buffer.from(input ?? '').toString('base64');
	return {
		root: port.root,
		out: (args) => once(['out', args], () => port.out(args)),
		status: (args, input) => once(['status', args, bytesOf(input)], () => port.status(args, input)),
		bytes: (args, input) => once(['bytes', args, bytesOf(input)], () => port.bytes(args, input)),
		readWorkTree: (rel) => port.readWorkTree(rel)
	};
}

/** The tracked files under `root`, relative to it, `/`-separated (git's own form). */
export function trackedFiles(root: string): string[] {
	return gitOut(root, ['ls-files', '-z']).split('\0').filter((p) => p !== '');
}

export function freshCensus(root: string): Census {
	return censusOf(readFileSync(join(root, PROPERTIES_FILE), 'utf8'), trackedFiles(root));
}

function main(): number {
	const fresh = freshCensus(JPWB_ROOT);
	const path = join(JPWB_ROOT, CENSUS_FILE);
	if (process.argv.includes('--check')) {
		const committed = JSON.parse(readFileSync(path, 'utf8')) as Census;
		const drift = censusDrift(committed, fresh);
		for (const d of drift) console.error(d);
		if (drift.length === 0) console.log(`${CENSUS_FILE}: fresh (${fresh.counts.files} files, ${fresh.tsconfigs.length} tsconfigs)`);
		return drift.length === 0 ? 0 : 1;
	}
	writeFileSync(path, renderCensus(fresh));
	console.log(`${CENSUS_FILE}: ${fresh.counts.files} files, ${fresh.tsconfigs.length} tsconfigs, by root ${JSON.stringify(fresh.counts.byRoot)}`);
	return 0;
}

if (import.meta.main) process.exit(main());
