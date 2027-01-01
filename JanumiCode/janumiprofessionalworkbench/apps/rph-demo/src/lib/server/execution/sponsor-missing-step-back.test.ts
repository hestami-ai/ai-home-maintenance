// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D73, amended 2026-12-19 (`REG-D-240` (5)) — THE MISSING STEP-BACK IN THE NEXT WORKER'S FEEDBACK: where the
// sponsor's own way back goes ahead without the step-back its round asks for, the Decision records it and the worker that way back starts is told.
import { beforeAll, describe, expect, it, vi } from 'vitest';
const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});
import type { ArtifactStore } from '@janumipwb/rph-ports';
import { STAGE_PART } from '../assurance/assurance-stage-records.js';
import { hostOf, onState, recordOf, withoutObject, type PersonRecord, type RecordEdit } from './person-record.testing.js';
import { SPONSOR_MISSING_STEP_BACK } from './recovery-authority.js';
import { rejectedRound } from './rejected-round.testing.js';
import { feedbackForRerun, feedbackForSuccessor } from './successor-feedback.js';

/** A round whose recurrence asks for a step-back it does not record, its work then sent back to Source by the sponsor. */
async function arranged() {
	const r = await rejectedRound(presentation);
	const { first } = r;
	await r.part(STAGE_PART.CHAPTER, first, { statements: [{ text: 'The first verdict.', cites: [first.roundId] }] });
	const recurrenceId = await r.recurs(first);
	const paused = await recordOf(r.engine);
	expect(await r.act('sendWorkBack', { pwuId: first.verification.pwuId, targetId: first.source.pwuId, roundId: first.roundId, rationale: 'Make it again.' }))
		.toEqual({ advanced: 'work-sent-back' });
	const sentBack = await recordOf(r.engine);
	const successorOf = (id: string) => (sentBack.objects.get(id)!.state as { supersedingWorkUnitId: string }).supersedingWorkUnitId;
	const decisionId = sentBack.events.findLast(({ eventType }) => eventType === 'DecisionEffective')!.aggregateId;
	const considered = (sentBack.objects.get(decisionId)!.state as { consideredObservationIds: readonly string[] }).consideredObservationIds;
	expect(considered, 'the Decision considered each review’s finding and the recurrence').toEqual([expect.any(String), expect.any(String), recurrenceId]);
	return {
		first, recurrenceId, paused, sentBack, source: successorOf(first.source.pwuId), verification: successorOf(first.verification.pwuId), decisionId, considered
	};
}
let f: Awaited<ReturnType<typeof arranged>>;
beforeAll(async () => { f = await arranged(); });

const told = async (record: PersonRecord, pwuId: string) => {
	const { engine, content } = hostOf(record);
	return (await feedbackForSuccessor(engine, content as unknown as ArtifactStore, pwuId))!.feedback?.text;
};
/** The feedback's lines but the fact's own two. */
const without = (text: string) => text.replace('\n\n' + SPONSOR_MISSING_STEP_BACK, '');

describe('the missing step-back in the next worker’s feedback', () => {
	it('is told to the successor of the unit the work is sent back to, and to no other', async () => {
		const [source, verification] = [await told(f.sentBack, f.source), await told(f.sentBack, f.verification)];
		expect(source!.split(SPONSOR_MISSING_STEP_BACK)).toHaveLength(2);
		expect(source).toContain('\n\n' + SPONSOR_MISSING_STEP_BACK + '\n\nThe Historian’s judgment of the loop:');
		expect(verification).toMatch(/This unit is redone because a unit its work used was replaced/);
		expect(verification).not.toContain(SPONSOR_MISSING_STEP_BACK);
	});

	it.each<readonly [string, () => RecordEdit]>([
		['is not the sponsor’s', () => onState(f.decisionId, { authority: { actorId: 'local-professional', actorType: 'HUMAN' } })],
		['does not end with the fact', () => onState(f.decisionId, { rationale: 'Make it again.\n\n' + SPONSOR_MISSING_STEP_BACK + ' And more.' })],
		['has the fact in the sponsor’s own words alone', () => onState(f.decisionId, { rationale: 'Make it again. ' + SPONSOR_MISSING_STEP_BACK })],
		['considered nothing', () => onState(f.decisionId, { consideredObservationIds: [] })],
		['considered the reviews’ findings alone', () => onState(f.decisionId, { consideredObservationIds: f.considered.filter((id) => id !== f.recurrenceId) })],
		['considered a finding the record does not hold', () => onState(f.decisionId, { consideredObservationIds: ['obs_none'] })]
	])('is not told where the Decision %s, and the rest of the feedback is as it was', async (_, edit) => {
		expect(await told(edit()(f.sentBack), f.source)).toBe(without((await told(f.sentBack, f.source))!));
	});

	it('is not told where the replacement’s Decision is not in the record: nothing is, its round unknown', async () => {
		expect(await told(withoutObject(f.decisionId)(f.sentBack), f.source)).toBeUndefined();
	});

	it('is told to the unit re-run in place where the act found it missing, and only there', async () => {
		const { engine, content } = hostOf(f.paused);
		const { roundId, verification } = f.first;
		const rerun = async (...missing: boolean[]) =>
			(await feedbackForRerun(engine, content as unknown as ArtifactStore, verification.pwuId, roundId, ...(missing as [boolean?])))!.feedback.text;
		const found = await rerun(true);
		expect(found).toContain('\n\n' + SPONSOR_MISSING_STEP_BACK + '\n\nThe Historian’s judgment of the loop:');
		expect([await rerun(false), await rerun()]).toEqual([without(found), without(found)]);
	});
});
