/**
 * The Sonar engine of record: its files, held to the committed list of its version, and the one command that puts it
 * in its folder (JAN-SONARCM S1d; docs/_working/DESIGN-toolchain-currency.md, Appendix B3).
 *
 * WHY A FOLDER OF ITS OWN. The engine was the SonarLint extension in the IDE's folder until the IDE, on 2026-12-31,
 * replaced it by a version that bundles no JavaScript/TypeScript analyzer. It is now a copy that the IDE neither
 * updates nor deletes, in the folder that `sonarlint.roots` names in `scripts/toolchain/machine-paths.json`. An engine
 * that lies in the IDE's folder after all, by a link or by another spelling, is refused.
 *
 * TWO QUESTIONS. Which folder holds the pinned engine is the runner's own question, answered by the runner's own
 * function (`findEngine`, through baseline.ts's one bridge). Whether its files are the recorded ones is answered here,
 * by `docs/operations/sonar-engine/<version>/files.sha256.tsv`: the files in the folders the runner loads from
 * (`layout`), none missing and none added, each a plain file and never a link, of the listed size and, by `bytes`, of
 * the listed content. The extension's other files are the IDE's, and are not read; its package.json is judged by the
 * versions `findEngine` reads in it, since the IDE writes its own install stamp into it. `toolchain:check` asks by
 * `sizes` at every gate, in well under a second; this command, and `sonar:sweep --write`, ask by `bytes`.
 *
 * `--from <folder>` takes any folder that holds the version: an extension folder, or an unpacked package's. ⚠ The
 * package.json is written last, because `findEngine` takes a folder without one for no engine, so a copy that was
 * stopped is never used. A folder that is there is never written into, and never repaired; it is judged as it is at that
 * moment, and only one that is no engine of record is ever named for removal.
 *
 * usage: bun run scripts/sonar/engine.ts --check | --from <folder>
 * exit:  0 the engine of record is in its folder, byte for byte (--from placed it, or it was there); 1 it is not, and
 *        why; 2 a usage error.
 */

import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { core } from './baseline.js';
import { gitPort, JPWB_ROOT } from './census.js';

type Paths = ReturnType<typeof core.sonarLintPaths>;
type Pins = ReturnType<typeof core.pinsFromMatrix>;
type Engine = ReturnType<typeof core.findEngine>;

/** A repository file's text, by its path from the JPWB root, or undefined where there is none. */
export type ReadText = (rel: string) => string | undefined;

/** How far the files are compared: their names and sizes, or every byte, by sha256. */
export type By = 'sizes' | 'bytes';

interface Listed {
	readonly size: number;
	readonly sha256: string;
}

/** An engine whose files are the listed ones, and that list. */
interface Found {
	readonly engine: Engine;
	readonly listed: ReadonlyMap<string, Listed>;
}

/** The engine that was asked for; or, in words, why there is none. */
export type Judged = Found | { readonly problem: string };

/** One file copied. A seam, so that a test can hand in a copy that fails. */
export type Copy = (from: string, to: string) => void;

/** How an engine gets into its folder, as `toolchain:check` tells a reader whose engine is not there. */
export const PLACE_COMMAND = 'bun run scripts/sonar/engine.ts --from <folder>';
const USAGE = 'usage: bun run scripts/sonar/engine.ts --check | --from <folder>\n';
const PACKAGE = 'package.json';

function textOf(e: unknown): string {
	return e instanceof Error ? e.message : String(e);
}

/** What `judge` answers; an error it throws is the problem, in its own words. */
function inWords(judge: () => Judged): Judged {
	try {
		return judge();
	} catch (e) {
		return { problem: textOf(e) };
	}
}

/** A committed JSON file, parsed; one that is missing or does not parse is an error that names it. */
function parsed(readText: ReadText, rel: string): unknown {
	const text = readText(rel);
	if (text === undefined) throw new Error(`${rel} is missing`);
	try {
		return JSON.parse(text);
	} catch (e) {
		throw new Error(`${rel}: ${textOf(e)}`, { cause: e });
	}
}

/** What the repository says of the engine of record: the versions the matrix pins, where the machine paths look for it, and the folders they call the IDE's. */
function recorded(readText: ReadText): { readonly pins: Pins; readonly paths: Paths; readonly ide: readonly string[] } {
	const pins = core.pinsFromMatrix(parsed(readText, 'scripts/toolchain/matrix.json'));
	const machine = parsed(readText, 'scripts/toolchain/machine-paths.json');
	const paths = core.sonarLintPaths(machine);
	return { pins, paths, ide: (machine as { sonarlint: { ide: readonly string[] } }).sonarlint.ide };
}

/** The committed list of the files of one version of the extension. */
function listFileOf(version: string): string {
	return `docs/operations/sonar-engine/${version}/files.sha256.tsv`;
}

/** The folders in the extension's folder that the runner loads from. Their files are the engine; the rest is the IDE's. */
function partsOf({ layout }: Paths): string[] {
	return [layout.languageServer, layout.jre, layout.analyzers, layout.eslintBridge].map((path) => path.replace(/\/.*/, ''));
}

/** The engine's files in a list's text, each line of which is a path, a size and a sha256, tabs between them. */
function engineFilesOf(text: string, parts: readonly string[]): Map<string, Listed> {
	const out = new Map<string, Listed>();
	for (const line of text.split(/\r?\n/)) {
		const [path = '', size = '', sha256 = ''] = line.split('\t');
		if (parts.some((part) => path.startsWith(`${part}/`))) out.set(path, { size: Number(size), sha256 });
	}
	return out;
}

/** Each entry at or under `rel` in `dir` that is no folder, with its size where it is a plain file. A link is an entry itself, never followed. */
function entriesAt(dir: string, rel: string): (readonly [string, number | undefined])[] {
	const at = lstatSync(join(dir, rel), { throwIfNoEntry: false });
	if (at === undefined) return [];
	if (at.isDirectory()) return readdirSync(join(dir, rel)).flatMap((name) => entriesAt(dir, `${rel}/${name}`));
	return [[rel, at.isFile() ? at.size : undefined]];
}

/** What can be wrong with one file, in the order a refusal tells them. */
const FAULTS = ['missing', 'no plain file', 'not listed', 'of another size', 'of other content'] as const;

/** What is wrong with the file at `path`, or undefined where it is as the list has it. */
function faultOf(dir: string, path: string, here: ReadonlyMap<string, number | undefined>, listed: ReadonlyMap<string, Listed>, by: By): (typeof FAULTS)[number] | undefined {
	if (!here.has(path)) return 'missing';
	const size = here.get(path);
	if (size === undefined) return 'no plain file';
	const file = listed.get(path);
	if (file === undefined) return 'not listed';
	if (size !== file.size) return 'of another size';
	if (by === 'bytes' && core.sha256(readFileSync(join(dir, path))) !== file.sha256) return 'of other content';
	return undefined;
}

/** Each way the engine's files in `dir` differ from the listed ones: how many files, and the first three. */
function differencesOf(dir: string, parts: readonly string[], listed: ReadonlyMap<string, Listed>, by: By): string[] {
	const here = new Map(parts.flatMap((part) => entriesAt(dir, part)));
	const faults = [...new Set([...listed.keys(), ...here.keys()])].map((path) => ({ path, fault: faultOf(dir, path, here, listed, by) }));
	return FAULTS.flatMap((kind) => {
		const paths = faults.filter((f) => f.fault === kind).map((f) => f.path);
		const more = paths.length > 3 ? ', ...' : '';
		return paths.length === 0 ? [] : [`${paths.length} ${kind} (${paths.slice(0, 3).join(', ')}${more})`];
	});
}

/** An engine that `findEngine` found, its files held to the committed list of its version. */
function heldToList(engine: Engine, paths: Paths, readText: ReadText, by: By): Judged {
	const version = engine.versions.extension;
	const list = listFileOf(version);
	const text = readText(list);
	if (text === undefined) return { problem: `${list} is missing, so nothing says which files SonarLint ${version}'s engine has` };
	const listed = engineFilesOf(text, partsOf(paths));
	const differences = differencesOf(engine.dir, partsOf(paths), listed, by);
	if (differences.length > 0) return { problem: `the files in ${basename(engine.dir)} are not the ones ${list} lists: ${differences.join('; ')}` };
	return { engine, listed };
}

/** `findEngine`'s answer. Its error for a package.json that does not parse names no file, so that one is told with the folders it looked in. */
function foundIn(paths: Paths, pins: Pins, where?: Parameters<typeof core.findEngine>[2]): Engine {
	try {
		return core.findEngine(paths, pins, where);
	} catch (e) {
		if (e instanceof SyntaxError) throw new Error(`the package.json of a SonarLint folder under ${paths.roots.join(', ')} does not parse: ${e.message}`, { cause: e });
		throw e;
	}
}

/** Refuses a folder that is one of the IDE's, or lies in one: the IDE updates and deletes what is there. Each is taken as the disk has it, whatever link or spelling leads to it. */
function refuseInIde(folder: string, ide: readonly string[]): void {
	const real = `${realpathSync.native(folder)}${sep}`;
	for (const named of ide) {
		const at = core.expandRoot(named, process.env, homedir());
		if (at !== undefined && existsSync(at) && real.startsWith(`${realpathSync.native(at)}${sep}`)) {
			throw new Error(`${folder} lies in the IDE's folder ${named}, where the IDE updates and deletes engines: this one needs a folder of its own`);
		}
	}
}

/** The engine of record in its own folder: the pinned version as the runner finds it, outside the IDE's folders, and then its files. */
export function engineOfRecord(readText: ReadText, by: By): Judged {
	return inWords(() => {
		const { pins, paths, ide } = recorded(readText);
		const engine = foundIn(paths, pins);
		refuseInIde(engine.dir, ide);
		return heldToList(engine, paths, readText, by);
	});
}

/** The folder `from`, whatever its name, read as the runner reads an extension's folder, and then its files, by their bytes. */
function engineIn(from: string, readText: ReadText): Judged {
	const judged = inWords(() => {
		const { pins, paths } = recorded(readText);
		const dir = realpathSync.native(from); // as the disk spells it: `findEngine` compares the name letter for letter
		const name = basename(dir).replaceAll(/[$()*+.?[\\\]^{|}]/g, (c) => `\\${c}`);
		const engine = foundIn({ ...paths, roots: ['%FROM%'], extensionDir: `^${name}$` }, pins, { env: { FROM: dirname(dir) } });
		return heldToList(engine, paths, readText, 'bytes');
	});
	return 'problem' in judged ? { problem: judged.problem.replace('%FROM%', dirname(from)) } : judged;
}

/** The source's listed files copied into the new folder `target` and compared there, and then its package.json, which makes the folder an engine. */
function copied(source: Found, target: string, readText: ReadText, copy: Copy): Judged {
	const from = source.engine.dir;
	return inWords(() => {
		for (const path of source.listed.keys()) {
			mkdirSync(dirname(join(target, path)), { recursive: true });
			copy(join(from, path), join(target, path));
		}
		const arrived = heldToList({ ...source.engine, dir: target }, recorded(readText).paths, readText, 'bytes');
		if ('problem' in arrived) return arrived;
		copy(join(from, PACKAGE), join(target, PACKAGE));
		return engineOfRecord(readText, 'sizes');
	});
}

/** What stands in the way where the engine's folder `target` could not be made, for the reason `why`. A folder that is there is judged as it is now: another run may have finished it since. */
function unmade(target: string, why: string, readText: ReadText): Judged {
	const cannot = `the engine's folder cannot be made (${why})`;
	if (!existsSync(target)) return { problem: `${cannot}. No file was written` };
	const there = engineIn(target, readText);
	if (!('problem' in there)) return engineOfRecord(readText, 'bytes');
	return {
		problem: `${cannot}, and what is there is not the engine of record (${there.problem}): a copy that was stopped, one still being made, or files changed since. No file was written; where no copy is being made and nothing in that folder is needed, remove it and run this again`
	};
}

/** What a failed copy's reader is told: why it failed, and whether the folder it had begun could be taken back. */
function takenBack(target: string, why: string): string {
	try {
		rmSync(target, { recursive: true });
		return `the copy was taken back, and nothing is left of it: ${why}`;
	} catch (e) {
		return `the copy failed: ${why}. What it had copied is still in ${target}, and could not be removed (${textOf(e)}): remove that folder and run this again`;
	}
}

/** The engine in `from` placed in the folder of the engine of record; or why it was not. */
function place(from: string, readText: ReadText, copy: Copy): Judged {
	return inWords(() => {
		const { paths, ide } = recorded(readText);
		const source = engineIn(from, readText);
		if ('problem' in source) return { problem: `${from} is not the engine of record: ${source.problem}` };
		const root = paths.roots[0] ?? '';
		const home = core.expandRoot(root, process.env, homedir());
		if (home === undefined) return { problem: `${root}, the engine's folder in the machine paths, names no folder on this machine` };
		const target = join(home, `sonarsource.sonarlint-vscode-${source.engine.versions.extension}`);
		try {
			mkdirSync(home, { recursive: true });
			refuseInIde(home, ide);
			mkdirSync(target); // the claim: of two copies begun at once, only one makes the folder
		} catch (e) {
			return unmade(target, textOf(e), readText);
		}
		const placed = copied(source, target, readText, copy);
		return 'problem' in placed ? { problem: takenBack(target, placed.problem) } : placed;
	});
}

const copyOne: Copy = (from, to) => copyFileSync(from, to);

export function main(argv: readonly string[], out: (s: string) => void, root = JPWB_ROOT, copy: Copy = copyOne): number {
	const [flag, folder] = argv;
	const wanted = flag === '--check' ? 1 : 2;
	if ((flag !== '--check' && flag !== '--from') || argv.length !== wanted) {
		out(USAGE);
		return 2;
	}
	const readText = gitPort(root).readWorkTree;
	const here = engineOfRecord(readText, 'bytes');
	const placing = folder !== undefined && 'problem' in here;
	const found = placing ? place(resolve(folder), readText, copy) : here;
	if ('problem' in found) {
		out(`sonar engine: ${found.problem}\n`);
		return 1;
	}
	const { dir, versions } = found.engine;
	out(`sonar engine: SonarLint ${versions.extension} (SonarJS ${versions.sonarjs}) ${placing ? 'placed in' : 'is in'} ${dir}: ${found.listed.size} files, each as ${listFileOf(versions.extension)} lists it\n`);
	return 0;
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2), (s) => process.stdout.write(s));
