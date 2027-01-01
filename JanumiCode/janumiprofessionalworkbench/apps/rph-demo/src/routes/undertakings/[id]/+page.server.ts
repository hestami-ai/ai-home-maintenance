// Undertaking Workbench — operates one Undertaking's Professional Work Graph. It shows the LIVE graph (scoped to
// this Undertaking's PWUs), a lifecycle rollup, and the assurance / decision / baseline working sets — all read
// from the live engine. The PWA-version binding is always visible (RPH-DOC-010 §25 header).
import { error, fail } from '@sveltejs/kit';
import { parseRiskProfile } from '$lib/authoring/riskProfile';
import {
	getObject,
	getObjectOfType,
	listAssessments,
	listBaselines,
	listByType,
	listDecisions,
	driveAssessmentToAssessing,
	listExecutionPlans,
	listObservations,
	listPwus,
	listPwuTypes,
	professionalWorkGraph,
	REFERENCE_OPEN_RESIDUALS,
	SEED_UNDERTAKING,
	selectGoverningPolicies
} from '@janumipwb/rph-engine';
import {
	aggregateDispositionFor,
	buildApplicablePolicies,
	buildAssuranceView,
	uncertaintyDisclosures,
	conditionEvaluatorFor,
	type ExecutionAttemptView,
	executionAttempts,
	expectedFromOutside,
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72 — the supersession links' resolver, read by the hand-over and a composite's reviews.
	ACCEPTED_UNIT_STATES,
	effectiveDependencyIds,
	effectiveParentId,
	isBaselinePromotionPolicy,
	isCurrentUnit,
	successorLinkOf,
	type ExecutionPlanInput,
	plansForPwus,
	prunableStepIds,
	readinessUnitOf,
	rebuildProjection,
	type SequenceInstance,
	sequenceView,
	startableStepIds,
	startReadiness,
	startRefusal,
	traceabilityProjector,
	transitionRows
} from '@janumipwb/rph-projections';
// JAN-RETRYCAP (N-12): the kernel's own attempt counter, so this loader supplies the number the ENGINE would
// compute rather than one that merely agrees with it today.
import {
	attemptsMadeFrom,
	capabilityIdentities,
	lastFailureClassFrom
} from '@janumipwb/rph-domain';
import {
	buildPwaExport,
	dispatch,
	getArtifactStore,
	getEngine,
	getRegisteredIntent,
	hostNow,
	isTestMode,
	mintUiId,
	uiSession,
	type SponsorSession
} from '$lib/server/workbench';
import {
	declaredRerunOffer,
	evidenceRefusals,
	foldAfterRerun,
	governingDeclaredPolicies,
	independenceRefusal,
	NEVER_ASSESSED,
	nothingToJudge,
	planDeclaredSignoff,
	RERUN_DECLARED_REVIEWS,
	STALE_VERSION,
	unsatisfyingReviews,
	type DeclaredSignoff,
	type GoverningDeclaredPolicy,
	type OtherDeclaredVerdict
} from '$lib/server/assurance/declared-policy-signoff';
// ⭐ `JAN-EXEC` Phase 7 completion E2 — the declared policies' reviews: the seam, its input, and the capture of its calls.
import { createDeclaredPolicyReviewer } from '$lib/server/assurance/index';
import type { DeclaredPolicyAnswer } from '$lib/server/assurance/declared-policy-review';
import {
	declaredPolicyReviewInput,
	type DeclaredReviewAct,
	type DeclaredReviewCommand,
	type DeclaredReviewFile,
	type DeclaredReviewWorkProduct
} from '$lib/server/assurance/review-input';
import { createExchangeSink } from '$lib/server/assurance/exchange-capture';
import { recordExchanges } from '$lib/server/assurance/exchange-recorder';
import { anyStipulationRegistered, stipulationFor, workUnitPwaOf } from '$lib/server/stipulations';
import type {
	AssuranceSubject,
	DeclaredInstruction,
	DeclaredUnitWithoutWork,
	Identity,
	ProfessionalRationaleSummary
} from '@janumipwb/rph-assurance';
import { assurancePreflight } from '$lib/server/assurance/preflight';
import { actingActor } from '$lib/server/identity';
import { runModelInvocationStep, sessionHoldsOf, type EarlierAttemptReach, type ResendWork, type TurnFeedback } from '$lib/server/execution/run-model-step';
import { runWorkProductFloor } from '$lib/server/execution/work-product-floor';
import { escalatedReviewNote } from '$lib/server/execution/floor-over-subject';
import { isPersonStep, PERSON_DECISION_ARTIFACT_TYPE } from '$lib/server/execution/person-step';
import { offerPersonDeliveryProducts, recordUnchanged } from '$lib/server/execution/person-delivery-work-product';
import {
	baselineAcceptanceType,
	baselineConfirmationInput,
	confirmedBaselineForDelivery,
	releaseCandidatesForDelivery,
	type ReleaseCandidate
} from '$lib/server/execution/person-baseline-candidate';
import { submitPersonJudgment } from '$lib/server/execution/person-decision-writer';
import { acceptanceRecord } from '$lib/server/execution/person-acceptance-record';
import { approvedBySponsor, readPersonBaselineApproval, type PersonBaselineApproval } from '$lib/server/execution/person-baseline-approval';
import {
	MATERIALS_CHANGED,
	offerPersonSupportingEvidence,
	reviewPersonDeliveryMaterials,
	type SelectedPersonEvidence
} from '$lib/server/execution/person-supporting-evidence';
import {
	offerOtherPersonWorkProducts,
	reviewOtherPersonWorkProduct,
	type SelectedSupportingPersonProduct
} from '$lib/server/execution/person-other-supporting-products';
import {
	describeRefusedEvidence,
	joinProcessEvidence,
	noFindingNote,
	type JoinedProcessEvidence
} from '$lib/server/execution/evidence-join';
import {
	admittedViewRef,
	deliverableFiles,
	deliverableViewRefOf,
	hostSequenceOf,
	namedViewOf,
	readDeliverableView,
	recordDeliverableView,
	runsOfTry,
	sequenceCount,
	takeManifest,
	unitBaselineOf,
	type DeliverableViewRef,
	type DeliverableViewRecord,
	type UnitBaseline
} from '$lib/server/execution/deliverable-view';
import { commandLine } from '$lib/server/assurance/process-result-render';
import { governedToolCallReport } from '$lib/server/tools/observed-tool-calls';
import {
	classifyTrend,
	mayRetry,
	reviewSeesPriorFindings
} from '$lib/server/execution/loop-detection';
import { reasoningReviewCriteria, tallyCriteria } from '$lib/server/floor';
import { getExecutionSession } from '$lib/server/execution/model';
import {
	executorRecordIdentity,
	executorRefusalMessage,
	selectExecutor,
	type RunnableExecutorSelection
} from '$lib/server/execution/executor-selection';
import { resolveContextPolicy } from '$lib/server/execution/context-policy';
import { contextPolicyIdForStep, stepBindingFor } from '$lib/server/execution/step-binding';
import { beginExecuteSteps, chg } from '$lib/server/execution/begin-execute-steps';
import { durableSessionsRoot, resolveUndertakingSandbox } from '$lib/server/execution/workspace-host';
// ⭐ `JAN-EXEC` P7-6R R-1 — the stopped unit, read from the record: its wait, the person's three choices, and RD7's rebuild.
import {
	attemptKeyOf,
	RATIONALE_REQUIRED,
	rebuildProcessRun,
	rebuildProducingTurn,
	recoveryViewOf,
	RERUN_REVIEW,
	RERUN_WORK,
	rerunReviewRefusal,
	rerunWorkAfterOf,
	rerunWorkRefusal,
	stepActOnAwaitedChoice,
	stopAtRefusal,
	stoppedUnitOf,
	tryOfWorkProduct,
	producingExchangeOf,
	verifiedBytes,
	waitingStepOf,
	waitReasonFor,
	type RebuiltProducingTurn,
	type RecoveryView,
	type StoppedUnit
} from '$lib/server/execution/stopped-unit-recovery';
// ⭐ `P76F-A` A3 (RD4) — what authorises each of the person's choices, cited after their own words in its Decision.
import {
	ABANDON_FROM_WAITING_CITATION,
	decisionRationale,
	RERUN_REVIEW_CITATION,
	rerunWorkCitation,
	RERUN_DECLARED_REVIEWS_CITATION,
	DECLARED_RERUN_RATIONALE_REQUIRED,
	// ⭐⭐ Package L16 — D71 — what authorises a re-run of the work a unit's declared reviews rejected, and what the person must type.
	REJECTED_RERUN_RATIONALE_REQUIRED,
	RERUN_REJECTED_WORK_CITATION,
	// ⭐⭐ Package L17a — D72 — what authorises sending the work back to an earlier unit, and what the person must type.
	REPLACE_REACHED_WORK_CITATION,
	SEND_BACK_RATIONALE_REQUIRED,
	SPONSOR_MISSING_STEP_BACK
} from '$lib/server/execution/recovery-authority';
// ⭐⭐ `JAN-EXEC` Phase 7, package L16 — D71 (`REG-D-163` (2)) — a unit its declared reviews rejected: what the page offers, and the findings.
import { RERUN_REJECTED_WORK, rejectedRerunOffer } from '$lib/server/execution/rejected-rerun';
// ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72 (`REG-D-166` (1)) — a unit its declared reviews rejected: the units its work may be sent back to,
// and the replacement that sends it.
import {
	REPLACE_REACHED_WORK,
	replacementPlan,
	roundStageRecordIdsOf,
	sendBackOffer,
	supersededWorkNotice,
	withRoundRecords,
	type ReplacedUnit
} from '$lib/server/execution/send-back';
// ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — D73's rule with D87 and D72 (the lead's rulings 3, 4, 7 and 14) — the way back the round's records offer,
// read once for the page's offers, its acts and the lane (`wayBackOffer`).
// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2 — row 2 (`REG-F-677`; the lead's §8.3 ruling 3) — and the sentences naming each Historian's assessment of the
// round that no stage record names (`historianRecordMissingSentences`).
import {
	historianRecordMissingSentences,
	isNoActionCase,
	offersRerunInPlace,
	personDecides,
	rerunRefusedByRule,
	sendBackCandidatesOf,
	sendBackRefusedByRule,
	sponsorDecidesBecause,
	sponsorDecidesStatement,
	wayBackOffer,
	type NoActionCase,
	type SponsorDecidesBecause,
	type WayBackOffer
} from '$lib/server/execution/loop-rule';
import { STOP_RUN, stoppedSponsorDecisionOf, sponsorEscalationOf } from '$lib/server/execution/sponsor-escalation';
// ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — design D85 (`REG-D-167` (4); `REG-D-169`) — where each executor session is kept and how it opens; D77
// (`REG-D-166` (4)) — what a successor's first turn and D71's re-run carry after the instruction, and the tactic record; D74 to D76 (`REG-D-166` (3)) —
// the assurance stage at a rejected sign-off, which the page offers once per round (the lead's ruling (B)).
import { executorSessionPlaceOf, reviewedTryHeld } from '$lib/server/execution/executor-session';
import {
	READ_EARLIER_ATTEMPT_TOOL,
	recordEarlierAttemptRead,
	recordHoldings,
	recordRowsOf,
	replacedLineOf,
	replacedLineSentence,
	unitConversationOf,
	type EarlierAttemptPort
} from '$lib/server/execution/earlier-attempt-record';
import { splitExecutionEnvelope } from '$lib/server/execution/execution-contract';
// ⭐ The lead's rulings (h) and (k) on the review's fourth and fifth re-checks — the one describer of a thrown value, which cannot throw: the step's end,
// its notes and the annotator, the session place's refusal and package N's two failure reasons describe through it.
import { describedThrow } from '$lib/server/described-throw';
import { IN_MEMORY_SESSION, type ExecutorSessionPlace } from '$lib/server/execution/producer-session';
import { feedbackForRerun, feedbackForSuccessor, successorRoundOf, takeTacticRecord } from '$lib/server/execution/successor-feedback';
import {
	assuranceStageOffer,
	rerunHistorian,
	openRecurrencesOf,
	runAssuranceStage,
	// ⭐ L17b2 (Codex's L17B2C-A01; the lead's r26 (1), r26a) — what the round's rule reads of the stage: its hold and the round's open recurrences.
	WAY_BACK_STAGE_READERS,
	type StagePartOutcome
} from '$lib/server/assurance/assurance-stage';
import { runProcessResultFloor } from '$lib/server/execution/process-result-floor';
import type { ObservedProcessRun } from '$lib/server/tools/process-run-observer';
// ⭐ `JAN-NOANS`: the `resolveJudgeModel` import is GONE from this route, and its absence is the check. It was
// the last live reference to the REVIEWER's model on the EXECUTION path — `REG-F-356`'s defect, whose final
// residue survived in the host-configured fallback identity below. Lint is what reports a relapse.
// ⭐ `JAN-SELRES` RS-1 (D4): and `resolveExecutorModel`/`resolveExecutorToolId` are gone too — the fallback identity
// comes from the executor SELECTION, the one read that also opened the executor.
import {
	HISTORIAN_VALIDATOR_ID,
	acceptedWorkFile,
	// ⭐⭐ L17b8b (D103; `REG-F-713`) — the Intent in force, read when the page proposes a unit (`resolveIntentId`).
	effectiveIntentOf,
	resolveInvocationSubject,
	resolvePwuTypeFacts,
	resolveUndertakingStatement,
	withUndertakingSection,
	type AcceptedWorkDependency,
	type ReviewCriteriaPolicy,
	type UndertakingStatement
} from '@janumipwb/rph-application';
// ⭐ `PromptTemplate` IS NO LONGER IMPORTED HERE, and its absence is the check. Its only use in this route was
// the assertion `pwuType?.promptTemplate as PromptTemplate | undefined`; `resolvePwuTypeFacts` PARSES that
// object now, so the route has no reason to name the type at all. Lint reports a relapse.
import type { ActorReference, ContextSpecification } from '@janumipwb/rph-contracts';

// ⭐ D84 (Q6) — `EXECUTION_TENANT_PREFIX` MOVED, whole, to `$lib/server/stage-deps`, with the runners that read it.
import {
	EXECUTION_TENANT_PREFIX,
	NOTHING_RECORDED,
	personFormRefusal,
	runMultiParty,
	runSponsorAssurance,
	runSponsorSteps,
	runSteps,
	stageDepsOf,
	stageRecordDepsOf,
	type SponsorAct,
	type Step
} from '$lib/server/stage-deps';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

type PwuRecord = ReturnType<typeof listPwus>[number];
type ShapedPlans = ReturnType<typeof plansForPwus>;
type EngineEvents = ReturnType<ReturnType<typeof getEngine>['readAllEvents']>;

/** Lifecycle rollup: count PWUs by their workLifecycleState (defaulting to PROPOSED). */
function buildLifecycleRollup(pwus: ReturnType<typeof listPwus>): Record<string, number> {
	const rollup: Record<string, number> = {};
	for (const p of pwus) {
		const s = String((p.state.workLifecycleState ?? 'PROPOSED') as string);
		rollup[s] = (rollup[s] ?? 0) + 1;
	}
	return rollup;
}

/** One pwuList row: resolve the Instance -> Type name/PWA (§14 / §28). */
function mapPwuRow(engine: ReturnType<typeof getEngine>, p: PwuRecord) {
	const typeId = p.state.pwuTypeId ? String(p.state.pwuTypeId as string) : '';
	const type = typeId ? getObject(engine, typeId) : undefined;
	let typeName: string;
	if (type) {
		typeName = String((type.name ?? typeId) as string);
	} else if (p.state.isLocalExtension) {
		typeName = 'Undertaking-local extension';
	} else {
		typeName = '—';
	}
	const workLifecycleState = String((p.state.workLifecycleState ?? '') as string);
	const personStep = undertakingOfCurrentPersonLeaf(p.id) !== undefined;
	return {
		id: p.id,
		title: String((p.state.title ?? p.id) as string),
		workLifecycleState,
		executionState: String((p.state.executionState ?? '') as string),
		assuranceState: String((p.state.assuranceState ?? '') as string),
		takesEvidence: takesProposedEvidence(p.id),
		typeName,
		typePwaId: type ? String((type.pwaId ?? '') as string) : '',
		personStep,
		/** Whether a person’s step is accepted or ended: `abandonPwu` refuses it by the same rule. */
		personStepOver: personStep && signoffOver(workLifecycleState),
		requiresSponsorSignoff: isBaselineAcceptanceStep(p.id),
		start: workLifecycleState === 'PROPOSED' ? startOfferOf(engine, p.id) : null
	};
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package M — WHETHER THE PAGE OFFERS BEGIN & EXECUTE ON A PROPOSED UNIT, AND WHY NOT (`REG-D-135` (2);
 * design D3, D4, D5; SPEC-001 :3244: the offered set *"SHALL equal the set the engine would admit"*). Read from the ONE rule
 * the engine's refusal reads (`startReadiness`, the refusal at `MarkPwuReady`), over the same stored record — so the page
 * never offers what the engine refuses, and never withholds what it admits. ⛔ The page offered Begin & Execute on every
 * PROPOSED row (`+page.svelte`), the root's included before its children had run (`REG-F-578`). ⚠ No fail-open is needed:
 * the record the engine reads is the record this reads, so the engine's disposition is always determinable here.
 * `kinds` names each reason for the lane (`phase7-operator.ts`), which ends a run on a loop before any press (D5).
 * ⭐⭐ Package O — D21 (design revision 3; `REG-F-582`) — AND WHAT THE UNIT EXPECTS FROM OUTSIDE THIS UNDERTAKING (`outside`, the
 * page's words, `expectedFromOutside`; null when nothing): an input no unit of it produces, shown on the unit's row beside its
 * offer or its reason, and ⛔ never a reason to withhold Begin & Execute.
 * ⭐ L17c-7 (D79, amended 2026-12-25) — And not on Baseline Acceptance while the policy its sign-off needs does not govern it: the act would be refused.
 */
function startOfferOf(
	engine: ReturnType<typeof getEngine>,
	pwuId: string
): {
	readonly offered: boolean;
	readonly reason: string | null;
	readonly kinds: readonly string[];
	readonly outside: string | null;
} {
	const r = startReadiness(pwuId, (id) => readinessUnitOf(id, getObject(engine, id)));
	const held = r.startable && lacksPromotionPolicy(pwuId);
	return { offered: r.startable && !held, reason: held ? PROMOTION_POLICY_NEEDED : r.reason, kinds: r.kinds, outside: expectedFromOutside(r.outside) };
}

/** §38 "applicable policies" per PWU — the required-but-unassessed join, kept only where non-empty. */
function buildApplicablePoliciesView(
	engine: ReturnType<typeof getEngine>,
	pwus: ReturnType<typeof listPwus>,
	view: ReturnType<typeof buildAssuranceView>
) {
	// ⭐ L17c-7 (D79, amended 2026-12-25) — the Historian judges under a policy's own ID, and its verdict is none of the policy's reviews: the kernel leaves it
	// out of a policy's latest verdict, and so does this table.
	const byReviewers = Object.fromEntries(Object.entries(view.assessments)
		.filter(([, { validatorImplementationIdentity }]) => validatorImplementationIdentity !== HISTORIAN_VALIDATOR_ID));
	return pwus
		.map((p) => {
			const typeId = p.state.pwuTypeId ? String(p.state.pwuTypeId as string) : '';
			const type = typeId ? getObject(engine, typeId) : undefined;
			const asStrings = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
			// THE SAME DETERMINATION THE ENGINE ENFORCES (REG-F-029 review finding (a)). `buildApplicablePolicies`
			// is pure over id arrays and cannot run §5.1 itself, so without this the view reported every DECLARED
			// policy as governing — and said so about pairs the engine refuses, e.g. the root PWU's
			// `pol_baseline_promotion`. Supplying the outcome does not hide those rows (§8.4: inapplicable coverage
			// is EXPLAINABLE, never silent); it labels them.
			const determination = selectGoverningPolicies(engine, p.id);
			const outcomeByPolicy: Record<string, string> = {};
			for (const id of determination.selected) outcomeByPolicy[id] = 'REQUIRED';
			for (const e of determination.excluded) outcomeByPolicy[e.policyId] = e.reason;
			const rows = buildApplicablePolicies({
				pwuId: p.id,
				directPolicyIds: asStrings(p.state.assurancePolicyIds),
				typeRequiredPolicyIds: asStrings(type?.requiredAssurancePolicyIds),
				view: { ...view, assessments: byReviewers },
				outcomeByPolicy
			});
			return {
				pwuId: p.id,
				pwuTitle: String((p.state.title ?? p.id) as string),
				rows,
				// DOC-004 §28.2, folded by the kernel (REG-E-024(b)). The table above lists N verdicts; §28.1 says
				// the aggregate "must preserve the strictest unresolved disposition" and "must not be reduced to a
				// numerical average" — rules about a value the reader was previously left to compute by eye.
				aggregate: aggregateDispositionFor(rows)
			};
		})
		.filter((x) => x.rows.length > 0);
}

/**
 * Shape one EXECUTION_PLAN aggregate into the pure-view ExecutionPlanInput (steps + transition graph).
 *
 * `events` is threaded for the FOURTH authority limb (JAN-RETRYCAP / N-12): RPH-EXE-008's cap is decided by a
 * COUNT of `ExecutionStepStarted`, not by anything on the aggregate, so the plan's own state cannot answer it and
 * the projection had no way to know a step was exhausted.
 *
 * `attemptsMadeFrom` is called PER STEP rather than folded into a map here, deliberately: the counting rule
 * (Started counts, Retried does not, a wait/resume continues the same attempt) is the engine's, and a map built
 * locally would be a second copy of it — which is exactly the defect this work package removed one layer down.
 * The scan is O(steps x events); at demo scale that is cheaper than a divergence.
 */
function shapeExecutionPlanInput(
	pl: ReturnType<typeof listExecutionPlans>[number],
	events: EngineEvents,
	objectExists: (id: string) => boolean
): ExecutionPlanInput {
	const asRec = (v: unknown): Record<string, unknown> =>
		v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
	return {
		id: pl.id,
		workUnitId: String((pl.state.workUnitId ?? '') as string),
		status: String((pl.state.status ?? '') as string),
		...(typeof pl.state.planVersion === 'number' ? { planVersion: pl.state.planVersion } : {}),
		steps: (Array.isArray(pl.state.steps) ? pl.state.steps : []).map((raw) => {
			const s = asRec(raw);
			return {
				id: String((s.id ?? '') as string),
				stepType: String((s.stepType ?? '') as string),
				purpose: String((s.purpose ?? '') as string),
				stepState: String((s.stepState ?? '') as string),
				...(s.runtimeBindingId ? { runtimeBindingId: String(s.runtimeBindingId as string) } : {}),
				// DWP-09: a resolved BRANCH's recorded decision. Without it the UI would re-derive first-match and could
				// show a different arm than the engine already committed to.
				...(s.selectedTransitionId
					? { selectedTransitionId: String(s.selectedTransitionId as string) }
					: {}),
				// N-12: the count the retry cap is decided against, from the SAME kernel function the engine uses.
				attemptsMade: attemptsMadeFrom(events, pl.id, String((s.id ?? '') as string)),
				// REG-E-025: the §36 fact, from the SAME kernel fold the engine's retry refusal uses. Without it
				// the tab offers `retry` on a step whose last failure class forbids it and the engine rejects the
				// click — F-29's invariant, sixth instance.
				...(() => {
					const c = lastFailureClassFrom(events, pl.id, String((s.id ?? '') as string));
					return c === undefined ? {} : { lastFailureClass: c };
				})(),
				// N-21: RPH-EXE-005's fact — which REQUIRED input artifacts do not resolve. Resolved HERE because only
				// this layer has a store; the RULE is the engine's and is applied identically (`required` defaults
				// TRUE, an absent artifactId is out of scope, presence is a store read).
				unresolvedRequiredInputs: (Array.isArray(s.inputBindings) ? s.inputBindings : [])
					.map((b) => asRec(b))
					.filter((b) => (typeof b.required === 'boolean' ? b.required : true))
					.map((b) => (typeof b.artifactId === 'string' ? b.artifactId : ''))
					.filter((id) => id !== '' && !objectExists(id))
			};
		}),
		// N-12: the RetryPolicy bag verbatim — `retryCapFrom` in the kernel applies the cap convention, so this
		// loader never decides what "no valid maxAttempts" means.
		...(pl.state.retryPolicy === undefined ? {} : { retryPolicy: pl.state.retryPolicy }),
		// DR-004 DWP-01 — the transition graph (empty ⇒ linear). Fed to the flow gate + a future graph view.
		transitions: (Array.isArray(pl.state.transitions) ? pl.state.transitions : []).map((raw) => {
			const t = asRec(raw);
			return {
				...(t.id ? { id: String(t.id as string) } : {}),
				...(t.sourceStepId ? { sourceStepId: String(t.sourceStepId as string) } : {}),
				...(t.targetStepId ? { targetStepId: String(t.targetStepId as string) } : {}),
				...(t.transitionType ? { transitionType: String(t.transitionType as string) } : {}),
				...(t.conditionExpression !== undefined
					? { conditionExpression: t.conditionExpression }
					: {})
			};
		})
	};
}

/** Per-plan flow read-models (startable frontier, prunable arms, transition rows) via one evaluator per plan. */
function buildExecutionReadModels(plans: ShapedPlans, engineEvents: EngineEvents) {
	const startableStepByPlan: Record<string, string[]> = {};
	const prunableStepByPlan: Record<string, string[]> = {};
	const transitionRowsByPlan: Record<string, ReturnType<typeof transitionRows>> = {};
	for (const pl of plans) {
		const evalGuard = conditionEvaluatorFor(pl, engineEvents);
		const sids = startableStepIds(pl, evalGuard);
		if (sids.length) startableStepByPlan[pl.id] = sids;
		const prunable = prunableStepIds(pl, evalGuard);
		if (prunable.length) prunableStepByPlan[pl.id] = prunable;
		const rows = transitionRows(pl, evalGuard);
		if (rows.length) transitionRowsByPlan[pl.id] = rows;
	}
	return { startableStepByPlan, prunableStepByPlan, transitionRowsByPlan };
}

/** Fold the Execution* event stream into §10.4 attempt records, scoped to these plans and keyed by step. */
function buildAttemptsByStepId(
	plans: ShapedPlans,
	events: EngineEvents
): Record<string, ExecutionAttemptView[]> {
	const stepTypeById: Record<string, string> = {};
	for (const pl of plans) for (const s of pl.steps) stepTypeById[s.id] = s.stepType;
	const scopedPlanIds = new Set(plans.map((pl) => pl.id));
	const attemptsByStepId: Record<string, ExecutionAttemptView[]> = {};
	for (const a of executionAttempts(events, stepTypeById)) {
		if (scopedPlanIds.has(a.executionPlanId)) {
			attemptsByStepId[a.stepId] ??= [];
			attemptsByStepId[a.stepId].push(a);
		}
	}
	return attemptsByStepId;
}

export const load: PageServerLoad = ({ params, locals }) => {
	const engine = getEngine();
	// TYPED, not merely existent: `params.id` arrives from the URL, and a type-blind read rendered a
	// PWA's own name as this Undertaking's without throwing (REG-F-199 residue 1). One throw still
	// covers both cases — the seam returns undefined for wrong-type AND for absent.
	const u = getObjectOfType(engine, 'UNDERTAKING', params.id);
	if (!u) throw error(404, 'Undertaking not found');
	const pwa = getObject(engine, String(u.pwaId as string));
	// The bound PWA's PWU Types are the instantiable options (§14 / §28: an instance realizes a type).
	const pwuTypeOptions = listPwuTypes(engine, String(u.pwaId as string)).map((t) => ({
		id: t.id,
		name: String((t.state.name ?? t.id) as string),
		pwuKind: String((t.state.pwuKind ?? '') as string)
	}));

	const graph = professionalWorkGraph(engine, {
		undertakingId: params.id,
		openResiduals: params.id === SEED_UNDERTAKING ? REFERENCE_OPEN_RESIDUALS : []
	});

	const pwus = listPwus(engine, params.id);
	const rollup = buildLifecycleRollup(pwus);
	// Instance -> Type navigation (§14 / §28): each PWU Instance links to its PWU Type definition (in its PWA).
	const pwuList = pwus.map((p) => mapPwuRow(engine, p));

	// The §38 Assurance View (DOC-004 §38 "Assurance Workbench Requirements") — a fold over the assurance events,
	// NOT the raw object store. This surfaces what the object store cannot: the validator implementation identity
	// (Increment 37), the INDEPENDENCE STATUS (Increments I2/I4 — 'VERIFIED' when the §39-inv-8 check ran and
	// passed, 'VIOLATED' on an AssuranceIndependenceViolated, undefined = unknown, never a fabricated pass), the
	// disposition, and the open conditions a CONDITIONALLY_SATISFIED verdict leaves. Joined by assessment id onto
	// the working set. This is the read model's FIRST live consumer; before, §38 was folded but never rendered.
	// W4-INC-1 (WP-4-007): the intent-to-baseline TRACEABILITY surface. The `traceabilityProjector` (rph-projections,
	// built in W2-INC-3) folds the event log into a typed link graph but had no UI consumer — the clearest
	// "backend built, UI absent" gap. Rebuild it and scope to this Undertaking: every typed link touching one of
	// its PWUs (TRACES_TO_INTENT / DECOMPOSES / CHILD_OF / ASSESSES / ABOUT / OBLIGATION_OF / BASELINES). Read-only,
	// derived, no authority (master invariant 9).
	const pwuIdSet = new Set(pwus.map((p) => p.id));
	const traceView = rebuildProjection(traceabilityProjector, engine.readAllEvents());
	const traceLinks = traceView.links
		.filter((l) => pwuIdSet.has(l.from) || pwuIdSet.has(l.to))
		.map((l) => ({ from: l.from, to: l.to, type: l.type }));
	const traceCounts: Record<string, number> = {};
	for (const l of traceLinks) traceCounts[l.type] = (traceCounts[l.type] ?? 0) + 1;

	// ── THE F-6 LEAK, CLOSED (SPEC-001 INV-02 / FORK-9, 2026-07-28) ─────────────────────────────────────────
	//
	// These four reads were engine-GLOBAL, so a brand-new Undertaking rendered the SEEDED Undertaking's 65
	// assessments, 2 decisions and 2 baselines. The execution plane below was fixed for exactly this bug (see
	// "the F-6 fix" comment) and its four siblings here were left — which is what made the leak survive: on the
	// seeded Undertaking it is invisible, because that Undertaking owns every object in the workspace.
	//
	// The scope is now REQUIRED by the signature rather than remembered at the call site; `queries.ts`'s
	// `QueryScope` records why that difference is the whole repair.
	const undertakingScope = { kind: 'UNDERTAKING', undertakingId: params.id } as const;
	const view = buildAssuranceView(engine.readAllEvents());
	// DR-002 W-5 — the uncertainty disclosure, derived from the EVENT LOG and deliberately not from the assessment
	// object. `AssuranceAssessment.residualUncertainty` exists and is always `[]`: the assurance handler records
	// that "the object's [] is SILENCE, not a finding of 'none'", and reconciling it is the §32 increment. Reading
	// the object here would render silence as a professional's finding of none — O-8-R7, committed by the very
	// component built to satisfy it. Measured on the reference seed: 0 statements on objects, 1 across 32
	// completion events.
	const disclosures = uncertaintyDisclosures(
		engine.readAllEvents(),
		pwus.map((p) => p.id)
	);
	const assessments = listAssessments(engine, undertakingScope).map((a) => {
		const v = view.assessments[a.id];
		return {
			id: a.id,
			policy: String((a.state.assurancePolicyId ?? '') as string),
			state: String((a.state.assessmentState ?? '') as string),
			// §38 fields — undefined renders as 'unknown', never as a false 'none' (the load-bearing distinction).
			disposition: v?.disposition ?? '',
			independenceStatus: v?.independenceStatus ?? '',
			validatorIdentity: v?.validatorImplementationIdentity ?? '',
			validatorVersion: v?.validatorImplementationVersion ?? '',
			openConditions: v?.openConditions ?? [],
			// The rest of §38, now sourced (Increments E/F + missingEvidence follow-up). `missingEvidence` is the
			// policy's required-evidence set not yet received (empty = the policy requires none — a real sourced none).
			claimsEvaluated: v?.claimsEvaluated ?? [],
			evidenceConsidered: v?.evidenceConsideredIds ?? [],
			controlActions: v?.controlActions ?? [],
			missingEvidence: v?.missingEvidence ?? [],
			// ⭐ §4.4 — what the verdict rests on: criteria a reviewer evaluated, and criteria a TEST stipulated.
			criteria: tallyCriteria(Object.values(v?.criterionResults ?? {})),
			findings: (v?.observations ?? []).map((o) => ({
				code: o.findingCode,
				severity: o.severity,
				statement: o.statement,
				disposition: o.disposition
			})),
			waivers: (v?.waivers ?? []).map((w) => ({
				id: w.waiverDecisionId,
				status: w.status,
				findings: w.waivedFindingIds
			})),
			invalidations: (v?.invalidations ?? []).map((i) => ({
				status: i.status,
				objectId: i.invalidatedObjectId,
				reason: i.reason ?? ''
			}))
		};
	});

	// §38 "applicable policies" per PWU — the required-but-unassessed join. A PWU's applicable set is its own
	// assurancePolicyIds plus its PwuType's requiredAssurancePolicyIds (object state, not events); buildApplicablePolicies
	// marks each assessed or not. Only PWUs that actually have applicable policies are surfaced.
	const applicablePolicies = buildApplicablePoliciesView(engine, pwus, view);
	const observations = listObservations(engine, undertakingScope).map((o) => ({
		id: o.id,
		severity: String((o.state.severity ?? '') as string),
		statement: String((o.state.statement ?? '') as string),
		disposition: String((o.state.disposition ?? '') as string),
		// WHAT THE FINDING IS ABOUT (S-1b / B-3). Dropped until now, so the surface could list findings and could
		// not say which work they faulted — and the reject affordance must be offered ONLY where a blocking
		// finding actually stands. This is the same field `hasBlockingObservationFor` reads in the engine, so the
		// affordance and the gate now ask the same question of the same data instead of two different ones.
		subjectObjectIds: Array.isArray(o.state.subjectObjectIds)
			? (o.state.subjectObjectIds as unknown[]).map(String)
			: []
	}));
	// ── THE EVIDENCE WORKING SET (JAN-SLICE-SWP-06) ─────────────────────────────────────────────────────────
	//
	// ⚠ THE SURFACE COULD ASSURE AND COULD NOT EVIDENCE, AND THAT IS THE GAP F-4 NAMED. `ProposeEvidence`,
	// `AdmitEvidence` and `SubmitEvidenceForAssessment` appeared ZERO times anywhere under `apps/rph-demo`
	// (positive control at the time of writing: `CreatePwa` 5 files, `PromoteBaseline` 2, `AbandonPwu` 2), so a
	// human could sign work off through this workbench having produced no evidence at all — while the ENGINE
	// Slice `E2E-001` asserts on the other plane that an assessment must name "BOTH what it assessed AND the
	// evidence it considered".
	//
	// `status` is the ratified `Evidence.status` (PROPOSED -> ADMISSIBLE), so the surface can offer admission
	// exactly where it is legal and nowhere else — the affordance and the engine's own precondition
	// (`fromStates('PROPOSED')`) ask the same question of the same field.
	// ⚠⚠ THIS LIST IS WORKSPACE-WIDE, WHICH IS A DEPARTURE FROM THIS PAGE'S SCOPING DISCIPLINE, AND IT IS STATED
	// RATHER THAN QUIETLY SHIPPED. `listAssessments` / `listObservations` / `listDecisions` / `listBaselines` all
	// take a REQUIRED `QueryScope` because they are subject-bindable. EVIDENCE IS NOT ONE OF THEM: an Evidence
	// object names no subject — it carries `supportsClaimIds`, and a claim names the subject — so binding it to an
	// Undertaking is a TWO-HOP resolve, and evidence supporting no claim yet has no hop at all. The engine
	// therefore ships no `listEvidence(h, scope)`, and inventing one here would put a second, weaker answer beside
	// the four that already exist.
	//
	// The visible consequence is disclosed in the panel's own heading rather than hidden: an operator sees every
	// Evidence object in the workspace, including the reference drive's sixteen. What is NOT workspace-wide is the
	// ACT — `evidenceSubjectPwuId` above is scoped, and the admit/submit affordances render only when this
	// Undertaking has an assessment open to evidence.
	const evidence = listByType(engine, 'EVIDENCE').map((e) => ({
		id: e.id,
		status: String((e.state.status ?? '') as string),
		evidenceType: String((e.state.evidenceType ?? '') as string),
		scope: String((e.state.scope ?? '') as string),
		supportsClaimIds: Array.isArray(e.state.supportsClaimIds)
			? (e.state.supportsClaimIds as unknown[]).map(String)
			: []
	}));
	// The PWU whose assessment is currently open to evidence, if one is — the subject the admit/submit
	// affordances act on.
	//
	// ⚠ DERIVED FROM THE ENGINE'S OWN OPEN SET, AND ITS REMAINING LIMITATION IS DISCLOSED RATHER THAN HIDDEN.
	// Evidence in RPH attaches to CLAIMS, not to PWUs (`ProposeEvidence` carries `supportsClaimIds` and names no
	// subject), and the evidence THIS SURFACE mints supports no claim — `recordAssurance` drives with
	// `claimIds: []` — so a freshly proposed object cannot say which work it is about.
	//
	// ⚠ AN EARLIER VERSION OF THIS COMMENT SAID "this demo asserts no claims". THAT WAS FALSE: the reference
	// drive asserts nine, and every one of the sixteen seeded Evidence objects carries a non-empty
	// `supportsClaimIds`. The true statement is narrower and is the one that matters here — the OPERATOR's own
	// evidence is unclaimed, so within this Undertaking the binding is the open assessment and nothing else.
	// With one open assessment that is exact. With several, this takes the first, and the operator could admit to
	// a different PWU than they meant — bounded to this Undertaking since the read is scoped, and a real
	// limitation of a surface that mints no claims rather than a defect papered over with a plausible guess.
	const evidenceSubjectPwuId = (() => {
		// ⚠ SCOPED, AND AN ADVERSARIAL PASS IS WHY. This read was `listByType(engine, 'ASSURANCE_ASSESSMENT')`
		// — the whole WORKSPACE — so the first open assessment ANYWHERE became the hidden `pwuId` of the admit
		// and submit forms. An operator on Undertaking A could admit evidence to Undertaking B's assessment, and
		// the SATISFIED sign-off on B would then cite evidence about A while A's own assessment recorded
		// considering nothing. The four sibling reads on this page all pass `undertakingScope`; this one did not,
		// which is the exact defect `QueryScope`'s header records being repaired four times.
		for (const a of listAssessments(engine, undertakingScope)) {
			if (
				!['EVIDENCE_PENDING', 'READY', 'ASSESSING'].includes(
					String((a.state.assessmentState ?? '') as string)
				)
			)
				continue;
			const subjects = Array.isArray(a.state.subjectObjectIds)
				? (a.state.subjectObjectIds as unknown[]).map(String)
				: [];
			// ⭐ L17c-7 (D79) — and the first that takes evidence: an older record may hold one open on Baseline Acceptance, which takes none.
			if (subjects[0] && takesProposedEvidence(subjects[0])) return subjects[0];
		}
		return '';
	})();
	const decisions = listDecisions(engine, undertakingScope).map((dc) => ({
		id: dc.id,
		type: String((dc.state.decisionType ?? '') as string),
		status: String((dc.state.status ?? '') as string),
		rationale: String((dc.state.rationale ?? '') as string)
	}));
	const baselines = listBaselines(engine, undertakingScope).map((b) => ({
		id: b.id,
		type: String((b.state.baselineType ?? '') as string),
		status: String((b.state.status ?? '') as string),
		items: Array.isArray(b.state.itemObjectVersions) ? b.state.itemObjectVersions.length : 0
	}));
	// Execution plane (JAN-EXECPLAN DWP-01/02): shape the EXECUTION_PLAN aggregates into per-PWU views and SCOPE them
	// to THIS Undertaking's PWUs — fixing the F-6 bug (listExecutionPlans is engine-GLOBAL, unlike graph/pwuList/trace).
	// pwuIdSet is the two-hop scope: listPwus(engine, params.id) → the PWU ids → plan.workUnitId ∈ that set (a plan
	// carries no undertakingId — F-1). The pure view (rph-projections) derives each step's tone + command-backed
	// affordances; this load() only reads.
	const planShapingEvents = engine.readAllEvents();
	// N-21: the artifact-presence resolver. Passed as a predicate rather than handing the shaper the engine, so the
	// only store access it has is the one RPH-EXE-005 needs.
	const objectExists = (id: string) => getObject(engine, id) !== undefined;
	const planRows: ExecutionPlanInput[] = listExecutionPlans(engine).map((pl) =>
		shapeExecutionPlanInput(pl, planShapingEvents, objectExists)
	);
	// JAN-EXECREM WP-15: supply each PWU's workLifecycleState so the affordance projection can apply RPH-PWU-010
	// too. WP-12b gave the engine a second authority limb — a closed PWU opens no new execution — and a plan on a
	// closed PWU keeps status ACTIVE, so without this the UI would offer Start on a plan the engine now refuses:
	// F-29's own invariant re-broken in a new place by its remedy.
	const pwuLifecycleById = Object.fromEntries(pwuList.map((p) => [p.id, p.workLifecycleState]));
	// JAN-REVREM RW-6 / MAJOR #5: supply what each RUNTIME_BINDING says, so the affordance projection can apply the
	// THIRD authority limb (RPH-EXE-003) too. RW-0 gave the engine a `bindingAuthority` column and this read-model
	// consulted only two columns, so the UI offered Start on a step whose binding is REQUESTED, DENIED, REVOKED — or
	// authorized for a DIFFERENT step — and the engine refused the click. Third time this exact mechanism has bitten,
	// after RPH-PWU-010 above and Prune in RW-0.
	//
	// `listByType` rather than a per-step `getObject`: `resolves` must mean "this id IS a RUNTIME_BINDING", and
	// `getObject` returns a state bag for ANY object type, so it cannot answer that question. Enumerating the type is
	// what makes the negative fact derivable instead of assumed. A step naming an id absent from this map therefore
	// gets NO entry, which is UNGATED — the engine still refuses, so the cost is a rejected click.
	const bindingFactsById = Object.fromEntries(
		listByType(engine, 'RUNTIME_BINDING').map((b) => [
			b.id,
			{
				resolves: true,
				boundStepId: String((b.state.executionStepId ?? '') as string),
				authorizationStatus: String((b.state.authorizationStatus ?? '') as string),
				// N-18 (ruling, option C): what the binding CONFERS, via the kernel's own projection — so the UI and
				// the engine agree on what counts as a capability, and the UI stops offering Start on a binding that
				// was reviewed and granted nothing.
				grantedCapabilities: capabilityIdentities(b.state.grantedCapabilities)
			}
		])
	);
	const plans = plansForPwus(planRows, pwuIdSet, pwuLifecycleById, bindingFactsById);

	// JAN-EXECPLAN-DR-004 DWP-01 — the transition-graph flow gate affordance (set-frontier). For each plan, derive the
	// SET of steps the engine would currently let start (the graph in-edge barrier; a linear plan yields a singleton).
	// The UI offers Start ONLY on a step in this set (the engine's startExecutionStep gate is the backstop — the UI does
	// not tempt a start it would reject). A plan with no startable step maps to an empty/absent list.
	// The CONDITIONAL-edge guard evaluator (DWP-02/03) is folded per plan from its committed state + the event log, so
	// the read-model's BRANCH first-match matches the engine authority exactly (§19-M2). prunableStepByPlan surfaces a
	// resolved BRANCH's not-taken arm (+ transitive downstream) for a Prune action (DWP-03/06).
	// DWP-06 adds transitionRowsByPlan — the READ-ONLY edge plane the tab renders (source→target, role, guard summary,
	// and the interpreter's own in-edge disposition). It drives NO affordance (F-11); it explains the ones already
	// derived above. All three read-models share the ONE evaluator closure per plan so the condition subject is folded
	// once, not three times over the whole event log.
	const engineEvents = engine.readAllEvents();
	const { startableStepByPlan, prunableStepByPlan, transitionRowsByPlan } =
		buildExecutionReadModels(plans, engineEvents);

	// Execution Attempt history (JAN-EXECPLAN Tier-3 DWP-03/05): fold the Execution* event stream into §10.4 attempt
	// records, scoped to THIS undertaking's plans, keyed by step for the per-step history render. stepTypeById (from
	// the shaped plans — the events don't carry stepType) drives the AI-no-binding coherence advisory.
	const attemptsByStepId = buildAttemptsByStepId(plans, engine.readAllEvents());

	// ⭐ `JAN-EXEC` P7-6R R-1d (RD2, RD3, RD9) — each unit WAITING for a person after a refused review: what refused it, the
	// choices RD3 offers for that refusal, and how many re-runs it has had. Read from the record (`recoveryViewOf`), so the
	// page offers what the server will accept — the server refuses a re-review after a concluded refusal too.
	// ⭑ And the waiting steps, whose own controls the execution tab withholds: Resume and Cancel run nothing, and the
	// person's choice is made on the unit's row (`REG-F-466`).
	const recoveryByPwu: Record<string, RecoveryView> = {};
	for (const p of pwus) {
		const view = recoveryViewOf(uiSession(), p.id);
		if (view) recoveryByPwu[p.id] = view;
	}
	const awaitingChoiceStepIds = Object.values(recoveryByPwu).map((v) => v.stepId);
	// ⭐⭐ `E12F` F3 (`REG-D-112` (a)) — each unit left UNDER ASSURANCE by a declared review that did not conclude: the declared
	// reviews the person may re-run, ONLY those whose latest verdict is INCONCLUSIVE. Read from the record
	// (`declaredRerunOffer`), so the page offers exactly what `rerunDeclaredReviews` accepts. ⚠ But for one refusal of the act's: that no reviewer could show
	// the independence a policy asks for. The page says it of the sponsor's own work alone, for whose work another unit holds is read by the act.
	const declaredRerunByPwu: Record<string, { readonly policies: readonly string[] }> = {};
	// ⭐ L17c-7 (D79, amended 2026-12-25 and 2026-12-31) — and why the declared reviews that a unit still needs cannot be asked: a policy of theirs is not in
	// force, or asks for an independence that nothing recorded of the sponsor's own work could show.
	const reviewHoldByPwu: Record<string, string> = {};
	const sponsor = sponsorOf(locals);
	for (const p of pwus) {
		const offer = declaredRerunOffer(engine, p.id);
		if (!('refusedBecause' in offer)) {
			const held = rerunLacksPromotionPolicy(p.id, offer.policies) ? NEEDS_PROMOTION_POLICY : sponsorWorkRefusal(sponsor, p.id, offer.policies);
			if (held) reviewHoldByPwu[p.id] = held;
			else declaredRerunByPwu[p.id] = { policies: offer.policies.map((x) => x.policyId) };
		}
		else if (offer.notInForce) reviewHoldByPwu[p.id] = `Its declared reviews cannot be asked again: ${offer.refusedBecause}.`;
		else if (p.state.workLifecycleState === 'EXECUTING' && isBaselineAcceptanceStep(p.id)) {
			const { policies } = governingDeclaredPolicies(engine, p.id);
			const held = promotionPolicyGoverns(policies) ? sponsorWorkRefusal(sponsor, p.id, policies) : NEEDS_PROMOTION_POLICY;
			if (held) reviewHoldByPwu[p.id] = held;
		}
	}
	// ⭐⭐ `JAN-EXEC` Phase 7, package L16 — D71 (`REG-D-163` (2)) — each unit its declared reviews REJECTED at its sign-off: the policies whose
	// verdicts rejected it, and how many findings a re-run of its work would carry. Read from the record (`rejectedRerunOffer`), so the page
	// offers exactly what `rerunRejectedWork` accepts — and the kernel's guard refuses the move without what it reads.
	const rejectedRerunByPwu: Record<string, { readonly policies: readonly string[]; readonly findings: number }> = {};
	for (const p of pwus) {
		const offer = rejectedRerunOffer(engine, p.id);
		if (!('refusedBecause' in offer))
			rejectedRerunByPwu[p.id] = { policies: offer.rejected.map((v) => v.policyId), findings: offer.findings.length };
	}
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17a — D72 (`REG-D-166` (1)) — each unit its declared reviews REJECTED at its sign-off whose work used other
	// units' work: the units the person may send its work back to. Read from the record (`sendBackOffer`), so the page offers exactly what
	// `sendWorkBack` accepts — and the kernel refuses each supersession without its successor and its Decision.
	const sendBackByPwu: Record<string, { readonly candidates: readonly { readonly id: string; readonly title: string }[] }> = {};
	for (const p of pwus) {
		const offer = sendBackOffer(engine, p.id);
		if (!('refusedBecause' in offer)) sendBackByPwu[p.id] = { candidates: offer.candidates };
	}
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — D74 to D76 (`REG-D-166` (3); the lead's ruling (B)) — each unit its declared reviews REJECTED at its
	// sign-off whose round has no stage record yet: the round the assurance stage would answer. Read from the record (`assuranceStageOffer`), so the
	// page offers exactly what `runAssuranceStage` accepts — once per round.
	const assuranceStageByPwu: Record<string, { readonly roundId: string }> = {};
	for (const p of pwus) {
		const offer = assuranceStageOffer(engine, p.id);
		if (!('refusedBecause' in offer)) assuranceStageByPwu[p.id] = { roundId: offer.roundId };
	}
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — D73's rule with D87 and D72 (`REG-D-166` (2), (5), (6); `REG-D-167` (1), (2); the lead's rulings 3, 4, 7
	// and 14) — THE WAY BACK, AS THE ROUND'S RECORDS OFFER IT (`wayBackOffer`, the one reading this page's acts and the lane read too): D71's re-run
	// and D72's send-back above, each offered only where the round's choice is it — neither before the round's stage has run and its Historian
	// concluded; the send-back to the one unit the diagnosis names, or to every candidate where the person chooses; the Historian asked again where
	// it did not conclude once (`historianAgainByPwu`); and, where no way back is offered because the sponsor decides, the case in plain words
	// (`sponsorDecidesByPwu`). ⭑ A unit with no round is offered each as its own reading says, which refuses it anyway.
	const ruledRerunByPwu: typeof rejectedRerunByPwu = {};
	const ruledSendBackByPwu: typeof sendBackByPwu = {};
	const wayBackKindByPwu: Partial<Record<string, NoActionCase['kind']>> = {};
	const historianAgainByPwu: Record<string, { readonly roundId: string }> = {};
	const sponsorDecidesByPwu: Record<string, { readonly because: SponsorDecidesBecause; readonly said: string }> = {};
	const sponsorOffers = new Map<string, WayBackOffer>();
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2 — row 2 (`REG-F-677`; design D73 amended, its line 1413; the lead's §8.3 ruling 3, §8.4 ruling 11) — and, by unit,
	// the sentences naming each Historian's assessment of the round that no stage record names, in the asks' order (`historianRecordMissingSentences`):
	// shown wherever the round's reading holds one, save while its stage or its re-ask runs. No key for a unit with none.
	const historianRecordMissingByPwu: Record<string, readonly string[]> = {};
	for (const p of pwus) {
		const loop = wayBackOffer(engine, p.id, WAY_BACK_STAGE_READERS);
		if (loop !== undefined && isNoActionCase(loop.choice)) wayBackKindByPwu[p.id] = loop.choice.kind;
		const rerun = rejectedRerunByPwu[p.id];
		const sendBack = sendBackByPwu[p.id];
		if (rerun !== undefined && (loop === undefined || offersRerunInPlace(loop.choice))) ruledRerunByPwu[p.id] = rerun;
		const candidates = loop === undefined ? (sendBack?.candidates ?? []) : sendBackCandidatesOf(loop.choice);
		if (sendBack !== undefined && candidates.length > 0) ruledSendBackByPwu[p.id] = { candidates };
		if (loop?.choice.kind === 'ASK_HISTORIAN_AGAIN') historianAgainByPwu[p.id] = { roundId: loop.roundId };
		// ⭐ L17c-7 (D79, amended 2026-12-25) — the sponsor reads why they decide, and no longer that no way back is offered: theirs stand below it.
		if (loop?.choice.kind === 'SPONSOR_DECIDES')
			sponsorDecidesByPwu[p.id] = { because: loop.choice.because,
				said: (sponsor ? sponsorDecidesBecause : sponsorDecidesStatement)({ reading: loop.reading, choice: loop.choice }) };
		// ⭐⭐ L17c-7 — design D79, amended 2026-12-19 (`REG-D-240` (5); `REG-F-754`; the lead's rulings 183 and 194) — the escalation package, for the
		// admitted sponsor alone, in the sponsor's three cases and on the person's choice alike (`personDecides`, which the sponsor's acts read too), not in
		// the sponsor's cases alone, as the candidate read it.
		if (loop !== undefined && personDecides(loop.choice)) sponsorOffers.set(p.id, loop);
		const missing = loop === undefined ? [] : historianRecordMissingSentences(loop);
		if (missing.length > 0) historianRecordMissingByPwu[p.id] = missing;
	}

	// Tier-2 execution SEQUENCE (JAN-EXECPLAN DWP-04, fork C): arrange the Undertaking's PWU INSTANCES by their TYPES'
	// hand-off dependency (reuse buildPwaExport — version-scoped to the bound (pwaId, pwaVersion) — then layerHandoff),
	// plus a SINGLE-AXIS coherence advisory (consumer began before any producer instance SUCCEEDED). The type→instance
	// join is done HERE in load() where the raw pwuTypeId lives (the serialized pwuList drops it). ADVISORY ONLY — the
	// value is display-only and never flows into a command dispatch (fork C; it gates nothing).
	const boundVersion = u.pwaVersion ? String(u.pwaVersion as string) : undefined;
	const boundTypeGraph = buildPwaExport(String(u.pwaId as string), engine, boundVersion);
	const seqInstances: SequenceInstance[] = pwus.map((p) => {
		const typeId = p.state.pwuTypeId ? String(p.state.pwuTypeId as string) : '';
		return {
			id: p.id,
			title: String((p.state.title ?? p.id) as string),
			executionState: String((p.state.executionState ?? '') as string),
			...(typeId ? { pwuTypeId: typeId } : {})
		};
	});
	const sequence = boundTypeGraph
		? sequenceView(boundTypeGraph, seqInstances)
		: {
				layers: [],
				unplaced: seqInstances.map((i) => ({ ...i, reason: 'off-graph' as const })),
				advisories: []
			};

	const page = {
		undertaking: {
			id: params.id,
			name: String((u.name ?? params.id) as string),
			objective: String((u.objective ?? '') as string),
			intendedOutputProduct: String((u.intendedOutputProduct ?? '') as string),
			status: String((u.status ?? '') as string),
			pwaName: String((pwa?.name ?? u.pwaId ?? '') as string),
			pwaVersion: String((u.pwaVersion ?? '') as string)
		},
		graph,
		rollup,
		pwuList,
		plans,
		startableStepByPlan,
		prunableStepByPlan,
		transitionRowsByPlan,
		attemptsByStepId,
		recoveryByPwu,
		awaitingChoiceStepIds,
		declaredRerunByPwu,
		reviewHoldByPwu,
		// ⭐ L17b2 — each offered as the round's rule says (above); their shapes as before.
		rejectedRerunByPwu: ruledRerunByPwu,
		sendBackByPwu: ruledSendBackByPwu,
		wayBackKindByPwu,
		assuranceStageByPwu,
		historianAgainByPwu,
		sponsorDecidesByPwu,
		sponsorCanReviewPersonStep: sponsor !== undefined,
		// ⭐ L17c-2 (row 2; the lead's §8.3 ruling 3, §8.4 ruling 11) — beside the sponsor's case.
		historianRecordMissingByPwu,
		sequence,
		assessments,
		disclosures,
		applicablePolicies,
		observations,
		evidence,
		evidenceSubjectPwuId,
		decisions,
		baselines,
		pwuTypeOptions,
		trace: { links: traceLinks, counts: traceCounts }
	};
	// The sign-off of a step is open once it is decided and until it is over: of any other the page says nothing, and its approval is not read.
	const signoffSteps = pwuList.filter(({ requiresSponsorSignoff, workLifecycleState }) =>
		requiresSponsorSignoff && workLifecycleState !== 'PROPOSED' && !signoffOver(workLifecycleState));
	if (!sponsor || (sponsorOffers.size === 0 && signoffSteps.length === 0)) return page;
	return Promise.all([
		Promise.all([...sponsorOffers].map(async ([pwuId, offer]) => [
			pwuId,
			await sponsorEscalationOf(engine, getArtifactStore(), params.id, page.undertaking.objective, pwus, offer)
		] as const)),
		Promise.all(signoffSteps.map(async (step) => ({ step, signoff: await baselineSignoffOf(sponsor, params.id, step.id) })))
	]).then(([escalations, signoffs]) => ({
		...page,
		sponsorEscalationByPwu: Object.fromEntries(escalations),
		// Whether the sign-off of each Baseline Acceptance would find the sponsor's approval, by its own reading; and what the page says of a step that cannot
		// be signed off now.
		sponsorApprovalByPwu: Object.fromEntries(signoffs.map(({ step, signoff }) => [step.id, typeof signoff !== 'string'])),
		signoffHoldByPwu: Object.fromEntries(signoffs.map(({ step, signoff }) =>
			[step.id, signoffHoldOf(step, signoff, Boolean(declaredRerunByPwu[step.id] ?? reviewHoldByPwu[step.id]))]))
	}));
};

/** Resolve the Undertaking's originating Intent: from any existing PWU (they carry intentId), else the id
 *  remembered at creation for a still-empty Undertaking.
 *  ⭐⭐ `JAN-EXEC` Phase 7, package L17b8b — design D103, as amended 2026-12-05 (`REG-F-713`; `REG-D-218` (2)): and then the Intent IN FORCE
 *  for the Intent it finds, by the one definition (`effectiveIntentOf`), so after a supersession a unit is proposed under the Intent that
 *  superseded it, not refused by `ProposePwu`; a walk that fails is a refusal, saying why. Where it finds its Intent is unchanged (`REG-F-220`).
 *  ~~`): string | undefined {`~~ — its result is now that verdict. */
function resolveIntentId(
	engine: ReturnType<typeof getEngine>,
	undertakingId: string
): { readonly intentId: string } | { readonly refusedBecause: string } | undefined {
	const pwus = listPwus(engine, undertakingId);
	const found = pwus.length ? String(pwus[0].state.intentId as string) : getRegisteredIntent(undertakingId);
	if (!found) return undefined;
	const inForce = effectiveIntentOf(found, (id) => engine.loadObject(id));
	if (!inForce.ok) return { refusedBecause: `the Intent in force for this Undertaking’s Intent ${found} cannot be read: ${inForce.reason}` };
	return { intentId: inForce.intentId };
}

const PWU = 'PROFESSIONAL_WORK_UNIT';

// A lightweight NONE-independence "operator sign-off" policy the interactive demo assesses under. The reference
// SEED (reference-undertaking.ts) uses a DIFFERENT_AGENT fitness policy and a distinct evaluator; the demo keeps
// it minimal — independence NONE, so completeAssuranceAssessment skips the independence check (assurance.ts) and a
// SATISFIED disposition backs the PWU's assuranceState=SATISFIED hop without a separate reviewer identity. Created
// + activated once, lazily (below), then reused.
// The demo sign-off policy lives in ONE module now (S-1b): a second assurance act needs the same policy, and
// copying a governed object's definition is how four restatements of AssessmentCriterion came to disagree.
import {
	DEMO_EVIDENCE_REQUIREMENT_ID,
	DEMO_FINDING_CODE,
	DEMO_POLICY_ID,
	DEMO_POLICY_PAYLOAD,
	DEMO_POLICY_VERSION
} from '$lib/server/assurance/demo-policy';

/** A ChangePwuState step (the controller lever) that moves the four PWU axes together. `supportingObjectIds` cites
 *  the objects that BACK the transition (DOC-007 §11.5) — the EXECUTION_PLAN whose step succeeded for
 *  executionState=SUCCEEDED, and the SATISFIED ASSURANCE_ASSESSMENT for assuranceState=SATISFIED — which the
 *  RPH-PWU-006 Given guards (pwu.ts) now require. */
/**
 * The steps every assurance act on this surface shares: the demo policy (created once) and the ratified §30 drive
 * to ASSESSING. Extracted for S-1b, because the SECOND assurance act needed exactly the same prelude and copying
 * it would have produced two definitions of one governed lifecycle — the shape that let four restatements of
 * `AssessmentCriterion` disagree with each other and with the ratified contract.
 *
 * Dispatch-agnostic by construction: `driveAssessmentToAssessing`'s `send` COLLECTS into this array rather than
 * dispatching, so the caller's batch keeps its all-or-nothing error handling and the §30 sequence stays written
 * in exactly one place (REG-F-021 increment 4).
 */
function assurancePrelude(pwuId: string, assessmentId: string, sponsor?: ActorReference): Step[] {
	// CreateAssurancePolicy on an existing object CONFLICTS, so the policy is authored once per workbench.
	const steps: Step[] = getObject(getEngine(), DEMO_POLICY_ID)
		? []
		: [
				['CreateAssurancePolicy', 'ASSURANCE_POLICY', DEMO_POLICY_ID, DEMO_POLICY_PAYLOAD],
				[
					'ActivateAssurancePolicy',
					'ASSURANCE_POLICY',
					DEMO_POLICY_ID,
					{ policyId: DEMO_POLICY_ID }
				]
			];
	driveAssessmentToAssessing(
		(commandType, targetAggregateType, targetAggregateId, payload) =>
			steps.push([commandType, targetAggregateType, targetAggregateId, payload]),
		{
			assessmentId,
			assurancePolicyId: DEMO_POLICY_ID,
			policyVersion: DEMO_POLICY_VERSION,
			subjectObjectIds: [pwuId],
			subjectSemanticVersions: { [pwuId]: 1 },
			claimIds: [],
			evaluator: sponsor
		}
	);
	return steps;
}

/** The DOC-007 §20 ValidatorResult for a demo assessment — sixteen fields, one shape, both dispositions. */
function demoValidatorResult(
	assessmentId: string,
	pwuId: string,
	dispositionRecommendation: string,
	evaluator: ActorReference,
	// ⚠ DEFAULTED EMPTY SO EVERY EXISTING CALLER IS UNCHANGED. The adverse arm (`recordBlockingFinding`) passes
	// nothing and its result is byte-identical to before. Only `recordAssurance` supplies a set, and only when
	// the operator actually submitted evidence — so this parameter cannot silently make a sign-off look
	// evidenced (JAN-SLICE-SWP-06).
	evidenceConsideredIds: readonly string[] = []
) {
	return {
		validatorId: 'workbench.demo-signoff',
		validatorVersion: '1',
		policyId: DEMO_POLICY_ID,
		policyVersion: DEMO_POLICY_VERSION,
		assessmentId,
		subjectObjectIds: [pwuId],
		subjectSemanticVersions: { [pwuId]: 1 },
		claimResults: [],
		// ⚠ THIS WAS UNCONDITIONALLY `[]`, AND THAT IS WHAT THE EVIDENCE SURFACE EXISTS TO END. The workbench
		// could reach a SATISFIED disposition whose own §20 ValidatorResult recorded that it had considered
		// nothing — while the ENGINE Slice `E2E-001` asserts on the other plane that an assessment must name
		// "BOTH what it assessed AND the evidence it considered". The two planes disagreed, and only one of them
		// was checked.
		evidenceConsideredIds: [...evidenceConsideredIds],
		evidenceRejected: [],
		observations: [],
		dispositionRecommendation,
		recommendedControlActions: [],
		residualUncertainty: [],
		limitations: [],
		executionProvenance: { evaluator }
	};
}

/**
 * The pending assessment covering this PWU, if the operator has already opened one (JAN-SLICE-SWP-06).
 *
 * ⚠ THE OPEN SET IS THE ENGINE'S, COPIED FROM THE GUARD THAT ENFORCES IT rather than chosen here.
 * `submitEvidenceForAssessment` admits evidence only while the assessment is in
 * `['EVIDENCE_PENDING', 'READY', 'ASSESSING']` and refuses `REQUESTED` explicitly, because at REQUESTED the
 * required set has not been evaluated and `satisfiesRequirementId` could not be checked. Offering the affordance
 * on a wider set than the engine accepts would produce a button whose only outcome is a refusal.
 *
 * With this policy's only requirement carrying `cardinality: 'ZERO_OR_MORE'`, `requestAssuranceAssessment`'s
 * required set is empty and the assessment lands directly in READY — so the window is open from the first act.
 * ⭐ L17c-7 (D79) — None where the unit takes no evidence (`takesProposedEvidence`), though an older record holds one open on it.
 */
function pendingAssessmentFor(pwuId: string): string | null {
	if (!takesProposedEvidence(pwuId)) return null;
	const OPEN_FOR_EVIDENCE = new Set(['EVIDENCE_PENDING', 'READY', 'ASSESSING']);
	for (const a of listByType(getEngine(), 'ASSURANCE_ASSESSMENT')) {
		const subjects = Array.isArray(a.state.subjectObjectIds)
			? (a.state.subjectObjectIds as unknown[]).map(String)
			: [];
		if (!subjects.includes(pwuId)) continue;
		if (OPEN_FOR_EVIDENCE.has(String((a.state.assessmentState ?? '') as string))) return a.id;
	}
	return null;
}

/**
 * Whether evidence may be proposed for a unit: for each but a person's step of Baseline Acceptance, a superseded one too. No act closes an assessment that
 * evidence opens on such a step, and the page sends what is admitted next, whichever unit it was meant for, to the first open one.
 */
const takesProposedEvidence = (pwuId: string): boolean => !isBaselineAcceptanceStep(pwuId);

/**
 * Open an assessment for this PWU WITHOUT beginning it — the policy setup plus `RequestAssuranceAssessment`.
 *
 * ⚠ THIS IS `assurancePrelude` STOPPED ONE ACT EARLIER, AND THE STOP IS THE POINT. That helper drives all the way
 * to ASSESSING through `driveAssessmentToAssessing`, which selects an evaluator and BEGINS. Evidence must be
 * submitted before the verdict is reached, so the evidence journey needs the assessment OPEN and not yet begun.
 */
function openAssessmentFor(pwuId: string, assessmentId: string): Step[] {
	const steps: Step[] = getObject(getEngine(), DEMO_POLICY_ID)
		? []
		: [
				['CreateAssurancePolicy', 'ASSURANCE_POLICY', DEMO_POLICY_ID, DEMO_POLICY_PAYLOAD],
				[
					'ActivateAssurancePolicy',
					'ASSURANCE_POLICY',
					DEMO_POLICY_ID,
					{ policyId: DEMO_POLICY_ID }
				]
			];
	steps.push([
		'RequestAssuranceAssessment',
		'ASSURANCE_ASSESSMENT',
		assessmentId,
		{
			assessmentId,
			assurancePolicyId: DEMO_POLICY_ID,
			policyVersion: DEMO_POLICY_VERSION,
			subjectObjectIds: [pwuId],
			subjectSemanticVersions: { [pwuId]: 1 },
			claimIds: []
		}
	]);
	return steps;
}

/** The evidence ALREADY SUBMITTED to an assessment, folded from its own event log. */
function evidenceSubmittedTo(assessmentId: string): string[] {
	// `EngineHandle` exposes `readAllEvents` and no per-aggregate reader, so the aggregate filter is explicit.
	return getEngine()
		.readAllEvents()
		.filter((e) => e.eventType === 'AssuranceEvidenceReceived' && e.aggregateId === assessmentId)
		.map((e) => String(((e.payload as { evidenceId?: unknown }).evidenceId ?? '') as string))
		.filter((id) => id.length > 0);
}

// ⭐⭐ D84 (`REG-D-189`; the lead's rulings r1, Q6) — `batchError`, `runSteps` and `runMultiParty` MOVED, whole, to `$lib/server/stage-deps`, which
// this page imports them back from: one definition, which D84's measurement driver builds the assurance stage's deps by too.

async function pwuIdFrom(request: Request): Promise<string> {
	return String(((await request.formData()).get('pwuId') ?? '') as string);
}

const str = (f: FormData, k: string): string => String((f.get(k) ?? '') as string).trim();

/** Dispatch ONE existing domain command and map the engine result to a form-action result. On rejection the RPH_*
 *  code + message surface VERBATIM (JAN-EXECPLAN DWP-03): the UI shows the engine's reason and never fabricates a
 *  success. The engine guards (plan-ACTIVE, the §8.4 floor gate on complete, one-active-plan) stay authoritative. */
function dispatchResult(commandType: string, aggId: string, payload: unknown) {
	const r = dispatch(commandType, 'EXECUTION_PLAN', aggId, payload);
	if (r.status !== 'ACCEPTED' && r.status !== 'DUPLICATE')
		return fail(400, {
			error: `${commandType} rejected — ${r.error?.code ?? r.status}: ${r.error?.message ?? ''}`
		});
	return { advanced: commandType };
}

/**
 * ── ⭐⭐ `JAN-EXEC` P7-6R R-1b (RD2; `REG-D-104` (1); `REG-F-511`; `REG-F-513`) — THE WAIT, RECORDED WHERE THE REFUSAL HAPPENS
 *
 * ⛔ UNTIL R-1 THE REFUSAL WROTE NO EVENT: the step stayed RUNNING, the unit EXECUTING and RUNNING, and the reason lived only
 * in the response's `form.error` (`REG-F-513`). Now the step WAITS, with a reason naming each refusing subject, policy and
 * disposition (`waitReasonFor`), and the unit's execution axis says WAITING — so the unit reads as waiting for a person,
 * durably, and the page offers the person's choices (RD3) instead of acts that run nothing (`REG-F-466`).
 * ⭑ ITS OWN BATCH, AFTER THE REFUSED ONE ROLLED BACK: the refused completion stays refused whole (`SPEC-001-INV-14`,
 * `REG-F-513`'s atomicity), and the wait is a separate fact about what follows it.
 * ⚠ ONLY A STEP STILL RUNNING WAITS. A step something else already moved — failed by hand mid-review, say — is not waiting on
 * this refusal, and `EnterExecutionStepWait` would refuse it; the refusal is then reported alone, as before R-1.
 * Returns why the wait could not be recorded, or null.
 */
function waitForAPerson(
	pwuId: string,
	planId: string,
	stepId: string,
	refusals: Parameters<typeof waitReasonFor>[0],
	engineRefusal: string
): string | null {
	const steps =
		(getObject(getEngine(), planId)?.steps as { id?: string; stepState?: string }[] | undefined) ?? [];
	if (!steps.some((s) => s.id === stepId && s.stepState === 'RUNNING')) return null;
	// ⭐⭐ `P76F-C` C3 — THE REASON NAMES ONLY THE CHOICES THIS STOP OFFERS: read from the floors just recorded over the refused
	// subjects (`stopAtRefusal`), by the rule the page and the server read the stop back by (`offersOf`). ⛔ It named all
	// three for every refusal, on the permanent record.
	const stop = stopAtRefusal(
		uiSession(),
		refusals.map((r) => r.subjectId)
	);
	return runSteps([
		[
			'EnterExecutionStepWait',
			'EXECUTION_PLAN',
			planId,
			{ stepId, waitReason: waitReasonFor(refusals, engineRefusal, stop) }
		],
		chg(pwuId, 'EXECUTING', 'EXECUTING', 'WAITING', 'UNASSESSED', 'PRESERVED', [planId])
	]);
}

/** The sponsor's session, where the request was admitted as the sponsor's (`hooks.server.ts`). */
const sponsorOf = (locals: App.Locals | undefined): SponsorSession | undefined =>
	locals?.sponsorSession?.ok ? locals.sponsorSession.session : undefined;

/**
 * An act of the sponsor's as it begins, before it reads anything else of the record: another program can have the store open, and what it records from then
 * on refuses the act's batch. Undefined under any other session.
 */
const sponsorActOf = (locals: App.Locals | undefined): SponsorAct | undefined => {
	const sponsor = sponsorOf(locals);
	return sponsor && { sponsor, expectedEventCount: getEngine().readAllEvents().length };
};

/** An act's one batch: the sponsor's, refused whole if anything was recorded since the act began to read the record; or the ordinary session's, as before. */
const runUnder = (act: SponsorAct | undefined, steps: readonly Step[]): string | null =>
	act ? runSponsorSteps(steps, act.sponsor, act.expectedEventCount) : runSteps(steps);

/** The Undertaking of a unit that is a person's step, a superseded one too, by the lane's own reading of it for the D79 pause (`isPersonStep`); undefined of any other. */
function undertakingOfPersonLeaf(pwuId: string): string | undefined {
	const engine = getEngine();
	const unit = getObjectOfType(engine, PWU, pwuId);
	const undertakingId = unit?.undertakingId;
	if (typeof undertakingId !== 'string') return undefined;
	const type = { id: String(unit?.pwuTypeId), state: getObjectOfType(engine, 'PWU_TYPE', String(unit?.pwuTypeId)) ?? {} };
	// Asked before the units are listed: the page asks this of every unit, and each list is made from the whole record.
	if (type.state.workDischarge !== 'HUMAN') return undefined;
	return isPersonStep(pwuId, listPwus(engine, undertakingId), [type]) ? undertakingId : undefined;
}

/** The same, of a current unit alone. */
const undertakingOfCurrentPersonLeaf = (pwuId: string): string | undefined =>
	isCurrentUnit(String(getObjectOfType(getEngine(), PWU, pwuId)?.workLifecycleState)) ? undertakingOfPersonLeaf(pwuId) : undefined;

/** Whether a unit is a person's step of Baseline Acceptance, a superseded one too: the sponsor decides it, and the sponsor alone signs it off. */
const isBaselineAcceptanceStep = (pwuId: string): boolean =>
	baselineAcceptanceType(getEngine(), pwuId) && undertakingOfPersonLeaf(pwuId) !== undefined;

/**
 * The policy the sponsor's sign-off is recorded under, whatever its version: asked of the policies whose reviews are still to be made, and before the
 * Decision too, for a Decision on a step it does not govern could never be signed off. ⭐ Once it has given its verdict it is asked for no more.
 */
const PROMOTION_POLICY_NEEDED = 'Baseline Acceptance needs the Baseline Promotion policy in force, with a HUMAN evaluator. A suspended policy can be activated ' +
	'again on the PWA page; where a new version has replaced it, only an Undertaking of the PWA’s next version can use that one';
const NEEDS_PROMOTION_POLICY = PROMOTION_POLICY_NEEDED + '.';
const isPromotionPolicy = ({ policyId }: GoverningDeclaredPolicy): boolean =>
	isBaselinePromotionPolicy(policyId, (id) => getObjectOfType(getEngine(), 'ASSURANCE_POLICY', id));
const promotionPolicyGoverns = (policies: readonly GoverningDeclaredPolicy[]): boolean =>
	policies.some((policy) => policy.independenceRequirement === 'HUMAN' && isPromotionPolicy(policy));
/** Whether a unit is a Baseline Acceptance that this policy does not govern. */
const lacksPromotionPolicy = (pwuId: string): boolean =>
	isBaselineAcceptanceStep(pwuId) && !promotionPolicyGoverns(governingDeclaredPolicies(getEngine(), pwuId).policies);
/** Whether a re-run of these declared reviews of a unit would ask it of a Baseline Acceptance that it does not govern. */
const rerunLacksPromotionPolicy = (pwuId: string, policies: readonly GoverningDeclaredPolicy[]): boolean =>
	isBaselineAcceptanceStep(pwuId) && policies.some(isPromotionPolicy) && !promotionPolicyGoverns(policies);

/** Why no review of the sponsor's own work on a Baseline Acceptance is asked under these policies; undefined of any other unit, and under any other session. */
const sponsorWorkRefusal = (sponsor: SponsorSession | undefined, pwuId: string, policies: readonly GoverningDeclaredPolicy[]): string | undefined =>
	sponsor && isBaselineAcceptanceStep(pwuId) ? independenceRefusal(policies, identityOf(sponsor.actor)) : undefined;

/** Why a person's step is not open to be decided: it was decided, abandoned or superseded, its input is not accepted, or its Decision could not be signed off. */
function personStepClosed(pwuId: string): string | undefined {
	const readUnit = (id: string) => getObject(getEngine(), id);
	if (readUnit(pwuId)?.workLifecycleState !== 'PROPOSED' || !startReadiness(pwuId, (id) => readinessUnitOf(id, readUnit(id))).startable)
		return 'This person step is no longer open for review.';
	return lacksPromotionPolicy(pwuId) ? NEEDS_PROMOTION_POLICY : undefined;
}

/** Whether a unit ended without being accepted: it was abandoned, or replaced by another because work was sent back. */
const endedUnaccepted = (state: string): boolean => state === 'ABANDONED' || !isCurrentUnit(state);
/** Whether the sign-off of a unit in this state is over: it was accepted, or ended without being accepted. */
const signoffOver = (state: string): boolean => ACCEPTED_UNIT_STATES.includes(state) || endedUnaccepted(state);

/** What is said of a step whose record never stood still while it was read: nothing of its work, for none of it was found missing or changed. */
const NEVER_AT_REST = 'Something else was recorded each time this step was read. Reload the Undertaking: it shows what is open now.';

/**
 * A reading of a person's step and its work. It finds nothing where anything was recorded while it read, an unrelated act too, so it is then made again, ten
 * times at most: what it does not find in a record at rest is missing or changed, and `otherwise` says which.
 */
async function readAtRest<T extends object>(read: () => Promise<T | undefined>, otherwise: string): Promise<T | string> {
	const engine = getEngine();
	for (let made = 0; made < 10; made += 1) {
		const events = engine.readAllEvents();
		const found = await read();
		if (found) return found;
		if (recordUnchanged(engine, events)) return otherwise;
	}
	return NEVER_AT_REST;
}

/** The same, of a step that is still to be decided: what it found, or the refusal, which says before anything else that the step was closed in another window. */
async function readOfOpenStep<T extends object>(pwuId: string, read: () => Promise<T | undefined>, otherwise: string) {
	const found = await readAtRest(read, otherwise);
	const closed = personStepClosed(pwuId);
	if (closed !== undefined) return { refusal: fail(409, { error: closed }) };
	return typeof found === 'string' ? { refusal: fail(409, { error: found }) } : { found };
}

/** The sponsor's sign-off of Baseline Acceptance: their own approval of the exact confirmed candidate, as the record holds it, and where the step stands. */
interface BaselineSignoff extends SponsorAct {
	readonly approval: PersonBaselineApproval;
	readonly stepState: unknown;
}

const NEEDS_APPROVAL = 'Baseline Acceptance needs the sponsor’s own recorded approval of the exact confirmed candidate. A step they rejected can only be abandoned.';
/** Said in its place of a step that the sponsor did approve. */
const APPROVAL_NO_LONGER_HOLDS = 'The sponsor’s approval of this step is recorded, but what it rests on was changed, replaced or lost since: the delivery, a ' +
	'unit that the delivery belongs to, the release candidate, or the stored text of the delivery or of the Decision. The step cannot be signed off. The sponsor ' +
	'can abandon it.';

/** The sign-off as it can be taken now, or why it cannot: the record does not hold the approval, or no longer what was approved, or it never stood still. */
async function baselineSignoffOf(
	sponsor: SponsorSession, undertakingId: string, pwuId: string, otherwise = NEEDS_APPROVAL
): Promise<BaselineSignoff | string> {
	const approval = await readAtRest(() => readPersonBaselineApproval(getEngine(), getArtifactStore(), undertakingId, pwuId, sponsor.actor), otherwise);
	if (approval === NEEDS_APPROVAL && approvedBySponsor(getEngine(), undertakingId, pwuId, sponsor.actor)) return APPROVAL_NO_LONGER_HOLDS;
	return typeof approval === 'string' ? approval :
		{ sponsor, approval, stepState: getObject(getEngine(), pwuId)?.workLifecycleState, expectedEventCount: approval.expectedEventCount };
}

/**
 * What the page says, in the place of the acts of the sign-off, of a step that cannot be signed off now: that the sponsor's approval no longer serves, or,
 * where it does, that its declared reviews left the step no way on (`reviewsOpen`: one of them can be asked again, or the page says already why it cannot). Of
 * a step they did not approve it says at most that its record never stood still; of one that its reviews rejected, nothing: its ways back stand on its row.
 */
function signoffHoldOf(
	{ workLifecycleState, assuranceState }: { readonly workLifecycleState: string; readonly assuranceState: string }, signoff: BaselineSignoff | string, reviewsOpen: boolean
): string | undefined {
	if (signoff === NEEDS_APPROVAL || assuranceState === 'REJECTED') return undefined;
	if (typeof signoff === 'string') return signoff;
	if (workLifecycleState !== 'UNDER_ASSURANCE' || assuranceState === 'SATISFIED' || reviewsOpen) return undefined;
	return `The sponsor approved this step, but its declared reviews left its assurance at ${assuranceState}, and none of them can be asked again. ` +
		'The step cannot be signed off. The sponsor can abandon it. The Assurance tab shows what each review found.';
}

/**
 * Baseline Acceptance is signed off under the sponsor's session alone, on that approval; every other unit as before. Whether the Baseline Promotion policy
 * governs the step is asked by the two acts that have it reviewed, not here: at Mark Satisfied the recorded verdicts decide, whatever became of their policies.
 */
async function baselinePersonSignoff(pwuId: string, { params, locals }: Pick<RequestEvent, 'params' | 'locals'>) {
	if (!isBaselineAcceptanceStep(pwuId)) return {};
	const sponsor = sponsorOf(locals);
	if (!sponsor) return { refusal: fail(403, { error: 'Only the admitted sponsor may sign off Baseline Acceptance.' }) };
	const signoff = await baselineSignoffOf(sponsor, params.id, pwuId);
	// Asked after that reading, for another window can close the step while it runs.
	const state = String(getObject(getEngine(), pwuId)?.workLifecycleState);
	if (signoffOver(state))
		return { refusal: fail(409, { error: `The sign-off is no longer open on this step, which is now ${state}. Reload the Undertaking.` }) };
	return typeof signoff === 'string' ? { refusal: fail(409, { error: signoff }) } : { signoff };
}

/** Whether a plan is a current person's step's (`undertakingOfCurrentPersonLeaf`). */
const planHasPersonLeaf = (planId: string): boolean =>
	undertakingOfCurrentPersonLeaf(String(getObjectOfType(getEngine(), 'EXECUTION_PLAN', planId)?.workUnitId)) !== undefined;

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2026-12-19 and 2026-12-24 (the lead's rulings 193, 206 and 214) — THE REFUSAL OF THE
 * ACTS THAT COULD END A PERSON'S STEP, or let its plan finish, without the person's Decision: Skip, Prune, Cancel step, Fail step, Cancel plan and Fail
 * plan on its plan (`planHasPersonLeaf`) and Reject on the unit (`undertakingOfCurrentPersonLeaf`), under any session; and Abandon, a replaced step's
 * too, under any but the sponsor's, whose Abandon is their own Decision. Refused at any time on a current person's step, as Start and Complete are.
 * A send-back is not refused: it replaces a rejected step with a new one, as it does every unit in its reach, and the new one opens for the sponsor's
 * own Decision.
 */
const PERSON_STEP_ENDS = 'This is a person’s step: only the sponsor can decide it or abandon it.';

/** The sponsor's act on a rejected round, and the open recurrences it considers where the round lacks the step-back they ask for (D73); none otherwise. */
interface SponsorRecovery extends SponsorAct {
	readonly recurrences: readonly string[];
}

const SPONSOR_ROUND_REFUSED = 'The current sponsor pause does not match the submitted round.';
const ROUND_NAMED_WITHOUT_SPONSOR = 'Only the admitted sponsor may decide on this round. The page’s ordinary buttons name no round.';

/**
 * The sponsor acts on the exact round the page showed, where a person decides it: one of the sponsor's three cases, or the person's choice
 * (`personDecides`; design D79, amended 2026-12-19, `REG-D-240` (5), the lead's rulings 183 and 194). Undefined of any other round, and of a round in
 * another Undertaking.
 */
function sponsorRecoveryOf(
	act: SponsorAct,
	offer: WayBackOffer | undefined,
	{ undertakingId, roundId }: { readonly undertakingId: string; readonly roundId: string }
): SponsorRecovery | undefined {
	if (offer?.roundId !== roundId || !personDecides(offer.choice)) return undefined;
	const engine = getEngine();
	const { rejectedUnitId, stepBackNotRecorded } = offer.reading;
	if (getObjectOfType(engine, PWU, rejectedUnitId)?.undertakingId !== undertakingId) return undefined;
	return {
		...act,
		recurrences: stepBackNotRecorded ? openRecurrencesOf(engine, rejectedUnitId, roundId).map(({ id }) => id) : []
	};
}

/**
 * Whether a way back is taken: as the round's rule says, or, where the act names a round, as the sponsor's own on that round. `ruled` is why not. An act that
 * names no round is the page's ordinary one, whatever session the browser holds; one that names a round is the sponsor's, and no other session takes it,
 * as where the sponsor's own ended since the page was shown.
 */
function wayBackActOf(
	{ params, act }: Pick<RequestEvent, 'params'> & { readonly act: SponsorAct | undefined },
	offer: WayBackOffer | undefined,
	roundId: string,
	ruled: string | undefined
): { readonly recovery?: SponsorRecovery; readonly ruled?: string } {
	if (!roundId) return { ruled };
	if (!act) return { ruled: ROUND_NAMED_WITHOUT_SPONSOR };
	const recovery = sponsorRecoveryOf(act, offer, { undertakingId: params.id, roundId });
	return recovery ? { recovery } : { ruled: SPONSOR_ROUND_REFUSED };
}

/** A way back's recorded reason: the person's words, then its citation and, where the sponsor's round lacks the step-back it asks for, that fact (D73, D79). */
const wayBackRationale = (typed: string, citation: string, recurrences: readonly string[]): string =>
	decisionRationale(typed, recurrences.length > 0 ? `${citation}\n\n${SPONSOR_MISSING_STEP_BACK}` : citation);

/**
 * ⭐ P7-6R RD4 — THE PERSON'S CHOICE, AS A DECISION, proposed and approved in the batch it authorises: `authority` the
 * session's own HUMAN actor (`proposeDecision` refuses any other, `REG-F-014`); the rationale the caller composes — the
 * person's typed text, verbatim, then the act's citation (`decisionRationale`); the subjects the refused unit, plan, work
 * product and evidence; the observations considered, the refusing assessments'. ⭑ That is canon's control-action record
 * (RPH-DOC-002:2242-2249), each field a field.
 * ⚠ No policy object authorises a person's re-run, and none is invented: the authority is the sponsor's ruling.
 * ⛔ `P76F-A` A3: the first build said here that the ruling was "cited … in the selected option's reading" — and the
 * Decision cited nothing: its rationale was the typed text alone. RD4 puts the ruling in the rationale's template, and
 * the record says no policy object exists; each call below now passes its act's citation (`recovery-authority.ts`).
 */
function personsDecision(
	decisionId: string,
	decisionType: 'REPLAN' | 'ABANDON' | 'REJECTION',
	selectedOption: string,
	subjectObjectIds: readonly string[],
	consideredObservationIds: readonly string[],
	rationale: string,
	sponsor?: SponsorSession
): Step[] {
	return [
		[
			'ProposeDecision',
			'DECISION',
			decisionId,
			{
				decisionType,
				subjectObjectIds: [...subjectObjectIds],
				selectedOption,
				rationale,
				authority: sponsor?.actor ?? actingActor(uiSession()),
				consideredObservationIds: [...consideredObservationIds]
			}
		],
		[
			'ApproveDecision',
			'DECISION',
			decisionId,
			{
				selectedOption,
				rationale,
				consideredEvidenceIds: [],
				consideredObservationIds: [...consideredObservationIds],
				subjectSemanticVersions: { [subjectObjectIds[0]!]: 1 }
			}
		]
	];
}

/** The refused unit's subjects, in RD4's order: the unit, the refused plan, its work product, then its evidence. */
const decisionSubjects = (s: StoppedUnit): string[] => [
	s.pwuId,
	s.planId,
	s.workProductId,
	...s.evidenceIds
];

/** The work unit, its type, and the type's parsed facts — read as Begin & Execute reads them (`R30`, `REG-F-411`). */
function unitTypeOf(pwuId: string) {
	const pwu = getObjectOfType(getEngine(), 'PROFESSIONAL_WORK_UNIT', pwuId);
	const pwuTypeId = String((pwu?.pwuTypeId ?? '') as string);
	const pwuType = pwuTypeId ? getObjectOfType(getEngine(), 'PWU_TYPE', pwuTypeId) : undefined;
	const typeFacts = resolvePwuTypeFacts(
		(id) => getObjectOfType(getEngine(), 'PWU_TYPE', id),
		pwuTypeId || undefined
	);
	return { pwu, pwuType, pwuTypeId, typeFacts };
}
/** A unit's own purpose, the instruction of a declared review of it: its type's, or the unit's description where the type states none. */
const unitPurposeOf = ({ pwu, typeFacts }: Pick<ReturnType<typeof unitTypeOf>, 'pwu' | 'typeFacts'>): string =>
	typeFacts.purpose ?? String((pwu?.description ?? '') as string);

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L7 — design D61 (`REG-D-151` (1); `REG-F-510`, remedy 2) — THE STATEMENT OF THE UNDERTAKING THE
 * UNIT BELONGS TO: its intended product and its objective, read off the unit as its workspace is (`R8`, `undertakingId`), by
 * PARSING the stored object (`R30`, `resolveUndertakingStatement`), never by asserting it. Every instruction the unit's work is
 * given or judged against states it: the step's (`runModelUnit`), the producing prompt a re-review and a declared review rebuild
 * (`rebuildProducingTurn`), and the unit's purpose where that is a declared review's instruction (`UNIT_PURPOSE`).
 */
function undertakingStatementOf(pwuId: string): UndertakingStatement {
	const pwu = getObjectOfType(getEngine(), 'PROFESSIONAL_WORK_UNIT', pwuId);
	return resolveUndertakingStatement(
		(id) => getObjectOfType(getEngine(), 'UNDERTAKING', id),
		String((pwu?.undertakingId ?? '') as string)
	);
}

/**
 * ⭐ P7-6R RD7 — EVERYTHING A RE-REVIEW'S FLOORS NEED, REBUILT FROM THE RECORD: the producing turn (prompt, rationale,
 * producer, exchange — `rebuildProducingTurn`) and the run of each refused command (`rebuildProcessRun`). ⛔ The first
 * part that cannot be rebuilt refuses the whole, so nothing is dispatched and the unit keeps waiting.
 */
async function rebuildForReview(
	s: StoppedUnit
): Promise<
	| {
			readonly ok: true;
			readonly turn: RebuiltProducingTurn;
			readonly runs: ReadonlyMap<string, ObservedProcessRun>;
			/**
			 * ⭐ Package N — the refused try's deliverable view, as recorded; absent where no evidence points at one ⭐ and, package O
			 * (D23), where no name derived from its step and try reaches one either.
			 */
			readonly view?: DeliverableViewRecord;
			/** ⭐ Package O (D23) — where that view is: the pointer the re-review's completion carries, so its sign-off reads it. */
			readonly viewRef?: DeliverableViewRef;
	  }
	| { readonly ok: false; readonly refusedBecause: string }
> {
	const { pwuType, pwuTypeId, typeFacts } = unitTypeOf(s.pwuId);
	const turn = await rebuildProducingTurn(uiSession(), getArtifactStore(), {
		pwuId: s.pwuId,
		workProductId: s.workProductId,
		attemptKey: s.attemptKey,
		pwuTypeId,
		template: typeFacts.promptTemplate,
		// ⭐⭐ Package L7 — D61 — the Undertaking's statement, which the producing prompt rebuilt states, as its producer was given it.
		undertaking: undertakingStatementOf(s.pwuId),
		// ⭐⭐ Package L15 — D69 — and the accepted work it named, last, read from the record as its step was given it.
		acceptedWork: acceptedWorkNamedBy(s.pwuId),
		// ⭐⭐ Package L16 — D70 — and the criteria it stated, between its contract and D69's section, by the sign-off's own reader.
		reviewCriteria: reviewCriteriaOf(s.pwuId),
		...(typeFacts.purpose ? { purpose: typeFacts.purpose } : {}),
		...(pwuType?.contextSpecification
			? { contextSpecification: pwuType.contextSpecification as ContextSpecification }
			: {})
	});
	if (!turn.ok) return turn;
	const runs = new Map<string, ObservedProcessRun>();
	for (const [i, evidenceId] of s.evidenceIds.entries()) {
		if (!s.refusals.some((r) => r.subjectId === evidenceId)) continue;
		const evidence = getObject(getEngine(), evidenceId) ?? {};
		// ⭐ Package N — D12: the run's number in the step's one sequence, as its evidence records it (package L), since its
		// review now names its place there; else, for evidence recorded before package L, its place among the attempt's.
		const recorded = (evidence.contentReference as { ordinal?: unknown } | undefined)?.ordinal;
		const run = await rebuildProcessRun(evidence, getArtifactStore(), typeof recorded === 'number' ? recorded : i + 1);
		if (!run.ok) return run;
		runs.set(evidenceId, run.value);
	}
	// ⭐⭐ Package N — D9-D12 (RD7) — THE VIEW THE REFUSED TRY'S REVIEWS WERE SHOWN, READ BACK FROM THE RECORD: the pointer its
	// command evidence carries, its bytes re-hashed. ⛔ A pointer whose view cannot be read refuses the whole, as every other
	// part does. ⚠ A try that ran no command left no pointer: its re-review is shown the answer alone, as before package N
	// (`REG-F-522` candidate 1, the governed manifest, OWED). ⭐ Package N's check, finding 2 — STILL TRUE, AND WHY: a refused try is
	// named by no completion, and the other records a try makes (`RecordArtifact`, `EnterExecutionStepWait`) take strict payloads,
	// generated from the vocabulary, with no field for a pointer — so its view, recorded, is reached by nothing. Disclosed, never
	// read from the workspace now: the files have moved on since, and the step's baseline is on no record.
	// ⭐⭐ `JAN-EXEC` Phase 7, package O — D23 (design revision 3) — ~~reached by nothing~~: REACHED BY ITS NAME, derived from the
	// refused try's step attempt and its try (`namedViewOf`, `viewNameOf`) — no contract change: the record plane's payloads are
	// as they were, and the content plane binds the name to the view once, when the try records it. Held against any pointer the
	// try's command evidence carries; still never read from the workspace. A view recorded before package O is named by nothing,
	// and its re-review is shown the answer alone, as before.
	const named = await namedViewOf(
		getArtifactStore(),
		EXECUTION_TENANT_PREFIX,
		s.attemptKey,
		tryOfWorkProduct(getEngine(), s.attemptKey, s.workProductId)
	);
	const viewed = await recordedViewOf(s.evidenceIds, undefined, named);
	if (!viewed.ok) return viewed;
	return {
		ok: true,
		turn: turn.value,
		runs,
		...(viewed.view ? { view: viewed.view } : {}),
		...(viewed.ref ? { viewRef: viewed.ref } : {})
	};
}

// ── ⭐⭐ `JAN-EXEC` Phase 7 completion E2 — THE DECLARED POLICIES' REVIEWS, FROM THE RECORD (`REG-F-523`; `REG-D-110` (3);
// `REG-D-111` (2); `DESIGN-phase-7-completion.md` B1, B6) ────────────────────────────────────────────────────────────────

/** ⭐ E2 — one unit's work, read from the record, as its declared reviews judge it (`R18`). */
interface UnitWork {
	readonly title: string;
	/** The instruction the work answered: the producing prompt, re-rendered (RD7); for a unit no model ran, its purpose. */
	readonly instruction: string;
	/** ⭐ `E12F` F4 — what `instruction` is: the producing prompt, or the unit's own purpose (`DeclaredInstruction`). */
	readonly instructionIs: DeclaredInstruction;
	/** ⭐ `E12F` F4 — the unit's own purpose: the standard a unit composed of others is judged against. */
	readonly purpose: string;
	/** The work product's bytes, verified against the ARTIFACT's own hash — absent when the unit recorded none. */
	readonly answer?: string;
	readonly rationale?: ProfessionalRationaleSummary;
	readonly commands: readonly DeclaredReviewCommand[];
	/** ⭐ `REG-F-514` — WHO DID THIS UNIT'S OWN WORK, as its completion records it, its attempt as its invocation. */
	readonly executedBy?: ActorReference;
	/** ⭐ P5 package B (F1) — no step of the unit succeeded, so the record holds no completion of it. */
	readonly heldNoCompletion?: true;
	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package N — D11 (`REG-D-135` (1), the lead's D11) — THE DELIVERABLE VIEW RECORDED AT THE UNIT'S
	 * COMPLETION: the files its admitted try's reviews were shown and the step's sequence, read back through ~~the pointer its
	 * command evidence carries~~ ⭐ package N's check, finding 2: the pointer its completion carries, its command evidence's held
	 * against it (`recordedViewOf`, `admittedViewRef`).
	 */
	readonly view?: DeliverableViewRecord;
	/**
	 * ⭐ Package N — D11 — a model's work completed with no pointer to a view: ~~its admitted try ran no command whose evidence
	 * carries one~~ ⭐ package N's check, finding 2: neither its completion nor its command evidence carries one — a re-review's
	 * completion of a refused try that ran no command (`rebuildForReview`) ⭐ (package O, D23: whose view no name reaches — one
	 * recorded before package O; a re-review's completion points at the view it read now), or a record made before package N.
	 */
	readonly viewNotRecorded?: true;
}

/**
 * ⭐⭐ Package N — D9-D11 (RD7) — THE DELIVERABLE VIEW A TRY'S REVIEWS WERE SHOWN, FROM THE RECORD: ~~the first pointer the
 * try's command evidence carries (each carries the same)~~ ⭐ package N's check, finding 2: the pointer a completion carries
 * (`structuredResult`, passed for a completion), the try's command evidence's held against it, else the first of those —
 * `admittedViewRef` — its bytes re-hashed (`readDeliverableView`). ⛔ A pointer whose view cannot be read refuses, as every
 * other part of a rebuild does, and so do pointers that disagree; none at all is `view: undefined` — no record points at one.
 * ⭐⭐ Package O — D23 — OR THE VIEW ITS NAME REACHES (`named`, the re-review's of a refused try: `namedViewOf`), where no record
 * points at one; ⛔ held against a pointer the record does carry — disagreeing, the rebuild refuses, for the record and the
 * content plane then disagree about what the try was shown. `ref` is where the view read is, for the re-review's completion.
 */
async function recordedViewOf(
	evidenceIds: readonly string[],
	structuredResult?: unknown,
	named?: DeliverableViewRef
): Promise<
	| { readonly ok: true; readonly view?: DeliverableViewRecord; readonly ref?: DeliverableViewRef }
	| { readonly ok: false; readonly refusedBecause: string }
> {
	const chosen = admittedViewRef(
		structuredResult,
		evidenceIds.map((id) =>
			deliverableViewRefOf((getObject(getEngine(), id)?.contentReference as { deliverableView?: unknown } | undefined)?.deliverableView)
		)
	);
	if (!chosen.ok) return chosen;
	if (chosen.ref && named && (chosen.ref.storageKey !== named.storageKey || chosen.ref.contentHash !== named.contentHash))
		return {
			ok: false,
			refusedBecause: `the record points at the deliverable view at '${chosen.ref.storageKey}', and the name its step and try bind at '${named.storageKey}': the record and the content plane disagree about what the try's reviews were shown.`
		};
	const ref = chosen.ref ?? named;
	if (!ref) return { ok: true };
	const read = await readDeliverableView(getArtifactStore(), ref);
	return read.ok ? { ok: true, view: read.view, ref } : read;
}

/** The unit's LAST step completion, in log order, with the plan it completed — or nothing, if no step of it succeeded. */
function lastCompletionOf(
	pwuId: string
): { readonly planId: string; readonly payload: Record<string, unknown> } | undefined {
	const engine = getEngine();
	const plans = new Set(
		listExecutionPlans(engine)
			.filter((p) => String((p.state.workUnitId ?? '') as string) === pwuId)
			.map((p) => p.id)
	);
	const done = engine
		.readAllEvents()
		.filter((e) => e.eventType === 'ExecutionStepSucceeded' && plans.has(e.aggregateId));
	const last = done.at(-1);
	return last ? { planId: last.aggregateId, payload: (last.payload ?? {}) as Record<string, unknown> } : undefined;
}

/** ⭐⭐ `JAN-EXEC` Phase 7, package L15 — D69 — the work products a step completion names, in its order, as the sign-off reads them. */
function outputsOf(payload: Readonly<Record<string, unknown>>): string[] {
	return Array.isArray(payload.outputArtifactIds) ? payload.outputArtifactIds.map(String) : [];
}

/** ⭐⭐ Package L15 — D69 — a unit whose accepted work another unit depends on: its title and id, and the work product the record names. */
interface AcceptedWork extends AcceptedWorkDependency {
	readonly workProductId: string;
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L15 — design D69 (`REG-D-159`; `REG-F-634`) — A UNIT'S ACCEPTED WORK PRODUCT, AS THE RECORD NAMES IT:
 * the work product its LAST successful step completion names, by the same selector its declared reviews use.
 * ⚠ The record holds no field naming an accepted artifact (the lead's).
 */
function acceptedWorkProductOf(pwuId: string): string | undefined {
	const completion = lastCompletionOf(pwuId);
	return completion === undefined ? undefined : workProductOutputOf(completion.payload);
}

/** A completion's first output that is a work product, for D69's hand-over and the declared reviews: a person's step puts out its Decision's reference (D79). */
function workProductOutputOf(payload: Readonly<Record<string, unknown>>): string | undefined {
	return outputsOf(payload).find((id) => getObjectOfType(getEngine(), 'ARTIFACT', id)?.artifactType !== PERSON_DECISION_ARTIFACT_TYPE);
}

/** Whether a person's recorded Decision completed a unit: its last completion puts out that Decision's reference, and no work product. */
function completedByDecision(pwuId: string): boolean {
	const payload = lastCompletionOf(pwuId)?.payload ?? {};
	return outputsOf(payload).length > 0 && workProductOutputOf(payload) === undefined;
}

/**
 * ⭐⭐ Package L15 — D69 — THE UNITS WHOSE ACCEPTED WORK A UNIT'S INSTRUCTION NAMES: each unit its recorded dependencies name
 * (`dependencyIds`, D1, read as the readiness rule reads them — `readinessUnitOf`), once each, in their order, whose accepted work product
 * the record names (`acceptedWorkProductOf`): its title, its id and that work product. ⛔ A dependency with none has no file, and is not
 * listed. Direct dependencies only — the producers of its required inputs and, for a parent, its children (the lead's reading).
 */
function acceptedWorkOf(pwuId: string): readonly AcceptedWork[] {
	const lookup = (id: string) => readinessUnitOf(id, getObject(getEngine(), id));
	const unit = lookup(pwuId);
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72 (`REG-D-166` (1)) — EACH DEPENDENCY READ THROUGH THE SUPERSESSION LINKS to the live end of
	// its chain (`effectiveDependencyIds`), once each, in the recorded order: a current producer's work, never a superseded unit's. For a unit
	// no replacement touched, its recorded dependencies, as before. ⭑ ACCEPTED, AS BEFORE, BY THE READINESS RULE, NOT HERE: every instruction
	// that names the work is sent only once each effective dependency is accepted (Begin & Execute's offer and the kernel's guard on a step's
	// start, a work re-run's among them), and a rebuild names what was sent — so no state is read here that the send did not read.
	return effectiveDependencyIds(unit?.dependencyIds ?? [], (id) => lookup(id)?.supersedingWorkUnitId).flatMap((unitId): AcceptedWork[] => {
		const workProductId = acceptedWorkProductOf(unitId);
		if (workProductId === undefined) return [];
		const dependency = lookup(unitId);
		return [{ title: dependency?.title ?? unitId, unitId, workProductId }];
	});
}

/** ⭐⭐ Package L15 — D69 — the units a unit's instruction names, title and id each, read from the record as its step was given them. */
function acceptedWorkNamedBy(pwuId: string): readonly AcceptedWorkDependency[] {
	return acceptedWorkOf(pwuId).map(({ title, unitId }) => ({ title, unitId }));
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L16 — design D70 (`REG-D-163` (1); `REG-F-640`) — THE CRITERIA A UNIT'S DECLARED REVIEWS WILL JUDGE IT BY:
 * the governing declared policies its sign-off will select, read from the stored policies by the sign-off's own reader
 * (`governingDeclaredPolicies`, over the engine's `selectGoverningPolicies`: the unit's own declared policies joined with its type's, each
 * ACTIVE and applicable), in the selection's order, each its name and its criteria in the policy's own order. ONE READER where the
 * instruction is rendered — Begin & Execute, a work re-run — and where it is rebuilt — a re-review, a declared review — so a review is shown
 * the instruction its producer was given (the lead's). ⚠ A policy revised between a unit's step and a rebuild would be rendered as revised; a
 * run revises no policy (named in D70). ⚠ A stored criterion's absent name or description reads as its id, or empty, never a throw.
 */
function reviewCriteriaOf(pwuId: string): readonly ReviewCriteriaPolicy[] {
	return governingDeclaredPolicies(getEngine(), pwuId).policies.map((p) => ({
		name: p.name,
		criteria: p.criteria.map((c) => ({
			id: c.id,
			name: typeof c.name === 'string' ? c.name : c.id,
			description: typeof c.description === 'string' ? c.description : ''
		}))
	}));
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b3 — the lead's §18.2 (1) (D90, as the lead amends it) — THE CRITERIA, READ BEFORE A MODEL STEP'S START BATCH:
 * nothing they read changes in it (the governing policies are selected from the unit's declared policies, its type's and their applicability to the
 * unit's kind, tags and risk — `selectGoverningPolicies` — none of which a plan, its start or the unit's lifecycle moves), so a read that throws starts
 * nothing: the act is refused with the reason, and no step is RUNNING.
 */
function reviewCriteriaBeforeTheStart(pwuId: string): { readonly criteria: readonly ReviewCriteriaPolicy[] } | { readonly refusedBecause: string } {
	try {
		return { criteria: reviewCriteriaOf(pwuId) };
	} catch (e) {
		return { refusedBecause: `the criteria its declared reviews will judge it by could not be read: ${describedThrow(e)}` };
	}
}

/**
 * ⭐⭐ Package L15 — D69 — ONE UNIT'S ACCEPTED WORK PRODUCT WRITTEN TO ITS FILE in the Undertaking's shared workspace, byte for byte: its
 * bytes read from the content store and checked against the ARTIFACT's own content hash before they are written (`verifiedBytes`, as
 * the stopped-unit recovery reads a work product), then written through the workspace port and its containment checks
 * (`Workspace.writeFile`) at `acceptedWorkFile`. ⛔ The work product as stored — never the rationale, never the raw reply. Null when
 * written; else why not.
 */
async function writeAcceptedWorkFile(
	workspace: ReturnType<typeof resolveUndertakingSandbox>['workspace'],
	work: AcceptedWork
): Promise<string | null> {
	const artifact = getObjectOfType(getEngine(), 'ARTIFACT', work.workProductId);
	if (!artifact) return `${work.workProductId} names no recorded work product.`;
	const bytes = await verifiedBytes(
		getArtifactStore(),
		String((artifact.storageKey ?? '') as string),
		String((artifact.contentHash ?? '') as string),
		'the work product’s bytes'
	);
	if (!bytes.ok) return bytes.refusedBecause;
	const file = acceptedWorkFile(work.title, work.unitId);
	const written = await workspace.writeFile(file, bytes.value);
	return written.written ? null : `its file ${file} could not be written: ${written.refusedBecause}`;
}

/** ⭐⭐ Package L15 — D69 — the Undertaking's shared workspace a unit's accepted work is written in (`R8`), or why it cannot be had. */
function sharedWorkspaceOf(
	pwuId: string
):
	| { readonly ok: true; readonly workspace: ReturnType<typeof resolveUndertakingSandbox>['workspace'] }
	| { readonly ok: false; readonly why: string } {
	try {
		const pwu = getObjectOfType(getEngine(), 'PROFESSIONAL_WORK_UNIT', pwuId);
		return { ok: true, workspace: resolveUndertakingSandbox(String((pwu?.undertakingId ?? '') as string)).workspace };
	} catch (e) {
		return { ok: false, why: `the Undertaking's workspace cannot be had: ${e instanceof Error ? e.message : String(e)}` };
	}
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L15 — design D69 (`REG-D-159`; `REG-F-634`) — BEFORE A UNIT STARTS, THE FILE OF EACH UNIT IT DEPENDS ON
 * IS WRITTEN AGAIN FROM THE RECORD: before its Begin & Execute and before a work re-run, so before its workspace baseline is taken — the
 * unit starts on the accepted bytes even if a command since changed or removed a file in the shared folder, and the files are never
 * counted as its own change. Returns the units its instruction names, or why the start is refused, naming the dependency and the
 * reason: ⛔ a dependency whose accepted work cannot be read, whose bytes fail their hash, or whose file cannot be written refuses the
 * start before any model or reviewer call, and nothing of the unit moves (the lead's).
 */
async function handOverAcceptedWork(
	pwuId: string
): Promise<
	| { readonly ok: true; readonly acceptedWork: readonly AcceptedWorkDependency[] }
	| { readonly ok: false; readonly refusedBecause: string }
> {
	const work = acceptedWorkOf(pwuId);
	if (work.length === 0) return { ok: true, acceptedWork: [] };
	const place = sharedWorkspaceOf(pwuId);
	for (const w of work) {
		const why = place.ok ? await writeAcceptedWorkFile(place.workspace, w) : place.why;
		if (why !== null)
			return {
				ok: false,
				refusedBecause: `the accepted work of "${w.title}" (${w.unitId}), which this unit depends on, cannot be handed to it: ${why}`
			};
	}
	return { ok: true, acceptedWork: work.map(({ title, unitId }) => ({ title, unitId })) };
}

/**
 * ⭐⭐ Package L15 — D69 — WHEN A UNIT IS ACCEPTED, ITS FILE IS WRITTEN: its accepted work product, as the hand-over writes it, once Mark
 * Satisfied's state change has committed. Null when written, or when its last completion names no work product (it has no file); else
 * the words the page states. ⚠ A write that fails does not undo the acceptance (the lead's).
 */
async function writeOwnAcceptedWork(pwuId: string): Promise<string | null> {
	const workProductId = acceptedWorkProductOf(pwuId);
	if (workProductId === undefined) return null;
	const unit = readinessUnitOf(pwuId, getObject(getEngine(), pwuId));
	const work: AcceptedWork = { title: unit?.title ?? pwuId, unitId: pwuId, workProductId };
	const place = sharedWorkspaceOf(pwuId);
	const why = place.ok ? await writeAcceptedWorkFile(place.workspace, work) : place.why;
	return why === null
		? null
		: `The unit is accepted, but its accepted work product was not written to ${acceptedWorkFile(work.title, pwuId)} in the Undertaking's shared workspace: ${why}`;
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72, as the lead ruled it (option D) — EACH SUPERSEDED UNIT'S ACCEPTED-WORK FILE OVERWRITTEN WITH
 * A NOTICE once the replacement has committed: its work superseded, its successor, the Decision, and where the successor's own file will be
 * written (`supersededWorkNotice`), so a model reads only current work in `.jpwb/accepted/`. ⚠ The workspace port has no removal, and `purge`
 * refuses on a workspace RETAINED_BY_PARTICIPATION, so the file is overwritten through `writeFile`; the work's bytes stay in the content store.
 * A write that fails is stated on the page, and the act stands. Null when every notice was written; else the words.
 */
async function noticeSupersededWork(replaced: readonly ReplacedUnit[], decisionId: string): Promise<string | null> {
	const failed: string[] = [];
	for (const r of replaced) {
		const file = acceptedWorkFile(r.title, r.oldId);
		const place = sharedWorkspaceOf(r.oldId);
		const written = place.ok
			? await place.workspace.writeFile(file, supersededWorkNotice({ title: r.title, unitId: r.oldId, successorId: r.newId, decisionId }))
			: { written: false as const, refusedBecause: place.why };
		if (!written.written) failed.push(`${file}: ${written.refusedBecause}`);
	}
	return failed.length === 0
		? null
		: `The work was sent back, but the notice of the superseded work was not written to ${failed.join('; ')}`;
}

/** ⭐ E2 — each command a completion's evidence records: the command, its exit, whether it timed out. Pointers, no bytes. */
function commandsOf(title: string, evidenceIds: readonly string[]): DeclaredReviewCommand[] {
	return evidenceIds.flatMap((id) => {
		const ref = getObject(getEngine(), id)?.contentReference as
			| { command?: unknown; exitCode?: unknown; timedOut?: unknown }
			| undefined;
		if (!ref || !Array.isArray(ref.command)) return [];
		return [
			{
				unit: title,
				argv: ref.command.map(String),
				exitCode: typeof ref.exitCode === 'number' ? ref.exitCode : null,
				timedOut: ref.timedOut === true
			}
		];
	});
}

/**
 * `REG-F-514` remedy 1, as `unitWorkOf` applies it — a recorded executor, with the attempt as its invocation where it names
 * none and an attempt is known; `undefined` where the record names no executor.
 */
function executedByWithAttempt(executedBy: ActorReference | undefined, attemptId: string) {
	return executedBy
		? {
				...executedBy,
				...(executedBy.executionInstanceId || !attemptId ? {} : { executionInstanceId: attemptId })
			}
		: undefined;
}

/**
 * ⭐⭐ E2 — ONE UNIT'S WORK, AS THE RECORD HOLDS IT: its last completion's work product — REBUILT as a re-review rebuilds it
 * (RD7, `rebuildProducingTurn`): its bytes re-hashed, its instruction re-rendered and checked against the exchange that
 * produced it, its account split from that exchange — the commands its evidence records, and its executor.
 * ⛔ A WORK PRODUCT THE RECORD CANNOT REBUILD REFUSES THE WHOLE (RD7's rule): no review of a partial reconstruction is asked
 * for, and nothing is dispatched. ⚠ A unit with no completion, or one that named no output, is judged as it is: its
 * purpose the instruction, no work product, its commands if any.
 */
async function unitWorkOf(
	pwuId: string
): Promise<{ readonly ok: true; readonly work: UnitWork } | { readonly ok: false; readonly refusedBecause: string }> {
	const { pwu, pwuType, pwuTypeId, typeFacts } = unitTypeOf(pwuId);
	const title = String((pwu?.title ?? pwuId) as string);
	const purpose = unitPurposeOf({ pwu, typeFacts });
	// ⭐⭐ `JAN-EXEC` Phase 7, package L7 — design D61 (`REG-D-151` (1)) — the Undertaking's statement: after the purpose where the
	// purpose is a declared review's instruction (`UNIT_PURPOSE`), and in the producing prompt rebuilt from the record.
	const undertaking = undertakingStatementOf(pwuId);
	const completion = lastCompletionOf(pwuId);
	if (!completion)
		return {
			ok: true,
			work: {
				title,
				instruction: withUndertakingSection(purpose, undertaking),
				instructionIs: 'UNIT_PURPOSE',
				purpose,
				commands: [],
				heldNoCompletion: true
			}
		};
	const p = completion.payload;
	const provenance = p.executionProvenance as
		| { executedBy?: ActorReference; producingExecutionAttemptId?: unknown }
		| undefined;
	const reused = typeof provenance?.producingExecutionAttemptId === 'string' ? provenance.producingExecutionAttemptId : undefined;
	const attemptId = reused ?? String((p.executionAttemptId ?? '') as string);
	// ⭐ `REG-F-514` remedy 1 — the executor's own invocation is its attempt, so a `DIFFERENT_INVOCATION` demand is decided.
	const executedBy = executedByWithAttempt(provenance?.executedBy, attemptId);
	const evidenceIds = Array.isArray(p.proposedEvidenceIds) ? p.proposedEvidenceIds.map(String) : [];
	const commands = commandsOf(title, evidenceIds);
	// ⭐ Package N — D11 — and the deliverable view recorded at the completion, read back from the record (RD7). ⭐ Package N's
	// check, finding 2 — through the pointer the completion itself carries, so a try that ran no command is read too.
	const viewed = await recordedViewOf(evidenceIds, p.structuredResult);
	if (!viewed.ok) return { ok: false, refusedBecause: `the work of ${title} cannot be rebuilt from the record: ${viewed.refusedBecause}` };
	const view = viewed.view ? { view: viewed.view } : {};
	const workProductId = workProductOutputOf(p);
	if (workProductId === undefined)
		return {
			ok: true,
			work: {
				title,
				instruction: withUndertakingSection(purpose, undertaking),
				instructionIs: 'UNIT_PURPOSE',
				purpose,
				commands,
				...(executedBy ? { executedBy } : {}),
				...view
			}
		};
	const stepId = String((p.executionStepId ?? '') as string);
	const turn = await rebuildProducingTurn(uiSession(), getArtifactStore(), {
		pwuId,
		workProductId,
		// ⭐ The PRODUCING attempt: a re-review's completion names the attempt that made the work it passed (RD6).
		attemptKey: reused ?? attemptKeyOf(getEngine(), completion.planId, stepId),
		pwuTypeId,
		template: typeFacts.promptTemplate,
		// ⭐⭐ Package L7 — D61 — the Undertaking's statement, which its producing prompt states.
		undertaking,
		// ⭐⭐ Package L15 — D69 — and the accepted work it named, last, read from the record as its step was given it.
		acceptedWork: acceptedWorkNamedBy(pwuId),
		// ⭐⭐ Package L16 — D70 — and the criteria it stated, between its contract and D69's section, by the sign-off's own reader.
		reviewCriteria: reviewCriteriaOf(pwuId),
		...(typeFacts.purpose ? { purpose: typeFacts.purpose } : {}),
		...(pwuType?.contextSpecification
			? { contextSpecification: pwuType.contextSpecification as ContextSpecification }
			: {})
	});
	if (!turn.ok)
		return { ok: false, refusedBecause: `the work of ${title} cannot be rebuilt from the record: ${turn.refusedBecause}` };
	return {
		ok: true,
		work: {
			title,
			instruction: turn.value.producingPrompt,
			// ⭐ `E12F` F4 — re-rendered and checked against the exchange that produced the work (RD7): the prompt its producer was given.
			instructionIs: 'PRODUCING_PROMPT',
			purpose,
			answer: turn.value.answer,
			...(turn.value.rationale ? { rationale: turn.value.rationale } : {}),
			commands,
			...(executedBy ? { executedBy } : {}),
			// ⭐ Package N — D11 — a model's work: its view, or that none is on the record.
			...(viewed.view ? view : { viewNotRecorded: true as const })
		}
	};
}

/**
 * ⭐ E2 — what a unit's declared reviews judge: its own work, or — for a unit composed of others — ~~its children's~~ ⭐ R3-A F1:
 * the work its whole subtree produced, its own included.
 */
interface DeclaredReviewWork {
	readonly instruction: string;
	readonly isAiProduced?: boolean;
	/** ⭐ `E12F` F4 — what `instruction` is, which the reviewer is told (`DeclaredInstruction`). */
	readonly instructionIs: DeclaredInstruction;
	/** ⭐ Package O-2 — D28 — each marked a work re-run's where its unit's recorded view is one (`DeclaredReviewWorkProduct`). */
	readonly workProducts: readonly DeclaredReviewWorkProduct[];
	readonly commands: readonly DeclaredReviewCommand[];
	/** ⭐ Package N — D11 — the files each unit changed and its step's sequence, as recorded at its completion. */
	readonly files: readonly DeclaredReviewFile[];
	readonly sequence: readonly DeclaredReviewAct[];
	/** ⭐ Package N — D11 — each unit whose model's work completed with no view on the record (`viewNotRecorded`). */
	readonly unitsWithoutDeliverable?: readonly string[];
	/** ⭐ L17c-7 (D79) — where the work is an accepted delivery beside its acceptance record: the title of the delivery's unit (`declaredAcceptanceReading`). */
	readonly acceptanceOf?: string;
	readonly rationale?: ProfessionalRationaleSummary;
	/**
	 * ⭐ P5 package B (F1) — each unit below a unit composed of others that holds no completion, with its lifecycle and
	 * assurance states: it contributed no work, and the reviewer is told so (`declaredUnitWithoutWorkLine`).
	 * ⭐ L17c-7 (D79) — And each one that a person's recorded Decision completed, for the same reason: a Decision is no work product.
	 */
	readonly unitsWithoutWork?: readonly DeclaredUnitWithoutWork[];
	/**
	 * ⭐ `REG-F-514` — the producer the verdicts check independence against: the unit's OWN executor, else the operator.
	 * ⛔ `E12F` F9 — WHO DID THE JUDGED WORK FOR A PHASE ONLY: a unit composed of others is judged over ~~its children's work~~
	 * ⭐ R3-A F1: the work of the units below it as well as its own, and its producer is still its own — the operator who ran
	 * its TRANSFORMATION, or the model that ran a MODEL composite's — so its verdicts check independence against that party,
	 * never against ~~the agents whose work below it they judged~~ ⭐ R3-A's fix round: the executor of a unit below it whose
	 * work they judged (one model may have run both, each run its own invocation).
	 */
	readonly producer: ActorReference;
}

/**
 * ⭐⭐ E2 — THE WORK A UNIT'S DECLARED POLICIES ARE JUDGED OVER (`R18`; design B1, B6). A unit with no children is judged over
 * its own work. ~~A unit with children is judged over ITS CHILDREN's work products and commands~~ ⭐⭐ R3-A F1 (`REG-D-111`
 * (2)'s general form; the lead's delegated decision of 2026-10-16, registered as REG-D-114 (11)) — A UNIT COMPOSED OF
 * OTHERS IS JUDGED OVER THE WORK ITS WHOLE SUBTREE PRODUCED: its own work product and commands, where it produced any (a
 * MODEL composite), then each unit below it, depth first, each unit's children in the order the store lists them — every
 * work product and command under the title of the unit that made it, the end-to-end phase's evidence among them (DEC-6)
 * ⭐ P5 package B (F1): where it holds a completion. A unit below that holds none contributed no work, and is named to the
 * reviewer with its lifecycle and assurance states (`unitsWithoutWork`) — ⛔ P5's abandoned end-to-end phase was left out
 * of its root's work, and nothing in the prompt said so. ⭐ L17c-7 (D79): and so is one that a person's recorded Decision completed.
 * ⭑ For §3.2's two levels that is its children's work, in the order it always was: its own TRANSFORMATION produces nothing.
 * ⚠ Its instruction is its own purpose, and no single account is shown for many units' work, a MODEL composite's own
 * among them. ⛔ `E12F` F9 — AND ITS PRODUCER IS ITS OWN executor (the operator, for a root that ran a TRANSFORMATION), not
 * that of a unit below it: independence is checked against who did the judged work for a phase only. ⛔ The merge's fix
 * round, F1, in R3-A's form — refused (`nothingToJudge`) only when neither it nor any unit below it holds a work product or a
 * command: a review would be shown nothing to judge. ⛔ `REG-F-569` (`REG-D-121` Q18) — AND SO IS A LEAF whose own work holds
 * neither, by the same check: its review is refused before any reviewer call or assessment, as a composite's is.
 */
async function declaredReviewWorkOf(
	pwuId: string,
	operator: ActorReference
): Promise<{ readonly ok: true; readonly work: DeclaredReviewWork } | { readonly ok: false; readonly refusedBecause: string }> {
	const own = await unitWorkOf(pwuId);
	if (!own.ok) return own;
	const producer = own.work.executedBy ?? operator;
	const units = listPwus(getEngine());
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72 (`REG-D-166` (1)) — ITS CURRENT CHILDREN ONLY: the units not superseded whose parent, read
	// through the supersession links (`effectiveParentId`), is it — so a replaced child's work is never shown, and its successor's is. For an
	// Undertaking no replacement touched, the units whose recorded parent is it, as before.
	const successorOf = (id: string): string | undefined => successorLinkOf(units.find((u) => u.id === id)?.state);
	const childrenOf = (id: string) =>
		units.filter(
			(u) =>
				isCurrentUnit(String((u.state.workLifecycleState ?? '') as string)) &&
				effectiveParentId(String((u.state.parentWorkUnitId ?? '') as string) || undefined, successorOf) === id
		);
	// ⭐ `REG-F-569` (`REG-D-121` Q18) — A LEAF IS GATHERED AS A UNIT COMPOSED OF OTHERS IS, its own work and no unit below it,
	// so the one refusal below reaches it too: it returned its own work before that check, and was reviewed over nothing.
	const composite = childrenOf(pwuId).length > 0;
	const workProducts: DeclaredReviewWorkProduct[] = [];
	const commands: DeclaredReviewCommand[] = [];
	// ⭐ Package N — D11 — the deliverable, in the same composition: each unit's own, then its subtree's, depth first.
	const files: DeclaredReviewFile[] = [];
	const sequence: DeclaredReviewAct[] = [];
	const unitsWithoutDeliverable: string[] = [];
	const unitsWithoutWork: DeclaredUnitWithoutWork[] = [];
	// ⭐ R3-A F1 — one unit's own work, then each of its children's subtrees in turn: depth first, the store's order.
	// ⛔ A work product below it that the record cannot rebuild refuses the whole (RD7), as a child's always did.
	const gather = async (id: string, work: UnitWork): Promise<{ readonly ok: false; readonly refusedBecause: string } | undefined> => {
		// ⭐⭐ Package O-2 — D28 (`REG-D-137`) — a unit whose view recorded at its completion is a work re-run's carries the mark on its
		// work product's entry, so its files, counted from its first step, and its sequence, that step's alone, are read as such.
		const marked = work.view?.deliverable.workRerun === true ? { workRerun: true as const } : {};
		if (work.answer !== undefined) workProducts.push({ unit: work.title, answer: work.answer, ...marked });
		commands.push(...work.commands);
		if (work.view) {
			files.push(...work.view.deliverable.files.map((f) => ({ unit: work.title, ...f })));
			sequence.push(...work.view.deliverable.sequence.acts.map((a) => ({ ...a, unit: work.title })));
		}
		if (work.viewNotRecorded) unitsWithoutDeliverable.push(work.title);
		for (const child of childrenOf(id)) {
			const w = await unitWorkOf(child.id);
			if (!w.ok) return w;
			const below = {
				unit: w.work.title,
				lifecycleState: String((child.state.workLifecycleState ?? '') as string),
				assuranceState: String((child.state.assuranceState ?? '') as string)
			};
			if (w.work.heldNoCompletion)
				unitsWithoutWork.push({ ...below });
			else if (completedByDecision(child.id)) unitsWithoutWork.push({ ...below, completedByDecision: true });
			const refused = await gather(child.id, w.work);
			if (refused) return refused;
		}
		return undefined;
	};
	const refused = await gather(pwuId, own.work);
	if (refused) return refused;
	if (workProducts.length === 0 && commands.length === 0) return { ok: false, refusedBecause: nothingToJudge(own.work.title, composite) };
	if (!composite)
		return {
			ok: true,
			work: {
				instruction: own.work.instruction,
				instructionIs: own.work.instructionIs,
				workProducts,
				commands,
				files,
				sequence,
				...(unitsWithoutDeliverable.length > 0 ? { unitsWithoutDeliverable } : {}),
				...(own.work.rationale ? { rationale: own.work.rationale } : {}),
				producer
			}
		};
	// ⛔ `E12F` F4 — ITS OWN PURPOSE, never a prompt of its own, and the reviewer is told so: the work judged is ~~its children's~~
	// many units', each made under its own unit's instruction (~~`own.work.instruction`~~, which for a unit that ran a prompt of
	// its own would have been shown as the instruction the units below it were given).
	const work: DeclaredReviewWork = {
		// ⭐⭐ `JAN-EXEC` Phase 7, package L7 — design D61 (`REG-D-151` (1)) — its purpose, a blank line, then its Undertaking's
		// statement (`withUndertakingSection`, the engine's own section): the standard and what the work is part of.
		instruction: withUndertakingSection(own.work.purpose, undertakingStatementOf(pwuId)),
		instructionIs: 'UNIT_PURPOSE',
		workProducts,
		commands,
		files,
		sequence,
		...(unitsWithoutDeliverable.length > 0 ? { unitsWithoutDeliverable } : {}),
		producer
	};
	return { ok: true, work: unitsWithoutWork.length > 0 ? { ...work, unitsWithoutWork } : work };
}

/**
 * What the declared reviews of Baseline Acceptance judge, as two work products, so that each has its own share of a review's room: the delivery's text,
 * and the acceptance record (`acceptanceRecord`) under the step's own title.
 * ⭐ What the delivery's unit did is left out, and the reviewers are told so: a unit's commands and acts are kept before its text (`workCutUnitByUnit`), and on a
 * recorded run they left 276 of the delivery's 23,157 characters. Its own declared reviews judged them, and their assessments are in the record.
 */
function personBaselineReviewWork(sponsor: SponsorSession, approval: PersonBaselineApproval): Awaited<ReturnType<typeof declaredReviewWorkOf>> {
	const { record: { pwuId }, reviewedDelivery: { producingPwuId, bytes } } = approval;
	const { pwu, typeFacts } = unitTypeOf(pwuId);
	const unit = String(unitTypeOf(producingPwuId).pwu?.title);
	return {
		ok: true,
		work: {
			instruction: withUndertakingSection(unitPurposeOf({ pwu, typeFacts }), undertakingStatementOf(pwuId)),
			instructionIs: 'UNIT_PURPOSE',
			workProducts: [
				{ unit, answer: bytes },
				{ unit: String(pwu?.title), answer: JSON.stringify(acceptanceRecord(getEngine(), approval)) }
			],
			isAiProduced: false,
			commands: [],
			files: [],
			sequence: [],
			acceptanceOf: unit,
			producer: sponsor.actor
		}
	};
}

/** What the declared reviews of a unit's sign-off judge: Baseline Acceptance's as the sponsor's approval holds it; any other unit's own. */
const signoffWorkOf = async (signoff: BaselineSignoff | undefined, pwuId: string, operator: ActorReference) =>
	signoff ? personBaselineReviewWork(signoff.sponsor, signoff.approval) : declaredReviewWorkOf(pwuId, operator);

/** Why the sponsor's reviews, which are paid for, are not asked: something was recorded since their sign-off was read, as its batch too would be refused for. */
const movedBeforeReviews = (signoff: BaselineSignoff | undefined) =>
	signoff && getEngine().readAllEvents().length !== signoff.expectedEventCount ? fail(409, { error: NOTHING_RECORDED }) : undefined;

const SIGNOFF_CHANGED = 'The step, the sponsor’s approval, or what the reviews were asked or shown, changed while they ran. Reload the Undertaking: it shows what is open now.';

/**
 * The sponsor's sign-off, read again once its reviews have answered, which can take minutes; or why it is not taken: the approval no longer holds, the
 * step's state, what the reviewers were shown or what was asked of them (`asked`, read the same way before and now) changed, or the record never stood still.
 * A record made elsewhere in the Workbench meanwhile costs the sponsor no paid review.
 * ⭐ What is recorded is planned after this reading and sent with its count of events, nothing awaited in between, so no record made meanwhile changes it.
 */
async function signoffStill(
	{ sponsor, approval: { record: { undertakingId, pwuId } }, stepState }: BaselineSignoff,
	asked: { readonly before: unknown; readonly now: () => unknown },
	work: Awaited<ReturnType<typeof signoffWorkOf>>
): Promise<BaselineSignoff | string> {
	const now = await baselineSignoffOf(sponsor, undertakingId, pwuId, SIGNOFF_CHANGED);
	if (typeof now === 'string') return now;
	const workNow = await signoffWorkOf(now, pwuId, sponsor.actor);
	return JSON.stringify([now.stepState, asked.now(), workNow]) === JSON.stringify([stepState, asked.before, work]) ? now : SIGNOFF_CHANGED;
}

/** A sign-off's one batch: the reviewer's steps, then the sponsor's or the ordinary session's own. */
const runSignoff = (signoff: BaselineSignoff | undefined, reviewerSteps: readonly Step[], steps: readonly Step[]): string | null =>
	signoff ? runSponsorAssurance(reviewerSteps, steps, signoff.sponsor, signoff.expectedEventCount) : runMultiParty(reviewerSteps, steps);

/** ⭐ E2 — the declared stand-in's lookup: a `DECLARED_POLICY` registration for the unit's PWA, read from the registry. */
function declaredStipulationFor(pwuId: string): 'CLEAN' | undefined {
	if (!anyStipulationRegistered()) return undefined;
	const pwaId = workUnitPwaOf(getEngine(), pwuId);
	return pwaId === undefined ? undefined : stipulationFor(pwaId, 'DECLARED_POLICY');
}

/** The record's actor as the assurance island's identity — what the review's subject names as its producer. */
function identityOf(actor: ActorReference): Identity {
	return {
		actorType: actor.actorType,
		agentId: actor.actorId,
		...(actor.modelId ? { modelId: actor.modelId } : {}),
		...(actor.providerId ? { providerId: actor.providerId } : {}),
		...(actor.executionInstanceId ? { invocationId: actor.executionInstanceId } : {})
	};
}

/** ⭐ E2 — the invoker a declared review's calls are recorded under: never the floor's `reasoning-review`. */
const DECLARED_REVIEW_INVOKER_ID = 'declared-policy-review';

/**
 * ⭐⭐ E2 — ONE REVIEW PER GOVERNING DECLARED POLICY (`REG-D-110` (3)), each through the selected reviewer (the floor's own,
 * `createDeclaredPolicyReviewer`), each its own invocation: a token its calls are recorded under, which the verdict's
 * evaluator carries as its invocation. ⭑ Every call is recorded (PER-9), on the ASSURANCE plane under the declared policy,
 * BEFORE the sign-off is dispatched — a paid call is an act that happened, whatever the batch then does.
 */
async function reviewDeclaredPolicies(
	pwuId: string,
	policies: readonly GoverningDeclaredPolicy[],
	work: DeclaredReviewWork,
	semanticVersion: number
): Promise<{
	readonly answers: ReadonlyMap<string, DeclaredPolicyAnswer>;
	readonly invocations: ReadonlyMap<string, string>;
}> {
	const answers = new Map<string, DeclaredPolicyAnswer>();
	const invocations = new Map<string, string>();
	const subject: AssuranceSubject = {
		subjectId: pwuId,
		objectType: 'PROFESSIONAL_WORK_UNIT',
		semanticVersion,
		isAiProduced: work.isAiProduced ?? true,
		producer: identityOf(work.producer)
	};
	for (const policy of policies) {
		const token = `declared-review:${pwuId}:${policy.policyId}:${mintUiId('rvw')}`;
		const exchanges = createExchangeSink();
		const reviewer = createDeclaredPolicyReviewer({
			testMode: isTestMode(),
			artifacts: getArtifactStore(),
			exchanges,
			stipulations: (s) => declaredStipulationFor(s.subjectId)
		});
		const answer = await reviewer.review(
			subject,
			declaredPolicyReviewInput({
				policy: { policyId: policy.policyId, name: policy.name, purpose: policy.purpose },
				criteria: policy.criteria,
				instruction: work.instruction,
				instructionIs: work.instructionIs,
				workProducts: work.workProducts,
				commands: work.commands,
				// ⭐ Package N — D11 — the deliverable the units' own work-product reviews were shown.
				files: work.files,
				sequence: work.sequence,
				...(work.unitsWithoutDeliverable ? { unitsWithoutDeliverable: work.unitsWithoutDeliverable } : {}),
				acceptanceOf: work.acceptanceOf,
				...(work.rationale ? { rationale: work.rationale } : {}),
				...(work.unitsWithoutWork ? { unitsWithoutWork: work.unitsWithoutWork } : {})
			})
		);
		answers.set(policy.policyId, answer);
		invocations.set(policy.policyId, token);
		const drained = exchanges.drain();
		if (drained.length === 0) continue;
		const outcome = recordExchanges(
			(payload, aggregateId) =>
				uiSession().dispatch({
					commandId: mintUiId('cmd'),
					commandType: 'RecordModelExchange',
					commandSchemaVersion: 1,
					targetAggregateType: 'MODEL_EXCHANGE',
					targetAggregateId: aggregateId,
					issuedAt: hostNow(),
					correlationId: token,
					idempotencyKey: `mex:${aggregateId}`,
					payload
				}),
			drained,
			{
				runToken: token,
				plane: 'ASSURANCE',
				invokerId: DECLARED_REVIEW_INVOKER_ID,
				assurancePolicyId: policy.policyId,
				subjectObjectId: pwuId,
				subjectObjectType: 'PROFESSIONAL_WORK_UNIT',
				subjectSemanticVersion: semanticVersion,
				newId: mintUiId
			}
		);
		// A retention fault must not fail a review that reached its conclusion — but it must not vanish either.
		if (outcome.failures.length > 0)
			console.warn(
				`[MXR] ${outcome.recorded}/${drained.length} declared-review exchange records written; ` +
					`${outcome.failures.length} failed: ${outcome.failures.join('; ')}`
			);
	}
	return { answers, invocations };
}

/**
 * ⭐ E2 — THE UNIT'S LAST ASSURANCE HOP, BY THE FOLD OF ITS DECLARED VERDICTS (design B3; `REG-D-111` (1)): a positive fold
 * (or none, when nothing governs) asserts it citing every assessment; REJECTED asserts it citing the REJECTED verdicts and
 * their blocking findings; INCONCLUSIVE asserts nothing — it is no value of the unit's assurance axis (`pwu.ts`).
 */
function declaredHop(
	pwuId: string,
	folded: DeclaredSignoff['foldedAssuranceState'],
	positiveCites: readonly string[],
	review: DeclaredSignoff
): Step[] {
	if (folded === 'INCONCLUSIVE') return [];
	if (folded === 'REJECTED')
		return [
			chg(pwuId, 'UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SUCCEEDED', 'REJECTED', 'PRESERVED', [
				...review.assessmentIds.filter((_, i) => review.dispositions[i] === 'REJECTED'),
				...review.blockingObservationIds
			])
		];
	return [
		chg(
			pwuId,
			'UNDER_ASSURANCE',
			'UNDER_ASSURANCE',
			'SUCCEEDED',
			folded ?? 'SATISFIED',
			'PRESERVED',
			positiveCites
		)
	];
}

/**
 * ⭐ P7-6R RD5 — A RE-RUN IS A PLAN REVISION, IN ONE BATCH: plan B proposed with its one step; A superseded citing B; A's
 * waiting step cancelled, its reason citing the Decision; B's binding requested and authorized, when its step has one; B
 * approved and activated; the unit's execution axis WAITING→RUNNING; B's step started — the new attempt on the record.
 * ⭑ DRIVEN IN THE ENGINE FIRST (`plan-revision-chain.store.test.ts`, R-1a): admitted, as predicted, in this order.
 * ⚠ CARRIED, NOT FIXED (RD10, `REG-F-232`): no `ReviseExecutionPlan` act exists and `planVersion` stays 1; the chain is read
 * from `ExecutionPlanSuperseded.supersedingExecutionPlanId`, and A's step is closed explicitly because supersession does not
 * touch it.
 */
function planRevision(
	s: StoppedUnit,
	decisionId: string,
	planB: string,
	step: {
		readonly id: string;
		readonly stepType: 'ASSURANCE_INVOCATION' | 'MODEL_INVOCATION';
		readonly purpose: string;
		readonly inputBindings: readonly { artifactId: string; required: boolean }[];
		readonly binding?: NonNullable<ReturnType<typeof stepBindingFor>>;
	}
): Step[] {
	const bindingId = step.binding?.request.runtimeBindingId;
	// ⭑ Each act named, so the batch below reads as RD5's list, in RD5's order.
	const supersedeA: Step = [
		'SupersedeExecutionPlan',
		'EXECUTION_PLAN',
		s.planId,
		{ supersedingExecutionPlanId: planB }
	];
	// ⛔ SUPERSESSION DOES NOT TOUCH A's STEPS (`REG-F-232`), so the waiting step is closed here, citing the Decision.
	const cancelA: Step = [
		'CancelExecutionStep',
		'EXECUTION_PLAN',
		s.planId,
		{
			stepId: s.stepId,
			reason: `Superseded by plan ${planB} under the person’s Decision ${decisionId} (REG-D-104 (1)).`
		}
	];
	const bindB: Step[] =
		step.binding && bindingId
			? [
					['RequestRuntimeBinding', 'RUNTIME_BINDING', bindingId, step.binding.request],
					[
						'AuthorizeRuntimeBinding',
						'RUNTIME_BINDING',
						bindingId,
						{ grantedCapabilities: [...step.binding.request.requestedCapabilities] }
					]
				]
			: [];
	const proposeB: Step = [
		'ProposeExecutionPlan',
		'EXECUTION_PLAN',
		planB,
		{
			executionPlanId: planB,
			workUnitId: s.pwuId,
			steps: [
				{
					id: step.id,
					executionPlanId: planB,
					stepType: step.stepType,
					...(bindingId ? { runtimeBindingId: bindingId } : {}),
					purpose: step.purpose,
					inputBindings: [...step.inputBindings],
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
	];
	const activateB: Step[] = [
		['ApproveExecutionPlan', 'EXECUTION_PLAN', planB, {}],
		[
			'ActivateExecutionPlan',
			'EXECUTION_PLAN',
			planB,
			{ authorizedRuntimeBindingIds: bindingId ? [bindingId] : [] }
		]
	];
	const resumeUnit = chg(s.pwuId, 'EXECUTING', 'EXECUTING', 'RUNNING', 'UNASSESSED', 'PRESERVED', [
		planB
	]);
	const startB: Step = ['StartExecutionStep', 'EXECUTION_PLAN', planB, { stepId: step.id }];
	return [proposeB, supersedeA, cancelA, ...bindB, ...activateB, resumeUnit, startB];
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L16 — design D71 (`REG-D-163` (2)) — THE NEW PLAN AFTER THE ONE WAY BACK, IN THE BATCH THAT MAKES IT: plan B
 * proposed with its one producer step; the unit's ACTIVE plan superseded citing B (RD5's edge: one plan per unit may be ACTIVE, RPH-EXE-001);
 * B's binding requested and authorized; B approved and activated; the unit `PLANNED` → `EXECUTING` and B's step started, then RUNNING — the
 * existing edges, as Begin & Execute takes them. ⚠ Unlike a work re-run's revision (`planRevision`), no step of the superseded plan is
 * cancelled — its step SUCCEEDED, a terminal state — and the unit does not resume from WAITING: it starts again from planning.
 */
function reworkPlan(
	pwuId: string,
	activePlanIds: readonly string[],
	planB: string,
	step: {
		readonly id: string;
		readonly purpose: string;
		readonly binding?: NonNullable<ReturnType<typeof stepBindingFor>>;
	}
): Step[] {
	const bindingId = step.binding?.request.runtimeBindingId;
	const proposeB: Step = [
		'ProposeExecutionPlan',
		'EXECUTION_PLAN',
		planB,
		{
			executionPlanId: planB,
			workUnitId: pwuId,
			steps: [
				{
					id: step.id,
					executionPlanId: planB,
					stepType: 'MODEL_INVOCATION',
					...(bindingId ? { runtimeBindingId: bindingId } : {}),
					purpose: step.purpose,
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
	];
	const supersede: Step[] = activePlanIds.map((planA): Step => [
		'SupersedeExecutionPlan',
		'EXECUTION_PLAN',
		planA,
		{ supersedingExecutionPlanId: planB }
	]);
	const bindB: Step[] =
		step.binding && bindingId
			? [
					['RequestRuntimeBinding', 'RUNTIME_BINDING', bindingId, step.binding.request],
					[
						'AuthorizeRuntimeBinding',
						'RUNTIME_BINDING',
						bindingId,
						{ grantedCapabilities: [...step.binding.request.requestedCapabilities] }
					]
				]
			: [];
	return [
		proposeB,
		...supersede,
		...bindB,
		['ApproveExecutionPlan', 'EXECUTION_PLAN', planB, {}],
		['ActivateExecutionPlan', 'EXECUTION_PLAN', planB, { authorizedRuntimeBindingIds: bindingId ? [bindingId] : [] }],
		chg(pwuId, 'PLANNED', 'EXECUTING', 'QUEUED', 'UNASSESSED', 'PRESERVED', [planB]),
		['StartExecutionStep', 'EXECUTION_PLAN', planB, { stepId: step.id }],
		chg(pwuId, 'EXECUTING', 'EXECUTING', 'RUNNING', 'UNASSESSED', 'PRESERVED', [planB])
	];
}

/**
 * ⛔ THE MODEL IS THE EXECUTOR of a model step's result — Begin & Execute's completion, a re-run's, and a re-review's,
 * which names the work product the model made in the refused attempt. ⭑ ONE LITERAL, because the run report reads a
 * completion's shape by it (`scripts/phase7/run-report-core.ts`, `MODEL_EXECUTOR_NAME`), and its control holds the page
 * to saying it exactly once.
 */
function modelExecutedBy(modelId: string) {
	return { actorId: `model:${modelId}`, actorType: 'AGENT' as const, displayName: 'Execution model' };
}

/**
 * ⭐ `JAN-EXEC` Phase 7, package N's check, finding 6 — A TRY WHOSE FINISHED WORK THE HOST COULD NOT READ OR RECORD FAILS THE
 * STEP, AND SAYS WHY: the step has STARTED, so a try that cannot reach its review is a failure with a reason, never an
 * escape (the context-policy and sandbox refusals' rule). The work product already recorded stays on the record (PER-9).
 */
function failTheStepBeforeItsReview(planId: string, stepId: string, why: string, stepEnd: StepEndNotes) {
	const failed = runSteps([['FailExecutionStep', 'EXECUTION_PLAN', planId, { stepId, failureReason: why }]]);
	const notRecorded = failed ? ` — and the failure could not be recorded: ${failed}` : '';
	// ⭐ The review's second re-check (D) — and the step's end, which its caller ran first: its notes beside the failure (`endTheStep`).
	return fail(400, {
		...stepEnd,
		error: `The model invocation did not run to its review: ${why}${notRecorded}`
	});
}

/**
 * ⭐⭐ Package L17b1 — D77, and the lead's rulings (a) to (d) on the review's third re-check — WHAT A STEP'S END SAYS beside its outcome (`runModelUnit`,
 * `endTheStep`): the tactic record's notes (`tacticRecordNote`), and why the producer's session could not be closed (`sessionCloseNote`), each on the
 * page on its own line.
 */
interface StepEndNotes {
	readonly tacticRecordNote?: string;
	readonly sessionCloseNote?: string;
}

/**
 * ⭐ The lead's ruling (c) on the review's third re-check — THE STEP'S END'S NOTES, NAMED ON AN EXCEPTION THAT ESCAPED A TRY, which then goes on as the
 * same value (`runModelUnit`): an `Error` whose message can be written keeps its first message as the prefix, the notes after it as the page says them.
 * ⚠ ANY OTHER THROWN VALUE, OR AN `Error` WHOSE MESSAGE CANNOT BE WRITTEN — a frozen `Error`, or a `DOMException`, whose message has only a getter —
 * GOES ON UNCHANGED, NEVER REPLACED: the notes go unshown in those two cases. A step whose end said nothing leaves the message as it was. ⭐ The lead's
 * ruling (h) on the review's fourth re-check — IT CANNOT THROW: the first exception is inspected inside the annotator's own guard (a revoked `Proxy`
 * throws as it is inspected), its first message is read through the one describer (`describedThrow`), and a value it cannot inspect goes on unchanged,
 * the notes unshown, as in those two cases.
 */
/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b3 — design D90 (`REG-F-650`) — AN EXCEPTION'S FAILURE THAT COULD NOT BE RECORDED, named on it after its own message
 * where its message can be written (`notRecorded`, as `askTheStepsFailure` gives it); nothing where it was recorded. ⛔ It cannot throw: the exception
 * goes on as the very value thrown.
 */
function nameTheFailureOn(thrown: unknown, notRecorded: string): void {
	if (notRecorded === '') return;
	try {
		if (!(thrown instanceof Error)) return;
		thrown.message = `${describedThrow(thrown)}${notRecorded}`;
	} catch {
		// ⭑ A message that cannot be written: the exception goes on as it is.
	}
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b3 — design D89 (`REG-D-173` (3), (4)) — A REPLACEMENT'S REACH OF THE RECORD OF THE UNITS IT REPLACES: the line,
 * nearest first (`replacedLineOf`); the sentence its first turn says (`replacedLineSentence`, the faulty unit's successor's or another's, as D77
 * derives it — `successorRoundOf`); what the record holds (`recordHoldings`); and the tool's port where any unit in the line left a record, its reads
 * recorded by the read record's writer before they are served. An empty line for a unit that replaces none.
 */
async function replacementReachOf(
	pwuId: string,
	attemptKey: string,
	currentTry: () => number
): Promise<{
	readonly line: ReturnType<typeof replacedLineOf>;
	readonly sentence?: string;
	readonly holds: { readonly answer: boolean; readonly findings: boolean };
	readonly port?: EarlierAttemptPort;
}> {
	const rows = recordRowsOf(getEngine());
	const { line, sentence } = replacedLineAndSentenceOf(rows, pwuId);
	const none = { answer: false, findings: false };
	if (line.length === 0 || sentence === undefined) return { line, holds: none };
	const store = getArtifactStore();
	const readable = line.filter((x) => x.hasRecord);
	if (readable.length === 0) return { line, sentence, holds: none };
	const holds = recordHoldings(await Promise.all(readable.map((x) => unitConversationOf(rows, store, EXECUTION_TENANT_PREFIX, x.unitId))));
	return {
		line,
		sentence,
		holds,
		port: {
			readerUnitId: pwuId,
			attemptKey,
			currentTry,
			units: line,
			// ⭑ Read again at each call, so a read meets the record as it stands then.
			conversationOf: (unitId) => unitConversationOf(recordRowsOf(getEngine()), store, EXECUTION_TENANT_PREFIX, unitId),
			record: (read) => recordEarlierAttemptRead(store, EXECUTION_TENANT_PREFIX, read)
		}
	};
}

/**
 * ⭐ Package L17b3 — design D89, and the lead's ruling 4 (§16) — the record's line of `pwuId`, nearest first, and the sentence its first turn says of
 * it — the faulty unit's successor's or another's (`successorRoundOf`) — read from `rows`: ONE reader, so the sentence a reopened file is read against
 * to hold the line (`sessionPlaceFor`) is the one the step says (`replacementReachOf`). No sentence for a unit that replaces none.
 */
function replacedLineAndSentenceOf(
	rows: ReturnType<typeof recordRowsOf>,
	pwuId: string
): { readonly line: ReturnType<typeof replacedLineOf>; readonly sentence?: string } {
	const line = replacedLineOf(rows, pwuId);
	if (line.length === 0) return { line };
	return { line, sentence: replacedLineSentence(line, successorRoundOf(getEngine(), pwuId)?.faultyId === pwuId ? 'FAULTY' : 'OTHER') };
}

/** ⭐ Package L17b3 (D91) — the unit's reviewed work: its latest work product, and the exchange that produced it (`producingExchangeOf`). */
function reviewedWorkOf(pwuId: string): { readonly artifactId: string; readonly exchangeId?: string } | undefined {
	const artifact = listByType(getEngine(), 'ARTIFACT')
		.filter((a) => a.state.artifactType === 'work-product' && a.state.producingPwuId === pwuId)
		.at(-1);
	if (artifact === undefined) return undefined;
	const exchange = producingExchangeOf(getEngine(), pwuId, artifact.id, String(artifact.state.storageKey ?? ''));
	const exchangeId = typeof exchange?.id === 'string' ? exchange.id : undefined;
	return { artifactId: artifact.id, ...(exchangeId === undefined ? {} : { exchangeId }) };
}

/** ⭐ Package L17b3 (D91) — the turn's text a reviewed exchange was sent: its recorded request's last user message, or the turn's text alone. */
async function reviewedTurnTextOf(exchangeId: string | undefined): Promise<string | undefined> {
	if (exchangeId === undefined) return undefined;
	const ref = (getObject(getEngine(), exchangeId)?.materializedInputRef ?? {}) as { status?: unknown; storageKey?: unknown; contentHash?: unknown };
	if (ref.status !== 'STORED' || typeof ref.storageKey !== 'string' || typeof ref.contentHash !== 'string') return undefined;
	const read = await verifiedBytes(getArtifactStore(), ref.storageKey, ref.contentHash, 'the request');
	if (!read.ok) return undefined;
	try {
		const parsed = JSON.parse(read.value) as { input?: unknown };
		if (Array.isArray(parsed.input)) {
			const users = parsed.input.filter((i) => (i as { role?: unknown }).role === 'user');
			const content = (users.at(-1) as { content?: unknown } | undefined)?.content;
			if (typeof content === 'string') return content;
			if (Array.isArray(content)) return content.map((c) => String((c as { text?: unknown }).text ?? '')).join('');
		}
	} catch {
		// ⭑ Not a provider request: the turn's text itself.
	}
	return read.value;
}

/**
 * ⭐⭐ Package L17b3 — design D91 — THE WORK A TURN CARRYING FINDINGS SENDS AGAIN: the reviewed work product, read from the content plane and checked
 * against its hash (`verifiedBytes`); its rationale beside it only where the retained answer span, read, checked and split as the stopped-unit
 * recovery splits it, gives back a work product equal to the reviewed bytes (`splitExecutionEnvelope`); or why it cannot be read back (D90).
 */
async function workToSendAgain(
	reviewedArtifactId: string,
	exchangeId: string | undefined,
	which: string,
	sessionHoldsAnEarlierAnswer: boolean
): Promise<{ readonly ok: true; readonly resend: ResendWork } | { readonly ok: false; readonly why: string }> {
	const artifact = (getObject(getEngine(), reviewedArtifactId) ?? {}) as Record<string, unknown>;
	const read = await verifiedBytes(getArtifactStore(), String(artifact.storageKey ?? ''), String(artifact.contentHash ?? ''), 'the work product’s bytes');
	if (!read.ok) return { ok: false, why: `The work product the review judged ${which} could not be read back to send again: ${read.refusedBecause}` };
	const rationale = exchangeId === undefined ? undefined : await rationaleBesideIt(exchangeId, read.value);
	return { ok: true, resend: { workProduct: read.value, ...(rationale === undefined ? {} : { rationale }), sessionHoldsAnEarlierAnswer } };
}

/** ⭐ Package L17b3 (D91) — the rationale the retained span gives back with the reviewed bytes, or none where it does not give them back. */
async function rationaleBesideIt(exchangeId: string, reviewed: string): Promise<string | undefined> {
	const ref = (getObject(getEngine(), exchangeId)?.answerSpanRef ?? {}) as { status?: unknown; storageKey?: unknown; contentHash?: unknown };
	if (ref.status !== 'STORED' || typeof ref.storageKey !== 'string' || typeof ref.contentHash !== 'string') return undefined;
	const span = await verifiedBytes(getArtifactStore(), ref.storageKey, ref.contentHash, 'the answer span');
	if (!span.ok) return undefined;
	const envelope = splitExecutionEnvelope(span.value);
	return envelope.workProduct === reviewed && envelope.rationale !== undefined ? JSON.stringify(envelope.rationale) : undefined;
}

function nameTheStepsEndOn(thrown: unknown, notes: StepEndNotes): void {
	const said = [notes.tacticRecordNote === undefined ? '' : `The tactic record: ${notes.tacticRecordNote}`, notes.sessionCloseNote ?? '']
		.filter((n) => n !== '')
		.join(' ');
	if (said === '') return;
	try {
		if (!(thrown instanceof Error)) return;
		thrown.message = `${describedThrow(thrown)} — the step's end, run before it went on: ${said}`;
	} catch {
		// An `Error` whose message cannot be written, or a value that cannot be inspected: it goes on unchanged, the notes unshown.
	}
}

/** One recorded observation as a refusal message prints it: `code: statement`. */
function observationLine(o: { readonly code: string; readonly statement: string }): string {
	return `${o.code}: ${o.statement}`;
}

/**
 * The command evidence's own refusal (`describeRefusedEvidence`) as the model step's unsatisfied arm appends it, after why
 * the loop stopped: `''` where no command result was refused.
 */
function refusedEvidenceNote(joined: readonly JoinedProcessEvidence[]): string {
	return describeRefusedEvidence(joined)
		? ` — and the command evidence did not pass its own floor: ${describeRefusedEvidence(joined)}`
		: '';
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — design D85 (`REG-D-167` (4); `REG-D-169`) — WHERE A STEP'S EXECUTOR SESSION IS KEPT AND HOW IT OPENS, read from
 * the run's sessions folder (`<D>.sessions/executor/<unit id>/`) before anything is dispatched: in memory where there is no durable store, byte for
 * byte as before; else the unit's one file reopened, or — on a replacement's first step, its predecessor named — the predecessor's forked, or a new
 * file. ⭑ Pi's alone: no other executor keeps a session file, so any other is held as before, and its first turn says nothing of one.
 * ⛔ A folder holding two session files, or an id that cannot name one, refuses the act before any write, naming why.
 */
function sessionPlaceFor(pwuId: string, executor: RunnableExecutorSelection): ExecutorSessionPlace | { readonly refusedBecause: string } {
	// ⭐⭐ Package L17b3 — design D89 (`REG-D-173`) — ~~`predecessorId`, its file forked~~: nothing forks; a replacement opens a new file of its own.
	if (executor.kind !== 'PI') return IN_MEMORY_SESSION;
	try {
		// ⭐ The lead's ruling 4 (§16) — a reopened file read against the sentence the step would say of the record's line, read here before the start.
		return executorSessionPlaceOf(durableSessionsRoot(process.env), pwuId, replacedLineAndSentenceOf(recordRowsOf(getEngine()), pwuId).sentence);
	} catch (e) {
		return { refusedBecause: describedThrow(e) };
	}
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b3 — design D89 (`REG-D-173` (2)) — WHAT A BINDING'S POLICY IS DECIDED FROM, read before the page dispatches, at each
 * minting site: whether the unit is a replacement (its line on the record), whether the step's first turn carries D77's feedback, and whether its
 * session — a reopened file — holds that feedback; then the one choice (`contextPolicyIdForStep`).
 */
function bindingChoiceFor(
	pwuId: string,
	place: ExecutorSessionPlace,
	carriesFeedback: boolean
): { readonly contextAssemblyPolicyId: string; readonly replacement: boolean } {
	const replacement = replacedLineOf(recordRowsOf(getEngine()), pwuId).length > 0;
	const sessionHoldsFeedback = place.kind === 'DURABLE' && place.opening.kind === 'REOPEN' && place.opening.held.crossUnitFeedback;
	return { contextAssemblyPolicyId: contextPolicyIdForStep({ replacement, carriesFeedback, sessionHoldsFeedback }), replacement };
}

/** ⭐ Package L17b1 — what a re-run's plan purpose says of its session: continued where its one file is reopened (`REG-D-169`), else fresh, as before. */
function sessionWordsOf(place: ExecutorSessionPlace): string {
	return place.kind === 'DURABLE' && place.opening.kind === 'REOPEN' ? 'in its continued session' : 'in a fresh session';
}

// ⭐⭐ D84 (the lead's rulings r1, Q6) — `stageRecordDepsOf` and `stageDepsOf` MOVED, whole, to `$lib/server/stage-deps`, beside the page's batch runners.

/** ⭐ L17b2 — the parts of a press, as the page returns them: each part, its status, and its record and why where it has them. */
function stagePartsSeen(parts: readonly StagePartOutcome[]) {
	return parts.map((p) => ({
		part: p.part,
		status: p.status,
		...(p.artifactId ? { artifactId: p.artifactId } : {}),
		...(p.why ? { why: p.why } : {})
	}));
}

/** What one model unit's run needs: the started plan and step, its binding, its executor, and its type's facts. */
interface ModelUnitRun {
	readonly pwuId: string;
	readonly planId: string;
	readonly stepId: string;
	/** The id the step's completion records as `executionAttemptId`. */
	readonly attemptId: string;
	readonly binding: ReturnType<typeof stepBindingFor>;
	readonly bindingId: string;
	readonly executor: RunnableExecutorSelection;
	readonly pwu: Record<string, unknown> | undefined;
	readonly pwuType: Record<string, unknown> | undefined;
	readonly pwuTypeId: string;
	readonly typeFacts: ReturnType<typeof resolvePwuTypeFacts>;
	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package L15 — design D69 — the units whose accepted work its instruction names, last, their files written
	 * from the record before the step began (`handOverAcceptedWork`). ⛔ Required, `[]` said where there is none.
	 */
	readonly acceptedWork: readonly AcceptedWorkDependency[];
	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package L16 — design D70 — the criteria its declared reviews will judge it by, stated in its instruction between
	 * the output contract and D69's section (`reviewCriteriaOf`). ⛔ Required, `[]` said where there is none.
	 */
	readonly reviewCriteria: readonly ReviewCriteriaPolicy[];
	/**
	 * ⭐ P7-6R RD8 — a refused attempt's SUBJECT findings, carried by a person's re-run of the work into this run's FRESH
	 * session, on its first turn only. Absent for Begin & Execute.
	 */
	readonly carriedFindings?: readonly { readonly code: string; readonly statement: string }[];
	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — design D85 (`REG-D-167` (4); `REG-D-169`) — where the producer's session is kept and how it opens
	 * (`sessionPlaceFor`), read by the action before anything was dispatched. ⛔ Required: `IN_MEMORY_SESSION` where there is no durable store.
	 */
	readonly sessionPlace: ExecutorSessionPlace;
	/** ⭐⭐ Package L17b1 — design D77 — what the step's first turn carries after its instruction and any findings; absent where there is none. */
	readonly feedback?: TurnFeedback;
	/** ⭐⭐ Package L17b1 — design D77 — the tactic record the step is asked to write, and the round it answers; absent where none is asked. */
	readonly tactic?: { readonly path: string; readonly roundId: string };
}

/**
 * ⭐⭐ `JAN-EXEC` P7-6R — A MODEL UNIT'S RUN, AFTER ITS PLAN'S STEP HAS STARTED: the producer loop, the work-product floor,
 * the evidence join, the completion — and, when the floor refuses the completion, the WAIT (RD2). Extracted from
 * Begin & Execute, unchanged but for RD6's attempt key, RD8's carried findings and RD2's wait, because a person's re-run
 * of the work (`rerunWork`, RD5) runs exactly this on its plan B: a second copy of the loop is how two descriptions of one
 * run come to disagree (`REG-F-353`).
 */
async function runModelUnit(u: ModelUnitRun) {
	const { pwuId, planId, stepId, attemptId, binding, bindingId, executor } = u;
	const { pwu, pwuType, pwuTypeId, typeFacts } = u;
	const template = typeFacts.promptTemplate;
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17b3 — design D90 (`REG-F-650`) — whether the step's failure was asked for on its way out, so an exception after it
	// is not failed again; and the one asker: THE STEP'S FAILURE ASKED FOR, with its reason — `''` where it was recorded, else the words said beside the
	// refusal or named on the exception, the store's refusal in the page's form (`<command>: <message>`), a throw described by the one describer —
	// never in the refusal's place. ⛔ It does not throw. ⭐ The lead's ruling 5 and §18.2 (§16, §18) — here, before the reads that follow the start, so
	// every way out of the started step reaches it: those reads, the policy's resolution and the producer's opening among them.
	let failureAsked = false;
	const askTheStepsFailure = (why: string): string => {
		failureAsked = true;
		try {
			const failed = runSteps([['FailExecutionStep', 'EXECUTION_PLAN', planId, { stepId, failureReason: why }]]);
			return failed ? ` — and the failure could not be recorded: ${failed}` : '';
		} catch (e) {
			return ` — and the failure could not be recorded: ${describedThrow(e)}`;
		}
	};
	/** ⭐ The lead's ruling 5 and §18.2 (2) — a read after the start that threw: the step failed once with its reason; no producer opened, so no end. */
	const readFailedAfterTheStart = (what: string, e: unknown) => {
		const why = `${what} could not be read: ${describedThrow(e)}`;
		return fail(400, { error: `The model invocation did not run: ${why}${askTheStepsFailure(why)}` });
	};
	// ⭐ P7-6R RD6 — THE ATTEMPT THIS RUN IS, `<stepId>#<n>`: the step has just started, so its count of Starts names it.
	// Every work product and every command evidence this run records carries it, so a re-review knows which attempt made
	// what it re-reviews — the reference a DBOS step output would carry (the design's §6).
	// ⭐ The lead's §18.2 (2) — ~~the attempt read unguarded~~: its read of the events, after the start,
	// fails the step once on a throw (`readFailedAfterTheStart`).
	let attemptKey: string;
	try {
		attemptKey = attemptKeyOf(getEngine(), planId, stepId);
	} catch (e) {
		return readFailedAfterTheStart("the step's attempt", e);
	}
	// ── ⭑ THE MODEL CALL HAPPENS HERE, OUTSIDE THE BATCH, AND THAT IS NOT A COMPROMISE ─────────────────
	//
	// `runSteps` dispatches atomically. An external call cannot join that batch, and it should not: a step
	// whose model call failed has genuinely STARTED and genuinely FAILED, and `FailExecutionStep` is the
	// command that says so. Rolling the start back would erase a try that happened, cost money, and is
	// exactly what `PER-9` keeps records for.
	// ── ⭑⭑ JAN-EXECLOOP — THE LOOP `REG-D-059` LICENSED AND LEFT OPEN ─────────────────────────────
	//
	// The sponsor: *"the automated reviews / policies … are fed back into the executing agent of the PWU
	// so that it may attempt to address the identified findings. However, that could go in loops so
	// there is expected to be a loop detection capability … At some point — say two loops or three —
	// there would be an escalation."* `REG-D-059` measured the ground and named the gap exactly: three
	// of the four parts existed; **what was missing is the LOOP** — a bound greater than one, and the
	// classification that decides when to stop.
	//
	// ⚠ EVERY TRY IS ITS OWN ARTIFACT AND ITS OWN EXCHANGE RECORD. `PER-9` requires *"each retry,
	// reformat, and repair request"* be recorded, and CSAA-007 that *"repair never rewrites predecessor
	// raw output"* — so a superseded try is SUPERSEDED, never overwritten. Reusing one artifact id
	// across tries would destroy the evidence the loop exists to produce.
	let outcome!: Extract<Awaited<ReturnType<typeof runModelInvocationStep>>, { ran: true }>;
	let review!: Awaited<ReturnType<typeof runWorkProductFloor>>;
	let artifactId = '';
	let priorFindings: readonly { code: string; statement: string }[] = [];
	const openPerTry: number[] = [];
	let loopEnded = '';
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — design D85 (`REG-D-169`; `REG-D-170`) — WHAT THE PRODUCER'S SESSION HOLDS as the step's first turn is sent,
	// from where it is kept: nothing in memory or in a new file; the unit's earlier steps in its reopened file; its predecessor's conversation in a
	// fork. The first turn says so, and declares it (`firstTurnSources`); a later try is a repair, as before.
	const sessionHolds = sessionHoldsOf(u.sessionPlace);
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17b3 — design D89 (`REG-D-173` (3), (4)) — A REPLACEMENT'S RECORD OF THE UNITS IT REPLACES, read from the record
	// before its session opens (`replacementReachOf`): the line, nearest first; the sentence its first turn says; what the record holds; and the tool's
	// port where any unit in the line left a record — through which each read is recorded before it is served.
	let currentTry = 1;
	// ⭐ The lead's ruling 5 (§16; the independent review's L17C-05) — ~~`const reach = await replacementReachOf(…)`~~ unguarded: its reads of the record,
	// after the start, fail the step once on a throw (`readFailedAfterTheStart`).
	let reach: Awaited<ReturnType<typeof replacementReachOf>>;
	try {
		reach = await replacementReachOf(pwuId, attemptKey, () => currentTry);
	} catch (e) {
		return readFailedAfterTheStart('the record of the units this one replaces', e);
	}
	let toolMinted = false;
	/** ⭐ D89 — what each try is handed of the record: the sentence on the first turn alone; on every turn the tool and what the record holds. */
	const reachOnTry = (attempt: number): EarlierAttemptReach => ({
		...(attempt === 1 && reach.sentence !== undefined ? { sentence: reach.sentence } : {}),
		toolMinted,
		holds: reach.holds
	});
	// ⭐⭐ Package L17b3 — design D90 — ~~`let failureAsked = false;`~~ here: declared before the reads after the start, with its asker.
	// ⭐⭐ Package L17b3 — design D91 — the work the next turn sends again, and whether its session still holds an earlier answer of the step Pi replays.
	let resend: ResendWork | undefined;
	let heldAnEarlierAnswer = false;
	// ⭐⭐ Package L17b1 — design D77 — the tactic record's file as the step found it (a record is one the step wrote since), and whether it was taken.
	let tacticAtStart: string | undefined;
	let tacticTaken = false;
	// ⭐ The independent review's defect 7 — what went wrong with a take, and a finding a take recorded, said on the page beside the step's outcome.
	const tacticNotes: string[] = [];

	// ⭑⭑ ONE SESSION FOR THE WHOLE WORK UNIT (`JAN-EXECSESS`). The sponsor's v2 mechanism: *"the CLI
	// session wasn't closed or released until the phase or sub-phase completed … This approach allowed
	// the assurance policies feedback to be fed back to the implementing agent before that phase or
	// sub-phase was determined complete."* Opened before the loop and released in `finally`, so a
	// repair turn reaches a producer that remembers what it produced.
	// ── ⭑⭑ CP-04d — THE POLICY IS RESOLVED FROM THE STORE, BEFORE A SINGLE TURN IS SENT ────────────
	//
	// `ICP-04`'s exit test is *"point a binding at a policy that does not exist. This MUST refuse"*, and
	// until this line it stood only in a unit test with a hand-built finder. ⚠ The refusal FAILS THE
	// STEP rather than throwing past it: the step has already STARTED (the batch above ran
	// `StartExecutionStep`), so a try that cannot proceed is a failure with a reason, not an absence.
	let governing: ReturnType<typeof resolveContextPolicy>;
	try {
		governing = resolveContextPolicy(getEngine(), stepId);
	} catch (e) {
		// ⭐ The lead's ruling 1 of §23 (the re-check's L17R-01; the lead's O-1) — ~~`e instanceof Error ? e.message : String(e)`~~, which throws on a
		// value that cannot be described: the one describer, its words the same for every value that can be.
		const why = describedThrow(e);
		// ⭐ The lead's §18.2 (3) — ~~the failure's recording, its outcome unread~~: a recording refused, or that throws, said beside the refusal (D90).
		return fail(400, { error: `The model invocation did not run: ${why}${askTheStepsFailure(why)}` });
	}

	/**
	 * What the binding CURRENTLY says, from the store — never the request. Both halves, together.
	 *
	 * ⛔⛔ `W-1` — THE PROJECTION IS THE KERNEL'S, NOT A FOURTH SPELLING OF IT. This used to be
	 * `.map((c) => String(c.capability ?? ''))`, which is a FOURTH projection of `grantedCapabilities`
	 * and the only one that does not use `capabilityIdentities` — whose own docblock says *"ONE COPY,
	 * because there are now three readers, and a projection duplicated per reader is how two of them come
	 * to disagree."* ⚠ AND THEY DID DISAGREE: the kernel's DROPS a non-string element (fail-closed, an
	 * unreadable grant grants nothing), while `String(c.capability ?? '')` COERCED one into the empty
	 * string and kept it — an entry no authorizer wrote, in the list a tool surface is minted from.
	 *
	 * ⛔⛔ `B-1` — AND THE STATUS COMES BACK WITH IT, because a capability list is NOT an authorization.
	 * `RevokeRuntimeCapability` advances `authorizationStatus` to REVOKED and DELIBERATELY leaves
	 * `grantedCapabilities` intact (its handler says so: the revocation event is derived from the set the
	 * binding held). So every reader that took only the list saw the same answer before and after a
	 * revocation, and §22.1's *"Revoked bindings cannot be used for new attempts"* — RATIFIED — was
	 * enforced on the START arrow and nowhere per try. Returning the pair from ONE read is what stops a
	 * caller holding a grant without the fact that says whether it still stands.
	 */
	const currentBinding = (id: string): { status: string; capabilities: string[] } => {
		const state = listByType(getEngine(), 'RUNTIME_BINDING')
			.map((b) => b.state as Record<string, unknown>)
			.find((b) => b.id === id);
		return {
			status: typeof state?.authorizationStatus === 'string' ? state.authorizationStatus : '',
			capabilities: capabilityIdentities(state?.grantedCapabilities)
		};
	};

	// ── ⭐⭐ JAN-EXEC PHASE 2 — THE PRODUCER IS OPENED IN THE UNDERTAKING'S WORKSPACE ────────
	//
	// ⛔ UNTIL THIS LINE IT WAS OPENED IN THE SERVER'S. `openPiExecutionSession` hardcoded `process.cwd()`
	// twice because the opener was zero-argument and had nowhere else to get a directory — so an executing
	// model's notion of "here" was the SvelteKit server's own source tree, i.e. this repository.
	//
	// ⭑ THE OWNER IS THE **UNDERTAKING**, READ OFF THE PWU (`R8`). This action takes no `params`, and it
	// does not need to: `undertakingId` is on the flattened PWU, which is also the field `listPwus` keys on —
	// so the workspace belongs to the same object the work unit does, and a second step in a new session lands
	// in the same directory as the first.
	//
	// ── ⭐⭐ JAN-EXEC PHASE 3 — AND THE STEP'S GRANT DECIDES WHAT THE MODEL CAN DO IN IT ──────────────
	//
	// `grantedCapabilities` is read from the STORE, not from the request, exactly as the per-try refusal
	// below reads it: the tools minted for this session are the ones the RUNTIME_BINDING currently
	// grants, and an ungranted tool is never minted, so the model is never told it exists.
	//
	// ── ⛔⛔ `B-1c` — THE DISCLOSURE THAT USED TO STAND HERE NAMED A REFUSAL THAT DID NOT EXIST ────────
	//
	// It read: *"a capability revoked between tries refuses the next try when the step REQUIRES it
	// (`stepCapabilityRefusal`, below) — but a revoked capability the step merely USES leaves its tool
	// minted for the rest of this held session."* **DRIVEN: IT DID NOT, FOR `REQUIRES` OR FOR `USES`.**
	// And the sentence was wrong in a second way that is worse than the first: ⛔ **"a capability revoked
	// between tries" IS NOT AN EXPRESSIBLE ACT.** `RevokeRuntimeCapability` takes NO capability list — it
	// revokes the whole BINDING — and `grantIsMonotone` refuses an authorization that omits a capability
	// already granted. There is no command in this engine that removes one capability from a live
	// binding, so the disclosure described a mechanism, a refusal and a residual that all had no subject.
	//
	// ⭐ **WHAT IS TRUE NOW, AND IT IS THE `B-1` FIX RATHER THAN A REWORDING.** Revocation acts on the
	// BINDING, and both readers now take its STATUS:
	//   · BEFORE the session opens — `mintExecutionTools` mints NOTHING for a binding that cannot back a
	//     new attempt, so a revoked binding gets a model with no hands at all;
	//   · BETWEEN tries — `stepCapabilityRefusal` refuses the NEXT TRY outright, for `REQUIRES` and
	//     `USES` alike, because the refusal is on the binding and not on one capability.
	//
	// ⚠ **AND THE BOUND THAT GENUINELY REMAINS, STATED WITHOUT THE PART THAT WAS FALSE.** The surface is
	// minted ONCE, when the session opens, while the status and grant are re-read on EVERY try — so a
	// binding revoked mid-unit leaves its already-minted tools ON THE HELD SESSION. What that costs is
	// bounded by the refusal above: no further TURN is taken, so the model is never asked anything again
	// and never gets to call them. The session is held on sponsor authority (`JAN-EXECSESS`), so "a
	// session per try" is not available. ⭑ Pi exposes `AgentSession.setActiveToolsByName`, which can only
	// NARROW a registry this host already built — that is the seam a later increment would use, and
	// naming it keeps this a disclosed bound rather than an unknown one.
	let producer: Awaited<ReturnType<ReturnType<typeof getExecutionSession>>>;
	// ⭐⭐ `JAN-EXEC` Phase 7, package N — D10 (`REG-D-135` (1); `REG-F-522` remedy candidate 2) — THE SANDBOX IS RESOLVED ONCE,
	// so the host reads the SAME workspace the producer works in: its manifest before the step's first try (`baseline`) and
	// after each try (`takeManifest`), through the workspace port, and the files changed between them are the deliverable
	// each try's work-product review is shown. ⭑ Taken before the producer opens, so a workspace that cannot be read fails the
	// step as a refused sandbox does, with nothing to release.
	let sandbox: ReturnType<typeof resolveUndertakingSandbox>;
	// ⭐⭐ `JAN-EXEC` Phase 7, package O — D22 (design revision 3) — ~~`Awaited<ReturnType<typeof takeManifest>>`, the manifest THIS step
	// took~~: THE UNIT'S FIRST STEP'S BASELINE (`unitBaselineOf`), which that step records on the content plane under the unit's
	// name and every later step — a work re-run — reads back, hash-checked. ⛔ A re-run's fresh baseline held the files its
	// refused attempt wrote, so a file the re-run left alone fell out of its view, and its review could read a mandated file
	// as absent. A baseline that is bound and cannot be read fails the step here, as an unreadable workspace does.
	// ⭐⭐ Package O-2 — D28 (design revision 4; `REG-D-137`) — and it names the step that took it (`takenBy`), so each try's view
	// below says whether its files are counted from an EARLIER step's baseline: a work re-run.
	let baseline: UnitBaseline;
	// ⭐⭐ `JAN-EXEC` Phase 7, package X — D31 (`REG-D-140`; `REG-F-589`; design §10.3, D31, revision 5) — AND A WORK RE-RUN TAKES A
	// MANIFEST AT ITS OWN START, beside the unit's baseline and BEFORE ITS PRODUCER OPENS, so each try's view below says, file by
	// file, what THIS step did (`deliverableFiles`): a file the re-run only read is marked the same as when it began. ⛔ A workspace
	// that cannot be read then fails the step here, as an unreadable baseline does, with nothing to release. ⛔ A unit's first step
	// takes none: its baseline is its start, so its views carry no mark and read as before.
	let stepStart: Awaited<ReturnType<typeof takeManifest>> | undefined;
	// ⭐⭐ `JAN-EXEC` Phase 7, package L7 — design D61 (`REG-D-151` (1); `REG-F-510`, remedy 2) — THE UNDERTAKING'S STATEMENT, read
	// once, beside its workspace, by parsing the stored object: every try's instruction states it, and a person's re-run of
	// the work reads it here too. ⛔ One that cannot be read fails the step here, as a refused sandbox does.
	let undertaking: UndertakingStatement;
	try {
		const current = binding ? currentBinding(bindingId) : undefined;
		sandbox = resolveUndertakingSandbox(String((pwu?.undertakingId ?? '') as string));
		undertaking = undertakingStatementOf(pwuId);
		baseline = await unitBaselineOf(getArtifactStore(), EXECUTION_TENANT_PREFIX, { pwuId, stepId, attemptKey }, sandbox.workspace);
		if (baseline.takenBy !== stepId) {
			try {
				stepStart = await takeManifest(sandbox.workspace);
			} catch (e) {
				throw new Error(`the host could not read the unit's workspace at this step's start: ${e instanceof Error ? e.message : String(e)}`);
			}
		}
		// ⭐⭐ Package L17b1 — D85 — a replacement whose predecessor left no session file starts as a new unit does, and that is recorded for the
		// run report (`recordPredecessorWithoutSession`); a note the store refuses fails the step here, as a baseline that cannot be named does.
		// ⭐⭐ Package L17b3 — design D89 (`REG-D-173`) — ~~a replacement whose predecessor left no session file noted~~: nothing forks.
		// ⭐ D77 — the tactic record's file as the step found it, read before the producer opens.
		if (u.tactic !== undefined) tacticAtStart = await sandbox.workspace.readFile(u.tactic.path);
		// ⭐⭐ Package L17b1 — D85 — and the opener is handed where its session is kept and how it opens, its second argument: Pi's alone reads it.
		producer = await getExecutionSession(executor)({
			...sandbox,
			grantedCapabilities: current?.capabilities ?? [],
			// ⚠ `''` FOR A STEP THAT NAMES NO BINDING, AND WHAT MAKES THAT SAFE IS THE **LIST**, NOT THIS
			// FIELD — said because the plausible reading is the other way round. `canReuseBindingForNewAttempt`
			// refuses REVOKED and DENIED and nothing else, so an empty status passes it; what mints nothing
			// is the empty capability set beside it. ⛔ The same holds for a binding id that no longer
			// resolves: both halves come back empty from ONE read, so the two cannot disagree about which
			// case this is.
			bindingAuthorizationStatus: current?.status ?? '',
			// ⭐⭐ Package L17b3 — design D89 — the record a replacement's tool reads, where its line left one; its tool minted under its grant alone.
			...(reach.port === undefined ? {} : { earlierAttempt: reach.port })
		}, u.sessionPlace);
		// ⭐ Package L17b3 (D89) — whether the record's tool was minted: a lawful narrower grant, or an executor that mints none, leaves it out.
		toolMinted = producer.mintedToolNames.includes(READ_EARLIER_ATTEMPT_TOOL);
	} catch (e) {
		// ⚠ A REFUSED SANDBOX FAILS THE STEP RATHER THAN ESCAPING AS A 500, mirroring the context-policy
		// refusal directly above: the step has already STARTED, so a producer that cannot lawfully be opened
		// is a failure with a reason, not an absence.
		// ⭐ The lead's ruling 1 of §23 (the re-check's L17R-01; the lead's O-1) — ~~`e instanceof Error ? e.message : String(e)`~~, which throws on a
		// value that cannot be described: the one describer, its words the same for every value that can be.
		const why = describedThrow(e);
		// ⭐ The lead's §18.2 (3) — ~~the failure's recording, its outcome unread~~: a recording refused, or that throws, said beside the refusal (D90).
		return fail(400, { error: `The model invocation did not run: ${why}${askTheStepsFailure(why)}` });
	}
	// ⭐ `JAN-SELRES` RS-1 (D4) — the record's fallback identity, from the selection that just opened the producer.
	const fallbackIdentity = executorRecordIdentity(executor);
	// ── ⭐⭐ `JAN-EXEC` Phase 7, package N — D9 (`REG-D-135` (1); `REG-F-485`; `REG-F-520` remedy 1; `REG-D-059`) ──────────
	//
	// ⛔ THE JOIN FOLLOWED THE LOOP AND THE PRODUCER'S DISPOSAL: every run of every try was joined against the LAST try's
	// account and the LAST turn's observation (`REG-F-485`), and a command's review ran once, after the producer was
	// released, so its findings never reached the producer and one refused command review refused the step (`REG-F-520`).
	// ⭐ NOW EACH TRY'S RUNS ARE JOINED INSIDE THE LOOP, with THAT try's account and observation, their reviews run in the
	// try, and their subject findings go back to the model with the work product's (the `REG-D-059` loop). The completion
	// names the admitted try's work product and that try's command evidence; earlier tries' assessments stay on the record.
	// ⛔ ONE OBSERVER PER STEP, NEVER ONE PER TRY: a try's runs are a SLICE of the step's one host sequence, by the number it
	// began after (`tryStarts`), so the 32-run bound stays the step's and the lane's whole-press worst case
	// (`PHASE7_UNIT_REVIEWER_CALLS` = (3 tries + 32 runs) × 6) counts it once.
	const tryStarts: number[] = [];
	let joined: JoinedProcessEvidence[] = [];
	// ⭐ Package N's check, finding 2 — where the last try's view is recorded: the try the completion admits.
	let admittedView: DeliverableViewRef | undefined;
	// ⭐⭐ Package L17b1 — D77, and the review's re-checks (D) as the lead ruled the third ((a) to (d)) and the fourth ((g) to (i)) — THE STEP'S END, ON EVERY
	// WAY THE STEP ENDS ONCE ITS PRODUCER OPENED: the producer's session closed (`closeTheProducer`), then a tactic record asked for and not taken taken now —
	// a finding where none was written while the step ran — and every note the step gathered put beside its outcome (`StepEndNotes`): on the way the step
	// ends with no refusal in its tries, before its completion is recorded; beside its refusal where a try was refused in its middle (~~`stepRefused`~~
	// ⭐ `stepRefusedAndFailed`, package L17b3, D90, which asks for the step's failure after its end); beside
	// a failure before the try's review — its workspace not read, its view not recorded (`failTheStepBeforeItsReview`); and, on an exception that escapes a
	// try, run before it goes on, the notes named on it where it is an `Error` whose message can be written (`nameTheStepsEndOn`). It runs once
	// (`endTheStep`): a later call is given the first's result, so a handled failure that then throws has the notes its end gathered named on it.
	// ⛔ NOTHING OF IT THROWS, WHATEVER VALUE IS THROWN AT IT: a take that throws — the end's, or ⭐ (g) a try's own, before its view — is the take's failure,
	// and a close that throws the close's, each said among the notes, and the step goes on; ⭐ (h) every thrown value is described by one describer that
	// cannot throw (`describedThrow`), a value that cannot be described said to be one, and the first exception is inspected inside the annotator's own
	// guard. So a failure before a try's review — a content store that fails at a try's take and then at its view among them — is recorded with its own
	// reason, a refusal in a try returns its refusal, the ordinary way out reaches its completion, and an exception that escapes a try goes on as the same
	// value. The producer's session is closed once, best-effort, whichever call closes it — the end at its start, or the `finally` below — its failure said
	// among the end's notes and never in the step's outcome's place. ⚠ AN EXCEPTION AFTER THE END RAN — from the completion's own recording — goes on as
	// before, without the notes. ⚠ WHICH FAILURES A STARTED STEP RECORDS IS OWED, FILED BY THE LEAD AS A FINDING OF ITS OWN: a work product whose record is
	// refused, a command whose evidence is refused, and an exception that escapes a try still leave the step RUNNING with no failure recorded — the end
	// runs on each, and their recording is as it was. ⭑ A step refused before its producer opened sent no turn, so no record of it could have been
	// written: it has no end to run.
	let producerOpen = true;
	let sessionCloseNote: string | undefined;
	/** ⭐ The lead's ruling (b) — the producer's session closed once, best-effort: why it could not be, kept for the step's end's notes. */
	const closeTheProducer = (): void => {
		if (!producerOpen) return;
		producerOpen = false;
		try {
			producer.dispose();
		} catch (e) {
			sessionCloseNote = `The executor's session could not be closed: ${describedThrow(e)}`;
		}
	};
	/** D77 — the step's last take: a tactic record asked for and not taken, taken now; what it recorded, or what went wrong with it, said. */
	const takeAtTheStepsEnd = async (): Promise<void> => {
		if (u.tactic !== undefined && !tacticTaken) {
			const took = await takeTacticRecord(stageRecordDepsOf(), {
				workspace: sandbox.workspace,
				path: u.tactic.path,
				unitId: pwuId,
				undertakingId: String((pwu?.undertakingId ?? '') as string),
				roundId: u.tactic.roundId,
				attemptKey,
				// ⭑ A step refused before any try answered names the selection's model, as a thrown turn's record does.
				producerModelId: (outcome as typeof outcome | undefined)?.producer.modelId ?? fallbackIdentity.modelId,
				atStart: tacticAtStart,
				stepEnded: true
			});
			// ⭐ The independent review's defect 7 — the step's-end take's result is said, never discarded.
			if (took?.failure !== undefined) tacticNotes.push(took.failure);
			else if (took?.why !== undefined) tacticNotes.push(took.why);
		}
	};
	/** ⭐ The lead's rulings (a) and (b) — the step's end as it runs, once: the producer's session closed, then the last take, each failure its own note. */
	const theStepsEnd = async (): Promise<StepEndNotes> => {
		closeTheProducer();
		try {
			await takeAtTheStepsEnd();
		} catch (e) {
			// ⭐ The lead's ruling (a) — a take that throws is the take's failure, said among the end's notes; the step goes on.
			tacticNotes.push(`its take at the step's end failed: ${describedThrow(e)}`);
		}
		// ⭐ The independent review's defect 7 — the tactic record's notes, on the page beside the step's outcome (`tacticRecordNote`); ⭐ the lead's ruling
		// (b) — and why the producer's session could not be closed (`sessionCloseNote`).
		return {
			...(tacticNotes.length > 0 ? { tacticRecordNote: tacticNotes.join(' ') } : {}),
			...(sessionCloseNote === undefined ? {} : { sessionCloseNote })
		};
	};
	let stepEnd: Promise<StepEndNotes> | undefined;
	/** ⭐ The lead's ruling (c) — the step's end, run once: a call after the first is given the first's result. */
	const endTheStep = (): Promise<StepEndNotes> => {
		stepEnd ??= theStepsEnd();
		return stepEnd;
	};
	// ⭐ The review's re-check (D) — a step refused in the middle of a try: its end run first, its notes beside the refusal. ⭐⭐ Package L17b3 — design
	// D90 — ~~`stepRefused`~~, which answered the refusal with the end's notes: every refusal in a try now asks for the step's failure after its end, so
	// the one helper that does both, `stepRefusedAndFailed` below, takes its place.
	// ⭐⭐ Package L17b3 — design D90 — ~~the step's failure's asker, defined here~~: defined before the reads after the start (the lead's ruling 5 and
	// §18.2), so they and the two refusals before the loop reach it too.
	/** ⭐⭐ Package L17b3 — design D90 — a started step refused on its way out of a try: its end first, then its failure asked for; the refusal the answer still. */
	const stepRefusedAndFailed = async (error: string, why: string = error) => {
		const end = await endTheStep();
		return fail(400, { ...end, error: `${error}${askTheStepsFailure(why)}` });
	};
	/**
	 * ⭐⭐ Package L17b3 — design D91 (the lead's ruling 10 on Stage 0) — A FIRST TURN CARRYING A RE-RUN'S FINDINGS ON A REOPENED FILE (RD8's, D71's): the
	 * reviewed try found in the file by its turn's text, and where Pi does not replay its answer — or which try it was cannot be shown — the reviewed work
	 * sent again, read back from the record; `{ ok: true }` with nothing to send where the file holds it, or the turn carries no findings.
	 */
	const reopenedResend = async (): Promise<{ readonly ok: true; readonly resend?: ResendWork } | { readonly ok: false; readonly why: string }> => {
		const place = u.sessionPlace;
		if (!u.carriedFindings?.length || place.kind !== 'DURABLE' || place.opening.kind !== 'REOPEN') return { ok: true };
		const reviewed = reviewedWorkOf(pwuId);
		if (reviewed === undefined) return { ok: true };
		const turnText = await reviewedTurnTextOf(reviewed.exchangeId);
		let held: 'HELD' | 'NOT_HELD' | 'NOT_SHOWN' = 'NOT_SHOWN';
		try {
			if (turnText !== undefined) held = reviewedTryHeld(place.opening.file, turnText);
		} catch {
			// ⭑ A file that cannot be read now cannot show the reviewed try: the work is sent again.
		}
		if (held === 'HELD') return { ok: true };
		return workToSendAgain(reviewed.artifactId, reviewed.exchangeId, 'that the re-run carries findings about', place.opening.held.returnedAnswer);
	};
	try {
		// ⭐⭐ Package L17b3 — design D91 — a first turn carrying a re-run's findings on a reopened file whose reviewed answer Pi does not replay sends it.
		const reopened = await reopenedResend();
		if (!reopened.ok) return await stepRefusedAndFailed(reopened.why);
		resend = reopened.resend;
		for (let attempt = 1; ; attempt++) {
			currentTry = attempt;
			// ⭐ D9 — the boundary this try begins after: the step's sequence begins at none (its session, and so its one observer,
			// is the step's own), and each later try begins after every number the step's one sequence has given so far.
			tryStarts.push(attempt === 1 ? 0 : sequenceCount(producer.processRuns()));
			// ⛔ ONE READ PER TRY, HELD IN ONE VALUE. Reading the status and the grant through two calls
			// would reinstate, at the call site, the very split `currentBinding` exists to close.
			const onThisTry = binding ? currentBinding(bindingId) : undefined;
			const tryOutcome = await runModelInvocationStep({
				// ⭐⭐ `JAN-ASSERTED` `R30` — ONE PARSE REPLACES FIVE HAND-WRITTEN ASSERTIONS.
				//
				// ⛔ THIS LITERAL USED TO READ `String((pwu?.title ?? '') as string)` and four more like
				// it. Every field was ASSERTED into the shape this call wanted, so `check-types` had
				// nothing to check and two of them contradicted the contract outright.
				//
				// ⭑ `resolveInvocationSubject` refuses on ABSENCE **and on SHAPE**, the way
				// `resolveContextAssemblyPolicy` already does one object over. It closes the boundary by
				// CONSTRUCTION rather than by enumeration: a twelfth field added later is checked for
				// free, and a field the schema has never heard of becomes an error instead of `undefined`.
				//
				// ⚠ `purpose` COMES FROM THE **TYPE**, not the work unit, so it is supplied from the
				// parsed type facts rather than folded into the subject resolver — two objects, two
				// parses, neither one speaking for the other.
				subject: {
					...resolveInvocationSubject(
						(id) => getObjectOfType(getEngine(), 'PROFESSIONAL_WORK_UNIT', id),
						pwuId
					),
					...(typeFacts.purpose ? { purpose: typeFacts.purpose } : {})
					// ⭐⭐ `JAN-ASSERTED` — TWO CASTS USED TO SIT HERE, AND THEY ARE `REG-F-411` IN FULL:
					//
					//     expectedOutputs:   (pwu?.expectedOutputs   as string[] | undefined) ?? [],
					//     inputRequirements: (pwu?.inputRequirements as string[] | undefined) ?? []
					//
					// ⛔ THE CONTRACT SAYS OBJECTS. `objects.ts:556`/`:555` declare both as
					// `z.array(z.record(z.string(), z.unknown()))`, so `.join(', ')` downstream rendered
					// `[object Object]` into every executing model's instruction — and into every
					// reviewer's, which judges `RR-07-no-contradiction` against it. `check-types` could
					// not see it because **the cast existed precisely to stop it**.
					//
					// ⭑ AND `?? []` WAS THE SECOND DEFECT, QUIETER THAN THE FIRST. It turned ABSENT into
					// PRESENT-BUT-EMPTY, which defeated `JAN-PROMPT`'s ratified default #2 (2026-09-04,
					// `REG-D-058`) — *"A missing declared placeholder at render time is a REFUSAL, not a
					// disclosed gap."* The guard is live in `prompt-render.ts` and pinned green by
					// `execution-invocation.test.ts`; four characters here made it unreachable at the only
					// production call site.
					//
					// ⭐ NOTHING REPLACES THEM, BY RULING (`R29`). No form anywhere lets a professional
					// author `expectedOutputs`; every production site mints `{outputId: 'out_<ulid>',
					// kind: 'DOCUMENT'}`, so the best possible rendering is an internal id and a constant
					// the surface invented. The professional's own statement of the required output
					// already reaches the instruction through `PromptTemplate.outputContract`.
				},
				subjectSemanticVersion: Number((pwu?.semanticVersion ?? 1) as number),
				pwuTypeId,
				template,
				// ⭐⭐ Package L7 — D61 — the Undertaking's statement, which the instruction states before its output contract.
				undertaking,
				// ⭐⭐ Package L15 — D69 — the units whose accepted work the instruction names, last, after its output contract.
				acceptedWork: u.acceptedWork,
				// ⭐⭐ Package L16 — D70 — and the criteria its declared reviews will judge it by, between the contract and D69's section.
				reviewCriteria: u.reviewCriteria,
				store: getArtifactStore(),
				tenantPrefix: EXECUTION_TENANT_PREFIX,
				dispatchExchange: (payload, aggregateId) =>
					dispatch('RecordModelExchange', 'MODEL_EXCHANGE', aggregateId, payload),
				newId: mintUiId,
				now: hostNow,
				// ⭐⭐ `JAN-NOANS` — THE EXECUTOR'S OWN CONFIGURATION, AND THIS LINE READ THE REVIEWER'S.
				//
				// ⛔ IT SAID `resolveJudgeModel() ?? 'unresolved'` WITH `providerId: 'agy'` — the ASSURANCE
				// model and the ASSURANCE tool, handed to an EXECUTION step. That is `REG-F-356`'s defect,
				// which `TS-04`/`LE-01` fixed on the paths two comments below (*"This read
				// `resolveJudgeModel()` — it labelled the PRODUCING model with the REVIEWING model's id"*)
				// — and this arm was left behind.
				//
				// ⚠ IT SURVIVED BECAUSE NOTHING REACHED IT. These values are the HOST_CONFIGURED FALLBACK,
				// used only when the tool reports no identity of its own~~: the success path always overrides
				// them with `produced.producer`. So the only readers were the `catch` arm and — now —
				// `JAN-NOANS`'s no-answer arm~~ — ⭐ `JAN-SELRES` D4, CORRECTED: which for the agy executor, whose
				// answer is a bare string, is EVERY call, the successful ones included; only Pi's success path
				// overrides them with `produced.producer`. The defect became visible on the first live run that
				// took the fallback: an EXECUTION exchange whose `resolvedModel` read `gemini-3.1-pro-high`.
				//
				// ⭑ MEASURED, NOT REASONED. `checkIndependence('DIFFERENT_MODEL', …)` reads this field, so a
				// failed execution call was recorded as having been produced by the reviewer.
				//
				// ⭐ `JAN-SELRES` RS-1 (D4) — AND THEY COME FROM THE SELECTION THAT OPENED THE EXECUTOR, no longer
				// from a second read of the environment per try (`resolveExecutorModel()`,
				// `resolveExecutorToolId()`). With the agy executor running the JUDGE model, that read named a
				// model that never ran (`REG-F-458`); now the model agy is asked to run IS the model recorded, and
				// the stand-in records no configured model, because none produced its answer.
				modelId: fallbackIdentity.modelId,
				// ⭑ THE TOOL, GRADED HOST_CONFIGURED, WHICH IS WHAT IT HONESTLY IS. The provider proper is
				// embedded in the model label (`openai-codex/gpt-6-astra`) and only the tool can resolve it —
				// so when the tool told us nothing, the tool id is the strongest true thing available.
				providerId: fallbackIdentity.providerId,
				session: producer,
				priorFindings,
				// ⭐ P7-6R RD8 — a person's re-run of the work carries the refused review's subject findings on its FIRST turn,
				// after the instruction, into this fresh session; later tries are repairs on the now-held session.
				...(attempt === 1 && u.carriedFindings?.length ? { carriedFindings: u.carriedFindings } : {}),
				// ⭐⭐ Package L17b1 — D85 — what the session holds, said and declared on the step's first turn alone; D77 — the feedback after it.
				sessionHolds: attempt === 1 ? sessionHolds : { kind: 'NOTHING' },
				...(attempt === 1 && u.feedback ? { feedback: u.feedback } : {}),
				// ⭐ The independent review's defect 1 — and on every later try, what the session held when the step began and the feedback its first turn
				// carried: a session that keeps its history still holds both, so the try declares them (`stillHeld`), never says them.
				...(attempt > 1 ? { stillHeld: { holds: sessionHolds, ...(u.feedback ? { feedback: u.feedback } : {}) } } : {}),
				// ⭐⭐ Package L17b3 — design D89 — a replacement's record: its sentence on the first turn, its tool and what it holds on every turn.
				...(reach.line.length === 0 ? {} : { earlierAttempt: reachOnTry(attempt) }),
				// ⭐⭐ Package L17b3 — design D91 — the work this turn sends again, where its session does not hold the reviewed answer.
				...(resend === undefined ? {} : { resend }),
				// ⭑ THE RESOLVED POLICY, not an id — obeying it is the STEP's job because that is where the
				// assembly happens; resolving it is the caller's because that is what needs the store.
				contextPolicy: governing.policy,
				// ⭑ `PWU_TYPE.contextSpecification` — ratified, and read by NOTHING until CP-04b.
				...(pwuType?.contextSpecification
					? { contextSpecification: pwuType.contextSpecification as ContextSpecification }
					: {}),
				// ⭑ EG-03 — the binding's CURRENT status AND grant, read from the store on EVERY try.
				// ⛔ `B-1`: BOTH, from ONE read. Revocation between tries changes the STATUS and leaves the
				// GRANT untouched — `RevokeRuntimeCapability` does not clear it — so a caller passing the
				// grant alone passed a value that could not change and called it a check.
				binding:
					binding && onThisTry
						? {
								kind: 'BOUND',
								binding,
								granted: onThisTry.capabilities,
								authorizationStatus: onThisTry.status
							}
						: { kind: 'NONE' }
			});

			if (!tryOutcome.ran) {
				// ⛔ THE STEP FAILS, AND SAYS WHY. The work unit does not advance as though the work were done —
				// which is the whole difference between a demo and a record.
				// ⭐⭐ Package L17b3 — design D90 (the lead's ruling 13) — ~~`runSteps([['FailExecutionStep', …]])` before the end, its outcome unread~~: asked after the
				// step's end, its recording's failure said beside the refusal, never in its place.
				return await stepRefusedAndFailed(`The model invocation did not run: ${tryOutcome.refusedBecause}`, tryOutcome.refusedBecause);
			}
			outcome = tryOutcome;

			// ⭑⭑ THE ARTIFACT IS RECORDED ON ITS OWN, AND THE EVIDENCE TAUGHT ME THAT. My first version put
			// `RecordArtifact` and `CompleteExecutionStep` in ONE atomic batch. The floor refused the completion —
			// correctly — and took the artifact down with it, so a model call that DID happen and DID produce a
			// work product left no work product behind. ⚠ The model's output is a FACT about the world; whether
			// the step may COMPLETE is a judgement about that fact. Rolling the fact back because the judgement
			// went against it is the erasure `PER-9` exists to prevent.
			artifactId = mintUiId('art');
			const recorded = runSteps([
				[
					'RecordArtifact',
					'ARTIFACT',
					artifactId,
					{
						artifactId,
						artifactType: 'work-product',
						mediaType: 'text/plain',
						storageProvider: 'jpwb:content-plane',
						storageKey: tryOutcome.storageKey,
						contentHash: tryOutcome.contentHash,
						byteSize: tryOutcome.byteSize,
						producingPwuId: pwuId,
						// ⭐ P7-6R RD6 — the attempt that made it. `messages.ts` has carried the field since it was generated;
						// nothing set it until a re-review needed to know which attempt produced what it re-reviews.
						producingExecutionAttemptId: attemptKey,
						// ⚠ NOT NARROWED. These four columns have no ratified vocabulary (`REG-Q-056`, OPEN) and
						// `handlers/artifact.test.ts:123-136` is a green test that exists to catch anyone inventing
						// one. Free strings here are the honest shape, not laziness.
						securityClassification: 'unclassified',
						retentionClass: 'retained-by-participation',
						status: 'recorded'
					}
				]
			]);
			if (recorded)
				// ⭐ Package L17b3 (D90) — ~~`stepRefused(…)`~~: the step's failure recorded with its reason, after its end.
				return await stepRefusedAndFailed(`Recording the work product failed: ${recorded}`);

			// ── ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — design D77 (the lead's ruling, option D) — THE TACTIC RECORD, TAKEN BEFORE THIS TRY'S VIEW ───────
			// Where the step was asked to write one and has written it since it began: read, recorded, and overwritten with a notice
			// (`takeTacticRecord`), before the view below is taken, so neither the floor nor a declared review is shown it; the view leaves out
			// `.jpwb/tactic/` besides. ⭑ A record that is not one is a finding, never a refusal: the step goes on. ⭐ The lead's ruling (g) on the review's
			// fourth re-check — THE TRY'S OWN TAKE CANNOT THROW: a take that throws — its record's store failing, as the view's below would — is the take's
			// failure, said among the notes, and the try goes on to its view, so a content store that fails is met where package N meets it: the step FAILED
			// with the view's own reason, the take's failure among its notes. The take, not on the record, is taken again at the step's end, as a refused one is.
			if (u.tactic !== undefined && !tacticTaken) {
				try {
					const took = await takeTacticRecord(stageRecordDepsOf(), {
						workspace: sandbox.workspace,
						path: u.tactic.path,
						unitId: pwuId,
						undertakingId: String((pwu?.undertakingId ?? '') as string),
						roundId: u.tactic.roundId,
						attemptKey,
						producerModelId: tryOutcome.producer.modelId,
						atStart: tacticAtStart,
						stepEnded: false
					});
					// ⭐ The independent review's defect 7 — A TAKE IS TAKEN ONLY WHERE IT IS ON THE RECORD: one the store refused is tried again at the
					// step's end; what went wrong with it, or the finding it recorded, is said on the page.
					if (took?.recorded === true) tacticTaken = true;
					if (took?.failure !== undefined) tacticNotes.push(took.failure);
					else if (took?.why !== undefined) tacticNotes.push(took.why);
				} catch (e) {
					// ⭐ The lead's ruling (g) — the take's failure, said among the notes; the try goes on to its view.
					tacticNotes.push(`its take after try ${attempt} failed: ${describedThrow(e)}`);
				}
			}

			// ── ⭐⭐ Package N — D9, D10 — THIS TRY'S FINISHED WORK AND ITS PLACE IN THE STEP'S SEQUENCE ──────────────────────
			//
			// The host reads the workspace through its port after the try (`takeManifest`): the files the unit changed since its
			// step began — added, changed, removed — with their text as the host reads it, beside the step's writes and runs to
			// date, try by try, from the step's ONE observation. ⭑ RECORDED on the content plane (`recordDeliverableView`) and
			// pointed at from this try's command evidence ⭐ package N's check, finding 2: and, for the try a completion admits, from
			// that completion (`structuredResult.deliverableView`), so a re-review and a sign-off read the view this try was shown
			// from the record, never from memory (RD7). ⚠ A try that ran no command and was REFUSED leaves no pointer on any
			// record: its re-review is shown the answer alone (`rebuildForReview`). `REG-F-522`'s governed manifest (its
			// candidate 1) remains OWED.
			const observation = producer.processRuns();
			const hostSequence = hostSequenceOf(observation, tryStarts);
			// ⭐⭐ Package N's check, finding 6 — A WORKSPACE THE HOST CANNOT READ, OR A VIEW IT CANNOT RECORD, FAILS THE STEP WITH ITS
			// REASON, as the baseline's does above. ⛔ Neither was caught: the port's `list()` is the one method that still throws (a
			// file removed between the walk and its stat, `filesystem-workspace.ts`), so the action escaped as a 500 with its work
			// product recorded, its step left RUNNING and no failure recorded. ⭑ No review is asked of a try whose finished work the
			// host could not read: it would be judged without the deliverable its review exists to be shown.
			let manifestAfter: Awaited<ReturnType<typeof takeManifest>>;
			try {
				manifestAfter = await takeManifest(sandbox.workspace);
			} catch (e) {
				failureAsked = true;
				return failTheStepBeforeItsReview(
					planId,
					stepId,
					`the host could not read the unit's workspace after try ${attempt}: ${describedThrow(e)}`,
					await endTheStep()
				);
			}
			const deliverable = {
				afterTry: attempt,
				// ⭐⭐ Package X — D31 — D22's list, and on a work re-run, beside each file, what THIS step did to it, by hash, against
				// the manifest the step took at its own start (`stepStart`). ⛔ A first step hands none, so its files carry no mark.
				files: deliverableFiles(baseline, manifestAfter, stepStart),
				sequence: hostSequence,
				// ⭐⭐ Package O-2 — D28 (`REG-D-137`; `REG-F-583`) — A WORK RE-RUN'S VIEW SAYS SO: its files are counted from the baseline
				// another step took — the unit's first — while its sequence is this step's alone, and its review is told both. ⛔ No key
				// at all on the unit's first step, so that step's view, and every prompt made from it, reads as before.
				...(baseline.takenBy === stepId ? {} : { workRerun: true as const })
			};
			let deliverableView: DeliverableViewRef;
			try {
				deliverableView = await recordDeliverableView(getArtifactStore(), EXECUTION_TENANT_PREFIX, {
					attemptKey,
					try: attempt,
					deliverable
				});
			} catch (e) {
				failureAsked = true;
				return failTheStepBeforeItsReview(
					planId,
					stepId,
					`the host could not record the files the unit changed after try ${attempt}: ${describedThrow(e)}`,
					await endTheStep()
				);
			}
			// ⭐ Package N's check, finding 2 — the view of the try the loop last made, which the completion below admits.
			admittedView = deliverableView;

			// ── ⭑⭑ THE FLOOR RUNS OVER THE WORK PRODUCT, SO IT CAN BE SATISFIED AND NOT ONLY REFUSE ────────
			//
			// `REG-F-352` left this step able to run, produce a work product, and never complete: the floor
			// refused it correctly and nothing could satisfy it. This is the run that can.
			//
			// ⭑ THE SUBJECT IS THE ARTIFACT, because that is what `floorGateBlock` looks for. And the criteria
			// come from the SAME policy object the authoring review reads — restating the rubric here is how
			// four descriptions of one criterion came to disagree.
			// ⭐ Package N — D10 — AND IT IS SHOWN THE FINISHED WORK: the answer, the files the unit changed and the step's writes
			// and runs, judged against the obligation as the files now stand (`workProductReviewInput`).
			review = await runWorkProductFloor(
				{
					artifactId,
					artifact: (getObject(getEngine(), artifactId) ?? {}) as Record<string, unknown>,
					// The exchange the call just recorded — resolved by the id the outcome now carries, rather
					// than searched for. `verifyExchangeContent` re-hashes its refs to decide `traceComplete`.
					exchange: (getObject(getEngine(), tryOutcome.exchangeId) ?? {}) as never,
					answer: tryOutcome.answer,
					producingPrompt: tryOutcome.prompt,
					// ⭑⭑ THE PRODUCER IS THE MODEL THAT ANSWERED, NOT THE JUDGE. This read
					// `resolveJudgeModel()` — it labelled the PRODUCING model with the REVIEWING model's id, so
					// `checkIndependence('DIFFERENT_MODEL', …)` compared a string with itself and could only
					// refuse. The outcome now carries who actually produced the work product.
					producerModelId: tryOutcome.producer.modelId,
					producerProviderId: tryOutcome.producer.providerId,
					// ⭑ THE PRODUCER'S OWN ACCOUNT, forwarded to the reviewer. Undefined when the model did not
					// declare one — a recorded shortfall, never a synthesized summary.
					...(tryOutcome.rationale ? { rationale: tryOutcome.rationale } : {}),
					// ⛔ OFF BY DEFAULT. The sponsor's model puts the loop's state on the PRODUCER — *"the
					// component responsible for tracking or remembering how it responded to the various
					// feedback"* — and the paper's deployed pipeline does the same: the judge's reason is
					// appended to the GENERATOR's prompt and the judge re-scores each draft cold. Supplied
					// here only when a deployment has explicitly chosen otherwise.
					...(reviewSeesPriorFindings() && priorFindings.length
						? { priorGaps: priorFindings.map((f) => `${f.code}: ${f.statement}`) }
						: {}),
					deliverable
				},
				uiSession(),
				{
					artifacts: getArtifactStore(),
					now: hostNow,
					newId: mintUiId,
					criteria: reasoningReviewCriteria(uiSession())
				}
			);

			// ── ⭐⭐ JAN-EXEC PHASE 5 — THE EVIDENCE JOIN: every command the host ran becomes a governed object ──
			//
			// ⛔ UNTIL THIS BLOCK, `proposedEvidenceIds` WAS THE LITERAL `[]` ON EVERY PATH IN THIS FILE, and the
			// exit code of a model-run test suite existed NOWHERE after the turn ended — `ProcessRunOutcome.
			// retention` had no production consumer and the tool-call observer drops everything but a name and an
			// outcome. So a step could run a test suite and complete with no governed trace that it had.
			//
			// ⭐ `R18`: EVERY COMPLETED RUN, TYPED `OBSERVATION`. This host cannot tell `npm test` from `ls` —
			// `run_command` is one tool name for every command and the argv was chosen by an untrusted party — so
			// it records what it CAN say. ⛔ Including runs `R17` will BLOCK: minting only the ones that would
			// pass would let a step complete as though a killed command never happened.
			//
			// ⚠ THE JOIN RUNS EVEN WHEN THE WORK-PRODUCT FLOOR REFUSED, and that is deliberate. A command that
			// ran is a FACT about the world; whether the step may COMPLETE is a judgement about that fact. It is
			// the same argument `PER-9` makes for not rolling the artifact back when the floor refuses it.
			// ⭐⭐ Package N — D9 — ~~after the loop, over every run of every try~~: INSIDE THE TRY, over THIS try's runs alone
			// (`runsOfTry`), against THIS try's exchange, prompt, account and last-turn observation — so a run of try 1 is never
			// judged against try 2's account (`REG-F-485`) — each review shown the run's place in the step's sequence (D12).
			const join = await joinProcessEvidence(
				{
					runs: runsOfTry(observation, tryStarts.at(-1)!),
					// ⭑ THE PRODUCING MODEL'S EXCHANGE (`R15`). A child process has no exchange; what
					// `traceComplete` verifies is the record of the turn in which the model DECIDED to run this.
					exchange: (getObject(getEngine(), tryOutcome.exchangeId) ?? {}) as never,
					producingPrompt: tryOutcome.prompt,
					producerModelId: tryOutcome.producer.modelId,
					producerProviderId: tryOutcome.producer.providerId,
					// ⭐ `R15`'s INDEPENDENT HALF — the adapter's own observation, not the model's word (§22.1): THIS try's turn.
					observedToolCalls: governedToolCallReport(producer.lastTurnObservation()),
					...(tryOutcome.rationale ? { rationale: tryOutcome.rationale } : {}),
					scope: `commands run by the executing model for work unit ${pwuId}`,
					tenantPrefix: EXECUTION_TENANT_PREFIX,
					// ⭐ P7-6R RD6 — and each command's evidence names the same attempt, in its content reference.
					producingExecutionAttemptId: attemptKey,
					// ⭐ Package N — D9, D10, D12 — and the try, the step's sequence to date, and where this try's view is recorded.
					producingTry: attempt,
					hostSequence,
					deliverableView
				},
				uiSession(),
				{
					artifacts: getArtifactStore(),
					now: hostNow,
					newId: mintUiId,
					criteria: reasoningReviewCriteria(uiSession()),
					// ⚠ ONE COMMAND PER CALL, THROUGH THE SAME `runSteps` THE REST OF THIS ACTION USES, so a
					// refusal anywhere rolls the whole action back (`SPEC-001-INV-14`). A module reaching for the
					// engine directly would commit evidence this path's own failure arm could not undo.
					propose: (evidenceId, payload) =>
						runSteps([['ProposeEvidence', 'EVIDENCE', evidenceId, payload]]),
					getObject: (id) => getObject(getEngine(), id) as Record<string, unknown> | undefined
				}
			);
			if (join.refusedBecause)
				// ⭐ Package L17b3 (D90) — ~~`stepRefused(…)`~~: the step's failure recorded with its reason, after its end.
				return await stepRefusedAndFailed(`The model ran ${observation.observedCount} command(s) and one could not be recorded as evidence: ${join.refusedBecause}`);
			joined = join.joined;
			const refusedRuns = joined.filter((j) => !j.satisfied);
			if (review.satisfied && refusedRuns.length === 0) break;

			// ⭑ THE OPEN-FINDING COUNT IS THE REMEDIATION'S OWN, not a severity cut I invented here. That set
			// is already filtered to valid SUBJECT findings, never operational failures.
			// ⭐ Package N — D9 — the work product's AND this try's refused commands', each command's named by its command and
			// its act in the step's sequence, so the producer knows which result a finding is about.
			const findings = [
				...(review.satisfied ? [] : review.remediation.findings.map((f) => ({ code: f.code, statement: f.statement }))),
				...refusedRuns.flatMap((j) =>
					j.findings.map((f) => ({
						code: f.code,
						statement: `On the command ${commandLine(j.run.argv)} (act ${j.run.ordinal}): ${f.statement}`
					}))
				)
			];
			openPerTry.push(findings.length);
			const trend = classifyTrend(openPerTry);
			const gate = mayRetry(attempt, trend);

			// ⛔ `autoRefine` IS THE GUARD THAT DECIDES WHETHER THERE IS ANYTHING TO SEND BACK AT ALL. An
			// INCONCLUSIVE review — *the reviewer could not tell* — sets it false, because feeding that back
			// as though it were a critique would MANUFACTURE WORK FROM SILENCE (`REG-D-059`, `ASR-11` limb 1).
			// ⭐⭐ Package L13 — D68 (`REG-D-157`): save one the floor holds INCONCLUSIVE for a failed declared check, which named a
			// problem: it sets it TRUE, and its failed checks go back, as a REJECTED review's findings do.
			// ⭐ Package N — D9 — FOR EVERY REFUSED REVIEW OF THE TRY, the work product's first: one that may not be answered by
			// the producer (a review that did not conclude, an escalation) ends the loop, so a retry never steps past it — the
			// person's choice follows (RD3), as it always did for the work product's.
			const unanswerable = [
				...(review.satisfied ? [] : [review.remediation]),
				...refusedRuns.map((j) => ({ autoRefine: j.autoRefine, action: j.remediationAction }))
			].find((r) => !r.autoRefine);
			if (unanswerable || !gate.retry) {
				if (unanswerable) {
					loopEnded = `The review did not produce findings that may be sent back to the producer (${unanswerable.action}).`;
				} else {
					const tries = attempt === 1 ? 'try' : 'tries';
					loopEnded = `${gate.reason} Trend after ${attempt} ${tries}: ${trend}.`;
				}
				break;
			}
			// ⭐⭐ `JAN-EXEC` Phase 7, package L17b3 — design D91 (`REG-F-649`) — WHETHER THE NEXT TRY'S SESSION HOLDS THE ANSWER ITS FINDINGS ARE ABOUT: every
			// message the answer was gathered from of a kind Pi replays (D85's predicate), read from the stops the adapter gave at each message's end. A
			// session that keeps no history holds none; where the adapter gave no stops it cannot be shown — and in both the work is sent again, read back
			// from the record, the step failed with its reason where it cannot be (D90). ⭐ The lead's ruling 2 (§16; the independent review's L17C-02) — and
			// where the adapter gave an EMPTY list of stops, which shows no message the answer was gathered from.
			const reviewedHeld =
				producer.retainsHistory &&
				outcome.gatheredFrom !== undefined &&
				outcome.gatheredFrom.length > 0 &&
				outcome.gatheredFrom.every((s) => s.stopReason !== 'error' && s.stopReason !== 'aborted');
			if (reviewedHeld) resend = undefined;
			else {
				const sent = await workToSendAgain(artifactId, outcome.exchangeId, `after try ${attempt}`, producer.retainsHistory && heldAnEarlierAnswer);
				if (!sent.ok) return await stepRefusedAndFailed(sent.why);
				resend = sent.resend;
			}
			if (reviewedHeld) heldAnEarlierAnswer = true;
			priorFindings = findings;
		}
	} catch (e) {
		// ⭐ The review's second re-check (D), and the lead's ruling (c) on the third — an exception escaping a try runs the step's end before it goes on (or
		// is given the end's result, where it already ran), and goes on as the same value, the end's notes named on it where its message can be written.
		const end = await endTheStep();
		// ⭐⭐ Package L17b3 — design D90 (`REG-F-650`) — the exception's failure asked for after the step's end and before it goes on, once: a step whose
		// failure was already asked for on its way out is not failed again; a recording refused, or that throws, named on the exception.
		if (!failureAsked) nameTheFailureOn(e, askTheStepsFailure(describedThrow(e)));
		nameTheStepsEndOn(e, end);
		throw e;
	} finally {
		// ⚠ RELEASED WHEN THE UNIT STOPS BEING WORKED ON — satisfied, escalated, or out of tries — and in
		// a `finally` so a refusal mid-loop cannot strand a live session. ⭐ The lead's rulings (b) and (i) on the review's third and fourth re-checks — the
		// backstop, best-effort, where the producer is still open: on the ordinary way out — no refusal in a try — it is this `finally` that closes the
		// producer, first, just before the step's end; on every other way out the end has closed it already, and this does nothing. Removing it would be
		// equivalent, because the end closes the producer at its start; it stays as the backstop the lead ruled. Its failure is said among the end's notes,
		// never in the step's outcome's place.
		closeTheProducer();
	}
	// ⭐⭐ Package L17b1 — D77 — a tactic record asked for and not written while the step ran is a finding, recorded at the step's end; the step goes on —
	// the step's end (`endTheStep`), here on the way the step ends with no refusal in its tries.
	const stepEndNotes = await endTheStep();

	// ── ⛔ AND NOW THE FLOOR DECIDES, WHICH IS THE WHOLE POINT ─────────────────────────────────────
	//
	// `floor-gate.ts:30` — `AI_STEP_TYPES = new Set(['MODEL_INVOCATION'])` — makes this step AI-produced
	// BY CONSTRUCTION, and the recorded provenance names an AGENT, so signal 0 fires too. Completing it
	// therefore requires the three floor policies SATISFIED against the produced artifact.
	//
	// ⭑ THIS GATE HAS NEVER FIRED IN THIS DEMO, because nothing was ever AI-executed: the existing
	// lifecycle step is a TRANSFORMATION a human drove, and its own comment says so. The first genuine
	// model-executed work unit is the first thing to meet it.
	//
	// ⛔ NOTHING HERE WEAKENS IT. A refusal is reported with its reason and the step stays RUNNING; the
	// exchange and the work product are already recorded, so what happened is on the record and what is
	// owed is legible. Making the demo pass by relaxing the gate would defeat the system's central claim.
	const completed = runSteps([
		[
			'CompleteExecutionStep',
			'EXECUTION_PLAN',
			planId,
			{
				executionStepId: stepId,
				executionAttemptId: attemptId,
				resultStatus: 'SUCCEEDED',
				// ⭑ AN ACTUAL OUTPUT, WHERE THE DEMO HAS ONLY EVER RECORDED `noOutputResult`.
				outputArtifactIds: [artifactId],
				// ⭐⭐ PHASE 5 — AND NOW EVERY COMMAND THE MODEL RAN, EACH WITH ITS OWN FLOOR ALREADY
				// RECORDED. `completeExecutionStep` unions this with `outputArtifactIds` and loops the floor
				// gate over EVERY member at its own store-derived version — so naming an id whose floor is
				// missing does not weaken the gate, it REFUSES the completion. That is why the join runs first.
				// ⭐ Package N — D9 — the ADMITTED try's command evidence, beside its work product: earlier tries' evidence and
				// their assessments stay on the record, named by no completion.
				proposedEvidenceIds: joined.map((j) => j.evidenceId),
				detectedAssumptionIds: [],
				// ⭐⭐ Package N's check, finding 2 (design D11: "the unit's changed files and sequence recorded at its completion") —
				// THE COMPLETION POINTS AT THE ADMITTED TRY'S VIEW, so its sign-off reads what that try's reviews were shown whether
				// or not the try ran a command. ⛔ `{}`: only a try's command evidence pointed at it, and a write-only try's
				// declared reviews were told the host held no record of its files. ⭑ The host's pointer, never the model's content:
				// the completion names its work product, so the floor's zero-subject rule (`unassessableAiContentBlock`) is not
				// what admits it, and the plans Begin & Execute and a re-run build hold no transition, so no branch condition reads it.
				structuredResult: admittedView ? { deliverableView: admittedView } : {},
				// ⛔ THE MODEL IS THE EXECUTOR. The TRANSFORMATION path below records the human who
				// clicked, correctly — a human drove it. Recording a human here would be a fiction, and
				// the assurance floor is entitled to know which it was.
				executionProvenance: {
					// ⭑ THE MODEL THAT ACTUALLY ANSWERED. This read `resolveJudgeModel()` — the REVIEWER's
					// model — so the execution provenance credited the judge with doing the work. The same
					// fiction `JAN-TOOLSUITE` removed from the floor, surviving one layer over because
					// nothing read this field back.
					executedBy: modelExecutedBy(outcome.producer.modelId)
				}
			}
		],
		chg(pwuId, 'EXECUTING', 'EXECUTING', 'SUCCEEDED', 'UNASSESSED', 'PRESERVED', [planId])
	]);
	if (completed) {
		// ⭐ P7-6R R-1b (RD2) — the refused completion leaves the step and the unit WAITING for a person (`waitForAPerson`).
		const waited = waitForAPerson(
			pwuId,
			planId,
			stepId,
			[
				...(review.satisfied
					? []
					: [
							{
								subjectId: artifactId,
								unsatisfied: review.dispositions.filter((d) => d.disposition !== 'SATISFIED')
							}
						]),
				...joined
					.filter((j) => !j.satisfied)
					.map((j) => ({ subjectId: j.evidenceId, unsatisfied: j.unsatisfiedPolicies }))
			],
			completed
		);
		// Why the loop stopped (`loopEnded`), as both arms below append it: `''` where it recorded no reason.
		const loopEndedNote = loopEnded ? ` — ${loopEnded}` : '';
		return fail(400, {
			...stepEndNotes,
			error: (review.satisfied
				? // ⭐ `JAN-ESCREC` D3 (`REG-D-090`) — AND WHEN THE WORK PRODUCT PASSED BUT A COMMAND'S RESULT DID NOT, THE COMMAND
					// EVIDENCE'S OWN REFUSAL (`describeRefusedEvidence`), BEFORE THE ENGINE'S TEXT. The two reviews are independent
					// calls, so the work product can pass while a command's result is escalated or rejected; this arm printed only
					// the engine's text, whose fallback is `policyId=disposition` (design G5) — no observation, and beside an
					// escalation no sentence saying what it asks (the ER-1 app verifier's MAJOR 1, its probe `ER1-VP1`). ⭑ The
					// same hand-over as the arm below, so one reader splits both; with nothing refused this message is unchanged.
					// ⭐ Package N — D9 — and, a command's review now able to send the producer back, why the loop stopped.
					`The model ran, its work product is recorded, and the assurance floor is satisfied — but the step still did not complete${describeRefusedEvidence(joined) ? ` — and the command evidence did not pass its own floor: ${describeRefusedEvidence(joined)}` : '.'} ${completed}${loopEndedNote}`
				: // ⭑ THE REVIEW RAN AND DID NOT PASS. That is a JUDGEMENT about the work, not a missing
					// check, and the two must not read the same. The findings are surfaced; feeding them back
					// to the producing model is REG-D-059's ruling and needs the loop bound, which is the
					// next increment — so this one stops at surfacing and says so.
					// ⭑ AND IT SAYS WHY THE LOOP STOPPED, not merely that it did. `REG-D-059` bounds the
					// repair loop and escalates at the bound; an operator reading this needs to know
					// whether the producer ran out of tries, stalled, or made things worse.
					// ⭐ `JAN-SELRES` RS-3 (`REG-F-469`) — THE TRIES THAT RAN, NO MORE. On this arm every try was unsatisfied,
					// and each pushed its count onto `openPerTry` before the loop decided to stop, so its length IS the
					// number of tries. This read `openPerTry.length + 1`: a single review said "2 tries", and a try is a
					// billed call. `begin-execute-try-count.test.ts` holds it against the EXECUTION exchanges recorded.
					// ⭐ `JAN-ESCREC` D3 (`REG-D-090`) — AND BESIDE AN ESCALATED REVIEW'S OBSERVATIONS, WHAT THE ESCALATION ASKS
					// (`escalatedReviewNote`): routed to a human reviewer, whose review this workbench cannot record yet
					// (`REG-F-474`). Keyed on the classifier's ACTION, never on prose; the command evidence's refusal carries
					// its own (`describeRefusedEvidence`), on this arm and on the satisfied arm above.
					// `begin-execute-escalated-review.test.ts` holds both arms, and the satisfied work product beside an
					// escalated command result.
					// ⭐ `JAN-ESCREC` D3 — AND OBSERVATIONS THAT HOLD NO FINDING SAY SO, NAMING WHAT REFUSED (`noFindingNote`, keyed
					// on the codes): the recommendation alone was all this arm printed of a review left INCONCLUSIVE by an
					// unanswered criterion, and INCONCLUSIVE was named nowhere (the second fix round's re-verifier's finding [0]).
					// ⛔ Never an ESCALATED review's: the sentence after it explains that one, so the note is keyed on the action too.
					`The model ran, its work product was reviewed over ${openPerTry.length} ${openPerTry.length === 1 ? 'try' : 'tries'}, and the assurance floor is NOT satisfied: ${review.observations.map((o) => observationLine(o)).join(' | ') || completed}${noFindingNote(review.observations, review.dispositions, review.remediation.action)}${escalatedReviewNote(review.remediation.action)}${loopEndedNote}${refusedEvidenceNote(joined)}`) +
				// ⚠ A WAIT THAT COULD NOT BE RECORDED IS SAID, never swallowed: the unit is then left as K1 left it.
				(waited ? ` — and the wait for a person’s choice could not be recorded: ${waited}` : '')
		});
	}
	return { advanced: 'executed', ...stepEndNotes };
}

/**
 * ⭐ E12's re-review F3 — why a governing policy NOT re-run holds the unit under assessment beside a re-run of its declared
 * reviews: never assessed, ⭐ E12's polish — a verdict bound to another version of the unit, or a latest verdict that did not
 * conclude.
 */
function holdsTheUnit(v: OtherDeclaredVerdict): string {
	if (v.state === NEVER_ASSESSED) return `${v.policyId} was never assessed`;
	if (v.state === STALE_VERSION)
		return `${v.policyId}'s latest verdict is bound to another semantic version of this PWU than its current one`;
	return `${v.policyId}'s latest verdict did not conclude (${v.state})`;
}

/**
 * A refused re-review's message: each refused subject's observations, or the engine's refusal where none is refused, and
 * whether the wait for a person's choice could be recorded.
 */
function rerunReviewRefusedMessage(
	refused: readonly {
		readonly subjectId: string;
		readonly floor: Awaited<ReturnType<typeof runWorkProductFloor>>;
	}[],
	completed: string,
	waited: string | null
): string {
	return (
		`The review was re-run, and the assurance floor is NOT satisfied: ` +
		(refused
			.map(
				(o) =>
					`${o.subjectId}: ${o.floor.observations.map((ob) => observationLine(ob)).join(' | ') || 'no observation recorded'}` +
					noFindingNote(o.floor.observations, o.floor.dispositions, o.floor.remediation.action) +
					escalatedReviewNote(o.floor.remediation.action)
			)
			.join(' — ') || completed) +
		(waited ? ` — and the wait for a person’s choice could not be recorded: ${waited}` : '')
	);
}

/** What the sponsor's act on a work product names: that product at its version and hash, for a person's step of this Undertaking that is still to be decided. */
async function personWorkReviewRequest({ request, params, locals }: RequestEvent, kind: 'delivery' | 'supporting') {
	const act = sponsorActOf(locals);
	if (!act) return { refusal: fail(403, { error: `Only the admitted sponsor may review this ${kind} work product.` }) };
	const form = await request.formData();
	const pwuId = str(form, 'pwuId');
	if (undertakingOfPersonLeaf(pwuId) !== params.id)
		return { refusal: fail(400, { error: 'The selection does not name a person step in this Undertaking.' }) };
	const closed = personStepClosed(pwuId);
	if (closed) return { refusal: fail(409, { error: closed }) };
	return {
		form,
		...act,
		selection: {
			undertakingId: params.id,
			acceptancePwuId: pwuId,
			artifactId: str(form, 'artifactId'),
			semanticVersion: Number(str(form, 'semanticVersion')),
			contentHash: str(form, 'contentHash')
		}
	};
}

/**
 * The materials and the release candidates the sponsor chose, each a JSON list on the form: the id, the version and, of a work product, its hash.
 * Undefined where a value is no such list; each reader compares what is listed with the record, so a wrong item is found nowhere there.
 */
function chosenFrom(form: FormData) {
	const listed = (values: readonly FormDataEntryValue[]) => values.map((value) => {
		const item: unknown = JSON.parse(String(value));
		if (!Array.isArray(item)) throw new TypeError('A chosen item is a JSON list.');
		return item as [id: string, semanticVersion: number, contentHash: string];
	});
	try {
		return {
			evidence: listed(form.getAll('supportingEvidence')).map(([evidenceId, semanticVersion]): SelectedPersonEvidence => ({ evidenceId, semanticVersion })),
			supportingProducts: listed(form.getAll('supportingWorkProduct')).map(
				([artifactId, semanticVersion, contentHash]): SelectedSupportingPersonProduct => ({ artifactId, semanticVersion, contentHash })
			),
			candidates: listed(form.getAll('baselineCandidate')).map(([id, semanticVersion]): ReleaseCandidate => ({ id, semanticVersion }))
		};
	} catch {
		return undefined;
	}
}

/** What a press of the sponsor's one form on a delivery holds, read once: the delivery, the materials and the candidate chosen, and the words typed. */
async function personFormRequest(event: RequestEvent) {
	const request = await personWorkReviewRequest(event, 'delivery');
	if (request.refusal) return { refusal: request.refusal };
	const chosen = chosenFrom(request.form);
	if (!chosen)
		return { refusal: fail(400, { error: 'Choose supporting materials with their exact recorded versions and work-product hashes.' }) };
	return { ...request, chosen };
}
type PersonFormRequest = Extract<Awaited<ReturnType<typeof personFormRequest>>, { chosen: object }>;

/** The delivery the sponsor chose, read from its retained content with the chosen materials; undecided, and nothing recorded. */
const reviewExactPersonDelivery = ({ selection, chosen }: PersonFormRequest) =>
	reviewPersonDeliveryMaterials(getEngine(), getArtifactStore(), selection, chosen.evidence, chosen.supportingProducts);

/**
 * What the sponsor's form on a delivery shows of the record, all of one moment: the delivery, its materials, and at Baseline Acceptance its release candidates
 * and the confirmed one. Undefined where a material does not match, or something was recorded while they were read.
 */
async function personFormShown(request: PersonFormRequest) {
	const engine = getEngine();
	const events = engine.readAllEvents();
	const { selection, sponsor } = request;
	const materials = await reviewExactPersonDelivery(request);
	const confirmed = confirmedBaselineForDelivery(engine, sponsor.actor, selection);
	const shown = materials && {
		pwuId: selection.acceptancePwuId, ...materials,
		...(baselineAcceptanceType(engine, selection.acceptancePwuId) ? { releaseCandidates: releaseCandidatesForDelivery(engine, selection) } : {}),
		...(confirmed ? { confirmed: { id: confirmed.baselineId, semanticVersion: confirmed.baselineSemanticVersion, eventId: confirmed.eventId } } : {})
	};
	return recordUnchanged(engine, events) ? shown : undefined;
}

/**
 * The sponsor's form as the record has it after their press, with what they chose and typed in it: the answer to an act that was taken, or beside the reason
 * for one that was refused. Without the form where the step was closed meanwhile, or the delivery or a material changed, for no act on them can be taken any
 * more; nor where the record never stood still.
 */
async function personFormAnswer(event: RequestEvent, request: PersonFormRequest, refusedBecause?: string) {
	const { selection, form } = request;
	const reading = await readOfOpenStep(selection.acceptancePwuId, () => personFormShown(request), MATERIALS_CHANGED);
	if (reading.refusal) return reading.refusal;
	const answer = { personDeliveryReview: {
		...reading.found,
		typed: { decisionType: str(form, 'decisionType'), rationale: str(form, 'rationale'), residualRisks: str(form, 'residualRisks') }
	} };
	event.setHeaders({ 'cache-control': 'no-store' });
	if (refusedBecause === undefined) return answer;
	const error = refusedBecause === MATERIALS_CHANGED ? NOTHING_RECORDED : refusedBecause;
	return fail(409, { error, ...answer });
}

/**
 * One act on a release candidate of the reviewed delivery, at Baseline Acceptance: `act` takes it on the record as it was reviewed, and answers why it was
 * refused, or null.
 */
async function onReleaseCandidate(event: RequestEvent, act: (request: PersonFormRequest) => string | null) {
	const request = await personFormRequest(event);
	if (request.refusal) return request.refusal;
	if (!baselineAcceptanceType(getEngine(), request.selection.acceptancePwuId))
		return fail(409, { error: 'Release candidates are selected at Baseline Acceptance.' });
	const materials = await reviewExactPersonDelivery(request);
	return personFormAnswer(event, request, materials ? act(request) ?? undefined : MATERIALS_CHANGED);
}

/**
 * What a person's step offers the sponsor once it is opened: the deliveries, the evidence behind them and the other work. Undefined where something was
 * recorded while they were read.
 */
async function personStepOffers(undertakingId: string, pwuId: string) {
	const engine = getEngine();
	const events = engine.readAllEvents();
	const [deliveryProducts, otherSupportingWorkProducts] = await Promise.all([
		offerPersonDeliveryProducts(engine, getArtifactStore(), undertakingId, pwuId),
		offerOtherPersonWorkProducts(engine, getArtifactStore(), undertakingId, pwuId, events)
	]);
	const supportingEvidence = offerPersonSupportingEvidence(engine, undertakingId, pwuId, deliveryProducts, events);
	return recordUnchanged(engine, events) ? { deliveryProducts, supportingEvidence, otherSupportingWorkProducts } : undefined;
}

export const actions: Actions = {
	// Instantiate a PWU Instance in this Undertaking, realizing a selected PWU Type (CON-009 ownership binding).
	proposePwu: async ({ request, params }) => {
		const engine = getEngine();
		const form = await request.formData();
		const pwuTypeId = String((form.get('pwuTypeId') ?? '') as string).trim();
		const title = String((form.get('title') ?? '') as string).trim();
		if (!pwuTypeId) return fail(400, { error: 'Select a PWU Type to instantiate.' });
		const risk = parseRiskProfile((field) => form.get(field) as string | null);
		if (!risk.ok) return fail(400, { error: risk.error });
		const type = getObject(engine, pwuTypeId);
		if (!type) return fail(400, { error: 'Unknown PWU Type.' });
		const intent = resolveIntentId(engine, params.id);
		if (!intent)
			return fail(400, { error: 'This Undertaking has no originating intent to bind the PWU to.' });
		// ⭐⭐ L17b8b (D103; `REG-F-713`) — the Intent in force, or why it cannot be read.
		if ('refusedBecause' in intent) return fail(400, { error: `Proposing a unit refused: ${intent.refusedBecause}.` });
		const { intentId } = intent;
		const pwuId = mintUiId('pwu');
		const r = dispatch('ProposePwu', 'PROFESSIONAL_WORK_UNIT', pwuId, {
			pwuId,
			pwuKind: String((type.pwuKind ?? 'PWU') as string),
			title: title || String((type.name ?? 'PWU') as string),
			description: title || String((type.name ?? '') as string),
			intentId,
			undertakingId: params.id,
			isLocalExtension: false,
			pwuTypeId,
			// Shape the PWU at instantiation: DOC-002 §9.1 requires an in-scope statement, an out-of-scope status,
			// and an expected output before it can be marked READY (enforced by the readiness guard in beginExecute
			// below). Left empty, MarkPwuReady rightly rejects. `outOfScope` uses §9.1's permitted "not yet known".
			boundaries: {
				inScope: [`${title || String((type.name ?? 'PWU') as string)} for this Undertaking`],
				outOfScope: ['not yet known'],
				permittedChanges: [],
				prohibitedChanges: []
			},
			obligationIds: [],
			constraintIds: [],
			assumptionIds: [],
			expectedOutputs: [{ outputId: `out_${pwuId}`, kind: 'DOCUMENT' }],
			assurancePolicyIds: [],
			// DR-002 W-4 — the professional's declared judgement. This line held the five constants that made
			// finding F-D: MEDIUM/MEDIUM/MEDIUM/MEDIUM/LOW, written into canonical state where nothing downstream
			// could tell them from a judgement, and failing every disjunct of HIGH_ASSURANCE's risk gate.
			riskProfile: risk.profile
		});
		if (r.status !== 'ACCEPTED') return fail(400, { error: r.error?.message ?? r.status });
		return { proposed: pwuId };
	},

	// Drive a PWU through shaping + a REAL execution step to executionState=SUCCEEDED — still UNASSESSED, so amber
	// (not green). The controller may NOT declare SUCCEEDED: RPH-PWU-006 / §8.1 require an EXECUTION_PLAN whose step
	// actually succeeded. A TRANSFORMATION step completed by the operator is not AI-produced, so the §8.4 floor gate
	// admits the completion without a Reasoning Review (the reference seed demonstrates the AI-floor path).
	beginExecute: async ({ request, params, locals }) => {
		const pwuId = await pwuIdFrom(request);
		if (!pwuId) return fail(400, { error: 'Missing PWU.' });

		// ── ⭑ JAN-EXECRUN XR-03 — DOES THIS WORK UNIT'S TYPE SAY HOW ITS WORK IS ATTEMPTED? ─────────────────
		//
		// A type carrying an ACTIVE prompt template declares agent behaviour, and the step that discharges it is
		// a MODEL_INVOCATION — which is what `StepTypeSchema`'s first member has meant since it was generated,
		// and what Guide §:1137 defines a step to BE.
		//
		// ⛔ NO TEMPLATE MEANS NO SUBSTITUTION. A type without one declares no agent behaviour — true of every
		// type authored before `REG-D-058` — and the demo keeps its existing TRANSFORMATION lifecycle for those,
		// unchanged. Inventing a prompt so every work unit LOOKS executable is the defect `REG-F-351` refuses.
		// ⭐⭐ `JAN-ASSERTED` `R30` — `getObjectOfType`, NOT `getObject`, AND THE REPOSITORY SAID SO IN TERMS.
		// `queries.ts` warns on `getObject`: *"⚠ TYPE-BLIND — see `getObjectOfType` above before using this with
		// an id that arrives from outside the system."* `pwuId` arrives from the request. `getObjectOfType` was
		// already imported in this file and already used for the undertaking seven hundred lines up.
		const pwu = getObjectOfType(getEngine(), 'PROFESSIONAL_WORK_UNIT', pwuId);
		// ── ⭐⭐ `JAN-EXEC` Phase 7, package M — A UNIT WHOSE PRODUCERS ARE NOT ACCEPTED IS REFUSED BEFORE ANYTHING ELSE (`REG-D-135`
		// (2); design D2, D3) ────────────────────────────────────────────────────────────────────────────────────────────
		// ⚠ DEFENCE IN DEPTH, NOT THE AUTHORITY: the ENGINE refuses it, at `MarkPwuReady`, inside the batch below, which then
		// rolls back whole — and again at the step start, for any plan however made (`unitReadinessRefusal`, execution.ts) — so
		// a unit the page should not have offered is refused with or without this. Asked here so the
		// refusal comes before the reviewer's preflight and the executor's selection, in the engine's own words
		// (`startReadiness`, `startRefusal`): the rule the page's offer reads too. ⭑ That ORDER is what only this gives, and
		// it is pinned (`begin-execute-data-flow-order.test.ts`, both selectors refusing; P6X-M-M21).
		// ⭐ L17c-7 (D79, amended 2026-12-25) — but a person's step that was decided, abandoned or superseded says that it is closed, not what it would wait for.
		const personUndertakingId = undertakingOfPersonLeaf(pwuId);
		if (personUndertakingId === undefined || pwu?.workLifecycleState === 'PROPOSED') {
			const start = startReadiness(pwuId, (id) => readinessUnitOf(id, getObject(getEngine(), id)));
			if (!start.startable) return fail(400, { error: `Execution failed: ${startRefusal(pwuId, start)}` });
		}
		if (personUndertakingId !== undefined) {
			if (personUndertakingId !== params.id) return fail(400, { error: 'The work unit is outside this Undertaking.' });
			const closed = personStepClosed(pwuId);
			if (closed) return fail(409, { error: closed });
			if (!sponsorOf(locals)) return { personDecision: { pwuId } };
			const offers = await readOfOpenStep(pwuId, () => personStepOffers(personUndertakingId, pwuId), NEVER_AT_REST);
			return offers.refusal ?? { personDecision: { pwuId, ...offers.found } };
		}
		const planId = mintUiId('plan');
		const stepId = mintUiId('step');
		const attemptId = mintUiId('attempt');
		const pwuTypeId = String((pwu?.pwuTypeId ?? '') as string);
		const pwuType = pwuTypeId ? getObjectOfType(getEngine(), 'PWU_TYPE', pwuTypeId) : undefined;
		// ⭐ PARSED, NOT ASSERTED (`REG-F-411`). This read `pwuType?.promptTemplate as PromptTemplate | undefined`
		// — a whole strict structured object, asserted — and `prompt-render.ts` then does
		// `new Set(template.declaredPlaceholders)`. ⛔ A wrong shape there is a **TypeError, not a refusal**: the
		// surface 500s and the record says nothing about why. `resolvePwuTypeFacts` makes it a stated refusal
		// that names the type.
		const typeFacts = resolvePwuTypeFacts(
			(id) => getObjectOfType(getEngine(), 'PWU_TYPE', id),
			pwuTypeId || undefined
		);
		// ⭐ P7-6R — the template is read where it is used, in `runModelUnit`, which a re-run of the work runs too.
		// ⭑ JAN-DISCHARGE — DECLARED, NOT SNIFFED. This read `template?.status === 'ACTIVE'`, which inferred a
		// decision from an artefact: a type became model-executed because someone happened to arm a prompt. The
		// type now SAYS who does its work, and `checkDischargeCoherence` keeps the two from disagreeing — an
		// ACTIVE template on a non-MODEL type is refused at the handler, so this single read is sufficient.
		const isModelStep = pwuType?.workDischarge === 'MODEL';

		// ── ⭐ `JAN-SELREV` SR-1 (D5) — A MODEL STEP IS REFUSED BEFORE PAID WORK WHEN ITS REVIEWER CANNOT RUN ────────
		//
		// ⛔ THE WORK PRODUCT OF A MODEL STEP IS JUDGED BY THE MANDATORY REASONING REVIEW, and until this line a
		// misconfigured reviewer was discovered only when that review ran — after the batch below had started the step
		// and the executor had been opened and paid for. When the fault was devin's missing model it was worse: the
		// floor registry THREW at build, out of the loop's try/finally, leaving the step RUNNING (`REG-F-457` G3, G5).
		// ⭑ So the selector the floor registry reads is asked HERE, before anything is dispatched: a refusal returns
		// its guidance and the work unit stays as it was. The authoring route asks the same preflight (`REG-F-443`).
		// ⚠ A TRANSFORMATION STEP runs no reviewer — the operator completes it — so it is never refused here.
		// ⚠ WHAT THIS CANNOT SEE: a devin configured but unusable — not on the server's PATH, not signed in (inferred,
		// untested), or run from an untrusted directory — is found at the first review and RECORDED there, after the
		// paid work.
		if (isModelStep) {
			const reviewer = assurancePreflight({ testMode: isTestMode() });
			if (!reviewer.ready) return fail(400, { error: reviewer.guidance });
		}

		// ── ⭐ `JAN-SELRES` RS-1 (D4) — AND ITS EXECUTOR IS SELECTED HERE, ONCE, BEFORE ANYTHING IS DISPATCHED ──────────
		//
		// ⛔ THE EXECUTOR'S CONFIGURATION USED TO BE READ IN THREE PLACES, NONE OF THEM BEFORE DISPATCH: `model.ts` chose
		// the fixture on its own load-time test-mode constant, `agyPrint` read the JUDGE model at call time, and Pi's
		// opener read `JPWB_EXECUTOR_MODEL` — so an unset or unknown tool, devin (declared, unwired) and an unset model
		// were all found when the executor OPENED, after the batch below had started the step, and recorded as a
		// started-then-failed step (design §2 G3). ⭑ Now the selector is asked HERE, after the reviewer, in the mode the
		// host runs in: a refusal returns its reason and guidance and the work unit stays as it was.
		// ⭑ THE ONE SELECTION then opens the executor and names the record's fallback identity (below), so the model
		// configured, the model run and the model recorded are one read.
		// ⚠ A TRANSFORMATION STEP asks neither selector — the operator completes it.
		// ⚠ DEFINITE, NOT OPTIONAL — `outcome`'s idiom below: assigned for exactly the steps the model branch runs.
		let executor!: RunnableExecutorSelection;
		if (isModelStep) {
			const selected = selectExecutor({ testMode: isTestMode() });
			if (selected.kind === 'REFUSED') return fail(400, { error: executorRefusalMessage(selected) });
			executor = selected;
		}

		// ── ⭐⭐ `JAN-EXEC` Phase 7, package L15 — D69 (`REG-D-159`; `REG-F-634`) — THE ACCEPTED WORK THIS UNIT DEPENDS ON, WRITTEN AGAIN
		// FROM THE RECORD BEFORE ANYTHING IS DISPATCHED ─────────────────────────────────────────────────────────────────────────
		// Each dependency's file, from its accepted work product, before the batch below starts the step and so before the unit's
		// workspace baseline: the unit starts on the accepted bytes, and they are never counted as its own change. ⛔ One that cannot be
		// read, verified or written refuses the start here, naming it — before any model or reviewer call, nothing of the unit moved.
		const handOver = await handOverAcceptedWork(pwuId);
		if (!handOver.ok) return fail(400, { error: `Execution failed: ${handOver.refusedBecause}` });

		// ── ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — design D85, D77 (`REG-D-167` (4); `REG-D-166` (4)) — THE SESSION AND THE FEEDBACK, READ BEFORE ANYTHING
		// IS DISPATCHED ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
		// Where this step's executor session is kept and how it opens — a replacement's forks its predecessor's (`successorRoundOf`) — and what its
		// first turn carries after the instruction: a successor's, the narrative; the faulty unit's successor's, the round's failed criteria, the
		// stage's records and the request for its tactic record (`feedbackForSuccessor`). ⛔ A session folder that cannot be read as one refuses the
		// start here, nothing moved. ⭑ A unit that replaces none is started as before, its session aside.
		let sessionPlace: ExecutorSessionPlace = IN_MEMORY_SESSION;
		let successor: Awaited<ReturnType<typeof feedbackForSuccessor>> = undefined;
		if (isModelStep) {
			successor = await feedbackForSuccessor(getEngine(), getArtifactStore(), pwuId);
			const place = sessionPlaceFor(pwuId, executor);
			if ('refusedBecause' in place) return fail(400, { error: `Execution failed: ${place.refusedBecause}` });
			sessionPlace = place;
		}

		// ── ⭑⭑ JAN-EXECGOV EG-02 — `STA-8` STOPS BEING UNMET ────────────────────────────────────────────────
		//
		// *"Execution requires an approved plan and AUTHORIZED RUNTIME BINDINGS."* `REG-F-365` measured zero
		// production dispatches of `RequestRuntimeBinding`, so every step took `OUT_OF_SCOPE` and the binding
		// checks — live and tested — were unreachable on real work. This is the first production binding.
		//
		// ⚠ ONLY FOR A MODEL STEP. A TRANSFORMATION needs no network and gets no binding, which keeps
		// `OUT_OF_SCOPE` reachable — the kernel records that collapsing it makes every plan in the reference
		// seed permanently unstartable.
		const bindingId = mintUiId('bind');
		// ⭐⭐ Package L17b3 — design D89 (`REG-D-173` (2)) — its context policy, decided from what the page read before it dispatches.
		const binding = stepBindingFor(
			isModelStep ? 'MODEL_INVOCATION' : 'TRANSFORMATION',
			pwuType?.workDischarge as string | undefined,
			bindingId,
			stepId,
			bindingChoiceFor(pwuId, sessionPlace, successor?.feedback !== undefined)
		);
		// ⭐ The lead's §18.2 (1) — a model step's criteria read BEFORE its start batch (`reviewCriteriaBeforeTheStart`): a read that throws starts nothing.
		const criteria = isModelStep ? reviewCriteriaBeforeTheStart(pwuId) : { criteria: [] };
		if ('refusedBecause' in criteria) return fail(400, { error: `Execution failed: ${criteria.refusedBecause}` });

		const err = runSteps(beginExecuteSteps({ pwuId, planId, stepId, pwuTypeId, isModelStep, binding, bindingId }));
		if (err) return fail(400, { error: `Execution failed: ${err}` });

		// ⭐ `JAN-EXEC` P7-6R — THE MODEL'S PART RUNS IN `runModelUnit`, which a person's re-run of the work runs too (RD5,
		// RD8): one loop, one floor, one join and one refusal-to-wait path for both, never a second copy of any of them.
		if (isModelStep)
			return runModelUnit({
				pwuId,
				planId,
				stepId,
				attemptId,
				binding,
				bindingId,
				executor,
				pwu,
				pwuType,
				pwuTypeId,
				typeFacts,
				// ⭐⭐ Package L17b1 — D85 — where its session is kept and how it opens; D77 — what its first turn carries, and the tactic record it is asked for.
				sessionPlace,
				...(successor?.feedback ? { feedback: successor.feedback } : {}),
				...(successor?.tacticRecordPath && successor.round.roundId
					? { tactic: { path: successor.tacticRecordPath, roundId: successor.round.roundId } }
					: {}),
				// ⭐⭐ Package L15 — D69 — the units whose accepted work its instruction names, their files written above.
				acceptedWork: handOver.acceptedWork,
				// ⭐⭐ Package L16 — D70 — and the criteria its declared reviews will judge it by, read by the sign-off's own reader — ⭐ before the start
				// (the lead's §18.2 (1)).
				reviewCriteria: criteria.criteria
			});

		const legacy = runSteps([
			// Explicit no-output completion (RPH-EXE-006 permits it) — the demo shows the lifecycle, not artifact
			// authoring. Non-AI (TRANSFORMATION + HUMAN operator), so the floor gate admits it. executionProvenance is
			// required (§16.1); recording the human operator keeps the step non-AI.
			//
			// JAN-EXECREM WP-11: the no-output result is now ASSERTED rather than inferred from the empty id arrays.
			// The engine used to infer it, which made RPH-EXE-006 a tautology; this demo path silently depended on
			// that. Saying it out loud is the honest demo — a step that produced nothing must say so, and say why.
			[
				'CompleteExecutionStep',
				'EXECUTION_PLAN',
				planId,
				{
					executionStepId: stepId,
					executionAttemptId: attemptId,
					resultStatus: 'SUCCEEDED',
					outputArtifactIds: [],
					proposedEvidenceIds: [],
					detectedAssumptionIds: [],
					structuredResult: {},
					noOutputResult: {
						reason: 'NO_DOWNSTREAM_CONSUMABLE_RESULT',
						detail:
							'Demo lifecycle step: it demonstrates the execution axis and authors no artifact.'
					},
					// The operator who drove the demo lifecycle really did execute this step — so the record names
					// the authenticated session, not the `ui-user` literal that used to stand in for it.
					executionProvenance: { executedBy: actingActor(uiSession()) }
				}
			],
			// Earned, and cited: the plan whose step actually succeeded now backs executionState=SUCCEEDED.
			chg(pwuId, 'EXECUTING', 'EXECUTING', 'SUCCEEDED', 'UNASSESSED', 'PRESERVED', [planId])
		]);
		if (legacy) return fail(400, { error: `Execution failed: ${legacy}` });
		return { advanced: 'executed' };
	},

	// D79: reading retained delivery and committing a choice are separate sponsor actions.
	reviewPersonDelivery: async (event) => {
		const request = await personFormRequest(event);
		return request.refusal ?? personFormAnswer(event, request);
	},

	createPersonReleaseCandidate: (event) => onReleaseCandidate(event, ({ sponsor, selection, expectedEventCount }) => {
		if (releaseCandidatesForDelivery(getEngine(), selection).length > 0) return null;
		const refused = personFormRefusal(sponsor.dispatchBatch([{
			commandType: 'CreateBaseline', targetAggregateType: 'BASELINE', targetAggregateId: mintUiId('base'),
			payload: { baselineType: 'RELEASE', itemObjectIds: [selection.artifactId] }
		}], expectedEventCount));
		return refused && `The release candidate could not be created: ${refused}`;
	}),

	confirmPersonReleaseCandidate: (event) => onReleaseCandidate(event, ({ sponsor, selection, chosen, expectedEventCount }) => {
		const [candidate, ...others] = chosen.candidates;
		const confirmation = candidate && others.length === 0 && baselineConfirmationInput(getEngine(), selection, candidate);
		if (!confirmation) return 'Choose a release candidate of this delivery, at its recorded version.';
		const refused = personFormRefusal(sponsor.confirmBaselineAcceptanceCandidate(confirmation, expectedEventCount));
		return refused && `The release candidate could not be confirmed: ${refused}`;
	}),

	recordPersonDecision: async (event) => {
		const request = await personFormRequest(event);
		if (request.refusal) return request.refusal;
		const { selection, form, chosen } = request;
		const decisionType = str(form, 'decisionType');
		if (decisionType !== 'APPROVAL' && decisionType !== 'REJECTION') return personFormAnswer(event, request, 'Choose to accept or to reject.');
		const result = await submitPersonJudgment({
			delivery: selection, selectedEvidence: chosen.evidence, selectedSupportingProducts: chosen.supportingProducts,
			confirmationEventId: str(form, 'confirmationEventId'), decisionType,
			rationale: str(form, 'rationale'), residualRisks: str(form, 'residualRisks')
		}, request, getArtifactStore());
		if (!result.ok) return personFormAnswer(event, request, result.reason);
		event.setHeaders({ 'cache-control': 'no-store' });
		return { advanced: 'person-decision-recorded', recordedPersonDecision: { pwuId: selection.acceptancePwuId, decisionId: result.decisionId } };
	},

	reviewPersonSupportingWork: async (event) => {
		const request = await personWorkReviewRequest(event, 'supporting');
		if (request.refusal) return request.refusal;
		const { acceptancePwuId } = request.selection;
		const reading = await readOfOpenStep(acceptancePwuId, () => reviewOtherPersonWorkProduct(getEngine(), getArtifactStore(), request.selection),
			'The selected supporting work product is unavailable. Reopen the person step.');
		if (reading.refusal) return reading.refusal;
		event.setHeaders({ 'cache-control': 'no-store' });
		return { personSupportingWorkReview: { pwuId: acceptancePwuId, product: reading.found } };
	},

	// JAN-EXECPLAN DWP-03 — handler-backed step actions. Each dispatches ONE existing command from the EXPLICIT
	// allowlist (Start/Complete/Fail/Retry step + Cancel plan). The UI derives WHICH button to show from the
	// read-model's advanceCommands (the four command-backed transitions ONLY — never the wider stepState machine
	// topology, F-11); these actions only DISPATCH. None sets executionState — that is still the gated ChangePwuState
	// (INV-5); these move stepState / plan status, and the floor gate on complete stays authoritative.
	startStep: async ({ request }) => {
		const f = await request.formData();
		if (planHasPersonLeaf(str(f, 'planId')))
			return fail(400, { error: 'This person step starts through Record your decision.' });
		return dispatchResult('StartExecutionStep', str(f, 'planId'), { stepId: str(f, 'stepId') });
	},
	failStep: async ({ request }) => {
		const f = await request.formData();
		if (planHasPersonLeaf(str(f, 'planId'))) return fail(400, { error: PERSON_STEP_ENDS });
		return dispatchResult('FailExecutionStep', str(f, 'planId'), {
			stepId: str(f, 'stepId'),
			failureReason: str(f, 'reason') || 'Operator marked the step failed.'
		});
	},
	retryStep: async ({ request }) => {
		const f = await request.formData();
		return dispatchResult('RetryExecutionStep', str(f, 'planId'), {
			stepId: str(f, 'stepId'),
			retryReason: str(f, 'reason') || 'Operator retry.'
		});
	},
	// JAN-EXECPLAN-DR-003 DWP-02/03 — the terminal step-lifecycle actions.
	//
	// ⚠ THIS ACTION USED TO SEND `mandatory: false` ON EVERY SKIP (REG-F-105, ruled REG-D-041). The comment it
	// carried claimed "the UI never silently skips a mandatory step" — and the line beneath it declared every step
	// the UI skipped to be optional, which is the only way the claim could be false. The surface was exempting its
	// own output, one layer above the handler that was doing the same thing.
	//
	// It now sends the stepId alone. Whether the step may be skipped is `ExecutionStep.strength`, declared by the
	// plan author and read by the engine from the approved plan; a MANDATORY or CONDITIONAL step is REFUSED, and the
	// refusal names the declared strength and the two lawful routes (an authorized waiver/revision, or a plan
	// revision declaring the step ADVISORY — itself a governed act). A SKIPPED step is terminal-success, so the
	// start-gate advances. Cancel is CLEANUP (permitted even post-supersession). Both dispatch one allowlisted
	// command; a rejection surfaces verbatim, and for the first time that rejection is informative.
	skipStep: async ({ request }) => {
		const f = await request.formData();
		if (planHasPersonLeaf(str(f, 'planId'))) return fail(400, { error: PERSON_STEP_ENDS });
		return dispatchResult('SkipExecutionStep', str(f, 'planId'), { stepId: str(f, 'stepId') });
	},
	cancelStep: async ({ request }) => {
		const f = await request.formData();
		if (planHasPersonLeaf(str(f, 'planId'))) return fail(400, { error: PERSON_STEP_ENDS });
		// ⛔ `P76F-A` A5 — NOT on a step awaiting a person's choice (`stepActOnAwaitedChoice`): cancelled, it would leave the unit
		// WAITING with no step to choose on. Abandoning the unit cancels it, in the person's Decision's batch.
		const awaited = stepActOnAwaitedChoice(uiSession(), str(f, 'planId'), str(f, 'stepId'), 'cancel');
		if (awaited) return fail(400, { error: awaited });
		return dispatchResult('CancelExecutionStep', str(f, 'planId'), {
			stepId: str(f, 'stepId'),
			reason: str(f, 'reason') || 'Operator cancelled the step.'
		});
	},
	// DR-004 DWP-03 — prune a not-taken BRANCH arm (or transitively-unreachable step) to SKIPPED. Surfaced only for
	// steps in prunableStepByPlan (system prune ≠ user waiver; dispatch surfaces a rejection verbatim).
	pruneStep: async ({ request }) => {
		const f = await request.formData();
		if (planHasPersonLeaf(str(f, 'planId'))) return fail(400, { error: PERSON_STEP_ENDS });
		return dispatchResult('PruneExecutionStep', str(f, 'planId'), { stepId: str(f, 'stepId') });
	},
	// DR-004 DWP-04 — the WAIT pair. Enter-wait SUSPENDS a RUNNING step (permitted even post-supersession, like cancel);
	// resolve RESUMES it (needs an ACTIVE plan, like start/retry) and emits the MINTED ExecutionStepWaitResolved so the
	// resume is replayable. A resume is NOT a new attempt, so the retry cap is untouched.
	enterWaitStep: async ({ request }) => {
		const f = await request.formData();
		return dispatchResult('EnterExecutionStepWait', str(f, 'planId'), {
			stepId: str(f, 'stepId'),
			waitReason: str(f, 'reason') || 'Operator suspended the step pending an external condition.'
		});
	},
	resolveWaitStep: async ({ request }) => {
		const f = await request.formData();
		// ⛔ `P76F-A` A5 — NOT on a step awaiting a person's choice (`stepActOnAwaitedChoice`): resumed, it would run with nothing
		// to run it, the unit still WAITING. A re-run is the way on, and it is the person's Decision.
		const awaited = stepActOnAwaitedChoice(uiSession(), str(f, 'planId'), str(f, 'stepId'), 'resume');
		if (awaited) return fail(400, { error: awaited });
		return dispatchResult('ResolveExecutionStepWait', str(f, 'planId'), {
			stepId: str(f, 'stepId'),
			resolution: str(f, 'reason') || 'Operator resolved the wait.'
		});
	},
	cancelPlan: async ({ request }) => {
		const f = await request.formData();
		if (planHasPersonLeaf(str(f, 'planId'))) return fail(400, { error: PERSON_STEP_ENDS });
		return dispatchResult('CancelExecutionPlan', str(f, 'planId'), {
			reason: str(f, 'reason') || 'Operator cancelled the plan.'
		});
	},
	// JAN-EXECPLAN Tier-3 DWP-05 — the plan-terminal actions (DWP-01). CompleteExecutionPlan's engine guard is the
	// SUCCESS allow-list (every step SUCCEEDED-or-SKIPPED, non-empty); a rejection surfaces verbatim. Exec ≠ assurance:
	// a COMPLETED plan is an EXECUTION-axis fact, never assurance/green (INV-5 — the UI renders it as a plain status).
	// (SupersedeExecutionPlan needs a successor plan id and is domain-tested; it is not surfaced as a demo button.)
	completePlan: async ({ request }) => {
		const f = await request.formData();
		return dispatchResult('CompleteExecutionPlan', str(f, 'planId'), {});
	},
	failPlan: async ({ request }) => {
		const f = await request.formData();
		if (planHasPersonLeaf(str(f, 'planId'))) return fail(400, { error: PERSON_STEP_ENDS });
		return dispatchResult('FailExecutionPlan', str(f, 'planId'), {
			failureReason: str(f, 'reason') || 'Operator failed the plan.'
		});
	},
	// Complete a RUNNING step. Default: a HUMAN, no-output completion (RPH-EXE-006) the floor gate admits (no
	// AI-produced result to assess), mirroring beginExecute. Optional `outputArtifactId` + `aiProduced` let a caller
	// name a produced output and its provenance — an AGENT/MODEL producer makes the result AI-produced, so its de
	// minimis floor MUST be SATISFIED before the step may SUCCEED (§8.4 floor gate; floor-gate.ts signal-0). An
	// AI-produced output whose floor is unsatisfied is REJECTED (RPH_INVARIANT_VIOLATION); a nonexistent output id is
	// REJECTED (RPH_VALIDATION_SEMANTIC_FAILED) — both surfaced verbatim (the gate is demonstrated, not assumed).
	completeStep: async ({ request }) => {
		const f = await request.formData();
		if (planHasPersonLeaf(str(f, 'planId')))
			return fail(400, { error: 'This person step completes through Record your decision.' });
		const outputArtifactId = str(f, 'outputArtifactId');
		const executionProvenance =
			str(f, 'aiProduced') === 'true'
				? {
						originType: 'MODEL_GENERATION',
						executedBy: { actorId: 'agent-x', actorType: 'AGENT', displayName: 'Authoring Agent' }
					}
				: // The HUMAN arm is the session itself. The AGENT arm above stays a DECLARED third party on purpose:
					// it is the demo's way of saying "a model produced this output", and that actor is genuinely
					// not the operator pressing the button. Only the arm that claims to be the operator is derived.
					{ executedBy: actingActor(uiSession()) };
		return dispatchResult('CompleteExecutionStep', str(f, 'planId'), {
			executionStepId: str(f, 'stepId'),
			executionAttemptId: mintUiId('attempt'),
			resultStatus: 'SUCCEEDED',
			outputArtifactIds: outputArtifactId ? [outputArtifactId] : [],
			proposedEvidenceIds: [],
			detectedAssumptionIds: [],
			structuredResult: {},
			// WP-11 / RPH-EXE-006: the no-output case must now be ASSERTED, and asserting it alongside a named output
			// is itself a refusal (the two cannot both be true), so this is conditional on there being no output.
			// The AI path stays ACCEPTED here only because `structuredResult` is genuinely empty — an AI step that
			// shipped inline content while naming nothing would be refused by the zero-subject floor.
			...(outputArtifactId
				? {}
				: {
						noOutputResult: {
							reason: 'NO_DOWNSTREAM_CONSUMABLE_RESULT',
							detail: 'Operator completed the step without naming a produced output.'
						}
					}),
			executionProvenance
		});
	},

	// Earn assuranceState=SATISFIED with a REAL assessment. The controller may NOT declare a disposition: RPH-PWU-006
	// / §37 require the SATISFIED hop to cite a SATISFIED ASSURANCE_ASSESSMENT covering the PWU. So we request +
	// complete an assessment under a lightweight NONE-independence demo policy (created + activated once), then cite
	// it. The PWU is NOT yet green: workLifecycle stays UNDER_ASSURANCE until Mark Satisfied — exec != assurance
	// (INV-5). This mirrors the reference seed's earnAssurance, minus the evidence/claim/independence apparatus.
	// ── THE EVIDENCE STAGE, THROUGH THE BROWSER (JAN-SLICE-SWP-06) ────────────────────────────────────────────
	//
	// ⚠ WHAT WAS ACTUALLY MISSING, MEASURED RATHER THAN ASSUMED. F-4 recorded that the three evidence commands
	// appear ZERO times under `apps/rph-demo` — true, and re-driven before this was written (positive control:
	// `CreatePwa` 5 files, `PromoteBaseline` 2, `AbandonPwu` 2). But the MECHANISM is narrower and worth naming:
	// `driveAssessmentToAssessing`, which this workbench already calls, ALREADY dispatches
	// `SubmitEvidenceForAssessment` — for every member of an OPTIONAL `evidence` argument that
	// `assurancePrelude` never passed. So the loop ran zero times, and the surface signed work off with
	// `claimIds: []` and `evidenceConsideredIds: []`. **The absent thing was one defaulted argument, not a
	// missing pathway** — which is why this change is three actions and a reuse, not a new subsystem.
	//
	// ⚠ AND THE ORDER IS THE ENGINE'S, NOT A PREFERENCE. `AdmitEvidence` carries an `admissibilityAssessmentId`
	// — the reference undertaking passes the assessment that will consider the evidence — so the assessment
	// must EXIST before evidence can be admitted to it. The ratified sequence is therefore
	// Request -> Propose -> Admit -> Submit -> Begin, and `proposeEvidence` opens the assessment for exactly
	// that reason rather than because opening it there is tidy.
	proposeEvidence: async ({ request }) => {
		const form = await request.formData();
		const pwuId = String((form.get('pwuId') ?? '') as string).trim();
		const evidenceType = String((form.get('evidenceType') ?? '') as string).trim();
		const scope = String((form.get('scope') ?? '') as string).trim();
		const contentUri = String((form.get('contentUri') ?? '') as string).trim();
		if (!pwuId) return fail(400, { error: 'Missing PWU.' });
		if (!evidenceType) return fail(400, { error: 'Choose the kind of evidence.' });
		if (!takesProposedEvidence(pwuId))
			return fail(409, { error: 'Baseline Acceptance takes no evidence of its own: the sponsor chooses the evidence of their Decision from what the work’s ' +
				'own units recorded.' });

		// ⚠ NOT VALIDATED HERE: an empty `scope` or a blank content reference is passed STRAIGHT TO THE ENGINE,
		// deliberately. `evidenceAdmissibility` refuses admission on `SCOPE_STATED`, `CONTENT_AVAILABLE` and
		// `PROVENANCE_PRESENT`, and duplicating those checks in the surface would make the operator's experience
		// depend on a second copy of the rule that could drift from the first. The surface's job is to let the
		// professional act; the ratified predicate's job is to refuse. `S-01`'s clause S-b drives that refusal
		// through the browser and asserts the ENGINE's own message.
		// (An earlier draft of this line cited a "U-4 clause" that has never existed in any Slice.)
		const steps: Step[] = [];
		let assessmentId = pendingAssessmentFor(pwuId);
		if (!assessmentId) {
			assessmentId = mintUiId('asm');
			steps.push(...openAssessmentFor(pwuId, assessmentId));
		}
		const evidenceId = mintUiId('evd');
		steps.push([
			'ProposeEvidence',
			'EVIDENCE',
			evidenceId,
			{
				evidenceId,
				evidenceType,
				contentReference: contentUri ? { uri: contentUri } : {},
				// The REAL session actor, not a literal. `evidenceAdmissibility`'s PROVENANCE_PRESENT limb reads
				// this field through `namesAnActor` (REG-F-008), so a placeholder here would be refused at
				// admission — correctly, and confusingly.
				producedBy: actingActor(uiSession()),
				supportsClaimIds: [],
				contradictsClaimIds: [],
				scope,
				limitations: [],
				capturedAt: hostNow()
			}
		]);
		const err = runSteps(steps);
		if (err) return fail(400, { error: `Proposing evidence failed: ${err}` });
		return { advanced: 'evidence-proposed' };
	},

	admitEvidence: async ({ request }) => {
		const form = await request.formData();
		const evidenceId = String((form.get('evidenceId') ?? '') as string).trim();
		const pwuId = String((form.get('pwuId') ?? '') as string).trim();
		if (!evidenceId || !pwuId) return fail(400, { error: 'Missing evidence or PWU.' });
		const assessmentId = pendingAssessmentFor(pwuId);
		if (!assessmentId)
			return fail(400, {
				error: 'No open assessment to admit this evidence to. Propose evidence first.'
			});
		const ev = getObject(getEngine(), evidenceId);
		const err = runSteps([
			[
				'AdmitEvidence',
				'EVIDENCE',
				evidenceId,
				{
					// The assessment that judged admissibility — the same shape the reference undertaking uses.
					admissibilityAssessmentId: assessmentId,
					// The scope ADMITTED is the scope CLAIMED, and they are the same field on purpose: RPH-EVD-004
					// is about evidence used beyond its scope, so narrowing it here without the operator saying so
					// would silently rewrite what they attested to.
					admittedScope: String((ev?.scope ?? '') as string),
					admittedClaimIds: []
				}
			]
		]);
		if (err) return fail(400, { error: `Admission refused: ${err}` });
		return { advanced: 'evidence-admitted' };
	},

	submitEvidence: async ({ request }) => {
		const form = await request.formData();
		const evidenceId = String((form.get('evidenceId') ?? '') as string).trim();
		const pwuId = String((form.get('pwuId') ?? '') as string).trim();
		if (!evidenceId || !pwuId) return fail(400, { error: 'Missing evidence or PWU.' });
		const assessmentId = pendingAssessmentFor(pwuId);
		if (!assessmentId)
			return fail(400, { error: 'No open assessment to submit this evidence to.' });
		const err = runSteps([
			[
				'SubmitEvidenceForAssessment',
				'ASSURANCE_ASSESSMENT',
				assessmentId,
				{
					evidenceId,
					// ⚠ THE REQUIREMENT ID, NOT THE CRITERION ID — DIFFERENT NAMESPACES, AND THE HANDLER SAYS SO:
					// *"The required set is EvidenceRequirement ids while evidenceId is an Evidence OBJECT id —
					// different namespaces, so the binding is explicit, never inferred from proximity."* A first
					// draft of this action passed `criteria[0].id` (`DEMO-01`), which would have been refused by
					// the fail-closed declared-requirement check on every submission.
					satisfiesRequirementId: DEMO_EVIDENCE_REQUIREMENT_ID
				}
			]
		]);
		if (err) return fail(400, { error: `Submission failed: ${err}` });
		return { advanced: 'evidence-submitted' };
	},

	recordAssurance: async ({ request, params, locals }) => {
		// The engine handle is no longer read here: `assurancePrelude` owns the policy/§30 setup both assurance
		// arms share, and reaches for it itself.
		const pwuId = await pwuIdFrom(request);
		if (!pwuId) return fail(400, { error: 'Missing PWU.' });
		const { refusal, signoff } = await baselinePersonSignoff(pwuId, { params, locals });
		if (refusal) return refusal;
		// ⭐ L17c-7 (D79, amended 2026-12-25) — refused before any review is asked, whose verdict the kernel would then refuse to record.
		if (signoff && signoff.stepState !== 'EXECUTING')
			return fail(409, { error: `Record Assurance is no longer open on this step, which is now ${signoff.stepState}. Reload the Undertaking.` });
		// ── REUSE THE ASSESSMENT THE EVIDENCE WAS SUBMITTED TO (JAN-SLICE-SWP-06) ─────────────────────────────
		//
		// ⚠ WITHOUT THIS THE EVIDENCE SURFACE WOULD BE DECORATIVE, AND THAT IS THE FAILURE MODE WORTH NAMING.
		// The operator submits evidence to an open assessment; this action used to mint a SECOND, FRESH
		// assessment and complete THAT — so the sign-off would have been reached by an assessment that never saw
		// the evidence, while the evidence sat against one that was never completed. Both objects would exist,
		// both acts would have happened, and the surface would look evidenced while being exactly as unevidenced
		// as before.
		//
		// ⚠ AND THE ELSE-BRANCH IS BYTE-IDENTICAL TO THE OLD BEHAVIOUR. With no open assessment — which is every
		// existing path, since nothing else opens one — this mints an id and calls `assurancePrelude` exactly as
		// it always did, with an empty considered-set. So no existing spec changes meaning.
		//
		// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-7 — D79, amended 2026-12-24 — AND ON BASELINE ACCEPTANCE THE SPONSOR'S OWN ASSESSMENT IS OPENED BY THEIR
		// SIGN-OFF, carrying the evidence their Decision considered. One the ordinary session opened for evidence it submitted is not theirs, and stays as it is:
		// `pendingAssessmentFor` names none on that step.
		const pending = pendingAssessmentFor(pwuId);
		const assessmentId = pending ?? mintUiId('asm');
		const considered = signoff?.approval.decision.consideredEvidenceIds ?? (pending ? evidenceSubmittedTo(pending) : []);
		// The OPERATOR's own sign-off under the demo policy: independence NONE, the operator is the reviewer, and
		// the policy says so. That act is unchanged — it is a real judgement by a real party about work they did.
		const evaluator = signoff?.sponsor.actor ?? actingActor(uiSession());

		// ── ⭐⭐ THE INDEPENDENT REVIEW OF WHAT THIS PWU ACTUALLY DECLARES (`R22`, design §4.15) ─────────────
		//
		// ⛔ WITHOUT THIS THE SURFACE ASSESSED ONE POLICY THE PWU DOES NOT DECLARE AND CLAIMED SATISFACTION OF THE
		// FOUR IT DOES. `RPH-PWU-007`'s §28.2 fold now refuses that, correctly — the refusal naming each silent
		// policy is what opened this phase.
		//
		// ⚠ AND IT IS ISSUED BY THE REVIEWER, NOT NAMED BY THE OPERATOR: the reviewer's commands go out under the reviewer's
		// own credential (`runMultiParty`). ⭐⭐ `JAN-EXEC` Phase 7 completion E2 (`REG-F-523`; `REG-D-110` (3); `REG-D-111`;
		// `DESIGN-phase-7-completion.md` B1–B3, B6, B7) — AND NOW IT JUDGES: ~~`actingActor(reviewerSession())` reads the
		// identity off the SAME authenticated session… `producer` is the operator~~ each governing declared policy is
		// REVIEWED, one review per policy, by the reviewer the floor's own selector selects, over the unit's work product and
		// commands (~~its children's~~ ⭐ R3-A F1: its whole subtree's, for a unit composed of others); each criterion is
		// recorded, and the verdict is computed from the answers. The evaluator recorded is WHO JUDGED; the producer is ~~WHO DID
		// THE WORK~~ the unit's OWN executor (`REG-F-514`) — ⛔ `E12F` F9: who did the judged work for a phase only; for the root
		// it is ~~the operator~~ ⭐ R3-A's fix round: the operator who ran its TRANSFORMATION, or the model that ran a MODEL
		// composite's own prompt, while the work judged is ~~its children's~~ its subtree's (`declaredReviewWorkOf`).
		const engine = getEngine();
		// READ, not assumed. `REG-F-109` says a PWU's semanticVersion cannot move, which makes the literal `1`
		// this surface uses elsewhere correct today — but the guard that reads it (`declaredPolicyVerdicts`)
		// compares against the STORE, and an assessment pinned to the wrong version is silently STALE rather
		// than loudly wrong. One read costs nothing and cannot rot.
		const subjectSemanticVersion = engine.loadObject(pwuId)?.semanticVersion ?? 1;
		const governing = governingDeclaredPolicies(engine, pwuId);
		if (signoff && !promotionPolicyGoverns(governing.policies)) return fail(409, { error: NEEDS_PROMOTION_POLICY });
		{
			// ⛔ REFUSED BEFORE ANYTHING IS DISPATCHED — ⭐ E2: AND BEFORE ANY REVIEW IS ASKED FOR — which is what
			// `SPEC-001-INV-14` deserves rather than a rollback after the fact. A policy whose §6.1 evidence gates EVERY
			// positive disposition cannot be concluded in this PWU's favour at all, and that is knowable from the policy
			// object alone: a review of it would be a paid call whose verdict could never be recorded.
			//
			// ⚠ THE OPERATOR GETS THE REASON, NOT THE SYMPTOM. Left to the kernel, the refusal would arrive as
			// `RPH-PWU-007`'s §28.2 fold — *"a policy this PWU itself declares has not been satisfied"* — which
			// is true and names the silence rather than the evidence that is missing.
			const unsatisfying = evidenceRefusals(governing.policies);
			if (unsatisfying.length > 0)
				return fail(400, {
					error:
						`The independent review cannot conclude in favour of this PWU: ` +
						unsatisfying.map((u) => `${u.policyId} reaches ${u.disposition}`).join('; ') +
						`. A positive disposition cannot stand with unmet mandatory evidence (DOC-004 §10.3), so ` +
						`this PWU cannot be recorded SATISFIED until that evidence is supplied.`
				});
		}
		// ⭐ E2 — THE REVIEWS, ASKED BEFORE ANYTHING IS DISPATCHED, as Begin & Execute asks its reviewer (`JAN-SELREV` SR-1, D5):
		// a reviewer that cannot run refuses here, in its own words, with nothing recorded; and a unit whose work the record
		// cannot rebuild refuses here too (RD7's rule: no review of a partial reconstruction) — ⭐ as does, the merge's fix round
		// F1, a unit composed of others ~~whose children's work holds~~ ⭐ R3-A F1: neither it nor any unit below it holding
		// anything to judge (`nothingToJudge`) — ⭐ `REG-F-569`: and a leaf whose own work holds nothing to judge.
		let producer: ActorReference = evaluator;
		let answers: ReadonlyMap<string, DeclaredPolicyAnswer> = new Map();
		let invocations: ReadonlyMap<string, string> = new Map();
		let reviewed = signoff;
		if (governing.policies.length > 0) {
			const declaredReviewReady = assurancePreflight({ testMode: isTestMode() });
			if (!declaredReviewReady.ready) return fail(400, { error: declaredReviewReady.guidance });
			const work = await signoffWorkOf(signoff, pwuId, evaluator);
			if (!work.ok)
				return fail(400, { error: `The declared policies cannot be reviewed: ${work.refusedBecause}` });
			producer = work.work.producer;
			const unshown = independenceRefusal(governing.policies, identityOf(producer));
			if (unshown) return fail(400, { error: unshown });
			const moved = movedBeforeReviews(signoff);
			if (moved) return moved;
			({ answers, invocations } = await reviewDeclaredPolicies(
				pwuId,
				governing.policies,
				work.work,
				subjectSemanticVersion
			));
			if (signoff) {
				const still = await signoffStill(signoff, { before: governing.policies, now: () => governingDeclaredPolicies(engine, pwuId).policies }, work);
				if (typeof still === 'string') return fail(400, { error: `Assurance failed: ${still}` });
				reviewed = still;
			}
		}
		const review = planDeclaredSignoff({
			engine,
			pwuId,
			subjectSemanticVersion,
			operator: evaluator,
			producer,
			answers,
			invocations,
			// ⭐ `REG-D-071` Q5 — the engine this records into decides whether a stipulated answer counts, as its Gate E does.
			admitStipulatedAnswers: engine.admitStipulatedAnswers,
			evidenceConsideredIds: considered,
			mintId: mintUiId
		});
		const folded = review.foldedAssuranceState;

		const signoffSteps: Step[] = [
			// A pending assessment has already been REQUESTED, so re-running the prelude would attempt a second
			// `RequestAssuranceAssessment` on a live aggregate and CONFLICT. It needs only the two acts that
			// remain before a verdict: who is assessing, and the start of the assessment itself.
			...(pending
				? ([
						['SelectAssuranceEvaluator', 'ASSURANCE_ASSESSMENT', pending, { evaluator }],
						['BeginAssuranceAssessment', 'ASSURANCE_ASSESSMENT', pending, {}]
					] as Step[])
				: assurancePrelude(pwuId, assessmentId, signoff?.sponsor.actor)),
			[
				'CompleteAssuranceAssessment',
				'ASSURANCE_ASSESSMENT',
				assessmentId,
				{
					validatorResult: demoValidatorResult(
						assessmentId,
						pwuId,
						'SATISFIED',
						evaluator,
						considered
					),
					producer: evaluator
				}
			],
			// ⭐ E2 (`REG-D-111` (3)) — a policy demanding a HUMAN evaluator: the OPERATOR's decision, issued by the operator.
			...(review.humanSteps as Step[]),
			chg(pwuId, 'EXECUTING', 'EVIDENCE_PENDING', 'SUCCEEDED', 'EVIDENCE_REQUIRED', 'PRESERVED'),
			chg(
				pwuId,
				'EVIDENCE_PENDING',
				'UNDER_ASSURANCE',
				'SUCCEEDED',
				'READY_FOR_ASSESSMENT',
				'PRESERVED'
			),
			chg(pwuId, 'UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SUCCEEDED', 'ASSESSING', 'PRESERVED', [
				assessmentId
			]),
			// The only guarded hop: assuranceState=SATISFIED must cite the SATISFIED assessments covering this PWU.
			//
			// ⭐ ALL OF THEM, NOT THE FIRST. `earnAssurance` records why it returns every assessment it created:
			// *"a caller that goes on to promote a baseline must cite the assessments that permitted the
			// satisfaction — ALL of them"*, because naming 1 of 4 leaves the promotion gate verifying a single
			// policy's verdict while the others go unnamed at the one moment the corpus asks for them (§24).
			//
			// ⛔ AND THE AXIS IS THE FOLD, NOT THE CONSTANT `SATISFIED` THIS LINE USED TO CARRY. Four of the
			// ontology's fifteen PWU kinds declare policies with §6.1 required evidence this workbench does not
			// have (13 requirements for `INTENT_AND_PRODUCT_DEFINITION` alone), so their honest verdict is
			// CONDITIONALLY_SATISFIED and the PWU's axis must say so. Asserting SATISFIED over a conditional
			// verdict is refused by `RPH-PWU-007` — correctly — and would have left the operator unable to
			// record the state their assurance genuinely reached.
			// ⭐ E2 — THE FOLD CAN NOW BE AGAINST THE WORK, and each arm says what it is:
			//   · REJECTED (`REG-D-111` (1)) — ~~canon's route~~ ⛔ `E12F` F8: THE FIRST HALF OF CANON'S ROUTE, AND A DEPARTURE FROM
			//     ITS SECOND. The blocking findings are recorded above, and the unit's ASSURANCE axis is REJECTED, citing the
			//     REJECTED verdicts and those findings; canon's route goes on `UNDER_ASSURANCE → REJECTED` on the work LIFECYCLE,
			//     and this does not: the unit's lifecycle STAYS `UNDER_ASSURANCE`. Kept on purpose, because that hop is a
			//     governance act (an EFFECTIVE REJECTION Decision, `resolveRejectAuthorization`) a reviewer's verdict does not
			//     make, and its recovery — *"Replacement PWU created → SUPERSEDED"* — is NOT BUILT (reported: in the paid run a
			//     declared refusal is reported, not recovered). The person may still reject the unit, citing the blocking
			//     finding (the row's Reject). ⚠ The departure is the lead's to record in the register.
			//   · INCONCLUSIVE — no hop: it is not a value of the unit's assurance axis (`pwu.ts`), so the unit stays ASSESSING
			//     with the verdicts recorded; nothing here recovers it (reported).
			...declaredHop(pwuId, folded, [assessmentId, ...review.assessmentIds], review)
		];
		const err = runSignoff(reviewed, review.steps, signoffSteps);
		if (err) return fail(400, { error: `Assurance failed: ${err}` });
		// ⭐⭐ E2 (design B3) — A VERDICT AGAINST THE WORK IS RECORDED, THEN REPORTED: the batch committed it (a paid review's
		// record is owed, PER-9), and the operator is told what the reviews concluded — never told the unit is assured.
		const against = unsatisfyingReviews(review);
		if (against.length > 0)
			return fail(400, {
				error:
					`Assurance recorded, and the declared review did not conclude in this PWU's favour: ` +
					against.map((u) => `${u.policyId} reached ${u.disposition}`).join('; ') +
					`. The verdicts are computed from the reviewer's criterion answers (REG-D-110 (3)); ` +
					(folded === 'REJECTED'
						? `a REJECTED verdict is recorded with its blocking findings, and this PWU's assurance is REJECTED (REG-D-111 (1)); its work lifecycle stays under assurance.`
						: `a verdict that did not conclude leaves this PWU under assessment.`)
			});
		return { advanced: 'assured' };
	},

	// ── ⭐⭐ `E12F` F3 — RE-RUN THE DECLARED REVIEWS THAT DID NOT CONCLUDE (`REG-D-112` (a); `REG-D-104` (1); `REG-D-105` (3)) ────────
	//
	// ⛔ ONE INCONCLUSIVE DECLARED VERDICT STRANDED ITS UNIT: the fold is no value of the assurance axis, so the unit stayed
	// UNDER_ASSURANCE and ASSESSING — Record Assurance is offered only while EXECUTING, and P7-6R's re-run reaches a unit
	// WAITING after a refused step, never one under assurance. The person's choice, as P7-6R records one:
	//   · ONLY THE DECLARED REVIEWS WHOSE LATEST VERDICT IS INCONCLUSIVE are re-run (`declaredRerunOffer`): one that concluded
	//     keeps its verdict, and a declared REJECTED is never re-reviewed (`REG-D-105` (3)) — it goes canon's route.
	//   · EACH A NEW ASSESSMENT, the old one kept (`planDeclaredSignoff`'s `onlyPolicyIds`), its reviewer asked BEFORE anything
	//     is dispatched, as Record Assurance asks it, and its calls recorded whatever the batch then does (PER-9).
	//   · THE PERSON'S DECISION, in the same batch: their rationale VERBATIM, then the decision cited (`REG-D-112` (a)); its
	//     subjects the unit and the INCONCLUSIVE assessments re-run, its observations theirs. ⚠ `REPLAN` is P7-6R's type for a
	//     re-run of a review; nothing here revises a plan, and the decision types name no re-assessment (the lead's to rule).
	//   · THE UNIT FOLDED AFTER IT over every governing policy's latest verdict (`foldAfterRerun`) — ⭐ E12's re-review F3: a
	//     policy never assessed among them, folding as one that did not conclude: a positive fold its assurance hop, citing
	//     those verdicts; a REJECTED canon's first half, as Record Assurance takes it; INCONCLUSIVE no hop — the unit stays
	//     under assessment, and the person is told which policy holds it there.
	//   · ⭐⭐ `JAN-EXEC` Phase 7, package L17c-7 — D79, amended 2026-12-24 — ON BASELINE ACCEPTANCE IT IS THE SPONSOR'S, on the approval Record Assurance
	//     needs, over the work its reviews judge, and by the sponsor's Decision. ⛔ It was refused there to every session, so one review that did not
	//     conclude left the step, and the root that waits for it, with nothing on the page that could move it.
	rerunDeclaredReviews: async ({ request, params, locals }) => {
		const f = await request.formData();
		const pwuId = str(f, 'pwuId');
		if (!pwuId) return fail(400, { error: 'Missing PWU.' });
		const { refusal, signoff } = await baselinePersonSignoff(pwuId, { params, locals });
		if (refusal) return refusal;
		const engine = getEngine();
		const rationale = str(f, 'rationale');
		if (!rationale) return fail(400, { error: DECLARED_RERUN_RATIONALE_REQUIRED });
		const offer = declaredRerunOffer(engine, pwuId);
		if ('refusedBecause' in offer)
			return fail(400, { error: `Re-running the declared reviews refused: ${offer.refusedBecause}` });
		if (rerunLacksPromotionPolicy(pwuId, offer.policies)) return fail(409, { error: NEEDS_PROMOTION_POLICY });
		const ready = assurancePreflight({ testMode: isTestMode() });
		if (!ready.ready) return fail(400, { error: ready.guidance });
		const operator = signoff?.sponsor.actor ?? actingActor(uiSession());
		const work = await signoffWorkOf(signoff, pwuId, operator);
		if (!work.ok) return fail(400, { error: `The declared policies cannot be reviewed: ${work.refusedBecause}` });
		const unshown = independenceRefusal(offer.policies, identityOf(work.work.producer));
		if (unshown) return fail(400, { error: unshown });
		const subjectSemanticVersion = engine.loadObject(pwuId)?.semanticVersion ?? 1;
		const moved = movedBeforeReviews(signoff);
		if (moved) return moved;
		const { answers, invocations } = await reviewDeclaredPolicies(pwuId, offer.policies, work.work, subjectSemanticVersion);
		const reviewed = signoff && (await signoffStill(signoff, { before: offer, now: () => declaredRerunOffer(engine, pwuId) }, work));
		if (typeof reviewed === 'string') return fail(400, { error: `Re-running the declared reviews failed: ${reviewed}` });
		const rerun = planDeclaredSignoff({
			engine,
			pwuId,
			subjectSemanticVersion,
			operator,
			producer: work.work.producer,
			answers,
			invocations,
			admitStipulatedAnswers: engine.admitStipulatedAnswers,
			evidenceConsideredIds: signoff?.approval.decision.consideredEvidenceIds ?? [],
			mintId: mintUiId,
			onlyPolicyIds: new Set(offer.policies.map((p) => p.policyId))
		});
		const folded = foldAfterRerun(rerun, offer.others);
		const rerunIds = new Set(offer.inconclusive.map((v) => v.assessmentId));
		const considered = listByType(engine, 'ASSURANCE_OBSERVATION')
			.filter((o) => rerunIds.has(String((o.state.assessmentId ?? '') as string)))
			.map((o) => o.id);
		const refused = runSignoff(reviewed, rerun.steps, [
			...personsDecision(
				mintUiId('dec'),
				'REPLAN',
				RERUN_DECLARED_REVIEWS,
				[pwuId, ...offer.inconclusive.map((v) => v.assessmentId)],
				considered,
				decisionRationale(rationale, RERUN_DECLARED_REVIEWS_CITATION),
				signoff?.sponsor
			),
			...(rerun.humanSteps as Step[]),
			...declaredHop(pwuId, folded, [...rerun.assessmentIds, ...offer.others.flatMap((v) => v.assessmentId ?? [])], rerun)
		]);
		if (refused) return fail(400, { error: `Re-running the declared reviews failed: ${refused}` });
		const against = unsatisfyingReviews(rerun);
		if (against.length > 0)
			return fail(400, {
				error:
					`The declared reviews were re-run, and did not conclude in this PWU's favour: ` +
					against.map((u) => `${u.policyId} reached ${u.disposition}`).join('; ') +
					`. Each is a new assessment, the old one kept (REG-D-112 (a)); ` +
					(folded === 'REJECTED'
						? `a REJECTED verdict is recorded with its blocking findings, and this PWU's assurance is REJECTED (REG-D-111 (1)); its work lifecycle stays under assurance.`
						: `a verdict that did not conclude leaves this PWU under assessment, and its re-run is offered again.`)
			});
		// ⛔ E12's re-review F3 — A FOLD THE RE-RUN'S OWN VERDICTS DO NOT EXPLAIN: each concluded in the PWU's favour, and the
		// unit did not hop, because a governing policy NOT re-run has no verdict that concluded — never assessed, or still in
		// progress, ⭐ or (E12's polish) one bound to another version of the unit. The re-run is recorded, and the person is told
		// which policy holds the unit under assessment (`holdsTheUnit`), never that the unit advanced.
		if (folded !== 'SATISFIED' && folded !== 'CONDITIONALLY_SATISFIED')
			return fail(400, {
				error:
					`The declared reviews were re-run, and each concluded in this PWU's favour; but ` +
					offer.others
						.filter((v) => v.state !== 'SATISFIED' && v.state !== 'CONDITIONALLY_SATISFIED')
						.map(holdsTheUnit)
						.join('; ') +
					`: this PWU's assurance folds every governing policy's latest verdict, so it stays under assessment (REG-D-112 (a)).`
			});
		return { advanced: 'declared-reviews-rerun' };
	},

	// ── THE ADVERSE ARM: RECORD A BLOCKING FINDING (S-1b / B-2) ────────────────────────────────────────────────
	//
	// ⚠ WHY THIS EXISTS AT ALL. `RejectPwu` requires a real ASSURANCE_OBSERVATION of BLOCKING or CRITICAL severity
	// naming the PWU — and `RecordAssuranceObservation` was dispatched ZERO times anywhere in this app. **The
	// workbench could sign work off and could not fault it.** Rejection was therefore unreachable, and the
	// tempting fix — letting `rejectPwu` mint its own observation in the same batch — is MANUFACTURING THE
	// GUARD'S OWN INPUT (REG-F-022's Gate A: "the logic is right and its population is supplied by the party it
	// judges"). It would have been green, reachable, and worth nothing.
	//
	// So the finding is recorded HERE, as an ASSURANCE act, at the assurance surface, in its own transaction —
	// and rejection later FINDS it. Two acts, minuted separately: INV-5 (exec ≠ assurance) applied to the surface,
	// and the same shape as REG-F-106's ruling that an authorization is minted beside its object and found by the
	// gate that needs it.
	//
	// ⚠ AND THE OPERATOR DOES NOT CHOOSE THE DISPOSITION. They supply a STATEMENT — a professional judgement about
	// the work. `REJECTED` is not this action's opinion: with a BLOCKING observation open, DOC-004 §10.3's Gate C
	// REFUSES every other disposition (see `demo-policy.ts`'s `forbiddenOpenSeverities`, and
	// `blocking-finding-forecloses-signoff.test.ts` which drives that refusal). The professional judges; the
	// ratified ladder disposes.
	recordBlockingFinding: async ({ request }) => {
		const form = await request.formData();
		const pwuId = String((form.get('pwuId') ?? '') as string).trim();
		const statement = String((form.get('statement') ?? '') as string).trim();
		if (!pwuId) return fail(400, { error: 'Missing PWU.' });
		if (isBaselineAcceptanceStep(pwuId))
			return fail(409, { error: 'Baseline Acceptance uses the sponsor’s decision and assurance for the confirmed candidate.' });
		// A finding with no statement is not a judgement, it is a refusal to say why — and `statement` is the only
		// part of this act a later reader can use. Refused here rather than stored empty (OBJ-1).
		if (!statement)
			return fail(400, {
				error: 'A blocking finding must say what is wrong — the statement is the finding.'
			});
		const assessmentId = mintUiId('asm');
		const observationId = mintUiId('obs');
		// Independence NONE on this policy, and it is disclosed there: the operator IS the reviewer, so the
		// evaluator must be the real session or the assessment records a judgement by nobody.
		const evaluator = actingActor(uiSession());
		const err = runSteps([
			...assurancePrelude(pwuId, assessmentId),
			// The observation is its OWN aggregate carrying `assessmentId` as a reference — not a write to the
			// assessment. Severity BLOCKING is what `hasBlockingObservationFor` will later read off the STORED
			// object; `RejectPwu` never takes severity from its own payload.
			[
				'RecordAssuranceObservation',
				'ASSURANCE_OBSERVATION',
				observationId,
				{
					assessmentId,
					observationType: 'FINDING',
					findingCode: DEMO_FINDING_CODE,
					severity: 'BLOCKING',
					statement
				}
			],
			[
				'CompleteAssuranceAssessment',
				'ASSURANCE_ASSESSMENT',
				assessmentId,
				{
					validatorResult: demoValidatorResult(assessmentId, pwuId, 'REJECTED', evaluator),
					producer: evaluator
				}
			],
			// The PWU reaches UNDER_ASSURANCE and STOPS THERE, carrying assuranceState REJECTED. It does not move to
			// workLifecycleState REJECTED: §8.2's "UNDER_ASSURANCE --Blocking finding--> REJECTED" is a GOVERNANCE
			// act needing an EFFECTIVE REJECTION Decision (resolveRejectAuthorization), which is a different act by
			// a possibly different party. Doing it here would collapse the assurance judgement and the governance
			// decision into one click — the collapse this whole increment exists to avoid.
			chg(pwuId, 'EXECUTING', 'EVIDENCE_PENDING', 'SUCCEEDED', 'EVIDENCE_REQUIRED', 'PRESERVED'),
			chg(
				pwuId,
				'EVIDENCE_PENDING',
				'UNDER_ASSURANCE',
				'SUCCEEDED',
				'READY_FOR_ASSESSMENT',
				'PRESERVED'
			),
			chg(pwuId, 'UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SUCCEEDED', 'ASSESSING', 'PRESERVED', [
				assessmentId
			]),
			chg(pwuId, 'UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SUCCEEDED', 'REJECTED', 'PRESERVED', [
				assessmentId,
				observationId
			])
		]);
		if (err) return fail(400, { error: `Recording the finding failed: ${err}` });
		return { advanced: 'faulted' };
	},

	// Promote to SATISFIED (green). Allowed ONLY because assuranceState is SATISFIED — "no green without assurance"
	// (INV-5 / property P1). Invoked before assurance, the engine rejects and the error surfaces in the UI.
	markSatisfied: async ({ request, params, locals }) => {
		const pwuId = await pwuIdFrom(request);
		if (!pwuId) return fail(400, { error: 'Missing PWU.' });
		const { refusal, signoff } = await baselinePersonSignoff(pwuId, { params, locals });
		if (refusal) return refusal;
		const err = runUnder(signoff, [chg(pwuId, 'UNDER_ASSURANCE', 'SATISFIED', 'SUCCEEDED', 'SATISFIED', 'PRESERVED')]);
		// Where another act came first nothing was refused for want of assurance, so it is not said to be.
		if (err) return fail(400, { error: err === NOTHING_RECORDED ? err : `No green without assurance: ${err}` });
		// ⭐⭐ `JAN-EXEC` Phase 7, package L15 — D69 (`REG-D-159`) — THE UNIT'S ACCEPTED WORK PRODUCT, WRITTEN TO ITS FILE once the state
		// change has committed, so each unit that depends on it is pointed at it. ⚠ A write that fails is stated on the page, and the
		// acceptance stands.
		const notWritten = await writeOwnAcceptedWork(pwuId);
		return notWritten === null ? { advanced: 'satisfied' } : { advanced: 'satisfied', acceptedWorkNotWritten: notWritten };
	},

	// ── ⭐⭐ `JAN-EXEC` P7-6R R-1c — RE-RUN THE REVIEW (`DESIGN-the-stopped-unit-recovery.md` RD3, RD4, RD5, RD7; `REG-D-104` (1);
	// `REG-D-105` (3)) ───────────────────────────────────────────────────────────────────────────────────────────────────
	//
	// A person's choice on a unit waiting after a review that DID NOT CONCLUDE: the floors run again over the refused
	// attempt's recorded work product and evidence, and NO PRODUCER RUNS. The new attempt is plan B's one step, an
	// `ASSURANCE_INVOCATION`, whose input is that work product; B completes NAMING it, and the FLOOR GATE judges the new
	// assessments: it reads the latest per policy by `updatedAt` (`latestAssessmentByPolicy`), and they are recorded
	// later than the refused ones.
	// ⚠ `P76F-A` A6 — THAT HOLDS FOR THE GATE ALONE. ~~"later in time … and so the ones it reads (RD10,
	// `REG-F-433`)"~~: RD10 struck its line that a re-review "is later in time, so it does not tie". ~~`REG-F-433`'s reader
	// (`loadReviewerAnswer`) sorts by `attemptOrdinal` alone, a re-review's first try is ordinal 1 like the original's,
	// so the two TIE and the OLDER answer is returned; and the run report pairs a review with its answers by subject.~~
	// Both were B7's, `REG-F-433`'s join key — ⭐ landed (P7-6 B7, merged with `P76F-C`): the run report pairs each review
	// with the calls of its own floor run, by the token its assessment carries; the reader reads the run whose token the
	// review it is shown beside carries (C2).
	// ⛔ REFUSED AFTER A REVIEW THAT CONCLUDED — against the work, or escalated — BY THE SERVER, not only by the page
	// (`REG-D-105` (3); `rerunReviewRefusal`): the latest assessment wins, so a re-review run until one said SATISFIED would
	// clear a reasoned refusal.
	// ⛔ `P76F-A` A4 — AND AFTER A REFUSAL ONLY A DIFFERENT OR RE-QUALIFIED REVIEWER CAN FIX (a substituted model, a reviewer
	// not independent of the producer): the same reviewer would be billed again, and refused the same way.
	// ⛔ AND REFUSED, WITH NOTHING DISPATCHED AND THE UNIT STILL WAITING, WHEN ANY PART THE FLOOR NEEDS CANNOT BE REBUILT FROM
	// THE RECORD (RD7): the producing prompt, the rationale, the producer's identity, each command's run. It never reviews a
	// partial reconstruction.
	// ⚠ B's STEP REQUESTS NO RUNTIME BINDING, departing from RD5 item 5 on purpose: a binding grants an EXECUTOR's
	// capabilities, minted as the producer's tools, and a review step opens no executor — a grant there would be a record
	// nobody exercises. A step naming no binding is `OUT_OF_SCOPE` to the binding limb, as a TRANSFORMATION step is.
	// ⚠ ONLY THE REFUSED REVIEWS RUN AGAIN. A subject whose floor was SATISFIED keeps it: re-running it can only spend a call.
	rerunReview: async ({ request }) => {
		const f = await request.formData();
		const pwuId = str(f, 'pwuId');
		if (!pwuId) return fail(400, { error: 'Missing PWU.' });
		const rationale = str(f, 'rationale');
		if (!rationale) return fail(400, { error: RATIONALE_REQUIRED });
		const stopped = stoppedUnitOf(uiSession(), pwuId);
		if (!stopped.ok)
			return fail(400, { error: `Re-running the review refused: ${stopped.refusedBecause}` });
		const s = stopped.unit;
		const notOffered = rerunReviewRefusal(s);
		if (notOffered) return fail(400, { error: `Re-running the review refused: ${notOffered}` });
		// ⭐ THE REVIEWER IS ASKED BEFORE ANYTHING IS DISPATCHED, as Begin & Execute asks it (`JAN-SELREV` SR-1, D5): a re-review
		// IS the reviewer's run, so one that cannot run refuses here, in its own words, and the unit keeps waiting.
		const reviewReady = assurancePreflight({ testMode: isTestMode() });
		if (!reviewReady.ready) return fail(400, { error: reviewReady.guidance });

		// ── RD7 — EVERYTHING THE FLOOR NEEDS, REBUILT AND CHECKED BEFORE ANYTHING IS DISPATCHED ──────────────────────
		const rebuilt = await rebuildForReview(s);
		if (!rebuilt.ok)
			return fail(400, {
				error: `The review cannot be re-run, and the unit keeps waiting: ${rebuilt.refusedBecause}`
			});
		const { turn, runs, view, viewRef } = rebuilt;

		// ── RD4 + RD5 — THE PERSON'S DECISION AND THE PLAN REVISION, ONE BATCH ────────────────────────────────────────
		const decisionId = mintUiId('dec');
		const planB = mintUiId('plan');
		const stepB = mintUiId('step');
		const revised = runSteps([
			...personsDecision(
				decisionId,
				'REPLAN',
				RERUN_REVIEW,
				decisionSubjects(s),
				s.consideredObservationIds,
				// ⭐ `P76F-A` A3 (RD4) — the person's words, then the ruling that authorises a re-run of the review.
				decisionRationale(rationale, RERUN_REVIEW_CITATION)
			),
			...planRevision(s, decisionId, planB, {
				id: stepB,
				stepType: 'ASSURANCE_INVOCATION',
				purpose: `Re-run the review of work product ${s.workProductId}, which attempt ${s.attemptKey} produced; no producer runs`,
				inputBindings: [{ artifactId: s.workProductId, required: true }]
			})
		]);
		if (revised) return fail(400, { error: `Re-running the review refused: ${revised}` });

		// ── THE FLOORS, AGAIN, OVER WHAT WAS REFUSED — each through the run Begin & Execute uses for its kind ─────────
		const opts = {
			artifacts: getArtifactStore(),
			now: hostNow,
			newId: mintUiId,
			criteria: reasoningReviewCriteria(uiSession())
		};
		const outcomes: {
			readonly subjectId: string;
			readonly floor: Awaited<ReturnType<typeof runWorkProductFloor>>;
		}[] = [];
		// The floors' optional inputs, each read where the loop below reads it: the producer's account, the adapter's own
		// observation of the turn, and a command's place in the refused try's sequence where a view is recorded.
		const rationaleInput = () => (turn.rationale ? { rationale: turn.rationale } : {});
		const observedToolCallsInput = () =>
			turn.observedToolCalls ? { observedToolCalls: turn.observedToolCalls } : {};
		const hostSequenceInput = (subjectId: string) =>
			view ? { hostSequence: { ...view.deliverable.sequence, subjectOrdinal: runs.get(subjectId)!.ordinal } } : {};
		for (const r of s.refusals) {
			const producing = {
				exchange: turn.exchange,
				producingPrompt: turn.producingPrompt,
				producerModelId: turn.producerModelId,
				producerProviderId: turn.producerProviderId,
				...rationaleInput()
			};
			// ⭐⭐ Package N — D10, D12 — THROUGH THE SAME BUILDERS, with what the refused try's reviews were shown: the finished
			// work and the step's sequence (the work product's), each command's place in that sequence (each command's).
			const floor =
				r.objectType === 'ARTIFACT'
					? await runWorkProductFloor(
							{
								artifactId: r.subjectId,
								artifact: turn.artifact,
								answer: turn.answer,
								...producing,
								...(view ? { deliverable: view.deliverable } : {})
							},
							uiSession(),
							opts
						)
					: await runProcessResultFloor(
							{
								evidenceId: r.subjectId,
								evidence: getObject(getEngine(), r.subjectId) ?? {},
								run: runs.get(r.subjectId)!,
								...observedToolCallsInput(),
								...producing,
								...hostSequenceInput(r.subjectId)
							},
							uiSession(),
							opts
						);
			outcomes.push({ subjectId: r.subjectId, floor });
		}

		// ── B COMPLETES NAMING A's WORK PRODUCT AND EVIDENCE, AND THE UNIT SUCCEEDS CITING B ───────────────────────────
		// ⭑ The output was made by the model in attempt A (RD6), so the provenance says so: MODEL_GENERATION, the model, and
		// the attempt — the reuse a DBOS fork would record (the design's §6).
		const completed = runSteps([
			[
				'CompleteExecutionStep',
				'EXECUTION_PLAN',
				planB,
				{
					executionStepId: stepB,
					executionAttemptId: mintUiId('attempt'),
					resultStatus: 'SUCCEEDED',
					outputArtifactIds: [s.workProductId],
					proposedEvidenceIds: [...s.evidenceIds],
					detectedAssumptionIds: [],
					// ⭑ Package N's check, finding 2 — ~~no pointer of its own: the view a re-review reads is reached only through the
					// re-reviewed try's command evidence (`rebuildForReview`), which this completion names, so the sign-off reads it
					// there (`admittedViewRef`); a pointer here would restate it and be held by nothing.~~
					// ⭐⭐ Package O — D23 (struck 2026-10-26): A POINTER OF ITS OWN, to the view the re-review read (`rebuilt.viewRef`). A
					// refused try that ran no command has no command evidence to carry one, and its view is reached by its name alone
					// (`namedViewOf`) — so without this the sign-off was told the host holds no record of a view the re-review was shown.
					// Held, by `admittedViewRef`, against any pointer the named evidence carries; `{}` where the re-review read no view.
					structuredResult: viewRef ? { deliverableView: viewRef } : {},
					executionProvenance: {
						originType: 'MODEL_GENERATION',
						producingExecutionAttemptId: s.attemptKey,
						executedBy: modelExecutedBy(turn.producerModelId)
					}
				}
			],
			chg(pwuId, 'EXECUTING', 'EXECUTING', 'SUCCEEDED', 'UNASSESSED', 'PRESERVED', [planB])
		]);
		if (completed) {
			// ⭐ REFUSED AGAIN: B's step waits as A's did (RD5), and the person chooses again.
			const refused = outcomes.filter((o) => !o.floor.satisfied);
			const waited = waitForAPerson(
				pwuId,
				planB,
				stepB,
				refused.map((o) => ({
					subjectId: o.subjectId,
					unsatisfied: o.floor.dispositions.filter((d) => d.disposition !== 'SATISFIED')
				})),
				completed
			);
			return fail(400, { error: rerunReviewRefusedMessage(refused, completed, waited) });
		}
		return { advanced: 'review-rerun' };
	},

	// ── ⭐⭐ `JAN-EXEC` P7-6R R-1c — RE-RUN THE WORK WITH THE FINDINGS (RD4, RD5, RD8; `REG-D-104` (1)) ──────────────────────
	//
	// A person's choice on any waiting unit: plan B's one step is a producer step, as Begin & Execute builds one, its binding
	// requested and authorized, and it runs `runModelUnit` — the producer loop, the floor, the join, the completion and the
	// wait — in a FRESH session whose first turn carries the instruction AND the refused review's SUBJECT findings (RD8).
	// ⛔ Nothing from a review that did not conclude, and never the escalation itself (`REG-D-059`, `REG-D-090`): the
	// findings are the floor classifier's, which lists neither.
	// ⭑ The reviewer and the executor are asked BEFORE anything is dispatched, as Begin & Execute asks them (`JAN-SELREV`
	// SR-1, `JAN-SELRES` RS-1): a refusal leaves the unit waiting, with nothing recorded.
	rerunWork: async ({ request }) => {
		const f = await request.formData();
		const pwuId = str(f, 'pwuId');
		if (!pwuId) return fail(400, { error: 'Missing PWU.' });
		const rationale = str(f, 'rationale');
		if (!rationale) return fail(400, { error: RATIONALE_REQUIRED });
		const stopped = stoppedUnitOf(uiSession(), pwuId);
		if (!stopped.ok) return fail(400, { error: `Re-running the work refused: ${stopped.refusedBecause}` });
		const s = stopped.unit;
		// ⛔ `P76F-A` A4 — REFUSED BY THE SERVER, not only withheld by the page, after a refusal only a different or re-qualified
		// reviewer can fix (`rerunWorkRefusal`): the new work would be reviewed by the reviewer just refused — another billed
		// call, refused the same way. Nothing is dispatched, and the unit keeps waiting.
		const workNotOffered = rerunWorkRefusal(s);
		if (workNotOffered) return fail(400, { error: `Re-running the work refused: ${workNotOffered}` });
		const { pwu, pwuType, pwuTypeId, typeFacts } = unitTypeOf(pwuId);
		if (pwuType?.workDischarge !== 'MODEL')
			return fail(400, {
				error: `Re-running the work refused: work unit ${pwuId}’s type does not say a model does its work.`
			});
		const reviewerReady = assurancePreflight({ testMode: isTestMode() });
		if (!reviewerReady.ready) return fail(400, { error: reviewerReady.guidance });
		const chosen = selectExecutor({ testMode: isTestMode() });
		if (chosen.kind === 'REFUSED') return fail(400, { error: executorRefusalMessage(chosen) });
		// ⭐⭐ `JAN-EXEC` Phase 7, package L15 — D69 — the accepted work this unit depends on, written again from the record before
		// anything is dispatched, as Begin & Execute writes it: a refusal leaves the unit waiting, with nothing recorded.
		const handOver = await handOverAcceptedWork(pwuId);
		if (!handOver.ok) return fail(400, { error: `Re-running the work refused: ${handOver.refusedBecause}` });
		// ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — design D85 (`REG-D-169`) — the unit's one session, reopened where it was kept: read before anything is
		// dispatched, a folder holding two session files refusing the re-run, naming it.
		const sessionPlace = sessionPlaceFor(pwuId, chosen);
		if ('refusedBecause' in sessionPlace) return fail(400, { error: `Re-running the work refused: ${sessionPlace.refusedBecause}` });

		const decisionId = mintUiId('dec');
		const planB = mintUiId('plan');
		const stepB = mintUiId('step');
		const bindB = mintUiId('bind');
		// ⭐ Package L17b3 (D89) — RD8's re-run: its context policy by the same rule (a re-run's findings are no feedback of the loop's).
		const binding = stepBindingFor('MODEL_INVOCATION', pwuType.workDischarge as string, bindB, stepB, bindingChoiceFor(pwuId, sessionPlace, false));
		// ⭐ The lead's §18.2 (1) — the criteria read BEFORE the revision's batch, which starts the step: a read that throws starts nothing.
		const criteria = reviewCriteriaBeforeTheStart(pwuId);
		if ('refusedBecause' in criteria) return fail(400, { error: `Re-running the work refused: ${criteria.refusedBecause}` });
		const revised = runSteps([
			...personsDecision(
				decisionId,
				'REPLAN',
				RERUN_WORK,
				decisionSubjects(s),
				s.consideredObservationIds,
				// ⭐ `P76F-A` A3 (RD4) — the person's words, then the ruling that authorises a re-run of the work. ⭐ `P76F-C` C5 —
				// the clause that APPLIES: after a review that concluded (against the work, or escalated) `REG-D-105` (3)'s; after
				// one that did not, `REG-D-104` (1) alone. ⛔ It cited (3)'s clause for a concluded review on every re-run.
				// ⭐⭐ `P76F-D` D1 — and after a floor policy other than the review refused the work, `REG-D-104` (1) alone: the
				// review passed that work. ⛔ The boolean (`s.kind === 'CONCLUDED' || …`) filed it as a review that concluded, so
				// its Decision cited (3)'s clause *"after a review that concluded against the work"* (`rerunWorkAfterOf`).
				decisionRationale(rationale, rerunWorkCitation(rerunWorkAfterOf(s.kind)))
			),
			...planRevision(s, decisionId, planB, {
				id: stepB,
				stepType: 'MODEL_INVOCATION',
				// ⭐⭐ Package L17b1 — `REG-D-169` — on the unit's reopened session the purpose says so (`sessionWordsOf`); held in memory or new, as before.
				purpose: `Re-attempt the work ${sessionWordsOf(sessionPlace)}, after attempt ${s.attemptKey} was refused`,
				inputBindings: [],
				...(binding ? { binding } : {})
			})
		]);
		if (revised) return fail(400, { error: `Re-running the work refused: ${revised}` });
		const ran = await runModelUnit({
			pwuId,
			planId: planB,
			stepId: stepB,
			attemptId: mintUiId('attempt'),
			binding,
			bindingId: bindB,
			executor: chosen,
			pwu,
			pwuType,
			pwuTypeId,
			typeFacts,
			// ⭐⭐ Package L17b1 — D85 — the unit's one session, reopened where it was kept (`REG-D-169`).
			sessionPlace,
			// ⭐⭐ Package L15 — D69 — the units whose accepted work its instruction names, their files written above.
			acceptedWork: handOver.acceptedWork,
			// ⭐⭐ Package L16 — D70 — and the criteria its declared reviews will judge it by, read by the sign-off's own reader — ⭐ before the start
			// (the lead's §18.2 (1)).
			reviewCriteria: criteria.criteria,
			carriedFindings: s.findings
		});
		// ⭐ Package L17b1 — the lead's ruling (b) on the review's third re-check — the step's outcome kept, its end's notes with it (why its executor's
		// session could not be closed among them), the advance named, as D71's re-run keeps them.
		return 'advanced' in ran ? { ...ran, advanced: 'work-rerun' } : ran;
	},

	// ── ⭐⭐ `JAN-EXEC` Phase 7, package L16 — design D71 (`REG-D-163` (2); `REG-F-640`; `REG-Q-034`) — RE-RUN THE WORK WITH THE REVIEWS'
	// FINDINGS, AFTER ITS DECLARED REVIEWS REJECTED IT ──────────────────────────────────────────────────────────────────────────────────
	//
	// ⛔ `REG-F-640`: a unit its declared reviews reject had no second try — the page re-ran work only from a unit stopped mid-execution, and
	// the contracted transition table had no edge from a rejected declared assurance back to work. The sponsor ratified one into canon
	// (`REG-D-163` (2)): one move, out of a rejected declared assurance back to planning, recorded on each of the three axes canon tracks
	// (`UNDER_ASSURANCE` → `PLANNED`, `SUCCEEDED` → `PLANNED`, `REJECTED` → `UNASSESSED`), its guard enforced by the KERNEL (`changePwuState`,
	// `rejectUnauthorizedRework`): the unit's assurance REJECTED, concluded by its declared policies' verdicts at its sign-off, and a person's
	// Decision (`REPLAN`) naming those verdicts.
	// ⭑ IN ONE BATCH (the lead's): the person's Decision, their words then `REG-D-163` (2) cited, its subjects the unit, its last completed
	// plan, that plan's work product and the rejecting verdicts (RD4's order, the verdicts in the evidence's place); the unit's move back to
	// planning, citing the Decision and the verdicts; then a new plan by the existing edges — proposed, the unit's ACTIVE plan superseded
	// citing it (RD5's edge: one plan per unit may be ACTIVE, RPH-EXE-001 — the builder's reading, named), its binding requested and
	// authorized, approved and activated, the unit `PLANNED` → `EXECUTING` and its step started. Then the step runs as a work re-run does
	// (`runModelUnit`): D69's files written again first, a fresh session, its first turn the instruction, with D70's section, then the
	// rejecting verdicts' findings (RD8's form).
	// ⛔ Refused before any model or reviewer call on the work re-run's own grounds — the reviewer not ready, no executor, a hand-over that
	// fails — and when the unit is in no such state (`rejectedRerunOffer`), with nothing dispatched.
	rerunRejectedWork: async ({ request, locals, params }) => {
		const f = await request.formData();
		const act = sponsorActOf(locals);
		const pwuId = str(f, 'pwuId');
		if (!pwuId) return fail(400, { error: 'Missing PWU.' });
		const rationale = str(f, 'rationale');
		if (!rationale) return fail(400, { error: REJECTED_RERUN_RATIONALE_REQUIRED });
		const offer = rejectedRerunOffer(getEngine(), pwuId);
		if ('refusedBecause' in offer)
			return fail(400, { error: `Re-running the work its declared reviews rejected refused: ${offer.refusedBecause}` });
		// ⭐⭐ L17b2 (D73's rule; the lead's ruling 3, §16 (4)) — AFTER its rationale and the unit's state: the round's rule — offered only where the
		// round's choice is the re-run in place, or the person's choice with it; never before its stage has run and its Historian concluded.
		// ⭐⭐ L17c-7 (D79) — or, under the sponsor's session, the sponsor's own act on that round (`wayBackActOf`).
		const loop = wayBackOffer(getEngine(), pwuId, WAY_BACK_STAGE_READERS);
		const { recovery, ruled } = wayBackActOf({ params, act }, loop, str(f, 'roundId'), rerunRefusedByRule(loop));
		if (ruled !== undefined) return fail(400, { error: `Re-running the work its declared reviews rejected refused: ${ruled}` });
		const recurrences = recovery?.recurrences ?? [];
		const { pwu, pwuType, pwuTypeId, typeFacts } = unitTypeOf(pwuId);
		// ⚠ Unreachable after the offer, which refuses a unit a model does not work (`rejectedRerunOffer`): kept as the narrowing the
		// type-checker needs (named in package L16's facts; no mutant is owed it).
		if (pwuType?.workDischarge !== 'MODEL')
			return fail(400, {
				error: `Re-running the work its declared reviews rejected refused: work unit ${pwuId}’s type does not say a model does its work.`
			});
		const reviewerReady = assurancePreflight({ testMode: isTestMode() });
		if (!reviewerReady.ready) return fail(400, { error: reviewerReady.guidance });
		const chosen = selectExecutor({ testMode: isTestMode() });
		if (chosen.kind === 'REFUSED') return fail(400, { error: executorRefusalMessage(chosen) });
		// ⭐⭐ Package L15 — D69 — the accepted work this unit depends on, written again from the record before anything is dispatched.
		const handOver = await handOverAcceptedWork(pwuId);
		if (!handOver.ok)
			return fail(400, { error: `Re-running the work its declared reviews rejected refused: ${handOver.refusedBecause}` });
		// ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — design D85 (`REG-D-169`), D77 — the unit's one session, reopened where it was kept; and, where the
		// assurance stage ran for this round, the feedback after the findings, with the request for its tactic record (`feedbackForRerun`) — both
		// read before anything is dispatched. ⛔ A session folder that cannot be read as one refuses the re-run, nothing moved.
		const sessionPlace = sessionPlaceFor(pwuId, chosen);
		if ('refusedBecause' in sessionPlace)
			return fail(400, { error: `Re-running the work its declared reviews rejected refused: ${sessionPlace.refusedBecause}` });
		const roundId = offer.rejected[0]?.assessmentId;
		const rerunFeedback = roundId === undefined ? undefined : await feedbackForRerun(getEngine(), getArtifactStore(), pwuId, roundId, recurrences.length > 0);

		const decisionId = mintUiId('dec');
		const planB = mintUiId('plan');
		const stepB = mintUiId('step');
		const bindB = mintUiId('bind');
		// ⭐ Package L17b3 (D89) — D71's re-run: the loop's policy where the round's stage ran (its turn carries the feedback), or its session holds it.
		const binding = stepBindingFor('MODEL_INVOCATION', pwuType.workDischarge as string, bindB, stepB, bindingChoiceFor(pwuId, sessionPlace, rerunFeedback?.feedback !== undefined));
		const completion = lastCompletionOf(pwuId);
		const workProductId = acceptedWorkProductOf(pwuId);
		const verdictIds = offer.rejected.map((v) => v.assessmentId);
		// ⭐ The lead's §18.2 (1) — the criteria read BEFORE the batch that starts the re-run's step: a read that throws starts nothing.
		const criteria = reviewCriteriaBeforeTheStart(pwuId);
		if ('refusedBecause' in criteria)
			return fail(400, { error: `Re-running the work its declared reviews rejected refused: ${criteria.refusedBecause}` });
		const revised = runUnder(recovery, [
			...personsDecision(
				decisionId,
				'REPLAN',
				RERUN_REJECTED_WORK,
				[pwuId, ...(completion ? [completion.planId] : []), ...(workProductId ? [workProductId] : []), ...verdictIds],
				[...offer.consideredObservationIds, ...recurrences],
				// ⭐ The person's words, then the ruling that ratifies the one way back (`recovery-authority.ts`).
				wayBackRationale(rationale, RERUN_REJECTED_WORK_CITATION, recurrences),
				recovery?.sponsor
			),
			// ⭐ THE ONE WAY BACK, on its three axes in one command, citing the Decision and the verdicts it names: the kernel's guard reads both.
			chg(pwuId, 'UNDER_ASSURANCE', 'PLANNED', 'PLANNED', 'UNASSESSED', 'PRESERVED', [decisionId, ...verdictIds]),
			...reworkPlan(pwuId, offer.activePlanIds, planB, {
				id: stepB,
				// ⭐⭐ Package L17b1 — `REG-D-169` — on the unit's reopened session the purpose says so (`sessionWordsOf`); held in memory or new, as before.
				purpose: `Re-attempt the work ${sessionWordsOf(sessionPlace)}, with the findings of the declared reviews that rejected it (Decision ${decisionId})`,
				...(binding ? { binding } : {})
			})
		]);
		if (revised) return fail(400, { error: `Re-running the work its declared reviews rejected refused: ${revised}` });
		const ran = await runModelUnit({
			pwuId,
			planId: planB,
			stepId: stepB,
			attemptId: mintUiId('attempt'),
			binding,
			bindingId: bindB,
			executor: chosen,
			pwu,
			pwuType,
			pwuTypeId,
			typeFacts,
			// ⭐⭐ Package L17b1 — D85 — the unit's one session, reopened where it was kept; D77 — the feedback after its findings, and the tactic record.
			sessionPlace,
			...(rerunFeedback && roundId ? { feedback: rerunFeedback.feedback, tactic: { path: rerunFeedback.tacticRecordPath, roundId } } : {}),
			acceptedWork: handOver.acceptedWork,
			// ⭐ The criteria, read before the start (the lead's §18.2 (1)).
			reviewCriteria: criteria.criteria,
			// ⭐ D71 — each rejecting verdict's failed criteria, on the fresh session's first turn, after the instruction (RD8's form).
			carriedFindings: offer.findings
		});
		// ⭐ The independent review's defect 7 — the step's outcome kept, its tactic record's note with it (`tacticRecordNote`); the advance named.
		return 'advanced' in ran ? { ...ran, advanced: 'rejected-work-rerun' } : ran;
	},

	// ── ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72 (`REG-D-166` (1), (2), (5); `REG-F-643`; `REG-F-212`) — SEND THE WORK BACK TO AN EARLIER
	// UNIT, BY REPLACEMENT ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
	//
	// ⛔ `REG-F-643`: a defect a later check found in work already accepted had no way back to the unit that made it — D71's re-run redoes only the
	// rejected unit's own work. ⭑ THE PERSON CHOOSES THE UNIT, among those whose work the rejected unit's work used (`sendBackOffer`; package L17b
	// puts the Hypothesizer's naming and the Historian's rule in front of it), and that unit and every started unit its work reached are replaced.
	// ⭑ IN ONE BATCH (the lead's): the person's Decision (`REPLAN`, `REPLACE_REACHED_WORK`, their words then `REG-D-166` (1)), its subjects the
	// rejected unit, each rejecting verdict and each other unit in the reach; a new unit of each reached unit's type, parents before children, the
	// old one's shape re-pointed (`replacementPlan`); each new composite's decomposition proposed and validated over its children, as the
	// Undertaking's creation does; then each old unit superseded by its successor, citing the Decision — the kernel refusing a supersession without
	// them (`supersedePwu`, `resolveSupersession`). Then each superseded unit's accepted-work file is overwritten with a notice (the lead's ruling,
	// option D): a write that fails is stated on the page, and the act stands. The old units' plans, work products, exchanges and verdicts stay
	// recorded on them.
	// ⛔ Refused before any write without a rationale, when the unit is in no such state, and when the target is not a candidate. D71's re-run in
	// place (`rerunRejectedWork`) stays as it is.
	sendWorkBack: async ({ request, locals, params }) => {
		const f = await request.formData();
		const act = sponsorActOf(locals);
		const pwuId = str(f, 'pwuId');
		if (!pwuId) return fail(400, { error: 'Missing PWU.' });
		const rationale = str(f, 'rationale');
		if (!rationale) return fail(400, { error: SEND_BACK_RATIONALE_REQUIRED });
		const offer = sendBackOffer(getEngine(), pwuId);
		if ('refusedBecause' in offer) return fail(400, { error: `Sending the work back refused: ${offer.refusedBecause}` });
		const targetId = str(f, 'targetId');
		if (!offer.candidates.some((c) => c.id === targetId))
			return fail(400, {
				error:
					`Sending the work back refused: ${targetId || 'no unit'} is not among the units whose work this unit’s work used ` +
					`(${offer.candidates.map((c) => `"${c.title}" ${c.id}`).join(', ')}) (REG-D-166 (1); design D72).`
			});
		// ⭐⭐ L17b2 (D73's rule; the lead's ruling 3, §16 (4)) — AFTER its rationale, the unit's state and its target: the round's rule — the work sent
		// back only to a unit the round's choice offers; never before its stage has run and its Historian concluded.
		// ⭐⭐ L17c-7 (D79) — or, under the sponsor's session, the sponsor's own act on that round (`wayBackActOf`).
		const loop = wayBackOffer(getEngine(), pwuId, WAY_BACK_STAGE_READERS);
		const { recovery, ruled } = wayBackActOf({ params, act }, loop, str(f, 'roundId'), sendBackRefusedByRule(loop, targetId));
		if (ruled !== undefined) return fail(400, { error: `Sending the work back refused: ${ruled}` });
		const recurrences = recovery?.recurrences ?? [];
		const plan = replacementPlan(getEngine(), targetId, mintUiId);
		if ('refusedBecause' in plan) return fail(400, { error: `Sending the work back refused: ${plan.refusedBecause}` });
		// ⭐ Read BEFORE the act moves them: the superseded units that were accepted with a work product — the ones whose file the act overwrites.
		const noticed = plan.replaced.filter(
			(r) => ACCEPTED_UNIT_STATES.includes(r.oldState) && acceptedWorkProductOf(r.oldId) !== undefined
		);
		const decisionId = mintUiId('dec');
		const err = runUnder(recovery, [
			...personsDecision(
				decisionId,
				'REPLAN',
				REPLACE_REACHED_WORK,
				// ⭐ L17b2 (D72; the lead's §16 (3)) — and, between the verdicts and the reach, the round's stage records in the stage's order.
				withRoundRecords(
					[pwuId, ...offer.rejected.map((v) => v.assessmentId), ...plan.replaced.map((r) => r.oldId).filter((id) => id !== pwuId)],
					1 + offer.rejected.length,
					roundStageRecordIdsOf(getEngine(), offer.rejected[0]?.assessmentId)
				),
				[...offer.consideredObservationIds, ...recurrences],
				// ⭐ The person's words, then the ruling that provides the replacement (`recovery-authority.ts`).
				wayBackRationale(rationale, REPLACE_REACHED_WORK_CITATION, recurrences),
				recovery?.sponsor
			),
			...plan.proposals.map((payload): Step => ['ProposePwu', PWU, payload.pwuId, payload]),
			...plan.decompositions.flatMap((d): Step[] => {
				const contractId = mintUiId('dcp');
				return [
					['ProposeDecomposition', 'DECOMPOSITION_CONTRACT', contractId, d],
					['ValidateDecomposition', 'DECOMPOSITION_CONTRACT', contractId, { disposition: 'VALID' }]
				];
			}),
			...plan.replaced.map(
				(r): Step => ['SupersedePwu', PWU, r.oldId, { supersedingWorkUnitId: r.newId, supersessionDecisionId: decisionId }]
			)
		]);
		if (err) return fail(400, { error: `Sending the work back refused: ${err}` });
		const notNoticed = await noticeSupersededWork(noticed, decisionId);
		return notNoticed === null ? { advanced: 'work-sent-back' } : { advanced: 'work-sent-back', supersededWorkNotNoticed: notNoticed };
	},

	// D79: Stop records the sponsor's choice against the current round. It starts no way back.
	stopSponsorRecovery: async ({ request, locals, params }) => {
		const act = sponsorActOf(locals);
		if (!act) return fail(403, { error: 'Only the admitted sponsor may record Stop.' });
		const form = await request.formData();
		const pwuId = str(form, 'pwuId');
		const roundId = str(form, 'roundId');
		const rationale = str(form, 'rationale');
		if (!rationale) return fail(400, { error: 'Give the reason for stopping this run.' });
		const offer = wayBackOffer(getEngine(), pwuId, WAY_BACK_STAGE_READERS);
		const recovery = sponsorRecoveryOf(act, offer, { undertakingId: params.id, roundId });
		if (!recovery) return fail(409, { error: SPONSOR_ROUND_REFUSED });
		const recorded = decisionRationale(rationale, 'Authority: the sponsor’s Stop on this rejected round (D79, REG-D-166).');
		// A second press with the same words finds the first press's Decision.
		const previous = stoppedSponsorDecisionOf(getEngine(), roundId, recorded);
		const decisionId = previous ?? mintUiId('dec');
		const stopped = previous
			? null
			: runUnder(recovery, personsDecision(decisionId, 'REJECTION', STOP_RUN, [pwuId, roundId], [], recorded, act.sponsor));
		if (stopped) return fail(409, { error: stopped });
		return { advanced: 'sponsor-recovery-stopped', sponsorStop: { pwuId, decisionId } };
	},

	// ── ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — design D74 to D76 with D85 and D87 (`REG-D-166` (3), (4); `REG-D-167` (2), (4); the lead's ruling (B)) — RUN
	// THE ASSURANCE STAGE AT A REJECTED SIGN-OFF ────────────────────────────────────────────────────────────────────────────────────────────────────
	//
	// ⭑ OFFERED ONCE PER ROUND, on a unit its declared reviews rejected whose round has no stage record yet (`assuranceStageOffer`); no rationale, since
	// it records no Decision and moves no state. ONE PRESS (`runAssuranceStage`): the narrative's chapter (D76), then the Hypothesizer in a copy of the
	// shared workspace (D74, D87), then — only on an open `KNOWN_FAILURE_RECURRENCE` recorded on the round — the Unsticking Agent (D75); each part
	// recorded, a part that fails recorded as failing, refused or not run, and the stage going on. ⛔ The sign-off is byte for byte as it was, and the
	// ways back stay offered whether or not the stage has run (package L17b2 puts the Historian and its rule in front of them).
	runAssuranceStage: async ({ request }) => {
		const pwuId = await pwuIdFrom(request);
		if (!pwuId) return fail(400, { error: 'Missing PWU.' });
		// ⭐ L17b2 — its deps now one form with the re-ask's (`stageDepsOf`), the Historian's assessment issued under the reviewer's credential.
		const done = await runAssuranceStage(pwuId, stageDepsOf(isTestMode()));
		if ('refusedBecause' in done) return fail(400, { error: `The assurance stage refused: ${done.refusedBecause}` });
		// ⭐⭐ L17c-2b — design D106 (1) (`REG-D-231` (1); `REG-F-677`) — a press whose ask of the Historian was not counted once (`askNotCounted`): answered
		// as refused, though its parts ran, its parts shown beside the words; the form reloads the page after it (`reloadAfterRefusal`).
		if (done.askNotCounted !== undefined)
			return fail(400, { error: `The assurance stage ran, and its ask of the Historian was not counted once: ${done.askNotCounted}`, stage: stagePartsSeen(done.parts) });
		return { advanced: 'assurance-stage', stage: stagePartsSeen(done.parts) };
	},

	// ── ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — design D73 (`REG-D-166` (6); the lead's ruling 7) — ASK THE HISTORIAN AGAIN ───────────────────────────
	//
	// ⭑ OFFERED where the round's Historian did not conclude once — INCONCLUSIVE, refused at its completion, or not run (`historianAgainByPwu`, the round's
	// rule) — with no rationale, since it records no Decision and moves no state, as the stage. ONE PRESS (`rerunHistorian`): the Historian's part again,
	// and the Unsticking Agent after it where its answer records a recurrence and the round has no step-back yet. ⭑ Not concluded twice, the page offers
	// no way back and says the sponsor decides; a third ask is refused.
	rerunHistorian: async ({ request }) => {
		const pwuId = await pwuIdFrom(request);
		if (!pwuId) return fail(400, { error: 'Missing PWU.' });
		const done = await rerunHistorian(pwuId, stageDepsOf(isTestMode()));
		if ('refusedBecause' in done) return fail(400, { error: `Asking the Historian again refused: ${done.refusedBecause}` });
		// ⭐⭐ L17c-2b — design D106 (1) (`REG-D-231` (1); `REG-F-677`) — and its ask not counted once: refused as the stage's press is, its parts shown.
		if (done.askNotCounted !== undefined)
			return fail(400, { error: `The Historian was asked again, and the ask was not counted once: ${done.askNotCounted}`, stage: stagePartsSeen(done.parts) });
		return { advanced: 'historian-asked-again', stage: stagePartsSeen(done.parts) };
	},

	// ── ABANDON — S-1 of ROADMAP-decision-subject-scope (REG-F-077) ──────────────────────────────────────────
	//
	// Abandonment is one of the three acts JPWB-DOC-001 §5.2 reserves to Governance BY NAME, and W-1 gave it a
	// guard (`resolveAbandonAuthorization`) that demands an EFFECTIVE `ABANDON` Decision NAMING this PWU at its
	// current semantic version. Measured before this action existed: `AbandonPwu` was dispatched NOWHERE in
	// `apps/rph-demo`, so that guard had no caller from the surface and the workbench could not perform an act
	// canon reserves — while REG-F-070's residue said the reachability limb was still open.
	//
	// THE SUBJECT IS DERIVED FROM THE ROW, never picked: `subjectObjectIds: [pwuId]`. That is the design's whole
	// answer to REG-F-077 — the authorization is sited next to the object it is about, so it cannot name an
	// object the professional is not looking at.
	//
	// ⚠ ATOMIC BY CONSTRUCTION, and `runSteps` is why that is not a slogan. Propose, approve and abandon go
	// through ONE `dispatchBatch`: a partial application would leave an EFFECTIVE abandonment authority attached
	// to a PWU that was never abandoned — a standing permission nobody asked for. SPEC-001-INV-14 already
	// requires multi-command actions here to be atomic; this is that rule applied to a governance act.
	//
	// ⚠ AND NO STALENESS CASE IS OFFERED OR TESTED, deliberately (DESIGN §4). `resolveAbandonAuthorization`
	// checks the pinned version against the PWU's current one, but `bumpSemanticVersion: true` exists at exactly
	// two sites — `decomposition.ts` and `intent.ts` — and NEITHER is in `pwu.ts`, so a PWU's semanticVersion is
	// 1 at creation and never moves. That conjunct is therefore INERT on this path and no test here may pretend
	// otherwise; only the promotion path (S-0) has subjects that can version.
	//
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-7 — D79, amended 2026-12-24 — A PERSON'S STEP IS ABANDONED BY THE SPONSOR ALONE, until it is accepted, for a reason
	// they give: the ABANDON Decision is theirs, so nobody else ends their step. ⛔ It was refused to every session, so a step the sponsor had rejected could
	// never be ended, nor the Undertaking that waits for it.
	abandonPwu: async ({ request, params, locals }) => {
		const form = await request.formData();
		const begun = sponsorActOf(locals);
		const pwuId = str(form, 'pwuId');
		if (!pwuId) return fail(400, { error: 'Missing PWU.' });
		const personUndertakingId = undertakingOfPersonLeaf(pwuId);
		const act = personUndertakingId === params.id ? begun : undefined;
		if (personUndertakingId !== undefined && !act) return fail(400, { error: PERSON_STEP_ENDS });
		const state = String(getObject(getEngine(), pwuId)?.workLifecycleState);
		if (act && signoffOver(state)) return fail(409, { error: `This step can no longer be abandoned: it is now ${state}. Reload the Undertaking.` });
		// ── ⭐ `JAN-EXEC` P7-6R R-1c — ABANDON FROM WAITING: the same path, the person's own rationale, and the waiting
		// step CANCELLED in the same batch, so the abandoned unit leaves no step waiting for a choice nobody will make.
		// ⭑ The Decision names what was refused and considers its observations (RD4), as a re-run's does. ⚠ Only for a unit
		// waiting after a refusal (its execution WAITING); any other unit abandons exactly as before.
		const waiting =
			getObject(getEngine(), pwuId)?.executionState === 'WAITING'
				? waitingStepOf(uiSession(), pwuId)
				: undefined;
		const typed = str(form, 'reason');
		if (waiting && !typed) return fail(400, { error: `Abandonment refused: ${RATIONALE_REQUIRED}` });
		if (act && !typed) return fail(400, { error: 'Say why this step is abandoned: your reason is recorded in your Decision.' });
		// ⭐ `P76F-A` A3 (RD4) — abandoning a WAITING unit is the person's recovery choice: their words, verbatim, then the ruling
		// that authorises it. ⭑ Any other unit abandons as before (S-1): its rationale is what was given, or the default.
		const reason = waiting
			? decisionRationale(typed, ABANDON_FROM_WAITING_CITATION)
			: typed || 'The work is no longer required.';
		const stopped = waiting ? stoppedUnitOf(uiSession(), pwuId) : undefined;
		const subjects = stopped?.ok
			? decisionSubjects(stopped.unit)
			: [pwuId, ...(waiting ? [waiting.planId] : [])];
		const considered = stopped?.ok ? stopped.unit.consideredObservationIds : [];
		const decisionId = mintUiId('dec');
		const err = runUnder(act, [
			[
				'ProposeDecision',
				'DECISION',
				decisionId,
				{
					decisionType: 'ABANDON',
					subjectObjectIds: subjects,
					selectedOption: 'Abandon this work unit',
					rationale: reason,
					// The session's own identity — `proposeDecision` refuses a declared authority that is not the
					// stamped issuer (REG-F-014), so this is the only value that can be correct.
					authority: act?.sponsor.actor ?? actingActor(uiSession()),
					consideredObservationIds: [...considered]
				}
			],
			[
				'ApproveDecision',
				'DECISION',
				decisionId,
				{
					selectedOption: 'Abandon this work unit',
					rationale: reason,
					consideredEvidenceIds: [],
					consideredObservationIds: [...considered],
					// STATED, NOT OMITTED. `{}` passes the pin-agreement predicate vacuously (it filters on
					// `pinned[id] !== undefined`); the true value makes it live. Fail-closed either way, because
					// this is CHECKED against the engine's own pin and can only cause a refusal — see S-0.
					subjectSemanticVersions: { [pwuId]: 1 }
				}
			],
			...(waiting
				? ([
						[
							'CancelExecutionStep',
							'EXECUTION_PLAN',
							waiting.planId,
							{
								stepId: waiting.stepId,
								reason: `Abandoned under the person’s Decision ${decisionId} (REG-D-104 (1)).`
							}
						]
					] satisfies Step[])
				: []),
			[
				'AbandonPwu',
				PWU,
				pwuId,
				{ abandonmentDecisionId: decisionId, reasonCode: 'NO_LONGER_REQUIRED' }
			]
		]);
		if (err) return fail(400, { error: `Abandonment refused: ${err}` });
		return { advanced: 'abandoned' };
	},

	// ── REJECTION, WHICH CITES A FINDING IT DID NOT MAKE (S-1b / B-3) ──────────────────────────────────────────
	//
	// §8.2: "UNDER_ASSURANCE --Blocking finding--> REJECTED". `RejectPwu` demands BOTH an EFFECTIVE REJECTION
	// Decision naming this PWU **and** a stored ASSURANCE_OBSERVATION of BLOCKING/CRITICAL severity whose
	// subjectObjectIds include it — and the engine reads severity off the STORED OBSERVATION, never off this
	// payload.
	//
	// ⚠ WHAT THIS ACTION DELIBERATELY DOES NOT DO IS MINT THAT OBSERVATION. It could: three commands in one batch
	// would satisfy the gate and go green. That is manufacturing the guard's own input (REG-F-022 Gate A), and it
	// is the reason S-1b was deferred twice rather than shortcut. The finding is recorded EARLIER, by
	// `recordBlockingFinding`, as an assurance act in its own transaction — and this action FINDS it.
	//
	// The Decision IS minted here, atomically with the rejection, for S-1a's reason: an EFFECTIVE rejection
	// authority left standing is a permission to close someone's work later, and nothing in this surface would
	// show it. The FINDING outlives the rejection (it is the record of WHY); the AUTHORITY does not outlive its
	// use. That asymmetry is the design, not an inconsistency.
	//
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-7 — D79, amended 2026-12-24 — AND NEVER ON A PERSON'S STEP: where its declared reviews had rejected it, this ended
	// the step on the ordinary session's word, and the sponsor's Stop and ways back went with it.
	rejectPwu: async ({ request }) => {
		const form = await request.formData();
		const pwuId = str(form, 'pwuId');
		if (!pwuId) return fail(400, { error: 'Missing PWU.' });
		if (undertakingOfCurrentPersonLeaf(pwuId) !== undefined) return fail(400, { error: PERSON_STEP_ENDS });
		const observationId = str(form, 'observationId');
		// FAIL-CLOSED ON THE SURFACE TOO. The engine would refuse an empty list, but a form that posts one is a
		// form offering an act it knows cannot be performed — REG-F-106's defect in miniature.
		if (!observationId)
			return fail(400, {
				error:
					'Rejection must cite the blocking finding it rests on — record the finding first (§8.2 "Blocking finding").'
			});
		const reason = str(form, 'reason') || 'A blocking finding stands against this work.';
		const decisionId = mintUiId('dec');
		const err = runSteps([
			[
				'ProposeDecision',
				'DECISION',
				decisionId,
				{
					decisionType: 'REJECTION',
					subjectObjectIds: [pwuId],
					selectedOption: 'Reject this work unit',
					rationale: reason,
					authority: actingActor(uiSession()),
					// The decision CITES the finding it rests on. `consideredObservationIds` is what makes the
					// governance act traceable to the assurance judgement that prompted it, rather than an
					// assertion that happens to coincide with one.
					consideredObservationIds: [observationId]
				}
			],
			[
				'ApproveDecision',
				'DECISION',
				decisionId,
				{
					selectedOption: 'Reject this work unit',
					rationale: reason,
					consideredEvidenceIds: [],
					consideredObservationIds: [observationId],
					subjectSemanticVersions: { [pwuId]: 1 }
				}
			],
			[
				'RejectPwu',
				PWU,
				pwuId,
				{
					rejectionDecisionId: decisionId,
					blockingObservationIds: [observationId],
					reasonCode: 'BLOCKING_FINDING'
				}
			]
		]);
		if (err) return fail(400, { error: `Rejection refused: ${err}` });
		return { advanced: 'rejected' };
	}
};
