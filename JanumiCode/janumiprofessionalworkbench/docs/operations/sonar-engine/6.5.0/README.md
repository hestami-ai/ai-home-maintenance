# SonarLint 6.5.0, the Sonar engine of record from 2026-12-11

The record of package S1c of `JAN-SONARCM` (`docs/_working/ROADMAP-toolchain-and-sonar.md` §4, S1c): what the new
engine is, how it was measured, and the inputs the measurements read. S1c moves the engine as S1b did
([`../6.4.0/`](../6.4.0/README.md)), one version on. Its runs read the seeds S1b keeps, in
[`../6.4.0/seeds/`](../6.4.0/seeds/), unchanged, so this folder holds no seeds of its own.

## The engine

| Part | Before (6.4.0) | From 2026-12-11 (6.5.0) |
| --- | --- | --- |
| The SonarLint extension | 6.4.0 | 6.5.0 |
| Its language server | 6.4.0.80007 | 6.5.0.80029 |
| SonarJS | 14.5.0.46527 | 14.6.0.46571 |
| Its bundled JRE | 21.0.13 | 21.0.13.1 |

Each value was read from two places: the extension's version from its `package.json` and its folder's name; the
language server's and SonarJS's from the `jarDependencies` in that `package.json` and from the jars' own manifests;
the JRE's from its `release` file and its folder's name. Every 6.5.0 run below also logged the server's own line,
*"Plugin version: [14.6.0.46571]"* (the 6.4.0 control runs, *"[14.5.0.46527]"*). The JRE's version has four parts,
where 6.4.0's had three; the runner compares it as whole text.

On 2026-12-11 the Devin IDE's own extension auto-update installed 6.5.0 beside 6.4.0, from 13:14:16Z (its folder in
place at 13:15:11Z), and marked 6.4.0 removed at 13:15:11Z (the IDE's shared-process log), though the extension's
metadata said `"pinned": true`, as it did on 2026-12-02. The IDE's update checks had named SonarLint nine times
since 15:19:29Z the day before, with no install begun (its renderer and shared-process logs); the tenth, at 13:14:09Z,
installed it, for a reason the logs do not show. From then on `toolchain:check`'s condition 7 failed on this machine
in any checkout whose matrix pins 6.4.0 (the JAN-EXEC lead's gate stopped there at 13:23:30Z). The sponsor ruled the
move the same day, at 13:34:24Z: *"Toolchain builds 6.5.0 (Recommended)"*.

## Its files

[`files.sha256.tsv`](files.sha256.tsv) lists the extension folder's 1,454 files: each one's path inside the folder,
its size and its sha256, read on 2026-12-11 before the dry run's first run, after its last and after S1c's sweep,
unchanged each time (the list's own sha256 is `c2581706643047ec88a948b4e4a9d944d5fe11d03b715c4157250e6a5f9dd58f`). It
fingerprints the engine measured here, so that a re-installed 6.5.0 can be compared with it. It is not the
publisher's: the IDE installed the extension from its gallery, and no hash the gallery publishes was checked. The
bundle's own SBOM (`sonarlint-vscode-6.5.0.sbom-cyclonedx.json`, CycloneDX 1.7) lists 603 npm library components (495
at its top level, 108 nested in them), each with the SHA-512 of its package; it names no jar and no JRE, so it covers
none of the four parts the runner checks.

The 6.4.0 folder, marked removed but still on disk (the IDE deletes such a folder at its next start, and it had not
restarted), was read the same way, at the same three times: its list equals S1b's
([`../6.4.0/files.sha256.tsv`](../6.4.0/files.sha256.tsv)), so the 6.4.0 control runs below ran the engine S1b
measured.

Every hash this record gives of a file here is of the file's committed bytes, which have LF line ends;
`sonar-engine/.gitattributes` keeps a checkout from converting them.

## What changed in the bundle

Read from the two folders' jars, entry by entry:
- `analyzers/sonarjs.jar`: of its 7,811 entries, 12 changed and none was added or removed: the manifest and eight
  Maven records (their versions), `rspec.sha`, the bundled analysis package `sonarjs-1.0.0.tgz`, and
  `org/sonar/l10n/javascript/rules/eslint/import.json`, whose one change is a link in the description of the ESLint
  rule `import/no-import-module-exports` (from `undefined` to eslint-plugin-import's v2.32.0 documentation). The
  metadata of SonarJS's own rules is unchanged (583 files), and so are the parameters of the 28 rules in
  `scripts/sonar/rules.json` that take them.
- `analyzers/sonartext.jar`, which holds the Secrets rules: of its 3,916 entries, 2 changed, the manifest and the
  plugin's version file; the 136 files of the Secrets rules' metadata and detection specs are unchanged.
- Three other analyzers moved, outside the three repositories the rule set governs: Java (8.46.0.59609 to
  9.0.0.60184), Text (2.55.0.13968 to 2.56.0.14025) and IaC (2.27.0.24646 to 2.28.0.24820). The extension's other jar
  dependencies (Go, HTML, PHP, Python, XML and OmniSharp) did not move.

## The rule set

Unchanged. In the three repositories `scripts/sonar/rules.json` governs, 6.5.0's catalogue holds the same rules, on by
default as before: JavaScript 533 rules, 425 on; TypeScript 552, 440 on; Secrets 30, all on. So the list still equals
the engine's defaults, and the server is sent no difference: every 6.5.0 run below with the committed rule set was
sent none, echoed none and counted 425, 440 and 30 rules (V-4's control run sent its one difference, below). The rule
set's hash stays `652fd49176b6705da4c4c82809e2d4967fe91502eebb6283d456f6a92660f020`. Outside the three, the
catalogue's one change is two Java rules' default activation (`java:S6665` now on, `java:S9412` now off).

## V-9 under 6.5.0

The four engine runs of V-9's record (`docs/operations/sonar-exceptions.json`, `markerProof`) were run again under
6.5.0, as `S1c-engine-ts`, `S1c-engine-js`, `S1c-engine-e2e` and `S1c-engine-v9f`, each after a throwaway run of the
same engine, on the base tree (`92108bdf`) with the 19 seeds S1b keeps put back under `scripts/`, each matching the
hash S1b's table gives it, and the census regenerated over them (530 files, sha256
`4e0622c56f122dd1914fb53c6ac2a60971e0e7b2c6b6bd62c1f2e5897a429c5d`). The two e2e files are committed, unchanged since
S1 ran them (their hashes as in S1b's table). Each seed set was also run under 6.4.0, as its control. Every seed gave
the same findings under both engines (rule, line, column, message and the count of secondary locations), and the 6.4.0
runs gave, for 21 of the 21 files, the findings S1b's 6.4.0 runs of 2026-12-03 gave, so S1b's table of findings holds
under 6.5.0 too. All 14 of the 14 cases got their recorded engine result word for word under 6.5.0.

## V-4 under 6.5.0

The control rule set without `typescript:S3776`, on `sonar-seed-v9-ts-a-none.ts`: the server was sent
`excludedRules: [typescript:S3776]`, echoed it, counted 439 TypeScript rules, and reported nothing; the committed rule
set reports S3776 on the same seed.

## The full sweep of S1c's tree

It ran on S1c's tree before its commits (`92108bdf` with S1c's seven changed files uncommitted; the runner records
the tree when it writes its record), under SonarLint 6.5.0 (language server 6.5.0.80029, SonarJS 14.6.0.46571, JRE
21.0.13.1), Node 24.22.3, the committed rule set (sha256
`652fd49176b6705da4c4c82809e2d4967fe91502eebb6283d456f6a92660f020`) and the census (sha256
`f39c0b10ea6c9ee4612013c62f5ce9af717799c33bb7b39c80669f98ed81ed73`), from 2026-12-11T14:51:30Z to 15:18:07Z, after a
throwaway run of the same engine. S1c's commits hold the bytes it read of every file in the scope.
- 511 files listed. The server analysed 508, each named in its own program lines (413 *"Cache HIT"*, 95
  *"Cache MISS"*), and did not analyse the same 3 as in the dry run, in the same words:
  - `apps/rph-demo/src/app.d.ts`: *"0 files indexed"*
  - `scripts/mutants/ledger.ts`: *"No file to analyze"* (the server listed no input file)
  - `scripts/tracker/bun-sqlite.d.ts`: *"0 files indexed"*

  The runner's own record (`run.json`) says "incomplete", for one file: it wrote `scripts/mutants/ledger.ts` as
  "timeout", by the timing the dry run's section explains (here the server's line came about 0.55 s after the open).
  This record is read from the server's log.
- 342 findings in 119 files, over 38 rules.
- Against the dry run's sweep of the base under 6.5.0 (the same engine, so this comparison is allowed, J3), item by
  item (file, rule, line, column, message and severity): 340 the same, and 2 the same but for the checkout's path in
  their message, `typescript:S3863` at lines 40 and 44 of `apps/rph-demo/src/lib/server/execution/evidence-join.ts`.
  Its message names the file the import resolves to, `node_modules\@janumipwb\rph-assurance\dist\index.js`, by its
  absolute path: the base's checkout in one run, S1c's in the other. With each run's checkout root set aside, all 342
  are the same, and the 119 files that hold them have the same bytes in both runs.
- `bun run sonar:compare`, the same two runs: exit 1 with `--fail-on-introduced`, printing *"TOTAL cleared 2 |
  introduced 2 | not compared 1"*: the two S3863 findings, cleared under one checkout's path and introduced under the
  other's, and `scripts/mutants/ledger.ts`, not compared because the runner wrote it as "timeout". The main line's
  runner writes a message as the server gave it; S4's runner writes the checkout's path in a message as `<root>`, so
  that two checkouts' runs compare (S4's B7-7, on its branch). S1b's comparison did not meet this: its sweeps of
  2026-12-03 worded the same two findings *"'@janumipwb/rph-assurance' imported multiple times."*, naming the module,
  not a file.

## The scan of the changed file

S1c changes one file in the Sonar scope, `scripts/sonar/exceptions.ts`, a comment. On S1c's tree, after a throwaway
run, the runner ran over it under the same engine as the dry run's sweep of the base:
- `scripts/sonar/exceptions.ts`: analysed (named in the server's program lines), with no finding, as in the dry run's
  sweep of the base.

The other files S1c changes are outside the scope. No finding was introduced: the two that `sonar:compare` reports as
introduced are the base's two, under another checkout's path (above).

## The dry run (D-11 step 1)

Before any change, two full sweeps of the base tree (`92108bdf`, nothing uncommitted), under 6.4.0 and then 6.5.0,
each after a throwaway run of its engine, wrote the same findings, field for field (342 in 119 files over 38 rules),
and in each the server analysed 508 of the 511 files and did not analyse the same three, in the words S1b's record
gives: `apps/rph-demo/src/app.d.ts` and `scripts/tracker/bun-sqlite.d.ts`, *"0 files indexed"*, and
`scripts/mutants/ledger.ts`, *"No file to analyze"*. They ran after the sponsor's ruling, from 13:43:56Z to 14:35:49Z
(the ruling came at 13:34:24Z), so they were not before the sponsor: they are an observation of this tree, not counts
compared across engines (J3), and `sonar:compare` refuses the pair, naming all four parts (exit 2). No run was
refused, and every recorded run followed a throwaway run of the same engine, as in S1b's record.

The 6.4.0 sweep exited 4 and its `run.json` says "incomplete", for one file: the runner wrote
`scripts/mutants/ledger.ts` as "timeout", where the 6.5.0 sweep's record writes it as analysed. Neither is what the
server did: it said *"No file to analyze"* of it in both. The runner settles a file on the server's line
*"Analysis detected ..."* only when that line comes more than 700 ms after it opened the file, and a file the server
takes no input from sends no other signal. For this 17 MB file the line came about 0.58 s after the open under 6.4.0,
so the runner waited out its 120 s, and more than 0.7 s after it under 6.5.0, where the runner settled on the line
(1.5 s after it, its rule for that line). The runner logs no open time: after a "timeout" it is 120 s before the
next file's analysis began, less the few milliseconds the server takes to begin one. Which of the two the runner
writes for that file is a matter of timing, not of the engine: in S1c's sweep, under 6.5.0 too, the line came about
0.55 s after the open, and the runner wrote "timeout" (above). This record reads the server's log for what was
analysed, as S1b's does.

## Not run

- A check of the extension against a hash its publisher or the gallery publishes: none was found to check against,
  and the integrity list above shows only that nothing changed during the measurements.
- The lint channel of V-9: its versions did not move, so S1's and S5's lint runs stand.
- A floor lane: no Node moved.
- `bun run gate:fast` and `mutants:changed` on S1c's final tree: they run after this record is written, and a commit
  cannot hold its own gate's result, so the adoption entry the JAN-EXEC lead files at landing carries them.
- The currency report (TOOLCUR D-11 step 8): `bun run toolchain:review` writes the current month's file, so a run now
  would be December's monthly review, which `REG-D-186` leaves to an agent the sponsor will name. Until it runs, the
  committed report (`docs/operations/toolchain-reviews/2026-11.md`) shows SonarLint 6.3.0.
