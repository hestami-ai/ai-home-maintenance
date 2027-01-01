// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2026-12-19 (`REG-D-240` (5)) — THE ESCALATION PACKAGE AND THE SPONSOR'S STOP, read from a
// rejection recorded natively at the sponsor's second pause, each fact they rest on told otherwise one at a time.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});
import { listPwus } from '@janumipwb/rph-engine';
import type { ArtifactStore } from '@janumipwb/rph-ports';
import { historianAsksOf, STAGE_PART, type StagePartStatus } from '../assurance/assurance-stage-records.js';
import { WAY_BACK_STAGE_READERS } from '../assurance/assurance-stage.js';
import { getArtifactStore } from '../workbench.js';
import { wayBackOffer, type WayBackOffer } from './loop-rule.js';
import {
	again, allOf, elementOf, hostOf, onContent, onEvent, onPayload, onState, pageShownTo, recordOf, withoutEvent, wordsOf,
	type PersonRecord, type RecordEdit, type Which
} from './person-record.testing.js';
import { rejectedRound } from './rejected-round.testing.js';
import { rejectingVerdictFindings } from './rejected-rerun.js';
import { recordedPriorRecoveries, sponsorEscalationOf, STOP_RUN, stoppedSponsorDecisionOf } from './sponsor-escalation.js';
import { feedbackForRerun } from './successor-feedback.js';

const TACTIC = {
	priorTactic: 'Read the file alone.', whatItProduced: 'No pipe was read.', whyChange: 'The review piped its input.', newTactic: 'Read a stream.',
	expectedImprovement: 'A pipe is read.'
};
const STOP_WORDS = 'Stop here.';

/** The first round sent back to Source by the sponsor; the second at its pause, then with the sponsor's Stop, then re-run in place. */
async function arranged() {
	const r = await rejectedRound(presentation);
	const { first } = r;
	const opening = await r.part(STAGE_PART.CHAPTER, first, { statements: [{ text: 'The first verdict.', cites: [first.roundId] }] });
	await r.pause(first);
	expect(await r.act('sendWorkBack', { pwuId: first.verification.pwuId, targetId: first.source.pwuId, roundId: first.roundId, rationale: 'Make it again.' }))
		.toEqual({ advanced: 'work-sent-back' });
	const sentBack = r.engine.readAllEvents().findLast(({ eventType }) => eventType === 'DecisionEffective')!.aggregateId;
	const second = await r.redo(2);
	const tactic = await r.part(STAGE_PART.TACTIC, first, TACTIC);
	const cites = (text: string, ...ids: string[]) => ({ text, cites: ids });
	const shown = [
		cites('A verdict and a unit.', second.roundId, second.source.pwuId), cites('A Decision.', sentBack), cites('A tactic.', tactic.artifactId),
		cites('A work product.', second.source.artifactId)
	];
	const hidden = [cites('Another record.', second.roundId, r.pwaId), cites('A model’s try.', 'exchange_try'), cites('Nothing recorded.', 'record_none')];
	const unwritten = await recordOf(r.engine);
	const chapter = await r.part(STAGE_PART.CHAPTER, second, { statements: [...shown, ...hidden] });
	// The pause is two asks of the Historian that did not run.
	const ask = (n: number) => r.part(STAGE_PART.HISTORIAN, second, { ask: n }, { status: 'not-run' });
	const firstAsk = await ask(1);
	const askedOnce = await recordOf(r.engine);
	const asks = [firstAsk, await ask(2)].map(({ artifactId }) => artifactId);
	const paused = await recordOf(r.engine);
	const pwuId = second.verification.pwuId;
	const stop = await r.act('stopSponsorRecovery', { pwuId, roundId: second.roundId, rationale: STOP_WORDS });
	const stopped = await recordOf(r.engine);
	await r.act('rerunRejectedWork', { pwuId, roundId: second.roundId, rationale: 'Do it again.' });
	const rerun = await recordOf(r.engine);
	const reset = rerun.events.findLast(({ eventType, payload }) => eventType === 'PwuStateChanged' && (payload as { newState?: string }).newState === 'PLANNED')!;
	return {
		undertakingId: r.undertakingId, notes: r.notes, first, second, opening, sentBack, tactic, unwritten, chapter, shown, asks, askedOnce, paused, stopped, rerun,
		stopId: stop.sponsorStop!.decisionId,
		rerunId: (reset.payload as { supportingObjectIds: string[] }).supportingObjectIds[0]!, offer: wayBackOffer(hostOf(paused).engine, pwuId, WAY_BACK_STAGE_READERS)!
	};
}
let f: Awaited<ReturnType<typeof arranged>>;
beforeAll(async () => { f = await arranged(); });

const unitsOf = (record: PersonRecord) => listPwus(hostOf(record).engine, f.undertakingId);
const packageOf = (record: PersonRecord, offer: WayBackOffer = f.offer) => {
	const { engine, content } = hostOf(record);
	return sponsorEscalationOf(engine, content as unknown as ArtifactStore, f.undertakingId, 'A verified source.', unitsOf(record), offer);
};

describe('the escalation package', () => {
	it('has its six parts, read from the record of the sponsor’s round', async () => {
		const { first, second } = f;
		const unit = (id: string, title: string, workLifecycleState: string, executionState: string, assuranceState: string) =>
			({ id, title, workLifecycleState, executionState, assuranceState });
		const product = unitsOf(f.paused)[0]!.id;
		expect(await packageOf(f.paused)).toEqual({
			roundId: second.roundId, objective: 'A verified source.',
			currentUnits: [
				unit(product, 'Product', 'PROPOSED', 'NOT_PLANNED', 'UNASSESSED'), unit(f.notes.pwuId, 'Notes', 'EXECUTING', 'SUCCEEDED', 'UNASSESSED'),
				unit(second.source.pwuId, 'Source', 'SATISFIED', 'SUCCEEDED', 'SATISFIED'),
				unit(second.verification.pwuId, 'Verification', 'UNDER_ASSURANCE', 'SUCCEEDED', 'REJECTED')
			],
			blockers: [
				{ assessmentId: second.verdicts[0], criterionId: 'RC-01', rationale: 'pol_requirement_coverage is not met.' },
				{ assessmentId: second.verdicts[1], criterionId: 'IP-01', rationale: 'pol_intent_preservation is not met.' }
			],
			narrative: [
				{ artifactId: f.opening.artifactId, roundId: first.roundId, statements: [{ text: 'The first verdict.', cites: [first.roundId] }] },
				{ artifactId: f.chapter.artifactId, roundId: second.roundId, statements: f.shown }
			],
			tactics: [{ artifactId: f.tactic.artifactId, roundId: first.roundId, record: TACTIC }],
			priorRecoveries: [{ decisionId: f.sentBack, roundId: first.roundId, selectedOption: 'REPLACE_REACHED_WORK' }],
			evidence: [...second.verdicts, first.roundId, second.source.pwuId, f.sentBack, f.tactic.artifactId, second.source.artifactId].map((id) => ({ id })),
			stoppedDecisionId: undefined,
			options: { rerunInPlace: true, candidates: [{ id: second.source.pwuId, title: 'Source' }], stop: true }
		});
	});

	it('offers what the round offers: here no re-run in place and no earlier unit', async () => {
		const offer = { ...f.offer, reading: { ...f.offer.reading, rerunInPlaceOffered: false, candidates: [] } };
		expect((await packageOf(f.paused, offer)).options).toEqual({ rerunInPlace: false, candidates: [], stop: true });
	});

	it('is blocked by the rejecting reviews alone, a criterion recorded with no rationale said so', async () => {
		const [first, second] = f.second.verdicts as [string, string];
		const met: Which = ['AssuranceCriterionEvaluated', first, ({ criterionId }) => criterionId === 'RC-01'];
		const { blockers, evidence } = await packageOf(allOf(onState(second, { assessmentState: 'SATISFIED' }), onPayload(met, { rationale: ' ' }))(f.paused));
		expect(blockers).toEqual([{ assessmentId: first, criterionId: 'RC-01', rationale: 'Criterion RC-01 was answered NOT_MET, with no rationale recorded.' }]);
		expect(evidence).not.toContainEqual({ id: second });
	});

	/** The rejecting policy edited in place since: it lists its last criterion alone, and the review had answered that one, its first and its second as failed. */
	const editedSince = () => {
		const [, second] = f.second.verdicts as [string, string];
		const { criteria } = f.paused.objects.get('pol_intent_preservation')!.state as { readonly criteria: readonly { readonly id: string }[] };
		const failed = (id: string, rationale: string) => onPayload(['AssuranceCriterionEvaluated', second, ({ criterionId }) => criterionId === id], { result: 'NOT_MET', rationale });
		const [{ id: firstId }, { id: secondId }, last] = [criteria[0]!, criteria[1]!, criteria.at(-1)!];
		return { second, firstId, secondId, lastId: last.id,
			record: allOf(failed(secondId, 'The second is not met.'), failed(last.id, 'The last is not met.'), onState('pol_intent_preservation', { criteria: [last] }))(f.paused) };
	};
	it('L17c-7 (red first): keeps every criterion that the rejecting review found unmet, also one that its policy was edited to list no longer', async () => {
		const { second, firstId, secondId, lastId, record } = editedSince();
		expect((await packageOf(record)).blockers.filter(({ assessmentId }) => assessmentId === second)).toEqual([
			{ assessmentId: second, criterionId: lastId, rationale: 'The last is not met.' },
			{ assessmentId: second, criterionId: firstId, rationale: 'pol_intent_preservation is not met.' },
			{ assessmentId: second, criterionId: secondId, rationale: 'The second is not met.' }
		]);
	});
	it('L17c-7 (red first): and the re-run of the rejected work carries the same', async () => {
		const { firstId, secondId, lastId, record } = editedSince();
		const { findings } = rejectingVerdictFindings(hostOf(record).engine, f.second.verification.pwuId);
		expect(findings.map(({ code }) => code)).toEqual(['RC-01', lastId, firstId, secondId]);
	});

	it('shows a statement that cites a model’s try of a unit of the Undertaking', async () => {
		const tried: RecordEdit = (record) => ({ ...record, objects: new Map([...record.objects,
			['exchange_try', { objectType: 'MODEL_EXCHANGE', revision: 1, semanticVersion: 1, state: { subjectObjectId: f.second.source.pwuId } }]]) });
		const { narrative, evidence } = await packageOf(tried(f.paused));
		expect(narrative[1]!.statements).toEqual([...f.shown, { text: 'A model’s try.', cites: ['exchange_try'] }]);
		expect(evidence.at(-1)).toEqual({ id: 'exchange_try' });
	});

	it('says which chapter and which tactic record could not be read', async () => {
		const { narrative, tactics } = await packageOf(allOf(onContent(f.chapter.artifactId, undefined), onContent(f.tactic.artifactId, 'other bytes'))(f.paused));
		expect(narrative[1]).toEqual({ artifactId: f.chapter.artifactId, roundId: f.second.roundId, leftOut: 'could not be read', statements: [] });
		expect(tactics).toEqual([{ artifactId: f.tactic.artifactId, roundId: f.first.roundId, record: undefined }]);
	});

	it('leaves out the stage records of another Undertaking, and what only they support', async () => {
		const elsewhere = ({ evidenceId }: { readonly evidenceId: string }): RecordEdit => (record) => {
			const reference = (record.objects.get(evidenceId)!.state as { contentReference: { stage: object } }).contentReference;
			return onState(evidenceId, { contentReference: { ...reference, stage: { ...reference.stage, undertakingId: 'und_other' } } })(record);
		};
		const { narrative, tactics } = await packageOf(allOf(elsewhere(f.opening), elsewhere(f.tactic))(f.paused));
		expect(tactics).toEqual([]);
		expect(narrative.map(({ artifactId, statements }) => [artifactId, statements])).toEqual([[f.chapter.artifactId, f.shown.filter(({ text }) => text !== 'A tactic.')]]);
	});

	it('leaves a tactic record’s field blank where the model wrote no text there', async () => {
		const { createHash } = await import('node:crypto');
		const bytes = JSON.stringify({ ...TACTIC, newTactic: ['Read', 'a stream.'], whyChange: undefined });
		const reference = (f.paused.objects.get(f.tactic.evidenceId)!.state as { contentReference: object }).contentReference;
		const contentHash = 'sha256:' + createHash('sha256').update(bytes, 'utf8').digest('hex');
		const rewritten = allOf(onContent(f.tactic.artifactId, bytes), onState(f.tactic.evidenceId, { contentReference: { ...reference, contentHash } }));
		expect((await packageOf(rewritten(f.paused))).tactics[0]!.record).toEqual({ ...TACTIC, newTactic: '', whyChange: '' });
	});

	/** The tactic record with this field beside its five, in the content store and in the Evidence that names it. */
	const telling = async (faultElsewhere: unknown): Promise<RecordEdit> => {
		const { createHash } = await import('node:crypto');
		const bytes = JSON.stringify({ ...TACTIC, faultElsewhere });
		const reference = (f.paused.objects.get(f.tactic.evidenceId)!.state as { contentReference: object }).contentReference;
		const contentHash = 'sha256:' + createHash('sha256').update(bytes, 'utf8').digest('hex');
		return allOf(onContent(f.tactic.artifactId, bytes), onState(f.tactic.evidenceId, { contentReference: { ...reference, contentHash } }));
	};
	const FAULT = { unit: 'pwu_source', why: 'It never opens a stream.' };

	it('L17c-7 (red first): names the unit in whose work the worker saw the fault, and why', async () => {
		expect((await packageOf((await telling(FAULT))(f.paused))).tactics[0]!.record).toEqual({ ...TACTIC, faultElsewhere: FAULT });
	});

	it.each([['the unit alone', { unit: FAULT.unit }, { ...FAULT, why: '' }], ['the reason alone', { why: FAULT.why }, { ...FAULT, unit: '' }]])(
		'L17c-7 (red first): gives what the worker wrote of that fault, %s', async (_which, told, shown) => {
			expect((await packageOf((await telling(told))(f.paused))).tactics[0]!.record).toEqual({ ...TACTIC, faultElsewhere: shown });
		}
	);

	it.each([['null', null], ['an empty object', {}], ['blank words', { unit: '', why: '' }], ['a list', ['pwu_source']], ['a unit and a reason that are no text', { unit: 1, why: [] }]])(
		'L17c-7: names no other unit where the worker wrote %s', async (_which, told) => {
			expect((await packageOf((await telling(told))(f.paused))).tactics[0]!.record?.faultElsewhere).toBeUndefined();
		}
	);

	it('names the sponsor’s Stop once it is recorded, and offers the ways back still', async () => {
		expect(await packageOf(f.stopped)).toMatchObject({ stoppedDecisionId: f.stopId, options: { rerunInPlace: true, stop: true } });
	});
});

describe('L17c-7 (D79) — the chapters whose statements are left out', () => {
	/** A round at its pause with a chapter that is given, one that failed its check, one whose writer did not run, and one whose stored text is gone. */
	const paused = async () => {
		const r = await rejectedRound(presentation);
		const chapter = async (text: string, status: StagePartStatus = 'recorded') =>
			(await r.part(STAGE_PART.CHAPTER, r.first, { statements: [{ text, cites: [r.first.roundId] }] }, { status })).artifactId;
		const chapters = {
			given: await chapter('A verdict.'), failed: await chapter('No record.', 'failing'), unwritten: await chapter('No writer.', 'not-run'),
			gone: await chapter('Gone.')
		};
		await r.pause(r.first);
		const { storageKey } = r.engine.loadObject(chapters.gone)!.state as { readonly storageKey: string };
		const store = getArtifactStore();
		const kept = store.get.bind(store);
		vi.spyOn(store, 'get').mockImplementation(async (key) => key === storageKey ? undefined : kept(key));
		return { ...r, ...chapters };
	};
	afterEach(() => vi.restoreAllMocks());
	const ofChapters = (said: readonly string[]) => said.filter((one) => one.startsWith('Chapter '));

	it('L17c-7 (red first): the sponsor’s page says why each is left out', async () => {
		const { act, sponsor, undertakingId, first, given, failed, unwritten, gone } = await paused();
		const stopped = await act('stopSponsorRecovery', { pwuId: first.verification.pwuId, roundId: first.roundId, rationale: STOP_WORDS });
		const shown = elementOf(await pageShownTo(sponsor, undertakingId, stopped), 'data-testid="sponsor-escalation"');
		expect(ofChapters(wordsOf(shown, 'p'))).toEqual([
			`Chapter ${failed} failed its check.`, `Chapter ${unwritten} was not written.`, `Chapter ${gone} could not be read.`
		]);
		expect(wordsOf(elementOf(shown, `aria-label="Chapter ${given}"`), 'li')).toEqual([`A verdict. [${first.roundId}]`]);
	});

	it('L17c-7 (red first): the next worker’s turn says why each is left out', async () => {
		const { engine, first, given, failed, unwritten, gone } = await paused();
		const turn = await feedbackForRerun(engine, getArtifactStore(), first.verification.pwuId, first.roundId);
		const left = ', so its statements are left out: judge from the records.';
		expect(ofChapters(turn!.feedback.text.split('\n'))).toEqual([
			`Chapter ${given}:`, `Chapter ${failed} failed its check${left}`, `Chapter ${unwritten} was not written${left}`, `Chapter ${gone} could not be read${left}`
		]);
	});
});

describe('L17c-7 (D79) — the escalation package on the sponsor’s page', () => {
	it('L17c-7 (red first): shows each unit’s ID beside its title and the worker’s word on another unit’s fault, and the choice of an earlier unit names its ID', async () => {
		const r = await rejectedRound(presentation);
		const { first: { roundId, source, verification } } = r;
		const why = 'It reads a file alone.';
		await r.part(STAGE_PART.CHAPTER, r.first, { statements: [{ text: 'A verdict.', cites: [roundId] }] });
		await r.part(STAGE_PART.TACTIC, r.first, { ...TACTIC, faultElsewhere: { unit: source.pwuId, why } });
		await r.part(STAGE_PART.TACTIC, r.first, TACTIC);
		await r.pause(r.first);
		const shown = elementOf(await pageShownTo(r.sponsor, r.undertakingId, { sponsorStop: {} }), 'data-testid="sponsor-escalation"');
		const units = wordsOf(shown, 'li');
		expect(units).toContain(`Source ${source.pwuId} — SATISFIED, SUCCEEDED, SATISFIED`);
		expect(units).toContain(`Verification ${verification.pwuId} — UNDER_ASSURANCE, SUCCEEDED, REJECTED`);
		expect(wordsOf(shown, 'option')).toEqual(['Choose a unit', `Source (${source.pwuId})`]);
		expect(wordsOf(shown, 'dt').filter((term) => term.startsWith('Fault'))).toEqual(['Fault seen in another unit’s work']);
		expect(wordsOf(shown, 'dd')).toContain(`${source.pwuId}: ${why}`);
	});
});

describe('the ways back already taken', () => {
	const takenIn = (record: PersonRecord) => recordedPriorRecoveries(record.events, unitsOf(f.rerun));
	const replaced = () => ({ decisionId: f.sentBack, roundId: f.first.roundId, selectedOption: 'REPLACE_REACHED_WORK' });
	const redone = () => ({ decisionId: f.rerunId, roundId: f.second.roundId, selectedOption: 'RERUN_REJECTED_WORK' });
	const reset = (): Which => ['PwuStateChanged', f.second.verification.pwuId, ({ supportingObjectIds }) => (supportingObjectIds as string[]).includes(f.rerunId)];

	it('are each with its Decision and its round, in the order taken', () => {
		expect(takenIn(f.rerun)).toEqual([replaced(), redone()]);
	});

	it.each<readonly [string, () => RecordEdit, () => unknown[]]>([
		['the unit re-run has not moved back', () => withoutEvent(reset()), () => [replaced()]],
		['the unit re-run moved back under another Decision', () => onPayload(reset(), { supportingObjectIds: [f.stopId] }), () => [replaced()]],
		['the earlier unit is not replaced', () => withoutEvent(['PwuSuperseded', f.first.source.pwuId]), () => [redone()]],
		['the rejected unit is not replaced', () => withoutEvent(['PwuSuperseded', f.first.verification.pwuId]), () => [redone()]],
		['the replacement cites no Decision', () => onPayload(['PwuSuperseded', f.first.source.pwuId], { supersessionDecisionId: undefined }), () => [redone()]],
		['the Decision was proposed and not approved', () => withoutEvent(['DecisionEffective', f.sentBack]), () => [redone()]],
		['the Decision chose something else', () => onPayload(['DecisionEffective', f.rerunId], { selectedOption: 'Abandon this work unit' }), () => [replaced()]]
	])('leave out a Decision where %s', (_, edit, expected) => {
		expect(takenIn(edit()(f.rerun))).toEqual(expected());
	});

	it('are none of an Undertaking whose units no Decision names', () => {
		expect(recordedPriorRecoveries(f.rerun.events, [])).toEqual([]);
	});
});

describe('the sponsor’s recorded Stop', () => {
	const stopIn = (record: PersonRecord, roundId = f.second.roundId, rationale?: string) => stoppedSponsorDecisionOf(hostOf(record).engine, roundId, rationale);
	const effective = (): Which => ['DecisionEffective', f.stopId];
	const words = (record: PersonRecord) => (record.events.findLast(({ eventType }) => eventType === 'DecisionEffective')!.payload as { rationale: string }).rationale;

	it('is the Decision on that round, and the one with those words where they are asked for', () => {
		expect(words(f.stopped)).toMatch(new RegExp('^' + STOP_WORDS));
		expect([stopIn(f.stopped), stopIn(f.stopped, f.second.roundId, words(f.stopped)), stopIn(f.stopped, f.second.roundId, 'Other words.')])
			.toEqual([f.stopId, f.stopId, undefined]);
	});

	it('is the latest of several', () => {
		const later = again(effective(), { aggregateId: 'dec_later' })(f.stopped);
		expect(stopIn(later)).toBe('dec_later');
	});

	it.each<readonly [string, () => RecordEdit]>([
		['only proposed', () => withoutEvent(effective())],
		['another person’s', () => onEvent(effective(), { actor: { actorId: 'local-professional', actorType: 'HUMAN' } })],
		['for something else', () => onPayload(effective(), { selectedOption: 'RERUN_REJECTED_WORK' })]
	])('is none where the Decision is %s', (_, edit) => {
		expect(stopIn(edit()(f.stopped))).toBeUndefined();
	});

	it('is none on another round', () => {
		expect([stopIn(f.stopped, f.first.roundId), stopIn(f.paused), STOP_RUN]).toEqual([undefined, undefined, 'STOP_RUN']);
	});
});

describe('the round’s asks of the Historian, where another program records one while they are read', () => {
	// red first: an ask recorded between the reading of the log and that of its Evidence was listed first, so that the one before it passed for the latest.
	it('are those of one moment, in the order recorded', () => {
		const read = (from: number) => {
			const { engine, looks } = hostOf(f.askedOnce, { record: f.paused, from });
			return { asks: historianAsksOf(engine, f.second.roundId).map(({ record }) => record?.artifactId), looks: looks() };
		};
		const { looks, asks } = read(Infinity);
		expect([asks, read(0).asks], 'CONTROL — before, there is the first ask alone; after, there are both').toEqual([f.asks.slice(0, 1), f.asks]);
		for (let from = 1; from <= looks; from += 1) expect([f.asks.slice(0, 1), f.asks], String(from)).toContainEqual(read(from).asks);
	});
});

describe('the escalation package, where another program records a chapter of the Undertaking while it is read', () => {
	// red first: the chapter was read and its round was not, which stopped the whole page; or it was read after the log, and was listed before the first one.
	it('is read whole, whichever of its readings found the record as it was before', async () => {
		const { chapter: { artifactId }, unwritten: before, paused, undertakingId } = f;
		const read = async (from: number) => {
			const { engine, content, looks } = hostOf(before, { record: paused, from });
			const { narrative } = await sponsorEscalationOf(engine, content as unknown as ArtifactStore, undertakingId, 'A verified source.', unitsOf(before), f.offer);
			return { chapters: narrative.map((chapter) => [chapter.artifactId, chapter.roundId]), looks: looks() };
		};
		const [first, second] = [[f.opening.artifactId, f.first.roundId], [artifactId, f.second.roundId]];
		const { looks, ...asItWas } = await read(Infinity);
		expect(asItWas, 'CONTROL — before, it has the first chapter alone').toEqual({ chapters: [first] });
		expect((await read(0)).chapters, 'CONTROL — after, it has both').toEqual([first, second]);
		for (let from = 1; from <= looks; from += 1) expect([[first], [first, second]], String(from)).toContainEqual((await read(from)).chapters);
	});
});
