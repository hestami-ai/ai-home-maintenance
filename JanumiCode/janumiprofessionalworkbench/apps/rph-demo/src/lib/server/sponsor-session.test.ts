// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79 — THE SPONSOR'S SESSION: whose act a batch records, when a batch is refused whole, and the one way a
// release candidate is confirmed. Each refusal is checked against the record: nothing was added to it.
import { vi } from 'vitest';

const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});

import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { isStandaloneSponsorActor, STANDALONE_SPONSOR_ACTOR } from '../standalone-sponsor-actor.js';
import { createBaselineCandidateConfirmationAuthority } from './baseline-candidate-confirmation-authority.js';
import { holdForDraft, releaseDraft } from './open-drafts.js';
import { runSponsorAssurance, runSponsorSteps, type Step } from './stage-deps.js';
import { dispatch, dispatchBatch, mintUiId, type UiCommandInput } from './workbench.js';
import { openPersonStep } from './execution/person-record.testing.js';

describe('L17c-7 (D79) the sponsor’s public identity', () => {
	it('is the person, the kind of actor and the session together', () => {
		expect(isStandaloneSponsorActor({ ...STANDALONE_SPONSOR_ACTOR })).toBe(true);
		expect(isStandaloneSponsorActor({ ...STANDALONE_SPONSOR_ACTOR, displayName: 'Another name' })).toBe(true);
		for (const change of [{ actorId: 'local-professional' }, { actorType: 'AGENT' as const }, { executionInstanceId: 'jpwb-workbench-session' }])
			expect(isStandaloneSponsorActor({ ...STANDALONE_SPONSOR_ACTOR, ...change }), JSON.stringify(change)).toBe(false);
		expect(isStandaloneSponsorActor(undefined)).toBe(false);
	});
});

describe('L17c-7 (D79) the server’s authority to confirm a release candidate', () => {
	const candidate = {
		undertakingId: 'und_fixture', undertakingSemanticVersion: 1, pwuId: 'pwu_fixture', pwuSemanticVersion: 1, baselineId: 'base_fixture',
		baselineSemanticVersion: 1, deliveryArtifactId: 'art_fixture', deliveryArtifactSemanticVersion: 1, deliveryContentHash: 'sha256:' + 'a'.repeat(64)
	};
	const sponsor = STANDALONE_SPONSOR_ACTOR;

	it('admits the sponsor’s own confirmation of the candidate being confirmed, once', () => {
		const { authorize, confirming } = createBaselineCandidateConfirmationAuthority();
		expect(confirming(candidate, () => [authorize(sponsor, { ...candidate }), authorize(sponsor, candidate)])).toEqual([true, false]);
	});

	it('admits nothing while no confirmation is being made: before one, after one, and after one that threw', () => {
		const { authorize, confirming } = createBaselineCandidateConfirmationAuthority();
		expect(authorize(sponsor, candidate)).toBe(false);
		expect(confirming(candidate, () => 'the engine never asked')).toBe('the engine never asked');
		expect(authorize(sponsor, candidate)).toBe(false);
		expect(() => confirming(candidate, () => { throw new Error('the batch failed'); })).toThrow('the batch failed');
		expect(authorize(sponsor, candidate)).toBe(false);
	});

	it('refuses any other candidate and any other actor, and neither uses up what the sponsor may do', () => {
		const { authorize, confirming } = createBaselineCandidateConfirmationAuthority();
		confirming(candidate, () => {
			for (const [field, value] of Object.entries(candidate))
				expect(authorize(sponsor, { ...candidate, [field]: typeof value === 'number' ? value + 1 : value + '-other' }), field).toBe(false);
			expect(authorize({ ...sponsor, actorId: 'local-professional' }, candidate)).toBe(false);
			expect(authorize(sponsor, candidate)).toBe(true);
		});
	});
});

describe('L17c-7 (D79) the sponsor’s batches', () => {
	let step: Awaited<ReturnType<typeof openPersonStep>>;
	beforeAll(async () => { step = await openPersonStep(presentation); });
	const count = () => step.engine.readAllEvents().length;
	/** What an act recorded, by whom; an act that is refused must record nothing. */
	const recordedBy = (act: () => unknown) => {
		const before = count();
		act();
		return step.engine.readAllEvents().slice(before).map(({ eventType, actor }) => [eventType, actor.actorId]);
	};
	const baseline = (): UiCommandInput => ({ commandType: 'CreateBaseline', targetAggregateType: 'BASELINE', targetAggregateId: mintUiId('base'),
		payload: { baselineType: 'RELEASE', itemObjectIds: [step.work.artifactId] } });
	/** What the sponsor may confirm: another release candidate of the same delivery, not confirmed yet. */
	const unconfirmed = () => {
		const made = baseline();
		expect(step.sponsor.dispatchBatch([made], count()).ok, 'arrangement: the release candidate').toBe(true);
		return { ...step.candidate, baselineId: made.targetAggregateId };
	};
	const refusedStep = (): Step => ['CreateBaseline', 'BASELINE', step.baselineId, { baselineType: 'RELEASE', itemObjectIds: [step.work.artifactId] }];
	const goodStep = (): Step => { const { commandType, targetAggregateType, targetAggregateId, payload } = baseline(); return [commandType, targetAggregateType, targetAggregateId, payload]; };

	it('records the reviewer’s acts as the reviewer’s and the sponsor’s own as the sponsor’s, in the one transaction', () => {
		expect(recordedBy(() => expect(step.sponsor.dispatchBatch([baseline()], count()).ok).toBe(true))).toEqual([['BaselineCreated', 'local-sponsor']]);
		expect(recordedBy(() => expect(step.sponsor.dispatchAssuranceBatch([baseline(), baseline()], [baseline()], count()).ok).toBe(true)))
			.toEqual([['BaselineCreated', 'assurance-reviewer-1'], ['BaselineCreated', 'assurance-reviewer-1'], ['BaselineCreated', 'local-sponsor']]);
	});

	it('refuses each act whole where the record holds other than the events the act was read from', () => {
		const candidate = unconfirmed();
		const acts = {
			dispatchBatch: (events: number) => step.sponsor.dispatchBatch([baseline()], events),
			dispatchAssuranceBatch: (events: number) => step.sponsor.dispatchAssuranceBatch([baseline()], [baseline()], events),
			confirmBaselineAcceptanceCandidate: (events: number) => step.sponsor.confirmBaselineAcceptanceCandidate(candidate, events)
		};
		for (const [name, act] of Object.entries(acts)) {
			for (const off of [-1, 1])
				expect(recordedBy(() => expect(act(count() + off), name).toMatchObject({ ok: false, guardConflict: expect.anything() })), name).toEqual([]);
			expect(recordedBy(() => expect(act(count()).ok, name).toBe(true)), name + ': the control').not.toEqual([]);
		}
	});

	it('refuses a batch that writes a PWA an open draft holds, whichever party writes it', () => {
		const pwaId = mintUiId('pwa');
		const write = { commandType: 'CreatePwa', targetAggregateType: 'PROFESSIONAL_WORK_ARCHITECTURE', targetAggregateId: pwaId,
			payload: { pwaId, name: 'Held', description: 'A PWA under a draft.', domain: 'software', version: '0.1.0' } };
		const acts = {
			dispatchBatch: () => step.sponsor.dispatchBatch([baseline(), write], count()),
			'the reviewer’s part': () => step.sponsor.dispatchAssuranceBatch([write], [baseline()], count()),
			'the sponsor’s part': () => step.sponsor.dispatchAssuranceBatch([baseline()], [write], count())
		};
		holdForDraft(pwaId, 'turn_fixture');
		for (const [name, act] of Object.entries(acts)) {
			const refusals: unknown[] = [];
			expect(recordedBy(() => refusals.push(act())), name).toEqual([]);
			expect(refusals, name).toMatchObject([{ ok: false, failedIndex: 0, results: [{ status: 'REJECTED', error: { message: expect.stringContaining('turn_fixture') } }] }]);
		}
		releaseDraft(pwaId, 'turn_fixture');
		expect(acts['the sponsor’s part']().ok, 'the control').toBe(true);
	});

	it('confirms a release candidate by its own act alone: no other dispatch of the same command is admitted, the sponsor’s among them', () => {
		const candidate = unconfirmed();
		const { pwuId, ...payload } = candidate;
		const command = { commandType: 'ConfirmBaselineAcceptanceCandidate', targetAggregateType: 'PROFESSIONAL_WORK_UNIT', targetAggregateId: pwuId, payload };
		const others = {
			'the ordinary session': () => dispatch(command.commandType, command.targetAggregateType, command.targetAggregateId, payload).status === 'ACCEPTED',
			'the ordinary session’s batch': () => dispatchBatch([command]).ok,
			'the sponsor’s dispatch': () => step.sponsor.dispatch(command).status === 'ACCEPTED',
			'the sponsor’s batch': () => step.sponsor.dispatchBatch([command], count()).ok,
			'the sponsor’s assurance batch': () => step.sponsor.dispatchAssuranceBatch([], [command], count()).ok
		};
		for (const [name, act] of Object.entries(others)) expect(recordedBy(() => expect(act(), name).toBe(false)), name).toEqual([]);
		expect(recordedBy(() => expect(step.sponsor.confirmBaselineAcceptanceCandidate(candidate, count()).ok).toBe(true)), 'the control')
			.toEqual([['BaselineAcceptanceCandidateConfirmed', 'local-sponsor']]);
	});

	it('says that the record changed, or which command was refused', () => {
		const changed = 'Nothing was recorded: something else was recorded meanwhile. The page now shows the record as it is: press again if the button is still there.';
		expect(runSponsorSteps([goodStep()], step.sponsor, count())).toBeNull();
		expect(runSponsorSteps([goodStep()], step.sponsor, count() - 1)).toBe(changed);
		expect(runSponsorSteps([goodStep(), refusedStep()], step.sponsor, count())).toMatch(/^CreateBaseline: ./);
		expect(runSponsorAssurance([goodStep()], [goodStep()], step.sponsor, count())).toBeNull();
		expect(runSponsorAssurance([goodStep()], [goodStep()], step.sponsor, count() - 1)).toBe(changed.replace('Nothing was', 'No verdict was'));
		const observation: Step = ['RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', mintUiId('obs'), {}];
		expect(runSponsorAssurance([goodStep(), observation], [goodStep()], step.sponsor, count())).toMatch(/^RecordAssuranceObservation: ./);
		expect(runSponsorAssurance([goodStep()], [goodStep(), observation], step.sponsor, count())).toMatch(/^RecordAssuranceObservation: ./);
	});

	it.each([
		'recordAssurance', 'rerunDeclaredReviews', 'markSatisfied', 'rerunRejectedWork', 'sendWorkBack', 'stopSponsorRecovery', 'abandonPwu'
	])('L17c-7: after a refused %s the page reads the record again, as the answer says', (action) => {
		const page = readFileSync(new URL('../../routes/undertakings/[id]/+page.svelte', import.meta.url), 'utf8');
		const forms = page.match(new RegExp(String.raw`<form\b[^>]*\baction="\?/${action}"[^>]*>`, 'g')) ?? [];
		expect(forms).not.toEqual([]);
		for (const form of forms) expect(form).toMatch(/ use:enhance=\{(reread|reloadAfterRefusal)\}/);
		expect(page).toContain('{@const reread = p.personStep ? reloadAfterRefusal : undefined}');
	});
});
