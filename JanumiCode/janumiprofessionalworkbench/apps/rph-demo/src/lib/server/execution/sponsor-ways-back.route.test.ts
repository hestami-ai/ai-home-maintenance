// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2026-12-19 (`REG-D-240` (5); the lead's rulings 183 and 194) — THE SPONSOR'S WAYS BACK AND
// STOP, by the page's own actions: on which round each is taken and for whom, what its Decision records, and what is refused with nothing recorded.
import { describe, expect, it, vi } from 'vitest';
const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});
import type { DecisionObject } from '@janumipwb/rph-contracts';
import { actions } from '../../../routes/undertakings/[id]/+page.server.js';
import { STAGE_PART } from '../assurance/assurance-stage-records.js';
import { mintUiId, type SponsorAdmission } from '../workbench.js';
import { actionEvent } from './begin-execute.testing.js';
import { onPolicy, recorded } from './person-record.testing.js';
import { pressedAtEachReading } from './recorded-meanwhile.testing.js';
import { REPLACE_REACHED_WORK_CITATION, RERUN_REJECTED_WORK_CITATION, SPONSOR_MISSING_STEP_BACK } from './recovery-authority.js';
import { rejectedRound, REJECTING, type SponsorAct } from './rejected-round.testing.js';

const ORDINARY: SponsorAdmission = { ok: false, code: 'RPH_AUTHORITY_INSUFFICIENT' };
const ACTS = ['rerunRejectedWork', 'sendWorkBack', 'stopSponsorRecovery'] as const;
const NOT_THIS_ROUND = 'The current sponsor pause does not match the submitted round.';
const MOVED = 'Nothing was recorded: something else was recorded meanwhile. The page now shows the record as it is: press again if the button is still there.';
/** An act's refusal, in its own words around `why`. */
const refused = (action: SponsorAct, why: string) => action === 'stopSponsorRecovery' ? { status: 409, data: { error: why } } : { status: 400, data: {
	error: (action === 'sendWorkBack' ? 'Sending the work back refused: ' : 'Re-running the work its declared reviews rejected refused: ') + why
} };

/** A round whose stage ran as `then` leaves it, and what each act posts on it. */
async function arranged(then: (r: Awaited<ReturnType<typeof rejectedRound>>) => Promise<unknown> = async () => undefined, stageRan = true) {
	const r = await rejectedRound(presentation);
	if (stageRan) await r.part(STAGE_PART.CHAPTER, r.first, { statements: [] });
	const found = await then(r);
	const { roundId, source, verification } = r.first;
	const fields = { pwuId: verification.pwuId, targetId: source.pwuId, roundId, rationale: 'As I judge it.' };
	/** What an act answers, with the events recorded meanwhile. */
	const press = async (action: SponsorAct, change: Partial<typeof fields> = {}, as?: Parameters<typeof r.act>[2]) => {
		const before = r.engine.readAllEvents().length;
		const reply = await r.act(action, { ...fields, ...change }, as);
		return { reply, events: r.engine.readAllEvents().slice(before) };
	};
	/** The Decision an act recorded, as the record holds it. */
	const decided = ({ events }: Awaited<ReturnType<typeof press>>) =>
		r.engine.loadObject(events.find(({ eventType }) => eventType === 'DecisionEffective')!.aggregateId)!.state as unknown as DecisionObject;
	return { ...r, found, fields, press, decided };
}

describe('a round whose stage has not run', () => {
	it('takes none of the sponsor’s acts, and shows the sponsor no package', async () => {
		const r = await arranged(undefined, false);
		for (const action of ACTS) expect(await r.press(action), action).toMatchObject({ reply: refused(action, NOT_THIS_ROUND), events: [] });
		expect(await r.shown()).not.toHaveProperty('sponsorEscalationByPwu');
	});
});

describe('a round the sponsor decides', () => {
	const paused = () => arranged(({ pause, first }) => pause(first));
	/** A round whose way back a person chooses, for the acts that both kinds refuse. */
	const chosenByAPerson = () => arranged(({ concludes, first }) => concludes(first));

	it('shows its package to the sponsor, for its unit alone, and to no other session', async () => {
		const r = await paused();
		expect(Object.keys((await r.shown()).sponsorEscalationByPwu!)).toEqual([r.fields.pwuId]);
		expect(await r.shown(ORDINARY)).not.toHaveProperty('sponsorEscalationByPwu');
	});

	// red first: the sponsor's page said that no way back is offered, above the ways back it offers them.
	it('says to the sponsor why they decide, and to any other session that no way back is offered as well', async () => {
		const r = await paused();
		const [sponsor, ordinary] = [await r.shown(), await r.shown(ORDINARY)].map((page) => page.sponsorDecidesByPwu?.[r.fields.pwuId]);
		const said = 'The Historian did not reach a judgment of the loop twice: asked once, and asked once more.';
		expect(sponsor).toEqual({ because: 'NOT_CONCLUDED_TWICE', said });
		expect(ordinary).toEqual({ ...sponsor, said: said + ' No way back is offered: the sponsor decides.' });
	});

	it.each(ACTS)('refuses %s on another of the unit’s verdicts, and on another Undertaking’s page', async (action) => {
		const [r, refusal] = [await paused(), { reply: refused(action, NOT_THIS_ROUND), events: [] }];
		expect(await r.press(action, { roundId: r.first.verdicts[1]! })).toMatchObject(refusal);
		expect(await r.press(action, {}, { page: 'und_other' })).toMatchObject(refusal);
	});

	it('refuses an ordinary way back, which names no round, because the sponsor decides: under the ordinary session and under the sponsor’s own', async () => {
		const r = await paused();
		const theSponsorDecides = { reply: { data: { error: expect.stringContaining('the sponsor decides') } }, events: [] };
		for (const action of ['rerunRejectedWork', 'sendWorkBack'] as const)
			for (const as of [{ sponsorSession: ORDINARY }, {}]) expect(await r.press(action, { roundId: '' }, as), action).toMatchObject(theSponsorDecides);
	});

	// red first: where the round's way back is one a person chooses, it was taken as the ordinary session's own act.
	it.each(['rerunRejectedWork', 'sendWorkBack'] as const)('refuses %s that names the round under any other session, as where the sponsor’s has ended', async (action) => {
		const why = 'Only the admitted sponsor may decide on this round. The page’s ordinary buttons name no round.';
		for (const round of [paused, chosenByAPerson])
			expect(await (await round()).press(action, {}, { sponsorSession: ORDINARY })).toMatchObject({ reply: refused(action, why), events: [] });
	});

	it('refuses Stop to the ordinary session, as the sponsor’s alone, and where it names no round', async () => {
		const r = await paused();
		expect(await r.press('stopSponsorRecovery', {}, { sponsorSession: ORDINARY }))
			.toMatchObject({ reply: { status: 403, data: { error: 'Only the admitted sponsor may record Stop.' } }, events: [] });
		expect(await r.press('stopSponsorRecovery', { roundId: '' })).toMatchObject({ reply: refused('stopSponsorRecovery', NOT_THIS_ROUND), events: [] });
	});

	it.each(ACTS)('refuses %s whole where something was recorded after the act read the round', async (action) => {
		const [r, pwaId] = [await paused(), mintUiId('pwa')];
		const session = { ...r.sponsor, dispatchBatch: (...batch: Parameters<typeof r.sponsor.dispatchBatch>) => {
			recorded('another act, meanwhile', [['CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { pwaId, name: 'Another', description: 'Meanwhile.', domain: 'software', version: '0.1.0' }]]);
			return r.sponsor.dispatchBatch(...batch);
		} };
		const { reply, events } = await r.press(action, {}, { sponsorSession: { ok: true, session } });
		expect(reply).toMatchObject(refused(action, MOVED));
		expect(events.map(({ eventType }) => eventType)).toEqual(['PwaCreated']);
	});

	it('records Stop with the sponsor’s reason, on the unit and the round, and moves nothing', async () => {
		const r = await paused();
		expect(await r.press('stopSponsorRecovery', { rationale: '  ' })).toMatchObject({ reply: { status: 400, data: { error: 'Give the reason for stopping this run.' } }, events: [] });
		const stopped = await r.press('stopSponsorRecovery');
		const { pwuId, roundId } = r.fields;
		const { id, ...decision } = r.decided(stopped);
		expect(stopped.reply).toEqual({ advanced: 'sponsor-recovery-stopped', sponsorStop: { pwuId, decisionId: id } });
		expect(stopped.events.map(({ eventType }) => eventType)).toEqual(['DecisionProposed', 'DecisionEffective']);
		expect(decision).toMatchObject({
			decisionType: 'REJECTION', selectedOption: 'STOP_RUN', subjectObjectIds: [pwuId, roundId], consideredObservationIds: [], authority: { actorId: 'local-sponsor' },
			rationale: 'As I judge it.\n\nAuthority: the sponsor’s Stop on this rejected round (D79, REG-D-166).'
		});
	});

	it('finds the Stop of the first press on a second with the same words, and records another for other words', async () => {
		const r = await paused();
		const { reply: first } = await r.press('stopSponsorRecovery', { rationale: 'Twice.' });
		expect(await r.press('stopSponsorRecovery', { rationale: 'Twice.' })).toEqual({ reply: first, events: [] });
		const other = await r.press('stopSponsorRecovery', { rationale: 'Another reason.' });
		expect(other.reply.sponsorStop!.decisionId).not.toBe(first.sponsorStop!.decisionId);
	});

	it('is re-run by the sponsor’s Decision, on the unit, its work and its verdicts, which says of no step-back that it is missing', async () => {
		const r = await paused();
		const { subjectObjectIds, rationale, authority, consideredObservationIds } = r.decided(await r.press('rerunRejectedWork'));
		expect(authority.actorId).toBe('local-sponsor');
		expect(subjectObjectIds).toEqual([r.fields.pwuId, r.first.verification.planId, r.first.verification.artifactId, ...r.first.verdicts]);
		expect(rationale).toBe('As I judge it.\n\n' + RERUN_REJECTED_WORK_CITATION);
		expect(consideredObservationIds, 'each review’s finding').toHaveLength(2);
	});
});

describe('a round whose Historian found a known failure again, and that records no step-back', () => {
	it('is re-run by a Decision that considers the recurrence and ends with the missing step-back', async () => {
		const r = await arranged(({ recurs, first }) => recurs(first));
		const { rationale, consideredObservationIds } = r.decided(await r.press('rerunRejectedWork'));
		expect(rationale).toBe('As I judge it.\n\n' + RERUN_REJECTED_WORK_CITATION + '\n\n' + SPONSOR_MISSING_STEP_BACK);
		expect(consideredObservationIds).toEqual([expect.any(String), expect.any(String), r.found]);
	});
});

describe('a round whose Historian found a known failure again, and that records its step-back', () => {
	it('is re-run and sent back by the sponsor’s Decision, which says of no step-back that it is missing and considers no recurrence', async () => {
		for (const [action, citation] of [['rerunRejectedWork', RERUN_REJECTED_WORK_CITATION], ['sendWorkBack', REPLACE_REACHED_WORK_CITATION]] as const) {
			const r = await arranged(async ({ recurs, part, first }) => {
				await part(STAGE_PART.STEP_BACK, first, {
					questions: [{ reconsider: 'the source', question: 'What does the verification assume of the source that it does not say?' }],
					facts: [{ fact: 'The same failure came back.', source: 'the Historian’s finding' }]
				});
				return recurs(first);
			});
			const { authority, rationale, consideredObservationIds } = r.decided(await r.press(action));
			expect({ by: authority.actorId, rationale }, action).toEqual({ by: 'local-sponsor', rationale: 'As I judge it.\n\n' + citation });
			expect(consideredObservationIds, action).toHaveLength(2);
			expect(consideredObservationIds, action).not.toContain(r.found);
		}
	});
});

describe('a round whose way back a person chooses', () => {
	// red first, in the sponsor's browser: the page's ordinary form names no round, and was refused there as naming another.
	it.each([
		['the ordinary session', { sponsorSession: ORDINARY }, { roundId: '' }, 'local-professional'],
		['the sponsor’s session naming no round', {}, { roundId: '' }, 'local-professional'],
		['the sponsor on the round itself', {}, {}, 'local-sponsor']
	] as const)('is taken by %s, by their own Decision, and shown to the sponsor as theirs to choose', async (_whose, as, change, actorId) => {
		for (const [action, citation] of [['rerunRejectedWork', RERUN_REJECTED_WORK_CITATION], ['sendWorkBack', REPLACE_REACHED_WORK_CITATION]] as const) {
			const r = await arranged(({ concludes, first }) => concludes(first));
			expect(Object.keys((await r.shown()).sponsorEscalationByPwu!), action).toEqual([r.fields.pwuId]);
			const { authority, rationale } = r.decided(await r.press(action, change, as));
			expect({ by: authority.actorId, rationale }, action).toEqual({ by: actorId, rationale: 'As I judge it.\n\n' + citation });
		}
	});
});

// red first, but for a re-run and a send-back where the unit was abandoned, which were refused already: an act counted the recorded events once it had read
// the round, so what another program had recorded meanwhile was counted, and not seen.
describe.each([
	['abandoned the unit', async ({ undertakingId, fields: { pwuId } }: Awaited<ReturnType<typeof arranged>>) => expect(await actions.abandonPwu({
		...actionEvent('abandonPwu', { pwuId, reason: 'No longer wanted.' }), params: { id: undertakingId }, locals: { sponsorSession: ORDINARY }
	} as never), 'arrangement').toEqual({ advanced: 'abandoned' })],
	['suspended the policy whose verdict opened the round', () => onPolicy('suspendPolicy', REJECTING[0])]
] as const)('a round the sponsor decides, where another program %s', (what, other) => {
	it.each(ACTS)(`is left as it is by %s where another program ${what}, whichever of the act’s readings found the record as it was before`, async (action) => {
		const r = await arranged(({ pause, first }) => pause(first));
		const pressed = await pressedAtEachReading(() => other(r), () => r.act(action, r.fields));
		expect(pressed.flatMap(({ events }) => events)).toEqual([]);
		for (const { answer } of pressed) expect(answer).toMatchObject({ status: expect.any(Number), data: { error: expect.any(String) } });
		expect(pressed.at(-1)!.answer, 'CONTROL — the act is taken on the record as it was, and refused only for what was recorded since').toMatchObject(refused(action, MOVED));
	});
});
