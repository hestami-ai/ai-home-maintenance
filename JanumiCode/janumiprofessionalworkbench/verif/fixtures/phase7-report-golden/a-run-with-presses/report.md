# Phase 7 run report

- **Basis:** HEAD plus P7-2b.
- **Run:** paid, started 2026-10-09T12:00:00.000Z; ended: complete.
- **Press order:** not recorded — a record made before package M, whose lane pressed the root first, then the phases in the tree’s order, and signed them off after.
- **Read from:** lane/archive/06-final (150 events, 62 objects, 16 content rows).
- **A "Yes" always states:**
  - REG-F-510: each unit's instruction states the Undertaking's intended product and objective (D61); whether the PWA's own prompts name the product stays the candidate checks' record (namesProduct).
  - REG-F-521: the executor's commands run unconfined: each runs as the server's user and can read or change what that account can; the paid runs accept it (REG-D-102 (3), REG-D-151 (2)).
  - REG-D-222: the decision model's client accepts Ollama 0.40.15, the server version the reviewer was measured with, and every later version, which the sponsor accepted without re-measurement (REG-D-152 for 0.40.16); REG-F-608 measured scores moving between two earlier server versions, and each request records the version that served it.
  - REG-D-153: a work product's review whose prompt, listing every statement, would pass a bound lists none of the answer's statements and asks the decision model none of them; the reviewer reads the answer itself, its indications covering the checks and the producer's account; the sponsor accepted this without re-measurement.
  - UNIT_PURPOSE framing: the declared reviews of a unit composed of others (root: 2) were made in it — the unit’s own purpose, judged over the work it and every unit below it produced (REG-D-111 (2)) — and no reviewer-qualification case measures it: every declared case is in the PRODUCING_PROMPT framing.
- **Cells:** 26 as intended; 0 broke; 0 not reached; 0 vacuous by construction; 1 not measured in this half; 4 open. A "Yes" may count only the 26 reached that could have failed.
- **Breaks no register entry names yet:** 0; P7-5 owes each an entry before it reports it.

## The stage matrix (§1)

| Stage | requirements | design | implementation | end-to-end |
|---|---|---|---|---|
| 3 Run each phase | as intended | as intended | as intended | as intended |
| 4 Evidence and review | as intended | as intended | as intended | as intended |
| 5a The floor | as intended | as intended | as intended | as intended |
| 5b Declared policies | as intended | as intended | as intended | as intended |
| 6 The product | open: P7-4a, P7-4b and P7-4c | open: P7-4a, P7-4b and P7-4c | open: P7-4a, P7-4b and P7-4c | open: P7-4a, P7-4b and P7-4c |
| 7 Completion | as intended | as intended | as intended | as intended |
| 8 The record | as intended | as intended | as intended | as intended |

| Whole run | |
|---|---|
| 1 Build and publish | not measured in this half |
| 2 Create the Undertaking | as intended |
| 7 Completion | as intended |

### Why each cell reads as it does

- **1 Build and publish, whole run:** not measured in this half.
  - the PWA "CLI Product Realization" is PUBLISHED, typed by the operator
  - the authoring floor and the publish gate are half B (P7-7): half A authors no candidate
- **2 Create the Undertaking, whole run:** as intended.
  - five work units, one per mandatory type, the four phases children of the root
  - every child is M1, so the conditional children REG-F-516 names were never offered
- **7 Completion, whole run:** as intended.
  - root: as intended
  - requirements: as intended
  - design: as intended
  - implementation: as intended
  - end-to-end: as intended
  - measured as every unit, the root included, SATISFIED in lifecycle and assurance, its plan step SUCCEEDED: an Undertaking has no completion state (REG-F-533)
- **3 Run each phase, requirements:** as intended.
  - 1 try: ACCEPTED:PARSED
  - the prompt names the product, as §3.3 records (REG-F-510)
- **4 Evidence and review, requirements:** as intended.
  - 0 commands became evidence
  - 1 review, each answered SATISFIED
- **5a The floor, requirements:** as intended.
  - the step SUCCEEDED and all 3 floor assessments are SATISFIED
- **5b Declared policies, requirements:** as intended.
  - 2 declared verdicts, each with every criterion of its policy answered and its verdict the one its answers give (REG-D-110 (3))
  - verdicts: pol_requirement_coverage SATISFIED; pol_intent_preservation SATISFIED
- **6 The product, requirements:** open: P7-4a, P7-4b and P7-4c.
  - the product's checks run on the archived workspace, outside the record
- **7 Completion, requirements:** as intended.
  - requirements: lifecycle SATISFIED, assurance SATISFIED, step SUCCEEDED
- **8 The record, requirements:** as intended.
  - 2 of 2 exchange(s) can be read: what each model was asked and what it answered, each holding what its record claims
  - standing: the bytes are readable only from the content store (REG-F-528)
- **3 Run each phase, design:** as intended.
  - 1 try: ACCEPTED:PARSED
  - the prompt names the product, as §3.3 records (REG-F-510)
- **4 Evidence and review, design:** as intended.
  - 0 commands became evidence
  - 1 review, each answered SATISFIED
- **5a The floor, design:** as intended.
  - the step SUCCEEDED and all 3 floor assessments are SATISFIED
- **5b Declared policies, design:** as intended.
  - 4 declared verdicts, each with every criterion of its policy answered and its verdict the one its answers give (REG-D-110 (3))
  - verdicts: pol_assumption_disclosure SATISFIED; pol_decomposition_coverage SATISFIED; pol_architecture_coverage SATISFIED; pol_intent_preservation SATISFIED
- **6 The product, design:** open: P7-4a, P7-4b and P7-4c.
  - the product's checks run on the archived workspace, outside the record
- **7 Completion, design:** as intended.
  - design: lifecycle SATISFIED, assurance SATISFIED, step SUCCEEDED
- **8 The record, design:** as intended.
  - 2 of 2 exchange(s) can be read: what each model was asked and what it answered, each holding what its record claims
  - standing: the bytes are readable only from the content store (REG-F-528)
- **3 Run each phase, implementation:** as intended.
  - 1 try: ACCEPTED:PARSED
  - the prompt names the product, as §3.3 records (REG-F-510)
- **4 Evidence and review, implementation:** as intended.
  - 0 commands became evidence
  - 1 review, each answered SATISFIED
- **5a The floor, implementation:** as intended.
  - the step SUCCEEDED and all 3 floor assessments are SATISFIED
- **5b Declared policies, implementation:** as intended.
  - 3 declared verdicts, each with every criterion of its policy answered and its verdict the one its answers give (REG-D-110 (3))
  - verdicts: pol_assumption_disclosure SATISFIED; pol_test_adequacy SATISFIED; pol_intent_preservation SATISFIED
- **6 The product, implementation:** open: P7-4a, P7-4b and P7-4c.
  - the product's checks run on the archived workspace, outside the record
- **7 Completion, implementation:** as intended.
  - implementation: lifecycle SATISFIED, assurance SATISFIED, step SUCCEEDED
- **8 The record, implementation:** as intended.
  - 2 of 2 exchange(s) can be read: what each model was asked and what it answered, each holding what its record claims
  - standing: the bytes are readable only from the content store (REG-F-528)
- **3 Run each phase, end-to-end:** as intended.
  - 1 try: ACCEPTED:PARSED
  - the prompt names the product, as §3.3 records (REG-F-510)
- **4 Evidence and review, end-to-end:** as intended.
  - 0 commands became evidence
  - 1 review, each answered SATISFIED
- **5a The floor, end-to-end:** as intended.
  - the step SUCCEEDED and all 3 floor assessments are SATISFIED
- **5b Declared policies, end-to-end:** as intended.
  - 3 declared verdicts, each with every criterion of its policy answered and its verdict the one its answers give (REG-D-110 (3))
  - verdicts: pol_fitness_for_purpose SATISFIED; pol_test_adequacy SATISFIED; pol_intent_preservation SATISFIED
- **6 The product, end-to-end:** open: P7-4a, P7-4b and P7-4c.
  - the product's checks run on the archived workspace, outside the record
- **7 Completion, end-to-end:** as intended.
  - end-to-end: lifecycle SATISFIED, assurance SATISFIED, step SUCCEEDED
- **8 The record, end-to-end:** as intended.
  - 2 of 2 exchange(s) can be read: what each model was asked and what it answered, each holding what its record claims
  - standing: the bytes are readable only from the content store (REG-F-528)

## The units

| # | Unit | Lifecycle | Assurance | Execution | Step | Tries | Evidence | Unrecorded runs |
|---|---|---|---|---|---|---|---|---|
| 1 | root | SATISFIED | SATISFIED | SUCCEEDED | SUCCEEDED | 0 | 0 | unknown |
| 2 | requirements | SATISFIED | SATISFIED | SUCCEEDED | SUCCEEDED | 1 | 0 | 0 |
| 3 | design | SATISFIED | SATISFIED | SUCCEEDED | SUCCEEDED | 1 | 0 | 0 |
| 4 | implementation | SATISFIED | SATISFIED | SUCCEEDED | SUCCEEDED | 1 | 0 | 0 |
| 5 | end-to-end | SATISFIED | SATISFIED | SUCCEEDED | SUCCEEDED | 1 | 0 | 0 |

## Reviewer calls — a lower bound

- **Recorded:** 4 (0 with no response, 0 retries, 0 repairs).
- **Prompts longer than the 31,867 characters the reviewer was measured on (design D57):** 0 of the 4 initial reviewer calls whose prompt the record holds; the longest, 30 characters.
  - REG-D-149 (2), verbatim: *"No new measurement. The selected reviewer was measured on prompts of at most 31,867 characters (D52), so a prompt of 31,868 to 35,500 is untested. It is disclosed: in the qualification record's ACKNOWLEDGED line for the fingerprint the bound moves, and in each run report, which counts the reviews whose prompt passed 31,867."*
- **Prompts that list none of their answer's statements (D64; REG-D-153):** 0 of the 4 initial reviewer calls whose prompt the record holds.
- **The limit (design D8):** prior spend not given + 4 + 4 = ?, against no limit: this run’s record holds no read of one (design D27).
- **The lane's own reads of the limit, each before a paid act (design D8; E12F F2):** 0.
- **Caveat:** ⚠ This run’s record holds no read of the limit: no act of it was checked against one, so this report states neither the limit its lane held nor the rule it counted by. ⚠ The recorded count is a lower bound: a call whose capture faulted leaves no exchange, so the limit bounds what was recorded, and this report claims no count of calls absent from the record.

## The pairing (stage 8; REG-F-433)

A Reasoning Review of an execution-plane subject is paired with the ASSURANCE-plane, floor.reasoning-review exchanges its own floor run made, joined by that run’s token: the review’s assessment carries it as its correlation, and each call as its runToken (REG-F-433). The call with the highest attemptOrdinal among them concluded the review — save a P7-6 I5 chain, a reply that parsed and answered no criterion, whose one criterion repair answered none, did not parse or got no reply: that first reply concluded it (REG-F-552); and a D13 chain, a reply that faulted nothing and left a declared criterion without a row, whose criterion repair left one without a row again, did not parse or got no reply: that reply concluded it (REG-F-566) — after a JSON repair, the JSON repair’s reply. A record that carries no token, a run’s before the key, is paired by its subject, and only while that subject had exactly one floor run no token names: its ordinals restart at 1 in each run. A deterministic floor policy and every sign-off make no model call, by design.

- 4 answered; 0 no-criterion-answered; 0 criterion-left-without-row; 0 no-response; 0 timed-out; 0 output-limit; 0 refused; 0 not-sent; 0 no-answer-recorded; 0 not-pairable.
- Calls timed out — thrown with no reply at or past their tool’s bound (D34; REG-F-590): 0, of which run once more by a call that answered (REG-D-141 (2)): 0.
- No model answer by design: 8 deterministic floor policy; 0 declared-policy sign-off; 5 demo sign-off; 0 other.

| Assessment | Unit | Subject | State | Pairing | Joined by | Calls |
|---|---|---|---|---|---|---|
| asmt_art_requirements_2 | requirements | work product art_requirements | SATISFIED | answered | subject | INITIAL:ACCEPTED |
| asmt_art_design_2 | design | work product art_design | SATISFIED | answered | subject | INITIAL:ACCEPTED |
| asmt_art_implementation_2 | implementation | work product art_implementation | SATISFIED | answered | subject | INITIAL:ACCEPTED |
| asmt_art_end-to-end_2 | end-to-end | work product art_end-to-end | SATISFIED | answered | subject | INITIAL:ACCEPTED |

## The audit of hand acts (P7-3)

0 forbidden act(s) found.

| Act | Forbidden | Verdict | In the log | POSTed |
|---|---|---|---|---|
| completeStep | yes | none | 0 | 0 |
| skipStep | yes | none | 0 | 0 |
| retryStep | yes | none | 0 | 0 |
| waiver | yes | none | 0 | 0 |
| markSatisfied without recordAssurance | yes | none | 0 | 0 |
| abandon followed by re-proposing | yes | none | 0 | unknown |
| abandonPwu | no | none | 0 | 0 |
| proposePwu (re-proposal) | no | none | 0 | 0 |
| startStep | no | none | 0 | 0 |
| failStep | no | not auditable from the log | 0 | 0 |
| rerunReview | no | none | 0 | 0 |
| rerunWork | no | none | 0 | 0 |
| rerunDeclaredReviews | no | none | 0 | 0 |
| rerunRejectedWork | no | none | 0 | 0 |
| runAssuranceStage | no | not auditable from the log | 0 | 0 |
| rerunHistorian | no | not auditable from the log | 0 | 0 |
| sendWorkBack | no | not auditable from the log | 0 | 0 |
| cancelStep | no | none | 0 | 0 |
| pruneStep | no | none | 0 | 0 |
| enterWaitStep | no | none | 0 | 0 |
| resolveWaitStep | no | none | 0 | 0 |
| cancelPlan | no | none | 0 | 0 |
| completePlan | no | none | 0 | 0 |
| failPlan | no | none | 0 | 0 |
| admitEvidence | no | none | 0 | 0 |
| submitEvidence | no | none | 0 | 0 |
| rejectPwu | no | none | 0 | 0 |
| proposeEvidence | no | none | 0 | 0 |
| recordBlockingFinding | no | none | 0 | 0 |

- markSatisfied without recordAssurance: POSTs counted from lane/actions: a Mark Satisfied pressed on a unit with no accepted Record Assurance and no accepted re-run of its declared reviews (REG-D-112 (a)) — after the rule’s re-run of the work its declared reviews rejected, none accepted after that re-run (REG-D-163 (2)).
- abandon followed by re-proposing: the two acts are listed below, each on its own.
- failStep: 0 step failures in the log: Begin & Execute fails a step itself on three paths, so only the operator's default reason is told apart.
- rerunRejectedWork: allowed by the run plan’s rule alone (REG-D-105 (4), as REG-D-163 (2) amends it): each time the round’s records offer it, on a unit its declared reviews reject at its sign-off (D82), each listed beside the Decision that made it.
- runAssuranceStage: allowed by the run plan’s rule (D82): the assurance stage of each round a unit’s declared reviews reject at its sign-off; it records no Decision — its findings in the store are design D81’s (package L17c); until then the lane’s POSTs alone are counted.
- rerunHistorian: allowed by the run plan’s rule (D82): the Historian asked again, once per round whose Historian did not conclude (D73); it records no Decision — its findings in the store are design D81’s (package L17c); until then the lane’s POSTs alone are counted.
- sendWorkBack: allowed by the run plan’s rule (D82): the way back the round’s records offer (D72, D73), each listed beside the Decision that made it — its findings in the store are design D81’s (package L17c); until then the lane’s POSTs alone are counted.
- Expected: CreateAssurancePolicy ×0 — the demo policy pol_01ARZ3NDEKTSV4RRFFQ69GDEM0, created by the first Record Assurance: expected once, not an operator act.
- Expected: ActivateAssurancePolicy ×0 — the same policy, activated in the same batch: expected once.

## The declared verdicts (P7-4g) — 14 of 14, each read from its recorded criterion results

| Assessment | Unit | Policy | State | Criteria answered | Follows from its answers | Value |
|---|---|---|---|---|---|---|
| asm_pwu_requirements_0 | requirements | pol_requirement_coverage | SATISFIED | 6 of 6 | yes | as intended |
| asm_pwu_requirements_1 | requirements | pol_intent_preservation | SATISFIED | 7 of 7 | yes | as intended |
| asm_pwu_design_0 | design | pol_assumption_disclosure | SATISFIED | 6 of 6 | yes | as intended |
| asm_pwu_design_1 | design | pol_decomposition_coverage | SATISFIED | 7 of 7 | yes | as intended |
| asm_pwu_design_2 | design | pol_architecture_coverage | SATISFIED | 10 of 10 | yes | as intended |
| asm_pwu_design_3 | design | pol_intent_preservation | SATISFIED | 7 of 7 | yes | as intended |
| asm_pwu_implementation_0 | implementation | pol_assumption_disclosure | SATISFIED | 6 of 6 | yes | as intended |
| asm_pwu_implementation_1 | implementation | pol_test_adequacy | SATISFIED | 8 of 8 | yes | as intended |
| asm_pwu_implementation_2 | implementation | pol_intent_preservation | SATISFIED | 7 of 7 | yes | as intended |
| asm_pwu_end-to-end_0 | end-to-end | pol_fitness_for_purpose | SATISFIED | 7 of 7 | yes | as intended |
| asm_pwu_end-to-end_1 | end-to-end | pol_test_adequacy | SATISFIED | 8 of 8 | yes | as intended |
| asm_pwu_end-to-end_2 | end-to-end | pol_intent_preservation | SATISFIED | 7 of 7 | yes | as intended |
| asm_pwu_root_0 | root | pol_intent_preservation | SATISFIED | 7 of 7 | yes | as intended |
| asm_pwu_root_1 | root | pol_fitness_for_purpose | SATISFIED | 7 of 7 | yes | as intended |

## The adjudication table’s rows (P7-4f) — classification left for a person

Classes: reviewer right; reviewer wrong; join defect (REG-F-485, REG-F-486); output-token truncation: the reviewer’s reply ended at its output-token limit, its recorded failure reading "model hit max output token limit" (before design D93) or "its reply reached the model's output limit" (from it); malformed reply (REG-F-489, REG-F-428, REG-F-479, REG-F-566).

| Assessment | Unit | Subject | Ground truth | Account | Verdict | Faulted criteria | Classification |
|---|---|---|---|---|---|---|---|
| asmt_art_requirements_2 | requirements | work product | bytes sha256:0fe0a4b9196c43c902661aff984a37b825dceb038f081ae6baee6efcb3296262 | mex_requirements_try0 (PARSED) | SATISFIED, answered | none | |
| asmt_art_design_2 | design | work product | bytes sha256:a60edf744788bd25578f6c536793cdf003aed23d66c0e3c917e66f7b07c12406 | mex_design_try0 (PARSED) | SATISFIED, answered | none | |
| asmt_art_implementation_2 | implementation | work product | bytes sha256:91f8f63147081064d8f7e87ded792c1e854ff6bbc46bce4255cd56cab9da5357 | mex_implementation_try0 (PARSED) | SATISFIED, answered | none | |
| asmt_art_end-to-end_2 | end-to-end | work product | bytes sha256:9d474cd1f165749acab0a7fb1fe37624b9a79e0828f4a0e781ae34847a406787 | mex_end-to-end_try0 (PARSED) | SATISFIED, answered | none | |

## The per-command re-run manifest (P7-4d)

- 0 command(s) in command-manifest.json; 0 left out, each with why, in command-manifest.excluded.json.
- The ordinal: completion order: the order the host recorded each run as finished, which is not the order it started them (REG-F-518).
- Captured runs that became no evidence, by phase: requirements 0; design 0; implementation 0; end-to-end 0.

## Problems with the inputs

None.
