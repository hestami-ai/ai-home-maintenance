# Phase 7 run report

- **Basis:** HEAD plus P7-2b.
- **Run:** paid, started 2026-10-11T00:00:00.000Z; ended: complete.
- **Press order:** specify-wordfreq, build-wordfreq, verify-wordfreq-end-to-end, root — as the lane recorded it (lane/run.json `order.pressed`).
- **Read from:** lane/archive/06-final (0 events, 23 objects, 0 content rows).
- **A "Yes" always states:**
  - REG-F-510: each unit's instruction states the Undertaking's intended product and objective (D61); whether the PWA's own prompts name the product stays the candidate checks' record (namesProduct).
  - REG-F-521: the executor's commands run unconfined: each runs as the server's user and can read or change what that account can; the paid runs accept it (REG-D-102 (3), REG-D-151 (2)).
  - REG-D-222: the decision model's client accepts Ollama 0.40.15, the server version the reviewer was measured with, and every later version, which the sponsor accepted without re-measurement (REG-D-152 for 0.40.16); REG-F-608 measured scores moving between two earlier server versions, and each request records the version that served it.
  - REG-D-153: a work product's review whose prompt, listing every statement, would pass a bound lists none of the answer's statements and asks the decision model none of them; the reviewer reads the answer itself, its indications covering the checks and the producer's account; the sponsor accepted this without re-measurement.
- **Cells:** 9 as intended; 3 broke; 6 not reached; 0 vacuous by construction; 0 not measured in this half; 6 open. A "Yes" may count only the 12 reached that could have failed.
- **Breaks no register entry names yet:** 3; P7-5 owes each an entry before it reports it.

## The stage matrix (§1)

| Stage | specify-wordfreq | build-wordfreq | verify-wordfreq-end-to-end |
|---|---|---|---|
| 3 Run each phase | as intended | as intended | as intended |
| 4 Evidence and review | open: a person, from the run folder's own capture folders (K5; design D6, D7) | open: a person, from the run folder's own capture folders (K5; design D6, D7) | open: a person, from the run folder's own capture folders (K5; design D6, D7) |
| 5a The floor | not reached | not reached | not reached |
| 5b Declared policies | not reached | not reached | not reached |
| 6 The product | open: P7-4a, P7-4b and P7-4c | open: P7-4a, P7-4b and P7-4c | open: P7-4a, P7-4b and P7-4c |
| 7 Completion | as intended | as intended | as intended |
| 8 The record | broke (unregistered: P7-5 owes an entry) | broke (unregistered: P7-5 owes an entry) | broke (unregistered: P7-5 owes an entry) |

| Whole run | |
|---|---|
| 1 Build and publish | as intended |
| 2 Create the Undertaking | as intended |
| 7 Completion | as intended |

### Why each cell reads as it does

- **1 Build and publish, whole run:** as intended.
  - the PWA "CLI Product Realization" is PUBLISHED, authored by the agent from the request (design §4 C1)
  - the authoring floor: floor.schema-invariant SATISFIED, floor.identity-provenance SATISFIED, floor.reasoning-review SATISFIED
  - the reviewer: devin/glm-5-3-flash-max; the author, as the page's turn named it: openai-codex/gpt-5.6-sol (configured: openai-codex/gpt-5.6-sol)
  - the accepted hash: sha256:abababababababababababababababababababababababababababababababab; the candidate as the lane last read it: READY_TO_COMMIT
  - the authoring floor's reasoning review, by type: Verify wordfreq end to end SATISFIED, Specify wordfreq SATISFIED, Build wordfreq SATISFIED, wordfreq Realization SATISFIED
  - caveat REG-F-503: the authoring floor’s reviewer is shown each type whole, its prompt’s text and output contract among the fields its author declared, judged against the request the PWA was authored from.
  - caveat REG-F-504: a person’s acceptance of the candidate leaves no record in the store: the accepted hash here is the lane’s own record of the action’s answer, and nothing names who accepted.
- **2 Create the Undertaking, whole run:** as intended.
  - 4 work units, one for each mandatory child under each parent, as instantiation plans the published PWA (planComposition), the root over them all
  - the PWA declares no conditional child, so none went unoffered (REG-F-516)
- **7 Completion, whole run:** as intended.
  - root: as intended
  - specify-wordfreq: as intended
  - build-wordfreq: as intended
  - verify-wordfreq-end-to-end: as intended
  - measured as every unit, the root included, SATISFIED in lifecycle and assurance, its plan step SUCCEEDED: an Undertaking has no completion state (REG-F-533)
- **3 Run each phase, specify-wordfreq:** as intended.
  - 1 try: ACCEPTED:PARSED
  - the prompt is the agent's: whether it names the product is the candidate checks' record (namesProduct; REG-F-510)
- **4 Evidence and review, specify-wordfreq:** open: a person, from the run folder's own capture folders (K5; design D6, D7).
  - 0 commands became evidence
  - whether a captured run became no evidence is unknown: there is no archive 02-specify-wordfreq
  - no work product was recorded, so nothing was reviewed
- **5a The floor, specify-wordfreq:** not reached.
  - no work product reached the floor
- **5b Declared policies, specify-wordfreq:** not reached.
  - no declared verdict was signed off
- **6 The product, specify-wordfreq:** open: P7-4a, P7-4b and P7-4c.
  - the product's checks run on the archived workspace, outside the record
- **7 Completion, specify-wordfreq:** as intended.
  - specify-wordfreq: lifecycle SATISFIED, assurance SATISFIED, step SUCCEEDED
- **8 The record, specify-wordfreq:** broke (unregistered: P7-5 owes an entry).
  - 0 of 1 exchange(s) can be read: what each model was asked and what it answered, each holding what its record claims
  - standing: the bytes are readable only from the content store (REG-F-528)
  - 1 exchange retained no bytes of what was asked or what was answered (PENDING_CONTENT_PLANE): a disclosed absence, and a person still cannot read it
- **3 Run each phase, build-wordfreq:** as intended.
  - 1 try: ACCEPTED:PARSED
  - the prompt is the agent's: whether it names the product is the candidate checks' record (namesProduct; REG-F-510)
- **4 Evidence and review, build-wordfreq:** open: a person, from the run folder's own capture folders (K5; design D6, D7).
  - 0 commands became evidence
  - whether a captured run became no evidence is unknown: there is no archive 03-build-wordfreq
  - no work product was recorded, so nothing was reviewed
- **5a The floor, build-wordfreq:** not reached.
  - no work product reached the floor
- **5b Declared policies, build-wordfreq:** not reached.
  - no declared verdict was signed off
- **6 The product, build-wordfreq:** open: P7-4a, P7-4b and P7-4c.
  - the product's checks run on the archived workspace, outside the record
- **7 Completion, build-wordfreq:** as intended.
  - build-wordfreq: lifecycle SATISFIED, assurance SATISFIED, step SUCCEEDED
- **8 The record, build-wordfreq:** broke (unregistered: P7-5 owes an entry).
  - 0 of 1 exchange(s) can be read: what each model was asked and what it answered, each holding what its record claims
  - standing: the bytes are readable only from the content store (REG-F-528)
  - 1 exchange retained no bytes of what was asked or what was answered (PENDING_CONTENT_PLANE): a disclosed absence, and a person still cannot read it
- **3 Run each phase, verify-wordfreq-end-to-end:** as intended.
  - 1 try: ACCEPTED:PARSED
  - the prompt is the agent's: whether it names the product is the candidate checks' record (namesProduct; REG-F-510)
- **4 Evidence and review, verify-wordfreq-end-to-end:** open: a person, from the run folder's own capture folders (K5; design D6, D7).
  - 0 commands became evidence
  - whether a captured run became no evidence is unknown: there is no archive 04-verify-wordfreq-end-to-end
  - no work product was recorded, so nothing was reviewed
- **5a The floor, verify-wordfreq-end-to-end:** not reached.
  - no work product reached the floor
- **5b Declared policies, verify-wordfreq-end-to-end:** not reached.
  - no declared verdict was signed off
- **6 The product, verify-wordfreq-end-to-end:** open: P7-4a, P7-4b and P7-4c.
  - the product's checks run on the archived workspace, outside the record
- **7 Completion, verify-wordfreq-end-to-end:** as intended.
  - verify-wordfreq-end-to-end: lifecycle SATISFIED, assurance SATISFIED, step SUCCEEDED
- **8 The record, verify-wordfreq-end-to-end:** broke (unregistered: P7-5 owes an entry).
  - 0 of 1 exchange(s) can be read: what each model was asked and what it answered, each holding what its record claims
  - standing: the bytes are readable only from the content store (REG-F-528)
  - 1 exchange retained no bytes of what was asked or what was answered (PENDING_CONTENT_PLANE): a disclosed absence, and a person still cannot read it

## Half B — the authoring (design §4 C1 to C5)

- **The PWA:** pwa_agent; the candidate as last read: READY_TO_COMMIT, sha256:abababababababababababababababababababababababababababababababab.
- **The authoring floor, as the store holds it:** floor.schema-invariant SATISFIED, floor.identity-provenance SATISFIED, floor.reasoning-review SATISFIED.
- **Its reasoning review, by type, as the store holds it:** Verify wordfreq end to end SATISFIED, Specify wordfreq SATISFIED, Build wordfreq SATISFIED, wordfreq Realization SATISFIED.
- **The authoring floor, as the lane recorded it (lane/run.json):** floor.schema-invariant SATISFIED, floor.identity-provenance SATISFIED, floor.reasoning-review SATISFIED.
- **Its reasoning review, by type, as the lane recorded it:** Verify wordfreq end to end SATISFIED, Specify wordfreq SATISFIED, Build wordfreq SATISFIED, wordfreq Realization SATISFIED.
- **The reviewer:** devin/glm-5-3-flash-max. **The author:** openai-codex/gpt-5.6-sol (configured: openai-codex/gpt-5.6-sol).
- **The accepted hash:** sha256:abababababababababababababababababababababababababababababababab.
- **The candidate checks (C4), recorded before Submit, refusing nothing (REG-D-110 (4)):** 3 findings.
  - model-leaf on "Verify wordfreq end to end" (REG-F-505, REG-F-507): a leaf of the tree declares UNDECLARED with no prompt: a model runs it only when it declares MODEL with an ACTIVE prompt.
  - supplied-markers on "Build wordfreq" (REG-F-508): its prompt uses {criteria}, which no work unit supplies (it supplies {subject}, {title}, {description}, {purpose}): its step is refused at render.
  - policy-governs on "Build wordfreq" (REG-F-524): it declares pol_requirement_coverage, which does not govern its kind, PRODUCT_IMPLEMENTATION: and none of its declared policies governs it, so its unit can never be assured.
- **Measured as they are, and disclosed:**
  - REG-F-503: the authoring floor’s reviewer is shown each type whole, its prompt’s text and output contract among the fields its author declared, judged against the request the PWA was authored from.
  - REG-F-504: a person’s acceptance of the candidate leaves no record in the store: the accepted hash here is the lane’s own record of the action’s answer, and nothing names who accepted.
  - REG-F-516: conditional children are never instantiated: a C1 or C+ child the agent declared is offered to no one.

## The units

| # | Unit | Title | Lifecycle | Assurance | Execution | Step | Tries | Model ran | Candidate findings |
|---|---|---|---|---|---|---|---|---|---|
| 1 | root | wordfreq Realization | SATISFIED | SATISFIED | SUCCEEDED | SUCCEEDED | 0 | no | none |
| 2 | specify-wordfreq | Specify wordfreq | SATISFIED | SATISFIED | SUCCEEDED | SUCCEEDED | 1 | yes | none |
| 3 | build-wordfreq | Build wordfreq | SATISFIED | SATISFIED | SUCCEEDED | SUCCEEDED | 1 | yes | supplied-markers (REG-F-508); policy-governs (REG-F-524) |
| 4 | verify-wordfreq-end-to-end | Verify wordfreq end to end | SATISFIED | SATISFIED | SUCCEEDED | SUCCEEDED | 1 | yes | model-leaf (REG-F-505, REG-F-507) |

## Reviewer calls — a lower bound

- **Recorded:** 0 (0 with no response, 0 retries, 0 repairs).
- **Prompts longer than the 31,867 characters the reviewer was measured on (design D57):** 0 of the 0 initial reviewer calls whose prompt the record holds.
  - REG-D-149 (2), verbatim: *"No new measurement. The selected reviewer was measured on prompts of at most 31,867 characters (D52), so a prompt of 31,868 to 35,500 is untested. It is disclosed: in the qualification record's ACKNOWLEDGED line for the fingerprint the bound moves, and in each run report, which counts the reviews whose prompt passed 31,867."*
- **Prompts that list none of their answer's statements (D64; REG-D-153):** 0 of the 0 initial reviewer calls whose prompt the record holds.
- **The limit (design D8):** 100 + 0 + 4 = 104 of 4600, under it.
- **The lane's own reads of the limit, each before a paid act (design D8; E12F F2):** 9.
  - authoring, before Send: 100 + 0 + 4 + 4496 ahead (the allowance the lane hands the authoring review, which no round of its floor may pass) = 4600 of 4600, at it, which this act may reach.
  - root, before its Begin & Execute: 100 + 0 + 4 + 0 ahead (none: it runs no model) = 104 of 4600, under it.
  - root, before its sign-off: 100 + 0 + 4 + 6 ahead (its declared reviews’ worst case) = 110 of 4600, under it.
  - specify-wordfreq, before its Begin & Execute: 100 + 0 + 4 + 210 ahead (its whole press’s worst case, (3 tries + 32 command runs) × 6 calls) = 314 of 4600, under it.
  - specify-wordfreq, before its sign-off: 100 + 0 + 4 + 12 ahead (its declared reviews’ worst case) = 116 of 4600, under it.
  - build-wordfreq, before its Begin & Execute: 100 + 0 + 4 + 210 ahead (its whole press’s worst case, (3 tries + 32 command runs) × 6 calls) = 314 of 4600, under it.
  - build-wordfreq, before its sign-off: 100 + 0 + 4 + 6 ahead (its declared reviews’ worst case) = 110 of 4600, under it.
  - verify-wordfreq-end-to-end, before its Begin & Execute: 100 + 0 + 4 + 210 ahead (its whole press’s worst case, (3 tries + 32 command runs) × 6 calls) = 314 of 4600, under it.
  - verify-wordfreq-end-to-end, before its sign-off: 100 + 0 + 4 + 6 ahead (its declared reviews’ worst case) = 110 of 4600, under it.
- **Caveat:** The lane counts each press’s whole worst case before it — a model unit’s press 210 reviewer calls, (3 tries + 32 command runs) × 6, its other presses each theirs — with the negative control’s 4 held back, and presses nothing that would pass the limit by that count (REG-D-135 (4); the sponsor’s limit is "about 4,600", REG-D-148, raising REG-D-135 (4)’s). Send’s press is bounded by the allowance the lane hands the authoring review — the limit less the calls spent before the run and the negative control’s 4, which Send’s check counts — for every round of the authoring floor reserves its worst case, its types × 6, against that allowance before its first reviewer call, and a round that would pass what is left calls none (REG-F-580; design D20). So the rule bounds the reviewer exchanges the store records. ⚠ The recorded count is a lower bound: a call whose capture faulted leaves no exchange, so the limit bounds what was recorded, and this report claims no count of calls absent from the record.

## The pairing (stage 8; REG-F-433)

A Reasoning Review of an execution-plane subject is paired with the ASSURANCE-plane, floor.reasoning-review exchanges its own floor run made, joined by that run’s token: the review’s assessment carries it as its correlation, and each call as its runToken (REG-F-433). The call with the highest attemptOrdinal among them concluded the review — save a P7-6 I5 chain, a reply that parsed and answered no criterion, whose one criterion repair answered none, did not parse or got no reply: that first reply concluded it (REG-F-552); and a D13 chain, a reply that faulted nothing and left a declared criterion without a row, whose criterion repair left one without a row again, did not parse or got no reply: that reply concluded it (REG-F-566) — after a JSON repair, the JSON repair’s reply. A record that carries no token, a run’s before the key, is paired by its subject, and only while that subject had exactly one floor run no token names: its ordinals restart at 1 in each run. A deterministic floor policy and every sign-off make no model call, by design.

- 0 answered; 0 no-criterion-answered; 0 criterion-left-without-row; 0 no-response; 0 timed-out; 0 output-limit; 0 refused; 0 not-sent; 0 no-answer-recorded; 0 not-pairable.
- Calls timed out — thrown with no reply at or past their tool’s bound (D34; REG-F-590): 0, of which run once more by a call that answered (REG-D-141 (2)): 0.
- No model answer by design: 2 deterministic floor policy; 0 declared-policy sign-off; 0 demo sign-off; 0 other.

| Assessment | Unit | Subject | State | Pairing | Joined by | Calls |
|---|---|---|---|---|---|---|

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

## The declared verdicts (P7-4g) — 0 of 5, each read from its recorded criterion results

| Assessment | Unit | Policy | State | Criteria answered | Follows from its answers | Value |
|---|---|---|---|---|---|---|

## The adjudication table’s rows (P7-4f) — classification left for a person

Classes: reviewer right; reviewer wrong; join defect (REG-F-485, REG-F-486); output-token truncation: the reviewer’s reply ended at its output-token limit, its recorded failure reading "model hit max output token limit" (before design D93) or "its reply reached the model's output limit" (from it); malformed reply (REG-F-489, REG-F-428, REG-F-479, REG-F-566).

| Assessment | Unit | Subject | Ground truth | Account | Verdict | Faulted criteria | Classification |
|---|---|---|---|---|---|---|---|

## The per-command re-run manifest (P7-4d)

- 0 command(s) in command-manifest.json; 0 left out, each with why, in command-manifest.excluded.json.
- The ordinal: completion order: the order the host recorded each run as finished, which is not the order it started them (REG-F-518).
- Captured runs that became no evidence, by phase: specify-wordfreq unknown; build-wordfreq unknown; verify-wordfreq-end-to-end unknown.

## Problems with the inputs

None.
