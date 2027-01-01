// ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — design D73's rule with D87 and D72 (`REG-D-166` (2), (5), (6); `REG-D-167` (1), (2); the lead's
// rulings 3, 4, 7 and 14 on L17b2's Stage 0) — THE WAY BACK THE STRUCTURE OFFERS, CHOSEN FROM THE ROUND'S RECORDS ALONE.
//
// ⭑ THE CHOICE, as one pure function over the round as the record holds it (`wayBackChoice`); its reading from the record is
// `wayBackOffer`, held through the page (`assurance-stage.route.test.ts`). In order:
//   · no stage of the round yet: the stage, and no way back (D72's "When", with D76's interim; ruling 3);
//   · the Historian's latest answer recommending `REQUEST_HUMAN_DECISION`: no way back — the sponsor decides (D79, D87);
//   · the Historian not concluded — INCONCLUSIVE, refused at its completion, or not run: asked once more (ruling 7); not concluded twice: no
//     way back — the sponsor decides;
//   · otherwise, `RESHAPE_PWU` as nothing recommended, its reason carried (D87; ruling 4): the diagnosis naming the rejected unit, its own work
//     re-run in place (D71); naming an earlier candidate, the work sent back to that unit alone (D72); naming none, or a diagnosis refused,
//     failing or not run, the person's choice — the re-run beside every candidate.
import { describe, expect, it } from 'vitest';
// ⭐ L17b7 (D96) — ~~`import { wayBackChoice, type RoundReading } from './loop-rule.js';`~~: and the way back on no action, and its case's words.
// ⭐ L17c-2 (row 3) — ~~`import { noActionCaseWords, wayBackChoice, wayBackIfNoAction, type RoundReading } from './loop-rule.js';`~~: and the sponsor's statement.
// ⭐ L17c-7 (D79) — and whether a person decides a round's way back.
import { noActionCaseWords, personDecides, sponsorDecidesBecause, sponsorDecidesStatement, wayBackChoice, wayBackIfNoAction, type RoundReading, type WayBackChoice } from './loop-rule.js';
// ⭐ L17c-2 (the lead's §8.6 ruling 19, §8.7) — and whether the Historian gave a reason, from the one module that decides it.
import { historianReasonOf } from '../assurance/assurance-stage-rows.js';
// ⭐⭐ L17c-2b (design D106 (1)) — the module whole, so T8 reads the check's one definition, which `6fa6e5c2` does not export, through a cast.
import * as stageRows from '../assurance/assurance-stage-rows.js';

const SOURCE = { id: 'pwu_source', title: 'Source Construction' };
const TESTS = { id: 'pwu_tests', title: 'Unit Test Suite' };
const NOTHING = { concluded: true, recommendedControlAction: null } as const;
// ⭐ L17b2, after the independent review of the committed code (Codex's L17B2C-A01; the lead's r26 (1), r26a) — and the two readings that withhold the
// way back until the round's step-back: nothing of the round running, and no step-back missing, in every case below but this file's last describe's.
const round = (over: Partial<RoundReading>): RoundReading => ({
	stageRunning: false,
	stepBackNotRecorded: false,
	stageRan: true,
	historianAsks: [NOTHING],
	diagnosis: { status: 'recorded', named: SOURCE.id },
	rejectedUnitId: 'pwu_verification',
	candidates: [SOURCE, TESTS],
	rerunInPlaceOffered: true,
	...over
});

describe('⭐⭐ L17b2 (D73, D87, D72) — the way back, chosen from the round’s records alone', () => {
	it('⛔ RED FIRST — no stage of the round yet: the stage, and no way back', () => {
		expect(wayBackChoice(round({ stageRan: false, historianAsks: [], diagnosis: undefined }))).toEqual({ kind: 'RUN_STAGE' });
	});

	it('⛔ RED FIRST — the Historian recommends REQUEST_HUMAN_DECISION: no way back, the sponsor decides — whatever the diagnosis names', () => {
		for (const named of [SOURCE.id, 'pwu_verification', null])
			expect
				.soft(wayBackChoice(round({ historianAsks: [{ concluded: true, recommendedControlAction: { action: 'REQUEST_HUMAN_DECISION', reason: 'stuck' } }], diagnosis: { status: 'recorded', named } })), String(named))
				.toEqual({ kind: 'SPONSOR_DECIDES', because: 'REQUEST_HUMAN_DECISION' });
	});

	it('⛔ RED FIRST — not concluded once: the Historian asked again; not concluded twice: no way back, the sponsor decides', () => {
		const notConcluded = { concluded: false, recommendedControlAction: null };
		expect.soft(wayBackChoice(round({ historianAsks: [notConcluded] }))).toEqual({ kind: 'ASK_HISTORIAN_AGAIN' });
		expect.soft(wayBackChoice(round({ historianAsks: [] })), 'a stage whose Historian left no answer').toEqual({ kind: 'ASK_HISTORIAN_AGAIN' });
		expect.soft(wayBackChoice(round({ historianAsks: [notConcluded, notConcluded] }))).toEqual({ kind: 'SPONSOR_DECIDES', because: 'NOT_CONCLUDED_TWICE' });
	});

	it('⛔ RED FIRST — asked again and concluded: the way back by the diagnosis, as at a first answer', () => {
		expect(wayBackChoice(round({ historianAsks: [{ concluded: false, recommendedControlAction: null }, NOTHING] }))).toEqual({ kind: 'SEND_BACK', candidate: SOURCE });
	});

	it('⛔ RED FIRST — nothing recommended: the diagnosis names the rejected unit — its own work re-run in place; an earlier candidate — the work sent back to it alone', () => {
		expect.soft(wayBackChoice(round({ diagnosis: { status: 'recorded', named: 'pwu_verification' } }))).toEqual({ kind: 'RERUN_IN_PLACE' });
		expect.soft(wayBackChoice(round({ diagnosis: { status: 'recorded', named: TESTS.id } }))).toEqual({ kind: 'SEND_BACK', candidate: TESTS });
	});

	it('⛔ RED FIRST — the diagnosis names none, or was refused, failing or not run: the person’s choice, the re-run beside every candidate', () => {
		const choice = { kind: 'PERSON_CHOOSES', rerunInPlace: true, candidates: [SOURCE, TESTS] };
		for (const diagnosis of [
			{ status: 'recorded', named: null },
			{ status: 'refused', named: 'pwu_outside' },
			{ status: 'failing', named: null },
			{ status: 'not-run', named: null },
			undefined
		])
			expect.soft(wayBackChoice(round({ diagnosis })), JSON.stringify(diagnosis)).toEqual(choice);
	});

	// ⭐⭐ L17b2, Stage 3b (the lead's §33, item 4; brief-3b item 6) — A TEST THE MUTANTS OWED: the rule following a diagnosis that is not recorded. The
	// test above hands it one refused diagnosis, naming a unit that is no candidate, and failing and not-run ones that name none — so a rule that
	// followed a refused diagnosis to a real candidate, or to the rejected unit itself, SURVIVED it.
	it('⛔ RED FIRST — a diagnosis that is not recorded is not followed, whatever it names — refused, failing or not run, naming a real candidate or the rejected unit itself: the person’s choice, never the work sent back to that unit alone, never the re-run in place alone', () => {
		for (const status of ['refused', 'failing', 'not-run'])
			for (const named of [SOURCE.id, TESTS.id, 'pwu_verification'])
				expect.soft(wayBackChoice(round({ diagnosis: { status, named } })), `${status}, naming ${named}: followed`).toEqual({
					kind: 'PERSON_CHOOSES',
					rerunInPlace: true,
					candidates: [SOURCE, TESTS]
				});
	});

	it('⛔ RED FIRST — the rejected unit named, its own re-run not offered (no model does its work): the person’s choice among the candidates', () => {
		expect(wayBackChoice(round({ diagnosis: { status: 'recorded', named: 'pwu_verification' }, rerunInPlaceOffered: false }))).toEqual({
			kind: 'PERSON_CHOOSES',
			rerunInPlace: false,
			candidates: [SOURCE, TESTS]
		});
	});

	it('⛔ RED FIRST — RESHAPE_PWU offers the way back as nothing recommended does, its reason carried', () => {
		const reshape = { concluded: true, recommendedControlAction: { action: 'RESHAPE_PWU', reason: 'Build the reader in parts, each checked.' } };
		expect.soft(wayBackChoice(round({ historianAsks: [reshape] }))).toEqual({ kind: 'SEND_BACK', candidate: SOURCE, reshapeReason: 'Build the reader in parts, each checked.' });
		expect.soft(wayBackChoice(round({ historianAsks: [reshape], diagnosis: { status: 'recorded', named: 'pwu_verification' } }))).toEqual({
			kind: 'RERUN_IN_PLACE',
			reshapeReason: 'Build the reader in parts, each checked.'
		});
		expect.soft(wayBackChoice(round({ historianAsks: [reshape], diagnosis: undefined }))).toEqual({
			kind: 'PERSON_CHOOSES',
			rerunInPlace: true,
			candidates: [SOURCE, TESTS],
			reshapeReason: 'Build the reader in parts, each checked.'
		});
	});

	it('⭑ CONTROL — an action the policy does not permit, had it been recorded, is no recommendation the choice reads: the way back as nothing recommended', () => {
		expect(wayBackChoice(round({ historianAsks: [{ concluded: true, recommendedControlAction: { action: 'CHANGE_MODEL', reason: 'r' } }] }))).toEqual({
			kind: 'SEND_BACK',
			candidate: SOURCE
		});
	});
});

// ⭐⭐ L17b2, after the independent review of the committed code (Codex's L17B2C-A01; the lead's r26 (1), r26a) — NO WAY BACK BEFORE THE ROUND'S STEP-BACK:
// an open `KNOWN_FAILURE_RECURRENCE` observation "brings the Unsticking Agent (D75) before the way back" (D82). So none while the round's stage or its
// Historian's re-ask runs — the step-back may yet be recorded (r26 (1)(a)) — and none, read from the record, where the round holds an open recurrence and
// no step-back record of any status (r26a): the sponsor decides, a third case. ~~r26 (1)(b)'s "no step-back record of the round follows the latest
// concluded ask"~~ — struck by r26a: a round has one step-back (D73).
describe('⭐⭐ L17b2 (D82, D75; the lead’s r26 (1), r26a) — no way back before the round’s step-back', () => {
	it('⛔ RED FIRST — while the round’s stage or its Historian’s re-ask runs: no way back, whatever the records hold — and before its chapter is recorded too', () => {
		for (const diagnosis of [{ status: 'recorded', named: SOURCE.id }, { status: 'recorded', named: 'pwu_verification' }, undefined] as const)
			expect.soft(wayBackChoice(round({ stageRunning: true, diagnosis })), `running, ${JSON.stringify(diagnosis)}`).toEqual({ kind: 'STAGE_RUNNING' });
		expect.soft(wayBackChoice(round({ stageRunning: true, stageRan: false, historianAsks: [], diagnosis: undefined })), 'running, before its chapter').toEqual({
			kind: 'STAGE_RUNNING'
		});
		expect.soft(wayBackChoice(round({ stageRunning: true, historianAsks: [{ concluded: false, recommendedControlAction: null }] })), 'running, its Historian asked again').toEqual({
			kind: 'STAGE_RUNNING'
		});
	});

	it('⛔ RED FIRST — the round holding an open recurrence and no step-back record: no way back — the sponsor decides, the step-back’s case — whatever the diagnosis names', () => {
		for (const diagnosis of [{ status: 'recorded', named: SOURCE.id }, { status: 'recorded', named: 'pwu_verification' }, undefined] as const)
			expect.soft(wayBackChoice(round({ stepBackNotRecorded: true, diagnosis })), JSON.stringify(diagnosis)).toEqual({
				kind: 'SPONSOR_DECIDES',
				because: 'STEP_BACK_NOT_RECORDED'
			});
	});

	it('⭑ CONTROL — the Historian’s own cases stand before the step-back’s: its latest ask asking for the sponsor’s decision; not concluded once, the re-ask still offered (it runs the step-back the round has not had); not concluded twice; and with nothing running and no step-back missing, the way back the diagnosis’s, as before', () => {
		const paused = { concluded: true, recommendedControlAction: { action: 'REQUEST_HUMAN_DECISION', reason: 'stuck' } };
		const notConcluded = { concluded: false, recommendedControlAction: null };
		expect.soft(wayBackChoice(round({ historianAsks: [paused], stepBackNotRecorded: true }))).toEqual({ kind: 'SPONSOR_DECIDES', because: 'REQUEST_HUMAN_DECISION' });
		expect.soft(wayBackChoice(round({ historianAsks: [notConcluded], stepBackNotRecorded: true }))).toEqual({ kind: 'ASK_HISTORIAN_AGAIN' });
		expect.soft(wayBackChoice(round({ historianAsks: [notConcluded, notConcluded], stepBackNotRecorded: true }))).toEqual({
			kind: 'SPONSOR_DECIDES',
			because: 'NOT_CONCLUDED_TWICE'
		});
		expect.soft(wayBackChoice(round({ stageRunning: false, stepBackNotRecorded: false }))).toEqual({ kind: 'SEND_BACK', candidate: SOURCE });
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17b7 — design D96 (`REG-D-205` (1); `REG-F-692`; the lead's §64 rulings 1 and 2) — THE WAY BACK A CONCLUDED ANSWER
// THAT RECOMMENDS NOTHING GIVES THE ROUND, by the rule's own choice over the round's reading as read (the hold released, the step-back's gate passed and
// that answer appended as the latest ask), and THE CASE'S WORDS the Historian's prompt states, the lead's: four forms, the person's choice split by what
// the round offers (`offersRerunInPlace`, `sendBackCandidatesOf`).
describe('⭐⭐ L17b7 (D96) — the way back a concluded answer recommending nothing gives, and its words', () => {
	const REQUESTED = { concluded: true, recommendedControlAction: { action: 'REQUEST_HUMAN_DECISION', reason: 'a person must decide' } } as const;
	const UNCONCLUDED = { concluded: false, recommendedControlAction: null } as const;
	const AS_THE_STAGE_READS = { stageRunning: true, stepBackNotRecorded: true, historianAsks: [] };

	it('⛔ RED FIRST — L17b7 (D96): a concluded answer recommending nothing gives the rule’s own way back by the diagnosis — the re-run in place, the send-back to the named unit, or a person’s choice — the hold, a pending step-back and the earlier asks aside; and RUN_STAGE where the round has no chapter part', () => {
		expect(wayBackIfNoAction(round({ ...AS_THE_STAGE_READS, diagnosis: { status: 'recorded', named: 'pwu_verification' } })), 'the rejected unit named').toEqual({ kind: 'RERUN_IN_PLACE' });
		expect.soft(wayBackIfNoAction(round({ ...AS_THE_STAGE_READS, historianAsks: [REQUESTED] })), 'an earlier unit named, after an ask for the sponsor').toEqual({ kind: 'SEND_BACK', candidate: SOURCE });
		expect.soft(wayBackIfNoAction(round({ ...AS_THE_STAGE_READS, historianAsks: [UNCONCLUDED, UNCONCLUDED], diagnosis: { status: 'recorded', named: null } })), 'none named, after two unconcluded asks').toEqual({
			kind: 'PERSON_CHOOSES',
			rerunInPlace: true,
			candidates: [SOURCE, TESTS]
		});
		expect.soft(wayBackIfNoAction(round({ ...AS_THE_STAGE_READS, diagnosis: { status: 'failing', named: SOURCE.id } })), 'a diagnosis failing').toEqual({
			kind: 'PERSON_CHOOSES',
			rerunInPlace: true,
			candidates: [SOURCE, TESTS]
		});
		expect.soft(wayBackIfNoAction(round({ ...AS_THE_STAGE_READS, stageRan: false })), 'the function’s other kind: a round with no chapter part').toEqual({ kind: 'RUN_STAGE' });
	});

	// ⭐ The lead's §64, found besides 2, and question 3's case — A PERSON'S CHOICE CAN OFFER NOTHING: a rejected unit no model does the work of (no re-run
	// in place) whose work used no other unit's (no candidate) gives the person's choice with no way back in it, whether the diagnosis names none or the
	// rejected unit itself; and the rejected unit named where no re-run in place is offered gives the person's choice among the candidates.
	it('⛔ RED FIRST — L17b7 (D96): a person’s choice can offer nothing — with no re-run in place and no candidate, a concluded answer recommending nothing gives the person’s choice with no way back in it, the diagnosis naming none or the rejected unit itself; and the rejected unit named where no re-run in place is offered gives the person’s choice among the candidates', () => {
		const NOTHING_OFFERED = { ...AS_THE_STAGE_READS, rerunInPlaceOffered: false, candidates: [] };
		for (const named of [null, 'pwu_verification'])
			expect.soft(wayBackIfNoAction(round({ ...NOTHING_OFFERED, diagnosis: { status: 'recorded', named } })), `nothing offered, the diagnosis naming ${String(named)}`).toEqual({
				kind: 'PERSON_CHOOSES',
				rerunInPlace: false,
				candidates: []
			});
		expect.soft(
			wayBackIfNoAction(round({ ...AS_THE_STAGE_READS, rerunInPlaceOffered: false, diagnosis: { status: 'recorded', named: 'pwu_verification' } })),
			'the rejected unit named, no re-run in place offered'
		).toEqual({ kind: 'PERSON_CHOOSES', rerunInPlace: false, candidates: [SOURCE, TESTS] });
	});

	it('⛔ RED FIRST — L17b7 (D96): the case’s words, the lead’s, in four forms — the re-run in place, the send-back naming its unit, a person’s choice with a way back offered, and a person’s choice with none offered', () => {
		expect(noActionCaseWords({ kind: 'RERUN_IN_PLACE' }), 'the re-run in place').toBe(
			'the way back that follows from the diagnosis is then offered — the rejected unit’s own work re-run in place, with its reviews’ findings — and the loop goes on'
		);
		expect.soft(noActionCaseWords({ kind: 'SEND_BACK', candidate: SOURCE }), 'the send-back').toBe(
			'the way back that follows from the diagnosis is then offered — the work of "Source Construction" (pwu_source), and of every started unit its work reached, redone by replacement — and the loop goes on'
		);
		for (const offered of [
			{ rerunInPlace: true, candidates: [] },
			{ rerunInPlace: false, candidates: [SOURCE] }
		])
			expect.soft(noActionCaseWords({ kind: 'PERSON_CHOOSES', ...offered }), `a person’s choice, a way back offered: ${JSON.stringify(offered)}`).toBe(
				'no way back follows from the diagnosis, so a person then chooses the way back from what the round offers'
			);
		expect.soft(noActionCaseWords({ kind: 'PERSON_CHOOSES', rerunInPlace: false, candidates: [] }), 'a person’s choice, none offered').toBe(
			'no way back follows from the diagnosis and the round offers none, so a person then decides what happens next'
		);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2 (`REG-F-677`'s package) — row 3 (design D73 amended 2026-12-08, its line 1415; the lead's §8.3 ruling 4; the third
// sponsor's case is `REG-F-674`'s) — THE MISSING STEP-BACK NAMED IN EVERY SPONSOR'S CASE. Where the round's reading says the step-back a recurrence brings
// has no record in the round (`stepBackNotRecorded`), the sponsor's statement names it whichever case the choice shows: the third case's own first sentence,
// one constant, set after the case's own words and before "No way back is offered: the sponsor decides." At `92108bdf` the choice returns at the Historian's
// two cases before it reads the missing step-back (`wayBackChoice`, `loop-rule.ts` 93 to 97, then 98), and the statement holds the Historian's case alone
// (`sponsorDecidesStatement`, 222 to 225). ⭑ The choice's order is unchanged (the CONTROL above, of the Historian's own cases standing before the
// step-back's); the third case's words stay byte for byte, and so do the other two cases' where no step-back is missing. ⭑ Each statement is taken as the
// page takes it: the choice from `wayBackChoice` over the reading, then `sponsorDecidesStatement`; each asserted whole.
describe('⭐⭐ L17c-2 (row 3; D73 amended; the lead’s §8.3 ruling 4) — the missing step-back named in every sponsor’s case', () => {
	/** The third case's own first sentence (`sponsorDecidesStatement`, `loop-rule.ts` 221), the lead's ruling 4's constant. */
	const STEP_BACK_MISSING = 'The Historian found a known failure coming back, and the step-back it brings has no record in this round.';
	const REASON = 'the same failure comes back round on round';
	const REQUESTED = { concluded: true, recommendedControlAction: { action: 'REQUEST_HUMAN_DECISION', reason: REASON } } as const;
	const REQUESTED_NO_REASON = { concluded: true, recommendedControlAction: { action: 'REQUEST_HUMAN_DECISION', reason: '' } } as const;
	const UNCONCLUDED = { concluded: false, recommendedControlAction: null } as const;
	/** The sponsor's statement as the page takes it: the choice from `wayBackChoice` over `reading`, then `sponsorDecidesStatement`; any other choice said so. */
	const statementOf = (reading: RoundReading): string => {
		const choice = wayBackChoice(reading);
		return choice.kind === 'SPONSOR_DECIDES' ? sponsorDecidesStatement({ reading, choice }) : `(no sponsor’s case: the choice is ${choice.kind})`;
	};

	it('⛔ RED FIRST — L17c-2 (row 3): the Historian’s latest ask requesting the sponsor’s decision and the step-back with no record in the round: the statement holds the Historian’s request and its reason, then the missing step-back named, then that no way back is offered', () => {
		expect(statementOf(round({ historianAsks: [REQUESTED], stepBackNotRecorded: true })), 'the request, with its reason').toBe(
			'The Historian asks for the sponsor’s decision: “the same failure comes back round on round”. The Historian found a known failure coming back, and the step-back it brings has no record in this round. No way back is offered: the sponsor decides.'
		);
		expect.soft(statementOf(round({ historianAsks: [REQUESTED_NO_REASON], stepBackNotRecorded: true })), 'the request, with no reason').toBe(
			'The Historian asks for the sponsor’s decision, and gave no reason. The Historian found a known failure coming back, and the step-back it brings has no record in this round. No way back is offered: the sponsor decides.'
		);
	});

	it('⛔ RED FIRST — L17c-2 (row 3): two asks of the Historian that did not conclude and the step-back with no record in the round: the statement holds that case’s words, then the missing step-back named, then that no way back is offered', () => {
		expect(statementOf(round({ historianAsks: [UNCONCLUDED, UNCONCLUDED], stepBackNotRecorded: true }))).toBe(
			'The Historian did not reach a judgment of the loop twice: asked once, and asked once more. The Historian found a known failure coming back, and the step-back it brings has no record in this round. No way back is offered: the sponsor decides.'
		);
	});

	// ⭐ L17c-7 (design D79, amended 2026-12-25) — what the sponsor's own page says, since it offers their ways back below it.
	it('L17c-7 (red first): the case alone is each sponsor’s statement without its last sentence, in the same words', () => {
		const ended = ' No way back is offered: the sponsor decides.';
		for (const historianAsks of [[REQUESTED], [REQUESTED_NO_REASON], [UNCONCLUDED, UNCONCLUDED], undefined])
			for (const stepBackNotRecorded of historianAsks ? [true, false] : [true]) {
				const reading = round({ ...(historianAsks ? { historianAsks } : {}), stepBackNotRecorded });
				const choice = wayBackChoice(reading);
				if (choice.kind !== 'SPONSOR_DECIDES') throw new Error('arrangement: no sponsor’s case, but ' + choice.kind);
				expect(sponsorDecidesBecause({ reading, choice }) + ended).toBe(statementOf(reading));
				expect(sponsorDecidesBecause({ reading, choice })).not.toContain('No way back');
			}
	});

	it('⭑ CONTROL — L17c-2 (row 3): the third sponsor’s case, the step-back with no record after a concluded ask, says it byte for byte as before, the missing step-back named once', () => {
		const said = statementOf(round({ stepBackNotRecorded: true }));
		expect(said).toBe('The Historian found a known failure coming back, and the step-back it brings has no record in this round. No way back is offered: the sponsor decides.');
		expect.soft(said.split(STEP_BACK_MISSING).length - 1, 'the missing step-back is not named once').toBe(1);
	});

	it('⭑ CONTROL — L17c-2 (row 3): with no step-back missing, the Historian’s request, with its reason or with none, and its two asks that did not conclude are each said byte for byte as before', () => {
		expect.soft(statementOf(round({ historianAsks: [REQUESTED] })), 'the request, with its reason').toBe(
			'The Historian asks for the sponsor’s decision: “the same failure comes back round on round”. No way back is offered: the sponsor decides.'
		);
		expect.soft(statementOf(round({ historianAsks: [REQUESTED_NO_REASON] })), 'the request, with no reason').toBe(
			'The Historian asks for the sponsor’s decision, and gave no reason. No way back is offered: the sponsor decides.'
		);
		expect.soft(statementOf(round({ historianAsks: [UNCONCLUDED, UNCONCLUDED] })), 'two asks that did not conclude').toBe(
			'The Historian did not reach a judgment of the loop twice: asked once, and asked once more. No way back is offered: the sponsor decides.'
		);
	});

	// ⭐ L17c-2 (the lead's §8.6 ruling 19) — it pins the page's present behaviour, and the mutation round's mutant of `historianReasonOf` shows its red.
	it('⭑ CONTROL — L17c-2 (ruling 19): a request for the sponsor’s decision whose reason is spaces alone is said as one that gave no reason, with and without the step-back missing, byte for byte as before', () => {
		const REQUESTED_SPACES = { concluded: true, recommendedControlAction: { action: 'REQUEST_HUMAN_DECISION', reason: '   ' } } as const;
		expect.soft(statementOf(round({ historianAsks: [REQUESTED_SPACES] })), 'the request, its reason spaces alone').toBe(
			'The Historian asks for the sponsor’s decision, and gave no reason. No way back is offered: the sponsor decides.'
		);
		expect.soft(statementOf(round({ historianAsks: [REQUESTED_SPACES], stepBackNotRecorded: true })), 'the request, its reason spaces alone, the step-back missing').toBe(
			'The Historian asks for the sponsor’s decision, and gave no reason. The Historian found a known failure coming back, and the step-back it brings has no record in this round. No way back is offered: the sponsor decides.'
		);
	});

	// ⭐ L17c-2 (the lead's §8.7, round 2d) — it pins the function's contract, and the mutation round's mutant of its no-act branch shows its red.
	it('⭑ CONTROL — L17c-2 (ruling 19): whether the Historian gave a reason, by the one definition — null where there is no act, null or undefined, and where the reason is empty or spaces alone; and the reason trimmed where it holds words', () => {
		expect(
			[historianReasonOf(null), historianReasonOf(undefined), historianReasonOf({ reason: '' }), historianReasonOf({ reason: '   ' }), historianReasonOf({ reason: `  ${REASON}  ` })],
			'the one definition does not give null for no act, null or undefined, nor for a reason empty or of spaces alone, and the reason trimmed for one with spaces around it'
		).toEqual([null, null, null, null, REASON]);
	});

	// ⭐ L17c-2's round 3, step 1, amendment c (the lead's ruling 3 in `l17c-facts.md` §8.11; `build/l17c2-r3s1/amend-c.md` §3) — a pin, green at once: it pins that the sponsor's
	// statement quotes the reason of the round's LATEST ask (`sponsorDecidesStatement`'s `offer.reading.historianAsks.at(-1)`, `loop-rule.ts` 256; rulings 16, 18 and 19) where an
	// earlier ask gave a reason of its own, and the mutation round's mutant of that line shows its red. ⭐ L17c-2, Codex's review, L17C2-02 (`l17c-facts.md` §8.13, ruling 2; 2026-12-11) — ~~Every statement test above, and every one in the route test, holds a
	// round of one ask, whose first ask is its latest.~~: every statement test above, and every one in the route test, that quotes the Historian's request (the sponsor's case REQUEST_HUMAN_DECISION, with a reason or with none) holds a round of one ask, whose first ask is its latest.
	it('⭑ CONTROL — L17c-2 (row 3; rulings 16, 18 and 19, the latest ask): a round whose first ask did not conclude and recommends RESHAPE_PWU with a reason of its own, and whose latest requests the sponsor’s decision with a reason; and one whose latest requests it with a reason of spaces alone: each is the sponsor’s case, the Historian’s request, and its statement says the LATEST ask’s reason, or that it gave none, byte for byte as for a round of one ask', () => {
		const FIRST = { concluded: false, recommendedControlAction: { action: 'RESHAPE_PWU', reason: 'Build the reader in parts, each checked against a pipe.' } } as const;
		const REQUESTED_SPACES = { concluded: true, recommendedControlAction: { action: 'REQUEST_HUMAN_DECISION', reason: '   ' } } as const;

		const given = round({ historianAsks: [FIRST, REQUESTED] });
		expect(wayBackChoice(given), 'arrangement: the round whose latest ask gave a reason is not the sponsor’s case, the Historian’s request').toEqual({
			kind: 'SPONSOR_DECIDES',
			because: 'REQUEST_HUMAN_DECISION'
		});
		expect.soft(statementOf(given), 'the request, its latest ask’s reason, the first ask having given one of its own').toBe(
			'The Historian asks for the sponsor’s decision: “the same failure comes back round on round”. No way back is offered: the sponsor decides.'
		);

		const unsaid = round({ historianAsks: [FIRST, REQUESTED_SPACES] });
		expect(wayBackChoice(unsaid), 'arrangement: the round whose latest ask gave no reason is not the sponsor’s case, the Historian’s request').toEqual({
			kind: 'SPONSOR_DECIDES',
			because: 'REQUEST_HUMAN_DECISION'
		});
		expect.soft(statementOf(unsaid), 'the request, its latest ask having given no reason, the first ask having given one').toBe(
			'The Historian asks for the sponsor’s decision, and gave no reason. No way back is offered: the sponsor decides.'
		);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2b — design D106 (1) (`REG-D-231`) — T8: A PRESS OF THE STAGE OR OF THE RE-ASK ADDS EXACTLY ONE ASK OF THE
// HISTORIAN, by one pure function beside `historianAsksCase` in `assurance-stage-rows.ts`: null where the asks grew by one, else the design's words with
// their numbers. ⭑ ITS NAME, the design's: `historianAskCountRefusal(before, after)`. At `6fa6e5c2` there is no such export, so it is read here through a
// cast of the module whole.
describe('⭐⭐ L17c-2b (D106 (1); `REG-D-231`) — a press adds exactly one ask of the Historian, or says why not', () => {
	it('⛔ RED FIRST — L17c-2b (D106 (1)): a press adds exactly one ask — the check’s one definition', () => {
		const check = (stageRows as unknown as Readonly<Record<string, unknown>>).historianAskCountRefusal;
		expect(typeof check, 'assurance-stage-rows.ts exports no historianAskCountRefusal').toBe('function');
		const refusal = check as (before: number, after: number) => string | null;
		/** D106 (1)'s words, the design's, for a press that left the round's asks at `after` from `before`. */
		const words = (before: number, after: number): string =>
			`the asks of the Historian in this round numbered ${before} before this press and ${after} after it, where a press adds exactly one (design D106)`;
		expect.soft([refusal(0, 1), refusal(3, 4)], 'a press that added one ask is refused').toEqual([null, null]);
		expect
			.soft(
				[refusal(0, 0), refusal(1, 1), refusal(0, 2), refusal(2, 1)],
				'a press that did not add exactly one ask is not refused in the design’s words, with its numbers'
			)
			.toEqual([words(0, 0), words(1, 1), words(0, 2), words(2, 1)]);
	});
});

describe('L17c-7 (D79; REG-D-240 (5); the lead’s rulings 183 and 194) — whether a person decides the round’s way back', () => {
	it('a person decides in the sponsor’s cases and on the person’s choice, and on no other way back', () => {
		const choices: readonly WayBackChoice[] = [
			{ kind: 'STAGE_RUNNING' }, { kind: 'RUN_STAGE' }, { kind: 'ASK_HISTORIAN_AGAIN' }, { kind: 'SPONSOR_DECIDES', because: 'NOT_CONCLUDED_TWICE' },
			{ kind: 'RERUN_IN_PLACE' }, { kind: 'SEND_BACK', candidate: SOURCE }, { kind: 'PERSON_CHOOSES', rerunInPlace: true, candidates: [SOURCE] }
		];
		expect(choices.filter(personDecides).map(({ kind }) => kind)).toEqual(['SPONSOR_DECIDES', 'PERSON_CHOOSES']);
	});
});
