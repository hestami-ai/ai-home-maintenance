// ⭐⭐ `JAN-EXEC` Phase 7 — design D84 (`DESIGN-data-flow-order-and-deliverable-review.md` §12.38, as amended 2026-11-21; `REG-D-189`; `REG-F-680`; the
// lead's rulings r1 on `d84/d84-facts.md` §3) — THE MEASUREMENT DRIVER OVER THE NINTH RUN'S CASE, THROUGH THE PAGE'S OWN ACTIONS AND THE STAGE'S OWN PARTS.
//
// ⭑ WHAT MUST HOLD (the sponsor's rulings, `REG-D-189`; the lead's rulings r1):
//   · ONE DEFINITION (T1): at each role's seam in a press of the stage itself, what the driver prepares at that moment is what the stage sends there,
//     byte for byte — the writer's folder and argv, the Hypothesizer's copy, task text and executor, the Historian's folder, configuration, argv and
//     devin's version;
//   · the driver's own call (T2) sends, at each seam, the bytes it showed; the next role is given the earlier one's recorded answer (T13);
//   · the case check (T5): the ninth run's shape admitted, each other shape refused, naming what it found;
//   · the policy (T6, `REG-F-680`; Q2): the copy's narrow Historian policy edited in place to the seed's form, under the person's APPROVAL Decision,
//     in one batch — the Historian's assessment refused before and admitted after; refused where an assessment is held under it;
//   · the approval gate (T7) and the seam (T8): nothing is called without its approval, a byte changed after it, or a byte at the transport that
//     differs, a seam's refusal recorded as the part failing (Q10);
//   · the stop (T9): ~~after the Historian, nothing more — no Unsticking Agent, no re-ask — though the same answer through the stage brings one;~~ ⭐
//     (L17b7c, design D101; `REG-D-211` (2), (3); the lead's §101 rulings Q4, Q5) after the Unsticking Agent's call, the fourth role, nothing more — no
//     re-ask — and not before it;
//   · ⭐ the fourth role (L17b7c, D101; its tests T9 to T12 and T15, at this file's end): the Unsticking Agent, `unsticking` in `roles/4-unsticking`,
//     its input the stage's own, shown, approved and called once through the stage's own part, its opener checked at its seam as the Hypothesizer's,
//     its full request written into its `after/` after its call (Q6); ⭐ and (L17b7c round 2; the lead's §104, answer 5; T16 and T17) the export step
//     taking the role, a role not called on Pi refused;
//   · the Hypothesizer's full request (T10; Q1, Q3): its sha256 recorded from the turn's result, its bytes in the copy's content store as every Pi
//     try's are, nothing of them shown or recorded before the call, and written into `after/` only once the call record exists.
// ⭑ THE ARRANGEMENT: the stage's route test's (`execution/assurance-stage.route.test.ts`), its seams byte for byte but two, each named where it is:
// the floor's devin honours a program its caller hands in (the driver's), and D71's re-run in place may be pressed before any stage, as the ninth run's
// page pressed it (`seam.rerunBeforeTheStage`): L17b2's rule did not exist then, and today's page refuses it.
// ⭑ THE DRIVER'S DEPS are the stage's own over the route's store (that test's `onPi`): a FILESYSTEM shared workspace in a temporary folder, Pi's opener
// and devin's program the fakes below. Its steps run as the launcher runs them (`runD84Step`), the route's engine standing for the opened copy: the
// copy's record store a stand-in its read-only reading counts.
// ⛔ HERMETIC: no model, no real devin, Pi or Ollama; PATH finds no program; every program is a fake that runs nothing.
import { vi } from 'vitest';

vi.hoisted(() => {
	process.env.RPH_DEMO_MODE = 'test';
});

/** What the seams saw and answer. Hoisted: the mock factories below run before this file's body. */
const seam = vi.hoisted(() => ({
	/** What the floor's devin answers a prompt: undefined, a clean review over its own rubric. */
	review: undefined as undefined | ((prompt: string) => string | undefined),
	/** One in-memory sandbox per Undertaking, held across requests. */
	workspaces: new Map<string, unknown>(),
	/** How many producer sessions the page opened. */
	opens: 0,
	/** What the declared reviewer answers a policy's review: set in `beforeEach`, every criterion MET. */
	answer: (() => {
		throw new Error('arrangement: no declared answer set');
	}) as (policyId: string) => unknown,
	/** ⭐ D84 — set, D71's re-run in place is pressed before any stage, as the ninth run's page pressed it (the rule below says nothing). */
	rerunBeforeTheStage: false,
	/** ⭐ D84 — how many times devin was handed a program by its caller (the driver's), in place of the floor's. */
	passedPrograms: 0
}));

vi.mock('../execution/workspace-host.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../execution/workspace-host.js')>();
	const { createInMemoryWorkspace, createRefusingProcessRunner } = await import('@janumipwb/rph-ports');
	return {
		...actual,
		resolveUndertakingSandbox: vi.fn((undertakingId: string) => {
			if (!seam.workspaces.has(undertakingId))
				seam.workspaces.set(undertakingId, {
					workspace: createInMemoryWorkspace({ ownerKind: 'UNDERTAKING', ownerId: undertakingId, purgeability: 'RETAINED_BY_PARTICIPATION' }),
					outputWorkspace: createInMemoryWorkspace({ ownerKind: 'UNDERTAKING', ownerId: undertakingId, purgeability: 'PURGEABLE_AT_EXPIRY' }),
					runner: createRefusingProcessRunner()
				});
			return seam.workspaces.get(undertakingId);
		})
	};
});

// ⭑ A SCRIPTED PRODUCER OVER THE HOST'S REAL OBSERVER, the stage's route test's: it writes nothing, and answers the execution contract's envelope.
vi.mock('../execution/model.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../execution/model.js')>();
	const { createProcessRunObserver } = await import('../tools/process-run-observer.js');
	return {
		...actual,
		getExecutionSession: vi.fn(() => async () => {
			const observer = createProcessRunObserver();
			seam.opens += 1;
			const session = seam.opens;
			return {
				mintedToolNames: [],
				turn: async (text: string) =>
					JSON.stringify({
						workProduct: { document: `ATTEMPT ${session}: ${text.split('\n')[0]}` },
						rationale: { rationale: 'An account.', assumptions: [], limitations: [], residualUncertainty: [] }
					}),
				lastTurnObservation: () => ({ canObserve: false, reason: 'a scripted fixture observes no tool calls' }),
				processRuns: () => observer.observed(),
				dispose: () => undefined,
				retainsHistory: true
			};
		})
	};
});

// ⭑ THE REAL devin ADAPTER FOR THE FLOOR'S REVIEW, ITS PROGRAM REPLACED AT THE SEAM — each prompt answered by the case (`seam.review`), else clean over
// the prompt's own rubric. ⭐ D84 — THIS FILE'S FIRST DEPARTURE FROM THE STAGE'S ROUTE TEST: a program the caller hands in is honoured (that test's
// seam ignores it), so the driver's own programs — its showing's, which copies and runs nothing, and its call's, checked at its seam — are the ones run.
vi.mock('../tools/devin-reviewer.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../tools/devin-reviewer.js')>();
	const { writeFile } = await import('node:fs/promises');
	type Program = NonNullable<Parameters<typeof actual.devinPrint>[1]>;
	const floorOf =
		(prompt: string): Program =>
		async (_file, args) => {
			const exportPath = args[args.indexOf('--export') + 1];
			if (exportPath !== undefined) await writeFile(exportPath, JSON.stringify({ steps: [{ extra: { generation_model: 'fixture-assurance-model' } }] }), 'utf8');
			const ids = [...prompt.matchAll(/^- ([A-Za-z0-9_-]+): .* \[if unmet: [A-Z]+\]$/gm)].map((m) => m[1]!);
			return {
				stdout:
					seam.review?.(prompt) ??
					JSON.stringify({ findings: ids.map((id) => ({ criterionId: id, failed: false, statement: 'met' })), recommendation: 'SATISFIED', residualUncertainty: [] })
			};
		};
	return {
		...actual,
		devinPrint: vi.fn(
			(prompt: string, exec?: Program, wait?: Parameters<typeof actual.devinPrint>[2], now?: Parameters<typeof actual.devinPrint>[3]) => {
				if (exec !== undefined) seam.passedPrograms += 1;
				return actual.devinPrint(prompt, exec ?? floorOf(prompt), wait, now);
			}
		)
	};
});

// ⭑ THE DECLARED POLICIES' REVIEWER, STOOD IN FOR AT ITS SEAM: its answer is the case's (`seam.answer`).
vi.mock('../assurance/index.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../assurance/index.js')>();
	return {
		...actual,
		createDeclaredPolicyReviewer: vi.fn(() => ({
			validatorId: 'fixture.declared-policy',
			review: async (_subject: unknown, input: { readonly declaredPolicy?: { readonly policyId: string } }) => seam.answer(input.declaredPolicy?.policyId ?? '')
		}))
	};
});

// ⭑ The product's configured decision model, stood in for by a double that calls no model (package N's route test's).
vi.mock('../assurance/decision-model.js', async (importOriginal) => {
	const { TEST_INDICATIONS } = await import('../assurance/indications.testing.js');
	return { ...(await importOriginal<typeof import('../assurance/decision-model.js')>()), configuredIndications: () => TEST_INDICATIONS };
});

// ⭐ D84 — THIS FILE'S SECOND DEPARTURE: THE NINTH RUN'S PAGE. That run pressed D71's re-run in place before any stage, as its code allowed: L17b2's
// rule (`rerunRefusedByRule`), which refuses a re-run before the round's stage has run, did not exist then. Where a case arranges that run's shape
// (`seam.rerunBeforeTheStage`), the rule says nothing and the page runs the re-run as it did then; passed through otherwise.
vi.mock('../execution/loop-rule.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../execution/loop-rule.js')>();
	return {
		...actual,
		rerunRefusedByRule: vi.fn((...args: Parameters<typeof actual.rerunRefusedByRule>) => (seam.rerunBeforeTheStage ? undefined : actual.rerunRefusedByRule(...args)))
	};
});

import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { RecordModelExchangePayload } from '@janumipwb/rph-contracts';
import { getObject, listByType, listPwus } from '@janumipwb/rph-engine';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { actions as undertakings } from '../../../routes/undertakings/+page.server.js';
import { actions as unitPage } from '../../../routes/undertakings/[id]/+page.server.js';
import { assuranceStageOffer, HISTORIAN_POLICY_ID, runAssuranceStage, type AssuranceStageDeps } from '../assurance/assurance-stage.js';
// ⭐ L17b7c (D101) — and the stage's recorder of a part, with which a case records the round's step-back before the fourth role is prepared (T10).
import { recordStagePart, STAGE_PART, stageRecordsIn } from '../assurance/assurance-stage-records.js';
import { HELPER_INVOKER } from '../assurance/assurance-stage-roles.js';
import { noProgramsDirectory } from '../assurance/no-programs.testing.js';
import { createFilesystemWorkspace } from '../execution/filesystem-workspace.js';
import type { ExecutorSessionPlace, ProducerSession, ProducerSessionContext } from '../execution/producer-session.js';
import { RERUN_REJECTED_WORK } from '../execution/rejected-rerun.js';
import { actingActor } from '../identity.js';
import { devinPrint, type DevinExec } from '../tools/devin-reviewer.js';
// ⭐ L17b6 (D94) — ~~`import type { HistorianExec } from '../tools/devin-historian.js';`~~: the Historian's seam is its ACP child's spawn, and
// devin's ACP server is the fake (`assurance/devin-acp-fake.testing.ts`).
import type { HistorianLaunch, HistorianSpawn } from '../tools/devin-historian.js';
import { HISTORIAN_PERMISSION_RULE } from '../tools/devin-historian.js';
import { fakeAcp } from '../assurance/devin-acp-fake.testing.js';
import { createProcessRunObserver } from '../tools/process-run-observer.js';
import { dispatch, dispatchBatch, getArtifactStore, getEngine, mintUiId, resetEngine, uiSession } from '../workbench.js';
import { caseCheck, COMPARED_POLICY_FIELDS, POLICY_PREPARATION_RATIONALE, preparePolicy, seedPolicyForm } from './d84-case.js';
import { copyStoreOf, D84_LAYOUT, readJson, roleFolderOf, writeOnce, type D84Role, type Manifest } from './d84-files.js';
import { nodeMeasurementHost } from './d84-folder.js';
// ⭐ L17b7c round 3 (the lead's §106 answer 5: the wrapper removed) — ~~`import { callRole, D84_STOPPED, prepareRole, prepareRoleInto, seamedDeps,
// writeHypothesizerRequest, type CallRecord, type D84Transports, type SeamSeen } from './d84-roles.js';`~~: the one request writer, taking the role.
import { callRole, D84_STOPPED, prepareRole, prepareRoleInto, seamedDeps, writeFullRequest, type CallRecord, type D84Transports, type SeamSeen } from './d84-roles.js';
import { runD84Step, type StepHost } from './d84-steps.js';

const LIVE_BACKEND_VARIABLES = [
	'JPWB_ASSURANCE_TOOL',
	'JPWB_ASSURANCE_MODEL',
	'JPWB_JUDGE_MODEL',
	'JPWB_EXECUTOR',
	'JPWB_EXECUTOR_MODEL',
	'JPWB_AGENT',
	'JPWB_DEVIN_BIN',
	'JPWB_AGY_BIN',
	'JPWB_D84_PAID'
] as const;

const RISK = {
	'risk.consequence': 'HIGH',
	'risk.uncertainty': 'MEDIUM',
	'risk.irreversibility': 'LOW',
	'risk.securitySensitivity': 'LOW',
	'risk.regulatoryExposure': 'NONE'
};

type ActionEvent = Parameters<typeof undertakings.create>[0];
const event = (path: string, action: string, fields: Readonly<Record<string, string>>, id?: string): ActionEvent => {
	const form = new FormData();
	for (const [k, v] of Object.entries(fields)) form.set(k, v);
	return {
		request: new Request(`http://localhost${path}?/${action}`, { method: 'POST', body: form }),
		params: id === undefined ? {} : { id }
	} as unknown as ActionEvent;
};

/** One type of the fixture PWA: its name, its children by name, what it requires and produces, who discharges it, and its policies. */
interface FixtureType {
	readonly name: string;
	readonly isRoot?: boolean;
	readonly children?: readonly string[];
	readonly inputs?: readonly string[];
	readonly outputs?: readonly string[];
	readonly model?: boolean;
	readonly policies?: readonly string[];
	readonly kind?: string;
}

/** A PWA of `types`, authored and published through the commands, then an Undertaking of it created through the portfolio's own action. */
async function instantiated(types: readonly FixtureType[]): Promise<{
	readonly undertakingId: string;
	readonly unitOf: (title: string) => { readonly id: string; readonly state: Record<string, unknown> };
}> {
	const pwaId = mintUiId('pwa');
	const idOf = new Map(types.map((t) => [t.name, mintUiId('pwut')]));
	const r = (commandType: string, aggregateType: string, aggregateId: string, payload: unknown): void => {
		const result = dispatch(commandType, aggregateType, aggregateId, payload);
		expect(result.status, `arrangement: ${commandType} — ${result.error?.message ?? ''}`).toBe('ACCEPTED');
	};
	r('CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {
		pwaId,
		name: 'Criteria and Rework PWA',
		description: 'A PWA whose types declare the policies their sign-off reviews.',
		domain: 'software product',
		version: '0.1.0'
	});
	for (const t of [...types].reverse())
		r('DefinePwuType', 'PWU_TYPE', idOf.get(t.name)!, {
			pwuTypeId: idOf.get(t.name)!,
			pwaId,
			pwuKind: t.kind ?? t.name.toUpperCase().replaceAll(/[^A-Z]/g, '_'),
			name: t.name,
			purpose: `Do the ${t.name}`,
			isRoot: t.isRoot === true,
			permittedChildTypeIds: (t.children ?? []).map((c) => idOf.get(c)!),
			requiredInputs: [...(t.inputs ?? [])],
			requiredOutputs: [...(t.outputs ?? [])],
			requiredAssurancePolicyIds: [...(t.policies ?? [])],
			workDischarge: t.model === true ? 'MODEL' : 'HUMAN',
			...(t.model === true
				? { promptTemplate: { templateText: 'Write the {subject}.', templateVersion: 1, declaredPlaceholders: ['subject'], status: 'ACTIVE' } }
				: {})
		});
	r('SubmitPwaForReview', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {});
	r('ValidatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {});
	r('PublishPwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { rootPwuTypeId: idOf.get(types.find((t) => t.isRoot === true)!.name)! });
	const created = (await undertakings.create(event('/undertakings', 'create', { name: 'Criteria and Rework', pwaId, ...RISK }))) as {
		created?: string;
		data?: { error?: string };
	};
	expect(created.created, `arrangement: the Undertaking — ${created.data?.error ?? ''}`).toBeDefined();
	const undertakingId = created.created!;
	return {
		undertakingId,
		unitOf: (title) => {
			const u = listPwus(getEngine(), undertakingId).find((p) => p.state.title === title);
			if (u === undefined) throw new Error(`arrangement: no unit titled ${title}`);
			return { id: u.id, state: u.state as Record<string, unknown> };
		}
	};
}

type Fixture = Awaited<ReturnType<typeof instantiated>>;

/** A page action on the fixture's Undertaking, as the page posts it: its refusal, if any. */
async function press(u: Fixture, action: string, fields: Readonly<Record<string, string>>): Promise<{ readonly error?: string }> {
	const act = (unitPage as Record<string, ((e: never) => Promise<unknown>) | undefined>)[action];
	if (act === undefined) return { error: `the page has no action ${action}` };
	const r = (await act(event(`/undertakings/${u.undertakingId}`, action, fields, u.undertakingId) as never)) as { data?: { error?: string } } | undefined;
	return r?.data?.error === undefined ? {} : { error: r.data.error };
}

/** The stored policy's criteria, as the sign-off's reader reads them. */
const policyOf = (id: string) => getObject(getEngine(), id) as unknown as { criteria: { id: string }[] };

/** A declared review's answer: each of the policy's criteria with `outcomes[i]` (MET where none is said). */
function answerOf(policyId: string, outcomes: Readonly<Record<number, readonly [string, string]>> = {}, blocking?: string): unknown {
	const criteria = policyOf(policyId).criteria.map((c, i) => {
		const [outcome, rationale] = outcomes[i] ?? ['MET', 'met'];
		return { criterionId: c.id, outcome, mandatory: false, rationale };
	});
	return {
		policyId,
		validatorId: 'fixture.declared-policy',
		evaluator: { actorType: 'AGENT', agentId: 'fixture-declared-reviewer', modelId: 'fixture-declared-model', providerId: 'fixture-provider' },
		criteria,
		observations: blocking === undefined ? [] : [{ code: blocking, severity: 'BLOCKING', statement: `${blocking} blocks.`, open: true }],
		recommendation: blocking === undefined ? 'SATISFIED' : 'REJECTED',
		residualUncertainty: [],
		limitations: []
	};
}

const axesOf = (pwuId: string) => {
	const s = getObject(getEngine(), pwuId) ?? {};
	return [s.workLifecycleState, s.executionState, s.assuranceState];
};
/** The latest declared verdict of each policy over the unit, by policy: its assessment id and state. */
const verdictsOf = (pwuId: string, policyIds: readonly string[]) =>
	policyIds.map((policyId) => {
		const mine = listByType(getEngine(), 'ASSURANCE_ASSESSMENT').filter(
			(a) => a.state.assurancePolicyId === policyId && ((a.state.subjectObjectIds as string[] | undefined) ?? []).includes(pwuId)
		);
		const last = mine.at(-1);
		return { policyId, assessmentId: last?.id ?? '', state: String(last?.state.assessmentState ?? '') };
	});

/** Begin & Execute, Record Assurance (every criterion MET), then Mark Satisfied on `title`: the unit SATISFIED. */
async function accept(u: Fixture, title: string): Promise<void> {
	const pwuId = u.unitOf(title).id;
	for (const action of ['beginExecute', 'recordAssurance', 'markSatisfied'] as const)
		expect((await press(u, action, { pwuId })).error, `arrangement: ${action} on ${title}`).toBeUndefined();
	expect(getObject(getEngine(), pwuId)?.workLifecycleState, `arrangement: ${title} accepted`).toBe('SATISFIED');
}

/** Two declared policies the reference seed holds, each governing REQUIREMENT_DEFINITION — the two that reject Verification. */
const COVERAGE = 'pol_requirement_coverage';
const INTENT = 'pol_intent_preservation';

/** The ninth run's shape, smaller, as the stage's route test builds it: Verification needs Build's work and declares the two policies that reject it. */
const TYPES: readonly FixtureType[] = [
	{ name: 'Product', isRoot: true, children: ['Specification', 'Build', 'Verification', 'Docs'], inputs: ['originating-intent'] },
	{ name: 'Specification', inputs: ['originating-intent'], outputs: ['specification'], model: true },
	{ name: 'Build', children: ['Source', 'Tests', 'Lint'], outputs: ['build'], model: true },
	{ name: 'Source', inputs: ['specification'], outputs: ['source'], model: true },
	{ name: 'Tests', inputs: ['source'], outputs: ['tests'], model: true },
	{ name: 'Lint', inputs: ['specification'], outputs: ['lint'], model: true },
	{ name: 'Verification', inputs: ['build'], outputs: ['verdict'], model: true, policies: [COVERAGE, INTENT], kind: 'REQUIREMENT_DEFINITION' },
	{ name: 'Docs', inputs: ['specification'], outputs: ['docs'], model: true }
];

/** Both declared reviews of Verification rejecting it: each its first criterion NOT_MET and a BLOCKING finding open. */
function rejectingAnswers(): void {
	const cov = policyOf(COVERAGE).criteria.map((c) => c.id);
	const intent = policyOf(INTENT).criteria.map((c) => c.id);
	seam.answer = (policyId) =>
		policyId === COVERAGE
			? answerOf(COVERAGE, { 0: ['NOT_MET', 'The standard-input mode exits 1: the reader Source wrote cannot read a pipe.'] }, cov[0])
			: answerOf(INTENT, { 0: ['NOT_MET', 'A documented usage does not work.'] }, intent[0]);
}

/** Record Assurance on Verification, its declared reviews answering as `seam.answer` does; then every review clean again. */
async function signOff(u: Fixture, pwuId: string, rejecting: boolean): Promise<void> {
	if (rejecting) rejectingAnswers();
	const signed = await press(u, 'recordAssurance', { pwuId });
	seam.answer = (policyId) => answerOf(policyId);
	if (rejecting)
		expect(signed.error ?? '', 'arrangement: the declared reviews rejected Verification').toContain(
			"Assurance recorded, and the declared review did not conclude in this PWU's favour"
		);
	else expect(signed.error, 'arrangement: the declared reviews accepted Verification').toBeUndefined();
}

/** Every unit but the root accepted, then Verification run and REJECTED at its sign-off by both its declared reviews. */
async function verificationRejected() {
	const u = await instantiated(TYPES);
	for (const title of ['Specification', 'Source', 'Tests', 'Lint', 'Build', 'Docs']) await accept(u, title);
	const verification = u.unitOf('Verification').id;
	expect((await press(u, 'beginExecute', { pwuId: verification })).error, 'arrangement: Verification ran').toBeUndefined();
	await signOff(u, verification, true);
	expect(axesOf(verification), 'arrangement: Verification rejected at its sign-off').toEqual(['UNDER_ASSURANCE', 'SUCCEEDED', 'REJECTED']);
	return { u, ids: { verification, source: u.unitOf('Source').id }, first: verdictsOf(verification, [COVERAGE, INTENT]) };
}

/** The person's words for D71's re-run, as the ninth run's operator typed a rationale. */
const RERUN_WORDS = 'The verification’s reviews found the standard-input mode fails; re-run its work with their findings.';

/** D71's re-run in place pressed on Verification before any stage, as the ninth run's page pressed it. */
async function rerunBeforeTheStage(r: Awaited<ReturnType<typeof verificationRejected>>): Promise<void> {
	seam.rerunBeforeTheStage = true;
	try {
		expect((await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: RERUN_WORDS })).error, 'arrangement: D71’s re-run in place').toBeUndefined();
	} finally {
		seam.rerunBeforeTheStage = false;
	}
}

/**
 * ⭐ D84 — THE NINTH RUN'S CASE: Verification rejected at its sign-off by both its declared reviews, re-run in place by D71 before any stage, and rejected
 * again at its second sign-off — no stage record for the Undertaking. `second` false accepts it at the second sign-off instead.
 */
async function ninthRunCase(o: { readonly second?: boolean } = {}) {
	const r = await verificationRejected();
	await rerunBeforeTheStage(r);
	await signOff(r.u, r.ids.verification, o.second !== false);
	return { ...r, second: verdictsOf(r.ids.verification, [COVERAGE, INTENT]) };
}

/** The page's batch, as a direct call of the stage is handed it: one atomic dispatch, its refusal said. */
const runStepsHere = (steps: readonly (readonly [string, string, string, Record<string, unknown>])[]): string | null => {
	const batch = dispatchBatch(steps.map(([commandType, targetAggregateType, targetAggregateId, payload]) => ({ commandType, targetAggregateType, targetAggregateId, payload })));
	return batch.ok ? null : String(batch.results[batch.failedIndex ?? 0]?.error?.message ?? 'REJECTED');
};

const NOW = '2026-11-21T12:00:00.000Z';
const VERSION = 'devin 3000.11.234 (92c83011d113)';
const TMP = mkdtempSync(join(tmpdir(), 'jpwb-d84-driver-'));
afterAll(() => rmSync(TMP, { recursive: true, force: true }));
const fresh = (name: string): string => mkdtempSync(join(TMP, `${name}-`));

/** Every file under `root`, by its `/`-separated path, with its bytes: this test's own reading, never the driver's. */
function tree(root: string): Map<string, Buffer> {
	const out = new Map<string, Buffer>();
	const walk = (dir: string): void => {
		for (const name of readdirSync(dir)) {
			const at = join(dir, name);
			if (lstatSync(at).isDirectory()) walk(at);
			else out.set(relative(root, at).split(sep).join('/'), readFileSync(at));
		}
	};
	if (existsSync(root)) walk(root);
	return out;
}
const sha256 = (bytes: string | Buffer): string => createHash('sha256').update(bytes).digest('hex');
/** A manifest as D84 writes one, restated: each file's path, bytes and sha256, in code-unit order, and the sha256 of those entries' JSON. */
function manifestOfTree(files: ReadonlyMap<string, Buffer>): Manifest {
	const entries = [...files.entries()]
		.map(([path, bytes]) => ({ path, kind: 'file' as const, bytes: bytes.length, sha256: sha256(bytes) }))
		.sort((a, b) => Number(a.path > b.path) - Number(a.path < b.path));
	return { entries, sha256: sha256(JSON.stringify(entries)) };
}
/** `files` under `prefix`, the prefix taken off. */
const under = (files: ReadonlyMap<string, Buffer>, prefix: string): Map<string, Buffer> =>
	new Map([...files.entries()].filter(([p]) => p.startsWith(prefix)).map(([p, b]) => [p.slice(prefix.length), b]));
/** Two file sets, as hex per path, for one comparison whose difference names the path. */
const hexOf = (files: ReadonlyMap<string, Buffer>): Record<string, string> => Object.fromEntries([...files.entries()].map(([p, b]) => [p, b.toString('hex')]));
/** `args` with each folder's path held, longest first. */
const held = (args: readonly string[], paths: readonly (readonly [string, string])[]): string[] =>
	args.map((a) => [...paths].sort((x, y) => y[0].length - x[0].length).reduce((s, [path, hold]) => s.split(path).join(hold), a));
const flagOf = (args: readonly string[], flag: string): string => args[args.indexOf(flag) + 1] ?? '';

/** The writer's prompt's opening (`narrativeChapterPrompt`), restated. */
const WRITER_PROMPT = 'You are writing chapter';
/** The narrative writer, answering the chapter's form: one statement per record it was given, citing it. */
const chapterAnswering = (prompt: string): string => {
	const ids = [...prompt.matchAll(/^- \[([^\]]+)\] /gm)].map((m) => m[1]!);
	return JSON.stringify({
		chapter: 1,
		covers: ids,
		statements: ids.map((id) => ({ text: `The record ${id} stands as it was given.`, cites: [id] })),
		openItems: [],
		knownOmissions: [],
		previousChapter: null
	});
};
const diagnosisNaming = (unitId: string): string =>
	JSON.stringify({
		hypotheses: [
			{
				candidate: unitId,
				statement: 'Source’s reader treats a pipe as a file.',
				evidence: ['src/reader.ts'],
				checks: [{ command: ['node', 'bin/wf.js', '-'], why: 'reads a pipe', ifHeld: 'exit 1', showed: 'exit 1' }]
			}
		],
		named: unitId,
		confidence: 'fairly sure',
		guidance: 'Build the reader in parts and check each against a pipe before the whole.'
	});
const STEP_BACK = JSON.stringify({
	questions: [{ reconsider: 'the reader', question: 'What does the reader assume about its input that a pipe does not give?' }],
	facts: [{ fact: 'The reader calls fstat before it reads.', source: 'src/reader.ts' }]
});
/**
 * The Historian's answer, recording a recurrence of the round's failure: its RESHAPE recommended (the stage's route test's). ⭐ L17b7c (D101) — and,
 * where a case names them, more earlier records its recurrence cites after the round's verdict (`more`), so it names more units than the rejected one.
 */
const recurringHistorian = (roundId: string, ...more: readonly string[]): string =>
	JSON.stringify({
		findings: ['HC-01', 'HC-02', 'HC-03', 'HC-04', 'HC-05'].map((id) => ({
			criterionId: id,
			failed: id === 'HC-02',
			statement: id === 'HC-02' ? 'The standard-input failure of the round before comes back.' : 'met'
		})),
		recommendation: 'REJECTED',
		residualUncertainty: [],
		// ⭐ L17b7c — ~~`earlierRecords: [roundId]`~~ alone: and `more`, none where a case names none.
		recurrence: { recurs: true, statement: 'The standard-input failure of the round comes back.', earlierRecords: [roundId, ...more] },
		recommendedControlAction: { action: 'RESHAPE_PWU', reason: 'Build the reader in parts, each checked against a pipe.' }
	});
/** ⭐ L17b7c (D101) — the Historian's answer recording no recurrence: every criterion met, nothing recommended. */
const quietHistorian = (): string =>
	JSON.stringify({
		findings: ['HC-01', 'HC-02', 'HC-03', 'HC-04', 'HC-05'].map((id) => ({ criterionId: id, failed: false, statement: 'met' })),
		recommendation: 'SATISFIED',
		residualUncertainty: [],
		recurrence: null,
		recommendedControlAction: null
	});
/** ⭐ D84 — the mark the fake Pi puts in its full request, the composite it assembles at its send: nowhere else in this file's answers. */
const REQUEST_MARK = 'D84-FIXTURE-COMPOSITE: the system prompt, tools and history Pi assembles at its send';

/**
 * The stage's deps over the route's store, on Pi's selection (the stage's route test's `onPi`): the shared workspace a FILESYSTEM one in a temporary
 * folder, holding the reader the case's Source wrote; a sessions root beside it; `o`, the seams a case hands in.
 */
function driverDeps(o: Partial<AssuranceStageDeps> = {}): { readonly deps: AssuranceStageDeps; readonly shared: string } {
	const root = fresh('case');
	const dir = join(root, 'demo.sqlite.workspaces', 'und-0123456789abcdef');
	mkdirSync(join(dir, 'src'), { recursive: true });
	writeFileSync(join(dir, 'src', 'reader.ts'), 'export const read = () => "";\n');
	const shared = createFilesystemWorkspace({ ownerKind: 'UNDERTAKING', ownerId: 'und', purgeability: 'RETAINED_BY_PARTICIPATION', directoryPath: dir });
	const deps: AssuranceStageDeps = {
		engine: getEngine(),
		store: getArtifactStore(),
		tenantPrefix: 'tnt-local',
		newId: mintUiId,
		now: () => NOW,
		runSteps: runStepsHere,
		dispatchExchange: (payload: RecordModelExchangePayload, aggregateId: string) => dispatch('RecordModelExchange', 'MODEL_EXCHANGE', aggregateId, payload),
		testMode: true,
		executor: { kind: 'PI', modelId: 'faux/model' } as unknown as AssuranceStageDeps['executor'],
		sandboxOf: () => ({ workspace: shared }) as never,
		sessionsRoot: join(root, 'demo.sqlite.sessions'),
		...o
	};
	return { deps, shared: dir };
}

/**
 * What one devin call was sent, read by this test: its program's argv (folders held), its folder's files, ~~and its user configuration~~ ⭐ and whether
 * it is the Historian's call (L17b4, design D93: the Historian is given no user configuration, REG-D-197).
 */
interface DevinSent {
	readonly argv: { readonly program: string; readonly args: readonly string[]; readonly timeout: number; readonly maxBuffer: number; readonly windowsHide: boolean };
	readonly folder: Map<string, Buffer>;
	// ⭐ L17b4 (D93) — ~~`readonly userConfig?: Buffer;`~~
	readonly historian: boolean;
	/** ⭐ L17b6 (D94) — the Historian's launch, as `launch.json` shows it, where the call is the Historian's. */
	readonly launch?: unknown;
}
/**
 * What devin is sent at a call: the writer's, its folder held; the Historian's, its host and its folder held ~~, and its user configuration~~.
 * ⭐ L17b4 (design D93) — the Historian's call is told by its export, which D93 keeps outside its folder, in `<folder>.host`; the writer's export is in
 * the writer's own folder. ⛔ It was told by `--config`, which the Historian is no longer launched with.
 */
function devinSent(file: string, args: readonly string[], options: { readonly cwd: string; readonly timeout: number; readonly maxBuffer: number; readonly windowsHide: boolean }): DevinSent {
	// ⭐ L17b4 (D93) — ~~`const historian = args.includes('--config');`~~
	const historian = dirname(flagOf(args, '--export')) === `${options.cwd}.host`;
	const folder = options.cwd;
	const paths: (readonly [string, string])[] = historian ? [[`${folder}.host`, '<host>'], [folder, '<folder>']] : [[folder, '<folder>']];
	return {
		argv: { program: file, args: held(args, paths), timeout: options.timeout, maxBuffer: options.maxBuffer, windowsHide: options.windowsHide },
		folder: tree(folder),
		// ⭐ L17b4 (D93) — ~~`...(historian ? { userConfig: readFileSync(flagOf(args, '--config')) } : {})`~~
		historian
	};
}
/**
 * ⭐ L17b6 (D94; the lead's §39, Q6) — what the Historian's call sends, read by this test (`sentByHistorian`): its folder's files, and its launch as `launch.json` shows it —
 * the folder held as `<folder>`, the prompt held as `<folder>/prompt.txt` where it is that file's text — restated here, never the driver's.
 */
function sentByHistorian(launch: HistorianLaunch): DevinSent {
	const folder = launch.cwd;
	const files = tree(folder);
	const prompt = files.get('prompt.txt')?.toString('utf8');
	const held = (v: unknown): unknown => {
		if (typeof v === 'string') return v === prompt ? '<folder>/prompt.txt' : v.split(folder).join('<folder>');
		if (Array.isArray(v)) return v.map(held);
		if (typeof v === 'object' && v !== null) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, held(x)]));
		return v;
	};
	return {
		argv: { program: launch.file, args: launch.args.map((a) => a.split(folder).join('<folder>')), timeout: launch.boundMs, maxBuffer: 0, windowsHide: launch.windowsHide },
		folder: files,
		historian: true,
		launch: { program: launch.file, args: launch.args.map((a) => a.split(folder).join('<folder>')), cwd: '<folder>', windowsHide: launch.windowsHide, boundMs: launch.boundMs, messages: launch.messages.map((m) => ({ method: m.method, params: held(m.params) })), permissionRule: launch.permissionRule }
	};
}
/** What Pi is sent at a turn, read by this test: the copy it is opened in, the turn's text, its model and its session's place. */
interface PiSent {
	readonly copy: Map<string, Buffer>;
	readonly text: string;
	readonly modelId: string;
	readonly place: string;
}

/** A scripted Pi session answering the Hypothesizer `diagnosis` and the Unsticking Agent `STEP_BACK`, each turn kept as `seen` reads it. */
function scriptedPi(diagnosis: string, seen: PiSent[], requests: string[]): D84Transports['openPi'] {
	return async (context: ProducerSessionContext, modelId: string, place: ExecutorSessionPlace): Promise<ProducerSession> => ({
		retainsHistory: true,
		mintedToolNames: [],
		turn: async (text: string) => {
			seen.push({ copy: tree(context.workspace.directoryPath ?? ''), text, modelId, place: place.kind });
			const answer = text.includes('You are the Hypothesizer') ? diagnosis : STEP_BACK;
			const materializedInput = JSON.stringify({ system: REQUEST_MARK, tools: ['write_file', 'run_command'], messages: [{ role: 'user', content: text }] });
			requests.push(materializedInput);
			return {
				answer: { arrived: true as const, text: answer },
				rawOutput: answer,
				producer: { agentId: 'assurance-stage.hypothesizer', modelId, providerId: 'faux' },
				identityEvidence: 'PROVIDER_REPORTED' as const,
				observedToolCalls: { canObserve: false as const, reason: 'a scripted fixture observes no tool calls' },
				materializedInput
			};
		},
		lastTurnObservation: () => ({ canObserve: false, reason: 'a scripted fixture observes no tool calls' }),
		processRuns: () => createProcessRunObserver().observed(),
		dispose: () => undefined
	});
}

/** ⭐ D84 — the driver's programs, faked: devin answering the writer's chapter and the Historian's `historian`; Pi, `diagnosis`; each call kept. */
function fakeTransports(o: { readonly historian: () => string; readonly diagnosis: string }) {
	// ⭐ r2 (`D84R-B01`) — and each opening of Pi counted (`opens`), apart from its turns (`pi`): a session opened and never turned is seen.
	const sent = { writer: [] as DevinSent[], historian: [] as DevinSent[], pi: [] as PiSent[], requests: [] as string[], versions: 0, opens: 0 };
	const devinExec: DevinExec = async (file, args, options) => {
		const call = devinSent(file, args, options);
		// ⭐ L17b4 (design D93) — ~~`const historian = call.userConfig !== undefined;`~~: the Historian's call told by its export's folder (`devinSent`).
		const historian = call.historian;
		(historian ? sent.historian : sent.writer).push(call);
		if (historian) {
			writeFileSync(flagOf(args, '--export'), JSON.stringify({ schema_version: 'ATIF-v1.7', steps: [] }));
			return { stdout: o.historian() };
		}
		writeFileSync(flagOf(args, '--export'), JSON.stringify({ steps: [{ extra: { generation_model: 'fixture-assurance-model' } }] }));
		return { stdout: chapterAnswering(readFileSync(flagOf(args, '--prompt-file'), 'utf8')) };
	};
	const transports: D84Transports = {
		devinExec,
		openPi: async (context, modelId, place) => {
			sent.opens += 1;
			return scriptedPi(o.diagnosis, sent.pi, sent.requests)(context, modelId, place);
		},
		devinVersion: async () => {
			sent.versions += 1;
			return VERSION;
		},
		// ⭐ L17b6 (D94) — the Historian's devin, over its ACP server: the call kept as this test reads it (`sentByHistorian`), and the case's
		// Historian its last message.
		historianSpawn: (launch: HistorianLaunch) => {
			sent.historian.push(sentByHistorian(launch));
			return fakeAcp({ turn: [{ message: o.historian() }, { end: 'end_turn' }] }).spawn(launch);
		}
	};
	return { sent, transports, calls: () => sent.writer.length + sent.historian.length + sent.pi.length };
}

/**
 * ⭐ D84 — A MEASUREMENT FOLDER FOR THE ROUTE'S CASE, as the begin and copy steps leave one, its record naming the unit — save that the route's engine is
 * in memory: the copy's record store is a stand-in its read-only reading counts (no event, no outbox), and the deps the steps open are the route's.
 */
function measurementFolderFor(unitId: string): string {
	const folder = fresh('m');
	writeOnce(join(folder, D84_LAYOUT.state), { begunAt: NOW, checkoutHead: 'fixture', source: 'the route’s engine', unitId, earlierFolders: [] });
	mkdirSync(join(folder, D84_LAYOUT.copy));
	const db = new DatabaseSync(copyStoreOf(folder));
	db.exec('CREATE TABLE domain_events (id TEXT); CREATE TABLE outbox_messages (status TEXT);');
	db.close();
	writeOnce(join(folder, D84_LAYOUT.copyManifest), { source: 'the route’s engine', unitId, undertakingId: '', files: [], checks: [] });
	return folder;
}
/** The launcher's environment for one step over `folder`, as the server is launched over the copy. */
const stepEnv = (folder: string, step: string, more: Readonly<Record<string, string>> = {}): Record<string, string> => ({
	RPH_DEMO_MODE: 'server',
	JPWB_DEMO_DB: copyStoreOf(folder),
	JPWB_D84_FOLDER: folder,
	JPWB_D84_STEP: step,
	...more
});
/** The step host over the route's deps and the fake programs. */
const hostOver = (deps: AssuranceStageDeps, transports: D84Transports): StepHost => ({
	deps: () => deps,
	transports,
	probeExec: async () => {
		throw new Error('arrangement: this file runs no probe');
	},
	childrenOf: async () => [],
	folderHost: nodeMeasurementHost(),
	now: () => NOW,
	checkoutHead: () => 'fixture'
});
/** One step of the measurement over `folder`, as the launcher runs it. */
const stepper = (folder: string, host: StepHost) => (step: string, more: Readonly<Record<string, string>> = {}) => runD84Step(stepEnv(folder, step, more), host);
/** A role's shown manifest. */
const shownOf = (folder: string, role: D84Role): Manifest => readJson<Manifest>(join(roleFolderOf(folder, role), D84_LAYOUT.manifest))!;
/** A role prepared, approved by its shown manifest's sha256, and called with the flag set, each step held. */
async function prepareApproveCall(step: ReturnType<typeof stepper>, folder: string, role: D84Role): Promise<void> {
	const shown = await step('prepare', { JPWB_D84_ROLE: role });
	expect(shown.ok, `arrangement: the ${role} is shown — ${shown.said.join('\n')}`).toBe(true);
	await approveCall(step, folder, role);
}
/** A role shown already, approved by its shown manifest's sha256, and called with the flag set, each step held. */
async function approveCall(step: ReturnType<typeof stepper>, folder: string, role: D84Role): Promise<void> {
	const approved = await step('approve', { JPWB_D84_ROLE: role, JPWB_D84_MANIFEST_SHA256: shownOf(folder, role).sha256, JPWB_D84_WORDS: 'Approved as shown.' });
	expect(approved.ok, `arrangement: the ${role} is approved — ${approved.said.join('\n')}`).toBe(true);
	const called = await step('call', { JPWB_D84_ROLE: role, JPWB_D84_PAID: '1' });
	expect(called.ok, `arrangement: the ${role} is called — ${called.said.join('\n')}`).toBe(true);
}
/** Every file under the measurement folder whose bytes hold `mark`, by its path. */
const holding = (folder: string, mark: string): string[] =>
	[...tree(folder).entries()].filter(([, bytes]) => bytes.includes(mark)).map(([path]) => path);

beforeEach(() => {
	resetEngine('reference');
	seam.review = undefined;
	seam.workspaces.clear();
	seam.opens = 0;
	seam.rerunBeforeTheStage = false;
	seam.passedPrograms = 0;
	seam.answer = (policyId) => answerOf(policyId);
	vi.stubEnv('PATH', noProgramsDirectory());
	for (const v of LIVE_BACKEND_VARIABLES) vi.stubEnv(v, undefined);
	vi.stubEnv('JPWB_ASSURANCE_TOOL', 'devin');
	vi.stubEnv('JPWB_ASSURANCE_MODEL', 'fixture-assurance-model');
	vi.stubEnv('JPWB_HISTORIAN_CALL_MS', '600000');
});
afterEach(() => {
	vi.unstubAllEnvs();
});

describe('⭐⭐ D84 (T1) — one definition: what the driver prepares at each role’s seam is what the stage sends there', () => {
	// ⭐ RESTATED (L17b4, design D93; the lead's L4-Q10): ~~'⛔ RED FIRST — at each seam of a press of the stage itself, the driver’s preparation, made
	// at that moment, is the bytes the stage sends: the writer’s folder and argv; the Hypothesizer’s copy, task text and executor; the Historian’s
	// folder, user configuration, argv and devin’s version — each manifest the sha256 of what it shows; ⭑ CONTROL (T9): that press, its Historian
	// recording a recurrence, runs the Unsticking Agent'~~ — the Historian is given no user configuration (REG-D-197), so none is shown.
	// ⭐ RESTATED (L17b6, design D94; the lead's §39, Q6): ~~'⛔ RED FIRST — at each seam of a press of the stage itself, the driver’s preparation, made
	// at that moment, is the bytes the stage sends: the writer’s folder and argv; the Hypothesizer’s copy, task text and executor; the Historian’s
	// folder, argv and devin’s version, and no user configuration — each manifest the sha256 of what it shows; ⭑ CONTROL (T9): that press, its
	// Historian recording a recurrence, runs the Unsticking Agent'~~ — the Historian runs `devin acp` now, and is shown by its launch in its ACP form.
	it('⛔ RED FIRST — at each seam of a press of the stage itself, the driver’s preparation, made at that moment, is the bytes the stage sends: the writer’s folder and argv; the Hypothesizer’s copy, task text and executor; the Historian’s folder, its launch in its ACP form and devin’s version, and no user configuration — each manifest the sha256 of what it shows; ⭑ CONTROL (T9): that press, its Historian recording a recurrence, runs the Unsticking Agent', async () => {
		const c = await ninthRunCase();
		const offer = assuranceStageOffer(getEngine(), c.ids.verification);
		if ('refusedBecause' in offer) throw new Error(`arrangement: the stage is offered — ${offer.refusedBecause}`);
		const at = { unitId: c.ids.verification, roundId: offer.roundId };
		const version = async () => VERSION;
		const seen: Partial<Record<D84Role, { readonly prepared: Awaited<ReturnType<typeof prepareRoleInto>>; readonly shown: Map<string, Buffer>; readonly sent: unknown }>> = {};
		const pis: PiSent[] = [];
		const requests: string[] = [];
		// ⭑ The driver's preparation, at the moment a seam is reached, over the very deps the stage is pressed with (`deps`, below: each seam runs only
		// once the press has begun).
		const preparedAt = async (role: D84Role) => {
			const into = fresh(`t1-${role}`);
			return { prepared: await prepareRoleInto(role, deps, at, into, version), shown: tree(into) };
		};
		const pi = scriptedPi(diagnosisNaming(c.ids.source), pis, requests);
		// ⭐ L17b6 (D94) — ~~`const historianExec: HistorianExec = async (file, args, options) => { const sent = devinSent(file, args, options); …
		// writeFileSync(flagOf(args, '--export'), …); return { stdout: recurringHistorian(at.roundId) }; };`~~: the Historian's spawn, its launch read
		// by this test, the driver's preparation made at that moment; devin's ACP server, the fake, answering it.
		let historianShownAt: Promise<void> | undefined;
		const historianSpawn: HistorianSpawn = (launch) => {
			const sent = sentByHistorian(launch);
			historianShownAt = preparedAt('historian').then((p) => {
				seen.historian = { ...p, sent };
			});
			return fakeAcp({ turn: [{ message: recurringHistorian(at.roundId) }, { end: 'end_turn' }] }).spawn(launch);
		};
		const deps: AssuranceStageDeps = driverDeps({
			writerPrint: (prompt: string) =>
				devinPrint(prompt, async (file, args, options) => {
					const sent = devinSent(file, args, options);
					seen.writer = { ...(await preparedAt('writer')), sent };
					writeFileSync(flagOf(args, '--export'), JSON.stringify({ steps: [{ extra: { generation_model: 'fixture-assurance-model' } }] }));
					return { stdout: chapterAnswering(readFileSync(flagOf(args, '--prompt-file'), 'utf8')) };
				}),
			openPi: async (context, modelId, place) => {
				const session = await pi(context, modelId, place);
				return {
					...session,
					turn: async (text: string) => {
						if (text.includes('You are the Hypothesizer'))
							seen.hypothesizer = {
								...(await preparedAt('hypothesizer')),
								sent: { copy: tree(context.workspace.directoryPath ?? ''), text, modelId, place: place.kind }
							};
						return session.turn(text);
					}
				};
			},
			// ⭐ L17b6 — ~~`historianExec,`~~
			historianSpawn,
			historianVersionOf: version
		}).deps;

		const done = await runAssuranceStage(c.ids.verification, deps);
		// ⭐ L17b6 — the showing made at the Historian's spawn, which a spawn cannot wait for, done.
		await historianShownAt;

		expect.soft('parts' in done && done.parts.map((p) => [p.part, p.status]), '⭑ CONTROL (T9): the stage’s own press did not run its parts, the Unsticking Agent brought by the Historian’s recurrence last').toEqual([
			[STAGE_PART.CHAPTER, 'recorded'],
			[STAGE_PART.DIAGNOSIS, 'recorded'],
			[STAGE_PART.HISTORIAN, 'recorded'],
			[STAGE_PART.STEP_BACK, 'recorded']
		]);
		// ── The writer: the folder devin starts in, every file byte for byte, and its program's argv; the manifest, what was shown.
		const writer = seen.writer;
		expect(writer, 'the stage never reached the writer’s seam').toBeDefined();
		if (writer === undefined || 'refusedBecause' in writer.prepared) throw new Error(`the driver could not prepare the writer: ${JSON.stringify(writer?.prepared)}`);
		const writerSent = writer.sent as DevinSent;
		expect(hexOf(new Map([...writer.shown].filter(([p]) => p !== 'argv.json'))), 'the writer’s shown folder is not, byte for byte, the folder the stage’s devin starts in').toEqual(hexOf(writerSent.folder));
		expect(JSON.parse(writer.shown.get('argv.json')?.toString('utf8') ?? 'null'), 'the writer’s shown argv is not the stage’s').toEqual(writerSent.argv);
		expect(writer.prepared.manifest, 'the writer’s manifest is not the sha256 of what it shows').toEqual(manifestOfTree(writer.shown));
		// ── The Hypothesizer: its copy byte for byte, its task text, its model and its session's place.
		const hypothesizer = seen.hypothesizer;
		expect(hypothesizer, 'the stage never reached the Hypothesizer’s turn').toBeDefined();
		if (hypothesizer === undefined || 'refusedBecause' in hypothesizer.prepared) throw new Error(`the driver could not prepare the Hypothesizer: ${JSON.stringify(hypothesizer?.prepared)}`);
		const piSent = hypothesizer.sent as PiSent;
		expect(hexOf(under(hypothesizer.shown, 'copy/')), 'the Hypothesizer’s shown copy is not, byte for byte, the copy the stage opens Pi in').toEqual(hexOf(piSent.copy));
		expect([...piSent.copy.keys()].filter((p) => p.startsWith('.jpwb/record/')).length, 'arrangement: the copy holds the recorded conversations it is given').toBeGreaterThan(0);
		expect(hypothesizer.shown.get('task.txt')?.toString('utf8'), 'the Hypothesizer’s shown task text is not the turn the stage sends').toBe(piSent.text);
		const executor = JSON.parse(hypothesizer.shown.get('executor.json')?.toString('utf8') ?? '{}') as { modelId?: unknown; session?: unknown };
		expect([executor.modelId, String(executor.session).includes('durable')], 'the Hypothesizer’s shown executor is not the model and the place the stage opens Pi with').toEqual([
			piSent.modelId,
			piSent.place === 'DURABLE'
		]);
		expect([...hypothesizer.shown.keys()].filter((p) => !p.startsWith('copy/')).sort(), 'the Hypothesizer is shown more, or less, than its copy, its task text and its executor').toEqual([
			'executor.json',
			'task.txt'
		]);
		expect(hypothesizer.prepared.manifest, 'the Hypothesizer’s manifest is not the sha256 of what it shows').toEqual(manifestOfTree(hypothesizer.shown));
		// ── The Historian: its folder byte for byte, ~~its user configuration,~~ its argv and the version devin reported. ⭐ L17b4 (design D93; `REG-D-197`;
		// `L4C-B03`): no user configuration is passed, so none is shown.
		const historian = seen.historian;
		expect(historian, 'the stage never reached the Historian’s seam').toBeDefined();
		if (historian === undefined || 'refusedBecause' in historian.prepared) throw new Error(`the driver could not prepare the Historian: ${JSON.stringify(historian?.prepared)}`);
		const historianSent = historian.sent as DevinSent;
		expect(hexOf(under(historian.shown, 'folder/')), 'the Historian’s shown folder is not, byte for byte, the folder the stage’s devin starts in').toEqual(hexOf(historianSent.folder));
		// ⭐ RESTATED (L17b4, design D93; REG-D-197): ~~`expect(historian.shown.get('host/config.json')?.toString('hex'), 'the Historian’s shown user
		// configuration is not the one the stage’s devin is given').toBe(historianSent.userConfig?.toString('hex'));`~~ — it is given none, and none is shown.
		expect.soft(historian.shown.has('host/config.json'), 'the Historian is shown a user configuration').toBe(false);
		expect.soft(historianSent.argv.args, 'the stage’s devin is named a --config file').not.toContain('--config');
		// ⭐ L17b6 (D94; §39, Q6) — ~~`expect(JSON.parse(historian.shown.get('argv.json')?.toString('utf8') ?? 'null'), 'the Historian’s shown argv is not the
		// stage’s').toEqual(historianSent.argv);`~~: its launch in its ACP form, and no argv.json.
		expect(JSON.parse(historian.shown.get('launch.json')?.toString('utf8') ?? 'null'), 'the Historian’s shown launch is not the stage’s').toEqual(historianSent.launch);
		expect.soft(historian.shown.has('argv.json'), 'the Historian is shown an argv').toBe(false);
		// ⭐ RESTATED (L17b4 round 4, the lead's §18 on `l17b4-facts.md`; `L4D-01`): ~~`expect(historian.shown.get('devin-version.txt')?.toString('utf8'), 'the
		// Historian’s shown version is not the one devin reported').toBe(VERSION);`~~ — devin's version reply is shown by its parts alone, never its words.
		expect(historian.shown.get('devin-version.txt')?.toString('utf8'), 'the Historian’s shown version is not the one devin reported, by its parts alone').toBe(
			'devin --version, by its parts alone (REG-F-685): version 3000.11.234; build 92c83011d113; 32 characters\n'
		);
		expect(historian.prepared.manifest, 'the Historian’s manifest is not the sha256 of what it shows').toEqual(manifestOfTree(historian.shown));
	});
});

describe('⭐⭐ D84 (T2, T13, T9, T10) — the driver’s steps over the ninth run’s case: each role shown, approved and called, the next given the earlier’s answer, then the stop', () => {
	it('⛔ RED FIRST — T2: each call sends, at its seam, the bytes its role showed; T13: the Hypothesizer is shown the writer’s recorded chapter, the Historian the Hypothesizer’s diagnosis, and neither is shown before the role before it is called', async () => {
		const c = await ninthRunCase();
		const { deps } = driverDeps();
		const folder = measurementFolderFor(c.ids.verification);
		const fake = fakeTransports({ historian: () => recurringHistorian(String(readJson<{ reading: { roundId: string } }>(join(folder, D84_LAYOUT.case))?.reading.roundId)), diagnosis: diagnosisNaming(c.ids.source) });
		const step = stepper(folder, hostOver(deps, fake.transports));
		const said = await step('case');
		expect(said.ok, `arrangement: the case holds — ${said.said.join('\n')}`).toBe(true);
		expect(said.said[0], 'the unit is not said, by its id, title and kind, before the case check').toBe(`the unit named: ${c.ids.verification}, "Verification", of kind REQUIREMENT_DEFINITION`);
		expect((await step('policy')).ok, 'arrangement: the policy step').toBe(true);

		// ── T13 — no role is shown before the role before it is called.
		const early = await step('prepare', { JPWB_D84_ROLE: 'hypothesizer' });
		expect([early.ok, early.said.join('\n')], 'the Hypothesizer was shown before the writer was called').toEqual([
			false,
			"the writer has not been called: each role is given the earlier roles' real answers, so the hypothesizer waits for it (REG-D-189 (1))"
		]);
		expect(existsSync(roleFolderOf(folder, 'hypothesizer')), 'a refused showing wrote something').toBe(false);

		await prepareApproveCall(step, folder, 'writer');
		const writerShown = tree(join(roleFolderOf(folder, 'writer'), D84_LAYOUT.shown));
		expect(fake.sent.writer.length, 'the writer’s devin was not called once').toBe(1);
		expect(hexOf(new Map([...writerShown].filter(([p]) => p !== 'argv.json'))), 'T2: the writer’s call did not send the folder it showed').toEqual(hexOf(fake.sent.writer[0]!.folder));
		expect(JSON.parse(writerShown.get('argv.json')!.toString('utf8')), 'T2: the writer’s call did not send the argv it showed').toEqual(fake.sent.writer[0]!.argv);

		await prepareApproveCall(step, folder, 'hypothesizer');
		const hypothesizerShown = tree(join(roleFolderOf(folder, 'hypothesizer'), D84_LAYOUT.shown));
		expect(fake.sent.pi.length, 'the Hypothesizer’s Pi was not turned once').toBe(1);
		expect(fake.sent.opens, '⭑ CONTROL (r2, `D84R-B01`): the approved Hypothesizer’s call did not open Pi once').toBe(1);
		expect(hexOf(under(hypothesizerShown, 'copy/')), 'T2: the Hypothesizer was not opened in the copy it showed').toEqual(hexOf(fake.sent.pi[0]!.copy));
		expect(hypothesizerShown.get('task.txt')?.toString('utf8'), 'T2: the Hypothesizer was not sent the task text it showed').toBe(fake.sent.pi[0]!.text);
		const chapter = chapterAnswering(readFileSync(join(roleFolderOf(folder, 'writer'), D84_LAYOUT.shown, 'prompt.txt'), 'utf8'));
		const statement = (JSON.parse(chapter) as { statements: { text: string }[] }).statements[0]?.text ?? '(no statement)';
		expect(hypothesizerShown.get('task.txt')?.toString('utf8') ?? '', 'T13: the Hypothesizer was not shown the writer’s recorded chapter').toContain(statement);

		await prepareApproveCall(step, folder, 'historian');
		const historianShown = tree(join(roleFolderOf(folder, 'historian'), D84_LAYOUT.shown));
		expect(fake.sent.historian.length, 'the Historian’s devin was not called once').toBe(1);
		expect(hexOf(under(historianShown, 'folder/')), 'T2: the Historian’s call did not send the folder it showed').toEqual(hexOf(fake.sent.historian[0]!.folder));
		// ⭐ RESTATED (L17b4, design D93; REG-D-197): ~~`expect(historianShown.get('host/config.json')?.toString('hex'), 'T2: the Historian’s call did not send
		// the user configuration it showed').toBe(fake.sent.historian[0]!.userConfig?.toString('hex'));`~~ — none is shown, and none is sent.
		expect.soft(historianShown.has('host/config.json'), 'T2: the Historian is shown a user configuration').toBe(false);
		expect.soft(fake.sent.historian[0]!.argv.args, 'T2: the Historian’s call names a --config file').not.toContain('--config');
		// ⭐ L17b6 (D94; §39, Q6) — ~~`expect(JSON.parse(historianShown.get('argv.json')!.toString('utf8')), 'T2: the Historian’s call did not send the argv it
		// showed').toEqual(fake.sent.historian[0]!.argv);`~~: its launch in its ACP form.
		expect(JSON.parse(historianShown.get('launch.json')?.toString('utf8') ?? 'null'), 'T2: the Historian’s call did not send the launch it showed').toEqual(fake.sent.historian[0]!.launch);
		expect(
			[...historianShown.entries()].some(([p, b]) => p.startsWith('folder/records/') && b.includes('Source’s reader treats a pipe as a file.')),
			'T13: the Historian was not shown the Hypothesizer’s recorded diagnosis'
		).toBe(true);
		for (const role of ['writer', 'hypothesizer', 'historian'] as const) {
			const call = readJson<CallRecord>(join(roleFolderOf(folder, role), D84_LAYOUT.call));
			expect.soft([call?.checkedAtSeam, call?.approvedManifestSha256, call?.outcome?.status], `the ${role}’s call record does not say it was checked at its seam and recorded`).toEqual([
				true,
				shownOf(folder, role).sha256,
				'recorded'
			]);
		}
	});

	// ⭐ RESTATED (L17b7c — design D101; `REG-D-211` (2), (3); the lead's §101 rulings Q4 and Q5; `l17b4-facts.md` §100.5 and §100.6, its T13): D84
	// measures four roles now. The driver stops after the Unsticking Agent's call, whatever its outcome, and not before it; the stop's words are the
	// lead's (Q4); and its modules call the stage's step-back part, through which the fourth role is called, so the census below no longer names it.
	// ~~'⛔ RED FIRST — T9: THE STOP — the Historian recording a recurrence, the driver records no step-back and opens no Unsticking Agent; nothing is
	// shown or called after it; and the driver’s modules name neither the stage’s press nor its re-ask'~~
	it('⛔ RED FIRST — T9: THE STOP (L17b7c, D101) — the Historian recording a recurrence, the driver does not stop there: the Unsticking Agent, its fourth role, is shown, approved and called, and after its call nothing more is shown or called; and the driver’s modules name neither the stage’s press nor its re-ask', async () => {
		const c = await ninthRunCase();
		const { deps } = driverDeps();
		const folder = measurementFolderFor(c.ids.verification);
		const fake = fakeTransports({ historian: () => recurringHistorian(String(readJson<{ reading: { roundId: string } }>(join(folder, D84_LAYOUT.case))?.reading.roundId)), diagnosis: diagnosisNaming(c.ids.source) });
		const step = stepper(folder, hostOver(deps, fake.transports));
		expect((await step('case')).ok && (await step('policy')).ok, 'arrangement: the case and the policy').toBe(true);
		for (const role of ['writer', 'hypothesizer', 'historian'] as const) await prepareApproveCall(step, folder, role);
		const roundId = readJson<{ reading: { roundId: string } }>(join(folder, D84_LAYOUT.case))!.reading.roundId;
		const recurrence = listByType(getEngine(), 'ASSURANCE_OBSERVATION').filter((o) => o.state.findingCode === 'KNOWN_FAILURE_RECURRENCE');
		// ⭐ L17b7c — ~~'arrangement: the Historian’s recurrence is recorded open, as the stage would bring the Unsticking Agent on it'~~
		expect(recurrence.length, 'arrangement: the Historian’s recurrence is recorded open, which brings the Unsticking Agent').toBe(1);
		// ⭐ L17b7c (D101: "the driver's stop moved after it"; Q5) — not before it: the Historian's call writes no stop.
		expect.soft(existsSync(join(folder, D84_STOPPED)), 'the driver stopped after the Historian, before the Unsticking Agent').toBe(false);
		await prepareApproveCall(step, folder, 'unsticking');

		// ⭐ L17b7c — ~~`expect(stageRecordsIn(getEngine()).filter((r) => r.roundId === roundId).map((r) => r.part), 'the driver ran a part after the
		// Historian').toEqual([STAGE_PART.CHAPTER, STAGE_PART.DIAGNOSIS, STAGE_PART.HISTORIAN]);`~~
		expect(stageRecordsIn(getEngine()).filter((r) => r.roundId === roundId).map((r) => r.part), 'the driver ran a part after the Unsticking Agent, or not its step-back').toEqual([
			STAGE_PART.CHAPTER,
			STAGE_PART.DIAGNOSIS,
			STAGE_PART.HISTORIAN,
			STAGE_PART.STEP_BACK
		]);
		// ⭐ L17b7c — ~~`… .length, 'the driver opened the Unsticking Agent').toBe(0);`~~
		expect(listByType(getEngine(), 'MODEL_EXCHANGE').filter((x) => x.state.invokerId === HELPER_INVOKER.unsticking).length, 'the driver did not call the Unsticking Agent once').toBe(1);
		// ⭐ L17b7c — ~~`expect(fake.sent.pi.length, 'Pi was turned after the Hypothesizer').toBe(1);`~~
		expect(fake.sent.pi.length, 'Pi was not turned twice — the Hypothesizer, then the Unsticking Agent — or was turned after it').toBe(2);
		// ⭐ L17b7c (Q4) — ~~`expect(existsSync(join(folder, D84_STOPPED)), 'the driver did not record that it stopped after the Historian').toBe(true);`~~
		expect(readJson<{ readonly why?: unknown }>(join(folder, D84_STOPPED))?.why, 'the driver did not record that it stopped after the Unsticking Agent, in the lead’s words').toBe(
			'D84 measures four roles: the driver stops after the Unsticking Agent (D101)'
		);
		const calls = fake.calls();
		// ⭐ L17b7c (Q4) — ~~`for (const role of ['writer', 'hypothesizer', 'historian'] as const) {`~~ and ~~`….toEqual([false, 'the driver stopped after
		// the Historian: nothing more is called on this copy (D84)']);`~~: the four roles, the stop's words restated, and each refused a showing too.
		for (const role of ['writer', 'hypothesizer', 'historian', 'unsticking'] as const) {
			const again = await step('call', { JPWB_D84_ROLE: role, JPWB_D84_PAID: '1' });
			expect([again.ok, again.said[0]], `the ${role} could be called after the stop`).toEqual([
				false,
				'the driver stopped after the Unsticking Agent: nothing more is called on this copy (D84; D101)'
			]);
			const shown = await step('prepare', { JPWB_D84_ROLE: role });
			expect([shown.ok, shown.said[0]], `the ${role} could be shown after the stop`).toEqual([
				false,
				'the driver stopped after the Unsticking Agent: nothing more is called on this copy (D84; D101)'
			]);
		}
		expect(fake.calls(), 'a program ran after the stop').toBe(calls);
		const sources = readdirSync(new URL('.', import.meta.url))
			.filter((n) => n.endsWith('.ts') && !n.endsWith('.test.ts'))
			.map((n) => [n, readFileSync(new URL(n, import.meta.url), 'utf8')] as const);
		expect(sources.length, 'arrangement: the driver’s modules are read').toBeGreaterThanOrEqual(8);
		// ⭐ L17b7c (D101; §100.5, T13) — ~~`/\b(runAssuranceStage|rerunHistorian|stepBackPart)\b/`~~ and ~~'a driver module names the stage’s press, its
		// re-ask or its step-back'~~: the fourth role is called through the stage's step-back part.
		expect(sources.filter(([, text]) => /\b(runAssuranceStage|rerunHistorian)\b/.test(text)).map(([n]) => n), 'a driver module names the stage’s press or its re-ask').toEqual([]);
	});

	it('⛔ RED FIRST — T10: THE HYPOTHESIZER’S FULL REQUEST — its sha256 recorded from the turn’s result; its bytes in the copy’s content store as the stage stores them; nothing of them shown, or in any record, before the call; and written into after/ only once the call record exists, from the content store, its sha256 the one recorded', async () => {
		const c = await ninthRunCase();
		const { deps } = driverDeps();
		const folder = measurementFolderFor(c.ids.verification);
		const fake = fakeTransports({ historian: () => recurringHistorian('none'), diagnosis: diagnosisNaming(c.ids.source) });
		const step = stepper(folder, hostOver(deps, fake.transports));
		expect((await step('case')).ok && (await step('policy')).ok, 'arrangement: the case and the policy').toBe(true);
		await prepareApproveCall(step, folder, 'writer');
		const roundId = readJson<{ reading: { roundId: string } }>(join(folder, D84_LAYOUT.case))!.reading.roundId;
		const at = { folder, unitId: c.ids.verification, roundId };
		expect((await step('prepare', { JPWB_D84_ROLE: 'hypothesizer' })).ok, 'arrangement: the Hypothesizer shown').toBe(true);
		expect(
			(await step('approve', { JPWB_D84_ROLE: 'hypothesizer', JPWB_D84_MANIFEST_SHA256: shownOf(folder, 'hypothesizer').sha256, JPWB_D84_WORDS: 'Approved as shown.' })).ok,
			'arrangement: the Hypothesizer approved'
		).toBe(true);
		// ⭐ L17b7c round 3 (the lead's §106 answer 5) — ~~`const before = await writeHypothesizerRequest(deps, at);`~~: the one writer, naming the role, here
		// and twice below.
		const before = await writeFullRequest('hypothesizer', deps, at);
		expect(before, 'its request could be written before its call').toEqual({
			refusedBecause: 'the Hypothesizer has not been called (call.json): its full request is read after its call, never before'
		});

		const called = await callRole('hypothesizer', deps, at, fake.transports, { JPWB_D84_PAID: '1' });

		if ('refusedBecause' in called) throw new Error(`arrangement: the Hypothesizer is called — ${called.refusedBecause}`);
		const request = fake.sent.requests[0] ?? '';
		expect(request, 'arrangement: Pi’s full request carries its mark').toContain(REQUEST_MARK);
		expect(called.called.requestSha256, 'the sha256 of the turn’s full request is not recorded').toBe(sha256(request));
		const exchange = listByType(getEngine(), 'MODEL_EXCHANGE').find((x) => x.state.invokerId === HELPER_INVOKER.hypothesizer && x.state.subjectObjectId === roundId);
		const ref = (exchange?.state.materializedInputRef ?? {}) as { storageKey?: string; status?: string };
		expect([ref.status, await getArtifactStore().get(String(ref.storageKey))], 'its full request is not in the copy’s content store as the stage stores it').toEqual(['STORED', request]);
		expect(holding(folder, REQUEST_MARK), 'its full request was written into the measurement folder by its call, before the call record').toEqual([]);
		expect(existsSync(join(roleFolderOf(folder, 'hypothesizer'), D84_LAYOUT.after)), 'its call wrote after/').toBe(false);

		// ⭐ L17b7c round 3 (§106 answer 5) — ~~`const written = await writeHypothesizerRequest(deps, at);`~~
		const written = await writeFullRequest('hypothesizer', deps, at);

		expect(written, 'its full request was not written after its call, as the content store holds it').toEqual({ written: { sha256: sha256(request), bytes: Buffer.byteLength(request) } });
		expect(holding(folder, REQUEST_MARK), 'its full request is anywhere but after/').toEqual(['roles/2-hypothesizer/after/request.json']);
		expect(readFileSync(join(roleFolderOf(folder, 'hypothesizer'), D84_LAYOUT.after, 'request.json'), 'utf8'), 'after/ does not hold the request byte for byte').toBe(request);

		// ⭑ Held to the sha256 its call recorded: a call record naming another refuses the request, and writes nothing.
		const other = measurementFolderFor(c.ids.verification);
		writeOnce(join(roleFolderOf(other, 'hypothesizer'), D84_LAYOUT.call), { ...called.called, requestSha256: 'f'.repeat(64) });
		// ⭐ L17b7c round 3 (§106 answer 5) — ~~`expect(await writeHypothesizerRequest(deps, { ...at, folder: other }), …)`~~
		expect(await writeFullRequest('hypothesizer', deps, { ...at, folder: other }), 'a request whose sha256 is not the one its call recorded was written').toEqual({
			refusedBecause: `the request the copy holds has sha256 ${sha256(request)}, and the call recorded ${'f'.repeat(64)}: it is not the request sent`
		});
		expect(existsSync(join(roleFolderOf(other, 'hypothesizer'), D84_LAYOUT.after)), 'a refused request wrote after/').toBe(false);
	});
});

describe('⭐⭐ D84 (r2, (7)) — the Hypothesizer’s full request, written into after/ by its call step or by a step of its own', () => {
	it('⛔ RED FIRST — the call step is not ok where the request could not be written into after/, its call record standing; the export step writes it alone, once, and is refused before any call record and where after/ is written already', async () => {
		const c = await ninthRunCase();
		const { deps } = driverDeps();
		// ⭑ The content store, made to answer nothing for a key written while `armed` — the call's own records — as a store that lost them would.
		let armed = false;
		const written = new Set<string>();
		const store = new Proxy(deps.store, {
			get: (target, property) => {
				if (property === 'put')
					return async (...a: Parameters<typeof target.put>) => {
						const ref = await target.put(...a);
						if (armed) written.add(ref.storageKey);
						return ref;
					};
				if (property === 'get') return async (key: string) => (armed && written.has(key) ? undefined : target.get(key));
				const value: unknown = Reflect.get(target, property, target);
				return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
			}
		});
		const lossy: AssuranceStageDeps = { ...deps, store };
		const folder = measurementFolderFor(c.ids.verification);
		const fake = fakeTransports({ historian: () => recurringHistorian('none'), diagnosis: diagnosisNaming(c.ids.source) });
		const step = stepper(folder, hostOver(lossy, fake.transports));
		expect((await step('case')).ok && (await step('policy')).ok, 'arrangement: the case and the policy').toBe(true);
		// ⭑ Another folder of the same case, its case checked before any chapter is recorded (after one, the case check refuses, rightly).
		const other = measurementFolderFor(c.ids.verification);
		const otherStep = stepper(other, hostOver(lossy, fake.transports));
		expect((await otherStep('case')).ok, 'arrangement: another folder’s case').toBe(true);
		await prepareApproveCall(step, folder, 'writer');
		expect((await step('prepare', { JPWB_D84_ROLE: 'hypothesizer' })).ok, 'arrangement: the Hypothesizer shown').toBe(true);
		expect(
			(await step('approve', { JPWB_D84_ROLE: 'hypothesizer', JPWB_D84_MANIFEST_SHA256: shownOf(folder, 'hypothesizer').sha256, JPWB_D84_WORDS: 'Approved as shown.' })).ok,
			'arrangement: the Hypothesizer approved'
		).toBe(true);

		armed = true;
		const called = await step('call', { JPWB_D84_ROLE: 'hypothesizer', JPWB_D84_PAID: '1' });
		armed = false;

		const after = join(roleFolderOf(folder, 'hypothesizer'), D84_LAYOUT.after, 'request.json');
		expect([called.ok, existsSync(join(roleFolderOf(folder, 'hypothesizer'), D84_LAYOUT.call)), existsSync(after)], 'a call step whose request was not written was ok, or its call record did not stand').toEqual([
			false,
			true,
			false
		]);
		expect(called.said.join('\n'), 'the call step does not name why its request was not written').toContain('not in the content store');
		expect(fake.sent.pi.length, 'arrangement: the Hypothesizer was turned once').toBe(1);
		// ⭐ L17b7c (D101; the lead's §101 ruling Q6) — the export step takes the role by JPWB_D84_ROLE, as the other steps do, so its arrangement names
		// the Hypothesizer, here and twice below: ~~`const exported = await step('export');`~~
		const exported = await step('export', { JPWB_D84_ROLE: 'hypothesizer' });
		expect([exported.ok, exported.said[0]?.startsWith('its full request is written into after/: sha256 ')], 'the export step did not write the request').toEqual([true, true]);
		expect(readFileSync(after, 'utf8'), 'the export step did not write the request the call recorded').toBe(fake.sent.requests[0]);
		// ⭑ Settled before it is expected: a step that throws (a second write refused by the file system) still reaches the check, naming it.
		// ⭐ L17b7c (Q6) — ~~`const twice = await step('export').catch(…);`~~
		const twice = await step('export', { JPWB_D84_ROLE: 'hypothesizer' }).catch((e: unknown) => ({ ok: false, said: [`the step threw: ${e instanceof Error ? e.message : String(e)}`] }));
		expect(twice, 'the request was written twice').toEqual({
			ok: false,
			said: ['the Hypothesizer’s full request is written already (after/request.json): it is written once']
		});
		// ⭐ L17b7c (Q6) — ~~`expect(await otherStep('export'), …)`~~
		expect(await otherStep('export', { JPWB_D84_ROLE: 'hypothesizer' }), 'a request was exported before any call').toEqual({
			ok: false,
			said: ['the Hypothesizer has not been called (call.json): its full request is read after its call, never before']
		});
		expect(fake.sent.pi.length, 'the export ran a program').toBe(1);
	});
});

describe('⭐⭐ D84 (T5) — the case check: the ninth run’s shape admitted, every other refused, naming what it found', () => {
	it('⛔ RED FIRST — the ninth run’s case: Verification, rejected at its second sign-off after one re-run in place, its reading recorded', async () => {
		const c = await ninthRunCase();
		const checked = caseCheck(getEngine(), c.ids.verification);
		const decisions = listByType(getEngine(), 'DECISION').filter((d) => d.state.selectedOption === RERUN_REJECTED_WORK);
		expect(checked, 'the ninth run’s case is not admitted, with its reading').toEqual({
			ok: true,
			reading: {
				unit: { id: c.ids.verification, title: 'Verification', kind: 'REQUIREMENT_DEFINITION', undertakingId: c.u.undertakingId },
				roundId: c.second[0]!.assessmentId,
				secondRejection: c.second.map((v) => v.assessmentId),
				firstRejection: c.first.map((v) => v.assessmentId),
				rerun: { decisionId: decisions[0]?.id, moveBackEvent: expect.any(Number) }
			}
		});
	});

	it('⛔ RED FIRST — once rejected, with no re-run in place: refused, naming it', async () => {
		const r = await verificationRejected();
		const checked = caseCheck(getEngine(), r.ids.verification);
		expect(checked.ok, 'a unit rejected once is admitted').toBe(false);
		expect('found' in checked ? checked.found : [], 'the refusal does not name the missing re-run').toContain(
			`0 re-run(s) in place recorded for the unit (REPLAN Decisions selecting ${RERUN_REJECTED_WORK} naming it): D84's case is the second rejection after one`
		);
	});

	it('⛔ RED FIRST — a re-run Decision recorded after the one rejection, with no move back and no second sign-off: refused, naming each', async () => {
		const r = await verificationRejected();
		const decisionId = mintUiId('dec');
		const subjects = [r.ids.verification, ...r.first.map((v) => v.assessmentId)];
		const rationale = 'Re-run it with the findings.';
		expect(
			runStepsHere([
				[
					'ProposeDecision',
					'DECISION',
					decisionId,
					{ decisionType: 'REPLAN', subjectObjectIds: subjects, selectedOption: RERUN_REJECTED_WORK, rationale, authority: actingActor(uiSession()), consideredObservationIds: [] }
				],
				[
					'ApproveDecision',
					'DECISION',
					decisionId,
					{ selectedOption: RERUN_REJECTED_WORK, rationale, consideredEvidenceIds: [], consideredObservationIds: [], subjectSemanticVersions: { [r.ids.verification]: 1 } }
				]
			]),
			'arrangement: the Decision recorded alone'
		).toBeNull();
		const checked = caseCheck(getEngine(), r.ids.verification);
		const found = 'found' in checked ? checked.found : [];
		const ids = r.first.map((v) => v.assessmentId).join(', ');
		expect.soft(found, 'the refusal does not name the missing move back').toContain(`no move back of the unit cites the re-run's Decision ${decisionId} (UNDER_ASSURANCE to PLANNED)`);
		expect.soft(found, 'the refusal does not name this rejection as made before the re-run').toContain(`this rejection's verdict(s) ${ids} were completed before the re-run in place`);
		expect.soft(found, 'the refusal does not name the missing second sign-off').toContain(`the verdict(s) ${ids} are the first rejection's and this one's: no second sign-off is recorded`);
		expect(checked.ok, 'the shape is admitted').toBe(false);
	});

	it('⛔ RED FIRST — the stage already run for the round: refused, naming its records', async () => {
		const c = await ninthRunCase();
		const fake = fakeTransports({ historian: () => recurringHistorian('none'), diagnosis: diagnosisNaming(c.ids.source) });
		const { deps } = driverDeps({
			writerPrint: (prompt: string) => devinPrint(prompt, fake.transports.devinExec),
			openPi: fake.transports.openPi,
			// ⭐ L17b6 (D94) — ~~`historianExec: fake.transports.devinExec,`~~
			historianSpawn: fake.transports.historianSpawn,
			historianVersionOf: fake.transports.devinVersion
		});
		const done = await runAssuranceStage(c.ids.verification, deps);
		expect('parts' in done, 'arrangement: the stage ran').toBe(true);
		const checked = caseCheck(getEngine(), c.ids.verification);
		const found = 'found' in checked ? checked.found : [];
		expect(found.some((f) => f.startsWith('the assurance stage has run for the Undertaking: ')), `the refusal does not name the stage’s records: ${found.join(' | ')}`).toBe(true);
		expect(checked.ok, 'a case whose stage has run is admitted').toBe(false);
	});

	it('⛔ RED FIRST — accepted at its second sign-off, or a work unit the copy does not hold: refused, naming it', async () => {
		const c = await ninthRunCase({ second: false });
		const accepted = caseCheck(getEngine(), c.ids.verification);
		expect(accepted.ok, 'a unit accepted at its second sign-off is admitted').toBe(false);
		expect(('found' in accepted ? accepted.found : []).some((f) => f.startsWith('the unit is UNDER_ASSURANCE with its execution SUCCEEDED and its assurance SATISFIED')), JSON.stringify(accepted)).toBe(true);
		expect(caseCheck(getEngine(), 'pwu_00000000000000000000000000'), 'a unit the copy does not hold is not refused by name').toEqual({
			ok: false,
			found: ['the copy holds no work unit "pwu_00000000000000000000000000"']
		});
		expect(caseCheck(getEngine(), c.u.undertakingId).ok, 'an object that is not a work unit is admitted').toBe(false);
	});

	it('⛔ RED FIRST — a second re-run in place and a third rejection: refused, naming the two re-runs', async () => {
		const c = await ninthRunCase();
		await rerunBeforeTheStage(c);
		await signOff(c.u, c.ids.verification, true);
		const checked = caseCheck(getEngine(), c.ids.verification);
		expect('found' in checked ? checked.found : [], 'the refusal does not name the two re-runs').toContain(
			`2 re-run(s) in place recorded for the unit (REPLAN Decisions selecting ${RERUN_REJECTED_WORK} naming it): D84's case is the second rejection after one`
		);
	});
});

/** ⭐ D84 — the Historian policy's narrow form, as the ninth run's store holds it: the seed's before package L17b2 widened its kind scope (`336ce4e4`). */
const NARROW_APPLICABILITY = { objectTypeConditions: ['PROFESSIONAL_WORK_UNIT'], pwuKindConditions: ['ARCHITECTURE_DECISION'] };
/** The Historian policy edited to `patch`, as an arrangement: the copy's stored form. */
function storedPolicyEdited(patch: Readonly<Record<string, unknown>>): void {
	expect(runStepsHere([['EditAssurancePolicy', 'ASSURANCE_POLICY', HISTORIAN_POLICY_ID, { policyId: HISTORIAN_POLICY_ID, ...patch }]]), 'arrangement: the stored policy edited').toBeNull();
}
/** The Historian's assessment of `pwuId` requested, as its part requests it first (`RequestAssuranceAssessment`): its refusal, or null. */
const historianRequest = (pwuId: string, assessmentId: string = mintUiId('asmt')): string | null =>
	runStepsHere([
		[
			'RequestAssuranceAssessment',
			'ASSURANCE_ASSESSMENT',
			assessmentId,
			{
				assessmentId,
				assurancePolicyId: HISTORIAN_POLICY_ID,
				policyVersion: String((getObject(getEngine(), HISTORIAN_POLICY_ID) as { version?: unknown } | undefined)?.version ?? ''),
				subjectObjectIds: [pwuId],
				subjectSemanticVersions: { [pwuId]: Number(getEngine().loadObject(pwuId)?.semanticVersion ?? 1) },
				claimIds: []
			}
		]
	]);
const comparedOfStored = (): Record<string, unknown> => {
	const state = (getObject(getEngine(), HISTORIAN_POLICY_ID) ?? {}) as Record<string, unknown>;
	return Object.fromEntries(COMPARED_POLICY_FIELDS.map((f) => [f, state[f]]));
};

describe('⭐⭐ D84 (T6; `REG-F-680`; the lead’s rulings r1, Q2) — the copy’s Historian policy brought to the seed’s form, edited in place under the person’s Decision', () => {
	it('⛔ RED FIRST — the narrow form refuses the Historian’s assessment of Verification (⭑ CONTROL); one batch — the APPROVAL Decision over the policy citing REG-D-166 (3), REG-D-189, REG-F-680 and D84, then the edit of its applicability — brings it to the seed’s form, its version unmoved; and the assessment is admitted', async () => {
		const r = await verificationRejected();
		storedPolicyEdited({ applicability: NARROW_APPLICABILITY });
		const refusal = historianRequest(r.ids.verification);
		expect(refusal, '⭑ CONTROL: the narrow form admits the Historian’s assessment of Verification').not.toBeNull();
		const version = (getObject(getEngine(), HISTORIAN_POLICY_ID) as { version?: unknown }).version;
		const eventsBefore = getEngine().readAllEvents().length;
		const seed = seedPolicyForm();

		const prepared = preparePolicy({ engine: getEngine(), runSteps: runStepsHere, newId: mintUiId }, seed);

		if ('refusedBecause' in prepared) throw new Error(`the policy was not prepared: ${prepared.refusedBecause}`);
		expect([prepared.prepared.prepared, prepared.prepared.differs], 'the preparation did not edit the applicability alone').toEqual([true, ['applicability']]);
		expect(JSON.stringify(comparedOfStored()), 'the stored policy is not the seed’s form after the preparation').toBe(JSON.stringify(seed));
		expect((getObject(getEngine(), HISTORIAN_POLICY_ID) as { version?: unknown }).version, 'the edit in place moved the policy’s version').toBe(version);
		const decision = getObject(getEngine(), prepared.prepared.decisionId ?? '') as Record<string, unknown> | undefined;
		expect(
			[decision?.decisionType, decision?.status, decision?.subjectObjectIds, decision?.rationale],
			'the edit was not made under the person’s APPROVAL Decision over the policy'
		).toEqual(['APPROVAL', 'EFFECTIVE', [HISTORIAN_POLICY_ID], POLICY_PREPARATION_RATIONALE]);
		for (const cited of ['REG-D-166 (3)', 'REG-D-189', 'REG-F-680', 'design D84'])
			expect.soft(String(decision?.rationale), `the Decision’s rationale does not cite ${cited}`).toContain(cited);
		expect(
			getEngine()
				.readAllEvents()
				.slice(eventsBefore)
				.map((e) => [e.eventType, e.aggregateId]),
			'the Decision and the edit are not one batch, the Decision first'
		).toEqual([
			['DecisionProposed', prepared.prepared.decisionId],
			['DecisionEffective', prepared.prepared.decisionId],
			['AssurancePolicyEdited', HISTORIAN_POLICY_ID]
		]);
		expect(historianRequest(r.ids.verification), 'the Historian’s assessment of Verification is not admitted after the preparation').toBeNull();
	});

	it('⛔ RED FIRST — refused, nothing recorded, where an assessment is held under the policy, naming it (⭑ CONTROL: the same narrow form, none held, is prepared); and where another field differs beside the applicability', async () => {
		const r = await verificationRejected();
		storedPolicyEdited({ applicability: NARROW_APPLICABILITY });
		const deps = { engine: getEngine(), runSteps: runStepsHere, newId: mintUiId };
		const seed = seedPolicyForm();
		storedPolicyEdited({ applicability: seed?.applicability as Record<string, unknown> });
		expect(historianRequest(r.ids.verification), 'arrangement: an assessment held under the policy').toBeNull();
		const heldIds = listByType(getEngine(), 'ASSURANCE_ASSESSMENT').filter((a) => a.state.assurancePolicyId === HISTORIAN_POLICY_ID).map((a) => a.id);
		storedPolicyEdited({ applicability: NARROW_APPLICABILITY });
		const events = getEngine().readAllEvents().length;

		const refusedHeld = preparePolicy(deps, seed);

		expect(refusedHeld, 'the policy was edited in place under a held assessment').toEqual({
			refusedBecause:
				`the copy holds 1 assessment(s) under ${HISTORIAN_POLICY_ID} (${heldIds.join(', ')}): an edit in place moves no version ` +
				"(REG-F-209), and a held assessment's meaning would move under it, so the policy is not edited (REG-F-680)"
		});
		expect(getEngine().readAllEvents().length, 'a refused preparation recorded something').toBe(events);

		resetEngine('reference');
		await verificationRejected();
		storedPolicyEdited({ applicability: NARROW_APPLICABILITY });
		const control = preparePolicy({ engine: getEngine(), runSteps: runStepsHere, newId: mintUiId }, seedPolicyForm());
		expect('prepared' in control && control.prepared.prepared, '⭑ CONTROL: the narrow form with no held assessment is not prepared').toBe(true);

		storedPolicyEdited({ applicability: NARROW_APPLICABILITY, purpose: 'Another purpose.' });
		expect(preparePolicy({ engine: getEngine(), runSteps: runStepsHere, newId: mintUiId }, seedPolicyForm()), 'a policy differing beyond its applicability was edited').toEqual({
			refusedBecause: `the copy's ${HISTORIAN_POLICY_ID} differs from the seed's in purpose beside its applicability: the lead's ruling edits its applicability alone (REG-F-680)`
		});
	});
});

describe('⭐⭐ D84 (T7, T8; the lead’s rulings r1, Q10) — nothing is called without its approval; a byte changed after it, or at the seam, refuses the call', () => {
	/** The ninth run's case, its case and policy steps held, and the writer shown. */
	async function shownWriter() {
		const c = await ninthRunCase();
		const { deps, shared } = driverDeps();
		const folder = measurementFolderFor(c.ids.verification);
		const fake = fakeTransports({ historian: () => recurringHistorian('none'), diagnosis: diagnosisNaming(c.ids.source) });
		const step = stepper(folder, hostOver(deps, fake.transports));
		expect((await step('case')).ok && (await step('policy')).ok, 'arrangement: the case and the policy').toBe(true);
		expect((await step('prepare', { JPWB_D84_ROLE: 'writer' })).ok, 'arrangement: the writer shown').toBe(true);
		const roundId = readJson<{ reading: { roundId: string } }>(join(folder, D84_LAYOUT.case))!.reading.roundId;
		return { c, deps, shared, folder, fake, step, at: { folder, unitId: c.ids.verification, roundId } };
	}
	const paid = { JPWB_D84_PAID: '1' };

	it('⛔ RED FIRST — T7: no approval, an approval of another manifest, and a byte changed after the approval are each refused before any program runs; ⭑ CONTROL: the approval of what was shown calls the program once', async () => {
		const s = await shownWriter();
		const writer = roleFolderOf(s.folder, 'writer');
		const shown = shownOf(s.folder, 'writer');
		expect(await callRole('writer', s.deps, s.at, s.fake.transports, paid), 'a call with no approval ran').toEqual({
			refusedBecause: 'no approval is recorded (approval.json): no call runs without its approval record (REG-D-189 (1))'
		});
		writeOnce(join(writer, D84_LAYOUT.approval), { manifestSha256: 'f'.repeat(64), approvedAt: NOW, words: 'Approved.', recordedBy: 'the lead' });
		expect(await callRole('writer', s.deps, s.at, s.fake.transports, paid), 'a call approved for another manifest ran').toEqual({
			refusedBecause: `the approval is of manifest ${'f'.repeat(64)}, and what was shown is manifest ${shown.sha256}: no call runs on what was not approved`
		});
		rmSync(join(writer, D84_LAYOUT.approval));
		expect((await s.step('approve', { JPWB_D84_ROLE: 'writer', JPWB_D84_MANIFEST_SHA256: shown.sha256, JPWB_D84_WORDS: 'Approved as shown.' })).ok, 'arrangement: approved').toBe(true);
		vi.stubEnv('JPWB_ASSURANCE_MODEL', 'another-model');
		const changed = await callRole('writer', s.deps, s.at, s.fake.transports, paid);
		expect('refusedBecause' in changed ? changed.refusedBecause : 'it was not refused', 'a call whose bytes changed after its approval ran').toMatch(
			/^the writer prepared again differs from what was approved, so it is not called: argv\.json: its bytes differ from what was approved/
		);
		expect([s.fake.calls(), existsSync(join(writer, D84_LAYOUT.call))], 'a refused call ran a program, or recorded a call').toEqual([0, false]);

		vi.stubEnv('JPWB_ASSURANCE_MODEL', 'fixture-assurance-model');
		const control = await callRole('writer', s.deps, s.at, s.fake.transports, paid);
		expect('called' in control && control.called.outcome?.status, '⭑ CONTROL: the approved call did not run, recorded').toBe('recorded');
		expect(s.fake.sent.writer.length, '⭑ CONTROL: the approved call did not run its program once').toBe(1);
		const attempt = readJson<{ readonly manifestSha256?: unknown; readonly at?: unknown }>(join(writer, 'attempt.json'));
		expect(
			[attempt?.manifestSha256, typeof attempt?.at === 'string' && !Number.isNaN(Date.parse(attempt.at))],
			'⭑ CONTROL (r2, `D84R-A01`): the call reserved no attempt before its program, naming the manifest approved and the time'
		).toEqual([shown.sha256, true]);
		expect(await callRole('writer', s.deps, s.at, s.fake.transports, paid), 'a role was called twice on one copy').toEqual({
			refusedBecause: "the writer has been called (call.json): a role is called once on a copy (the lead's rulings r1, Q10)"
		});
	});

	it('⛔ RED FIRST — T7: a file of the Hypothesizer’s copy changed after its approval refuses its call, naming the file', async () => {
		const s = await shownWriter();
		await approveCall(s.step, s.folder, 'writer');
		await s.step('prepare', { JPWB_D84_ROLE: 'hypothesizer' });
		expect(
			(await s.step('approve', { JPWB_D84_ROLE: 'hypothesizer', JPWB_D84_MANIFEST_SHA256: shownOf(s.folder, 'hypothesizer').sha256, JPWB_D84_WORDS: 'Approved as shown.' })).ok,
			'arrangement: approved'
		).toBe(true);
		writeFileSync(join(s.shared, 'src', 'reader.ts'), 'export const read = () => "changed";\n');
		const refused = await callRole('hypothesizer', s.deps, s.at, s.fake.transports, paid);
		expect('refusedBecause' in refused ? refused.refusedBecause : 'it was not refused', 'a Hypothesizer whose copy changed after its approval was called').toMatch(
			/^the hypothesizer prepared again differs from what was approved, so it is not called: copy\/src\/reader\.ts: its bytes differ from what was approved/
		);
		expect(s.fake.sent.pi.length, 'Pi was turned').toBe(0);
	});

	it('⛔ RED FIRST — T8: at each seam alone, what would be sent is held to what was approved: a difference throws there and the program is never reached; ⭑ CONTROL: what was approved is sent, once', async () => {
		const s = await shownWriter();
		const approved = shownOf(s.folder, 'writer');
		const program = vi.fn(s.fake.transports.devinExec);
		const transports: D84Transports = { ...s.fake.transports, devinExec: program };
		const seen: SeamSeen = { checked: false };
		const otherwise = { ...approved, entries: approved.entries.map((e) => (e.path === 'prompt.txt' ? { ...e, sha256: '0'.repeat(64) } : e)) };
		const refusing = seamedDeps('writer', s.deps, otherwise, transports, seen);
		const prompt = readFileSync(join(roleFolderOf(s.folder, 'writer'), D84_LAYOUT.shown, 'prompt.txt'), 'utf8');
		const writerPrompt = prompt.slice(prompt.indexOf(WRITER_PROMPT));
		// ⭑ As `devinPrint` throws any failure of its program: ~~its diagnostic after "devin invocation failed: "~~ ⭐ (L17b4, design D93; REG-F-685) its
		// kind alone — the seam's refusal is a throw with no exit code, signal or error code — and the seam's own words kept where D84's call record takes
		// them from (`seen.refusedBecause`, its `seamRefusal`; the lead's L4-Q5).
		const thrown = await refusing.writerPrint!(writerPrompt).then(
			() => 'it sent',
			(e: unknown) => (e instanceof Error ? e.message : String(e))
		);
		// ⭐ L17b4 — ~~`expect(thrown, 'the writer’s seam sent what was not approved').toMatch(/^devin invocation failed: D84 refused the call at its transport
		// \(the writer's prompt file\): what it would send differs from what was approved — prompt\.txt: its bytes differ/);`~~
		expect(thrown, 'the writer’s seam sent what was not approved, or its failure is not recorded by its kind alone').toBe(
			"devin invocation failed (failed with no exit code, signal or error code). Its diagnostic is not recorded (PER-12): execFile's message holds " +
				"devin's command line, which names the call's folder, and devin's stderr, which holds its login banner (REG-F-685)."
		);
		expect(seen.refusedBecause ?? '', 'the seam’s own words are not kept for the call record').toMatch(
			/^D84 refused the call at its transport \(the writer's prompt file\): what it would send differs from what was approved — prompt\.txt: its bytes differ/
		);
		expect([program.mock.calls.length, seen.checked, seen.refusedBecause !== undefined], 'the writer’s program was reached past its seam’s refusal').toEqual([0, false, true]);
		const sending: SeamSeen = { checked: false };
		const sent = await seamedDeps('writer', s.deps, approved, transports, sending).writerPrint!(writerPrompt).then(
			() => 'it sent',
			(e: unknown) => (e instanceof Error ? e.message : String(e))
		);
		expect([sent, program.mock.calls.length, sending.checked], '⭑ CONTROL: the writer’s seam did not send what was approved, once').toEqual(['it sent', 1, true]);
	});

	it('⛔ RED FIRST — T8: the Historian’s seam — devin’s version reported again at its call, another build than the one shown and checked: the call refused at its transport, devin never run, the part recorded failing, the call record saying so', async () => {
		const c = await ninthRunCase();
		const { deps } = driverDeps();
		const folder = measurementFolderFor(c.ids.verification);
		const fake = fakeTransports({ historian: () => recurringHistorian('none'), diagnosis: diagnosisNaming(c.ids.source) });
		let versions = 0;
		// ⭑ devin's version as the Historian's check reads it: the one measured at its showing and at its check again; at its call, another build of it.
		const transports: D84Transports = {
			...fake.transports,
			devinVersion: async () => {
				versions += 1;
				return versions <= 2 ? VERSION : 'devin 3000.11.234 (another build)';
			}
		};
		const step = stepper(folder, hostOver(deps, transports));
		expect((await step('case')).ok && (await step('policy')).ok, 'arrangement: the case and the policy').toBe(true);
		await prepareApproveCall(step, folder, 'writer');
		await prepareApproveCall(step, folder, 'hypothesizer');
		expect((await step('prepare', { JPWB_D84_ROLE: 'historian' })).ok, 'arrangement: the Historian shown').toBe(true);
		expect(
			(await step('approve', { JPWB_D84_ROLE: 'historian', JPWB_D84_MANIFEST_SHA256: shownOf(folder, 'historian').sha256, JPWB_D84_WORDS: 'Approved as shown.' })).ok,
			'arrangement: the Historian approved'
		).toBe(true);
		const roundId = readJson<{ reading: { roundId: string } }>(join(folder, D84_LAYOUT.case))!.reading.roundId;

		const called = await callRole('historian', deps, { folder, unitId: c.ids.verification, roundId }, transports, paid);

		if ('refusedBecause' in called) throw new Error(`the call was refused before its part: ${called.refusedBecause}`);
		expect(versions, 'arrangement: devin’s version was read at the showing, at the check and at the call').toBe(3);
		expect(fake.sent.historian.length, 'devin ran past the Historian’s seam').toBe(0);
		expect([called.called.checkedAtSeam, called.called.seamRefusal?.startsWith("D84 refused the call at its transport (the Historian's folder)")], 'the call record does not say the seam refused').toEqual([false, true]);
		expect(called.called.outcome?.status, 'the Historian’s part was not recorded failing').not.toBe('recorded');
	});

	it('⛔ RED FIRST — T8 (Q10): a seam’s refusal is recorded as the part failing — the Hypothesizer’s copy changed between its check and its opening: Pi is never opened, the part is recorded failing with the seam’s words, and the call record says so', async () => {
		const s = await shownWriter();
		await approveCall(s.step, s.folder, 'writer');
		let asked = 0;
		const sandboxOf = s.deps.sandboxOf;
		// ⭑ The shared workspace, as the part asks for it after the check: one of its files changed then, as a write between the two would change it.
		const deps: AssuranceStageDeps = {
			...s.deps,
			sandboxOf: (undertakingId: string) => {
				asked += 1;
				if (asked === 3) writeFileSync(join(s.shared, 'src', 'reader.ts'), 'export const read = () => "between";\n');
				return sandboxOf(undertakingId);
			}
		};
		const step = stepper(s.folder, hostOver(deps, s.fake.transports));
		expect((await step('prepare', { JPWB_D84_ROLE: 'hypothesizer' })).ok, 'arrangement: shown').toBe(true);
		expect(
			(await step('approve', { JPWB_D84_ROLE: 'hypothesizer', JPWB_D84_MANIFEST_SHA256: shownOf(s.folder, 'hypothesizer').sha256, JPWB_D84_WORDS: 'Approved as shown.' })).ok,
			'arrangement: approved'
		).toBe(true);

		const called = await callRole('hypothesizer', deps, s.at, s.fake.transports, paid);

		if ('refusedBecause' in called) throw new Error(`the call was refused before its part: ${called.refusedBecause}`);
		expect(asked, 'arrangement: the part asked for the shared workspace after the check').toBeGreaterThanOrEqual(3);
		// ⭐ RESTATED (r2, `D84R-B01`): ~~`expect(s.fake.sent.pi.length, 'Pi was opened past the seam’s refusal').toBe(0)`~~ — that count is of turns,
		// which the fake keeps inside `turn`, so an opening made before the check and never turned passed it. Under its message now, the openings
		// themselves counted, which an opening before the check reddens (`P6X-D84-M57`); and its old count of turns kept after it, under its true
		// name. Stronger, never weaker: one check more, and none taken away.
		expect(s.fake.sent.opens, 'Pi was opened past the seam’s refusal').toBe(0);
		expect(s.fake.sent.pi.length, 'Pi was turned past the seam’s refusal').toBe(0);
		expect([called.called.checkedAtSeam, called.called.seamRefusal?.startsWith("D84 refused the call at its transport (the Hypothesizer's copy)")], 'the call record does not say the seam refused').toEqual([false, true]);
		expect(called.called.outcome?.status, 'the part was not recorded failing').not.toBe('recorded');
		expect(String(called.called.outcome?.why ?? ''), 'the part’s record does not carry the seam’s words').toContain('D84 refused the call at its transport');
		expect(await callRole('hypothesizer', deps, s.at, s.fake.transports, paid), 'a failed role could be called again on its copy').toEqual({
			refusedBecause: "the hypothesizer has been called (call.json): a role is called once on a copy (the lead's rulings r1, Q10)"
		});
		expect(await prepareRole('historian', deps, s.at, s.fake.transports.devinVersion), 'the Historian is not shown after a Hypothesizer that failed').toHaveProperty('shown');
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17b4 — round 4 (the lead's §18 on `l17b4-facts.md`; `L4D-01`; `REG-F-685`) — DEVIN'S VERSION REPLY IN D84'S DRIVER IS
// SHOWN, CHECKED AND KEPT BY ITS PARTS ALONE: its version (`<n>.<n>.<n>`), the build in the parentheses after it (hex digits) and the reply's length, a
// part not found named so. devin's own words — which may hold its login banner and paths under the home folder — are never shown or kept. ⛔ Before, the
// Historian's `devin-version.txt` and its call record kept the reply whole, and a reply that held the measured version among other words was kept so.
describe('⭐⭐ L17b4 (round 4; L4D-01) — devin’s version reply in D84’s driver: shown, checked and kept by its parts alone', () => {
	const paid = { JPWB_D84_PAID: '1' };
	/** A home folder named `fixture`, its parts joined here, so that no line of this file holds an absolute path. */
	const HOME = ['C:', 'Users', 'fixture'].join('\\');
	/** Text shaped as an e-mail address. */
	const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
	/** What devin may print at `--version`: its version and build, then words of its own — its login banner, with a made-up address at example.invalid,
	 * and a path under the home folder. */
	const WORDY = `${VERSION}\n ✓ Logged in as fixture@example.invalid.\n cache: ${HOME}\\.devin\n`;
	/** A reply that holds no version: devin's own words alone. */
	const NO_VERSION = ' ✓ Logged in as fixture@example.invalid.\n update available\n';
	/** devin's version reply by its parts, as D84 shows it (the lead's §18), written out here in the ruling's words. */
	const partsShown = (version: string, build: string, length: number): string =>
		`devin --version, by its parts alone (REG-F-685): version ${version}; build ${build}; ${length} characters\n`;
	/** The ninth run's case, its case and policy steps held, the writer and the Hypothesizer called, and the Historian shown: devin's n-th version read
	 * answered by `reply(n)`. */
	async function historianShown(reply: (n: number) => string) {
		const c = await ninthRunCase();
		const { deps } = driverDeps();
		const folder = measurementFolderFor(c.ids.verification);
		const fake = fakeTransports({ historian: () => recurringHistorian('none'), diagnosis: diagnosisNaming(c.ids.source) });
		let reads = 0;
		const transports: D84Transports = {
			...fake.transports,
			devinVersion: async () => {
				reads += 1;
				return reply(reads);
			}
		};
		const step = stepper(folder, hostOver(deps, transports));
		expect((await step('case')).ok && (await step('policy')).ok, 'arrangement: the case and the policy').toBe(true);
		await prepareApproveCall(step, folder, 'writer');
		await prepareApproveCall(step, folder, 'hypothesizer');
		const shown = await step('prepare', { JPWB_D84_ROLE: 'historian' });
		expect(shown.ok, `arrangement: the Historian is shown — ${shown.said.join('\n')}`).toBe(true);
		const roundId = readJson<{ reading: { roundId: string } }>(join(folder, D84_LAYOUT.case))!.reading.roundId;
		// ⭐ L17b4 round 5 (§20) — ~~`return { deps, folder, step, transports, reads: () => reads, at: … };`~~: and the fake, so a test can count devin's runs.
		return { deps, folder, fake, step, transports, reads: () => reads, at: { folder, unitId: c.ids.verification, roundId } };
	}
	/** The Historian shown, approved by its shown manifest's sha256, and called with the flag set: its call record, and the record as it is kept. */
	async function historianCalled(s: Awaited<ReturnType<typeof historianShown>>) {
		const approved = await s.step('approve', { JPWB_D84_ROLE: 'historian', JPWB_D84_MANIFEST_SHA256: shownOf(s.folder, 'historian').sha256, JPWB_D84_WORDS: 'Approved as shown.' });
		expect(approved.ok, 'arrangement: the Historian is approved').toBe(true);
		const called = await callRole('historian', s.deps, s.at, s.transports, paid);
		if ('refusedBecause' in called) throw new Error(`the call was refused before its part: ${called.refusedBecause}`);
		return { record: called.called, kept: readFileSync(join(roleFolderOf(s.folder, 'historian'), D84_LAYOUT.call), 'utf8') };
	}

	it('⛔ RED FIRST — L17b4 (§18; L4D-01): the Historian is shown devin’s version reply by its parts alone — its version, its build and its length — and none of its words, its login banner and a home folder among them', async () => {
		const s = await historianShown(() => WORDY);
		const shownText = readFileSync(join(roleFolderOf(s.folder, 'historian'), D84_LAYOUT.shown, 'devin-version.txt'), 'utf8');
		const want = partsShown('3000.11.234', '92c83011d113', WORDY.length);
		expect.soft(shownText, 'the Historian’s shown version is not devin’s reply by its parts alone').toBe(want);
		expect.soft(shownText, 'the Historian’s shown version holds devin’s login banner').not.toMatch(EMAIL);
		expect.soft(shownText, 'the Historian’s shown version holds the home folder').not.toContain(HOME);
		expect
			.soft(shownOf(s.folder, 'historian').entries.find((e) => e.path === 'devin-version.txt'), 'its manifest entry is not of what it shows')
			.toEqual({ path: 'devin-version.txt', kind: 'file', bytes: Buffer.byteLength(want, 'utf8'), sha256: sha256(want) });
	});

	it('⛔ RED FIRST — L17b4 (§18; L4D-01): the Historian’s call record keeps devin’s version reply by its parts alone, and none of its words', async () => {
		const s = await historianShown(() => WORDY);
		const { record, kept } = await historianCalled(s);
		expect(s.reads(), 'arrangement: devin’s version was read at the showing, at the check and at the call').toBe(3);
		expect(record.checkedAtSeam, 'arrangement: the call passed its seam').toBe(true);
		expect
			.soft(record.devinVersion, 'the call record does not keep devin’s version reply by its parts alone')
			.toEqual({ version: '3000.11.234', build: '92c83011d113', replyLength: WORDY.length });
		expect.soft(kept, 'the kept call record holds devin’s login banner').not.toMatch(EMAIL);
		expect.soft(kept, 'the kept call record holds the home folder').not.toContain(JSON.stringify(HOME).slice(1, -1));
	});

	it('⛔ RED FIRST — L17b4 (§18; L4D-01): a reply at the Historian’s call that holds no version, after a showing and a check that read one, is kept as not found by its length — its words never kept', async () => {
		const s = await historianShown((n) => (n <= 2 ? VERSION : NO_VERSION));
		const { record, kept } = await historianCalled(s);
		expect(s.reads(), 'arrangement: devin’s version was read at the showing, at the check and at the call').toBe(3);
		expect(record.outcome?.status, 'arrangement: the Historian’s part, refused for a reply with no version, was recorded as run').not.toBe('recorded');
		expect
			.soft(record.devinVersion, 'a reply with no version is not kept as not found, by its length alone')
			.toEqual({ version: 'not found', build: 'not found', replyLength: NO_VERSION.length });
		expect.soft(kept, 'the kept call record holds devin’s login banner').not.toMatch(EMAIL);
	});

	// ⭐⭐ L17b4 — round 5 (the lead's §20 on `l17b4-facts.md`; `L4E-01`) — THE BUILD IS READ WHOLE, with no upper bound, and compared exactly. ⛔ Before, a
	// build of more than 64 hex digits read as "not found", so a call at another such build, of the same length, passed the Historian's seam.
	it('⛔ RED FIRST — L17b4 (§20; L4E-01): the Historian is shown a build of more than 64 hex digits whole, and at its call devin at another build of the same length is refused at its transport, devin never run', async () => {
		/** devin's version reply with a build of 65 of one hex digit: 85 characters. */
		const long = (digit: string): string => `devin 3000.11.234 (${digit.repeat(65)})`;
		const s = await historianShown((n) => (n <= 2 ? long('a') : long('b')));
		const shownText = readFileSync(join(roleFolderOf(s.folder, 'historian'), D84_LAYOUT.shown, 'devin-version.txt'), 'utf8');
		expect.soft(shownText, 'the Historian’s shown build of more than 64 hex digits is not shown whole').toBe(partsShown('3000.11.234', 'a'.repeat(65), long('a').length));
		const { record } = await historianCalled(s);
		expect(s.reads(), 'arrangement: devin’s version was read at the showing, at the check and at the call').toBe(3);
		expect.soft(s.fake.sent.historian.length, 'devin ran at another build of more than 64 hex digits than the one shown').toBe(0);
		expect
			.soft([record.checkedAtSeam, record.seamRefusal?.startsWith("D84 refused the call at its transport (the Historian's folder)")], 'the call record does not say the seam refused')
			.toEqual([false, true]);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17b6 — design D94 (the lead's §39, Q6) — T13: THE HISTORIAN'S SHOWING IN ITS ACP FORM (`launch.json`), and the check
// at its call that what it would send is what was shown.
describe('⭐⭐ L17b6 (D94; the lead’s §39, Q6) — D84 shows the Historian’s launch in its ACP form, and holds its call to it', () => {
	const paid = { JPWB_D84_PAID: '1' };
	it('⛔ RED FIRST — L17b6 (D94): D84 shows the Historian’s launch in its ACP form — launch.json, its command, its messages, its session’s mode and the workbench’s permission rule — and at its call the seam holds what it would send to what was shown, a difference refused before devin starts', async () => {
		const c = await ninthRunCase();
		const { deps } = driverDeps();
		const folder = measurementFolderFor(c.ids.verification);
		const fake = fakeTransports({ historian: () => recurringHistorian('none'), diagnosis: diagnosisNaming(c.ids.source) });
		const step = stepper(folder, hostOver(deps, fake.transports));
		expect((await step('case')).ok && (await step('policy')).ok, 'arrangement: the case and the policy').toBe(true);
		await prepareApproveCall(step, folder, 'writer');
		await prepareApproveCall(step, folder, 'hypothesizer');
		expect((await step('prepare', { JPWB_D84_ROLE: 'historian' })).ok, 'arrangement: the Historian is shown').toBe(true);
		const shownAt = join(roleFolderOf(folder, 'historian'), D84_LAYOUT.shown);
		expect(existsSync(join(shownAt, 'launch.json')), 'the Historian is not shown launch.json').toBe(true);
		const launch = JSON.parse(readFileSync(join(shownAt, 'launch.json'), 'utf8')) as {
			readonly program?: unknown;
			readonly args?: unknown;
			readonly cwd?: unknown;
			readonly messages?: readonly { readonly method?: unknown; readonly params?: unknown }[];
			readonly permissionRule?: unknown;
		};
		expect.soft([launch.program, launch.args, launch.cwd], 'its command, in its folder held').toEqual(['devin', ['acp', '--model', 'fixture-assurance-model'], '<folder>']);
		expect.soft((launch.messages ?? []).map((m) => m.method), 'its messages, in order').toEqual(['initialize', 'session/new', 'session/set_mode', 'session/prompt', 'session/delete']);
		expect.soft(launch.messages?.[1]?.params, 'its session is not made in its folder, held, with no MCP server').toEqual({ cwd: '<folder>', mcpServers: [] });
		expect.soft(launch.messages?.[2]?.params, 'its session’s mode is not ask').toEqual({ sessionId: '<session>', modeId: 'ask' });
		expect.soft(launch.messages?.[3]?.params, 'its prompt is not held as the folder’s prompt.txt').toEqual({ sessionId: '<session>', prompt: [{ type: 'text', text: '<folder>/prompt.txt' }] });
		expect.soft(launch.permissionRule, 'the workbench’s permission rule is not shown').toBe(HISTORIAN_PERMISSION_RULE);
		expect.soft(existsSync(join(shownAt, 'argv.json')), 'the Historian is shown an argv').toBe(false);
		// At its call, another model selected since its approval: what it would send is not what was shown, and nothing starts.
		expect(
			(await step('approve', { JPWB_D84_ROLE: 'historian', JPWB_D84_MANIFEST_SHA256: shownOf(folder, 'historian').sha256, JPWB_D84_WORDS: 'Approved as shown.' })).ok,
			'arrangement: the Historian approved'
		).toBe(true);
		vi.stubEnv('JPWB_ASSURANCE_MODEL', 'another-model');
		const roundId = readJson<{ reading: { roundId: string } }>(join(folder, D84_LAYOUT.case))!.reading.roundId;
		const refused = await callRole('historian', deps, { folder, unitId: c.ids.verification, roundId }, fake.transports, paid);
		expect.soft('refusedBecause' in refused ? refused.refusedBecause : 'it was not refused', 'a launch that differs from what was shown was not refused').toMatch(
			/^the historian prepared again differs from what was approved, so it is not called: launch\.json: its bytes differ from what was approved/
		);
		expect.soft(fake.sent.historian.length, 'devin started though its launch differs from what was shown').toBe(0);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17b7c — design D101 (`REG-D-211` (2), (3); the lead's rulings on L17b7c's Stage 0, `l17b4-facts.md` §101) — D84'S
// FOURTH ROLE, THE UNSTICKING AGENT, measured once before the tenth run: after the Historian, in the same copy, its input built by the stage's own code
// (the stage's step-back part's input, one function the stage and the driver both call), shown, approved, called once through the stage's own part,
// its Pi opener checked at its seam as the Hypothesizer's, its answer read and recorded as the stage records it; then the stop. Its role is
// `unsticking`, `HELPER_INVOKER`'s own key, in `roles/4-unsticking` (Q4); the stop is written after its call alone, whatever its outcome (Q5); its full
// request is written into its `after/` after its call, as the Hypothesizer's is (Q6); its executor and shared workspace are the Hypothesizer's input's,
// as the press hands them (Q7). ⭑ The tests are §100.5's T9 to T12 and §101's T15; T13, D84's T9 restated, is in place above. ⭐ And §104's T16 and
// T17 (round 2, answer 5), at its end: the export step taking the role.
describe('⭐⭐ L17b7c (D101; REG-D-211 (2), (3)) — D84’s fourth role: the Unsticking Agent, shown, approved and called once, then the stop', () => {
	const paid = { JPWB_D84_PAID: '1' };
	/** The round the case step read, by its opening verdict. */
	const roundIdOf = (folder: string): string => String(readJson<{ reading: { roundId: string } }>(join(folder, D84_LAYOUT.case))?.reading.roundId);
	/** A unit's recorded conversation in a helper's copy, `.jpwb/record/<slug>--<unit id>.md`, its slug the title in lower case (this file's titles). */
	const recordOf = (title: string, id: string): string => `.jpwb/record/${title.toLowerCase()}--${id}.md`;
	/** The roles' folders a measurement folder holds: what has been shown. */
	const rolesIn = (folder: string): string[] => (existsSync(join(folder, D84_LAYOUT.roles)) ? readdirSync(join(folder, D84_LAYOUT.roles)).sort() : []);
	/** The open recurrences recorded over a unit, by their evidence. */
	const recurrencesOver = (pwuId: string): unknown[] =>
		listByType(getEngine(), 'ASSURANCE_OBSERVATION')
			.filter((o) => o.state.findingCode === 'KNOWN_FAILURE_RECURRENCE' && o.state.disposition === 'OPEN')
			.filter((o) => ((o.state.subjectObjectIds as string[] | undefined) ?? []).includes(pwuId))
			.map((o) => o.state.evidenceIds);

	it('⛔ RED FIRST — L17b7c T9 (D101): the fourth role, after the Historian records a recurrence — the Unsticking Agent shown in roles/4-unsticking (its task text, its executor, and its copy holding the recorded conversations of the rejected unit and of the units the recurrence names), approved and called once against the stand-in, its seam checked, its step-back recorded as the stage records it; then the stop', async () => {
		const c = await ninthRunCase();
		const { deps } = driverDeps();
		const folder = measurementFolderFor(c.ids.verification);
		// ⭑ The recurrence cites the round's verdict and Source by its bare id, each given: it names Verification and Source.
		const fake = fakeTransports({ historian: () => recurringHistorian(roundIdOf(folder), c.ids.source), diagnosis: diagnosisNaming(c.ids.source) });
		const step = stepper(folder, hostOver(deps, fake.transports));
		expect((await step('case')).ok && (await step('policy')).ok, 'arrangement: the case and the policy').toBe(true);
		for (const role of ['writer', 'hypothesizer', 'historian'] as const) await prepareApproveCall(step, folder, role);
		const roundId = roundIdOf(folder);
		expect(recurrencesOver(c.ids.verification), 'arrangement: the Historian’s recurrence is recorded open, citing the round’s verdict and Source').toEqual([[roundId, c.ids.source]]);

		const shown = await step('prepare', { JPWB_D84_ROLE: 'unsticking' });

		expect(shown.ok, `the Unsticking Agent is not shown — ${shown.said.join('\n')}`).toBe(true);
		const at = roleFolderOf(folder, 'unsticking');
		expect(relative(folder, at).split(sep).join('/'), 'the fourth role’s folder is not roles/4-unsticking (the lead’s §101 ruling Q4)').toBe('roles/4-unsticking');
		const files = tree(join(at, D84_LAYOUT.shown));
		expect([...files.keys()].filter((p) => !p.startsWith('copy/')).sort(), 'the Unsticking Agent is shown more, or less, than its copy, its task text and its executor').toEqual([
			'executor.json',
			'task.txt'
		]);
		expect(files.get('task.txt')?.toString('utf8').startsWith('You are the Unsticking Agent of the assurance stage'), 'its task text is not the Unsticking Agent’s prompt').toBe(true);
		const executor = JSON.parse(files.get('executor.json')?.toString('utf8') ?? '{}') as { modelId?: unknown; session?: unknown };
		expect([executor.modelId, String(executor.session).includes('durable')], 'its executor is not the model and the durable session the stage opens Pi with').toEqual([
			'faux/model',
			true
		]);
		expect(
			[...files.keys()].filter((p) => p.startsWith('copy/.jpwb/record/')).sort(),
			'its copy does not hold the recorded conversations of the rejected unit and of the units the recurrence names, and those alone'
		).toEqual([`copy/${recordOf('Source', c.ids.source)}`, `copy/${recordOf('Verification', c.ids.verification)}`].sort());
		expect(shownOf(folder, 'unsticking'), 'its manifest is not the sha256 of what it shows').toEqual(manifestOfTree(files));
		// ⭐ L17b7c round 4 (the lead's §108.3, answer 1; `REG-D-212` (2)) — ~~`await approveCall(step, folder, 'unsticking');`~~: the fourth role's call is
		// T9's subject, so it is approved by the step, an arrangement still, then called by the step, and the call step's outcome is held by a check of
		// T9's own, its message the step's said lines, before T9's other checks of the call.
		const approved = await step('approve', { JPWB_D84_ROLE: 'unsticking', JPWB_D84_MANIFEST_SHA256: shownOf(folder, 'unsticking').sha256, JPWB_D84_WORDS: 'Approved as shown.' });
		expect(approved.ok, `arrangement: the unsticking is approved — ${approved.said.join('\n')}`).toBe(true);

		const called = await step('call', { JPWB_D84_ROLE: 'unsticking', JPWB_D84_PAID: '1' });

		expect(called.ok, `the Unsticking Agent’s call step is not ok — ${called.said.join('\n')}`).toBe(true);
		expect([fake.sent.opens, fake.sent.pi.length], 'Pi was not opened and turned once for the Unsticking Agent, after the Hypothesizer').toEqual([2, 2]);
		const sent = fake.sent.pi[1];
		expect(sent?.text, 'its call did not send the task text it showed').toBe(files.get('task.txt')?.toString('utf8'));
		expect(hexOf(sent?.copy ?? new Map()), 'its call did not open Pi in the copy it showed').toEqual(hexOf(under(files, 'copy/')));
		const call = readJson<CallRecord>(join(at, D84_LAYOUT.call));
		expect(
			[call?.checkedAtSeam, call?.approvedManifestSha256, call?.outcome?.part, call?.outcome?.status],
			'its call record does not say it was checked at its seam, approved as shown, and its step-back recorded'
		).toEqual([true, shownOf(folder, 'unsticking').sha256, STAGE_PART.STEP_BACK, 'recorded']);
		expect(
			stageRecordsIn(getEngine())
				.filter((r) => r.roundId === roundId && r.part === STAGE_PART.STEP_BACK)
				.map((r) => [r.artifactId, r.status]),
			'its step-back is not recorded in the round, once, as the stage records it'
		).toEqual([[call?.outcome?.artifactId, 'recorded']]);
		expect(
			listByType(getEngine(), 'MODEL_EXCHANGE')
				.filter((x) => x.state.invokerId === HELPER_INVOKER.unsticking)
				.map((x) => x.state.subjectObjectId),
			'its exchange is not recorded once, its subject the round'
		).toEqual([roundId]);
		expect(existsSync(join(folder, D84_STOPPED)), 'the driver did not stop after the Unsticking Agent').toBe(true);
	});

	// ⭑ Its own bound: two cases, each its own Undertaking and measurement folder.
	it('⛔ RED FIRST — L17b7c T10 (D101): the Unsticking Agent refused, naming why, and nothing shown — before the Historian’s call; where the round holds its step-back already; and where the Historian recorded no open recurrence, no stop written then (Q5)', async () => {
		// ── The ninth run's case, its Historian recording a recurrence: before the Historian's call; then with the round's step-back recorded.
		const c = await ninthRunCase();
		const { deps } = driverDeps();
		const folder = measurementFolderFor(c.ids.verification);
		const fake = fakeTransports({ historian: () => recurringHistorian(roundIdOf(folder)), diagnosis: diagnosisNaming(c.ids.source) });
		const step = stepper(folder, hostOver(deps, fake.transports));
		expect((await step('case')).ok && (await step('policy')).ok, 'arrangement: the case and the policy').toBe(true);
		for (const role of ['writer', 'hypothesizer'] as const) await prepareApproveCall(step, folder, role);

		const early = await step('prepare', { JPWB_D84_ROLE: 'unsticking' });

		expect.soft([early.ok, early.said.join('\n')], 'the Unsticking Agent is not refused before the Historian’s call, naming why').toEqual([
			false,
			"the historian has not been called: each role is given the earlier roles' real answers, so the unsticking waits for it (REG-D-189 (1))"
		]);
		expect.soft(rolesIn(folder), 'a showing refused before the Historian’s call wrote something').toEqual(['1-writer', '2-hypothesizer']);
		await prepareApproveCall(step, folder, 'historian');
		const roundId = roundIdOf(folder);
		expect(recurrencesOver(c.ids.verification).length, 'arrangement: the Historian’s recurrence is recorded open').toBe(1);
		// ⭑ The round's step-back, recorded by the stage's own recorder of a part, as a press of the stage would have recorded it.
		const held = await recordStagePart(deps, {
			part: STAGE_PART.STEP_BACK,
			roundId,
			undertakingId: c.u.undertakingId,
			unitId: c.ids.verification,
			bytes: STEP_BACK,
			status: 'recorded',
			producedBy: { actorId: 'model:faux/model', actorType: 'AGENT', displayName: 'Unsticking Agent' },
			limitations: []
		});
		expect('artifactId' in held ? 'recorded' : held.refusedBecause, 'arrangement: the round’s step-back is recorded').toBe('recorded');
		const heldId = 'artifactId' in held ? held.artifactId : '(none)';

		const heldBack = await step('prepare', { JPWB_D84_ROLE: 'unsticking' });

		expect.soft([heldBack.ok, heldBack.said.join('\n')], 'the Unsticking Agent is not refused where the round holds its step-back already, in the stage’s words').toEqual([
			false,
			`the round has its step-back already (${heldId}, recorded): a round keeps its one step-back (design D73)`
		]);
		expect.soft(rolesIn(folder), 'a showing refused where the round holds its step-back wrote something').toEqual(['1-writer', '2-hypothesizer', '3-historian']);

		// ── Another case, its Historian recording no recurrence.
		const quiet = await ninthRunCase();
		const quietFolder = measurementFolderFor(quiet.ids.verification);
		const quietStep = stepper(quietFolder, hostOver(driverDeps().deps, fakeTransports({ historian: quietHistorian, diagnosis: diagnosisNaming(quiet.ids.source) }).transports));
		expect((await quietStep('case')).ok && (await quietStep('policy')).ok, 'arrangement: the other case and the policy').toBe(true);
		for (const role of ['writer', 'hypothesizer', 'historian'] as const) await prepareApproveCall(quietStep, quietFolder, role);
		expect(recurrencesOver(quiet.ids.verification), 'arrangement: the other case’s Historian recorded a recurrence').toEqual([]);

		const none = await quietStep('prepare', { JPWB_D84_ROLE: 'unsticking' });

		expect.soft([none.ok, none.said.join('\n')], 'the Unsticking Agent is not refused where the Historian recorded no open recurrence, in the stage’s words').toEqual([
			false,
			'the round has no open KNOWN_FAILURE_RECURRENCE observation (design D75)'
		]);
		expect.soft(rolesIn(quietFolder), 'a showing refused where the round holds no recurrence wrote something').toEqual(['1-writer', '2-hypothesizer', '3-historian']);
		expect.soft(existsSync(join(quietFolder, D84_STOPPED)), 'the driver wrote its stop though its fourth role was never called, refused by its input (the lead’s §101 ruling Q5)').toBe(false);
	}, 120_000);

	it('⛔ RED FIRST — L17b7c T11 (D101; the lead’s rulings r1, Q10, as T8’s): the Unsticking Agent’s seam — the shared workspace changed between its check and its opening: Pi is never opened for it, its part is recorded failing with the seam’s words, and its call record says so', async () => {
		const c = await ninthRunCase();
		const base = driverDeps();
		const folder = measurementFolderFor(c.ids.verification);
		const fake = fakeTransports({ historian: () => recurringHistorian(roundIdOf(folder)), diagnosis: diagnosisNaming(c.ids.source) });
		// ⭑ The shared workspace as the fourth role's part asks for it once its call's attempt is reserved, every check passed: one of its files changed
		// then, as a write between the two would change it. (T8's at its Hypothesizer counts the asks; this reads the attempt, so the change lands after
		// the check whatever their count.)
		let changed = 0;
		const deps: AssuranceStageDeps = {
			...base.deps,
			sandboxOf: (undertakingId: string) => {
				if (changed === 0 && existsSync(join(roleFolderOf(folder, 'unsticking'), D84_LAYOUT.attempt))) {
					changed += 1;
					writeFileSync(join(base.shared, 'src', 'reader.ts'), 'export const read = () => "between";\n');
				}
				return base.deps.sandboxOf(undertakingId);
			}
		};
		const step = stepper(folder, hostOver(deps, fake.transports));
		expect((await step('case')).ok && (await step('policy')).ok, 'arrangement: the case and the policy').toBe(true);
		for (const role of ['writer', 'hypothesizer', 'historian'] as const) await prepareApproveCall(step, folder, role);
		const shown = await step('prepare', { JPWB_D84_ROLE: 'unsticking' });
		expect(shown.ok, `arrangement: the unsticking is shown — ${shown.said.join('\n')}`).toBe(true);
		const approved = await step('approve', { JPWB_D84_ROLE: 'unsticking', JPWB_D84_MANIFEST_SHA256: shownOf(folder, 'unsticking').sha256, JPWB_D84_WORDS: 'Approved as shown.' });
		expect(approved.ok, `arrangement: the unsticking is approved — ${approved.said.join('\n')}`).toBe(true);
		const [opens, turns] = [fake.sent.opens, fake.sent.pi.length];

		const called = await callRole('unsticking', deps, { folder, unitId: c.ids.verification, roundId: roundIdOf(folder) }, fake.transports, paid);

		expect('called' in called ? 'called' : called.refusedBecause, 'arrangement: the call was refused before its part').toBe('called');
		if (!('called' in called)) return;
		expect(changed, 'arrangement: the shared workspace did not change after the check, as the part asked for it').toBe(1);
		expect([fake.sent.opens - opens, fake.sent.pi.length - turns], 'Pi was opened, or turned, for the Unsticking Agent past the seam’s refusal').toEqual([0, 0]);
		// ⭐ AMENDED (L17b7c round 2; the lead's §104, answer 4: the opener takes the role's name, the Hypothesizer's words byte for byte) — the seam's words
		// are the Unsticking Agent's own, in the existing form (`seamRefusal`, its apostrophe ASCII as the code writes it), pinned at the start of its seam
		// refusal and of the failure its part's record carries: ~~`expect([called.called.checkedAtSeam, called.called.seamRefusal?.startsWith('D84 refused
		// the call at its transport (')], 'the call record does not say the seam refused').toEqual([false, true]);`~~
		const seamWords = "D84 refused the call at its transport (the Unsticking Agent's copy): what it would send differs from what was approved — ";
		expect(
			[called.called.checkedAtSeam, called.called.seamRefusal?.slice(0, seamWords.length)],
			'the call record does not say the seam refused, in the Unsticking Agent’s own words at its start'
		).toEqual([false, seamWords]);
		expect([called.called.outcome?.part, called.called.outcome?.status], 'its part was not recorded failing').toEqual([STAGE_PART.STEP_BACK, 'failing']);
		// ⭐ AMENDED (L17b7c round 2; §104, answer 4) — ~~`expect(String(called.called.outcome?.why ?? ''), 'its part’s record does not carry the seam’s
		// words').toContain('D84 refused the call at its transport');`~~: the part's record starts with the helper's failure (`runStageHelper`, `the
		// <role> failed: `) and then the seam's words, the Unsticking Agent's own.
		const failure = `the unsticking failed: ${seamWords}`;
		expect(String(called.called.outcome?.why ?? '').slice(0, failure.length), 'its part’s record does not start with the seam’s words, the Unsticking Agent’s own').toBe(failure);
	});

	it('⛔ RED FIRST — L17b7c T12 (D101; the lead’s §101 ruling Q8): one definition — at the Unsticking Agent’s turn in a press of the stage itself, the driver’s preparation of the fourth role, made at that moment, is the bytes the stage sends there: its copy, its task text and its executor, its manifest the sha256 of what it shows', async () => {
		const c = await ninthRunCase();
		const offer = assuranceStageOffer(getEngine(), c.ids.verification);
		if ('refusedBecause' in offer) throw new Error(`arrangement: the stage is offered — ${offer.refusedBecause}`);
		const at = { unitId: c.ids.verification, roundId: offer.roundId };
		const version = async () => VERSION;
		let seen: { readonly prepared: Awaited<ReturnType<typeof prepareRoleInto>>; readonly shown: Map<string, Buffer>; readonly sent: PiSent } | undefined;
		const pi = scriptedPi(diagnosisNaming(c.ids.source), [], []);
		const deps: AssuranceStageDeps = driverDeps({
			writerPrint: (prompt: string) =>
				devinPrint(prompt, async (_file, args) => {
					writeFileSync(flagOf(args, '--export'), JSON.stringify({ steps: [{ extra: { generation_model: 'fixture-assurance-model' } }] }));
					return { stdout: chapterAnswering(readFileSync(flagOf(args, '--prompt-file'), 'utf8')) };
				}),
			// ⭑ The driver's preparation, at the moment the Unsticking Agent's turn is reached, over the very deps the stage is pressed with; a preparation
			// that throws is kept as refused, its words with it.
			openPi: async (context, modelId, place) => {
				const session = await pi(context, modelId, place);
				return {
					...session,
					turn: async (text: string) => {
						if (text.includes('You are the Unsticking Agent')) {
							const into = fresh('t12-unsticking');
							const prepared = await prepareRoleInto('unsticking', deps, at, into, version).catch((e: unknown) => ({
								refusedBecause: `its preparation threw: ${e instanceof Error ? e.message : String(e)}`
							}));
							seen = { prepared, shown: tree(into), sent: { copy: tree(context.workspace.directoryPath ?? ''), text, modelId, place: place.kind } };
						}
						return session.turn(text);
					}
				};
			},
			// ⭑ The Historian's recurrence cites the round's verdict and Source by its bare id: the Unsticking Agent's copy holds two conversations.
			historianSpawn: (launch) => fakeAcp({ turn: [{ message: recurringHistorian(at.roundId, c.ids.source) }, { end: 'end_turn' }] }).spawn(launch),
			historianVersionOf: version
		}).deps;

		const done = await runAssuranceStage(c.ids.verification, deps);

		expect.soft('parts' in done && done.parts.map((p) => [p.part, p.status]), '⭑ CONTROL: the stage’s own press did not run its parts, the Unsticking Agent brought by the Historian’s recurrence last').toEqual([
			[STAGE_PART.CHAPTER, 'recorded'],
			[STAGE_PART.DIAGNOSIS, 'recorded'],
			[STAGE_PART.HISTORIAN, 'recorded'],
			[STAGE_PART.STEP_BACK, 'recorded']
		]);
		expect(seen, 'the stage never reached the Unsticking Agent’s turn').toBeDefined();
		if (seen === undefined) return;
		const refused = 'refusedBecause' in seen.prepared ? ` (its preparation refused: ${seen.prepared.refusedBecause})` : '';
		expect(seen.shown.get('task.txt')?.toString('utf8'), `the Unsticking Agent’s shown task text is not the turn the stage sends${refused}`).toBe(seen.sent.text);
		expect(hexOf(under(seen.shown, 'copy/')), 'the Unsticking Agent’s shown copy is not, byte for byte, the copy the stage opens Pi in').toEqual(hexOf(seen.sent.copy));
		expect(
			[...seen.sent.copy.keys()].filter((p) => p.startsWith('.jpwb/record/')).sort(),
			'arrangement: the copy the stage opens Pi in does not hold the conversations of Verification and of Source, the units the recurrence names'
		).toEqual([recordOf('Source', c.ids.source), recordOf('Verification', c.ids.verification)].sort());
		const executor = JSON.parse(seen.shown.get('executor.json')?.toString('utf8') ?? '{}') as { modelId?: unknown; session?: unknown };
		expect([executor.modelId, String(executor.session).includes('durable')], 'the Unsticking Agent’s shown executor is not the model and the place the stage opens Pi with').toEqual([
			seen.sent.modelId,
			seen.sent.place === 'DURABLE'
		]);
		expect([...seen.shown.keys()].filter((p) => !p.startsWith('copy/')).sort(), 'the Unsticking Agent is shown more, or less, than its copy, its task text and its executor').toEqual([
			'executor.json',
			'task.txt'
		]);
		expect('manifest' in seen.prepared ? seen.prepared.manifest : seen.prepared, 'the Unsticking Agent’s manifest is not the sha256 of what it shows').toEqual(manifestOfTree(seen.shown));
	});

	it('⛔ RED FIRST — L17b7c T15 (D101; the lead’s §101 ruling Q6): the Unsticking Agent’s full request, as the Hypothesizer’s — nothing of it in its folder before its call; after its call, written into its after/ by the call step, byte for byte the request Pi was sent at its turn, its sha256 the one its call recorded', async () => {
		const c = await ninthRunCase();
		const { deps } = driverDeps();
		const folder = measurementFolderFor(c.ids.verification);
		const fake = fakeTransports({ historian: () => recurringHistorian(roundIdOf(folder)), diagnosis: diagnosisNaming(c.ids.source) });
		const step = stepper(folder, hostOver(deps, fake.transports));
		expect((await step('case')).ok && (await step('policy')).ok, 'arrangement: the case and the policy').toBe(true);
		for (const role of ['writer', 'hypothesizer', 'historian'] as const) await prepareApproveCall(step, folder, role);
		const shown = await step('prepare', { JPWB_D84_ROLE: 'unsticking' });
		expect(shown.ok, `arrangement: the unsticking is shown — ${shown.said.join('\n')}`).toBe(true);
		const at = roleFolderOf(folder, 'unsticking');
		const approved = await step('approve', { JPWB_D84_ROLE: 'unsticking', JPWB_D84_MANIFEST_SHA256: shownOf(folder, 'unsticking').sha256, JPWB_D84_WORDS: 'Approved as shown.' });
		expect(approved.ok, `arrangement: the unsticking is approved — ${approved.said.join('\n')}`).toBe(true);
		expect(existsSync(join(at, D84_LAYOUT.after)), 'its full request was written before its call').toBe(false);

		const called = await step('call', { JPWB_D84_ROLE: 'unsticking', JPWB_D84_PAID: '1' });

		const request = fake.sent.requests[1] ?? '(no request sent at the Unsticking Agent’s turn)';
		expect(request, 'arrangement: the full request Pi was sent at the Unsticking Agent’s turn').toContain('You are the Unsticking Agent');
		expect(called.ok, `the call step is not ok — ${called.said.join('\n')}`).toBe(true);
		const written = join(at, D84_LAYOUT.after, 'request.json');
		expect(existsSync(written) ? readFileSync(written, 'utf8') : '(not written)', 'its full request is not written into its after/, byte for byte the request Pi was sent').toBe(request);
		expect(readJson<CallRecord>(join(at, D84_LAYOUT.call))?.requestSha256, 'its call record does not hold its full request’s sha256').toBe(sha256(request));
		expect(called.said.join('\n'), 'the call step does not name the sha256 of the request it wrote').toContain(`sha256 ${sha256(request)}`);
		expect(holding(folder, REQUEST_MARK).sort(), 'a full request is anywhere but its role’s after/').toEqual(['roles/2-hypothesizer/after/request.json', 'roles/4-unsticking/after/request.json']);
	});

	// ⭐⭐ L17b7c round 2 — the lead's §104, answer 5 (D101; the lead's §101 ruling Q6): THE EXPORT STEP TAKES THE ROLE by `JPWB_D84_ROLE`, as the other
	// steps do, and writes the full request of a role called on Pi alone — the Hypothesizer's or the Unsticking Agent's — where its call step could not.
	// T16: a role not called on Pi refused, in the lead's words, and nothing written. T17: the Unsticking Agent's request written into its own after/, the
	// Hypothesizer's after/ untouched.
	/**
	 * ⭐ L17b7c round 2 (§104, answer 5) — the ninth run's case, its first three roles called, the Hypothesizer's call step unable to write its full
	 * request: while a call step runs `losing`, the content store answers nothing for a key the call writes, as a store that lost them would (the arrangement
	 * of the export step's test, `D84 (r2, (7))`, above). Its call record stands, and its request waits in the copy's content store for the export step.
	 */
	async function hypothesizersRequestWaiting() {
		const c = await ninthRunCase();
		const { deps } = driverDeps();
		let armed = false;
		const written = new Set<string>();
		const store = new Proxy(deps.store, {
			get: (target, property) => {
				if (property === 'put')
					return async (...a: Parameters<typeof target.put>) => {
						const ref = await target.put(...a);
						if (armed) written.add(ref.storageKey);
						return ref;
					};
				if (property === 'get') return async (key: string) => (armed && written.has(key) ? undefined : target.get(key));
				const value: unknown = Reflect.get(target, property, target);
				return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
			}
		});
		const folder = measurementFolderFor(c.ids.verification);
		const fake = fakeTransports({ historian: () => recurringHistorian(roundIdOf(folder)), diagnosis: diagnosisNaming(c.ids.source) });
		const step = stepper(folder, hostOver({ ...deps, store }, fake.transports));
		/** A role shown and approved, then its call step run with the content store losing what the call writes: the call step's outcome. */
		const losing = async (role: D84Role) => {
			const shown = await step('prepare', { JPWB_D84_ROLE: role });
			expect(shown.ok, `arrangement: the ${role} is shown — ${shown.said.join('\n')}`).toBe(true);
			const approved = await step('approve', { JPWB_D84_ROLE: role, JPWB_D84_MANIFEST_SHA256: shownOf(folder, role).sha256, JPWB_D84_WORDS: 'Approved as shown.' });
			expect(approved.ok, `arrangement: the ${role} is approved — ${approved.said.join('\n')}`).toBe(true);
			written.clear();
			armed = true;
			try {
				return await step('call', { JPWB_D84_ROLE: role, JPWB_D84_PAID: '1' });
			} finally {
				armed = false;
			}
		};
		expect((await step('case')).ok && (await step('policy')).ok, 'arrangement: the case and the policy').toBe(true);
		await prepareApproveCall(step, folder, 'writer');
		const hypothesizer = await losing('hypothesizer');
		const its = roleFolderOf(folder, 'hypothesizer');
		expect(
			[hypothesizer.ok, existsSync(join(its, D84_LAYOUT.call)), existsSync(join(its, D84_LAYOUT.after)), hypothesizer.said.join('\n').includes('not in the content store')],
			'arrangement: the Hypothesizer’s call step wrote its full request, its call record does not stand, or the step does not name why'
		).toEqual([false, true, false, true]);
		await prepareApproveCall(step, folder, 'historian');
		return { c, folder, fake, step, losing };
	}

	it('⛔ RED FIRST — L17b7c T16 (D101; the lead’s §101 ruling Q6, §104 answer 5): the export step refuses a role not called on Pi — JPWB_D84_ROLE naming the writer, and the Historian — in the lead’s words, and writes nothing; ⭑ CONTROL: the export step naming the Hypothesizer writes its full request, which waited', async () => {
		const s = await hypothesizersRequestWaiting();
		const calls = s.fake.calls();
		for (const role of ['writer', 'historian'] as const) {
			const before = tree(s.folder);

			const exported = await s.step('export', { JPWB_D84_ROLE: role });

			expect([exported.ok, exported.said.join('\n')], `the export step did not refuse the ${role}, a role not called on Pi, in the lead’s words`).toEqual([
				false,
				`the ${role} is not called on Pi: the export step writes the full request of the Hypothesizer or the Unsticking Agent alone (D84; D101)`
			]);
			expect(hexOf(tree(s.folder)), `the export step naming the ${role} wrote something`).toEqual(hexOf(before));
		}
		expect(s.fake.calls(), 'the export step ran a program').toBe(calls);
		const control = await s.step('export', { JPWB_D84_ROLE: 'hypothesizer' });
		expect([control.ok, holding(s.folder, REQUEST_MARK)], '⭑ CONTROL: the export step naming the Hypothesizer did not write its full request, which waited').toEqual([
			true,
			['roles/2-hypothesizer/after/request.json']
		]);
	});

	it('⛔ RED FIRST — L17b7c T17 (D101; the lead’s §101 ruling Q6, §104 answer 5): the export step naming the Unsticking Agent writes its full request alone into its after/, where its call step did not — byte for byte the request Pi was sent at its turn, its sha256 the one its call recorded — and does not touch the Hypothesizer’s after/', async () => {
		const s = await hypothesizersRequestWaiting();
		const called = await s.losing('unsticking');
		const at = roleFolderOf(s.folder, 'unsticking');
		expect(
			[called.ok, existsSync(join(at, D84_LAYOUT.call)), existsSync(join(at, D84_LAYOUT.after)), called.said.join('\n').includes('not in the content store')],
			'arrangement: the Unsticking Agent’s call step wrote its full request, its call record does not stand, or the step does not name why'
		).toEqual([false, true, false, true]);
		const request = s.fake.sent.requests[1] ?? '(no request sent at the Unsticking Agent’s turn)';
		expect(request, 'arrangement: the full request Pi was sent at the Unsticking Agent’s turn').toContain('You are the Unsticking Agent');
		expect(readJson<CallRecord>(join(at, D84_LAYOUT.call))?.requestSha256, 'arrangement: its call record does not hold its full request’s sha256').toBe(sha256(request));
		const hypothesizer = tree(roleFolderOf(s.folder, 'hypothesizer'));
		const calls = s.fake.calls();

		const exported = await s.step('export', { JPWB_D84_ROLE: 'unsticking' });

		expect([exported.ok, exported.said.join('\n')], 'the export step did not write the Unsticking Agent’s full request, naming its sha256').toEqual([
			true,
			`its full request is written into after/: sha256 ${sha256(request)}`
		]);
		const written = join(at, D84_LAYOUT.after, 'request.json');
		expect(existsSync(written) ? readFileSync(written, 'utf8') : '(not written)', 'its full request is not written into its after/, byte for byte the request Pi was sent').toBe(request);
		expect(hexOf(tree(roleFolderOf(s.folder, 'hypothesizer'))), 'the export step touched the Hypothesizer’s folder').toEqual(hexOf(hypothesizer));
		expect(holding(s.folder, REQUEST_MARK), 'a full request is anywhere but the Unsticking Agent’s after/').toEqual(['roles/4-unsticking/after/request.json']);
		expect(s.fake.calls(), 'the export step ran a program').toBe(calls);
	});
});

/**
 * ⭐ L17c-1 (`REG-F-662`) — every link and file under `root`, walked WITHOUT FOLLOWING A LINK: each by its `/`-separated path, in name order, a file with its
 * text. A junction is a link to `lstat` (the lead's junction ruling, its measurement), so it is named, never entered; `tree` above would read it as a file.
 */
function walkedWithoutFollowing(root: string): { readonly links: string[]; readonly files: { readonly path: string; readonly text: string }[] } {
	const links: string[] = [];
	const files: { path: string; text: string }[] = [];
	const visit = (dir: string, rel: string): void => {
		for (const name of readdirSync(dir).sort((x, y) => Number(x > y) - Number(x < y))) {
			const full = join(dir, name);
			const path = rel === '' ? name : `${rel}/${name}`;
			const stat = lstatSync(full);
			if (stat.isSymbolicLink()) links.push(path);
			else if (stat.isDirectory()) visit(full, path);
			else files.push({ path, text: readFileSync(full, 'utf8') });
		}
	};
	visit(root, '');
	return { links, files };
}

// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — `REG-F-662` (the lead's junction ruling, part 1; the lead's answer 1 to round 1b: T5b) — D84 SHOWS A ROLE ON PI
// THE COPY ITS HELPER IS OPENED IN, SO THE SAME RULE HOLDS THERE: A LINK IN THE SHARED WORKSPACE IS LEFT OUT. D84's preparation of a role called on Pi
// (`prepareRoleInto` → `prepareHypothesizer` → `piRoleShown`) makes the copy it shows by `helperCopyOf`, whose `cpSync` follows a Windows junction (the
// ruling's measurement A): the showing held the outside folder's file, for the person to approve and the role to be given. The junction is made in this
// file's own temporary folder (`TMP`, removed after all), from the case's shared workspace to a folder beside it, outside it; the showing is walked
// without following any link. ⭑ ITS CONTROL is the showing tests above, unchanged (T1, T12 and their kind): the Hypothesizer's and the Unsticking
// Agent's copies, byte for byte the copies the stage opens Pi in. What the stage records of a link left out — the helper's limitations, recorded by the
// stage's own part — is held where the helper is (`stage-helper-run.test.ts`), not here.
describe('⭐⭐ L17c-1 (REG-F-662) — D84’s showing of a role on Pi leaves a link in the shared workspace out of the copy it shows', () => {
	it('⛔ RED FIRST — L17c-1 (REG-F-662): D84’s preparation of the Hypothesizer over a shared workspace holding a junction to a folder outside it shows no entry at or under copy/src/outside-link and none of the outside folder’s content', async () => {
		const OUTSIDE_TEXT = 'outside the shared workspace';
		const c = await ninthRunCase();
		const offer = assuranceStageOffer(getEngine(), c.ids.verification);
		if ('refusedBecause' in offer) throw new Error(`arrangement: the stage is offered — ${offer.refusedBecause}`);
		const at = { unitId: c.ids.verification, roundId: offer.roundId };
		const { deps, shared } = driverDeps();
		const outside = fresh('t5b-outside');
		writeFileSync(join(outside, 'secret.txt'), OUTSIDE_TEXT);
		const link = join(shared, 'src', 'outside-link');
		symlinkSync(outside, link, 'junction');
		expect(lstatSync(link).isSymbolicLink(), 'arrangement: the junction is a link to lstat, as the ruling measured').toBe(true);
		const into = fresh('t5b-hypothesizer');

		const prepared = await prepareRoleInto('hypothesizer', deps, at, into, async () => VERSION).catch((e: unknown) => ({ threw: e }));

		// ⚠ NO MESSAGE QUOTES A PATH, A REASON OR AN ENTRY: a link's manifest entry holds its target, the temp folder's path, and so the account's name; a
		// failure's first line is quoted where the mutants are recorded.
		expect('manifest' in prepared, 'the Hypothesizer was not prepared, or its preparation threw').toBe(true);
		const shown = walkedWithoutFollowing(into);
		expect(shown.files.some((f) => f.path === 'copy/src/reader.ts'), 'arrangement: the shown copy holds the shared workspace’s own file').toBe(true);
		const atTheLink = (path: string): boolean => path === 'copy/src/outside-link' || path.startsWith('copy/src/outside-link/');
		expect
			.soft('manifest' in prepared ? prepared.manifest.entries.filter((e) => atTheLink(e.path)).length : -1, 'the manifest lists an entry at or under copy/src/outside-link')
			.toBe(0);
		expect.soft([...shown.links, ...shown.files.map((f) => f.path)].filter(atTheLink).length, 'the shown folder holds an entry at or under copy/src/outside-link').toBe(0);
		expect.soft(shown.files.filter((f) => f.text.includes(OUTSIDE_TEXT)).length, 'the shown folder holds the outside folder’s content').toBe(0);
	});
});

// ── ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2b — design D106 (3) (`REG-D-231`) — T11: THE HISTORIAN'S PART NEVER THROWS, SO D84'S DRIVER WRITES ITS CALL
// RECORD. D84's driver records the part's outcome in its call record, written once after the part returns (`d84-roles.ts` 587 to 600); at `6fa6e5c2` a
// part that throws out of its catch (`historian-part.ts` 634) throws out of `callRole` (`d84-roles.ts` 580), its attempt reserved (569 to 573) and no call record written.
// ⭑ THE ARRANGEMENT is L17b4's Historian call (`historianShown` and `historianCalled`, in its describe above, 1493 to 1524): the ninth run's case, its case
// and policy steps, the writer and the Hypothesizer called, the Historian shown and approved, then called by `callRole` with the flag set — its answer
// recording no recurrence (`quietHistorian`), and the driver's deps given the seam they hold for the stage's batches (`driverDeps`' `runSteps`): the batch
// that records the Historian's part throws, whatever its status (T7's), every other dispatched.
describe('⭐⭐ L17c-2b (D106 (3); `REG-D-231`) — D84’s driver writes the Historian’s call record though its part’s records cannot be written', () => {
	it('⛔ RED FIRST — L17c-2b (D106 (3)): D84’s driver, its Historian’s assessment committed and both its record’s batch and its failing record’s batch throwing, writes its call record, its outcome the part failing with both throws named', async () => {
		const c = await ninthRunCase();
		const thrown: string[] = [];
		const { deps } = driverDeps({
			runSteps: (steps) => {
				const at = steps.find((s) => s[0] === 'RecordArtifact' && (s[3] as { artifactType?: unknown }).artifactType === STAGE_PART.HISTORIAN);
				if (at === undefined) return runStepsHere(steps);
				const words = `the store cannot write the Historian’s ${String((at[3] as { status?: unknown }).status)} record (throw ${thrown.length + 1}), for the case`;
				thrown.push(words);
				throw new Error(words);
			}
		});
		const folder = measurementFolderFor(c.ids.verification);
		const fake = fakeTransports({ historian: quietHistorian, diagnosis: diagnosisNaming(c.ids.source) });
		const step = stepper(folder, hostOver(deps, fake.transports));
		expect((await step('case')).ok && (await step('policy')).ok, 'arrangement: the case and the policy').toBe(true);
		await prepareApproveCall(step, folder, 'writer');
		await prepareApproveCall(step, folder, 'hypothesizer');
		const shown = await step('prepare', { JPWB_D84_ROLE: 'historian' });
		expect(shown.ok, `arrangement: the Historian is shown — ${shown.said.join('\n')}`).toBe(true);
		const approved = await step('approve', {
			JPWB_D84_ROLE: 'historian',
			JPWB_D84_MANIFEST_SHA256: shownOf(folder, 'historian').sha256,
			JPWB_D84_WORDS: 'Approved as shown.'
		});
		expect(approved.ok, 'arrangement: the Historian is approved').toBe(true);
		const roundId = readJson<{ reading: { roundId: string } }>(join(folder, D84_LAYOUT.case))!.reading.roundId;

		const called = await callRole('historian', deps, { folder, unitId: c.ids.verification, roundId }, fake.transports, { JPWB_D84_PAID: '1' }).then(
			(done) => ({ done }),
			(e: unknown) => ({ thrown: e instanceof Error ? e.message : String(e) })
		);

		expect(thrown.length, 'arrangement: the Historian’s record’s batch and its failing record’s batch did not each throw').toBe(2);
		expect(
			listByType(getEngine(), 'ASSURANCE_ASSESSMENT').filter(
				(a) => a.state.assurancePolicyId === HISTORIAN_POLICY_ID && ((a.state.subjectObjectIds as string[] | undefined) ?? []).includes(c.ids.verification)
			).length,
			'arrangement: the Historian’s assessment is not committed, once'
		).toBe(1);
		// ⛔ Red at `6fa6e5c2`: the part throws at `historian-part.ts` 634, out of `historianPart` and `callRole` (`d84-roles.ts` 580), before the call record is written (587 to 600).
		expect('thrown' in called ? `it rejected: ${called.thrown}` : 'it resolved', 'the driver’s call of the Historian did not resolve').toBe('it resolved');
		const kept = readJson<CallRecord>(join(roleFolderOf(folder, 'historian'), D84_LAYOUT.call));
		expect.soft(kept === undefined ? 'no call record' : 'its call record', 'the copy holds no call record of the Historian').toBe('its call record');
		expect
			.soft([kept?.outcome?.part, kept?.outcome?.status, kept?.outcome?.artifactId], 'the call record’s outcome is not the Historian’s part failing, with no record')
			.toEqual([STAGE_PART.HISTORIAN, 'failing', undefined]);
		expect.soft(kept?.outcome?.why ?? '', 'the call record’s outcome does not name the first throw').toContain(`: ${thrown[0] ?? '(none)'}`);
		expect
			.soft(kept?.outcome?.why ?? '', 'the call record’s outcome does not name the second throw')
			.toContain(`; and its record could not be written: ${thrown[1] ?? '(none)'}`);
	});
});
