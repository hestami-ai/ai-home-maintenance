// `JAN-EXEC` Phase 7, package L17c-7 — THE CHECKS BETWEEN A SEALED COPY AND ITS FIRST CONTINUED LAUNCH, EACH PART DECIDING ALONE
// (`scripts/phase7/continuation-custody.ts`, `scripts/phase7/continuation-preparation.ts`; D80, N7; packages L17c-4a and L17c-4b).
//
// `phase7-run-folder.test.ts` holds the path itself: a stopped run copied, sealed, prepared once and launched. This file holds the
// parts of its conditions which nothing there noticed. Each refusal is ONE edit away from a folder that launches, is asserted by its
// exact words, and leaves the working record as the edit left it.
//
// ⭑ EACH FOLDER IS MADE ONCE, by the engine and by the preparation itself. A case edits the working record; the next case that asks
// for the same folder gets its stores back as they were.
import { createHash } from 'node:crypto';
import fs, {
	copyFileSync,
	cpSync,
	existsSync,
	linkSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	renameSync,
	rmSync,
	symlinkSync,
	writeFileSync
} from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DEFAULT_CONTEXT_ASSEMBLY_POLICY, LOOP_CONTEXT_ASSEMBLY_POLICY } from '@janumipwb/rph-application';
import type { DomainEvent } from '@janumipwb/rph-contracts';
import * as engineApi from '@janumipwb/rph-engine';
import {
	authorProductRealizationPwa,
	createEngine,
	SEED_PWA,
	SEED_PWA_VERSION,
	seedAdditivePolicies,
	seedFloorPolicies
} from '@janumipwb/rph-engine';
import * as persistenceApi from '@janumipwb/rph-persistence';
import { createSqliteDriver, SqliteArtifactStore, SqliteStorageAdapter } from '@janumipwb/rph-persistence';
import { ontology } from '@janumipwb/rph-product-realization-pwa';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { CONTINUE_FROM_VARIABLE, LIVE_RUN_DIR_VARIABLE } from '../apps/rph-demo/e2e-live-exec/lane-config.js';
import { liveExecStore, type RunFolderHost } from '../apps/rph-demo/e2e-live-exec/run-folder.js';
import { SESSION_CREDENTIAL, standaloneAuthenticator } from '../apps/rph-demo/src/lib/server/identity.js';
import {
	prepareContinuation,
	prepareContinuedRunForLaunch,
	readVerifiedContinuationBoot,
	reuseContinuation,
	verifyWritableEventPrefix
} from '../scripts/phase7/continuation-custody.js';
import {
	inspectNativePreparation,
	writeNativePreparation,
	type InheritedEventBoundary,
	type NativePreparationReader
} from '../scripts/phase7/continuation-preparation.js';
import { continuationPurgeRecordsOf, type ContinuationReceipt } from '../scripts/phase7/continuation-receipt.js';
import { CONTENT_STORE, processOutputDirectoryOf, RECORD_STORE, sessionsFolderOf, workspaceDirectoryOf } from '../scripts/phase7/run-archive.js';

const AT = '2026-12-12T11:00:00.000Z';
const LATER = '2099-01-01T00:00:00.000Z';
const END = { reason: 'paused-for-person', at: AT };
const UNDERTAKING = 'und_01ARZ3NDEKTSV4RRFFQ69G7C01';
const HISTORIAN = 'pol_historical_consistency';
const DEFAULT_CONTEXT = 'ctxpol_00000000000000000000000CTX';
const LOOP_CONTEXT = 'ctxpol_0000000000000000000000CTX2';
const OTHER_LOOP = 'ctxpol_0000000000000000000000CTX3';
const NARROW = { objectTypeConditions: ['PROFESSIONAL_WORK_UNIT'], pwuKindConditions: ['ARCHITECTURE_DECISION'] };
const PLAIN = 'Plain archived content';
const KEPT = 'Archived content that took part';
const NAME = 'archived-name';
const REFUSED = 'continued boot N7 preparation refused: ';

/** What the stopped run already had: neither policy as N7 needs it, one of them, or both. */
type Stopped = 'nothing ready' | 'loop ready' | 'historian ready' | 'both ready';
/** How far the continuation has come: copied and sealed; prepared by N7; and then its Historian suspended and activated again. */
type Stage = 'sealed' | 'prepared' | 'used';

const sha256 = (file: string): string => createHash('sha256').update(readFileSync(file)).digest('hex');

let root = '';
beforeAll(async () => {
	root = mkdtempSync(join(realpathSync.native(tmpdir()), 'jpwb-l17c7-continued-'));
	for (const stopped of ['nothing ready', 'loop ready', 'historian ready', 'both ready'] as const) await recordStoppedRun(stopped);
});
afterAll(() => {
	if (!basename(root).startsWith('jpwb-l17c7-continued-')) throw new Error('Refusing to remove a folder this file did not make');
	rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

type Send = (commandType: string, aggregateType: string, aggregateId: string, payload: unknown) => void;

/** Commands of the standalone professional on a record store, which is left with a rollback journal. */
function onRecord(file: string, scope: string, at: string, act: (send: Send, engine: engineApi.AuthedEngineHandle) => void): void {
	const driver = createSqliteDriver(file);
	try {
		const engine = createEngine({
			ontology,
			authenticate: standaloneAuthenticator(),
			now: () => at,
			store: new SqliteStorageAdapter({ driver, now: () => at })
		}).as(SESSION_CREDENTIAL);
		act((commandType, targetAggregateType, targetAggregateId, payload) => {
			const key = `${scope}-${commandType}-${targetAggregateId}`;
			const result = engine.dispatch({
				commandId: key,
				commandType,
				commandSchemaVersion: 1,
				targetAggregateType,
				targetAggregateId,
				issuedAt: at,
				correlationId: scope,
				idempotencyKey: key,
				payload
			});
			if (result.status !== 'ACCEPTED') throw new Error(`the fixture's ${commandType} failed: ${result.error?.message}`);
		}, engine);
		engine.recoverOutbox();
		driver.exec('PRAGMA journal_mode = DELETE');
	} finally {
		driver.close();
	}
}

const templateOf = (stopped: Stopped): string => join(root, 'stopped', stopped.replace(' ', '-'));
const finalOf = (predecessor: string): string => join(predecessor, 'lane', 'archive', '06-final');

/** A stopped run through the engine. Its `checks.json` records no digests, as the earliest archives did, so an edited copy still seals. */
async function recordStoppedRun(stopped: Stopped): Promise<void> {
	const final = finalOf(templateOf(stopped));
	mkdirSync(final, { recursive: true });
	onRecord(join(final, RECORD_STORE), 'stopped-run', AT, (send, engine) => {
		seedFloorPolicies(engine);
		seedAdditivePolicies(engine);
		send('CreateContextAssemblyPolicy', 'CONTEXT_ASSEMBLY_POLICY', DEFAULT_CONTEXT, DEFAULT_CONTEXT_ASSEMBLY_POLICY);
		if (stopped === 'loop ready' || stopped === 'both ready')
			send('CreateContextAssemblyPolicy', 'CONTEXT_ASSEMBLY_POLICY', LOOP_CONTEXT, LOOP_CONTEXT_ASSEMBLY_POLICY);
		authorProductRealizationPwa(engine);
		send('CreateUndertaking', 'UNDERTAKING', UNDERTAKING, {
			undertakingId: UNDERTAKING,
			name: 'Stopped work',
			description: 'Work a stopped run recorded',
			pwaId: SEED_PWA,
			pwaVersion: SEED_PWA_VERSION,
			instantiationProfile: 'Standard Product Realization',
			objective: 'Be continued by a later run.',
			intendedOutputProduct: 'A continued run'
		});
		if (stopped === 'nothing ready' || stopped === 'loop ready')
			send('EditAssurancePolicy', 'ASSURANCE_POLICY', HISTORIAN, { policyId: HISTORIAN, applicability: NARROW });
	});
	const driver = createSqliteDriver(join(final, CONTENT_STORE));
	const content = new SqliteArtifactStore({ driver });
	try {
		const kinds = [[PLAIN, 'PURGEABLE_AT_EXPIRY'], [KEPT, 'RETAINED_BY_PARTICIPATION']] as const;
		for (const [bytes, purgeability] of kinds) {
			const { storageKey } = await content.put({ tenantPrefix: 'fixture', bytes, mediaType: 'text/plain', purgeability });
			if (bytes === PLAIN && !(await content.bindName(NAME, storageKey)).bound) throw new Error('the fixture name was not bound');
		}
		driver.exec('PRAGMA journal_mode = DELETE');
	} finally {
		content.close();
	}
	for (const [path, bytes] of [
		['workspace/notes.md', 'Notes of the stopped run\n'],
		['process-output/stdout.txt', 'recorded output\n'],
		['sessions/session.jsonl', '{"turn":1}\n'],
		['checks.json', '{}'],
		['introspect.json', '{"pwas":[]}']
	] as const) {
		mkdirSync(dirname(join(final, path)), { recursive: true });
		writeFileSync(join(final, path), bytes);
	}
	writeFileSync(join(dirname(dirname(dirname(final))), 'lane', 'run.json'), JSON.stringify({ mode: 'paid', units: [], end: END }));
}

interface Continued {
	readonly predecessor: string;
	readonly current: string;
	readonly inherited: string;
	readonly sealed: string;
	readonly record: string;
	readonly content: string;
	readonly receipt: string;
}

let made = 0;
/** A stopped run of its own, edited before it is copied and sealed. */
function continuedFrom(stopped: Stopped, edit: (final: string) => void = () => undefined): Continued {
	const home = join(root, `continued-${(made += 1)}`);
	const predecessor = join(home, 'predecessor');
	cpSync(templateOf(stopped), predecessor, { recursive: true });
	edit(finalOf(predecessor));
	const current = join(home, 'current');
	mkdirSync(current);
	prepareContinuation(current, predecessor);
	const inherited = join(current, 'lane', 'archive', '00-inherited');
	return {
		predecessor,
		current,
		inherited,
		sealed: join(inherited, RECORD_STORE),
		record: join(current, RECORD_STORE),
		content: join(current, CONTENT_STORE),
		receipt: join(current, 'lane', 'continues.json')
	};
}

const shared = new Map<string, { readonly run: Continued; readonly kept: string }>();
/** The one folder of this kind, its two working stores put back as they were when it was made. */
function folder(stopped: Stopped, stage: Stage): Continued {
	const key = `${stopped}, ${stage}`;
	const known = shared.get(key);
	const run = known?.run ?? continuedFrom(stopped);
	if (known === undefined) {
		if (stage !== 'sealed') prepareContinuedRunForLaunch(run.current);
		if (stage === 'used')
			onRecord(run.record, 'later-use', LATER, (send) => {
				send('SuspendAssurancePolicy', 'ASSURANCE_POLICY', HISTORIAN, { policyId: HISTORIAN });
				send('ActivateAssurancePolicy', 'ASSURANCE_POLICY', HISTORIAN, { policyId: HISTORIAN });
			});
		const kept = join(dirname(run.current), 'kept');
		mkdirSync(kept);
		for (const name of [RECORD_STORE, CONTENT_STORE]) copyFileSync(join(run.current, name), join(kept, name));
		shared.set(key, { run, kept });
		return run;
	}
	for (const name of [RECORD_STORE, CONTENT_STORE]) {
		for (const suffix of ['', '-wal', '-shm', '-journal']) rmSync(join(run.current, name) + suffix, { force: true });
		copyFileSync(join(known.kept, name), join(run.current, name));
	}
	return run;
}

function withStore<T>(file: string, act: (db: DatabaseSync) => T): T {
	const db = new DatabaseSync(file);
	try {
		// Fixture stores need not survive a power cut, and waiting for the disk is most of what an edit costs.
		db.exec('PRAGMA synchronous = OFF');
		return act(db);
	} finally {
		db.close();
	}
}

/** One change of a store. Throws when no row changed. */
function change(file: string, sql: string, ...parameters: (string | number | null | Uint8Array)[]): void {
	withStore(file, (db) => {
		if (db.prepare(sql).run(...parameters).changes === 0) throw new Error(`no row changed by: ${sql}`);
	});
}

/** An object's current state and the same revision in its history, changed together: its history still agrees with it. */
function changeObject(file: string, id: string, set: string): void {
	change(
		file,
		`UPDATE professional_work_object_versions SET ${set} WHERE id = ?1
		 AND revision = (SELECT revision FROM professional_work_objects WHERE id = ?1)`,
		id
	);
	change(file, `UPDATE professional_work_objects SET ${set} WHERE id = ?`, id);
}

type Envelope = Record<string, unknown> & { payload: Record<string, unknown> };

/** The events after the sealed ones, in order. */
function laterEvents(run: Continued): DomainEvent[] {
	const inherited = withStore(run.sealed, (db) => db.prepare('SELECT COUNT(*) AS n FROM domain_events').get()?.n);
	return withStore(run.record, (db) =>
		db.prepare('SELECT payload FROM domain_events ORDER BY global_sequence LIMIT -1 OFFSET ?').all(Number(inherited))
	).map(({ payload }) => JSON.parse(String(payload)) as DomainEvent);
}

function laterEvent(run: Continued, eventType: string): DomainEvent {
	const event = laterEvents(run).find((candidate) => candidate.eventType === eventType);
	if (event === undefined) throw new Error(`the folder holds no later ${eventType}`);
	return event;
}

/** Change one later event's envelope, and its columns with it, so that the two still agree. */
function changeEvent(run: Continued, eventType: string, edit: (envelope: Envelope) => void): void {
	const envelope = structuredClone(laterEvent(run, eventType)) as unknown as Envelope;
	const id = String(envelope.eventId);
	const before = JSON.stringify(envelope);
	edit(envelope);
	if (JSON.stringify(envelope) === before) throw new Error(`the ${eventType} edit changed nothing`);
	const text = (value: unknown): string | null => (typeof value === 'string' ? value : null);
	change(
		run.record,
		`UPDATE domain_events SET event_type = ?, aggregate_type = ?, aggregate_id = ?, aggregate_revision = ?, correlation_id = ?,
		 causation_id = ?, command_id = ?, occurred_at = ?, recorded_at = ?, payload = ? WHERE event_id = ?`,
		text(envelope.eventType),
		text(envelope.aggregateType),
		text(envelope.aggregateId),
		Number(envelope.aggregateRevision),
		text(envelope.correlationId),
		text(envelope.causationId),
		text(envelope.commandId),
		text(envelope.occurredAt),
		text(envelope.recordedAt),
		JSON.stringify(envelope),
		id
	);
}

/** Put rows of another working record into this one. */
function copyRows(from: string, to: string, table: string, where: string): void {
	withStore(to, (db) => {
		db.prepare('ATTACH DATABASE ? AS other').run(from);
		if (db.prepare(`INSERT INTO main.${table} SELECT * FROM other.${table} WHERE ${where}`).run().changes === 0)
			throw new Error(`no ${table} row to copy where ${where}`);
	});
}

const eventsIn = (file: string): number =>
	Number(withStore(file, (db) => db.prepare('SELECT COUNT(*) AS n FROM domain_events').get()?.n));

/** The live worker's own reading: the boundary, then N7's witness on the working record. */
function expectWorkerRefuses(run: Continued, message: string): void {
	const before = sha256(run.record);
	expect(() => readVerifiedContinuationBoot(run.current, 'prepared')).toThrow(new Error(message));
	expect(sha256(run.record)).toBe(before);
}

/** The runner's own act, which may write: it refuses, and records nothing. */
function expectLaunchRefused(run: Continued, message: string): void {
	const before = sha256(run.record);
	expect(() => prepareContinuedRunForLaunch(run.current)).toThrow(new Error(message));
	expect(sha256(run.record)).toBe(before);
}

function expectReuseRefused(run: Continued, message: string): void {
	const before = [run.record, run.content].map(sha256);
	expect(() => reuseContinuation(run.current)).toThrow(new Error(message));
	expect([run.record, run.content].map(sha256)).toEqual(before);
}

/** Change the sealed record and its working copy alike, and the digests that seal it: a boundary that agrees with itself. */
function changeSealed(run: Continued, sql: string, ...parameters: (string | number)[]): void {
	const before = sha256(run.sealed);
	for (const file of [run.sealed, run.record]) change(file, sql, ...parameters);
	const after = sha256(run.sealed);
	for (const file of [run.receipt, join(run.inherited, 'checks.json')]) {
		const text = readFileSync(file, 'utf8');
		if (!text.includes(before)) throw new Error(`${basename(file)} does not name the sealed record's digest`);
		writeFileSync(file, text.replaceAll(before, after));
	}
}

function changeReceipt(run: Continued, edit: (receipt: ContinuationReceipt) => ContinuationReceipt): void {
	const receipt = JSON.parse(readFileSync(run.receipt, 'utf8')) as ContinuationReceipt;
	const edited = JSON.stringify(edit(receipt));
	if (edited === JSON.stringify(receipt)) throw new Error('the receipt edit changed nothing');
	writeFileSync(run.receipt, edited);
}

describe('L17c-7: a folder that launches, at each stage', () => {
	it.each([
		['L17c-7: a run with neither policy ready is prepared, and its worker reads the same witness', 'nothing ready', 4, 1],
		['L17c-7: a run with its loop policy ready is prepared, and its worker reads the same witness', 'loop ready', 3, 1],
		['L17c-7: a run with its Historian ready is prepared, and its worker reads the same witness', 'historian ready', 3, 0],
		['L17c-7: a run with both policies ready is launched with nothing recorded', 'both ready', 0, 0]
	] as const)('%s', (_title, stopped, recorded, edited) => {
		const run = folder(stopped, 'sealed');
		const [historian, last] = withStore(run.sealed, (db) => [
			db.prepare('SELECT revision FROM professional_work_objects WHERE id = ?').get(HISTORIAN),
			db.prepare('SELECT event_id FROM domain_events ORDER BY global_sequence DESC LIMIT 1').get()
		]);
		const witness = {
			policyRevision: { policyId: HISTORIAN, revision: Number(historian?.revision) + edited },
			inheritedEventCutoff: { eventCount: eventsIn(run.sealed), lastEventId: last?.event_id }
		};
		expect(prepareContinuedRunForLaunch(run.current)).toEqual(witness);
		expect(laterEvents(run)).toHaveLength(recorded);
		expect(readVerifiedContinuationBoot(run.current, 'prepared')).toEqual({
			...witness,
			predecessorId: 'predecessor',
			pwaId: SEED_PWA,
			undertakingId: UNDERTAKING,
			inheritedExchangeIds: [],
			inheritedReviewerCalls: 0
		});
		// A second launch finds the witness and records nothing more.
		expect(prepareContinuedRunForLaunch(run.current)).toEqual(witness);
		expect(laterEvents(run)).toHaveLength(recorded);
	});

	it('L17c-7: a later suspension and activation of the Historian leaves the first witness standing', () => {
		const run = folder('nothing ready', 'used');
		expect(readVerifiedContinuationBoot(run.current, 'prepared')?.policyRevision).toEqual({
			policyId: HISTORIAN,
			revision: laterEvent(run, 'AssurancePolicyEdited').aggregateRevision
		});
	});

	/** The preparation's own name for this folder, the folder written as `named`. */
	const correlationOf = (run: Continued, named: string): string =>
		`phase7-n7:${createHash('sha256').update(JSON.stringify([named, SEED_PWA, UNDERTAKING, sha256(run.sealed)])).digest('hex')}`;
	const correlationsIn = (run: Continued): ReadonlySet<unknown> => new Set(laterEvents(run).map(({ correlationId }) => correlationId));

	it('L17c-7: the preparation is bound to the folder, the architecture, the Undertaking and the sealed record', () => {
		const run = folder('nothing ready', 'prepared');
		const real = realpathSync.native(run.current);
		expect(correlationsIn(run)).toEqual(new Set([correlationOf(run, process.platform === 'win32' ? real.toLowerCase() : real)]));
	});

	it('L17c-7: where letter case tells two folders apart, the preparation is bound to the folder as its name is written', () => {
		const run = continuedFrom('nothing ready');
		const real = realpathSync.native(run.current);
		expect(real).not.toBe(real.toLowerCase());
		const platform = vi.spyOn(process, 'platform', 'get').mockReturnValue('linux');
		try {
			prepareContinuedRunForLaunch(run.current);
		} finally {
			platform.mockRestore();
		}
		expect(correlationsIn(run)).toEqual(new Set([correlationOf(run, real)]));
	});

	it('L17c-7: the order in which a receipt lists its files changes nothing', () => {
		const run = continuedFrom('nothing ready');
		const witness = prepareContinuedRunForLaunch(run.current);
		changeReceipt(run, (receipt) => ({ ...receipt, files: [...receipt.files].reverse() }));
		expect(readVerifiedContinuationBoot(run.current, 'prepared')).toMatchObject(witness);
	});

	it('L17c-7: the lane continues a stopped run whose name has blanks around it', () => {
		const home = mkdtempSync(join(root, 'blanks-'));
		const [predecessor, current] = [join(home, 'predecessor'), join(home, 'current')];
		cpSync(templateOf('both ready'), predecessor, { recursive: true });
		mkdirSync(current);
		const repository = join(home, 'repo');
		const host: RunFolderHost = {
			platform: process.platform,
			configFile: join(repository, 'config.ts'),
			tmpdir: () => join(home, 'tmp'),
			exists: (path) => path === current || path === join(repository, '.git'),
			isDirectory: (path) => path === current,
			realpath: (path) => path,
			list: () => [],
			mkdtemp: () => {
				throw new Error('a named run folder needs no other');
			}
		};
		const env = { [CONTINUE_FROM_VARIABLE]: `  ${predecessor} `, [LIVE_RUN_DIR_VARIABLE]: current };
		expect(liveExecStore(env, host)).toBe(join(current, RECORD_STORE));
		expect(readVerifiedContinuationBoot(current, 'prepared')?.undertakingId).toBe(UNDERTAKING);
	});

	it('L17c-7: a folder that continues nothing has no inherited boot, and cannot be reused as if it did', () => {
		const fresh = mkdtempSync(join(root, 'fresh-'));
		expect(readVerifiedContinuationBoot(fresh)).toBeUndefined();
		expect(readVerifiedContinuationBoot(fresh, 'prepared')).toBeUndefined();
		expect(() => reuseContinuation(fresh)).toThrow(new Error('the continuation receipt continues.json is missing'));
	});
});

describe('L17c-7: whose record the receipt names', () => {
	const DIFFERS = 'continuation receipt PWA or Undertaking ID differs from the inherited record';

	it.each([
		['L17c-7: a receipt naming another architecture is refused', { pwaId: 'pwa_unknown' }],
		['L17c-7: a receipt naming another Undertaking is refused', { undertakingId: 'und_unknown' }]
	])('%s', (_title, named) => {
		const run = continuedFrom('both ready');
		changeReceipt(run, (receipt) => ({ ...receipt, ...named }));
		expect(() => readVerifiedContinuationBoot(run.current)).toThrow(new Error(DIFFERS));
	});

	it('L17c-7: a folder whose receipt names another architecture cannot be reused', () => {
		const run = continuedFrom('both ready');
		changeReceipt(run, (receipt) => ({ ...receipt, pwaId: 'pwa_unknown' }));
		expectReuseRefused(run, DIFFERS);
	});

	it('L17c-7: an Undertaking whose architecture is missing from the sealed record is refused', () => {
		const run = continuedFrom('both ready');
		changeSealed(run, "UPDATE professional_work_objects SET id = 'pwa_other' WHERE id = ?", SEED_PWA);
		expect(() => readVerifiedContinuationBoot(run.current)).toThrow(new Error(DIFFERS));
	});

	it.each([
		['L17c-7: a sealed record that SQLite reports as damaged is refused though its digests agree', RECORD_STORE, readVerifiedContinuationBoot],
		['L17c-7: a sealed record that SQLite reports as damaged is not taken up again though its digests agree', RECORD_STORE, reuseContinuation],
		['L17c-7: a sealed content store that SQLite reports as damaged is not taken up again though its digests agree', CONTENT_STORE, reuseContinuation]
	] as const)('%s', (_title, store, readAgain) => {
		const run = continuedFrom('both ready');
		const sealed = join(run.inherited, store);
		const before = sha256(sealed);
		const bytes = readFileSync(sealed);
		// The header's count of free pages, one more than the file holds.
		bytes.writeUInt32BE(bytes.readUInt32BE(36) + 1, 36);
		for (const file of [sealed, join(run.current, store)]) writeFileSync(file, bytes);
		for (const file of [run.receipt, join(run.inherited, 'checks.json')])
			writeFileSync(file, readFileSync(file, 'utf8').replaceAll(before, sha256(sealed)));
		expect(() => readAgain(run.current)).toThrow(new Error(`${store} failed SQLite quick_check`));
	});

	it('L17c-7: the Undertaking is found by its own id among several', () => {
		const run = continuedFrom('both ready');
		changeSealed(
			run,
			`INSERT INTO professional_work_objects SELECT 'und_0_first', object_type, aggregate_type, revision, semantic_version,
			 json_set(state, '$.pwaId', 'pwa_other'), created_at, updated_at FROM professional_work_objects WHERE id = ?`,
			UNDERTAKING
		);
		expect(readVerifiedContinuationBoot(run.current)).toEqual({
			predecessorId: 'predecessor',
			pwaId: SEED_PWA,
			undertakingId: UNDERTAKING,
			inheritedExchangeIds: [],
			inheritedReviewerCalls: 0
		});
	});
});

describe('L17c-7: the working record still begins with the sealed one', () => {
	const DIFFERS = 'the working record lineage differs from the inherited domain_events prefix';
	const LAST = '(SELECT MAX(global_sequence) FROM domain_events)';

	it.each([
		['L17c-7: a working record that lost its last inherited event is refused', `DELETE FROM domain_events WHERE global_sequence = ${LAST}`],
		[
			'L17c-7: a working record with one inherited event rewritten is refused',
			`UPDATE domain_events SET recorded_at = '${LATER}' WHERE global_sequence = ${LAST}`
		],
		[
			'L17c-7: a working record with what one inherited event says rewritten is refused',
			"UPDATE domain_events SET payload = json_set(payload, '$.added', 1) WHERE global_sequence = 1"
		]
	])('%s', (_title, sql) => {
		const run = folder('both ready', 'sealed');
		change(run.record, sql);
		expectReuseRefused(run, DIFFERS);
		// The writer's own reading of the same two records, on its own connection.
		withStore(run.sealed, (sealed) =>
			withStore(run.record, (working) =>
				expect(() => verifyWritableEventPrefix(sealed, working as unknown as NativePreparationReader)).toThrow(new Error(DIFFERS))
			)
		);
	});

	it('L17c-7: a working record whose events gained a column is refused', () => {
		const run = folder('both ready', 'sealed');
		withStore(run.record, (db) => db.exec('ALTER TABLE domain_events ADD COLUMN note TEXT'));
		expectReuseRefused(run, DIFFERS);
	});

	it('L17c-7: a sealed record without any event proves no lineage', () => {
		const NONE = 'the inherited record has no domain_events lineage to verify';
		const run = continuedFrom('both ready');
		changeSealed(run, 'DELETE FROM domain_events');
		expectReuseRefused(run, NONE);
		withStore(run.sealed, (sealed) =>
			withStore(run.record, (working) =>
				expect(() => verifyWritableEventPrefix(sealed, working as unknown as NativePreparationReader)).toThrow(new Error(NONE))
			)
		);
	});

	it('L17c-7: the writer reads the same boundary as the runner', () => {
		const run = folder('nothing ready', 'prepared');
		const boundary = withStore(run.sealed, (sealed) =>
			withStore(run.record, (working) => verifyWritableEventPrefix(sealed, working as unknown as NativePreparationReader))
		);
		const { eventCount, lastEventId } = boundary;
		expect(readVerifiedContinuationBoot(run.current, 'prepared')?.inheritedEventCutoff).toEqual({ eventCount, lastEventId });
		expect(boundary.sequence).toBe(BigInt(eventsIn(run.sealed)));
	});
});

describe('L17c-7: the working stores and folders belong to this run alone', () => {
	/** File identities as the file system would answer them. */
	function withIdentities(identities: ReadonlyMap<string, { readonly dev: bigint; readonly ino: bigint }>, act: () => void): void {
		const lstat = fs.lstatSync;
		const spy = vi.spyOn(fs, 'lstatSync').mockImplementation(((path: fs.PathLike, options?: fs.StatSyncOptions) => {
			const stat = lstat(path, options);
			const identity = identities.get(String(path));
			if (stat !== undefined && identity !== undefined && options?.bigint) Object.assign(stat, identity);
			return stat;
		}) as typeof fs.lstatSync);
		syncBuiltinESMExports();
		try {
			act();
		} finally {
			spy.mockRestore();
			syncBuiltinESMExports();
		}
	}

	it.each([
		['L17c-7: a file system that numbers no files does not make two stores one', { dev: 1n, ino: 0n }, { dev: 1n, ino: 0n }],
		['L17c-7: the same file number on two disks does not make two stores one', { dev: 1n, ino: 9n }, { dev: 2n, ino: 9n }]
	])('%s', (_title, sealed, working) => {
		const run = folder('both ready', 'sealed');
		withIdentities(new Map([[run.sealed, sealed], [run.record, working]]), () =>
			expect(() => reuseContinuation(run.current)).not.toThrow()
		);
	});

	it('L17c-7: one file number on one disk makes two stores one, and the run is refused', () => {
		const run = folder('both ready', 'sealed');
		const one = { dev: 1n, ino: 9n };
		withIdentities(new Map([[run.sealed, one], [run.record, one]]), () =>
			expectReuseRefused(run, `the working ${RECORD_STORE} shares the inherited archive file`)
		);
	});

	it.each([
		// A zero first byte keeps the journal cold, so SQLite itself has nothing to say about it.
		['L17c-7: a journal shared with another file stops a launch, not a reading', '-journal', '\0another program’s file\n'],
		['L17c-7: a write-ahead log shared with another file stops a launch, not a reading', '-wal', ''],
		['L17c-7: a shared-memory file shared with another file stops a launch, not a reading', '-shm', '']
	])('%s', (_title, suffix, bytes) => {
		const run = folder('both ready', 'sealed');
		const elsewhere = join(dirname(run.current), `elsewhere${suffix}`);
		writeFileSync(elsewhere, bytes);
		linkSync(elsewhere, run.record + suffix);
		expect(() => reuseContinuation(run.current)).not.toThrow();
		expectLaunchRefused(run, `the working ${RECORD_STORE}${suffix} has multiple hard links`);
	});

	it('L17c-7: a journal of the run’s own does not stop its launch', () => {
		const run = folder('both ready', 'sealed');
		writeFileSync(`${run.record}-journal`, '\0a finished journal\n');
		expect(() => prepareContinuedRunForLaunch(run.current)).not.toThrow();
	});

	it('L17c-7: a run folder that is a link to its folder cannot be reused, and the folder itself still can', () => {
		const run = continuedFrom('both ready');
		const link = join(dirname(run.current), 'linked');
		symlinkSync(run.current, link, 'junction');
		expect(() => reuseContinuation(link)).toThrow(new Error('the continuation run folder is absent or is not an ordinary directory'));
		expect(() => reuseContinuation(run.current)).not.toThrow();
	});

	const workspaces = (run: Continued): string => join(run.current, `${RECORD_STORE}.workspaces`);
	const workspace = (run: Continued): string => workspaceDirectoryOf(run.record, UNDERTAKING);
	it.each([
		['L17c-7: a run that lost its workspaces cannot be reused', workspaces, 'the working workspace root'],
		['L17c-7: a run that lost its one workspace cannot be reused', workspace, 'the working workspace'],
		[
			'L17c-7: a run that lost its process output cannot be reused',
			(run: Continued) => processOutputDirectoryOf(workspace(run)),
			'the working process-output'
		],
		['L17c-7: a run that lost its sessions cannot be reused', (run: Continued) => sessionsFolderOf(run.record), 'the working sessions']
	])('%s', (_title, lost, label) => {
		const run = continuedFrom('both ready');
		rmSync(lost(run), { recursive: true });
		expectReuseRefused(run, `${label} is absent or is not an ordinary directory`);
	});

	it('L17c-7: a run that never had a workspace is reused with its sessions alone', () => {
		const run = continuedFrom('both ready', (final) => {
			for (const name of ['workspace', 'process-output']) rmSync(join(final, name), { recursive: true });
		});
		expect(existsSync(workspaces(run))).toBe(false);
		expect(() => reuseContinuation(run.current)).not.toThrow();
	});

	it('L17c-7: a run whose purge record now lies behind a link to another folder cannot be reused', () => {
		const [name] = continuationPurgeRecordsOf(UNDERTAKING);
		// The purge record alone: with a workspace kept beside it, that tree's own check would find the link first.
		const run = continuedFrom('both ready', (final) => {
			for (const tree of ['workspace', 'process-output']) rmSync(join(final, tree), { recursive: true });
			writeFileSync(join(final, name!), '{}');
			const checks = JSON.parse(readFileSync(join(final, 'checks.json'), 'utf8')) as { readonly archived?: object };
			writeFileSync(join(final, 'checks.json'), JSON.stringify({ ...checks, archived: { ...checks.archived, tombstones: [name] } }));
		});
		expect(() => reuseContinuation(run.current)).not.toThrow();
		const elsewhere = join(dirname(run.current), 'elsewhere');
		renameSync(workspaces(run), elsewhere);
		symlinkSync(elsewhere, workspaces(run), 'junction');
		expect(existsSync(join(workspaces(run), name!))).toBe(true);
		expectReuseRefused(run, 'the working workspace root is absent or is not an ordinary directory');
	});
});

describe('L17c-7: the inherited content is still there, byte for byte', () => {
	const BYTES = 'the working content store bytes do not match an inherited content record';
	const RECORD = 'the working content store is missing an inherited content record';
	const plain = "purgeability = 'PURGEABLE_AT_EXPIRY'";
	const kept = "purgeability = 'RETAINED_BY_PARTICIPATION'";
	const OTHER = `X${PLAIN.slice(1)}`;
	const OTHER_HASH = `sha256:${createHash('sha256').update(OTHER).digest('hex')}`;

	it('L17c-7: content purged on schedule is accepted', () => {
		const run = folder('both ready', 'sealed');
		change(run.content, `UPDATE artifact_content SET purged = 1, bytes = NULL WHERE ${plain}`);
		expect(() => reuseContinuation(run.current)).not.toThrow();
	});

	it.each([
		['L17c-7: content that took part in the work must not be purged', `UPDATE artifact_content SET purged = 1, bytes = NULL WHERE ${kept}`, BYTES],
		['L17c-7: content marked purged that still has its bytes is refused', `UPDATE artifact_content SET purged = 1 WHERE ${plain}`, BYTES],
		['L17c-7: content gone without being marked purged is refused', `UPDATE artifact_content SET bytes = NULL WHERE ${plain}`, BYTES],
		[
			'L17c-7: content stored as raw bytes instead of text is refused',
			`UPDATE artifact_content SET bytes = CAST(bytes AS BLOB) WHERE ${plain}`,
			BYTES
		],
		[
			'L17c-7: other content of the same length is refused',
			`UPDATE artifact_content SET bytes = 'X' || substr(bytes, 2) WHERE ${plain}`,
			BYTES
		],
		['L17c-7: content of another recorded kind is refused', `UPDATE artifact_content SET media_type = 'text/html' WHERE ${plain}`, RECORD],
		[
			'L17c-7: other content recorded with its own new hash is refused',
			`UPDATE artifact_content SET bytes = '${OTHER}', content_hash = '${OTHER_HASH}' WHERE ${plain}`,
			RECORD
		],
		[
			'L17c-7: purged content recorded at another size is refused',
			`UPDATE artifact_content SET purged = 1, bytes = NULL, byte_size = 1 WHERE ${plain}`,
			RECORD
		],
		[
			'L17c-7: content that took part in the work, relabelled and purged, is refused',
			`UPDATE artifact_content SET purged = 1, bytes = NULL, purgeability = 'PURGEABLE_AT_EXPIRY' WHERE ${kept}`,
			RECORD
		],
		['L17c-7: an inherited content record that is gone is refused', `DELETE FROM artifact_content WHERE ${kept}`, RECORD],
		[
			'L17c-7: a name that now points at other content is refused',
			`UPDATE artifact_name SET storage_key = (SELECT storage_key FROM artifact_content WHERE ${kept})`,
			'the working content store is missing an inherited content name'
		],
		['L17c-7: an inherited name that is gone is refused', 'DELETE FROM artifact_name', 'the working content store is missing an inherited content name']
	])('%s', (_title, sql, message) => {
		const run = folder('both ready', 'sealed');
		change(run.content, sql);
		expectReuseRefused(run, message);
	});

	it('L17c-7: content that was archived with a wrong size is refused though both copies agree', () => {
		const run = continuedFrom('both ready', (final) =>
			change(join(final, CONTENT_STORE), `UPDATE artifact_content SET byte_size = byte_size + 1 WHERE ${plain}`)
		);
		expectReuseRefused(run, BYTES);
	});
});

describe('L17c-7: policies a stopped run may be continued with', () => {
	const objectAndVersion = (final: string, id: string, set: string): void => changeObject(join(final, RECORD_STORE), id, set);
	const HELD = `INSERT INTO professional_work_objects SELECT 'asmt_held', 'ASSURANCE_ASSESSMENT', 'ASSURANCE_ASSESSMENT', 0, 1,
		'{"assurancePolicyId":"${HISTORIAN}"}', created_at, updated_at FROM professional_work_objects WHERE id = '${HISTORIAN}'`;
	const HELD_MESSAGE = `${REFUSED}held assessments under ${HISTORIAN} prevent its in-place edit (asmt_held)`;

	it.each([
		[
			'L17c-7: a sealed Historian that differs in more than where it applies is refused',
			(final: string) => objectAndVersion(final, HISTORIAN, "state = json_set(state, '$.purpose', 'Another purpose')"),
			`the sealed ${HISTORIAN} differs from the seed in purpose beside applicability`
		],
		[
			'L17c-7: a sealed record without the Historian is refused',
			(final: string) => change(join(final, RECORD_STORE), 'DELETE FROM professional_work_objects WHERE id = ?', HISTORIAN),
			`the sealed record must hold ACTIVE ${HISTORIAN}`
		],
		[
			'L17c-7: a sealed record without the default context policy is refused',
			(final: string) => change(join(final, RECORD_STORE), 'DELETE FROM professional_work_objects WHERE id = ?', DEFAULT_CONTEXT),
			`the sealed record lacks ${DEFAULT_CONTEXT_ASSEMBLY_POLICY.policyId}`
		]
	])('%s', (_title, edit, reason) => {
		expectLaunchRefused(continuedFrom('nothing ready', edit), REFUSED + reason);
	});

	it('L17c-7: a sealed loop policy that is no longer active is refused', () => {
		const run = continuedFrom('loop ready', (final) =>
			objectAndVersion(final, LOOP_CONTEXT, "state = json_set(state, '$.lifecycleStatus', 'RETIRED')")
		);
		expectLaunchRefused(run, `${REFUSED}the sealed record has conflicting ${LOOP_CONTEXT_ASSEMBLY_POLICY.policyId} content`);
	});

	it('L17c-7: held assessments stop an edit of the Historian, and nothing else', () => {
		const asHeld = (final: string): void => change(join(final, RECORD_STORE), HELD);
		expectLaunchRefused(continuedFrom('nothing ready', asHeld), HELD_MESSAGE);
		const run = continuedFrom('historian ready', asHeld);
		prepareContinuedRunForLaunch(run.current);
		expect(laterEvents(run).map(({ eventType }) => eventType)).toEqual([
			'DecisionProposed',
			'DecisionEffective',
			'ContextAssemblyPolicyCreated'
		]);
	});

	it('L17c-7: an assessment held in the sealed record alone stops the edit', () => {
		const run = continuedFrom('nothing ready', (final) => change(join(final, RECORD_STORE), HELD));
		change(run.record, 'DELETE FROM professional_work_objects WHERE id = ?', 'asmt_held');
		expectLaunchRefused(run, HELD_MESSAGE);
	});

	it('L17c-7: an assessment held in the working record alone stops the edit too, and nothing else', () => {
		const stopped = folder('nothing ready', 'sealed');
		change(stopped.record, HELD);
		expectLaunchRefused(stopped, HELD_MESSAGE);
		const ready = folder('historian ready', 'sealed');
		change(ready.record, HELD);
		expect(() => prepareContinuedRunForLaunch(ready.current)).not.toThrow();
	});
});

describe('L17c-7: the working policies before and after the preparation', () => {
	const LOOP = LOOP_CONTEXT_ASSEMBLY_POLICY.policyId;
	const HISTORY = `the working record lacks versioned event history for ${HISTORIAN}`;
	const DEFAULT_DIFFERS = `the working ${DEFAULT_CONTEXT_ASSEMBLY_POLICY.policyId} differs from the sealed record`;
	const HISTORIAN_VERSION = `id = '${HISTORIAN}' AND revision = (SELECT revision FROM professional_work_objects WHERE id = '${HISTORIAN}')`;
	const loopOf = (run: Continued): string => laterEvent(run, 'ContextAssemblyPolicyCreated').aggregateId;

	it.each([
		[
			'L17c-7: a working record without the Historian is refused',
			'DELETE FROM professional_work_objects WHERE id = ?',
			HISTORIAN,
			`the working record must hold ACTIVE ${HISTORIAN}`
		],
		[
			'L17c-7: a Historian whose last event is of another revision is refused',
			`UPDATE domain_events SET aggregate_revision = aggregate_revision + 1
			 WHERE event_type = 'AssurancePolicyEdited' AND aggregate_id = ? AND command_id LIKE 'phase7-n7:%'`,
			HISTORIAN,
			HISTORY
		],
		[
			'L17c-7: a Historian whose history has another semantic version is refused',
			`UPDATE professional_work_object_versions SET semantic_version = semantic_version + 1 WHERE id = ? AND ${HISTORIAN_VERSION}`,
			HISTORIAN,
			HISTORY
		],
		[
			'L17c-7: a Historian whose history has another state is refused',
			`UPDATE professional_work_object_versions SET state = json_set(state, '$.purpose', 'Another') WHERE id = ? AND ${HISTORIAN_VERSION}`,
			HISTORIAN,
			HISTORY
		],
		[
			'L17c-7: a loop policy that disagrees with its history is refused',
			'UPDATE professional_work_object_versions SET semantic_version = semantic_version + 1 WHERE id = ?',
			'the created loop',
			`the working record lacks native versioned context history for ${LOOP}`
		],
		[
			'L17c-7: a working record without the default context policy is refused',
			'DELETE FROM professional_work_objects WHERE id = ?',
			DEFAULT_CONTEXT,
			DEFAULT_DIFFERS
		],
		[
			'L17c-7: a working record without its created loop policy is refused',
			'DELETE FROM professional_work_objects WHERE id = ?',
			'the created loop',
			`the working ${LOOP} does not match its verified preparation identity`
		]
	])('%s', (_title, sql, id, reason) => {
		const run = folder('nothing ready', 'prepared');
		change(run.record, sql, id === 'the created loop' ? loopOf(run) : id);
		expectWorkerRefuses(run, REFUSED + reason);
	});

	it('L17c-7: a default context policy that moved since it was sealed is refused', () => {
		const run = folder('nothing ready', 'prepared');
		changeObject(run.record, DEFAULT_CONTEXT, "state = json_set(state, '$.note', 'moved')");
		expectWorkerRefuses(run, REFUSED + DEFAULT_DIFFERS);
	});

	it('L17c-7: a loop policy retired in the working record is refused', () => {
		const run = folder('nothing ready', 'prepared');
		changeObject(run.record, loopOf(run), "state = json_set(state, '$.lifecycleStatus', 'RETIRED')");
		expectWorkerRefuses(run, `${REFUSED}the working record has conflicting ${LOOP} content`);
	});

	/** The loop policy under another id, its history and its creation event with it. */
	function renameLoop(run: Continued, id: string): void {
		const loop = loopOf(run);
		for (const table of ['professional_work_objects', 'professional_work_object_versions'])
			change(run.record, `UPDATE ${table} SET id = ? WHERE id = ?`, id, loop);
		change(run.record, 'UPDATE command_receipts SET target_aggregate_id = ? WHERE target_aggregate_id = ?', id, loop);
		changeEvent(run, 'ContextAssemblyPolicyCreated', (event) => {
			event.aggregateId = id;
		});
	}

	it('L17c-7: a loop policy whose id no engine would mint is refused', () => {
		const run = folder('nothing ready', 'prepared');
		renameLoop(run, OTHER_LOOP);
		expect(readVerifiedContinuationBoot(run.current, 'prepared'), 'the control: a native id in the same places').toBeDefined();
		const other = folder('nothing ready', 'prepared');
		renameLoop(other, 'ctxpol_handmade');
		expectWorkerRefuses(other, `${REFUSED}the working record lacks native versioned context history for ${LOOP}`);
	});

	it('L17c-7: another loop policy in place of the created one is refused', () => {
		const run = folder('nothing ready', 'prepared');
		const loop = loopOf(run);
		for (const table of ['professional_work_objects', 'professional_work_object_versions'])
			change(run.record, `UPDATE ${table} SET id = ? WHERE id = ?`, OTHER_LOOP, loop);
		change(
			run.record,
			`INSERT INTO domain_events SELECT NULL, 'evt_replacement', event_type, aggregate_type, ?, aggregate_revision, 'later', NULL, NULL,
			 occurred_at, recorded_at, payload FROM domain_events WHERE aggregate_id = ?`,
			OTHER_LOOP,
			loop
		);
		expectWorkerRefuses(run, `${REFUSED}the working ${LOOP} does not match its verified preparation identity`);
	});

	// The Historian has moved on since its preparation, which therefore still verifies: only what it has become is left to refuse.
	it.each([
		['L17c-7: a Historian of a later meaning than the one prepared is refused', 'semantic_version = semantic_version + 1'],
		['L17c-7: a Historian that no longer has its seed form is refused', "state = json_set(state, '$.purpose', 'Another purpose')"]
	])('%s', (_title, set) => {
		const run = folder('nothing ready', 'used');
		changeObject(run.record, HISTORIAN, set);
		expectWorkerRefuses(run, `${REFUSED}the working ${HISTORIAN} is not ready at or after its verified preparation revision`);
	});

	it('L17c-7: a Historian at an earlier revision than the sealed one is refused', () => {
		// Asked directly: custody compares the inherited events first, so no folder brings an older record this far.
		const newer = folder('both ready', 'used');
		const older = folder('both ready', 'sealed');
		withStore(newer.record, (sealed) =>
			withStore(older.record, (db) => {
				const read = (record: DatabaseSync) => {
					const working = record as unknown as NativePreparationReader;
					return inspectNativePreparation(sealed, working, verifyWritableEventPrefix(sealed, sealed as unknown as NativePreparationReader), 'any');
				};
				expect(read(sealed), 'the control: the newer record beside itself').toHaveProperty('ready');
				expect(() => read(db)).toThrow(
					new Error(`${REFUSED}the working ${HISTORIAN} is not ready at or after its verified preparation revision`)
				);
			})
		);
	});

	const MOVED = `${REFUSED}the working policies moved from their sealed state without native preparation events`;
	it('L17c-7: a Historian that moved before any preparation is refused', () => {
		const run = folder('nothing ready', 'sealed');
		changeObject(run.record, HISTORIAN, "state = json_set(state, '$.purpose', 'Another purpose')");
		expectLaunchRefused(run, MOVED);
	});

	it('L17c-7: a loop policy that moved before any preparation is refused', () => {
		const run = folder('loop ready', 'sealed');
		changeObject(run.record, LOOP_CONTEXT, "state = json_set(state, '$.note', 'moved')");
		expectLaunchRefused(run, MOVED);
	});

	it('L17c-7: a receipt of the preparation without its events is refused', () => {
		const prepared = folder('nothing ready', 'prepared');
		const proposal = laterEvent(prepared, 'DecisionProposed');
		const run = folder('nothing ready', 'sealed');
		// A command id is bound to its folder, so the row is written for this one.
		const scope = scopeOf(run);
		copyRows(prepared.record, run.record, 'command_receipts', `command_id = '${proposal.commandId}'`);
		change(
			run.record,
			'UPDATE command_receipts SET command_id = ?1, idempotency_key = ?1 WHERE command_id = ?2',
			`${scope}/ProposeDecision`,
			String(proposal.commandId)
		);
		expectLaunchRefused(run, `${REFUSED}native command receipt ${scope}/ProposeDecision has no ordered preparation events`);
	});

	it('L17c-7: a preparation event in a run that needed none is refused', () => {
		const run = folder('both ready', 'used');
		joinPreparation(run);
		expectWorkerRefuses(run, `${REFUSED}the sealed policies were ready and the working record has an unexpected N7 event`);
	});
});

/** The correlation id N7 gives this folder. */
function scopeOf(run: Continued): string {
	const real = realpathSync.native(run.current);
	const scope = [process.platform === 'win32' ? real.toLowerCase() : real, SEED_PWA, UNDERTAKING, sha256(run.sealed)];
	return `phase7-n7:${createHash('sha256').update(JSON.stringify(scope)).digest('hex')}`;
}

/** Give the run's latest event the correlation of its preparation. */
function joinPreparation(run: Continued): void {
	change(
		run.record,
		"UPDATE domain_events SET correlation_id = ? WHERE occurred_at = ? AND event_type = 'AssurancePolicyActivated'",
		scopeOf(run),
		LATER
	);
}

describe('L17c-7: the preparation’s own events, receipts and Decision', () => {
	it('L17c-7: an event that is not a native envelope is refused', () => {
		const run = folder('nothing ready', 'prepared');
		changeEvent(run, 'DecisionEffective', (event) => {
			delete event.actor;
		});
		expectWorkerRefuses(run, `${REFUSED}the post-seal preparation event has an invalid native envelope`);
	});

	it.each([
		['L17c-7: an event stored under another event id is refused', 'DecisionEffective', 'event_id', 'evt_other'],
		['L17c-7: an event stored under another type is refused', 'DecisionEffective', 'event_type', 'DecisionRejected'],
		['L17c-7: an event stored under another aggregate type is refused', 'DecisionEffective', 'aggregate_type', 'INTENT'],
		['L17c-7: an event stored under another aggregate is refused', 'DecisionEffective', 'aggregate_id', 'dec_other'],
		['L17c-7: an event stored under another revision is refused', 'DecisionEffective', 'aggregate_revision', 9],
		['L17c-7: an event stored under another correlation is refused', 'DecisionEffective', 'correlation_id', 'other'],
		['L17c-7: an event stored without its cause is refused', 'AssurancePolicyEdited', 'causation_id', null],
		['L17c-7: an event stored without its command is refused', 'DecisionEffective', 'command_id', null],
		['L17c-7: an event stored under another time is refused', 'DecisionEffective', 'occurred_at', LATER],
		['L17c-7: an event stored under another recording time is refused', 'DecisionEffective', 'recorded_at', LATER]
	])('%s', (_title, eventType, column, value) => {
		const run = folder('nothing ready', 'prepared');
		const { eventId } = laterEvent(run, eventType);
		change(run.record, `UPDATE domain_events SET ${column} = ? WHERE event_id = ?`, value, eventId);
		expectWorkerRefuses(run, `${REFUSED}post-seal event columns disagree with the envelope for ${eventId}`);
	});

	it.each<[string, string, (event: Envelope) => void]>([
		['L17c-7: another kind of event in the approval’s place is refused', 'eventType', (event) => (event.eventType = 'DecisionRejected')],
		['L17c-7: an approval of another kind of object is refused', 'aggregateType', (event) => (event.aggregateType = 'INTENT')],
		['L17c-7: an approval of another Decision is refused', 'aggregateId', (event) => (event.aggregateId = 'dec_0000000000000000000000PART')],
		['L17c-7: an approval at another revision is refused', 'aggregateRevision', (event) => (event.aggregateRevision = 9)],
		['L17c-7: an approval of another correlation is refused', 'correlationId', (event) => (event.correlationId = 'other')],
		['L17c-7: an approval by another command is refused', 'commandId', (event) => (event.commandId = 'other')],
		['L17c-7: an approval with a cause of its own is refused', 'causationId', (event) => (event.causationId = 'other')],
		['L17c-7: an approval at another time than the proposal is refused', 'occurredAt', (event) => (event.occurredAt = LATER)],
		[
			'L17c-7: an approval by another person is refused',
			'actor',
			(event) => (event.actor = { actorId: 'someone-else', actorType: 'HUMAN', displayName: 'Someone else' })
		],
		['L17c-7: an approval with other words is refused', 'payload', (event) => (event.payload.rationale = 'Other words')]
	])('%s', (_title, _member, edit) => {
		const run = folder('nothing ready', 'prepared');
		const { eventId } = laterEvent(run, 'DecisionEffective');
		changeEvent(run, 'DecisionEffective', edit);
		expectWorkerRefuses(run, `${REFUSED}the ordered preparation witness does not match DecisionEffective at ${eventId}`);
	});

	it.each([
		['L17c-7: a receipt of another command is refused', 'command_id', 'other'],
		['L17c-7: a receipt of another kind of command is refused', 'command_type', 'RejectDecision'],
		['L17c-7: a receipt for another Decision is refused', 'target_aggregate_id', 'dec_other'],
		['L17c-7: a receipt that was not accepted is refused', 'status', 'REJECTED'],
		['L17c-7: a receipt naming another event is refused', 'produced_event_ids', '["evt_other"]'],
		['L17c-7: a receipt of another payload is refused', 'payload_hash', 'sha256:other'],
		['L17c-7: a missing receipt is refused', 'idempotency_key', 'other']
	])('%s', (_title, column, value) => {
		const run = folder('nothing ready', 'prepared');
		const { eventId, commandId } = laterEvent(run, 'DecisionEffective');
		change(run.record, `UPDATE command_receipts SET ${column} = ? WHERE command_id = ?`, value, String(commandId));
		expectWorkerRefuses(run, `${REFUSED}the ordered preparation witness does not match DecisionEffective at ${eventId}`);
	});

	it.each([
		['L17c-7: a Decision that did not take effect is refused', "json_set(state, '$.status', 'PROPOSED')"],
		['L17c-7: a Decision on another authority is refused', "json_set(state, '$.authority.displayName', 'Someone else')"],
		['L17c-7: a Decision without an authority is refused', "json_remove(state, '$.authority')"],
		['L17c-7: a Decision pinned to another version of its subject is refused', `json_set(state, '$.subjectSemanticVersions.${HISTORIAN}', 99)`],
		['L17c-7: a Decision that pins no version of its subject is refused', "json_remove(state, '$.subjectSemanticVersions')"]
	])('%s', (_title, state) => {
		const run = folder('nothing ready', 'prepared');
		const { aggregateId, aggregateRevision } = laterEvent(run, 'DecisionEffective');
		change(
			run.record,
			`UPDATE professional_work_object_versions SET state = ${state} WHERE id = ? AND revision = ?`,
			aggregateId,
			aggregateRevision
		);
		expectWorkerRefuses(run, `${REFUSED}the preparation Decision ${aggregateId} lacks its effective authority and subject pin`);
	});

	// The Historian has moved on since, so its own history at the prepared revision is read by this check alone.
	it.each([
		['L17c-7: an edit that changed the meaning of the Historian is refused', 'semantic_version = semantic_version + 1'],
		['L17c-7: an edit that did not bring the Historian to its seed form is refused', "state = json_set(state, '$.purpose', 'Another purpose')"]
	])('%s', (_title, set) => {
		const run = folder('nothing ready', 'used');
		const { eventId, aggregateRevision } = laterEvent(run, 'AssurancePolicyEdited');
		change(
			run.record,
			`UPDATE professional_work_object_versions SET ${set} WHERE id = ? AND revision = ?`,
			HISTORIAN,
			aggregateRevision
		);
		expectWorkerRefuses(run, `${REFUSED}the preparation event ${eventId} lacks its in-place Historian version`);
	});

	it('L17c-7: a preparation that does not begin with a native Decision is refused', () => {
		const run = folder('nothing ready', 'prepared');
		changeEvent(run, 'DecisionProposed', (event) => {
			event.aggregateId = 'dec_handmade';
		});
		expectWorkerRefuses(run, `${REFUSED}the working record does not begin its post-seal preparation with a native Decision`);
	});

	const REPEATED = `${REFUSED}the working record has an incomplete or repeated ordered preparation witness`;
	it('L17c-7: a preparation cut off after its first event is refused', () => {
		const prepared = folder('nothing ready', 'prepared');
		const { eventId } = laterEvent(prepared, 'DecisionProposed');
		const run = folder('nothing ready', 'sealed');
		copyRows(prepared.record, run.record, 'domain_events', `event_id = '${eventId}'`);
		expectWorkerRefuses(run, REPEATED);
	});

	it('L17c-7: a preparation with a fifth event of its own is refused', () => {
		const run = folder('nothing ready', 'used');
		expect(readVerifiedContinuationBoot(run.current, 'prepared'), 'the control: later events of their own').toBeDefined();
		joinPreparation(run);
		expectWorkerRefuses(run, REPEATED);
	});

	it('L17c-7: a preparation that stopped before its last event is refused', () => {
		const run = folder('nothing ready', 'prepared');
		const { eventId, aggregateId } = laterEvent(run, 'ContextAssemblyPolicyCreated');
		change(run.record, 'DELETE FROM domain_events WHERE event_id = ?', eventId);
		change(run.record, 'DELETE FROM professional_work_objects WHERE id = ?', aggregateId);
		expectWorkerRefuses(run, `${REFUSED}the working record has an incomplete ordered preparation witness`);
	});
});

describe('L17c-7: the one write of the preparation', () => {
	/** The preparation this folder needs, and the reading the writer repeats inside its own reservation. */
	function pendingOf(run: Continued) {
		const sealed = new DatabaseSync(run.sealed, { readOnly: true });
		const cutoff = (working: NativePreparationReader): InheritedEventBoundary => verifyWritableEventPrefix(sealed, working);
		const inspect = (working: NativePreparationReader) => inspectNativePreparation(sealed, working, cutoff(working), 'part-test');
		const answer = withStore(run.record, (db) => inspect(db as unknown as NativePreparationReader));
		if (!('pending' in answer)) throw new Error('the folder needs no preparation');
		return { pending: answer.pending, inspect, count: eventsIn(run.record), close: () => sealed.close() };
	}

	it('L17c-7: a preparation counted on another number of events is refused before anything is read or written', () => {
		// A folder of its own: no engine is built here, so nothing but the driver’s own close lets go of the file.
		const run = continuedFrom('nothing ready');
		const plan = pendingOf(run);
		const before = sha256(run.record);
		let read = 0;
		try {
			for (const counted of [plan.count - 1, plan.count + 1])
				expect(() =>
					writeNativePreparation(run.record, counted, (working) => {
						read += 1;
						return plan.inspect(working);
					})
				).toThrow(new Error(`${REFUSED}the guard moved at @event-log (expected ${counted}, found ${plan.count})`));
			expect(read).toBe(0);
			expect(sha256(run.record)).toBe(before);
			// Windows moves no file that a program still holds open: the refused writer let go of the record.
			renameSync(run.record, `${run.record}.moved`);
			renameSync(`${run.record}.moved`, run.record);
			// The control: the same call with the right count writes the four events.
			writeNativePreparation(run.record, plan.count, plan.inspect);
			expect(eventsIn(run.record)).toBe(plan.count + 4);
		} finally {
			plan.close();
		}
	});

	// The runner never asks so: it opens the writer only where its own reading found the record unprepared, and a record prepared since has grown.
	it('L17c-7: the writer asked with the present count of a prepared record writes nothing', () => {
		const run = folder('nothing ready', 'prepared');
		const scope = String(laterEvents(run).at(-1)?.correlationId).slice('phase7-n7:'.length);
		const before = sha256(run.record);
		withStore(run.sealed, (sealed) => {
			const inspect = (working: NativePreparationReader) =>
				inspectNativePreparation(sealed, working, verifyWritableEventPrefix(sealed, working), scope);
			const witness = writeNativePreparation(run.record, eventsIn(run.record), inspect);
			expect(readVerifiedContinuationBoot(run.current, 'prepared')).toMatchObject(witness);
		});
		expect(sha256(run.record)).toBe(before);
	});

	it('L17c-7: a launch whose record another program prepared first is refused, and nothing is written twice', () => {
		const run = continuedFrom('nothing ready');
		const counted = eventsIn(run.record);
		const open = persistenceApi.createSqliteDriver;
		let raced = 0;
		const writer = vi.spyOn(persistenceApi, 'createSqliteDriver').mockImplementation((filename, options) => {
			if (raced === 0 && filename === run.record && options?.openExisting) {
				raced += 1;
				prepareContinuedRunForLaunch(run.current);
			}
			return open(filename, options);
		});
		try {
			expect(() => prepareContinuedRunForLaunch(run.current)).toThrow(
				new Error(`${REFUSED}the guard moved at @event-log (expected ${counted}, found ${counted + 4})`)
			);
		} finally {
			writer.mockRestore();
		}
		expect(raced).toBe(1);
		expect(eventsIn(run.record)).toBe(counted + 4);
		// The control: the prepared record launches, and is not prepared again.
		prepareContinuedRunForLaunch(run.current);
		expect(eventsIn(run.record)).toBe(counted + 4);
	});

	it('L17c-7: a record joined to the old run’s own file after it was looked at is refused, and the old run is not written to', () => {
		const run = continuedFrom('nothing ready');
		const old = join(finalOf(run.predecessor), RECORD_STORE);
		const before = sha256(old);
		const native = fs.realpathSync.native;
		let joined = 0;
		// The preparation asks for the folder's own name once: after its first look at the stores, and before it reads them.
		const naming = vi.spyOn(fs.realpathSync, 'native').mockImplementation(((path: string) => {
			if (path === run.current && joined === 0) {
				joined += 1;
				rmSync(run.record);
				linkSync(old, run.record);
			}
			return native(path);
		}) as typeof fs.realpathSync.native);
		try {
			expect(() => prepareContinuedRunForLaunch(run.current)).toThrow(new Error(`the working ${RECORD_STORE} has multiple hard links`));
		} finally {
			naming.mockRestore();
		}
		expect(joined).toBe(1);
		expect(sha256(old)).toBe(before);
	});

	/** What a store answers another program that would write to it now. */
	function answerToAnotherWriter(file: string): string {
		const other = new DatabaseSync(file, { timeout: 0 });
		try {
			other.exec(`UPDATE professional_work_objects SET updated_at = '${LATER}'`);
			return 'written';
		} catch (error) {
			return (error as Error).message;
		} finally {
			other.close();
		}
	}

	it('L17c-7: no other program can change the working record between its comparison with the sealed one and the reading of its policies', () => {
		const run = folder('both ready', 'prepared');
		const prepare = DatabaseSync.prototype.prepare;
		const answers: string[] = [];
		const reading = vi.spyOn(DatabaseSync.prototype, 'prepare').mockImplementation(function (this: DatabaseSync, sql: string) {
			if (answers.length === 0 && this.location() === run.record && sql.includes('professional_work_objects'))
				answers.push(answerToAnotherWriter(run.record));
			return prepare.call(this, sql);
		});
		try {
			readVerifiedContinuationBoot(run.current, 'prepared');
		} finally {
			reading.mockRestore();
		}
		expect(answers).toEqual(['database is locked']);
		expect(answerToAnotherWriter(run.record), 'the control: once the reading is over').toBe('written');
	});

	it('L17c-7: no other program can change the sealed record while the preparation is written against it', () => {
		const run = continuedFrom('nothing ready');
		const create = engineApi.createEngine;
		const answers: string[] = [];
		const batch = vi.spyOn(engineApi, 'createEngine').mockImplementation((deps) => {
			const native = create(deps);
			return {
				...native,
				as: (credential) => {
					const engine = native.as(credential);
					return {
						...engine,
						dispatchBatchGuarded: (...given: Parameters<typeof engine.dispatchBatchGuarded>) => {
							answers.push(answerToAnotherWriter(run.sealed));
							return engine.dispatchBatchGuarded(...given);
						}
					};
				}
			};
		});
		try {
			prepareContinuedRunForLaunch(run.current);
		} finally {
			batch.mockRestore();
		}
		expect(answers).toEqual(['database is locked']);
		expect(answerToAnotherWriter(run.sealed), 'the control: once the writing is over').toBe('written');
	});

	it.each([
		['L17c-7: a Historian at another revision than the plan’s stops the batch by the engine’s own guard', 'nothing ready', 'historian', HISTORIAN],
		['L17c-7: a default context policy at another revision than the plan’s stops the batch by the engine’s own guard', 'nothing ready', 'defaultContext', DEFAULT_CONTEXT],
		['L17c-7: a loop policy at another revision than the plan’s stops the batch by the engine’s own guard', 'loop ready', 'loop', LOOP_CONTEXT]
	] as const)('%s', (_title, stopped, part, id) => {
		const run = folder(stopped, 'sealed');
		const plan = pendingOf(run);
		const { [part]: policy } = plan.pending;
		if (!policy) throw new Error('the plan holds no such policy');
		const stale = { pending: { ...plan.pending, [part]: { ...policy, revision: policy.revision + 1 } } };
		const before = sha256(run.record);
		try {
			expect(() => writeNativePreparation(run.record, plan.count, () => stale)).toThrow(
				new Error(`${REFUSED}the guard moved at ${id} (expected ${policy.revision + 1}, found ${policy.revision})`)
			);
		} finally {
			plan.close();
		}
		expect(sha256(run.record)).toBe(before);
	});

	/** The real engine, its guarded batch answering `answer`. */
	function withBatchAnswer(answer: ReturnType<engineApi.AuthedEngineHandle['dispatchBatchGuarded']>, act: () => void): void {
		const create = engineApi.createEngine;
		const spy = vi.spyOn(engineApi, 'createEngine').mockImplementation((deps) => {
			const native = create(deps);
			return { ...native, as: (credential) => ({ ...native.as(credential), dispatchBatchGuarded: () => answer }) };
		});
		try {
			act();
		} finally {
			spy.mockRestore();
		}
	}

	it.each([
		[
			'L17c-7: the engine’s own words for a refused command are passed on',
			{
				ok: false,
				failedIndex: 1,
				results: [
					{ commandId: 'first', status: 'ACCEPTED', producedEventIds: [] },
					{
						commandId: 'second',
						status: 'REJECTED',
						producedEventIds: [],
						error: {
							code: 'RPH_VALIDATION_FAILED',
							category: 'VALIDATION',
							message: 'the engine would not approve it',
							targetObjectIds: [],
							retryable: false
						}
					}
				]
			},
			'the engine would not approve it'
		],
		// Injected: every refusal of today's engine carries its words, and the refused result with them.
		[
			'L17c-7: a refused command without words is named by its place in the batch',
			{ ok: false, failedIndex: 2, results: [] },
			'the guarded native batch failed at command 2'
		]
	] as const)('%s', (_title, answer, reason) => {
		const run = folder('nothing ready', 'sealed');
		withBatchAnswer(answer as unknown as ReturnType<engineApi.AuthedEngineHandle['dispatchBatchGuarded']>, () =>
			expectLaunchRefused(run, REFUSED + reason)
		);
	});

	const NO_WITNESS = 'continued boot N7 preparation has no committed witness';
	// Injected: the real reading of a committed batch finds the preparation, or refuses it.
	it('L17c-7: a batch that leaves the record unprepared is rolled back', () => {
		const run = folder('nothing ready', 'sealed');
		const plan = pendingOf(run);
		const before = sha256(run.record);
		const counts: number[] = [];
		try {
			expect(() =>
				writeNativePreparation(run.record, plan.count, (working) => {
					counts.push(Number(working.prepare('SELECT COUNT(*) AS n FROM domain_events').get()?.n));
					return { pending: plan.pending };
				})
			).toThrow(new Error(NO_WITNESS));
		} finally {
			plan.close();
		}
		// The four events were there for the second reading, and are gone with the reservation.
		expect(counts).toEqual([plan.count, plan.count + 4]);
		expect(eventsIn(run.record)).toBe(plan.count);
		expect(sha256(run.record)).toBe(before);
	});

	/**
	 * Let another program act between the writer’s commit and the runner’s last reading. The runner holds the sealed record until its
	 * writer has closed, so the moment is the first question asked of the sealed file after that.
	 */
	function betweenCommitAndReading(run: Continued, act: () => void): void {
		const open = persistenceApi.createSqliteDriver;
		let committed = false;
		let acted = 0;
		const writer = vi.spyOn(persistenceApi, 'createSqliteDriver').mockImplementation((filename, options) => {
			const driver = open(filename, options);
			if (filename !== run.record || !options?.openExisting) return driver;
			return {
				...driver,
				close: () => {
					driver.close();
					committed = true;
				}
			};
		});
		const lstat = fs.lstatSync;
		const reading = vi.spyOn(fs, 'lstatSync').mockImplementation(((path: fs.PathLike, options?: fs.StatSyncOptions) => {
			if (committed && acted === 0 && path === run.sealed) {
				acted += 1;
				act();
			}
			return lstat(path, options);
		}) as typeof fs.lstatSync);
		syncBuiltinESMExports();
		try {
			expect(() => prepareContinuedRunForLaunch(run.current)).toThrow(new Error(NO_WITNESS));
		} finally {
			writer.mockRestore();
			reading.mockRestore();
			syncBuiltinESMExports();
		}
		expect(acted).toBe(1);
	}

	it('L17c-7: a preparation undone before its last reading is not launched', () => {
		const run = continuedFrom('nothing ready');
		betweenCommitAndReading(run, () => copyFileSync(run.sealed, run.record));
	});

	const LAST_SEALED = '(SELECT event_id FROM sealed_last)';
	/** The same change in the sealed record and in the working one, whose newer events are not touched. */
	function changeBoth(run: Continued, ...statements: readonly string[]): void {
		const last = withStore(run.sealed, (db) => db.prepare('SELECT event_id FROM domain_events ORDER BY global_sequence DESC LIMIT 1').get());
		for (const file of [run.sealed, run.record])
			for (const statement of statements) change(file, statement.replace(LAST_SEALED, `'${String(last?.event_id)}'`));
	}

	it.each<[string, (run: Continued) => void]>([
		[
			'L17c-7: a record with fewer inherited events than the writer saw is not launched',
			(run) => changeBoth(run, 'DELETE FROM domain_events WHERE global_sequence = 1')
		],
		[
			'L17c-7: a record that ends its inherited events elsewhere than the writer saw is not launched',
			(run) => changeBoth(run, `UPDATE domain_events SET event_id = 'evt_other_last' WHERE event_id = ${LAST_SEALED}`)
		],
		[
			'L17c-7: a Historian at another revision than the writer saw is not launched',
			(run) => {
				// The Historian’s whole history one revision later, in both records and in the preparation’s own edit.
				const { eventId } = laterEvent(run, 'AssurancePolicyEdited');
				// Through negative numbers, so that no row meets its neighbour’s old revision on the way.
				changeBoth(
					run,
					`UPDATE domain_events SET aggregate_revision = -aggregate_revision - 1 WHERE aggregate_id = '${HISTORIAN}'`,
					`UPDATE domain_events SET aggregate_revision = -aggregate_revision WHERE aggregate_id = '${HISTORIAN}'`,
					`UPDATE professional_work_object_versions SET revision = -revision - 1 WHERE id = '${HISTORIAN}'`,
					`UPDATE professional_work_object_versions SET revision = -revision WHERE id = '${HISTORIAN}'`,
					`UPDATE professional_work_objects SET revision = revision + 1 WHERE id = '${HISTORIAN}'`
				);
				change(
					run.record,
					"UPDATE domain_events SET payload = json_set(payload, '$.aggregateRevision', aggregate_revision) WHERE event_id = ?",
					eventId
				);
			}
		]
	])('%s', (_title, act) => {
		const run = continuedFrom('nothing ready');
		betweenCommitAndReading(run, () => {
			act(run);
			// What the runner now reads agrees with itself, and with a preparation: only the writer’s witness differs.
			// The scope is the writer’s: it holds the digest the receipt names, whatever the sealed record holds now.
			const scope = String(laterEvents(run).at(-1)?.correlationId).slice('phase7-n7:'.length);
			withStore(run.sealed, (sealed) =>
				withStore(run.record, (db) => {
					const working = db as unknown as NativePreparationReader;
					expect(inspectNativePreparation(sealed, working, verifyWritableEventPrefix(sealed, working), scope)).toHaveProperty('ready');
				})
			);
		});
	});
});
