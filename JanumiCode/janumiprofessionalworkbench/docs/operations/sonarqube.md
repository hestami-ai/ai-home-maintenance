# SonarQube Operations — JPWB

**This document is the artifact JAN-ENGC-001 §7.1 names** — the "accepted operations
documentation" through which the repository defines how its quality gates are executed — and the
REG-E-019 placement. Since 2026-11-17 the driver itself is JPWB's: `scripts/sonar/batch-runner.cjs`
spawns the headless SonarLint language server and drives it over LSP under the pinned engine, the
committed rule set and the scope census (JAN-SONARCM D-1, package S1; §7). The janumicode_v2 guide,
`../../../janumicode_v2/docs/sonarqube-headless-remediation-guide.md`, is background per §7.1: it MAY
be consulted but SHALL NOT silently control this repository. From 2026-07-17 until S1, its gitignored
runner was the only working driver anywhere — precisely the state §7.1 forbids.

Authority: **JAN-ENGC-001** (normative, effective 2026-07-17) §7.1 repository-local procedure,
§7.3 findings remediated fully by default, §7.4 recorded exceptions. Provenance, not authority:
the retired pre-control Constitution's L1186 pointer / L1188 "fully" / L1220 exceptions
(`docs/Recursive Professional Harness/retired/`, preserved as non-normative historical evidence —
its README forbids citing it as current authority), reconciled historically per REG-E-018.
Register context: REG-E-019, REG-F-180 P4, REG-F-100.

## 1. What is scanned

`sonar-project.properties` at the repository root is the single scope authority. Since 2026-08-17
it includes the instruments — `sonar.sources=packages,apps,verif,scripts` — because leaving
`verif/` and `scripts/` unscanned was the analysis half of REG-F-097's check-types blind spot: the
first scan of the newly included paths found 34 findings in 9 files, including a cognitive
complexity of 62 in `verif/arrow-command-census.ts`, larger than anything in the product code it
audits. The properties file's own comments carry that rationale; do not narrow the scope without a
register entry.

Scans analyze TypeScript/JavaScript (sonarjs + eslint-bridge). `.svelte` single-file components
exist under `apps/` and have not been covered by any campaign to date. `docs/` is not scanned.

**No gate or CI step scans every change.** Scans are run on demand, in campaigns, and by the gate's tail
when the monthly sweep is due (§9); `.github/workflows/ci.yml` invokes none. A finding therefore persists
silently until the next scan — which is why campaign completion notes record their end state.

## 2. How a scan is run

With JPWB's runner, from the JPWB root (§7 has the procedure): `bun run sonar:scan -- --out <new
folder> --all` analyses every file of `scripts/sonar/scope-census.json`, which `bun run sonar:census`
writes from `sonar-project.properties`; `--files <list>` analyses named census files. The runner
refuses (exit 2) an engine other than the matrix's pins, a rule set the engine cannot run, a server
whose echo of the rules, the scope settings or the tsconfigs differs from what it was given, and a used folder.
Each run writes into a new, empty folder (`--resume` reuses a judged result only, for unchanged bytes), so
a stale ledger can no longer skip files in silence: a listed file with no fresh result is named, exit 4.

Machine paths come from `scripts/toolchain/machine-paths.json` (profile-relative) and the engine's
versions from the matrix's Sonar rows, which `toolchain:check` and the runner check; so the 2026-08-20
warning that the tooling's "hardcoded machine paths ROT" is answered, and the engine moves only by a
governed re-baseline (JAN-SONARCM D-4). Since JAN-SONARCM S1d the engine stands in a folder of its own, `~/.jpwb/sonar-engine`, where the IDE does not reach it (§7).

## 3. The JPWB gate per remediation batch

All execution is central (the orchestrator), never inside fix agents; fix/review agents are
edit-only (guide §4.1, learned the hard way). Package manager is **bun** — npm/npx are blocked by
`devEngines`. Per batch:

1. `bun run check-types` — includes `verif/` and `scripts/` tsconfigs; both are part of the tell
   when an instrument edit breaks.
2. Re-scan the changed files and compare them with the pre-batch run (`sonar:scan --files`, then
   `sonar:compare`): targeted findings cleared AND none introduced (decompositions spawn S107/S7778/S6551/S2301).
3. `bunx vitest run` on the affected projects; `bun run test` for a full pass.
4. `bunx vitest run --project=verif verif/mutant-ledger.test.ts` — **non-negotiable whenever any
   file carrying a ledger anchor was touched** (see §4).
5. `bun run boundary`. ~~`bun run csaa:inventory:check` when any provenance-listed file changed~~:
   that script left JPWB with CSAA (`verif/csaa/DISPOSITION.md:41`), so this step no longer runs it;
   and `bun run sonar:census` when a file entered or left the scope (its test names the file otherwise).
6. A claim of the FULL gate additionally requires playwright (`e2e`) — vitest alone is not the
   full gate.

## 4. The mutation-ledger constraint — the hazard specific to this repository

The mutation ledger (`scripts/mutants/ledger.ts`) holds anchors that must occur **exactly once**
in their target files (`verif/mutant-ledger.test.ts` enforces it). Sonar remediation is control-flow
restructuring, which is precisely what detaches them. This is not hypothetical:

- **REG-F-100**: a prior remediation campaign detached **ten** mutants — seven in one
  cognitive-complexity decomposition (`2bda6423`), three in one mechanical sweep (`6992b7b0`).
  *A behaviour-preserving refactor is not evidence-preserving.*
- **`f9b8642f`** (2026-08-19): the first decomposition of `verif/arrow-command-census.ts` passed
  tsc, every test, and an adversarial equivalence review — and was **reverted anyway**, because it
  made mutant F122 *inexpressible*: the mutation's replacement referenced variables the extraction
  had moved out of scope. **The anchor gate counts `find` strings, not whether a mutation still
  means what its entry says.** Anchor-count green is necessary, not sufficient.

Procedure, proven by that second attempt: before touching a file, enumerate its anchors from the
ledger (`arrow-command-census.ts` alone carries nine). Leave every anchored block **byte-identical
at its exact nesting depth** and extract the code **around** it. After the edit, run the anchor
gate AND re-read each affected entry asking whether its `find`/`replace` still expresses the
defect it declares. If an anchor must move, re-anchor **in the same commit** on content without
leading whitespace (ledger rule #4), or supersede the entry explicitly.

## 5. Exception discipline

JAN-ENGC-001 §7.3 (remediate fully by default) and §7.4 (a finding MAY remain only under an
explicit, reviewable exception recording tool/rule/location, why, risk, compensating controls,
approving authority, owner and expiry — "Convenience and silence SHALL NOT" justify one) govern.
REG-E-018's earlier reconciliation — explicit recorded exception, never silence — is the same rule
as register precedent. In practice:

- A finding deferred rather than fixed is **ruled**, with its verification rather than its
  argument, by a register ruling (pattern: `cd0bad4d`, which settled two deferred regex findings
  under delegated authority) that approves its entry in the exceptions register by the entry's approval line, and
  its site carries the marker `// eslint-disable-next-line <rule> -- EXC-nnn <reason>`; never `NOSONAR` (§8).
- A principled won't-fix records its rationale where the next scan will meet it. Silence is not a
  disposition.
- Standing refusal families a future sweep must not re-open: **S2871 sort comparators are
  `Number(a>b)-Number(a<b)`, never `localeCompare`** — Sonar's own message recommends
  `localeCompare` and it is wrong for this package (locale-dependent order would break pinned
  canonical orderings). The recorded mechanism travels with each site.
- **Never hand-gloss a rule ID.** Derive rule-id→message pairs from the sweep worklist itself:
  in the 2026-08-19 campaign 11 of 22 hand-written glosses were materially wrong — agents were
  handed a confident description of a different rule — costing three findings re-issued
  (`32299e6c`, instrument-defect section).
- **`scripts/mutants/ledger.ts` is prettier-non-conformant at HEAD and stays that way**:
  wholesale reformatting it is the REG-F-194 Finding 3 churn trap (238 rewritten lines around an
  18-line edit, four anchors detached in a prior sweep). Conformance arrives edit-by-edit.

## 6. Campaign history

- **~2026-08-04..13** (REG-F-100 era): remediation preceded the anchor discipline; 10 detached
  mutants found and re-anchored after the fact.
- **2026-08-19** (`58ddb228..172c5c18`, 18 commits): instruments + csaa campaign — bands A–D,
  cleared cx 212/176/134 and the 1476-line monster, ruled the deferred regex findings, taught the
  gate csaa's cost, and moved no mutation anchor (the one attempt that would have, was reverted
  and redesigned). Register: REG-F-180's sonar-adjacent bullets.
- Sibling-repo methodology provenance: ~660 fixes in janumicode_v2 (guide §9).
- **2026-11-12..13** (cycle 6: `e31c2f8a`, `a318be36`, `e299baef`): the first sweep in 86 days
  found 512 findings in 126 files; Tiers A/B, C and D left 176, of which 24 are refused at their
  sites and 152 await a fix package or an exception (JAN-SONARCM D-10). The lead's record is in
  [`sonar-cycles/cycle-6/`](sonar-cycles/cycle-6/README.md), byte for byte, and the cycle's
  hand-written tools are kept as records in [`sonar-cycles/cycle-6/tools/`](sonar-cycles/cycle-6/tools/README.md).
- **2026-11-17** (JAN-SONARCM S1): the runner, the rule set and the scope census move into JPWB
  (§7). The engine of record is SonarLint 6.3.0: language server 6.3.0.79979, SonarJS 14.4.0.46458.
- **2026-12-03** (JAN-SONARCM S1b, under the sponsor's ruling of that day, *"Update to 6.4.0 now."*): the
  engine of record is SonarLint 6.4.0: language server 6.4.0.80007, SonarJS 14.5.0.46527, JRE 21.0.13, which the
  IDE installed by itself on 2026-12-02. The rule set is unchanged, and V-9's cases hold under the new engine. Its
  full sweep of S1b's tree: 509 files listed, 506 analysed (the server did not analyse
  `scripts/mutants/ledger.ts`, above its 5 MiB limit, or the two `.d.ts` files), 348 findings in
  120 files. The record: [`sonar-engine/6.4.0/`](sonar-engine/6.4.0/README.md).
- **2026-12-11** (JAN-SONARCM S1c, under the sponsor's ruling of that day,
  *"Toolchain builds 6.5.0 (Recommended)"*): the engine of record is SonarLint 6.5.0: language server 6.5.0.80029,
  SonarJS 14.6.0.46571, JRE 21.0.13.1, which the IDE installed by itself that day. The rule set is unchanged, and
  V-9's cases hold under the new engine. Its full sweep of S1c's tree: 511 files listed, 508 analysed (the server did
  not analyse `scripts/mutants/ledger.ts`, above its 5 MiB limit, or the two `.d.ts` files), 342 findings in 119
  files. The record: [`sonar-engine/6.5.0/`](sonar-engine/6.5.0/README.md).
- **2026-12-31** (JAN-SONARCM S1d, under the sponsor's ruling of 2027-01-01, *"You may give Sonar runner its own copy of SolarLint 6.5.0 as per your recommendation."*): the engine does not move; its folder does. On 2026-12-31 the IDE replaced SonarLint
  6.5.0 by 6.6.0, which bundles no JavaScript/TypeScript analyzer. With this package the engine of record is a copy
  of 6.5.0's 1,367 engine files in `~/.jpwb/sonar-engine`, each as the committed list has it (of the extension's
  other 87 files, which the list also names, only `package.json` is copied). The rule set, the scope's settings, the
  baseline and V-9's record are unchanged; the scope gains the command's own file. The findings the IDE shows are its
  own SonarLint's, and do not count.

## 7. The runner (JAN-SONARCM S1)

**What pins a result (J2).** Three committed inputs, each recorded in every run (the engine by its versions,
the rule set and the census by their hashes):
- *The engine.* The SonarLint extension the matrix's `sonarlint` row pins, and the three rows it
  bundles, `check: "runner"`: the language server, SonarJS and the JRE (`scripts/toolchain/matrix.json`).
  The runner takes the extension whose own `package.json` names the pinned version, never the highest
  installed, and refuses a bundle that differs, naming both versions; it reads SonarJS's version again
  from the server's own "Plugin version" line. The extension's folder and layout come from
  `scripts/toolchain/machine-paths.json`: since JAN-SONARCM S1d a folder of the engine's own.
  `bun run scripts/sonar/engine.ts --from <folder>` places the engine there, and `--check` compares its every
  byte with the committed list (`docs/operations/sonar-engine/<version>/files.sha256.tsv`), as `sonar:sweep
  --write` does before it scans; `docs/operations/toolchain.md`, "SonarLint is the exception", says
  when. The bridge runs on the Node that runs the runner, which must be
  the matrix's day-to-day Node: run the runner with node, never Bun.
- *The rule set.* `scripts/sonar/rules.json`: the rules the engine runs, in the repositories it governs
  (TypeScript, JavaScript and Secrets: the ones that report on the scope's files), and any parameters.
  At each run the runner asks the server for its defaults (`sonarlint/listAllRules`), holds the server's
  first configuration request until it has them, and sends the differences: listed rules off by
  default, on; defaults not listed, off; the parameters. It refuses a listed rule the engine does not
  have, a server whose echo ("Global settings updated") differs from what was sent, and an analysis whose
  active-rule count in a governed repository differs from the rule set's.
- *The scope.* `scripts/sonar/scope-census.json`, written by `bun run sonar:census` from
  `sonar-project.properties` and the tracked files: the files in scope and the tsconfigs the properties'
  globs match. The runner gives the server those globs (`sonar.typescript.tsconfigPaths`) and the test
  pattern, and refuses when the server echoes other scope settings ("WorkspaceFolderSettings") or reports
  finding other tsconfigs (without the globs it finds SvelteKit's generated one among 17; with them, the
  14 tracked ones).

**Commands**, from the JPWB root:
- `bun run sonar:census` after a file in `packages/`, `apps/`, `verif/` or `scripts/` is added, removed
  or renamed; `verif/sonar-runner.test.ts` fails, naming the file, until the census is rewritten.
- `bun run sonar:scan -- --out <new folder> --all` for a full sweep; `--files <list>` (paths, one per
  line) for named census files; `--resume` to reuse an earlier run's judged results in that folder for files
  whose bytes, engine, rule set and census are unchanged; `--rules <file>` for a control rule set (recorded).
- `bun run sonar:compare -- <before folder> <after folder> [--files <list>] [--fail-on-introduced]`: what
  a change cleared and introduced, matched per file by rule and message. It refuses runs under different
  engines or rule sets (J3) and a run that does not record its engine, rule set or census (J2).

**What a run writes**, into its folder: `run.json` (the tree's commit, the Node, the engine, the rule set's
hash, what was sent and the server's echo, the active-rule counts, the census's hash, the scope settings and
their echo, the server's tsconfig list, and each file's status), `results.json` (each file's findings and the hash of the bytes
analysed), `ls-log.txt` (everything the server logged) and `catalogue.json` (the server's rule list).

**Exit codes.** 0, every listed file analysed; 2, refused (the engine, the Node, the rule set, the scope,
an echo that differs, a used folder, or usage), with the reason in `run.json` when the server had
started; 3, nothing analysable; 4, a listed file not analysed, each named in `run.json` (J4).

**Changing what pins a result.** The engine moves only by a governed re-baseline (JAN-SONARCM D-4):
detecting drift is not permission to adopt a new engine. The rule set is a reviewed change; a rule
removed is a class of finding no longer looked for, never a way to silence one finding (that is an
exception, §5). The scope is `sonar-project.properties`, then the census; narrowing it needs a register
entry (§1).

## 8. Exceptions: the register and the marker (JAN-SONARCM S5)

**When.** A finding the engine reports stays only under JAN-ENGC-001 §7.4: a false positive, generated or
vendor-controlled code, or a demonstrated conflict with a higher-order requirement; never convenience or
silence (§5). Fix it when a safe, coherent fix exists.

**The register entry.** In `docs/operations/sonar-exceptions.json`, under the id
`bun run sonar:sweep -- --next-id` prints, or the successive id an R-EXP red prints for it (one sweep's reds print
successive ids, in the order they name the expired entries; §9; `EXC-` and three digits), with §7.4's fields:
`tool` (`SonarJS`); `rule`, the engine's key (`typescript:S3776`, which the committed rule set must hold) and
`eslintName`, the name the marker uses; `finding`, the engine's message; `locations`, each file and how many
markers cite the entry there; `why`, `risk` and `controls`; `approval`; `owner`; and `term`: `temporary`, and when
it is true a `removal` condition, a `review` date or an `expiry` date (`YYYY-MM-DD`). Each text is one line.

**The approval.** A ruling in the decision register (`docs/canon/JPWB-REG-005 Decision and Divergence Register.md`),
named in `approval.ruling`: a `SPONSOR RULING` (`"kind": "sponsor"`), or a `DELEGATED` ruling under a delegation that
is itself a sponsor ruling (`"kind": "delegated"`). Never the author's own decision: "An AI agent or the author of a
deviation SHALL NOT self-approve it" (JAN-ENGC-001 §10.1). The ruling holds the entry's approval line, alone on a
line: `- Approves: ` and the entry's statement as the source of `docs/operations/sonar-exceptions.md` writes it, its
backticks included, which the rendered page does not show (its id; what it excepts: its rule with its files and their
counts, its pinned line, or a baseline's tool, kind and file, `SonarJS engine baseline` and the file; and its term).
The latest line for the id in any ruling decides, a withdrawal (`- Withdraws: EXC-nnn.`) among them, so a change to
what the entry excepts, or to its term, needs a ruling that states the new statement. A reused number is the
exception: an entry whose id has left the register is red when it is held again, however it came back, until it cites
a ruling filed after the id left that approves its line; where the decision register cannot be read at a commit where
the id left, it is red whatever it cites, and takes a new id (`--next-id`, §9). The red for a missing, withdrawn,
struck, changed or unreadable approval line, and for a line that reads as an approval or a withdrawal but is not in
its form or stands outside every ruling's text, prints the line that approves the entry; the other reds name what to
change. A ruling that approves holds one live `**Status:**`, whose text holds none of the words superseded, reversed,
withdrawn, revoked or rescinded, in any letter case; it holds no fence, no line whose first character other than
white space is `<`, and no line of `-` or `=` right after a line of text; it writes "about", never a lone `~`; and a
line after its first dated marker approves only a renumbering (Design F 8.4). A line that reads as an approval or a
withdrawal for an id but is not exactly in its form is red, its form printed, and so is such a line outside every
ruling's text; an id held under two headings is red where it is read (Design F 8.5). An approval or a withdrawal
written in a block quote, a table, a heading or a link is no act and is not read, so a withdrawal written there
withdraws nothing; a line proposed to the sponsor is quoted in a block quote and shown as code (Design F 8.5,
limit 24).

**The marker.** On the line above the finding: `// eslint-disable-next-line <rule> -- EXC-nnn <reason>`.
One rule, named as ESLint knows it: the plugin's rules as `sonarjs/<name>`, a borrowed rule by its
upstream name (`@typescript-eslint/<name>`, `unicorn/<name>`, or ESLint core's bare name). Lint must load
that rule for the file, or it fails ("Definition for rule ... was not found."), so a `sonarjs/` marker
cannot land until JAN-SONARCM S2 loads the plugin. V-9 measured the form in both channels; its record is
on `docs/operations/sonar-exceptions.md`.

**What the Sonar scope does not admit.** No other ESLint directive that can turn a rule off: no block
`eslint-disable` or `eslint-enable`, no `eslint-disable-line`, no inline `/* eslint <rule>: off */`, and no
`eslint-disable-next-line` without an exception. The engine matches a directive by its rule name's last
segment, so any directive can silence a Sonar rule. And no `NOSONAR`: the engine honours a comment that
starts with it, in any case, and silences every rule on its line, while the committed rule set does not
hold S1291, the rule that would report it, so only this check sees one.

**Files whose bytes a test pins.** A finding there takes no marker. Its entry gives `pinned` (the file, its line as
it reads, `code`, and its number of findings) instead of `locations`, and the file lies under a folder the register's
`pinnedFolders` declares, with the test that pins it and the pin's words, which the check finds in that test. The
engine baseline holds those findings while the entry's term runs (JAN-SONARCM D-4; §9).

**Commands**, from the JPWB root:
- `bun run sonar:exceptions` writes `docs/operations/sonar-exceptions.md` from the register, and writes
  nothing from a register whose form fails.
- `bun run sonar:exceptions --check` runs every check that reads the tree alone: the register, the rulings, the
  declared pins, the scan of the Sonar scope and its join with the register, NOSONAR, and the page. It also lists
  each review date and expiry that has passed; the monthly sweep (JAN-SONARCM S4, §9) judges expiry. The gate fails
  on no date: its tail starts the monthly sweep on one (§9), and the sweep's outcome fails nothing. The two checks
  that read git's history are not among them: they are the check's (§9), which `gate:fast` and every sweep run: the
  reused number (above), from before the first record, and the register rules (§9), once a record exists.

`verif/sonar-exceptions.test.ts` runs the same checks as `--check` in `gate:fast`. The 23 refusal comments cycle 6
left (`docs/_working/DESIGN-sonar-configuration-management.md`, Appendix C) are records awaiting JAN-SONARCM X1,
which converts them into markers with entries; they are not a form to copy.

## 9. The sweep and the engine baseline (JAN-SONARCM S4)

A **sweep** is one run of the engine over the whole scope, and its **record** is the evidence of what it found. The
**engine baseline**, `verif/floors/sonar-engine.baseline.json`, is computed from the records (JAN-SONARCM D-4 and its
Appendix D, S4's Design F; roadmap S4): it lists each finding it holds by its rule and the text of its line, so a
rename, a merge or a revert, which carries the line, changes nothing (the sponsor's ruling of 2026-11-19, REG-D-188).
Its register entry is `BASE-001`, in `sonar-exceptions.json`'s `baselines`, naming that sweep's record in its
`record`: its count is the one S4's recorded sweep measures, as the sponsor's ruling of 2026-11-18 approved it
(REG-D-185), and, as every entry is (§8), it is approved by a ruling that holds its approval line: the sponsor's of
2026-12-11, review by 2027-06-30, which S4's data commit cites.
Nobody edits the baseline or the cycle lines below by hand: the sweep and `--fit` write them, and the check names a
hand edit, red.

**A finding's identity.** Its rule, the RSPEC id after the engine key's colon (`typescript:S6551` and
`javascript:S6551` are one rule), and its code: the text of its line, as the runner sent it to the engine, split at CR
LF, a lone CR and LF, with every white-space character removed. Its message, file, line number and column are kept and
shown, never judged.

**The record.** Each sweep writes one folder, `docs/operations/sonar-cycles/sweep-<date>-<commit8>/` (the UTC day the
sweep started, and the first 8 digits of the commit it swept), holding exactly four files: the runner's `run.json` and
`results.json` (the run schema `jpwb-sonar-run/5`: each finding with its `code`, each file not analysed with its
`kind` and the server's own words), its own `sweep.json` (`jpwb-sonar-sweep/1`: what it found of each identity, what
it kept in a file it could not analyse, the pinned exceptions it expired, the marked ones past their term, and its
numbers), and a README for people. Each server text is redacted as the sweep writes it: the checkout's root becomes
`<root>`, the home folder `<home>`, and from where any other machine path or one of the account's names begins to the
end of its line, `<machine path>`. The runner keeps the texts as the server gave them in its own run folder,
`.sonar-remediation/sweeps/<run>/`, which git ignores; nothing under it is ever staged. A record that a commit in
`HEAD`'s history added is evidence for good: no revert, merge or deletion takes it away. It counts when it is proper:
strict UTF-8, in its schema's form, which is fixed for `/1`, so that no genuine record turns improper later.

**The held count.** A finding is held only as many times as every proper record found it, or kept it in a file that
sweep could not analyse, less each pinned exception a record has expired: for each identity, the least that any
proper record found and kept of it, less the count each distinct expired pin names, never below 0. One more record can
only lower a count. The baseline holds each identity held at least once, with where the last sweep found it; the
approved record (BASE-001's, the one proper, whole first record); the last sweep (the newest record in `HEAD`'s tree),
whose date the monthly step's due date comes from; and the files that sweep did not analyse.

**Commands**, from the JPWB root:
- `bun run sonar:sweep -- --first` is BASE-001's sweep, run once, by S4's data commit: its record's findings are the
  baseline exactly. It is refused once any proper record exists, and while a ref, a worktree or a stash entry holds a
  proper first record that `HEAD`'s history lacks. Such records are taken one by one. Those the main line's
  remote-tracking ref holds (below) are named with their holders, then the one way out: merge the main line, then
  `--write`, not `--first`. Each holder of the others is named with its own way out: stash entries dropped one by
  one, highest number first; a local branch deleted, once no worktree has it checked out; a symbolic ref goes with
  the ref it names; a remote-tracking ref, or a ref with the main line's name, told to the lead, never deleted by a
  command this page prints; a worktree whose HEAD holds the record told to check out another commit there or be
  removed, or, where its HEAD is a branch of the main line, told to the lead. Where the main line's declaration
  cannot be read, or its remote-tracking ref is not here, no holder is told a way out: tell the lead.
- `bun run sonar:sweep -- --write` sweeps the tree and writes its record, then the baseline and the cycle lines below
  as every record now gives them. A finding the records do not hold is reported NEW, with every place of it, to be
  fixed or excepted (§8); it is never held. A fall of a finding this sweep does not newly expire, whose places in the
  last sweep's record are all in files whose bytes did not change, is reported apart: another file or the build
  changed. The monthly sweep is a `--write`, and so is a package's own, on its last commit, after it has merged the
  main line's tip.
- `bun run sonar:sweep -- --fit`, with no scan, after a merge, a revert or a deletion has been committed: it puts back
  each record folder `HEAD`'s tree should hold, from the newest commit that holds it whole (`git restore`, with no
  overlay), writes the baseline and the cycle lines, stages what it wrote, and prints each path; then commit it. It
  refuses, first, the environment the check refuses (git older than 2.39, a shallow, partial or grafted clone, the
  JPWB root moved or renamed in case); then during an operation, named alone with its own way out (a merge, a squash,
  a cherry-pick or a revert, a rebase, or several picks or reverts in progress); on a sparse checkout that leaves out
  the page, the baseline or the records folder; while the record folders hold any change, each named with the check's
  way out; and while this page lacks its two markers, or holds an edit outside them that is not staged.
- `bun run sonar:sweep -- --next-id`, with no scan, prints the id a new exception takes (§8): one more than the
  highest that the register, any version of it in `HEAD`'s history, or any proper record holds, so that one line never
  hands out an id twice. It is refused as `--fit` refuses its environment; where it cannot read the register (no
  file: put it back; not JSON, or JSON that does not read as a register: put it right; then `--next-id`); and past
  `EXC-999`.
- `bun run sonar:sweep -- --redact`, with no scan, clears a machine path the check finds in a committed record: it
  rewrites each `run.json`, `results.json` and `README.md` the check names, by the sweep's one redaction, never a
  `sweep.json` (a machine path in its path fields makes the record not proper: `git rm -r` its folder) and never a
  `run.json` or `results.json` that does not parse, one that is not valid UTF-8 included, since JSON is UTF-8 (the
  check's red for it names its folder's way out). It stages what it wrote; then commit it. It is refused as `--fit`
  is. A leak once committed stays in the history: tell the lead.
- `--report=<file>`, with any of them, also writes what the command did there, as JSON: written (with its record),
  refused (marked when it came after the scan, or is a defect of the sweep), not as the rules expect, nothing
  analysable, or crashed. The monthly step reads it in place of the exit code.

**The main line**, which `--first` reads to tell each holder of a stray first record its way out, is declared here,
once, in this one form; the lead updates it when a phase changes its branch. With no such line, or two, `--first`
tells no holder a way out (above):

- The main line: the branch `jan-exec/phase7c` on the remote `origin`, committed locally on `p7c-z`.

**Before the scan**, which takes about 25 minutes, a sweep refuses, in this order: the environment the check refuses
(git older than 2.39, a shallow, partial or grafted clone, the JPWB root moved or renamed in case, and a sparse
checkout that leaves out the page, the baseline or the records folder); then an operation or a bisect in progress,
named alone, each with its own way out, "finish it first: a record names a commit" (the lead's ruling of 2026-11-29);
a scope file with the assume-unchanged or skip-worktree bit; any uncommitted path, "commit it, or `git checkout HEAD --
<it>`" (the baseline and this page count only when their text, read as LF, differs from `HEAD`'s); a stale census; a
rule set the runner would refuse (`rules.json`'s text, judged by the runner's own judge, in its words); the check
(below) red, any clause; a folder of today's record name already in the work tree; a census path or scope setting that
is not a repository path; an ignore rule that would leave a file of the record out of its commit; for `--write`, an engine
that is not in its folder or whose files are not the listed ones (§7), and an engine, rule set or
scope settings that are not the approved record's (a re-baseline, which needs its own ruling and its own package, D-4);
no account name the redaction can use; a record of today's name; `--first` or `--write` where the records forbid it
(above); and this page without its two markers.

**What is analysed.** A file counts as analysed only when the JS/TS analyzer's own line names it and no failure line
does ("Failed to parse file", "Failed to analyze file", or "Failed to save issue in", which drops one finding), and
when the JS/TS analysis it was in neither failed as a whole ("Failure during analysis", "Failed to get response from
analysis", "Received error from analyzer runtime", or SonarLint's "Error executing sensor" for the JS/TS sensor) nor
skipped its result ("Skipping analysis result for unknown file path"): the server logs "Analysis detected 0 issues"
for a file it dropped or failed on too (S4's probes, 2026-11-18, and its three reviews). A line that names no file
counts for each file the analysis it comes in lists, or, for an empty list, the file open when it began. A line ending
an analysis counts for the file that analysis began with, never for another file open by then. A sweep expects, by
rule, not to analyse three kinds of file, and records each as not analysed, never as clean (J4): a file over the
server's 5 MiB (today `scripts/mutants/ledger.ts`, until JAN-SONARCM S7 splits it), a declaration file (`*.d.ts`, which
SonarJS leaves out by default), and a file over SonarJS's 1,000,000 bytes; each judged by the runner's `kind`, never by
words. Any other file not analysed, a parse failure or a timeout among them, is not as the rules expect: the sweep
writes nothing and exits 4, and the runner's own folder keeps the run for the managing agent. A new kind of skip needs
its own rule beside the three, with its ruling, or a fix to the file. A runner or a build that fails is no refusal: the
sweep exits 5, crashed, and the next gate tries again.

**After the scan.** A path changed, or a commit made, while the scan ran refuses the sweep, as the worktree's doing; so
does one made after the runner's last count of the tree and before the sweep has read what it needs, since it asks the
tree again, `HEAD` and the one count, once those reads are done or have failed. The sweep writes nothing until its own
output passes the record's machine-path guard and its own PROPER and WHOLE: a failure is a defect of the sweep. Then it
writes the record, renamed into place from its run folder (tried again for 10 seconds while another process, a virus
scanner or an indexer, holds a file open), then the baseline and the page, each written beside itself and renamed into
place. If the record's rename still fails, the report names the checked record in the run folder: move it into place by
hand, commit it, then `--fit`, then commit what it staged. A crash before that rename leaves nothing the check reads.

**Exceptions past their term** (§8). A pinned entry, for a file whose bytes a test pins, names its finding's path,
rule and line; the baseline holds that finding while the entry's term runs. The first `--write` past its expiry lists
the whole pin in its record, and from then on the finding is held no more, and reported new: for good, since a later
ruling cannot hold it again (the sponsor's ruling of 2026-11-21, "Accept the limit"). The entry may stay as that record
gives it, or go; it is never renewed, re-filed, raised or pointed elsewhere, and its id takes no new exception (the
check's rule R-EXP, whose red names the way back). Each finding BASE-001 found can be pinned once at most (R-RUN). A
term binds as each line's register holds it at that line's `--write`: renew an entry, under a ruling whose approval line
states its new term, before the first `--write` past its term, and on the main line. A marked entry past its term: each
of its marked sites is a new finding at each sweep. What a sweep leaves a running entry (a count it names above what was
found, or a finding the baseline holds fewer of) is listed in its report's notes and the monthly banner, and fails
nothing. A sweep never turns the register rules red; a register edit can, and so can a merge of two lines that git
merges cleanly (one line's edit of a pin near its term meeting the other line's `--write` past it).

**The check** (the CONTROL: `verif/sonar-records.test.ts`, in `gate:fast`) recomputes the records' evidence from
git's history and requires the tree to agree; each red names its own way out. Before the first sweep there is no
record, no baseline and no BASE-001. Once a record exists: the baseline and BASE-001; each record folder of `HEAD`'s
tree proper, whole and as a commit added it, and every proper, whole record `HEAD`'s history added still there;
exactly one proper, whole first record; the baseline's blocks and text, and the cycle lines between the markers
below, as the records give them (CR LF read as LF); the register's rules. Always: S5's form and join (§8), the reused
number (§8), no machine path in any record or `sweep-*` folder, the attributes the JPWB `.gitattributes` gives the
baseline, this page and cycle 6's five custody files (read by git's own answers: `git check-attr`, and for the
custody files' `text` the attribute column of `git ls-files --eol`, which must be `-text`), no `filter.unset.*`
setting in git's configuration, and the runner's folder ignored, for a path inside it and for one shaped like the
runner's own (`sweeps/<run>/run.json`), with nothing under it, in any case of its name, untracked and not ignored, or
in the index, `HEAD`'s tree or its history.

**A sweep's output is committed in its own commit,** by its paths: the record folder, the baseline and this page.
Never `git add -A`, which drops an ignored file in silence. The check tells apart each record folder left uncommitted
in the work tree: this tree's own output ("commit it"); a stray, from a commit no local line holds, another clone or a
second first record ("delete the folder; never commit it"); or another line's sweep ("commit it on its swept commit",
then bring that commit to its line). Probe sweeps run in a separate clone.

**Git operations**, read through the rules (Design F §7):
- A rename, a move or a folder's rename: the line goes with the file; nothing to do. A deleted file's findings stay
  held until the next sweep finds them gone. A fix reverted, or a file put back by hand: the record after the fix
  bounds it, and the next sweep reports it new.
- A merge: each line's records bound the merge. Take the baseline whole from either side (`git checkout --ours` or
  `--theirs` of it); settle this page only in its conflicted lines, either side's lines within each conflict, and keep
  the rest as git merged it, never the whole page from one side. Commit the merge, then `--fit`, then commit what it
  staged. A sweep's commit reverted: its record leaves the tree and stays evidence; `--fit` puts it back.
- A register conflict where both lines filed an entry under one id: a pin some line's record has expired is dropped
  from the register; a pin no record has expired keeps the id only when no record lists it, and otherwise takes the id
  `--next-id` prints, with a ruling that approves it.
- A rebase: a record goes with the commit that adds it. Never skip a sweep commit: one conflicts whenever both lines
  swept; at the stop the check names the rebase alone; resolve it by the merge's rule above, `git rebase --continue`,
  and once the rebase is done, `--fit` and commit. A skipped sweep commit takes its record's evidence out of `HEAD`'s
  history, and the check cannot see the loss. Commit a sweep's output before any rebase.
- A squash merge (`git merge --squash`): commit it; its records are then this line's evidence. Several picks or
  reverts: `git cherry-pick --continue` at each stop, never `git commit`.

**The monthly run** (the sponsor's ruling of 2026-11-18). The gate runs the sweep when it is due: `gate:tail` runs
`bun run monthly:due` after its own steps, so only when the whole gate passed. When a month has passed since the
baseline's last sweep (the same day of the next month, or that month's last day), on a clean, committed tree with no
operation or bisect in progress (named alone, before the tree's count, as the sweep names it), outside the floor lane,
with the engine installed, it runs `bun run sonar:sweep -- --write`, about 25 minutes. The sweep writes its record, the
baseline and its line below into the tree, and the session that ran the gate commits them, in their own commit:
`bun run mutants` refuses a changed tree until then. New findings, and the notes on the running exceptions, are
listed, and nothing fails on them. Otherwise the step prints that the sweep is due and why it did not run. The step
reads what the sweep did from its report, never from its exit code. Each due date has claims in the clone's shared
git folder, `jpwb-monthly/`: numbered files, each made only if no other has its number, and every gate reads them all,
so two worktrees do not sweep one due date at once, unless one sweep runs past 3 hours.
- A sweep that wrote holds its due date while its record stands, in its worktree or in any commit; so does one whose
  claim still says running after 3 hours, where its record stands. The step looks for that record as
  `sweep-<its day>-<its commit's 8 digits>`, or by the next day's name.
- A sweep that was refused, or not as the rules expect, wrote nothing, and its claim holds by its cause, so that no
  later gate pays the 25 minutes again for the same answer: the commit it was refused on, and, for files not as the
  rules expect, every commit whose tree holds those files as they were; for files that only timed out, the machine's
  doing, or for a defect of the sweep, which names no file, every gate for a day; for an edit or a commit made while it
  ran, nothing. A gate on a commit without the cause tries again, so one branch's refusal cannot stop another's sweep.
  Every later gate prints each refusal first, with its claim's file, which the managing agent removes once it is
  resolved; one the worktree caused needs nothing, and is not printed.
- A sweep that crashed, or left no report, lets the next gate try again; so does a step that stopped after taking its
  claim and before its sweep began, which marks the claim failed. A sweep that crashed after its record was renamed
  into place leaves that record untracked, and the step names it: commit the record, then `--fit`. A sweep still
  running holds for 3 hours.
- Git or the file system failing under the step is printed, and the step still exits 0 and does not sweep. A claim
  file that is not JSON is named, and read as a sweep that did not finish.

The step is a marked interim carrier (REG-D-012 (3)): its authority-transfer plan is a scheduled CI job.
- **Owner:** an agent, named by the sponsor, manages what the sweep finds: new findings fixed or excepted, and the
  compatibility matrices. The currency review stays out of the gate; `bun run toolchain:review` is that agent's
  command (`docs/operations/toolchain.md`).
- **Next due:** a month after the date of the last line below.

**Recorded sweeps.**

<!-- recorded sweeps: begin -->
- 2026-12-14: [sweep-2026-12-14-c3811d63](sonar-cycles/sweep-2026-12-14-c3811d63/README.md), `c3811d63`, SonarJS 14.6.0.46571: 525 files, 522 analysed, 3 not (by rule); 396 findings in 133 files; the first engine baseline, BASE-001.
<!-- recorded sweeps: end -->
