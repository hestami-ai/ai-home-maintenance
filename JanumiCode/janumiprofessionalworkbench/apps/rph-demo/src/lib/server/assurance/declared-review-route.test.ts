// ⭐⭐ `JAN-EXEC` Phase 7 completion E2 — RECORD ASSURANCE REVIEWS EACH DECLARED POLICY, AND A VERDICT AGAINST THE WORK IS
// RECORDED, NOT REFUSED (`REG-F-523`; `REG-D-110` (3); `REG-D-111` (1); `DESIGN-phase-7-completion.md` B1–B3).
//
// Through the page's own actions, in test mode, with the reviewer NAMED (devin, with its model — test mode admits a named
// tool) and only devin's PROGRAM replaced at its exec seam: `devinPrint` is the real adapter, so the reported model is
// read back from the export devin writes. The executor is the fixture (the declared stand-in executor). The floor's review
// is answered clean; each DECLARED policy's review is answered by its own rubric, read off the prompt — clean, or with
// one BLOCKING criterion NOT MET.
//   · ⛔ PREDICTED RED, read from HEAD's code (not driven at HEAD: its sign-off asked no reviewer, so devin's seam would
//     have received no declared prompt at all): Record Assurance answered `assured`, every declared verdict SATISFIED,
//     computed from the policy's required evidence alone (`supportedDisposition`; `REG-F-523`).
//   · ⭐ NOW: one review per declared policy, its calls recorded on the ASSURANCE plane under the policy; one criterion
//     result per criterion; the verdict computed from the answers — REJECTED, recorded with its blocking finding, the
//     unit's ASSURANCE axis REJECTED (~~canon's route~~ the first half of canon's route, `REG-D-111` (1); ⚠ `E12F` F8: its
//     lifecycle stays UNDER_ASSURANCE, a departure from canon's `UNDER_ASSURANCE → REJECTED`) — and the operator told, the
//     action a failure.
//
// ⛔ HERMETIC. devin's exec seam starts nothing; PATH finds no program.
import type { RequestEvent } from '@sveltejs/kit';
import { vi } from 'vitest';
import { handle as sponsorRequestHook } from '../../../hooks.server.js';

vi.hoisted(() => {
	process.env.RPH_DEMO_MODE = 'test';
});
const sponsorBrowser = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issue = () => randomBytes(32).toString('base64url');
	const sponsor = issue();
	const ordinary = issue();
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(sponsor).digest('hex'));
	vi.stubEnv('STANDALONE_WORKBENCH_SESSION_DIGEST', createHash('sha256').update(ordinary).digest('hex'));
	return { sponsor, ordinary };
});

/** What the seams saw, and the criterion a declared review is to answer NOT MET. Hoisted: the mocks run before the body. */
const seam = vi.hoisted(() => ({
	declared: [] as string[],
	floor: 0,
	unmet: undefined as string | undefined,
	/** ⭐ `E12F` F3 — the declared policies whose review's transport FAILS: the review answers nothing, and is INCONCLUSIVE. */
	failing: new Set<string>(),
	/** ⭐ P5 package B (F1) — text whose FLOOR review is answered with its first criterion NOT MET, BLOCKING: the step waits. */
	floorRefuses: undefined as string | undefined,
	/** ⭐ R3-A F1 — what the host's process-run observer reports for the unit being run: none unless a case says so. */
	observed: undefined as
		| undefined
		| {
				readonly runs: readonly unknown[];
				readonly observedCount: number;
				readonly recordedLimit: number;
		  },
	/**
	 * ⭐ `JAN-EXEC` Phase 7, package M (`REG-D-135` (2); design D1, D4) — AN UNDERTAKING INSTANTIATED AS BEFORE PACKAGE M: its
	 * units record no dependency, as every store made before package M holds them, so a parent may be begun before its
	 * children and a root signed off over a phase that never completed. Set only by the two cases whose subject is a state
	 * the readiness rule now forbids an instantiated Undertaking to reach (D4: an abandoned producer leaves its consumers
	 * unstarted) — the declared review's account of it stays for such Undertakings. Every other case runs as instantiation
	 * now records it: each child accepted before its parent starts.
	 */
	preM: false
}));

// ⭐ Package M — `seam.preM` instantiates as before package M recorded what a unit waits for (`unitDependencies` of nothing).
vi.mock('@janumipwb/rph-projections', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@janumipwb/rph-projections')>();
	return {
		...actual,
		unitDependencies: (...args: Parameters<typeof actual.unitDependencies>) =>
			seam.preM
				? {
						units: args[1].map((u) => ({
							unitId: u.id,
							inputs: [],
							suppliedByIntent: [],
							unproduced: [],
							childIds: [],
							dependencyIds: []
						})),
						loops: [],
						siblingDependencies: []
					}
				: actual.unitDependencies(...args)
	};
});

vi.mock('../execution/model.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../execution/model.js')>();
	return {
		...actual,
		getExecutionSession: vi.fn((selection: Parameters<typeof actual.getExecutionSession>[0]) => {
			const open = actual.getExecutionSession(selection, {
				agyExec: async (_file, args) => ({ stdout: await actual.deterministicExecutionPrint(args[1] ?? '') }),
				openPi: async () => {
					throw new Error('hermetic: no route test opens a real Pi session');
				}
			});
			// ⭑ THE REAL SESSION, its `processRuns` reporting what a case scripted (`seam.observed`), else what it saw.
			// ⭐ Package L17b1 — D85 (reading 3) — the opener's second argument, where its session is kept, passed through.
			return async (context: Parameters<typeof open>[0], place: Parameters<typeof open>[1]) => {
				const session = await open(context, place);
				return {
					...session,
					processRuns: () =>
						(seam.observed ?? session.processRuns()) as ReturnType<typeof session.processRuns>
				};
			};
		})
	};
});

vi.mock('../tools/devin-reviewer.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../tools/devin-reviewer.js')>();
	const { writeFile } = await import('node:fs/promises');
	const { SEEDED_REASONING_REVIEW_CRITERIA } = await import('@janumipwb/rph-assurance');
	return {
		...actual,
		devinPrint: vi.fn((prompt: string) =>
			actual.devinPrint(prompt, async (_file, args) => {
				const exportPath = args[args.indexOf('--export') + 1];
				if (exportPath !== undefined)
					await writeFile(
						exportPath,
						JSON.stringify({ steps: [{ extra: { generation_model: 'fixture-assurance-model' } }] }),
						'utf8'
					);
				// ⭐ A declared review is answered by ITS rubric, read off the prompt; the floor's by the seeded floor rubric.
				const declared = prompt.includes('declared assurance policy');
				if (declared) seam.declared.push(prompt);
				else seam.floor += 1;
				// ⭐ `E12F` F3 — a declared review of a FAILING policy: devin's program fails, every try (`seam.failing`).
				if (declared && [...seam.failing].some((id) => prompt.includes(`(${id})`)))
					throw new Error('hermetic: the declared review’s transport is down');
				// ⭐ P5 package B (F1) — a floor review of the work `seam.floorRefuses` names: its first criterion NOT MET.
				if (!declared && seam.floorRefuses !== undefined && prompt.includes(seam.floorRefuses))
					return {
						stdout: JSON.stringify({
							findings: [
								{ criterionId: SEEDED_REASONING_REVIEW_CRITERIA[0]!.id, failed: true, statement: 'Not met.', severity: 'BLOCKING' }
							],
							recommendation: 'REJECTED',
							residualUncertainty: []
						})
					};
				const ids = declared
					? [...prompt.matchAll(/^- ([A-Za-z0-9_-]+): .* \[if unmet: [A-Z]+\]$/gm)].map((m) => m[1]!)
					: SEEDED_REASONING_REVIEW_CRITERIA.map((c) => c.id);
				return {
					stdout: JSON.stringify({
						findings: ids.map((id) =>
							declared && id === seam.unmet
								? { criterionId: id, failed: true, statement: `${id} is not met by this work.`, severity: 'BLOCKING' }
								: { criterionId: id, failed: false, statement: 'met' }
						),
						recommendation: 'SATISFIED',
						residualUncertainty: []
					})
				};
			})
		)
	};
});

import { readFileSync } from 'node:fs';
import {
	ArtifactObjectSchema,
	BaselineAcceptanceCandidateConfirmedPayloadSchema,
	DecisionEffectivePayloadSchema,
	EvidenceObjectSchema,
	ExecutionStepSucceededPayloadSchema
} from '@janumipwb/rph-contracts';
import { sha256Hex } from '@janumipwb/rph-contracts/hash';
import { driveAssessmentToAssessing, getObject, listByType, listPwus } from '@janumipwb/rph-engine';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { actions, load } from '../../../routes/undertakings/[id]/+page.server.js';
import { actions as undertakings } from '../../../routes/undertakings/+page.server.js';
import { actionEvent, beginExecute } from '../execution/begin-execute.testing.js';
import { readPersonDecisionRecord } from '../execution/person-decision-record.js';
import { createProcessRunObserver, type ObservedProcessRun } from '../tools/process-run-observer.js';
import { dispatch, dispatchBatch, getArtifactStore, getEngine, mintUiId, resetEngine } from '../workbench.js';
import { noProgramsDirectory } from './no-programs.testing.js';
import { DECLARED_PRODUCING_PROMPT_INTENT, DECLARED_UNIT_PURPOSE_INTENT } from './reasoning-review-validator.js';
import {
	declaredRerunOffer,
	NEVER_ASSESSED,
	nothingToJudge,
	RERUN_DECLARED_REVIEWS,
	STALE_VERSION
} from './declared-policy-signoff.js';
import {
	DECLARED_RERUN_RATIONALE_REQUIRED,
	RERUN_DECLARED_REVIEWS_CITATION
} from '../execution/recovery-authority.js';

// ⭐⭐ `JAN-EXEC` Phase 7, package Z1 — D50 (`REG-D-146`): the product's configured decision model, whose potential
// indications every review asks for before its first reviewer call, stood in for by a double that calls no model —
// as the reviewer's program is. ~~⛔ Production configures none until package Z2, and refuses the review.~~ ⛔ MOVED 2026-11-07
// (`JAN-EXEC` Phase 7, package Z2b): production configures the client from its settings since package Z2a — the server and the
// model (`decision-model.ts`), held to D54's records' identity — and, unconfigured, refuses the review.
vi.mock('./decision-model.js', async (importOriginal) => {
	const { TEST_INDICATIONS } = await import('./indications.testing.js');
	// ⭑ Package L8 (D63): the module's own exports kept — the floor registry reads ~~DECISION_MODEL_ALSO_ACCEPTED~~ DECISION_MODEL_ACCEPTS_LATER_VERSIONS from it (D105; restated 2026-12-07) — and the client alone stood in for.
	return { ...(await importOriginal<typeof import('./decision-model.js')>()), configuredIndications: () => TEST_INDICATIONS };
});

const POLICY = 'pol_requirement_coverage';
const LIVE_BACKEND_VARIABLES = [
	'JPWB_ASSURANCE_TOOL',
	'JPWB_ASSURANCE_MODEL',
	'JPWB_JUDGE_MODEL',
	'JPWB_EXECUTOR',
	'JPWB_EXECUTOR_MODEL',
	'JPWB_AGENT',
	'JPWB_DEVIN_BIN',
	'JPWB_AGY_BIN'
] as const;
const RISK = {
	'risk.consequence': 'HIGH',
	'risk.uncertainty': 'MEDIUM',
	'risk.irreversibility': 'LOW',
	'risk.securitySensitivity': 'LOW',
	'risk.regulatoryExposure': 'NONE'
};

/**
 * A MODEL work unit of a type that DECLARES `pol_requirement_coverage`, of a kind it governs — published, instantiated.
 * ⭐ `E12F` F3 — or the policies named: two, so one review can fail to conclude beside one that concludes.
 */
async function declaringModelUnit(policies: readonly string[] = [POLICY]): Promise<string> {
	const pwaId = mintUiId('pwa');
	const typeId = mintUiId('pwut');
	const steps: readonly [string, string, string, Record<string, unknown>][] = [
		['CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { pwaId, name: 'Requirements PWA', description: 'd', domain: 'software', version: '0.1.0' }],
		[
			'DefinePwuType',
			'PWU_TYPE',
			typeId,
			{
				pwuTypeId: typeId,
				pwaId,
				pwuKind: 'REQUIREMENT_DEFINITION',
				name: 'Requirements',
				purpose: 'Write the requirements',
				isRoot: true,
				permittedChildTypeIds: [],
				requiredInputs: [],
				requiredOutputs: [],
				requiredAssurancePolicyIds: [...policies],
				workDischarge: 'MODEL',
				promptTemplate: {
					templateText: 'Write the requirements of {subject}.',
					templateVersion: 1,
					declaredPlaceholders: ['subject'],
					status: 'ACTIVE'
				}
			}
		],
		['SubmitPwaForReview', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['ValidatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['PublishPwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { rootPwuTypeId: typeId }]
	];
	for (const [commandType, aggregateType, aggregateId, payload] of steps) {
		const r = dispatch(commandType, aggregateType, aggregateId, payload);
		expect(r.status, `arrangement: ${commandType} — ${r.error?.message ?? ''}`).toBe('ACCEPTED');
	}
	const created = (await undertakings.create(actionEvent('create', { name: 'Declared Demo', pwaId, ...RISK }) as never)) as {
		created?: string;
		data?: { error?: string };
	};
	expect(created.created, `arrangement: the Undertaking — ${created.data?.error ?? ''}`).toBeDefined();
	return listPwus(getEngine(), created.created!).find((p) => p.state.pwuTypeId === typeId)!.id;
}

const recordAssurance = async (pwuId: string) =>
	(await actions.recordAssurance(actionEvent('recordAssurance', { pwuId }) as never)) as {
		advanced?: string;
		status?: number;
		data?: { error?: string };
	};

/**
 * ⭐ `JAN-EXEC` Phase 7, package M (`REG-D-135` (2); design D2) — a unit ACCEPTED: Record Assurance, then Mark Satisfied, each
 * through the page's own action. A parent instantiated now waits for each child to be accepted before it may start.
 */
async function accepted(pwuId: string, what: string): Promise<void> {
	expect((await recordAssurance(pwuId)).advanced, `arrangement: ${what} assured`).toBe('assured');
	const satisfied = (await actions.markSatisfied(actionEvent('markSatisfied', { pwuId }) as never)) as {
		data?: { error?: string };
	};
	expect(satisfied.data?.error, `arrangement: ${what} satisfied`).toBeUndefined();
}

/** The unit's assessments under the declared policy, and the criterion results and findings recorded against each. */
function declaredRecord(pwuId: string) {
	const events = getEngine().readAllEvents();
	const assessments = listByType(getEngine(), 'ASSURANCE_ASSESSMENT').filter(
			(a) =>
				(a.state as { assurancePolicyId?: string }).assurancePolicyId === POLICY &&
				((a.state as { subjectObjectIds?: string[] }).subjectObjectIds ?? []).includes(pwuId)
		);
	const ids = new Set(assessments.map((a) => a.id));
	return {
		assessments: assessments.map((a) => a.state as Record<string, unknown>),
		results: events
			.filter((e) => e.eventType === 'AssuranceCriterionEvaluated' && ids.has(String((e.payload as { assessmentId?: string }).assessmentId)))
			.map((e) => e.payload as { criterionId: string; result: string }),
		findings: events
			.filter((e) => e.eventType === 'AssuranceObservationRecorded' && ids.has(String((e.payload as { assessmentId?: string }).assessmentId)))
			.map((e) => e.payload as { findingCode: string; severity: string })
	};
}

beforeEach(() => {
	resetEngine('reference');
	seam.declared.length = 0;
	seam.floor = 0;
	seam.unmet = undefined;
	seam.failing.clear();
	seam.floorRefuses = undefined;
	seam.observed = undefined;
	seam.preM = false;
	vi.stubEnv('PATH', noProgramsDirectory());
	for (const v of LIVE_BACKEND_VARIABLES) vi.stubEnv(v, undefined);
	vi.stubEnv('JPWB_ASSURANCE_TOOL', 'devin');
	vi.stubEnv('JPWB_ASSURANCE_MODEL', 'fixture-assurance-model');
});
afterEach(() => {
	vi.unstubAllEnvs();
});

describe('⭐⭐ E2 — Record Assurance reviews each declared policy, and records what the reviewer answered', () => {
	it('⭐ a review answering a BLOCKING criterion NOT MET: REJECTED, recorded with its blocking finding — and the operator is told', async () => {
		const pwuId = await declaringModelUnit();
		const ran = await beginExecute(pwuId);
		expect(ran.data?.error, 'arrangement: Begin & Execute').toBeUndefined();
		seam.unmet = 'RC-01';
		const r = await recordAssurance(pwuId);

		// ⭐ ONE REVIEW, for the one declared policy, judged against ITS purpose and criteria.
		expect(seam.declared, 'one review per declared policy (REG-D-110 (3))').toHaveLength(1);
		expect(seam.declared[0]).toContain('Requirement Coverage (pol_requirement_coverage)');
		// ⭐ RECORDED, NOT REFUSED BEFORE DISPATCH (design B3): the action says what was concluded, never that the unit is assured.
		expect(r.advanced, 'a verdict against the work is not reported as assured').toBeUndefined();
		expect(r.data?.error).toContain(
			`Assurance recorded, and the declared review did not conclude in this PWU's favour: ${POLICY} reached REJECTED`
		);
		const d = declaredRecord(pwuId);
		expect(d.assessments.map((a) => a.assessmentState)).toEqual(['REJECTED']);
		expect(d.results.map((x) => [x.criterionId, x.result])).toEqual([
			['RC-01', 'NOT_MET'],
			['RC-02', 'MET'],
			['RC-03', 'MET'],
			['RC-04', 'MET'],
			['RC-05', 'MET'],
			['RC-06', 'MET']
		]);
		expect(d.findings.map((f) => [f.findingCode, f.severity])).toEqual([['RC-01', 'BLOCKING']]);
		// ⭐ `REG-D-111` (1) — ~~CANON'S ROUTE~~ ITS FIRST HALF: the unit's assurance is REJECTED; ⚠ `E12F` F8: its lifecycle
		// stays under assurance — a departure from canon's `UNDER_ASSURANCE → REJECTED`, kept (the route says why).
		const unit = getObject(getEngine(), pwuId) as { workLifecycleState?: string; assuranceState?: string };
		expect([unit.workLifecycleState, unit.assuranceState]).toEqual(['UNDER_ASSURANCE', 'REJECTED']);
		// ⭐ WHO JUDGED, and the call it made: devin, its model, the review's invocation the token its call was recorded under.
		const evaluator = d.assessments[0]!.evaluator as { actorId?: string; modelId?: string; executionInstanceId?: string };
		expect([evaluator.actorId, evaluator.modelId]).toEqual(['devin', 'fixture-assurance-model']);
		const calls = listByType(getEngine(), 'MODEL_EXCHANGE')
			.map((x) => x.state as { plane?: string; assurancePolicyId?: string; runToken?: string })
			.filter((x) => x.assurancePolicyId === POLICY);
		expect(calls.map((x) => [x.plane, x.runToken])).toEqual([['ASSURANCE', evaluator.executionInstanceId]]);
		// ⭐ `REG-F-514` — the producer is the model that did the work, never the operator (a unit that did its own work;
		// ⚠ `E12F` F9: a unit composed of others records its own executor~~, the operator~~ ⭐ R3-A's fix round: the operator
		// who ran its TRANSFORMATION, or the model that ran a MODEL composite's own prompt — (b) below).
		expect((d.assessments[0]!.producer as { actorId?: string }).actorId).toMatch(/^model:/);
	});

	it('⭐ CONTROL — every criterion answered met: SATISFIED, the unit assured', async () => {
		const pwuId = await declaringModelUnit();
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();
		const r = await recordAssurance(pwuId);
		expect([r.advanced, r.data?.error]).toEqual(['assured', undefined]);
		const d = declaredRecord(pwuId);
		expect(d.assessments.map((a) => a.assessmentState)).toEqual(['SATISFIED']);
		expect(d.results).toHaveLength(6);
		expect(d.findings).toEqual([]);
		expect((getObject(getEngine(), pwuId) as { assuranceState?: string }).assuranceState).toBe('SATISFIED');
	});
});

// ── ⛔ `E12F` F4 — WHAT THE REVIEWER IS TOLD ABOUT THE INSTRUCTION, FOR A UNIT COMPOSED OF OTHERS ───────────────────────────
//
// The root is judged over its CHILDREN's work (`REG-D-111` (2)), and its instruction is ITS OWN PURPOSE: no agent was given it,
// and each child's work was produced under the child's own prompt. The framing said the work was produced "by the agents
// that did its children's work, which was given exactly this instruction" — a false account of the subject, which `R14`
// calls worse than no review.

/** The root's purpose, as its type declares it: what the root's declared review shows as the standard. */
const ROOT_PURPOSE = 'Realize the requirements of the product from the work of its phase.';

/**
 * A root type over ONE child type — the child a MODEL unit declaring `pol_requirement_coverage`, with its own prompt; the
 * root a HUMAN unit (a TRANSFORMATION, no prompt) declaring `pol_intent_preservation` — published and instantiated.
 * ⭐ R3-A F1 — or the root a MODEL unit with a prompt of its own, as half B's agent may declare it.
 */
async function rootOverAChild(rootDischarge: 'HUMAN' | 'MODEL' = 'HUMAN'): Promise<{ readonly root: string; readonly child: string }> {
	const pwaId = mintUiId('pwa');
	const childType = mintUiId('pwut');
	const rootType = mintUiId('pwut');
	const steps: readonly [string, string, string, Record<string, unknown>][] = [
		['CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { pwaId, name: 'Realization PWA', description: 'd', domain: 'software', version: '0.1.0' }],
		[
			'DefinePwuType',
			'PWU_TYPE',
			childType,
			{
				pwuTypeId: childType,
				pwaId,
				pwuKind: 'REQUIREMENT_DEFINITION',
				name: 'Requirements',
				purpose: 'Write the requirements',
				isRoot: false,
				permittedChildTypeIds: [],
				requiredInputs: [],
				requiredOutputs: [],
				requiredAssurancePolicyIds: [POLICY],
				workDischarge: 'MODEL',
				promptTemplate: {
					templateText: 'Write the requirements of {subject}.',
					templateVersion: 1,
					declaredPlaceholders: ['subject'],
					status: 'ACTIVE'
				}
			}
		],
		[
			'DefinePwuType',
			'PWU_TYPE',
			rootType,
			{
				pwuTypeId: rootType,
				pwaId,
				pwuKind: 'PRODUCT_REALIZATION',
				name: 'Realization',
				purpose: ROOT_PURPOSE,
				isRoot: true,
				permittedChildTypeIds: [childType],
				permittedChildren: [{ typeId: childType, cardinality: 'M1' }],
				requiredInputs: [],
				requiredOutputs: [],
				requiredAssurancePolicyIds: ['pol_intent_preservation'],
				workDischarge: rootDischarge,
				...(rootDischarge === 'MODEL'
					? {
							promptTemplate: {
								templateText: 'Realize the product of {subject}.',
								templateVersion: 1,
								declaredPlaceholders: ['subject'],
								status: 'ACTIVE'
							}
						}
					: {})
			}
		],
		['SubmitPwaForReview', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['ValidatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['PublishPwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { rootPwuTypeId: rootType }]
	];
	for (const [commandType, aggregateType, aggregateId, payload] of steps) {
		const r = dispatch(commandType, aggregateType, aggregateId, payload);
		expect(r.status, `arrangement: ${commandType} — ${r.error?.message ?? ''}`).toBe('ACCEPTED');
	}
	const created = (await undertakings.create(actionEvent('create', { name: 'Composed Demo', pwaId, ...RISK }) as never)) as {
		created?: string;
		data?: { error?: string };
	};
	expect(created.created, `arrangement: the Undertaking — ${created.data?.error ?? ''}`).toBeDefined();
	const units = listPwus(getEngine(), created.created!);
	return {
		root: units.find((p) => p.state.pwuTypeId === rootType)!.id,
		child: units.find((p) => p.state.pwuTypeId === childType)!.id
	};
}

describe('⛔ E12F F4 — the root’s declared review is told only what is true of its subject', () => {
	it('⛔ the root’s declared prompt does not say its children were given the root’s instruction: the root’s PURPOSE is the standard, and each child’s work was made under its own instruction', async () => {
		// ⛔ PREDICTED RED, read from the code: the framing's one intent line — "produced … by a DIFFERENT AI agent (for a unit
		// composed of others, by the agents that did its children's work), which was given exactly this instruction:" — above
		// the ROOT's purpose, an instruction no agent was given.
		const { root, child } = await rootOverAChild();
		// ⭑ Package M (`REG-D-135` (2)) — THE ARRANGEMENT'S ORDER MOVED, ITS SUBJECT DID NOT: the root waits for its child, so the
		// child runs and is accepted first. ~~The root's Begin & Execute, then the child's, then the child's sign-off.~~
		expect((await beginExecute(child)).data?.error, 'arrangement: the child’s Begin & Execute').toBeUndefined();
		await accepted(child, 'the child');
		expect((await beginExecute(root)).data?.error, 'arrangement: the root’s Begin & Execute').toBeUndefined();
		seam.declared.length = 0;
		await recordAssurance(root);
		expect(seam.declared, 'one declared review of the root').toHaveLength(1);
		const prompt = seam.declared[0]!;
		// ⛔ No claim that anyone was given this instruction — it is the root's purpose.
		expect(prompt, 'the root’s prompt says an agent was given its instruction').not.toContain('which was given exactly this instruction');
		expect(prompt).not.toContain('by the agents that did its children');
		// ⭐ What is true: the unit's own purpose is the standard, and each work product was made under its own unit's instruction.
		expect(prompt).toContain(DECLARED_UNIT_PURPOSE_INTENT);
		expect(prompt).toContain(ROOT_PURPOSE);
		expect(prompt).toContain('"workUnit":"Requirements"');
	});

	it('⭐ CONTROL — a unit that did its own work is still told, truly, that its producer was given exactly this instruction', async () => {
		const pwuId = await declaringModelUnit();
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();
		await recordAssurance(pwuId);
		expect(seam.declared).toHaveLength(1);
		expect(seam.declared[0]).toContain(DECLARED_PRODUCING_PROMPT_INTENT);
		expect(seam.declared[0]).not.toContain(DECLARED_UNIT_PURPOSE_INTENT);
	});
});

// ── ⭐⭐ `E12F` F3 — A DECLARED REVIEW THAT DID NOT CONCLUDE MAY BE RE-RUN, BY THE PERSON (`REG-D-112` (a)) ─────────────────────
//
// ⛔ One INCONCLUSIVE declared verdict STRANDED its unit: UNDER_ASSURANCE and ASSESSING, Record Assurance offered only while
// EXECUTING, and P7-6R's re-run reaching only a unit WAITING after a refused step — nothing moved it but Abandon.

const IP = 'pol_intent_preservation';
const RATIONALE = 'The intent review’s call failed at the transport; I am re-running it.';

/** What the page shows of the unit's declared re-run: the load's own view, or nothing. */
async function declaredRerunShown(pwuId: string): Promise<{ readonly policies: readonly string[] } | undefined> {
	const undertakingId = String((getObject(getEngine(), pwuId) as { undertakingId?: string }).undertakingId);
	const data = (await load({ params: { id: undertakingId } } as never)) as unknown as {
		readonly declaredRerunByPwu?: Readonly<Record<string, { readonly policies: readonly string[] }>>;
	};
	return data.declaredRerunByPwu?.[pwuId];
}

const rerunDeclared = async (pwuId: string, rationale = RATIONALE) =>
	(await actions.rerunDeclaredReviews(actionEvent('rerunDeclaredReviews', { pwuId, rationale }) as never)) as {
		advanced?: string;
		data?: { error?: string };
	};

/** The unit's assessments under `policyId`, in the order they were made. */
const assessmentsUnder = (pwuId: string, policyId: string) =>
	listByType(getEngine(), 'ASSURANCE_ASSESSMENT')
		.filter(
			(a) =>
				(a.state as { assurancePolicyId?: string }).assurancePolicyId === policyId &&
				((a.state as { subjectObjectIds?: string[] }).subjectObjectIds ?? []).includes(pwuId)
		)
		.map((a) => ({ id: a.id, state: (a.state as { assessmentState?: string }).assessmentState }));

const axesOf = (pwuId: string) => {
	const u = getObject(getEngine(), pwuId) as { workLifecycleState?: string; assuranceState?: string };
	return [u.workLifecycleState, u.assuranceState];
};

/** A unit declaring two policies, signed off with ONE declared review that did not conclude (its transport failed). */
async function strandedUnit(): Promise<string> {
	const pwuId = await declaringModelUnit([POLICY, IP]);
	expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();
	seam.failing.add(IP);
	const first = await recordAssurance(pwuId);
	expect(first.data?.error, 'arrangement: the intent review did not conclude').toContain(`${IP} reached INCONCLUSIVE`);
	expect(axesOf(pwuId), 'arrangement: the unit is left under assessment').toEqual(['UNDER_ASSURANCE', 'ASSESSING']);
	return pwuId;
}

describe('⭐⭐ E12F F3 (REG-D-112 (a)) — a declared review that did not conclude is offered to the person, and re-run', () => {
	it('⭐ the page offers re-running ONLY the review that did not conclude; the re-run is a NEW assessment beside the old one, the person’s Decision citing REG-D-112 (a) — and the unit is assured', async () => {
		const pwuId = await strandedUnit();
		// ⛔ PREDICTED RED, read from the code: no offer — `load` carried no declared re-run, and no action existed: the unit,
		// UNDER_ASSURANCE and ASSESSING, could be moved by nothing the page offers but Abandon.
		expect(await declaredRerunShown(pwuId), 'the stranded unit is offered no re-run').toEqual({ policies: [IP] });
		seam.failing.clear();
		seam.declared.length = 0;
		const r = await rerunDeclared(pwuId);
		expect([r.advanced, r.data?.error]).toEqual(['declared-reviews-rerun', undefined]);
		// ⭐ ONLY THE REVIEW THAT DID NOT CONCLUDE is re-run: the requirement-coverage verdict that concluded is never asked again.
		expect(seam.declared, 'one review re-run').toHaveLength(1);
		expect(seam.declared[0]).toContain(`(${IP})`);
		// ⭐ EACH A NEW ASSESSMENT, THE OLD ONE KEPT.
		const ip = assessmentsUnder(pwuId, IP);
		expect(ip.map((a) => a.state)).toEqual(['INCONCLUSIVE', 'SATISFIED']);
		expect(assessmentsUnder(pwuId, POLICY).map((a) => a.state)).toEqual(['SATISFIED']);
		// ⭐ THE PERSON'S DECISION, their words then the decision cited, naming the unit and the review it re-runs.
		const decision = listByType(getEngine(), 'DECISION')
			.map((d) => d.state as { selectedOption?: string; rationale?: string; subjectObjectIds?: string[]; decisionType?: string })
			.find((d) => d.selectedOption === RERUN_DECLARED_REVIEWS);
		expect(decision?.rationale).toBe(`${RATIONALE}

${RERUN_DECLARED_REVIEWS_CITATION}`);
		// ⛔ E12's re-review F2 — THE RECORD SAYS WHAT REG-D-112 (a) IS: a decision delegated under the sponsor's REG-D-109 and
		// flagged for the sponsor's confirmation, never a sponsor's ruling, on the Decision's permanent, append-only record.
		expect(decision?.rationale, 'the Decision calls REG-D-112 a ruling').not.toMatch(/ruling REG-D-112|the ruling is the authority/);
		expect(decision?.rationale).toContain(
			'Authority: REG-D-112 (a), a decision delegated under the sponsor’s REG-D-109 and flagged for the sponsor’s confirmation'
		);
		expect(decision?.subjectObjectIds).toEqual([pwuId, ip[0]!.id]);
		// ⭐ THE UNIT, folded over every policy's latest verdict: assured — and offered no re-run now.
		expect(axesOf(pwuId)).toEqual(['UNDER_ASSURANCE', 'SATISFIED']);
		expect(await declaredRerunShown(pwuId)).toBeUndefined();
	});

	it('⛔ a re-run that again does not conclude is recorded — a second INCONCLUSIVE assessment, the unit still under assessment — and the person may choose again', async () => {
		const pwuId = await strandedUnit();
		const r = await rerunDeclared(pwuId);
		expect(r.advanced).toBeUndefined();
		expect(r.data?.error).toContain(`${IP} reached INCONCLUSIVE`);
		expect(assessmentsUnder(pwuId, IP).map((a) => a.state)).toEqual(['INCONCLUSIVE', 'INCONCLUSIVE']);
		expect(axesOf(pwuId)).toEqual(['UNDER_ASSURANCE', 'ASSESSING']);
		expect(await declaredRerunShown(pwuId)).toEqual({ policies: [IP] });
	});

	it('⛔ E12’s re-review F3 — a governing policy NEVER ASSESSED folds beside the re-run as one that did not conclude: the re-run is recorded, the unit stays under assessment, and the person is told which policy', async () => {
		// ⛔ PREDICTED RED, read from the code: `declaredRerunOffer` built `others` with flatMap(latest ?? []), so a governing
		// policy with no assessment was dropped and never folded — the re-run's SATISFIED folded SATISFIED, only the kernel's
		// NEVER_ASSESSED rung refused the hop, and the person got the kernel's message, the re-run's verdict unrecorded.
		const pwuId = await declaringModelUnit([POLICY, IP]);
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();
		// ⭑ A SUSPENDED policy governs nothing (`selectGoverningPolicies`), so Record Assurance assesses the intent review alone —
		// which does not conclude — and the coverage policy, resumed, governs the unit with no assessment of it.
		const policyAct = (commandType: string) => {
			const r = dispatch(commandType, 'ASSURANCE_POLICY', POLICY, { policyId: POLICY });
			expect(r.status, `arrangement: ${commandType} — ${r.error?.message ?? ''}`).toBe('ACCEPTED');
		};
		policyAct('SuspendAssurancePolicy');
		seam.failing.add(IP);
		expect((await recordAssurance(pwuId)).data?.error, 'arrangement').toContain(`${IP} reached INCONCLUSIVE`);
		policyAct('ActivateAssurancePolicy');
		seam.failing.clear();
		expect(assessmentsUnder(pwuId, POLICY), 'arrangement: the coverage policy was assessed').toEqual([]);
		const offer = declaredRerunOffer(getEngine(), pwuId);
		expect('others' in offer ? offer.others : offer, 'a governing policy never assessed was dropped from the fold').toEqual([
			{ policyId: POLICY, assessmentId: null, state: NEVER_ASSESSED }
		]);
		const r = await rerunDeclared(pwuId);
		expect([r.advanced, r.data?.error]).toEqual([
			undefined,
			`The declared reviews were re-run, and each concluded in this PWU's favour; but ${POLICY} was never assessed: ` +
				"this PWU's assurance folds every governing policy's latest verdict, so it stays under assessment (REG-D-112 (a))."
		]);
		// ⭐ THE RE-RUN IS RECORDED — a paid review's verdict (PER-9) — and the unit does not hop.
		expect(assessmentsUnder(pwuId, IP).map((a) => a.state)).toEqual(['INCONCLUSIVE', 'SATISFIED']);
		expect(axesOf(pwuId)).toEqual(['UNDER_ASSURANCE', 'ASSESSING']);
	});

	it('⛔ E12’s polish (the confirm’s F3 general form) — a verdict of a policy NOT re-run that is BOUND TO ANOTHER SEMANTIC VERSION of the unit is not this unit’s, as the kernel reads it (STALE_VERSION): it folds as one that did not conclude, the re-run is recorded, and the person is told which policy', async () => {
		// ⛔ PREDICTED RED, read from the code: `declaredRerunOffer` carried the coverage policy's latest verdict at face value —
		// SATISFIED, though it binds version 2 of a unit at version 1 — so the re-run's SATISFIED folded SATISFIED, the kernel's
		// STALE_VERSION rung (`declaredPolicyVerdicts`) refused the hop, and the person got the kernel's message, the re-run's
		// verdict unrecorded.
		const pwuId = await strandedUnit();
		// ⭑ The kernel admits a verdict bound to a version its subject is not at (`RPH-ASR-010`, unenforced), and test mode's
		// `/test-api/dispatch` reaches it through this same command bus: a later SATISFIED of the coverage policy, binding 2.
		const policy = getObject(getEngine(), POLICY) as { version?: string; criteria?: { id: string }[] };
		const stale = mintUiId('asm');
		const evaluator = { actorId: 'devin', actorType: 'AGENT' as const, displayName: 'devin (fixture-assurance-model)' };
		const steps: [string, string, string, unknown][] = [];
		driveAssessmentToAssessing((...step) => steps.push(step), {
			assessmentId: stale,
			assurancePolicyId: POLICY,
			policyVersion: String(policy.version),
			subjectObjectIds: [pwuId],
			subjectSemanticVersions: { [pwuId]: 2 },
			claimIds: [],
			evaluator
		});
		for (const c of policy.criteria ?? []) steps.push(['RecordCriterionResult', 'ASSURANCE_ASSESSMENT', stale, { criterionId: c.id, result: 'MET' }]);
		steps.push([
			'CompleteAssuranceAssessment',
			'ASSURANCE_ASSESSMENT',
			stale,
			{
				validatorResult: {
					validatorId: 'reviewer.declared-policy',
					validatorVersion: '1',
					policyId: POLICY,
					policyVersion: String(policy.version),
					assessmentId: stale,
					subjectObjectIds: [pwuId],
					subjectSemanticVersions: { [pwuId]: 2 },
					claimResults: [],
					evidenceConsideredIds: [],
					evidenceRejected: [],
					observations: [],
					dispositionRecommendation: 'SATISFIED',
					recommendedControlActions: [],
					residualUncertainty: [],
					limitations: [],
					executionProvenance: { evaluator }
				}
			}
		]);
		for (const [ct, agg, id, payload] of steps) {
			const r = dispatch(ct, agg, id, payload);
			expect(r.status, `arrangement: ${ct} — ${r.error?.message ?? ''}`).toBe('ACCEPTED');
		}
		expect(assessmentsUnder(pwuId, POLICY).map((a) => a.state), 'arrangement').toEqual(['SATISFIED', 'SATISFIED']);
		expect(getEngine().loadObject(pwuId)?.semanticVersion, 'arrangement: the unit is at version 1').toBe(1);
		const offer = declaredRerunOffer(getEngine(), pwuId);
		expect('others' in offer ? offer.others : offer, 'a verdict bound to another version was folded at face value').toEqual([
			{ policyId: POLICY, assessmentId: stale, state: STALE_VERSION }
		]);
		seam.failing.clear();
		const r = await rerunDeclared(pwuId);
		expect([r.advanced, r.data?.error]).toEqual([
			undefined,
			`The declared reviews were re-run, and each concluded in this PWU's favour; but ${POLICY}'s latest verdict is bound to ` +
				"another semantic version of this PWU than its current one: this PWU's assurance folds every governing policy's latest " +
				'verdict, so it stays under assessment (REG-D-112 (a)).'
		]);
		// ⭐ THE RE-RUN IS RECORDED — a paid review's verdict (PER-9) — and the unit does not hop.
		expect(assessmentsUnder(pwuId, IP).map((a) => a.state)).toEqual(['INCONCLUSIVE', 'SATISFIED']);
		expect(axesOf(pwuId)).toEqual(['UNDER_ASSURANCE', 'ASSESSING']);
	});

	/** An act on a policy that keeps its ID. */
	const policyAct = (commandType: 'SuspendAssurancePolicy' | 'ActivateAssurancePolicy', policyId: string) => {
		const r = dispatch(commandType, 'ASSURANCE_POLICY', policyId, { policyId });
		expect(r.status, `arrangement: ${commandType} — ${r.error?.message ?? ''}`).toBe('ACCEPTED');
	};
	/** A later assessment of the unit under the coverage policy, brought as far as one still open, or completed on another version of the unit. */
	const laterAssessment = (pwuId: string, { version, completed }: { version: number; completed: boolean }) => {
		const { version: policyVersion, criteria = [] } = getObject(getEngine(), POLICY) as { version?: string; criteria?: { id: string }[] };
		const [assessmentId, evaluator] = [mintUiId('asm'), { actorId: 'devin', actorType: 'AGENT' as const, displayName: 'devin (fixture-assurance-model)' }];
		const about = { subjectObjectIds: [pwuId], subjectSemanticVersions: { [pwuId]: version }, policyVersion: String(policyVersion) };
		const steps: [string, string, string, unknown][] = [];
		driveAssessmentToAssessing((...step) => steps.push(step), { ...about, assessmentId, assurancePolicyId: POLICY, claimIds: [], evaluator });
		if (completed) {
			for (const { id: criterionId } of criteria) steps.push(['RecordCriterionResult', 'ASSURANCE_ASSESSMENT', assessmentId, { criterionId, result: 'MET' }]);
			steps.push(['CompleteAssuranceAssessment', 'ASSURANCE_ASSESSMENT', assessmentId, { validatorResult: {
				...about, assessmentId, policyId: POLICY, validatorId: 'reviewer.declared-policy', validatorVersion: '1', claimResults: [], evidenceConsideredIds: [],
				evidenceRejected: [], observations: [], dispositionRecommendation: 'SATISFIED', recommendedControlActions: [], residualUncertainty: [], limitations: [],
				executionProvenance: { evaluator }
			} }]);
		}
		for (const [ct, agg, id, payload] of steps) {
			const r = dispatch(ct, agg, id, payload);
			expect(r.status, `arrangement: ${ct} — ${r.error?.message ?? ''}`).toBe('ACCEPTED');
		}
	};
	const reviewHoldShown = async (pwuId: string) => {
		const undertakingId = String((getObject(getEngine(), pwuId) as { undertakingId?: string }).undertakingId);
		return ((await load({ params: { id: undertakingId } } as never)) as unknown as { readonly reviewHoldByPwu: Readonly<Record<string, string>> }).reviewHoldByPwu;
	};
	/** The assessments that the unit's last recorded move names. */
	const namedByTheLastMove = (pwuId: string) =>
		getEngine().readAllEvents().findLast((e) => e.eventType === 'PwuStateChanged' && e.aggregateId === pwuId)?.payload as { supportingObjectIds?: string[] };

	// red first: the fold passed over it and the unit's assurance named the new verdict alone, though the kernel counts both.
	it('L17c-7 (red first): the re-run folds and names the verdict of a declared policy that is no longer in force, as the kernel counts it', async () => {
		const pwuId = await strandedUnit();
		policyAct('SuspendAssurancePolicy', POLICY);
		seam.failing.clear();
		const given = assessmentsUnder(pwuId, POLICY)[0]!.id;
		const offer = declaredRerunOffer(getEngine(), pwuId);
		expect('others' in offer ? offer.others : offer).toEqual([{ policyId: POLICY, assessmentId: given, state: 'SATISFIED' }]);
		expect((await rerunDeclared(pwuId)).advanced).toBe('declared-reviews-rerun');
		expect(namedByTheLastMove(pwuId).supportingObjectIds).toEqual([assessmentsUnder(pwuId, IP).at(-1)!.id, given]);
	});

	it.each([
		['still open', { version: 1, completed: false }],
		['bound to another version of the unit', { version: 2, completed: true }]
	])('L17c-7: a policy no longer in force does not count where its latest assessment is %s', async (_which, later) => {
		const pwuId = await strandedUnit();
		laterAssessment(pwuId, later);
		policyAct('SuspendAssurancePolicy', POLICY);
		seam.failing.clear();
		const offer = declaredRerunOffer(getEngine(), pwuId);
		expect('others' in offer ? offer.others : offer).toEqual([]);
		expect((await rerunDeclared(pwuId)).advanced).toBe('declared-reviews-rerun');
		expect(axesOf(pwuId)).toEqual(['UNDER_ASSURANCE', 'SATISFIED']);
	});

	it('L17c-7: a policy whose latest assessment of the unit is still open stands beside the re-run as open, also where that one is of another version of the unit', async () => {
		const pwuId = await strandedUnit();
		laterAssessment(pwuId, { version: 2, completed: false });
		const open = assessmentsUnder(pwuId, POLICY).at(-1)!;
		expect(open.state, 'arrangement').toBe('ASSESSING');
		const offer = declaredRerunOffer(getEngine(), pwuId);
		expect('others' in offer ? offer.others : offer).toEqual([{ policyId: POLICY, assessmentId: open.id, state: 'ASSESSING' }]);
	});

	// red first: alone, it was told that no review had ended INCONCLUSIVE; beside a second one a paid review was asked, whose verdict the kernel then refused to record.
	it.each([[[IP]], [[IP, POLICY]]])('L17c-7 (red first): no review is asked, and the page says why, while a policy whose review did not conclude is not in force; silent: %j', async (silent) => {
		const pwuId = await declaringModelUnit([POLICY, IP]);
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();
		for (const policyId of silent) seam.failing.add(policyId);
		expect((await recordAssurance(pwuId)).data?.error, 'arrangement').toContain(`${IP} reached INCONCLUSIVE`);
		seam.failing.clear();
		seam.declared.length = 0;
		expect(await reviewHoldShown(pwuId)).toEqual({});
		policyAct('SuspendAssurancePolicy', IP);
		const why = `the review under ${IP} (NOT_ACTIVE — status is SUSPENDED) did not conclude, and it can be asked again only while its policy is in force; ` +
			'a suspended policy can be activated again on the PWA page, a replaced one cannot';
		expect(await declaredRerunShown(pwuId)).toBeUndefined();
		expect(await reviewHoldShown(pwuId)).toEqual({ [pwuId]: `Its declared reviews cannot be asked again: ${why}.` });
		expect((await rerunDeclared(pwuId)).data?.error).toBe('Re-running the declared reviews refused: ' + why);
		expect(seam.declared, 'no review was asked').toEqual([]);

		policyAct('ActivateAssurancePolicy', IP);
		expect((await rerunDeclared(pwuId)).advanced).toBe('declared-reviews-rerun');
	});

	it('⛔ refused, with nothing dispatched: no rationale; a unit whose declared review CONCLUDED AGAINST the work (REG-D-105 (3)); and a unit with none that did not conclude', async () => {
		const stranded = await strandedUnit();
		const before = getEngine().readAllEvents().length;
		const unsaid = await rerunDeclared(stranded, '');
		expect(unsaid.data?.error).toBe(DECLARED_RERUN_RATIONALE_REQUIRED);
		expect(getEngine().readAllEvents().length, 'a refusal dispatched something').toBe(before);

		// A declared REJECTED is not re-reviewed: it goes canon's route (REG-D-111 (1)), the unit's assurance REJECTED.
		const rejected = await declaringModelUnit();
		expect((await beginExecute(rejected)).data?.error).toBeUndefined();
		seam.unmet = 'RC-01';
		await recordAssurance(rejected);
		seam.unmet = undefined;
		expect(await declaredRerunShown(rejected), 'a REJECTED unit is offered a re-review').toBeUndefined();
		expect((await rerunDeclared(rejected)).data?.error).toContain(
			`Re-running the declared reviews refused: a declared review concluded against the work (${POLICY} REJECTED): a REJECTED is not re-reviewed`
		);

		// An assured unit: nothing did not conclude.
		const assured = await declaringModelUnit();
		expect((await beginExecute(assured)).data?.error).toBeUndefined();
		expect((await recordAssurance(assured)).advanced).toBe('assured');
		expect(await declaredRerunShown(assured)).toBeUndefined();
		expect((await rerunDeclared(assured)).data?.error).toContain(
			'Re-running the declared reviews refused: the unit is UNDER_ASSURANCE with its assurance SATISFIED'
		);
	});

	it('⭐ the markup: the re-run is offered on an UNDER_ASSURANCE row, only where the load offers it, and asks for the person’s rationale', () => {
		const markup = readFileSync(new URL('../../../routes/undertakings/[id]/+page.svelte', import.meta.url), 'utf8');
		const row = markup.indexOf("{:else if p.workLifecycleState === 'UNDER_ASSURANCE'}");
		const gate = markup.indexOf('{#if (!p.requiresSponsorSignoff || data.sponsorApprovalByPwu?.[p.id]) && data.declaredRerunByPwu[p.id]}');
		const form = markup.indexOf('action="?/rerunDeclaredReviews"');
		expect([row > -1, gate > row, form > gate], 'the re-run is offered outside the UNDER_ASSURANCE row’s gate').toEqual([true, true, true]);
		const formMarkup = markup.slice(form, markup.indexOf('</form>', form));
		expect(formMarkup).toMatch(/name="rationale"[^>]*required/);
		// ⛔ E12's re-review F7 — INSIDE THAT BRANCH, not merely after its opening: the gate and the form lie before the next
		// `{:else if`, which opens the SATISFIED row's. Order alone held with the form moved into any later branch.
		const nextBranch = markup.indexOf('{:else if', row + 1);
		expect([gate < nextBranch, form < nextBranch], 'the re-run is offered in a branch after the UNDER_ASSURANCE row’s').toEqual([
			true,
			true
		]);
		// ⛔ AND THE PAID LANE PRESSES WHAT THE PAGE DRAWS: its rule finds the form by its test ids (`phase7-operator.ts`,
		// `declaredRerunOffered` and `rerunDeclared`), and nothing else ties them to this markup — each must be on this form.
		const operator = readFileSync(new URL('../../../../e2e-live-exec/phase7-operator.ts', import.meta.url), 'utf8');
		const laneIds = [...new Set([...operator.matchAll(/getByTestId\('(rerun-declared-[a-z-]+)'\)/g)].map((m) => m[1]!))];
		expect(laneIds, 'arrangement: the lane presses the form by its field and its button').toHaveLength(2);
		for (const id of laneIds) expect(formMarkup, `the lane presses ${id}, which the form does not carry`).toContain(`data-testid="${id}"`);
	});
});

// ── ⛔ THE MERGE'S FIX ROUND, F1 — A UNIT COMPOSED OF OTHERS WHOSE CHILDREN'S WORK HOLDS NOTHING TO JUDGE ────────────────────
//
// A unit composed of others is judged over its CHILDREN's work (`REG-D-111` (2)), a rule written for §3.2's two levels. Half B
// lets the agent publish a tree of any depth, and a child composed of others contributes no work of its own: its
// TRANSFORMATION completes with none. So the root of a three-level tree had its declared reviews asked over no work product
// and no command — a paid review per policy, each verdict recorded over work no reviewer was shown.
//
// ⭐⭐ R3-A F1 — `REG-D-111` (2)'S GENERAL FORM (the lead's delegated decision of 2026-10-16, registered as REG-D-114 (11)):
// ~~refused when no CHILD's work holds anything~~ — a unit composed of others is judged over the work its WHOLE SUBTREE
// produced: its own work product and commands where it produced any (a MODEL composite), then every unit below it, each
// under the title of the unit that made it. It is refused as having nothing to judge only when neither it nor any unit below
// it holds a work product or a command.

/** The work a declared review was shown: its one line of JSON (`declaredPolicyReviewInput`), read back off the prompt. */
function workOf(prompt: string): {
	readonly workProducts: readonly { readonly workUnit: string; readonly workProduct: string }[];
	readonly commands: readonly { readonly workUnit: string; readonly command: readonly string[] }[];
} {
	const line = prompt.split('\n').filter((l) => l.startsWith('{"workProducts":'));
	expect(line, 'arrangement: the prompt shows its work as one line of JSON').toHaveLength(1);
	return JSON.parse(line[0]!) as ReturnType<typeof workOf>;
}

/** One command the host ran to completion and retained, under `argv`. */
const aRun = (argv: readonly string[]): Omit<ObservedProcessRun, 'ordinal'> => ({
	argv,
	exitCode: 0,
	timedOut: false,
	durationMs: 12,
	outputComplete: true,
	omittedRegions: [],
	retention: {
		retained: true,
		workspaceOwnerId: 'arranged',
		purgeability: 'PURGEABLE_AT_EXPIRY',
		stdoutPath: 'captures/run-1/stdout.txt',
		stderrPath: 'captures/run-1/stderr.txt',
		omittedRegions: [],
		omissionsPath: 'captures/run-1/omissions.json'
	},
	stdout: 'run-1: 1 passed\n',
	stderr: ''
});

/** What the host's REAL observer reports after `runs` complete — its own bound applied (`process-run-observer.ts`). */
function observedRuns(runs: readonly Omit<ObservedProcessRun, 'ordinal'>[]) {
	const observer = createProcessRunObserver();
	for (const run of runs) observer.ran(run);
	return observer.observed();
}

/**
 * A root over ~~ONE unit~~ ⭐ R3-A F1: TWO units composed of others, each over ONE model unit — three levels, as half B's
 * shared tree has (`verif/phase7-half-b.test.ts`) — published and instantiated: the root and the two above the model units
 * HUMAN, each a TRANSFORMATION that produces nothing, each declaring `pol_intent_preservation`; the model units `Requirements`,
 * declaring `pol_requirement_coverage`, and `Acceptance tests`, declaring nothing.
 */
async function threeLevelTree(): Promise<{
	readonly root: string;
	readonly middle: string;
	readonly leaf: string;
	readonly otherMiddle: string;
	readonly otherLeaf: string;
}> {
	const pwaId = mintUiId('pwa');
	const leafType = mintUiId('pwut');
	const otherLeafType = mintUiId('pwut');
	const middleType = mintUiId('pwut');
	const otherMiddleType = mintUiId('pwut');
	const rootType = mintUiId('pwut');
	const composite = (typeId: string, childTypes: readonly string[], name: string, pwuKind: string, purpose: string, isRoot: boolean) => ({
		pwuTypeId: typeId,
		pwaId,
		pwuKind,
		name,
		purpose,
		isRoot,
		permittedChildTypeIds: [...childTypes],
		permittedChildren: childTypes.map((typeId) => ({ typeId, cardinality: 'M1' })),
		requiredInputs: [],
		requiredOutputs: [],
		requiredAssurancePolicyIds: [IP],
		workDischarge: 'HUMAN'
	});
	const modelUnit = (typeId: string, name: string, pwuKind: string, policies: readonly string[]) => ({
		pwuTypeId: typeId,
		pwaId,
		pwuKind,
		name,
		purpose: `${name}, written`,
		isRoot: false,
		permittedChildTypeIds: [],
		requiredInputs: [],
		requiredOutputs: [],
		requiredAssurancePolicyIds: [...policies],
		workDischarge: 'MODEL',
		promptTemplate: {
			templateText: `Write the ${name.toLowerCase()} of {subject}.`,
			templateVersion: 1,
			declaredPlaceholders: ['subject'],
			status: 'ACTIVE'
		}
	});
	const steps: readonly [string, string, string, Record<string, unknown>][] = [
		['CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { pwaId, name: 'Three-level PWA', description: 'd', domain: 'software', version: '0.1.0' }],
		['DefinePwuType', 'PWU_TYPE', leafType, modelUnit(leafType, 'Requirements', 'REQUIREMENT_DEFINITION', [POLICY])],
		['DefinePwuType', 'PWU_TYPE', otherLeafType, modelUnit(otherLeafType, 'Acceptance tests', 'TEST_DEFINITION', [])],
		['DefinePwuType', 'PWU_TYPE', middleType, composite(middleType, [leafType], 'Architecture', 'ARCHITECTURE_DEFINITION', 'Define the architecture, through the requirements beneath it.', false)],
		['DefinePwuType', 'PWU_TYPE', otherMiddleType, composite(otherMiddleType, [otherLeafType], 'Verification', 'INTEGRATED_PRODUCT_VALIDATION', 'Verify the product, through the acceptance tests beneath it.', false)],
		['DefinePwuType', 'PWU_TYPE', rootType, composite(rootType, [middleType, otherMiddleType], 'Realization', 'PRODUCT_REALIZATION', ROOT_PURPOSE, true)],
		['SubmitPwaForReview', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['ValidatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['PublishPwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { rootPwuTypeId: rootType }]
	];
	for (const [commandType, aggregateType, aggregateId, payload] of steps) {
		const r = dispatch(commandType, aggregateType, aggregateId, payload);
		expect(r.status, `arrangement: ${commandType} — ${r.error?.message ?? ''}`).toBe('ACCEPTED');
	}
	const created = (await undertakings.create(actionEvent('create', { name: 'Three-level Demo', pwaId, ...RISK }) as never)) as {
		created?: string;
		data?: { error?: string };
	};
	expect(created.created, `arrangement: the Undertaking — ${created.data?.error ?? ''}`).toBeDefined();
	const units = listPwus(getEngine(), created.created!);
	const of = (typeId: string) => units.find((p) => p.state.pwuTypeId === typeId)!.id;
	return {
		root: of(rootType),
		middle: of(middleType),
		leaf: of(leafType),
		otherMiddle: of(otherMiddleType),
		otherLeaf: of(otherLeafType)
	};
}

describe('⭐⭐ R3-A F1 — a unit composed of others is judged over the work its WHOLE SUBTREE produced, and refused only when none of it holds anything', () => {
	it('⭐ (a) a three-level tree, as half B may publish: the root’s declared review is shown each model unit’s work, two levels down, under its own unit — and the unit above a model unit is reviewed over its child’s (the control)', async () => {
		// ⛔ RED BEFORE R3-A, read from the code: `declaredReviewWorkOf` gathered the root's CHILDREN only — two units composed of
		// others, whose TRANSFORMATIONs completed with no output — and refused the root (`nothingToJudge`): the work its declared
		// policies are about, its model units', was never shown to any review of it.
		const t = await threeLevelTree();
		// ⭑ Package M (`REG-D-135` (2)) — THE ARRANGEMENT'S ORDER MOVED, ITS SUBJECT DID NOT: each unit runs only once the units
		// below it are accepted, so the leaves run first, then the units above them, the root last. ~~The root and the two
		// units above the leaves first, then the leaves.~~
		// ⭑ The requirements unit runs one command, two levels below the root.
		seam.observed = observedRuns([aRun(['node', '--test', 'test/requirements.test.js'])]);
		expect((await beginExecute(t.leaf)).data?.error, 'arrangement: the requirements unit ran, and one command').toBeUndefined();
		seam.observed = undefined;
		expect((await beginExecute(t.otherLeaf)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();
		await accepted(t.leaf, 'the model unit');
		await accepted(t.otherLeaf, 'the acceptance tests');
		for (const pwuId of [t.middle, t.otherMiddle])
			expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();
		// ⭑ THE CONTROL: a unit above a model unit, reviewed over its child's work product, as before.
		seam.declared.length = 0;
		expect((await recordAssurance(t.middle)).advanced, 'the middle unit, over its child’s work product, was not signed off').toBe('assured');
		expect(seam.declared, 'one review of the middle unit’s one declared policy').toHaveLength(1);
		expect(workOf(seam.declared[0]!).workProducts.map((w) => w.workUnit)).toEqual(['Requirements']);
		const satisfiedMiddle = (await actions.markSatisfied(actionEvent('markSatisfied', { pwuId: t.middle }) as never)) as {
			data?: { error?: string };
		};
		expect(satisfiedMiddle.data?.error, 'arrangement: the middle unit satisfied').toBeUndefined();
		await accepted(t.otherMiddle, 'the verification unit');
		expect((await beginExecute(t.root)).data?.error, 'arrangement: the root’s Begin & Execute').toBeUndefined();

		seam.declared.length = 0;
		const r = await recordAssurance(t.root);
		expect([r.advanced, r.data?.error], 'the root of a three-level tree was refused, its model units’ work never shown').toEqual([
			'assured',
			undefined
		]);
		expect(seam.declared, 'one review of the root’s one declared policy').toHaveLength(1);
		// ⭐ EVERY MODEL UNIT'S WORK PRODUCT, under its own unit, depth first in the store's order — and nothing for the two units
		// composed of others between them, whose TRANSFORMATIONs produced nothing.
		const work = workOf(seam.declared[0]!);
		expect(work.workProducts.map((w) => w.workUnit), 'the work the root’s review was shown').toEqual(['Requirements', 'Acceptance tests']);
		// ⭑ Each its own unit's: the fixture's work product echoes the prompt it was given, which names its unit as the subject.
		expect(work.workProducts.map((w) => w.workProduct.includes(` of ${w.workUnit}.`)), 'each work product its own unit’s').toEqual([
			true,
			true
		]);
		expect(work.commands.map((c) => [c.workUnit, c.command.join(' ')]), 'the command run two levels down').toEqual([
			['Requirements', 'node --test test/requirements.test.js']
		]);
		// ⭑ Its own purpose the standard, and each work product made under its own unit's instruction (`E12F` F4).
		expect(seam.declared[0]).toContain(DECLARED_UNIT_PURPOSE_INTENT);
		expect(seam.declared[0]).toContain(ROOT_PURPOSE);
		// ⭐ L17c-7 (D79) — the two units between them completed, and by no person's Decision: neither is named as a unit nothing is shown of.
		expect(seam.declared[0]).not.toMatch(/^The work unit /m);
	});

	it('⭐ (b) a MODEL root’s OWN work product, and the command it ran, are judged beside its child’s work — its own first, under its own title — and its verdict names a model as producer, never the operator', async () => {
		// ⛔ RED BEFORE R3-A, read from the code: a unit with children was judged over its CHILDREN's work alone, so a root that ran
		// a model of its own — half B's agent may declare one — had its declared reviews asked without the work it produced.
		const { root, child } = await rootOverAChild('MODEL');
		// ⭑ Package M (`REG-D-135` (2)) — THE ARRANGEMENT'S ORDER MOVED, ITS SUBJECT DID NOT: the child runs and is accepted, then
		// the MODEL root runs its own model and command. ~~The root first, then the child, then the child's sign-off.~~
		expect((await beginExecute(child)).data?.error, 'arrangement: the child’s Begin & Execute').toBeUndefined();
		await accepted(child, 'the child');
		seam.observed = observedRuns([aRun(['node', '--test', 'test/acceptance.test.js'])]);
		expect((await beginExecute(root)).data?.error, 'arrangement: the root ran its model, and one command').toBeUndefined();
		seam.observed = undefined;
		seam.declared.length = 0;
		expect((await recordAssurance(root)).advanced, 'the MODEL root was not signed off').toBe('assured');
		expect(seam.declared, 'one declared review of the root').toHaveLength(1);
		const work = workOf(seam.declared[0]!);
		expect(work.workProducts.map((w) => w.workUnit), 'the root’s own work product left out of its declared review').toEqual([
			'Realization',
			'Requirements'
		]);
		expect(work.workProducts[0]!.workProduct, 'the root’s own work product, as its model produced it').toContain(
			'Realize the product of Realization.'
		);
		expect(work.commands.map((c) => [c.workUnit, c.command.join(' ')]), 'the command the root ran').toEqual([
			['Realization', 'node --test test/acceptance.test.js']
		]);
		// ⭑ Its instruction is still its own purpose: no single account is shown for many units' work, its own among them.
		expect(seam.declared[0]).toContain(DECLARED_UNIT_PURPOSE_INTENT);
		// ⭐ R3-A's fix round — ITS VERDICT'S PRODUCER IS A MODEL, NEVER THE OPERATOR: a MODEL composite's own executor is the
		// model that ran its own prompt (`declaredReviewWorkOf`; `REG-F-514`), and its verdict checks independence against it.
		const verdict = listByType(getEngine(), 'ASSURANCE_ASSESSMENT').find(
			(a) =>
				(a.state as { assurancePolicyId?: string }).assurancePolicyId === IP &&
				((a.state as { subjectObjectIds?: string[] }).subjectObjectIds ?? []).includes(root)
		);
		expect(
			(verdict?.state as { producer?: { actorId?: string } } | undefined)?.producer?.actorId,
			'the MODEL root’s verdict does not name its model as producer'
		).toMatch(/^model:/);
		const engine = getEngine();
		const rootPlans = new Set(listByType(engine, 'EXECUTION_PLAN')
			.filter(({ state }) => state.workUnitId === root).map(({ id }) => id));
		const completed = engine.readAllEvents().findLast(
			(event) => event.eventType === 'ExecutionStepSucceeded' && rootPlans.has(event.aggregateId)
		);
		if (!completed) throw new Error('Arrangement: the MODEL root has no successful completion.');
		const completion = ExecutionStepSucceededPayloadSchema.parse(completed.payload);
		const provenance = completion.executionProvenance;
		const executor = provenance?.executedBy;
		if (!executor) throw new Error('Arrangement: the MODEL root has no recorded executor.');
		const executionInstanceId = executor.executionInstanceId ??
			provenance?.producingExecutionAttemptId ?? completion.executionAttemptId;
		expect(executionInstanceId).toMatch(/\S/u);
		expect(verdict?.state).toMatchObject({
			producer: { ...executor, executionInstanceId }
		});
	});

	it('⛔ (c) a unit composed of others with NOTHING in it or anywhere below it is refused before any review is asked, nothing dispatched — and the root above it, whose other branch holds work, is reviewed over that work alone (the control)', async () => {
		// ⭑ Before R3-A this unit was refused too — its one child held nothing — so its refusal's red is its mutant's
		// (`P7MF-M1`: the refusal dropped); the control was red there, the root refused for its children's nothing.
		// ⚠ Package M (`REG-D-135` (2)) — INSTANTIATED AS BEFORE PACKAGE M (`seam.preM`): instantiation now records that a unit
		// waits for its children, so the unit above the acceptance tests could not start before they had run, and no unit of an
		// Undertaking instantiated now reaches this state. One instantiated before package M can, and this refusal still holds
		// for it; the arrangement and every assertion are unchanged.
		seam.preM = true;
		const t = await threeLevelTree();
		// The acceptance tests never run: the unit above them, a TRANSFORMATION, holds nothing, and nothing below it does.
		for (const pwuId of [t.root, t.middle, t.otherMiddle, t.leaf])
			expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();
		seam.declared.length = 0;
		const before = getEngine().readAllEvents().length;
		const r = await recordAssurance(t.otherMiddle);
		expect([r.advanced, r.data?.error], 'a unit with nothing in it or below it was reviewed').toEqual([
			undefined,
			`The declared policies cannot be reviewed: ${nothingToJudge('Verification', true)}`
		]);
		// ⛔ ASKED NOTHING, DISPATCHED NOTHING: no review, no exchange record, no assessment — and the unit as it was.
		expect(seam.declared, 'a declared review was asked').toEqual([]);
		expect(getEngine().readAllEvents().length, 'the refusal dispatched something').toBe(before);
		expect(axesOf(t.otherMiddle)).toEqual(['EXECUTING', 'UNASSESSED']);
		// ⭑ THE CONTROL: the root, over that empty branch and one that holds work, is reviewed over the work that is there.
		const root = await recordAssurance(t.root);
		expect([root.advanced, root.data?.error], 'the root, over one branch that holds work, was refused').toEqual(['assured', undefined]);
		expect(workOf(seam.declared[0]!).workProducts.map((w) => w.workUnit)).toEqual(['Requirements']);
	});

	it('L17c-7: ⛔ (d) where the work of a unit two levels down cannot be rebuilt from the record, the root’s declared review is refused before it is asked, and that unit is named', async () => {
		// Instantiated as (c) is, so that the root can be reviewed without a sign-off of each unit below it.
		seam.preM = true;
		const t = await threeLevelTree();
		for (const pwuId of [t.root, t.middle, t.otherMiddle, t.leaf, t.otherLeaf])
			expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();
		const [product, ...others] = listByType(getEngine(), 'ARTIFACT').map(({ state }) => state as { producingPwuId?: string; storageKey?: string })
			.filter(({ producingPwuId }) => producingPwuId === t.leaf);
		expect([product?.storageKey, others], 'arrangement: the requirements unit’s one work product').toEqual([expect.any(String), []]);
		const store = getArtifactStore();
		const read = store.get.bind(store);
		const reading = vi.spyOn(store, 'get').mockImplementation(async (key) => (key === product!.storageKey ? undefined : read(key)));
		const before = getEngine().readAllEvents().length;
		seam.declared.length = 0;
		try {
			expect((await recordAssurance(t.root)).data?.error).toMatch(/^The declared policies cannot be reviewed: the work of Requirements cannot be rebuilt from the record: /);
		} finally {
			reading.mockRestore();
		}
		expect([seam.declared, getEngine().readAllEvents().length], 'a review was asked, or something was recorded').toEqual([[], before]);
		// ⭑ THE CONTROL: with that text to be read again, the root is reviewed over the work of both.
		expect((await recordAssurance(t.root)).advanced).toBe('assured');
		expect(workOf(seam.declared[0]!).workProducts.map((w) => w.workUnit)).toEqual(['Requirements', 'Acceptance tests']);
	});
});

// ── ⭐⭐ `JAN-EXEC` Phase 7 P5, package B (F1) — A ROOT OVER FIVE UNITS, ONE OF THEM ABANDONED ─────────────────────────────────
//
// P5's end-to-end phase was refused by its floor, waited, and was abandoned; its root was then signed off, and both of its
// declared reviews were shown the other phases' work with nothing to say a phase was missing from it.

/** §3.2's shape: a HUMAN root declaring `pol_intent_preservation` over four MODEL phases, each M1, declaring nothing. */
async function fiveUnitTree(): Promise<{ readonly root: string; readonly phases: readonly string[] }> {
	const pwaId = mintUiId('pwa');
	const rootType = mintUiId('pwut');
	const phases = [
		['Requirements', 'REQUIREMENT_DEFINITION'],
		['Design', 'ARCHITECTURE_DEFINITION'],
		['Implementation and unit tests', 'PRODUCT_IMPLEMENTATION'],
		['End-to-end verification', 'INTEGRATED_PRODUCT_VALIDATION']
	].map(([name, pwuKind]) => ({ typeId: mintUiId('pwut'), name: name!, pwuKind: pwuKind! }));
	const steps: [string, string, string, Record<string, unknown>][] = [
		['CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { pwaId, name: 'Five-unit PWA', description: 'd', domain: 'software', version: '0.1.0' }],
		...phases.map(
			(t): [string, string, string, Record<string, unknown>] => [
				'DefinePwuType',
				'PWU_TYPE',
				t.typeId,
				{
					pwuTypeId: t.typeId,
					pwaId,
					pwuKind: t.pwuKind,
					name: t.name,
					purpose: `${t.name}, written`,
					isRoot: false,
					permittedChildTypeIds: [],
					requiredInputs: [],
					requiredOutputs: [],
					requiredAssurancePolicyIds: [],
					workDischarge: 'MODEL',
					promptTemplate: {
						templateText: `Write the ${t.name.toLowerCase()} of {subject}.`,
						templateVersion: 1,
						declaredPlaceholders: ['subject'],
						status: 'ACTIVE'
					}
				}
			]
		),
		[
			'DefinePwuType',
			'PWU_TYPE',
			rootType,
			{
				pwuTypeId: rootType,
				pwaId,
				pwuKind: 'PRODUCT_REALIZATION',
				name: 'Realization',
				purpose: ROOT_PURPOSE,
				isRoot: true,
				permittedChildTypeIds: phases.map((t) => t.typeId),
				permittedChildren: phases.map((t) => ({ typeId: t.typeId, cardinality: 'M1' })),
				requiredInputs: [],
				requiredOutputs: [],
				requiredAssurancePolicyIds: [IP],
				workDischarge: 'HUMAN'
			}
		],
		['SubmitPwaForReview', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['ValidatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['PublishPwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { rootPwuTypeId: rootType }]
	];
	for (const [commandType, aggregateType, aggregateId, payload] of steps) {
		const r = dispatch(commandType, aggregateType, aggregateId, payload);
		expect(r.status, `arrangement: ${commandType} — ${r.error?.message ?? ''}`).toBe('ACCEPTED');
	}
	const created = (await undertakings.create(actionEvent('create', { name: 'Five-unit Demo', pwaId, ...RISK }) as never)) as {
		created?: string;
		data?: { error?: string };
	};
	expect(created.created, `arrangement: the Undertaking — ${created.data?.error ?? ''}`).toBeDefined();
	const units = listPwus(getEngine(), created.created!);
	const of = (typeId: string) => units.find((p) => p.state.pwuTypeId === typeId)!.id;
	return { root: of(rootType), phases: phases.map((t) => of(t.typeId)) };
}

describe('⭐⭐ P5 package B (F1) — a root over five units, its end-to-end phase abandoned, is told the phase contributed no work', () => {
	it('⛔ the root’s declared review names the abandoned phase, its lifecycle and assurance states — and is shown the other three phases’ work', async () => {
		// ⛔ RED BEFORE F1, driven: the root's prompt was shown Requirements, Design and Implementation, and said nothing of
		// the end-to-end phase — P5's two root prompts held "abandon" 0 times.
		// ⚠ Package M (`REG-D-135` (2); design D4) — INSTANTIATED AS BEFORE PACKAGE M (`seam.preM`), as P5's run-7 was: an
		// abandoned producer now leaves its consumers unstarted, so the root of an Undertaking instantiated now never starts over
		// an abandoned phase, and the page shows why. One instantiated before package M can reach this state, and the declared
		// review's account of it still holds for it; the arrangement and every assertion are unchanged.
		seam.preM = true;
		const t = await fiveUnitTree();
		const [requirements, design, implementation, e2e] = t.phases as [string, string, string, string];
		for (const pwuId of [t.root, requirements, design, implementation])
			expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();
		// ⭑ The end-to-end phase's floor refuses its work, so it WAITS; the person then abandons it, as P5's run plan's rule did.
		seam.floorRefuses = 'Write the end-to-end verification of';
		expect((await beginExecute(e2e)).data?.error, 'arrangement: the end-to-end floor refused').toContain(
			'the assurance floor is NOT satisfied'
		);
		seam.floorRefuses = undefined;
		const abandoned = (await actions.abandonPwu(
			actionEvent('abandonPwu', { pwuId: e2e, reason: 'A re-run that is refused again is abandoned.' }) as never
		)) as { advanced?: string; data?: { error?: string } };
		expect([abandoned.advanced, abandoned.data?.error], 'arrangement: the abandonment').toEqual(['abandoned', undefined]);
		expect(axesOf(e2e), 'arrangement: the phase is abandoned').toEqual(['ABANDONED', 'UNASSESSED']);
		seam.declared.length = 0;
		await recordAssurance(t.root);
		expect(seam.declared, 'one declared review of the root').toHaveLength(1);
		const prompt = seam.declared[0]!;
		expect(prompt.split('\n'), 'the root’s review is not told of the abandoned phase').toContain(
			'The work unit "End-to-end verification" below this one holds no completed step — its lifecycle ABANDONED, its ' +
				'assurance UNASSESSED — so it contributed no work: nothing of it is in the WORK above.'
		);
		expect(workOf(prompt).workProducts.map((w) => w.workUnit), 'the work the root’s review was shown').toEqual([
			'Requirements',
			'Design',
			'Implementation and unit tests'
		]);
	});

	it('⭑ CONTROL — every phase completed: no such line, and the work of all four', async () => {
		const t = await fiveUnitTree();
		// ⭑ Package M (`REG-D-135` (2)) — THE ARRANGEMENT'S ORDER MOVED, ITS SUBJECT DID NOT: each phase runs and is accepted, then
		// the root, last. ~~The root first, then the four phases.~~
		for (const pwuId of t.phases) {
			expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();
			await accepted(pwuId, 'a phase');
		}
		expect((await beginExecute(t.root)).data?.error, 'arrangement: the root’s Begin & Execute').toBeUndefined();
		seam.declared.length = 0;
		await recordAssurance(t.root);
		expect(seam.declared[0], 'a unit that completed is named as contributing nothing').not.toContain('holds no completed step');
		expect(workOf(seam.declared[0]!).workProducts.map((w) => w.workUnit)).toEqual([
			'Requirements',
			'Design',
			'Implementation and unit tests',
			'End-to-end verification'
		]);
	});
});

// ── ⛔ `REG-F-569` (`REG-D-121` Q18; `DESIGN-phase-7-completion.md` §4a E4) — A LEAF'S DECLARED REVIEW OVER EMPTY WORK ─────────
//
// P6's half B, run-9: the implementation leaf, a TRANSFORMATION, completed with nothing produced, and its declared review was
// asked over `{"workProducts":[],"commands":[]}`. The reviewer answered SATISFIED, and the unit was recorded SATISFIED for work
// that did not exist. The refusal a unit composed of others had (the merge's fix round, F1) did not reach a leaf.

/** A leaf with no prompt, of a type declaring `pol_requirement_coverage` for a kind it governs. */
async function declaringTransformationLeaf(
	workDischarge: 'HUMAN' | 'UNDECLARED'
): Promise<{ undertakingId: string; pwuId: string }> {
	const pwaId = mintUiId('pwa');
	const typeId = mintUiId('pwut');
	const steps: readonly [string, string, string, Record<string, unknown>][] = [
		['CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { pwaId, name: 'Human leaf PWA', description: 'd', domain: 'software', version: '0.1.0' }],
		[
			'DefinePwuType',
			'PWU_TYPE',
			typeId,
			{
				pwuTypeId: typeId,
				pwaId,
				pwuKind: 'REQUIREMENT_DEFINITION',
				name: 'Requirements',
				purpose: 'Write the requirements',
				isRoot: true,
				permittedChildTypeIds: [],
				requiredInputs: [],
				requiredOutputs: [],
				requiredAssurancePolicyIds: [POLICY],
				workDischarge
			}
		],
		['SubmitPwaForReview', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['ValidatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['PublishPwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { rootPwuTypeId: typeId }]
	];
	for (const [commandType, aggregateType, aggregateId, payload] of steps) {
		const r = dispatch(commandType, aggregateType, aggregateId, payload);
		expect(r.status, `arrangement: ${commandType} — ${r.error?.message ?? ''}`).toBe('ACCEPTED');
	}
	const created = (await undertakings.create(actionEvent('create', { name: 'Human Leaf Demo', pwaId, ...RISK }) as never)) as {
		created?: string;
		data?: { error?: string };
	};
	expect(created.created, `arrangement: the Undertaking — ${created.data?.error ?? ''}`).toBeDefined();
	return {
		undertakingId: created.created!,
		pwuId: listPwus(getEngine(), created.created!).find((p) => p.state.pwuTypeId === typeId)!.id
	};
}

type PersonBrowserAction =
	| 'beginExecute'
	| 'reviewPersonDelivery'
	| 'reviewPersonSupportingWork'
	| 'createPersonReleaseCandidate'
	| 'confirmPersonReleaseCandidate'
	| 'recordPersonDecision'
	| 'recordAssurance'
	| 'markSatisfied';

/**
 * ⭐⭐ L17c-7 (D79; the lead's rulings 193, 206 and 214) — the presses on a person's step this file makes, of the acts that could end it without
 * the person's Decision. Each table is the one its tests press, so an act leaves the classing below only with its presses.
 */
const MANUAL_STEP_PRESSES = [
	{ action: 'startStep', stepState: 'QUEUED', verb: 'starts' },
	{ action: 'completeStep', stepState: 'RUNNING', verb: 'completes' }
] as const;
const ENDING_PRESSES = [
	{ action: 'skipStep', stepState: 'QUEUED' },
	{ action: 'pruneStep', stepState: 'QUEUED' },
	{ action: 'cancelStep', stepState: 'QUEUED' },
	{ action: 'cancelStep', stepState: 'RUNNING' },
	{ action: 'failStep', stepState: 'RUNNING' },
	{ action: 'cancelPlan', stepState: 'QUEUED' },
	{ action: 'failPlan', stepState: 'RUNNING' }
] as const;
const UNIT_PRESSES = [
	{ action: 'abandonPwu', held: 'no plan' },
	{ action: 'abandonPwu', held: 'a held-over plan' },
	{ action: 'rejectPwu', held: 'no plan' }
] as const;
const ENGINE_REFUSED_PRESSES = [
	{ action: 'completePlan', stepState: 'QUEUED' },
	{ action: 'completePlan', stepState: 'RUNNING' }
] as const;
type PersonStepEndingAct = (typeof ENDING_PRESSES | typeof UNIT_PRESSES)[number]['action'];
type EngineRefusedAct = (typeof ENGINE_REFUSED_PRESSES)[number]['action'];
/** What an act of the page does on a current person's step before the person's Decision, under any session but the sponsor's, as L17c-7's build read it. */
type PersonStepActClass =
	| 'the person’s own'
	| 'shows the person’s form'
	| 'refused at the route'
	| 'refused by the engine'
	| 'refused before the Decision'
	| 'cannot end it';

function personStepEvent(
	action: PersonBrowserAction | 'startStep' | 'completeStep' | PersonStepEndingAct | EngineRefusedAct,
	undertakingId: string,
	fields: Readonly<Record<string, string>>,
	evidencePins: readonly string[] = [],
	supportingPins: readonly string[] = []
) {
	const body = new FormData();
	for (const [name, value] of Object.entries(fields)) body.set(name, value);
	for (const pin of evidencePins) body.append('supportingEvidence', pin);
	for (const pin of supportingPins) body.append('supportingWorkProduct', pin);
	return {
		...actionEvent(action, fields),
		request: new Request('http://localhost/undertakings/' + undertakingId + '?/' + action, {
			method: 'POST',
			body
		}),
		params: { id: undertakingId },
		locals: { sponsorSession: { ok: false, code: 'RPH_AUTHENTICATION_REQUIRED' } }
	} satisfies Parameters<typeof actions.beginExecute>[0];
}

function beginPersonStep(undertakingId: string, pwuId: string) {
	return actions.beginExecute(personStepEvent('beginExecute', undertakingId, { pwuId }));
}

describe('L17c-7 row 10 — opening a person’s step (D79)', () => {
	it('⛔ RED FIRST — ordinary Begin & Execute on a current HUMAN leaf completes no step and records no Decision', async () => {
		const { undertakingId, pwuId } = await declaringTransformationLeaf('HUMAN');
		const engine = getEngine();
		const before = engine.readAllEvents().length;
		const decisionsBefore = listByType(engine, 'DECISION').map(({ id }) => id);

		await beginPersonStep(undertakingId, pwuId);

		const events = engine.readAllEvents().slice(before);
		expect.soft(events.filter(({ eventType }) => eventType === 'ExecutionStepSucceeded')).toEqual([]);
		expect.soft(listByType(engine, 'DECISION').map(({ id }) => id)).toEqual(decisionsBefore);
		expect(getObject(engine, pwuId)?.executionState).not.toBe('SUCCEEDED');
	});

	it('⛔ RED FIRST — Begin & Execute on the current HUMAN leaf answers that the unit needs the person’s decision, and records nothing', async () => {
		const { undertakingId, pwuId } = await declaringTransformationLeaf('HUMAN');
		const eventsBefore = getEngine().readAllEvents().length;

		expect(await beginPersonStep(undertakingId, pwuId)).toEqual({ personDecision: { pwuId } });
		expect(getEngine().readAllEvents()).toHaveLength(eventsBefore);
	});
});

/** Arrange a saved plan through the engine's normal commands before attaching the route observers. */
function arrangePersonStepPlan(pwuId: string, stepState: 'QUEUED' | 'RUNNING') {
	const planId = mintUiId('plan');
	const stepId = mintUiId('step');
	const changeState = (previousState: string, newState: string, executionState: string) =>
		[
			'ChangePwuState',
			'PROFESSIONAL_WORK_UNIT',
			pwuId,
			{
				previousState,
				newState,
				executionState,
				assuranceState: 'UNASSESSED',
				shapeIntegrityState: 'PRESERVED',
				reasonCode: 'CONTROLLER',
				supportingObjectIds: [planId]
			}
		] as const;
	const commands = [
		['BeginPwuShaping', 'PROFESSIONAL_WORK_UNIT', pwuId, {}],
		[
			'MarkPwuReady',
			'PROFESSIONAL_WORK_UNIT',
			pwuId,
			{ shapeReadinessAssessmentId: 'assess_shape', expectedSemanticVersion: 1 }
		],
		[
			'ProposeExecutionPlan',
			'EXECUTION_PLAN',
			planId,
			{
				executionPlanId: planId,
				workUnitId: pwuId,
				steps: [
					{
						id: stepId,
						executionPlanId: planId,
						stepType: 'TRANSFORMATION',
						purpose: 'Record a decision for this human step',
						inputBindings: [],
						outputBindings: [],
						preconditions: [],
						postconditions: [],
						stepState: 'QUEUED'
					}
				],
				transitions: [],
				retryPolicy: {},
				tacticalChangePolicy: {},
				escalationPolicy: {},
				terminationPolicy: {}
			}
		],
		['ApproveExecutionPlan', 'EXECUTION_PLAN', planId, {}],
		['ActivateExecutionPlan', 'EXECUTION_PLAN', planId, { authorizedRuntimeBindingIds: [] }],
		changeState('READY', 'PLANNED', 'PLANNED'),
		changeState('PLANNED', 'EXECUTING', 'QUEUED'),
		...(stepState === 'RUNNING'
			? [
					['StartExecutionStep', 'EXECUTION_PLAN', planId, { stepId }],
					changeState('EXECUTING', 'EXECUTING', 'RUNNING')
				] as const
			: [])
	] as const;
	const prepared = dispatchBatch(
		commands.map(([commandType, targetAggregateType, targetAggregateId, payload]) => ({
			commandType,
			targetAggregateType,
			targetAggregateId,
			payload
		}))
	);
	const refusal = prepared.results.find((result) => result.error)?.error?.message;
	expect(prepared.ok, 'arrangement: real owned plan and step: ' + (refusal ?? '')).toBe(true);
	return { planId, stepId };
}

describe('L17c-7 row 10 — manual person-step actions (D79)', () => {
	it.each(MANUAL_STEP_PRESSES.map((press) => [press.action, press] as const))('refuses %s at the route before dispatch', async (action, { stepState, verb }) => {
		const { undertakingId, pwuId } = await declaringTransformationLeaf('HUMAN');
		const { planId, stepId } = arrangePersonStepPlan(pwuId, stepState);
		const engine = getEngine();
		const planBefore = structuredClone(getObject(engine, planId));
		const unitBefore = structuredClone(getObject(engine, pwuId));
		expect(planBefore).toMatchObject({
			workUnitId: pwuId,
			status: 'ACTIVE',
			steps: [{ id: stepId, stepState }]
		});
		expect(unitBefore).toMatchObject({ undertakingId, executionState: stepState });
		const eventsBefore = engine.readAllEvents().length;

		const workbench = await import('../workbench.js');
		const dispatched = vi.spyOn(workbench, 'dispatch');
		const batched = vi.spyOn(workbench, 'dispatchBatch');
		try {
			const answer = await actions[action](personStepEvent(action, undertakingId, { planId, stepId }));

			expect.soft(dispatched).not.toHaveBeenCalled();
			expect.soft(batched).not.toHaveBeenCalled();
			expect.soft(engine.readAllEvents()).toHaveLength(eventsBefore);
			expect.soft(getObject(engine, planId)).toEqual(planBefore);
			expect.soft(getObject(engine, pwuId)).toEqual(unitBefore);
			expect(answer).toMatchObject({
				status: 400,
				data: { error: 'This person step ' + verb + ' through Record your decision.' }
			});
		} finally {
			dispatched.mockRestore();
			batched.mockRestore();
		}
	});
});

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2026-12-19 (the lead's rulings 193, 206 and 214) — the page's other acts that
 * could end a person's step, or let its plan finish, without the person's Decision, each read on the engine first (L17c-7's facts): Cancel
 * step, Fail step, Cancel plan, Fail plan and Abandon each advance there, and Skip and Prune are refused by the engine only for reasons that
 * are not the step's being a person's (a mandatory step; a step still reachable), so a plan that declares the step ADVISORY, or a branch
 * that leaves it, would let them end it.
 */
async function expectEndingActRefused(
	action: PersonStepEndingAct,
	undertakingId: string,
	pwuId: string,
	planId: string | undefined,
	fields: Readonly<Record<string, string>>
) {
	const engine = getEngine();
	const planBefore = planId === undefined ? undefined : structuredClone(getObject(engine, planId));
	const unitBefore = structuredClone(getObject(engine, pwuId));
	const eventsBefore = engine.readAllEvents().length;
	const workbench = await import('../workbench.js');
	const dispatched = vi.spyOn(workbench, 'dispatch');
	const batched = vi.spyOn(workbench, 'dispatchBatch');
	try {
		const answer = await actions[action](personStepEvent(action, undertakingId, fields));
		expect.soft(dispatched).not.toHaveBeenCalled();
		expect.soft(batched).not.toHaveBeenCalled();
		expect.soft(engine.readAllEvents()).toHaveLength(eventsBefore);
		if (planId !== undefined) expect.soft(getObject(engine, planId)).toEqual(planBefore);
		expect.soft(getObject(engine, pwuId)).toEqual(unitBefore);
		expect(answer).toMatchObject({
			status: 400,
			data: { error: 'This is a person’s step: only the sponsor can decide it or abandon it.' }
		});
	} finally {
		dispatched.mockRestore();
		batched.mockRestore();
	}
}

describe('L17c-7 (D79; the lead’s rulings 193, 206 and 214) — every other act that could end a person’s step is refused at the route', () => {
	it.each(ENDING_PRESSES.map(({ action, stepState }) => [action, stepState] as const))('red first refuses %s on a person’s step whose plan’s step is %s, before dispatch', async (action, stepState) => {
		const { undertakingId, pwuId } = await declaringTransformationLeaf('HUMAN');
		const { planId, stepId } = arrangePersonStepPlan(pwuId, stepState);
		await expectEndingActRefused(action, undertakingId, pwuId, planId, { planId, stepId, reason: 'An operator’s reason' });
	});

	// ⭐ Amended 2026-12-24 (D79) — the sponsor may abandon the step; any other session may not, and Reject is refused to every one (`person-step.route.test.ts`).
	it.each(UNIT_PRESSES.map(({ action, held }) => [action, held] as const))(
		'red first refuses %s on a person’s step with %s, before dispatch',
		async (action, held) => {
			const { undertakingId, pwuId } = await declaringTransformationLeaf('HUMAN');
			const planId = held === 'no plan' ? undefined : arrangePersonStepPlan(pwuId, 'RUNNING').planId;
			await expectEndingActRefused(action, undertakingId, pwuId, planId, { pwuId, observationId: 'obs_any', reason: 'An operator’s reason' });
		}
	);

	// ⭑ A CONTROL (the lead's rulings 202 and 206): the engine's own refusal, recorded. A plan completes only with every step succeeded or skipped, so
	// Complete plan ends no person's step still to be done. It holds at `aa8e9feba`, and is shown able to fail by the engine's completion check made to
	// pass, named before the package runs.
	it.each(ENGINE_REFUSED_PRESSES.map(({ action, stepState }) => [action, stepState] as const))(
		'the engine refuses %s on a person’s step whose plan’s step is %s, nothing recorded (a control)',
		async (action, stepState) => {
			const { undertakingId, pwuId } = await declaringTransformationLeaf('HUMAN');
			const { planId } = arrangePersonStepPlan(pwuId, stepState);
			const engine = getEngine();
			const planBefore = structuredClone(getObject(engine, planId));
			const unitBefore = structuredClone(getObject(engine, pwuId));
			const eventsBefore = engine.readAllEvents().length;
			const answer = await actions[action](personStepEvent(action, undertakingId, { planId }));
			expect.soft(engine.readAllEvents()).toHaveLength(eventsBefore);
			expect.soft(getObject(engine, planId)).toEqual(planBefore);
			expect.soft(getObject(engine, pwuId)).toEqual(unitBefore);
			expect(answer).toMatchObject({
				status: 400,
				data: { error: expect.stringContaining('CompleteExecutionPlan blocked: plan ' + planId) }
			});
		}
	);

	// ⭐⭐ L17c-7 (ruling 206's general form) — EVERY ACT THE PAGE OFFERS, from its actions object, classed by what it does on a current person's
	// step before the person's Decision, each as L17c-7's build read it (its facts: the engine's answers first). A new act fails to compile
	// here until it is classed, and the test below fails until the acts refused at the route, and those the engine refuses, are the ones the tables above
	// press.
	it('every act the page offers is classed, and those refused at the route or by the engine are the ones this file presses on a person’s step', () => {
		const classed: Record<keyof typeof actions, PersonStepActClass> = {
			proposePwu: 'cannot end it',
			beginExecute: 'shows the person’s form',
			reviewPersonDelivery: 'the person’s own',
			createPersonReleaseCandidate: 'the person’s own',
			confirmPersonReleaseCandidate: 'the person’s own',
			recordPersonDecision: 'the person’s own',
			reviewPersonSupportingWork: 'the person’s own',
			startStep: 'refused at the route',
			failStep: 'refused at the route',
			retryStep: 'cannot end it',
			skipStep: 'refused at the route',
			cancelStep: 'refused at the route',
			pruneStep: 'refused at the route',
			enterWaitStep: 'cannot end it',
			resolveWaitStep: 'cannot end it',
			cancelPlan: 'refused at the route',
			completePlan: 'refused by the engine',
			failPlan: 'refused at the route',
			completeStep: 'refused at the route',
			proposeEvidence: 'cannot end it',
			admitEvidence: 'cannot end it',
			submitEvidence: 'cannot end it',
			recordAssurance: 'refused before the Decision',
			rerunDeclaredReviews: 'refused before the Decision',
			recordBlockingFinding: 'refused before the Decision',
			markSatisfied: 'refused before the Decision',
			rerunReview: 'refused before the Decision',
			rerunWork: 'refused before the Decision',
			rerunRejectedWork: 'refused before the Decision',
			sendWorkBack: 'refused before the Decision',
			stopSponsorRecovery: 'refused before the Decision',
			runAssuranceStage: 'refused before the Decision',
			rerunHistorian: 'refused before the Decision',
			abandonPwu: 'refused at the route',
			rejectPwu: 'refused at the route'
		};
		expect(Object.keys(classed).sort()).toEqual(Object.keys(actions).sort());
		const classedAs = (cls: PersonStepActClass) => Object.entries(classed).filter(([, c]) => c === cls).map(([act]) => act).sort();
		const pressed = (presses: readonly { readonly action: string }[]) => [...new Set(presses.map(({ action }) => action))].sort();
		expect(classedAs('refused at the route')).toEqual(pressed([...MANUAL_STEP_PRESSES, ...ENDING_PRESSES, ...UNIT_PRESSES]));
		expect(classedAs('refused by the engine')).toEqual(pressed(ENGINE_REFUSED_PRESSES));
	});
});

describe('⛔ REG-F-569 — a leaf whose work holds nothing is refused its declared review, as an empty unit composed of others is', () => {
	it('⛔ a leaf with no work product and no command is refused before any reviewer call or assessment, its refusal naming it in the existing words', async () => {
		// ⛔ RED BEFORE THE FIX, driven: `declaredReviewWorkOf` returned a leaf's own work before the empty-work check, the review
		// was asked over nothing, the stand-in reviewer answered every criterion met, and Record Assurance answered `assured`.
		const { pwuId } = await declaringTransformationLeaf('UNDECLARED');
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: its TRANSFORMATION completed, producing nothing').toBeUndefined();
		seam.declared.length = 0;
		seam.floor = 0;
		const before = getEngine().readAllEvents().length;
		const r = await recordAssurance(pwuId);
		expect([r.advanced, r.data?.error], 'a leaf with nothing to judge was reviewed').toEqual([
			undefined,
			`The declared policies cannot be reviewed: ${nothingToJudge('Requirements', false)}`
		]);
		// ⭑ The unit named, and the existing refusal's reason, verbatim.
		expect(r.data?.error).toContain('Requirements is judged over its own work');
		expect(r.data?.error).toMatch(/: a review would be shown nothing to judge, so none is asked for$/);
		// ⛔ 0 REVIEWER CALLS, NOTHING RECORDED: no review, no exchange, no assessment (so no SATISFIED one), and the unit as it was.
		expect([seam.declared.length, seam.floor], 'a reviewer was called').toEqual([0, 0]);
		expect(getEngine().readAllEvents().length, 'the refusal dispatched something').toBe(before);
		expect(declaredRecord(pwuId).assessments, 'an assessment was recorded').toEqual([]);
		expect(axesOf(pwuId)).toEqual(['EXECUTING', 'UNASSESSED']);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L7 — design D61 (`REG-D-151` (1); `REG-F-510`, remedy 2) — A DECLARED REVIEW IS SHOWN THE
// UNDERTAKING'S STATEMENT: in the PRODUCING_PROMPT framing, inside the producing prompt rebuilt from the record; in the UNIT_PURPOSE
// framing, after the unit's purpose and a blank line. ⛔ PREDICTED RED, both: at HEAD neither stated it.
describe('⭐⭐ package L7 — D61: a declared review is shown the Undertaking’s statement', () => {
	/** The section for an Undertaking created through the page's form with a name alone (the action's own defaults). */
	const sectionOf = (name: string): string =>
		'This work is part of an Undertaking. Its intended product and its objective, as stated when it was created:\n' +
		`Intended product: ${name}\nObjective:\nDeliver ${name}`;

	it('⛔ in the PRODUCING_PROMPT framing: the producing prompt, rebuilt from the record, carries it', async () => {
		const pwuId = await declaringModelUnit();
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();
		seam.declared.length = 0;
		await recordAssurance(pwuId);
		expect(seam.declared, 'arrangement: one declared review').toHaveLength(1);
		expect(seam.declared[0]).toContain(DECLARED_PRODUCING_PROMPT_INTENT);
		expect(seam.declared[0], 'the producing prompt it was shown does not state the Undertaking').toContain(
			`Write the requirements of Requirements.\n\n${sectionOf('Declared Demo')}`
		);
	});

	it('⛔ in the UNIT_PURPOSE framing: the unit’s purpose, a blank line, then the same section', async () => {
		const { root, child } = await rootOverAChild();
		expect((await beginExecute(child)).data?.error, 'arrangement: the child’s Begin & Execute').toBeUndefined();
		await accepted(child, 'the child');
		expect((await beginExecute(root)).data?.error, 'arrangement: the root’s Begin & Execute').toBeUndefined();
		seam.declared.length = 0;
		await recordAssurance(root);
		expect(seam.declared, 'arrangement: one declared review of the root').toHaveLength(1);
		expect(seam.declared[0]).toContain(DECLARED_UNIT_PURPOSE_INTENT);
		expect(seam.declared[0], 'the root’s purpose is not followed by its Undertaking’s statement').toContain(
			`${ROOT_PURPOSE}\n\n${sectionOf('Composed Demo')}`
		);
	});
});


/** A current HUMAN consumer with a model producer as a declared sibling input. */
async function declaringDeliveryInputs(
	undertakingName = 'Delivery Demo', withSupportingWork = false,
	baselinePolicies = ['pol_baseline_promotion'], rootPolicies: readonly string[] = []
) {
	const pwaId = mintUiId('pwa');
	const productType = mintUiId('pwut');
	const reviewType = mintUiId('pwut');
	const rootType = mintUiId('pwut');
	const supportingType = withSupportingWork ? mintUiId('pwut') : undefined;
	const product = 'delivery-work-product';
	const define = (pwuTypeId: string, state: Record<string, unknown>) => [
		'DefinePwuType', 'PWU_TYPE', pwuTypeId, {
			pwuTypeId, pwaId, isRoot: false, permittedChildTypeIds: [],
			requiredInputs: [], requiredOutputs: [], requiredAssurancePolicyIds: [], ...state
		}
	] as const;
	const commands = [
		['CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {
			pwaId, name: 'Delivery fixture', description: 'A recorded producer and a person step.', domain: 'software', version: '0.1.0'
		}],
		define(productType, {
			pwuKind: 'REQUIREMENT_DEFINITION', name: 'Package delivery', purpose: 'Make the delivery product.',
			workDischarge: 'MODEL', requiredAssurancePolicyIds: [POLICY], requiredOutputs: [product],
			promptTemplate: {
				templateText: 'Write the delivery work product of {subject}.', templateVersion: 1,
				declaredPlaceholders: ['subject'], status: 'ACTIVE'
			}
		}),
		define(reviewType, {
			pwuKind: 'PRODUCT_BASELINE_PROMOTION', name: 'Baseline Acceptance', purpose: 'Judge the delivery.',
			workDischarge: 'HUMAN', requiredInputs: [product], requiredAssurancePolicyIds: baselinePolicies
		}),
		...(supportingType === undefined ? [] : [define(supportingType, {
			pwuKind: 'REQUIREMENT_DEFINITION', name: 'Supporting investigation', purpose: 'Record supporting work independently of delivery.',
			workDischarge: 'MODEL', requiredAssurancePolicyIds: [POLICY],
			promptTemplate: {
				templateText: 'Write supporting findings for {subject}.', templateVersion: 1,
				declaredPlaceholders: ['subject'], status: 'ACTIVE'
			}
		})]),
		define(rootType, {
			pwuKind: 'PRODUCT_REALIZATION', name: 'Realization', purpose: 'Build and review the delivery.',
			workDischarge: 'HUMAN', isRoot: true, requiredAssurancePolicyIds: rootPolicies,
			permittedChildTypeIds: [productType, reviewType, ...(supportingType === undefined ? [] : [supportingType])],
			permittedChildren: [{ typeId: productType, cardinality: 'M1' }, { typeId: reviewType, cardinality: 'M1' },
				...(supportingType === undefined ? [] : [{ typeId: supportingType, cardinality: 'M1' }])]
		}),
		['SubmitPwaForReview', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['ValidatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['PublishPwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { rootPwuTypeId: rootType }]
	] as const;
	for (const [name, aggregate, id, payload] of commands) {
		const result = dispatch(name, aggregate, id, payload);
		expect(result.status, name + ': ' + (result.error?.message ?? '')).toBe('ACCEPTED');
	}
	const response = (await undertakings.create(
		actionEvent('create', { name: undertakingName, pwaId, ...RISK }) as never
	)) as { created?: string; data?: { error?: string } };
	expect(response.created, response.data?.error).toBeDefined();
	const units = listPwus(getEngine(), response.created!);
	const producer = units.find((unit) => unit.state.pwuTypeId === productType)!;
	const consumer = units.find((unit) => unit.state.pwuTypeId === reviewType)!;
	expect(consumer.state.dependencyIds).toContain(producer.id);
	return { undertakingId: response.created!, producerId: producer.id, acceptanceId: consumer.id,
		rootId: units.find((unit) => unit.state.pwuTypeId === rootType)!.id,
		supportingId: supportingType === undefined ? undefined : units.find((unit) => unit.state.pwuTypeId === supportingType)?.id };
}

async function browserPersonStep(undertakingId: string, pwuId: string, role: keyof typeof sponsorBrowser) {
	return (await browserPersonAction('beginExecute', undertakingId, { pwuId }, role)).result;
}

async function browserPersonAction(
	action: PersonBrowserAction,
	undertakingId: string,
	fields: Readonly<Record<string, string>>,
	role: keyof typeof sponsorBrowser,
	evidencePins: readonly string[] = [],
	supportingPins: readonly string[] = []
) {
	const req = personStepEvent(action, undertakingId, fields, evidencePins, supportingPins).request;
	const setHeaders = vi.fn();
	const event = {
		request: req, url: new URL(req.url), params: { id: undertakingId }, locals: {}, setHeaders,
		cookies: {
			get(name: string) {
				return name === '__Host-jpwb-sponsor-session' ? sponsorBrowser[role] : undefined;
			}
		}
	} as unknown as RequestEvent;
	let result: unknown;
	await sponsorRequestHook({
		event,
		resolve: async (value) => {
			expect(value.locals.sponsorSession).toMatchObject(
				role === 'sponsor'
					? { ok: true, session: { actor: { actorId: 'local-sponsor', actorType: 'HUMAN' } } }
					: { ok: false, code: 'RPH_AUTHORITY_INSUFFICIENT' }
			);
			result = await actions[action](value as never);
			return new Response(null, { status: 204 });
		}
	});
	return { result, setHeaders };
}

/** A genuine completion and its command Evidence, from a scripted host observation. */
async function completedDeliveryEvidence(name: string, withSupportingWork = false) {
	const delivery = await declaringDeliveryInputs(name, withSupportingWork);
	const previousRuns = seam.observed;
	seam.observed = observedRuns([aRun(['node', '--test', 'test/delivery.test.js'])]);
	try {
		expect((await beginExecute(delivery.producerId)).data?.error, 'arrangement: the delivery producer ran').toBeUndefined();
	} finally {
		seam.observed = previousRuns;
	}
	await accepted(delivery.producerId, 'the delivery producer');

	const engine = getEngine();
	const plan = listByType(engine, 'EXECUTION_PLAN').find(({ state }) => state.workUnitId === delivery.producerId);
	expect(plan, 'arrangement: the producer has a native plan').toBeDefined();
	const events = engine.readAllEvents();
	const completion = events.findLast((event) => event.aggregateId === plan?.id && event.eventType === 'ExecutionStepSucceeded');
	expect(completion, 'arrangement: the producer has a native successful completion').toBeDefined();
	const result = ExecutionStepSucceededPayloadSchema.parse(completion?.payload);
	expect(result.outputArtifactIds).toHaveLength(1);
	expect(result.proposedEvidenceIds).toHaveLength(1);
	const evidenceId = result.proposedEvidenceIds[0]!;
	const proposed = EvidenceObjectSchema.parse(engine.loadObject(evidenceId)?.state);
	expect(proposed).toMatchObject({
		id: evidenceId,
		objectType: 'EVIDENCE',
		evidenceType: 'OBSERVATION',
		status: 'PROPOSED',
		lifecycleStatus: 'PROPOSED'
	});
	const artifact = getObject(engine, result.outputArtifactIds[0]!);
	expect(artifact?.producingExecutionAttemptId).toEqual(expect.any(String));
	expect(proposed.contentReference.producingExecutionAttemptId).toBe(artifact?.producingExecutionAttemptId);
	const floorOf = (policyId: string) => {
		const floor = listByType(engine, 'ASSURANCE_ASSESSMENT').find(({ state }) =>
			state.assurancePolicyId === policyId &&
			state.assessmentState === 'SATISFIED' &&
			Array.isArray(state.subjectObjectIds) &&
			state.subjectObjectIds.includes(evidenceId)
		);
		if (floor === undefined) throw new Error('Arrangement: command Evidence has no satisfied floor under ' + policyId + '.');
		return floor.id;
	};
	return {
		...delivery,
		proposed,
		floorId: floorOf('floor.reasoning-review'),
		identityReviewId: floorOf('floor.identity-provenance'),
		artifactId: result.outputArtifactIds[0]!,
		completionEventId: completion!.eventId
	};
}

type CompletedDelivery = Awaited<ReturnType<typeof completedDeliveryEvidence>>;
/** The delivery's command Evidence as the sponsor's form offers it once it is admitted. */
const evidenceChoiceOf = ({ proposed: { id: evidenceId, evidenceType, semanticVersion }, producerId: producingPwuId }: CompletedDelivery) => ({
	evidenceId, semanticVersion, evidenceType, producingPwuId, run: { command: '["node","--test","test/delivery.test.js"]', ended: 'exit 0' }
});
/** And as it is offered before: with the admission that the sponsor's Decision would record of it, by the review of its identity. */
const notAdmitted = (delivery: CompletedDelivery) => ({
	...evidenceChoiceOf(delivery),
	admission: { admissibilityAssessmentId: delivery.identityReviewId, admittedScope: delivery.proposed.scope, admittedClaimIds: [] }
});
/** What the sponsor's form holds of the Decision before anything is chosen or typed. */
const NOTHING_TYPED = { decisionType: '', rationale: '', residualRisks: '' };

/** Admit the native Evidence using the completed floor that names it. */
function admitDeliveryEvidence(delivery: CompletedDelivery) {
	const { id: evidenceId, scope, evidenceType, semanticVersion } = delivery.proposed;
	const admitted = dispatch('AdmitEvidence', 'EVIDENCE', evidenceId, {
		admissibilityAssessmentId: delivery.floorId,
		admittedScope: scope,
		admittedClaimIds: []
	});
	expect(admitted.status, admitted.error?.message).toBe('ACCEPTED');
	const engine = getEngine();
	const native = engine.loadObject(evidenceId);
	expect(native).toMatchObject({
		objectType: 'EVIDENCE',
		semanticVersion,
		state: { id: evidenceId, evidenceType, status: 'ADMISSIBLE', lifecycleStatus: 'ADMISSIBLE' }
	});
	expect(engine.readAllEvents().findLast((event) => event.aggregateId === evidenceId)).toMatchObject({
		eventType: 'EvidenceAdmitted',
		payload: { evidenceId, admissibilityAssessmentId: delivery.floorId, status: 'ADMISSIBLE' }
	});
	return evidenceChoiceOf(delivery);
}

function supportingEvidenceOf(result: unknown): unknown {
	return (result as { personDecision?: { supportingEvidence?: unknown } }).personDecision?.supportingEvidence;
}

it('D79 sponsor opening lists the command Evidence of its own Undertaking’s completion alone, admitted already or by the Decision', async () => {
	const local = await completedDeliveryEvidence('Delivery Evidence A');
	const other = await completedDeliveryEvidence('Delivery Evidence B');
	const otherChoice = admitDeliveryEvidence(other);
	expect(local.undertakingId).not.toBe(other.undertakingId);
	expect(local.proposed.id).not.toBe(otherChoice.evidenceId);

	const engine = getEngine();
	const beforeAdmission = engine.readAllEvents().length;
	// A live run records its command Evidence as proposed and reviewed, and admits none of it before the sponsor's Decision.
	const proposedOnly = await browserPersonStep(local.undertakingId, local.acceptanceId, 'sponsor');
	expect(proposedOnly).toMatchObject({
		personDecision: {
			pwuId: local.acceptanceId,
			deliveryProducts: [{ artifactId: local.artifactId, completionEventId: local.completionEventId }]
		}
	});
	expect(supportingEvidenceOf(proposedOnly)).toEqual([notAdmitted(local)]);
	expect(engine.readAllEvents()).toHaveLength(beforeAdmission);

	const localChoice = admitDeliveryEvidence(local);
	const beforeOpening = engine.readAllEvents().length;
	expect(supportingEvidenceOf(await browserPersonStep(local.undertakingId, local.acceptanceId, 'sponsor')),
		'the sponsor response is missing the exact native supporting evidence').toEqual([localChoice]);
	expect(supportingEvidenceOf(await browserPersonStep(other.undertakingId, other.acceptanceId, 'sponsor'))).toEqual([otherChoice]);
	expect(await browserPersonStep(local.undertakingId, local.acceptanceId, 'ordinary')).toEqual({
		personDecision: { pwuId: local.acceptanceId }
	});
	expect(await browserPersonStep(other.undertakingId, local.acceptanceId, 'sponsor')).toMatchObject({
		status: 400,
		data: { error: 'The work unit is outside this Undertaking.' }
	});
	expect(engine.readAllEvents()).toHaveLength(beforeOpening);
});

it('D79 checks the sponsor’s selected Evidence against the exact reviewed delivery', async () => {
	const local = await completedDeliveryEvidence('Selected delivery Evidence');
	const other = await completedDeliveryEvidence('Other delivery Evidence');
	const otherChoice = admitDeliveryEvidence(other);
	const engine = getEngine();
	const artifact = ArtifactObjectSchema.parse(engine.loadObject(local.artifactId)?.state);
	const fields = { pwuId: local.acceptanceId, artifactId: local.artifactId,
		semanticVersion: String(artifact.semanticVersion), contentHash: artifact.contentHash };
	const product = {
		artifactId: local.artifactId, semanticVersion: artifact.semanticVersion, contentHash: artifact.contentHash,
		producingPwuId: local.producerId, bytes: await getArtifactStore().get(artifact.storageKey)
	};
	expect(product.bytes).toBeTruthy();
	const pair = ({ evidenceId, semanticVersion }: { evidenceId: string; semanticVersion: number }) =>
		JSON.stringify([evidenceId, semanticVersion]);

	const read = vi.spyOn(getArtifactStore(), 'get');
	try {
		const allBeforeAdmission = engine.readAllEvents().map((event) => event.eventId);
		const proposed = notAdmitted(local);
		const proposedOnly = await browserPersonAction('reviewPersonDelivery', local.undertakingId, fields, 'sponsor', [pair(proposed)]);
		expect(proposedOnly.result).toEqual({ personDeliveryReview: {
			pwuId: local.acceptanceId, product, availableEvidence: [proposed], selectedEvidence: [proposed],
			availableSupportingProducts: [], selectedSupportingProducts: [], releaseCandidates: [], typed: NOTHING_TYPED
		} });
		expect(read).toHaveBeenCalledExactlyOnceWith(artifact.storageKey);
		expect(engine.readAllEvents().map((event) => event.eventId), 'reading the delivery admits nothing').toEqual(allBeforeAdmission);
		read.mockClear();
		const admitted = admitDeliveryEvidence(local);
		const before = engine.readAllEvents().map((event) => event.eventId);

		const available = await browserPersonAction('reviewPersonDelivery', local.undertakingId, fields, 'sponsor');
		expect(available.result).toEqual({ personDeliveryReview: {
			pwuId: local.acceptanceId, product, availableEvidence: [admitted], selectedEvidence: [],
			availableSupportingProducts: [], selectedSupportingProducts: [], releaseCandidates: [], typed: NOTHING_TYPED
		} });
		expect(read).toHaveBeenCalledExactlyOnceWith(artifact.storageKey);
		read.mockClear();

		const valid = await browserPersonAction('reviewPersonDelivery', local.undertakingId, fields, 'sponsor', [pair(admitted)]);
		expect(valid.result).toEqual({ personDeliveryReview: {
			pwuId: local.acceptanceId, product, availableEvidence: [admitted], selectedEvidence: [admitted],
			availableSupportingProducts: [], selectedSupportingProducts: [], releaseCandidates: [], typed: NOTHING_TYPED
		} });
		expect(valid.setHeaders).toHaveBeenCalledExactlyOnceWith({ 'cache-control': 'no-store' });
		expect(read).toHaveBeenCalledExactlyOnceWith(artifact.storageKey);
		read.mockClear();

		const { reviewPersonDeliveryMaterials } = await import('../execution/person-supporting-evidence.js');
		const materials = await reviewPersonDeliveryMaterials(engine, getArtifactStore(), {
			undertakingId: local.undertakingId, acceptancePwuId: local.acceptanceId,
			artifactId: artifact.id, semanticVersion: artifact.semanticVersion, contentHash: artifact.contentHash
		}, [admitted]);
		expect(materials).toMatchObject({ product, selectedEvidence: [admitted], selectedSupportingProducts: [] });
		expect(read).toHaveBeenCalledExactlyOnceWith(artifact.storageKey);
		read.mockClear();

		for (const invalid of [
			[pair(otherChoice)],
			[pair({ ...admitted, semanticVersion: admitted.semanticVersion + 1 })],
			[pair(admitted), pair(admitted)]
		]) {
			const refused = await browserPersonAction('reviewPersonDelivery', local.undertakingId, fields, 'sponsor', invalid);
			expect(refused.result).toMatchObject({ status: 409 });
			expect(refused.setHeaders).not.toHaveBeenCalled();
		}
		const unreadable = await browserPersonAction('reviewPersonDelivery', local.undertakingId, fields, 'sponsor', ['[']);
		expect(unreadable.result).toMatchObject({ status: 400 });
		const ordinary = await browserPersonAction('reviewPersonDelivery', local.undertakingId, fields, 'ordinary', [pair(admitted)]);
		expect(ordinary.result).toMatchObject({ status: 403 });
		expect(read).not.toHaveBeenCalled();
		expect(engine.readAllEvents().map((event) => event.eventId)).toEqual(before);

		// A native admission change between selection and the retained body read invalidates the event mark.
		let afterWithdrawal: readonly string[] = [];
		read.mockImplementationOnce(async () => {
			const invalidated = dispatch('InvalidateEvidence', 'EVIDENCE', admitted.evidenceId,
				{ invalidationReason: 'The synthetic source was withdrawn before review completed.' });
			expect(invalidated.status, invalidated.error?.message).toBe('ACCEPTED');
			afterWithdrawal = engine.readAllEvents().map((event) => event.eventId);
			return product.bytes;
		});
		const raced = await browserPersonAction('reviewPersonDelivery', local.undertakingId, fields, 'sponsor', [pair(admitted)]);
		expect(raced.result).toMatchObject({ status: 409 });
		expect(raced.setHeaders).not.toHaveBeenCalled();
		expect(read).toHaveBeenCalledExactlyOnceWith(artifact.storageKey);
		read.mockClear();
		const withdrawn = await browserPersonAction('reviewPersonDelivery', local.undertakingId, fields, 'sponsor', [pair(admitted)]);
		expect(withdrawn.result).toMatchObject({ status: 409 });
		expect(read).not.toHaveBeenCalled();
		const after = engine.readAllEvents();
		expect(after.slice(0, before.length).map((event) => event.eventId)).toEqual(before);
		expect(after.map((event) => event.eventId)).toEqual(afterWithdrawal);
		expect(after.slice(before.length)).toContainEqual(expect.objectContaining({
			eventType: 'EvidenceInvalidated', aggregateId: admitted.evidenceId
		}));
	} finally {
		read.mockRestore();
	}
});

it('D79 rechecks selected supporting work and admitted Evidence together with the delivery', async () => {
	const local = await completedDeliveryEvidence('Delivery with supporting materials', true);
	const supportingId = local.supportingId;
	if (supportingId === undefined) throw new Error('Arrangement: no independent supporting unit was instantiated.');
	const evidence = admitDeliveryEvidence(local);
	expect((await beginExecute(supportingId)).data?.error).toBeUndefined();
	const previousUnmet = seam.unmet;
	try {
		seam.unmet = 'RC-01';
		expect((await recordAssurance(supportingId)).data?.error).toContain('reached REJECTED');
	} finally {
		seam.unmet = previousUnmet;
	}
	const engine = getEngine();
	const content = getArtifactStore();
	const supportingPlan = listByType(engine, 'EXECUTION_PLAN').find(({ state }) => state.workUnitId === supportingId);
	const completed = engine.readAllEvents().findLast((event) =>
		event.aggregateId === supportingPlan?.id && event.eventType === 'ExecutionStepSucceeded');
	const supportingIdFromCompletion = ExecutionStepSucceededPayloadSchema.parse(completed?.payload).outputArtifactIds[0]!;
	const delivery = ArtifactObjectSchema.parse(engine.loadObject(local.artifactId)?.state);
	const supporting = ArtifactObjectSchema.parse(engine.loadObject(supportingIdFromCompletion)?.state);
	const extraId = mintUiId('art');
	const extra = await content.put({ tenantPrefix: 'tnt-local', bytes: 'Unselected supporting fixture.',
		mediaType: 'text/plain', purgeability: 'RETAINED_BY_PARTICIPATION' });
	expect(dispatch('RecordArtifact', 'ARTIFACT', extraId, {
		artifactId: extraId, artifactType: 'work-product', mediaType: 'text/plain', storageProvider: extra.storageProvider,
		storageKey: extra.storageKey, contentHash: extra.contentHash, byteSize: extra.byteSize, producingPwuId: supportingId,
		securityClassification: 'unclassified', retentionClass: 'retained-by-participation', status: 'recorded'
	}).status).toBe('ACCEPTED');

	const selected = { artifactId: supporting.id, semanticVersion: supporting.semanticVersion, contentHash: supporting.contentHash };
	const supportingChoice = { ...selected, producingPwuId: supportingId, acceptedDelivery: false };
	const fields = { pwuId: local.acceptanceId, artifactId: delivery.id,
		semanticVersion: String(delivery.semanticVersion), contentHash: delivery.contentHash };
	const evidencePair = JSON.stringify([evidence.evidenceId, evidence.semanticVersion]);
	const workPin = (artifact: typeof selected) => JSON.stringify([artifact.artifactId, artifact.semanticVersion, artifact.contentHash]);
	const product = {
		artifactId: delivery.id, semanticVersion: delivery.semanticVersion, contentHash: delivery.contentHash,
		producingPwuId: local.producerId, bytes: await content.get(delivery.storageKey)
	};
	const before = engine.readAllEvents().map((event) => event.eventId);
	const realRead = content.get.bind(content);
	const read = vi.spyOn(content, 'get');
	try {
		const reviewed = await browserPersonAction('reviewPersonDelivery', local.undertakingId, fields, 'sponsor',
			[evidencePair], [workPin(selected)]);
		expect(reviewed.result).toEqual({ personDeliveryReview: {
			pwuId: local.acceptanceId, product, availableEvidence: [evidence], selectedEvidence: [evidence],
			availableSupportingProducts: expect.arrayContaining([supportingChoice, {
				artifactId: extraId, semanticVersion: 1, contentHash: extra.contentHash, producingPwuId: supportingId, acceptedDelivery: false
			}]),
			selectedSupportingProducts: [supportingChoice], releaseCandidates: [], typed: NOTHING_TYPED
		} });
		const displayed = (reviewed.result as { personDeliveryReview: { availableSupportingProducts: unknown[] } }).personDeliveryReview;
		expect(displayed.availableSupportingProducts).toHaveLength(2);
		expect(reviewed.setHeaders).toHaveBeenCalledExactlyOnceWith({ 'cache-control': 'no-store' });
		// The work that is not selected is read too: the form says of each offered work product whether its text can still be read.
		const readKeys = read.mock.calls.map(([key]) => key);
		expect(new Set(readKeys)).toEqual(new Set([delivery.storageKey, supporting.storageKey, extra.storageKey]));
		read.mockClear();

		const { reviewPersonDeliveryMaterials } = await import('../execution/person-supporting-evidence.js');
		const materials = await reviewPersonDeliveryMaterials(engine, content, {
			undertakingId: local.undertakingId, acceptancePwuId: local.acceptanceId, artifactId: delivery.id,
			semanticVersion: delivery.semanticVersion, contentHash: delivery.contentHash
		}, [evidence], [selected]);
		expect(materials).toMatchObject({ product, selectedEvidence: [evidence], selectedSupportingProducts: [supportingChoice] });
		read.mockClear();

		for (const rejected of [
			[workPin(selected), workPin(selected)],
			[workPin({ ...selected, semanticVersion: selected.semanticVersion + 1 })],
			[workPin({ ...selected, artifactId: delivery.id, semanticVersion: delivery.semanticVersion, contentHash: delivery.contentHash })],
			[JSON.stringify([selected.artifactId, selected.semanticVersion])]
		]) {
			const refused = await browserPersonAction('reviewPersonDelivery', local.undertakingId, fields, 'sponsor',
				[evidencePair], rejected);
			expect(refused.result).toMatchObject({ status: 409 });
			expect(refused.setHeaders).not.toHaveBeenCalled();
		}
		expect(read).not.toHaveBeenCalled();

		read.mockImplementation(async (key) => key === supporting.storageKey ? 'Changed written fixture.' : realRead(key));
		const changed = await browserPersonAction('reviewPersonDelivery', local.undertakingId, fields, 'sponsor',
			[evidencePair], [workPin(selected)]);
		expect(changed.result).toMatchObject({ status: 409 });
		expect(changed.setHeaders).not.toHaveBeenCalled();
	} finally {
		read.mockRestore();
	}
	expect(engine.readAllEvents().map((event) => event.eventId)).toEqual(before);
});

it('D79 gives only the admitted sponsor the actual current delivery work product at Begin & Execute', async () => {
	const { undertakingId, producerId, acceptanceId } = await declaringDeliveryInputs();
	expect((await beginExecute(producerId)).data?.error).toBeUndefined();
	await accepted(producerId, 'the delivery producer');
	const engine = getEngine();
	const events = engine.readAllEvents();
	const plan = listByType(engine, 'EXECUTION_PLAN').find((row) => row.state.workUnitId === producerId)!;
	const complete = events.findLast((event) => event.aggregateId === plan.id && event.eventType === 'ExecutionStepSucceeded')!;
	const artifacts = (complete.payload as { outputArtifactIds: string[] }).outputArtifactIds;
	const native = engine.loadObject(artifacts[0]!)!;
	expect(native, 'the actual producer recorded a work product').toBeDefined();
	const hash = (native.state as { contentHash: string }).contentHash;

	const ordinary = await browserPersonStep(undertakingId, acceptanceId, 'ordinary');
	expect(ordinary).toEqual({ personDecision: { pwuId: acceptanceId } });
	const sponsor = await browserPersonStep(undertakingId, acceptanceId, 'sponsor');
	expect(sponsor).toMatchObject({
		personDecision: {
			pwuId: acceptanceId,
			deliveryProducts: [{
				artifactId: artifacts[0],
				semanticVersion: native.semanticVersion,
				contentHash: hash,
				producingPwuId: producerId,
				completionEventId: complete.eventId
			}]
		}
	});
	const choice = (sponsor as { personDecision: { deliveryProducts: Record<string, unknown>[] } }).personDecision.deliveryProducts[0];
	expect(choice).not.toHaveProperty('bytes');
	expect(choice).not.toHaveProperty('storageKey');
	const otherRequest = await browserPersonStep('another-undertaking', acceptanceId, 'sponsor');
	expect(otherRequest).toMatchObject({ status: 400, data: { error: 'The work unit is outside this Undertaking.' } });
	expect(engine.readAllEvents()).toHaveLength(events.length);
});


it('D79 admits only unclassified plain-text delivery before reading a retained body at Begin & Execute', async () => {
	const { undertakingId, producerId, acceptanceId } = await declaringDeliveryInputs();
	expect((await beginExecute(producerId)).data?.error).toBeUndefined();
	await accepted(producerId, 'the delivery producer');

	const engine = getEngine();
	const events = engine.readAllEvents();
	const plan = listByType(engine, 'EXECUTION_PLAN').find(({ state }) => state.workUnitId === producerId);
	const completed = events.findLast((event) => event.aggregateId === plan?.id &&
		event.eventType === 'ExecutionStepSucceeded');
	const [artifactId] = ExecutionStepSucceededPayloadSchema.parse(completed?.payload).outputArtifactIds;
	if (artifactId === undefined) throw new Error('The accepted delivery fixture did not record a work product.');
	const artifact = ArtifactObjectSchema.parse(engine.loadObject(artifactId)?.state);
	const readContent = vi.spyOn(getArtifactStore(), 'get');
	const loadObject = engine.loadObject.bind(engine);
	const readObject = vi.spyOn(engine, 'loadObject');
	try {
		const opened = await browserPersonStep(undertakingId, acceptanceId, 'sponsor');
		expect(opened).toMatchObject({ personDecision: { pwuId: acceptanceId, deliveryProducts: [{
			artifactId, semanticVersion: artifact.semanticVersion, contentHash: artifact.contentHash,
			completionEventId: completed?.eventId
		}] } });
		expect(readContent).toHaveBeenCalledExactlyOnceWith(artifact.storageKey);

		for (const metadata of [{ securityClassification: 'governed' }, { mediaType: 'application/json' }]) {
			readContent.mockClear();
			// Represent an ineligible synthetic projection while preserving its native recording.
			readObject.mockImplementation((id) => {
				const row = loadObject(id);
				return id === artifactId && row ? { ...row, state: { ...artifact, ...metadata } } : row;
			});
			const ineligible = await browserPersonStep(undertakingId, acceptanceId, 'sponsor');
			expect(readContent).not.toHaveBeenCalled();
			expect(ineligible).toMatchObject({ personDecision: { pwuId: acceptanceId, deliveryProducts: [
				{ artifactId, unreadable: 'Only work recorded as unclassified plain text is read here.' }
			] } });
		}
	} finally {
		readObject.mockRestore();
		readContent.mockRestore();
	}
	expect(engine.readAllEvents().map(({ eventId }) => eventId)).toEqual(events.map(({ eventId }) => eventId));
});

it('D79 sponsor reviews the exact delivery bytes without recording a decision', async () => {
	const { undertakingId, producerId, acceptanceId } = await declaringDeliveryInputs();
	expect((await beginExecute(producerId)).data?.error).toBeUndefined();
	await accepted(producerId, 'the delivery producer');
	const opened = await browserPersonStep(undertakingId, acceptanceId, 'sponsor');
	const offered = (opened as { personDecision: {
		readonly deliveryProducts: readonly { readonly artifactId: string; readonly semanticVersion: number; readonly contentHash: string }[];
	} }).personDecision.deliveryProducts;
	expect(offered).toHaveLength(1);
	const { artifactId, semanticVersion, contentHash } = offered[0]!;
	const native = getObject(getEngine(), artifactId);
	const bytes = await getArtifactStore().get(String(native?.storageKey ?? ''));
	expect(bytes).toBeTruthy();
	const events = getEngine().readAllEvents().map((event) => event.eventId);
	const fields = { pwuId: acceptanceId, artifactId, semanticVersion: String(semanticVersion), contentHash };

	const reviewed = await browserPersonAction('reviewPersonDelivery', undertakingId, fields, 'sponsor');
	expect(reviewed.result).toEqual({ personDeliveryReview: { pwuId: acceptanceId, product: {
		artifactId, semanticVersion, contentHash, producingPwuId: producerId, bytes
	}, availableEvidence: [], selectedEvidence: [], availableSupportingProducts: [], selectedSupportingProducts: [], releaseCandidates: [],
	typed: NOTHING_TYPED } });
	expect(reviewed.setHeaders).toHaveBeenCalledTimes(1);
	expect(reviewed.setHeaders).toHaveBeenCalledWith({ 'cache-control': 'no-store' });

	const ordinary = await browserPersonAction('reviewPersonDelivery', undertakingId, fields, 'ordinary');
	expect(ordinary.result).toEqual(expect.objectContaining({
		status: 403, data: { error: 'Only the admitted sponsor may review this delivery work product.' }
	}));
	expect(ordinary.setHeaders).not.toHaveBeenCalled();
	const wrongUndertaking = await browserPersonAction('reviewPersonDelivery', 'another-undertaking', fields, 'sponsor');
	expect(wrongUndertaking.result).toMatchObject({ status: 400 });
	const otherDigest = contentHash.replace(/^sha256:[0-9a-f]/, contentHash.startsWith('sha256:0') ? 'sha256:1' : 'sha256:0');
	for (const changedFields of [
		{ ...fields, semanticVersion: String(semanticVersion + 1) },
		{ ...fields, contentHash: otherDigest }
	]) {
		const changed = await browserPersonAction('reviewPersonDelivery', undertakingId, changedFields, 'sponsor');
		expect(changed.result).toMatchObject({ status: 409 });
		expect(changed.setHeaders).not.toHaveBeenCalled();
	}

	// Present the synthetic Artifact as governed in the read projection, without changing the native record.
	const engine = getEngine();
	const loadObject = engine.loadObject.bind(engine);
	const readArtifact = vi.spyOn(engine, 'loadObject').mockImplementation((id) => {
		const object = loadObject(id);
		return id === artifactId && object ? {
			...object, state: { ...object.state as Record<string, unknown>, securityClassification: 'governed' }
		} : object;
	});
	const readContent = vi.spyOn(getArtifactStore(), 'get');
	try {
		const governed = await browserPersonAction('reviewPersonDelivery', undertakingId, fields, 'sponsor');
		expect(governed.result).toMatchObject({ status: 409 });
		expect(governed.setHeaders).not.toHaveBeenCalled();
		expect(readContent).not.toHaveBeenCalled();
	} finally {
		readContent.mockRestore();
		readArtifact.mockRestore();
	}
	expect(engine.readAllEvents().map((event) => event.eventId)).toEqual(events);
});

/** A normal accepted delivery read through an admitted browser request, before any candidate exists. */
async function releaseJudgmentFixture(name: string, baselinePolicies?: string[], rootPolicies?: readonly string[]) {
	const { undertakingId, producerId, acceptanceId, rootId } = await declaringDeliveryInputs(name, false, baselinePolicies, rootPolicies);
	expect((await beginExecute(producerId)).data?.error).toBeUndefined();
	await accepted(producerId, 'the delivery producer');
	const engine = getEngine();
	const opened = await browserPersonStep(undertakingId, acceptanceId, 'sponsor');
	const delivery = (opened as {
		personDecision?: {
			deliveryProducts: readonly { artifactId: string; semanticVersion: number; contentHash: string }[];
		};
	}).personDecision?.deliveryProducts;
	expect(delivery).toHaveLength(1);
	const [selected] = delivery ?? [];
	if (!selected) throw new Error('The native producer did not offer its accepted delivery.');
	const { artifactId, semanticVersion, contentHash } = selected;
	const offered = { artifactId, semanticVersion, contentHash };
	const fields = {
		pwuId: acceptanceId,
		artifactId: offered.artifactId,
		semanticVersion: String(offered.semanticVersion),
		contentHash: offered.contentHash
	};
	const snapshot = () => ({
		events: engine.readAllEvents().map(({ eventId }) => eventId),
		baselines: listByType(engine, 'BASELINE').map(({ id }) => id),
		decisions: listByType(engine, 'DECISION').map(({ id }) => id),
		plans: listByType(engine, 'EXECUTION_PLAN').map(({ id }) => id),
		artifacts: listByType(engine, 'ARTIFACT').map(({ id }) => id),
		person: engine.loadObject(acceptanceId)
	});
	return { undertakingId, producerId, acceptanceId, rootId, engine, offered, fields, snapshot };
}

async function createReleaseCandidate(fixture: Awaited<ReturnType<typeof releaseJudgmentFixture>>) {
	const created = await browserPersonAction('createPersonReleaseCandidate', fixture.undertakingId, fixture.fields, 'sponsor');
	const { releaseCandidates, confirmed } = (created.result as {
		personDeliveryReview: {
			releaseCandidates: readonly { id: string; semanticVersion: number }[];
			confirmed?: unknown;
		};
	}).personDeliveryReview;
	expect(releaseCandidates).toHaveLength(1);
	expect(confirmed).toBeUndefined();
	const [candidate] = releaseCandidates;
	if (!candidate) throw new Error('Candidate creation did not return a native Baseline.');
	const actual = fixture.engine.loadObject(candidate.id);
	expect(actual).toMatchObject({
		objectType: 'BASELINE',
		semanticVersion: candidate.semanticVersion,
		state: {
			baselineType: 'RELEASE',
			status: 'CANDIDATE',
			itemObjectVersions: [{
				objectId: fixture.offered.artifactId,
				semanticVersion: fixture.offered.semanticVersion
			}]
		}
	});
	return candidate;
}

it('D79 sponsor confirms one native release candidate and separately records exact HUMAN judgment', async () => {
	const fixture = await releaseJudgmentFixture('Native release judgment fixture', [
		'pol_baseline_promotion', 'pol_intent_preservation'
	]);
	const { engine, undertakingId, acceptanceId, producerId, offered, fields, snapshot } = fixture;
	const sponsor = { actorId: 'local-sponsor', actorType: 'HUMAN', executionInstanceId: 'jpwb-sponsor-session' };
	const before = snapshot();
	const preview = await browserPersonAction('reviewPersonDelivery', undertakingId, fields, 'sponsor');
	expect(preview.result).toMatchObject({
		personDeliveryReview: {
			product: { ...offered, producingPwuId: producerId, bytes: expect.any(String) },
			releaseCandidates: []
		}
	});
	expect(preview.setHeaders).toHaveBeenCalledExactlyOnceWith({ 'cache-control': 'no-store' });
	expect(snapshot()).toEqual(before);

	const candidate = await createReleaseCandidate(fixture);
	const creation = engine.readAllEvents().slice(before.events.length);
	expect(creation).toEqual([expect.objectContaining({
		aggregateId: candidate.id,
		eventType: 'BaselineCreated',
		actor: expect.objectContaining(sponsor)
	})]);
	const confirmFields = { ...fields, baselineCandidate: JSON.stringify([candidate.id, candidate.semanticVersion]) };
	const afterCreate = snapshot();
	const confirmed = await browserPersonAction('confirmPersonReleaseCandidate', undertakingId, confirmFields, 'sponsor');
	const confirmationTail = engine.readAllEvents().slice(afterCreate.events.length);
	expect(confirmationTail).toHaveLength(1);
	const [confirmation] = confirmationTail;
	if (!confirmation) throw new Error('The confirmation action did not append its native fact.');
	expect(confirmation).toMatchObject({
		eventType: 'BaselineAcceptanceCandidateConfirmed',
		aggregateType: 'PROFESSIONAL_WORK_UNIT',
		aggregateId: acceptanceId,
		actor: sponsor
	});
	const payload = BaselineAcceptanceCandidateConfirmedPayloadSchema.parse(confirmation.payload);
	expect(payload).toEqual({
		undertakingId,
		undertakingSemanticVersion: engine.loadObject(undertakingId)?.semanticVersion,
		pwuId: acceptanceId,
		pwuSemanticVersion: engine.loadObject(acceptanceId)?.semanticVersion,
		baselineId: candidate.id,
		baselineSemanticVersion: candidate.semanticVersion,
		deliveryArtifactId: offered.artifactId,
		deliveryArtifactSemanticVersion: offered.semanticVersion,
		deliveryContentHash: offered.contentHash
	});
	expect(confirmed.result).toMatchObject({ personDeliveryReview: {
		confirmed: { ...candidate, eventId: confirmation.eventId }
	} });
	expect(engine.loadObject(acceptanceId)?.state).toMatchObject({
		workLifecycleState: 'PROPOSED', executionState: 'NOT_PLANNED', assuranceState: 'UNASSESSED'
	});
	expect(snapshot().decisions).toEqual(before.decisions);

	const afterConfirm = snapshot();
	const repeated = await browserPersonAction('confirmPersonReleaseCandidate', undertakingId, confirmFields, 'sponsor');
	expect(repeated.result).toMatchObject({ personDeliveryReview: {
		confirmed: { ...candidate, eventId: confirmation.eventId }
	} });
	expect(snapshot()).toEqual(afterConfirm);

	const judged = await browserPersonAction('recordPersonDecision', undertakingId, {
		...fields,
		confirmationEventId: confirmation.eventId,
		decisionType: 'APPROVAL',
		rationale: 'The synthetic delivery meets the reviewed acceptance criteria.',
		residualRisks: 'This judgment covers only the retained synthetic delivery.'
	}, 'sponsor');
	expect(judged.result).toMatchObject({ advanced: 'person-decision-recorded' });
	const decisionId = (judged.result as { recordedPersonDecision: { pwuId: string; decisionId: string } }).recordedPersonDecision.decisionId;
	const judgment = engine.readAllEvents().slice(afterConfirm.events.length);
	const effective = judgment.find((event) => event.eventType === 'DecisionEffective' && event.aggregateId === decisionId);
	const succeeded = judgment.find((event) => event.eventType === 'ExecutionStepSucceeded');
	if (!effective || !succeeded) throw new Error('The judgment did not record both authority and completion.');
	expect(effective.actor).toMatchObject(sponsor);
	expect(succeeded.actor).toMatchObject(sponsor);
	expect(judgment.indexOf(effective)).toBeLessThan(judgment.indexOf(succeeded));
	const decision = DecisionEffectivePayloadSchema.parse(effective.payload);
	expect(decision).toMatchObject({
		decisionId, decisionType: 'APPROVAL',
		subjectObjectIds: [acceptanceId, succeeded.aggregateId, offered.artifactId, candidate.id]
	});
	expect(decision.subjectSemanticVersions).toEqual({
		[acceptanceId]: payload.pwuSemanticVersion,
		[succeeded.aggregateId]: 1,
		[offered.artifactId]: offered.semanticVersion,
		[candidate.id]: candidate.semanticVersion
	});
	expect(engine.loadObject(decisionId)?.state).toMatchObject({
		status: 'EFFECTIVE', selectedOption: 'ACCEPT', authority: sponsor,
		rationale: expect.stringContaining('This judgment covers only the retained synthetic delivery.')
	});

	const completion = ExecutionStepSucceededPayloadSchema.parse(succeeded.payload);
	expect(completion.executionProvenance).toMatchObject({ originType: 'HUMAN_DECISION', executedBy: sponsor });
	expect(completion.outputArtifactIds).toHaveLength(1);
	const [carrierId] = completion.outputArtifactIds;
	if (!carrierId) throw new Error('The HUMAN completion did not name the Decision carrier.');
	const carrier = ArtifactObjectSchema.parse(engine.loadObject(carrierId)?.state);
	const bytes = await getArtifactStore().get(carrier.storageKey);
	if (typeof bytes !== 'string') throw new Error('The record store could not resolve the retained Decision carrier.');
	const record = readPersonDecisionRecord(JSON.parse(bytes));
	expect(record).toMatchObject({
		schemaVersion: 1,
		undertakingId,
		pwuId: acceptanceId,
		planId: succeeded.aggregateId,
		stepId: completion.executionStepId,
		executionAttemptId: completion.executionAttemptId,
		decisionId,
		candidate: { ...payload, confirmationEventId: confirmation.eventId },
		delivery: offered
	});
	expect(completion.structuredResult).toEqual({ personDecision: record });
	expect(carrier).toMatchObject({
		artifactType: 'person-decision-reference', mediaType: 'application/json',
		contentHash: 'sha256:' + sha256Hex(bytes), producingPwuId: acceptanceId,
		producingExecutionAttemptId: record?.attemptKey
	});
	expect(engine.loadObject(acceptanceId)?.state).toMatchObject({
		workLifecycleState: 'EXECUTING', executionState: 'SUCCEEDED', assuranceState: 'UNASSESSED'
	});
	expect(engine.loadObject(candidate.id)?.state).toMatchObject({ baselineType: 'RELEASE', status: 'CANDIDATE' });

	const signoffFields = { pwuId: acceptanceId };
	const beforeSignoff = snapshot();
	const ordinary = await browserPersonAction('recordAssurance', undertakingId, signoffFields, 'ordinary');
	expect(ordinary.result).toMatchObject({ status: 403 });
	const premature = await browserPersonAction('markSatisfied', undertakingId, signoffFields, 'sponsor');
	expect(premature.result).toMatchObject({ status: 400 });
	expect(snapshot()).toEqual(beforeSignoff);

	seam.declared.length = 0;
	const audited = await browserPersonAction('recordAssurance', undertakingId, signoffFields, 'sponsor');
	expect(audited.result).toMatchObject({ advanced: 'assured' });
	const reviews = engine.readAllEvents().slice(beforeSignoff.events.length)
		.filter((event) => event.eventType === 'AssuranceAssessmentCompleted')
		.map((event) => ({
			actor: event.actor,
			policyId: getObject(engine, event.aggregateId)?.assurancePolicyId
		}));
	expect(reviews).toEqual(expect.arrayContaining([
		expect.objectContaining({ policyId: 'pol_baseline_promotion', actor: expect.objectContaining(sponsor) }),
		expect.objectContaining({ policyId: 'pol_intent_preservation', actor: expect.objectContaining({ actorId: 'assurance-reviewer-1' }) })
	]));
	// ~~every prompt is without the sponsor's residual risks~~ Each has them (`BP-07` asks whether they are disclosed), and none has the sponsor's rationale.
	expect(seam.declared).toEqual(seam.declared.map(() => expect.stringContaining('This judgment covers only the retained synthetic delivery.')));
	expect(seam.declared.every((prompt) => prompt.includes(candidate.id) && !prompt.includes('The synthetic delivery meets the reviewed acceptance criteria.'))).toBe(true);
	expect(engine.loadObject(acceptanceId)?.state).toMatchObject({
		workLifecycleState: 'UNDER_ASSURANCE', executionState: 'SUCCEEDED', assuranceState: 'SATISFIED'
	});

	const beforeSatisfaction = snapshot();
	const marked = await browserPersonAction('markSatisfied', undertakingId, signoffFields, 'sponsor');
	expect(marked.result).toMatchObject({ advanced: 'satisfied' });
	expect(engine.readAllEvents().slice(beforeSatisfaction.events.length)).toEqual([
		expect.objectContaining({ eventType: 'PwuStateChanged', aggregateId: acceptanceId,
			actor: expect.objectContaining(sponsor), payload: expect.objectContaining({ previousState: 'UNDER_ASSURANCE', newState: 'SATISFIED' }) })
	]);
	expect(engine.loadObject(candidate.id)?.state).toMatchObject({ baselineType: 'RELEASE', status: 'CANDIDATE' });
});

it('D79 refuses ordinary, foreign and stale release judgment requests without governed writes', async () => {
	const fixture = await releaseJudgmentFixture('Local release judgment fixture');
	const foreign = await declaringDeliveryInputs('Foreign Undertaking for release judgment');
	const { engine, undertakingId, fields, snapshot } = fixture;
	const expectRefusals = async (
		action: 'createPersonReleaseCandidate' | 'confirmPersonReleaseCandidate' | 'recordPersonDecision',
		body: Readonly<Record<string, string>>
	) => {
		const before = snapshot();
		const ordinary = await browserPersonAction(action, undertakingId, body, 'ordinary');
		expect(ordinary.result).toMatchObject({ status: 403 });
		expect(ordinary.setHeaders).not.toHaveBeenCalled();
		const outOfScope = await browserPersonAction(action, foreign.undertakingId, body, 'sponsor');
		expect(outOfScope.result).toMatchObject({ status: 400 });
		expect(outOfScope.setHeaders).not.toHaveBeenCalled();
		expect(snapshot()).toEqual(before);
	};

	await expectRefusals('createPersonReleaseCandidate', fields);
	const candidate = await createReleaseCandidate(fixture);
	const confirmFields = { ...fields, baselineCandidate: JSON.stringify([candidate.id, candidate.semanticVersion]) };
	await expectRefusals('confirmPersonReleaseCandidate', confirmFields);
	const mixedId = mintUiId('base');
	const mixed = dispatch('CreateBaseline', 'BASELINE', mixedId, {
		baselineType: 'RELEASE',
		itemObjectIds: [fixture.offered.artifactId, fixture.producerId]
	});
	expect(mixed.status, mixed.error?.message).toBe('ACCEPTED');
	const mixedBaseline = engine.loadObject(mixedId);
	if (!mixedBaseline) throw new Error('The native mixed-item candidate is absent.');
	expect(mixedBaseline.state).toMatchObject({
		status: 'CANDIDATE',
		itemObjectVersions: [{ objectId: fixture.offered.artifactId }, { objectId: fixture.producerId }]
	});
	const beforeMixedReview = snapshot();
	const choices = await browserPersonAction('reviewPersonDelivery', undertakingId, fields, 'sponsor');
	expect(choices.result).toMatchObject({ personDeliveryReview: { releaseCandidates: [candidate] } });
	const mixedRefusal = await browserPersonAction('confirmPersonReleaseCandidate', undertakingId, {
		...fields, baselineCandidate: JSON.stringify([mixedId, mixedBaseline.semanticVersion])
	}, 'sponsor');
	expect(mixedRefusal.result).toMatchObject({ status: 409 });
	expect(snapshot()).toEqual(beforeMixedReview);

	const result = await browserPersonAction('confirmPersonReleaseCandidate', undertakingId, confirmFields, 'sponsor');
	const confirmation = (result.result as {
		personDeliveryReview: { confirmed: { id: string; eventId: string } };
	}).personDeliveryReview.confirmed;
	expect(confirmation).toMatchObject({ id: candidate.id, eventId: expect.any(String) });
	const judgment = {
		...fields, confirmationEventId: confirmation.eventId, decisionType: 'APPROVAL',
		rationale: 'This synthetic judgment follows the delivery review.',
		residualRisks: 'Separate promotion has not been considered.'
	};
	await expectRefusals('recordPersonDecision', judgment);

	// A legitimate status change stales this actual native confirmation before its judgment request.
	const baseline = engine.loadObject(candidate.id);
	if (!baseline) throw new Error('The confirmed native Baseline is absent.');
	const submitted = dispatch('SubmitBaselineForReview', 'BASELINE', candidate.id, {}, baseline.revision);
	expect(submitted.status, submitted.error?.message).toBe('ACCEPTED');
	expect(engine.loadObject(candidate.id)?.state).toMatchObject({ status: 'UNDER_REVIEW' });
	const beforeStale = snapshot();
	const stale = await browserPersonAction('recordPersonDecision', undertakingId, judgment, 'sponsor');
	// The refusal comes back beside the form, with what the sponsor typed, and that form is kept by no browser cache.
	expect(stale.result).toMatchObject({ status: 409, data: {
		error: expect.stringContaining('Confirm the current release candidate'),
		personDeliveryReview: { typed: { decisionType: 'APPROVAL', rationale: judgment.rationale, residualRisks: judgment.residualRisks } }
	} });
	expect(stale.setHeaders).toHaveBeenCalledExactlyOnceWith({ 'cache-control': 'no-store' });
	expect(snapshot()).toEqual(beforeStale);
});

it('D79 holds both generic sign-off actions for the exact Baseline Acceptance person step', async () => {
	const { undertakingId, producerId, acceptanceId } = await declaringDeliveryInputs();
	expect((await beginExecute(producerId)).data?.error).toBeUndefined();
	await accepted(producerId, 'the ordinary delivery producer');
	const opened = await browserPersonStep(undertakingId, acceptanceId, 'sponsor');
	expect(opened).toMatchObject({ personDecision: { pwuId: acceptanceId, deliveryProducts: [expect.any(Object)] } });

	const events = getEngine().readAllEvents().map((event) => event.eventId);
	const reviewerCalls = [seam.floor, seam.declared.length];
	const workbench = await import('../workbench.js');
	const ordinaryBatch = vi.spyOn(workbench, 'dispatchBatch');
	const mixedBatch = vi.spyOn(workbench, 'dispatchMultiPartyBatch');
	try {
		for (const action of ['recordAssurance', 'markSatisfied'] as const) {
			const fields = { pwuId: acceptanceId };
			const ordinary = await browserPersonAction(action, undertakingId, fields, 'ordinary');
			expect(ordinary.result).toMatchObject({
				status: 403, data: { error: 'Only the admitted sponsor may sign off Baseline Acceptance.' }
			});
			const sponsor = await browserPersonAction(action, undertakingId, fields, 'sponsor');
			expect(sponsor.result).toMatchObject({
				status: 409,
				data: { error: 'Baseline Acceptance needs the sponsor’s own recorded approval of the exact confirmed candidate. A step they rejected can only be abandoned.' }
			});
			const wrongUndertaking = await browserPersonAction(action, 'another-undertaking', fields, 'sponsor');
			expect(wrongUndertaking.result).toMatchObject(sponsor.result as object);
		}
		expect(ordinaryBatch).not.toHaveBeenCalled();
		expect(mixedBatch).not.toHaveBeenCalled();
	} finally {
		mixedBatch.mockRestore();
		ordinaryBatch.mockRestore();
	}
	expect([seam.floor, seam.declared.length]).toEqual(reviewerCalls);
	expect(getEngine().readAllEvents().map((event) => event.eventId)).toEqual(events);
});

it('D79 sponsor opening preserves rejected current-unit work products as supporting metadata outside delivery', async () => {
	const local = await declaringDeliveryInputs('Other supporting work A', true);
	const foreign = await declaringDeliveryInputs('Other supporting work B');
	const supportingId = local.supportingId;
	if (supportingId === undefined) throw new Error('Arrangement: the independent supporting unit was not instantiated.');
	const engine = getEngine();
	const dependencies = getObject(engine, local.acceptanceId)?.dependencyIds;
	expect(dependencies).toContain(local.producerId);
	expect(dependencies, 'the rejected supporting unit must not become a delivery prerequisite').not.toContain(supportingId);
	expect((await beginExecute(local.producerId)).data?.error).toBeUndefined();
	await accepted(local.producerId, 'the delivery producer');

	// Actual synthetic execution and declared rejection, using this file's existing no-program/model seams.
	expect((await beginExecute(supportingId)).data?.error).toBeUndefined();
	const previousUnmet = seam.unmet;
	try {
		seam.unmet = 'RC-01';
		const rejected = await recordAssurance(supportingId);
		expect(rejected.advanced).toBeUndefined();
		expect(rejected.data?.error).toContain('reached REJECTED');
	} finally {
		seam.unmet = previousUnmet;
	}
	expect(getObject(engine, supportingId)).toMatchObject({
		undertakingId: local.undertakingId, workLifecycleState: 'UNDER_ASSURANCE', executionState: 'SUCCEEDED', assuranceState: 'REJECTED'
	});
	const plansOf = (pwuId: string) => new Set(listByType(engine, 'EXECUTION_PLAN')
		.filter(({ state }) => state.workUnitId === pwuId).map(({ id }) => id));
	const resultOf = (pwuId: string) => {
		const plans = plansOf(pwuId);
		const event = engine.readAllEvents().findLast((entry) => entry.eventType === 'ExecutionStepSucceeded' && plans.has(entry.aggregateId));
		if (event === undefined) throw new Error('Arrangement: the native producer has no successful completion.');
		return ExecutionStepSucceededPayloadSchema.parse(event.payload);
	};
	const productChoice = (artifactId: string) => {
		const row = engine.loadObject(artifactId);
		const artifact = ArtifactObjectSchema.parse(row?.state);
		expect(row?.semanticVersion).toBe(artifact.semanticVersion);
		if (!artifact.producingPwuId) throw new Error('Arrangement: the native product has no producing unit.');
		return { artifactId, semanticVersion: artifact.semanticVersion, contentHash: artifact.contentHash, producingPwuId: artifact.producingPwuId };
	};
	const deliveryId = resultOf(local.producerId).outputArtifactIds[0]!;
	const rejectedId = resultOf(supportingId).outputArtifactIds[0]!;
	const rejectedChoice = productChoice(rejectedId);
	expect(rejectedChoice.producingPwuId).toBe(supportingId);

	// Additional artifacts are native commands with benign fixture bytes, not direct row mutations.
	const record = async (
		producer: string, label: string, artifactType = 'work-product', securityClassification = 'unclassified', mediaType = 'text/plain'
	) => {
		const artifactId = mintUiId('art');
		const bytes = mediaType === 'application/json' ? JSON.stringify({ label }) : 'Synthetic supporting record: ' + label;
		const ref = await getArtifactStore().put({ tenantPrefix: 'tnt-local', bytes,
			mediaType, purgeability: 'RETAINED_BY_PARTICIPATION' });
		const recorded = dispatch('RecordArtifact', 'ARTIFACT', artifactId, { artifactId, artifactType, mediaType,
			storageProvider: ref.storageProvider, storageKey: ref.storageKey, contentHash: ref.contentHash, byteSize: ref.byteSize,
			producingPwuId: producer, securityClassification, retentionClass: 'retained-by-participation', status: 'recorded' });
		expect(recorded.status, 'arrangement: actual RecordArtifact — ' + (recorded.error?.message ?? '')).toBe('ACCEPTED');
		expect(engine.readAllEvents().findLast((event) => event.aggregateId === artifactId)).toMatchObject({
			eventType: 'ArtifactRecorded', aggregateType: 'ARTIFACT',
			payload: { artifactType, mediaType, producingPwuId: producer, securityClassification, status: 'recorded' }
		});
		return productChoice(artifactId);
	};
	const preserved = await record(supportingId, 'another preserved current product');
	const foreignProduct = await record(foreign.producerId, 'foreign Undertaking product');
	const classified = await record(supportingId, 'synthetic classified product', 'work-product', 'fixture-classified');
	const nonwork = await record(supportingId, 'synthetic non-work record', 'fixture-other-record');
	const nontext = await record(supportingId, 'synthetic JSON product', 'work-product', 'unclassified', 'application/json');

	const beforeOpening = engine.readAllEvents();
	type PersonOpening = { personDecision?: { deliveryProducts?: readonly { artifactId: string }[];
		otherSupportingWorkProducts?: readonly ReturnType<typeof productChoice>[] } };
	const keyOf = (artifactId: string) => ArtifactObjectSchema.parse(engine.loadObject(artifactId)?.state).storageKey;
	// The delivery's text and that of each offered work product, and of nothing else that is recorded.
	const offeredTexts = [deliveryId, rejectedId, preserved.artifactId].map((id) => [keyOf(id)]);
	const read = vi.spyOn(getArtifactStore(), 'get');
	let person: PersonOpening['personDecision'];
	try {
		person = (await browserPersonStep(local.undertakingId, local.acceptanceId, 'sponsor') as PersonOpening).personDecision;
		expect(read.mock.calls).toEqual(offeredTexts);
		read.mockClear();

		// Unavailable bytes do not turn a native delivery into supporting work.
		read.mockResolvedValueOnce(undefined);
		const unavailable = await browserPersonStep(local.undertakingId, local.acceptanceId, 'sponsor') as PersonOpening;
		expect(unavailable.personDecision?.deliveryProducts).toEqual([expect.objectContaining({
			artifactId: deliveryId, unreadable: 'Its stored text is missing, or is not what was recorded.'
		})]);
		expect(unavailable.personDecision?.otherSupportingWorkProducts).toEqual([rejectedChoice, preserved]);
		expect(read.mock.calls).toEqual(offeredTexts);
	} finally {
		read.mockRestore();
	}
	expect.soft(person?.deliveryProducts).toEqual([expect.objectContaining({ artifactId: deliveryId })]);
	expect.soft(person?.otherSupportingWorkProducts,
		'D79 sponsor opening is missing preserved rejected current work outside delivery').toEqual([rejectedChoice, preserved]);
	const otherProducts = person?.otherSupportingWorkProducts ?? [];
	expect.soft(otherProducts.map(({ artifactId }) => artifactId)).not.toContain(deliveryId);
	for (const absent of [foreignProduct, classified, nonwork, nontext])
		expect.soft(otherProducts.map(({ artifactId }) => artifactId)).not.toContain(absent.artifactId);
	for (const choice of otherProducts)
		expect.soft(Object.keys(choice)).toEqual(['artifactId', 'semanticVersion', 'contentHash', 'producingPwuId']);
	expect(await browserPersonStep(local.undertakingId, local.acceptanceId, 'ordinary')).toEqual({ personDecision: { pwuId: local.acceptanceId } });
	expect(engine.readAllEvents()).toHaveLength(beforeOpening.length);
	expect(engine.readAllEvents().at(-1)?.eventId).toBe(beforeOpening.at(-1)?.eventId);
});

it('D79 sponsor reads the exact rejected supporting work without treating it as delivery', async () => {
	const local = await declaringDeliveryInputs('Supporting work inspection', true);
	const supportingId = local.supportingId;
	if (supportingId === undefined) throw new Error('Arrangement: the supporting unit was not instantiated.');
	expect((await beginExecute(local.producerId)).data?.error).toBeUndefined();
	await accepted(local.producerId, 'the delivery producer');
	expect((await beginExecute(supportingId)).data?.error).toBeUndefined();
	const previousUnmet = seam.unmet;
	try {
		seam.unmet = 'RC-01';
		expect((await recordAssurance(supportingId)).data?.error).toContain('reached REJECTED');
	} finally {
		seam.unmet = previousUnmet;
	}
	const opened = await browserPersonStep(local.undertakingId, local.acceptanceId, 'sponsor') as {
		personDecision: {
			deliveryProducts: readonly { artifactId: string; semanticVersion: number; contentHash: string }[];
			otherSupportingWorkProducts: readonly { artifactId: string; semanticVersion: number; contentHash: string; producingPwuId: string }[];
		};
	};
	expect(opened.personDecision.deliveryProducts).toHaveLength(1);
	expect(opened.personDecision.otherSupportingWorkProducts).toHaveLength(1);
	const supporting = opened.personDecision.otherSupportingWorkProducts[0]!;
	const delivery = opened.personDecision.deliveryProducts[0]!;
	expect(supporting.producingPwuId).toBe(supportingId);
	const artifact = ArtifactObjectSchema.parse(getEngine().loadObject(supporting.artifactId)?.state);
	const content = getArtifactStore();
	const bytes = await content.get(artifact.storageKey);
	expect(bytes).toBeTruthy();
	const before = getEngine().readAllEvents().map((event) => event.eventId);
	const pin = (product: typeof delivery) => ({
		pwuId: local.acceptanceId, artifactId: product.artifactId,
		semanticVersion: String(product.semanticVersion), contentHash: product.contentHash
	});

	const read = vi.spyOn(content, 'get');
	try {
		const reviewed = await browserPersonAction('reviewPersonSupportingWork', local.undertakingId, pin(supporting), 'sponsor');
		expect(reviewed.result).toEqual({ personSupportingWorkReview: {
			pwuId: local.acceptanceId, product: { ...supporting, bytes }
		} });
		expect(reviewed.setHeaders).toHaveBeenCalledExactlyOnceWith({ 'cache-control': 'no-store' });
		expect(read).toHaveBeenCalledExactlyOnceWith(artifact.storageKey);
		read.mockClear();

		const defaultDelivery = await browserPersonAction('reviewPersonSupportingWork', local.undertakingId, pin(delivery), 'sponsor');
		expect(defaultDelivery.result).toMatchObject({ status: 409 });
		const stale = await browserPersonAction('reviewPersonSupportingWork', local.undertakingId, {
			...pin(supporting), semanticVersion: String(supporting.semanticVersion + 1)
		}, 'sponsor');
		expect(stale.result).toMatchObject({ status: 409 });
		const ordinary = await browserPersonAction('reviewPersonSupportingWork', local.undertakingId, pin(supporting), 'ordinary');
		expect(ordinary.result).toMatchObject({ status: 403 });
		const asDelivery = await browserPersonAction('reviewPersonDelivery', local.undertakingId, pin(supporting), 'sponsor');
		expect(asDelivery.result).toMatchObject({ status: 409 });
		expect(read).not.toHaveBeenCalled();

		read.mockResolvedValueOnce(bytes + '!');
		const changedBody = await browserPersonAction('reviewPersonSupportingWork', local.undertakingId, pin(supporting), 'sponsor');
		expect(changedBody.result).toMatchObject({ status: 409 });
		expect(changedBody.setHeaders).not.toHaveBeenCalled();
		expect(read).toHaveBeenCalledExactlyOnceWith(artifact.storageKey);
	} finally {
		read.mockRestore();
	}
	expect(getEngine().readAllEvents().map((event) => event.eventId)).toEqual(before);
});

it('Record Assurance completes the existing evidence assessment alongside the unit’s declared review', async () => {
	const pwuId = await declaringModelUnit();
	expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();

	const engine = getEngine();
	const beforeProposal = engine.readAllEvents().length;
	const proposed = (await actions.proposeEvidence(
		actionEvent('proposeEvidence', {
			pwuId,
			evidenceType: 'ARTIFACT',
			scope: 'The requirements this unit produced.',
			contentUri: 'urn:jpwb:fixture:requirements'
		}) as never
	)) as { advanced?: string; data?: { error?: string } };
	expect([proposed.advanced, proposed.data?.error]).toEqual(['evidence-proposed', undefined]);

	const requests = engine.readAllEvents().slice(beforeProposal).filter((event) =>
		event.eventType === 'AssuranceAssessmentRequested'
	);
	expect(requests).toHaveLength(1);
	const pendingId = requests[0]!.aggregateId;
	expect(requests[0]!.payload).toMatchObject({ subjectObjectIds: [pwuId] });
	expect(engine.loadObject(pendingId)?.state).toMatchObject({ assessmentState: 'READY' });

	const beforeSignoff = engine.readAllEvents().length;
	const signed = await recordAssurance(pwuId);
	expect([signed.advanced, signed.data?.error]).toEqual(['assured', undefined]);
	const events = engine.readAllEvents().slice(beforeSignoff);
	expect(events.filter((event) => event.aggregateId === pendingId).map((event) => event.eventType)).toEqual([
		'AssuranceEvaluatorSelected',
		'AssuranceAssessmentStarted',
		'AssuranceAssessmentCompleted'
	]);
	expect(engine.loadObject(pendingId)?.state).toMatchObject({ assessmentState: 'SATISFIED' });

	const declaredRequest = events.filter((event) => event.eventType === 'AssuranceAssessmentRequested');
	expect(declaredRequest.map((event) => event.payload)).toEqual([
		expect.objectContaining({ assurancePolicyId: POLICY, subjectObjectIds: [pwuId] })
	]);
	expect(declaredRequest[0]!.aggregateId).not.toBe(pendingId);
	expect(declaredRecord(pwuId).assessments.map((assessment) => assessment.assessmentState)).toEqual(['SATISFIED']);
});


/** ⭐ L17c-7 — `releaseJudgmentFixture`'s Baseline Acceptance step judged: its release candidate created and confirmed, then the sponsor's Decision. */
async function judgedBaselineAcceptance(decisionType: 'APPROVAL' | 'REJECTION', rootPolicies?: readonly string[]) {
	const fixture = await releaseJudgmentFixture('Judged Baseline Acceptance fixture', ['pol_baseline_promotion', IP], rootPolicies);
	const candidate = await createReleaseCandidate(fixture);
	const mark = fixture.engine.readAllEvents().length;
	const confirmFields = { ...fixture.fields, baselineCandidate: JSON.stringify([candidate.id, candidate.semanticVersion]) };
	await browserPersonAction('confirmPersonReleaseCandidate', fixture.undertakingId, confirmFields, 'sponsor');
	const confirmation = fixture.engine.readAllEvents().slice(mark).find((event) => event.eventType === 'BaselineAcceptanceCandidateConfirmed');
	if (!confirmation) throw new Error('arrangement: the sponsor’s confirmation was not recorded.');
	const judged = await browserPersonAction('recordPersonDecision', fixture.undertakingId, {
		...fixture.fields,
		confirmationEventId: confirmation.eventId,
		decisionType,
		rationale: 'The synthetic delivery is judged against the acceptance criteria.',
		residualRisks: 'This judgment covers only the retained synthetic delivery.'
	}, 'sponsor');
	expect(judged.result, 'arrangement: the sponsor’s Decision').toMatchObject({ advanced: 'person-decision-recorded' });
	expect(fixture.engine.loadObject(fixture.acceptanceId)?.state, 'arrangement: the Decision completed the step').toMatchObject({
		workLifecycleState: 'EXECUTING', executionState: 'SUCCEEDED', assuranceState: 'UNASSESSED'
	});
	return fixture;
}

// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2026-12-19 (`REG-D-240` (4) and (6); `REG-D-242` (9)) — BASELINE ACCEPTANCE'S SIGN-OFF IS
// THE SPONSOR'S DECISION AND ASSURANCE: Record Assurance and Mark Satisfied refuse a step without the sponsor's APPROVAL, with the option ACCEPT, on the
// exact confirmed candidate, so a REJECTION there is refused as well; and a blocking finding refuses there, under either session. ⭐ Amended 2026-12-24:
// ~~and so does its declared reviews' re-run~~ the re-run of its declared reviews is the sponsor's (`baseline-signoff.route.test.ts`), and no other session's.
// CONTROLS of the candidate's guards: the ledger's mutants of each show them able to fail.
describe('L17c-7 (D79) — Baseline Acceptance’s sign-off is the sponsor’s Decision and assurance', () => {
	it('after the sponsor’s REJECTION, Record Assurance and Mark Satisfied are refused, nothing recorded', async () => {
		const { undertakingId, acceptanceId, snapshot } = await judgedBaselineAcceptance('REJECTION');
		const before = snapshot();
		for (const action of ['recordAssurance', 'markSatisfied'] as const) {
			const answer = await browserPersonAction(action, undertakingId, { pwuId: acceptanceId }, 'sponsor');
			expect(answer.result, action).toMatchObject({
				status: 409,
				data: { error: 'Baseline Acceptance needs the sponsor’s own recorded approval of the exact confirmed candidate. A step they rejected can only be abandoned.' }
			});
		}
		expect(snapshot()).toEqual(before);
	});

	it('under assessment after the sponsor’s APPROVAL, the ordinary session’s re-run of its declared reviews and a blocking finding are refused, nothing recorded', async () => {
		const { undertakingId, acceptanceId, snapshot } = await judgedBaselineAcceptance('APPROVAL');
		seam.failing.add(IP);
		const assured = await browserPersonAction('recordAssurance', undertakingId, { pwuId: acceptanceId }, 'sponsor');
		expect(JSON.stringify(assured.result), 'arrangement: the intent review did not conclude').toContain(`${IP} reached INCONCLUSIVE`);
		expect(axesOf(acceptanceId), 'arrangement: the step is left under assessment').toEqual(['UNDER_ASSURANCE', 'ASSESSING']);
		expect(await declaredRerunShown(acceptanceId), 'arrangement: the declared re-run’s own offer stands').toBeDefined();
		const before = snapshot();
		expect(await rerunDeclared(acceptanceId), 'the declared reviews’ re-run')
			.toMatchObject({ status: 403, data: { error: 'Only the admitted sponsor may sign off Baseline Acceptance.' } });
		const finding = await actions.recordBlockingFinding(
			actionEvent('recordBlockingFinding', { pwuId: acceptanceId, statement: 'The delivery does not meet the criteria.' }) as never
		);
		expect(finding, 'a blocking finding')
			.toMatchObject({ status: 409, data: { error: 'Baseline Acceptance uses the sponsor’s decision and assurance for the confirmed candidate.' } });
		expect(snapshot()).toEqual(before);
	});
});

describe('L17c-7 (D79) — a person’s step inside a larger unit', () => {
	// red first: they were given the delivery alone, and nothing said that a step below the unit they judge had put nothing among it.
	it('L17c-7 (red first): the root’s reviewers are told which step a person’s Decision completed, its states, and that nothing of it is in the work', async () => {
		const { undertakingId, acceptanceId, rootId } = await judgedBaselineAcceptance('APPROVAL', [IP]);
		for (const action of ['recordAssurance', 'markSatisfied'] as const)
			expect((await browserPersonAction(action, undertakingId, { pwuId: acceptanceId }, 'sponsor')).result, action).toEqual({ advanced: expect.any(String) });
		expect((await beginExecute(rootId)).data?.error, 'arrangement: the root’s Begin & Execute').toBeUndefined();
		seam.declared.length = 0;
		expect(await recordAssurance(rootId)).toEqual({ advanced: 'assured' });
		expect(seam.declared, 'one declared review of the root').toHaveLength(1);
		const [prompt] = seam.declared;
		expect(workOf(prompt!).workProducts.map(({ workUnit }) => workUnit)).toEqual(['Package delivery']);
		expect(prompt!.split('\n').filter((line) => line.startsWith('The work unit '))).toEqual([
			'The work unit "Baseline Acceptance" below this one was completed by a person’s recorded Decision, which is no work product — its lifecycle ' +
				'SATISFIED, its assurance SATISFIED — so nothing of it is in the WORK above.'
		]);
	});
});
