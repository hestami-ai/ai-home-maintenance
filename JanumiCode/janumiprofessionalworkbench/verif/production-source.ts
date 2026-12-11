// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 (the lead's answer to round 1b's question 8: paired guards share one definition) — THE PRODUCTION SOURCE,
// ONE DEFINITION, for the censuses that read it whole: `string-fallback-census.test.ts` (`REG-F-658`) and `copy-site-census.test.ts` (`REG-F-662`).
// · THE SCOPE (the survey's search S7): every `.ts` file under `apps`, `packages` and `scripts`; dependencies and build output left out — a folder named
//   `node_modules`, `dist`, `.svelte-kit` or `build`, at any depth; the tests (`*.test.ts`) and the mutation ledger (`scripts/mutants/ledger.ts`) left out.
//   475 files at this package's base (`b369669c`).
// · Each path `/`-separated and relative to the package root; the list in code-unit order.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The package root, which every path of the scope is relative to. */
export const PACKAGE_ROOT = fileURLToPath(new URL('../', import.meta.url));

/** The trees the scope reads. */
const SOURCE_TREES: readonly string[] = ['apps', 'packages', 'scripts'];

/** Never source, at any depth: dependencies and build output. */
export const NOT_SOURCE: ReadonlySet<string> = new Set(['node_modules', 'dist', '.svelte-kit', 'build']);

/** The mutation ledger: the runner's source, never the product's. */
export const LEDGER = 'scripts/mutants/ledger.ts';

/** THE SCOPE — the production `.ts` files under `apps`, `packages` and `scripts`, the tests and the ledger left out (see the header). */
export function productionFiles(): string[] {
	const out: string[] = [];
	const walk = (dir: string, rel: string): void => {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			const path = `${rel}/${entry.name}`;
			if (entry.isDirectory()) {
				if (!NOT_SOURCE.has(entry.name)) walk(join(dir, entry.name), path);
			} else if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts') && path !== LEDGER) out.push(path);
		}
	};
	for (const top of SOURCE_TREES) walk(join(PACKAGE_ROOT, top), top);
	return out.sort((a, b) => Number(a > b) - Number(a < b));
}
