// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2026-12-19 (`REG-D-240` (4) and (6)) — SIGNING OFF BASELINE ACCEPTANCE: the sponsor alone, on
// their own recorded approval of the exact release candidate. Each case is a record the Workbench's own acts made (`person-record.testing.ts`), pressed
// through the page's own actions. The declared reviewer is the real one, and only the program it would start is answered for: its calls are recorded as any
// review's are, and nothing is started.
import { vi } from 'vitest';

const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	vi.stubEnv('JPWB_ASSURANCE_TOOL', 'agy');
	vi.stubEnv('JPWB_JUDGE_MODEL', 'fixture-judge-model');
	return issued;
});
/** What each declared review was given, what happens while one runs, and the policies whose reviewer gives no answer, or finds one criterion not met. */
const reviewer = vi.hoisted(() => ({
	given: [] as { readonly subject: AssuranceSubject; readonly input: ReasoningReviewInput }[],
	meanwhile: undefined as (() => unknown) | undefined,
	silent: new Set<string | undefined>(),
	against: new Set<string | undefined>()
}));
vi.mock('../assurance/index.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../assurance/index.js')>();
	const { TEST_INDICATIONS } = await import('../assurance/indications.testing.js');
	const print = async (prompt: string) => {
		await reviewer.meanwhile?.();
		const policyId = reviewer.given.at(-1)?.input.declaredPolicy?.policyId;
		if (reviewer.silent.has(policyId)) throw new Error('The program gave no answer.');
		const failedAt = reviewer.against.has(policyId) ? 0 : -1;
		const findings = [...prompt.matchAll(/^- ([A-Za-z0-9_-]+): .* \[if unmet: [A-Z]+\]$/gm)].map(([, id], at) =>
			({ criterionId: id, failed: at === failedAt, statement: at === failedAt ? 'It names no version.' : 'met' }));
		return JSON.stringify({ findings, recommendation: failedAt === 0 ? 'REJECTED' : 'SATISFIED', residualUncertainty: [] });
	};
	return {
		...actual,
		createDeclaredPolicyReviewer: (options: Parameters<typeof actual.createDeclaredPolicyReviewer>[0]) => {
			const real = actual.createDeclaredPolicyReviewer({ ...options, print, indications: TEST_INDICATIONS });
			const review: typeof real.review = (subject, input) => {
				reviewer.given.push({ subject, input });
				return real.review(subject, input);
			};
			return { validatorId: real.validatorId, review };
		}
	};
});

import { readFileSync } from 'node:fs';
import type { AssuranceSubject, Deliverable, ReasoningReviewInput } from '@janumipwb/rph-assurance';
import { getObject } from '@janumipwb/rph-engine';
import { render } from 'svelte/server';
import { writable } from 'svelte/store';
import { beforeEach, describe, expect, it } from 'vitest';
import { confirmedNativePersonBaselineVerifier, qualifyPersonDecision } from '../../../../../../scripts/phase7/person-decision-reader.js';
import { actions, load } from '../../../routes/undertakings/[id]/+page.server.js';
import { THEME_CONTEXT } from '../../theme.js';
import { recordStagePart, STAGE_PART } from '../assurance/assurance-stage-records.js';
import { RERUN_DECLARED_REVIEWS } from '../assurance/declared-policy-signoff.js';
import { DEMO_EVIDENCE_REQUIREMENT_ID, DEMO_POLICY_ID, DEMO_POLICY_PAYLOAD, DEMO_POLICY_VERSION } from '../assurance/demo-policy.js';
import { noProgramsDirectory } from '../assurance/no-programs.testing.js';
import { actingActor } from '../identity.js';
import { EXECUTION_TENANT_PREFIX, stageRecordDepsOf, type Step } from '../stage-deps.js';
import { getArtifactStore, getEngine, mintUiId, uiSession, type SponsorSession } from '../workbench.js';
import { chg } from './begin-execute-steps.js';
import { actionEvent } from './begin-execute.testing.js';
import { recordDeliverableView } from './deliverable-view.js';
import {
	archiveOf, assessed, DELIVERY_TEXT, onPolicy, openPersonStep, performed, promotionPolicyOn, recorded, recordOf, wordsIn
} from './person-record.testing.js';
import { PERSON_DECISION_ARTIFACT_TYPE } from './person-step.js';
import { pressedAtEachReading } from './recorded-meanwhile.testing.js';
import { DECLARED_RERUN_RATIONALE_REQUIRED, RERUN_DECLARED_REVIEWS_CITATION } from './recovery-authority.js';

vi.stubEnv('PATH', noProgramsDirectory());

type Opened = Awaited<ReturnType<typeof openPersonStep>>;
type Act = 'beginExecute' | 'recordAssurance' | 'markSatisfied' | 'rerunDeclaredReviews' | 'recordBlockingFinding' | 'abandonPwu' | 'proposeEvidence' | 'admitEvidence' | 'submitEvidence' |
	'createPersonReleaseCandidate' | 'confirmPersonReleaseCandidate' | 'recordPersonDecision' | 'sendWorkBack';
type Fields = Readonly<Record<string, unknown>>;
interface Press {
	/** The session the request was admitted under: the sponsor's unless another is given; `ordinary` was not admitted as the sponsor's. */
	readonly session?: SponsorSession | 'ordinary';
	readonly undertakingId?: string;
	readonly fields?: Readonly<Record<string, string>>;
}

/** One press of a page's action on a unit, the person's step unless another is named: its answer, what it recorded and how many reviews it asked for. */
async function press(step: Opened, act: Act, { session = step.sponsor, undertakingId = step.undertakingId, fields = {} }: Press = {}) {
	const body = new FormData();
	for (const [name, value] of Object.entries({ pwuId: step.personId, ...fields })) body.set(name, value);
	const [before, asked] = [step.engine.readAllEvents().length, reviewer.given.length];
	const answer: unknown = await actions[act]({
		request: new Request('http://localhost/undertakings/x?/' + act, { method: 'POST', body }), params: { id: undertakingId }, setHeaders: () => undefined,
		locals: { sponsorSession: session === 'ordinary' ? { ok: false, code: 'RPH_AUTHORITY_INSUFFICIENT' } : { ok: true, session } }
	} as never);
	return { answer, events: step.engine.readAllEvents().slice(before), reviews: reviewer.given.length - asked };
}
/** The page's data, as it is loaded for the sponsor's session or for the ordinary one. */
const shownTo = ({ undertakingId, sponsor: session }: Opened, whose: 'sponsor' | 'ordinary') => load({
	params: { id: undertakingId },
	locals: { sponsorSession: whose === 'sponsor' ? { ok: true, session } : { ok: false, code: 'RPH_AUTHORITY_INSUFFICIENT' } }
} as never);
const refusal = (status: number, error: unknown) => ({ answer: expect.objectContaining({ status, data: { error } }), events: [], reviews: 0 });

/** While `act` runs, the engine reads these recorded objects with some fields told otherwise; what is recorded stays as it is. */
async function whileTold<T>({ engine }: Opened, told: Readonly<Record<string, Fields>>, act: () => Promise<T>): Promise<T> {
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

/** While `act` runs, something else is recorded at each of its first reads of the content store, as many as `reads` says. */
async function movedAtARead<T>(act: () => T | Promise<T>, reads = 1): Promise<T> {
	const store = getArtifactStore();
	const read = store.get.bind(store);
	let made = 0;
	const moving = vi.spyOn(store, 'get').mockImplementation(async (key) => {
		if (made++ < reads) anotherAct();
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

/** While `act` runs, the content store no longer has one of its texts. */
async function whileLost<T>(lost: unknown, act: () => T | Promise<T>): Promise<T> {
	const store = getArtifactStore();
	const read = store.get.bind(store);
	const reading = vi.spyOn(store, 'get').mockImplementation(async (key) => (key === lost ? undefined : read(key)));
	try {
		return await act();
	} finally {
		reading.mockRestore();
	}
}

const NOTE = { evidenceType: 'OBSERVATION', scope: 'the unit', contentUri: 'urn:fixture:note' };
/** Evidence proposed by another act than the page's. */
const proposedElsewhere = (evidenceId: string): Step => ['ProposeEvidence', 'EVIDENCE', evidenceId, {
	evidenceId, evidenceType: NOTE.evidenceType, contentReference: { uri: NOTE.contentUri },
	producedBy: { actorId: 'actor_other', actorType: 'HUMAN', displayName: 'Another' }, scope: NOTE.scope, limitations: [],
	capturedAt: '2026-12-24T00:00:00.000Z', supportsClaimIds: [], contradictsClaimIds: []
}];
/** Something recorded by another act: evidence proposed beside the step. */
const anotherAct = () => recorded('another act', [proposedElsewhere(mintUiId('evd'))]);
/** The sponsor's session, something else recorded just before it writes by `write`. */
const movedBefore = ({ sponsor }: Opened, write: 'dispatchBatch' | 'dispatchAssuranceBatch'): SponsorSession => ({
	...sponsor,
	[write]: (...batch: readonly unknown[]) => {
		anotherAct();
		return (sponsor[write] as (...given: readonly unknown[]) => unknown)(...batch);
	}
});
const MOVED = 'Nothing was recorded: something else was recorded meanwhile. The page now shows the record as it is: press again if the button is still there.';
/** The same of an act whose reviews had run: their calls are recorded. */
const NO_VERDICT = 'No verdict was recorded: something else was recorded meanwhile. The page now shows the record as it is: press again if the button is still there.';

const PROMOTION = 'pol_baseline_promotion';
const INTENT = 'pol_intent_preservation';
/** A policy of the catalog whose criteria are all MATERIAL: one of them not met leaves its verdict conditional. */
const HISTORY = 'pol_historical_consistency';
const SIGN_OFFS = ['recordAssurance', 'rerunDeclaredReviews', 'markSatisfied'] as const;
const NOT_ASSESSED =
	'No green without assurance: ChangePwuState: ChangePwuState previousState UNDER_ASSURANCE does not match current EXECUTING (stale)';
const NEEDS_APPROVAL =
	'Baseline Acceptance needs the sponsor’s own recorded approval of the exact confirmed candidate. A step they rejected can only be abandoned.';
/** What is said of a step whose approval is recorded, where what was approved is not as it was. */
const NO_LONGER_HOLDS = 'The sponsor’s approval of this step is recorded, but what it rests on was changed, replaced or lost since: the delivery, a unit that the ' +
	'delivery belongs to, the release candidate, or the stored text of the delivery or of the Decision. The step cannot be signed off. The sponsor can abandon it.';
/** What is said of an approved step that its declared reviews left with no act that leads on. */
const leftAt = (assurance: string) => `The sponsor approved this step, but its declared reviews left its assurance at ${assurance}, and none of them can be asked again. ` +
	'The step cannot be signed off. The sponsor can abandon it. The Assurance tab shows what each review found.';
/** What is said where a declared policy asks for an independence that nothing recorded of who did the work could show. */
const unshowable = (policyId: string, independence: string) => 'No review of this unit is asked, because its verdict could not be recorded: ' +
	`${policyId} asks for the independence ${independence}, and the record of who did the work names nothing that could show it. The policy can be edited on the PWA page.`;
const NEEDS_POLICY = 'Baseline Acceptance needs the Baseline Promotion policy in force, with a HUMAN evaluator. A suspended policy can be activated again on the PWA ' +
	'page; where a new version has replaced it, only an Undertaking of the PWA’s next version can use that one.';
const CHANGED = 'The step, the sponsor’s approval, or what the reviews were asked or shown, changed while they ran. Reload the Undertaking: it shows what is open now.';
/** What is said of a step whose record never stood still while it was read. */
const NEVER_AT_REST = 'Something else was recorded each time this step was read. Reload the Undertaking: it shows what is open now.';
/** What each act of the sign-off says of a step that was accepted, abandoned or replaced. */
const closed = (state: string) => refusal(409, `The sign-off is no longer open on this step, which is now ${state}. Reload the Undertaking.`);
const SPONSORS_OWN = 'Baseline Acceptance uses the sponsor’s decision and assurance for the confirmed candidate.';

/** The step told to declare these policies: its type's list, and the unit's own. */
const governedBy = ({ personTypeId, personId }: Opened, ...policyIds: readonly string[]): Readonly<Record<string, Fields>> =>
	({ [personTypeId]: { requiredAssurancePolicyIds: policyIds }, [personId]: { assurancePolicyIds: policyIds } });

/** Whom an act was recorded under. */
const by = ({ actorId, actorType, executionInstanceId }: SponsorSession['actor']) => expect.objectContaining({ actorId, actorType, executionInstanceId });
/** What happened, by the kinds of event: the reviews' own calls as one kind. */
const kindsOf = ({ events }: Awaited<ReturnType<typeof press>>) =>
	[...new Set(events.map(({ eventType, aggregateType }) => (aggregateType === 'MODEL_EXCHANGE' ? aggregateType : eventType)))].sort();

/** The work a declared review was given: the delivery, the acceptance record under its unit's title, and whatever else. */
function workGiven({ content }: ReasoningReviewInput) {
	const { workProducts: [delivered, own, ...others], ...nothingElse } = JSON.parse(content) as { workProducts: { workUnit: string; workProduct: string }[] };
	const shown = JSON.parse(own!.workProduct) as { readonly assessments: readonly Fields[] } & Fields;
	return { delivered, unit: own!.workUnit, shown, rest: { others, ...nothingElse } };
}

const AGENT = { actorId: 'agent-x', actorType: 'AGENT', displayName: 'Authoring Agent' };
const MODEL = { ...AGENT, modelId: 'model-x' };
/** What `run` gives while the record says that this actor performed the work of the unit beside the step. */
async function whileDoneBy<T>({ engine, supporting: { planId } }: Opened, executedBy: Fields, run: () => Promise<T>): Promise<T> {
	const read = engine.readAllEvents.bind(engine);
	const named = vi.spyOn(engine, 'readAllEvents').mockImplementation(() => read().map((event) =>
		event.eventType === 'ExecutionStepSucceeded' && event.aggregateId === planId
			? { ...event, payload: { ...(event.payload as object), executionProvenance: { originType: 'DERIVED', executedBy } } } : event));
	try {
		return await run();
	} finally {
		named.mockRestore();
	}
}

/** The sponsor's Decision on the step as the run report verifies it, from an archive of what the page's acts recorded. */
async function credited({ engine, undertakingId, personId: pwuId, sponsor: { actor } }: Opened) {
	const rows = archiveOf(await recordOf(engine));
	const plans = new Set(rows.objects.filter(({ objectType, state }) => objectType === 'EXECUTION_PLAN' && state.workUnitId === pwuId).map(({ id }) => id));
	const success = rows.events.find(({ eventType, aggregateId }) => eventType === 'ExecutionStepSucceeded' && plans.has(aggregateId))!;
	const sponsor = { actorId: actor.actorId, actorType: 'HUMAN', executionInstanceId: actor.executionInstanceId! } as const;
	return qualifyPersonDecision(rows, success.eventId!, { undertakingId, pwuId }, sponsor,
		confirmedNativePersonBaselineVerifier(rows, { sponsor, undertakingId, undertakingSemanticVersion: engine.loadObject(undertakingId)!.semanticVersion }));
}

/** Evidence the ordinary session proposes, admits and submits to an assessment of a unit, which it opens for it. */
async function submittedEvidence(step: Opened, pwuId: string) {
	const ordinary = (act: Act, fields: Readonly<Record<string, string>>) => press(step, act, { session: 'ordinary', fields: { pwuId, ...fields } });
	const opened = await ordinary('proposeEvidence', NOTE);
	const idOf = (type: string) => String(opened.events.find(({ eventType }) => eventType === type)?.aggregateId);
	const [evidenceId, pendingId] = [idOf('EvidenceProposed'), idOf('AssuranceAssessmentRequested')];
	expect((await ordinary('admitEvidence', { evidenceId })).answer).toEqual({ advanced: 'evidence-admitted' });
	expect((await ordinary('submitEvidence', { evidenceId })).answer).toEqual({ advanced: 'evidence-submitted' });
	return { evidenceId, pendingId };
}

/** Evidence submitted to an open assessment of the step itself, which the page's form and act do not take: recorded by the engine's own commands. */
function submittedToTheStep({ personId }: Opened) {
	const [assessmentId, evidenceId] = [mintUiId('asm'), mintUiId('evd')];
	recorded('evidence is submitted to an assessment of the step', [
		['RequestAssuranceAssessment', 'ASSURANCE_ASSESSMENT', assessmentId, { assessmentId, assurancePolicyId: DEMO_POLICY_ID, policyVersion: DEMO_POLICY_VERSION,
			subjectObjectIds: [personId], subjectSemanticVersions: { [personId]: 1 }, claimIds: [] }],
		proposedElsewhere(evidenceId),
		['AdmitEvidence', 'EVIDENCE', evidenceId, { admissibilityAssessmentId: assessmentId, admittedScope: NOTE.scope, admittedClaimIds: [] }],
		['SubmitEvidenceForAssessment', 'ASSURANCE_ASSESSMENT', assessmentId, { evidenceId, satisfiesRequirementId: DEMO_EVIDENCE_REQUIREMENT_ID }]
	]);
	return assessmentId;
}

beforeEach(() => {
	reviewer.given.length = 0;
	reviewer.meanwhile = undefined;
	reviewer.silent.clear();
	reviewer.against.clear();
});

describe('L17c-7 (D79) — who may sign off Baseline Acceptance, and on what', () => {
	// One approved step serves each case that records nothing; it is made again where the engine was reset, or something was recorded, since.
	let step: Opened;
	let recordedEvents = -1;
	beforeEach(async () => {
		if (recordedEvents >= 0 && step.engine === getEngine() && step.engine.readAllEvents().length === recordedEvents) return;
		step = await openPersonStep(presentation);
		await step.judge();
		recordedEvents = step.engine.readAllEvents().length;
	});

	it.each(SIGN_OFFS)('L17c-7: %s is the sponsor’s alone', async (act) => {
		expect(await press(step, act, { session: 'ordinary' })).toEqual(refusal(403, 'Only the admitted sponsor may sign off Baseline Acceptance.'));
	});

	it.each([...SIGN_OFFS, 'recordBlockingFinding'] as const)('L17c-7: %s is refused where no unit is named', async (act) => {
		expect(await press(step, act, { fields: { pwuId: '', statement: 'It does not hold.' } })).toEqual(refusal(400, 'Missing PWU.'));
	});

	// red first: a replaced step was taken for an ordinary unit without work, under any session, an abandoned one gave a different answer to each act, and
	// Mark Satisfied said of an accepted one that it had no assurance.
	it.each(['SUPERSEDED', 'ABANDONED', 'SATISFIED', 'RECOMPOSED', 'BASELINED'])('L17c-7 (red first): each act of the sign-off says of an approved step that is now %s that it is no longer open', async (workLifecycleState) => {
		await whileTold(step, { [step.personId]: { workLifecycleState } }, async () => {
			for (const act of SIGN_OFFS) {
				expect(await press(step, act, { fields: { rationale: 'Ask again.' } }), act).toEqual(closed(workLifecycleState));
				expect(await press(step, act, { session: 'ordinary', fields: { rationale: 'Ask again.' } }), act)
					.toEqual(refusal(403, 'Only the admitted sponsor may sign off Baseline Acceptance.'));
			}
		});
	});

	it.each(SIGN_OFFS)('L17c-7: %s is refused for a step of another Undertaking', async (act) => {
		expect(await press(step, act, { undertakingId: 'und_other' })).toEqual(refusal(409, NEEDS_APPROVAL));
	});

	it.each([
		['the Baseline Promotion policy asks for another agent', (_: Opened) => ({ [PROMOTION]: { independenceRequirement: 'DIFFERENT_AGENT' } })],
		['the Baseline Promotion policy is suspended', () => ({ [PROMOTION]: { status: 'SUSPENDED' } })],
		['no policy governs the step', (step: Opened) => governedBy(step)],
		['another policy asks for a person in its place', (step: Opened) => ({ ...governedBy(step, INTENT), [INTENT]: { independenceRequirement: 'HUMAN' } })],
		['another policy asks for a person and Baseline Promotion does not', (step: Opened) => ({
			...governedBy(step, PROMOTION, INTENT), [INTENT]: { independenceRequirement: 'HUMAN' }, [PROMOTION]: { independenceRequirement: 'DIFFERENT_AGENT' } })]
	] as const)('L17c-7 (red first): the sign-off asks for no review and is refused where %s, and Mark Satisfied asks for no policy', async (_when, told) => {
		expect(await whileTold(step, told(step), () => press(step, 'recordAssurance'))).toEqual(refusal(409, NEEDS_POLICY));
		// No review is asked for there, so what refuses it is that the step is not assessed yet.
		expect(await whileTold(step, told(step), () => press(step, 'markSatisfied'))).toEqual(refusal(400, NOT_ASSESSED));
	});

	it('L17c-7: Mark Satisfied is refused before the step is assessed', async () => {
		expect(await press(step, 'markSatisfied')).toEqual(refusal(400, NOT_ASSESSED));
	});

	it.each([
		['the sponsor’s session', undefined],
		['the ordinary session', 'ordinary']
	] as const)('L17c-7: under %s the step takes no blocking finding', async (_whose, session) => {
		expect(await press(step, 'recordBlockingFinding', { session, fields: { statement: 'It does not hold.' } })).toEqual(refusal(409, SPONSORS_OWN));
	});

	it('L17c-7 (red first): the sponsor’s re-run of its declared reviews asks why, and is refused where none was asked yet', async () => {
		expect(await press(step, 'rerunDeclaredReviews')).toEqual(refusal(400, DECLARED_RERUN_RATIONALE_REQUIRED));
		expect(await press(step, 'rerunDeclaredReviews', { fields: { rationale: 'Ask again.' } })).toEqual(refusal(400,
			expect.stringMatching(/^Re-running the declared reviews refused: the unit is EXECUTING with its assurance UNASSESSED/)));
	});

	// A person's Decision is no work product, so the ordinary sign-off of such a unit finds nothing to review, and says so.
	it.each([
		['a person’s step of another type', ({ personTypeId }: Opened) => ({ [personTypeId]: { pwuKind: 'REQUIREMENT_DEFINITION' } })],
		['a Baseline Acceptance that is no person’s step', ({ personTypeId }: Opened) => ({ [personTypeId]: { workDischarge: 'UNDECLARED' } })]
	] as const)('L17c-7: %s keeps the ordinary sign-off, finding and re-run', async (_which, told) => {
		await whileTold(step, told(step), async () => {
			const session = 'ordinary';
			expect(await press(step, 'recordAssurance', { session })).toEqual(refusal(400, expect.stringMatching(
				/^The declared policies cannot be reviewed: Baseline Acceptance is judged over its own work, and it holds no work product and no command/)));
			expect(await press(step, 'markSatisfied', { session })).toEqual(refusal(400, NOT_ASSESSED));
			expect(await press(step, 'recordBlockingFinding', { session }))
				.toEqual(refusal(400, 'A blocking finding must say what is wrong — the statement is the finding.'));
			expect(await press(step, 'rerunDeclaredReviews', { session })).toEqual(refusal(400, DECLARED_RERUN_RATIONALE_REQUIRED));
		});
	});
});

describe('L17c-7 (D79) — no sign-off without the sponsor’s approval', () => {
	it.each([
		['before the sponsor’s Decision', async () => undefined],
		['after the sponsor’s rejection', async (step: Opened) => { await step.judge({ decisionType: 'REJECTION' }); }]
	] as const)('L17c-7: neither the sign-off nor a re-run of its reviews is done %s', async (_when, decide) => {
		const step = await openPersonStep(presentation);
		await decide(step);
		for (const act of SIGN_OFFS) expect(await press(step, act), act).toEqual(refusal(409, NEEDS_APPROVAL));
	});
});

describe('L17c-7 (D79) — the sponsor’s sign-off of the approved candidate', () => {
	let step: Opened;
	let decisionId: string;
	beforeEach(async () => {
		step = await openPersonStep(presentation);
		({ decisionId } = await step.judge());
	});
	const assessmentsOf = (events: Awaited<ReturnType<typeof press>>['events']) =>
		events.filter(({ eventType }) => eventType === 'AssuranceAssessmentCompleted').map(({ aggregateId, actor, payload }) => ({
			actor, state: getObject(step.engine, aggregateId)!, considered: (payload as { evidenceConsideredIds?: unknown }).evidenceConsideredIds
		}));
	const unit = () => getObject(step.engine, step.personId);

	it('L17c-7: Record Assurance and then Mark Satisfied are done, the sponsor recorded as evaluator and producer', async () => {
		const { sponsor, personId, work } = step;
		const sponsorHere = by(sponsor.actor);
		const assured = await press(step, 'recordAssurance');
		expect(assured).toMatchObject({ answer: { advanced: 'assured' }, reviews: 1 });
		expect(assessmentsOf(assured.events)).toEqual([DEMO_POLICY_ID, PROMOTION].map((assurancePolicyId) => ({
			actor: sponsorHere,
			state: expect.objectContaining({
				assurancePolicyId, assessmentState: 'SATISFIED', evaluator: sponsorHere, producer: sponsorHere, subjectObjectIds: [personId],
				subjectSemanticVersions: { [personId]: 1 }
			}),
			// red first: the sponsor's own demonstration assessment said that no evidence was considered.
			considered: [work.evidenceId]
		})));
		expect(unit()).toMatchObject({ workLifecycleState: 'UNDER_ASSURANCE', executionState: 'SUCCEEDED', assuranceState: 'SATISFIED' });
		expect(assured.events.filter(({ eventType }) => eventType === 'AssuranceEvaluatorSelected').map(({ actor, payload }) => ({ actor, payload })))
			.toEqual([DEMO_POLICY_ID, PROMOTION].map(() => ({ actor: sponsorHere, payload: expect.objectContaining({ evaluator: sponsorHere }) })));
		// The review's own calls were recorded while it ran, and did not refuse the batch.
		const exchanges = assured.events.filter(({ aggregateType }) => aggregateType === 'MODEL_EXCHANGE');
		expect(exchanges.length).toBeGreaterThan(0);
		expect(assured.events.slice(0, exchanges.length)).toEqual(exchanges);

		const marked = await press(step, 'markSatisfied');
		expect(marked).toEqual({
			answer: { advanced: 'satisfied' }, reviews: 0,
			events: [expect.objectContaining({ eventType: 'PwuStateChanged', aggregateId: personId, actor: sponsorHere })]
		});
		expect(unit()).toMatchObject({ workLifecycleState: 'SATISFIED', assuranceState: 'SATISFIED' });
		for (const act of SIGN_OFFS) expect(await press(step, act, { fields: { rationale: 'Ask again.' } }), act + ', pressed again').toEqual(closed('SATISFIED'));
	});

	// red first: a page that was read before the step was accepted still offered the act, which ended the accepted step.
	it('L17c-7 (red first): once the sponsor has marked the step satisfied, Abandon ends it no more, and it stands as it was accepted', async () => {
		for (const act of ['recordAssurance', 'markSatisfied'] as const) expect((await press(step, act)).answer, act).toEqual({ advanced: expect.any(String) });
		const accepted = unit();
		expect(await press(step, 'abandonPwu', { fields: { reason: 'No longer wanted.' } }))
			.toEqual(refusal(409, 'This step can no longer be abandoned: it is now SATISFIED. Reload the Undertaking.'));
		expect(accepted, 'arrangement').toMatchObject({ workLifecycleState: 'SATISFIED', assuranceState: 'SATISFIED' });
		expect(unit()).toEqual(accepted);
	});

	it('L17c-7: where its own review finds a criterion not met the step is rejected under the sponsor’s name, and only their Abandon is left to them', async () => {
		reviewer.against.add(PROMOTION);
		const sponsorHere = by(step.sponsor.actor);
		const refused = await press(step, 'recordAssurance');
		expect(refused).toMatchObject({ reviews: 1, answer: { status: 400, data: { error: expect.stringMatching(
			/did not conclude in this PWU's favour: pol_baseline_promotion reached REJECTED\. .* this PWU's assurance is REJECTED/) } } });
		const [, promotion] = assessmentsOf(refused.events);
		expect(promotion).toMatchObject({ actor: sponsorHere, state: { assurancePolicyId: PROMOTION, assessmentState: 'REJECTED', evaluator: sponsorHere } });
		expect(refused.events.filter(({ eventType }) => eventType === 'AssuranceObservationRecorded').map(({ actor, payload }) => ({ actor, payload })))
			.toEqual([{ actor: sponsorHere, payload: expect.objectContaining({ findingCode: 'BP-01', statement: 'It names no version.' }) }]);
		expect(unit()).toMatchObject({ workLifecycleState: 'UNDER_ASSURANCE', assuranceState: 'REJECTED' });

		reviewer.against.clear();
		// red first: the reviewer was asked again, and only then did the kernel refuse.
		const reviewsSoFar = reviewer.given.length;
		expect(await press(step, 'recordAssurance'), 'it is signed off once').toEqual(refusal(409,
			'Record Assurance is no longer open on this step, which is now UNDER_ASSURANCE. Reload the Undertaking.'));
		expect(reviewer.given, 'and no review is asked for it').toHaveLength(reviewsSoFar);
		expect(await press(step, 'markSatisfied')).toEqual(refusal(400,
			expect.stringMatching(/^No green without assurance: ChangePwuState: Illegal transition on PWU\.assuranceState: REJECTED -> SATISFIED/)));
		expect(await press(step, 'rerunDeclaredReviews', { fields: { rationale: 'Ask again.' } })).toEqual(refusal(400,
			expect.stringMatching(/^Re-running the declared reviews refused: a declared review concluded against the work \(pol_baseline_promotion REJECTED\)/)));
		expect(unit()).toMatchObject({ workLifecycleState: 'UNDER_ASSURANCE', assuranceState: 'REJECTED' });
		expect((await press(step, 'abandonPwu', { fields: { reason: 'The release names no version.' } })).answer).toEqual({ advanced: 'abandoned' });
		expect(unit()).toMatchObject({ workLifecycleState: 'ABANDONED' });
	});

	it('L17c-7: a policy that asks for an independent reviewer is assessed by that reviewer, over the sponsor as producer', async () => {
		const { answer, events, reviews } = await whileTold(step, governedBy(step, PROMOTION, INTENT), () => press(step, 'recordAssurance'));
		expect({ answer, reviews }).toEqual({ answer: { advanced: 'assured' }, reviews: 2 });
		const intent = assessmentsOf(events).find(({ state }) => state.assurancePolicyId === INTENT);
		expect(intent).toMatchObject({
			actor: { actorId: 'assurance-reviewer-1' },
			state: { assessmentState: 'SATISFIED', evaluator: { actorId: 'agy', modelId: 'fixture-judge-model' }, producer: { actorId: step.sponsor.actor.actorId } }
		});
	});

	it('L17c-7 (red first): evidence the ordinary session submitted to an assessment of the step is not read into the sponsor’s own', async () => {
		const pendingId = submittedToTheStep(step);
		const pending = getObject(step.engine, pendingId);

		const assured = await press(step, 'recordAssurance');
		expect(assured.answer).toEqual({ advanced: 'assured' });
		expect(assessmentsOf(assured.events).map(({ considered }) => considered)).toEqual([[step.work.evidenceId], [step.work.evidenceId]]);
		expect(assured.events.map(({ aggregateId }) => aggregateId)).not.toContain(pendingId);
		expect(getObject(step.engine, pendingId), 'the ordinary session’s assessment stays as it was').toEqual(pending);
		expect((await press(step, 'markSatisfied')).answer).toEqual({ advanced: 'satisfied' });
	});

	// The reviewers were given the record in the instruction, of which they are shown 4,000 characters, and never the sponsor's residual risks; and then how to
	// read it there, among words that the prompt says are not the host's.
	it('L17c-7 (red first): the reviewers are given the delivery and the acceptance record as work, and the step’s purpose alone as the instruction', async () => {
		const { engine, personId, work, baselineId } = step;
		const ofTheStep = assessed(engine, [personId]);
		expect((await press(step, 'recordAssurance')).answer).toEqual({ advanced: 'assured' });

		const [review, ...more] = reviewer.given;
		expect(more).toEqual([]);
		expect(review!.subject).toMatchObject({ subjectId: personId, isAiProduced: false, producer: { actorType: 'HUMAN', agentId: step.sponsor.actor.actorId } });
		const { prompt, content, declaredInstruction, declaredAcceptanceOf } = review!.input;
		expect({ declaredInstruction, declaredAcceptanceOf }).toEqual({ declaredInstruction: 'UNIT_PURPOSE', declaredAcceptanceOf: 'Delivery' });
		const { shown, ...given } = workGiven(review!.input);
		expect(given).toEqual({
			delivered: { workUnit: 'Delivery', workProduct: DELIVERY_TEXT }, unit: 'Baseline Acceptance', rest: { others: [], commands: [], files: [], sequence: [] }
		});
		expect(shown).toMatchObject({
			step: personId, candidate: { id: baselineId }, delivery: { artifactId: work.artifactId },
			decision: { id: decisionId, residualRisks: 'Only the fixture was judged.' }, assessmentsOfEarlierWork: []
		});
		expect(shown.assessments.slice(0, -1)).toEqual([ofTheStep]);

		expect(prompt, 'the Undertaking’s statement follows the purpose').toMatch(/^Judge the delivery\.\n\n[^]*Fixture Undertaking/);
		expect(prompt, 'what the host says of the work is no part of it').not.toMatch(/release candidate|acceptance record/);
		expect(prompt + content, 'the sponsor’s argument is not theirs to judge').not.toContain('The delivery meets its criteria.');
	});

	it('L17c-7 (red first): a record of other work, made while the reviews run, costs the sponsor no review', async () => {
		reviewer.meanwhile = anotherAct;
		const assured = await press(step, 'recordAssurance');
		expect(assured).toMatchObject({ answer: { advanced: 'assured' }, reviews: 1 });
		expect(kindsOf(assured)).toContain('EvidenceProposed');
		expect(unit()).toMatchObject({ workLifecycleState: 'UNDER_ASSURANCE', assuranceState: 'SATISFIED' });
	});

	// red first: each said that the sponsor's own recorded approval is missing.
	it.each([1, 8])('L17c-7 (red first): both acts of the sign-off are taken where something else is recorded at the first reads of the approval: %i of them', async (reads) => {
		for (const [act, advanced] of [['recordAssurance', 'assured'], ['markSatisfied', 'satisfied']] as const) {
			const pressed = await movedAtARead(() => press(step, act), reads);
			expect(pressed.answer, act).toEqual({ advanced });
			expect(kindsOf(pressed), act).toContain('EvidenceProposed');
		}
	});

	it('L17c-7 (red first): an act of the sign-off says that the record never stood still, not that the approval is missing, and records nothing', async () => {
		for (const act of SIGN_OFFS) {
			const pressed = await movedAtARead(() => press(step, act, { fields: { rationale: 'Ask again.' } }), Infinity);
			expect(pressed, act).toMatchObject({ answer: { status: 409, data: { error: NEVER_AT_REST } }, reviews: 0 });
			expect(kindsOf(pressed), act).toEqual(['EvidenceProposed']);
		}
	});

	// red first: the paid reviews were lost, and the answer said that the approval, or what the reviews were asked or shown, had changed.
	it.each([
		[1, { advanced: 'assured' }], [8, { advanced: 'assured' }],
		[Infinity, expect.objectContaining({ status: 400, data: { error: 'Assurance failed: ' + NEVER_AT_REST } })]
	])('L17c-7 (red first): the sign-off reads the approval again after the reviews where something else is recorded at the first reads of it: %d of them', async (reads, answer) => {
		const store = getArtifactStore();
		const read = store.get.bind(store);
		let made = 0;
		reviewer.meanwhile = () => {
			vi.spyOn(store, 'get').mockImplementation(async (key) => {
				if (made++ < reads) anotherAct();
				return read(key);
			});
		};
		expect((await press(step, 'recordAssurance').finally(() => vi.mocked(store.get).mockRestore())).answer).toEqual(answer);
		expect(made, 'arrangement: the content store was read after the review').toBeGreaterThan(0);
	});

	it.each([
		['the delivery is assessed again', () => { assessed(step.engine, [step.work.pwuId]); },
			['AssuranceAssessmentCompleted', 'AssuranceAssessmentRequested', 'AssuranceObservationRecorded']],
		['the sponsor’s approval is revoked', () => {
			const { ok } = step.sponsor.dispatchBatch([{ commandType: 'RevokeDecision', targetAggregateType: 'DECISION', targetAggregateId: decisionId,
				payload: { revocationRationale: 'Judged too soon.' } }], step.engine.readAllEvents().length);
			expect(ok, 'arrangement: the revocation').toBe(true);
		}, ['DecisionRevoked']]
	] as const)('L17c-7 (red first): the sign-off is refused whole, saying why, where %s while the reviews run', async (_when, meanwhile, recordedThen) => {
		reviewer.meanwhile = meanwhile;
		const refused = await press(step, 'recordAssurance');
		expect(refused).toMatchObject({ reviews: 1, answer: { status: 400, data: { error: 'Assurance failed: ' + CHANGED } } });
		expect(kindsOf(refused)).toEqual(expect.arrayContaining(['MODEL_EXCHANGE', ...recordedThen]));
		expect(kindsOf(refused)).not.toContain('PwuStateChanged');
		expect(unit()).toMatchObject({ workLifecycleState: 'EXECUTING', assuranceState: 'UNASSESSED' });
	});

	it('L17c-7: where the delivery’s unit is abandoned while the reviews run, the sign-off says that something changed while they ran', async () => {
		reviewer.meanwhile = async () => {
			expect((await press(step, 'abandonPwu', { session: 'ordinary', fields: { pwuId: step.work.pwuId } })).answer, 'arrangement').toEqual({ advanced: 'abandoned' });
		};
		const refused = await press(step, 'recordAssurance');
		expect(refused).toMatchObject({ reviews: 1, answer: { status: 400, data: { error: 'Assurance failed: ' + CHANGED } } });
		expect(unit()).toMatchObject({ workLifecycleState: 'EXECUTING', assuranceState: 'UNASSESSED' });
	});

	const submitted = () => recorded('the candidate is submitted for its own review', [['SubmitBaselineForReview', 'BASELINE', step.baselineId, {}]]);
	it('L17c-7 (red first): the approval stands when the candidate goes on to its own review before the sign-off, and the reviewers are told where it stands', async () => {
		submitted();
		expect((await press(step, 'recordAssurance')).answer).toEqual({ advanced: 'assured' });
		expect(reviewer.given[0]!.input.content).toContain('\\"status\\":\\"UNDER_REVIEW\\"');
		expect((await press(step, 'markSatisfied')).answer).toEqual({ advanced: 'satisfied' });
	});

	it('L17c-7 (red first): the approval stands when the candidate goes on to its own review between the two presses', async () => {
		expect((await press(step, 'recordAssurance')).answer).toEqual({ advanced: 'assured' });
		submitted();
		expect((await press(step, 'markSatisfied')).answer).toEqual({ advanced: 'satisfied' });
	});

	it.each([
		['APPROVED', { advanced: 'assured' }],
		['AUTHORITATIVE', { advanced: 'assured' }],
		['SUPERSEDED', expect.objectContaining({ status: 409, data: { error: NO_LONGER_HOLDS } })],
		['REVOKED', expect.objectContaining({ status: 409, data: { error: NO_LONGER_HOLDS } })],
		['DRAFT', expect.objectContaining({ status: 409, data: { error: NO_LONGER_HOLDS } })]
	] as const)('L17c-7: with its candidate %s, the approval gives the answer its promotion leaves it', async (status, answer) => {
		expect((await whileTold(step, { [step.baselineId]: { status } }, () => press(step, 'recordAssurance'))).answer).toEqual(answer);
	});

	it.each([
		['recordAssurance', 'dispatchAssuranceBatch', 'Assurance failed: ' + NO_VERDICT],
		// red first: it began with "No green without assurance", though the step's assurance is there.
		['markSatisfied', 'dispatchBatch', MOVED]
	] as const)('L17c-7: something recorded just before the write of %s refuses it whole', async (act, write, error) => {
		if (act === 'markSatisfied') expect((await press(step, 'recordAssurance')).answer).toEqual({ advanced: 'assured' });
		const before = unit();
		const { answer, events } = await press(step, act, { session: movedBefore(step, write) });
		expect(answer).toMatchObject({ status: 400, data: { error } });
		expect(events.filter(({ aggregateType }) => aggregateType !== 'MODEL_EXCHANGE').map(({ eventType }) => eventType)).toEqual(['EvidenceProposed']);
		expect(unit()).toEqual(before);
	});
});

describe('L17c-7 (D79) — what the reviewers of Baseline Acceptance are shown of the work it accepts', () => {
	// red first: it was listed as a judgement of earlier work, since redone, because the evidence had opened it before the work was done.
	it('L17c-7 (red first): the delivery’s acceptance is listed as its own where evidence had opened that assessment before the work', async () => {
		let openedId: string | undefined;
		const step = await openPersonStep(presentation, { beforeTheWork: async (pwuId) => {
			expect(await actions.proposeEvidence(actionEvent('proposeEvidence', { pwuId, ...NOTE }) as never)).toEqual({ advanced: 'evidence-proposed' });
			openedId = getEngine().readAllEvents().findLast(({ eventType }) => eventType === 'AssuranceAssessmentRequested')?.aggregateId;
			return {};
		} });
		await step.judge();
		expect((await press(step, 'recordAssurance')).answer).toEqual({ advanced: 'assured' });
		expect(workGiven(reviewer.given[0]!.input).shown).toMatchObject({
			assessments: [{ id: openedId, policy: DEMO_POLICY_ID, state: 'SATISFIED', subjects: { [step.work.pwuId]: 1 } }], assessmentsOfEarlierWork: []
		});
	});

	/** What the delivery's unit did, as its completion recorded it: the command it ran, the file it changed and its step's acts. */
	const RAN = { command: ['node', '--test', 'a test.js'], exitCode: 1, timedOut: false };
	const DELIVERED: Deliverable = {
		afterTry: 1, files: [{ path: 'delivery.md', change: 'ADDED', content: DELIVERY_TEXT }],
		sequence: { droppedRuns: 0, recordedLimit: 32, acts: [
			{ try: 1, ordinal: 1, kind: 'WRITE', path: 'delivery.md' }, { try: 1, ordinal: 2, kind: 'RUN', argv: RAN.command, exitCode: 1, timedOut: false }] }
	};
	/** The step approved over a delivery whose unit ran that command and, unless none was kept, has a record of its files and acts. */
	async function approvedOver(kept: Partial<Deliverable> | 'none kept') {
		let recordKey = '';
		const step = await openPersonStep(presentation, { beforeTheWork: async () => {
			if (kept === 'none kept') return { ran: RAN };
			const deliverableView = await recordDeliverableView(getArtifactStore(), EXECUTION_TENANT_PREFIX,
				{ attemptKey: mintUiId('step') + '#1', try: 1, deliverable: { ...DELIVERED, ...kept } });
			recordKey = deliverableView.storageKey;
			return { ran: { ...RAN, deliverableView }, structuredResult: { deliverableView } };
		} });
		await step.judge();
		return { step, recordKey };
	}

	// red first: they took nearly all of the delivery's share of the room, and on a recorded run its reviewers saw 276 of its 23,157 characters.
	it.each([
		['with its files and acts on the record', {}], ['whose work was run again', { workRerun: true }], ['of whose files and acts no record was kept', 'none kept']
	] as const)('L17c-7 (red first): the reviewers are told that what the delivery’s unit did is not listed, of a unit %s', async (_which, kept) => {
		const { step } = await approvedOver(kept);
		expect((await press(step, 'recordAssurance')).answer).toEqual({ advanced: 'assured' });
		const { input } = reviewer.given[0]!;
		const { delivered, rest, shown } = workGiven(input);
		expect(delivered).toEqual({ workUnit: 'Delivery', workProduct: DELIVERY_TEXT });
		expect(rest).toEqual({ others: [], commands: [], files: [], sequence: [] });
		expect(input.declaredAcceptanceOf).toBe('Delivery');
		expect(input).not.toHaveProperty('declaredUnitsWithoutDeliverable');
		expect(input).not.toHaveProperty('declaredWorkRerun');
		expect(shown.consideredCommands, 'the command the sponsor considered is in the record').toMatchObject([{ command: '["node","--test","a test.js"]', ended: 'exit 1' }]);
	});

	// red first: the sign-off was refused, though nothing its reviewers are shown rests on that record.
	it('L17c-7 (red first): a lost record of the files and acts of the delivery’s unit holds no sign-off up', async () => {
		const { step, recordKey } = await approvedOver({});
		const store = getArtifactStore();
		const read = store.get.bind(store);
		const reading = vi.spyOn(store, 'get').mockImplementation(async (key) => (key === recordKey ? undefined : read(key)));
		try {
			for (const act of ['recordAssurance', 'markSatisfied'] as const) expect((await press(step, act)).answer, act).toEqual({ advanced: expect.any(String) });
		} finally {
			reading.mockRestore();
		}
	});
});

describe('L17c-7 (D79) — the evidence beside Baseline Acceptance', () => {
	const NONE_OF_ITS_OWN = 'Baseline Acceptance takes no evidence of its own: the sponsor chooses the evidence of their Decision from what the work’s own units ' +
		'recorded.';
	/** The units the page's evidence form offers the ordinary session, and the one whose open assessment its Admit and Submit name. */
	async function shown({ undertakingId }: Opened) {
		const locals = { sponsorSession: { ok: false, code: 'RPH_AUTHORITY_INSUFFICIENT' } };
		const { pwuList, evidenceSubjectPwuId } = await load({ params: { id: undertakingId }, locals } as never) as {
			readonly pwuList: readonly { readonly title: string; readonly takesEvidence: boolean }[]; readonly evidenceSubjectPwuId: string };
		return { offered: pwuList.filter(({ takesEvidence }) => takesEvidence).map(({ title }) => title).sort(), evidenceSubjectPwuId };
	}

	// red first: it opened an assessment of the step, which no act closes.
	it('L17c-7 (red first): the step takes no evidence whatever its state, under either session, and the form does not offer it', async () => {
		const step = await openPersonStep(presentation);
		for (const workLifecycleState of ['PROPOSED', 'EXECUTING', 'UNDER_ASSURANCE', 'SATISFIED', 'ABANDONED', 'SUPERSEDED'])
			await whileTold(step, { [step.personId]: { workLifecycleState } }, async () => {
				for (const session of [undefined, 'ordinary'] as const)
					expect(await press(step, 'proposeEvidence', { session, fields: NOTE }), workLifecycleState).toEqual(refusal(409, NONE_OF_ITS_OWN));
				expect((await shown(step)).offered, workLifecycleState).toEqual(['Delivery', 'Investigation', 'Realization']);
			});
	});

	it.each([
		['a person’s step of another type', { pwuKind: 'REQUIREMENT_DEFINITION' }],
		['a Baseline Acceptance that is no person’s step', { workDischarge: 'UNDECLARED' }]
	])('L17c-7: %s takes evidence as any unit does, and the form offers it', async (_which, told) => {
		const step = await openPersonStep(presentation);
		await whileTold(step, { [step.personTypeId]: told }, async () => {
			expect((await shown(step)).offered).toContain('Baseline Acceptance');
			expect((await press(step, 'proposeEvidence', { session: 'ordinary', fields: NOTE })).answer).toEqual({ advanced: 'evidence-proposed' });
			expect((await shown(step)).evidenceSubjectPwuId).toBe(step.personId);
		});
	});

	it('L17c-7 (red first): the evidence form lists the units that take evidence, and no other', () => {
		const markup = readFileSync(new URL('../../../routes/undertakings/[id]/+page.svelte', import.meta.url), 'utf8');
		const form = markup.slice(markup.indexOf('action="?/proposeEvidence"'));
		expect(form.slice(0, form.indexOf('</select>')).match(/\{#each .*\}/g)).toEqual(['{#each data.pwuList.filter((p) => p.takesEvidence) as p (p.id)}']);
	});

	// red first: the page's own Admit and Submit sent it to the step's assessment, and the other unit was signed off as if nothing had been submitted.
	it.each([
		['some was proposed on the step before', (step: Opened) => press(step, 'proposeEvidence', { session: 'ordinary', fields: NOTE })],
		['an older record holds an open assessment of the step', async (step: Opened) => submittedToTheStep(step)]
	])('L17c-7 (red first): evidence proposed for another unit goes to that unit’s own assessment, though %s', async (_which, before) => {
		const step = await openPersonStep(presentation);
		await step.judge();
		const { pwuId } = step.supporting;
		const ordinary = (act: Act, fields: Readonly<Record<string, string>> = {}) => press(step, act, { session: 'ordinary', fields });
		await before(step);
		for (const act of ['recordAssurance', 'markSatisfied'] as const) expect((await press(step, act)).answer, act).toEqual({ advanced: expect.any(String) });

		const proposed = await ordinary('proposeEvidence', { ...NOTE, pwuId });
		const evidenceId = String(proposed.events.find(({ eventType }) => eventType === 'EvidenceProposed')?.aggregateId);
		for (const act of ['admitEvidence', 'submitEvidence'] as const) {
			const { evidenceSubjectPwuId } = await shown(step);
			expect(evidenceSubjectPwuId, act).toBe(pwuId);
			expect((await ordinary(act, { evidenceId, pwuId: evidenceSubjectPwuId })).answer).toEqual({ advanced: expect.any(String) });
		}
		const { answer, events } = await ordinary('recordAssurance', { pwuId });
		expect(answer).toEqual({ advanced: 'assured' });
		expect(events.find(({ eventType }) => eventType === 'AssuranceAssessmentCompleted')).toMatchObject({ payload: { evidenceConsideredIds: [evidenceId] } });
	});

	it('L17c-7: evidence that the record does not hold is not admitted, though the unit’s assessment is open', async () => {
		const step = await openPersonStep(presentation);
		const about = { session: 'ordinary', fields: { ...NOTE, pwuId: step.supporting.pwuId } } as const;
		expect((await press(step, 'proposeEvidence', about)).answer).toEqual({ advanced: 'evidence-proposed' });
		const sent = { ...about, fields: { ...about.fields, evidenceId: 'evd_other' } };
		expect(await press(step, 'admitEvidence', sent)).toEqual(refusal(400, expect.stringMatching(/^Admission refused: AdmitEvidence: /)));
	});

	// red first: a form opened before, which still names the step, sent it there.
	it('L17c-7 (red first): an assessment that an older record holds open on the step takes no more evidence', async () => {
		const step = await openPersonStep(presentation);
		submittedToTheStep(step);
		const evidenceId = mintUiId('evd');
		recorded('evidence is proposed', [proposedElsewhere(evidenceId)]);
		const sent = { session: 'ordinary', fields: { evidenceId } } as const;
		expect(await press(step, 'admitEvidence', sent)).toEqual(refusal(400, 'No open assessment to admit this evidence to. Propose evidence first.'));
		expect(await press(step, 'submitEvidence', sent)).toEqual(refusal(400, 'No open assessment to submit this evidence to.'));
	});
});

describe('L17c-7 (D79, amended 2026-12-24) — a declared review of the step that did not conclude is asked again by the sponsor', () => {
	const WHY = 'The reviewer gave no answer the first time.';
	const stateOf = ({ engine, personId }: Opened) => getObject(engine, personId);
	/** The step approved, two policies governing it, and the reviewer of `silent` silent at the first sign-off; `then` is what follows. */
	async function leftUnderAssessment(silent: string, then: (step: Opened, approvalId: string) => Promise<void>) {
		const step = await openPersonStep(presentation);
		const { decisionId } = await step.judge();
		await whileTold(step, governedBy(step, PROMOTION, INTENT), async () => {
			reviewer.silent.add(silent);
			const { answer } = await press(step, 'recordAssurance');
			expect(answer, 'arrangement').toMatchObject({ status: 400, data: { error: expect.stringContaining(silent + ' reached INCONCLUSIVE') } });
			expect(stateOf(step), 'arrangement').toMatchObject({ workLifecycleState: 'UNDER_ASSURANCE', assuranceState: 'ASSESSING' });
			reviewer.silent.clear();
			await then(step, decisionId);
		});
	}

	// red first: every session was refused, and with Abandon refused too nothing could move the step again.
	it.each([PROMOTION, INTENT])('L17c-7 (red first): %s alone is asked again, on the sponsor’s Decision and over the same work, and the step can be satisfied', async (silent) => {
		await leftUnderAssessment(silent, async (step, approvalId) => {
			const first = reviewer.given.find(({ input }) => input.declaredPolicy?.policyId === silent)!;
			const again = await press(step, 'rerunDeclaredReviews', { fields: { rationale: WHY } });
			expect(again).toMatchObject({ answer: { advanced: 'declared-reviews-rerun' }, reviews: 1 });
			const { subject, input } = reviewer.given.at(-1)!;
			expect(input.declaredPolicy?.policyId).toBe(silent);
			const [before, now] = [workGiven(first.input), workGiven(input)];
			expect({ subject, ...now, shown: undefined }).toEqual({ subject: first.subject, ...before, shown: undefined });
			// What the first sign-off recorded stands in the record now, before what stood there; nothing else in it moved.
			const added = now.shown.assessments.slice(0, -before.shown.assessments.length);
			expect({ ...now.shown, assessments: [...added, ...before.shown.assessments] }).toEqual(now.shown);
			expect({ ...now.shown, assessments: [] }).toEqual({ ...before.shown, assessments: [] });
			expect(now.shown).toMatchObject({ decision: { id: approvalId } });
			expect(Object.fromEntries(added.map(({ policy, state, subjects }) => [policy, [state, subjects]]))).toEqual(Object.fromEntries(
				[DEMO_POLICY_ID, PROMOTION, INTENT].map((policy) => [policy, [policy === silent ? 'INCONCLUSIVE' : 'SATISFIED', { [step.personId]: 1 }]])));

			const sponsorHere = by(step.sponsor.actor);
			const decision = again.events.find(({ eventType }) => eventType === 'DecisionEffective')!;
			expect(decision.actor).toEqual(sponsorHere);
			expect(getObject(step.engine, decision.aggregateId)).toMatchObject({
				decisionType: 'REPLAN', selectedOption: RERUN_DECLARED_REVIEWS, authority: sponsorHere, rationale: WHY + '\n\n' + RERUN_DECLARED_REVIEWS_CITATION
			});
			const [completed, ...more] = again.events.filter(({ eventType }) => eventType === 'AssuranceAssessmentCompleted');
			expect(more).toEqual([]);
			expect(completed!.payload).toMatchObject({ evidenceConsideredIds: [step.work.evidenceId] });
			expect(getObject(step.engine, completed!.aggregateId)).toMatchObject({ assurancePolicyId: silent, assessmentState: 'SATISFIED', producer: sponsorHere });
			expect(stateOf(step)).toMatchObject({ workLifecycleState: 'UNDER_ASSURANCE', assuranceState: 'SATISFIED' });

			expect((await press(step, 'markSatisfied')).answer).toEqual({ advanced: 'satisfied' });
			expect(stateOf(step)).toMatchObject({ workLifecycleState: 'SATISFIED' });
			expect(await credited(step), 'the run report credits a sign-off the sponsor finished by a re-run')
				.toMatchObject({ decisionId: approvalId, decisionType: 'APPROVAL', baselineSignoffVerified: true });
		});
	});

	// red first: it was told that the step's own assessments were still to be recorded, beside those the first sign-off recorded, its own policy's among them.
	it('L17c-7 (red first): the review asked again is given the first one’s instruction and is told the same of the work, the INCONCLUSIVE one beside it', async () => {
		await leftUnderAssessment(PROMOTION, async (step) => {
			expect((await press(step, 'rerunDeclaredReviews', { fields: { rationale: WHY } })).answer).toEqual({ advanced: 'declared-reviews-rerun' });
			const [first, again, ...more] = reviewer.given.filter(({ input }) => input.declaredPolicy?.policyId === PROMOTION).map(({ input }) => input);
			expect(more).toEqual([]);
			expect([again!.prompt, again!.declaredAcceptanceOf]).toEqual([first!.prompt, 'Delivery']);
			expect(workGiven(again!).shown.assessments.filter(({ policy }) => policy === PROMOTION)).toEqual([expect.objectContaining({ state: 'INCONCLUSIVE' })]);
		});
	});

	// red first: it said that the sponsor's own recorded approval is missing.
	it.each([1, 8])('L17c-7 (red first): the re-run is taken where something else is recorded at the first reads of the approval: %i of them', async (reads) => {
		await leftUnderAssessment(PROMOTION, async (step) => {
			expect((await movedAtARead(() => press(step, 'rerunDeclaredReviews', { fields: { rationale: WHY } }), reads)).answer)
				.toEqual({ advanced: 'declared-reviews-rerun' });
		});
	});

	it('L17c-7 (red first): the re-run says where the record never stood still once its review had answered', async () => {
		await leftUnderAssessment(PROMOTION, async (step) => {
			const store = getArtifactStore();
			const read = store.get.bind(store);
			reviewer.meanwhile = () => {
				vi.spyOn(store, 'get').mockImplementation(async (key) => {
					anotherAct();
					return read(key);
				});
			};
			const refused = await press(step, 'rerunDeclaredReviews', { fields: { rationale: WHY } }).finally(() => vi.mocked(store.get).mockRestore());
			expect(refused).toMatchObject({ reviews: 1, answer: { status: 400, data: { error: 'Re-running the declared reviews failed: ' + NEVER_AT_REST } } });
			expect(stateOf(step)).toMatchObject({ workLifecycleState: 'UNDER_ASSURANCE', assuranceState: 'ASSESSING' });
		});
	});

	it('L17c-7 (red first): the re-run says that no verdict was recorded where something else was recorded just before its write', async () => {
		await leftUnderAssessment(PROMOTION, async (step) => {
			const refused = await press(step, 'rerunDeclaredReviews', { session: movedBefore(step, 'dispatchAssuranceBatch'), fields: { rationale: WHY } });
			expect(refused).toMatchObject({ reviews: 1, answer: { status: 400, data: { error: 'Re-running the declared reviews failed: ' + NO_VERDICT } } });
			expect(kindsOf(refused)).toEqual(['EvidenceProposed', 'MODEL_EXCHANGE']);
			expect(stateOf(step)).toMatchObject({ workLifecycleState: 'UNDER_ASSURANCE', assuranceState: 'ASSESSING' });
		});
	});

	it('L17c-7: the re-run is the sponsor’s alone, and is refused whole where the approval is revoked while the review runs', async () => {
		await leftUnderAssessment(PROMOTION, async (step, approvalId) => {
			expect(await press(step, 'rerunDeclaredReviews', { session: 'ordinary', fields: { rationale: WHY } }))
				.toEqual(refusal(403, 'Only the admitted sponsor may sign off Baseline Acceptance.'));
			reviewer.meanwhile = () => {
				step.sponsor.dispatchBatch([{ commandType: 'RevokeDecision', targetAggregateType: 'DECISION', targetAggregateId: approvalId,
					payload: { revocationRationale: 'Judged too soon.' } }], step.engine.readAllEvents().length);
			};
			const refused = await press(step, 'rerunDeclaredReviews', { fields: { rationale: WHY } });
			expect(refused.answer).toMatchObject({ status: 400, data: { error: 'Re-running the declared reviews failed: ' + CHANGED } });
			expect(kindsOf(refused)).toEqual(['DecisionRevoked', 'MODEL_EXCHANGE']);
			expect(stateOf(step)).toMatchObject({ workLifecycleState: 'UNDER_ASSURANCE', assuranceState: 'ASSESSING' });
		});
	});

	// red first: the assessment and the sponsor's Decision to ask again were recorded on the abandoned step, and the answer said its re-run is offered again.
	it('L17c-7 (red first): the re-run records nothing on a step the sponsor abandons while the review runs', async () => {
		await leftUnderAssessment(PROMOTION, async (step) => {
			reviewer.silent.add(PROMOTION);
			reviewer.meanwhile = async () => {
				reviewer.meanwhile = undefined;
				expect((await press(step, 'abandonPwu', { fields: { reason: 'No longer wanted.' } })).answer, 'arrangement').toEqual({ advanced: 'abandoned' });
			};
			const refused = await press(step, 'rerunDeclaredReviews', { fields: { rationale: WHY } });
			expect(refused).toMatchObject({ reviews: 1, answer: { status: 400, data: { error: 'Re-running the declared reviews failed: ' + CHANGED } } });
			expect(kindsOf(refused).filter((kind) => kind.startsWith('AssuranceAssessment'))).toEqual([]);
			expect(refused.events.filter(({ eventType }) => eventType === 'DecisionEffective'), 'the sponsor’s Abandon alone').toHaveLength(1);
			expect(stateOf(step)).toMatchObject({ workLifecycleState: 'ABANDONED' });
		});
	});
});

describe('L17c-7 (D79, amended 2026-12-25) — the policies the reviews are asked under, read again once they have answered', () => {
	const RATIONALE = { fields: { rationale: 'The reviewer gave no answer the first time.' } };
	const VERSIONED = ['AssurancePolicyActivated', 'AssurancePolicyCreated', 'AssurancePolicySuperseded'];
	const unitOf = ({ engine, personId }: Opened) => getObject(engine, personId);
	/** The step of a PWA that declares Baseline Promotion and Intent Preservation for it, approved. */
	async function approved() {
		const step = await openPersonStep(presentation, { policies: async () => [PROMOTION, INTENT] });
		await step.judge();
		return step;
	}
	/** That step, one policy's reviewer silent at its first sign-off: Intent Preservation's unless another is named. */
	async function leftUnderAssessment(silent = INTENT) {
		const step = await approved();
		reviewer.silent.add(silent);
		expect((await press(step, 'recordAssurance')).answer, 'arrangement')
			.toMatchObject({ status: 400, data: { error: expect.stringContaining(silent + ' reached INCONCLUSIVE') } });
		expect(unitOf(step), 'arrangement').toMatchObject({ workLifecycleState: 'UNDER_ASSURANCE', assuranceState: 'ASSESSING' });
		reviewer.silent.clear();
		return step;
	}
	/** `act`, once, while the reviewer of a policy runs. */
	const whileReviewing = (policyId: string, act: () => unknown) => {
		reviewer.meanwhile = () => {
			if (reviewer.given.at(-1)?.input.declaredPolicy?.policyId !== policyId) return undefined;
			reviewer.meanwhile = undefined;
			return act();
		};
	};
	/** The PWA page's acts on a policy: suspended; its next version; its form saved with other fields, or with the text of its last criterion another. */
	const suspended = (policyId: string) => () => onPolicy('suspendPolicy', policyId);
	const nextVersion = (policyId: string) => () => onPolicy('newPolicyVersion', policyId);
	const edited = (policyId: string, fields: Readonly<Record<string, string>>) => () => onPolicy('editPolicy', policyId, fields);
	const criterionEdited = (policyId: string, to = 'A tested rollback has been run.') => () => {
		const criteria = getObject(getEngine(), policyId)?.criteria as readonly { readonly description: string }[];
		const lines = criteria.map(({ description }, at) => at === criteria.length - 1 ? to : description);
		return onPolicy('editPolicy', policyId, { criteria: lines.join('\n') });
	};
	const evidenceAsked = (policyId: string) => () => recorded('its policy asks for evidence', [['EditAssurancePolicy', 'ASSURANCE_POLICY', policyId, {
		policyId, requiredEvidence: [{ id: 'req_fixture', evidenceType: 'OBSERVATION', description: 'A note.', purpose: 'To see it.', cardinality: 'EXACTLY_ONE',
			admissibilityRules: [], requiredForDispositions: 'SATISFIED_ONLY', mayBeWaived: false }]
	}]]);

	it.each([
		['Baseline Promotion is suspended', INTENT, suspended(PROMOTION), ['AssurancePolicySuspended']],
		['Baseline Promotion gets a new version', INTENT, nextVersion(PROMOTION), VERSIONED],
		['a criterion of Baseline Promotion is edited', PROMOTION, criterionEdited(PROMOTION), ['AssurancePolicyEdited']],
		['Baseline Promotion asks for another agent', INTENT, edited(PROMOTION, { independenceRequirement: 'DIFFERENT_AGENT' }), ['AssurancePolicyEdited']],
		['the name of Intent Preservation is edited', INTENT, edited(INTENT, { name: 'Intent' }), ['AssurancePolicyEdited']],
		['the purpose of Intent Preservation is edited', PROMOTION, edited(INTENT, { purpose: 'Keep the intent whole.' }), ['AssurancePolicyEdited']],
		['Intent Preservation asks for evidence', PROMOTION, evidenceAsked(INTENT), ['AssurancePolicyEdited']],
		['Intent Preservation is suspended', PROMOTION, suspended(INTENT), ['AssurancePolicySuspended']]
	] as const)('L17c-7 (red first): the sign-off is refused whole where %s while the reviewer of %s runs', async (_when, during, act, recordedThen) => {
		const step = await approved();
		const before = unitOf(step);
		whileReviewing(during, act);
		const refused = await press(step, 'recordAssurance');
		expect(refused).toMatchObject({ reviews: 2, answer: { status: 400, data: { error: 'Assurance failed: ' + CHANGED } } });
		expect(kindsOf(refused)).toEqual([...recordedThen, 'MODEL_EXCHANGE']);
		expect(unitOf(step)).toEqual(before);
	});

	it('L17c-7 (red first): where a review finds against the work and its policy is suspended meanwhile, the sign-off is refused, not recorded without it', async () => {
		const step = await approved();
		const before = unitOf(step);
		reviewer.against.add(PROMOTION);
		whileReviewing(INTENT, suspended(PROMOTION));
		const refused = await press(step, 'recordAssurance');
		expect(refused).toMatchObject({ reviews: 2, answer: { status: 400, data: { error: 'Assurance failed: ' + CHANGED } } });
		expect(kindsOf(refused)).toEqual(['AssurancePolicySuspended', 'MODEL_EXCHANGE']);
		expect(unitOf(step)).toEqual(before);

		await onPolicy('activatePolicy', PROMOTION);
		expect((await press(step, 'recordAssurance')).answer, 'asked again, the review is recorded')
			.toMatchObject({ status: 400, data: { error: expect.stringContaining(PROMOTION + ' reached REJECTED') } });
		expect(unitOf(step)).toMatchObject({ workLifecycleState: 'UNDER_ASSURANCE', assuranceState: 'REJECTED' });
	});

	it('L17c-7 (red first): the sign-off is refused whole where a policy the step declares is put in force while the reviews run', async () => {
		const step = await approved();
		await onPolicy('suspendPolicy', INTENT);
		const before = unitOf(step);
		whileReviewing(PROMOTION, () => onPolicy('activatePolicy', INTENT));
		const refused = await press(step, 'recordAssurance');
		expect(refused).toMatchObject({ reviews: 1, answer: { status: 400, data: { error: 'Assurance failed: ' + CHANGED } } });
		expect(kindsOf(refused)).toEqual(['AssurancePolicyActivated', 'MODEL_EXCHANGE']);
		expect(unitOf(step)).toEqual(before);
	});

	it('L17c-7 (red first): the sign-off is refused, saying why, where the only policy its step declares is suspended while its reviewer runs', async () => {
		const step = await openPersonStep(presentation);
		await step.judge();
		const before = unitOf(step);
		whileReviewing(PROMOTION, suspended(PROMOTION));
		const refused = await press(step, 'recordAssurance');
		expect(refused).toMatchObject({ reviews: 1, answer: { status: 400, data: { error: 'Assurance failed: ' + CHANGED } } });
		expect(kindsOf(refused)).toEqual(['AssurancePolicySuspended', 'MODEL_EXCHANGE']);
		expect(unitOf(step)).toEqual(before);
	});

	it('L17c-7 (red first): an answer to a criterion is not recorded under words its reviewer never saw, where the criterion keeps its ID', async () => {
		const step = await approved();
		const lastCriterion = () => (getObject(step.engine, PROMOTION)?.criteria as readonly Fields[]).at(-1);
		await criterionEdited(PROMOTION)();
		const asked = lastCriterion();
		const before = unitOf(step);
		const since = 'A tested rollback has been run on the production host.';
		whileReviewing(PROMOTION, criterionEdited(PROMOTION, since));
		const refused = await press(step, 'recordAssurance');
		expect(refused).toMatchObject({ reviews: 2, answer: { status: 400, data: { error: 'Assurance failed: ' + CHANGED } } });
		expect(kindsOf(refused)).toEqual(['AssurancePolicyEdited', 'MODEL_EXCHANGE']);
		expect(lastCriterion(), 'the same criterion, in other words').toEqual({ ...asked, name: since, description: since });
		expect(unitOf(step)).toEqual(before);
	});

	it('L17c-7 (red first): after a refusal the step is signed off under the policy as it is now', async () => {
		const step = await approved();
		whileReviewing(PROMOTION, criterionEdited(PROMOTION));
		expect((await press(step, 'recordAssurance')).answer).toMatchObject({ status: 400, data: { error: 'Assurance failed: ' + CHANGED } });
		expect(await press(step, 'recordAssurance')).toMatchObject({ reviews: 2, answer: { advanced: 'assured' } });
		expect(reviewer.given.at(-2)?.input.criteria.map(({ description }) => description)).toContain('A tested rollback has been run.');
		expect((await press(step, 'markSatisfied')).answer).toEqual({ advanced: 'satisfied' });
		expect(await credited(step)).toMatchObject({ decisionType: 'APPROVAL', baselineSignoffVerified: true });
	});

	it.each([
		['Intent Preservation is suspended', suspended(INTENT), ['AssurancePolicySuspended']],
		['Intent Preservation gets a new version', nextVersion(INTENT), VERSIONED],
		['a criterion of Intent Preservation is edited', criterionEdited(INTENT), ['AssurancePolicyEdited']]
	] as const)('L17c-7 (red first): the sponsor’s re-run of a declared review is refused whole where %s while it runs', async (_when, act, recordedThen) => {
		const step = await leftUnderAssessment();
		const before = unitOf(step);
		whileReviewing(INTENT, act);
		const refused = await press(step, 'rerunDeclaredReviews', RATIONALE);
		expect(refused).toMatchObject({ reviews: 1, answer: { status: 400, data: { error: 'Re-running the declared reviews failed: ' + CHANGED } } });
		expect(kindsOf(refused)).toEqual([...recordedThen, 'MODEL_EXCHANGE']);
		expect(unitOf(step)).toEqual(before);
	});

	// red first: it was refused, before any review or after it, and nothing but Abandon was left of a step that the sponsor had approved.
	it.each([
		['suspended before it', 'suspendPolicy', 'before'],
		['given a new version before it', 'newPolicyVersion', 'before'],
		['suspended while it runs', 'suspendPolicy', 'during'],
		['given a new version while it runs', 'newPolicyVersion', 'during']
	] as const)('L17c-7 (red first): the re-run goes through where Baseline Promotion, which gave its verdict, is %s, and the step is accepted on that verdict', async (_when, act, when) => {
		const step = await leftUnderAssessment();
		if (when === 'before') await onPolicy(act, PROMOTION);
		else whileReviewing(INTENT, () => onPolicy(act, PROMOTION));
		expect(await press(step, 'rerunDeclaredReviews', RATIONALE)).toMatchObject({ reviews: 1, answer: { advanced: 'declared-reviews-rerun' } });
		expect((await press(step, 'markSatisfied')).answer).toEqual({ advanced: 'satisfied' });
		expect(await credited(step)).toMatchObject({ decisionType: 'APPROVAL', baselineSignoffVerified: true });
	});

	// red first: it was asked, and its verdict recorded as another agent's, which no later act could make the sponsor's.
	it('L17c-7 (red first): the re-run is refused before any review where it asks Baseline Promotion again and its evaluator is no longer a person', async () => {
		const step = await leftUnderAssessment(PROMOTION);
		await edited(PROMOTION, { independenceRequirement: 'DIFFERENT_AGENT' })();
		expect(await press(step, 'rerunDeclaredReviews', RATIONALE)).toEqual(refusal(409, NEEDS_POLICY));
		await edited(PROMOTION, { independenceRequirement: 'HUMAN' })();
		expect((await press(step, 'rerunDeclaredReviews', RATIONALE)).answer).toEqual({ advanced: 'declared-reviews-rerun' });
	});

	it.each([
		['recordAssurance', approved, { reviews: 2, answer: { advanced: 'assured' } }],
		['rerunDeclaredReviews', () => leftUnderAssessment(), { reviews: 1, answer: { advanced: 'declared-reviews-rerun' } }]
	] as const)('L17c-7: %s goes through where a policy the step is not under changes while the reviews run', async (act, opened, done) => {
		const step = await opened();
		whileReviewing(INTENT, async () => {
			await criterionEdited('pol_fitness_for_purpose')();
			await onPolicy('newPolicyVersion', 'pol_fitness_for_purpose');
		});
		const signed = await press(step, act, RATIONALE);
		expect(signed).toMatchObject(done);
		expect(kindsOf(signed)).toEqual(expect.arrayContaining(['AssurancePolicyEdited', 'AssurancePolicySuperseded']));
		expect(unitOf(step)).toMatchObject({ workLifecycleState: 'UNDER_ASSURANCE', assuranceState: 'SATISFIED' });
	});

	it('L17c-7: the sign-off goes through where only the rationale of a policy it is under is edited meanwhile, which no reviewer is given', async () => {
		const step = await approved();
		whileReviewing(INTENT, edited(PROMOTION, { rationale: 'Why a baseline is promoted.' }));
		const signed = await press(step, 'recordAssurance');
		expect(signed).toMatchObject({ reviews: 2, answer: { advanced: 'assured' } });
		expect(kindsOf(signed)).toContain('AssurancePolicyEdited');
	});
});

describe('L17c-7 (D79, amended 2026-12-25) — at Mark Satisfied the recorded verdicts decide', () => {
	it.each([
		['suspended', 'suspendPolicy'],
		['given a new version', 'newPolicyVersion']
	] as const)('L17c-7 (red first): a step assured under Baseline Promotion is marked satisfied, and credited, though the policy was %s since', async (_since, act) => {
		const step = await openPersonStep(presentation);
		const { decisionId } = await step.judge();
		expect((await press(step, 'recordAssurance')).answer).toEqual({ advanced: 'assured' });
		await onPolicy(act, PROMOTION);
		expect(await press(step, 'markSatisfied')).toMatchObject({ reviews: 0, answer: { advanced: 'satisfied' } });
		expect(getObject(step.engine, step.personId)).toMatchObject({ workLifecycleState: 'SATISFIED', assuranceState: 'SATISFIED' });
		expect(await credited(step)).toMatchObject({ decisionId, decisionType: 'APPROVAL', baselineSignoffVerified: true });
	});

	it('L17c-7: a step with no Baseline Promotion verdict is refused there, though another policy it declares was satisfied', async () => {
		const other = 'pol_fixture_any';
		const step = await openPersonStep(presentation, { policies: async () => {
			recorded('another policy', [
				['CreateAssurancePolicy', 'ASSURANCE_POLICY', other, { ...DEMO_POLICY_PAYLOAD, policyId: other, name: 'Fixture' }],
				['ActivateAssurancePolicy', 'ASSURANCE_POLICY', other, { policyId: other }]
			]);
			return [PROMOTION, other];
		} });
		const { engine, personId } = step;
		await step.judge();
		await onPolicy('suspendPolicy', PROMOTION);
		const { id } = assessed(engine, [personId]);
		recorded('the step is assured by commands of the ordinary session, while Baseline Promotion is suspended', [
			chg(personId, 'EXECUTING', 'EVIDENCE_PENDING', 'SUCCEEDED', 'EVIDENCE_REQUIRED', 'PRESERVED'),
			chg(personId, 'EVIDENCE_PENDING', 'UNDER_ASSURANCE', 'SUCCEEDED', 'READY_FOR_ASSESSMENT', 'PRESERVED'),
			chg(personId, 'UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SUCCEEDED', 'ASSESSING', 'PRESERVED', [id]),
			chg(personId, 'UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SUCCEEDED', 'SATISFIED', 'PRESERVED', [id])
		]);
		await onPolicy('activatePolicy', PROMOTION);
		expect(await press(step, 'markSatisfied')).toEqual(refusal(400, expect.stringContaining(PROMOTION + ' has no assessment over this subject at all')));
	});
});

describe('L17c-7 (D79, amended 2026-12-25) — the Baseline Promotion policy, whatever its version', () => {
	it.each([
		['the next version', 1],
		['a version two on', 2]
	] as const)('L17c-7 (red first): a step of a PWA published with %s of the policy is signed off by the sponsor, and the run report credits it', async (_which, versions) => {
		let policyId = '';
		const step = await openPersonStep(presentation, { policies: async () => [policyId = await promotionPolicyOn(versions)] });
		const { decisionId } = await step.judge();
		const assured = await press(step, 'recordAssurance');
		expect(assured).toMatchObject({ reviews: 1, answer: { advanced: 'assured' } });
		const completed = assured.events.filter(({ eventType }) => eventType === 'AssuranceAssessmentCompleted');
		expect(completed.map(({ aggregateId }) => getObject(step.engine, aggregateId))).toEqual([DEMO_POLICY_ID, policyId].map((assurancePolicyId) =>
			expect.objectContaining({ assurancePolicyId, assessmentState: 'SATISFIED', evaluator: by(step.sponsor.actor), producer: by(step.sponsor.actor) })));
		expect((await press(step, 'markSatisfied')).answer).toEqual({ advanced: 'satisfied' });
		expect(await credited(step)).toMatchObject({ decisionId, decisionType: 'APPROVAL', baselineSignoffVerified: true });
	});
});

describe('L17c-7 (D79, amended 2026-12-25) — the page offers the sponsor the sign-off of the step only where they approved it', () => {
	const undecided = async () => undefined;
	const approved = async (step: Opened) => { await step.judge(); };
	const rejected = async (step: Opened) => { await step.judge({ decisionType: 'REJECTION' }); };
	const revoke = ({ engine, sponsor }: Opened, decisionId: string) =>
		expect(sponsor.dispatchBatch([{ commandType: 'RevokeDecision', targetAggregateType: 'DECISION', targetAggregateId: decisionId,
			payload: { revocationRationale: 'Judged too soon.' } }], engine.readAllEvents().length).ok, 'arrangement: the revocation').toBe(true);
	const revoked = async (step: Opened) => revoke(step, (await step.judge()).decisionId);
	/** The page itself, on the tab that opens after a Decision. */
	async function pageOf(step: Opened, whose: 'sponsor' | 'ordinary') {
		const { default: UndertakingPage } = await import('../../../routes/undertakings/[id]/+page.svelte');
		return render(UndertakingPage, {
			props: { data: (await shownTo(step, whose)) as never, form: { recordedPersonDecision: { pwuId: step.personId, decisionId: 'dec_fixture' } } },
			context: new Map([[THEME_CONTEXT, { theme: writable('dark') }]])
		}).body;
	}
	/** The units on which it has the button of an act. */
	const buttonsIn = (body: string, act: Act) =>
		body.split('action="?/' + act + '"').slice(1).map((form) => /name="pwuId" value="([^"]*)"/.exec(form)?.[1]).sort();
	const offeredOn = async (step: Opened, whose: 'sponsor' | 'ordinary', act: Act) => buttonsIn(await pageOf(step, whose), act);

	it.each([
		['once they approved it', approved, true],
		['after they rejected it', rejected, false],
		['once their approval is revoked', revoked, false]
	] as const)('L17c-7 (red first): the page is told whether the sign-off would find the sponsor’s approval, %s', async (_when, decide, found) => {
		const step = await openPersonStep(presentation);
		await decide(step);
		const shown = await shownTo(step, 'sponsor');
		expect(shown).toHaveProperty('sponsorApprovalByPwu', { [step.personId]: found });
		expect(shown, 'and nothing holds back a sign-off that is open, or that waits for the approval').toHaveProperty('signoffHoldByPwu', {});
		expect((await press(step, 'recordAssurance')).answer).toEqual(found ? { advanced: 'assured' } : refusal(409, NEEDS_APPROVAL).answer);
	});

	// red first: the page withheld the sign-off, as for a step that the sponsor has not approved.
	it.each([1, 8])('L17c-7 (red first): the page finds the approval where something else is recorded at its first reads of it: %i of them', async (reads) => {
		const step = await openPersonStep(presentation);
		await step.judge();
		expect(await movedAtARead(() => shownTo(step, 'sponsor'), reads)).toHaveProperty('sponsorApprovalByPwu', { [step.personId]: true });
	});

	it('L17c-7: the ordinary session is told nothing of the sponsor’s approval', async () => {
		const step = await openPersonStep(presentation);
		await step.judge();
		expect(await shownTo(step, 'ordinary')).not.toHaveProperty('sponsorApprovalByPwu');
	});

	it.each([
		['L17c-7: before the Decision the step has no Record Assurance button', undecided, 'sponsor', false],
		['L17c-7: once the sponsor approved the candidate the step has the button', approved, 'sponsor', true],
		['L17c-7: once the sponsor approved the candidate the ordinary session has the button on the other work alone', approved, 'ordinary', false],
		['L17c-7 (red first): after the sponsor rejected the candidate the step has no button', rejected, 'sponsor', false],
		['L17c-7 (red first): once the sponsor’s approval is revoked the step has no button', revoked, 'sponsor', false]
	] as const)('%s', async (_title, decide, whose, offered) => {
		const step = await openPersonStep(presentation);
		await decide(step);
		expect(await offeredOn(step, whose, 'recordAssurance')).toEqual([...(offered ? [step.personId] : []), step.supporting.pwuId].sort());
	});

	// red first: in the second and the third of the states in which the act refuses, the page offered it.
	it('L17c-7 (red first): the page offers Abandon on the step in no state in which the act refuses it, and to the sponsor alone', async () => {
		const step = await openPersonStep(presentation);
		const offered = (workLifecycleState: string, whose: 'sponsor' | 'ordinary') => whileTold(step, { [step.personId]: { workLifecycleState } },
			async () => (await offeredOn(step, whose, 'abandonPwu')).includes(step.personId));
		for (const state of ['PROPOSED', 'EXECUTING', 'UNDER_ASSURANCE'])
			expect([await offered(state, 'sponsor'), await offered(state, 'ordinary')], state).toEqual([true, false]);
		for (const state of ['SATISFIED', 'RECOMPOSED', 'BASELINED', 'SUPERSEDED', 'ABANDONED']) expect(await offered(state, 'sponsor'), state).toBe(false);
	});

	it.each([
		['markSatisfied', undefined],
		['rerunDeclaredReviews', PROMOTION]
	] as const)('L17c-7 (red first): once it is under assurance the step has the button of %s for the sponsor alone, until their approval is revoked', async (act, silent) => {
		const step = await openPersonStep(presentation);
		const { decisionId } = await step.judge();
		reviewer.silent.add(silent);
		await press(step, 'recordAssurance');
		expect(await offeredOn(step, 'sponsor', act)).toContain(step.personId);
		expect(await offeredOn(step, 'ordinary', act)).not.toContain(step.personId);
		revoke(step, decisionId);
		expect(await offeredOn(step, 'sponsor', act)).not.toContain(step.personId);
	});

	// red first: the button was there, and its press was refused with these words.
	it('L17c-7 (red first): the re-run is not offered where it would ask Baseline Promotion again and its evaluator is no longer a person, and the page says why', async () => {
		const step = await openPersonStep(presentation);
		await step.judge();
		reviewer.silent.add(PROMOTION);
		await press(step, 'recordAssurance');
		const offered = async () => {
			const { declaredRerunByPwu, reviewHoldByPwu } = await shownTo(step, 'sponsor') as Readonly<Record<string, Readonly<Record<string, unknown>>>>;
			return { rerun: declaredRerunByPwu![step.personId], hold: reviewHoldByPwu![step.personId], button: await offeredOn(step, 'sponsor', 'rerunDeclaredReviews') };
		};
		expect(await offered()).toEqual({ rerun: { policies: [PROMOTION] }, hold: undefined, button: [step.personId] });
		await onPolicy('editPolicy', PROMOTION, { independenceRequirement: 'DIFFERENT_AGENT' });
		expect(await offered()).toEqual({ rerun: undefined, hold: NEEDS_POLICY, button: [] });
		expect(await pageOf(step, 'sponsor')).toContain(NEEDS_POLICY);
	});

	it('L17c-7: while Baseline Promotion is suspended a step that still waits for its delivery says that it does, and not that the policy is needed', async () => {
		const step = await openPersonStep(presentation);
		await onPolicy('suspendPolicy', PROMOTION);
		const body = await whileTold(step, { [step.work.pwuId]: { workLifecycleState: 'UNDER_ASSURANCE' } }, () => pageOf(step, 'sponsor'));
		expect(buttonsIn(body, 'beginExecute')).toEqual([]);
		expect(body).toContain('Not startable yet: it waits for "Delivery" (UNDER_ASSURANCE) to be accepted.');
		expect(body).not.toContain(NEEDS_POLICY);
	});

	it('L17c-7: once Baseline Promotion has given its verdict, the page offers Mark Satisfied while it is suspended, and does not say that it is needed', async () => {
		const step = await openPersonStep(presentation);
		await step.judge();
		expect((await press(step, 'recordAssurance')).answer).toEqual({ advanced: 'assured' });
		await onPolicy('suspendPolicy', PROMOTION);
		const body = await pageOf(step, 'sponsor');
		expect(buttonsIn(body, 'markSatisfied')).toContain(step.personId);
		expect(body).not.toContain(NEEDS_POLICY);
	});

	// red first: both buttons were there, and each press was refused.
	it.each([
		['suspended', 'suspendPolicy'],
		['replaced by a new version', 'newPolicyVersion']
	] as const)('L17c-7 (red first): while Baseline Promotion is %s the page has neither Begin & Execute nor Record Assurance on the step, and says why', async (_how, act) => {
		const undecidedStep = await openPersonStep(presentation);
		for (const whose of ['sponsor', 'ordinary'] as const) expect(buttonsIn(await pageOf(undecidedStep, whose), 'beginExecute')).toEqual([undecidedStep.personId]);
		await onPolicy(act, PROMOTION);
		for (const whose of ['sponsor', 'ordinary'] as const) {
			const body = await pageOf(undecidedStep, whose);
			expect(buttonsIn(body, 'beginExecute')).toEqual([]);
			expect(body).toContain('Not startable yet: ' + NEEDS_POLICY);
		}

		const step = await openPersonStep(presentation);
		await step.judge();
		expect(await pageOf(step, 'sponsor')).not.toContain(NEEDS_POLICY);
		await onPolicy(act, PROMOTION);
		const body = await pageOf(step, 'sponsor');
		expect(buttonsIn(body, 'recordAssurance')).toEqual([step.supporting.pwuId]);
		expect(body).toContain(NEEDS_POLICY);
		expect(await pageOf(step, 'ordinary'), 'nothing was to be offered there').not.toContain(NEEDS_POLICY);
	});

	/** What the page says, on whichever row, of a sign-off that is held back; or of reviews that cannot be asked. */
	const holdsIn = (body: string, of: 'signoff' | 'review' = 'signoff') =>
		[...body.matchAll(new RegExp(`<span\\b[^>]*data-testid="${of}-hold"[^>]*>(.*?)</span>`, 'gs'))].map(([, said = '']) => wordsIn(said));
	/** What becomes of what the sponsor approved, and how the page and its acts are looked at from then on. */
	type Look = <Seen>(look: () => Seen | Promise<Seen>) => Promise<Seen>;
	const asItStands: Look = async (look) => look();
	const SINCE: readonly (readonly [string, (step: Opened, recordId: string) => Promise<Look>])[] = [
		['the delivery’s stored text is lost', async ({ work }) => (look) => whileLost(work.storageKey, look)],
		['the stored text of their Decision is lost', async ({ engine }, recordId) => (look) => whileLost(getObject(engine, recordId)?.storageKey, look)],
		['the ordinary session abandoned the delivery’s unit', async (step) => {
			expect((await press(step, 'abandonPwu', { session: 'ordinary', fields: { pwuId: step.work.pwuId } })).answer, 'arrangement').toEqual({ advanced: 'abandoned' });
			return asItStands;
		}],
		['the release candidate was promoted and then superseded', async ({ baselineId }) => {
			const promotionDecisionId = mintUiId('dec');
			const decision = { selectedOption: 'Promote it', rationale: 'Its review is done.', consideredObservationIds: [] };
			recorded('the candidate is promoted and then superseded', [
				['SubmitBaselineForReview', 'BASELINE', baselineId, {}],
				['ApproveBaseline', 'BASELINE', baselineId, {}],
				['ProposeDecision', 'DECISION', promotionDecisionId, {
					...decision, decisionType: 'PROMOTE_BASELINE', subjectObjectIds: [baselineId], authority: actingActor(uiSession()) }],
				['ApproveDecision', 'DECISION', promotionDecisionId, { ...decision, consideredEvidenceIds: [], subjectSemanticVersions: { [baselineId]: 1 } }],
				['PromoteBaseline', 'BASELINE', baselineId, { promotionDecisionId, expectedItemObjectVersions: [], requiredAssessmentIds: [] }],
				['SupersedeBaseline', 'BASELINE', baselineId, { supersedingBaselineId: mintUiId('base') }]
			]);
			return asItStands;
		}]
	];

	// red first: each act said that the sponsor's own recorded approval is missing.
	it.each(SINCE)('L17c-7 (red first): each act of the sign-off, and the load, say that the approval is recorded and why it is not enough, once %s', async (_since, change) => {
		const step = await openPersonStep(presentation);
		const looked = await change(step, (await step.judge()).artifactId);
		for (const act of SIGN_OFFS) expect(await looked(() => press(step, act, { fields: { rationale: 'Ask again.' } })), act).toEqual(refusal(409, NO_LONGER_HOLDS));
		const shown = await looked(() => shownTo(step, 'sponsor'));
		expect(shown).toHaveProperty('sponsorApprovalByPwu', { [step.personId]: false });
		expect(shown).toHaveProperty('signoffHoldByPwu', { [step.personId]: NO_LONGER_HOLDS });
	});

	// red first: the page showed the step without its acts and without a word.
	it.each(SINCE)('L17c-7 (red first): the row of the step says it in the place of its acts, and offers Abandon, once %s', async (_since, change) => {
		const step = await openPersonStep(presentation);
		const { artifactId: recordId } = await step.judge();
		const whole = await pageOf(step, 'sponsor');
		expect([buttonsIn(whole, 'recordAssurance').includes(step.personId), holdsIn(whole)], 'the control').toEqual([true, []]);
		const looked = await change(step, recordId);
		const body = await looked(() => pageOf(step, 'sponsor'));
		expect(holdsIn(body)).toEqual([NO_LONGER_HOLDS]);
		for (const act of SIGN_OFFS) expect(buttonsIn(body, act), act).not.toContain(step.personId);

		expect(buttonsIn(body, 'abandonPwu')).toContain(step.personId);
		expect((await looked(() => press(step, 'abandonPwu', { fields: { reason: 'What I approved is gone.' } }))).answer).toEqual({ advanced: 'abandoned' });
		expect(holdsIn(await looked(() => pageOf(step, 'sponsor'))), 'and no more once it is abandoned').toEqual([]);
	});

	/** The step approved through the page's own form, on a page of the handbook: a delivery whose unit belongs to a larger one. */
	async function approvedAPage() {
		const step = await openPersonStep(presentation, { wide: true });
		const { artifactId, contentHash } = step.more!.page;
		const delivered = { artifactId, semanticVersion: '1', contentHash };
		interface Review { readonly releaseCandidates: readonly { readonly id: string; readonly semanticVersion: number }[]; readonly confirmed: { readonly eventId: string } }
		const review = async (act: Act, fields: Readonly<Record<string, string>> = {}) =>
			((await press(step, act, { fields: { ...delivered, ...fields } })).answer as { readonly personDeliveryReview: Review }).personDeliveryReview;
		const { releaseCandidates: [candidate] } = await review('createPersonReleaseCandidate');
		const { confirmed } = await review('confirmPersonReleaseCandidate', { baselineCandidate: JSON.stringify([candidate!.id, candidate!.semanticVersion]) });
		const decision = { confirmationEventId: confirmed.eventId, decisionType: 'APPROVAL', rationale: 'It is good.', residualRisks: 'None that I know of.' };
		expect((await press(step, 'recordPersonDecision', { fields: { ...delivered, ...decision } })).answer, 'arrangement').toMatchObject({ advanced: 'person-decision-recorded' });
		return step;
	}

	// red first: it named the delivery, the candidate and the two texts, and none of them had changed.
	it('L17c-7 (red first): the row and each act name the larger unit too, for the ordinary session can abandon the unit that the delivery’s belongs to', async () => {
		const step = await approvedAPage();
		const { handbook, page } = step.more!;
		expect(holdsIn(await pageOf(step, 'sponsor')), 'the control').toEqual([]);
		expect((await press(step, 'abandonPwu', { session: 'ordinary', fields: { pwuId: handbook.pwuId, reason: 'Not needed.' } })).answer, 'arrangement').toEqual({ advanced: 'abandoned' });
		expect(getObject(step.engine, page.pwuId), 'the delivery’s own unit stays accepted').toMatchObject({ workLifecycleState: 'SATISFIED' });
		expect(holdsIn(await pageOf(step, 'sponsor'))).toEqual([NO_LONGER_HOLDS]);
		for (const act of SIGN_OFFS) expect(await press(step, act, { fields: { rationale: 'Ask again.' } }), act).toEqual(refusal(409, NO_LONGER_HOLDS));
	});

	it.each([
		['was assured', 'markSatisfied', undefined],
		['was left under assessment by a review that did not conclude', 'rerunDeclaredReviews', PROMOTION]
	] as const)('L17c-7 (red first): the row of a step that %s says so in the place of its next act, once the delivery’s stored text is lost', async (_how, act, silent) => {
		const step = await openPersonStep(presentation);
		await step.judge();
		if (silent) reviewer.silent.add(silent);
		await press(step, 'recordAssurance');
		const whole = await pageOf(step, 'sponsor');
		expect([buttonsIn(whole, act).includes(step.personId), holdsIn(whole)], 'the control').toEqual([true, []]);
		await whileLost(step.work.storageKey, async () => {
			const body = await pageOf(step, 'sponsor');
			expect(holdsIn(body)).toEqual([NO_LONGER_HOLDS]);
			for (const each of SIGN_OFFS) expect(buttonsIn(body, each), each).not.toContain(step.personId);
			expect(await press(step, act, { fields: { rationale: 'Ask again.' } })).toEqual(refusal(409, NO_LONGER_HOLDS));
			expect((await press(step, 'abandonPwu', { fields: { reason: 'What I approved is gone.' } })).answer).toEqual({ advanced: 'abandoned' });
		});
	});

	it.each([
		['before its sign-off', false],
		['once a review of it did not conclude', true]
	])('L17c-7 (red first): where the delivery’s stored text is lost and a policy is needed too, the row of the step says the first alone, %s', async (_when, reviewed) => {
		const step = await openPersonStep(presentation);
		await step.judge();
		reviewer.silent.add(PROMOTION);
		if (reviewed) await press(step, 'recordAssurance');
		await onPolicy('editPolicy', PROMOTION, { independenceRequirement: 'DIFFERENT_AGENT' });
		expect(await pageOf(step, 'sponsor'), 'the control').toContain(NEEDS_POLICY);
		const body = await whileLost(step.work.storageKey, () => pageOf(step, 'sponsor'));
		expect(holdsIn(body)).toEqual([NO_LONGER_HOLDS]);
		expect(body).not.toContain(NEEDS_POLICY);
	});

	// red first: the row hid the next act and said nothing.
	it('L17c-7 (red first): the row of the step says where the record never stood still while the approval was read', async () => {
		const step = await openPersonStep(presentation);
		await step.judge();
		const shown = await movedAtARead(() => shownTo(step, 'sponsor'), Infinity);
		expect(shown).toHaveProperty('sponsorApprovalByPwu', { [step.personId]: false });
		expect(shown).toHaveProperty('signoffHoldByPwu', { [step.personId]: NEVER_AT_REST });
		const body = await movedAtARead(() => pageOf(step, 'sponsor'), Infinity);
		expect([holdsIn(body), buttonsIn(body, 'recordAssurance').includes(step.personId)]).toEqual([[NEVER_AT_REST], false]);
		const atRest = await pageOf(step, 'sponsor');
		expect([holdsIn(atRest), buttonsIn(atRest, 'recordAssurance').includes(step.personId)], 'and offers the act again at the next load').toEqual([[], true]);
	});

	it('L17c-7: the row of a step that the sponsor or its reviews rejected says nothing of a sign-off held back', async () => {
		const step = await openPersonStep(presentation);
		await rejected(step);
		expect(holdsIn(await pageOf(step, 'sponsor')), 'the sponsor').toEqual([]);
		const other = await openPersonStep(presentation);
		await approved(other);
		reviewer.against.add(PROMOTION);
		await press(other, 'recordAssurance');
		expect(getObject(other.engine, other.personId), 'arrangement').toMatchObject({ workLifecycleState: 'UNDER_ASSURANCE', assuranceState: 'REJECTED' });
		expect(holdsIn(await pageOf(other, 'sponsor')), 'its reviews').toEqual([]);
		// red first: beside the ways back it said that the step cannot be signed off, and that the sponsor can abandon it.
		expect(holdsIn(await whileLost(other.work.storageKey, () => pageOf(other, 'sponsor'))), 'its reviews, and the delivery’s stored text is lost').toEqual([]);
	});

	/** The step of a PWA that declares another policy beside Baseline Promotion for it, approved. */
	async function approvedUnder(policyId: string) {
		const step = await openPersonStep(presentation, { policies: async () => [PROMOTION, policyId] });
		await step.judge();
		return step;
	}
	const LEFT: readonly (readonly [string, string, () => Promise<Opened>])[] = [
		['one of its reviews accepted it only under conditions', 'CONDITIONALLY_SATISFIED', async () => {
			const step = await approvedUnder(HISTORY);
			reviewer.against.add(HISTORY);
			expect((await press(step, 'recordAssurance')).answer, 'arrangement').toEqual({ advanced: 'assured' });
			return step;
		}],
		['a policy that governs it was suspended when its reviews were asked', 'ASSESSING', async () => {
			const step = await approvedUnder(INTENT);
			await onPolicy('suspendPolicy', INTENT);
			reviewer.silent.add(PROMOTION);
			await press(step, 'recordAssurance');
			await onPolicy('activatePolicy', INTENT);
			reviewer.silent.clear();
			expect((await press(step, 'rerunDeclaredReviews', { fields: { rationale: 'Ask again.' } })).answer, 'arrangement')
				.toMatchObject({ status: 400, data: { error: expect.stringContaining(INTENT + ' was never assessed') } });
			return step;
		}],
		['that policy is suspended once more', 'ASSESSING', async () => {
			const step = await LEFT[1]![2]();
			await onPolicy('suspendPolicy', INTENT);
			return step;
		}]
	];
	// red first: the row showed none of the acts, and no word of why.
	it.each(LEFT)('L17c-7 (red first): the row of an approved step says where its reviews left it, and offers Abandon, where %s', async (_how, assurance, left) => {
		const step = await left();
		expect(getObject(step.engine, step.personId), 'arrangement').toMatchObject({ workLifecycleState: 'UNDER_ASSURANCE', assuranceState: assurance });
		const shown = await shownTo(step, 'sponsor');
		expect(shown).toHaveProperty('sponsorApprovalByPwu', { [step.personId]: true });
		expect(shown).toHaveProperty('signoffHoldByPwu', { [step.personId]: leftAt(assurance) });
		const body = await pageOf(step, 'sponsor');
		expect(holdsIn(body)).toEqual([leftAt(assurance)]);
		for (const act of SIGN_OFFS) expect(buttonsIn(body, act), act).not.toContain(step.personId);
		expect(holdsIn(await pageOf(step, 'ordinary')), 'the ordinary session').toEqual([]);
		expect((await press(step, 'abandonPwu', { fields: { reason: 'It cannot be signed off.' } })).answer).toEqual({ advanced: 'abandoned' });
		expect(holdsIn(await pageOf(step, 'sponsor')), 'and no more once it is abandoned').toEqual([]);
	});

	it('L17c-7: the row says nothing of where the reviews left an approved step while an act of its sign-off is open', async () => {
		const step = await openPersonStep(presentation);
		await step.judge();
		reviewer.silent.add(PROMOTION);
		await press(step, 'recordAssurance');
		expect([buttonsIn(await pageOf(step, 'sponsor'), 'rerunDeclaredReviews'), holdsIn(await pageOf(step, 'sponsor'))], 'the re-run').toEqual([[step.personId], []]);
		await onPolicy('suspendPolicy', PROMOTION);
		const held = await pageOf(step, 'sponsor');
		expect([buttonsIn(held, 'rerunDeclaredReviews'), holdsIn(held), holdsIn(held, 'review')], 'its policy is not in force')
			.toEqual([[], [], [expect.stringMatching(/^Its declared reviews cannot be asked again: the review under pol_baseline_promotion /)]]);
		await onPolicy('activatePolicy', PROMOTION);
		reviewer.silent.clear();
		await press(step, 'rerunDeclaredReviews', { fields: { rationale: 'Ask again.' } });
		const assured = await pageOf(step, 'sponsor');
		expect([buttonsIn(assured, 'markSatisfied').includes(step.personId), holdsIn(assured)], 'Mark Satisfied').toEqual([true, []]);
	});

	// red first: the load read the approval of each of them, and said of the last two that the step can be abandoned.
	it.each<readonly [string, (step: Opened) => Promise<unknown>]>([
		['is still to be decided', undecided],
		['was signed off', async (step) => {
			await approved(step);
			for (const act of ['recordAssurance', 'markSatisfied'] as const) await press(step, act);
			expect(getObject(step.engine, step.personId), 'arrangement').toMatchObject({ workLifecycleState: 'SATISFIED' });
		}],
		['the sponsor abandoned', async (step) => {
			await approved(step);
			expect((await press(step, 'abandonPwu', { fields: { reason: 'No longer wanted.' } })).answer, 'arrangement').toEqual({ advanced: 'abandoned' });
		}]
	])('L17c-7 (red first): the page is told nothing of the sign-off of a step that %s, though the delivery’s stored text is lost', async (_state, close) => {
		const step = await openPersonStep(presentation);
		await close(step);
		const shown = await whileLost(step.work.storageKey, () => shownTo(step, 'sponsor'));
		expect(shown).not.toHaveProperty('sponsorApprovalByPwu');
		expect(shown).not.toHaveProperty('signoffHoldByPwu');
	});

	/** The step approved, its type declaring beside Baseline Promotion a policy that an author made and activated on the PWA page, asking for this independence. */
	async function approvedUnderOneAsking(independenceRequirement: string) {
		let policyId = '';
		const step = await openPersonStep(presentation, { policies: async () => {
			policyId = await onPolicy('createPolicy', 'none', { name: 'Another', purpose: 'Judge it by another.', criteria: 'The delivery names its version.', independenceRequirement });
			await onPolicy('activatePolicy', policyId);
			return [PROMOTION, policyId];
		} });
		await step.judge();
		return { step, policyId };
	}
	// red first: both reviews were asked at each press, no verdict was recorded, and the answer said that an assessment was still in progress.
	it.each([
		['DIFFERENT_MODEL', 'edited to ask for another agent', (policyId: string) => onPolicy('editPolicy', policyId, { independenceRequirement: 'DIFFERENT_AGENT' })],
		['DIFFERENT_PROVIDER', 'edited to ask for a person', (policyId: string) => onPolicy('editPolicy', policyId, { independenceRequirement: 'HUMAN' })],
		['DIFFERENT_CONTEXT_INSTANCE', 'suspended', (policyId: string) => onPolicy('suspendPolicy', policyId)],
		['ORGANIZATIONALLY_INDEPENDENT', 'suspended', (policyId: string) => onPolicy('suspendPolicy', policyId)]
	] as const)(
		'L17c-7 (red first): under a policy that asks for %s no review of the step is asked, the row says why, and the sign-off goes through once the policy is %s', async (asked, _how, change) => {
			const { step, policyId } = await approvedUnderOneAsking(asked);
			expect(await press(step, 'recordAssurance')).toEqual(refusal(400, unshowable(policyId, asked)));
			const held = await pageOf(step, 'sponsor');
			expect([holdsIn(held, 'review'), buttonsIn(held, 'recordAssurance').includes(step.personId)]).toEqual([[unshowable(policyId, asked)], false]);
			await change(policyId);
			const open = await pageOf(step, 'sponsor');
			expect([holdsIn(open, 'review'), buttonsIn(open, 'recordAssurance').includes(step.personId)]).toEqual([[], true]);
			for (const [act, advanced] of [['recordAssurance', 'assured'], ['markSatisfied', 'satisfied']] as const) expect((await press(step, act)).answer, act).toEqual({ advanced });
		});

	it.each(['NONE', 'DIFFERENT_INVOCATION', 'DIFFERENT_AGENT', 'HUMAN'])('L17c-7: under a policy that asks for %s the step is offered its sign-off, and it goes through', async (asked) => {
		const { step } = await approvedUnderOneAsking(asked);
		const body = await pageOf(step, 'sponsor');
		expect([holdsIn(body, 'review'), buttonsIn(body, 'recordAssurance').includes(step.personId)]).toEqual([[], true]);
		expect(await press(step, 'recordAssurance')).toMatchObject({ reviews: 2, answer: { advanced: 'assured' } });
		expect((await press(step, 'markSatisfied')).answer).toEqual({ advanced: 'satisfied' });
	});

	// red first: it was offered, its review was asked, and the kernel ended the new assessment.
	it('L17c-7 (red first): the re-run is not offered, and is refused before any review, where the policy whose review did not conclude asks for another model since', async () => {
		const { step, policyId } = await approvedUnderOneAsking('DIFFERENT_AGENT');
		reviewer.silent.add(policyId);
		await press(step, 'recordAssurance');
		reviewer.silent.clear();
		await onPolicy('editPolicy', policyId, { independenceRequirement: 'DIFFERENT_MODEL' });
		const held = await pageOf(step, 'sponsor');
		expect([holdsIn(held, 'review'), holdsIn(held), buttonsIn(held, 'rerunDeclaredReviews')]).toEqual([[unshowable(policyId, 'DIFFERENT_MODEL')], [], []]);
		expect(await press(step, 'rerunDeclaredReviews', { fields: { rationale: 'Ask again.' } })).toEqual(refusal(400, unshowable(policyId, 'DIFFERENT_MODEL')));
		await onPolicy('editPolicy', policyId, { independenceRequirement: 'DIFFERENT_AGENT' });
		expect((await press(step, 'rerunDeclaredReviews', { fields: { rationale: 'Ask again.' } })).answer).toEqual({ advanced: 'declared-reviews-rerun' });
	});

	it('L17c-7: where Baseline Promotion is needed and another policy asks for another model, the row and the act say the first alone', async () => {
		const { step } = await approvedUnderOneAsking('DIFFERENT_MODEL');
		await onPolicy('suspendPolicy', PROMOTION);
		expect(holdsIn(await pageOf(step, 'sponsor'), 'review')).toEqual([NEEDS_POLICY]);
		expect(await press(step, 'recordAssurance')).toEqual(refusal(409, NEEDS_POLICY));
	});

	it.each([
		['before the step’s sign-off', false],
		['once the step was assured', true]
	])('L17c-7: the ordinary session is told nothing of an approval that is not enough any more, %s', async (_when, assured) => {
		const step = await openPersonStep(presentation);
		await step.judge();
		if (assured) expect((await press(step, 'recordAssurance')).answer, 'arrangement').toEqual({ advanced: 'assured' });
		await whileLost(step.work.storageKey, async () => {
			const shown = await shownTo(step, 'ordinary');
			expect(shown).not.toHaveProperty('sponsorApprovalByPwu');
			expect(shown).not.toHaveProperty('signoffHoldByPwu');
			expect(holdsIn(await pageOf(step, 'ordinary'))).toEqual([]);
		});
	});

	it('L17c-7: one load of the page reads the approval of a step once', async () => {
		const step = await openPersonStep(presentation);
		const { artifactId: recordId } = await step.judge();
		const reading = vi.spyOn(getArtifactStore(), 'get');
		try {
			await shownTo(step, 'sponsor');
			expect(reading.mock.calls.filter(([key]) => key === getObject(step.engine, recordId)?.storageKey)).toHaveLength(1);
		} finally {
			reading.mockRestore();
		}
	});
});

describe('L17c-7 (D79) — the run report reads the sponsor’s Decision and sign-off from what the page recorded', () => {
	it('L17c-7: an approval is read with its sign-off only once the step is marked satisfied, whatever its candidate’s promotion did since', async () => {
		const step = await openPersonStep(presentation);
		const { decisionId } = await step.judge();
		const approved = { decisionId, decisionType: 'APPROVAL' };
		expect(await credited(step)).toEqual(expect.objectContaining(approved));
		expect(await credited(step)).not.toMatchObject({ baselineSignoffVerified: true });
		expect((await press(step, 'recordAssurance')).answer).toEqual({ advanced: 'assured' });
		expect(await credited(step)).not.toMatchObject({ baselineSignoffVerified: true });
		recorded('the candidate is submitted for its own review', [['SubmitBaselineForReview', 'BASELINE', step.baselineId, {}]]);
		expect((await press(step, 'markSatisfied')).answer).toEqual({ advanced: 'satisfied' });
		expect(await credited(step)).toMatchObject({ ...approved, baselineSignoffVerified: true });
	});

	// red first: the reader asked what today's step would have been offered when the candidate was created, and the larger unit it now depends on was not there yet.
	it('L17c-7 (red first): a delivery below a larger unit stands while that unit is redone, and its approval is credited on the step that took the first one’s place', async () => {
		const first = await openPersonStep(presentation, { wide: true });
		const { engine, undertakingId, personId } = first;
		const { page, handbook } = first.more!;
		/** The unit that now stands in a unit's place. */
		const standing = (id: string): string => {
			const { supersedingWorkUnitId } = getObject(engine, id) as Fields;
			return typeof supersedingWorkUnitId === 'string' ? standing(supersedingWorkUnitId) : id;
		};
		/** The sponsor approves the page of the handbook on this step, through the page's own form: the release candidate they confirmed for it. */
		const approve = async (step: Opened) => {
			const delivered = { artifactId: page.artifactId, semanticVersion: '1', contentHash: page.contentHash };
			interface Shown { readonly releaseCandidates: readonly { readonly id: string; readonly semanticVersion: number }[]; readonly confirmed: { readonly eventId: string } }
			const shown = async (act: Act, fields = {}) =>
				((await press(step, act, { fields: { ...delivered, ...fields } })).answer as { readonly personDeliveryReview: Shown }).personDeliveryReview;
			const { releaseCandidates: [candidate] } = await shown('createPersonReleaseCandidate');
			const { confirmed } = await shown('confirmPersonReleaseCandidate', { baselineCandidate: JSON.stringify([candidate!.id, candidate!.semanticVersion]) });
			const decision = { confirmationEventId: confirmed.eventId, decisionType: 'APPROVAL', rationale: 'It is good.', residualRisks: 'None that I know of.' };
			expect((await press(step, 'recordPersonDecision', { fields: { ...delivered, ...decision } })).answer).toMatchObject({ advanced: 'person-decision-recorded' });
			return candidate!.id;
		};
		const candidateId = await approve(first);

		// The step's own review rejects it, the round's stage leaves the way back to the sponsor, and they send the work back to the handbook.
		reviewer.against.add(PROMOTION);
		const { events } = await press(first, 'recordAssurance');
		reviewer.against.clear();
		const roundId = events.find(({ eventType, payload }) => eventType === 'AssuranceAssessmentCompleted' && (payload as Fields).assurancePolicyId === PROMOTION)!.aggregateId;
		const stage = { roundId, undertakingId, unitId: personId, limitations: [], producedBy: { actorId: 'model:fixture', actorType: 'AGENT', displayName: 'Fixture' } } as const;
		for (const part of [{ part: STAGE_PART.CHAPTER, bytes: '{"statements":[]}', status: 'recorded' }, { part: STAGE_PART.HISTORIAN, bytes: '{"ask":1}', status: 'not-run' },
			{ part: STAGE_PART.HISTORIAN, bytes: '{"ask":2}', status: 'not-run' }] as const)
			expect(await recordStagePart(stageRecordDepsOf(), { ...stage, ...part }), 'arrangement: ' + part.bytes).not.toHaveProperty('refusedBecause');
		expect((await press(first, 'sendWorkBack', { fields: { targetId: handbook.pwuId, roundId, rationale: 'Write it again.' } })).answer).toMatchObject({ advanced: 'work-sent-back' });
		for (const act of SIGN_OFFS)
			expect(await press(first, act, { fields: { rationale: 'Ask again.' } }), 'red first: the step of a page opened earlier, ' + act).toEqual(closed('SUPERSEDED'));
		const [step, again] = [{ ...first, personId: standing(personId) }, standing(handbook.pwuId)];
		expect([step.personId === personId, again === handbook.pwuId, standing(page.pwuId) === page.pwuId], 'arrangement: the step and the handbook alone are replaced')
			.toEqual([false, false, true]);

		await performed(again, String((getObject(engine, again) as Fields).pwuTypeId), 'The handbook, written again.');
		for (const act of ['recordAssurance', 'markSatisfied'] as const)
			expect((await press(step, act, { session: 'ordinary', fields: { pwuId: again } })).answer, 'arrangement: ' + act).toMatchObject({ advanced: expect.any(String) });
		expect(await approve(step), 'the page offers the candidate made on the first step').toBe(candidateId);
		expect((await press(step, 'recordAssurance')).answer).toEqual({ advanced: 'assured' });
		expect((await press(step, 'markSatisfied')).answer).toEqual({ advanced: 'satisfied' });
		expect(await credited(step)).toMatchObject({ decisionType: 'APPROVAL', baselineSignoffVerified: true });
	});

	it('L17c-7: a rejection is read as one, with no sign-off', async () => {
		const step = await openPersonStep(presentation);
		const { decisionId } = await step.judge({ decisionType: 'REJECTION' });
		const read = await credited(step);
		expect(read).toMatchObject({ decisionId, decisionType: 'REJECTION' });
		expect(read).not.toMatchObject({ baselineSignoffVerified: true });
	});
});

describe('L17c-7 (D79) — an ordinary unit is signed off as before', () => {
	it('L17c-7: a blocking finding is recorded on it', async () => {
		const step = await openPersonStep(presentation);
		const { answer } = await press(step, 'recordBlockingFinding', { session: 'ordinary', fields: { pwuId: step.supporting.pwuId, statement: 'It says too little.' } });
		expect(answer).toEqual({ advanced: 'faulted' });
		expect(getObject(step.engine, step.supporting.pwuId)).toMatchObject({ workLifecycleState: 'UNDER_ASSURANCE', assuranceState: 'REJECTED' });
	});

	it('L17c-7: evidence submitted to an open assessment of it is read into its sign-off, which completes that assessment', async () => {
		const step = await openPersonStep(presentation);
		const { pwuId } = step.supporting;
		const { evidenceId, pendingId } = await submittedEvidence(step, pwuId);
		const { answer, events } = await press(step, 'recordAssurance', { session: 'ordinary', fields: { pwuId } });
		expect(answer).toEqual({ advanced: 'assured' });
		expect(events.map(({ eventType }) => eventType)).not.toContain('AssuranceAssessmentRequested');
		expect(events.find(({ eventType }) => eventType === 'AssuranceAssessmentCompleted'))
			.toMatchObject({ aggregateId: pendingId, payload: { evidenceConsideredIds: [evidenceId] } });
	});

	/** The supporting unit declares a policy that asks for a reviewer of its own. */
	const reviewed = ({ engine, supporting: { pwuId } }: Opened, policyId = INTENT): Readonly<Record<string, Fields>> => ({
		[String(getObject(engine, pwuId)?.pwuTypeId)]: { requiredAssurancePolicyIds: [policyId] }, [pwuId]: { assurancePolicyIds: [policyId] }
	});

	it('L17c-7: its declared review is of the work product its completion names, and is refused where the turn that made it cannot be read', async () => {
		const step = await openPersonStep(presentation);
		const { pwuId, artifactId } = step.supporting;
		const { answer, events, reviews } = await whileTold(step, reviewed(step), () => press(step, 'recordAssurance', { session: 'ordinary', fields: { pwuId } }));
		expect({ answer, events, reviews }).toEqual(refusal(400, 'The declared policies cannot be reviewed: the work of Investigation cannot be rebuilt from the ' +
			`record: no EXECUTION exchange of work unit ${pwuId} recorded before ${artifactId} names its bytes, so the turn that produced it cannot be read.`));
	});

	it('L17c-7: a completion that names only a Decision’s reference is reviewed by its purpose and commands, over the actor it names', async () => {
		const step = await openPersonStep(presentation);
		const { engine, supporting: { pwuId, planId, artifactId, evidenceId } } = step;
		const command = { command: ['node', '--test'], exitCode: 0, timedOut: false };
		const told = { ...reviewed(step), [artifactId]: { artifactType: PERSON_DECISION_ARTIFACT_TYPE }, [evidenceId]: { contentReference: command } };
		// The fixture's completion names the page's own operator, whom a review also falls back to; here it names an agent.
		const { answer } = await whileDoneBy(step, AGENT, () => whileTold(step, told, () => press(step, 'recordAssurance', { session: 'ordinary', fields: { pwuId } })));
		expect(answer).toEqual({ advanced: 'assured' });
		expect(reviewer.given).toHaveLength(1);
		const { subject, input } = reviewer.given[0]!;
		const attempt = engine.readAllEvents().find(({ eventType, aggregateId }) => eventType === 'ExecutionStepSucceeded' && aggregateId === planId)?.payload;
		const { executionAttemptId } = attempt as { executionAttemptId: string };
		expect(subject.producer).toEqual({ actorType: 'AGENT', agentId: 'agent-x', invocationId: executionAttemptId });
		expect(input.declaredInstruction).toBe('UNIT_PURPOSE');
		expect(JSON.parse(input.content)).toEqual({
			workProducts: [], commands: [{ workUnit: 'Investigation', ...command }], files: [], sequence: []
		});
	});

	// red first: its review was asked at each press, and no verdict recorded.
	it('L17c-7 (red first): no review of it is asked under a policy that asks for another model, unless the record names the model that did its work', async () => {
		const step = await openPersonStep(presentation);
		const { supporting: { pwuId, artifactId, evidenceId } } = step;
		const policyId = await onPolicy('createPolicy', 'none', { name: 'Another', purpose: 'Judge it by another.', criteria: 'It says enough.', independenceRequirement: 'DIFFERENT_MODEL' });
		await onPolicy('activatePolicy', policyId);
		const told = { ...reviewed(step, policyId), [artifactId]: { artifactType: PERSON_DECISION_ARTIFACT_TYPE },
			[evidenceId]: { contentReference: { command: ['node', '--test'], exitCode: 0, timedOut: false } } };
		const signOff = () => whileTold(step, told, () => press(step, 'recordAssurance', { session: 'ordinary', fields: { pwuId } }));
		expect(await signOff(), 'the page’s operator did it').toEqual(refusal(400, unshowable(policyId, 'DIFFERENT_MODEL')));
		expect(await whileDoneBy(step, MODEL, signOff), 'a named model did it').toMatchObject({ reviews: 1, answer: { advanced: 'assured' } });
	});

	it('L17c-7: the sponsor’s page offers the re-run of a unit that a model performed, also where its policy asks for another model, as the ordinary session’s does', async () => {
		const step = await openPersonStep(presentation);
		const { supporting: { pwuId, artifactId, evidenceId } } = step;
		const policyId = await onPolicy('createPolicy', 'none', { name: 'Another', purpose: 'Judge it by another.', criteria: 'It says enough.', independenceRequirement: 'DIFFERENT_MODEL' });
		await onPolicy('activatePolicy', policyId);
		const told = { ...reviewed(step, policyId), [artifactId]: { artifactType: PERSON_DECISION_ARTIFACT_TYPE },
			[evidenceId]: { contentReference: { command: ['node', '--test'], exitCode: 0, timedOut: false } } };
		await whileDoneBy(step, MODEL, () => whileTold(step, told, async () => {
			reviewer.silent.add(policyId);
			expect((await press(step, 'recordAssurance', { session: 'ordinary', fields: { pwuId } })).answer, 'arrangement: the review does not conclude').toMatchObject({
				status: 400, data: { error: expect.stringContaining(policyId + ' reached INCONCLUSIVE') } });
			for (const session of ['ordinary', 'sponsor'] as const) {
				const { declaredRerunByPwu, reviewHoldByPwu } = await shownTo(step, session) as Readonly<Record<string, Readonly<Record<string, unknown>>>>;
				expect({ rerun: declaredRerunByPwu![pwuId], hold: reviewHoldByPwu![pwuId] }, session).toEqual({ rerun: { policies: [policyId] }, hold: undefined });
			}
		}));
	});

	it('L17c-7: its declared reviews are not run again under a policy edited since to ask for another model, where the record names none that did its work', async () => {
		const step = await openPersonStep(presentation);
		const { supporting: { pwuId, artifactId, evidenceId } } = step;
		const policyId = await onPolicy('createPolicy', 'none', { name: 'Another', purpose: 'Judge it by another.', criteria: 'It says enough.', independenceRequirement: 'DIFFERENT_AGENT' });
		await onPolicy('activatePolicy', policyId);
		const told = { ...reviewed(step, policyId), [artifactId]: { artifactType: PERSON_DECISION_ARTIFACT_TYPE },
			[evidenceId]: { contentReference: { command: ['node', '--test'], exitCode: 0, timedOut: false } } };
		await whileTold(step, told, async () => {
			reviewer.silent.add(policyId);
			expect((await press(step, 'recordAssurance', { session: 'ordinary', fields: { pwuId } })).answer, 'arrangement: the review does not conclude').toMatchObject({
				status: 400, data: { error: expect.stringContaining(policyId + ' reached INCONCLUSIVE') } });
			reviewer.silent.clear();
			await onPolicy('editPolicy', policyId, { independenceRequirement: 'DIFFERENT_MODEL' });
			expect(await press(step, 'rerunDeclaredReviews', { session: 'ordinary', fields: { pwuId, rationale: 'Ask again.' } })).toEqual(refusal(400, unshowable(policyId, 'DIFFERENT_MODEL')));
		});
	});

	it('L17c-7: a unit of the same kind that no person performs asks the Baseline Promotion policy again whoever its evaluator is', async () => {
		const step = await openPersonStep(presentation, { supportingKind: 'PRODUCT_BASELINE_PROMOTION' });
		const { pwuId, artifactId, evidenceId } = step.supporting;
		await onPolicy('editPolicy', PROMOTION, { independenceRequirement: 'DIFFERENT_AGENT' });
		const told = { ...reviewed(step, PROMOTION), [artifactId]: { artifactType: PERSON_DECISION_ARTIFACT_TYPE },
			[evidenceId]: { contentReference: { command: ['node', '--test'], exitCode: 0, timedOut: false } } };
		await whileTold(step, told, async () => {
			reviewer.silent.add(PROMOTION);
			expect((await press(step, 'recordAssurance', { session: 'ordinary', fields: { pwuId } })).answer, 'arrangement: the review does not conclude').toMatchObject({
				status: 400, data: { error: expect.stringContaining(PROMOTION + ' reached INCONCLUSIVE') } });
			const { declaredRerunByPwu, reviewHoldByPwu } = await shownTo(step, 'ordinary') as Readonly<Record<string, Readonly<Record<string, unknown>>>>;
			expect({ rerun: declaredRerunByPwu![pwuId], hold: reviewHoldByPwu![pwuId] }).toEqual({ rerun: { policies: [PROMOTION] }, hold: undefined });
			reviewer.silent.clear();
			expect((await press(step, 'rerunDeclaredReviews', { session: 'ordinary', fields: { pwuId, rationale: 'Ask again.' } })).answer).toEqual({ advanced: 'declared-reviews-rerun' });
		});
	});

	it('L17c-7: a re-run of its declared reviews is answered by what they concluded', async () => {
		const step = await openPersonStep(presentation);
		const { pwuId } = step.supporting;
		expect(await press(step, 'rerunDeclaredReviews', { session: 'ordinary', fields: { pwuId, rationale: 'Ask again.' } })).toEqual(refusal(400,
			expect.stringMatching(/^Re-running the declared reviews refused: the unit is EXECUTING with its assurance UNASSESSED/)));
	});
});

describe('L17c-7 (D79, amended 2027-01-01) — an approved step whose reviews are in, where another program ends it meanwhile', () => {
	// red first for Abandon, which counted the recorded events once it had read the step: one marked satisfied in between was ended all the same. Mark Satisfied
	// counted them before it compared the step already.
	it.each([
		['abandonPwu', 'markSatisfied', 'Abandonment refused: '],
		['markSatisfied', 'abandonPwu', '']
	] as const)('%s records nothing where the other is %s, whichever of its readings found the record as it was before', async (act, other, refusedAs) => {
		const step = await openPersonStep(presentation);
		await step.judge();
		const pressing = async (pressedAct: typeof act) => (await press(step, pressedAct, { fields: { reason: 'No longer wanted.' } })).answer;
		expect((await press(step, 'recordAssurance')).answer, 'arrangement').toEqual({ advanced: expect.any(String) });
		const pressed = await pressedAtEachReading(async () => expect(await pressing(other), 'arrangement').toEqual({ advanced: expect.any(String) }), () => pressing(act));
		expect(pressed.flatMap(({ events }) => events)).toEqual([]);
		for (const { answer } of pressed) expect(answer).toMatchObject({ status: expect.any(Number), data: { error: expect.any(String) } });
		expect(pressed.at(-1)!.answer, 'CONTROL — the act is taken on the record as it was, and refused only for what was recorded since')
			.toMatchObject({ data: { error: refusedAs + MOVED } });
	});
});

describe('L17c-7 (D79, amended 2027-01-01) — the paid reviews of an approved step, where another program signs the step off meanwhile', () => {
	// red first: the step's state, and for a re-run the verdicts, were read after the approval, and that they no longer went together was found only once the
	// reviews were in, which are paid for.
	it.each(['recordAssurance', 'rerunDeclaredReviews'] as const)('%s asks for none once one of its readings found the other’s', async (act) => {
		const step = await openPersonStep(presentation);
		await step.judge();
		if (act === 'rerunDeclaredReviews') {
			reviewer.silent.add(PROMOTION);
			expect((await press(step, 'recordAssurance')).answer, 'arrangement: a review does not conclude').toMatchObject({ status: 400 });
			reviewer.silent.clear();
		}
		const pressing = () => press(step, act, { fields: { rationale: 'Ask again.' } });
		/** Of each press that asked for its reviews, how many events its readings had found before it asked for the first. */
		const found: number[][] = [];
		const pressed = await pressedAtEachReading(async () => expect((await pressing()).answer, 'arrangement').toEqual({ advanced: expect.any(String) }), async () => {
			reviewer.meanwhile = () => {
				reviewer.meanwhile = undefined;
				found.push(vi.mocked(step.engine.readAllEvents).mock.results.map(({ value }) => (value as readonly unknown[]).length));
			};
			return (await pressing()).answer;
		});
		expect(found.length, 'CONTROL — an act that found the record as it was asks for its reviews').toBeGreaterThan(0);
		for (const counts of found) expect(new Set(counts).size).toBe(1);
		expect(pressed.map(({ answer }) => answer)).toContainEqual(expect.objectContaining({ status: 409, data: { error: MOVED } }));
		expect(new Set(pressed.flatMap(({ events }) => events.map(({ aggregateType }) => aggregateType))), 'nothing but the calls themselves').toEqual(new Set(['MODEL_EXCHANGE']));
	});
});
