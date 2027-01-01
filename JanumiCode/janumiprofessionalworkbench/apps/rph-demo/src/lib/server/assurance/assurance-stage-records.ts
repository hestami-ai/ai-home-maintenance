// ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — design D74, D75, D76, D77 (`REG-D-166` (3), (4); `REG-D-167` (2)) — THE ASSURANCE STAGE'S RECORDS: their form,
// and how they are read back.
//
// ⭑ THE FORM (the lead's ruling on reading 7). Each part a model wrote for the stage — a narrative chapter, a diagnosis, a step-back — and a unit's
// tactic record is an `ARTIFACT` holding its bytes on the content plane (`application/json`), beside a `SOURCE` `EVIDENCE` whose content reference
// names the artifact, the part and its round (the round's opening verdict, the first rejecting one) and the Undertaking. The host's findings on a
// part — a check limb a chapter fails, a shared workspace that changed, a claimed check absent from the captured runs — are that evidence's
// `limitations`. ⛔ No new object type and no vocabulary: `RecordArtifact` and `ProposeEvidence` as they stand. ⛔ NO STAGE RECORD CARRIES
// `producingPwuId` OR `producingExecutionAttemptId` — a tactic record neither, though its unit's own model wrote it: readers count an attempt's
// artifacts as its tries' work products, one per try in record order (`stopped-unit-recovery.ts`, `tryOfWorkProduct`, `stoppedUnitOf`;
// `run-report-core.ts`), and list a unit's artifacts by its producing unit. So the unit and the attempt are named in the evidence's `stage` alone.
// ⭑ READ BY THE ROUND, NEVER BY MEMORY: the evidence is walked in the event log's order, and each part's bytes are re-hashed against the record.
// ⭐⭐ `JAN-EXEC` Phase 7, package L17b7b — design D99 (`REG-D-209` (1); `REG-F-704`; the lead's rulings in `l17b4-facts.md` §86) — AND A STAGE HELPER'S
// ANSWER READ BY ONE DEFINITION (`helperAnswerObject`): the Hypothesizer and the Unsticking Agent run on Pi, which has every model it runs answer inside
// the executor's envelope, so their answers are read from inside it — the stage's readers and a successor's turn alike (`stageAnswerOf`).
import { createHash } from 'node:crypto';
import type { ActorReference } from '@janumipwb/rph-contracts';
import { listByType, type EngineHandle } from '@janumipwb/rph-engine';
import type { ArtifactStore } from '@janumipwb/rph-ports';
// ⭐ L17b7b (D99) — the work units' own reading of the envelope, its work product taken as they take it.
import { splitExecutionEnvelope } from '../execution/execution-contract.js';
// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2 — rows 2 and 33 (`REG-F-677`; the lead's §8.3 ruling 6) — THE STAGE RECORDS AND A ROUND'S ASKS, READ FROM THE
// STORE'S ROWS BY ONE DEFINITION, pure and free of the engine, which the run report reads them by too (`assurance-stage-rows.ts`): `STAGE_PART`, the
// records' types and the asks' reading moved there, and named here as before, so every importer is unchanged. ~~`export const STAGE_PART = {`~~ … ~~`} as
// const;`~~, ~~`export type StagePart = (typeof STAGE_PART)[keyof typeof STAGE_PART];`~~ and ~~`export type StagePartStatus = 'recorded' | 'failing' |
// 'refused' | 'not-run';`~~, each moved there whole with its comment.
import {
	historianAsksOfRows,
	stageRecordsOf,
	type HistorianAskRecord,
	type StagePart,
	type StagePartStatus,
	type StageRecord,
	type StageRows
} from './assurance-stage-rows.js';
export { STAGE_PART, type HistorianAskRecord, type StagePart, type StagePartStatus, type StageRecord } from './assurance-stage-rows.js';

/** One batch step, as the page's `runSteps` takes it: command, aggregate type, aggregate id, payload. */
export type StageStep = readonly [string, string, string, Record<string, unknown>];

/** What recording a part needs from its caller. */
export interface StageRecordDeps {
	readonly store: ArtifactStore;
	readonly tenantPrefix: string;
	readonly newId: (prefix: string) => string;
	readonly now: () => string;
	/** The caller's atomic batch: an error string, or null. */
	readonly runSteps: (steps: readonly StageStep[]) => string | null;
}

/** A part to record. */
export interface StagePartToRecord {
	readonly part: StagePart;
	readonly roundId: string;
	readonly undertakingId: string;
	/** The round's unit — the rejected one — or, for a tactic record, the unit whose model wrote it. */
	readonly unitId: string;
	readonly bytes: string;
	readonly status: StagePartStatus;
	readonly producedBy: ActorReference;
	readonly limitations: readonly string[];
	/** A tactic record's attempt (`<stepId>#<n>`), named in the evidence's `stage` alone (see the header). */
	readonly attemptKey?: string;
	/**
	 * ⭐ L17b2 (D73's rule) — a diagnosis's named unit, in its evidence's `stage` too (`named`): the round's rule reads it at once, as the page's
	 * synchronous `load` must, where the record's bytes come back only from an async store. Absent where the diagnosis names none.
	 */
	readonly named?: string | null;
	/** ⭐ L17b2 (D73's rule; ruling 5) — the assessment a Historian's record made, in its evidence's `stage` too (`assessment`), for the same reason. */
	readonly assessmentId?: string;
}

/** ⭐ RECORD ONE PART: its bytes on the content plane, then its artifact and its SOURCE evidence in one batch. */
export async function recordStagePart(
	deps: StageRecordDeps,
	p: StagePartToRecord
): Promise<{ readonly artifactId: string; readonly evidenceId: string } | { readonly refusedBecause: string }> {
	const ref = await deps.store.put({
		tenantPrefix: deps.tenantPrefix,
		bytes: p.bytes,
		mediaType: 'application/json',
		purgeability: 'RETAINED_BY_PARTICIPATION'
	});
	const artifactId = deps.newId('art');
	const evidenceId = deps.newId('evd');
	const refused = deps.runSteps([
		[
			'RecordArtifact',
			'ARTIFACT',
			artifactId,
			{
				artifactId,
				artifactType: p.part,
				mediaType: 'application/json',
				storageProvider: ref.storageProvider,
				storageKey: ref.storageKey,
				contentHash: ref.contentHash,
				byteSize: ref.byteSize,
				securityClassification: 'unclassified',
				retentionClass: 'retained-by-participation',
				status: p.status
			}
		],
		[
			'ProposeEvidence',
			'EVIDENCE',
			evidenceId,
			{
				evidenceId,
				evidenceType: 'SOURCE',
				contentReference: {
					stage: {
						part: p.part,
						round: p.roundId,
						undertakingId: p.undertakingId,
						unitId: p.unitId,
						status: p.status,
						...(p.attemptKey === undefined ? {} : { attempt: p.attemptKey }),
						...(typeof p.named === 'string' ? { named: p.named } : {}),
						...(p.assessmentId === undefined ? {} : { assessment: p.assessmentId })
					},
					artifactId,
					storageKey: ref.storageKey,
					contentHash: ref.contentHash,
					byteSize: ref.byteSize
				},
				producedBy: p.producedBy,
				supportsClaimIds: [],
				contradictsClaimIds: [],
				scope: `the assurance stage of work unit ${p.unitId}, round ${p.roundId}: ${p.part}`,
				limitations: [...p.limitations],
				capturedAt: deps.now()
			}
		]
	]);
	return refused === null ? { artifactId, evidenceId } : { refusedBecause: refused };
}

// ⭐ L17c-2 (the lead's §8.3 ruling 6) — ~~`export interface StageRecord {`~~ … ~~`}`~~, ~~`const str = (v: unknown): string => (typeof v === 'string' ?
// v : '');`~~, ~~`export interface HistorianAskRecord {`~~ … ~~`}`~~ and the concluded verdicts, moved whole to `assurance-stage-rows.ts` (above), with
// the reading of the records and of the asks; the two readers below keep their names and signatures and read through it.

/**
 * ⭐ L17c-2 (the lead's §8.3 ruling 6) — THE ROWS THE STAGE'S READERS READ, from the engine: its events in the log's order and its EVIDENCE objects, as the
 * readers read them before (`readAllEvents` and the one EVIDENCE scan, `verif/draft-dependency-scan-sites.test.ts`). ⛔ No scan is added: an assessment
 * is read by its id, as before (`historianAsksOf`). ⭐ L17c-7 (D79, amended 2027-01-01) — without the EVIDENCE that another program recorded after the
 * events were read: no event read says where it belongs in their order.
 */
function rowsOf(engine: EngineHandle): StageRows {
	const events = engine.readAllEvents();
	const recorded = new Set(events.map(({ aggregateId }) => aggregateId));
	return { events, evidence: listByType(engine, 'EVIDENCE').filter(({ id }) => recorded.has(id)) };
}

/**
 * ⭐ EVERY STAGE RECORD THE STORE HOLDS, in the order the event log recorded them (evidence ids first seen). ⭐ L17c-2 (ruling 6) — read from the engine's
 * rows by the one definition (`stageRecordsOf`).
 */
export function stageRecordsIn(engine: EngineHandle): StageRecord[] {
	return stageRecordsOf(rowsOf(engine));
}

/**
 * ⭐⭐ L17b2 (D73's rule; rulings 5, 7) — THE ROUND'S ASKS OF THE HISTORIAN, in the order recorded: each `historical-assessment` stage record of the round,
 * with the assessment it names in its evidence, that assessment's state, and the action its completion EVENT recommended. ⭑ Read from the engine alone,
 * so the page's synchronous `load` and its acts read the same thing (§16 (4)). ⭐⭐ L17c-2 (row 2; the lead's §8.3 rulings 1, 2 and 6, §8.4 ruling 12) —
 * read from the engine's rows by the one definition (`historianAsksOfRows`), each assessment by its id (`loadObject`), as before: and so each assessment
 * of the round that no stage record names is an ask too, with no record (`record: null`), not concluded.
 */
export function historianAsksOf(engine: EngineHandle, roundId: string): HistorianAskRecord[] {
	return historianAsksOfRows(rowsOf(engine), roundId, (id) => engine.loadObject(id)?.state as Readonly<Record<string, unknown>> | undefined);
}

/** ⭐ A RECORD'S BYTES, re-hashed against the record: `undefined` when gone or when they do not hash to what it names. */
export async function stageBytesOf(store: ArtifactStore, rec: Pick<StageRecord, 'storageKey' | 'contentHash'>): Promise<string | undefined> {
	const bytes = await store.get(rec.storageKey);
	if (bytes === undefined) return undefined;
	const hash = createHash('sha256').update(bytes, 'utf8').digest('hex');
	return rec.contentHash.replace(/^sha256:/, '') === hash ? bytes : undefined;
}

/**
 * ⭐ A record's bytes read as one JSON object, or `undefined`. ⭐ The review's re-check (B) — ~~READ WITH THE PARSE THAT ACCEPTED THEM (`oneJsonObject`)~~
 * ⭐ (L17b7b, design D99) READ AS ONE JSON OBJECT, A FENCE AROUND IT ALLOWED (`oneJsonObject`): a diagnosis, a step-back or a tactic record a model wrote
 * inside a Markdown fence was accepted so, and its recorded bytes keep the fence, which a bare `JSON.parse` called unreadable. ⭐ L17b7b (D99) — that is
 * the parse that accepted a chapter or a tactic record; a diagnosis and a step-back are accepted by the one reading of a helper's answer
 * (`helperAnswerObject`), and this reads them whole, the executor's envelope and its rationale kept, as a record shown to a model whole is read.
 * A reader that takes a field of one reads it by `stageAnswerOf`.
 */
export async function stageJsonOf(store: ArtifactStore, rec: Pick<StageRecord, 'storageKey' | 'contentHash'>): Promise<Record<string, unknown> | undefined> {
	const bytes = await stageBytesOf(store, rec);
	if (bytes === undefined) return undefined;
	const read = oneJsonObject(bytes);
	return read.ok ? read.value : undefined;
}

/** ⭐ A model's answer read as ONE JSON object: the whole answer, a code fence around it allowed; else why not. */
export function oneJsonObject(answer: string): { readonly ok: true; readonly value: Record<string, unknown> } | { readonly ok: false; readonly why: string } {
	const fenced = /^```(?:json)?\s*\n([\s\S]*?)\n```\s*$/.exec(answer.trim());
	const text = (fenced?.[1] ?? answer).trim();
	try {
		const v = JSON.parse(text) as unknown;
		if (typeof v === 'object' && v !== null && !Array.isArray(v)) return { ok: true, value: v as Record<string, unknown> };
		return { ok: false, why: 'the answer is JSON, but not one JSON object' };
	} catch {
		return { ok: false, why: 'the answer does not parse as one JSON object' };
	}
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b7b — design D99 (`REG-D-209` (1); `REG-F-704`; the lead's §86 rulings 1, 3 and 4) — A STAGE HELPER'S ANSWER, READ
 * BY ONE DEFINITION:
 *   1. the answer as one JSON object, by `oneJsonObject`: the whole answer, a whole-answer fence allowed, as before;
 *   2. where that object has a `workProduct` field — the executor's envelope (`EXECUTION_CONTRACT_PROMPT`) — its work product as the work units' reading
 *      gives it (`splitExecutionEnvelope`: a string as it is, any other value as its JSON), read again by `oneJsonObject`, and its object is the answer;
 *   3. else the object itself, as before.
 * ⛔ One envelope is taken off, never two: the work product's object is the answer, whatever it holds. A work product that is not one JSON object is not
 * read, and the reason says it is the work product (`oneJsonObject`'s two reasons, said of it). The envelope's rationale is not read; it stays in the
 * recorded bytes, which are the helper's whole answer. ⭑ `splitExecutionEnvelope` is handed the object step 1 read, written again as JSON: its own
 * `JSON.parse` takes no fence, so a fenced envelope handed it whole would come back whole; for one with no fence the work product is the same.
 */
export function helperAnswerObject(answer: string): { readonly ok: true; readonly value: Record<string, unknown> } | { readonly ok: false; readonly why: string } {
	const read = oneJsonObject(answer);
	if (!read.ok || !('workProduct' in read.value)) return read;
	const inner = oneJsonObject(splitExecutionEnvelope(JSON.stringify(read.value)).workProduct);
	return inner.ok ? inner : { ok: false, why: inner.why.replace(/^the answer /, 'the answer’s work product ') };
}

/**
 * ⭐ L17b7b (D99; the lead's §86 ruling 1) — A HELPER'S RECORD READ AS ITS ANSWER: its bytes, re-hashed against the record (`stageBytesOf`), read by the
 * one reading (`helperAnswerObject`); `undefined` when gone, when they do not hash to what it names, or when they are not read.
 */
export async function stageAnswerOf(store: ArtifactStore, rec: Pick<StageRecord, 'storageKey' | 'contentHash'>): Promise<Record<string, unknown> | undefined> {
	const bytes = await stageBytesOf(store, rec);
	if (bytes === undefined) return undefined;
	const read = helperAnswerObject(bytes);
	return read.ok ? read.value : undefined;
}
