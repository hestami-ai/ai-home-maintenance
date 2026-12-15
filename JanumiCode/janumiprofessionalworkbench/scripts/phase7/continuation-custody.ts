import { createHash } from 'node:crypto';
import {
	constants,
	copyFileSync,
	lstatSync,
	mkdirSync,
	readdirSync,
	realpathSync,
	renameSync,
	writeFileSync
} from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { workspaceTreeSha256 } from './node-tests.js';
import {
	inspectNativePreparation,
	writeNativePreparation,
	type InheritedEventBoundary,
	type NativePreparationReader,
	type NativePreparationWitness
} from './continuation-preparation.js';
import {
	archivedCopyProblem,
	FINAL_ARCHIVE,
	HASHED_FOLDERS,
	processOutputDirectoryOf,
	reviewerCalls,
	sessionsFolderOf,
	workspaceDirectoryOf,
	type SnapshotRow
} from './run-archive.js';
import {
	compareFileDigests,
	continuationEndOf,
	continuationPurgeRecordsOf,
	CONTINUATION_RECEIPT,
	CONTINUATION_STORES,
	CONTINUATION_TREES,
	digestPattern,
	fileDigestsOf,
	INHERITED_ARCHIVE,
	inspectMaterial,
	isIndependentPath,
	isSafeSegment,
	locationWithin,
	objectOf,
	ordinaryDirectory,
	readContinuationReceipt,
	readJsonFile,
	regularFile,
	sha256File,
	verifyInheritedBoundary,
	type ContinuationReceipt,
	type FileDigest
} from './continuation-receipt.js';

interface ArchiveIdentity {
	readonly pwaId: string;
	readonly undertakingId: string;
	readonly modelExchanges: readonly SnapshotRow[];
}

export interface VerifiedContinuationBoot extends Partial<NativePreparationWitness> {
	readonly predecessorId: string;
	readonly pwaId: string;
	readonly undertakingId: string;
	readonly inheritedExchangeIds: readonly string[];
	readonly inheritedReviewerCalls: number;
}

export type PreparedContinuationBoot = VerifiedContinuationBoot & NativePreparationWitness;

function hasEntry(path: string): boolean {
	return lstatSync(path, { throwIfNoEntry: false }) !== undefined;
}

function readStore<T>(path: string, read: (db: DatabaseSync) => T): T {
	const db = new DatabaseSync(path, { readOnly: true });
	try {
		return read(db);
	} finally {
		db.close();
	}
}

function checkArchivedStore(path: string): void {
	regularFile(path, basename(path));
	const problem = archivedCopyProblem(path);
	if (problem !== undefined)
		throw new Error(`${basename(path)} is not a sealed SQLite copy: ${problem}`);
	readStore(path, (db) => {
		const results = db.prepare('PRAGMA quick_check').all();
		if (results.length !== 1 || results[0]?.quick_check !== 'ok')
			throw new Error(`${basename(path)} failed SQLite quick_check`);
	});
}

const ORDERED_RECORD_EVENTS = 'SELECT * FROM domain_events ORDER BY global_sequence';

function requireRecordLineage(record: string, label: string): void {
	readStore(record, (db) => {
		let firstEvent: unknown;
		try {
			const events = db.prepare(ORDERED_RECORD_EVENTS);
			events.setReadBigInts(true);
			firstEvent = events.get();
		} catch (cause) {
			throw new Error(`${label} has unreadable domain_events lineage`, { cause });
		}
		if (firstEvent === undefined) throw new Error(`${label} has no domain_events lineage`);
	});
}

function rowsOf(db: DatabaseSync, objectType: string): readonly SnapshotRow[] {
	return db
		.prepare('SELECT id, state FROM professional_work_objects WHERE object_type = ? ORDER BY id')
		.all(objectType)
		.map(({ id, state }) => ({
			id: String(id),
			state: objectOf(JSON.parse(String(state)) as unknown)
		}));
}

function archiveIdentity(archive: string, recordedUnitIds: readonly unknown[]): ArchiveIdentity {
	return readStore(join(archive, CONTINUATION_STORES[0]), (db) => {
		const undertakings = rowsOf(db, 'UNDERTAKING');
		const units =
			recordedUnitIds.length > 0
				? new Map(
						rowsOf(db, 'PROFESSIONAL_WORK_UNIT').map((row) => [row.id, row.state.undertakingId])
					)
				: new Map<string, unknown>();
		const owners = new Set(
			recordedUnitIds.map((id) => (typeof id === 'string' ? units.get(id) : undefined))
		);
		if (owners.has(undefined) || owners.size > 1)
			throw new Error('predecessor lane units do not identify one archived Undertaking');
		const candidates =
			owners.size === 0 ? undertakings : undertakings.filter(({ id }) => owners.has(id));
		const undertaking = candidates.length === 1 ? candidates[0] : undefined;
		const pwaId = undertaking?.state.pwaId;
		if (
			!undertaking ||
			!isSafeSegment(undertaking.id) ||
			typeof pwaId !== 'string' ||
			!isSafeSegment(pwaId) ||
			!rowsOf(db, 'PROFESSIONAL_WORK_ARCHITECTURE').some(({ id }) => id === pwaId)
		)
			throw new Error('the final record does not identify one Undertaking and its archived PWA');
		return {
			pwaId,
			undertakingId: undertaking.id,
			modelExchanges: rowsOf(db, 'MODEL_EXCHANGE')
		};
	});
}

function recordedDigests(
	final: string,
	checks: Record<string, unknown>,
	selected: readonly FileDigest[],
	roots: readonly string[]
): ReadonlyMap<string, string> {
	const verified = new Map<string, string>();
	const measured = new Map(selected.map(({ path, sha256 }) => [path, sha256]));
	const bind = (path: string, digest: unknown): void => {
		if (typeof digest !== 'string' || !digestPattern.test(digest) || measured.get(path) !== digest)
			throw new Error(`06-final recorded SHA-256 differs for ${path}`);
		verified.set(path, digest);
	};

	const archived = objectOf(checks.archived);
	if (archived.stores !== undefined && !Array.isArray(archived.stores))
		throw new Error('06-final checks.json has an invalid store inventory');
	for (const name of CONTINUATION_STORES) {
		const stores = ((archived.stores ?? []) as unknown[])
			.map(objectOf)
			.filter((entry) => entry.name === name);
		if (stores.length > 1) throw new Error(`06-final lists ${name} more than once`);
		const entry = stores[0];
		if (!entry) continue;
		if (entry.present !== true) throw new Error(`06-final does not record ${name} as present`);
		if (entry.bytes !== undefined && regularFile(join(final, name), name).size !== entry.bytes)
			throw new Error(`06-final recorded size differs for ${name}`);
		if (entry.sha256 !== undefined) bind(name, entry.sha256);
	}

	for (const name of CONTINUATION_TREES) {
		const present = objectOf(archived[name === 'process-output' ? 'processOutput' : name]).present;
		if (present !== undefined && present !== roots.includes(name))
			throw new Error(`06-final recorded presence differs for ${name}`);
	}
	const hashes = objectOf(checks.hashes);
	if (hashes.treeSha256 !== undefined) {
		const actual = roots.includes('workspace')
			? workspaceTreeSha256(join(final, 'workspace'))
			: null;
		if (hashes.treeSha256 !== actual) throw new Error('06-final workspace tree SHA-256 differs');
	}
	for (const name of HASHED_FOLDERS) {
		const folder = objectOf(objectOf(hashes.folders)[name]);
		if (folder.present === undefined) continue;
		const path = join(final, 'workspace', name);
		const present = lstatSync(path, { throwIfNoEntry: false })?.isDirectory() ?? false;
		if (folder.present !== present)
			throw new Error(`06-final recorded presence differs for workspace/${name}`);
		if (
			folder.treeSha256 !== undefined &&
			(!present || folder.treeSha256 !== workspaceTreeSha256(path))
		)
			throw new Error(`06-final workspace/${name} tree SHA-256 differs`);
		if (folder.files !== undefined) {
			for (const { path: file, sha256 } of fileDigestsOf(
				folder.files,
				`06-final workspace/${name}`
			)) {
				if (!file.startsWith(`${name}/`))
					throw new Error(`06-final misplaced workspace hash for ${file}`);
				bind(`workspace/${file}`, sha256);
			}
		}
	}

	if (checks.archivedFiles !== undefined) {
		const inventory = fileDigestsOf(checks.archivedFiles, '06-final checks.json');
		compareFileDigests(selected, inventory, '06-final checks.json');
		for (const { path, sha256 } of inventory) bind(path, sha256);
	}
	return verified;
}

function archivedPurgeRecords(
	final: string,
	checks: Record<string, unknown>,
	undertakingId: string
): readonly string[] {
	const names = objectOf(checks.archived).tombstones ?? [];
	const allowed = continuationPurgeRecordsOf(undertakingId);
	if (
		!Array.isArray(names) ||
		!names.every((name: unknown): name is string => typeof name === 'string' && allowed.includes(name)) ||
		new Set(names).size !== names.length
	)
		throw new Error('06-final checks.json has invalid or repeated Undertaking purge record names');
	for (const name of names) regularFile(join(final, name), `06-final purge record ${name}`);
	return names;
}

function liveMaterial(runFolder: string, undertakingId: string, path: string): string {
	const store = join(runFolder, CONTINUATION_STORES[0]);
	const [root, ...parts] = path.split('/');
	if (root === 'sessions') return join(sessionsFolderOf(store), ...parts);
	if (CONTINUATION_STORES.some((name) => root === name)) return join(runFolder, path);
	const workspace = workspaceDirectoryOf(store, undertakingId);
	if (root === 'workspace') return join(workspace, ...parts);
	if (root === 'process-output') return join(processOutputDirectoryOf(workspace), ...parts);
	return join(dirname(workspace), path);
}

function copyVerifiedFile(source: string, target: string, digest: string, path: string): void {
	const stat = lstatSync(source, { throwIfNoEntry: false });
	if (!stat || stat.isSymbolicLink() || !stat.isFile())
		throw new Error(`cannot copy ${path}: the source is not a regular file`);
	copyFileSync(source, target, constants.COPYFILE_EXCL);
	if (sha256File(target) !== digest) throw new Error(`copied SHA-256 differs for ${path}`);
}

/** Prepare both copies before publishing the receipt. A failed preparation leaves no usable continuation. */
export function prepareContinuation(destination: string, predecessor: string): void {
	if (!isIndependentPath(predecessor))
		throw new Error('the continuation predecessor must be an absolute path');
	ordinaryDirectory(destination, 'the continuation destination');
	ordinaryDirectory(predecessor, 'the predecessor run folder');
	const source = realpathSync.native(predecessor);
	const target = realpathSync.native(destination);
	if (locationWithin(source, target) || locationWithin(target, source))
		throw new Error('the predecessor and destination must be distinct, separate run folders');
	if (readdirSync(target).length > 0)
		throw new Error('the continuation destination must be empty in preparation mode');
	const oldLane = join(source, 'lane');
	const oldArchive = join(oldLane, 'archive');
	const final = join(oldArchive, FINAL_ARCHIVE);
	ordinaryDirectory(oldLane, 'the predecessor lane');
	ordinaryDirectory(oldArchive, 'the predecessor archive');
	ordinaryDirectory(final, 'the predecessor 06-final archive');
	const run = objectOf(readJsonFile(join(oldLane, 'run.json'), 'the predecessor lane/run.json'));
	const end = continuationEndOf(run.end);
	const checks = objectOf(readJsonFile(join(final, 'checks.json'), '06-final checks.json'));
	const introspectPath = join(final, 'introspect.json');
	const introspect = readJsonFile(introspectPath, '06-final introspect.json');
	if (introspect === null || typeof introspect !== 'object' || Array.isArray(introspect))
		throw new Error('06-final introspect.json must contain an archived snapshot');
	const introspectSha256 = sha256File(introspectPath);
	for (const name of CONTINUATION_STORES) checkArchivedStore(join(final, name));
	requireRecordLineage(join(final, CONTINUATION_STORES[0]), 'the 06-final record');
	readStore(join(final, CONTINUATION_STORES[1]), (db) => {
		db.prepare('SELECT storage_key FROM artifact_content LIMIT 1').get();
	});
	const unitIds = Array.isArray(run.units)
		? run.units
				.map((unit: unknown) => objectOf(unit).unitId)
				.filter((id) => id !== null && id !== undefined)
		: [];
	const { pwaId, undertakingId } = archiveIdentity(final, unitIds);
	const roots = [
		...CONTINUATION_STORES,
		...CONTINUATION_TREES.filter((name) => hasEntry(join(final, name))),
		...archivedPurgeRecords(final, checks, undertakingId)
	];
	for (const name of readdirSync(final)) {
		if (
			name !== 'checks.json' &&
			name !== 'introspect.json' &&
			!roots.some((root) => root === name)
		)
			throw new Error(`unexpected 06-final archival material ${name}`);
	}
	const { files, directories } = inspectMaterial(final, roots, true, CONTINUATION_TREES);
	const verified = recordedDigests(final, checks, files, roots);
	const receipt: ContinuationReceipt = {
		version: 1,
		predecessor: { runFolder: source, end },
		pwaId,
		undertakingId,
		files: files.map((file) => ({
			...file,
			verification: verified.has(file.path) ? 'recorded' : 'measured'
		}))
	};
	const lane = join(target, 'lane');
	const archive = join(lane, 'archive');
	const inherited = join(archive, INHERITED_ARCHIVE);
	mkdirSync(lane);
	mkdirSync(archive);
	mkdirSync(inherited);
	for (const dir of directories) {
		mkdirSync(join(inherited, dir));
		mkdirSync(liveMaterial(target, undertakingId, dir), { recursive: true });
	}
	for (const { path, sha256 } of files) {
		const original = join(final, path);
		copyVerifiedFile(original, join(inherited, path), sha256, path);
		const working = liveMaterial(target, undertakingId, path);
		mkdirSync(dirname(working), { recursive: true });
		copyVerifiedFile(original, working, sha256, path);
	}
	copyVerifiedFile(
		introspectPath,
		join(inherited, 'introspect.json'),
		introspectSha256,
		'introspect.json'
	);
	writeFileSync(
		join(inherited, 'checks.json'),
		`${JSON.stringify({ archivedFiles: files, introspectSha256 }, null, '\t')}\n`,
		{ flag: 'wx' }
	);
	verifyInheritedBoundary(target, receipt);
	const unpublished = join(lane, `${CONTINUATION_RECEIPT}.partial`);
	writeFileSync(unpublished, `${JSON.stringify(receipt, null, '\t')}\n`, {
		flag: 'wx'
	});
	renameSync(unpublished, join(lane, CONTINUATION_RECEIPT));
}

function requireReceipt(runFolder: string): ContinuationReceipt {
	const receipt = readContinuationReceipt(runFolder);
	if (receipt === undefined)
		throw new Error(`the continuation receipt ${CONTINUATION_RECEIPT} is missing`);
	return receipt;
}

function verifyIdentity(inherited: string, receipt: ContinuationReceipt): ArchiveIdentity {
	const identity = readStore(join(inherited, CONTINUATION_STORES[0]), (db) => {
		const { pwaId, undertakingId } = receipt;
		const undertaking = rowsOf(db, 'UNDERTAKING').find(({ id }) => id === undertakingId);
		if (
			undertaking?.state.pwaId !== pwaId ||
			!rowsOf(db, 'PROFESSIONAL_WORK_ARCHITECTURE').some(({ id }) => id === pwaId)
		)
			throw new Error(
				'continuation receipt PWA or Undertaking ID differs from the inherited record'
			);
		return {
			pwaId,
			undertakingId,
			modelExchanges: rowsOf(db, 'MODEL_EXCHANGE')
		};
	});
	return identity;
}

function verifyEventPrefix(before: DatabaseSync, after: DatabaseSync): InheritedEventBoundary {
	const earlierEvents = before.prepare(ORDERED_RECORD_EVENTS);
	const workingEvents = after.prepare(ORDERED_RECORD_EVENTS);
	earlierEvents.setReadBigInts(true);
	workingEvents.setReadBigInts(true);
	const current = workingEvents.iterate();
	let eventCount = 0;
	let lastEventId: string | undefined;
	let sequence = 0n;
	try {
		for (const event of earlierEvents.iterate()) {
			const row = current.next().value;
			if (
				!row ||
				Object.keys(row).length !== Object.keys(event).length ||
				Object.entries(event).some(([key, value]) => row[key] !== value)
			)
				throw new Error(
					'the working record lineage differs from the inherited domain_events prefix'
				);
			eventCount += 1;
			lastEventId = String(event.event_id);
			sequence = BigInt(String(event.global_sequence));
		}
	} finally {
		current.return?.();
	}
	if (!lastEventId) throw new Error('the inherited record has no domain_events lineage to verify');
	return { eventCount, lastEventId, sequence };
}

function verifyIndependentStore(
	baseline: string,
	working: string,
	name: string,
	requireExclusive = false
): void {
	// NTFS file identities can round to the same number. Compare both fields at full precision.
	const archivedStat = regularFile(baseline, `the inherited ${name}`, { bigint: true });
	const workingStat = regularFile(working, `the working ${name}`, { bigint: true });
	if (
		archivedStat.ino !== 0n &&
		archivedStat.dev === workingStat.dev &&
		archivedStat.ino === workingStat.ino
	)
		throw new Error(`the working ${name} shares the inherited archive file`);
	// The verified 00-inherited file is only one possible alias. The writable launch must also
	// leave 06-final and any other external hard link untouched, without reopening a predecessor.
	if (requireExclusive && workingStat.nlink > 1n)
		throw new Error(`the working ${name} has multiple hard links`);
	for (const suffix of ['-wal', '-shm', '-journal']) {
		const sidecar = working + suffix;
		if (!hasEntry(sidecar)) continue;
		const stat = regularFile(sidecar, `the working ${name}${suffix}`, { bigint: true });
		if (requireExclusive && stat.nlink > 1n)
			throw new Error(`the working ${name}${suffix} has multiple hard links`);
	}
}

/** Content names and addresses survive ordinary additions, purges and restoration of purged bytes. */
function verifyContentLineage(inherited: string, working: string): void {
	readStore(inherited, (before) =>
		readStore(working, (after) => {
			const columns = 'storage_key, content_hash, byte_size, media_type, purgeability';
			const content = after.prepare(
				`SELECT ${columns}, purged, bytes FROM artifact_content WHERE storage_key = ?`
			);
			for (const row of before.prepare(`SELECT ${columns} FROM artifact_content`).iterate()) {
				const current = content.get(String(row.storage_key));
				if (!current || Object.entries(row).some(([key, value]) => current[key] !== value))
					throw new Error('the working content store is missing an inherited content record');
				if (
					current.purged === 1 &&
					current.bytes === null &&
					current.purgeability !== 'RETAINED_BY_PARTICIPATION'
				)
					continue;
				if (
					current.purged !== 0 ||
					typeof current.bytes !== 'string' ||
					Buffer.byteLength(current.bytes, 'utf8') !== current.byte_size ||
					`sha256:${createHash('sha256').update(current.bytes, 'utf8').digest('hex')}` !==
						current.content_hash
				)
					throw new Error(
						'the working content store bytes do not match an inherited content record'
					);
			}
			const named = after.prepare('SELECT storage_key FROM artifact_name WHERE name = ?');
			for (const row of before.prepare('SELECT name, storage_key FROM artifact_name').iterate()) {
				if (named.get(String(row.name))?.storage_key !== row.storage_key)
					throw new Error('the working content store is missing an inherited content name');
			}
		})
	);
}

export function reuseContinuation(runFolder: string): void {
	verifyReusableContinuation(runFolder);
}

function verifyReusableContinuation(runFolder: string, requireExclusive = false): {
	readonly receipt: ContinuationReceipt;
	readonly inherited: string;
} {
	ordinaryDirectory(runFolder, 'the continuation run folder');
	if (hasEntry(join(runFolder, 'lane', 'boot.json')))
		throw new Error('the current lane already has boot.json');
	const receipt = requireReceipt(runFolder);
	const inherited = verifyInheritedBoundary(runFolder, receipt);
	for (const name of CONTINUATION_STORES) {
		const baseline = join(inherited, name);
		const working = join(runFolder, name);
		checkArchivedStore(baseline);
		verifyIndependentStore(baseline, working, name, requireExclusive);
	}
	for (const name of CONTINUATION_TREES) {
		const working = liveMaterial(runFolder, receipt.undertakingId, name);
		if (hasEntry(join(inherited, name))) {
			if (name !== 'sessions')
				ordinaryDirectory(
					join(runFolder, `${CONTINUATION_STORES[0]}.workspaces`),
					'the working workspace root'
				);
			ordinaryDirectory(working, `the working ${name}`);
		}
	}
	for (const name of continuationPurgeRecordsOf(receipt.undertakingId)) {
		if (!hasEntry(join(inherited, name))) continue;
		const working = liveMaterial(runFolder, receipt.undertakingId, name);
		ordinaryDirectory(dirname(working), 'the working workspace root');
		regularFile(working, `the working purge record ${name}`);
	}
	verifyIdentity(inherited, receipt);
	readStore(join(inherited, CONTINUATION_STORES[0]), (before) =>
		readStore(join(runFolder, CONTINUATION_STORES[0]), (after) => verifyEventPrefix(before, after))
	);
	verifyContentLineage(
		join(inherited, CONTINUATION_STORES[1]),
		join(runFolder, CONTINUATION_STORES[1])
	);
	return { receipt, inherited };
}

function verifyExclusiveLaunchStores(runFolder: string, inherited: string): void {
	ordinaryDirectory(runFolder, 'the continuation run folder');
	for (const name of CONTINUATION_STORES)
		verifyIndependentStore(join(inherited, name), join(runFolder, name), name, true);
}

// SQLite renders both integer columns exactly as text, independent of the driver.
const WRITABLE_PREFIX = `SELECT CAST(global_sequence AS TEXT) AS event_sequence,
	event_id, event_type, aggregate_type, aggregate_id, CAST(aggregate_revision AS TEXT) AS event_revision,
	correlation_id, causation_id, command_id, occurred_at, recorded_at, payload
	FROM domain_events ORDER BY global_sequence`;

export function verifyWritableEventPrefix(
	sealed: DatabaseSync,
	working: NativePreparationReader
): InheritedEventBoundary {
	const actual = working.prepare(WRITABLE_PREFIX).iterate();
	let eventCount = 0;
	let last: Record<string, unknown> | undefined;
	try {
		for (const expected of sealed.prepare(WRITABLE_PREFIX).iterate()) {
			const current = actual.next();
			if (current.done || Object.entries(expected).some(([key, value]) => current.value[key] !== value))
				throw new Error('the working record lineage differs from the inherited domain_events prefix');
			eventCount += 1;
			last = expected;
		}
	} finally {
		// Finish the SQLite statement before the caller reads policy rows or appends events on this driver.
		actual.return?.();
	}
	if (last === undefined) throw new Error('the inherited record has no domain_events lineage to verify');
	return { eventCount, lastEventId: String(last.event_id), sequence: BigInt(String(last.event_sequence)) };
}

function nativePreparationScope(runFolder: string, receipt: ContinuationReceipt): string {
	const recordName = CONTINUATION_STORES[0];
	const sealedHash = receipt.files.find(({ path }) => path === recordName)?.sha256;
	const folder = realpathSync.native(runFolder);
	const physicalFolder = process.platform === 'win32' ? folder.toLowerCase() : folder;
	return createHash('sha256')
		.update(JSON.stringify([physicalFolder, receipt.pwaId, receipt.undertakingId, sealedHash]))
		.digest('hex');
}

function nativePreparation(runFolder: string, inherited: string, receipt: ContinuationReceipt) {
	verifyExclusiveLaunchStores(runFolder, inherited);
	const runScope = nativePreparationScope(runFolder, receipt);
	const record = join(inherited, CONTINUATION_STORES[0]);
	const working = join(runFolder, CONTINUATION_STORES[0]);
	return readStore(record, (before) => readStore(working, (after) => {
		// The prefix, candidate event batch, launched policy projection and receipts must agree in one read snapshot.
		after.exec('BEGIN');
		return inspectNativePreparation(before, after, verifyEventPrefix(before, after), runScope);
	}));
}

/** D80 N7. Validate the completed custody copy before an explicit operator session may write or reuse it. */
export function prepareContinuedRunForLaunch(runFolder: string): NativePreparationWitness {
	const { receipt, inherited } = verifyReusableContinuation(runFolder, true);
	const preparation = nativePreparation(runFolder, inherited, receipt);
	if ('ready' in preparation) return preparation.ready;
	verifyExclusiveLaunchStores(runFolder, inherited);
	const runScope = nativePreparationScope(runFolder, receipt);
	const committed = readStore(join(inherited, CONTINUATION_STORES[0]), (before) => {
		before.exec('BEGIN');
		return writeNativePreparation(
			join(runFolder, CONTINUATION_STORES[0]),
			preparation.pending.eventCount,
			(working) =>
				inspectNativePreparation(before, working, verifyWritableEventPrefix(before, working), runScope)
		);
	});
	// Reopen the path before launching the worker, and require the same transaction witness.
	const current = nativePreparation(runFolder, inherited, receipt);
	if (
		'ready' in current &&
		current.ready.policyRevision.revision === committed.policyRevision.revision &&
		current.ready.inheritedEventCutoff.eventCount === committed.inheritedEventCutoff.eventCount &&
		current.ready.inheritedEventCutoff.lastEventId === committed.inheritedEventCutoff.lastEventId
	) return current.ready;
	throw new Error('continued boot N7 preparation has no committed witness');
}

/** Raw custody readers use the immutable boundary. The live worker also verifies N7 on the exact working record. */
export function readVerifiedContinuationBoot(runFolder: string): VerifiedContinuationBoot | undefined;
export function readVerifiedContinuationBoot(runFolder: string, mode: 'prepared'): PreparedContinuationBoot | undefined;
export function readVerifiedContinuationBoot(
	runFolder: string,
	mode?: 'prepared'
): VerifiedContinuationBoot | undefined {
	const receipt = readContinuationReceipt(runFolder);
	if (receipt === undefined) return undefined;
	const inherited = verifyInheritedBoundary(runFolder, receipt);
	const record = join(inherited, CONTINUATION_STORES[0]);
	checkArchivedStore(record);
	requireRecordLineage(record, 'the inherited record');
	const { pwaId, undertakingId, modelExchanges } = verifyIdentity(inherited, receipt);
	const boundary = {
		predecessorId: basename(receipt.predecessor.runFolder),
		pwaId,
		undertakingId,
		inheritedExchangeIds: modelExchanges.map(({ id }) => id),
		inheritedReviewerCalls: reviewerCalls({ modelExchanges, artifacts: [], evidence: [] }, null)
			.recorded.calls
	};
	if (mode === undefined) return boundary;
	const preparation = nativePreparation(runFolder, inherited, receipt);
	if ('pending' in preparation) throw new Error('continued boot N7 preparation is missing before launch');
	return { ...boundary, ...preparation.ready };
}
