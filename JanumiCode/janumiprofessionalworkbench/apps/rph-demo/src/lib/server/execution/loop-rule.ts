// ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — design D73's rule with D87 and D72 (`DESIGN-data-flow-order-and-deliverable-review.md` §12.27, §12.41, §12.26;
// `REG-D-166` (2), (5), (6); `REG-D-167` (1), (2); the lead's rulings 3, 4, 7 and 14 on L17b2's Stage 0) — THE WAY BACK THE STRUCTURE OFFERS, CHOSEN FROM
// THE ROUND'S RECORDS ALONE.
//
// ⭑ THE CHOICE (`wayBackChoice`), one pure function over the round as the record holds it, in order:
//   · ⭐ L17b2, after the independent review of the committed code (Codex's L17B2C-A01; the lead's r26 (1)(a), r26a) — the round's stage, or its
//     Historian's re-ask, running in this process now (the stage's hold, read through the reader its caller hands in): no way back and no sponsor's
//     case, since the step-back an open recurrence brings "before the way back" (D82, D75) may yet be recorded;
//   · no stage of the round yet: the stage, and no way back (D72's "When", with D76's interim; ruling 3);
//   · the Historian's latest answer recommending `REQUEST_HUMAN_DECISION`: no way back — the sponsor decides (D79, D87);
//   · the Historian not concluded — INCONCLUSIVE, refused at its completion, not run, or no answer at all: asked once more (ruling 7); not concluded
//     twice: no way back — the sponsor decides;
//   · ⭐ L17b2 (Codex's L17B2C-A01; the lead's r26a) — read from the record as the stage and the re-ask read it: the round holding an open
//     `KNOWN_FAILURE_RECURRENCE` observation (`openRecurrencesOf`) and NO step-back record of any status — recorded, failing, refused or not run, each
//     counts, as the re-ask's `steppedBack` counts them (one step-back a round, D73): no way back — the sponsor decides, a third case. After the
//     Historian's own cases, so that where its latest ask did not conclude the re-ask stays offered, and runs the step-back the round has not had;
//   · otherwise — `RESHAPE_PWU` as nothing recommended, its reason carried (D87; ruling 4), and any other action, which the policy does not permit and Gate
//     B refuses at completion, read as nothing recommended — by the diagnosis: naming the rejected unit, its own work re-run in place (D71); naming an
//     earlier candidate, the work sent back to that unit alone (D72); naming none, or a diagnosis refused, failing or not run, the person's choice — the
//     re-run beside every candidate. ⛔ No count bounds the rounds: the spend limit stays the one hard stop (`REG-D-148`).
//     ⭐ L17c-2b (design D106; `REG-F-677`) — which holds since each press of the stage or of the re-ask adds exactly one ask this rule reads, or is not
//     answered with success (the page answers as refused a press of the stage or the re-ask that adds any other number): the rule is never left reading
//     what it read before an ask while the lane goes on.
// ⭑ ⭐ L17b7 (design D96; the lead's §64 rulings 1 and 2) — THE WAY BACK IF THE HISTORIAN RECOMMENDS NOTHING (`wayBackIfNoAction`), the rule's own choice
// over the round's reading with a concluded, no-action ask appended, and its case's words (`noActionCaseWords`), which the Historian's prompt states.
// ⭑ ITS READING FROM THE RECORD (`wayBackOffer`, below) is the one reading the page's offers, its acts and the lane read (§16 (4): each act checks its own
// rationale, target and state first, then this). ⭑ Read from the engine alone — the stage records, the Historian's assessments and their completion
// events — since the page's `load` is synchronous (L17b2 facts §26.4, reading 1).
// ⭑ ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2 — rows 2 and 3 (`REG-F-677`; design D73 amended; the lead's §8.3 rulings 1 to 4 and 6) — an assessment of the
// round that no stage record names is one of its asks, not concluded (`historianAsksOf`), and the page names it (`historianRecordMissingSentences`); the
// Historian's own cases are read by the one definition the run report reads each round by (`historianAsksCase`), the choice's order unchanged; and the
// sponsor's statement names the missing step-back in each case where the round's reading says so (`sponsorDecidesStatement`).
import type { EngineHandle } from '@janumipwb/rph-engine';
import { historianAsksOf, STAGE_PART, stageRecordsIn } from '../assurance/assurance-stage-records.js';
// ⭐⭐ L17c-2 (the lead's §8.3 ruling 6, §8.4 ruling 15) — the Historian's own cases, and the recommendation the rule reads beside them, from the one module of
// the stage's readers that loads no engine. ⭐ §8.6 ruling 19 — and whether the Historian gave a reason (`historianReasonOf`), decided there once.
import { historianAsksCase, historianReasonOf, RESHAPE_PWU } from '../assurance/assurance-stage-rows.js';
import { rejectedRerunOffer, rejectingVerdictFindings } from './rejected-rerun.js';
import { sendBackOffer } from './send-back.js';

/** One ask of the Historian in a round, as the record holds it: whether it concluded, and the control action it recommended, if any. */
export interface HistorianAsk {
	readonly concluded: boolean;
	readonly recommendedControlAction: { readonly action: string; readonly reason: string } | null;
	/**
	 * ⭐⭐ L17c-2 (row 2; the lead's §8.3 rulings 1 to 3) — the Historian's assessment this ask is, where no stage record names it (`historianAsksOf`'s
	 * `record: null`): an ask that did not conclude, which the page names (`historianRecordMissingSentences`). Absent where the ask has its record.
	 */
	readonly unrecordedAssessmentId?: string;
}

/** One candidate the work may be sent back to (D72): its id and its title. */
export interface WayBackCandidate {
	readonly id: string;
	readonly title: string;
}

/** ⭐ The round as the rule reads it (see the header). */
export interface RoundReading {
	/**
	 * ⭐ L17b2 (Codex's L17B2C-A01; the lead's r26 (1)(a), r26a) — whether this process runs the round's stage or its Historian's re-ask now: the
	 * stage's own hold, read through `StageReaders.isRunning`, since a stage records its parts one by one and its step-back last.
	 */
	readonly stageRunning: boolean;
	/** Whether the round's assurance stage has run: it has recorded the round's chapter part. */
	readonly stageRan: boolean;
	/**
	 * ⭐ L17b2 (Codex's L17B2C-A01; the lead's r26a) — whether the round holds an open `KNOWN_FAILURE_RECURRENCE` observation, as the stage reads it
	 * (`StageReaders.openRecurrences`), and no step-back record of any status: the step-back that recurrence brings has no record in this round.
	 */
	readonly stepBackNotRecorded: boolean;
	/** The round's asks of the Historian, in the order recorded. */
	readonly historianAsks: readonly HistorianAsk[];
	/** The round's diagnosis: its status as recorded and the unit it names; undefined where none is recorded. */
	readonly diagnosis: { readonly status: string; readonly named: string | null } | undefined;
	readonly rejectedUnitId: string;
	/** The units whose work the rejected unit's work used (D72's candidates, in their order). */
	readonly candidates: readonly WayBackCandidate[];
	/** Whether D71's re-run in place may be offered on the unit at all: a model does its work (`rejectedRerunOffer`). */
	readonly rerunInPlaceOffered: boolean;
}

/** ⭐ Why the sponsor decides, where no way back is offered (ruling 14). */
// ⭐ L17b2 (Codex's L17B2C-A01; the lead's r26a) — and a third: the step-back a recurrence brings has no record in this round.
export type SponsorDecidesBecause = 'REQUEST_HUMAN_DECISION' | 'NOT_CONCLUDED_TWICE' | 'STEP_BACK_NOT_RECORDED';

/** ⭐ The way back the structure offers (see the header). */
export type WayBackChoice =
	// ⭐ L17b2 (Codex's L17B2C-A01; the lead's r26 (1)(a)) — no way back yet: the round's stage or its re-ask running.
	| { readonly kind: 'STAGE_RUNNING' }
	| { readonly kind: 'RUN_STAGE' }
	| { readonly kind: 'SPONSOR_DECIDES'; readonly because: SponsorDecidesBecause }
	| { readonly kind: 'ASK_HISTORIAN_AGAIN' }
	| { readonly kind: 'RERUN_IN_PLACE'; readonly reshapeReason?: string }
	| { readonly kind: 'SEND_BACK'; readonly candidate: WayBackCandidate; readonly reshapeReason?: string }
	| { readonly kind: 'PERSON_CHOOSES'; readonly rerunInPlace: boolean; readonly candidates: readonly WayBackCandidate[]; readonly reshapeReason?: string };

// ⭐ D87 — the one recommendation the rule reads beside `REQUEST_HUMAN_DECISION`; ⭐ D73, D87 — the recommendation that pauses the run for the sponsor.
// ⭐ L17c-2 (the lead's §8.3 ruling 6) — ~~`export const RESHAPE_PWU = 'RESHAPE_PWU';`~~ and ~~`export const REQUEST_HUMAN_DECISION =
// 'REQUEST_HUMAN_DECISION';`~~: defined beside the Historian's own cases that read them (`assurance-stage-rows.ts`), and named here as before.
export { REQUEST_HUMAN_DECISION, RESHAPE_PWU } from '../assurance/assurance-stage-rows.js';

/** ⭐⭐ THE WAY BACK, CHOSEN FROM THE ROUND'S RECORDS ALONE (see the header). */
export function wayBackChoice(r: RoundReading): WayBackChoice {
	if (r.stageRunning) return { kind: 'STAGE_RUNNING' };
	if (!r.stageRan) return { kind: 'RUN_STAGE' };
	// ⭐ L17c-2 (the lead's §8.3 ruling 6, §8.4 ruling 15) — ~~`const latest = r.historianAsks.at(-1);`~~ and the Historian's own cases after it (its latest
	// ask's REQUEST_HUMAN_DECISION; an ask not concluded, once or twice), moved whole and in their order to the one definition the run report reads each
	// round by (`historianAsksCase`): the sponsor's two cases and the ask again returned as it gives them, a concluded round going on as before.
	const asks = historianAsksCase(r.historianAsks);
	if (asks.kind !== 'CONCLUDED') return asks;
	if (r.stepBackNotRecorded) return { kind: 'SPONSOR_DECIDES', because: 'STEP_BACK_NOT_RECORDED' };
	// ⭐ L17c-2 — ~~`const action = latest.recommendedControlAction;`~~: the latest ask's, which a concluded round has.
	const action = r.historianAsks.at(-1)?.recommendedControlAction;
	const reason = action?.action === RESHAPE_PWU ? { reshapeReason: action.reason } : {};
	const d = r.diagnosis;
	if (d?.status === 'recorded' && d.named === r.rejectedUnitId && r.rerunInPlaceOffered) return { kind: 'RERUN_IN_PLACE', ...reason };
	const named = d?.status === 'recorded' ? r.candidates.find((c) => c.id === d.named) : undefined;
	if (named !== undefined) return { kind: 'SEND_BACK', candidate: named, ...reason };
	return { kind: 'PERSON_CHOOSES', rerunInPlace: r.rerunInPlaceOffered, candidates: r.candidates, ...reason };
}

/** ⭐ L17b7 (D96) — the kinds a concluded answer that recommends no control action can lead to: the way back by the diagnosis, or a person's choice. */
export type NoActionCase = Extract<WayBackChoice, { readonly kind: 'RERUN_IN_PLACE' | 'SEND_BACK' | 'PERSON_CHOOSES' }>;

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b7 — design D96 (`REG-D-205` (1); `REG-F-692`; the lead's §64 ruling 1) — THE WAY BACK IF THE HISTORIAN RECOMMENDS
 * NOTHING: the round's reading as `wayBackOffer` reads it, with the hold released, the step-back's gate passed and a concluded ask with no control
 * action appended as the latest, every other field as read; then the rule's own choice (`wayBackChoice`). Pure. Read while the stage runs, before the
 * Historian answers, so its prompt says what recommending nothing does (`historianInputOf`). ⭑ As the rule stands, it gives a `NoActionCase`, or
 * `RUN_STAGE` where the round holds no chapter part.
 */
export function wayBackIfNoAction(r: RoundReading): WayBackChoice {
	return wayBackChoice({
		...r,
		stageRunning: false,
		stepBackNotRecorded: false,
		historianAsks: [...r.historianAsks, { concluded: true, recommendedControlAction: null }]
	});
}

/** ⭐ L17b7 (D96) — whether a choice is one of the three kinds a concluded answer recommending nothing can lead to (`NoActionCase`): the one definition. */
export function isNoActionCase(choice: WayBackChoice): choice is NoActionCase {
	return choice.kind === 'RERUN_IN_PLACE' || choice.kind === 'SEND_BACK' || choice.kind === 'PERSON_CHOOSES';
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2026-12-19 (`REG-D-240` (5); `REG-F-754`; the lead's rulings 183 and 194) — WHETHER A
 * PERSON DECIDES THE ROUND'S WAY BACK: in the sponsor's three cases (`SPONSOR_DECIDES`) and on the person's choice (`PERSON_CHOOSES`, the workhorse
 * case). There the page shows the admitted sponsor the escalation package, and the sponsor's acts are taken on that round: the one definition the
 * page's `load` and the sponsor's acts read (`sponsorRecoveryOf`). On every other round the round's rule chooses the way back, or none is chosen yet.
 */
export function personDecides(choice: WayBackChoice): boolean {
	return choice.kind === 'SPONSOR_DECIDES' || choice.kind === 'PERSON_CHOOSES';
}

/**
 * ⭐⭐ L17b7 (D96; the lead's §64 ruling 2) — THE CASE'S WORDS, the lead's, in four forms: the re-run in place; the send-back, naming its unit by its title
 * and id; a person's choice where the round offers a way back; and a person's choice where it offers none — split as the page's own readers read the
 * choice (`offersRerunInPlace`, `sendBackCandidatesOf`). No final stop: the Historian's prompt sets them after `  - null, no action: `, as its sibling
 * lines have none.
 */
export function noActionCaseWords(choice: NoActionCase): string {
	if (choice.kind === 'RERUN_IN_PLACE')
		return 'the way back that follows from the diagnosis is then offered — the rejected unit’s own work re-run in place, with its reviews’ findings — and the loop goes on';
	if (choice.kind === 'SEND_BACK')
		return `the way back that follows from the diagnosis is then offered — the work of "${choice.candidate.title}" (${choice.candidate.id}), and of every started unit its work reached, redone by replacement — and the loop goes on`;
	return offersRerunInPlace(choice) || sendBackCandidatesOf(choice).length > 0
		? 'no way back follows from the diagnosis, so a person then chooses the way back from what the round offers'
		: 'no way back follows from the diagnosis and the round offers none, so a person then decides what happens next';
}

/** ⭐ What the round's rule offers a unit, read from the record: the round, its reading, and the way back chosen from it. */
export interface WayBackOffer {
	readonly roundId: string;
	readonly reading: RoundReading;
	readonly choice: WayBackChoice;
}

/**
 * ⭐ L17b2 (Codex's L17B2C-A01; the lead's r26 (1), r26a) — WHAT THE RULE READS OF THE STAGE: whether the round's stage or its re-ask runs in this
 * process now (the stage's hold, through its reader), and the round's open recurrences as the stage and the re-ask read them. Handed in by the caller —
 * the stage's own readers (`WAY_BACK_STAGE_READERS`), for the page's `load`, each act and the re-ask alike (§16 (4)) — since the stage's module reads
 * this one, and an import back would be a cycle.
 */
export interface StageReaders {
	readonly isRunning: (roundId: string) => boolean;
	readonly openRecurrences: (engine: EngineHandle, pwuId: string, roundId: string) => readonly unknown[];
}

/** The unit's lifecycle, execution and assurance states, as D71's offer reads them. */
const isRejectedState = (unit: { workLifecycleState?: unknown; executionState?: unknown; assuranceState?: unknown } | undefined): boolean =>
	unit?.workLifecycleState === 'UNDER_ASSURANCE' && unit.executionState === 'SUCCEEDED' && unit.assuranceState === 'REJECTED';

/**
 * ⭐⭐ THE ROUND'S RULE, READ FROM THE RECORD — on a unit in D71's rejected state with a governing declared policy's latest verdict REJECTED: its round, by
 * its opening verdict (the stage's offer's reading); whether the round's stage ran (its chapter part recorded); each ask of its Historian
 * (`historianAsksOf`); its diagnosis, its status and the unit it names; the units its work used (`sendBackOffer`'s candidates); and whether D71's
 * re-run may be offered on it at all (`rejectedRerunOffer`). `undefined` on any other unit: it has no round, and each act refuses it in its own words.
 * ⭐ L17b2 (Codex's L17B2C-A01; the lead's r26 (1), r26a) — and, through the stage's readers handed in (`stage`), whether the round's stage or its
 * re-ask runs now, and whether the round holds an open recurrence with no step-back record of any status. ⛔ `stage` has no default: a caller that
 * read no hold would offer the way back while a step-back is pending.
 */
export function wayBackOffer(engine: EngineHandle, pwuId: string, stage: StageReaders): WayBackOffer | undefined {
	const unit = engine.loadObject(pwuId)?.state as { workLifecycleState?: unknown; executionState?: unknown; assuranceState?: unknown } | undefined;
	if (!isRejectedState(unit)) return undefined;
	const { rejected } = rejectingVerdictFindings(engine, pwuId);
	if (rejected.length === 0) return undefined;
	const roundId = rejected[0]!.assessmentId;
	const ofRound = stageRecordsIn(engine).filter((r) => r.roundId === roundId);
	const diagnosis = ofRound.filter((r) => r.part === STAGE_PART.DIAGNOSIS).at(-1);
	const sendBack = sendBackOffer(engine, pwuId);
	const reading: RoundReading = {
		stageRunning: stage.isRunning(roundId),
		stageRan: ofRound.some((r) => r.part === STAGE_PART.CHAPTER),
		stepBackNotRecorded: stage.openRecurrences(engine, pwuId, roundId).length > 0 && !ofRound.some((r) => r.part === STAGE_PART.STEP_BACK),
		// ⭐ L17c-2 (row 2; the lead's §8.3 rulings 2 and 3) — and an ask no stage record names, its assessment's id beside it (`unrecordedAssessmentId`).
		historianAsks: historianAsksOf(engine, roundId).map((a) => ({
			concluded: a.concluded,
			recommendedControlAction: a.recommendedControlAction,
			...(a.record === null && a.assessmentId !== undefined ? { unrecordedAssessmentId: a.assessmentId } : {})
		})),
		diagnosis: diagnosis === undefined ? undefined : { status: diagnosis.status, named: diagnosis.named ?? null },
		rejectedUnitId: pwuId,
		candidates: 'refusedBecause' in sendBack ? [] : sendBack.candidates,
		rerunInPlaceOffered: !('refusedBecause' in rejectedRerunOffer(engine, pwuId))
	};
	return { roundId, reading, choice: wayBackChoice(reading) };
}

/** ⭐ D71 — whether the round's choice offers the rejected unit's own work re-run in place. */
export function offersRerunInPlace(choice: WayBackChoice): boolean {
	return choice.kind === 'RERUN_IN_PLACE' || (choice.kind === 'PERSON_CHOOSES' && choice.rerunInPlace);
}

/** ⭐ D72 — the units the round's choice offers the work sent back to: the one its diagnosis names, or every candidate where the person chooses. */
export function sendBackCandidatesOf(choice: WayBackChoice): readonly WayBackCandidate[] {
	if (choice.kind === 'SEND_BACK') return [choice.candidate];
	if (choice.kind === 'PERSON_CHOOSES') return choice.candidates;
	return [];
}

/** ⭐ L17b2 (Codex's L17B2C-A01; the lead's r26a) — the third case's first sentence. ⭐ L17c-2 (row 3; the lead's §8.3 ruling 4) — one constant: its words are written once. */
const STEP_BACK_NOT_RECORDED_SAID = 'The Historian found a known failure coming back, and the step-back it brings has no record in this round.';

/**
 * ⭐⭐ Ruling 14, §7 — THE SPONSOR'S CASE IN PLAIN WORDS, where no way back is offered: the Historian asks for the sponsor's decision, with its reason as it
 * gave it; or it did not reach a judgment twice. Then that no way back is offered and the sponsor decides. The page shows it (`sponsor-decides`), and the
 * lane names the case in its words. ⭐ L17c-2 (row 3; the lead's §8.3 ruling 4) — and, in either of those cases, the missing step-back named before the
 * last sentence where the round's reading says so (`stepBackNotRecorded`), as the third case names it.
 */
export const sponsorDecidesStatement = (offer: SponsorDecidesOffer): string =>
	`${sponsorDecidesBecause(offer)} No way back is offered: the sponsor decides.`;

type SponsorDecidesOffer = Pick<WayBackOffer, 'reading'> & { readonly choice: Extract<WayBackChoice, { kind: 'SPONSOR_DECIDES' }> };

/** ⭐ L17c-7 (design D79, amended 2026-12-25) — the case alone, in the same words: what the sponsor's own page says, since it offers their ways back below. */
export function sponsorDecidesBecause(offer: SponsorDecidesOffer): string {
	// ⭐ L17b2 (Codex's L17B2C-A01; the lead's r26a) — the third case, in the lead's plain words. ⭐ L17c-2 (row 3; the lead's §8.3 ruling 4) —
	// ~~`return 'The Historian found a known failure coming back, and the step-back it brings has no record in this round. No way back is offered: the
	// sponsor decides.';`~~: its first sentence the one constant (`STEP_BACK_NOT_RECORDED_SAID`), its words byte for byte.
	if (offer.choice.because === 'STEP_BACK_NOT_RECORDED')
		return STEP_BACK_NOT_RECORDED_SAID;
	// ⭐⭐ L17c-2 (row 3; design D73 amended, its line 1415; the lead's §8.3 ruling 4) — THE MISSING STEP-BACK NAMED IN EACH CASE: where the round's reading
	// says the step-back a recurrence brings has no record in this round (`stepBackNotRecorded`), the Historian's two cases name it too, the third case's
	// first sentence set after the case's own words and before the last; each case's words byte for byte where it is not missing.
	const stepBack = offer.reading.stepBackNotRecorded ? ` ${STEP_BACK_NOT_RECORDED_SAID}` : '';
	// ⭐ L17c-2 — ~~`return 'The Historian did not reach a judgment of the loop twice: asked once, and asked once more. No way back is offered: the sponsor
	// decides.';`~~ and ~~`. No way back is offered`~~ after the request's reason: each with the missing step-back, where it is missing, before the last.
	if (offer.choice.because === 'NOT_CONCLUDED_TWICE')
		return `The Historian did not reach a judgment of the loop twice: asked once, and asked once more.${stepBack}`;
	// ⭐ L17c-2 (the lead's §8.6 ruling 19) — ~~`const reason = offer.reading.historianAsks.at(-1)?.recommendedControlAction?.reason.trim() ?? '';`~~ and
	// ~~`reason === ''`~~: whether the Historian gave a reason is decided once, by the definition the run report reads too (`historianReasonOf`): the
	// reason, trimmed, quoted where it is not null; "and gave no reason" where it is null. The statement's words are byte for byte.
	const reason = historianReasonOf(offer.reading.historianAsks.at(-1)?.recommendedControlAction);
	return `The Historian asks for the sponsor’s decision${reason === null ? ', and gave no reason' : `: “${reason}”`}.${stepBack}`;
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2 — row 2 (`REG-F-677`; design D73 amended, its line 1413; the lead's §8.3 ruling 3, §8.4 rulings 11 and 13) — THE
 * PAGE NAMES THE MISSING RECORD: for each ask of the round that no stage record names (`unrecordedAssessmentId`), in the asks' order, the lead's sentence
 * naming its assessment; none while the round's stage or its re-ask runs (`STAGE_RUNNING`), when its record may yet be written. Pure. The page shows them
 * in an element of its own (`historian-record-missing`), beside the round's offers; the sponsor's statement is left as it is.
 */
export function historianRecordMissingSentences(offer: WayBackOffer): string[] {
	if (offer.choice.kind === 'STAGE_RUNNING') return [];
	return offer.reading.historianAsks.flatMap((a) =>
		a.unrecordedAssessmentId === undefined
			? []
			: [
					`The Historian’s assessment ${a.unrecordedAssessmentId} has no historical-assessment record in this round: the round’s rule counts it as an ask that did not conclude.`
				]
	);
}

/** ⭐ Why the round's rule offers no way back of either kind yet, or none at all: its stage not run, its Historian not concluded, or the sponsor deciding. */
function noWayBackYet(offer: WayBackOffer): string | undefined {
	const { choice, roundId } = offer;
	// ⭐ L17b2 (Codex's L17B2C-A01; the lead's r26 (1)(a)) — the round's stage, or its re-ask, running: said in its own words.
	if (choice.kind === 'STAGE_RUNNING')
		return (
			`the assurance stage of this round (${roundId}) is running now — its Historian, or the Unsticking Agent a recurrence brings, may yet record a ` +
			'part: no way back is offered until it has ended (design D73, D82)'
		);
	if (choice.kind === 'RUN_STAGE')
		return `the assurance stage of this round (${roundId}) has not run: no way back is offered until the round's Historian assessment is recorded (design D72, D73; L17b2 ruling 3)`;
	if (choice.kind === 'ASK_HISTORIAN_AGAIN')
		return `the Historian of this round (${roundId}) has not concluded: it is asked once more before any way back is offered (design D73; L17b2 ruling 7)`;
	if (choice.kind === 'SPONSOR_DECIDES') return sponsorDecidesStatement({ reading: offer.reading, choice });
	return undefined;
}

/**
 * ⭐⭐ §16 (4) — THE ROUND'S RULE, AS D71'S ACT READS IT, after its own rationale, target and state checks: why the re-run in place is not offered by the
 * round's records, or undefined where it is (or where the unit has no round, which its own check refuses first).
 */
export function rerunRefusedByRule(offer: WayBackOffer | undefined): string | undefined {
	if (offer === undefined || offersRerunInPlace(offer.choice)) return undefined;
	const yet = noWayBackYet(offer);
	if (yet !== undefined) return yet;
	if (offer.choice.kind === 'SEND_BACK')
		return (
			`the round's diagnosis names "${offer.choice.candidate.title}" (${offer.choice.candidate.id}), so the work is sent back to that unit alone, and ` +
			"the rejected unit's own work is not re-run in place (design D73, D72)"
		);
	return "the round's records offer no re-run in place of this unit's work (design D73)";
}

/** ⭐⭐ §16 (4) — THE ROUND'S RULE, AS D72'S ACT READS IT, after its own checks: why the work is not sent back to `targetId`, or undefined where it is. */
export function sendBackRefusedByRule(offer: WayBackOffer | undefined, targetId: string): string | undefined {
	if (offer === undefined || sendBackCandidatesOf(offer.choice).some((c) => c.id === targetId)) return undefined;
	const yet = noWayBackYet(offer);
	if (yet !== undefined) return yet;
	if (offer.choice.kind === 'RERUN_IN_PLACE')
		return "the round's diagnosis names the rejected unit itself, so its own work is re-run in place, and no work is sent back (design D73, D72)";
	if (offer.choice.kind === 'SEND_BACK')
		return (
			`the round's diagnosis names "${offer.choice.candidate.title}" (${offer.choice.candidate.id}), so the work is sent back to that unit alone, ` +
			`not to ${targetId || 'no unit'} (design D73, D72)`
		);
	return "the round's records offer no unit to send this work back to (design D73)";
}
