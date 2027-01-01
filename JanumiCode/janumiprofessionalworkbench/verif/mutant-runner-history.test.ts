// THE RUNNER ASKS AN ENTRY'S HISTORY BEFORE IT TOUCHES A FILE (`JAN-VERIF`; design D107, package L17c-7).
//
// `control-verdict.test.ts` drives `historyVerdict` itself. That `scripts/mutants/run.ts` asks it, and acts on the answer, was held by
// nothing: the runner has no exports and starts as it is loaded, so no suite can import it. Here it runs whole, as a program, in a small
// repository of its own whose ledger holds one entry of each history and one ordinary entry.
//
// ⚠ NO ENTRY'S ANCHOR IS IN THE FILE IT NAMES, and that is what keeps this quick and offline: a runner that did not ask would answer
// UNANCHORED at once, before it starts a compiler or a suite.
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, expect, it } from 'vitest';

const RUNNER = fileURLToPath(new URL('../scripts/mutants/', import.meta.url));
const SAMPLE = 'export const kept = 1;\n';
const HISTORIES = {
	'a-retired-one': { supersededBy: 'the-later-one — the check moved' },
	'b-duplicate-one': { duplicateOf: 'the-first-one — the same change' },
	'c-abolished-one': { abolishedBy: 'REG-X-001 — the check is gone' },
	'd-defended-one': { defensiveEvidenceBy: 'REG-X-002 — approved' }
};

let root = '';
beforeAll(() => {
	root = mkdtempSync(join(tmpdir(), 'jpwb-mutant-runner-'));
	mkdirSync(join(root, 'scripts', 'mutants'), { recursive: true });
	for (const name of ['packages', 'apps', 'verif']) {
		mkdirSync(join(root, name));
		writeFileSync(join(root, name, 'sample.ts'), SAMPLE);
	}
	for (const file of readdirSync(RUNNER))
		if (file.endsWith('.ts') && file !== 'ledger.ts') copyFileSync(join(RUNNER, file), join(root, 'scripts', 'mutants', file));
	const entry = (id: string, history: object) => ({
		id,
		file: 'packages/sample.ts',
		find: 'a line that is not in the file',
		replace: 'another',
		expectRed: ['verif/sample.test.ts'],
		why: 'none',
		source: 'none',
		...history
	});
	const entries = [...Object.entries(HISTORIES).map(([id, history]) => entry(id, history)), entry('e-ordinary-one', {})];
	writeFileSync(
		join(root, 'scripts', 'mutants', 'ledger.ts'),
		`import { historyVerdict } from './verdict.js';\nexport const DECLARED_MUTANTS = ${JSON.stringify(entries)};\n` +
			'export const isHistory = (m: object) => historyVerdict(m) !== null;\n'
	);
	for (const args of [['init', '-q'], ['add', '.']]) expect(run('git', args).status).toBe(0);
});
afterAll(() => {
	rmSync(root, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
});

/** The parent's own git and runner settings must not reach a repository that is not the parent's. */
function run(command: string, args: readonly string[]) {
	const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(GIT_|MUTANTS_|RPH_MUTANT)/.test(name)));
	return spawnSync(command, args, { cwd: root, encoding: 'utf8', env });
}
/** What the runner said of each entry: its verdict, its id and its words. */
const said = (stdout: string): string[] =>
	stdout
		.split('\n')
		.filter((line) => /^[A-Z_]+ +[a-e]-[a-z]+-one /.test(line))
		.map((line) => line.replace(/ +/g, ' ').trimEnd());

it('L17c-7: the mutation runner tells an entry kept as a history as one, and never applies it', () => {
	const histories = run('bun', ['scripts/mutants/run.ts', ...Object.keys(HISTORIES)]);
	expect(said(histories.stdout)).toEqual([
		'RETIRED a-retired-one superseded by the-later-one',
		'DUPLICATE b-duplicate-one same mutation as the-first-one',
		'ABOLISHED c-abolished-one abolished by REG-X-001',
		'DEFENSIVE_EVIDENCE d-defended-one defensive evidence under REG-X-002'
	]);
	expect({ status: histories.status, stderr: histories.stderr }).toEqual({ status: 0, stderr: '' });
	expect(readFileSync(join(root, 'packages', 'sample.ts'), 'utf8')).toBe(SAMPLE);
});

it('L17c-7: the mutation runner judges an entry that is no history by its anchor', () => {
	const ordinary = run('bun', ['scripts/mutants/run.ts', 'e-ordinary-one']);
	expect(said(ordinary.stdout)).toEqual([expect.stringMatching(/^UNANCHORED e-ordinary-one /)]);
	expect(ordinary.status).toBe(1);
});
