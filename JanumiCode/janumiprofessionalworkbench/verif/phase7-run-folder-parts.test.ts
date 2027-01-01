// `JAN-EXEC` Phase 7, package L17c-7 — THE CHECKS ON A STOPPED RUN'S ARCHIVE, EACH PART DECIDING ALONE
// (`apps/rph-demo/e2e-live-exec/run-folder.ts`, `scripts/phase7/continuation-custody.ts`; packages L17c-4a and L17c-4b).
//
// `phase7-run-folder.test.ts` drives the whole path from a stopped run to a continued one. This file holds the parts of the
// conditions on that path which nothing there noticed: each refusal differs from ONE accepted archive by ONE edit, and is
// asserted by its exact words, by an untouched predecessor and by a destination that holds nothing.
//
// ⭑ ONE STOPPED RUN, RECORDED ONCE BY THE ENGINE. Each case edits its own copy, and seals the edited copy again, so that the
// digests agree and only the named edit is left to refuse.
import { createHash } from 'node:crypto';
import fs, {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	readdirSync,
	realpathSync,
	renameSync,
	rmSync,
	statSync,
	symlinkSync,
	writeFileSync
} from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, dirname, join, parse } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
	authorProductRealizationPwa,
	createEngine,
	SEED_PWA,
	SEED_PWA_VERSION,
	seedAdditivePolicies,
	seedFloorPolicies,
	type AuthedEngineHandle
} from '@janumipwb/rph-engine';
import { createSqliteDriver, SqliteArtifactStore, SqliteStorageAdapter } from '@janumipwb/rph-persistence';
import { testDirectory } from '@janumipwb/rph-ports/testing';
import { ontology } from '@janumipwb/rph-product-realization-pwa';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
	CONTINUED_VARIABLE,
	CONTINUE_FROM_VARIABLE,
	LIVE_RUN_DIR_VARIABLE
} from '../apps/rph-demo/e2e-live-exec/lane-config.js';
import { liveExecStore, runFolderProblems, type RunFolderHost } from '../apps/rph-demo/e2e-live-exec/run-folder.js';
import { prepareContinuation, readVerifiedContinuationBoot } from '../scripts/phase7/continuation-custody.js';
import { inspectMaterial, type ContinuationReceipt } from '../scripts/phase7/continuation-receipt.js';
import { workspaceTreeSha256 } from '../scripts/phase7/node-tests.js';
import {
	CONTENT_STORE,
	hashesOf,
	processOutputDirectoryOf,
	RECORD_STORE,
	sessionsFolderOf,
	workspaceDirectoryOf
} from '../scripts/phase7/run-archive.js';

const AT = '2026-12-12T11:00:00.000Z';
const END = { reason: 'paused-for-person', at: AT };
const INTENT = 'int_01ARZ3NDEKTSV4RRFFQ69G7P01';
const UNDERTAKING = 'und_01ARZ3NDEKTSV4RRFFQ69G7P02';
const UNIT = 'pwu_01ARZ3NDEKTSV4RRFFQ69G7P03';
const OTHER_UNDERTAKING = 'und_01ARZ3NDEKTSV4RRFFQ69G7P04';
const OTHER_UNIT = 'pwu_01ARZ3NDEKTSV4RRFFQ69G7P05';
const NOTES = 'workspace/notes.md';
const SOURCE_FILE = 'workspace/src/index.ts';
const PURGE_SUFFIX = '.jpwb-workspace-tombstones.json';
const PURGE_RECORDS = [
	basename(workspaceDirectoryOf('any', UNDERTAKING)) + PURGE_SUFFIX,
	basename(processOutputDirectoryOf(workspaceDirectoryOf('any', UNDERTAKING))) + PURGE_SUFFIX
];
/** Everything the accepted archive holds beside its two JSON files, in the archiver's order. */
const MATERIAL: Readonly<Record<string, string>> = {
	[NOTES]: 'Notes of the stopped run\n',
	[SOURCE_FILE]: 'export const answer = 42;\n',
	'process-output/captures/first/stdout.txt': 'recorded output\n',
	'sessions/stage/session.jsonl': '{"turn":1}\n',
	[PURGE_RECORDS[0]!]: '{"old.txt":{"byteSize":3}}',
	[PURGE_RECORDS[1]!]: '{"old-output.txt":{"byteSize":4}}'
};

const sha256 = (file: string): string => createHash('sha256').update(readFileSync(file)).digest('hex');

let root = '';
let cases = 0;
beforeAll(() => {
	root = mkdtempSync(join(realpathSync.native(tmpdir()), 'jpwb-l17c7-folder-'));
	recordStoppedRun(join(root, 'one', 'predecessor'), [[UNDERTAKING, UNIT]]);
	recordStoppedRun(join(root, 'two', 'predecessor'), [
		[UNDERTAKING, UNIT],
		[OTHER_UNDERTAKING, OTHER_UNIT]
	]);
});
afterAll(() => {
	if (!basename(root).startsWith('jpwb-l17c7-folder-')) throw new Error('Refusing to remove a folder this file did not make');
	rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

/** A stopped run through the engine: the architecture, and each Undertaking with its one unit. */
function recordStoppedRun(predecessor: string, work: readonly (readonly [string, string])[]): void {
	const final = join(predecessor, 'lane', 'archive', '06-final');
	mkdirSync(final, { recursive: true });
	const owner = {
		actorId: 'stopped-run-owner',
		actorType: 'HUMAN',
		displayName: 'Stopped run owner',
		executionInstanceId: 'stopped-run',
		tenantId: 'tenant-test',
		organizationId: 'org-test'
	} as const;
	const directory = testDirectory([owner]);
	const driver = createSqliteDriver(join(final, RECORD_STORE));
	try {
		const engine = createEngine({
			ontology,
			authenticate: directory.authenticate,
			now: () => AT,
			store: new SqliteStorageAdapter({ driver, now: () => AT })
		}).as(directory.credentialFor(owner.actorId));
		seedFloorPolicies(engine);
		seedAdditivePolicies(engine);
		authorProductRealizationPwa(engine);
		for (const [undertaking, unit] of work) recordUndertaking(engine, undertaking, unit);
		engine.recoverOutbox();
		driver.exec('PRAGMA journal_mode = DELETE');
	} finally {
		driver.close();
	}
	const content = createSqliteDriver(join(final, CONTENT_STORE));
	try {
		new SqliteArtifactStore({ driver: content });
		content.exec('PRAGMA journal_mode = DELETE');
	} finally {
		content.close();
	}
	for (const [path, bytes] of Object.entries(MATERIAL)) {
		mkdirSync(dirname(join(final, path)), { recursive: true });
		writeFileSync(join(final, path), bytes);
	}
	writeFileSync(join(final, 'introspect.json'), JSON.stringify({ pwas: [], undertakings: [], pwus: [] }));
	writeFileSync(join(predecessor, 'lane', 'run.json'), JSON.stringify({ mode: 'paid', units: [], end: END }));
	seal(final);
}

function recordUndertaking(engine: AuthedEngineHandle, undertaking: string, unit: string): void {
	const send = (commandType: string, targetAggregateType: string, targetAggregateId: string, payload: unknown): void => {
		const key = `stopped-run-${commandType}-${targetAggregateId}`;
		const result = engine.dispatch({
			commandId: key,
			commandType,
			commandSchemaVersion: 1,
			targetAggregateType,
			targetAggregateId,
			issuedAt: AT,
			correlationId: 'stopped-run',
			idempotencyKey: key,
			payload
		});
		if (result.status !== 'ACCEPTED') throw new Error(`the fixture's ${commandType} failed: ${result.error?.message}`);
	};
	const pwa = engine.loadObject(SEED_PWA)?.state as { readonly rootPwuTypeId?: string } | undefined;
	const rootType = engine.loadObject(pwa?.rootPwuTypeId ?? '')?.state as { readonly pwuKind?: string } | undefined;
	if (!pwa?.rootPwuTypeId || !rootType?.pwuKind) throw new Error('the seeded architecture has no root type');
	const intent = `${INTENT.slice(0, -2)}${unit.slice(-2)}`;
	send('CreateUndertaking', 'UNDERTAKING', undertaking, {
		undertakingId: undertaking,
		name: `Stopped work ${undertaking}`,
		description: 'Work a stopped run recorded',
		pwaId: SEED_PWA,
		pwaVersion: SEED_PWA_VERSION,
		instantiationProfile: 'Standard Product Realization',
		objective: 'Be continued by a later run.',
		intendedOutputProduct: 'A continued run'
	});
	send('CaptureIntent', 'INTENT', intent, {
		intentId: intent,
		originatingExpression: 'Continue the stopped run.',
		ontologyId: 'product-realization-pwa',
		ontologyVersion: SEED_PWA_VERSION
	});
	send('ProposePwu', 'PROFESSIONAL_WORK_UNIT', unit, {
		pwuId: unit,
		pwuKind: rootType.pwuKind,
		title: 'Root of the stopped work',
		description: 'The unit the stopped run was working on',
		intentId: intent,
		undertakingId: undertaking,
		pwuTypeId: pwa.rootPwuTypeId,
		isLocalExtension: false,
		boundaries: { inScope: ['Continue'], outOfScope: ['Start again'], permittedChanges: [], prohibitedChanges: [] },
		obligationIds: [],
		constraintIds: [],
		assumptionIds: [],
		expectedOutputs: [{ outputId: 'out_stopped_work', kind: 'DOCUMENT' }],
		assurancePolicyIds: [],
		riskProfile: {
			consequence: 'HIGH',
			uncertainty: 'MEDIUM',
			irreversibility: 'MEDIUM',
			securitySensitivity: 'HIGH',
			regulatoryExposure: 'MEDIUM'
		}
	});
}

/** The archiver's own `checks.json` over what the folder holds now: every optional field of the inventory is present. */
function seal(final: string): void {
	const has = (name: string): boolean => existsSync(join(final, name));
	const tombstones = readdirSync(final).filter((name) => name.endsWith(PURGE_SUFFIX));
	const material = [
		RECORD_STORE,
		CONTENT_STORE,
		...['workspace', 'process-output', 'sessions'].filter(has),
		...tombstones
	].filter(has);
	const checks = {
		archived: {
			stores: [RECORD_STORE, CONTENT_STORE].filter(has).map((name) => ({
				name,
				present: true,
				bytes: statSync(join(final, name)).size,
				sha256: sha256(join(final, name))
			})),
			workspace: { present: has('workspace') },
			processOutput: { present: has('process-output') },
			sessions: { present: has('sessions') },
			tombstones
		},
		hashes: hashesOf(join(final, 'workspace')),
		archivedFiles: inspectMaterial(final, material, false).files
	};
	writeFileSync(join(final, 'checks.json'), JSON.stringify(checks));
}

interface StoppedRun {
	readonly predecessor: string;
	readonly final: string;
	readonly current: string;
	readonly inherited: string;
	readonly receipt: string;
}

/** This case's own copy of the stopped run, and an empty destination beside it. */
function stoppedRun(template: 'one' | 'two' = 'one'): StoppedRun {
	const home = join(root, `case-${(cases += 1)}`);
	cpSync(join(root, template), home, { recursive: true });
	const current = join(home, 'current');
	mkdirSync(current);
	const predecessor = join(home, 'predecessor');
	return {
		predecessor,
		final: join(predecessor, 'lane', 'archive', '06-final'),
		current,
		inherited: join(current, 'lane', 'archive', '00-inherited'),
		receipt: join(current, 'lane', 'continues.json')
	};
}

/** Set one member of a JSON file by its dotted path, or take it out with `undefined`. Throws when nothing changes. */
function editJson(file: string, path: string, value: unknown): void {
	const whole = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
	const keys = path.split('.');
	const last = keys.pop() ?? '';
	let at = whole;
	for (const key of keys) {
		const next = at[key];
		if (next === null || typeof next !== 'object') throw new Error(`nothing at ${path} to edit`);
		at = next as Record<string, unknown>;
	}
	if (JSON.stringify(at[last]) === JSON.stringify(value)) throw new Error(`${path} already holds that value`);
	if (value === undefined) delete at[last];
	else at[last] = value;
	writeFileSync(file, JSON.stringify(whole));
}

const editChecks = (run: StoppedRun, path: string, value: unknown): void => editJson(join(run.final, 'checks.json'), path, value);
const editLane = (run: StoppedRun, path: string, value: unknown): void =>
	editJson(join(run.predecessor, 'lane', 'run.json'), path, value);

/** Change rows of an archived store, then seal the archive again so that its digests agree. */
function editStore(run: StoppedRun, name: string, sql: string, ...parameters: (string | number | null)[]): void {
	const db = new DatabaseSync(join(run.final, name));
	try {
		db.exec('PRAGMA synchronous = OFF');
		if (db.prepare(sql).run(...parameters).changes === 0) throw new Error(`no row changed by: ${sql}`);
	} finally {
		db.close();
	}
	seal(run.final);
}

/** Change what the archive holds on disk, then seal it again. */
function editArchive(run: StoppedRun, edit: (final: string) => void): void {
	const before = workspaceTreeSha256(run.final);
	edit(run.final);
	if (workspaceTreeSha256(run.final) === before) throw new Error('the archive edit changed nothing');
	seal(run.final);
}

const remove = (path: string): void => rmSync(path, { recursive: true });

/** The exact refusal, an untouched predecessor, and a destination that still holds nothing. */
function expectRefusedBeforeCopying(run: StoppedRun, message: string): void {
	const before = workspaceTreeSha256(run.predecessor);
	expect(() => prepareContinuation(run.current, run.predecessor)).toThrow(new Error(message));
	expect(readdirSync(run.current)).toEqual([]);
	expect(workspaceTreeSha256(run.predecessor)).toBe(before);
}

function expectPrepared(run: StoppedRun): ContinuationReceipt {
	const before = workspaceTreeSha256(run.predecessor);
	prepareContinuation(run.current, run.predecessor);
	expect(workspaceTreeSha256(run.predecessor)).toBe(before);
	return JSON.parse(readFileSync(run.receipt, 'utf8')) as ContinuationReceipt;
}

describe('L17c-7: which continuation the lane was asked for', () => {
	const FOLDER = join(parse(process.cwd()).root, 'runs', 'continued');
	/** A host that no refused selection may reach: these rules are read before anything on the disk. */
	function unusedHost(): { readonly host: RunFolderHost; readonly asked: string[] } {
		const asked: string[] = [];
		const ask = (name: string) => (): never => {
			asked.push(name);
			throw new Error(`the host was asked for ${name}`);
		};
		return {
			asked,
			host: {
				platform: process.platform,
				configFile: join(FOLDER, 'config.ts'),
				tmpdir: ask('tmpdir'),
				exists: ask('exists'),
				isDirectory: ask('isDirectory'),
				realpath: ask('realpath'),
				list: ask('list'),
				mkdtemp: ask('mkdtemp')
			}
		};
	}
	const NEEDS_FOLDER = `continuation requires a named Phase 7 run folder in ${LIVE_RUN_DIR_VARIABLE}`;
	const NEEDS_ONE = `${CONTINUED_VARIABLE} must be 1 when reuse is selected`;
	const NEEDS_NAME = `${CONTINUE_FROM_VARIABLE} must name the stopped predecessor run folder`;

	it.each([
		['L17c-7: a stopped run to continue from needs a named run folder', { [CONTINUE_FROM_VARIABLE]: FOLDER }, NEEDS_FOLDER],
		['L17c-7: reuse of a prepared run needs a named run folder', { [CONTINUED_VARIABLE]: '1' }, NEEDS_FOLDER],
		[
			'L17c-7: a run folder of blanks is not a named one',
			{ [CONTINUED_VARIABLE]: '1', [LIVE_RUN_DIR_VARIABLE]: '  ' },
			NEEDS_FOLDER
		],
		['L17c-7: a reuse value of 0 is refused', { [CONTINUED_VARIABLE]: '0', [LIVE_RUN_DIR_VARIABLE]: FOLDER }, NEEDS_ONE],
		['L17c-7: a reuse value of true is refused', { [CONTINUED_VARIABLE]: 'true', [LIVE_RUN_DIR_VARIABLE]: FOLDER }, NEEDS_ONE],
		['L17c-7: an empty reuse value is refused', { [CONTINUED_VARIABLE]: '', [LIVE_RUN_DIR_VARIABLE]: FOLDER }, NEEDS_ONE],
		[
			'L17c-7: an empty name for the stopped run is refused',
			{ [CONTINUE_FROM_VARIABLE]: '', [LIVE_RUN_DIR_VARIABLE]: FOLDER },
			NEEDS_NAME
		],
		[
			'L17c-7: a stopped run named by blanks alone is refused',
			{ [CONTINUE_FROM_VARIABLE]: ' \t', [LIVE_RUN_DIR_VARIABLE]: FOLDER },
			NEEDS_NAME
		],
		[
			'L17c-7: naming a stopped run and choosing reuse at once is refused',
			{ [CONTINUE_FROM_VARIABLE]: FOLDER, [CONTINUED_VARIABLE]: '1', [LIVE_RUN_DIR_VARIABLE]: FOLDER },
			`choose exactly one continuation mode: ${CONTINUE_FROM_VARIABLE} and ${CONTINUED_VARIABLE} are mutually exclusive`
		]
	])('%s', (_title, env, message) => {
		const { host, asked } = unusedHost();
		expect(() => liveExecStore({ ...env }, host)).toThrow(new Error(message));
		expect(asked).toEqual([]);
	});

	it.each([
		['L17c-7: reuse chosen with 1 and a named run folder goes on to the folder itself', { [CONTINUED_VARIABLE]: '1', [LIVE_RUN_DIR_VARIABLE]: FOLDER }],
		[
			'L17c-7: a named stopped run and a named run folder go on to the folder itself',
			{ [CONTINUE_FROM_VARIABLE]: `${FOLDER}-before`, [LIVE_RUN_DIR_VARIABLE]: FOLDER }
		]
	])('%s', (_title, env) => {
		const { host, asked } = unusedHost();
		expect(() => liveExecStore({ ...env }, host)).toThrow(new Error('the host was asked for exists'));
		expect(asked).toEqual(['exists']);
	});
});

describe('L17c-7: which folder a run may be kept in', () => {
	const DRIVE = parse(process.cwd()).root;
	const [RUNS, REPOSITORY, TEMPORARY] = [join(DRIVE, 'runs'), join(DRIVE, 'repo'), join(DRIVE, 'tmp')];
	/** A disk that holds the repository and these folders alone. */
	const diskOf = (temporary: string, ...folders: readonly string[]): RunFolderHost => ({
		platform: process.platform,
		configFile: join(REPOSITORY, 'config.ts'),
		tmpdir: () => temporary,
		exists: (path) => path === join(REPOSITORY, '.git') || folders.includes(path),
		isDirectory: (path) => folders.includes(path),
		realpath: (path) => path,
		list: (path) => (folders.includes(path) ? [] : undefined),
		mkdtemp: () => {
			throw new Error('no folder is made here');
		}
	});

	it('L17c-7: a folder that does not exist is refused for that alone', () => {
		expect(runFolderProblems(RUNS, diskOf(TEMPORARY))).toEqual([
			"it does not exist: better-sqlite3 will not make the store's folder, so the server could not boot."
		]);
		expect(runFolderProblems(RUNS, diskOf(TEMPORARY, RUNS))).toEqual([]);
	});

	it('L17c-7: a folder on a drive that is itself the temporary folder is refused', () => {
		expect(runFolderProblems(RUNS, diskOf(DRIVE, RUNS))).toEqual([
			`it lies inside the temporary folder (${DRIVE}), where every file of the lane's earlier runs is already gone (REG-F-526).`
		]);
	});
});

describe('L17c-7: the stopped run and the folder it is continued in', () => {
	it('L17c-7: a complete archive is copied twice, sealed, and named in the receipt', () => {
		const run = stoppedRun();
		const receipt = expectPrepared(run);
		const paths = [RECORD_STORE, CONTENT_STORE, ...Object.keys(MATERIAL)].sort();
		expect(receipt).toEqual({
			version: 1,
			predecessor: { runFolder: run.predecessor, end: END },
			pwaId: SEED_PWA,
			undertakingId: UNDERTAKING,
			files: paths.map((path) => ({ path, sha256: sha256(join(run.final, path)), verification: 'recorded' }))
		});
		const record = join(run.current, RECORD_STORE);
		const workspace = workspaceDirectoryOf(record, UNDERTAKING);
		const working: Readonly<Record<string, string>> = {
			[RECORD_STORE]: record,
			[CONTENT_STORE]: join(run.current, CONTENT_STORE),
			[NOTES]: join(workspace, 'notes.md'),
			[SOURCE_FILE]: join(workspace, 'src', 'index.ts'),
			'process-output/captures/first/stdout.txt': join(processOutputDirectoryOf(workspace), 'captures', 'first', 'stdout.txt'),
			'sessions/stage/session.jsonl': join(sessionsFolderOf(record), 'stage', 'session.jsonl'),
			[PURGE_RECORDS[0]!]: join(dirname(workspace), PURGE_RECORDS[0]!),
			[PURGE_RECORDS[1]!]: join(dirname(workspace), PURGE_RECORDS[1]!)
		};
		expect(Object.keys(working).sort()).toEqual(paths);
		for (const [path, copy] of Object.entries(working)) {
			expect(sha256(copy), path).toBe(sha256(join(run.final, path)));
			expect(sha256(join(run.inherited, path)), path).toBe(sha256(join(run.final, path)));
		}
	});

	const DISTINCT = 'the predecessor and destination must be distinct, separate run folders';
	const ABSOLUTE = 'the continuation predecessor must be an absolute path';

	it('L17c-7: a stopped run named by a relative path is refused', () => {
		const run = stoppedRun();
		expect(() => prepareContinuation(run.current, basename(run.predecessor))).toThrow(new Error(ABSOLUTE));
		expect(readdirSync(run.current)).toEqual([]);
	});

	it.runIf(process.platform === 'win32').each([
		['L17c-7: a stopped run named by a device path is refused', (path: string) => `\\\\?\\${path}`],
		['L17c-7: a stopped run named by a path without its drive is refused', (path: string) => path.slice(2)],
		['L17c-7: a stopped run named relative to its drive is refused', (path: string) => path.slice(0, 2) + path.slice(3)]
	])('%s', (_title, name) => {
		const run = stoppedRun();
		expect(() => prepareContinuation(run.current, name(run.predecessor))).toThrow(new Error(ABSOLUTE));
		expect(readdirSync(run.current)).toEqual([]);
	});

	it('L17c-7: a run cannot be continued in its own folder', () => {
		const run = stoppedRun();
		const before = workspaceTreeSha256(run.predecessor);
		expect(() => prepareContinuation(run.predecessor, run.predecessor)).toThrow(new Error(DISTINCT));
		expect(workspaceTreeSha256(run.predecessor)).toBe(before);
	});

	it('L17c-7: a run cannot be continued in a folder inside its own', () => {
		const run = stoppedRun();
		const inside = join(run.predecessor, 'next');
		mkdirSync(inside);
		expect(() => prepareContinuation(inside, run.predecessor)).toThrow(new Error(DISTINCT));
		expect(readdirSync(inside)).toEqual([]);
	});

	it('L17c-7: a run cannot be continued in the folder that holds it', () => {
		const run = stoppedRun();
		const before = workspaceTreeSha256(dirname(run.predecessor));
		expect(() => prepareContinuation(dirname(run.predecessor), run.predecessor)).toThrow(new Error(DISTINCT));
		expect(workspaceTreeSha256(dirname(run.predecessor))).toBe(before);
	});

	/** The folder at `path` put elsewhere, and a link to it left in its place. */
	const linkedInstead = (run: StoppedRun, path: string): void => {
		const elsewhere = join(dirname(run.predecessor), 'elsewhere');
		renameSync(path, elsewhere);
		symlinkSync(elsewhere, path, 'junction');
	};
	it.each([
		['L17c-7: a destination that is a link to a folder is refused', (run: StoppedRun) => run.current, 'the continuation destination'],
		['L17c-7: a stopped run that is a link to its folder is refused', (run: StoppedRun) => run.predecessor, 'the predecessor run folder'],
		['L17c-7: a stopped run whose lane folder is a link is refused', (run: StoppedRun) => join(run.predecessor, 'lane'), 'the predecessor lane'],
		[
			'L17c-7: a stopped run whose archive folder is a link is refused',
			(run: StoppedRun) => join(run.predecessor, 'lane', 'archive'),
			'the predecessor archive'
		]
	])('%s', (_title, linked, label) => {
		const run = stoppedRun();
		linkedInstead(run, linked(run));
		expect(() => prepareContinuation(run.current, run.predecessor)).toThrow(new Error(`${label} is absent or is not an ordinary directory`));
		expect(readdirSync(run.current)).toEqual([]);
	});

	it('L17c-7: an archived content store without its table is refused before anything is copied', () => {
		const run = stoppedRun();
		const store = new DatabaseSync(join(run.final, CONTENT_STORE));
		store.exec('DROP TABLE artifact_content');
		store.close();
		seal(run.final);
		expect(() => prepareContinuation(run.current, run.predecessor)).toThrow('no such table: artifact_content');
		expect(readdirSync(run.current)).toEqual([]);
	});

	it('L17c-7: a destination that already holds a file is refused, and keeps it', () => {
		const run = stoppedRun();
		const held = join(run.current, 'someone-elses-notes.txt');
		writeFileSync(held, 'keep me');
		expect(() => prepareContinuation(run.current, run.predecessor)).toThrow(
			new Error('the continuation destination must be empty in preparation mode')
		);
		expect(readdirSync(run.current)).toEqual([basename(held)]);
		expect(readFileSync(held, 'utf8')).toBe('keep me');
	});
});

describe('L17c-7: what the stopped run left on the disk', () => {
	const SNAPSHOT = '06-final introspect.json must contain an archived snapshot';
	it.each([
		['L17c-7: a snapshot of null is refused', 'null', SNAPSHOT],
		['L17c-7: a snapshot that is only text is refused', '"snapshot"', SNAPSHOT],
		['L17c-7: a snapshot that is a list is refused', '[]', SNAPSHOT],
		['L17c-7: a snapshot cut short is refused', '{"pwas":[', '06-final introspect.json could not be read as JSON']
	])('%s', (_title, text, message) => {
		const run = stoppedRun();
		writeFileSync(join(run.final, 'introspect.json'), text);
		expectRefusedBeforeCopying(run, message);
	});

	it('L17c-7: an archived store with a journal beside it is refused as unsealed', () => {
		const run = stoppedRun();
		writeFileSync(join(run.final, `${CONTENT_STORE}-journal`), '');
		expectRefusedBeforeCopying(
			run,
			`${CONTENT_STORE} is not a sealed SQLite copy: ${CONTENT_STORE}-journal lie beside it`
		);
	});

	it.each([
		['L17c-7: a stopped run that lost its record is refused by that name', RECORD_STORE, 'nothing'],
		['L17c-7: a stopped run that lost its content store is refused by that name', CONTENT_STORE, 'nothing'],
		['L17c-7: a stopped run with a folder in place of its record is refused by that name', RECORD_STORE, 'a folder']
	])('%s', (_title, store, instead) => {
		const run = stoppedRun();
		remove(join(run.final, store));
		if (instead === 'a folder') mkdirSync(join(run.final, store));
		expectRefusedBeforeCopying(run, `${store} is absent or is not a regular file`);
	});

	it('L17c-7: an archived store that SQLite itself reports as damaged is refused', () => {
		const run = stoppedRun();
		const store = join(run.final, CONTENT_STORE);
		// The header counts one free page (bytes 36 to 39) where there is none: every row still reads, and quick_check answers with one line.
		const bytes = readFileSync(store);
		bytes.writeUInt32BE(1, 36);
		writeFileSync(store, bytes);
		seal(run.final);
		const db = new DatabaseSync(store, { readOnly: true });
		try {
			expect(db.prepare('PRAGMA quick_check').all()).toEqual([{ quick_check: expect.stringContaining('Freelist') }]);
		} finally {
			db.close();
		}
		expectRefusedBeforeCopying(run, `${CONTENT_STORE} failed SQLite quick_check`);
	});

	it('L17c-7: a file the archiver never writes is refused by its name', () => {
		const run = stoppedRun();
		writeFileSync(join(run.final, 'extra.txt'), 'not archived');
		expectRefusedBeforeCopying(run, 'unexpected 06-final archival material extra.txt');
	});

	it.each([
		['L17c-7: an archive without process output is continued', ['process-output', PURGE_RECORDS[1]!]],
		['L17c-7: an archive without sessions is continued', ['sessions']],
		['L17c-7: an archive without a workspace is continued', ['workspace', 'process-output', ...PURGE_RECORDS]]
	])('%s', (_title, absent) => {
		const run = stoppedRun();
		editArchive(run, (final) => {
			for (const name of absent) remove(join(final, name));
		});
		const receipt = expectPrepared(run);
		expect(receipt.files.map(({ path }) => path)).toEqual(
			[RECORD_STORE, CONTENT_STORE, ...Object.keys(MATERIAL)]
				.filter((path) => !absent.some((name) => path === name || path.startsWith(`${name}/`)))
				.sort()
		);
	});
});

describe('L17c-7: which Undertaking the stopped run was working on', () => {
	const UNITS = 'predecessor lane units do not identify one archived Undertaking';
	const RECORD = 'the final record does not identify one Undertaking and its archived PWA';

	/** Two Undertakings in one record, and no purge records, which are named after one of them. */
	function twoUndertakings(units: unknown): StoppedRun {
		const run = stoppedRun('two');
		editArchive(run, (final) => {
			for (const name of PURGE_RECORDS) remove(join(final, name));
		});
		if (JSON.stringify(units) !== '[]') editLane(run, 'units', units);
		return run;
	}

	it.each([
		['L17c-7: a unit of the first Undertaking names the first', UNIT, UNDERTAKING],
		['L17c-7: a unit of the second Undertaking names the second', OTHER_UNIT, OTHER_UNDERTAKING]
	])('%s', (_title, unitId, undertaking) => {
		expect(expectPrepared(twoUndertakings([{ unitId }])).undertakingId).toBe(undertaking);
	});

	it.each([
		['L17c-7: units of two Undertakings are refused', [{ unitId: UNIT }, { unitId: OTHER_UNIT }], UNITS],
		['L17c-7: a unit the record does not hold is refused', [{ unitId: 'pwu_unknown' }], UNITS],
		['L17c-7: a unit id that is not text is refused', [{ unitId: 7 }], UNITS],
		['L17c-7: two Undertakings and no unit to choose by are refused', [], RECORD]
	])('%s', (_title, units, message) => {
		expectRefusedBeforeCopying(twoUndertakings(units), message);
	});

	it.each([
		['L17c-7: a step that never had a unit does not hide the one Undertaking', [{ unitId: null }]],
		['L17c-7: a step without a unit id does not hide the one Undertaking', [{ slug: 'root' }]],
		['L17c-7: a run file without its list of units still names the one Undertaking', undefined]
	])('%s', (_title, units) => {
		const run = stoppedRun();
		editLane(run, 'units', units);
		expect(expectPrepared(run).undertakingId).toBe(UNDERTAKING);
	});

	it.each([
		[
			'L17c-7: a record that holds no Undertaking is refused',
			'DELETE FROM professional_work_objects WHERE id = ?',
			[UNDERTAKING]
		],
		[
			'L17c-7: an Undertaking whose id could name another folder is refused',
			"UPDATE professional_work_objects SET id = 'und\\nested' WHERE id = ?",
			[UNDERTAKING]
		],
		[
			'L17c-7: an Undertaking that names no architecture is refused',
			"UPDATE professional_work_objects SET state = json_remove(state, '$.pwaId') WHERE id = ?",
			[UNDERTAKING]
		],
		[
			'L17c-7: an Undertaking whose architecture the record does not hold is refused',
			"UPDATE professional_work_objects SET state = json_set(state, '$.pwaId', 'pwa_not_archived') WHERE id = ?",
			[UNDERTAKING]
		]
	])('%s', (_title, sql, parameters) => {
		const run = stoppedRun();
		editStore(run, RECORD_STORE, sql, ...parameters);
		expectRefusedBeforeCopying(run, RECORD);
	});

	it('L17c-7: an architecture whose id could name another folder is refused', () => {
		const run = stoppedRun();
		editStore(run, RECORD_STORE, "UPDATE professional_work_objects SET id = 'pwa\\nested' WHERE id = ?", SEED_PWA);
		editStore(
			run,
			RECORD_STORE,
			"UPDATE professional_work_objects SET state = json_set(state, '$.pwaId', 'pwa\\nested') WHERE id = ?",
			UNDERTAKING
		);
		expectRefusedBeforeCopying(run, RECORD);
	});
});

describe('L17c-7: what the archive recorded about itself', () => {
	const other = '0'.repeat(64);

	it.each([
		[
			'L17c-7: a list of stores that is not a list is refused',
			'archived.stores',
			{ name: RECORD_STORE },
			'06-final checks.json has an invalid store inventory'
		],
		[
			'L17c-7: a store recorded as absent is refused',
			'archived.stores.1.present',
			false,
			`06-final does not record ${CONTENT_STORE} as present`
		],
		[
			'L17c-7: a store of another recorded size is refused',
			'archived.stores.1.bytes',
			1,
			`06-final recorded size differs for ${CONTENT_STORE}`
		],
		[
			'L17c-7: a store of another recorded digest is refused',
			'archived.stores.1.sha256',
			other,
			`06-final recorded SHA-256 differs for ${CONTENT_STORE}`
		],
		[
			'L17c-7: a store whose recorded digest is not text is refused',
			'archived.stores.1.sha256',
			7,
			`06-final recorded SHA-256 differs for ${CONTENT_STORE}`
		],
		[
			'L17c-7: sessions recorded as absent while they lie there are refused',
			'archived.sessions.present',
			false,
			'06-final recorded presence differs for sessions'
		],
		[
			'L17c-7: process output recorded as absent while it lies there is refused',
			'archived.processOutput.present',
			false,
			'06-final recorded presence differs for process-output'
		],
		[
			'L17c-7: another digest for the whole workspace is refused',
			'hashes.treeSha256',
			other,
			'06-final workspace tree SHA-256 differs'
		],
		[
			'L17c-7: a source folder recorded as absent while it lies there is refused',
			'hashes.folders.src',
			{ present: false },
			'06-final recorded presence differs for workspace/src'
		],
		[
			'L17c-7: a documents folder recorded as present though there is none is refused',
			'hashes.folders.docs',
			{ present: true },
			'06-final recorded presence differs for workspace/docs'
		],
		[
			'L17c-7: a digest recorded for a folder that is not there is refused',
			'hashes.folders.docs',
			{ present: false, treeSha256: other },
			'06-final workspace/docs tree SHA-256 differs'
		],
		[
			'L17c-7: another digest for the source folder is refused',
			'hashes.folders.src.treeSha256',
			other,
			'06-final workspace/src tree SHA-256 differs'
		],
		[
			'L17c-7: another digest for one source file is refused',
			'hashes.folders.src.files.0.sha256',
			other,
			`06-final recorded SHA-256 differs for ${SOURCE_FILE}`
		],
		[
			'L17c-7: a file listed under the wrong folder is refused',
			'hashes.folders.src.files.0.path',
			'notes.md',
			'06-final misplaced workspace hash for notes.md'
		],
		[
			'L17c-7: purge records that are not a list are refused',
			'archived.tombstones',
			{ length: 0 },
			'06-final checks.json has invalid or repeated Undertaking purge record names'
		],
		[
			'L17c-7: a purge record name that is not text is refused',
			'archived.tombstones.0',
			7,
			'06-final checks.json has invalid or repeated Undertaking purge record names'
		],
		[
			'L17c-7: a purge record of another Undertaking is refused',
			'archived.tombstones.0',
			`another${PURGE_SUFFIX}`,
			'06-final checks.json has invalid or repeated Undertaking purge record names'
		],
		[
			'L17c-7: a purge record named twice is refused',
			'archived.tombstones.1',
			PURGE_RECORDS[0],
			'06-final checks.json has invalid or repeated Undertaking purge record names'
		],
		[
			'L17c-7: a purge record that lies there unlisted is refused',
			'archived.tombstones',
			[PURGE_RECORDS[0]],
			`unexpected 06-final archival material ${PURGE_RECORDS[1]}`
		]
	])('%s', (_title, path, value, message) => {
		const run = stoppedRun();
		editChecks(run, path, value);
		expectRefusedBeforeCopying(run, message);
	});

	it('L17c-7: a store listed twice is refused', () => {
		const run = stoppedRun();
		const { archived } = JSON.parse(readFileSync(join(run.final, 'checks.json'), 'utf8')) as {
			readonly archived: { readonly stores: readonly unknown[] };
		};
		editChecks(run, 'archived.stores', [...archived.stores, archived.stores[0]]);
		expectRefusedBeforeCopying(run, `06-final lists ${RECORD_STORE} more than once`);
	});

	it('L17c-7: a file listed twice in the inventory is refused', () => {
		const run = stoppedRun();
		const { archivedFiles } = JSON.parse(readFileSync(join(run.final, 'checks.json'), 'utf8')) as {
			readonly archivedFiles: readonly { readonly path: string }[];
		};
		editChecks(run, 'archivedFiles', [...archivedFiles, archivedFiles[0]]);
		expectRefusedBeforeCopying(run, `06-final checks.json repeats ${archivedFiles[0]?.path}`);
	});

	it('L17c-7: a purge record that is a folder is refused', () => {
		const run = stoppedRun();
		remove(join(run.final, PURGE_RECORDS[0]!));
		mkdirSync(join(run.final, PURGE_RECORDS[0]!));
		expectRefusedBeforeCopying(run, `06-final purge record ${PURGE_RECORDS[0]} is absent or is not a regular file`);
	});

	it('L17c-7: an archive with no workspace recorded without a digest for it is continued', () => {
		const run = stoppedRun();
		editArchive(run, (final) => {
			for (const name of ['workspace', 'process-output', ...PURGE_RECORDS]) remove(join(final, name));
		});
		editChecks(run, 'hashes.treeSha256', undefined);
		expect(expectPrepared(run).undertakingId).toBe(UNDERTAKING);
	});

	// What an earlier archiver did not record is measured instead, and the receipt says which of the two it was.
	const RECORDED_ONCE = [CONTENT_STORE, RECORD_STORE, SOURCE_FILE].sort();
	it.each([
		['L17c-7: without an inventory, the stores and the source files alone count as recorded', [], RECORDED_ONCE],
		['L17c-7: an archive that lists no stores is continued', ['archived.stores'], [SOURCE_FILE]],
		['L17c-7: an archive that lists one store alone is continued', ['archived.stores.1'], [RECORD_STORE, SOURCE_FILE]],
		['L17c-7: a store recorded without its size is continued', ['archived.stores.1.bytes'], RECORDED_ONCE],
		['L17c-7: a store recorded without its digest is measured', ['archived.stores.1.sha256'], [RECORD_STORE, SOURCE_FILE]],
		['L17c-7: a tree whose presence was not recorded is continued', ['archived.sessions'], RECORDED_ONCE],
		['L17c-7: a workspace recorded without its digest is continued', ['hashes.treeSha256'], RECORDED_ONCE],
		[
			'L17c-7: a source folder whose presence was not recorded is measured',
			['hashes.folders.src.present', 'hashes.folders.src.treeSha256'],
			[CONTENT_STORE, RECORD_STORE].sort()
		],
		['L17c-7: a source folder recorded without its digest is continued', ['hashes.folders.src.treeSha256'], RECORDED_ONCE],
		[
			'L17c-7: a source folder recorded without its files is measured',
			['hashes.folders.src.files'],
			[CONTENT_STORE, RECORD_STORE].sort()
		]
	])('%s', (_title, absent, recorded) => {
		const run = stoppedRun();
		editChecks(run, 'archivedFiles', undefined);
		for (const path of absent) {
			if (path !== 'archived.stores.1') editChecks(run, path, undefined);
			else {
				const { archived } = JSON.parse(readFileSync(join(run.final, 'checks.json'), 'utf8')) as { readonly archived: { readonly stores: readonly unknown[] } };
				editChecks(run, 'archived.stores', archived.stores.slice(0, 1));
			}
		}
		const { files } = expectPrepared(run);
		expect(files.filter(({ verification }) => verification === 'recorded').map(({ path }) => path)).toEqual(recorded);
		expect(files.map(({ path }) => path)).toEqual([RECORD_STORE, CONTENT_STORE, ...Object.keys(MATERIAL)].sort());
	});
});

describe('L17c-7: a copy that goes wrong is never published', () => {
	/** Run the preparation with one built-in file function replaced, then put it back. */
	function withFs(replace: () => { mockRestore(): void }, act: () => void): void {
		const spy = replace();
		syncBuiltinESMExports();
		try {
			act();
		} finally {
			spy.mockRestore();
			syncBuiltinESMExports();
		}
	}

	/** After each copy, `then` may disturb what lies there. */
	const afterCopy = (then: (target: string) => void) => () => {
		const copy = fs.copyFileSync;
		return vi.spyOn(fs, 'copyFileSync').mockImplementation((source, target, mode) => {
			copy(source, target, mode);
			then(String(target));
		});
	};

	function expectNothingPublished(run: StoppedRun, replace: () => { mockRestore(): void }, message: string): void {
		const before = workspaceTreeSha256(run.predecessor);
		withFs(replace, () => expect(() => prepareContinuation(run.current, run.predecessor)).toThrow(new Error(message)));
		expect(existsSync(run.receipt)).toBe(false);
		expect(existsSync(`${run.receipt}.partial`)).toBe(false);
		expect(workspaceTreeSha256(run.predecessor)).toBe(before);
		// What was left behind is not taken for a continued run, nor for a fresh one.
		expect(() => readVerifiedContinuationBoot(run.current)).toThrow(
			new Error('the inherited boundary 00-inherited has no continues.json')
		);
	}

	it.each([
		['L17c-7: a sealed copy with other bytes stops the preparation', (run: StoppedRun) => join(run.inherited, NOTES)],
		[
			'L17c-7: a working copy with other bytes stops the preparation',
			(run: StoppedRun) => join(workspaceDirectoryOf(join(run.current, RECORD_STORE), UNDERTAKING), 'notes.md')
		]
	])('%s', (_title, disturbed) => {
		const run = stoppedRun();
		expectNothingPublished(
			run,
			afterCopy((target) => {
				if (target === disturbed(run)) writeFileSync(target, 'other bytes');
			}),
			`copied SHA-256 differs for ${NOTES}`
		);
	});

	it('L17c-7: a copy the disk refuses stops the preparation', () => {
		const run = stoppedRun();
		expectNothingPublished(
			run,
			afterCopy((target) => {
				if (target === join(run.inherited, NOTES)) throw new Error('no space left on the disk');
			}),
			'no space left on the disk'
		);
	});

	it('L17c-7: a sealed copy that changes after it was copied fails the last reading of the boundary', () => {
		const run = stoppedRun();
		expectNothingPublished(
			run,
			afterCopy((target) => {
				if (target === join(run.inherited, 'introspect.json')) writeFileSync(join(run.inherited, NOTES), 'other bytes');
			}),
			`the inherited boundary 00-inherited failed verification: continues.json SHA-256 differs for ${NOTES}`
		);
	});

	it.each([
		['L17c-7: a file that is gone when its copy is due stops the preparation', undefined],
		['L17c-7: a file that has become a folder when its copy is due stops the preparation', 'folder']
	])('%s', (_title, now) => {
		const run = stoppedRun();
		const original = join(run.final, NOTES);
		let asked = 0;
		const replace = () => {
			const lstat = fs.lstatSync;
			return vi.spyOn(fs, 'lstatSync').mockImplementation(((path: fs.PathLike, options?: fs.StatSyncOptions) => {
				// The first question measures the file; the second is asked as the copy is about to start.
				if (path === original && (asked += 1) > 1) return now === undefined ? undefined : lstat(run.final, options);
				return lstat(path, options);
			}) as typeof fs.lstatSync);
		};
		expectNothingPublished(run, replace, `cannot copy ${NOTES}: the source is not a regular file`);
		expect(asked).toBe(2);
	});
});
