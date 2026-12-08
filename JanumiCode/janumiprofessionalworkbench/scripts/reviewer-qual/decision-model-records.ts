// ⭐⭐ `JAN-EXEC` Phase 7, package Z2a — D54's RECORDS, MADE (`REG-D-146`; `DESIGN-data-flow-order-and-deliverable-review.md` §12.6,
// revision 9; roadmap §9b.5b, Z2 records and control 7) — EVERY QUESTION OF CASE SET v13 AND OF THE FINGERPRINT'S PROBES, ASKED OF
// THE DECISION MODEL THROUGH THE PRODUCT'S OWN CLIENT, ON ONE SERVER VERSION. Run outside the gate: free, local, and long.
//
// ⭑ WHAT IT ASKS: each case's or probe's review, built as the product's validator builds it (`reviewPrompt`), its requests sent by
// the product's client (`createDecisionModelClient`) — one cold request per check and per statement (D51). A review refused
// before any request (a probe past a bound of the measured section's room, or past a material's) makes none, and is recorded so.
// ⭑ WHAT IT WRITES (`docs/tracking/reviewer-qualification/decision-model/`), one file a set — `v13.ndjson`, `probes.ndjson` —
// each line one JSON object:
//   · first, `IDENTITY`: the model, its served digest and the server's version, once a file;
//   · then one `CASE` or `PROBE` line an entry: its id, then per question its key, kind, the sha256 of its exact body and its
//     full score as returned (JSON round-trip exact) — the lookup the static source of package Z2b makes, by body;
//     ⭐⭐ (Z2b phase 1b — D54 restated, `REG-D-146`; ~~to be filed in d48 as~~ filed in d48 as `REG-F-611`) and, for a review whose request the server
//     refused with HTTP 413 (a body past its 64 KiB limit), the refused request as returned (`refusedRequest`): its key, kind,
//     body sha256, the status and the server's answer as it arrived, after the questions answered before it — at most one, since
//     the client stops a review at its first refusal. The run goes on. ⛔ Every other refusal still stops it;
//   · and, for step 1's two controls (`W12-CSV-RR-08`, `W12-CSV-CLEAN`), a `CONTROL` line: every question asked again, which
//     must equal the first exactly.
// ⛔ ITS STOPS — THE MEASURED CONDITION (`REG-F-608`): another model loaded, before the first request or by any request's record;
// the served digest or the server's version other than the file's, read before each entry and after the last; a review the
// client refuses ⭐ (Z2b phase 1b) for any reason but a request the server refused with HTTP 413; a control repeat that differs;
// ⭐ a line of its own file whose refused request is malformed (`refusedRequestOf`). A stopped entry writes nothing: the file holds
// only whole entries.
// ⭑ IT RESUMES: an entry the file holds is not asked again. And before the first request it prints how many it will make, and
// the time they take at 16.3 s a request (the later check's median on Ollama 0.40.15).
//
// usage: bun --conditions=source scripts/reviewer-qual/decision-model-records.ts --server <address> --model <name>
//          --digest <12 or more hexadecimal characters> [--set v13|probes|both|~~probes-0.40.16~~probes-<version>]
// ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — §20 (the sponsor's choice, *"Record on 0.40.16, labelled"*) — `--set probes-0.40.16`, THE
// RECORDS' SECOND FILE (`makeLabelledRecords`): only the probe questions no committed file holds BY BODY are asked, through the product's
// client unchanged (D63), into `probes-0.40.16.ndjson`, its identity the records' model and digest on server version 0.40.16; it prints
// its plan before the first request, and stops on any served digest but the records' or any server version but its own file's, read at
// the start, before each entry it asks and after the last.
// ⭐⭐ RESTATED 2026-12-06 (`JAN-EXEC` Phase 7, package L18, round 3a — design D105; `REG-D-222`) — `--set probes-<version>`, A LABELLED
// SET NAMED BY ITS VERSION: any version the one rule accepts (`isSameOrLaterVersion`) but the records' own; any other set is refused with
// the usage line, exit 2, before any request. The run is made on its set's version alone: its file `probes-<version>.ndjson`, its
// identity the records' model and digest on that version, and its own client accepting no version but its file's
// (`acceptsLaterVersions: false`). ~~It asks each probe question no committed file holds by body — the originals and every other labelled
// file (`labelledSetCommittedFiles`, by the reader's one definition of them) — nor the file itself.~~
// ⭐⭐ RESTATED 2026-12-07 (`JAN-EXEC` Phase 7, package L18, round 3a, step 4 — design D105 amended; `REG-F-715`) — THE PLAN STOPS WHERE
// THE READER STOPS, BY ONE DEFINITION (`labelledRecordsPlan`, which the lead's check before a run calls too): it asks each probe's
// questions in the order its review asks them, each that no committed file — the originals and every other labelled file
// (`labelledSetCommittedFiles`, by the reader's one definition of them) — nor the file itself holds by body; and it stops a probe at the
// first question a file holds refused, that question and every later one left out, since the reader refuses the review there and reads
// none after it.
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ReasoningReviewInput } from '@janumipwb/rph-assurance';
import {
	createDecisionModelClient,
	refusedRequestReason,
	type DecisionModelBounds
} from '../../apps/rph-demo/src/lib/server/assurance/decision-model-client.js';
import {
	reviewPrompt,
	type IndicationExchange,
	type IndicationRequest,
	type IndicationsResult
} from '../../apps/rph-demo/src/lib/server/assurance/reasoning-review-validator.js';
import { decisionModelBody } from '../../apps/rph-demo/src/lib/server/assurance/decision-model-request.js';
import {
	isLabelledVersion,
	labelledRecordsFiles,
	labelledRecordsIdentity,
	labelOf,
	MALFORMED_REFUSED_REQUEST,
	RECORDS_FILES,
	refusedRequestOf,
	type RecordedRefusal
} from './recorded-indications.js';

/** One review whose questions are asked: a case of the set, or a probe of the fingerprint. */
export interface RecordsEntry {
	readonly kind: 'CASE' | 'PROBE';
	readonly id: string;
	readonly input: ReasoningReviewInput;
}

/** One question of a record line. */
export interface RecordedQuestion {
	readonly key: string;
	readonly kind: 'check' | 'statement';
	readonly bodySha256: string;
	readonly score: number;
}

/** The identity a file's records were made on. */
export interface RecordsIdentity {
	readonly model: string;
	readonly digest: string;
	readonly serverVersion: string;
}

export interface RecordsRun {
	readonly server: string;
	readonly model: string;
	/** The digest the model must be served with: 12 hexadecimal characters or more (`733585a9ebb6`). */
	readonly digest: string;
	/** The file the records go to, and the set it holds (`v13`, `probes`). */
	readonly file: string;
	readonly set: string;
	readonly entries: readonly RecordsEntry[];
	/** The entries asked twice, whose repeat must equal their first asking exactly. */
	readonly controls: readonly string[];
	readonly log: (line: string) => void;
	/** For tests: the client's bounds, shortened. */
	readonly bounds?: Partial<DecisionModelBounds>;
}

/** The later check's median on Ollama 0.40.15 (`d46-facts.md` §7): the time a request is planned at. */
export const SECONDS_A_REQUEST = 16.3;

const sha256 = (s: string): string => createHash('sha256').update(s, 'utf8').digest('hex');

/** Why a run stopped. */
class Stopped extends Error {}

/** The server's own word on the model: its served digest and the server's version — or why it cannot be had. */
async function identityOf(server: string, model: string): Promise<RecordsIdentity> {
	const get = async (path: string): Promise<Record<string, unknown>> => {
		const res = await fetch(`${server}${path}`, { signal: AbortSignal.timeout(60_000) });
		if (!res.ok) throw new Stopped(`STOPPED: the server answered ${path} with HTTP ${res.status}`);
		return (await res.json()) as Record<string, unknown>;
	};
	const models = (await get('/api/tags')).models;
	const entry = (Array.isArray(models) ? models : []).find((m) => (m as { name?: unknown } | null)?.name === model) as
		| { readonly digest?: unknown }
		| undefined;
	if (entry === undefined || typeof entry.digest !== 'string') throw new Stopped(`STOPPED: the server serves no model named ${model}`);
	return { model, digest: entry.digest, serverVersion: String((await get('/api/version')).version) };
}

/** The models the server holds other than `model` (`/api/ps`, each by its `name`, or else its `model`). */
async function othersLoaded(server: string, model: string): Promise<string[]> {
	const res = await fetch(`${server}/api/ps`, { signal: AbortSignal.timeout(60_000) });
	const models = ((await res.json()) as { models?: unknown }).models;
	return (Array.isArray(models) ? models : [])
		.map((m) => {
			const r = (m ?? {}) as { readonly name?: unknown; readonly model?: unknown };
			return String(r.name || r.model);
		})
		.filter((m) => m !== model);
}

/** The requests a review makes, asked of no model: none where it is refused before any request. */
export async function plannedRequests(input: ReasoningReviewInput): Promise<readonly IndicationRequest[]> {
	let asked: readonly IndicationRequest[] = [];
	try {
		await reviewPrompt(input, async (requests) => {
			asked = requests;
			return { scores: Object.fromEntries(requests.map((r) => [r.key, 0])) };
		});
	} catch {
		return [];
	}
	return asked;
}

/** One review's questions asked through the product's client: its record line's questions, its refusal, or why it stopped. */
async function ask(
	run: RecordsRun,
	identity: RecordsIdentity,
	entry: RecordsEntry
): Promise<
	| { readonly questions: readonly RecordedQuestion[]; readonly refusedRequest?: RecordedRefusal }
	| { readonly refused: string }
> {
	const client = createDecisionModelClient({
		server: run.server,
		model: run.model,
		// ⭐⭐ Package L8 — D63 (`REG-D-152`): the version the file is made on, and none beside it. ⭐⭐ D105 (`REG-D-222`) — no
		// ~~`alsoAccepted: []`~~: no later version either (`acceptsLaterVersions: false`).
		identity: { digest: identity.digest, serverVersion: identity.serverVersion, acceptsLaterVersions: false },
		...(run.bounds ? { bounds: run.bounds } : {})
	});
	let kinds = new Map<string, 'check' | 'statement'>();
	let result: IndicationsResult | undefined;
	try {
		await reviewPrompt(entry.input, async (requests, material) => {
			kinds = new Map(requests.map((r) => [r.key, r.kind]));
			result = await client(requests, material);
			return result;
		});
	} catch (e) {
		// ⭑ Refused before any request — the room, the material, the fence: the review the product would refuse, recorded so.
		if (result === undefined) return { refused: e instanceof Error ? e.message : String(e) };
		// ⭐ Z2b phase 1b — a request the server refused with HTTP 413 is recorded as returned (`refusedAt413`); every other refusal stops.
		if ('refusal' in result && refusedAt413(result) === undefined)
			throw new Stopped(`STOPPED: ${entry.id}: the client refused its review: ${result.refusal}`);
		if (!('refusal' in result)) throw e;
	}
	const made = (result?.exchanges ?? []) as readonly IndicationExchange[];
	const crowded = made.find((x) => x.otherModels.length > 0);
	if (crowded) throw new Stopped(`STOPPED: ${entry.id}: another model was loaded when ${crowded.key} was sent (${crowded.otherModels.join(', ')})`);
	const questions = made.flatMap((x): RecordedQuestion[] =>
		x.outcome.kind === 'SCORED' ? [{ key: x.key, kind: kinds.get(x.key)!, bodySha256: sha256(x.body), score: x.outcome.score }] : []
	);
	const refused = result === undefined || !('refusal' in result) ? undefined : refusedAt413(result);
	if (refused === undefined) return { questions };
	return {
		questions,
		refusedRequest: { key: refused.key, kind: kinds.get(refused.key)!, bodySha256: sha256(refused.body), status: 413, response: refused.response }
	};
}

/**
 * ⭐⭐ Z2b phase 1b — D54 restated — THE REQUEST A REVIEW WAS REFUSED AT, WHERE THE SERVER REFUSED IT WITH HTTP 413: the client's last
 * exchange, its refusal exactly the client's own words for a 413 of that request and the answer it holds
 * (`refusedRequestReason`) — or `undefined` for any other refusal: another status, a request cut or unreached, an unload refused, a
 * score missing, an identity moved. ⭑ The words are compared whole, made by the client's formatter, so no other refusal reads as one.
 * ⭑ A 413 whose answer is empty is a 413 too, recorded with its answer empty: its words are the client's for that answer.
 */
function refusedAt413(result: { readonly refusal: string; readonly exchanges?: readonly IndicationExchange[] }): IndicationExchange | undefined {
	const last = result.exchanges?.at(-1);
	if (last === undefined || last.key === 'unload' || last.outcome.kind !== 'FAILED') return undefined;
	const words = refusedRequestReason(last.key, 413, last.response);
	return last.outcome.reason === words && result.refusal === words ? last : undefined;
}

/** Whether two askings of one review are exactly equal: the same questions, the same bodies, the same scores. */
const sameAsking = (a: readonly RecordedQuestion[], b: readonly RecordedQuestion[]): boolean => JSON.stringify(a) === JSON.stringify(b);

/**
 * ⭐⭐ MAKE THE RECORDS: every entry the file does not hold asked, each written whole, the controls asked twice. Stops — writing
 * nothing for the entry it stopped at — on another model loaded, an identity other than the file's, a refusal, a repeat that differs.
 */
export async function makeRecords(run: RecordsRun): Promise<{ readonly made: number; readonly requests: number; readonly stopped?: string }> {
	let made = 0;
	let requests = 0;
	try {
		if (!/^[0-9a-f]{12,64}$/.test(run.digest)) throw new Stopped(`STOPPED: ${JSON.stringify(run.digest)} is no digest of 12 to 64 hexadecimal characters`);
		const identity = await identityOf(run.server, run.model);
		if (!identity.digest.startsWith(run.digest))
			throw new Stopped(`STOPPED: ${run.model} is served with digest ${identity.digest.slice(0, 12)}, not ${run.digest}`);
		const crowd = await othersLoaded(run.server, run.model);
		if (crowd.length > 0) throw new Stopped(`STOPPED: another model is loaded (${crowd.join(', ')}): the records are made with none`);
		// ⭑ What the file holds already: its identity, and the entries and controls it has.
		const held = new Map<string, readonly RecordedQuestion[]>();
		const controlled = new Set<string>();
		if (existsSync(run.file)) {
			const lines = readFileSync(run.file, 'utf8').split('\n').filter((l) => l.trim() !== '');
			const head = JSON.parse(lines[0] ?? '{}') as Partial<RecordsIdentity> & { kind?: string };
			if (head.kind !== 'IDENTITY' || head.model !== identity.model || head.digest !== identity.digest || head.serverVersion !== identity.serverVersion)
				throw new Stopped(
					`STOPPED: ${run.file} was made on ${head.model} ${String(head.digest).slice(0, 12)} on Ollama ${head.serverVersion}; the server serves ` +
						`${identity.model} ${identity.digest.slice(0, 12)} on Ollama ${identity.serverVersion} (REG-F-608)`
				);
			for (const [n, line] of lines.slice(1).entries()) {
				const r = JSON.parse(line) as { kind: string; id: string; questions?: readonly RecordedQuestion[]; refusedRequest?: unknown };
				// ⭐ Z2b phase 1b — a refused request is admitted only in its form, as the static source admits it.
				if (refusedRequestOf(r) === null) throw new Stopped(`STOPPED: ${run.file} line ${n + 2} ${MALFORMED_REFUSED_REQUEST}`);
				if (r.kind === 'CONTROL') controlled.add(r.id);
				else held.set(r.id, r.questions ?? []);
			}
		}
		// ⭑ The plan, before the first request.
		let planned = 0;
		for (const e of run.entries) {
			const n = (await plannedRequests(e.input)).length;
			if (!held.has(e.id)) planned += n;
			if (run.controls.includes(e.id) && !controlled.has(e.id)) planned += n;
		}
		const hours = (planned * SECONDS_A_REQUEST) / 3600;
		run.log(
			`${run.set}: ${run.model} ${identity.digest.slice(0, 12)} on Ollama ${identity.serverVersion}; ${run.entries.length} entries, ` +
				`${held.size} already recorded; ${planned} requests to make, about ${hours.toFixed(1)} h at ${SECONDS_A_REQUEST} s a request`
		);
		if (!existsSync(run.file)) {
			mkdirSync(dirname(run.file), { recursive: true });
			writeFileSync(
				run.file,
				`${JSON.stringify({ kind: 'IDENTITY', set: run.set, ...identity, cold: 'one question a request; before each, /api/ps read until the model is absent; keep_alive 0 (D51)' })}\n`,
				'utf8'
			);
		}
		const same = async (when: string) => {
			const now = await identityOf(run.server, run.model);
			if (now.digest !== identity.digest || now.serverVersion !== identity.serverVersion)
				throw new Stopped(
					`STOPPED: ${when}, the server serves ${now.model} ${now.digest.slice(0, 12)} on Ollama ${now.serverVersion}, not the file's ` +
						`${identity.digest.slice(0, 12)} on Ollama ${identity.serverVersion} (REG-F-608)`
				);
		};
		for (const e of run.entries) {
			const wanted = !held.has(e.id);
			const repeat = run.controls.includes(e.id) && !controlled.has(e.id);
			if (!wanted && !repeat) continue;
			await same(`before ${e.id}`);
			let first = held.get(e.id);
			if (wanted) {
				const asked = await ask(run, identity, e);
				// ⭐ Z2b phase 1b — the refused request, where the server refused one with HTTP 413, after the questions answered before it.
				const line =
					'refused' in asked
						? { kind: e.kind, id: e.id, questions: [], refused: asked.refused }
						: { kind: e.kind, id: e.id, questions: asked.questions, ...(asked.refusedRequest ? { refusedRequest: asked.refusedRequest } : {}) };
				appendFileSync(run.file, `${JSON.stringify(line)}\n`, 'utf8');
				first = line.questions;
				made += 1;
				const refusedRequest = 'refusedRequest' in line ? line.refusedRequest : undefined;
				requests += line.questions.length + (refusedRequest ? 1 : 0);
				run.log(
					`${e.kind} ${e.id}: ${line.questions.length} question(s)${'refused' in line ? ' — refused before any request' : ''}` +
						(refusedRequest ? `, then request ${refusedRequest.key} refused by the server: HTTP ${refusedRequest.status}` : '')
				);
			}
			if (repeat) {
				const again = await ask(run, identity, e);
				const questions = 'refused' in again ? [] : again.questions;
				requests += questions.length;
				if (!sameAsking(first ?? [], questions)) throw new Stopped(`STOPPED: ${e.id}: the control's repeat differs from its first asking`);
				appendFileSync(run.file, `${JSON.stringify({ kind: 'CONTROL', id: e.id, questions })}\n`, 'utf8');
				run.log(`CONTROL ${e.id}: ${questions.length} question(s) asked again, exactly equal`);
			}
		}
		await same('after the last entry');
		run.log(`${run.set}: done — ${made} entries made, ${requests} requests`);
		return { made, requests };
	} catch (e) {
		if (!(e instanceof Stopped)) throw e;
		run.log(e.message);
		return { made, requests, stopped: e.message };
	}
}

/**
 * ⭐⭐ §20 — a run of ~~the records' second file's set~~ a labelled set (D105): a records run, and the committed files whose bodies it does
 * not ask again.
 */
export interface LabelledRecordsRun extends RecordsRun {
	readonly committed: readonly string[];
}

/**
 * ~~The second file's set, by name.~~ ~~`export const LABELLED_SET = 'probes-0.40.16';`~~ ⭐⭐ RETIRED 2026-12-06 (D105; `REG-D-222`): a
 * labelled set is named by its version, `probes-<version>`, and its file is `probes-<version>.ndjson`.
 * ⭐⭐ D105 — THE VERSION A LABELLED SET IS NAMED BY: its file's label (`labelOf`), where `isLabelledVersion` accepts it — a version the one
 * rule accepts, other than the records' own — or `undefined` for any other set.
 */
export const labelledSetVersion = (set: string): string | undefined => {
	const version = labelOf(`${set}.ndjson`);
	return isLabelledVersion(version) ? version : undefined;
};

/**
 * ⭐⭐ D105 (facts §164.5 (b), the lead's name) — THE LABELLED SET'S COMMITTED FILES: the paths, in `folder`, of the two originals, then of
 * every other labelled file the folder holds — the files the reader reads (`labelledRecordsFiles`, their one definition), in version
 * order — the set's own file left out. It reads names alone.
 */
export function labelledSetCommittedFiles(folder: string, set: string): readonly string[] {
	const own = `${set}.ndjson`;
	const others = labelledRecordsFiles(readdirSync(folder)).filter((f) => f !== own);
	return [...RECORDS_FILES, ...others].map((f) => join(folder, f));
}

/** ⭐ §20 — a review's requests and its material, asked of no model, with each request's body hash: none where it makes no request. */
async function questionsOf(
	input: ReasoningReviewInput,
	model: string
): Promise<{ readonly requests: readonly IndicationRequest[]; readonly material: string; readonly bodies: readonly string[] }> {
	let out: { requests: readonly IndicationRequest[]; material: string; bodies: readonly string[] } = { requests: [], material: '', bodies: [] };
	try {
		await reviewPrompt(input, async (requests, material) => {
			out = { requests, material, bodies: requests.map((r) => sha256(decisionModelBody(model, material, r))) };
			return { scores: Object.fromEntries(requests.map((r) => [r.key, 0])) };
		});
	} catch {
		// Refused before any request, its requests none; or after its requests were made, which stand.
	}
	return out;
}

/**
 * ⭐ §20 — every body a records file holds, ~~scored or refused,~~ ⭐⭐ (RESTATED 2026-12-07, D105 amended; `REG-F-715`) the scored kept
 * apart from the refused, so the plan can stop at a refused one (`labelledRecordsPlan`); and the ids of its entries — or, where `own` is
 * given and the file's identity line is another, the stop. A refused request out of its form stops the run, as the original set's resume
 * does.
 */
function heldBy(
	file: string,
	own?: RecordsIdentity
): { readonly scored: readonly string[]; readonly refused: readonly string[]; readonly ids: readonly string[] } {
	const lines = readFileSync(file, 'utf8').split('\n').filter((l) => l.trim() !== '');
	const head = JSON.parse(lines[0] ?? '{}') as Partial<RecordsIdentity> & { kind?: string };
	if (own !== undefined && (head.kind !== 'IDENTITY' || head.model !== own.model || head.digest !== own.digest || head.serverVersion !== own.serverVersion))
		throw new Stopped(
			`STOPPED: ${file} was made on ${head.model} ${String(head.digest).slice(0, 12)} on Ollama ${head.serverVersion}, not its set's ` +
				`${own.model} ${own.digest.slice(0, 12)} on Ollama ${own.serverVersion} (REG-F-608)`
		);
	const scored: string[] = [];
	const refused: string[] = [];
	const ids: string[] = [];
	for (const [k, text] of lines.slice(1).entries()) {
		const line = JSON.parse(text) as { kind?: string; id?: string; questions?: readonly RecordedQuestion[]; refusedRequest?: unknown };
		const refusal = refusedRequestOf(line);
		if (refusal === null) throw new Stopped(`STOPPED: ${file} line ${k + 2} ${MALFORMED_REFUSED_REQUEST}`);
		scored.push(...(line.questions ?? []).map((q) => q.bodySha256));
		if (refusal) refused.push(refusal.bodySha256);
		if (typeof line.id === 'string') ids.push(line.id);
	}
	return { scored, refused, ids };
}

/** ⭐ §20 — the questions `toAsk` of one review asked through the product's client, held to the file's identity alone: its record. */
async function askUnheld(
	run: LabelledRecordsRun,
	own: RecordsIdentity,
	id: string,
	toAsk: readonly IndicationRequest[],
	material: string
): Promise<{ readonly questions: readonly RecordedQuestion[]; readonly refusedRequest?: RecordedRefusal }> {
	const client = createDecisionModelClient({
		server: run.server,
		model: run.model,
		// ⭐⭐ D63 (`REG-D-152`): the version its file is made on, and none beside it. ⭐⭐ D105 (`REG-D-222`) — ~~`alsoAccepted: []`~~ no
		// later version either: the set's own version alone (`acceptsLaterVersions: false`).
		identity: { digest: own.digest, serverVersion: own.serverVersion, acceptsLaterVersions: false },
		...(run.bounds ? { bounds: run.bounds } : {})
	});
	const kinds = new Map(toAsk.map((r) => [r.key, r.kind]));
	const result = await client(toAsk, material);
	const exchanged = (result.exchanges ?? []) as readonly IndicationExchange[];
	const loaded = exchanged.find((x) => x.otherModels.length > 0);
	if (loaded) throw new Stopped(`STOPPED: ${id}: another model was loaded when ${loaded.key} was sent (${loaded.otherModels.join(', ')})`);
	const questions = exchanged.flatMap((x): RecordedQuestion[] =>
		x.outcome.kind === 'SCORED' ? [{ key: x.key, kind: kinds.get(x.key)!, bodySha256: sha256(x.body), score: x.outcome.score }] : []
	);
	if (!('refusal' in result)) return { questions };
	const at413 = refusedAt413(result);
	if (at413 === undefined) throw new Stopped(`STOPPED: ${id}: the client refused its review: ${result.refusal}`);
	return {
		questions,
		refusedRequest: { key: at413.key, kind: kinds.get(at413.key)!, bodySha256: sha256(at413.body), status: 413, response: at413.response }
	};
}

/**
 * ⭐⭐ D105 — a labelled set's identity: the records' model and digest, on the version its name gives (`labelledSetVersion`) — or the run
 * stopped before any request, for a set that names no labelled version.
 */
function labelledSetIdentity(set: string): RecordsIdentity {
	const version = labelledSetVersion(set);
	if (version === undefined)
		throw new Stopped(`STOPPED: ${set} names no labelled version: a labelled set is probes-<version>, a version the one rule accepts but the records’ own (D105)`);
	return labelledRecordsIdentity(version);
}

/**
 * ⭐⭐ D105 AMENDED 2026-12-07 (`REG-F-715`; the lead's; package L18, round 3a, step 4) — A LABELLED SET'S PLAN, BY ITS ONE DEFINITION:
 * what `makeLabelledRecords` asks, called after its identity checks, and what the lead's check before a run counts, given the run's
 * `entries`, its `committed` files, the set's own `file`, the set's identity `own` and the `model` — the inputs `main` gives the run.
 *   · What is held: every body the committed files hold, and the own file's bodies and entries where it exists, held to `own` — each
 *     file read by `heldBy`, whose stops are the plan's — the refused bodies kept apart from the scored ones.
 *   · Then each entry the own file does not hold by id: its questions in the order its review asks them, each body as the script sends
 *     it (`questionsOf`: the product's `reviewPrompt` and `decisionModelBody`, by `model`), up to the first whose body a file holds
 *     refused — that question and every later one left out, as the reader refuses the review there and reads none after it
 *     (`recordedIndications`); before it, a body held scored, or planned already, is not asked again. An entry with nothing to ask is not
 *     in the plan.
 * It returns each planned entry's questions to ask with its material, every body held (scored or refused, each once), and the count of
 * the requests the plan makes.
 */
export async function labelledRecordsPlan(
	entries: readonly RecordsEntry[],
	committed: readonly string[],
	file: string,
	own: RecordsIdentity,
	model: string
): Promise<{
	readonly plan: readonly { readonly entry: RecordsEntry; readonly toAsk: readonly IndicationRequest[]; readonly material: string }[];
	readonly held: ReadonlySet<string>;
	readonly count: number;
}> {
	// ⭑ What is held already: every body the committed files hold, and the file's own bodies and entries — the refused kept apart.
	const holdings = committed.map((f) => heldBy(f));
	const own0 = existsSync(file) ? heldBy(file, own) : { scored: [], refused: [], ids: [] };
	const every = [...holdings, own0];
	const refused = new Set(every.flatMap((h) => h.refused));
	const held = new Set([...every.flatMap((h) => h.scored), ...refused]);
	const done = new Set(own0.ids);
	// ⭑ The plan, before the first request: each entry's questions in order, up to the first a file holds refused; before it, a body held
	// scored or planned already skipped, a body planned once.
	const planned = new Set(held);
	const plan: { readonly entry: RecordsEntry; readonly toAsk: readonly IndicationRequest[]; readonly material: string }[] = [];
	for (const e of entries) {
		if (done.has(e.id)) continue;
		const q = await questionsOf(e.input, model);
		const toAsk: IndicationRequest[] = [];
		for (const [i, request] of q.requests.entries()) {
			const body = q.bodies[i]!;
			// ⭐ Where the reader stops: a body a file holds refused — it, and every question after it, left out.
			if (refused.has(body)) break;
			if (planned.has(body)) continue;
			planned.add(body);
			toAsk.push(request);
		}
		if (toAsk.length > 0) plan.push({ entry: e, toAsk, material: q.material });
	}
	return { plan, held, count: plan.reduce((sum, p) => sum + p.toAsk.length, 0) };
}

/**
 * ⭐⭐ §20 — MAKE THE RECORDS' ~~SECOND FILE~~ LABELLED FILE OF A SET (D105): ~~each entry's questions that no committed file — nor the
 * file itself — holds by body, asked in order, a body asked once; an entry the file holds by id, or with nothing unheld, asks nothing.~~
 * ⭐⭐ RESTATED 2026-12-07 (D105 amended; `REG-F-715`) — the questions its plan holds (`labelledRecordsPlan`, called after its identity
 * checks): each entry's questions in order, up to the first a file holds refused, a body held scored or planned already not asked again;
 * an entry the file holds by id, or with nothing to ask, asks nothing. Stops — writing nothing for the entry it stopped at — on another
 * model loaded, a served model or digest other than the records', a server version other than its file's, a refusal but a 413. Its
 * identity: ~~`labelledRecordsIdentity()`, the records' model and digest on the label's version~~ ⭐⭐ D105 — the records' model and
 * digest on the version its set is named by (`labelledSetIdentity`).
 */
export async function makeLabelledRecords(run: LabelledRecordsRun): Promise<{ readonly made: number; readonly requests: number; readonly stopped?: string }> {
	let made = 0;
	let requests = 0;
	try {
		const own = labelledSetIdentity(run.set);
		if (run.model !== own.model) throw new Stopped(`STOPPED: ${run.set} is made of the records’ model ${own.model}, not ${run.model} (D54; §20)`);
		if (!/^[0-9a-f]{12,64}$/.test(run.digest) || !own.digest.startsWith(run.digest))
			throw new Stopped(`STOPPED: ${JSON.stringify(run.digest)} is not the records’ digest ${own.digest} (D54; §20)`);
		const served = await identityOf(run.server, run.model);
		if (served.digest !== own.digest) throw new Stopped(`STOPPED: ${run.model} is served with digest ${served.digest}, not the records’ ${own.digest} (D54; REG-F-608)`);
		if (served.serverVersion !== own.serverVersion)
			throw new Stopped(`STOPPED: at the start, the server is Ollama ${served.serverVersion}, not its file’s ${own.serverVersion} (REG-F-608; §20)`);
		const others = await othersLoaded(run.server, run.model);
		if (others.length > 0) throw new Stopped(`STOPPED: another model is loaded (${others.join(', ')}): the records are made with none`);
		// ⭑ ~~What is held already: every body the committed files hold, and the file's own bodies and entries.~~ ~~The plan, before the
		// first request: each entry's unheld questions, in order, a body planned once.~~ ⭐⭐ RESTATED 2026-12-07 (D105 amended; `REG-F-715`)
		// — the plan, before the first request, by its one definition, the lead's check's too (`labelledRecordsPlan`): what is held, and each
		// entry's questions in order up to the first a file holds refused, a body asked once.
		const { plan, held, count } = await labelledRecordsPlan(run.entries, run.committed, run.file, own, run.model);
		run.log(
			`${run.set}: ${run.model} ${own.digest.slice(0, 12)} on Ollama ${own.serverVersion}; ${run.entries.length} entries, ${held.size} bodies held by ` +
				`the committed files and this one; ${count} requests to make, about ${((count * SECONDS_A_REQUEST) / 3600).toFixed(1)} h at ${SECONDS_A_REQUEST} s a request`
		);
		if (!existsSync(run.file)) {
			mkdirSync(dirname(run.file), { recursive: true });
			writeFileSync(
				run.file,
				`${JSON.stringify({ kind: 'IDENTITY', set: run.set, ...own, cold: 'one question a request; before each, /api/ps read until the model is absent; keep_alive 0 (D51)' })}\n`,
				'utf8'
			);
		}
		const sameAsOwn = async (when: string) => {
			const now = await identityOf(run.server, run.model);
			if (now.digest !== own.digest || now.serverVersion !== own.serverVersion)
				throw new Stopped(
					`STOPPED: ${when}, the server serves ${now.model} ${now.digest.slice(0, 12)} on Ollama ${now.serverVersion}, not the file's ` +
						`${own.digest.slice(0, 12)} on Ollama ${own.serverVersion} (REG-F-608)`
				);
		};
		for (const p of plan) {
			await sameAsOwn(`before ${p.entry.id}`);
			const asked = await askUnheld(run, own, p.entry.id, p.toAsk, p.material);
			const line = { kind: p.entry.kind, id: p.entry.id, questions: asked.questions, ...(asked.refusedRequest ? { refusedRequest: asked.refusedRequest } : {}) };
			appendFileSync(run.file, `${JSON.stringify(line)}\n`, 'utf8');
			made += 1;
			requests += asked.questions.length + Number(asked.refusedRequest !== undefined);
			run.log(
				`${p.entry.kind} ${p.entry.id}: ${asked.questions.length} question(s)` +
					(asked.refusedRequest ? `, then request ${asked.refusedRequest.key} refused by the server: HTTP ${asked.refusedRequest.status}` : '')
			);
		}
		await sameAsOwn('after the last entry');
		run.log(`${run.set}: done — ${made} entries made, ${requests} requests`);
		return { made, requests };
	} catch (e) {
		if (!(e instanceof Stopped)) throw e;
		run.log(e.message);
		return { made, requests, stopped: e.message };
	}
}

/** `--name value` arguments, by name. */
function argsOf(argv: readonly string[]): Map<string, string> {
	const out = new Map<string, string>();
	for (let i = 0; i < argv.length; i += 1) if (argv[i]!.startsWith('--')) out.set(argv[i]!.slice(2), argv[i + 1] ?? '');
	return out;
}

/** The address less every slash it ends with, read back from its end: no regular expression, so no backtracking (S8786). */
function withoutTrailingSlashes(address: string): string {
	let end = address.length;
	while (end > 0 && address[end - 1] === '/') end -= 1;
	return address.slice(0, end);
}

/** The CLI: v13's cases and the fingerprint's probes, into the committed record folder. */
export async function main(argv: readonly string[]): Promise<number> {
	const a = argsOf(argv);
	const given = a.get('server');
	const server = given === undefined ? undefined : withoutTrailingSlashes(given);
	const model = a.get('model');
	const digest = a.get('digest');
	const set = a.get('set') ?? 'both';
	// ⭐⭐ D105 — ~~`['v13', 'probes', 'both', LABELLED_SET].includes(set)`~~ a labelled set is any `probes-<version>` the one rule accepts
	// but the records' own (`labelledSetVersion`); ~~`[--set v13|probes|both|${LABELLED_SET}]`~~ the usage line names it so.
	const labelled = labelledSetVersion(set) !== undefined;
	if (!server || !model || !digest || (!['v13', 'probes', 'both'].includes(set) && !labelled)) {
		console.error(
			'usage: decision-model-records.ts --server <address> --model <name> --digest <hex> [--set v13|probes|both|probes-<version>] (no default model: REG-D-052)'
		);
		return 2;
	}
	const root = new URL('../../', import.meta.url);
	const { committedCaseSet, PRODUCT_SEAMS } = await import('./fingerprint.js');
	const { caseReviewInput } = await import('./materialize.js');
	const { FINGERPRINT_PROBES } = await import('./probes.js');
	const folder = new URL('docs/tracking/reviewer-qualification/decision-model/', root);
	// ⭐⭐ §20 — the second file's set alone: the probes, ~~each question no committed file holds by body,~~ ⭐⭐ (RESTATED 2026-12-07, D105
	// amended; `REG-F-715`) each probe's questions up to the first a file holds refused, none a file holds by body (`labelledRecordsPlan`),
	// into its own file. ⭐⭐ D105 — a labelled set, ~~`set === LABELLED_SET`~~ named by its version: its file ~~`LABELLED_RECORDS_FILE`~~
	// `probes-<version>.ndjson`, and ~~the originals' paths~~ the committed files whose bodies it does not ask again from
	// `labelledSetCommittedFiles`.
	if (labelled) {
		const out = await makeLabelledRecords({
			server,
			model,
			digest,
			set,
			file: fileURLToPath(new URL(`${set}.ndjson`, folder)),
			entries: FINGERPRINT_PROBES.map((p) => ({
				kind: 'PROBE' as const,
				id: p.id,
				input: p.input(PRODUCT_SEAMS.criteria, PRODUCT_SEAMS.processResult, PRODUCT_SEAMS.declaredPolicies)
			})),
			controls: [],
			log: (line) => console.log(line),
			committed: labelledSetCommittedFiles(fileURLToPath(folder), set)
		});
		return out.stopped ? 1 : 0;
	}
	const caseSet = committedCaseSet(root);
	const sets: RecordsRun[] = [];
	if (set !== 'probes')
		sets.push({
			server,
			model,
			digest,
			set: `v${caseSet.caseSetVersion}`,
			file: fileURLToPath(new URL(`v${caseSet.caseSetVersion}.ndjson`, folder)),
			entries: caseSet.cases.map((c) => ({ kind: 'CASE' as const, id: c.id, input: caseReviewInput(c, PRODUCT_SEAMS.criteria, PRODUCT_SEAMS.processResult) })),
			controls: ['W12-CSV-RR-08', 'W12-CSV-CLEAN'],
			log: (line) => console.log(line)
		});
	if (set !== 'v13')
		sets.push({
			server,
			model,
			digest,
			set: 'probes',
			file: fileURLToPath(new URL('probes.ndjson', folder)),
			entries: FINGERPRINT_PROBES.map((p) => ({
				kind: 'PROBE' as const,
				id: p.id,
				input: p.input(PRODUCT_SEAMS.criteria, PRODUCT_SEAMS.processResult, PRODUCT_SEAMS.declaredPolicies)
			})),
			controls: [],
			log: (line) => console.log(line)
		});
	for (const s of sets) {
		const out = await makeRecords(s);
		if (out.stopped) return 1;
	}
	return 0;
}

if (import.meta.main) process.exitCode = await main(process.argv.slice(2));
