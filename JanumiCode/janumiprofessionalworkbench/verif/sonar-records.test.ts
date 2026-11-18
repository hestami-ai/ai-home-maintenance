/**
 * The engine baseline and its records (JAN-SONARCM D-4, V-15, J1 to J6; roadmap S4 and §6's Baseline checks), and the
 * monthly run the gate starts when the sweep is due (the sponsor's ruling of 2026-11-18).
 *
 * The engine never runs here. Each red is a synthetic run, baseline, history or claim, and fails alone, with its own
 * message, beside the CONTROL on the real tree. The real engine's runs are one-off proofs, saved with their
 * transcripts in the commit message (roadmap §1).
 *
 * THE CONTROL holds in both of S4's commits, and can fail in each. Before the first sweep there is no engine
 * baseline, no BASE item in the register and no sweep record. After it, the baseline holds its form, its first
 * version is exactly its approved record's counts, no count is above its last sweep's, each block is the record it
 * names, every entry names a tracked file, counts only fall across its history, and no record holds a machine path.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { claimHolds, runDue, STALE_CLAIM_MS, type Claim, type ClaimStore, type DueDeps } from '../scripts/monthly-due.js';
import {
	BASELINE_FILE,
	countsOf,
	dueDate,
	ENGINE_FIELDS,
	EXPECTATIONS_MEASURED_UNDER,
	expectedNotAnalysed,
	firstBaseline,
	machinePathLines,
	nextBaseline,
	notAnalysedCheck,
	OPERATIONS_PAGE,
	parseBaseline,
	prunedBaseline,
	RECORDS_DIR,
	renderBaseline,
	riseProblems,
	scopeSettingsHash,
	untrackedEntries,
	writeProblems,
	type Baseline,
	type FileResult,
	type Provenance
} from '../scripts/sonar/baseline.js';
import type { Register } from '../scripts/sonar/exceptions.js';
import {
	CYCLE_MARKER,
	cycleLine,
	expiredExceptions,
	modeProblem,
	parseRenames,
	renderReadme,
	RUN_SCHEMA,
	runProblems,
	withCycleLine,
	type RunRecord,
	type SweepSummary
} from '../scripts/sonar/sweep.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (rel: string): string => readFileSync(join(ROOT, rel), 'utf8');
const load = createRequire(import.meta.url);
const core = load('../scripts/sonar/runner-core.cjs') as typeof import('../scripts/sonar/runner-core.cjs');

// ── Fixtures ─────────────────────────────────────────────────────────────────────────────────────────────────────

const ENGINE = { extension: '6.3.0', languageServer: '6.3.0.79979', sonarjs: '14.4.0.46458', jre: '21.0.12.1' };
const hash = (c: string): string => c.repeat(64);

function prov(more: Partial<Provenance> = {}): Provenance {
	return {
		record: `${RECORDS_DIR}/sweep-2026-11-18`,
		commit: 'a'.repeat(40),
		date: '2026-11-18',
		engine: { ...ENGINE },
		node: '24.22.3',
		ruleSet: hash('1'),
		census: hash('2'),
		scopeSettings: hash('3'),
		...more
	};
}

/** A result with the given count of each rule, its bytes' hash given. */
function ok(counts: Record<string, number>, sha = 'x'): FileResult {
	const findings = Object.entries(counts).flatMap(([rule, n]) => Array.from({ length: n }, (_, i) => ({ rule, line: i + 1, message: `${rule} at ${i + 1}` })));
	return { status: 'ok', sha256: sha, findings };
}

function notAnalysedResult(reason: string): FileResult {
	return { status: 'not analysed', reason, findings: [] };
}

/** A copy that shares nothing with its source. */
function copy<T>(v: T): T {
	return structuredClone(v);
}

/** A first baseline whose two blocks are distinct objects, so that a red can change one alone. */
function baseline(files: Baseline['files'], notAnalysed: Baseline['notAnalysed'] = {}): Baseline {
	return { ...firstBaseline(prov(), notAnalysed, files), lastSweep: prov() };
}

// ── The real tree, first ─────────────────────────────────────────────────────────────────────────────────────────

function git(args: readonly string[]): { ok: boolean; out: string } {
	const r = spawnSync('git', ['-C', ROOT, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
	return { ok: r.status === 0, out: r.stdout ?? '' };
}

function blobAt(rev: string, path: string): string | undefined {
	const r = git(['show', `${rev}:./${path}`]);
	return r.ok ? r.out : undefined;
}

function parsed(text: string, where: string): Baseline {
	const p = parseBaseline(text);
	if (p.baseline === undefined) throw new Error(`${where}: ${p.problems.join('; ')}`);
	return p.baseline;
}

function renamesBetween(from: string, to?: string): Map<string, string> {
	return parseRenames(git(['diff', '-M', '--name-status', '--relative', from, ...(to === undefined ? [] : [to])]).out);
}

function recordFiles(): string[] {
	const dir = join(ROOT, RECORDS_DIR);
	return readdirSync(dir)
		.filter((d) => d.startsWith('sweep-'))
		.flatMap((d) => readdirSync(join(dir, d)).map((f) => `${RECORDS_DIR}/${d}/${f}`));
}

function recordedResults(record: string): Record<string, FileResult> {
	return JSON.parse(read(`${record}/results.json`)) as Record<string, FileResult>;
}

function recordProblems(block: string, p: Provenance): string[] {
	const run = JSON.parse(read(`${p.record}/run.json`)) as RunRecord & { schema?: string };
	const out: string[] = [];
	if (run.tree?.head !== p.commit) out.push(`${block}: its record ran on ${run.tree?.head}, not ${p.commit}`);
	for (const f of ENGINE_FIELDS) if (run.engine?.[f] !== p.engine[f]) out.push(`${block}: its record ran ${f} ${run.engine?.[f]}, not ${p.engine[f]}`);
	if (run.ruleSet?.sha256 !== p.ruleSet) out.push(`${block}: its record's rule set is not the block's`);
	if (run.census?.sha256 !== p.census) out.push(`${block}: its record's census is not the block's`);
	if (run.schema !== RUN_SCHEMA || run.tree?.uncommittedPaths !== 0) out.push(`${block}: its record is not a finished ${RUN_SCHEMA} run of a clean tree`);
	return out;
}

/** Every rise across the baseline file's history, each version against each parent, and the working tree against HEAD. */
function historyRises(current: Baseline): string[] {
	const out: string[] = [];
	for (const line of git(['log', '--format=%H %P', '--', BASELINE_FILE]).out.split('\n')) {
		const [commit, ...parents] = line.trim().split(' ');
		if (commit === undefined || commit === '') continue;
		const later = parsed(blobAt(commit, BASELINE_FILE) ?? '', commit);
		for (const parent of parents) {
			const text = blobAt(parent, BASELINE_FILE);
			if (text !== undefined) out.push(...riseProblems(parsed(text, parent), later, renamesBetween(parent, commit), `${commit.slice(0, 8)} against ${parent.slice(0, 8)}`));
		}
	}
	const head = blobAt('HEAD', BASELINE_FILE);
	if (head !== undefined) out.push(...riseProblems(parsed(head, 'HEAD'), current, renamesBetween('HEAD'), 'the working tree against HEAD'));
	return out;
}

/** The first version of the baseline whose approved block is today's: the earliest commit with it, or the working tree. */
function firstApprovedVersion(current: Baseline): Baseline {
	const commits = git(['log', '--format=%H', '--', BASELINE_FILE]).out.split('\n').filter((c) => c.trim() !== '').reverse();
	for (const c of commits) {
		const v = parsed(blobAt(c, BASELINE_FILE) ?? '', c);
		if (JSON.stringify(v.approved) === JSON.stringify(current.approved)) return v;
	}
	return current;
}

describe('the real tree (the CONTROL)', () => {
	const registerJson = JSON.parse(read('docs/operations/sonar-exceptions.json')) as Register;
	const page = read(OPERATIONS_PAGE);

	it("§9 of the operations page holds the line each recorded sweep's line is appended under", () => {
		expect(page.split('\n')).toContain(CYCLE_MARKER);
	});

	it('the SonarJS the expected-not-analysed rules were measured under is the matrix\'s pin, so an engine change measures them again', () => {
		const pins = core.pinsFromMatrix(JSON.parse(read('scripts/toolchain/matrix.json')));
		expect(EXPECTATIONS_MEASURED_UNDER).toBe(pins.sonarjs);
	});

	it('CONTROL — the baseline and its records hold together, or, before the first sweep, none of them exists', () => {
		if (!existsSync(join(ROOT, BASELINE_FILE))) {
			expect(registerJson.baselines).toEqual([]);
			expect(recordFiles()).toEqual([]);
			return;
		}
		const text = read(BASELINE_FILE);
		const b = parsed(text, BASELINE_FILE);
		expect(renderBaseline(b), 'the baseline is in its one form').toBe(text);
		expect(registerJson.baselines.map((x) => [x.id, x.file])).toEqual([['BASE-001', BASELINE_FILE]]);
		expect([...recordProblems('approved', b.approved), ...recordProblems('lastSweep', b.lastSweep)]).toEqual([]);
		expect(firstApprovedVersion(b).files, 'the first version is exactly its approved record\'s counts (BASE-001)').toEqual(countsOf(recordedResults(b.approved.record)));
		const last = recordedResults(b.lastSweep.record);
		const lastCounts = countsOf(last);
		const above = Object.entries(b.files).flatMap(([file, rules]) =>
			last[file]?.status !== 'ok' ? [] : Object.entries(rules).filter(([rule, n]) => n > (lastCounts[file]?.[rule] ?? 0)).map(([rule]) => `${file} ${rule}`)
		);
		expect(above, 'no count above its last sweep\'s').toEqual([]);
		expect(Object.keys(b.notAnalysed).sort(), 'the files not analysed are the last sweep\'s').toEqual(
			Object.entries(last)
				.filter(([, r]) => r.status !== 'ok')
				.map(([f]) => f)
				.sort()
		);
		expect(untrackedEntries(b, new Set(git(['ls-files']).out.split('\n').filter((f) => f !== '')))).toEqual([]);
		expect(historyRises(b)).toEqual([]);
		expect(recordFiles().flatMap((f) => machinePathLines(read(f)).map((n) => `${f}:${n}`))).toEqual([]);
		for (const p of [b.approved, b.lastSweep]) expect(page).toContain(`(sonar-cycles/${p.record.slice(RECORDS_DIR.length + 1)}/README.md)`);
	});
});

// ── V-15: what a baseline was taken under ────────────────────────────────────────────────────────────────────────

describe('V-15 on S4\'s records: a baseline says what it was taken under, and a write needs the same', () => {
	it('CONTROL — a baseline with every field holds its form, and renders in one form, paths and rules in code-point order', () => {
		const b = baseline({ 'scripts/a.ts': { 'typescript:S3776': 2 } });
		expect(parseBaseline(renderBaseline(b))).toEqual({ baseline: b, problems: [] });
		const text = renderBaseline(baseline({ 'z.ts': { 'typescript:S2': 1, 'javascript:S1': 1 }, 'a.ts': { 'typescript:S1': 1 } }));
		expect([text.indexOf('"a.ts"') < text.indexOf('"z.ts"'), text.indexOf('"javascript:S1"') < text.indexOf('"typescript:S2"'), text.endsWith('}\n')]).toEqual([true, true, true]);
	});

	for (const field of ['sonarjs', 'jre', 'languageServer'] as const) {
		it(`PREDICTED RED — a baseline with no ${field} version in what it was approved under`, () => {
			const b = copy(baseline({})) as unknown as { approved: { engine: Record<string, string> } };
			b.approved.engine[field] = '';
			expect(parseBaseline(JSON.stringify(b)).problems).toEqual([`${BASELINE_FILE}: "approved.engine" has no ${field} version`]);
		});
	}

	it("PREDICTED RED — a baseline with no rule set's hash, and one with no census's hash", () => {
		const noRules = copy(baseline({})) as unknown as { lastSweep: Record<string, unknown> };
		delete noRules.lastSweep.ruleSet;
		expect(parseBaseline(JSON.stringify(noRules)).problems).toEqual([`${BASELINE_FILE}: "lastSweep.ruleSet" is not the rule set's hash`]);
		const noCensus = copy(baseline({})) as unknown as { approved: Record<string, unknown> };
		noCensus.approved.census = 'not a hash';
		expect(parseBaseline(JSON.stringify(noCensus)).problems).toEqual([`${BASELINE_FILE}: "approved.census" is not the census's hash`]);
	});

	it('PREDICTED RED — a write under another SonarJS, another JRE, another language server', () => {
		const b = baseline({});
		const reason = 'a re-baseline, which needs its own ruling (D-4) and its own package';
		expect(writeProblems(b, prov({ engine: { ...ENGINE, sonarjs: '14.5.0.1' } }))).toEqual([`the baseline was taken under sonarjs 14.4.0.46458, and this sweep ran 14.5.0.1: ${reason}`]);
		expect(writeProblems(b, prov({ engine: { ...ENGINE, jre: '21.0.13' } }))).toEqual([`the baseline was taken under jre 21.0.12.1, and this sweep ran 21.0.13: ${reason}`]);
		expect(writeProblems(b, prov({ engine: { ...ENGINE, languageServer: '6.4.0.1' } }))).toEqual([
			`the baseline was taken under languageServer 6.3.0.79979, and this sweep ran 6.4.0.1: ${reason}`
		]);
	});

	it('PREDICTED RED — a write under another rule set, and under other scope settings; a new file in the scope is ordinary', () => {
		const b = baseline({});
		expect(writeProblems(b, prov({ ruleSet: hash('9') }))).toEqual(['the baseline was taken under another rule set: a re-baseline, which needs its own ruling (D-4) and its own package']);
		expect(writeProblems(b, prov({ scopeSettings: hash('9') }))).toEqual([
			"the baseline was taken under other scope settings (the census's properties, suffixes or tsconfigs): a re-baseline, which needs its own ruling (D-4) and its own package"
		]);
		expect(writeProblems(b, prov({ census: hash('8') }))).toEqual([]);
		expect(scopeSettingsHash({ properties: { a: ['b'] }, suffixes: ['.ts'], tsconfigs: ['t'] })).toBe(scopeSettingsHash({ properties: { a: ['b'] }, suffixes: ['.ts'], tsconfigs: ['t'] }));
	});

	it('a different Node is not a different engine: reported by the sweep, not refused', () => {
		expect(writeProblems(baseline({}), prov({ node: '24.23.0' }))).toEqual([]);
	});

	it("PREDICTED RED — a run's record that does not say what it ran under, or on what tree", () => {
		const run: RunRecord = {
			schema: RUN_SCHEMA,
			status: 'incomplete',
			tree: { head: 'h', uncommittedPaths: 0 },
			node: { version: '24.22.3' },
			engine: { ...ENGINE },
			ruleSet: { sha256: hash('1') },
			census: { sha256: hash('2') }
		};
		expect(runProblems(run, 'h')).toEqual([]);
		expect(runProblems({ ...run, schema: 'jpwb-sonar-run/1' }, 'h')).toEqual(['the run\'s record is "jpwb-sonar-run/1", not jpwb-sonar-run/2']);
		expect(runProblems({ ...run, status: 'running' }, 'h')).toEqual(['the run did not finish (its record says "running")']);
		expect(runProblems({ ...run, engine: { ...ENGINE, jre: undefined } }, 'h')).toEqual(['the run records no jre version']);
		expect(runProblems({ ...run, tree: { head: 'h', uncommittedPaths: 2 } }, 'h')).toEqual(["the run's tree had 2 uncommitted paths: a record names a commit"]);
		expect(runProblems({ ...run, ruleSet: {} }, 'h')).toEqual(["the run records no rule set's hash"]);
		expect(runProblems({ ...run, census: {} }, 'h')).toEqual(["the run records no census's hash"]);
		expect(runProblems({ ...run, node: {} }, 'h')).toEqual(['the run records no Node version']);
		expect(runProblems(run, 'other')).toEqual(['the run analysed h, not other']);
	});
});

// ── What a sweep expects not to analyse ──────────────────────────────────────────────────────────────────────────

describe('what a sweep expects not to analyse, by rule (measured by S4\'s probes)', () => {
	const SERVER = 'the server took no file to analyse ("No file to analyze")';
	const INDEXED = 'the server indexed no file ("0 files indexed")';
	const ANALYZER = 'the JS/TS analyzer took no source file ("0 source files to be analyzed")';

	it('a file over the server\'s 5 MiB, a declaration file and a file over SonarJS\'s 1,000,000 bytes are expected; a small file is not', () => {
		expect(expectedNotAnalysed('scripts/mutants/ledger.ts', 11_203_202)).toBe('server drop');
		expect(expectedNotAnalysed('apps/x/src/app.d.ts', 400)).toBe('declaration file');
		expect(expectedNotAnalysed('scripts/big.ts', 1_218_103)).toBe('SonarJS size limit');
		expect(expectedNotAnalysed('scripts/a.ts', 1_000_000)).toBeUndefined();
	});

	it('CONTROL — the three kinds, each not analysed with its own evidence, are recorded with their reasons', () => {
		const listed = [
			{ file: 'scripts/mutants/ledger.ts', bytes: 11_203_202 },
			{ file: 'apps/x/src/app.d.ts', bytes: 400 },
			{ file: 'scripts/big.ts', bytes: 1_218_103 },
			{ file: 'scripts/a.ts', bytes: 50 }
		];
		const results = {
			'scripts/mutants/ledger.ts': notAnalysedResult(SERVER),
			'apps/x/src/app.d.ts': notAnalysedResult(INDEXED),
			'scripts/big.ts': notAnalysedResult(ANALYZER),
			'scripts/a.ts': ok({})
		};
		expect(notAnalysedCheck(listed, results)).toEqual({
			notAnalysed: {
				'scripts/mutants/ledger.ts': "over the server's 5 MiB limit (5242880 bytes)",
				'apps/x/src/app.d.ts': 'a declaration file, which SonarJS leaves out by default (**/*.d.ts)',
				'scripts/big.ts': "over SonarJS's limit of 1000000 bytes"
			},
			problems: []
		});
	});

	it('PREDICTED RED — a file not analysed that no rule expects: a parse failure', () => {
		const r = notAnalysedResult('the analyzer could not parse it: "at line 2: Expression expected."');
		expect(notAnalysedCheck([{ file: 'scripts/syntax.ts', bytes: 80 }], { 'scripts/syntax.ts': r }).problems).toEqual([
			'scripts/syntax.ts: not analysed (not analysed: the analyzer could not parse it: "at line 2: Expression expected."), and no rule expects it: a new kind of skip needs a register entry before a sweep may hold it'
		]);
	});

	it('PREDICTED RED — a file a rule expects, which the analyzer named: the rule does not hold for this engine', () => {
		expect(notAnalysedCheck([{ file: 'apps/x/src/app.d.ts', bytes: 400 }], { 'apps/x/src/app.d.ts': ok({}) }).problems).toEqual([
			'apps/x/src/app.d.ts: expected not to be analysed (a declaration file, which SonarJS leaves out by default (**/*.d.ts)), but the analyzer named it: the rule does not hold for this engine'
		]);
	});

	it('PREDICTED RED — a file a rule expects, skipped for another reason', () => {
		expect(notAnalysedCheck([{ file: 'scripts/mutants/ledger.ts', bytes: 11_203_202 }], { 'scripts/mutants/ledger.ts': notAnalysedResult(INDEXED) }).problems).toEqual([
			`scripts/mutants/ledger.ts: expected not to be analysed (over the server's 5 MiB limit (5242880 bytes)), but for another reason (not analysed: ${INDEXED})`
		]);
	});
});

// ── The writer: the first baseline, and what a later sweep may write ─────────────────────────────────────────────

describe('the writer: the first baseline is the sweep\'s counts, and a later write only lowers them', () => {
	const sweep = (results: Record<string, FileResult>, renames = new Map<string, string>(), previous = new Map<string, string>()) => ({
		results,
		notAnalysed: {},
		renames,
		previousSha256: previous
	});

	it('CONTROL — the first baseline is exactly the counts of the files the sweep analysed', () => {
		const skippedWithFindings: FileResult = { status: 'not analysed', reason: 'x', findings: [{ rule: 'secrets:S6290', line: 1, message: 'a secret' }] };
		const results = { 'a.ts': ok({ 'typescript:S3776': 2, 'javascript:S3776': 1 }), 'b.ts': ok({}), 'c.ts': skippedWithFindings };
		expect(firstBaseline(prov(), {}, countsOf(results)).files).toEqual({ 'a.ts': { 'typescript:S3776': 2, 'javascript:S3776': 1 } });
	});

	it('PREDICTED RED — a finding seeded since the last sweep is reported as new, and not written', () => {
		const b = baseline({ 'a.ts': { 'typescript:S3776': 1 } });
		const next = nextBaseline(b, prov({ date: '2026-12-18' }), sweep({ 'a.ts': ok({ 'typescript:S3776': 1, 'typescript:S2871': 1 }) }));
		expect(next.rises).toEqual([{ file: 'a.ts', rule: 'typescript:S2871', held: 0, found: 1 }]);
		expect(next.baseline.files).toEqual({ 'a.ts': { 'typescript:S3776': 1 } });
	});

	it('a fall is written; one in a file whose bytes did not change is reported apart', () => {
		const b = baseline({ 'a.ts': { 'typescript:S3776': 3 }, 'b.ts': { 'typescript:S107': 1 } });
		const next = nextBaseline(b, prov(), sweep({ 'a.ts': ok({ 'typescript:S3776': 1 }, 'new'), 'b.ts': ok({}, 'same') }, new Map(), new Map([['a.ts', 'old'], ['b.ts', 'same']])));
		expect(next.baseline.files).toEqual({ 'a.ts': { 'typescript:S3776': 1 } });
		expect(next.falls).toEqual([
			{ file: 'a.ts', rule: 'typescript:S3776', from: 3, to: 1, sameBytes: false },
			{ file: 'b.ts', rule: 'typescript:S107', from: 1, to: 0, sameBytes: true }
		]);
	});

	it('a file the sweep did not analyse keeps its counts (J4); a file no longer in the scope leaves, as a fall', () => {
		const b = baseline({ 'a.ts': { 'typescript:S3776': 2 }, 'gone.ts': { 'typescript:S1': 1 } });
		const next = nextBaseline(b, prov(), sweep({ 'a.ts': notAnalysedResult('the server indexed no file ("0 files indexed")') }));
		expect(next.baseline.files).toEqual({ 'a.ts': { 'typescript:S3776': 2 } });
		expect(next.falls).toEqual([{ file: 'gone.ts', rule: 'typescript:S1', from: 1, to: 0, sameBytes: false }]);
	});

	it('a renamed file keeps its counts: the rename nets', () => {
		const b = baseline({ 'old.ts': { 'typescript:S3776': 2 } });
		const next = nextBaseline(b, prov(), sweep({ 'new.ts': ok({ 'typescript:S3776': 2 }) }, new Map([['old.ts', 'new.ts']])));
		expect([next.rises, next.falls, next.baseline.files]).toEqual([[], [], { 'new.ts': { 'typescript:S3776': 2 } }]);
	});

	it('PREDICTED RED — --first over an existing baseline is refused, and --write where none is', () => {
		expect(modeProblem('first', true)).toBe(`${BASELINE_FILE} exists: --first writes a baseline only where none exists, and a later sweep is --write`);
		expect(modeProblem('write', false)).toBe(`${BASELINE_FILE} does not exist: the first sweep is --first`);
		expect([modeProblem('first', false), modeProblem('write', true)]).toEqual([undefined, undefined]);
	});
});

describe('--prune, without the engine: a deleted file\'s entries go, and a renamed file\'s move', () => {
	it('drops a deleted file, moves a renamed one, and changes nothing else', () => {
		const b = baseline({ 'kept.ts': { 'typescript:S1': 1 }, 'gone.ts': { 'typescript:S1': 1 }, 'old.ts': { 'typescript:S2': 2 } }, { 'gone.d.ts': 'why' });
		const p = prunedBaseline(b, new Set(['kept.ts', 'new.ts']), new Map([['old.ts', 'new.ts']]));
		expect(p.baseline.files).toEqual({ 'kept.ts': { 'typescript:S1': 1 }, 'new.ts': { 'typescript:S2': 2 } });
		expect(p.baseline.notAnalysed).toEqual({});
		expect([p.dropped, p.moved]).toEqual([['gone.d.ts', 'gone.ts'], [['old.ts', 'new.ts']]]);
		expect([p.baseline.approved, p.baseline.lastSweep]).toEqual([b.approved, b.lastSweep]);
	});

	it('PREDICTED RED — an entry for a file the tree does not track (the check §6 asks for)', () => {
		expect(untrackedEntries(baseline({ 'gone.ts': { 'typescript:S1': 1 } }), new Set(['other.ts']))).toEqual(['gone.ts']);
	});

	it("reads git's renames, and nothing else, from its name-status", () => {
		expect([...parseRenames('M\ta.ts\nR087\told.ts\tnew.ts\nC075\tsrc.ts\tcopy.ts\nD\tgone.ts\nA\tadded.ts\n')]).toEqual([['old.ts', 'new.ts']]);
	});
});

// ── Expiry, carried from S5 ──────────────────────────────────────────────────────────────────────────────────────

describe('expiry, carried from S5: the sweep reports an expired exception\'s findings as new, from the register', () => {
	const entry = (id: string, expiry: string | undefined, more: object = {}) => ({
		id,
		term: expiry === undefined ? { temporary: false } : { temporary: true, expiry },
		locations: [{ path: 'scripts/a.ts', markers: 2 }],
		...more
	});
	const register = (...exceptions: object[]) => ({ exceptions }) as unknown as Register;

	it('PREDICTED RED — an exception that expired before the sweep\'s date: its marked sites are new; a pinned one is no longer held', () => {
		expect(expiredExceptions(register(entry('EXC-001', '2026-12-17'), entry('EXC-002', '2026-12-01', { locations: undefined, pinned: { path: 'p.js', findings: 1 } })), '2026-12-18')).toEqual([
			{ id: 'EXC-001', expiry: '2026-12-17', sites: [{ path: 'scripts/a.ts', count: 2 }], pinned: false },
			{ id: 'EXC-002', expiry: '2026-12-01', sites: [{ path: 'p.js', count: 1 }], pinned: true }
		]);
	});

	it('one expiring on the sweep\'s date, and one with no expiry, are not expired', () => {
		expect(expiredExceptions(register(entry('EXC-001', '2026-12-18'), entry('EXC-002', undefined)), '2026-12-18')).toEqual([]);
	});
});

// ── The record ───────────────────────────────────────────────────────────────────────────────────────────────────

describe("the record: the runner's own files, a README, and a line in the operations page, with no machine path", () => {
	const summary = (more: Partial<SweepSummary> = {}): SweepSummary => ({
		now: prov(),
		run: { ruleSet: { file: 'scripts/sonar/rules.json' }, census: { file: 'scripts/sonar/scope-census.json' }, startedAt: 's', writtenAt: 'w' },
		results: { 'a.ts': ok({ 'typescript:S3776': 1 }), 'b.d.ts': notAnalysedResult('the server indexed no file ("0 files indexed")') },
		listed: 2,
		notAnalysed: { 'b.d.ts': 'a declaration file' },
		problems: [],
		mode: 'first',
		rises: [],
		falls: [],
		expired: [],
		...more
	});

	it('PREDICTED RED — a record line holding a drive-letter path, a user folder or a file: URI', () => {
		expect(machinePathLines(['"message": "<root>\\\\dist\\\\index.js"', '"x": "C:\\\\work\\\\a.ts"', '"y": "/Users/someone/a"', '"z": "file:///tmp/a"'].join('\n'))).toEqual([2, 3, 4]);
	});

	it('the README names the tree, the engine, the files not analysed, the baseline and every finding', () => {
		const text = renderReadme(summary());
		for (const words of ['# The Sonar sweep of 2026-11-18', 'SonarJS 14.4.0.46458', '| `b.d.ts` | a declaration file |', 'BASE-001', '### `a.ts`', 'typescript:S3776 1:1 typescript:S3776 at 1']) {
			expect(text).toContain(words);
		}
		expect(renderReadme(summary({ mode: 'write', rises: [{ file: 'a.ts', rule: 'typescript:S1', held: 0, found: 1 }] }))).toContain('New findings: 1, not written');
	});

	it('appends the cycle line under §9\'s marker, after the lines already there, and refuses a page without the marker', () => {
		const line = cycleLine(summary());
		expect(line).toBe(
			'- 2026-11-18: [sweep-2026-11-18](sonar-cycles/sweep-2026-11-18/README.md), `aaaaaaaa`, SonarJS 14.4.0.46458: 2 files, 1 analysed, 1 not (by rule); 1 findings in 1 files; the first engine baseline, BASE-001.'
		);
		expect(withCycleLine(['# x', CYCLE_MARKER, '- earlier', '', 'after'].join('\n'), line)).toBe(['# x', CYCLE_MARKER, '- earlier', line, '', 'after'].join('\n'));
		expect(() => withCycleLine('# no marker', line)).toThrow(`${OPERATIONS_PAGE} has no line ${CYCLE_MARKER}`);
	});
});

// ── §6's Baseline checks: counts only fall across the baseline's history ─────────────────────────────────────────

describe("§6's Baseline checks: a count may only fall, renames netted, from one version to the next", () => {
	it('PREDICTED RED — a rise between two versions', () => {
		const earlier = baseline({ 'a.ts': { 'typescript:S1': 1 } });
		const later = { ...earlier, files: { 'a.ts': { 'typescript:S1': 2 } } };
		expect(riseProblems(earlier, later, new Map(), 'v2 against v1')).toEqual([
			"v2 against v1: a.ts: typescript:S1 rose from 1 to 2; a count may only fall (S4; the roadmap's §6)"
		]);
	});

	it('PREDICTED RED — a rise at a merge, against either parent', () => {
		const left = baseline({ 'a.ts': { 'typescript:S1': 1 }, 'b.ts': { 'typescript:S1': 3 } });
		const right = baseline({ 'a.ts': { 'typescript:S1': 2 }, 'b.ts': { 'typescript:S1': 1 } });
		const merged = { ...left, files: { 'a.ts': { 'typescript:S1': 2 }, 'b.ts': { 'typescript:S1': 1 } } };
		expect([...riseProblems(left, merged, new Map(), 'm against left'), ...riseProblems(right, merged, new Map(), 'm against right')]).toEqual([
			"m against left: a.ts: typescript:S1 rose from 1 to 2; a count may only fall (S4; the roadmap's §6)"
		]);
	});

	it('a rename nets, the first version has nothing to rise from, and a re-baseline is its own approval', () => {
		const earlier = baseline({ 'old.ts': { 'typescript:S1': 2 } });
		expect(riseProblems(earlier, { ...earlier, files: { 'new.ts': { 'typescript:S1': 2 } } }, new Map([['old.ts', 'new.ts']]), 'r')).toEqual([]);
		expect(riseProblems(undefined, earlier, new Map(), 'first')).toEqual([]);
		const rebaselined = { ...earlier, approved: prov({ engine: { ...ENGINE, sonarjs: '14.5.0.1' } }), files: { 'old.ts': { 'typescript:S1': 9 } } };
		expect(riseProblems(earlier, rebaselined, new Map(), 'rb')).toEqual([]);
	});
});

// ── The monthly run (the sponsor's ruling of 2026-11-18) ─────────────────────────────────────────────────────────

describe('the monthly run: the gate sweeps when the sweep is due, and otherwise says why not; it never fails the gate', () => {
	const NOW = Date.parse('2026-12-18T12:00:00Z');

	function store(initial: Record<string, Claim> = {}): ClaimStore & { claims: Record<string, Claim> } {
		const claims = { ...initial };
		return {
			claims,
			read: (due) => claims[due],
			take(due, claim, replace) {
				if (claims[due] !== undefined && !replace) return false;
				claims[due] = claim;
				return true;
			},
			update(due, claim) {
				claims[due] = claim;
			}
		};
	}

	function deps(more: Partial<DueDeps> = {}): DueDeps & { lines: string[]; swept: number[] } {
		const lines: string[] = [];
		const swept: number[] = [];
		return {
			lines,
			swept,
			today: '2026-12-18',
			now: NOW,
			floorLane: false,
			worktree: 'X:/this',
			readBaseline: () => baseline({}),
			uncommitted: () => 0,
			head: () => 'h',
			engineProblem: () => undefined,
			claims: store(),
			recordPresent: () => true,
			sweep: () => {
				swept.push(1);
				return 0;
			},
			out: (s) => lines.push(s),
			...more
		};
	}

	const due = 'monthly:due — the Sonar sweep has been due since 2026-12-18; not run here: ';

	it('a month after a sweep: the same day of the next month, or that month\'s last day', () => {
		expect([dueDate('2026-11-18'), dueDate('2026-01-31'), dueDate('2028-01-31'), dueDate('2026-12-05')]).toEqual(['2026-12-18', '2026-02-28', '2028-02-29', '2027-01-05']);
	});

	it('before the first sweep, and before the due date, it says so and does nothing', () => {
		const none = deps({ readBaseline: () => undefined });
		expect([runDue(none), none.lines, none.swept]).toEqual([0, ['monthly:due — no engine baseline yet; the first sweep is `bun run sonar:sweep -- --first`\n'], []]);
		const early = deps({ today: '2026-12-17' });
		expect([runDue(early), early.lines, early.swept]).toEqual([0, ['monthly:due — the Sonar sweep is next due on 2026-12-18 (last swept 2026-11-18)\n'], []]);
	});

	it('PREDICTED RED — due in the floor lane, on a dirty tree, or with no engine: each says why it did not run, and exits 0', () => {
		const floor = deps({ floorLane: true });
		expect([runDue(floor), floor.lines, floor.swept]).toEqual([0, [`${due}the floor lane runs the floor Node, and the runner runs only on the day-to-day one\n`], []]);
		const dirty = deps({ uncommitted: () => 3 });
		expect([runDue(dirty), dirty.lines]).toEqual([0, [`${due}the tree has 3 uncommitted path(s), and a sweep's record names a commit\n`]]);
		const noEngine = deps({ engineProblem: () => 'the engine is not here (no SonarLint 6.3.0)' });
		expect([runDue(noEngine), noEngine.lines, noEngine.swept]).toEqual([0, [`${due}the engine is not here (no SonarLint 6.3.0)\n`], []]);
	});

	it('PREDICTED RED — claimed by a worktree still sweeping, or by one whose record is present: not run again', () => {
		const running: Claim = { worktree: 'X:/other', head: 'h', startedAt: new Date(NOW - 1000).toISOString(), status: 'running' };
		const busy = deps({ claims: store({ '2026-12-18': running }) });
		expect([runDue(busy), busy.lines, busy.swept]).toEqual([0, [`${due}X:/other began this sweep at ${running.startedAt} and is running it\n`], []]);
		const written: Claim = { ...running, status: 'written', record: `${RECORDS_DIR}/sweep-2026-12-18` };
		const done = deps({ claims: store({ '2026-12-18': written }) });
		expect([runDue(done), done.lines]).toEqual([0, [`${due}X:/other ran it at ${running.startedAt}; its record, ${RECORDS_DIR}/sweep-2026-12-18, lands with that branch\n`]]);
	});

	it('a claim that no longer holds is taken over: its record is gone, its sweep failed, or it went stale', () => {
		const t = new Date(NOW - 1000).toISOString();
		expect(claimHolds({ worktree: 'X:/o', head: 'h', startedAt: t, status: 'written', record: 'r' }, NOW, false)).toBeUndefined();
		expect(claimHolds({ worktree: 'X:/o', head: 'h', startedAt: t, status: 'failed' }, NOW, true)).toBeUndefined();
		expect(claimHolds({ worktree: 'X:/o', head: 'h', startedAt: new Date(NOW - STALE_CLAIM_MS - 1).toISOString(), status: 'running' }, NOW, true)).toBeUndefined();
		const s = store({ '2026-12-18': { worktree: 'X:/o', head: 'h', startedAt: t, status: 'written', record: 'r' } });
		let during: Claim | undefined;
		const gone = deps({
			claims: s,
			recordPresent: () => false,
			sweep: () => {
				during = s.claims['2026-12-18'];
				return 0;
			}
		});
		runDue(gone);
		expect(during, 'the claim is this worktree\'s, running, while it sweeps').toMatchObject({ worktree: 'X:/this', status: 'running' });
	});

	it('due and run: the sweep runs once, its claim is marked written, and the banner names the files to commit', () => {
		const d = deps();
		expect(runDue(d)).toBe(0);
		expect(d.swept).toEqual([1]);
		expect((d.claims as ReturnType<typeof store>).claims['2026-12-18']).toMatchObject({ worktree: 'X:/this', status: 'written', record: `${RECORDS_DIR}/sweep-2026-12-18` });
		const text = d.lines.join('');
		for (const words of [`${RECORDS_DIR}/sweep-2026-12-18/`, BASELINE_FILE, OPERATIONS_PAGE, 'Commit these files in their own commit: `bun run mutants` refuses a changed tree until then.', 'An agent named by the sponsor manages what the sweep found.']) {
			expect(text).toContain(words);
		}
	});

	it('due, and the sweep wrote with new findings (exit 1) or with a file not as the rules expect (exit 4): written, and said so', () => {
		for (const code of [1, 4]) {
			const d = deps({ sweep: () => code });
			expect(runDue(d)).toBe(0);
			expect((d.claims as ReturnType<typeof store>).claims['2026-12-18']).toMatchObject({ status: 'written' });
			expect(d.lines.join('')).toContain('It found what its record lists; nothing here fails on it.');
		}
	});

	it('due, and the sweep refused: its claim is marked failed, nothing is said to be written, and the step still exits 0', () => {
		const d = deps({ sweep: () => 2 });
		expect(runDue(d)).toBe(0);
		expect((d.claims as ReturnType<typeof store>).claims['2026-12-18']).toMatchObject({ status: 'failed', reason: 'the sweep exited 2' });
		expect(d.lines).toEqual(['monthly:due — the Sonar sweep did not finish (it exited 2, its reason above); nothing was written, and the next gate tries again\n']);
	});
});
