// ⭐⭐ `JAN-EXEC` Phase 7 P7-6R, fix A3 (`P76F-A`; `docs/_working/DESIGN-the-stopped-unit-recovery.md` RD4; `REG-D-104` (1);
// `REG-D-105` (3)) — WHAT AUTHORISES A PERSON'S CHOICE ON A WAITING UNIT, CITED IN ITS DECISION.
//
// RD4: *"The authorising policy is the ruling itself, cited in the rationale's template. No policy object exists for a
// person's re-run, and the record says so rather than inventing one."*
// ⛔ THE FIRST BUILD RECORDED THE TYPED TEXT ALONE. Its Decision's `authority` is the person (a HUMAN actor, `REG-F-014`), but
// what AUTHORISED the act was named nowhere — and a reader looking for the governing policy found none and no sentence
// saying so, which reads as a policy missing rather than one that does not exist. So each Decision's rationale is now the
// person's own words, VERBATIM, then one fixed citation per act: the ruling, and the statement that no policy object
// authorises the choice.
// ⭑ A MODULE OF ITS OWN, WITH NO IMPORTS, so the page's end-to-end specs can pin the exact citation the server writes
// without loading the engine.

/**
 * ⭐ The ruling's three acts, as `REG-D-104` (1) names them — the clause every citation below opens with.
 * ⛔ `P76F-D` D1 — ~~"a work unit whose review refused it"~~: the ruling's subject is a REFUSED unit (its question: *"how
 * should a refused (stopped) work unit be recovered?"*; the register's own heading: *"a refused work unit waits for a
 * person …"*), and a unit a floor policy other than the review refused is one — its review passed it. Opening that
 * unit's citation with "whose review refused it" put a false clause on its Decision's permanent record.
 */
const RULING =
	'Authority: the sponsor’s ruling REG-D-104 (1) — a refused work unit waits for a person, who re-runs its review, re-runs its work with the findings, or abandons it';

/** ⭐ RE-RUN THE REVIEW — `REG-D-104` (1), and `REG-D-105` (3), which offers it only after a review that did not conclude. */
export const RERUN_REVIEW_CITATION =
	`${RULING}; and REG-D-105 (3), which offers a re-run of the review only after a review that did not conclude. ` +
	'No policy object authorises a person’s re-run, and none is cited: the ruling is the authority (DESIGN-the-stopped-unit-recovery.md RD4).';

/**
 * ⭐ RE-RUN THE WORK AFTER A REVIEW THAT CONCLUDED — against the work, or escalated: `REG-D-104` (1), and `REG-D-105` (3),
 * which keeps it then (its question named both, *"REJECTED or ESCALATED"*).
 */
export const RERUN_WORK_AFTER_CONCLUDED_CITATION =
	`${RULING}; and REG-D-105 (3), which keeps a re-run of the work, with the findings, after a review that concluded against the work. ` +
	'No policy object authorises a person’s re-run, and none is cited: the ruling is the authority (DESIGN-the-stopped-unit-recovery.md RD4).';

/**
 * ⭐⭐ `P76F-C` C5 — RE-RUN THE WORK AFTER A REVIEW THAT DID NOT CONCLUDE: `REG-D-104` (1) ALONE. ⛔ It cited `REG-D-105` (3)'s
 * clause for a concluded review on EVERY re-run of the work — a false citation on the Decision's permanent record, since
 * (3) rules only what follows a review that concluded, and the three choices after one that did not are (1)'s own.
 */
export const RERUN_WORK_AFTER_NOT_CONCLUDED_CITATION =
	`${RULING}. REG-D-105 (3) rules only what follows a review that concluded against the work; after a review that did not conclude, this ruling alone authorises re-running the work. ` +
	'No policy object authorises a person’s re-run, and none is cited: the ruling is the authority (DESIGN-the-stopped-unit-recovery.md RD4).';

/**
 * ⭐⭐ `P76F-D` D1 — RE-RUN THE WORK AFTER A REFUSAL BY A FLOOR POLICY OTHER THAN THE REVIEW: `REG-D-104` (1) ALONE.
 * ⛔ Such a stop (`RESOLVE_OTHER_FLOOR_FINDINGS`: the Reasoning Review SATISFIED, a deterministic floor policy refusing the
 * work) was filed as a review that CONCLUDED, so its re-run of the work cited (3)'s clause *"after a review that concluded
 * against the work"* — on the Decision's permanent record, of a review that concluded FOR the work. (3) rules only what
 * follows a review that concluded against the work; what follows another policy's refusal is (1)'s own.
 */
export const RERUN_WORK_AFTER_FLOOR_FINDING_CITATION =
	`${RULING}. REG-D-105 (3) rules only what follows a review that concluded against the work; after a refusal by a floor policy other than the review, this ruling alone authorises re-running the work. ` +
	'No policy object authorises a person’s re-run, and none is cited: the ruling is the authority (DESIGN-the-stopped-unit-recovery.md RD4).';

/**
 * ⭐⭐ `P76F-D` D1 — WHAT A RE-RUN OF THE WORK FOLLOWS, as far as its citation turns on it: a review that concluded (against
 * the work, or escalated), a review that did not conclude, or a refusal by a floor policy other than the review.
 * ~~⭑ A boolean, not the stop's kind~~ ⛔ A boolean held two answers, so the third — a floor finding — was cited as one of
 * them. ⭑ A union DECLARED HERE, not the stop's kind imported (`stopped-unit-recovery.ts`, `RefusalKind`): this module
 * keeps no import, since the e2e specs load it bare. The caller maps its stop's kind (`rerunWorkAfterOf`).
 */
export type RerunWorkAfter = 'CONCLUDED_REVIEW' | 'UNCONCLUDED_REVIEW' | 'FLOOR_FINDING';

/** The citation of each, one per entry — the record a missing case would not compile without. */
const RERUN_WORK_CITATIONS: Readonly<Record<RerunWorkAfter, string>> = {
	CONCLUDED_REVIEW: RERUN_WORK_AFTER_CONCLUDED_CITATION,
	UNCONCLUDED_REVIEW: RERUN_WORK_AFTER_NOT_CONCLUDED_CITATION,
	FLOOR_FINDING: RERUN_WORK_AFTER_FLOOR_FINDING_CITATION
};

/**
 * ⭐ `P76F-C` C5 — THE CITATION OF THE RE-RUN OF THE WORK BEING RECORDED: the clause that applies to its stop. ⭐ `P76F-D` D1 —
 * of three, by what the re-run follows (`RerunWorkAfter`).
 */
export function rerunWorkCitation(after: RerunWorkAfter): string {
	return RERUN_WORK_CITATIONS[after];
}

/**
 * ⭐ ABANDON A WAITING UNIT — `REG-D-104` (1) alone: `REG-D-105` (3) rules which RE-RUNS are offered, and abandonment is
 * offered after every refusal. ⚠ Only for a unit WAITING after a refusal; abandoning any other unit is the S-1 path, whose
 * rationale is what the person gave and nothing more.
 */
export const ABANDON_FROM_WAITING_CITATION =
	`${RULING}. ` +
	'No policy object authorises a person’s choice to abandon a waiting unit, and none is cited: the ruling is the authority, and this Decision is the one AbandonPwu requires (DESIGN-the-stopped-unit-recovery.md RD4).';

/**
 * ⭐⭐ `E12F` F3 — RE-RUN THE DECLARED REVIEWS THAT DID NOT CONCLUDE: `REG-D-112` (a), which applies `REG-D-104` (1)'s re-run
 * of a review that did not conclude — and `REG-D-105` (3)'s rule for it — to a unit's DECLARED reviews: only those whose
 * latest verdict is INCONCLUSIVE, each a new assessment, the old one kept; a declared REJECTED is not re-reviewed
 * (`REG-D-111` (1)). ⚠ A unit UNDER ASSURANCE, not one waiting after a refused step: its own clause.
 * ⛔ E12's re-review F2 — ~~"the sponsor's ruling `REG-D-112` (a)"~~: `REG-D-112` is a DECISION delegated under the
 * sponsor's `REG-D-109` and flagged for the sponsor's confirmation, not a sponsor's ruling, and the citation says so: it is
 * written into each declared re-run's Decision, a permanent, append-only record (`P76F-C` C5's and `P76F-D` D1's class).
 */
export const RERUN_DECLARED_REVIEWS_CITATION =
	'Authority: REG-D-112 (a), a decision delegated under the sponsor’s REG-D-109 and flagged for the sponsor’s confirmation — a declared review that did not conclude may be re-run, by the person, as a review that did not conclude is re-run under REG-D-104 (1); and REG-D-105 (3), which offers a re-run only after a review that did not conclude: only the declared reviews whose latest verdict is INCONCLUSIVE are re-run, each a new assessment, the old one kept, and a declared REJECTED is not re-reviewed. ' +
	'No policy object authorises a person’s re-run, and none is cited: REG-D-112 (a) is the authority (DESIGN-the-stopped-unit-recovery.md RD4).';

/**
 * ⭐ `E12F` F3 — WHAT THE PERSON MUST TYPE to re-run a unit's declared reviews: the choice is their Decision, and its
 * rationale the only part a later reader can learn WHY from — RD4's rule, for a unit under assurance.
 */
export const DECLARED_RERUN_RATIONALE_REQUIRED =
	'Re-running the declared reviews that did not conclude is recorded as your Decision: say why, in your own words — the rationale is required (REG-D-112 (a); DESIGN-the-stopped-unit-recovery.md RD4).';

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L16 — design D71 (`REG-D-163` (2); `REG-F-640`) — WHAT AUTHORISES A PERSON'S RE-RUN OF THE WORK A UNIT'S
 * DECLARED REVIEWS REJECTED: the sponsor's ruling, which ratifies canon's one way back; cited after the person's own words.
 */
export const RERUN_REJECTED_WORK_CITATION =
	'Authority: the sponsor’s ruling REG-D-163 (2) — a unit its declared reviews reject can have its work re-run, in place, with their findings, by the one way back canon gains: out of a rejected declared assurance back to planning (UNDER_ASSURANCE -> PLANNED, SUCCEEDED -> PLANNED, REJECTED -> UNASSESSED), this Decision naming the rejecting verdicts. ' +
	'No policy object authorises a person’s re-run, and none is cited: the ruling is the authority (design D71).';

/** ⭐⭐ Package L16 — D71 — what the person must type: the re-run is their Decision, and its rationale the one part that says why. */
export const REJECTED_RERUN_RATIONALE_REQUIRED =
	'Re-running the work its declared reviews rejected is recorded as your Decision: say why, in your own words — the rationale is required (REG-D-163 (2); DESIGN-the-stopped-unit-recovery.md RD4).';

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17a — design D72 (`REG-D-166` (1); `REG-F-643`) — WHAT AUTHORISES A PERSON'S SENDING OF THE WORK BACK TO AN
 * EARLIER UNIT, BY REPLACEMENT: the sponsor's ruling; cited after the person's own words.
 */
export const REPLACE_REACHED_WORK_CITATION =
	'Authority: the sponsor’s ruling REG-D-166 (1) — a defect a later check finds goes back to the unit that made it, by replacement: that unit and every started unit its work reached are replaced by new units of their types, each old one superseded and kept on record with a link to its successor (design D72). ' +
	'No policy object authorises a person’s replacement, and none is cited: the ruling is the authority (design D72).';

/** ⭐⭐ Package L17a — D72 — what the person must type: sending the work back is their Decision, and its rationale the one part that says why. */
export const SEND_BACK_RATIONALE_REQUIRED =
	'Sending the work back to an earlier unit is recorded as your Decision: say why, in your own words — the rationale is required (REG-D-166 (1); DESIGN-the-stopped-unit-recovery.md RD4).';

/**
 * ⭐ THE DECISION'S RATIONALE: the person's typed text, VERBATIM, a blank line, then the act's citation. ⛔ Nothing in the
 * typed text is altered — not its line breaks, not its punctuation — so the reason a person gave is the reason recorded.
 */
export function decisionRationale(typed: string, citation: string): string {
	return `${typed}\n\n${citation}`;
}

/** D73/D79: the server's finding, distinct from the sponsor's typed rationale. */
export const SPONSOR_MISSING_STEP_BACK =
	'At the time of the sponsor’s Decision, the required step-back was not recorded for this rejected round.';
