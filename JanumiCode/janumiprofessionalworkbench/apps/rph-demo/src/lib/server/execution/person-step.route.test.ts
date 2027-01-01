// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2026-12-19 (`REG-D-240` (4)) — THE PAGE'S ACTS ON A PERSON'S STEP: the sponsor opens it, reads
// the delivery and the materials, creates and confirms its release candidate and records the Decision. Each act runs through the page's own actions on a
// record the Workbench's own acts made (`person-record.testing.ts`). Each refusal differs from an accepted press by one fact and records nothing.
import { vi } from 'vitest';

const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});

import { getObject } from '@janumipwb/rph-engine';
import { beforeEach, describe, expect, it } from 'vitest';
import { actions } from '../../../routes/undertakings/[id]/+page.server.js';
import type { Step } from '../stage-deps.js';
import { actingActor } from '../identity.js';
import { getArtifactStore, getEngine, mintUiId, uiSession, type SponsorSession } from '../workbench.js';
import { beginExecuteSteps } from './begin-execute-steps.js';
import { DELIVERY_TEXT, onPolicy, openPersonStep, pageShownTo, promotionPolicyOn, recorded, sentByPressing, SUPPORTING_TEXT } from './person-record.testing.js';
import { pressedAtEachReading } from './recorded-meanwhile.testing.js';
import { replacementPlan } from './send-back.js';

type Opened = Awaited<ReturnType<typeof openPersonStep>>;
type Action = keyof typeof actions;
type Fields = Readonly<Record<string, string>>;
interface Press {
	/** The session the request was admitted under: the sponsor's unless another is given; `ordinary` was not admitted as the sponsor's. */
	readonly session?: SponsorSession | 'ordinary';
	readonly undertakingId?: string;
}

/** One press of a page's action: its answer, the headers it set and what it recorded. */
async function press(step: Opened, action: Action, fields: Fields, as: Press = {}) {
	const body = new FormData();
	for (const [name, value] of Object.entries(fields)) body.set(name, value);
	return sent(step, action, body, as);
}
/** The same press, of a form filled in already. */
async function sent(step: Opened, action: Action, body: FormData | URLSearchParams, { session = step.sponsor, undertakingId = step.undertakingId }: Press = {}) {
	const setHeaders = vi.fn();
	const before = step.engine.readAllEvents().length;
	const answer: unknown = await actions[action]({
		request: new Request('http://localhost/undertakings/x?/' + action, { method: 'POST', body }), params: { id: undertakingId }, setHeaders,
		locals: { sponsorSession: session === 'ordinary' ? { ok: false, code: 'RPH_AUTHORITY_INSUFFICIENT' } : { ok: true, session } }
	} as never);
	return { answer, headers: setHeaders.mock.calls.flat(), events: step.engine.readAllEvents().slice(before) };
}
const refusal = (status: number, error: string) => ({ answer: expect.objectContaining({ status, data: { error } }), headers: [], events: [] });
const NO_STORE = [{ 'cache-control': 'no-store' }];

/** While `act` runs, the engine reads these recorded objects with some fields told otherwise; what is recorded stays as it is. */
async function whileTold<T>({ engine }: Opened, told: Readonly<Record<string, Readonly<Record<string, unknown>>>>, act: () => Promise<T>): Promise<T> {
	const read = engine.loadObject.bind(engine);
	for (const id of Object.keys(told)) if (!read(id)) throw new Error('The record has no object ' + id);
	const reading = vi.spyOn(engine, 'loadObject').mockImplementation((id) => {
		const row = read(id);
		return row && told[id] ? { ...row, state: { ...(row.state as object), ...told[id] } } : row;
	});
	try {
		return await act();
	} finally {
		reading.mockRestore();
	}
}
/** The step's type told to be another kind of person's step. */
const OF_ANOTHER_TYPE = { pwuKind: 'REQUIREMENT_DEFINITION' };

/** Something recorded by another act: evidence proposed beside the step. */
const anotherAct = ({ supporting, undertakingId }: Opened) => {
	const evidenceId = mintUiId('evd');
	recorded('another act', [['ProposeEvidence', 'EVIDENCE', evidenceId, {
		evidenceId, evidenceType: 'OBSERVATION', contentReference: {}, producedBy: { actorId: 'actor_other', actorType: 'HUMAN', displayName: 'Another' },
		scope: 'a note beside ' + undertakingId + ' and ' + supporting.pwuId, limitations: [], capturedAt: '2026-12-24T00:00:00.000Z', supportsClaimIds: [],
		contradictsClaimIds: []
	}]]);
};
/** The sponsor's session, the record moving between the page's reading of it and this write. */
const movedBefore = (step: Opened, write: 'dispatchBatch' | 'confirmBaselineAcceptanceCandidate'): SponsorSession => ({
	...step.sponsor,
	[write]: (first: never, expectedEventCount: number) => {
		anotherAct(step);
		return step.sponsor[write](first, expectedEventCount);
	}
});
/** While `act` runs, the record moves at each of its first reads of the content store, as many as `reads` says. */
async function movedAtARead<T>(step: Opened, act: () => Promise<T>, reads = 1): Promise<T> {
	const store = getArtifactStore();
	const read = store.get.bind(store);
	let made = 0;
	const moving = vi.spyOn(store, 'get').mockImplementation(async (key) => {
		if (made++ < reads) anotherAct(step);
		return read(key);
	});
	try {
		const done = await act();
		expect(moving, 'arrangement: the content store was read').toHaveBeenCalled();
		return done;
	} finally {
		moving.mockRestore();
	}
}
/** Only the other act was recorded. */
const ONLY_THE_OTHER_ACT = [expect.objectContaining({ eventType: 'EvidenceProposed' })];
const refusedByAMoveBeside = (...said: Parameters<typeof refusedBeside>) => ({ ...refusedBeside(...said), events: ONLY_THE_OTHER_ACT });

const pinOf = ({ artifactId, semanticVersion, contentHash }: Opened['work']) => ({ artifactId, semanticVersion, contentHash });
const productFields = (step: Opened, work: Opened['work']): Fields =>
	({ pwuId: step.personId, artifactId: work.artifactId, semanticVersion: String(work.semanticVersion), contentHash: work.contentHash });
const deliveryFields = (step: Opened) => productFields(step, step.work);
const candidateField = (id: string, semanticVersion = 1): Fields => ({ baselineCandidate: JSON.stringify([id, semanticVersion]) });
const materialFields = ({ work, supporting }: Opened): Fields => ({
	supportingEvidence: JSON.stringify([work.evidenceId, 1]), supportingWorkProduct: JSON.stringify([supporting.artifactId, 1, supporting.contentHash])
});
const decisionFields = (step: Opened): Fields => ({
	...deliveryFields(step), ...materialFields(step), confirmationEventId: step.confirmationEventId, decisionType: 'APPROVAL',
	rationale: 'The delivery meets its criteria.', residualRisks: 'Only the fixture was judged.'
});

/** The sponsor's five acts on an open step, each with what an accepted press of it sends. */
const ACTS = [
	{ act: 'reviewPersonDelivery', kind: 'delivery', fields: deliveryFields },
	{ act: 'createPersonReleaseCandidate', kind: 'delivery', fields: deliveryFields },
	{ act: 'confirmPersonReleaseCandidate', kind: 'delivery', fields: (step: Opened) => ({ ...deliveryFields(step), ...candidateField(step.baselineId) }) },
	{ act: 'recordPersonDecision', kind: 'delivery', fields: decisionFields },
	{ act: 'reviewPersonSupportingWork', kind: 'supporting', fields: (step: Opened) => productFields(step, step.supporting) }
] as const;

/** The run behind the delivery, as it is offered: nothing has admitted it, so the Decision that considers it will, by the review of its identity. */
const evidenceChoice = ({ work, engine }: Opened) => ({
	evidenceId: work.evidenceId, semanticVersion: 1, evidenceType: 'OBSERVATION', producingPwuId: work.pwuId,
	admission: { admissibilityAssessmentId: work.identityReviewId, admittedScope: getObject(engine, work.evidenceId)?.scope, admittedClaimIds: [] }
});
const supportingChoice = ({ supporting }: Opened) => ({ ...pinOf(supporting), producingPwuId: supporting.pwuId });
/** The same work as it is offered beside a delivery. */
const besideTheDelivery = (step: Opened) => ({ ...supportingChoice(step), acceptedDelivery: false });
/** The delivery as the page shows it to the sponsor, with what may be chosen beside it; `change` is what a case shows otherwise. */
const shownReview = (step: Opened, change: Readonly<Record<string, unknown>> = {}) => ({ personDeliveryReview: {
	pwuId: step.personId, product: { ...pinOf(step.work), producingPwuId: step.work.pwuId, bytes: DELIVERY_TEXT },
	availableEvidence: [evidenceChoice(step)], selectedEvidence: [], availableSupportingProducts: [besideTheDelivery(step)], selectedSupportingProducts: [],
	releaseCandidates: [{ id: step.baselineId, semanticVersion: 1 }], confirmed: { id: step.baselineId, semanticVersion: 1, eventId: step.confirmationEventId },
	typed: { decisionType: '', rationale: '', residualRisks: '' },
	...change
} });
/** What the form keeps of a press that chose and typed all that `decisionFields` holds. */
const allChosen = (step: Opened, typed: Fields = {}) => {
	const { decisionType, rationale, residualRisks } = decisionFields(step);
	return { selectedEvidence: [evidenceChoice(step)], selectedSupportingProducts: [besideTheDelivery(step)], typed: { decisionType, rationale, residualRisks, ...typed } };
};
/** A refusal that keeps the sponsor's form: the reason, beside the form as the record has it now. */
const refusedBeside = (step: Opened, error: string, change: Readonly<Record<string, unknown>> = {}) =>
	({ answer: expect.objectContaining({ status: 409, data: { error, ...shownReview(step, change) } }), headers: NO_STORE, events: [] });

const NOT_THIS_UNIT = 'The selection does not name a person step in this Undertaking.';
const NOT_OPEN = 'This person step is no longer open for review.';
const CHANGED = 'The selected delivery or supporting materials changed. Reopen the person step.';
const MOVED = 'Nothing was recorded: something else was recorded meanwhile. The page now shows the record as it is: press again if the button is still there.';
const NO_CANDIDATE = 'Choose a release candidate of this delivery, at its recorded version.';
/** What is said of a step whose record never stood still while it was read. */
const NEVER_AT_REST = 'Something else was recorded each time this step was read. Reload the Undertaking: it shows what is open now.';
/** What an act of the form says after another act was recorded: that one may have closed what the button did, so the form beside it is what shows that. */
const AGAIN = 'something else was recorded meanwhile. The page now shows the record as it is: press again if the button is still there.';
const PROMOTION = 'pol_baseline_promotion';
const NEEDS_POLICY = 'Baseline Acceptance needs the Baseline Promotion policy in force, with a HUMAN evaluator. A suspended policy can be activated again on the PWA ' +
	'page; where a new version has replaced it, only an Undertaking of the PWA’s next version can use that one.';

describe('L17c-7 (D79) — a person’s step that is open to the sponsor', () => {
	// One open step serves each case that records nothing; it is made again where the engine was reset, or something was recorded, since.
	let step: Opened;
	let recordedEvents = -1;
	beforeEach(async () => {
		if (recordedEvents >= 0 && step.engine === getEngine() && step.engine.readAllEvents().length === recordedEvents) return;
		step = await openPersonStep(presentation);
		recordedEvents = step.engine.readAllEvents().length;
	});

	it('L17c-7: Begin and Execute shows the sponsor the deliveries, their evidence and the other work, and records nothing', async () => {
		const { work, personId } = step;
		const completion = step.engine.readAllEvents().find(({ eventType, aggregateId }) => eventType === 'ExecutionStepSucceeded' && aggregateId === work.planId);
		const { planId, stepId } = work;
		const product = {
			...pinOf(work), producingPwuId: work.pwuId, planId, stepId, producingPlanId: planId, producingStepId: stepId, producingExecutionAttemptId: stepId + '#1',
			executionAttemptId: (completion?.payload as { executionAttemptId?: string }).executionAttemptId, completionEventId: completion?.eventId
		};
		expect(await press(step, 'beginExecute', { pwuId: personId })).toEqual({
			answer: { personDecision: {
				pwuId: personId, deliveryProducts: [product], supportingEvidence: [evidenceChoice(step)], otherSupportingWorkProducts: [supportingChoice(step)]
			} },
			headers: [], events: []
		});
	});

	it('L17c-7: Begin and Execute answers any other session only that the step needs a person’s Decision', async () => {
		expect(await press(step, 'beginExecute', { pwuId: step.personId }, { session: 'ordinary' }))
			.toEqual({ answer: { personDecision: { pwuId: step.personId } }, headers: [], events: [] });
	});

	// red first: it named the input, replaced with the step, as the unit that the step waits for.
	it.each(['SUPERSEDED', 'ABANDONED'])('L17c-7 (red first): Begin and Execute says of a step that is now %s that it is no longer open, whatever became of its input', async (workLifecycleState) => {
		const input = { [step.work.pwuId]: { workLifecycleState: 'SUPERSEDED' } };
		for (const session of [step.sponsor, 'ordinary'] as const) {
			const opened = () => press(step, 'beginExecute', { pwuId: step.personId }, { session });
			expect(await whileTold(step, { ...input, [step.personId]: { workLifecycleState } }, opened)).toEqual(refusal(409, NOT_OPEN));
			expect(await whileTold(step, input, opened), 'CONTROL: a step still to be decided says what it waits for')
				.toEqual(refusal(400, expect.stringMatching(/^Execution failed: .* cannot start until each unit it depends on is accepted/) as never));
		}
	});

	it('L17c-7: Begin and Execute refuses a person’s step of another Undertaking', async () => {
		expect(await press(step, 'beginExecute', { pwuId: step.personId }, { undertakingId: 'und_other' }))
			.toEqual(refusal(400, 'The work unit is outside this Undertaking.'));
	});

	it('L17c-7: the sponsor reads the exact delivery, with the evidence and the other work they chose, its candidates and the confirmed one', async () => {
		expect(await press(step, 'reviewPersonDelivery', deliveryFields(step))).toEqual({ answer: shownReview(step), headers: NO_STORE, events: [] });
		expect(await press(step, 'reviewPersonDelivery', { ...deliveryFields(step), ...materialFields(step) })).toEqual({
			answer: shownReview(step, { selectedEvidence: [evidenceChoice(step)], selectedSupportingProducts: [besideTheDelivery(step)] }), headers: NO_STORE, events: []
		});
	});

	it('L17c-7: the sponsor reads the exact bytes of other recorded work', async () => {
		expect(await press(step, 'reviewPersonSupportingWork', productFields(step, step.supporting))).toEqual({
			answer: { personSupportingWorkReview: { pwuId: step.personId, product: { ...supportingChoice(step), bytes: SUPPORTING_TEXT } } }, headers: NO_STORE, events: []
		});
	});

	it('L17c-7: a delivery that has its release candidate is given no second one, and its confirmation stands when it is made again', async () => {
		expect(await press(step, 'createPersonReleaseCandidate', deliveryFields(step))).toEqual({ answer: shownReview(step), headers: NO_STORE, events: [] });
		expect(await press(step, 'confirmPersonReleaseCandidate', { ...deliveryFields(step), ...candidateField(step.baselineId) }))
			.toEqual({ answer: shownReview(step), headers: NO_STORE, events: [] });
	});

	it('L17c-7: a person’s step of another type shows the delivery and names no release candidates', async () => {
		const { answer, headers, events } = await whileTold(step, { [step.personTypeId]: OF_ANOTHER_TYPE }, () =>
			press(step, 'reviewPersonDelivery', deliveryFields(step)));
		expect({ headers, events }).toEqual({ headers: NO_STORE, events: [] });
		const { personDeliveryReview } = answer as { personDeliveryReview: object };
		expect(personDeliveryReview).toMatchObject({ pwuId: step.personId, product: { bytes: DELIVERY_TEXT } });
		expect(personDeliveryReview).not.toHaveProperty('releaseCandidates');
	});

	it.each([
		['createPersonReleaseCandidate', 'Release candidates are selected at Baseline Acceptance.'],
		['confirmPersonReleaseCandidate', 'Release candidates are selected at Baseline Acceptance.'],
		['recordPersonDecision', 'This step does not use a release candidate judgment.']
	] as const)('L17c-7: %s is refused on a person’s step of another type', async (act, error) => {
		const { fields } = ACTS.find((one) => one.act === act)!;
		expect(await whileTold(step, { [step.personTypeId]: OF_ANOTHER_TYPE }, () => press(step, act, fields(step)))).toEqual(
			act === 'recordPersonDecision' ? refusedBeside(step, error, { ...allChosen(step), releaseCandidates: undefined }) : refusal(409, error));
	});

	// red first: the step was opened, its candidate confirmed and the Decision recorded, and only then was the sign-off refused.
	it.each([
		['the Baseline Promotion policy is suspended', { status: 'SUSPENDED' }],
		['that policy asks for another agent, not a person', { independenceRequirement: 'DIFFERENT_AGENT' }]
	] as const)('L17c-7 (red first): the step is not opened, nor its Decision recorded, where %s, which its sign-off needs', async (_when, told) => {
		await whileTold(step, { [PROMOTION]: told }, async () => {
			for (const session of [step.sponsor, 'ordinary'] as const)
				expect(await press(step, 'beginExecute', { pwuId: step.personId }, { session })).toEqual(refusal(409, NEEDS_POLICY));
			for (const { act, fields } of ACTS) expect(await press(step, act, fields(step)), act).toEqual(refusal(409, NEEDS_POLICY));
		});
	});

	it('L17c-7: a person’s step of another type needs no Baseline Promotion policy', async () => {
		await whileTold(step, { [step.personTypeId]: OF_ANOTHER_TYPE, [PROMOTION]: { status: 'SUSPENDED' } }, async () => {
			expect((await press(step, 'beginExecute', { pwuId: step.personId })).answer).toMatchObject({ personDecision: { pwuId: step.personId } });
			expect((await press(step, 'reviewPersonDelivery', deliveryFields(step))).answer).toMatchObject({ personDeliveryReview: { pwuId: step.personId } });
		});
	});

	describe.each(ACTS.map((one) => [one.act, one] as const))('%s', (act, { kind, fields }) => {
		it(`L17c-7: ${act} is the sponsor’s alone`, async () => {
			expect(await press(step, act, fields(step), { session: 'ordinary' }))
				.toEqual(refusal(403, `Only the admitted sponsor may review this ${kind} work product.`));
		});
		it(`L17c-7: ${act} is refused for a step of another Undertaking`, async () => {
			expect(await press(step, act, fields(step), { undertakingId: 'und_other' })).toEqual(refusal(400, NOT_THIS_UNIT));
		});
		it(`L17c-7: ${act} is refused for a unit that is no person’s step`, async () => {
			expect(await press(step, act, { ...fields(step), pwuId: step.work.pwuId })).toEqual(refusal(400, NOT_THIS_UNIT));
		});
		// red first: of a step that work sent back had replaced, it said that the selection names no person's step of the Undertaking.
		it.each(['SUPERSEDED', 'ABANDONED'])(`L17c-7 (red first): ${act} says of a step that is now %s that it is no longer open`, async (workLifecycleState) => {
			expect(await whileTold(step, { [step.personId]: { workLifecycleState } }, () => press(step, act, fields(step)))).toEqual(refusal(409, NOT_OPEN));
		});
		it(`L17c-7: ${act} is refused while the step’s input is not accepted`, async () => {
			expect(await whileTold(step, { [step.work.pwuId]: { workLifecycleState: 'EXECUTING' } }, () => press(step, act, fields(step)))).toEqual(refusal(409, NOT_OPEN));
		});
	});

	const SUPPORTING_GONE = 'The selected supporting work product is unavailable. Reopen the person step.';
	it.each([
		['reviewPersonDelivery', CHANGED],
		['createPersonReleaseCandidate', CHANGED],
		['confirmPersonReleaseCandidate', CHANGED],
		['recordPersonDecision', CHANGED],
		['reviewPersonSupportingWork', SUPPORTING_GONE]
	] as const)('L17c-7: %s is refused for a work product with another ID, version or hash', async (act, error) => {
		const { fields } = ACTS.find((one) => one.act === act)!;
		const wrongs: readonly Fields[] = [{ artifactId: 'art_other' }, { semanticVersion: '2' }, { contentHash: 'sha256:' + '0'.repeat(64) }];
		for (const wrong of wrongs)
			expect(await press(step, act, { ...fields(step), ...wrong }), JSON.stringify(wrong)).toEqual(refusal(409, error));
	});

	it('L17c-7: the delivery itself is not read as other work beside it', async () => {
		expect(await press(step, 'reviewPersonSupportingWork', deliveryFields(step))).toEqual(refusal(409, SUPPORTING_GONE));
	});

	const UNREADABLE = 'Choose supporting materials with their exact recorded versions and work-product hashes.';
	describe.each(['supportingEvidence', 'supportingWorkProduct', 'baselineCandidate'])('%s', (field) => {
		it.each([['no JSON', 'evidence one'], ['JSON that is no list', '{"id":"one"}'], ['a JSON text', '"one"'], ['a JSON null', 'null']])(
			`L17c-7: a ${field} that is %s is refused by the reading and by the Decision`, async (_what, value) => {
				expect(await press(step, 'reviewPersonDelivery', { ...deliveryFields(step), [field]: value })).toEqual(refusal(400, UNREADABLE));
				expect(await press(step, 'recordPersonDecision', { ...decisionFields(step), [field]: value })).toEqual(refusal(400, UNREADABLE));
			}
		);
	});

	it.each([
		['evidence at another version', ({ work }: Opened) => ({ supportingEvidence: JSON.stringify([work.evidenceId, 2]) })],
		['other work with another hash', ({ supporting }: Opened) => ({ supportingWorkProduct: JSON.stringify([supporting.artifactId, 1, 'sha256:' + '0'.repeat(64)]) })]
	] as const)('L17c-7: a reading that chose %s is refused', async (_what, chosen) => {
		expect(await press(step, 'reviewPersonDelivery', { ...deliveryFields(step), ...chosen(step) })).toEqual(refusal(409, CHANGED));
	});

	it.each([
		['no candidate is chosen', () => ({})],
		['the candidate is chosen at another version', ({ baselineId }: Opened) => candidateField(baselineId, 2)],
		['the candidate is no recorded Baseline', () => candidateField('base_other')]
	] as const)('L17c-7: nothing is confirmed where %s', async (_when, chosen) => {
		expect(await press(step, 'confirmPersonReleaseCandidate', { ...deliveryFields(step), ...chosen(step) })).toEqual(refusedBeside(step, NO_CANDIDATE));
	});

	it('L17c-7: nothing is confirmed where two release candidates are chosen at once', async () => {
		const fields = { ...deliveryFields(step), ...candidateField(step.baselineId) };
		const form = (...candidates: readonly string[]) => {
			const body = new FormData();
			for (const [name, value] of Object.entries(fields)) if (name !== 'baselineCandidate') body.set(name, value);
			for (const id of candidates) body.append('baselineCandidate', JSON.stringify([id, 1]));
			return body;
		};
		for (const chosen of [[step.baselineId, 'base_other'], ['base_other', step.baselineId]])
			expect(await sent(step, 'confirmPersonReleaseCandidate', form(...chosen)), chosen.join()).toEqual(refusedBeside(step, NO_CANDIDATE));
	});

	it.each([
		['neither approval nor rejection is chosen', { decisionType: '' }, 'Choose to accept or to reject.'],
		['another type of Decision is sent', { decisionType: 'REPLAN' }, 'Choose to accept or to reject.'],
		['the rationale is blank', { rationale: ' ' }, 'Give the rationale and the residual risks.'],
		['the residual risks are blank', { residualRisks: ' ' }, 'Give the rationale and the residual risks.']
	] as const)('L17c-7 (red first): no Decision is recorded where %s, and the form is kept with what was chosen and typed', async (_when, typed, error) => {
		const [[field, sent]] = Object.entries(typed) as [[string, string]];
		expect(await press(step, 'recordPersonDecision', { ...decisionFields(step), ...typed }))
			.toEqual(refusedBeside(step, error, allChosen(step, { [field]: sent.trim() })));
	});

	it('L17c-7 (red first): no Decision is recorded where another confirmation is named, and the form is kept with what was chosen and typed', async () => {
		expect(await press(step, 'recordPersonDecision', { ...decisionFields(step), confirmationEventId: 'evt_other' }))
			.toEqual(refusedBeside(step, 'Confirm the current release candidate for this delivery before recording judgment.', allChosen(step)));
	});

	it('L17c-7 (red first): no Decision is recorded where the rationale holds the heading the residual risks are kept after', async () => {
		// Sent as the page's form sends it: that keeps a text's line ends, where the body of `press` turns them into others.
		const rationale = 'It is good.\n\nResidual risks\nI argue there are none worth a delay.';
		const body = new URLSearchParams({ ...decisionFields(step), rationale });
		expect(await sent(step, 'recordPersonDecision', body)).toEqual(refusedBeside(step,
			'Take the line “Residual risks” out of the rationale: the record keeps the residual risks after a line of that name, so whatever follows it would be ' +
			'read as residual risks.', allChosen(step, { rationale })));
	});
});

describe('L17c-7 (D79, amended 2026-12-25) — the step under the Baseline Promotion policy its PWA was published with', () => {
	/** Another policy with the same name, purpose, criteria and evaluator, put in force. */
	async function anotherOfItsName() {
		const { name, purpose, criteria } = getObject(getEngine(), PROMOTION) as { name: string; purpose: string; criteria: readonly { description: string }[] };
		const fields = { name, purpose, criteria: criteria.map(({ description }) => description).join('\n'), independenceRequirement: 'HUMAN' };
		return onPolicy('activatePolicy', await onPolicy('createPolicy', '', fields));
	}

	it.each([
		['the next version', 1],
		['a version two on', 2]
	] as const)('L17c-7 (red first): a step of a PWA published with %s of the policy is opened, and each of the sponsor’s acts on it is done', async (_which, versions) => {
		const step = await openPersonStep(presentation, { policies: async () => [await promotionPolicyOn(versions)] });
		for (const session of [step.sponsor, 'ordinary'] as const)
			expect((await press(step, 'beginExecute', { pwuId: step.personId }, { session })).answer).toMatchObject({ personDecision: { pwuId: step.personId } });
		const [review, create, confirm, decide, reviewOther] = ACTS;
		for (const { act, fields } of [review, create, confirm, reviewOther, decide])
			expect((await press(step, act, fields(step))).answer, act).not.toHaveProperty('status');
		expect(getObject(step.engine, step.personId)).toMatchObject({ workLifecycleState: 'EXECUTING', executionState: 'SUCCEEDED' });
	});

	it.each<readonly [string, () => Promise<string>, () => Promise<unknown>]>([
		['its PWA was published with a version that is retired since', () => promotionPolicyOn(0), () => promotionPolicyOn(1)],
		['its PWA declares another policy of the same name', anotherOfItsName, async () => undefined],
		['its PWA declares a next version that asks for another agent, not a person', async () =>
			onPolicy('editPolicy', await promotionPolicyOn(1), { independenceRequirement: 'DIFFERENT_AGENT' }), async () => undefined]
	])('L17c-7: the step is not opened, nor its Decision recorded, where %s', async (_where, policy, since) => {
		const step = await openPersonStep(presentation, { policies: async () => [await policy()] });
		await since();
		for (const session of [step.sponsor, 'ordinary'] as const)
			expect(await press(step, 'beginExecute', { pwuId: step.personId }, { session })).toEqual(refusal(409, NEEDS_POLICY));
		for (const { act, fields } of ACTS) expect(await press(step, act, fields(step)), act).toEqual(refusal(409, NEEDS_POLICY));
	});
});

describe('L17c-7 (D79) — what the sponsor’s acts record on a person’s step', () => {
	let step: Opened;
	beforeEach(async () => { step = await openPersonStep(presentation); });
	/** The fixture's candidate goes to its own review, so the delivery has none that is still a candidate. */
	const withoutCandidate = () => recorded('the candidate is submitted for review', [['SubmitBaselineForReview', 'BASELINE', step.baselineId, {}]]);

	it('L17c-7: a delivery with no candidate is given one, once, and the sponsor confirms it and decides on it', async () => {
		withoutCandidate();
		const { sponsor, work, personId, engine } = step;
		const by = expect.objectContaining({ actorId: sponsor.actor.actorId, executionInstanceId: sponsor.actor.executionInstanceId });
		const created = await press(step, 'createPersonReleaseCandidate', deliveryFields(step));
		const [creation] = created.events;
		const id = String(creation?.aggregateId);
		expect(created.events).toEqual([expect.objectContaining({ eventType: 'BaselineCreated', actor: by })]);
		expect(getObject(engine, id)).toMatchObject({
			baselineType: 'RELEASE', status: 'CANDIDATE', itemObjectVersions: [expect.objectContaining({ objectId: work.artifactId, semanticVersion: 1 })]
		});
		const unconfirmed = { answer: shownReview(step, { releaseCandidates: [{ id, semanticVersion: 1 }], confirmed: undefined }), headers: NO_STORE };
		expect(created).toMatchObject({ headers: NO_STORE });
		expect(created.answer).toEqual(unconfirmed.answer);
		expect((created.answer as { personDeliveryReview: object }).personDeliveryReview).not.toHaveProperty('confirmed');
		expect(await press(step, 'createPersonReleaseCandidate', deliveryFields(step))).toEqual({ ...unconfirmed, events: [] });

		const confirmed = await press(step, 'confirmPersonReleaseCandidate', { ...deliveryFields(step), ...candidateField(id) });
		expect(confirmed.events).toEqual([expect.objectContaining({ eventType: 'BaselineAcceptanceCandidateConfirmed', aggregateId: personId, actor: by })]);
		const eventId = confirmed.events[0]!.eventId;
		expect(confirmed).toMatchObject({ headers: NO_STORE });
		expect(confirmed.answer).toEqual(shownReview(step, { releaseCandidates: [{ id, semanticVersion: 1 }], confirmed: { id, semanticVersion: 1, eventId } }));

		const judged = await press(step, 'recordPersonDecision', { ...decisionFields(step), confirmationEventId: eventId });
		expect(judged.answer).toMatchObject({ advanced: 'person-decision-recorded' });
	});

	it.each([
		['APPROVAL', 'ACCEPT'],
		['REJECTION', 'REJECT']
	])('L17c-7: the sponsor’s %s is recorded over exactly what they chose, and the step is complete', async (decisionType, selectedOption) => {
		const { engine, sponsor, personId, work, supporting, baselineId } = step;
		const { answer, headers, events } = await press(step, 'recordPersonDecision', { ...decisionFields(step), decisionType });
		const decisionId = String(events.find(({ eventType }) => eventType === 'DecisionEffective')?.aggregateId);
		const planId = String(events.find(({ eventType }) => eventType === 'ExecutionStepSucceeded')?.aggregateId);
		expect({ answer, headers })
			.toEqual({ answer: { advanced: 'person-decision-recorded', recordedPersonDecision: { pwuId: personId, decisionId } }, headers: NO_STORE });
		expect(getObject(engine, decisionId)).toMatchObject({
			decisionType, selectedOption, status: 'EFFECTIVE', authority: { actorId: sponsor.actor.actorId, actorType: 'HUMAN' },
			rationale: 'The delivery meets its criteria.\n\nResidual risks\nOnly the fixture was judged.', consideredEvidenceIds: [work.evidenceId],
			subjectObjectIds: [personId, planId, work.artifactId, baselineId, supporting.artifactId, work.evidenceId]
		});
		expect(getObject(engine, personId)).toMatchObject({ workLifecycleState: 'EXECUTING', executionState: 'SUCCEEDED', assuranceState: 'UNASSESSED' });
	});

	// red first: the form that recorded the Decision held a hidden copy of what was ticked when the materials were last checked, and sent that.
	it('L17c-7 (red first): the Decision considers what is ticked when it is recorded, not what was ticked when the materials were last checked', async () => {
		const opened = await openPersonStep(presentation, { wide: true });
		const { page, handbook } = opened.more!;
		const pinsOf = (one: Opened['work']) => ({
			supportingEvidence: JSON.stringify([one.evidenceId, 1]), supportingWorkProduct: JSON.stringify([one.artifactId, 1, one.contentHash])
		});
		const checked = await press(opened, 'reviewPersonDelivery', { ...deliveryFields(opened), ...pinsOf(page) });
		expect(checked.answer).toMatchObject({ personDeliveryReview: { selectedEvidence: [{ evidenceId: page.evidenceId }] } });
		const { decisionType = '', rationale = '', residualRisks = '' } = decisionFields(opened);
		const { action, body } = sentByPressing(await pageShownTo(opened.sponsor, opened.undertakingId, checked.answer), 'Record your decision', {
			ticked: Object.values(pinsOf(handbook)), typed: { decisionType, rationale, residualRisks }
		});
		const { answer, events } = await sent(opened, action as Action, body);
		expect(answer).toMatchObject({ advanced: 'person-decision-recorded' });
		const { subjectObjectIds, consideredEvidenceIds } = getObject(opened.engine, String(events.find(({ eventType }) => eventType === 'DecisionEffective')?.aggregateId)) as
			{ subjectObjectIds: readonly string[]; consideredEvidenceIds: readonly string[] };
		expect(consideredEvidenceIds).toEqual([handbook.evidenceId]);
		expect(subjectObjectIds.filter((id) => [handbook.artifactId, page.artifactId].includes(id))).toEqual([handbook.artifactId]);
	});

	it.each([['Create release candidate', 'createPersonReleaseCandidate'], ['Confirm candidate', 'confirmPersonReleaseCandidate']] as const)(
		'L17c-7: “%s” on the page sends its own act, with what is ticked then', async (button, act) => {
			if (act === 'createPersonReleaseCandidate') withoutCandidate();
			const read = await press(step, 'reviewPersonDelivery', deliveryFields(step));
			const ticked = Object.values(materialFields(step)).map(String);
			const { action, body } = sentByPressing(await pageShownTo(step.sponsor, step.undertakingId, read.answer), button, { ticked });
			expect(action).toBe(act);
			const { answer } = await sent(step, act, body);
			expect(answer).toMatchObject({ personDeliveryReview: {
				...allChosen(step, { decisionType: '', rationale: '', residualRisks: '' }), releaseCandidates: [{ semanticVersion: 1 }]
			} });
		}
	);

	it('L17c-7: a Baseline of other work is no candidate of this delivery', async () => {
		const other = mintUiId('base');
		recorded('a candidate of the other work', [['CreateBaseline', 'BASELINE', other, { baselineType: 'RELEASE', itemObjectIds: [step.supporting.artifactId] }]]);
		expect(await press(step, 'reviewPersonDelivery', deliveryFields(step))).toEqual({ answer: shownReview(step), headers: NO_STORE, events: [] });
		expect(await press(step, 'confirmPersonReleaseCandidate', { ...deliveryFields(step), ...candidateField(other) })).toEqual(refusedBeside(step, NO_CANDIDATE));
	});

	it('L17c-7: once the Decision is recorded, the step is opened to no session, and each of the sponsor’s acts on it is refused', async () => {
		await step.judge();
		// red first: Begin and Execute answered with the whole form again, whose every act is refused.
		for (const session of [step.sponsor, 'ordinary'] as const)
			expect(await press(step, 'beginExecute', { pwuId: step.personId }, { session })).toEqual(refusal(409, NOT_OPEN));
		for (const { act, fields } of ACTS) expect(await press(step, act, fields(step)), act).toEqual(refusal(409, NOT_OPEN));
	});

	it('L17c-7: no candidate is created where something else was recorded after the delivery was read', async () => {
		withoutCandidate();
		expect(await press(step, 'createPersonReleaseCandidate', deliveryFields(step), { session: movedBefore(step, 'dispatchBatch') }))
			.toEqual(refusedByAMoveBeside(step, 'The release candidate could not be created: ' + AGAIN, { releaseCandidates: [], confirmed: undefined }));
	});

	it('L17c-7: nothing is confirmed where something else was recorded after the delivery was read', async () => {
		const session = movedBefore(step, 'confirmBaselineAcceptanceCandidate');
		expect(await press(step, 'confirmPersonReleaseCandidate', { ...deliveryFields(step), ...candidateField(step.baselineId) }, { session }))
			.toEqual(refusedByAMoveBeside(step, 'The release candidate could not be confirmed: ' + AGAIN));
	});

	it('L17c-7: where the engine refuses a release candidate’s creation, its own code and reason are shown', async () => {
		withoutCandidate();
		const session: SponsorSession = { ...step.sponsor, dispatchBatch: ([first, ...others], expectedEventCount) =>
			step.sponsor.dispatchBatch([{ ...first!, payload: { baselineType: 'RELEASE' } }, ...others], expectedEventCount) };
		const { answer, events } = await press(step, 'createPersonReleaseCandidate', deliveryFields(step), { session });
		expect(answer).toMatchObject({ status: 409, data: { error: expect.stringMatching(
			/^The release candidate could not be created: RPH_VALIDATION_SCHEMA_FAILED: \S/) } });
		expect(events).toEqual([]);
	});

	it('L17c-7: where the engine refuses a candidate’s confirmation, its own code and reason are shown', async () => {
		withoutCandidate();
		expect(await whileTold(step, { [step.baselineId]: { status: 'CANDIDATE' } }, () =>
			press(step, 'confirmPersonReleaseCandidate', { ...deliveryFields(step), ...candidateField(step.baselineId) })))
			.toEqual(refusedBeside(step, 'The release candidate could not be confirmed: RPH_VALIDATION_SEMANTIC_FAILED: ' +
				'Select a current RELEASE candidate containing the exact delivery version.'));
	});

	it('L17c-7: no Decision is recorded where something else was recorded after the materials were read', async () => {
		expect(await press(step, 'recordPersonDecision', decisionFields(step), { session: movedBefore(step, 'dispatchBatch') }))
			.toEqual(refusedByAMoveBeside(step, 'The Decision could not be recorded: ' + AGAIN, allChosen(step)));
	});

	// red first: the one said that the work had changed, the other two that the work product was unavailable or the chosen materials had changed.
	it.each([
		['beginExecute', ({ personId }: Opened) => ({ pwuId: personId })], ['reviewPersonSupportingWork', ACTS[4].fields],
		['reviewPersonDelivery', (step: Opened) => ({ ...deliveryFields(step), ...materialFields(step) })]
	] as const)('L17c-7 (red first): %s shows the work once nothing else is recorded while it is read, and says so where the record never stands still', async (act, fields) => {
		const read = await press(step, act, fields(step));
		for (const reads of [1, 8]) {
			const { events, ...shown } = await movedAtARead(step, () => press(step, act, fields(step)), reads);
			expect(shown, String(reads)).toEqual({ answer: read.answer, headers: read.headers });
			expect(events.length, 'arrangement').toBeGreaterThan(0);
		}
		const { events, ...refused } = await movedAtARead(step, () => press(step, act, fields(step)), Infinity);
		expect(refused).toEqual({ answer: expect.objectContaining({ status: 409, data: { error: NEVER_AT_REST } }), headers: [] });
		expect([...new Set(events.map(({ eventType }) => eventType))]).toEqual(['EvidenceProposed']);
	});
	it('L17c-7: a reading that something else recorded meets each time is made ten times, and no more', async () => {
		const review = () => press(step, 'reviewPersonSupportingWork', ACTS[4].fields(step));
		expect((await movedAtARead(step, review, 9)).answer, 'found at the tenth').toHaveProperty('personSupportingWorkReview');
		const { answer, events } = await movedAtARead(step, review, Infinity);
		expect(answer).toMatchObject({ status: 409, data: { error: NEVER_AT_REST } });
		expect(events, 'one act at each reading').toHaveLength(10);
	});
	it.each([
		['createPersonReleaseCandidate', deliveryFields, () => ({})], ['confirmPersonReleaseCandidate', ACTS[2].fields, () => ({})],
		['recordPersonDecision', decisionFields, allChosen]
	] as const)('L17c-7 (red first): %s is not taken where something else is recorded while it reads the delivery, and can be pressed again', async (act, fields, kept) => {
		expect(await movedAtARead(step, () => press(step, act, fields(step))))
			.toEqual(refusedByAMoveBeside(step, 'Nothing was recorded: ' + AGAIN, kept(step)));
	});

	// red first: each said that the delivery, the work or the chosen materials had changed, though the sponsor had decided the step in another window.
	it.each([
		['beginExecute', 'get', ({ personId }: Opened) => ({ pwuId: personId })], ['reviewPersonDelivery', 'get', deliveryFields],
		['createPersonReleaseCandidate', 'get', deliveryFields], ['confirmPersonReleaseCandidate', 'get', ACTS[2].fields],
		['recordPersonDecision', 'get', decisionFields], ['recordPersonDecision', 'put', decisionFields], ['reviewPersonSupportingWork', 'get', ACTS[4].fields]
	] as const)('L17c-7 (red first): %s says that the step is closed where another window decides it at its first %s of the content store', async (act, at, fields) => {
		const store = getArtifactStore() as unknown as Record<typeof at, (...sent: unknown[]) => Promise<unknown>>;
		const real = store[at].bind(store);
		const meanwhile = vi.spyOn(store, at).mockImplementationOnce(async (...sent) => {
			await step.judge();
			return real(...sent);
		});
		const { answer, headers, events } = await press(step, act, fields(step)).finally(() => meanwhile.mockRestore());
		expect({ answer, headers }).toEqual({ answer: expect.objectContaining({ status: 409, data: { error: NOT_OPEN } }), headers: [] });
		expect(events.filter(({ eventType }) => eventType === 'DecisionEffective'), 'the Decision of the other window alone').toHaveLength(1);
	});

	// red first: the form's acts asked for another press beside a form that the page no longer draws, and the other two showed the work of a step not to be opened.
	it.each([
		['beginExecute', ({ personId }: Opened) => ({ pwuId: personId })], ...ACTS.map(({ act, fields }) => [act, fields] as const)
	] as const)('L17c-7 (red first): %s says which policy the sign-off needs where another window suspends it while the work is read', async (act, fields) => {
		const store = getArtifactStore();
		const read = store.get.bind(store);
		const meanwhile = vi.spyOn(store, 'get').mockImplementationOnce(async (key) => {
			await onPolicy('suspendPolicy', PROMOTION);
			return read(key);
		});
		const { answer, headers, events } = await press(step, act, fields(step)).finally(() => meanwhile.mockRestore());
		expect({ answer, headers }).toEqual({ answer: expect.objectContaining({ status: 409, data: { error: NEEDS_POLICY } }), headers: [] });
		expect(events.map(({ aggregateId }) => aggregateId), 'the other window’s act alone').toEqual([PROMOTION]);
	});

	it('L17c-7: where the engine refuses the Decision, its own code and reason are shown beside the form', async () => {
		const session: SponsorSession = { ...step.sponsor, dispatchBatch: ([first, ...others], expectedEventCount) =>
			step.sponsor.dispatchBatch([{ ...first!, payload: { another: true } }, ...others], expectedEventCount) };
		const { answer, events } = await press(step, 'recordPersonDecision', decisionFields(step), { session });
		expect(answer).toMatchObject({ status: 409, data: { error: expect.stringMatching(/^The Decision could not be recorded: RPH_VALIDATION_SCHEMA_FAILED: \S/) } });
		expect(events).toEqual([]);
	});
});

describe('L17c-7 (D79, amended 2026-12-24) — the page’s other acts on a person’s step, and on its plan', () => {
	/** The page's own session: whom its acts are recorded under where the step's type declares no person's work. */
	const ORDINARY = 'local-professional';
	const asNoPersonsStep = (step: Opened, act: Action, fields: Fields) =>
		whileTold(step, { [step.personTypeId]: { workDischarge: 'UNDECLARED' } }, () => press(step, act, fields));
	const ENDS = 'This is a person’s step: only the sponsor can decide it or abandon it.';
	const planOf = ({ personId, personTypeId }: Opened, stepState: 'QUEUED' | 'RUNNING') => {
		const [planId, stepId] = [mintUiId('plan'), mintUiId('step')];
		const steps: readonly Step[] = beginExecuteSteps({
			pwuId: personId, planId, stepId, pwuTypeId: personTypeId, isModelStep: false, binding: undefined, bindingId: ''
		});
		recorded('a plan of the step', steps.slice(0, stepState === 'RUNNING' ? undefined : steps.findIndex(([type]) => type === 'StartExecutionStep')));
		return { planId, stepId, reason: 'The operator’s reason.' };
	};

	// The control of each row is the same press on the same record, read with the step's type declaring no person's work: the engine answers it.
	it.each([
		['startStep', 'QUEUED', 'This person step starts through Record your decision.', { advanced: 'StartExecutionStep' }],
		['completeStep', 'RUNNING', 'This person step completes through Record your decision.', { advanced: 'CompleteExecutionStep' }],
		['failStep', 'RUNNING', ENDS, { advanced: 'FailExecutionStep' }],
		['cancelStep', 'RUNNING', ENDS, { advanced: 'CancelExecutionStep' }],
		['skipStep', 'QUEUED', ENDS, { status: 400, data: { error: expect.stringMatching(/^SkipExecutionStep rejected .*: skipping a mandatory step requires an authorized plan revision or waiver/) } }],
		['pruneStep', 'QUEUED', ENDS, { status: 400, data: { error: expect.stringMatching(/^PruneExecutionStep rejected .*: it is still reachable/) } }],
		['cancelPlan', 'RUNNING', ENDS, { advanced: 'CancelExecutionPlan' }],
		['failPlan', 'RUNNING', ENDS, { advanced: 'FailExecutionPlan' }]
	] as const)('L17c-7: %s is refused on a person’s step under either session, and reaches the engine where its type declares no person’s work', async (...row) => {
		const [act, stepState, error, engineSays] = row;
		const step = await openPersonStep(presentation);
		const fields = planOf(step, stepState);
		expect(await press(step, act, fields)).toEqual(refusal(400, error));
		expect(await press(step, act, fields, { session: 'ordinary' })).toEqual(refusal(400, error));
		const { answer, events } = await asNoPersonsStep(step, act, fields);
		expect(answer).toMatchObject(engineSays);
		expect(events.length > 0, 'an act the engine admits is recorded').toBe('advanced' in engineSays);
	});

	// red first: every session was refused, so a step the sponsor rejected, or whose review did not conclude, could never be ended.
	const REASON = 'The release is no longer wanted.';
	/** The units the abandonment left, and the Decision it stands on. */
	const abandonedBy = ({ engine, personId }: Opened, { events }: Awaited<ReturnType<typeof press>>) => ({
		happened: events.map(({ eventType, actor }) => [eventType, actor.actorId]),
		unit: getObject(engine, personId)?.workLifecycleState,
		decision: getObject(engine, String(events.find(({ eventType }) => eventType === 'DecisionEffective')?.aggregateId))
	});
	it.each<readonly [string, (step: Opened) => Promise<unknown>, (step: Opened) => Readonly<Record<string, Readonly<Record<string, unknown>>>>]>([
		['before their Decision', async () => undefined, () => ({})],
		['after they approved the delivery', ({ judge }) => judge(), () => ({})],
		['after they rejected it', ({ judge }) => judge({ decisionType: 'REJECTION' }), () => ({})],
		['of another type', async () => undefined, ({ personTypeId }) => ({ [personTypeId]: OF_ANOTHER_TYPE })]
	])('L17c-7 (red first): the sponsor abandons a person’s step %s, by a Decision of their own that holds their reason', async (_when, arranged, told) => {
		const step = await openPersonStep(presentation);
		await arranged(step);
		const pressed = await whileTold(step, told(step), () => press(step, 'abandonPwu', { pwuId: step.personId, reason: REASON }));
		expect(pressed.answer).toEqual({ advanced: 'abandoned' });
		const { actorId, executionInstanceId } = step.sponsor.actor;
		expect(abandonedBy(step, pressed)).toEqual({
			happened: [['DecisionProposed', actorId], ['DecisionEffective', actorId], ['PwuAbandoned', actorId]], unit: 'ABANDONED',
			decision: expect.objectContaining({
				decisionType: 'ABANDON', status: 'EFFECTIVE', subjectObjectIds: [step.personId], rationale: REASON,
				authority: expect.objectContaining({ actorId, actorType: 'HUMAN', executionInstanceId })
			})
		});
	});

	it('L17c-7: a person’s step is abandoned by no other session, on no other Undertaking’s page, and not without a reason', async () => {
		const step = await openPersonStep(presentation);
		const fields = { pwuId: step.personId, reason: REASON };
		expect(await press(step, 'abandonPwu', fields, { session: 'ordinary' })).toEqual(refusal(400, ENDS));
		expect(await press(step, 'abandonPwu', fields, { undertakingId: 'und_other' })).toEqual(refusal(400, ENDS));
		expect(await press(step, 'abandonPwu', { ...fields, reason: ' ' }))
			.toEqual(refusal(400, 'Say why this step is abandoned: your reason is recorded in your Decision.'));
		expect(await press(step, 'abandonPwu', { pwuId: '' })).toEqual(refusal(400, 'Missing PWU.'));
	});

	it('L17c-7: each act of the page on one unit is refused where its form names none, and records nothing', async () => {
		const onOneUnit = (Object.keys(actions) as Action[]).filter((act) => String(actions[act]).includes('Missing PWU.'));
		expect(onOneUnit, 'CONTROL — these acts are found by what they say').toEqual(expect.arrayContaining(['beginExecute', 'rerunRejectedWork', 'runAssuranceStage', 'sendWorkBack']));
		const step = await openPersonStep(presentation);
		for (const act of onOneUnit) expect(await press(step, act, { pwuId: '' }), act).toEqual(refusal(400, 'Missing PWU.'));
	});

	// red first: the sponsor was told of a transition that no table declares; and a step that had been accepted was ended.
	it.each(['SATISFIED', 'RECOMPOSED', 'BASELINED', 'SUPERSEDED', 'ABANDONED'])('L17c-7 (red first): Abandon says of a step that is now %s that it can no longer be abandoned', async (workLifecycleState) => {
		const step = await openPersonStep(presentation);
		const fields = { pwuId: step.personId, reason: REASON };
		await whileTold(step, { [step.personId]: { workLifecycleState } }, async () => {
			expect(await press(step, 'abandonPwu', fields))
				.toEqual(refusal(409, `This step can no longer be abandoned: it is now ${workLifecycleState}. Reload the Undertaking.`));
			expect(await press(step, 'abandonPwu', fields, { session: 'ordinary' })).toEqual(refusal(400, ENDS));
		});
	});

	it('L17c-7: a person’s step is not abandoned where something else was recorded after the act read the record', async () => {
		const step = await openPersonStep(presentation);
		const fields = { pwuId: step.personId, reason: REASON };
		expect(await press(step, 'abandonPwu', fields, { session: movedBefore(step, 'dispatchBatch') }))
			.toEqual({ ...refusal(400, 'Abandonment refused: ' + MOVED), events: ONLY_THE_OTHER_ACT });
		expect(getObject(step.engine, step.personId)).toMatchObject({ workLifecycleState: 'PROPOSED' });
	});

	it.each([['the operator’s reason', REASON, REASON], ['its own words where the operator gives none', '', 'The work is no longer required.']])(
		'L17c-7: where its type declares no person’s work the unit is abandoned as before, by the page’s own session, with %s', async (_which, reason, rationale) => {
			const step = await openPersonStep(presentation);
			const pressed = await asNoPersonsStep(step, 'abandonPwu', { pwuId: step.personId, reason });
			expect(pressed.answer).toEqual({ advanced: 'abandoned' });
			expect(abandonedBy(step, pressed)).toMatchObject({
				happened: [['DecisionProposed', ORDINARY], ['DecisionEffective', ORDINARY], ['PwuAbandoned', ORDINARY]], unit: 'ABANDONED',
				decision: { decisionType: 'ABANDON', rationale, authority: { actorId: ORDINARY } }
			});
			expect((await asNoPersonsStep(step, 'abandonPwu', { pwuId: step.personId, reason })).answer, 'a second time the engine says why not')
				.toMatchObject({ status: 400, data: { error: expect.stringMatching(/^Abandonment refused: /) } });
		}
	);

	// red first: once its declared reviews had rejected the step, the ordinary session could reject it, and the sponsor's Stop and ways back went with it.
	it('L17c-7 (red first): Reject is refused on a person’s step under either session, and reaches the engine where its type declares no person’s work', async () => {
		const step = await openPersonStep(presentation);
		const fields = { pwuId: step.personId, observationId: 'obs_other', reason: REASON };
		for (const session of [step.sponsor, 'ordinary'] as const) expect(await press(step, 'rejectPwu', fields, { session })).toEqual(refusal(400, ENDS));
		const { answer, events } = await asNoPersonsStep(step, 'rejectPwu', fields);
		expect(answer).toMatchObject({ status: 400, data: { error: expect.stringContaining('Rejection refused: ') } });
		expect(events).toEqual([]);
	});

	// What these acts record where the step's type declares no person's work, told so on the same plan.
	const onlyEvent = (eventType: string, payload: Fields) => expect.objectContaining({ eventType, payload });
	it.each([
		['the operator’s reason', { reason: 'The operator’s reason.' }, {}],
		['its own words where the operator gives none', { reason: '' }, {
			failStep: 'Operator marked the step failed.', retryStep: 'Operator retry.', cancelPlan: 'Operator cancelled the plan.', failPlan: 'Operator failed the plan.'
		}]
	] as const)('L17c-7: where the type declares no person’s work, Fail, Retry, Cancel plan and Fail plan record %s', async (_which, given, own: Fields) => {
		const said = (act: string) => own[act] ?? given.reason;
		const step = await openPersonStep(presentation);
		const { planId, stepId } = planOf(step, 'RUNNING');
		const failed = await asNoPersonsStep(step, 'failStep', { planId, stepId, ...given });
		expect(failed.events).toEqual([onlyEvent('ExecutionStepFailed', { stepId, failureReason: said('failStep'), stepState: 'FAILED' })]);
		const retried = await asNoPersonsStep(step, 'retryStep', { planId, stepId, ...given });
		expect(retried.events).toEqual([onlyEvent('ExecutionStepRetried', { stepId, retryReason: said('retryStep'), stepState: 'QUEUED' })]);
		const cancelled = await asNoPersonsStep(step, 'cancelPlan', { planId, ...given });
		expect(cancelled.events).toEqual([onlyEvent('ExecutionTerminated', { reason: said('cancelPlan'), status: 'CANCELLED' })]);

		const another = await openPersonStep(presentation);
		const ended = await asNoPersonsStep(another, 'failPlan', { planId: planOf(another, 'RUNNING').planId, ...given });
		expect(ended.events).toEqual([onlyEvent('ExecutionPlanFailed', { status: 'FAILED', failureReason: said('failPlan') })]);
	});

	it.each([
		['the person at the page', '', { executedBy: expect.objectContaining({ actorId: 'local-professional', actorType: 'HUMAN' }) }],
		['the authoring agent where its result is said to be a model’s', 'true', {
			originType: 'MODEL_GENERATION', executedBy: { actorId: 'agent-x', actorType: 'AGENT', displayName: 'Authoring Agent' }
		}]
	] as const)('L17c-7: where the type declares no person’s work, Complete names %s as who did the step', async (_who, aiProduced, executionProvenance) => {
		const step = await openPersonStep(presentation);
		const { events } = await asNoPersonsStep(step, 'completeStep', { ...planOf(step, 'RUNNING'), aiProduced });
		const done = events.filter(({ eventType }) => eventType === 'ExecutionStepSucceeded').map(({ payload }) => payload);
		expect(done).toEqual([expect.objectContaining({ executionProvenance })]);
	});

	it('L17c-7: the plan a superseded person’s step left behind can be cancelled', async () => {
		const step = await openPersonStep(presentation);
		const fields = planOf(step, 'RUNNING');
		superseded(step, step.personId);
		const { answer, events } = await press(step, 'cancelPlan', fields);
		expect(answer).toEqual({ advanced: 'CancelExecutionPlan' });
		expect(events).toEqual([expect.objectContaining({ eventType: 'ExecutionTerminated', aggregateId: fields.planId })]);
	});

	it('L17c-7: an act on a plan that is not recorded is the engine’s to answer', async () => {
		const step = await openPersonStep(presentation);
		const { answer, events } = await press(step, 'startStep', { planId: 'plan_none', stepId: 'step_none' });
		expect(answer).toMatchObject({ status: 400, data: { error: expect.stringContaining('StartExecutionStep rejected') } });
		expect(events).toEqual([]);
	});
});

/** The unit, and no other, is replaced by a new one, as a send-back replaces each unit in its reach. */
function superseded({ engine }: Opened, pwuId: string) {
	const plan = replacementPlan(engine, pwuId, mintUiId);
	if ('refusedBecause' in plan) throw new Error('arrangement: ' + plan.refusedBecause);
	const decisionId = mintUiId('dec');
	const choice = { selectedOption: 'REPLACE_REACHED_WORK', rationale: 'The work is made again.', consideredObservationIds: [] };
	const supersedingWorkUnitId = plan.replaced.find(({ oldId }) => oldId === pwuId)!.newId;
	recorded('the unit is superseded', [
		['ProposeDecision', 'DECISION', decisionId, { ...choice, decisionType: 'REPLAN', subjectObjectIds: [pwuId], authority: actingActor(uiSession()) }],
		['ApproveDecision', 'DECISION', decisionId, { ...choice, consideredEvidenceIds: [], subjectSemanticVersions: { [pwuId]: 1 } }],
		...plan.proposals.map((payload): Step => ['ProposePwu', 'PROFESSIONAL_WORK_UNIT', payload.pwuId, payload]),
		['SupersedePwu', 'PROFESSIONAL_WORK_UNIT', pwuId, { supersedingWorkUnitId, supersessionDecisionId: decisionId }]
	]);
}
/** The delivery's own candidate goes to its review, so that it has none that is still a candidate. */
const withoutCandidate = ({ baselineId }: Opened) => recorded('the candidate is submitted for review', [['SubmitBaselineForReview', 'BASELINE', baselineId, {}]]);

describe('L17c-7 (D79, amended 2027-01-01) — an open step of the sponsor’s, where another program records something while the page reads it', () => {
	// red first: the form's candidates and the confirmed one, and the evidence offered with the step, were read after the page had asked whether anything was
	// recorded meanwhile. So the form offered to create a release candidate and to record the Decision at once, and the step offered a delivery without the
	// evidence of its run.
	it.each([
		// Both a material on offer and the candidates change, so a form of two moments differs from either, whichever of them it read first.
		['the form on a delivery', 'whose candidate goes to its review as another delivery is replaced', 'reviewPersonDelivery', deliveryFields, (step: Opened) => {
			withoutCandidate(step);
			superseded(step, step.more!.page.pwuId);
		}],
		['the opened step', 'one of whose deliveries is replaced', 'beginExecute', ({ personId }: Opened) => ({ pwuId: personId }),
			(step: Opened) => superseded(step, step.more!.page.pwuId)]
	] as const)('%s, %s, is shown as it was at one moment', async (_shown, _meanwhile, act, fields, other) => {
		const step = await openPersonStep(presentation, { wide: true });
		const pressed = await pressedAtEachReading(() => other(step), async () => (await press(step, act, fields(step))).answer);
		const [after, before] = [pressed[0]!.answer, pressed.at(-1)!.answer];
		expect(after, 'CONTROL — what the other program recorded is seen').not.toEqual(before);
		for (const { answer } of pressed) expect([before, after]).toContainEqual(answer);
	});
});

describe.each([
	['abandoned the step', async (step: Opened) => expect((await press(step, 'abandonPwu', { pwuId: step.personId, reason: 'No longer wanted.' })).answer, 'arrangement')
		.toEqual({ advanced: 'abandoned' })],
	['suspended the Baseline Promotion policy', () => onPolicy('suspendPolicy', PROMOTION)]
] as const)('L17c-7 (D79, amended 2027-01-01) — an open step of the sponsor’s, where another program %s', (what, other) => {
	// red first, but for the confirmation and the Decision where the step was abandoned, which were refused already: the recorded events were counted among the
	// readings, so what another program had recorded meanwhile was counted, and not seen.
	it.each([
		['createPersonReleaseCandidate', 'The release candidate could not be created: ', async (step: Opened) => {
			withoutCandidate(step);
			return deliveryFields(step);
		}],
		['confirmPersonReleaseCandidate', 'The release candidate could not be confirmed: ', async (step: Opened) => {
			withoutCandidate(step);
			const { events: [created] } = await press(step, 'createPersonReleaseCandidate', deliveryFields(step));
			return { ...deliveryFields(step), ...candidateField(created!.aggregateId) };
		}],
		['recordPersonDecision', 'The Decision could not be recorded: ', async (step: Opened) => decisionFields(step)]
	] as const)(`%s records nothing where another program ${what}, whichever of its readings found the record as it was before`, async (act, refusedAs, arrange) => {
		const step = await openPersonStep(presentation);
		const fields = await arrange(step);
		const pressed = await pressedAtEachReading(() => other(step), async () => (await press(step, act, fields)).answer);
		expect(pressed.flatMap(({ events }) => events)).toEqual([]);
		for (const { answer } of pressed) expect(answer).toMatchObject({ status: 409, data: { error: expect.any(String) } });
		expect(pressed.at(-1)!.answer, 'CONTROL — the act is taken on the record as it was, and refused only for what was recorded since')
			.toMatchObject({ data: { error: refusedAs + AGAIN } });
	});
});
