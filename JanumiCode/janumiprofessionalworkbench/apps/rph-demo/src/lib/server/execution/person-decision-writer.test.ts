// JAN-EXEC Phase 7 D79 (L17c-7): the sponsor's judgment, written with the performed step in one batch on the Workbench's own engine
// (`person-record.testing.ts`): what is recorded, and what is not when anything it rests on is not as it was reviewed.
import { vi } from 'vitest';

const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});

import { getObject } from '@janumipwb/rph-engine';
import type { ArtifactStore } from '@janumipwb/rph-ports';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as workbench from '../workbench.js';
import { readPersonDecisionRecord, residualRisksOf, writePersonDecisionRecord } from './person-decision-record.js';
import { submitPersonJudgment, type PersonJudgmentSubmission } from './person-decision-writer.js';
import { admittedByHand, eventAt, hostOf, onRow, onState, openPersonStep, recordOf } from './person-record.testing.js';

let step: Awaited<ReturnType<typeof openPersonStep>>;
beforeEach(async () => { step = await openPersonStep(presentation); });
afterEach(() => { vi.restoreAllMocks(); });

const store = () => workbench.getArtifactStore();
/** The content store with its puts counted, and what a case does beside one. */
const counted = (beside: () => void = () => undefined) => {
	const put = vi.fn(async (request: Parameters<ArtifactStore['put']>[0]) => {
		const ref = await store().put(request);
		beside();
		return ref;
	});
	return { put, get: (key: string) => store().get(key) };
};

describe('D79 — a sponsor’s judgment recorded with the step they performed', () => {
	it.each([
		['APPROVAL', 'ACCEPT'],
		['REJECTION', 'REJECT']
	] as const)('records an %s as one batch: the plan, the Decision, its record and the completion', async (decisionType, selectedOption) => {
		const before = step.engine.readAllEvents().length;
		const judged = await step.judge({ decisionType, rationale: ' It holds. ', residualRisks: ' None known. ' });
		const record = await recordOf(step.engine);
		const { planId, stepId, decisionId, artifactId, executionAttemptId } = judged;
		const rationale = 'It holds.\n\nResidual risks\nNone known.';
		const subjects = [step.personId, planId, step.work.artifactId, step.baselineId, step.supporting.artifactId, step.work.evidenceId];
		const versionOf = (id: string) => record.objects.get(id)!.semanticVersion;

		expect(eventAt(record, ['DecisionProposed', decisionId])).toMatchObject({
			actor: step.sponsor.actor,
			payload: { decisionType, selectedOption, rationale, subjectObjectIds: subjects, authority: step.sponsor.actor, consideredEvidenceIds: [step.work.evidenceId] }
		});
		expect(eventAt(record, ['DecisionEffective', decisionId])).toMatchObject({
			payload: { decisionType, selectedOption, rationale, subjectObjectIds: subjects,
				subjectSemanticVersions: { ...Object.fromEntries(subjects.map((id) => [id, versionOf(id)])), [step.personId]: 1, [planId]: 1 } }
		});
		const completion = eventAt(record, ['ExecutionStepSucceeded', planId]).payload as { structuredResult: { personDecision: unknown } };
		expect(completion).toMatchObject({
			executionStepId: stepId, executionAttemptId, outputArtifactIds: [artifactId], proposedEvidenceIds: [], resultingExecutionState: 'SUCCEEDED',
			executionProvenance: { originType: 'HUMAN_DECISION', producingExecutionAttemptId: stepId + '#1', executedBy: step.sponsor.actor }
		});
		const kept = readPersonDecisionRecord(completion.structuredResult.personDecision)!;
		expect(kept).toEqual({
			schemaVersion: 2, undertakingId: step.undertakingId, pwuId: step.personId, planId, stepId, executionAttemptId, attemptKey: stepId + '#1', decisionId,
			candidate: expect.objectContaining({ baselineId: step.baselineId }),
			delivery: { artifactId: step.work.artifactId, semanticVersion: 1, contentHash: step.work.contentHash },
			supportingProducts: [{ artifactId: step.supporting.artifactId, semanticVersion: 1, contentHash: step.supporting.contentHash }]
		});
		const artifact = record.objects.get(artifactId)!.state as { storageKey: string };
		expect(artifact).toMatchObject({ artifactType: 'person-decision-reference', mediaType: 'application/json', producingPwuId: step.personId,
			producingExecutionAttemptId: stepId + '#1', securityClassification: 'unclassified', status: 'recorded' });
		expect(record.content.get(artifact.storageKey)).toBe(writePersonDecisionRecord(kept));
		expect(record.objects.get(step.personId)!.state).toMatchObject({ workLifecycleState: 'EXECUTING', executionState: 'SUCCEEDED', assuranceState: 'UNASSESSED' });
		expect(new Set(record.events.slice(before).map(({ actor }) => actor.actorId))).toEqual(new Set([step.sponsor.actor.actorId]));
	});

	/** The Evidence admitted by now, each with who admitted it and by what. */
	const admissions = async () => {
		const record = await recordOf(step.engine);
		const at = (eventType: string) => record.events.flatMap((event, index) => event.eventType === eventType ? [{ index, event }] : []);
		return { admitted: at('EvidenceAdmitted'), proposed: at('DecisionProposed'), statusOf: (id: string) => (record.objects.get(id)!.state as { status?: string }).status };
	};
	const admissionOf = ({ evidenceId, identityReviewId, pwuId }: typeof step.work) => ({ evidenceId, status: 'ADMISSIBLE',
		admissibilityAssessmentId: identityReviewId, admittedScope: 'commands run by the executing model for work unit ' + pwuId, admittedClaimIds: [] });

	it('L17c-7 (red first): admits the Evidence it considers, by the review of its identity and just before the Decision, and no other', async () => {
		await step.judge();
		const { admitted, proposed, statusOf } = await admissions();
		expect(admitted).toEqual([{ index: proposed[0]!.index - 1, event: expect.objectContaining({
			aggregateId: step.work.evidenceId, actor: step.sponsor.actor, payload: admissionOf(step.work) }) }]);
		expect([statusOf(step.work.evidenceId), statusOf(step.supporting.evidenceId)]).toEqual(['ADMISSIBLE', 'PROPOSED']);
	});

	it('L17c-7: admits none that was admitted before, and none where the Decision considers none', async () => {
		await step.judge({ selectedEvidence: [] });
		expect((await admissions()).admitted).toEqual([]);

		step = await openPersonStep(presentation);
		admittedByHand(step.work.evidenceId, step.work.pwuId, step.work.identityReviewId);
		await step.judge();
		expect((await admissions()).admitted).toEqual([{ index: expect.any(Number), event: expect.objectContaining({
			actor: expect.objectContaining({ actorId: 'local-professional' }), payload: admissionOf(step.work) }) }]);
	});

	it('writes the record’s first form when no other work supports it', async () => {
		const { planId } = await step.judge({ selectedSupportingProducts: [], selectedEvidence: [] });
		const { payload } = eventAt(await recordOf(step.engine), ['ExecutionStepSucceeded', planId]);
		const { personDecision } = (payload as { structuredResult: { personDecision: object } }).structuredResult;
		expect(personDecision).toMatchObject({ schemaVersion: 1 });
		expect(personDecision).not.toHaveProperty('supportingProducts');
	});

	const refused: readonly (readonly [string, () => Partial<PersonJudgmentSubmission>, string])[] = [
		['a blank rationale', () => ({ rationale: ' \n' }), 'Give the rationale and the residual risks.'],
		['blank residual risks', () => ({ residualRisks: '' }), 'Give the rationale and the residual risks.'],
		['Evidence that is not on offer', () => ({ selectedEvidence: [{ evidenceId: step.supporting.evidenceId, semanticVersion: 1 }] }),
			'The selected delivery or supporting materials changed. Reopen the person step.'],
		['another confirmation than the current one', () => ({ confirmationEventId: 'evt_other' }),
			'Confirm the current release candidate for this delivery before recording judgment.']
	];
	it.each(refused)('records nothing for %s', async (_name, change, reason) => {
		const before = step.engine.readAllEvents().length;
		const content = counted();
		expect(await submitPersonJudgment({ ...step.submission, ...change() }, step.act(), content)).toEqual({ ok: false, reason });
		expect(content.put).not.toHaveBeenCalled();
		expect(step.engine.readAllEvents()).toHaveLength(before);
	});

	// red first: all that followed the heading in the rationale was recorded, and read by the sign-off's reviewers, as the sponsor's residual risks.
	const TAKE_THE_LINE_OUT = 'Take the line “Residual risks” out of the rationale: the record keeps the residual risks after a line of that name, so whatever ' +
		'follows it would be read as residual risks.';
	it.each([
		['holds the heading of the residual risks', 'It holds.\n\nResidual risks\nI argue there are none worth a delay.'],
		['ends at that heading', 'It holds.\n\nResidual risks']
	])('L17c-7 (red first): records nothing where the rationale %s', async (_which, rationale) => {
		const before = step.engine.readAllEvents().length;
		const content = counted();
		expect(await submitPersonJudgment({ ...step.submission, rationale }, step.act(), content)).toEqual({ ok: false, reason: TAKE_THE_LINE_OUT });
		expect(content.put).not.toHaveBeenCalled();
		expect(step.engine.readAllEvents()).toHaveLength(before);
	});

	it.each([
		['a rationale that begins with that line', { rationale: 'Residual risks\nAre listed apart.' }],
		['a rationale that names them in a sentence', { rationale: 'It holds.\n\nResidual risks are listed apart.' }],
		['residual risks that hold the heading themselves', { residualRisks: 'One.\n\nResidual risks\nTwo.' }]
	])('L17c-7: records %s, and the risks are read back as they were given', async (_which, change) => {
		const { rationale, residualRisks } = { ...step.submission, ...change };
		const { decisionId } = await step.judge(change);
		const kept = String(getObject(step.engine, decisionId)?.rationale);
		expect([kept, residualRisksOf(kept)]).toEqual([rationale + '\n\nResidual risks\n' + residualRisks, residualRisks]);
	});

	it.each([
		['of a type that promotes no baseline', () => onState(step.personTypeId, { pwuKind: 'REQUIREMENT_DEFINITION' }), 'This step does not use a release candidate judgment.'],
		['whose candidate has another version now', () => onRow(step.baselineId, { semanticVersion: 2 }), 'Confirm the current release candidate for this delivery before recording judgment.']
	])('records nothing on a step %s', async (_name, edit, reason) => {
		const { engine } = hostOf(edit()(await recordOf(step.engine)));
		vi.spyOn(workbench, 'getEngine').mockReturnValue(engine);
		const content = counted();
		expect(await submitPersonJudgment(step.submission, step.act(), content)).toEqual({ ok: false, reason });
		expect(content.put).not.toHaveBeenCalled();
	});

	it('records nothing when the record grew while its content was put', async () => {
		const content = counted(() => {
			expect(step.sponsor.dispatchBatch([{ commandType: 'CreateBaseline', targetAggregateType: 'BASELINE', targetAggregateId: workbench.mintUiId('base'),
				payload: { baselineType: 'RELEASE', itemObjectIds: [step.supporting.artifactId] } }], step.engine.readAllEvents().length).ok).toBe(true);
		});
		const before = step.engine.readAllEvents().length;
		expect(await submitPersonJudgment(step.submission, step.act(), content)).toEqual({ ok: false,
			reason: 'The Decision could not be recorded: something else was recorded meanwhile. The page now shows the record as it is: press again if the button is still there.' });
		expect(step.engine.readAllEvents()).toHaveLength(before + 1);
		expect(content.put).toHaveBeenCalledOnce();
	});

	// red first: the writer took that count itself, among its readings, so what was recorded before them was counted, and not seen.
	it('L17c-7 (red first): records nothing when the record grew after the act counted it, and before the step was read', async () => {
		const begun = step.act();
		expect(step.sponsor.dispatchBatch([{ commandType: 'CreateBaseline', targetAggregateType: 'BASELINE', targetAggregateId: workbench.mintUiId('base'),
			payload: { baselineType: 'RELEASE', itemObjectIds: [step.supporting.artifactId] } }], begun.expectedEventCount).ok).toBe(true);
		const before = step.engine.readAllEvents().length;
		expect(await submitPersonJudgment(step.submission, begun, counted())).toEqual({ ok: false,
			reason: 'The Decision could not be recorded: something else was recorded meanwhile. The page now shows the record as it is: press again if the button is still there.' });
		expect(step.engine.readAllEvents()).toHaveLength(before);
	});
});
