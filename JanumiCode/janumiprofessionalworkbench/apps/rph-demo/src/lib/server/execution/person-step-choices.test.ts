// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2026-12-24, its line "What the form offers" — WHAT THE SPONSOR MAY CHOOSE BESIDE A DELIVERY, on a
// step with more than one accepted input (`openPersonStep`, wide): the delivery; a handbook, which the step requires as well, and an accepted page below it; a
// survey that is accepted and no input of the step; and an investigation that is not accepted. The page's own actions answer; nothing here records anything.
import { vi } from 'vitest';

const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});

import { beforeAll, describe, expect, it } from 'vitest';
import { actions } from '../../../routes/undertakings/[id]/+page.server.js';
import { renderProcessResultEvidence } from '../assurance/process-result-render.js';
import { getArtifactStore } from '../workbench.js';
import { elementOf, hostOf, onState, openPersonStep, pageShownTo, recordOf, wordsIn, wordsOf, type PersonRecord } from './person-record.testing.js';
import { reviewPersonDeliveryMaterials } from './person-supporting-evidence.js';

type Opened = Awaited<ReturnType<typeof openPersonStep>>;
type Work = Opened['work'];
type Fields = Readonly<Record<string, string | readonly string[]>>;
interface Choice { readonly artifactId: string; readonly acceptedDelivery?: boolean; readonly unreadable?: string }
interface EvidenceChoice { readonly evidenceId: string; readonly run?: { readonly command: string; readonly ended: string } }
interface Answer {
	readonly personDecision: {
		readonly deliveryProducts: readonly Choice[]; readonly otherSupportingWorkProducts: readonly Choice[]; readonly supportingEvidence: readonly EvidenceChoice[];
	};
	readonly personDeliveryReview: {
		readonly availableSupportingProducts: readonly Choice[]; readonly selectedSupportingProducts: readonly Choice[];
		readonly availableEvidence: readonly EvidenceChoice[]; readonly selectedEvidence: readonly EvidenceChoice[];
	};
}

let step: Opened & { readonly more: NonNullable<Opened['more']> };
let record: PersonRecord;
beforeAll(async () => {
	const { more, ...opened } = await openPersonStep(presentation, { wide: true });
	if (!more) throw new Error('arrangement: the wide Undertaking holds no more work');
	step = { ...opened, more };
	record = await recordOf(step.engine);
});

/** The sponsor's press of one of the page's actions, a field given a list sent once for each value: its answer, and how many events it recorded. */
async function press(action: keyof typeof actions, fields: Fields) {
	const body = new FormData();
	for (const [name, value] of Object.entries({ pwuId: step.personId, ...fields })) for (const one of [value].flat()) body.append(name, one);
	const before = step.engine.readAllEvents().length;
	const answer: unknown = await actions[action]({
		request: new Request('http://localhost/undertakings/x?/' + action, { method: 'POST', body }), params: { id: step.undertakingId }, setHeaders: () => {},
		locals: { sponsorSession: { ok: true, session: step.sponsor } }
	} as never);
	return { answer: answer as Answer, recorded: step.engine.readAllEvents().length - before };
}
const productFields = ({ artifactId, semanticVersion, contentHash }: Work): Fields => ({ artifactId, semanticVersion: String(semanticVersion), contentHash });
const workPins = (...works: readonly Work[]): Fields =>
	({ supportingWorkProduct: works.map(({ artifactId, semanticVersion, contentHash }) => JSON.stringify([artifactId, semanticVersion, contentHash])) });
const reviewOf = async (delivery: Work, chosen: Fields = {}) => {
	const { answer, recorded } = await press('reviewPersonDelivery', { ...productFields(delivery), ...chosen });
	expect({ answer, recorded }, 'a review that shows the delivery and records nothing').toEqual({ answer: { personDeliveryReview: expect.anything() }, recorded: 0 });
	return answer.personDeliveryReview;
};
const artifactIds = (choices: readonly Choice[]) => choices.map(({ artifactId }) => artifactId);
const evidencePins = (...works: readonly Work[]): Fields => ({ supportingEvidence: works.map(({ evidenceId }) => JSON.stringify([evidenceId, 1])) });
const evidenceIds = (choices: readonly EvidenceChoice[]) => choices.map(({ evidenceId }) => evidenceId);
const CHANGED = 'The selected delivery or supporting materials changed. Reopen the person step.';
/** What the page shows the sponsor of an action's answer: the words of each element of this kind in the element with this test ID. */
const shown = async (form: object, testId: string, element: string) =>
	wordsOf(elementOf(await pageShownTo(step.sponsor, step.undertakingId, form), `data-testid="${testId}"`), element);

/** What the page says beside each work product that may be chosen with the delivery. */
const workLabels = (review: Answer['personDeliveryReview']) =>
	shown({ personDeliveryReview: { ...review, availableEvidence: [], releaseCandidates: undefined } }, 'person-delivery-form', 'label');

describe('L17c-7 (D79) — an accepted delivery that cannot be read', () => {
	const MISSING = 'Its stored text is missing, or is not what was recorded.';
	/** What an act answers while the content store answers this for the text of one work product, the handbook's unless another is named. */
	const whileStored = async <Answered,>(text: string | undefined, act: () => Promise<Answered>, { storageKey }: Work = step.more.handbook) => {
		const store = getArtifactStore();
		const kept = store.get.bind(store);
		const reads = vi.spyOn(store, 'get').mockImplementation(async (key) => key === storageKey ? text : kept(key));
		try {
			return await act();
		} finally {
			reads.mockRestore();
		}
	};
	const openedWhile = (handbookText: string | undefined) => whileStored(handbookText, async () => {
		const { answer, recorded } = await press('beginExecute', {});
		expect(recorded).toBe(0);
		return answer.personDecision;
	});

	it.each([['missing', undefined], ['not what was recorded', 'Another text.']])(
		'L17c-7 (red first): it is listed with the reason where its text is %s', async (_name, text) => {
			const { work, more: { page, handbook } } = step;
			const { deliveryProducts } = await openedWhile(text);
			expect(deliveryProducts.map(({ artifactId, unreadable }) => [artifactId, unreadable])).toEqual([
				[work.artifactId, undefined], [page.artifactId, undefined], [handbook.artifactId, MISSING]
			]);
		}
	);

	it('L17c-7 (red first): the page shows it with the reason and no act on it, and the others with theirs', async () => {
		const { work, more: { page, handbook } } = step;
		const personDecision = { ...await openedWhile(undefined), supportingEvidence: [], otherSupportingWorkProducts: [] };
		const told = ({ artifactId, contentHash }: Work, title: string, act: string) =>
			`${title} Work product ${artifactId} Version 1 Content hash ${contentHash} Its unit is SATISFIED ${act}`;
		expect(await shown({ personDecision }, 'person-delivery', 'li')).toEqual([
			told(work, 'Delivery', 'Review work product'), told(page, 'Page', 'Review work product'), told(handbook, 'Handbook', 'It cannot be reviewed. ' + MISSING)
		]);
		expect(await shown({ personDecision }, 'person-delivery', 'button')).toEqual(['Review work product', 'Review work product']);
	});

	it('L17c-7 (red first): beside another delivery it is listed with that reason as well', async () => {
		const { work, supporting, more: { page, handbook, survey } } = step;
		const { availableSupportingProducts } = await whileStored(undefined, () => reviewOf(work));
		expect(availableSupportingProducts.map(({ artifactId, unreadable }) => [artifactId, unreadable])).toEqual([
			[page.artifactId, undefined], [handbook.artifactId, MISSING], [survey.artifactId, undefined], [supporting.artifactId, undefined]
		]);
	});

	it('L17c-7 (red first): beside another delivery the page shows it with the reason, and it alone cannot be chosen', async () => {
		const listOf = async (review: Answer['personDeliveryReview']) => elementOf(await pageShownTo(step.sponsor, step.undertakingId,
			{ personDeliveryReview: { ...review, availableEvidence: [] } }), 'data-testid="person-delivery-form"');
		const [page, handbook, ...others] = wordsOf(await listOf(await reviewOf(step.work)), 'label');
		const list = await listOf(await whileStored(undefined, () => reviewOf(step.work)));
		expect(wordsOf(list, 'label')).toEqual([page, `${handbook} It cannot be chosen. ${MISSING}`, ...others]);
		expect([...list.matchAll(/<input type="checkbox"[^>]*>/g)].map(([box]) => / disabled\b/.test(box))).toEqual([false, true, false, false]);
	});

	// red first: the page keeps what was ticked, and a box that is no longer sent stood there ticked.
	it('L17c-7 (red first): ticked before its text was lost, it is not shown ticked, for it is not sent', async () => {
		const { work, more: { page, handbook } } = step;
		const { selectedSupportingProducts } = await reviewOf(work, workPins(page, handbook));
		const review = { ...await whileStored(undefined, () => reviewOf(work)), selectedSupportingProducts, availableEvidence: [] };
		const form = elementOf(await pageShownTo(step.sponsor, step.undertakingId, { personDeliveryReview: review }), 'data-testid="person-delivery-form"');
		expect([...form.matchAll(/<input type="checkbox"[^>]*>/g)].map(([box]) => / checked\b/.test(box))).toEqual([true, false, false, false]);
	});

	// red first: other recorded work whose text cannot be read was offered as any other, and pressing it answered only that it was unavailable.
	it('L17c-7 (red first): the page says so of other recorded work too, in the opening list and beside the delivery, and offers no act on it', async () => {
		const { more: { survey }, work } = step;
		const told = await whileStored(undefined, async () => ({ opened: (await press('beginExecute', {})).answer.personDecision, review: await reviewOf(work) }), survey);
		const personDecision = { ...told.opened, deliveryProducts: [], supportingEvidence: [] };
		const [first, second] = await shown({ personDecision }, 'person-delivery', 'li');
		expect([first, second]).toEqual([
			`Survey Work product ${survey.artifactId} Version 1 Content hash ${survey.contentHash} Its unit is SATISFIED It cannot be reviewed. ${MISSING}`,
			expect.stringMatching(/^Investigation .* Its unit is EXECUTING Review work product$/)
		]);
		expect(await shown({ personDecision }, 'person-delivery', 'button')).toEqual(['Review work product']);
		const [, , saidOfTheSurvey] = await workLabels(told.review);
		expect(saidOfTheSurvey).toMatch(new RegExp(`^Survey .*; its unit is SATISFIED It cannot be chosen\\. ${MISSING}$`));
		const form = elementOf(await pageShownTo(step.sponsor, step.undertakingId, { personDeliveryReview: { ...told.review, availableEvidence: [] } }),
			'data-testid="person-delivery-form"');
		expect([...form.matchAll(/<input type="checkbox"[^>]*>/g)].map(([box]) => / disabled\b/.test(box))).toEqual([false, false, true, false]);
	});

	it('L17c-7: it is not taken as supporting work', async () => {
		const { work, more: { handbook } } = step;
		expect(await whileStored(undefined, () => press('reviewPersonDelivery', { ...productFields(work), ...workPins(handbook) }))).toEqual({
			answer: expect.objectContaining({ status: 409, data: { error: CHANGED } }), recorded: 0
		});
	});

	it('L17c-7 (red first): its commands’ evidence stays among the evidence offered', async () => {
		const { work, more: { page, handbook } } = step;
		expect(evidenceIds((await openedWhile(undefined)).supportingEvidence)).toEqual(evidenceIds([work, page, handbook]).sort());
	});
});

describe('L17c-7 (D79) — the supporting work beside a chosen delivery', () => {
	it('L17c-7 (red first): every other accepted delivery of the step’s inputs may be chosen, that of a unit below an accepted input included', async () => {
		const { work, supporting, more: { page, handbook, survey } } = step;
		expect(artifactIds((await reviewOf(work)).availableSupportingProducts)).toEqual(artifactIds([page, handbook, survey, supporting]));
		expect(artifactIds((await reviewOf(handbook)).availableSupportingProducts)).toEqual(artifactIds([work, page, survey, supporting]));
		expect(artifactIds((await reviewOf(page)).availableSupportingProducts)).toEqual(artifactIds([work, handbook, survey, supporting]));
	});

	it('L17c-7 (red first): another accepted delivery of the step’s inputs is taken as supporting work', async () => {
		const { work, more: { page, handbook } } = step;
		expect(artifactIds((await reviewOf(work, workPins(handbook, page))).selectedSupportingProducts)).toEqual(artifactIds([handbook, page]));
	});

	it('L17c-7 (red first): each is said to be an accepted delivery of the step’s inputs or other recorded work', async () => {
		const { work, supporting, more: { page, handbook, survey } } = step;
		const choice = ({ artifactId, semanticVersion, contentHash, producingPwuId }: Work, acceptedDelivery: boolean) =>
			({ artifactId, semanticVersion, contentHash, producingPwuId, acceptedDelivery });
		const available = [choice(page, true), choice(handbook, true), choice(survey, false), choice(supporting, false)];
		const review = await reviewOf(work, workPins(survey, page));
		expect(review.availableSupportingProducts).toEqual(available);
		expect(review.selectedSupportingProducts).toEqual([choice(survey, false), choice(page, true)]);
	});

	it('L17c-7 (red first): the page says of each which of the two it is', async () => {
		const { work, supporting, more: { page, handbook, survey } } = step;
		const said = ({ artifactId, contentHash }: Work, title: string, which: string) => `${title} ${artifactId} (version 1) ${contentHash} ${which}`;
		const delivery = 'Accepted delivery of this step’s inputs';
		const other = (state: string) => 'Other recorded work, not an accepted delivery of this step’s inputs; its unit is ' + state;
		expect(await workLabels(await reviewOf(work))).toEqual([
			said(page, 'Page', delivery), said(handbook, 'Handbook', delivery), said(survey, 'Survey', other('SATISFIED')),
			said(supporting, 'Investigation', other('EXECUTING'))
		]);
	});

	it('L17c-7: the delivery that was chosen is not taken as supporting work beside itself', async () => {
		const { work } = step;
		expect(await press('reviewPersonDelivery', { ...productFields(work), ...workPins(work) })).toEqual({
			answer: expect.objectContaining({ status: 409, data: { error: CHANGED } }), recorded: 0
		});
	});

	it('L17c-7: the opening list names each delivery as a delivery, and none of them among the other recorded work', async () => {
		const { work, supporting, more: { page, handbook, survey } } = step;
		const { answer, recorded } = await press('beginExecute', {});
		expect(artifactIds(answer.personDecision.deliveryProducts)).toEqual(artifactIds([work, page, handbook]));
		expect(artifactIds(answer.personDecision.otherSupportingWorkProducts)).toEqual(artifactIds([survey, supporting]));
		expect(recorded).toBe(0);
	});

	it('L17c-7: a delivery is not read as other recorded work', async () => {
		for (const delivery of [step.work, step.more.page, step.more.handbook])
			expect(await press('reviewPersonSupportingWork', productFields(delivery))).toEqual({
				answer: expect.objectContaining({ status: 409, data: { error: 'The selected supporting work product is unavailable. Reopen the person step.' } }), recorded: 0
			});
	});
});

describe('L17c-7 (D79, amended 2026-12-25) — the sponsor’s form after an act was refused', () => {
	// red first: the answer held the reason alone, so the page showed the step closed again, and what was ticked and typed was lost.
	it('L17c-7 (red first): the page keeps the form as it was sent: what was ticked, the decision chosen and the words typed, beside the reason', async () => {
		const { work, confirmationEventId, more: { handbook } } = step;
		const typed = { decisionType: 'REJECTION', rationale: 'It misses <two> of its "criteria".', residualRisks: '' };
		const chosen = { ...evidencePins(handbook), ...workPins(handbook) };
		const { answer, recorded } = await press('recordPersonDecision', { ...productFields(work), ...chosen, confirmationEventId, ...typed });
		expect({ answer, recorded }).toEqual({ answer: expect.objectContaining({ status: 409 }), recorded: 0 });
		const { data } = answer as unknown as { data: { error: string; personDeliveryReview: Answer['personDeliveryReview'] } };
		expect(data.error).toBe('Give the rationale and the residual risks.');
		const html = await pageShownTo(step.sponsor, step.undertakingId, data);
		expect(html).toContain(data.error);
		const form = elementOf(html, 'data-testid="person-delivery-form"');
		const ticked = [...form.matchAll(/<input type="checkbox"[^>]*>/g)].filter(([box]) => / checked\b/.test(box));
		expect(ticked.map(([box]) => wordsIn(/ value="([^"]*)"/.exec(box)?.[1] ?? ''))).toEqual(Object.values(chosen).flat());
		expect(/<option value="([^"]*)" selected\b/.exec(form)?.[1]).toBe(typed.decisionType);
		expect(wordsOf(form, 'textarea')).toEqual([typed.rationale, typed.residualRisks]);
	});

	// red first: the Decision could be written only once a release candidate of the delivery was confirmed.
	it('L17c-7 (red first): before a release candidate of the delivery is confirmed the Decision can be written, and the page says what recording it needs', async () => {
		const decision = elementOf(await pageShownTo(step.sponsor, step.undertakingId, { personDeliveryReview: await reviewOf(step.more.handbook) }),
			'data-testid="record-person-decision"');
		expect([...decision.matchAll(/ name="([^"]*)"/g)].map(([, name]) => name)).toEqual(['decisionType', 'rationale', 'residualRisks']);
		expect(wordsOf(decision, 'textarea')).toEqual(['', '']);
		expect(wordsOf(decision, 'button')).toEqual([]);
		expect(wordsOf(decision, 'p').at(-1)).toBe('To record this decision, confirm a release candidate of this delivery.');
	});
});

describe('L17c-7 (D79) — the command evidence beside a chosen delivery', () => {
	it('L17c-7 (red first): the admitted evidence behind every accepted delivery of the step’s inputs may be chosen, as the opening lists it', async () => {
		const { work, more: { page, handbook } } = step;
		const admitted = evidenceIds([work, page, handbook]).sort();
		expect(evidenceIds((await press('beginExecute', {})).answer.personDecision.supportingEvidence)).toEqual(admitted);
		for (const delivery of [work, page, handbook]) expect(evidenceIds((await reviewOf(delivery)).availableEvidence)).toEqual(admitted);
	});

	it('L17c-7 (red first): the evidence of another accepted delivery is taken beside the chosen one, in the order chosen', async () => {
		const { work, more: { page, handbook } } = step;
		expect(evidenceIds((await reviewOf(work, evidencePins(page, work, handbook))).selectedEvidence)).toEqual(evidenceIds([page, work, handbook]));
	});

	it.each([
		['accepted, and no input of the step', () => step.more.survey],
		['not accepted', () => step.supporting]
	])('L17c-7: the evidence of a unit that is %s is refused', async (_name, other) => {
		expect(await press('reviewPersonDelivery', { ...productFields(step.work), ...evidencePins(other()) })).toEqual({
			answer: expect.objectContaining({ status: 409, data: { error: CHANGED } }), recorded: 0
		});
	});
});

describe('L17c-7 (D79) — a selection that names an evidence the step does not hold, with no version', () => {
	const unknown = () => ({ ...productFields(step.work), supportingEvidence: JSON.stringify(['evd_none']) });

	it('L17c-7 (red first): the review of a delivery refuses it', async () => {
		expect(await press('reviewPersonDelivery', unknown())).toEqual({ answer: expect.objectContaining({ status: 409, data: { error: CHANGED } }), recorded: 0 });
	});

	it('L17c-7 (red first): the Decision refuses it, and records nothing', async () => {
		const { confirmationEventId, decisionType, rationale, residualRisks } = step.submission;
		expect(await press('recordPersonDecision', { ...unknown(), confirmationEventId, decisionType, rationale, residualRisks })).toEqual({
			answer: expect.objectContaining({ status: 409, data: { error: CHANGED } }), recorded: 0
		});
	});
});

describe('L17c-7 (D79) — the command behind each evidence, and how it ended', () => {
	const ran = { page: { command: '["node","--test","a page.js"]', ended: 'exit 0' }, handbook: { command: '["node","links.js"]', ended: 'exit 1' } };
	/** What the page says of its admission: the page's evidence alone was admitted, by the Workbench's user; a live run admits none. */
	const admissionOf = (evidenceId: string) =>
		evidenceId === step.more.page.evidenceId ? 'Admitted.' : 'Not admitted yet: your Decision admits it if it considers it.';

	it('L17c-7 (red first): the choice says the command that was run and how it ended, in the opening list and beside the delivery', async () => {
		const { work, more: { page, handbook } } = step;
		const runs = (choices: readonly EvidenceChoice[]) => new Map(choices.map(({ evidenceId, run }) => [evidenceId, run]));
		const said = new Map([[work.evidenceId, undefined], [page.evidenceId, ran.page], [handbook.evidenceId, ran.handbook]]);
		expect(runs((await press('beginExecute', {})).answer.personDecision.supportingEvidence)).toEqual(said);
		const { availableEvidence, selectedEvidence } = await reviewOf(work, evidencePins(handbook));
		expect(runs(availableEvidence)).toEqual(said);
		expect(selectedEvidence.map(({ run }) => run)).toEqual([ran.handbook]);
	});

	it('L17c-7 (red first): the page shows whose evidence it is, the command and how it ended, or that the record states no command', async () => {
		const { work, more: { page, handbook } } = step;
		const told = ([
			[work, 'Delivery', 'This record states no command.'], [page, 'Page', `${ran.page.command} exit 0`], [handbook, 'Handbook', `${ran.handbook.command} exit 1`]
		] as [Work, string, string][]).sort(([one], [other]) => one.evidenceId < other.evidenceId ? -1 : 1);
		const { personDecision } = (await press('beginExecute', {})).answer;
		expect(await shown({ personDecision: { ...personDecision, deliveryProducts: [], otherSupportingWorkProducts: [] } }, 'person-delivery', 'li')).toEqual(
			told.map(([{ evidenceId }, title, run]) => `${title} Evidence ${evidenceId} Type observation Version 1 Command ${run} Admission ${admissionOf(evidenceId)}`)
		);
		const personDeliveryReview = { ...await reviewOf(work), availableSupportingProducts: [] };
		expect(await shown({ personDeliveryReview }, 'person-delivery-form', 'legend'))
			.toEqual(['Command evidence behind the accepted deliveries of this step’s inputs']);
		expect((await shown({ personDeliveryReview }, 'person-delivery-form', 'label')).slice(0, told.length)).toEqual(
			told.map(([{ evidenceId }, title, run]) => `${title} observation ${evidenceId} (version 1) ${run} ${admissionOf(evidenceId)}`)
		);
	});

	/** What the choice says of the delivery's command once its Evidence records these fields. */
	const runOf = async (fields: object) => {
		const { evidenceId, stepId } = step.work;
		const { engine, content } = hostOf(onState(evidenceId, { contentReference: { producingExecutionAttemptId: stepId + '#1', ...fields } })(record));
		const review = await reviewPersonDeliveryMaterials(engine, content, step.delivery, []);
		return review?.availableEvidence.find((evidence) => evidence.evidenceId === evidenceId);
	};
	it.each([
		['it ended with a code', { exitCode: 3, timedOut: false }],
		['it was ended by a signal', { exitCode: null, timedOut: false }],
		['it was ended because its time was up', { exitCode: null, timedOut: true }]
	])('L17c-7 (red first): the words are those its evidence is minted with, where %s', async (_name, end) => {
		const [command, ended] = renderProcessResultEvidence({ ...end, ordinal: 1, argv: ['node', 'a b.js'], durationMs: 5, outputComplete: true, omittedRegions: [],
			retention: { retained: false, notRetainedBecause: 'A fixture.' }, stdout: '', stderr: '' }).split('\n');
		const { run } = await runOf({ command: ['node', 'a b.js'], ...end }) ?? {};
		expect([`command: ${run?.command}`, `${run?.ended} in 5ms`]).toEqual([command, ended]);
	});

	it.each<readonly [string, object, object]>([
		['no end', { command: ['node'] }, { command: '["node"]', ended: 'exit not recorded' }],
		['an end that is no code', { command: ['node'], exitCode: '0', timedOut: 'no' }, { command: '["node"]', ended: 'exit not recorded' }],
		['an argument that is no text', { command: ['node', 7], exitCode: 0 }, { command: '["node","7"]', ended: 'exit 0' }]
	])('L17c-7 (red first): a record that states %s is said to state no more than it does', async (_name, fields, run) => {
		expect((await runOf(fields))?.run).toEqual(run);
	});
	it.each<readonly [string, object]>([
		['no command', { exitCode: 0, timedOut: false }],
		['a command that is no list of arguments', { command: 'node', exitCode: 0 }]
	])('L17c-7: a record that states %s is offered as one that states none', async (_name, fields) => {
		const { evidenceId, pwuId: producingPwuId } = step.work;
		expect(await runOf(fields)).toEqual({ evidenceId, semanticVersion: 1, evidenceType: 'OBSERVATION', producingPwuId, admission: expect.anything() });
	});
});

// The last of the file: it confirms a candidate of its own on the Undertaking that the tests above share.
describe('L17c-7 (D79, amended 2026-12-25) — the sponsor’s form once a candidate of another delivery was confirmed', () => {
	// red first: the fields stood behind the confirmation, so the page dropped the words, and the next press sent them empty.
	it('L17c-7 (red first): the words typed stay on the page, and the next confirmation keeps them', async () => {
		const { work, confirmationEventId, submission: { decisionType }, more: { page } } = step;
		const typed = { decisionType, rationale: 'It counts <words>.', residualRisks: 'Only one "corpus" was read.' };
		const formOf = async (answer: unknown) => elementOf(await pageShownTo(step.sponsor, step.undertakingId, answer), 'data-testid="person-delivery-form"');
		const heldIn = (form: string) => [/<option value="([^"]*)" selected\b/.exec(form)?.[1], ...wordsOf(form, 'textarea')];
		const candidateIn = (form: string) => wordsIn(/ name="baselineCandidate" value="([^"]*)"/.exec(form)![1]!);
		const created = await formOf((await press('createPersonReleaseCandidate', productFields(page))).answer);
		await press('confirmPersonReleaseCandidate', { ...productFields(page), baselineCandidate: candidateIn(created) });

		const { answer, recorded } = await press('recordPersonDecision', { ...productFields(work), confirmationEventId, ...typed });
		expect({ answer, recorded }).toEqual({ answer: expect.objectContaining({ status: 409 }), recorded: 0 });
		const left = await formOf((answer as unknown as { data: object }).data);
		expect(heldIn(left)).toEqual(Object.values(typed));
		expect(wordsOf(left, 'button')).not.toContain('Record your decision');
		expect(wordsIn(left)).toContain('To record this decision, confirm a release candidate of this delivery.');

		const again = await press('confirmPersonReleaseCandidate', { ...productFields(work), baselineCandidate: candidateIn(left), ...typed });
		const confirmed = await formOf(again.answer);
		expect(heldIn(confirmed)).toEqual(Object.values(typed));
		expect(wordsOf(confirmed, 'button')).toContain('Record your decision');
	});
});
