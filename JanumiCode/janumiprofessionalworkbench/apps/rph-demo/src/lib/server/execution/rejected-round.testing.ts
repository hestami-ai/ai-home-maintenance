// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — A UNIT ITS DECLARED REVIEWS REJECTED, RECORDED BY THE WORKBENCH'S OWN ACTS: what the tests of the sponsor's pause
// share. No model and no program runs: the work, the reviews' answers and the assurance stage's parts are the fixture's, and the ways back and Stop are the
// page's own actions under the sponsor's admitted session.
// ⚠ THE CALLER sets RPH_DEMO_MODE and the sponsor's session digest before this module loads, as for `person-record.testing.ts`.
import { driveAssessmentToAssessing, listPwus } from '@janumipwb/rph-engine';
import { expect } from 'vitest';
import { actions as undertakings } from '../../../routes/undertakings/+page.server.js';
import { actions, load } from '../../../routes/undertakings/[id]/+page.server.js';
import { recordStagePart, STAGE_PART, type StagePart, type StagePartToRecord } from '../assurance/assurance-stage-records.js';
import { HISTORIAN_POLICY_ID, KNOWN_FAILURE_RECURRENCE } from '../assurance/assurance-stage-roles.js';
import { governingDeclaredPolicies, planDeclaredSignoff } from '../assurance/declared-policy-signoff.js';
import { actingActor } from '../identity.js';
import { runMultiParty, stageRecordDepsOf, type Step } from '../stage-deps.js';
import { admitSponsorSession, getEngine, mintUiId, resetEngine, uiSession, type SponsorAdmission } from '../workbench.js';
import { chg } from './begin-execute-steps.js';
import { actionEvent } from './begin-execute.testing.js';
import { performed, recorded, RISK } from './person-record.testing.js';

/** The two declared policies that reject the fixture's Verification. */
export const REJECTING = ['pol_requirement_coverage', 'pol_intent_preservation'] as const;
export type SponsorAct = 'rerunRejectedWork' | 'sendWorkBack' | 'stopSponsorRecovery';

/** The unit's sign-off by its declared reviews, each answering its policy's first criterion NOT_MET: the round's rejecting verdicts, the first its ID. */
function rejectedAtItsSignoff(pwuId: string): readonly string[] {
	const engine = getEngine();
	const operator = actingActor(uiSession());
	const answers = new Map(governingDeclaredPolicies(engine, pwuId).policies.map(({ policyId, criteria }) => [policyId, {
		policyId, validatorId: 'fixture.declared-policy', recommendation: 'REJECTED' as const, residualUncertainty: [], limitations: [],
		evaluator: { actorType: 'AGENT' as const, agentId: 'fixture-reviewer', modelId: 'fixture-model', providerId: 'fixture' },
		criteria: criteria.map(({ id }, at) => ({ criterionId: id, mandatory: false, ...(at === 0 ? { outcome: 'NOT_MET' as const, rationale: policyId + ' is not met.' }
			: { outcome: 'MET' as const, rationale: 'Met.' }) })),
		observations: [{ code: criteria[0]!.id, severity: 'BLOCKING' as const, statement: policyId + ' blocks.', open: true }]
	}]));
	expect([...answers.keys()], 'arrangement: the two declared policies govern the unit').toEqual([...REJECTING]);
	const review = planDeclaredSignoff({
		engine, pwuId, subjectSemanticVersion: 1, operator, producer: operator, answers, admitStipulatedAnswers: engine.admitStipulatedAnswers, mintId: mintUiId
	});
	expect(runMultiParty(review.steps as readonly Step[], [
		chg(pwuId, 'EXECUTING', 'EVIDENCE_PENDING', 'SUCCEEDED', 'EVIDENCE_REQUIRED', 'PRESERVED'),
		chg(pwuId, 'EVIDENCE_PENDING', 'UNDER_ASSURANCE', 'SUCCEEDED', 'READY_FOR_ASSESSMENT', 'PRESERVED'),
		chg(pwuId, 'UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SUCCEEDED', 'ASSESSING', 'PRESERVED', review.assessmentIds),
		chg(pwuId, 'UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SUCCEEDED', 'REJECTED', 'PRESERVED', [...review.assessmentIds, ...review.blockingObservationIds])
	]), 'arrangement: the reviews rejected the unit').toBeNull();
	return review.assessmentIds;
}

/**
 * An Undertaking whose Verification, a model's work over an accepted Source, its declared reviews rejected; Notes is a unit neither used. `part` records a
 * stage part on the round. Of a round whose stage ran, the sponsor decides the way back where `pause` leaves two asks of the Historian that did not run, or
 * `recurs` a known failure's recurrence and no step-back; a person chooses it where the Historian `concludes` without one. `act` is the page's action and
 * `shown` its data, for the sponsor or another session, on this Undertaking's page or another's. After a send-back, `redo` performs and accepts Source's
 * successor, performs Verification's, and has it rejected: the next round.
 */
export async function rejectedRound(presentation: string) {
	resetEngine('empty');
	const [pwaId, rootType, sourceType, verificationType, notesType] = ['pwa', 'pwut', 'pwut', 'pwut', 'pwut'].map(mintUiId) as [string, string, string, string, string];
	const define = (pwuTypeId: string, name: string, state: Readonly<Record<string, unknown>>): Step => ['DefinePwuType', 'PWU_TYPE', pwuTypeId, {
		pwuTypeId, pwaId, name, purpose: 'Do the ' + name + '.', pwuKind: 'REQUIREMENT_DEFINITION', isRoot: false, permittedChildTypeIds: [], requiredInputs: [], requiredOutputs: [],
		requiredAssurancePolicyIds: [], ...state
	}];
	const model = { workDischarge: 'MODEL', promptTemplate: { templateText: 'Write the {subject}.', templateVersion: 1, declaredPlaceholders: ['subject'], status: 'ACTIVE' } };
	recorded('the PWA is published', [
		['CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { pwaId, name: 'Fixture', description: 'A source and its verification.', domain: 'software', version: '0.1.0' }],
		define(sourceType, 'Source', { ...model, requiredOutputs: ['source'] }),
		define(verificationType, 'Verification', { ...model, requiredInputs: ['source'], requiredAssurancePolicyIds: [...REJECTING] }),
		define(notesType, 'Notes', model),
		define(rootType, 'Product', { pwuKind: 'PRODUCT_REALIZATION', workDischarge: 'HUMAN', isRoot: true, permittedChildTypeIds: [sourceType, verificationType, notesType] }),
		['SubmitPwaForReview', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['ValidatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['PublishPwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { rootPwuTypeId: rootType }]
	]);
	const { created: undertakingId = '' } = await undertakings.create(actionEvent('create', { name: 'Fixture Undertaking', pwaId, ...RISK }) as never) as { created?: string };
	const engine = getEngine();
	/** The current unit of a type: after a send-back, the successor. */
	const current = (typeId: string) => listPwus(engine, undertakingId).find(({ state }) => state.pwuTypeId === typeId && state.workLifecycleState !== 'SUPERSEDED')!.id;
	const accepted = async (typeId: string, bytes: string) => {
		const work = await performed(current(typeId), typeId, bytes);
		for (const act of ['recordAssurance', 'markSatisfied'] as const)
			expect(await actions[act](actionEvent(act, { pwuId: work.pwuId }) as never), 'arrangement: ' + act).toMatchObject({ advanced: expect.any(String) });
		return work;
	};
	/** Source performed and accepted, then Verification performed and rejected: a round, with what it stands on. */
	const redo = async (n: number) => {
		const source = await accepted(sourceType, 'Source, version ' + n + '.');
		const verification = await performed(current(verificationType), verificationType, 'Verification, version ' + n + '.');
		const verdicts = rejectedAtItsSignoff(verification.pwuId);
		return { source, verification, verdicts, roundId: verdicts[0]! };
	};
	const notes = await performed(current(notesType), notesType, 'Notes.');
	const first = await redo(1);

	const part = async (kind: StagePart, { roundId, verification }: Pick<typeof first, 'roundId' | 'verification'>, value: unknown, change: Partial<StagePartToRecord> = {}) => {
		const done = await recordStagePart(stageRecordDepsOf(), {
			part: kind, roundId, undertakingId, unitId: verification.pwuId, bytes: JSON.stringify(value), status: 'recorded', limitations: [],
			producedBy: { actorId: 'model:fixture', actorType: 'AGENT', displayName: 'Fixture' }, ...change
		});
		if ('refusedBecause' in done) throw new Error('arrangement: the ' + kind + ' was refused: ' + done.refusedBecause);
		return done;
	};
	const pause = async (round: typeof first) => {
		for (let ask = 1; ask <= 2; ask += 1) await part(STAGE_PART.HISTORIAN, round, { ask }, { status: 'not-run' });
	};
	/** The Historian's own assessment of the round, concluded, with the finding it makes, if any. */
	const concludes = async (round: Pick<typeof first, 'roundId' | 'verification'>, finding?: { readonly id: string; readonly findingCode: string }) => {
		const { version, criteria } = engine.loadObject(HISTORIAN_POLICY_ID)!.state as { readonly version: string; readonly criteria: readonly { readonly id: string }[] };
		const assessmentId = mintUiId('assess');
		const subject = { subjectObjectIds: [round.verification.pwuId], subjectSemanticVersions: { [round.verification.pwuId]: 1 } };
		const evaluator = { actorId: 'fixture-historian', actorType: 'AGENT' as const, displayName: 'Fixture Historian' };
		const found = finding === undefined ? [] : [{ findingCode: finding.findingCode, severity: 'INFORMATIONAL', statement: 'The same failure came back.' }];
		const opened: Step[] = [];
		driveAssessmentToAssessing((...step) => { opened.push(step as Step); }, {
			assessmentId, assurancePolicyId: HISTORIAN_POLICY_ID, policyVersion: version, ...subject, claimIds: [], evaluator
		});
		recorded('the Historian’s assessment', [
			...opened,
			...criteria.map(({ id }): Step => ['RecordCriterionResult', 'ASSURANCE_ASSESSMENT', assessmentId, { criterionId: id, result: 'MET' }]),
			...found.map((said): Step => ['RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', finding!.id, { assessmentId, observationType: 'FINDING', ...said }]),
			['CompleteAssuranceAssessment', 'ASSURANCE_ASSESSMENT', assessmentId, { validatorResult: {
				validatorId: 'fixture.historian', validatorVersion: '1', policyId: HISTORIAN_POLICY_ID, policyVersion: version, assessmentId, ...subject, claimResults: [],
				evidenceConsideredIds: [], evidenceRejected: [], observations: found.map((said) => ({ ...said, subjectObjectIds: subject.subjectObjectIds })),
				dispositionRecommendation: 'SATISFIED', recommendedControlActions: [], residualUncertainty: [], limitations: [], executionProvenance: { evaluator }
			} }]
		]);
		await part(STAGE_PART.HISTORIAN, round, { assessmentId }, { assessmentId });
	};
	/** The Historian finds a known failure again, which asks for a step-back, and the round records none: the recurrence's ID. */
	const recurs = async (round: Pick<typeof first, 'roundId' | 'verification'>) => {
		const id = mintUiId('obs');
		await concludes(round, { id, findingCode: KNOWN_FAILURE_RECURRENCE });
		return id;
	};
	const admission = admitSponsorSession(presentation);
	if (!admission.ok) throw new Error('arrangement: the sponsor’s session was not admitted');
	const act = async (action: SponsorAct, fields: Readonly<Record<string, string>>, { page = undertakingId, sponsorSession = admission as SponsorAdmission } = {}) =>
		await actions[action]({ ...actionEvent(action, fields), params: { id: page }, locals: { sponsorSession } } as never) as
			{ readonly advanced?: string; readonly sponsorStop?: { readonly decisionId: string }; readonly status?: number; readonly data?: { readonly error?: string } };
	const shown = async (sponsorSession: SponsorAdmission = admission) =>
		await load({ params: { id: undertakingId }, locals: { sponsorSession } } as never) as {
			readonly sponsorEscalationByPwu?: Readonly<Record<string, unknown>>; readonly sponsorDecidesByPwu?: Readonly<Record<string, { readonly said: string }>> };
	return { engine, undertakingId, pwaId, notes, first, redo, part, pause, concludes, recurs, act, shown, sponsor: admission.session };
}
