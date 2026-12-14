import { createHash } from 'node:crypto';
import {
	closeSync,
	lstatSync,
	openSync,
	readdirSync,
	readFileSync,
	readSync,
	type BigIntStats,
	type Stats
} from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';

export const INHERITED_ARCHIVE = '00-inherited';
export const CONTINUATION_RECEIPT = 'continues.json';
export const CONTINUATION_STORES = ['demo.sqlite', 'demo.sqlite.content.sqlite'] as const;
export const CONTINUATION_TREES = ['workspace', 'process-output', 'sessions'] as const;
export const WORKSPACE_TOMBSTONE_SUFFIX = '.jpwb-workspace-tombstones.json';
export const PROCESS_OUTPUT_SUFFIX = '.process-output';

export interface FileDigest {
	readonly path: string;
	readonly sha256: string;
}

export interface ContinuationFile extends FileDigest {
	readonly verification: 'recorded' | 'measured';
}

export interface ContinuationEnd {
	readonly reason: string;
	readonly at: string;
}

export interface ContinuationReceipt {
	readonly version: 1;
	readonly predecessor: {
		readonly runFolder: string;
		readonly end: ContinuationEnd;
	};
	readonly pwaId: string;
	readonly undertakingId: string;
	readonly files: readonly ContinuationFile[];
}

const END_REASONS = [
	'complete',
	'dry-run-stop',
	'paid-limit',
	'allowance-exceeded',
	'request-failed',
	'refused-at-boot',
	'lane-error',
	'authoring-stopped',
	'root-type-unreadable',
	'order-unresolvable',
	'withheld',
	'paused-for-person'
];

export function objectOf(value: unknown): Record<string, unknown> {
	return value !== null && typeof value === 'object' && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: {};
}

export function continuationEndOf(value: unknown): ContinuationEnd {
	const { reason, at } = objectOf(value);
	if (
		typeof reason !== 'string' ||
		!END_REASONS.includes(reason) ||
		typeof at !== 'string' ||
		!/^\d{4}-\d\d-\d\dT/.test(at) ||
		!Number.isFinite(Date.parse(at))
	)
		throw new Error('the predecessor has no recorded stopped end (reason and timestamp)');
	return { reason, at };
}

export function isIndependentPath(path: string): boolean {
	if (!isAbsolute(path)) return false;
	if (process.platform !== 'win32') return true;
	const windows = path.replaceAll('/', '\\');
	return !/^\\\\[.?]\\/.test(windows) && /^(?:[a-z]:\\|\\\\[^\\]+\\[^\\]+)/i.test(windows);
}

export function locationWithin(path: string, directory: string): boolean {
	const rel = relative(directory, path);
	return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

export function isSafeSegment(part: string): boolean {
	return (
		part !== '' &&
		part !== '.' &&
		part !== '..' &&
		!/[\\:/]/.test(part) &&
		!Array.from(part).some((character) => character.charCodeAt(0) < 32) &&
		(process.platform !== 'win32' ||
			(!/[. ]$/.test(part) && !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part)))
	);
}

function isRelativeMaterialPath(path: string): boolean {
	return path.split('/').every(isSafeSegment);
}

export function workspaceBasenameOf(undertakingId: string): string {
	const fingerprint = createHash('sha256').update(undertakingId, 'utf8').digest('hex').slice(0, 16);
	return `${undertakingId}-${fingerprint}`;
}

/** Purge records are siblings of the two workspaces, bearing the exact names the archiver writes. */
export function continuationPurgeRecordsOf(undertakingId: string): readonly string[] {
	const name = workspaceBasenameOf(undertakingId);
	return [
		`${name}${WORKSPACE_TOMBSTONE_SUFFIX}`,
		`${name}${PROCESS_OUTPUT_SUFFIX}${WORKSPACE_TOMBSTONE_SUFFIX}`
	];
}

export function isContinuationMaterial(path: string, purgeRecords: readonly string[]): boolean {
	return (
		CONTINUATION_STORES.some((name) => path === name) ||
		CONTINUATION_TREES.some((name) => path.startsWith(`${name}/`)) ||
		purgeRecords.includes(path)
	);
}

export const digestPattern = /^[0-9a-f]{64}$/;

export function fileDigestsOf(value: unknown, label: string): FileDigest[] {
	if (!Array.isArray(value)) throw new Error(`${label} is missing its file inventory`);
	const seen = new Set<string>();
	return value.map((item: unknown) => {
		const { path, sha256 } = objectOf(item);
		if (
			typeof path !== 'string' ||
			!isRelativeMaterialPath(path) ||
			typeof sha256 !== 'string' ||
			!digestPattern.test(sha256)
		)
			throw new Error(`${label} has an invalid file path or SHA-256`);
		const key = process.platform === 'win32' ? path.toLowerCase() : path;
		if (seen.has(key)) throw new Error(`${label} repeats ${path}`);
		seen.add(key);
		return { path, sha256 };
	});
}

export function regularFile(path: string, label: string): Stats;
export function regularFile(path: string, label: string, options: { bigint: true }): BigIntStats;
export function regularFile(
	path: string,
	label: string,
	options?: { bigint: true }
): Stats | BigIntStats {
	const stat = lstatSync(path, { ...options, throwIfNoEntry: false });
	if (!stat?.isFile()) throw new Error(`${label} is absent or is not a regular file`);
	return stat;
}

export function ordinaryDirectory(path: string, label: string): void {
	if (!lstatSync(path, { throwIfNoEntry: false })?.isDirectory())
		throw new Error(`${label} is absent or is not an ordinary directory`);
}

export function readJsonFile(path: string, label: string): unknown {
	regularFile(path, label);
	try {
		return JSON.parse(readFileSync(path, 'utf8')) as unknown;
	} catch (error) {
		throw new Error(`${label} could not be read as JSON`, { cause: error });
	}
}

/** Hash bytes in bounded reads. SQLite and captured material need no text decoding. */
export function sha256File(path: string): string {
	const hash = createHash('sha256');
	const bytes = Buffer.allocUnsafe(64 * 1024);
	const descriptor = openSync(path, 'r');
	try {
		let size: number;
		while ((size = readSync(descriptor, bytes, 0, bytes.length, null)) !== 0)
			hash.update(bytes.subarray(0, size));
		return hash.digest('hex');
	} finally {
		closeSync(descriptor);
	}
}

/**
 * Walk selected roots using lstat. D6 archives can retain links, but an inherited writable
 * copy must refuse non-regular entries and must never dereference a link.
 */
export function inspectMaterial(
	root: string,
	roots: readonly string[],
	refuseNonRegular: boolean,
	trees: readonly string[] = []
): { files: FileDigest[]; directories: string[] } {
	const files: FileDigest[] = [];
	const directories: string[] = [];
	const visit = (path: string): void => {
		const full = join(root, path);
		const stat = lstatSync(full, { throwIfNoEntry: false });
		if (!stat) throw new Error(`archival material ${path} is missing`);
		if (stat.isFile()) {
			if (trees.includes(path)) throw new Error(`archival material ${path} must be a directory`);
			files.push({ path, sha256: sha256File(full) });
		} else if (stat.isDirectory()) {
			directories.push(path);
			for (const name of readdirSync(full)) {
				if (refuseNonRegular && !isSafeSegment(name))
					throw new Error(`invalid archival name in ${path}`);
				visit(`${path}/${name}`);
			}
		} else if (refuseNonRegular) {
			throw new Error(`archival material ${path} is not a regular file or ordinary directory`);
		}
	};
	for (const path of roots) {
		if (!isRelativeMaterialPath(path) || path.includes('/'))
			throw new Error('invalid archival material root');
		visit(path);
	}
	files.sort((a, b) => Number(a.path > b.path) - Number(a.path < b.path));
	return { files, directories };
}

export function compareFileDigests(
	actual: readonly FileDigest[],
	expected: readonly FileDigest[],
	label: string
): void {
	const remaining = new Map(expected.map(({ path, sha256 }) => [path, sha256]));
	for (const { path, sha256 } of actual) {
		if (!remaining.has(path)) throw new Error(`${label} has unrecorded material ${path}`);
		if (remaining.get(path) !== sha256) throw new Error(`${label} SHA-256 differs for ${path}`);
		remaining.delete(path);
	}
	const missing = remaining.keys().next().value;
	if (missing !== undefined) throw new Error(`${label} is missing ${missing}`);
}

/** No receipt is the fresh-report case. A present malformed receipt is always a refusal. */
export function readContinuationReceipt(runFolder: string): ContinuationReceipt | undefined {
	const lane = join(runFolder, 'lane');
	if (!lstatSync(lane, { throwIfNoEntry: false })) return undefined;
	ordinaryDirectory(lane, 'the continuation lane');
	const file = join(lane, CONTINUATION_RECEIPT);
	if (!lstatSync(file, { throwIfNoEntry: false })) {
		if (lstatSync(`${file}.partial`, { throwIfNoEntry: false }))
			throw new Error(`${CONTINUATION_RECEIPT} was not published`);
		const archive = join(lane, 'archive');
		if (
			lstatSync(archive, { throwIfNoEntry: false })?.isDirectory() &&
			lstatSync(join(archive, INHERITED_ARCHIVE), { throwIfNoEntry: false })
		)
			throw new Error(`the inherited boundary ${INHERITED_ARCHIVE} has no ${CONTINUATION_RECEIPT}`);
		return undefined;
	}
	const parsed = objectOf(readJsonFile(file, CONTINUATION_RECEIPT));
	if (parsed.version !== 1) throw new Error(`${CONTINUATION_RECEIPT} has an unsupported version`);
	const predecessor = objectOf(parsed.predecessor);
	const { runFolder: source } = predecessor;
	const { pwaId, undertakingId } = parsed;
	if (
		typeof source !== 'string' ||
		!isIndependentPath(source) ||
		locationWithin(resolve(source), resolve(runFolder)) ||
		locationWithin(resolve(runFolder), resolve(source))
	)
		throw new Error(`${CONTINUATION_RECEIPT} needs a distinct absolute predecessor run folder`);
	if (
		typeof pwaId !== 'string' ||
		!isSafeSegment(pwaId) ||
		typeof undertakingId !== 'string' ||
		!isSafeSegment(undertakingId)
	)
		throw new Error(`${CONTINUATION_RECEIPT} needs the predecessor's PWA and Undertaking IDs`);
	const digests = fileDigestsOf(parsed.files, CONTINUATION_RECEIPT);
	const entries = parsed.files as unknown[];
	const purgeRecords = continuationPurgeRecordsOf(undertakingId);
	const files = digests.map((digest, index): ContinuationFile => {
		const { verification } = objectOf(entries[index]);
		if (
			!isContinuationMaterial(digest.path, purgeRecords) ||
			(verification !== 'recorded' && verification !== 'measured')
		)
			throw new Error(`${CONTINUATION_RECEIPT} has invalid custody for ${digest.path}`);
		return { ...digest, verification };
	});
	for (const name of CONTINUATION_STORES)
		if (!files.some(({ path }) => path === name))
			throw new Error(`${CONTINUATION_RECEIPT} is missing ${name}`);
	return {
		version: 1,
		predecessor: { runFolder: source, end: continuationEndOf(predecessor.end) },
		pwaId,
		undertakingId,
		files
	};
}

/** Verify the sealed material before using it. Shared by the Node runner and Bun reporter. */
export function verifyInheritedBoundary(runFolder: string, receipt: ContinuationReceipt): string {
	const archive = join(runFolder, 'lane', 'archive');
	const inherited = join(archive, INHERITED_ARCHIVE);
	const label = `the inherited boundary ${INHERITED_ARCHIVE}`;
	try {
		ordinaryDirectory(join(runFolder, 'lane'), 'the continuation lane');
		ordinaryDirectory(archive, 'the lane archive');
		ordinaryDirectory(inherited, label);
		for (const name of CONTINUATION_STORES) regularFile(join(inherited, name), name);
		const purgeRecords = continuationPurgeRecordsOf(receipt.undertakingId).filter((name) =>
			receipt.files.some(({ path }) => path === name)
		);
		for (const name of purgeRecords) regularFile(join(inherited, name), `inherited purge record ${name}`);
		const roots = [
			...CONTINUATION_STORES,
			...CONTINUATION_TREES.filter(
				(name) => lstatSync(join(inherited, name), { throwIfNoEntry: false }) !== undefined
			),
			...purgeRecords
		];
		const { files } = inspectMaterial(inherited, roots, true, CONTINUATION_TREES);
		compareFileDigests(files, receipt.files, CONTINUATION_RECEIPT);
		const checks = objectOf(readJsonFile(join(inherited, 'checks.json'), 'inherited checks.json'));
		compareFileDigests(
			files,
			fileDigestsOf(checks.archivedFiles, 'inherited checks.json'),
			'inherited checks.json'
		);
		for (const name of readdirSync(inherited))
			if (
				!roots.some((root) => root === name) &&
				name !== 'checks.json' &&
				name !== 'introspect.json'
			)
				throw new Error(`unexpected inherited archival material ${name}`);
		const introspect = join(inherited, 'introspect.json');
		if (typeof checks.introspectSha256 !== 'string' || !digestPattern.test(checks.introspectSha256))
			throw new Error('inherited checks.json needs an introspect.json SHA-256');
		regularFile(introspect, 'inherited introspect.json');
		if (checks.introspectSha256 !== sha256File(introspect))
			throw new Error('inherited introspect.json SHA-256 differs');
		return inherited;
	} catch (error) {
		throw new Error(`${label} failed verification: ${(error as Error).message}`, { cause: error });
	}
}
