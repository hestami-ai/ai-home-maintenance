# Sonar exceptions — JPWB

<!-- Generated from docs/operations/sonar-exceptions.json by `bun run sonar:exceptions`; do not edit by hand. -->

The Sonar findings JPWB leaves in place on purpose, each under JAN-ENGC-001 §7.4 and approved by a register ruling that names it. The procedure is `docs/operations/sonarqube.md` §8. The source is `docs/operations/sonar-exceptions.json`; `verif/sonar-exceptions.test.ts` joins it with the markers in the Sonar scope and checks this page against it.

At a site, a finding left in place carries the marker `// eslint-disable-next-line <rule> -- EXC-nnn <reason>`. No other ESLint directive that can turn a rule off is admitted in the Sonar scope, and no comment may start with NOSONAR.

## Exceptions

No exception is recorded.

## Baselines

Findings older than the gate, held as counts per file and rule that may only fall (JAN-SONARCM D-2 and D-4). Each baseline is one item, with its file; the procedure is `docs/operations/sonarqube.md` §9.

No baseline is recorded.

## Folders whose bytes a test pins

A finding in these folders cannot take a marker without re-pinning the test, so its entry is `pinned`: located by path, rule and count, and held by the engine baseline (route (b)).

| Folder | Pinned by | The pin, in the test's words |
| --- | --- | --- |
| `verif/fixtures/phase7/reference/` | `verif/phase7-rerun-commands.test.ts` | "An edit to any file of the reference changes this digest" |

## The 15 rule names the plugin shares with ESLint core or typescript-eslint

The rule names eslint-plugin-sonarjs shares with ESLint core or typescript-eslint, derived from the packages' own metadata: each plugin rule folder's eslintId and sonarKey, against ESLint's built-in rules and typescript-eslint's plugin rules. The engine matches a marker by its rule name's last segment, so a marker naming the shared rule may also silence the Sonar rule (DESIGN-sonar-configuration-management.md F-5, D-5). Derived from eslint-plugin-sonarjs 4.2.2, eslint 9.39.5, @typescript-eslint/eslint-plugin 8.63.0.

| Plugin rule | Sonar key | Languages | Shared with | Effect of a marker naming the shared rule |
| --- | --- | --- | --- | --- |
| `block-scoped-var` | S2392 | js, ts | `block-scoped-var` (ESLint core) | Not measured. Inferred from the engine's last-segment matching and the measured S1481 case: a marker naming the shared rule would also silence this Sonar rule in the engine. |
| `max-lines` | S104 | js, ts | `max-lines` (ESLint core) | Not measured. Inferred from the engine's last-segment matching and the measured S1481 case: a marker naming the shared rule would also silence this Sonar rule in the engine. |
| `max-lines-per-function` | S138 | js, ts | `max-lines-per-function` (ESLint core) | Not measured. Inferred from the engine's last-segment matching and the measured S1481 case: a marker naming the shared rule would also silence this Sonar rule in the engine. |
| `no-array-delete` | S2870 | js, ts | `@typescript-eslint/no-array-delete` (typescript-eslint) | Not measured. Inferred from the engine's last-segment matching and the measured S1481 case: a marker naming the shared rule would also silence this Sonar rule in the engine. |
| `no-control-regex` | S6324 | js, ts | `no-control-regex` (ESLint core) | Not measured. Inferred from the engine's last-segment matching and the measured S1481 case: a marker naming the shared rule would also silence this Sonar rule in the engine. |
| `no-delete-var` | S3001 | js, ts | `no-delete-var` (ESLint core) | Not measured. Inferred from the engine's last-segment matching and the measured S1481 case: a marker naming the shared rule would also silence this Sonar rule in the engine. |
| `no-empty-character-class` | S2639 | js, ts | `no-empty-character-class` (ESLint core) | Not measured. Inferred from the engine's last-segment matching and the measured S1481 case: a marker naming the shared rule would also silence this Sonar rule in the engine. |
| `no-fallthrough` | S128 | js, ts | `no-fallthrough` (ESLint core) | Not measured. Inferred from the engine's last-segment matching and the measured S1481 case: a marker naming the shared rule would also silence this Sonar rule in the engine. |
| `no-invalid-regexp` | S5856 | js, ts | `no-invalid-regexp` (ESLint core) | Not measured. Inferred from the engine's last-segment matching and the measured S1481 case: a marker naming the shared rule would also silence this Sonar rule in the engine. |
| `no-labels` | S1119 | js, ts | `no-labels` (ESLint core) | Not measured. Inferred from the engine's last-segment matching and the measured S1481 case: a marker naming the shared rule would also silence this Sonar rule in the engine. |
| `no-misleading-character-class` | S5868 | js, ts | `no-misleading-character-class` (ESLint core) | Not measured. Inferred from the engine's last-segment matching and the measured S1481 case: a marker naming the shared rule would also silence this Sonar rule in the engine. |
| `no-regex-spaces` | S6326 | js, ts | `no-regex-spaces` (ESLint core) | Not measured. Inferred from the engine's last-segment matching and the measured S1481 case: a marker naming the shared rule would also silence this Sonar rule in the engine. |
| `no-unused-vars` | S1481 | js | `no-unused-vars`, `@typescript-eslint/no-unused-vars` (ESLint core and typescript-eslint) | Measured (V-9, S1, 2026-11-17): a marker naming ESLint core's no-unused-vars silenced the engine's javascript:S1481 on a JavaScript seed, while lint's sonarjs/no-unused-vars on a TypeScript seed was not silenced. The engine has no typescript:S1481. |
| `no-useless-catch` | S2737 | js, ts | `no-useless-catch` (ESLint core) | Not measured. Inferred from the engine's last-segment matching and the measured S1481 case: a marker naming the shared rule would also silence this Sonar rule in the engine. |
| `prefer-regexp-exec` | S6594 | js, ts | `@typescript-eslint/prefer-regexp-exec` (typescript-eslint) | Not measured. Inferred from the engine's last-segment matching and the measured S1481 case: a marker naming the shared rule would also silence this Sonar rule in the engine. |

## The marker proof (V-9)

V-9 (DESIGN-sonar-configuration-management.md V-9): one directive serves both channels. S1 ran it with the bare directive (2026-11-17); S5 completed it with the full marker form for each family of rule name the 23 refusal sites use, and measured V-10's NOSONAR rule (2026-11-18). Each case's messages are the channels' own, copied from the runs' outputs; the seeds and outputs stay outside the repository, as S1's one-off proofs did.

| Case | Marker | Engine | Lint | Runs |
| --- | --- | --- | --- | --- |
| No marker, on a function of cognitive complexity 16 | (none) | typescript:S3776 reported: "Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed." | sonarjs/cognitive-complexity reported: "Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed." | S1-engine-ts, S1-lint, S5-engine, S5-lint |
| A marker naming the rule, with no reason | `// eslint-disable-next-line sonarjs/cognitive-complexity` | Nothing reported. | Nothing reported. | S1-engine-ts, S1-lint |
| The full marker form, naming the plugin's rule | `// eslint-disable-next-line sonarjs/cognitive-complexity -- EXC-001 V-9 completion: the full marker form` | Nothing reported. | Nothing reported. | S5-engine, S5-lint |
| A marker naming another rule | `// eslint-disable-next-line sonarjs/no-identical-functions` | typescript:S3776 reported: "Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed." | "Unused eslint-disable directive (no problems were reported from 'sonarjs/no-identical-functions')." (a warning) sonarjs/cognitive-complexity reported: "Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed." | S1-engine-ts, S1-lint |
| A marker naming a rule lint does not load | `// eslint-disable-next-line unicorn/no-array-for-each` | typescript:S3776 reported: "Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed." | unicorn/no-array-for-each reported: "Definition for rule 'unicorn/no-array-for-each' was not found." sonarjs/cognitive-complexity reported: "Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed." | S1-engine-ts, S1-lint |
| The full marker form, naming typescript-eslint's rule for S6582, which Sonar modified | `// eslint-disable-next-line @typescript-eslint/prefer-optional-chain -- EXC-002 V-9 completion: a typescript-eslint name` | Nothing reported. Unmarked: typescript:S6582 reported: "Prefer using an optional chain expression instead, as it's more concise and easier to read." | Nothing reported. Unmarked: @typescript-eslint/prefer-optional-chain reported: "Prefer using an optional chain expression instead, as it's more concise and easier to read." | S5-engine, S5-lint |
| The full marker form, naming unicorn's rule for S7758 | `// eslint-disable-next-line unicorn/prefer-code-point -- EXC-003 V-9 completion: a unicorn name` | Nothing reported. Unmarked: typescript:S7758 reported: "Prefer `String#codePointAt()` over `String#charCodeAt()`." | unicorn/prefer-code-point reported: "Definition for rule 'unicorn/prefer-code-point' was not found." Unmarked: Nothing reported. Lint does not load unicorn. | S5-engine, S5-lint |
| The full marker form, naming ESLint core's rule for S6325 | `// eslint-disable-next-line prefer-regex-literals -- EXC-004 V-9 completion: an ESLint core name` | Nothing reported. Unmarked: typescript:S6325 reported: "Use a regular expression literal instead of the 'RegExp' constructor." | Nothing reported. Unmarked: prefer-regex-literals reported: "Use a regular expression literal instead of the 'RegExp' constructor." | S5-engine, S5-lint |
| A marker naming ESLint core's no-unused-vars, a name the plugin shares (S1481): the engine on a JavaScript seed, lint on a TypeScript one | `// eslint-disable-next-line no-unused-vars` | javascript:S1854 reported: "The value assigned to "spare" is never read. Use it or remove this assignment." Unmarked: javascript:S1481 reported: "Remove the declaration of the unused 'spare' variable." javascript:S1854 reported: "The value assigned to "spare" is never read. Use it or remove this assignment." | "Unused eslint-disable directive (no problems were reported from 'no-unused-vars')." (a warning) sonarjs/no-unused-vars reported: "Remove the declaration of the unused 'spare' variable." sonarjs/no-dead-store reported: "Remove this useless assignment to variable "spare"." Unmarked: sonarjs/no-unused-vars reported: "Remove the declaration of the unused 'spare' variable." sonarjs/no-dead-store reported: "Remove this useless assignment to variable "spare"." | S1-engine-js, S1-lint |
| A marker naming typescript-eslint's no-unused-vars on a TypeScript seed; the engine has no typescript:S1481 | `// eslint-disable-next-line @typescript-eslint/no-unused-vars` | typescript:S1854 reported: "The value assigned to "spare" is never read. Use it or remove this assignment." Unmarked: typescript:S1854 reported: "The value assigned to "spare" is never read. Use it or remove this assignment." | @typescript-eslint/no-unused-vars reported: "Definition for rule '@typescript-eslint/no-unused-vars' was not found." sonarjs/no-unused-vars reported: "Remove the declaration of the unused 'spare' variable." sonarjs/no-dead-store reported: "Remove this useless assignment to variable "spare"." S1-lint did not load typescript-eslint's plugin. | S1-engine-ts, S1-lint |
| S2925 in apps/rph-demo/e2e/, with the properties' test inclusions passed as the test pattern | (none) | typescript:S2925 reported 6 times, at the 6 places cycle 6 met it in phase7-half-b.e2e.ts and pwa-designer-gallery.e2e.ts, though neither file matches the test pattern: "Replace this fixed wait with a synchronization on an observable condition." | Not run. | S1-engine-e2e |
| NOSONAR at the start of a comment on the reported line | `// NOSONAR` | Nothing reported. | sonarjs/cognitive-complexity reported: "Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed." | S5-engine, S5-lint |
| The same in lower case | `// nosonar` | Nothing reported. | sonarjs/cognitive-complexity reported: "Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed." | S5-engine, S5-lint |
| A comment on the reported line that mentions NOSONAR later in its text | `// a comment that mentions NOSONAR later` | typescript:S3776 reported: "Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed." | sonarjs/cognitive-complexity reported: "Refactor this function to reduce its Cognitive Complexity from 16 to the 15 allowed." | S5-engine, S5-lint |

### The runs

| Run | Date | Channel | Configuration | Files |
| --- | --- | --- | --- | --- |
| S1-engine-ts | 2026-11-17 | engine | tree ab504c960e651ac1bfd76359284eb7800a941db1, with 9 uncommitted paths (the seeds and the census); extension 6.3.0, languageServer 6.3.0.79979, sonarjs 14.4.0.46458, jre 21.0.12.1; Node 24.22.3; rule set sha256 652fd49176b6705da4c4c82809e2d4967fe91502eebb6283d456f6a92660f020; census sha256 623980359916604a0b827fecea8517c81aa337f93b9cfc3870024d2388711965 | 7 |
| S1-engine-js | 2026-11-17 | engine | tree ab504c960e651ac1bfd76359284eb7800a941db1, with 11 uncommitted paths (the seeds and the census); extension 6.3.0, languageServer 6.3.0.79979, sonarjs 14.4.0.46458, jre 21.0.12.1; Node 24.22.3; rule set sha256 652fd49176b6705da4c4c82809e2d4967fe91502eebb6283d456f6a92660f020; census sha256 5c69230fed8161da1fb7d6c149a4e36f16e566f7f8c70937c536a28ea60547dd | 2 |
| S1-engine-e2e | 2026-11-17 | engine | tree ab504c960e651ac1bfd76359284eb7800a941db1, with 8 uncommitted paths (the seeds and the census); extension 6.3.0, languageServer 6.3.0.79979, sonarjs 14.4.0.46458, jre 21.0.12.1; Node 24.22.3; rule set sha256 652fd49176b6705da4c4c82809e2d4967fe91502eebb6283d456f6a92660f020; census sha256 8b41c900561780557a907dc517a22e6d445a83a0fc0f6e17f927bcac84ba64a1 | 2 |
| S1-lint | 2026-11-17 | lint | eslint 9.39.5, @eslint/js 9.39.5, eslint-plugin-sonarjs 4.2.2, typescript-eslint 8.63.0, typescript 5.9.3; eslint-plugin-sonarjs's recommended set, typed through typescript-eslint's projectService, with unused directives reported as warnings | 7 |
| S5-engine | 2026-11-18 | engine | tree 44b8482edac53ef0b3e76663bf7ee288b796a519, with 12 uncommitted paths (the seeds and the census); extension 6.3.0, languageServer 6.3.0.79979, sonarjs 14.4.0.46458, jre 21.0.12.1; Node 24.22.3; rule set sha256 652fd49176b6705da4c4c82809e2d4967fe91502eebb6283d456f6a92660f020; census sha256 308f31272e80ec9054bdd832146b224b35244b62d58ba33f292d73c3f866035c | 11 |
| S5-lint | 2026-11-18 | lint | eslint 9.39.5, @eslint/js 9.39.5, eslint-plugin-sonarjs 4.2.2, typescript-eslint 8.63.0, typescript 5.9.3; S1-lint's, with @typescript-eslint/prefer-optional-chain and prefer-regex-literals on as errors | 11 |
