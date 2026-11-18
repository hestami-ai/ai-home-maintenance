/**
 * `bun run sonar:census` — writes `scripts/sonar/scope-census.json`, the Sonar scope's census, from
 * `sonar-project.properties` and the tracked files (JAN-SONARCM D-1, V-3(a); roadmap S1).
 *
 * Run it after adding, removing or renaming a file in the scope's four roots, and commit the result:
 * `verif/sonar-runner.test.ts` fails, naming the file, while the census differs from what the properties select.
 *
 * usage: bun run sonar:census [--check]
 * exit:  0 written (or, with --check, already fresh); 1 with --check, the census is stale (each difference printed).
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gitOut } from './git.js';
import { CENSUS_FILE, censusDrift, censusOf, PROPERTIES_FILE, renderCensus, type Census } from './scope.js';

export const JPWB_ROOT = fileURLToPath(new URL('../..', import.meta.url));

/** The tracked files under `root`, relative to it, `/`-separated (git's own form), through the tooling's one git site (`git.ts`). */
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
