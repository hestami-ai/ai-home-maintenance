/**
 * What an archive must prove before the run report credits a person’s step, and what the report says where the archive proves less (JAN-EXEC Phase 7,
 * package L17c-7, design D79 as amended 2026-12-25). The archive is one that the Workbench’s own pages recorded, from the delivery to the sponsor’s Mark
 * Satisfied: each case tells one recorded fact of it otherwise.
 */
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, truncateSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { HISTORIAN_VALIDATOR_ID } from '@janumipwb/rph-application';
import { EVENTS } from '@janumipwb/rph-contracts';
import { createSqliteDriver, SCHEMA_SQL } from '@janumipwb/rph-persistence';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { confirmedNativePersonBaselineVerifier, nativePersonBaselineVerifier, qualifyPersonDecision, type VerifyPersonCandidate }
	from '../scripts/phase7/person-decision-reader.js';
import type { PersonDecisionRecord } from '../apps/rph-demo/src/lib/server/execution/person-decision-record.js';
import { buildRunReport, renderMarkdown, type LaneRows, type RunReport, type StoredEvent, type StoreRows } from '../scripts/phase7/run-report-core.js';
import { added, allOf, eventAt, moved, onEvent, onPayload, onState, stateOf, withObject, withoutEvent, withoutObject, type RowsEdit, type Which }
	from './phase7-archive-edits.js';
import { putObjects } from './phase7-archived-rows.js';

type Fields = Readonly<Record<string, unknown>>;

// ── THE RECORD ──
// The pages read their modules by the app’s own name for them, `$lib`, which this project of tests does not know: each is told here where it is.
const APP = fileURLToPath(new URL('../apps/rph-demo/src/', import.meta.url));
const ofApp = (path: string): Promise<unknown> => import(APP + path + '.ts');
const READ_BY_NAME = ['routes/undertakings/+page.server', 'routes/undertakings/[id]/+page.server', 'routes/decisions/+page.server', 'lib/server/authoring-turn',
	'lib/server/agent/system-prompt'];
for (const file of READ_BY_NAME)
	for (const [, path = ''] of readFileSync(APP + file + '.ts', 'utf8').matchAll(/from '\$lib\/([^']+)'/g))
		// The reviewer’s module is told below, and once: of two answers for one module, the one that vitest happens to look up last counts.
		if (path !== 'server/assurance/index') vi.doMock('$lib/' + path, () => ofApp('lib/' + path.replace(/\.js$/, '')));

/** The declared reviewer’s program, answered for: it finds every criterion met, or gives no answer while it is silent, and nothing is started. */
const program = { silent: false };
const print = async (prompt: string) => {
	if (program.silent) throw new Error('The program gave no answer.');
	return JSON.stringify({ recommendation: 'SATISFIED', residualUncertainty: [], findings:
		[...prompt.matchAll(/^- ([A-Za-z0-9_-]+): .* \[if unmet: [A-Z]+\]$/gm)].map(([, criterionId]) => ({ criterionId, failed: false, statement: 'met' })) });
};
vi.doMock('$lib/server/assurance/index', async () => {
	const actual = await ofApp('lib/server/assurance/index') as { createDeclaredPolicyReviewer(options: Fields): unknown };
	const { TEST_INDICATIONS } = await ofApp('lib/server/assurance/indications.testing') as { TEST_INDICATIONS: unknown };
	return { ...actual, createDeclaredPolicyReviewer: (options: Fields) =>
		actual.createDeclaredPolicyReviewer({ ...options, print, indications: TEST_INDICATIONS }) };
});

interface PersonRecord { readonly events: readonly Fields[]; readonly content: ReadonlyMap<string, string> }
interface Session {
	readonly actor: { readonly actorId: string; readonly executionInstanceId: string };
	dispatchBatch(commands: readonly Fields[], expectedEventCount: number): { readonly ok: boolean };
}
interface Produced { readonly pwuId: string; readonly planId: string; readonly artifactId: string; readonly evidenceId: string; readonly identityReviewId: string }
interface PersonStep {
	readonly engine: { readAllEvents(): readonly unknown[]; loadObject(id: string): { readonly revision: number; readonly state: unknown } | undefined };
	readonly sponsor: Session;
	readonly undertakingId: string;
	readonly personId: string;
	readonly personTypeId: string;
	readonly baselineId: string;
	readonly work: Produced;
	readonly supporting: Produced;
	judge(change?: Fields): Promise<{ readonly planId: string; readonly decisionId: string; readonly artifactId: string }>;
}
interface Recorder {
	openPersonStep(presentation: string): Promise<PersonStep>;
	recordOf(engine: PersonStep['engine']): Promise<PersonRecord>;
	archiveOf(record: PersonRecord): StoreRows;
	admittedByHand(evidenceId: string, pwuId: string, admissibilityAssessmentId: string): void;
	recorded(what: string, steps: readonly (readonly [commandType: string, aggregateType: string, aggregateId: string, payload: Fields])[]): void;
}
type Action = (event: unknown) => Promise<unknown>;

/**
 * One Undertaking from its delivery to the sponsor’s Mark Satisfied, and the archive again once the sponsor has withdrawn their approval; two more, whose
 * sponsor judged the delivery alone, beside no evidence and no other work; one where the Workbench’s user had admitted the evidence before, and did what
 * the pages offer them on that step between the sponsor’s Decision and their sign-off; and four whose review gave no answer at first, so that the sponsor
 * asked it again: once, twice, once after its policy was edited, and once after its policy, which had been left no criteria, was given them back.
 */
async function recordedByThePages() {
	const presentation = randomBytes(32).toString('base64url');
	const { noProgramsDirectory } = await ofApp('lib/server/assurance/no-programs.testing') as { noProgramsDirectory(): string };
	for (const [name, value] of Object.entries({
		RPH_DEMO_MODE: 'test', STANDALONE_SPONSOR_SESSION_DIGEST: createHash('sha256').update(presentation, 'utf8').digest('hex'),
		JPWB_ASSURANCE_TOOL: 'agy', JPWB_JUDGE_MODEL: 'fixture-judge-model', PATH: noProgramsDirectory()
	})) vi.stubEnv(name, value);
	try {
		const { openPersonStep, recordOf, archiveOf, admittedByHand, recorded } = await ofApp('lib/server/execution/person-record.testing') as Recorder;
		type Actions = { readonly actions: Readonly<Record<string, Action>> };
		const [{ actions }, decisions] = await Promise.all([ofApp('routes/undertakings/[id]/+page.server'), ofApp('routes/decisions/+page.server')]) as [Actions, Actions];
		const press = async (act: Action | undefined, fields: Readonly<Record<string, string>>, id = '', locals: Fields = {}) => {
			const body = new FormData();
			for (const [name, value] of Object.entries(fields)) body.set(name, value);
			return act!({ request: new Request('http://localhost/', { method: 'POST', body }), params: { id }, locals });
		};
		/** The sponsor’s sign-off. Its review gives no answer as often as there is something to do `meanwhile`: that is done, and the sponsor asks it again. */
		const signOff = async (step: PersonStep, ...meanwhile: readonly ((step: PersonStep) => void)[]) => {
			const again = ['rerunDeclaredReviews', 'declared-reviews-rerun', { rationale: 'The reviewer gave no answer.' }] as const;
			const presses = [['recordAssurance', 'assured', {}] as const, ...meanwhile.map(() => again), ['markSatisfied', 'satisfied', {}] as const];
			for (const [index, [act, advanced, fields]] of presses.entries()) {
				program.silent = index < meanwhile.length;
				const answer = await press(actions[act], { pwuId: step.personId, ...fields }, step.undertakingId, { sponsorSession: { ok: true, session: step.sponsor } });
				expect(answer, `arrangement: ${act}: ${JSON.stringify(answer)}`).toEqual(program.silent ?
					{ status: 400, data: { error: expect.stringContaining(PROMOTION + ' reached INCONCLUSIVE') as unknown } } : { advanced });
				meanwhile[index]?.(step);
			}
		};
		const askedAgain = async (...meanwhile: readonly ((step: PersonStep) => void)[]) => askedAgainAfter(() => undefined, ...meanwhile);
		const askedAgainAfter = async (before: (step: PersonStep) => void, ...meanwhile: readonly ((step: PersonStep) => void)[]) => {
			const step = await openPersonStep(presentation);
			const judged = await step.judge();
			before(step);
			await signOff(step, ...meanwhile);
			return { step, judged, archive: archiveOf(await recordOf(step.engine)) };
		};
		const nothing = () => undefined;
		const criteriaIn = ({ engine }: PersonStep) => (engine.loadObject(PROMOTION)!.state as { readonly criteria: readonly unknown[] }).criteria;
		/** The kernel’s own edit of the policy in place, which leaves it these criteria. */
		const editPolicy = (criteria: readonly unknown[]) =>
			recorded('the policy is edited', [['EditAssurancePolicy', 'ASSURANCE_POLICY', PROMOTION, { policyId: PROMOTION, criteria }]]);
		/** The first two of its criteria. */
		const policyEdited = (step: PersonStep) => editPolicy(criteriaIn(step).slice(0, 2));
		/** None of its criteria before its first review, and all of them before its second. */
		const emptied = async () => {
			let criteria: readonly unknown[] = [];
			return askedAgainAfter((step) => { criteria = criteriaIn(step); editPolicy([]); }, () => editPolicy(criteria));
		};
		const ofTheDeliveryAlone = async (decisionType: 'APPROVAL' | 'REJECTION') => {
			const step = await openPersonStep(presentation);
			const judged = await step.judge({ decisionType, selectedEvidence: [], selectedSupportingProducts: [] });
			if (decisionType === 'APPROVAL') await signOff(step);
			return { ...step, ...judged, archive: archiveOf(await recordOf(step.engine)) };
		};
		const amongOtherActs = async () => {
			const step = await openPersonStep(presentation);
			admittedByHand(step.work.evidenceId, step.work.pwuId, step.work.identityReviewId);
			const judged = await step.judge();
			const about = { selectedOption: 'ACCEPT', rationale: 'It looks good to me too.' };
			const { proposed } = await press(decisions.actions.propose, { ...about, decisionType: 'APPROVAL', subjectObjectIds: step.personId }) as { proposed?: string };
			const revision = String(step.engine.loadObject(proposed ?? '')?.revision);
			expect(await press(decisions.actions.approve, { ...about, id: proposed ?? '', expectedRevision: revision }), 'arrangement: the other approval')
				.toEqual({ approved: proposed });
			expect(await press(actions.completePlan, { planId: judged.planId }, step.undertakingId), 'arrangement: Complete plan').not.toHaveProperty('status');
			await signOff(step);
			return { ...step, ...judged, archive: archiveOf(await recordOf(step.engine)) };
		};
		const step = await openPersonStep(presentation);
		const judged = await step.judge();
		await signOff(step);
		const record = await recordOf(step.engine);
		const archive = archiveOf(record);
		expect(step.sponsor.dispatchBatch([{ commandType: 'RevokeDecision', targetAggregateType: 'DECISION', targetAggregateId: judged.decisionId,
			payload: { revocationRationale: 'The delivery is withdrawn.' } }], step.engine.readAllEvents().length).ok, 'arrangement: the withdrawal').toBe(true);
		const withdrawn = archiveOf(await recordOf(step.engine));
		return { step, judged, archive, envelopes: record.events, content: record.content, withdrawn, among: await amongOtherActs(),
			alone: { APPROVAL: await ofTheDeliveryAlone('APPROVAL'), REJECTION: await ofTheDeliveryAlone('REJECTION') },
			reruns: { once: await askedAgain(nothing), twice: await askedAgain(nothing, nothing), edited: await askedAgain(policyEdited), emptied: await emptied() } };
	} finally {
		vi.unstubAllEnvs();
	}
}

const PROMOTION = 'pol_baseline_promotion';
const ordinary = { actorId: 'local-professional', actorType: 'HUMAN', executionInstanceId: 'jpwb-workbench-session' } as const;
/** The same as a record names a person: without a display name its contract refuses it, whoever it is. */
const anotherPerson = { ...ordinary, displayName: 'Workbench user' };

/**
 * The recorded acts that a credit rests on, each found by its event, with the IDs the pages gave them. Where the sponsor asked the review again, the sign-off
 * rests on the last assessment; `unanswered` is the end of the one before it, and `askedAgain` the last Decision to ask again.
 */
function factsOf({ step, judged, archive, content, withdrawn }: Awaited<ReturnType<typeof recordedByThePages>>) {
	const { undertakingId, personId, personTypeId, baselineId, work, supporting, sponsor: { actor } } = step;
	const { planId, decisionId, artifactId: outputId } = judged;
	const idsOf = (eventType: string, where: (payload: Fields) => boolean) =>
		archive.events.filter((event) => event.eventType === eventType && where(event.payload)).map(({ aggregateId }) => aggregateId);
	const [assessmentId = '', unansweredId = ''] = idsOf('AssuranceAssessmentRequested', ({ assurancePolicyId }) => assurancePolicyId === PROMOTION).reverse();
	const [rerunId = ''] = idsOf('DecisionEffective', ({ selectedOption }) => selectedOption === 'RERUN_DECLARED_REVIEWS').reverse();
	const hop = (newState: string): Which => ['PwuStateChanged', personId, (payload) => payload.newState === newState && payload.assuranceState === 'SATISFIED'];
	return {
		undertakingId, personId, personTypeId, baselineId, planId, decisionId, outputId, work, supporting, archive, content, withdrawn,
		pwaId: archive.objects.find(({ objectType }) => objectType === 'PROFESSIONAL_WORK_ARCHITECTURE')!.id,
		sponsor: { actorId: actor.actorId, actorType: 'HUMAN', executionInstanceId: actor.executionInstanceId } as const,
		deliveryMade: ['ExecutionStepSucceeded', work.planId] as Which,
		deliveryAccepted: ['PwuStateChanged', work.pwuId, (payload) => payload.newState === 'SATISFIED'] as Which,
		identified: ['AssuranceAssessmentCompleted', work.identityReviewId] as Which,
		admitted: ['EvidenceAdmitted', work.evidenceId] as Which,
		otherProductRecorded: ['ArtifactRecorded', supporting.artifactId] as Which,
		created: ['BaselineCreated', baselineId] as Which,
		confirmed: ['BaselineAcceptanceCandidateConfirmed', personId] as Which,
		planned: ['ExecutionPlanProposed', planId] as Which,
		started: ['ExecutionStepStarted', planId] as Which,
		completed: ['ExecutionStepSucceeded', planId] as Which,
		proposed: ['PwuProposed', personId] as Which,
		done: ['PwuStateChanged', personId, (payload) => payload.newState === 'EXECUTING' && payload.executionState === 'SUCCEEDED'] as Which,
		waiting: ['PwuStateChanged', personId, (payload) => payload.newState === 'EVIDENCE_PENDING'] as Which,
		requested: ['AssuranceAssessmentRequested', assessmentId] as Which,
		selected: ['AssuranceEvaluatorSelected', assessmentId] as Which,
		assessing: ['AssuranceAssessmentStarted', assessmentId] as Which,
		assessed: ['AssuranceAssessmentCompleted', assessmentId] as Which,
		unanswered: ['AssuranceAssessmentCompleted', unansweredId] as Which,
		askedAgain: ['DecisionEffective', rerunId] as Which,
		assured: hop('UNDER_ASSURANCE'),
		marked: hop('SATISFIED')
	};
}
type Facts = ReturnType<typeof factsOf>;
let facts: Facts;
let alone: Awaited<ReturnType<typeof recordedByThePages>>['alone'];
let among: Awaited<ReturnType<typeof recordedByThePages>>['among'];
/** The same events as the store keeps them, each with its whole text. */
let envelopes: readonly Fields[];
let reruns: Readonly<Record<'once' | 'twice' | 'edited' | 'emptied', Facts>>;
beforeAll(async () => {
	const recorded = await recordedByThePages();
	facts = factsOf(recorded);
	const { once, twice, edited, emptied } = recorded.reruns;
	reruns = { once: factsOf({ ...recorded, ...once }), twice: factsOf({ ...recorded, ...twice }), edited: factsOf({ ...recorded, ...edited }),
		emptied: factsOf({ ...recorded, ...emptied }) };
	({ alone, among, envelopes } = recorded);
}, 240_000);

/** The sponsor’s step of a record as the reader makes it out of an archive, on the candidate they confirmed unless the caller names one. */
const readOf = ({ archive, completed, undertakingId, personId: pwuId, sponsor }: Facts, rows: StoreRows, verify: VerifyPersonCandidate =
	confirmedNativePersonBaselineVerifier(rows, { sponsor, undertakingId, undertakingSemanticVersion: 1 })) =>
	qualifyPersonDecision(rows, eventAt(archive, completed).eventId!, { undertakingId, pwuId }, sponsor, verify);
const read = (rows: StoreRows, verify?: VerifyPersonCandidate) => readOf(facts, rows, verify);
/** The candidate chosen by the report’s own caller, who needs no confirmation of it: the one the Decision names. */
const chosenByTheCaller = (rows: StoreRows) => {
	const { candidate, delivery } = (eventAt(facts.archive, facts.completed).payload.structuredResult as { personDecision: PersonDecisionRecord }).personDecision;
	return nativePersonBaselineVerifier(rows, { undertakingId: facts.undertakingId, pwuId: facts.personId, baselineId: facts.baselineId, semanticVersion: 1,
		candidateDescriptor: candidate, delivery });
};
const performed = ({ archive, completed, decisionId, outputId, admitted }: Facts = facts) => ({ successEventId: eventAt(archive, completed).eventId,
	decisionId, outputArtifactId: outputId, effectiveEventId: eventAt(archive, ['DecisionEffective', decisionId]).eventId, decisionType: 'APPROVAL',
	admissionEventIds: [eventAt(archive, admitted).eventId] });

type Told = (on: Facts) => RowsEdit;
/** The act recorded once more beside another one, under another ID and by the ordinary session unless told otherwise. */
const again = (act: Which, side: 'before' | 'after', beside: Which, change: Partial<StoredEvent> = {}): RowsEdit => (rows) =>
	added({ ...eventAt(rows, act), eventId: 'evt_again', actor: ordinary, ...change }, side, beside)(rows);

const [CREDITED, SIGNED_OFF_TOO, NOT_CREDITED] = ['credited', 'credited, and signed off', 'not credited'];
type Altered = Readonly<Record<string, RowsEdit>>;
/** What the reader makes of each of these altered archives, by what was altered in it. */
const answers = (altered: Altered, on: Facts = facts) => Object.fromEntries(Object.entries(altered).map(([what, alter]) => {
	const found = readOf(on, alter(on.archive));
	return [what, found === undefined ? NOT_CREDITED : found.baselineSignoffVerified ? SIGNED_OFF_TOO : CREDITED];
}));
const all = (altered: Altered, answer: string | undefined) => Object.fromEntries(Object.keys(altered).map((what) => [what, answer]));

/** One act of the page: the event that records it, and every field the reader asks of it, told otherwise. */
type Act = readonly [act: string, which: (on: Facts) => Which, otherwise: (on: Facts) => Fields];
/** A move of the step, found by the states it names; what it cites is asked only where the page always cites the same. */
const move = (act: string, previousState: string, newState: string, executionState: string, assuranceState: string, cites = true): Act => {
	const states = { previousState, newState, executionState, assuranceState };
	return [act, ({ personId }) => ['PwuStateChanged', personId, (payload) => Object.entries(states).every(([axis, state]) => payload[axis] === state)],
		() => ({ previousState: 'BLOCKED', newState: 'BLOCKED', executionState: 'FAILED', assuranceState: 'WAIVED', shapeIntegrityState: 'UNKNOWN', ...(cites ? { supportingObjectIds: ['obj_other'] } : {}) })];
};
/** The answer that an assessment records to one criterion of its policy. */
const answerTo = (criterionId: string, assessmentId: string): Which => ['AssuranceCriterionEvaluated', assessmentId, (payload) => payload.criterionId === criterionId];
const DECIDED_OTHERWISE = { decisionType: 'REJECTION', selectedOption: 'REJECT', rationale: 'Another one.', subjectObjectIds: ['obj_other'] };
/** The sponsor’s judgment: fifteen acts in one batch, with one piece of evidence to admit. */
const JUDGMENT: readonly Act[] = [
	['the step enters shaping', ({ personId }) => ['PwuShapingStarted', personId], () => ({ workLifecycleState: 'BLOCKED' })],
	['the step is made ready', ({ personId }) => ['PwuMarkedReady', personId], () => ({ workLifecycleState: 'BLOCKED', shapeIntegrityState: 'PRESERVED' })],
	['its plan is proposed', ({ planned }) => planned, () => ({ workUnitId: 'pwu_other', planVersion: 2, stepIds: ['step_other'], status: 'APPROVED' })],
	['its plan is approved', ({ planId }) => ['ExecutionPlanApproved', planId], () => ({ status: 'UNDER_REVIEW' })],
	['its plan is activated', ({ planId }) => ['ExecutionPlanActivated', planId], () => ({ status: 'APPROVED' })],
	move('the step is planned', 'READY', 'PLANNED', 'PLANNED', 'UNASSESSED'),
	move('the step is queued', 'PLANNED', 'EXECUTING', 'QUEUED', 'UNASSESSED'),
	['the one step of its plan starts', ({ started }) => started, () => ({ stepId: 'step_other', stepState: 'READY' })],
	move('the step runs', 'EXECUTING', 'EXECUTING', 'RUNNING', 'UNASSESSED'),
	['the evidence it weighs is admitted', ({ admitted }) => admitted, () => ({ evidenceId: 'evd_other', status: 'REJECTED',
		admissibilityAssessmentId: 'asm_other', admittedScope: 'Another scope.', admittedClaimIds: ['claim_other'] })],
	['the Decision is proposed', ({ decisionId }) => ['DecisionProposed', decisionId], () =>
		({ ...DECIDED_OTHERWISE, status: 'EFFECTIVE', consideredEvidenceIds: [], authority: anotherPerson })],
	['the Decision takes effect', ({ decisionId }) => ['DecisionEffective', decisionId], () =>
		({ ...DECIDED_OTHERWISE, decisionId: 'dec_other', subjectSemanticVersions: {} })],
	['the Decision is written down', ({ outputId }) => ['ArtifactRecorded', outputId], () => ({ artifactType: 'work-product', mediaType: 'text/plain',
		producingPwuId: 'pwu_other', producingExecutionAttemptId: 'attempt_other', contentHash: 'sha256:' + '0'.repeat(64), byteSize: 1, status: 'expected' })],
	['the one step of its plan succeeds', ({ completed }) => completed, () => ({ executionStepId: 'step_other', executionAttemptId: 'attempt_other',
		outputArtifactIds: ['art_other'], resultingExecutionState: 'FAILED' })],
	move('the step is done', 'EXECUTING', 'EXECUTING', 'SUCCEEDED', 'UNASSESSED')
];
const ofAnother = ({ personId }: Facts) => ({ assessmentId: 'asm_other', assurancePolicyId: 'pol_intent_preservation', subjectObjectIds: ['pwu_other'],
	subjectSemanticVersions: { [personId]: 2 } });
/** Another value a field may have by its schema: one more or one fewer, another word, or nothing. */
const others = (value: unknown, schema: { readonly options?: readonly unknown[]; unwrap?(): unknown } | undefined): readonly unknown[] => {
	const options = schema?.options ?? (typeof schema?.unwrap === 'function' ? others(value, schema.unwrap() as typeof schema) : []);
	const changed = typeof value === 'string' ? [value + '-other'] : typeof value === 'number' ? [value + 1] : typeof value === 'boolean' ? [!value] :
		Array.isArray(value) ? [[], [...value, 'obj_other']] : [{}, { ...value as Fields, another: true }];
	return [undefined, ...options, ...changed];
};
/** Record Assurance, with the Baseline Promotion assessment it makes, and Mark Satisfied. */
const SIGN_OFF: readonly Act[] = [
	['Baseline Promotion is asked for', ({ requested }) => requested, (on) => ({ ...ofAnother(on), policySemanticVersion: 2 })],
	['its evidence is asked for', ({ requested: [, assessmentId] }) => ['AssuranceEvidenceRequired', assessmentId], () =>
		({ assessmentId: 'asm_other', assurancePolicyId: 'pol_intent_preservation' })],
	['its evaluator is chosen', ({ selected }) => selected, () => ({ assessmentId: 'asm_other', evaluator: anotherPerson })],
	['its assessment starts', ({ assessing }) => assessing, (on) => ({ ...ofAnother(on), policyVersion: '9.9.9' })],
	['a criterion of its policy is answered', ({ requested: [, assessmentId] }) => answerTo('BP-02', assessmentId), () => ({ assessmentId: 'asm_other', criterionId: 'BP-01' })],
	['its assessment is completed', ({ assessed }) => assessed, (on) => ({ ...ofAnother(on), policyVersion: '9.9.9', disposition: 'REJECTED',
		independenceResult: 'UNVERIFIED', evidenceConsideredIds: [] })],
	move('the step waits for evidence', 'EXECUTING', 'EVIDENCE_PENDING', 'SUCCEEDED', 'EVIDENCE_REQUIRED'),
	move('the step comes under assurance', 'EVIDENCE_PENDING', 'UNDER_ASSURANCE', 'SUCCEEDED', 'READY_FOR_ASSESSMENT'),
	move('the step is being assessed', 'UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SUCCEEDED', 'ASSESSING', false),
	move('the step is found satisfied', 'UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SUCCEEDED', 'SATISFIED'),
	move('the step is marked satisfied', 'UNDER_ASSURANCE', 'SATISFIED', 'SUCCEEDED', 'SATISFIED')
];
const ASKED_OTHERWISE = { decisionType: 'APPROVAL', selectedOption: 'RERUN_REVIEW', subjectObjectIds: ['obj_other'] };
/** What a re-run of the step’s reviews rests on: the assessment before it, and the sponsor’s Decision to ask again. */
const ASKED_AGAIN: readonly Act[] = [
	['the assessment before it had not concluded', ({ unanswered }) => unanswered, (on) => ({ ...ofAnother(on), disposition: 'REJECTED' })],
	['the sponsor’s Decision to ask again was proposed', ({ askedAgain: [, decisionId] }) => ['DecisionProposed', decisionId], () =>
		({ ...ASKED_OTHERWISE, status: 'EFFECTIVE', authority: anotherPerson })],
	['the sponsor’s Decision to ask again took effect', ({ askedAgain }) => askedAgain, () => ({ ...ASKED_OTHERWISE, decisionId: 'dec_other' })]
];
/** What these acts say that the reader leaves open, by why: the same judgment and sign-off may rightly say it otherwise. */
const leftOpen = (on: Facts): Readonly<Record<string, readonly string[]>> => ({
	'a time': ['the Decision takes effect: effectiveAt'],
	'a label of the page’s': ['the step is made ready: shapeReadinessAttestationId', ...[...JUDGMENT, ...SIGN_OFF].flatMap(([act, which]) =>
		which(on)[0] === 'PwuStateChanged' ? [act + ': reasonCode'] : [])],
	'what the policy in force asks for': ['its evidence is asked for: requiredEvidenceIds'],
	'what an answer says, which the line of the step’s declared policies reads': ['rationale', 'result'].map((field) => 'a criterion of its policy is answered: ' + field),
	'what the assessment found and left open, and the program that recorded it': ['observationIds', 'residualUncertainty', 'validatorId', 'validatorVersion']
		.map((field) => 'its assessment is completed: ' + field),
	'the reviews by the step’s other policies': ['the step is being assessed', 'the step is found satisfied'].map((act) => act + ': supportingObjectIds')
});
/** The other acts on the same kind of record by whose contract this act is well formed too. */
const alike = ({ eventType, payload }: StoredEvent) => {
	const { aggregateType: kind } = EVENTS[eventType as keyof typeof EVENTS];
	return Object.entries(EVENTS).flatMap(([type, { aggregateType, payload: contract }]) =>
		type !== eventType && aggregateType === kind && contract.safeParse(payload).success ? [type] : []);
};
/** What a damaged archive may hold in the place of any value: an object that throws where a text is made of it. */
const NO_TEXT = { toString: null };
/** One act of the page altered in every way: each archive differs from the pages’ own in that one thing. */
const alteredIn = (which: (on: Facts) => Which, otherwise: (on: Facts) => Fields, on: Facts = facts): Altered => {
	const act = which(on);
	return {
		...Object.fromEntries(alike(eventAt(on.archive, act)).map((eventType) => ['it is recorded as ' + eventType, onEvent(act, { eventType })])),
		'it is gone': withoutEvent(act),
		'the ordinary session did it': onEvent(act, { actor: ordinary }),
		'it stands on another record': onEvent(act, { aggregateId: 'obj_other' }),
		'it stands on another type of record': onEvent(act, { aggregateType: 'OBJECT' }),
		'its event has no ID': onEvent(act, { eventId: undefined }),
		'it says what no such act says': onPayload(act, { another: true }),
		...Object.fromEntries(Object.keys(eventAt(on.archive, act).payload).map((field) => ['no text can be made of its ' + field, onPayload(act, { [field]: NO_TEXT })])),
		...Object.fromEntries(Object.entries(otherwise(on)).map(([field, value]) => ['it says another ' + field, onPayload(act, { [field]: value })]))
	};
};

type More = Parameters<typeof added>[0];
const more = (eventType: string, aggregateType: string, aggregateId: string, payload: Fields): More => ({ eventType, aggregateType, aggregateId, actor: ordinary, payload });
const elsewhere = more('ModelExchangeRecorded', 'MODEL_EXCHANGE', 'mex_other', {});
/** Acts that undo something the sponsor’s judgment or its sign-off rests on, as the kernel records them. */
const undoing = ({ personId, planId, decisionId, baselineId, work, supporting, outputId, archive, completed }: Facts) => ({
	'the step is abandoned': more('PwuAbandoned', 'PROFESSIONAL_WORK_UNIT', personId, { abandonmentDecisionId: 'dec_other', workLifecycleState: 'ABANDONED' }),
	'its plan is superseded': more('ExecutionPlanSuperseded', 'EXECUTION_PLAN', planId, { supersedingExecutionPlanId: 'plan_other', status: 'SUPERSEDED' }),
	'the one step of its plan is cancelled': more('ExecutionStepCancelled', 'EXECUTION_PLAN', planId,
		{ stepId: eventAt(archive, completed).payload.executionStepId, stepState: 'CANCELLED' }),
	'the Decision is rejected': more('DecisionRejected', 'DECISION', decisionId, { rationale: 'No.' }),
	'the Decision is written down again': more('ArtifactRecorded', 'ARTIFACT', outputId, eventAt(archive, ['ArtifactRecorded', outputId]).payload),
	'the release candidate is revoked': more('BaselineRevoked', 'BASELINE', baselineId, { revocationDecisionId: 'dec_other', status: 'REVOKED' }),
	'the release candidate is superseded': more('BaselineSuperseded', 'BASELINE', baselineId, { supersedingBaselineId: 'base_other', status: 'SUPERSEDED' }),
	'the unit that made the delivery is superseded': more('PwuSuperseded', 'PROFESSIONAL_WORK_UNIT', work.pwuId,
		{ supersedingWorkUnitId: supporting.pwuId, workLifecycleState: 'SUPERSEDED' })
});
/** The step's move in the sign-off that brings its assurance to this state. */
const moveTo = ({ personId }: Facts, assuranceState: string): Which =>
	['PwuStateChanged', personId, (payload) => payload.assuranceState === assuranceState && payload.newState === 'UNDER_ASSURANCE'];
const cancelled = ({ requested: [, assessmentId] }: Facts) => more('AssuranceAssessmentCancelled', 'ASSURANCE_ASSESSMENT', assessmentId,
	{ assessmentId, assurancePolicyId: PROMOTION, cancelledFromState: 'ASSESSING', reason: 'No.' });
const revocation = ({ decisionId }: Facts) => more('DecisionRevoked', 'DECISION', decisionId, { revocationRationale: 'No.', status: 'REVOKED' });
const oneAnswer = ({ requested: [, assessmentId] }: Facts): Which => answerTo('BP-01', assessmentId);
/** The sponsor's answer to one criterion of their assessment, on the record of another one. */
const strayAnswer = ({ requested: [, assessmentId], sponsor }: Facts): More => ({
	...more('AssuranceCriterionEvaluated', 'ASSURANCE_ASSESSMENT', 'asm_other', { assessmentId, criterionId: 'BP-01', result: 'NOT_MET' }), actor: sponsor });
/** Every act of the sponsor's assessment, or those that are `of` the case, moved to stand before this one, in the order they were recorded in. */
const assessedBefore = ({ archive, requested: [, assessmentId] }: Facts, beside: Which, of: (event: StoredEvent) => boolean = () => true): RowsEdit =>
	allOf(...archive.events.filter((event) => event.aggregateId === assessmentId && of(event)).map(({ eventType, payload }) =>
		moved([eventType, assessmentId, ({ criterionId }) => criterionId === payload.criterionId], 'before', beside)));
const POLICY_CREATED: Which = ['AssurancePolicyCreated', PROMOTION];
const criteriaOf = ({ archive }: Facts) => stateOf(archive, PROMOTION).criteria as readonly (Fields & { readonly id: string })[];
/** The policy edited in place before this act, or after it: it says this from then on, and so does its object. */
const policySays = (fields: Fields, side: 'before' | 'after', beside: Which): RowsEdit =>
	allOf(added(more('AssurancePolicyEdited', 'ASSURANCE_POLICY', PROMOTION, { policyId: PROMOTION, ...fields }), side, beside), onState(PROMOTION, fields));
const editedTo = (on: Facts, criterionIds: readonly string[], side: 'before' | 'after', beside: Which): RowsEdit =>
	policySays({ criteria: criteriaOf(on).filter(({ id }) => criterionIds.includes(id)) }, side, beside);
/** One more act on the policy, just before its assessment is asked for: an edit that states its criteria as they were, unless told otherwise. */
const policyAct = (on: Facts, change: Partial<More> = {}): RowsEdit =>
	added({ ...more('AssurancePolicyEdited', 'ASSURANCE_POLICY', PROMOTION, { policyId: PROMOTION, criteria: criteriaOf(on) }), ...change }, 'before', on.requested);
/** The archive without the answers of this assessment, save those to these criteria. */
const withoutAnswers = (assessmentId: string, ...save: readonly string[]): RowsEdit => (rows) => ({ ...rows, events: rows.events.filter((event) =>
	event.eventType !== 'AssuranceCriterionEvaluated' || event.aggregateId !== assessmentId || save.includes(String(event.payload.criterionId))) });
/** One more assessment of the step by the same policy, which stands before the other and did not conclude. */
const assessedAlso = ({ archive, requested }: Facts): RowsEdit => allOf(
	...archive.events.filter(({ aggregateId }) => aggregateId === requested[1]).map((event) => added({ ...event, eventId: `${event.eventId}-also`, aggregateId: 'asm_also',
		payload: { ...event.payload, ...('assessmentId' in event.payload ? { assessmentId: 'asm_also' } : {}), ...('disposition' in event.payload ? { disposition: 'INCONCLUSIVE' } : {}) }
	}, 'before', requested)));
/** Another assessment of the step by the same policy, which only its request records: the ordinary session’s. */
const opened = ({ archive, requested }: Facts, change: Fields = {}): More =>
	more('AssuranceAssessmentRequested', 'ASSURANCE_ASSESSMENT', 'asm_opened', { ...eventAt(archive, requested).payload, assessmentId: 'asm_opened', ...change });
/** A whole assessment of the step and the delivery’s unit by the same policy, which rejected them, just after the sign-off’s own. */
const rejectedAfterwards = ({ archive, requested: [, assessmentId], assessed, personId, work }: Facts, validatorId = 'fixture.declared-policy'): RowsEdit =>
	allOf(...archive.events.filter(({ aggregateId }) => aggregateId === assessmentId).reverse().map((event) => added({ ...event, eventId: `${event.eventId}-rejected`,
		aggregateId: 'asm_rejected', actor: ordinary, payload: { ...event.payload, assessmentId: 'asm_rejected',
			...('subjectObjectIds' in event.payload ? { subjectObjectIds: [personId, work.pwuId] } : {}), ...('disposition' in event.payload ? { disposition: 'REJECTED', validatorId } : {}) }
	}, 'after', assessed)));
const proposedAs = (decisionType: string, ...subjectObjectIds: readonly string[]) => ({ ...DECIDED_OTHERWISE, decisionType, subjectObjectIds, authority: ordinary, status: 'PROPOSED' });
/** Another Decision that took effect: the sponsor’s, unless told otherwise. */
const decidedAs = ({ sponsor }: Facts, selectedOption: string, subjectObjectIds: readonly string[], actor: Fields = sponsor): More => ({
	...more('DecisionEffective', 'DECISION', 'dec_other', { ...DECIDED_OTHERWISE, decisionId: 'dec_other', selectedOption,
		decisionType: selectedOption === 'ACCEPT' ? 'APPROVAL' : 'REJECTION', subjectObjectIds, subjectSemanticVersions: {} }), actor: actor as More['actor'] });
const objectOf = (objectType: string, id: string, state: Fields) => withObject({ objectType, id, state, firstSequence: 1 });

describe('L17c-7 the acts a person’s credit rests on, each by its actor and in its order', () => {
	it('L17c-7: the complete record of the pages is credited, on the confirmed candidate and on the one the caller chose', () => {
		expect(read(facts.archive)).toEqual({ ...performed(), baselineSignoffVerified: true });
		expect(read(facts.archive, chosenByTheCaller(facts.archive))).toEqual({ ...performed(), baselineSignoffVerified: true });
	});

	/** What the reader makes of another of the pages’ records, and what it says of that Decision where it credits it. */
	const readAnother = ({ archive, undertakingId, personId: pwuId, planId, decisionId, artifactId, sponsor: { actor } }: typeof among, decisionType = 'APPROVAL') => {
		const sponsor = { actorId: actor.actorId, actorType: 'HUMAN', executionInstanceId: actor.executionInstanceId } as const;
		const successEventId = eventAt(archive, ['ExecutionStepSucceeded', planId]).eventId!;
		return {
			found: qualifyPersonDecision(archive, successEventId, { undertakingId, pwuId }, sponsor,
				confirmedNativePersonBaselineVerifier(archive, { sponsor, undertakingId, undertakingSemanticVersion: 1 })),
			credit: { successEventId, decisionId, outputArtifactId: artifactId, effectiveEventId: eventAt(archive, ['DecisionEffective', decisionId]).eventId, decisionType }
		};
	};
	it.each([['an approval', 'APPROVAL', { baselineSignoffVerified: true }], ['a rejection', 'REJECTION', {}]] as const)(
		'L17c-7 (red first): the pages’ record of %s of the delivery alone, beside no evidence and no other work, is credited', (_what, decisionType, signedOff) => {
			const { archive, decisionId } = alone[decisionType];
			expect(eventAt(archive, ['DecisionProposed', decisionId]).payload).not.toHaveProperty('consideredEvidenceIds');
			const { found, credit } = readAnother(alone[decisionType], decisionType);
			expect(found).toEqual({ ...credit, ...signedOff });
		});

	it('L17c-7 (red first): the credit and the sign-off stand where the Workbench’s user approved the step in the Decision Center and completed its plan meanwhile', () => {
		const { found, credit } = readAnother(among);
		expect(found, 'and no admission is the judgment’s, where the evidence had been admitted before').toEqual({ ...credit, baselineSignoffVerified: true });
	});

	it.each(JUDGMENT)('L17c-7: in the judgment %s, and no Decision is credited where that act is altered', (_act, which, otherwise) => {
		const altered = alteredIn(which, otherwise);
		expect(answers(altered)).toEqual(all(altered, NOT_CREDITED));
	});

	/** The fields of these acts that may say anything else: the credit and the sign-off stay the same. */
	const unreadIn = (on: Facts, acts: readonly Act[]) => {
		const signedOff = { ...performed(on), baselineSignoffVerified: true };
		expect(readOf(on, on.archive), 'CONTROL — as the pages recorded them').toEqual(signedOff);
		const unread = acts.flatMap(([act, which]) => {
			const at = which(on);
			const { eventType, payload } = eventAt(on.archive, at);
			const schemas = EVENTS[eventType as keyof typeof EVENTS].payload.shape as Readonly<Record<string, Parameters<typeof others>[1]>>;
			return Object.entries(payload).flatMap(([field, value]) => others(value, schemas[field])
				.filter((other) => !isDeepStrictEqual(other, value) && isDeepStrictEqual(readOf(on, onPayload(at, { [field]: other })(on.archive)), signedOff))
				.map(() => `${act}: ${field}`));
		});
		return [...new Set(unread)].sort();
	};
	it('L17c-7 (red first): these acts are read whole: the credit and the sign-off are the same whatever else a field of theirs says in these cases alone', () => {
		expect(unreadIn(facts, [...JUDGMENT, ...SIGN_OFF])).toEqual(Object.values(leftOpen(facts)).flat().sort());
	});
	it('L17c-7 (red first): and so are the acts that a re-run of its reviews rests on, save what says nothing of whether and why they were asked again', () => {
		const open = {
			'the assessment before it had not concluded': ['observationIds', 'residualUncertainty', 'validatorId', 'validatorVersion'],
			'the sponsor’s Decision to ask again took effect': ['effectiveAt', 'subjectSemanticVersions'],
			'the sponsor’s Decision to ask again was proposed': ['consideredObservationIds']
		};
		expect(unreadIn(reruns.once, ASKED_AGAIN)).toEqual(Object.entries(open).flatMap(([act, fields]) => fields.map((field) => `${act}: ${field}`)));
	});

	// red first: only a rationale that was empty as a whole was refused, though the page takes no Decision without its residual risks.
	it.each([
		['nothing', ''], ['a reason alone', 'It is good.'], ['no reason', '\n\nResidual risks\nNone that I know of.'], ['a blank reason', ' \n\nResidual risks\nNone that I know of.'],
		['no residual risks', 'It is good.\n\nResidual risks\n'], ['blank residual risks', 'It is good.\n\nResidual risks\n \n']
	])('L17c-7 (red first): no Decision is credited whose recorded rationale holds %s', (_what, rationale) => {
		const { archive, decisionId } = facts;
		const recordedAs = (words: string) => read(allOf(onPayload(['DecisionProposed', decisionId], { rationale: words }),
			onPayload(['DecisionEffective', decisionId], { rationale: words }), onState(decisionId, { rationale: words }))(archive));
		expect(recordedAs('It is good.\n\nResidual risks\nNone that I know of.'), 'CONTROL: both texts, other than the page’s own').toEqual({ ...performed(), baselineSignoffVerified: true });
		expect(recordedAs(rationale)).toBeUndefined();
	});

	it('L17c-7 (red first): no Decision is credited where anything else is recorded between the acts of the judgment', () => {
		const [[, first], ...rest] = JUDGMENT as [Act, ...Act[]];
		const between = Object.fromEntries(rest.map(([act, which]) => ['before ' + act, added(elsewhere, 'before', which(facts))]));
		expect(answers(between)).toEqual(all(between, NOT_CREDITED));
		const beside = { before: added(elsewhere, 'before', first(facts)), after: added(elsewhere, 'after', rest.at(-1)![1](facts)) };
		expect(answers(beside)).toEqual(all(beside, SIGNED_OFF_TOO));
	});

	/** The Decision as one that names the same evidence twice, in both its acts and in its own record. */
	const weighsItTwice: Told = ({ archive, decisionId, work: { evidenceId } }) => {
		const subjectObjectIds = [...stateOf(archive, decisionId).subjectObjectIds as readonly string[], evidenceId];
		const consideredEvidenceIds = [evidenceId, evidenceId];
		return allOf(onPayload(['DecisionProposed', decisionId], { subjectObjectIds, consideredEvidenceIds }),
			onPayload(['DecisionEffective', decisionId], { subjectObjectIds }), onState(decisionId, { subjectObjectIds, consideredEvidenceIds }));
	};
	it.each<readonly [fact: string, told: Told]>([
		['it names one piece of evidence twice', weighsItTwice],
		['it names one piece of evidence twice that was admitted before the judgment', (on) => allOf(moved(on.admitted, 'before', on.confirmed), weighsItTwice(on))],
		['another act than its creation is the first of the release candidate', (on) => onEvent(on.created, { eventType: 'BaselineSubmittedForReview' })],
		['the sponsor confirmed the release candidate before it was created', (on) => moved(on.confirmed, 'before', on.created)],
		['the ordinary session created the release candidate', (on) => onEvent(on.created, { actor: ordinary })],
		['the release candidate was created before the step that made the delivery completed', (on) => moved(on.created, 'before', on.deliveryMade)],
		['the evidence it weighs was admitted after the judgment', (on) => moved(on.admitted, 'after', on.done)],
		['the evidence it weighs was admitted twice', (on) => again(on.admitted, 'after', on.admitted)],
		['the evidence it weighs had been admitted before as well', (on) => again(on.admitted, 'before', on.confirmed)],
		['the review its admission cites had found the evidence unsound', (on) => onPayload(on.identified, { disposition: 'REJECTED' })],
		['the review its admission cites concluded after the judgment', (on) => moved(on.identified, 'after', on.done)],
		['a later review had found the evidence unsound', (on) => again(on.identified, 'after', on.identified, { aggregateId: 'asm_other',
			payload: { ...eventAt(on.archive, on.identified).payload, assessmentId: 'asm_other', disposition: 'REJECTED' } })],
		['the other product it weighs was recorded after the judgment', (on) => moved(on.otherProductRecorded, 'after', on.done)],
		['the unit that made the delivery was never accepted', (on) => withoutEvent(on.deliveryAccepted)],
		['the archive does not identify the act that accepted the unit that made the delivery', (on) => onEvent(on.deliveryAccepted, { eventId: undefined })],
		['the act that accepted the unit that made the delivery says what no such act says', (on) => onPayload(on.deliveryAccepted, { another: true })],
		['the act that accepted the unit that made the delivery says that the unit came from where it never stood', (on) =>
			onPayload(on.deliveryAccepted, { previousState: 'BLOCKED' })],
		['the proposal of the unit that made the delivery names another unit', (on) => onPayload(['PwuProposed', on.work.pwuId], { pwuId: 'pwu_other' })],
		['the unit that made the delivery was accepted only after the judgment', (on) => moved(on.deliveryAccepted, 'after', on.done)],
		['the unit that made the delivery was accepted only after the candidate was confirmed', (on) => moved(on.deliveryAccepted, 'after', on.confirmed)],
		['the unit that made the delivery was accepted only after the candidate was created', (on) => moved(on.deliveryAccepted, 'after', on.created)],
		['the step takes no work from the unit that made the delivery', (on) => onState(on.personId, { dependencyIds: [on.supporting.pwuId] })],
		['the step that made the delivery completed only after the candidate was confirmed', (on) => moved(on.deliveryMade, 'after', on.confirmed)],
		['the step was abandoned before its candidate was confirmed', (on) => added(undoing(on)['the step is abandoned'], 'before', on.confirmed)],
		['the step was proposed only after its candidate was confirmed', (on) => moved(on.proposed, 'after', on.confirmed)],
		['the unit that made the delivery was accepted after the candidate was created, and the step proposed after that',
			(on) => allOf(moved(on.deliveryAccepted, 'after', on.created), moved(on.proposed, 'after', on.deliveryAccepted))],
		['the step was proposed twice', (on) => again(on.proposed, 'after', on.proposed)],
		['its plan has an act from before the judgment', (on) => added(undoing(on)['its plan is superseded'], 'before', on.confirmed)],
		['the Decision has an act from before the judgment', (on) => added(undoing(on)['the Decision is rejected'], 'before', on.confirmed)],
		['the Decision was written down before the judgment as well', (on) => added(undoing(on)['the Decision is written down again'], 'before', on.confirmed)],
		['the step had another plan before', (on) => again(on.planned, 'before', on.confirmed, { aggregateId: 'plan_other' })],
		['the step has another plan since', (on) => again(on.planned, 'after', on.marked, { aggregateId: 'plan_other' })],
		['the archive holds another plan of the step', ({ personId }) => objectOf('EXECUTION_PLAN', 'plan_other', { workUnitId: personId })],
		['the sponsor had rejected the step before', (on) => added(decidedAs(on, 'REJECT', [on.personId]), 'before', on.confirmed)],
		['the sponsor accepted the step again since', (on) => added(decidedAs(on, 'ACCEPT', [on.personId, 'art_other']), 'after', on.marked)]
	])('L17c-7: the Decision is not credited where %s', (_fact, told) => {
		expect(read(told(facts)(facts.archive))).toBeUndefined();
	});

	it('L17c-7: a completion recorded once more outside the judgment is not credited, and leaves the judgment’s own as it was', () => {
		const rows = again(facts.completed, 'after', facts.marked, { actor: facts.sponsor })(facts.archive);
		const { undertakingId, personId: pwuId, sponsor } = facts;
		const verify = confirmedNativePersonBaselineVerifier(rows, { sponsor, undertakingId, undertakingSemanticVersion: 1 });
		expect(qualifyPersonDecision(rows, 'evt_again', { undertakingId, pwuId }, sponsor, verify)).toBeUndefined();
		expect(read(rows)).toEqual({ ...performed(), baselineSignoffVerified: true });
	});

	it.each<readonly [fact: string, told: Told]>([
		['the unit that made the delivery was accepted only after the candidate was created', (on) => moved(on.deliveryAccepted, 'after', on.created)],
		['it was created after the judgment', (on) => moved(on.created, 'after', on.done)]
	])('L17c-7: a candidate the caller chose is not credited where %s', (_fact, told) => {
		const rows = told(facts)(facts.archive);
		expect(read(rows, chosenByTheCaller(rows))).toBeUndefined();
	});

	it.each(SIGN_OFF)('L17c-7: in the sign-off %s, and it is not credited where that act is altered', (_act, which, otherwise) => {
		const altered = alteredIn(which, otherwise);
		expect(answers(altered)).toEqual(all(altered, CREDITED));
	});

	it.each<readonly [fact: string, told: Told]>([
		['the assessment was asked for before the judgment', (on) => moved(on.requested, 'before', on.confirmed)],
		['an evaluator was selected twice', (on) => again(on.selected, 'before', on.selected)],
		['the assessment was started twice', (on) => again(on.assessing, 'before', on.assessing)],
		['the assessment was completed twice', (on) => again(on.assessed, 'before', on.assessed)],
		['the assessment was completed only after the step was found satisfied', (on) => moved(on.assessed, 'after', on.assured)],
		['the assessment was cancelled before the step was found satisfied', (on) => added(cancelled(on), 'before', on.assured)],
		['the assessment was cancelled before the step was marked satisfied', (on) => added(cancelled(on), 'before', on.marked)],
		['the step was found satisfied twice', (on) => again(on.assured, 'before', on.assured)],
		['the step was marked satisfied twice', (on) => again(on.marked, 'before', on.assured)],
		['the step was abandoned after it was marked satisfied', (on) => added(undoing(on)['the step is abandoned'], 'after', on.marked)],
		['no criterion was answered', ({ requested: [, assessmentId] }) => withoutAnswers(assessmentId)],
		['no criterion was answered, and no act states one of the policy’s', ({ requested: [, assessmentId] }) =>
			allOf(withoutAnswers(assessmentId), onPayload(['AssurancePolicyCreated', PROMOTION], { criteria: [] }))],
		['one criterion was not answered', (on) => withoutEvent(oneAnswer(on))],
		['one criterion was answered twice', (on) => again(oneAnswer(on), 'after', oneAnswer(on), { actor: on.sponsor })],
		['two criteria were answered in another order', (on) => moved(oneAnswer(on), 'after', answerTo('BP-02', on.requested[1]))],
		['a criterion was answered that the policy has no more', (on) => editedTo(on, ['BP-01', 'BP-02'], 'before', on.requested)],
		['the assessment was made after the step’s first move', (on) => assessedBefore(on, moveTo(on, 'READY_FOR_ASSESSMENT'))],
		['the assessment was made after the step’s second move', (on) => assessedBefore(on, moveTo(on, 'ASSESSING'))],
		['the assessment was asked for before the step’s first move, and completed after its third', (on) =>
			assessedBefore(on, on.assured, ({ eventType }) => eventType !== 'AssuranceAssessmentRequested')],
		['the assessment was asked for after the step’s third move, and completed after its fourth', (on) =>
			allOf(assessedBefore(on, on.assured), moved(on.assessed, 'after', on.assured))],
		['the ordinary session answered a criterion', (on) => onEvent(oneAnswer(on), { actor: ordinary })],
		['an answer is another assessment’s', (on) => onPayload(oneAnswer(on), { assessmentId: 'asm_other' })]
	])('L17c-7: the Decision is credited and its sign-off is not where %s', (_fact, told) => {
		expect(read(told(facts)(facts.archive))).toEqual({ ...performed(), baselineSignoffVerified: false });
	});

	// red first: the last act on the policy that stated criteria was believed, whatever it was, and one that stated a null criterion stopped the whole report.
	it.each<readonly [fact: string, told: Told]>([
		['the archive does not identify the creation of its policy', () => onEvent(POLICY_CREATED, { eventId: undefined })],
		['the archive does not identify the creation of its policy, and an edit states the criteria again', (on) =>
			allOf(onEvent(POLICY_CREATED, { eventId: undefined }), policyAct(on))],
		['the archive does not identify the edit that left its policy the criteria that are answered, and no other', (on) => allOf(
			policyAct(on, { eventId: undefined, payload: { policyId: PROMOTION, criteria: criteriaOf(on).slice(0, 2) } }), withoutAnswers(on.requested[1], 'BP-01', 'BP-02'))],
		['the archive does not identify an edit of its policy, and a later one states the criteria again', (on) =>
			allOf(policyAct(on, { eventId: undefined }), policyAct(on))],
		['the archive does not identify the act that put its policy in force', () => onEvent(['AssurancePolicyActivated', PROMOTION], { eventId: undefined })],
		['its policy was created with a criterion that is null', (on) => onPayload(POLICY_CREATED, { criteria: [...criteriaOf(on), null] })],
		['an edit left its policy a criterion that is null', (on) => policyAct(on, { payload: { policyId: PROMOTION, criteria: [...criteriaOf(on), null] } })],
		['an edit of its policy says what no edit says', (on) => policyAct(on, { payload: { policyId: PROMOTION, another: true } })],
		['an edit of its policy states criteria that are no list', (on) => policyAct(on, { payload: { policyId: PROMOTION, criteria: 'BP-01' } })],
		['its policy has an act of a type that no contract knows', (on) => policyAct(on, { eventType: 'AssurancePolicyNoted' })],
		['its policy has an act whose type is the name of a part of every object', (on) => policyAct(on, { eventType: 'constructor' })],
		['its policy has an act that another kind of record has', (on) => policyAct(on, { eventType: 'DecisionRejected', payload: { rationale: 'No.' } })],
		['an edit of its policy stands on another type of record', (on) => policyAct(on, { aggregateType: 'OBJECT' })],
		['the creation of its policy names another policy', () => onPayload(POLICY_CREATED, { policyId: 'pol_other' })],
		['an edit of its policy names another policy', (on) => policyAct(on, { payload: { policyId: 'pol_other', criteria: criteriaOf(on) } })],
		['an edit that names its policy stands on another record', (on) => policyAct(on, { aggregateId: 'pol_other' })],
		['an edit that names its policy stands on another record, and the archive does not identify it', (on) => policyAct(on, { aggregateId: 'pol_other', eventId: undefined })],
		['its policy had no criteria, and none is answered', (on) => allOf(editedTo(on, [], 'before', on.requested), withoutAnswers(on.requested[1]))],
		['its policy was created twice', () => again(POLICY_CREATED, 'after', POLICY_CREATED)],
		['its policy was never created, and an edit states the criteria', (on) => allOf(withoutEvent(POLICY_CREATED), policyAct(on))],
		['the whole assessment stands between the step’s third move and its fourth, and none before it', (on) => assessedBefore(on, on.assured)],
		['another assessment by its policy stands before it, and no Decision asked again', assessedAlso],
		['another assessment of the step by its policy was opened after it', (on) => added(opened(on), 'after', on.assessed)],
		['another assessment of the step by its policy was opened before Mark Satisfied', (on) => added(opened(on), 'before', on.marked)],
		['another assessment by its policy rejected the step and the delivery’s unit after it', rejectedAfterwards],
		['its policy asked for another agent, and not for a person', () => onPayload(POLICY_CREATED, { independenceRequirement: 'DIFFERENT_AGENT' })],
		['an edit had its policy ask for another agent, and not for a person', (on) =>
			policyAct(on, { payload: { policyId: PROMOTION, independenceRequirement: 'DIFFERENT_AGENT' } })],
		['its start and its verdict name a version that its policy never had', (on) =>
			allOf(onPayload(on.assessing, { policyVersion: '9.9.9' }), onPayload(on.assessed, { policyVersion: '9.9.9' }))],
		['the ordinary session did something else within its batch', (on) => added(elsewhere, 'after', on.requested)],
		['its verdict is the Historian’s', (on) => onPayload(on.assessed, { validatorId: HISTORIAN_VALIDATOR_ID })],
		['its policy was never put in force', () => withoutEvent(['AssurancePolicyActivated', PROMOTION])],
		['its policy had been suspended', (on) => policyAct(on, { eventType: 'AssurancePolicySuspended', payload: { policyId: PROMOTION } })],
		['its policy had been suspended, and was edited since', (on) =>
			allOf(policyAct(on, { eventType: 'AssurancePolicySuspended', payload: { policyId: PROMOTION } }), policyAct(on))],
		['its policy had been replaced by another', (on) =>
			policyAct(on, { eventType: 'AssurancePolicySuperseded', payload: { policyId: PROMOTION, supersededByPolicyId: 'pol_next' } })],
		['an answer that names its assessment stands on the record of another', (on) => added(strayAnswer(on), 'before', on.assured)],
		['an answer that names its assessment stands on the record of another after Mark Satisfied', (on) => added(strayAnswer(on), 'after', on.marked)],
		['an act that names another assessment stands on its own record after Mark Satisfied', (on) =>
			added({ ...cancelled(on), payload: { ...cancelled(on).payload, assessmentId: 'asm_other' }, actor: on.sponsor }, 'after', on.marked)]
	])('L17c-7 (red first): the Decision is credited and its sign-off is not where %s', (_fact, told) => {
		expect(read(told(facts)(facts.archive))).toEqual({ ...performed(), baselineSignoffVerified: false });
	});

	// red first: an assessment that the archive names the Historian’s anywhere was left out, where the kernel leaves one out from its completion on.
	it('L17c-7 (red first): a sign-off is not credited where another assessment by its policy was open at Mark Satisfied, and the Historian completed it only then', () => {
		const { requested, assessed, marked, archive } = facts;
		const open = opened(facts);
		const completed = more('AssuranceAssessmentCompleted', open.aggregateType, open.aggregateId, { ...eventAt(archive, assessed).payload, assessmentId: open.aggregateId,
			disposition: 'REJECTED', validatorId: HISTORIAN_VALIDATOR_ID });
		const answered = (side: 'before' | 'after') => read(allOf(added(open, 'after', assessed), added(completed, side, marked))(archive));
		expect(requested[1], 'arrangement: another assessment').not.toBe(open.aggregateId);
		expect(answered('after')).toEqual({ ...performed(), baselineSignoffVerified: false });
		expect(answered('before'), 'CONTROL — completed by then').toEqual({ ...performed(), baselineSignoffVerified: true });
	});

	// red first: the acts of the assessment were gathered between the judgment and Mark Satisfied alone.
	it('L17c-7 (red first): a sign-off is not credited where its assessment has one act more, of whatever kind, after Mark Satisfied or before the judgment', () => {
		const { archive, requested: [, assessmentId], marked, confirmed, sponsor } = facts;
		const kinds = Object.entries(EVENTS).flatMap(([eventType, { aggregateType }]) => aggregateType === 'AssuranceAssessment' ? [eventType] : []);
		expect(kinds).toEqual(expect.arrayContaining(['AssuranceCriterionEvaluated', 'AssuranceAssessmentCompleted', 'AssuranceAssessmentCancelled']));
		const oneMore = Object.fromEntries(kinds.flatMap((eventType) => {
			const { payload } = archive.events.filter((event) => event.eventType === eventType && event.aggregateId === assessmentId).at(-1) ?? { payload: { assessmentId } };
			const act: More = { ...more(eventType, 'ASSURANCE_ASSESSMENT', assessmentId, payload), actor: sponsor };
			return [[eventType + ' after Mark Satisfied', added(act, 'after', marked)], [eventType + ' before the judgment', added(act, 'before', confirmed)]];
		}));
		expect(answers(oneMore)).toEqual(all(oneMore, CREDITED));
	});

	it.each<readonly [how: string, of: () => Facts, told: Told]>([
		['once', () => reruns.once, () => (rows) => rows],
		['twice', () => reruns.twice, () => (rows) => rows],
		['once, after their policy was edited', () => reruns.edited, () => (rows) => rows],
		['once, after their policy, which had no criteria the first time, was given them back', () => reruns.emptied, () => (rows) => rows],
		['once, and another of them before this one', () => reruns.once, (on) => added({ ...more('AssuranceAssessmentRequested', 'ASSURANCE_ASSESSMENT', 'asm_other',
			{ ...eventAt(on.archive, on.requested).payload, assessmentId: 'asm_other', assurancePolicyId: 'pol_intent_preservation' }), actor: on.sponsor }, 'before', on.requested)],
		['once, after another Decision had taken effect', () => reruns.once, (on) =>
			added(decidedAs(on, 'ACCEPT', ['pwu_other'], ordinary), 'before', ['DecisionProposed', on.askedAgain[1]])],
		['once, by a Decision that was withdrawn since', () => reruns.once, (on) => added({ ...more('DecisionRevoked', 'DECISION', on.askedAgain[1],
			{ revocationRationale: 'No.', status: 'REVOKED' }), actor: on.sponsor }, 'after', on.assured)]
	])('L17c-7: the sign-off is credited where the sponsor had its reviews asked again %s', (_how, of, told) => {
		const on = of();
		expect(eventAt(on.archive, on.unanswered).payload.disposition, 'the arrangement').toBe('INCONCLUSIVE');
		expect(readOf(on, told(on)(on.archive))).toEqual({ ...performed(on), baselineSignoffVerified: true });
	});

	it.each(ASKED_AGAIN)('L17c-7 (red first): before its reviews were asked again %s, and the sign-off is not credited where that act is altered', (_act, which, otherwise) => {
		const altered = alteredIn(which, otherwise, reruns.once);
		expect(answers(altered, reruns.once)).toEqual(all(altered, CREDITED));
	});

	const neverDecided: Told = ({ askedAgain }) => allOf(withoutEvent(['DecisionProposed', askedAgain[1]]), withoutEvent(askedAgain));
	/** The Decision to ask again as one about these, as both its acts say. */
	const decidedOn = ({ askedAgain: [, decisionId] }: Facts, ...subjectObjectIds: readonly string[]): RowsEdit =>
		allOf(...['DecisionProposed', 'DecisionEffective'].map((eventType) => onPayload([eventType, decisionId], { subjectObjectIds })));
	/** Both its acts moved to stand before this act, or after it. */
	const decidedAt = ({ askedAgain }: Facts, side: 'before' | 'after', beside: Which): RowsEdit => {
		const proposed: Which = ['DecisionProposed', askedAgain[1]];
		return allOf(moved(proposed, side, beside), moved(askedAgain, 'after', proposed));
	};
	/** The first assessment of the step by the policy, and the first Decision to ask again. */
	const firstOf = ({ archive }: Facts) => {
		const first = (eventType: string, where: Fields) =>
			archive.events.find((event) => event.eventType === eventType && Object.entries(where).every(([field, value]) => event.payload[field] === value))!.aggregateId;
		return { assessmentId: first('AssuranceAssessmentRequested', { assurancePolicyId: PROMOTION }), decisionId: first('DecisionEffective', { selectedOption: 'RERUN_DECLARED_REVIEWS' }) };
	};
	/** Each act on one record told otherwise. */
	const onEachOf = (id: string, change: (event: StoredEvent) => Partial<StoredEvent>): RowsEdit => (rows) =>
		({ ...rows, events: rows.events.map((event) => (event.aggregateId === id ? { ...event, ...change(event) } : event)) });
	const withoutThe = (keep: (event: StoredEvent) => boolean): RowsEdit => (rows) => ({ ...rows, events: rows.events.filter(keep) });
	const firstEnded = (on: Facts): Which => ['AssuranceAssessmentCompleted', firstOf(on).assessmentId];
	/** The whole first assessment moved to stand before this act. */
	const firstMadeBefore = (on: Facts, beside: Which): RowsEdit => allOf(...on.archive.events.filter(({ aggregateId }) => aggregateId === firstOf(on).assessmentId)
		.map(({ eventType, payload }) => moved([eventType, firstOf(on).assessmentId, ({ criterionId }) => criterionId === payload.criterionId], 'before', beside)));
	const reasons = ({ askedAgain: [, decisionId] }: Facts, proposed: string, effective: string): RowsEdit =>
		allOf(onPayload(['DecisionProposed', decisionId], { rationale: proposed }), onPayload(['DecisionEffective', decisionId], { rationale: effective }));
	it.each<readonly [fact: string, of: () => Facts, told: Told]>([
		['no Decision says so of the first time', () => reruns.twice, (on) => withoutThe(({ aggregateId }) => aggregateId !== firstOf(on).decisionId)],
		['the ordinary session decided so the first time', () => reruns.twice, (on) => onEachOf(firstOf(on).decisionId, () => ({ actor: ordinary }))],
		['the first of three assessments had rejected the step', () => reruns.twice, (on) => onPayload(firstEnded(on), { disposition: 'REJECTED' })],
		['the first of three assessments had been satisfied', () => reruns.twice, (on) => onPayload(firstEnded(on), { disposition: 'SATISFIED' })],
		['the first assessment was made after the step’s third move', () => reruns.once, (on) => firstMadeBefore(on, ['DecisionProposed', on.askedAgain[1]])],
		['the first assessment was made after the step’s first move', () => reruns.once, (on) => firstMadeBefore(on, moveTo(on, 'READY_FOR_ASSESSMENT'))],
		['the archive holds the verdict alone of the assessment before it', () => reruns.once, (on) =>
			withoutThe(({ aggregateId, eventType }) => aggregateId !== on.unanswered[1] || eventType === 'AssuranceAssessmentCompleted')],
		['the ordinary session answered a criterion of the assessment before it', () => reruns.once, (on) => onEvent(answerTo('BP-01', on.unanswered[1]), { actor: ordinary })],
		['the assessment before it was cancelled after its verdict', () => reruns.once, (on) =>
			added({ ...cancelled({ ...on, requested: ['AssuranceAssessmentRequested', on.unanswered[1]] }), actor: on.sponsor }, 'after', on.unanswered)],
		['the assessment before it was concluded again after Mark Satisfied', () => reruns.once, (on) => again(on.unanswered, 'after', on.marked, { actor: on.sponsor })],
		['the Decision gives no reason', () => reruns.once, (on) => reasons(on, '', '')],
		['the Decision gives a blank reason', () => reruns.once, (on) => reasons(on, ' \n', ' \n')],
		['the acts of the Decision give two reasons', () => reruns.once, (on) => reasons(on, 'No answer came.', 'I changed my mind.')],
		['the Decision was proposed twice', () => reruns.once, (on) =>
			again(['DecisionProposed', on.askedAgain[1]], 'before', ['DecisionProposed', on.askedAgain[1]], { actor: on.sponsor })],
		['the ordinary session edited the policy after the Decision', () => reruns.once, (on) => policyAct(on)],
		['the ordinary session did something else after the request', () => reruns.once, (on) => added(elsewhere, 'after', on.requested)],
		['no Decision says so', () => reruns.once, neverDecided],
		['no Decision says so of the second time', () => reruns.twice, neverDecided],
		['the Decision is about another step', () => reruns.once, (on) => decidedOn(on, 'pwu_other', on.unanswered[1])],
		['the Decision is about another step first', () => reruns.once, (on) => decidedOn(on, 'pwu_other', on.personId, on.unanswered[1])],
		['the Decision names no assessment', () => reruns.once, (on) => decidedOn(on, on.personId)],
		['the Decision names the assessment that it led to', () => reruns.once, (on) => decidedOn(on, on.personId, on.requested[1])],
		['the Decision was made after the assessment was asked for', () => reruns.once, (on) => decidedAt(on, 'after', on.requested)],
		['the Decision took effect after the assessment was asked for', () => reruns.once, (on) => moved(on.askedAgain, 'after', on.requested)],
		['the Decision was made before the step’s third move', () => reruns.once, (on) => decidedAt(on, 'before', moveTo(on, 'ASSESSING'))],
		['the Decision was made before the assessment that it names had ended', () => reruns.twice, (on) => decidedAt(on, 'before', on.unanswered)]
	])('L17c-7 (red first): the sign-off is not credited after a re-run of its reviews where %s', (_fact, of, told) => {
		const on = of();
		expect(readOf(on, told(on)(on.archive))).toEqual({ ...performed(on), baselineSignoffVerified: false });
	});
	/** The archive without the reviewers’ own calls, which another session records between the acts of a sign-off: the sponsor’s are then in the wrong order alone. */
	const withoutCalls = withoutThe(({ aggregateType }) => aggregateType !== 'MODEL_EXCHANGE');
	it.each<readonly [fact: string, of: () => Facts, told: Told]>([
		['the assessment was asked for before the judgment', () => facts, (on) => moved(on.requested, 'before', on.confirmed)],
		['the Decision to ask again was made before the step’s third move', () => reruns.once, (on) => decidedAt(on, 'before', moveTo(on, 'ASSESSING'))],
		['the Decision to ask again was made before the assessment that it names had ended', () => reruns.twice, (on) => decidedAt(on, 'before', on.unanswered)]
	])('L17c-7: the order of the sponsor’s own acts is enough for the sign-off not to be credited: %s', (_fact, of, told) => {
		const on = of();
		const rows = withoutCalls(on.archive);
		expect(rows.events.length, 'the arrangement').toBeLessThan(on.archive.events.length);
		expect(readOf(on, rows), 'CONTROL — in the order the page records them').toEqual({ ...performed(on), baselineSignoffVerified: true });
		expect(readOf(on, told(on)(rows))).toEqual({ ...performed(on), baselineSignoffVerified: false });
	});
	it('L17c-7: nor is it where the new assessment was completed only after the step’s fourth move', () => {
		const on = reruns.once;
		expect(readOf(on, moved(on.assessed, 'after', on.assured)(on.archive))).toEqual({ ...performed(on), baselineSignoffVerified: false });
	});

	it.each<readonly [fact: string, told: Told]>([
		['the policy was edited to other criteria after the sign-off', (on) => editedTo(on, ['BP-01', 'BP-02'], 'after', on.marked)],
		['the policy was edited to other criteria once its assessment had ended', (on) => editedTo(on, ['BP-01', 'BP-02'], 'after', on.assessed)],
		['the policy had been edited, and each criterion it was left with is answered', (on) => allOf(editedTo(on, ['BP-01', 'BP-02'], 'before', on.requested),
			...['BP-03', 'BP-04', 'BP-05', 'BP-06', 'BP-07', 'BP-08', 'BP-09'].map((id) => withoutEvent(answerTo(id, on.requested[1]))))],
		['the policy had been edited before the Decision, and again after it, to say nothing of its criteria', (on) => allOf(editedTo(on, ['BP-01', 'BP-02'], 'before', on.confirmed),
			policySays({ name: 'Another name.' }, 'before', on.requested), withoutAnswers(on.requested[1], 'BP-01', 'BP-02'))],
		['the policy was suspended once its assessment had ended', (on) => added(more('AssurancePolicySuspended', 'ASSURANCE_POLICY', PROMOTION, { policyId: PROMOTION }), 'after', on.assessed)],
		['the policy was replaced by another once its assessment had ended', (on) =>
			added(more('AssurancePolicySuperseded', 'ASSURANCE_POLICY', PROMOTION, { policyId: PROMOTION, supersededByPolicyId: 'pol_next' }), 'after', on.assessed)],
		['another assessment of the step by the policy had been opened before it', (on) => added(opened(on), 'before', on.requested)],
		['another assessment of the step by the policy was opened after Mark Satisfied', (on) => added(opened(on), 'after', on.marked)],
		['an assessment of the step by another policy was opened after it', (on) => added(opened(on, { assurancePolicyId: 'pol_intent_preservation' }), 'after', on.assessed)],
		['an assessment of another unit by the policy was opened after it', (on) => added(opened(on, { subjectObjectIds: ['pwu_other'] }), 'after', on.assessed)],
		['the Historian’s answer on the step was recorded by the policy after it', (on) => rejectedAfterwards(on, HISTORIAN_VALIDATOR_ID)],
		['an observation names its assessment on a record of its own', (on) => added(more('AssuranceObservationRecorded', 'ASSURANCE_OBSERVATION', 'obs_other',
			{ assessmentId: on.requested[1] }), 'before', on.assured)],
		['the policy had been suspended, and put in force again', (on) => allOf(...['AssurancePolicySuspended', 'AssurancePolicyActivated'].map((eventType) =>
			policyAct(on, { eventType, payload: { policyId: PROMOTION } })))]
	])('L17c-7: the sign-off is credited where %s', (_fact, told) => {
		expect(read(told(facts)(facts.archive))).toEqual({ ...performed(), baselineSignoffVerified: true });
	});

	it.each<readonly [when: string, beside: (on: Facts) => Which]>([
		['its assessment is asked for', (on) => on.requested],
		['the step waits for evidence', (on) => on.waiting],
		['the step is marked satisfied', (on) => on.marked]
	])('L17c-7 (red first): a sign-off is not credited where, before %s, something it rests on is undone', (_when, beside) => {
		const undone = Object.fromEntries(Object.entries(undoing(facts)).map(([what, act]) => [what, added(act, 'before', beside(facts))]));
		expect(answers(undone)).toEqual(all(undone, CREDITED));
	});

	it('L17c-7 (red first): what is undone after Mark Satisfied leaves the sign-off as it was recorded, save the step itself', () => {
		const undone = Object.fromEntries(Object.entries(undoing(facts)).map(([what, act]) => [what, added(act, 'after', facts.marked)]));
		expect(answers(undone)).toEqual({ ...all(undone, SIGNED_OFF_TOO), 'the step is abandoned': CREDITED });
	});

	it('L17c-7: a later move of the step leaves its sign-off standing only where it leaves both the step and its assurance satisfied', () => {
		const { payload } = eventAt(facts.archive, facts.marked);
		const later = (states: Fields) => again(facts.marked, 'after', facts.marked, { payload: { ...payload, previousState: 'SATISFIED', ...states } });
		const moves = { 'both satisfied': later({}), 'the assurance no longer': later({ assuranceState: 'UNASSESSED' }), 'the step no longer': later({ newState: 'UNDER_ASSURANCE' }) };
		expect(answers(moves)).toEqual({ ...all(moves, CREDITED), 'both satisfied': SIGNED_OFF_TOO });
	});

	// red first: the reader asked that the step had taken the delivery when the candidate was created. Work sent back replaces a step, while a delivery
	// that stood, and its candidate, remain.
	it('L17c-7 (red first): a release candidate that is older than the step is credited, confirmed by the sponsor or chosen by the caller', () => {
		const { archive, proposed, created, confirmed, decisionId } = facts;
		const older = moved(proposed, 'after', created)(archive);
		const at = (which: Which) => older.events.indexOf(eventAt(older, which));
		expect([at(created), at(proposed), at(confirmed)], 'the arrangement').toEqual([at(created), at(created) + 1, at(created) + 2]);
		expect([read(older), read(older, chosenByTheCaller(older))]).toEqual([1, 2].map(() => expect.objectContaining({ decisionId, baselineSignoffVerified: true })));
	});

	// red first: the reader asked what the step's own inputs led to when the candidate was created, though the unit they name was not there yet.
	it('L17c-7 (red first): a release candidate that is older than the step and the larger unit it depends on is credited: work sent back replaced both', () => {
		const { archive, proposed, created, confirmed, work, personId, decisionId } = facts;
		const [larger, itsReplacement] = ['pwu_larger', 'pwu_larger_again'];
		const history = archive.events.filter(({ aggregateType, aggregateId }) => aggregateType === 'PROFESSIONAL_WORK_UNIT' && aggregateId === work.pwuId);
		/** One more unit, accepted as the delivery's was, all of it recorded before this event. */
		const acceptedAsWell = (id: string, before: Which, change: Fields = {}): RowsEdit => allOf(
			objectOf('PROFESSIONAL_WORK_UNIT', id, { ...stateOf(archive, work.pwuId), id, ...change }),
			...history.map((event) => added({ ...event, eventId: `${event.eventId}-${id}`, aggregateId: id,
				payload: 'pwuId' in event.payload ? { ...event.payload, pwuId: id } : event.payload }, 'before', before))
		);
		const superseded = { supersedingWorkUnitId: itsReplacement, workLifecycleState: 'SUPERSEDED' };
		const older = allOf(
			acceptedAsWell(larger, created, superseded), onState(work.pwuId, { parentWorkUnitId: larger }),
			moved(proposed, 'after', created), onState(personId, { dependencyIds: [itsReplacement] }),
			added(more('PwuSuperseded', 'PROFESSIONAL_WORK_UNIT', larger, superseded), 'after', created), acceptedAsWell(itsReplacement, proposed)
		)(archive);
		const at = (which: Which) => older.events.indexOf(eventAt(older, which));
		const inOrder = [created, ['PwuSuperseded', larger], ['PwuProposed', itsReplacement], proposed, confirmed] as const;
		expect(inOrder.map(at), 'the arrangement').toEqual(inOrder.map(at).sort((one, other) => one - other));
		expect([read(older), read(older, chosenByTheCaller(older))]).toEqual([1, 2].map(() => expect.objectContaining({ decisionId, baselineSignoffVerified: true })));
	});

	it('L17c-7: records that judge nothing of the step, and a candidate on its own way to promotion, change neither credit', () => {
		const { personId, planId, baselineId, marked, done, confirmed, work, sponsor } = facts;
		const judging: Which = ['PwuShapingStarted', personId];
		const beside = {
			'another type of record with the ID of the delivery’s plan': added(more('ObjectClosed', 'OBJECT', work.planId, { status: 'CANCELLED' }), 'before', judging),
			'another type of record with the ID of the delivery’s unit, superseded': added(more('PwuSuperseded', 'OBJECT', work.pwuId,
				{ supersedingWorkUnitId: 'pwu_other', workLifecycleState: 'SUPERSEDED' }), 'before', judging),
			'another act on the delivery’s own record': added(more('ArtifactNoted', 'ARTIFACT', work.artifactId, {}), 'before', judging),
			'the revocation of another Baseline': added(more('BaselineRevoked', 'BASELINE', 'base_other', { revocationDecisionId: 'dec_other', status: 'REVOKED' }),
				'before', marked),
			'a Decision to do its reviews again': added(more('DecisionProposed', 'DECISION', 'dec_other', proposedAs('REPLAN', personId)), 'before', marked),
			'the sponsor’s Stop on its rejected round': added(decidedAs(facts, 'STOP_RUN', [personId, 'asm_round']), 'after', marked),
			'a rejection of it that the sponsor only proposed': added({ ...more('DecisionProposed', 'DECISION', 'dec_other', proposedAs('REJECTION', personId)), actor: sponsor },
				'after', marked),
			'an approval of it proposed before the sponsor judged it': added(more('DecisionProposed', 'DECISION', 'dec_other', proposedAs('APPROVAL', personId)),
				'before', confirmed),
			'an approval of it by another session': added(decidedAs(facts, 'ACCEPT', [personId], ordinary), 'after', marked),
			'its plan completed': added(more('ExecutionPlanCompleted', 'EXECUTION_PLAN', planId, { status: 'COMPLETED' }), 'before', marked),
			'the sponsor’s rejection of another unit that names it': added(decidedAs(facts, 'REJECT', ['pwu_other', personId]), 'before', marked),
			'a plan of another unit': objectOf('EXECUTION_PLAN', 'plan_other', { workUnitId: 'pwu_other' }),
			'a record of the step that is no plan': objectOf('RUNTIME_BINDING', 'bind_other', { workUnitId: personId }),
			'the candidate submitted for its own review': added(more('BaselineSubmittedForReview', 'BASELINE', baselineId, { status: 'UNDER_REVIEW' }), 'after', done)
		};
		expect(answers(beside)).toEqual(all(beside, SIGNED_OFF_TOO));
	});

	it.each<readonly [when: string, withdrawn: Told, verified: boolean]>([
		['before the step was marked satisfied', (on) => added(revocation(on), 'before', on.marked), false],
		['once after it', (on) => added(revocation(on), 'after', on.marked), true],
		['twice after it', (on) => allOf(added(revocation(on), 'after', on.marked), added(revocation(on), 'after', on.marked)), true]
	])('L17c-7: an approval revoked %s is withdrawn, whichever its own record says', (_when, withdrawn, baselineSignoffVerified) => {
		const rows = withdrawn(facts)(facts.archive);
		for (const status of ['EFFECTIVE', 'REVOKED'])
			expect(read(onState(facts.decisionId, { status })(rows)), status).toEqual({ ...performed(), withdrawn: true, baselineSignoffVerified });
	});
});

// ── THE REPORT ──
const PERSON = 'baseline-acceptance';
const lane = (change: Partial<LaneRows> = {}, on: Facts = facts): LaneRows => {
	const { state } = on.archive.objects.find(({ id }) => id === on.personId)!;
	return {
		run: { mode: 'dry', half: 'B', authoring: { pwaId: on.pwaId }, end: { reason: 'complete' }, units: [
			{ order: 1, slug: 'root', unitId: state.parentWorkUnitId }, { order: 2, slug: 'delivery', unitId: on.work.pwuId },
			{ order: 3, slug: 'investigation', unitId: on.supporting.pwuId }, { order: 4, slug: PERSON, unitId: on.personId, beginExecute: null }] },
		boot: { startedAt: '2026-01-01T00:00:00.000Z', overlay: { JPWB_DEMO_DB: 'fixture/demo.sqlite' } },
		posts: [], actions: [], archives: [], archiveRead: '06-final', problems: [], ...change
	};
};
const reportOf = (rows: StoreRows, laneRows = lane(), { sponsor, undertakingId }: Facts = facts): RunReport => buildRunReport(rows, laneRows, {
	accountNames: ['fixture-account'], personExecution: {
		sponsor, verifyCandidate: confirmedNativePersonBaselineVerifier(rows, { sponsor, undertakingId, undertakingSemanticVersion: 1 }) } }).report;
const cellOf = (report: RunReport, stage: string, row = PERSON) => {
	const found = report.matrix.find((cell) => cell.stage === stage && cell.row === row);
	if (found === undefined) throw new Error('The report has no stage ' + stage + ' cell for ' + row);
	return found;
};
/** The two cells that say whether a unit’s work was done: stage 3 and stage 7. */
const doneIn = (report: RunReport, row = PERSON) => [cellOf(report, '3', row), cellOf(report, '7', row)];

const stood = (slug: string, lifecycle = 'SATISFIED', assurance = 'SATISFIED') => `${slug}: lifecycle ${lifecycle}, assurance ${assurance}, step SUCCEEDED`;
const PERFORMED = 'a HUMAN leaf performed its effective APPROVAL Decision in the exact archived completion; no model execution is required';
const APPROVED = stood(PERSON) + '; effective HUMAN APPROVAL in the exact archived completion';
const SIGNED_OFF = 'the archive records the sponsor’s Baseline Promotion assessment, Record Assurance and Mark Satisfied in order';
const WITHDRAWN = "a later native revocation withdrew that HUMAN approval by this archive's cutoff";
const credited = [
	{ stage: '3', row: PERSON, value: 'as intended', registerIds: [], basis: [PERFORMED] },
	{ stage: '7', row: PERSON, value: 'as intended', registerIds: [], basis: [APPROVED, SIGNED_OFF] }
];
/** What it says where it credits the Decision, and not its sign-off. */
const notSignedOff = [credited[0], { stage: '7', row: PERSON, value: null, registerIds: [], basis: [APPROVED,
	'the archive does not establish the sponsor’s Record Assurance and Mark Satisfied after this Baseline Acceptance Decision'],
	owedTo: 'a person: verify the sponsor’s Baseline Acceptance sign-off' }];
/** What the report says of a unit that is a model’s, or no one’s, to do and that no model ran for. */
const noModelRan = (row: string, asItStood = stood(row)) => [
	{ stage: '3', row, value: 'broke', registerIds: ['REG-F-505'], basis: ['its step SUCCEEDED and no model ran: no execution try is recorded for this unit, ' +
		'and the tree built nothing under it, so its type ran as a TRANSFORMATION, completed by the press with nothing produced (REG-F-505)'] },
	{ stage: '7', row, value: 'broke', registerIds: ['REG-F-505'], basis: [asItStood, 'no model ran for this unit: no execution try is recorded and the tree ' +
		'built nothing under it, so it completed as a TRANSFORMATION with nothing produced, and is not counted done (REG-F-505)'] }
];
const NOT_PROVED = 'the report could not prove from the archive that the sponsor’s Decision completed its step';
const NO_SPONSOR = 'this report was given no sponsor to check a person’s Decision against, as only the report of a continued run is';
/** And of a person’s step whose Decision it does not credit. */
const unproved = (output: string, because = NOT_PROVED) => {
	const said = [`no model ran for this unit, and ${because}: nothing is credited`, output];
	return [
		{ stage: '3', row: PERSON, value: 'broke', registerIds: [], basis: said, unregistered: true },
		{ stage: '7', row: PERSON, value: 'broke', registerIds: [], basis: [stood(PERSON), ...said], unregistered: true }
	];
};
const namesItsOutput = (because = NOT_PROVED) => unproved('the output the archive records for this unit: ' + facts.outputId, because);

describe('L17c-7 what the report says of the sponsor’s step', () => {
	it('L17c-7: the complete record of the pages is credited at stages 3 and 7, in the words it had', () => {
		expect(doneIn(reportOf(facts.archive))).toEqual(credited);
	});

	it('L17c-7 (red first): a withdrawal is read from its event, also where the Decision’s own record still says that it is in force', () => {
		const withdrawn = reportOf(facts.withdrawn);
		expect(doneIn(withdrawn)).toEqual([
			{ stage: '3', row: PERSON, value: 'as intended', registerIds: [], basis: [PERFORMED, WITHDRAWN] },
			{ stage: '7', row: PERSON, value: null, registerIds: [], basis: [WITHDRAWN, APPROVED, SIGNED_OFF],
				owedTo: 'a person needs to reconcile the impact of the withdrawn Baseline Acceptance approval (ASR-15)' }
		]);
		expect(cellOf(withdrawn, '7', 'whole run').basis).toContain(PERSON + ': not determined — ' + WITHDRAWN);
		const stale = onState(facts.decisionId, { status: 'EFFECTIVE' })(facts.withdrawn);
		expect(read(stale)).toEqual({ ...performed(), withdrawn: true, baselineSignoffVerified: true });
		expect(reportOf(stale)).toEqual(withdrawn);
	});

	it.each<readonly [what: string, told: Told]>([
		['no criterion of an assessment of the step is answered', ({ requested: [, assessmentId] }) => withoutAnswers(assessmentId)],
		['one criterion is not answered', (on) => withoutEvent(oneAnswer(on))],
		['a criterion is answered as not met, and the assessment says SATISFIED', (on) => onPayload(oneAnswer(on), { result: 'NOT_MET' })]
	])('L17c-7: where %s, the line of its declared policies says that the verdict is not the one its answers give', (_what, told) => {
		expect(cellOf(reportOf(facts.archive), '5b').value).toBe('as intended');
		expect(cellOf(reportOf(told(facts)(facts.archive)), '5b').value).toBe('broke');
	});

	it('L17c-7 (red first): a criterion that is null in its policy’s own record leaves the report whole, and the sign-off alone is not credited', () => {
		const criteria = [...criteriaOf(facts), null];
		expect(doneIn(reportOf(allOf(onPayload(POLICY_CREATED, { criteria }), onState(PROMOTION, { criteria }))(facts.archive)))).toEqual(notSignedOff);
	});

	const unconfirmed = (rows: StoreRows) => withoutEvent(facts.confirmed)(rows);
	const namesNone: Told = (on) => onPayload(on.completed, { outputArtifactIds: [] });
	it.each<readonly [step: string, told: Told, named: boolean]>([
		['whose completion and whose Artifact both name its output', () => (rows) => rows, true],
		['whose Artifact alone is gone from the archive', (on) => withoutObject(on.outputId), true],
		['whose completion alone names no output', namesNone, true],
		['that has no output in the archive', (on) => allOf(withoutObject(on.outputId), namesNone(on)), false]
	])('L17c-7 (red first): a person’s step with no confirmed candidate, %s, is said to be unproved', (_step, told, named) => {
		const expected = named ? namesItsOutput() : unproved('the archive records no output for this unit');
		expect(doneIn(reportOf(allOf(unconfirmed, told(facts))(facts.archive)))).toEqual(expected);
	});

	it('L17c-7 (red first): the whole run cites no finding for a person’s step that the archive does not prove', () => {
		const answered = (unitId: string) => withObject({ id: 'mex_' + unitId, objectType: 'MODEL_EXCHANGE', firstSequence: 1, state: { plane: 'EXECUTION',
			subjectObjectId: unitId, disposition: 'ACCEPTED', parseOutcome: { outcome: 'PARSED', detail: '' } } });
		const report = reportOf(allOf(unconfirmed, answered(facts.work.pwuId), answered(facts.supporting.pwuId))(facts.archive));
		expect(cellOf(report, '7', 'whole run')).toMatchObject({ value: 'broke', registerIds: [], unregistered: true });
		expect(cellOf(report, '7', 'whole run').basis).toEqual(expect.arrayContaining(['delivery: as intended', PERSON + ': broke']));
		expect(renderMarkdown(report)).not.toContain('nothing produced');
	});

	it('L17c-7: every other unit that no model ran for is said to have produced nothing, as before', () => {
		const report = reportOf(unconfirmed(facts.archive));
		expect(doneIn(report, 'delivery')).toEqual(noModelRan('delivery'));
		expect(doneIn(report, 'investigation')).toEqual(noModelRan('investigation', stood('investigation', 'EXECUTING', 'UNASSESSED')));
	});

	const declares = (workDischarge: string | undefined): Told => ({ personTypeId }) => onState(personTypeId, { workDischarge });
	/** The step’s completion with another origin than a person’s Decision. */
	const undecided: Told = ({ archive, completed }) => onPayload(completed, { executionProvenance:
		{ ...eventAt(archive, completed).payload.executionProvenance as Fields, originType: 'USER_INPUT' } });
	it.each<readonly [declared: string, workDischarge: string | undefined]>([
		['a model', 'MODEL'], ['no one', 'UNDECLARED'], ['nothing of it', undefined]
	])('L17c-7: and so is a unit whose type declares %s to do its work, and whose completion records no person’s Decision', (_declared, workDischarge) => {
		expect(doneIn(reportOf(allOf(declares(workDischarge)(facts), undecided(facts))(facts.archive)))).toEqual(noModelRan(PERSON));
	});

	it.each<readonly [type: string, told: Told]>([
		['declares that a model does its work', declares('MODEL')],
		['declares no one', declares('UNDECLARED')],
		['declares nothing of it', declares(undefined)],
		['is not in the archive', (on) => withoutObject(on.personTypeId)],
		['is named by nothing', (on) => onState(on.personId, { pwuTypeId: undefined })]
	])('L17c-7 (red first): a step whose completion records a person’s Decision is a person’s, also where its type %s', (_type, told) => {
		expect(doneIn(reportOf(told(facts)(facts.archive)))).toEqual(namesItsOutput());
	});

	it('L17c-7 (red first): a person’s step whose completion records no Decision is said to have produced nothing where it put out nothing, and there alone', () => {
		expect(doneIn(reportOf(undecided(facts)(facts.archive)))).toEqual(namesItsOutput());
		const putOutNothing = allOf(undecided(facts), namesNone(facts), withoutObject(facts.outputId));
		expect(doneIn(reportOf(putOutNothing(facts.archive)))).toEqual(noModelRan(PERSON));
	});

	/** What the audit finds of a unit’s completions that Begin & Execute did not make. */
	const madeByHand = (report: RunReport, planId: string) => {
		const act = report.audit.acts.find((entry) => entry.act === 'completeStep')!;
		expect(act.verdict).toBe('FOUND');
		return act.found.filter(({ aggregateId }) => aggregateId === planId).map(({ why }) => why);
	};
	it('L17c-7 (red first): the audit still finds that completion, and says of it that it records a person’s Decision', () => {
		const report = reportOf(unconfirmed(facts.archive));
		expect(madeByHand(report, facts.planId)).toEqual(['its completion records a person’s Decision, and ' + NOT_PROVED]);
		expect(madeByHand(report, facts.supporting.planId)).toEqual([expect.stringContaining('not one of Begin & Execute')]);
		expect(madeByHand(reportOf(facts.archive), facts.planId)).toEqual([]);
	});

	const withoutSponsor = (rows: StoreRows) => buildRunReport(rows, lane(), { accountNames: ['fixture-account'] }).report;
	it('L17c-7 (red first): a report that was given no sponsor says that, and not that the archive proves too little', () => {
		const report = withoutSponsor(facts.archive);
		expect(doneIn(report)).toEqual(namesItsOutput(NO_SPONSOR));
		expect(madeByHand(report, facts.planId)).toEqual(['its completion records a person’s Decision, and ' + NO_SPONSOR]);
	});

	/** The two cells that say what a unit’s work and its commands were reviewed by: stage 4 and stage 5a. */
	const reviewedIn = (report: RunReport) => [cellOf(report, '4'), cellOf(report, '5a')];
	const NO_COMMAND = '0 commands became evidence';
	it('L17c-7: the record of a credited Decision is no work product, which a model review or the model floor would cover', () => {
		expect(reviewedIn(reportOf(facts.archive))).toEqual([
			{ stage: '4', row: PERSON, value: 'not reached', registerIds: [], basis: [NO_COMMAND, 'its output is the sponsor’s Decision record, which no model review covers'] },
			{ stage: '5a', row: PERSON, value: 'not reached', registerIds: [], basis: ['the HUMAN judgment named no result subject to the model floor'] }
		]);
	});
	it.each<readonly [why: string, because: string, report: () => RunReport]>([
		['the archive does not prove', NOT_PROVED, () => reportOf(unconfirmed(facts.archive))],
		['no sponsor was given to check', NO_SPONSOR, () => withoutSponsor(facts.archive)],
		['the archive does not prove, and holds no object of,', NOT_PROVED, () => reportOf(allOf(unconfirmed, withoutObject(facts.outputId))(facts.archive))]
	])('L17c-7 (red first): nor is the record of a Decision that %s, and those two stages say why it is not credited', (_why, because, report) => {
		const said = 'its output is recorded as a person’s Decision, which no model review covers, and ' + because;
		expect(reviewedIn(report())).toEqual([
			{ stage: '4', row: PERSON, value: 'broke', registerIds: [], basis: [NO_COMMAND, said], unregistered: true },
			{ stage: '5a', row: PERSON, value: 'broke', registerIds: [], basis: ['the step SUCCEEDED, and ' + said], unregistered: true }
		]);
	});

	/** The admissions of evidence that the audit finds made by hand. */
	const admittedByHandIn = (report: RunReport) => report.audit.acts.find((entry) => entry.act === 'admitEvidence')!.found.map(({ aggregateId }) => aggregateId);
	it('L17c-7 (red first): the admission that the sponsor’s Decision makes of the evidence it weighs is no hand act of the run, and any other is', () => {
		const { work, archive } = facts;
		expect(admittedByHandIn(reportOf(archive))).toEqual([]);
		expect(admittedByHandIn(reportOf(again(facts.admitted, 'after', facts.marked, { aggregateId: 'evd_other' })(archive)))).toEqual(['evd_other']);
		expect(admittedByHandIn(reportOf(unconfirmed(archive))), 'where the report does not credit the Decision').toEqual([work.evidenceId]);
	});
});

describe('L17c-7 what the table of declared verdicts reads a verdict by where its policy was edited in place', () => {
	/** What the table says of this assessment. */
	const lineOf = (rows: StoreRows, [, assessmentId]: Which = facts.assessed, on: Facts = facts) => {
		const { rows: standing, history } = reportOf(rows, lane({}, on), on).declaredVerdicts;
		return [...standing, ...history].find((line) => line.assessmentId === assessmentId);
	};
	/** The assessment as one that reached this verdict on this answer to its last criterion, under a policy that said this too. */
	const concluded = (assessmentState: string, result: string, says: Fields = {}): Told => (on) => allOf(onPayload(POLICY_CREATED, says), onState(PROMOTION, says),
		onPayload(answerTo('BP-09', on.requested[1]), { result }), onPayload(on.assessed, { disposition: assessmentState }), onState(on.requested[1], { assessmentState }));
	const weighing = (on: Facts, severityIfNotMet: string) => ({ criteria: criteriaOf(on).map((criterion) => criterion.id === 'BP-09' ? { ...criterion, severityIfNotMet } : criterion) });
	const evidence = ({ archive }: Facts) => ({ requiredEvidence: stateOf(archive, 'pol_intent_fidelity').requiredEvidence });
	it.each<readonly [mark: string, since: string, value: string, asked: Told, says: (on: Facts) => Fields]>([
		['L17c-7 (red first)', 'gained a criterion', 'as intended', () => (rows) => rows, (on) => ({ criteria: [...criteriaOf(on), { ...criteriaOf(on)[0], id: 'BP-10' }] })],
		['L17c-7 (red first)', 'lost the criterion that decided it', 'as intended', concluded('REJECTED', 'NOT_MET'), (on) => ({ criteria: criteriaOf(on).slice(0, -1) })],
		['L17c-7 (red first)', 'given more weight to the criterion that was not met', 'as intended', (on) => concluded('SATISFIED', 'NOT_MET', weighing(on, 'MATERIAL'))(on),
			(on) => weighing(on, 'CRITICAL')],
		['L17c-7 (red first)', 'stopped asking for the evidence that capped it', 'as intended', (on) => concluded('CONDITIONALLY_SATISFIED', 'MET', evidence(on))(on),
			() => ({ requiredEvidence: [] })],
		['L17c-7 (red first)', 'begun to ask for evidence, which would have capped it', 'broke', concluded('CONDITIONALLY_SATISFIED', 'MET'), evidence],
		['L17c-7', 'begun to ask for evidence, which caps nothing of it', 'as intended', () => (rows) => rows, evidence]
	])('%s: a verdict is read by its policy as it was when the assessment was asked for, where that has since %s', (_mark, _since, value, asked, says) => {
		const recorded = asked(facts)(facts.archive);
		expect(lineOf(recorded)?.value, 'before the edit').toBe(value);
		for (const act of [facts.requested, facts.marked]) expect(lineOf(policySays(says(facts), 'after', act)(recorded)), 'edited after ' + act[0]).toEqual(lineOf(recorded));
	});

	it('L17c-7 (red first): each of two reviews is read by the criteria it was asked for, where the policy was edited between them', () => {
		const on = reruns.edited;
		expect([on.unanswered, on.assessed].map((which) => lineOf(on.archive, which, on)?.criteria)).toEqual([
			{ declared: 9, recorded: 9, answered: 0, undetermined: 9, stipulatedRows: 0 }, { declared: 2, recorded: 2, answered: 2, undetermined: 0, stipulatedRows: 0 }]);
	});

	it('L17c-7 (red first): a review whose policy had no criteria judged nothing, and that it came to no conclusion follows; the table does not say that the store lost them', () => {
		const on = reruns.emptied;
		const NONE = `${PROMOTION}: the policy declares no criterion, so nothing was judged`;
		const [without, withThem] = [on.unanswered, on.assessed].map((which) => lineOf(on.archive, which, on));
		expect(without).toMatchObject({ state: 'INCONCLUSIVE', followsFromAnswers: true, value: 'broke', criteria: { declared: 0, recorded: 0 }, basis: [NONE] });
		expect(withThem).toMatchObject({ state: 'SATISFIED', followsFromAnswers: true, value: 'as intended', criteria: { declared: 9, answered: 9 } });
		expect(lineOf(onState(on.unanswered[1], { assessmentState: 'SATISFIED' })(on.archive), on.unanswered, on), 'a conclusion that nothing gave').toMatchObject(
			{ followsFromAnswers: false, value: 'broke', basis: [NONE, `${PROMOTION}: recorded SATISFIED, and its answers give INCONCLUSIVE`] });
	});

	/** An archive that lost the policy: its acts and its record. */
	const withoutPolicy = (archive: StoreRows): StoreRows => ({ ...archive, events: archive.events.filter(({ aggregateId }) => aggregateId !== PROMOTION),
		objects: archive.objects.filter(({ id }) => id !== PROMOTION) });
	it('L17c-7: a verdict whose policy the archive does not hold cannot be read against its criteria, and the table says so', () => {
		const { archive, requested, assessed } = reruns.emptied;
		const lost = withoutPolicy(archive);
		expect(requested[1], 'arrangement: the credited assessment').toBe(assessed[1]);
		expect(lineOf(lost, reruns.emptied.unanswered, reruns.emptied)).toMatchObject({ state: 'INCONCLUSIVE', followsFromAnswers: false, value: 'broke',
			criteria: { declared: null }, basis: [`${PROMOTION}: the archive holds no criteria of the policy, so the verdict cannot be read against them`] });
	});

	/** What the report’s own table says of an assessment, as the sponsor reads it, after its ID, its unit and its policy. */
	const inTheTable = (rows: StoreRows, [, assessmentId]: Which, on: Facts) => {
		const start = `| ${assessmentId} | ${PERSON} | ${PROMOTION} | `;
		return renderMarkdown(reportOf(rows, lane({}, on), on)).split('\n').find((line) => line.startsWith(start))?.slice(start.length);
	};
	// red first: the reasons stood in the report’s data, and in the line of its stage for a verdict that speaks, and the table gave none of any.
	it('L17c-7 (red first): the table that the sponsor reads says why a verdict is not as intended, also of one that another took the place of', () => {
		const on = reruns.once;
		const all = criteriaOf(on).map(({ id }) => id);
		const replaced = `; history: superseded by ${on.assessed[1]} |`;
		expect(inTheTable(on.archive, on.assessed, on)).toBe('SATISFIED | 9 of 9 | yes | as intended |');
		expect(inTheTable(on.archive, on.unanswered, on)).toBe(`INCONCLUSIVE | 0 of 9 | yes | broke: 9 of 9 criteria not answered (${all.join(', ')})` + replaced);
		const contradicted = onPayload(answerTo('BP-09', on.assessed[1]), { result: 'NOT_MET' })(on.archive);
		expect(inTheTable(contradicted, on.assessed, on)).toBe('SATISFIED | 9 of 9 | no | broke: recorded SATISFIED, and its answers give REJECTED |');
	});
	it('L17c-7 (red first): of a verdict whose policy the archive does not hold the table says that the number of its criteria is not known, and not that it is 0', () => {
		const on = reruns.once;
		const why = 'broke: the archive holds no criteria of the policy, so the verdict cannot be read against them';
		const lost = withoutPolicy(on.archive);
		expect(inTheTable(lost, on.assessed, on)).toBe(`SATISFIED | 9 of an unknown number | no | ${why} |`);
		expect(inTheTable(lost, on.unanswered, on)).toBe(`INCONCLUSIVE | 0 of an unknown number | no | ${why}; history: superseded by ${on.assessed[1]} |`);
	});

	// red first: the rows were counted by the ID of their criterion, so nine criteria of which two share one were eight answered of nine, as intended.
	it('L17c-7 (red first): where an edit gave two criteria of the policy one ID, the row of that ID answers each of them', () => {
		const criteria = criteriaOf(facts).map((criterion) => criterion.id === 'BP-09' ? { ...criterion, id: 'BP-01' } : criterion);
		const both = allOf(onPayload(POLICY_CREATED, { criteria }), onPayload(answerTo('BP-09', facts.requested[1]), { criterionId: 'BP-01' }))(facts.archive);
		expect(lineOf(both)?.criteria).toEqual({ declared: 9, recorded: 9, answered: 9, undetermined: 0, stipulatedRows: 0 });
		expect(inTheTable(both, facts.assessed, facts)).toBe('SATISFIED | 9 of 9 | yes | as intended |');
	});

	it.each<readonly [why: string, told: Told]>([
		['the archive does not identify the creation of its policy', () => onEvent(POLICY_CREATED, { eventId: undefined })],
		['the archive holds no act that asked for the assessment', (on) => withoutEvent(on.requested)]
	])('L17c-7: a verdict is read by its policy as it stands at the end, as before, where %s', (_why, told) => {
		const criteria = criteriaOf(facts).slice(0, 2);
		expect(lineOf(allOf(told(facts), policySays({ criteria }, 'after', facts.marked))(facts.archive))?.criteria.declared).toBe(2);
	});
});

describe('L17c-7 what a unit gained over the archive before its own', () => {
	const archive = (name: string, captures: readonly string[] | null) => ({ name, workspaceTree: null, captures });
	const root = archive('01-root', null);
	const delivery = archive('02-delivery', ['run_a']);
	const gained = (by: string, archives: LaneRows['archives'], order?: Fields) =>
		reportOf(facts.archive, lane({ archives, run: { ...lane().run as Fields, order } })).units.find(({ slug }) => slug === by)?.runs;

	it.each<readonly [order: string, order: Fields | undefined]>([
		['by the lane’s press order', { pressed: ['root', 'delivery'] }],
		['by the units’ own order', undefined]
	])('L17c-7 (red first): over the root’s, it is unknown where that archive is not there, and everything where it lists nothing, %s', (_order, order) => {
		expect(gained('delivery', [root, delivery], order)).toMatchObject({ unrecorded: 1, unknownBecause: null });
		expect(gained('delivery', [delivery], order)).toMatchObject({ unrecorded: null, captured: null,
			unknownBecause: 'there is no archive 01-root, so nothing can be subtracted' });
	});

	const LOST = 'the archive 01-root holds no capture listing, and no checks.json says the run had none, so nothing can be subtracted';
	const outputCopied = { ...root, processOutputRecorded: true };
	it.each<readonly [why: string, archives: LaneRows['archives'], pressed: readonly string[] | undefined]>([
		['whose checks say that output was copied into it, by the lane’s press order', [outputCopied, delivery], ['root', 'delivery']],
		['whose checks say that output was copied into it, by the units’ own order', [outputCopied, delivery], undefined],
		['that was taken after another unit’s', [archive('03-investigation', ['run_a']), root, archive('02-delivery', ['run_a', 'run_b'])],
			['investigation', 'root', 'delivery']]
	])('L17c-7 (red first): over the root’s, it is unknown where that archive lists nothing, %s', (_why, archives, pressed) => {
		expect(gained('delivery', archives, pressed && { pressed })).toMatchObject({ unrecorded: null, captured: null, unknownBecause: LOST });
	});

	it('L17c-7: over the root’s, it is everything where its checks say that nothing was copied into it', () => {
		expect(gained('delivery', [{ ...root, processOutputRecorded: false }, delivery])).toMatchObject({ unrecorded: 1, unknownBecause: null });
	});

	it('L17c-7: over another unit’s, it is unknown where that archive is there and lists nothing', () => {
		expect(gained('investigation', [root, archive('02-delivery', null), archive('03-investigation', ['run_a'])])).toMatchObject({ unrecorded: null,
			unknownBecause: 'the archive 02-delivery holds no capture listing, and no checks.json says the run had none, so nothing can be subtracted' });
	});
});

// ── THE COMMAND LINE ──
// It opens its stores with bun:sqlite, so one bun process reads every case.
interface Folders { readonly run: string; readonly predecessor: string }
type Change = (folders: Folders) => void;
const inLane = (folder: string, ...path: readonly string[]) => join(folder, 'lane', ...path);
const [STORES, INHERITED, FINAL] = [['demo.sqlite', 'demo.sqlite.content.sqlite'], '00-inherited', '06-final'] as const;
const tell = (file: string, value: unknown) => writeFileSync(file, JSON.stringify(value));
const told = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as Fields;
const retell = (file: string, change: Fields) => tell(file, { ...told(file), ...change });
/** Throws where there is nothing to take away. */
const gone = (file: string) => rmSync(file, { recursive: true });

/** Nothing but the archive folder still says that the run was continued. */
const saysNothing: Change = ({ run }) => {
	gone(inLane(run, 'continues.json'));
	retell(inLane(run, 'boot.json'), { continuation: undefined });
	retell(inLane(run, 'run.json'), { continued: undefined });
};
const continuesNone: Change = (folders) => {
	saysNothing(folders);
	gone(inLane(folders.run, 'archive', INHERITED));
};
const itsRecordSays: Change = (folders) => {
	continuesNone(folders);
	retell(inLane(folders.run, 'run.json'), { continued: true });
};
const END = { reason: 'paused-for-person', at: '2026-01-01T01:00:00.000Z' };
const predecessorSays = (record: unknown): Change => ({ predecessor }) => tell(inLane(predecessor, 'run.json'), record);
const cutShort = (file: string): Change => ({ predecessor }) => writeFileSync(inLane(predecessor, file), '{"end":');
const NO_RECEIPT = 'the run was continued, and its receipt lane/continues.json is absent, so what it inherited cannot be told from its own work';
const ANOTHER_END = 'the predecessor lane/run.json end does not match the continuation receipt';

type ToStore = (store: Driver) => unknown;
/** The same run, in each of whose stores this was done to the record besides. */
const stores = (change: ToStore): Change => (folders) => {
	Object.values(folders).forEach(gone);
	writeRuns(folders, change);
};
const judged = ({ personId }: Facts): Which => ['PwuMarkedReady', personId];
/** An act that the sponsor’s step rests on nothing of: the one that proposed the unit of the other work. */
const onOtherWork = ({ supporting }: Facts): Which => ['PwuProposed', supporting.pwuId];
type Chosen = (on: Facts) => Which;
/** One column of the row that holds the act says otherwise than the act’s own text. */
const columnSays = (column: string, value: string, which: Chosen): ToStore => (store) =>
	store.prepare(`UPDATE domain_events SET ${column} = ? WHERE event_id = ?`).run(value, eventAt(facts.archive, which(facts)).eventId!);
/** The own text of the act on other work is another one. */
const textSays = (written: (text: string) => string): ToStore => (store) => {
	const eventId = eventAt(facts.archive, onOtherWork(facts)).eventId!;
	const { payload } = store.prepare('SELECT payload FROM domain_events WHERE event_id = ?').get(eventId) as { readonly payload: string };
	store.prepare('UPDATE domain_events SET payload = ? WHERE event_id = ?').run(written(payload), eventId);
};
const aNull = textSays(() => 'null');
/** One object more, in a row of its first version. */
const anObject = (state: unknown): ToStore => (store) => store.prepare('INSERT INTO professional_work_objects ' +
	"(id, object_type, aggregate_type, revision, semantic_version, state, created_at, updated_at) VALUES ('obj_other','CLAIM','CLAIM',0,1,?,'','')").run(JSON.stringify(state));
const WHOLE = { id: 'obj_other', objectType: 'CLAIM', revision: 0, semanticVersion: 1 };
const REPORTED: readonly (readonly [title: string, change: Change, predecessor: string | undefined, said: () => readonly unknown[]])[] = [
	['L17c-7: a continued run with its receipt is reported, and its sponsor’s step is credited', () => undefined, 'predecessor', () => credited],
	['L17c-7 (red first): a run that continues none is reported, and no sponsor’s step is credited, for it is given no sponsor', continuesNone, undefined,
		() => namesItsOutput(NO_SPONSOR)],
	['L17c-7: an object that says more than the contract of its kind takes nothing away from that', stores(anObject({ ...WHOLE, ofALaterKernel: true })), 'predecessor',
		() => credited],
	// The kernel leaves a newly requested assessment with two revisions (REG-F-782), 1 in its row and 0 in its state, until the assessment's next act.
	['L17c-7 (red first): nor does one whose row gives it another revision than its state', stores(anObject({ ...WHOLE, revision: 1 })), 'predecessor', () => credited]
];
const eventOf = (which: Chosen) => () => `event ${eventAt(facts.archive, which(facts)).sequence} of its log`;
// red first: such a run was reported, at first in full and then without credit for its sponsor’s step, and each look at the report found one more line that still gave it.
const DAMAGED: readonly (readonly [holds: string, change: Change, archive: string, first: () => string])[] = [
	['an act of the sponsor’s whose row gives it another type', stores(columnSays('event_type', 'PwuShapingStarted', judged)), INHERITED, eventOf(judged)],
	['the creation of their policy, whose row gives it another type', stores(columnSays('event_type', 'AssurancePolicyEdited', () => POLICY_CREATED)), INHERITED,
		eventOf(() => POLICY_CREATED)],
	['an act on other work whose row gives it another time', stores(columnSays('recorded_at', '2026-01-01T00:00:00.000Z', onOtherWork)), INHERITED, eventOf(onOtherWork)],
	['a null where an act belongs', stores(aNull), INHERITED, eventOf(onOtherWork)],
	['half the text of an act', stores(textSays((text) => text.slice(0, text.length / 2))), INHERITED, eventOf(onOtherWork)],
	['an act that says nothing', stores(textSays((text) => JSON.stringify({ ...JSON.parse(text) as Fields, payload: null }))), INHERITED, eventOf(onOtherWork)],
	['an object whose state is nothing', stores(anObject(null)), INHERITED, () => 'object obj_other'],
	['an object whose row gives it another version than its state', stores(anObject({ ...WHOLE, semanticVersion: 2 })), INHERITED, () => 'object obj_other'],
	['two such acts', stores((store) => [columnSays('event_type', 'PwuShapingStarted', judged), aNull].forEach((change) => change(store))), INHERITED, eventOf(onOtherWork)],
	['such an act in its last archive alone', ({ run }) => stored(inLane(run, 'archive', FINAL, STORES[0]), aNull), FINAL, eventOf(onOtherWork)],
	['such an act, and that continues none', (folders) => [stores(aNull), continuesNone].forEach((change) => change(folders)), FINAL, eventOf(onOtherWork)]
];
const REFUSED: readonly (readonly [title: string, change: Change, refusal: string])[] = [
	['L17c-7 (red first): a run whose own record alone says that it was continued is refused for its missing receipt', itsRecordSays, NO_RECEIPT],
	['L17c-7 (red first): a run whose own record says in any other way that it was continued is refused for its missing receipt', (folders) => {
		continuesNone(folders);
		retell(inLane(folders.run, 'run.json'), { continued: 'yes' });
	}, NO_RECEIPT],
	['L17c-7 (red first): a copy of a continued run without its boot record, its receipt and what it inherited is refused for its missing receipt', (folders) => {
		itsRecordSays(folders);
		gone(inLane(folders.run, 'boot.json'));
	}, NO_RECEIPT],
	['L17c-7 (red first): a continued run without its receipt is refused before either of its stores is read', (folders) => {
		itsRecordSays(folders);
		for (const store of STORES) truncateSync(inLane(folders.run, 'archive', FINAL, store), 100);
	}, NO_RECEIPT],
	['L17c-7 (red first): a run whose boot record alone says that it continues one is refused for its missing receipt', (folders) => {
		const { continuation } = told(inLane(folders.run, 'boot.json'));
		continuesNone(folders);
		retell(inLane(folders.run, 'boot.json'), { continuation });
	}, NO_RECEIPT],
	['L17c-7 (red first): a run whose linked archive folder alone holds what it inherited is refused for its missing receipt', (folders) => {
		saysNothing(folders);
		renameSync(inLane(folders.run, 'archive'), join(folders.run, 'elsewhere'));
		symlinkSync(join(folders.run, 'elsewhere'), inLane(folders.run, 'archive'), 'junction');
	}, NO_RECEIPT],
	['L17c-7 (red first): a continued run whose predecessor’s record is absent is refused for that',
		({ predecessor }) => gone(inLane(predecessor, 'run.json')), 'the predecessor lane/run.json is absent'],
	['L17c-7 (red first): a continued run whose predecessor’s record cannot be read is refused for that',
		cutShort('run.json'), 'predecessor lane/run.json is not readable JSON: SyntaxError'],
	['L17c-7: a continued run whose predecessor’s boot record cannot be read is refused for that',
		cutShort('boot.json'), 'predecessor lane/boot.json is not readable JSON: SyntaxError'],
	['L17c-7: a continued run whose predecessor ended for another reason is refused for that',
		predecessorSays({ end: { ...END, reason: 'complete' } }), ANOTHER_END],
	['L17c-7: a continued run whose predecessor ended at another time is refused for that',
		predecessorSays({ end: { ...END, at: '2026-01-01T02:00:00.000Z' } }), ANOTHER_END],
	['L17c-7: a continued run whose predecessor’s record holds no end is refused for that', predecessorSays({}), ANOTHER_END],
	['L17c-7: a continued run whose predecessor’s record holds nothing is refused for that', predecessorSays(null), ANOTHER_END]
];

type Driver = ReturnType<typeof createSqliteDriver>;
/** A store as the lane archives one: closed, with a rollback journal. */
function stored(file: string, write: (store: Driver) => void): void {
	const store = createSqliteDriver(file);
	try {
		store.exec('BEGIN');
		write(store);
		store.exec('COMMIT');
		store.exec('PRAGMA journal_mode = DELETE');
	} finally {
		store.close();
	}
}
/** The archive of the pages as a continued run’s last, as what that run inherited, and as the last of the run it continues. */
function writeRuns({ run, predecessor }: Folders, alter: (store: Driver) => unknown = () => undefined): void {
	const [final, inherited, before] = [inLane(run, 'archive', FINAL), inLane(run, 'archive', INHERITED), inLane(predecessor, 'archive', FINAL)];
	for (const path of [final, inherited, before]) mkdirSync(path, { recursive: true });
	const { objects, events, content } = facts.archive;
	stored(join(final, STORES[0]), (store) => {
		store.exec(SCHEMA_SQL);
		putObjects(store, objects, '');
		const event = store.prepare('INSERT INTO domain_events (event_id, event_type, aggregate_type, aggregate_id, aggregate_revision, correlation_id, ' +
			'causation_id, command_id, occurred_at, recorded_at, payload) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
		for (const row of envelopes)
			event.run(...['eventId', 'eventType', 'aggregateType', 'aggregateId', 'aggregateRevision', 'correlationId', 'causationId', 'commandId', 'occurredAt', 'recordedAt']
				.map((field) => row[field] ?? null), JSON.stringify(row));
		alter(store);
	});
	stored(join(final, STORES[1]), (store) => {
		store.exec('CREATE TABLE artifact_content ' +
			'(storage_key TEXT PRIMARY KEY, content_hash TEXT NOT NULL, byte_size INTEGER NOT NULL, purged INTEGER NOT NULL, bytes TEXT)');
		const put = store.prepare('INSERT INTO artifact_content VALUES (?,?,?,0,?)');
		for (const row of content ?? []) put.run(row.storageKey, row.contentHash, row.byteSize, facts.content.get(row.storageKey));
	});
	const sha256 = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex');
	const files = STORES.map((path) => ({ path, sha256: sha256(readFileSync(join(final, path))) }));
	for (const sealed of [inherited, before]) {
		cpSync(final, sealed, { recursive: true });
		tell(join(sealed, 'introspect.json'), {});
		tell(join(sealed, 'checks.json'), { archivedFiles: files, introspectSha256: sha256('{}') });
	}
	const { pwaId, undertakingId } = facts;
	const { run: ofRun, boot: ofBoot } = lane();
	tell(inLane(predecessor, 'run.json'), { end: END });
	tell(inLane(predecessor, 'boot.json'), ofBoot);
	writeFileSync(inLane(run, 'posts.jsonl'), '');
	tell(inLane(run, 'run.json'), { ...ofRun as Fields, continued: true });
	tell(inLane(run, 'boot.json'), { ...ofBoot as Fields, continuation: { predecessorId: 'predecessor', pwaId, undertakingId,
		inheritedEventCutoff: { eventCount: events.length, lastEventId: events.at(-1)?.eventId } } });
	tell(inLane(run, 'continues.json'), { version: 1, predecessor: { runFolder: predecessor, end: END }, pwaId, undertakingId,
		files: files.map((file) => ({ ...file, verification: 'recorded' })) });
}

let folder = '';
const foldersOf = (name: string): Folders => ({ run: join(folder, name, 'run'), predecessor: join(folder, name, 'predecessor') });
const runReports = (script: string) => spawnSync('bun', ['--eval', script], { encoding: 'utf8', timeout: 120_000 });
let ran: ReturnType<typeof runReports> | undefined;

describe('L17c-7 what the report’s command line refuses of a continued run', () => {
	const cases = [...REPORTED, ...REFUSED, ...DAMAGED];
	beforeAll(() => {
		folder = mkdtempSync(join(tmpdir(), 'l17c7-'));
		writeRuns(foldersOf('written'));
		const runs = cases.map(([, change], index) => {
			const folders = foldersOf('case-' + index);
			cpSync(join(folder, 'written'), join(folder, 'case-' + index), { recursive: true });
			retell(inLane(folders.run, 'continues.json'), { predecessor: { runFolder: folders.predecessor, end: END } });
			change(folders);
			return folders.run;
		});
		ran = runReports([
			`import { main } from ${JSON.stringify(new URL('../scripts/phase7/run-report.ts', import.meta.url).href)};`,
			`process.stdout.write(JSON.stringify(${JSON.stringify(runs)}.map((run) => {`,
			"	let out = '';",
			'	try {',
			"		return { code: main([run], (text) => { out += text; }, ['fixture-account']), out };",
			'	} catch (error) {',
			'		return { code: null, out: out + String(error) };',
			'	}',
			'})));'
		].join('\n'));
	}, 120_000);
	afterAll(() => {
		if (folder !== '') rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
	});
	/** What the one bun process said of a case. Each test asks here, so a process that broke down fails each of them, with its own words. */
	const outcomeOf = (index: number) => {
		expect(ran?.status, ran?.stderr).toBe(0);
		const outcomes = JSON.parse(ran?.stdout ?? '') as readonly { readonly code: number | null; readonly out: string }[];
		return { code: outcomes[index]?.code, out: outcomes[index]?.out, written: inLane(foldersOf('case-' + index).run, 'report') };
	};

	it.each(REPORTED.map(([title, , ...said], index) => [title, index, ...said] as const))('%s', (_title, index, predecessor, said) => {
		const { code, out, written } = outcomeOf(index);
		expect(out).toContain('wrote lane/report/');
		expect(code).toBe(0);
		const report = JSON.parse(readFileSync(join(written, 'report.json'), 'utf8')) as RunReport;
		expect(report.run.continuedFrom?.predecessorId).toBe(predecessor);
		expect(doneIn(report)).toEqual(said());
	});

	/** Nothing was written of this case, and this is all that the command said. */
	const isRefused = (index: number, refusal: string) => {
		const { code, out, written } = outcomeOf(index);
		expect(out).toBe('phase7/run-report — refused, and nothing was written: ' + refusal + '\n');
		expect(code).toBe(2);
		expect(existsSync(written)).toBe(false);
	};
	it.each(REFUSED.map(([title, , refusal], index) => [title, REPORTED.length + index, refusal] as const))('%s', (_title, index, refusal) => isRefused(index, refusal));
	it.each(DAMAGED.map(([holds, , ...names], index) => [holds, REPORTED.length + REFUSED.length + index, ...names] as const))(
		'L17c-7 (red first): a run whose archive holds %s is refused, and the refusal names the first record that the archive does not vouch for',
		(_holds, index, archive, first) => isRefused(index, `the archive ${archive} does not vouch for ${first()}`));
});
