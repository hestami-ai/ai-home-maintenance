// ⭐ `JAN-EXEC` Phase 7, P7-2 D9 (DESIGN-the-live-end-to-end-run.md §6) — THE RUN REPORT'S COMMAND LINE: the archived stores,
// opened READ-ONLY, and the lane's own files, into `lane/report/`.
//
//   bun scripts/phase7/run-report.ts <RUN>
//
// <RUN> is the run folder (`JPWB_LIVE_RUN_DIR`), or its after-teardown copy `<RUN>-final` (`finalize-run.ts`). It reads:
//   · the two stores of `lane/archive/06-final` — or, when the run ended before its sign-offs, of the last archive present
//     — with bun:sqlite opened `readonly`. ⛔ Never through the persistence package: its driver sets WAL and runs DDL on
//     open (`sql-driver.ts`, `sqlite-storage-adapter.ts`), and would write into the archive it was asked to read;
//   · `lane/run.json`, `lane/boot.json`, `lane/posts.jsonl` and `lane/actions/*.json`, and each archive's workspace tree
//     (`workspaceTreeSha256`), capture folders, and what its `checks.json` records of the run's process-output.
//   · for a continuation, its verified immutable 00-inherited boundary and the predecessor's separate lane provenance.
// It writes `report.json`, `report.md`, `command-manifest.json` and `command-manifest.excluded.json`, each once.
// `run-report-core.ts` decides everything; this reads and writes.
//
// ⛔ AN ARCHIVED STORE IN WAL MODE IS REFUSED, NEVER OPENED. A read-only open of a WAL-mode file can create its `-shm` and
// `-wal` beside it — a write into the archive. The lane converts each backup to a rollback journal so that a read-only
// open writes nothing (design D6), and the file's own header says which it is: bytes 18 and 19, 1 for a rollback
// journal and 2 for WAL.
// ⛔ THE OUTPUT IS SCANNED BEFORE A BYTE IS WRITTEN (`REG-F-536`): a hit for the account name or an absolute path writes
// nothing, and names each hit's place. ⛔ And with no account name to scan for, nothing is written either (`REG-F-545`):
// a scan for no name finds none, and its "no hit" would read as a pass.
// ⛔ AN ARCHIVE THAT DOES NOT VOUCH FOR EACH OF ITS RECORDS IS NOT READ (`archived-record.ts`; design D79, amended 2027-01-01): the refusal names the
// archive and the first such record.
//
// ⚠ RUNS UNDER BUN ONLY: bun:sqlite does not exist under Node, and better-sqlite3 does not load under bun
// (`scripts/tracker/bun-sqlite.d.ts`). Its tests spawn it, as the tracker's do. Exit 0 written; 1 refused by the scan;
// 2 refused before anything was written.
import { Database } from 'bun:sqlite';
import { UndertakingSchema, type DomainEvent } from '@janumipwb/rph-contracts';
import { STANDALONE_SPONSOR_ACTOR } from '../../apps/rph-demo/src/lib/standalone-sponsor-actor.js';
import { createHash } from 'node:crypto';
import {
	closeSync,
	existsSync,
	lstatSync,
	mkdirSync,
	openSync,
	readdirSync,
	readFileSync,
	readSync,
	realpathSync,
	statSync,
	writeFileSync
} from 'node:fs';
import { basename, join, resolve } from 'node:path';
import {
	EARLIER_ATTEMPT_READ_SCHEMA,
	earlierAttemptReadNameOf,
	replacedLineOf,
	type EarlierAttemptRead
} from '../../apps/rph-demo/src/lib/server/execution/earlier-attempt-record.js';
import { accountNames, noAccountName, scanText, type ScanHit } from './archive-scan.js';
import { archivedEvent, archivedState, type EventRow, type ObjectRow } from './archived-record.js';
import {
	INHERITED_ARCHIVE,
	locationWithin,
	readContinuationReceipt,
	verifyInheritedBoundary
} from './continuation-receipt.js';
import { workspaceTreeSha256 } from './node-tests.js';
import {
	confirmedNativePersonBaselineVerifier,
	nativePersonBaselineVerifier,
	type TrustedPersonDecisionReport
} from './person-decision-reader.js';
import {
	ANSWER_UNLISTED_SENTENCE,
	buildRunReport,
	contentVerdict,
	declaredWorkShown,
	FINAL_ARCHIVE,
	rec,
	renderMarkdown,
	str,
	wasContinued,
	type ActionRecord,
	type ArchiveFacts,
	type EarlierAttemptReadReceipt,
	type LaneRows,
	type PostLine,
	type PredecessorReport,
	type RetainedSessionOwner,
	type StoredContent,
	type StoredEvent,
	type StoredObject,
	type StoreRows
} from './run-report-core.js';

export const RECORD_STORE = 'demo.sqlite';
export const CONTENT_STORE = 'demo.sqlite.content.sqlite';
/** What the report writes into `lane/report/`, each once. */
export const REPORT_FILES = [
	'report.json',
	'report.md',
	'command-manifest.json',
	'command-manifest.excluded.json'
] as const;

const isDirectory = (path: string): boolean => existsSync(path) && statSync(path).isDirectory();

/**
 * ⭐ Why `file` may not be opened read-only as an archived store, or undefined: it must be a SQLite database whose header
 * declares a ROLLBACK journal, with no journal and no WAL file beside it.
 */
export function archivedStoreProblem(file: string): string | undefined {
	const header = Buffer.alloc(100);
	const fd = openSync(file, 'r');
	try {
		readSync(fd, header, 0, header.length, 0);
	} finally {
		closeSync(fd);
	}
	if (header.subarray(0, 16).toString('latin1') !== 'SQLite format 3\u0000') return 'is not a SQLite database';
	if (header[18] !== 1 || header[19] !== 1)
		return (
			'is in WAL mode, and a read-only open of it could write its -shm and -wal beside it in the archive: the lane ' +
			'converts each backup to a rollback journal before anything reads it (design D6)'
		);
	for (const suffix of ['-journal', '-wal'])
		if (existsSync(`${file}${suffix}`))
			return `has a ${suffix} file beside it: it was not archived as the lane archives a store, closed and converted`;
	return undefined;
}

interface ContentRow {
	readonly storageKey: string;
	readonly contentHash: string;
	readonly byteSize: number;
	readonly purged: number;
	readonly bytes: string | null;
}

interface ArtifactBindingRow {
	readonly name: string;
	readonly storageKey: string;
}

/** Validate the writer's metadata before joining it. The private asking text is never copied out of the body. */
function readReceiptBody(bytes: string): Omit<EarlierAttemptRead, 'asked'> | undefined {
	let decoded: unknown;
	try {
		decoded = JSON.parse(bytes);
	} catch {
		return undefined;
	}
	if (typeof decoded !== 'object' || decoded === null || Array.isArray(decoded)) return undefined;
	const { schema, attemptKey, ordinal, try: tryNumber, readerUnitId, unitId, part, parts, outcome, sha256, chars } =
		decoded as Record<string, unknown>;
	if (
		schema !== EARLIER_ATTEMPT_READ_SCHEMA ||
		typeof attemptKey !== 'string' ||
		typeof readerUnitId !== 'string' ||
		typeof unitId !== 'string' ||
		typeof ordinal !== 'number' || !Number.isSafeInteger(ordinal) || ordinal < 1 ||
		typeof tryNumber !== 'number' || !Number.isSafeInteger(tryNumber) || tryNumber < 1 ||
		typeof part !== 'number' || !Number.isFinite(part) ||
		typeof parts !== 'number' || !Number.isSafeInteger(parts) || parts < 0 ||
		(outcome !== 'SERVED' && outcome !== 'OUTSIDE') ||
		typeof sha256 !== 'string' || !/^sha256:[a-f0-9]{64}$/.test(sha256) ||
		typeof chars !== 'number' || !Number.isSafeInteger(chars) || chars < 0
	) return undefined;
	if (outcome === 'SERVED' && (!Number.isSafeInteger(part) || part < 1 || part > parts)) return undefined;
	return { attemptKey, ordinal, try: tryNumber, readerUnitId, unitId, part, parts, outcome, sha256, chars };
}

/** D89 receipts are content-plane bindings of actual attempts, which can exist without a model exchange. */
function readEarlierAttemptReceipts(
	db: Database,
	rows: readonly ContentRow[],
	content: readonly StoredContent[],
	objects: readonly StoredObject[],
	events: readonly StoredEvent[]
): EarlierAttemptReadReceipt[] {
	if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'artifact_name'").get()) return [];
	const names = db.prepare(
		"SELECT name, storage_key AS storageKey FROM artifact_name WHERE instr(name, '/earlier-attempt-read/') > 0"
	).all() as ArtifactBindingRow[];
	if (names.length === 0) return [];

	const bodyByKey = new Map(rows.map((row) => [row.storageKey, row]));
	const contentByKey = new Map(content.map((row) => [row.storageKey, row]));
	const objectsById = new Map(objects.map((object) => [object.id, object]));
	// The existing lineage reader uses the persisted PWUs and executor exchange identities.
	const lineageRows = {
		objects: new Map(objects.map((object) => [object.id, { type: object.objectType, state: object.state }])),
		events: []
	};
	const startsByReaderAndStep = new Map<string, StoredEvent[]>();
	for (const event of events) {
		const step = event.payload.stepId;
		if (event.eventType !== 'ExecutionStepStarted' || event.aggregateType !== 'EXECUTION_PLAN' || typeof step !== 'string') continue;
		const plan = objectsById.get(event.aggregateId);
		if (plan?.objectType !== 'EXECUTION_PLAN' || typeof plan.state.workUnitId !== 'string') continue;
		const key = JSON.stringify([plan.state.workUnitId, step]);
		const starts = startsByReaderAndStep.get(key);
		if (starts === undefined) startsByReaderAndStep.set(key, [event]);
		else starts.push(event);
	}
	const receipts = new Map<string, { sequence: number; receipt: EarlierAttemptReadReceipt } | null>();
	for (const { name, storageKey } of names) {
		const body = bodyByKey.get(storageKey);
		if (typeof body?.bytes !== 'string' || !Number.isSafeInteger(body.byteSize)) continue;
		if (contentVerdict({
			status: 'STORED', storageKey, contentHash: body.contentHash, byteSize: body.byteSize
		}, contentByKey) !== 'VERIFIED') continue;

		const read = readReceiptBody(body.bytes);
		if (read === undefined) continue;
		// The SQLite writer's retained key and the canonical name must agree on the tenant, attempt and ordinal.
		const suffix = '/RETAINED_BY_PARTICIPATION/' + body.contentHash.slice('sha256:'.length);
		if (!storageKey.endsWith(suffix)) continue;
		const tenant = storageKey.slice(0, -suffix.length);
		if (tenant === '' || name !== earlierAttemptReadNameOf(tenant, read.attemptKey, read.ordinal)) continue;

		const reader = objectsById.get(read.readerUnitId);
		if (
			reader?.objectType !== 'PROFESSIONAL_WORK_UNIT' || typeof reader.state.undertakingId !== 'string' ||
			reader.state.undertakingId === ''
		) continue;
		const attempt = /^(.*)#([1-9][0-9]*)$/.exec(read.attemptKey);
		if (!attempt?.[1]) continue;
		const starts = startsByReaderAndStep.get(JSON.stringify([reader.id, attempt[1]]));
		if (starts === undefined) continue;
		const opened = starts[Number(attempt[2]) - 1];
		if (opened === undefined || starts.some((event) => event.aggregateId !== opened.aggregateId)) continue;

		const line = replacedLineOf(lineageRows, reader.id);
		if (line.length === 0 || line.some(
			({ unitId }) => objectsById.get(unitId)?.state.undertakingId !== reader.state.undertakingId
		)) continue;
		const predecessor = line.find(({ unitId }) => unitId === read.unitId);
		if (read.outcome === 'SERVED' && predecessor?.hasRecord !== true) continue;

		const receipt: EarlierAttemptReadReceipt = {
			attemptKey: read.attemptKey,
			ordinal: read.ordinal,
			try: read.try,
			readerUnitId: reader.id,
			unitId: predecessor?.unitId ?? null,
			part: read.part,
			parts: read.parts,
			outcome: read.outcome,
			sha256: read.sha256,
			chars: read.chars
		};
		// A duplicate reader, attempt and ordinal across binding namespaces is ambiguous.
		const key = JSON.stringify([receipt.readerUnitId, receipt.attemptKey, receipt.ordinal]);
		receipts.set(key, receipts.has(key) ? null : { sequence: opened.sequence, receipt });
	}
	return [...receipts.values()]
		.filter((row) => row !== null)
		.sort((a, b) => a.sequence - b.sequence || a.receipt.ordinal - b.receipt.ordinal)
		.map(({ receipt }) => receipt);
}

/** Keep only the actor fields needed for a governed event readback. A blank ID names no actor, and a blank session none. */
function archivedActor({ actorId, actorType, executionInstanceId = '' }: DomainEvent['actor']): StoredEvent['actor'] {
	if (actorId.trim() === '') return undefined;
	return { actorId, actorType, ...(executionInstanceId.trim() === '' ? {} : { executionInstanceId }) };
}

/**
 * The rows of both archived stores, each opened read-only and closed. ⛔ Content bytes are hashed here and never kept; ⭐ P5
 * package B's check (finding 2) — and a declared review's prompt is read here for what it showed of its work
 * (`declaredWorkShown`): the host's lines declaring a cut of it and the units its work holds, never the work itself.
 * ⭐ `JAN-EXEC` Phase 7, package L17c-7 (D79, amended 2027-01-01) — EACH RECORD IS ONE THAT THE ARCHIVE VOUCHES FOR, or nothing is read and the first that is
 * not is named. A report that read the rest had to ask of each of its lines what it may still credit.
 */
export function readStores(archive: string, includeContent = true): StoreRows {
	const record = new Database(join(archive, RECORD_STORE), { readonly: true });
	let objects: StoredObject[];
	let events: StoredEvent[];
	const notVouchedFor = (which: string): Error => new Error(`the archive ${basename(archive)} does not vouch for ${which}`);
	try {
		objects = (
			record
				.prepare(
					'SELECT o.id AS id, o.object_type AS objectType, o.semantic_version AS semanticVersion, o.state AS state, ' +
						'f.first AS firstSequence FROM professional_work_objects o LEFT JOIN (SELECT aggregate_id, MIN(global_sequence) AS first ' +
						'FROM domain_events GROUP BY aggregate_id) f ON f.aggregate_id = o.id'
				)
				.all() as (ObjectRow & { readonly firstSequence: number | null })[]
		).map((r) => {
			const state = archivedState(r);
			if (state === undefined) throw notVouchedFor(`object ${r.id}`);
			return { id: r.id, objectType: r.objectType, state, firstSequence: r.firstSequence ?? Number.MAX_SAFE_INTEGER };
		});
		// The payload column holds the whole envelope. Preserve the integer columns' exact decimal forms for hashing.
		events = (
			record.prepare(
				'SELECT *, CAST(global_sequence AS TEXT) AS exact_sequence, ' +
					'CAST(aggregate_revision AS TEXT) AS exact_revision FROM domain_events ORDER BY global_sequence'
			).all() as (EventRow & { readonly global_sequence: number })[]
		).map((r) => {
			const e = archivedEvent(r);
			if (e === undefined) throw notVouchedFor(`event ${r.global_sequence} of its log`);
			const actor = archivedActor(e.actor);
			return {
				sequence: r.global_sequence,
				eventId: r.event_id,
				...(actor ? { actor } : {}),
				// Preserve canonical row identity for the inherited-prefix check without exposing the envelope.
				archiveRowSha256: createHash('sha256').update(JSON.stringify(r)).digest('hex'),
				eventType: str(e.eventType),
				aggregateType: str(e.aggregateType),
				aggregateId: str(e.aggregateId),
				commandId: typeof e.commandId === 'string' ? e.commandId : null,
				// ⭐ P7-6 B7 — a floor run's token, on its assessments' events: the pairing's key (`REG-F-433`).
				correlationId: typeof e.correlationId === 'string' ? e.correlationId : null,
				payload: rec(e.payload)
			};
		});
	} finally {
		record.close();
	}
	const contentFile = join(archive, CONTENT_STORE);
	let content: StoredContent[] | null = null;
	let earlierAttemptReads: EarlierAttemptReadReceipt[] = [];
	if (includeContent && existsSync(contentFile)) {
		const store = new Database(contentFile, { readonly: true });
		try {
			const rows = (
				store
					.prepare(
						'SELECT storage_key AS storageKey, content_hash AS contentHash, byte_size AS byteSize, purged, bytes ' +
							'FROM artifact_content'
					)
					.all() as ContentRow[]
			);
			content = rows.map((r) => ({
				storageKey: r.storageKey,
				contentHash: r.contentHash,
				byteSize: r.byteSize,
				purged: r.purged === 1,
				actualHash: r.bytes === null ? null : `sha256:${createHash('sha256').update(r.bytes, 'utf8').digest('hex')}`,
				actualSize: r.bytes === null ? null : Buffer.byteLength(r.bytes, 'utf8'),
				// ⭐⭐ Package L5 — design D57 — and its length in characters, a JavaScript string's: the unit of D52's bounds.
				actualChars: r.bytes === null ? null : r.bytes.length,
				declaredWork: r.bytes === null ? null : declaredWorkShown(r.bytes),
				// ⭐⭐ Package L9 — design D64 (`REG-D-153`) — and whether it lists none of its answer's statements.
				holdsAnswerUnlisted: r.bytes === null ? null : r.bytes.includes(ANSWER_UNLISTED_SENTENCE)
			}));
			earlierAttemptReads = readEarlierAttemptReceipts(store, rows, content, objects, events);
		} finally {
			store.close();
		}
	}
	return { objects, events, content, ...(earlierAttemptReads.length === 0 ? {} : { earlierAttemptReads }) };
}

/** A lane file, parsed — or undefined when absent, with a problem pushed when it is present and unreadable. */
function readJson(file: string, name: string, problems: string[]): unknown {
	if (!existsSync(file)) return undefined;
	try {
		return JSON.parse(readFileSync(file, 'utf8')) as unknown;
	} catch (e) {
		problems.push(`${name} is not readable JSON: ${(e as Error).name}`);
		return undefined;
	}
}

/**
 * The folder names under an archive's `process-output/captures/`: none when its `process-output/` holds no `captures/`,
 * and null when it holds no `process-output/`.
 */
function captureFolders(captures: string, output: string): string[] | null {
	if (isDirectory(captures))
		return readdirSync(captures)
			.filter((c) => isDirectory(join(captures, c)))
			.sort((a, b) => Number(a > b) - Number(a < b));
	return isDirectory(output) ? [] : null;
}

/** The directory names held by a lane's archive root. */
function archiveNames(archiveDir: string): string[] {
	return (isDirectory(archiveDir) ? readdirSync(archiveDir) : [])
		.filter((name) => isDirectory(join(archiveDir, name)))
		.sort((a, b) => Number(a > b) - Number(a < b));
}

/**
 * Row 26 draft: retained session owners in the selected archive, from directory entries alone. No session file is
 * opened, hashed or parsed. A helper's earlier-press subfolder is retained material of the same round owner (D85),
 * not evidence that its conversation was continued. Links are not followed and filenames are never published.
 */
function retainedSessionOwnersIn(archive: string): RetainedSessionOwner[] {
	const entriesIn = (folder: string): import('node:fs').Dirent[] => {
		try {
			if (!lstatSync(folder).isDirectory()) return [];
			return readdirSync(folder, { withFileTypes: true });
		} catch (e) {
			if ((e as { readonly code?: unknown }).code === 'ENOENT') return [];
			throw new Error('the selected archive’s retained session inventory cannot be listed');
		}
	};
	const holdsSession = (folder: string): boolean => {
		const entries = entriesIn(folder);
		return entries.some((entry) => entry.isFile() && entry.name.endsWith('.jsonl')) ||
			entries.some((entry) => entry.isDirectory() && holdsSession(join(folder, entry.name)));
	};
	const root = join(archive, 'sessions');
	// Checking this level too keeps a sessions-root link out of the inventory.
	if (!entriesIn(archive).some((entry) => entry.name === 'sessions' && entry.isDirectory())) return [];
	const roles = ['executor', 'hypothesizer', 'unsticking'] as const;
	return roles.flatMap((role) => entriesIn(join(root, role))
		.filter((entry) => entry.isDirectory())
		.sort((a, b) => Number(a.name > b.name) - Number(a.name < b.name))
		.flatMap((entry): RetainedSessionOwner[] => holdsSession(join(root, role, entry.name))
			? [{ role, ownerId: entry.name }]
			: []));
}

/** The lane's own files, and what each archive holds. */
export function readLane(run: string, archiveRead: string): LaneRows {
	const problems: string[] = [];
	const lane = join(run, 'lane');
	let posts: PostLine[] | undefined;
	const postsFile = join(lane, 'posts.jsonl');
	if (existsSync(postsFile)) {
		posts = [];
		let unreadable = 0;
		for (const line of readFileSync(postsFile, 'utf8').split('\n')) {
			if (line.trim() === '') continue;
			try {
				posts.push(JSON.parse(line) as PostLine);
			} catch {
				unreadable += 1;
			}
		}
		if (unreadable > 0) problems.push(`lane/posts.jsonl has ${unreadable} unreadable line(s)`);
	} else problems.push('lane/posts.jsonl is absent: refused POSTs, which leave no event, cannot be counted');
	const actionsDir = join(lane, 'actions');
	const actions: ActionRecord[] = isDirectory(actionsDir)
		? readdirSync(actionsDir)
				.filter((f) => f.endsWith('.json'))
				.sort((a, b) => Number(a > b) - Number(a < b))
				.map((file) => {
					const a = readJson(join(actionsDir, file), `lane/actions/${file}`, problems) as
						| { action?: unknown; envelopeType?: unknown }
						| undefined;
					return {
						file,
						...(typeof a?.action === 'string' ? { action: a.action } : {}),
						envelopeType: typeof a?.envelopeType === 'string' ? a.envelopeType : null
					};
				})
		: [];
	const archiveDir = join(lane, 'archive');
	const archives: ArchiveFacts[] = archiveNames(archiveDir)
		.map((name) => {
			const workspace = join(archiveDir, name, 'workspace');
			const output = join(archiveDir, name, 'process-output');
			const captures = join(output, 'captures');
			// ⭑ What the archiver recorded of the process-output (`run-archive.ts`): absent from the run, or copied. Read loosely —
			// an archive cut short has no checks.json, and its missing folder then stays UNKNOWN, never "none" (K5).
			const checks = readJson(join(archiveDir, name, 'checks.json'), `lane/archive/${name}/checks.json`, problems) as
				| { archived?: { processOutput?: { present?: unknown } }; k5?: { causes?: unknown } }
				| undefined;
			const present = checks?.archived?.processOutput?.present;
			// ⭐ P5 package B (F5) — K5's causes as the archive recorded them, each whether its record left it possible.
			const causes = checks?.k5?.causes;
			return {
				name,
				workspaceTree: isDirectory(workspace) ? workspaceTreeSha256(workspace) : null,
				captures: captureFolders(captures, output),
				processOutputRecorded: typeof present === 'boolean' ? present : null,
				k5Causes: Array.isArray(causes)
					? causes.map((c: { cause?: unknown; possible?: unknown }) => ({ cause: str(c?.cause), possible: c?.possible === true }))
					: null
			};
		});
	return {
		run: readJson(join(lane, 'run.json'), 'lane/run.json', problems),
		boot: readJson(join(lane, 'boot.json'), 'lane/boot.json', problems),
		posts,
		actions,
		archives,
		archiveRead,
		retainedSessions: retainedSessionOwnersIn(join(archiveDir, archiveRead)),
		problems
	};
}

/** The archive the current stores are read from: the final one, else the last current archive with a record store. */
export function archiveToRead(run: string): string | undefined {
	const archiveDir = join(run, 'lane', 'archive');
	if (!isDirectory(archiveDir)) return undefined;
	const withStore = readdirSync(archiveDir)
		.filter((name) => name !== INHERITED_ARCHIVE && existsSync(join(archiveDir, name, RECORD_STORE)))
		.sort((a, b) => Number(a > b) - Number(a < b));
	return withStore.includes(FINAL_ARCHIVE) ? FINAL_ARCHIVE : withStore.at(-1);
}

/**
 * Admit the sealed baseline before reading either report store. Read the predecessor's own boot and end without passing
 * those lane files to the current lane's pause, unit and audit readers.
 */
function readContinuation(run: string, lane: LaneRows): {
	readonly predecessor: PredecessorReport;
	readonly inherited: StoreRows;
	readonly pwaId: string;
	readonly undertakingId: string;
} | undefined {
	const receipt = readContinuationReceipt(run);
	if (receipt === undefined) {
		const boot = lane.boot as { readonly continuation?: unknown } | undefined;
		if (boot?.continuation !== undefined || wasContinued(lane.run) || existsSync(join(run, 'lane', 'archive', INHERITED_ARCHIVE))) {
			throw new Error('the run was continued, and its receipt lane/continues.json is absent, so what it inherited cannot be told from its own work');
		}
		return undefined;
	}
	const boundary = verifyInheritedBoundary(run, receipt);
	const predecessor = receipt.predecessor;
	if (!isDirectory(predecessor.runFolder)) throw new Error('the continuation predecessor lane is absent');
	const source = realpathSync(predecessor.runFolder);
	const destination = realpathSync(run);
	if (locationWithin(source, destination) || locationWithin(destination, source)) {
		throw new Error('the continuation does not name a distinct predecessor lane');
	}
	const predecessorLane = join(predecessor.runFolder, 'lane');
	const archives = join(predecessorLane, 'archive');
	const final = join(archives, FINAL_ARCHIVE);
	const archivesPresent = archiveNames(archives);
	const predecessorFinalFiles = [RECORD_STORE, CONTENT_STORE, 'checks.json'];
	if (!predecessorFinalFiles.every((name) => existsSync(join(final, name)) && statSync(join(final, name)).isFile())) {
		throw new Error('the predecessor lane has no complete lane/archive/06-final');
	}
	const problems: string[] = [];
	const runRecord = readJson(join(predecessorLane, 'run.json'), 'predecessor lane/run.json', problems) as
		| { readonly end?: { readonly reason?: unknown; readonly at?: unknown } }
		| null
		| undefined;
	const bootRecord = readJson(join(predecessorLane, 'boot.json'), 'predecessor lane/boot.json', problems) as
		| { readonly startedAt?: unknown }
		| undefined;
	if (problems.length > 0) throw new Error(problems.join('. '));
	if (runRecord === undefined) throw new Error('the predecessor lane/run.json is absent');
	if (runRecord?.end?.reason !== predecessor.end.reason || runRecord?.end?.at !== predecessor.end.at) {
		throw new Error('the predecessor lane/run.json end does not match the continuation receipt');
	}
	for (const store of [RECORD_STORE, CONTENT_STORE]) {
		const problem = archivedStoreProblem(join(boundary, store));
		if (problem !== undefined) throw new Error('inherited boundary ' + INHERITED_ARCHIVE + '/' + store + ' ' + problem);
	}
	const inherited = readStores(boundary, false);
	const pwa = inherited.objects.find((object) => object.id === receipt.pwaId && object.objectType === 'PROFESSIONAL_WORK_ARCHITECTURE');
	const undertaking = inherited.objects.find((object) => object.id === receipt.undertakingId && object.objectType === 'UNDERTAKING');
	if (pwa === undefined || undertaking?.state.pwaId !== pwa.id) {
		throw new Error('the inherited boundary does not hold the receipt’s PWA and Undertaking');
	}
	const startedAt = bootRecord?.startedAt;
	return {
		predecessor: {
			predecessorId: basename(predecessor.runFolder),
			startedAt: typeof startedAt === 'string' && Number.isFinite(Date.parse(startedAt)) ? startedAt : null,
			endReason: predecessor.end.reason,
			endedAt: predecessor.end.at,
			archiveRead: FINAL_ARCHIVE,
			archivesPresent,
			inheritedBoundary: INHERITED_ARCHIVE
		},
		inherited,
		pwaId: receipt.pwaId,
		undertakingId: receipt.undertakingId
	};
}

/**
 * Returns the exit code: 0 written; 1 the scan refused the output; 2 refused before anything was written. `names` are the
 * account names the output is scanned for (`accountNames`), given so a test can hand it none.
 * The standalone CLI resolves the native sponsor confirmation within a verified continued Undertaking.
 */
export function main(
	argv: readonly string[],
	write: (s: string) => void,
	names: readonly string[] = accountNames(),
	trustedPersonDecision?: TrustedPersonDecisionReport
): number {
	const say = (s: string) => write(`phase7/run-report — ${s}\n`);
	if (argv.length !== 1 || argv[0]!.startsWith('--')) {
		say('usage: bun scripts/phase7/run-report.ts <RUN>');
		return 2;
	}
	const run = resolve(argv[0]!);
	if (!isDirectory(run)) {
		say('usage: <RUN> names no folder');
		return 2;
	}
	const archive = archiveToRead(run);
	if (archive === undefined) {
		say(`refused: no archive under lane/archive holds a ${RECORD_STORE}, so there is no store to read`);
		return 2;
	}
	const archivePath = join(run, 'lane', 'archive', archive);
	for (const store of [RECORD_STORE, CONTENT_STORE]) {
		const file = join(archivePath, store);
		if (!existsSync(file)) continue;
		const problem = archivedStoreProblem(file);
		if (problem !== undefined) {
			say(`refused, and nothing was opened: lane/archive/${archive}/${store} ${problem}`);
			return 2;
		}
	}
	const out = join(run, 'lane', 'report');
	const existing = REPORT_FILES.filter((f) => existsSync(join(out, f)));
	if (existing.length > 0) {
		say(`refused: lane/report already holds ${existing.join(', ')}, which is left untouched: a report is written once`);
		return 2;
	}
	if (names.length === 0) {
		say(`refused, and nothing was written: ${noAccountName('the output')}`);
		return 2;
	}
	let built: ReturnType<typeof buildRunReport>;
	try {
		const lane = readLane(run, archive);
		const continuation = readContinuation(run, lane);
		const store = readStores(archivePath);
		// Only the already-vetted continued standalone lane receives this code-owned sponsor profile.
		// Generalized embedded reports can still supply their own independently trusted selection.
		const scopedUndertakings = continuation === undefined ? [] : store.objects.filter((object) =>
			object.id === continuation.undertakingId);
		const undertaking = scopedUndertakings.length === 1 && scopedUndertakings[0]!.objectType === 'UNDERTAKING'
			? UndertakingSchema.safeParse(scopedUndertakings[0]!.state) : undefined;
		const confirmedAt = continuation !== undefined && undertaking?.success && undertaking.data.pwaId === continuation.pwaId
			? undertaking.data.semanticVersion : undefined;
		const recordedAuthority = continuation === undefined ? undefined : {
			sponsor: STANDALONE_SPONSOR_ACTOR,
			// Where the archive does not hold the continued Undertaking, nothing in it says which candidate the sponsor confirmed.
			verifyCandidate: confirmedAt === undefined ? () => false : confirmedNativePersonBaselineVerifier(store, {
				sponsor: STANDALONE_SPONSOR_ACTOR, undertakingId: continuation.undertakingId, undertakingSemanticVersion: confirmedAt })
		};
		const personExecution = trustedPersonDecision === undefined ? recordedAuthority : {
			sponsor: trustedPersonDecision.sponsor,
			verifyCandidate: nativePersonBaselineVerifier(store, trustedPersonDecision.baseline)
		};
		built = buildRunReport(store, lane, { accountNames: names, continuation, personExecution });
	} catch (e) {
		say(`refused, and nothing was written: ${(e as Error).message}`);
		return 2;
	}
	const texts: Record<(typeof REPORT_FILES)[number], string> = {
		'report.json': `${JSON.stringify(built.report, null, '\t')}\n`,
		'report.md': renderMarkdown(built.report),
		'command-manifest.json': `${JSON.stringify(built.manifest, null, '\t')}\n`,
		'command-manifest.excluded.json': `${JSON.stringify(built.excluded, null, '\t')}\n`
	};
	const hits: ScanHit[] = REPORT_FILES.flatMap((f) => scanText(texts[f], f, names));
	if (hits.length > 0) {
		say(
			`refused, and nothing was written: the report's own output names the account or an absolute path (REG-F-536):\n  ` +
				hits.map((h) => `${h.file}:${h.line}:${h.column} ${h.kind}`).join('\n  ')
		);
		return 1;
	}
	mkdirSync(out, { recursive: true });
	for (const f of REPORT_FILES) writeFileSync(join(out, f), texts[f], { flag: 'wx' });
	const r = built.report;
	say(
		`read lane/archive/${archive}; wrote lane/report/: ${r.matrix.length} cells (${r.answer.counts.broke} broke, ` +
			`${r.answer.open} open), ${r.pairing.rows.length} paired review(s), ${r.audit.forbiddenFound} forbidden act(s) ` +
			`found, ${r.manifest.commands} command(s) in the manifest and ${r.manifest.excluded} left out`
	);
	return 0;
}

if (import.meta.main) process.exitCode = main(process.argv.slice(2), (s) => process.stdout.write(s));
