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

export interface VerifiedContinuationBoot {
	readonly predecessorId: string;
	readonly pwaId: string;
	readonly undertakingId: string;
	readonly inheritedExchangeIds: readonly string[];
	readonly inheritedReviewerCalls: number;
}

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

function verifyEventPrefix(inherited: string, working: string): void {
	readStore(inherited, (before) =>
		readStore(working, (after) => {
			const earlierEvents = before.prepare(ORDERED_RECORD_EVENTS);
			const workingEvents = after.prepare(ORDERED_RECORD_EVENTS);
			earlierEvents.setReadBigInts(true);
			workingEvents.setReadBigInts(true);
			const current = workingEvents.iterate();
			let seen = false;
			for (const event of earlierEvents.iterate()) {
				seen = true;
				const row = current.next().value;
				if (
					!row ||
					Object.keys(row).length !== Object.keys(event).length ||
					Object.entries(event).some(([key, value]) => row[key] !== value)
				)
					throw new Error(
						'the working record lineage differs from the inherited domain_events prefix'
					);
			}
			if (!seen) throw new Error('the inherited record has no domain_events lineage to verify');
		})
	);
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
	ordinaryDirectory(runFolder, 'the continuation run folder');
	if (hasEntry(join(runFolder, 'lane', 'boot.json')))
		throw new Error('the current lane already has boot.json');
	const receipt = requireReceipt(runFolder);
	const inherited = verifyInheritedBoundary(runFolder, receipt);
	for (const name of CONTINUATION_STORES) {
		const baseline = join(inherited, name);
		const working = join(runFolder, name);
		checkArchivedStore(baseline);
		// NTFS file identities can round to the same number. Compare both fields at full precision.
		const archivedStat = regularFile(baseline, `the inherited ${name}`, { bigint: true });
		const workingStat = regularFile(working, `the working ${name}`, { bigint: true });
		if (
			archivedStat.ino !== 0n &&
			archivedStat.dev === workingStat.dev &&
			archivedStat.ino === workingStat.ino
		)
			throw new Error(`the working ${name} shares the inherited archive file`);
		for (const suffix of ['-wal', '-shm', '-journal']) {
			const sidecar = working + suffix;
			if (hasEntry(sidecar)) regularFile(sidecar, `the working ${name}${suffix}`);
		}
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
	verifyEventPrefix(
		join(inherited, CONTINUATION_STORES[0]),
		join(runFolder, CONTINUATION_STORES[0])
	);
	verifyContentLineage(
		join(inherited, CONTINUATION_STORES[1]),
		join(runFolder, CONTINUATION_STORES[1])
	);
}

/** The browser worker reads only the already verified, immutable boundary. */
export function readVerifiedContinuationBoot(
	runFolder: string
): VerifiedContinuationBoot | undefined {
	const receipt = readContinuationReceipt(runFolder);
	if (receipt === undefined) return undefined;
	const inherited = verifyInheritedBoundary(runFolder, receipt);
	const record = join(inherited, CONTINUATION_STORES[0]);
	checkArchivedStore(record);
	requireRecordLineage(record, 'the inherited record');
	const { pwaId, undertakingId, modelExchanges } = verifyIdentity(inherited, receipt);
	return {
		predecessorId: basename(receipt.predecessor.runFolder),
		pwaId,
		undertakingId,
		inheritedExchangeIds: modelExchanges.map(({ id }) => id),
		inheritedReviewerCalls: reviewerCalls({ modelExchanges, artifacts: [], evidence: [] }, null)
			.recorded.calls
	};
}
