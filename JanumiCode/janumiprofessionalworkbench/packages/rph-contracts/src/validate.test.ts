import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ObjectEnvelopeSchema } from './envelopes.js';
import { buildContractRegistry, schemaId, validateAgainst } from './validate.js';

describe('validate', () => {
	it('returns the typed value on success', () => {
		const r = validateAgainst(
			z.strictObject({ a: z.string() }),
			{ a: 'x' },
			{ correlationId: 'c1' }
		);
		expect(r.ok).toBe(true);
		if (r.ok) expect(r.value.a).toBe('x');
	});

	it('yields RPH_VALIDATION_SCHEMA_FAILED with structured issues on failure', () => {
		const r = validateAgainst(
			z.strictObject({ a: z.string() }),
			{ a: 1, b: 2 },
			{ correlationId: 'c1' }
		);
		expect(r.ok).toBe(false);
		if (!r.ok) {
			expect(r.error.code).toBe('RPH_VALIDATION_SCHEMA_FAILED');
			expect(r.error.correlationId).toBe('c1');
			const issues = (r.error.details as { issues: unknown[] }).issues;
			expect(issues.length).toBeGreaterThan(0);
		}
	});

	it('registry validates by id and rejects unknown ids', () => {
		const reg = buildContractRegistry();
		const envId = schemaId('object', 'ObjectEnvelope');
		expect(reg.has(envId)).toBe(true);
		expect(reg.get(envId)).toBe(ObjectEnvelopeSchema);
		const bad = reg.validate('urn:janumi:rph:schema:object:Nope:1', {}, { correlationId: 'c1' });
		expect(bad.ok).toBe(false);
	});

	it('registers envelope + enum + object + command + event schemas', () => {
		// 8 envelope/primitive + 72 enums + 21 objects + 65 commands + 117 events = 283
		// (+3 objects PROFESSIONAL_WORK_ARCHITECTURE / PWU_TYPE / UNDERTAKING; +8 PWA-authoring commands +8 events —
		// the RPH-DOC-010 PWA-authoring context; then +3 DRAFT-authoring commands EditPwa/EditPwuType/RemovePwuType
		// +3 events; then +1 DeletePwa command +1 PwaDeleted event — PWA discard/soft-delete; then +1
		// AUTHORING_CONVERSATION object +1 AppendConversationEntries command +1 ConversationEntriesAppended event —
		// the durable event-sourced authoring conversation, governed-stream precursor; then +1 CreateAssurancePolicy
		// command +1 AssurancePolicyCreated event — the assurance-floor policy create path (guide §8.9). The
		// authoring-plane AUTHORING_ASSESSMENT object + its 3 faithfulness commands/events were RETIRED in favor of
		// the canonical de minimis assurance floor (recorded ASSURANCE_ASSESSMENT/OBSERVATION); see OPEN-QUESTIONS)
		// then +1 CardinalityCode enum — per-child composition cardinality (M1/M+/C1/C+) for the PWA Work
		// Architecture View (§11.7.2); the PermittedChildRule helper is a sub-type, not a registry entry.
		// then +4 assurance-policy lifecycle commands (Edit/Supersede/Suspend/Activate AssurancePolicy) +4 events —
		// full authorable policy lifecycle for the PWA Designer's policy manager (§8.9/§17; floor policies locked).
		// then +1 RecordArtifact command +1 ArtifactRecorded event — the Artifact lifecycle. ARTIFACT was already
		// one of the 21 registered objects, but as a bare envelope with zero fields, and NOTHING could create one
		// while DOC-007 §16.1/§16.2 both carry `outputArtifactIds`. Fields transcribed from DOC-009 §18.1 (the
		// ratified `create table artifacts`); the command/event are authored under the 2026-07-16 grant.
		// then +1 AssuranceIndependenceViolated event (Increment I2) — the ratified §30 ASSESSING→INDEPENDENCE_VIOLATION
		// arrow made reachable when completeAssuranceAssessment's independence check fails; payload authored under §0.3
		// (CompleteAssuranceAssessment gained a `producer` FIELD, not a new command, so no command was added).
		// then +1 SubmitEvidenceForAssessment command +1 AssuranceEvidenceReceived event (Increment Q) — the §32
		// evidence sub-lifecycle that makes §38 "missing evidence" a real required−received fold. Ratified NAMES
		// (DOC-004 §32/§31); schemas authored under §0.3 (§31 L1783-1785: "ratified names ... schematized nowhere").
		// then +2 AssertObligation/AssertConstraint commands +2 ObligationAsserted/ConstraintAsserted events —
		// the first-class Obligation/Constraint object plane (JAN-ROADMAP-001 W1 gate G1 condition C1: WP-1-005's
		// "material obligations SHALL become first-class traceable objects"); then +1 ProposeRecomposition command
		// +1 RecompositionProposed event — the RecompositionContract mint (WIRE-3a). The RecompositionConflict
		// helper is a sub-type, not a registry entry. (+6 → 303.)
		// then +1 ExpireAssumption command (W3-INC-2 / WP-3-008) — instantiates the Assumption expiry transition so
		// the kernel canAuthorizeNewWork (RPH-ASM-006) becomes reachable at ApproveExecutionPlan. The AssumptionExpired
		// event already existed (no new event). (+1 → 304.)
		// then +4 for JAN-IRP capability C7 (durable RPH coordination object): +1 HarnessStatus enum, +1
		// RecursiveProfessionalHarness object (22nd object type), +1 ProposeHarness command, +1 HarnessProposed
		// event. (RECURSIVE_PROFESSIONAL_HARNESS is a new VALUE on the existing ProfessionalWorkObjectType enum, not
		// a new enum entry.) (+4 → 308.)
		// then +1 ExecutionBoundary enum (JAN-PRPWA-DS-001 STD-2 / DWP-02) — the INTERNAL/DELEGATED_EXTERNAL boundary
		// annotation on PwuType. The BoundaryContract sub-type (STD-3) is a helper, NOT a registry entry (like
		// RecompositionConflict above); the two new PwuType fields + two command-payload fields add no schemas. (+1 → 309.)
		// then +4 for JAN-EXECPLAN-DR-002 DWP-01 (plan-terminal lifecycle, Tier 3 / 3A): +2 commands
		// (CompleteExecutionPlan, FailExecutionPlan) + +2 events (ExecutionPlanCompleted, ExecutionPlanFailed) —
		// AUTHORED under the standing 2026-07-16 execution grant (states + §20.1 condition ratified; shapes not). (+4 → 313.)
		// then +1 for DWP-02 (supersession): +1 command SupersedeExecutionPlan (REUSES the existing
		// ExecutionPlanSuperseded event — no new event). (+1 → 314.)
		// then +2 for JAN-EXECPLAN-DR-003 3C-iii (step interpreter): +2 commands (SkipExecutionStep,
		// CancelExecutionStep). Their events (ExecutionStepSkipped / ExecutionStepCancelled) PRE-EXISTED, and the
		// optional `reason` field added to ExecutionStepCancelled is a field on an existing event — neither adds a
		// registry id. (+2 → 316.)
		// then +1 for JAN-EXECPLAN-DR-004 DWP-01 (Tier 3C-ii): +1 enum TransitionType. ExecutionTransition changed from
		// an opaque placeholder (z.record) to a full strictObject helper (same schema id, no delta); conditionExpression
		// stays opaque z.unknown (the grammar is hand-authored in rph-domain, not vocab-generated). (+1 → 317.)
		// then +2 for JAN-EXECPLAN-DR-004 DWP-03 (BRANCH/prune): +1 command PruneExecutionStep + +1 event
		// ExecutionStepPruned (a system prune of a not-taken branch arm to SKIPPED). (+2 → 319.)
		// DR-004 DWP-04 (Tier 3C-ii): EnterExecutionStepWait + ResolveExecutionStepWait commands and the MINTED
		// ExecutionStepWaitResolved event — the WAITING state and its RUNNING resume become reachable and replayable
		// (ExecutionStepWaiting already existed with no command able to emit it). (+3 → 322.)
		// then +1 for JAN-REVREM RW-7 (N-8): +1 enum PruneCause, discriminating prune provenance so a DEAD_PREDECESSOR
		// cut is distinguishable from a BRANCH_DECISION one — and from a waived skip, which was the finding. No new
		// command or event: ExecutionStepPruned gains three payload fields, which do not carry their own registry ids.
		// (+1 → 323.)
		// then +4 for REG-F-021 increments 1-2 (the ratified §30 assessment lifecycle): +2 commands
		// SelectAssuranceEvaluator + BeginAssuranceAssessment (DOC-004 §32 names both; the READY -> ASSESSING arrow
		// is two acts and only the second advances), +2 events AssuranceEvaluatorSelected + AssuranceEvidenceRequired
		// (§31 names both). No delta from the AssuranceAssessmentRequested payload CORRECTION in the same increment —
		// dropping `evaluator`/`disposition` and adding `assessmentId`/`subjectSemanticVersions` changes fields on an
		// existing event, which carries no registry id of its own. (+4 → 327.)
		// then +2 for REG-F-021 residual R-1: +1 command CancelAssuranceAssessment + +1 event
		// AssuranceAssessmentCancelled. The ARROW they drive is ratified (DOC-004 §30 `ANY ACTIVE → CANCELLED`, one
		// of six alternate transitions, the only one the transcription dropped because its from-state is quantified);
		// the NAMES were authored when added, since §32 named no cancel command and §31 no cancel event. (+2 → 329.)
		// RATIFIED 2026-08-05: the corpus was amended instead of the annotation left standing — §30 declared
		// `ANY ACTIVE → CANCELLED`, an ARROW WITH NO TRIGGER, and §31/§32 now name the event and command it
		// already required (authored clarification, §0.3 grant).
		// +1 → 330: ExecutionFailureClass, minted 2026-08-05 from RPH-DOC-002 §36.2's seven prose items when
		// REG-E-025 was ratified (REG-F-026 group (c)).
		// +11 → 341: the validator registry (REG-E-024(c)) — VALIDATOR_REGISTRY_ENTRY, three §35 enums
		// (ValidatorRegistryStatus / CostClass / LatencyClass), five commands and five events, less the two
		// helper shapes that resolve rather than register.
		// 341 -> 343 (2026-08-06, REG-D-024): `RecordClaimAssessmentPayload` and `ClaimUnderAssessmentPayload`.
		// 343 -> 345 (2026-08-08, REG-F-069): `FalsifyAssumptionPayload` and `DiscloseAssumptionPayload`. Both
		// COMMANDS are authored; both EVENTS were already ratified and already registered — `AssumptionFalsified`
		// was the only member of RATIFIED_EVENT_PAYLOADS no handler emitted. The pair is indivisible: without
		// DiscloseAssumption every source state of FALSIFIED is unoccupiable, so the falsification command would
		// have registered, scored COVERED by the C-0 arrow census, and been unable to fire.
		// 345 -> 347 (2026-08-09, JAN-PWUWP W-1 under REG-D-029): `AbandonPwuPayload` and `RejectPwuPayload`.
		// The two acts JPWB-DOC-001 §5.2 reserves to Governance finally have the semantically named commands
		// PER-3 requires; their authority guards moved off the generic setter onto them.
		// 347 -> 348 (2026-08-09, JAN-PWUWP W-4.5): `BaselinePwuPayload`. BASELINED is a declared TERMINAL
		// state with ratified RPH-PWU-010 over it and had NO command able to reach it — promoteBaseline
		// advances the Baseline, never the PWU.
		// 348 -> 351 (2026-08-09, JAN-PWUWP W-5): `BlockPwuPayload`, `EscalatePwuPayload` and
		// `PwuEscalatedPayload`. THREE, not two — `PwuEscalated` is the first PWU lifecycle event in this
		// programme authored from scratch; every other one already existed with no emitter.
		// 351 -> 352 (2026-08-13, REG-F-131): `SupersedeIntentPayload`. ONE, not two — the EVENT payload
		// `IntentSupersededPayload` has existed since the vocab was written, ratified and unemitted, because the
		// corpus named the event and the six arrows into SUPERSEDED but no command to reach them. Only the
		// COMMAND shape is new, and only its NAME is authored.
		// 352 -> 354 (2026-08-16, JAN-PWUWP W-5.5 / REG-D-043): `UnblockPwuPayload` and `PwuUnblockedPayload`.
		// TWO, and both are new for the same reason: unlike BLOCKED and ESCALATED, whose events the corpus had
		// already named, the corpus names no recovery event at all — REG-F-083 declined to author one precisely
		// because the ACT was unruled. The sponsor ruled it (REG-D-043), so both shapes are authored together.
		// ⚠ `blockedFrom` on `PwuBlocked` adds NO id: it is a field on an existing payload, not a new contract.
		// 354 -> 356 (2026-08-21, REG-D-044 / S-1a): `AcceptRecompositionPayload` and
		// `RecompositionAcceptedPayload` — the command that drives RecompositionContract.status
		// COMPOSABLE->SATISFIED, the arrow that had no driver and therefore blocked REG-F-085.
		// 356 -> 360 (2026-08-21, REG-D-044 S-1b): `BeginPwuRecompositionPayload`,
		// `CompletePwuRecompositionPayload`, `PwuRecompositionBegunPayload`, `PwuRecomposedPayload`. +4
		// rather than +2 because BOTH commands mint a new event shape; a command reusing an existing
		// payload moves this by less (REG-F-131's `IntentSupersededPayload` moved it by 1).
		// 360 -> 363 (2026-08-30, JAN-SLICE-SWP-02a / REG-D-046 Ruling 2): `DeferralObject`,
		// `DeferScopePayload`, `ScopeDeferredPayload`. +3 and not +4 — one object schema plus a command/event
		// pair that mint one payload shape each, which is the same arithmetic the S-1b note above records.
		// 363 -> 380 (2026-08-31, JAN-SLICE-SWP-05 / REG-D-046 Ruling 2): the W7 product-behavior plane.
		// +17, and the arithmetic is DERIVED rather than read off the failure: FIVE object schemas
		// (`ActorObject`, `CapabilityObject`, `UserJourneyObject`, `ScenarioObject`, `RequirementObject`),
		// TWO enum schemas (`RequirementType`, `ScenarioClass`), and FIVE command/event pairs minting one
		// payload shape each = 10. 5 + 2 + 10 = 17, the same per-pair arithmetic the S-1b and SWP-02a notes
		// above record. A different number would mean something else moved — an enum I did not intend to add,
		// or a payload shape silently reused — and is a finding, not a pin to bump.
		// 380 -> 383 (2026-09-03, JAN-MXR / REG-D-055): `ModelExchangeSchema`,
		// `RecordModelExchangePayloadSchema`, `ModelExchangeRecordedPayloadSchema`. +3 — one object schema plus a
		// command/event pair minting one payload shape each, the SAME arithmetic as SWP-02a above.
		// ⚠ DERIVED, NOT READ OFF THE FAILURE, because the note above says a different number is a finding: the
		// registry was built and filtered, and it returns EXACTLY three `ModelExchange`-matching ids — the object,
		// the command and the event — so the delta is fully accounted for.
		// ⭑ AND +3 RATHER THAN +4 IS THE LOAD-BEARING PART. `MODEL_EXCHANGE` is a new member of the EXISTING
		// `ProfessionalWorkObjectType` enum, not a new enum schema, so it adds no id (contrast SWP-05's +2 for
		// two genuinely new enums). The four new helper sub-types add none either — helpers are inlined into the
		// schemas that use them and were never registry entries, which is why SWP-05's derivation counts objects,
		// enums and payload shapes and nothing else.
		// 383 -> 386 (2026-09-06, JAN-CTXPOL / ICP-04, sponsor grant D-1): `ContextAssemblyPolicySchema`,
		// `CreateContextAssemblyPolicyPayloadSchema`, `ContextAssemblyPolicyCreatedPayloadSchema`. **+3** — one
		// object schema plus a command/event pair minting one payload shape each, the SAME arithmetic
		// MODEL_EXCHANGE used above.
		// ⭑ DERIVED, NOT READ OFF THE FAILURE, as the note above demands: the registry was built and filtered
		// and returns EXACTLY those three ids, so the delta is fully accounted for.
		// ⭑ AND +3 RATHER THAN +5 IS THE LOAD-BEARING PART. `CONTEXT_ASSEMBLY_POLICY` is a new member of the
		// EXISTING `ProfessionalWorkObjectType` enum, so it mints no enum id; `ContextSourceRule` is a helper
		// sub-type, inlined into the schemas that use it and never a registry entry.
		// ⚠ THIS WARRANT REPLACES ONE THAT WAS STALE WITHIN THE HOUR. An earlier version said '+1 … the pair is
		// the next increment', written when only the object existed. The pair landed in the same slice, so the
		// number AND its reasoning were corrected together — a pin whose warrant describes a different change
		// is worse than an unexplained pin, because it reads as verified.
		// 386 -> 388 (2026-09-20, JAN-CRITREAD L3 / CB-02): `RecordCriterionResultPayloadSchema` and
		// `AssuranceCriterionEvaluatedPayloadSchema`. **+2** — a command/event pair minting one payload shape
		// each, and NO object schema, because this command records a fact onto an EXISTING aggregate rather than
		// minting one (the whole reason it is modelled on `submitEvidenceForAssessment` rather than on
		// `recordAssuranceObservation`, which mints an `ASSURANCE_OBSERVATION`).
		// ⚠ DERIVED, NOT READ OFF THE FAILURE, as the notes above demand: the registry was built and filtered,
		// and it returns THREE matching ids — `enum:CriterionResultOutcome`, `command:RecordCriterionResult`,
		// `event:AssuranceCriterionEvaluated` — of which the ENUM PRE-EXISTED. So the delta is fully
		// accounted for at +2.
		// ⭐ AND +2 RATHER THAN +3 IS THE LOAD-BEARING PART, because it proves a design decision rather than
		// merely counting: the payload's `result` field is declared with `enumRef: CriterionResultOutcomeSchema`,
		// deriving DOC-007 §20.1's ratified vocabulary instead of restating it. Had it minted its own enum the
		// delta would be +3 — so this arithmetic is the check that canon's enum was reused, not copied.
		// 388 -> 389 (2026-09-23, JAN-CRITREAD J1-1a / REG-D-071 Q4): +1 enum `StipulatedCriterionResult`. The
		// `stipulated` field it types is added to TWO payloads (`RecordCriterionResult`, `AssuranceCriterionEvaluated`)
		// and payload fields carry no registry ids — the same arithmetic as `PruneCause` above (+1 enum, three
		// fields, no new command or event). ⭑ AND +1 RATHER THAN +2 OR +3 IS THE CHECK THAT MATTERS: form D adds a
		// field BESIDE `result` and leaves ASR-9's five-valued `CriterionResultOutcome` untouched; had a sixth
		// outcome been minted (form A, the canon amendment), `CriterionResultOutcome` would have changed instead.
		// L17c-7 adds one Baseline Acceptance confirmation command and its recorded event.
		expect(buildContractRegistry().ids()).toHaveLength(391);
	});
});
