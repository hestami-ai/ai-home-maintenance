# SonarLint 6.4.0, the Sonar engine of record from 2026-12-03

The record of package S1b of `JAN-SONARCM` (`docs/_working/ROADMAP-toolchain-and-sonar.md` §4, S1b): what the new
engine is, how it was measured, and the inputs the measurements read. The inputs are kept here, with their hashes,
because S1's were lost with the scratch folder they were kept in.

## The engine

| Part | Before (6.3.0) | From 2026-12-03 (6.4.0) |
| --- | --- | --- |
| The SonarLint extension | 6.3.0 | 6.4.0 |
| Its language server | 6.3.0.79979 | 6.4.0.80007 |
| SonarJS | 14.4.0.46458 | 14.5.0.46527 |
| Its bundled JRE | 21.0.12.1 | 21.0.13 |

Each value was read from two places: the extension's version from its `package.json` and its folder's name; the
language server's and SonarJS's from the `jarDependencies` in that `package.json` and from the jars' own manifests;
the JRE's from its `release` file and its folder's name. Every 6.4.0 run below also logged the server's own line,
*"Plugin version: [14.5.0.46527]"* (the 6.3.0 control runs, *"[14.4.0.46458]"*).

On 2026-12-02 the Devin IDE's own extension auto-update installed 6.4.0 beside 6.3.0, from 14:46:37Z (its folder
in place at 14:48:54Z), and marked 6.3.0 removed at 14:48:55Z (the IDE's shared-process log), though the
extension's metadata said `"pinned": true`. From then on `toolchain:check`'s condition 7 failed on this machine in
every checkout carrying T0. The sponsor ruled the move on 2026-12-03: *"Update to 6.4.0 now."*

## Its files

[`files.sha256.tsv`](files.sha256.tsv) lists the extension folder's 1,454 files: each one's path inside the folder,
its size and its sha256, read on 2026-12-03 before S1b's proofs and again after them, unchanged (the list's own sha256
is `ef2d13581da3a5063e4489a1c580c3cbc503de56475ab6eab876810ba6728c96`). It fingerprints the engine measured here, so that a re-installed 6.4.0 can be compared with it. It is
not the publisher's: the IDE installed the extension from its gallery, and no hash the gallery publishes was checked.
The bundle's own SBOM (`sonarlint-vscode-6.4.0.sbom-cyclonedx.json`, CycloneDX 1.6) lists 613 npm library
components (504 at its top level, 109 nested in them), each with the SHA-512 of its package; it
names no jar and no JRE, so it covers none of the four parts the runner checks.

Every hash this record gives of a file here (the list, and the seeds below) is of the file's committed bytes, which
have LF line ends; this folder's `.gitattributes` keeps a checkout from converting them.

## The rule set

Unchanged. In the three repositories `scripts/sonar/rules.json` governs, 6.4.0's catalogue holds the same rules, on by
default as before: JavaScript 533 rules, 425 on; TypeScript 552, 440 on; Secrets 30, all on. So the list still equals
the engine's defaults, and the server is sent no difference: every 6.4.0 run below with the committed rule set was
sent none, echoed none and counted 425, 440 and 30 rules (V-4's control run sent its one difference, below). The rule
set's hash stays `652fd491...`, the hash every run with the committed set records, as S1's and S5's did.

## V-9 under 6.4.0

The four engine runs of V-9's record (`docs/operations/sonar-exceptions.json`, `markerProof`) were run again under
6.4.0, as `S1b-engine-ts`, `S1b-engine-js`, `S1b-engine-e2e` and `S1b-engine-v9f`, each after a throwaway run of the
same engine. Each seed set was also run under 6.3.0, as the seeds' own control: a seed that differs from the lost
original shows under both engines alike. Every seed gave the same findings under both engines, and all
14 of the 14 cases got their recorded engine result word for word under 6.4.0. The seeds, as
[`seeds/`](seeds/) holds them (each file's name plus `.txt`; put back under `scripts/`, without the `.txt`, to run it):

| Seed | sha256 (first 16) | Where it comes from | Findings under 6.3.0 and 6.4.0 |
| --- | --- | --- | --- |
| `sonar-seed-v9-js-a-spare0.js` | `8b1649cc2a27c31e` | S1's case, re-created by S1b (S1's seeds are lost) | javascript:S1481 at line 3; javascript:S1854 at line 3 |
| `sonar-seed-v9-js-b-spare1.js` | `fc7563254a460d78` | S1's case, re-created by S1b (S1's seeds are lost) | javascript:S1854 at line 4 |
| `sonar-seed-v9-ts-a-none.ts` | `a5378250676b9538` | S1's case, re-created by S1b (S1's seeds are lost) | typescript:S3776 at line 2 |
| `sonar-seed-v9-ts-b-bare.ts` | `7f50353d327386e0` | S1's case, re-created by S1b (S1's seeds are lost) | nothing |
| `sonar-seed-v9-ts-c-another.ts` | `a141b03cde66470f` | S1's case, re-created by S1b (S1's seeds are lost) | typescript:S3776 at line 3 |
| `sonar-seed-v9-ts-d-unloaded.ts` | `39c14a6e46061ce3` | S1's case, re-created by S1b (S1's seeds are lost) | typescript:S3776 at line 3 |
| `sonar-seed-v9-ts-e-spare0.ts` | `ec05ee911861b34d` | S1's case, re-created by S1b (S1's seeds are lost) | typescript:S1854 at line 3 |
| `sonar-seed-v9-ts-f-spare1.ts` | `bb2b8e52fde08244` | S1's case, re-created by S1b (S1's seeds are lost) | typescript:S1854 at line 4 |
| `sonar-seed-v9f-a-none.ts` | `510c0d533dfc58ea` | S5's, byte for byte (kept whole in S5's lint output) | typescript:S3776 at line 2 |
| `sonar-seed-v9f-b-full.ts` | `8a131caba8dc5968` | S5's body under the case's marker; its first line re-written (S5's is not recorded) | nothing |
| `sonar-seed-v9f-g0-chain.ts` | `b2b39ec0ed838be2` | S5's, byte for byte (kept whole in S5's lint output) | typescript:S6582 at line 7 |
| `sonar-seed-v9f-g1-chain.ts` | `e025f55e84fd5721` | S5's, byte for byte (rebuilt from g0, its hash S5's) | nothing |
| `sonar-seed-v9f-h0-codepoint.ts` | `9cd27c34058826bf` | S5's, byte for byte (rebuilt from h1, its hash S5's) | typescript:S7758 at line 3 |
| `sonar-seed-v9f-h1-codepoint.ts` | `122d8a7bd9d6f69a` | S5's, byte for byte (kept whole in S5's lint output) | nothing |
| `sonar-seed-v9f-i0-regex.ts` | `cee351d7b95626e8` | S5's, byte for byte (kept whole in S5's lint output) | typescript:S6325 at line 3 |
| `sonar-seed-v9f-i1-regex.ts` | `450d033223d9a9eb` | S5's, byte for byte (rebuilt from i0, its hash S5's) | nothing |
| `sonar-seed-v9f-n1-nosonar.ts` | `4070c1861a02db70` | S5's, byte for byte (kept whole in S5's lint output) | nothing |
| `sonar-seed-v9f-n2-lower.ts` | `1d99e127a2ef862d` | S5's, byte for byte (kept whole in S5's lint output) | nothing |
| `sonar-seed-v9f-n3-mention.ts` | `46ca37a087c4b10c` | S5's, byte for byte (kept whole in S5's lint output) | typescript:S3776 at line 2 |
| `apps/rph-demo/e2e/phase7-half-b.e2e.ts` (committed) | `f32c6f144536b32f` | S1's e2e file, unchanged since S1 ran it | typescript:S2925 at line 154; typescript:S2925 at line 341 |
| `apps/rph-demo/e2e/pwa-designer-gallery.e2e.ts` (committed) | `5da1c4092e911fe3` | S1's e2e file, unchanged since S1 ran it | typescript:S2925 at line 18; typescript:S2925 at line 28; typescript:S2925 at line 78; typescript:S2925 at line 83 |

S1's run of its TypeScript cases names seven files; the record does not identify the seventh, so six are re-created.

## V-4 under 6.4.0

The control rule set without `typescript:S3776`, on `sonar-seed-v9-ts-a-none.ts`: the server was sent
`excludedRules: [typescript:S3776]`, echoed it, counted 439 TypeScript rules, and reported
nothing; the committed rule set reports S3776 on the same seed.

## The full sweep of S1b's tree

It ran on S1b's tree before the comment in `scripts/toolchain/matrix.ts` was corrected (the next section scans that
file), under SonarLint 6.4.0 (language server 6.4.0.80007, SonarJS 14.5.0.46527, JRE 21.0.13), Node 24.22.3, the
committed rule set (sha256 `652fd49176b6705da4c4c82809e2d4967fe91502eebb6283d456f6a92660f020`) and the census (sha256
`abdf6bb880e18aa7dbba11865909645641552302dcb63ca6e12d48e1243b7b36`), from 2026-12-03T22:40:53.667Z to 2026-12-03T23:06:54.261Z. It began at `32bbef20` with 7 uncommitted paths.
While it ran, S1b's second documents commit was made and the toolchain page's prose and the matrix's `sonarlint` note
changed, none of them a file the engine reads; the runner records the tree when it writes its record, so its
`run.json` names the end, `4308e94f` with 7 uncommitted paths. Of the 509 files' bytes it recorded, every one
equals the final tree's but two: `scripts/toolchain/matrix.ts`, whose comment was corrected after it, and
`scripts/mutants/ledger.ts`, to which S1b's review added its mutants, and which the server does not analyse (below).
- 509 files listed. The server analysed 506, each named in its own program lines
  (411 *"Cache HIT"*, 95 *"Cache MISS"*), and did not analyse these 3:
  - `apps/rph-demo/src/app.d.ts`: *"0 files indexed"*
  - `scripts/mutants/ledger.ts`: *"No file to analyze"* (the server listed no input file)
  - `scripts/tracker/bun-sqlite.d.ts`: *"0 files indexed"*

  The runner's own record (`run.json`) writes all 509 as analysed: the defect S4 found, which
  S4's verdicts end. This record is read from the server's log.
- 348 findings in 120 files, over 37 rules.
- Against the dry run's sweep of the base under 6.4.0 (the same engine, so this comparison is allowed, J3): no finding
  only in either, item by item (file, rule, line and message). The one file the engine reads that S1b had changed by
  then:
  - `scripts/sonar/exceptions.ts`: 0 finding(s) after, 0 before
- `bun run sonar:compare`, the same two runs: exit 0 with `--fail-on-introduced`, printing *"TOTAL cleared 0 | introduced 0 | not compared 0"*

## The scan of the changed files

S1b changes three files in the Sonar scope. Two are a comment each, `scripts/sonar/exceptions.ts` and
`scripts/toolchain/matrix.ts`, whose comment its second review corrected again; on S1b's tree with that review's
fixes (`7e3e567d` with 8 uncommitted paths, the two files' final bytes among them), after a throwaway run,
the runner ran over the two under the same engine as the dry run's sweep of the base:
- `scripts/sonar/exceptions.ts`: analysed (named in the server's program lines); 0 finding(s), as before the change (0).
- `scripts/toolchain/matrix.ts`: analysed (named in the server's program lines); 0 finding(s), as before the change (0).

The third is `scripts/mutants/ledger.ts`, to which S1b's two reviews added its 42 mutants. The server does not analyse it:
in every sweep this record gives, it said *"No file to analyze"* of it, the file being above the engine's 5 MiB limit, as it still
is. The reviews changed no other file in the scope; their test files are outside it.

No finding was introduced.

## The dry run (D-11 step 1)

Before any change, two full sweeps of the base tree (`0fff88d7`), under 6.3.0 and then 6.4.0, wrote byte-identical
findings (348 in 120 files over 37 rules), and in each the server
analysed 506 of the 509 files and dropped the same three. They ran after the sponsor's ruling,
from 20:34Z to 21:31Z (the ruling came at 20:15Z), so they were not before the sponsor: they are an observation of
this tree, not counts compared across engines (J3), and `sonar:compare` refuses the pair. One run was refused there:
the first 6.3.0 run after a 6.4.0 run, *"the server refused to list its rules"*, while the server reloaded on-demand
plugins it had just downloaded into the shared `~/.sonarlint` folder; the retry passed. So every recorded run here
follows a throwaway run of the same engine.

## Not run

- A check of the extension against a hash its publisher or the gallery publishes: none was found to check against,
  and the integrity list above shows only that nothing changed during the measurements.
- The lint channel of V-9: its versions did not move, so S1's and S5's lint runs stand.
- A floor lane: no Node moved.
- `bun run gate:fast` and `mutants:changed` on S1b's final tree: they run after this record is written, and a commit
  cannot hold its own gate's result, so the adoption entry the JAN-EXEC lead files at landing carries them.
- The currency report (TOOLCUR D-11 step 8): `bun run toolchain:review` writes the current month's file, so a run now
  would be December's monthly review, which `REG-D-186` leaves to an agent the sponsor will name. Until it runs, the
  committed report (`docs/operations/toolchain-reviews/2026-11.md`) shows SonarLint 6.3.0.
