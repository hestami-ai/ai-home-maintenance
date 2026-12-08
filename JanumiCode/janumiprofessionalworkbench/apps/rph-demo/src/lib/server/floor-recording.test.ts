// ── THE TEST THAT SHOULD HAVE EXISTED BEFORE D-1, AND THE REASON IT DIDN'T IS THE FINDING ───────────────────
//
// `floor.test.ts` sits next to this file and covers `floor.ts` thoroughly — every branch of
// `classifyFloorRemediation`, every derived fact in `identityProvenanceFactsOf`. It never once calls
// `runPwaFloor`. Both functions it tests are PURE: no engine, no store, no dispatch. So the module's ONLY
// engine-facing surface — the one that actually records the floor as canonical objects — had no unit test at
// all, and a 2504-test suite stayed green while `runPwaFloor` could not complete a single run.
//
// What it could not complete: the recorder DECLARED `issuedBy: { actorId: 'assurance-svc' }` while the session
// was the authoring agent, a declared-issuer disagreement is REFUSED (REG-D-027(b)), and the recorder throws on
// any non-ACCEPTED result. The throw was caught upstream and reported as `BLOCKED_EXTERNAL — the reviewer call
// failed (external/operational)`, which is a lie of the most expensive kind: it names a healthy external
// dependency as the fault. Nine e2e specs went red and the message pointed away from the cause every time.
//
// This suite therefore exercises the SEAM, not the arithmetic: a real engine, a real PWA, the real recorder.
// PREDICTED RED — restore `issuedBy: opts.actor` in `record-assurance.ts` and every case here throws.
import { vi } from 'vitest';

// Before ANY import: `workbench.ts` reads `RPH_DEMO_MODE` into a module-level const at load, and it decides
// whether the floor's Reasoning Review is the structural mock or a spawned external assessor. `vi.hoisted` is
// what runs early enough to matter — a plain assignment below the imports would be read after the const froze.
vi.hoisted(() => {
	process.env.RPH_DEMO_MODE = 'test';
});

import { createEngine, listByType, seedFloorPolicies } from '@janumipwb/rph-engine';
import type { AuthedEngineHandle, EngineHandle } from '@janumipwb/rph-engine';
import type { ActorReference, DomainCommand } from '@janumipwb/rph-contracts';
import { ontology } from '@janumipwb/rph-product-realization-pwa';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AGENT_CREDENTIAL, SESSION_CREDENTIAL, standaloneAuthenticator } from './identity.js';
import { loadPwaFloor, reasoningReviewCriteria, runPwaFloor, type FloorProducer } from './floor.js';
import { loadReviewerAnswer } from './assurance/reviewer-answer.js';
import { clearingJudgement } from './assurance/clearing-reviewer.testing.js';
import { getArtifactStore } from './workbench.js';

// ⭐⭐ `JAN-EXEC` Phase 7, package Z1 — D50 (`REG-D-146`): the product's configured decision model, whose potential
// indications every review asks for before its first reviewer call, stood in for by a double that calls no model —
// as the reviewer's program is. ~~⛔ Production configures none until package Z2, and refuses the review.~~ ⛔ MOVED 2026-11-07
// (`JAN-EXEC` Phase 7, package Z2b): production configures the client from its settings since package Z2a — the server and the
// model (`decision-model.ts`), held to D54's records' identity — and, unconfigured, refuses the review.
vi.mock('./assurance/decision-model.js', async (importOriginal) => {
	const { TEST_INDICATIONS } = await import('./assurance/indications.testing.js');
	// ⭑ Package L8 (D63): the module's own exports kept — the floor registry reads ~~DECISION_MODEL_ALSO_ACCEPTED~~ DECISION_MODEL_ACCEPTS_LATER_VERSIONS from it (D105; restated 2026-12-07) — and the client alone stood in for.
	return { ...(await importOriginal<typeof import('./assurance/decision-model.js')>()), configuredIndications: () => TEST_INDICATIONS };
});

const TS = '2026-08-05T09:00:00Z';
const PWA = 'pwa_01ARZ3NDEKTSV4RRFFQ69G5P00';
/** ⭐ The review in parts, B3 (`REG-D-125`) — the PWA's one type: the floor reviews each type as a part, so a PWA with no
 *  type has no reasoning review to record. */
const ROOT = 'pwut_01ARZ3NDEKTSV4RRFFQ69G5P10';
const PRODUCER: FloorProducer = {
	agentId: 'jpwb-authoring-agent',
	modelId: 'pi-authoring',
	providerId: 'janumi'
};

describe('runPwaFloor records the floor through the AUTHENTICATED session (REG-F-062)', () => {
	let host: EngineHandle;
	let session: AuthedEngineHandle;
	let sequence: number;

	function dispatch(
		commandType: string,
		targetAggregateId: string,
		payload: unknown,
		targetAggregateType = 'PROFESSIONAL_WORK_ARCHITECTURE'
	) {
		sequence += 1;
		const command: DomainCommand = {
			commandId: `setup-${sequence}`,
			commandType,
			commandSchemaVersion: 1,
			targetAggregateType,
			targetAggregateId,
			issuedAt: TS,
			correlationId: 'setup',
			idempotencyKey: `setup-idem-${sequence}`,
			payload
		};
		return session.dispatch(command);
	}

	beforeEach(() => {
		sequence = 0;
		host = createEngine({
			authenticate: standaloneAuthenticator(),
			ontology,
			now: () => TS,
			newEventId: () => `evt_${++sequence}`
		});
		session = host.as(SESSION_CREDENTIAL);
		// The recorder cites floor.* policies, and `reasoningReviewCriteria` reads the ACTIVE reasoning-review
		// policy's criteria out of the store — both fail closed if the policies are absent.
		seedFloorPolicies(session);
		expect(
			dispatch('CreatePwa', PWA, {
				pwaId: PWA,
				name: 'Floor recording fixture',
				description: 'A DRAFT PWA that exists only to be assessed.',
				domain: 'software',
				version: '1.0.0'
			}).status
		).toBe('ACCEPTED');
		expect(
			dispatch(
				'DefinePwuType',
				ROOT,
				{
					pwuTypeId: ROOT,
					pwaId: PWA,
					pwuKind: 'PLAN',
					name: 'Plan',
					purpose: 'Plan the work',
					isRoot: true,
					permittedChildTypeIds: [],
					requiredInputs: [],
					requiredOutputs: [],
					requiredAssurancePolicyIds: []
				},
				'PWU_TYPE'
			).status
		).toBe('ACCEPTED');
	});

	afterEach(() => {
		session.close();
	});

	it('completes and persists canonical assessments when run by the HUMAN session', async () => {
		const floor = await runPwaFloor(PWA, { prompt: 'assess it', producer: PRODUCER }, session);

		// The claim is that the run COMPLETED and left canonical records. Whether the floor is satisfied depends
		// on the mock reviewer's judgement of this deliberately-thin graph, and asserting satisfaction here would
		// couple this test to that judgement — the defect was that NOTHING was recorded, not that the verdict
		// was wrong.
		expect(floor, 'runPwaFloor returned undefined — the PWA or its graph did not load').toBeDefined();
		const assessments = listByType(session, 'ASSURANCE_ASSESSMENT');
		expect(assessments.length, 'the floor recorded no assessments at all').toBeGreaterThan(0);
		expect(assessments.map((a) => a.state.assurancePolicyId).sort()).toEqual([
			'floor.identity-provenance',
			'floor.reasoning-review',
			'floor.schema-invariant'
		]);
		for (const a of assessments) {
			expect((a.state.createdBy as ActorReference).actorId).toBe('local-professional');
		}
	});

	// THE CASE THAT WAS ACTUALLY BROKEN IN PRODUCTION. Every authoring turn runs the floor inside the AGENT's
	// staged fork, so the recording session is the agent — a different principal from both the human and the
	// `assurance-svc` literal the recorder used to declare. A test that only ever ran as the human would have
	// stayed green through the entire outage if the declared issuer had happened to be `local-professional`.
	it('completes just the same when run by the AGENT session — the issuer follows the session', async () => {
		const agent = host.as(AGENT_CREDENTIAL);
		const floor = await runPwaFloor(PWA, { prompt: 'assess it', producer: PRODUCER }, agent);

		expect(floor).toBeDefined();
		const assessments = listByType(agent, 'ASSURANCE_ASSESSMENT');
		expect(assessments.length).toBeGreaterThan(0);
		for (const a of assessments) {
			expect(
				(a.state.createdBy as ActorReference).actorId,
				'the recorded issuer must be the session that ran the floor, not a constant'
			).toBe('jpwb-authoring-agent');
		}
	});

	// THE CONTROL, and it has its OWN failure mode rather than being the mirror of the two above. The cases
	// above pass if the recorder ignores identity entirely — e.g. if it swallowed refusals instead of throwing,
	// or if the engine stopped gating dispatch. This one fails in exactly that world: an unresolvable credential
	// must yield a session that records NOTHING.
	it('an unknown credential records nothing — the recorder does not run unauthenticated', async () => {
		const stranger = host.as('jpwb.session.not-issued' as never);
		await expect(
			runPwaFloor(PWA, { prompt: 'assess it', producer: PRODUCER }, stranger)
		).rejects.toThrow(/RPH_AUTHENTICATION_REQUIRED|acting principal/);
		expect(listByType(session, 'ASSURANCE_ASSESSMENT')).toHaveLength(0);
	});

	// ── MXR-05: A FLOOR RUN PRODUCES DURABLE EXCHANGE RECORDS ────────────────────────────────────────────────
	//
	// ⭑ THIS IS THE TEST THAT MAKES THE WHOLE PACKAGE NON-HOLLOW. Contracts, a handler, durability and
	// projection proofs all existed while NO MODEL CALL PRODUCED A RECORD — the hollow governed layer this
	// programme keeps recording against itself. Everything above this line was true of that state too.
	//
	// It forces the REAL reviewer rather than the deterministic mock, because the mock never captures anything:
	// an end-to-end assertion against it would observe zero records and prove nothing. The model call itself is
	// INJECTED, so the gate never spawns a subprocess.
	//
	// ⚠ THE SWITCH CHANGED UNDER THIS TEST, AND SAYING SO IS THE POINT. It used to set `JPWB_ASSESSOR='agy'`,
	// where the value `'agy'` had stopped meaning *agy* and started meaning *not the mock*. `JAN-LIVEEXEC` made
	// the two sides symmetric: a real reviewer is selected by NAMING one. The new form says what it means.
	describe('MXR-05 — the floor run writes one MODEL_EXCHANGE per bounded try', () => {
		const JUDGEMENT = JSON.stringify({ findings: [], recommendation: 'SATISFIED', residualUncertainty: [] });

		beforeEach(() => {
			process.env.JPWB_ASSURANCE_TOOL = 'agy';
			process.env.JPWB_JUDGE_MODEL = 'test-judge-model';
		});
		afterEach(() => {
			delete process.env.JPWB_ASSURANCE_TOOL;
			delete process.env.JPWB_JUDGE_MODEL;
		});

		it('records the try, with E-1 STORED and its content durability disclosed', async () => {
			const floor = await runPwaFloor(
				PWA,
				{ prompt: 'assess it', producer: PRODUCER, print: async () => JUDGEMENT, canonical: session },
				session
			);
			expect(floor, 'the floor run did not complete').toBeDefined();

			// THE MUTANT: unwire either `artifacts` or `exchanges` at the composition root. The floor still
			// completes, every assertion above this describe still passes, and this one goes to zero — which is
			// exactly how the layer stayed hollow for so long.
			const records = listByType(session, 'MODEL_EXCHANGE');
			expect(records.length, 'a model call produced no durable record').toBeGreaterThan(0);

			const state = records[0]!.state as Record<string, unknown>;
			expect(state.plane).toBe('ASSURANCE');
			expect(state.invokerId).toBe('agy.reasoning-review');
			// ⭐ B3 — the part it judged: the type, under its own subject (DESIGN-authoring-review-in-parts.md D6).
			expect(state.subjectObjectId, 'the record names what was being judged').toBe(ROOT);
			expect(state.subjectObjectType).toBe('PWU_TYPE');

			// E-1 is retained (REG-D-050 classified it RETAINED_BY_PARTICIPATION), and the record DISCLOSES that
			// its bytes are process-local — the inverse orphan REG-F-342 made visible instead of silent.
			const input = state.materializedInputRef as Record<string, unknown>;
			expect(input.status, 'the materialized input is actually retained').toBe('STORED');
			expect(input.contentDurability, 'and the record says so on its face').toBe('PROCESS_LOCAL');
			expect(input.contentHash, 'with an address that can later be verified').toMatch(/^sha256:/);
		});

		// ── ⭑⭑ MXREAD-03 — THE ROUND TRIP, AND THE ONLY THING THAT MAKES THE READ PATH NON-HOLLOW ───────────
		//
		// Everything before this line proved bytes went IN. `verifyExchangeContent` and `readAnswerSpan` prove
		// they can come back, but against fixtures. This is the first assertion in the repository that a model
		// call's answer survives the whole route — capture, content plane, dispatch, canonical record — and
		// returns as THE SAME BYTES to a caller who only has the subject's id.
		//
		// THE MUTANT: have `loadReviewerAnswer` skip `readAnswerSpan` and return the record's `contentHash`
		// instead. Every fixture test still passes; this one goes from the judgement text to a hash string.
		it('⭑ the reviewer answer comes BACK — verified, by subject id alone', async () => {
			await runPwaFloor(
				PWA,
				{ prompt: 'assess it', producer: PRODUCER, print: async () => JUDGEMENT, canonical: session },
				session
			);

			// ⭐ `P76F-C` C2 — joined to the floor shown: the token of ITS reasoning review (`reasoningReviewRunToken`).
			// ⭐ B3 — by the part's subject, the type its review was recorded under.
			const view = await loadReviewerAnswer(ROOT, loadPwaFloor(PWA, session)?.reasoningReviewRunToken, session, getArtifactStore());
			expect(view, 'no exchange was found for the subject').toBeDefined();
			expect(view!.answer, 'the reviewer answer did not survive the round trip').toBe(JUDGEMENT);
			expect(view!.disclosure, 'a verified read must say it was verified').toMatch(/re-hashed/i);

			// ⭐⭐ `JAN-ASSERTED` `AS-06` — THE FIELD IS ASSERTED INTO EXISTENCE AND NOTHING SUPPLIES IT.
			//
			// ⛔ `reviewer-answer.ts` reads `state.exchangeId` off a value it obtained with
			// `as unknown as ResolvableExchange`. But `handlers/model-exchange.ts` destructures `exchangeId`
			// OUT before persisting, and `ModelExchangeSchema` is a `strictObject` that neither declares it nor
			// accepts it. So the assertion names a field NO SCHEMA CARRIES, and the value read is `undefined`.
			//
			// ⭑ THIS IS `REG-F-411`'s CLASS, AND IT IS THE HALF THE DERIVATION COULD NOT DERIVE: an instrument
			// that compares an asserted type against a contract schema cannot see a laundering whose asserted
			// type invents a field the contract has never heard of. Only parsing against the contract catches it.
			//
			// ⚠ AND NINE ASSERTIONS IN THIS FILE PASSED OVER IT, INCLUDING THE `Object.keys(...).sort()` ONE
			// BELOW — because a key whose value is `undefined` still counts as a key. A structural assertion
			// that cannot see an absent VALUE is exactly the instrument this repository keeps re-learning about.
			expect(view!.exchangeId, 'the view must NAME the stored MODEL_EXCHANGE it read').toMatch(/^mex/);

			// ⛔ AND THE VOLUNTEERED HALF HAS NO CONTENT-BEARING FIELD — not merely an empty one. PER-12 material
			// is behind REG-Q-077, and a view carrying it "for the page to filter" would put that decision in a
			// template.
			//
			// ⚠ THE FIRST VERSION OF THIS ASSERTED THE STRING "volunteered" WAS ABSENT FROM THE VIEW, AND THAT
			// WAS WRONG — it reddened on `verdicts`, which names `volunteeredReasoningRef` and reports its
			// retention verdict. That naming is the DISCLOSURE PER-9 requires, not a leak: a reader learns the
			// element's state and never its bytes. The assertion was measuring the wrong thing, so it is
			// replaced by a structural one that cannot drift.
			expect(
				Object.keys(view!).sort(),
				'a new field on this view is a new disclosure and must be a deliberate one'
			).toEqual(['answer', 'attemptOrdinal', 'disclosure', 'exchangeId', 'verdicts']);
			expect(
				view!.verdicts.map((v) => v.field),
				'every content element is accounted for, bytes disclosed for none but the answer'
			).toContain('volunteeredReasoningRef');
		});

		// ── ⭐⭐ `JAN-EXEC` P7-6 B7 — `REG-F-433`'s JOIN KEY (`DESIGN-the-stopped-unit-recovery.md` RD10, as corrected; first of
		// `REG-D-070` Q2's three) ─────────────────────────────────────────────────────────────────────────────────────────
		//
		// ⛔ THE ENTRY'S OWN PREDICTED RED: two floor runs on one subject, distinct answers, ONE TRY EACH. Both tries are
		// ordinal 1, so a reader that sorts by `attemptOrdinal` alone ties them, and its stable sort returns the OLDER run's
		// answer — the probe `REG-F-433` records: *"reader returned the FIRST (older) run's answer"*. A re-review is exactly
		// this arrangement (its first try is ordinal 1, as the original's was), so every re-reviewed subject would show the
		// answer the displayed review did not conclude from.
		// ⭑ Each reply answers EVERY criterion (`clearingJudgement`): a reply answering none draws P7-6 I5's repair, a second
		// try, and the tie would not be the one the entry drove. The arrangement says so before the assertion does.
		const answering = (run: string): string =>
			clearingJudgement(reasoningReviewCriteria(session)).replaceAll(
				'evaluated; the failure class is absent',
				`evaluated in ${run}; the failure class is absent`
			);

		it('⛔ REG-F-433 — two floor runs on one subject, distinct answers, one try each: the reader returns the SECOND run’s', async () => {
			const [first, second] = [answering('the first run'), answering('the second run')];
			for (const reply of [first, second])
				await runPwaFloor(
					PWA,
					{ prompt: 'assess it', producer: PRODUCER, print: async () => reply, canonical: session },
					session
				);
			expect(
				listByType(session, 'MODEL_EXCHANGE').map((r) => (r.state as Record<string, unknown>).attemptOrdinal),
				'arrangement: one try per run, both at ordinal 1 — the tie REG-F-433 drove'
			).toEqual([1, 1]);
			// ⭐ `P76F-C` C2 — by the token of the review the floor SHOWS, the later one (⭐ B3: the latest round, `latestFloorRound`).
			const view = await loadReviewerAnswer(ROOT, loadPwaFloor(PWA, session)?.reasoningReviewRunToken, session, getArtifactStore());
			expect(view?.answer, 'the reader returned the OLDER run’s answer (REG-F-433)').toBe(second);
		});

		it('⛔ REG-F-433 — ONE token per floor run: its assessments’ correlation IS its exchanges’ runToken and their correlation; two runs, two tokens', async () => {
			// ⭑ A SECOND ROOT, so each run's schema/invariant policy records an observation for the correlation below to read:
			// with one well-formed type, a clean round records none.
			expect(
				dispatch(
					'DefinePwuType',
					'pwut_01ARZ3NDEKTSV4RRFFQ69G5P11',
					{
						pwuTypeId: 'pwut_01ARZ3NDEKTSV4RRFFQ69G5P11',
						pwaId: PWA,
						pwuKind: 'DESIGN',
						name: 'Design',
						purpose: 'Design the work',
						isRoot: true,
						permittedChildTypeIds: [],
						requiredInputs: [],
						requiredOutputs: [],
						requiredAssurancePolicyIds: []
					},
					'PWU_TYPE'
				).status,
				'arrangement: a second root'
			).toBe('ACCEPTED');
			for (const run of ['the first run', 'the second run'])
				await runPwaFloor(
					PWA,
					{
						prompt: 'assess it',
						producer: PRODUCER,
						print: async () => answering(run),
						canonical: session,
						candidateSubjectHash: 'sha256:candidate'
					},
					session
				);
			const events = session.readAllEvents();
			const correlationsOf = (type: string) => [
				...new Set(events.filter((e) => e.aggregateType === type).map((e) => e.correlationId))
			];
			// The runs' tokens, in the record's order: one per run, each run's tries carrying its own.
			const tokens = [
				...new Set(listByType(session, 'MODEL_EXCHANGE').map((r) => (r.state as Record<string, unknown>).runToken))
			];
			expect(tokens, 'two floor runs are two runs: one token each').toHaveLength(2);
			expect(correlationsOf('ASSURANCE_ASSESSMENT'), 'the assessments are not correlated by their run’s token').toEqual(tokens);
			expect(correlationsOf('ASSURANCE_OBSERVATION'), 'the observations are not correlated by their run’s token').toEqual(tokens);
			expect(correlationsOf('MODEL_EXCHANGE'), 'the exchanges are not correlated by their run’s token').toEqual(tokens);
			// ⭑ LOSSLESS: the token keeps what the assessments' correlation said before it — the plane and the candidate's hash.
			for (const t of tokens) expect(String(t)).toMatch(/^authoring-floor:sha256:candidate:/);
		});

		it('CONTROL — a subject with no exchange returns undefined rather than an empty answer', async () => {
			// Without this, "the answer came back" could not be told apart from a function that returns a view
			// for anything — and an empty view rendered next to a real assessment reads as "the reviewer said
			// nothing", which is a claim nobody made.
			expect(await loadReviewerAnswer('pwa_does_not_exist', undefined, session, getArtifactStore())).toBeUndefined();
			// ⭐ `P76F-C` C2 — and a token no call carries (a floor recorded before the key) shows nothing, never another run's.
			await runPwaFloor(
				PWA,
				{ prompt: 'assess it', producer: PRODUCER, print: async () => answering('a run'), canonical: session },
				session
			);
			expect(await loadReviewerAnswer(ROOT, 'authoring-floor', session, getArtifactStore())).toBeUndefined();
		});

		// ⭐ The review in parts, package E, E4 — THE DISCLOSURE OF AN ANSWER NOT RETAINED NAMES ITS EXCHANGE. The reader handed
		// `readAnswerSpan` the stored state, which carries no `exchangeId` (`AS-06`, `reviewer-answer.ts`), so the inspector read
		// "The answer span was not retained for undefined". A call recorded with its answer's bytes disclosed as not retained,
		// as `e2e/inspector-part-reviews.e2e.ts` stages one.
		it('⭐ an answer not retained: the disclosure names the exchange it read, whole', async () => {
			const exchangeId = 'mex_01ARZ3NDEKTSV4RRFFQ69G5PE4';
			const reason = 'staged by the test: no bytes were kept for this answer';
			const pending = (why: string) => ({ status: 'PENDING_CONTENT_PLANE', reason: why });
			const unprobed = { availability: 'NOT_PROBED', evidence: 'NONE', rationale: 'staged by the test: no model was called' };
			expect(
				dispatch(
					'RecordModelExchange',
					exchangeId,
					{
						exchangeId,
						exchangeRole: 'INITIAL',
						attemptOrdinal: 1,
						runToken: 'authoring-floor:floorrun_e4',
						plane: 'ASSURANCE',
						invokerId: 'test.staged-reviewer',
						assurancePolicyId: 'floor.reasoning-review',
						subjectObjectId: ROOT,
						subjectObjectType: 'PWU_TYPE',
						subjectSemanticVersion: 1,
						resolvedProvider: unprobed,
						resolvedModel: unprobed,
						resolvedModelVersion: unprobed,
						materializedInputRef: pending('staged by the test: no prompt was sent'),
						rawOutputBeforeCoercionRef: pending('staged by the test: no reply arrived'),
						answerSpanRef: pending(reason),
						volunteeredReasoningRef: pending('staged by the test: no reply arrived'),
						inputRedactionManifestRef: pending('staged by the test: no prompt was sent'),
						redactionState: 'NOT_IMPLEMENTED',
						inputTruncation: 'NONE_DECLARED',
						outputTruncation: 'NONE_DECLARED',
						omittedRegions: [],
						disposition: 'ACCEPTED',
						parseOutcome: { outcome: 'PARSED', detail: '' },
						requestedAt: TS,
						respondedAt: TS,
						workProductDerivation: {
							relation: 'NO_WORK_PRODUCT_EXPECTED',
							reason: 'staged by the test: a review answers criteria and produces no work product'
						},
						observedToolCalls: { observation: 'NOT_OBSERVABLE', reason: 'staged by the test: no tool ran' }
					},
					'MODEL_EXCHANGE'
				).status,
				'arrangement: the call is recorded'
			).toBe('ACCEPTED');
			const view = await loadReviewerAnswer(ROOT, 'authoring-floor:floorrun_e4', session, getArtifactStore());
			expect(view?.answer, 'arrangement: an answer was shown').toBeUndefined();
			expect(view?.disclosure, 'the disclosure does not name the exchange it read').toBe(
				`The answer span was not retained for ${exchangeId}: ${reason}`
			);
		});

		it('⭑ E-2 is RETAINED end to end, split at retention — REG-D-056', async () => {
			await runPwaFloor(
				PWA,
				{ prompt: 'assess it', producer: PRODUCER, print: async () => JUDGEMENT, canonical: session },
				session
			);
			const state = listByType(session, 'MODEL_EXCHANGE')[0]!.state as Record<string, unknown>;

			// The reviewer's answer is now kept — which is the whole point of ASR-11 limb 3, and was the one
			// thing this chain was waiting on.
			const answer = state.answerSpanRef as Record<string, unknown>;
			expect(answer.status, 'the reviewer answer was not retained').toBe('STORED');
			expect(answer.purgeability).toBe('RETAINED_BY_PARTICIPATION');
			expect(answer.contentHash, 'with an address that can later be verified').toMatch(/^sha256:/);

			// This fixture returns clean JSON, so no reasoning arrived — recorded as an OBSERVED ABSENCE
			// (PER-12: no obligation to solicit or procure a trace), never as a silent gap.
			const reasoning = state.volunteeredReasoningRef as Record<string, unknown>;
			expect(reasoning.status).toBe('PENDING_CONTENT_PLANE');
			expect(reasoning.reason).toMatch(/no volunteered reasoning arrived/i);
		});

		it('⭑ a MIXED reply is SPLIT — answer retained, reasoning retained PURGEABLY, blob not stored whole', async () => {
			// ⚠ THIS IS THE CASE THE RULING TURNS ON, AND IT WAS MISSING. Every other fixture returns clean JSON,
			// so nothing was ever separated — and a mutant that stored the blob whole even when mixed reddened
			// NOTHING. The one behaviour REG-D-056 was careful not to authorise had no test at all.
			const NL = String.fromCharCode(10);
			const MIXED = [
				'Let me reason about this first. The graph has a single root and no orphans.',
				JUDGEMENT,
				'That is my assessment.'
			].join(NL);

			await runPwaFloor(
				PWA,
				{ prompt: 'assess it', producer: PRODUCER, print: async () => MIXED, canonical: session },
				session
			);
			const state = listByType(session, 'MODEL_EXCHANGE')[0]!.state as Record<string, unknown>;

			const answer = state.answerSpanRef as Record<string, unknown>;
			const reasoning = state.volunteeredReasoningRef as Record<string, unknown>;
			const whole = state.rawOutputBeforeCoercionRef as Record<string, unknown>;

			// The two halves are retained under OPPOSITE classes — which is the entire reason they cannot share
			// one stored object, and why §9.7 says separate at retention.
			expect(answer.status).toBe('STORED');
			expect(answer.purgeability, 'the answer participated — PER-8').toBe('RETAINED_BY_PARTICIPATION');
			expect(reasoning.status, 'volunteered reasoning was dropped rather than retained').toBe('STORED');
			expect(reasoning.purgeability, 'reasoning participates in nothing — PER-12').toBe(
				'PURGEABLE_AT_EXPIRY'
			);

			// ⛔ AND THE BLOB IS NOT STORED WHOLE. Storing it would classify the reasoning inside it as
			// participating — permanent under PER-8 — which is the "retained whole" formulation item 23 withdrew.
			expect(whole.status, 'a mixed blob must not be stored whole').toBe('PENDING_CONTENT_PLANE');
			expect(whole.reason).toMatch(/separated at retention/i);

			// They are DIFFERENT objects, not one blob referenced twice: content-addressed keys differ, and the
			// reasoning half must be independently purgeable without touching the answer.
			expect(reasoning.storageKey).not.toBe(answer.storageKey);
		});

		// ~~it('⛔ and a NON-SEPARABLE answer is still BLOCKED — §9.7, which the ruling did not lift', …)~~
		// ⭐ STRUCK BY `JAN-EXEC` Phase 7 P7-6 I2 (`DESIGN-the-reviewer-isolated.md` §2; `REG-F-351`; `REG-D-103` (2)) — ON
		// THE REVIEWER'S PLANE, A REPLY NO ANSWER SPAN CAN BE LOCATED IN IS NOW KEPT, WHOLE, PURGEABLE. The old row said:
		// *"the answer and any reasoning cannot be separated losslessly, so §9.7's own instruction is to block. The sponsor
		// authorised retention; it did not authorise retaining a blob whose halves cannot be told apart, which is wrong in
		// one direction or the other."* Two things moved under it:
		//   · the sponsor authorised exactly that, for the reviewer: P7-6 as offered — *"keep its unparsed replies"* — was
		//     approved (`REG-D-103` (2)), after the measured run kept none of its 10 unparsed reviewer replies, and so no one
		//     could read why its reviews failed (`REG-F-351`'s pointer; `REG-F-549`);
		//   · and "wrong in one direction or the other" does not hold of such a reply. Kept PURGEABLE_AT_EXPIRY, its
		//     reasoning stays purgeable (PER-12); and no judgement rests on its bytes — a reply with no locatable object
		//     coerces to the same empty judgement whatever it says — so purging them severs no trace (PER-8's why).
		// ⛔ STILL BLOCKED ON THE EXECUTION PLANE, where an unlocatable answer may be the work product (`REG-F-351`): that
		// plane never asks (`run-model-step.test.ts`, "an UNDELIMITED prose answer is NOT retained").
		it('⭐ P7-6 I2 — a NON-SEPARABLE reviewer reply is KEPT whole, PURGEABLE_AT_EXPIRY, and the durable record points at it', async () => {
			// Both tries fail here, so the run itself throws — the record is what this asserts, not the verdict.
			const PROSE = 'I had a look and it seems broadly fine to me.';
			await runPwaFloor(
				PWA,
				{
					prompt: 'assess it',
					producer: PRODUCER,
					print: async () => PROSE,
					canonical: session
				},
				session
			).catch(() => undefined);

			const records = listByType(session, 'MODEL_EXCHANGE');
			expect(records.length, 'the failed tries were not recorded at all').toBeGreaterThan(0);
			const state = records[0]!.state as Record<string, unknown>;
			// ⭐ THROUGH THE HANDLER: the durable record accepts a stored blob beside two PENDING spans — the one combination
			// it refuses is a stored blob beside a STORED reasoning span (`model-exchange.ts`, `REG-D-056`).
			const whole = state.rawOutputBeforeCoercionRef as Record<string, unknown>;
			expect(whole.status, 'the unparsed reply is retained, on the durable record').toBe('STORED');
			expect(whole.purgeability).toBe('PURGEABLE_AT_EXPIRY');
			expect(await getArtifactStore().get(whole.storageKey as string), 'and the key holds the reply').toBe(PROSE);
			for (const f of ['answerSpanRef', 'volunteeredReasoningRef']) {
				const ref = state[f] as Record<string, unknown>;
				expect(ref.status, `${f} holds nothing: no span could be located`).toBe('PENDING_CONTENT_PLANE');
				expect(ref.reason, `${f} says where the reply is`).toMatch(/rawOutputBeforeCoercionRef/);
			}
		});

		it('a REPAIR produces a SECOND record chained to the first by a DURABLE id', async () => {
			// The first answer is unparseable, so the validator repairs — two bounded tries, two records.
			let call = 0;
			const print = async () => (++call === 1 ? 'I think the graph is fine, honestly.' : JUDGEMENT);

			await runPwaFloor(PWA, { prompt: 'assess it', producer: PRODUCER, print, canonical: session }, session);

			const records = listByType(session, 'MODEL_EXCHANGE');
			expect(records.length, 'a retry is its own record — PER-9').toBeGreaterThanOrEqual(2);

			const repair = records.find((r) => (r.state as Record<string, unknown>).exchangeRole === 'REPAIR');
			expect(repair, 'the repair try was not recorded').toBeDefined();
			const predecessor = (repair!.state as Record<string, unknown>).predecessorExchangeId as string;

			// ⭑ THE CHAIN POINTS AT A REAL AGGREGATE, NOT A RUN-LOCAL LABEL. `tryCounter` restarts per validator
			// instance and the floor runs twice per turn, so `exch-1` collided across runs (REG-D-055). The
			// predecessor link must resolve to a minted id that actually exists.
			expect(predecessor, 'the repair names no predecessor').toBeDefined();
			expect(predecessor.startsWith('mex_'), 'the link must be a minted aggregate id').toBe(true);
			expect(
				records.some((r) => r.id === predecessor),
				'the predecessor link points at a record that does not exist'
			).toBe(true);

			// And the parse outcome says WHY the first try failed, not merely that it did.
			const first = records.find((r) => (r.state as Record<string, unknown>).exchangeRole === 'INITIAL');
			const outcome = (first!.state as Record<string, unknown>).parseOutcome as Record<string, unknown>;
			expect(outcome.outcome, 'prose is an extraction failure, not a schema failure').toBe(
				'JSON_EXTRACTION_FAILED'
			);
		});
	});

});
