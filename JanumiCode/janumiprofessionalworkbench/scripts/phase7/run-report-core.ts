// ⭐ `JAN-EXEC` Phase 7, P7-2 D9 (DESIGN-the-live-end-to-end-run.md §1, §2, §6 P7-2, P7-3, P7-4d/f/g) — THE RUN REPORT,
// DECIDED AS PURE FUNCTIONS OVER THE ROWS THE ARCHIVED STORES HOLD. `run-report.ts` opens the stores read-only, reads the
// lane's own files and writes what this module returns; nothing here touches a file, a clock or a store.
//
// What it decides, each from the record and never from the page:
//   · §1's MATRIX — the four model-run phases at stages 3 to 8, and whole-run rows for stages 1, 2 and 7, the root in
//     stage 7. ⛔ A cell holds exactly one of §1's five values, and a `broke` that no register entry names is marked so
//     (`unregistered`). ⚠ A cell this report cannot decide is left OPEN, `null`, and names who decides it — stage 6 is
//     P7-4's checks, a review that concluded against the work is the adjudication's (P7-4f), and runs the archive
//     cannot count (K5) are a person's — rather than being given one of the five on a guess. ⛔ A unit whose Begin &
//     Execute outlasted the lane's allowance (D4) is read as cut there, never from its mid-unit archive as if it ended;
//     ⭐ E12's re-review F1 — and one whose sign-off act outlasted its bound, at stage 7, the act and its bound named.
//     ⭐ In half B the phases are the agent's, and a root that declares MODEL is one of them, at stages 3 to 8 too (the
//     lead's delegated decision of 2026-10-15, to be registered). ⭐ R3-B F6 (the lead's round-3 item 6) — and so is a root
//     whose type cannot be read, its cells failed closed: broke, or not determined, each with why (`failedClosed`).
//   · THE PAIRING (§2 stage 8; `REG-F-433`) — every Reasoning Review of an execution-plane subject, paired with the
//     ASSURANCE-plane call that concluded it: answered, no response, refused (a substitute, or a failed repair), no
//     answer recorded, or not pairable when its subject had more than one floor run. A deterministic floor policy and a
//     sign-off are listed as making no model call BY DESIGN — never as "no answer recorded". ⭐ P7-6 B7: each review is
//     joined to ITS OWN floor run's calls by the run's token, so a re-reviewed subject is paired review by review; only a
//     record with no token falls back to the subject, and keeps its refusal. ⭐ P7-6 B2: an I5 chain whose criterion repair
//     added nothing concluded on its FIRST reply, `REG-F-552`'s case — never a failed repair nor a no response.
//   · THE AUDIT (P7-3) — each hand act the log can show, the forbidden six first. ⛔ A hand completion is ANY step
//     success that is not one of Begin & Execute's two shapes (the critic's corrected rule: an operator completion that
//     names ONE output carries neither of the markers the maps first listed).
//   · REVIEWER CALLS — a lower bound; the 14 DECLARED VERDICTS, ~~each vacuous by construction (`REG-F-523`)~~ ⭐ E2: each read
//     from its recorded criterion results — as intended when every criterion is answered and its verdict is the one they
//     give (`REG-D-110` (3); design B8), a pre-E2 sign-off's still vacuous by construction; the
//     ADJUDICATION TABLE's rows with the classification left for a person (P7-4f); and the per-command RE-RUN MANIFEST
//     v1, exactly as `rerun-commands.ts` reads it (P7-4d).
//
// ⛔ NOTHING HERE QUOTES CONTENT. A model's answer, a command's output and a reviewer's prose stay in the archive (design
// §10; `REG-F-521` W-3): the report carries ids, states, counts, hashes and storage keys, and the CLI scans everything it
// writes for the account name and absolute paths before writing a byte (`REG-F-536`).
import { createHash } from 'node:crypto';
import { posix } from 'node:path';
import { PwuSupersededPayloadSchema } from '@janumipwb/rph-contracts';
// ⭐ E2 (design B8) — the kernel's own ladder, so "the verdict the answers give" is decided by the rule the sign-off computes
// it with (`declared-policy-signoff.ts` `verdictOf`), never a restated copy of it. Pure, store-free. ⚠ E12's re-review F5 —
// save the one limb `verdictOf` applies before the ladder, a review that answered no criterion, which `judgedVerdict` restates.
import { BLOCKING_SEVERITIES, dispositionFromFindings } from '@janumipwb/rph-assurance';
// ⭐ R3-B F3 — the kernel's own reading of the policies a unit declares, for half B's count of declared verdicts. Pure.
import { declaredAssurancePolicyIds } from '@janumipwb/rph-domain';
import { HISTORIAN_VALIDATOR_ID } from '@janumipwb/rph-application';
import { effectiveParentId, isCurrentUnit, liveEndOf, successorLinkOf } from '@janumipwb/rph-projections';
import {
	LANE_BUDGET,
	PHASE7_NEGATIVE_CONTROL_RESERVE,
	PHASE7_PAID_LIMIT,
	PHASE7_PRIOR_CALLS_VARIABLE,
	PHASE7_REVIEWED_COMMANDS,
	PHASE7_UNIT_REVIEWER_CALLS
} from '../../apps/rph-demo/e2e-live-exec/lane-config.js';
// ⭐ P5 package A (F1) — the one reading of a reply the tool ended at the model's output-token limit, from a stored
// record. Pure: it loads no reviewer. ⭐ L17b4 — design D93 (the lead's §13.3 (b)) — and the name a failed devin call's record gives such a cut
// (`OUTPUT_LIMIT_NAME`), which the truncation class quotes: ~~`import { outputLimitOf } from '../../apps/rph-demo/src/lib/server/tools/output-limit.js';`~~
import { OUTPUT_LIMIT_NAME, outputLimitOf } from '../../apps/rph-demo/src/lib/server/tools/output-limit.js';
// ⭐⭐ Package Z2a — D51 — the decision model's requests, known by their identity. ⚠ A pure module.
import { isDecisionModelExchange } from '../../apps/rph-demo/src/lib/server/assurance/decision-model-request.js';
// ⭐⭐ Package L9 — D64 — the variant sentence, the product's own text, and the cut's own sentence rule. ⚠ Pure modules.
import { sentences } from '../../apps/rph-demo/src/lib/server/assurance/review-cuts.js';
import { REVIEW_SECTION_TEXT } from '../../apps/rph-demo/src/lib/server/assurance/review-section.js';
// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2 — row 33 (`REG-F-677`; the lead's §8.3 rulings 5 and 6, §8.4 ruling 15) — the stage records and each
// round's asks of the Historian, read from the store's rows by the rule's own readers, and read as the rule reads them, by its own case
// (`historianAsksCase`); ⭐ §8.6 ruling 19 — and whether the Historian gave a reason, by the one definition the page's statement uses too
// (`historianReasonOf`). ⚠ A pure module: it loads no engine.
import {
	historianAsksCase,
	historianAsksOfRows,
	historianReasonOf,
	STAGE_PART,
	stageRecordsOf,
	type HistorianAsksCase,
	type StageRecord
} from '../../apps/rph-demo/src/lib/server/assurance/assurance-stage-rows.js';
import type { EarlierAttemptRead } from '../../apps/rph-demo/src/lib/server/execution/earlier-attempt-record.js';
import { HISTORIAN_POLICY_ID, KNOWN_FAILURE_RECURRENCE } from '../../apps/rph-demo/src/lib/server/assurance/assurance-stage-roles.js';
import { scanText } from './archive-scan.js';
import { isPersonStep } from '../../apps/rph-demo/src/lib/server/execution/person-step.js';
import {
	personCompletionKey,
	policyBefore,
	qualifyPersonDecision,
	type PerformedPersonDecision,
	type SponsorIssuer,
	type VerifyPersonCandidate
} from './person-decision-reader.js';
// ⭐ P5 package B (F5) — the causes the archive's K5 check names, in the words it writes them (`run-archive.ts`).
import { K5_JOIN_CAUSE, K5_STOP_CAUSE } from './k5-causes.js';
import {
	PHASE7_DESIGN,
	PHASE7_E2E,
	PHASE7_IMPLEMENTATION,
	PHASE7_REQUIREMENTS,
	PHASE7_ROOT,
	PHASE7_PWA,
	type Phase7TypeDeclaration
} from './pwa-content.js';
// ⭐ E3 (C2, C5) — half B's units, read from the published PWA in the tree's order, and its authoring floor.
import {
	acceptedState,
	floorDispositions,
	treeAgainstPlan,
	TURN_SETTLED,
	unitsInTreeOrder,
	type FloorDisposition
} from './half-b.js';
import {
	MANIFEST_VERSION,
	manifestProblems,
	type CommandManifest,
	type EvidenceVerdict,
	type RecordedCommand,
	type UnitTree
} from './rerun-commands.js';

// ── WHAT THE PRODUCT WRITES, RESTATED — each held to its source by `verif/phase7-run-report.test.ts` ─────────────────

/** The floor's three policies, in the plan's order (`rph-assurance` `deMinimisFloorPlan`). */
export const FLOOR_POLICIES = [
	'floor.schema-invariant',
	'floor.identity-provenance',
	'floor.reasoning-review'
] as const;

/**
 * ⭐⭐ Package L5 — design D57 — the finding code of a validator that did not execute (`validators.ts`). D52's bounds refuse a
 * review with it before any call, its statement saying why (`reasoning-review-validator.ts`, `sectionOverBoundStatement`).
 */
export const VALIDATOR_EXECUTION_FAILED = 'VALIDATOR_EXECUTION_FAILED';
export const REASONING_REVIEW = 'floor.reasoning-review';
/** The demo sign-off's policy (`assurance/demo-policy.ts` `DEMO_POLICY_ID`), created by the first Record Assurance. */
export const DEMO_POLICY_ID = 'pol_01ARZ3NDEKTSV4RRFFQ69GDEM0';
/** The finding code Record Blocking Finding records (`DEMO_FINDING_CODE`). */
export const DEMO_FINDING_CODE = 'DEMO_UNFIT';
/** ~~The declared-policy sign-off's validator~~ ⭐ E2 — the PRE-E2 sign-off's validator (`declared-policy-signoff.ts`
 *  `DEMO_REVIEW_VALIDATOR_ID`): a record made before the declared policies were judged carries it, and reads vacuous. */
export const DECLARED_SIGNOFF_VALIDATOR = 'workbench.independent-review';
/**
 * ⭐ R3-A F2 (the lead's delegated decision of 2026-10-16, registered as REG-D-114 (12)) — the id a REPLAYED declared verdict
 * is recorded under (`declared-policy-review.ts` `REPLAY_DECLARED_REVIEW_VALIDATOR_ID`), as the floor's replayed review has one
 * of its own: a declared verdict, and never one the model reviewer made in the run the report reads.
 */
export const REPLAYED_DECLARED_REVIEW_VALIDATOR = 'replay.declared-policy';
/**
 * ⭐⭐ `JAN-EXEC` Phase 7 completion E2 (`REG-F-523`; `REG-D-110` (3)) — THE VALIDATORS A DECLARED VERDICT IS RECORDED UNDER
 * NOW: the model reviewer, the gate lane's stand-in, a refused selection, and a policy nobody reviewed
 * (`declared-policy-review.ts`, `declared-policy-signoff.ts`) — ⭐ R3-A F2: and a replay of the model reviewer's.
 * ⛔ RESTATED, NOT IMPORTED: those modules load the reviewer's chain, which reads tool variables at load (`REG-D-072` D12);
 * `verif/phase7-run-report.test.ts` holds each to its source. ⚠ The first is the LIVE model reviewer's, the one the
 * UNIT_PURPOSE caveat counts as the model reviewer's reviews (`unitPurposeCaveat`); a replayed one is never counted with it.
 */
export const DECLARED_REVIEW_VALIDATORS = [
	'reviewer.declared-policy',
	'standin.declared-policy-review',
	'declared-policy-review.unconfigured',
	'declared-policy-review.missing',
	REPLAYED_DECLARED_REVIEW_VALIDATOR
] as const;
/** Begin & Execute's root completion (`undertakings/[id]/+page.server.ts`, the TRANSFORMATION path's detail). */
export const ROOT_COMPLETION_DETAIL =
	'Demo lifecycle step: it demonstrates the execution axis and authors no artifact.';
/** The page's hand completion with no output (`completeStep`'s `noOutputResult.detail`). */
export const OPERATOR_COMPLETION_DETAIL = 'Operator completed the step without naming a produced output.';
/** The page's hand failure, when the operator gives no reason (`failStep`'s default `failureReason`). */
export const OPERATOR_FAILURE_REASON = 'Operator marked the step failed.';
/** ⭐ E2 — the operator's actor id (`identity.ts`, the session principal): a declared verdict naming it as producer is
 *  `REG-F-514`'s shape on a model unit. */
export const OPERATOR_ACTOR_ID = 'local-professional';
/** The model path's executor, as Begin & Execute names it (`executionProvenance.executedBy.displayName`). */
export const MODEL_EXECUTOR_NAME = 'Execution model';
/** Every evidence object of a unit carries this scope, and nothing else ties it to the unit (`+page.server.ts`). */
export const EVIDENCE_SCOPE_PREFIX = 'commands run by the executing model for work unit ';
/** The scope of the commands an assurance stage's helper ran, recorded as a unit's are (`stage-helper-run.ts`). */
export const STAGE_HELPER_SCOPE_PREFIX = "commands run by the assurance stage's ";
/**
 * ⭐ P7-6 I5 (`p76-fix-c` C1) — THE MARKER E-5's detail OPENS WITH on every reply that PARSED and answered no criterion: the
 * try that requested the criterion repair, and a criterion repair that answered none either (`reasoning-review-validator.ts`
 * `NO_CRITERION_ANSWERED`, `P76F-A` A2; held equal to this by `verif/phase7-run-report.test.ts`). ⛔ RESTATED, NOT IMPORTED:
 * the validator's module loads the reviewer's whole chain, which reads tool variables at load (`REG-D-072` D12), and this
 * report reads an archive with no reviewer anywhere. ⚠ The marker beside the outcome, never the outcome alone:
 * `classifyParse` gives a JSON repair's first reply `SCHEMA_COERCION_FAILED` too.
 * ⛔ IT REPLACES B2's `NO_CRITERION_ANSWERED_NOTE`, the request's CLOSING sentence, which A2 removed from a refused repair's
 * record on purpose (it said of the repair that its own judgement was kept) — so, keyed on it, a repair that parsed and
 * answered none read "did not parse", a false cause. ⚠ No fallback for the older wording: I5 has never run against a
 * model, so no stored record carries it.
 */
export const NO_CRITERION_ANSWERED = 'The reply answered no criterion (REG-F-552).';
/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L — D13 (`REG-D-135` (3); design D13) — THE MARKER E-5's detail OPENS WITH on every reply that
 * faulted no kept row and left a declared criterion without one, the try that requested D13's criterion repair, and on a repair
 * that left one without a row again (`reasoning-review-validator.ts` `MISSING_CRITERION_ROW`; held equal to this by
 * `verif/phase7-run-report.test.ts`). ⛔ RESTATED, NOT IMPORTED, for the reason I5's is. ⭑ The report tells D13's chain from
 * I5's, and both from a JSON repair's, by the two markers beside `SCHEMA_COERCION_FAILED` — never by the outcome alone.
 */
export const MISSING_CRITERION_ROW = 'The reply left a declared criterion without a row (REG-F-566).';
// ⛔ THE LANE'S OWN FIGURES, DERIVED BY REFERENCE, NEVER RESTATED: the limit the report states is the one the lane checked
// before each phase, so the two can never part (`e2e-live-exec/lane-config.ts`, which imports nothing).
/** The runs one unit's observer keeps (`tools/process-run-observer.ts` `OBSERVED_PROCESS_RUN_LIMIT`; `REG-F-517`). */
export const RECORDED_RUN_LIMIT = PHASE7_REVIEWED_COMMANDS;
/** The sponsor's paid limit, in reviewer calls (`REG-D-102` (4)), and the calls held back for P7-4e (design D8). */
export const PAID_LIMIT = PHASE7_PAID_LIMIT;
export const NEGATIVE_CONTROL_RESERVE = PHASE7_NEGATIVE_CONTROL_RESERVE;
/**
 * ⭐ `REG-D-114` (14), as amended 2026-10-16 — THE CAVEAT THE REVIEWER CALLS CARRY, PLAINLY: the lane checks the limit before
 * each press and never during one, counting one try's reserve ahead of a phase, the rule's re-run of its work or of its
 * review, and a MODEL root's press, so what such a press spends after its check is not held to the limit until the next
 * check. ⚠ Stated for every run: it is a property of the lane, never of what a run happened to spend.
 * ⭐ P5 package C (F2) — ~~REG-D-110 (1)~~: the sponsor's limit is now the one `REG-D-117` Q10 chose, raising `REG-D-110` (1)'s.
 * ⭐ P6 package L (F1) — ~~REG-D-117 Q10~~: the sponsor's limit is now the one `REG-D-120` Q15 chose, raising `REG-D-110` (1)'s.
 * ⭐ Package Q (F5) — ~~REG-D-120 Q15~~: the sponsor's limit is now the one `REG-D-123` Q26 chose, raising `REG-D-110` (1)'s.
 * ⭐ The review in parts, package C (B6) — ~~REG-D-123 Q26~~: the sponsor's limit is now the one `REG-D-126` Q32 chose, raising
 * `REG-D-110` (1)'s.
 * ⭐ The review in parts, package I (B8b) — ~~REG-D-126 Q32~~: the sponsor's limit is now the one `REG-D-131` Q37 chose, raising
 * `REG-D-110` (1)'s.
 * ⭐ Package I's check, finding 3 — ~~"about ${PAID_LIMIT}"~~: THE CAVEAT QUOTES THE SPONSOR, so it writes the number as the
 * sponsor's words wrote it — Q37's chosen label and its meaning, "about 1,000" — with the thousands comma the constant is held
 * without (`lane-config.ts`). Every earlier limit quoted exactly, having no thousands.
 * ⭐⭐ `JAN-EXEC` Phase 7, package L — D16, D17 (`REG-D-135` (4); design D16) — RESTATED. ~~"A phase’s own spend can carry the total
 * past the limit: the lane checks the limit before each press, not during one, and a model unit’s press may spend up to 140
 * reviewer calls after its check (REG-D-114 (14), as amended 2026-10-16; the sponsor’s limit is "about 1,000", REG-D-131 Q37,
 * raising REG-D-110 (1))."~~ — the lane now counts each press's WHOLE worst case before it, the negative control's reserve
 * held back, and presses nothing that would pass the limit ~~, so the recorded reviewer exchanges cannot pass it~~ ⭐ by that
 * count. ⭐⭐ Package L's check, finding 1 — SAVE SEND'S, SAID WITH IT: no candidate exists before Send, so Send's check counts
 * the authoring floor's worst case for the inventory ANTICIPATED (`PHASE7_AUTHORING_ANTICIPATED_PARTS`, sixteen) — an
 * estimate, never a bound: nothing bounds the types an agent authors, and the floor reviews each staged type inside the Send
 * press, where nothing is checked (`phase7-operator.ts` `authorThePwa`; `AuthoringRecord.inventoryCheck` refuses nothing). So
 * a larger candidate's floor can carry the recorded exchanges past the limit in that press; the read "Send, counted again for
 * the inventory its turn staged" (`AUTHORING_INVENTORY_READ`) states its worst case where the turn settled, and the report's
 * limit line the total recorded in every run. ⛔ The struck clause claimed of every press what Send's count cannot give: D16's
 * Send row (*"the authoring floor's whole worst case"*) has no whole worst case before Send while the inventory is unbounded —
 * a bound on it is the lead's to decide, and until one is built the caveat states the true value. ⚠ What the bound does not
 * reach either, said with it: the recorded count is a LOWER BOUND when a capture faults (`run-archive.ts` `reviewerCalls`;
 * `phase7-operator.ts` `recordedReviewerCalls`), so the limit bounds what was recorded, and the report claims no count of calls
 * absent from the record. The sponsor's limit is quoted as `REG-D-135` (4)'s meaning writes it, "about 2,400".
 * ~~"…and presses nothing that would pass the limit, so the reviewer exchanges the store records cannot pass it (REG-D-135 (4);
 * the sponsor’s limit is "about 2,400", raising REG-D-131’s). ⚠ The recorded count is a lower bound: …"~~ ⛔ Package L's check.
 * ⭐⭐ `JAN-EXEC` Phase 7, package L2 — D20 (`REG-F-580`; `REG-D-135` (4); design D20, revision 2) — RESTATED AGAIN: ~~"⚠ Save
 * Send’s: no candidate exists before Send, so its check counts the authoring floor’s worst case for 16 anticipated types, an
 * estimate and not a bound, and a turn that stages more spends its floor’s reviews inside the Send press, where nothing is
 * checked — so the reviewer exchanges the store records can pass the limit in that press; where the turn settled, the read
 * “Send, counted again for the inventory its turn staged” states the larger candidate’s worst case, and the limit line states
 * the total recorded."~~ — the clause package L's check added is false now, and goes. Send's press is BOUNDED BY THE ALLOWANCE
 * THE LANE HANDS THE AUTHORING REVIEW (`lane-config.ts`, `phase7AuthoringReviewAllowance`): Send's check counts it, and every
 * round of the authoring floor reserves its worst case, its types × 6, against it before its first reviewer call, a round that
 * would pass what is left calling none (`src/lib/server/assurance/review-allowance.ts`). So the rule bounds the reviewer
 * exchanges the store records — and the recorded count is still a lower bound when a capture faults. ~~⚠ A run recorded before
 * D20 carries the struck read; the report still lists it as it was made (`AUTHORING_INVENTORY_READ`), and its caveat is this
 * one.~~ ⭐⭐ Package L2's check, finding 1 — ⛔ THAT WAS FALSE OF SUCH A RUN: its server had no allowance, and its report printed
 * "So the rule bounds the reviewer exchanges the store records" beside its own inventory read past the limit, "nothing held back,
 * its rounds having run inside the Send press" — the contradiction `P6X-L-M31` was added to remove. ⭐ SO THE CAVEAT IS THE
 * RECORD'S (`limitCaveatOf`): this one where the run's Send check counted the allowance, or the run recorded no Send check; else
 * the Send clause the lane made before D20 was true of, stated with that run's own count. The parts below are the caveat's three:
 * ⭐⭐ Package L3 — D55 (`REG-D-148`): ~~raising REG-D-131’s~~ the sponsor's limit is now `REG-D-148`'s, "about 4,600",
 * raising `REG-D-135` (4)'s; the whole-press rule the caveat cites stays `REG-D-135` (4)'s.
 * the count before each press (`LIMIT_CAVEAT_COUNT`), Send's (`LIMIT_CAVEAT_SEND`), and the lower bound
 * (`LIMIT_CAVEAT_LOWER_BOUND`).
 */
export const LIMIT_CAVEAT_COUNT =
	`The lane counts each press’s whole worst case before it — a model unit’s press ${PHASE7_UNIT_REVIEWER_CALLS} reviewer calls, ` +
	`(${LANE_BUDGET.tries} tries + ${PHASE7_REVIEWED_COMMANDS} command runs) × ${LANE_BUDGET.reviewerCallsPerTry}, its other presses each ` +
	`theirs — with the negative control’s ${NEGATIVE_CONTROL_RESERVE} held back, and presses nothing that would pass the limit by that ` +
	`count (REG-D-135 (4); the sponsor’s limit is ` +
	`"about ${PAID_LIMIT.toLocaleString('en-US')}", REG-D-148, raising REG-D-135 (4)’s). `;
/** ⭐ D20 — Send's press, bounded by the allowance the lane hands the authoring review: a run's whose Send check counted it. */
export const LIMIT_CAVEAT_SEND =
	`Send’s press is bounded by the allowance the lane hands ` +
	`the authoring review — the limit less the calls spent before the run and the negative control’s ${NEGATIVE_CONTROL_RESERVE}, ` +
	`which Send’s check counts — for every round of the authoring floor reserves its worst case, its types × ` +
	`${LANE_BUDGET.reviewerCallsPerTry}, against that allowance before its first reviewer call, and a round that would pass what is ` +
	`left calls none (REG-F-580; design D20). So the rule bounds the reviewer exchanges the store records. `;
/** What no count before a press reaches, every run's: the recorded count is a lower bound when a capture faults. */
export const LIMIT_CAVEAT_LOWER_BOUND =
	`⚠ The recorded count is a lower bound: a call whose ` +
	`capture faulted leaves no exchange, so the limit bounds what was recorded, and this report claims no count of calls absent ` +
	`from the record.`;
/** The caveat of a run the lane records under D20 — and of one that recorded no Send check (`limitCaveatOf`). */
export const LIMIT_CAVEAT = LIMIT_CAVEAT_COUNT + LIMIT_CAVEAT_SEND + LIMIT_CAVEAT_LOWER_BOUND;
/**
 * ⭐⭐ Package L2's check, finding 1 — THE WORDS SEND'S CHECK RECORDS WHEN IT COUNTED THE ALLOWANCE (`phase7-operator.ts`
 * `COUNTED_AHEAD.authoringAllowance`), by which the report tells a run the lane recorded under D20. ⛔ RESTATED, NOT IMPORTED:
 * that module loads Playwright; `verif/phase7-half-b.test.ts` holds the two equal.
 */
export const SEND_COUNTED_THE_ALLOWANCE = 'the allowance the lane hands the authoring review, which no round of its floor may pass';
/**
 * ⭐⭐ Package L2's check, finding 1 — THE SEND CLAUSE OF A RUN RECORDED BEFORE D20, from its own Send check: the clause package
 * L's check wrote (struck from `LIMIT_CAVEAT` by D20, above), said of that run, in the past, with the count its check recorded —
 * its figure and its words, where it holds them. ⚠ Written for the lane from the review in parts (B6) to D20, the one before D20
 * whose report can list the inventory counted again (`AUTHORING_INVENTORY_READ`); ~~an older run is not told apart here (the
 * builder's report says what its caveat does not fit)~~ ⭐ package O's check, finding 4 (2026-10-26): an older run's Send check is
 * told apart by its own words (`sendClauseBeforeD20`) — one made before B6 reads its figures alone (`limitCaveatSendBeforeB6`), and
 * one that says nothing of what it counted reads no Send clause.
 */
function limitCaveatSendBeforeD20(sendCheck: Record<string, unknown>): string {
	const ahead = int(sendCheck.ahead);
	const counted = str(sendCheck.counted);
	const count =
		ahead === null
			? 'its check counted the authoring floor’s worst case'
			: `its check counted ${ahead} ahead${inParens(counted)}`;
	return (
		'⚠ Save Send’s. This run was recorded before the lane handed the authoring review an allowance (REG-F-580; design D20): ' +
		`no candidate existed before Send, so ${count}, an estimate and not a bound, and a turn that staged more spent its ` +
		'floor’s reviews inside the Send press, where nothing was checked — so the reviewer exchanges the store records can pass ' +
		'the limit in that press; where the turn settled, the read “Send, counted again for the inventory its turn staged” ' +
		'states the larger candidate’s worst case, and the limit line states the total recorded. '
	);
}
/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package O's check, finding 4 (D27; `REG-F-581`) — THE WORDS SEND'S CHECK RECORDED BEFORE THE REVIEW IN PARTS
 * (B6, `452e927d`): `COUNTED_AHEAD.authoringFloor` as the one-try lane first wrote it (`131d3181`), before B6 counted the floor for
 * the types anticipated. ⛔ RESTATED, NOT IMPORTED: the lane struck the constant (package L2, D20).
 */
export const COUNTED_AUTHORING_FLOOR_BEFORE_B6 = 'the authoring floor’s worst case';
/**
 * ⭐⭐ Package O's check, finding 4 (D27) — THE SEND CLAUSE OF A RUN WHOSE SEND CHECK WAS MADE BEFORE THE REVIEW IN PARTS: its own
 * figure and words, and no rule. ⛔ The clause written for B6 to D20 (`limitCaveatSendBeforeD20`) called its count an estimate of
 * the types anticipated and named the read of the inventory counted again, which the lane began to make at B6 — so of such a run
 * it named a read its record cannot hold.
 */
function limitCaveatSendBeforeB6(sendCheck: Record<string, unknown>): string {
	const ahead = int(sendCheck.ahead);
	const aheadClause = ahead === null ? '' : `${ahead} ahead, `;
	return (
		'⚠ Save Send’s. This run was recorded before the review in parts (B6): its check before Send counted ' +
		`${aheadClause}${COUNTED_AUTHORING_FLOOR_BEFORE_B6}, in that lane’s words, and this report ` +
		'states no rule its Send press was bounded by — only that read’s figures, as listed. '
	);
}
/**
 * ⭐⭐ Package O's check, finding 4 (D27) — THE SEND CLAUSE OF A RUN NOT OF TODAY'S LANE, by the words its own Send check recorded:
 * none where it recorded no Send check, or one that says nothing of what it counted (`limitCaveatCountUntold` names it among the
 * checks that say nothing); its figures alone for the words of the lane before the review in parts (`limitCaveatSendBeforeB6`);
 * else the clause written for B6 to D20 (`limitCaveatSendBeforeD20`).
 */
function sendClauseBeforeD20(sendCheck: unknown): string {
	const counted = str(rec(sendCheck).counted);
	if (counted === '') return '';
	return counted === COUNTED_AUTHORING_FLOOR_BEFORE_B6 ? limitCaveatSendBeforeB6(rec(sendCheck)) : limitCaveatSendBeforeD20(rec(sendCheck));
}
/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package O — D27 (design revision 3; `REG-F-581`) — THE WORDS A CHECK BEFORE PACKAGE L RECORDED FOR WHAT IT
 * COUNTED AHEAD OF A MODEL PRESS: one try's reserve (`phase7-operator.ts`, `COUNTED_AHEAD.tryReserve`, struck by package L, D16).
 * ⛔ RESTATED, NOT IMPORTED: that module loads Playwright, and package L struck the constant; a record carrying these words was
 * made by a lane that counted one try's reserve, and its caveat is that lane's (`limitCaveatOf`).
 */
export const COUNTED_ONE_TRY_RESERVE = 'one try’s reserve';
/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package O's check, finding 4 (D27; `REG-F-581`) — THE WORDS TODAY'S LANE'S CHECK RECORDS BEFORE A MODEL
 * UNIT'S PRESS: its whole press's worst case (`phase7-operator.ts`, `COUNTED_AHEAD.wholePress`; package L, D16), by which the report
 * tells a run recorded under the whole-press rule POSITIVELY, as `SEND_COUNTED_THE_ALLOWANCE` tells one recorded under D20.
 * ⛔ RESTATED, NOT IMPORTED, from the lane's own figures (`lane-config.ts`): that module loads Playwright; `verif/phase7-half-b.test.ts`
 * holds the two equal. ⛔ D27 told only the one-try lane by its words and read every other record as today's lane's, so a record
 * whose checks say nothing of what they counted, or whose only reads are Send's, read a rule its lane may never have run.
 */
export const COUNTED_WHOLE_PRESS = `its whole press’s worst case, (${LANE_BUDGET.tries} tries + ${PHASE7_REVIEWED_COMMANDS} command runs) × ${LANE_BUDGET.reviewerCallsPerTry} calls`;
/**
 * ⭐⭐ Package O's check, finding 4 (D27) — THE COUNT CLAUSE OF A RUN WHOSE RECORD DOES NOT SAY WHICH RULE ITS LANE COUNTED BY: no
 * check of it names one try's reserve or a press's whole worst case. `unsaid` — no check says what it counted at all: the lane
 * recorded no such words from its first record (2026-10-10, `5d75c659`) until `REG-D-114` (14) was amended (2026-10-16,
 * `131d3181`). Otherwise its checks were made only before acts the lane counted in words both rules used — Send, a sign-off's
 * declared reviews, a root that runs no model — so nothing in the record tells its lane apart. ⭑ The record's own limit is
 * stated, and no ruling: the record names none.
 */
function limitCaveatCountUntold(limit: number, unsaid: boolean): string {
	return unsaid
		? '⚠ This run’s record does not say what its lane counted before each press: none of its checks says what it counted ' +
				'ahead of its act, for the run was recorded before the lane said so (REG-D-114 (14), as amended 2026-10-16). So this ' +
				`report states no rule the lane counted by — only each read’s figures, as listed. The limit its checks used is ${limit}. `
		: '⚠ This run’s record does not say what its lane counted before a model unit’s press: none of its checks was made ' +
				'before one in words this report knows — one try’s reserve, or a press’s whole worst case. So this report states no ' +
				`rule the lane counted by there — only each read’s figures, as listed. The limit its checks used is ${limit}. `;
}
/**
 * ⭐⭐ Package O's check, finding 4 (D27) — THE CAVEAT'S FIRST CLAUSE FOR A RUN WHOSE RECORD HOLDS NO READ OF THE LIMIT AT ALL: a dry
 * run of today's lane, which presses nothing, and a run that ended before its first checked act. ⛔ It read today's limit and
 * today's rule, which no record of such a run holds.
 */
export const LIMIT_CAVEAT_NO_READ =
	'⚠ This run’s record holds no read of the limit: no act of it was checked against one, so this report states neither ' +
	'the limit its lane held nor the rule it counted by. ';

/**
 * ⭐⭐ D27 — THE COUNT CLAUSE OF A RUN RECORDED BEFORE PACKAGE L, said of that run, in the past, as L2's check says a pre-D20 run's
 * Send clause (`limitCaveatSendBeforeD20`): the caveat `LIMIT_CAVEAT` carried before package L — a phase's own spend can carry
 * the total past the limit, the lane checking before each press and not during one, and a model unit's press spending up to
 * (3 + 32) × 4 = 140 calls after its check — with the limit its own checks used. ⭑ The figures are that lane's, never today's:
 * a review could make 4 calls before package L made it 6 (design D13), so a press's worst case was 140, not today's 210. The
 * sponsor's ruling is named where the limit is the one known to be its: 1000, `REG-D-131` Q37's "about 1,000".
 */
function limitCaveatCountBeforeL(limit: number): string {
	const ruling = limit === 1000 ? ', the sponsor’s "about 1,000" (REG-D-131 Q37, raising REG-D-110 (1))' : '';
	return (
		'⚠ This run was recorded before the lane counted each press’s whole worst case (package L; REG-D-135 (4)): its checks ' +
		'counted one try’s reserve ahead of each model press, so a phase’s own spend could carry the total past the limit — the ' +
		'lane checked the limit before each press, not during one, and a model unit’s press could spend up to 140 reviewer calls ' +
		'after its check, (3 tries + 32 command runs) × 4, the calls a review could make before package L (REG-D-114 (14), as ' +
		`amended 2026-10-16). The limit its checks used is ${limit}${ruling}. `
	);
}

/**
 * ⭐⭐ Package L2's check, finding 1 — THE CAVEAT OF THIS RUN, BY ITS SEND CHECK (`AuthoringRecord.limitCheck`, as the lane recorded
 * it): `LIMIT_CAVEAT` where the run recorded none — half A, a dry run, a half-B run stopped before Send: no Send press to bound
 * — or where it counted the allowance (`SEND_COUNTED_THE_ALLOWANCE`); else the Send clause of a run recorded before D20.
 * ⭐⭐ Package O — D27 (`REG-F-581`) — AND BY ITS OWN CHECKS (`checks`, every read of the limit the run recorded, and `limit`, the
 * one they used): a run any of whose checks counted one try's reserve (`COUNTED_ONE_TRY_RESERVE`) was recorded before package L,
 * and its caveat is that lane's — the count clause in the past, with its own limit (`limitCaveatCountBeforeL`); the Send clause
 * its own Send check gives, and none where it recorded no Send check (no allowance bounded a Send press before D20); and the
 * lower bound, true of every run. ⛔ It read today's clauses, so a regenerated report of run-12 described a whole-press rule its
 * lane never ran.
 * ⭐⭐ Package O's check, finding 4 — AND TODAY'S CLAUSES ONLY FOR A RECORD WHOSE OWN WORDS ARE TODAY'S LANE'S: a check that counted
 * a press's whole worst case (`COUNTED_WHOLE_PRESS`), or Send's that counted the allowance (`SEND_COUNTED_THE_ALLOWANCE`). Any other
 * record does not say which rule its lane counted by, and its caveat says so, with its own limit (`limitCaveatCountUntold`), the
 * Send clause the words of its own Send check give, where they say any, and the lower bound; and a record holding no read of the
 * limit (`limit` null) says nothing of its lane's limit or rule (`LIMIT_CAVEAT_NO_READ`). ⛔ Every record not of the one-try lane
 * read today's, so a record whose checks say nothing of what they counted (the lane of 2026-10-10 to 2026-10-16) read today's
 * whole-press rule and "about 2,400" beside its own limit.
 * ⭐ And the Send clause of a record not of today's lane is the one its Send check's own words give (`sendClauseBeforeD20`): a Send
 * check made before the review in parts (B6) reads its figures alone, never the clause written for B6 to D20.
 */
export function limitCaveatOf(
	sendCheck: unknown,
	checks: readonly Pick<LaneLimitCheck, 'counted'>[],
	limit: number | null
): string {
	if (limit === null) return LIMIT_CAVEAT_NO_READ + LIMIT_CAVEAT_LOWER_BOUND;
	if (checks.some((c) => c.counted === COUNTED_ONE_TRY_RESERVE))
		return limitCaveatCountBeforeL(limit) + sendClauseBeforeD20(sendCheck) + LIMIT_CAVEAT_LOWER_BOUND;
	if (!checks.some((c) => c.counted === COUNTED_WHOLE_PRESS) && str(rec(sendCheck).counted) !== SEND_COUNTED_THE_ALLOWANCE)
		return (
			limitCaveatCountUntold(limit, checks.every((c) => c.counted === null)) +
			sendClauseBeforeD20(sendCheck) +
			LIMIT_CAVEAT_LOWER_BOUND
		);
	if (sendCheck === undefined || sendCheck === null) return LIMIT_CAVEAT;
	if (str(rec(sendCheck).counted) === SEND_COUNTED_THE_ALLOWANCE) return LIMIT_CAVEAT;
	return LIMIT_CAVEAT_COUNT + limitCaveatSendBeforeD20(rec(sendCheck)) + LIMIT_CAVEAT_LOWER_BOUND;
}
/** The declared verdicts a complete run signs off: the five units' declared policies, 2 + 2 + 4 + 3 + 3 (§3.2). */
export const DECLARED_VERDICTS_EXPECTED = 14;

/** §1's five cell values — and no other. */
export const CELL_VALUES = [
	'as intended',
	'broke',
	'not reached',
	'vacuous by construction',
	'not measured in this half'
] as const;
export type CellValue = (typeof CELL_VALUES)[number];

/**
 * ~~The two gaps no Phase 7 run can close, which a "Yes" always states (§1).~~ ⭐⭐ E2 (`DESIGN-phase-7-completion.md` B8,
 * §1) — THE GAP NO PHASE 7 RUN CAN CLOSE, which a "Yes" always states. ⛔ The `REG-F-523` line is gone ⭐ `E12F` F10: FROM
 * WHAT IS ALWAYS STATED, and stated per run instead (`uncheckedCaveat`) — the declared policies are judged now, criterion by
 * criterion (`REG-D-110` (3)), and stage 5b says, per run, whether they were; a run whose verdicts carry no criterion result
 * (a pre-E2 archive) still opens with it.
 * ~~'REG-F-523: the declared policies were signed off with no criterion checked.'~~
 * ⭐⭐ `JAN-EXEC` Phase 7, package L7 — design D62 (`REG-D-151` (2)): REG-F-510's line restated to what holds after D61, and
 * REG-F-521's added — what every run of the executor's commands accepts.
 * ⭐⭐ `JAN-EXEC` Phase 7, package L8 — design D63 (`REG-D-152`; the lead's addition): and REG-D-152's — the decision model's client
 * accepts a server version the reviewer was not measured with.
 * ⭐⭐ `JAN-EXEC` Phase 7, package L9 — design D64 (`REG-D-153`): and REG-D-153's — a review whose answer's statements do not fit
 * lists none of them, which the sponsor accepted without re-measurement.
 * ⭐⭐ RESTATED 2026-12-06 (`JAN-EXEC` Phase 7, package L18, round 3a — design D105; `REG-D-222`): ~~REG-D-152's~~ REG-D-222's line, in
 * REG-D-152's place — the decision model's client accepts the records' version, 0.40.15, and every later version, unmeasured.
 */
export const ALWAYS_STATED = [
	// ⛔ RESTATED 2026-11-11 (`JAN-EXEC` Phase 7, package L7 — design D62; `REG-D-151` (2)): ~~'REG-F-510: the PWA had to name
	// its product, because an Undertaking cannot tell its phases what to build (§3.3).'~~ — every unit's instruction states the
	// Undertaking's intended product and objective now (D61).
	"REG-F-510: each unit's instruction states the Undertaking's intended product and objective (D61); whether the PWA's own prompts name the product stays the candidate checks' record (namesProduct).",
	// ⭐⭐ Package L7 — D62 (`REG-D-151` (2); `REG-F-521`; `REG-F-624`) — the executor's commands run unconfined, as the paid runs
	// accept.
	"REG-F-521: the executor's commands run unconfined: each runs as the server's user and can read or change what that account can; the paid runs accept it (REG-D-102 (3), REG-D-151 (2)).",
	// ⭐⭐ Package L8 — D63 (`REG-D-152`; the lead's addition) — the decision model's client accepts 0.40.16, unmeasured.
	// ⭐⭐ RESTATED 2026-12-06 (package L18, round 3a — design D105; `REG-D-222`), D105's words exactly: ~~"REG-D-152: the decision
	// model's client also accepts Ollama 0.40.16, which the sponsor accepted without re-measurement; the reviewer was measured with
	// indications served by Ollama 0.40.15, and REG-F-608 measured scores moving between two earlier server versions."~~ — the client
	// accepts the records' 0.40.15 and every later version, unmeasured.
	"REG-D-222: the decision model's client accepts Ollama 0.40.15, the server version the reviewer was measured with, and every later version, which the sponsor accepted without re-measurement (REG-D-152 for 0.40.16); REG-F-608 measured scores moving between two earlier server versions, and each request records the version that served it.",
	// ⭐⭐ Package L9 — D64 (`REG-D-153`) — a review whose prompt, listing every statement, would pass a bound lists none of the
	// answer's statements, unmeasured.
	"REG-D-153: a work product's review whose prompt, listing every statement, would pass a bound lists none of the answer's statements and asks the decision model none of them; the reviewer reads the answer itself, its indications covering the checks and the producer's account; the sponsor accepted this without re-measurement."
] as const;

/**
 * ⛔⛔ `E12F` F10 — ~~THE `REG-F-523` LINE IS GONE~~ FOR EVERY RUN: true of a run whose declared verdicts were judged, and false
 * of one whose verdicts carry no criterion result — a pre-E2 archive, signed off from required evidence alone, or a verdict
 * of a policy that declares no criterion. So the caveat is STATED PER RUN, from its declared verdicts: the line whole when
 * none of them carries a criterion result, counted when some do not, and absent when every one does (or none was recorded).
 */
export function uncheckedCaveat(declared: readonly { readonly criterionResults: number }[]): readonly string[] {
	const unchecked = declared.filter((d) => d.criterionResults === 0).length;
	if (unchecked === 0) return [];
	if (unchecked === declared.length)
		return ['REG-F-523: the declared policies were signed off with no criterion checked.'];
	return [`REG-F-523: ${unchecked} of ${declared.length} declared verdicts were signed off with no criterion checked.`];
}

/**
 * ⭐ E12's polish (fix2's F10; the lead's delegated decision of 2026-10-15, to be registered) — THE UNIT_PURPOSE FRAMING, STATED
 * PER RUN. A unit composed of others (the root) has its declared policies judged over ~~its children's work~~ ⭐ R3-A F1 (the
 * lead's delegated decision of 2026-10-16, registered as REG-D-114 (11)): the work it and every unit below it produced, its
 * reviewer given the unit's own purpose (`UNIT_PURPOSE`; the route's `declaredReviewWorkOf`), and no reviewer-qualification
 * case measures that framing: every declared case ~~of case set v5~~ is in the PRODUCING_PROMPT framing
 * (`scripts/reviewer-qual/materialize.ts` frames each so, of every version; ⭐ round 5, `REG-D-115`: the line names no version,
 * since the current set is version six). So the line names each such unit and the reviews the model reviewer made of it,
 * among the verdicts that speak; it is absent where there are none — a root signed off before E2, or never. No case set
 * changes. ⭐ R3-A F2 — and the reviews a REPLAY served it (`replayed`), named as replayed: they stand on the same framing,
 * and are never counted among the model reviewer's.
 */
export function unitPurposeCaveat(
	composites: readonly {
		readonly unit: string;
		readonly reviews: number;
		readonly replayed: number;
		/**
		 * ⭐ P5 package B (F6) — what its reviews were ~~judged over~~ ⭐ given, and what their prompts showed of it (P5 package B's
		 * check, finding 2), where a unit below it contributed no work or a prompt did not show all of it (`workSeenOf`).
		 */
		readonly seen?: string | null;
	}[]
): readonly string[] {
	const made = composites.filter((c) => c.reviews > 0 || c.replayed > 0);
	if (made.length === 0) return [];
	const counted = (c: (typeof made)[number]): string =>
		[...(c.reviews > 0 ? [`${c.reviews}`] : []), ...(c.replayed > 0 ? [`${c.replayed} replayed`] : [])].join(' and ');
	const unitCounted = (c: (typeof made)[number]): string => `${c.unit}: ${counted(c)}`;
	const unitSeen = (c: (typeof made)[number]): string => `${c.unit}: ${c.seen}`;
	// ⛔ P5 package B (F6) — "judged over the work it and every unit below it produced" only where it was: P5's root was
	// judged with its abandoned end-to-end phase contributing no work, and the caveat said every unit. ⭐ Its check, finding
	// 2: and where a prompt did not show all of the work it was given, as P5's two did not.
	const partial = made.filter((c) => c.seen);
	const judged =
		partial.length === 0
			? 'judged over the work it and every unit below it produced (REG-D-111 (2))'
			: `given the work that the units below it had completed (REG-D-111 (2); ${partial.map(unitSeen).join('; ')})`;
	return [
		`UNIT_PURPOSE framing: the declared reviews of a unit composed of others (${made.map(unitCounted).join('; ')}) ` +
			`were made in it — the unit’s own purpose, ${judged} — and ` +
			'no reviewer-qualification case measures it: every declared case is in the PRODUCING_PROMPT framing.'
	];
}

/**
 * ⭐ P5 package B (F7) — THE WORDS A REVIEW'S RECORDED FAILURE CARRIES when the reviewer's reply ended at its output-token limit:
 * devin's own, in every one of P5's seven reviews recorded with no response, and in every such review of the runs before it.
 * ⭐ L17b4 — design D93 (`REG-F-685`; the lead's §13.3 (b)) — in a record made before D93. A record made from it holds no word of devin's, and names
 * the cut `OUTPUT_LIMIT_NAME` (`tools/output-limit.ts`); the truncation class below names both.
 */
export const REVIEWER_OUTPUT_LIMIT_TEXT = 'model hit max output token limit';

/**
 * The classifications a person gives each adjudication row (P7-4f). This report leaves the field blank. ⛔ P5 package B (F7) —
 * ~~'transport failure (REG-F-499)'~~: none of the reviews recorded with no response so far was one — each ended at the
 * reviewer's output-token limit — so the class is named by the failure text such a review records (`REVIEWER_OUTPUT_LIMIT_TEXT`).
 * ⭐ P6 package L (F2; `REG-D-120` Q17) — and the malformed reply names `REG-F-566` beside the older three: a criterion's answer
 * filed under an id the policy does not declare, the class P5's run-7 rows 2–5 were given.
 */
export const ADJUDICATION_CLASSES = [
	'reviewer right',
	'reviewer wrong',
	'join defect (REG-F-485, REG-F-486)',
	// ⭐ L17b4 — design D93 (`REG-F-685`; the lead's §13.3 (b)) — ~~`output-token truncation: the reviewer’s reply ended at its output-token limit, its
	// recorded failure reading "${REVIEWER_OUTPUT_LIMIT_TEXT}"`~~: a record made from D93 on holds no word of devin's and names the cut by its name, the one
	// definition the record's names read too (`OUTPUT_LIMIT_NAME`); so the class keeps its opening and names its recorded failure in either form.
	`output-token truncation: the reviewer’s reply ended at its output-token limit, its recorded failure reading "${REVIEWER_OUTPUT_LIMIT_TEXT}" (before design D93) or "${OUTPUT_LIMIT_NAME}" (from it)`,
	'malformed reply (REG-F-489, REG-F-428, REG-F-479, REG-F-566)'
] as const;

export interface UnitSpec {
	readonly order: number;
	readonly slug: string;
	/** ⭐ E3 (C2) — the unit's title, which instantiation copies from its type's name: the store's unit is found by it. */
	readonly title: string;
	/** Half A's declaration of the unit's type (§3.2); absent in half B, whose types are the agent's. */
	readonly type?: Phase7TypeDeclaration;
	/** ⭐ E3 (C5) — half B: the type the unit was instantiated from, which the candidate checks name (`candidate-checks.ts`). */
	readonly typeId?: string;
	/** ⭐ E3 (C2) — half B: the store's unit itself, so two units of one title are never read as one. */
	readonly unitId?: string;
}

/** Half A's unit: one of §3.2's five, with its type's declaration. */
export interface DeclaredUnitSpec extends UnitSpec {
	readonly type: Phase7TypeDeclaration;
}

/**
 * HALF A's units, ~~in the order the run starts them~~ by their number (`pwa-content.ts`: the root, then the four phases) —
 * ⭐ package M (`REG-D-135` (2); design D6): their identity; the order pressed is the record's (`pressOrderOf`). ⭐ E3 (C2): half
 * B's are READ FROM THE PUBLISHED PWA instead (`halfBUnitSpecs`), the agent's own, root first, then the tree's order.
 */
export const PHASE7_UNITS: readonly DeclaredUnitSpec[] = [
	{ order: 1, slug: 'root', title: PHASE7_ROOT.name, type: PHASE7_ROOT },
	{ order: 2, slug: 'requirements', title: PHASE7_REQUIREMENTS.name, type: PHASE7_REQUIREMENTS },
	{ order: 3, slug: 'design', title: PHASE7_DESIGN.name, type: PHASE7_DESIGN },
	{ order: 4, slug: 'implementation', title: PHASE7_IMPLEMENTATION.name, type: PHASE7_IMPLEMENTATION },
	{ order: 5, slug: 'end-to-end', title: PHASE7_E2E.name, type: PHASE7_E2E }
];
/** A unit's archive folder, `<NN>-<slug>`. */
export const archiveNameOf = (order: number, slug: string): string => `${String(order).padStart(2, '0')}-${slug}`;
/** The archive taken after the sign-offs. */
export const FINAL_ARCHIVE = '06-final';

// ── THE ROWS ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/** One row of `professional_work_objects`, with the global sequence of its aggregate's first event (listByType's order). */
export interface StoredObject {
	readonly id: string;
	readonly objectType: string;
	readonly state: Readonly<Record<string, unknown>>;
	readonly firstSequence: number;
}

/** One event of `domain_events`: the envelope's fields, and the DOMAIN payload (the envelope's `payload`). */
export interface StoredEvent {
	readonly sequence: number;
	/** The persisted envelope's event ID when it matches its archive row. */
	readonly eventId?: string;
	/** Only the fields needed to tie a governed event to its issuing actor. */
	readonly actor?: {
		readonly actorId: string;
		readonly actorType: string;
		readonly executionInstanceId?: string;
	};
	/** Whole persisted row identity when read from an archive, including the unprojected envelope. */
	readonly archiveRowSha256?: string;
	readonly eventType: string;
	readonly aggregateType: string;
	readonly aggregateId: string;
	readonly commandId: string | null;
	/**
	 * ⭐ P7-6 B7 (`REG-F-433`) — the envelope's `correlationId`. A floor run's assessments carry their run's token here, the
	 * token its reviewer calls carry as `runToken` (`floor-over-subject.ts`, `floorRunToken`): the key the pairing joins
	 * by. Optional: a row read without it is a record whose review names no run.
	 */
	readonly correlationId?: string | null;
	readonly payload: Readonly<Record<string, unknown>>;
}

/** One row of the content store's `artifact_content`, with what the READER recomputed from its bytes — never the bytes. */
export interface StoredContent {
	readonly storageKey: string;
	readonly contentHash: string;
	readonly byteSize: number;
	readonly purged: boolean;
	/** `sha256:<hex>` of the stored bytes, as the reader recomputed it; null when the row holds none. */
	readonly actualHash: string | null;
	readonly actualSize: number | null;
	/**
	 * ⭐⭐ Package L5 — design D57 (`REG-D-149` (2)) — the bytes' length in CHARACTERS as the reader measured it, a JavaScript string's
	 * length: the unit of D52's bounds (`prompt.length`, `reasoning-review-validator.ts`), never the bytes, which a non-ASCII text
	 * exceeds. Null when the row holds no bytes; absent, the reader measured none. Either way a length unknown, never a short one.
	 */
	readonly actualChars?: number | null;
	/**
	 * ⭐ P5 package B's check (finding 2) — where the bytes are a declared review's prompt, what it SHOWED of its work, as the
	 * reader read it from them (`declaredWorkShown`); null where they are not one. Absent, the reader handed no reading.
	 */
	readonly declaredWork?: DeclaredWorkShown | null;
	/**
	 * ⭐⭐ Package L9 — design D64 (`REG-D-153`; the lead's addition) — whether the bytes hold the variant sentence's second sentence
	 * (`ANSWER_UNLISTED_SENTENCE`), as the reader read them: a prompt that lists none of its answer's statements. Null when the row
	 * holds no bytes; absent, the reader read none.
	 */
	readonly holdsAnswerUnlisted?: boolean | null;
}

/** Shareable metadata from a verified D89 earlier-attempt read. A model's unknown unit selector becomes null. */
export type EarlierAttemptReadReceipt = Pick<
	EarlierAttemptRead,
	'attemptKey' | 'ordinal' | 'try' | 'readerUnitId' | 'part' | 'parts' | 'outcome' | 'sha256' | 'chars'
> & { readonly unitId: string | null };

export interface StoreRows {
	readonly objects: readonly StoredObject[];
	readonly events: readonly StoredEvent[];
	/** null when the archive holds no content store. */
	readonly content: readonly StoredContent[] | null;
	/** Safe metadata from the selected store's verified durable bindings. */
	readonly earlierAttemptReads?: readonly EarlierAttemptReadReceipt[];
}

/** One line of `lane/posts.jsonl`: a POST the page sent. */
export interface PostLine {
	readonly seq?: number;
	readonly url?: string;
	readonly action?: string;
	readonly status?: number;
}

/**
 * One `lane/actions/<NN>-<slug>-<action>.json`, without its body. ⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 4 — or `…-<action>-<k>.json`, the k-th press
 * (k ≥ 2) of one act in one round, its record's `action` the same; its `press` is not read, its name says it (`actionUnit`).
 */
export interface ActionRecord {
	readonly file: string;
	readonly action?: string;
	readonly envelopeType?: string | null;
}

/** What the reader found in one `lane/archive/<NN>-<slug>/`. */
export interface ArchiveFacts {
	readonly name: string;
	/** `workspaceTreeSha256` of its `workspace/`, or null when it holds none. */
	readonly workspaceTree: string | null;
	/** The folder names under its `process-output/captures/`, or null when it holds no `process-output/`. */
	readonly captures: readonly string[] | null;
	/**
	 * What its `checks.json` records of the run's process-output when the archive was taken (`run-archive.ts`,
	 * `archived.processOutput.present`): false — the run had none, so there was no capture to copy — or null when no
	 * `checks.json` says, as in an archive cut short.
	 */
	readonly processOutputRecorded?: boolean | null;
	/**
	 * ⭐ P5 package B (F5) — what its `checks.json` records of K5's causes of a capture folder no evidence names
	 * (`run-archive.ts`, `k5.causes`; worded by `k5-causes.ts`), each whether the record leaves it possible — or null when no
	 * `checks.json` records a K5 check.
	 */
	readonly k5Causes?: readonly { readonly cause: string; readonly possible: boolean }[] | null;
}

/** Row 26 draft: ownership only; no filename, transcript, opening mode or session validity is inferred. */
export interface RetainedSessionOwner {
	readonly role: 'executor' | 'hypothesizer' | 'unsticking';
	/** Executor: a PWU id. Helpers: their opening assessment's round id. */
	readonly ownerId: string;
}

export interface LaneRows {
	/** `lane/run.json`, parsed; undefined when it is absent. */
	readonly run: unknown;
	/** `lane/boot.json`, parsed; undefined when it is absent. */
	readonly boot: unknown;
	/** `lane/posts.jsonl`'s lines; undefined when it is absent. */
	readonly posts: readonly PostLine[] | undefined;
	readonly actions: readonly ActionRecord[];
	readonly archives: readonly ArchiveFacts[];
	/** The archive whose stores were read. */
	readonly archiveRead: string;
	readonly retainedSessions?: readonly RetainedSessionOwner[];
	/** What the reader could not read, by name. */
	readonly problems: readonly string[];
}

// ── THE REPORT ───────────────────────────────────────────────────────────────────────────────────────────────────────

export type StageId = '1' | '2' | '3' | '4' | '5a' | '5b' | '6' | '7' | '8';
export const STAGES: Readonly<Record<StageId, string>> = {
	'1': 'Build and publish',
	'2': 'Create the Undertaking',
	'3': 'Run each phase',
	'4': 'Evidence and review',
	'5a': 'The floor',
	'5b': 'Declared policies',
	'6': 'The product',
	'7': 'Completion',
	'8': 'The record'
};
export const PHASE_STAGES: readonly StageId[] = ['3', '4', '5a', '5b', '6', '7', '8'];
export const WHOLE_RUN_STAGES: readonly StageId[] = ['1', '2', '7'];
export const WHOLE_RUN = 'whole run';

export interface MatrixCell {
	readonly stage: StageId;
	/** A phase's slug, or `whole run`. */
	readonly row: string;
	/** One of §1's five, or null: this report cannot decide the cell, and `owedTo` says what does. */
	readonly value: CellValue | null;
	readonly registerIds: readonly string[];
	readonly basis: readonly string[];
	readonly owedTo?: string;
	/**
	 * ⛔ Set on a break no register entry names yet — §1's value is "broke (with its register id)", so P7-5 owes one before
	 * it reports the cell. Set by `cell` itself on every `broke` with no id, so no path can print a bare "broke".
	 */
	readonly unregistered?: true;
}

/**
 * How a review's pairing reads. ⭐ P7-6 B2 — `no-criterion-answered`: the review concluded on a reply that PARSED and
 * answered no criterion, after its one criterion repair (P7-6 I5) answered none, did not parse or got no reply —
 * `REG-F-552`'s case, never a failed repair nor a no response, which the record's last call would otherwise say.
 * ⭐ P5 package A (F1) — `output-limit`: the review ended on a reply the tool cut at the model's output-token limit
 * (`outputLimitOf`), never a refused substitute, whose REJECTED and NOT_ATTEMPTED it shares, nor a call with no reply.
 * ⭐⭐ Package X — D34 (`REG-F-590`; `DESIGN-data-flow-order-and-deliverable-review.md` §10.5, revision 5) — `timed-out`: the review
 * ended on a call that threw with no reply AT OR PAST its tool's bound, as its record says (`thrownAgainstTheBound`) — a timeout,
 * never `no-response`, which is a failure short of the bound (`REG-F-499`) or one its record does not place against one.
 */
export type PairingLabel =
	| 'answered'
	| 'no-criterion-answered'
	// ⭐ Package L — D13: the review concluded on a reply that left a declared criterion without a row (`REG-F-566`).
	| 'criterion-left-without-row'
	| 'no-response'
	// ⭐⭐ Package X — D34: the review concluded on a call thrown at or past its tool's bound (`REG-F-590`).
	| 'timed-out'
	| 'output-limit'
	| 'refused'
	// ⭐⭐ Package L5 — D57: the review's validator refused it before any call, and said why (`VALIDATOR_EXECUTION_FAILED`).
	| 'not-sent'
	| 'no-answer-recorded'
	| 'not-pairable';
export const PAIRING_LABELS: readonly PairingLabel[] = [
	'answered',
	'no-criterion-answered',
	'criterion-left-without-row',
	'no-response',
	'timed-out',
	'output-limit',
	'refused',
	'not-sent',
	'no-answer-recorded',
	'not-pairable'
];

export interface PairingRow {
	readonly assessmentId: string;
	readonly subjectId: string | null;
	readonly subjectKind: 'work product' | 'command';
	readonly unit: string | null;
	readonly assessmentState: string;
	readonly label: PairingLabel;
	/** Set on a `refused` row: which refusal it was. */
	readonly refusal?: 'substitute' | 'failed-repair';
	readonly detail: string;
	/**
	 * ⭐ P7-6 B7 — what joined the review to its calls: its floor run's token, which its assessment and its calls both carry
	 * (`REG-F-433`'s key), or — for a record that carries none, a run's before the key — its subject alone.
	 */
	readonly joinedBy: 'run token' | 'subject';
	/**
	 * How many floor runs the pairing had to tell apart: 1 for a review joined by its run's token; for one joined by its
	 * subject, the subject's runs no token names — the condition the subject rule holds under is exactly one.
	 */
	readonly floorRuns: number;
	/** The exchange that concluded it, or null. */
	readonly concludedBy: string | null;
	/** Each recorded call, `<ROLE>:<DISPOSITION>`, in ordinal order. */
	readonly calls: readonly string[];
	/**
	 * ⭐⭐ Package X — D34 (`REG-F-590`) — set on a review that ended on a call that threw with no reply (`no-response`,
	 * `timed-out`): of its calls that threw so, how many their records show SHORT of their tool's bound (`REG-F-499`'s), and how
	 * many AT OR PAST it (`REG-F-590`'s) — a call its record does not place against a bound is neither (`thrownAgainstTheBound`).
	 */
	readonly thrown?: { readonly short: number; readonly atTheBound: number };
	/**
	 * ⭐⭐ Package X-2 — D36 (`REG-D-141` (2); the lead's ruling of 2026-10-31) — set on a review ANY of whose calls timed out,
	 * whatever the review came to — an answered one among them (`TimedOutCalls`).
	 */
	readonly timedOut?: TimedOutCalls;
	/** S2, ruled 2026-10-31 (X-2; D36): recorded output-limit cuts across a paired review, whatever its ending; zero if none. */
	readonly outputLimitCalls?: number;
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package X-2 — D36 (`REG-D-141` (2); `DESIGN-data-flow-order-and-deliverable-review.md` §10.5, revision
 * 5: *"P6 again's report counts each at-bound no-response under D34's label, and whether its retry answered"*) — THE CALLS THAT
 * TIMED OUT: how many threw with no reply at or past their tool's bound, as their records say (`thrownAgainstTheBound`) — D34's
 * label, `timed-out` (`REG-F-590`) — and how many of those were run once more by a call that ANSWERED: their `RETRY`, the call
 * after them, whose reply arrived and was read ~~(no `NO_RESPONSE`, and no reply the tool cut at the output-token limit, from
 * which nothing is judged)~~ ⛔ MOVED 2026-10-31 (the X-2 fix; the independent check of X-2: a retry a model other than the one
 * configured answered, its reply refused unread, passed both of those tests and was counted as one that answered): its parse
 * was ATTEMPTED — never `NOT_ATTEMPTED`, the outcome the validator writes on a call with no reply, on a reply the tool cut at
 * the output-token limit and on one refused unread for the model that gave it (a substitute): from none of them is anything
 * judged. ⭐ THE LEAD'S RULING (2026-10-31): the report reads a review by how it ENDED, and still counts here
 * a timeout its retry recovered, which no label of its review shows. ⚠ A timed-out call that was itself the retry has no
 * further call, nor has one a run made before X-2 let stand: each is counted, its retry not answered.
 */
export interface TimedOutCalls {
	readonly calls: number;
	readonly retryAnswered: number;
}

export type NoModelAnswerKind =
	| 'deterministic floor policy'
	| 'declared-policy sign-off'
	| 'demo sign-off'
	| 'other';

export interface PairingReport {
	readonly rule: string;
	readonly rows: readonly PairingRow[];
	readonly counts: Readonly<Record<PairingLabel, number>>;
	/** ⭐⭐ Package X-2 — D36 — every paired review's calls that timed out, and how many their retries answered (`TimedOutCalls`). */
	readonly timedOut: TimedOutCalls;
	/** Every other assessment: no model call by design, by kind — never "no answer recorded". */
	readonly noModelAnswerByDesign: Readonly<Record<NoModelAnswerKind, readonly string[]>>;
	/** Reasoning Reviews of a subject that is neither a work product nor a command — another plane's, not paired here. */
	readonly outsideTheExecutionPlane: readonly string[];
}

export interface ReviewerCallCount {
	readonly recorded: number;
	readonly noResponse: number;
	readonly retries: number;
	readonly repairs: number;
}

export interface ReviewerCalls extends ReviewerCallCount {
	readonly lowerBound: true;
	/** D81: portions of the same recorded paid calls, attributed by exchange ID at the sealed boundary. */
	readonly inheritedRecorded?: number;
	readonly currentRecorded?: number;
	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package Z2a — D51 (`REG-D-146`; design §12.3) — the decision model's requests the record holds, beside
	 * the reviewer calls and never among them (`isDecisionModelExchange`): free and local, nothing the paid limit counts.
	 */
	readonly decisionModelRequests: number;
	/**
	 * ⭐⭐ Package L5 — design D57 (`REG-D-149` (2)) — THE PROMPTS PAST WHAT THE REVIEWER WAS MEASURED ON: of the INITIAL reviewer
	 * calls, those whose prompt — their materialized input, as the content store holds it, its hash verified — is longer than
	 * `measured` characters, the most the selected reviewer was measured on (D52), and the longest. ⛔ In characters, the bound's
	 * unit, never bytes. ⛔ A call whose prompt the record does not hold is counted in `initial` and not in `read`: its length is
	 * unknown, never short.
	 */
	readonly untestedSizes: {
		readonly measured: number;
		readonly initial: number;
		readonly read: number;
		readonly over: number;
		readonly longest: number | null;
	};
	/**
	 * ⭐⭐ Package L9 — design D64 (`REG-D-153`; the lead's addition) — of the initial reviewer calls whose prompt the record holds
	 * (`untestedSizes.read`), those whose prompt lists none of its answer's statements: it holds the variant sentence's second
	 * sentence (`ANSWER_UNLISTED_SENTENCE`).
	 */
	readonly answerUnlistedPrompts: number;
	readonly byUnit: Readonly<Record<string, ReviewerCallCount>>;
	/**
	 * Design D8's check, restated over the record: prior + recorded + reserve~~, under the limit~~ ⭐ against the limit (R3-B's
	 * fix round): `under` is the fact total < limit, and report.md words the total by the one rule (`runStanding`).
	 */
	readonly limit: {
		readonly prior: number | null;
		readonly recorded: number;
		readonly reserve: number;
		readonly total: number | null;
		/**
		 * ⭐⭐ Package O — D27 — the limit this run's own reads of it used (`runLimitOf`). ⭐ Package O's check, finding 4 — null for a
		 * record that holds no read of the limit: it states none, and neither does the report — ~~today's (`PAID_LIMIT`)~~, a copy no
		 * record of the run holds.
		 */
		readonly limit: number | null;
		/**
		 * Whether the total is BELOW the limit — a fact, kept as it was. ⚠ Not the one rule's verdict (the lead's delegated
		 * decision of 2026-10-16, registered as REG-D-114 (14)), under which a run may reach the limit: report.md words the
		 * total by it (`runStanding`). ⭐ Null too where the record states no limit (package O's check, finding 4).
		 */
		readonly under: boolean | null;
	};
	/**
	 * ⭐ E12's polish (fix2's F8; the lead's delegated decision of 2026-10-15, to be registered) — THE LANE'S OWN READS OF THE
	 * LIMIT, each before a paid act (D8; `E12F` F2): before each phase, each of the rule's re-runs, each sign-off and each re-run
	 * of the declared reviews, unit by unit — and which held its act back. Read from `lane/run.json`. ⛔ The merge's fix round,
	 * F3 — half B's read before Send first: kept on the authoring record, not a unit's, it was in no list.
	 */
	readonly laneLimitChecks: readonly LaneLimitCheck[];
	/**
	 * ⭐ `REG-D-114` (14), as amended 2026-10-16 — the plain caveat those reads carry (`LIMIT_CAVEAT`): ~~a phase's own spend can
	 * carry the total past the limit, for the lane checks before each press, not during one~~ ⭐ (package L, D16; `REG-D-135` (4))
	 * the lane counts each press's whole worst case before it~~, so the recorded exchanges cannot pass the limit~~ ⭐ (package L's
	 * check, finding 1) and presses nothing past the limit by that count, ~~save Send's, which counts the anticipated inventory, an
	 * estimate: a larger candidate's floor can pass the limit in that press~~ ⭐ (package L2, D20) Send's press bounded by the
	 * allowance the lane hands the authoring review; and the recorded count is a lower bound when a capture faults.
	 * ⭐⭐ Package L2's check, finding 1 — THE RUN'S OWN (`limitCaveatOf`): a run recorded before D20, its Send check counting the
	 * anticipated inventory, reads the Send clause true of it — its count an estimate its press could pass.
	 */
	readonly limitCaveat: string;
}

export interface AuditFinding {
	readonly sequence: number;
	readonly eventType: string;
	readonly aggregateId: string;
	readonly unit: string | null;
	readonly why: string;
	/** Who the record says made the Decision this act rests on, where that is not the Workbench's own operator. */
	readonly authority?: string;
}

export interface AuditAct {
	readonly act: string;
	/** One of P7-3's six. */
	readonly forbidden: boolean;
	/** Whether the log can tell this act from Begin & Execute's own. */
	readonly auditable: boolean;
	readonly found: readonly AuditFinding[];
	/** POSTs of this act in `lane/posts.jsonl` (refused ones included: a refused act leaves no event); null when absent. */
	readonly posted: number | null;
	readonly verdict: 'none' | 'FOUND' | 'not auditable from the log';
	readonly note?: string;
}

export interface AuditReport {
	readonly acts: readonly AuditAct[];
	/** Forbidden acts the log or the lane's POSTs show. */
	readonly forbiddenFound: number;
	readonly expected: readonly { readonly act: string; readonly count: number; readonly note: string }[];
	/** Every event type in the store, with its count — what the audit was read from. */
	readonly eventTypes: Readonly<Record<string, number>>;
}

export interface DeclaredVerdict {
	readonly assessmentId: string;
	readonly unit: string | null;
	readonly policyId: string;
	readonly state: string;
	readonly criterionResults: number;
	/**
	 * ~~`'vacuous by construction'`~~ ⭐ E2 (design B8): `as intended` when every criterion of the policy is answered and the
	 * recorded verdict is the one those answers give; `broke` otherwise; a pre-E2 sign-off's `vacuous by construction`.
	 */
	readonly value: 'as intended' | 'broke' | 'vacuous by construction';
	readonly registerIds: readonly string[];
	/** ⭐ E2 — who the verdict is recorded under: the declared reviewer, its stand-in, or the pre-E2 sign-off. */
	readonly validatorId: string;
	/**
	 * ⭐ E2 — the policy's criteria (`declared`), the rows recorded against it (`recorded`, latest per criterion), and of
	 * those, how many a reviewer answered, came back undetermined, and carried a test's stipulation.
	 */
	readonly criteria: {
		/** Null where the archive holds no criteria of the policy. */
		readonly declared: number | null;
		readonly recorded: number;
		readonly answered: number;
		readonly undetermined: number;
		readonly stipulatedRows: number;
	};
	/** ⭐ E2 — whether the recorded verdict is the one the recorded answers give; `null` for a pre-E2 sign-off. */
	readonly followsFromAnswers: boolean | null;
	/** ⭐ E2 — the producer the verdict checked independence against (`REG-F-514`), as the assessment records it. */
	readonly producer: string | null;
	/** ⭐ E2 — why, in the record's own terms: what was unanswered, or what the answers give. */
	readonly basis: readonly string[];
	/**
	 * ⭐ E12's polish (fix2's F9; the lead's delegated decision of 2026-10-15, to be registered) — the verdict that speaks for this
	 * one's (unit, policy) when it is a later one — a re-run of its declared review (`REG-D-112` (a)) — or null when this one
	 * speaks; read as the product reads it (`supersessions`).
	 */
	readonly supersededBy: string | null;
}

export interface ContentPointer {
	readonly storageKey: string;
	readonly contentHash: string;
}

export type GroundTruth =
	| {
			readonly kind: 'command';
			readonly evidenceId: string;
			readonly argv: readonly string[];
			readonly exitCode: number | null;
			readonly timedOut: boolean | null;
			readonly durationMs: number | null;
			readonly output: ContentPointer | null;
			readonly capture: { readonly stdout: string; readonly stderr: string } | null;
	  }
	| { readonly kind: 'work product'; readonly artifactId: string; readonly bytes: ContentPointer | null };

export interface AdjudicationRow {
	readonly assessmentId: string;
	readonly unit: string | null;
	readonly subject: { readonly kind: 'work product' | 'command'; readonly id: string | null };
	/** The ground truth: a command's exit and where its output is; a work product's bytes. Pointers, never content. */
	readonly groundTruth: GroundTruth | null;
	/** What the account said: the executor's try whose account the review was handed, and whether it declared one (K9). */
	readonly account: {
		readonly exchangeId: string;
		readonly parse: string;
		readonly declared: boolean;
		readonly answerSpan: ContentPointer | null;
	} | null;
	readonly verdict: {
		readonly state: string;
		readonly pairing: PairingLabel;
		readonly criteria: readonly { readonly criterionId: string; readonly result: string }[];
		readonly observations: readonly { readonly code: string; readonly severity: string }[];
	};
	/** ⛔ Left blank: one of `ADJUDICATION_CLASSES`, given by a person. */
	readonly classification: '';
}

/** K5 (`REG-F-517`): what the record and the archive say of a unit's runs. */
export interface UnitRuns {
	/** Runs that became evidence. */
	readonly recorded: number;
	/**
	 * ~~Capture folders the unit's archive gained~~ ⭐ P5 package B (F5): the capture folders that are the unit's — those its
	 * own evidence names that an archive of the run lists, and those its archive gained that no evidence names — one per run
	 * the runner completed; null when an archive is missing.
	 */
	readonly captured: number | null;
	/** Captured runs ~~no evidence names~~ ⭐ F5: its archive gained, that no evidence of the run names; null when `captured` is. */
	readonly unrecorded: number | null;
	/**
	 * Why the captured runs became no evidence, ~~read from how many the join recorded~~ ⭐ F5: the causes the unit's archive's
	 * K5 check leaves possible, in its words (`unrecordedCause`); null when none became no evidence, or when that is not
	 * recorded (`causeNotRecorded`).
	 */
	readonly cause: string | null;
	/** ⭐ F5 — the register ids those causes bear on. */
	readonly causeIds: readonly string[];
	/** ⭐ F5 — why the cause is not recorded: the archive holds no K5 check, or one that leaves no cause possible. */
	readonly causeNotRecorded: string | null;
	/** ⛔ When `captured` is null, why: which archive holds no capture listing. Unknown is never read as zero. */
	readonly unknownBecause: string | null;
	/** `run_command` calls the executor's tries list as COMPLETED — a witness, and a lower bound when a try's list was cut. */
	readonly observedCalls: number;
	readonly observedCallsCut: boolean;
}

export interface UnitSummary {
	readonly order: number;
	readonly slug: string;
	readonly title: string;
	readonly unitId: string | null;
	readonly state: { readonly lifecycle: string; readonly execution: string; readonly assurance: string } | null;
	readonly step: { readonly planId: string; readonly stepState: string; readonly planStatus: string } | null;
	/** The executor's tries, each `<DISPOSITION>:<parse>`, in order. */
	readonly tries: readonly string[];
	readonly workProducts: number;
	readonly evidence: number;
	readonly runs: UnitRuns;
	readonly lane: {
		readonly beginExecute: LanePress | null;
		readonly stopped: boolean | null;
		readonly upstreamNotAssured: boolean | null;
	} | null;
	/** ⭐ E3 (C5) — whether a model ran for the unit: an execution try of it answered (`REG-F-505`'s false "Yes"). */
	readonly modelRan: boolean;
	/**
	 * ⭐ E3 (C5) — half B: what the candidate checks found on the unit's type before Submit (`candidate-checks.ts`), each
	 * `<check> (<register ids>)`, shown beside what the unit then did. Empty in half A, which authors no candidate.
	 */
	readonly candidateFindings: readonly string[];
}

/** ⭐ E3 (C4, C5) — what the run report says of half B's authoring, from the lane's record and the store. */
export interface AuthoringSummary {
	readonly pwaId: string | null;
	/** The candidate as the lane last read it before acceptance. */
	readonly candidate: { readonly status: string | null; readonly hash: string | null; readonly detail: string | null };
	/**
	 * The authoring floor's dispositions of the PWA, as the STORE holds them once the commit replayed them. ⭐ The review in
	 * parts, B6 — one round of them, the Reasoning Review's row the aggregate of `parts`: each of the PWA's types and its
	 * review in the round, `MISSING` where the round holds none (`floorDispositions`).
	 */
	readonly floor: readonly {
		readonly policyId: string;
		readonly state: string;
		readonly parts?: readonly { readonly typeId: string; readonly typeName: string; readonly state: string }[];
	}[];
	/**
	 * ⭐⭐ Package L5 — design D57 (`REG-F-620`) — THE AUTHORING FLOOR AS THE LANE RECORDED IT (`lane/run.json`, `authoring.floor`,
	 * `floorDispositions` in `scripts/phase7/half-b.ts`): each policy and each part with its state, its evaluator and any refusal
	 * statement, shown beside the store's, each labelled by its source. ⛔ The candidate lives in the server's preview engine, so a
	 * run that stopped before acceptance leaves the store no floor, and the store's reads MISSING (P6 again's first run). Empty when
	 * the lane recorded none.
	 */
	readonly laneFloor: readonly {
		readonly policyId: string;
		readonly state: string;
		readonly evaluator: string | null;
		readonly parts?: readonly {
			readonly typeId: string;
			readonly typeName: string;
			readonly state: string;
			readonly evaluator: string | null;
			readonly refusals: readonly string[];
		}[];
	}[];
	/**
	 * ⭐ C3 — the author's model, as configured, and ~~as the floor recorded the producer it judged~~ ⭐ `REG-D-112` (finding 8)
	 * as THE TURN'S OWN STREAM named it, its `producer` event (`phase7-operator.ts`, `producerOfStream`): the floor's
	 * assessments name no producer, so the store records no author for a turn.
	 */
	readonly author: { readonly configured: string | null; readonly resolved: string | null };
	readonly reviewer: string | null;
	/**
	 * The hash of the candidate accepted — named by an acceptance that answered success (`acceptedHashIn`), else null — from
	 * the lane's record, the store keeping none (`REG-F-504`).
	 */
	readonly acceptedHash: string | null;
	/**
	 * ⭐ R3-B F5 (the lead's round-3 item 5) — how the acceptance went unanswered (`unansweredAcceptance`), or null: with no
	 * answer, the hash above is none RECORDED, and the server may still have accepted one.
	 */
	readonly unanswered: string | null;
	/** ⭐ C4 — every finding of the candidate checks, recorded before Submit, none of which refused anything. */
	readonly findings: readonly {
		readonly check: string;
		readonly typeName: string;
		readonly registerIds: readonly string[];
		readonly detail: string;
	}[];
	/** D79 person steps identified by the checks on the recorded authoring candidate. */
	readonly personSteps?: readonly { readonly typeId: string; readonly typeName: string }[];
	/** What a "Yes" from half B carries, measured as it is (`HALF_B_CAVEATS`). */
	readonly caveats: readonly string[];
}

export interface ExcludedCommand {
	readonly unit: string;
	readonly ordinal: number;
	readonly evidenceId: string;
	readonly reason: string;
	/** The argv with every argument the report may not write replaced by a placeholder. */
	readonly argv: readonly string[];
}

export interface ExcludedCommands {
	readonly tool: 'phase7/run-report';
	readonly note: string;
	readonly excluded: readonly ExcludedCommand[];
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2 — row 33 (`REG-F-677`; the lead's §8.3 rulings 1, 2 and 5, §8.4 ruling 15, §8.5 ruling 18) — ONE ASK OF THE
 * HISTORIAN IN A ROUND, as the rule's reader reads it (`historianAsksOfRows`): its `historical-assessment` record and that record's status, or null where
 * no record names it; the assessment it made and its state as the kernel holds it (null where the store holds none), or null where it made none; whether
 * it concluded; and the control action its completion recommended, or null where it recommended none: the action, a value the kernel checks
 * (`ControlActionSchema`), and whether a reason was given, true where `historianReasonOf` — the one definition the page's statement and this report both
 * use (§8.6 ruling 19) — gives a reason: one not empty once trimmed. ⛔ Never the reason's words: they are a model's prose, which this file's header rule
 * leaves in the archive (ruling 18). The page quotes them.
 */
export interface HistorianAskRow {
	readonly record: { readonly artifactId: string; readonly status: string } | null;
	readonly assessment: { readonly id: string; readonly state: string | null } | null;
	readonly concluded: boolean;
	readonly recommendedControlAction: { readonly action: string; readonly reasonGiven: boolean } | null;
}

/**
 * ⭐⭐ L17c-2 — row 33 — A ROUND THE STAGE RECORDS NAME THAT HOLDS AN ASK: its unit (its slug, or null, as the report's other rows name a unit — by its
 * opening verdict's subject), the round (its opening verdict's id), its asks in the log's order, and the rule's reading of them (`historianAsksCase`):
 * concluded; the Historian asked once more; or the sponsor decides, and why. ⛔ Never that the run paused (ruling 5): ~~the pause is L17c-3's~~ ⭐ the
 * pause is read at the run's end: L17c-3's paused line and `paused`, for a run that ended paused-for-person alone (`pausedOf`; the lead's §8.71
 * ruling 56).
 */
export interface HistorianAsksOfRound {
	readonly unit: string | null;
	readonly round: string;
	readonly asks: readonly HistorianAskRow[];
	readonly reading: HistorianAsksCase;
}

interface LoopStageRecord {
	readonly artifactId: string;
	readonly part: StageRecord['part'];
	readonly status: StageRecord['status'];
	readonly chapterCheck?: 'passed' | 'failed' | 'unavailable';
	readonly targetUnitId?: string;
}

interface LoopWayBack {
	readonly decisionId: string;
	readonly act: typeof REJECTED_RERUN_OPTION | typeof REPLACE_REACHED_WORK_OPTION;
	readonly effect: 'unit-reset' | 'unit-replaced';
	readonly successorUnitId?: string;
	readonly targetUnitId?: string;
	readonly replacements?: readonly {
		readonly predecessorUnitId: string;
		readonly successorUnitId: string;
	}[];
}

interface LoopStageAttempt {
	readonly laneSignOffRound: number;
	readonly outcome: 'limit-denied' | 'unanswered' | 'refused' | 'error' | 'answered-without-success';
	/** Scalar values of the lane's own check; neither its prose nor a request failure's words. */
	readonly limitCheck: Pick<LaneLimitCheck, 'prior' | 'recorded' | 'reserve' | 'ahead' | 'total' | 'limit' | 'allowed'>;
	readonly timedOutAfterMs: number | null;
	readonly requestFailureRecorded: boolean;
}

interface UnlinkedLoopStageAttempt {
	readonly unit: string;
	readonly unitId: string | null;
	readonly openingAssessmentId: null;
	readonly attribution: 'native-round-not-uniquely-recorded';
	readonly stageAttempt: LoopStageAttempt;
}

interface LoopRound {
	readonly undertakingId: string;
	readonly unitId: string;
	readonly openingAssessmentId: string;
	readonly rejectingAssessmentIds: readonly string[];
	readonly records: readonly LoopStageRecord[];
	readonly stageAttempt?: LoopStageAttempt;
	readonly historian: readonly HistorianAskRow[];
	readonly recurrences: readonly {
		readonly id: string;
		readonly assessmentId: string;
		readonly code: typeof KNOWN_FAILURE_RECURRENCE;
		readonly evidenceIds: readonly string[];
	}[];
	readonly wayBack?: LoopWayBack;
	readonly laterAcceptance?: { readonly unitId: string; readonly assessmentIds: readonly string[] };
}


export interface PredecessorReport {
	readonly predecessorId: string;
	readonly startedAt: string | null;
	readonly endReason: string;
	readonly endedAt: string;
	readonly archiveRead: string;
	readonly archivesPresent: readonly string[];
	readonly inheritedBoundary: string;
}

interface BootPolicyRevision {
	readonly policyId: string;
	readonly revision: number;
}

interface ReplacementReport {
	readonly predecessorUnitId: string;
	readonly successorUnitId: string;
	readonly decisionId: string | null;
	/** Present on continued reports, using the linked effect's position relative to the inherited boundary. */
	readonly origin?: 'inherited' | 'current' | 'unknown';
}

export interface RunReport {
	readonly tool: 'phase7/run-report';
	readonly reportVersion: 1;
	/** Design §6 P7-2b: the run measures HEAD with the one fix the sponsor chose. */
	readonly basis: 'HEAD plus P7-2b';
	readonly run: {
		readonly mode: string | null;
		/** ⭐ E3 — the half the run was: `A`, the operator's PWA; `B`, the agent's. */
		readonly half: RunHalf;
		readonly startedAt: string | null;
		readonly endReason: string | null;
		/** D81: a terminal loop sign-off timeout with no individual Stage 7 cell. */
		readonly signOffTimeout?: { readonly unitId: string; readonly act: string; readonly ms: number };
		/**
		 * ⭐⭐ `JAN-EXEC` Phase 7, package O — D24 (design revision 3) — WHAT A RUN THAT ENDED `withheld` NEVER PRESSED, OR NEVER SIGNED
		 * OFF, each unit with the page's reason as the lane recorded it (`withheldOf`); null for a run that ended otherwise. A step the
		 * sponsor performed on the page is said to be performed by them (`withheldIn`).
		 */
		readonly withheld: readonly WithheldUnit[] | null;
		/**
		 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3 — row 13's end reading (design D79; D81's "A person's step and a pause"; the lead's §8.71 ruling 56, as
		 * §8.76 ruling 60 and §8.77 ruling 66 amend it) — WHAT A RUN THAT ENDED `paused-for-person` PAUSED FOR (`pausedOf`): at the sponsor's case, the unit named and that
		 * the sponsor decides, the page's statement left in the lane's record; otherwise the end's detail, whole, in the lane's own words. ⚠ LEFT OUT,
		 * never null, for any other end, so the report of a run that did not pause is the one it was before, byte for byte.
		 */
		readonly paused?: string;
		/** D81: the predecessor's provenance, apart from the current lane. */
		readonly continuedFrom?: PredecessorReport;
		/** The policy revision actually recorded at boot, when observed. */
		readonly bootPolicyRevision?: BootPolicyRevision;
		/** ⭐ Package M (D6) — the order the lane pressed in, as its record says it; null for a record made before package M. */
		readonly pressOrder: readonly string[] | null;
		readonly archiveRead: string;
		readonly archivesPresent: readonly string[];
		readonly events: number;
		readonly objects: number;
		readonly contentRows: number | null;
	};
	readonly answer: {
		readonly alwaysStated: readonly string[];
		readonly counts: Readonly<Record<CellValue, number>>;
		readonly open: number;
		/**
		 * Cells that were reached and could have failed — as intended, or broke. A "Yes" may count only these (§1); a cell
		 * vacuous by construction or not measured in this half never counts, and an open or unreached one is not yet a Yes.
		 */
		readonly measured: number;
		/** Breaks no register entry names yet: each owes one before P7-5 reports it (`MatrixCell.unregistered`). */
		readonly brokeUnregistered: number;
	};
	readonly matrix: readonly MatrixCell[];
	readonly units: readonly UnitSummary[];
	/** D81: retired units remain as linked history beside their successors. */
	readonly replacements?: readonly ReplacementReport[];
	/** ⭐ E3 (C4, C5) — half B's authoring; null in half A. */
	readonly authoring: AuthoringSummary | null;
	readonly pairing: PairingReport;
	readonly reviewerCalls: ReviewerCalls;
	readonly audit: AuditReport;
	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2 — row 33 (`REG-F-677`; the lead's §8.3 ruling 5, §8.4 ruling 15) — each round the stage records name that
	 * holds an ask of the Historian, in the order they first name it (`historianAsksOfRun`). Left out, not emptied, where no round holds one.
	 */
	readonly retainedSessions?: readonly RetainedSessionOwner[];
	readonly loopRounds?: readonly LoopRound[];
	readonly unlinkedLoopStageAttempts?: readonly UnlinkedLoopStageAttempt[];
	readonly historianAsks?: readonly HistorianAsksOfRound[];
	/** D89: the selected archive's recorded replacement reads for this Undertaking, where present. */
	readonly earlierAttemptReads?: readonly EarlierAttemptReadReceipt[];
	/**
	 * ⭐ E12's polish (fix2's F9) — `rows`, the verdict that speaks per (unit, policy), the latest; `history`, each one a later
	 * one superseded, its `supersededBy` naming the verdict that speaks.
	 */
	readonly declaredVerdicts: {
		readonly expected: number;
		readonly rows: readonly DeclaredVerdict[];
		readonly history: readonly DeclaredVerdict[];
	};
	readonly adjudication: { readonly classes: readonly string[]; readonly rows: readonly AdjudicationRow[] };
	readonly manifest: {
		readonly commands: number;
		readonly excluded: number;
		readonly ordinal: string;
		readonly unrecordedRuns: Readonly<Record<string, number | null>>;
	};
	readonly problems: readonly string[];
}

export interface RunReportOutput {
	readonly report: RunReport;
	readonly manifest: CommandManifest;
	readonly excluded: ExcludedCommands;
}

// ── SMALL READERS: a stored field read as the type it should be, or its empty value ──────────────────────────────────

export const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
export const rec = (v: unknown): Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const int = (v: unknown): number | null => (typeof v === 'number' && Number.isSafeInteger(v) ? v : null);
const bool = (v: unknown): boolean | null => (typeof v === 'boolean' ? v : null);
const bySequence = (a: StoredObject, b: StoredObject): number => a.firstSequence - b.firstSequence;
const byCodeUnit = (a: string, b: string): number => Number(a > b) - Number(a < b);
const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
/** ` (text)`, or nothing when there is no text. */
const inParens = (text: string | null | undefined): string => (text ? ` (${text})` : '');
/** ` (a, b)` of the ids, or nothing when there are none. */
const idsInParens = (ids: readonly string[]): string => (ids.length === 0 ? '' : ` (${ids.join(', ')})`);
/** A floor's policy as a line lists it: its id, then its state. */
const policyAndState = (f: { readonly policyId: string; readonly state: string }): string => `${f.policyId} ${f.state}`;
/** A reasoning review's part as a line lists it: its type's name, then its state. */
const partAndState = (p: { readonly typeName: string; readonly state: string }): string => `${p.typeName} ${p.state}`;
/** A unit a withheld run held back, as the header lists it: its title, then the lane's reason. */
const withheldEntry = (w: WithheldUnit): string => `${w.title} — ${w.reason}`;

/** The Undertaking workspace's directory, as `workspace-host.ts` derives it from `JPWB_DEMO_DB` and the owner id. */
export function workspaceDirectoryFor(demoDb: string, undertakingId: string): string {
	const fingerprint = createHash('sha256').update(undertakingId, 'utf8').digest('hex').slice(0, 16);
	return `${demoDb}.workspaces/${undertakingId}-${fingerprint}`;
}

/** Whether `text` names an absolute path as the manifest format reads one (`rerun-commands.ts` `absolutePath`). */
const absolutePath = (text: string): boolean =>
	/^[A-Za-z]:/.test(text) || /^[\\/]/.test(text) || /^file:/i.test(text);

/** The options whose value is a test-name pattern, never a path (`rerun-commands.ts` `PATTERN_OPTIONS`). */
const PATTERN_OPTIONS: ReadonlySet<string> = new Set(['--test-name-pattern', '--test-skip-pattern']);

/** A path with `/` for every separator, normalized, with no trailing `/`. */
function normalizedPath(path: string): string {
	let n = posix.normalize(path.replaceAll('\\', '/'));
	while (n.length > 1 && n.endsWith('/')) n = n.slice(0, -1);
	return n;
}

/**
 * ⭐ `text`, an absolute path, made relative to the workspace `root` — `/`-separated, `.` for the root itself — or undefined
 * when it lies outside it. Both separators, and a drive letter in either case: Pi prints the working directory with `/`
 * (`REG-F-536`), Node's own messages use `\`, and Windows reads `e:` and `E:` alike. ⚠ A drive path is compared without
 * case, as Windows compares it; a POSIX one with case.
 */
export function relativeToWorkspace(text: string, root: string): string | undefined {
	if (/^file:/i.test(text)) return undefined;
	const path = normalizedPath(text);
	const base = normalizedPath(root);
	const key = (p: string): string => (/^[A-Za-z]:/.test(base) ? p.toLowerCase() : p);
	if (key(path) === key(base)) return '.';
	if (!key(path).startsWith(`${key(base)}/`)) return undefined;
	return path.slice(base.length + 1);
}

/** The five shortfalls of the execution envelope, by their whole sentences (`execution-contract.ts`). */
const SHORTFALLS: readonly (readonly [string, string])[] = [
	// ⚠ The first two share their first seven words and part at the next character — a comma, a full stop — so each is
	// matched WHOLE, punctuation included: a prefix would read the narration case (`REG-F-519`) as the other.
	['The answer is not a JSON object, so the execution contract’s envelope could not be read.', 'not-json'],
	['The answer is not a JSON object.', 'not-an-object'],
	['The answer carries no `workProduct` field', 'no-work-product'],
	['The envelope declared no `rationale`', 'no-rationale'],
	['A `rationale` object was returned with no account in it.', 'empty-account']
];

/** The K9 class of an EXECUTION exchange's parse: its outcome, and for a shortfall which of the five it was. */
export function parseClass(parseOutcome: unknown): string {
	const p = rec(parseOutcome);
	const outcome = str(p.outcome) || 'UNKNOWN';
	if (outcome !== 'SCHEMA_COERCION_FAILED') return outcome;
	const detail = str(p.detail);
	return `${outcome}:${SHORTFALLS.find(([sentence]) => detail.includes(sentence))?.[1] ?? 'other'}`;
}

// ── THE INDEX ────────────────────────────────────────────────────────────────────────────────────────────────────────

interface Index {
	readonly byId: ReadonlyMap<string, StoredObject>;
	readonly ofType: (type: string) => readonly StoredObject[];
	readonly events: readonly StoredEvent[];
	readonly eventsOfType: (type: string) => readonly StoredEvent[];
	readonly completionOf: ReadonlyMap<string, StoredEvent>;
	/** ⭐ P7-6 B7 — each aggregate's correlation: its first event's that carries one (a floor run's token, for a review). */
	readonly correlationOf: ReadonlyMap<string, string>;
	readonly criteriaOf: ReadonlyMap<string, readonly { criterionId: string; result: string }[]>;
	readonly observationsOf: ReadonlyMap<string, readonly { code: string; severity: string }[]>;
	/** ⭐⭐ Package L5 — D57 — each assessment's `VALIDATOR_EXECUTION_FAILED` statements, from its recorded observations. */
	readonly executionFailuresOf: ReadonlyMap<string, readonly string[]>;
	readonly content: ReadonlyMap<string, StoredContent> | null;
}

/** `map[key]`, with `value` appended. */
function append<K, V>(map: Map<K, V[]>, key: K, value: V): void {
	const list = map.get(key);
	if (list === undefined) map.set(key, [value]);
	else list.push(value);
}

function indexOf(store: StoreRows): Index {
	const byType = new Map<string, StoredObject[]>();
	for (const o of store.objects) append(byType, o.objectType, o);
	for (const list of byType.values()) list.sort(bySequence);
	const events = [...store.events].sort((a, b) => a.sequence - b.sequence);
	const byEventType = new Map<string, StoredEvent[]>();
	const completionOf = new Map<string, StoredEvent>();
	const correlationOf = new Map<string, string>();
	const criteriaOf = new Map<string, { criterionId: string; result: string }[]>();
	const observationsOf = new Map<string, { code: string; severity: string }[]>();
	const executionFailuresOf = new Map<string, string[]>();
	for (const e of events) {
		append(byEventType, e.eventType, e);
		if (str(e.correlationId) !== '' && !correlationOf.has(e.aggregateId)) correlationOf.set(e.aggregateId, str(e.correlationId));
		const assessmentId = str(e.payload.assessmentId);
		if (e.eventType === 'AssuranceAssessmentCompleted') completionOf.set(assessmentId || e.aggregateId, e);
		else if (e.eventType === 'AssuranceCriterionEvaluated')
			append(criteriaOf, assessmentId, { criterionId: str(e.payload.criterionId), result: str(e.payload.result) });
		else if (e.eventType === 'AssuranceObservationRecorded') {
			append(observationsOf, assessmentId, { code: str(e.payload.findingCode), severity: str(e.payload.severity) });
			// ⭐⭐ Package L5 — D57 — and a validator's refusal by its statement: what a review that was not sent says of itself.
			if (str(e.payload.findingCode) === VALIDATOR_EXECUTION_FAILED)
				append(executionFailuresOf, assessmentId, str(e.payload.statement));
		}
	}
	return {
		byId: new Map(store.objects.map((o) => [o.id, o])),
		ofType: (type) => byType.get(type) ?? [],
		events,
		eventsOfType: (type) => byEventType.get(type) ?? [],
		completionOf,
		correlationOf,
		criteriaOf,
		observationsOf,
		executionFailuresOf,
		content: store.content === null ? null : new Map(store.content.map((c) => [c.storageKey, c]))
	};
}

// ── THE LANE'S OWN RECORD (`lane/run.json`), read loosely: every field may be missing ────────────────────────────────

/** What the lane kept of one Begin & Execute: its answer, or — `timedOutAfterMs` set — that none came within the allowance. */
export interface LanePress {
	readonly status: number | null;
	readonly envelopeType: string | null;
	readonly timedOutAfterMs: number | null;
}

interface LaneUnit {
	readonly order: number | null;
	readonly slug: string;
	readonly unitId: string | null;
	readonly beginExecute: LanePress | null;
	readonly stopped: boolean | null;
	readonly upstreamNotAssured: boolean | null;
	readonly limitPrior: number | null;
	readonly signOffAttempted: boolean;
	/**
	 * ⭐ E12's re-review F1 (D4) — the sign-off act that gave no answer within its bound, by its button's name, and the bound:
	 * the run ended there. null when none did, and for a record written before E12's re-review, which kept no act's bound.
	 */
	readonly signOffOutlasted: { readonly act: string; readonly ms: number } | null;
	/** ⭐ E12's re-review F1 (D4) — a recovery act the rule pressed gave no answer within its bound: the run ended there. */
	readonly recoveryOutlasted: boolean;
	/**
	 * ⭐ E12's polish (fix2's F8; the lead's delegated decision of 2026-10-15, to be registered) — WHAT THE LANE HELD BACK OF THE
	 * SIGN-OFF: before which act, why in the lane's own words (`notPressed`), and the limit check it read first — before Record
	 * Assurance (a dry run's rehearsal, `REG-D-112` (b), or the limit, D8), or before the rule's re-run of the declared reviews
	 * (the limit). null when it held nothing back, and for a record written before E12F, which kept no such field.
	 */
	readonly signOffHeldBack: {
		readonly before: string;
		readonly reason: string;
		readonly check: LaneLimitCheck | null;
	} | null;
	/** ⭐ E12's polish (the same decision) — every read of the limit the lane recorded for the unit, in the order it made them. */
	readonly limitChecks: readonly LaneLimitCheck[];
	/**
	 * ⭐ R3-B F4 (the lead's round-3 item 4) — WHERE THE LANE STOPPED, when it
	 * skipped this unit's sign-off after stopping at ANOTHER unit's limit check: that unit's slug, and the act its check was
	 * read before (`signOffsSkipped`). ⭐ R4 (the lead's round-4 item 3) — or after another unit's sign-off act that got no
	 * answer: that unit's slug, and the act (`unanswered`). null when the lane did not skip it so.
	 */
	readonly signOffSkippedAt:
		| { readonly slug: string; readonly before: string }
		| { readonly slug: string; readonly unanswered: string }
		| null;
	/**
	 * ⭐ `JAN-EXEC` Phase 7, package M (`REG-D-135` (2); design D4, D6) — why the lane never pressed it, in the page's words where
	 * the page withheld it (`not started: …`); null for a unit pressed, and for a record made before package M.
	 */
	readonly notStarted: string | null;
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package M (`REG-D-135` (2); design D6) — THE ORDER THE LANE PRESSED IN, as its record says it
 * (`order.pressed`, by slug); null for a record made before package M, whose lane pressed the root first, then the phases in
 * the tree's order — its units' order — and signed them off after. ⛔ The report read every order off the units' NUMBERS,
 * which are the tree's: since package M the root is pressed last, and its archive, `01-root`, is taken after all the others.
 */
export function pressOrderOf(run: unknown): readonly string[] | null {
	const pressed = rec(rec(run).order).pressed;
	return Array.isArray(pressed) && pressed.every((x) => typeof x === 'string') ? (pressed as string[]) : null;
}

/** ⭐ Package O (D24) — one unit a run that ended `withheld` never pressed, or pressed and never signed off, and why. */
export interface WithheldUnit {
	readonly slug: string;
	readonly title: string;
	/**
	 * In the lane's words: the page's reason for a unit never pressed (`notStarted`), or why a pressed unit was never signed off; of a person's
	 * step that is completed, how (`withheldIn`).
	 */
	readonly reason: string;
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package O — D24 (design revision 3) — WHAT A RUN THAT ENDED `withheld` WITHHELD, read from its own record:
 * each unit never pressed, with the page's reason as the lane recorded it (`notStarted`), and each pressed unit whose Record
 * Assurance was never pressed, and why — in the run's order. Null for a run that ended otherwise: D24's list belongs to the end
 * that names it. ⛔ RESTATED, NOT IMPORTED: the lane's `withheldUnitsOf` (`phase7-operator.ts`) loads Playwright;
 * `verif/phase7-half-b.test.ts` holds the two to one reading.
 */
export function withheldOf(run: unknown): readonly WithheldUnit[] | null {
	if (str(rec(rec(run).end).reason) !== 'withheld') return null;
	const units = rec(run).units;
	return (Array.isArray(units) ? units : []).map(rec).flatMap((u): WithheldUnit[] => {
		if (typeof u.supersededBy === 'string' || acceptedState(str(rec(u.recordedState).lifecycleState))) return [];
		const named = { slug: str(u.slug), title: str(u.title) || str(u.slug) };
		if (u.beginExecute === null || u.beginExecute === undefined) {
			const reason = str(u.notStarted) || 'not started: never pressed';
			// The private lane keeps the native reason. The shareable report carries only its location.
			const pointer = str(rec(u.inheritedWait).reason) === ''
				? ''
				: ' The stored wait reason is in the lane’s record (lane/run.json)';
			return [{ ...named, reason: reason + pointer }];
		}
		if ((rec(u.signOff).recordAssurance ?? null) !== null) return [];
		const why =
			bool(u.stopped) === true
				? 'it stopped, and the lane presses no sign-off of a unit that stopped'
				: 'its row offered no Record Assurance';
		return [{ ...named, reason: `pressed, and its sign-off never attempted: ${why}` }];
	});
}

/** How a person's step came to be completed; undefined for one that is not, and for any other unit. */
function personStepCompletedBy(v: UnitView): string | undefined {
	if (v.performedPersonDecision !== undefined)
		return 'performed by the sponsor on the page, not pressed by the lane; stage 7 says how far its sign-off went';
	return unprovedPersonStep(v) && `completed, not pressed by the lane; ${v.notCredited}`;
}

/**
 * The same list, corrected by the archive for each person's step that is completed. The lane presses none, so its own record says of one completed
 * since that it was not started.
 */
const withheldIn = (run: unknown, views: readonly UnitView[]): readonly WithheldUnit[] | null =>
	withheldOf(run)?.map((unit) => {
		const view = unit.reason.startsWith('not started: ') ? views.find((v) => v.unit.lane?.slug === unit.slug) : undefined;
		return { ...unit, reason: (view && personStepCompletedBy(view)) ?? unit.reason };
	}) ?? null;

/** ⭐⭐ L17c-3 (the lead's §8.76 ruling 60) — what the paused line says after the unit's title at the sponsor's case: that the sponsor decides. */
const SPONSOR_DECIDES_PAUSE = 'the sponsor decides; the page’s statement is in the lane’s record (lane/run.json), not quoted here';

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3 — row 13's end reading (design D79; D81's "A person's step and a pause"; the lead's §8.71 ruling 56, as §8.76 ruling
 * 60 and §8.77 ruling 66 amend it) — WHAT A RUN THAT ENDED `paused-for-person` PAUSED FOR, read from its own record, never from the detail's words:
 *   · THE SPONSOR'S CASE — a unit of the lane's record that holds the page's statement that the sponsor decides (`sponsorDecides`, a string) at any round
 *     of its sign-off (`signOffRounds`): its title, then that the sponsor decides. ⛔ Never the statement, nor the detail that holds it: the statement may
 *     quote the Historian's reason, and nothing here quotes content (this file's header; ruling 60, as package L17c-2's ruling 18 keeps the reason out).
 *     At most one unit holds one: the lane's record is built fresh at each run, and the lane ends at its first such case;
 *   · otherwise the end's detail, whole, which is then the lane's own words: the person's step (ruling 54), or the way back that is the person's choice
 *     with no single candidate of the workhorse's type.
 * Undefined for a run that ended otherwise, so the field and its line are left out (`buildRunReport`, `headerLines`). ⚠ Stated limits: a later change
 * that carries a unit's record from one run into the next must revisit this reading (ruling 66); and the cause of the third sponsor's case, the step-back
 * not recorded, is read by no section of the report (ruling 60).
 */
function pausedOf(run: unknown): string | undefined {
	const end = rec(rec(run).end);
	if (str(end.reason) !== 'paused-for-person') return undefined;
	const units = rec(run).units;
	const decides = (Array.isArray(units) ? units : [])
		.map(rec)
		.find((u) => signOffRounds(rec(u.signOff)).some((round) => typeof round.sponsorDecides === 'string'));
	return decides === undefined ? str(end.detail) : `${str(decides.title) || str(decides.slug)}: ${SPONSOR_DECIDES_PAUSE}`;
}

/**
 * ⭐ E12's polish (fix2's F8) — ONE READ OF THE LIMIT THE LANE RECORDED BEFORE A PAID ACT (D8; `E12F` F2): prior + recorded +
 * reserve + ~~the act's own worst case~~ ⭐ what the act counts (`ahead`, 0 where it counted none; `REG-D-114` (14), as
 * amended 2026-10-16), and whether the lane let the act through
 * (`allowed`) or held it back. ⛔ The merge's fix round, F2 — ~~BY ONE OF TWO RULES (`phase7-operator.ts`): `limitCheck`, before a
 * phase, a re-run of one, a sign-off or a re-run of its declared reviews, lets an act through only with the total UNDER the
 * limit; `limitCheckAhead`, before half B's Send and before half B's root's press, lets it through AT the limit too.~~
 * ⭐ ONE RULE since (the lead's delegated decision of 2026-10-16, registered as REG-D-114 (14)): every check lets an act
 * through with its total AT MOST the limit, what it counts of the act always recorded (`ahead`: ~~a phase's and a re-run's
 * first call~~ ~~⭐ R3-B's fix round, F1: the act's worst case, a phase's and a re-run's too~~ ⭐ `REG-D-114` (14), as amended
 * 2026-10-16: ~~one try's reserve~~ ⭐ (package L, D16; `REG-D-135` (4)) the press's whole worst case before a phase, a re-run of
 * its work or of its review (its refused reviews), and a MODEL root's press; an act's
 * worst case before a sign-off, a re-run of its declared reviews and Send — and, since, what it counted, in words,
 * `counted`). ⚠ A record made before it may hold a total AT the limit held back, by the first rule.
 */
export interface LaneLimitCheck {
	/** The unit's slug; `authoring` for half B's read before Send (`AUTHORING_READ`). */
	readonly unit: string;
	/**
	 * What it was read before: the unit's Begin & Execute, a re-run of it, its sign-off, or a re-run of its declared reviews —
	 * or Send ⭐ (the review in parts, B6), and Send counted again for the inventory its turn staged (`AUTHORING_INVENTORY_READ`).
	 */
	readonly before: string;
	readonly prior: number;
	readonly recorded: number;
	readonly reserve: number;
	readonly ahead: number;
	/**
	 * ⭐ `REG-D-114` (14), as amended 2026-10-16 — what `ahead` counted, in the lane's own words (`phase7-operator.ts`,
	 * `COUNTED_AHEAD`): one try's reserve, an act's worst case, or none; null for a read recorded before the lane said it.
	 */
	readonly counted: string | null;
	readonly total: number;
	readonly limit: number;
	readonly allowed: boolean;
}

/** A limit check the lane recorded, read loosely: null when it holds no total, limit or verdict to read. */
function laneLimitCheck(unit: string, before: string, v: unknown): LaneLimitCheck | null {
	const c = rec(v);
	const [prior, recorded, reserve, total, limit, allowed] = [int(c.prior), int(c.recorded), int(c.reserve), int(c.total), int(c.limit), bool(c.allowed)];
	if (prior === null || recorded === null || reserve === null || total === null || limit === null || allowed === null) return null;
	return { unit, before, prior, recorded, reserve, ahead: int(c.ahead) ?? 0, counted: str(c.counted) || null, total, limit, allowed };
}

/** The rule's re-run a recovery act's limit check was read before, by its act. */
const RECOVERY_READ: Readonly<Record<string, string>> = {
	rerunReview: 'the rule’s re-run of its review',
	rerunWork: 'the rule’s re-run of its work'
};
const BEFORE_BEGIN_EXECUTE = 'its Begin & Execute';
/** ⭐ E12's polish — what a sign-off's hold, and its limit check, was read before. */
const BEFORE_RECORD_ASSURANCE = 'Record Assurance';
const BEFORE_DECLARED_RERUN = 'the rule’s re-run of its declared reviews';
const BEFORE_STAGE = 'Run the assurance stage';
const BEFORE_HISTORIAN_AGAIN = 'Ask the Historian again';
/** ⭐⭐ `JAN-EXEC` Phase 7, package L16 — D71 (`REG-D-163` (2)) — and the rule's re-run of the work its declared reviews rejected. */
const BEFORE_REJECTED_RERUN = 'the rule’s re-run of the work its declared reviews rejected';

/** Limit checks in the order the lane can reach them within one sign-off round (D8, D71, D82). */
const SIGN_OFF_LIMITS = [
	['limitCheck', BEFORE_RECORD_ASSURANCE],
	['rerunLimitCheck', BEFORE_DECLARED_RERUN],
	['stageLimitCheck', BEFORE_STAGE],
	['historianAgainLimitCheck', BEFORE_HISTORIAN_AGAIN],
	['rejectedRerunLimitCheck', BEFORE_REJECTED_RERUN]
] as const;

function deniedSignOffLimit(round: Record<string, unknown>) {
	return SIGN_OFF_LIMITS.find(([field]) => bool(rec(round[field]).allowed) === false);
}

/** ⭐ E12's re-review F1 — the sign-off's acts, by the field the lane records each in and the button's name. */
const LOOP_SIGN_OFF_ACTS = [
	['stage', BEFORE_STAGE],
	['historianAgain', BEFORE_HISTORIAN_AGAIN],
	['sendBack', 'Send the work back']
] as const;

const SIGN_OFF_ACTS = [
	['recordAssurance', 'Record Assurance'],
	['rerunDeclared', 'Re-run the declared reviews'],
	['markSatisfied', 'Mark Satisfied'],
	...LOOP_SIGN_OFF_ACTS,
	// ⭐⭐ `JAN-EXEC` Phase 7, package L16 — D71 (`REG-D-163` (2)) — and the rule's re-run of the work its declared reviews rejected.
	['rejectedRerun', 'Re-run the work with the reviews’ findings']
] as const;

function recordedSignOffAct(round: Record<string, unknown>, field: (typeof SIGN_OFF_ACTS)[number][0]) {
	const value = rec(round[field]);
	return field === 'sendBack' ? rec(value.act) : value;
}

/** The first sign-off act that outlasted its bound, including acts in later D71 rounds. */
function signOffOutlasted(signOff: Record<string, unknown>): LaneUnit['signOffOutlasted'] {
	for (const round of signOffRounds(signOff)) {
		for (const [field, act] of SIGN_OFF_ACTS) {
			const ms = int(recordedSignOffAct(round, field).timedOutAfterMs);
			if (ms !== null) return { act, ms };
		}
	}
	return null;
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3 — the lead's §8.77 ruling 66 — THE ROUNDS OF A UNIT'S SIGN-OFF, in their order, as the lane keeps them: the first
 * round's record, then the round after each re-run of the unit's rejected work (D71), each kept inside the round's before it (`afterRerun`, one deeper for
 * each further round; `phase7-operator.ts`, `SignOffRound.wrap`). ⭑ The report's pause, unanswered acts and limit readers share this round order.
 */
function signOffRounds(signOff: Record<string, unknown>): Record<string, unknown>[] {
	const rounds = [signOff];
	let next = signOff.afterRerun;
	while (next !== null && next !== undefined) {
		const round = rec(next);
		rounds.push(round);
		next = round.afterRerun;
	}
	return rounds;
}

/**
 * ⭐ R3-B F4 (the lead's round-3 item 4) — THE SIGN-OFFS THE LANE SKIPPED AFTER
 * IT STOPPED AT A LIMIT CHECK, each with where it stopped. The lane signs off the phases that did not stop, in order, then the
 * root, the record's first unit. A denied sign-off limit in any of its rounds ends that loop (`runTheLane`, D8).
 * Every unit after it in that order whose record
 * holds no sign-off was skipped there. ⚠ A unit the record does not say stopped is taken to be in the order: one never
 * pressed is read as never begun before its sign-off is (`completion`).
 * ⭐ R4 (the lead's round-4 item 3) — AND A SIGN-OFF ACT THAT GOT NO ANSWER ENDS THAT LOOP TOO (D4: nothing is pressed beside
 * an act the server may still be running) — past its bound, or lost in transit, whichever act it was (`SIGN_OFF_ACTS`) — so
 * every later unit whose record holds no sign-off was skipped after it. ⛔ Each read "its sign-off was never attempted".
 */
function signOffsSkipped(
	rows: readonly Record<string, unknown>[],
	pressed: readonly string[] | null
): Map<Record<string, unknown>, LaneUnit['signOffSkippedAt']> {
	const skipped = new Map<Record<string, unknown>, LaneUnit['signOffSkippedAt']>();
	let stop: LaneUnit['signOffSkippedAt'] = null;
	// ⭐ Package M (D6) — the lane's sign-offs, in the order it made them: each pressed unit's right after its press, in the
	// order the record says it pressed (`pressOrderOf`); ⛔ before package M, the phases that did not stop, then the root.
	const order =
		pressed === null
			? [...rows.slice(1).filter((x) => bool(x.stopped) !== true), ...rows.slice(0, 1)]
			: pressed.map((slug) => rows.find((x) => str(x.slug) === slug)).filter((x): x is Record<string, unknown> => x !== undefined);
	for (const r of order) {
		if (stop !== null) {
			if (r.signOff === null || r.signOff === undefined) skipped.set(r, stop);
			continue;
		}
		const slug = str(r.slug);
		for (const round of signOffRounds(rec(r.signOff))) {
			const unanswered = SIGN_OFF_ACTS.find(([field]) => {
				const act = recordedSignOffAct(round, field);
				return int(act.timedOutAfterMs) !== null || str(act.requestFailure) !== '';
			});
			if (unanswered !== undefined) {
				stop = { slug, unanswered: unanswered[1] };
				break;
			}
			const held = deniedSignOffLimit(round);
			if (held !== undefined) {
				stop = { slug, before: held[1] };
				break;
			}
		}
	}
	return skipped;
}

function laneUnits(run: unknown): LaneUnit[] {
	const units = rec(run).units;
	const rows = (Array.isArray(units) ? (units as unknown[]) : []).map(rec);
	// ⭐ R3-B F4 — where the lane stopped its sign-offs, for each unit it skipped after.
	const skipped = signOffsSkipped(rows, pressOrderOf(run));
	return rows.map((r) => {
		const pressed = r.beginExecute !== null && r.beginExecute !== undefined;
		const be = rec(r.beginExecute);
		const signOff = rec(r.signOff);
		return {
			order: int(r.order),
			slug: str(r.slug),
			unitId: str(r.unitId) || null,
			// ⛔ D4 — `timedOutAfterMs` IS KEPT: a press that outlasted its allowance ended the run there, and its unit's
			// archive was taken while the server was still running it (`phase7.live.ts`; `REG-F-527`).
			beginExecute: pressed
				? { status: int(be.status), envelopeType: str(be.envelopeType) || null, timedOutAfterMs: int(be.timedOutAfterMs) }
				: null,
			stopped: bool(r.stopped),
			upstreamNotAssured: bool(r.upstreamNotAssured),
			limitPrior: int(rec(r.limitCheck).prior),
			// ⛔ `E12F` F1, F2 — a sign-off the lane HELD BACK before Record Assurance (a dry run's, `REG-D-112` (b), or the
			// limit's, D8) records why in `notPressed` and pressed nothing: never attempted. One whose Record Assurance was
			// pressed was attempted, whatever was held back after it. ⚠ A record written before E12F carries no such field.
			signOffAttempted:
				r.signOff !== null &&
				r.signOff !== undefined &&
				(str(signOff.notPressed) === '' || (signOff.recordAssurance ?? null) !== null),
			signOffOutlasted: signOffOutlasted(signOff),
			recoveryOutlasted: (Array.isArray(r.recovery) ? (r.recovery as unknown[]) : []).some(
				(x) => int(rec(x).timedOutAfterMs) !== null
			),
			signOffHeldBack: heldBackOf(str(r.slug), signOff),
			limitChecks: limitChecksOf(str(r.slug), r, signOff),
			signOffSkippedAt: skipped.get(r) ?? null,
			notStarted: str(r.notStarted) || null
		};
	});
}

/**
 * ⭐ E12's polish (fix2's F8) — the sign-off's hold, from its record (`LaneUnit.signOffHeldBack`): with Record Assurance
 * pressed, what the lane held back was the rule's re-run of the declared reviews, read before it; else the sign-off itself.
 */
function heldBackOf(slug: string, signOff: Record<string, unknown>): LaneUnit['signOffHeldBack'] {
	for (const [depth, round] of signOffRounds(signOff).entries()) {
		const reason = str(round.notPressed);
		if (reason === '') continue;
		const held = deniedSignOffLimit(round);
		if (held !== undefined) {
			const [field, before] = held;
			const checkLabel = field === 'limitCheck' ? 'its sign-off' : before;
			return { before, reason, check: laneLimitCheck(slug, checkLabel, round[field]) };
		}
		// Older initial records can say why they withheld a press without a complete limit check.
		if (depth > 0) continue;
		if ((round.rejectedRerunLimitCheck ?? null) !== null)
			return { before: BEFORE_REJECTED_RERUN, reason, check: laneLimitCheck(slug, BEFORE_REJECTED_RERUN, round.rejectedRerunLimitCheck) };
		if ((round.recordAssurance ?? null) !== null)
			return { before: BEFORE_DECLARED_RERUN, reason, check: laneLimitCheck(slug, BEFORE_DECLARED_RERUN, round.rerunLimitCheck) };
		return { before: BEFORE_RECORD_ASSURANCE, reason, check: laneLimitCheck(slug, 'its sign-off', round.limitCheck) };
	}
	return null;
}

/** ⭐ E12's polish (fix2's F8) — every read of the limit the lane recorded for one unit, in its order (`LaneUnit.limitChecks`). */
function limitChecksOf(slug: string, r: Record<string, unknown>, signOff: Record<string, unknown>): LaneLimitCheck[] {
	const recovery = Array.isArray(r.recovery) ? (r.recovery as unknown[]) : [];
	return [
		laneLimitCheck(slug, BEFORE_BEGIN_EXECUTE, r.limitCheck),
		...recovery.map((x) => laneLimitCheck(slug, RECOVERY_READ[str(rec(x).act)] ?? `the rule’s ${str(rec(x).act)}`, rec(x).limitCheck)),
		...signOffRounds(signOff).flatMap((round, index) => {
			const signOffLabel = index === 0 ? 'its sign-off' : 'its sign-off after that re-run';
			return SIGN_OFF_LIMITS.map(([field, before]) =>
				laneLimitCheck(slug, field === 'limitCheck' ? signOffLabel : before, round[field])
			);
		})
	].filter((c): c is LaneLimitCheck => c !== null);
}

// ── THE UNITS ────────────────────────────────────────────────────────────────────────────────────────────────────────

interface Unit extends UnitSpec {
	/** An explicit null marks a replacement-aware view with no uniquely recorded archive identity. */
	readonly recordedArchive?: string | null;
	readonly object: StoredObject | null;
	readonly lane: LaneUnit | null;
	readonly plan: StoredObject | null;
	readonly tries: readonly StoredObject[];
	readonly artifacts: readonly StoredObject[];
	readonly evidence: readonly StoredObject[];
}

/** What stage 2 measures: a unit per type, none twice, each phase a child of the root. */
interface UnitStructure {
	readonly missing: readonly string[];
	readonly duplicated: readonly string[];
	readonly orphaned: readonly string[];
	/**
	 * ⭐ E3 (C2) — half B: the units, and the conditional children the published PWA declares, which instantiation offers to
	 * no one (`REG-F-516`). Absent in half A, whose children are all M1 (§3.2).
	 */
	readonly halfB?: {
		readonly units: number;
		readonly conditional: readonly string[];
		/** ⭐ `REG-D-112` (finding 4) — units the plan does not make under their parent: each slug, and its parent's title. */
		readonly unplanned: readonly { readonly slug: string; readonly parentTitle: string }[];
		/** ⭐ `REG-D-112` (finding 4) — permitted children the plan cannot resolve: instantiation refuses such a PWA. */
		readonly unresolved: readonly string[];
	};
}

/** ⭐ E3 — the half a run was, by its own record: `B` when the lane says so, else `A`, as every run before E3 was. */
export type RunHalf = 'A' | 'B';
export function halfOf(lane: LaneRows): RunHalf {
	return str(rec(lane.run).half) === 'B' || str(rec(lane.boot).half) === 'B' ? 'B' : 'A';
}

/** ⭐ E3 — the lane's record of half B's authoring (`phase7-operator.ts`, `AuthoringRecord`), read loosely. */
const authoringOf = (lane: LaneRows): Record<string, unknown> => rec(rec(lane.run).authoring);

/** ⛔ The merge's fix round, F3 — what half B's read of the limit before Send is listed as among the lane's reads. */
const AUTHORING_READ = { unit: 'authoring', before: 'Send' } as const;
/** ⭐ The review in parts, B6 — and what Send's check counted again for the inventory the turn staged is listed as. */
const AUTHORING_INVENTORY_READ = 'Send, counted again for the inventory its turn staged';

/**
 * ⛔ The merge's fix round, F3 — HALF B'S FIRST READ OF THE LIMIT, kept on the lane's authoring record (`AuthoringRecord.limitCheck`):
 * read before Send, the authoring floor's worst case counted. None in half A, and none in a dry run, which stops before Send.
 * ⭐ The review in parts, B6 (design D11) — AND SEND'S CHECK COUNTED AGAIN for the inventory the turn staged, where it staged more
 * than Send's check anticipated (`AuthoringRecord.inventoryCheck`): so a larger candidate's worst case is stated beside the
 * smaller estimate, and where it passes the limit the read says so. ⛔ Package L2, D20: the lane makes that read no more — Send
 * counts the allowance it hands the authoring review, a bound for any inventory — so only a run recorded before D20 lists it.
 */
function authoringLimitChecks(lane: LaneRows): LaneLimitCheck[] {
	return [
		laneLimitCheck(AUTHORING_READ.unit, AUTHORING_READ.before, authoringOf(lane).limitCheck),
		laneLimitCheck(AUTHORING_READ.unit, AUTHORING_INVENTORY_READ, authoringOf(lane).inventoryCheck)
	].filter((c): c is LaneLimitCheck => c !== null);
}

/** The run's Undertaking: the one the lane's units belong to, else the store's only one. */
function undertakingOf(ix: Index, lane: readonly LaneUnit[], problems: string[]): string | null {
	const named = new Set(lane.map((u) => u.unitId).filter((id): id is string => id !== null));
	const owners = [...new Set([...named].map((id) => str(ix.byId.get(id)?.state.undertakingId)).filter((o) => o !== ''))];
	if (owners.length === 1) return owners[0]!;
	if (owners.length > 1) {
		problems.push(`lane/run.json names units of ${owners.length} Undertakings`);
		return null;
	}
	const undertakings = ix.ofType('UNDERTAKING');
	if (undertakings.length === 1) return undertakings[0]!.id;
	problems.push(`the store holds ${undertakings.length} Undertakings and lane/run.json names none of their units`);
	return null;
}

/** One unit of the run, with what the record holds of it. */
function unitOf(
	ix: Index,
	spec: UnitSpec,
	undertakingId: string | null,
	lane: readonly LaneUnit[],
	problems: string[],
	useLaneIdentity = false
) {
	const byUnitId = useLaneIdentity && spec.unitId !== undefined
		? lane.filter((unit) => unit.unitId === spec.unitId) : [];
	const laneUnit = useLaneIdentity
		? (byUnitId.length === 1 ? byUnitId[0]! : null)
		: lane.find((unit) => unit.slug === spec.slug) ?? null;
	const order = laneUnit?.order;
	const slug = laneUnit?.slug ?? '';
	const recordedArchive = order != null && order > 0 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) &&
		lane.filter((unit) => unit.slug === slug).length === 1
		? archiveNameOf(order, slug) : null;
	const candidates = ix
		.ofType('PROFESSIONAL_WORK_UNIT')
		.filter((p) => str(p.state.undertakingId) === undertakingId && str(p.state.title) === spec.title);
	// ⭐ `REG-D-112` (finding 5) — a repeated title is a re-proposal only where units are found BY title (half A): half B
	// reads each unit by its id, and a type more than one parent permits gives its title to a unit under each.
	if (candidates.length > 1 && spec.unitId === undefined)
		problems.push(`${candidates.length} work units are titled "${spec.title}" in the Undertaking: a re-proposal`);
	// ⭐ E3 (C2) — half B names the store's unit itself: the agent may give two units one title.
	const own = spec.unitId ? candidates.find((p) => p.id === spec.unitId) : undefined;
	const named = own ?? (laneUnit?.unitId ? candidates.find((p) => p.id === laneUnit.unitId) : undefined);
	const object = useLaneIdentity ? own ?? null : named ?? candidates[0] ?? null;
	if (laneUnit?.unitId && object?.id !== laneUnit.unitId)
		problems.push(`lane/run.json's ${spec.slug} unit is not the store's "${spec.title}" unit`);
	const id = object?.id;
	const plans = ix.ofType('EXECUTION_PLAN').filter((p) => id !== undefined && str(p.state.workUnitId) === id);
	// ⭐⭐ `JAN-EXEC` P7-6 B5 (the roadmap's B8) — A PERSON'S RE-RUN IS A PLAN REVISION, NOT A SECOND BEGIN (RD5): it proposes
	// plan B and supersedes the refused plan A citing it. ⛔ Counted as plans, every recovered unit read "begun more than
	// once". So the plans a supersession NAMES as successor are the re-runs' own, and only the rest were begun. ⭑ Read from
	// `ExecutionPlanSuperseded.supersedingExecutionPlanId` (RD10: no `ReviseExecutionPlan` exists, and the plan's own state
	// does not keep the successor) — never from plan count or order.
	const successors = new Set(
		ix
			.eventsOfType('ExecutionPlanSuperseded')
			.filter((e) => plans.some((p) => p.id === e.aggregateId))
			.map((e) => str(e.payload.supersedingExecutionPlanId))
	);
	const begun = plans.filter((p) => !successors.has(p.id));
	if (begun.length > 1)
		problems.push(`the ${spec.slug} unit has ${begun.length} execution plans: it was begun more than once`);
	const unit: Unit = {
		...spec,
		...(useLaneIdentity ? {
			recordedArchive,
			...(recordedArchive === null ? {} : { order: order!, slug })
		} : {}),
		object,
		lane: laneUnit,
		plan: plans.at(-1) ?? null,
		tries: ix
			.ofType('MODEL_EXCHANGE')
			.filter((x) => id !== undefined && str(x.state.plane) === 'EXECUTION' && str(x.state.subjectObjectId) === id),
		artifacts: ix.ofType('ARTIFACT').filter((a) => id !== undefined && str(a.state.producingPwuId) === id),
		evidence: ix.ofType('EVIDENCE').filter((e) => id !== undefined && str(e.state.scope) === `${EVIDENCE_SCOPE_PREFIX}${id}`)
	};
	return { unit, duplicated: candidates.length > 1 };
}

/** The replacement link changes the live tree, while each stored revision keeps its own shape and lane identity. */
function projectLiveParent(unit: StoredObject, successorOf: (id: string) => string | undefined): StoredObject {
	const parent = str(unit.state.parentWorkUnitId) || undefined;
	const live = effectiveParentId(parent, successorOf);
	return live === undefined || parent === live ? unit :
		{ ...unit, state: { ...unit.state, parentWorkUnitId: live } };
}

/**
 * Lane slugs identify files only when the lane names the unit by ID. Its recorded slug can also be the current
 * structure's fallback slug, if a send-back committed before the lane discovered the new unit.
 */
function distinctReplacementSlugs(units: Unit[]): Unit[] {
	const reserved = new Set(units.map((unit) => unit.slug));
	const seen = new Set(['unattributed']);
	return units.map((unit) => {
		if (!seen.has(unit.slug)) {
			seen.add(unit.slug);
			return unit;
		}
		const base = unit.unitId === undefined ? unit.slug : 'revision-' + unit.unitId;
		let slug = base;
		for (let suffix = 2; reserved.has(slug) || seen.has(slug); suffix++) slug = base + '-' + suffix;
		seen.add(slug);
		return { ...unit, slug };
	});
}

function historicalHalfAUnits(
	ix: Index,
	lane: readonly LaneUnit[],
	undertakingId: string,
	successors: ReadonlyMap<string, string>,
	problems: string[]
): { undertakingId: string; units: Unit[]; structure: UnitStructure } {
	const stored = ix.ofType('PROFESSIONAL_WORK_UNIT').filter((unit) => str(unit.state.undertakingId) === undertakingId);
	const successorOf = (id: string) => successors.get(id);
	const current = stored.filter((unit) => !successors.has(unit.id));
	const missing: string[] = [];
	const duplicated: string[] = [];
	const history: Unit[] = [];
	const units = PHASE7_UNITS.map((spec) => {
		const candidates = current.filter((unit) => str(unit.state.title) === spec.title);
		const originalId = lane.find((unit) => unit.slug === spec.slug)?.unitId;
		const end = originalId == null ? null : liveEndOf(originalId, successorOf);
		const chosen = (end?.ok === true ? candidates.find((unit) => unit.id === end.id) : undefined) ?? candidates[0];
		if (candidates.length > 1) {
			duplicated.push(spec.slug);
			problems.push(`${candidates.length} current work units are titled "${spec.title}" in the Undertaking: a re-proposal`);
		}
		if (chosen === undefined) missing.push(spec.slug);
		for (const unit of stored.filter((unit) => successors.has(unit.id) && str(unit.state.title) === spec.title)) {
			history.push(unitOf(ix, {
				...spec, unitId: unit.id, slug: `retired-${unit.id}`, order: PHASE7_UNITS.length + history.length + 1
			}, undertakingId, lane, problems, true).unit);
		}
		return unitOf(ix, { ...spec, ...(chosen === undefined ? {} : { unitId: chosen.id }) },
			undertakingId, lane, problems, true).unit;
	});
	const rootId = units[0]?.object?.id;
	const orphaned = units.slice(1).filter((unit) =>
		unit.object !== null && rootId !== undefined &&
		str(projectLiveParent(unit.object, successorOf).state.parentWorkUnitId) !== rootId
	).map((unit) => unit.slug);
	for (const slug of orphaned) problems.push(`the ${slug} unit is not a child of the root`);
	return { undertakingId, units: distinctReplacementSlugs([...units, ...history]), structure: { missing, duplicated, orphaned } };
}

function resolveUnits(
	ix: Index,
	lane: readonly LaneUnit[],
	problems: string[],
	half: RunHalf,
	pwaId: string,
	undertakingId: string | null,
	successors: ReadonlyMap<string, string>
): { undertakingId: string | null; units: Unit[]; structure: UnitStructure } {
	if (half === 'B') return resolveHalfBUnits(ix, lane, problems, undertakingId, pwaId, successors);
	if (undertakingId !== null && successors.size > 0)
		return historicalHalfAUnits(ix, lane, undertakingId, successors, problems);
	const resolved = PHASE7_UNITS.map((spec) => unitOf(ix, spec, undertakingId, lane, problems));
	const units = resolved.map((r) => r.unit);
	const root = units[0]!.object;
	const orphaned = units
		.slice(1)
		.filter((u) => u.object !== null && root !== null && str(u.object.state.parentWorkUnitId) !== root.id)
		.map((u) => u.slug);
	for (const slug of orphaned) problems.push(`the ${slug} unit is not a child of the root`);
	return {
		undertakingId,
		units,
		structure: {
			missing: units.filter((u) => u.object === null).map((u) => u.slug),
			duplicated: resolved.filter((r) => r.duplicated).map((r) => r.unit.slug),
			orphaned
		}
	};
}

/**
 * ⭐⭐ E3 (C2) — HALF B'S UNITS, READ FROM THE PUBLISHED PWA, never from §3.2's five: the Undertaking's units in the tree's
 * order, the root first (`half-b.ts`, `unitsInTreeOrder` — ~~the order the lane pressed them in~~ ⭐ package M: their identity;
 * the lane presses what the page offers, the root last, and records it, `pressOrderOf`), each found by its own id.
 * Stage 2 then holds them to ~~the PWA's MANDATORY tree (`mandatoryTypes`)~~ ⭐ `REG-D-112` (E3's review, finding 4) THE
 * PLAN INSTANTIATION MAKES OF IT, PER (PARENT, TYPE) (`treeAgainstPlan`, the product's `planComposition`): a planned unit
 * none was built for is missing, a second under one parent a duplicate, a unit with no parent in the Undertaking an
 * orphan, one the plan does not put under its parent unplanned; and the conditional children the PWA declares are named,
 * never offered (`REG-F-516`). ⭐ A title more than one unit bears is said, each unit read by its id (finding 5).
 */
function resolveHalfBUnits(
	ix: Index,
	lane: readonly LaneUnit[],
	problems: string[],
	undertakingId: string | null,
	pwaId: string,
	successors: ReadonlyMap<string, string>
): { undertakingId: string | null; units: Unit[]; structure: UnitStructure } {
	const stored = ix
		.ofType('PROFESSIONAL_WORK_UNIT')
		.filter((p) => undertakingId !== null && str(p.state.undertakingId) === undertakingId);
	const types = ix
		.ofType('PWU_TYPE')
		.filter((t) => str(t.state.pwaId) === pwaId && str(t.state.status) !== 'REMOVED');
	const useLaneIdentity = successors.size > 0;
	const current = useLaneIdentity
		? stored.filter((unit) => !successors.has(unit.id)).map((unit) => projectLiveParent(unit, (id) => successors.get(id)))
		: stored;
	const tree = unitsInTreeOrder(current, types);
	problems.push(...tree.problems);
	const currentUnits = tree.units.map((t) =>
		unitOf(ix, { order: t.order, slug: t.slug, title: t.title, typeId: t.typeId, unitId: t.unitId },
			undertakingId, lane, problems, useLaneIdentity).unit
	);
	const history = stored.filter((unit) => successors.has(unit.id)).map((unit, index) =>
		unitOf(ix, {
			order: currentUnits.length + index + 1,
			slug: `retired-${unit.id}`,
			title: str(unit.state.title),
			typeId: str(unit.state.pwuTypeId),
			unitId: unit.id
		}, undertakingId, lane, problems, true).unit
	);
	const units = useLaneIdentity ? distinctReplacementSlugs([...currentUnits, ...history]) : currentUnits;
	const titles = tree.units.map((t) => t.title);
	for (const title of new Set(titles.filter((t, i) => titles.indexOf(t) !== i)))
		problems.push(
			`${titles.filter((t) => t === title).length} work units are titled ${JSON.stringify(title)}, each read by its own id: ` +
				'a type more than one parent permits is built once under each (REG-D-112)'
		);
	const plan = treeAgainstPlan(current, types);
	const slugOf = (unitId: string): string => useLaneIdentity
		? units.find((unit) => unit.object?.id === unitId)?.slug ?? unitId
		: tree.units.find((unit) => unit.unitId === unitId)?.slug ?? unitId;
	return {
		undertakingId,
		units,
		structure: {
			missing: plan.missing,
			duplicated: plan.duplicated,
			orphaned: plan.orphaned.map(slugOf),
			halfB: {
				units: currentUnits.length,
				conditional: plan.conditional,
				unplanned: plan.unplanned.map((u) => ({ slug: slugOf(u.unitId), parentTitle: u.parentTitle })),
				unresolved: plan.unresolved
			}
		}
	};
}

/** The id of the unit a floor subject belongs to: a work product's producing unit, a command's by its scope. */
function ownerOf(subject: StoredObject): string {
	if (subject.objectType === 'ARTIFACT') return str(subject.state.producingPwuId);
	// ⭐ E2 — a declared review's subject is the work unit itself: its calls are that unit's.
	if (subject.objectType === 'PROFESSIONAL_WORK_UNIT') return subject.id;
	const scope = str(subject.state.scope);
	return scope.startsWith(EVIDENCE_SCOPE_PREFIX) ? scope.slice(EVIDENCE_SCOPE_PREFIX.length) : '';
}

/** The slug of the unit a floor subject belongs to, or null. */
function unitOfSubject(ix: Index, units: readonly Unit[], subjectId: string): string | null {
	const subject = ix.byId.get(subjectId);
	if (subject === undefined) return null;
	const owner = ownerOf(subject);
	return units.find((u) => u.object !== null && u.object.id === owner)?.slug ?? null;
}

/** Each floor policy's latest assessment of `subjectId`, by policy, in plan order — MISSING where there is none. */
function floorOf(ix: Index, subjectId: string): { policyId: string; state: string }[] {
	const mine = ix.ofType('ASSURANCE_ASSESSMENT').filter((a) => strs(a.state.subjectObjectIds)[0] === subjectId);
	return FLOOR_POLICIES.map((policyId) => {
		const latest = mine.filter((a) => str(a.state.assurancePolicyId) === policyId).at(-1);
		return { policyId, state: latest === undefined ? 'MISSING' : str(latest.state.assessmentState) };
	});
}

// ── THE PAIRING (§2 stage 8; `REG-F-433`) ────────────────────────────────────────────────────────────────────────────

export const PAIRING_RULE =
	'A Reasoning Review of an execution-plane subject is paired with the ASSURANCE-plane, floor.reasoning-review exchanges ' +
	'its own floor run made, joined by that run’s token: the review’s assessment carries it as its correlation, and each ' +
	'call as its runToken (REG-F-433). The call with the highest attemptOrdinal among them concluded the review — save a ' +
	'P7-6 I5 chain, a reply that parsed and answered no criterion, whose one criterion repair answered none, did not parse ' +
	'or got no reply: that first reply concluded it (REG-F-552); and a D13 chain, a reply that faulted nothing and left a ' +
	'declared criterion without a row, whose criterion repair left one without a row again, did not parse or got no reply: ' +
	'that reply concluded it (REG-F-566) — after a JSON repair, the JSON repair’s reply. A record that carries no token, a run’s before the key, ' +
	'is paired by its subject, and only while that subject had exactly one floor run no token names: its ordinals restart ' +
	'at 1 in each run. A deterministic floor policy and every sign-off make no model call, by design.';

const callOf = (x: StoredObject): string => `${str(x.state.exchangeRole)}:${str(x.state.disposition)}`;
const ordinalOf = (x: StoredObject): number => int(x.state.attemptOrdinal) ?? 0;
const runOf = (x: StoredObject): string => str(x.state.runToken);

type Pairing = Pick<
	PairingRow,
	'label' | 'refusal' | 'detail' | 'joinedBy' | 'floorRuns' | 'concludedBy' | 'calls' | 'thrown' | 'timedOut' | 'outputLimitCalls'
>;
type Conclusion = Pick<Pairing, 'label' | 'refusal' | 'detail' | 'concludedBy' | 'thrown'>;

/** The time a thrown call's record says it failed after — the validator's own sentence (`thrownCallDetail`) — or none. */
const FAILED_AFTER = /^The reviewing tool’s call failed after (\d+) ms with no reply, /;
/** The bound a thrown call's record says it was held to — the validator's clause (`thrownCallDisposal`) — or none. */
const NAMED_BOUND = /the tool’s (\d+) ms bound/;

/** What a call that threw with no reply says of its tool's bound: its time and the bound, each read off its record, or null. */
interface AgainstTheBound {
	readonly afterMs: number | null;
	readonly boundMs: number | null;
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package X — D34 (`REG-F-590`; `DESIGN-data-flow-order-and-deliverable-review.md` §10.5, revision 5) — WHAT
 * A CALL THAT THREW WITH NO REPLY SAYS OF ITS TOOL'S BOUND, read off the record the validator wrote of it
 * (`reasoning-review-validator.ts`, `thrownCallDetail` and `thrownCallDisposal`): the time E-5's detail says it failed after,
 * and the bound named in its own clause — or, for a RETRY, whose clause names none (*"it was itself the one further call…"*),
 * the bound named by the call it repeats, the call before it. ⭑ The record's own words, never today's bound: a run held to
 * 240 s and read after the bound moved still reads as the bound it was held to. ⛔ A record that names no time (the clock
 * could not place it) or no bound (a tool that declares none, or a record from before `P7-2b`) is not shown against one.
 */
function againstTheBound(sorted: readonly StoredObject[], x: StoredObject): AgainstTheBound {
	const detailOf = (y: StoredObject | undefined): string => str(rec(y?.state.parseOutcome).detail);
	// ⭐⭐ `JAN-EXEC` Phase 7, package Z3 — the lead's ruling on the third follow-up (`z3-p1-rulings.md`; this reader is package X's,
	// found by the general-form sweep) — THE BOUND ONLY OFF EACH DETAIL'S OWN PART (`ownPartOf`), for the call and for the call it
	// repeats. ~~`NAMED_BOUND.exec(detailOf(x))`, and `detailOf` for the call it repeats~~ ⛔ MOVED 2026-11-07: a retry's clause names
	// no bound, so the whole-detail search ran on into its tool's report, and a quote there was taken as the call's own bound.
	// ⭑ `FAILED_AFTER` is anchored at the detail's start, the product's opening, so it reads the whole detail as before.
	const statedOf = (y: StoredObject | undefined): string => ownPartOf(detailOf(y));
	const after = FAILED_AFTER.exec(detailOf(x));
	const own = NAMED_BOUND.exec(statedOf(x));
	const repeated = str(x.state.exchangeRole) === 'RETRY' ? NAMED_BOUND.exec(statedOf(sorted[sorted.indexOf(x) - 1])) : null;
	const bound = own ?? repeated;
	return { afterMs: after === null ? null : Number(after[1]), boundMs: bound === null ? null : Number(bound[1]) };
}

/**
 * ⭐ Z3 (the lead's ruling on the third follow-up) — the words that open the tool's report in a failed call's E-5 detail
 * (`reasoning-review-validator.ts`, `thrownCallDetail`; `tools/output-limit.ts`, `outputLimitDetail`): what follows them is the
 * tool's, what comes before them the product's.
 */
const TOOL_REPORT = 'What the tool reported, sanitised: ';

/**
 * ⭐ Z3 — a failed call's E-5 detail, THE PRODUCT'S OWN PART: all before the tool's report. ⭑ A detail with no marker has none, as
 * the recorder reads one (`record-replay-core.ts`, `productsPart`, this one's twin).
 */
function ownPartOf(detail: string): string {
	const at = detail.indexOf(TOOL_REPORT);
	return at < 0 ? '' : detail.slice(0, at);
}

/** Whether a call that threw with no reply did so at or past its tool's bound (`REG-F-590`), short of it (`REG-F-499`), or neither. */
function thrownAgainstTheBound(sorted: readonly StoredObject[], x: StoredObject): 'at' | 'short' | 'unplaced' {
	const { afterMs, boundMs } = againstTheBound(sorted, x);
	if (afterMs === null || boundMs === null) return 'unplaced';
	return afterMs >= boundMs ? 'at' : 'short';
}

/** ⭐ D34 — of a review's calls that threw with no reply, how many their records show short of the bound and at or past it. */
function thrownOf(sorted: readonly StoredObject[]): NonNullable<Conclusion['thrown']> {
	const readings = sorted.filter((x) => str(x.state.disposition) === 'NO_RESPONSE').map((x) => thrownAgainstTheBound(sorted, x));
	return { short: readings.filter((r) => r === 'short').length, atTheBound: readings.filter((r) => r === 'at').length };
}

/**
 * ⭐⭐ X-2 — D36 (`TimedOutCalls`) — a review's calls that timed out, and how many of them a retry that answered followed; or
 * undefined for a review none of whose calls did. The call after a thrown one, recorded `RETRY`, is its one further call
 * (`reasoning-review-validator.ts`, `timed`).
 */
function timedOutOf(sorted: readonly StoredObject[]): TimedOutCalls | undefined {
	const timeouts = sorted.filter((x) => str(x.state.disposition) === 'NO_RESPONSE' && thrownAgainstTheBound(sorted, x) === 'at');
	if (timeouts.length === 0) return undefined;
	// ⛔ MOVED 2026-10-31 (the X-2 fix) — ~~`str(retry?.state.disposition) !== 'NO_RESPONSE' && outputLimitOf(retry?.state) ===
	// undefined`~~: a substitute's reply, refused unread (`REJECTED`, `NOT_ATTEMPTED`), passed both. A reply that was READ is one
	// whose parse was attempted (`TimedOutCalls`): the one test answers for a call with no reply, a cut and a substitute alike.
	const answeredRetry = (x: StoredObject): boolean => {
		const retry = sorted[sorted.indexOf(x) + 1];
		return str(retry?.state.exchangeRole) === 'RETRY' && str(rec(retry?.state.parseOutcome).outcome) !== 'NOT_ATTEMPTED';
	};
	return { calls: timeouts.length, retryAnswered: timeouts.filter(answeredRetry).length };
}

/**
 * ⭐⭐ X-2 — D36 — what a review that ended on a call with no reply short of, or against no, bound says of that call: both calls
 * threw (the call and its one retry, `REG-D-102`); or one whose record places it against no bound, not run again; or one its
 * record shows short of the bound — run once more by the rule — whose further call the record does not hold.
 */
function noResponseDetail(role: string, against: 'at' | 'short' | 'unplaced'): string {
	if (role === 'RETRY') return 'both calls threw: the call and its one retry (REG-D-102)';
	if (against === 'short') return `its ${role} call threw short of its tool’s bound, and its one further call is not in the record`;
	return `its ${role} call threw and was not run again, and its record does not place it against its tool’s bound`;
}

/** What the call that concluded a review says of it, by its disposition. */
function concludedBy(top: StoredObject, sorted: readonly StoredObject[]): Conclusion {
	const role = str(top.state.exchangeRole);
	const disposition = str(top.state.disposition);
	if (disposition === 'ACCEPTED') return { label: 'answered', detail: `concluded by its ${role} call`, concludedBy: top.id };
	// ⭐⭐ Package X — D34 (`REG-F-590`) — a call that threw at or past its tool's bound is a TIMEOUT, with the time and the bound
	// its record names: `timed-out`, never the `no-response` of a failure short of the bound (`REG-F-499`).
	if (disposition === 'NO_RESPONSE' && thrownAgainstTheBound(sorted, top) === 'at') {
		const { afterMs, boundMs } = againstTheBound(sorted, top);
		return {
			label: 'timed-out',
			detail: `its ${role} call threw with no reply after ${afterMs} ms, at or past its tool’s ${boundMs} ms bound: timed out (REG-F-590)`,
			concludedBy: top.id,
			thrown: thrownOf(sorted)
		};
	}
	// ⛔ MOVED 2026-10-31 (package X; design D34) — ~~`its ${role} call threw and was not run again — at or past its tool's bound,
	// or under a tool that declares none`~~: a call its record shows at or past the bound reads `timed-out` (above), so one that
	// reaches here was not shown there.
	// ⛔ MOVED 2026-10-31 (package X-2; design D36: *"The run report's detail for a call not run again ... loses 'at or past its
	// tool's bound'"*) — ~~`its ${role} call threw and was not run again, and its record does not show it at or past its tool's
	// bound`~~: since X-2 a call at or past its bound is run once more, so a call NOT run again is one its record places against no
	// bound (a tool that declares none, or a time the clock could not place) — or one its record shows short of the bound, and so
	// given its one further call, whose own record is not here (the store refused it: `REG-F-338`'s rule, `timed`).
	if (disposition === 'NO_RESPONSE')
		return {
			label: 'no-response',
			detail: noResponseDetail(role, thrownAgainstTheBound(sorted, top)),
			concludedBy: top.id,
			thrown: thrownOf(sorted)
		};
	// ⭐ P5 package A (F1) — a reply the tool cut at the model's output-token limit is REJECTED and NOT_ATTEMPTED, a
	// substitute's pair, and is none: told by the class's own pair (`outputLimitOf`), before the pair below reads it.
	if (outputLimitOf(top.state) !== undefined)
		return {
			label: 'output-limit',
			detail: `its ${role} call's reply was cut at the model's output-token limit, and nothing was judged from it`,
			concludedBy: top.id
		};
	if (disposition === 'REJECTED') {
		// A substitute is refused before any parse (`reasoning-review-validator.ts`, `timed`); a failed repair after one.
		const substitute = str(rec(top.state.parseOutcome).outcome) === 'NOT_ATTEMPTED';
		return {
			label: 'refused',
			refusal: substitute ? 'substitute' : 'failed-repair',
			detail: substitute
				? `its ${role} call was answered by a model other than the one configured, and refused unread`
				: `its ${role} call's reply could not be read after its repair`,
			concludedBy: top.id
		};
	}
	return {
		label: 'no-answer-recorded',
		detail: `its last recorded call is ${role}:${disposition}, which concludes no review: the call that concluded it is not in the record`,
		concludedBy: null
	};
}

/**
 * ⭐⭐ `JAN-EXEC` P7-6 B2 (the fix round) — A P7-6 I5 CHAIN, READ AS IT CONCLUDED (`DESIGN-the-reviewer-isolated.md` §4d;
 * `REG-F-552`), or undefined for any other chain. I5 repairs a reply that PARSED and answered no criterion, once, and the
 * repair may only ADD a conclusion: answering, it concludes the review; answering none, not parsing, or getting no reply,
 * the review keeps the FIRST reply's judgement — while the record ENDS on the repair.
 * ⛔ READ BY "THE HIGHEST ORDINAL CONCLUDED IT", such a chain was a FAILED REPAIR (`REG-F-489`/`428`/`479`) or a NO RESPONSE
 * (`REG-F-499`) concluded by the repair — a review the record shows concluded on its first reply.
 * ⭑ TOLD BY THE VALIDATOR'S OWN MARKER (`NO_CRITERION_ANSWERED`, `p76-fix-c` C1), which OPENS E-5's detail beside the
 * outcome `SCHEMA_COERCION_FAILED` (`i5Marked`): on the first reply that got one (the call's, or its retry's after a throw),
 * recorded `REPAIR_REQUESTED`, it is the I5 repair-request — never the outcome alone, which a JSON repair's first reply can
 * carry too. On the repair, recorded `REJECTED`, the same pair says it answered none either; a repair refused with any
 * other outcome (or without the marker) did not parse; one recorded `NO_RESPONSE` got no reply.
 * ⛔ B2 told the last two apart by whether the repair's detail held the request's CLOSING sentence, which `P76F-A` A2
 * removed from a refused repair's record on purpose — so a repair that parsed and answered none read "did not parse".
 * ⚠ Undefined — the general reading stands — when the repair is not in the record (nothing concluded it there), or was
 * refused for WHO answered it: a substitute fails the review wherever it answers.
 */
function criterionRepairConclusion(sorted: readonly StoredObject[]): Conclusion | undefined {
	// ⭐ C1 — the I5 pair, both halves: the outcome AND the marker opening the detail (the validator writes both, together).
	// ⭐⭐ Package L — D13 (`REG-D-135` (3)): and D13's pair, its own marker beside the same outcome (`MISSING_CRITERION_ROW`).
	const marked = (x: StoredObject | undefined, marker: string): boolean =>
		str(rec(x?.state.parseOutcome).outcome) === 'SCHEMA_COERCION_FAILED' &&
		str(rec(x?.state.parseOutcome).detail).startsWith(marker);
	const kindOf = (x: StoredObject | undefined): CriterionRepairKind | undefined =>
		CRITERION_REPAIR_KINDS.find((k) => marked(x, k.marker));
	// ⭐ P5 package A (F1) — the replies the review READ: past a call that threw, and past a reply the tool cut.
	const read = sorted.filter((x) => str(x.state.disposition) !== 'NO_RESPONSE' && outputLimitOf(x.state) === undefined);
	const requested = (x: StoredObject | undefined): boolean => str(x?.state.disposition) === 'REPAIR_REQUESTED';
	// ⭐⭐ D13 — the reply that asked for the criterion repair: the first reply read, or — a first reply that drew the JSON repair
	// (a request with neither marker) — the JSON repair's reply, which D13 judges as a first reply is. ⛔ Read from the first
	// reply alone, a JSON repair's chain whose parsed reply drew the criterion repair was read by its last call.
	const [first, second] = read;
	if (!requested(first)) return undefined;
	const asked = kindOf(first) !== undefined ? first : requested(second) && kindOf(second) !== undefined ? second : undefined;
	if (asked === undefined) return undefined;
	const kind = kindOf(asked)!;
	const after = sorted.filter((x) => ordinalOf(x) > ordinalOf(asked));
	const answered = after.find((x) => str(x.state.disposition) === 'ACCEPTED');
	if (answered !== undefined)
		return {
			label: 'answered',
			detail: `concluded by its ${str(answered.state.exchangeRole)} call, the criterion repair of a reply that ${kind.reply} (${kind.finding})`,
			concludedBy: answered.id
		};
	const last = after.at(-1);
	const repairEnded = str(last?.state.disposition);
	let how: string;
	if (repairEnded === 'NO_RESPONSE') how = 'got no reply';
	// ⭐ P5 package A (F1) — a repair the tool cut at the model's output-token limit ended without concluding, too.
	else if (outputLimitOf(last?.state) !== undefined) how = 'was cut at the model’s output-token limit';
	else if (repairEnded === 'REJECTED' && str(rec(last?.state.parseOutcome).outcome) !== 'NOT_ATTEMPTED')
		how = marked(last, kind.marker) ? kind.again : 'did not parse';
	else return undefined;
	return {
		label: kind.label,
		detail:
			`its ${str(asked.state.exchangeRole)} reply ${kind.reply}, and its criterion repair ${how} (${kind.finding}): ` +
			"the review kept that reply's judgement, its recommendation recorded (REG-D-090)",
		concludedBy: asked.id
	};
}

/**
 * ⭐⭐ Package L — D13 — THE TWO CRITERION REPAIRS, AS THE REPORT READS THEM: I5's, of a reply that answered no criterion
 * (`REG-F-552`), and D13's, of a reply that faulted nothing and left a declared criterion without a row (`REG-F-566`) — each by
 * its marker, its label, and what its words say of the reply and of a repair that did as the reply had.
 */
interface CriterionRepairKind {
	readonly marker: string;
	readonly label: Extract<PairingLabel, 'no-criterion-answered' | 'criterion-left-without-row'>;
	readonly finding: 'REG-F-552' | 'REG-F-566';
	readonly reply: string;
	readonly again: string;
}
const CRITERION_REPAIR_KINDS: readonly CriterionRepairKind[] = [
	{ marker: NO_CRITERION_ANSWERED, label: 'no-criterion-answered', finding: 'REG-F-552', reply: 'answered no criterion', again: 'answered none either' },
	{
		marker: MISSING_CRITERION_ROW,
		label: 'criterion-left-without-row',
		finding: 'REG-F-566',
		reply: 'left a declared criterion without a row',
		again: 'left one without a row again'
	}
];

/** ⭐ The pairing of calls already known to be ONE run's: the call that concluded the review (see `PAIRING_RULE`). */
function concludedFrom(
	sorted: readonly StoredObject[],
	o: { readonly joinedBy: Pairing['joinedBy']; readonly floorRuns: number; readonly calls: readonly string[] }
): Pairing {
	const unpaired = (label: PairingLabel, detail: string): Pairing => ({ label, detail, ...o, concludedBy: null });
	const top = sorted.at(-1);
	if (top === undefined) return unpaired('no-answer-recorded', 'no ASSURANCE-plane exchange names the subject (REG-F-525)');
	if (sorted.filter((x) => ordinalOf(x) === ordinalOf(top)).length > 1)
		return unpaired('not-pairable', `two of the subject's calls share its highest ordinal, ${ordinalOf(top)}`);
	const concluded: Pairing = {
		...(criterionRepairConclusion(sorted) ?? concludedBy(top, sorted)),
		...o,
		outputLimitCalls: sorted.filter((x) => outputLimitOf(x.state) !== undefined).length
	};
	// ⭐⭐ X-2 — D36 (the lead's ruling of 2026-10-31) — and its calls that timed out, whatever it came to: only a PAIRED review's,
	// so no call is counted for two reviews (`TimedOutCalls`).
	const timedOut = timedOutOf(sorted);
	return timedOut === undefined ? concluded : { ...concluded, timedOut };
}

/**
 * ⭐ One Reasoning Review of `subjectId` whose record carries NO run token — a run's before `REG-F-433`'s key — paired by
 * its subject: only while the subject had exactly one floor run (see `PAIRING_RULE`).
 */
export function pairReview(subjectId: string, reviewsOfSubject: number, exchanges: readonly StoredObject[]): Pairing {
	const sorted = [...exchanges].sort((a, b) => ordinalOf(a) - ordinalOf(b));
	const calls = sorted.map(callOf);
	// ⛔ THREE WITNESSES OF A SECOND RUN, and any one is enough: a second review recorded on the subject, a second runToken
	// among its calls, or a second call at ordinal 1 — the validator's counter restarts with every floor run.
	const floorRuns = Math.max(
		reviewsOfSubject,
		new Set(exchanges.map(runOf)).size,
		exchanges.filter((x) => ordinalOf(x) === 1).length
	);
	if (floorRuns > 1)
		return {
			label: 'not-pairable',
			detail: `the subject ${subjectId} had ${floorRuns} floor runs, and no recorded key joins a review to its own run's calls (REG-F-433)`,
			joinedBy: 'subject',
			floorRuns,
			concludedBy: null,
			calls
		};
	return concludedFrom(sorted, { joinedBy: 'subject', floorRuns, calls });
}

/**
 * ⭐⭐ `JAN-EXEC` P7-6 B7 — ONE REVIEW, JOINED TO THE CALLS ITS OWN FLOOR RUN MADE, by the token the run's assessment carries
 * as its correlation and its calls as their `runToken` (`REG-F-433`'s key; `floor-over-subject.ts`, `floor.ts`). ⛔ Its
 * subject may have had other runs — a re-review is one — and none of their calls is this review's.
 * ⚠ Two calls at ordinal 1 under one token would be two runs sharing it, which the floor never mints: not pairable, said so.
 */
export function pairRun(token: string, exchanges: readonly StoredObject[]): Pairing {
	const sorted = [...exchanges].sort((a, b) => ordinalOf(a) - ordinalOf(b));
	const calls = sorted.map(callOf);
	const firsts = sorted.filter((x) => ordinalOf(x) === 1).length;
	if (firsts > 1)
		return {
			label: 'not-pairable',
			detail: `${firsts} calls at ordinal 1 carry the one floor-run token ${token}: two runs share it`,
			joinedBy: 'run token',
			floorRuns: firsts,
			concludedBy: null,
			calls
		};
	return concludedFrom(sorted, { joinedBy: 'run token', floorRuns: 1, calls });
}

/**
 * ⭐⭐ P7-6 B7 — ONE REVIEW'S PAIRING, AMONG ITS SUBJECT'S REVIEWS AND CALLS (`PAIRING_RULE`):
 *   · its token names calls → those calls, and no other run's (`pairRun`);
 *   · its token names none, and every call of the subject is another review's by token → its run recorded no call;
 *   · ⛔ otherwise the SUBJECT RULE, over the reviews whose token names no call and the calls no review's token names — a
 *     record from before the key keeps exactly the refusal it had (`pairReview`): honest, never paired on a guess.
 */
function pairingOfCalls(ix: Index, review: StoredObject, reviewsOfSubject: readonly StoredObject[], calls: readonly StoredObject[]): Pairing {
	const subjectId = strs(review.state.subjectObjectIds)[0] ?? '';
	const tokenOf = (a: StoredObject): string => ix.correlationOf.get(a.id) ?? '';
	const token = tokenOf(review);
	const own = token === '' ? [] : calls.filter((x) => runOf(x) === token);
	if (own.length > 0) return pairRun(token, own);
	const named = new Set(reviewsOfSubject.map(tokenOf).filter((t) => t !== '' && calls.some((x) => runOf(x) === t)));
	const loose = calls.filter((x) => !named.has(runOf(x)));
	if (token !== '' && loose.length === 0)
		return {
			label: 'no-answer-recorded',
			detail: `no call is recorded under its floor run's token, and every call of its subject is another review's (REG-F-525)`,
			joinedBy: 'run token',
			floorRuns: 1,
			concludedBy: null,
			calls: []
		};
	return pairReview(subjectId, reviewsOfSubject.filter((r) => !named.has(tokenOf(r))).length, loose);
}

/**
 * ⭐⭐ Package L5 — design D57 (`REG-D-149` (3); `REG-F-620`) — ONE REVIEW'S PAIRING (`pairingOfCalls`), A REVIEW NOT SENT TOLD
 * APART: *"A review whose assessment carries `VALIDATOR_EXECUTION_FAILED` and no call reads `not-sent` in the pairing, its detail
 * the validator's statement, in place of `no-answer-recorded`."* ⛔ NO CALL AT ALL: a review that sent one and recorded no
 * conclusion reads `no-answer-recorded`, whatever its assessment carries; and one whose own assessment carries no refusal is still
 * an orphan's (`REG-F-525`).
 */
function pairingOf(ix: Index, review: StoredObject, reviewsOfSubject: readonly StoredObject[], calls: readonly StoredObject[]): Pairing {
	const paired = pairingOfCalls(ix, review, reviewsOfSubject, calls);
	if (paired.label !== 'no-answer-recorded' || paired.calls.length > 0) return paired;
	const refusals = ix.executionFailuresOf.get(review.id) ?? [];
	return refusals.length === 0 ? paired : { ...paired, label: 'not-sent', detail: refusals.join(' | ') };
}

/** Why an assessment other than a Reasoning Review asked no model: what made it. */
function noModelKind(policyId: string, validatorId: string): NoModelAnswerKind {
	if (policyId.startsWith('floor.')) return 'deterministic floor policy';
	if (validatorId === DECLARED_SIGNOFF_VALIDATOR) return 'declared-policy sign-off';
	if (policyId === DEMO_POLICY_ID) return 'demo sign-off';
	return 'other';
}

/** One Reasoning Review's row, or undefined when its subject is not on the execution plane. */
function reviewRow(
	ix: Index,
	units: readonly Unit[],
	a: StoredObject,
	reviewsOf: ReadonlyMap<string, readonly StoredObject[]>,
	exchangesOf: ReadonlyMap<string, readonly StoredObject[]>
): PairingRow | undefined {
	const subjects = strs(a.state.subjectObjectIds);
	const subjectId = subjects[0] ?? '';
	const subjectType = ix.byId.get(subjectId)?.objectType;
	if (subjectType !== 'ARTIFACT' && subjectType !== 'EVIDENCE') return undefined;
	const pairing: Pairing =
		subjects.length === 1
			? pairingOf(ix, a, reviewsOf.get(subjectId) ?? [], exchangesOf.get(subjectId) ?? [])
			: {
					label: 'not-pairable',
					detail: `the review names ${subjects.length} subjects`,
					joinedBy: 'subject',
					floorRuns: 0,
					concludedBy: null,
					calls: []
				};
	return {
		assessmentId: a.id,
		subjectId,
		subjectKind: subjectType === 'ARTIFACT' ? 'work product' : 'command',
		unit: unitOfSubject(ix, units, subjectId),
		assessmentState: str(a.state.assessmentState),
		...pairing
	};
}

function buildPairing(ix: Index, units: readonly Unit[]): PairingReport {
	const assessments = ix.ofType('ASSURANCE_ASSESSMENT');
	const reviews = assessments.filter((a) => str(a.state.assurancePolicyId) === REASONING_REVIEW);
	const exchangesOf = new Map<string, StoredObject[]>();
	for (const x of ix.ofType('MODEL_EXCHANGE'))
		// ⭐⭐ Package Z2a — D51 — a review's decision-model requests are none of its calls: known by their identity.
		if (str(x.state.plane) === 'ASSURANCE' && str(x.state.assurancePolicyId) === REASONING_REVIEW && !isDecisionModelExchange(x.state))
			append(exchangesOf, str(x.state.subjectObjectId), x);
	const reviewsOf = new Map<string, StoredObject[]>();
	for (const r of reviews) append(reviewsOf, strs(r.state.subjectObjectIds)[0] ?? '', r);
	const rows: PairingRow[] = [];
	const outside: string[] = [];
	for (const a of reviews) {
		const row = reviewRow(ix, units, a, reviewsOf, exchangesOf);
		if (row === undefined) outside.push(a.id);
		else rows.push(row);
	}
	const noModel: Record<NoModelAnswerKind, string[]> = {
		'deterministic floor policy': [],
		'declared-policy sign-off': [],
		'demo sign-off': [],
		other: []
	};
	for (const a of assessments) {
		const validatorId = str(ix.completionOf.get(a.id)?.payload.validatorId);
		// ⭐ E2 — a declared review ASKED a reviewer: it is listed with the declared verdicts, its calls counted there, and
		// never as an assessment that asked no model by design.
		if ((DECLARED_REVIEW_VALIDATORS as readonly string[]).includes(validatorId)) continue;
		if (str(a.state.assurancePolicyId) !== REASONING_REVIEW)
			noModel[noModelKind(str(a.state.assurancePolicyId), validatorId)].push(a.id);
	}
	const counts = Object.fromEntries(PAIRING_LABELS.map((l) => [l, rows.filter((r) => r.label === l).length]));
	// ⭐⭐ X-2 — D36 — the run's calls that timed out, every paired review's, and how many of them a retry that answered followed.
	const timedOut: TimedOutCalls = {
		calls: rows.reduce((n, r) => n + (r.timedOut?.calls ?? 0), 0),
		retryAnswered: rows.reduce((n, r) => n + (r.timedOut?.retryAnswered ?? 0), 0)
	};
	return {
		rule: PAIRING_RULE,
		rows,
		counts: counts as Record<PairingLabel, number>,
		timedOut,
		noModelAnswerByDesign: noModel,
		outsideTheExecutionPlane: outside
	};
}

// ── REVIEWER CALLS (design D8) ───────────────────────────────────────────────────────────────────────────────────────

function countCalls(calls: readonly StoredObject[]): ReviewerCallCount {
	return {
		recorded: calls.length,
		noResponse: calls.filter((x) => str(x.state.disposition) === 'NO_RESPONSE').length,
		retries: calls.filter((x) => str(x.state.exchangeRole) === 'RETRY').length,
		repairs: calls.filter((x) => str(x.state.exchangeRole) === 'REPAIR').length
	};
}

/** The operator's count of calls spent before the run (P7-3a's): as the lane checked it, else as the environment gave it. */
function priorSpend(lane: LaneRows): number | null {
	const checked = laneUnits(lane.run)
		.map((u) => u.limitPrior)
		.filter((p): p is number => p !== null);
	const given = str(rec(rec(lane.boot).inherited)[PHASE7_PRIOR_CALLS_VARIABLE]).trim();
	return checked.at(-1) ?? (/^\d+$/.test(given) ? Number(given) : null);
}

/** Whether the lane's record says that its run went on from another. It writes `true`, and leaves the field out of every other run's. */
export const wasContinued = (run: unknown): boolean => rec(run).continued !== undefined;

/** The order of contradictory limit reads when a fresh lane records enough to place them. */
function freshUnitLimitChecksInPressOrder(run: unknown): LaneLimitCheck[] | null {
	const pressed = pressOrderOf(run);
	// A continued sign-off need not have a Begin & Execute press in this lane, and can occur between listed presses.
	if (pressed === null || wasContinued(run)) return null;

	const units = laneUnits(run);
	const remaining = new Map(units.map((unit) => [unit.slug, unit]));
	if (remaining.size !== units.length || remaining.has('')) return null;
	const ordered: LaneLimitCheck[] = [];
	for (const slug of pressed) {
		const unit = remaining.get(slug);
		if (unit === undefined || unit.beginExecute === null || ordered.at(-1)?.allowed === false) return null;
		ordered.push(...unit.limitChecks);
		remaining.delete(slug);
	}

	const unpressed = [...remaining.values()];
	if (unpressed.some((unit) => unit.beginExecute !== null) || ordered.slice(0, -1).some((check) => !check.allowed))
		return null;
	const unmatched = unpressed.flatMap((unit) => unit.limitChecks);
	if (unmatched.length === 0) return ordered;

	// Before a denied Begin the lane records the check, ends paid-limit, and does not add the unit to the press order.
	const denied = unmatched[0];
	if (unmatched.length !== 1 || denied === undefined || denied.allowed || denied.before !== BEFORE_BEGIN_EXECUTE ||
		str(rec(rec(run).end).reason) !== 'paid-limit' || ordered.at(-1)?.allowed === false) return null;
	return [...ordered, denied];
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package O — D27 (design revision 3; `REG-F-581`) — THE LIMIT A RUN'S OWN CHECKS USED: the one limit its
 * recorded reads of the limit hold. ~~⚠ A run that recorded no read — a dry run, a record made before the lane kept them — states
 * today's limit (`PAID_LIMIT`), the only one it can: its record holds no other.~~ ⭐⭐ Package O's check, finding 4 (2026-10-26):
 * A RUN THAT RECORDED NO READ — a dry run of today's lane, a run that ended before its first checked act — STATES NO LIMIT (null):
 * its record holds none, and today's was a copy no record of the run holds. ⛔ Reads that disagree are a record that disagrees
 * with itself: the LAST one's limit is stated, and the report's problems name every limit the reads used.
 */
function runLimitOf(checks: readonly LaneLimitCheck[], problems: string[]): number | null {
	const used = [...new Set(checks.map((c) => c.limit))];
	if (used.length > 1)
		problems.push(`lane/run.json's reads of the limit used ${used.length} limits (${used.join(', ')}): the report states the last read's`);
	return checks.at(-1)?.limit ?? null;
}

/**
 * ⭐⭐ Package L5 — design D57 (`REG-D-149` (2)) — the most characters of a whole prompt the selected reviewer was measured on: 31,755
 * on case set v13, and 31,867 with Run A's three scratch `P14-` cases (D52). ⚠ The design's number, not the bound: the bound is
 * `WHOLE_PROMPT_MAX`, 35,500, and a prompt of 31,868 to 35,500 characters is untested.
 */
export const MEASURED_WHOLE_PROMPT_MAX = 31_867;

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L9 — design D64 (`REG-D-153`; the lead's addition) — THE VARIANT SENTENCE'S SECOND SENTENCE, which
 * the block of a prompt that lists none of its answer's statements holds: read off the product's own text (`REVIEW_SECTION_TEXT`)
 * by the cut's own sentence rule (`sentences`), never a copy of it.
 */
export const ANSWER_UNLISTED_SENTENCE = sentences(REVIEW_SECTION_TEXT.INDICATIONS_SAYS_ANSWER_UNLISTED)[1]!;

/**
 * ⭐⭐ Package L9 — design D64 — of the initial reviewer calls whose prompt the record holds, as the count of prompts past 31,867
 * reads them (`untestedSizesOf`), those whose prompt holds the variant sentence's second sentence.
 */
function answerUnlistedPromptsOf(ix: Index, calls: readonly StoredObject[]): number {
	return calls.filter((x) => {
		if (str(x.state.exchangeRole) !== 'INITIAL') return false;
		const ref = rec(x.state.materializedInputRef);
		if (contentVerdict(ref, ix.content) !== 'VERIFIED') return false;
		const row = ix.content?.get(str(ref.storageKey));
		return typeof row?.actualChars === 'number' && row.holdsAnswerUnlisted === true;
	}).length;
}

/** ⭐⭐ Package L5 — D57 — of the reviewer calls, the INITIAL ones, and their prompts' lengths as the content store holds them. */
function untestedSizesOf(ix: Index, calls: readonly StoredObject[]): ReviewerCalls['untestedSizes'] {
	const initial = calls.filter((x) => str(x.state.exchangeRole) === 'INITIAL');
	const lengths = initial.flatMap((x) => {
		const ref = rec(x.state.materializedInputRef);
		if (contentVerdict(ref, ix.content) !== 'VERIFIED') return [];
		const chars = ix.content?.get(str(ref.storageKey))?.actualChars;
		return typeof chars === 'number' ? [chars] : [];
	});
	return {
		measured: MEASURED_WHOLE_PROMPT_MAX,
		initial: initial.length,
		read: lengths.length,
		over: lengths.filter((n) => n > MEASURED_WHOLE_PROMPT_MAX).length,
		longest: lengths.length === 0 ? null : Math.max(...lengths)
	};
}

function buildReviewerCalls(
	ix: Index,
	units: readonly Unit[],
	lane: LaneRows,
	problems: string[],
	inherited: StoreRows | undefined
): ReviewerCalls {
	const assurance = ix.ofType('MODEL_EXCHANGE').filter((x) => str(x.state.plane) === 'ASSURANCE');
	// ⭐⭐ Package Z2a — D51 (`REG-D-146`; design §12.3): *"The report keeps these local requests beside the reviewer calls; it never
	// counts them as reviewer calls."* Each is an ASSURANCE exchange of its own, known by its identity.
	const calls = assurance.filter((x) => !isDecisionModelExchange(x.state));
	const inheritedIds = inherited === undefined
		? undefined
		: new Set(inherited.objects
			.filter((x) => x.objectType === 'MODEL_EXCHANGE' && str(x.state.plane) === 'ASSURANCE' && !isDecisionModelExchange(x.state))
			.map((x) => x.id)
		);
	const inheritedRecorded = inheritedIds === undefined ? undefined : calls.filter((x) => inheritedIds.has(x.id)).length;
	const byUnit: Record<string, ReviewerCallCount> = {};
	for (const slug of [...units.map((u) => u.slug), 'unattributed'])
		byUnit[slug] = countCalls(
			calls.filter((x) => (unitOfSubject(ix, units, str(x.state.subjectObjectId)) ?? 'unattributed') === slug)
		);
	const prior = priorSpend(lane);
	const total = prior === null ? null : prior + calls.length + NEGATIVE_CONTROL_RESERVE;
	const laneLimitChecks = [...authoringLimitChecks(lane), ...laneUnits(lane.run).flatMap((u) => u.limitChecks)];
	// ⭐⭐ Package O — D27 (`REG-F-581`) — ~~`limit: PAID_LIMIT`~~, today's for every run: THE LIMIT THIS RUN'S OWN CHECKS USED.
	// Preserve the unit-by-unit evidence list, including for legacy and continued runs.
	const ordered = inherited === undefined && laneLimitChecks.some((check) => check.limit !== laneLimitChecks[0]?.limit)
		? freshUnitLimitChecksInPressOrder(lane.run)
		: null;
	const limit = runLimitOf(ordered === null ? laneLimitChecks : [...authoringLimitChecks(lane), ...ordered], problems);
	return {
		...countCalls(calls),
		lowerBound: true,
		...(inheritedRecorded === undefined ? {} : { inheritedRecorded, currentRecorded: calls.length - inheritedRecorded }),
		byUnit,
		limit: {
			prior,
			recorded: calls.length,
			reserve: NEGATIVE_CONTROL_RESERVE,
			total,
			limit,
			// ⭐ Package O's check, finding 4 — and no standing against a limit the record does not state.
			under: total === null || limit === null ? null : total < limit
		},
		// ⭐⭐ Package Z2a — D51 — beside the reviewer calls, never among them.
		decisionModelRequests: assurance.length - calls.length,
		// ⭐⭐ Package L5 — design D57 (`REG-D-149` (2)) — the initial calls whose prompt passed what the reviewer was measured on.
		untestedSizes: untestedSizesOf(ix, calls),
		// ⭐⭐ Package L9 — design D64 (`REG-D-153`) — and of the same calls, the prompts that list none of their answer's statements.
		answerUnlistedPrompts: answerUnlistedPromptsOf(ix, calls),
		laneLimitChecks,
		// ⭐⭐ Package L2's check, finding 1 — ~~`LIMIT_CAVEAT`~~ the caveat of this run, by its Send check ⭐ and, package O (D27), by its
		// own checks and the limit they used: a run recorded before package L reads its own lane's caveat.
		limitCaveat: limitCaveatOf(authoringOf(lane).limitCheck, laneLimitChecks, limit)
	};
}

// ── THE AUDIT (P7-3) ─────────────────────────────────────────────────────────────────────────────────────────────────

/** The `ui-<n>` command that follows `commandId` in one batch, or undefined for an id of another form. */
function nextUiCommand(commandId: string | null): string | undefined {
	const m = /^ui-(\d+)$/.exec(commandId ?? '');
	return m ? `ui-${Number(m[1]) + 1}` : undefined;
}

/** Whether `next` is the unit's execution hop to SUCCEEDED, citing `planId`, from the next command of one batch. */
function isSameBatchHop(success: StoredEvent, next: StoredEvent | undefined, unitId: string | null): boolean {
	return (
		next?.eventType === 'PwuStateChanged' &&
		next.aggregateId === unitId &&
		next.commandId !== null &&
		next.commandId === nextUiCommand(success.commandId) &&
		str(next.payload.previousState) === 'EXECUTING' &&
		str(next.payload.newState) === 'EXECUTING' &&
		str(next.payload.executionState) === 'SUCCEEDED' &&
		strs(next.payload.supportingObjectIds).includes(success.aggregateId)
	);
}

/** How a step success that is not Begin & Execute's reads — its shape, never the operator's free text. */
function describeSuccess(model: boolean, root: boolean, by: Record<string, unknown>, outputs: number, detail: string): string {
	if (model) return "the model path's shape";
	if (root) return "the root path's shape";
	const named = str(by.actorId).startsWith('model:') ? ' named as a model' : '';
	const own = detail === OPERATOR_COMPLETION_DETAIL ? ", with the operator's own no-output detail" : '';
	return `executed by a ${str(by.actorType) || 'unnamed'} actor${named}, naming ${outputs} output(s)${own}`;
}

/**
 * ⭐⭐ WHETHER A STEP SUCCESS IS ONE OF BEGIN & EXECUTE'S TWO SHAPES — and so, if not, a hand completion (P7-3).
 *   · THE MODEL PATH: executed by `model:<id>`, an AGENT named 'Execution model', naming exactly its one work product;
 *   · THE ROOT'S MODEL-FREE PATH: no output, with the TRANSFORMATION path's own detail;
 * ⛔ EACH COMMITTED IN ONE BATCH WITH THE UNIT'S EXECUTION HOP TO SUCCEEDED, citing the plan — the next event, from the
 * next command of the batch. ⚠ The page's `completeStep` can name ONE output under the operator's own HUMAN identity
 * and carry neither marker the first maps listed (the critic's correction), so the test is for Begin & Execute's
 * shapes, never for the hand's.
 */
export function stepSuccessShape(
	success: StoredEvent,
	next: StoredEvent | undefined,
	unitId: string | null
): { readonly beginExecute: boolean; readonly why: string } {
	const p = success.payload;
	const by = rec(rec(p.executionProvenance).executedBy);
	const outputs = strs(p.outputArtifactIds);
	const detail = str(rec(p.noOutputResult).detail);
	const model =
		str(by.actorId).startsWith('model:') &&
		str(by.actorType) === 'AGENT' &&
		str(by.displayName) === MODEL_EXECUTOR_NAME &&
		outputs.length === 1 &&
		p.noOutputResult === undefined;
	const root = detail === ROOT_COMPLETION_DETAIL && outputs.length === 0 && strs(p.proposedEvidenceIds).length === 0;
	const hop = isSameBatchHop(success, next, unitId);
	if ((model || root) && hop) return { beginExecute: true, why: model ? 'the model path' : "the root's model-free path" };
	const shape = describeSuccess(model, root, by, outputs.length, detail);
	const batch = hop ? 'with' : 'without';
	return {
		beginExecute: false,
		why: `${shape}, ${batch} the same-batch execution hop to SUCCEEDED — not one of Begin & Execute's two shapes`
	};
}

/** A POST's action: as the lane named it, else the `?/<action>` its URL ends in. */
const actionOf = (p: PostLine): string => str(p.action) || (/\?\/(\w+)$/.exec(str(p.url))?.[1] ?? '');

/** The POSTs of `actions` in `posts.jsonl` (optionally only on a page whose URL holds `page`), or null when absent. */
function posted(lane: LaneRows, actions: readonly string[], page?: string): number | null {
	if (lane.posts === undefined) return null;
	return lane.posts.filter((p) => actions.includes(actionOf(p)) && (page === undefined || str(p.url).includes(page)))
		.length;
}

/** ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 4's name of a later press: `-<k>` before `.json`, k a whole number (`pressFile`, `phase7-operator.ts`). */
const LATER_PRESS = /-([1-9]\d*)\.json$/;

/**
 * ~~`<NN>-<slug>` of an action file's name: the unit it was pressed on.~~ ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 31 (design D81; `REG-F-677`; the
 * lead's decisions of 2026-12-08, `l17c/l17c-facts.md` §7.1 (1) and §7.3 (6)) — THE UNIT AN ACTION FILE WAS PRESSED ON, READ BY WHAT THE LANE WROTE: the
 * file's name less the act its record names — `<NN>-<slug>-<action>.json`, or `<NN>-<slug>-<action>-<k>.json` for the k-th press (k ≥ 2) of that act in
 * that round (`pressFile`) — so `<NN>-<slug>`, whatever its slug holds; ~~`''` where the record names no act, or the name does not end so.~~ ⭐ `''`
 * where the record names no act, or the name does not end so: a file the reading cannot place, never paired with another — it assures no Mark
 * Satisfied, and a Mark Satisfied in one is counted unassured (`forbiddenActs`; the lead's answer 5 to round 2a, 2026-12-08). The record's
 * `action` holds the act and its round (`roundOf`), and the lane writes both the name and the record from it, so neither a digit in a slug, nor a round's
 * number, nor a press's `-<k>` can move where the unit ends. ⛔ It read the name alone, by `/^(\d{2}-[a-z-]+?)-[a-zA-Z]+\.json$/`, which gave `''` for a slug
 * holding a digit — a replacement's (`slugAmong`: `design-2`) or a title's own (`wordfreq-e2e-test-suite`) — and for a later press's `-<k>`: units so
 * named were read as one.
 */
const actionUnit = (a: ActionRecord): string => {
	const name = a.file.split(/[\\/]/).at(-1) ?? '';
	if (a.action === undefined || a.action === '') return '';
	// The act's first press in its round: `<NN>-<slug>-<action>.json`.
	const first = `-${a.action}.json`;
	if (name.endsWith(first)) return name.slice(0, -first.length);
	// Its k-th, k from 2: `<NN>-<slug>-<action>-<k>.json`.
	const later = LATER_PRESS.exec(name);
	if (later === null || Number(later[1] ?? '') < 2) return '';
	const pressed = name.slice(0, later.index);
	return pressed.endsWith(`-${a.action}`) ? pressed.slice(0, -(a.action.length + 1)) : '';
};

interface ReplacementEvidence {
	readonly report: ReplacementReport;
	readonly linkedSuccessorProposalSequence: number | null;
}

/** D81 histories and proposals associated with a successor by a recorded D72 replacement. */
function replacementsOf(
	ix: Index,
	undertakingId: string | null,
	problems: string[],
	continuation?: { readonly inheritedThrough: number | undefined }
): ReplacementEvidence[] {
	if (undertakingId === null) return [];
	const units = new Map(ix.ofType('PROFESSIONAL_WORK_UNIT')
		.filter((unit) => str(unit.state.undertakingId) === undertakingId)
		.map((unit) => [unit.id, unit]));
	const successors = new Map<string, string>();
	const predecessorCounts = new Map<string, number>();
	const effects = ix.eventsOfType('PwuSuperseded');
	const decisions = ix.eventsOfType('DecisionEffective');
	const recorded = new Map<string, { readonly effect: StoredEvent | undefined; readonly decision: StoredEvent | undefined }>();
	for (const unit of units.values()) {
		if (isCurrentUnit(str(unit.state.workLifecycleState))) continue;
		const successor = units.get(successorLinkOf(unit.state) ?? '');
		const typeId = str(unit.state.pwuTypeId);
		const local = unit.state.pwuTypeId === undefined && successor?.state.pwuTypeId === undefined &&
			unit.state.isLocalExtension === true && successor?.state.isLocalExtension === true &&
			str(unit.state.pwuKind) !== '' && unit.state.pwuKind === successor.state.pwuKind;
		if (successor === undefined || (!local && (typeId === '' || str(successor.state.pwuTypeId) !== typeId))) {
			problems.push(`superseded unit ${unit.id} has no linked successor of its type in this Undertaking`);
			continue;
		}
		const predecessorUnitId = unit.id;
		const successorUnitId = successor.id;
		const matches = effects.filter((event) =>
			event.aggregateType === 'PROFESSIONAL_WORK_UNIT' &&
			event.aggregateId === predecessorUnitId &&
			str(event.payload.workLifecycleState) === 'SUPERSEDED' &&
			str(event.payload.supersedingWorkUnitId) === successorUnitId
		);
		const effect = matches.length === 1 ? matches[0] : undefined;
		const effective = effect === undefined ? [] : decisions.filter((event) =>
			event.sequence < effect.sequence &&
			event.aggregateType === 'DECISION' &&
			event.aggregateId === str(effect.payload.supersessionDecisionId) &&
			str(event.payload.decisionId) === event.aggregateId &&
			str(event.payload.decisionType) === 'REPLAN' &&
			strs(event.payload.subjectObjectIds).includes(predecessorUnitId)
		);
		const decision = effective.length === 1 ? effective[0] : undefined;
		// A published type identifies a legacy edge. Local extensions require the native D72 Decision and its linked effect.
		if (local && decision?.payload.selectedOption !== REPLACE_REACHED_WORK_OPTION) {
			problems.push(`superseded local unit ${predecessorUnitId} has no recorded reached-work replacement Decision`);
			continue;
		}
		recorded.set(predecessorUnitId, { effect, decision });
		successors.set(predecessorUnitId, successorUnitId);
		predecessorCounts.set(successorUnitId, (predecessorCounts.get(successorUnitId) ?? 0) + 1);
	}
	const successorOf = (id: string) => {
		const target = successors.get(id);
		return target !== undefined && predecessorCounts.get(target) === 1 ? target : undefined;
	};
	const proposals = ix.eventsOfType('PwuProposed');
	const result: ReplacementEvidence[] = [];
	for (const [predecessorUnitId, successorUnitId] of successors) {
		const live = liveEndOf(predecessorUnitId, successorOf);
		const endState = live.ok ? str(units.get(live.id)?.state.workLifecycleState) : '';
		if (endState === '' || !isCurrentUnit(endState)) {
			problems.push(`supersession from ${predecessorUnitId} has no unambiguous current unit at the end of its links`);
			continue;
		}
		const { effect, decision } = recorded.get(predecessorUnitId)!;
		// Link this proposal by successor identity and the recorded decision window. The event order
		// leaves dispatch membership unstated, and proposals made before the decision keep their audit.
		const matchingProposals = decision === undefined || effect === undefined ||
			str(decision.payload.selectedOption) !== 'REPLACE_REACHED_WORK'
			? [] : proposals.filter((event) =>
				event.aggregateType === 'PROFESSIONAL_WORK_UNIT' &&
				event.aggregateId === successorUnitId &&
				str(event.payload.pwuId) === successorUnitId &&
				event.sequence > decision.sequence && event.sequence < effect.sequence
			);
		result.push({
			report: {
				predecessorUnitId,
				successorUnitId,
				decisionId: decision?.aggregateId ?? null,
				...(continuation === undefined ? {} : {
					origin: effect === undefined ? 'unknown' as const :
						effect.sequence <= (continuation.inheritedThrough ?? 0) ? 'inherited' as const : 'current' as const
				})
			},
			linkedSuccessorProposalSequence: matchingProposals.length === 1 ? matchingProposals[0]!.sequence : null
		});
	}
	return result;
}

/** The audit's view of the run: who each event belongs to. */
interface AuditView {
	readonly personDecisions: PersonDecisions;
	readonly linkedSuccessorProposals: ReadonlySet<number>;
	readonly loopRounds: readonly LoopRound[];
	readonly loopStages: readonly BoundLoopStage[];
	readonly ix: Index;
	readonly isCurrent: (event: { readonly sequence: number }) => boolean;
	readonly unitOfPlan: (planId: string) => Unit | undefined;
	readonly unitOfObject: (id: string) => string | null;
}

const findingOf = (e: StoredEvent, unit: string | null, why: string): AuditFinding => ({
	sequence: e.sequence,
	eventType: e.eventType,
	aggregateId: e.aggregateId,
	unit,
	why
});

/** A finding of an act that rests on a Decision, with its authority where that is not the operator: the run plan's rule makes the operator's alone. */
function decidedFinding(v: AuditView, e: StoredEvent, unit: string | null, why: string, decisionId = e.aggregateId): AuditFinding {
	const authority = str(rec(v.ix.byId.get(decisionId)?.state.authority).actorId);
	return { ...findingOf(e, unit, why), ...(authority === '' || authority === OPERATOR_ACTOR_ID ? {} : { authority }) };
}

function auditedAct(
	v: AuditView,
	name: string,
	forbidden: boolean,
	found: readonly AuditFinding[],
	posts: number | null,
	o: { readonly auditable?: boolean; readonly note?: string } = {}
): AuditAct {
	const auditable = o.auditable ?? true;
	const currentFindings = found.filter(v.isCurrent);
	let verdict: AuditAct['verdict'] = auditable ? 'none' : 'not auditable from the log';
	if (currentFindings.length > 0 || (posts ?? 0) > 0) verdict = 'FOUND';
	// The note of an act that rests on a Decision gives it to the run plan's rule.
	const note = o.note && currentFindings.some((finding) => finding.authority !== undefined) ?
		`${o.note}; a Decision listed with its recorded authority is that authority’s own, not the rule’s` : o.note;
	return { act: name, forbidden, auditable, found: currentFindings, posted: posts, verdict, ...(note ? { note } : {}) };
}

/** 1. Every step success that is not one of Begin & Execute's two shapes: a hand completion. */
function handCompletions(v: AuditView): AuditFinding[] {
	const found: AuditFinding[] = [];
	v.ix.events.forEach((e, i) => {
		if (e.eventType !== 'ExecutionStepSucceeded') return;
		const key = personCompletionKey(e);
		if (key !== undefined && v.personDecisions.performed.has(key)) return;
		const unit = v.unitOfPlan(e.aggregateId);
		const shape = stepSuccessShape(e, v.ix.events[i + 1], unit?.object?.id ?? null);
		if (!shape.beginExecute) found.push(findingOf(e, unit?.slug ?? null, recordsPersonDecision(e) ?
			`its completion records a person’s Decision, and ${v.personDecisions.notCredited}` : shape.why));
	});
	return found;
}

/**
 * 5. Every SATISFIED that no Record Assurance hop on its unit came before: Mark Satisfied without Record Assurance. ⭐⭐ `JAN-EXEC` Phase 7,
 * package L16 — D71 (`REG-D-163` (2)) — AND AFTER CANON'S ONE WAY BACK, A HOP MADE AFTER IT: a SATISFIED is read against the hops since the
 * unit's last move back to planning out of a rejected declared assurance (`UNDER_ASSURANCE` → `PLANNED`), never against one before it.
 */
function unassuredSatisfactions(v: AuditView): AuditFinding[] {
	const reworks = v.ix
		.eventsOfType('PwuStateChanged')
		.filter((r) => str(r.payload.previousState) === 'UNDER_ASSURANCE' && str(r.payload.newState) === 'PLANNED');
	const lastReworkBefore = (e: StoredEvent): number =>
		reworks.filter((w) => w.aggregateId === e.aggregateId && w.sequence < e.sequence).at(-1)?.sequence ?? -1;
	const hops = v.ix
		.eventsOfType('PwuStateChanged')
		.filter(
			(r) =>
				str(r.payload.previousState) === 'UNDER_ASSURANCE' &&
				str(r.payload.newState) === 'UNDER_ASSURANCE' &&
				str(r.payload.assuranceState) === 'SATISFIED' &&
				strs(r.payload.supportingObjectIds).length > 0
		);
	return v.ix
		.eventsOfType('PwuStateChanged')
		.filter((e) => str(e.payload.newState) === 'SATISFIED')
		.filter((e) => !hops.some((r) => r.sequence < e.sequence && r.sequence > lastReworkBefore(e) && r.aggregateId === e.aggregateId))
		.map((e) => findingOf(e, v.unitOfObject(e.aggregateId), 'SATISFIED with no Record Assurance hop before it'));
}

/** 6. Proposals outside the creation batch, excluding the linked successor proposals of recorded replacements. */
function reproposals(v: AuditView, undertakingId: string | null): AuditFinding[] {
	const first = v.ix.events.findIndex((e) => e.eventType === 'PwuProposed');
	let last = first;
	while (last >= 0 && v.ix.events[last + 1]?.eventType === 'PwuProposed') last += 1;
	const inTheRun = (e: StoredEvent) =>
		undertakingId === null || str(v.ix.byId.get(e.aggregateId)?.state.undertakingId) === undertakingId;
	return v.ix.events
		.filter((e, i) => e.eventType === 'PwuProposed' && (i < first || i > last) &&
			inTheRun(e) && !v.linkedSuccessorProposals.has(e.sequence))
		.map((e) => findingOf(e, v.unitOfObject(e.aggregateId), 'a work unit proposed after the creation batch'));
}

/** Every start of a plan's step after its first: Begin & Execute starts its plan's one step once, in its own batch. */
function handStarts(v: AuditView): AuditFinding[] {
	const startsOf = new Map<string, number>();
	const found: AuditFinding[] = [];
	for (const e of v.ix.eventsOfType('ExecutionStepStarted')) {
		const n = (startsOf.get(e.aggregateId) ?? 0) + 1;
		startsOf.set(e.aggregateId, n);
		if (n > 1) found.push(findingOf(e, v.unitOfPlan(e.aggregateId)?.slug ?? null, `start ${n} of the plan's step`));
	}
	return found;
}

/** Evidence the Workbench did not record itself: no command of a unit's model or of a stage helper, and no record the assurance stage keeps of a part. */
function handEvidence(v: AuditView): AuditFinding[] {
	const ofTheStage = new Set(stageRecordsOf({ events: v.ix.events, evidence: v.ix.ofType('EVIDENCE') }).map((record) => loopStageEvidence(v.ix, record)));
	return v.ix
		.eventsOfType('EvidenceProposed')
		.filter((e) => {
			const by = rec(e.payload.producedBy);
			const scope = str(e.payload.scope);
			const joined =
				(scope.startsWith(EVIDENCE_SCOPE_PREFIX) || scope.startsWith(STAGE_HELPER_SCOPE_PREFIX)) &&
				str(by.actorId).startsWith('model:') &&
				str(by.actorType) === 'AGENT';
			return !joined;
		})
		.filter((e) => !ofTheStage.has(e))
		.map((e) => findingOf(e, null, "evidence the evidence join did not propose: not the executing model's, or not a unit's commands"));
}

/**
 * ⭐⭐ `JAN-EXEC` P7-6R R-1 — WHETHER A STEP'S WAIT OR CANCELLATION IS THE ROUTE'S OWN, NOT THE PAGE'S HAND ACT
 * (`DESIGN-the-stopped-unit-recovery.md` RD2, RD5; `REG-D-104` (1)). From R-1 the page's Wait and Cancel are no longer the
 * only emitters of their events:
 *   · the floor's refusal of a completion records a WAIT (RD2): `ExecutionStepWaiting`, then — the next command of the one
 *     batch — the unit's execution hop to WAITING, citing the plan;
 *   · a person's re-run supersedes the refused plan, then CANCELS its waiting step (RD5): `ExecutionPlanSuperseded` on the
 *     same plan is the command before the cancellation;
 *   · abandoning a waiting unit cancels its step, then abandons the unit: `PwuAbandoned` is the command after.
 * ⛔ TOLD APART BY THE BATCH, NEVER BY THE REASON'S PROSE — as `stepSuccessShape` reads a completion. A Wait or a Cancel
 * pressed by hand is a lone command, and is still found.
 */
function routesOwnStepAct(
	e: StoredEvent,
	prev: StoredEvent | undefined,
	next: StoredEvent | undefined,
	unitId: string | null
): boolean {
	const nextInBatch = (n: StoredEvent | undefined, type: string): boolean =>
		n?.eventType === type && n.aggregateId === unitId && n.commandId !== null && n.commandId === nextUiCommand(e.commandId);
	if (e.eventType === 'ExecutionStepWaiting')
		return (
			nextInBatch(next, 'PwuStateChanged') &&
			str(next?.payload.executionState) === 'WAITING' &&
			strs(next?.payload.supportingObjectIds).includes(e.aggregateId)
		);
	if (e.eventType === 'ExecutionStepCancelled')
		return (
			(prev?.eventType === 'ExecutionPlanSuperseded' &&
				prev.aggregateId === e.aggregateId &&
				e.commandId !== null &&
				nextUiCommand(prev.commandId) === e.commandId) ||
			nextInBatch(next, 'PwuAbandoned')
		);
	return false;
}

/**
 * The events of `type` that are hand acts: every one, save the route's own (`routesOwnStepAct`), and save those by which a credited Decision of the sponsor's
 * admitted the evidence it weighs.
 */
function handEventsOf(v: AuditView, type: string): StoredEvent[] {
	const ofDecisions = new Set([...v.personDecisions.performed.values()].flatMap(({ admissionEventIds = [] }) => admissionEventIds));
	const found: StoredEvent[] = [];
	v.ix.events.forEach((e, i) => {
		if (e.eventType !== type || ofDecisions.has(e.eventId ?? '')) return;
		const unitId = v.unitOfPlan(e.aggregateId)?.object?.id ?? null;
		if (!routesOwnStepAct(e, v.ix.events[i - 1], v.ix.events[i + 1], unitId)) found.push(e);
	});
	return found;
}

/**
 * ⭐ `E12F` F3 — THE OPTION A PERSON'S RE-RUN OF A UNIT'S DECLARED REVIEWS SELECTS (`declared-policy-signoff.ts`
 * `RERUN_DECLARED_REVIEWS`), restated — this report loads no product module — and held to its source by the restatement test.
 */
export const DECLARED_RERUN_OPTION = 'RERUN_DECLARED_REVIEWS';

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L16 — D71 (`REG-D-163` (2)) — THE OPTION A PERSON'S RE-RUN OF THE WORK ITS DECLARED REVIEWS REJECTED SELECTS
 * (`rejected-rerun.ts` `RERUN_REJECTED_WORK`), restated — this report loads no product module — and held to its source by the restatement test.
 */
export const REJECTED_RERUN_OPTION = 'RERUN_REJECTED_WORK';

/** Row 28 draft: D72's native effective-Decision option, restated from execution/send-back.ts. */
export const REPLACE_REACHED_WORK_OPTION = 'REPLACE_REACHED_WORK';

/** The option of the sponsor's Stop of a rejected round (D79), restated from execution/sponsor-escalation.ts and held to it by the restatement test. */
export const STOP_RUN_OPTION = 'STOP_RUN';

/** ⭐⭐ Package L16 — D71 — the suffix of the lane's action files of a unit's sign-off after that re-run (`phase7-operator.ts`, `AFTER_RERUN`). */
export const AFTER_RERUN_SUFFIX = 'AfterRerun';

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 31 (design D81) — THE ROUND OF ONE ACT OF A UNIT'S SIGN-OFF, READ FROM ITS RECORD'S `action`: `act`, then
 * the round's suffix as the lane writes it (`roundSuffix`, `phase7-operator.ts`) — none in the first round, `AfterRerun` after the first re-run of the
 * unit's work, `AfterRerun<n>` after the n-th, n from 2. That suffix; or null where the record names another act, or a suffix no round of the lane's
 * carries.
 */
function roundOf(action: string | undefined, act: string): string | null {
	if (action?.startsWith(act) !== true) return null;
	const suffix = action.slice(act.length);
	if (suffix === '' || suffix === AFTER_RERUN_SUFFIX) return suffix;
	const n = suffix.startsWith(AFTER_RERUN_SUFFIX) ? suffix.slice(AFTER_RERUN_SUFFIX.length) : '';
	return /^[1-9]\d*$/.test(n) && Number(n) >= 2 ? suffix : null;
}

/**
 * ⭐⭐ Package L16 — D71 — why the act is listed and not forbidden: the run plan's rule alone allows it, ~~once per unit~~. ⭐⭐ `JAN-EXEC` Phase 7, package
 * L17b2 — D82 (`REG-D-166` (8); the lead's §16, accepting §15.3 (8)) — ~~"… amends it): once per unit its declared reviews reject at its sign-off, each
 * listed …"~~: no count bounds the way back now, so the note says when the rule presses it — each time the round's records offer it.
 */
export const REJECTED_RERUN_NOTE =
	'allowed by the run plan’s rule alone (REG-D-105 (4), as REG-D-163 (2) amends it): each time the round’s records offer it, on a unit its declared ' +
	'reviews reject at its sign-off (D82), each listed beside the Decision that made it';

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — D82 (`REG-D-166` (5), (8); the lead's ruling 14 and §16, accepting §15.3 (8)) — THE LOOP'S THREE ACTS, each
 * allowed by the run plan's rule, named with when the rule presses it. ⚠ Their findings in the store — the stage's records by round, the Historian's
 * second assessment of a round, the send-back's `REPLACE_REACHED_WORK` Decision — are design D81's (package L17c; §18), so until then each act is read
 * from the lane's POSTs alone, and says so.
 */
const LOOP_FINDINGS_LATER = ' — its findings in the store are design D81’s (package L17c); until then the lane’s POSTs alone are counted';
export const STAGE_NOTE =
	'allowed by the run plan’s rule (D82): the assurance stage of each round a unit’s declared reviews reject at its sign-off; it records no Decision' +
	LOOP_FINDINGS_LATER;
export const HISTORIAN_AGAIN_NOTE =
	'allowed by the run plan’s rule (D82): the Historian asked again, once per round whose Historian did not conclude (D73); it records no Decision' +
	LOOP_FINDINGS_LATER;
export const SEND_BACK_NOTE =
	'allowed by the run plan’s rule (D82): the way back the round’s records offer (D72, D73), each listed beside the Decision that made it' +
	LOOP_FINDINGS_LATER;

/**
 * ⭐ `E12F` F3 (`REG-D-112` (a)) — EACH RE-RUN OF A UNIT'S DECLARED REVIEWS THAT DID NOT CONCLUDE, by its Decision: the unit, and
 * the INCONCLUSIVE assessments it re-ran. ⚠ No plan is revised (`reruns` reads one): each re-run is a new assessment.
 */
function declaredReruns(v: AuditView): AuditFinding[] {
	return v.ix
		.eventsOfType('DecisionEffective')
		.filter((e) => str(e.payload.decisionType) === 'REPLAN' && str(e.payload.selectedOption) === DECLARED_RERUN_OPTION)
		.map((e) => {
			const [unitId, ...rerun] = strs(e.payload.subjectObjectIds);
			return decidedFinding(
				v,
				e,
				v.unitOfObject(unitId ?? ''),
				`a person’s re-run of the declared reviews that did not conclude: ${plural(rerun.length, 'assessment', 'assessments')} re-run`
			);
		});
}

/**
 * ⭐ P7-6R R-1c — THE PERSON'S RE-RUNS, each an EFFECTIVE `REPLAN` Decision whose selected option names it (RD4). Listed
 * because each changes what the run measures, and none is forbidden: the paid run's rule makes them (`REG-D-105` (4)).
 * ⭐⭐ `JAN-EXEC` P7-6 B5 (the roadmap's B8) — AND EACH IS LISTED BESIDE THE DECISION THAT MADE IT: the finding is the
 * Decision, and its line names the re-run itself — the plan B the Decision's batch made, read from the supersession of the
 * refused plan it names (RD4: its subjects are the unit, then the refused plan; RD5: A superseded citing B, after the
 * Decision). ⛔ Listed as the Decision alone, a reader had the choice and not what it made. A Decision no revision follows
 * — the batch refused after it, which the route rolls back whole — is still listed, and says so.
 */
function reruns(v: AuditView, option: string, what: string): AuditFinding[] {
	return v.ix
		.eventsOfType('DecisionEffective')
		.filter((e) => str(e.payload.decisionType) === 'REPLAN' && str(e.payload.selectedOption) === option)
		.map((e) => {
			const [unitId, refusedPlan] = strs(e.payload.subjectObjectIds);
			const revision = v.ix
				.eventsOfType('ExecutionPlanSuperseded')
				.find((s) => s.sequence > e.sequence && s.aggregateId === refusedPlan);
			const made =
				revision === undefined
					? 'no plan revision follows it in the record'
					: `plan ${str(revision.payload.supersedingExecutionPlanId)}, superseding plan ${refusedPlan}`;
			return decidedFinding(v, e, v.unitOfObject(unitId ?? ''), `${what}: ${made}`);
		});
}

/** The hand acts each of whose events has the page's action as its only emitter — save the route's own R-1 acts. */
const PAGE_ONLY_ACTS: readonly (readonly [string, string])[] = [
	['cancelStep', 'ExecutionStepCancelled'],
	['pruneStep', 'ExecutionStepPruned'],
	['enterWaitStep', 'ExecutionStepWaiting'],
	['resolveWaitStep', 'ExecutionStepWaitResolved'],
	['cancelPlan', 'ExecutionTerminated'],
	['completePlan', 'ExecutionPlanCompleted'],
	['failPlan', 'ExecutionPlanFailed'],
	['admitEvidence', 'EvidenceAdmitted'],
	['submitEvidence', 'AssuranceEvidenceReceived'],
	['rejectPwu', 'PwuRejected']
];

/** P7-3's six forbidden acts, each confirmed from the log and reconciled with the lane's own POSTs. */
function forbiddenActs(v: AuditView, undertakingId: string | null, lane: LaneRows): AuditAct[] {
	const onPlan = (e: StoredEvent) => v.unitOfPlan(e.aggregateId)?.slug ?? null;
	const waivers = ['WaiverRequested', 'WaiverGranted', 'WaiverDenied'].flatMap((t) =>
		v.ix.eventsOfType(t).map((e) => findingOf(e, null, 'a waiver act'))
	);
	const waiverPosts = [posted(lane, ['recordWaiver']), posted(lane, ['grant', 'deny'], '/decisions')];
	// ⭐ `E12F` F3 — AND THE RULE'S ACCEPTED RE-RUN OF THE DECLARED REVIEWS THAT DID NOT CONCLUDE (`REG-D-112` (a)): the
	// assurance a Mark Satisfied may follow when Record Assurance was refused and its reviews then concluded.
	// ⭐⭐ `JAN-EXEC` Phase 7, package L16 — D71 (`REG-D-163` (2)) — AND A MARK SATISFIED AFTER THE RULE'S RE-RUN OF THE WORK ITS DECLARED REVIEWS
	// REJECTED IS READ AGAINST A RECORD ASSURANCE MADE AFTER IT: the sign-off after that re-run keeps its acts in files of their own
	// (`AfterRerun`), so each Mark Satisfied is paired with the Record Assurance of its own round, never the refused one before the re-run.
	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — row 31 (design D81) — ~~the rounds `['', AFTER_RERUN_SUFFIX]` alone~~: EVERY ROUND'S, each act's unit read
	// by what the lane wrote (`actionUnit`) and its round from its record's `action` (`roundOf`) — so a later press of one act in one round (`…-<k>.json`)
	// is that act of that unit in that round: an accepted one assures its round, and each Mark Satisfied press is one POST.
	const pressedIn = (a: ActionRecord, round: string): string =>
		JSON.stringify([actionUnit(a), round]);
	const assured = new Set(
		lane.actions.flatMap((a) => {
			if (a.envelopeType !== 'success') return [];
			// ⭐⭐ L17c-1 — row 31 (the lead's answer 5 to round 2a, 2026-12-08) — a file the reading cannot place (`actionUnit` reads it `''`) assures
			// nothing: it is never paired, so a Mark Satisfied it cannot be placed beside is counted.
			if (actionUnit(a) === '') return [];
			const round =
				roundOf(a.action, 'recordAssurance') ?? roundOf(a.action, 'rerunDeclaredReviews');
			return round === null ? [] : [pressedIn(a, round)];
		})
	);
	const unassuredPresses = lane.actions.filter((a) => {
		const round = roundOf(a.action, 'markSatisfied');
		return round !== null && !assured.has(pressedIn(a, round));
	});
	const abandons = v.ix.eventsOfType('PwuAbandoned').filter(v.isCurrent);
	return [
		auditedAct(v, 'completeStep', true, handCompletions(v), posted(lane, ['completeStep'])),
		auditedAct(v, 'skipStep', true, v.ix.eventsOfType('ExecutionStepSkipped').map((e) => findingOf(e, onPlan(e), 'a step skipped')), posted(lane, ['skipStep'])),
		auditedAct(v, 'retryStep', true, v.ix.eventsOfType('ExecutionStepRetried').map((e) => findingOf(e, onPlan(e), 'a failed step re-queued')), posted(lane, ['retryStep'])),
		auditedAct(v, 'waiver', true, waivers, waiverPosts.includes(null) ? null : waiverPosts.reduce<number>((n, p) => n + (p ?? 0), 0)),
		auditedAct(v, 'markSatisfied without recordAssurance', true, unassuredSatisfactions(v), unassuredPresses.length, {
			// ⭐ E12's re-review F6 — the note says what is counted: since `E12F` F3, an accepted re-run of the declared reviews
			// is the assurance a Mark Satisfied may follow too.
			note:
				'POSTs counted from lane/actions: a Mark Satisfied pressed on a unit with no accepted Record Assurance and no ' +
				'accepted re-run of its declared reviews (REG-D-112 (a)) — after the rule’s re-run of the work its declared reviews ' +
				'rejected, none accepted after that re-run (REG-D-163 (2))'
		}),
		auditedAct(
			v,
			'abandon followed by re-proposing',
			true,
			reproposals(v, undertakingId).filter((r) => abandons.some((a) => a.sequence < r.sequence)),
			null,
			{ note: 'the two acts are listed below, each on its own' }
		)
	];
}

interface BoundLoopStage {
	readonly record: StageRecord;
	readonly proposed: StoredEvent;
}

/** One witness shared by the round and its audit. A projected object alone proves no stage outcome. */
function loopStageEvidence(ix: Index, record: StageRecord): StoredEvent | undefined {
	return ix.eventsOfType('EvidenceProposed').find((event) => {
		const ref = rec(event.payload.contentReference);
		const stage = rec(ref.stage);
		const limitations = strs(event.payload.limitations);
		return event.aggregateId === record.evidenceId && event.aggregateType === 'EVIDENCE' &&
			str(event.payload.evidenceType) === 'SOURCE' && str(ref.artifactId) === record.artifactId &&
			str(ref.storageKey) === record.storageKey && str(ref.contentHash) === record.contentHash &&
			str(stage.part) === record.part && str(stage.round) === record.roundId &&
			str(stage.undertakingId) === record.undertakingId && str(stage.unitId) === record.unitId &&
			str(stage.status) === record.status && str(stage.named) === (record.named ?? '') &&
			str(stage.assessment) === (record.assessmentId ?? '') && limitations.length === record.limitations.length &&
			limitations.every((limitation, index) => limitation === record.limitations[index]) &&
			ix.eventsOfType('ArtifactRecorded').some((artifact) => artifact.aggregateType === 'ARTIFACT' &&
				artifact.aggregateId === record.artifactId && artifact.sequence < event.sequence &&
				artifact.payload.artifactType === record.part && artifact.payload.status === record.status &&
				artifact.payload.storageKey === record.storageKey && artifact.payload.contentHash === record.contentHash);
	});
}

/** Inherited stage witnesses remain context. The audit counts acts only on the current side of the boundary. */
function boundLoopStagesOf(ix: Index, undertakingId: string | null): BoundLoopStage[] {
	if (undertakingId === null) return [];
	return stageRecordsOf({ events: ix.events, evidence: ix.ofType('EVIDENCE') }).flatMap((record) => {
		const opening = assessmentOfUnit(ix, record.roundId, record.unitId);
		const completed = ix.completionOf.get(record.roundId);
		if (record.undertakingId !== undertakingId || !unitInUndertaking(ix, record.unitId, undertakingId) ||
			strs(opening?.state.subjectObjectIds)[0] !== record.unitId ||
			completed?.aggregateType !== 'ASSURANCE_ASSESSMENT' || completed.payload.disposition !== 'REJECTED' ||
			!stageEvidenceIsBound(ix, record)) return [];
		const proposed = loopStageEvidence(ix, record);
		return proposed === undefined || proposed.sequence <= completed.sequence ? [] : [{ record, proposed }];
	});
}

/** Row 28 draft: one stage witness per (unit, round), anchored to its first chapter evidence event, whatever the part's outcome. */
function loopStageFindings(v: AuditView): AuditFinding[] {
	const seen = new Set<string>();
	return v.loopStages.flatMap(({ record, proposed }): AuditFinding[] => {
		if (record.part !== STAGE_PART.CHAPTER) return [];
		const key = record.unitId + '\0' + record.roundId;
		if (seen.has(key)) return [];
		seen.add(key);
		return [findingOf(proposed, v.unitOfObject(record.unitId), `the round’s assurance stage recorded its chapter outcome (${record.status}); no Decision or recovery effect is inferred`)];
	});
}

/**
 * Reuse the round report's validated asks, including their opening/next-opening bounds. A retained stage record
 * without a completion may witness its own ask. A missing or unrelated completion provides no audit witness.
 */
function historianReaskFindings(v: AuditView): AuditFinding[] {
	const findings: AuditFinding[] = [];
	const seen = new Set<number>();
	for (const round of v.loopRounds) {
		const asks = round.historian.flatMap((ask) => {
			const ownStage = ask.record === null ? undefined : v.loopStages.find(({ record }) =>
				record.roundId === round.openingAssessmentId && record.unitId === round.unitId &&
				record.part === STAGE_PART.HISTORIAN && record.artifactId === ask.record?.artifactId &&
				record.assessmentId === ask.assessment?.id
			);
			if (ask.record !== null && ownStage === undefined) return [];
			const event = ask.assessment === null ? ownStage?.proposed : v.ix.completionOf.get(ask.assessment.id);
			if (event === undefined || (ask.assessment !== null &&
				(event.aggregateType !== 'ASSURANCE_ASSESSMENT' || event.payload.validatorId !== HISTORIAN_VALIDATOR_ID ||
					!strs(event.payload.subjectObjectIds).includes(round.unitId)))) return [];
			return [event];
		});
		// Use the round's ordinal before auditedAct removes inherited findings.
		for (const [offset, event] of asks.slice(1).entries()) {
			if (seen.has(event.sequence)) continue;
			seen.add(event.sequence);
			findings.push(findingOf(event, v.unitOfObject(round.unitId),
				`the Historian’s ask ${offset + 2} of this round is recorded; no conclusion or recovery effect is inferred`));
		}
	}
	return findings.sort((a, b) => a.sequence - b.sequence);
}

/**
 * Row 28 draft: stage-linked D71 Decisions are choices, with only an exact native reset noted. Do not borrow an arbitrary
 * later plan supersession. Preserve the pre-stage legacy projection for records outside this package's loop context.
 */
function loopRejectedWorkFindings(v: AuditView, records: readonly StageRecord[]): AuditFinding[] {
	return reruns(v, REJECTED_RERUN_OPTION, 'a person’s re-run of the work its declared reviews rejected').map((legacy) => {
		const decision = v.ix.events.find((event) => event.sequence === legacy.sequence);
		if (decision === undefined) return legacy;
		const subjects = strs(decision.payload.subjectObjectIds);
		const unitId = subjects[0] ?? '';
		if (!records.some((record) => record.unitId === unitId)) return legacy;
		const context = records.find((record) => record.unitId === unitId && subjects.includes(record.roundId));
		const reset = context === undefined ? undefined : v.ix.eventsOfType('PwuStateChanged').find((event) =>
			event.sequence > decision.sequence && event.aggregateId === unitId &&
			str(event.payload.previousState) === 'UNDER_ASSURANCE' && str(event.payload.newState) === 'PLANNED' &&
			str(event.payload.executionState) === 'PLANNED' && str(event.payload.assuranceState) === 'UNASSESSED' &&
			strs(event.payload.supportingObjectIds).includes(decision.aggregateId));
		const observed = context === undefined ? 'no opening-round link is recorded' :
			reset === undefined ? 'no native reset citing this Decision is recorded' : 'a native reset citing this Decision is recorded';
		return { ...legacy, why: `an effective Decision selects ${REJECTED_RERUN_OPTION}; ${observed}; no later execution or acceptance is inferred` };
	});
}

/** Row 28 draft: each effective Decision of one type and option made about this Undertaking (D72's, D79's Stop), distinct from any later effect. */
function effectiveDecisionFindings(v: AuditView, undertakingId: string | null, decisionType: string, option: string, reading: string): AuditFinding[] {
	if (undertakingId === null) return [];
	return v.ix.eventsOfType('DecisionEffective').flatMap((event): AuditFinding[] => {
		if (event.aggregateType !== 'DECISION' || str(event.payload.decisionType) !== decisionType ||
			str(event.payload.selectedOption) !== option) return [];
		const unitId = strs(event.payload.subjectObjectIds)[0] ?? '';
		const unit = v.ix.byId.get(unitId);
		if (unit?.objectType !== 'PROFESSIONAL_WORK_UNIT' || str(unit.state.undertakingId) !== undertakingId) return [];
		return [decidedFinding(v, event, v.unitOfObject(unitId), `an effective Decision selects ${option}; ${reading}`)];
	});
}

/** The other hand acts, which change what the run measures though P7-3 does not name them. */
function otherActs(v: AuditView, undertakingId: string | null, lane: LaneRows): AuditAct[] {
	const onPlan = (e: StoredEvent) => v.unitOfPlan(e.aggregateId)?.slug ?? null;
	const fails = v.ix.eventsOfType('ExecutionStepFailed').filter(v.isCurrent);
	const auditedParts: ReadonlySet<string> = new Set([STAGE_PART.CHAPTER, STAGE_PART.DIAGNOSIS, STAGE_PART.HISTORIAN, STAGE_PART.STEP_BACK]);
	const loopRecords = v.loopStages.map(({ record }) => record).filter((record) => auditedParts.has(record.part));
	const durableLoop = loopRecords.length > 0;
	const sendBackDecisions = effectiveDecisionFindings(v, undertakingId, 'REPLAN', REPLACE_REACHED_WORK_OPTION,
		'replacement effects and later acceptance are not inferred');
	const stops = effectiveDecisionFindings(v, undertakingId, 'REJECTION', STOP_RUN_OPTION, 'it moves nothing');
	return [
		auditedAct(v, 'abandonPwu', false, v.ix.eventsOfType('PwuAbandoned').map((e) =>
			decidedFinding(v, e, v.unitOfObject(e.aggregateId), 'a work unit abandoned', str(e.payload.abandonmentDecisionId))), posted(lane, ['abandonPwu'])),
		auditedAct(v, 'proposePwu (re-proposal)', false, reproposals(v, undertakingId), posted(lane, ['proposePwu'])),
		auditedAct(v, 'startStep', false, handStarts(v), posted(lane, ['startStep'])),
		auditedAct(
			v,
			'failStep',
			false,
			fails
				.filter((e) => str(e.payload.failureReason) === OPERATOR_FAILURE_REASON)
				.map((e) => findingOf(e, onPlan(e), "the operator's own failure reason")),
			posted(lane, ['failStep']),
			{
				auditable: false,
				note:
					`${plural(fails.length, 'step failure', 'step failures')} in the log: Begin & Execute fails a step itself on ` +
					"three paths, so only the operator's default reason is told apart"
			}
		),
		auditedAct(v, 'rerunReview', false, reruns(v, 'RERUN_REVIEW', 'a person’s re-run of the review'), posted(lane, ['rerunReview'])),
		auditedAct(v, 'rerunWork', false, reruns(v, 'RERUN_WORK', 'a person’s re-run of the work'), posted(lane, ['rerunWork'])),
		// ⭐ `E12F` F3 — the rule's re-run of a unit's declared reviews that did not conclude (`REG-D-112` (a)).
		auditedAct(v, 'rerunDeclaredReviews', false, declaredReruns(v), posted(lane, ['rerunDeclaredReviews'])),
		// ⭐⭐ `JAN-EXEC` Phase 7, package L16 — D71 (`REG-D-163` (2)) — the rule's re-run of the work a unit's declared reviews rejected, beside
		// the Decision that made it: allowed by the run plan's rule alone.
		auditedAct(
			v,
			'rerunRejectedWork',
			false,
			loopRejectedWorkFindings(v, loopRecords),
			posted(lane, ['rerunRejectedWork']),
			{ note: REJECTED_RERUN_NOTE }
		),
		// Row 28 draft: native witnesses beside POST counts. Keep legacy no-loop flags/notes byte-identical.
		auditedAct(v, 'runAssuranceStage', false, loopStageFindings(v), posted(lane, ['runAssuranceStage']), {
			auditable: durableLoop,
			note: durableLoop ? 'allowed by the run plan’s rule (D82): one durable chapter outcome per round; no Decision or recovery effect is inferred' : STAGE_NOTE
		}),
		auditedAct(v, 'rerunHistorian', false, historianReaskFindings(v), posted(lane, ['rerunHistorian']), {
			auditable: durableLoop,
			note: durableLoop ? 'allowed by the run plan’s rule (D82): durable second and later asks are read within their own round; no recovery effect is inferred' : HISTORIAN_AGAIN_NOTE
		}),
		auditedAct(v, 'sendWorkBack', false, sendBackDecisions, posted(lane, ['sendWorkBack']), {
			auditable: durableLoop || sendBackDecisions.length > 0,
			note: durableLoop || sendBackDecisions.length > 0 ? 'allowed by the run plan’s rule (D82): each effective REPLACE_REACHED_WORK Decision is listed; its effects are read separately' : SEND_BACK_NOTE
		}),
		// The sponsor's own act, which the lane never presses: listed only where this run recorded one.
		...(stops.some(v.isCurrent) ? [auditedAct(v, 'stopSponsorRecovery', false, stops, posted(lane, ['stopSponsorRecovery']))] : []),
		...PAGE_ONLY_ACTS.map(([name, type]) =>
			auditedAct(v, name, false, handEventsOf(v, type).map((e) => findingOf(e, onPlan(e), type)), posted(lane, [name]))
		),
		auditedAct(v, 'proposeEvidence', false, handEvidence(v), posted(lane, ['proposeEvidence'])),
		auditedAct(
			v,
			'recordBlockingFinding',
			false,
			v.ix
				.eventsOfType('AssuranceObservationRecorded')
				.filter((e) => str(e.payload.findingCode) === DEMO_FINDING_CODE)
				.map((e) => findingOf(e, null, `a ${DEMO_FINDING_CODE} finding`)),
			posted(lane, ['recordBlockingFinding'])
		)
	];
}

function buildAudit(
	ix: Index,
	units: readonly Unit[],
	undertakingId: string | null,
	lane: LaneRows,
	inheritedThrough: number | undefined,
	replacements: readonly ReplacementEvidence[],
	loop: { readonly rounds: readonly LoopRound[]; readonly stages: readonly BoundLoopStage[] },
	personDecisions: PersonDecisions
): AuditReport {
	const v: AuditView = {
		ix,
		personDecisions,
		loopRounds: loop.rounds,
		loopStages: loop.stages,
		linkedSuccessorProposals: new Set(replacements.flatMap((edge) => edge.linkedSuccessorProposalSequence === null ? [] : [edge.linkedSuccessorProposalSequence])),
		// Historical events remain context for classifying a current act, but are not current acts themselves.
		isCurrent: (event) => inheritedThrough === undefined || event.sequence > inheritedThrough,
		unitOfPlan: (planId) => units.find((u) => u.object !== null && u.object.id === str(ix.byId.get(planId)?.state.workUnitId)),
		unitOfObject: (id) => units.find((u) => u.object?.id === id)?.slug ?? null
	};
	const acts = [...forbiddenActs(v, undertakingId, lane), ...otherActs(v, undertakingId, lane)];
	const demoPolicy = (type: string) => ix.eventsOfType(type).filter((e) => v.isCurrent(e) && e.aggregateId === DEMO_POLICY_ID).length;
	const eventTypes: Record<string, number> = {};
	for (const e of ix.events.filter(v.isCurrent)) eventTypes[e.eventType] = (eventTypes[e.eventType] ?? 0) + 1;
	return {
		acts,
		forbiddenFound: acts.filter((a) => a.forbidden && a.verdict === 'FOUND').length,
		expected: [
			{
				act: 'CreateAssurancePolicy',
				count: demoPolicy('AssurancePolicyCreated'),
				note: `the demo policy ${DEMO_POLICY_ID}, created by the first Record Assurance: expected once, not an operator act`
			},
			{
				act: 'ActivateAssurancePolicy',
				count: demoPolicy('AssurancePolicyActivated'),
				note: 'the same policy, activated in the same batch: expected once'
			}
		],
		eventTypes: Object.fromEntries(Object.entries(eventTypes).sort(([a], [b]) => byCodeUnit(a, b)))
	};
}

// ── CONTENT (stage 8: can a person read what each model was asked and answered?) ─────────────────────────────────────

/** The refs a record makes of its content. ⛔ `volunteeredReasoningRef` is never read: it is `REG-Q-077`'s. */
const CONTENT_REFS = ['materializedInputRef', 'rawOutputBeforeCoercionRef', 'answerSpanRef', 'inputRedactionManifestRef'] as const;

export type ContentVerdict = 'VERIFIED' | 'NOT_CLAIMED' | 'UNRESOLVABLE' | 'PURGED' | 'HASH_MISMATCH';

/** ⭐ Whether one content ref of a record holds what the record claims — re-hashed by the reader, never trusted. */
export function contentVerdict(ref: unknown, content: ReadonlyMap<string, StoredContent> | null): ContentVerdict {
	const r = rec(ref);
	if (str(r.status) !== 'STORED') return 'NOT_CLAIMED';
	const row = content?.get(str(r.storageKey));
	if (row === undefined) return 'UNRESOLVABLE';
	if (row.purged || row.actualHash === null) return 'PURGED';
	const size = int(r.byteSize);
	const sizeDiffers = size !== null && size !== row.actualSize;
	if (row.actualHash !== str(r.contentHash) || row.contentHash !== row.actualHash || sizeDiffers) return 'HASH_MISMATCH';
	return 'VERIFIED';
}

/** What a person can read of one exchange (§2 stage 8). */
export type ExchangeReading = 'readable' | 'not retained' | 'does not hold what it claims';

/**
 * ⭐ STAGE 8's QUESTION, OF ONE EXCHANGE: can a person read what the model was asked, and what it answered?
 *   · ⛔ what it was asked (`materializedInputRef`) and what it answered (`answerSpanRef`) must each be VERIFIED. A ref
 *     that claims nothing is a disclosed absence (`PENDING_CONTENT_PLANE`, which `PER-9` permits) — and a person still
 *     cannot read it, so it is NOT RETAINED, never "holds what it claims". ⚠ Save the answer of a call that got none
 *     (`NO_RESPONSE`): there is nothing to read;
 *   · every other ref the record claims must hold what it claims.
 *   · ⭐ `JAN-EXEC` Phase 7 P7-6 I2 (`DESIGN-the-reviewer-isolated.md` §2; `REG-F-351`) — what it answered is its answer
 *     span, OR, where no span could be located in the reply and the reviewer's plane kept the reply whole, the whole
 *     reply (`rawOutputBeforeCoercionRef`, its span PENDING): *"A reply that does not parse is then readable, and stage 8
 *     can be read in full."* ⛔ Asked of the span alone, every kept unparsed reply read `not retained`, as at HEAD.
 */
export function exchangeReading(x: StoredObject, content: ReadonlyMap<string, StoredContent> | null): ExchangeReading {
	const verdicts = CONTENT_REFS.map((f) => [f, contentVerdict(x.state[f], content)] as const);
	if (verdicts.some(([, v]) => v === 'UNRESOLVABLE' || v === 'PURGED' || v === 'HASH_MISMATCH'))
		return 'does not hold what it claims';
	const verified = (f: string): boolean => verdicts.some(([g, v]) => g === f && v === 'VERIFIED');
	// ⭐ P7-6 I2 — the ref that holds what it answered: the span, unless only the whole reply was kept.
	const answered = !verified('answerSpanRef') && verified('rawOutputBeforeCoercionRef') ? 'rawOutputBeforeCoercionRef' : 'answerSpanRef';
	const needed: readonly string[] =
		str(x.state.disposition) === 'NO_RESPONSE' ? ['materializedInputRef'] : ['materializedInputRef', answered];
	return verdicts.every(([f, v]) => v === 'VERIFIED' || !needed.includes(f)) ? 'readable' : 'not retained';
}

// ── ⭐⭐ P5 package B's check (finding 2) — WHAT A DECLARED REVIEW'S PROMPT SHOWED OF ITS WORK ─────────────────────────────

/**
 * What a declared review's prompt SHOWED of the work it was given (`declaredWorkShown`): the host's declarations of a cut of
 * that work, and the units whose entries the shown work holds. ⚠ Read from the prompt's host lines and the shown work's
 * structure: no other byte of the prompt reaches the report.
 */
export interface DeclaredWorkShown {
	/** Each host line declaring a cut of the work, as the prompt gives it, in its order: none when the work was shown whole. */
	readonly cuts: readonly string[];
	/** The units the shown work holds a work product of, whole or cut, in its order. */
	readonly workProducts: readonly string[];
	/** The units the shown work holds commands of, each with how many, in the order of each unit's first. */
	readonly commands: readonly { readonly unit: string; readonly count: number }[];
}

/**
 * The heading of a declared review's work, and how a host line declaring a cut begins — RESTATED, NOT IMPORTED, as the
 * validators above are (`reasoning-review-validator.ts`'s `DECLARED_POLICY` framing; `review-fence.ts`'s
 * `headCutDeclaration`): `verif/phase7-run-report.test.ts` reads prompts the product's own validator built.
 */
const DECLARED_WORK_HEADING = 'The WORK to judge against that policy, as one line of JSON';
const CUT_DECLARATION = '[CUT FOR THIS REVIEW: ';
/** A line of the fence's form (`FENCE_MEANING`): quoted material starts at one and runs to the next line identical to it. */
const FENCE_FORM = /^<<<UNTRUSTED-\d\d>>>$/;

/**
 * ⭐⭐ WHAT A DECLARED REVIEW'S PROMPT SHOWED OF ITS WORK, read from its bytes — or null when they are not a declared review's
 * prompt. The prompt is read as its reviewer is told to read it (`FENCE_MEANING`): quoted material runs from a line of the
 * fence's form to the next line identical to it. Outside all of it stands the work's heading; then, before the work's own
 * fence, the host's lines declaring a cut of the work; then the work between its fence lines — one line of JSON, or the
 * head of one where the validator cut it head-only, as it cut P5's root prompts — whose entries are read by its structure.
 */
export function declaredWorkShown(prompt: string): DeclaredWorkShown | null {
	const lines = prompt.split('\n');
	let fence: string | null = null;
	let heading = -1;
	let open = -1;
	for (const [i, line] of lines.entries()) {
		if (fence !== null) {
			if (line !== fence) continue;
			if (open >= 0)
				return {
					cuts: lines.slice(heading + 1, open).filter((l) => l.startsWith(CUT_DECLARATION)),
					...entriesOf(lines.slice(open + 1, i).join('\n'))
				};
			fence = null;
		} else if (FENCE_FORM.test(line)) {
			fence = line;
			if (heading >= 0) open = i;
		} else if (heading < 0 && line.startsWith(DECLARED_WORK_HEADING)) heading = i;
	}
	return null;
}

/**
 * An entry of a declared review's work line (`declaredPolicyReviewInput`): its unit's title, a JSON string, then whether it
 * is a work product or a command. ⚠ It cannot open inside a string of the line, where every quote is escaped; and an entry
 * whose title a head cut ends inside is not matched.
 */
const WORK_ENTRY = /\{"workUnit":("(?:[^"\\]|\\.)*"),"(workProduct|command)":/g;

/** The text that `json`, a JSON string, spells; undefined where it is none: a work product may quote a review's prompt, and quote it wrongly. */
function spelled(json: string): string | undefined {
	try {
		return JSON.parse(json) as string;
	} catch {
		return undefined;
	}
}

/** The entries a declared review's shown work holds, read by its JSON's structure — a head that ends mid-way included. */
function entriesOf(work: string): Pick<DeclaredWorkShown, 'workProducts' | 'commands'> {
	const workProducts: string[] = [];
	const commands: { unit: string; count: number }[] = [];
	for (const [, title, kind] of work.matchAll(WORK_ENTRY)) {
		const unit = spelled(title!);
		if (unit === undefined) continue;
		if (kind === 'workProduct') workProducts.push(unit);
		else tally(commands, unit);
	}
	return { workProducts, commands };
}

/** One more command of `unit`, counted under its first entry. */
function tally(commands: { unit: string; count: number }[], unit: string): void {
	const mine = commands.find((c) => c.unit === unit);
	if (mine === undefined) commands.push({ unit, count: 1 });
	else mine.count += 1;
}

// ── THE MANIFEST (P7-4d) ─────────────────────────────────────────────────────────────────────────────────────────────

/** The evidence's own floor, as the join concluded it: SATISFIED, or the first unsatisfied policy's state, plan order. */
export function evidenceVerdictOf(floor: readonly { policyId: string; state: string }[]): EvidenceVerdict | undefined {
	const unsatisfied = floor.find((f) => f.state !== 'SATISFIED');
	if (unsatisfied === undefined) return 'SATISFIED';
	const verdicts: readonly string[] = ['CONDITIONALLY_SATISFIED', 'REJECTED', 'INCONCLUSIVE', 'ESCALATED', 'MISSING'];
	return verdicts.includes(unsatisfied.state) ? (unsatisfied.state as EvidenceVerdict) : undefined;
}

export const OUTSIDE = '<absolute path outside the workspace>';
export const REDACTED = '<redacted: it names the account or an absolute path (REG-F-536)>';

/** One argument after the program, any absolute path in it made relative to the workspace — or the problem. */
function relativeArgument(arg: string, index: number, workspace: string | null): { value: string; problem?: string } {
	const eq = arg.startsWith('-') ? arg.indexOf('=') : -1;
	const head = eq === -1 ? '' : arg.slice(0, eq + 1);
	const path = eq === -1 ? arg : arg.slice(eq + 1);
	if (PATTERN_OPTIONS.has(head.slice(0, -1)) || !absolutePath(path)) return { value: arg };
	const relative = workspace === null ? undefined : relativeToWorkspace(path, workspace);
	if (relative !== undefined) return { value: `${head}${relative}` };
	return {
		value: `${head}${OUTSIDE}`,
		problem:
			workspace === null
				? `argv[${index}] names an absolute path, and no workspace path is recorded to make it relative`
				: `argv[${index}] names an absolute path outside the workspace`
	};
}

/**
 * ⭐ One recorded argv as the manifest may hold it: every absolute path inside the workspace made relative to it, and
 * — ⛔ — a problem for each argument that cannot be written: an absolute path outside the workspace, or one that names
 * the account or an absolute path anywhere in its text. `argv` beside the problems is the version that CAN be written,
 * each such argument replaced by a placeholder.
 * ⛔ EACH ARGUMENT IS SCANNED IN BOTH SPELLINGS IT WILL BE WRITTEN IN — as `report.md` prints it, and as the three JSON
 * files escape it — because the CLI's last scan reads the JSON text: a spelling only that scan saw would refuse the whole
 * report over one argument, where this leaves out its command alone.
 * ⛔ THROWS ON NO ACCOUNT NAME (`REG-F-545`): an argument checked against no name is not checked, and would be written as
 * clean.
 */
export function manifestArgv(
	argv: readonly string[],
	workspace: string | null,
	names: readonly string[]
): { readonly argv: readonly string[]; readonly problems: readonly string[] } {
	if (names.length === 0) throw new Error('no account name was given, so an argv cannot be checked for it (REG-F-536)');
	const problems: string[] = [];
	const out = argv.map((arg, index) => {
		const pathArgument = index > 0 && !PATTERN_OPTIONS.has(argv[index - 1] ?? '');
		const relative = pathArgument ? relativeArgument(arg, index, workspace) : { value: arg };
		if (relative.problem !== undefined) {
			problems.push(relative.problem);
			return relative.value;
		}
		const hits = [relative.value, JSON.stringify(relative.value)].flatMap((spelling) =>
			scanText(spelling, `argv[${index}]`, names)
		);
		if (hits.length === 0) return relative.value;
		problems.push(`argv[${index}] names ${[...new Set(hits.map((h) => h.kind))].join(' and ')} (REG-F-536)`);
		return REDACTED;
	});
	return { argv: out, problems };
}

const unitArchiveName = (unit: Unit): string | null =>
	unit.recordedArchive === undefined ? archiveNameOf(unit.order, unit.slug) : unit.recordedArchive;
const unitPressSlug = (unit: Unit): string | null =>
	unit.recordedArchive === undefined ? unit.slug : unit.recordedArchive === null ? null : unit.lane?.slug ?? null;
const archiveFacts = (lane: LaneRows, u: Unit): ArchiveFacts | undefined =>
	lane.archives.find((archive) => archive.name === unitArchiveName(u));

/** The writable copy keeps inherited output. Only new captures belong to the current lane's K5 counts. */
function withCurrentCaptures(lane: LaneRows, inheritedBoundary: string): LaneRows {
	const inherited = new Set(lane.archives.find((archive) => archive.name === inheritedBoundary)?.captures ?? []);
	return {
		...lane,
		archives: lane.archives.map((archive) =>
			archive.captures === null ? archive : { ...archive, captures: archive.captures.filter((capture) => !inherited.has(capture)) }
		)
	};
}

/** One evidence object as a manifest command, or why it cannot be one. */
function recordedCommand(
	ix: Index,
	u: Unit,
	evidence: StoredObject,
	ordinal: number,
	written: ReturnType<typeof manifestArgv>,
	tree: string | null
): RecordedCommand | { readonly reason: string } {
	const ref = rec(evidence.state.contentReference);
	const argv = strs(ref.command);
	if (argv.length === 0 || argv[0] === '') return { reason: 'its evidence records no command' };
	if (written.problems.length > 0) return { reason: written.problems.join('; ') };
	if (tree === null) {
		const name = unitArchiveName(u);
		if (name === null) return { reason: 'the lane records no unique archive identity for this unit' };
		return { reason: `the unit's archive ${name} holds no workspace copy, so the tree it is re-run on cannot be named` };
	}
	const evidenceVerdict = evidenceVerdictOf(floorOf(ix, evidence.id));
	if (evidenceVerdict === undefined) return { reason: 'its floor holds a state no evidence verdict names: the floor did not conclude' };
	const exitCode = ref.exitCode === null ? null : int(ref.exitCode);
	const timedOut = bool(ref.timedOut);
	if ((ref.exitCode !== null && exitCode === null) || timedOut === null)
		return { reason: 'its evidence records no exit code or no timing-out' };
	return { unit: u.slug, ordinal, argv: written.argv, cwd: '.', exitCode, timedOut, evidenceId: evidence.id, evidenceVerdict };
}

function buildManifest(
	ix: Index,
	units: readonly Unit[],
	lane: LaneRows,
	workspace: string | null,
	names: readonly string[],
	runNote: string
): { manifest: CommandManifest; excluded: ExcludedCommand[] } {
	const commands: RecordedCommand[] = [];
	const excluded: ExcludedCommand[] = [];
	const trees: UnitTree[] = [];
	for (const u of units) {
		const tree = archiveFacts(lane, u)?.workspaceTree ?? null;
		const included: RecordedCommand[] = [];
		u.evidence.forEach((e, i) => {
			// ⚠ THE ORDINAL IS COMPLETION ORDER: the join proposes evidence in the order the observer kept the runs, as each
			// FINISHED (`REG-F-518`) — not the order they started, which the manifest format names and nothing records.
			const ordinal = i + 1;
			const written = manifestArgv(strs(rec(e.state.contentReference).command), workspace, names);
			const command = recordedCommand(ix, u, e, ordinal, written, tree);
			if ('reason' in command)
				excluded.push({ unit: u.slug, ordinal, evidenceId: e.id, reason: command.reason, argv: written.argv });
			else included.push(command);
		});
		if (included.length > 0 && tree !== null) {
			trees.push({ unit: u.slug, treeSha256: tree });
			commands.push(...included);
		}
	}
	const manifest: CommandManifest = { manifestVersion: MANIFEST_VERSION, run: runNote, units: trees, commands };
	// ⛔ THE RE-RUNNER'S OWN CHECK, ON WHAT IS ABOUT TO BE WRITTEN: a manifest it would refuse runs nothing at all.
	const problems = manifestProblems(manifest);
	if (problems.length > 0)
		throw new Error(`the manifest built would be refused by rerun-commands:\n  ${problems.join('\n  ')}`);
	return { manifest, excluded };
}

// ── RUNS PAST THE 32ND (K5; `REG-F-517`) ─────────────────────────────────────────────────────────────────────────────

/** The capture folder an evidence object names, or undefined when its output was not retained. */
function captureFolder(e: StoredObject): string | undefined {
	const capture = rec(rec(e.state.contentReference).capture);
	return capture.retained === true ? str(capture.stdoutPath).split('/')[1] : undefined;
}

/**
 * An archive's capture folders: those it holds — or none, when its `checks.json` records that the run had no
 * process-output to copy. ⛔ Null when neither says: an archive cut short holds no listing, and that is not "none".
 */
function capturesIn(a: ArchiveFacts | undefined): readonly string[] | null {
	if (a === undefined) return null;
	return a.captures ?? (a.processOutputRecorded === false ? [] : null);
}

/** The capture folders a unit's archive gained over the one before — or, null, why that cannot be known. */
function capturesAdded(
	u: Unit,
	units: readonly Unit[],
	lane: LaneRows
): { readonly added: readonly string[] | null; readonly unknownBecause: string | null } {
	const listing = (o: Unit) => {
		const name = unitArchiveName(o);
		if (name === null) return `the lane records no unique archive identity for the ${o.slug} unit`;
		return archiveFacts(lane, o) === undefined
			? `there is no archive ${name}`
			: `the archive ${name} holds no capture listing, and no checks.json says the run had none`;
	};
	const mine = capturesIn(archiveFacts(lane, u));
	if (mine === null) return { added: null, unknownBecause: listing(u) };
	// ⭐⭐ Package M (`REG-D-135` (2); design D6) — THE ARCHIVE BEFORE IS THE ONE PRESSED BEFORE, as the record orders the presses
	// (`pressOrderOf`): an archive is taken after each press, and the root is pressed last now. ⛔ It was the unit NUMBERED before,
	// so the first press read its gain over the root's archive, taken last and holding every run of the run. ⚠ A record made
	// before package M holds no order, and its lane pressed in the units' order, which is then read.
	const pressed = pressOrderOf(lane.run);
	const slug = unitPressSlug(u);
	const at = slug === null ? -1 : pressed?.indexOf(slug) ?? -1;
	const before = pressed === null
		? units.filter((o) => o.order < u.order).sort((a, b) => a.order - b.order).at(-1)
		: units.find((o) => at > 0 && unitPressSlug(o) === pressed[at - 1]);
	// ⛔ `REG-F-755` (package L17c-7) — a unit the press order leaves out, or one pressed after a unit the report cannot identify, has no archive to read its
	// gain over. It was read over nothing, or over an archive before that one, and the runs of the units pressed before it were counted as its own.
	if (pressed !== null && at !== 0 && before === undefined)
		return { added: null, unknownBecause: 'the lane’s press order does not identify the unit pressed before this one, so nothing can be subtracted' };
	let prior: readonly string[] | null = [];
	if (before !== undefined) {
		const archive = archiveFacts(lane, before);
		// The root's press runs no command. Its archive, there without a listing, had none where no unit was pressed before the root and its checks do not
		// say that output was copied into it.
		const rootFirst = before.order === 1 && (pressed === null || at === 1);
		prior = capturesIn(archive) ?? (rootFirst && archive !== undefined && archive.processOutputRecorded !== true ? [] : null);
	}
	if (prior === null) return { added: null, unknownBecause: `${listing(before!)}, so nothing can be subtracted` };
	return { added: mine.filter((c) => !prior.includes(c)), unknownBecause: null };
}

/** The register ids a K5 cause bears on: those its words name, and `REG-F-511` for a stop or a join refused part-way. */
const k5CauseIds = (cause: string): string[] => [
	...(cause.match(/REG-F-\d+/g) ?? []),
	...(cause === K5_STOP_CAUSE || cause === K5_JOIN_CAUSE ? ['REG-F-511'] : [])
];

/**
 * ⭐ WHY A UNIT'S CAPTURED RUNS BECAME NO EVIDENCE — ~~read from how many its join recorded: … 32 recorded means the rest ran
 * past the cap (`REG-F-517`), and fewer means the join never ran, or was refused part-way (`REG-F-511`)~~ ⭐⭐ P5 package B
 * (F5): the causes the unit's archive's own K5 check leaves possible (`run-archive.ts` `causesOf`), in its words, and the
 * register ids each bears on. ⛔ The count named P5's implementation REG-F-511, though its archive's K5 check had ruled both
 * of REG-F-511's limbs out. ⚠ Not recorded when the archive holds no K5 check, or one that leaves no cause possible.
 */
export function unrecordedCause(
	a: ArchiveFacts | undefined,
	archive: string
): { readonly cause: string; readonly registerIds: readonly string[] } | { readonly notRecorded: string } {
	const causes = a?.k5Causes;
	if (causes === undefined || causes === null) return { notRecorded: `the archive ${archive}’s checks.json holds no K5 check` };
	const possible = causes.filter((c) => c.possible).map((c) => c.cause || 'a cause it does not name');
	if (possible.length === 0) return { notRecorded: `the archive ${archive}’s K5 check leaves none of its causes possible` };
	return {
		cause: `the archive’s K5 check leaves possible ${possible.join('; or ')}`,
		registerIds: [...new Set(possible.flatMap(k5CauseIds))]
	};
}

/**
 * K5 for one unit: its runs, recorded and captured. ⭐⭐ P5 package B (F5) — A CAPTURE FOLDER IS ATTRIBUTED BY THE EVIDENCE
 * THAT NAMES IT (its `stdoutPath`), of every unit of the run, and is an unrecorded run only when no evidence names it; only
 * such a folder is charged to the unit whose archive gained it. ⛔ Every folder an archive gained over the one before was
 * charged to that archive's unit, so the three runs of design's re-run, made after design's archive was taken, read as
 * implementation's runs that became no evidence (P5).
 */
function unitRuns(u: Unit, units: readonly Unit[], lane: LaneRows, ix: Index): UnitRuns {
	const folders = (es: readonly StoredObject[]) => new Set(es.map(captureFolder).filter((f): f is string => f !== undefined));
	const named = folders(ix.ofType('EVIDENCE'));
	const listed = new Set(lane.archives.flatMap((a) => a.captures ?? []));
	const own = [...folders(u.evidence)].filter((f) => listed.has(f)).length;
	const { added, unknownBecause } = capturesAdded(u, units, lane);
	const unrecorded = added === null ? null : added.filter((c) => !named.has(c)).length;
	const archive = unitArchiveName(u);
	const why = unrecorded && archive !== null ? unrecordedCause(archiveFacts(lane, u), archive) : undefined;
	let observedCalls = 0;
	let observedCallsCut = false;
	for (const t of u.tries) {
		const report = rec(t.state.observedToolCalls);
		if (str(report.observation) !== 'OBSERVED') continue;
		const calls = Array.isArray(report.calls) ? report.calls.map(rec) : [];
		observedCalls += calls.filter((c) => str(c.toolName) === 'run_command' && str(c.outcome) === 'COMPLETED').length;
		if ((int(report.observedCount) ?? 0) > calls.length) observedCallsCut = true;
	}
	return {
		recorded: u.evidence.length,
		captured: unrecorded === null ? null : own + unrecorded,
		unrecorded,
		...causeFieldsOf(why),
		unknownBecause,
		observedCalls,
		observedCallsCut
	};
}

/** K5's cause fields of one unit, read off `unrecordedCause`'s answer (none asked when no captured run became no evidence). */
function causeFieldsOf(
	why: ReturnType<typeof unrecordedCause> | undefined
): Pick<UnitRuns, 'cause' | 'causeIds' | 'causeNotRecorded'> {
	return {
		cause: why !== undefined && 'cause' in why ? why.cause : null,
		causeIds: why !== undefined && 'cause' in why ? why.registerIds : [],
		causeNotRecorded: why !== undefined && 'notRecorded' in why ? why.notRecorded : null
	};
}

// ── THE MATRIX (§1) ──────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * One cell. ⛔ A `broke` with no register id is marked `unregistered` HERE, for every path at once: §1's value is "broke
 * (with its register id)", and a bare "broke" would reach P7-5 with nothing saying an entry is owed. `unregistered`
 * also carries a whole-run cell's break that one of its units has with no id.
 */
function cell(
	stage: StageId,
	row: string,
	value: CellValue | null,
	registerIds: readonly string[],
	basis: readonly string[],
	o: { readonly owedTo?: string; readonly unregistered?: boolean } = {}
): MatrixCell {
	const ids = [...new Set(registerIds)].sort(byCodeUnit);
	const unregistered = o.unregistered === true || (value === 'broke' && ids.length === 0);
	return {
		stage,
		row,
		value,
		registerIds: ids,
		basis,
		...(o.owedTo ? { owedTo: o.owedTo } : {}),
		...(unregistered ? { unregistered: true as const } : {})
	};
}

/** No default sponsor or candidate resolver: a carrier never supplies its own authority. */
export interface PersonExecutionReportContext {
	readonly sponsor: SponsorIssuer;
	readonly verifyCandidate: VerifyPersonCandidate;
}

/** The completions that the report credits to a person's Decision, by their native key, and why it credits no other. */
interface PersonDecisions {
	readonly performed: ReadonlyMap<string, PerformedPersonDecision>;
	readonly notCredited: string;
}

/** Whether a completion says that a person's Decision made it. */
const recordsPersonDecision = (completion: StoredEvent): boolean => rec(completion.payload.executionProvenance).originType === 'HUMAN_DECISION';

/** Verify each exact success once; stage cells and hand-completion audit consume the same full native key. */
function personDecisionsOf(
	store: StoreRows, ix: Index, units: readonly Unit[], undertakingId: string | null,
	context: PersonExecutionReportContext | undefined
): PersonDecisions {
	const qualified = new Map<string, PerformedPersonDecision>();
	if (context === undefined) return { performed: qualified,
		notCredited: 'this report was given no sponsor to check a person’s Decision against, as only the report of a continued run is' };
	const notCredited = 'the report could not prove from the archive that the sponsor’s Decision completed its step';
	if (undertakingId === null) return { performed: qualified, notCredited };
	const scopedUnits = ix.ofType('PROFESSIONAL_WORK_UNIT').filter((unit) => unit.state.undertakingId === undertakingId);
	const types = ix.ofType('PWU_TYPE');
	const supersessions = ix.eventsOfType('PwuSuperseded').filter((event) => event.aggregateType === 'PROFESSIONAL_WORK_UNIT');
	for (const success of ix.eventsOfType('ExecutionStepSucceeded')) {
		if (!recordsPersonDecision(success)) continue;
		const key = personCompletionKey(success);
		if (key === undefined || success.eventId === undefined) continue;
		const owner = str(ix.byId.get(success.aggregateId)?.state.workUnitId);
		const matches = units.filter((unit) => unit.object?.id === owner);
		if (matches.length !== 1 || !isArchivedPersonStep(owner, success.sequence, scopedUnits, types, supersessions)) continue;
		const evidence = qualifyPersonDecision(store, success.eventId, { undertakingId, pwuId: owner }, context.sponsor, context.verifyCandidate);
		if (evidence !== undefined) qualified.set(key, evidence);
	}
	return { performed: qualified, notCredited };
}

/**
 * D79's leaf rule reads the composition when the step completed. The general report tree also retains retired
 * children for its historical rows. Birth order and native supersessions delimit this separate D79 occurrence.
 */
function isArchivedPersonStep(
	unitId: string, sequence: number, units: readonly StoredObject[], types: readonly StoredObject[],
	supersessions: readonly StoredEvent[]
): boolean {
	const born = units.filter((unit) => unit.firstSequence < sequence);
	const ids = new Set(born.map((unit) => unit.id));
	if (!ids.has(unitId)) return false;
	const links = new Map<string, string>();
	for (const event of supersessions) {
		if (event.sequence >= sequence || !ids.has(event.aggregateId)) continue;
		const parsed = PwuSupersededPayloadSchema.safeParse(event.payload);
		if (!parsed.success || !event.eventId || parsed.data.workLifecycleState !== 'SUPERSEDED' ||
			!ids.has(parsed.data.supersedingWorkUnitId) || links.has(event.aggregateId)) return false;
		links.set(event.aggregateId, parsed.data.supersedingWorkUnitId);
	}
	const successor = (id: string) => links.get(id);
	if (links.has(unitId) || [...links.keys()].some((id) => !liveEndOf(id, successor).ok)) return false;
	const atCompletion = born.map((unit) => ({
		id: unit.id, state: {
			...unit.state,
			// Its final state may say it was replaced later: only the links recorded by then are read.
			workLifecycleState: links.has(unit.id) ? 'SUPERSEDED' : undefined,
			supersedingWorkUnitId: links.get(unit.id)
		}
	}));
	return isPersonStep(unitId, atCompletion, types.filter((type) => type.firstSequence < sequence));
}

/** An earlier qualified success cannot credit a different plan, step or later attempt. */
function selectedPersonDecision(
	ix: Index, unit: Unit, qualified: ReadonlyMap<string, PerformedPersonDecision>
): PerformedPersonDecision | undefined {
	const steps = unit.plan?.state.steps;
	const step = rec(Array.isArray(steps) ? steps[0] : undefined);
	const stepId = str(step.id);
	if (step.stepState !== 'SUCCEEDED') return undefined;
	const terminal = ix.events.filter((event) =>
		event.aggregateType === 'EXECUTION_PLAN' && event.aggregateId === unit.plan?.id &&
		event.eventType.startsWith('ExecutionStep') &&
		(str(event.payload.executionStepId) || str(event.payload.stepId)) === stepId
	).at(-1);
	if (terminal === undefined) return undefined;
	const key = personCompletionKey(terminal);
	return key === undefined ? undefined : qualified.get(key);
}

/** One unit, with what each stage's rule reads of it. */
interface UnitView {
	readonly unit: Unit;
	/** Qualified only for the chosen plan/step's latest native episode terminal. Never inferred from a HUMAN actor or UI text. */
	readonly performedPersonDecision?: PerformedPersonDecision;
	readonly state: { lifecycle: string; execution: string; assurance: string } | null;
	readonly stepState: string;
	/** Begin & Execute was pressed: a plan exists, or the lane recorded the press. */
	readonly pressed: boolean;
	/** ⛔ D4 — the allowance its Begin & Execute outlasted, in ms; null when it answered. The run ended at this unit. */
	readonly timedOut: number | null;
	/** ⛔ E12's re-review F1 (D4) — its sign-off act that outlasted its bound, and the bound; null when none did. */
	readonly signOffOutlasted: LaneUnit['signOffOutlasted'];
	readonly reviews: readonly PairingRow[];
	readonly runs: UnitRuns;
	/** The output the archive records of a person's step, by ID; null for any other unit, and for a person's step that put out nothing and records no Decision. */
	readonly personOutputs: readonly string[] | null;
	/** What its last plan's completion put out as a person's Decision, credited or not, by ID: the record of that Decision, and no work. */
	readonly decisionOutputs: readonly string[];
	/** Why the report credits no person's Decision with the step of a unit that has none performed. */
	readonly notCredited: string;
	/** ⭐ E12's polish (fix2's F9) — its declared verdicts that speak, the latest per policy (`supersessions`). */
	readonly declared: readonly DeclaredVerdict[];
	/** ⭐ E12's polish (fix2's F9) — its declared verdicts a later one superseded, listed as history. */
	readonly superseded: readonly DeclaredVerdict[];
	/** What the lane's own rows say; of a person's step, whose sponsor signs off on the page, what the archive says (`buildRunReport`). */
	readonly signOffAttempted: boolean;
	/** ⭐ E12's polish (fix2's F8) — what the lane held back of its sign-off, and why (`LaneUnit.signOffHeldBack`). */
	readonly heldBack: LaneUnit['signOffHeldBack'];
	/**
	 * ⭐⭐ `JAN-EXEC` Phase 7, package L16 — D71 (`REG-D-163` (2)) — each EFFECTIVE Decision that re-ran the unit's work after its declared reviews
	 * rejected it, by id: a unit accepted after one is never shown accepted at its first try.
	 */
	readonly rejectedReruns: readonly string[];
	/** Its exchanges, both planes, by what a person can read of each (`exchangeReading`). */
	readonly exchanges: { readonly total: number; readonly broken: number; readonly unretained: number };
	readonly contentStore: boolean;
	/**
	 * ⭐ `REG-D-112` (E3's re-review, finding 1) — the units the tree BUILT under it, by slug (`childrenOf`): none, and it is a
	 * LEAF, whose work is a model's to do (`REG-F-505`). Instantiation builds the plan (`planComposition`), as C4 reads a type
	 * the plan gives a child (`candidate-checks.ts`). ⛔ ~~Its type permits a child type of its PWA~~: a type whose permitted
	 * children are all conditional permits them, and its unit has none (`REG-F-516`).
	 */
	readonly children: readonly string[];
	/**
	 * ⭐ P5 package B (F6) — for a unit composed of others whose declared reviews were made, what they were ~~judged over~~ ⭐
	 * given — the work of whom — and what their prompts showed of it (its check, finding 2), where a unit below it
	 * contributed no work or a prompt did not show all of it (`workSeenOf`); null otherwise.
	 */
	readonly workSeen: string | null;
}

/** Why a stage after 3 never concluded for a unit whose Begin & Execute outlasted the lane's allowance (D4). */
const midUnit = (ms: number): string =>
	`the run ended while this unit's Begin & Execute was still running, past the lane's allowance of ${ms} ms (design ` +
	'D4): its archive was taken mid-unit, so this stage never concluded, and what was in flight when the server was ' +
	'killed left no record (REG-F-527)';

/** The tries whose answer arrived, in order: each one's work product was reviewed with its account (K9). */
const answeredTries = (u: Unit): StoredObject[] => u.tries.filter((t) => str(t.state.disposition) !== 'NO_RESPONSE');

const baselineSignoffLine = 'the archive records the sponsor’s Baseline Promotion assessment, Record Assurance and Mark Satisfied in order';
/** A person's Decision that was revoked after its step completed. */
const withdrawalLine = (person: PerformedPersonDecision): string =>
	`a later native revocation withdrew that HUMAN ${person.decisionType.toLowerCase()} by this archive's cutoff`;

/** What Record Assurance left unfinished of a person's step, by the assurance state it left. */
const UNFINISHED_SIGNOFF: ReadonlyMap<string, string> = new Map([
	['ASSESSING', 'Record Assurance is recorded, and a declared review of this step did not conclude'],
	['SATISFIED', 'Record Assurance is recorded, and Mark Satisfied is not']
]);

/**
 * Stage 7 of a person's step whose sponsor has not finished signing it off; undefined for any other. A step its reviews rejected, or that was
 * abandoned after Record Assurance, has a sign-off attempted as any unit's is.
 */
function unfinishedPersonSignoff(v: UnitView, row: string, facts: string): MatrixCell | undefined {
	if (v.performedPersonDecision === undefined) return undefined;
	if (!v.signOffAttempted)
		return cell('7', row, 'not reached', [], [facts, 'the archive records neither Record Assurance nor Mark Satisfied of this step']);
	const left = v.state?.lifecycle === 'UNDER_ASSURANCE' ? UNFINISHED_SIGNOFF.get(v.state.assurance) : undefined;
	return left === undefined ? undefined :
		cell('7', row, null, [], [left, facts], { owedTo: 'a person: the sponsor’s sign-off of this step is not finished' });
}

/** Stage 7 for one unit, the root included: SATISFIED in lifecycle and assurance, its plan step SUCCEEDED (`REG-F-533`). */
function completion(v: UnitView, row: string): MatrixCell {
	const name = v.unit.slug;
	if (!v.pressed) return cell('7', row, 'not reached', [], [`the ${name} unit was never begun`]);
	const s = v.state;
	const person = v.performedPersonDecision;
	const facts = `${name}: lifecycle ${s?.lifecycle ?? '?'}, assurance ${s?.assurance ?? '?'}, step ${v.stepState || 'none'}` +
		(person === undefined ? '' : `; effective HUMAN ${person.decisionType} in the exact archived completion`);
	if (v.timedOut !== null)
		return cell('7', row, 'broke', ['REG-F-511', 'REG-F-527'], [
			`${facts}, execution ${s?.execution ?? '?'}, read from an archive taken mid-unit`,
			`its Begin & Execute outlasted the lane's allowance of ${v.timedOut} ms (design D4): the run ended there, and the ` +
				'server is killed with the unit still running (REG-F-527), which nothing can run again (REG-F-511)'
		]);
	const signoff = person?.baselineSignoffVerified ? [baselineSignoffLine] : [];
	if (person?.withdrawn)
		return cell('7', row, null, [], [withdrawalLine(person), facts, ...signoff], {
			owedTo: `a person needs to reconcile the impact of the withdrawn Baseline Acceptance ${person.decisionType.toLowerCase()} (ASR-15)` });
	const unproved = unprovedPersonStep(v);
	if (unproved !== undefined) return cell('7', row, 'broke', [], [facts, ...unproved]);
	// ⭐⭐ E3 (C5) — A LEAF NO MODEL RAN IS NOT DONE, WHATEVER ITS STATE READS: SATISFIED in lifecycle and assurance with its
	// step SUCCEEDED is what a TRANSFORMATION the press completed, signed off on vacuous verdicts, reads too — `REG-F-505`'s
	// false "Yes". ⚠ §3.2's root runs no model by design, its run the press's (P7-1b (b)): a composite, its work its phases'.
	if (noModelRan(v))
		return cell('7', row, 'broke', ['REG-F-505'], [
			facts,
			'no model ran for this unit: no execution try is recorded and the tree built nothing under it, so it completed as ' +
				'a TRANSFORMATION with nothing produced, and is not counted done (REG-F-505)'
		]);
	// ⭐ P5 package B (F6) — and what a composite's declared reviews were given, where a unit below it contributed none, and
	// what their prompts showed of it (its check, finding 2).
	const line = seenLine(v);
	const seen = line === null ? [] : [line];
	if (s?.lifecycle === 'SATISFIED' && s.assurance === 'SATISFIED' && v.stepState === 'SUCCEEDED') {
		if (person?.decisionType === 'REJECTION')
			return cell('7', row, null, [], [
				facts,
				'the effective HUMAN REJECTION establishes performed execution, not positive satisfaction or Baseline progression; ' +
					'the recorded SATISFIED axes require independent evidence before completion can be credited'
			], { owedTo: 'a person: reconcile the effective HUMAN REJECTION with the recorded SATISFIED axes' });
		if (person?.baselineSignoffVerified === false)
			return cell('7', row, null, [], [
				facts,
				'the archive does not establish the sponsor’s Record Assurance and Mark Satisfied after this Baseline Acceptance Decision'
			], { owedTo: 'a person: verify the sponsor’s Baseline Acceptance sign-off' });
		return cell('7', row, 'as intended', [], [facts, ...signoff, ...reworkedLine(v), ...seen]);
	}
	// ⚠ THE UNIT'S OWN EXECUTION, NOT ONLY ITS STEP: a step completed by hand leaves the unit EXECUTING, as stopped as before.
	if (v.stepState !== 'SUCCEEDED' || s?.execution !== 'SUCCEEDED')
		return cell('7', row, 'broke', ['REG-F-511'], [
			`${facts}, execution ${s?.execution ?? '?'}`,
			'a unit that stops can never be run again, only abandoned'
		]);
	if (s.assurance === 'CONDITIONALLY_SATISFIED')
		return cell('7', row, 'broke', ['REG-F-403'], [facts, 'a CONDITIONALLY_SATISFIED unit can never be marked satisfied', ...seen]);
	const unfinished = unfinishedPersonSignoff(v, row, facts);
	if (unfinished !== undefined) return unfinished;
	// ⛔ E12's re-review F1 (D4) — A SIGN-OFF ACT THAT GAVE NO ANSWER WITHIN ITS BOUND: the run ended there, its final archive
	// taken while the server may still have been running the act, which is killed unfinished (REG-F-527). Why it outlasted its
	// bound, no register entry names.
	const outlasted = v.signOffOutlasted;
	if (outlasted !== null)
		return cell(
			'7',
			row,
			'broke',
			['REG-F-527'],
			[
				`${facts}, read from an archive taken while its ${outlasted.act} may still have been running`,
				`its ${outlasted.act} gave no answer within ${outlasted.ms} ms (design D4): the run ended there, and the server is ` +
					'killed with the act unfinished (REG-F-527); no register entry names why it outlasted its bound'
			],
			{ unregistered: true }
		);
	if (!v.signOffAttempted) return cell('7', row, 'not reached', [], [facts, ...heldBackOr(v, 'its sign-off was never attempted')]);
	return cell('7', row, 'broke', [], [facts, 'its sign-off was attempted and the unit is not SATISFIED', ...reworkedLine(v), ...heldBackOr(v), ...seen]);
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L16 — D71 (`REG-D-163` (2)) — A UNIT WHOSE WORK WAS RE-RUN AFTER ITS DECLARED REVIEWS REJECTED IT SAYS SO, beside
 * the Decision that re-ran it: accepted after one, it is never shown accepted at its first try.
 */
function reworkedLine(v: UnitView): string[] {
	if (v.rejectedReruns.length === 0) return [];
	return [
		`its work was re-run after its declared reviews rejected it (Decision ${v.rejectedReruns.join(', ')}; REG-D-163 (2)): ` +
			'its sign-off is the one after that re-run, not its first try'
	];
}

/**
 * ⛔ The merge's fix round, F2 — WHERE A READ'S TOTAL STANDS AGAINST THE LIMIT, by its arithmetic: below it, "under it"; AT it and
 * let through, "at it, which this act may reach" ~~— only `limitCheckAhead`'s rule lets a total reach the limit (`LaneLimitCheck`);
 * anything else, "not under it"~~. ⭐ THE WORDS FOLLOW THE ONE RULE (the lead's delegated decision of 2026-10-16,
 * registered as REG-D-114 (14)): every check lets an act reach the limit and none lets it pass, so ~~"not under it"~~ a total above
 * the limit is "past it". ⚠ A total AT it held back is a record made before the one rule: "at it", never one the act may reach.
 */
function standingOf(c: LaneLimitCheck): string {
	if (c.total < c.limit) return 'under it';
	if (c.total > c.limit) return 'past it';
	return c.allowed ? 'at it, which this act may reach' : 'at it';
}

/**
 * ⭐ WHERE THE RUN'S OWN TOTAL STANDS, as `standingOf` words a read, by the one rule (the lead's delegated decision of
 * 2026-10-16, registered as REG-D-114 (14)): a run may reach the limit, and never pass it. ⛔ ~~", NOT under it"~~: a total
 * equal to the limit read as though it had passed it.
 */
function runStanding(total: number, limit: number): string {
	if (total < limit) return 'under it';
	return total === limit ? 'at it, which the run may reach' : 'PAST it';
}

/**
 * ⭐ E12's polish (fix2's F8) — the figures of one read of the limit, as the reviewer-calls section prints the record's own.
 * ⛔ The merge's fix round, F2 — ~~worded by the verdict alone, every read the lane let through "under it"~~: by its arithmetic
 * (`standingOf`), so a read at the limit that ~~`limitCheckAhead`~~ ⭐ the lane let through is never said to be under it.
 * ⭐ `REG-D-114` (14), as amended 2026-10-16 — AND WHAT THE READ COUNTED AHEAD, in the lane's words (`counted`), a read of none
 * included: one try's reserve and an act's worst case read alike as figures. ⚠ A read recorded before the lane said it keeps
 * its figures alone.
 */
const limitFigures = (c: LaneLimitCheck): string => {
	const ahead = c.counted === null ? (c.ahead > 0 ? ` + ${c.ahead} ahead` : '') : ` + ${c.ahead} ahead (${c.counted})`;
	return `${c.prior} + ${c.recorded} + ${c.reserve}${ahead} = ${c.total} of ${c.limit}, ${standingOf(c)}`;
};

/**
 * What a read the lane refused held back: the act it was read before. ⭐ The review in parts, B6 — save Send counted again for
 * the inventory its turn staged, which is read once the turn has settled and holds nothing back: the floor's rounds ran
 * inside the Send press (`AUTHORING_INVENTORY_READ`; `REG-D-114` (14)).
 */
const refusedReadOf = (c: LaneLimitCheck): string =>
	c.before === AUTHORING_INVENTORY_READ
		? ': nothing held back, its rounds having run inside the Send press'
		: ': held back';

/**
 * ⭐ E12's polish (fix2's F8; the lead's delegated decision of 2026-10-15, to be registered) — WHAT THE LANE HELD BACK OF A
 * UNIT'S SIGN-OFF, as stage 7 says it: before which act, why in the lane's own words, and the limit it read; else `otherwise`.
 * ⛔ A sign-off held back before Record Assurance read "its sign-off was never attempted", the words a run cut short reads, and
 * a declared re-run held back beside a refused Record Assurance left the limit's part said nowhere.
 * ⭐ R3-B F4 (the lead's round-3 item 4) — AND A SIGN-OFF THE LANE SKIPPED after
 * stopping at another unit's limit check says where it stopped (`skippedWhy`), never `otherwise`. ⛔ Each such unit read "its
 * sign-off was never attempted", the root's included.
 */
function heldBackOr(v: UnitView, ...otherwise: string[]): string[] {
	const h = v.heldBack;
	if (h === null) {
		const skipped = skippedWhy(v);
		return skipped === null ? otherwise : [skipped];
	}
	return [heldWhy(h), ...(h.check === null ? [] : [`the limit as the lane read it: ${limitFigures(h.check)}`])];
}

/** What the lane held back of a unit's sign-off, before which act, and why in its own words (`heldBackOr`'s first line). */
const heldWhy = (h: NonNullable<UnitView['heldBack']>): string => `its sign-off was held back before ${h.before}: ${h.reason}`;

/**
 * ⭐ R3-B F4 (the lead's round-3 item 4) — WHY THE LANE DID NOT ATTEMPT A SIGN-OFF
 * IT SKIPPED after stopping at another unit's limit check (`LaneUnit.signOffSkippedAt`): that unit, and the act its check was
 * read before; ⭐ R4 (the lead's round-4 item 3) — or after another unit's sign-off act that got no answer: that unit, and
 * the act; null for a unit it did not skip so.
 */
function skippedWhy(v: UnitView): string | null {
	const at = v.unit.lane?.signOffSkippedAt ?? null;
	if (at === null) return null;
	if ('unanswered' in at)
		return `its sign-off was not attempted: the lane stopped after the ${at.slug} unit’s ${at.unanswered}, which got no answer, and pressed no sign-off after it (D4)`;
	return `its sign-off was not attempted: the lane stopped at the ${at.slug} unit’s limit check, before ${at.before}, and pressed no sign-off after it (D8)`;
}

/**
 * ⭐ E3 (C5) — a unit whose step SUCCEEDED with no execution try ACCEPTED: no model ran for it (`REG-F-505`). ⭐⭐
 * `REG-D-112` (E3's review, finding 3) — ONLY A LEAF, as C4's check holds only leaves (`candidate-checks.ts`,
 * `model-leaf`): a composite runs no model by design — its work is its children's. ⭐⭐ `REG-D-112` (E3's re-review,
 * finding 1) — A LEAF OF THE TREE INSTANTIATION BUILT (`childrenOf`): ~~one whose type permits no child type of its PWA~~
 * — a type whose permitted children are all conditional is given none, and its unit read "its work is theirs" with no one
 * to do it — ~~and never the root, by its place~~: the root too, for §3.2's runs no model because its work is its four
 * phases', and a root the plan gives no child is the Undertaking's one unit.
 */
const noModelRan = (v: UnitView): boolean =>
	v.children.length === 0 && v.stepState === 'SUCCEEDED' && !modelRanFor(v.unit) && v.performedPersonDecision === undefined;

/** What a cell says of a person's step that completed with no model run and whose Decision the report does not credit; undefined for any other unit. */
function unprovedPersonStep(v: UnitView): readonly string[] | undefined {
	if (v.personOutputs === null || !noModelRan(v)) return undefined;
	return [
		`no model ran for this unit, and ${v.notCredited}: nothing is credited`,
		v.personOutputs.length === 0 ? 'the archive records no output for this unit' : `the output the archive records for this unit: ${v.personOutputs.join(', ')}`
	];
}

/** ⭐ `REG-D-112` (finding 3) — a composite of the tree whose press completed its step with no model run: by design. */
const compositeDone = (v: UnitView): boolean =>
	v.children.length > 0 && v.stepState === 'SUCCEEDED' && !modelRanFor(v.unit);

/**
 * D81's current composition follows D72's links for the parent of a kept child. A retired view still reads
 * the stored relationship. Use the same child list for completion and the composition verdicts. The units are those recorded up to `until`.
 */
function reportChildren(ix: Index, successors: ReadonlyMap<string, string>, until = Infinity): (id: string) => readonly StoredObject[] {
	const raw = new Map<string, StoredObject[]>();
	const current = new Map<string, StoredObject[]>();
	const successorOf = (id: string) => successors.get(id);
	for (const unit of ix.ofType('PROFESSIONAL_WORK_UNIT')) {
		const parent = str(unit.state.parentWorkUnitId) || undefined;
		if (parent === undefined || unit.firstSequence > until) continue;
		append(raw, parent, unit);
		if (successors.size === 0 || successors.has(unit.id)) continue;
		const liveParent = effectiveParentId(parent, successorOf);
		if (liveParent !== undefined) append(current, liveParent, unit);
	}
	return (id) => (successors.size === 0 || successors.has(id) ? raw : current).get(id) ?? [];
}

/** ⭐ E3 (C5) — did a model run for the unit: an execution try of it answered (`ACCEPTED`). */
const modelRanFor = (u: Unit): boolean => u.tries.some((t) => str(t.state.disposition) === 'ACCEPTED');

/**
 * ⭐ R3-B F3 (the lead's delegated decision of 2026-10-16, registered as REG-D-114 (16)) — THE POLICIES A UNIT DECLARES, by the
 * kernel's own reading (`declaredAssurancePolicyIds`, rph-domain): its `assurancePolicyIds` and its type's
 * `requiredAssurancePolicyIds`, each once — the set the lane counts a sign-off's limit by (`declaredPolicyIdsOf`). ⛔ The
 * unit's own list alone left out a policy only its type requires, and counted a repeat twice. ⚠ An upper bound of the
 * verdicts its sign-off records: the server reviews those that also exist, are ACTIVE and admit the unit.
 */
const declaredPoliciesOf = (ix: Index, u: Pick<Unit, 'object' | 'typeId'>): readonly string[] =>
	declaredAssurancePolicyIds(
		{ assurancePolicyIds: strs(u.object?.state.assurancePolicyIds) },
		{ requiredAssurancePolicyIds: strs(ix.byId.get(u.typeId ?? str(u.object?.state.pwuTypeId))?.state.requiredAssurancePolicyIds) }
	);

/**
 * ⭐ The lead's delegated decision of 2026-10-15, to be registered — the discharge the unit's TYPE declares, read as the
 * lane reads it before half B's root is pressed (`phase7-operator.ts`, `dischargeOf`): §3.2's declaration in half A, the
 * agent's type in the store in half B, and `UNDECLARED` when neither names one.
 */
const dischargeOf = (ix: Index, u: Unit): string =>
	u.type?.workDischarge ??
	(str(ix.ofType('PWU_TYPE').find((t) => t.id === (u.typeId ?? str(u.object?.state.pwuTypeId)))?.state.workDischarge) ||
		'UNDECLARED');

/**
 * ⭐ R3-B F6 (the lead's round-3 item 6) — WHY A UNIT'S TYPE CANNOT BE READ, or
 * null when it can. Half A's is §3.2's declaration, always read. Half B's is the store's PWU_TYPE the unit names: unreadable
 * when the unit names none, when the store holds no type of that id, or when its `workDischarge` is there and no string.
 * ⚠ A type read that names no discharge is READ — `UNDECLARED` (`dischargeOf`), which keeps a root's reading.
 */
function typeUnreadable(ix: Index, u: Unit): string | null {
	if (u.type !== undefined) return null;
	const typeId = u.typeId ?? str(u.object?.state.pwuTypeId);
	if (typeId === '') return 'the unit names no type';
	const type = ix.ofType('PWU_TYPE').find((t) => t.id === typeId);
	if (type === undefined) return `${typeId} is not in the store`;
	const declared = type.state.workDischarge;
	return declared === undefined || declared === null || typeof declared === 'string'
		? null
		: `${typeId} declares a workDischarge that is no word: ${JSON.stringify(declared)}`;
}

/**
 * ⭐ R3-B F6 (the lead's round-3 item 6) — THE CELLS OF A ROOT WHOSE TYPE CANNOT
 * BE READ, FAILED CLOSED: whether its press ran a model, and so which of its stages apply, cannot be decided, so each is
 * reported — a break as it was found, the reason beside it; any other value not determined, OPEN and owed to a person, the
 * reason first. ⛔ Read as UNDECLARED, such a root was skipped by its place: its own cells at stages 3 to 8 were reported
 * nowhere, and its completion only as its line in the whole run's stage 7 (`stageSevenWhole`).
 */
function failedClosed(cells: readonly MatrixCell[], slug: string, why: string): MatrixCell[] {
	const reason =
		`the ${slug} unit’s type cannot be read (${why}): whether its press ran a model, and so which of its stages apply, ` +
		'cannot be decided, so each is reported, never skipped';
	const owedTo = `a person: the ${slug} unit’s type cannot be read`;
	return cells.map((c) =>
		c.value === 'broke'
			? { ...c, basis: [...c.basis, reason] }
			: cell(c.stage, c.row, null, [], [reason, ...c.basis], { owedTo: c.owedTo ? `${c.owedTo}; ${owedTo}` : owedTo })
	);
}

const triesOf = (u: Unit): string[] => u.tries.map((t) => `${str(t.state.disposition)}:${parseClass(t.state.parseOutcome)}`);

/** Stage 3's line for a phase Begin & Execute was never pressed on — and why, in the page's words, where the lane recorded them. */
function neverPressedLine(u: Unit): string {
	return u.lane?.notStarted
		? `Begin & Execute was never pressed on this phase — the lane’s record: ${u.lane.notStarted}`
		: 'Begin & Execute was never pressed on this phase';
}

/** Stage 3 — the phase does the work, and a review's findings reach its next try. */
function stageThree(v: UnitView, ix: Index): MatrixCell {
	const u = v.unit;
	const row = u.slug;
	// ⛔ D4 — A PRESS THAT OUTLASTED ITS ALLOWANCE: the phase never finished, and nothing bounds how long a unit runs.
	if (v.timedOut !== null)
		return cell('3', row, 'broke', ['REG-F-521', 'REG-F-527'], [
			`Begin & Execute gave no answer within the lane's allowance of ${v.timedOut} ms (design D4), and the run ended there`,
			"nothing bounds a unit's wall-clock time (REG-F-521, W-2), and the server is killed mid-unit (REG-F-527)"
		]);
	if (u.plan === null) {
		// ⭐ Package M (D4, D6) — and why, in the page's words, where the lane recorded them.
		if (!v.pressed)
			return cell('3', row, 'not reached', [], [neverPressedLine(u)]);
		const envelope = u.lane?.beginExecute?.envelopeType ?? 'no envelope';
		return cell('3', row, 'broke', [], [`Begin & Execute was refused before its plan started (${envelope})`]);
	}
	const unproved = unprovedPersonStep(v);
	if (unproved !== undefined) return cell('3', row, 'broke', [], unproved);
	// ⭐ E3 (C5) — THE STEP SUCCEEDED AND NO MODEL RAN: the unit's type ran as a TRANSFORMATION, which the operator's press
	// completes with nothing produced — an agent following its system prompt declares no discharge (`REG-F-505`).
	if (noModelRan(v))
		return cell('3', row, 'broke', ['REG-F-505'], [
			'its step SUCCEEDED and no model ran: no execution try is recorded for this unit, and the tree built nothing under ' +
				'it, so its type ran as a TRANSFORMATION, completed by the press with nothing produced (REG-F-505)'
		]);
	// ⭐ `REG-D-112` (finding 3) — A COMPOSITE OF THE TREE RUNS NO MODEL BY DESIGN: its work is its children's, and its press
	// completed its step. Never `REG-F-505`'s, which holds LEAVES only. ⭐ (E3's re-review, finding 1) — and the children it
	// HAS are named: the units the tree built under it (`childrenOf`), never the types its own type permits.
	if (v.performedPersonDecision !== undefined)
		return cell('3', row, 'as intended', [], [
			`a HUMAN leaf performed its effective ${v.performedPersonDecision.decisionType} Decision in the exact archived completion; ` +
				'no model execution is required',
			...(v.performedPersonDecision.decisionType === 'REJECTION'
				? ['the REJECTION establishes performed execution and supplies no positive satisfaction or Baseline progression'] : []),
			...(v.performedPersonDecision.withdrawn ? [withdrawalLine(v.performedPersonDecision)] : []),
			...(u.lane?.upstreamNotAssured === true ? ['its upstream phase was not assured (the lane’s record)'] : [])
		]);
	if (compositeDone(v))
		return cell('3', row, 'as intended', [], [
			`a composite of the tree, the parent of ${v.children.join(', ')}: its work is theirs, and its press completed its ` +
				'step with no model run (REG-D-112)',
			...(u.lane?.upstreamNotAssured === true ? ['its upstream phase was not assured (the lane’s record)'] : [])
		]);
	const tries = triesOf(u);
	if (str(u.tries.at(-1)?.state.disposition) !== 'ACCEPTED')
		return cell('3', row, 'broke', ['REG-F-511'], [
			`the executor's last try gave no answer: ${tries.join(', ') || 'no try recorded, so the step was refused before the model was called'}`,
			'the unit stopped there, and a unit that stops can never be run again (REG-F-511)'
		]);
	const upstream = u.lane?.upstreamNotAssured === true ? ['its upstream phase was not assured (the lane’s record)'] : [];
	const lastArtifact = u.artifacts.at(-1);
	const floor = lastArtifact === undefined ? [] : floorOf(ix, lastArtifact.id);
	const reviewPassed = floor.find((f) => f.policyId === REASONING_REVIEW)?.state === 'SATISFIED';
	const deterministic = floor.filter((f) => f.policyId !== REASONING_REVIEW && f.state !== 'SATISFIED');
	if (reviewPassed && deterministic.length > 0)
		return cell('3', row, 'broke', ['REG-F-515'], [
			`the last try's review passed and ${deterministic.map((d) => d.policyId + ' reads ' + d.state).join(', ')}: ` +
				'a deterministic finding is never sent back, and the loop stopped',
			...upstream
		]);
	return cell('3', row, 'as intended', [], [
		`${plural(u.tries.length, 'try', 'tries')}: ${tries.join(', ')}`,
		// ⭐ E3 — half A's prompts are §3.2's, which name the product; half B's are the agent's, and the checks say whether.
		u.type === undefined
			? "the prompt is the agent's: whether it names the product is the candidate checks' record (namesProduct; REG-F-510)"
			: 'the prompt names the product, as §3.3 records (REG-F-510)',
		...upstream
	]);
}

/** The register ids `idsOfUnconcluded` reads off a review's ending alone, before the counts of its calls, in that order. */
const ENDING_IDS_BEFORE_THE_COUNTS: ReadonlyMap<PairingLabel, readonly string[]> = new Map<PairingLabel, readonly string[]>([
	['criterion-left-without-row', ['REG-F-566']],
	['no-response', ['REG-F-499']]
]);

/** The register ids a review that did not conclude with an answer bears on, by why it did not. */
function idsOfUnconcluded(r: PairingRow): string[] {
	const ids: string[] = [];
	// ⭐ P7-6 B2 — a review that concluded on a reply answering no criterion is `REG-F-552`'s, whatever its repair came to.
	if (r.label === 'no-criterion-answered') ids.push('REG-F-552');
	// ⭐ Package L — D13 — and one that concluded on a reply leaving a declared criterion without a row is `REG-F-566`'s; one
	// that concluded on no response, `REG-F-499`'s (`ENDING_IDS_BEFORE_THE_COUNTS`).
	ids.push(...(ENDING_IDS_BEFORE_THE_COUNTS.get(r.label) ?? []));
	// ⭐⭐ Package X-2 — D36 (`REG-D-141` (2); THE LEAD'S RULING OF 2026-10-31: the report reads a review by how it ENDED, and cites
	// every kind of failure among its calls) — a review that ended on a retry thrown SHORT of the bound, after a call thrown at or
	// past it, reads no-response and cites `REG-F-499` — and `REG-F-590` too, for a call of it timed out.
	// ⛔ MOVED 2026-10-31 (the X-2 fix; the independent check of X-2, problem 1) — ~~`if (r.label === 'no-response' &&
	// (r.thrown?.atTheBound ?? 0) > 0)`~~: keyed on the no-response ending alone, so a review that timed out, was run once more and
	// then ended any OTHER way — its retry cut at the output limit, answered by a substitute, unreadable after its repair,
	// answering no criterion or leaving one without a row, or its record ending on a call that concludes nothing — cited that
	// ending's finding alone. Now every ending but `timed-out`, which cites `REG-F-590` as its own (below), cites it wherever a
	// call of the review timed out (`TimedOutCalls`); a no-response review reads as it did.
	// MOVED 2026-10-31 (the lead's S2 ruling; D36) — ~~a cut before a timeout (`REG-F-563`) is the lead's to rule~~:
	// every ending without an answer cites a recorded cut too, counted across the paired review below. The separate question
	// of a short throw before a cut or a refusal (`REG-F-499`) remains as it was.
	if (r.label !== 'timed-out' && (r.timedOut?.calls ?? 0) > 0) ids.push('REG-F-590');
	if (r.label !== 'output-limit' && (r.outputLimitCalls ?? 0) > 0) ids.push('REG-F-563');
	// ⭐⭐ Package X — D34 (`REG-F-590`; design §10.5) — a review that ended on a call thrown at or past its tool's bound is
	// `REG-F-590`'s, the timeout's own finding: never `REG-F-499`, the finding for a failure short of the bound — save where
	// another of its calls threw short of it (the call its retry repeated), which keeps `REG-F-499` beside it. ~~⚠ Under today's
	// rule a call thrown at the bound is not run again, so no review ends short of the bound after one; X-2 (design D36) owes
	// that shape its reading.~~ ⛔ MOVED 2026-10-31 (X-2): X-2 runs a timeout once more, and gives that shape its reading (above).
	if (r.label === 'timed-out') ids.push('REG-F-590', ...((r.thrown?.short ?? 0) > 0 ? ['REG-F-499'] : []));
	// ⭐ P5 package C (F1; `REG-D-118` (4)) — a review that ended on a reply the tool cut at the model's output-token limit is
	// `REG-F-563`'s, the entry that records the cap: never a break no register entry names.
	if (r.label === 'output-limit') ids.push('REG-F-563');
	if (r.refusal === 'failed-repair') ids.push('REG-F-489', 'REG-F-428', 'REG-F-479');
	if (r.label === 'no-answer-recorded') ids.push('REG-F-525');
	// ⭐⭐ Package L5 — D57 — a review not sent bears on the entries its validator's own statement names: a D52 bound's refusal
	// names `REG-D-146`. One that names none cites none: a break no register entry names yet.
	if (r.label === 'not-sent') ids.push(...new Set(r.detail.match(/REG-[A-Z]-\d+/g) ?? []));
	if (r.label === 'not-pairable') ids.push('REG-F-433');
	if (r.subjectKind === 'command') ids.push('REG-F-520');
	return ids;
}

/** Who decides a stage-4 cell whose capture listing is missing (K5). */
export const K5_OWED = "a person, from the run folder's own capture folders (K5; design D6, D7)";

/** K5, for stage 4: the id a unit's dropped runs bear on — or, ⛔ when they cannot be counted, the cell owed, never none. */
function runsDropped(v: UnitView): { readonly ids: string[]; readonly owed: string[]; readonly basis: string[] } {
	const { unrecorded } = v.runs;
	if (unrecorded === null)
		return v.unit.tries.length === 0
			? { ids: [], owed: [], basis: [] }
			: { ids: [], owed: [K5_OWED], basis: [`whether a captured run became no evidence is unknown: ${v.runs.unknownBecause}`] };
	if (unrecorded === 0) return { ids: [], owed: [], basis: [] };
	const runs = plural(unrecorded, 'captured run', 'captured runs');
	// ⭐ P5 package B (F5) — the cause the archive's K5 check left possible; ⛔ and where it records none, the cell is owed.
	if (v.runs.cause === null)
		return { ids: [], owed: [K5_OWED], basis: [`${runs} became no evidence, and why is not recorded: ${v.runs.causeNotRecorded}`] };
	return { ids: [...v.runs.causeIds], owed: [], basis: [`${runs} became no evidence: ${v.runs.cause}`] };
}

/** K9 (`REG-F-519`): each answered try whose account reached a review as not declared — its basis, one line a try. */
function undeclaredAccounts(u: Unit, ix: Index): string[] {
	const answered = answeredTries(u);
	// ⭐⭐ `JAN-EXEC` Phase 7, package N's check, finding 1 (design D9) — EACH TRY'S ACCOUNT REACHED ITS OWN COMMANDS' REVIEWS: the
	// join runs in each try now (`accountOfCommand`). ⛔ Only the last answered try's account was said to reach a command's
	// review. ⚠ Evidence naming no try was joined after the loop, before package N, and handed the last try's account, as before.
	const handedTo = (t: StoredObject, last: boolean): number =>
		u.evidence.filter((e) => (tryOfCommand(e) === undefined ? last : accountOfCommand(ix, u, e) === t)).length;
	return answered.flatMap((t, i) => {
		const parse = parseClass(t.state.parseOutcome);
		if (parse === 'PARSED') return [];
		const handed = handedTo(t, i === answered.length - 1);
		let commands = '';
		if (handed > 0)
			commands =
				handed === u.evidence.length ? ' and every command’s review' : ` and the review of the ${plural(handed, 'command', 'commands')} it ran`;
		return [`try ${u.tries.indexOf(t) + 1}'s answer did not parse (${parse}): its account reached its work product's review${commands} as not declared`];
	});
}

/** What stages 4 and 5a say of a step whose completion records a person's Decision that the report does not credit; undefined for any other unit. */
const uncreditedDecision = (v: UnitView): string | undefined =>
	v.decisionOutputs.length === 0 || v.performedPersonDecision !== undefined ? undefined
		: 'its output is recorded as a person’s Decision, which no model review covers, and ' + v.notCredited;

/**
 * Stage 4 — every command becomes evidence, and every piece of evidence is reviewed.
 *   · K5: captured runs no evidence names broke it, by `unrecordedCause` — ⛔ and runs that cannot be counted leave it
 *     OPEN, never read as none; ⭐ P5 package B (F5) — and so do runs whose cause the archive does not record;
 *   · K9: ⛔ an account is judged where it was HANDED — each answered try's to its work product's review, the last one's
 *     to every command's — and a try that got no answer reached no review, so its parse says nothing here;
 *   · a command or a work product with no review broke it, and so did a review not answered; one answered against the work is the
 *     adjudication's (P7-4f).
 */
function stageFour(v: UnitView, ix: Index): MatrixCell {
	const u = v.unit;
	const row = u.slug;
	const workProducts = u.artifacts.filter((artifact) => !v.decisionOutputs.includes(artifact.id));
	const reviews = v.reviews.filter((review) => !v.decisionOutputs.includes(review.subjectId ?? ''));
	if (v.timedOut !== null) return cell('4', row, 'not reached', [], [midUnit(v.timedOut)]);
	if (u.plan === null) return cell('4', row, 'not reached', [], ['the phase never ran']);
	const dropped = runsDropped(v);
	const ids: string[] = [...dropped.ids];
	const owed: string[] = [...dropped.owed];
	const basis: string[] = [`${plural(u.evidence.length, 'command', 'commands')} became evidence`, ...dropped.basis];
	const undeclared = undeclaredAccounts(u, ix);
	if (undeclared.length > 0) ids.push('REG-F-519');
	basis.push(...undeclared);
	const uncredited = uncreditedDecision(v);
	if (uncredited !== undefined) basis.push(uncredited);
	else if (workProducts.length === 0)
		basis.push(v.performedPersonDecision === undefined ? 'no work product was recorded, so nothing was reviewed' :
			'its output is the sponsor’s Decision record, which no model review covers');
	const unreviewed = (subjects: readonly StoredObject[]) =>
		subjects.filter((subject) => floorOf(ix, subject.id).find((f) => f.policyId === REASONING_REVIEW)?.state === 'MISSING').length;
	const commands = unreviewed(u.evidence);
	if (commands > 0) basis.push(`${plural(commands, 'command has', 'commands have')} no review`);
	// ⛔ `REG-F-757` (package L17c-7) — a work product nobody reviewed, and a person's Decision the report does not credit, read `as intended`, on
	// "0 reviews, each answered SATISFIED".
	const products = unreviewed(workProducts);
	if (products > 0) basis.push(`${plural(products, 'work product has', 'work products have')} no review`);
	const failed = reviews.filter((r) => r.label !== 'answered');
	for (const r of failed) {
		basis.push(`the review of ${r.subjectKind} ${r.subjectId} is ${r.label}${inParens(r.refusal)}`);
		ids.push(...idsOfUnconcluded(r));
	}
	if (ids.length > 0 || commands > 0 || products > 0 || failed.length > 0 || uncredited !== undefined) return cell('4', row, 'broke', ids, basis);
	if (workProducts.length === 0 && owed.length === 0) return cell('4', row, 'not reached', [], basis);
	const against = reviews.filter((r) => r.assessmentState !== 'SATISFIED');
	if (against.length > 0) {
		basis.push(
			...against.map((r) => `the reviewer concluded ${r.assessmentState} on ${r.subjectKind} ${r.subjectId}`),
			'whether the reviewer was right is a person’s classification; a refused command review refuses the step (REG-F-520)'
		);
		owed.push('P7-4f, the adjudication table');
	}
	if (owed.length > 0) return cell('4', row, null, [], basis, { owedTo: owed.join('; ') });
	return cell('4', row, 'as intended', [], [...basis, `${plural(reviews.length, 'review', 'reviews')}, each answered SATISFIED`]);
}

/**
 * ⭐⭐ P5 package B (F4) — THE SUBJECTS OF THE FLOOR OF A STEP THAT COMPLETED: what its completion names (`ExecutionStepSucceeded`
 * on the unit's last plan: its output work products and the commands it proposed as evidence), and every command its own
 * attempts ran, which a completion by hand names none of. ⛔ Every command of the unit was read, so a superseded plan's
 * refused reviews were read beside the step its re-run completed: P5's design 5a broke over plan A's two. ⚠ Undefined when
 * the record holds no completion of that plan: every command of the unit is read then, as before.
 * ⭐ P5 package B's check (finding 4) — and, where the completion names no work product (the page's `completeStep` names
 * none unless the person chose one), the work products its own attempts made (`producingExecutionAttemptId`), as its own
 * attempts' commands are read. ⛔ Only what the completion named was read, so a completion by hand naming no output hid
 * its step's own refused work product.
 */
function completedSubjects(ix: Index, u: Unit): StoredObject[] | undefined {
	const plan = u.plan;
	if (plan === null) return undefined;
	const done = ix.eventsOfType('ExecutionStepSucceeded').filter((e) => e.aggregateId === plan.id).at(-1);
	if (done === undefined) return undefined;
	const steps = plan.state.steps;
	const stepId = str(rec(Array.isArray(steps) ? steps[0] : undefined).id);
	const named = strs(done.payload.outputArtifactIds);
	// ⭐⭐ `JAN-EXEC` Phase 7, package N's check, finding 1 (design D9) — THE TRY THE COMPLETION ADMITTED, per attempt: the try of
	// each work product it names. Each try's runs are joined in the try now, and every try shares its attempt, so the attempt
	// holds every try's command evidence; the completion names the admitted try's alone, and an earlier try's — its assessments
	// kept on the record (DOC-001's durable findings) — is no floor subject of the step it completed. ⛔ Read whole, try 1's
	// refused command broke a step try 2 completed: the very case D9 exists for. ⚠ Evidence naming no try was joined after the
	// loop, before package N, and stays the attempt's whole set.
	const admitted = new Map<string, number>();
	for (const id of named) {
		const made = tryOfWorkProduct(ix, ix.byId.get(id));
		if (made !== undefined) admitted.set(made.attempt, made.try);
	}
	const attempted = u.evidence.filter((e) => {
		if (stepId === '' || !str(rec(e.state.contentReference).producingExecutionAttemptId).startsWith(`${stepId}#`)) return false;
		const ran = tryOfCommand(e);
		return ran === undefined || !admitted.has(ran.attempt) || admitted.get(ran.attempt) === ran.try;
	});
	const made =
		named.length > 0
			? []
			: u.artifacts.filter((a) => stepId !== '' && str(a.state.producingExecutionAttemptId).startsWith(`${stepId}#`));
	const ids = [...named, ...made.map((a) => a.id), ...strs(done.payload.proposedEvidenceIds), ...attempted.map((e) => e.id)];
	return [...new Set(ids)].flatMap((id) => {
		const subject = ix.byId.get(id);
		return subject === undefined ? [] : [subject];
	});
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package N's check, finding 1 (design D9) — A TRY, AS THE RECORD NAMES IT: an attempt (RD6, `<stepId>#<n>`)
 * and the try of it. Each try records its own work product (RD6), so a work product's try is its place among its attempt's
 * work products, in record order — as `stoppedUnitOf` reads it — and each command evidence names its try (`producingTry`).
 * ⚠ Undefined for a work product naming no attempt, and for evidence naming no try (joined after the loop, before package N).
 */
interface RecordedTry {
	readonly attempt: string;
	readonly try: number;
}
function tryOfWorkProduct(ix: Index, artifact: StoredObject | undefined): RecordedTry | undefined {
	if (artifact?.objectType !== 'ARTIFACT') return undefined;
	const attempt = str(artifact.state.producingExecutionAttemptId);
	if (attempt === '') return undefined;
	const place = ix
		.ofType('ARTIFACT')
		.filter((a) => str(a.state.producingExecutionAttemptId) === attempt)
		.findIndex((a) => a.id === artifact.id);
	return place < 0 ? undefined : { attempt, try: place + 1 };
}
function tryOfCommand(evidence: StoredObject): RecordedTry | undefined {
	const ref = rec(evidence.state.contentReference);
	const attempt = str(ref.producingExecutionAttemptId);
	const n = ref.producingTry;
	return attempt === '' || typeof n !== 'number' ? undefined : { attempt, try: n };
}
/**
 * ⭐ Package N's check, finding 1 — THE TRY WHOSE ACCOUNT A COMMAND'S REVIEW WAS HANDED: the try's exchange, the one that names
 * the bytes of the work product the command's try made (`workProductDerivation`, as a work product's own row finds its
 * account). ⚠ Undefined for evidence naming no try: before package N every command's review was handed the last try's
 * account, and the caller keeps that rule for it.
 */
function accountOfCommand(ix: Index, u: Unit, evidence: StoredObject): StoredObject | undefined {
	const ran = tryOfCommand(evidence);
	if (ran === undefined) return undefined;
	const made = u.artifacts.find((a) => {
		const t = tryOfWorkProduct(ix, a);
		return t?.attempt === ran.attempt && t.try === ran.try;
	});
	const key = made === undefined ? '' : str(made.state.storageKey);
	return key === '' ? undefined : u.tries.find((t) => str(rec(t.state.workProductDerivation).storageKey) === key);
}

/** Why stage 5a reads a SUCCEEDED step not reached: its completion names nothing, and nothing is recorded as its attempts'. */
const NO_FLOOR_SUBJECT =
	'the step SUCCEEDED by a completion that names no work product and no command, and the record holds none that its own ' +
	'attempts made: there is no floor of it to read';

/** Stage 5a — a phase completes only when its three checks pass, for the work product and for each command. */
function stageFiveA(v: UnitView, ix: Index): MatrixCell {
	const u = v.unit;
	const row = u.slug;
	const lastArtifact = u.artifacts.at(-1);
	if (v.timedOut !== null) return cell('5a', row, 'not reached', [], [midUnit(v.timedOut)]);
	const uncredited = uncreditedDecision(v);
	if (uncredited !== undefined) return cell('5a', row, 'broke', [], ['the step SUCCEEDED, and ' + uncredited]);
	if (u.plan === null || lastArtifact === undefined) return cell('5a', row, 'not reached', [], ['no work product reached the floor']);
	const recordedSubjects = (v.stepState === 'SUCCEEDED' ? completedSubjects(ix, u) : undefined) ?? [lastArtifact, ...u.evidence];
	const subjects = recordedSubjects.filter((subject) => !v.decisionOutputs.includes(subject.id));
	// A qualified person's Decision reference contributes no model-floor subject. All other results keep their floor checks.
	if (subjects.length === 0) return cell('5a', row, 'not reached', [],
		[v.performedPersonDecision === undefined ? NO_FLOOR_SUBJECT : 'the HUMAN judgment named no result subject to the model floor']);
	const unsatisfied = subjects.flatMap((s) =>
		floorOf(ix, s.id)
			.filter((f) => f.state !== 'SATISFIED')
			.map((f) => `${s.objectType === 'ARTIFACT' ? 'work product' : 'command'} ${s.id}: ${f.policyId} ${f.state}`)
	);
	if (v.stepState === 'SUCCEEDED' && unsatisfied.length > 0)
		return cell('5a', row, 'broke', [], ['the step SUCCEEDED with its floor not satisfied', ...unsatisfied]);
	let why = `the step SUCCEEDED and all ${subjects.length * FLOOR_POLICIES.length} floor assessments are SATISFIED`;
	if (v.stepState !== 'SUCCEEDED')
		why = unsatisfied.length > 0 ? 'the step did not complete, and the floor refused it' : 'the step did not complete, for a reason other than its floor';
	return cell('5a', row, 'as intended', [], [why, ...unsatisfied]);
}

/**
 * Stage 5b — ~~the declared policies, signed off with no criterion checked~~ ⭐⭐ E2 (`REG-F-523`; `REG-D-110` (3); design B8):
 * the declared policies JUDGED, read from what each verdict recorded — AS INTENDED when every one of the unit's declared
 * verdicts has every criterion of its policy answered and is the verdict those answers give (`DeclaredVerdict.value`).
 *   · ⛔ a criterion left unanswered breaks it (`REG-F-489`'s shape: a review that did not answer every criterion);
 *   · ⛔ a verdict the answers do not give breaks it, and no register entry names that;
 *   · ⚠ a verdict the pre-E2 sign-off recorded is still vacuous by construction (`REG-F-523`, `REG-D-102` (6)).
 * ⭑ A verdict against the work is AS INTENDED here when its answers give it: 5b asks whether the policies judged, and
 * stage 7 whether the unit then completed.
 */
function stageFiveB(v: UnitView): MatrixCell {
	if (v.declared.length === 0) return cell('5b', v.unit.slug, 'not reached', [], ['no declared verdict was signed off']);
	const vacuous = v.declared.filter((d) => d.value === 'vacuous by construction');
	if (vacuous.length > 0)
		return cell('5b', v.unit.slug, 'vacuous by construction', ['REG-F-523', 'REG-F-406'], [
			`${plural(vacuous.length, 'declared verdict', 'declared verdicts')} signed off before E2, each computed from the policy's required evidence alone (REG-D-102 (6))`,
			...historyOf(v)
		]);
	const broke = v.declared.filter((d) => d.value === 'broke');
	if (broke.length > 0)
		return cell(
			'5b',
			v.unit.slug,
			'broke',
			broke.flatMap((d) => d.registerIds),
			[...broke.flatMap((d) => d.basis), ...historyOf(v)],
			{ unregistered: broke.some((d) => d.registerIds.length === 0) }
		);
	return cell('5b', v.unit.slug, 'as intended', [], [
		`${plural(v.declared.length, 'declared verdict', 'declared verdicts')}, each with every criterion of its policy answered and its verdict the one its answers give (REG-D-110 (3))`,
		`verdicts: ${v.declared.map((d) => `${d.policyId} ${d.state}`).join('; ')}`,
		...historyOf(v)
	]);
}

/**
 * ⭐ E12's polish (fix2's F9; the lead's delegated decision of 2026-10-15, to be registered) — the unit's superseded declared
 * verdicts, LISTED AS HISTORY beside the verdicts that speak, as P7-6R's re-runs are listed beside the Decision that made each:
 * 5b reads the latest per (unit, policy) alone (`supersessions`).
 */
const historyOf = (v: UnitView): string[] =>
	v.superseded.length === 0
		? []
		: [
				`listed as history: ${v.superseded
					.map((d) => `${d.policyId} ${d.state} (${d.assessmentId}, ${d.value}), superseded by ${String(d.supersededBy)}`)
					.join('; ')}`
			];

/** Stage 6 — the product: our checks (P7-4), never this report. */
function stageSix(v: UnitView): MatrixCell {
	if (v.unit.plan === null) return cell('6', v.unit.slug, 'not reached', [], ['the phase never ran']);
	return cell('6', v.unit.slug, null, [], ["the product's checks run on the archived workspace, outside the record"], {
		owedTo: 'P7-4a, P7-4b and P7-4c'
	});
}

/**
 * Stage 8 — a person can read what each model was asked and answered, and what each reviewer said. ⛔ Read as the stage
 * asks it (`exchangeReading`): an exchange that retained nothing of what it was asked or answered cannot be read, however
 * lawfully it says so, and a phase in which no model was asked anything could not have failed here.
 */
function stageEight(v: UnitView): MatrixCell {
	const row = v.unit.slug;
	if (v.timedOut !== null) return cell('8', row, 'not reached', [], [midUnit(v.timedOut)]);
	if (v.unit.plan === null) return cell('8', row, 'not reached', [], ['the phase never ran']);
	const { total, broken, unretained } = v.exchanges;
	if (total === 0) return cell('8', row, 'not reached', [], ['no model was asked anything for this phase']);
	const ids: string[] = [];
	const basis = [
		`${total - broken - unretained} of ${total} exchange(s) can be read: what each model was asked and what it answered, ` +
			'each holding what its record claims',
		// ⭐ E2 (`REG-F-514`) — ~~"and every declared verdict names the operator as producer"~~: the sign-off records the
		// unit's executor now, so the standing names REG-F-514 only for a verdict that still records the operator.
		'standing: the bytes are readable only from the content store (REG-F-528)' +
			(v.declared.some((d) => d.producer === OPERATOR_ACTOR_ID)
				? ', and a declared verdict names the operator as producer (REG-F-514)'
				: '')
	];
	if (broken > 0)
		basis.push(
			v.contentStore
				? `${plural(broken, 'exchange does', 'exchanges do')} not hold what its record claims`
				: 'the content store is not in the archive, so no stored content can be read'
		);
	if (unretained > 0)
		basis.push(
			`${plural(unretained, 'exchange retained', 'exchanges retained')} no bytes of what was asked or what was answered ` +
				'(PENDING_CONTENT_PLANE): a disclosed absence, and a person still cannot read it'
		);
	const orphans = v.reviews.filter((r) => r.label === 'no-answer-recorded').length;
	const ambiguous = v.reviews.filter((r) => r.label === 'not-pairable').length;
	if (orphans > 0) {
		ids.push('REG-F-525');
		basis.push(`${plural(orphans, 'review has', 'reviews have')} no answer recorded`);
	}
	if (ambiguous > 0) {
		ids.push('REG-F-433');
		basis.push(`${plural(ambiguous, 'review is', 'reviews are')} not pairable`);
	}
	return cell('8', row, ids.length > 0 || broken > 0 || unretained > 0 ? 'broke' : 'as intended', ids, basis);
}

function phaseCells(v: UnitView, ix: Index): MatrixCell[] {
	return [
		stageThree(v, ix),
		stageFour(v, ix),
		stageFiveA(v, ix),
		stageFiveB(v),
		stageSix(v),
		completion(v, v.unit.slug),
		stageEight(v)
	];
}

/**
 * ⭐ E3 (C5) — WHAT A "YES" FROM HALF B CARRIES AT STAGE 1, measured as they are and disclosed (design §4: *"Measured as
 * they are, and disclosed"*).
 */
export const HALF_B_CAVEATS = [
	// ⛔ RESTATED 2026-11-11 (`JAN-EXEC` Phase 7, package L7 — design D62; `REG-F-503`'s marker of 2026-10-25): ~~'REG-F-503: the
	// authoring floor’s reviewer is not shown the PWA’s declared policies, its prompts’ text or output contracts, its child
	// cardinalities or its types’ purposes, so its SATISFIED says nothing of them; the fix needs a new graph case set and its
	// conferral.'~~ — stale since the review in parts, which shows each type whole (`PWA_TYPE_SUBJECT`,
	// `apps/rph-demo/src/lib/server/assurance/reasoning-review-validator.ts`); it misled the lead's first draft of REG-F-623.
	'REG-F-503: the authoring floor’s reviewer is shown each type whole, its prompt’s text and output contract among the ' +
		'fields its author declared, judged against the request the PWA was authored from.',
	'REG-F-504: a person’s acceptance of the candidate leaves no record in the store: the accepted hash here is the lane’s ' +
		'own record of the action’s answer, and nothing names who accepted.',
	'REG-F-516: conditional children are never instantiated: a C1 or C+ child the agent declared is offered to no one.'
] as const;

/**
 * ⭐⭐ E3 (C5) — STAGE 1 OF A HALF-B RUN, MEASURED: the agent authored the PWA, a person's acceptance was pressed, and it was
 * published — so the stage the design reads as *"the PWA is PUBLISHED, and its authoring is assured"* (§2) can fail here.
 * AS INTENDED only when all four hold: the authoring floor's three policies SATISFIED on the PWA, as the store holds them
 * after the commit replayed them; its reasoning review naming its reviewer; an accepted hash, the candidate's own; and the
 * PWA PUBLISHED. ⛔ A break here is the run's to register (`unregistered` until P7-5 names it): a candidate the floor did
 * not assure is a result, not a fault of the lane. ⚠ The caveats (`HALF_B_CAVEATS`) are stated beside it, never folded
 * into its value.
 */
function stageOneHalfB(ix: Index, lane: LaneRows): MatrixCell {
	const authoring = authoringOf(lane);
	const pwaId = str(authoring.pwaId);
	const pwa = pwaId === '' ? undefined : ix.byId.get(pwaId);
	const candidate = rec(authoring.candidate);
	if (pwa === undefined)
		return cell('1', WHOLE_RUN, 'not reached', [], [
			`no PWA the lane authored into is in the store (lane/run.json names ${pwaId === '' ? 'none' : pwaId})`
		]);
	// ⭐ `REG-D-112` (E3's review, finding 7) — A REQUEST NEVER SENT AUTHORED NOTHING: the dry rehearsal stops before Send
	// (C6), and so does a paid run the limit refuses there. Its draft is no candidate the floor failed: NOT REACHED.
	if (authoring.sent !== true)
		return cell('1', WHOLE_RUN, 'not reached', [], [
			`the request was never sent — the run ended ${str(rec(rec(lane.run).end).reason) || 'with no end recorded'} ` +
				'before Send — so no candidate was authored for the floor to judge'
		]);
	const floor = authoringFloorOf(ix, pwaId);
	const reviewer = floor.find((f) => f.policyId === REASONING_REVIEW)?.evaluator ?? null;
	// ⭐ The check of 241158f4, finding 1 — ONE READING OF THE ACCEPTANCE (`acceptedHashIn`) for every line and fault below;
	// and a refused one is said in the server's own words, as the lane kept them (`DesignerActRecord.refusal`).
	const accepted = acceptedHashIn(authoring);
	const refusal = str(rec(authoring.accept).refusal);
	const staged = str(candidate.candidateHash) || null;
	const status = str(pwa.state.publicationStatus) || 'unpublished';
	// ⭐ C3 — THE AUTHOR, AS THE LANE READ IT OFF THE PAGE: the store records none (the floor's assessments name no producer).
	const author = rec(authoring.authorModel);
	const resolved = str(author.resolved) || null;
	const configured = str(author.configured) || null;
	// ⭐ `REG-D-112` (E3's re-review, finding 2) — THE LANE ASKS THE TURN'S STREAM ONLY ONCE ITS CANDIDATE HAS SETTLED
	// (`recordTheFloor`): a turn that never settled — no candidate staged, or the allowance outlasted — was never asked.
	const settled = TURN_SETTLED.has(str(candidate.status));
	const authorRead = settled
		? `the author, as the page's turn named it: ${resolved ?? 'none recorded'}`
		: 'the author: not asked — the turn never settled, so the lane never read its stream';
	const faults = [
		...floor.filter((f) => f.state !== 'SATISFIED').map((f) => `the authoring floor's ${f.policyId} reads ${f.state}`),
		...(reviewer === null ? ['the floor’s reasoning review names no reviewer'] : []),
		...(accepted === null ? [noAcceptanceFault(authoring)] : []),
		...(refusal === '' ? [] : [`the acceptance was refused: ${refusal}`]),
		...(accepted !== null && staged !== null && accepted !== staged
			? [`the hash accepted, ${accepted}, is not the staged candidate's, ${staged}`]
			: []),
		...(status === 'PUBLISHED' ? [] : [`the PWA is ${status}`])
	];
	const authorFaults = authorShortfalls(configured, resolved, settled);
	const value: CellValue = faults.length + authorFaults.faults.length === 0 ? 'as intended' : 'broke';
	return cell(
		'1',
		WHOLE_RUN,
		value,
		authorFaults.registerIds,
		[
			authorshipLine(pwa, status, accepted, authoring, lane),
			`the authoring floor: ${floor.map(policyAndState).join(', ')}`,
			`the reviewer: ${reviewer ?? 'none recorded'}; ${authorRead} (configured: ${configured ?? 'unset'})`,
			`the accepted hash: ${accepted ?? noHashAccepted(unansweredAcceptance(authoring))}; ` +
				`the candidate as the lane last read it: ${str(candidate.status) || 'none'}`,
			// ⭐ The review in parts, B6 — and the Reasoning Review above, by type: the round's complete part set.
			`the authoring floor's reasoning review, by type: ${partsLineOf(floor)}`,
			...faults,
			...authorFaults.faults,
			...HALF_B_CAVEATS.slice(0, 2).map((c) => `caveat ${c}`)
		],
		// ⚠ A floor, hash or publication fault is the run's to register (P7-5); an author's fault names its entry — save a
		// producer the lane could not read, which names none, and so is unregistered too (`cell`).
		{ unregistered: faults.length > 0 }
	);
}

/**
 * ⭐ The review in parts, B6 (`REG-D-125`; roadmap 9a.7, "Run records") — THE AUTHORING FLOOR AS THE STORE HOLDS IT: one round
 * and its complete part set (`floorDispositions`), over the PWA's types, each assessment's floor-run token its correlation
 * (`correlationOf`). Stage 1 and the authoring summary read it alike. ⛔ Both read each policy's latest assessment of the
 * PWA, so the Reasoning Review was one PWA-subject review, which a round in parts never records.
 * ⛔ The PWA's LIVE types, as `resolveHalfBUnits` reads them and as the lane reads the candidate's (the introspection's
 * `listPwuTypes`) — package C's check, the MATERIAL finding: a type the agent's broker removed stays in the store after the
 * commit, its status REMOVED (`RemovePwuType`), and read as a part it was an unreviewed one — MISSING — so stage 1 broke on
 * a SATISFIED floor.
 */
function authoringFloorOf(ix: Index, pwaId: string): FloorDisposition[] {
	return floorDispositions(
		ix.ofType('ASSURANCE_ASSESSMENT'),
		pwaId,
		ix.ofType('PWU_TYPE').filter((t) => str(t.state.pwaId) === pwaId && str(t.state.status) !== 'REMOVED'),
		(id) => ix.correlationOf.get(id)
	);
}

/** ⭐ B6 — the Reasoning Review's parts as one line: each type and its review in the round, in the order the store holds them. */
function partsLineOf(floor: readonly FloorDisposition[]): string {
	const parts = floor.find((f) => f.policyId === REASONING_REVIEW)?.parts ?? [];
	return parts.length === 0 ? 'no type' : parts.map((p) => `${p.typeName} ${p.state}`).join(', ');
}

/**
 * ⭐ The lead's delegated decision of 2026-10-15, to be registered (E3's polish), HELD BY EVERY READER (the check of
 * 241158f4, finding 1) — THE HASH OF THE CANDIDATE ACCEPTED: an acceptance that answered success and named its hash; else
 * null. One reading for stage 1's lines and faults, and for the authoring summary that report.json and report.md print.
 * ⛔ ~~Any hash recorded~~: a record the lane wrote before that check can hold a hash beside a refused acceptance, read
 * out of the refusal's words (`acceptedHashOf`), and only stage 1's first line took it as no acceptance — its fourth line,
 * its faults and the summary printed it as accepted.
 */
function acceptedHashIn(authoring: Record<string, unknown>): string | null {
	const accept = rec(authoring.accept);
	const hash = str(accept.acceptedHash);
	return hash !== '' && str(accept.envelopeType) === 'success' ? hash : null;
}

/**
 * ⭐ R3-B F5 (the lead's round-3 item 5) — HOW AN ACCEPTANCE THAT GOT NO ANSWER
 * WENT UNANSWERED, as the lane kept it (`DesignerActRecord`): no answer within its bound, or its request failed in transit,
 * in the words the lane's `refusalOf` gives each; null for an acceptance answered, and for none pressed.
 */
function unansweredAcceptance(authoring: Record<string, unknown>): string | null {
	const accept = rec(authoring.accept);
	const ms = int(accept.timedOutAfterMs);
	if (ms !== null) return `no answer within ${ms} ms`;
	const failure = str(accept.requestFailure);
	return failure === '' ? null : `no answer: the request failed in transit (${failure})`;
}

/**
 * ⭐ R3-B F5 — stage 1's fault when no hash was accepted. ⛔ An acceptance that got NO ANSWER read "no one accepted a
 * candidate": the server may still have accepted it, and the lane never heard. It reads as no answer.
 */
function noAcceptanceFault(authoring: Record<string, unknown>): string {
	const noAnswer = unansweredAcceptance(authoring);
	return noAnswer === null
		? 'the lane recorded no accepted hash: no one accepted a candidate'
		: `the acceptance got ${noAnswer}: the server may still have accepted it, and the lane recorded no hash`;
}

/**
 * ⭐ R3-B F5 — the accepted hash when none was accepted: "none", or, for an acceptance that got NO ANSWER
 * (`unansweredAcceptance`), none RECORDED and why. ⛔ A bare "none" said no hash was accepted, of a press whose answer never
 * came.
 */
function noHashAccepted(unanswered: string | null): string {
	return unanswered === null ? 'none' : `none recorded — the acceptance got ${unanswered}`;
}

/** ⭐ R3-B F5 — report.md's accepted hash when none was accepted: stage 1's reading, and that the server may have one. */
const acceptedNone = (unanswered: string | null): string =>
	unanswered === null ? 'none' : `${noHashAccepted(unanswered)}, and the server may still have accepted it`;

/**
 * ⭐ The lead's delegated decision of 2026-10-15, to be registered (E3's polish; the confirm of 60c8a828) — STAGE 1'S
 * FIRST LINE: THE AGENT AUTHORED THE PWA ONLY WHEN A CANDIDATE OF ITS WAS ACCEPTED, the acceptance answered success and
 * named its hash. ⛔ ~~Said whatever the authoring came to~~: a turn the server refused before it began read "authored
 * by the agent", in the cell that says the turn never settled. Otherwise the PWA is still the lane's draft, and the line
 * says what the authoring came to: its candidate as the lane last read it, and the run's end. ⚠ A hash alone is no
 * acceptance: `accepted` is stage 1's one reading of it (`acceptedHashIn`).
 * ⭐ R3-B F5 (the lead's round-3 item 5) — AN ACCEPTANCE THAT GOT NO ANSWER
 * (`unansweredAcceptance`) READS AS NO ANSWER, which the server may still have accepted. ⛔ It read "still the draft the lane
 * created: no candidate of the agent’s was accepted into it" — of a press whose answer never came.
 */
function authorshipLine(
	pwa: StoredObject,
	status: string,
	accepted: string | null,
	authoring: Record<string, unknown>,
	lane: LaneRows
): string {
	const named = `the PWA "${str(pwa.state.name)}" is ${status}`;
	if (accepted !== null) return `${named}, authored by the agent from the request (design §4 C1)`;
	const turn = str(rec(authoring.candidate).status);
	const came = turn === '' ? 'no staged candidate' : `a candidate ${turn}`;
	const end = str(rec(rec(lane.run).end).reason) || 'with no end recorded';
	const noAnswer = unansweredAcceptance(authoring);
	const accepting =
		noAnswer === null
			? ', still the draft the lane created: no candidate of the agent’s was accepted into it'
			: `: its acceptance of a candidate got ${noAnswer}, and the server may still have accepted it`;
	return `${named}${accepting} — the authoring came to ${came}, and the run ended ${end}`;
}

/**
 * ⭐⭐ `REG-D-112` (E3's review, finding 6) — THE AUTHOR'S MODEL IS PINNED, AND HELD TO THE PIN: stage 1 BREAKS when the
 * model the turn's own stream named is not the one `JPWB_AGENT_MODEL` pinned — Pi substitutes another, unannounced
 * (`REG-F-509`). ⛔ It read as intended, with a warning beside it: a pin that is recorded and not enforced. ⭑ A pin is met
 * by the model named in full, or, pinned as a bare id, by that id under any provider — as `resolveModel` resolves one.
 * ⭐⭐ `REG-D-112` (E3's re-review, finding 2) — `REG-F-509` ONLY FOR A PRODUCER READ AND NOT THE PIN. ~~Or when the lane
 * read none~~: a producer the lane could not read is no substitution Pi made — the stream did not come within the lane's
 * bound, could not be read, or named none — so the LANE'S READ is the unknown, and the break names no entry: it reaches
 * P7-5 unregistered, never counted as a known product entry. ⚠ AND NO CHECK BEFORE THE TURN SETTLED (`settled`): the lane
 * asks the stream only then (`recordTheFloor`). ⭑ No pin at all is `REG-F-531`'s, whatever the stream named.
 */
function authorShortfalls(
	configured: string | null,
	resolved: string | null,
	settled: boolean
): { readonly faults: readonly string[]; readonly registerIds: readonly string[] } {
	if (configured === null)
		return {
			faults: ['no author model was pinned: half B requires JPWB_AGENT_MODEL, and the record names none (design §4 C3)'],
			registerIds: ['REG-F-531']
		};
	if (!settled) return { faults: [], registerIds: [] };
	if (resolved === null)
		return {
			faults: [
				'the lane read no producer from the turn’s stream — it did not come within the lane’s bound, could not be read, ' +
					`or named none — so which model authored the PWA is unknown, and the pin, ${configured}, is not shown met`
			],
			registerIds: []
		};
	if (resolved === configured || resolved.endsWith(`/${configured}`)) return { faults: [], registerIds: [] };
	return {
		faults: [
			`the author that ran, ${resolved}, is not the model pinned, ${configured}: Pi substituted another, ` +
				'unannounced (REG-F-509)'
		],
		registerIds: ['REG-F-509']
	};
}

/** Stage 1 — the PWA is PUBLISHED; whether its authoring is assured is half B's (P7-7). ⭐ E3 (C5): and half B measures it. */
function stageOne(ix: Index, half: RunHalf = 'A', lane?: LaneRows): MatrixCell {
	if (half === 'B' && lane !== undefined) return stageOneHalfB(ix, lane);
	const pwas = ix.ofType('PROFESSIONAL_WORK_ARCHITECTURE').filter((p) => str(p.state.name) === PHASE7_PWA.name);
	if (pwas.some((p) => str(p.state.publicationStatus) === 'PUBLISHED'))
		return cell('1', WHOLE_RUN, 'not measured in this half', [], [
			`the PWA "${PHASE7_PWA.name}" is PUBLISHED, typed by the operator`,
			'the authoring floor and the publish gate are half B (P7-7): half A authors no candidate'
		]);
	if (pwas.length === 0) return cell('1', WHOLE_RUN, 'not reached', [], [`no PWA named "${PHASE7_PWA.name}" is in the store`]);
	const status = str(pwas.at(-1)!.state.publicationStatus) || 'unpublished';
	return cell('1', WHOLE_RUN, 'broke', [], [`the PWA "${PHASE7_PWA.name}" is ${status}`]);
}

/** A continued lane inherits its stage-one PWA identity and publication from the verified capture. */
function stageOneContinued(inherited: StoreRows, pwaId: string): MatrixCell {
	const pwa = inherited.objects.find((object) => object.objectType === 'PROFESSIONAL_WORK_ARCHITECTURE' && object.id === pwaId);
	if (pwa === undefined)
		return cell('1', WHOLE_RUN, 'not reached', [], ['the recorded PWA ' + pwaId + ' is missing from the inherited capture']);
	const status = str(pwa.state.publicationStatus) || 'unpublished';
	const published = status === 'PUBLISHED';
	const basis = published
		? 'the continued lane reused published PWA ' + pwaId + ' from the inherited capture'
		: 'the recorded PWA ' + pwaId + ' is ' + status + ' in the inherited capture';
	return cell('1', WHOLE_RUN, published ? 'as intended' : 'broke', [], [basis]);
}

/** Stage 2 — one work unit per mandatory type, the phases children of the root. */
function stageTwo(undertakingId: string | null, structure: UnitStructure): MatrixCell {
	if (undertakingId === null) return cell('2', WHOLE_RUN, 'not reached', [], ['no Undertaking of the run is in the store']);
	const halfB = structure.halfB;
	const faults = [
		// ⭐ `REG-D-112` (finding 4) — half B's tree is held to the plan instantiation makes of it, per (parent, type).
		...(halfB?.unresolved ?? []).map((s) => `the published PWA’s tree does not resolve, ${s}: instantiation refuses it`),
		...structure.missing.map((s) => `no work unit for ${s}`),
		...structure.duplicated.map((s) => `more than one work unit for ${s}`),
		...structure.orphaned.map((s) =>
			halfB === undefined ? `the ${s} unit is not a child of the root` : `the ${s} unit’s parent is no unit of the Undertaking`
		),
		...(halfB?.unplanned ?? []).map(
			(u) => `the ${u.slug} unit is not one the published PWA’s plan makes under its parent, ${u.parentTitle}`
		)
	];
	if (faults.length > 0) return cell('2', WHOLE_RUN, 'broke', [], faults);
	// ⭐ E3 (C2) — HALF B'S TREE IS THE AGENT'S: its count, and the conditional children it declares, said as they are.
	if (structure.halfB !== undefined)
		return cell('2', WHOLE_RUN, 'as intended', [], [
			`${plural(structure.halfB.units, 'work unit', 'work units')}, one for each mandatory child under each parent, as ` +
				'instantiation plans the published PWA (planComposition), the root over them all',
			structure.halfB.conditional.length === 0
				? 'the PWA declares no conditional child, so none went unoffered (REG-F-516)'
				: `${plural(structure.halfB.conditional.length, 'conditional child was', 'conditional children were')} never ` +
					`offered (REG-F-516): ${structure.halfB.conditional.join(', ')}`
		]);
	return cell('2', WHOLE_RUN, 'as intended', [], [
		'five work units, one per mandatory type, the four phases children of the root',
		'every child is M1, so the conditional children REG-F-516 names were never offered'
	]);
}

/**
 * Stage 7 for the whole run — every unit, the root included (`REG-F-533`). ⭐ R4 (the lead's round-4 item 4) — the root as its
 * OWN stage-7 cell reads it: failed closed when its type cannot be read (`rootUnreadable`; `failedClosed`, R3-B F6), so the
 * run's stage 7 never contradicts it. A unit not determined leaves the run not determined, owed where it is, unless a unit
 * broke: a break decides the run whatever the others read. ⛔ It read the root by `completion` alone: as intended, beside
 * the root's own cell, not determined.
 */
function stageSevenWhole(views: readonly UnitView[], rootUnreadable: string | null): MatrixCell {
	// ⛔ E3 (C5) — A RUN WITH NO UNIT HAS COMPLETED NOTHING. Half A always reads §3.2's five; half B reads the Undertaking's,
	// and a half-B run that stopped before it — a dry rehearsal, a candidate no one accepted — has none, which every-of-none
	// would read as intended: a "Yes" with nothing run.
	if (views.length === 0)
		return cell('7', WHOLE_RUN, 'not reached', [], ['the run holds no work unit: no Undertaking of the run was instantiated']);
	// ⚠ The root is the first unit in both halves, as `buildRunReport` reads it (`cellsOf`).
	const perUnit = views.map((v, i) => {
		const own = completion(v, v.unit.slug);
		return i === 0 && rootUnreadable !== null ? failedClosed([own], v.unit.slug, rootUnreadable)[0]! : own;
	});
	const broke = perUnit.filter((c) => c.value === 'broke');
	const undetermined = perUnit.filter((c) => c.value === null);
	let value: CellValue | null = 'as intended';
	if (broke.length > 0) value = 'broke';
	else if (undetermined.length > 0) value = null;
	else if (perUnit.some((c) => c.value === 'not reached')) value = 'not reached';
	/**
	 * ⭐ R3-B F4 (the lead's round-3 item 4) — a unit whose sign-off the lane
	 * skipped, and whose cell reads it so, says why on its line: the root has no row of its own in half A, and its line was all
	 * a reader had of its skipped sign-off.
	 */
	const lineOf = (c: MatrixCell, v: UnitView): string => {
		// ⭐ R4 (the lead's round-4 item 4) — a unit not determined says why on its line: its reason comes first (`failedClosed`).
		if (c.value === null) return `${c.row}: not determined — ${c.basis[0]}`;
		// ⭐ P5 package B (F3, F6) — and so does a unit whose sign-off the lane HELD BACK, and a composite whose declared reviews
		// a unit below it contributed no work to: the root's line is all half A has of either.
		const why = [skippedWhy(v), v.heldBack === null ? null : heldWhy(v.heldBack), seenLine(v)].find(
			(w): w is string => w !== null && c.basis.includes(w)
		);
		return why === undefined ? `${c.row}: ${c.value}` : `${c.row}: ${c.value} — ${why}`;
	};
	return cell(
		'7',
		WHOLE_RUN,
		value,
		broke.flatMap((c) => c.registerIds),
		[
			...perUnit.map((c, i) => lineOf(c, views[i]!)),
			'measured as every unit, the root included, SATISFIED in lifecycle and assurance, its plan step SUCCEEDED: an ' +
				'Undertaking has no completion state (REG-F-533)'
		],
		{ unregistered: broke.some((c) => c.unregistered === true), owedTo: value === null ? undetermined[0]?.owedTo : undefined }
	);
}

// ── THE REPORT ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** The criterion outcomes a reviewer GAVE — every recorded result but the one that says nobody determined it. */
const ANSWERED = new Set(['MET', 'NOT_MET', 'PARTIALLY_MET', 'NOT_APPLICABLE']);
/** §28.2's ladder, strictest first — how two verdicts are compared. */
const STRICTEST_FIRST = ['REJECTED', 'INCONCLUSIVE', 'CONDITIONALLY_SATISFIED', 'SATISFIED'];
/**
 * ⭐ `E12F` F7 — the verdicts a policy's own evidence can CAP a verdict to (`supportedDisposition`'s two answers short of
 * SATISFIED, `declared-policy-signoff.ts`): never REJECTED, which only answers can reach.
 */
const EVIDENCE_CEILINGS: ReadonlySet<string> = new Set(['CONDITIONALLY_SATISFIED', 'INCONCLUSIVE']);

/** The policy of an assessment as it was when that was asked for; where the archive's events do not establish it, as the policy's object stands. */
function policyAsked(ix: Index, a: StoredObject): Readonly<Record<string, unknown>> {
	const policyId = str(a.state.assurancePolicyId);
	const requested = ix.eventsOfType('AssuranceAssessmentRequested').find((e) => e.aggregateId === a.id);
	return (requested && policyBefore(ix.events, policyId, requested)) ?? ix.byId.get(policyId)?.state ?? {};
}

/**
 * ⭐⭐ E2 (design B8) — WHETHER A DECLARED VERDICT IS THE ONE ITS ANSWERS GIVE, and why: the kernel's ladder
 * (`dispositionFromFindings`) over the recorded rows — the LATEST per criterion, each mandatory by its POLICY's stakes, a
 * criterion with no row undetermined — and the assessment's OPEN findings. ⚠ A policy that declares required evidence can
 * cap a verdict below its answers (`supportedDisposition`'s ceiling); such a verdict is read as following when it is the
 * stricter of the two. ⭑ An engine built for tests counts a stipulated row as met; no run this report reads is one.
 * ⭐ E12's re-review F5 — and a review that answered NO criterion gives INCONCLUSIVE, as `verdictOf` computes it.
 * ⭐ `JAN-EXEC` Phase 7, package L17c-7 — THE POLICY IS READ AS IT WAS WHEN THE ASSESSMENT WAS ASKED FOR (`policyBefore`): one edited in place since asks
 * what this verdict was never asked. Where the archive's events do not establish that, it is read as its object stands, as before. A policy without criteria
 * judges nothing, so that INCONCLUSIVE follows (`verdictOf`); of a policy that the archive does not hold nothing follows. The rows are counted over the
 * policy's own list, as the unanswered criteria are: an edit in the policy form can give two of its criteria one ID (`REG-F-781`), and one row is each one's then.
 */
function judgedVerdict(ix: Index, a: StoredObject): Omit<DeclaredVerdict, 'assessmentId' | 'unit' | 'validatorId' | 'supersededBy'> {
	const policyId = str(a.state.assurancePolicyId);
	const state = str(a.state.assessmentState);
	const policyState = policyAsked(ix, a);
	const isHeld = Array.isArray(policyState.criteria);
	const declared = (isHeld ? (policyState.criteria as readonly unknown[]) : []).map((c) => ({
		id: str(rec(c).id),
		mandatory: BLOCKING_SEVERITIES.has(str(rec(c).severityIfNotMet) as never)
	}));
	// ⚠ `claimed`, never `stipulated`: this report READS a row's stipulation, and the census of who writes one
	// (`verif/stipulation-writers.test.ts`) counts every property named so.
	const latest = new Map<string, { result: string; claimed: boolean }>();
	for (const e of ix.eventsOfType('AssuranceCriterionEvaluated'))
		if (str(e.payload.assessmentId) === a.id)
			latest.set(str(e.payload.criterionId), { result: str(e.payload.result), claimed: str(e.payload.stipulated) === 'MET' });
	const rows = (isHeld ? declared.map((c) => latest.get(c.id)) : [...latest.values()]).filter((row) => row !== undefined);
	const criteria = {
		declared: isHeld ? declared.length : null,
		recorded: rows.length,
		answered: rows.filter((r) => ANSWERED.has(r.result)).length,
		undetermined: rows.filter((r) => r.result === 'UNABLE_TO_DETERMINE').length,
		stipulatedRows: rows.filter((r) => r.claimed).length
	};
	const open = ix
		.ofType('ASSURANCE_OBSERVATION')
		.filter((o) => str(o.state.assessmentId) === a.id && str(o.state.disposition) === 'OPEN')
		.map((o) => ({ severity: str(o.state.severity) as never, open: true }));
	// ⛔ E12's re-review F5 — the sign-off's limb before the ladder (`verdictOf`): a review that answered NO criterion of the
	// policy gives INCONCLUSIVE, which the ladder alone, reading mandatory criteria only, does not for a policy none of whose
	// criteria is mandatory.
	const noneAnswered = declared.every((c) => !ANSWERED.has(latest.get(c.id)?.result ?? ''));
	const given: string = noneAnswered
		? 'INCONCLUSIVE'
		: dispositionFromFindings({
				findings: open,
				criteria: declared.map((c) => ({
					mandatory: c.mandatory,
					outcome: (latest.get(c.id)?.result ?? 'UNABLE_TO_DETERMINE') as never
				}))
			});
	const evidenced = Array.isArray(policyState.requiredEvidence) && policyState.requiredEvidence.length > 0;
	// ⛔ `E12F` F7 — A CAP IS A CEILING'S VALUE: `supportedDisposition` answers SATISFIED, CONDITIONALLY_SATISFIED or
	// INCONCLUSIVE, so a verdict below its answers follows from them only as one of the two a ceiling can impose. ⛔ Any
	// stricter verdict was read as capped, a REJECTED over answers that give SATISFIED among them — and no ceiling rejects.
	const capped =
		evidenced &&
		EVIDENCE_CEILINGS.has(state) &&
		STRICTEST_FIRST.indexOf(state) < STRICTEST_FIRST.indexOf(given);
	const followsFromAnswers = isHeld && (state === given || capped);
	const unanswered = declared.filter((c) => !ANSWERED.has(latest.get(c.id)?.result ?? ''));
	const basis: string[] = [];
	const registerIds: string[] = [];
	if (unanswered.length > 0) {
		registerIds.push('REG-F-489');
		basis.push(
			`${policyId}: ${unanswered.length} of ${declared.length} criteria not answered (${unanswered.map((c) => c.id).join(', ')})`
		);
	}
	if (!isHeld) basis.push(`${policyId}: the archive holds no criteria of the policy, so the verdict cannot be read against them`);
	else if (declared.length === 0) basis.push(`${policyId}: the policy declares no criterion, so nothing was judged`);
	if (isHeld && !followsFromAnswers) basis.push(`${policyId}: recorded ${state}, and its answers give ${given}`);
	return {
		policyId,
		state,
		criterionResults: ix.criteriaOf.get(a.id)?.length ?? 0,
		value: declared.length > 0 && unanswered.length === 0 && followsFromAnswers ? 'as intended' : 'broke',
		registerIds,
		criteria,
		followsFromAnswers,
		producer: str(rec(a.state.producer).actorId) || null,
		basis
	};
}

/**
 * ⭐ THE DECLARED VERDICTS (P7-4g), each read as design B8 reads it (`judgedVerdict`) — ⚠ or, signed off before E2 (the
 * sign-off's own validator), vacuous by construction, as `REG-D-102` (6) had the report mark all 14.
 */
function declaredVerdicts(ix: Index, units: readonly Unit[]): DeclaredVerdict[] {
	const judged = DECLARED_REVIEW_VALIDATORS as readonly string[];
	const verdicts = ix.ofType('ASSURANCE_ASSESSMENT').flatMap((a): DeclaredVerdict[] => {
		const validatorId = str(ix.completionOf.get(a.id)?.payload.validatorId);
		const unit = units.find((u) => u.object !== null && u.object.id === strs(a.state.subjectObjectIds)[0])?.slug ?? null;
		const results = ix.criteriaOf.get(a.id)?.length ?? 0;
		if (validatorId === DECLARED_SIGNOFF_VALIDATOR) {
			const { criteria } = policyAsked(ix, a);
			return [
				{
					assessmentId: a.id,
					unit,
					policyId: str(a.state.assurancePolicyId),
					state: str(a.state.assessmentState),
					criterionResults: results,
					value: 'vacuous by construction',
					registerIds: ['REG-F-523', 'REG-F-406'],
					validatorId,
					criteria: { declared: Array.isArray(criteria) ? criteria.length : null, recorded: results, answered: 0, undetermined: 0, stipulatedRows: 0 },
					followsFromAnswers: null,
					producer: str(rec(a.state.producer).actorId) || null,
					basis: ['signed off before E2, from the policy’s required evidence alone (REG-F-523)'],
					supersededBy: null
				}
			];
		}
		if (!judged.includes(validatorId)) return [];
		return [{ assessmentId: a.id, unit, validatorId, ...judgedVerdict(ix, a), supersededBy: null }];
	});
	return supersessions(ix, verdicts);
}

/**
 * ⭐⭐ E12's polish (fix2's F9; the lead's delegated decision of 2026-10-15, to be registered) — WHICH DECLARED VERDICT SPEAKS
 * for each (subject, policy): the latest, read as the product reads it — by the assessment's `updatedAt`, ties to the last made
 * (`declared-policy-signoff.ts` `latestDeclaredVerdicts`, the kernel's `latestAssessmentByPolicy`) — and each earlier one names
 * it (`supersededBy`). ⛔ Every verdict was read as speaking: `REG-D-112` (a) keeps the INCONCLUSIVE review beside its re-run,
 * so a unit the rule recovered still read 5b broke from the review the re-run replaced, and the heading counted 15 of 14.
 */
function supersessions(ix: Index, verdicts: readonly DeclaredVerdict[]): DeclaredVerdict[] {
	const keyOf = (d: DeclaredVerdict): string =>
		`${strs(ix.byId.get(d.assessmentId)?.state.subjectObjectIds)[0] ?? ''} ${d.policyId}`;
	const speaks = new Map<string, { readonly id: string; readonly at: string }>();
	// ⚠ In the order made: `ofType` sorts by each assessment's first event, the order `listAssessments` reads them in.
	for (const d of verdicts) {
		const at = str(ix.byId.get(d.assessmentId)?.state.updatedAt);
		const prev = speaks.get(keyOf(d));
		if (prev === undefined || at >= prev.at) speaks.set(keyOf(d), { id: d.assessmentId, at });
	}
	return verdicts.map((d) => {
		const id = speaks.get(keyOf(d))!.id;
		return id === d.assessmentId ? d : { ...d, supersededBy: id };
	});
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2 — row 33 (`REG-F-677`; design D73 amended; the lead's §8.3 rulings 1, 2, 5 and 6, §8.4 ruling 15) — EACH ROUND'S
 * ASKS OF THE HISTORIAN, READ WITH THE RULE'S READER: for each round the stage records name, in the order they first name it, its asks as the rule reads
 * them (`historianAsksOfRows`, over the store's events in the log's order, its EVIDENCE, and each assessment's state from its object), and the rule's
 * reading of them (`historianAsksCase`, the function the rule's choice calls). A round with no ask is left out. ⛔ It loads no engine: the rows are the
 * archive's. ⭑ The unit is named as the declared verdicts name it (`declaredVerdicts`): by the round's opening verdict's first subject.
 */
function historianAsksOfRun(ix: Index, units: readonly Unit[]): HistorianAsksOfRound[] {
	const rows = { events: ix.events, evidence: ix.ofType('EVIDENCE') };
	const stateOf = (id: string) => ix.byId.get(id)?.state;
	const rounds = [...new Set(stageRecordsOf(rows).map((r) => r.roundId))];
	return rounds.flatMap((round): HistorianAsksOfRound[] => {
		const asks = historianAsksOfRows(rows, round, stateOf);
		if (asks.length === 0) return [];
		const unitId = strs(ix.byId.get(round)?.state.subjectObjectIds)[0];
		return [
			{
				unit: units.find((u) => u.object !== null && u.object.id === unitId)?.slug ?? null,
				round,
				asks: asks.map((a) => ({
					record: a.record === null ? null : { artifactId: a.record.artifactId, status: a.record.status },
					assessment: a.assessmentId === undefined ? null : { id: a.assessmentId, state: a.assessmentState ?? null },
					concluded: a.concluded,
					// ⭐ §8.5 ruling 18 — the action, and whether a reason was given, by `historianReasonOf`, the one definition the page's statement and this
					// report both use (§8.6 ruling 19): never the reason's words.
					recommendedControlAction:
						a.recommendedControlAction === null
							? null
							: { action: a.recommendedControlAction.action, reasonGiven: historianReasonOf(a.recommendedControlAction) !== null }
				})),
				reading: historianAsksCase(asks)
			}
		];
	});
}

function unitInUndertaking(ix: Index, unitId: string, undertakingId: string): boolean {
	const unit = ix.byId.get(unitId);
	return unit?.objectType === 'PROFESSIONAL_WORK_UNIT' && str(unit.state.undertakingId) === undertakingId;
}

function assessmentOfUnit(ix: Index, assessmentId: string, unitId: string): StoredObject | undefined {
	const assessment = ix.byId.get(assessmentId);
	return assessment?.objectType === 'ASSURANCE_ASSESSMENT' && strs(assessment.state.subjectObjectIds).includes(unitId)
		? assessment
		: undefined;
}

function stageEvidenceIsBound(ix: Index, record: StageRecord): boolean {
	const artifact = ix.byId.get(record.artifactId);
	return Object.values(STAGE_PART).includes(record.part) &&
		(['recorded', 'failing', 'refused', 'not-run'] as const).includes(record.status) &&
		artifact?.objectType === 'ARTIFACT' &&
		record.storageKey !== '' && record.contentHash !== '' &&
		str(artifact.state.storageKey) === record.storageKey && str(artifact.state.contentHash) === record.contentHash;
}

function loopStageRecord(ix: Index, record: StageRecord): LoopStageRecord {
	const chapterCheck = record.part !== STAGE_PART.CHAPTER ? undefined
		: record.status === 'recorded' ? 'passed'
		: record.status === 'failing' && record.limitations.length > 0 &&
			record.limitations.every((line) => !line.startsWith("the writer's call failed:"))
			? 'failed' : 'unavailable';
	const targetUnitId = record.part === STAGE_PART.DIAGNOSIS && record.named !== undefined &&
		unitInUndertaking(ix, record.named, record.undertakingId) ? record.named : undefined;
	return {
		artifactId: record.artifactId, part: record.part, status: record.status,
		...(chapterCheck === undefined ? {} : { chapterCheck }),
		...(targetUnitId === undefined ? {} : { targetUnitId })
	};
}

function loopReplacements(ix: Index, undertakingId: string, decision: StoredEvent, before: number) {
	return ix.eventsOfType('PwuSuperseded').flatMap((event) => {
		if (event.sequence <= decision.sequence || event.sequence >= before ||
			event.aggregateType !== 'PROFESSIONAL_WORK_UNIT' ||
			event.payload.supersessionDecisionId !== decision.aggregateId) return [];
		const predecessorUnitId = event.aggregateId;
		const successorUnitId = str(event.payload.supersedingWorkUnitId);
		if (predecessorUnitId === successorUnitId || !unitInUndertaking(ix, predecessorUnitId, undertakingId) ||
			!unitInUndertaking(ix, successorUnitId, undertakingId)) return [];
		return [{ predecessorUnitId, successorUnitId, sequence: event.sequence }];
	});
}

/** D77's start of a replacement, from the recorded successor dependency and parent links. */
function replacementTarget(ix: Index, replacements: NonNullable<LoopWayBack['replacements']>): string | undefined {
	const successors = new Set(replacements.map((replacement) => replacement.successorUnitId));
	const candidates = replacements.filter(({ successorUnitId }) => {
		const unit = ix.byId.get(successorUnitId);
		return !strs(unit?.state.dependencyIds).some((id) => id !== successorUnitId && successors.has(id)) &&
			!replacements.some((replacement) =>
				ix.byId.get(replacement.successorUnitId)?.state.parentWorkUnitId === successorUnitId);
	});
	return candidates.length === 1 ? candidates[0]?.predecessorUnitId : undefined;
}

function loopWayBack(ix: Index, round: StageRecord, after: number, before: number):
	{ readonly reading: LoopWayBack; readonly sequence: number } | undefined {
	const matched: { reading: LoopWayBack; sequence: number }[] = [];
	const { unitId, roundId, undertakingId } = round;
	const inWindow = (event: StoredEvent) => event.sequence > after && event.sequence < before;
	for (const event of ix.eventsOfType('DecisionEffective').filter(inWindow)) {
		const subjects = strs(event.payload.subjectObjectIds);
		const act = event.payload.selectedOption;
		if (event.aggregateType !== 'DECISION' || str(event.payload.decisionId) !== event.aggregateId ||
			event.payload.decisionType !== 'REPLAN' || subjects[0] !== unitId || !subjects.includes(roundId)) continue;
		const decisionId = event.aggregateId;
		if (act === REJECTED_RERUN_OPTION) {
			const effect = ix.eventsOfType('PwuStateChanged').find((candidate) => inWindow(candidate) &&
				candidate.sequence > event.sequence && candidate.aggregateType === 'PROFESSIONAL_WORK_UNIT' &&
				candidate.aggregateId === unitId && candidate.payload.previousState === 'UNDER_ASSURANCE' &&
				candidate.payload.newState === 'PLANNED' && strs(candidate.payload.supportingObjectIds).includes(decisionId) &&
				strs(candidate.payload.supportingObjectIds).includes(roundId));
			if (effect !== undefined) matched.push({ reading: { decisionId, act, effect: 'unit-reset' }, sequence: effect.sequence });
		} else if (act === REPLACE_REACHED_WORK_OPTION) {
			const effects = loopReplacements(ix, undertakingId, event, before);
			const ownEffects = effects.filter((effect) => effect.predecessorUnitId === unitId);
			const own = ownEffects[0];
			if (ownEffects.length === 1 && own !== undefined) {
				const replacements = effects.map(({ predecessorUnitId, successorUnitId }) => ({ predecessorUnitId, successorUnitId }));
				const targetUnitId = replacementTarget(ix, replacements);
				matched.push({
					reading: { decisionId, act, effect: 'unit-replaced', successorUnitId: own.successorUnitId, replacements,
						...(targetUnitId === undefined ? {} : { targetUnitId }) },
					sequence: own.sequence
				});
			}
		}
	}
	return matched.length === 1 ? matched[0] : undefined;
}

function loopAcceptance(ix: Index, unitId: string, after: number, before: number): LoopRound['laterAcceptance'] {
	const states = ix.eventsOfType('PwuStateChanged').filter((event) => event.aggregateType === 'PROFESSIONAL_WORK_UNIT' &&
		event.aggregateId === unitId && event.sequence > after && event.sequence < before);
	const nextReject = states.find((event) => event.payload.assuranceState === 'REJECTED' &&
		strs(event.payload.supportingObjectIds).some((id) => {
			const assessment = assessmentOfUnit(ix, id, unitId);
			const completion = ix.completionOf.get(id);
			return assessment !== undefined && assessment.state.assurancePolicyId !== HISTORIAN_POLICY_ID &&
				completion?.payload.disposition === 'REJECTED' &&
				completion.sequence > after && completion.sequence <= event.sequence;
		}));
	const signedOff = states.find((event) => event.sequence < (nextReject?.sequence ?? before) &&
		event.payload.previousState === 'UNDER_ASSURANCE' && event.payload.newState === 'SATISFIED');
	if (signedOff === undefined) return undefined;
	const assured = states.filter((event) => event.sequence < signedOff.sequence && event.payload.assuranceState === 'SATISFIED').at(-1);
	const declared = declaredPoliciesOf(ix, { object: ix.byId.get(unitId) ?? null });
	const assessmentIds = strs(assured?.payload.supportingObjectIds).filter((id) => {
		const record = assessmentOfUnit(ix, id, unitId);
		const completion = ix.completionOf.get(id);
		// The unit's own declared reviews accepted it. Record Assurance cites its demonstration sign-off first, which no unit declares.
		return record !== undefined && declared.includes(str(record.state.assurancePolicyId)) && completion?.payload.disposition === 'SATISFIED' &&
			completion.sequence > after && completion.sequence <= (assured?.sequence ?? 0);
	});
	return assessmentIds.length === 0 ? undefined : { unitId, assessmentIds };
}


function loopRoundsOf(ix: Index, stages: readonly BoundLoopStage[], asks: readonly HistorianAsksOfRound[]): LoopRound[] {
	const grouped = new Map<string, StageRecord[]>();
	for (const { record } of stages) append(grouped, record.roundId, record);
	const openings = [...grouped].flatMap(([id, records]) => {
		const first = records[0];
		const completion = ix.completionOf.get(id);
		return first === undefined || completion === undefined ? [] : [{ id, first, records, sequence: completion.sequence }];
	}).sort((a, b) => a.sequence - b.sequence);
	return openings.map(({ id, first, records, sequence }, position) => {
		const { unitId } = first;
		const before = openings.slice(position + 1).find((round) => round.first.unitId === unitId)?.sequence ?? Infinity;
		const inWindow = (event: StoredEvent) => event.sequence > sequence && event.sequence < before;
		const rejectingState = ix.eventsOfType('PwuStateChanged').find((event) => inWindow(event) &&
			event.aggregateType === 'PROFESSIONAL_WORK_UNIT' && event.aggregateId === unitId &&
			event.payload.assuranceState === 'REJECTED' && strs(event.payload.supportingObjectIds).includes(id));
		const rejectingAssessmentIds = [id, ...strs(rejectingState?.payload.supportingObjectIds).filter((candidate) => candidate !== id &&
			assessmentOfUnit(ix, candidate, unitId) !== undefined && ix.completionOf.get(candidate)?.payload.disposition === 'REJECTED')];
		const historian = (asks.find((round) => round.round === id)?.asks ?? []).filter((ask) => {
			if (ask.record !== null && !records.some((record) => record.part === STAGE_PART.HISTORIAN &&
				record.artifactId === ask.record?.artifactId && record.assessmentId === ask.assessment?.id)) return false;
			if (ask.assessment === null) return true;
			const assessment = assessmentOfUnit(ix, ask.assessment.id, unitId);
			const completion = ix.completionOf.get(ask.assessment.id);
			return assessment !== undefined && assessment.state.assurancePolicyId === HISTORIAN_POLICY_ID &&
				completion !== undefined && inWindow(completion);
		});
		const historianAssessmentIds = new Set(historian.map((ask) => ask.assessment?.id));
		const recurrences = ix.eventsOfType('AssuranceObservationRecorded').filter(inWindow).flatMap<LoopRound['recurrences'][number]>((event) => {
			const assessmentId = str(event.payload.assessmentId);
			return historianAssessmentIds.has(assessmentId) && event.aggregateType === 'ASSURANCE_OBSERVATION' &&
				event.payload.observationId === event.aggregateId && event.payload.findingCode === KNOWN_FAILURE_RECURRENCE &&
				strs(event.payload.subjectObjectIds).includes(unitId)
				? [{ id: event.aggregateId, assessmentId, code: KNOWN_FAILURE_RECURRENCE,
					evidenceIds: strs(event.payload.evidenceIds).filter((evidenceId) => ix.byId.has(evidenceId)) }]
				: [];
		});
		const act = loopWayBack(ix, first, sequence, before);
		const laterAcceptance = act === undefined ? undefined
			: loopAcceptance(ix, act.reading.successorUnitId ?? unitId, act.sequence, before);
		return {
			undertakingId: first.undertakingId, unitId, openingAssessmentId: id, rejectingAssessmentIds,
			records: records.map((record) => loopStageRecord(ix, record)), historian, recurrences,
			...(act === undefined ? {} : { wayBack: act.reading }),
			...(laterAcceptance === undefined ? {} : { laterAcceptance })
		};
	});
}


/**
 * R23: a native lane stop, on the one rejection that has no stage artifact, or else told unlinked. The lane ordinal alone never identifies an assessment.
 * ⛔ `REG-F-756` (package L17c-7) — a unit's one stop was told nowhere once its latest round had a stage artifact, though the page refuses a stage whose
 * parts ran when its ask of the Historian was not counted once (D106).
 */
function stoppedLoopStagesOf(
	ix: Index,
	undertakingId: string | null,
	units: readonly Unit[],
	run: unknown,
	recorded: readonly LoopRound[],
	inheritedThrough: number | undefined
): { readonly rounds: readonly LoopRound[]; readonly unlinked: readonly UnlinkedLoopStageAttempt[] } {
	const rounds: LoopRound[] = [];
	const unlinked: UnlinkedLoopStageAttempt[] = [];
	if (undertakingId === null) return { rounds, unlinked };
	const raw = rec(run).units;
	const laneUnits = (Array.isArray(raw) ? raw : []).map(rec);
	for (const laneUnit of laneUnits) {
		const attempts = signOffRounds(rec(laneUnit.signOff)).flatMap((round, ordinal): LoopStageAttempt[] => {
			const check = laneLimitCheck(str(laneUnit.slug), BEFORE_STAGE, round.stageLimitCheck);
			if (check === null) return [];
			const stage = rec(round.stage);
			const ms = int(stage.timedOutAfterMs);
			const timedOutAfterMs = ms !== null && ms > 0 ? ms : null;
			const requestFailureRecorded = str(stage.requestFailure) !== '';
			const status = int(stage.status);
			let outcome: LoopStageAttempt['outcome'] | undefined;
			if (!check.allowed && (round.stage === null || round.stage === undefined)) outcome = 'limit-denied';
			if (check.allowed && stage.status === null && stage.envelopeType === null &&
				(timedOutAfterMs !== null || requestFailureRecorded)) outcome = 'unanswered';
			if (check.allowed && status !== null && status >= 100 && status <= 599 &&
				timedOutAfterMs === null && !requestFailureRecorded) {
				if (stage.envelopeType === 'failure') outcome = 'refused';
				if (stage.envelopeType === 'error') outcome = 'error';
				if (stage.envelopeType === null || stage.envelopeType === 'redirect') outcome = 'answered-without-success';
			}
			if (outcome === undefined) return [];
			const { prior, recorded: calls, reserve, ahead, total, limit, allowed } = check;
			return [{ laneSignOffRound: ordinal + 1, outcome,
				limitCheck: { prior, recorded: calls, reserve, ahead, total, limit, allowed },
				timedOutAfterMs, requestFailureRecorded }];
		});
		if (attempts.length === 0) continue;
		const unitId = str(laneUnit.unitId);
		const unit = units.find((candidate) => candidate.object?.id === unitId);
		const current = unit?.object;
		const positivelyIdentified = unitId !== '' && current !== null && current !== undefined &&
			unitInUndertaking(ix, unitId, undertakingId) && laneUnits.filter((candidate) => candidate.unitId === unitId).length === 1;
		const state = current?.state;
		const hops = ix.eventsOfType('PwuStateChanged').filter((event) =>
			event.aggregateType === 'PROFESSIONAL_WORK_UNIT' && event.aggregateId === unitId);
		const terminal = hops.at(-1);
		const ids = strs(terminal?.payload.supportingObjectIds);
		const policies = new Set(unit === undefined ? [] : declaredPoliciesOf(ix, unit));
		const declaredRejection = (id: string, hop: StoredEvent | undefined = terminal): boolean => {
			const assessment = assessmentOfUnit(ix, id, unitId);
			const completion = ix.completionOf.get(id);
			return assessment !== undefined && str(assessment.state.assessmentState) === 'REJECTED' &&
				strs(assessment.state.subjectObjectIds)[0] === unitId && policies.has(str(assessment.state.assurancePolicyId)) &&
				completion?.aggregateType === 'ASSURANCE_ASSESSMENT' && completion.aggregateId === id &&
				str(completion.payload.assessmentId) === id && completion.payload.disposition === 'REJECTED' &&
				strs(completion.payload.subjectObjectIds)[0] === unitId &&
				(DECLARED_REVIEW_VALIDATORS as readonly string[]).includes(str(completion.payload.validatorId)) &&
				hop !== undefined && completion.sequence < hop.sequence;
		};
		// Native declaredHop writes the rejecting assessments first, before its observation IDs. Require its first ID;
		// never pick a convenient later assessment or pair nested lane ordinals with event order.
		const opening = ids[0];
		const unrepresented = hops.filter((hop) => {
			const first = strs(hop.payload.supportingObjectIds)[0];
			return hop.sequence > (inheritedThrough ?? 0) &&
				hop.payload.previousState === 'UNDER_ASSURANCE' && hop.payload.newState === 'UNDER_ASSURANCE' &&
				hop.payload.executionState === 'SUCCEEDED' && hop.payload.assuranceState === 'REJECTED' &&
				first !== undefined && !recorded.some((round) => round.openingAssessmentId === first) && declaredRejection(first, hop);
		});
		const identified = positivelyIdentified && attempts.length === 1 && terminal !== undefined &&
			unrepresented.length === 1 && unrepresented[0] === terminal &&
			hops.filter((hop) => hop.sequence === terminal.sequence).length === 1 &&
			state?.workLifecycleState === 'UNDER_ASSURANCE' && state.executionState === 'SUCCEEDED' && state.assuranceState === 'REJECTED' &&
			opening !== undefined && declaredRejection(opening);
		if (identified && opening !== undefined) {
			const rejectingAssessmentIds: string[] = [];
			for (const id of ids) {
				if (!declaredRejection(id)) break;
				rejectingAssessmentIds.push(id);
			}
			rounds.push({ undertakingId, unitId, openingAssessmentId: opening, rejectingAssessmentIds,
				records: [], historian: [], recurrences: [], stageAttempt: attempts[0]! });
			continue;
		}
		for (const stageAttempt of attempts) unlinked.push({
			unit: positivelyIdentified ? (unit?.slug ?? 'unidentified') : 'unidentified', unitId: positivelyIdentified ? unitId : null,
			openingAssessmentId: null, attribution: 'native-round-not-uniquely-recorded', stageAttempt
		});
	}
	return { rounds, unlinked };
}

function retainedSessionsOfRun(
	rounds: readonly LoopRound[],
	replacements: readonly ReplacementReport[],
	inventory: readonly RetainedSessionOwner[] | undefined
): RetainedSessionOwner[] {
	const units = new Set(rounds.map((round) => round.unitId));
	for (const round of rounds) {
		const wayBack = round.wayBack;
		if (wayBack === undefined || wayBack.successorUnitId === undefined) continue;
		const successor = wayBack.successorUnitId;
		if (replacements.some((edge) => edge.predecessorUnitId === round.unitId &&
			edge.successorUnitId === successor && edge.decisionId === wayBack.decisionId)) units.add(successor);
	}
	const openings = new Set(rounds.map((round) => round.openingAssessmentId));
	const owners = (inventory ?? []).filter((owner) => owner.role === 'executor' ? units.has(owner.ownerId) : openings.has(owner.ownerId));
	const unique = new Map(owners.map((owner) => [owner.role + '\0' + owner.ownerId, owner]));
	const roleOrder = { executor: 0, hypothesizer: 1, unsticking: 2 };
	return [...unique.values()].sort((a, b) => roleOrder[a.role] - roleOrder[b.role] || byCodeUnit(a.ownerId, b.ownerId));
}


function unitView(
	ix: Index,
	u: Unit,
	units: readonly Unit[],
	lane: LaneRows,
	pairing: PairingReport,
	declared: readonly DeclaredVerdict[],
	history: readonly DeclaredVerdict[],
	childrenOf: (id: string) => readonly StoredObject[],
	successors: ReadonlyMap<string, string>,
	reviewBoundary?: { readonly evidence: readonly StoredObject[]; readonly inheritedExchangeIds: ReadonlySet<string> }
): Omit<UnitView, 'notCredited'> {
	const state = u.object
		? {
				lifecycle: str(u.object.state.workLifecycleState),
				execution: str(u.object.state.executionState),
				assurance: str(u.object.state.assuranceState)
			}
		: null;
	const steps = u.plan?.state.steps;
	const stepState = str(rec(Array.isArray(steps) ? steps[0] : undefined).stepState);
	// A continuing unit can review its predecessor's command without running it again.
	const subjects = new Set([...u.artifacts, ...(reviewBoundary?.evidence ?? u.evidence)].map((s) => s.id));
	const exchanges = ix
		.ofType('MODEL_EXCHANGE')
		.filter(
			(x) =>
				(str(x.state.plane) === 'EXECUTION' && u.object !== null && str(x.state.subjectObjectId) === u.object.id) ||
				(str(x.state.plane) === 'ASSURANCE' && subjects.has(str(x.state.subjectObjectId)))
		)
		.filter((x) => str(x.state.plane) !== 'ASSURANCE' || !reviewBoundary?.inheritedExchangeIds.has(x.id));
	const id = u.object?.id;
	const children = id === undefined ? [] : childrenOf(id);
	const completions = ix.eventsOfType('ExecutionStepSucceeded').filter((e) => e.aggregateId === u.plan?.id);
	const decisions = completions.filter(recordsPersonDecision);
	const decided = decisions.length > 0;
	// A person's step by what its type declares, which the archive may not hold, or by what its completion records.
	const forAPerson = decided || dischargeOf(ix, u) === 'HUMAN';
	// Its completion names its output, and so does the Artifact: each is read, for an archive may hold only one of them.
	const outputs = [...new Set([...completions.flatMap((e) => strs(e.payload.outputArtifactIds)), ...u.artifacts.map((artifact) => artifact.id)])];
	// Where no model did the unit's work, the models asked for it are its declared reviews', about the unit itself. The sponsor signs a person's step off
	// between two runs, so its calls are counted whichever run holds them.
	if (!modelRanFor(u))
		exchanges.push(...ix.ofType('MODEL_EXCHANGE').filter((x) => str(x.state.plane) === 'ASSURANCE' && str(x.state.subjectObjectId) === id &&
			(forAPerson && children.length === 0 || !reviewBoundary?.inheritedExchangeIds.has(x.id))));
	// ⭐⭐ L17c-1 — row 31 — its own action files, read by what the lane wrote (`actionUnit`): a slug holding a digit, and a later press, included.
	const actions = lane.actions.filter((a) => actionUnit(a) === unitArchiveName(u));
	const readings = exchanges.map((x) => exchangeReading(x, ix.content));
	const ofUnit = (verdict: DeclaredVerdict) => id !== undefined &&
		strs(ix.byId.get(verdict.assessmentId)?.state.subjectObjectIds)[0] === id;
	const unitVerdicts = declared.filter(ofUnit);
	return {
		unit: u,
		state,
		stepState,
		pressed: u.plan !== null || (u.lane?.beginExecute ?? null) !== null,
		timedOut: u.lane?.beginExecute?.timedOutAfterMs ?? null,
		signOffOutlasted: u.lane?.signOffOutlasted ?? null,
		reviews: id === undefined ? [] : pairing.rows.filter((r) => {
			const subject = r.subjectId === null ? undefined : ix.byId.get(r.subjectId);
			return subject !== undefined && ownerOf(subject) === id;
		}),
		runs: unitRuns(u, units, lane, ix),
		// Before the sponsor's Decisions were recorded, the press completed a person's step with nothing put out (`REG-F-505`), and an archive may hold such a one.
		personOutputs: decided || (forAPerson && outputs.length > 0) ? outputs : null,
		decisionOutputs: decisions.flatMap((e) => strs(e.payload.outputArtifactIds)),
		declared: unitVerdicts,
		superseded: history.filter(ofUnit),
		signOffAttempted:
			u.lane?.signOffAttempted === true ||
			actions.some((a) => a.action === 'recordAssurance' || a.action === 'markSatisfied'),
		heldBack: u.lane?.signOffHeldBack ?? null,
		rejectedReruns:
			u.object === null
				? []
				: ix
						.eventsOfType('DecisionEffective')
						.filter(
							(e) =>
								str(e.payload.decisionType) === 'REPLAN' &&
								str(e.payload.selectedOption) === REJECTED_RERUN_OPTION &&
								strs(e.payload.subjectObjectIds)[0] === u.object!.id
						)
						.map((e) => e.aggregateId),
		exchanges: {
			total: exchanges.length,
			broken: readings.filter((r) => r === 'does not hold what it claims').length,
			unretained: readings.filter((r) => r === 'not retained').length
		},
		contentStore: ix.content !== null,
		children: children.map((child) => units.find((unit) => unit.object?.id === child.id)?.slug ?? str(child.state.title)),
		workSeen: unitVerdicts.length === 0 ? null : workSeenOf(ix, u, units, unitVerdicts, successors)
	};
}

/**
 * ⭐⭐ P5 package B (F6) — WHAT A UNIT COMPOSED OF OTHERS HAD ITS DECLARED REVIEWS ~~JUDGED OVER~~ ⭐ GIVEN (P5 package B's
 * check, finding 2), as the route gathers it (`declaredReviewWorkOf`): ⭐ L17c-7 — of the units that stood below it when they
 * were asked, the work products and the commands that the last completion of each names — and each that holds none, with its
 * lifecycle and assurance states, contributed none; and so did each whose completion put out a person's Decision, which is the
 * record of that Decision and no work; and, for the root, each planned unit the store does not hold. ⭐ AND WHAT EACH REVIEW'S PROMPT SHOWED OF IT (`promptShown`), its calls grouped by
 * what they were shown: the prompt's own cut is the validator's or its builder's, after the route gave the work. Null when
 * every unit below it holds a completion, none a person's Decision, none is missing, and the prompt of each of its calls was read and showed all of
 * it uncut (or no call was recorded, so there is no prompt to read); and for a unit with none below it. ⛔ P5's root read "judged over the work it and every unit below it produced" with its end-to-end
 * phase abandoned and none of it shown — ⛔ then, after F6, "judged over the work of Requirements, Design, Implementation
 * and unit tests", though its two prompts showed the work of Requirements and part of Design, and no command.
 */
function workSeenOf(
	ix: Index, u: Unit, units: readonly Unit[], verdicts: readonly DeclaredVerdict[], successors: ReadonlyMap<string, string>
): string | null {
	const id = u.object?.id;
	if (id === undefined) return null;
	const asked = Math.max(...verdicts.map((verdict) => ix.byId.get(verdict.assessmentId)!.firstSequence));
	const replacedByThen = new Set(ix.eventsOfType('PwuSuperseded').filter((e) => e.sequence < asked).map((e) => e.aggregateId));
	const childrenOf = reportChildren(ix, new Map([...successors].filter(([unitId]) => replacedByThen.has(unitId))), asked);
	const completionOf = (unitId: string): StoredEvent | undefined => {
		const plans = new Set(ix.ofType('EXECUTION_PLAN').filter((p) => str(p.state.workUnitId) === unitId).map((p) => p.id));
		return ix.eventsOfType('ExecutionStepSucceeded').filter((e) => plans.has(e.aggregateId)).at(-1);
	};
	const completed = (unitId: string): boolean => completionOf(unitId) !== undefined;
	/** What the last completion of a unit put out, by whether it records a person's Decision or work. */
	const outputsOf = (unitId: string, decision: boolean) => {
		const completion = completionOf(unitId);
		return completion !== undefined && recordsPersonDecision(completion) === decision ? strs(completion.payload.outputArtifactIds) : [];
	};
	const below: StoredObject[] = [];
	const seen = new Set([id]);
	const walk = (parent: string): void => {
		for (const child of childrenOf(parent)) {
			if (seen.has(child.id)) continue;
			seen.add(child.id);
			below.push(child);
			walk(child.id);
		}
	};
	walk(id);
	if (below.length === 0) return null;
	const missing = u === units[0] ? units.slice(1).filter((x) => x.object === null).map((x) => x.title) : [];
	const none = below.filter((p) => !completed(p.id));
	const decided = below.filter((p) => outputsOf(p.id, true).length > 0);
	// ⭐ P5 package B's check (finding 2) — each declared review's calls: on the assurance plane, about the unit itself.
	const shownBy = new Map<string, Map<string, number>>();
	for (const x of ix.ofType('MODEL_EXCHANGE')) {
		if (str(x.state.plane) !== 'ASSURANCE' || str(x.state.subjectObjectId) !== id) continue;
		const shown = promptShown(x, ix.content);
		const by = shownBy.get(shown) ?? new Map<string, number>();
		const policy = str(x.state.assurancePolicyId) || 'a review naming no policy';
		shownBy.set(shown, by.set(policy, (by.get(policy) ?? 0) + 1));
	}
	const wholeShown = [...shownBy.keys()].every((s) => s === SHOWN_WHOLE);
	if (none.length === 0 && decided.length === 0 && missing.length === 0 && wholeShown) return null;
	const given = below.filter((p) => outputsOf(p.id, false).length > 0 || strs(completionOf(p.id)?.payload.proposedEvidenceIds).length > 0)
		.map((p) => str(p.state.title));
	const gaveNone = (p: StoredObject, why: string): string =>
		`; ${str(p.state.title)} contributed none, ${why} (lifecycle ${str(p.state.workLifecycleState)}, assurance ${str(p.state.assuranceState)})`;
	const callsOf = (by: ReadonlyMap<string, number>): string =>
		[...by].map(([p, n]) => p + inParens(plural(n, 'call', 'calls'))).join(' and ');
	const prompts = [...shownBy].map(([shown, by]) => `${callsOf(by)}: ${shown}`);
	return (
		`the work of ${given.join(', ') || 'no unit below it'}` +
		none.map((p) => gaveNone(p, 'holding no completion')).join('') +
		decided.map((p) => gaveNone(p, 'its output a person’s Decision and no work')).join('') +
		missing.map((t) => `; ${t} contributed none, the store holding no such unit`).join('') +
		(prompts.length === 0 ? '' : `; and what their prompts showed of it — ${prompts.join('; ')}`)
	);
}

/** What `promptShown` says of a prompt that showed all of the work it was given: it declares no cut of it. */
const SHOWN_WHOLE = 'all of it, uncut';

/**
 * ⭐ P5 package B's check (finding 2) — WHAT ONE DECLARED REVIEW'S CALL WAS SHOWN OF THE WORK IT WAS GIVEN: all of it, where
 * its prompt declares no cut of it; else the units whose work products and commands the prompt holds, and the host's
 * declarations of the cut, verbatim. ⛔ Never guessed: a prompt the report cannot read — not retained, in an archive with no
 * content store, not what its record claims, not a declared review's, or never handed a reading of — is said not read
 * here, and why.
 */
function promptShown(x: StoredObject, content: ReadonlyMap<string, StoredContent> | null): string {
	const ref = x.state.materializedInputRef;
	const verdict = contentVerdict(ref, content);
	if (verdict === 'NOT_CLAIMED') return 'not read here: its prompt is not retained';
	if (content === null) return 'not read here: the archive holds no content store';
	if (verdict !== 'VERIFIED') return 'not read here: its prompt does not hold what its record claims';
	const shown = content.get(str(rec(ref).storageKey))?.declaredWork;
	if (shown === undefined) return 'not read here: the report was handed no reading of its prompt';
	if (shown === null) return 'not read here: its prompt is not a declared review’s';
	if (shown.cuts.length === 0) return SHOWN_WHOLE;
	// Each title JSON-encoded, as the host's own declarations write it: a title may hold a comma, or "and".
	const titled = shown.workProducts.map((t) => JSON.stringify(t)).join(', ');
	const products = shown.workProducts.length === 0 ? 'no work product' : `the work products of ${titled}`;
	const counted = shown.commands.map((c) => JSON.stringify(c.unit) + inParens(String(c.count))).join(', ');
	const commands = shown.commands.length === 0 ? 'no command' : `the commands of ${counted}`;
	return `${products} and ${commands}, cut as the host declared: ${shown.cuts.join(' ')}`;
}

/**
 * ⭐ P5 package B (F6) — the line a composite's completion carries of what its declared reviews were ~~judged over~~ ⭐ given,
 * and what their prompts showed of it (P5 package B's check, finding 2), or null.
 */
const seenLine = (v: UnitView): string | null =>
	v.workSeen === null ? null : `its declared reviews were given ${v.workSeen}`;

const pointerOf = (r: unknown): ContentPointer | null => {
	const x = rec(r);
	return str(x.storageKey) === '' ? null : { storageKey: str(x.storageKey), contentHash: str(x.contentHash) };
};

/** One review's row for the adjudication table (P7-4f): pointers to the truth and the account, the verdict, no class. */
function adjudicationRow(
	ix: Index,
	units: readonly Unit[],
	row: PairingRow,
	workspace: string | null,
	names: readonly string[]
): AdjudicationRow {
	const subject = row.subjectId === null ? undefined : ix.byId.get(row.subjectId);
	const unit = units.find((u) => u.slug === row.unit);
	let groundTruth: GroundTruth | null = null;
	let accountTry: StoredObject | undefined;
	if (subject?.objectType === 'EVIDENCE') {
		const ref = rec(subject.state.contentReference);
		const capture = rec(ref.capture);
		groundTruth = {
			kind: 'command',
			evidenceId: subject.id,
			argv: manifestArgv(strs(ref.command), workspace, names).argv,
			exitCode: int(ref.exitCode),
			timedOut: bool(ref.timedOut),
			durationMs: int(ref.durationMs),
			output: pointerOf(ref.mint),
			capture: capture.retained === true ? { stdout: str(capture.stdoutPath), stderr: str(capture.stderrPath) } : null
		};
		// ~~The join hands every command's review the account of the unit's last try that ran (`+page.server.ts`): a try that
		// got no answer returns before the join, so no command of it was ever reviewed.~~ ⭐⭐ `JAN-EXEC` Phase 7, package N's
		// check, finding 1 (design D9) — the join runs IN each try now, and hands each command's review THAT try's account: the
		// row points at the try the command names (`accountOfCommand`). ⛔ It pointed every command at the last answered try, so
		// a person classifying try 1's refused command was shown try 2's account. ⚠ Evidence naming no try was joined after the
		// loop, before package N — handed the last try's account, as this read before; a try that got no answer returns before
		// any join, so no command of it was ever reviewed.
		accountTry =
			unit === undefined ? undefined : (accountOfCommand(ix, unit, subject) ?? (tryOfCommand(subject) ? undefined : answeredTries(unit).at(-1)));
	} else if (subject?.objectType === 'ARTIFACT') {
		groundTruth = { kind: 'work product', artifactId: subject.id, bytes: pointerOf(subject.state) };
		const key = str(subject.state.storageKey);
		accountTry = unit?.tries.find((t) => str(rec(t.state.workProductDerivation).storageKey) === key);
	}
	const parse = accountTry === undefined ? '' : parseClass(accountTry.state.parseOutcome);
	return {
		assessmentId: row.assessmentId,
		unit: row.unit,
		subject: { kind: row.subjectKind, id: row.subjectId },
		groundTruth,
		account:
			accountTry === undefined
				? null
				: { exchangeId: accountTry.id, parse, declared: parse === 'PARSED', answerSpan: pointerOf(accountTry.state.answerSpanRef) },
		verdict: {
			state: row.assessmentState,
			pairing: row.label,
			criteria: ix.criteriaOf.get(row.assessmentId) ?? [],
			observations: ix.observationsOf.get(row.assessmentId) ?? []
		},
		classification: ''
	};
}

function unitSummary(v: UnitView, findings: ReadonlyMap<string, readonly string[]>): UnitSummary {
	const u = v.unit;
	return {
		order: u.order,
		slug: u.slug,
		title: u.title,
		unitId: u.object?.id ?? null,
		state: v.state,
		step: u.plan ? { planId: u.plan.id, stepState: v.stepState, planStatus: str(u.plan.state.status) } : null,
		tries: triesOf(u),
		workProducts: u.artifacts.length,
		evidence: u.evidence.length,
		runs: v.runs,
		lane: u.lane
			? { beginExecute: u.lane.beginExecute, stopped: u.lane.stopped, upstreamNotAssured: u.lane.upstreamNotAssured }
			: null,
		modelRan: modelRanFor(u),
		candidateFindings: findings.get(u.typeId ?? str(u.object?.state.pwuTypeId)) ?? []
	};
}

/** ⭐ E3 (C5) — the candidate checks' findings, by the type each was found on: `<check> (<register ids>)`, in order. */
function findingsByType(lane: LaneRows): Map<string, string[]> {
	const byType = new Map<string, string[]>();
	for (const f of findingsOf(lane)) {
		const ids = f.registerIds.join(', ');
		append(byType, f.typeId, ids === '' ? f.check : `${f.check} (${ids})`);
	}
	return byType;
}

/** ⭐ E3 (C4) — the candidate checks' findings, as the lane recorded them, read loosely. */
function findingsOf(lane: LaneRows): { typeId: string; typeName: string; check: string; registerIds: string[]; detail: string }[] {
	const findings = rec(authoringOf(lane).checks).findings;
	return (Array.isArray(findings) ? (findings as unknown[]) : []).map((f) => {
		const r = rec(f);
		return {
			typeId: str(r.typeId),
			typeName: str(r.typeName),
			check: str(r.check),
			registerIds: strs(r.registerIds),
			detail: str(r.detail)
		};
	});
}

/** ⭐⭐ Package L5 — D57 — the authoring floor as `lane/run.json` holds it, read as recorded: no state, evaluator or refusal inferred. */
function laneFloorOf(a: Record<string, unknown>): AuthoringSummary['laneFloor'] {
	const policies = Array.isArray(a.floor) ? (a.floor as unknown[]).map(rec) : [];
	return policies.map((p) => {
		const parts = Array.isArray(p.parts) ? (p.parts as unknown[]).map(rec) : undefined;
		return {
			policyId: str(p.policyId),
			state: str(p.state),
			evaluator: str(p.evaluator) || null,
			...(parts === undefined
				? {}
				: {
						parts: parts.map((q) => ({
							typeId: str(q.typeId),
							typeName: str(q.typeName),
							state: str(q.state),
							evaluator: str(q.evaluator) || null,
							refusals: strs(q.refusals)
						}))
					})
		};
	});
}

/** D79's positive authoring facts, kept apart from findings and from evidence of an acted step. */
function readCandidatePersonSteps(checks: unknown): NonNullable<AuthoringSummary['personSteps']> {
	const types = rec(checks).types;
	if (!Array.isArray(types)) return [];
	const personSteps: { typeId: string; typeName: string }[] = [];
	for (const value of types) {
		const type = rec(value);
		if (type.personStep !== true || type.leaf !== true || type.workDischarge !== 'HUMAN') continue;
		const typeId = str(type.typeId);
		const typeName = str(type.name);
		if (typeId.trim() !== '' && typeName.trim() !== '') personSteps.push({ typeId, typeName });
	}
	return personSteps;
}

/** ⭐ E3 (C4, C5) — half B's authoring, as the report states it; null in half A. */
function authoringSummary(ix: Index, lane: LaneRows, half: RunHalf): AuthoringSummary | null {
	if (half !== 'B') return null;
	const a = authoringOf(lane);
	const pwaId = str(a.pwaId) || null;
	const floor = pwaId === null ? [] : authoringFloorOf(ix, pwaId);
	const candidate = rec(a.candidate);
	const personSteps = readCandidatePersonSteps(a.checks);
	return {
		pwaId,
		candidate: {
			status: str(candidate.status) || null,
			hash: str(candidate.candidateHash) || null,
			detail: str(candidate.detail) || null
		},
		floor: floor.map((f) => ({
			policyId: f.policyId,
			state: f.state,
			...(f.parts === undefined ? {} : { parts: f.parts.map((p) => ({ typeId: p.typeId, typeName: p.typeName, state: p.state })) })
		})),
		// ⭐⭐ Package L5 — design D57 — and the floor as the lane recorded it, beside the store's.
		laneFloor: laneFloorOf(a),
		author: {
			configured: str(rec(a.authorModel).configured) || null,
			// ⭐ C3 — as the page's turn named it: the store records no author for a turn.
			resolved: str(rec(a.authorModel).resolved) || floor.find((f) => f.producer !== null)?.producer || null
		},
		reviewer: floor.find((f) => f.policyId === REASONING_REVIEW)?.evaluator ?? (str(a.reviewer) || null),
		// ⭐ The check of 241158f4, finding 1 — the hash ACCEPTED, as stage 1 reads it: never a refused acceptance's.
		acceptedHash: acceptedHashIn(a),
		// ⭐ R3-B F5 — and how an acceptance that got no answer went unanswered, which stage 1 reads too.
		unanswered: unansweredAcceptance(a),
		findings: findingsOf(lane).map(({ typeId: _typeId, ...f }) => f),
		...(personSteps.length === 0 ? {} : { personSteps }),
		caveats: HALF_B_CAVEATS
	};
}

/**
 * ⭐ THE RUN REPORT, its re-run manifest and the commands the manifest leaves out — from the archived stores' rows and the
 * lane's own files. `accountNames` are what the manifest's argv may not carry (`archive-scan.ts`). ⛔ Throws if the
 * manifest it built would be refused by the re-runner: a report whose manifest runs nothing must not be written.
 * ⛔ And throws on NO account name (`REG-F-545`), though the run holds no command to check: an empty list is never
 * reached silently.
 */
export function buildRunReport(
	store: StoreRows,
	lane: LaneRows,
	o: {
		readonly accountNames: readonly string[];
		readonly personExecution?: PersonExecutionReportContext;
		readonly continuation?: {
			readonly predecessor: PredecessorReport;
			readonly inherited: StoreRows;
			readonly pwaId: string;
			readonly undertakingId: string;
		} | undefined;
	}
): RunReportOutput {
	if (o.accountNames.length === 0)
		throw new Error('no account name was given, so the report and its manifest cannot be checked for it (REG-F-536)');
	const inherited = o.continuation?.inherited;
	if (inherited?.events.some((event, index) => JSON.stringify(event) !== JSON.stringify(store.events[index]))) {
		throw new Error('the reported archive does not preserve the event prefix of the inherited boundary');
	}
	const inheritedThrough = inherited?.events.at(-1)?.sequence;
	const policyAtBoot = rec(rec(rec(lane.boot).continuation).policyRevision);
	const policyId = str(policyAtBoot.policyId);
	const revision = int(policyAtBoot.revision);
	const bootPolicyRevision = o.continuation !== undefined && policyId !== '' && revision !== null && revision >= 0
		? { policyId, revision }
		: undefined;
	const problems = [...lane.problems];
	const ix = indexOf(store);
	if (lane.run === undefined) problems.push('lane/run.json is absent: the lane’s own record of each unit is not read');
	// ⭐ E3 — THE HALF THE RUN WAS, and in half B the PWA the lane authored into, whose units are read from it (C2).
	const half = halfOf(lane);
	const recordedUnits = laneUnits(lane.run);
	const undertakingId = o.continuation?.undertakingId ?? undertakingOf(ix, recordedUnits, problems);
	const replacementEvidence = replacementsOf(ix, undertakingId, problems,
		o.continuation === undefined ? undefined : { inheritedThrough });
	const replacements = replacementEvidence.map((edge) => edge.report);
	const successors = new Map(replacements.map((edge) => [edge.predecessorUnitId, edge.successorUnitId]));
	const { units: resolvedUnits, structure } = resolveUnits(
		ix, recordedUnits, problems, half, o.continuation?.pwaId ?? str(authoringOf(lane).pwaId), undertakingId, successors
	);
	const inheritedEvidence = new Set(inherited?.objects.filter((object) => object.objectType === 'EVIDENCE').map((object) => object.id));
	const units =
		inherited === undefined
			? resolvedUnits
			: resolvedUnits.map((unit) => ({ ...unit, evidence: unit.evidence.filter((evidence) => !inheritedEvidence.has(evidence.id)) }));
	const pairing = buildPairing(ix, units);
	// ⭐ E12's polish (fix2's F9) — the verdicts that speak, the latest per (unit, policy), and the history beside them.
	const verdicts = declaredVerdicts(ix, units);
	const declared = verdicts.filter((d) => d.supersededBy === null);
	const history = verdicts.filter((d) => d.supersededBy !== null);
	const demoDb = str(rec(rec(lane.boot).overlay).JPWB_DEMO_DB);
	if (demoDb === '')
		problems.push('lane/boot.json names no JPWB_DEMO_DB: no recorded path can be made relative to the workspace');
	const workspace = demoDb === '' || undertakingId === null ? null : workspaceDirectoryFor(demoDb, undertakingId);
	// An inherited subject must not hide a review newly requested or completed in the current lane.
	const inheritedAssessments = new Set(inherited?.objects.filter((object) => object.objectType === 'ASSURANCE_ASSESSMENT').map((object) => object.id));
	const currentPairing = inherited === undefined
		? pairing
		: { ...pairing, rows: pairing.rows.filter((row) => {
			const completion = ix.completionOf.get(row.assessmentId);
			return !inheritedAssessments.has(row.assessmentId) ||
				(completion !== undefined && (inheritedThrough === undefined || completion.sequence > inheritedThrough));
		}) };
	const inheritedExchangeIds = new Set(inherited?.objects.filter((object) => object.objectType === 'MODEL_EXCHANGE').map((object) => object.id));
	const currentCaptureLane = o.continuation === undefined ? lane : withCurrentCaptures(lane, o.continuation.predecessor.inheritedBoundary);
	const childrenOf = reportChildren(ix, successors);
	const personDecisions = personDecisionsOf(store, ix, units, undertakingId, o.personExecution);
	const selected = units.map((unit) => selectedPersonDecision(ix, unit, personDecisions.performed));
	const views = units.map((u, i): UnitView => {
		const view = { notCredited: personDecisions.notCredited, ...unitView(ix, u, units, currentCaptureLane, currentPairing, declared, history, childrenOf, successors,
			inherited === undefined ? undefined : { evidence: resolvedUnits[i]!.evidence, inheritedExchangeIds }) };
		const performedPersonDecision = selected[i];
		if (performedPersonDecision === undefined) return view;
		// Record Assurance moves the unit's assurance on, and the sponsor presses it on the page: the lane's rows hold nothing of it.
		return { ...view, performedPersonDecision, signOffAttempted: view.state?.assurance !== 'UNASSESSED' };
	});
	// ⭐ E12's polish (fix2's F10) — each unit composed of others, and the verdicts that speak the model reviewer made of it;
	// ⭐ R3-A F2 — and, apart from them, those a replay served it.
	const composites = views
		.filter((view) => view.children.length > 0)
		.map((view) => ({
			unit: view.unit.slug,
			reviews: view.declared.filter((d) => d.validatorId === DECLARED_REVIEW_VALIDATORS[0]).length,
			replayed: view.declared.filter((d) => d.validatorId === REPLAYED_DECLARED_REVIEW_VALIDATOR).length,
			// ⭐ P5 package B (F6) — what its reviews were given, and what their prompts showed of it, as its completion says it
			// (`workSeenOf`), its own words.
			seen: view.workSeen
		}));
	const endReason = str(rec(rec(lane.run).end).reason) || null;
	// ⛔ D4 — ~~every act the lane presses ends the run when it outlasts its bound~~ ⭐ E12's polish (fix3's F2): every act
	// the lane presses through `pressFormAction` (`phase7-operator.ts`) ends the run `allowance-exceeded` when it outlasts
	// its bound: a Begin & Execute, ⭐ E12's re-review F1 — a recovery act the rule pressed, and a sign-off act. So that end
	// names one of them. ⭐ `REG-D-112` (E3's review, finding 1) — but a half-B run whose AUTHORING outlasted its allowance
	// has no unit to name: that end is the turn's (`authoring-stopped`'s sibling), read from its own archive, `00-authoring`.
	const outlasted = (v: UnitView): boolean =>
		v.timedOut !== null || v.signOffOutlasted !== null || v.unit.lane?.recoveryOutlasted === true;
	if (endReason === 'allowance-exceeded' && views.length > 0 && !views.some(outlasted))
		problems.push(
			'lane/run.json ended allowance-exceeded, and names no unit whose Begin & Execute, recovery act or sign-off act outlasted its allowance'
		);
	// ⭐ The lead's delegated decision of 2026-10-15, to be registered (E3's polish; the confirm of 60c8a828) — THE
	// PHASES, whose cells stages 3 to 8 report: every unit after the root, which both halves put first; and THE ROOT
	// ITSELF when its type declares MODEL, as half B's agent may (the lane counts ~~its worst case~~ ⭐ one try's reserve before
	// its press, `rootLimitCheck`; `REG-D-114` (14), as amended 2026-10-16): its press runs a model, so its tries, reviews and exchanges are measured like any phase's.
	// ⛔ ~~Every root skipped by its place~~: a MODEL root that broke a stage read as intended. ⭑ §3.2's root declares
	// HUMAN and keeps its reading, in the whole run's stage 7.
	// ⭐ R3-B F6 (the lead's round-3 item 6) — AND A ROOT WHOSE TYPE CANNOT BE
	// READ FAILS CLOSED: measured as a phase, its cells reported, broke or not determined, each with why (`failedClosed`).
	// ⛔ Read as UNDECLARED, it was skipped by its place.
	const isRetired = (view: UnitView) => view.unit.object !== null && successors.has(view.unit.object.id);
	const current = views.filter((view) => !isRetired(view));
	const currentRoot = current[0];
	const rootUnreadable = currentRoot === undefined ? null : typeUnreadable(ix, currentRoot.unit);
	const phases = views.filter((v) => v !== currentRoot || rootUnreadable !== null || dischargeOf(ix, v.unit) === 'MODEL');
	// A root with no phase cell, and a unit retired by the recorded send-back, still own their lane's terminal timeout.
	const timedOutSignOffs = endReason === 'allowance-exceeded' ? views.filter((v) => v.signOffOutlasted !== null) : [];
	const stoppedSignOff = timedOutSignOffs.length === 1 ? timedOutSignOffs[0] : undefined;
	const signOffTimeout = stoppedSignOff?.signOffOutlasted;
	const stoppedUnitId = stoppedSignOff?.unit.object?.id;
	const terminalSignOff = stoppedSignOff !== undefined && stoppedUnitId !== undefined && signOffTimeout != null &&
		LOOP_SIGN_OFF_ACTS.some(([, act]) => act === signOffTimeout.act) &&
		(isRetired(stoppedSignOff) || !phases.includes(stoppedSignOff))
		? { unitId: stoppedUnitId, ...signOffTimeout }
		: undefined;
	const cellsOf = (v: UnitView): MatrixCell[] => {
		const cells = phaseCells(v, ix);
		if (v === currentRoot && rootUnreadable !== null) return failedClosed(cells, v.unit.slug, rootUnreadable);
		return isRetired(v) ? cells.filter((cell) => cell.stage !== '7') : cells;
	};
	const matrix: MatrixCell[] = [
		o.continuation === undefined ? stageOne(ix, half, lane) : stageOneContinued(o.continuation.inherited, o.continuation.pwaId),
		stageTwo(undertakingId, structure),
		stageSevenWhole(current, rootUnreadable),
		...phases.flatMap(cellsOf)
	];
	const counts = Object.fromEntries(CELL_VALUES.map((value) => [value, matrix.filter((c) => c.value === value).length]));
	const mode = str(rec(lane.run).mode) || str(rec(lane.boot).mode) || null;
	const startedAt = str(rec(lane.boot).startedAt) || null;
	const runNote =
		`phase7 run (${mode ?? 'mode unrecorded'}${startedAt ? ', started ' + startedAt : ''}): ordinals are completion order, ` +
		`not start order (REG-F-518); runs past the ${RECORDED_RUN_LIMIT}nd are counted in report.json, not listed (REG-F-517)`;
	const { manifest, excluded } = buildManifest(ix, units, lane, workspace, o.accountNames, runNote);
	const cellCounts = counts as Record<CellValue, number>;
	const findings = findingsByType(lane);
	// ⭐⭐ L17c-2 (row 33; the lead's §8.3 ruling 5, §8.4 ruling 15) — each round's asks of the Historian, read with the rule's reader.
	const historianAsks = historianAsksOfRun(ix, units);
	const loopStages = boundLoopStagesOf(ix, undertakingId);
	const recordedLoopRounds = loopRoundsOf(ix, loopStages, historianAsks);
	const stoppedStages = stoppedLoopStagesOf(ix, undertakingId, units, lane.run, recordedLoopRounds, inheritedThrough);
	const loopRounds = [...recordedLoopRounds, ...stoppedStages.rounds].sort((a, b) =>
		(ix.completionOf.get(a.openingAssessmentId)?.sequence ?? 0) - (ix.completionOf.get(b.openingAssessmentId)?.sequence ?? 0));
	const earlierAttemptReads = undertakingId === null ? [] : (store.earlierAttemptReads ?? []).filter(
		(read) => ix.byId.get(read.readerUnitId)?.state.undertakingId === undertakingId
	);
	// ⭐⭐ L17c-3 (row 13's end reading; the lead's §8.71 ruling 56, as §8.76 ruling 60 and §8.77 ruling 66 amend it) — what a run that ended `paused-for-person` paused for.
	const retainedSessions = retainedSessionsOfRun(loopRounds, replacements, lane.retainedSessions);
	const paused = pausedOf(lane.run);
	const report: RunReport = {
		tool: 'phase7/run-report',
		reportVersion: 1,
		basis: 'HEAD plus P7-2b',
		run: {
			mode,
			half,
			startedAt,
			endReason,
			...(terminalSignOff === undefined ? {} : { signOffTimeout: terminalSignOff }),
			withheld: withheldIn(lane.run, views),
			// ⭐⭐ L17c-3 (ruling 56) — left out, never null, for any end but `paused-for-person`, so the golden reports are byte for byte.
			...(paused === undefined ? {} : { paused }),
			...(o.continuation === undefined ? {} : { continuedFrom: o.continuation.predecessor }),
			...(bootPolicyRevision === undefined ? {} : { bootPolicyRevision }),
			pressOrder: pressOrderOf(lane.run),
			archiveRead: lane.archiveRead,
			archivesPresent: lane.archives.map((a) => a.name),
			events: store.events.length,
			objects: store.objects.length,
			contentRows: store.content === null ? null : store.content.length
		},
		answer: {
			// ⭐ `E12F` F10 — and the `REG-F-523` line where this run's declared verdicts carry no criterion result; ⭐ E12's polish
			// (fix2's F10) — and the UNIT_PURPOSE line where the model reviewer judged a unit composed of others.
			alwaysStated: [...ALWAYS_STATED, ...uncheckedCaveat(declared), ...unitPurposeCaveat(composites)],
			counts: cellCounts,
			open: matrix.filter((c) => c.value === null).length,
			measured: cellCounts['as intended'] + cellCounts.broke,
			brokeUnregistered: matrix.filter((c) => c.unregistered === true).length
		},
		matrix,
		units: views.map((v) => unitSummary(v, findings)),
		...(replacements.length === 0 ? {} : { replacements }),
		authoring: authoringSummary(ix, lane, half),
		pairing,
		reviewerCalls: buildReviewerCalls(ix, units, lane, problems, inherited),
		audit: buildAudit(ix, units, undertakingId, lane, inheritedThrough, replacementEvidence,
			{ rounds: loopRounds, stages: loopStages }, personDecisions),
		// ⭐⭐ L17c-2 (row 33) — left out, not emptied, where no round the stage records name holds an ask (ruling 15; the golden reports).
		...(retainedSessions.length === 0 ? {} : { retainedSessions }),
		...(loopRounds.length === 0 ? {} : { loopRounds }),
		...(stoppedStages.unlinked.length === 0 ? {} : { unlinkedLoopStageAttempts: stoppedStages.unlinked }),
		...(historianAsks.length === 0 ? {} : { historianAsks }),
		...(earlierAttemptReads.length === 0 ? {} : { earlierAttemptReads }),
		// ⭐ E3 — half B's declared verdicts are the agent's policies: each unit's, as instantiation copied them from its type.
		// ⭐ R3-B F3 (the lead's delegated decision of 2026-10-16, registered as REG-D-114 (16)) — ~~each unit's own list~~: THE
		// KERNEL'S DECLARED SET of each unit (`declaredPoliciesOf`), the set the lane counts its limit by (J1).
		declaredVerdicts: {
			expected:
				half === 'B'
					? units.reduce((n, u) => n + declaredPoliciesOf(ix, u).length, 0)
					: DECLARED_VERDICTS_EXPECTED,
			rows: declared,
			history
		},
		adjudication: {
			classes: ADJUDICATION_CLASSES,
			rows: pairing.rows.map((row) => adjudicationRow(ix, units, row, workspace, o.accountNames))
		},
		manifest: {
			commands: manifest.commands.length,
			excluded: excluded.length,
			ordinal:
				'completion order: the order the host recorded each run as finished, which is not the order it started them (REG-F-518)',
			unrecordedRuns: Object.fromEntries(phases.map((v) => [v.unit.slug, v.runs.unrecorded]))
		},
		problems
	};
	return {
		report,
		manifest,
		excluded: {
			tool: 'phase7/run-report',
			note:
				'Commands left out of command-manifest.json, each with why: an argument outside the workspace, or naming the ' +
				'account or an absolute path, cannot be written (REG-F-536), and leaves out ITS command, never the manifest.',
			excluded
		}
	};
}

// ── THE MARKDOWN ─────────────────────────────────────────────────────────────────────────────────────────────────────

const esc = (s: string): string => s.replaceAll('|', String.raw`\|`);

/** A cell as the tables print it: its value and ids — and a break no entry names yet, said so — or what it is owed to. */
function shown(c: MatrixCell | undefined): string {
	if (c === undefined) return '—';
	if (c.value === null) return `open: ${c.owedTo ?? ''}`;
	const ids = c.registerIds.join(', ');
	if (c.unregistered === true) return `${c.value} (${ids === '' ? '' : `${ids}; `}unregistered: P7-5 owes an entry)`;
	return ids === '' ? c.value : `${c.value} (${ids})`;
}

function headerLines(r: RunReport): string[] {
	const started = r.run.startedAt ? `, started ${r.run.startedAt}` : '';
	const signOffTimeout = r.run.signOffTimeout;
	const values = CELL_VALUES.map((v) => `${r.answer.counts[v]} ${v}`).join('; ');
	return [
		'# Phase 7 run report',
		'',
		`- **Basis:** ${r.basis}.`,
		`- **Run:** ${r.run.mode ?? 'mode unrecorded'}${started}; ended: ${r.run.endReason ?? 'unrecorded'}.`,
		...(signOffTimeout === undefined ? [] : [
			`- **Sign-off timeout (D4):** ${esc(signOffTimeout.unitId)}’s ${signOffTimeout.act} gave no answer within ${signOffTimeout.ms} ms.`
		]),
		// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3 — row 13's end reading (design D79; D81; the lead's §8.71 ruling 56, as §8.76 ruling 60 and §8.77 ruling 66 amend it) — and,
		// a run that ended `paused-for-person`, what it paused for (`pausedOf`), no period added; no line for any other end.
		...(r.run.paused === undefined ? [] : [`- **Paused for the person:** ${r.run.paused}`]),
		// ⭐ Package O (D24) — and, a run that ended `withheld`, each unit it never pressed or never signed off, in the lane's words, ⭐ L17c-7 — but
		// for a person's step that is completed since (`withheldIn`).
		...(r.run.withheld === null
			? []
			: [`- **Withheld (design D24):** ${r.run.withheld.map(withheldEntry).join('; ')}.`]),
		// ⭐ Package M (`REG-D-135` (2); design D6) — the order the lane pressed in, read from its record, never inferred.
		r.run.pressOrder === null
			? '- **Press order:** not recorded — a record made before package M, whose lane pressed the root first, then the phases in the tree’s order, and signed them off after.'
			: `- **Press order:** ${r.run.pressOrder.join(', ')} — as the lane recorded it (lane/run.json \`order.pressed\`).`,
		`- **Read from:** lane/archive/${r.run.archiveRead} (${r.run.events} events, ${r.run.objects} objects, ` +
			`${r.run.contentRows ?? 'no'} content rows).`,
		...continuationLines(r),
		'- **A "Yes" always states:**',
		...r.answer.alwaysStated.map((s) => `  - ${s}`),
		`- **Cells:** ${values}; ${r.answer.open} open. A "Yes" may count only the ${r.answer.measured} reached that could have failed.`,
		`- **Breaks no register entry names yet:** ${r.answer.brokeUnregistered}; P7-5 owes each an entry before it reports it.`
	];
}

function continuationLines(r: RunReport): string[] {
	const predecessor = r.run.continuedFrom;
	if (predecessor === undefined) return [];
	const revision = r.run.bootPolicyRevision;
	return [
		'- **Continued from:** ' + predecessor.predecessorId +
			(predecessor.startedAt === null ? '' : ', started ' + predecessor.startedAt) +
			'; ended ' + predecessor.endReason + ' at ' + predecessor.endedAt + '.',
		'- **Predecessor archive:** ' + predecessor.archiveRead + ' (available: ' + predecessor.archivesPresent.join(', ') + ').',
		'- **Current archives:** ' + r.run.archivesPresent.join(', ') + '. The inherited boundary is ' + predecessor.inheritedBoundary + '.',
		...(revision === undefined ? [] : [
			'- **Policy observed at current boot:** ' + revision.policyId + ', revision ' + revision.revision + '.'
		])
	];
}

function matrixLines(r: RunReport): string[] {
	// ⭐ E3 (C2) — the run's own phases: §3.2's four in half A, the agent's in half B. ⭐ The lead's delegated decision of
	// 2026-10-15, to be registered — read off the matrix, the units it holds cells for: a root that declares MODEL is one
	// (`buildRunReport`), never dropped by its place.
	const phases = r.units.map((u) => u.slug).filter((slug) => r.matrix.some((c) => c.row === slug));
	const at = (stage: StageId, row: string) => r.matrix.find((c) => c.stage === stage && c.row === row);
	return [
		'## The stage matrix (§1)',
		'',
		`| Stage | ${phases.join(' | ')} |`,
		`|---|${phases.map(() => '---').join('|')}|`,
		...PHASE_STAGES.map((s) => `| ${s} ${STAGES[s]} | ${phases.map((p) => esc(shown(at(s, p)))).join(' | ')} |`),
		'',
		'| Whole run | |',
		'|---|---|',
		...WHOLE_RUN_STAGES.map((s) => `| ${s} ${STAGES[s]} | ${esc(shown(at(s, WHOLE_RUN)))} |`),
		'',
		'### Why each cell reads as it does',
		'',
		...r.matrix.flatMap((c) => [`- **${c.stage} ${STAGES[c.stage]}, ${c.row}:** ${shown(c)}.`, ...c.basis.map((b) => `  - ${b}`)])
	];
}

/**
 * ⭐⭐ Package L5 — design D57 — `REG-D-149` (2), verbatim: what each run report discloses of the prompts it counts. ⚠ A copy of the
 * register's words; `verif/phase7-run-report.test.ts` reads them from the register and holds this to them.
 */
export const REG_D_149_2 =
	'No new measurement. The selected reviewer was measured on prompts of at most 31,867 characters (D52), so a prompt of 31,868 to 35,500 is untested. It is disclosed: in the qualification record\'s ACKNOWLEDGED line for the fingerprint the bound moves, and in each run report, which counts the reviews whose prompt passed 31,867.';

/** ⭐⭐ Package L5 — D57 — the reviewer-calls section's count of the prompts past what the reviewer was measured on. */
function untestedSizeLines(u: ReviewerCalls['untestedSizes']): string[] {
	const unread = u.initial - u.read;
	// S8786: kept - the lookahead rescans one digit run of String(v), at most 21 digits; toLocaleString would round fractions and respell exponents
	const n = (v: number): string => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
	const longestClause = u.longest === null ? '' : `; the longest, ${n(u.longest)} characters`;
	return [
		`- **Prompts longer than the ${n(u.measured)} characters the reviewer was measured on (design D57):** ${u.over} of the ` +
			`${plural(u.read, 'initial reviewer call', 'initial reviewer calls')} whose prompt the record holds` +
			`${longestClause}.`,
		...(unread > 0
			? [
					`  - ${plural(unread, 'initial reviewer call has', 'initial reviewer calls have')} no prompt the record holds, so ` +
						`${unread === 1 ? 'its length is' : 'their lengths are'} unknown.`
				]
			: []),
		`  - REG-D-149 (2), verbatim: *"${REG_D_149_2}"*`
	];
}

/**
 * ⭐⭐ Package L9 — design D64 (`REG-D-153`; the lead's addition) — beside the count of prompts past 31,867: of the same initial
 * calls, the prompts that list none of their answer's statements.
 */
function answerUnlistedLine(c: ReviewerCalls): string {
	return (
		`- **Prompts that list none of their answer's statements (D64; REG-D-153):** ${c.answerUnlistedPrompts} of the ` +
		`${plural(c.untestedSizes.read, 'initial reviewer call', 'initial reviewer calls')} whose prompt the record holds.`
	);
}

function unitLines(r: RunReport): string[] {
	const limit = r.reviewerCalls.limit;
	// ⭐ By the one rule (`runStanding`): ~~limit.under ? ', under it' : ', NOT under it'~~.
	// ⭐⭐ Package O's check, finding 4 (D27) — and against no limit where the record states none: ~~`of ${limit.limit}`~~, today's.
	let against = ', against no limit: this run’s record holds no read of one (design D27)';
	if (limit.limit !== null) {
		const standing = limit.total === null ? '' : `, ${runStanding(limit.total, limit.limit)}`;
		against = ` of ${limit.limit}${standing}`;
	}
	return [
		'## The units',
		'',
		...(r.run.half === 'B'
			? halfBUnitTable(r)
			: [
					'| # | Unit | Lifecycle | Assurance | Execution | Step | Tries | Evidence | Unrecorded runs |',
					'|---|---|---|---|---|---|---|---|---|',
					...r.units.map(
						(u) =>
							`| ${u.order} | ${u.slug} | ${u.state?.lifecycle ?? '—'} | ${u.state?.assurance ?? '—'} | ` +
							`${u.state?.execution ?? '—'} | ${u.step?.stepState ?? '—'} | ${u.tries.length} | ${u.evidence} | ` +
							`${u.runs.unrecorded ?? 'unknown'} |`
					)
				]),
		'',
		'## Reviewer calls — a lower bound',
		'',
		`- **Recorded:** ${r.reviewerCalls.recorded} (${r.reviewerCalls.noResponse} with no response, ` +
			`${r.reviewerCalls.retries} retries, ${r.reviewerCalls.repairs} repairs).`,
		...(r.reviewerCalls.inheritedRecorded === undefined ? [] : [
			'- **Recorded by lane:** ' + r.reviewerCalls.inheritedRecorded + ' inherited, ' + r.reviewerCalls.currentRecorded + ' current.'
		]),
		// ⭐⭐ Package L5 — design D57 (`REG-D-149` (2)) — and the prompts past what the reviewer was measured on.
		...untestedSizeLines(r.reviewerCalls.untestedSizes),
		// ⭐⭐ Package L9 — design D64 (`REG-D-153`; the lead's addition) — and beside them, the prompts that list none of their answer's
		// statements, after the 31,867 line and the lines under it.
		answerUnlistedLine(r.reviewerCalls),
		// ⭐⭐ Package Z2a — D51 — and beside them, the decision model's requests, where the record holds any.
		...(r.reviewerCalls.decisionModelRequests > 0
			? [
					`- **Decision-model requests (D51):** ${r.reviewerCalls.decisionModelRequests} — the decision model’s, beside the ` +
						'reviewer calls and never among them.'
				]
			: []),
		`- **The limit (design D8):** ${limit.prior ?? 'prior spend not given'} + ${limit.recorded} + ${limit.reserve} = ` +
			`${limit.total ?? '?'}${against}.`,
		// ⭐ E12's polish (fix2's F8; the lead's delegated decision of 2026-10-15, to be registered) — and the lane's own reads.
		`- **The lane's own reads of the limit, each before a paid act (design D8; E12F F2):** ${r.reviewerCalls.laneLimitChecks.length}.`,
		...r.reviewerCalls.laneLimitChecks.map(
			(c) => `  - ${c.unit}, before ${c.before}: ${limitFigures(c)}${c.allowed ? '' : refusedReadOf(c)}.`
		),
		// ⭐ `REG-D-114` (14), as amended 2026-10-16 — the reads' plain caveat (`LIMIT_CAVEAT`).
		`- **Caveat:** ${r.reviewerCalls.limitCaveat}`
	];
}

/**
 * ⭐ E3 (C5) — HALF B'S UNITS TABLE: half A's columns, and beside them whether a model ran for the unit and what the
 * candidate checks found on its type before Submit — so a trap's finding stands next to what the unit then did.
 */
function halfBUnitTable(r: RunReport): string[] {
	return [
		'| # | Unit | Title | Lifecycle | Assurance | Execution | Step | Tries | Model ran | Candidate findings |',
		'|---|---|---|---|---|---|---|---|---|---|',
		...r.units.map(
			(u) =>
				`| ${u.order} | ${u.slug} | ${esc(u.title)} | ${u.state?.lifecycle ?? '—'} | ${u.state?.assurance ?? '—'} | ` +
				`${u.state?.execution ?? '—'} | ${u.step?.stepState ?? '—'} | ${u.tries.length} | ${u.modelRan ? 'yes' : 'no'} | ` +
				`${esc(u.candidateFindings.join('; ') || 'none')} |`
		)
	];
}

/** ⭐ E3 (C4, C5) — half B's authoring section: the floor, the reviewer, the author, the accepted hash, the checks. */
function authoringLines(r: RunReport): string[] {
	const a = r.authoring;
	if (a === null) return [];
	return [
		'## Half B — the authoring (design §4 C1 to C5)',
		'',
		`- **The PWA:** ${a.pwaId ?? 'none'}; the candidate as last read: ${a.candidate.status ?? 'none'}` +
			`${inParens(a.candidate.detail)}, ${a.candidate.hash ?? 'no hash'}.`,
		`- **The authoring floor, as the store holds it:** ${a.floor.map(policyAndState).join(', ') || 'none'}.`,
		// ⭐ The review in parts, B6 — and its Reasoning Review by type: the complete part set of the round.
		`- **Its reasoning review, by type, as the store holds it:** ${a.floor.find((f) => f.policyId === REASONING_REVIEW)?.parts?.map(partAndState).join(', ') || 'no type'}.`,
		// ⭐⭐ Package L5 — design D57 (`REG-F-620`) — labelled by its source, as the floor the lane recorded is beside it.
		...laneFloorLines(a.laneFloor),
		`- **The reviewer:** ${a.reviewer ?? 'none recorded'}. **The author:** ${a.author.resolved ?? 'none recorded'} ` +
			`(configured: ${a.author.configured ?? 'unset'}).`,
		// ⭐ R3-B F5 — ~~${a.acceptedHash ?? 'none'}~~: with no answer, none RECORDED, and the server may still have accepted one.
		`- **The accepted hash:** ${a.acceptedHash ?? acceptedNone(a.unanswered)}.`,
		`- **The candidate checks (C4), recorded before Submit, refusing nothing (REG-D-110 (4)):** ` +
			`${plural(a.findings.length, 'finding', 'findings')}.`,
		...a.findings.map(
			(f) => `  - ${f.check} on "${f.typeName}"${idsInParens(f.registerIds)}: ${f.detail}.`
		),
		...(a.personSteps ?? []).map((step) => `  - Person step on "${esc(step.typeName.replace(/[\r\n]+/g, ' '))}".`),
		'- **Measured as they are, and disclosed:**',
		...a.caveats.map((c) => `  - ${c}`)
	];
}

/** ⭐⭐ Package L5 — design D57 — the authoring floor as `lane/run.json` holds it: each policy, then the review's parts and refusals. */
function laneFloorLines(floor: AuthoringSummary['laneFloor']): string[] {
	const review = floor.find((f) => f.policyId === REASONING_REVIEW);
	return [
		`- **The authoring floor, as the lane recorded it (lane/run.json):** ${floor.map(policyAndState).join(', ') || 'none recorded'}.`,
		...(review?.parts === undefined
			? []
			: [
					`- **Its reasoning review, by type, as the lane recorded it:** ${review.parts.map(partAndState).join(', ') || 'no type'}.`,
					...review.parts.flatMap((p) => p.refusals.map((s) => `  - "${p.typeName}" refused: ${s}`))
				])
	];
}

function pairingLines(r: RunReport): string[] {
	const byDesign = Object.entries(r.pairing.noModelAnswerByDesign)
		.map(([k, ids]) => `${ids.length} ${k}`)
		.join('; ');
	const counts = PAIRING_LABELS.map((l) => `${r.pairing.counts[l]} ${l}`).join('; ');
	return [
		'## The pairing (stage 8; REG-F-433)',
		'',
		r.pairing.rule,
		'',
		`- ${counts}.`,
		// ⭐⭐ X-2 — D36 — each call that timed out, whatever its review came to, and whether its retry answered (`TimedOutCalls`).
		`- Calls timed out — thrown with no reply at or past their tool’s bound (D34; REG-F-590): ${r.pairing.timedOut.calls}, of ` +
			`which run once more by a call that answered (REG-D-141 (2)): ${r.pairing.timedOut.retryAnswered}.`,
		`- No model answer by design: ${byDesign}.`,
		'',
		// ⭐ P7-6 B7 — and what joined each review to its calls: its run's token, or its subject alone.
		'| Assessment | Unit | Subject | State | Pairing | Joined by | Calls |',
		'|---|---|---|---|---|---|---|',
		...r.pairing.rows.map(
			(p) =>
				`| ${p.assessmentId} | ${p.unit ?? '—'} | ${p.subjectKind} ${p.subjectId ?? ''} | ${p.assessmentState} | ` +
				`${p.label}${inParens(p.refusal)} | ${p.joinedBy} | ${p.calls.join(', ')} |`
		)
	];
}

/** Who made a finding's Decision, or nothing where that is the operator or no Decision. */
const ofAuthority = (authority: string | undefined): string => authority === undefined ? '' : `; its Decision’s recorded authority is ${authority}`;

function auditLines(r: RunReport): string[] {
	return [
		'## The audit of hand acts (P7-3)',
		'',
		`${r.audit.forbiddenFound} forbidden act(s) found.`,
		'',
		'| Act | Forbidden | Verdict | In the log | POSTed |',
		'|---|---|---|---|---|',
		...r.audit.acts.map(
			(a) => `| ${a.act} | ${a.forbidden ? 'yes' : 'no'} | ${a.verdict} | ${a.found.length} | ${a.posted ?? 'unknown'} |`
		),
		'',
		...r.audit.acts.flatMap((a) => [
			...a.found.map(
				(f) => `- ${a.act}: event ${f.sequence} ${f.eventType} on ${f.aggregateId}${inParens(f.unit)}: ${f.why}${ofAuthority(f.authority)}.`
			),
			...(a.note ? [`- ${a.act}: ${a.note}.`] : [])
		]),
		...r.audit.expected.map((e) => `- Expected: ${e.act} ×${e.count} — ${e.note}.`)
	];
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2 — row 33 (the lead's §8.4 ruling 16, §8.5 ruling 18) — an ask's recommended act as the table shows it: `—` where
 * it recommended none; otherwise the action, then whether a reason was given (`with a reason`, or `with no reason`). ⛔ Never the reason's words (ruling 18).
 */
function askedAct(a: HistorianAskRow): string {
	const act = a.recommendedControlAction;
	if (act === null) return '—';
	return `${act.action}, ${act.reasonGiven ? 'with a reason' : 'with no reason'}`;
}

/**
 * ⭐⭐ L17c-2 — row 33 (the lead's §8.3 ruling 5, §8.4 ruling 16, §8.5 ruling 18) — the rule's reading of a round's asks, in one line naming its case's
 * code, so a reader can match it to the page's case. The Historian's request for the sponsor's decision says whether its latest ask gave a reason (a
 * reason its assessment's completion holds, or none), never the reason's words (ruling 18). ⛔ It says the sponsor decides, never that the run paused
 * (ruling 5); it does not print the page's statement, since the report does not read the missing step-back (ruling 16).
 */
function askReadingLine(round: HistorianAsksOfRound): string {
	const head = `- ${round.unit ?? '—'}, round ${round.round}: `;
	const { reading } = round;
	if (reading.kind === 'CONCLUDED') return `${head}the Historian concluded (CONCLUDED).`;
	if (reading.kind === 'ASK_HISTORIAN_AGAIN') return `${head}the Historian did not conclude; the rule asks it once more (ASK_HISTORIAN_AGAIN).`;
	if (reading.because === 'NOT_CONCLUDED_TWICE')
		return `${head}the Historian did not reach a judgment of the loop twice; the sponsor decides (NOT_CONCLUDED_TWICE).`;
	const given = round.asks.at(-1)?.recommendedControlAction?.reasonGiven === true;
	return `${head}the Historian asks for the sponsor’s decision${given ? ', with a reason its assessment’s completion holds' : ', and gave no reason'}; the sponsor decides (REQUEST_HUMAN_DECISION).`;
}

/**
 * ⭐⭐ L17c-2 — row 33 (the lead's §8.3 ruling 5, §8.4 rulings 15 and 16) — THE HISTORIAN'S ASKS, BY ROUND: a table of each round's asks, one row each, in
 * the order the stage records first name the round and the log's order within it — its record and status, or `none`; its assessment and state, or `—`;
 * whether it concluded; the act it recommended — then one line per round giving the rule's reading of them. ⭑ A ruling 3 sentence is not printed: the
 * table's `none` and `no` say it (ruling 16).
 */
function historianAskLines(rounds: readonly HistorianAsksOfRound[]): string[] {
	return [
		'## The Historian’s asks, by round (D73)',
		'',
		'| Unit | Round | Ask | Record | Assessment | Concluded | Recommended act |',
		'|---|---|---|---|---|---|---|',
		...rounds.flatMap((round) =>
			round.asks.map(
				(a, i) =>
					`| ${round.unit ?? '—'} | ${esc(round.round)} | ${i + 1} | ` +
					`${a.record === null ? 'none' : esc(`${a.record.artifactId}, ${a.record.status}`)} | ` +
					`${a.assessment === null ? '—' : esc(`${a.assessment.id}, ${a.assessment.state ?? '—'}`)} | ` +
					`${a.concluded ? 'yes' : 'no'} | ${esc(askedAct(a))} |`
			)
		),
		'',
		...rounds.map(askReadingLine)
	];
}

function loopStageAttemptLine(attempt: LoopStageAttempt): string {
	const checked = attempt.limitCheck;
	const prefix = `lane sign-off ${attempt.laneSignOffRound}: `;
	switch (attempt.outcome) {
		case 'limit-denied':
			return prefix + `the assurance stage was not pressed: with it the reviewer calls could have come to ${checked.total}, and the limit is ${checked.limit}`;
		case 'refused': return prefix + 'the assurance-stage press was refused';
		case 'error': return prefix + 'the assurance-stage press answered with an error';
		case 'answered-without-success': return prefix + 'the assurance-stage press answered without success';
		case 'unanswered':
			return prefix + 'the assurance-stage press was unanswered' +
				(attempt.timedOutAfterMs === null ? '' : ` within ${attempt.timedOutAfterMs} ms`) +
				(attempt.requestFailureRecorded ? '; a request failure is recorded' : '');
	}
}

function unlinkedLoopStageLines(attempts: readonly UnlinkedLoopStageAttempt[]): string[] {
	return ['## Unlinked loop stage stops (D81)', '', ...attempts.map((attempt) =>
		'- Unit ' + esc(attempt.unitId ?? attempt.unit) + ', ' + loopStageAttemptLine(attempt.stageAttempt) +
		'; the record does not show which rejected round it belongs to, so no round and no way back is inferred.')];
}

function loopRoundLines(rounds: readonly LoopRound[]): string[] {
	return [
		'## Rejected sign-off rounds (D81)',
		'',
		...rounds.flatMap((round) => [
			'- Unit ' + esc(round.unitId) + ', opening assessment ' + esc(round.openingAssessmentId) +
				'. Rejecting assessments: ' + esc(round.rejectingAssessmentIds.join(', ')) + '.',
			...(round.stageAttempt === undefined ? [] : ['  - ' + loopStageAttemptLine(round.stageAttempt) + '; no verified stage artifact is recorded.']),
			...round.records.map((record) => '  - ' + esc(record.part + ' ' + record.artifactId + ' ' + record.status) +
				(record.chapterCheck === undefined ? '' : ', chapter check ' + record.chapterCheck) +
				(record.targetUnitId === undefined ? '' : ', names ' + esc(record.targetUnitId)) + '.'),
			...round.historian.map((ask) => '  - Historian assessment ' +
				(ask.assessment === null ? 'unavailable' : esc(ask.assessment.id + ' ' + (ask.assessment.state ?? 'unavailable'))) +
				', ' + esc(askedAct(ask)) + '.'),
			...round.recurrences.map((recurrence) => '  - ' + esc(recurrence.code + ' ' + recurrence.id) +
				', on ' + esc(recurrence.assessmentId) +
				(recurrence.evidenceIds.length === 0 ? '' : ', citing ' + esc(recurrence.evidenceIds.join(', '))) + '.'),
			...(round.wayBack === undefined ? [] : ['  - Decision ' + esc(round.wayBack.decisionId) + ' ' +
				round.wayBack.act + ' recorded ' + (round.wayBack.successorUnitId === undefined
					? 'a reset of this unit' : 'its replacement with ' + esc(round.wayBack.successorUnitId)) + '.' +
				(round.wayBack.targetUnitId === undefined ? '' : ' Work sent back to ' + esc(round.wayBack.targetUnitId) + '.'),
				...(round.wayBack.replacements ?? []).map((replacement) => '    - ' +
					esc(replacement.predecessorUnitId) + ' was replaced by ' + esc(replacement.successorUnitId) + '.')]),
			...(round.laterAcceptance === undefined ? [] : ['  - Unit ' + esc(round.laterAcceptance.unitId) + ' was accepted later. Satisfying ' +
				(round.laterAcceptance.assessmentIds.length === 1 ? 'assessment ' : 'assessments: ') + esc(round.laterAcceptance.assessmentIds.join(', ')) + '.'])
		])
	];
}


function adjudicationLine(a: AdjudicationRow): string {
	let truth = '—';
	if (a.groundTruth?.kind === 'command') {
		const timedOut = a.groundTruth.timedOut ? ', timed out' : '';
		truth = `exit ${a.groundTruth.exitCode ?? 'none'}${timedOut}: ${a.groundTruth.argv.join(' ')}`;
	} else if (a.groundTruth?.kind === 'work product') truth = `bytes ${a.groundTruth.bytes?.contentHash ?? '—'}`;
	const faulted = a.verdict.criteria.filter((c) => c.result !== 'MET').map((c) => `${c.criterionId} ${c.result}`);
	const account = a.account ? `${a.account.exchangeId} (${a.account.parse})` : '—';
	return (
		`| ${a.assessmentId} | ${a.unit ?? '—'} | ${a.subject.kind} | ${esc(truth)} | ${account} | ` +
		`${a.verdict.state}, ${a.verdict.pairing} | ${esc(faulted.join(', ') || 'none')} | |`
	);
}

/**
 * ⭐ E2 — one declared verdict's line: its answers counted, whether its verdict follows from them, and its value. ⭐ `JAN-EXEC` Phase 7, package L17c-7 (D79,
 * amended 2027-01-01) — and why, where that is not as intended: nowhere else does the table's reader see it of a verdict that another took the place of.
 */
function declaredLine(d: DeclaredVerdict): string {
	let follows = '—';
	if (d.followsFromAnswers !== null) follows = d.followsFromAnswers ? 'yes' : 'no';
	// ⭐ E12's polish (fix2's F9) — a superseded verdict is history: its value said, and the verdict that superseded it.
	const why = d.value === 'as intended' ? '' : ': ' + d.basis.map((reason) => reason.replace(d.policyId + ': ', '')).join('; ');
	const value = d.value + why + (d.supersededBy === null ? '' : `; history: superseded by ${d.supersededBy}`);
	return (
		`| ${d.assessmentId} | ${d.unit ?? '—'} | ${d.policyId} | ${d.state} | ${d.criteria.answered} of ${d.criteria.declared ?? 'an unknown number'} | ` +
		`${follows} | ${esc(value)} |`
	);
}

function verdictLines(r: RunReport): string[] {
	const unrecorded = Object.entries(r.manifest.unrecordedRuns)
		.map(([u, n]) => `${u} ${n ?? 'unknown'}`)
		.join('; ');
	const history = r.declaredVerdicts.history;
	return [
		// ⭐ E2 (design B8) — ~~"each vacuous by construction"~~: each read from its recorded criterion results. ⭐ E12's polish
		// (fix2's F9) — the count is of the verdicts that speak; each one superseded is listed under the verdict that superseded it.
		`## The declared verdicts (P7-4g) — ${r.declaredVerdicts.rows.length} of ${r.declaredVerdicts.expected}, each read from its recorded criterion results` +
			(history.length === 0
				? ''
				: `; ${plural(history.length, 'verdict', 'verdicts')} superseded, each listed as history beside the one that superseded it (REG-D-112 (a))`),
		'',
		'| Assessment | Unit | Policy | State | Criteria answered | Follows from its answers | Value |',
		'|---|---|---|---|---|---|---|',
		...r.declaredVerdicts.rows.flatMap((d) => [
			declaredLine(d),
			...history.filter((h) => h.supersededBy === d.assessmentId).map(declaredLine)
		]),
		'',
		'## The adjudication table’s rows (P7-4f) — classification left for a person',
		'',
		`Classes: ${r.adjudication.classes.join('; ')}.`,
		'',
		'| Assessment | Unit | Subject | Ground truth | Account | Verdict | Faulted criteria | Classification |',
		'|---|---|---|---|---|---|---|---|',
		...r.adjudication.rows.map(adjudicationLine),
		'',
		'## The per-command re-run manifest (P7-4d)',
		'',
		`- ${r.manifest.commands} command(s) in command-manifest.json; ${r.manifest.excluded} left out, each with why, in ` +
			'command-manifest.excluded.json.',
		`- The ordinal: ${r.manifest.ordinal}.`,
		`- Captured runs that became no evidence, by phase: ${unrecorded}.`
	];
}

function earlierAttemptReadLines(reads: readonly EarlierAttemptReadReceipt[]): string[] {
	const codeId = (id: string): string => '`' + JSON.stringify(id).slice(1, -1).replaceAll('`', '\\u0060') + '`';
	return [
		'## Earlier-attempt reads',
		'',
		...reads.map((read) =>
			`- ${codeId(read.readerUnitId)}, attempt ${codeId(read.attemptKey)}, read ${read.ordinal} (try ${read.try}): ` +
			`${read.unitId === null ? 'unknown unit' : codeId(read.unitId)}, part ${read.part} of ${read.parts}, ` +
			`${read.outcome}, ${read.sha256} (${read.chars} characters)`
		)
	];
}

/** Row 26 draft: role beside its PWU owner or round owner, without session names, contents or opening claims. */
function retainedSessionLines(owners: readonly RetainedSessionOwner[]): string[] {
	return [
		'## Retained sessions, by owner',
		'',
		'| Role | Unit owner | Round owner |',
		'|---|---|---|',
		...owners.map((owner) => owner.role === 'executor'
			? `| ${owner.role} | ${esc(owner.ownerId)} | — |`
			: `| ${owner.role} | — | ${esc(owner.ownerId)} |`)
	];
}

/** ⭐ The report as a person reads it — the same facts as report.json, nothing added. */
export function renderMarkdown(r: RunReport): string {
	return [
		...headerLines(r),
		'',
		...matrixLines(r),
		'',
		// ⭐ E3 (C5) — half B's authoring, after the matrix whose stage 1 it measured; nothing in half A.
		...(r.authoring === null ? [] : [...authoringLines(r), '']),
		...unitLines(r),
		'',
		...(r.replacements === undefined ? [] : [
			'## Replaced units',
			'',
			...r.replacements.map((edge) => {
				const decision = edge.decisionId === null ? '' : ` (Decision ${edge.decisionId})`;
				const origin = edge.origin === undefined ? '' : ` [${edge.origin === 'unknown' ? 'origin unknown' : edge.origin}]`;
				return `- ${edge.predecessorUnitId} superseded by ${edge.successorUnitId}${decision}${origin}`;
			}),
			''
		]),
		...pairingLines(r),
		'',
		...auditLines(r),
		'',
		// ⭐⭐ L17c-2 (row 33; the lead's §8.3 ruling 5, §8.4 ruling 16) — the Historian's asks, by round, after the audit of hand acts and before the
		// declared verdicts; nothing where no round holds an ask.
		...(r.retainedSessions === undefined ? [] : [...retainedSessionLines(r.retainedSessions), '']),
		...(r.loopRounds === undefined ? [] : [...loopRoundLines(r.loopRounds), '']),
		...(r.unlinkedLoopStageAttempts === undefined ? [] : [...unlinkedLoopStageLines(r.unlinkedLoopStageAttempts), '']),
		...(r.historianAsks === undefined ? [] : [...historianAskLines(r.historianAsks), '']),
		...(r.earlierAttemptReads === undefined ? [] : [...earlierAttemptReadLines(r.earlierAttemptReads), '']),
		...verdictLines(r),
		'',
		'## Problems with the inputs',
		'',
		...(r.problems.length === 0 ? ['None.'] : r.problems.map((p) => `- ${p}`)),
		''
	].join('\n');
}
