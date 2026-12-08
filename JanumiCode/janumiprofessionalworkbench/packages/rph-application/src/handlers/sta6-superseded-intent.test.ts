// STA-6 CLAUSE (d) — "a superseded intent cannot authorize new PWUs" (JPWB-DOC-003 §5 STA-6, verbatim).
//
// ── WHY THIS LANDS BEFORE `SupersedeIntent` EXISTS, WHICH IS THE WHOLE POINT OF ITS ORDERING ──────────────────
//
// The enforcement register closes this rule as `NOT_A_COMMAND_REFUSAL` on the ground that SUPERSEDED is
// COMMAND-UNREACHABLE — six INTENT commands are registered and none targets it. Building `SupersedeIntent`
// first would therefore ship six new arrows, a green gate, and a governance rule that had silently stopped being
// closed. The guard lands FIRST so there is no such day.
//
// ⚠ THE ROW ALSO PREDICTED WHERE IT WOULD GO — *"a live UNENFORCED_DISCLOSED row on the same day"* — AND THAT
// WAS WRONG (REG-F-130). An UNENFORCED_DISCLOSED row must carry a probe that DISPATCHES the arrangement and
// observes the engine ACCEPT it; this suite proves the engine REFUSES it, so that probe could never be honest.
// The destination is ENFORCED, and this file is the observation it will be backed by.
//
// The antecedent being command-unreachable is also why this suite SEEDS the status rather than driving it: an
// arrangement no command can produce is exactly the case a fixture is for, and `getMachine` is consulted so a
// state the machine cannot represent cannot be rehearsed against.
//
// ── ⚠ SUPERSEDED ONLY — AND WITHDRAWN IS DELIBERATELY ADMITTED ───────────────────────────────────────────────
//
// My design said "SUPERSEDED (and WITHDRAWN)". That was an inference, and it repeats one this register has
// already ratified AS an error. STA-6 names *"a superseded intent"* and nothing else; the ratified Canonical
// Domain Model mentions WITHDRAWN twice — the enum member and the §6.2 matrix row — and none of §6.3's seven
// invariants names it. The ground for adding it was `terminalStates: ['SUPERSEDED','WITHDRAWN']`, i.e. *the two
// terminal states should behave alike* — and **REG-F-083 records that `terminalStates` is WHOLLY A REPOSITORY
// SHAPE**: *"The ratified Canonical Domain Model contains the word 'terminal' ZERO times."* Reasoning from it as
// though it were canon is the mistake, not the conclusion.
//
// The corpus does not treat the two alike either: Supersede has SIX in-arrows ("any active"), Withdraw only
// THREE ("permitted only from these three early states").
import { testDirectory } from '@janumipwb/rph-ports/testing';
import type { StoredObject } from '@janumipwb/rph-ports';
import { SqliteStorageAdapter } from '@janumipwb/rph-persistence';
import { getMachine } from '@janumipwb/rph-domain';
import { beforeEach, describe, expect, it } from 'vitest';
import { Engine } from '../index.js';
// ⭐⭐ Package L17b8b (D103) — the package's exports read as a namespace, so a test of `effectiveIntentOf` fails for its absence, by name.
import * as application from '../index.js';

const TS = '2026-08-13T00:00:00.000Z';
const human = { actorId: 'arch', actorType: 'HUMAN' as const, displayName: 'Architect' };
const DIR = testDirectory([{ ...human, tenantId: 't', organizationId: 'o' }]);
const INTENT_ID = 'int_01ARZ3NDEKTSV4RRFFQ69G5FAV';

describe('STA-6 (d) — a superseded intent cannot authorize new PWUs', () => {
	let store: SqliteStorageAdapter;
	let engine: Engine;
	let seq = 0;

	const send = (commandType: string, payload: unknown, id: string, aggType: string) => {
		seq += 1;
		return engine.as(DIR.credentialFor(human.actorId)).dispatch({
			commandId: `c-${seq}`,
			commandType,
			commandSchemaVersion: 1,
			targetAggregateType: aggType,
			targetAggregateId: id,
			issuedAt: TS,
			correlationId: 'sta6',
			idempotencyKey: `k-${seq}`,
			payload
		} as never);
	};

	const captureIntent = () =>
		send(
			'CaptureIntent',
			{ intentId: INTENT_ID, originatingExpression: 'x', ontologyId: 'o', ontologyVersion: '1' },
			INTENT_ID,
			'INTENT'
		);

	/**
	 * Put the intent into a status no command can reach.
	 *
	 * Guarded against the machine, not against a remembered list: seeding a state the machine cannot represent
	 * would rehearse this rule against an aggregate that cannot exist, which is the manufactured-evidence shape
	 * this repository refuses.
	 */
	const seedIntentStatus = (intentStatus: string) => {
		const states = getMachine('Intent.intentStatus').states as readonly string[];
		if (!states.includes(intentStatus))
			throw new Error(`seedIntentStatus: '${intentStatus}' is not a state of Intent.intentStatus`);
		const stored = store.loadObject(INTENT_ID);
		if (!stored) throw new Error('seedIntentStatus: capture the intent first');
		seq += 1;
		const r = store.commit({
			aggregateType: 'INTENT',
			aggregateId: INTENT_ID,
			objectType: 'INTENT',
			expectedRevision: stored.revision,
			newRevision: stored.revision + 1,
			newSemanticVersion: stored.semanticVersion,
			currentState: { ...(stored.state as Record<string, unknown>), intentStatus },
			events: [],
			receipt: {
				commandId: `fixture-sta6-${seq}`,
				idempotencyKey: `fixture-sta6-${seq}`,
				commandType: 'FixtureSeedIntentStatus',
				targetAggregateId: INTENT_ID,
				status: 'ACCEPTED',
				producedEventIds: []
			}
		});
		if (!r.ok) throw new Error(`seedIntentStatus: commit refused (${r.reason})`);
	};

	const proposePwu = (pwuId: string) =>
		send(
			'ProposePwu',
			{
				pwuId,
				pwuKind: 'ARCHITECTURE',
				title: 'Architecture Definition',
				description: 'd',
				intentId: INTENT_ID,
				boundaries: { inScope: [], outOfScope: [], permittedChanges: [], prohibitedChanges: [] },
				obligationIds: [],
				constraintIds: [],
				assumptionIds: [],
				expectedOutputs: [],
				assurancePolicyIds: [],
				riskProfile: {
					consequence: 'HIGH',
					uncertainty: 'MEDIUM',
					irreversibility: 'MEDIUM',
					securitySensitivity: 'HIGH',
					regulatoryExposure: 'LOW'
				}
			},
			pwuId,
			'PROFESSIONAL_WORK_UNIT'
		);

	beforeEach(() => {
		store = new SqliteStorageAdapter({ now: () => TS });
		seq = 0;
		engine = new Engine({
			authenticate: DIR.authenticate,
			store,
			now: () => TS,
			newEventId: () => `evt_${++seq}`
		});
		expect(captureIntent().status).toBe('ACCEPTED');
	});

	it('REFUSES a proposal whose intent is SUPERSEDED', () => {
		seedIntentStatus('SUPERSEDED');
		const r = proposePwu('pwu_01ARZ3NDEKTSV4RRFFQ69G5FB1');
		expect(r.status, 'STA-6: a superseded intent authorizes no new work').not.toBe('ACCEPTED');
		expect(store.loadObject('pwu_01ARZ3NDEKTSV4RRFFQ69G5FB1'), 'and nothing was created').toBeUndefined();
	});

	// ⚠ THE CONTROL THAT STOPS THIS BECOMING A READINESS GATE. `pwuGuards.ts` already holds clause (a) with
	// `INTENT_AT_LEAST_PROVISIONAL` = {PROVISIONAL, FORMALIZED, APPROVED, REVISED}, and reusing that set HERE
	// would refuse RAW — which is how the repository actually works: 56 of the 71 files that dispatch both
	// CaptureIntent and ProposePwu never mature the intent in between. Clause (a) governs READINESS; clause (d)
	// governs CREATION; they take different sets and this control is what keeps them apart.
	it('CONTROL — a RAW intent still authorizes a proposal, because clause (d) is not clause (a)', () => {
		const r = proposePwu('pwu_01ARZ3NDEKTSV4RRFFQ69G5FB2');
		expect(r.status, 'proposing under a RAW intent is the normal, deliberate pattern').toBe('ACCEPTED');
	});

	it('CONTROL — the matured states are unaffected', () => {
		// The suffixes are Crockford base32 (the ULID alphabet excludes I, L, O and U) — a first pass used
		// `s.slice(0, 2)` and FORMALIZED gave "FO", which the id schema refused. The refusal was the CONTRACT
		// working; the test was wrong.
		const cases: readonly [string, string][] = [
			['PROVISIONAL', 'P1'],
			['FORMALIZED', 'F2'],
			['APPROVED', 'A3'],
			['REVISED', 'R4']
		];
		for (const [status, suffix] of cases) {
			seedIntentStatus(status);
			expect(
				proposePwu(`pwu_01ARZ3NDEKTSV4RRFFQ69G5F${suffix}`).status,
				`${status} must still authorize`
			).toBe('ACCEPTED');
		}
	});

	// ⚠ PINNED AS A DELIBERATE NON-RULE, NOT AS AN ENDORSEMENT. Nothing ratified says a WITHDRAWN intent cannot
	// authorize new PWUs, and the only ground for inferring it — `terminalStates` — is a repository shape
	// (REG-F-083). So it is ADMITTED, and pinned here so that changing it is a visible act with a stated
	// justification rather than a quiet widening. **If the sponsor rules that a withdrawn intent should not
	// authorize work, this test is the thing that must change, and that is the point of it.**
	it('WITHDRAWN is deliberately ADMITTED — the rule names SUPERSEDED and only SUPERSEDED', () => {
		seedIntentStatus('WITHDRAWN');
		const r = proposePwu('pwu_01ARZ3NDEKTSV4RRFFQ69G5FB3');
		expect(
			r.status,
			'refusing WITHDRAWN would enforce an inference from `terminalStates`, which REG-F-083 records is a ' +
				'repository shape and not canon — a ratification question, not a repository one'
		).toBe('ACCEPTED');
	});
	// ── THE ARRANGEMENT IS NOW DISPATCHABLE (REG-F-131) ──────────────────────────────────────────────────────
	//
	// Everything above SEEDS the SUPERSEDED status, because when this suite was written no command could produce
	// it. `SupersedeIntent` now can, so the rule is observed END-TO-END through the bus — no fixture in the chain.
	// **The seeded cases are kept rather than replaced**: they pin the guard against the STATE, this pins it
	// against the ACT, and a later change could break either one alone.
	it('DRIVEN END-TO-END — SupersedeIntent then ProposePwu, no fixture anywhere in the chain', () => {
		const successor = 'int_01ARZ3NDEKTSV4RRFFQ69G5FBB';
		expect(
			send(
				'CaptureIntent',
				{ intentId: successor, originatingExpression: 'the replacement', ontologyId: 'o', ontologyVersion: '1' },
				successor,
				'INTENT'
			).status
		).toBe('ACCEPTED');

		const superseded = send(
			'SupersedeIntent',
			{ supersedingIntentId: successor },
			INTENT_ID,
			'INTENT'
		);
		expect(superseded.status, 'RAW is one of the six ratified in-arrows to SUPERSEDED').toBe('ACCEPTED');
		expect((store.loadObject(INTENT_ID)?.state as { intentStatus?: string }).intentStatus).toBe('SUPERSEDED');

		const r = proposePwu('pwu_01ARZ3NDEKTSV4RRFFQ69G5FBC');
		expect(r.status, 'STA-6 (d), observed through the bus rather than seeded').not.toBe('ACCEPTED');
		expect(store.loadObject('pwu_01ARZ3NDEKTSV4RRFFQ69G5FBC')).toBeUndefined();
	});

	// The event is what a later reader folds, so it must carry where the intent WENT, not only which successor
	// replaced it — the omission REG-F-020 found across four handlers.
	it('the emitted IntentSuperseded records the successor AND the resulting status', () => {
		const successor = 'int_01ARZ3NDEKTSV4RRFFQ69G5FBD';
		send(
			'CaptureIntent',
			{ intentId: successor, originatingExpression: 'the replacement', ontologyId: 'o', ontologyVersion: '1' },
			successor,
			'INTENT'
		);
		expect(send('SupersedeIntent', { supersedingIntentId: successor }, INTENT_ID, 'INTENT').status).toBe(
			'ACCEPTED'
		);
		const ev = store
			.readAllEvents()
			.filter((e) => String(e.aggregateId) === INTENT_ID && String(e.eventType) === 'IntentSuperseded');
		expect(ev).toHaveLength(1);
		expect(ev[0]?.payload).toEqual({ supersedingIntentId: successor, intentStatus: 'SUPERSEDED' });
	});

	// ⚠ THE TERMINAL HALF. SUPERSEDED has no out-arrows, so a second supersession must refuse — otherwise the
	// command that ends an intent's life could be replayed to rewrite which successor replaced it.
	it('a SUPERSEDED intent cannot be superseded again — the state is terminal', () => {
		const a = 'int_01ARZ3NDEKTSV4RRFFQ69G5FBE';
		const b = 'int_01ARZ3NDEKTSV4RRFFQ69G5FBF';
		for (const id of [a, b])
			send(
				'CaptureIntent',
				{ intentId: id, originatingExpression: 'x', ontologyId: 'o', ontologyVersion: '1' },
				id,
				'INTENT'
			);
		expect(send('SupersedeIntent', { supersedingIntentId: a }, INTENT_ID, 'INTENT').status).toBe('ACCEPTED');
		expect(
			send('SupersedeIntent', { supersedingIntentId: b }, INTENT_ID, 'INTENT').status,
			'a replayed supersession would rewrite the successor of a terminated intent'
		).not.toBe('ACCEPTED');
	});

	// ── THE SUCCESSOR IS RESOLVED, NOT TAKEN ON THE CALLER'S WORD (REG-F-134) ───────────────────────────────
	//
	// REG-F-131 shipped `supersedeIntent` copying `supersedingIntentId` into the emitted event without ever
	// loading the object that id names — the REG-F-014 shape, a caller-supplied fact taken as true where the
	// engine could have resolved it. The guard ledger's `"Replacement intent identified"` row is the guard this
	// arrow DECLARES, and it was scored ARROW_UNREACHABLE until REG-F-131 made the arrow reachable and nothing
	// reddened.
	//
	// ⚠ AND IT IS A LIVE DEFECT, NOT A LABELLING ONE, because of how it composes with the increment ONE COMMIT
	// EARLIER. SUPERSEDED is terminal, and REG-F-129 makes `proposePwu` refuse a SUPERSEDED intent. So a
	// supersession naming a successor that does not exist STRANDS THE INTENT PERMANENTLY: it authorizes no new
	// work, there is no successor to propose against, and no arrow leaves SUPERSEDED. Neither increment had the
	// defect alone.
	it('REFUSES a supersession whose successor does not exist', () => {
		const ghost = 'int_01ARZ3NDEKTSV4RRFFQ69G5FBG';
		expect(store.loadObject(ghost), 'the successor must genuinely not exist').toBeUndefined();
		const r = send('SupersedeIntent', { supersedingIntentId: ghost }, INTENT_ID, 'INTENT');
		expect(r.status, 'a supersession to nowhere strands the intent in a terminal state').not.toBe(
			'ACCEPTED'
		);
		expect(
			(store.loadObject(INTENT_ID)?.state as { intentStatus?: string }).intentStatus,
			'and the intent is left alive'
		).toBe('RAW');
	});

	// The referent must be an INTENT, not merely SOMETHING. `proposePwu`'s PWU-002 check is existence-only and
	// says so at pwu.ts:255 — *"a non-INTENT id would carry `intentStatus: undefined` and pass this check"* — so
	// reusing that shape verbatim would inherit the hole and let a PWU supersede an intent. That the referent
	// carries `objectType` at all was DRIVEN through the bus before this guard was written, not assumed: the
	// literal `objectType: 'INTENT'` appears elsewhere in this repository only in test seeds.
	it('REFUSES a supersession whose successor is not an INTENT', () => {
		const pwuId = 'pwu_01ARZ3NDEKTSV4RRFFQ69G5FBH';
		expect(proposePwu(pwuId).status).toBe('ACCEPTED');
		expect(store.loadObject(pwuId)?.objectType, 'the decoy exists and is not an INTENT').toBe(
			'PROFESSIONAL_WORK_UNIT'
		);
		const r = send('SupersedeIntent', { supersedingIntentId: pwuId }, INTENT_ID, 'INTENT');
		expect(r.status, 'existence is not identity — the successor must be an intent').not.toBe('ACCEPTED');
		expect((store.loadObject(INTENT_ID)?.state as { intentStatus?: string }).intentStatus).toBe('RAW');
	});

	it('REFUSES an intent superseding itself', () => {
		const r = send('SupersedeIntent', { supersedingIntentId: INTENT_ID }, INTENT_ID, 'INTENT');
		expect(r.status, 'a self-supersession terminates an intent and names itself the replacement').not.toBe(
			'ACCEPTED'
		);
		expect((store.loadObject(INTENT_ID)?.state as { intentStatus?: string }).intentStatus).toBe('RAW');
	});

	// ⚠ THE CONTROL WITHOUT WHICH THE THREE ABOVE ARE SATISFIED BY REFUSING EVERYTHING. A guard that rejected
	// every supersession would turn all three green and silently re-close the six arrows REG-F-131 opened —
	// undoing that increment while reading as a hardening of it.
	it('CONTROL — a real, existing INTENT successor is still ACCEPTED', () => {
		const successor = 'int_01ARZ3NDEKTSV4RRFFQ69G5FBJ';
		expect(
			send(
				'CaptureIntent',
				{ intentId: successor, originatingExpression: 'the replacement', ontologyId: 'o', ontologyVersion: '1' },
				successor,
				'INTENT'
			).status
		).toBe('ACCEPTED');
		expect(
			send('SupersedeIntent', { supersedingIntentId: successor }, INTENT_ID, 'INTENT').status,
			'the arrow REG-F-131 opened must stay open'
		).toBe('ACCEPTED');
		expect((store.loadObject(INTENT_ID)?.state as { intentStatus?: string }).intentStatus).toBe(
			'SUPERSEDED'
		);
	});

	// ⚠ WITHDRAWN STAYS UNREACHABLE, and this asserts the ABSENCE deliberately. The corpus ratifies no
	// `IntentWithdrawn` event, so minting a command for it would be inventing what supersede merely had unstated.
	it('WithdrawIntent does not exist — the three WITHDRAWN arrows stay uncovered and visible', () => {
		const r = send('WithdrawIntent', { rationale: 'x' }, INTENT_ID, 'INTENT');
		expect(r.status, 'an unregistered command must refuse, not silently no-op').not.toBe('ACCEPTED');
		expect((store.loadObject(INTENT_ID)?.state as { intentStatus?: string }).intentStatus).toBe('RAW');
	});

	// ── ⭐⭐ `JAN-EXEC` Phase 7, package L17b8b — design D103, as amended 2026-12-05 (`DESIGN-data-flow-order-and-deliverable-review.md`
	// §12.57; `REG-D-218` (2); `REG-F-711`; `REG-F-713`; `REG-F-212`, its remedy for the Intent) — THE INTENT IN FORCE ─────────────────────
	//
	// ⛔ WHAT WAS WRONG. `SupersedeIntent` writes its successor on its event alone, into no Intent's state (`REG-F-212`), and accepts a
	// successor already SUPERSEDED, so two Intents could each be recorded as the other's successor and no Intent be in force. Nothing reads
	// the Intent in force: the kernel's readiness check reads a root's RECORDED Intent, so after a supersession the Undertaking's root can
	// never be marked ready (`REG-F-713`, driven).
	// ⭑ WHAT MUST HOLD (the lead's, D103): the link written into the superseded Intent's state with the move (`supersedingIntentId`); a
	// successor already SUPERSEDED refused, naming it; one definition of the Intent in force, `effectiveIntentOf`, exported from the
	// package's index — from an Intent's id, along the links in state, to the first Intent that records none; a verdict, its id and its
	// stored object or the reason the walk failed, never a throw; and `MarkPwuReady` reading a root's Intent in force through it.
	// ⭑ THE ARRANGEMENT: this suite's own — a fresh store per test, `INTENT_ID` captured RAW — with the Intents each test needs. A link the
	// engine can never write (a loop, a link to nothing, a link to a work unit) is written into the store by hand (`writeIntentByHand`), the
	// state a supersession leaves, as `seedIntentStatus` seeds a status no command can reach.
	const SUCCESSOR_A = 'int_01ARZ3NDEKTSV4RRFFQ69G5FC1';
	const SUCCESSOR_B = 'int_01ARZ3NDEKTSV4RRFFQ69G5FC2';
	/** An id no object is stored under. */
	const NOWHERE = 'int_01ARZ3NDEKTSV4RRFFQ69G5FCZ';
	const ROOT_PWU = 'pwu_01ARZ3NDEKTSV4RRFFQ69G5FD1';

	/** A further Intent, captured RAW as `INTENT_ID` is. */
	const captureAnother = (intentId: string) =>
		expect(
			send(
				'CaptureIntent',
				{ intentId, originatingExpression: `the objective of ${intentId}`, ontologyId: 'o', ontologyVersion: '1' },
				intentId,
				'INTENT'
			).status,
			`arrangement: ${intentId} captured`
		).toBe('ACCEPTED');

	/** A further Intent APPROVED by the five commands an Undertaking's creation drives (`routes/undertakings/+page.server.ts`). */
	const approveAnother = (intentId: string) => {
		captureAnother(intentId);
		for (const [commandType, payload] of [
			['BeginIntentDiscovery', {}],
			['ProvisionIntent', { ambiguityIds: [] }],
			[
				'FormalizeIntent',
				{
					formalizedObjective: `the objective of ${intentId}`,
					desiredOutcomes: [{ description: 'the outcome the objective names' }],
					successConditions: [{ statement: 'the objective is met' }],
					nonGoals: [],
					ambiguityIds: [],
					constraintIds: [],
					stakeholderIds: []
				}
			],
			['ApproveIntent', { decisionId: 'dec_01ARZ3NDEKTSV4RRFFQ69G5FD9', approvedSemanticVersion: 1, approvalScope: 'full' }]
		] as const)
			expect(send(commandType, payload, intentId, 'INTENT').status, `arrangement: ${commandType} on ${intentId}`).toBe('ACCEPTED');
	};

	const supersedeIntent = (intentId: string, successorId: string) =>
		send('SupersedeIntent', { supersedingIntentId: successorId }, intentId, 'INTENT');

	/** `fields` written over an Intent's stored state by hand — a state no command writes, past the command path. */
	const writeIntentByHand = (intentId: string, fields: Readonly<Record<string, unknown>>) => {
		const stored = store.loadObject(intentId);
		expect(stored, `arrangement: ${intentId} is stored`).toBeDefined();
		seq += 1;
		const r = store.commit({
			aggregateType: 'INTENT',
			aggregateId: intentId,
			objectType: 'INTENT',
			expectedRevision: stored!.revision,
			newRevision: stored!.revision + 1,
			newSemanticVersion: stored!.semanticVersion,
			currentState: { ...(stored!.state as Record<string, unknown>), ...fields },
			events: [],
			receipt: {
				commandId: `fixture-d103-${seq}`,
				idempotencyKey: `fixture-d103-${seq}`,
				commandType: 'FixtureSeedIntentSupersessionLink',
				targetAggregateId: intentId,
				status: 'ACCEPTED',
				producedEventIds: []
			}
		});
		expect(r.ok, `arrangement: ${intentId} written by hand`).toBe(true);
	};

	/** The state a supersession leaves on `intentId`, its link naming `successorId`, written by hand. */
	const linkByHand = (intentId: string, successorId: string) =>
		writeIntentByHand(intentId, {
			lifecycleStatus: 'SUPERSEDED',
			intentStatus: 'SUPERSEDED',
			supersedingIntentId: successorId
		});

	describe('⭐⭐ L17b8b (D103) — SupersedeIntent writes its successor into the superseded Intent’s state, and refuses a successor already superseded', () => {
		it('⛔ RED FIRST — after SupersedeIntent the superseded Intent’s state names its successor (supersedingIntentId); the successor’s state and the event as before', () => {
			captureAnother(SUCCESSOR_A);
			const successorBefore = store.loadObject(SUCCESSOR_A);

			expect(supersedeIntent(INTENT_ID, SUCCESSOR_A).status, 'arrangement: the supersession').toBe('ACCEPTED');

			const superseded = store.loadObject(INTENT_ID)?.state as { intentStatus?: string; supersedingIntentId?: string };
			expect(
				[superseded.intentStatus, superseded.supersedingIntentId],
				'the superseded Intent’s state does not name its successor: the link is on the event alone (REG-F-212)'
			).toEqual(['SUPERSEDED', SUCCESSOR_A]);
			expect(store.loadObject(SUCCESSOR_A), 'the successor’s state moved: the link points one way, from the old Intent to the new').toEqual(
				successorBefore
			);
			const events = store
				.readAllEvents()
				.filter((e) => String(e.aggregateId) === INTENT_ID && String(e.eventType) === 'IntentSuperseded');
			expect(
				events.map((e) => e.payload),
				'the event changed'
			).toEqual([{ supersedingIntentId: SUCCESSOR_A, intentStatus: 'SUPERSEDED' }]);
		});

		it('⛔ RED FIRST — a successor already SUPERSEDED is refused, naming it, and the Intent it would supersede is left as it was', () => {
			captureAnother(SUCCESSOR_A);
			captureAnother(SUCCESSOR_B);
			expect(supersedeIntent(SUCCESSOR_A, SUCCESSOR_B).status, 'arrangement: the successor superseded first').toBe('ACCEPTED');
			const before = store.loadObject(INTENT_ID);

			const r = supersedeIntent(INTENT_ID, SUCCESSOR_A);

			expect(
				[r.status, r.error?.code],
				'a successor already SUPERSEDED was admitted: the supersession would strand the Intent, and the links could close a loop'
			).toEqual(['REJECTED', 'RPH_VALIDATION_SEMANTIC_FAILED']);
			expect(r.error?.message ?? '', 'the refusal does not name the superseded successor').toContain(SUCCESSOR_A);
			expect(store.loadObject(INTENT_ID), 'the Intent it would supersede moved').toEqual(before);
		});
	});

	describe('⭐⭐ L17b8b (D103) — effectiveIntentOf, the one definition of the Intent in force: a verdict, never a throw', () => {
		/** Its verdict, as the lead ruled it: the Intent in force, its id and its stored object; or the reason the walk failed. */
		type EffectiveIntent =
			| { readonly ok: true; readonly intentId: string; readonly stored: StoredObject }
			| { readonly ok: false; readonly reason: string };
		type EffectiveIntentOf = (intentId: string, load: (id: string) => StoredObject | undefined) => EffectiveIntent;

		/** The definition, read from the package's exports — so a test fails, naming it, while it is not exported. */
		const effectiveIntentOf = (): EffectiveIntentOf => {
			const exported = (application as unknown as Readonly<Record<string, unknown>>).effectiveIntentOf;
			expect(typeof exported, 'effectiveIntentOf is not exported by @janumipwb/rph-application (its index)').toBe('function');
			return exported as EffectiveIntentOf;
		};
		/** The by-id load the caller passes: here, the store's own. */
		const load = (id: string) => store.loadObject(id);

		it('⛔ RED FIRST — the end of two links: from the first Intent, the Intent in force is the last, its id and its stored object', () => {
			const walk = effectiveIntentOf();
			captureAnother(SUCCESSOR_A);
			captureAnother(SUCCESSOR_B);
			expect(supersedeIntent(INTENT_ID, SUCCESSOR_A).status, 'arrangement: the first link').toBe('ACCEPTED');
			expect(supersedeIntent(SUCCESSOR_A, SUCCESSOR_B).status, 'arrangement: the second link').toBe('ACCEPTED');

			expect(walk(INTENT_ID, load), 'the Intent in force is not the end of the two links').toEqual({
				ok: true,
				intentId: SUCCESSOR_B,
				stored: store.loadObject(SUCCESSOR_B)
			});
		});

		it('⛔ RED FIRST — with no link the Intent in force is the Intent itself', () => {
			const walk = effectiveIntentOf();

			expect(walk(INTENT_ID, load), 'an Intent never superseded is not its own Intent in force').toEqual({
				ok: true,
				intentId: INTENT_ID,
				stored: store.loadObject(INTENT_ID)
			});
		});

		it('⛔ RED FIRST — a loop written by hand into the store fails closed, naming the Intent met twice', () => {
			const walk = effectiveIntentOf();
			captureAnother(SUCCESSOR_A);
			captureAnother(SUCCESSOR_B);
			// INTENT_ID -> A -> B -> A: the walk from INTENT_ID meets A twice. No command can write it (D103's refusal of a superseded successor).
			linkByHand(INTENT_ID, SUCCESSOR_A);
			linkByHand(SUCCESSOR_A, SUCCESSOR_B);
			linkByHand(SUCCESSOR_B, SUCCESSOR_A);

			expect(walk(INTENT_ID, load), 'a loop did not fail closed, naming the Intent met twice').toEqual({
				ok: false,
				reason: expect.stringContaining(SUCCESSOR_A)
			});
		});

		it('⛔ RED FIRST — a link to nothing fails closed, naming the id the link names', () => {
			const walk = effectiveIntentOf();
			linkByHand(INTENT_ID, NOWHERE);
			expect(store.loadObject(NOWHERE), 'arrangement: the link names nothing stored').toBeUndefined();

			expect(walk(INTENT_ID, load), 'a link to nothing did not fail closed, naming it').toEqual({
				ok: false,
				reason: expect.stringContaining(NOWHERE)
			});
		});

		it('⛔ RED FIRST — a link to a work unit fails closed, naming it and what it is', () => {
			const walk = effectiveIntentOf();
			const pwuId = 'pwu_01ARZ3NDEKTSV4RRFFQ69G5FD2';
			expect(proposePwu(pwuId).status, 'arrangement: a work unit').toBe('ACCEPTED');
			linkByHand(INTENT_ID, pwuId);

			const verdict = walk(INTENT_ID, load);

			expect(verdict, 'a link to a work unit did not fail closed, naming it').toEqual({
				ok: false,
				reason: expect.stringContaining(pwuId)
			});
			expect(verdict.ok ? '' : verdict.reason, 'the reason does not say what the link names').toContain('PROFESSIONAL_WORK_UNIT');
		});

		// ⭑ ROUND 2's FIRST TESTS (the lead's ruling on round 1's Q8, `l17b4/l17b4-facts.md` §141.3): the walk's START, not a link, names nothing
		// stored or no INTENT (D103: "where an id names nothing stored or no INTENT").
		it('⛔ RED FIRST — a walk from an id that names nothing stored fails closed, naming that id', () => {
			const walk = effectiveIntentOf();
			expect(store.loadObject(NOWHERE), 'arrangement: the start names nothing stored').toBeUndefined();

			expect(walk(NOWHERE, load), 'a start that names nothing stored did not fail closed, naming it').toEqual({
				ok: false,
				reason: expect.stringContaining(NOWHERE)
			});
		});

		it('⛔ RED FIRST — a walk from an id that is not an INTENT fails closed, naming that id and what it names', () => {
			const walk = effectiveIntentOf();
			const pwuId = 'pwu_01ARZ3NDEKTSV4RRFFQ69G5FD3';
			expect(proposePwu(pwuId).status, 'arrangement: a work unit').toBe('ACCEPTED');

			const verdict = walk(pwuId, load);

			expect(verdict, 'a start that is a work unit did not fail closed, naming it').toEqual({
				ok: false,
				reason: expect.stringContaining(pwuId)
			});
			expect(verdict.ok ? '' : verdict.reason, 'the reason does not say what the start names').toContain('PROFESSIONAL_WORK_UNIT');
		});

		// ⭑ ROUND 3's TEST (the lead's ruling on round 2's Q6, `l17b4/l17b4-facts.md` §143.2): the EMPTY link, a state no command writes (the writer
		// never writes an empty link), read fail closed — the Intent in force cannot be read from it — and never as no link, as the units' resolver
		// reads an empty link (`successorLinkOf`, rph-projections). Green at round 2's code; its red is shown by its mutant, the empty link read as none.
		it('⛔ an Intent whose link is the empty string, written by hand, fails closed, naming the Intent whose link it is', () => {
			const walk = effectiveIntentOf();
			linkByHand(INTENT_ID, '');
			expect(
				(store.loadObject(INTENT_ID)?.state as { supersedingIntentId?: unknown }).supersedingIntentId,
				'arrangement: the link is the empty string'
			).toBe('');

			expect(walk(INTENT_ID, load), 'an empty link was not refused, naming the Intent whose link it is').toEqual({
				ok: false,
				reason: expect.stringContaining(INTENT_ID)
			});
		});
	});

	describe('⭐⭐ L17b8b (D103, as amended; REG-F-713) — MarkPwuReady reads a root’s Intent in force', () => {
		/** A root unit (no parent) under `intentId`, its shape meeting every other limb of the readiness contract (DOC-002 §9.1). */
		const proposeRoot = (intentId: string) =>
			expect(
				send(
					'ProposePwu',
					{
						pwuId: ROOT_PWU,
						pwuKind: 'ARCHITECTURE',
						title: 'Architecture Definition',
						description: 'the root of the work',
						intentId,
						boundaries: { inScope: ['the architecture'], outOfScope: ['not yet known'], permittedChanges: [], prohibitedChanges: [] },
						obligationIds: [],
						constraintIds: [],
						assumptionIds: [],
						expectedOutputs: [{ outputId: `out_${ROOT_PWU}`, kind: 'DOCUMENT' }],
						assurancePolicyIds: [],
						riskProfile: {
							consequence: 'HIGH',
							uncertainty: 'MEDIUM',
							irreversibility: 'MEDIUM',
							securitySensitivity: 'HIGH',
							regulatoryExposure: 'LOW'
						}
					},
					ROOT_PWU,
					'PROFESSIONAL_WORK_UNIT'
				).status,
				`arrangement: the root, recorded under ${intentId}`
			).toBe('ACCEPTED');
		/** The root shaped, then `MarkPwuReady` dispatched: its result. */
		const markRootReady = () => {
			expect(send('BeginPwuShaping', {}, ROOT_PWU, 'PROFESSIONAL_WORK_UNIT').status, 'arrangement: the root shaped').toBe('ACCEPTED');
			return send(
				'MarkPwuReady',
				{ shapeReadinessAssessmentId: 'assess_shape', expectedSemanticVersion: 1 },
				ROOT_PWU,
				'PROFESSIONAL_WORK_UNIT'
			);
		};
		const rootState = () => store.loadObject(ROOT_PWU)?.state as { workLifecycleState?: string; intentId?: string };
		/** The readiness contract's Intent limb, in `checkPwuShapeReadiness`'s words (rph-domain, unchanged by D103). */
		const INTENT_LIMB = 'root PWU intent must be at least PROVISIONAL';

		it('⛔ RED FIRST — a root recorded under a superseded Intent is marked READY, its Intent in force APPROVED, its record kept', () => {
			proposeRoot(INTENT_ID);
			approveAnother(SUCCESSOR_A);
			expect(supersedeIntent(INTENT_ID, SUCCESSOR_A).status, 'arrangement: the root’s Intent superseded').toBe('ACCEPTED');
			expect(
				(store.loadObject(SUCCESSOR_A)?.state as { intentStatus?: string }).intentStatus,
				'arrangement: the Intent in force is APPROVED'
			).toBe('APPROVED');

			const r = markRootReady();

			expect(r.status, `the root, its Intent in force APPROVED, was refused readiness: ${r.error?.message ?? ''}`).toBe('ACCEPTED');
			expect([rootState().workLifecycleState, rootState().intentId], 'the root is not READY under its recorded Intent').toEqual([
				'READY',
				INTENT_ID
			]);
		});

		it('⭑ CONTROL — a root under an Intent never superseded is marked READY, as before', () => {
			for (const [commandType, payload] of [
				['BeginIntentDiscovery', {}],
				['ProvisionIntent', { ambiguityIds: [] }]
			] as const)
				expect(send(commandType, payload, INTENT_ID, 'INTENT').status, `arrangement: ${commandType}`).toBe('ACCEPTED');
			proposeRoot(INTENT_ID);

			const r = markRootReady();

			expect(r.status, `a root under a PROVISIONAL Intent never superseded was refused: ${r.error?.message ?? ''}`).toBe('ACCEPTED');
			expect(rootState().workLifecycleState).toBe('READY');
		});

		it('⭑ CONTROL — a root under an Intent never superseded and not yet PROVISIONAL is refused, naming its status, as before', () => {
			proposeRoot(INTENT_ID);

			const r = markRootReady();

			expect([r.status, r.error?.code], 'a root under a RAW Intent was not refused at readiness').toEqual([
				'REJECTED',
				'RPH_VALIDATION_SEMANTIC_FAILED'
			]);
			expect(r.error?.message ?? '', 'the refusal is not the readiness contract’s Intent limb').toContain(INTENT_LIMB);
			expect(r.error?.message ?? '', 'the refusal does not name the Intent’s status').toContain('RAW');
			expect(rootState().workLifecycleState, 'the root moved').toBe('SHAPING');
		});

		// ⭑ THE BUILDER'S ADDITION, NAMED FOR THE LEAD: the brief's second CONTROL, read where the Intent in force is the root's own (above), is
		// green at HEAD; read where the root's Intent is superseded, its refusal names SUPERSEDED at HEAD, so that half is a test of its own, red
		// first. It is the case that tells reading the Intent in force from admitting any superseded root.
		it('⛔ RED FIRST — a root recorded under a superseded Intent whose Intent in force is not yet PROVISIONAL is refused, naming the status of the Intent in force', () => {
			proposeRoot(INTENT_ID);
			captureAnother(SUCCESSOR_A);
			expect(supersedeIntent(INTENT_ID, SUCCESSOR_A).status, 'arrangement: the root’s Intent superseded by a RAW one').toBe('ACCEPTED');

			const r = markRootReady();

			expect([r.status, r.error?.code], 'the root, its Intent in force RAW, was not refused at readiness').toEqual([
				'REJECTED',
				'RPH_VALIDATION_SEMANTIC_FAILED'
			]);
			expect(r.error?.message ?? '', 'the refusal is not the readiness contract’s Intent limb').toContain(INTENT_LIMB);
			expect(r.error?.message ?? '', 'the refusal does not name the status of the Intent in force').toContain('RAW');
			expect(rootState().workLifecycleState, 'the root moved').toBe('SHAPING');
		});

		it('⛔ RED FIRST — a root whose Intent’s link leads to nothing is refused readiness, naming the walk’s reason', () => {
			proposeRoot(INTENT_ID);
			linkByHand(INTENT_ID, NOWHERE);

			const r = markRootReady();

			expect([r.status, r.error?.code], 'a root whose walk fails was not refused at readiness').toEqual([
				'REJECTED',
				'RPH_VALIDATION_SEMANTIC_FAILED'
			]);
			expect(r.error?.message ?? '', 'the refusal does not name the walk’s reason: the id the link names').toContain(NOWHERE);
			expect(rootState().workLifecycleState, 'the root moved').toBe('SHAPING');
		});

		// ⭑ ROUND 4's TEST (the lead's ruling on round 3's Q2, `l17b4/l17b4-facts.md` §144.5): THE ROOT LIMB'S SCOPE. The readiness check reads the
		// Intent in force for every unit, and §6.3 L472's limb judges a root alone, by its second way to fail too (`pwuGuards.ts`); `REG-Q-054` keeps
		// that scope open, so a widening must redden a test. A unit WITH a parent, under the root's own Intent and its link to nothing, is judged by
		// the other limbs alone and marked READY; the root under that Intent, read first, is refused by the root limb (in either of its words, so no
		// mutant of the walk or of the root limb's reason reddens this test). The Intent is PROVISIONAL before the units are proposed, so the
		// creation gate admits them under any of its readings. Green at round 3's code; its red is shown by its mutant, the domain branch's
		// `facts.isRoot &&` dropped.
		it('⛔ a unit with a parent, whose Intent’s link names nothing, written by hand, is still marked READY, while the root under that Intent is refused: the root limb judges a root alone', () => {
			const CHILD_PWU = 'pwu_01ARZ3NDEKTSV4RRFFQ69G5FD4';
			/** The root limb, in either of its words (`checkPwuShapeReadiness`): its status's, or its second way to fail's. */
			const ROOT_LIMB = 'root PWU intent';
			for (const [commandType, payload] of [
				['BeginIntentDiscovery', {}],
				['ProvisionIntent', { ambiguityIds: [] }]
			] as const)
				expect(send(commandType, payload, INTENT_ID, 'INTENT').status, `arrangement: ${commandType}`).toBe('ACCEPTED');
			proposeRoot(INTENT_ID);
			expect(
				send(
					'ProposePwu',
					{
						pwuId: CHILD_PWU,
						pwuKind: 'ARCHITECTURE',
						title: 'Architecture Definition, a part',
						description: 'a part of the work, under the root',
						intentId: INTENT_ID,
						parentWorkUnitId: ROOT_PWU,
						boundaries: { inScope: ['a part of the architecture'], outOfScope: ['not yet known'], permittedChanges: [], prohibitedChanges: [] },
						obligationIds: [],
						constraintIds: [],
						assumptionIds: [],
						expectedOutputs: [{ outputId: `out_${CHILD_PWU}`, kind: 'DOCUMENT' }],
						assurancePolicyIds: [],
						riskProfile: {
							consequence: 'HIGH',
							uncertainty: 'MEDIUM',
							irreversibility: 'MEDIUM',
							securitySensitivity: 'HIGH',
							regulatoryExposure: 'LOW'
						}
					},
					CHILD_PWU,
					'PROFESSIONAL_WORK_UNIT'
				).status,
				'arrangement: a unit with a parent, the root, under the same Intent'
			).toBe('ACCEPTED');
			linkByHand(INTENT_ID, NOWHERE);
			expect(store.loadObject(NOWHERE), 'arrangement: the link names nothing stored').toBeUndefined();
			const childState = () =>
				store.loadObject(CHILD_PWU)?.state as { workLifecycleState?: string; intentId?: string; parentWorkUnitId?: string };
			expect([childState().intentId, childState().parentWorkUnitId], 'arrangement: the unit records the Intent and its parent').toEqual([
				INTENT_ID,
				ROOT_PWU
			]);
			const rootRefused = markRootReady();
			expect(rootRefused.status, 'arrangement: the root under that Intent was not refused at readiness').toBe('REJECTED');
			expect(rootRefused.error?.message ?? '', 'arrangement: the root was not refused by the root limb').toContain(ROOT_LIMB);
			expect(send('BeginPwuShaping', {}, CHILD_PWU, 'PROFESSIONAL_WORK_UNIT').status, 'arrangement: the unit with a parent shaped').toBe(
				'ACCEPTED'
			);

			const r = send(
				'MarkPwuReady',
				{ shapeReadinessAssessmentId: 'assess_shape', expectedSemanticVersion: 1 },
				CHILD_PWU,
				'PROFESSIONAL_WORK_UNIT'
			);

			expect(
				r.status,
				`a unit with a parent was refused readiness for its Intent: the root limb judged a unit that is not a root: ${r.error?.message ?? ''}`
			).toBe('ACCEPTED');
			expect(
				[childState().workLifecycleState, childState().intentId, childState().parentWorkUnitId],
				'the unit with a parent is not READY under its recorded Intent and parent'
			).toEqual(['READY', INTENT_ID, ROOT_PWU]);
		});
	});
});
