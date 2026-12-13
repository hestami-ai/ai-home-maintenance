// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2 — rows 2 and 33 (`REG-F-677`; design D73 amended; the lead's rulings 1, 2, 5 and 6, and 12 and 15, and 19, in
// `l17c-facts.md` §8.3, §8.4 and §8.6) — THE ASSURANCE STAGE'S RECORDS AND A ROUND'S ASKS OF THE HISTORIAN, READ FROM THE STORE'S ROWS BY ONE DEFINITION.
//
// ⭑ PURE, AND FREE OF THE ENGINE (ruling 6). Each reader takes the rows both sides hold — every event, in the log's order, and the EVIDENCE objects — and
// an assessment's state is read by its id through the reader its caller hands in: the engine's side (`assurance-stage-records.ts`, `stageRecordsIn` and
// `historianAsksOf`) hands in the engine's own rows and its `loadObject`; the run report (`scripts/phase7/run-report-core.ts`) the archived store's rows
// and its objects by id. So the report reads each round's asks with the rule's reader, and reads them as the rule does: the Historian's own cases are one
// function (`historianAsksCase`), which `wayBackChoice` calls too; and whether the Historian gave a reason is one function too (`historianReasonOf`),
// which the page's statement reads (ruling 19, the lead's §8.6). ⛔ Nothing here loads `@janumipwb/rph-engine` at run time: its one import, the
// Historian's validator id, is the kernel's application package's, which loads no engine and no native module.
// ⭑ The stage records' form and their reading are L17b1's and L17b2's (`assurance-stage-records.ts`, its header), moved here unchanged; that module
// re-exports each name it exported before, so every importer is unchanged.
// ⭑ ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2b — design D106 (1) (`REG-D-231` (1); `REG-F-677`) — AND WHETHER A PRESS OF THE STAGE OR OF THE RE-ASK ADDED
// EXACTLY ONE ASK OF THE HISTORIAN, decided once (`historianAskCountRefusal`), from the round's asks the press read before its parts and after them.
import { HISTORIAN_VALIDATOR_ID } from '@janumipwb/rph-application';

/**
 * The parts of the stage, as their artifacts' `artifactType` names them, and a unit's tactic record (D77). ⭐ L17b2 (D73, D86; ruling 5) — and the
 * Historian's, third in the stage: `historical-assessment`, beside its assessment on the kernel.
 */
export const STAGE_PART = {
	CHAPTER: 'narrative-chapter',
	DIAGNOSIS: 'fault-diagnosis',
	HISTORIAN: 'historical-assessment',
	STEP_BACK: 'step-back',
	TACTIC: 'tactic-record',
	TACTIC_FINDING: 'tactic-record-finding'
} as const;
export type StagePart = (typeof STAGE_PART)[keyof typeof STAGE_PART];

/** A part's outcome, as its artifact's `status` says it (a free string, `REG-Q-056`). */
export type StagePartStatus = 'recorded' | 'failing' | 'refused' | 'not-run';

/** One stage record, as its SOURCE evidence names it, in the event log's order. */
export interface StageRecord {
	readonly evidenceId: string;
	readonly artifactId: string;
	readonly part: StagePart;
	readonly roundId: string;
	readonly undertakingId: string;
	readonly unitId: string;
	readonly status: StagePartStatus;
	readonly storageKey: string;
	readonly contentHash: string;
	readonly limitations: readonly string[];
	/** ⭐ L17b2 — a diagnosis's named unit, as its evidence names it (`StagePartToRecord.named`); absent where it names none. */
	readonly named?: string;
	/** ⭐ L17b2 — the assessment a Historian's record made, as its evidence names it (`StagePartToRecord.assessmentId`). */
	readonly assessmentId?: string;
}

/** ⭐ L17c-2 — one event of the log, as both sides hold it: the engine's, and a row of the archived store's `domain_events`. */
export interface StageEventRow {
	readonly eventType: string;
	readonly aggregateType: string;
	readonly aggregateId: string;
	readonly payload: unknown;
}

/** ⭐ L17c-2 — one EVIDENCE object, as both sides hold it: its id and its state. */
export interface StageEvidenceRow {
	readonly id: string;
	readonly state: Readonly<Record<string, unknown>>;
}

/** ⭐ L17c-2 — the rows the stage's readers read: every event, in the log's order, and every EVIDENCE object. */
export interface StageRows {
	readonly events: readonly StageEventRow[];
	readonly evidence: readonly StageEvidenceRow[];
}

/** ⭐ L17c-2 — an assessment's state, by its id, as the caller holds it (the engine's `loadObject`; the report's objects by id); undefined where none is. */
export type AssessmentStateOf = (assessmentId: string) => Readonly<Record<string, unknown>> | undefined;

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

/** Where the log first records each aggregate of `aggregateType`: its place in the log. */
function firstSeenAt(events: readonly StageEventRow[], aggregateType: string): Map<string, number> {
	const at = new Map<string, number>();
	events.forEach((e, i) => {
		if (e.aggregateType === aggregateType && !at.has(e.aggregateId)) at.set(e.aggregateId, i);
	});
	return at;
}

/**
 * ⭐ EVERY STAGE RECORD THE STORE HOLDS, in the order the event log recorded them (evidence ids first seen). ⭐ L17c-2 (ruling 6) — `stageRecordsIn`'s
 * reading, moved here whole, over the rows its caller hands in.
 */
export function stageRecordsOf(rows: StageRows): StageRecord[] {
	const order = firstSeenAt(rows.events, 'EVIDENCE');
	return rows.evidence
		.flatMap((row): StageRecord[] => {
			const ref = (row.state.contentReference ?? {}) as Record<string, unknown>;
			const stage = (ref.stage ?? undefined) as Record<string, unknown> | undefined;
			if (row.state.evidenceType !== 'SOURCE' || stage === undefined) return [];
			const limitations = Array.isArray(row.state.limitations) ? row.state.limitations.filter((l): l is string => typeof l === 'string') : [];
			return [
				{
					evidenceId: row.id,
					artifactId: str(ref.artifactId),
					part: str(stage.part) as StagePart,
					roundId: str(stage.round),
					undertakingId: str(stage.undertakingId),
					unitId: str(stage.unitId),
					status: str(stage.status) as StagePartStatus,
					storageKey: str(ref.storageKey),
					contentHash: str(ref.contentHash),
					limitations,
					...(typeof stage.named === 'string' ? { named: stage.named } : {}),
					...(typeof stage.assessment === 'string' ? { assessmentId: stage.assessment } : {})
				}
			];
		})
		.sort((a, b) => (order.get(a.evidenceId) ?? 0) - (order.get(b.evidenceId) ?? 0));
}

/** ⭐⭐ L17b2 (D73; ruling 7) — one ask of the Historian in a round, as the record holds it. */
export interface HistorianAskRecord {
	/**
	 * Its stage record, `historical-assessment`. ⭐ L17c-2 (the lead's §8.4 ruling 12) — or null, stated: an assessment of the round that no stage record
	 * names (`historianAsksOfRows`), an ask with no record.
	 */
	readonly record: StageRecord | null;
	/** The assessment it made, where it made one: a call that failed, an answer not read or a completion refused made none. */
	readonly assessmentId?: string;
	/** That assessment's state, as the kernel holds it. */
	readonly assessmentState?: string;
	/** Whether it concluded: its record `recorded`, and its assessment a verdict — SATISFIED, CONDITIONALLY_SATISFIED or REJECTED. */
	readonly concluded: boolean;
	/** The control action it recommended: its completion event's first `recommendedControlActions` entry (the object holds none, `assurance.ts`). */
	readonly recommendedControlAction: { readonly action: string; readonly reason: string } | null;
}

/** ⭐ L17b2 — the verdicts a Historian's assessment concludes with; INCONCLUSIVE, and an independence violation, do not conclude. */
const CONCLUDED_VERDICTS: ReadonlySet<string> = new Set(['SATISFIED', 'CONDITIONALLY_SATISFIED', 'REJECTED']);

/** ⭐ D87 — the one recommendation the rule reads beside `REQUEST_HUMAN_DECISION`. ⭐ L17c-2 — moved here from `loop-rule.ts`, which names it as before. */
export const RESHAPE_PWU = 'RESHAPE_PWU';
/** ⭐ D73, D87 — the recommendation that pauses the run for the sponsor. ⭐ L17c-2 — moved here from `loop-rule.ts`, which names it as before. */
export const REQUEST_HUMAN_DECISION = 'REQUEST_HUMAN_DECISION';

/** ⭐ L17c-2 — one assessment's completion, as its event holds it: where the log records it, the validator it names, and its subjects. */
interface Completion {
	readonly assessmentId: string;
	readonly at: number;
	readonly validatorId: string;
	readonly subjects: readonly string[];
}

/** ⭐ L17c-2 — each assessment's completion (`AssuranceAssessmentCompleted`), in the log's order. */
function completionsIn(events: readonly StageEventRow[]): Completion[] {
	return events.flatMap((e, at): Completion[] => {
		if (e.eventType !== 'AssuranceAssessmentCompleted') return [];
		const p = (e.payload ?? {}) as { validatorId?: unknown; subjectObjectIds?: unknown };
		const subjects = Array.isArray(p.subjectObjectIds) ? p.subjectObjectIds.filter((s): s is string => typeof s === 'string') : [];
		return [{ assessmentId: e.aggregateId, at, validatorId: str(p.validatorId), subjects }];
	});
}

/**
 * ⭐⭐ L17c-2 (row 2; the lead's §8.3 ruling 1) — THE ASSESSMENTS OF THE ROUND THAT NO STAGE RECORD NAMES, each at its completion: an assessment whose
 * completion event carries the Historian's validator id (read from the event, as `latestDeclaredVerdicts` reads it); which no `historical-assessment`
 * stage record names, in any round; whose subjects (its completion's `subjectObjectIds`) include a subject of the round's opening verdict (the assessment
 * whose id is the round's); and whose completion the log records after the opening verdict's, and before the completion of the opening verdict of any
 * later round over that unit that the stage records name — a round they name whose opening verdict the log completes after this one's, over a subject of
 * it. ⭑ Why (ruling 1): the assessment names no round; the unit and the log's order do. The live rule's round is the unit's latest, so no later round
 * bounds it there; the report reads earlier rounds too. None where the log holds no completion of the round's opening verdict.
 */
function unrecordedOf(records: readonly StageRecord[], completions: readonly Completion[], roundId: string): Completion[] {
	const opening = completions.find((c) => c.assessmentId === roundId);
	if (opening === undefined) return [];
	const subjects = new Set(opening.subjects);
	const overTheUnit = (c: Completion): boolean => c.subjects.some((s) => subjects.has(s));
	const named = new Set(records.filter((r) => r.part === STAGE_PART.HISTORIAN).map((r) => r.assessmentId));
	const rounds = new Set(records.map((r) => r.roundId));
	const nextRound = completions
		.filter((c) => rounds.has(c.assessmentId) && c.at > opening.at && overTheUnit(c))
		.reduce((first, c) => Math.min(first, c.at), Number.POSITIVE_INFINITY);
	return completions.filter(
		(c) => c.validatorId === HISTORIAN_VALIDATOR_ID && !named.has(c.assessmentId) && overTheUnit(c) && c.at > opening.at && c.at < nextRound
	);
}

/**
 * ⭐⭐ L17b2 (D73's rule; rulings 5, 7) — THE ROUND'S ASKS OF THE HISTORIAN, in the order recorded: each `historical-assessment` stage record of the round,
 * with the assessment it names in its evidence, that assessment's state, and the action its completion EVENT recommended. ⭑ Read from the record alone,
 * so the page's synchronous `load` and its acts read the same thing (§16 (4)). ⭐⭐ L17c-2 (row 2; the lead's §8.3 rulings 1 and 2, §8.4 ruling 12) —
 * `historianAsksOf`'s reading, moved here over the rows its caller hands in, AND EACH ASSESSMENT OF THE ROUND THAT NO STAGE RECORD NAMES (`unrecordedOf`):
 * an ask with no record (`record: null`), its assessment's id and its state as the kernel holds them, not concluded — an ask concludes only where its
 * record is `recorded` — and the act its completion recommended, read as a recorded ask's is. All in the log's order: a recorded ask at its record's
 * evidence's first event, such an ask at its completion event. ⭑ The run report reads each round by it too (row 33).
 */
export function historianAsksOfRows(rows: StageRows, roundId: string, stateOf: AssessmentStateOf): HistorianAskRecord[] {
	const recommended = new Map<string, unknown>();
	for (const e of rows.events)
		if (e.eventType === 'AssuranceAssessmentCompleted')
			recommended.set(e.aggregateId, ((e.payload ?? {}) as { recommendedControlActions?: unknown }).recommendedControlActions);
	const askOf = (record: StageRecord | null, id: string | undefined): HistorianAskRecord => {
		const state = id === undefined ? undefined : stateOf(id)?.assessmentState;
		const actions = id === undefined ? undefined : recommended.get(id);
		const first = (Array.isArray(actions) ? actions[0] : undefined) as { action?: unknown; reason?: unknown } | undefined;
		return {
			record,
			...(id === undefined ? {} : { assessmentId: id }),
			...(typeof state === 'string' ? { assessmentState: state } : {}),
			concluded: record?.status === 'recorded' && typeof state === 'string' && CONCLUDED_VERDICTS.has(state),
			recommendedControlAction: first === undefined ? null : { action: str(first.action), reason: str(first.reason) }
		};
	};
	const records = stageRecordsOf(rows);
	const evidenceAt = firstSeenAt(rows.events, 'EVIDENCE');
	const recorded = records
		.filter((r) => r.roundId === roundId && r.part === STAGE_PART.HISTORIAN)
		.map((r) => ({ at: evidenceAt.get(r.evidenceId) ?? 0, ask: askOf(r, r.assessmentId) }));
	const unrecorded = unrecordedOf(records, completionsIn(rows.events), roundId).map((c) => ({ at: c.at, ask: askOf(null, c.assessmentId) }));
	return [...recorded, ...unrecorded].sort((a, b) => a.at - b.at).map((x) => x.ask);
}

/** ⭐ L17c-2 — an ask as the Historian's cases read it: whether it concluded, and the control action it recommended, if any. */
export interface HistorianAskReading {
	readonly concluded: boolean;
	readonly recommendedControlAction: { readonly action: string; readonly reason: string } | null;
}

/** ⭐ L17c-2 (the lead's §8.4 ruling 15) — what a round's asks of the Historian come to (`historianAsksCase`). */
export type HistorianAsksCase =
	| { readonly kind: 'SPONSOR_DECIDES'; readonly because: 'REQUEST_HUMAN_DECISION' | 'NOT_CONCLUDED_TWICE' }
	| { readonly kind: 'ASK_HISTORIAN_AGAIN' }
	| { readonly kind: 'CONCLUDED' };

/**
 * ⭐⭐ L17b2 (D73's rule with D87; rulings 7 and 14) — THE HISTORIAN'S OWN CASES, from a round's asks in the order recorded: its latest answer recommending
 * `REQUEST_HUMAN_DECISION`, no way back — the sponsor decides (D79, D87); the Historian not concluded — INCONCLUSIVE, refused at its completion, not run,
 * or no answer at all — asked once more (ruling 7), and not concluded twice, no way back — the sponsor decides; otherwise it concluded. ⭐⭐ L17c-2 (the
 * lead's §8.3 ruling 6, §8.4 ruling 15) — moved here from `wayBackChoice` whole, in its order, so the case is computed once: the rule calls it between
 * its own cases, and the run report reads each round by it.
 */
export function historianAsksCase(asks: readonly HistorianAskReading[]): HistorianAsksCase {
	const latest = asks.at(-1);
	if (latest?.recommendedControlAction?.action === REQUEST_HUMAN_DECISION) return { kind: 'SPONSOR_DECIDES', because: REQUEST_HUMAN_DECISION };
	if (latest === undefined || !latest.concluded)
		return asks.filter((a) => !a.concluded).length >= 2
			? { kind: 'SPONSOR_DECIDES', because: 'NOT_CONCLUDED_TWICE' }
			: { kind: 'ASK_HISTORIAN_AGAIN' };
	return { kind: 'CONCLUDED' };
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2b — design D106 (1) (`REG-D-231` (1); `REG-F-677`) — A PRESS ADDS EXACTLY ONE ASK OF THE HISTORIAN, THE CHECK'S
 * ONE DEFINITION: null where the round's asks numbered one more after a press of the stage or of the re-ask than before it, each read by the rule's one
 * reader (`historianAsksOf`) under the round's hold; otherwise why its ask was not counted once, both numbers said, which the press's outcome carries and
 * the page answers as refused. ⭑ It bounds nothing: it counts neither rounds nor asks across presses, only that a press added the one ask it made.
 */
export function historianAskCountRefusal(before: number, after: number): string | null {
	return after === before + 1
		? null
		: `the asks of the Historian in this round numbered ${before} before this press and ${after} after it, where a press adds exactly one (design D106)`;
}

/**
 * ⭐⭐ L17c-2 (the lead's §8.6 ruling 19) — WHETHER THE HISTORIAN GAVE A REASON, DECIDED ONCE: the reason its recommended act gave, trimmed; null where
 * there is no act, or where its reason is empty once trimmed. ⭑ Its two readers: the page's statement of the sponsor's case (`sponsorDecidesStatement`,
 * `loop-rule.ts`), which quotes it where it is not null and says the Historian gave no reason where it is null; and the run report's reading of each
 * round's asks (`historianAsksOfRun`, `scripts/phase7/run-report-core.ts`), whose `reasonGiven` is that it is not null — never the reason's words
 * (§8.5 ruling 18).
 */
export function historianReasonOf(act: { readonly reason: string } | null | undefined): string | null {
	const reason = act?.reason.trim() ?? '';
	return reason === '' ? null : reason;
}
