// JAN-EXEC Phase 7 D79 (L17c-7, amended 2026-12-24): what the reviewers of Baseline Acceptance read beside the delivery. Every case is one record that the
// Workbench's own acts made (`person-record.testing.ts`), read as it is or with one fact told otherwise.
import { vi } from 'vitest';

const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});

import { beforeAll, describe, expect, it } from 'vitest';
import { listAssessments } from '@janumipwb/rph-engine';
import { DEMO_POLICY_ID } from '../assurance/demo-policy.js';
import { declaredAcceptanceReading } from '../assurance/reasoning-review-validator.js';
import { declaredPolicyReviewInput } from '../assurance/review-input.js';
import { getArtifactStore } from '../workbench.js';
import { acceptanceRecord } from './person-acceptance-record.js';
import { readPersonBaselineApproval, type PersonBaselineApproval } from './person-baseline-approval.js';
import { withResidualRisks } from './person-decision-record.js';
import {
	allOf, assessed, hostOf, moved, onPayload, onState, openPersonStep, recordOf, withObject, withoutEvent, type PersonRecord, type RecordEdit
} from './person-record.testing.js';

type Opened = Awaited<ReturnType<typeof openPersonStep>>;
let step: Opened;
let approval: PersonBaselineApproval;
let accepted: string;
/** Each of the four things the reviewers may be shown an assessment of, one after the other, and one of other work. */
let covering: ReturnType<typeof assessed>[];
let beside: ReturnType<typeof assessed>;
let record: PersonRecord;
beforeAll(async () => {
	step = await openPersonStep(presentation, {
		beforeTheWork: async () => ({ ran: { command: ['node', '--test', 'a test.js'], exitCode: 1, timedOut: false } })
	});
	const { engine, personId, undertakingId, sponsor, work, supporting, baselineId } = step;
	accepted = listAssessments(engine, { kind: 'WORKSPACE' }).find(({ state }) => (state.subjectObjectIds as string[]).includes(work.pwuId))!.id;
	await step.judge();
	approval = (await readPersonBaselineApproval(engine, getArtifactStore(), undertakingId, personId, sponsor.actor))!;
	covering = [personId, work.pwuId, work.artifactId, baselineId].map((id) => assessed(engine, [id]));
	beside = assessed(engine, [supporting.pwuId]);
	record = await recordOf(engine);
});

const shown = (edit: RecordEdit = (now) => now) => acceptanceRecord(hostOf(edit(record)).engine, approval);
/** The delivery's own acceptance, as the reviewers are shown it: the fixture's demonstration policy, with no finding. */
const acceptance = () => ({ id: accepted, policy: DEMO_POLICY_ID, state: 'SATISFIED', subjects: { [step.work.pwuId]: 1 }, findings: [] });

/** The four assessments made after it, as the reviewers are shown them. */
const latestFirst = () => [...covering].reverse();

/** The evidence the Decision considered, as the reviewers are shown it: by its type and how it now stands. */
const considered = (status: string) => ({ ['OBSERVATION, ' + status]: [step.work.evidenceId] });
/** The same piece at the record's end: its unit's own recorded scope, and the command as the form words it. */
const itsCommand = () => ({
	evidence: step.work.evidenceId, scope: 'commands run by the executing model for work unit ' + step.work.pwuId,
	command: '["node","--test","a test.js"]', ended: 'exit 1'
});

describe('D79 — the acceptance record the reviewers read beside the delivery', () => {
	it('L17c-7 (red first): it holds the candidate, the delivery, the sponsor’s Decision with its residual risks, and each assessment of them with its findings', () => {
		const { personId, baselineId, work, supporting, sponsor } = step;
		expect(shown()).toEqual({
			step: personId,
			candidate: {
				id: baselineId, version: 1, type: 'RELEASE', status: 'CANDIDATE', purpose: 'Baseline of 1 item(s)', scope: 'undertaking',
				items: [{ objectId: work.artifactId, semanticVersion: 1 }], namedAssessments: []
			},
			delivery: { artifactId: work.artifactId, semanticVersion: 1, contentHash: work.contentHash, producedBy: work.pwuId },
			decision: {
				id: approval.record.decisionId, type: 'APPROVAL', status: 'EFFECTIVE', authority: { actorType: 'HUMAN', actorId: sponsor.actor.actorId },
				residualRisks: 'Only the fixture was judged.'
			},
			assessments: [...latestFirst(), acceptance()],
			consideredEvidence: considered('ADMISSIBLE'),
			consideredWork: [{ artifactId: supporting.artifactId, semanticVersion: 1, unit: 'Investigation', unitState: 'EXECUTING' }],
			assessmentsOfEarlierWork: [],
			restOfResidualRisks: '',
			consideredCommands: [itsCommand()]
		});
	});

	it('L17c-7: a Decision that considered no other work, and one recorded before a Decision named any, are shown with none', () => {
		const { schemaVersion: _second, supportingProducts: _named, ...common } = approval.record as Extract<PersonBaselineApproval['record'], { schemaVersion: 2 }>;
		for (const record of [{ ...common, schemaVersion: 2, supportingProducts: [] }, { ...common, schemaVersion: 1 }] as const)
			expect(acceptanceRecord(step.engine, { ...approval, record }).consideredWork).toEqual([]);
	});

	/** The record as a reviewer is shown it beside a delivery of the length a recorded run's had, and whether it was cut. */
	const asReviewed = (whole: ReturnType<typeof acceptanceRecord>) => {
		const answer = JSON.stringify(whole);
		const { content } = declaredPolicyReviewInput({
			policy: { policyId: 'pol_x', name: 'X', purpose: 'Judge it.' }, criteria: [], instruction: 'Judge it.', instructionIs: 'UNIT_PURPOSE',
			workProducts: [{ unit: 'Delivery', answer: 'd'.repeat(23_157) }, { unit: 'Baseline Acceptance', answer }], commands: [], files: [], sequence: []
		});
		const [delivery = '', shownRecord = ''] = (JSON.parse(content) as { workProducts: { workProduct: string }[] }).workProducts.map(({ workProduct }) => workProduct);
		expect(shownRecord.length, 'arrangement: the record is cut').toBeLessThan(answer.length);
		return { answer, content, delivery, shownRecord };
	};

	// red first: the commands stood before the assessments, and a cut from the record's end took every one of these.
	it('L17c-7 (red first): a record longer than its share loses its commands first, and the delivery keeps at least half of the room', () => {
		const many = Array.from({ length: 60 }, () => step.work.evidenceId);
		const { answer, content, delivery, shownRecord } =
			asReviewed(acceptanceRecord(step.engine, { ...approval, decision: { ...approval.decision, consideredEvidenceIds: many } }));
		const upToTheCommands = answer.slice(0, answer.indexOf('"consideredCommands":'));
		expect(shownRecord.startsWith(upToTheCommands), 'each assessment, the residual risks and the status of each piece of evidence are shown').toBe(true);
		expect(delivery.length).toBeGreaterThan(content.length * 0.45);
	});

	/** The approval with these residual risks in place of the fixture's. */
	const accepting = (risks: string): PersonBaselineApproval =>
		({ ...approval, decision: { ...approval.decision, rationale: withResidualRisks('It is good.', risks) } });

	// red first: the risks stood with the Decision, before the assessments, so a long text there took assessments from the reviewers.
	it('L17c-7 (red first): residual risks longer than the record’s share lose their own end, and no assessment', () => {
		const { answer, shownRecord } = asReviewed(acceptanceRecord(step.engine, accepting('One more risk. '.repeat(2_000))));
		const upToTheRest = answer.slice(0, answer.indexOf('"restOfResidualRisks":'));
		for (const { id } of [acceptance(), ...covering]) expect(upToTheRest).toContain(id);
		expect(upToTheRest).toContain('"residualRisks":"One more risk. One more risk.');
		expect(shownRecord.startsWith(upToTheRest + '"restOfResidualRisks":"')).toBe(true);
	});

	it('L17c-7: a text of up to 1,000 characters of risks stands whole with the Decision, and a longer one goes on in the rest, at a whole character', () => {
		const risks = (text: string) => {
			const { decision, restOfResidualRisks } = acceptanceRecord(step.engine, accepting(text));
			return [decision.residualRisks, restOfResidualRisks];
		};
		const full = '🜂'.repeat(1_000);
		expect(risks(full)).toEqual([full, '']);
		expect(risks(full + '🜄 and more')).toEqual([full, '🜄 and more']);
	});

	// red first: the risks stood after every list, so the lists of a long run cut away one sentence of them, which a CRITICAL criterion asks about.
	it('L17c-7 (red first): one sentence of residual risks is shown whatever the length of the lists after it, and so is each standing assessment', () => {
		const birth = ['AssuranceAssessmentRequested', accepted] as const;
		const many = Array.from({ length: 30 }, (_, at) => withObject('asm_' + String(at).padStart(26, 'Y'), birth));
		const { engine } = hostOf(allOf(...many, moved(['ArtifactRecorded', step.work.artifactId], 'after', ['AssuranceAssessmentCompleted', accepted]))(record));
		const consideredEvidenceIds = Array.from({ length: 60 }, () => step.work.evidenceId);
		const whole = acceptanceRecord(engine, { ...approval, decision: { ...approval.decision, consideredEvidenceIds } });
		expect(whole.assessmentsOfEarlierWork, 'arrangement: the assessments of earlier work').toHaveLength(31);
		const { shownRecord } = asReviewed(whole);
		expect(shownRecord).toContain('"residualRisks":"Only the fixture was judged."');
		expect(shownRecord).toContain(JSON.stringify(whole.assessments));
		expect(shownRecord).toContain(JSON.stringify(whole.consideredEvidence));
	});

	// red first: they stood in the order they concluded, so a list longer than the room lost the latest, and showed the verdicts it had replaced.
	it('L17c-7 (red first): of a list of assessments longer than the room, the oldest are lost and the latest shown', () => {
		const long = 'x'.repeat(4_000);
		const { engine } = hostOf(allOf(...covering.map(({ id }) => onState(id, { subjectSemanticVersions: { [long]: 1 } })))(record));
		const { shownRecord } = asReviewed(acceptanceRecord(engine, approval));
		const seen = [acceptance(), ...covering].map(({ id }) => id).filter((id) => shownRecord.includes(id));
		expect(seen, 'arrangement: some are lost').not.toHaveLength(covering.length + 1);
		expect(seen).toEqual(covering.slice(-seen.length).map(({ id }) => id));
	});

	it('L17c-7: an assessment of other work is not in it', () => {
		expect(JSON.stringify(shown())).not.toContain(beside.id);
	});

	/** The delivery recorded only after this assessment concluded. */
	const redoneAfter = (id: string): RecordEdit => moved(['ArtifactRecorded', step.work.artifactId], 'after', ['AssuranceAssessmentCompleted', id]);
	it('L17c-7 (red first): an assessment made before the delivery was recorded stands apart, as of work since redone, with its finding still open', () => {
		expect(shown(redoneAfter(accepted))).toMatchObject({ assessments: latestFirst(), assessmentsOfEarlierWork: [acceptance()] });
		const [first, second, third, fourth] = covering;
		expect(shown(redoneAfter(second!.id))).toMatchObject({ assessments: [fourth, third], assessmentsOfEarlierWork: [second, first, acceptance()] });
	});

	// red first: the reviewers were told that a later assessment of the same policy replaces an earlier one, and could not tell the Historian's from a review's.
	it('L17c-7 (red first): an assessment that the Historian made is marked as the Historian’s, in either list, by the id the kernel leaves it out by', () => {
		const [first, second, third, fourth] = covering;
		const byTheHistorian = (id: string): RecordEdit => onPayload(['AssuranceAssessmentCompleted', id], { validatorId: 'historian.historical-consistency' });
		const twoOfThem = allOf(byTheHistorian(third!.id), byTheHistorian(accepted));
		const [itsThird, itsAcceptance] = [{ ...third, madeBy: 'HISTORIAN' }, { ...acceptance(), madeBy: 'HISTORIAN' }];
		expect(shown(twoOfThem).assessments).toEqual([fourth, itsThird, second, first, itsAcceptance]);
		expect(shown(allOf(twoOfThem, redoneAfter(accepted))).assessmentsOfEarlierWork).toEqual([itsAcceptance]);
	});

	/** An assessment opened before the delivery was recorded; it concluded, or not, where it did. */
	const openedBeforeTheWork = (id: string): RecordEdit => moved(['AssuranceAssessmentRequested', id], 'before', ['ArtifactRecorded', step.work.artifactId]);
	/** An assessment that has not concluded yet, as the reviewers are shown it. */
	const leftOpen = (id: string): RecordEdit => allOf(withoutEvent(['AssuranceAssessmentCompleted', id]), onState(id, { assessmentState: 'ASSESSING' }));
	const open = (one: ReturnType<typeof assessed>) => ({ ...one, state: 'ASSESSING' });

	// red first: it was listed as a judgement of work since redone, because it was opened before the delivery was recorded.
	it('L17c-7 (red first): an assessment opened before the delivery was recorded, and concluded after it, is one of the delivery', () => {
		expect(shown(openedBeforeTheWork(accepted))).toEqual(shown());
	});

	it('L17c-7 (red first): those still open stand first, in the order they were opened, and then the latest concluded first', () => {
		const [first, second, third, fourth] = covering;
		const concludedLast = moved(['AssuranceAssessmentCompleted', first!.id], 'after', ['AssuranceAssessmentCompleted', fourth!.id]);
		expect(shown(concludedLast)).toMatchObject({ assessments: [first, fourth, third, second, acceptance()], assessmentsOfEarlierWork: [] });
		const twoOpen = allOf(leftOpen(third!.id), leftOpen(first!.id));
		expect(shown(twoOpen)).toMatchObject({ assessments: [open(first!), open(third!), fourth, second, acceptance()], assessmentsOfEarlierWork: [] });
	});

	// red first: one of the step itself, opened before the work, was listed as a judgement of the delivery's earlier work.
	it('L17c-7 (red first): an assessment that is still open judged no earlier work, however early it was opened', () => {
		const [first, second, third, fourth] = covering;
		expect(shown(allOf(openedBeforeTheWork(first!.id), leftOpen(first!.id))))
			.toMatchObject({ assessments: [open(first!), fourth, third, second, acceptance()], assessmentsOfEarlierWork: [] });
	});

	it('L17c-7: an assessment the kernel ended for want of an independent reviewer stands where it ended, not among the open ones', () => {
		const { engine, work, personId } = step;
		const { assessments: before } = acceptanceRecord(engine, approval);
		const ended = assessed(engine, [work.pwuId], 'DIFFERENT_AGENT');
		const after = assessed(engine, [personId]);
		expect(acceptanceRecord(engine, approval).assessments).toEqual([after, ended, ...before]);
	});

	// The words themselves are held in declared-policy-review.test.ts; here, that they are true of the record.
	it('L17c-7 (red first): the parts stand in the order the reviewers are told, and each part named to them by its own name is one of the record', () => {
		const parts = Object.keys(shown());
		expect(parts).toEqual(['step', 'candidate', 'delivery', 'decision', 'assessments', 'consideredEvidence', 'consideredWork', 'assessmentsOfEarlierWork',
			'restOfResidualRisks', 'consideredCommands']);
		expect(Object.keys(shown().decision).at(-1)).toBe('residualRisks');
		const named = [...declaredAcceptanceReading('Delivery').matchAll(/"(\w+)"/g)].map(([, name]) => name);
		expect(named.filter((name) => !['Delivery', 'commands', 'files', 'sequence', 'madeBy', 'HISTORIAN'].includes(name!))).toEqual(parts.slice(-3));
	});

	it('L17c-7: evidence no longer valid, and a candidate that has moved on, are shown as they now are', () => {
		const { work, baselineId } = step;
		expect(shown(onState(work.evidenceId, { status: 'INVALIDATED' })).consideredEvidence).toEqual(considered('INVALIDATED'));
		expect(shown(onState(baselineId, { status: 'UNDER_REVIEW' })).candidate).toMatchObject({ id: baselineId, status: 'UNDER_REVIEW' });
	});

	it('L17c-7: evidence whose record names no command is shown with its scope alone', () => {
		const { evidenceId, storageKey } = step.work;
		const { consideredEvidence, consideredCommands } = shown(onState(evidenceId, { contentReference: { storageKey } }));
		expect(consideredEvidence).toEqual(considered('ADMISSIBLE'));
		expect(consideredCommands).toEqual([{ evidence: evidenceId, scope: itsCommand().scope }]);
	});
});
