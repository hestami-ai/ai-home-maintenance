/**
 * The one place JAN-SONARCM's TypeScript tooling runs git (roadmap S4): the census's tracked files, and the sweep's
 * and the monthly run's tree, commits and renames. S1's kept site moved here from `census.ts`, so that every caller
 * shares it rather than adding its own.
 */

import { spawnSync } from 'node:child_process';

/** git's output in `root` for `args`; throws, naming the command, when git fails. */
export function gitOut(root: string, args: readonly string[]): string {
	// S4036: kept - repository tooling asks the operator's own git, found on PATH, about the tree; a fixed path would tie the tooling to one machine (V-2).
	const r = spawnSync('git', ['-C', root, '--no-optional-locks', ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true });
	if (r.error !== undefined || r.status !== 0) throw new Error(`git ${args.join(' ')} failed in ${root}: ${r.error?.message ?? r.stderr}`);
	return r.stdout;
}
