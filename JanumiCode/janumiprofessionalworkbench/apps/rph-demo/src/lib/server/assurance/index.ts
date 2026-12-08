// The de minimis floor Validator registry for this host — the deployment-time capability binding (§8.9 layer 2).
// Two deterministic Validators + a Reasoning-Review Validator: the reviewer `reviewer-selection.ts` selects — the tool
// JPWB_ASSURANCE_TOOL names with its configured model outside test mode, where an unconfigured reviewer is REFUSED and
// that refusal recorded (`JAN-SELREV` SR-1); the DECLARED STAND-IN under test mode unless a tool is named — the
// structural checker plus the test's stipulated remainder, `JAN-CRITREAD` J1-2. The registry is an in-process seam,
// not a persisted contract.
import {
	createValidatorRegistry,
	FLOOR_POLICY_IDS,
	identityProvenanceValidatorInstance,
	schemaInvariantValidatorInstance,
	type Identity,
	type Validator,
	type ValidatorRegistry
} from '@janumipwb/rph-assurance';
import type { ArtifactStore } from '@janumipwb/rph-ports';
import type { ExchangeSink } from './exchange-capture.js';
import {
	createAgyReasoningReviewValidator,
	type AgyPrint,
	type IndicationsSource
} from './reasoning-review-validator.js';
import {
	createStandinReasoningReviewValidator,
	STANDIN_VALIDATOR_ID,
	type StipulationLookup
} from './standin-reasoning-review-validator.js';
import {
	createModelDeclaredPolicyReviewer,
	createStandinDeclaredPolicyReviewer,
	createUnconfiguredDeclaredPolicyReviewer,
	DECLARED_REVIEW_VALIDATOR_ID,
	REPLAY_DECLARED_REVIEW_VALIDATOR_ID,
	type DeclaredPolicyReviewer,
	type DeclaredStipulationLookup
} from './declared-policy-review.js';
import { judgeModel } from './agy-cli.js';
import { configuredIndications, DECISION_MODEL_ACCEPTS_LATER_VERSIONS } from './decision-model.js';
import { assuranceModel, devinPrint, type DevinExec } from '../tools/devin-reviewer.js';
import { refusalMessage, selectReviewer, type ReviewerSelection } from './reviewer-selection.js';
import { productCallBoundFor, replayRunFor } from '../replay/replay-run.js';

export function createFloorRegistry(opts: {
	testMode: boolean;
	/** MXR-05: where the retained bytes go, and where the per-try records are collected.
	 *  ⚠ BOTH OR NEITHER. `captureTry` refuses a store supplied without a sink, because bytes retained with no
	 *  record referencing them are the orphan REG-F-336 C-2 forbids. */
	artifacts?: ArtifactStore;
	exchanges?: ExchangeSink;
	/**
	 * The model call, injectable.
	 *
	 * ⭑ WITHOUT THIS SEAM THE WIRING ABOVE IS UNTESTABLE. In test mode the registry builds the ~~deterministic
	 * MOCK reviewer~~ declared stand-in (⭑ `JAN-SELREV` SR-3: the mock's successor since `JAN-CRITREAD` J1-2), which
	 * never captures anything, so an end-to-end assertion here would observe zero
	 * exchange records and prove nothing. The only alternative is spawning a real ~~`agy`~~ reviewer program — agy,
	 * or devin, whose program has its own seam below — which means the
	 * regression that silently unwires retention would never redden a gate. This is the same reasoning that
	 * justified `AgyExec` in `REG-F-333`.
	 */
	print?: AgyPrint;
	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package Z1 — D50 (`REG-D-146`; design §12.2) — THE DECISION MODEL THE REVIEW'S POTENTIAL INDICATIONS
	 * COME FROM, handed to the reasoning-review validator beside `print` (`IndicationsSource`). ⛔ PRODUCTION HANDS NONE IN Z1: no
	 * client is built until package Z2, so every real and replayed review is refused before any reviewer call, the reason on the
	 * record (`NO_INDICATIONS_SOURCE_STATEMENT`) — the fail-closed state Z1 leaves until it merges with Z2. ⭑ A test hands a double
	 * here as it hands `print`, so the wiring stays reachable; a stand-in never answers for the model.
	 */
	indications?: IndicationsSource;
	/**
	 * ⭐ `JAN-SELREV` SR-1 — the devin PROGRAM, injectable at its exec seam, so the devin branch is reached with nothing
	 * injected but the program. Every real-path test injects `print`, which wins, so until this seam existed no test had
	 * ever reached the branch the selected reviewer (~~`REG-D-084`~~ ⭐ `REG-D-119`) runs on.
	 */
	devinExec?: DevinExec;
	/**
	 * ⭐ `JAN-EXEC` Phase 7, package Z3 — D46 — the wait `devinPrint` makes before it makes a refused call again, injectable beside
	 * the program for the same reason: absent, a real 45 s.
	 */
	devinWait?: (ms: number) => Promise<void>;
	/**
	 * ⭐ `JAN-EXEC` Phase 7, package Z3 — the lead's correction to ruling 3 — the clock `devinPrint` measures all that came before a
	 * call's last attempt on, in milliseconds: a test that scripts the validator's `clock` and devin's refusals hands the same one
	 * here, so the span the validator measures and the figure it takes off it are read off one clock. Absent, devinPrint's own
	 * monotonic wall clock, which the validator's wall clock follows in production. ⛔ Never derived from `clock`: a test that
	 * scripts `clock` as a fixed sequence of readings would have them read by devinPrint too.
	 */
	devinNow?: () => number;
	clock?: () => string;
	/**
	 * ⭐ `JAN-CRITREAD` J1-2 — the host's answer to "did the test register a stipulation for this subject, on this
	 * arm?", handed to the declared stand-in. The floor callers supply it because they know what their subject IS
	 * (a PWA, a work product); absent, nothing is ever stipulated — the stand-in then answers only what the checker
	 * judged, and the review is INCONCLUSIVE, as it was under the mock.
	 */
	stipulations?: StipulationLookup;
}): ValidatorRegistry {
	// Fail closed (§8.4): no local instruction, env var, or planner optimization may suppress the Reasoning
	// Review floor.
	// ⭐ `JAN-SELREV` SR-1 (D3) — THE REVIEWER IS THE SELECTOR'S ANSWER, the same answer both preflights act on, so the
	// three can no longer disagree (`REG-F-443`). A real reviewer is selected by NAMING a tool — symmetric with the
	// executor (⭐ `JAN-SELRES` D1: `execution/executor-selection.ts`, which `beginExecute` asks before dispatch) — and
	// the retired `JPWB_ASSESSOR='agy'` sentinel stays retired.
	//
	// ⛔ FAIL-CLOSED IS UNCHANGED AND IS THE POINT OF THE `opts.testMode` INPUT. A stand-in may be selected ONLY
	// inside test mode; outside it the real Validator is the only option, because `JPWB_ASSESSOR=mock` once
	// swapped in the content-blind mock in ANY environment while the floor still recorded SATISFIED.
	const selection = selectReviewer({ testMode: opts.testMode });
	// ⭐ Z3 — the lead's correction to ruling 3 — the clock devinPrint measures what came before a call's last attempt on: the one
	// handed in, else devinPrint's own monotonic wall clock (`devinNow`'s doc says why it is never derived from `clock`).
	const devinNow = opts.devinNow;
	const registry = createValidatorRegistry();
	registry.register(schemaInvariantValidatorInstance);
	registry.register(identityProvenanceValidatorInstance);
	if (selection.kind === 'STAND_IN')
		registry.register(
			// ⭐ THE DECLARED STAND-IN (§4.1): the structural checker's real answers, plus a CLEAN remainder only
			// where the test registered one — recorded as NOT JUDGED, and counted only by an admitting engine.
			createStandinReasoningReviewValidator({ stipulationFor: opts.stipulations ?? (() => undefined) })
		);
	else if (selection.kind === 'REPLAY') registry.register(replayReviewer(selection, opts));
	else if (selection.kind === 'REFUSED')
		// ⛔ D4 — A MISCONFIGURATION IS RECORDED, NEVER THROWN, AND NEVER AS agy's WORK. The refusal's own validator
		// id says what the record is; its `evaluate` throws the guidance, which the floor runner records as
		// `VALIDATOR_EXECUTION_FAILED` (`validators.ts`), so the floor fails closed with the reason on its face.
		// ⚠ AN INJECTED `print` DOES NOT OUTRANK IT: `print` stands in for a program, never for a configuration.
		registry.register(unconfiguredReviewer(refusalMessage(selection)));
	else
		registry.register(
			createAgyReasoningReviewValidator({
				...(opts.artifacts ? { artifacts: opts.artifacts } : {}),
				...(opts.exchanges ? { exchanges: opts.exchanges } : {}),
				...(opts.clock ? { clock: opts.clock } : {}),
				// ⭐ Package Z1 — the decision model: one handed in wins, as an injected `print` does; else the one configured
				// (`decision-model.ts`), which is none until package Z2 — and every review is then refused before a call.
				// ⭐⭐ Package L8 — D63 (`REG-D-152`): the one configured accepts ~~the versions the sponsor accepted beside the records'~~.
				// ⭐⭐ RESTATED 2026-12-06 (package L18, round 3a — D105; `REG-D-222`): the records' version and every later one, the
				// product's yes, without re-measurement.
				...decisionModelOf(opts.indications ?? configuredIndications(DECISION_MODEL_ACCEPTS_LATER_VERSIONS)),
				// ⚠ AN EXPLICITLY INJECTED `print` STILL WINS over the configured tool. It is the seam the gate uses to
				// exercise this wiring without spawning anything, and a tool selection that overrode it would make the
				// retention assertions untestable — the reason `AgyPrint` was made injectable at all.
				...(opts.print
					? { print: opts.print }
					: selection.kind === 'DEVIN'
						? {
								// ⭐ Z3 — the correction — and the clock the validator times the call by (`devinNow`).
								print: (prompt: string) => devinPrint(prompt, opts.devinExec, opts.devinWait, devinNow),
								agentId: 'devin',
								// ⭑ D4 — RESOLVED WHEN THE REVIEW RUNS, NEVER HERE. The validator calls it inside
								// `evaluate`, when `devinPrint` reads the same variable for devin's argv — so the model
								// recorded and the model run are read together, and a model gone by then is a recorded
								// failure rather than a throw out of this build.
								modelId: assuranceModel,
								// Devin brokers many vendors, so the PROVIDER is the broker, not the model family.
								// Claiming `zhipu` for a GLM model would assert a relationship this host cannot see.
								providerId: 'devin',
								// ⭐ `JAN-SELREV` SR-2 (D6) — devin REPORTS the model that answered, and a model other than
								// the one configured fails the review: the selected reviewer (~~`REG-D-084`~~ ⭐ `REG-D-119`) is
								// the model qualified, so a substitute's review is not its review. Set HERE ONLY — the fingerprint
								// and the qualification runner build the validator without it (`reasoning-review-validator.ts`).
								requireReportedModel: true
							}
						: {})
			})
		);
	return registry;
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7 completion E2 (`REG-F-523`; `REG-D-110` (3); `DESIGN-phase-7-completion.md` B1) — THE DECLARED-POLICY
 * REVIEWER, SELECTED AS THE FLOOR'S REVIEWER IS: the same selector (`selectReviewer`), so the floor and the declared reviews
 * of one host can never be judged by two different reviewers, nor one of them refused while the other runs.
 *   · STAND_IN (test mode, no tool named) — the declared stand-in, answering only where a test registered a
 *     `DECLARED_POLICY` stipulation for the unit's PWA (`declared-policy-review.ts`).
 *   · REFUSED — a reviewer that runs nothing and answers every review with the refusal: recorded, never thrown.
 *   · DEVIN / AGY — the product's own reasoning-review validator, ~~THE INSTANCE `createFloorRegistry` builds~~ ⛔ `E12F`
 *     F10: AN INSTANCE BUILT BY `createFloorRegistry`, the floor's own construction, called afresh here with this review's
 *     options — never the floor's instance, which this function does not see (the same transport, the same capture wiring,
 *     the same `requireReportedModel` on the devin branch, so its retry bound is devin's), run in the `DECLARED_POLICY`
 *     framing. ⭑ One review per (unit, policy) pair is one evaluation of this validator.
 * ⚠ THE SAME OPTIONS AS `createFloorRegistry`'s, AND ITS RULE FOR THEM: an injected `print` wins over the configured tool
 * (the seam the gate exercises the wiring through), and never over a refused configuration.
 */
export function createDeclaredPolicyReviewer(opts: {
	testMode: boolean;
	artifacts?: ArtifactStore;
	exchanges?: ExchangeSink;
	print?: AgyPrint;
	/** ⭐ Package Z1 — the decision model, as `createFloorRegistry` takes it: none in production until package Z2. */
	indications?: IndicationsSource;
	devinExec?: DevinExec;
	/** ⭐ Z3 — D46 — as `createFloorRegistry` takes it. */
	devinWait?: (ms: number) => Promise<void>;
	/** ⭐ Z3 — the correction — as `createFloorRegistry` takes it. */
	devinNow?: () => number;
	clock?: () => string;
	stipulations?: DeclaredStipulationLookup;
}): DeclaredPolicyReviewer {
	// ⭐ ~~THE FLOOR'S OWN REVIEWER INSTANCE~~ ⛔ `E12F` F10: THE FLOOR'S OWN CONSTRUCTION, NOT A SECOND COPY OF IT. This builds
	// a registry of its own (`createFloorRegistry`, with this review's options and its own exchange sink) and takes its
	// reasoning-review validator — a NEW instance, built exactly as the floor's is: its transport, its capture, devin's
	// `requireReportedModel` and so its retry bound — and runs it in the `DECLARED_POLICY` framing. It is not the instance
	// a floor run evaluates with: nothing is shared between them but the code that builds both. ⛔ A second copy of the
	// construction would be a second thing to keep in step.
	const { stipulations, ...registryOpts } = opts;
	const validator = createFloorRegistry(registryOpts).get(FLOOR_POLICY_IDS.REASONING_REVIEW)!;
	if (validator.validatorId === STANDIN_VALIDATOR_ID)
		return createStandinDeclaredPolicyReviewer({ stipulationFor: stipulations ?? (() => undefined) });
	// ⚠ WHO ANSWERS A CALL THAT THREW: the identity the host configured, ungraded — what the validator records it under too.
	const reviewing = selectReviewer({ testMode: opts.testMode });
	const tool = reviewing.kind === 'DEVIN' && !opts.print ? 'devin' : 'agy';
	const configured = (): Identity => {
		try {
			// ⭐ The merge of E12 and E4 (J3) — UNDER THE REPLAY THE REVIEWER IS THE RECORDING'S, as the floor's replay reviewer
			// names it (`replayReviewer`, below): the recording opened when the registry above was built, so this reads the same
			// run. ⛔ A replayed call that threw was answered as the host's agy, a reviewer the replay never runs.
			if (reviewing.kind === 'REPLAY') {
				const recorded = replayRunFor(reviewing.recordingDir).recording.manifest.models.reviewer;
				return {
					actorType: 'AGENT',
					agentId: recorded.agentId,
					modelId: recorded.modelId,
					providerId: recorded.providerId
				};
			}
			return tool === 'devin'
				? { actorType: 'AGENT', agentId: 'devin', modelId: assuranceModel(), providerId: 'devin' }
				: { actorType: 'AGENT', agentId: 'agy', modelId: judgeModel(), providerId: 'google' };
		} catch {
			// ⛔ A model no longer configured: the review's failure says so; the record names the tool alone.
			return { actorType: 'AGENT', agentId: tool };
		}
	};
	// ⛔ A REFUSED SELECTION's validator runs nothing and throws the refusal: answered as a failure, under its own id.
	if (validator.validatorId === UNCONFIGURED_REVIEWER_ID)
		return createUnconfiguredDeclaredPolicyReviewer(validator);
	// ⭐ R3-A F2 (the lead's delegated decision of 2026-10-16, registered as REG-D-114 (12)) — A REPLAYED DECLARED REVIEW IS
	// RECORDED AS ONE, as the floor's replayed review is (`replayReviewer`): where the registry's validator is the replay's, every
	// answer this reviewer gives carries the replay's own id, never the live reviewer's — which the run report reads as a
	// declared verdict and never counts as the model reviewer's (`scripts/phase7/run-report-core.ts`).
	return createModelDeclaredPolicyReviewer(
		validator,
		configured,
		validator.validatorId === REPLAY_REVIEWER_ID ? REPLAY_DECLARED_REVIEW_VALIDATOR_ID : DECLARED_REVIEW_VALIDATOR_ID
	);
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 8 (`DESIGN-phase-7-completion.md` §5 D2; `REG-D-111` (5); `REG-F-530`) — THE REPLAY REVIEWER: the
 * product's own validator — its call, retry, repair and capture — with the replay's `print` and the replay's clock
 * (`replay/replay-run.ts`). Its configured identity is the recording's reviewer ~~, and so is the bound a thrown call is
 * held to~~. ⭐ THE BOUND IS THE PRODUCT'S (the review of E4, finding 8): `productCallBoundFor` the recorded reviewing
 * tool, as the product's own devin and agy branches hold it (`REVIEWER_CALL_BOUND_MS`) — the recording's own bound let a
 * recording made under ANOTHER bound replay its retries as though this code had made them. A recording whose thrown
 * calls the product's bound would dispose otherwise is refused when the replay opens (`replayRunFor`,
 * `boundDisagreements`), so with the recorded elapsed time a retry still happens exactly where it happened.
 * ⭐ AND IT IS RECORDED AS A REPLAY (finding 10): its validator id — on the registry AND on every result it returns, which
 * the assessment's completion records — is `REPLAY_REVIEWER_ID`, never the live reviewer's `agy.reasoning-review` (the
 * validator writes that id into its own result, so the result is rewritten here rather than the validator changed); its
 * exchanges are graded HOST_CONFIGURED and say in their tool-call observation that the reply was replayed
 * (`replay-run.ts`, `REPLAYED_REVIEW_OBSERVATION`). ⚠ An identity grade of its own — a `REPLAYED` beside
 * `PROVIDER_REPORTED` and `HOST_CONFIGURED` — would need a ratified change to the exchange contract
 * (`ResolvedModelIdentity.evidence`; `RecordModelExchange`): the sponsor's question, not built here.
 * ⛔ AN INJECTED `print` DOES NOT OUTRANK IT. Elsewhere `print` stands in for the configured PROGRAM so a test can reach
 * the wiring; here the recording IS the program, and a second answerer beside it is the fallback `REG-D-067` forbids.
 * ⛔ A RECORDING THAT CANNOT BE READ IS A REFUSAL, RECORDED — `unconfiguredReviewer`, as a misconfigured reviewer is: the
 * floor fails closed with the reason on its face, and nothing falls back to the stand-in or a live tool.
 */
function replayReviewer(
	selection: Extract<ReviewerSelection, { kind: 'REPLAY' }>,
	opts: { artifacts?: ArtifactStore; exchanges?: ExchangeSink; indications?: IndicationsSource }
): Validator {
	let run: ReturnType<typeof replayRunFor>;
	try {
		run = replayRunFor(selection.recordingDir);
	} catch (e) {
		return unconfiguredReviewer(e instanceof Error ? e.message : String(e));
	}
	const reviewer = run.recording.manifest.models.reviewer;
	const bound = productCallBoundFor(reviewer.agentId);
	const validator = createAgyReasoningReviewValidator({
		...(opts.artifacts ? { artifacts: opts.artifacts } : {}),
		...(opts.exchanges ? { exchanges: opts.exchanges } : {}),
		print: run.reviewerPrint,
		clock: run.clock,
		// ⭐⭐ Package Z1 — D50 — ⚠ A RECORDING HOLDS NO DECISION-MODEL SCORES YET: what a replay serves for them is not designed
		// (design §12 names none). The decision model handed in, else the replay's own (`ReplayRun.indications`, none in a
		// recording read from disk); none, and the replayed review is refused. ⛔ Never the live configured one: a replay runs nothing.
		...decisionModelOf(opts.indications ?? run.indications),
		agentId: reviewer.agentId,
		modelId: reviewer.modelId,
		providerId: reviewer.providerId,
		...(bound === undefined ? {} : { callBoundMs: bound })
	});
	return {
		policyId: validator.policyId,
		validatorId: REPLAY_REVIEWER_ID,
		evaluate: async (subject, ctx) => ({
			...(await validator.evaluate(subject, ctx)),
			validatorId: REPLAY_REVIEWER_ID
		})
	};
}

/** ⭐ Package Z1 — a validator's `indications` option, where there is a source; none, and the option is absent (refused). */
const decisionModelOf = (indications: IndicationsSource | undefined): { indications?: IndicationsSource } =>
	indications === undefined ? {} : { indications };

/** ⭐ Finding 10 — the id a REPLAYED review is recorded under: never `agy.reasoning-review`, since no reviewer ran. */
export const REPLAY_REVIEWER_ID = 'replay.reasoning-review';

/** The validator a REFUSED selection registers: it runs nothing, and fails with the refusal. */
function unconfiguredReviewer(message: string): Validator {
	return {
		policyId: FLOOR_POLICY_IDS.REASONING_REVIEW,
		validatorId: UNCONFIGURED_REVIEWER_ID,
		evaluate: () => Promise.reject(new Error(message))
	};
}

/** The id a refused reviewer is recorded under — never `agy.reasoning-review`, since nothing reviewed. */
export const UNCONFIGURED_REVIEWER_ID = 'reasoning-review.unconfigured';

export { createAgyReasoningReviewValidator } from './reasoning-review-validator.js';
export { createMockReasoningReviewValidator } from './mock-reasoning-review-validator.js';
export { createStandinReasoningReviewValidator } from './standin-reasoning-review-validator.js';
