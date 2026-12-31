/**
 * The engine baseline and its records (JAN-SONARCM D-4, V-15, J1 to J6; roadmap S4; S4's Design F, SONARCM Appendix D),
 * the monthly run the gate starts when the sweep is due (the sponsor's ruling of 2026-11-18), and the fixes of "The
 * review of S4's code, and its fixes" that Design F keeps (its §9's STAYS), each with its red. The records tests' area
 * files beside it (`verif/sonar-records-*.test.ts`, the build plan's Q2) hold the scenarios of each later step.
 *
 * The engine never runs here. Each red is a synthetic run, record, claim or git history, and fails alone, with its own
 * message, beside the CONTROL on the real tree. The git histories are real repositories in the real layout, the JPWB
 * root two folders below their top, in temporary folders (`verif/sonar-records-fixture.ts`), read by the same code the
 * CONTROL runs (`scripts/sonar/baseline-history.ts`). The real engine's runs are one-off proofs, saved with their
 * transcripts in the commit message (roadmap §1).
 *
 * THE CONTROL is Design F §6's check, run on the real tree as the gate runs it: through the production wrappers, each
 * question asked once, on the clock's UTC day. It can fail before the first sweep and after it. Before it, no proper
 * record, no baseline file and no BASE-001 exist, so clause 1 says nothing; S5's form and join, the machine-path guard
 * (clause 7), the attribute (clause 8) and the runner's folder (clause 9) apply already. Once a proper version exists,
 * every clause: the baseline and BASE-001 exist (1); the record folders, by 6.2a's stray rule and 2b to 2e (2); exactly
 * one proper, whole first record, the approved one (3); the baseline's blocks, its text and the page's cycle lines, as
 * the records give them (4 to 6); and the register's rules, R-EXP and R-RUN, beside S5's join and the guard (7).
 */

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { afterAll, describe, expect, it } from 'vitest';
import {
	causeOf,
	claimFolder,
	claimHolds,
	fileClaims,
	floorLaneOf,
	main as dueMain,
	readReport,
	recordPresent,
	refusedNotice,
	runDue,
	runStep,
	stepOn,
	STALE_CLAIM_MS,
	sweepArgs,
	TIMEOUT_HOLD_MS,
	type Claim,
	type ClaimStore,
	type DueDeps
} from '../scripts/monthly-due.js';
import {
	approvedEngineProblems,
	BASELINE_FILE,
	byCodePoint,
	counted as countedByF16,
	dueDate,
	EXPECTATIONS_MEASURED_UNDER,
	expectedNotAnalysed,
	foundOf,
	guardProblems,
	improperReason,
	instantOf,
	keptOf,
	notAnalysedCheck,
	OPERATIONS_PAGE,
	parseBaselineFile,
	recordFolderName,
	recordJson,
	RECORD_NAMES,
	RECORDS_DIR,
	redactRecordFile,
	RUN_SCHEMA,
	scopeSettingsHash,
	SWEEP_SCHEMA,
	UNKNOWN_SCHEMA,
	wholeReason,
	type BaselineFile,
	type FileResult,
	type NotAnalysedKind,
	type RecordProvenance,
	type RunFinding,
	type RunRecord as RunFile,
	type RunResults,
	type SweepRecord
} from '../scripts/sonar/baseline.js';
import {
	baselineFileOf,
	bisectInProgress,
	committedProblems,
	condemned,
	controlProblems,
	cycleLine as recordCycleLine,
	environmentRefusals,
	expiredMarkedOf,
	expiredOf,
	foundWhole,
	GIT_FLOOR,
	HISTORY_QUERY_ARGS,
	historyQueryArgs,
	indexFolderWhole,
	JPWB_PREFIX,
	mainLineOf,
	nStar,
	OPERATION_STATES,
	operationInProgress,
	pageRegion,
	parseAdditions,
	pendingFirst,
	readBlobs,
	readHistory,
	RECORDS_BEGIN,
	RECORDS_END,
	redactedChange,
	renderBaselineFile,
	renderPageRegion,
	SHALLOW_CLONE,
	sparseRefusals,
	strayWay,
	type Addition,
	type FolderRecord,
	type RecordVersion,
	type StrayVerdict
} from '../scripts/sonar/baseline-history.js';
import { answeringOnce, GIT_VARIABLES_LEFT_OUT, gitBytes, gitEnvironment, gitOut, gitPort, gitStatus, type GitAnswer, type GitPort } from '../scripts/sonar/census.js';
import { PAGE_FILE as EXCEPTIONS_PAGE, pinProblems, REGISTER_FILE, registerProblems, renderPage, scanScope, type Entry, type Pinned, type Register } from '../scripts/sonar/exceptions.js';
import { CENSUS_FILE, censusDrift, censusOf, PROPERTIES_FILE, type Census } from '../scripts/sonar/scope.js';
import {
	accountSpellings,
	cell,
	comparisonOf,
	EXIT,
	main as sweepMain,
	parseCommand,
	renderReadme,
	runnerExit,
	runRecordProblems,
	scanTreeProblems,
	writeRecordOf,
	type Comparison,
	type PreviousRecord,
	type RunRecord,
	type Spawn,
	type SweepReport,
	type SweepSeams,
	type WriteInputs
} from '../scripts/sonar/sweep.js';
import {
	analysedResult,
	ATTRIBUTES_FILE,
	base001,
	blockNotGiven,
	bytesSha256,
	CODE_COMMIT,
	commandOn,
	control,
	CONTROL_DAY,
	copy,
	CUSTODY,
	CYCLE6,
	dataCommitted,
	dataPaths,
	ENGINE,
	ENV_GRAFTS,
	ENV_PARTIAL,
	envSparse,
	exceptionEntry,
	firstCommitted,
	firstOn,
	FIT_SAYS,
	FIT_WRITE,
	fitOn,
	fitRefused,
	FIXTURE_ENV,
	FIXTURE_PAGE,
	FIXTURE_PROPERTIES,
	FIXTURE_REGISTER,
	FIXTURE_RULES,
	foundW,
	hash,
	HELD_X,
	HELD_Y,
	heldNow,
	heldOver,
	ITEM_BACK,
	JpwbRepo,
	jpwbRepo,
	layoutScratch,
	LINE_X,
	LINE_Y,
	MARKERS_MISSING,
	NAMED_BY_NONE,
	NO_OUTCOME,
	NO_WHOLE_FIRST,
	noThrow,
	notListed,
	notProperOrWhole,
	NUL,
	OID,
	PAGE_LINES,
	PAST_SONARJS,
	pinOfW,
	PROVENANCE,
	readErrorOf,
	REBASELINE,
	recordFile,
	recording,
	recordOf,
	recordsStay,
	REDACT_SAYS,
	redactOn,
	reportedFolder,
	RULES_FILE,
	runFinding,
	scratchPath,
	seamsAt,
	setBaselines,
	sha256,
	short,
	SOH,
	SPELLED_QUERY,
	started,
	STRAY_SAYS,
	SWEEP_HOME,
	sweepRecord,
	SWEPT_AT,
	textNotGiven,
	unanalysedResult,
	W,
	WHOLE_NOWHERE,
	WHOLE_SOMEWHERE,
	wholeRecord,
	WRITE_AFTER,
	WRITE_AT,
	writeCommitted,
	writeDerived,
	writeRecord,
	XY_HELD,
	XY_RESULTS,
	XY_SOURCE,
	type FixtureRecord
} from './sonar-records-fixture.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (rel: string): string => readFileSync(join(ROOT, rel), 'utf8');
const load = createRequire(import.meta.url);
const core = load('../scripts/sonar/runner-core.cjs') as typeof import('../scripts/sonar/runner-core.cjs');
const cli = load('../scripts/sonar/batch-runner.cjs') as typeof import('../scripts/sonar/batch-runner.cjs');
const scratch = mkdtempSync(join(tmpdir(), 'jpwb-sonar-records-'));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));
let fixtures = 0;

/**
 * The global configuration this file's own git calls read (the History fixture's, and ENV-5's), never the tooling's:
 * an empty file in this file's scratch folder, with no system configuration (GIT_CONFIG_NOSYSTEM), as the shared
 * fixtures' own (`NO_USER_CONFIG`), so that a key the user's global or system file sets (core.hooksPath to a hook that
 * refuses every commit, measured: each History scenario was red under it) reaches none of them. The tooling's own calls
 * read the user's configuration (F:L897).
 */
const OWN_GIT_CONFIG = join(scratch, 'empty.gitconfig');
writeFileSync(OWN_GIT_CONFIG, '');

/** git as this file's own fixtures and checks run it, with `env` beside none of an outer git's variables (FIXTURE_ENV) and none of the user's global or system configuration (OWN_GIT_CONFIG): its answer, as text. */
function ownGit(args: readonly string[], env: NodeJS.ProcessEnv = {}): { readonly status: number | null; readonly stdout: string; readonly stderr: string } {
	const r = spawnSync('git', [...args], { encoding: 'utf8', env: { ...FIXTURE_ENV, ...env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: OWN_GIT_CONFIG } });
	return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

/** JSON.parse's words for a text that does not parse, as this runtime gives them (the sweep's own reader runs here too). */
function parseError(text: string): string {
	try {
		JSON.parse(text);
	} catch (e) {
		return e instanceof Error ? e.message : String(e);
	}
	throw new Error(`${JSON.stringify(text)} parses`);
}

// ── Fixtures ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** A result with the given count of each rule, its bytes' hash given. */
function ok(counts: Record<string, number>, sha = 'x'): FileResult {
	const findings = Object.entries(counts).flatMap(([rule, n]) => Array.from({ length: n }, (_, i) => ({ rule, line: i + 1, message: `${rule} at ${i + 1}` })));
	return { status: 'ok', sha256: sha, findings };
}

/** A file the runner did not analyse, as `/5` records it: its kind, and the server's words where it gave them. */
function notAnalysedResult(kind: NotAnalysedKind, said?: string, findings: FileResult['findings'] = []): FileResult {
	return { status: 'not analysed', kind, ...(said === undefined ? {} : { said }), findings };
}

// ── A checkout, and real git histories in temporary folders ──────────────────────────────────────────────────────

/** A git repository in a temporary folder, committed to by a fixed identity: the monthly step's checkout. */
class History {
	readonly root = join(scratch, `history-${++fixtures}`);

	constructor() {
		mkdirSync(this.root, { recursive: true });
		this.git('init', '-q', '-b', 'main');
	}

	/** git, which may fail, as this file's own fixtures run it (`ownGit`); its status and output. */
	tryGit(...args: string[]): { status: number | null; out: string } {
		const r = ownGit(['-C', this.root, '-c', 'user.name=fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...args]);
		return { status: r.status, out: `${r.stdout}${r.stderr}`.trim() };
	}

	git(...args: string[]): string {
		const r = this.tryGit(...args);
		if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.out}`);
		return r.out;
	}

	write(path: string, text: string): void {
		mkdirSync(dirname(join(this.root, path)), { recursive: true });
		writeFileSync(join(this.root, path), text);
	}

	remove(path: string): void {
		rmSync(join(this.root, path), { recursive: true, force: true });
	}

	commit(message: string): string {
		this.git('add', '-A');
		this.git('commit', '-q', '--allow-empty', '-m', message);
		return this.git('rev-parse', 'HEAD');
	}
}

// ── --write's fixtures (S4; Design F §5.1, §5.2, §5.3) ────────────────────────────────────────────────────────────


/** The run folder of a sweep whose clock reads `at`: its ISO form with `:` and `.` written `-`. */
function runFolderAt(R: JpwbRepo, at: string): string {
	return join(R.root, '.sonar-remediation', 'sweeps', at.replaceAll(':', '-').replaceAll('.', '-'));
}

/** The fake runner's `after`: once the runner has written its record, one of the run folder's two files rewritten by `edit`, as the runner writes it. */
function runFileEdited<T>(R: JpwbRepo, at: string, name: 'run.json' | 'results.json', edit: (v: T) => void): () => void {
	return () => {
		const path = join(runFolderAt(R, at), name);
		const v = JSON.parse(readFileSync(path, 'utf8')) as T;
		edit(v);
		writeFileSync(path, recordJson(v));
	};
}

/**
 * A SonarLint extension folder as the committed machine-paths.json's layout reads one, bundling `pins` (the runner's
 * tests build the same): its root, for `%JPWB_SONAR_FIXTURE%` to name, so that `engineHere` finds it as the runner would.
 */
function extensionAt(pins: { readonly extension: string; readonly languageServer: string; readonly sonarjs: string; readonly jre: string }): string {
	const root = scratchPath('ext');
	const dir = join(root, `sonarsource.sonarlint-vscode-${pins.extension}-win32-x64`);
	const jre = join(dir, 'jre', `${pins.jre}-win32-x86_64.tar`);
	for (const d of [join(jre, 'bin'), join(dir, 'server'), join(dir, 'eslint-bridge'), join(dir, 'analyzers')]) mkdirSync(d, { recursive: true });
	const jars = [
		{ artifactId: 'sonarlint-language-server', version: pins.languageServer },
		{ artifactId: 'sonar-javascript-plugin', version: pins.sonarjs }
	];
	writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'sonarlint-vscode', version: pins.extension, jarDependencies: jars }));
	writeFileSync(join(jre, 'release'), `JAVA_VERSION="${pins.jre}"\nMODULES="java.base"\n`);
	for (const f of [join(jre, 'bin', 'java.exe'), join(jre, 'bin', 'java'), join(dir, 'server', 'sonarlint-ls.jar'), join(dir, 'analyzers', 'sonarjs.jar')]) writeFileSync(f, '');
	return root;
}

/** The list of the files of the one extension under `root`, as `docs/operations/sonar-engine/<version>/files.sha256.tsv` holds one. */
function listOfExtension(root: string): string {
	const dir = join(root, readdirSync(root)[0] ?? '');
	return readdirSync(dir, { recursive: true, withFileTypes: true })
		.filter((e) => e.isFile())
		.map((e) => join(e.parentPath, e.name))
		.map((file) => `${file.slice(dir.length + 1).replaceAll(sep, '/')}\t${readFileSync(file).length}\t${createHash('sha256').update(readFileSync(file)).digest('hex')}\n`)
		.join('');
}

/** `f`, run with `%JPWB_SONAR_FIXTURE%` naming `root` (or unset), the variable put back after. */
function withExtensionsAt<T>(root: string | undefined, f: () => T): T {
	const was = process.env.JPWB_SONAR_FIXTURE;
	if (root === undefined) delete process.env.JPWB_SONAR_FIXTURE;
	else process.env.JPWB_SONAR_FIXTURE = root;
	try {
		return f();
	} finally {
		if (was === undefined) delete process.env.JPWB_SONAR_FIXTURE;
		else process.env.JPWB_SONAR_FIXTURE = was;
	}
}

/** The fixture register, holding `exceptions` and nothing else of its own. */
function registerHolding(...exceptions: Entry[]): Register {
	return { ...FIXTURE_REGISTER, exceptions } as unknown as Register;
}

/** `n` sites marked for `id` (S5's marker, on its own line before each line it excepts). */
function markedSites(id: string, n: number): string {
	return Array.from({ length: n }, (_, i) => `// eslint-disable-next-line sonarjs/fixture-rule -- ${id} a fixture marker\nexport const m${i} = ${i};\n`).join('');
}

/** A run.json under `/5` taken under PROVENANCE, of `head`, started at `startedAt`: what --write's record takes its provenance from. */
function runUnder(head: string, startedAt: string): RunFile {
	return {
		schema: RUN_SCHEMA,
		status: 'complete',
		startedAt,
		tree: { head, uncommitted: [] },
		node: { version: PROVENANCE.node },
		engine: { ...PROVENANCE.engine },
		ruleSet: { file: RULES_FILE, sha256: PROVENANCE.ruleSet },
		census: { file: CENSUS_FILE, sha256: PROVENANCE.census, scopeSettingsHash: PROVENANCE.scopeSettings }
	};
}

/**
 * --write's record, pure (`writeRecordOf`), against `previous`, the only proper record before it unless `more` says
 * otherwise, over this run's `results`, each listed file a few bytes, the register holding nothing past its term.
 */
function writeOver(previous: SweepRecord, results: RunResults, more: Partial<WriteInputs> = {}): ReturnType<typeof writeRecordOf> {
	const startedAt = WRITE_AT;
	const head = 'd'.repeat(40);
	const prior: PreviousRecord = { folder: recordFolderName(previous.date, previous.commit), rec: previous, results: undefined };
	return writeRecordOf({
		date: startedAt.slice(0, 10),
		startedAt,
		head,
		run: runUnder(head, startedAt),
		results,
		listed: Object.keys(results).map((file) => ({ file, bytes: 20 })),
		previous: prior,
		evidence: [previous],
		register: registerHolding(),
		markers: [],
		textOf: () => undefined,
		...more
	});
}

// ── The real tree, first ─────────────────────────────────────────────────────────────────────────────────────────

describe('the real tree (the CONTROL)', () => {
	it("§9 of the operations page holds its two markers, each a line of its own, the begin before the end: the cycle lines of HEAD's tree's records stand between them (Design F §6.6; R6)", () => {
		const page = read(OPERATIONS_PAGE);
		const lines = core.splitLines(page);
		const at = (marker: string): number[] => lines.flatMap((line, i) => (line === marker ? [i] : []));
		const begins = at('<!-- recorded sweeps: begin -->');
		const ends = at('<!-- recorded sweeps: end -->');
		expect([begins.length, ends.length], 'one begin line and one end line, each a whole line').toEqual([1, 1]);
		expect((begins[0] ?? Number.POSITIVE_INFINITY) < (ends[0] ?? Number.NEGATIVE_INFINITY), 'the begin before the end').toBe(true);
		expect(pageRegion(page) !== undefined, "the history reader reads them so (the region --first, --fit and the check's clause 6 read)").toBe(true);
	});

	it("the SonarJS the expected-not-analysed rules were measured under is the matrix's pin, so an engine change measures them again", () => {
		const pins = core.pinsFromMatrix(JSON.parse(read('scripts/toolchain/matrix.json')));
		expect(EXPECTATIONS_MEASURED_UNDER).toBe(pins.sonarjs);
	});

	it('the run schema the TypeScript tooling reads is the runner\'s', () => {
		expect(RUN_SCHEMA).toBe(core.RUN_SCHEMA);
	});

	it("CONTROL — the real tree holds Design F's check, run as the gate runs it: through the production wrappers, each question asked once, on the clock's UTC day; before the first sweep no record, no baseline file and no BASE-001 exist, so clause 1 says nothing", () => {
		expect(controlProblems(answeringOnce(gitPort(ROOT)), { today: new Date().toISOString().slice(0, 10) })).toEqual([]);
	});
});

// ── V-15: what a baseline was taken under ────────────────────────────────────────────────────────────────────────

describe("V-15 on S4's records: the baseline file says what its records were taken under, in its readers' form, and a run's record what it ran under", () => {
	it("CONTROL — a baseline file as the history reader renders it holds its readers' form (Design F §4; parseBaselineFile, which the monthly step and S5's join read it by): its four blocks, in their order, tabs and a final newline", () => {
		const first: FolderRecord = { folder: recordFolderName('2026-11-18', 'c'.repeat(40)), rec: sweepRecord('first', '2026-11-18T09:00:00.000Z', { found: foundW('src/p.ts', 'src/q.ts') }) };
		const sources = { approved: first, tree: [first], evidence: [first.rec] };
		const text = renderBaselineFile(sources);
		expect(parseBaselineFile(text), 'its form holds, and it reads back as the records give it').toEqual({ baseline: baselineFileOf(sources), problems: [] });
		expect(Object.keys(JSON.parse(text) as object), 'exactly the four blocks, in their order').toEqual(['approved', 'lastSweep', 'notAnalysed', 'findings']);
		expect([text.startsWith('{\n\t"approved": {\n'), text.endsWith('}\n')], 'tabs, and a final newline').toEqual([true, true]);
	});

	for (const field of ['sonarjs', 'jre', 'languageServer'] as const) {
		it(`PREDICTED RED — a baseline with no ${field} version in what it was approved under`, () => {
			const b = copy(baselineSwept()) as unknown as { approved: { provenance: { engine: Record<string, string> } } };
			b.approved.provenance.engine[field] = '';
			expect(parseBaselineFile(JSON.stringify(b)).problems).toEqual([`${BASELINE_FILE}: "approved.provenance.engine" has no ${field} version`]);
		});
	}

	it("PREDICTED RED — a baseline with no rule set's hash, and one with no census's hash", () => {
		const noRules = copy(baselineSwept()) as unknown as { lastSweep: { provenance: Record<string, unknown> } };
		delete noRules.lastSweep.provenance.ruleSet;
		expect(parseBaselineFile(JSON.stringify(noRules)).problems).toEqual([`${BASELINE_FILE}: "lastSweep.provenance.ruleSet" is not a hash`]);
		const noCensus = copy(baselineSwept()) as unknown as { approved: { provenance: Record<string, unknown> } };
		noCensus.approved.provenance.census = 'not a hash';
		expect(parseBaselineFile(JSON.stringify(noCensus)).problems).toEqual([`${BASELINE_FILE}: "approved.provenance.census" is not a hash`]);
	});

	it('PREDICTED RED (F-17) — the scope-settings hash changes with each of the properties, the suffixes and the tsconfigs, and not with the file list', () => {
		const census = { properties: { 'sonar.sources': ['a'] }, suffixes: ['.ts'], tsconfigs: ['t.json'], files: ['a.ts'] };
		const h0 = scopeSettingsHash(census);
		expect(scopeSettingsHash({ ...census, properties: { 'sonar.sources': ['b'] } })).not.toBe(h0);
		expect(scopeSettingsHash({ ...census, suffixes: ['.ts', '.svelte'] })).not.toBe(h0);
		expect(scopeSettingsHash({ ...census, tsconfigs: ['t.json', 'u.json'] })).not.toBe(h0);
		expect(scopeSettingsHash({ ...census, files: ['a.ts', 'b.ts'] } as Record<string, unknown>)).toBe(h0);
	});

	it("PREDICTED RED — a run's record that does not say what it ran under, or on what tree", () => {
		const run: RunRecord = {
			schema: RUN_SCHEMA,
			status: 'incomplete',
			tree: { head: 'h', uncommitted: [] },
			node: { version: '24.22.3' },
			engine: { ...ENGINE },
			ruleSet: { sha256: hash('1') },
			census: { sha256: hash('2') }
		};
		/** The sweep's two judgements of a run after its scan, in its order (Design F §5.2): its tree against the commit swept, then its own record. */
		const judged = (r: RunRecord, head: string): string[][] => [scanTreeProblems(r, head), runRecordProblems(r, head)];
		expect(judged(run, 'h')).toEqual([[], []]);
		for (const schema of ['jpwb-sonar-run/1', 'jpwb-sonar-run/2', 'jpwb-sonar-run/3', 'jpwb-sonar-run/4']) {
			expect(judged({ ...run, schema }, 'h')).toEqual([[], [`the run's record is "${schema}", not jpwb-sonar-run/5`]]);
		}
		expect(judged({ ...run, status: 'running' }, 'h')).toEqual([[], ['the run did not finish (its record says "running")']]);
		expect(judged({ ...run, engine: { ...ENGINE, jre: undefined } }, 'h')).toEqual([[], ['the run records no jre version']]);
		expect(judged({ ...run, tree: { head: 'h', uncommitted: ['scripts/a.ts', 'docs/x.md'] } }, 'h')).toEqual([["the run's tree had 2 uncommitted path(s) at its end (scripts/a.ts, docs/x.md): a record names a commit"], []]);
		expect(judged({ ...run, tree: { head: 'h', uncommitted: ['scripts/a.ts'] } }, 'h'), 'one uncommitted path').toEqual([["the run's tree had 1 uncommitted path(s) at its end (scripts/a.ts): a record names a commit"], []]);
		expect(judged({ ...run, tree: { head: 'h' } }, 'h'), 'a tree with no list').toEqual([[], ["the run's record has no list of its tree's uncommitted paths: a record names a commit"]]);
		expect(judged({ ...run, ruleSet: {} }, 'h')).toEqual([[], ["the run records no rule set's hash"]]);
		expect(judged({ ...run, census: {} }, 'h')).toEqual([[], ["the run records no census's hash"]]);
		expect(judged({ ...run, node: {} }, 'h')).toEqual([[], ['the run records no Node version']]);
		expect(judged(run, 'other')).toEqual([['the run analysed h, not other'], []]);
	});

	// A write needs the approved record's engine, rule set and scope settings (Design F §5.1; D-4, J2, J3, F-12): what
	// the approved record was taken under, against what this sweep runs (approvedEngineProblems).
	it("PREDICTED RED — a write under another SonarJS, another JRE, another language server: against the approved record's provenance (Design F §5.1), and under another extension too, each named alone, a re-baseline", () => {
		const here = { engine: { ...ENGINE }, ruleSet: PROVENANCE.ruleSet, scopeSettings: PROVENANCE.scopeSettings };
		expect(approvedEngineProblems(PROVENANCE, here), "the approved record's own engine, rule set and scope settings").toEqual([]);
		// Each other value is the approved one with a build added, so it differs from the pinned engine whatever the matrix
		// pins: literals such as 21.0.13 and 6.4.0 stopped naming another engine when S1b moved the pins to SonarLint 6.4.0.
		for (const field of ['sonarjs', 'jre', 'languageServer', 'extension'] as const) {
			const ran = `${ENGINE[field]}.1`;
			expect(approvedEngineProblems(PROVENANCE, { ...here, engine: { ...ENGINE, [field]: ran } }), field).toEqual([`the approved record was taken under ${field} ${ENGINE[field]}, and this sweep runs ${ran}: ${REBASELINE}`]);
		}
	});

	it("PREDICTED RED — a write under another rule set, and under other scope settings; a new file in the scope is ordinary: against the approved record's, the scope settings hashed by the one function the runner hashes its census by, which a file list leaves alone", () => {
		const census = { properties: { 'sonar.sources': ['src'] }, suffixes: ['.ts'], tsconfigs: ['tsconfig.json'], files: ['src/a.ts'] };
		const approved = { ...PROVENANCE, scopeSettings: scopeSettingsHash(census) };
		const here = { engine: { ...ENGINE }, ruleSet: approved.ruleSet, scopeSettings: approved.scopeSettings };
		expect(approvedEngineProblems(approved, { ...here, ruleSet: hash('9') }), 'another rule set').toEqual([`the approved record was taken under another rule set: ${REBASELINE}`]);
		expect(approvedEngineProblems(approved, { ...here, scopeSettings: scopeSettingsHash({ ...census, suffixes: ['.ts', '.svelte'] }) }), 'other scope settings').toEqual([
			`the approved record was taken under other scope settings (the census's properties, suffixes or tsconfigs): ${REBASELINE}`
		]);
		expect(approvedEngineProblems(approved, { ...here, scopeSettings: scopeSettingsHash({ ...census, files: ['src/a.ts', 'src/new.ts'] } as Record<string, unknown>) }), 'a new file in the scope').toEqual([]);
	});

	it("a different Node is not a different engine: reported by the sweep, not refused: the engine check takes no Node, and --write whose run ran on another Node than the approved record's writes its record under the run's Node, and says so", () => {
		const here = { engine: { ...ENGINE }, ruleSet: PROVENANCE.ruleSet, scopeSettings: PROVENANCE.scopeSettings };
		expect(approvedEngineProblems({ ...PROVENANCE, node: '24.0.0' }, here), 'the engine check takes no Node').toEqual([]);
		const { R, folder: first } = started('writenode', { 'src/a.ts': LINE_X });
		const approvedNode = recordFile<SweepRecord>(R, first, 'sweep.json').provenance.node;
		const node = approvedNode === '24.23.0' ? '24.24.0' : '24.23.0';
		const onNode = runFileEdited<{ node: { version: string } }>(R, WRITE_AT, 'run.json', (r) => {
			r.node = { version: node };
		});
		const o = commandOn(R, ['--write'], seamsAt(R, WRITE_AT, { after: onNode }));
		expect([o.code, o.report?.outcome], `written, not refused: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		expect(recordFile<SweepRecord>(R, reportedFolder(o), 'sweep.json').provenance.node, "its record's Node is its run's").toBe(node);
		expect(o.said, 'and it says so').toContain(`note: the approved record was taken on Node ${approvedNode}, and this sweep's run on Node ${node}: Node is not the engine J3 binds, so it is reported, never refused\n`);
	});

	it("PREDICTED RED (F-12) — before the scan: another engine, rule set or scope settings than the approved record's refuse --write before its build starts, each named in its order (the engine's fields, the rule set, the scope settings), and so does a rule set it cannot read; the limb for an entry HEAD does not track goes with the per-file counts (Design F §9)", () => {
		const { R } = started('writebefore', { 'src/a.ts': LINE_X });
		const refused = (what: string, more: SweepSeams = {}): string => {
			let spawned = 0;
			const seams = seamsAt(R, WRITE_AT, {}, more);
			const spawn: Spawn = (args) => {
				spawned += 1;
				return (seams.spawn as Spawn)(args);
			};
			const o = commandOn(R, ['--write'], { ...seams, spawn });
			expect([o.code, o.report?.outcome, spawned], `${what}: refused before the scan, which never started: ${o.refused}`).toEqual([EXIT.REFUSED, 'refused', 0]);
			return (o.report?.reasons ?? []).join(' | ');
		};
		const rules = JSON.parse(R.read(RULES_FILE) ?? '{}') as { rules: string[] };
		R.write(RULES_FILE, `${JSON.stringify({ ...rules, rules: [...rules.rules, 'typescript:S10'] }, null, '\t')}\n`);
		R.write(PROPERTIES_FILE, FIXTURE_PROPERTIES.replace('**/*.test.ts', '**/*.spec.ts'));
		R.commit('another rule set, and other scope settings', [RULES_FILE, PROPERTIES_FILE]);
		expect(control(R), 'the check reads neither').toEqual([]);
		expect(refused('another engine, rule set and scope settings', { engine: () => ({ ...ENGINE, sonarjs: '14.5.0.1' }) }), 'all three, in their order').toBe(
			[
				`the approved record was taken under sonarjs ${ENGINE.sonarjs}, and this sweep runs 14.5.0.1: ${REBASELINE}`,
				`the approved record was taken under another rule set: ${REBASELINE}`,
				`the approved record was taken under other scope settings (the census's properties, suffixes or tsconfigs): ${REBASELINE}`
			].join('; ')
		);
		R.git('rm', '-q', '--', RULES_FILE);
		R.commitIndex('the rule set deleted');
		expect(refused('a rule set it cannot read'), 'the rule set, judged before the check by its own step (Design F 8.2)').toBe(`${RULES_FILE} cannot be read, and the sweep judges its rule set before the check`);
	});
});

// ── What a sweep expects not to analyse ──────────────────────────────────────────────────────────────────────────

describe("what a sweep expects not to analyse, by rule (measured by S4's probes)", () => {
	// Each kind as the runner records it under /5: the runner's fixed word for why, beside the server's words.
	const SERVER = notAnalysedResult('noFile', 'No file to analyze');
	const INDEXED = notAnalysedResult('notIndexed', '0 files indexed');
	const ANALYZER = notAnalysedResult('bridgeTookNone', '0 source files to be analyzed');

	it("a file over the server's 5 MiB, a declaration file and a file over SonarJS's 1,000,000 bytes are expected; a small file is not", () => {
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
			'scripts/mutants/ledger.ts': SERVER,
			'apps/x/src/app.d.ts': INDEXED,
			'scripts/big.ts': ANALYZER,
			'scripts/a.ts': ok({})
		};
		expect(notAnalysedCheck(listed, results)).toEqual({
			notAnalysed: {
				'scripts/mutants/ledger.ts': "over the server's 5 MiB limit (5242880 bytes)",
				'apps/x/src/app.d.ts': 'a declaration file, which SonarJS leaves out by default (**/*.d.ts)',
				'scripts/big.ts': "over SonarJS's limit of 1000000 bytes"
			},
			problems: [],
			unexpected: []
		});
	});

	it('PREDICTED RED — a file not analysed that no rule expects: a parse failure, and a failed analysis (F-1)', () => {
		const parse = notAnalysedResult('parse', 'at line 2: Expression expected.');
		expect(notAnalysedCheck([{ file: 'scripts/syntax.ts', bytes: 80 }], { 'scripts/syntax.ts': parse }).problems).toEqual([
			'scripts/syntax.ts: not analysed (not analysed: the analyzer could not parse it: "at line 2: Expression expected."), and no rule expects it: a new kind of skip needs its own rule beside the three in expectedNotAnalysed (scripts/sonar/baseline.ts), with its ruling, or a fix to the file, before a sweep may hold it'
		]);
		const failed = notAnalysedResult('analyze', 'from TypeScript: Debug Failure.');
		expect(notAnalysedCheck([{ file: 'scripts/fails.ts', bytes: 80 }], { 'scripts/fails.ts': failed }).problems).toEqual([
			'scripts/fails.ts: not analysed (not analysed: the analyzer failed on it: "from TypeScript: Debug Failure."), and no rule expects it: a new kind of skip needs its own rule beside the three in expectedNotAnalysed (scripts/sonar/baseline.ts), with its ruling, or a fix to the file, before a sweep may hold it'
		]);
	});

	it('PREDICTED RED — a file a rule expects, which the analyzer named: the rule does not hold for this engine', () => {
		expect(notAnalysedCheck([{ file: 'apps/x/src/app.d.ts', bytes: 400 }], { 'apps/x/src/app.d.ts': ok({}) }).problems).toEqual([
			'apps/x/src/app.d.ts: expected not to be analysed (a declaration file, which SonarJS leaves out by default (**/*.d.ts)), but the analyzer named it: the rule does not hold for this engine'
		]);
	});

	it('PREDICTED RED — a file a rule expects, skipped for another reason', () => {
		expect(notAnalysedCheck([{ file: 'scripts/mutants/ledger.ts', bytes: 11_203_202 }], { 'scripts/mutants/ledger.ts': INDEXED }).problems).toEqual([
			`scripts/mutants/ledger.ts: expected not to be analysed (over the server's 5 MiB limit (5242880 bytes)), but for another reason (not analysed: the server indexed no file ("0 files indexed"))`
		]);
	});
});

// ── After the scan ───────────────────────────────────────────────────────────────────────────────────────────────

describe('after the scan: a run not as the rules expect writes nothing (F-10)', () => {
	it('PREDICTED RED (F-10) — --first, a file that timed out: nothing written, exit 4, the file listed, through the command and its report', () => {
		const R = jpwbRepo('f10timeout');
		R.write('src/a.ts', LINE_X);
		R.write('src/b.ts', LINE_Y);
		R.commit('code', ['src/a.ts', 'src/b.ts']);
		const o = commandOn(R, ['--first'], seamsAt(R, SWEPT_AT, { timedOut: ['src/a.ts'] }));
		expect([o.code, o.report], `exit 4, its report: ${o.refused}`).toEqual([
			EXIT.UNEXPECTED,
			{
				outcome: 'unexpected',
				mode: 'first',
				reasons: ['src/a.ts: not analysed (timeout), and no rule expects it: a new kind of skip needs its own rule beside the three in expectedNotAnalysed (scripts/sonar/baseline.ts), with its ruling, or a fix to the file, before a sweep may hold it'],
				files: ['src/a.ts'],
				timedOut: true,
				afterScan: true
			}
		]);
		expect([existsSync(join(R.root, BASELINE_FILE)), readdirSync(join(R.root, RECORDS_DIR)), R.git('status', '--porcelain', '--untracked-files=all')], 'nothing written').toEqual([false, ['cycle-6'], '']);
		expect(o.said).toContain('sonar:sweep --first: nothing written;');
	});

	it('CONTROL — --first on a run the rules account for writes its record, the baseline and the line, and says so in its report', () => {
		const R = jpwbRepo('f10written');
		R.write('src/a.ts', LINE_X);
		R.write('src/types.d.ts', 'export type T = 1;\n');
		const code = R.commit('code', ['src/a.ts', 'src/types.d.ts']);
		const folder = recordFolderName('2026-11-18', code);
		const o = commandOn(R, ['--first'], seamsAt(R, SWEPT_AT));
		expect([o.code, o.report], `written: ${o.refused}`).toEqual([EXIT.WRITTEN, { outcome: 'written', mode: 'first', record: `${RECORDS_DIR}/${folder}`, newFindings: 0, reasons: [] }]);
		const b = JSON.parse(R.read(BASELINE_FILE) ?? 'null') as BaselineFile;
		expect(
			[b.findings.map((f) => `${f.rule} ${f.code} ${f.count}`), b.notAnalysed],
			'the baseline: what the record found, and the declaration file the rules expect not to analyse'
		).toEqual([[`${HELD_X} 1`], [{ path: 'src/types.d.ts', kind: 'notIndexed' }]]);
		expect(pageRegion(R.read(OPERATIONS_PAGE) ?? '')?.lines, "the page's one cycle line, between its markers").toEqual([expect.stringContaining(`[${folder}](sonar-cycles/${folder}/README.md)`)]);
		expect(o.said).toContain(`sonar:sweep --first: wrote ${RECORDS_DIR}/${folder}/`);
	});

	it('PREDICTED RED (F-10) — --write, a file that timed out: nothing written, exit 4, the file listed, through the command and its report', () => {
		const { R, folder } = started('writef10', { 'src/a.ts': LINE_X, 'src/b.ts': LINE_Y });
		const o = commandOn(R, ['--write'], seamsAt(R, WRITE_AT, { timedOut: ['src/a.ts'] }));
		expect([o.code, o.report], `exit 4, its report: ${o.refused}`).toEqual([
			EXIT.UNEXPECTED,
			{
				outcome: 'unexpected',
				mode: 'write',
				reasons: ['src/a.ts: not analysed (timeout), and no rule expects it: a new kind of skip needs its own rule beside the three in expectedNotAnalysed (scripts/sonar/baseline.ts), with its ruling, or a fix to the file, before a sweep may hold it'],
				files: ['src/a.ts'],
				timedOut: true,
				afterScan: true
			}
		]);
		expect([readdirSync(join(R.root, RECORDS_DIR)).sort(byCodePoint), R.git('status', '--porcelain', '--untracked-files=all')], 'nothing written').toEqual([['cycle-6', folder].sort(byCodePoint), '']);
		expect(o.said).toContain('sonar:sweep --write: nothing written;');
	});
});

describe('the command: its modes and its report (F-12)', () => {
	it('takes one mode, and a report file; anything else is its usage: --first, --write, --fit, --next-id and --redact (Design F §5), and --prune no more (Design F §9)', () => {
		expect(parseCommand(['--write'])).toEqual({ mode: 'write' });
		expect(parseCommand(['--fit', '--report=r.json'])).toEqual({ mode: 'fit', report: 'r.json' });
		expect(parseCommand(['--report=r.json', '--first'])).toEqual({ mode: 'first', report: 'r.json' });
		expect([parseCommand(['--next-id']), parseCommand(['--redact'])]).toEqual([{ mode: 'next-id' }, { mode: 'redact' }]);
		for (const argv of [[], ['--first', '--write'], ['--write', '--report='], ['--bogus'], ['--write', '--x'], ['--prune']]) expect(parseCommand(argv), JSON.stringify(argv)).toBeUndefined();
		// A name a plain object's prototype answers is no mode either: the modes are read by their table's own keys alone.
		const inherited = ['constructor', '__proto__', 'toString', 'hasOwnProperty'];
		for (const name of inherited) expect(parseCommand([name]), name).toBeUndefined();
		const R = jpwbRepo('usage');
		const spawn: Spawn = (args) => {
			throw new Error(`a use the command does not take started bun ${args.join(' ')}`);
		};
		const usage = 'usage: bun run sonar:sweep -- (--first | --write | --fit | --next-id | --redact) [--report=<file>]\n';
		for (const name of inherited) {
			const o = commandOn(R, [name], seamsAt(R, SWEPT_AT, {}, { spawn }));
			expect([o.code, o.report, o.refused], `through the command, its usage: ${name}`).toEqual([EXIT.REFUSED, undefined, usage]);
		}
	});

	it("no mode is refused as not built: --redact, the last mode a step of the build plan builds (Step 12), runs as its own mode, with no scan, and on a checkout whose records clause 7 finds clean exits 0 with its report, starting nothing and writing nothing (--write: Step 8; --fit: Step 9; --next-id: Step 11)", () => {
		const R = jpwbRepo('notbuilt');
		const spawn: Spawn = (args) => {
			throw new Error(`--redact started bun ${args.join(' ')}`);
		};
		const o = commandOn(R, ['--redact'], seamsAt(R, SWEPT_AT, {}, { spawn }));
		expect([o.code, o.report, o.said, o.refused], 'its own mode, with nothing to rewrite').toEqual([EXIT.WRITTEN, { outcome: 'written', mode: 'redact', reasons: [] }, REDACT_SAYS.nothing, '']);
		expect(R.git('status', '--porcelain', '--untracked-files=all'), 'nothing written').toBe('');
	});

	it("PREDICTED RED (F-12) — a refusal exits 2, and its report says refused; the report is written whatever the outcome: --first on a tree the check holds red, a baseline file committed before any record, refuses before its scan", () => {
		const R = jpwbRepo('refusedreport');
		R.write(BASELINE_FILE, '{}\n');
		R.commit('a baseline file, and no record', [BASELINE_FILE]);
		const asked: string[] = [];
		const spawn: Spawn = (args) => {
			asked.push(args.join(' '));
			return { status: 0 };
		};
		const o = commandOn(R, ['--first'], seamsAt(R, SWEPT_AT, {}, { spawn }));
		const reason = 'the check is red, and a sweep records only a tree the check holds green: BEFORE: a baseline file, and no record: delete it (git rm it if HEAD holds it)';
		expect([o.code, o.report, o.refused], 'refused, its report written').toEqual([EXIT.REFUSED, { outcome: 'refused', mode: 'first', reasons: [reason] }, `sonar:sweep refused: ${reason}\n`]);
		expect(asked, 'before its scan: neither the build nor the runner').toEqual([]);
	});

	it('PREDICTED RED (F-12, SWB-8) — an error that is not a refusal exits 5, "crashed", never 1, which means written with new findings: --first whose spawn throws', () => {
		expect([EXIT.NEW_FINDINGS, EXIT.CRASHED]).toEqual([1, 5]);
		const R = jpwbRepo('crashreport');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const spawn: Spawn = () => {
			throw new Error('bun cannot be started here');
		};
		const o = commandOn(R, ['--first'], seamsAt(R, SWEPT_AT, {}, { spawn }));
		expect([o.code, o.report, o.refused]).toEqual([EXIT.CRASHED, { outcome: 'crashed', mode: 'first', reasons: ['bun cannot be started here'] }, 'sonar:sweep crashed: bun cannot be started here\n']);
		expect(R.git('status', '--porcelain', '--untracked-files=all'), 'nothing written').toBe('');
	});

	it("8.4 R3-4 CENSUS NAMED — a committed scope census that does not parse: the sweep crashes (exit 5) before its scan, and its crash text names the census file before the parser's words (Design F 8.4, §9's runner item; R3-4)", () => {
		const R = jpwbRepo('censusnamed');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const bad = '{ "files": [\n';
		R.write(CENSUS_FILE, bad);
		R.git('add', '--', CENSUS_FILE);
		R.git('commit', '-q', '-m', 'a census that does not parse, committed as written (commit() would regenerate it)');
		expect(R.git('show', `HEAD:./${CENSUS_FILE}`), 'HEAD holds the census as written').toBe(bad);
		const asked: string[] = [];
		const spawn: Spawn = (args) => {
			asked.push(args.join(' '));
			return { status: 0 };
		};
		const o = commandOn(R, ['--first'], seamsAt(R, SWEPT_AT, {}, { spawn }));
		const reason = `${CENSUS_FILE}: ${parseError(bad)}`;
		expect([o.code, o.report, o.refused]).toEqual([EXIT.CRASHED, { outcome: 'crashed', mode: 'first', reasons: [reason] }, `sonar:sweep crashed: ${reason}\n`]);
		expect(asked, 'before its scan: neither the build nor the runner').toEqual([]);
	});

	it("8.4 R3-4 RUN FILE NAMED — the runner's run.json that does not parse: the sweep crashes (exit 5) after its scan, and its crash text names the file, from the JPWB root, before the parser's words, as for each JSON file the sweep reads through its one reader: the census, the toolchain's matrix and machine paths, and the runner's run.json and results.json (Design F 8.4; R3-4's general form)", () => {
		const R = jpwbRepo('runjsonnamed');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const bad = '{ "schema": \n';
		let file = '';
		const after = (): void => {
			const sweeps = join(R.root, '.sonar-remediation', 'sweeps');
			const runs = readdirSync(sweeps);
			expect(runs, "the runner's one run folder").toHaveLength(1);
			file = `.sonar-remediation/sweeps/${runs[0]}/run.json`;
			writeFileSync(join(R.root, file), bad);
		};
		const o = commandOn(R, ['--first'], seamsAt(R, SWEPT_AT, { after }));
		const reason = `${file}: ${parseError(bad)}`;
		expect([o.code, o.report, o.refused]).toEqual([EXIT.CRASHED, { outcome: 'crashed', mode: 'first', reasons: [reason] }, `sonar:sweep crashed: ${reason}\n`]);
	});
});

// ── The writer: the first record, and what a later write holds (Design F §3, §5.2) ────────────────────────────────

describe("the writer: the first record's found is the run's, and a later write holds no more than every record found, by identity (Design F §3, §5.2)", () => {
	it("CONTROL — the first baseline is exactly the counts of the files the sweep analysed, and another sensor's in a file the analyzer skipped (F-16): by identity, the first record's found is the run's under F-16's selection, and the baseline its found", () => {
		const results: RunResults = {
			'src/a.ts': analysedResult(runFinding('typescript:S3776', 1, 'function f() {'), runFinding('typescript:S3776', 9, 'function f() {'), runFinding('javascript:S3776', 4, 'function  f()  {')),
			'src/b.ts': analysedResult(),
			'src/c.ts': unanalysedResult('bridgeTookNone', runFinding('secrets:S6290', 1, "const key = 'x';"), runFinding('typescript:S1', 2, 'not shown')),
			'src/d.ts': unanalysedResult('notIndexed', runFinding('secrets:S6290', 1, 'nor this'))
		};
		const rec = sweepRecord('first', SWEPT_AT, { found: foundOf(results) });
		const first = { folder: recordFolderName(rec.date, rec.commit), rec };
		expect(
			baselineFileOf({ approved: first, tree: [first], evidence: [rec] }).findings.map((f) => `${f.rule} ${f.code} ${f.count}`),
			"by identity: S3776's three findings, TypeScript's and JavaScript's, one identity; the secret another sensor read in the file the JS/TS analyzer took none of; and nothing else"
		).toEqual(['S3776 functionf(){ 3', "S6290 constkey='x'; 1"]);
	});

	it('PREDICTED RED — a finding seeded since the last sweep is reported as new, and not held: --write over a copy of a held line and a new line exits 1, each new identity reported with every place of it, its record finds all three, and the baseline holds what it held', () => {
		const { R } = started('writeseeded', { 'src/a.ts': LINE_X });
		R.write('src/a.ts', LINE_X + LINE_Y);
		R.write('src/b.ts', LINE_X);
		R.commit('a copy of the held line, and a new line', ['src/a.ts', 'src/b.ts']);
		const { folder, o } = writeCommitted(R, WRITE_AT);
		expect([o.code, o.report], 'exit 1, two new').toEqual([EXIT.NEW_FINDINGS, { outcome: 'written', mode: 'write', record: `${RECORDS_DIR}/${folder}`, newFindings: 2, reasons: [] }]);
		expect(o.said.split('\n'), 'each new identity, with every place of it').toEqual(expect.arrayContaining(['new: S1 `constx=1;//@S1`: 1, at src/a.ts:1, src/b.ts:1', 'new: S2 `consty=2;//@S2`: 1, at src/a.ts:2']));
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		expect(
			rec.found.flatMap((e) => e.at.map((a) => `${e.rule} ${a.path}:${a.line}`)),
			'its record finds all three'
		).toEqual(['S1 src/a.ts:1', 'S1 src/b.ts:1', 'S2 src/a.ts:2']);
		expect(heldNow(R), 'the baseline holds what it held').toEqual({ [HELD_X]: 1 });
		expect((R.read(`${RECORDS_DIR}/${folder}/README.md`) ?? '').split('\n'), 'its README, against the records').toEqual(
			expect.arrayContaining(['New: 2 finding(s), not held: each is to be fixed, or excepted.', '- S1: 1, at `src/a.ts` line 1, `src/b.ts` line 1', 'Fallen: none.', 'Kept: none.', 'Expired: none.'])
		);
	});

	it("a fall is written; one in a file whose bytes did not change is reported apart: --write over a fixed line holds one fewer from then on; a finding the engine no longer reports in a file whose bytes are the last sweep's falls too, reported apart, another file or the build changed, not it", () => {
		const lineZ = 'const z = 3; // @S3\n';
		const { R } = started('writefall', { 'src/a.ts': LINE_X + LINE_Y, 'src/b.ts': lineZ });
		R.write('src/a.ts', `${LINE_X}const y = 2;\n`);
		R.commit('a line fixed', ['src/a.ts']);
		const quiet = runFileEdited<Record<string, { findings: unknown[] }>>(R, WRITE_AT, 'results.json', (r) => {
			(r['src/b.ts'] as { findings: unknown[] }).findings = [];
		});
		const { folder, o } = writeCommitted(R, WRITE_AT, { after: quiet });
		expect(o.code, `nothing new: ${o.refused}`).toBe(EXIT.WRITTEN);
		expect(heldNow(R), 'held one fewer of each, from then on').toEqual({ [HELD_X]: 1 });
		expect(recordFile<SweepRecord>(R, folder, 'sweep.json').outcome.fallen, 'two fell').toBe(2);
		const readme = (R.read(`${RECORDS_DIR}/${folder}/README.md`) ?? '').split('\n');
		expect(readme, 'the fixed line').toContain('- S2: 1, where the last sweep found or kept it: `src/a.ts` line 2');
		expect(readme, 'the quiet one, apart').toContain(
			'- S3: 1, where the last sweep found or kept it: `src/b.ts` line 1 (reported apart: the bytes of its files did not change, so another file or the build changed, not these)'
		);
		expect(o.said, 'and said apart').toContain('fallen apart: S3 `constz=3;//@S3`: 1: the bytes of src/b.ts did not change, so another file or the build changed, not these\n');
		expect(o.said, 'the fixed line is not apart').not.toContain('fallen apart: S2');
	});

	it("a file the sweep did not analyse keeps its counts (J4); a file no longer in the scope leaves, as a fall: --write over a file grown past SonarJS's 1,000,000 bytes keeps its finding by its lines at the commit swept, and a deleted file's finding falls", () => {
		const { R } = started('writekept', { 'src/a.ts': LINE_X, 'src/b.ts': LINE_Y });
		R.write('src/a.ts', `${LINE_X}${PAST_SONARJS}`);
		rmSync(join(R.root, 'src', 'b.ts'));
		R.commit("a.ts grown past SonarJS's limit, and b.ts deleted");
		const { folder, o } = writeCommitted(R, WRITE_AT);
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		expect([rec.notAnalysed, rec.found], 'not analysed: the JS/TS analyzer took none of it').toEqual([[{ path: 'src/a.ts', kind: 'bridgeTookNone' }], []]);
		expect(rec.kept, 'its finding kept (J4): one line of its code at the commit swept, one finding on it in the last sweep').toEqual([
			{ path: 'src/a.ts', key: 'typescript:S1', code: 'constx=1;//@S1', count: 1, perLine: 1 }
		]);
		expect([o.code, rec.outcome.kept, rec.outcome.fallen, heldNow(R)], "held as kept, and the deleted file's finding fallen").toEqual([EXIT.WRITTEN, 1, 1, { [HELD_X]: 1 }]);
	});

	it("F-R3-2 READ AFTER COUNT — the sweep's reads after the runner's last count of the tree: a file the sweep did not analyse, edited after that count and before the sweep reads its lines, is the worktree's refusal after the scan, never a record whose kept the edit wrote (Design F §5.2, F:L320, F:L108, F:L330-331)", () => {
		const { R } = started('readaftercount', { 'src/a.ts': LINE_X });
		R.write('src/a.ts', `${LINE_X}${PAST_SONARJS}`);
		R.commit("a.ts grown past SonarJS's limit");
		const o = commandOn(R, ['--write'], seamsAt(R, WRITE_AT, { after: () => R.write('src/a.ts', PAST_SONARJS) }));
		const record = o.report?.record;
		const kept = record === undefined ? 'no record' : recordFile<SweepRecord>(R, record.slice(RECORDS_DIR.length + 1), 'sweep.json').kept;
		expect([o.report?.outcome, o.report?.worktree, o.report?.afterScan, kept], "an edit after the runner's last count: the worktree's, after the scan, and no record").toEqual(['refused', true, true, 'no record']);
	});

	it("F-R3-3 PAGE AFTER COUNT — the operations page edited after the runner's last count, its two markers lost, is an edit made while the sweep ran: the worktree's refusal after the scan, so the monthly step's claim takes the cause worktree and holds nothing, as the operations page says (Design F §5.4, F:L478-481; sonarqube.md's monthly step: 'for an edit or a commit made while it ran, nothing')", () => {
		const { R } = started('pageaftercount', { 'src/a.ts': LINE_X });
		const page = R.read(OPERATIONS_PAGE) ?? '';
		const markerless = page.replace(`${RECORDS_END}\n`, '');
		expect(markerless, 'the page as the fixture writes it holds its end marker').not.toBe(page);
		const o = commandOn(R, ['--write'], seamsAt(R, WRITE_AT, { after: () => R.write(OPERATIONS_PAGE, markerless) }));
		const cause = o.report === undefined ? 'no report' : causeOf(o.report, () => ({}));
		expect([o.report?.outcome, o.report?.worktree, o.report?.afterScan, cause], "the page's markers lost after the runner's last count: the worktree's, after the scan, its claim's cause worktree").toEqual(['refused', true, true, 'worktree']);
	});

	it("F-R3-2 COMMIT AFTER COUNT — the sweep's reads after the runner's last count of the tree: a file the sweep did not analyse, edited and committed after that count, moves HEAD off the commit swept: the worktree's refusal after the scan, never a record whose kept the commit wrote (Design F §5.2, F:L320, F:L330-331)", () => {
		const { R } = started('commitaftercount', { 'src/a.ts': LINE_X });
		R.write('src/a.ts', `${LINE_X}${PAST_SONARJS}`);
		R.commit("a.ts grown past SonarJS's limit");
		const after = (): void => {
			R.write('src/a.ts', PAST_SONARJS);
			R.commit('a.ts edited and committed while the sweep ran', ['src/a.ts']);
		};
		const o = commandOn(R, ['--write'], seamsAt(R, WRITE_AT, { after }));
		const record = o.report?.record;
		const kept = record === undefined ? 'no record' : recordFile<SweepRecord>(R, record.slice(RECORDS_DIR.length + 1), 'sweep.json').kept;
		expect([o.report?.outcome, o.report?.worktree, o.report?.afterScan, kept], "a commit after the runner's last count: the worktree's, after the scan, and no record").toEqual(['refused', true, true, 'no record']);
	});

	it("F-R3-2 SIZE AFTER COUNT — a file the sweep analysed, grown past SonarJS's limit after the runner's last count of the tree, is the worktree's refusal after the scan: a change made during the scan is never a defect, nor a record (Design F §5.2, F:L330-336)", () => {
		const { R } = started('sizeaftercount', { 'src/a.ts': LINE_X });
		const o = commandOn(R, ['--write'], seamsAt(R, WRITE_AT, { after: () => R.write('src/a.ts', PAST_SONARJS) }));
		const record = o.report?.record;
		const kept = record === undefined ? 'no record' : recordFile<SweepRecord>(R, record.slice(RECORDS_DIR.length + 1), 'sweep.json').kept;
		expect([o.report?.outcome, o.report?.worktree, o.report?.afterScan, kept], "a file grown after the runner's last count: the worktree's, after the scan, and no record").toEqual(['refused', true, true, 'no record']);
	});

	it("PREDICTED RED (F-16) — in a file the JS/TS analyzer skipped, its JS/TS counts are kept and another sensor's are compared: a new secret is new: --write over a file grown past SonarJS's 1,000,000 bytes keeps its TypeScript finding, and the secret the text-and-secrets sensor finds there is found, and new", () => {
		const { R } = started('writesecret', { 'src/a.ts': LINE_X });
		R.write('src/a.ts', `${LINE_X}${PAST_SONARJS}`);
		R.commit("a.ts grown past SonarJS's limit", ['src/a.ts']);
		const secret = { rule: 'secrets:S6290', line: 1, column: 1, message: 'a secret on its line', code: LINE_X.trimEnd() };
		const sensed = runFileEdited<Record<string, { findings: unknown[] }>>(R, WRITE_AT, 'results.json', (r) => {
			(r['src/a.ts'] as { findings: unknown[] }).findings = [secret];
		});
		const { folder, o } = writeCommitted(R, WRITE_AT, { after: sensed });
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		expect(rec.kept.map((k) => `${k.key} ${k.count}`), 'its TypeScript finding kept').toEqual(['typescript:S1 1']);
		expect(rec.found.map((e) => `${e.rule} ${e.code}`), "the other sensor's secret found").toEqual(['S6290 constx=1;//@S1']);
		expect([o.code, o.report?.newFindings, heldNow(R)], 'the secret new, and not held').toEqual([EXIT.NEW_FINDINGS, 1, { [HELD_X]: 1 }]);
	});

	it("PREDICTED RED — --first over an existing baseline is refused, and --write where none is: --first where HEAD's history holds a proper record, and --write where it holds none, each before its scan, with its words", () => {
		const R = jpwbRepo('writenone');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const never: Spawn = (args) => {
			throw new Error(`a refused sweep started bun ${args.join(' ')}`);
		};
		const none = { outcome: 'refused', mode: 'write', reasons: ["--write is a later sweep, and HEAD's history holds no proper record: the first sweep is --first"] };
		const write = commandOn(R, ['--write'], seamsAt(R, WRITE_AT, {}, { spawn: never }));
		expect([write.code, write.report], `--write where none is: ${write.refused}`).toEqual([EXIT.REFUSED, none]);
		// Before any proper record the check reads no page (clause 1), so a page without its markers is --write's own refusal
		// to make, and Design F's order puts "--write when no version exists" before it.
		R.write(OPERATIONS_PAGE, FIXTURE_PAGE.replace(`${RECORDS_END}\n`, ''));
		R.commit('the page without its end marker', [OPERATIONS_PAGE]);
		const unmarked = commandOn(R, ['--write'], seamsAt(R, WRITE_AT, {}, { spawn: never }));
		expect([unmarked.code, unmarked.report], `--write where none is, the page without its markers: ${unmarked.refused}`).toEqual([EXIT.REFUSED, none]);
		R.write(OPERATIONS_PAGE, FIXTURE_PAGE);
		R.commit('the page put back', [OPERATIONS_PAGE]);
		const { folder } = firstCommitted(R);
		const first = commandOn(R, ['--first'], seamsAt(R, WRITE_AT, {}, { spawn: never }));
		expect([first.code, first.report], `--first where one is: ${first.refused}`).toEqual([
			EXIT.REFUSED,
			{ outcome: 'refused', mode: 'first', reasons: [`--first is the first sweep, and HEAD's history holds a proper record already (${folder}): a later sweep is --write`] }
		]);
	});
});

// ── Expiry, carried from S5 (Design F §5.3) ───────────────────────────────────────────────────────────────────────

describe("expiry, carried from S5: a --write lists each exception past its term, a pinned one by its whole pin and a marked one by its sites (Design F §5.3)", () => {
	const pinned = (path: string, code: string): { readonly pinned: Pinned } => ({ pinned: { path, code, findings: 1 } });

	it("PREDICTED RED — an exception that expired before the sweep's date: its marked sites are new; a pinned one is no longer held: EXPIRED lists the pinned entry's whole pin, its named its own findings (expiredOf), EXPIRED MARKED each file of the marked entry with the sites S5's scan finds citing it (expiredMarkedOf), and the held count takes the pin's named off its identity", () => {
		const register = registerHolding(
			exceptionEntry('EXC-005', { pinned: { path: 'src/r.ts', code: 'let v = 9;', findings: 2 } }, { temporary: true, expiry: '2026-11-30' }),
			exceptionEntry('EXC-001', { locations: [{ path: 'src/m.ts', markers: 2 }, { path: 'src/n.ts', markers: 1 }] }, { temporary: true, expiry: '2026-12-17' }),
			exceptionEntry('EXC-002', pinned('src/p.ts', 'let w = 0;'), { temporary: true, expiry: '2026-12-01' }),
			exceptionEntry('EXC-003', pinned('src/q.ts', 'let w = 0;'), { temporary: true, expiry: '2027-01-01' }),
			exceptionEntry('EXC-004', { locations: [{ path: 'src/o.ts', markers: 1 }] }, { temporary: true, expiry: '2027-01-01' })
		);
		expect(expiredOf(register, '2026-12-18'), "each pinned entry past its term, as its whole pin, its named its own findings, by entry").toEqual([
			{ entry: 'EXC-002', ruling: 'REG-D-900', path: 'src/p.ts', key: 'typescript:S1', code: 'letw=0;', expiry: '2026-12-01', named: 1 },
			{ entry: 'EXC-005', ruling: 'REG-D-900', path: 'src/r.ts', key: 'typescript:S1', code: 'letv=9;', expiry: '2026-11-30', named: 2 }
		]);
		const { markers } = scanScope([
			{ path: 'src/m.ts', text: markedSites('EXC-001', 2) },
			{ path: 'src/n.ts', text: markedSites('EXC-001', 1) },
			{ path: 'src/o.ts', text: markedSites('EXC-004', 1) }
		]);
		expect(expiredMarkedOf(register, markers, '2026-12-18'), "the marked entry past its term, each file with its sites, as S5's scan finds them").toEqual([
			{ entry: 'EXC-001', path: 'src/m.ts', sites: 2 },
			{ entry: 'EXC-001', path: 'src/n.ts', sites: 1 }
		]);
		const first = sweepRecord('first', SWEPT_AT, { found: foundW('src/p.ts', 'src/q.ts') });
		const write = sweepRecord('write', WRITE_AT, { found: foundW('src/p.ts', 'src/q.ts'), expired: expiredOf(register, '2026-12-18').filter((x) => x.entry === 'EXC-002') });
		expect(heldOver([first, write]), "the pinned finding no longer held: its named off its identity, the running pin's twin held").toEqual({ [W]: 1 });
	});

	it("one expiring on the sweep's date, and one with no expiry, are not expired: neither EXPIRED nor EXPIRED MARKED lists an entry whose expiry is the sweep's date, or one that has none; the day after, the dated ones are", () => {
		const register = registerHolding(
			exceptionEntry('EXC-001', pinned('src/p.ts', 'let w = 0;'), { temporary: true, expiry: '2026-12-18' }),
			exceptionEntry('EXC-002', pinned('src/q.ts', 'let w = 0;'), { temporary: false }),
			exceptionEntry('EXC-003', { locations: [{ path: 'src/m.ts', markers: 1 }] }, { temporary: true, expiry: '2026-12-18' }),
			exceptionEntry('EXC-004', { locations: [{ path: 'src/n.ts', markers: 1 }] }, { temporary: true, review: '2026-01-01' })
		);
		const { markers } = scanScope([
			{ path: 'src/m.ts', text: markedSites('EXC-003', 1) },
			{ path: 'src/n.ts', text: markedSites('EXC-004', 1) }
		]);
		expect([expiredOf(register, '2026-12-18'), expiredMarkedOf(register, markers, '2026-12-18')], 'on the day, and with no expiry: none').toEqual([[], []]);
		expect(
			[expiredOf(register, '2026-12-19').map((x) => x.entry), expiredMarkedOf(register, markers, '2026-12-19').map((x) => x.entry)],
			'the day after: the dated ones'
		).toEqual([['EXC-001'], ['EXC-003']]);
	});
});

// ── The record (Design F §3) ──────────────────────────────────────────────────────────────────────────────────────

describe("the record: the runner's own files, a README, and a line in the operations page (Design F §3, §6.6)", () => {
	it("the README names the tree, the engine, the files not analysed, the baseline and every finding; a write's names, against the records, what is new, what fell, was kept or expired, by rule, place and count, with no message and no code (Design F §3, F:L128-129)", () => {
		const results: RunResults = {
			'src/a.ts': analysedResult(runFinding('typescript:S1', 3, 'const x = 1; // the line')),
			'src/big.ts': unanalysedResult('bridgeTookNone')
		};
		const rec = sweepRecord('write', WRITE_AT, {
			found: foundOf(results),
			notAnalysed: [{ path: 'src/big.ts', kind: 'bridgeTookNone' }],
			kept: [{ path: 'src/big.ts', key: 'typescript:S2', code: 'consty=2;', count: 2, perLine: 1 }],
			expired: [pinOfW('EXC-001', 'src/p.ts', 'REG-D-900', '2026-12-01')],
			expiredMarked: [{ entry: 'EXC-002', path: 'src/m.ts', sites: 2 }],
			outcome: { listed: 2, analysed: 1, notAnalysed: 1, findings: 1, files: 1, new: 3, fallen: 3, kept: 2, expired: 1, expiredMarked: 1 }
		});
		const comparison: Comparison = {
			new: [{ rule: 'S1', code: 'constx=1;//theline', count: 1, at: [{ path: 'src/a.ts', line: 3 }] }],
			fallen: [
				{ rule: 'S3', code: 'constz=3;', count: 2, at: [{ path: 'src/c.ts', line: 4 }, { path: 'src/c.ts', line: 5 }], sameBytes: true },
				{ rule: 'S4', code: 'letq=4;', count: 1, at: [{ path: 'src/d.ts', line: 1 }], sameBytes: false }
			],
			markedSites: 2
		};
		const folder = recordFolderName(rec.date, rec.commit);
		// The record holds no rule for a marked entry (§3), so the README names it by the register's (each entry's rule,
		// by its id): EXC-002's is not the pin's, so that a line naming the other entry's rule is seen.
		const entryRules = { 'EXC-001': 'typescript:S1', 'EXC-002': 'typescript:S5' };
		const text = renderReadme({ folder, rec, run: runUnder(rec.commit, rec.startedAt), results, why: { 'src/big.ts': "over SonarJS's limit of 1000000 bytes" }, comparison, entryRules });
		const lines = text.split('\n');
		for (const line of [
			`# The Sonar sweep of ${rec.date}`,
			`| Record | \`${RECORDS_DIR}/${folder}\` |`,
			`| Engine | SonarLint ${ENGINE.extension} (language server ${ENGINE.languageServer}), SonarJS ${ENGINE.sonarjs}, JRE ${ENGINE.jre} |`,
			'| `src/big.ts` | over SonarJS\'s limit of 1000000 bytes | the JS/TS analyzer took no source file |',
			'## Against the records',
			'New: 3 finding(s), not held: each is to be fixed, or excepted.',
			'- S1: 1, at `src/a.ts` line 3',
			"- EXC-002's marked sites, past its term: typescript:S5, 2 in `src/m.ts`",
			'Fallen: 3 finding(s), held no more.',
			'- S3: 2, where the last sweep found or kept it: `src/c.ts` line 4, `src/c.ts` line 5 (reported apart: the bytes of its files did not change, so another file or the build changed, not these)',
			'- S4: 1, where the last sweep found or kept it: `src/d.ts` line 1',
			'Kept: 2 finding(s), in files this sweep did not analyse.',
			'- `src/big.ts`: typescript:S2, 2',
			'Expired: 2 exception(s) past their term; each finding of theirs is new.',
			'- EXC-001, pinned, its expiry 2026-12-01: typescript:S1 in `src/p.ts`, 1 named',
			'- EXC-002, marked: typescript:S5 in `src/m.ts`, 2 site(s)',
			'### `src/a.ts`',
			'- typescript:S1 3:1 typescript:S1 at 3'
		]) {
			expect(lines, 'README.md').toContain(line);
		}
		expect(text, "a write's README has no first baseline's words").not.toContain('## The baseline');
		const against = text.slice(text.indexOf('## Against the records'), text.indexOf('## Findings, by file'));
		for (const said of ['const x = 1; // the line', 'constx=1;//theline', 'consty=2;', 'constz=3;', 'letq=4;', 'letw=0;', 'typescript:S1 at 3']) {
			expect(against, `no code and no message against the records: ${said}`).not.toContain(said);
		}
	});

	it("G-K11 README PATH SPANS — the README writes every repository path in a CommonMark code span no backtick in the path can end, its fence one backtick longer than the path's longest run, both ends padded with one space where the path begins or ends with a backtick or a space, at each place it writes one (a heading, a not-analysed row, a new or fallen place, a kept file, an expired entry's file); so the guard, reading each span as CommonMark gives it, takes each such path whole, and --redact cuts none of it, though each holds a home-like folder after a backtick or a space; and a span whose content, as CommonMark gives it, is no repository path goes to the text test (Design F 8.3 §3, §5.5, Appendix K's 11)", () => {
		/** Each path, a repository path by the PATH test, and its span as §3 writes it, spelled out here. */
		const span: Readonly<Record<string, string>> = {
			'src/a`/home/x.ts': '``src/a`/home/x.ts``',
			'`/home/b.ts': '`` `/home/b.ts ``',
			'src/c.ts`': '`` src/c.ts` ``',
			' /home/d.ts': '`  /home/d.ts `',
			'src/e.ts ': '` src/e.ts  `',
			'src/f``/home/g.ts': '```src/f``/home/g.ts```',
			' /home/h.ts ': '`  /home/h.ts  `'
		};
		const s = (path: string): string => span[path] ?? `no span for ${path}`;
		const results: RunResults = {
			'src/a`/home/x.ts': analysedResult(runFinding('typescript:S1', 3, 'const x = 1;')),
			'`/home/b.ts': analysedResult(runFinding('typescript:S1', 1, 'const x = 1;')),
			' /home/h.ts ': analysedResult(runFinding('typescript:S1', 2, 'const x = 1;')),
			'src/c.ts`': unanalysedResult('bridgeTookNone')
		};
		const rec = sweepRecord('write', WRITE_AT, {
			found: foundOf(results),
			notAnalysed: [{ path: 'src/c.ts`', kind: 'bridgeTookNone' }],
			kept: [{ path: 'src/c.ts`', key: 'typescript:S2', code: 'consty=2;', count: 2, perLine: 1 }],
			expired: [pinOfW('EXC-001', 'src/e.ts ', 'REG-D-900', '2026-12-01')],
			expiredMarked: [{ entry: 'EXC-002', path: '`/home/b.ts', sites: 2 }],
			outcome: { listed: 4, analysed: 3, notAnalysed: 1, findings: 3, files: 3, new: 3, fallen: 1, kept: 2, expired: 1, expiredMarked: 1 }
		});
		const comparison: Comparison = {
			new: [{ rule: 'S1', code: 'constx=1;', count: 1, at: [{ path: ' /home/d.ts', line: 1 }] }],
			fallen: [{ rule: 'S4', code: 'letq=4;', count: 1, at: [{ path: 'src/f``/home/g.ts', line: 2 }], sameBytes: false }],
			markedSites: 2
		};
		const folder = recordFolderName(rec.date, rec.commit);
		const entryRules = { 'EXC-001': 'typescript:S1', 'EXC-002': 'typescript:S5' };
		const text = renderReadme({ folder, rec, run: runUnder(rec.commit, rec.startedAt), results, why: { 'src/c.ts`': "over SonarJS's limit of 1000000 bytes" }, comparison, entryRules });
		const lines = text.split('\n');
		expect(
			[
				`### ${s('src/a`/home/x.ts')}`,
				`### ${s('`/home/b.ts')}`,
				`### ${s(' /home/h.ts ')}`,
				`| ${s('src/c.ts`')} | over SonarJS's limit of 1000000 bytes | the JS/TS analyzer took no source file |`,
				`- ${s('src/c.ts`')}: typescript:S2, 2`,
				`- S1: 1, at ${s(' /home/d.ts')} line 1`,
				`- S4: 1, where the last sweep found or kept it: ${s('src/f``/home/g.ts')} line 2`,
				`- EXC-001, pinned, its expiry 2026-12-01: typescript:S1 in ${s('src/e.ts ')}, 1 named`,
				`- EXC-002's marked sites, past its term: typescript:S5, 2 in ${s('`/home/b.ts')}`,
				`- EXC-002, marked: typescript:S5 in ${s('`/home/b.ts')}, 2 site(s)`
			].filter((line) => !lines.includes(line)),
			"each place the README writes a path: the lines it lacks, each path's span as §3 writes it"
		).toEqual([]);
		expect(guardProblems([{ name: 'README.md', text }], { sweep: false }), "the guard: each path's span taken whole, no part of it read by the text test").toEqual([]);
		expect(redactRecordFile('README.md', text), '--redact: nothing to cut').toBe(text);
		expect(
			guardProblems([{ name: 'README.md', text: 'see ` /home/x.ts `\nsee ``src/a`/home/x.ts``\n' }], { sweep: false }),
			"CommonMark gives the first span's content as /home/x.ts, one space taken from each end, no repository path, so the text test reads it; the second's is a repository path"
		).toEqual(['README.md:1: a machine path']);
	});

	it("G-K11 ESCAPED BACKTICK — a backtick a backslash escapes opens no code span, as CommonMark reads a line, and a backslash a backslash escapes escapes nothing: a home-like folder after an escaped backtick goes to the text test, though the next backtick would close a span around it if the escaped one opened one; one after an escaped backslash stands in a span whose content is a repository path, taken whole (Design F 8.3 §5.5: 'each CommonMark code span', Appendix K's 11; CommonMark 0.31.2 §2.4, §6.1)", () => {
		const text = 'see \\`a /home/u/b` z`\nsee \\\\`src/a /home/u/b`\n';
		expect(guardProblems([{ name: 'README.md', text }], { sweep: false }), 'the first line: no span opens at the escaped backtick, so its home-like folder is read; the second: a span, a repository path').toEqual([
			'README.md:1: a machine path'
		]);
	});

	it("G-K11 SPAN RUNS — a run of backticks closes a code span only where the next run is exactly as long as the one that opened it, and a run that no run of its length follows is text, all of it, as CommonMark reads a line: a span one backtick opens holds a run of two and ends at the next single backtick, its content a repository path taken whole; three backticks that no run of three follows open no span, nor does any part of them, so the home-like folder after them goes to the text test (Design F 8.3 §5.5: 'each CommonMark code span', Appendix K's 11; CommonMark 0.31.2 §6.1)", () => {
		const text = '`src/a``/home/x.ts`\n```src/a`/home/x.ts``\n';
		expect(
			guardProblems([{ name: 'README.md', text }], { sweep: false }),
			'the first line: one span, from its single backtick to the next single one, its content src/a``/home/x.ts, a repository path; the second: no span, so its home-like folder is read'
		).toEqual(['README.md:2: a machine path']);
	});

	it("G-K11 KEPT PLACE — a new or fallen finding's place where a sweep kept it (in a file the sweep did not analyse) is written as every repository path the README writes, in its code span, then (kept <n>): so a path holding a backtick before a home-like folder is taken whole by the guard there too (Design F 8.3 §3, §5.5, Appendix K's 11)", () => {
		const path = 'src/k`/home/k.ts';
		const spanned = '``src/k`/home/k.ts``';
		const results: RunResults = { 'src/a.ts': analysedResult(runFinding('typescript:S1', 1, 'const x = 1;')) };
		const rec = sweepRecord('write', WRITE_AT, {
			found: foundOf(results),
			outcome: { listed: 1, analysed: 1, notAnalysed: 0, findings: 1, files: 1, new: 1, fallen: 2, kept: 0, expired: 0, expiredMarked: 0 }
		});
		const comparison: Comparison = {
			new: [{ rule: 'S1', code: 'constx=1;', count: 1, at: [{ path, kept: 1 }] }],
			fallen: [{ rule: 'S4', code: 'letq=4;', count: 2, at: [{ path, kept: 2 }], sameBytes: false }],
			markedSites: 0
		};
		const text = renderReadme({ folder: recordFolderName(rec.date, rec.commit), rec, run: runUnder(rec.commit, rec.startedAt), results, why: {}, comparison });
		const lines = text.split('\n');
		expect(
			[`- S1: 1, at ${spanned} (kept 1)`, `- S4: 2, where the last sweep found or kept it: ${spanned} (kept 2)`].filter((line) => !lines.includes(line)),
			"each kept place's line the README lacks: its path's span as §3 writes it"
		).toEqual([]);
		expect(guardProblems([{ name: 'README.md', text }], { sweep: false }), "the guard: the kept place's span taken whole, no part of it read by the text test").toEqual([]);
	});

	it("PREDICTED RED (F-16) — the README's and the cycle line's totals count another sensor's finding in a file the analyzer skipped: a write's record counts the secret its F-16 selection found, and its README's Findings row and its cycle line show it", () => {
		const first = sweepRecord('first', SWEPT_AT, { found: foundOf({ 'src/a.ts': analysedResult(runFinding('typescript:S1', 1, 'const x = 1;')) }) });
		const results: RunResults = {
			'src/a.ts': analysedResult(runFinding('typescript:S1', 1, 'const x = 1;')),
			'src/big.ts': unanalysedResult('bridgeTookNone', runFinding('secrets:S6290', 1, "const key = 'k';"))
		};
		const { rec, comparison } = writeOver(first, results, {
			listed: [
				{ file: 'src/a.ts', bytes: 20 },
				{ file: 'src/big.ts', bytes: 1_200_000 }
			]
		});
		expect([rec.outcome.findings, rec.outcome.files], "its outcome: the secret its F-16 selection found, in its file").toEqual([2, 2]);
		const folder = recordFolderName(rec.date, rec.commit);
		const readme = renderReadme({ folder, rec, run: runUnder(rec.commit, rec.startedAt), results, why: { 'src/big.ts': "over SonarJS's limit of 1000000 bytes" }, comparison }).split('\n');
		expect(readme, 'the Findings row').toContain('| Findings | 2 in 2 files |');
		expect(readme, "the secret's file").toContain('### `src/big.ts`');
		expect(recordCycleLine(folder, rec), 'the cycle line').toContain('2 findings in 2 files');
	});

	it("appends the cycle line under §9's marker, after the lines already there, and refuses a page without the marker: under Design F the lines between the two markers are the cycle lines of HEAD's tree's records, a write's after the first's, by startedAt then folder, the page's prose kept; and --write on a page without its markers is refused, the check red", () => {
		const { R, folder: first } = started('writepage', { 'src/a.ts': LINE_X });
		const { folder } = writeCommitted(R, WRITE_AT);
		const region = pageRegion(R.read(OPERATIONS_PAGE) ?? '');
		expect(region?.lines, "the first's line, then the write's").toEqual([
			recordCycleLine(first, recordFile<SweepRecord>(R, first, 'sweep.json')),
			recordCycleLine(folder, recordFile<SweepRecord>(R, folder, 'sweep.json'))
		]);
		expect(region?.lines[1], "the write's line").toBe(
			`- 2026-12-18: [${folder}](sonar-cycles/${folder}/README.md), \`${folder.slice(-8)}\`, SonarJS ${ENGINE.sonarjs}: 1 files, 1 analysed, 0 not (by rule); 1 findings in 1 files; 0 new, 0 fallen, 0 expired.`
		);
		const page = pageRegion(FIXTURE_PAGE);
		expect([region?.head, region?.tail], "the page's prose kept").toEqual([page?.head, page?.tail]);
		R.write(OPERATIONS_PAGE, FIXTURE_PAGE.replace(`${RECORDS_END}\n`, ''));
		R.commit('the page without its end marker', [OPERATIONS_PAGE]);
		const o = commandOn(R, ['--write'], seamsAt(R, WRITE_AFTER));
		expect([o.code, o.report?.reasons], 'refused: the check is red').toEqual([EXIT.REFUSED, [`the check is red, and a sweep records only a tree the check holds green: ${MARKERS_MISSING}`]]);
	});
});

// ── The monthly run (the sponsor's ruling of 2026-11-18) ─────────────────────────────────────────────────────────

/**
 * A baseline file in Design F §4's form, as the monthly step reads it: its last sweep's record of `date` (sweep-<date>-
 * <commit8>), from which the step dates the next sweep. The other blocks are its readers' form, and nothing else.
 */
function baselineSwept(date = '2026-11-18'): BaselineFile {
	const provenance = (): RecordProvenance => ({ engine: { ...ENGINE }, node: '24.22.3', ruleSet: hash('1'), census: hash('2'), scopeSettings: hash('3') });
	const record = `sweep-${date}-${'a'.repeat(8)}`;
	return { approved: { record, provenance: provenance(), count: 0 }, lastSweep: { record, date, provenance: provenance() }, notAnalysed: [], findings: [] };
}

describe('the monthly run: the gate sweeps when the sweep is due, and otherwise says why not; it never fails the gate', () => {
	const NOW = Date.parse('2026-12-18T12:00:00Z');
	const DUE = '2026-12-18';

	/** Claims in memory, numbered as the file store numbers them. */
	function store(initial: Record<string, Claim> = {}): ClaimStore & { claims: Map<string, Claim> } {
		const claims = new Map<string, Claim>(Object.entries(initial).map(([due, c]) => [`${due}#1`, c]));
		const newest = (due: string): number => Math.max(0, ...[...claims.keys()].filter((k) => k.startsWith(`${due}#`)).map((k) => Number(k.slice(due.length + 1))));
		return {
			claims,
			read(due) {
				const generation = newest(due);
				const claim = claims.get(`${due}#${generation}`);
				return claim === undefined ? undefined : { claim, generation };
			},
			take(due, claim, after) {
				if (claims.has(`${due}#${after + 1}`)) return undefined;
				claims.set(`${due}#${after + 1}`, claim);
				return after + 1;
			},
			update(due, generation, claim) {
				claims.set(`${due}#${generation}`, claim);
			},
			list(due) {
				return [...claims]
					.filter(([k]) => k.startsWith(`${due}#`))
					.map(([k, claim]) => ({ claim, generation: Number(k.slice(due.length + 1)) }))
					.sort((a, b) => a.generation - b.generation);
			},
			file: (due, generation) => `claims/sonar-sweep-${due}.${generation}.json`,
			report: (due, generation) => `claims/sonar-sweep-${due}.${generation}.report.json`
		};
	}

	const WROTE: SweepReport = { outcome: 'written', mode: 'write', record: `${RECORDS_DIR}/sweep-${DUE}`, newFindings: 0, reasons: [] };

	function deps(more: Partial<DueDeps> = {}, report: SweepReport | undefined = WROTE): DueDeps & { lines: string[]; swept: string[]; discarded: string[] } {
		const lines: string[] = [];
		const swept: string[] = [];
		const discarded: string[] = [];
		return {
			lines,
			swept,
			discarded,
			discardReport: (p) => {
				discarded.push(p);
			},
			today: DUE,
			now: NOW,
			floorLane: false,
			worktree: 'this-worktree',
			readBaseline: () => baselineSwept(),
			operation: () => undefined,
			uncommitted: () => [],
			head: () => 'h',
			engineProblem: () => undefined,
			claims: store(),
			recordPresent: (c) => c.status === 'written',
			recordInTree: () => false,
			filesAt: () => ({}),
			sweep: (r) => {
				swept.push(r);
				return 0;
			},
			readReport: () => report,
			out: (s) => lines.push(s),
			...more
		};
	}

	const notRun = `monthly:due — the Sonar sweep has been due since ${DUE}; not run here: `;
	const claimOf = (d: DueDeps, generation = 1): Claim | undefined => (d.claims as ReturnType<typeof store>).claims.get(`${DUE}#${generation}`);

	it("a month after a sweep: the same day of the next month, or that month's last day", () => {
		expect([dueDate('2026-11-18'), dueDate('2026-01-31'), dueDate('2028-01-31'), dueDate('2026-12-05')]).toEqual(['2026-12-18', '2026-02-28', '2028-02-29', '2027-01-05']);
	});

	it('before the first sweep, and before the due date, it says so and does nothing', () => {
		const none = deps({ readBaseline: () => undefined });
		expect([runDue(none), none.lines, none.swept]).toEqual([0, ['monthly:due — no engine baseline yet; the first sweep is `bun run sonar:sweep -- --first`\n'], []]);
		const early = deps({ today: '2026-12-17' });
		expect([runDue(early), early.lines, early.swept]).toEqual([0, ['monthly:due — the Sonar sweep is next due on 2026-12-18 (last swept 2026-11-18)\n'], []]);
	});

	it("PREDICTED RED — a baseline file whose lastSweep is null, since HEAD's tree holds no record: not due here, and the check names --fit; nothing is swept", () => {
		const none = deps({ readBaseline: () => ({ ...baselineSwept(), lastSweep: null }) });
		expect([noThrow('a null lastSweep is no defect of the step', () => runDue(none)), none.lines, none.swept]).toEqual([0, ["monthly:due — not due here: HEAD's tree holds no record (the check names `--fit`)\n"], []]);
	});

	it('PREDICTED RED — due in the floor lane, on a dirty tree, or with no engine: each says why it did not run, and exits 0', () => {
		const floor = deps({ floorLane: true });
		expect([runDue(floor), floor.lines, floor.swept]).toEqual([0, [`${notRun}the floor lane runs the floor Node, and the runner runs only on the day-to-day one\n`], []]);
		const dirty = deps({ uncommitted: () => ['a', 'b', 'c'] });
		expect([runDue(dirty), dirty.lines]).toEqual([0, [`${notRun}the tree has 3 uncommitted path(s), and a sweep's record names a commit\n`]]);
		const noEngine = deps({ engineProblem: () => 'the engine is not here (no SonarLint 6.3.0)' });
		expect([runDue(noEngine), noEngine.lines, noEngine.swept]).toEqual([0, [`${notRun}the engine is not here (no SonarLint 6.3.0)\n`], []]);
	});

	it("W7-9 MONTHLY ORDER — due, the step asks its operation after the floor lane and before its count of uncommitted paths and its engine, and gives its words alone: in the floor lane, the floor lane's words; an operation beside a dirty tree and no engine, the operation's words, nothing swept; a refused claim's notice first, as before (Design F §5.1, F:L222; the lead's ruling of 2026-11-29 16:29Z, its point 4)", () => {
		const said = 'an operation is in progress (MERGE_HEAD, a merge: commit it): finish it first: a record names a commit';
		const floor = deps({ floorLane: true, operation: () => said });
		expect([runDue(floor), floor.lines, floor.swept], 'the floor lane, before the operation').toEqual([0, [`${notRun}the floor lane runs the floor Node, and the runner runs only on the day-to-day one\n`], []]);
		const all = deps({ operation: () => said, uncommitted: () => ['a', 'b'], engineProblem: () => 'the engine is not here (no SonarLint 6.3.0)' });
		expect([runDue(all), all.lines, all.swept], 'the operation alone, before the count and the engine').toEqual([0, [`${notRun}${said}\n`], []]);
		const refused: Claim = { worktree: ['X:', 'other'].join('/'), head: 'h', startedAt: new Date(NOW - 1000).toISOString(), status: 'refused', reason: 'the reason' };
		const noticed = deps({ operation: () => said, claims: store({ [DUE]: refused }) });
		expect([runDue(noticed), noticed.lines, noticed.swept], "a refused claim's notice first, then the operation").toEqual([0, [refusedNotice(refused, `claims/sonar-sweep-${DUE}.1.json`), `${notRun}${said}\n`], []]);
	});

	it('PREDICTED RED — claimed by a worktree still sweeping, by one whose record is present, or refused: not run again, the claim\'s file named', () => {
		const running: Claim = { worktree: 'other-worktree', head: 'h', startedAt: new Date(NOW - 1000).toISOString(), status: 'running' };
		const file = ` (its claim: claims/sonar-sweep-${DUE}.1.json)\n`;
		const busy = deps({ claims: store({ [DUE]: running }) });
		expect([runDue(busy), busy.lines, busy.swept]).toEqual([0, [`${notRun}other-worktree began this sweep at ${running.startedAt} and is running it${file}`], []]);
		const written: Claim = { ...running, status: 'written', record: `${RECORDS_DIR}/sweep-${DUE}` };
		const done = deps({ claims: store({ [DUE]: written }) });
		expect([runDue(done), done.lines]).toEqual([0, [`${notRun}other-worktree ran it at ${running.startedAt}; its record, ${RECORDS_DIR}/sweep-${DUE}, lands with that branch${file}`]]);
		const refused: Claim = { ...running, status: 'refused', reason: 'the baseline was taken under another rule set' };
		const held = deps({ claims: store({ [DUE]: refused }) });
		expect([runDue(held), held.swept]).toEqual([0, []]);
		expect(held.lines.join('')).toContain('was refused or not as the rules expect, and wrote nothing (the baseline was taken under another rule set)');
	});

	it('a claim that no longer holds is taken over by the next number: its record is gone, its sweep failed, or it went stale', () => {
		const t = new Date(NOW - 1000).toISOString();
		expect(claimHolds({ worktree: 'o-worktree', head: 'h', startedAt: t, status: 'written', record: 'r' }, NOW, false, 'h')).toBeUndefined();
		expect(claimHolds({ worktree: 'o-worktree', head: 'h', startedAt: t, status: 'failed' }, NOW, true, 'h')).toBeUndefined();
		expect(claimHolds({ worktree: 'o-worktree', head: 'h', startedAt: new Date(NOW - STALE_CLAIM_MS - 1).toISOString(), status: 'running' }, NOW, false, 'h'), 'stale, and its sweep wrote no record').toBeUndefined();
		const s = store({ [DUE]: { worktree: 'o-worktree', head: 'h', startedAt: t, status: 'written', record: 'r' } });
		let during: Claim | undefined;
		const gone = deps({
			claims: s,
			recordPresent: () => false,
			sweep: () => {
				during = s.claims.get(`${DUE}#2`);
				return 0;
			}
		});
		runDue(gone);
		expect(during, "the claim's next number is this worktree's, running, while it sweeps").toMatchObject({ worktree: 'this-worktree', status: 'running' });
		expect(claimOf(gone, 1), 'the earlier claim is left as it was').toMatchObject({ worktree: 'o-worktree' });
	});

	it('due and run: the sweep runs once with its report file, its claim is marked written with the record the report names, and the banner names the files', () => {
		const d = deps({}, { ...WROTE, record: `${RECORDS_DIR}/sweep-2026-12-19` });
		expect(runDue(d)).toBe(0);
		expect(d.swept).toEqual([`claims/sonar-sweep-${DUE}.1.report.json`]);
		expect(claimOf(d)).toMatchObject({ worktree: 'this-worktree', status: 'written', record: `${RECORDS_DIR}/sweep-2026-12-19` });
		const text = d.lines.join('');
		for (const words of [
			`${RECORDS_DIR}/sweep-2026-12-19/`,
			BASELINE_FILE,
			OPERATIONS_PAGE,
			'Commit these files in their own commit: `bun run mutants` refuses a changed tree until then.',
			'It found nothing new.',
			'An agent named by the sponsor manages what the sweep found.'
		]) {
			expect(text).toContain(words);
		}
	});

	it('due, and the sweep wrote with new findings: written, and the count said', () => {
		const d = deps({}, { ...WROTE, newFindings: 3 });
		expect(runDue(d)).toBe(0);
		expect(d.lines.join('')).toContain('It found 3 new finding(s), listed in its record; nothing here fails on them.');
	});

	for (const outcome of ['refused', 'unexpected', 'nothing'] as const) {
		it(`PREDICTED RED (F-12, MON-1, MON-3) — due, and the sweep's report says ${outcome}: nothing written, the claim refused and holding, so the next gate does not pay again`, () => {
			const d = deps({}, { outcome, mode: 'write', reasons: ['the reason'] });
			expect(runDue(d)).toBe(0);
			expect(claimOf(d)).toMatchObject({ status: 'refused', reason: 'the reason' });
			expect(d.lines.join('')).toContain(`the Sonar sweep wrote nothing (${outcome}: the reason). Its claim holds this commit, h: no later gate on one runs it again`);
			const next = deps({ claims: d.claims });
			runDue(next);
			expect(next.swept).toEqual([]);
		});
	}

	it('PREDICTED RED (F-12, MON-2) — a sweep that crashed, or left no report, is failed, never written; the next gate takes the claim over', () => {
		for (const report of [{ outcome: 'crashed', mode: 'write', reasons: ['git diff failed'] } as SweepReport, undefined]) {
			const d = deps({ sweep: () => 1, readReport: () => report });
			expect(runDue(d)).toBe(0);
			expect(claimOf(d)?.status).toBe('failed');
			expect(d.lines.join('')).toContain('nothing was recorded, and the next gate tries again');
			expect(d.lines.join('')).not.toContain('It wrote:');
			const next = deps({ claims: d.claims });
			runDue(next);
			expect(next.swept).toEqual([`claims/sonar-sweep-${DUE}.2.report.json`]);
		}
	});

	it('a sweep that did not write but left paths in the tree says so', () => {
		let calls = 0;
		const d = deps({ uncommitted: () => (++calls === 1 ? [] : ['docs/operations/sonar-cycles/sweep-2026-12-18/run.json']), readReport: () => undefined });
		runDue(d);
		expect(d.lines.join('')).toContain(
			'1 path(s) changed in the tree while the sweep ran: docs/operations/sonar-cycles/sweep-2026-12-18/run.json. The sweep recorded nothing, so any of them it wrote is no recorded sweep'
		);
	});

	it('PREDICTED RED (F-12, MON-4) — a numbered claim is taken once: a second take of one number fails, a takeover takes the next, and a late write lands in its own older file', () => {
		const folder = join(scratch, `claims-${++fixtures}`);
		const s = fileClaims(folder);
		const c = (worktree: string, status: Claim['status'] = 'running'): Claim => ({ worktree, head: 'h', startedAt: 't', status });
		expect(s.read(DUE)).toBeUndefined();
		expect(s.take(DUE, c('a-worktree'), 0)).toBe(1);
		expect(s.take(DUE, c('b-worktree'), 0)).toBeUndefined();
		expect(s.read(DUE)).toEqual({ claim: c('a-worktree'), generation: 1 });
		expect(s.take(DUE, c('b-worktree'), 1)).toBe(2);
		s.update(DUE, 1, c('a-worktree', 'written'));
		expect(s.read(DUE)).toEqual({ claim: c('b-worktree'), generation: 2 });
		expect(readdirSync(folder).sort()).toEqual([`sonar-sweep-${DUE}.1.json`, `sonar-sweep-${DUE}.2.json`]);
		expect([s.file(DUE, 2), s.report(DUE, 2)]).toEqual([join(folder, `sonar-sweep-${DUE}.2.json`), join(folder, `sonar-sweep-${DUE}.2.report.json`)]);
	});

	it("the step's baseline: the file in Design F §4's form, read by its readers' parser, its lastSweep's date the one the step dates the next sweep from; a file in the old per-file form fails that form, a defect that throws", () => {
		const h = new History();
		h.write('a.txt', 'a\n');
		h.commit('first');
		const swept = baselineSwept('2026-10-31');
		h.write(BASELINE_FILE, `${JSON.stringify(swept, null, '\t')}\n`);
		const step = stepOn(h.root, () => undefined, NOW);
		expect(noThrow("the file in Design F's form: read", () => step.readBaseline()), "the file, as its readers' parser reads it").toEqual(swept);
		const lines: string[] = [];
		expect(runDue({ ...step, readBaseline: step.readBaseline, out: (s) => lines.push(s), today: '2026-11-29' }), 'not yet due').toBe(0);
		expect(lines, "due a month after its lastSweep's date: the same day of the next month, or that month's last day").toEqual(['monthly:due — the Sonar sweep is next due on 2026-11-30 (last swept 2026-10-31)\n']);
		h.write(BASELINE_FILE, `${JSON.stringify({ note: 'n', generator: 'g', approved: {}, lastSweep: { date: '2026-10-31' }, notAnalysed: {}, files: {} }, null, '\t')}\n`);
		expect(() => stepOn(h.root, () => undefined, NOW).readBaseline(), "the old per-file form: not Design F §4's").toThrow(`monthly:due: ${BASELINE_FILE}: its blocks must be exactly approved, lastSweep, notAnalysed, findings, in that order`);
	});

	it("the step's wiring (F-12, MON-6): the clone's claim folder, a record's presence, the floor lane, the sweep it starts and the report it reads", () => {
		const h = new History();
		h.write('a.txt', 'a\n');
		h.commit('first');
		expect(claimFolder(h.root).replaceAll('\\', '/')).toBe(join(h.root, '.git', 'jpwb-monthly').replaceAll('\\', '/'));
		const claim: Claim = { worktree: h.root, head: 'h', startedAt: 't', status: 'written', record: `${RECORDS_DIR}/sweep-${DUE}` };
		expect(recordPresent(h.root, claim)).toBe(false);
		h.write(`${RECORDS_DIR}/sweep-${DUE}/run.json`, '{}\n');
		expect(recordPresent(h.root, claim)).toBe(true);
		h.commit('the record');
		expect(recordPresent(h.root, { ...claim, worktree: join(h.root, 'elsewhere') }), 'in a commit of the clone').toBe(true);
		expect([floorLaneOf({ JPWB_TOOLCHAIN_FLOOR_LANE: '1' }), floorLaneOf({ JPWB_TOOLCHAIN_FLOOR_LANE: '0' }), floorLaneOf({})]).toEqual([true, false, false]);
		expect(sweepArgs('r.json')).toEqual(['run', 'sonar:sweep', '--write', '--report=r.json']);
		const report = join(scratch, `report-${++fixtures}.json`);
		expect(readReport(report)).toBeUndefined();
		writeFileSync(report, JSON.stringify(WROTE));
		expect(readReport(report)).toEqual(WROTE);
		writeFileSync(report, '{"not":"a report"}');
		expect(readReport(report)).toBeUndefined();
	});

	it('PREDICTED RED (F-12, MON-5) — git failing under the step is printed, and the step exits 0', () => {
		const lonely = join(scratch, `no-repository-${++fixtures}`);
		mkdirSync(lonely, { recursive: true });
		const lines: string[] = [];
		expect(dueMain(lonely, (s) => lines.push(s))).toBe(0);
		expect(lines.join('')).toContain('monthly:due — the step could not finish here (the claims folder: ');
	});
});

// ── The second review's fixes, F-19 to F-34 (verif/sonar-runner.test.ts holds F-19 and the RUN-5 red) ─────────────

describe("S4's second review: an unedited copy of a record folder under a later date (F-32)", () => {
	it("PREDICTED RED (F-32, FH-2) — an unedited copy of a record folder under a later date cannot move the due date: its sweep.json is not PROPER in that folder, so it is no record of HEAD's tree and no evidence, lastSweep stays the record's own, and the check names the copy with its way out; a baseline edited by hand to name it is red", () => {
		const { R, w } = dataCommitted('copylater');
		const later = recordFolderName('2099-12-31', w.rec.commit);
		const why = `its folder is ${later}; its date and commit name it ${w.folder}`;
		expect(improperReason(w.rec, later), "the copy's sweep.json, read from its folder").toBe(why);
		writeRecord(R, { folder: later, files: w.files });
		R.commit('an unedited copy of the record under a later date', [`${RECORDS_DIR}/${later}`]);
		const reading = readHistory(gitPort(R.root));
		expect(reading.treeRecords().map((t) => t.folder), "HEAD's tree's records: the copy is none").toEqual([w.folder]);
		expect(reading.proper().map((v) => v.folder), 'the evidence: the copy is none').toEqual([w.folder]);
		const sources = { approved: reading.approved(), tree: reading.treeRecords(), evidence: reading.proper().map((v) => v.rec) };
		expect(baselineFileOf(sources).lastSweep?.record, 'lastSweep, from which the monthly step dates its sweep, stays the record').toBe(w.folder);
		expect(control(R), 'the copy, named with its way out').toEqual([notProperOrWhole(later, why, NAMED_BY_NONE)]);
		const b = JSON.parse(R.read(BASELINE_FILE) ?? 'null') as BaselineFile;
		R.write(BASELINE_FILE, `${JSON.stringify({ ...b, lastSweep: { ...b.lastSweep, record: later, date: '2099-12-31' } }, null, '\t')}\n`);
		R.commit('lastSweep pointed at the copy by hand', [BASELINE_FILE]);
		expect(control(R), "the hand edit: the lastSweep block, and the text, are not the records'").toEqual([
			notProperOrWhole(later, why, NAMED_BY_NONE),
			blockNotGiven('lastSweep', w.folder),
			textNotGiven("its lastSweep block is not the records'")
		]);
	});
});

describe("S4's second review: the sweep's smaller faults (F-24, F-28, F-31, F-34)", () => {
	it('PREDICTED RED (F-24, MON2-2) — a runner exit 2 is crashed, not refused; 3 is nothing analysable; 0 and 4 are read: through the command, --first asks for the build, then the runner', () => {
		expect([0, 4, 3, 1, 2, 5, 130].map(runnerExit)).toEqual(['read', 'read', 'nothing', 'crashed', 'crashed', 'crashed', 'crashed']);
		const R = jpwbRepo('runnerexit');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const outcome = (runner: number | null, more: { signal?: string; error?: string } = {}): { code: number; report: SweepReport | undefined } => {
			const asked: string[] = [];
			const spawn: Spawn = (args) => {
				asked.push(args.slice(0, 2).join(' '));
				return args[1] === 'build' ? { status: 0 } : { status: runner, ...more };
			};
			const o = commandOn(R, ['--first'], seamsAt(R, SWEPT_AT, {}, { spawn }));
			expect(asked, `the build, then the runner: ${o.refused}`).toEqual(['run build', 'run sonar:scan']);
			return { code: o.code, report: o.report };
		};
		const two = outcome(2);
		expect([two.code, two.report?.outcome, two.report?.reasons[0]?.startsWith('the runner exited 2: see ')]).toEqual([EXIT.CRASHED, 'crashed', true]);
		const killed = outcome(null, { signal: 'SIGTERM' });
		expect([killed.code, killed.report?.outcome, killed.report?.reasons[0]?.startsWith('the runner was killed by SIGTERM; its folder is ')], 'F-49, R3S-6').toEqual([EXIT.CRASHED, 'crashed', true]);
		const unstarted = outcome(null, { error: 'spawnSync bun ENOENT' });
		expect([unstarted.code, unstarted.report?.outcome, unstarted.report?.reasons[0]], 'F-49, R3S-6').toEqual([EXIT.CRASHED, 'crashed', 'the runner did not start (spawnSync bun ENOENT)']);
		expect(outcome(3), 'nothing analysable: exit 3, its report').toEqual({ code: EXIT.NOTHING, report: { outcome: 'nothing', mode: 'first', reasons: ['the runner found nothing analysable'] } });
		expect(R.git('status', '--porcelain', '--untracked-files=all'), 'nothing written').toBe('');
	});

	it("PREDICTED RED (F-24, FB-6) — a build that fails is a crash, exit 5, not a refusal that would hold the due date: --first with its default spawn, which starts this process's own runtime (under vitest that is Node, which finds no module `run` for `run build`, and exits 1)", () => {
		const R = jpwbRepo('buildfails');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const { spawn: _fake, ...seams } = seamsAt(R, SWEPT_AT);
		const o = commandOn(R, ['--first'], seams);
		expect([o.code, o.report]).toEqual([EXIT.CRASHED, { outcome: 'crashed', mode: 'first', reasons: ['`bun run build` failed (it exited 1): a sweep reads the built packages'] }]);
	});

	it('PREDICTED RED (F-34, FB-7) — the scope-settings hash does not change with the census\'s counts', () => {
		const census = { properties: { 'sonar.sources': ['a'] }, suffixes: ['.ts'], tsconfigs: ['t.json'], files: ['a.ts'], counts: { files: 1 } };
		expect(scopeSettingsHash({ ...census, counts: { files: 2 } } as Record<string, unknown>)).toBe(scopeSettingsHash(census as Record<string, unknown>));
	});

	it("PREDICTED RED (F-28, FB-4) — a file the server dropped keeps all its counts; one only another sensor read compares that sensor's: --write's record keeps every identity the last sweep found in a file the server dropped (noFile), its secret among them, and in one the JS/TS analyzer took none of (bridgeTookNone) only the JavaScript and TypeScript ones, the secret compared there, and fallen", () => {
		const text = ['function f() {', 'function f() {', "const key = 'k';"].join('\n');
		const first = sweepRecord('first', SWEPT_AT, {
			found: foundOf({
				'src/dropped.ts': analysedResult(runFinding('typescript:S3776', 1, 'function f() {'), runFinding('typescript:S3776', 2, 'function f() {'), runFinding('secrets:S6290', 3, "const key = 'k';")),
				'src/big.ts': analysedResult(runFinding('typescript:S3776', 1, 'function f() {'), runFinding('secrets:S6290', 3, "const key = 'k';"))
			})
		});
		const { rec, comparison } = writeOver(
			first,
			{ 'src/dropped.ts': unanalysedResult('noFile'), 'src/big.ts': unanalysedResult('bridgeTookNone') },
			{
				listed: [
					{ file: 'src/dropped.ts', bytes: 6_000_000 },
					{ file: 'src/big.ts', bytes: 1_200_000 }
				],
				textOf: () => text
			}
		);
		expect(rec.kept.map((k) => `${k.path} ${k.key} ${k.code} ${k.count}`), "the dropped file's every identity; the big file's TypeScript one").toEqual([
			'src/big.ts typescript:S3776 functionf(){ 1',
			"src/dropped.ts secrets:S6290 constkey='k'; 1",
			'src/dropped.ts typescript:S3776 functionf(){ 2'
		]);
		expect(
			comparison.fallen.map((f) => `${f.rule} ${f.code} ${f.count}`),
			"the big file's secret, which its sensor read and found no more"
		).toEqual(["S6290 constkey='k'; 1"]);
		expect(comparison.new, 'nothing new').toEqual([]);
		expect(rec.outcome.kept, 'its outcome: what it kept, in findings').toBe(4);
	});

	it('PREDICTED RED (F-31, FB-9) — the cycle line counts new findings, not file-and-rule pairs: --write finding three of an identity held once counts 2 new, in its outcome and its cycle line', () => {
		const first = sweepRecord('first', SWEPT_AT, { found: foundOf({ 'src/a.ts': analysedResult(runFinding('typescript:S1', 1, 'const x = 1;')) }) });
		const { rec } = writeOver(first, { 'src/a.ts': analysedResult(...[1, 2, 3].map((line) => runFinding('typescript:S1', line, 'const x = 1;'))) });
		expect(rec.outcome.new, 'its outcome').toBe(2);
		expect(recordCycleLine(recordFolderName(rec.date, rec.commit), rec), 'its cycle line').toContain('; 2 new, 0 fallen, 0 expired.');
	});

	it('PREDICTED RED (F-34, FB-3) — --write through afterScan: the falls written, a rise reported and not written, the record and the line: through the command, a fall of 3 to 1 is two findings fallen, a rise of 1 to 2 one new finding, reported and not held', () => {
		const { R } = started('writefb3', { 'src/a.ts': `${LINE_X}${LINE_X}${LINE_X}`, 'src/b.ts': LINE_Y });
		R.write('src/a.ts', LINE_X);
		R.write('src/b.ts', `${LINE_Y}${LINE_Y}`);
		R.commit('two of three fixed, and one more of the other', ['src/a.ts', 'src/b.ts']);
		const { folder, o } = writeCommitted(R, WRITE_AT);
		expect([o.code, o.report?.newFindings], 'a rise reported').toEqual([EXIT.NEW_FINDINGS, 1]);
		expect(heldNow(R), 'the falls held from then on, the rise not held').toEqual({ [HELD_X]: 1, [HELD_Y]: 1 });
		expect(o.said, 'the rise, with every place of its identity').toContain('new: S2 `consty=2;//@S2`: 1, at src/b.ts:1, src/b.ts:2\n');
		expect(pageRegion(R.read(OPERATIONS_PAGE) ?? '')?.lines.at(-1), 'F-42: a fall of 3 to 1 is two findings').toContain('; 1 new, 2 fallen, 0 expired.');
		expect(recordFile<SweepRecord>(R, folder, 'sweep.json').outcome, 'the record').toMatchObject({ new: 1, fallen: 2 });
	});
});

// ── The wiring F-34 found untested, under Design F (FB-5) ─────────────────────────────────────────────────────────

describe("S4's second review: the wiring F-34 found untested (FB-5, F-43)", () => {
	it("PREDICTED RED (F-34, FB-5) — --write refuses before its scan, from the tree it stands on: another rule set, engine or scope than the approved record's, the engine as the runner would find it here (engineHere, the engine seam's own), and an engine not here; and with none of them it goes on to the build, the sweep's own hash of the committed census the one the runner recorded (the sweep's half of the census hash)", () => {
		const matrixText = read('scripts/toolchain/matrix.json');
		const matrix = JSON.parse(matrixText) as { machine: { component: string; observed: string }[] };
		const machine = JSON.parse(read('scripts/toolchain/machine-paths.json')) as { sonarlint: Record<string, unknown> };
		const pins = core.pinsFromMatrix(matrix);
		const here = extensionAt(pins);
		const { R, folder } = started('writefb5', {
			'src/a.ts': LINE_X,
			'scripts/toolchain/matrix.json': matrixText,
			'scripts/toolchain/machine-paths.json': `${JSON.stringify({ ...machine, sonarlint: { ...machine.sonarlint, roots: ['%JPWB_SONAR_FIXTURE%'] } }, null, '\t')}\n`,
			// (JAN-SONARCM S1d) the sweep holds the engine's files to the committed list of its version
			[`docs/operations/sonar-engine/${pins.extension}/files.sha256.tsv`]: listOfExtension(here)
		});
		const attempt = (what: string, extensions: string | undefined): SweepReport | undefined => {
			const asked: string[] = [];
			const spawn: Spawn = (args) => {
				asked.push(args.join(' '));
				return { status: 1 };
			};
			const { engine: _seam, ...seams } = seamsAt(R, WRITE_AT, {}, { spawn });
			const o = withExtensionsAt(extensions, () => commandOn(R, ['--write'], seams));
			if (o.report?.outcome === 'refused') expect(asked, `${what}: refused before the scan, which never started`).toEqual([]);
			return o.report;
		};
		const run = recordFile<{ census: { scopeSettingsHash: string } }>(R, folder, 'run.json');
		expect(scopeSettingsHash(JSON.parse(R.read(CENSUS_FILE) ?? '{}') as Census), "the sweep's half of the census hash: its own hash of the committed census is the one the runner recorded").toBe(run.census.scopeSettingsHash);
		expect(attempt('none of them', here), 'CONTROL: nothing refused before the scan, so the sweep goes on to the build, which fails here').toEqual({
			outcome: 'crashed',
			mode: 'write',
			reasons: ['`bun run build` failed (it exited 1): a sweep reads the built packages']
		});
		const gone = attempt('the engine not here', undefined);
		expect([gone?.outcome, gone?.reasons[0]?.startsWith(`the engine is not here (SonarLint ${pins.extension}, the matrix's pin, is not installed`)], `the engine not here: ${gone?.reasons[0]}`).toEqual(['refused', true]);
		const altered = extensionAt(pins);
		const release = join(altered, `sonarsource.sonarlint-vscode-${pins.extension}-win32-x64`, 'jre', `${pins.jre}-win32-x86_64.tar`, 'release');
		writeFileSync(release, readFileSync(release, 'utf8').replace('java.base', 'java.basf'));
		expect(attempt('one byte of the engine altered', altered)?.reasons, "one byte of the engine altered (JAN-SONARCM S1d)").toEqual([
			`the engine is not here (the files in sonarsource.sonarlint-vscode-${pins.extension}-win32-x64 are not the ones docs/operations/sonar-engine/${pins.extension}/files.sha256.tsv lists: 1 of other content (jre/${pins.jre}-win32-x86_64.tar/release))`
		]);
		const other = { ...pins, sonarjs: '14.5.0.1' };
		R.write('scripts/toolchain/matrix.json', `${JSON.stringify({ ...matrix, machine: matrix.machine.map((m) => (m.component === 'sonarjs' ? { ...m, observed: other.sonarjs } : m)) }, null, '\t')}\n`);
		R.commit('another SonarJS pinned, as the extension here bundles it', ['scripts/toolchain/matrix.json']);
		expect(attempt('another engine', extensionAt(other))?.reasons, 'another engine').toEqual([`the approved record was taken under sonarjs ${pins.sonarjs}, and this sweep runs ${other.sonarjs}: ${REBASELINE}`]);
		R.write('scripts/toolchain/matrix.json', matrixText);
		const rulesText = R.read(RULES_FILE) ?? '';
		const rules = JSON.parse(rulesText) as { rules: string[] };
		R.write(RULES_FILE, `${JSON.stringify({ ...rules, rules: [...rules.rules, 'typescript:S10'] }, null, '\t')}\n`);
		R.commit('the pin put back, and another rule set', ['scripts/toolchain/matrix.json', RULES_FILE]);
		expect(attempt('another rule set', here)?.reasons, 'another rule set').toEqual([`the approved record was taken under another rule set: ${REBASELINE}`]);
		R.write(RULES_FILE, rulesText);
		R.write(PROPERTIES_FILE, FIXTURE_PROPERTIES.replace('**/*.test.ts', '**/*.spec.ts'));
		R.commit('the rule set put back, and other scope settings', [RULES_FILE, PROPERTIES_FILE]);
		expect(attempt('other scope settings', here)?.reasons, 'other scope settings').toEqual([
			`the approved record was taken under other scope settings (the census's properties, suffixes or tsconfigs): ${REBASELINE}`
		]);
	});

	it("F-R5-1 CRLF RULES — a core.autocrlf=true clone of the data commit, its rules.json checked out CR LF, git listing nothing and the check green: --write is not refused as another rule set, since the approved record's rule set is the same text, only its line endings the checkout's (Design F §5.1, F:L299, F:L618-619; GO-6, F:L1206)", () => {
		const { R } = started('crlfrules', { 'src/a.ts': LINE_X });
		const C = new JpwbRepo('crlfrules', { at: R.top, autocrlf: 'true' }).clone('crlfrulesclone', '--config', 'core.autocrlf=true');
		expect(
			[readFileSync(join(C.root, RULES_FILE)).includes(13), C.git('status', '--porcelain'), control(C)],
			'the clone: rules.json checked out CR LF, git lists nothing, the check green'
		).toEqual([true, '', []]);
		const o = commandOn(C, ['--write'], seamsAt(C, WRITE_AT));
		expect([o.report?.outcome, o.refused], '--write over the same rule set, checked out CR LF').toEqual(['written', '']);
	});

	it("G-K3 CRLF CENSUS — a core.autocrlf=true clone of the data commit, its scope census checked out CR LF and its rules.json LF: --write's run records the census's fingerprint of its LF text, the sha256 of the committed census, and the record's provenance gives the same (Design F 8.3 §3, §9, Appendix K's 3; the sponsor's second ruling of 2026-12-09: the census under the rule set's rule)", () => {
		const { R } = started('crlfcensus', { 'src/a.ts': LINE_X });
		const C = new JpwbRepo('crlfcensus', { at: R.top, autocrlf: 'true' }).clone('crlfcensusclone', '--config', 'core.autocrlf=true');
		C.write(RULES_FILE, C.git('show', `HEAD:./${RULES_FILE}`));
		// git lists a file whose size differs from its index entry as modified without reading it (here an LF text where the
		// checkout wrote CR LF) until it is added again; the add stores HEAD's blob (measured in order (4)'s G3, git 2.53.0).
		C.git('add', '--', RULES_FILE);
		const committed = C.git('show', `HEAD:./${CENSUS_FILE}`);
		expect(
			[readFileSync(join(C.root, CENSUS_FILE)).includes(13), committed.includes('\r'), readFileSync(join(C.root, RULES_FILE)).includes(13), C.git('status', '--porcelain')],
			'the clone: the census checked out CR LF, its blob LF; rules.json LF; git lists nothing'
		).toEqual([true, false, false, '']);
		const { folder } = writeCommitted(C, WRITE_AT);
		expect(
			[recordFile<{ readonly census: { readonly sha256: string } }>(C, folder, 'run.json').census.sha256, recordFile<SweepRecord>(C, folder, 'sweep.json').provenance.census],
			"the run's census fingerprint, and the record's: the LF text's"
		).toEqual([sha256(committed), sha256(committed)]);
	});

	it("PREDICTED RED (F-43) — through the sweep's own command: a refusal its run's tree caused says so, and a run not as the rules expect names its files and whether they only timed out: --write, the run's tree's uncommitted paths listed by name", () => {
		const { R } = started('writef43', { 'src/a.ts': LINE_X });
		const edited = commandOn(R, ['--write'], seamsAt(R, WRITE_AT, { during: () => R.write('src/b.ts', 'export const b = 2;\n') }));
		expect(edited.report, 'an edit made while it ran: the worktree, each path named').toEqual({
			outcome: 'refused',
			mode: 'write',
			reasons: ["after its scan, the run's tree had 1 uncommitted path(s) at its end (src/b.ts): a record names a commit"],
			worktree: true,
			afterScan: true
		});
		rmSync(join(R.root, 'src', 'b.ts'));
		const machine = commandOn(R, ['--write'], seamsAt(R, '2026-12-18T09:01:00.000Z', { timedOut: ['src/a.ts'] }));
		expect(machine.report, 'the machine').toMatchObject({ outcome: 'unexpected', files: ['src/a.ts'], timedOut: true });
		const unparsed = runFileEdited<Record<string, unknown>>(R, '2026-12-18T09:02:00.000Z', 'results.json', (r) => {
			r['src/a.ts'] = { status: 'not analysed', kind: 'parse', said: 'x', findings: [] };
		});
		const tree = commandOn(R, ['--write'], seamsAt(R, '2026-12-18T09:02:00.000Z', { after: unparsed }));
		expect(tree.report, 'the tree').toMatchObject({ outcome: 'unexpected', files: ['src/a.ts'], timedOut: false });
		expect(R.git('status', '--porcelain', '--untracked-files=all'), 'none writes anything').toBe('');
	});
});

describe("S4's second review: the monthly step (F-23, F-25, F-26)", () => {
	const NOW = Date.parse('2026-12-18T12:00:00Z');
	const DUE = '2026-12-18';
	const WROTE: SweepReport = { outcome: 'written', mode: 'write', record: `${RECORDS_DIR}/sweep-${DUE}`, newFindings: 0, reasons: [] };
	const claim = (more: Partial<Claim> = {}): Claim => ({ worktree: 'b-worktree', head: 'b'.repeat(40), startedAt: '2026-12-18T10:00:00.000Z', status: 'refused', reason: 'another rule set', ...more });

	function memoryClaims(initial?: Claim): ClaimStore & { claims: Map<number, Claim> } {
		const claims = new Map<number, Claim>(initial === undefined ? [] : [[1, initial]]);
		return {
			claims,
			read: () => {
				const g = Math.max(0, ...claims.keys());
				const c = claims.get(g);
				return c === undefined ? undefined : { claim: c, generation: g };
			},
			take: (_due, c, after) => {
				if (claims.has(after + 1)) return undefined;
				claims.set(after + 1, c);
				return after + 1;
			},
			update: (_due, g, c) => {
				claims.set(g, c);
			},
			list: () => [...claims].sort(([a], [b]) => a - b).map(([generation, claim]) => ({ claim, generation })),
			file: (_due, g) => `claims/${g}.json`,
			report: (_due, g) => `claims/${g}.report.json`
		};
	}

	function deps(head: string, claims: ClaimStore, more: Partial<DueDeps> = {}): DueDeps & { lines: string[]; order: string[] } {
		const lines: string[] = [];
		const order: string[] = [];
		return {
			lines,
			order,
			today: DUE,
			now: NOW,
			floorLane: false,
			worktree: 'a-worktree',
			readBaseline: () => baselineSwept(),
			operation: () => undefined,
			uncommitted: () => [],
			head: () => head,
			engineProblem: () => undefined,
			claims,
			recordPresent: (c) => c.status === 'written',
			recordInTree: () => false,
			filesAt: () => ({}),
			sweep: (r) => {
				order.push(`sweep ${r}`);
				return 0;
			},
			discardReport: (r) => {
				order.push(`discard ${r}`);
			},
			readReport: () => WROTE,
			out: (s) => lines.push(s),
			...more
		};
	}

	it('PREDICTED RED (F-23, MON2-1) — a refused claim holds the commit it was refused on, and a gate on another commit sweeps', () => {
		const held = deps('b'.repeat(40), memoryClaims(claim()));
		runDue(held);
		expect(held.order).toEqual([]);
		expect(held.lines.join('')).toContain(`the refused sweep above holds this commit, ${'b'.repeat(8)}`);
		const other = deps('a'.repeat(40), memoryClaims(claim()));
		runDue(other);
		expect(other.order).toEqual(['discard claims/2.report.json', 'sweep claims/2.report.json']);
		expect(claimHolds(claim(), NOW, true, 'b'.repeat(40))).toBeDefined();
		expect(claimHolds(claim(), NOW, true, 'a'.repeat(40))).toBeUndefined();
	});

	it('PREDICTED RED (F-23, MON2-7) — every gate on the due date prints a refused claim first, the floor lane too', () => {
		const floor = deps('a'.repeat(40), memoryClaims(claim()), { floorLane: true });
		runDue(floor);
		expect(floor.lines[0]).toBe(refusedNotice(claim(), 'claims/1.json'));
		expect(floor.lines[0]).toContain('was refused or not as the rules expect, and wrote nothing (another rule set). An agent named by the sponsor resolves it, then removes claims/1.json.');
	});

	it('PREDICTED RED (F-25, MON2-3, MON2-9) — the report is cleared before its sweep, and the banner comes before the claim\'s write', () => {
		const claims = memoryClaims();
		const d = deps('a'.repeat(40), {
			...claims,
			update: () => {
				throw new Error('the claim write failed');
			}
		});
		expect(() => runDue(d)).toThrow('the claim write failed');
		expect(d.order).toEqual(['discard claims/1.report.json', 'sweep claims/1.report.json']);
		expect(d.lines.join('')).toContain('It wrote:');
	});

	it("PREDICTED RED (F-25, MON2-8) — a claim that cannot be taken for a reason other than its number being taken is an error, never another worktree's claim", () => {
		const occupied = join(scratch, `occupied-${++fixtures}`);
		writeFileSync(occupied, 'a file where the claims folder would be\n');
		expect(() => fileClaims(occupied).take(DUE, claim({ status: 'running' }), 0), 'the folder cannot be made').toThrow();
		const folder = join(scratch, `claims-${++fixtures}`);
		expect(
			() => fileClaims(folder).take(`${DUE}/no-such-folder`, claim({ status: 'running' }), 0),
			"the claim staged, then its link refused for a reason of the file system's: its folder missing here, EPERM on a file system without hard links"
		).toThrow(/ENOENT/);
	});

	it('PREDICTED RED (F-25) — a baseline the file system cannot read is printed, and the step exits 0', () => {
		const h = new History();
		h.write('a.txt', 'a\n');
		h.commit('first');
		mkdirSync(join(h.root, BASELINE_FILE), { recursive: true });
		const lines: string[] = [];
		expect(runStep(() => stepOn(h.root, (s) => lines.push(s), NOW), (s) => lines.push(s))).toBe(0);
		expect(lines.join('')).toContain('monthly:due — the step could not finish here (reading the baseline: ');
	});

	it('PREDICTED RED (F-26, MON2-5) — git failing at the record check, past its first call, is printed, and the step exits 0', () => {
		const h = new History();
		h.write('a.txt', 'a\n');
		h.commit('first');
		writeFileSync(join(h.root, '.git', 'refs', 'heads', 'dangling'), `${'0'.repeat(39)}1\n`);
		const lines: string[] = [];
		const written: Claim = { worktree: join(h.root, 'elsewhere'), head: 'h', startedAt: '2026-12-18T10:00:00.000Z', status: 'written', record: `${RECORDS_DIR}/sweep-${DUE}` };
		const code = runStep(
			() => ({ ...stepOn(h.root, (s) => lines.push(s), NOW, { environment: {} }), today: DUE, readBaseline: () => baselineSwept(), engineProblem: () => undefined, claims: memoryClaims(written) }),
			(s) => lines.push(s)
		);
		expect(code).toBe(0);
		expect(lines.join('')).toContain('monthly:due — the step could not finish here (looking for the record: ');
	});

	it('PREDICTED RED (F-26, MON2-6, WHOLE-10) — the step\'s real dependencies on a checkout: no engine, no sweep; with the engine stubbed, a claim taken, the sweep started, and its failure recorded', () => {
		const h = new History();
		h.write('a.txt', 'a\n');
		h.commit('first');
		const lines: string[] = [];
		const real = stepOn(h.root, (s) => lines.push(s), NOW);
		expect(real.engineProblem()).toMatch(/^the engine is not here \(/);
		const code = runStep(() => ({ ...stepOn(h.root, (s) => lines.push(s), NOW, { environment: {} }), today: DUE, readBaseline: () => baselineSwept(), engineProblem: () => undefined }), (s) => lines.push(s));
		expect(code).toBe(0);
		const folder = claimFolder(h.root);
		const stored = JSON.parse(readFileSync(join(folder, `sonar-sweep-${DUE}.1.json`), 'utf8')) as Claim;
		expect(stored.status).toBe('failed');
		expect(lines.join('')).toContain('nothing was recorded, and the next gate tries again');
	});
});

describe("S4's third review: git read the same whatever its config (F-39)", () => {
	it('PREDICTED RED (F-39) — a record committed in a merge is found with log.follow on', () => {
		const h = new History();
		h.write('a.txt', 'a\n');
		const first = h.commit('first');
		h.git('checkout', '-q', '-b', 'side');
		h.write('b.txt', 'b\n');
		h.commit('side');
		h.git('checkout', '-q', 'main');
		h.tryGit('merge', '--no-ff', '--no-commit', 'side');
		const record = `${RECORDS_DIR}/sweep-2026-12-18`;
		h.write(`${record}/run.json`, '{}\n');
		h.commit("a merge whose own resolution adds the record");
		h.git('config', 'log.follow', 'true');
		const claim: Claim = { worktree: join(h.root, 'elsewhere'), head: first, startedAt: '2026-12-18T10:00:00.000Z', status: 'written', record };
		expect(recordPresent(h.root, claim), "git's log under log.follow leaves merges out of one path's log").toBe(true);
	});
});

describe("S4's third review: the sweep's smaller faults (F-42)", () => {
	it('PREDICTED RED (F-42, R3S-5) — the README, the report and the cycle line count new findings and falls alike, in findings: two marked sites past their term, of one entry in two files, are two new and one expired exception, and a fall of 5 to 3 and of 2 to 1 three fallen, in its outcome (which the report reads), its README and its cycle line', () => {
		const lines = (rule: string, code: string, n: number): RunFinding[] => Array.from({ length: n }, (_, i) => runFinding(rule, i + 1, code));
		const first = sweepRecord('first', SWEPT_AT, {
			found: foundOf({ 'src/m.ts': analysedResult(...lines('typescript:S1', 'const m = 1;', 5)), 'src/n.ts': analysedResult(...lines('typescript:S2', 'const n = 2;', 2)) })
		});
		const both = [
			{ path: 'src/m.ts', markers: 1 },
			{ path: 'src/n.ts', markers: 1 }
		];
		const register = registerHolding(exceptionEntry('EXC-002', { locations: both }, { temporary: true, expiry: '2026-12-01' }));
		const { markers } = scanScope(both.map((l) => ({ path: l.path, text: markedSites('EXC-002', 1) })));
		const results: RunResults = { 'src/m.ts': analysedResult(...lines('typescript:S1', 'const m = 1;', 3)), 'src/n.ts': analysedResult(...lines('typescript:S2', 'const n = 2;', 1)) };
		const { rec, comparison, entryRules } = writeOver(first, results, { register, markers });
		expect([rec.outcome.new, rec.outcome.fallen, rec.outcome.expired + rec.outcome.expiredMarked], "its outcome, which the report's newFindings and the cycle line read").toEqual([2, 3, 1]);
		const folder = recordFolderName(rec.date, rec.commit);
		const readme = renderReadme({ folder, rec, run: runUnder(rec.commit, rec.startedAt), results, why: {}, comparison, entryRules }).split('\n');
		expect(readme, 'the README').toEqual(expect.arrayContaining(['New: 2 finding(s), not held: each is to be fixed, or excepted.', 'Fallen: 3 finding(s), held no more.']));
		expect(recordCycleLine(folder, rec), 'the cycle line').toContain('; 2 new, 3 fallen, 1 expired.');
	});
});

describe("S4's third review: the monthly step (F-43, F-44, F-45)", () => {
	const NOW = Date.parse('2026-12-18T12:00:00Z');
	const DUE = '2026-12-18';
	const X = 'x'.repeat(40);
	const Z = 'z'.repeat(40);
	const FILE = 'scripts/new-syntax.ts';
	const claim = (more: Partial<Claim> = {}): Claim => ({ worktree: 'b-worktree', head: 'b'.repeat(40), startedAt: '2026-12-18T10:00:00.000Z', status: 'refused', reason: 'another rule set', ...more });
	const WROTE: SweepReport = { outcome: 'written', mode: 'write', record: `${RECORDS_DIR}/sweep-${DUE}`, newFindings: 0, reasons: [] };

	function memoryClaims(...initial: Claim[]): ClaimStore & { claims: Map<number, Claim> } {
		const claims = new Map<number, Claim>(initial.map((c, i) => [i + 1, c]));
		const list = (): { claim: Claim; generation: number }[] => [...claims].sort(([a], [b]) => a - b).map(([generation, c]) => ({ claim: c, generation }));
		return {
			claims,
			read: () => list().at(-1),
			list,
			take: (_due, c, after) => {
				if (claims.has(after + 1)) return undefined;
				claims.set(after + 1, c);
				return after + 1;
			},
			update: (_due, g, c) => {
				claims.set(g, c);
			},
			file: (_due, g) => `claims/${g}.json`,
			report: (_due, g) => `claims/${g}.report.json`
		};
	}

	function deps(head: string, claims: ClaimStore, more: Partial<DueDeps> = {}): DueDeps & { lines: string[]; order: string[] } {
		const lines: string[] = [];
		const order: string[] = [];
		return {
			lines,
			order,
			today: DUE,
			now: NOW,
			floorLane: false,
			worktree: 'a-worktree',
			readBaseline: () => baselineSwept(),
			operation: () => undefined,
			uncommitted: () => [],
			head: () => head,
			engineProblem: () => undefined,
			claims,
			recordPresent: (c) => c.status === 'written',
			recordInTree: () => false,
			filesAt: () => ({}),
			sweep: (r) => {
				order.push(`sweep ${r}`);
				return 0;
			},
			discardReport: (r) => {
				order.push(`discard ${r}`);
			},
			readReport: () => WROTE,
			out: (s) => lines.push(s),
			...more
		};
	}

	const SWEPT = ['discard claims/2.report.json', 'sweep claims/2.report.json'];

	it("PREDICTED RED (F-43, R3M-1) — every claim of the due date is read: a refused commit stays held, and its refusal printed first, after another commit's claim", () => {
		const store = memoryClaims(claim({ head: X, reason: `unexpected: ${FILE}: the analyzer could not parse it`, cause: { files: { [FILE]: 'f'.repeat(40) } } }));
		store.claims.set(2, claim({ worktree: 'y-worktree', head: 'y'.repeat(40), status: 'failed', reason: 'it crashed: the runner exited 2' }));
		const gate = deps(X, store);
		runDue(gate);
		expect(gate.order, 'not swept again for the same answer').toEqual([]);
		expect(gate.lines[0]).toBe(refusedNotice(store.claims.get(1) as Claim, 'claims/1.json'));
		expect(gate.lines.join('')).toContain(`the refused sweep above holds this commit, ${X.slice(0, 8)}`);
	});

	it('PREDICTED RED (F-43, R3M-4) — a refusal for a file the analyzer cannot parse holds a new commit whose tree holds that file as it was, and not one that changed it', () => {
		const refused = claim({ head: X, reason: 'unexpected', cause: { files: { [FILE]: 'f'.repeat(40) } } });
		const same = deps(Z, memoryClaims(refused), { filesAt: () => ({ [FILE]: 'f'.repeat(40) }) });
		runDue(same);
		expect(same.order).toEqual([]);
		expect(same.lines.join('')).toContain(`its tree holds the files that sweep named, as they were (${FILE})`);
		const changed = deps(Z, memoryClaims(refused), { filesAt: () => ({ [FILE]: 'e'.repeat(40) }) });
		runDue(changed);
		expect(changed.order).toEqual(SWEPT);
	});

	it('PREDICTED RED (F-43, R3M-5) — a refusal the worktree caused during the scan holds nothing, and is not shown as one to resolve', () => {
		const d = deps('b'.repeat(40), memoryClaims(claim({ reason: "the run's tree had 1 uncommitted paths", cause: 'worktree' })));
		runDue(d);
		expect(d.order).toEqual(SWEPT);
		expect(d.lines.join('')).not.toContain('was refused or not as the rules expect');
	});

	it('PREDICTED RED (F-43) — a sweep whose files only timed out holds every gate for a day, then the next gate sweeps', () => {
		const timedOut = claim({ head: X, reason: 'unexpected: scripts/slow.ts: timeout', cause: 'timeout' });
		const hourLater = deps(Z, memoryClaims(timedOut), { now: Date.parse('2026-12-18T11:00:00Z') });
		runDue(hourLater);
		expect(hourLater.order).toEqual([]);
		expect(hourLater.lines.join('')).toContain('timed out on the machine, not on the tree');
		const dayLater = deps(Z, memoryClaims(timedOut), { now: Date.parse('2026-12-19T11:00:00Z'), today: '2026-12-19' });
		runDue(dayLater);
		expect(dayLater.order).toEqual(SWEPT);
	});

	it('PREDICTED RED (F-43, R3M-6) — a refused sweep stores its cause, and says what its claim holds', () => {
		const store = memoryClaims();
		const report: SweepReport = { outcome: 'unexpected', mode: 'write', reasons: [`${FILE}: not analysed`], files: [FILE], timedOut: false };
		const d = deps(X, store, { readReport: () => report, filesAt: (_head, paths) => Object.fromEntries(paths.map((p) => [p, 'f'.repeat(40)])) });
		runDue(d);
		expect(store.claims.get(1)?.cause).toEqual({ files: { [FILE]: 'f'.repeat(40) } });
		expect(d.lines.join('')).toContain(`Its claim holds this commit, ${X.slice(0, 8)}, and every commit whose tree holds ${FILE} as it was: no later gate on one runs it again`);
	});

	it('PREDICTED RED (F-44, R3M-8) — a report that cannot be cleared before the sweep marks the claim failed', () => {
		const store = memoryClaims();
		const d = deps('b'.repeat(40), store, {
			discardReport: () => {
				throw new Error('EBUSY: the report is held open');
			}
		});
		expect(() => runDue(d)).toThrow('EBUSY');
		expect(store.claims.get(1)?.status).toBe('failed');
	});

	it("F-44 NAMES — (F-44, R3M-9, restated) a running claim past 3 hours whose sweep wrote its record holds as written: no second sweep records the date; its record is looked for by today's names, sweep-<its day>-<its head's first 8 digits> and the next day's, for a sweep that started past midnight, and by no other: neither its day alone, as records were named before Design F, nor its whole head (Design F §5.4, F:L421-422)", () => {
		const head = '0123456789abcdef'.repeat(3).slice(0, 40);
		const day = `${RECORDS_DIR}/sweep-2026-12-18-01234567`;
		const next = `${RECORDS_DIR}/sweep-2026-12-19-01234567`;
		/** A gate at `now` over a claim of `head` running since `startedAt`, the clone holding the records `held`: what it printed, the sweeps it started, each record it looked for, and the claim. */
		const gate = (startedAt: string, now: string, held: readonly string[]): { lines: string[]; order: string[]; asked: string[]; stale: Claim } => {
			const asked: string[] = [];
			const stale = claim({ status: 'running', head, startedAt });
			const d = deps('b'.repeat(40), memoryClaims(stale), {
				now: Date.parse(now),
				today: now.slice(0, 10),
				recordPresent: (c) => {
					asked.push(c.record ?? '');
					return held.includes(c.record ?? '');
				}
			});
			runDue(d);
			return { lines: d.lines, order: d.order, asked, stale };
		};
		const wrote = (stale: Claim): string =>
			`monthly:due — the Sonar sweep has been due since ${DUE}; not run here: ${stale.worktree}'s sweep at ${stale.startedAt} wrote its record, though its claim was never marked so; that record lands with its branch (its claim: claims/1.json)\n`;
		const morning = gate('2026-12-18T06:00:00.000Z', '2026-12-18T12:00:00.000Z', [day]);
		expect(morning, "its day's record: held as written, and no sweep started").toEqual({ lines: [wrote(morning.stale)], order: [], asked: [day], stale: morning.stale });
		const midnight = gate('2026-12-18T23:00:00.000Z', '2026-12-19T03:00:00.000Z', [next]);
		expect(midnight, "a sweep that started past midnight: the next day's record, looked for after its day's").toEqual({ lines: [wrote(midnight.stale)], order: [], asked: [day, next], stale: midnight.stale });
		const others = [
			['its day alone', `${RECORDS_DIR}/sweep-2026-12-18`],
			['its whole head', `${RECORDS_DIR}/sweep-2026-12-18-${head}`]
		] as const;
		for (const [what, held] of others) {
			const other = gate('2026-12-18T06:00:00.000Z', '2026-12-18T12:00:00.000Z', [held]);
			expect({ order: other.order, asked: other.asked }, `a record named by ${what}: no record of its sweep, so the gate sweeps`).toEqual({ order: SWEPT, asked: [day, next] });
		}
	});

	it('PREDICTED RED (F-44, R3M-7) — a claim file the step cannot read is printed and the gate does not sweep; one that is not JSON is named, and read as failed', () => {
		const h = new History();
		h.write('a.txt', 'a\n');
		h.commit('first');
		const folder = claimFolder(h.root);
		const first = join(folder, `sonar-sweep-${DUE}.1.json`);
		mkdirSync(first, { recursive: true });
		const lines: string[] = [];
		const swept: string[] = [];
		const spawn = (args: readonly string[]): number => {
			swept.push(args.join(' '));
			return 1;
		};
		const step = (): DueDeps => ({ ...stepOn(h.root, (s) => lines.push(s), NOW, { spawn, environment: {} }), readBaseline: () => baselineSwept(), engineProblem: () => undefined });
		expect(runStep(step, (s) => lines.push(s))).toBe(0);
		expect(lines.join('')).toContain('monthly:due — the step could not finish here (reading the claims: ');
		expect(swept, 'a live claim it cannot read is no claim to take over').toEqual([]);
		rmSync(first, { recursive: true });
		writeFileSync(first, '{ not json');
		expect(runStep(step, (s) => lines.push(s))).toBe(0);
		expect(lines.join('')).toContain(`${first} is not JSON: it is read as a sweep that did not finish`);
		expect(swept).toHaveLength(1);
	});

	it('PREDICTED RED (F-45, R3M-3) — the real step in a linked worktree: its claim in the common git folder, the sweep started with its report, an old report cleared, and the report read', () => {
		const h = new History();
		h.write('a.txt', 'a\n');
		h.commit('first');
		const linked = join(scratch, `linked-${++fixtures}`);
		h.git('worktree', 'add', '-q', '--detach', linked, 'HEAD');
		const folder = join(h.root, '.git', 'jpwb-monthly');
		mkdirSync(folder, { recursive: true });
		const reportOf = (n: number): string => join(folder, `sonar-sweep-${DUE}.${n}.report.json`);
		writeFileSync(reportOf(1), JSON.stringify(WROTE));
		const asked: string[][] = [];
		let writes = false;
		const spawn = (args: readonly string[]): number => {
			asked.push([...args]);
			const at = args.find((a) => a.startsWith('--report='))?.slice('--report='.length);
			if (writes && at !== undefined) writeFileSync(at, JSON.stringify(WROTE));
			return writes ? 0 : 1;
		};
		const lines: string[] = [];
		const step = (): DueDeps => ({ ...stepOn(linked, (s) => lines.push(s), NOW, { spawn, environment: {} }), readBaseline: () => baselineSwept(), engineProblem: () => undefined });
		expect(runStep(step, (s) => lines.push(s))).toBe(0);
		expect(asked, "the sweep, started with its claim's report file").toEqual([sweepArgs(reportOf(1))]);
		const stored = (n: number): Claim => JSON.parse(readFileSync(join(folder, `sonar-sweep-${DUE}.${n}.json`), 'utf8')) as Claim;
		expect(stored(1).status, "the old report was cleared: the sweep's own wrote nothing").toBe('failed');
		writes = true;
		expect(runStep(step, (s) => lines.push(s))).toBe(0);
		expect(stored(2).status, 'the report read').toBe('written');
		expect(lines.join('')).toContain('It wrote:');
	});

	it('PREDICTED RED (F-45, R3M-3) — the floor lane comes from the environment the step is given', () => {
		const h = new History();
		h.write('a.txt', 'a\n');
		h.commit('first');
		const lines: string[] = [];
		const asked: string[] = [];
		const spawn = (args: readonly string[]): number => {
			asked.push(args.join(' '));
			return 0;
		};
		const step = (): DueDeps => ({
			...stepOn(h.root, (s) => lines.push(s), NOW, { spawn, environment: { JPWB_TOOLCHAIN_FLOOR_LANE: '1' } }),
			readBaseline: () => baselineSwept(),
			engineProblem: () => undefined
		});
		expect(runStep(step, (s) => lines.push(s))).toBe(0);
		expect(asked).toEqual([]);
		expect(lines.join('')).toContain('not run here: the floor lane runs the floor Node');
	});

	it("F-45, R3M-10 — runStep rethrows a defect in the step's own code, and a baseline that fails its form is one", () => {
		expect(() =>
			runStep(() => {
				throw new Error('a defect in the step');
			}, () => undefined)
		).toThrow('a defect in the step');
		const h = new History();
		h.write('a.txt', 'a\n');
		h.commit('first');
		h.write(BASELINE_FILE, '{ not json');
		expect(() => runStep(() => stepOn(h.root, () => undefined, NOW), () => undefined)).toThrow('monthly:due: ');
	});

	it('F-45, R3M-10 — git status and rev-parse HEAD failing under the step are printed, and the step exits 0', () => {
		const h = new History();
		h.write('a.txt', 'a\n');
		h.commit('first');
		writeFileSync(join(h.root, '.git', 'index'), 'not an index');
		const lines: string[] = [];
		expect(runStep(() => ({ ...stepOn(h.root, (s) => lines.push(s), NOW, { environment: {} }), readBaseline: () => baselineSwept() }), (s) => lines.push(s))).toBe(0);
		expect(lines.join('')).toContain('monthly:due — the step could not finish here (git status: ');
		const unborn = new History();
		const more: string[] = [];
		expect(runStep(() => ({ ...stepOn(unborn.root, (s) => more.push(s), NOW, { environment: {} }), readBaseline: () => baselineSwept(), engineProblem: () => undefined }), (s) => more.push(s))).toBe(0);
		expect(more.join('')).toContain('monthly:due — the step could not finish here (git rev-parse: ');
	});
});

// ── Design F's monthly step (S4's build plan, Step 15) ───────────────────────────────────────────────────────────

describe("Design F's monthly step: the cause of a refusal after the scan, the one count, the banner's notes, F-44's names and the crash's lookup (S4; Design F §5.1 to §5.4, §9; the build plan's Step 15)", () => {
	const NOW = Date.parse('2026-12-18T12:00:00Z');
	const DUE = '2026-12-18';
	const HOUR = 60 * 60 * 1000;
	/** Two commits, a claim's and a gate's, and their first 8 digits as the step's words name them. */
	const X = 'x'.repeat(40);
	const Z = 'z'.repeat(40);
	/** This worktree's path, built from its parts (no sample machine path is written whole in source). */
	const THIS = ['X:', 'a'].join('/');
	const FILE = 'scripts/new-syntax.ts';
	/** The blob of FILE at the commit a claim was refused on. */
	const WAS = 'f'.repeat(40);
	const NOT_RUN = `monthly:due — the Sonar sweep has been due since ${DUE}; not run here: `;
	const WROTE: SweepReport = { outcome: 'written', mode: 'write', record: `${RECORDS_DIR}/sweep-${DUE}-01234567`, newFindings: 0, reasons: [] };
	/** The banner a gate that swept prints for WROTE, spelled out. */
	const WROTE_BANNER = `${[
		"monthly:due — the monthly Sonar sweep ran (the sponsor's ruling of 2026-11-18). It wrote:",
		`    ${RECORDS_DIR}/sweep-${DUE}-01234567/`,
		`    ${BASELINE_FILE}`,
		`    ${OPERATIONS_PAGE} (one line)`,
		'  Commit these files in their own commit: `bun run mutants` refuses a changed tree until then.',
		'  It found nothing new.',
		'  An agent named by the sponsor manages what the sweep found.'
	].join('\n')}\n`;
	/** What a gate that takes the second claim does, in order: its report cleared, then its sweep. */
	const SWEPT = ['discard claims/2.report.json', 'sweep claims/2.report.json'];

	/** Claims in memory, numbered as the file store numbers them (the third review's helper). */
	function memoryClaims(...initial: Claim[]): ClaimStore & { claims: Map<number, Claim> } {
		const claims = new Map<number, Claim>(initial.map((c, i) => [i + 1, c]));
		const list = (): { claim: Claim; generation: number }[] => [...claims].sort(([a], [b]) => a - b).map(([generation, c]) => ({ claim: c, generation }));
		return {
			claims,
			read: () => list().at(-1),
			list,
			take: (_due, c, after) => {
				if (claims.has(after + 1)) return undefined;
				claims.set(after + 1, c);
				return after + 1;
			},
			update: (_due, g, c) => {
				claims.set(g, c);
			},
			file: (_due, g) => `claims/${g}.json`,
			report: (_due, g) => `claims/${g}.report.json`
		};
	}

	/** The step's dependencies for a gate on commit `head`, due, each a stand-in (the third review's helper, the crash's lookup finding nothing): what it printed, and the reports it cleared and the sweeps it started, in order. */
	function deps(head: string, claims: ClaimStore, more: Partial<DueDeps> = {}): DueDeps & { lines: string[]; order: string[] } {
		const lines: string[] = [];
		const order: string[] = [];
		return {
			lines,
			order,
			today: DUE,
			now: NOW,
			floorLane: false,
			worktree: THIS,
			readBaseline: () => baselineSwept(),
			operation: () => undefined,
			uncommitted: () => [],
			head: () => head,
			engineProblem: () => undefined,
			claims,
			recordPresent: (c) => c.status === 'written',
			recordInTree: () => false,
			filesAt: () => ({}),
			sweep: (r) => {
				order.push(`sweep ${r}`);
				return 0;
			},
			discardReport: (r) => {
				order.push(`discard ${r}`);
			},
			readReport: () => WROTE,
			out: (s) => lines.push(s),
			...more
		};
	}

	/**
	 * The monthly step on a fixture's checkout as the gate runs it (`runStep` over `stepOn`: each dependency its own reading
	 * of the checkout, through git and the file system), at `now`, outside the floor lane (an empty environment), the engine
	 * here, and `spawn` in place of the sweep it starts: what it printed.
	 */
	function monthlyOn(R: JpwbRepo, now: number, spawn: (args: readonly string[]) => number | null): string[] {
		const lines: string[] = [];
		const code = runStep(() => ({ ...stepOn(R.root, (s) => lines.push(s), now, { spawn, environment: {} }), engineProblem: () => undefined }), (s) => lines.push(s));
		expect(code, 'the monthly step exits 0').toBe(0);
		return lines;
	}

	/**
	 * The sweep the monthly step starts (`bun run sonar:sweep -- --write --report=<file>`), run in this process on the
	 * fixture's checkout with `seams`: its exit; or, with `report` false, a sweep killed once it has run, which wrote no
	 * report: run without one, and ended with no exit (null).
	 */
	const sweepIn =
		(R: JpwbRepo, seams: SweepSeams, report = true) =>
		(args: readonly string[]): number | null => {
			expect(args.slice(0, 3), 'the step starts the sweep').toEqual(['run', 'sonar:sweep', '--write']);
			const code = sweepMain(
				args.slice(2).filter((a) => report || !a.startsWith('--report=')),
				() => undefined,
				() => undefined,
				R.root,
				seams
			);
			return report ? code : null;
		};

	/** A rename that fails, and is never tried again (EIO), where it would put `path` in place, and renames as the file system does elsewhere: a sweep's crash once its record is renamed into place. */
	const failingAt =
		(path: string) =>
		(from: string, to: string): void => {
			if (to === path) throw Object.assign(new Error('EIO: i/o error, rename'), { code: 'EIO' });
			renameSync(from, to);
		};

	/** A record's four files' paths, in the order git and the check list them (by bytes). */
	const fourPaths = (record: string): string[] => ['README.md', 'results.json', 'run.json', 'sweep.json'].map((name) => `${record}/${name}`);

	it("§5.4 DEFECT HOLD — a sweep refused after its scan by a defect of its own (its guard, or its own PROPER and WHOLE), which names no file, takes the cause defect and says so: its claim holds every gate of every commit for a day, the commit it was refused on and another, each gate printing its refusal first in the defect's own words; a day after the sweep began, the next gate sweeps; with no cause, as before, another commit swept at once (Design F §5.4, F:L412-417)", () => {
		const reason = 'after its scan, its own record is not proper or not whole (its kept is not unique by path and identity): a defect of the sweep';
		const report: SweepReport = { outcome: 'refused', mode: 'write', reasons: [reason], afterScan: true, defect: true };
		const store = memoryClaims();
		const refused = deps(X, store, { readReport: () => report });
		runDue(refused);
		const stored: Claim = { worktree: THIS, head: X, startedAt: '2026-12-18T12:00:00.000Z', status: 'refused', reason, cause: 'defect' };
		expect(store.claims.get(1), 'its claim: refused, its cause the defect').toEqual(stored);
		expect({ lines: refused.lines, order: refused.order }, 'what its gate says, after its sweep').toEqual({
			lines: [
				`monthly:due — the Sonar sweep wrote nothing (refused: ${reason}). It was a defect of the sweep, which names no file, so its claim holds every gate for a day; an agent named by the sponsor resolves it, then removes claims/1.json\n`
			],
			order: ['discard claims/1.report.json', 'sweep claims/1.report.json']
		});
		const notice = `monthly:due — ${THIS}'s sweep at 2026-12-18T12:00:00.000Z, on xxxxxxxx, was refused by a defect of the sweep, and wrote nothing (${reason}). An agent named by the sponsor resolves it, then removes claims/1.json.\n`;
		const held = `${NOT_RUN}the refused sweep above was a defect of the sweep, which names no file; it holds every gate until 2026-12-19T12:00:00.000Z (its claim: claims/1.json)\n`;
		const gates = [
			['the commit it was refused on, an hour later', X, NOW + HOUR],
			['another commit, an hour later', Z, NOW + HOUR],
			['another commit, a second before the day is out', Z, NOW + TIMEOUT_HOLD_MS - 1000]
		] as const;
		for (const [what, head, now] of gates) {
			const gate = deps(head, store, { now, today: new Date(now).toISOString().slice(0, 10) });
			runDue(gate);
			expect({ lines: gate.lines, order: gate.order }, `${what}: held, its refusal printed first in the defect's words`).toEqual({ lines: [notice, held], order: [] });
		}
		const dayLater = deps(Z, store, { now: NOW + TIMEOUT_HOLD_MS, today: '2026-12-19' });
		runDue(dayLater);
		expect({ lines: dayLater.lines, order: dayLater.order }, 'a day after the sweep began: its refusal still printed first, and the gate sweeps').toEqual({ lines: [notice, WROTE_BANNER], order: SWEPT });
	});

	it("§5.4 CAUSE ORDER — a refused sweep's cause, read from its report in this order: the worktree's; a defect of the sweep; a run not as the rules expect that names files (timeout, where each only timed out, or its files); any other refusal after the scan that names files (its files); and none otherwise, each read before every one after it (the build plan's Step 15, :999; Design F §5.4, F:L412-421)", () => {
		const blobs = (paths: readonly string[]): Readonly<Record<string, string>> => Object.fromEntries(paths.map((p) => [p, WAS]));
		const of = (r: Partial<SweepReport>): ReturnType<typeof causeOf> => causeOf({ outcome: 'refused', mode: 'write', reasons: ['the reason'], ...r }, blobs);
		const files = { files: { [FILE]: WAS } };
		expect([
			of({ worktree: true, afterScan: true, defect: true, files: [FILE] }),
			of({ afterScan: true, defect: true, files: [FILE] }),
			of({ outcome: 'unexpected', afterScan: true, defect: true, files: [FILE], timedOut: true }),
			of({ outcome: 'unexpected', afterScan: true, files: [FILE], timedOut: true }),
			of({ outcome: 'unexpected', afterScan: true, files: [FILE], timedOut: false }),
			of({ afterScan: true, files: [FILE] }),
			of({ outcome: 'unexpected', afterScan: true, files: [], timedOut: true }),
			of({ afterScan: true, files: [] }),
			of({ afterScan: true }),
			of({ files: [FILE] }),
			of({}),
			of({ outcome: 'nothing' })
		]).toEqual(['worktree', 'defect', 'defect', 'timeout', files, files, undefined, undefined, undefined, undefined, undefined, undefined]);
	});

	it("F-43 OTHER — a refusal after the scan that is neither the worktree's nor a run not as the rules expect, and that names files, holds by them in F-43's form: its claim holds the commit it was refused on and each commit whose tree holds them as they were, each gate printing its refusal first; a commit that changed one, or a line without them, sweeps (Design F §5.4, F:L419-421)", () => {
		const reason = `after its scan, ${FILE}: the reason`;
		const report: SweepReport = { outcome: 'refused', mode: 'write', reasons: [reason], afterScan: true, files: [FILE] };
		const store = memoryClaims();
		const refused = deps(X, store, { readReport: () => report, filesAt: (_head, paths) => Object.fromEntries(paths.map((p) => [p, WAS])) });
		runDue(refused);
		const stored: Claim = { worktree: THIS, head: X, startedAt: '2026-12-18T12:00:00.000Z', status: 'refused', reason, cause: { files: { [FILE]: WAS } } };
		expect(store.claims.get(1), 'its claim: refused, its cause the files it names, each by its blob at the commit it was refused on').toEqual(stored);
		expect(refused.lines, 'what its gate says').toEqual([
			`monthly:due — the Sonar sweep wrote nothing (refused: ${reason}). Its claim holds this commit, xxxxxxxx, and every commit whose tree holds ${FILE} as it was: no later gate on one runs it again; an agent named by the sponsor resolves it, then removes claims/1.json\n`
		]);
		const notice = `monthly:due — ${THIS}'s sweep at 2026-12-18T12:00:00.000Z, on xxxxxxxx, was refused or not as the rules expect, and wrote nothing (${reason}). An agent named by the sponsor resolves it, then removes claims/1.json.\n`;
		const own = deps(X, store, { now: NOW + HOUR });
		runDue(own);
		expect({ lines: own.lines, order: own.order }, 'the commit it was refused on: held').toEqual({
			lines: [notice, `${NOT_RUN}the refused sweep above holds this commit, xxxxxxxx; a gate on a commit without its cause tries again (its claim: claims/1.json)\n`],
			order: []
		});
		const same = deps(Z, store, { now: NOW + HOUR, filesAt: () => ({ [FILE]: WAS }) });
		runDue(same);
		expect({ lines: same.lines, order: same.order }, 'another commit whose tree holds it as it was: held').toEqual({
			lines: [notice, `${NOT_RUN}the refused sweep above holds this commit too, zzzzzzzz: its tree holds the files that sweep named, as they were (${FILE}) (its claim: claims/1.json)\n`],
			order: []
		});
		const others = [
			['a commit that changed it', { [FILE]: 'e'.repeat(40) }],
			['a line without it', {}]
		] as const;
		for (const [what, there] of others) {
			const gate = deps(Z, memoryClaims(stored), { now: NOW + HOUR, filesAt: () => there });
			runDue(gate);
			expect({ lines: gate.lines, order: gate.order }, `${what}: its refusal printed first, and the gate sweeps`).toEqual({ lines: [notice, WROTE_BANNER], order: SWEPT });
		}
	});

	it("§5.3 NOTES BANNER — a sweep that wrote leaves what it leaves the running exceptions in its report's notes, and the banner prints each, in the report's order, under 'nothing here fails on them', after what it found; a report with no notes prints no such line (Design F §5.3, F:L390-391; §5.2, F:L290-292; §9, F:L958-959)", () => {
		const notes = [
			'EXC-001 names 2 finding(s) of S7 `letw=0;//@S7` in src/p.ts; this sweep found 1 there',
			'EXC-001, EXC-002 pin 3 finding(s) of S7 `letw=0;//@S7`; the baseline now holds 2: new early (limit 13)'
		];
		const head = [
			"monthly:due — the monthly Sonar sweep ran (the sponsor's ruling of 2026-11-18). It wrote:",
			`    ${RECORDS_DIR}/sweep-${DUE}-01234567/`,
			`    ${BASELINE_FILE}`,
			`    ${OPERATIONS_PAGE} (one line)`,
			'  Commit these files in their own commit: `bun run mutants` refuses a changed tree until then.'
		];
		const noted = ['  It leaves notes on the running exceptions, listed in its report; nothing here fails on them:', `    ${notes[0]}`, `    ${notes[1]}`];
		const agent = '  An agent named by the sponsor manages what the sweep found.';
		const cases = [
			['its notes, beside nothing new', { ...WROTE, notes }, [...head, '  It found nothing new.', ...noted, agent]],
			['its notes, beside new findings', { ...WROTE, newFindings: 3, notes }, [...head, '  It found 3 new finding(s), listed in its record; nothing here fails on them.', ...noted, agent]],
			['no notes', WROTE, [...head, '  It found nothing new.', agent]]
		] as const;
		for (const [what, report, banner] of cases) {
			const d = deps(X, memoryClaims(), { readReport: () => report });
			runDue(d);
			expect(d.lines, what).toEqual([`${banner.join('\n')}\n`]);
		}
	});

	it("MONTHLYCRLF — the step's own count is the one count, at its real call (stepOn's, through git and the work tree): the baseline and the page, each written again with CR LF line endings, their text unchanged, which git lists, are not counted, so the step, due, starts the sweep; after a sweep that recorded nothing and left the page so beside an untracked file, the step names the file alone, by its path from the JPWB root; a file beside the JPWB root, outside it, is not counted; an unstaged prose edit of the page is, and the step starts nothing (Design F §5.1, F:L224-229; §9, F:L958; B7-4)", () => {
		const { R } = started('monthlycrlf', { 'src/a.ts': LINE_X });
		const at = Date.parse(WRITE_AT);
		const notRun = `monthly:due — the Sonar sweep has been due since ${WRITE_AT.slice(0, 10)}; not run here: `;
		const nothing = 'monthly:due — the Sonar sweep did not finish (it exited 1 and left no report); nothing was recorded, and the next gate tries again\n';
		const crlf = (p: string): void => R.write(p, (R.read(p) ?? '').replaceAll('\n', '\r\n'));
		/** The step at `at`, its sweep recorded and never run: what it printed, and the sweeps it started. */
		const step = (during: () => void = () => undefined): { readonly lines: readonly string[]; readonly swept: readonly (readonly string[])[] } => {
			const swept: string[][] = [];
			const lines = monthlyOn(R, at, (args) => {
				swept.push([...args].slice(0, 3));
				during();
				return 1;
			});
			return { lines, swept };
		};
		for (const p of [BASELINE_FILE, OPERATIONS_PAGE]) {
			crlf(p);
			expect(R.git('status', '--porcelain', '--', p), `git lists ${p}, its line endings alone rewritten`).toBe(` M ${core.JPWB_PREFIX}${p}\n`);
			expect(step(), `${p} written again with CR LF, its text unchanged: not counted, and the sweep started`).toEqual({ lines: [nothing], swept: [['run', 'sonar:sweep', '--write']] });
			R.git('checkout', '--', p);
		}
		const left = step(() => {
			crlf(OPERATIONS_PAGE);
			R.write('src/c.ts', 'export const c = 3;\n');
		});
		expect(left, 'a sweep that recorded nothing, which left the page written again with CR LF and an untracked file: the file named alone, by its path from the JPWB root').toEqual({
			lines: [nothing, 'monthly:due — 1 path(s) changed in the tree while the sweep ran: src/c.ts. The sweep recorded nothing, so any of them it wrote is no recorded sweep: put those back before the next commit\n'],
			swept: [['run', 'sonar:sweep', '--write']]
		});
		R.git('checkout', '--', OPERATIONS_PAGE);
		rmSync(join(R.root, 'src', 'c.ts'));
		const beside = join(dirname(R.root), 'beside.txt');
		writeFileSync(beside, 'a file beside the JPWB root, outside it\n');
		expect(R.git('status', '--porcelain', '--untracked-files=all', '--', ':/'), 'git asked of the whole repository lists it').toContain('?? JanumiCode/beside.txt');
		expect(step(), 'a file beside the JPWB root: not counted, since the step asks git of the JPWB root alone').toEqual({ lines: [nothing], swept: [['run', 'sonar:sweep', '--write']] });
		rmSync(beside);
		R.write(OPERATIONS_PAGE, (R.read(OPERATIONS_PAGE) ?? '').replace('Prose the page keeps.', 'Prose the page keeps, unstaged.'));
		expect(step(), "an unstaged prose edit of the page: counted, in the step's own count's words, and no sweep started").toEqual({
			lines: [`${notRun}the tree has 1 uncommitted path(s), and a sweep's record names a commit\n`],
			swept: []
		});
	});

	it("§5.2 CRASH WORDS — a sweep that crashed, or left no report, is failed, and the step's words look for its record in the work tree before they say nothing was recorded, by today's names: where the work tree holds sweep-<its day>-<its head's 8 digits>, or the next day's, the sweep crashed after its record was renamed into place: commit the record, then --fit, its folder named and no path named to put back; where it holds neither, though a commit of the clone holds one, nothing was recorded, and the next gate tries again, each path left named (Design F §5.2, F:L292-294; §5.4, F:L421-422)", () => {
		const day = `${RECORDS_DIR}/sweep-2026-12-18-xxxxxxxx`;
		const next = `${RECORDS_DIR}/sweep-2026-12-19-xxxxxxxx`;
		const crashed: SweepReport = { outcome: 'crashed', mode: 'write', reasons: ['the reason'] };
		const after = (why: string, record: string): string =>
			`monthly:due — the Sonar sweep did not finish (${why}); the sweep crashed after its record was renamed into place: commit the record, ${record}/, then --fit\n`;
		const nothing = [
			'monthly:due — the Sonar sweep did not finish (it crashed: the reason); nothing was recorded, and the next gate tries again\n',
			'monthly:due — 1 path(s) changed in the tree while the sweep ran: src/c.ts. The sweep recorded nothing, so any of them it wrote is no recorded sweep: put those back before the next commit\n'
		];
		const cases = [
			["a crash, its record in the work tree by its day's name", crashed, [day], 'it crashed: the reason', [after('it crashed: the reason', day)], [day]],
			["no report, its record in the work tree by the next day's name", undefined, [next], 'it exited 5 and left no report', [after('it exited 5 and left no report', next)], [day, next]],
			['a crash, its record in no work tree, though a commit of the clone holds one', crashed, [], 'it crashed: the reason', nothing, [day, next]]
		] as const;
		for (const [what, report, inTree, why, lines, looked] of cases) {
			const store = memoryClaims();
			const asked: string[] = [];
			let counts = 0;
			const d = deps(X, store, {
				readReport: () => report,
				sweep: () => 5,
				uncommitted: () => (++counts === 1 ? [] : ['src/c.ts']),
				recordPresent: () => true,
				recordInTree: (record) => {
					asked.push(record);
					return (inTree as readonly string[]).includes(record);
				}
			});
			runDue(d);
			expect({ lines: d.lines, asked, claim: store.claims.get(1) }, what).toEqual({
				lines,
				asked: looked,
				claim: { worktree: THIS, head: X, startedAt: '2026-12-18T12:00:00.000Z', status: 'failed', reason: why }
			});
		}
	});

	it("§5.2 CRASH AFTER RENAME — (CRASHAFTER) the monthly step's sweep crashed after its record was renamed into place: its claim failed with the crash, and the step's words name the record, which it found in the work tree by the next day's name for a sweep that started past midnight, with commit the record, then --fit, and no path to put back; the check is red, naming the record's four files untracked with their way out; the record committed, then --fit, then what it staged committed: green, the sweep kept, and the step not due till a month after it; a sweep killed once it renamed its record, which leaves no report, is found alike, by its day's name (Design F §5.2, F:L287-294; §5.4, F:L421-422; the model's CRASHAFTER, f8scen.py:1456-1467)", () => {
		const { R } = started('crashafter', { 'src/a.ts': LINE_X });
		R.write('src/a.ts', 'const x = 1;\n');
		const head = R.commit('fix', ['src/a.ts']);
		const record = `${RECORDS_DIR}/${recordFolderName('2026-12-19', head)}`;
		const crash = `EIO: i/o error, rename: the record ${record} is in place, untracked: commit it, then --fit, then commit what it staged`;
		const late = Date.parse('2026-12-18T23:59:59.000Z');
		const lines = monthlyOn(R, late, sweepIn(R, seamsAt(R, '2026-12-19T00:00:01.000Z', {}, { rename: failingAt(join(R.root, BASELINE_FILE)) })));
		expect(lines, "the step's words: the record named, with its way out, and nothing to put back").toEqual([
			`monthly:due — the Sonar sweep did not finish (it crashed: ${crash}); the sweep crashed after its record was renamed into place: commit the record, ${record}/, then --fit\n`
		]);
		const stored = JSON.parse(readFileSync(join(claimFolder(R.root), 'sonar-sweep-2026-12-18.1.json'), 'utf8')) as Claim;
		expect(stored, 'its claim: failed, with the crash').toEqual({ worktree: R.root, head, startedAt: '2026-12-18T23:59:59.000Z', status: 'failed', reason: `it crashed: ${crash}` });
		expect(control(R), 'the check: the whole record untracked, each file with its way out').toEqual(fourPaths(record).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.commitOutput)));
		R.commit('commit the record the crash left', [record]);
		const fit = fitOn(R);
		expect([fit.code, fit.report?.outcome], `--fit writes the baseline and the page: ${fit.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		R.commitIndex("--fit's output, as it staged it");
		expect(control(R), 'the record committed, then --fit, then what it staged: green').toEqual([]);
		expect(heldNow(R), "the sweep kept: x's fix fallen").toEqual({});
		expect(monthlyOn(R, Date.parse('2026-12-19T09:00:00.000Z'), () => 1), 'the step: not due till a month after the sweep').toEqual(['monthly:due — the Sonar sweep is next due on 2027-01-19 (last swept 2026-12-19)\n']);
		const { R: K } = started('crashkilled', { 'src/a.ts': LINE_X });
		K.write('src/a.ts', 'const x = 1;\n');
		const killed = `${RECORDS_DIR}/${recordFolderName('2026-12-18', K.commit('fix', ['src/a.ts']))}`;
		const ended = monthlyOn(K, Date.parse(WRITE_AT), sweepIn(K, seamsAt(K, WRITE_AT, {}, { rename: failingAt(join(K.root, BASELINE_FILE)) }), false));
		expect(ended, "a sweep killed once it renamed its record, with no report: its record found by its day's name").toEqual([
			`monthly:due — the Sonar sweep did not finish (it exited 1 and left no report); the sweep crashed after its record was renamed into place: commit the record, ${killed}/, then --fit\n`
		]);
	});

	it("FIT-6 CRASHMID — the monthly step's sweep crashed after its baseline was written and before its page: the step's words name its record; the record committed alone, --fit runs with the baseline still modified, since it refuses on the two record globs alone, and its output committed is green, the sweep kept (Design F §5.2, F:L292-294, F:L305-306; the model's CRASHMID, f8scen.py:1918-1930)", () => {
		const { R } = started('crashmid', { 'src/a.ts': LINE_X });
		R.write('src/a.ts', 'const x = 1;\n');
		const head = R.commit('fix', ['src/a.ts']);
		const record = `${RECORDS_DIR}/${recordFolderName('2026-12-18', head)}`;
		const crash = `EIO: i/o error, rename: the record ${record} is in place, untracked: commit it, then --fit, then commit what it staged`;
		const lines = monthlyOn(R, Date.parse(WRITE_AT), sweepIn(R, seamsAt(R, WRITE_AT, {}, { rename: failingAt(join(R.root, OPERATIONS_PAGE)) })));
		expect(lines, "the step's words: the record named, with its way out").toEqual([
			`monthly:due — the Sonar sweep did not finish (it crashed: ${crash}); the sweep crashed after its record was renamed into place: commit the record, ${record}/, then --fit\n`
		]);
		expect(
			R.git('status', '--porcelain', '--untracked-files=all')
				.split('\n')
				.filter((l) => l !== ''),
			'the record untracked, the baseline written, the page not: its new text left beside it'
		).toEqual([` M ${core.JPWB_PREFIX}${BASELINE_FILE}`, ...fourPaths(record).map((p) => `?? ${core.JPWB_PREFIX}${p}`), `?? ${core.JPWB_PREFIX}${OPERATIONS_PAGE}.sweep-new`]);
		R.commit('the record the crash left', [record]);
		const fit = fitOn(R);
		expect([fit.code, fit.report?.outcome], `--fit runs with the baseline still modified: ${fit.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		R.commitIndex("--fit's output, as it staged it");
		expect(control(R), "--fit's output committed: green").toEqual([]);
		expect(heldNow(R), "the sweep kept: x's fix fallen").toEqual({});
	});
});

// ── S4's design review: the environment git runs in ──────────────────────────────────────────────────────────────

describe("S4's design review: the environment git runs in (ENV-5)", () => {
	it("ENV-5 — git's environment for the tooling leaves out each variable git itself clears for another repository, and the four pathspec variables", () => {
		const r = ownGit(['rev-parse', '--local-env-vars']);
		const local = r.stdout
			.split('\n')
			.map((v) => v.trim())
			.filter((v) => v !== '');
		const left = core.GIT_VARIABLES_LEFT_OUT;
		expect(local, 'git lists its own').toContain('GIT_DIR');
		expect(
			local.filter((v) => !left.includes(v)),
			'each one git clears'
		).toEqual([]);
		expect(left).toEqual(expect.arrayContaining(['GIT_GLOB_PATHSPECS', 'GIT_ICASE_PATHSPECS', 'GIT_LITERAL_PATHSPECS', 'GIT_NOGLOB_PATHSPECS']));
		expect(core.gitEnvironment({ GIT_DIR: 'd', GIT_ICASE_PATHSPECS: '1', GIT_SSH_COMMAND: 's', HOME: 'h' }), "what is not git's to clear stays").toEqual({ GIT_SSH_COMMAND: 's', HOME: 'h' });
		expect(GIT_VARIABLES_LEFT_OUT, "census.ts's list is runner-core's, so the runner and the tooling run git alike (B7-13)").toBe(left);
		expect(gitEnvironment, "census.ts's environment is runner-core's").toBe(core.gitEnvironment);
	});

	it("8.4 ENV ANY CASE — on Windows, git's environment for the tooling leaves out each name of the list in any ASCII case, as git for Windows reads a variable's name (git 2.53.0 read git_dir and Git_Dir as GIT_DIR: part H's measurement), and keeps a name that only another case mapping folds onto one (g\u0131t_dir, git_config_parameter\u017f), which git does not read so; elsewhere it leaves out the exact names alone; by default, this platform's rule (Design F 8.4, §9's runner item)", () => {
		const env = { git_dir: 'x', GIT_DIR: 'y', Git_Work_Tree: 'w', 'g\u0131t_dir': 'i', 'git_config_parameter\u017f': 's', git_attr_source: 'a', Path: 'p' };
		const exact = { git_dir: 'x', Git_Work_Tree: 'w', 'g\u0131t_dir': 'i', 'git_config_parameter\u017f': 's', git_attr_source: 'a', Path: 'p' };
		expect(core.gitEnvironment(env, 'win32'), 'on Windows: every ASCII case of a listed name left out; GIT_ATTR_SOURCE, which git does not clear, kept in its case').toEqual({
			'g\u0131t_dir': 'i',
			'git_config_parameter\u017f': 's',
			git_attr_source: 'a',
			Path: 'p'
		});
		expect(core.gitEnvironment(env, 'linux'), 'on Linux: the exact names alone').toEqual(exact);
		expect(core.gitEnvironment(env, 'darwin'), 'on macOS: the exact names alone').toEqual(exact);
		expect(core.gitEnvironment(env), "by default, this platform's rule").toEqual(core.gitEnvironment(env, process.platform));
	});

	it("8.4 ONE COMPARISON — one function says whether an environment variable's name is one git reads as a given name (sameEnvName): the exact name everywhere, and on Windows any ASCII case of it, no other case mapping (Design F 8.4, §9's runner item)", () => {
		const rows: [string, NodeJS.Platform, boolean][] = [
			['GIT_ATTR_SOURCE', 'linux', true],
			['git_attr_source', 'linux', false],
			['GIT_ATTR_SOURCE', 'win32', true],
			['git_attr_source', 'win32', true],
			['Git_Attr_Source', 'win32', true],
			['git_attr_\u017fource', 'win32', false],
			['g\u0131t_attr_source', 'win32', false],
			['GIT_ATTR_SOURCE_X', 'win32', false],
			['GIT_ATTR_SOURC', 'win32', false]
		];
		expect(
			rows.map(([name, platform]) => core.sameEnvName(name, 'GIT_ATTR_SOURCE', platform)),
			rows.map(([name, platform]) => `${name} on ${platform}`).join('; ')
		).toEqual(rows.map(([, , same]) => same));
		expect(core.sameEnvName('git_attr_source', 'GIT_ATTR_SOURCE'), "by default, this platform's rule").toBe(process.platform === 'win32');
	});

	it.runIf(process.platform === 'win32')(
		"8.4 ENV ANY CASE MEASURED — on Windows, git run through git's environment for the tooling, git_dir set to an empty folder, answers for the repository it runs in, since the filter leaves the name out; set straight, without the filter, git reads it as GIT_DIR and refuses (the control); g\u0131t_dir, which the filter keeps, git does not read (Design F 8.4; part H's measurement, git 2.53.0)",
		() => {
			const repo = join(scratch, 'envcase');
			const empty = join(scratch, 'envcase-empty');
			mkdirSync(empty, { recursive: true });
			expect(ownGit(['init', '-q', repo]).status, 'a repository').toBe(0);
			const own: NodeJS.ProcessEnv = { ...FIXTURE_ENV, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: OWN_GIT_CONFIG };
			const gitDir = (env: NodeJS.ProcessEnv): [number | null, string] => {
				const r = spawnSync('git', ['rev-parse', '--git-dir'], { cwd: repo, encoding: 'utf8', env });
				return [r.status, r.status === 0 ? r.stdout.trim() : (r.stderr.trim().split('\n')[0] ?? '')];
			};
			expect(gitDir(own), 'nothing set: git answers for its repository').toEqual([0, '.git']);
			const [status, said] = gitDir({ ...own, git_dir: empty });
			expect([status, said.startsWith('fatal: not a git repository')], `the control: git_dir set straight, git reads it as GIT_DIR (${said})`).toEqual([128, true]);
			expect(gitDir(core.gitEnvironment({ ...own, git_dir: empty })), 'through the filter: git_dir left out').toEqual([0, '.git']);
			expect(gitDir(core.gitEnvironment({ ...own, 'g\u0131t_dir': empty })), 'g\u0131t_dir, kept by the filter: git does not read it').toEqual([0, '.git']);
		}
	);
});

// ── The real layout, and Design F's shared pieces on git (S4; Design F §5.1, §6, §9) ─────────────────────────────

describe("Design F's shared pieces on git: the real layout, the one count of uncommitted paths, and git's wrappers (S4; Design F §5.1, §6, §9)", () => {
	it("FIXTURE LAYOUT — the JPWB root two folders below its top, as the real checkout's is; commit 1 holds the page, a register S5's form holds valid, a fresh census, the rule set and cycle-6's CR LF custody bytes, which its README pins; commit 2, the code commit, holds the real tree's .gitattributes alone, byte for byte, added by its own path (Design F §9, F:L965-966; the build plan's §3)", () => {
		expect(gitOut(ROOT, ['rev-parse', '--show-prefix']), "the real checkout's JPWB root").toBe(`${core.JPWB_PREFIX}\n`);
		const R = jpwbRepo('layout');
		expect(R.git('rev-parse', '--show-prefix'), "the fixture's").toBe(`${core.JPWB_PREFIX}\n`);
		expect(R.git('log', '--format=%s'), "two commits: the lead's record, then the code commit").toBe(`${CODE_COMMIT}\nthe lead's cycle-6 record, CR LF bytes\n`);
		expect(R.git('status', '--porcelain', '--untracked-files=all'), 'all of it committed').toBe('');
		expect(R.git('diff', '--name-status', '--relative', 'HEAD~1', 'HEAD'), 'the code commit: the attribute file alone').toBe(`A\t${ATTRIBUTES_FILE}\n`);
		expect(bytesSha256(R.bytes('cat-file', 'blob', `HEAD:./${ATTRIBUTES_FILE}`)), "its bytes: the real tree's file's").toBe(bytesSha256(readFileSync(join(ROOT, ATTRIBUTES_FILE))));
		const eol = new Map(
			R.git('ls-files', '--eol', '--', CYCLE6, OPERATIONS_PAGE, ATTRIBUTES_FILE)
				.split('\n')
				.filter((l) => l !== '')
				.map((l) => [l.slice(l.indexOf('\t') + 1), l.split(/\s+/)[0]])
		);
		expect(Object.fromEntries(eol), 'the line endings git stored').toEqual({
			...Object.fromEntries(CUSTODY.map((c) => [`${CYCLE6}/${c.name}`, 'i/crlf'])),
			[`${CYCLE6}/README.md`]: 'i/lf',
			[OPERATIONS_PAGE]: 'i/lf',
			[ATTRIBUTES_FILE]: 'i/lf'
		});
		const pinned = new Map([...R.git('show', `HEAD:./${CYCLE6}/README.md`).matchAll(/^\| `([^`]+)` \|.*\| `([0-9a-f]{64})` \|$/gm)].map((m) => [m[1], m[2]]));
		expect(pinned.size, 'the README pins each custody file').toBe(CUSTODY.length);
		for (const c of CUSTODY) expect(bytesSha256(R.bytes('cat-file', 'blob', `HEAD:./${CYCLE6}/${c.name}`)), c.name).toBe(pinned.get(c.name));
		const register = JSON.parse(R.git('show', `HEAD:./${REGISTER_FILE}`)) as Register;
		expect(registerProblems(register, new Set(FIXTURE_RULES)), "S5's form").toEqual([]);
		expect(pinProblems(register.pinnedFolders, (p) => R.read(p)), "the pinned folder's test holds its words").toEqual([]);
		const census = JSON.parse(R.git('show', `HEAD:./${CENSUS_FILE}`)) as Census;
		const tracked = R.git('ls-files', '-z')
			.split('\0')
			.filter((p) => p !== '');
		expect(censusDrift(census, censusOf(FIXTURE_PROPERTIES, tracked)), 'the census is fresh').toEqual([]);
		expect(census.tsconfigs).toEqual(['tsconfig.json']);
		expect(core.ruleSetProblems(JSON.parse(R.git('show', `HEAD:./${RULES_FILE}`))), 'the rule set').toEqual([]);
	});

	it("§9 ATTRIBUTE BLOBS — before the attribute file the page's committed blob is LF and cycle-6's five custody blobs are CR LF, as the real tree's are, and the code commit that adds the file changes no blob of theirs (F:L908-910); from it on the baseline, which has no blob before the data commit adds it, is stored LF though written CR LF, and so is the page, while a lone CR is stored as it is and git shows it (F:L902-904), and a custody file added again keeps its CR LF bytes (F:L905-908)", () => {
		const R = jpwbRepo('attrblobs');
		const custody = CUSTODY.map((c) => `${CYCLE6}/${c.name}`);
		const eolOf = (rel: string): string => R.git('ls-files', '--eol', '--', rel).split(/\s+/).slice(0, 2).join(' ');
		const blobOf = (rev: string, rel: string): string => R.git('rev-parse', `${rev}:./${rel}`).trim();
		const first = R.git('rev-list', '--max-parents=0', 'HEAD').trim();
		const bytesAt = (rel: string): Buffer => R.bytes('cat-file', 'blob', `${first}:./${rel}`);
		const endings = (b: Buffer): string => (b.includes(13) ? (b.toString('latin1').replaceAll('\r\n', '').includes('\n') ? 'mixed' : 'CR LF') : 'LF');
		expect([endings(bytesAt(OPERATIONS_PAGE)), ...custody.map((p) => endings(bytesAt(p)))], "before the file: the page's blob LF, each custody blob CR LF").toEqual(['LF', ...custody.map(() => 'CR LF')]);
		expect(
			[OPERATIONS_PAGE, ...custody].filter((p) => blobOf('HEAD', p) !== blobOf(first, p)),
			'the code commit changes no blob of theirs'
		).toEqual([]);
		expect(R.tryGit('rev-parse', '--verify', '-q', `HEAD:./${BASELINE_FILE}`).status, "the baseline: no blob in HEAD's tree before the data commit adds it").toBe(1);
		R.write(BASELINE_FILE, '{\r\n "findings": []\r\n}\r\n');
		R.git('add', '--', BASELINE_FILE);
		expect([eolOf(BASELINE_FILE), R.git('show', `:./${BASELINE_FILE}`)], 'the baseline written CR LF, added: stored LF').toEqual(['i/lf w/crlf', '{\n "findings": []\n}\n']);
		R.write(OPERATIONS_PAGE, FIXTURE_PAGE.replaceAll('\n', '\r\n'));
		expect(R.git('status', '--porcelain', '--', OPERATIONS_PAGE), 'the page rewritten CR LF: git lists it').toBe(` M ${core.JPWB_PREFIX}${OPERATIONS_PAGE}\n`);
		R.git('add', '--', OPERATIONS_PAGE);
		expect([blobOf('', OPERATIONS_PAGE) === blobOf('HEAD', OPERATIONS_PAGE), R.git('status', '--porcelain', '--', OPERATIONS_PAGE)], "added: stored as HEAD's LF blob, so nothing is staged").toEqual([true, '']);
		const lone = FIXTURE_PAGE.replace('Prose the page keeps.', 'Prose the\rpage keeps.');
		R.write(OPERATIONS_PAGE, lone);
		R.git('add', '--', OPERATIONS_PAGE);
		expect([R.git('show', `:./${OPERATIONS_PAGE}`) === lone, R.git('status', '--porcelain', '--', OPERATIONS_PAGE)], 'a lone CR, added: stored as it is, and git shows it').toEqual([true, `M  ${core.JPWB_PREFIX}${OPERATIONS_PAGE}\n`]);
		for (const c of CUSTODY) R.write(`${CYCLE6}/${c.name}`, c.text);
		R.git('add', '--', CYCLE6);
		expect(custody.filter((p) => blobOf('', p) !== blobOf('HEAD', p)), 'each custody file written again and added: its CR LF blob kept').toEqual([]);
	});

	it("FIXTURE BASES — each test's repository is a copy of its own of one base (the build plan's §3, reusing a base): the same commits, another top, and what one copy commits is in no other copy and in no later one", () => {
		const one = jpwbRepo('isolate');
		const two = jpwbRepo('isolate');
		expect([one.top === two.top, one.head() === two.head()], 'two tops, one HEAD: the same commits').toEqual([false, true]);
		one.write('src/only-in-one.ts', 'export const one = 1;\n');
		const moved = one.commit('a commit in the first copy', ['src/only-in-one.ts']);
		expect([two.head() === moved, two.read('src/only-in-one.ts'), two.git('status', '--porcelain', '--untracked-files=all')], 'the second copy: as the base was').toEqual([false, undefined, '']);
		expect(jpwbRepo('isolate').head() === moved, 'a later copy: as the base was').toBe(false);
		const a = dataCommitted('isolate');
		a.R.write('src/a.ts', 'const x = 2;\n');
		a.R.commit('an edit in the first data copy', ['src/a.ts']);
		const b = dataCommitted('isolate');
		expect([a.R.top === b.R.top, b.R.head(), b.R.read('src/a.ts')], 'a later data copy: as its base was').toEqual([false, b.data, XY_SOURCE]);
	});

	it("FIXTURE CONFIG — the fixture's own git calls read none of the user's global or system configuration: each key they see comes from what they pin with -c or from the repository's own file, so that a user's key (rebase.backend=apply, which stops a rebase in rebase-apply) reaches no scenario; the tooling's own calls are not the fixture's (Design F reads git the same whatever the user's configuration holds, F:L897)", () => {
		const R = jpwbRepo('fixtureconfig');
		const origins = R.git('config', '--list', '--show-origin', '--name-only')
			.split('\n')
			.filter((l) => l !== '')
			.map((l) => l.slice(0, l.indexOf('\t')));
		expect(new Set(origins.map((o) => (o.endsWith('.git/config') ? "the repository's own file" : o))), "where each key the fixture's git sees comes from").toEqual(new Set(['command line:', "the repository's own file"]));
	});

	it("FIXTURE CONFIG HISTORY — this file's own git calls, the History fixture's and ENV-5's (ownGit), read none of the user's global or system configuration: each key they see comes from what they pin with -c or from the repository's own file, so that a user's key (core.hooksPath to a hook that refuses every commit, under which each History scenario was red) reaches none of them; the tooling's own calls are not theirs (F:L897)", () => {
		const h = new History();
		const origins = h
			.git('config', '--list', '--show-origin', '--name-only')
			.split('\n')
			.filter((l) => l !== '')
			.map((l) => l.slice(0, l.indexOf('\t')));
		expect(new Set(origins.map((o) => (o.endsWith('.git/config') ? "the repository's own file" : o))), "where each key the History fixture's git sees comes from").toEqual(new Set(['command line:', "the repository's own file"]));
	});

	it("§5.1 ONE COUNT — every path git lists counts, by its path from the JPWB root, but the baseline and the page only where their text, read as LF, in the index or the work tree, is not HEAD's; a status git cannot answer throws", () => {
		const R = jpwbRepo('count');
		const count = (): string[] => core.countUncommitted((args) => R.tryGit(...args), core.JPWB_PREFIX, (rel) => R.read(rel));
		const listed = (): string[] =>
			R.tryGit('status', '--porcelain', '-z', '--untracked-files=all', '--no-renames', '--', '.')
				.out.split('\0')
				.filter((e) => e !== '');
		R.write(BASELINE_FILE, '{\n "findings": []\n}\n');
		expect(listed(), 'a baseline HEAD does not hold').toEqual([`?? ${core.JPWB_PREFIX}${BASELINE_FILE}`]);
		expect(count(), 'a baseline HEAD does not hold: HEAD has no text of it').toEqual([BASELINE_FILE]);
		R.commit('a baseline', [BASELINE_FILE]);
		expect(count(), 'a clean tree').toEqual([]);

		for (const p of [OPERATIONS_PAGE, BASELINE_FILE]) R.write(p, (R.read(p) ?? '').replaceAll('\n', '\r\n'));
		expect(listed(), 'git lists both, their line endings rewritten').toEqual([` M ${core.JPWB_PREFIX}${OPERATIONS_PAGE}`, ` M ${core.JPWB_PREFIX}${BASELINE_FILE}`]);
		expect(count(), 'their line endings alone').toEqual([]);
		R.git('add', '--', OPERATIONS_PAGE, BASELINE_FILE);
		expect([listed(), count()], "added: the JPWB .gitattributes's first two lines store their CR LF pairs as LF, so git stages nothing (F:L902-903)").toEqual([[], []]);
		for (const p of [OPERATIONS_PAGE, BASELINE_FILE]) R.indexEntry('100644', R.hashObject(R.read(p) ?? ''), p);
		expect(listed(), 'their CR LF bytes staged as they are, past the attribute (update-index, as a tool can)').toEqual([`MM ${core.JPWB_PREFIX}${OPERATIONS_PAGE}`, `MM ${core.JPWB_PREFIX}${BASELINE_FILE}`]);
		expect(count(), 'their line endings alone, staged').toEqual([]);
		R.git('reset', '-q', '--hard');

		R.write(OPERATIONS_PAGE, FIXTURE_PAGE.replace('Prose the page keeps.', 'Prose the page keeps, staged.'));
		R.git('add', '--', OPERATIONS_PAGE);
		expect(count(), "a staged prose edit of the page: the index's text is not HEAD's").toEqual([OPERATIONS_PAGE]);
		R.git('reset', '-q', '--hard');

		R.write(OPERATIONS_PAGE, FIXTURE_PAGE.replace('Prose the page keeps.', 'Prose the page keeps, unstaged.'));
		expect(listed(), 'an unstaged prose edit').toEqual([` M ${core.JPWB_PREFIX}${OPERATIONS_PAGE}`]);
		expect(count(), "an unstaged prose edit of the page: the work tree's text is not HEAD's").toEqual([OPERATIONS_PAGE]);
		R.git('reset', '-q', '--hard');

		R.write(OPERATIONS_PAGE, FIXTURE_PAGE.replace('Prose the page keeps.', 'Prose the page keeps, staged.'));
		R.git('add', '--', OPERATIONS_PAGE);
		R.write(OPERATIONS_PAGE, FIXTURE_PAGE);
		expect(listed(), 'staged, then the work tree put back').toEqual([`MM ${core.JPWB_PREFIX}${OPERATIONS_PAGE}`]);
		expect(count(), "the work tree put back: the index's text alone is not HEAD's").toEqual([OPERATIONS_PAGE]);
		R.git('reset', '-q', '--hard');

		rmSync(join(R.root, OPERATIONS_PAGE));
		expect(listed(), 'the page deleted').toEqual([` D ${core.JPWB_PREFIX}${OPERATIONS_PAGE}`]);
		expect(count(), 'the page deleted: the work tree has no text of it').toEqual([OPERATIONS_PAGE]);
		R.git('reset', '-q', '--hard');

		R.git('rm', '-q', '--cached', '--', OPERATIONS_PAGE);
		expect(listed(), 'the page taken out of the index: git lists it deleted, and untracked').toEqual([`D  ${core.JPWB_PREFIX}${OPERATIONS_PAGE}`, `?? ${core.JPWB_PREFIX}${OPERATIONS_PAGE}`]);
		// git lists the page twice here: read as a set first, so that the index's half is judged on its own, then as it is,
		// since it is one uncommitted path.
		expect([...new Set(count())], 'the page taken out of the index: the index has no text of it').toEqual([OPERATIONS_PAGE]);
		expect(count(), 'git lists it twice, and it is one uncommitted path: counted once').toEqual([OPERATIONS_PAGE]);
		R.git('reset', '-q', '--hard');

		for (const p of [OPERATIONS_PAGE, BASELINE_FILE, 'tsconfig.json']) R.write(p, (R.read(p) ?? '').replaceAll('\n', '\r\n'));
		expect(listed(), 'git lists the three, their line endings rewritten').toEqual([
			` M ${core.JPWB_PREFIX}${OPERATIONS_PAGE}`,
			` M ${core.JPWB_PREFIX}tsconfig.json`,
			` M ${core.JPWB_PREFIX}${BASELINE_FILE}`
		]);
		expect(count(), 'their line endings alone: only the baseline and the page are exempt').toEqual(['tsconfig.json']);
		R.git('reset', '-q', '--hard');

		writeFileSync(join(R.top, 'outside.txt'), 'a file outside the JPWB root\n');
		expect(R.tryGit('status', '--porcelain', '-z', '--untracked-files=all', '--no-renames').out, 'git asked of the whole repository lists it').toContain('?? outside.txt');
		expect(count(), 'a file outside the JPWB root: git is asked of the JPWB root alone').toEqual([]);
		rmSync(join(R.top, 'outside.txt'));

		R.git('mv', '--', 'tsconfig.json', 'tsconfig2.json');
		expect(listed(), 'a staged rename, listed by its two paths').toEqual([`D  ${core.JPWB_PREFIX}tsconfig.json`, `A  ${core.JPWB_PREFIX}tsconfig2.json`]);
		expect(count(), 'a staged rename: both its paths count').toEqual(['tsconfig.json', 'tsconfig2.json']);
		R.git('reset', '-q', '--hard');

		R.write('tsconfig.json', '{ "compilerOptions": {} }\n');
		R.write('src/a.ts', 'export const a = 1;\n');
		expect(listed(), 'git lists a tracked change before an untracked file').toEqual([` M ${core.JPWB_PREFIX}tsconfig.json`, `?? ${core.JPWB_PREFIX}src/a.ts`]);
		expect(count(), 'each path once, in code-point order').toEqual(['src/a.ts', 'tsconfig.json']);
		R.git('reset', '-q', '--hard');
		rmSync(join(R.root, 'src', 'a.ts'));

		R.write('scripts/x.ts', 'export const x = 1;\n');
		expect(count(), 'an untracked file, by its path from the JPWB root').toEqual(['scripts/x.ts']);

		writeFileSync(join(R.top, '.git', 'index'), 'not an index');
		const said = R.tryGit('status', '--porcelain', '-z', '--untracked-files=all', '--no-renames', '--', '.');
		expect(said.err, "git's own words").toContain('fatal:');
		expect(count, 'never "0 paths", and it quotes git').toThrow(`the uncommitted paths cannot be counted: git status --porcelain -z --untracked-files=all --no-renames -- . exited 128: ${said.err}`);
	});

	it("RUNNERCRLF — the runner's record of its tree is the one count: the page and the baseline, each written again with CR LF line endings, their text unchanged, are not counted; a staged prose edit of the page is", () => {
		const R = jpwbRepo('runner');
		R.write(BASELINE_FILE, '{\n "findings": []\n}\n');
		const head = R.commit('a baseline', [BASELINE_FILE]);
		expect(cli.treeState(R.root), 'a clean tree').toEqual({ head, uncommitted: [] });
		for (const p of [OPERATIONS_PAGE, BASELINE_FILE]) {
			R.write(p, (R.read(p) ?? '').replaceAll('\n', '\r\n'));
			expect(R.git('status', '--porcelain', '--', p), `git lists ${p}`).toBe(` M ${core.JPWB_PREFIX}${p}\n`);
			expect(cli.treeState(R.root), `${p} written again with CR LF`).toEqual({ head, uncommitted: [] });
			R.git('reset', '-q', '--hard');
		}
		R.write(OPERATIONS_PAGE, FIXTURE_PAGE.replace('Prose the page keeps.', 'Prose the page keeps, staged.'));
		R.git('add', '--', OPERATIONS_PAGE);
		expect(cli.treeState(R.root), 'a staged prose edit of the page').toEqual({ head, uncommitted: [OPERATIONS_PAGE] });
	});

	it("F-R5-3 RUN TREE AT EACH WRITE — run.json's tree is the one count at each write, never the first write's kept: a Run over a clean committed root writes running, then a file is staged and the run writes complete; run.json's tree is then the count at that write, the staged file named (Design F §5.2, F:L330-331, F:L133)", () => {
		const R = jpwbRepo('runtreewrites');
		R.write('src/a.ts', 'export const a = 1;\n');
		R.commit('code', ['src/a.ts']);
		const censusText = R.read(CENSUS_FILE) ?? '';
		const rulesText = R.read(RULES_FILE) ?? '';
		const census = core.parseCensus(censusText);
		const ruleSet = core.parseRuleSet(rulesText);
		const record = { engine: { ...ENGINE }, ruleSet: { file: RULES_FILE, sha256: core.textSha256(rulesText) }, census: { file: CENSUS_FILE, sha256: core.textSha256(censusText) } };
		const plan = { root: R.root, pins: {}, ruleSet, census, files: [...census.files], record, earlier: undefined };
		const dir = scratchPath('runtreewrites-out');
		mkdirSync(dir, { recursive: true });
		const run = new cli.Run({ out: dir, all: true, files: undefined, resume: false, rules: join(R.root, RULES_FILE), maxWaitMs: 4_000 }, plan as never);
		const head = R.head();
		const treeOf = (): unknown => (JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8')) as { tree: unknown }).tree;
		run.write('running');
		expect(treeOf(), 'the first write: a clean tree').toEqual({ head, uncommitted: [] });
		R.write('src/late.ts', 'export const late = 1;\n');
		R.git('add', '--', 'src/late.ts');
		run.write('complete');
		expect(treeOf(), 'the last write: the one count at it, the staged file named').toEqual({ head, uncommitted: ['src/late.ts'] });
	});

	it("ENV-5 runner — the runner asks git in git's environment for the tooling: handed GIT_INDEX_FILE, pointing at a missing file, and GIT_ICASE_PATHSPECS=1, it still records a clean tree as clean", () => {
		const R = jpwbRepo('runnerenv');
		const head = R.head();
		const handed = { GIT_INDEX_FILE: join(layoutScratch, 'no-such-index'), GIT_ICASE_PATHSPECS: '1' };
		const was = Object.fromEntries(Object.keys(handed).map((k) => [k, process.env[k]]));
		Object.assign(process.env, handed);
		try {
			const plain = ownGit(['-C', R.root, '--no-optional-locks', 'status', '--porcelain', '--untracked-files=all', '--', '.'], handed);
			expect(plain.stdout, 'git run plainly reads the index the variable names').toContain(`D  ${core.JPWB_PREFIX}${OPERATIONS_PAGE}`);
			expect(cli.treeState(R.root), 'the runner').toEqual({ head, uncommitted: [] });
		} finally {
			for (const [k, v] of Object.entries(was)) {
				if (v === undefined) delete process.env[k];
				else process.env[k] = v;
			}
		}
		expect(existsSync(handed.GIT_INDEX_FILE), 'no index was written where the variable pointed').toBe(false);
	});

	it('§6 WRAPPERS — gitStatus gives the status with the output and never throws, gitOut throws on any exit but 0, gitBytes reads bytes for its stdin, and each asks git with --no-replace-objects', () => {
		const R = jpwbRepo('wrappers');
		const unknown = `${'0123456789abcdef'.repeat(2)}01234567`;
		expect(noThrow('check-ignore exiting 1: gitStatus throws nothing', () => gitStatus(R.root, ['check-ignore', '--', 'src/a.ts'])), 'none is ignored').toMatchObject({ status: 1, out: '' });
		expect(gitStatus(R.root, ['check-ignore', '--', '.sonar-remediation/x']), 'one is').toMatchObject({ status: 0, out: '.sonar-remediation/x\n' });
		const missing = noThrow('cat-file -e exiting 128: gitStatus throws nothing', () => gitStatus(R.root, ['cat-file', '-e', `${unknown}^{commit}`]));
		expect(missing.status, 'a commit this clone does not hold').toBe(128);
		expect(missing.err).toContain('Not a valid object name');
		expect(() => gitOut(R.root, ['cat-file', '-e', `${unknown}^{commit}`])).toThrow(`git cat-file -e ${unknown}^{commit} failed in ${R.root}`);

		const original = R.hashObject('the original\n');
		const replacement = R.hashObject('its replacement\n');
		R.git('replace', original, replacement);
		expect(R.git('cat-file', '-p', original), 'git, asked plainly, reads the replacement').toBe('its replacement\n');
		expect(gitOut(R.root, ['cat-file', '-p', original]), 'gitOut').toBe('the original\n');
		expect(gitStatus(R.root, ['cat-file', '-p', original]).out, 'gitStatus').toBe('the original\n');
		const batch = gitBytes(R.root, ['cat-file', '--batch'], `${original}\n`);
		expect(Buffer.isBuffer(batch), 'bytes').toBe(true);
		expect(batch.toString('utf8'), 'gitBytes').toBe(`${original} blob 13\nthe original\n\n`);

		const port = gitPort(R.root);
		expect(port.root).toBe(R.root);
		expect(port.out(['cat-file', '-p', original]), "the port's out").toBe('the original\n');
		expect(noThrow("check-ignore exiting 1: the port's status throws nothing", () => port.status(['check-ignore', '--', 'src/a.ts'])).status, "the port's status").toBe(1);
		expect(port.bytes(['cat-file', '--batch'], Buffer.from(`${original}\n`)).equals(batch), "the port's bytes").toBe(true);
		expect(port.readWorkTree(OPERATIONS_PAGE), 'the work tree, as text').toBe(FIXTURE_PAGE);
		expect(port.readWorkTree('src/none.ts'), 'no such file').toBeUndefined();
	});

	it('§6 ANSWERING ONCE — in one reading, each question goes to git once, by its wrapper, its arguments and its input, and a failure is not asked again; the work tree is read each time', () => {
		const asked: string[] = [];
		const ask = (what: string): number => asked.push(what);
		const port: GitPort = {
			root: 'r',
			out: (args) => {
				const n = ask(`out ${args.join(' ')}`);
				if (args[0] === 'fail') throw new Error('git fail failed');
				return `out ${n}`;
			},
			status: (args, input): GitAnswer => ({ status: 0, out: `status ${ask(`status ${args.join(' ')} <${input ?? ''}>`)}`, err: '' }),
			bytes: (args, input) => Buffer.from(`bytes ${ask(`bytes ${args.join(' ')} <${Buffer.from(input ?? '').toString('utf8')}>`)}`),
			readWorkTree: (rel) => `text ${ask(`read ${rel}`)}`
		};
		const once = answeringOnce(port);
		expect(once.root).toBe('r');
		expect([once.out(['rev-parse', 'HEAD']), once.out(['rev-parse', 'HEAD']), once.out(['rev-parse', 'HEAD^'])]).toEqual(['out 1', 'out 1', 'out 2']);
		const statuses = [once.status(['check-ignore', '--stdin'], 'a\n'), once.status(['check-ignore', '--stdin'], 'a\n'), once.status(['check-ignore', '--stdin'], 'b\n')];
		expect(statuses.map((a) => a.out)).toEqual(['status 3', 'status 3', 'status 4']);
		expect([once.bytes(['cat-file', '--batch'], 'x\n'), once.bytes(['cat-file', '--batch'], Buffer.from('x\n'))].map(String), 'the same bytes in').toEqual(['bytes 5', 'bytes 5']);
		expect(() => once.out(['fail'])).toThrow('git fail failed');
		expect(() => once.out(['fail']), 'the failure again, from the first asking').toThrow('git fail failed');
		expect([once.readWorkTree('a.ts'), once.readWorkTree('a.ts')], 'the work tree is no question to git').toEqual(['text 7', 'text 8']);
		expect(asked).toEqual(['out rev-parse HEAD', 'out rev-parse HEAD^', 'status check-ignore --stdin <a\n>', 'status check-ignore --stdin <b\n>', 'bytes cat-file --batch <x\n>', 'out fail', 'read a.ts', 'read a.ts']);
	});

	it("§9 SCOPE HASH — baseline.ts's scope-settings hash, and its baseline's and page's paths, are runner-core's, one definition the runner and the sweep share", () => {
		expect(scopeSettingsHash, 'one function').toBe(core.scopeSettingsHash);
		expect(BASELINE_FILE).toBe(core.BASELINE_FILE);
		expect(OPERATIONS_PAGE).toBe(core.OPERATIONS_PAGE);
	});

	it("§9 ONE BRIDGE — runner-core.cjs reaches the TypeScript tooling through baseline.ts's `core` alone, typed by the runner's own JSDoc: no other script under scripts/ names it in its code, so none loads it by hand, by whatever path or form, to cast it to a shape of its own (the sweep's engine and the monthly step's engine check among them), and none takes a type from it past baseline.ts's re-export, or casts baseline.ts's `core`, or a member of it, to a shape of its own; and no TypeScript file beside it (runner-core.cts or runner-core.d.cts) types it in place of its JSDoc", () => {
		const scripts = (dir: string): string[] =>
			readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => {
				const rel = `${dir}/${e.name}`;
				if (e.isDirectory()) return e.name === 'node_modules' ? [] : scripts(rel);
				return /\.(?:[cm]?ts|tsx)$/.test(rel) ? [rel] : [];
			});
		// Every string of a script's code, as TypeScript parses it, a template's parts among them; a comment holds none. A
		// load by a path built from parts, held in a constant or written as a template names the module as surely as a call
		// with its path does, and so does an import of its types.
		// One string of a script's code is not a load: a mutation ledger entry's `file`, the path of the module the mutants
		// runner patches as text and never loads (S1b's V-1 entries name runner-core.cjs so; S4, after merging the main line
		// that holds S1b). Only that property, and only in the ledger: its other strings, and a `file` in any other script,
		// still count (the two cases after the real tree's).
		const LEDGER = 'scripts/mutants/ledger.ts';
		const namingIn = (rel: string, text: string): string[] => {
			if (!text.includes('runner-core')) return [];
			const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, rel.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
			const lines = new Map<number, string>();
			const ledgerTarget = (n: ts.Node): boolean =>
				rel === LEDGER && ts.isPropertyAssignment(n.parent) && n.parent.initializer === n && ts.isIdentifier(n.parent.name) && n.parent.name.text === 'file';
			const visit = (n: ts.Node): void => {
				if ((ts.isStringLiteralLike(n) || ts.isTemplateLiteralToken(n)) && n.text.includes('runner-core') && !ledgerTarget(n)) {
					const at = n.getStart(sf);
					const { line, character } = sf.getLineAndCharacterOfPosition(at);
					lines.set(line, `${rel}: ${text.slice(at - character, sf.getLineEndOfPosition(at)).trim()}`);
				}
				ts.forEachChild(n, visit);
			};
			visit(sf);
			return [...lines.values()];
		};
		const naming = (rel: string): string[] => namingIn(rel, read(rel));
		const files = scripts('scripts');
		expect(files.flatMap(naming), "each line of a script's code that names runner-core, by its file: baseline.ts's typed bridge, and the one type it re-exports").toEqual([
			"scripts/sonar/baseline.ts: export const core = createRequire(import.meta.url)('./runner-core.cjs') as typeof import('./runner-core.cjs');",
			"scripts/sonar/baseline.ts: export type NotAnalysedKind = import('./runner-core.cjs').NotAnalysedKind;"
		]);
		// The ledger's exception, held to its form: there an entry's `file` is passed and its `find` is not; in any other
		// script both count.
		const entry = `export const L = [
	{
		file: 'scripts/sonar/runner-core.cjs',
		find: "require('./runner-core.cjs')"
	}
];
`;
		expect(namingIn(LEDGER, entry), "the ledger: an entry's find, never its file").toEqual([`${LEDGER}: find: "require('./runner-core.cjs')"`]);
		expect(namingIn('scripts/other.ts', entry), 'another script: its file and its find').toEqual([
			"scripts/other.ts: file: 'scripts/sonar/runner-core.cjs',",
			`scripts/other.ts: find: "require('./runner-core.cjs')"`
		]);
		// A cast of the bridge itself, or of a member of it, gives a script a shape of its own as surely as a cast of a load
		// does: each `as` or angle-bracket assertion whose operand is the name a script imports baseline.ts's `core` by (or
		// `core` of its namespace import of baseline.ts), or a member of it. A cast of what a member returns is not one.
		const recasting = (rel: string): string[] => {
			const text = read(rel);
			if (rel === 'scripts/sonar/baseline.ts' || !/from\s+['"][^'"]*baseline\.js['"]/.test(text)) return [];
			const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.Latest, true, rel.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
			const named = new Set<string>();
			const spaces = new Set<string>();
			for (const s of sf.statements) {
				if (!ts.isImportDeclaration(s) || !ts.isStringLiteral(s.moduleSpecifier) || !/(?:^|\/)baseline\.js$/.test(s.moduleSpecifier.text)) continue;
				const b = s.importClause?.namedBindings;
				if (b !== undefined && ts.isNamespaceImport(b)) spaces.add(b.name.text);
				if (b !== undefined && ts.isNamedImports(b)) for (const e of b.elements) if ((e.propertyName ?? e.name).text === 'core') named.add(e.name.text);
			}
			const isBridge = (x: ts.Expression): boolean => {
				if (ts.isParenthesizedExpression(x) || ts.isAsExpression(x) || ts.isTypeAssertionExpression(x) || ts.isNonNullExpression(x)) return isBridge(x.expression);
				if (ts.isPropertyAccessExpression(x)) return (ts.isIdentifier(x.expression) && spaces.has(x.expression.text) && x.name.text === 'core') || isBridge(x.expression);
				if (ts.isElementAccessExpression(x)) return isBridge(x.expression);
				return ts.isIdentifier(x) && named.has(x.text);
			};
			const lines = new Map<number, string>();
			const visit = (n: ts.Node): void => {
				if ((ts.isAsExpression(n) || ts.isTypeAssertionExpression(n)) && isBridge(n.expression)) {
					const at = n.getStart(sf);
					const { line, character } = sf.getLineAndCharacterOfPosition(at);
					lines.set(line, `${rel}: ${text.slice(at - character, sf.getLineEndOfPosition(at)).trim()}`);
				}
				ts.forEachChild(n, visit);
			};
			visit(sf);
			return [...lines.values()];
		};
		expect(files.flatMap(recasting), "each line of a script's code that casts baseline.ts's core, or a member of it, by its file: none").toEqual([]);
		// A TypeScript file beside the runner's core would type the bridge in place of its JSDoc: under the base's NodeNext,
		// TypeScript reads `./runner-core.cjs` as runner-core.cts or runner-core.d.cts before the JavaScript (runner-core.d.ts
		// it does not read), so neither may be there.
		const shadowing = /^runner-core\.(?:d\.)?cts$/;
		expect(['runner-core.cts', 'runner-core.d.cts', 'runner-core.d.ts', 'runner-core.cjs'].map((n) => shadowing.test(n)), 'the two names TypeScript would read in its place').toEqual([true, true, false, false]);
		expect(readdirSync(join(ROOT, 'scripts/sonar')).filter((n) => shadowing.test(n)), 'each file beside runner-core.cjs that would type it in place of its JSDoc: none').toEqual([]);
	});
});

// ── The record schema, and the history's pure parts (S4; Design F §3, §4, §5.2, §6.6) ─────────────────────────────

describe("the record schema, and the history's pure parts: the held count, F-16's selection, PROPER, WHOLE, KEPT, the baseline's one form and the page's region (S4; Design F §3, §4, §5.2, §6.6)", () => {
	it("§3 WORKED — Design F's three worked examples as held counts (SW-1, EVD-1, B5-1): each identity held at the LEAST found plus kept over every proper version, less N*, the sum of `named` over each distinct expired item, told from another by its whole pin and taken at its largest `named`", () => {
		const START = '2026-11-18T09:00:00.000Z';
		// SW-1 (F:L177-179): BASE-001 holds `let w = 0;` once, in p.ts, pinned by EXC-001.
		const base = sweepRecord('first', START, { found: foundW('src/p.ts') });
		expect(heldOver([base]), 'SW-1: BASE-001 holds it once').toEqual({ [W]: 1 });
		const copied = sweepRecord('write', '2026-11-25T09:00:00.000Z', { found: foundW('src/p.ts', 'src/q.ts') });
		expect(heldOver([base, copied]), 'SW-1: a copy in q.ts; the next sweep finds 2 and holds 1, so 1 is new').toEqual({ [W]: 1 });
		const ended = sweepRecord('write', '2026-12-18T09:00:00.000Z', { found: foundW('src/p.ts', 'src/q.ts'), expired: [pinOfW('EXC-001', 'src/p.ts', 'REG-D-900', '2026-12-01')] });
		expect(nStar([base, copied, ended]), "SW-1: EXC-001's term ends, and the sweep after lists it: N* is 1").toEqual(new Map([[W, 1]]));
		expect(heldOver([base, copied, ended]), "SW-1: the least is BASE-001's 1, and 1 - 1 = 0: held 0, and both are new").toEqual({});

		// EVD-1 (F:L180-184), which broke version 4's CAP.
		const evd = sweepRecord('first', START, { found: foundW('src/p.ts', 'src/r.ts', 'src/s.ts') });
		expect(heldOver([evd]), 'EVD-1: p.ts and s.ts pinned, and r.ts holds the same line, unpinned: held 3').toEqual({ [W]: 3 });
		const exc1 = pinOfW('EXC-001', 'src/p.ts', 'REG-D-900', '2026-12-01');
		const fixed = sweepRecord('write', '2026-12-18T09:00:00.000Z', { found: foundW('src/p.ts', 'src/s.ts'), expired: [exc1] });
		expect(heldOver([evd, fixed]), "EVD-1: r.ts fixed; the 12-18 sweep finds 2 and expires EXC-001: min(3, 2) - 1 = 1, s.ts's").toEqual({ [W]: 1 });
		const reverted = sweepRecord('write', '2027-02-18T09:00:00.000Z', {
			found: foundW('src/p.ts', 'src/r.ts', 'src/s.ts'),
			expired: [exc1, pinOfW('EXC-002', 'src/s.ts', 'REG-D-901', '2027-02-01')]
		});
		expect(nStar([evd, fixed, reverted]), "EVD-1: EXC-001's item, listed again, counts once: N* is 2").toEqual(new Map([[W, 2]]));
		expect(heldOver([evd, fixed, reverted]), 'EVD-1: the fix reverted; the 02-18 sweep finds 3 and expires EXC-002 too: min(3, 2, 3) - 2 = 0, where version 4 gave 1').toEqual({});

		// B5-1 (F:L186-190).
		const b = sweepRecord('first', START, { found: foundW('src/p.ts', 'src/r.ts', 'src/s.ts') });
		expect(heldOver([b]), "B5-1: p.ts, s.ts and r.ts hold the line, EXC-001 pinning p.ts's: held 3").toEqual({ [W]: 3 });
		const passed = sweepRecord('write', '2026-12-18T09:00:00.000Z', { found: foundW('src/p.ts', 'src/r.ts', 'src/s.ts'), expired: [exc1] });
		expect(heldOver([b, passed]), 'B5-1: the 12-18 sweep expires EXC-001: held 2').toEqual({ [W]: 2 });
		const repinned = (entry: string): SweepRecord =>
			sweepRecord('write', '2027-03-18T09:00:00.000Z', { found: foundW('src/p.ts', 'src/r.ts', 'src/s.ts'), expired: [pinOfW(entry, 'src/s.ts', 'REG-D-901', '2027-03-01')] });
		expect(heldOver([b, passed, repinned('EXC-002')]), "B5-1: EXC-001 removed, EXC-002 pins s.ts's line until 2027-03-01, and the 03-18 sweep expires it: held 1, r.ts's").toEqual({ [W]: 1 });
		expect(heldOver([b, passed, repinned('EXC-001')]), 'B5-1: had the id EXC-001 been let through again, its item still differs by path, ruling and expiry: held 1 too').toEqual({ [W]: 1 });

		// N*: each item at the LARGEST `named` any version gives it (F:L170-171).
		const two = sweepRecord('write', '2026-12-18T09:00:00.000Z', { found: foundW('src/p.ts', 'src/r.ts', 'src/s.ts'), expired: [pinOfW('EXC-001', 'src/p.ts', 'REG-D-900', '2026-12-01', 2)] });
		const lowered = sweepRecord('write', '2027-01-18T09:00:00.000Z', { found: foundW('src/p.ts', 'src/r.ts', 'src/s.ts'), expired: [exc1] });
		expect(nStar([b, two, lowered]), 'an item listed again naming fewer counts at its largest named').toEqual(new Map([[W, 2]]));
		expect(heldOver([b, two, lowered]), 'so 3 - 2 = 1').toEqual({ [W]: 1 });
	});

	it("F-C-1 ITEM BY CODE AND BY RULE — an expired item is told from another by its whole pin, its code and its rule among it: two lines each pin a line of p.ts under EXC-001, one ruling and one expiry (limit 14's coincidence), one `let w = 0;`, the other `let v = 9;`, and each line's sweep lists its own item: N* is 1 for each identity, each held 0; and one line flagged under two rules, each so pinned, the same (Design F §3, F:L212-213, F:L167-168, F:L958-959)", () => {
		const START = '2026-11-18T09:00:00.000Z';
		const AFTER = '2026-12-18T09:00:00.000Z';
		/** `let w = 0;`'s code, as W keys it. */
		const W_CODE = 'letw=0;';
		const passedW = pinOfW('EXC-001', 'src/p.ts', 'REG-D-900', '2026-12-01');
		const V_CODE = 'letv=9;';
		const V = `S1 ${V_CODE}`;
		const byCode = [...foundW('src/p.ts'), { rule: 'S1', code: V_CODE, at: [{ path: 'src/p.ts', line: 2, key: 'typescript:S1' }] }];
		const codeBase = sweepRecord('first', START, { found: byCode });
		const onW = sweepRecord('write', AFTER, { found: byCode, expired: [passedW] });
		const onV = sweepRecord('write', AFTER, { found: byCode, expired: [{ ...passedW, code: V_CODE }] });
		expect([heldOver([codeBase]), nStar([codeBase, onW, onV]), heldOver([codeBase, onW, onV])], 'two items told apart by their code alone: N* 1 for each, each held 0').toEqual([
			{ [W]: 1, [V]: 1 },
			new Map([
				[W, 1],
				[V, 1]
			]),
			{}
		]);
		const S2W = `S2 ${W_CODE}`;
		const byRule = [...foundW('src/p.ts'), { rule: 'S2', code: W_CODE, at: [{ path: 'src/p.ts', line: 1, key: 'typescript:S2' }] }];
		const ruleBase = sweepRecord('first', START, { found: byRule });
		const onS1 = sweepRecord('write', AFTER, { found: byRule, expired: [passedW] });
		const onS2 = sweepRecord('write', AFTER, { found: byRule, expired: [{ ...passedW, key: 'typescript:S2' }] });
		expect([heldOver([ruleBase]), nStar([ruleBase, onS1, onS2]), heldOver([ruleBase, onS1, onS2])], 'two items told apart by their rule alone: N* 1 for each, each held 0').toEqual([
			{ [W]: 1, [S2W]: 1 },
			new Map([
				[W, 1],
				[S2W, 1]
			]),
			{}
		]);
	});

	it("F-16 SELECTION — found holds every finding of a file the analyzer analysed; of a file the JS/TS analyzer took none of (bridgeTookNone), another sensor's, which read it, and none of its JavaScript or TypeScript rules; of a file the server dropped (noFile) or did not index (notIndexed), none; one entry per identity, by (rule, code), its places by (path, line, key)", () => {
		const secret = (line: number): RunFinding => runFinding('secrets:S6290', line, 'const key = "k1";');
		const results: RunResults = {
			'src/b.js': analysedResult(runFinding('javascript:S1', 7, 'const a=1;')),
			'src/a.ts': analysedResult(runFinding('typescript:S1', 2, '\tconst a = 1;'), runFinding('typescript:S1', 1, 'const a = 1;')),
			'src/big.ts': unanalysedResult('bridgeTookNone', secret(3), runFinding('typescript:S2', 4, 'let b;'), runFinding('javascript:S2', 5, 'let b;')),
			'src/huge.ts': unanalysedResult('noFile', secret(1)),
			'src/x.d.ts': unanalysedResult('notIndexed', secret(1))
		};
		expect(foundOf(results)).toEqual([
			{
				rule: 'S1',
				code: 'consta=1;',
				at: [
					{ path: 'src/a.ts', line: 1, key: 'typescript:S1' },
					{ path: 'src/a.ts', line: 2, key: 'typescript:S1' },
					{ path: 'src/b.js', line: 7, key: 'javascript:S1' }
				]
			},
			{ rule: 'S6290', code: 'constkey="k1";', at: [{ path: 'src/big.ts', line: 3, key: 'secrets:S6290' }] }
		]);
		expect(countedByF16(results['src/a.ts']!, 'typescript:S1'), 'a file the analyzer analysed').toBe(true);
		expect(countedByF16(results['src/big.ts']!, 'secrets:S6290'), 'bridgeTookNone: the text-and-secrets sensor read it').toBe(true);
		expect(countedByF16(results['src/big.ts']!, 'typescript:S2'), 'bridgeTookNone: the JS/TS analyzer did not').toBe(false);
		expect(countedByF16(results['src/big.ts']!, 'javascript:S2'), 'bridgeTookNone: nor for JavaScript').toBe(false);
		expect(countedByF16(results['src/huge.ts']!, 'secrets:S6290'), 'noFile: no sensor read it').toBe(false);
		expect(countedByF16(results['src/x.d.ts']!, 'secrets:S6290'), 'notIndexed: no sensor read it').toBe(false);
	});

	it("§3 PROPER — a version is proper only when it parses as schema /1 and each limb holds: its folder its date and commit, its date its startedAt's UTC day, its kind, each found identity once and with a finding, each kept (path, identity) once with whole counts and its code without white space, each expired item whole, once by its whole pin, its named at least 1 and its code without white space, a first record keeping and expiring nothing, and every path field a repository path", () => {
		const good = sweepRecord('write', '2026-12-18T12:00:00.000Z', {
			commit: `abcdef12${'3'.repeat(32)}`,
			previous: 'sweep-2026-11-18-aaaaaaaa',
			notAnalysed: [{ path: 'src/big.ts', kind: 'bridgeTookNone' }],
			found: [{ rule: 'S1', code: 'constx=1;', at: [{ path: 'src/routes/(app)/home/a.ts', line: 1, key: 'typescript:S1' }] }],
			kept: [{ path: 'src/big.ts', key: 'typescript:S2', code: 'consty=2;', count: 2, perLine: 1 }],
			expired: [{ entry: 'EXC-001', ruling: 'REG-D-900', path: 'src/p.ts', key: 'typescript:S7', code: 'letw=0;', expiry: '2026-12-01', named: 1 }],
			expiredMarked: [{ entry: 'EXC-002', path: 'src/q.ts', sites: 1 }]
		});
		const folder = 'sweep-2026-12-18-abcdef12';
		const reason = (change: (r: Record<string, any>) => void, at = folder): string | undefined => {
			const r = copy(good) as unknown as Record<string, any>;
			change(r);
			return improperReason(r, at);
		};
		expect(improperReason(good, folder), 'every limb holds').toBeUndefined();
		expect(improperReason(undefined, folder), 'it parses: not UTF-8 read strictly, or not JSON').toBe('it does not parse');
		expect(improperReason([good], folder), 'it parses: a JSON object').toBe('it is not a JSON object');
		expect(reason((r) => { r.schema = 'jpwb-sonar-sweep/2'; }), 'a schema of the family this reader does not know').toBe(UNKNOWN_SCHEMA);
		expect(reason((r) => { r.schema = RUN_SCHEMA; }), 'another schema').toBe(`its schema is "${RUN_SCHEMA}", not ${SWEEP_SCHEMA}`);
		expect(reason((r) => { r.found[0].at[0].line = '1'; }), "its fields of schema /1's form: a place's line").toBe("its found[].at[].line is not of schema /1's form");
		expect(reason((r) => { r.found = {}; }), "its fields of schema /1's form: a list").toBe("its found is not of schema /1's form");
		const NOT_A_COMMIT = (commit: string): string => `its commit ${JSON.stringify(commit)} is not 40 lower-case hex digits, as git writes a commit's id`;
		expect(reason((r) => { r.commit = 'ZZZZZZZZ-not-a-commit'; }, 'sweep-2026-12-18-ZZZZZZZZ'), "the commit: 40 hex digits (F:L110), though the folder its date and commit name holds it").toBe(NOT_A_COMMIT('ZZZZZZZZ-not-a-commit'));
		expect(reason((r) => { r.commit = good.commit.toUpperCase(); }, 'sweep-2026-12-18-ABCDEF12'), 'the commit: lower case, as git writes it and as RECORD_FOLDER reads its first 8').toBe(NOT_A_COMMIT(good.commit.toUpperCase()));
		expect(reason((r) => { r.commit = good.commit.slice(0, 39); }), 'the commit: 39 hex digits').toBe(NOT_A_COMMIT(good.commit.slice(0, 39)));
		expect(improperReason(good, 'sweep-2026-12-18-abcdef13'), 'the folder name: its commit').toBe('its folder is sweep-2026-12-18-abcdef13; its date and commit name it sweep-2026-12-18-abcdef12');
		expect(improperReason(good, 'sweep-2026-12-19-abcdef12'), 'the folder name: its date').toBe('its folder is sweep-2026-12-19-abcdef12; its date and commit name it sweep-2026-12-18-abcdef12');
		expect(reason((r) => { r.startedAt = '2026-12-17T23:59:59.999Z'; }), "the date: its startedAt's UTC day").toBe('its date 2026-12-18 is not the UTC day of its startedAt, 2026-12-17');
		expect(reason((r) => { r.startedAt = '2026-12-18T01:00:00+02:00'; }), 'the date: an offset is read as the UTC day it gives').toBe('its date 2026-12-18 is not the UTC day of its startedAt, 2026-12-17');
		expect(reason((r) => { r.startedAt = '2026-12-17T23:00:00-02:00'; }), 'the date: an offset whose UTC day is the date').toBeUndefined();
		expect(reason((r) => { r.startedAt = '2026-12-18'; }), 'the date: a startedAt that is no instant').toBe('its startedAt is not an instant');
		const notInstants: [string, string][] = [
			['2026-12-18T24:00:00.000Z', "an hour of 24 (ECMAScript's T24:00, the next day's midnight)"],
			['2026-12-18T12:60:00.000Z', 'minutes of 60'],
			['2026-12-18T12:00:60.000Z', 'seconds of 60'],
			['2026-12-18T12:00:00.5Z', 'one digit of milliseconds'],
			['2026-12-18T12:00:00.0000Z', 'four digits of milliseconds'],
			['2026-12-18T12:00:00.000+24:00', "an offset's hour of 24"],
			['2026-12-18T12:00:00.000+02:60', "an offset's minutes of 60"],
			['2026-12-18T12:00:00.000', "a time with no zone, which Date.parse reads in the machine's own,"],
			['2026-12-18 12:00:00.000Z', 'a space for the T'],
			['+002026-12-18T12:00:00.000Z', 'a year of six digits and a sign'],
			['2026-12-18T12:00Z', "a time without seconds (ECMAScript's THH:mm)"],
			['2026-12-18T12:00:00.000+0200', 'an offset without its colon'],
			['2026-12-18t12:00:00.000Z', 'a lower-case t'],
			['2026-12-18T12:00:00.000z', 'a lower-case z'],
			['2026-12-18T12:00:00.000Z ', 'a space after it'],
			['2026-1-18T12:00:00.000Z', 'a month of one digit'],
			['2026-12-8T12:00:00.000Z', 'a day of one digit'],
			['2026/12-18T12:00:00.000Z', 'a slash for the hyphen after the year'],
			['2026-12/18T12:00:00.000Z', 'a slash for the hyphen after the month'],
			['2026-12-18T12.00:00.000Z', 'a full stop for the colon after the hour'],
			['2026-12-18T12:00.00.000Z', 'a full stop for the colon after the minutes'],
			['2026-12-18T12:00:00,000Z', 'a decimal comma for the full stop'],
			['2026-12-18T12:00:00.000\u221202:00', "a minus sign (U+2212) for the offset's sign"]
		];
		for (const [startedAt, what] of notInstants) {
			expect(instantOf(startedAt), `instantOf: ${what} is no instant (Q8)`).toBeUndefined();
			expect(improperReason({ ...good, startedAt }, folder), `the date: ${what} is no instant (Q8)`).toBe('its startedAt is not an instant');
		}
		expect(improperReason({ ...good, date: '2026-03-02', startedAt: '2026-02-30T12:00:00.000Z' }, 'sweep-2026-03-02-abcdef12'), 'the date: a day its month lacks is no instant, though Date.parse reads 30 February as 2 March (Q8)').toBe('its startedAt is not an instant');
		expect(improperReason({ ...good, date: '0099-12-18', startedAt: '0099-12-18T12:00:00.000Z' }, 'sweep-0099-12-18-abcdef12'), 'the date: a year below 100 is read as written, as Date.parse reads it (Q8)').toBeUndefined();
		expect(reason((r) => { r.kind = 'fit'; }), 'the kind').toBe('its kind "fit" is neither first nor write');
		expect(reason((r) => { r.found.push(copy(r.found[0])); }), 'a found identity twice').toBe('found: S1 `constx=1;` is listed twice');
		expect(reason((r) => { r.found[0].at = []; }), 'a found identity with no finding').toBe('found: S1 `constx=1;` holds no finding');
		expect(reason((r) => { r.kept.push(copy(r.kept[0])); }), 'a kept (path, identity) twice').toBe('kept: src/big.ts holds S2 `consty=2;` twice');
		expect(reason((r) => { r.kept.push({ ...r.kept[0], key: 'javascript:S2' }); }), "kept twice by identity: the key's language prefix tells no two apart (E5-7)").toBe('kept: src/big.ts holds S2 `consty=2;` twice');
		expect(reason((r) => { r.kept[0].count = 0; }), 'a kept count below 1').toBe("kept: src/big.ts's typescript:S2 `consty=2;`: its count and perLine must be whole numbers of at least 1");
		expect(reason((r) => { r.kept[0].count = 1.5; }), 'a kept count not whole').toBe("kept: src/big.ts's typescript:S2 `consty=2;`: its count and perLine must be whole numbers of at least 1");
		expect(reason((r) => { r.kept[0].perLine = 0; }), 'a kept perLine below 1').toBe("kept: src/big.ts's typescript:S2 `consty=2;`: its count and perLine must be whole numbers of at least 1");
		expect(reason((r) => { r.kept[0].code = 'const y = 2;'; }), "a kept entry's code with white space").toBe("kept: src/big.ts's typescript:S2 code `const y = 2;` holds white space");
		expect(reason((r) => { delete r.expired[0].ruling; }), 'an expired item without its ruling').toBe('expired: an item lacks its entry, ruling, path, key, code or expiry');
		expect(reason((r) => { r.expired[0].expiry = null; }), 'an expired item whose expiry is no text').toBe('expired: an item lacks its entry, ruling, path, key, code or expiry');
		expect(reason((r) => { r.expired.push({ ...r.expired[0], key: 'javascript:S7', named: 2 }); }), "one item twice by its whole pin: the key's language prefix tells no two apart (E6-8)").toBe("expired: EXC-001's item is listed twice, by its whole pin");
		expect(reason((r) => { r.expired.push({ ...r.expired[0], expiry: '2026-12-10' }); }), 'two items of one entry that differ in their expiry: each its own').toBeUndefined();
		expect(reason((r) => { r.expired[0].named = 0; }), 'an item naming fewer than 1').toBe("expired: EXC-001's named must be a whole number of at least 1");
		expect(reason((r) => { r.expired[0].code = 'let w = 0;'; }), "an expired item's code with white space").toBe("expired: EXC-001's code `let w = 0;` holds white space");
		const first = (change: (r: Record<string, any>) => void): string | undefined =>
			reason((r) => {
				Object.assign(r, { kind: 'first', previous: null, kept: [], expired: [], expiredMarked: [] });
				change(r);
			});
		expect(first(() => undefined), 'a first record that keeps and expires nothing').toBeUndefined();
		expect(first((r) => { r.kept = copy(good.kept); }), 'a first record that keeps').toBe('it is a first record, and it keeps or expires something');
		expect(first((r) => { r.expired = copy(good.expired); }), 'a first record that expires a pinned entry').toBe('it is a first record, and it keeps or expires something');
		expect(first((r) => { r.expiredMarked = copy(good.expiredMarked); }), 'a first record that expires a marked entry').toBe('it is a first record, and it keeps or expires something');
		const machine = ['C:', 'Users', 'someone', 'w', 'src', 'a.ts'].join('/');
		const paths: [string, (r: Record<string, any>) => void][] = [
			['found[].at[].path', (r) => { r.found[0].at[0].path = machine; }],
			['kept[].path', (r) => { r.kept[0].path = machine; }],
			['expired[].path', (r) => { r.expired[0].path = machine; }],
			['expiredMarked[].path', (r) => { r.expiredMarked[0].path = machine; }],
			['notAnalysed[].path', (r) => { r.notAnalysed[0].path = machine; }],
			['previous', (r) => { r.previous = machine; }]
		];
		for (const [field, change] of paths) expect(reason(change), `the path field ${field}`).toBe(`its ${field} is not a repository path`);
		expect(reason((r) => { r.kept[0].path = ['src', 'big.ts'].join(String.fromCodePoint(92)); }), 'a path with a backslash').toBe('its kept[].path is not a repository path');
	});

	it("§3 WHOLE — a proper version's folder is whole only with run.json, results.json and README.md beside its sweep.json, a finished run of schema /5, its commit the run's tree.head, its provenance the run's (the scope settings' hash included), the run started on its date or the day after (F-32), its found exactly results.json's findings under F-16's selection, and each file it keeps one it lists as not analysed, for a kind whose sensors leave that rule unread", () => {
		const commit = 'd'.repeat(40);
		const results: RunResults = {
			'src/a.ts': analysedResult(runFinding('typescript:S1', 1, 'const x = 1;')),
			'src/big.ts': unanalysedResult('bridgeTookNone', runFinding('secrets:S6290', 2, 'const k = "s";')),
			'src/huge.ts': unanalysedResult('noFile')
		};
		const rec = sweepRecord('write', '2026-12-18T12:00:00.000Z', {
			commit,
			notAnalysed: [{ path: 'src/big.ts', kind: 'bridgeTookNone' }, { path: 'src/huge.ts', kind: 'noFile' }],
			found: [
				{ rule: 'S1', code: 'constx=1;', at: [{ path: 'src/a.ts', line: 1, key: 'typescript:S1' }] },
				{ rule: 'S6290', code: 'constk="s";', at: [{ path: 'src/big.ts', line: 2, key: 'secrets:S6290' }] }
			],
			kept: [
				{ path: 'src/big.ts', key: 'typescript:S2', code: 'lety;', count: 1, perLine: 1 },
				{ path: 'src/huge.ts', key: 'secrets:S6290', code: 'constk="s";', count: 1, perLine: 1 }
			]
		});
		const run = {
			schema: RUN_SCHEMA,
			status: 'incomplete',
			startedAt: '2026-12-18T12:00:05.000Z',
			tree: { head: commit, uncommitted: [] },
			node: { version: PROVENANCE.node },
			engine: { ...PROVENANCE.engine, sonarjsLogged: PROVENANCE.engine.sonarjs },
			ruleSet: { file: 'scripts/sonar/rules.json', sha256: PROVENANCE.ruleSet },
			census: { file: CENSUS_FILE, sha256: PROVENANCE.census, scopeSettingsHash: PROVENANCE.scopeSettings }
		};
		const whole = (files: { run?: unknown; results?: unknown; readme?: boolean }, of: SweepRecord = rec): string | undefined => wholeReason(of, { run, results, readme: true, ...files });
		const withRun = (change: (r: Record<string, any>) => void): string | undefined => {
			const r = copy(run) as Record<string, any>;
			change(r);
			return whole({ run: r });
		};
		const FOUND = "its found is not its results.json's findings under F-16's selection";
		expect(whole({}), 'every limb holds').toBeUndefined();
		expect(whole({ readme: false }), 'the four files: README.md (B5-6)').toBe('its README.md is missing');
		expect(whole({ run: undefined }), 'the four files: run.json').toBe('its run.json is missing, or is not a JSON object');
		expect(whole({ results: undefined }), 'the four files: results.json').toBe('its results.json is missing, or is not a JSON object');
		expect(withRun((r) => { r.schema = 'jpwb-sonar-run/4'; }), 'the run schema /5').toBe(`its run is of the schema "jpwb-sonar-run/4", not ${RUN_SCHEMA}`);
		expect(withRun((r) => { r.status = 'refused'; }), 'a run that did not finish').toBe('its run did not finish: its status is "refused"');
		expect(withRun((r) => { r.status = 'complete'; }), 'complete, as incomplete, is a finished run').toBeUndefined();
		expect(withRun((r) => { r.tree.head = 'e'.repeat(40); }), "the record's commit the run's tree.head").toBe("its commit is not its run's tree.head");
		expect(withRun((r) => { r.census.scopeSettingsHash = hash('4'); }), "the provenance: the scope settings' hash").toBe("its provenance is not its run's: scopeSettings");
		expect(withRun((r) => { r.engine.sonarjs = '14.5.0.1'; }), 'the provenance: an engine field').toBe("its provenance is not its run's: engine.sonarjs");
		expect(withRun((r) => { r.node.version = '24.15.0'; }), 'the provenance: Node').toBe("its provenance is not its run's: node");
		expect(withRun((r) => { r.ruleSet.sha256 = hash('5'); }), "the provenance: the rule set's hash").toBe("its provenance is not its run's: ruleSet");
		expect(withRun((r) => { r.census.sha256 = hash('6'); }), "the provenance: the census's hash").toBe("its provenance is not its run's: census");
		expect(withRun((r) => { r.startedAt = '2026-12-19T00:01:00.000Z'; }), 'a runner that started past midnight, on the day after its date, holds (F-32)').toBeUndefined();
		expect(withRun((r) => { r.startedAt = '2026-12-20T00:00:00.000Z'; }), 'two days after its date').toBe('its run started on 2026-12-20, not on 2026-12-18 or the day after');
		expect(withRun((r) => { r.startedAt = '2026-12-17T23:59:59.999Z'; }), 'the day before its date').toBe('its run started on 2026-12-17, not on 2026-12-18 or the day after');
		expect(withRun((r) => { delete r.startedAt; }), 'a run with no start').toBe('its run started on no day, not on 2026-12-18 or the day after');
		const more = { ...results, 'src/a.ts': analysedResult(runFinding('typescript:S1', 1, 'const x = 1;'), runFinding('typescript:S3', 2, 'x++;')) };
		expect(whole({ results: more }), 'found exactly: a finding results.json holds and found lacks').toBe(FOUND);
		expect(whole({}, { ...rec, found: [...rec.found].reverse() }), 'found exactly: in its order').toBe(FOUND);
		const dropped = { ...results, 'src/huge.ts': unanalysedResult('noFile', runFinding('secrets:S6290', 1, 'const k = "s";')) };
		expect(whole({ results: dropped }), "found under F-16's selection: a finding of a file no sensor read is not found").toBeUndefined();
		expect(whole({ results: { 'src/a.ts': { status: 'ok' } } }), "a results.json that is not a run's results").toBe("its results.json is not a run's results");
		const keeping = (kept: SweepRecord['kept']): string | undefined => whole({}, { ...rec, kept });
		expect(keeping([...rec.kept, { path: 'src/a.ts', key: 'typescript:S1', code: 'constx=1;', count: 1, perLine: 1 }]), 'kept: a file it analysed').toBe('it keeps src/a.ts, which its notAnalysed does not list');
		expect(keeping([{ path: 'src/big.ts', key: 'secrets:S6290', code: 'constk="s";', count: 1, perLine: 1 }]), 'kept: a rule a sensor that read the file runs').toBe('it keeps secrets:S6290 in src/big.ts, which a sensor that read it runs (bridgeTookNone)');
	});

	it("§3 WHOLE TREE — WHOLE reads the run's tree by three limbs, each reported apart (Design F 8.2 §3; REG-D-223; the lead's rulings B1 to B3): its head the record's commit; a list of the tree's uncommitted paths, which a run.json lacks when its tree holds none, or holds a value that is not a list; and no member in that list, a path, the redaction's token, an empty string or a value that is not a string each a member; after the run's schema and status, and before its provenance and its start", () => {
		const commit = 'd'.repeat(40);
		const w = wholeRecord('write', '2026-12-18T12:00:00.000Z', commit);
		const run = JSON.parse(w.files['run.json'] ?? '{}') as Record<string, unknown>;
		const results: unknown = JSON.parse(w.files['results.json'] ?? '{}');
		const whole = (r: Record<string, unknown>): string | undefined => wholeReason(w.rec, { run: r, results, readme: true });
		const withTree = (tree: unknown): string | undefined => whole({ ...run, tree });
		const HEAD = "its commit is not its run's tree.head";
		const NO_LIST = "its run has no list of its tree's uncommitted paths";
		const had = (n: number): string => `its run's tree had ${n} uncommitted path(s) at its end`;
		expect(withTree({ head: commit, uncommitted: [] }), 'the list empty: whole').toBeUndefined();
		expect(withTree({ head: commit, uncommitted: ['src/a.ts'] }), 'one uncommitted path').toBe(had(1));
		expect(withTree({ head: commit, uncommitted: ['src/a.ts', 'docs/x.md'] }), 'two uncommitted paths').toBe(had(2));
		for (const member of ['<machine path>', '', 5, null, {}]) {
			expect(withTree({ head: commit, uncommitted: [member] }), `a member: ${JSON.stringify(member)}`).toBe(had(1));
		}
		expect(withTree({ head: commit }), 'no list').toBe(NO_LIST);
		for (const value of ['src/a.ts', {}, { 0: 'src/a.ts', length: 1 }, null, 0, true]) {
			expect(withTree({ head: commit, uncommitted: value }), `no list: ${JSON.stringify(value)}`).toBe(NO_LIST);
		}
		expect(withTree({ head: 'e'.repeat(40), uncommitted: ['src/a.ts'] }), 'the head before the members').toBe(HEAD);
		expect(withTree({ head: 'e'.repeat(40) }), 'the head before the list').toBe(HEAD);
		expect(withTree(undefined), 'no tree: the head').toBe(HEAD);
		expect(withTree({ uncommitted: [] }), 'a tree with no head').toBe(HEAD);
		expect(whole({ ...run, tree: { head: commit, uncommitted: ['src/a.ts'] }, node: { version: '24.15.0' } }), 'the members before the provenance').toBe(had(1));
		expect(whole({ ...run, tree: { head: commit }, node: { version: '24.15.0' } }), 'the list before the provenance').toBe(NO_LIST);
		expect(whole({ ...run, tree: { head: commit, uncommitted: ['src/a.ts'] }, startedAt: '2026-12-20T00:00:00.000Z' }), 'the members before the start').toBe(had(1));
		expect(whole({ ...run, status: 'running', tree: { head: commit, uncommitted: ['src/a.ts'] } }), 'the status before the tree').toBe('its run did not finish: its status is "running"');
		expect(whole({ ...run, schema: 'jpwb-sonar-run/4', tree: { head: commit } }), 'the schema before the tree').toBe(`its run is of the schema "jpwb-sonar-run/4", not ${RUN_SCHEMA}`);
	});

	it("§5.2 KEPT — each file a sweep did not analyse keeps each identity the previous record found or kept there, of the rules its sensors leave unread, as the smaller of P and L × q, q the LEAST findings of it on one line of the file that holds one; a file only the JS/TS analyzer left unread keeps its JavaScript and TypeScript identities alone, one no sensor read keeps them all (F-28); an entry of 0 is not written; sorted by (path, key, code)", () => {
		const previous = sweepRecord('write', '2026-11-18T09:00:00.000Z', {
			found: [
				{
					rule: 'S1',
					code: 'letw=0;',
					at: [
						{ path: 'src/a.ts', line: 3, key: 'typescript:S1' },
						{ path: 'src/a.ts', line: 3, key: 'typescript:S1' },
						{ path: 'src/a.ts', line: 7, key: 'typescript:S1' }
					]
				},
				{ rule: 'S2', code: 'letb;', at: [{ path: 'src/big.ts', line: 4, key: 'typescript:S2' }] },
				{ rule: 'S5', code: 'letu=5;', at: [{ path: 'src/c.ts', line: 1, key: 'typescript:S5' }] },
				{
					rule: 'S6290',
					code: 'constkey="k1";',
					at: [
						{ path: 'src/big.ts', line: 3, key: 'secrets:S6290' },
						{ path: 'src/gone.ts', line: 1, key: 'secrets:S6290' },
						{ path: 'src/huge.ts', line: 1, key: 'secrets:S6290' }
					]
				}
			],
			kept: [{ path: 'src/old.ts', key: 'typescript:S4', code: 'letv=4;', count: 4, perLine: 2 }]
		});
		const texts: Record<string, string> = {
			'src/a.ts': 'let w = 0;\r\nconst other = 1;\rlet  w=0;\n',
			'src/big.ts': 'const key = "k1";\nlet b;\n',
			'src/c.ts': 'let u = 6;\n',
			'src/huge.ts': '\tconst key = "k1";\n',
			'src/old.ts': 'let v = 4;\n'
		};
		const notAnalysed = [
			{ path: 'src/a.ts', kind: 'noFile' },
			{ path: 'src/big.ts', kind: 'bridgeTookNone' },
			{ path: 'src/c.ts', kind: 'noFile' },
			{ path: 'src/gone.ts', kind: 'noFile' },
			{ path: 'src/huge.ts', kind: 'noFile' },
			{ path: 'src/old.ts', kind: 'notIndexed' }
		] as const;
		expect(keptOf(previous, notAnalysed, (p) => texts[p])).toEqual([
			// P = 3 on lines 3, 3 and 7, so q = 1; two lines hold its code (CR LF, a lone CR and LF each end one): min(3, 2 × 1)
			{ path: 'src/a.ts', key: 'typescript:S1', code: 'letw=0;', count: 2, perLine: 1 },
			// another sensor read big.ts: its TypeScript identity is kept, its secrets one is found again, not kept
			{ path: 'src/big.ts', key: 'typescript:S2', code: 'letb;', count: 1, perLine: 1 },
			// no sensor read huge.ts: every rule is kept (F-28)
			{ path: 'src/huge.ts', key: 'secrets:S6290', code: 'constkey="k1";', count: 1, perLine: 1 },
			// kept again from what the previous record kept, its perLine its own: min(4, 1 × 2)
			{ path: 'src/old.ts', key: 'typescript:S4', code: 'letv=4;', count: 2, perLine: 2 }
		]);
	});

	it("§4 RENDER — the baseline in its one form: approved, lastSweep, notAnalysed and findings, in that order and no other field; approved the approved record's folder, provenance and count, lastSweep the newest record of the tree by startedAt, an instant, then by folder; each identity held at least once, by (rule, code), at where lastSweep found it by (path, line), then each file it kept it in by path; JSON with tabs, LF and a final newline; approved and lastSweep null where no record gives one (R5)", () => {
		const first: FolderRecord = {
			folder: 'sweep-2026-11-18-aaaaaaaa',
			rec: sweepRecord('first', '2026-11-18T09:00:00.000Z', {
				commit: 'a'.repeat(40),
				found: [
					{
						rule: 'S1',
						code: 'letw=0;',
						at: [
							{ path: 'src/p.ts', line: 3, key: 'typescript:S1' },
							{ path: 'src/q.ts', line: 1, key: 'typescript:S1' },
							{ path: 'src/r.ts', line: 2, key: 'typescript:S1' }
						]
					},
					{ rule: 'S2', code: 'lety=2;', at: [{ path: 'src/big.ts', line: 5, key: 'typescript:S2' }] },
					{ rule: 'S3', code: 'letz=3;', at: [{ path: 'src/s.ts', line: 1, key: 'typescript:S3' }] }
				]
			})
		};
		const last: FolderRecord = {
			folder: 'sweep-2026-12-18-bbbbbbbb',
			rec: sweepRecord('write', '2026-12-18T09:00:00.000Z', {
				commit: 'b'.repeat(40),
				previous: first.folder,
				notAnalysed: [
					{ path: 'src/r.ts', kind: 'noFile' },
					{ path: 'src/big.ts', kind: 'notIndexed' }
				],
				found: [
					{
						rule: 'S1',
						code: 'letw=0;',
						at: [
							{ path: 'src/q.ts', line: 1, key: 'typescript:S1' },
							{ path: 'src/p.ts', line: 4, key: 'typescript:S1' }
						]
					}
				],
				kept: [
					{ path: 'src/r.ts', key: 'typescript:S1', code: 'letw=0;', count: 1, perLine: 1 },
					{ path: 'src/big.ts', key: 'typescript:S2', code: 'lety=2;', count: 1, perLine: 1 }
				]
			})
		};
		const sources = { approved: first, tree: [last, first], evidence: [first.rec, last.rec] };
		const want = {
			approved: { record: first.folder, provenance: PROVENANCE, count: 5 },
			lastSweep: { record: last.folder, date: '2026-12-18', provenance: PROVENANCE },
			notAnalysed: [
				{ path: 'src/big.ts', kind: 'notIndexed' },
				{ path: 'src/r.ts', kind: 'noFile' }
			],
			findings: [
				{
					rule: 'S1',
					code: 'letw=0;',
					count: 3,
					at: [
						{ path: 'src/p.ts', line: 4 },
						{ path: 'src/q.ts', line: 1 },
						{ path: 'src/r.ts', kept: 1 }
					]
				},
				{ rule: 'S2', code: 'lety=2;', count: 1, at: [{ path: 'src/big.ts', kept: 1 }] }
			]
		};
		const text = renderBaselineFile(sources);
		expect(text, 'the one rendered form: the four blocks in their order, JSON with tabs, LF, a final newline').toBe(`${JSON.stringify(want, null, '\t')}\n`);
		expect(baselineFileOf(sources), 'S3 fell to 0 at the last sweep: not held, not listed').toEqual(want);
		expect(text.includes('\r'), 'LF throughout').toBe(false);
		const at = (folder: string, commit: string, startedAt: string): FolderRecord => ({ folder, rec: { ...last.rec, commit, startedAt } });
		const plain = at('sweep-2026-12-18-cccccccc', 'c'.repeat(40), '2026-12-18T09:00:00Z');
		const later = at('sweep-2026-12-18-dddddddd', 'd'.repeat(40), '2026-12-18T09:00:00.500Z');
		const tie = at('sweep-2026-12-18-eeeeeeee', 'e'.repeat(40), '2026-12-18T09:00:00.500Z');
		const lastOf = (tree: FolderRecord[]): string | undefined => baselineFileOf({ approved: first, tree, evidence: tree.map((t) => t.rec) }).lastSweep?.record;
		expect(lastOf([first, later, plain]), 'lastSweep by startedAt, an instant: 09:00:00.500 is after 09:00:00, though its text sorts first').toBe(later.folder);
		expect(lastOf([tie, later, first]), 'lastSweep at one instant: by folder name').toBe(tie.folder);
		expect(renderBaselineFile({ approved: undefined, tree: [], evidence: [] }), 'no record: approved and lastSweep null (R5)').toBe('{\n\t"approved": null,\n\t"lastSweep": null,\n\t"notAnalysed": [],\n\t"findings": []\n}\n');
		expect(baselineFileOf({ ...sources, approved: undefined }).approved, 'no approved record (APPROVED red): approved null').toBeNull();
	});

	it("§6.6 PAGE REGION — the page read by lines, §2's splitter reading CR LF as LF: its region stands between exactly one begin marker line and one end marker line after it, or the page has none; rendered, the region is the cycle lines of the tree's records by startedAt, then by folder, each from its sweep.json and its folder's name, and the page is written LF", () => {
		const lf = FIXTURE_PAGE;
		const crlf = lf.replaceAll('\n', '\r\n');
		const head = ['# ops', '', '## 9', '', 'Prose the page keeps.', '', RECORDS_BEGIN];
		expect(pageRegion(lf), "the fixture's page: its region empty").toEqual({ head, lines: [], tail: [RECORDS_END, ''] });
		expect(pageRegion(crlf), 'CR LF read as LF').toEqual(pageRegion(lf));
		expect(pageRegion(lf.replace(RECORDS_BEGIN, `x ${RECORDS_BEGIN}`)), 'a marker is a whole line').toBeUndefined();
		expect(pageRegion(lf.replace(RECORDS_BEGIN, `${RECORDS_BEGIN}\n${RECORDS_BEGIN}`)), 'two begin markers').toBeUndefined();
		expect(pageRegion(lf.replace(RECORDS_END, `${RECORDS_END}\n${RECORDS_END}`)), 'two end markers').toBeUndefined();
		expect(pageRegion(lf.replace(RECORDS_BEGIN, 'MARK').replace(RECORDS_END, RECORDS_BEGIN).replace('MARK', RECORDS_END)), 'the end marker before the begin').toBeUndefined();
		expect(pageRegion(lf.replace(`${RECORDS_END}\n`, '')), 'no end marker').toBeUndefined();

		const first: FolderRecord = {
			folder: 'sweep-2026-11-18-aaaaaaaa',
			rec: sweepRecord('first', '2026-11-18T09:00:00.000Z', { commit: 'a'.repeat(40), outcome: { ...NO_OUTCOME, listed: 4, analysed: 3, notAnalysed: 1, findings: 5, files: 2 } })
		};
		const later: FolderRecord = {
			folder: 'sweep-2026-12-18-bbbbbbbb',
			rec: sweepRecord('write', '2026-12-18T09:00:00.000Z', {
				commit: 'b'.repeat(40),
				outcome: { listed: 4, analysed: 4, notAnalysed: 0, findings: 4, files: 2, new: 1, fallen: 2, kept: 0, expired: 1, expiredMarked: 1 }
			})
		};
		const twin: FolderRecord = { folder: 'sweep-2026-12-18-0bbbbbbb', rec: { ...later.rec, commit: `0${'b'.repeat(39)}` } };
		const FIRST_LINE =
			`- 2026-11-18: [sweep-2026-11-18-aaaaaaaa](sonar-cycles/sweep-2026-11-18-aaaaaaaa/README.md), \`aaaaaaaa\`, SonarJS ${ENGINE.sonarjs}: 4 files, 3 analysed, 1 not (by rule); 5 findings in 2 files; the first engine baseline, BASE-001.`;
		const LATER_LINE =
			`- 2026-12-18: [sweep-2026-12-18-bbbbbbbb](sonar-cycles/sweep-2026-12-18-bbbbbbbb/README.md), \`bbbbbbbb\`, SonarJS ${ENGINE.sonarjs}: 4 files, 4 analysed, 0 not (by rule); 4 findings in 2 files; 1 new, 2 fallen, 2 expired.`;
		expect(recordCycleLine(first.folder, first.rec), "a first record's line").toBe(FIRST_LINE);
		expect(recordCycleLine(later.folder, later.rec), "a later one's: its expired pinned and marked entries counted together, as the expired exceptions").toBe(LATER_LINE);
		const want = lf.replace(`${RECORDS_BEGIN}\n`, `${RECORDS_BEGIN}\n${FIRST_LINE}\n${recordCycleLine(twin.folder, twin.rec)}\n${LATER_LINE}\n`);
		expect(renderPageRegion(crlf, [later, first, twin]), 'by startedAt, then by folder; the page written LF').toBe(want);
		expect(renderPageRegion(lf, [twin, later, first]), 'the same from the page in LF').toBe(want);
		expect(pageRegion(want)?.lines, 'read back').toEqual([FIRST_LINE, recordCycleLine(twin.folder, twin.rec), LATER_LINE]);
		expect(renderPageRegion(want, [first]), 'the region recomputed whole: a record no longer in the tree leaves it').toBe(lf.replace(`${RECORDS_BEGIN}\n`, `${RECORDS_BEGIN}\n${FIRST_LINE}\n`));
		expect(renderPageRegion('# no markers\n', [first]), 'a page without its markers').toBeUndefined();
	});
});

// ── The history reader on git, and the environment (S4; Design F §3 READING, §5.1, §5.2, §6) ────────────────────────

describe('the history reader on git, and the environment the check refuses: the pinned query, its answer read in order, the batch reader, the trees, one reading of the records, the states, and git, the clone and the checkout as Design F §6 requires them (S4; Design F §3 READING, §5.1, §5.2, §6)', () => {
	it("§6 QUERY PIN — the history is asked with exactly §6's command, its arguments as Design F spells them (no fixture can tell --full-history missing beside --diff-merges=first-parent), and the port spawns git with -C <root> --no-optional-locks --no-replace-objects before them", () => {
		expect(historyQueryArgs(), "§6's command, its arguments compared exactly").toEqual(SPELLED_QUERY);
		expect(HISTORY_QUERY_ARGS, 'the constant the reader asks with').toEqual(SPELLED_QUERY);
		const R = jpwbRepo('querypin');
		const port = gitPort(R.root);
		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		readHistory(recording(port, asked));
		expect(asked[0], "a reading's first question is the history, asked with it").toEqual({ kind: 'bytes', args: SPELLED_QUERY, input: '' });
		// The spawn as git itself records it: trace2's start event holds its argv as given.
		const trace = `${scratchPath('trace2-')}.json`;
		const was = process.env.GIT_TRACE2_EVENT;
		process.env.GIT_TRACE2_EVENT = trace;
		try {
			port.bytes(historyQueryArgs());
		} finally {
			if (was === undefined) delete process.env.GIT_TRACE2_EVENT;
			else process.env.GIT_TRACE2_EVENT = was;
		}
		const events = readFileSync(trace, 'utf8')
			.split('\n')
			.filter((l) => l !== '')
			.map((l) => JSON.parse(l) as { readonly event: string; readonly argv?: readonly string[] });
		expect(
			events.filter((e) => e.event === 'start').map((e) => e.argv?.slice(1)),
			"the port's spawn, after git's own path"
		).toEqual([['-C', R.root, '--no-optional-locks', '--no-replace-objects', ...SPELLED_QUERY]]);
	});

	it("§5.1 --all PIN — the --first form asks the same of --all and of each stash entry's commit in place of HEAD (--all walks only the stash's top entry: R5-10)", () => {
		const head = SPELLED_QUERY.indexOf('HEAD');
		const allForm = (stash: readonly string[]): string[] => [...SPELLED_QUERY.slice(0, head), '--all', ...stash, ...SPELLED_QUERY.slice(head + 1)];
		expect(historyQueryArgs({ all: true, stash: [OID.c1, OID.c2] }), 'each stash entry a revision, in the order given').toEqual(allForm([OID.c1, OID.c2]));
		expect(historyQueryArgs({ all: true, stash: [] }), 'no stash entry').toEqual(allForm([]));
		expect(historyQueryArgs(), "the check's form asks HEAD's history alone").toEqual(SPELLED_QUERY);
	});

	it('READING ORDER — the history\'s answer is read in order, as git writes it: each entry\'s commit the header before it, a commit\'s first entry after the header\'s LF read, a commit that lists nothing listing nothing, each path taken whole whatever its bytes (0x01, a leading LF), only a regular file\'s new mode read; any other shape is a ReadError', () => {
		const header = (commit: string): string => `${SOH}${commit}`;
		const entry = (mode: string, blob: string, status = 'A', from = '000000'): string => `:${from} ${mode} ${'0'.repeat(40)} ${blob} ${status}`;
		const answer = (...tokens: string[]): Buffer => Buffer.from(tokens.map((t) => `${t}${NUL}`).join(''), 'utf8');
		const a = `${RECORDS_DIR}/sweep-a/sweep.json`;
		const odd = `${RECORDS_DIR}/odd${SOH}name/x.json`;
		const lfLed = `\n${RECORDS_DIR}/sweep-x/sweep.json`;
		const readme = `${RECORDS_DIR}/sweep-b/README.md`;
		const stream = answer(
			header(OID.c1),
			`\n${entry('100644', OID.b1)}`,
			a,
			entry('100755', OID.b2),
			odd,
			entry('120000', OID.b3),
			`${RECORDS_DIR}/sweep-a/link`,
			header(OID.c2),
			header(OID.c3),
			`\n${entry('100644', OID.b3, 'T', '120000')}`,
			lfLed,
			entry('160000', OID.b4),
			`${RECORDS_DIR}/sweep-b/run.json`,
			entry('100644', OID.b4),
			readme
		);
		expect(parseAdditions(stream), 'in order, each entry under its own commit').toEqual([
			{ commit: OID.c1, blob: OID.b1, mode: '100644', path: a },
			{ commit: OID.c1, blob: OID.b2, mode: '100755', path: odd },
			{ commit: OID.c3, blob: OID.b3, mode: '100644', path: lfLed },
			{ commit: OID.c3, blob: OID.b4, mode: '100644', path: readme }
		]);
		expect(parseAdditions(Buffer.alloc(0)), 'a history that adds nothing').toEqual([]);
		const notInForm = (detail: string): { readonly readError: boolean; readonly message: string } => ({ readError: true, message: `the history query's answer is not in its form: ${detail}` });
		expect(readErrorOf(() => parseAdditions(answer(entry('100644', OID.b1), a))), 'an entry before any header').toEqual(notInForm('an entry before any header'));
		expect(readErrorOf(() => parseAdditions(answer(`${SOH}c1c1`, `\n${entry('100644', OID.b1)}`, a))), 'a header that names no commit').toEqual(notInForm('a header that names no commit'));
		expect(readErrorOf(() => parseAdditions(answer(header(OID.c1), '\nnot an entry', a))), 'a token that is neither').toEqual(notInForm('a token that is neither a header nor an entry'));
		expect(readErrorOf(() => parseAdditions(answer(header(OID.c1), `\n${entry('100644', OID.b1)}`))), 'an entry whose path is missing').toEqual(notInForm('an entry without its path'));
		expect(readErrorOf(() => parseAdditions(Buffer.from(`${header(OID.c1)}${NUL}\n${entry('100644', OID.b1)}${NUL}${a}`, 'utf8'))), 'a path the answer cuts short').toEqual(notInForm('an answer cut short (it does not end with NUL)'));
	});

	it('READING STRICT — blobs are split by the sizes git gives before they are decoded, then decoded as UTF-8 strictly, the BOM kept: a multibyte body reads whole, a blob that is not UTF-8 reads as no text and its version does not parse, never a ReadError, and a BOM does not parse (R11)', () => {
		const R = jpwbRepo('strict');
		const port = gitPort(R.root);
		const multibyte = '{"code": "café — ok, ✓ 𝒙"}\n';
		const after = '{"b": 2}\n';
		const latin1 = Buffer.concat([Buffer.from('{"code": "caf'), Buffer.from([0xe9]), Buffer.from('"}\n')]);
		const bom = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from('{"a": 1}\n')]);
		const [m, b, l, o] = [R.hashObject(multibyte), R.hashObject(after), R.hashObject(latin1), R.hashObject(bom)];
		const texts = noThrow('one batch of the four: no ReadError', () => readBlobs(port, [m, b, l, o, m]));
		expect([...texts.keys()], 'each blob asked once, in the order given').toEqual([m, b, l, o]);
		expect(texts.get(m), 'a multibyte body, split by its size in bytes before it is decoded').toBe(multibyte);
		expect(texts.get(b), 'and the blob after it').toBe(after);
		expect(texts.get(l), 'a blob that is not UTF-8: no text').toBeUndefined();
		expect(texts.get(o), 'a BOM is kept (R11)').toBe(`${String.fromCodePoint(0xfeff)}{"a": 1}\n`);
		expect(() => JSON.parse(texts.get(o) ?? ''), 'so it does not parse').toThrow(SyntaxError);
		R.write(`${RECORDS_DIR}/sweep-2026-12-01-abcdef12/sweep.json`, latin1);
		R.write(`${RECORDS_DIR}/sweep-2026-12-02-abcdef12/sweep.json`, bom);
		R.commit('a sweep.json in Windows-1252, and one that begins with a BOM');
		const reading = noThrow('read as versions: no ReadError', () => readHistory(port));
		expect(
			[...reading.versions.values()].map((v) => [v.folder, v.rec, v.why]),
			'each a version that does not parse: no evidence, never a read error'
		).toEqual([
			['sweep-2026-12-01-abcdef12', undefined, 'it does not parse'],
			['sweep-2026-12-02-abcdef12', undefined, 'it does not parse']
		]);
	});

	it("R5-2 BATCH 1MiB — a batch over 1 MiB, the cap Bun 1.3.14 and Node 24.22.3 set by default, reads every blob byte for byte", () => {
		const R = jpwbRepo('batch1');
		const big = `{"pad": "${'x'.repeat(1_100_000)}é"}\n`;
		const small = '{"after": "the big one"}\n';
		const [b, s] = [R.hashObject(big), R.hashObject(small)];
		const texts = noThrow('a batch over 1 MiB is read', () => readBlobs(gitPort(R.root), [b, s]));
		expect(sha256(texts.get(b) ?? ''), 'the blob over 1 MiB, byte for byte').toBe(sha256(big));
		expect(texts.get(s), 'and the one after it').toBe(small);
	});

	it('R5-2 BATCH 64MiB — a batch over 64 MiB reads every blob byte for byte: the reader sets no fixed cap', () => {
		const R = jpwbRepo('batch64');
		const big = `{"pad": "${'x'.repeat(64 * 1024 * 1024 + 4096)}é"}\n`;
		const small = '{"after": "the big one"}\n';
		const [b, s] = [R.hashObject(big), R.hashObject(small)];
		const texts = noThrow('a batch over 64 MiB is read', () => readBlobs(gitPort(R.root), [b, s]));
		expect(sha256(texts.get(b) ?? ''), 'the blob over 64 MiB, byte for byte').toBe(sha256(big));
		expect(texts.get(s), 'and the one after it').toBe(small);
	});

	it("ENV-1 READ — any answer for a listed blob but `<that oid> blob <size>` and its whole content (missing, another blob's, another type, a short read, no answer) is a ReadError naming the blob, which stops the reading: never an absent version", () => {
		const answering = (answer: string): GitPort => ({ root: 'r', out: () => '', status: () => ({ status: 0, out: '', err: '' }), bytes: () => Buffer.from(answer, 'utf8'), readWorkTree: () => undefined });
		const [x, y] = [OID.b1, OID.b2];
		const cannot = (oid: string, said: string): { readonly readError: boolean; readonly message: string } => ({ readError: true, message: `git cannot give the blob ${oid}: it answered "${said}"` });
		expect(readErrorOf(() => readBlobs(answering(`${x} missing\n`), [x])), 'missing').toEqual(cannot(x, `${x} missing`));
		expect(readBlobs(answering(`${x} blob 2\n{}\n`), [x]), 'a whole answer').toEqual(new Map([[x, '{}']]));
		expect(readErrorOf(() => readBlobs(answering(`${y} blob 2\n{}\n`), [x])), "another blob's answer").toEqual(cannot(x, `${y} blob 2`));
		expect(readErrorOf(() => readBlobs(answering(`${x} tree 0\n\n`), [x])), 'another type').toEqual(cannot(x, `${x} tree 0`));
		expect(readErrorOf(() => readBlobs(answering(`${x} blob 10\n{}`), [x])), 'a short read').toEqual({ readError: true, message: `a short read of the blob ${x}: git gave fewer than its 10 bytes` });
		expect(readErrorOf(() => readBlobs(answering(''), [x])), 'no answer').toEqual({ readError: true, message: `git cat-file --batch gave no answer for the blob ${x}` });
		expect(readErrorOf(() => readBlobs(answering(`${x} blob 2\n{}\n`), [x, y])), 'no answer for the second').toEqual({ readError: true, message: `git cat-file --batch gave no answer for the blob ${y}` });

		const R = jpwbRepo('readerror');
		const path = `${RECORDS_DIR}/sweep-2026-11-18-abcdef12/sweep.json`;
		R.write(path, '{}\n');
		R.commit('a listed sweep.json');
		const blob = R.git('rev-parse', `HEAD:./${path}`).trim();
		const port = gitPort(R.root);
		expect([...readHistory(port).versions.values()].map((v) => v.blob), 'read plainly, its blob is a version').toEqual([blob]);
		const losing: GitPort = {
			...port,
			bytes: (args, input) => {
				const out = port.bytes(args, input);
				return args[0] === 'cat-file' ? Buffer.from(out.toString('latin1').replace(`${blob} blob 3\n{}\n\n`, `${blob} missing\n`), 'latin1') : out;
			}
		};
		expect(readErrorOf(() => readHistory(losing)), 'git cannot give a listed blob: the reading stops, naming it').toEqual(cannot(blob, `${blob} missing`));
	});

	it('ENV-2 ONCE — one reading asks git each question once of its own accord: with every method asked twice, and two versions of one folder sharing its candidates, each candidate\'s folder and each blob is asked once', () => {
		const R = jpwbRepo('once');
		const w = wholeRecord('first', '2026-11-18T09:00:00.000Z', R.head());
		const dir = `${RECORDS_DIR}/${w.folder}`;
		writeRecord(R, w);
		const whole = R.commit('the first record, whole');
		const refused = JSON.parse(w.files['run.json'] ?? '{}') as Record<string, unknown>;
		R.write(`${dir}/run.json`, recordJson({ ...refused, status: 'refused' }));
		R.write(`${dir}/notes.txt`, 'a note: this commit adds a file of the folder, so it is a candidate\n');
		const later = R.commit('its run.json changed, and a note added');
		R.git('rm', '-q', '--', `${dir}/sweep.json`);
		R.commit('its sweep.json deleted');
		R.write(`${dir}/sweep.json`, recordJson({ ...w.rec, outcome: { ...w.rec.outcome, listed: 1 } }));
		const again = R.commit('its sweep.json added again, its outcome another: a second version of the folder');
		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		const reading = readHistory(recording(gitPort(R.root), asked));
		for (let i = 0; i < 2; i++) {
			reading.proper();
			reading.firsts();
			reading.approved();
			reading.treeRecords();
			for (const v of reading.versions.values()) reading.whole(v);
			for (const files of reading.guarded.values()) for (const b of files.values()) reading.text(b);
		}
		expect(
			[...reading.versions.values()].map((v) => [v.folder, v.adders, v.why]),
			'two proper versions of one folder'
		).toEqual([
			[w.folder, [again], undefined],
			[w.folder, [whole], undefined]
		]);
		expect(
			[...reading.versions.values()].map((v) => reading.whole(v)),
			`the second version whole nowhere; the first at the oldest candidate (${short(later)} holds a run that did not finish)`
		).toEqual([undefined, whole]);
		expect(asked[0]?.args, 'the history asked').toEqual(SPELLED_QUERY);
		const questions = asked.map((q) => JSON.stringify(q));
		expect(
			questions.filter((q, i) => questions.indexOf(q) !== i),
			'no question twice'
		).toEqual([]);
		const blobs = asked.filter((q) => q.args[0] === 'cat-file').flatMap((q) => q.input.split('\n').filter((l) => l !== ''));
		expect(
			blobs.filter((b, i) => blobs.indexOf(b) !== i),
			'no blob read twice, across every batch'
		).toEqual([]);
		expect(blobs, "the older candidate's own run.json read").toContain(R.git('rev-parse', `${whole}:./${dir}/run.json`).trim());
	});

	it('ENV-6 SHALLOW shallow — a shallow clone is refused in one problem that names the way out; its source, whole, is not', () => {
		const R = jpwbRepo('shallowsrc');
		R.write('src/a.ts', 'export const a = 1;\n');
		R.commit('code');
		expect(environmentRefusals(gitPort(R.root)), 'its source, whole').toEqual([]);
		const C = R.clone('shallow', '--depth', '1');
		expect(C.git('rev-parse', '--is-shallow-repository'), 'the fixture is shallow').toBe('true\n');
		expect(environmentRefusals(gitPort(C.root)), 'a shallow clone').toEqual([`ENV: ${SHALLOW_CLONE}`]);
	});

	it('ENV-6 SHALLOW partial — a partial clone, by a promisor remote (its promisor read as git reads a bool) or by extensions.partialClone, is refused, naming the way out', () => {
		const R = jpwbRepo('partialsrc');
		R.git('config', 'uploadpack.allowFilter', 'true');
		R.git('config', 'uploadpack.allowAnySHA1InWant', 'true');
		const C = R.clone('partial', '--filter=blob:none');
		expect(C.git('config', '--get', 'remote.origin.promisor'), 'a promisor remote').toBe('true\n');
		expect(environmentRefusals(gitPort(C.root)), 'a promisor remote').toEqual([ENV_PARTIAL]);
		const D = R.clone('partialext');
		expect(environmentRefusals(gitPort(D.root)), 'a full clone').toEqual([]);
		D.git('config', 'remote.origin.promisor', 'false');
		expect(environmentRefusals(gitPort(D.root)), 'a remote whose promisor is false').toEqual([]);
		D.git('config', 'remote.origin.promisor', 'yes');
		expect(environmentRefusals(gitPort(D.root)), 'a promisor of yes, which git reads as true').toEqual([ENV_PARTIAL]);
		D.git('config', 'remote.origin.promisor', 'false');
		D.git('config', 'extensions.partialClone', 'origin');
		expect(environmentRefusals(gitPort(D.root)), 'extensions.partialClone').toEqual([ENV_PARTIAL]);
	});

	it("ENV-6 GRAFTS — a repository with info/grafts is refused, and so is a linked worktree of it, whose info/grafts is the common directory's", () => {
		const R = jpwbRepo('grafts');
		const head = R.head();
		const file = R.git('rev-parse', '--path-format=absolute', '--git-path', 'info/grafts').trim();
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, `${head}\n`);
		expect(environmentRefusals(gitPort(R.root)), 'info/grafts').toEqual([ENV_GRAFTS]);
		const worktree = scratchPath('graftswt');
		R.git('worktree', 'add', '-q', '--detach', worktree, head);
		const linked = join(worktree, ...core.JPWB_PREFIX.split('/').filter((s) => s !== ''));
		expect(environmentRefusals(gitPort(linked)), 'a linked worktree').toEqual([ENV_GRAFTS]);
		rmSync(file);
		expect(environmentRefusals(gitPort(linked)), 'the file removed').toEqual([]);
	});

	it('§6 PREFIX — the JPWB root must stand where the reader expects it: at the repository\'s top it is refused as a move, its own package (limit 12); its folders renamed in case alone are refused with "rename them back"', () => {
		const T = jpwbRepo('top', { prefix: '' });
		expect(T.git('rev-parse', '--show-prefix'), "the fixture's JPWB root is its top").toBe('\n');
		expect(environmentRefusals(gitPort(T.root)), 'at the top').toEqual([`ENV: the JPWB root is the repository's top, not ${JPWB_PREFIX}, where the records' reader expects it: moving it is its own package (limit 12)`]);
		const R = jpwbRepo('case');
		expect(environmentRefusals(gitPort(R.root)), 'where the reader expects it').toEqual([]);
		renameSync(join(R.top, 'JanumiCode'), join(R.top, 'jc-tmp'));
		renameSync(join(R.top, 'jc-tmp'), join(R.top, 'janumicode'));
		const renamed = join(R.top, 'janumicode', 'janumiprofessionalworkbench');
		const prefix = 'janumicode/janumiprofessionalworkbench/';
		expect(gitOut(renamed, ['rev-parse', '--show-prefix']), 'git gives the folders as the disk spells them').toBe(`${prefix}\n`);
		expect(environmentRefusals(gitPort(renamed)), 'renamed in case').toEqual([
			`ENV: the JPWB root's folders on disk differ in case from the tree's (git rev-parse --show-prefix gives ${prefix}): rename them back to ${JPWB_PREFIX}`
		]);
	});

	it('§6 GIT FLOOR — git older than 2.39 is refused alone, naming 2.39, and asked nothing after its version, as is a git whose version cannot be read; 2.39.0, 2.53.0.windows.1, 2.39.5 (Apple Git-154) and 2.100.0 are not: the versions are compared part by part', () => {
		const R = jpwbRepo('floor');
		const port = gitPort(R.root);
		const refusals = (answer: string): string[] => environmentRefusals({ ...port, out: (args) => (args.length === 1 && args[0] === 'version' ? answer : port.out(args)) });
		expect(refusals('git version 2.38.5\n'), 'older than the floor: refused alone, naming it').toEqual([
			'ENV: git 2.38.5 is older than 2.39, the oldest measured to answer every command the check asks: install git 2.39 or newer'
		]);
		// A git below the floor need not answer the rest as §6 says (before 2.31 it knows no --path-format): this one fails at any question after its version.
		const versionOnly = (answer: string): GitPort => {
			const more = (args: readonly string[]): never => {
				throw new Error(`git was asked more than its version: git ${args.join(' ')}`);
			};
			return { root: R.root, out: (args) => (args.length === 1 && args[0] === 'version' ? answer : more(args)), status: more, bytes: more, readWorkTree: () => undefined };
		};
		const unread = 'ENV: git\'s version cannot be read (git version answered "not a version"): install git 2.39 or newer';
		for (const { answer, refusal } of [
			{ answer: 'git version 2.30.2', refusal: 'ENV: git 2.30.2 is older than 2.39, the oldest measured to answer every command the check asks: install git 2.39 or newer' },
			{ answer: 'not a version', refusal: unread }
		]) {
			expect(noThrow(`${answer}: nothing after the version is asked`, () => environmentRefusals(versionOnly(`${answer}\n`))), `${answer}: refused alone`).toEqual([refusal]);
		}
		expect(GIT_FLOOR, 'the floor').toBe('2.39');
		for (const v of ['2.39.0', '2.53.0.windows.1', '2.39.5 (Apple Git-154)', '2.100.0']) expect(refusals(`git version ${v}\n`), `git ${v}`).toEqual([]);
		expect(refusals('not a version\n'), 'an answer that names no version').toEqual([unread]);
		expect(environmentRefusals(port), "this machine's git").toEqual([]);
	});

	it('§6 SPARSE — a sparse checkout that leaves out the page or the baseline, which the check reads from the work tree, is refused, naming each; a folder asked is named when any file of it is left out', () => {
		const R = jpwbRepo('sparse');
		R.write(BASELINE_FILE, '{}\n');
		R.commit('a baseline', [BASELINE_FILE]);
		const port = gitPort(R.root);
		const read = [OPERATIONS_PAGE, BASELINE_FILE];
		expect(sparseRefusals(port, read), 'a full checkout').toEqual([]);
		R.sparse([OPERATIONS_PAGE]);
		expect(R.git('ls-files', '-v', '--', OPERATIONS_PAGE), 'the page left out: git tags it S').toBe(`S ${OPERATIONS_PAGE}\n`);
		expect(sparseRefusals(port, read), 'the page left out').toEqual([envSparse(OPERATIONS_PAGE)]);
		R.sparse([OPERATIONS_PAGE, BASELINE_FILE]);
		expect(sparseRefusals(port, read), 'both left out').toEqual([envSparse(OPERATIONS_PAGE), envSparse(BASELINE_FILE)]);
		R.sparse([`${CYCLE6}/`]);
		expect(sparseRefusals(port, [OPERATIONS_PAGE, CYCLE6]), 'a folder, its files left out, the page back in').toEqual([envSparse(CYCLE6)]);
		R.sparse([OPERATIONS_PAGE, BASELINE_FILE]);
		R.git('update-index', '--assume-unchanged', '--', BASELINE_FILE);
		expect(R.git('ls-files', '-v', '--', BASELINE_FILE), 'left out and assumed unchanged: git tags it s').toBe(`s ${BASELINE_FILE}\n`);
		expect(sparseRefusals(port, read), 'its other bit changes nothing').toEqual([envSparse(OPERATIONS_PAGE), envSparse(BASELINE_FILE)]);
	});

	it('§6 CANDIDATE — at a listed commit, a sub-folder, a symlink or a gitlink in a version\'s folder means the folder is not whole there, never an error; the newest listed commit that holds it whole is taken', () => {
		const R = jpwbRepo('candidate');
		const code = R.head();
		const [sub, link, gitlink, whole] = ['2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21'].map((day) => wholeRecord('first', `${day}T09:00:00.000Z`, code)) as [
			ReturnType<typeof wholeRecord>,
			ReturnType<typeof wholeRecord>,
			ReturnType<typeof wholeRecord>,
			ReturnType<typeof wholeRecord>
		];
		writeRecord(R, sub);
		R.write(`${RECORDS_DIR}/${sub.folder}/sub/notes.txt`, 'a note in a sub-folder\n');
		writeRecord(R, link, ['README.md']);
		writeRecord(R, gitlink, ['run.json']);
		writeRecord(R, whole);
		R.git('add', '--', RECORDS_DIR);
		R.indexEntry('120000', R.hashObject('README.md'), `${RECORDS_DIR}/${link.folder}/README.md`);
		R.indexEntry('160000', code, `${RECORDS_DIR}/${gitlink.folder}/run.json`);
		const at = R.commitIndex('four first records, three with an entry that is not a regular file');
		const reading = noThrow('read: no error', () => readHistory(gitPort(R.root)));
		expect([...reading.versions.values()].map((v) => [v.folder, v.why]), 'four proper versions').toEqual([sub, link, gitlink, whole].map((r) => [r.folder, undefined]));
		const versionOf = (folder: string): RecordVersion => [...reading.versions.values()].find((v) => v.folder === folder) as RecordVersion;
		expect(noThrow('a sub-folder: no error', () => reading.whole(versionOf(sub.folder))), 'a sub-folder at the candidate: not whole there').toBeUndefined();
		expect(noThrow('a symlink: no error', () => reading.whole(versionOf(link.folder))), 'a symlink at README.md: not whole there').toBeUndefined();
		expect(noThrow('a gitlink: no error', () => reading.whole(versionOf(gitlink.folder))), 'a gitlink at run.json: not whole there, never a read error').toBeUndefined();
		expect(reading.whole(versionOf(whole.folder)), 'the folder whole there').toBe(at);
		expect(reading.firsts().map((v) => v.folder), 'the only whole first').toEqual([whole.folder]);
		R.write(`${RECORDS_DIR}/${whole.folder}/sub/n.txt`, 'a sub-folder\n');
		R.write(`${RECORDS_DIR}/${whole.folder}/notes.txt`, 'one deep: this commit is a candidate\n');
		const notWhole = R.commit('a candidate that holds a sub-folder', [RECORDS_DIR]);
		expect(readHistory(gitPort(R.root)).folderAdders.get(whole.folder), 'the candidates, newest first').toEqual([notWhole, at]);
		expect(readHistory(gitPort(R.root)).whole(versionOf(whole.folder)), 'the newer candidate holds a sub-folder: the older is taken').toBe(at);
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${whole.folder}/sub`);
		R.write(`${RECORDS_DIR}/${whole.folder}/notes2.txt`, 'one deep again\n');
		const newest = R.commit('the sub-folder removed, and another candidate', [RECORDS_DIR]);
		expect(readHistory(gitPort(R.root)).whole(versionOf(whole.folder)), 'the newest whole candidate').toBe(newest);
	});

	it("F-33/F-39 CONFIG — the history's additions are git's own whatever the user's configuration: unchanged under log.follow=true, log.showSignature=true with a signed commit, and diff.relative=true", () => {
		const R = jpwbRepo('config');
		const layout = R.git('rev-list', '--max-parents=0', 'HEAD').trim();
		const sweepJson = (folder: string): string => `${RECORDS_DIR}/${folder}/sweep.json`;
		R.write(sweepJson('sweep-a'), '{"a": 1}\n');
		const one = R.commit('a record');
		R.git('checkout', '-q', '-b', 'side');
		R.write(sweepJson('sweep-b'), '{"b": 2}\n');
		const side = R.commit('side: a record');
		R.git('checkout', '-q', 'main');
		R.write('src/main.ts', 'export const m = 1;\n');
		R.commit('main moves');
		R.git('merge', '-q', '--no-ff', '-m', 'the side line merged', 'side');
		const merge = R.signHead();
		expect(R.git('cat-file', 'commit', 'HEAD'), 'HEAD signed').toContain('gpgsig -----BEGIN SSH SIGNATURE-----');
		const blobOf = (p: string): string => R.git('rev-parse', `HEAD:./${p}`).trim();
		const custody = [...CUSTODY.map((c) => c.name), 'README.md'];
		custody.sort(core.byCodePoint);
		const want = [
			{ commit: merge, blob: blobOf(sweepJson('sweep-b')), mode: '100644', path: sweepJson('sweep-b') },
			{ commit: side, blob: blobOf(sweepJson('sweep-b')), mode: '100644', path: sweepJson('sweep-b') },
			{ commit: one, blob: blobOf(sweepJson('sweep-a')), mode: '100644', path: sweepJson('sweep-a') },
			...custody.map((name) => ({ commit: layout, blob: blobOf(`${CYCLE6}/${name}`), mode: '100644', path: `${CYCLE6}/${name}` }))
		];
		const port = gitPort(R.root);
		const additions = (what: string): Addition[] => noThrow(`${what}: the answer is in its form`, () => parseAdditions(port.bytes(historyQueryArgs())));
		expect(additions('plain'), "git's own: the merge by its first-parent diff, the side line's commit, and the first").toEqual(want);
		R.git('config', 'log.follow', 'true');
		R.git('config', 'log.showSignature', 'true');
		R.git('config', 'diff.relative', 'true');
		expect(additions('configured'), 'under log.follow=true, log.showSignature=true with HEAD signed, and diff.relative=true').toEqual(want);
	});

	it("§5.2 STATES — each operation state is found by its --git-path in Design F's order, each with its own way out, the first found named alone; a bisect by its BISECT_LOG", () => {
		const R = jpwbRepo('states');
		const port = gitPort(R.root);
		expect(OPERATION_STATES.map((s) => s.name), "Design F's states, in its order").toEqual(['MERGE_HEAD', 'SQUASH_MSG', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply', 'sequencer']);
		expect(OPERATION_STATES.map((s) => s.way), "each with Design F's way out (F:L297-304)").toEqual([
			'a merge: commit it',
			'a squash merge: commit it if anything is staged; otherwise, or to drop it, `git reset --merge`, which keeps unstaged and untracked work',
			'a cherry-pick: commit it, or `git cherry-pick --continue`',
			'a revert: commit it, or `git revert --continue`',
			'a rebase: `git rebase --continue` or `--abort`',
			'a rebase or `git am`: `git rebase --continue` or `--abort`; or `git am --continue` or `--abort`',
			'several picks or reverts in progress: `git cherry-pick --continue` applies the rest to the branch checked out now, `git cherry-pick --quit` stops them and keeps what was done; `git revert` likewise'
		]);
		expect(operationInProgress(port), 'none in progress').toBeUndefined();
		const gitPath = (name: string): string => R.git('rev-parse', '--path-format=absolute', '--git-path', name).trim();
		const DIRECTORIES = new Set(['rebase-merge', 'rebase-apply', 'sequencer']);
		const make = (name: string): void => {
			if (DIRECTORIES.has(name)) mkdirSync(gitPath(name), { recursive: true });
			else writeFileSync(gitPath(name), `${R.head()}\n`);
		};
		for (const s of OPERATION_STATES) {
			make(s.name);
			expect(operationInProgress(port), s.name).toEqual(s);
			rmSync(gitPath(s.name), { recursive: true, force: true });
		}
		make('sequencer');
		make('CHERRY_PICK_HEAD');
		expect(operationInProgress(port)?.name, 'a pick stopped among several: the first in the order, named alone').toBe('CHERRY_PICK_HEAD');
		rmSync(gitPath('CHERRY_PICK_HEAD'));
		expect(operationInProgress(port)?.name, 'the stop committed by hand, the picks still in progress').toBe('sequencer');
		rmSync(gitPath('sequencer'), { recursive: true, force: true });
		R.git('checkout', '-q', '-b', 'side');
		R.write('src/side.ts', 'export const s = 1;\n');
		R.commit('side');
		R.git('checkout', '-q', 'main');
		R.git('merge', '-q', '--no-ff', '--no-commit', 'side');
		expect(operationInProgress(port)?.name, "git's own merge, stopped before its commit").toBe('MERGE_HEAD');
		R.git('merge', '--abort');
		expect(operationInProgress(port), 'the merge aborted').toBeUndefined();
		expect(bisectInProgress(port), 'no bisect').toBe(false);
		R.git('bisect', 'start');
		expect(existsSync(gitPath('BISECT_LOG')), 'git bisect start writes BISECT_LOG').toBe(true);
		expect(bisectInProgress(port), 'a bisect in progress').toBe(true);
		R.git('bisect', 'reset');
		expect(bisectInProgress(port), 'the bisect reset').toBe(false);
	});

	it("§6 READING TREE — one reading of HEAD's tree (or the index): the record folders one deep that hold a sweep.json, their regular files by name, an entry that is not a regular file, a sweep-* folder without a sweep.json, a file that is not a record's at any depth, every regular file the guard reads; the versions with their adders, proper, whole, first and approved; and the sweep's own record among them", () => {
		const R = jpwbRepo('tree');
		const layout = R.git('rev-list', '--max-parents=0', 'HEAD').trim();
		const code = R.head();
		const A = wholeRecord('first', '2026-11-18T09:00:00.000Z', code);
		const C = wholeRecord('write', '2026-11-19T09:00:00.000Z', code);
		const D = wholeRecord('write', '2026-11-20T09:00:00.000Z', code);
		const legacy = 'sweep-2026-11-21';
		writeRecord(R, A);
		const first = R.commit('the first record, whole', [RECORDS_DIR]);
		R.write(`${RECORDS_DIR}/${A.folder}/notes.txt`, "not a record's file\n");
		writeRecord(R, C, ['README.md']);
		writeRecord(R, D);
		R.write(`${RECORDS_DIR}/${D.folder}/sub/deep.txt`, 'a deeper file\n');
		R.write(`${RECORDS_DIR}/${legacy}/run.json`, '{}\n');
		R.write(`${RECORDS_DIR}/cycle-6-dispositions.json`, '{}\n');
		R.git('add', '--', RECORDS_DIR);
		const link = R.hashObject('README.md');
		R.indexEntry('120000', link, `${RECORDS_DIR}/${C.folder}/README.md`);
		const second = R.commitIndex('a note beside the first, two more records, a legacy folder, and a file of the records folder itself');
		const blobOf = (p: string): string => R.git('rev-parse', `HEAD:./${RECORDS_DIR}/${p}`).trim();
		const files = (folder: string, names: readonly string[]): Record<string, string> => Object.fromEntries(names.map((n) => [n, blobOf(`${folder}/${n}`)]));
		const reading = noThrow('read: no error', () => readHistory(gitPort(R.root)));
		const maps = (m: ReadonlyMap<string, ReadonlyMap<string, string>>): Record<string, Record<string, string>> => Object.fromEntries([...m].map(([k, v]) => [k, Object.fromEntries(v)]));
		expect(reading.adds, "each sweep.json added, newest first, each commit's in git's order").toEqual([
			{ commit: second, folder: C.folder, blob: blobOf(`${C.folder}/sweep.json`) },
			{ commit: second, folder: D.folder, blob: blobOf(`${D.folder}/sweep.json`) },
			{ commit: first, folder: A.folder, blob: blobOf(`${A.folder}/sweep.json`) }
		]);
		expect(Object.fromEntries(reading.folderAdders), 'each folder one deep, with each commit that adds a file of it, newest first; cycle-6 too, which holds no record').toEqual({
			[A.folder]: [second, first],
			[C.folder]: [second],
			[D.folder]: [second],
			[legacy]: [second],
			'cycle-6': [layout]
		});
		expect(maps(reading.tree), "the record folders of HEAD's tree, their regular files one deep").toEqual({
			[A.folder]: files(A.folder, ['README.md', 'notes.txt', 'results.json', 'run.json', 'sweep.json']),
			[C.folder]: files(C.folder, ['results.json', 'run.json', 'sweep.json']),
			[D.folder]: files(D.folder, ['README.md', 'results.json', 'run.json', 'sweep.json'])
		});
		expect(Object.fromEntries(reading.irregular), 'an entry that is not a regular file').toEqual({ [C.folder]: ['README.md'] });
		expect(reading.missing, 'a sweep-* folder that holds no sweep.json').toEqual([legacy]);
		expect(Object.fromEntries(reading.others), "files that are not a record's, at any depth").toEqual({ [A.folder]: ['notes.txt'], [D.folder]: ['sub/deep.txt'] });
		expect(maps(reading.guarded), 'every regular file of a record or sweep-* folder, at any depth').toEqual({
			[A.folder]: files(A.folder, ['README.md', 'notes.txt', 'results.json', 'run.json', 'sweep.json']),
			[C.folder]: files(C.folder, ['results.json', 'run.json', 'sweep.json']),
			[D.folder]: files(D.folder, ['README.md', 'results.json', 'run.json', 'sub/deep.txt', 'sweep.json']),
			[legacy]: files(legacy, ['run.json'])
		});
		expect(reading.text(blobOf(`${legacy}/run.json`)), "a guarded file's text").toBe('{}\n');
		expect(
			[...reading.versions.values()].map((v) => [v.folder, v.adders, v.why]),
			'the versions, by (folder, blob), each with its adders'
		).toEqual([
			[C.folder, [second], undefined],
			[D.folder, [second], undefined],
			[A.folder, [first], undefined]
		]);
		const versionOf = (folder: string): RecordVersion => [...reading.versions.values()].find((v) => v.folder === folder) as RecordVersion;
		expect(reading.whole(versionOf(A.folder)), "whole at the newest candidate: a regular file more is not WHOLE's").toBe(second);
		expect(reading.whole(versionOf(C.folder)), 'its README.md a symlink: not whole').toBeUndefined();
		expect(reading.whole(versionOf(D.folder)), 'a sub-folder: not whole').toBeUndefined();
		expect(reading.proper().map((v) => v.folder), 'the proper versions').toEqual([C.folder, D.folder, A.folder]);
		expect(reading.firsts().map((v) => v.folder), 'the proper, whole first versions').toEqual([A.folder]);
		expect(reading.approved()?.folder, 'APPROVED: the only one').toBe(A.folder);
		expect(
			reading.treeRecords().map((t) => [t.folder, t.rec.startedAt, Object.fromEntries(t.files)]),
			"the proper records of HEAD's tree, by startedAt then folder"
		).toEqual([
			[A.folder, A.rec.startedAt, files(A.folder, ['README.md', 'notes.txt', 'results.json', 'run.json', 'sweep.json'])],
			[C.folder, C.rec.startedAt, files(C.folder, ['results.json', 'run.json', 'sweep.json'])],
			[D.folder, D.rec.startedAt, files(D.folder, ['README.md', 'results.json', 'run.json', 'sweep.json'])]
		]);
		R.git('rm', '-r', '-q', '--cached', '--', `${RECORDS_DIR}/${D.folder}`);
		expect([...readHistory(gitPort(R.root), { tree: 'INDEX' }).tree.keys()], "the index's record folders").toEqual([A.folder, C.folder]);
		expect([...readHistory(gitPort(R.root)).tree.keys()], "HEAD's, as before").toEqual([A.folder, C.folder, D.folder]);
		const E = wholeRecord('write', '2026-12-18T09:00:00.000Z', code);
		const withE = readHistory(gitPort(R.root), { extra: { folder: E.folder, rec: E.rec } });
		expect(withE.proper().at(-1), "the sweep's own record, before it is committed: a proper version with no blob yet").toEqual({ folder: E.folder, blob: '', adders: [], rec: E.rec, why: undefined });
		expect(withE.treeRecords().map((t) => t.folder), 'and a record of the tree, the newest').toEqual([A.folder, C.folder, D.folder, E.folder]);
		expect(withE.firsts().map((v) => v.folder), 'a write is no first').toEqual([A.folder]);
		const F = wholeRecord('first', '2026-12-19T09:00:00.000Z', code);
		const withF = readHistory(gitPort(R.root), { extra: { folder: F.folder, rec: F.rec } });
		expect(withF.firsts().map((v) => v.folder), "the sweep's own first beside the one committed").toEqual([A.folder, F.folder]);
		expect(withF.approved(), 'two firsts: none approved').toBeUndefined();
	});
});

// ── The CONTROL on git, over records the tests write themselves (S4; Design F §6) ──────────────────────────────────
//
// `jpwbRepo` v3, as far as the check needs it: a data commit made by hand, as `--first` makes it (its record, the
// baseline and the page's cycle lines as the history reader renders them, and BASE-001 naming the approved record),
// before `--first` exists. Each fixture that makes one asserts its CONTROL green first (risk B13: a broken fixture shows
// at once).

describe("the CONTROL on git, over records the tests write themselves: the environment and the reading first, then clauses 1 to 6 and clause 7's BASE-001, each red with its way out (S4; Design F §6)", () => {
	it('ENV-6 CHECK — a shallow clone is refused alone, in one problem, and the check asks nothing of the history: the environment returns first', () => {
		const { R } = dataCommitted('envshallow');
		const C = R.clone('envshallowc', '--depth', '1');
		expect(C.git('rev-parse', '--is-shallow-repository'), 'the fixture is shallow').toBe('true\n');
		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		expect(control(C, recording(gitPort(C.root), asked)), 'a shallow clone').toEqual([`ENV: ${SHALLOW_CLONE}`]);
		expect(asked.length, 'the environment was asked').toBeGreaterThan(0);
		expect(
			asked.filter((q) => ['log', 'ls-tree', 'cat-file'].some((c) => q.args.includes(c))).map((q) => q.args.join(' ')),
			'no question of the history, its trees or its blobs'
		).toEqual([]);
	});

	it('ENV-1 CHECK — a listed blob git cannot give stops the check with the one READ: problem that names it, never an absent version', () => {
		const { R, w } = dataCommitted('envread');
		const port = gitPort(R.root);
		const blob = R.git('rev-parse', `HEAD:./${RECORDS_DIR}/${w.folder}/sweep.json`).trim();
		const text = w.files['sweep.json'] ?? '';
		const losing: GitPort = {
			...port,
			bytes: (args, input) => {
				const out = port.bytes(args, input);
				return args[0] === 'cat-file' ? Buffer.from(out.toString('latin1').replace(`${blob} blob ${Buffer.byteLength(text)}\n${text}\n`, `${blob} missing\n`), 'latin1') : out;
			}
		};
		expect(noThrow('the check returns its verdict', () => control(R, losing)), 'one READ: problem, naming the blob').toEqual([`READ: git cannot give the blob ${blob}: it answered "${blob} missing"`]);
	});

	it("ENV-1 CHECK WHOLE — a listed blob git cannot give at a candidate, which WHOLE reads only when a clause asks it, after the history, the tree and the first batch, stops the check with the same one READ: problem, never a throw: a record gone from HEAD's tree, its run.json lost at the commit that holds it whole", () => {
		const { R, w: A } = dataCommitted('envreadwhole');
		const B = wholeRecord('write', '2026-12-18T09:00:00.000Z', R.head(), XY_RESULTS);
		writeRecord(R, B);
		writeDerived(R, [A, B]);
		const later = R.commit('a later record', dataPaths([B]));
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${B.folder}`);
		writeDerived(R, [A], [A, B]);
		R.commit("the later record's folder deleted", [RECORDS_DIR, BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
		expect(control(R), "read plainly: 2e's red, whose WHOLE reads the later record's files at its candidate").toEqual([recordsStay(B.folder, later)]);
		const blob = R.git('rev-parse', `${later}:./${RECORDS_DIR}/${B.folder}/run.json`).trim();
		expect(R.git('ls-tree', '-r', 'HEAD', '--', RECORDS_DIR), "the blob is in no file of HEAD's tree: only WHOLE, at the candidate, asks it").not.toContain(blob);
		const port = gitPort(R.root);
		const text = B.files['run.json'] ?? '';
		const losing: GitPort = {
			...port,
			bytes: (args, input) => {
				const out = port.bytes(args, input);
				return args[0] === 'cat-file' ? Buffer.from(out.toString('latin1').replace(`${blob} blob ${Buffer.byteLength(text)}\n${text}\n`, `${blob} missing\n`), 'latin1') : out;
			}
		};
		expect(noThrow('the check returns its verdict', () => control(R, losing)), 'one READ: problem, naming the blob').toEqual([`READ: git cannot give the blob ${blob}: it answered "${blob} missing"`]);
	});

	it('ENV-2 CHECK — one run of the check asks git each question once of its own accord: through a port with no answeringOnce, the history, the trees and each candidate are asked once, though 2b, 2e and clause 3 each ask WHOLE', () => {
		const { R, w: A } = dataCommitted('envonce');
		const B = wholeRecord('write', '2026-12-18T09:00:00.000Z', R.head(), XY_RESULTS);
		writeRecord(R, B);
		writeDerived(R, [A, B]);
		const later = R.commit('a later record', dataPaths([B]));
		R.git('rm', '-q', '--', `${RECORDS_DIR}/${A.folder}/README.md`);
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${B.folder}`);
		writeDerived(R, [A], [A, B]);
		R.commit("the first record's README.md deleted, and the later record's folder", [RECORDS_DIR, BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		expect(control(R, recording(gitPort(R.root), asked)), "2b's and 2e's reds, whose ways out ask WHOLE").toEqual([
			notProperOrWhole(A.folder, 'its README.md is missing', WHOLE_SOMEWHERE),
			recordsStay(B.folder, later)
		]);
		expect(asked.filter((q) => JSON.stringify(q.args) === JSON.stringify(SPELLED_QUERY)).length, 'the history asked').toBe(1);
		expect(asked.filter((q) => q.args[0] === 'ls-tree' && !q.args.includes('-r')).length, "the candidates' folders asked").toBeGreaterThan(0);
		const questions = asked.map((q) => JSON.stringify(q));
		expect(
			questions.filter((q, i) => questions.indexOf(q) !== i),
			'no question twice'
		).toEqual([]);
	});

	it('ENV-5 CHECK — the check reads the checkout it runs in, whatever index or pathspec variables a hook, rebase -x or an alias hands it: handed GIT_INDEX_FILE, at a missing file, and GIT_ICASE_PATHSPECS=1, it reads a green data commit green, and a sparse checkout from its own index', () => {
		const { R } = dataCommitted('envhanded');
		const handed = { GIT_INDEX_FILE: scratchPath('no-index-'), GIT_ICASE_PATHSPECS: '1' };
		const withHanded = <T>(body: () => T): T => {
			const was = Object.fromEntries(Object.keys(handed).map((k) => [k, process.env[k]]));
			Object.assign(process.env, handed);
			try {
				return body();
			} finally {
				for (const [k, v] of Object.entries(was)) {
					if (v === undefined) delete process.env[k];
					else process.env[k] = v;
				}
			}
		};
		// Handed GIT_ICASE_PATHSPECS, git ls-tree refuses the records folder's pathspec ("pathspec magic not supported by
		// this command: 'icase'"); handed GIT_INDEX_FILE, git ls-files reads an empty index and finds no file left out.
		const verdict = (what: string): string[] => noThrow(`${what}: handed them, the check returns its verdict`, () => withHanded(() => control(R)));
		expect(verdict('a green data commit'), 'a green data commit').toEqual([]);
		R.sparse([OPERATIONS_PAGE]);
		expect(R.git('ls-files', '-v', '--', OPERATIONS_PAGE), "the page left out: the checkout's own index tags it S").toBe(`S ${OPERATIONS_PAGE}\n`);
		expect(verdict('the page left out'), "the page left out, as the checkout's own index says").toEqual([envSparse(OPERATIONS_PAGE)]);
		expect(existsSync(handed.GIT_INDEX_FILE), 'no index was written where the variable pointed').toBe(false);
	});

	it("S0 — the data commit's first record is read from HEAD's history, and the baseline is what it found: the check green, each identity held as many times as the record found it", () => {
		const { R } = dataCommitted('s0');
		expect(heldNow(R), 'held as the record found').toEqual(XY_HELD);
		const findings = (JSON.parse(R.read(BASELINE_FILE) ?? '{}') as BaselineFile).findings.map((f) => [f.rule, f.code, f.count]);
		expect(findings, "the baseline's findings, each the record's").toEqual([
			['S1', 'constx=1;', 1],
			['S2', 'consty=2;', 1]
		]);
	});

	it("GO-1 — in the real layout, two folders below the repository's top, the history's answer gives each record's path from the JPWB root, and the same under the user's diff.relative=true", () => {
		const { R } = dataCommitted('go1');
		expect(R.git('rev-parse', '--show-prefix'), 'the JPWB root, two folders below the top').toBe(`${JPWB_PREFIX}\n`);
		const additions = (): Addition[] => parseAdditions(gitPort(R.root).bytes(historyQueryArgs()));
		const before = additions();
		expect(before.length, 'the query lists the records and cycle-6').toBeGreaterThan(5);
		expect(
			before.filter((a) => !a.path.startsWith(`${RECORDS_DIR}/`)).map((a) => a.path),
			'every path from the JPWB root'
		).toEqual([]);
		R.git('config', 'diff.relative', 'true');
		expect(additions(), "the same under the user's diff.relative=true").toEqual(before);
		expect(control(R), "the check, under the user's diff.relative=true").toEqual([]);
	});

	it('GO-3 (b) bytes — a record whose code holds characters beyond ASCII is read as bytes, split by the sizes git gives, then decoded: the check green, each identity whole', () => {
		const results: RunResults = { 'src/a.ts': analysedResult(runFinding('typescript:S1', 1, 'const s = "café — ok";'), runFinding('typescript:S2', 2, 'const y = 2;')) };
		const { R } = dataCommitted('go3b', results, 'const s = "café — ok";\nconst y = 2;\n');
		expect(heldNow(R), 'each identity whole').toEqual({ 'S1 consts="café—ok";': 1, 'S2 consty=2;': 1 });
	});

	it('RDG-10 CTRLPATH — a path under the records folder that holds 0x01 is taken whole, and every entry of the history keeps its own commit: the answer is read in order, never split at 0x01; the check stays green', () => {
		const { R, w } = dataCommitted('ctrlpath');
		const blob = R.git('rev-parse', `HEAD:./${RECORDS_DIR}/${w.folder}/sweep.json`).trim();
		const odd = `${RECORDS_DIR}/odd${SOH}name/x.json`;
		const added = R.tryGit('-c', 'core.protectNTFS=false', 'update-index', '--add', '--cacheinfo', `100644,${blob},${JPWB_PREFIX}${odd}`);
		expect(added.status, `git takes a path holding 0x01 into the index: ${added.err}`).toBe(0);
		const at = R.commitIndex('a path holding 0x01');
		const additions = parseAdditions(gitPort(R.root).bytes(historyQueryArgs()));
		expect(
			additions.filter((a) => a.path.includes(SOH)),
			'the path, whole, under its own commit'
		).toEqual([{ commit: at, blob, mode: '100644', path: odd }]);
		expect(
			additions.filter((a) => !/^[0-9a-f]{40}$/.test(a.commit)),
			'every entry under a commit of 40 hex digits'
		).toEqual([]);
		expect(control(R), 'a folder that holds no sweep.json one deep is no record').toEqual([]);
	});

	it('UTF8 — a sweep.json that is not UTF-8 does not parse: not proper and no evidence, its folder red with its way out, git rm -r it, never a read error; removed, its blob in history is no evidence, and the check is green', () => {
		const { R } = dataCommitted('utf8');
		const folder = 'sweep-2026-12-01-abcdef12';
		R.write(`${RECORDS_DIR}/${folder}/sweep.json`, Buffer.concat([Buffer.from('{"schema": "jpwb-sonar-sweep/1", "code": "caf'), Buffer.from([0xe9]), Buffer.from('"}\n')]));
		R.commit('a sweep.json in Windows-1252', [RECORDS_DIR]);
		expect(control(R), 'not proper: it does not parse').toEqual([notProperOrWhole(folder, 'it does not parse', NAMED_BY_NONE)]);
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${folder}`);
		R.commitIndex('the folder removed');
		expect(control(R), 'removed: its blob in history is no evidence, never a read error').toEqual([]);
	});

	it("GITLINK — a gitlink at a record folder's sweep.json in HEAD's tree is named, not a regular file, with its way out, never a read error; removed, the check is green: the query never listed it", () => {
		const { R, code } = dataCommitted('gitlink');
		const folder = 'sweep-2026-12-01-abcdef12';
		R.indexEntry('160000', code, `${RECORDS_DIR}/${folder}/sweep.json`);
		R.commitIndex("a gitlink at a record folder's sweep.json");
		// The work tree as HEAD holds it: git checks a gitlink out as an empty folder. With no folder there, git lists the
		// gitlink as deleted in the work tree, and 6.2a names it beside 2b's red (F:L679-680), as the model's run does.
		R.git('checkout', '--', `${RECORDS_DIR}/${folder}/sweep.json`);
		expect(R.git('status', '--porcelain', '--untracked-files=all'), 'the work tree as HEAD holds it').toBe('');
		expect(control(R), 'a gitlink at sweep.json').toEqual([`RECORDS: ${folder} holds sweep.json, not a regular file (a symlink or a gitlink): git rm it`]);
		R.git('rm', '-q', '--cached', '--', `${RECORDS_DIR}/${folder}/sweep.json`);
		R.commitIndex('the gitlink removed');
		expect(control(R), 'removed').toEqual([]);
	});

	it('RDG-9 CASERENAME — the JPWB root\'s folders renamed in case on disk are refused alone, before any clause, with "rename them back"', () => {
		const { R } = dataCommitted('caserename');
		renameSync(join(R.top, 'JanumiCode'), join(R.top, 'jc-tmp'));
		renameSync(join(R.top, 'jc-tmp'), join(R.top, 'janumicode'));
		const renamed = join(R.top, 'janumicode', 'janumiprofessionalworkbench');
		expect(controlProblems(gitPort(renamed), { today: CONTROL_DAY }), 'renamed in case').toEqual([
			`ENV: the JPWB root's folders on disk differ in case from the tree's (git rev-parse --show-prefix gives janumicode/janumiprofessionalworkbench/): rename them back to ${JPWB_PREFIX}`
		]);
	});

	it('SPLITFIRST — the data commit made in two commits, its sweep.json with the baseline, the page and the register first and the rest of its folder after: the first record is whole at the second, and APPROVED; the check green', () => {
		const R = jpwbRepo('splitfirst');
		R.write('src/a.ts', XY_SOURCE);
		const code = R.commit('code', ['src/a.ts']);
		const w = wholeRecord('first', '2026-11-18T09:00:00.000Z', code, XY_RESULTS);
		const dir = `${RECORDS_DIR}/${w.folder}`;
		writeRecord(R, w);
		writeDerived(R, [w]);
		const half = R.commit('the data commit, half', [`${dir}/sweep.json`, BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
		const rest = R.commit('the data commit, the rest', [dir]);
		expect(control(R), 'green').toEqual([]);
		const reading = readHistory(gitPort(R.root));
		const approved = reading.approved();
		expect([approved?.folder, approved?.adders], "APPROVED: the record, its sweep.json added by the first half").toEqual([w.folder, [half]]);
		expect(approved === undefined ? undefined : reading.whole(approved), 'whole at the second').toBe(rest);
	});

	it("(e) APPROVED WAYS — two first records, one a probe's committed by mistake and on a remote branch: APPROVED names each with its blob, the reset of the last commit, and, if a remote branch holds it, tell the lead, never a printed deletion (Design F 8.4); once reset away, green (PUSHEDFIRST)", () => {
		const R = jpwbRepo('pushedfirst');
		R.write('src/a.ts', XY_SOURCE);
		const code = R.commit('code', ['src/a.ts']);
		const probe = wholeRecord('first', '2026-11-17T09:00:00.000Z', code, XY_RESULTS);
		const real = wholeRecord('first', '2026-11-18T09:00:00.000Z', code, XY_RESULTS);
		writeRecord(R, real);
		writeDerived(R, [real]);
		R.commit('the data commit', dataPaths([real]));
		expect(control(R), 'the data commit').toEqual([]);
		writeRecord(R, probe);
		R.commit("a probe's first record committed by mistake", [`${RECORDS_DIR}/${probe.folder}`]);
		R.git('update-ref', 'refs/remotes/origin/work', R.head());
		const blobOf = (r: FixtureRecord): string => R.git('rev-parse', `HEAD:./${RECORDS_DIR}/${r.folder}/sweep.json`).trim();
		const approved = control(R).filter((p) => p.startsWith('APPROVED:'));
		expect(approved, 'APPROVED: each first record with its blob, and the ways out').toEqual([
			`APPROVED: 2 first records (${probe.folder}:${short(blobOf(probe))}, ${real.folder}:${short(blobOf(real))}): if one was committed by mistake and no line has merged it, take its commit out of this branch's history (the last commit: git reset --keep HEAD~1), and, if a remote branch holds it, tell the lead, so that no line merges it later; once a line has merged it, no command clears this: the sponsor rules which one BASE-001 approved, and a package records it`
		]);
		expect(approved[0], 'the reset, then the lead told of a remote branch that holds it').toMatch(/git reset --keep HEAD~1\b.*if a remote branch holds it, tell the lead/);
		expect(approved[0], 'no way out prints a deletion on a remote').not.toMatch(/--delete/);
		R.git('reset', '-q', '--keep', 'HEAD~1');
		R.git('update-ref', '-d', 'refs/remotes/origin/work');
		expect(control(R), 'reset away, and its remote branch deleted').toEqual([]);
	});

	it('§6.1 BEFORE — before any proper record, a baseline file, in the work tree or committed, is red with "delete it", and a baseline the register lists is red with "take BASE-001\'s item out"', () => {
		const R = jpwbRepo('before');
		expect(control(R), "S4's code commit: no record, no baseline, no BASE item").toEqual([]);
		const STRAY = 'BEFORE: a baseline file, and no record: delete it (git rm it if HEAD holds it)';
		const LISTED = "BEFORE: the register lists a baseline, and no record: take BASE-001's item out of the register";
		R.write(BASELINE_FILE, '{}\n');
		// Uncommitted, it is 6.2a's too, which names the way out that works where HEAD holds none (W6-6).
		expect(control(R), 'a baseline file in the work tree: 6.2a, then clause 1, each with its way out').toEqual([
			STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.none),
			STRAY
		]);
		R.commit('a baseline committed', [BASELINE_FILE]);
		expect(control(R), 'committed').toEqual([STRAY]);
		setBaselines(R, [base001('sweep-2026-11-18-aaaaaaaa')]);
		R.commit('BASE-001 listed', [REGISTER_FILE]);
		expect(control(R), 'and BASE-001 listed').toEqual([STRAY, LISTED]);
		R.git('rm', '-q', '--', BASELINE_FILE);
		R.commitIndex('the baseline deleted');
		expect(control(R), 'BASE-001 listed alone').toEqual([LISTED]);
	});

	it('§6.1 F-8 — once a proper record exists, the baseline file and the register\'s BASE-001 must exist: each missing is red with its way out', () => {
		const { R, data } = dataCommitted('f8');
		R.git('rm', '-q', '--', BASELINE_FILE);
		R.commitIndex('the baseline deleted');
		expect(control(R), 'no baseline file').toEqual([`F-8: a proper record exists, and no baseline file: ${FIT_WRITE}`]);
		R.git('reset', '-q', '--hard', data);
		setBaselines(R, []);
		R.commit('BASE-001 taken out', [REGISTER_FILE]);
		expect(control(R), 'no BASE-001').toEqual([`F-8: a proper record exists, and the register lists no BASE-001: ${ITEM_BACK}`]);
	});

	it("§6.2b AS ADDED — each record folder of HEAD's tree holds exactly the four files, each a regular file, and is proper and whole as HEAD's tree holds it, its sweep.json listed at that path; a sweep-* folder holds a sweep.json: each red names its way out", () => {
		const { R, data, w } = dataCommitted('asadded');
		const dir = `${RECORDS_DIR}/${w.folder}`;
		R.write(`${dir}/notes.txt`, "an editor's note\n");
		R.commit('a fifth file', [dir]);
		expect(control(R), "a file that is not a record's").toEqual([`RECORDS: ${w.folder} holds notes.txt, not a record's file (a record folder holds exactly run.json, results.json, sweep.json and README.md): git rm it`]);
		R.git('reset', '-q', '--hard', data);
		R.git('rm', '-q', '--', `${dir}/README.md`);
		R.commitIndex('its README.md deleted');
		expect(control(R), 'not whole as HEAD holds it, and whole at the data commit').toEqual([notProperOrWhole(w.folder, 'its README.md is missing', WHOLE_SOMEWHERE)]);
		R.git('reset', '-q', '--hard', data);
		const legacy = 'sweep-2026-11-21';
		R.write(`${RECORDS_DIR}/${legacy}/run.json`, '{}\n');
		R.commit('a sweep-* folder without a sweep.json', [RECORDS_DIR]);
		expect(control(R), 'a sweep-* folder without a sweep.json').toEqual([
			`RECORDS: ${legacy} holds files and no sweep.json: if a rule ignores it, git check-ignore -v -- ${RECORDS_DIR}/${legacy}/sweep.json, then git add -f; if the work tree holds it untracked and not ignored, 6.2a's way out for it, which 6.2a names; otherwise git rm -r the folder`
		]);
		R.git('reset', '-q', '--hard', data);
		R.write(`${dir}/sweep.json`, `${JSON.stringify(w.rec, null, 2)}\n`);
		R.commit('its sweep.json written again in another layout', [dir]);
		expect(control(R), 'proper and whole, but its blob no commit added there').toEqual([notListed(w.folder)]);
		R.git('reset', '-q', '--hard', data);
		const B = wholeRecord('write', '2026-12-18T09:00:00.000Z', data, XY_RESULTS);
		writeRecord(R, B, ['README.md']);
		writeDerived(R, [w, B]);
		R.commit('a later record committed without its README.md', dataPaths([B]));
		expect(control(R), 'whole at no listed commit').toEqual([notProperOrWhole(B.folder, 'its README.md is missing', WHOLE_NOWHERE)]);
	});

	it('GO-7 — the check reads the records through git, so a sparse checkout that leaves out the records folder is green; two record folders whose names differ only in case are red, with git rm -r --cached the stray one, and green once it is done', () => {
		const { R, w } = dataCommitted('go7');
		R.sparse([`${RECORDS_DIR}/`]);
		expect(R.git('ls-files', '-v', '--', `${RECORDS_DIR}/${w.folder}/sweep.json`).slice(0, 2), 'the records folder left out').toBe('S ');
		expect(control(R), 'a sparse checkout without the records folder').toEqual([]);
		expect(fitRefused(R, 'a sparse checkout without the records folder'), '--fit refused, with its way out: it puts record folders back there').toBe(FIT_SAYS.sparseRecords);
		R.git('sparse-checkout', 'disable');
		const blob = R.git('rev-parse', `HEAD:./${RECORDS_DIR}/${w.folder}/sweep.json`).trim();
		const twin = w.folder.toUpperCase();
		R.indexEntry('100644', blob, `${RECORDS_DIR}/${twin}/sweep.json`);
		R.commitIndex('a record folder differing only in case');
		expect(control(R), 'two record folders that differ only in case').toEqual([
			notProperOrWhole(twin, `its folder is ${twin}; its date and commit name it ${w.folder}`, NAMED_BY_NONE),
			`RECORDS: the record folders ${twin}, ${w.folder} differ only in case: git rm -r --cached the stray one`
		]);
		R.git('rm', '-r', '-q', '--cached', '--', `${RECORDS_DIR}/${twin}`);
		R.commitIndex('the stray folder taken out of the index');
		expect(control(R), 'git rm -r --cached the stray one, committed').toEqual([]);
	});

	it('GO-8 — a sweep.json two folders deep is no record; a version of a jpwb-sonar-sweep schema this reader does not know, one deep, is red wherever it is (the reader)', () => {
		const { R } = dataCommitted('go8');
		R.write(`${RECORDS_DIR}/cycle-7/tools/fixtures/sweep.json`, '{"schema": "jpwb-sonar-sweep/0"}\n');
		R.commit('a tool fixture', [RECORDS_DIR]);
		expect(control(R), 'a sweep.json two folders deep').toEqual([]);
		const folder = 'sweep-2026-12-01-abcdef12';
		R.write(`${RECORDS_DIR}/${folder}/sweep.json`, '{"schema": "jpwb-sonar-sweep/9"}\n');
		R.commit('an unknown schema, one deep', [RECORDS_DIR]);
		const blob = R.git('rev-parse', `HEAD:./${RECORDS_DIR}/${folder}/sweep.json`).trim();
		expect(control(R), 'an unknown schema one deep').toEqual([
			notProperOrWhole(folder, UNKNOWN_SCHEMA, NAMED_BY_NONE),
			`RECORDS: ${folder}'s sweep.json ${short(blob)} is of a jpwb-sonar-sweep schema this reader does not know: red wherever it is, until a package gives this reader that schema`
		]);
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${folder}`);
		R.commitIndex('the folder removed');
		expect(control(R), 'removed from the tree: its version is still in history').toEqual([
			`RECORDS: ${folder}'s sweep.json ${short(blob)} is of a jpwb-sonar-sweep schema this reader does not know: red wherever it is, until a package gives this reader that schema`
		]);
	});

	it("§6.2e RECORDS STAY — each proper, whole version has a proper version of its folder in HEAD's tree, by name: a record deleted from the tree, or one whose sweep.json there is not proper, is red until --fit puts it back", () => {
		const { R, w: A } = dataCommitted('stay');
		const B = wholeRecord('write', '2026-12-18T09:00:00.000Z', R.head(), XY_RESULTS);
		writeRecord(R, B);
		writeDerived(R, [A, B]);
		const later = R.commit('a later record', dataPaths([B]));
		expect(control(R), 'two records').toEqual([]);
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${B.folder}`);
		writeDerived(R, [A], [A, B]);
		R.commit("the later record's folder deleted", [RECORDS_DIR, BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
		expect(control(R), 'deleted from the tree').toEqual([recordsStay(B.folder, later)]);
		R.git('reset', '-q', '--hard', later);
		R.write(`${RECORDS_DIR}/${B.folder}/sweep.json`, '{}\n');
		writeDerived(R, [A], [A, B]);
		R.commit("the later record's sweep.json emptied", [RECORDS_DIR, BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
		expect(control(R), "in the tree, its sweep.json not proper there").toEqual([
			notProperOrWhole(B.folder, `its schema is undefined, not ${SWEEP_SCHEMA}`, WHOLE_SOMEWHERE),
			recordsStay(B.folder, later)
		]);
	});

	it("§6.3 APPROVED — exactly one proper, whole first version exists, and BASE-001 names it by folder name: none whole is red, and BASE-001 naming another folder is red, with BASE-001's way out", () => {
		const R = jpwbRepo('approved');
		R.write('src/a.ts', XY_SOURCE);
		const code = R.commit('code', ['src/a.ts']);
		const w = wholeRecord('first', '2026-11-18T09:00:00.000Z', code, XY_RESULTS);
		writeRecord(R, w, ['README.md']);
		writeDerived(R, [w]);
		R.commit('a data commit without its README.md', dataPaths([w]));
		expect(control(R), 'no whole first record').toEqual([
			notProperOrWhole(w.folder, 'its README.md is missing', WHOLE_NOWHERE),
			NO_WHOLE_FIRST,
			blockNotGiven('approved', 'none'),
			textNotGiven("its approved block is not the records'")
		]);
		writeRecord(R, w);
		R.commit('its README.md committed', [`${RECORDS_DIR}/${w.folder}`]);
		expect(control(R), 'whole once its README.md is committed').toEqual([]);
		const other = 'sweep-2026-11-19-aaaaaaaa';
		setBaselines(R, [base001(other)]);
		R.commit('BASE-001 names another record', [REGISTER_FILE]);
		expect(control(R), 'BASE-001 names another folder').toEqual([
			`APPROVED: the approved record is ${w.folder}, and BASE-001 names ${other}: ${ITEM_BACK}`,
			`REGISTER: BASE-001: it names the record ${other}, and its baseline file's approved record is ${w.folder}: ${ITEM_BACK}`
		]);
	});

	it("§6.3 APPROVED NONE — clause 3's red for none names its way out (Design F 8.2 §6.3: the lead's ruling, measured by the sponsor's ruling of 2026-12-08, its words in the refusal), for each kind of proper first record that is not whole, its commit the last, which no line has merged: a sweep.json committed alone, and a record made by hand whose run's tree is not its commit (one uncommitted path at its run's end). Before the reset, APPROVED is red with that way out, and --first is refused before its scan, by the check's red, whole; then git reset --keep HEAD~1, as the way out says: the check is green, and --first writes", () => {
		type Kind = { readonly R: JpwbRepo; readonly w: FixtureRecord; readonly why: string };
		/** A fixture of one kind: its code committed; then a first record of that commit made by hand with `files`, the baseline, the page and BASE-001 as a data commit writes them, in one commit. */
		const made = (name: string, files: (w: FixtureRecord) => Readonly<Record<string, string>>, why: string): Kind => {
			const R = jpwbRepo(name);
			R.write('src/a.ts', XY_SOURCE);
			const code = R.commit('code', ['src/a.ts']);
			const w = wholeRecord('first', SWEPT_AT, code, XY_RESULTS);
			writeRecord(R, { folder: w.folder, files: files(w) });
			writeDerived(R, [w]);
			R.commit(`a data commit made by hand: ${why}`, dataPaths([w]));
			return { R, w, why };
		};
		const alone = made('approvednonealone', (w) => ({ 'sweep.json': w.files['sweep.json'] ?? '' }), 'its run.json is missing, or is not a JSON object');
		const listing = made(
			'approvednonelisting',
			(w) => ({ ...w.files, 'run.json': recordJson({ ...(JSON.parse(w.files['run.json'] ?? '{}') as Record<string, unknown>), tree: { head: w.rec.commit, uncommitted: ['src/a.ts'] } }) }),
			"its run's tree had 1 uncommitted path(s) at its end"
		);
		const redOf = (f: Kind): string[] => [notProperOrWhole(f.w.folder, f.why, WHOLE_NOWHERE), NO_WHOLE_FIRST, blockNotGiven('approved', 'none'), textNotGiven("its approved block is not the records'")];
		expect([control(alone.R), control(listing.R)], "each kind: 2b's red, then APPROVED's for none with its way out, and the blocks and the text that follow").toEqual([redOf(alone), redOf(listing)]);
		for (const f of [alone, listing]) {
			let spawned = 0;
			const seams = seamsAt(f.R, SWEPT_AT);
			const spawn: Spawn = (args) => {
				spawned += 1;
				return (seams.spawn as Spawn)(args);
			};
			const o = firstOn(f.R, { ...seams, spawn });
			expect([o.code, o.report.outcome, spawned], `${f.why}: refused before the scan, which never started: ${o.refused}`).toEqual([EXIT.REFUSED, 'refused', 0]);
			expect(o.report.reasons.join(' | '), `${f.why}: the check's refusal, whole`).toBe(`the check is red, and a sweep records only a tree the check holds green: ${redOf(f).join('; ')}`);
			f.R.git('reset', '-q', '--keep', 'HEAD~1');
			expect(control(f.R), `${f.why}: its commit taken out by the way out's reset: green`).toEqual([]);
			const again = firstOn(f.R, seamsAt(f.R, SWEPT_AT));
			expect(again.report.outcome, `${f.why}: --first again writes: ${again.refused}`).toBe('written');
		}
	});

	it("§6.4 BLOCKS — approved, lastSweep and notAnalysed are as §4 computes them: each block edited by hand is red, naming what the records give, beside clause 5's text", () => {
		const { R, w } = dataCommitted('blocks');
		const committed = R.read(BASELINE_FILE) ?? '';
		// Each hand edit committed, so that the reds are clause 4's and 5's alone: uncommitted, 6.2a names it too.
		const edit = (change: (b: Record<string, any>) => void): void => {
			const b = JSON.parse(committed) as Record<string, any>;
			change(b);
			R.write(BASELINE_FILE, `${JSON.stringify(b, null, '\t')}\n`);
			R.commit('a block of the baseline edited by hand', [BASELINE_FILE]);
		};
		edit((b) => {
			b.approved.count = 5;
		});
		expect(control(R), 'the approved count raised').toEqual([blockNotGiven('approved', w.folder), textNotGiven("its approved block is not the records'")]);
		edit((b) => {
			b.lastSweep.date = '2026-11-19';
		});
		expect(control(R), "lastSweep's date").toEqual([blockNotGiven('lastSweep', w.folder), textNotGiven("its lastSweep block is not the records'")]);
		edit((b) => {
			b.notAnalysed = [{ path: 'src/big.ts', kind: 'noFile' }];
		});
		expect(control(R), 'a file not analysed added').toEqual([blockNotGiven('notAnalysed', "lastSweep's list"), textNotGiven("its notAnalysed block is not the records'")]);
		R.write(BASELINE_FILE, committed);
		R.commit('the baseline put back', [BASELINE_FILE]);
		expect(control(R), 'put back').toEqual([]);
	});

	it("FB-1a — the baseline, compared as text with line endings read as LF, names an identity it lists twice as \"listed twice\", and --fit; written again with CR LF, it is green", () => {
		const { R } = dataCommitted('fb1a');
		const committed = R.read(BASELINE_FILE) ?? '';
		R.write(BASELINE_FILE, committed.replaceAll('\n', '\r\n'));
		expect(control(R), 'its text with CR LF line endings').toEqual([]);
		const b = JSON.parse(committed) as BaselineFile;
		R.write(BASELINE_FILE, `${JSON.stringify({ ...b, findings: [...b.findings, ...b.findings.slice(0, 1)] }, null, '\t')}\n`);
		R.commit('a second entry of one identity added by hand', [BASELINE_FILE]);
		expect(control(R), 'a second entry of one identity added, committed (uncommitted, 6.2a names it too)').toEqual([textNotGiven('S1 `constx=1;` is listed twice; the records give one entry')]);
		const o = fitOn(R);
		expect([o.code, o.report?.outcome], `--fit writes it again: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		R.commitIndex("--fit's output");
		expect([control(R), heldNow(R)], '--fit puts it back: green, each identity held as the record found it').toEqual([[], XY_HELD]);
	});

	it('FB-1c — a count raised by hand, committed, is red at once: the baseline names the first identity that differs, what the file holds and what the records give', () => {
		const { R } = dataCommitted('fb1c');
		const b = JSON.parse(R.read(BASELINE_FILE) ?? '{}') as BaselineFile;
		R.write(BASELINE_FILE, `${JSON.stringify({ ...b, findings: b.findings.map((f) => (f.rule === 'S2' ? { ...f, count: 2 } : f)) }, null, '\t')}\n`);
		R.commit('a count raised by hand', [BASELINE_FILE]);
		expect(control(R), 'raised').toEqual([textNotGiven('S2 `consty=2;`: the file holds 2, the records give 1')]);
	});

	it("§6.6 PAGE — between its two markers, read as text with CR LF read as LF, the page holds exactly the cycle lines of HEAD's tree's records: its markers missing, or a line not the records', is red with its way out; prose outside them, and CR LF, are not the check's", () => {
		const { R } = dataCommitted('page');
		const committed = R.read(OPERATIONS_PAGE) ?? '';
		R.write(OPERATIONS_PAGE, committed.replaceAll('\n', '\r\n').replace('Prose the page keeps.', 'Prose the page keeps, edited.'));
		expect(control(R), 'CR LF, and prose outside the markers').toEqual([]);
		R.write(OPERATIONS_PAGE, committed.replace(`${RECORDS_END}\n`, ''));
		expect(control(R), 'its end marker taken out').toEqual([MARKERS_MISSING]);
		R.write(OPERATIONS_PAGE, committed.replace('the first engine baseline, BASE-001', 'the first engine baseline'));
		R.commit('a cycle line edited by hand', [OPERATIONS_PAGE]);
		expect(control(R), 'a cycle line edited, committed (uncommitted, 6.2a names it too)').toEqual([PAGE_LINES]);
		rmSync(join(R.root, OPERATIONS_PAGE));
		expect(control(R), 'the page deleted').toEqual([MARKERS_MISSING]);
	});

	it("§6.7 BASE-001 — BASE-001 names this file and its record: another file is red, a record that is not its baseline file's approved record is red (S5's join), each with BASE-001's way out; a register that cannot be read is red", () => {
		const { R, w, data } = dataCommitted('base001');
		const other = 'verif/floors/another.baseline.json';
		setBaselines(R, [{ ...base001(w.folder), file: other }]);
		expect(control(R), 'another file').toEqual([`REGISTER: BASE-001 names the file "${other}", not ${BASELINE_FILE}: ${ITEM_BACK}`]);
		setBaselines(R, [base001(w.folder)]);
		const b = JSON.parse(R.read(BASELINE_FILE) ?? '{}') as Record<string, any>;
		const elsewhere = 'sweep-2026-11-19-aaaaaaaa';
		R.write(BASELINE_FILE, `${JSON.stringify({ ...b, approved: { ...b.approved, record: elsewhere } }, null, '\t')}\n`);
		R.commit("the baseline's approved record edited by hand", [BASELINE_FILE]);
		expect(control(R), "its record is not its baseline file's approved record, committed (uncommitted, 6.2a names it too)").toEqual([
			blockNotGiven('approved', w.folder),
			textNotGiven("its approved block is not the records'"),
			`REGISTER: BASE-001: it names the record ${w.folder}, and its baseline file's approved record is ${elsewhere}: ${ITEM_BACK}`
		]);
		R.git('reset', '-q', '--hard', data);
		const unnamed = base001(w.folder);
		delete unnamed.record;
		setBaselines(R, [unnamed]);
		// From Step 11 clause 7 runs S5's form as well (R19), which names the item's missing record in its own words.
		expect(control(R), 'BASE-001 names no record').toEqual([
			`APPROVED: the approved record is ${w.folder}, and BASE-001 names no record: ${ITEM_BACK}`,
			`REGISTER: BASE-001: it names no record, and its baseline file's approved record is ${w.folder}: ${ITEM_BACK}`,
			'REGISTER: BASE-001: "record" is missing: a baseline names the folder of the record it approves, sweep-<date>-<commit8> (Design F §9)'
		]);
		R.write(REGISTER_FILE, 'not a register\n');
		expect(control(R), 'a register that does not parse').toEqual([
			`REGISTER: ${REGISTER_FILE} cannot be read as S5's register (it does not parse as JSON): bun run sonar:exceptions --check names its form's faults`
		]);
	});
});

// ── 6.2a, COMMITTED: the stray rule, its helpers and its uses, each a build red (S4; Design F §6.2a, §6.1, §6.2b, §5.2) ──

/** A path under the records folder: a record folder, or a file of it. */
const recordPath = (folder: string, name?: string): string => `${RECORDS_DIR}/${folder}${name === undefined ? '' : `/${name}`}`;

/** A record's four files' paths, in the order git's status lists them (by bytes: README.md, results.json, run.json, sweep.json). */
const fourPaths = (folder: string): string[] => ['README.md', 'results.json', 'run.json', 'sweep.json'].map((n) => recordPath(folder, n));

/** 6.2a's verdict (`strayWay`) on a folder of a fixture's checkout, through the production wrappers, over one reading of HEAD's records. */
function strayOf(R: JpwbRepo, folder: string): StrayVerdict | undefined {
	const port = gitPort(R.root);
	return strayWay(port, readHistory(port), folder);
}

/** 6.2a's reds (`committedProblems`) on a fixture's checkout, through the production wrappers, over one reading of HEAD's records. */
function committedOf(R: JpwbRepo): string[] {
	const port = gitPort(R.root);
	return committedProblems(port, readHistory(port));
}

/** One of 6.2a's helpers asked of a fixture's checkout, over one reading of HEAD's records. */
function askedOf<T>(R: JpwbRepo, ask: (port: GitPort, reading: ReturnType<typeof readHistory>) => T): T {
	const port = gitPort(R.root);
	return ask(port, readHistory(port));
}

/** A first record of the data commit's code commit swept a day early (a probe's, `sweep-2026-11-17-<code8>`): a second first record once BASE-001's exists. */
const probeOf = (code: string): FixtureRecord => wholeRecord('first', '2026-11-17T09:00:00.000Z', code, XY_RESULTS);

/** A commit this clone does not hold: 40 lower-case hex digits that name no object. */
const UNHELD = 'abcdef12'.repeat(5);

/** One finding of `const x = 1;` on line 1 of src/a.ts: a record of a tree whose src/a.ts reads so. */
const X_ONLY: RunResults = { 'src/a.ts': analysedResult(runFinding('typescript:S1', 1, 'const x = 1;')) };

/** A fixture through its data commit, a branch `name` cut from it with one commit of its own (src/a.ts fixed), and main checked out again: that commit. */
function lineCommit(R: JpwbRepo, name: string): string {
	R.git('checkout', '-q', '-b', name);
	R.write('src/a.ts', 'const x = 1;\n');
	const commit = R.commit(`${name} fixes y`, ['src/a.ts']);
	R.git('checkout', '-q', 'main');
	return commit;
}

/** git's own spelling of a worktree's path (`git worktree list --porcelain`), for the one whose path ends with `name`. */
function worktreeAt(R: JpwbRepo, name: string): string {
	const line = R.git('worktree', 'list', '--porcelain')
		.split('\n')
		.find((l) => l.startsWith('worktree ') && l.endsWith(name));
	expect(line, `git lists the worktree ${name}`).toBeDefined();
	return (line ?? '').slice('worktree '.length);
}

/** 2b's red for files of a record folder of HEAD's tree that are not a record's (F:L697): `git rm` them. */
const notRecordsFile = (folder: string, names: string): string =>
	`RECORDS: ${folder} holds ${names}, not a record's file (a record folder holds exactly run.json, results.json, sweep.json and README.md): git rm it`;

/** A fixture through its data commit, with a note (notes.txt, not one of the four names) committed into BASE-001's record folder after the record, by mistake (2b's state). */
function noteAfterRecord(name: string): { readonly R: JpwbRepo; readonly note: string; readonly w: FixtureRecord } {
	const { R, w } = dataCommitted(name);
	const note = recordPath(w.folder, 'notes.txt');
	R.write(note, "an editor's note\n");
	R.commit('a note committed into the record folder by mistake', [note]);
	expect(control(R), "the note committed after the record: 2b's red for it").toEqual([notRecordsFile(w.folder, 'notes.txt')]);
	return { R, note, w };
}

/** A later --write record of HEAD committed without the files named in `lost` (lost before the commit), with the baseline and the page as the records give them. */
function laterRecordLosing(name: string, lost: readonly string[]): { readonly R: JpwbRepo; readonly B: FixtureRecord; readonly w: FixtureRecord } {
	const { R, w } = dataCommitted(name);
	const B = wholeRecord('write', WRITE_AT, R.head(), XY_RESULTS);
	writeRecord(R, B, lost);
	writeDerived(R, [w, B]);
	R.commit(`a later record committed without ${lost.join(' and ')}`, dataPaths([B]));
	return { R, B, w };
}

describe("6.2a, COMMITTED: the stray rule in Design F's order, its helpers, and its uses in clause 1, 2b and --fit, each red with its path and its own way out (S4; Design F §6.2a, §6.1, §6.2b, §5.2)", () => {
	it("§6.2a STRAY LISTED — case 1: a record folder HEAD's tree does not hold, whose sweep.json blob (git hash-object) the history lists at that path, is one --fit or git put back, BASE-001's own among them: commit it (the sweep's or --fit's output), never 'a second first record', staged or untracked (RESTOREFIRST's unit)", () => {
		const { R, data, w } = dataCommitted('straylisted');
		R.git('rm', '-r', '-q', '--', recordPath(w.folder));
		R.commitIndex("BASE-001's record folder removed by mistake");
		R.git('restore', `--source=${data}`, '--staged', '--worktree', '--', recordPath(w.folder));
		expect(strayOf(R, w.folder), "BASE-001's own record, put back as --fit puts it back, staged").toEqual({ kind: 'commit', words: STRAY_SAYS.commitOutput });
		R.git('rm', '-r', '-q', '--cached', '--', recordPath(w.folder));
		expect(strayOf(R, w.folder), 'the same blob, untracked').toEqual({ kind: 'commit', words: STRAY_SAYS.commitOutput });
	});

	it("§6.2a STRAY SCHEMA — case 2: a sweep.json of a jpwb-sonar-sweep schema this reader does not know, its commit HEAD's, in a folder HEAD's tree does not hold: a record of that schema's reader, commit it on the line whose reader wrote it, never here (W7-8's unit)", () => {
		const { R, data } = dataCommitted('strayschema');
		const later = wholeRecord('write', WRITE_AT, data, XY_RESULTS);
		writeRecord(R, { folder: later.folder, files: { ...later.files, 'sweep.json': recordJson({ ...later.rec, schema: 'jpwb-sonar-sweep/2' }) } });
		expect(strayOf(R, later.folder)).toEqual({ kind: 'there', words: STRAY_SAYS.newerSchema });
	});

	it("§6.2a STRAY SECOND FIRST — case 3: a proper first record while HEAD's history holds a proper version, its commit an ancestor of HEAD and its tree HEAD's outside the data commit's paths: not this tree's output, delete the folder, never commit it (STRAYFIRST's unit)", () => {
		const { R, code } = dataCommitted('straysecond');
		const probe = probeOf(code);
		writeRecord(R, probe);
		expect(strayOf(R, probe.folder)).toEqual({ kind: 'delete', words: STRAY_SAYS.secondFirst });
	});

	it("§6.2a STRAY OTHER FIRST — case 4: before any proper version, a first record of a commit whose tree differs from HEAD's outside the data commit's paths, or of a commit this clone does not hold, is another commit's: delete the folder; one of HEAD's tree is --first's own output, its data commit made in one commit or in two (the data commit's other paths committed before the record, one by one: the register, S5's page, the baseline and the page, and a file under the records folder that is no record's): commit it (the data commit), and still after a commit outside the JPWB root, which leaves its JPWB tree the same (PROBEFIRSTPRE's and DATATWO's units)", () => {
		const R = jpwbRepo('strayotherfirst');
		R.write('src/a.ts', XY_SOURCE);
		const k = R.commit('K: the code a probe swept', ['src/a.ts']);
		R.write('src/a.ts', 'const x = 1;\n');
		const m = R.commit("M: S4's final tree", ['src/a.ts']);
		const probe = probeOf(k);
		writeRecord(R, probe);
		expect(strayOf(R, probe.folder), "a probe's first record of the ancestor K").toEqual({ kind: 'delete', words: STRAY_SAYS.otherFirst(short(k)) });
		const lost = wholeRecord('first', '2026-11-16T09:00:00.000Z', UNHELD, XY_RESULTS);
		writeRecord(R, lost);
		expect(noThrow('the commit asked of first', () => strayOf(R, lost.folder)), 'a first record of a commit this clone does not hold').toEqual({ kind: 'delete', words: STRAY_SAYS.otherFirst(short(UNHELD)) });
		const own = wholeRecord('first', SWEPT_AT, m, X_ONLY);
		writeRecord(R, own);
		expect(strayOf(R, own.folder), "HEAD's own first record").toEqual({ kind: 'commit', words: STRAY_SAYS.commitData });
		setBaselines(R, [base001(own.folder)]);
		R.commit("the data commit's register item first", [REGISTER_FILE]);
		expect(strayOf(R, own.folder), 'its commit differs from HEAD in the register alone').toEqual({ kind: 'commit', words: STRAY_SAYS.commitData });
		R.write(EXCEPTIONS_PAGE, renderPage({ ...FIXTURE_REGISTER, baselines: [base001(own.folder)] } as unknown as Register));
		R.commit("S5's page, regenerated from the register", [EXCEPTIONS_PAGE]);
		expect(strayOf(R, own.folder), "in the register and S5's page: the data commit's first half").toEqual({ kind: 'commit', words: STRAY_SAYS.commitData });
		writeDerived(R, [own]);
		R.commit('the baseline and the page before the record', [BASELINE_FILE, OPERATIONS_PAGE]);
		expect(strayOf(R, own.folder), 'in the baseline and the page too').toEqual({ kind: 'commit', words: STRAY_SAYS.commitData });
		R.write(`${RECORDS_DIR}/cycle-6-dispositions.json`, '{"rows": []}\n');
		R.commit("E0's file, under the records folder and no record's", [`${RECORDS_DIR}/cycle-6-dispositions.json`]);
		expect(strayOf(R, own.folder), "in a file under the records folder that is no record's too").toEqual({ kind: 'commit', words: STRAY_SAYS.commitData });
		writeFileSync(join(R.top, 'outside.txt'), 'a file outside the JPWB root\n');
		R.git('add', '--', ':/outside.txt');
		R.git('commit', '-q', '-m', 'a commit outside the JPWB root');
		expect(strayOf(R, own.folder), 'a commit outside the JPWB root: its JPWB tree the same').toEqual({ kind: 'commit', words: STRAY_SAYS.commitData });
	});

	it("§6.2a STRAY UNHELD COMMIT — case 5: a proper write record of a commit this clone does not hold is a probe's or another clone's: delete the folder, never commit it; the commit's existence asked first, so no later test of it exits 128 (UNKNOWNCOMMIT's unit; B7-5)", () => {
		const { R } = dataCommitted('strayunheld');
		const other = wholeRecord('write', WRITE_AT, UNHELD, XY_RESULTS);
		writeRecord(R, other);
		expect(noThrow('the commit asked of first, never merge-base, diff or for-each-ref on it', () => strayOf(R, other.folder))).toEqual({ kind: 'delete', words: STRAY_SAYS.unheld(short(UNHELD)) });
	});

	it("§6.2a STRAY OWN TREE — case 6: a proper write record of HEAD, of an ancestor of HEAD, or of a commit whose tree differs from HEAD's only in the sweep's own outputs (its message amended; folded in by an amend, the page, then the sweep's baseline and page, then a file under the records folder that is no record's, then a file outside the JPWB root, which leaves the JPWB tree the same), is this tree's: commit it (the sweep's or --fit's output); a commit whose tree differs elsewhere is not (AMENDBEFORE's, STRAYANCESTOR's and FOLDAMEND's units)", () => {
		const { R, data, w } = dataCommitted('strayowntree');
		const ofHead = wholeRecord('write', WRITE_AT, data, XY_RESULTS);
		writeRecord(R, ofHead);
		expect(strayOf(R, ofHead.folder), 'a sweep of HEAD').toEqual({ kind: 'commit', words: STRAY_SAYS.commitOutput });
		rmSync(join(R.root, recordPath(ofHead.folder)), { recursive: true, force: true });
		R.write('notes.md', 'other work\n');
		R.commit('other work', ['notes.md']);
		writeRecord(R, ofHead);
		expect(strayOf(R, ofHead.folder), 'a sweep of an ancestor of HEAD').toEqual({ kind: 'commit', words: STRAY_SAYS.commitOutput });
		rmSync(join(R.root, recordPath(ofHead.folder)), { recursive: true, force: true });
		R.write('src/a.ts', 'const x = 1;\n');
		const c = R.commit('fix y', ['src/a.ts']);
		const ofC = wholeRecord('write', '2026-12-19T09:00:00.000Z', c, X_ONLY);
		writeRecord(R, ofC);
		R.git('commit', '-q', '--amend', '-m', 'fix y, its message reworded');
		expect(strayOf(R, ofC.folder), 'the swept commit amended, its message only').toEqual({ kind: 'commit', words: STRAY_SAYS.commitOutput });
		R.write(OPERATIONS_PAGE, `${R.read(OPERATIONS_PAGE) ?? ''}A line the amend folds in.\n`);
		R.git('commit', '-q', '-a', '--amend', '--no-edit');
		expect(strayOf(R, ofC.folder), 'the page folded into the swept commit by an amend').toEqual({ kind: 'commit', words: STRAY_SAYS.commitOutput });
		writeDerived(R, [w, ofC]);
		R.git('commit', '-q', '-a', '--amend', '--no-edit');
		expect(strayOf(R, ofC.folder), "the sweep's baseline and page folded in by git commit -a --amend (FOLDAMEND)").toEqual({ kind: 'commit', words: STRAY_SAYS.commitOutput });
		R.write(`${RECORDS_DIR}/cycle-6-dispositions.json`, '{"rows": []}\n');
		R.git('add', '--', `${RECORDS_DIR}/cycle-6-dispositions.json`);
		R.git('commit', '-q', '--amend', '--no-edit');
		expect(strayOf(R, ofC.folder), "E0's file, under the records folder and no record's, folded in by an amend").toEqual({ kind: 'commit', words: STRAY_SAYS.commitOutput });
		writeFileSync(join(R.top, 'outside.txt'), 'a file outside the JPWB root\n');
		R.git('add', '--', ':/outside.txt');
		R.git('commit', '-q', '--amend', '--no-edit');
		expect(strayOf(R, ofC.folder), 'a file outside the JPWB root folded in by an amend: the JPWB tree the same').toEqual({ kind: 'commit', words: STRAY_SAYS.commitOutput });
		R.write('src/a.ts', 'const x = 2;\n');
		R.git('commit', '-q', '-a', '--amend', '--no-edit');
		expect(strayOf(R, ofC.folder), 'an amend that changes a file: the sweep of a commit no local line holds').toEqual({ kind: 'delete', words: STRAY_SAYS.noLine(short(c)) });
	});

	it("§6.2a STRAY STAGED — case 7: a folder whose files are all staged, none untracked, and whose sweep.json blob a commit of some local ref adds at that path, is git's staging (git cherry-pick -n leaves no state file): commit it, before the line that holds its commit, whatever is untracked outside the folder; one file untracked, it is that line's sweep, under status.showUntrackedFiles=no too (PICKN's unit; R21; F-39)", () => {
		const { R } = dataCommitted('straystaged');
		R.git('checkout', '-q', '-b', 'side');
		R.write('src/a.ts', 'const x = 1;\n');
		const fx = R.commit('side fixes y', ['src/a.ts']);
		const rec = wholeRecord('write', WRITE_AT, fx, X_ONLY);
		writeRecord(R, rec);
		const sw = R.commit("the side's sweep", [recordPath(rec.folder)]);
		R.git('checkout', '-q', 'main');
		R.git('cherry-pick', '-n', fx, sw);
		expect(
			R.git('status', '--porcelain', '--untracked-files=all', '--', recordPath(rec.folder))
				.split('\n')
				.filter((l) => l !== '')
				.map((l) => l.slice(0, 2)),
			'every file of the folder staged, none untracked'
		).toEqual(['A ', 'A ', 'A ', 'A ']);
		R.write('notes.txt', 'an untracked note outside the folder\n');
		expect(strayOf(R, rec.folder), "git staged it: its blob is one side's commit adds there").toEqual({ kind: 'commit', words: STRAY_SAYS.commitStaged });
		R.git('rm', '-q', '--cached', '--', recordPath(rec.folder, 'README.md'));
		expect(strayOf(R, rec.folder), 'one file untracked: the sweep of the line that holds its commit').toEqual({ kind: 'there', words: STRAY_SAYS.otherLine(short(fx), 'refs/heads/side') });
		R.git('config', 'status.showUntrackedFiles', 'no');
		expect(strayOf(R, rec.folder), 'one file untracked, under status.showUntrackedFiles=no (F-39): the same').toEqual({ kind: 'there', words: STRAY_SAYS.otherLine(short(fx), 'refs/heads/side') });
	});

	it("§6.2a STRAY OTHER LINE — case 8: a proper write record of a commit some local line holds (git for-each-ref --contains <commit> refs/heads/ refs/wip/) is that line's sweep: commit it on its swept commit, then bring that commit to its line, never here, naming every such ref, and for a branch checked out in another worktree, that worktree (CARRIED's, WIPCARRY's and B7-9's units)", () => {
		const { R } = dataCommitted('strayotherline');
		const fx = lineCommit(R, 'work');
		const rec = wholeRecord('write', WRITE_AT, fx, X_ONLY);
		writeRecord(R, rec);
		expect(strayOf(R, rec.folder), "work's record, carried across the checkout").toEqual({ kind: 'there', words: STRAY_SAYS.otherLine(short(fx), 'refs/heads/work') });
		R.git('update-ref', 'refs/wip/lane', fx);
		const wt = scratchPath('strayotherwt');
		R.git('worktree', 'add', '-q', wt, 'work');
		const printed = worktreeAt(R, wt.split(/[\\/]/).at(-1) ?? '');
		expect(strayOf(R, rec.folder), 'every ref that holds it, and the worktree that holds the branch').toEqual({
			kind: 'there',
			words: STRAY_SAYS.otherLine(short(fx), `refs/heads/work, refs/wip/lane; refs/heads/work in the worktree ${printed}`)
		});
	});

	it("F-R2-2 HOLDERS BY FULL REF — case 8's red names each ref that holds the swept commit by its full name, so a branch wip/lane and the wip ref refs/wip/lane are told apart, and with them the way out (git merge --ff-only for a branch, git update-ref for a wip ref): the branch alone, both, the wip ref alone (Design F §6.2a, F:L729-733)", () => {
		const { R } = dataCommitted('strayfullref');
		const fx = lineCommit(R, 'wip/lane');
		const rec = wholeRecord('write', WRITE_AT, fx, X_ONLY);
		writeRecord(R, rec);
		const branchAlone = strayOf(R, rec.folder);
		R.git('update-ref', 'refs/wip/lane', fx);
		const both = strayOf(R, rec.folder);
		R.git('branch', '-q', '-D', 'wip/lane');
		const wipAlone = strayOf(R, rec.folder);
		expect([branchAlone, both, wipAlone], 'the branch wip/lane; it and the wip ref refs/wip/lane; the wip ref alone').toEqual([
			{ kind: 'there', words: STRAY_SAYS.otherLine(short(fx), 'refs/heads/wip/lane') },
			{ kind: 'there', words: STRAY_SAYS.otherLine(short(fx), 'refs/heads/wip/lane, refs/wip/lane') },
			{ kind: 'there', words: STRAY_SAYS.otherLine(short(fx), 'refs/wip/lane') }
		]);
	});

	it("§6.2a STRAY NO LINE — case 9: a proper write record of a commit no local line holds (its branch deleted; a remote-tracking ref is no local line) is a probe's or a moved commit's: delete the folder, never commit it (STRAYGONE's unit)", () => {
		const { R } = dataCommitted('straynoline');
		const fx = lineCommit(R, 'exp');
		R.git('branch', '-q', '-D', 'exp');
		const rec = wholeRecord('write', WRITE_AT, fx, X_ONLY);
		writeRecord(R, rec);
		expect(strayOf(R, rec.folder), 'its branch deleted').toEqual({ kind: 'delete', words: STRAY_SAYS.noLine(short(fx)) });
		R.git('update-ref', 'refs/remotes/origin/exp', fx);
		expect(strayOf(R, rec.folder), 'a remote-tracking ref holds it: still no local line').toEqual({ kind: 'delete', words: STRAY_SAYS.noLine(short(fx)) });
	});

	it("§6.2a STRAY ELSE — case 10: a folder HEAD's tree does not hold with no sweep.json (none, or a folder of that name), or with one that is not proper (another folder's name; not UTF-8, read strictly), is anything else: commit it (the sweep's or --fit's output), and 6.2b judges it once committed", () => {
		const { R } = dataCommitted('strayelse');
		const folder = 'sweep-2026-12-18-abcdef12';
		R.write(recordPath(folder, 'run.json'), '{}\n');
		expect(noThrow('no sweep.json: the stray rule throws nothing', () => strayOf(R, folder)), 'no sweep.json').toEqual({ kind: 'commit', words: STRAY_SAYS.commitOutput });
		const holder = 'sweep-2026-12-17-abcdef12';
		R.write(recordPath(holder, 'sweep.json/notes.txt'), 'a note\n');
		expect(noThrow('a sweep.json that is a folder: the stray rule throws nothing', () => strayOf(R, holder)), 'a sweep.json that is a folder: no sweep.json').toEqual({ kind: 'commit', words: STRAY_SAYS.commitOutput });
		const misnamed = wholeRecord('write', WRITE_AT, UNHELD, XY_RESULTS);
		R.write(recordPath(folder, 'sweep.json'), recordJson({ ...misnamed.rec, date: '2026-12-19', startedAt: '2026-12-19T09:00:00.000Z' }));
		expect(noThrow('a sweep.json not proper, of a commit this clone does not hold: the stray rule throws nothing', () => strayOf(R, folder)), "a sweep.json not proper (its folder another day's), of a commit this clone does not hold").toEqual({ kind: 'commit', words: STRAY_SAYS.commitOutput });
		const latin1 = Buffer.from(recordJson({ ...misnamed.rec, found: [{ rule: 'S1', code: 'café', at: [{ path: 'src/a.ts', line: 1, key: 'typescript:S1' }] }] }), 'latin1');
		R.write(recordPath(misnamed.folder, 'sweep.json'), latin1);
		expect(noThrow('proper but for its bytes: the stray rule throws nothing', () => strayOf(R, misnamed.folder)), 'proper but for its bytes, which are not UTF-8 read strictly').toEqual({ kind: 'commit', words: STRAY_SAYS.commitOutput });
	});

	it("§6.2a STRAY ERRORS — a question the stray rule decides by its exit status that git cannot answer (merge-base exiting 128) is an error naming it, never a verdict, and so is a commit's existence asked of a git that ran to no exit (F:L549-552)", () => {
		const { R } = dataCommitted('strayerrors');
		const fx = lineCommit(R, 'work');
		const rec = wholeRecord('write', WRITE_AT, fx, X_ONLY);
		writeRecord(R, rec);
		const port = gitPort(R.root);
		const reading = readHistory(port);
		const failing = (verb: string, answer: GitAnswer): GitPort => ({ ...port, status: (args, input) => (args[0] === verb ? answer : port.status(args, input)) });
		expect(readErrorOf(() => strayWay(failing('merge-base', { status: 128, out: '', err: 'fatal: a fault\n' }), reading, rec.folder))?.message, 'merge-base exiting 128').toBe(
			`git merge-base --is-ancestor ${fx} HEAD cannot answer: it exited 128: fatal: a fault`
		);
		expect(readErrorOf(() => strayWay(failing('cat-file', { status: null, out: '', err: 'spawn failed' }), reading, rec.folder))?.message, 'cat-file -e running to no exit').toBe(
			`git cat-file -e ${fx}^{commit} ran to no exit: spawn failed`
		);
	});

	it("§6.2a OPERATION — while an operation is in progress and the record globs, the baseline or the page hold a change (a record folder, a hand edit of the baseline, a prose edit of the page), 6.2a names that operation alone, with its own way out, and judges nothing else; with no change there (a stale SQUASH_MSG, a baseline only written CR LF), it says nothing (W6-1's and B7-8's units)", () => {
		const { R, code } = dataCommitted('committedop');
		const squash = OPERATION_STATES.find((s) => s.name === 'SQUASH_MSG')?.way ?? '';
		writeFileSync(gitPathOf(R, 'SQUASH_MSG'), 'a squash merge, undone\n');
		expect(committedOf(R), 'a stale SQUASH_MSG, nothing changed').toEqual([]);
		const baseline = R.read(BASELINE_FILE) ?? '';
		R.write(BASELINE_FILE, baseline.replaceAll('\n', '\r\n'));
		expect(committedOf(R), 'the baseline only written CR LF: no change by the one count').toEqual([]);
		R.write(BASELINE_FILE, `${JSON.stringify({ ...(JSON.parse(baseline) as BaselineFile), findings: [] }, null, '\t')}\n`);
		expect(committedOf(R), 'a hand edit of the baseline beside the squash: the operation alone').toEqual([STRAY_SAYS.operation('SQUASH_MSG', squash)]);
		R.write(BASELINE_FILE, baseline);
		writeRecord(R, probeOf(code));
		expect(committedOf(R), 'a record folder beside the squash: the operation alone').toEqual([STRAY_SAYS.operation('SQUASH_MSG', squash)]);
		rmSync(gitPathOf(R, 'SQUASH_MSG'));
		expect(committedOf(R), 'once it is done, the record judged').toEqual(fourPaths(probeOf(code).folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.secondFirst)));
		rmSync(join(R.root, recordPath(probeOf(code).folder)), { recursive: true, force: true });
		writeFileSync(gitPathOf(R, 'MERGE_HEAD'), `${R.head()}\n`);
		R.write(OPERATIONS_PAGE, (R.read(OPERATIONS_PAGE) ?? '').replace('Prose the page keeps.', 'Prose the page keeps, merged.'));
		expect(committedOf(R), 'a prose edit of the page during a merge').toEqual([STRAY_SAYS.operation('MERGE_HEAD', 'a merge: commit it')]);
	});

	it("§6.2a LISTING — 6.2a reads git's status over the two record globs and the baseline alone, untracked files each by name, every file of a sweep-* folder at any depth and each folder's sweep.json one deep, each path stripped of the JPWB root's prefix: E0's file and a cycle-6 edit are not read", () => {
		const { R } = dataCommitted('committedlisting');
		R.write(`${RECORDS_DIR}/cycle-6-dispositions.json`, '{"rows": []}\n');
		R.write(`${CYCLE6}/README.md`, `${R.read(`${CYCLE6}/README.md`) ?? ''}A line more.\n`);
		R.write(recordPath('notes', 'run.json'), '{}\n');
		expect(committedOf(R), "outside the two globs: E0's file, a cycle-6 edit, another folder's run.json").toEqual([]);
		const folder = 'sweep-2026-12-01-abcdef12';
		R.write(recordPath(folder, 'run.json'), '{}\n');
		R.write(recordPath(folder, 'deep/x.txt'), 'x\n');
		R.write(recordPath('notes', 'sweep.json'), '{}\n');
		expect(committedOf(R), 'within them, each file by name, from the JPWB root').toEqual([
			STRAY_SAYS.uncommitted(recordPath('notes', 'sweep.json'), STRAY_SAYS.commitOutput),
			STRAY_SAYS.uncommitted(recordPath(folder, 'deep/x.txt'), STRAY_SAYS.junk),
			STRAY_SAYS.uncommitted(recordPath(folder, 'run.json'), STRAY_SAYS.commitOutput)
		]);
	});

	it("§6.2a F-39 — with status.showUntrackedFiles=no, git's own status lists no untracked file, and 6.2a still names each file of an untracked record (--untracked-files=all), and --fit refuses until it is dealt with; beside an operation, the untracked record is a change all the same, and the operation is named alone (T:2169, restated: PLAINSTATUS's build half)", () => {
		const { R, code } = dataCommitted('committedplain');
		R.git('config', 'status.showUntrackedFiles', 'no');
		const probe = probeOf(code);
		writeRecord(R, probe);
		expect(R.git('status', '--porcelain'), "git's own status, under the config, lists nothing").toBe('');
		const reds = fourPaths(probe.folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.secondFirst));
		expect(committedOf(R), 'each file named').toEqual(reds);
		expect(fitRefused(R, 'an untracked record under status.showUntrackedFiles=no'), '--fit refused, each named').toBe(FIT_SAYS.records(reds));
		writeFileSync(gitPathOf(R, 'SQUASH_MSG'), 'a squash merge, undone\n');
		expect(committedOf(R), 'beside a squash: the untracked record a change all the same, the operation alone').toEqual([STRAY_SAYS.operation('SQUASH_MSG', OPERATION_STATES.find((s) => s.name === 'SQUASH_MSG')?.way ?? '')]);
	});

	it("§6.2a IGNORED — an ignored path that is a record's file by its place (one of the four names, one folder deep), or the baseline, is named: a rule ignores it, git check-ignore -v names the rule, then git add -f; another ignored file there (an editor's) is not a record's, and passed", () => {
		const { R, code, w } = dataCommitted('committedignored');
		const exclude = R.git('rev-parse', '--path-format=absolute', '--git-path', 'info/exclude').trim();
		mkdirSync(dirname(exclude), { recursive: true });
		writeFileSync(exclude, 'sweep.json\n*.tmp\n', { flag: 'a' });
		const probe = probeOf(code);
		writeRecord(R, probe);
		R.write(recordPath(w.folder, 'notes.tmp'), "an editor's backup\n");
		expect(committedOf(R), "the probe's three files untracked, its sweep.json ignored; the editor's file passed").toEqual([
			...fourPaths(probe.folder)
				.slice(0, 3)
				.map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.secondFirst)),
			STRAY_SAYS.ignored(recordPath(probe.folder, 'sweep.json'))
		]);
		const N = jpwbRepo('committedignoredbase');
		const nexclude = N.git('rev-parse', '--path-format=absolute', '--git-path', 'info/exclude').trim();
		mkdirSync(dirname(nexclude), { recursive: true });
		writeFileSync(nexclude, 'sonar-engine.baseline.json\n', { flag: 'a' });
		N.write(BASELINE_FILE, '{}\n');
		expect(committedOf(N), 'the baseline ignored').toEqual([STRAY_SAYS.ignored(BASELINE_FILE)]);
	});

	it("§6.2a JUNK — an untracked file in a record folder that is not one of the four names, or deeper (desktop.ini, an editor's note), is not a record's file: delete it, in a folder HEAD's tree holds and in a stray told to commit; in a stray told to delete, the stray's own words (W5-9's unit)", () => {
		const { R, w, code } = dataCommitted('committedjunk');
		R.write(recordPath(w.folder, 'desktop.ini'), '[.ShellClassInfo]\n');
		R.write(recordPath(w.folder, 'sub/notes.txt'), 'a note\n');
		const stray = 'sweep-2026-12-18-abcdef12';
		R.write(recordPath(stray, 'run.json'), '{}\n');
		R.write(recordPath(stray, 'Thumbs.db'), 'thumbs\n');
		const probe = probeOf(code);
		writeRecord(R, probe);
		R.write(recordPath(probe.folder, 'desktop.ini'), '[.ShellClassInfo]\n');
		expect(committedOf(R), "git's order: the probe's folder (11-17), BASE-001's (11-18), then the stray (12-18)").toEqual([
			...[...fourPaths(probe.folder), recordPath(probe.folder, 'desktop.ini')]
				.sort(byCodePoint)
				.map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.secondFirst)),
			STRAY_SAYS.uncommitted(recordPath(w.folder, 'desktop.ini'), STRAY_SAYS.junk),
			STRAY_SAYS.uncommitted(recordPath(w.folder, 'sub/notes.txt'), STRAY_SAYS.junk),
			STRAY_SAYS.uncommitted(recordPath(stray, 'Thumbs.db'), STRAY_SAYS.junk),
			STRAY_SAYS.uncommitted(recordPath(stray, 'run.json'), STRAY_SAYS.commitOutput)
		]);
	});

	it("§6.2a DIFFERS — any other committed record file deleted or modified in the work tree is named with git's status: git checkout HEAD -- it; one taken out of the index and kept in the work tree is named once, by its removal, its untracked half no found file; a record folder moved by git mv is named file by file, by each removal and each addition, never as a rename (--no-renames)", () => {
		const { R, w } = dataCommitted('committeddiffers');
		R.write(recordPath(w.folder, 'run.json'), `${R.read(recordPath(w.folder, 'run.json')) ?? ''}\n`);
		rmSync(join(R.root, recordPath(w.folder, 'README.md')));
		expect(committedOf(R)).toEqual([
			STRAY_SAYS.uncommitted(recordPath(w.folder, 'README.md'), STRAY_SAYS.differs('D', recordPath(w.folder, 'README.md'))),
			STRAY_SAYS.uncommitted(recordPath(w.folder, 'run.json'), STRAY_SAYS.differs('M', recordPath(w.folder, 'run.json')))
		]);
		R.git('rm', '-q', '--cached', '--', recordPath(w.folder, 'results.json'));
		expect(committedOf(R), 'results.json taken out of the index, kept in the work tree').toEqual([
			STRAY_SAYS.uncommitted(recordPath(w.folder, 'README.md'), STRAY_SAYS.differs('D', recordPath(w.folder, 'README.md'))),
			STRAY_SAYS.uncommitted(recordPath(w.folder, 'results.json'), STRAY_SAYS.differs('D', recordPath(w.folder, 'results.json'))),
			STRAY_SAYS.uncommitted(recordPath(w.folder, 'run.json'), STRAY_SAYS.differs('M', recordPath(w.folder, 'run.json')))
		]);
		R.git('reset', '-q', '--hard', 'HEAD');
		const moved = recordFolderName('2026-11-19', w.rec.commit);
		R.git('mv', '--', recordPath(w.folder), recordPath(moved));
		expect(committedOf(R), 'its folder moved by git mv, staged: each file by its removal and by its addition, a folder of another day, never as a rename').toEqual([
			...fourPaths(w.folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.differs('D', p))),
			...fourPaths(moved).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.commitOutput))
		]);
	});

	it("§6.2a BASELINE — the baseline is listed only when its text, read as LF, in the index or the work tree, differs from HEAD's, in any status (R14: written CR LF, staged or not, is no change); a hand edit is named with its way out, commit the sweep's or --fit's output or git checkout HEAD -- it; when HEAD holds none, commit it with the record --first wrote, or delete it (W6-6's unit)", () => {
		const { R } = dataCommitted('committedbaseline');
		const committed = R.read(BASELINE_FILE) ?? '';
		R.write(BASELINE_FILE, committed.replaceAll('\n', '\r\n'));
		expect(committedOf(R), 'written CR LF, not staged').toEqual([]);
		R.git('add', '--', BASELINE_FILE);
		expect([R.git('status', '--porcelain', '--', BASELINE_FILE), committedOf(R)], "added: the JPWB .gitattributes's first line stores its CR LF pairs as LF, so git stages nothing (F:L902-903)").toEqual(['', []]);
		R.indexEntry('100644', R.hashObject(R.read(BASELINE_FILE) ?? ''), BASELINE_FILE);
		expect(R.git('status', '--porcelain', '--', BASELINE_FILE).slice(0, 2), 'its CR LF bytes staged as they are, past the attribute (update-index, as a tool can): git lists it staged').toBe('MM');
		expect(committedOf(R), 'written CR LF and staged').toEqual([]);
		R.git('reset', '-q', '--', BASELINE_FILE);
		const b = JSON.parse(committed) as BaselineFile;
		R.write(BASELINE_FILE, `${JSON.stringify({ ...b, findings: b.findings.map((f) => ({ ...f, count: f.count + 1 })) }, null, '\t')}\n`);
		expect(committedOf(R), 'a hand edit').toEqual([STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.edit)]);
		R.git('add', '--', BASELINE_FILE);
		R.write(BASELINE_FILE, committed);
		expect(committedOf(R), 'a hand edit staged, the work tree put back').toEqual([STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.edit)]);
		const N = jpwbRepo('committedbaselinenone');
		N.write(BASELINE_FILE, '{}\n');
		expect(committedOf(N), 'HEAD holds none').toEqual([STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.none)]);
	});

	it("§6.2a BESIDE — beside a stray to delete, the baseline's and the page's reds say a stray record's output, git checkout HEAD -- it (the baseline: delete it when HEAD holds none); beside another line's sweep, that sweep's output: take it with the record (git stash), or git checkout HEAD -- it (the baseline: delete it when HEAD holds none); beside both, the stray's (F:L664-666 gives no order: the build's never asks for a stray's output to be stashed and carried to another line)", () => {
		const { R, code } = dataCommitted('committedbeside');
		const baseline = R.read(BASELINE_FILE) ?? '';
		const page = R.read(OPERATIONS_PAGE) ?? '';
		const b = JSON.parse(baseline) as BaselineFile;
		R.write(BASELINE_FILE, `${JSON.stringify({ ...b, findings: [] }, null, '\t')}\n`);
		R.write(OPERATIONS_PAGE, page.replace('the first engine baseline, BASE-001', 'a stray line'));
		const probe = probeOf(code);
		writeRecord(R, probe);
		expect(committedOf(R), 'beside a stray to delete').toEqual([
			...fourPaths(probe.folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.secondFirst)),
			STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.stray),
			STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.stray)
		]);
		rmSync(join(R.root, recordPath(probe.folder)), { recursive: true, force: true });
		const fx = lineCommit(R, 'work');
		const rec = wholeRecord('write', WRITE_AT, fx, X_ONLY);
		writeRecord(R, rec);
		expect(committedOf(R), "beside another line's sweep").toEqual([
			...fourPaths(rec.folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.otherLine(short(fx), 'refs/heads/work'))),
			STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.there),
			STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.there)
		]);
		writeRecord(R, probe);
		expect(committedOf(R), "beside both, a stray to delete and another line's sweep: the stray's words, so that no stray's output is stashed and carried to another line").toEqual([
			...fourPaths(probe.folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.secondFirst)),
			...fourPaths(rec.folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.otherLine(short(fx), 'refs/heads/work'))),
			STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.stray),
			STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.stray)
		]);
		rmSync(join(R.root, recordPath(probe.folder)), { recursive: true, force: true });
		const N = jpwbRepo('committedbesidenone');
		N.write('src/a.ts', XY_SOURCE);
		const k = N.commit('K', ['src/a.ts']);
		N.write('src/a.ts', 'const x = 1;\n');
		N.commit('M', ['src/a.ts']);
		const other = probeOf(k);
		writeRecord(N, other);
		N.write(BASELINE_FILE, '{}\n');
		expect(committedOf(N), 'beside a stray to delete, HEAD holding no baseline').toEqual([
			...fourPaths(other.folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.otherFirst(short(k)))),
			STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.strayNone)
		]);
		const T = jpwbRepo('committedbesidetherenone');
		T.write('src/a.ts', XY_SOURCE);
		T.commit('code', ['src/a.ts']);
		const tx = lineCommit(T, 'work');
		const carried = wholeRecord('write', WRITE_AT, tx, X_ONLY);
		writeRecord(T, carried);
		T.write(BASELINE_FILE, '{}\n');
		expect(committedOf(T), "beside another line's sweep, HEAD holding no baseline").toEqual([
			...fourPaths(carried.folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.otherLine(short(tx), 'refs/heads/work'))),
			STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.thereNone)
		]);
	});

	it("§6.2a PAGE — the page's text between its two markers, read as LF, is HEAD's: CR LF and prose outside them are no change; a cycle line edited is named with its way out; a work tree's page without its markers is 6.6's, and 6.2a says nothing of it; HEAD's page without its markers holds no cycle line, so the markers put back with none between them are no change, and with a record's line they are", () => {
		const { R } = dataCommitted('committedpage');
		const committed = R.read(OPERATIONS_PAGE) ?? '';
		R.write(OPERATIONS_PAGE, committed.replaceAll('\n', '\r\n').replace('Prose the page keeps.', 'Prose the page keeps, edited.'));
		expect(committedOf(R), 'CR LF, and prose outside the markers').toEqual([]);
		R.write(OPERATIONS_PAGE, committed.replace('the first engine baseline, BASE-001', 'the first engine baseline'));
		expect(committedOf(R), 'a cycle line edited').toEqual([STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.edit)]);
		R.write(OPERATIONS_PAGE, committed.replace(`${RECORDS_END}\n`, ''));
		expect(committedOf(R), "the work tree's page without its end marker").toEqual([]);
		R.commit('the end marker lost, committed', [OPERATIONS_PAGE]);
		R.write(OPERATIONS_PAGE, FIXTURE_PAGE);
		expect(committedOf(R), "HEAD's page without its markers, the work tree's with none between them").toEqual([]);
		R.write(OPERATIONS_PAGE, committed);
		expect(committedOf(R), "the record's line between them, which HEAD's page lacks").toEqual([STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.edit)]);
	});

	it("§6.2a FOUND — an untracked file of one of the four names, which HEAD's record folder lacks (a README.md lost before its commit, then found): when that folder, with the files of those names the work tree holds, is proper and whole, commit it (the folder is whole with it); otherwise, its folder is not whole with it: delete it (READMEFOUND's unit; W7-6)", () => {
		const found = laterRecordLosing('committedfound', ['README.md']);
		found.R.write(recordPath(found.B.folder, 'README.md'), found.B.files['README.md'] ?? '');
		expect(askedOf(found.R, (port, reading) => [foundWhole(port, reading, found.B.folder), foundWhole(port, reading, found.w.folder)]), 'whole with it; a folder that lacks none').toEqual([true, false]);
		expect(committedOf(found.R), 'the found README.md').toEqual([STRAY_SAYS.uncommitted(recordPath(found.B.folder, 'README.md'), STRAY_SAYS.found)]);
		const twolost = laterRecordLosing('committedtwolost', ['README.md', 'run.json']);
		twolost.R.write(recordPath(twolost.B.folder, 'README.md'), twolost.B.files['README.md'] ?? '');
		expect(askedOf(twolost.R, (port, reading) => foundWhole(port, reading, twolost.B.folder)), 'run.json still lost').toBe(false);
		expect(committedOf(twolost.R), 'the found README.md, run.json still lost').toEqual([STRAY_SAYS.uncommitted(recordPath(twolost.B.folder, 'README.md'), STRAY_SAYS.notWholeWithIt)]);
	});

	it("§6.2a REPAIR — a staged change in a record folder HEAD's tree holds that leaves the index's folder exactly as a listed commit holds it whole is --fit's repair: commit it (--fit's output), a staged removal of a file the source lacks too, and an addition of a file the folder lacks; a staged hand edit is not, nor a folder put back as a listed commit holds it where it is not whole, and each is git checkout HEAD -- it, a change of a file that is not a record's passed then (2b names it) (FITREPAIR's unit; W7-5)", () => {
		const { R, data, w } = dataCommitted('committedrepair');
		const dir = recordPath(w.folder);
		R.write(`${dir}/sweep.json`, recordJson({ ...w.rec, outcome: { ...w.rec.outcome, files: 99 } }));
		R.write(`${dir}/notes.txt`, 'a note\n');
		R.commit("the record's sweep.json edited by hand, a note beside it, committed", [dir]);
		R.git('restore', `--source=${data}`, '--staged', '--worktree', '--', dir);
		expect(askedOf(R, (port, reading) => indexFolderWhole(port, reading, w.folder)), "the index's folder as the data commit holds it whole").toBe(true);
		expect(committedOf(R), "--fit's repair").toEqual([STRAY_SAYS.uncommitted(`${dir}/notes.txt`, STRAY_SAYS.fitOutput), STRAY_SAYS.uncommitted(`${dir}/sweep.json`, STRAY_SAYS.fitOutput)]);
		R.write(`${dir}/run.json`, `${R.read(`${dir}/run.json`) ?? ''}\n`);
		R.git('add', '--', `${dir}/run.json`);
		expect(askedOf(R, (port, reading) => indexFolderWhole(port, reading, w.folder)), 'a staged hand edit beside it').toBe(false);
		expect(committedOf(R), "a staged hand edit: not a listed commit whole; the note's removal, not a record's file's, passed").toEqual([
			STRAY_SAYS.uncommitted(`${dir}/run.json`, STRAY_SAYS.differs('M', `${dir}/run.json`)),
			STRAY_SAYS.uncommitted(`${dir}/sweep.json`, STRAY_SAYS.differs('M', `${dir}/sweep.json`))
		]);
		// An addition: the record's README.md removed and committed, then put back from the data commit, where it is whole.
		const add = dataCommitted('committedrepairadd');
		const addDir = recordPath(add.w.folder);
		add.R.git('rm', '-q', '--', `${addDir}/README.md`);
		add.R.commitIndex("the record's README.md removed, committed");
		add.R.git('restore', `--source=${add.data}`, '--staged', '--worktree', '--', addDir);
		expect(add.R.git('status', '--porcelain', '--', `${addDir}/README.md`).slice(0, 2), 'put back, staged as an addition').toBe('A ');
		expect(committedOf(add.R), "--fit's repair that adds a file the folder lacks").toEqual([STRAY_SAYS.uncommitted(`${addDir}/README.md`, STRAY_SAYS.fitOutput)]);
		// Not whole at its source: a later record committed without its README.md, its sweep.json then edited and
		// committed, and the folder put back as the commit that added it holds it, where it is not whole.
		const lost = laterRecordLosing('committedrepairlost', ['README.md']);
		const lostDir = recordPath(lost.B.folder);
		const added = lost.R.head();
		lost.R.write(`${lostDir}/sweep.json`, recordJson({ ...lost.B.rec, outcome: { ...lost.B.rec.outcome, files: 99 } }));
		lost.R.commit("the later record's sweep.json edited by hand, committed", [lostDir]);
		lost.R.git('restore', `--source=${added}`, '--staged', '--worktree', '--', lostDir);
		expect(askedOf(lost.R, (port, reading) => indexFolderWhole(port, reading, lost.B.folder)), 'as the listed commit holds it, where it is not whole').toBe(false);
		expect(committedOf(lost.R), 'not whole at the commit it was put back from').toEqual([STRAY_SAYS.uncommitted(`${lostDir}/sweep.json`, STRAY_SAYS.differs('M', `${lostDir}/sweep.json`))]);
	});

	it("§6.2a REDACTED — a committed record file whose text, in the work tree and in the index, is --redact's output over HEAD's (its only change clause 7's replacement), a results.json, a run.json or a README.md, is named commit it (--redact's output: clause 7's way out); in the work tree alone, or with another change, it is not (REDACTCMD's unit; R7-7)", () => {
		const { R, w } = dataCommitted('committedredacted');
		const path = recordPath(w.folder, 'results.json');
		const leak = ['C:', 'Users', 'someone', 'w', 'src', 'a.ts'].join('/');
		const results = recordFile<RunResults>(R, w.folder, 'results.json');
		const a = results['src/a.ts'];
		R.write(path, recordJson({ ...results, 'src/a.ts': { ...a, findings: (a?.findings ?? []).map((f, i) => (i === 0 ? { ...f, message: `Remove this import of ${leak} (it is unused)` } : f)) } }));
		R.commit('a leak a later form of the guard would have caught, committed', [path]);
		const head = R.read(path) ?? '';
		const want = redactRecordFile('results.json', head) ?? '';
		expect([want === head, want.includes(leak)], "the redaction changes it, and the leak is gone").toEqual([false, false]);
		R.write(path, want);
		expect(askedOf(R, (port, reading) => redactedChange(port, reading, w.folder, path)), 'in the work tree alone').toBe(false);
		expect(committedOf(R), 'in the work tree alone').toEqual([STRAY_SAYS.uncommitted(path, STRAY_SAYS.differs('M', path))]);
		R.git('add', '--', path);
		expect(askedOf(R, (port, reading) => redactedChange(port, reading, w.folder, path)), 'in the work tree and in the index').toBe(true);
		expect(committedOf(R), "--redact's output, staged").toEqual([STRAY_SAYS.uncommitted(path, STRAY_SAYS.redactOutput)]);
		R.write(path, `${want}\n`);
		R.git('add', '--', path);
		expect(askedOf(R, (port, reading) => redactedChange(port, reading, w.folder, path)), 'another change beside it').toBe(false);
		R.git('reset', '-q', '--hard', 'HEAD');
		const run = recordPath(w.folder, 'run.json');
		const readme = recordPath(w.folder, 'README.md');
		R.write(run, recordJson({ ...recordFile<Record<string, unknown>>(R, w.folder, 'run.json'), refusal: `the scan stopped at ${leak}` }));
		R.write(readme, `${R.read(readme) ?? ''}\nSwept in ${leak}.\n`);
		R.commit("leaks in run.json's text and in README.md, committed", [run, readme]);
		for (const [name, at] of [
			['run.json', run],
			['README.md', readme]
		] as const) {
			const was = R.read(at) ?? '';
			const redacted = redactRecordFile(name, was) ?? '';
			expect([redacted === was, redacted.includes(leak)], `${name}: the redaction changes it, and the leak is gone`).toEqual([false, false]);
			R.write(at, redacted);
		}
		R.git('add', '--', run, readme);
		expect(askedOf(R, (port, reading) => [run, readme].map((p) => redactedChange(port, reading, w.folder, p))), "run.json's and README.md's, in the work tree and in the index").toEqual([true, true]);
		expect(committedOf(R), "--redact's output of each, staged").toEqual([STRAY_SAYS.uncommitted(readme, STRAY_SAYS.redactOutput), STRAY_SAYS.uncommitted(run, STRAY_SAYS.redactOutput)]);
	});

	it("§6.2a CONDEMNED — a committed record file removed in the index, in a folder 6.2b condemns (a record folder not proper or not whole, or a sweep-* folder with no sweep.json), is 6.2b's own way out: commit the removal, then --fit; one removed from a whole folder is git checkout HEAD -- it (RMTHENFIT's unit; W6-4)", () => {
		const { R, w, B } = laterRecordLosing('committedcondemned', ['README.md']);
		const legacy = 'sweep-2026-11-21';
		R.write(recordPath(legacy, 'run.json'), '{}\n');
		R.commit('a sweep-* folder without a sweep.json', [RECORDS_DIR]);
		expect(askedOf(R, (_port, reading) => [condemned(reading, B.folder), condemned(reading, legacy), condemned(reading, w.folder)]), 'not whole; no sweep.json; whole').toEqual([true, true, false]);
		R.git('rm', '-r', '-q', '--', recordPath(B.folder), recordPath(legacy));
		expect(committedOf(R), "6.2b's removals, staged").toEqual(
			[recordPath(legacy, 'run.json'), recordPath(B.folder, 'results.json'), recordPath(B.folder, 'run.json'), recordPath(B.folder, 'sweep.json')].map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.removal))
		);
		R.git('reset', '-q', '--hard', 'HEAD');
		R.git('rm', '-q', '--', recordPath(w.folder, 'README.md'));
		expect(committedOf(R), "a whole folder's file removed").toEqual([STRAY_SAYS.uncommitted(recordPath(w.folder, 'README.md'), STRAY_SAYS.differs('D', recordPath(w.folder, 'README.md')))]);
	});

	it("§6.2a NOTE MODIFIED — a committed file of a record folder that is not a record's file (not one of the four names: F:L624-625), committed after the record, then modified in the work tree: 6.2a lists nothing for it, since F:L676-680 judge record files and it is no --fit repair (F:L673-675); the CONTROL's list is 2b's red for it alone, git rm it (F:L697)", () => {
		const { R, note, w } = noteAfterRecord('notemodified');
		R.write(note, 'the note, edited\n');
		expect(committedOf(R), "6.2a: the note's edit passed").toEqual([]);
		expect(control(R), "the CONTROL: 2b's red for the note alone").toEqual([notRecordsFile(w.folder, 'notes.txt')]);
	});

	it("§6.2a NOTE DELETED — the same note deleted in the work tree: 6.2a lists nothing for it, and the CONTROL's list is 2b's red for it alone; --fit, whose refusal reads 6.2a's reds over the two record globs, passes it as it passes an ignored editor's file (F:L305-306, L626), and writes, 2b's red staying", () => {
		const { R, note, w } = noteAfterRecord('notedeleted');
		rmSync(join(R.root, note));
		expect(committedOf(R), "6.2a: the note's deletion passed").toEqual([]);
		expect(control(R), "the CONTROL: 2b's red for the note alone").toEqual([notRecordsFile(w.folder, 'notes.txt')]);
		const o = fitOn(R);
		expect([o.code, o.report?.outcome], `--fit passes the note's deletion, and writes: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		expect(control(R), "after --fit, 2b's red for the note alone").toEqual([notRecordsFile(w.folder, 'notes.txt')]);
	});

	it("§6.2a NOTE REMOVED — a note committed in the record's own commit (the data commit amended), then removed by git rm as 2b says: 6.2a lists nothing for it (no listed commit holds the folder as the index does, so it is no --fit repair, and it is not a record's file), the CONTROL's list is 2b's red alone, and once the removal is committed the CONTROL is green (W7-5's and W7-6's loop, never 6.2a's git checkout HEAD -- it after 2b's git rm)", () => {
		const { R, w } = dataCommitted('noteremoved');
		const note = recordPath(w.folder, 'notes.txt');
		R.write(note, "an editor's note\n");
		R.git('add', '--', note);
		R.git('commit', '-q', '--amend', '--no-edit');
		expect(control(R), "the note in the data commit: 2b's red for it").toEqual([notRecordsFile(w.folder, 'notes.txt')]);
		R.git('rm', '-q', '--', note);
		expect(committedOf(R), "6.2a: 2b's removal passed").toEqual([]);
		expect(control(R), "the CONTROL: 2b's red alone, until the removal is committed").toEqual([notRecordsFile(w.folder, 'notes.txt')]);
		R.commitIndex("the note's removal committed");
		expect(control(R), 'committed: green').toEqual([]);
	});

	it("§6.2a NOTE REPAIR — the note committed after the record, then removed by git rm: the index's folder is then exactly as the data commit, a listed commit, holds it whole, so it is --fit's repair by F:L673-675, commit it (--fit's output), as before; the CONTROL's list is that red, then 2b's; committed, green", () => {
		const { R, note, w } = noteAfterRecord('noterepair');
		R.git('rm', '-q', '--', note);
		expect(committedOf(R), "6.2a: --fit's repair").toEqual([STRAY_SAYS.uncommitted(note, STRAY_SAYS.fitOutput)]);
		expect(control(R), "the CONTROL: 6.2a's red, then 2b's").toEqual([STRAY_SAYS.uncommitted(note, STRAY_SAYS.fitOutput), notRecordsFile(w.folder, 'notes.txt')]);
		R.commitIndex("the note's removal committed");
		expect(control(R), 'committed: green').toEqual([]);
	});

	it("§6.2a PENDING — pendingFirst: whether 6.2a holds an uncommitted proper first record that is this tree's output (6.2a says commit it), ignored or not; a first record of another commit's tree is not (W7-13's unit)", () => {
		const R = jpwbRepo('committedpending');
		R.write('src/a.ts', XY_SOURCE);
		const code = R.commit('code', ['src/a.ts']);
		const pending = (): boolean => askedOf(R, (port, reading) => pendingFirst(port, reading));
		expect(pending(), 'nothing uncommitted').toBe(false);
		const w = wholeRecord('first', SWEPT_AT, code, XY_RESULTS);
		writeRecord(R, w);
		writeDerived(R, [w]);
		expect(pending(), "this tree's first record, uncommitted").toBe(true);
		const exclude = R.git('rev-parse', '--path-format=absolute', '--git-path', 'info/exclude').trim();
		mkdirSync(dirname(exclude), { recursive: true });
		writeFileSync(exclude, `${w.folder}/\n`, { flag: 'a' });
		expect(pending(), 'its folder ignored, every file of it: 6.2a holds it still').toBe(true);
		writeFileSync(exclude, '');
		R.write('src/a.ts', 'const x = 1;\n');
		R.commit('the code moves on', ['src/a.ts']);
		expect(pending(), "a first record of another commit's tree").toBe(false);
	});

	it("§6.1 PENDING — clause 1 says nothing while 6.2a holds an uncommitted proper first record that is this tree's output, the data commit being made in one commit or in two (the register first); a first record of another commit's tree leaves clause 1 its two reds (PENDINGDATA's unit; W7-13)", () => {
		const R = jpwbRepo('beforepending');
		R.write('src/a.ts', XY_SOURCE);
		const code = R.commit('code', ['src/a.ts']);
		const w = wholeRecord('first', SWEPT_AT, code, XY_RESULTS);
		writeRecord(R, w);
		writeDerived(R, [w]);
		const told = [...fourPaths(w.folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.commitData)), STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.none), STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.edit)];
		expect(control(R), 'the data commit being made in one commit').toEqual(told);
		R.commit("the data commit's register item first", [REGISTER_FILE]);
		expect(control(R), 'in two, the register first').toEqual(told);
		R.write('src/a.ts', 'const x = 1;\n');
		R.commit('the code moves on', ['src/a.ts']);
		expect(control(R), "a first record of another commit's tree").toEqual([
			...fourPaths(w.folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.otherFirst(short(code)))),
			STRAY_SAYS.uncommitted(BASELINE_FILE, STRAY_SAYS.baseline.strayNone),
			STRAY_SAYS.uncommitted(OPERATIONS_PAGE, STRAY_SAYS.page.stray),
			'BEFORE: a baseline file, and no record: delete it (git rm it if HEAD holds it)',
			"BEFORE: the register lists a baseline, and no record: take BASE-001's item out of the register"
		]);
	});

	it("§6.2b FOUND — 2b's way out for a record folder of HEAD's tree that the work tree's files of the four names, which HEAD's folder lacks, make proper and whole: commit the file(s) of it the work tree holds (6.2a names each), after 6.2a's red, which comes first; not whole even with them, its own way out stays (READMEFOUND's 2b half)", () => {
		const found = laterRecordLosing('asaddedfound', ['README.md']);
		found.R.write(recordPath(found.B.folder, 'README.md'), found.B.files['README.md'] ?? '');
		expect(control(found.R), "6.2a first, then 2b's found-whole way out").toEqual([
			STRAY_SAYS.uncommitted(recordPath(found.B.folder, 'README.md'), STRAY_SAYS.found),
			notProperOrWhole(found.B.folder, 'its README.md is missing', STRAY_SAYS.foundWay)
		]);
		found.R.commit('README.md committed', [recordPath(found.B.folder, 'README.md')]);
		expect(control(found.R), 'committed: green').toEqual([]);
		const twolost = laterRecordLosing('asaddedtwolost', ['README.md', 'run.json']);
		twolost.R.write(recordPath(twolost.B.folder, 'README.md'), twolost.B.files['README.md'] ?? '');
		expect(control(twolost.R), "not whole even with it: 2b's own way out").toEqual([
			STRAY_SAYS.uncommitted(recordPath(twolost.B.folder, 'README.md'), STRAY_SAYS.notWholeWithIt),
			notProperOrWhole(twolost.B.folder, 'its run.json is missing, or is not a JSON object', WHOLE_NOWHERE)
		]);
	});

	it("§5.2 FIT RECORDS — --fit refuses while the two record globs hold any change, each named with 6.2a's own way out, after the sparse checkout and before the page's markers; the baseline and the page are not this refusal's, since --fit writes them; dealt with, --fit writes (W5-9)", () => {
		const { R, w } = dataCommitted('fitrecords');
		const junk = recordPath(w.folder, 'desktop.ini');
		const red = [STRAY_SAYS.uncommitted(junk, STRAY_SAYS.junk)];
		const page = R.read(OPERATIONS_PAGE) ?? '';
		R.sparse([`${RECORDS_DIR}/`]);
		R.write(junk, '[.ShellClassInfo]\n');
		R.write(OPERATIONS_PAGE, page.replace(`${RECORDS_END}\n`, ''));
		expect(fitRefused(R, 'the records folder left out, a junk file, the page without its end marker'), 'the sparse checkout first').toBe(FIT_SAYS.sparseRecords);
		R.git('sparse-checkout', 'disable');
		expect(fitRefused(R, 'a junk file, the page without its end marker'), "6.2a's refusal, before the page's markers").toBe(FIT_SAYS.records(red));
		rmSync(join(R.root, junk));
		expect(fitRefused(R, 'the page without its end marker'), "then the page's markers").toBe(FIT_SAYS.markers);
		R.write(OPERATIONS_PAGE, page);
		const b = JSON.parse(R.read(BASELINE_FILE) ?? '{}') as BaselineFile;
		R.write(BASELINE_FILE, `${JSON.stringify({ ...b, findings: [] }, null, '\t')}\n`);
		const o = fitOn(R);
		expect([o.code, o.report?.outcome], `a hand edit of the baseline is --fit's to write: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
	});

	it("§5.2 FIT RECORDS KINDS — each kind of change in the two record globs refuses --fit, named with 6.2a's way out: untracked, ignored, staged and unstaged", () => {
		const { R, w, code } = dataCommitted('fitrecordskinds');
		const run = recordPath(w.folder, 'run.json');
		const probe = probeOf(code);
		writeRecord(R, probe);
		expect(fitRefused(R, 'an untracked second first record'), 'untracked').toBe(FIT_SAYS.records(fourPaths(probe.folder).map((p) => STRAY_SAYS.uncommitted(p, STRAY_SAYS.secondFirst))));
		const exclude = R.git('rev-parse', '--path-format=absolute', '--git-path', 'info/exclude').trim();
		mkdirSync(dirname(exclude), { recursive: true });
		writeFileSync(exclude, `${probe.folder}/\n`, { flag: 'a' });
		expect(fitRefused(R, 'the probe ignored, folder and all'), 'ignored').toBe(FIT_SAYS.records(fourPaths(probe.folder).map((p) => STRAY_SAYS.ignored(p))));
		rmSync(join(R.root, recordPath(probe.folder)), { recursive: true, force: true });
		R.write(run, `${R.read(run) ?? ''}\n`);
		expect(fitRefused(R, 'a record file edited, not staged'), 'unstaged').toBe(FIT_SAYS.records([STRAY_SAYS.uncommitted(run, STRAY_SAYS.differs('M', run))]));
		R.git('add', '--', run);
		expect(fitRefused(R, 'a record file edited and staged'), 'staged').toBe(FIT_SAYS.records([STRAY_SAYS.uncommitted(run, STRAY_SAYS.differs('M', run))]));
	});

	it("§5.2 FIT RECORDS READ — a blob of HEAD's tree git cannot give, which the reading for 6.2a's refusal asks first, refuses --fit with its READ: words, never a crash, and nothing is put back, written or staged", () => {
		const { R, w } = dataCommitted('fitrecordsread');
		const blob = R.git('rev-parse', `HEAD:./${recordPath(w.folder, 'run.json')}`).trim();
		rmSync(looseObject(R, blob));
		expect(fitRefused(R, "a blob of HEAD's tree lost"), 'its READ: words').toBe(FIT_SAYS.readHead(`git cannot give the blob ${blob}: it answered "${blob} missing"`));
	});
});

// ── Design F's --first, through the fake runner (S4; Design F §3, §5.1, §5.2, §5.4, §5.5) ─────────────────────────
//
// `--first` as the command will run it once it is switched to it (sweep.ts's `firstSweep`), over real-layout fixtures,
// its scan the fake runner's: the real runner's own `Run.write`, its results built from each census file's markers
// through runner-core's `findingsOf`. Every sweep passes its clock, the engine, the account's names and the home folder
// (B7: the gate strips USERNAME and USERPROFILE, and Bun names an unnamed user `unknown`). Each fixture that makes a
// data commit asserts its CONTROL green first (B13).

describe("Design F's --first, through the fake runner: one clock reading, §5.1's core before the scan, the run judged after it, the record redacted, guarded and checked, the baseline and the page through the history reader, the writes renamed into place, and the report (S4; Design F §3, §5.1, §5.2, §5.4, §5.5)", () => {
	it("S0 sweep — --first on the code commit: its record's found is everything the run found (F-16's selection), it keeps and expires nothing, and the baseline is its found, exactly; committed with BASE-001, the check is green, each identity held as the record found it", () => {
		const { R, folder } = started('s0sweep', { 'src/a.ts': LINE_X + LINE_Y });
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		expect(rec.found, "the record's found: the run's findings, F-16's selection").toEqual(foundOf(recordFile<RunResults>(R, folder, 'results.json')));
		expect(
			rec.found.flatMap((e) => e.at.map((a) => `${a.key} ${a.path}:${a.line}`)),
			'every finding the run found'
		).toEqual(['typescript:S1 src/a.ts:1', 'typescript:S2 src/a.ts:2']);
		expect([rec.kind, rec.previous, rec.kept, rec.expired, rec.expiredMarked], 'a first record keeps and expires nothing').toEqual(['first', null, [], [], []]);
		const b = JSON.parse(R.read(BASELINE_FILE) ?? '{}') as BaselineFile;
		expect(
			b.findings.map((f) => `${f.rule} ${f.code} ${f.count}`),
			'the baseline: its found, exactly'
		).toEqual([`${HELD_X} 1`, `${HELD_Y} 1`]);
		expect(heldNow(R), 'held as the record found').toEqual({ [HELD_X]: 1, [HELD_Y]: 1 });
	});

	it("SPLITFIRST sweep — --first's output committed in two commits, its sweep.json with the baseline, the page and BASE-001 first and the rest of its folder after: its record is whole at the second, and APPROVED; the check green", () => {
		const R = jpwbRepo('splitfirstsweep');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const folder = recordOf(firstOn(R, seamsAt(R, SWEPT_AT)));
		setBaselines(R, [base001(folder)]);
		const dir = `${RECORDS_DIR}/${folder}`;
		const half = R.commit('the data commit, half', [`${dir}/sweep.json`, BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
		const rest = R.commit('the data commit, the rest', [dir]);
		expect(control(R), 'green').toEqual([]);
		const reading = readHistory(gitPort(R.root));
		const approved = reading.approved();
		expect([approved?.folder, approved?.adders], 'APPROVED: the record, its sweep.json added by the first half').toEqual([folder, [half]]);
		expect(approved === undefined ? undefined : reading.whole(approved), 'whole at the second').toBe(rest);
	});

	it("§3 ONE CLOCK — the sweep reads its clock once: its record's startedAt, its date and so its folder's name, and its run folder's name are that one reading, though the clock gives a day later at each reading", () => {
		const R = jpwbRepo('oneclock');
		R.write('src/a.ts', LINE_X);
		const code = R.commit('code', ['src/a.ts']);
		const at = '2026-11-18T23:59:59.500Z';
		let readings = 0;
		const now = (): Date => new Date(Date.parse(at) + 86_400_000 * readings++);
		const o = firstOn(R, seamsAt(R, at, {}, { now }));
		expect(readings, 'the clock read once').toBe(1);
		const folder = recordFolderName('2026-11-18', code);
		expect([o.report.outcome, o.report.record], "written, its record's folder named by the reading's UTC day").toEqual(['written', `${RECORDS_DIR}/${folder}`]);
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		expect([rec.startedAt, rec.date], 'its startedAt and its date').toEqual([at, '2026-11-18']);
		expect(readdirSync(join(R.root, '.sonar-remediation', 'sweeps')), "the run folder, named by the reading").toEqual(['2026-11-18T23-59-59-500Z']);
	});

	it('W6-9 RENAME — a rename another process holds is tried again: EPERM twice, then the record is in place after two waits; EPERM through 10 seconds of waits, and the report names the checked record in the run folder with its way out, and nothing is in place', () => {
		const R = jpwbRepo('rename');
		R.write('src/a.ts', LINE_X);
		const code = R.commit('code', ['src/a.ts']);
		const folder = recordFolderName('2026-11-18', code);
		const into = join(R.root, RECORDS_DIR, folder);
		const heldFor = (times: number) => {
			let left = times;
			return (from: string, to: string): void => {
				if (to === into && left > 0) {
					left -= 1;
					throw Object.assign(new Error('EPERM: operation not permitted, rename'), { code: 'EPERM' });
				}
				renameSync(from, to);
			};
		};
		const waits: number[] = [];
		// Each wait here really waits, as the sweep's own does, so that a rename a virus scanner holds in this fixture
		// too is tried again as the sweep would; the ten seconds' case below never reaches the disk, and only counts.
		const waiting = (ms: number): void => {
			waits.push(ms);
			Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
		};
		const sleep = (ms: number): void => {
			waits.push(ms);
		};
		const twice = firstOn(R, seamsAt(R, '2026-11-18T09:00:00.000Z', {}, { rename: heldFor(2), sleep: waiting }));
		expect([twice.report.outcome, twice.report.record], `written: ${twice.refused}`).toEqual(['written', `${RECORDS_DIR}/${folder}`]);
		expect(waits.slice(0, 2), 'a wait after each of the two EPERMs').toEqual([100, 100]);
		expect(readdirSync(into).sort(), 'the record in place').toEqual([...RECORD_NAMES].sort());
		rmSync(into, { recursive: true, force: true });
		rmSync(join(R.root, BASELINE_FILE), { force: true });
		R.git('checkout', '--', OPERATIONS_PAGE);
		waits.length = 0;
		const run = '2026-11-18T10-00-00-000Z';
		const never = firstOn(R, seamsAt(R, '2026-11-18T10:00:00.000Z', {}, { rename: heldFor(Number.POSITIVE_INFINITY), sleep }));
		expect(never.code, 'refused').toBe(EXIT.REFUSED);
		expect(never.report.reasons, "the checked record's place, and its way out").toEqual([
			`after its scan, its record could not be renamed into place (EPERM): it is checked, proper and whole, in .sonar-remediation/sweeps/${run}/record/: move it into place by hand, as ${RECORDS_DIR}/${folder}, commit it, then --fit, then commit what it staged`
		]);
		expect(
			waits.reduce((sum, ms) => sum + ms, 0),
			'10 seconds of waits, and no more'
		).toBe(10_000);
		expect([existsSync(into), existsSync(join(R.root, BASELINE_FILE))], 'nothing in place').toEqual([false, false]);
		expect(readdirSync(join(R.root, '.sonar-remediation', 'sweeps', run, 'record')).sort(), 'the checked record, in the run folder').toEqual([...RECORD_NAMES].sort());
	});

	it('W6-9 RENAME CODES — EACCES and EBUSY are tried again as EPERM is, and no other code is: EACCES then EBUSY, and the record is in place after two waits; ENOTEMPTY once, and the sweep refuses at once, with no wait, naming the checked record in the run folder', () => {
		const R = jpwbRepo('renamecodes');
		R.write('src/a.ts', LINE_X);
		const code = R.commit('code', ['src/a.ts']);
		const folder = recordFolderName('2026-11-18', code);
		const into = join(R.root, RECORDS_DIR, folder);
		const heldBy = (codes: readonly string[]) => {
			const left = [...codes];
			return (from: string, to: string): void => {
				const c = to === into ? left.shift() : undefined;
				if (c !== undefined) throw Object.assign(new Error(`${c}: rename`), { code: c });
				renameSync(from, to);
			};
		};
		const waits: number[] = [];
		// Each wait really waits, as the sweep's own does (W6-9 RENAME's reason).
		const sleep = (ms: number): void => {
			waits.push(ms);
			Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
		};
		const held = firstOn(R, seamsAt(R, '2026-11-18T09:00:00.000Z', {}, { rename: heldBy(['EACCES', 'EBUSY']), sleep }));
		expect([held.report.outcome, waits.slice(0, 2)], `EACCES, then EBUSY: ${held.refused}`).toEqual(['written', [100, 100]]);
		expect(readdirSync(into).sort(), 'the record in place').toEqual([...RECORD_NAMES].sort());
		rmSync(into, { recursive: true, force: true });
		rmSync(join(R.root, BASELINE_FILE), { force: true });
		R.git('checkout', '--', OPERATIONS_PAGE);
		waits.length = 0;
		const other = firstOn(R, seamsAt(R, '2026-11-18T10:00:00.000Z', {}, { rename: heldBy(['ENOTEMPTY']), sleep }));
		expect([other.code, waits], 'another code: refused at once, with no wait').toEqual([EXIT.REFUSED, []]);
		expect(other.report.reasons, "its code named, with the checked record's place and its way out").toEqual([
			`after its scan, its record could not be renamed into place (ENOTEMPTY): it is checked, proper and whole, in .sonar-remediation/sweeps/2026-11-18T10-00-00-000Z/record/: move it into place by hand, as ${RECORDS_DIR}/${folder}, commit it, then --fit, then commit what it staged`
		]);
		expect([existsSync(into), existsSync(join(R.root, BASELINE_FILE))], 'nothing in place').toEqual([false, false]);
	});

	it("§5.4 REPORT — a refusal after the scan says so (afterScan): the worktree's, with worktree; its own guard's and its own PROPER's or WHOLE's, each a defect; a run not as the rules expect exits 4, naming its files; none writes anything", () => {
		const R = jpwbRepo('report');
		R.write('src/a.ts', LINE_X);
		const code = R.commit('code', ['src/a.ts']);
		const folder = recordFolderName('2026-11-18', code);
		const nothingWritten = (what: string): void => {
			expect([existsSync(join(R.root, RECORDS_DIR, folder)), existsSync(join(R.root, BASELINE_FILE)), R.git('status', '--porcelain', '--untracked-files=all')], `${what}: nothing written`).toEqual([false, false, '']);
		};
		const edited = firstOn(R, seamsAt(R, '2026-11-18T09:00:00.000Z', { during: () => R.write('src/b.ts', 'export const b = 2;\n') }));
		expect(edited.code, "the worktree's").toBe(EXIT.REFUSED);
		expect(edited.report, "the worktree's").toEqual({
			outcome: 'refused',
			mode: 'first',
			reasons: ["after its scan, the run's tree had 1 uncommitted path(s) at its end (src/b.ts): a record names a commit"],
			worktree: true,
			afterScan: true
		});
		rmSync(join(R.root, 'src', 'b.ts'));
		nothingWritten("the worktree's");
		const untyped = firstOn(R, seamsAt(R, '2026-11-18T09:01:00.000Z', { extraRunField: true }));
		expect(untyped.report, "its own guard's").toEqual({
			outcome: 'refused',
			mode: 'first',
			reasons: ['after its scan, its own guard refuses the record it would write, a defect of the sweep (it redacts every server text): run.json: comment: a field the guard does not type: a defect of the sweep'],
			afterScan: true,
			defect: true
		});
		nothingWritten("its own guard's");
		const keeps = firstOn(R, seamsAt(R, '2026-11-18T09:02:00.000Z', {}, { ownRecord: (rec) => ({ ...rec, kept: [{ path: 'src/a.ts', key: 'typescript:S1', code: 'constx=1;//@S1', count: 1, perLine: 1 }] }) }));
		expect(keeps.report, "its own PROPER's").toEqual({
			outcome: 'refused',
			mode: 'first',
			reasons: ['after its scan, its own record is not proper or not whole (it is a first record, and it keeps or expires something): a defect of the sweep'],
			afterScan: true,
			defect: true
		});
		nothingWritten("its own PROPER's");
		const lost = firstOn(R, seamsAt(R, '2026-11-18T09:03:00.000Z', {}, { ownRecord: (rec) => ({ ...rec, found: [] }) }));
		expect(lost.report, "its own WHOLE's").toEqual({
			outcome: 'refused',
			mode: 'first',
			reasons: ["after its scan, its own record is not proper or not whole (its found is not its results.json's findings under F-16's selection): a defect of the sweep"],
			afterScan: true,
			defect: true
		});
		nothingWritten("its own WHOLE's");
		const timedOut = firstOn(R, seamsAt(R, '2026-11-18T09:04:00.000Z', { timedOut: ['src/a.ts'] }));
		expect(timedOut.code, 'not as the rules expect').toBe(EXIT.UNEXPECTED);
		expect(timedOut.report, 'not as the rules expect').toEqual({
			outcome: 'unexpected',
			mode: 'first',
			reasons: ['src/a.ts: not analysed (timeout), and no rule expects it: a new kind of skip needs its own rule beside the three in expectedNotAnalysed (scripts/sonar/baseline.ts), with its ruling, or a fix to the file, before a sweep may hold it'],
			files: ['src/a.ts'],
			timedOut: true,
			afterScan: true
		});
		nothingWritten('not as the rules expect');
	});

	it("§5.2 RUN AFTER SCAN — the run's own tree and record, and the page, judged after the scan and before anything is written: a commit made during the scan is the worktree's refusal, never a defect of the sweep; a run.json with no list of its tree's uncommitted paths, or one that says its run did not finish, is the run's own refusal; the page without its markers once the runner has counted the tree is an edit made while the sweep ran: the worktree's refusal after the scan (restated under F-R3-3)", () => {
		const R = jpwbRepo('runafter');
		R.write('src/a.ts', LINE_X);
		const code = R.commit('code', ['src/a.ts']);
		const nothingWritten = (what: string): void => {
			expect([readdirSync(join(R.root, RECORDS_DIR)), existsSync(join(R.root, BASELINE_FILE)), R.git('status', '--porcelain', '--untracked-files=all')], `${what}: nothing written`).toEqual([['cycle-6'], false, '']);
		};
		let moved = '';
		const during = (): void => {
			R.write('src/a.ts', LINE_X + LINE_Y);
			moved = R.commit('a commit during the scan', ['src/a.ts']);
		};
		const committed = firstOn(R, seamsAt(R, '2026-11-18T09:00:00.000Z', { during }));
		expect(committed.report, "a commit during the scan: the worktree's").toEqual({
			outcome: 'refused',
			mode: 'first',
			reasons: [`after its scan, the run analysed ${moved}, not ${code}`],
			worktree: true,
			afterScan: true
		});
		nothingWritten('a commit during the scan');
		/** Once the runner has written its record, run.json in the run folder `run` changed by `edit`. */
		const rewritten =
			(run: string, edit: (r: { status?: string; tree: { uncommitted?: unknown } }) => void) =>
			(): void => {
				const path = join(R.root, '.sonar-remediation', 'sweeps', run, 'run.json');
				const r = JSON.parse(readFileSync(path, 'utf8')) as { status?: string; tree: { uncommitted?: unknown } };
				edit(r);
				writeFileSync(path, recordJson(r));
			};
		const listless = firstOn(
			R,
			seamsAt(R, '2026-11-18T09:01:00.000Z', {
				after: rewritten('2026-11-18T09-01-00-000Z', (r) => {
					delete r.tree.uncommitted;
				})
			})
		);
		expect(listless.report, "a run.json with no list of its tree's uncommitted paths: the run's own").toEqual({
			outcome: 'refused',
			mode: 'first',
			reasons: ["after its scan, the run's record has no list of its tree's uncommitted paths: a record names a commit"],
			afterScan: true
		});
		nothingWritten("a run.json with no list of its tree's uncommitted paths");
		const unfinished = firstOn(
			R,
			seamsAt(R, '2026-11-18T09:02:00.000Z', {
				after: rewritten('2026-11-18T09-02-00-000Z', (r) => {
					r.status = 'running';
				})
			})
		);
		expect(unfinished.report, "a run.json that says its run did not finish: the run's own").toEqual({
			outcome: 'refused',
			mode: 'first',
			reasons: ['after its scan, the run did not finish (its record says "running")'],
			afterScan: true
		});
		nothingWritten('a run.json that says its run did not finish');
		const markerless = FIXTURE_PAGE.replace(`${RECORDS_END}\n`, '');
		const lost = firstOn(R, seamsAt(R, '2026-11-18T09:03:00.000Z', { after: () => R.write(OPERATIONS_PAGE, markerless) }));
		expect(lost.report, "the page without its markers, once the runner has counted the tree: an edit made while the sweep ran, the worktree's (F-R3-3)").toEqual({
			outcome: 'refused',
			mode: 'first',
			reasons: [`after its scan, the tree had 1 uncommitted path(s) after the runner's count (${OPERATIONS_PAGE}): a record names a commit`],
			worktree: true,
			afterScan: true
		});
		expect(R.read(OPERATIONS_PAGE), 'the page as the change during the scan left it').toBe(markerless);
		R.git('checkout', '--', OPERATIONS_PAGE);
		nothingWritten('the page without its markers');
	});

	it("§5.2 ORDER AFTER SCAN — after the scan the run's tree is judged first, then its files by their kind (R12: Design F's order, not the model's), then the run's own record, then the sweep's own guard: an edit during the scan beside a file that timed out is the worktree's refusal; a file that timed out beside a run.json with no list of its tree's uncommitted paths exits 4; that run.json beside a field the guard has no word for is the run's own refusal, never a defect", () => {
		const R = jpwbRepo('orderafter');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		/** Once the runner has written its record, run.json in the run folder `run` with no list of its tree's uncommitted paths. */
		const listless = (run: string) => (): void => {
			const path = join(R.root, '.sonar-remediation', 'sweeps', run, 'run.json');
			const r = JSON.parse(readFileSync(path, 'utf8')) as { tree: { uncommitted?: unknown } };
			delete r.tree.uncommitted;
			writeFileSync(path, recordJson(r));
		};
		const edited = firstOn(R, seamsAt(R, '2026-11-18T09:00:00.000Z', { timedOut: ['src/a.ts'], during: () => R.write('src/b.ts', 'export const b = 2;\n') }));
		expect(edited.report, "an edit during the scan, beside a file that timed out: the worktree's").toEqual({
			outcome: 'refused',
			mode: 'first',
			reasons: ["after its scan, the run's tree had 1 uncommitted path(s) at its end (src/b.ts): a record names a commit"],
			worktree: true,
			afterScan: true
		});
		rmSync(join(R.root, 'src', 'b.ts'));
		const timedOut = firstOn(R, seamsAt(R, '2026-11-18T09:01:00.000Z', { timedOut: ['src/a.ts'], after: listless('2026-11-18T09-01-00-000Z') }));
		expect(timedOut.code, 'a file that timed out, beside a run.json with no list: not as the rules expect').toBe(EXIT.UNEXPECTED);
		expect(timedOut.report, 'a file that timed out, beside a run.json with no list: not as the rules expect').toEqual({
			outcome: 'unexpected',
			mode: 'first',
			reasons: ['src/a.ts: not analysed (timeout), and no rule expects it: a new kind of skip needs its own rule beside the three in expectedNotAnalysed (scripts/sonar/baseline.ts), with its ruling, or a fix to the file, before a sweep may hold it'],
			files: ['src/a.ts'],
			timedOut: true,
			afterScan: true
		});
		const untyped = firstOn(R, seamsAt(R, '2026-11-18T09:02:00.000Z', { extraRunField: true, after: listless('2026-11-18T09-02-00-000Z') }));
		expect(untyped.report, "a run.json with no list, beside a field the guard has no word for: the run's own, never a defect").toEqual({
			outcome: 'refused',
			mode: 'first',
			reasons: ["after its scan, the run's record has no list of its tree's uncommitted paths: a record names a commit"],
			afterScan: true
		});
		expect([readdirSync(join(R.root, RECORDS_DIR)), existsSync(join(R.root, BASELINE_FILE)), R.git('status', '--porcelain', '--untracked-files=all')], 'none writes anything').toEqual([['cycle-6'], false, '']);
	});

	it("§5.2 READ AFTER SCAN — a reading git cannot give after the scan, which the history reader raises only when a use of its reading asks WHOLE at a candidate, refuses the sweep after its scan with its READ: words, never a crash, and writes nothing: --write over a first record whose results.json --redact rewrote after its data commit, so that WHOLE alone reads the data commit's own results.json, that blob lost from the object store after the runner's last count, HEAD and the tree as they were; and a reading lost by commits made after that count (another day's first record, committed and then deleted from the tree, its run.json's blob lost) is the worktree's refusal, since the tree is asked again before the read's own error is reported (restated under F-R3-2 and F-R3-3: a first sweep's history holds no blob its reading reads after the scan, so for --first only a commit after the count could lose one)", () => {
		const { R, folder, data } = started('readafter', { 'src/a.ts': LINE_X });
		const at = `${RECORDS_DIR}/${folder}/results.json`;
		const blob = R.git('rev-parse', `${data}:./${at}`).trim();
		const results = JSON.parse(R.read(at) ?? '{}') as Record<string, { findings: { message: string }[] }>;
		const [x] = results['src/a.ts']?.findings ?? [];
		if (x === undefined) throw new Error('the fixture holds a finding in src/a.ts');
		x.message = `${x.message}; declared in ${['C:', 'x', 'lib.d.ts'].join('/')}`;
		R.write(at, recordJson(results));
		R.commit('a machine path in a message of the first record', [at]);
		expect(redactOn(R).code, '--redact rewrites it').toBe(EXIT.WRITTEN);
		R.commitIndex("--redact's output");
		expect([control(R), R.git('rev-parse', `HEAD:./${at}`).trim() === blob], "the check green, and HEAD's results.json not the data commit's: WHOLE alone reads that one").toEqual([[], false]);
		const lost = commandOn(R, ['--write'], seamsAt(R, WRITE_AT, { after: () => rmSync(join(R.top, '.git', 'objects', blob.slice(0, 2), blob.slice(2))) }));
		expect(lost.code, `refused, never crashed: ${lost.refused}`).toBe(EXIT.REFUSED);
		expect(R.tryGit('cat-file', '-e', blob).status, "the data commit's results.json's blob is lost").not.toBe(0);
		expect(lost.report, 'refused after its scan, with its READ: words').toEqual({
			outcome: 'refused',
			mode: 'write',
			reasons: [`after its scan, the baseline cannot be computed: READ: git cannot give the blob ${blob}: it answered "${blob} missing"; nothing is written`],
			afterScan: true
		});
		expect([readdirSync(join(R.root, RECORDS_DIR)).sort(byCodePoint), R.git('status', '--porcelain', '--untracked-files=all')], 'nothing written').toEqual([['cycle-6', folder].sort(byCodePoint), '']);
		const F = jpwbRepo('readaftercommit');
		F.write('src/a.ts', LINE_X);
		const code = F.commit('code', ['src/a.ts']);
		const other = wholeRecord('first', '2026-11-17T09:00:00.000Z', code, { 'src/a.ts': analysedResult(runFinding('typescript:S1', 1, 'const x = 1; // @S1')) });
		let otherBlob = '';
		let deleted = '';
		const after = (): void => {
			writeRecord(F, other);
			const added = F.commit("another day's first record", [`${RECORDS_DIR}/${other.folder}`]);
			otherBlob = F.git('rev-parse', `${added}:./${RECORDS_DIR}/${other.folder}/run.json`).trim();
			F.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${other.folder}`);
			deleted = F.commitIndex('its folder deleted');
			rmSync(join(F.top, '.git', 'objects', otherBlob.slice(0, 2), otherBlob.slice(2)));
		};
		const moved = firstOn(F, seamsAt(F, SWEPT_AT, { after }));
		expect(F.tryGit('cat-file', '-e', otherBlob).status, "the other record's run.json's blob is lost").not.toBe(0);
		expect(moved.report, "a reading lost by commits made after the runner's count: the worktree's, asked before the read's own error").toEqual({
			outcome: 'refused',
			mode: 'first',
			reasons: [`after its scan, HEAD moved to ${deleted} after the runner's count, from ${code}, the commit swept: a record names a commit`],
			worktree: true,
			afterScan: true
		});
		expect([existsSync(join(F.root, RECORDS_DIR, recordFolderName('2026-11-18', code))), existsSync(join(F.root, BASELINE_FILE))], 'nothing written').toEqual([false, false]);
	});

	it("§5.1 BEFORE THE SCAN — --first refuses before its scan, in §5.1's order, each with its way out (S5's form with the faults it names), and never starts the build: one state holds an uncommitted path, a stale census, a rule set the runner cannot use (Design F 8.2), the check red, S5's form and its pinned join on the sweep's day and the page without its two markers, its shallow clone the environment too, and each is refused before every one after it, then put right in turn; then S5's join beside a proper record, before it, and a proper record already", () => {
		const R = jpwbRepo('beforescan');
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const refused = (what: string, repo: JpwbRepo): string => {
			let spawned = 0;
			const seams = seamsAt(repo, SWEPT_AT);
			const spawn: Spawn = (args) => {
				spawned += 1;
				return (seams.spawn as Spawn)(args);
			};
			const o = firstOn(repo, { ...seams, spawn });
			expect([o.code, o.report.outcome, spawned], `${what}: refused before the scan, which never started`).toEqual([EXIT.REFUSED, 'refused', 0]);
			return o.report.reasons.join(' | ');
		};
		const pinned = {
			id: 'EXC-001',
			tool: 'SonarJS',
			rule: { key: 'typescript:S1', eslintName: 'sonarjs/fixture-rule' },
			finding: 'A fixture finding.',
			why: 'A test pins the file.',
			risk: 'None in a fixture.',
			controls: 'The join reads its line.',
			approval: { ruling: 'REG-D-990', kind: 'sponsor' },
			owner: 'the toolchain session',
			pinned: { path: 'src/a.ts', code: 'const q = 9;', findings: 1 },
			term: { temporary: true, review: '2027-01-01' }
		};
		const s5Join = 'REGISTER: EXC-001: its pinned file src/a.ts holds no line `const q = 9;`: fix its path or code';
		// Every refusal after the environment at once: the page without its end marker, a register with a key S5's form
		// has no word for and a pinned entry whose file holds no line of its code, and a baseline with no record, committed
		// (the check's clause 1 reads only the register's baselines), with a rule set that is not JSON (Design F 8.2); a
		// scope file committed by git alone, so that the census is not regenerated (`commit` regenerates it); and an
		// untracked file. A shallow clone holds them all.
		const usableRules = R.read(RULES_FILE) ?? '';
		R.write(OPERATIONS_PAGE, FIXTURE_PAGE.replace(`${RECORDS_END}\n`, ''));
		R.write(REGISTER_FILE, `${JSON.stringify({ ...FIXTURE_REGISTER, exceptions: [pinned], stray: 'a key S5 has no word for' }, null, '\t')}\n`);
		R.write(BASELINE_FILE, '{}\n');
		R.write(RULES_FILE, '{ not json\n');
		R.commit('the page without its end marker, a register S5 refuses whose pinned entry fails its join, a baseline with no record, and a rule set that is not JSON', [OPERATIONS_PAGE, REGISTER_FILE, BASELINE_FILE, RULES_FILE]);
		R.write('src/b.ts', 'export const b = 2;\n');
		R.git('add', '--', 'src/b.ts');
		R.git('commit', '-q', '-m', 'a scope file, and the census not regenerated');
		R.write('src/c.ts', 'export const c = 3;\n');
		const shallow = R.clone('beforescanc', '--depth', '1');
		shallow.write('src/c.ts', 'export const c = 3;\n');
		expect(refused('a shallow clone, and every later refusal', shallow), 'the environment, before every other').toBe(`ENV: ${SHALLOW_CLONE}`);
		expect(refused('an untracked file, and every later refusal', R), 'an uncommitted path, before the census').toBe(
			'a record names a commit, and the tree holds uncommitted paths: src/c.ts: commit it, or git checkout HEAD -- src/c.ts'
		);
		rmSync(join(R.root, 'src', 'c.ts'));
		expect(refused('a stale census, and every later refusal', R), 'the census, before the rule set and the check').toBe(
			`${CENSUS_FILE}: 1 file(s) in scope but not in the census: src/b.ts. Run \`bun run sonar:census\` and commit the result.`
		);
		R.commit('the census regenerated');
		expect(refused('a rule set that is not JSON, and every later refusal', R), "the rule set, in the runner's words, before the check (Design F 8.2)").toBe(
			'the rule set is not usable: the rule set is not JSON'
		);
		R.write(RULES_FILE, usableRules);
		R.commit('the rule set put back', [RULES_FILE]);
		// From Step 11 the check's clause 7 runs S5's form and its pinned join on the day it is given, before any proper
		// version and once one exists (F:L611-612, L722; R19), so each of the register's states below is refused as the
		// check's red, on the sweep's day, with S5's own words; the sweep's own S5 refusal after the check reads the same
		// register and joins it on the same day, so no state the check holds green reaches it (F:L230: "S5's form and join
		// are read and checked here").
		const checkRed = (...reds: string[]): string => `the check is red, and a sweep records only a tree the check holds green: ${reds.join('; ')}`;
		const s5Form = `REGISTER: ${REGISTER_FILE}: unknown top-level key "stray"`;
		expect(refused('the check red, and every later refusal', R), 'the check, its clause 1 and its S5 form').toBe(checkRed('BEFORE: a baseline file, and no record: delete it (git rm it if HEAD holds it)', s5Form));
		R.git('rm', '-q', '--', BASELINE_FILE);
		R.commitIndex('the baseline deleted');
		expect(refused("S5's form, its pinned join, and the page without its end marker", R), "S5's form, the check's, before its join").toBe(checkRed(s5Form));
		R.write(REGISTER_FILE, `${JSON.stringify({ ...FIXTURE_REGISTER, exceptions: [pinned] }, null, '\t')}\n`);
		R.commit("the register's stray key taken out", [REGISTER_FILE]);
		expect(refused("S5's pinned join, and the page without its end marker", R), "S5's join on the sweep's day, the check's, before the page").toBe(checkRed(s5Join));
		setBaselines(R, []);
		R.commit('the register put back', [REGISTER_FILE]);
		expect(refused('the page without its markers', R), 'the page').toBe(
			`${OPERATIONS_PAGE} is without its two markers (${RECORDS_BEGIN} and ${RECORDS_END}, each on a line of its own, the end after the begin): put them back where they were, and commit the page`
		);
		R.write(OPERATIONS_PAGE, FIXTURE_PAGE);
		R.commit('the page put back', [OPERATIONS_PAGE]);
		// Beside a proper record the page without its markers is the check's red (clause 6), so it is asserted beside none.
		// S5's join stands beside one too, the check's red there as well (the case Step 11 restates: until then the check
		// left S5 to the sweep's own refusal), and beside it R-RUN's, since the entry pins a finding BASE-001 never found
		// (F:L372-373). No fixture can hold a record of today's name: its folder names HEAD, which neither HEAD's tree nor
		// any commit before it can hold.
		const { folder } = firstCommitted(R);
		expect(control(R), 'the data commit').toEqual([]);
		// A new entry, so a new id (Design F 8.4 §5.3): EXC-001 left the register at the commit before, and held again it
		// would be a reused number, a red of its own that this order does not read.
		R.write(REGISTER_FILE, `${JSON.stringify({ ...FIXTURE_REGISTER, exceptions: [{ ...pinned, id: 'EXC-002' }], baselines: [base001(folder)] }, null, '\t')}\n`);
		R.commit('a pinned entry whose file holds no line of its code, beside BASE-001', [REGISTER_FILE]);
		const rRun =
			'REGISTER: S1 `constq=9;`: the running pins EXC-002 pin 1 finding(s); BASE-001 found 0, and the records have expired 0 of them, so at most 0 can be pinned: each finding BASE-001 found is pinned once at most (lower or remove a running pin)';
		expect(refused("S5's pinned join, and a proper record already", R), "S5's join and R-RUN, the check's, before the proper record").toBe(
			checkRed('REGISTER: EXC-002: its pinned file src/a.ts holds no line `const q = 9;`: fix its path or code', rRun)
		);
		setBaselines(R, [base001(folder)]);
		R.commit('the register put back, BASE-001 in it', [REGISTER_FILE]);
		expect(control(R), 'the register put back').toEqual([]);
		expect(refused('a proper record already', R), '--first again').toBe(`--first is the first sweep, and HEAD's history holds a proper record already (${folder}): a later sweep is --write`);
	});

	it("§5.1 S5 FORM ALONE — a register whose only fault is S5's form, in an entry with no pin, which the join never reads, beside a pinned entry whose join holds, every other clause green: --first is refused before its scan by the check, in clause 7's REGISTER words, the whole refusal asserted before the check alone is; put right, --first writes (the lead's answer 6 of order (4): this state alone tells clause 7's form from the sweep's own S5 form after the check, its backstop)", () => {
		const R = jpwbRepo('s5formalone');
		R.write('src/a.ts', LINE_X);
		const pin = exceptionEntry('EXC-001', { pinned: { path: 'src/a.ts', code: LINE_X.replace(/\r?\n$/, ''), findings: 1 } }, { temporary: true, expiry: '2027-12-01' });
		const unpinned = exceptionEntry('EXC-002', { locations: [{ path: 'src/a.ts', markers: 1 }] }, { temporary: true, review: '2027-01-01' });
		const registerOf = (...exceptions: readonly Entry[]): string => `${JSON.stringify({ ...FIXTURE_REGISTER, exceptions }, null, '\t')}\n`;
		R.write(REGISTER_FILE, registerOf(pin, { ...unpinned, owner: '' }));
		R.commit('code; a pin whose join holds, and an entry with no pin whose owner is empty', ['src/a.ts', REGISTER_FILE]);
		const fault = 'REGISTER: EXC-002: "owner" is missing or empty (JAN-ENGC-001 §7.4)';
		let spawned = 0;
		const seams = seamsAt(R, SWEPT_AT);
		const spawn: Spawn = (args) => {
			spawned += 1;
			return (seams.spawn as Spawn)(args);
		};
		const o = firstOn(R, { ...seams, spawn });
		expect([o.code, o.report.outcome, spawned], `refused before the scan, which never started: ${o.refused}`).toEqual([EXIT.REFUSED, 'refused', 0]);
		expect(o.report.reasons.join(' | '), "the check's refusal, whole, in clause 7's words").toBe(`the check is red, and a sweep records only a tree the check holds green: ${fault}`);
		expect(control(R), "the check alone: clause 7's form, that fault alone, every other clause green").toEqual([fault]);
		R.write(REGISTER_FILE, registerOf(pin, unpinned));
		R.commit('its owner named', [REGISTER_FILE]);
		expect(control(R), 'put right: green').toEqual([]);
		const w = firstOn(R, seamsAt(R, SWEPT_AT));
		expect(w.report.outcome, `put right, --first writes: ${w.refused}`).toBe('written');
	});

	it('§5.1 ONE COUNT FIRST — --first counts uncommitted paths by the one count, the page by its text read as LF in the work tree (W5-4): a page whose line endings alone a tool rewrote is listed by git and counted by neither --first nor the runner, and --first writes its record', () => {
		const R = jpwbRepo('onecountfirst');
		R.write('src/a.ts', LINE_X);
		const code = R.commit('code', ['src/a.ts']);
		R.write(OPERATIONS_PAGE, FIXTURE_PAGE.replaceAll('\n', '\r\n'));
		expect(R.git('status', '--porcelain', '--', OPERATIONS_PAGE), 'git lists the page, its line endings alone rewritten').toBe(` M ${core.JPWB_PREFIX}${OPERATIONS_PAGE}\n`);
		const o = firstOn(R, seamsAt(R, SWEPT_AT));
		expect([o.report.outcome, o.report.record], `written: ${o.refused}`).toEqual(['written', `${RECORDS_DIR}/${recordFolderName('2026-11-18', code)}`]);
	});

	it("§3 RECORD — the four files --first writes: sweep.json lists a file a rule expects not to analyse, with its kind; results.json's message holds the home folder written <home>; README.md names each path in backticks, the file not analysed with the rule's words beside the server's, and each finding of F-16's selection with its message", () => {
		const R = jpwbRepo('recordfiles');
		R.write('src/a.ts', 'const x = 1; // @S1 @HOMEPATH\n');
		R.write('src/types.d.ts', 'export type T = 1;\n');
		R.commit('code', ['src/a.ts', 'src/types.d.ts']);
		const { folder } = firstCommitted(R);
		expect(control(R), 'the data commit').toEqual([]);
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		expect(rec.notAnalysed, 'the file a rule expects not to analyse').toEqual([{ path: 'src/types.d.ts', kind: 'notIndexed' }]);
		expect(rec.outcome, 'its numbers, for its cycle line').toEqual({ listed: 2, analysed: 1, notAnalysed: 1, findings: 1, files: 1, new: 0, fallen: 0, kept: 0, expired: 0, expiredMarked: 0 });
		const message = recordFile<RunResults>(R, folder, 'results.json')['src/a.ts']?.findings[0]?.message;
		const below = join(SWEEP_HOME, 'lib', 'x.d.ts').slice(SWEEP_HOME.length);
		expect(message, 'the home folder written <home>').toBe(`S1 on 'const x = 1; // @S1 @HOMEPATH'; declared in <home>${below}`);
		const readme = R.read(`${RECORDS_DIR}/${folder}/README.md`) ?? '';
		for (const line of [
			`| Record | \`${RECORDS_DIR}/${folder}\` |`,
			`| Rule set | \`${RULES_FILE}\`, sha256 \`${core.sha256(R.read(RULES_FILE) ?? '')}\` |`,
			`| Scope | \`${CENSUS_FILE}\`, sha256 \`${rec.provenance.census}\`: 2 files, 1 analysed |`,
			'| `src/types.d.ts` | a declaration file, which SonarJS leaves out by default (**/*.d.ts) | the server indexed no file ("0 files indexed") |',
			'### `src/a.ts`',
			`- typescript:S1 1:1 ${message ?? ''}`,
			'The first engine baseline, `BASE-001`, is what this sweep found, exactly (`verif/floors/sonar-engine.baseline.json`).'
		]) {
			expect(readme.split('\n'), 'README.md').toContain(line);
		}
		expect(cell('a|b\r\nc\rd\ne'), "the README's cell: | as its entity, and each line end, CR LF, CR or LF, one space").toBe('a&#124;b c d e');
	});

	it("R20 NAMES — the account's names the sweep redacts with: archive-scan's, trimmed and lower case, and beside each the OS's own spelling where it differs (R7-2); Bun's placeholder and a name shorter than two dropped", () => {
		const home = ['C:', 'Users', 'İpek'].join('\\');
		expect(accountSpellings({ USERNAME: 'İpek', USERPROFILE: home }, { username: 'unknown', homedir: home }), 'a name holding U+0130').toEqual(['İpek'.toLowerCase(), 'İpek']);
		expect(accountSpellings({}, { username: 'unknown', homedir: `${home}\\` }), "the home folder's own spelling alone, from its last segment that is not empty").toEqual(['İpek'.toLowerCase(), 'İpek']);
		expect(accountSpellings({}, { username: ' jdoe ', homedir: ['', 'home', 'jdoe'].join('/') }), 'one name, already lower case').toEqual(['jdoe']);
		expect(accountSpellings({}, { username: 'x' }), 'a name shorter than two, and no other').toEqual([]);
	});
});

// ── Design F's --write, through the fake runner (S4; Design F §5.1, §5.2, §5.3, §5.4) ──────────────────────────────
//
// `--write` as the command runs it (sweep.ts's `writeSweep`), over real-layout fixtures whose first sweep is committed
// (`started`), its scan the fake runner's. Its pre-scan shares --first's core, and adds the approved record's engine,
// rule set and scope settings, and "--write when no version exists"; after its scan, the run's own engine is checked
// again (R17); its record takes lastSweep as its previous, keeps what that record found in a file this sweep did not
// analyse, lists each exception past its term, and is held over every proper record. Each fixture that commits a
// sweep's output asserts its CONTROL green (B13). The scenarios of the plan's Step 8 are its part b's, in their own file.

describe("Design F's --write, through the fake runner: the approved record's engine again after the scan, lastSweep as the previous record and its kept lines, EXPIRED and EXPIRED MARKED, the held count over every proper record, NEW, FALLEN and the unchanged-bytes report (S4; Design F §5.1, §5.2, §5.3)", () => {
	it("R17 ENGINE AFTER SCAN — --write checks its run's own engine, rule set and scope settings against the approved record's again after its scan: a run.json under another SonarJS is refused after the scan, naming no file and no defect, and nothing is written", () => {
		const { R } = started('writer17', { 'src/a.ts': LINE_X });
		const other = runFileEdited<{ engine: Record<string, string> }>(R, WRITE_AT, 'run.json', (r) => {
			r.engine = { ...r.engine, sonarjs: '14.5.0.1' };
		});
		const o = commandOn(R, ['--write'], seamsAt(R, WRITE_AT, { after: other }));
		expect([o.code, o.report], 'refused after its scan').toEqual([
			EXIT.REFUSED,
			{ outcome: 'refused', mode: 'write', reasons: [`after its scan, the approved record was taken under sonarjs ${ENGINE.sonarjs}, and this sweep runs 14.5.0.1: ${REBASELINE}`], afterScan: true }
		]);
		expect([readdirSync(join(R.root, RECORDS_DIR)).length, R.git('status', '--porcelain', '--untracked-files=all')], 'nothing written').toEqual([2, '']);
	});

	it("§5.2 WRITE LAST — --write takes lastSweep, the newest record of HEAD's tree, as its previous one, and holds each identity at the least any proper record found: a copy of a held line stays new at every later --write, held at BASE-001's count; each sweep committed, the check green", () => {
		const { R, folder: first } = started('writelast', { 'src/a.ts': LINE_X });
		R.write('src/b.ts', LINE_X);
		R.commit('a copy of the held line', ['src/b.ts']);
		const one = writeCommitted(R, WRITE_AT);
		const two = writeCommitted(R, WRITE_AFTER);
		expect([one.o.report?.newFindings, two.o.report?.newFindings], 'new at each --write').toEqual([1, 1]);
		expect(
			[recordFile<SweepRecord>(R, one.folder, 'sweep.json').previous, recordFile<SweepRecord>(R, two.folder, 'sweep.json').previous],
			'each takes the newest record before it as its previous'
		).toEqual([first, one.folder]);
		expect(heldNow(R), "held at BASE-001's count").toEqual({ [HELD_X]: 1 });
	});

	it("§5.2 KEPT TEXT — KEPT reads a file's lines from the clean work tree as the runner decodes them (toString('utf8')), a byte that is not UTF-8 read as U+FFFD: a file grown past SonarJS's limit keeps the finding on a line that holds such a byte", () => {
		const R = jpwbRepo('keptbytes');
		const line = Buffer.concat([Buffer.from('const x = "'), Buffer.from([0xff]), Buffer.from('"; // @S1\n')]);
		R.write('src/a.ts', line);
		R.commit('code', ['src/a.ts']);
		firstCommitted(R);
		expect(control(R), 'the data commit').toEqual([]);
		R.write('src/a.ts', Buffer.concat([line, Buffer.from(PAST_SONARJS)]));
		R.commit("a.ts grown past SonarJS's limit", ['src/a.ts']);
		const { folder } = writeCommitted(R, WRITE_AT);
		expect(recordFile<SweepRecord>(R, folder, 'sweep.json').kept, 'kept, its code as the runner read the line').toEqual([
			{ path: 'src/a.ts', key: 'typescript:S1', code: 'constx="�";//@S1', count: 1, perLine: 1 }
		]);
	});

	it("§5.3 EXPIRED WRITE — --write past the terms of a pinned and a marked entry: its record lists the pin whole, and the marked file with its sites from S5's scan of the census files; the pinned finding falls from held and is new, never reported apart, each marked site is new (F-31), and the report, the README and the cycle line count them alike (F-42); committed, the check is green", () => {
		const pinnedLine = 'let w = 0; // @S1';
		const { R, folder: first } = started('writeexpired', { 'src/p.ts': `${pinnedLine}\n`, 'src/m.ts': markedSites('EXC-002', 1) });
		const pin = exceptionEntry('EXC-001', { pinned: { path: 'src/p.ts', code: pinnedLine, findings: 1 } }, { temporary: true, expiry: '2026-12-01' });
		// The marked entry's rule is not the pin's: its record holds none (§3), so the README and the report name it by
		// the register the sweep read before its scan, and a line naming the other entry's rule is seen.
		const mark: Entry = {
			...exceptionEntry('EXC-002', { locations: [{ path: 'src/m.ts', markers: 1 }] }, { temporary: true, expiry: '2026-12-10' }),
			rule: { key: 'typescript:S5', eslintName: 'sonarjs/fixture-rule' }
		};
		R.write(REGISTER_FILE, `${JSON.stringify({ ...FIXTURE_REGISTER, exceptions: [pin, mark], baselines: [base001(first)] }, null, '\t')}\n`);
		R.commit('a pinned and a marked exception', [REGISTER_FILE]);
		expect(control(R), 'the register committed').toEqual([]);
		const { folder, o } = writeCommitted(R, WRITE_AT);
		const rec = recordFile<SweepRecord>(R, folder, 'sweep.json');
		expect(rec.expired, 'the pin, whole').toEqual([{ entry: 'EXC-001', ruling: 'REG-D-900', path: 'src/p.ts', key: 'typescript:S1', code: 'letw=0;//@S1', expiry: '2026-12-01', named: 1 }]);
		expect(rec.expiredMarked, "the marked file, with its sites from S5's scan").toEqual([{ entry: 'EXC-002', path: 'src/m.ts', sites: 1 }]);
		expect(
			[o.code, o.report?.newFindings, rec.outcome.new, rec.outcome.fallen, rec.outcome.expired, rec.outcome.expiredMarked],
			'two new, the pinned finding and the marked site; one fallen; one pinned and one marked entry expired'
		).toEqual([EXIT.NEW_FINDINGS, 2, 2, 1, 1, 1]);
		expect(heldNow(R), 'the pin no longer held').toEqual({});
		expect(o.said, 'its fall not reported apart: this sweep expired it').not.toContain('fallen apart');
		expect(o.said, "the report: the marked site new, with its entry's rule").toContain("new: EXC-002's marked sites, past its term: typescript:S5, 1 in src/m.ts\n");
		const readme = (R.read(`${RECORDS_DIR}/${folder}/README.md`) ?? '').split('\n');
		expect(readme, 'the README').toEqual(
			expect.arrayContaining([
				'New: 2 finding(s), not held: each is to be fixed, or excepted.',
				'- S1: 1, at `src/p.ts` line 1',
				"- EXC-002's marked sites, past its term: typescript:S5, 1 in `src/m.ts`",
				'Expired: 2 exception(s) past their term; each finding of theirs is new.',
				'- EXC-001, pinned, its expiry 2026-12-01: typescript:S1 in `src/p.ts`, 1 named',
				'- EXC-002, marked: typescript:S5 in `src/m.ts`, 1 site(s)'
			])
		);
		expect(pageRegion(R.read(OPERATIONS_PAGE) ?? '')?.lines.at(-1), 'the cycle line').toContain('; 2 new, 1 fallen, 2 expired.');
	});

	it("§5.2 SAME BYTES — the unchanged-bytes report: a fall is reported apart only when this sweep does not newly expire its identity and every place the last sweep found it is in a file whose bytes (results.json's sha256) did not change; nothing is judged on it", () => {
		const x = 'const x = 1;';
		const y = 'const y = 2;';
		const was: RunResults = {
			'src/a.ts': { ...analysedResult(runFinding('typescript:S1', 1, x)), sha256: 'a' },
			'src/b.ts': { ...analysedResult(runFinding('typescript:S1', 1, x)), sha256: 'b' },
			'src/c.ts': { ...analysedResult(runFinding('typescript:S2', 1, y)), sha256: 'c' }
		};
		const first = sweepRecord('first', SWEPT_AT, { found: [...foundOf(was), ...foundW('src/p.ts')].sort((m, n) => byCodePoint(m.rule, n.rule) || byCodePoint(m.code, n.code)) });
		const now: RunResults = {
			'src/a.ts': { ...analysedResult(runFinding('typescript:S1', 1, x)), sha256: 'a' },
			'src/b.ts': { ...analysedResult(), sha256: 'b' },
			'src/c.ts': { ...analysedResult(), sha256: 'c2' }
		};
		const rec = sweepRecord('write', WRITE_AT, { found: [...foundOf(now), ...foundW('src/p.ts')].sort((m, n) => byCodePoint(m.rule, n.rule) || byCodePoint(m.code, n.code)), expired: [pinOfW('EXC-001', 'src/p.ts', 'REG-D-900', '2026-12-01')] });
		const previous: PreviousRecord = { folder: recordFolderName(first.date, first.commit), rec: first, results: { ...was, 'src/p.ts': { ...analysedResult(), sha256: 'p' } } };
		const nowAll: RunResults = { ...now, 'src/p.ts': { ...analysedResult(), sha256: 'p' } };
		const fallen = (c: Comparison): string[] => c.fallen.map((f) => `${f.rule} ${f.code} ${f.count}${f.sameBytes ? ' apart' : ''}`);
		expect(fallen(comparisonOf([first], rec, previous, nowAll)), 'x apart, its bytes unchanged; w newly expired; y its bytes changed').toEqual(['S1 constx=1; 1 apart', 'S1 letw=0; 1', 'S2 consty=2; 1']);
		expect(fallen(comparisonOf([first], rec, { ...previous, results: undefined }, nowAll)), "with the last sweep's results.json unread, none apart").toEqual(['S1 constx=1; 1', 'S1 letw=0; 1', 'S2 consty=2; 1']);
		expect(comparisonOf([first], rec, previous, nowAll).new, "w's finding, new").toEqual([{ rule: 'S1', code: 'letw=0;', count: 1, at: [{ path: 'src/p.ts', line: 1 }] }]);
		// An item an earlier record listed is no new expiry: w, held 1 past its pin (2 found, 1 named), falls to 0 when the
		// engine no longer reports q.ts's, whose bytes did not change; the pin was expired before, so the fall is the bytes'.
		const item = pinOfW('EXC-001', 'src/p.ts', 'REG-D-900', '2026-12-01');
		const twice = sweepRecord('first', SWEPT_AT, { found: foundW('src/p.ts', 'src/q.ts') });
		const listed = sweepRecord('write', WRITE_AT, { found: foundW('src/p.ts', 'src/q.ts'), expired: [item] });
		const again = sweepRecord('write', WRITE_AFTER, { found: foundW('src/p.ts'), expired: [item] });
		const bytes: RunResults = { 'src/p.ts': { ...analysedResult(), sha256: 'p' }, 'src/q.ts': { ...analysedResult(), sha256: 'q' } };
		const last: PreviousRecord = { folder: recordFolderName(listed.date, listed.commit), rec: listed, results: bytes };
		expect(fallen(comparisonOf([twice, listed], again, last, bytes)), 'an item an earlier record listed: the fall judged by the bytes, apart').toEqual(['S1 letw=0; 1 apart']);
		// Every place, not some: z in two files, one of which changed; and q in a file neither results.json holds.
		const z = runFinding('typescript:S3', 1, 'const z = 3;');
		const q = runFinding('typescript:S4', 1, 'const q = 4;');
		const zWas: RunResults = { 'src/d.ts': { ...analysedResult(z), sha256: 'd' }, 'src/e.ts': { ...analysedResult(z), sha256: 'e' } };
		const zFirst = sweepRecord('first', SWEPT_AT, { found: foundOf({ ...zWas, 'src/f.ts': analysedResult(q) }) });
		const zNow: RunResults = { 'src/d.ts': { ...analysedResult(z), sha256: 'd' }, 'src/e.ts': { ...analysedResult(), sha256: 'e2' } };
		const zRec = sweepRecord('write', WRITE_AT, { found: foundOf(zNow) });
		const zPrevious: PreviousRecord = { folder: recordFolderName(zFirst.date, zFirst.commit), rec: zFirst, results: zWas };
		expect(fallen(comparisonOf([zFirst], zRec, zPrevious, zNow)), "one of its files changed: not apart; a file neither results.json holds: not apart").toEqual(['S3 constz=3; 1', 'S4 constq=4; 1']);
		// A fall with no place in the previous record (a record that found nothing, not among the evidence) is never apart:
		// "all its places" are none.
		const nothing = sweepRecord('first', SWEPT_AT);
		const elsewhere: PreviousRecord = { folder: recordFolderName(nothing.date, nothing.commit), rec: nothing, results: {} };
		expect(fallen(comparisonOf([zFirst], zRec, elsewhere, zNow)), 'no place: not apart').toEqual(['S3 constz=3; 1', 'S4 constq=4; 1']);
	});
});

// ── Design F's --fit (S4; Design F §5.2, §6) ─────────────────────────────────────────────────────────────────────

/** A git state file or folder of a fixture's checkout, by `git rev-parse --path-format=absolute --git-path`. */
function gitPathOf(R: JpwbRepo, name: string): string {
	return R.git('rev-parse', '--path-format=absolute', '--git-path', name).trim();
}

/** The file of a loose object of a fixture's checkout, by its id: removed, git cannot give the object. */
function looseObject(R: JpwbRepo, oid: string): string {
	return join(R.top, '.git', 'objects', oid.slice(0, 2), oid.slice(2));
}

/**
 * A fixture whose later record's folder is deleted from HEAD's tree, RECORDS STAY's red alone: the data commit's first
 * record A; B, a later --write record of HEAD, committed whole with the baseline and the page (`later`); then B's folder
 * deleted, the baseline and the page as HEAD's tree gives them.
 */
function laterRecordDeleted(name: string): { readonly R: JpwbRepo; readonly A: FixtureRecord; readonly B: FixtureRecord; readonly later: string } {
	const { R, w: A } = dataCommitted(name);
	const B = wholeRecord('write', '2026-12-18T09:00:00.000Z', R.head(), XY_RESULTS);
	writeRecord(R, B);
	writeDerived(R, [A, B]);
	const later = R.commit('a later record', dataPaths([B]));
	R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${B.folder}`);
	writeDerived(R, [A], [A, B]);
	R.commit("the later record's folder deleted, the baseline and the page as HEAD's tree gives them", [RECORDS_DIR, BASELINE_FILE, OPERATIONS_PAGE, REGISTER_FILE]);
	return { R, A, B, later };
}

describe("Design F's --fit, through the command and with no scan: its refusals in Design F's order, each with its way out; the folders put back from their sources; the index read through a fresh port; the baseline and the page written LF beside their places and renamed, staged, and every path staged printed (S4; Design F §5.2, §6)", () => {
	it("§5.2 FIT REFUSALS — --fit refuses in Design F's order, each with its way out, and puts back, writes and stages nothing: the environment; an operation in progress, named alone; a sparse checkout without the records folder; the page without its two markers; an edit of the page outside them that is not staged; each before every one after it, then put right in turn, and --fit writes", () => {
		const { R } = dataCommitted('fitrefusals');
		const page = R.read(OPERATIONS_PAGE) ?? '';
		const edited = page.replace('Prose the page keeps.', 'Prose the page keeps, edited by hand.');
		expect(edited, 'a prose edit outside the markers').not.toBe(page);
		// A shallow clone with a merge in progress: the environment, first.
		const shallow = R.clone('fitrefusalsc', '--depth', '1');
		writeFileSync(gitPathOf(shallow, 'MERGE_HEAD'), `${shallow.head()}\n`);
		expect(fitRefused(shallow, 'a shallow clone, a merge in progress'), 'the environment, before every other').toBe(`ENV: ${SHALLOW_CLONE}`);
		// The checkout itself: the records folder left out of a sparse checkout, the page's end marker taken out and its
		// prose edited by hand, not staged, and a merge in progress.
		R.sparse([`${RECORDS_DIR}/`]);
		R.write(OPERATIONS_PAGE, edited.replace(`${RECORDS_END}\n`, ''));
		writeFileSync(gitPathOf(R, 'MERGE_HEAD'), `${R.head()}\n`);
		expect(fitRefused(R, 'every refusal after the environment'), 'the operation, alone, before every other').toBe(FIT_SAYS.operation('MERGE_HEAD', 'a merge: commit it'));
		rmSync(gitPathOf(R, 'MERGE_HEAD'));
		expect(fitRefused(R, 'the sparse checkout, the markers and the edit'), 'the sparse checkout, before the page').toBe(FIT_SAYS.sparseRecords);
		R.git('sparse-checkout', 'disable');
		expect(fitRefused(R, 'the markers and the edit'), "the page's markers, before its edit").toBe(FIT_SAYS.markers);
		R.write(OPERATIONS_PAGE, edited);
		expect(fitRefused(R, 'the edit'), 'the edit outside the markers, not staged').toBe(FIT_SAYS.unstaged);
		R.git('add', '--', OPERATIONS_PAGE);
		const o = fitOn(R);
		expect([o.code, o.report], `the edit staged, --fit writes: ${o.refused}`).toEqual([EXIT.WRITTEN, { outcome: 'written', mode: 'fit', reasons: [] }]);
		expect(R.read(OPERATIONS_PAGE), 'the staged prose edit kept').toBe(edited);
	});

	it("§5.2 FIT STATES — while an operation is in progress, --fit names its state alone, before any other refusal, with its own way out: each of Design F's seven, found by its --git-path; two at once, the first in Design F's order", () => {
		const { R } = dataCommitted('fitstates');
		const DIRECTORIES = new Set(['rebase-merge', 'rebase-apply', 'sequencer']);
		const make = (name: string): void => {
			if (DIRECTORIES.has(name)) mkdirSync(gitPathOf(R, name), { recursive: true });
			else writeFileSync(gitPathOf(R, name), `${R.head()}\n`);
		};
		const ways: Readonly<Record<string, string>> = {
			MERGE_HEAD: 'a merge: commit it',
			SQUASH_MSG: 'a squash merge: commit it if anything is staged; otherwise, or to drop it, `git reset --merge`, which keeps unstaged and untracked work',
			CHERRY_PICK_HEAD: 'a cherry-pick: commit it, or `git cherry-pick --continue`',
			REVERT_HEAD: 'a revert: commit it, or `git revert --continue`',
			'rebase-merge': 'a rebase: `git rebase --continue` or `--abort`',
			'rebase-apply': 'a rebase or `git am`: `git rebase --continue` or `--abort`; or `git am --continue` or `--abort`',
			sequencer:
				'several picks or reverts in progress: `git cherry-pick --continue` applies the rest to the branch checked out now, `git cherry-pick --quit` stops them and keeps what was done; `git revert` likewise'
		};
		// Each state beside a later refusal, the page without its end marker: the state is named alone.
		R.write(OPERATIONS_PAGE, (R.read(OPERATIONS_PAGE) ?? '').replace(`${RECORDS_END}\n`, ''));
		for (const [name, way] of Object.entries(ways)) {
			make(name);
			expect(fitRefused(R, name), name).toBe(FIT_SAYS.operation(name, way));
			rmSync(gitPathOf(R, name), { recursive: true, force: true });
		}
		make('sequencer');
		make('CHERRY_PICK_HEAD');
		expect(fitRefused(R, 'a pick stopped among several'), 'the first in the order, named alone').toBe(FIT_SAYS.operation('CHERRY_PICK_HEAD', ways.CHERRY_PICK_HEAD ?? ''));
		rmSync(gitPathOf(R, 'CHERRY_PICK_HEAD'));
		rmSync(gitPathOf(R, 'sequencer'), { recursive: true, force: true });
		expect(fitRefused(R, 'no operation'), 'then the page').toBe(FIT_SAYS.markers);
	});

	it("§5.2 FIT SPARSE — a sparse checkout that leaves out the page, the baseline or the records folder is refused, each named: the page and the baseline in the check's words, since the check reads both from the work tree, then the records folder in --fit's, since --fit puts record folders back there; each alone; none left out, --fit writes", () => {
		const { R } = dataCommitted('fitsparse');
		R.sparse([OPERATIONS_PAGE, BASELINE_FILE, `${RECORDS_DIR}/`]);
		expect(fitRefused(R, 'all three left out'), 'each named, in one refusal, in its order').toBe([envSparse(OPERATIONS_PAGE), envSparse(BASELINE_FILE), FIT_SAYS.sparseRecords].join('; '));
		R.sparse([OPERATIONS_PAGE]);
		expect(fitRefused(R, 'the page left out'), 'the page alone').toBe(envSparse(OPERATIONS_PAGE));
		R.sparse([BASELINE_FILE]);
		expect(fitRefused(R, 'the baseline left out'), 'the baseline alone').toBe(envSparse(BASELINE_FILE));
		R.git('sparse-checkout', 'disable');
		const o = fitOn(R);
		expect([o.code, o.report?.outcome], `none left out, --fit writes: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
	});

	it("§5.2 FIT PAGE — --fit reads the page as text, CR LF read as LF, and refuses an edit outside its two markers that is not staged, above them or below them: CR LF alone, a line between the markers or an edit staged is no such edit; when the index's page lacks its markers, or the index holds no page, the whole page is compared with it", () => {
		const { R } = dataCommitted('fitpage');
		const page = R.read(OPERATIONS_PAGE) ?? '';
		const writes = (what: string): void => {
			const o = fitOn(R);
			expect([o.code, o.report?.outcome], `${what}: --fit writes: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		};
		R.write(OPERATIONS_PAGE, page.replaceAll('\n', '\r\n'));
		writes('the page in CR LF, not staged');
		R.write(OPERATIONS_PAGE, page.replace(`${RECORDS_END}\n`, `- a line by hand\n${RECORDS_END}\n`));
		writes('a line between the markers, not staged');
		expect(R.read(OPERATIONS_PAGE), 'the lines between them written again').toBe(page);
		R.write(OPERATIONS_PAGE, `${page}A line after the end marker.\n`);
		expect(fitRefused(R, 'a line after the end marker, not staged'), 'an edit below the markers').toBe(FIT_SAYS.unstaged);
		R.write(OPERATIONS_PAGE, page.replace('# ops', '# ops, edited'));
		expect(fitRefused(R, 'a heading edited, not staged'), 'an edit above the markers').toBe(FIT_SAYS.unstaged);
		R.git('add', '--', OPERATIONS_PAGE);
		writes('the heading edit staged');
		R.write(OPERATIONS_PAGE, page.replace(`${RECORDS_END}\n`, ''));
		R.git('add', '--', OPERATIONS_PAGE);
		R.write(OPERATIONS_PAGE, page);
		expect(fitRefused(R, 'the markers put back, not staged'), "the index's page without its markers: the whole page compared").toBe(FIT_SAYS.indexPage);
		R.git('add', '--', OPERATIONS_PAGE);
		writes('the markers put back and staged');
		R.git('rm', '-q', '--cached', '--', OPERATIONS_PAGE);
		expect(fitRefused(R, 'the page taken out of the index'), 'the whole page compared with none').toBe(FIT_SAYS.indexPage);
		R.git('add', '--', OPERATIONS_PAGE);
		writes('the page staged again');
	});

	it("§5.2 FIT RESTORE — --fit puts back each record folder RECORDS STAY requires and each of HEAD's tree that is not proper, not whole or not listed at its path, from the newest listed commit that holds a proper version of that folder whole (R13: one source per folder, over every proper version), by git restore --staged --worktree with no overlay, a file the source lacks gone; it prints each, staged; one commit of what it staged is green", () => {
		const { R, code } = dataCommitted('fitrestore');
		// G: two proper versions of one folder (two sweeps of one commit on one day), each committed whole and deleted in
		// turn, then the first one's sweep.json committed alone, where it is not whole, and deleted: the newest listed
		// commit that holds a proper version of G whole is the second version's; the first version's own is older.
		const v1 = wholeRecord('write', '2026-12-18T09:00:00.000Z', code, XY_RESULTS);
		const v2 = wholeRecord('write', '2026-12-18T10:00:00.000Z', code, XY_RESULTS);
		expect(v2.folder, 'one folder').toBe(v1.folder);
		const G = `${RECORDS_DIR}/${v1.folder}`;
		writeRecord(R, v1);
		R.commit("G's first version", [G]);
		R.git('rm', '-r', '-q', '--', G);
		R.commitIndex('G deleted');
		writeRecord(R, v2);
		const second = R.commit("G's second version", [G]);
		R.git('rm', '-r', '-q', '--', G);
		R.commitIndex('G deleted again');
		R.write(`${G}/sweep.json`, v1.files['sweep.json'] ?? '');
		R.commit("G's first version's sweep.json alone", [`${G}/sweep.json`]);
		R.git('rm', '-r', '-q', '--', G);
		R.commitIndex('G deleted a third time');
		// H: a record committed whole, then its sweep.json edited by hand, and a file that is not a record's beside it.
		const h = wholeRecord('write', '2026-12-19T09:00:00.000Z', code, XY_RESULTS);
		const H = `${RECORDS_DIR}/${h.folder}`;
		writeRecord(R, h);
		const added = R.commit('H', [H]);
		R.write(`${H}/sweep.json`, recordJson({ ...h.rec, outcome: { ...h.rec.outcome, findings: 99 } }));
		R.write(`${H}/notes.txt`, 'a note by hand\n');
		R.commit("H's sweep.json edited by hand, a note beside it", [H]);
		// K: a record committed whole, then its results.json deleted: not whole in HEAD's tree.
		const k = wholeRecord('write', '2026-12-20T09:00:00.000Z', code, XY_RESULTS);
		const K = `${RECORDS_DIR}/${k.folder}`;
		writeRecord(R, k);
		const kAdded = R.commit('K', [K]);
		R.git('rm', '-q', '--', `${K}/results.json`);
		R.commitIndex("K's results.json deleted");
		expect(control(R), 'red: G out of the tree, H not as any commit added it, K not whole').toEqual(
			expect.arrayContaining([recordsStay(v1.folder, second), notListed(h.folder), notProperOrWhole(k.folder, 'its results.json is missing, or is not a JSON object', WHOLE_SOMEWHERE)])
		);
		const o = fitOn(R);
		expect([o.code, o.report], `written: ${o.refused}`).toEqual([EXIT.WRITTEN, { outcome: 'written', mode: 'fit', reasons: [] }]);
		expect(o.said, 'each folder put back, staged, with its source; then the baseline and the page').toBe(
			[
				FIT_SAYS.putBack(v1.folder, second),
				FIT_SAYS.putBack(h.folder, added),
				FIT_SAYS.putBack(k.folder, kAdded),
				FIT_SAYS.staged(BASELINE_FILE),
				FIT_SAYS.staged(OPERATIONS_PAGE),
				FIT_SAYS.commit
			].join('')
		);
		const staged = (path: string): string => R.tryGit('rev-parse', '--verify', '-q', `:./${path}`).out.trim();
		const at = (commit: string, path: string): string => R.git('rev-parse', `${commit}:./${path}`).trim();
		expect(
			RECORD_NAMES.map((n) => staged(`${K}/${n}`)),
			'K whole again, as its commit added it'
		).toEqual(RECORD_NAMES.map((n) => at(kAdded, `${K}/${n}`)));
		expect(
			RECORD_NAMES.map((n) => staged(`${G}/${n}`)),
			"G from the newest listed commit that holds a proper version of it whole: its second version's"
		).toEqual(RECORD_NAMES.map((n) => at(second, `${G}/${n}`)));
		expect(
			RECORD_NAMES.map((n) => R.read(`${G}/${n}`)),
			"G's files in the work tree too"
		).toEqual(RECORD_NAMES.map((n) => v2.files[n]));
		expect(
			RECORD_NAMES.map((n) => staged(`${H}/${n}`)),
			'H as its commit added it'
		).toEqual(RECORD_NAMES.map((n) => at(added, `${H}/${n}`)));
		expect([R.git('ls-files', '--', `${H}/notes.txt`), existsSync(join(R.root, H, 'notes.txt'))], 'no overlay: the note its source lacks is gone, from the index and the work tree').toEqual(['', false]);
		expect(
			R.git('status', '--porcelain', '--untracked-files=all')
				.split('\n')
				.filter((l) => l !== '' && l[1] !== ' '),
			'nothing left unstaged or untracked'
		).toEqual([]);
		R.commitIndex("--fit's output");
		expect(control(R), 'one commit of what --fit staged is green').toEqual([]);
	});

	it("§5.2 FIT IRREGULAR — a record folder of HEAD's tree with an entry at one of the four names that is not a regular file (a symlink at run.json) is not whole, WHOLE taking all four as regular files, so --fit puts it back from its source, the regular file in place of the entry, and one commit of it is green; the check's 2b names that entry alone, git rm it, and that way out ends green too, --fit then putting the file back", () => {
		const { R, data, w } = dataCommitted('fitirregular');
		const runJson = `${RECORDS_DIR}/${w.folder}/run.json`;
		R.indexEntry('120000', R.hashObject('run.json.elsewhere'), runJson);
		const linked = R.commitIndex("the record's run.json made a symlink");
		R.git('checkout', '--', runJson);
		expect(R.git('status', '--porcelain', '--untracked-files=all'), 'the work tree as HEAD holds it').toBe('');
		expect(control(R), "2b names the entry alone, with its way out").toEqual([`RECORDS: ${w.folder} holds run.json, not a regular file (a symlink or a gitlink): git rm it`]);
		const o = fitOn(R);
		expect([o.code, o.report?.outcome], `written: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		expect(o.said, 'the folder put back from its source, then the baseline and the page').toBe(
			[FIT_SAYS.putBack(w.folder, data), FIT_SAYS.staged(BASELINE_FILE), FIT_SAYS.staged(OPERATIONS_PAGE), FIT_SAYS.commit].join('')
		);
		expect(
			[R.git('ls-files', '-s', '--', runJson).slice(0, 47), R.read(runJson)],
			'the regular file in place of the entry, in the index and in the work tree'
		).toEqual([`100644 ${R.git('rev-parse', `${data}:./${runJson}`).trim()}`, w.files['run.json']]);
		R.commitIndex("--fit's output");
		expect(control(R), 'one commit of what --fit staged is green').toEqual([]);
		// 2b's way out, from the same commit: the entry removed; the folder then not whole, and --fit puts the file back.
		R.git('reset', '-q', '--hard', linked);
		R.git('rm', '-q', '--', runJson);
		R.commitIndex('the symlink removed, as 2b says');
		expect(control(R), 'the entry removed: not whole as HEAD holds it, and whole at the data commit').toEqual([notProperOrWhole(w.folder, 'its run.json is missing, or is not a JSON object', WHOLE_SOMEWHERE)]);
		const again = fitOn(R);
		expect([again.code, again.said.split('\n')[0]], `--fit puts it back: ${again.refused}`).toEqual([EXIT.WRITTEN, FIT_SAYS.putBack(w.folder, data).trimEnd()]);
		R.commitIndex("--fit's output, the other way out");
		expect(control(R), 'that way out ends green too').toEqual([]);
	});

	it("§5.2 FIT INDEX — after the restore a fresh port reads the index, and the baseline and the page are rendered from the index's records: a later record deleted from HEAD's tree, put back, is lastSweep and has its cycle line, though HEAD's tree lacks it; one commit of what --fit staged is green", () => {
		const { R, A, B, later } = laterRecordDeleted('fitindex');
		expect(control(R), "RECORDS STAY's red alone").toEqual([recordsStay(B.folder, later)]);
		const o = fitOn(R);
		expect([o.code, o.report?.outcome], `written: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		expect(R.git('ls-tree', '-r', '--name-only', 'HEAD', '--', `${RECORDS_DIR}/${B.folder}`), "HEAD's tree lacks it").toBe('');
		const baseline = JSON.parse(R.read(BASELINE_FILE) ?? '{}') as BaselineFile;
		expect(baseline.lastSweep?.record, "lastSweep: the record put back, the index's newest").toBe(B.folder);
		expect(pageRegion(R.read(OPERATIONS_PAGE) ?? '')?.lines, "the page's cycle lines: the index's records").toEqual([recordCycleLine(A.folder, A.rec), recordCycleLine(B.folder, B.rec)]);
		R.commitIndex("--fit's output");
		expect(control(R), 'one commit of what --fit staged is green').toEqual([]);
	});

	it("§5.2 FIT WRITES — through the command, with no scan: the baseline and the page written LF, each as a new file beside its place renamed into it, both staged and nothing else (an edit and a new file it did not make left as they were), every path staged printed, exit 0 and its report; one commit of it is green; before any proper record, the page alone", () => {
		const { R } = dataCommitted('fitwrites');
		const baseline = R.read(BASELINE_FILE) ?? '';
		const page = R.read(OPERATIONS_PAGE) ?? '';
		const was = JSON.parse(baseline) as BaselineFile;
		const raised = { ...was, findings: was.findings.map((f, i) => (i === 0 ? { ...f, count: f.count + 8 } : f)) };
		R.write(BASELINE_FILE, `${JSON.stringify(raised, null, '\t')}\n`.replaceAll('\n', '\r\n'));
		R.write(OPERATIONS_PAGE, FIXTURE_PAGE.replaceAll('\n', '\r\n'));
		R.commit('a count raised by hand, and the cycle lines taken out, both in CR LF', [BASELINE_FILE, OPERATIONS_PAGE]);
		expect(
			control(R).map((p) => p.slice(0, p.indexOf(':'))),
			"clause 5's red and clause 6's"
		).toEqual(['BASELINE', 'PAGE']);
		// Work --fit did not make, beside it: a source file edited, a new file, and a new file in the records folder outside
		// both record globs, none staged.
		R.write('src/a.ts', `${XY_SOURCE}const z = 3;\n`);
		R.write('notes.txt', 'a note --fit did not make\n');
		R.write(`${RECORDS_DIR}/notes.txt`, 'a note in the records folder --fit did not make\n');
		const renames: [string, string][] = [];
		const o = fitOn(R, renames);
		expect([o.code, o.report, o.refused], 'written, exit 0, with its report').toEqual([EXIT.WRITTEN, { outcome: 'written', mode: 'fit', reasons: [] }, '']);
		expect(o.said, 'every path staged, printed').toBe([FIT_SAYS.staged(BASELINE_FILE), FIT_SAYS.staged(OPERATIONS_PAGE), FIT_SAYS.commit].join(''));
		const placed = [BASELINE_FILE, OPERATIONS_PAGE].map((p) => join(R.root, p));
		expect(renames, 'each written beside its place, then renamed into it').toEqual(placed.map((p) => [`${p}.sweep-new`, p]));
		expect([R.read(BASELINE_FILE), R.read(OPERATIONS_PAGE)], 'LF, as the records give them').toEqual([baseline, page]);
		expect(
			R.git('status', '--porcelain', '--untracked-files=all')
				.split('\n')
				.filter((l) => l !== '')
				.sort(byCodePoint),
			'both staged, nothing of them left unstaged, and nothing else staged: the edit and the note --fit did not make as they were'
		).toEqual([`M  ${JPWB_PREFIX}${OPERATIONS_PAGE}`, `M  ${JPWB_PREFIX}${BASELINE_FILE}`, ` M ${JPWB_PREFIX}src/a.ts`, `?? ${JPWB_PREFIX}notes.txt`, `?? ${JPWB_PREFIX}${RECORDS_DIR}/notes.txt`].sort(byCodePoint));
		R.commitIndex("--fit's output");
		expect(control(R), 'one commit of what --fit staged is green').toEqual([]);
		const none = jpwbRepo('fitwritesnone');
		const alone: [string, string][] = [];
		const n = fitOn(none, alone);
		expect([n.code, n.report, n.said], 'before any proper record: the page alone').toEqual([
			EXIT.WRITTEN,
			{ outcome: 'written', mode: 'fit', reasons: [] },
			[FIT_SAYS.staged(OPERATIONS_PAGE), FIT_SAYS.commit].join('')
		]);
		const nonePage = join(none.root, OPERATIONS_PAGE);
		expect([existsSync(join(none.root, BASELINE_FILE)), alone], 'no baseline written').toEqual([false, [[`${nonePage}.sweep-new`, nonePage]]]);
		expect(control(none), 'still green').toEqual([]);
	});

	it("§5.2 FIT READ HEAD — a reading of HEAD's records git cannot give, which the history reader raises only when --fit asks WHOLE at a candidate for the folder RECORDS STAY requires, refuses --fit with its READ: words, never a crash, and nothing is put back, written or staged", () => {
		const { R, B, later } = laterRecordDeleted('fitreadhead');
		const blob = R.git('rev-parse', `${later}:./${RECORDS_DIR}/${B.folder}/run.json`).trim();
		expect(R.git('ls-tree', '-r', 'HEAD', '--', RECORDS_DIR), "the blob is in no file of HEAD's tree: only WHOLE, at the candidate, asks it").not.toContain(blob);
		rmSync(looseObject(R, blob));
		expect(fitRefused(R, 'a blob lost at the candidate'), 'its READ: words').toBe(FIT_SAYS.readHead(`git cannot give the blob ${blob}: it answered "${blob} missing"`));
	});

	it("§5.2 FIT READ INDEX — a reading of the index's records git cannot give, which the history reader raises only when the baseline's APPROVED asks WHOLE at a candidate HEAD's reading never asked, refuses --fit with its READ: words, never a crash: with nothing put back, nothing is written; after a restore, the folder put back stays staged, and the baseline and the page are not written", () => {
		const { R, code, data, w: A1 } = dataCommitted('fitreadindex');
		// A2: a second first record in the first record's folder (one commit, one day), in its place in the tree. HEAD's
		// reading asks WHOLE of no version of that folder; APPROVED asks it of each first version, A1's at the data commit,
		// where its run.json is one that neither HEAD's tree nor the index holds.
		const A2 = wholeRecord('first', '2026-11-18T10:00:00.000Z', code, XY_RESULTS);
		expect(A2.folder, 'one folder').toBe(A1.folder);
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${A1.folder}`);
		R.commitIndex('the first record deleted');
		writeRecord(R, A2);
		R.commit('a second first record in its folder', [`${RECORDS_DIR}/${A2.folder}`]);
		const blob = R.git('rev-parse', `${data}:./${RECORDS_DIR}/${A1.folder}/run.json`).trim();
		expect(R.git('rev-parse', `HEAD:./${RECORDS_DIR}/${A2.folder}/run.json`).trim(), "A2's run.json is not A1's").not.toBe(blob);
		rmSync(looseObject(R, blob));
		const lost = `git cannot give the blob ${blob}: it answered "${blob} missing"`;
		expect(fitRefused(R, 'nothing to put back'), 'nothing put back: nothing is written').toBe(FIT_SAYS.readIndex(lost, []));
		// B: a later record, committed whole and deleted from the tree: --fit puts it back (RECORDS STAY), its blobs whole.
		const B = wholeRecord('write', '2026-12-18T09:00:00.000Z', code, XY_RESULTS);
		writeRecord(R, B);
		R.commit('a later record', [`${RECORDS_DIR}/${B.folder}`]);
		R.git('rm', '-r', '-q', '--', `${RECORDS_DIR}/${B.folder}`);
		R.commitIndex("the later record's folder deleted");
		const o = fitOn(R);
		expect([o.code, o.report], `refused, never crashed: ${o.refused}`).toEqual([
			EXIT.REFUSED,
			{ outcome: 'refused', mode: 'fit', reasons: [FIT_SAYS.readIndex(lost, [`${RECORDS_DIR}/${B.folder}/`])] }
		]);
		expect(
			RECORD_NAMES.map((n) => R.git('ls-files', '--', `${RECORDS_DIR}/${B.folder}/${n}`).trim()),
			'B put back and staged'
		).toEqual(RECORD_NAMES.map((n) => `${RECORDS_DIR}/${B.folder}/${n}`));
		expect(R.git('status', '--porcelain', '--untracked-files=all', '--', BASELINE_FILE, OPERATIONS_PAGE), 'the baseline and the page not written').toBe('');
	});

	it("ENV-5 FIT — --fit reads and writes the checkout it runs in, whatever index or pathspec variables a hook, rebase -x or an alias hands it: handed GIT_INDEX_FILE, at a missing file, and GIT_ICASE_PATHSPECS=1, it puts back the folder RECORDS STAY requires into the checkout's own index and stages its output there, and one commit of it is green", () => {
		const { R, B } = laterRecordDeleted('fitenvhanded');
		const handed = { GIT_INDEX_FILE: scratchPath('no-index-'), GIT_ICASE_PATHSPECS: '1' };
		const was = Object.fromEntries(Object.keys(handed).map((k) => [k, process.env[k]]));
		Object.assign(process.env, handed);
		let o: ReturnType<typeof fitOn>;
		try {
			o = fitOn(R);
		} finally {
			for (const [k, v] of Object.entries(was)) {
				if (v === undefined) delete process.env[k];
				else process.env[k] = v;
			}
		}
		expect([o.code, o.report?.outcome], `handed them, --fit writes: ${o.refused}`).toEqual([EXIT.WRITTEN, 'written']);
		expect(existsSync(handed.GIT_INDEX_FILE), 'no index was written where the variable pointed').toBe(false);
		expect(
			RECORD_NAMES.map((n) => R.git('ls-files', '--', `${RECORDS_DIR}/${B.folder}/${n}`).trim()),
			"the folder put back into the checkout's own index"
		).toEqual(RECORD_NAMES.map((n) => `${RECORDS_DIR}/${B.folder}/${n}`));
		R.commitIndex("--fit's output");
		expect(control(R), 'one commit of what --fit staged is green').toEqual([]);
	});
});

// ── THE MAIN LINE, and no way out that deletes a branch on a remote (S4; Design F 8.4 §5.1, §6.3, §6.9) ───────────────

describe("THE MAIN LINE: declared once on the operations page, by one line read whole; and no text of the tooling prints a deletion on a remote (S4; Design F 8.4 §5.1, §6.3, §6.9; the sponsor's ruling of 2026-12-11)", () => {
	const NONE = `${OPERATIONS_PAGE} declares no main line in its one form (- The main line: the branch \`<branch>\` on the remote \`<remote>\`, committed locally on \`<local>\`.)`;
	const twice = (lines: string): string => `${OPERATIONS_PAGE} declares the main line on more than one line (lines ${lines})`;

	it("8.4 MAIN LINE DECLARED — mainLineOf reads the page's one line of the form, whole: the branch, the remote, and each local branch in a code span, joined by ', ', on a page of LF or CR LF lines; a page with none, a line in any other form, or two or more such lines declares none, and says which, by its lines (Design F 8.4 §5.1)", () => {
		const page = (...lines: string[]): string => ['# ops', '', 'Prose.', ...lines, ''].join('\n');
		const real = '- The main line: the branch `jan-exec/phase7c` on the remote `origin`, committed locally on `p7c-z`.';
		const declared = { declared: { remote: 'origin', branch: 'jan-exec/phase7c', locals: ['p7c-z'] } };
		expect(mainLineOf(page(real)), 'the form, one local branch').toEqual(declared);
		expect(mainLineOf(page(real).replaceAll('\n', '\r\n')), 'CR LF lines').toEqual(declared);
		expect(mainLineOf(page('- The main line: the branch `trunk` on the remote `up`, committed locally on `trunk`, `t2`.')), 'two local branches').toEqual({
			declared: { remote: 'up', branch: 'trunk', locals: ['trunk', 't2'] }
		});
		expect(mainLineOf(page()), 'none').toEqual({ undeclared: NONE });
		const other = [
			'- The main line: the branch `jan-exec/phase7c` on the remote `origin`, committed locally on p7c-z.',
			'-  The main line: the branch `jan-exec/phase7c` on the remote `origin`, committed locally on `p7c-z`.',
			'  - The main line: the branch `jan-exec/phase7c` on the remote `origin`, committed locally on `p7c-z`.',
			'- The main line: the branch `jan-exec/phase7c` on the remote `origin`, committed locally on `p7c-z`',
			'- The main line: the branch `jan-exec/phase7c` on the remote `origin`.',
			'- the main line: the branch `jan-exec/phase7c` on the remote `origin`, committed locally on `p7c-z`.',
			'- The main line: the branch `a b` on the remote `origin`, committed locally on `p7c-z`.',
			'- The main line: the branch `` on the remote `origin`, committed locally on `p7c-z`.',
			'- The main line: the branch `jan-exec/phase7c` on the remote `origin`, committed locally on `p7c-z`,`p7`.',
			'* The main line: the branch `jan-exec/phase7c` on the remote `origin`, committed locally on `p7c-z`.'
		];
		expect(
			other.map((line) => mainLineOf(page(line))),
			'a line in any other form declares nothing'
		).toEqual(other.map(() => ({ undeclared: NONE })));
		expect(mainLineOf(page(other[0] ?? '', real)), 'a line in another form beside the one: the one').toEqual(declared);
		expect(mainLineOf(page(real, 'x', real)), 'the one line twice').toEqual({ undeclared: twice('4 and 6') });
		expect(mainLineOf(page(real, '- The main line: the branch `t` on the remote `o`, committed locally on `t`.', 'x', real)), 'three').toEqual({ undeclared: twice('4, 5 and 7') });
	});

	it("8.4 MAIN LINE REAL PAGE — the real operations page declares the main line once, in its form (the lead updates the line when a phase changes its branch)", () => {
		const line = mainLineOf(read(OPERATIONS_PAGE));
		expect('declared' in line ? 'declared' : line.undeclared, JSON.stringify(line)).toBe('declared');
	});

	it("8.4 NO REMOTE DELETION — no string of the sweep's, the check's or the runner's code, as TypeScript parses it (a template's parts read whole), prints a command that deletes a branch on a remote (git push <remote> --delete <branch>), nor does a line of the operations page: a remote branch that holds what a way out takes away is the lead's to clear, an outward act (Design F 8.4 §5.1, §6.3, §6.9)", () => {
		const DELETION = /\bpush\b.*--delete\b|--delete\b.*\bpush\b/;
		const files = readdirSync(join(ROOT, 'scripts/sonar'))
			.filter((f) => /\.(?:ts|cjs)$/.test(f))
			.map((f) => `scripts/sonar/${f}`);
		expect(files, 'the scripts read, the history reader and the runner among them').toEqual(expect.arrayContaining(['scripts/sonar/baseline-history.ts', 'scripts/sonar/sweep.ts', 'scripts/sonar/runner-core.cjs']));
		const printed = (rel: string): string[] => {
			const sf = ts.createSourceFile(rel, read(rel), ts.ScriptTarget.Latest, true, rel.endsWith('.cjs') ? ts.ScriptKind.JS : ts.ScriptKind.TS);
			const out: string[] = [];
			const visit = (n: ts.Node): void => {
				const text = ts.isTemplateExpression(n) ? n.head.text + n.templateSpans.map((s) => `\${${s.expression.getText(sf)}}${s.literal.text}`).join('') : ts.isStringLiteralLike(n) ? n.text : undefined;
				if (text !== undefined && DELETION.test(text)) out.push(`${rel}: ${text}`);
				ts.forEachChild(n, visit);
			};
			visit(sf);
			return out;
		};
		expect(files.flatMap(printed), 'a string that prints a deletion on a remote').toEqual([]);
		expect(
			read(OPERATIONS_PAGE)
				.split('\n')
				.filter((l) => DELETION.test(l)),
			"the operations page's lines"
		).toEqual([]);
	});
});
