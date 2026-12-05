// ⭐ `JAN-SELREV` SR-1 (D5) — A MODEL STEP IS REFUSED BEFORE PAID WORK WHEN THE REVIEWER'S CONFIGURATION IS INVALID.
//
// ⛔ WHAT WAS WRONG (`REG-F-457` G3, G5). `beginExecute` had no reviewer preflight: a misconfigured reviewer was found
// only when the work product reached its floor, AFTER the executor had been opened and paid for. And when the fault
// was devin's missing model, `createFloorRegistry` THREW at build, out of the step's try/finally — which has no catch —
// so the action failed with the plan started and the step RUNNING.
//
// ⭑ WHAT MUST HOLD. For a MODEL step, the selector is asked after the step's discharge is known and before the
// dispatch batch: on a refusal the action fails with the guidance, NOTHING is dispatched and the executor is never
// opened, so the work unit stays as it was. A TRANSFORMATION step runs no reviewer and is never refused.
//
// ⛔ HERMETIC. The refused arrangement names devin with no model, PATH finds no program, and the executor seam is
// ~~spied rather than replaced~~ replaced by one that opens the fixture whatever it is handed (`JAN-SELRES` §4.3) — so
// the fixture executor is what would run, and nothing real can.
import { vi } from 'vitest';

vi.hoisted(() => {
	process.env.RPH_DEMO_MODE = 'test';
});

// ⭐ `JAN-SELRES` RS-1 (design §4.3) — AND WHATEVER IS OPENED IS THE FIXTURE. The executor now keys on the SELECTION the
// route asks for in the host's mode, so the server-mode limb below configures a valid executor; were the reviewer's
// refusal ever skipped there, the step would open it — and it must open the fixture, never a real agy or Pi.
vi.mock('./model.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./model.js')>();
	return {
		...actual,
		getExecutionSession: vi.fn((_selection: Parameters<typeof actual.getExecutionSession>[0]) =>
			actual.getExecutionSession({ kind: 'STAND_IN' })
		)
	};
});

// ⭑ THE PREFLIGHTS' MODE, SWITCHABLE ALONE. `isTestMode()` answers a constant read at load (`workbench.ts`), so the
// server-mode limb below switches only what `beginExecute` hands the reviewer preflight and the executor selector.
// Nothing else moves with it: the reset and the id sequence key on their own load-time constant. ~~the fixture executor
// keys on its own load-time constant (`execution/model.ts`)~~ — ⭐ `JAN-SELRES` D4: no longer; `model.ts`'s `TEST_MODE`
// is gone, and the executor is what the selector answers in the mode handed to it.
vi.mock('../workbench.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../workbench.js')>();
	return { ...actual, isTestMode: vi.fn(actual.isTestMode) };
});

import {
	getObject,
	listPwus,
	listPwuTypes,
	SEED_PWA,
	SEED_UNDERTAKING
} from '@janumipwb/rph-engine';
// ⭐ L17b8b round 3 (D103) — the store the app's engine reads, its class: a link no command writes is written into it by hand (`engineStoreByHand`).
import { SqliteStorageAdapter } from '@janumipwb/rph-persistence';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { actions } from '../../../routes/undertakings/[id]/+page.server.js';
import { actions as undertakings } from '../../../routes/undertakings/+page.server.js';
import { noProgramsDirectory } from '../assurance/no-programs.testing.js';
import { dispatch, getEngine, isTestMode, mintUiId, resetEngine } from '../workbench.js';
import { getExecutionSession } from './model.js';

type ActionEvent = Parameters<typeof actions.beginExecute>[0];

const event = (action: string, fields: Readonly<Record<string, string>>): ActionEvent => {
	const form = new FormData();
	for (const [k, v] of Object.entries(fields)) form.set(k, v);
	return {
		request: new Request(`http://localhost/undertakings/${SEED_UNDERTAKING}?/${action}`, {
			method: 'POST',
			body: form
		}),
		params: { id: SEED_UNDERTAKING }
	} as unknown as ActionEvent;
};

const RISK = {
	'risk.consequence': 'HIGH',
	'risk.uncertainty': 'MEDIUM',
	'risk.irreversibility': 'LOW',
	'risk.securitySensitivity': 'LOW',
	'risk.regulatoryExposure': 'NONE'
};

/**
 * A work unit whose type SAYS a model does its work, with an armed prompt — the e2e's own arrangement, driven through
 * the same commands and the same Undertaking action: a PWA authored and published, then instantiated, so the work
 * unit belongs to the Undertaking bound to its type's PWA (`RPH-CON-009`).
 */
async function modelWorkUnit(): Promise<string> {
	const pwaId = mintUiId('pwa');
	const typeId = mintUiId('pwut');
	const steps: readonly [string, string, string, Record<string, unknown>][] = [
		[
			'CreatePwa',
			'PROFESSIONAL_WORK_ARCHITECTURE',
			pwaId,
			{
				pwaId,
				name: 'Executable Operations PWA',
				description: 'A PWA whose root type is discharged by a model.',
				domain: 'logistics',
				version: '0.1.0'
			}
		],
		[
			'DefinePwuType',
			'PWU_TYPE',
			typeId,
			{
				pwuTypeId: typeId,
				pwaId,
				pwuKind: 'ROUTE_ASSESSMENT',
				name: 'Route Assessment',
				purpose: 'Assess the route',
				isRoot: true,
				permittedChildTypeIds: [],
				requiredInputs: [],
				requiredOutputs: [],
				requiredAssurancePolicyIds: [],
				workDischarge: 'MODEL',
				promptTemplate: {
					templateText: 'Assess {subject}.',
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
	const created = (await undertakings.create(
		event('create', { name: 'Execution Demo', pwaId, ...RISK }) as never
	)) as { created?: string; data?: { error?: string } };
	expect(
		created.created,
		`arrangement: the Undertaking — ${created.data?.error ?? ''}`
	).toBeDefined();
	const unit = listPwus(getEngine(), created.created!).find((p) => p.state.pwuTypeId === typeId);
	expect(unit, 'arrangement: the MODEL work unit was not instantiated').toBeDefined();
	return unit!.id;
}

/** A work unit of `pwuTypeId` in the seeded Undertaking, proposed through the page's own action. */
async function proposePwu(pwuTypeId: string, title: string): Promise<string> {
	const r = (await actions.proposePwu(event('proposePwu', { pwuTypeId, title, ...RISK }))) as {
		proposed?: string;
		data?: { error?: string };
	};
	expect(
		r.proposed,
		`arrangement: the work unit was not proposed — ${r.data?.error ?? ''}`
	).toBeDefined();
	return r.proposed!;
}

const eventCount = () => getEngine().readAllEvents().length;

beforeEach(() => {
	resetEngine('reference');
	vi.mocked(getExecutionSession).mockClear();
	vi.stubEnv('PATH', noProgramsDirectory());
	for (const v of [
		'JPWB_ASSURANCE_TOOL',
		'JPWB_ASSURANCE_MODEL',
		'JPWB_JUDGE_MODEL',
		'JPWB_EXECUTOR'
	])
		vi.stubEnv(v, undefined);
	// ⭑ THE REFUSED CONFIGURATION, unless a case says otherwise: the selected tool named, its model not — `REG-F-457`
	// G3's own arrangement.
	vi.stubEnv('JPWB_ASSURANCE_TOOL', 'devin');
});
afterEach(() => {
	vi.unstubAllEnvs();
	// Back to the real answer — a `vi.fn(impl)` resets to `impl`.
	vi.mocked(isTestMode).mockReset();
});

describe('⭐ D5 — beginExecute asks the reviewer selector before it dispatches a MODEL step', () => {
	const REFUSED: readonly { readonly tool: string; readonly names: string }[] = [
		{ tool: 'devin', names: "'devin' has no model: JPWB_ASSURANCE_MODEL is not set" },
		{
			tool: 'pi',
			names: "The reviewing tool 'pi' (JPWB_ASSURANCE_TOOL) declares the ASSURANCE role"
		}
	];
	for (const c of REFUSED)
		it(`⛔ a refused reviewer (${c.tool}) refuses the model step: the guidance is returned, nothing is dispatched, the executor is never opened`, async () => {
			vi.stubEnv('JPWB_ASSURANCE_TOOL', c.tool);
			const pwuId = await modelWorkUnit();
			const before = eventCount();

			const result = (await actions.beginExecute(event('beginExecute', { pwuId }))) as {
				status?: number;
				data?: { error?: string };
			};

			expect(
				result.data?.error ?? '',
				'the step was not refused with the reviewer guidance'
			).toContain(c.names);
			// ~~toContain('REG-D-119')~~ ⛔ MOVED 2026-11-07 (`JAN-EXEC` Phase 7, package Z3 — D41): the selection's rulings now.
			expect(result.data?.error).toContain('REG-D-145, REG-D-146');
			expect(result.status).toBe(400);
			expect(eventCount(), 'a refused step dispatched something').toBe(before);
			expect(
				vi.mocked(getExecutionSession),
				'the executor was opened for a refused step'
			).not.toHaveBeenCalled();
			expect(getObject(getEngine(), pwuId)?.workLifecycleState).toBe('PROPOSED');
		});

	it('⛔ OUTSIDE TEST MODE an unset tool refuses the model step — the preflight is asked in the mode the host runs in', async () => {
		// ⛔ THE MUTANT: hand the preflight `testMode: true` whatever the host's mode. In test mode it is the same call,
		// so only a server-mode answer tells the two apart: there an unset tool is a refusal, never the stand-in (D2).
		// ⭐ `JAN-SELRES` RS-1 (design §4.3) — AND THE EXECUTOR IS VALID, so the reviewer's refusal is the ONLY one here:
		// under that mutant the step is then dispatched and the executor opened, and this case reddens on those too, not
		// only on the message. (With no executor configured, the executor's own refusal would answer instead.)
		vi.stubEnv('JPWB_ASSURANCE_TOOL', undefined);
		vi.stubEnv('JPWB_EXECUTOR', 'agy');
		vi.stubEnv('JPWB_EXECUTOR_MODEL', 'fixture-executor-model');
		const pwuId = await modelWorkUnit();
		const before = eventCount();
		vi.mocked(isTestMode).mockReturnValue(false);

		const result = (await actions.beginExecute(event('beginExecute', { pwuId }))) as {
			status?: number;
			data?: { error?: string };
		};

		expect(
			result.data?.error ?? '',
			'the server-mode step was not refused for its unset tool'
		).toContain('JPWB_ASSURANCE_TOOL is not set');
		// ~~toContain('REG-D-119')~~ ⛔ MOVED 2026-11-07 (`JAN-EXEC` Phase 7, package Z3 — D41): the selection's rulings now.
		expect(result.data?.error).toContain('REG-D-145, REG-D-146');
		expect(result.status).toBe(400);
		expect(eventCount(), 'a refused step dispatched something').toBe(before);
		expect(
			vi.mocked(getExecutionSession),
			'the executor was opened for a refused step'
		).not.toHaveBeenCalled();
		expect(getObject(getEngine(), pwuId)?.workLifecycleState).toBe('PROPOSED');
	});

	it('⭑ CONTROL — a TRANSFORMATION step runs no reviewer and is never refused, under the same configuration', async () => {
		const architecture = listPwuTypes(getEngine(), SEED_PWA).find(
			(t) => t.state.name === 'Architecture Definition'
		);
		expect(architecture, 'arrangement: the seeded TRANSFORMATION type').toBeDefined();
		const pwuId = await proposePwu(architecture!.id, 'Arch Work');

		const result = (await actions.beginExecute(event('beginExecute', { pwuId }))) as {
			data?: { error?: string };
		};

		expect(result.data?.error, 'a TRANSFORMATION step was refused').toBeUndefined();
		expect(getObject(getEngine(), pwuId)?.executionState).toBe('SUCCEEDED');
		expect(vi.mocked(getExecutionSession)).not.toHaveBeenCalled();
	});
});

// ── ⭐⭐ `JAN-EXEC` Phase 7, package L17b8b — design D103, as amended 2026-12-05 (`DESIGN-data-flow-order-and-deliverable-review.md` §12.57; `REG-F-713`)
// — THE PAGE PROPOSES A UNIT UNDER THE INTENT IN FORCE ─────────────────────────────────────────────────────────────────────────────────────────
//
// ⛔ WHAT WAS WRONG (`REG-F-713`): the page's proposal of a unit takes the first unit's RECORDED Intent (`resolveIntentId`), and `ProposePwu` refuses
// a superseded Intent, so after the Intent the Undertaking's units record is superseded no unit can be added. ⭑ WHAT MUST HOLD (the lead's): the page
// proposes under the Intent in force of the Intent it finds, by the one definition (`effectiveIntentOf`). ⭑ WHY IN THIS FILE: no route test file is
// the act's own, and this file's harness already posts it — its `proposePwu` helper, the act as the page posts it, on the seeded Undertaking — and
// dispatches through the page's own `dispatch`; so the case needs no new file, and no new harness. ⭑ THE ARRANGEMENT: the seeded Undertaking, its
// Intent superseded BY HAND (D95's act is not built, package L17b8c) by a new Intent approved by the five commands an Undertaking's creation drives.
describe('⭐⭐ L17b8b (D103; REG-F-713) — the page’s proposal of a unit reads the Intent in force', () => {
	it('⛔ RED FIRST — after the Intent the seeded units record is superseded, the page proposes a new unit under the Intent that superseded it', async () => {
		const recorded = [...new Set(listPwus(getEngine(), SEED_UNDERTAKING).map((p) => String((p.state.intentId ?? '') as string)))];
		expect(recorded.length, 'arrangement: the seeded units record one Intent').toBe(1);
		const superseded = recorded[0]!;
		const old = getObject(getEngine(), superseded) ?? {};
		const inForce = mintUiId('int');
		const objective = 'The objective, amended.';
		for (const [commandType, payload] of [
			['CaptureIntent', { intentId: inForce, originatingExpression: objective, ontologyId: String(old.ontologyId), ontologyVersion: String(old.ontologyVersion) }],
			['BeginIntentDiscovery', {}],
			['ProvisionIntent', { ambiguityIds: [] }],
			[
				'FormalizeIntent',
				{
					formalizedObjective: objective,
					desiredOutcomes: [{ description: objective }],
					successConditions: [{ statement: 'The amended objective is met' }],
					nonGoals: [],
					ambiguityIds: [],
					constraintIds: [],
					stakeholderIds: []
				}
			],
			['ApproveIntent', { decisionId: mintUiId('dec'), approvedSemanticVersion: 1, approvalScope: 'full' }]
		] as const) {
			const r = dispatch(commandType, 'INTENT', inForce, payload);
			expect(r.status, `arrangement: ${commandType} — ${r.error?.message ?? ''}`).toBe('ACCEPTED');
		}
		const supersession = dispatch('SupersedeIntent', 'INTENT', superseded, { supersedingIntentId: inForce });
		expect(supersession.status, `arrangement: the supersession by hand — ${supersession.error?.message ?? ''}`).toBe('ACCEPTED');
		const architecture = listPwuTypes(getEngine(), SEED_PWA).find((t) => t.state.name === 'Architecture Definition');
		expect(architecture, 'arrangement: a seeded type to instantiate').toBeDefined();

		const proposed = (await actions.proposePwu(
			event('proposePwu', { pwuTypeId: architecture!.id, title: 'Arch Work', ...RISK })
		)) as { proposed?: string; data?: { error?: string } };

		expect(proposed.data?.error, `the page refused the proposal after the supersession — ${proposed.data?.error ?? ''}`).toBeUndefined();
		expect(
			getObject(getEngine(), proposed.proposed ?? '')?.intentId,
			'the page did not propose the unit under the Intent in force'
		).toBe(inForce);
	});
});

// ── ⭐⭐ `JAN-EXEC` Phase 7, package L17b8b, round 3 — design D103, as amended (`REG-F-713`; the lead's ruling on round 2's Q3,
// `l17b4/l17b4-facts.md` §143.2) — THE PAGE REFUSES TO PROPOSE A UNIT, SAYING WHY, WHERE THE INTENT IN FORCE CANNOT BE READ ─────────────────────────
//
// ⭑ WHAT MUST HOLD (round 2's code, `resolveIntentId` and the `proposePwu` action): where the walk from the Intent the page finds fails, the proposal
// is refused, saying why, and nothing is dispatched. ⭑ THE ARRANGEMENT: the seeded Undertaking, the Intent its units record given the state a
// supersession leaves, its link naming nothing stored, WRITTEN BY HAND into the app engine's own store: no command writes a link to nothing
// (`SupersedeIntent` refuses a successor not stored). The engine keeps its store to itself, so the store is reached once through the engine's own
// read (`engineStoreByHand`, `send-back.route.test.ts`'s, copied). Green at round 2's code; its red is shown by its mutant, the page's refusal of a
// failed walk dropped.
/** ⭐ L17b8b round 3 — an id no object is stored under. */
const NOWHERE = 'int_01ARZ3NDEKTSV4RRFFQ69G5NWZ';

/** ⭐ L17b8b round 3 — the app engine's own store, reached by hand: one read through the engine, its adapter's `loadObject` spied for that read alone. */
function engineStoreByHand(): SqliteStorageAdapter {
	const read = vi.spyOn(SqliteStorageAdapter.prototype, 'loadObject');
	try {
		getEngine().loadObject(NOWHERE);
		const [store] = read.mock.contexts;
		expect(store, 'arrangement: the engine reads its objects through a SqliteStorageAdapter').toBeInstanceOf(SqliteStorageAdapter);
		return store as SqliteStorageAdapter;
	} finally {
		read.mockRestore();
	}
}

/** ⭐ L17b8b round 3 — the state a supersession leaves on `intentId`, its link naming `successorId`, written by hand into the engine's store, past the command path. */
function intentLinkedByHand(intentId: string, successorId: string): void {
	const store = engineStoreByHand();
	const stored = store.loadObject(intentId);
	expect(stored?.objectType, `arrangement: ${intentId} is a stored INTENT`).toBe('INTENT');
	const written = store.commit({
		aggregateType: 'INTENT',
		aggregateId: intentId,
		objectType: 'INTENT',
		expectedRevision: stored!.revision,
		newRevision: stored!.revision + 1,
		newSemanticVersion: stored!.semanticVersion,
		currentState: {
			...(stored!.state as Record<string, unknown>),
			lifecycleStatus: 'SUPERSEDED',
			intentStatus: 'SUPERSEDED',
			supersedingIntentId: successorId
		},
		events: [],
		receipt: {
			commandId: `fixture-d103-${intentId}`,
			idempotencyKey: `fixture-d103-${intentId}`,
			commandType: 'FixtureSeedIntentSupersessionLink',
			targetAggregateId: intentId,
			status: 'ACCEPTED',
			producedEventIds: []
		}
	});
	expect(written.ok, `arrangement: ${intentId} written by hand`).toBe(true);
}

describe('⭐⭐ L17b8b round 3 (D103; REG-F-713) — the page refuses to propose a unit, saying why, where the Intent in force cannot be read', () => {
	it('⛔ when the Intent the seeded units record carries a link to nothing, written by hand into the engine’s store, the page refuses to propose a unit, saying why, and dispatches nothing', async () => {
		const recorded = [...new Set(listPwus(getEngine(), SEED_UNDERTAKING).map((p) => String((p.state.intentId ?? '') as string)))];
		expect(recorded.length, 'arrangement: the seeded units record one Intent').toBe(1);
		const intentId = recorded[0]!;
		expect(getObject(getEngine(), NOWHERE), 'arrangement: the link names nothing stored').toBeUndefined();
		intentLinkedByHand(intentId, NOWHERE);
		const architecture = listPwuTypes(getEngine(), SEED_PWA).find((t) => t.state.name === 'Architecture Definition');
		expect(architecture, 'arrangement: a seeded type to instantiate').toBeDefined();
		const units = listPwus(getEngine(), SEED_UNDERTAKING);
		const events = eventCount();

		const refused = (await actions.proposePwu(
			event('proposePwu', { pwuTypeId: architecture!.id, title: 'Arch Work', ...RISK })
		)) as { proposed?: string; status?: number; data?: { error?: string } };

		expect(refused.proposed, 'the page proposed a unit').toBeUndefined();
		expect(refused.data?.error ?? '', 'the page did not refuse in its own words').toContain(
			`Proposing a unit refused: the Intent in force for this Undertaking’s Intent ${intentId} cannot be read: `
		);
		expect(refused.data?.error ?? '', 'the refusal does not name the walk’s reason: the id the link names').toContain(NOWHERE);
		expect(refused.status, 'the refusal is not a client error').toBe(400);
		expect(eventCount(), 'the page dispatched something').toBe(events);
		expect(listPwus(getEngine(), SEED_UNDERTAKING), 'a unit was proposed').toEqual(units);
	});
});
