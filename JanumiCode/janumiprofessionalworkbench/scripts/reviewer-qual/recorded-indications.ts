// ⭐⭐ `JAN-EXEC` Phase 7, package Z2b — D54 (`REG-D-146`; `DESIGN-data-flow-order-and-deliverable-review.md` §12.6, revision 9) —
// THE STATIC SOURCE: the potential indications the gate and the qualification read, from D54's committed records and never from a
// model (`docs/tracking/reviewer-qualification/decision-model/v13.ndjson`, `probes.ndjson`; the records script's format,
// `decision-model-records.ts`).
//   · Each request's body is the product's own (`decisionModelBody`, with the records' model and the review's material); its score
//     is the record whose `bodySha256` is that body's sha256 — the same bytes the product's client sent when the record was made.
//   · ⛔ A request with no record refuses the review: never a fallback score, never 0.00 (D54: the gate runs no model).
//   · ⛔ A body two records score differently is refused too: the records contradict themselves.
//   · ⭐⭐ Z2b phase 1b — D54 restated (`REG-D-146`; ~~to be filed in d48 as~~ filed in d48 as `REG-F-611`) — A BODY RECORDED REFUSED (HTTP 413, a request
//     the server refused as too large, recorded as returned) answers the review with the client's own refusal words, made by the
//     client's own formatter from the recorded status and answer (`refusedRequestReason`), never a copy of them. ⛔ A body recorded
//     both scored and refused, or refused twice with two answers, is a contradiction; a refused request is admitted only with
//     status 413 and its body hash (`refusedRequestOf`, which the records script reads its own file by too).
//   · ⛔ Each file's `IDENTITY` line is read first; the files must agree on model, digest and server version, and that identity must
//     be the one the product is held to (`DECISION_MODEL_RECORDS_IDENTITY`) — records of any other identity are refused, never read.
// ⭐ The source reports that identity (`DecisionModelRecords.identity`), which the RUN line records beside the candidate.
//   · ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — §20 (the sponsor's choice, *"Record on 0.40.16, labelled"*): ~~BESIDE THE ORIGINAL FILES, ONE
//     FILE MORE, `probes-0.40.16.ndjson`, read under its OWN identity — the records' model and digest on server version 0.40.16, which its
//     name labels — and refused, never read, where its identity is any other, where it holds a body another file holds, or where a
//     further file appears in the folder.~~ The originals are read as before, under `DECISION_MODEL_RECORDS_IDENTITY`. Each score the
//     reader gives carries the server version of the file that holds it (`DecisionModelRecords.scoreVersions`). ⭐ §24 ruling 1: the
//     ~~second file gives~~ labelled files give the reader BODIES ALONE — its scores and its refused requests — its lines joining neither
//     `entries` nor `refusedEntries`; and it is the probes' file, so a line of any other kind refuses the read.
//   · ⭐⭐ RESTATED 2026-12-06 (`JAN-EXEC` Phase 7, package L18, round 3a — design D105; `REG-D-222`) — ONE LABELLED FILE PER SERVER
//     VERSION: beside the originals, any number of files named `probes-<version>.ndjson`, each for a version the one rule accepts
//     (`isSameOrLaterVersion`) other than the records' own — `labelledRecordsFiles`, the one definition the records script's list of
//     committed files uses too. The originals are read first, `v13.ndjson` then `probes.ndjson`, under the records' identity; the
//     labelled files follow in ascending version order by the one rule, never by their names' text, each under its own identity — the
//     records' model and digest, on its name's version. ⛔ Each of these refuses the whole read, naming the file: an `.ndjson` file
//     named otherwise; a labelled file whose version is not accepted, or is the records' own; a labelled file whose identity line is
//     not its name's; ~~a body any two files hold, originals or labelled, scored or refused~~ ⭐ RESTATED 2026-12-08 (package L18's landing
//     round; the review's finding `L18-01`, facts §184.3): a body a labelled file holds, scored or refused, that an original or an earlier
//     labelled file holds — the originals read together, as before D105 (D54; §20): a body they hold more than once is tallied once, and
//     one they score two ways, or score and refuse, or refuse with two answers, refuses the review that asks it (`recordedIndications`),
//     not the read; a labelled file holding a line that is not a probe's. What the reader returns lists the labelled files it read, in that
//     order (`DecisionModelRecords.labelled`).
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
	DECISION_MODEL_RECORDS_IDENTITY,
	identityWords,
	isSameOrLaterVersion,
	type DecisionModelRecordsIdentity
} from '../../apps/rph-demo/src/lib/server/assurance/decision-model-identity.js';
import { refusedRequestReason } from '../../apps/rph-demo/src/lib/server/assurance/decision-model-client.js';
import { decisionModelBody } from '../../apps/rph-demo/src/lib/server/assurance/decision-model-request.js';
import type { IndicationsSource } from '../../apps/rph-demo/src/lib/server/assurance/reasoning-review-validator.js';
// ⭐ L17c-1 (`REG-F-658`) — the one writer of a value, which cannot throw: the kind of a line that is not a string (`kindedLine`).
import { writtenValue } from '../../apps/rph-demo/src/lib/server/written-value.js';

/** Where D54's records are committed, and the files the gate reads, in their order. */
export const RECORDS_FOLDER = 'docs/tracking/reviewer-qualification/decision-model/';
export const RECORDS_FILES = ['v13.ndjson', 'probes.ndjson'] as const;
/**
 * ~~⭐⭐ §20 — THE RECORDS' SECOND FILE: the probe questions no original file holds, recorded on server version 0.40.16 (`REG-D-152`'s
 * server) by the records script's `probes-0.40.16` set, labelled by its name. One file, one version: any further file is refused.~~
 * ~~`export const LABELLED_RECORDS_FILE = 'probes-0.40.16.ndjson';`~~ ~~`export const LABELLED_RECORDS_SERVER_VERSION = '0.40.16';`~~
 * ⭐⭐ RETIRED 2026-12-06 (package L18, round 3a — D105; `REG-D-222`): ONE LABELLED FILE PER SERVER VERSION, each named
 * `probes-<version>.ndjson` for a version the one rule accepts other than the records' own (`labelledRecordsFiles`): the probe
 * questions no other records file holds, recorded on that version by the records script's `probes-<version>` set.
 */
const LABELLED_PREFIX = 'probes-';
const LABELLED_SUFFIX = '.ndjson';
/**
 * The identity a labelled file must hold: the records' model and digest, on its label's server version alone. ⭐⭐ D105 — ~~on
 * `LABELLED_RECORDS_SERVER_VERSION`~~ on the version its name labels, given (`labelOf`).
 */
export const labelledRecordsIdentity = (
	serverVersion: string,
	records: DecisionModelRecordsIdentity = DECISION_MODEL_RECORDS_IDENTITY
): DecisionModelRecordsIdentity => ({
	model: records.model,
	digest: records.digest,
	serverVersion
});

/** A records file's own name: its name after the last `/`, its folder aside. */
const ownName = (name: string): string => name.slice(name.lastIndexOf('/') + 1);

/**
 * ⭐⭐ D105 — A FILE'S LABEL: the text its own name holds between `probes-` and `.ndjson` (`probes-0.40.16.ndjson` → `0.40.16`) — or
 * `undefined` where its name is not so made. Whether the label reads as a version, and as one the records accept, is the one rule's to
 * say (`isLabelledVersion`), never this.
 */
export function labelOf(fileName: string): string | undefined {
	if (!fileName.startsWith(LABELLED_PREFIX) || !fileName.endsWith(LABELLED_SUFFIX)) return undefined;
	const label = fileName.slice(LABELLED_PREFIX.length, -LABELLED_SUFFIX.length);
	return label === '' ? undefined : label;
}

/**
 * ⭐⭐ D105 — WHETHER `label` IS A LABELLED FILE'S VERSION: one the one rule accepts (`isSameOrLaterVersion`) against the records'
 * version, other than the records' own — probes made on that belong in `probes.ndjson`.
 */
export const isLabelledVersion = (
	label: string | undefined,
	recordsVersion: string = DECISION_MODEL_RECORDS_IDENTITY.serverVersion
): label is string => label !== undefined && label !== recordsVersion && isSameOrLaterVersion(label, recordsVersion);

/** Two labelled files' versions in ascending order by the one rule, never by their text: `0.40.16` before `0.40.100`. */
const byVersion = (a: string, b: string): number => {
	if (a === b) return 0;
	return isSameOrLaterVersion(a, b) ? 1 : -1;
};

/**
 * ⭐⭐ D105 — THE LABELLED FILES AMONG `names` (each a file's name, its folder before it or not): each whose own name is
 * `probes-<version>.ndjson` for a version `isLabelledVersion` accepts, in ascending version order by the one rule. THE ONE DEFINITION of
 * the labelled files in the records folder: the reader reads these (`readDecisionModelRecords`; D53's evidence, `committedRecordsOnFile`),
 * and the records script's labelled set holds their bodies as committed (`labelledSetCommittedFiles`).
 */
export function labelledRecordsFiles(names: readonly string[], recordsVersion: string = DECISION_MODEL_RECORDS_IDENTITY.serverVersion): string[] {
	return names
		.flatMap((name) => {
			const label = labelOf(ownName(name));
			return isLabelledVersion(label, recordsVersion) ? [{ name, label }] : [];
		})
		.sort((a, b) => byVersion(a.label, b.label))
		.map((f) => f.name);
}

/** The records, read: their one identity, each body's score, and the bodies two records score differently. */
export interface DecisionModelRecords {
	readonly identity: DecisionModelRecordsIdentity;
	readonly scores: ReadonlyMap<string, number>;
	readonly contradicted: ReadonlySet<string>;
	/** ⭐ Z2b phase 1b — each body recorded refused by the server (HTTP 413), with the server's answer as it arrived. */
	readonly refused: ReadonlyMap<string, RecordedRefusal>;
	/** ⭐ Z2b phase 1b — the bodies a refusal contradicts: recorded scored too, or refused again with another answer. */
	readonly refusalContradicted: ReadonlySet<string>;
	/** ⭐ Z3 — D53 — the entries the records hold, by their kind and id (`CASE W12-CLEAN`, `PROBE T-NO-FENCE`). */
	readonly entries: ReadonlySet<string>;
	/**
	 * ⭐⭐ Z3 phase 2 — D53 (the lead's reading, for d49) — THE ENTRIES WHOSE LINE RECORDS THEIR REVIEW REFUSED, each with its
	 * words: the server's refusal of a request (`refusedRequest`, in the client's own words, `refusedRequestReason`), or a refusal
	 * before any request (`refused`). Such an entry is held, but holds no review: the validator refuses it before any reviewer call.
	 */
	readonly refusedEntries: ReadonlyMap<string, string>;
	/** ⭐⭐ §20 — each scored body's server version: the version of the file that holds it. */
	readonly scoreVersions: ReadonlyMap<string, string>;
	/**
	 * ⭐⭐ §20 — ~~the second file, read beside the originals under its own identity, where there is one: its name and that identity.~~
	 * ⭐⭐ D105 — the labelled files read beside the originals, each under its own identity, where there is one: each by its name and that
	 * identity, in the order they were read — ascending version order (`labelledRecordsFiles`).
	 */
	readonly labelled?: readonly { readonly name: string; readonly identity: DecisionModelRecordsIdentity }[];
}
export type RecordsRead = DecisionModelRecords | { readonly refusal: string };

const sha256 = (s: string): string => createHash('sha256').update(s, 'utf8').digest('hex');
const SHA = /^[0-9a-f]{64}$/;

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package Z2b phase 1b — D54 restated (`REG-D-146`; ~~to be filed in d48 as~~ filed in d48 as `REG-F-611`) — A REQUEST THE SERVER
 * REFUSED, AS A RECORD LINE HOLDS IT (`decision-model-records.ts`): its key, kind and body sha256, the status — 413, the one refusal
 * recorded — and the server's answer as it arrived, from which the client's formatter makes the refusal's words. ⭑ A line holds at
 * most one: the client stops a review at its first refusal, and the questions answered before it stand beside it.
 */
export interface RecordedRefusal {
	readonly key: string;
	readonly kind: 'check' | 'statement';
	readonly bodySha256: string;
	readonly status: 413;
	readonly response: string;
}
/** What a malformed refused request is refused with, after the file's name and line. */
export const MALFORMED_REFUSED_REQUEST = 'holds a refused request that is no 413 with its key, kind, body hash and the server’s answer (D54)';

/**
 * ⭐ Z2b phase 1b — A RECORD LINE'S REFUSED REQUEST, READ: none (`undefined`), the request, or `null` where it is malformed — a status
 * other than 413, no body hash, no key, another kind, an answer that is no text; or beside a refusal before any request, or a key the
 * line also scores. ⛔ Both readers of the format refuse a malformed one: the static source, and the records script reading its own
 * file to resume.
 */
export function refusedRequestOf(entry: { readonly refusedRequest?: unknown; readonly refused?: unknown; readonly questions?: unknown }): RecordedRefusal | null | undefined {
	if (!('refusedRequest' in entry)) return undefined;
	const r = entry.refusedRequest as Partial<Record<keyof RecordedRefusal, unknown>> | null;
	if (typeof r !== 'object' || r === null || Array.isArray(r) || 'refused' in entry) return null;
	if (typeof r.key !== 'string' || r.key === '' || (r.kind !== 'check' && r.kind !== 'statement')) return null;
	if (typeof r.bodySha256 !== 'string' || !SHA.test(r.bodySha256) || r.status !== 413 || typeof r.response !== 'string') return null;
	const answered = Array.isArray(entry.questions) ? (entry.questions as { key?: unknown }[]).map((q) => q.key) : [];
	if (answered.includes(r.key)) return null;
	return { key: r.key, kind: r.kind, bodySha256: r.bodySha256, status: 413, response: r.response };
}

/** One entry line of a records file, as JSON.parse returns it. */
type RecordLine = { kind?: unknown; id?: unknown; questions?: unknown; refusedRequest?: unknown; refused?: unknown };

/**
 * One entry line (`n` its index after the identity line), parsed: its entry name added to `entries` and its questions to
 * `questions` — or why it cannot be read.
 */
function entryOf(line: string, name: string, n: number, questions: { sha: string; score: number }[], entries: string[]): RecordLine | string {
	let entry: RecordLine;
	try {
		entry = JSON.parse(line) as typeof entry;
	} catch {
		return `${name} line ${n + 2} is no JSON`;
	}
	if (!Array.isArray(entry.questions)) return `${name} line ${n + 2} holds no questions`;
	if ((entry.kind === 'CASE' || entry.kind === 'PROBE') && typeof entry.id === 'string') entries.push(`${entry.kind} ${entry.id}`);
	for (const q of entry.questions as { bodySha256?: unknown; score?: unknown }[]) {
		if (typeof q.bodySha256 !== 'string' || !SHA.test(q.bodySha256) || typeof q.score !== 'number' || !Number.isFinite(q.score) || q.score < 0 || q.score > 1)
			return `${name} line ${n + 2} holds a question that is no body hash and probability`;
		questions.push({ sha: q.bodySha256, score: q.score });
	}
	return entry;
}

/** An entry's review refused, in the refusal's own words: its refused request's, else its refusal before any request, else none. */
function entryRefusalWords(refusal: RecordedRefusal | undefined, entry: RecordLine): string | undefined {
	if (refusal !== undefined) return refusedRequestReason(refusal.key, refusal.status, refusal.response);
	if (typeof entry.refused === 'string') return entry.refused;
	return undefined;
}

/** One file's lines, parsed: its identity and every question of its entries — or why it cannot be read. */
function parsed(
	name: string,
	text: string
): { identity: DecisionModelRecordsIdentity; questions: { sha: string; score: number }[]; refused: RecordedRefusal[]; entries: string[]; refusedEntries: [string, string][] } | string {
	const lines = text.split('\n').filter((l) => l.trim() !== '');
	let head: Record<string, unknown>;
	try {
		head = JSON.parse(lines[0] ?? '{}') as Record<string, unknown>;
	} catch {
		return `${name} does not begin with its IDENTITY line (D54)`;
	}
	if (head.kind !== 'IDENTITY' || typeof head.model !== 'string' || typeof head.digest !== 'string' || typeof head.serverVersion !== 'string')
		return `${name} does not begin with its IDENTITY line (D54)`;
	const questions: { sha: string; score: number }[] = [];
	const refused: RecordedRefusal[] = [];
	const entries: string[] = [];
	const refusedEntries: [string, string][] = [];
	for (const [n, line] of lines.slice(1).entries()) {
		const entry = entryOf(line, name, n, questions, entries);
		if (typeof entry === 'string') return entry;
		// ⭐ Z2b phase 1b — and the request the server refused, where the line holds one.
		const refusal = refusedRequestOf(entry);
		if (refusal === null) return `${name} line ${n + 2} ${MALFORMED_REFUSED_REQUEST}`;
		if (refusal !== undefined) refused.push(refusal);
		// ⭐ Z3 phase 2 — and the entry's review refused, where its line records it so, in the refusal's own words.
		const why = entryRefusalWords(refusal, entry);
		if (why !== undefined && (entry.kind === 'CASE' || entry.kind === 'PROBE') && typeof entry.id === 'string') refusedEntries.push([`${entry.kind} ${entry.id}`, why]);
	}
	return { identity: { model: head.model, digest: head.digest, serverVersion: head.serverVersion }, questions, refused, entries, refusedEntries };
}

const sameIdentity = (a: DecisionModelRecordsIdentity, b: DecisionModelRecordsIdentity): boolean =>
	a.model === b.model && a.digest === b.digest && a.serverVersion === b.serverVersion;

/** A records file as the refusal for files that disagree names it: its name, then its identity in words. */
const fileIdentityWords = (r: { readonly name: string; readonly file: { readonly identity: DecisionModelRecordsIdentity } }): string =>
	`${r.name} ${identityWords(r.file.identity)}`;

/** Each question's score by its body's sha256, into `scores`; a body two questions score differently, into `contradicted`. */
function tallyScores(
	ok: readonly { readonly file: { readonly questions: readonly { sha: string; score: number }[] } }[],
	scores: Map<string, number>,
	contradicted: Set<string>
): void {
	for (const r of ok)
		for (const q of r.file.questions) {
			const had = scores.get(q.sha);
			if (had !== undefined && had !== q.score) contradicted.add(q.sha);
			else scores.set(q.sha, q.score);
		}
}

/** ⭐⭐ D105 — files beside the originals that are no labelled file's, by name: the read refused, none of them read (D54; §20). */
const furtherFilesRefusal = (names: readonly string[]): string =>
	`the records folder holds a further file: ${names.join(', ')} — beside ${RECORDS_FILES.join(', ')} and the files named probes-<version>.ndjson no records file is read (D54; §20; D105)`;

/**
 * ⭐⭐ D105 — THE FILES BESIDE THE ORIGINALS, BY NAME, BEFORE ANY FILE IS READ: each not among the labelled files (`read`, which
 * `labelledRecordsFiles` gives) refuses the whole read — every one whose own name is not `probes-<version>.ndjson`, together, as a further
 * file; else the first named for the records' own version, or for one the one rule does not accept, in the lead's words (facts §164.5
 * (c)). `undefined` where every file beside the originals is a labelled file. ⭐⭐ The one check of those names: `committedRecords`
 * makes it before it opens any file in the folder, and the reader makes it again for its direct callers (the lead's amendment of round
 * 3a, step 2, facts §168.4 (1)).
 */
function besideRefusal(names: readonly string[], read: ReadonlySet<string>, recordsVersion: string): string | undefined {
	const refused = names.filter((name) => !read.has(name)).map((name) => ({ name, label: labelOf(ownName(name)) }));
	const further = refused.filter((f) => f.label === undefined).map((f) => f.name);
	if (further.length > 0) return furtherFilesRefusal(further);
	const [first] = refused;
	if (first?.label === undefined) return undefined;
	if (first.label === recordsVersion) return `${first.name} is labelled ${first.label}, the records’ own version: probes made on it belong in probes.ndjson (D105)`;
	return `${first.name} is labelled ${first.label}, not a version later than the records’ ${recordsVersion}: a labelled file holds probes made on a later version (D105; REG-D-222)`;
}

/**
 * ⭐ READ RECORDS FILES (their text, by name) — held to `expected`, the identity the product is held to. Every file's identity line
 * is read before any of its scores, and records of another identity are refused, never read.
 * ⭐⭐ D105 — AND `beside`, THE FILES BESIDE THE ORIGINALS: their names checked first, before any file is read (`besideRefusal`); then,
 * after the originals, each labelled file in ascending version order (`labelledRecordsFiles`), under its own identity
 * (`withLabelledFiles`). ~~`labelled?: { name, text }`, the one second file~~
 */
export function readDecisionModelRecords(
	files: readonly { readonly name: string; readonly text: string }[],
	expected: DecisionModelRecordsIdentity = DECISION_MODEL_RECORDS_IDENTITY,
	beside: readonly { readonly name: string; readonly text: string }[] = []
): RecordsRead {
	if (files.length === 0) return { refusal: 'no decision-model records were found (D54)' };
	const names = beside.map((f) => f.name);
	const inOrder = labelledRecordsFiles(names, expected.serverVersion);
	const misnamed = besideRefusal(names, new Set(inOrder), expected.serverVersion);
	if (misnamed !== undefined) return { refusal: misnamed };
	const read = files.map((f) => ({ name: f.name, file: parsed(f.name, f.text) }));
	const bad = read.find((r) => typeof r.file === 'string');
	if (bad) return { refusal: bad.file as string };
	const ok = read as { name: string; file: Exclude<ReturnType<typeof parsed>, string> }[];
	const first = ok[0]!.file.identity;
	if (!ok.every((r) => sameIdentity(r.file.identity, first)))
		return { refusal: `the records disagree on their identity: ${ok.map((r) => fileIdentityWords(r)).join('; ')}` };
	if (!sameIdentity(first, expected))
		return {
			refusal: `the records were made on ${identityWords(first)}, not the identity the product is held to: ${identityWords(expected)} (D51; REG-F-608)`
		};
	const scores = new Map<string, number>();
	const contradicted = new Set<string>();
	const entries = new Set(ok.flatMap((r) => r.file.entries));
	const refusedEntries = new Map(ok.flatMap((r) => r.file.refusedEntries));
	tallyScores(ok, scores, contradicted);
	// ⭐ Z2b phase 1b — each body recorded refused; one also scored, or refused again with another answer, contradicts itself.
	const refused = new Map<string, RecordedRefusal>();
	const refusalContradicted = new Set<string>();
	for (const r of ok)
		for (const q of r.file.refused) {
			const had = refused.get(q.bodySha256);
			if (scores.has(q.bodySha256) || (had !== undefined && (had.status !== q.status || had.response !== q.response)))
				refusalContradicted.add(q.bodySha256);
			else refused.set(q.bodySha256, q);
		}
	// ⭐⭐ §20 — each score's server version: the originals', the one they share.
	const scoreVersions = new Map([...scores.keys()].map((sha) => [sha, first.serverVersion]));
	const originals: DecisionModelRecords = { identity: first, scores, contradicted, refused, refusalContradicted, entries, refusedEntries, scoreVersions };
	// ⭐⭐ D105 — ~~`labelled === undefined ? originals : withLabelledFile(originals, ok, labelled, expected)`~~ the labelled files, in version order.
	const byName = new Map(beside.map((f) => [f.name, f]));
	return withLabelledFiles(originals, ok, inOrder.map((name) => byName.get(name)!), expected);
}

/** An identity in words with its digest WHOLE: a digest that differs past its first twelve characters is named so. */
const wholeIdentityWords = (i: DecisionModelRecordsIdentity): string => `${i.model} ${i.digest} on Ollama ${i.serverVersion}`;

/** ⭐ §24 ruling 1 — the first line after a file's IDENTITY line whose kind is not PROBE: its number (as `parsed` counts) and its kind. */
function kindOtherThanProbe(text: string): { readonly line: number; readonly kind: unknown } | undefined {
	const lines = text.split('\n').filter((l) => l.trim() !== '');
	for (const [n, line] of lines.slice(1).entries()) {
		const kind = (JSON.parse(line) as { kind?: unknown }).kind;
		// ⭐ L17c-1 (`REG-F-658`) — ~~`return { line: n + 2, kind: String(kind) };`~~, whose `String` threw on a kind nested past what it joins, and made
		// `[object Object]` of an object, naming no kind the line holds: the kind as read, written where the refusal names it (`kindedLine`).
		if (kind !== 'PROBE') return { line: n + 2, kind };
	}
	return undefined;
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — `REG-F-658` (the lead's remedy; roadmap L17c-1, row 1; the lead's answer 4 to round 1b) — A LINE, BY ITS
 * KIND, as the refusal names it: a kind that is a string as before (`a CASE line`); any other written by the one writer (`writtenValue`), so an object
 * reads as its JSON (`a line whose kind is {"of":"CASE"}`) and a value it cannot write is said to be one — never thrown where it was to be named.
 */
const kindedLine = (kind: unknown): string =>
	typeof kind === 'string' ? `a ${kind} line` : `a line whose kind is ${writtenValue(kind)}`;

/** Every body a parsed file holds — scored or refused — each with the file that holds it. */
const bodiesHeld = (file: { readonly questions: readonly { sha: string }[]; readonly refused: readonly RecordedRefusal[] }): string[] => [
	...file.questions.map((q) => q.sha),
	...file.refused.map((q) => q.bodySha256)
];

/**
 * ⭐⭐ D105 — THE LABELLED FILES, READ AFTER THE ORIGINALS, EACH IN TURN IN THE ORDER GIVEN — `labelledRecordsFiles`' order, ascending by
 * version — under its own identity (`withLabelledFile`). Every body the originals hold is held from the start, and each labelled file's
 * bodies join them once it is read, so ~~a body any two files hold~~ ⭐ (RESTATED 2026-12-08, `L18-01`, facts §184.3) a body a labelled file
 * holds that the originals or an earlier labelled file hold refuses the read, naming the later file and the earlier that holds it. A body
 * both originals hold is no refusal here: they are read together, as before D105 (`readDecisionModelRecords`). The first refusal is the
 * read's.
 */
function withLabelledFiles(
	originals: DecisionModelRecords,
	read: readonly { readonly name: string; readonly file: Exclude<ReturnType<typeof parsed>, string> }[],
	labelled: readonly { readonly name: string; readonly text: string }[],
	expected: DecisionModelRecordsIdentity
): RecordsRead {
	const holders = new Map<string, string>();
	for (const r of read) for (const sha of bodiesHeld(r.file)) if (!holders.has(sha)) holders.set(sha, r.name);
	return labelled.reduce<RecordsRead>((records, file) => ('refusal' in records ? records : withLabelledFile(records, holders, file, expected)), originals);
}

/**
 * ⭐⭐ §20 — ~~THE SECOND FILE~~ ⭐⭐ D105 — A LABELLED FILE, READ BESIDE THE ORIGINALS, UNDER ITS OWN IDENTITY: the records' model and digest
 * on its label's server version (`labelledRecordsIdentity`, ~~`LABELLED_RECORDS_SERVER_VERSION`~~ the version its name labels). ⛔ Refused,
 * never read: another identity; a body another file holds (each body is held by one file, so no score is read on two versions at once) —
 * ⭐⭐ D105 — `holders`, each body held by the originals and the labelled files read before it, with the file that holds it, which this
 * file's bodies join once it is read. Its questions and refusals are tallied as the originals' are, its scores carrying its version.
 * ⭐ §24 ruling 1 — AND IT GIVES BODIES ALONE. A line of it records requests, not a review: its set asks only the bodies no file holds, and
 * each body once across entries, so no record tells whether a line holds its entry's whole review. So its lines join neither `entries`
 * nor `refusedEntries` — those are the originals' alone — and whether a review is refused, and where, stays the static source's decision,
 * request by request over every file's bodies. ⛔ It is the probes' file (§20): a line of any kind but PROBE refuses the whole read, so
 * every case is scored from the originals.
 */
function withLabelledFile(
	originals: DecisionModelRecords,
	holders: Map<string, string>,
	labelled: { readonly name: string; readonly text: string },
	expected: DecisionModelRecordsIdentity
): RecordsRead {
	const file = parsed(labelled.name, labelled.text);
	if (typeof file === 'string') return { refusal: file };
	// ⭐⭐ D105 — ~~`labelledRecordsIdentity(expected)`~~ on the version its name labels: a labelled file's, `readDecisionModelRecords` has checked.
	const own = labelledRecordsIdentity(labelOf(ownName(labelled.name))!, expected);
	if (!sameIdentity(file.identity, own))
		return {
			refusal: `${labelled.name} was made on ${wholeIdentityWords(file.identity)}, not the identity its label names: ${wholeIdentityWords(own)} — the records’ model and digest, on another server version alone (D54; §20)`
		};
	const foreign = kindOtherThanProbe(labelled.text);
	if (foreign !== undefined)
		return {
			// ⭐ L17c-1 (`REG-F-658`) — ~~`is a ${foreign.kind} line`~~: the line by its kind (`kindedLine`), a kind that is not a string in the one writer's words.
			refusal: `${labelled.name} line ${foreign.line} is ${kindedLine(foreign.kind)}: the second file holds probe questions alone, and every case is scored from the originals (D54; §24 ruling 1)`
		};
	const repeated = bodiesHeld(file).find((sha) => holders.has(sha));
	if (repeated !== undefined)
		return {
			refusal: `${labelled.name} holds a body another file holds: ${repeated.slice(0, 12)}… in ${holders.get(repeated)} — each body is held by one file (D54; §20)`
		};
	// ⭐⭐ D105 — read: its bodies are held from here on, so a later labelled file holding one is refused, naming this one.
	for (const sha of bodiesHeld(file)) holders.set(sha, labelled.name);
	const scores = new Map(originals.scores);
	const contradicted = new Set(originals.contradicted);
	tallyScores([{ file }], scores, contradicted);
	const scoreVersions = new Map(originals.scoreVersions);
	for (const q of file.questions) scoreVersions.set(q.sha, own.serverVersion);
	// Its refusals beside its own scores, as the originals' are read: a body it scores and refuses, or refuses twice with two answers.
	const refused = new Map(originals.refused);
	const refusalContradicted = new Set(originals.refusalContradicted);
	for (const q of file.refused) {
		const earlier = refused.get(q.bodySha256);
		const clash = scores.has(q.bodySha256) || (earlier !== undefined && (earlier.status !== q.status || earlier.response !== q.response));
		if (clash) refusalContradicted.add(q.bodySha256);
		else refused.set(q.bodySha256, q);
	}
	return {
		identity: originals.identity,
		scores,
		contradicted,
		refused,
		refusalContradicted,
		// ⭐ §24 ruling 1 — the originals' alone: a line of ~~the second file~~ a labelled file records requests, not its entry's review (D105;
		// restated 2026-12-07).
		entries: originals.entries,
		refusedEntries: originals.refusedEntries,
		scoreVersions,
		// ⭐⭐ D105 — ~~`labelled: { name: labelled.name, identity: own }`~~ the labelled files read: those before it, then this one.
		labelled: [...(originals.labelled ?? []), { name: labelled.name, identity: own }]
	};
}

/**
 * ⭐⭐ THE STATIC SOURCE over records read: each request answered by the record of its body — or the review refused, naming why.
 */
export function recordedIndications(records: RecordsRead): IndicationsSource {
	return async (requests, material) => {
		if ('refusal' in records) return { refusal: records.refusal };
		const scores: Record<string, number> = {};
		for (const r of requests) {
			const sha = sha256(decisionModelBody(records.identity.model, material, r));
			if (records.contradicted.has(sha))
				return { refusal: `the records hold two scores for request ${r.key}’s body ${sha.slice(0, 12)}…: they contradict themselves` };
			// ⭐⭐ Z2b phase 1b — D54 restated — A BODY RECORDED REFUSED: the review refused as the client refused it, in the client's own
			// words from the recorded status and answer, at the request it refused — the questions after it never asked, as by the client.
			if (records.refusalContradicted.has(sha))
				return { refusal: `the records hold a refusal and another answer for request ${r.key}’s body ${sha.slice(0, 12)}…: they contradict themselves` };
			const refusal = records.refused.get(sha);
			if (refusal !== undefined) return { refusal: refusedRequestReason(r.key, refusal.status, refusal.response) };
			const score = records.scores.get(sha);
			if (score === undefined) return { refusal: `the records hold no score for request ${r.key} (its body ${sha.slice(0, 12)}…)` };
			scores[r.key] = score;
		}
		return { scores };
	};
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package Z3 — D53 — THE RECORDS AND THE FILES THEY WERE READ FROM: what a D53 run reads, and the sha256 of
 * each file, which the live re-derivation's evidence names (a record changed since, and the case is re-derived again).
 */
export interface RecordsOnFile {
	readonly read: RecordsRead;
	readonly files: readonly { readonly name: string; readonly sha256: string }[];
}

/**
 * ⭐ Z3 — D53 — the committed records under `root`, with their files' sha256 (`RecordsOnFile`). ⭐⭐ D105 — ~~the originals and
 * `LABELLED_RECORDS_FILE`~~ every file the read uses, in its order: the originals, then the labelled files in ascending version order
 * (`labelledRecordsFiles`), each where it is on file.
 */
export function committedRecordsOnFile(root: URL): RecordsOnFile {
	const files = [...RECORDS_FILES, ...labelledRecordsFiles(besideTheOriginals(root))].flatMap((f) => {
		const path = fileURLToPath(new URL(`${RECORDS_FOLDER}${f}`, root));
		return existsSync(path) ? [{ name: f, sha256: createHash('sha256').update(readFileSync(path)).digest('hex') }] : [];
	});
	return { read: committedRecords(root), files };
}

/**
 * ⭐⭐ §20 — ~~`furtherRecordsFiles`: the records files in the folder under `root` beside the originals and the second file: each refused,
 * never read.~~ ⭐⭐ D105 — the records files (`.ndjson`) in the folder under `root` beside the originals, by name, in their text's order:
 * the labelled files, and any other, which ~~the reader refuses~~ `committedRecords` refuses by its name before it opens any file
 * (`besideRefusal`; RESTATED 2026-12-07, the lead's amendment of round 3a, step 2, facts §168.4 (1)).
 */
function besideTheOriginals(root: URL): string[] {
	const folder = fileURLToPath(new URL(RECORDS_FOLDER, root));
	if (!existsSync(folder)) return [];
	const originals = new Set<string>(RECORDS_FILES);
	return readdirSync(folder)
		.filter((f) => f.endsWith('.ndjson') && !originals.has(f))
		.sort((a, b) => Number(a > b) - Number(a < b));
}

/**
 * ⭐ The committed records under `root` (a `file:` URL ending in `/`): both files, read and held to the product's identity — ⭐⭐ (§20) and
 * ~~the second file beside them where it is committed, read under its own identity; a further file refused, never read.~~ ⭐⭐ (D105) ~~every
 * other records file in the folder, handed to the reader beside them: each labelled file read under its own identity, in version order;
 * any other refusing the read, its records never read.~~ ⭐⭐ RESTATED 2026-12-07 (the lead's amendment of round 3a, step 2; facts §168.2
 * and §168.4 (1)) — the names of the records files beside them checked first, before any file in the folder is opened, the originals
 * included, by the one definition and in the reader's words (`besideRefusal`): a file named otherwise, or labelled for a version the
 * records do not accept, refuses the whole read by its name, never opened, as before D105. Then the originals are read, and the labelled
 * files alone are handed to the reader beside them, in the one definition's order (`labelledRecordsFiles`), each read under its own
 * identity.
 */
export function committedRecords(root: URL): RecordsRead {
	const besideNames = besideTheOriginals(root).map((f) => `${RECORDS_FOLDER}${f}`);
	const labelledNames = labelledRecordsFiles(besideNames, DECISION_MODEL_RECORDS_IDENTITY.serverVersion);
	const refusedBeside = besideRefusal(besideNames, new Set(labelledNames), DECISION_MODEL_RECORDS_IDENTITY.serverVersion);
	if (refusedBeside !== undefined) return { refusal: refusedBeside };
	const files: { name: string; text: string }[] = [];
	for (const f of RECORDS_FILES) {
		const path = fileURLToPath(new URL(`${RECORDS_FOLDER}${f}`, root));
		if (!existsSync(path)) return { refusal: `the committed decision-model records are absent: ${RECORDS_FOLDER}${f} (D54)` };
		files.push({ name: `${RECORDS_FOLDER}${f}`, text: readFileSync(path, 'utf8') });
	}
	const labelled = labelledNames.map((name) => ({ name, text: readFileSync(fileURLToPath(new URL(name, root)), 'utf8') }));
	return readDecisionModelRecords(files, DECISION_MODEL_RECORDS_IDENTITY, labelled);
}

/** The repository the scripts run in: two folders up from this file. */
const REPO_ROOT = new URL('../../', import.meta.url);
let committed: RecordsRead | undefined;

/**
 * ⭐⭐ THE COMMITTED RECORDS' SOURCE — what the fingerprint's probes and case prompts, the re-scoring and the qualification CLI read in
 * place of the placeholder (Z1's departure 8). ⚠ Not the negative control's dry run, whose crafted case is in no record
 * (`../phase7/negative-control.ts`). Read once a process, on its first question, so loading a script reads nothing.
 */
export const COMMITTED_INDICATIONS: IndicationsSource = async (requests, material) => {
	committed ??= committedRecords(REPO_ROOT);
	return recordedIndications(committed)(requests, material);
};

/** The committed records' identity, for the RUN line — or why the records cannot be read. */
export function committedRecordsIdentity(): DecisionModelRecordsIdentity | { readonly refusal: string } {
	const r = (committed ??= committedRecords(REPO_ROOT));
	return 'refusal' in r ? { refusal: r.refusal } : r.identity;
}
