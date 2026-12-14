# The Sonar sweep of 2026-12-14

Written by `bun run sonar:sweep` (JAN-SONARCM D-4; roadmap S4). The runner's own record is `run.json` and its results
are `results.json`; the sweep's own is `sweep.json`. Each server text in them is redacted.

| | |
| --- | --- |
| Record | `docs/operations/sonar-cycles/sweep-2026-12-14-c3811d63` |
| Tree | `c3811d63871e45c80fc791c9b89dd4aa0c814b67`, no uncommitted path |
| Engine | SonarLint 6.5.0 (language server 6.5.0.80029), SonarJS 14.6.0.46571, JRE 21.0.13.1 |
| Node | 24.22.3 |
| Rule set | `scripts/sonar/rules.json`, sha256 `652fd49176b6705da4c4c82809e2d4967fe91502eebb6283d456f6a92660f020` |
| Scope | `scripts/sonar/scope-census.json`, sha256 `b883f04f2ecebd7ac43daa5ed51ea716d54c876c9127d3f77504d5675a8d6097`: 525 files, 522 analysed |
| Time | 2026-12-14T17:24:49.203Z to 2026-12-14T17:50:30.130Z |
| Findings | 396 in 133 files |

## Not analysed, as the rules expect

| File | Why | The server |
| --- | --- | --- |
| `apps/rph-demo/src/app.d.ts` | a declaration file, which SonarJS leaves out by default (**/*.d.ts) | the server indexed no file ("0 files indexed") |
| `scripts/mutants/ledger.ts` | over the server's 5 MiB limit (5242880 bytes) | the server took no file to analyse ("No file to analyze") |
| `scripts/tracker/bun-sqlite.d.ts` | a declaration file, which SonarJS leaves out by default (**/*.d.ts) | the server indexed no file ("0 files indexed") |

## The baseline

The first engine baseline, `BASE-001`, is what this sweep found, exactly (`verif/floors/sonar-engine.baseline.json`).

## Findings, by file

### `apps/rph-demo/e2e-live-exec/execution.live.ts`

- typescript:S6551 272:59 'a.assurancePolicyId' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 308:65 'a.assessmentState' will use Object's default stringification format ('[object Object]') when stringified.

### `apps/rph-demo/e2e-live-exec/phase7-operator.ts`

- typescript:S4624 387:56 Refactor this code to not use nested template literals.
- typescript:S4624 396:40 Refactor this code to not use nested template literals.
- typescript:S6582 509:3 Prefer using an optional chain expression instead, as it's more concise and easier to read.
- typescript:S3776 552:23 Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed. [+14 locations]
- typescript:S1994 2389:2 This loop's stop condition tests "taken, candidate" but the incrementer updates "n".
- typescript:S9382 2497:3 Unexpected `await` inside a loop.
- typescript:S7718 2762:27 The catch parameter `failed` should be named `error_`.
- typescript:S6551 2763:102 'failed' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S7718 2772:45 The catch parameter `failed` should be named `error_`.
- typescript:S6551 2773:82 'failed' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S3776 3003:23 Refactor this function to reduce its Cognitive Complexity from 82 to the 15 allowed. [+50 locations]
- typescript:S3776 3580:114 Refactor this function to reduce its Cognitive Complexity from 20 to the 15 allowed. [+14 locations]
- typescript:S9382 3865:13 Unexpected `await` inside a loop.

### `apps/rph-demo/e2e-live-exec/phase7.live.ts`

- typescript:S9382 242:51 Unexpected `await` inside a loop.

### `apps/rph-demo/e2e-live-exec/run-folder.ts`

- typescript:S3776 136:17 Refactor this function to reduce its Cognitive Complexity from 22 to the 15 allowed. [+15 locations]
- typescript:S6582 146:6 Prefer using an optional chain expression instead, as it's more concise and easier to read.

### `apps/rph-demo/e2e/phase7-half-b.e2e.ts`

- typescript:S2925 154:24 Replace this fixed wait with a synchronization on an observable condition.
- typescript:S2925 341:24 Replace this fixed wait with a synchronization on an observable condition.

### `apps/rph-demo/e2e/pwa-designer-gallery.e2e.ts`

- typescript:S2925 18:14 Replace this fixed wait with a synchronization on an observable condition.
- typescript:S2925 28:14 Replace this fixed wait with a synchronization on an observable condition.
- typescript:S2925 78:14 Replace this fixed wait with a synchronization on an observable condition.
- typescript:S2925 83:14 Replace this fixed wait with a synchronization on an observable condition.

### `apps/rph-demo/e2e/support/harness.ts`

- typescript:S9382 149:54 Unexpected `await` inside a loop.
- typescript:S6551 176:31 'e.aggregateId' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 182:25 'firsts.at(-1)!.correlationId' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 224:16 'envelope.data' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S9382 257:3 Unexpected `await` inside a loop.

### `apps/rph-demo/e2e/support/phase7-pwa.ts`

- typescript:S6551 63:74 'p.state.name' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S9382 65:28 Unexpected `await` inside a loop.
- typescript:S9382 91:3 Unexpected `await` inside a loop.
- typescript:S9382 92:3 Unexpected `await` inside a loop.
- typescript:S9382 97:3 Unexpected `await` inside a loop.

### `apps/rph-demo/src/lib/server/agent/pi-agent.ts`

- typescript:S7503 62:4 Review this async function: it has no await expression.

### `apps/rph-demo/src/lib/server/agent/tools.ts`

- typescript:S3358 146:28 Extract this nested ternary operation into an independent statement.

### `apps/rph-demo/src/lib/server/agent/types.ts`

- typescript:S3735 59:1 Remove this use of the "void" operator.
- typescript:S3735 60:1 Remove this use of the "void" operator.

### `apps/rph-demo/src/lib/server/assurance/assurance-stage-records.ts`

- typescript:S8786 196:17 Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.

### `apps/rph-demo/src/lib/server/assurance/assurance-stage-rows.ts`

- typescript:S6582 242:6 Prefer using an optional chain expression instead, as it's more concise and easier to read.

### `apps/rph-demo/src/lib/server/assurance/assurance-stage.ts`

- typescript:S9382 181:42 Unexpected `await` inside a loop.
- typescript:S7750 240:4 Prefer `.findLast(…)` over `.filter(…).at(-1)`.
- typescript:S9382 262:18 Unexpected `await` inside a loop.
- typescript:S3776 422:23 Refactor this function to reduce its Cognitive Complexity from 22 to the 15 allowed. [+9 locations]
- typescript:S3776 519:23 Refactor this function to reduce its Cognitive Complexity from 24 to the 15 allowed. [+11 locations]
- typescript:S9382 953:16 Unexpected `await` inside a loop.
- typescript:S7747 980:23 `for…of` can iterate over iterable, it's unnecessary to convert to an array.
- typescript:S9382 981:24 Unexpected `await` inside a loop.

### `apps/rph-demo/src/lib/server/assurance/decision-model-client.ts`

- typescript:S9382 220:11 Unexpected `await` inside a loop.
- typescript:S9382 223:4 Unexpected `await` inside a loop.
- typescript:S9382 325:20 Unexpected `await` inside a loop.
- typescript:S9382 327:21 Unexpected `await` inside a loop.

### `apps/rph-demo/src/lib/server/assurance/decision-model-identity.ts`

- typescript:S7770 44:64 arrow function is equivalent to `BigInt`. Use `BigInt` directly.

### `apps/rph-demo/src/lib/server/assurance/decision-model-request.ts`

- typescript:S7780 124:11 `String.raw` should be used to avoid escaping `\`.
- typescript:S7780 125:17 `String.raw` should be used to avoid escaping `\`.
- typescript:S4624 148:39 Refactor this code to not use nested template literals.

### `apps/rph-demo/src/lib/server/assurance/devin-acp-fake.testing.ts`

- typescript:S3358 306:76 Extract this nested ternary operation into an independent statement.
- typescript:S3776 330:58 Refactor this function to reduce its Cognitive Complexity from 17 to the 15 allowed. [+12 locations]

### `apps/rph-demo/src/lib/server/assurance/historian-part.ts`

- typescript:S3776 267:16 Refactor this function to reduce its Cognitive Complexity from 18 to the 15 allowed. [+14 locations]
- typescript:S9382 339:115 Unexpected `await` inside a loop.
- typescript:S4624 426:28 Refactor this code to not use nested template literals.
- typescript:S3358 436:7 Extract this nested ternary operation into an independent statement.
- typescript:S7718 670:12 The catch parameter `second` should be named `error_`.
- typescript:S6582 838:6 Prefer using an optional chain expression instead, as it's more concise and easier to read.

### `apps/rph-demo/src/lib/server/assurance/historian.ts`

- typescript:S4624 134:77 Refactor this code to not use nested template literals.
- typescript:S3776 191:10 Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed. [+10 locations]
- typescript:S3358 200:56 Extract this nested ternary operation into an independent statement.
- typescript:S3776 231:10 Refactor this function to reduce its Cognitive Complexity from 20 to the 15 allowed. [+11 locations]
- typescript:S3776 296:17 Refactor this function to reduce its Cognitive Complexity from 26 to the 15 allowed. [+13 locations]

### `apps/rph-demo/src/lib/server/assurance/index.ts`

- typescript:S3358 145:8 Extract this nested ternary operation into an independent statement.

### `apps/rph-demo/src/lib/server/assurance/narrative-chapter.ts`

- typescript:S3776 44:23 Refactor this function to reduce its Cognitive Complexity from 31 to the 15 allowed. [+17 locations]
- typescript:S4624 74:58 Refactor this code to not use nested template literals.
- typescript:S4624 82:106 Refactor this code to not use nested template literals.
- typescript:S4624 86:104 Refactor this code to not use nested template literals.
- typescript:S4624 87:58 Refactor this code to not use nested template literals.
- typescript:S6582 104:8 Prefer using an optional chain expression instead, as it's more concise and easier to read.
- typescript:S9382 105:18 Unexpected `await` inside a loop.
- typescript:S9382 117:17 Unexpected `await` inside a loop.
- typescript:S3358 242:6 Extract this nested ternary operation into an independent statement.

### `apps/rph-demo/src/lib/server/assurance/reasoning-review-validator.ts`

- typescript:S3358 618:8 Extract this nested ternary operation into an independent statement.
- typescript:S3358 996:7 Extract this nested ternary operation into an independent statement.
- typescript:S3358 1638:57 Extract this nested ternary operation into an independent statement.
- typescript:S3358 1642:120 Extract this nested ternary operation into an independent statement.
- typescript:S7718 2148:11 The catch parameter `refusal` should be named `error_`.
- typescript:S9382 2778:32 Unexpected `await` inside a loop.
- typescript:S107 2832:6 Arrow function has too many parameters (9). Maximum allowed is 7.

### `apps/rph-demo/src/lib/server/assurance/review-cuts.ts`

- typescript:S7780 279:28 `String.raw` should be used to avoid escaping `\`.

### `apps/rph-demo/src/lib/server/assurance/review-fence.ts`

- typescript:S4043 291:9 Move this array "reverse" operation to a separate statement or replace it with "toReversed".
- typescript:S4043 309:42 Move this array "reverse" operation to a separate statement or replace it with "toReversed".
- typescript:S7780 342:10 `String.raw` should be used to avoid escaping `\`.
- typescript:S7758 380:15 Prefer `String#codePointAt()` over `String#charCodeAt()`.
- typescript:S7758 381:14 Prefer `String#codePointAt()` over `String#charCodeAt()`.
- typescript:S7758 393:14 Prefer `String#codePointAt()` over `String#charCodeAt()`.
- typescript:S7758 395:15 Prefer `String#codePointAt()` over `String#charCodeAt()`.

### `apps/rph-demo/src/lib/server/assurance/stage-helper-run.ts`

- typescript:S7781 168:51 Prefer `String#replaceAll()` over `String#split().join()`.
- typescript:S4043 212:23 Move this array "sort" operation to a separate statement or replace it with "toSorted".
- typescript:S9382 225:19 Unexpected `await` inside a loop.
- typescript:S3776 232:23 Refactor this function to reduce its Cognitive Complexity from 27 to the 15 allowed. [+24 locations]

### `apps/rph-demo/src/lib/server/authoring-turn.ts`

- typescript:S7747 914:22 `for…of` can iterate over iterable, it's unnecessary to convert to an array.

### `apps/rph-demo/src/lib/server/described-throw.ts`

- typescript:S6551 36:67 'code' will use Object's default stringification format ('[object Object]') when stringified.

### `apps/rph-demo/src/lib/server/execution/child-process-runner.ts`

- typescript:S9382 823:15 Unexpected `await` inside a loop.
- typescript:S9382 876:21 Unexpected `await` inside a loop.

### `apps/rph-demo/src/lib/server/execution/deliverable-view.ts`

- typescript:S9382 61:16 Unexpected `await` inside a loop.

### `apps/rph-demo/src/lib/server/execution/earlier-attempt-record.ts`

- typescript:S3358 150:9 Extract this nested ternary operation into an independent statement.
- typescript:S4624 150:58 Refactor this code to not use nested template literals.
- typescript:S3776 315:23 Refactor this function to reduce its Cognitive Complexity from 17 to the 15 allowed. [+9 locations]
- typescript:S9382 331:17 Unexpected `await` inside a loop.
- typescript:S9382 332:19 Unexpected `await` inside a loop.
- typescript:S9382 338:12 Unexpected `await` inside a loop.
- typescript:S3358 351:6 Extract this nested ternary operation into an independent statement.
- typescript:S3358 403:41 Extract this nested ternary operation into an independent statement.
- typescript:S3776 416:10 Refactor this function to reduce its Cognitive Complexity from 21 to the 15 allowed. [+13 locations]
- typescript:S3776 476:10 Refactor this function to reduce its Cognitive Complexity from 53 to the 15 allowed. [+30 locations]
- typescript:S3776 525:10 Refactor this function to reduce its Cognitive Complexity from 27 to the 15 allowed. [+11 locations]
- typescript:S3776 672:23 Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed. [+13 locations]
- typescript:S3358 685:61 Extract this nested ternary operation into an independent statement.
- typescript:S3358 686:89 Extract this nested ternary operation into an independent statement.
- typescript:S4624 702:76 Refactor this code to not use nested template literals.
- typescript:S4624 702:181 Refactor this code to not use nested template literals.

### `apps/rph-demo/src/lib/server/execution/evidence-join.ts`

- typescript:S3863 40:8 '<root>\node_modules\@janumipwb\rph-assurance\dist\index.js' imported multiple times.
- typescript:S3863 44:35 '<root>\node_modules\@janumipwb\rph-assurance\dist\index.js' imported multiple times.
- typescript:S9382 310:17 Unexpected `await` inside a loop.

### `apps/rph-demo/src/lib/server/execution/filesystem-workspace.ts`

- typescript:S9382 373:17 Unexpected `await` inside a loop.
- typescript:S9382 375:28 Unexpected `await` inside a loop.
- typescript:S9382 455:18 Unexpected `await` inside a loop.

### `apps/rph-demo/src/lib/server/execution/loop-rule.ts`

- typescript:S7750 201:28 Prefer `.findLast(…)` over `.filter(…).at(-1)`.
- typescript:S4624 260:100 Refactor this code to not use nested template literals.

### `apps/rph-demo/src/lib/server/execution/model.ts`

- typescript:S7503 42:8 Review this async function: it has no await expression.

### `apps/rph-demo/src/lib/server/execution/producer-session.ts`

- typescript:S3358 235:7 Extract this nested ternary operation into an independent statement.

### `apps/rph-demo/src/lib/server/execution/rejected-rerun.ts`

- typescript:S6551 115:95 'unit?.executionState ?? 'unknown'' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 115:27 'unit?.workLifecycleState ?? 'unknown'' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 116:33 'unit?.assuranceState ?? 'unknown'' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 128:82 'discharge ?? 'not stated'' will use Object's default stringification format ('[object Object]') when stringified.

### `apps/rph-demo/src/lib/server/execution/run-model-step.ts`

- typescript:S3776 625:23 Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed. [+14 locations]

### `apps/rph-demo/src/lib/server/execution/send-back.ts`

- typescript:S6551 84:95 'unit?.executionState ?? 'unknown'' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 84:27 'unit?.workLifecycleState ?? 'unknown'' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 85:33 'unit?.assuranceState ?? 'unknown'' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 104:49 '((engine.loadObject(id)?.state ?? {}) as { title?: unknown }).title ?? id' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 164:31 '((engine.loadObject(targetId)?.state ?? {}) as { undertakingId?: unknown }).undertakingId ?? ''' will use Object's default stringification format ('[object Object]') when stringified.

### `apps/rph-demo/src/lib/server/execution/session-rebuild.ts`

- typescript:S3776 123:29 Refactor this function to reduce its Cognitive Complexity from 24 to the 15 allowed. [+18 locations]
- typescript:S1121 136:12 Extract the assignment of "answer" from this expression.
- typescript:S6551 141:26 'item.call_id ?? ''' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 143:50 'item.name ?? ''' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 144:68 'item.name ?? ''' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S1121 144:12 Extract the assignment of "answer" from this expression.
- typescript:S1121 153:14 Extract the assignment of "answer" from this expression.
- typescript:S6551 159:26 'item.call_id ?? ''' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 172:87 'item.type ?? item.role ?? 'none'' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S7784 193:73 Prefer `structuredClone(…)` over `JSON.parse(JSON.stringify(…))` to create a deep clone.

### `apps/rph-demo/src/lib/server/execution/step-binding.ts`

- typescript:S3735 284:1 Remove this use of the "void" operator.
- typescript:S3735 285:1 Remove this use of the "void" operator.

### `apps/rph-demo/src/lib/server/execution/successor-feedback.ts`

- typescript:S3776 104:17 Refactor this function to reduce its Cognitive Complexity from 17 to the 15 allowed. [+13 locations]
- typescript:S4624 143:64 Refactor this code to not use nested template literals.
- typescript:S9382 196:42 Unexpected `await` inside a loop.
- typescript:S7750 242:4 Prefer `.findLast(…)` over `.filter(…).at(-1)`.
- typescript:S7750 293:16 Prefer `.findLast(…)` over `.filter(…).at(-1)`.
- typescript:S7750 296:28 Prefer `.find(…)` over `.filter(…)`.
- typescript:S3776 424:23 Refactor this function to reduce its Cognitive Complexity from 28 to the 15 allowed. [+21 locations]

### `apps/rph-demo/src/lib/server/floor.ts`

- typescript:S9382 1224:15 Unexpected `await` inside a loop.

### `apps/rph-demo/src/lib/server/measurement/d84-case.ts`

- typescript:S3776 58:17 Refactor this function to reduce its Cognitive Complexity from 23 to the 15 allowed. [+16 locations]

### `apps/rph-demo/src/lib/server/measurement/d84-files.ts`

- typescript:S3358 149:32 Extract this nested ternary operation into an independent statement.
- typescript:S7718 353:12 The catch parameter `left` should be named `error_`.

### `apps/rph-demo/src/lib/server/measurement/d84-folder.ts`

- typescript:S3776 99:17 Refactor this function to reduce its Cognitive Complexity from 24 to the 15 allowed. [+15 locations]
- typescript:S4624 164:90 Refactor this code to not use nested template literals.
- typescript:S6551 215:31 'row.object_type ?? ''' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 215:80 'row.state ?? '{}'' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S2871 226:62 Provide a compare function that depends on "String.localeCompare", to reliably sort elements alphabetically.
- typescript:S3776 242:17 Refactor this function to reduce its Cognitive Complexity from 40 to the 15 allowed. [+26 locations]
- typescript:S6582 283:6 Prefer using an optional chain expression instead, as it's more concise and easier to read.
- typescript:S4624 284:125 Refactor this code to not use nested template literals.
- typescript:S4624 308:123 Refactor this code to not use nested template literals.

### `apps/rph-demo/src/lib/server/measurement/d84-probes.ts`

- typescript:S6582 162:7 Prefer using an optional chain expression instead, as it's more concise and easier to read.
- typescript:S6671 400:87 Expected the Promise rejection reason to be an Error.
- typescript:S1121 420:61 Extract the assignment of "seen.refused" from this expression.
- typescript:S3776 461:23 Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed. [+16 locations]

### `apps/rph-demo/src/lib/server/measurement/d84-report.ts`

- typescript:S2871 121:53 Provide a compare function that depends on "String.localeCompare", to reliably sort elements alphabetically.

### `apps/rph-demo/src/lib/server/measurement/d84-roles.ts`

- typescript:S1121 457:68 Extract the assignment of "seen.refusedBecause" from this expression.
- typescript:S1121 472:68 Extract the assignment of "seen.refusedBecause" from this expression.
- typescript:S1121 500:68 Extract the assignment of "seen.refusedBecause" from this expression.
- typescript:S6582 506:9 Prefer using an optional chain expression instead, as it's more concise and easier to read.
- typescript:S1121 507:43 Extract the assignment of "seen.refusedBecause" from this expression.
- typescript:S3776 541:23 Refactor this function to reduce its Cognitive Complexity from 17 to the 15 allowed. [+17 locations]
- typescript:S7750 653:4 Prefer `.findLast(…)` over `.filter(…).at(-1)`.

### `apps/rph-demo/src/lib/server/measurement/d84.drive.ts`

- typescript:S8786 50:15 Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
- typescript:S4036 69:42 Make sure the "PATH" variable only contains fixed, unwriteable directories.

### `apps/rph-demo/src/lib/server/replay/recording.ts`

- typescript:S6582 998:6 Prefer using an optional chain expression instead, as it's more concise and easier to read.

### `apps/rph-demo/src/lib/server/replay/replay-executor.ts`

- typescript:S7784 73:16 Prefer `structuredClone(…)` over `JSON.parse(JSON.stringify(…))` to create a deep clone.
- typescript:S7503 104:8 Review this async function: it has no await expression.
- typescript:S9382 161:25 Unexpected `await` inside a loop.

### `apps/rph-demo/src/lib/server/replay/replay-store-rows.testing.ts`

- typescript:S9382 62:16 Unexpected `await` inside a loop.
- typescript:S9382 64:17 Unexpected `await` inside a loop.

### `apps/rph-demo/src/lib/server/replay/replayed-runner.ts`

- typescript:S9382 92:20 Unexpected `await` inside a loop.

### `apps/rph-demo/src/lib/server/tools/devin-historian.ts`

- typescript:S3776 290:17 Refactor this function to reduce its Cognitive Complexity from 20 to the 15 allowed. [+10 locations]
- typescript:S7781 326:60 Prefer `String#replaceAll()` over `String#split().join()`.
- typescript:S9382 398:3 Unexpected `await` inside a loop.
- typescript:S9382 432:34 Unexpected `await` inside a loop.
- typescript:S9382 440:4 Unexpected `await` inside a loop.
- typescript:S9382 442:4 Unexpected `await` inside a loop.
- typescript:S3776 1230:10 Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed. [+14 locations]

### `apps/rph-demo/src/lib/server/tools/devin-reviewer.ts`

- typescript:S3776 428:23 Refactor this function to reduce its Cognitive Complexity from 21 to the 15 allowed. [+14 locations]
- typescript:S9382 513:5 Unexpected `await` inside a loop.
- typescript:S9382 517:16 Unexpected `await` inside a loop.
- typescript:S9382 523:5 Unexpected `await` inside a loop.
- typescript:S7750 638:5 Prefer `.findLast(…)` over `.filter(…).at(-1)`.

### `apps/rph-demo/src/lib/server/tools/pi-executor.ts`

- typescript:S3776 322:50 Refactor this function to reduce its Cognitive Complexity from 19 to the 15 allowed. [+13 locations]

### `apps/rph-demo/src/lib/server/workbench.ts`

- typescript:S6606 247:2 Prefer using nullish coalescing operator (`??=`) instead of an assignment expression, as it is simpler to read.

### `apps/rph-demo/src/routes/pwa/[id]/agent/+server.ts`

- typescript:S9382 154:4 Unexpected `await` inside a loop.
- typescript:S9382 164:12 Unexpected `await` inside a loop.

### `apps/rph-demo/src/routes/undertakings/[id]/+page.server.ts`

- typescript:S3776 485:50 Refactor this function to reduce its Cognitive Complexity from 37 to the 15 allowed. [+25 locations]
- typescript:S9382 1591:6 Unexpected `await` inside a loop.
- typescript:S9382 1925:18 Unexpected `await` inside a loop.
- typescript:S7750 2300:4 Prefer `.findLast(…)` over `.filter(…).at(-1)`.
- typescript:S6551 2303:79 'artifact.state.storageKey ?? ''' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 2321:65 '(c as { text?: unknown }).text ?? ''' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 2341:97 'artifact.contentHash ?? ''' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S6551 2341:62 'artifact.storageKey ?? ''' will use Object's default stringification format ('[object Object]') when stringified.
- typescript:S3776 2482:16 Refactor this function to reduce its Cognitive Complexity from 121 to the 15 allowed. [+67 locations]
- typescript:S9382 3290:26 Unexpected `await` inside a loop.
- typescript:S3358 3404:128 Extract this nested ternary operation into an independent statement.
- typescript:S4624 3404:162 Refactor this code to not use nested template literals.
- typescript:S3358 3426:80 Extract this nested ternary operation into an independent statement.
- typescript:S3776 3633:36 Refactor this function to reduce its Cognitive Complexity from 24 to the 15 allowed. [+19 locations]
- typescript:S9382 4583:8 Unexpected `await` inside a loop.
- typescript:S9382 4594:8 Unexpected `await` inside a loop.
- typescript:S3776 4778:41 Refactor this function to reduce its Cognitive Complexity from 18 to the 15 allowed. [+18 locations]
- typescript:S4624 4901:38 Refactor this code to not use nested template literals.

### `packages/rph-application/src/command-bus.ts`

- typescript:S3358 680:9 Extract this nested ternary operation into an independent statement.
- typescript:S3776 834:10 Refactor this function to reduce its Cognitive Complexity from 39 to the 15 allowed. [+17 locations]
- typescript:S3358 864:8 Extract this nested ternary operation into an independent statement.

### `packages/rph-application/src/exchange-resolution.ts`

- typescript:S9382 182:44 Unexpected `await` inside a loop.

### `packages/rph-application/src/execution-invocation.ts`

- typescript:S8786 218:12 Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
- typescript:S8786 220:12 Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.

### `packages/rph-application/src/handlers/assurance.ts`

- typescript:S3776 2303:84 Refactor this function to reduce its Cognitive Complexity from 21 to the 15 allowed. [+16 locations]

### `packages/rph-application/src/handlers/decomposition.ts`

- typescript:S6582 72:5 Prefer using an optional chain expression instead, as it's more concise and easier to read.
- typescript:S4323 547:45 Replace this union type with a type alias. [+2 locations]

### `packages/rph-application/src/handlers/floor-gate.ts`

- typescript:S6582 368:5 Prefer using an optional chain expression instead, as it's more concise and easier to read.

### `packages/rph-application/src/handlers/intent.ts`

- typescript:S6551 503:49 'link' may use Object's default stringification format ('[object Object]') when stringified.

### `packages/rph-application/src/handlers/model-exchange.ts`

- typescript:S3776 113:76 Refactor this function to reduce its Cognitive Complexity from 98 to the 15 allowed. [+63 locations]

### `packages/rph-application/src/handlers/rework-authorization.ts`

- typescript:S4624 73:101 Refactor this code to not use nested template literals.

### `packages/rph-application/src/prompt-render.ts`

- typescript:S6353 28:52 Use concise character class syntax '\w' instead of '[A-Za-z0-9_]'.

### `packages/rph-assurance/src/validators.ts`

- typescript:S3358 534:55 Extract this nested ternary operation into an independent statement.
- typescript:S9382 734:17 Unexpected `await` inside a loop.

### `packages/rph-contracts/src/envelopes.ts`

- typescript:S1874 99:49 'ZodTypeAny' is deprecated.
- typescript:S1874 140:47 'ZodTypeAny' is deprecated.

### `packages/rph-contracts/src/gen/schema-manifest.ts`

- typescript:S1874 31:67 'ZodTypeAny' is deprecated.

### `packages/rph-contracts/src/validate.ts`

- typescript:S1874 54:41 'ZodTypeAny' is deprecated.
- typescript:S1874 62:47 'ZodTypeAny' is deprecated.
- typescript:S1874 64:33 'ZodTypeAny' is deprecated.
- typescript:S1874 73:21 'ZodTypeAny' is deprecated.

### `packages/rph-domain/src/execution.ts`

- typescript:S6582 320:6 Prefer using an optional chain expression instead, as it's more concise and easier to read.

### `packages/rph-domain/src/governance.ts`

- typescript:S6582 287:7 Prefer using an optional chain expression instead, as it's more concise and easier to read.

### `packages/rph-engine/src/replay.ts`

- typescript:S7750 107:30 Prefer `.findLast(…)` over `.filter(…).at(-1)`.
- typescript:S7750 108:25 Prefer `.findLast(…)` over `.filter(…).at(-1)`.

### `packages/rph-ports/src/ports/process-runner.ts`

- typescript:S7750 252:5 Prefer `.findLast(…)` over `.filter(…).at(-1)`.
- typescript:S8786 325:70 Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.

### `packages/rph-ports/src/ports/workspace.ts`

- typescript:S8786 227:29 Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
- typescript:S8786 230:43 Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.

### `packages/rph-projections/src/handoff-order.ts`

- typescript:S4138 121:2 Use a "for...of" loop, since the index is only used to read array elements.

### `scripts/census/derive-invariant-limbs.ts`

- typescript:S8786 55:15 Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
- typescript:S7780 114:30 `String.raw` should be used to avoid escaping `\`.

### `scripts/coverage-floor.ts`

- typescript:S2871 169:69 Provide a compare function that depends on "String.localeCompare", to reliably sort elements alphabetically.
- typescript:S2871 170:71 Provide a compare function that depends on "String.localeCompare", to reliably sort elements alphabetically.

### `scripts/export-guard-core.ts`

- typescript:S3776 92:17 Refactor this function to reduce its Cognitive Complexity from 22 to the 15 allowed. [+12 locations]

### `scripts/fence-skeleton/core.ts`

- typescript:S2871 739:33 Provide a compare function that depends on "String.localeCompare", to reliably sort elements alphabetically.
- typescript:S3358 749:62 Extract this nested ternary operation into an independent statement.
- typescript:S2871 749:116 Provide a compare function that depends on "String.localeCompare", to reliably sort elements alphabetically.
- typescript:S7758 783:18 Prefer `String#codePointAt()` over `String#charCodeAt()`.

### `scripts/mutants/run.ts`

- typescript:S7750 1031:5 Prefer `.findLast(…)` over `.filter(…).at(-1)`.
- typescript:S7780 1034:26 `String.raw` should be used to avoid escaping `\`.

### `scripts/mutants/scope-core.ts`

- typescript:S4782 53:16 Consider removing 'undefined' type or '?' specifier, one of them is redundant. [+1 location]

### `scripts/mutants/scope.ts`

- typescript:S4036 105:23 Make sure the "PATH" variable only contains fixed, unwriteable directories.
- typescript:S4036 193:22 Make sure the "PATH" variable only contains fixed, unwriteable directories.

### `scripts/phase7/continuation-custody.ts`

- typescript:S3776 149:10 Refactor this function to reduce its Cognitive Complexity from 45 to the 15 allowed. [+26 locations]
- typescript:S7765 244:26 Use `.includes()` instead of `.some()` when checking value existence.
- typescript:S7765 305:11 Use `.includes()` instead of `.some()` when checking value existence.
- typescript:S3776 448:17 Refactor this function to reduce its Cognitive Complexity from 19 to the 15 allowed. [+11 locations]

### `scripts/phase7/continuation-receipt.ts`

- typescript:S7776 46:7 `END_REASONS` should be a `Set`, and use `END_REASONS.has()` to check existence or non-existence.
- typescript:S7758 98:51 Prefer `String#codePointAt()` over `String#charCodeAt()`.
- typescript:S7765 124:23 Use `.includes()` instead of `.some()` when checking value existence.
- typescript:S7765 337:12 Use `.includes()` instead of `.some()` when checking value existence.

### `scripts/phase7/faithful-wordfreq.js`

- javascript:S3776 68:10 Refactor this function to reduce its Cognitive Complexity from 19 to the 15 allowed. [+13 locations]
- javascript:S3358 106:30 Extract this nested ternary operation into an independent statement.
- javascript:S3776 109:16 Refactor this function to reduce its Cognitive Complexity from 22 to the 15 allowed. [+13 locations]

### `scripts/phase7/half-b.ts`

- typescript:S7750 453:5 Prefer `.findLast(…)` over `.filter(…).at(-1)`.

### `scripts/phase7/negative-control.ts`

- typescript:S9382 267:15 Unexpected `await` inside a loop.

### `scripts/phase7/node-tests.ts`

- typescript:S4036 82:13 Make sure the "PATH" variable only contains fixed, unwriteable directories.

### `scripts/phase7/rerun-commands.ts`

- typescript:S7780 343:24 `String.raw` should be used to avoid escaping `\`.
- typescript:S9382 473:19 Unexpected `await` inside a loop.

### `scripts/phase7/run-archive.ts`

- typescript:S4624 861:35 Refactor this code to not use nested template literals.
- typescript:S7750 957:6 Prefer `.findLast(…)` over `.filter(…).pop()`.

### `scripts/phase7/run-report-core.ts`

- typescript:S7750 2004:23 Prefer `.findLast(…)` over `.filter(…).at(-1)`.
- typescript:S3358 2216:54 Extract this nested ternary operation into an independent statement.
- typescript:S7750 2759:11 Prefer `.findLast(…)` over `.filter(…).at(-1)`.
- typescript:S7750 3436:12 Prefer `.findLast(…)` over `.filter(…).at(-1)`.
- typescript:S3358 3698:38 Extract this nested ternary operation into an independent statement.
- typescript:S7750 4051:57 Prefer `.findLast(…)` over `.filter(…).at(-1)`.
- typescript:S4624 4184:38 Refactor this code to not use nested template literals.
- typescript:S107 4816:1 Function 'unitView' has too many parameters (8). Maximum allowed is 7.
- typescript:S3358 5018:78 Extract this nested ternary operation into an independent statement.
- typescript:S3776 5157:17 Refactor this function to reduce its Cognitive Complexity from 21 to the 15 allowed. [+21 locations]
- typescript:S4782 5162:24 Consider removing 'undefined' type or '?' specifier, one of them is redundant. [+1 location]
- typescript:S4624 5368:71 Refactor this code to not use nested template literals.
- typescript:S8786 5451:53 Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
- typescript:S4624 5685:42 Refactor this code to not use nested template literals.
- typescript:S4624 5686:43 Refactor this code to not use nested template literals.

### `scripts/phase7/run-report.ts`

- typescript:S7722 355:43 Error message should not be an empty string.

### `scripts/phase7/seeded-faults.ts`

- typescript:S9382 265:14 Unexpected `await` inside a loop.
- typescript:S9382 581:24 Unexpected `await` inside a loop.

### `scripts/phase7/spawn-check.ts`

- typescript:S9382 273:56 Unexpected `await` inside a loop.

### `scripts/reviewer-qual/check-core.ts`

- typescript:S7780 231:56 `String.raw` should be used to avoid escaping `\`.
- typescript:S7780 233:36 `String.raw` should be used to avoid escaping `\`.
- typescript:S6582 309:6 Prefer using an optional chain expression instead, as it's more concise and easier to read.
- typescript:S3735 337:11 Remove this use of the "void" operator.
- typescript:S9382 889:4 Unexpected `await` inside a loop.
- typescript:S9382 915:90 Unexpected `await` inside a loop.
- typescript:S9382 918:4 Unexpected `await` inside a loop.
- typescript:S9382 1106:17 Unexpected `await` inside a loop.

### `scripts/reviewer-qual/decision-model-live-check.ts`

- typescript:S6582 80:28 Prefer using an optional chain expression instead, as it's more concise and easier to read.
- typescript:S4036 246:23 Make sure the "PATH" variable only contains fixed, unwriteable directories.

### `scripts/reviewer-qual/decision-model-pointer.ts`

- typescript:S7780 97:51 `String.raw` should be used to avoid escaping `\`.

### `scripts/reviewer-qual/decision-model-records.ts`

- typescript:S3776 229:23 Refactor this function to reduce its Cognitive Complexity from 59 to the 15 allowed. [+30 locations]
- typescript:S9382 261:15 Unexpected `await` inside a loop.
- typescript:S9382 290:4 Unexpected `await` inside a loop.
- typescript:S9382 293:19 Unexpected `await` inside a loop.
- typescript:S9382 310:19 Unexpected `await` inside a loop.
- typescript:S9382 553:4 Unexpected `await` inside a loop.
- typescript:S9382 554:18 Unexpected `await` inside a loop.

### `scripts/reviewer-qual/fingerprint.ts`

- typescript:S9382 427:16 Unexpected `await` inside a loop.
- typescript:S9382 432:21 Unexpected `await` inside a loop.
- typescript:S9382 475:13 Unexpected `await` inside a loop.
- typescript:S9382 527:4 Unexpected `await` inside a loop.
- typescript:S1121 537:77 Extract the assignment of "skeletonDigest" from this expression.

### `scripts/reviewer-qual/malformations.ts`

- typescript:S3776 112:25 Refactor this function to reduce its Cognitive Complexity from 20 to the 15 allowed. [+11 locations]

### `scripts/reviewer-qual/ollama-transport.ts`

- typescript:S9382 84:4 Unexpected `await` inside a loop.

### `scripts/reviewer-qual/preflight.ts`

- typescript:S7781 75:65 Use `replaceAll()` with a string literal instead of this global regex.
- typescript:S6557 75:6 Use the 'String#endsWith' method instead.

### `scripts/reviewer-qual/probes.ts`

- typescript:S4624 459:68 Refactor this code to not use nested template literals.

### `scripts/reviewer-qual/record.ts`

- typescript:S7780 449:18 `String.raw` should be used to avoid escaping `\`.
- typescript:S6582 596:3 Prefer using an optional chain expression instead, as it's more concise and easier to read.

### `scripts/reviewer-qual/rescore.ts`

- typescript:S9382 126:13 Unexpected `await` inside a loop.

### `scripts/reviewer-qual/run.ts`

- typescript:S7750 276:4 Prefer `.findLast(…)` over `.filter(…).at(-1)`.

### `scripts/reviewer-qual/runner.ts`

- typescript:S107 347:1 Async function 'scoreDeclared' has too many parameters (8). Maximum allowed is 7.
- typescript:S9382 689:15 Unexpected `await` inside a loop.

### `scripts/sonar/baseline-history.ts`

- typescript:S4624 3129:110 Refactor this code to not use nested template literals.

### `scripts/sonar/batch-runner.cjs`

- javascript:S4036 99:23 Make sure the "PATH" variable only contains fixed, unwriteable directories.

### `scripts/sonar/census.ts`

- typescript:S4036 53:19 Make sure the "PATH" variable only contains fixed, unwriteable directories.

### `scripts/sonar/exceptions.ts`

- typescript:S4624 464:72 Refactor this code to not use nested template literals.
- typescript:S3776 522:17 Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed. [+13 locations]
- typescript:S7758 2976:47 Prefer `String#codePointAt()` over `String#charCodeAt()`.

### `scripts/sonar/runner-core.cjs`

- javascript:S7758 1643:21 Prefer `String#codePointAt()` over `String#charCodeAt()`.
- javascript:S7758 1644:21 Prefer `String#codePointAt()` over `String#charCodeAt()`.
- javascript:S3776 1841:10 Refactor this function to reduce its Cognitive Complexity from 19 to the 15 allowed. [+8 locations]

### `scripts/sonar/sweep.ts`

- typescript:S4624 1171:26 Refactor this code to not use nested template literals.

### `scripts/toolchain/boundary.ts`

- typescript:S4036 80:22 Make sure the "PATH" variable only contains fixed, unwriteable directories.
- typescript:S4036 93:22 Make sure the "PATH" variable only contains fixed, unwriteable directories.

### `scripts/toolchain/compare-builds.ts`

- typescript:S4036 101:23 Make sure the "PATH" variable only contains fixed, unwriteable directories.

### `scripts/toolchain/machine.ts`

- typescript:S4036 88:22 Make sure the "PATH" variable only contains fixed, unwriteable directories.

### `scripts/toolchain/review.ts`

- typescript:S4036 80:24 Make sure the "PATH" variable only contains fixed, unwriteable directories.

### `scripts/tracker/ingest.ts`

- typescript:S8786 244:15 Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.

### `verif/arrow-command-census.ts`

- typescript:S4158 1161:28 Review this usage of "EXEMPT" as it can only be empty here.

### `verif/bun-pairs.ts`

- typescript:S3776 70:10 Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed. [+8 locations]
- typescript:S7758 74:24 Prefer `String.fromCodePoint()` over `String.fromCharCode()`.

### `verif/fixtures/phase7/reference/src/options.js`

- javascript:S6353 31:9 Use concise character class syntax '\d' instead of '[0-9]'.
- javascript:S3776 40:17 Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed. [+12 locations]

### `verif/reviewer-qualification-hermetic.ts`

- typescript:S4036 36:16 Make sure the "PATH" variable only contains fixed, unwriteable directories.
- typescript:S4036 37:16 Make sure the "PATH" variable only contains fixed, unwriteable directories.

### `verif/slice-ledger.ts`

- typescript:S4036 64:27 Make sure the "PATH" variable only contains fixed, unwriteable directories.

### `verif/sonar-records-fixture.ts`

- typescript:S4624 114:173 Refactor this code to not use nested template literals.
- typescript:S4036 266:23 Make sure the "PATH" variable only contains fixed, unwriteable directories.
- typescript:S4624 916:95 Refactor this code to not use nested template literals.

### `verif/unicode-categories.ts`

- typescript:S2310 55:22 Remove this assignment of "cp". [+1 location]
- typescript:S7758 74:18 Prefer `String#codePointAt()` over `String#charCodeAt()`.
- typescript:S7780 85:20 `String.raw` should be used to avoid escaping `\`.
- typescript:S7755 116:21 Prefer `.at(…)` over `[….length - index]`.
- typescript:S6582 117:7 Prefer using an optional chain expression instead, as it's more concise and easier to read.

### `verif/unicode-census.ts`

- typescript:S7780 69:62 `String.raw` should be used to avoid escaping `\`.
- typescript:S7780 71:98 `String.raw` should be used to avoid escaping `\`.
- typescript:S7780 73:41 `String.raw` should be used to avoid escaping `\`.
- typescript:S3776 124:10 Refactor this function to reduce its Cognitive Complexity from 21 to the 15 allowed. [+17 locations]
- typescript:S3358 152:7 Extract this nested ternary operation into an independent statement.
- typescript:S8786 175:39 Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
- typescript:S3776 183:17 Refactor this function to reduce its Cognitive Complexity from 18 to the 15 allowed. [+10 locations]
- typescript:S7780 242:15 `String.raw` should be used to avoid escaping `\`.
- typescript:S7780 243:49 `String.raw` should be used to avoid escaping `\`.
- typescript:S7780 243:22 `String.raw` should be used to avoid escaping `\`.
- typescript:S4624 259:78 Refactor this code to not use nested template literals.

### `verif/unicode-folds.ts`

- typescript:S6582 78:7 Prefer using an optional chain expression instead, as it's more concise and easier to read.
- typescript:S3776 180:10 Refactor this function to reduce its Cognitive Complexity from 24 to the 15 allowed. [+9 locations]
- typescript:S4624 238:113 Refactor this code to not use nested template literals.
- typescript:S7758 248:18 Prefer `String#codePointAt()` over `String#charCodeAt()`.
- typescript:S4043 316:69 Move this array "sort" operation to a separate statement or replace it with "toSorted".
- typescript:S3776 348:17 Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed. [+9 locations]
- typescript:S4624 378:87 Refactor this code to not use nested template literals.
- typescript:S4624 378:141 Refactor this code to not use nested template literals.

### `verif/unread-refusal-guard.ts`

- typescript:S8786 65:62 Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
- typescript:S8786 69:15 Simplify this regular expression to reduce its runtime, as it has super-linear performance due to backtracking.
