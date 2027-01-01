import type { DomainEvent } from '@janumipwb/rph-contracts';
import type {
	CommandReceiptRecord,
	CommitInput,
	CommitResult,
	OutboxRecord,
	StorageAdapter,
	StoreDurability,
	StoredObject
} from '@janumipwb/rph-ports';
import { planMigration, SCHEMA_SQL, SCHEMA_VERSION } from './schema.js';
import { createSqliteDriver, type SqlDriver, type SqlStatement } from './sql-driver.js';

interface ReceiptRow {
	command_id: string;
	idempotency_key: string;
	command_type: string;
	target_aggregate_id: string;
	status: string;
	produced_event_ids: string;
	result_hash: string | null;
	/** v2. NULL on rows written before the migration — "not recorded", never "different" (REG-F-012). */
	payload_hash: string | null;
}
interface ObjectRow {
	object_type: string;
	revision: number;
	semantic_version: number;
	state: string;
}
interface EventPayloadRow {
	payload: string;
}
interface RecordedEventRow extends EventPayloadRow {
	global_sequence: number;
}
interface OutboxRow {
	outbox_id: string;
	payload: string;
}

/**
 * What the connection actually holds, from SQLite's own answer (`PRAGMA database_list`). Only the `main` database
 * decides it: SQLite also lists `temp` (always an empty filename) and anything ATTACHed, and a rule over every row
 * would answer for the wrong database. An empty filename is `:memory:` or an anonymous temporary database — gone
 * with the process. No `main` row at all is a connection this code does not understand, so it says `UNKNOWN`.
 */
function openedDurability(db: SqlDriver): StoreDurability {
	const rows = db.prepare('PRAGMA database_list').all() as { name?: string; file?: string }[];
	const main = rows.find((r) => r.name === 'main');
	if (main === undefined) return 'UNKNOWN';
	return main.file ? 'DURABLE' : 'NOT_DURABLE';
}

/** The same value, which nobody can change any more, nor anything in it, however deep. */
function frozen<T>(value: T): T {
	const held: unknown[] = [value];
	for (const one of held)
		if (typeof one === 'object' && one !== null) {
			for (const inner of Object.values(one)) held.push(inner);
			Object.freeze(one);
		}
	return value;
}

/**
 * The better-sqlite3-shaped StorageAdapter, backed by a SqlDriver (bun:sqlite in dev/test). Every write goes
 * through `commit`, which runs the whole thing in one transaction — the single-authority guarantee is that
 * the application command bus is the only caller. Timestamps come through the injected `now` port so the
 * store stays deterministic under test.
 */
export class SqliteStorageAdapter implements StorageAdapter {
	private readonly db: SqlDriver;
	private readonly now: () => string;
	/** Every committed event read so far, in the order of recording, and the place of the last. */
	private kept: { readonly events: readonly DomainEvent[]; readonly sequence: number } = { events: [], sequence: 0 };
	private objectById: SqlStatement | undefined;
	readonly durability: StoreDurability;

	constructor(opts: { driver?: SqlDriver; filename?: string; now?: () => string } = {}) {
		this.db = opts.driver ?? createSqliteDriver(opts.filename);
		this.now = opts.now ?? (() => new Date().toISOString());
		// ⭐ FROM THE CONNECTION THAT WAS OPENED, NOT FROM THE ARGUMENTS (`REG-D-072` D5). A driver can be injected
		// with no `filename` in sight, so the constructor's arguments cannot say what was opened; SQLite can.
		// Read once, here, because the driver refuses every statement after `close()`.
		this.durability = openedDurability(this.db);
		// ORDER MATTERS, and it is the one thing a migration ladder can get subtly wrong. `SCHEMA_SQL` is all
		// `CREATE … IF NOT EXISTS`, so running it ERASES the difference between a brand-new file and a store that
		// predates versioning — both then have every table, and both report `user_version = 0`. The distinction is
		// captured HERE, before that happens, and it decides whether the ladder runs at all.
		const preExisting = this.hasExistingSchema();
		this.db.exec(SCHEMA_SQL);
		this.enforceSchemaVersion(preExisting);
	}

	/** Did this database already carry the RPH schema before `SCHEMA_SQL` ran? (See the constructor.) */
	private hasExistingSchema(): boolean {
		const row = this.db
			.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='command_receipts'")
			.get() as { name?: string } | undefined;
		return row?.name === 'command_receipts';
	}

	/**
	 * W2-INC-1 (WP-2-001) migration baseline, given the forward ladder in `schema.ts` (REG-F-012, v2). Read the
	 * DB's `PRAGMA user_version`:
	 *   - equal to `SCHEMA_VERSION` → open normally;
	 *   - GREATER than `SCHEMA_VERSION` → fail closed: an older engine SHALL NOT read/write a store written by a
	 *     newer one (silent misread of an unknown schema is exactly what the version guard exists to prevent);
	 *   - 0 with NO pre-existing schema → a fresh store that `SCHEMA_SQL` just created at the current shape:
	 *     nothing to migrate, stamp it;
	 *   - 0 WITH a pre-existing schema → a store that predates versioning, and therefore has the v1 shape:
	 *     migrate it from 1 like any other old store. Stamping it without migrating — which is what the
	 *     pre-ladder code did, correctly, while `SCHEMA_VERSION` was 1 — would now mark a v1 store as v2 and
	 *     leave the engine reading a column that is not there;
	 *   - otherwise below `SCHEMA_VERSION` → run the registered forward migrations, then stamp. A GAP in the
	 *     ladder throws (see `planMigration`) rather than skipping a step.
	 *
	 * The whole ladder + stamp runs in ONE transaction, so a store is never left half-migrated: either it comes
	 * up at `SCHEMA_VERSION` with every column, or it is untouched and the next open retries.
	 */
	private enforceSchemaVersion(preExisting: boolean): void {
		const row = this.db.prepare('PRAGMA user_version').get() as
			{ user_version?: number } | undefined;
		const current = row?.user_version ?? 0;
		if (current === SCHEMA_VERSION) return;
		if (current > SCHEMA_VERSION) {
			throw new Error(
				`RPH persistence: database schema version ${current} is newer than this build's ${SCHEMA_VERSION}. ` +
					'Refusing to open — an engine must not read a store written by a newer schema. Align the engine ' +
					'build with the store.'
			);
		}
		// A pre-versioning store (user_version 0 with tables already present) IS a v1 store; a genuinely fresh one
		// was just created at the current shape and needs no step.
		let from = current;
		if (current === 0) from = preExisting ? 1 : SCHEMA_VERSION;
		const steps = planMigration(from, SCHEMA_VERSION);
		this.db.transaction(() => {
			for (const step of steps) this.db.exec(step);
			this.db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
		});
	}

	/** Run `fn` in one transaction (nestable via savepoints), so a batch of commits is all-or-nothing. */
	transaction<T>(fn: () => T): T {
		return this.db.transaction(fn);
	}

	/** Run `fn` against one snapshot, taking no write lock (the fork's capture). */
	readTransaction<T>(fn: () => T): T {
		return this.db.readTransaction(fn);
	}

	/** The commit-ordered position: `global_sequence` is `INTEGER PRIMARY KEY AUTOINCREMENT` under one writer. */
	highWaterMark(): number {
		const row = this.db
			.prepare('SELECT COALESCE(MAX(global_sequence), 0) AS mark FROM domain_events')
			.get() as { mark: number };
		return row.mark;
	}

	eventsAfter(mark: number): DomainEvent[] {
		const rows = this.db
			.prepare(
				'SELECT payload FROM domain_events WHERE global_sequence > ? ORDER BY global_sequence ASC'
			)
			.all(mark) as EventPayloadRow[];
		return rows.map((r) => JSON.parse(r.payload) as DomainEvent);
	}

	getReceipt(idempotencyKey: string): CommandReceiptRecord | undefined {
		const row = this.db
			.prepare('SELECT * FROM command_receipts WHERE idempotency_key = ?')
			.get(idempotencyKey) as ReceiptRow | undefined;
		if (!row) return undefined;
		return {
			commandId: row.command_id,
			idempotencyKey: row.idempotency_key,
			commandType: row.command_type,
			targetAggregateId: row.target_aggregate_id,
			status: row.status,
			producedEventIds: JSON.parse(row.produced_event_ids) as string[],
			...(row.result_hash ? { resultHash: row.result_hash } : {}),
			...(row.payload_hash ? { payloadHash: row.payload_hash } : {})
		};
	}

	loadObject(id: string): StoredObject | undefined {
		// ⭐ L17c-16 (D114) — compiled once: one load of a long run's page loads thousands of objects.
		this.objectById ??= this.db.prepare(
			'SELECT object_type, revision, semantic_version, state FROM professional_work_objects WHERE id = ?'
		);
		const row = this.objectById.get(id) as ObjectRow | undefined;
		if (!row) return undefined;
		return {
			objectType: row.object_type,
			revision: row.revision,
			semanticVersion: row.semantic_version,
			state: JSON.parse(row.state)
		};
	}

	commit(input: CommitInput): CommitResult {
		return this.db.transaction<CommitResult>(() => {
			const existing = this.db
				.prepare('SELECT revision FROM professional_work_objects WHERE id = ?')
				.get(input.aggregateId) as { revision: number } | undefined;
			const actualRevision = existing?.revision;

			// Optimistic concurrency: undefined expectedRevision means "must not yet exist".
			if (input.expectedRevision === undefined) {
				if (existing) return { ok: false, reason: 'REVISION_CONFLICT', actualRevision };
			} else if (actualRevision !== input.expectedRevision) {
				return { ok: false, reason: 'REVISION_CONFLICT', actualRevision };
			}

			const now = this.now();
			const stateJson = JSON.stringify(input.currentState);

			if (existing) {
				this.db
					.prepare(
						'UPDATE professional_work_objects SET revision=?, semantic_version=?, state=?, updated_at=?, object_type=?, aggregate_type=? WHERE id=? AND revision=?'
					)
					.run(
						input.newRevision,
						input.newSemanticVersion,
						stateJson,
						now,
						input.objectType,
						input.aggregateType,
						input.aggregateId,
						input.expectedRevision
					);
			} else {
				this.db
					.prepare(
						'INSERT INTO professional_work_objects(id, object_type, aggregate_type, revision, semantic_version, state, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?)'
					)
					.run(
						input.aggregateId,
						input.objectType,
						input.aggregateType,
						input.newRevision,
						input.newSemanticVersion,
						stateJson,
						now,
						now
					);
			}

			this.db
				.prepare(
					'INSERT INTO professional_work_object_versions(id, revision, semantic_version, state, recorded_at) VALUES(?,?,?,?,?)'
				)
				.run(input.aggregateId, input.newRevision, input.newSemanticVersion, stateJson, now);

			const insEvent = this.db.prepare(
				'INSERT INTO domain_events(event_id,event_type,aggregate_type,aggregate_id,aggregate_revision,correlation_id,causation_id,command_id,occurred_at,recorded_at,payload) VALUES(?,?,?,?,?,?,?,?,?,?,?)'
			);
			const insOutbox = this.db.prepare(
				'INSERT INTO outbox_messages(outbox_id,event_id,global_sequence,status,payload,created_at) VALUES(?,?,?,?,?,?)'
			);
			for (const e of input.events) {
				const info = insEvent.run(
					e.eventId,
					e.eventType,
					e.aggregateType,
					e.aggregateId,
					e.aggregateRevision,
					e.correlationId,
					e.causationId ?? null,
					e.commandId ?? null,
					e.occurredAt,
					e.recordedAt,
					JSON.stringify(e)
				);
				insOutbox.run(
					`obx_${e.eventId}`,
					e.eventId,
					Number(info.lastInsertRowid),
					'PENDING',
					JSON.stringify(e),
					now
				);
			}

			this.db
				.prepare(
					'INSERT INTO command_receipts(idempotency_key,command_id,command_type,target_aggregate_id,status,produced_event_ids,result_hash,created_at,payload_hash) VALUES(?,?,?,?,?,?,?,?,?)'
				)
				.run(
					input.receipt.idempotencyKey,
					input.receipt.commandId,
					input.receipt.commandType,
					input.receipt.targetAggregateId,
					input.receipt.status,
					JSON.stringify(input.receipt.producedEventIds),
					input.receipt.resultHash ?? null,
					now,
					input.receipt.payloadHash ?? null
				);

			return { ok: true };
		});
	}

	readAggregateEvents(aggregateType: string, aggregateId: string): DomainEvent[] {
		const rows = this.db
			.prepare(
				'SELECT payload FROM domain_events WHERE aggregate_type=? AND aggregate_id=? ORDER BY aggregate_revision ASC'
			)
			.all(aggregateType, aggregateId) as EventPayloadRow[];
		return rows.map((r) => JSON.parse(r.payload) as DomainEvent);
	}

	/**
	 * Every recorded event, in the order of recording. ⭐ `JAN-EXEC` Phase 7, package L17c-16 — design D114 (`REG-F-774`) — a committed event does not change
	 * (`PER-1`), so those that were read are kept, and a later call reads only what came after them. ⛔ An event read inside a transaction can still be taken
	 * away with it, so none is kept there. Each caller gets a list of its own; the events in it are shared, and nobody can change them.
	 */
	readAllEvents(): DomainEvent[] {
		const rows = this.db
			.prepare(
				'SELECT global_sequence, payload FROM domain_events WHERE global_sequence > ? ORDER BY global_sequence ASC'
			)
			.all(this.kept.sequence) as RecordedEventRow[];
		const events = [...this.kept.events, ...rows.map((r) => frozen(JSON.parse(r.payload) as DomainEvent))];
		const last = rows.at(-1);
		if (last && !this.db.inTransaction()) this.kept = { events: [...events], sequence: last.global_sequence };
		return events;
	}

	readPendingOutbox(): OutboxRecord[] {
		const rows = this.db
			.prepare(
				"SELECT outbox_id, payload FROM outbox_messages WHERE status='PENDING' ORDER BY global_sequence ASC"
			)
			.all() as OutboxRow[];
		return rows.map((r) => ({
			outboxId: r.outbox_id,
			event: JSON.parse(r.payload) as DomainEvent
		}));
	}

	markOutboxPublished(outboxIds: readonly string[]): void {
		if (outboxIds.length === 0) return;
		const now = this.now();
		const stmt = this.db.prepare(
			"UPDATE outbox_messages SET status='PUBLISHED', published_at=? WHERE outbox_id=?"
		);
		this.db.transaction(() => {
			for (const id of outboxIds) stmt.run(now, id);
		});
	}

	close(): void {
		this.db.close();
	}
}
