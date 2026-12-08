// W-3b V-0 — THE INVARIANT ENFORCEMENT CENSUS, AND THE GATE THAT MAKES ITS HOLE NON-SILENT.
//
// ── THE HOLE THIS EXISTS TO COUNT ────────────────────────────────────────────────────────────────────────────
// The tracker holds 192 `cap:invariant:*` items and, until this file, ZERO verdicts over any of them — while
// every other capability sub-kind is 100% verdicted (cap:rule 125/125, cap:command 105/105, cap:event 96/96,
// cap:machine 27/27, cap:query 14/14, cap:policy 12/12, cap:surface 8/8). The gap is DECLARED, not accidental;
// `scripts/tracker/measure.ts` says so at its own site: *"⚠ What this deliberately does NOT measure: the 192
// invariants (prose→code mapping is judgment work — a lane-and-refuter program, not a grep) … Absence of a
// verdict here is the honest state."*
//
// **And nothing gated it.** `grep -rn 'cap:invariant' verif/` returned ZERO before this file (positive control
// on the same directory: the word "invariant" appears in verif/ four times, so the zero was verif/'s and not
// the grep's). A declared hole with no counter is how a hole outlives the reason for it.
//
// ── ⚠ WHY THE GATE LANDS BEFORE THE AUDIT, WHICH IS NOT THE OBVIOUS ORDER ────────────────────────────────────
// The natural order is "map the invariants, then build something to hold the mapping". It is backwards here and
// the reason is measured. The audit is 65-80 hours; REG-F-043 is the record of this repository shipping exactly
// such a table one instrument over — 152 guard rows, rendered under an honest "not evaluated" label — and then
// having three passes of its own programme READ IT AS ENFORCEMENT anyway. Its sentence is the one to keep:
// *"A declaration and its enforcement that no artifact connects are two facts, not one guarantee."* A table that
// lands as prose can rot from the day it lands. So the counter exists first, and every wave is a data commit
// against a running gate.
//
// ── ⚠ AND THE TWO HALVES ARE AUTHORED SEPARATELY, SO THIS GATE CAN ACTUALLY FAIL ─────────────────────────────
// `DESIGN-declare-the-spine.md` records the trap by name: deriving a population from its own complement makes
// the gate UNFALSIFIABLE — *"a control that cannot fail — authored, again, inside a fix"*. The obvious design
// here is one instrument that derives the 62 ids AND the enforcement sites and joins them; its coverage claim
// would then be true BY CONSTRUCTION.
// So: the ROSTER is mechanically derived and committed (`w2-doc-capabilities.ndjson`, W-2, authored by a
// different programme); the LIMB SPLIT is mechanically derived by a stated rule (`w3b-limbs.ndjson`); the
// VERDICTS are authored BY HAND with evidence (`w3b-invariant-verdicts.ndjson`). This file compares three
// independently-produced artifacts. **The join can be empty, and on the day it landed it very nearly was.**
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
	capabilityId,
	deriveLimbs,
	readCatalog,
	type InvariantEntry
} from '../scripts/census/derive-invariant-limbs.js';

const CENSUS = new URL('../docs/tracking/census/', import.meta.url);
const W3B = new URL('../docs/tracking/w3b/', import.meta.url);

function readNdjson(name: string, base: URL = CENSUS): Record<string, unknown>[] {
	return readFileSync(new URL(name, base), 'utf8')
		.split('\n')
		.filter((l) => l.trim().length > 0)
		.map((l) => JSON.parse(l) as Record<string, unknown>);
}

const roster = readNdjson('w2-doc-capabilities.ndjson').filter((r) =>
	String(r.id ?? '').startsWith('cap:invariant:')
);
const canon = roster.filter((r) => String(r.id).startsWith('cap:invariant:inv-canon-'));
const limbs = readNdjson('limbs.ndjson', W3B);
const verdicts = readNdjson('invariant-verdicts.ndjson', W3B);

/**
 * The nine arms, and the vocabulary is CLOSED so a lane cannot invent a softer word for an uncomfortable row.
 *
 * ⚠ THE THREE-WAY REGISTER ARM WAS TRIED FIRST AND IS INSUFFICIENT, which is why this list is longer rather than
 * borrowed. `ENFORCED / UNENFORCED_DISCLOSED / NOT_A_COMMAND_REFUSAL` was built for 112 ratified CONFORMANCE
 * RULES already shaped as command refusals. The canon 62 are semantic law, and the trial run hit three things
 * none of those three arms can say:
 *   · ASR-15's subject limb is refused at a route action and NOWHERE on the write path — driven:
 *     `ProposeDecision` with `subjectObjectIds: []` was ACCEPTED. ENFORCED is false, UNENFORCED_DISCLOSED is
 *     false, NOT_A_COMMAND_REFUSAL is false. Hence `ENFORCED_AT_SURFACE_ONLY`, which is a FINDING every time it
 *     is used and never a resting state.
 *   · PER-3 and AGG-1 hold because the illegal act is INEXPRESSIBLE — there is no refusal and there could not
 *     be one. Filing them beside "states an outcome that does not exist" would be a different fact with a
 *     different remedy. Hence `ENFORCED_BY_CONSTRUCTION`, which must record whether its census is GATED,
 *     because "true but unguarded" is not the same claim as "enforced".
 *   · AGG-1 has a shipped violation recorded only in a working design document. Hence `DIVERGENT_UNFILED`,
 *     whose population must be ZERO at programme close.
 */
const ARMS = [
	'ENFORCED_DRIVEN',
	'ENFORCED_BY_CONSTRUCTION',
	'ENFORCED_MULTI_SITE',
	'ENFORCED_AT_SURFACE_ONLY',
	'ENFORCED_AT_PRESENTATION',
	'PARTIAL',
	'DIVERGENT',
	'UNENFORCED_OBSERVED_ADMISSION',
	'UNENFORCED_DEAD_PREDICATE',
	'UNENFORCED_NO_SHAPE',
	// ⚠ SPLIT OUT OF `UNENFORCED_NO_SHAPE` 2026-08-23, and the population was DERIVED rather than inherited.
	// DESIGN §16.2 identified the double duty at V-5 and pinned TWO rows by name. Two independent lenses —
	// differently batched so no row pair recurs, and asked OPPOSITE constructive questions ("name the guard
	// this limb would need" vs "name the fact this limb states") — classified all 26 with the
	// conclusion-bearing fields stripped out. They agreed on 25; one tiebreak. **SAID 2, IS 5.**
	// NO_SHAPE: canon requires something and the model has no field for it — a guard COULD exist.
	// NO_SUBJECT: no arrangement a command could present would violate the clause — no guard is
	// constructible even with every field in the world.
	'UNENFORCED_NO_SUBJECT'
] as const;

/**
 * ⚠ THE SECOND AXIS, SPLIT OUT OF THE FIRST BY THE V-4 MIGRATION (DESIGN §10).
 *
 * The ladder used to fuse two independent facts into one word: `PARTIAL_DIVERGENT_FILED` asserted that
 * enforcement is partial AND that the divergence is recorded, and `DIVERGENT_UNFILED` asserted the opposite of
 * the second half. Every other arm could say nothing about filing at all — so an unfiled divergence sitting on
 * an UNENFORCED arm was invisible to the one counter that was supposed to reach zero.
 *
 * The leak was not hypothetical. On the day the axes were split, the retired `DIVERGENT_UNFILED` arm counted
 * ZERO outstanding filings (all 49 of its rows had just been filed as REG-F-203..233 / REG-Q-053..057) while
 * **48 rows on other arms** had a filing status nobody had ever looked for.
 *
 * ⚠ AND `UNFILED` IS NOT THE DEFAULT, DELIBERATELY. `UNFILED` asserts that no filing exists, which is a claim
 * about a SEARCH — and this programme has now recorded, twice, what happens when such a claim is made without
 * one (EM-7: the search tool withholds the register's longest lines; six findings were "not filed" until
 * somebody looked again). Those 48 rows are `NOT_ESTABLISHED`: divergent enough to owe a filing, never
 * searched. It is the same refusal that kept STA-4:5 and DEC-6:3 between arms until the promotion path was
 * actually driven.
 */
const FILINGS = ['FILED', 'UNFILED', 'NEAR_MISS', 'NOT_APPLICABLE', 'NOT_ESTABLISHED'] as const;

/**
 * The two filing outcomes that mean **a search was run and nothing covering the limb was found**.
 *
 * ⚠ `NEAR_MISS` BELONGS HERE AND THAT IS NOT OBVIOUS FROM ITS NAME, which is why three assertions in this file
 * were keyed on `verdict === 'DIVERGENT'` instead and silently narrowed when the ladder split. It means *"a
 * filing exists and does NOT cover this limb"* — a statement that the limb is unfiled, with a decoy attached.
 * Whether the search turned up a decoy is a fact about the corpus, not about the debt.
 */
const OWES_A_FILING: ReadonlySet<string> = new Set(['UNFILED', 'NEAR_MISS']);

/** Arms whose evidence is a REFUSAL OBSERVED THROUGH `Engine.dispatch`, not a reading. */
const DRIVEN_ARMS = new Set(['ENFORCED_DRIVEN', 'UNENFORCED_OBSERVED_ADMISSION']);

const REPO = new URL('../', import.meta.url);

describe('W-3b — the invariant enforcement census', () => {
	// ── THE POPULATION, PINNED FROM THE COMMITTED ROSTER ─────────────────────────────────────────────────────
	it('the roster holds 192 invariants, 62 of them canon', () => {
		expect(roster.length, 'cap:invariant items in the W-2 census').toBe(192);
		expect(canon.length, 'the canon JPWB-DOC-003 slice').toBe(62);
	});

	it('every canon invariant is anchored to JPWB-DOC-003 and nothing else is', () => {
		const docs = new Set(canon.map((r) => String(r.anchor_doc)));
		expect([...docs]).toEqual(['docs/canon/JPWB-DOC-003 Semantic Model and Invariant Catalog.md']);
	});

	// ── THE LIMB SPLIT ──────────────────────────────────────────────────────────────────────────────────────
	// ~~307~~ ⭐ 309 is what THIS rule produces (⭐ restated 2026-12-05, package L17b8b, the lead's ruling: this present tense
	// still said 307 after package L17b8a moved the pin below to 309). A different reasonable rule produces a different
	// number — the trial run's gave 316 — and REG-F-113 records why neither is wrong: *"prose about a status is not a status"*, two
	// regexes over one file at one moment returning 22 and 50. The rule is the artifact; the count is pinned so
	// that changing the rule is a visible act rather than a silent re-partition under standing verdicts.
	// ⭐ 307 -> 309 (2026-12-04, package L17b8a), AND THE RULE DID NOT MOVE — CANON DID. D95's sentences 3 and 2,
	// entered at the ends of STA-6's and STA-7's lines (`REG-D-208` (1)), add one piece each by this same rule:
	// `limb:STA-6:4` and `limb:STA-7:4`, APPENDED to limbs.ndjson as its lines 308 and 309, never inserted, because
	// verdict rows and register entries cite its lines (`REG-D-216`; design D102). The describe at the end of this
	// file derives the split from canon again, so the next such change reddens there, not here.
	it('the limb split is ~~307~~ ⭐ 309 limbs over the 62, by rule w3b-limb-split/1.0.0', () => {
		expect(limbs.length, 'limbs derived').toBe(309);
		expect(new Set(limbs.map((l) => String(l.invariant))).size, 'invariants covered').toBe(62);
		expect(new Set(limbs.map((l) => String(l.rule)))).toEqual(new Set(['w3b-limb-split/1.0.0']));
	});

	it('every limb hangs off a roster id that exists — the two artifacts JOIN', () => {
		const ids = new Set(roster.map((r) => String(r.id)));
		const orphans = limbs.map((l) => String(l.item_id)).filter((id) => !ids.has(id));
		expect([...new Set(orphans)], 'limbs naming an invariant the roster does not hold').toEqual([]);
	});

	// ── THE HOLE, CLOSED ────────────────────────────────────────────────────────────────────────────────────
	// ⚠ THIS ASSERTION SPENT NINE SLICES SAYING IT WAS *DELIBERATELY NOT* `toBe(307)`, and the reason was good:
	// a gate demanding totality on day one has to be either skipped or satisfied by guesses, and this repository
	// has REG-F-043 as the record of what a table satisfied by guesses does downstream. So it pinned the CURRENT
	// count and let the number move only when someone landed evidence.
	//
	// It is ~~307~~ ⭐ 309 now, and the count reached totality by being raised 10 times against committed evidence
	// rather than by being asserted once. That history is the claim; the number is only its residue.
	// ⭐ 307 -> 309 (2026-12-04): the two pieces D95's canon text adds (`limb:STA-6:4`, `limb:STA-7:4`) were
	// verdicted as the code stands in the package that listed them (`REG-D-216`), so totality held throughout:
	// "307/307" became "309/309", never "307/309".
	//
	// ⚠ AND TOTALITY HERE MEANS EXACTLY ONE THING: EVERY LIMB CARRIES A VERDICT. It does NOT mean every verdict
	// is right — ~~113~~ ⭐ 128 of these rows were OVERTURNED by a refuter, and ~~30 remain~~ ⭐ 2 are UNREFUTED and
	// are labelled as hypotheses in the data. It does NOT mean canon is enforced — ~~50 rows are live divergences
	// with no filing~~ ⭐ 49 rows are live divergences, every one of them filed, and ~~62~~ ~~⭐ 69~~ ⭐⭐ 68 are admissions the
	// engine was DRIVEN into accepting (⭐⭐ 69 -> 68 on 2026-12-05, package L17b8b: `limb:STA-6:4` left the admissions for
	// ENFORCED_DRIVEN when the kernel's check of a successor's Intent was built; the other counts here did not move). A
	// complete census of a partly-unenforced system is a complete census, not
	// a clean bill. Every one of those distinctions is pinned below, so no later reader can collapse ~~"307/307"~~
	// ⭐ "309/309" into "done".
	// ⭐ THE COUNTS RESTATED 2026-12-04, each counted from the committed rows at this tree: `refutation`; `verdict`
	// DIVERGENT, and its `filing`; `verdict` UNENFORCED_OBSERVED_ADMISSION. Those four were stale before package
	// L17b8a, which added only the 2 UNREFUTED rows and 1 of the admissions; 307 moved with its two pieces.
	it('every limb carries a verdict — the census is total', () => {
		const verdicted = new Set(verdicts.map((v) => String(v.limb_id)));
		expect(verdicted.size, 'limbs carrying a verdict').toBe(309);
		expect(
			limbs.map((l) => String(l.id)).filter((id) => !verdicted.has(id)),
			'a limb with no verdict — totality is now the standing condition, and losing it must redden'
		).toEqual([]);
	});

	// ── ⚠ THE HOLE INSIDE THE HOLE, AND IT WAS DUG BY THIS PROGRAMME'S OWN TOOLING ──────────────────────────
	// The count above is honest and still hides something. 21 invariants have never been touched and hold 114
	// limbs — but 137 limbs are unverdicted. The missing 23 belong to SEVEN invariants that are scored IN PART:
	// V-0's trial took the limbs it found interesting and left the rest, and every per-invariant view since has
	// reported those seven as done.
	//
	// ⚠ INCLUDING THE DRIVE QUEUE THAT SELECTED EVERY V-1 SLICE. Its "already verdicted" set was built as
	// `limb_id.split(':')[1]` — the INVARIANT segment of `limb:DEC-6:6` — so a single scored limb retired all of
	// its siblings from the queue. **The unit of this audit is a LIMB, and the instrument that chose its work was
	// keyed by INVARIANT.** That is §2's founding finding — the reason the row is a limb at all — reappearing one
	// level up, inside the tooling written to honour it. STA-4 is the exact invariant §2 uses to argue the limb
	// unit (limb 8 ENFORCED, limb 1 UNENFORCED), and STA-4 is on this list with FIVE limbs unscored.
	//
	// Pinned as a LIST rather than a count so the debt is nameable and shrinks visibly.
	it('invariants scored only IN PART are named, not averaged away', () => {
		const scored = new Set(verdicts.map((v) => String(v.limb_id)));
		const byInvariant = new Map<string, string[]>();
		for (const l of limbs) {
			const inv = String(l.invariant);
			byInvariant.set(inv, [...(byInvariant.get(inv) ?? []), String(l.id)]);
		}
		const partial: string[] = [];
		let orphanedLimbs = 0;
		for (const [inv, ids] of byInvariant) {
			const hit = ids.filter((id) => scored.has(id)).length;
			if (hit > 0 && hit < ids.length) {
				partial.push(inv);
				orphanedLimbs += ids.length - hit;
			}
		}
		// ⚠ PAID IN FULL, ONE COMMIT AFTER IT WAS FOUND — and the test STAYS, inverted, because the defect that
		// created it was structural rather than a one-off oversight. Any future slice that scores part of an
		// invariant and moves on reddens this immediately, instead of waiting for someone to notice that
		// "unverdicted" and "unqueued" had drifted apart again.
		// The 23 were scored with their already-verdicted siblings supplied as EVIDENCE, which made EM-1 — the
		// sibling error, normally a hypothesis a lane has to test — directly checkable against committed data.
		expect(partial.sort(), 'invariants with some limbs scored and some not').toEqual([]);
		expect(orphanedLimbs, 'limbs a per-invariant view reports as done').toBe(0);
	});

	it('every verdict names a limb that exists, exactly once', () => {
		const known = new Set(limbs.map((l) => String(l.id)));
		expect(verdicts.map((v) => String(v.limb_id)).filter((id) => !known.has(id))).toEqual([]);
		const seen = new Map<string, number>();
		for (const v of verdicts) {
			const id = String(v.limb_id);
			seen.set(id, (seen.get(id) ?? 0) + 1);
		}
		expect([...seen.entries()].filter(([, n]) => n > 1).map(([id]) => id)).toEqual([]);
	});

	it('every verdict uses one of the nine declared arms', () => {
		const bad = verdicts
			.map((v) => String(v.verdict))
			.filter((v) => !(ARMS as readonly string[]).includes(v));
		expect([...new Set(bad)], 'a verdict outside the closed vocabulary').toEqual([]);
	});

	// ── THE DISTRIBUTION — the pin a flipped verdict has to move ─────────────────────────────────────────────
	it('the per-arm distribution is pinned', () => {
		const dist: Record<string, number> = {};
		for (const v of verdicts) dist[String(v.verdict)] = (dist[String(v.verdict)] ?? 0) + 1;
		expect(dist).toEqual({
			// ⭐⭐ ~~29~~ -> 30 (2026-12-05, package L17b8b; design D103, `REG-D-218` (2)): `limb:STA-6:4` moved from
			// UNENFORCED_OBSERVED_ADMISSION, and it moved because the kernel's check was BUILT, not by an overturn: `SupersedePwu`
			// refuses a successor proposed under any Intent but the one in force for its predecessor's (`intentRefusal`,
			// `supersession-authorization.ts`). DRIVEN: package L17b8a's two admitted arrangements, a successor under a third Intent and
			// one under the superseded Intent, each REFUSED; the CONTROL, under the Intent in force, ACCEPTED (facts §142).
			ENFORCED_DRIVEN: 30,
			ENFORCED_BY_CONSTRUCTION: 43,
			ENFORCED_MULTI_SITE: 20,
			ENFORCED_AT_SURFACE_ONLY: 2,
			ENFORCED_AT_PRESENTATION: 1,
			// ⚠ 61 -> 62 and 21 -> 20: `limb:ASR-11:3` moved, and it moved because a LATER PASS BUILT THE SHAPE
			// the August lane correctly reported absent. `UNENFORCED_NO_SHAPE` asserts canon requires something
			// the model has no field for; `MODEL_EXCHANGE` now carries `rawOutputBeforeCoercionRef`,
			// `answerSpanRef` and `volunteeredReasoningRef` as typed REQUIRED fields on a registered command.
			// ⭑ THE ROW'S OWN `census` INSTRUMENT, RE-RUN VERBATIM AT HEAD, RETURNS 21 WHERE IT RECORDED 0 —
			// its own positive control 49 against a recorded 47, so the instrument is intact and the row was
			// falsified by the very command it names. The move is REG-F-346; the two-day delay in making it,
			// and the reconciliation rule that could not see a re-disposition, are REG-F-347.
			PARTIAL: 62,
			DIVERGENT: 49,
			// ⚠ 64 -> 65 and 12 -> 11: `limb:REL-2:3` moved, and it moved because its own recorded `arm_doubt`
			// was RIGHT. `UNENFORCED_DEAD_PREDICATE` means, by its only definition anywhere, "a kernel predicate
			// implements the limb and nothing calls it" — and something calls it. The row conceded it in its own
			// `census` and `sibling_control` fields; the arm was refuted by the row's own data.
			// ⚠ 65 -> 68 / 11 -> 8 (V-13). Three rows held `UNENFORCED_DEAD_PREDICATE` AGAINST THEIR OWN
			// RECORDED DATA: that arm's only definition (DESIGN:101) is "a kernel predicate implements the limb
			// and NOTHING CALLS IT", and `limb:ASR-3:1`, `limb:ASR-6:4` and `limb:ASR-6:5` each cite an artifact
			// with production call sites. Each move was DRIVEN and carries the arm's required same-site sibling
			// control. ⚠ A FOURTH ROW WAS PROPOSED AND REFUSED: `limb:REL-3:3` STAYS, because its arm rests on
			// `impactedObjects` (zero production callers) and the called predicate the proposal cited is that
			// row's own FOURTH REINFORCING OBSERVATION, not the arm's carrier — the proposal was right about the
			// class and wrong about that member.
			// ⭐ 68 -> 69 (2026-12-04, package L17b8a): `limb:STA-6:4`, a piece canon GAINED (D95's sentence 3), not
			// an arm that moved. DRIVEN: a successor under a third Intent is ACCEPTED by `ProposePwu` and then by
			// `SupersedePwu` as its predecessor's successor, while `ProposePwu` refuses the sibling piece's arrangement
			// (STA-6:3, a unit under the superseded Intent) — the arm's own evidence rule. Filed against `REG-F-711`
			// and `REG-D-208` (facts §125.3).
			// ⭐⭐ ~~69~~ -> 68 (2026-12-05, package L17b8b): `limb:STA-6:4` left this arm for ENFORCED_DRIVEN (above), its
			// `superseded_verdict` naming this arm and its `merge_note` the reason; still FILED against `REG-F-711`.
			UNENFORCED_OBSERVED_ADMISSION: 68,
			UNENFORCED_DEAD_PREDICATE: 8,
			// ⭐ 20 -> 21 (2026-12-04, package L17b8a): `limb:STA-7:4`, canon's other new piece (D95's sentence 2).
			// No command amends an Undertaking's objective and no field records an amendment — driven: the command
			// is refused as an unknown type. Filed against `REG-F-695` and `REG-D-208` (facts §125.3).
			UNENFORCED_NO_SHAPE: 21,
			UNENFORCED_NO_SUBJECT: 5
		});
	});

	// ── THE EVIDENCE DISCIPLINE ─────────────────────────────────────────────────────────────────────────────
	// The founding defect of this whole family, kept in the gate rather than in a comment: RPH-PWU-010's ratified
	// statement is "a BASELINED PWU cannot resume execution", and it was certified COVERED by a call to a pure
	// function that had, repo-wide, exactly TWO references — its own definition and that test. Ratified,
	// certified, enforced nowhere. So a driven arm needs a driven citation.
	it('every driven-arm verdict cites an executed dispatch, not a reading', () => {
		const bad = verdicts
			.filter((v) => DRIVEN_ARMS.has(String(v.verdict)))
			.filter((v) => String(v.confidence) !== 'DROVE_THE_ENGINE')
			.map((v) => `${String(v.limb_id)} (${String(v.verdict)}, ${String(v.confidence)})`);
		expect(
			bad,
			'ENFORCED_DRIVEN and UNENFORCED_OBSERVED_ADMISSION are admissible ONLY from an executed dispatch'
		).toEqual([]);
	});

	it('every driven-arm verdict records the observed result', () => {
		const bad = verdicts
			.filter((v) => DRIVEN_ARMS.has(String(v.verdict)))
			.filter((v) => String(v.observed ?? '').length < 20)
			.map((v) => String(v.limb_id));
		expect(bad, 'a driven verdict must record WHAT the engine did').toEqual([]);
	});

	// ⚠ THE ANCHOR CHECK — the C-0b mechanism, and it is here because REG-F-081 added it to that ledger after SIX
	// enforcing sites had rotted into doc comments in two days. An anchor that resolves twice is ambiguous; one
	// that resolves zero times is a citation to code that has moved. Both are silent without this.
	// ⚠ A ROW WHOSE CITATION A REFUTER BROKE HAS ITS SITE REMOVED, NOT REPLACED WITH A GUESS, and it carries
	// `recitation_owed: true`. That debt is COUNTED below rather than hidden: an ENFORCED_DRIVEN verdict with no
	// verified site is a standing hole, and the one way to make it worse is to let it look like a citation.
	it('the ENFORCED_DRIVEN rows owing a re-citation are counted, not hidden', () => {
		const owing = verdicts
			.filter((v) => String(v.verdict) === 'ENFORCED_DRIVEN' && !v.enforcing_anchor)
			.map((v) => String(v.limb_id));
		// ⚠ STA-6:3 IS PAID AND DEC-6:6 IS NOT, AND THE DIFFERENCE IS THE POINT. STA-6:3 owed its citation for a
		// MECHANICAL reason — nobody disputed the site; the row simply named it in prose and never in a field that
		// resolves. A debt pass re-drove the refusal AND its control, and the control settled more than the debt
		// asked: it ran under a RAW intent and was ACCEPTED, proving the guard is a SUPERSEDED-only equality test
		// and not the INTENT_AT_LEAST_PROVISIONAL readiness set. The anchor installed is byte-identical to
		// enforcement-register.ts:1568's `refusalMarker`, which is load-bearing at runtime (:3951 returns MASKED
		// when the observed message stops containing it), so a reword reddens a gate instead of orphaning this row.
		// DEC-6:6's debt was SUBSTANTIVE and is now also paid. Its cited site (pwu.ts:609) branches on
		// `contract.status !== 'SATISFIED'` and enforces JPWB-DOC-002 §8.1's PWU-lifecycle guard — a real guard for
		// a DIFFERENT sentence. The two gates COMPOSE, which is exactly why the wrong one looked right: pwu.ts will
		// not move the parent until the contract reads SATISFIED, and only `acceptRecomposition` can set that. The
		// correct site is decomposition.ts:783, and the state machine agrees rather than the debt pass merely
		// asserting it — transitions.data.ts declares the COMPOSABLE→SATISFIED arrow under the guard text
		// "a recomposed result requires an explicit assessment (§14.1)", and `acceptRecomposition` is the only
		// handler that performs that arrow.
		// ⚠ AND IT REFILLED ON THE VERY NEXT SLICE, WHICH IS THE ONLY PROOF THIS PIN IS ALIVE. It went to empty
		// when both original debts were paid, then `limb:PER-10:3` arrived owing one: its refuter reproduced the
		// drive exactly — the same five commands run twice in one store, changing ONLY the credential, with
		// AGENT PublishPwa REJECTED where HUMAN reached PUBLISHED — and still challenged the citation. A debt
		// list that only ever shrinks is a list nobody is feeding.
		// ⚠ PAID, AND BY RESTORING THE ORIGINAL CITATION RATHER THAN FINDING A NEW ONE. The refuter was RIGHT to
		// challenge (the arm was re-driven a third time and held: HUMAN PublishPwa ACCEPTED → PUBLISHED against
		// AGENT REJECTED) and WRONG about the replacement — command-bus `stampOrRefuse` is actor-type-blind by its
		// own control, and carries PER-3, not this limb. The correct site was pwa-authoring.ts:963 all along.
		// ⚠ AND A RECORDS DEFECT MADE THIS DEBT MORE EXPENSIVE THAN IT NEEDED TO BE: the row's
		// `refuter_correction` is TRUNCATED MID-SENTENCE, ending "This command declar", so the refuter's proposed
		// replacement site was never legible to the merge step that dropped the citation. A citation was dropped on
		// an argument nobody could finish reading — the same truncation shape that left OBJ-3:2 and OBJ-3:3
		// unrefuted for four slices.
		expect(owing).toEqual([]);
	});

	it('every ENFORCED_DRIVEN anchor that EXISTS resolves EXACTLY ONCE in the file it cites', () => {
		const broken: string[] = [];
		for (const v of verdicts) {
			if (String(v.verdict) !== 'ENFORCED_DRIVEN') continue;
			const site = String(v.enforcing_site ?? '');
			const anchor = String(v.enforcing_anchor ?? '');
			if (site.length === 0 && anchor.length === 0) continue; // counted by the test above
			const path = site.split(':')[0] ?? '';
			if (path.length === 0 || anchor.length === 0) {
				broken.push(`${String(v.limb_id)} [missing site or anchor]`);
				continue;
			}
			let body: string;
			try {
				body = readFileSync(new URL(path, REPO), 'utf8');
			} catch {
				broken.push(`${String(v.limb_id)} [cannot read ${path}]`);
				continue;
			}
			const n = body.split(anchor).length - 1;
			if (n !== 1) broken.push(`${String(v.limb_id)} [anchor occurs ${n}x in ${path}]`);
		}
		expect(broken).toEqual([]);
	});

	// ── THE ARMS THAT ARE FINDINGS, NOT RESTING STATES ──────────────────────────────────────────────────────
	it('DIVERGENT_UNFILED rows name the register entry owed — the arm must reach zero at close', () => {
		const rows = verdicts.filter((v) => String(v.verdict) === 'DIVERGENT');
		for (const r of rows) {
			expect(String(r.owed ?? ''), `${String(r.limb_id)} must say what filing it owes`).not.toBe('');
		}
		// ⚠⚠ THE DEBT IS DISCHARGED, AND THE ARM'S NAME IS NOW WRONG — WHICH IS THE POINT.
		// All 49 are filed: REG-F-203..233 carry 41 of them and REG-Q-053..057 carry the other 8, whose remedy is
		// a canon adjudication rather than code. So the population that "must be zero at programme close" is zero
		// IN THE SENSE THAT MATTERS — no divergence goes unrecorded — while the ROW COUNT is unchanged, because
		// the enforcement fact did not change when the filing appeared.
		//
		// That is DESIGN §10's axis defect, no longer argued but demonstrated: `DIVERGENT_UNFILED` fuses an
		// ENFORCEMENT verdict with a FILING status, so a row that is divergent AND filed has nowhere to sit. The
		// ladder cannot say what is now true of these 49. The gate therefore counts the thing the arm was really
		// for — a divergence NOBODY HAS RECORDED — and that number is 0.
		// V-4's migration splits `verdict` from `filing`; this assertion is what it will replace.
		expect(rows.length, 'divergences found by the census').toBe(49);
		const unrecorded = rows.filter((v) => !v.filed_entry).map((v) => String(v.limb_id));
		expect(unrecorded, 'a divergence nothing records — THIS is the population that must be zero').toEqual([]);
	});

	// ── ⚠ THE ARM ASSERTS A FILING; THE ROW HAS TO NAME IT ──────────────────────────────────────────────────
	// PARTIAL_DIVERGENT_FILED makes TWO claims at once — enforcement is partial, AND the divergence is already
	// recorded somewhere. The second half is the one that lets a row REST: a filed divergence is somebody's
	// tracked debt, an unfiled one is this programme's. So a row on this arm naming no filing is the same defect
	// as an ENFORCED_DRIVEN row with no anchor — and unlike that one, it was unguarded until a records pass went
	// looking. Three rows assert a filing exists without naming it. All three were moved ONTO this arm by a V-0
	// refuter whose correction argued PARTIALITY and never mentioned a filing at all: the arm's two halves came
	// apart and only one of them was ever established.
	// ⚠ THEY ARE PINNED, NOT RECLASSIFIED. Moving them to DIVERGENT_UNFILED would assert that no filing exists —
	// a claim about a search nobody ran. The honest state is "not yet checked for a filing", which is what this
	// list says. It shrinks when someone looks, in either direction.
	//
	// ⚠⚠ AND THE VERY NEXT SLICE ADDED TWO MORE, WHICH RELOCATES THE DEFECT. When the list held three, all three
	// were V-0 refuter moves and this read as a one-off. The ASR slice added `limb:ASR-13:1` and `limb:ASR-17:3`
	// — BOTH MOVED ONTO THIS ARM BY REFUTERS, and both contradict the arm in their own text: ASR-13:1's `owed`
	// opens "A REG-F FINDING IS OWED IN TWO PARTS, NEITHER RECORDED ANYWHERE TODAY", and ASR-17:3's says "Nothing
	// owed against this limb" while its evidence argues both conjuncts hold by construction. Five of 33 rows now.
	// Lanes and refuters, independently prompted, both read `PARTIAL_DIVERGENT_FILED` as "partially enforced" and
	// drop the "and it is filed" half. That is not carelessness at either end — it is the ARM'S NAME carrying two
	// claims and only advertising one. The ladder needs the distinction split, which is a design act and is
	// recorded here rather than performed under a slice commit.
	it('PARTIAL_DIVERGENT_FILED rows name the filing they rest on, and the five that do not are counted', () => {
		const unnamed = verdicts
			.filter((v) => String(v.verdict) === 'PARTIAL')
			.filter((v) => String(v.filed_as ?? '') === '')
			.map((v) => String(v.limb_id));
		// ⚠ ELEVEN BECAME TWO, AND THE SEARCH SETTLED IT IN BOTH DIRECTIONS — which is what the list was pinned
		// FOR. Six were FILED all along and only the naming was missing (ASR-14:2 -> RPH-GOV-004, whose canonAnchor
		// is a byte-exact prefix of the limb; ASR-17:3 -> RPH-BAS-002, whose `guard.arrangement` IS the refuter's
		// own drive, so the refuter re-derived a filing that already existed; ASR-4:8, ASR-5:1, PER-9:5, AGG-1:2).
		// One is PARTLY filed (ASR-13:1). Three left the arm entirely: PER-11:1 to DIVERGENT_UNFILED, and both
		// AUT-1 rows back to the ENFORCED family, because their own `owed` fields open "NOT A DIVERGENCE" and the
		// search found nothing filed — so that arm was false on BOTH of its claims at once.
		// ⚠ THE TWO THAT REMAIN ARE A SHARPER STATE THAN THE LIST ORIGINALLY MEANT. It used to mean "not yet
		// checked for a filing". For these it now means: CHECKED, no filing exists (REG-F-042 quotes both limbs
		// verbatim but measures, fixes and closes only the recomposition half) — AND `DIVERGENT_UNFILED` is not
		// available either, because that arm asserts a LIVE violation and nobody has driven the promotion path
		// with a conditionally-satisfied subject. A DRIVE IS OWED BEFORE AN ARM CAN BE CHOSEN. Choosing either one
		// now would assert something nobody has measured.
		// ⚠ EMPTY, AND THE LAST TWO LEFT ON A DRIVE RATHER THAN A DECISION. STA-4:5 and DEC-6:3 were stuck between
		// arms because no filing covered the PROMOTION consequent and nobody had ever driven it. It has now been
		// driven: promotion IS gated, by PROMOTABLE_DISPOSITIONS at governance.ts:261, so DIVERGENT_UNFILED — which
		// asserts a live violation — would have been WRONG. Both rest on RPH-BAS-004, which records the mechanism;
		// what they still owe is the INSTANCE, and that is in `owed` rather than hidden by an empty field.
		expect(unnamed, 'an arm asserting a filing, on a row that names none').toEqual([]);
	});

	// ── ⚠ A REFUTER OVERTURNS A SCALAR; THE ROW IS A NARRATIVE ──────────────────────────────────────────────
	// The merge step replaces `verdict` and appends `refuter_correction`. EVERY OTHER FIELD — evidence, observed,
	// census, owed, filed_as — was authored by the LANE to support the arm the refuter just removed, and it stays
	// behind unmarked, still arguing the superseded case.
	// `limb:DEC-4:6` is the instance that forced this test, and it is the worst possible one: the arm now says the
	// engine ACCEPTS softening a MANDATORY security constraint to ADVISORY with no authority, while the row's own
	// `owed` field opens "FOUR THINGS, none of them a live hole in the prohibition" — written when the arm was
	// ENFORCED_BY_CONSTRUCTION. Its `observed` transcript likewise shows only the refusals the LANE provoked. A
	// reader who reads the row rather than the correction gets the opposite conclusion from the one the data holds.
	// ⚠ AND NO KEYWORD CHECK FINDS THIS. The obvious probe — does an admission transcript contain "ACCEPTED"? —
	// returns zero offenders here, because every transcript contains both words: the controls are in there too.
	// That probe is a control that cannot fail. The only thing that separates a live narrative from an orphaned
	// one is whether the arm MOVED, so that is what the row records.
	it('a row whose arm the refuter changed records the arm its narrative was written for', () => {
		// ⚠ THIS TEST ONCE ASSERTED "only an overturn moves an arm", AND THAT WAS WRONG — it was true when written
		// and falsified by the V-4c filing search. An arm moves for TWO reasons, and they are different kinds:
		// a REFUTER overturns the verdict on evidence the lane had, or a LATER PASS establishes a fact the refuter
		// did not have. `limb:PER-12:1` and `limb:REL-1:6` were both HELD by their refuters — correctly, on what
		// was visible — and then moved off DIVERGENT_UNFILED when an EM-7 re-search found them already filed in
		// `docs/_working/`, a corpus the original searches never opened. Requiring OVERTURNED would have forced a
		// false refutation label onto a row whose refuter was right.
		// So the invariant is the one that actually matters: a moved arm must carry a RECORDED REASON.
		const changed = verdicts.filter((v) => v.superseded_verdict !== undefined);
		for (const v of changed) {
			const overturned = String(v.refutation) === 'OVERTURNED';
			const explained = String(v.merge_note ?? '').length > 40 || String(v.filed_as ?? '').length > 40;
			expect(
				overturned || explained,
				`${String(v.limb_id)}: an arm moved with neither an overturn nor a recorded reason`
			).toBe(true);
			expect(String(v.superseded_verdict), `${String(v.limb_id)}`).not.toBe(String(v.verdict));
			expect(
				(ARMS as readonly string[]).includes(String(v.superseded_verdict)),
				`${String(v.limb_id)}: the superseded arm must itself be one of the nine`
			).toBe(true);
		}
		// 80 -> 81: `limb:REL-2:3` joins the population, and it joins for the best possible reason — its own
		// recorded `arm_doubt` argued the verdict was wrong, an adjudication agreed, and a refuter upheld
		// that with corrections. **A row entering this set on a SETTLED doubt is the instrument working**,
		// not a regression: the narrative it outlived is now MARKED as outlived instead of silently standing.
		// 81 -> 84: the three V-13 arm moves each set `superseded_verdict`, which is what this counts. The
		// narrative each row was written for is now marked as outlived rather than silently standing.
		// ⚠ 84 -> 85: `limb:ASR-11:3`, AND IT IS THE FIRST ROW TO ENTER THIS SET BECAUSE THE CODE CAUGHT UP
		// WITH THE CANON RATHER THAN THE OTHER WAY ROUND. Every prior entrant was a re-reading of evidence the
		// lane already had. This one's lane was RIGHT in August — no field held raw model output — and two
		// sponsor rulings (REG-D-055, REG-D-056) built the field. So `refutation` stays HELD and the reason
		// lives in `merge_note`, which is exactly the branch the gate above was widened to allow: an arm moves
		// when a refuter overturns it OR when a later pass establishes a fact the refuter did not have.
		// ⭑ AND THE ROW'S OWN NARRATIVE WAS RE-AUTHORED RATHER THAN STAMPED — `owed`, `missing_shape` and
		// `owed_for_verdict` all move to the new arm with the superseded text kept beneath a rule, so the
		// unreconciled-owed debt below stays at 46 instead of rising to 47.
		// ⭐⭐ ~~85~~ -> 86 (2026-12-05, package L17b8b): `limb:STA-6:4`, and for ASR-11:3's reason: the code caught up with
		// canon. Package L17b8a's census drove its admission; D103's limb now refuses it, so `superseded_verdict` names
		// UNENFORCED_OBSERVED_ADMISSION, `refutation` stays UNREFUTED, and the reason is in `merge_note`. Its `evidence`,
		// `observed`, `sibling_control` and `owed` are re-authored for the new arm, the superseded text kept, struck, beneath a
		// rule, and `owed_for_verdict` moves with them, so the unreconciled-owed debt below stays at 46.
		expect(changed.length, 'rows whose lane-authored narrative outlived the arm it argued').toBe(86);
	});

	// ── ⚠ GATE THE PROVENANCE, BECAUSE THE PROSE CANNOT BE GATED ───────────────────────────────────────────
	// `superseded_verdict` makes staleness VISIBLE. It does not make it RECONCILED — and `owed` is the field a
	// filing pass actually drafts from. A survey of all 55 DIVERGENT_UNFILED rows found FOURTEEN whose `owed`
	// describes a remedy for an arm the row no longer holds. A regex over denial-phrasings found seven of them.
	//
	// ⚠ AND NO CONTENT CHECK CAN FIND THE REST — that was established, not assumed. The decisive pair:
	// `limb:REL-1:11`'s owed says the divergence "is filed once, there" (DEFECTIVE — it is not) against
	// `limb:LYR-2:1`'s "THAT FILING IS ALREADY OWED BY limb:PER-6:3" (CORRECT). Identical shape, one word apart,
	// opposite verdicts — and the polarity is decidable only by reading a DIFFERENT ROW. Any denial-scan must
	// also swallow "nothing anywhere records it", which is the arm's own assertion in five CORRECT rows. Four of
	// the fourteen are grammatically indistinguishable from a correct `owed`; `REL-1:12`'s names a REG-F entry,
	// the canon document, the invariant, the limb, the conjunct and two file:line sites, and is defective only
	// because the site it names is not the site the refuter drove.
	//
	// So this gate never reads the prose. It records the arm each `owed` was authored FOR and asks whether anyone
	// re-authored the field after the arm moved. That is complete BY CONSTRUCTION rather than by pattern.
	it('every row records the arm its `owed` was authored for', () => {
		const missing = verdicts.filter((v) => !v.owed_for_verdict).map((v) => String(v.limb_id));
		expect(missing, 'fail closed: a row with no provenance is unreconciled, not exempt').toEqual([]);
		const bad = verdicts
			.filter((v) => !(ARMS as readonly string[]).includes(String(v.owed_for_verdict)))
			.map((v) => String(v.limb_id));
		expect(bad).toEqual([]);
	});

	// ⚠ THIS NUMBER IS A DEBT AND IT MUST REACH ZERO, alongside `DIVERGENT_UNFILED`. It is pinned rather than
	// asserted-away because 66 rows genuinely have not been re-read since their arm moved, and a gate that
	// demanded zero today would be satisfied by stamping the field rather than by doing the work — the exact
	// failure REG-F-043 records. It can only move DOWN without this reddening.
	it('the unreconciled-owed debt is counted, not hidden', () => {
		const stale = verdicts.filter((v) => String(v.owed_for_verdict) !== String(v.verdict));
		// ⚠ 37 -> 42, AND THE FIVE ARE MINE. The NO_SUBJECT arm split moved five rows, and every one of them had
		// a RECONCILED `owed` before it. The gate written for exactly this defect caught it in the same commit
		// that performed the split — which is the fourth time this session an arm move has orphaned a field.
		//
		// ⚠ AND THEY ARE NOT REPAIRED BY STAMPING, DELIBERATELY. `owed_for_verdict` records THE ARM AN `owed`
		// WAS AUTHORED FOR. Those five were authored for `UNENFORCED_NO_SHAPE`; writing the new arm into the
		// field would make it FALSE — it is a provenance fact, not a status. The honest state is that a split
		// orphans prose, the count says how much, and re-authoring needs the row, not a script.
		// These five are distinguishable from the other 37: single cause, single date, and every one of them
		// carries `arm_split_from`.
		// 42 -> 43: `limb:REL-2:3`'s arm moved on an adjudicated doubt, orphaning its `owed` exactly as the
		// NO_SUBJECT split orphaned five. Same rule, same refusal to stamp: the field records the arm an
		// `owed` was AUTHORED FOR, and rewriting it would make a provenance fact false.
		// ⚠ 43 -> 46, AND THE RISE IS THE INSTRUMENT WORKING. Moving three rows off `UNENFORCED_DEAD_PREDICATE`
		// orphaned three more `owed` fields — for the fifth time on this programme an arm move has orphaned
		// prose. The debt is COUNTED UP rather than stamped down; each of the three carries a re-authored
		// `owed` below, so the reconciled figure rises with it.
		// ⚠ The V-12 adjudication predicted 45. It is 46: three rows entering a set of 43 is 46, and the
		// predicted figure was carried rather than derived. Derived here from the file.
		expect(stale.length, 'rows whose `owed` was written for an arm they no longer hold').toBe(46);
		expect(
			stale.filter((v) => String(v.arm_split_from ?? '') === 'UNENFORCED_NO_SHAPE').length,
			'the subset the NO_SUBJECT split orphaned, in this commit'
		).toBe(5);
		// ⚠ THE SUBSET THAT BLOCKS THE CLOSE IS ZERO, AND THE FILTER THAT FINDS IT WAS WRONG FOR SIX COMMITS.
		// It read `verdict === 'DIVERGENT'`, which meant "every row that can owe a filing" before the ladder
		// split — filing was a suffix on two arms and unsayable everywhere else. After the split, `filing` is the
		// axis that says who owes a filing, and `DIVERGENT` names 49 of 229. Six NEAR_MISS rows sat in the gap:
		// stale, still owing a filing, and invisible to the assertion built to catch exactly that. They were
		// re-authored from a blind adjudication (2026-08-23) and the debt fell 43 -> 37.
		// The 37 that remain are all FILED or NOT_APPLICABLE: a stale `owed` there misleads a reader but cannot
		// misdirect a filing, because there is no filing left to misdirect.
		expect(
			stale.filter((v) => OWES_A_FILING.has(String(v.filing))).length,
			'the subset that blocks the close: these rows owe a filing and describe the wrong one'
		).toBe(0);
	});

	// ── ⚠ THE DEBT IS DISCHARGED BY RE-AUTHORING, NOT BY STAMPING ─────────────────────────────────────────
	// The count above is a PROVENANCE FACT and must not move: `owed_for_verdict` records the arm an `owed` was
	// AUTHORED FOR, so the 43 stays 43 forever. What was owed was never "make the number smaller" — it was
	// "read the row and say what the CURRENT arm owes". That answer goes in a SECOND field, leaving the
	// original prose and its provenance intact, which is the pattern `destination_arm_evidence_owed` already
	// established when it kept its `ORIGINAL:` record after being discharged.
	//
	// ⚠ AND ONE ROW IS HELD RATHER THAN RECONCILED, WHICH IS THE HONEST STATE AND NOT AN EXEMPTION.
	// `limb:REL-3:3` holds `UNENFORCED_DEAD_PREDICATE` against its own recorded data — `classifyValidatorResult`
	// IS called, at `packages/rph-assurance/src/floor.ts:316`, while that arm's only definition anywhere
	// (DESIGN:101) is *"a kernel predicate implements the limb and nothing calls it"*. It is expected to move.
	// Authoring its `owed` now would author it TWICE FOR TWO ARMS IN ONE WEEK — manufacturing precisely the
	// orphaning this whole field exists to record. The hold is named here so it cannot become a silent skip.
	it('every stale `owed` is re-authored for the arm the row now holds, or is HELD with its reason', () => {
		const stale = verdicts.filter((v) => String(v.owed_for_verdict) !== String(v.verdict));

		const unreconciled = stale
			.filter((v) => !v.owed_reconciled && !v.owed_reconciled_held)
			.map((v) => String(v.limb_id));
		expect(unreconciled, 'a stale `owed` that nobody re-read is the debt, not the count').toEqual([]);

		// The re-authored text must be authored FOR THE ARM THE ROW HOLDS. Without this the new field could
		// itself go stale on the next arm move and nothing would say so — the defect one level up.
		const wrongArm = stale
			.filter((v) => v.owed_reconciled)
			.filter((v) => String(v.owed_reconciled_for_verdict) !== String(v.verdict))
			.map((v) => String(v.limb_id));
		expect(wrongArm, 'the re-authored `owed` records the arm it was written for, and it must be current')
			.toEqual([]);

		// ⚠ THE ANTI-STAMP ASSERTION. This gate's whole premise is that re-authoring needs the row rather than
		// a script. Copying `owed` into `owed_reconciled` would satisfy every check above while doing none of
		// the work, and it is the cheapest possible way to fake this discharge.
		const stamped = stale
			.filter((v) => v.owed_reconciled)
			.filter((v) => String(v.owed_reconciled).trim() === String(v.owed ?? '').trim())
			.map((v) => String(v.limb_id));
		expect(stamped, 'a re-authored `owed` that is byte-identical to the orphaned one was not re-authored')
			.toEqual([]);

		const thin = stale
			.filter((v) => v.owed_reconciled)
			.filter((v) => String(v.owed_reconciled).length < 120)
			.map((v) => String(v.limb_id));
		expect(thin, 'a one-line re-authoring is a stamp with extra words').toEqual([]);

		// Every disposition is one of the three the reconciliation admits, and each was adversarially checked.
		const DISPOSITIONS = new Set(['STILL_CORRECT', 'SUPERSEDED', 'DISCHARGED']);
		const badDisposition = stale
			.filter((v) => v.owed_reconciled)
			.filter((v) => !DISPOSITIONS.has(String(v.owed_reconciled_disposition)))
			.map((v) => String(v.limb_id));
		expect(badDisposition).toEqual([]);

		// The hold is a NAMED SET of one. A second row appearing here is a new decision, not a detail.
		const held = stale.filter((v) => v.owed_reconciled_held).map((v) => String(v.limb_id));
		expect(held, 'the rows held back from re-authoring, and why each is held').toEqual(['limb:REL-3:3']);
		expect(
			String(stale.find((v) => String(v.limb_id) === 'limb:REL-3:3')?.owed_reconciled_held ?? ''),
			'a hold must state the arm move it is waiting on, or it is indistinguishable from a skip'
		).toContain('floor.ts:316');

		expect(stale.filter((v) => v.owed_reconciled).length, 're-authored').toBe(45);
	});

	// The one part of the class that IS mechanically decidable, and it is decidable from the LADDER rather than
	// from wording: an `owed` written to accompany an ENFORCED_* verdict cannot state the filing owed by a live
	// divergence, because the two arms are mutually exclusive. Named individually so the list shrinks visibly.
	it('a live divergence whose owed was written for an ENFORCED arm is named', () => {
		const ENFORCED = new Set([
			'ENFORCED_BY_CONSTRUCTION',
			'ENFORCED_DRIVEN',
			'ENFORCED_MULTI_SITE',
			'ENFORCED_AT_SURFACE_ONLY',
			'ENFORCED_AT_PRESENTATION'
		]);
		// ⚠ RE-KEYED 2026-08-23 FROM `verdict === 'DIVERGENT'` TO THE FILING AXIS, and the re-keying is the
		// finding. As written this assertion reported 0 while SIX rows satisfied it in substance — `PER-3:2`,
		// `OBJ-3:2`, `DEC-4:2`, `DEC-4:6`, `ASR-19:3`, `ASR-9:5`, every one authored for an ENFORCED_* arm and
		// every one now holding an UNENFORCED_* arm. This is the SECOND predicate that picks that set out; the
		// first is the stale-owed filter above, keyed on different fields entirely, and they agree exactly.
		const bad = verdicts
			.filter((v) => OWES_A_FILING.has(String(v.filing)))
			.filter((v) => ENFORCED.has(String(v.owed_for_verdict)))
			.map((v) => String(v.limb_id));
		// Empty as of V-4b for the DIVERGENT population, and three of the four left by being RE-ARMED rather than
		// re-worded: ASR-10:5 was never a divergence (a CLOSED, test-pinned adjudication), while ASR-8:5 and
		// STA-2:3 were already filed. Empty for the GENERAL population as of the V-6 re-authoring.
		expect(bad.sort()).toEqual([]);
	});

	// ── ⚠ A FIELD THAT ASSERTED THE OPPOSITE OF ITS OWN ARM ─────────────────────────────────────────────────
	// DIVERGENT_UNFILED means NOTHING RECORDS THIS. Seven rows on that arm carried `filed_as` anyway — and the
	// content was good every time: each named a filing that EXISTS and does NOT cover this limb. That near miss is
	// worth more than silence, because the next reader who greps the register WILL find that filing, and without
	// this note they will close the row on it. The content stays; the name stops contradicting the arm.
	// ⚠ THIS TEST'S PREMISE WAS FALSIFIED BY THE PROGRAMME'S OWN PROGRESS, for the second time in this file.
	// It once read: a DIVERGENT_UNFILED row may carry NO `filed_as`, because the arm asserts nothing records the
	// divergence and the field would assert the opposite. That was right for eleven commits, and the filing pass
	// made it wrong — these rows now carry a REAL filing, in an entry written for them.
	// The INTENT survives and is what the assertion now checks: a NEAR MISS must not masquerade as a filing.
	// So `filed_as` is admissible here only when `filed_entry` names the register ordinal that carries this limb;
	// an adjacent filing that does not cover it still belongs in `near_miss_filing` and nowhere else.
	it('a DIVERGENT_UNFILED row cites a filing only when one was actually written for it', () => {
		const bad = verdicts
			.filter((v) => String(v.verdict) === 'DIVERGENT')
			.filter((v) => v.filed_as !== undefined && !v.filed_entry)
			.map((v) => String(v.limb_id));
		expect(bad, 'a near miss dressed as a filing — the field asserts what the arm denies').toEqual([]);
		expect(
			verdicts.filter((v) => v.near_miss_filing !== undefined).length,
			'filings that exist and do NOT cover their limb'
		).toBe(44);
	});

	// ── ⚠ THE ARM NOW CARRIES ITS OWN REMEDY, RE-SEARCHED UNDER EM-7 ───────────────────────────────────────
	// Every remaining live divergence has a DRAFTED FILING STATEMENT — what canon requires, what the code does
	// with a file:line, the driven arrangement, and the remedy — written so it can be pasted into REG-005 with an
	// ordinal on the front. The arm can only reach zero by those statements becoming entries, and a row that
	// loses its statement has lost the work, not just a field.
	//
	// ⚠ AND EVERY ONE OF THESE ABSENCES WAS RE-ESTABLISHED UNDER EM-7 (DESIGN §14) rather than inherited. The
	// original searches used a tool that reports `[Omitted long matching line]` on the longest register entries —
	// which are the most thoroughly reasoned ones. Re-searching by SITE as well as by id, with Bash grep and
	// `sed -n` on every long hit, moved THREE more rows off this arm: they had been filed all along. Two of the
	// three were in `docs/_working/`, the corpus an earlier search skipped entirely — which is now the source of
	// three of this programme's six already-filed discoveries.
	// ── ⚠ THE FILING IS RECONCILED AGAINST THE REGISTER, NOT TRUSTED TO MATCH IT ───────────────────────────
	// Each entry names the limb ids it closes, and each row names the entry it landed in, so the two artifacts
	// can be checked against each other by a reader who trusts neither. 41 rows filed as FINDINGS; 8 as
	// QUESTIONS, because their remedy is an adjudication and writing a guard for the reading the engine already
	// implements would ratify the narrower one by accident.
	//
	// ⚠ AND 45 OF THE 49 ROWS RECORD WHAT A TRUNCATION HAD HIDDEN FROM THEIR FIRST DRAFT. The entries were
	// written twice: once from a census whose evidence was silently cut at character caps, and once from the
	// restored text. 32 of 36 entries required amendment. The severed tails held second admissions at the same
	// site, halves of two-part remedies, an explicit "CITE, DO NOT RE-FILE" instruction, a ratified row carrying
	// the limb's own consequent, and — in one case — a correction that REVERSED a claim the draft made. That is
	// kept per row rather than summarised, because it is the measurement of what the cut cost.
	it('every filed divergence names its register entry, and every entry is accounted for', () => {
		const rows = verdicts.filter((v) => String(v.verdict) === 'DIVERGENT');
		const entries = new Set(rows.map((v) => String(v.filed_entry)));
		expect(entries.size, 'register entries carrying the W-3b filing').toBe(36);
		const findings = rows.filter((v) => String(v.filed_entry_kind) === 'FINDING').length;
		const questions = rows.filter((v) => String(v.filed_entry_kind) === 'QUESTION').length;
		expect({ findings, questions }).toEqual({ findings: 41, questions: 8 });
		const bad = rows
			.filter((v) => !/^REG-[FQ]-\d{3}$/.test(String(v.filed_entry)))
			.map((v) => String(v.limb_id));
		expect(bad, 'a filing that does not name a register ordinal').toEqual([]);
		expect(
			rows.filter((v) => v.filing_cut_hid).length,
			'rows whose entry was amended once the severed evidence was restored'
		).toBe(45);
	});

	it('every live divergence carries a drafted filing statement and its EM-7 search', () => {
		const rows = verdicts.filter((v) => String(v.verdict) === 'DIVERGENT');
		const noStatement = rows.filter((v) => String(v.filing_statement ?? '').length < 80).map((v) => String(v.limb_id));
		expect(noStatement, 'an unfiled divergence with no drafted remedy is a debt with no plan').toEqual([]);
		const noSearch = rows.filter((v) => String(v.em7_search ?? '').length < 40).map((v) => String(v.limb_id));
		expect(noSearch, 'the absence must be established by a recorded search, not asserted').toEqual([]);
	});

	// ── ⚠ THE FILING PARTITION, AND WHY ITS COUNT WAS SETTLED TWICE ────────────────────────────────────────
	// The 49 live divergences must become filed register findings, and filing 49 entries would be a defect if
	// they are fewer defects seen from more angles. Three GLOBAL readers clustered them under three lenses —
	// by MECHANISM (what is broken in the code), by REMEDY (what one commit closes), by SITE (what function it
	// lives at) — returning 28, 36 and 35. A synthesis reconciled them into 36.
	//
	// ⚠ AND THE FIRST SYNTHESIS RAN ON A TRUNCATED INPUT THAT I CAUSED. The three lens outputs were embedded
	// inline and capped at 60,000 characters; they total 141,583. Mechanism arrived whole, remedy was cut
	// mid-cluster, and THE SITE LENS NEVER ARRIVED — while the brief told that agent it was reconciling three.
	// It NOTICED, refused to "average two lenses and call it three", and rebuilt a substitute site signal from
	// file:line references in the rows themselves. Re-run against the full input from disk, the count came back
	// 36 again — but a DIFFERENT PARTITION: 27 clusters identical, six groupings changed, four ratification
	// flags flipped.
	//
	// ⚠⚠ THE PART WORTH KEEPING IS WHY THE SUBSTITUTE MISLED. Its three dissolved clusters were all labelled
	// ALL_THREE_AGREE — and all three are cases where the DERIVED site map co-located rows the REAL site lens
	// separates. A signal reconstructed from the evidence you already have CANNOT DISSENT FROM IT: it agrees by
	// construction, and it agrees in the same vocabulary, so it reads as corroboration. The disclosure was
	// honest and the instrument was still systematically optimistic.
	it('every live divergence belongs to exactly one filing cluster', () => {
		const rows = verdicts.filter((v) => String(v.verdict) === 'DIVERGENT');
		const unclustered = rows.filter((v) => !v.cluster_id).map((v) => String(v.limb_id));
		expect(unclustered, 'a divergence with no cluster would be filed alone or not at all').toEqual([]);
		const ids = new Set(rows.map((v) => String(v.cluster_id)));
		expect(ids.size, 'distinct filing clusters, settled against the COMPLETE three-lens input').toBe(36);
		// Cluster sizes must reconcile with membership — a row claiming a size its cluster does not have is a
		// partition that was edited in one place and not the other.
		const bySize: Record<string, number> = {};
		for (const v of rows) bySize[String(v.cluster_id)] = (bySize[String(v.cluster_id)] ?? 0) + 1;
		const wrong = rows
			.filter((v) => bySize[String(v.cluster_id)] !== Number(v.cluster_size))
			.map((v) => String(v.limb_id));
		expect(wrong, 'declared cluster size disagrees with actual membership').toEqual([]);
	});

	// The confidence split is pinned because it is the honest shape of the disagreement, and because the FIRST
	// synthesis used these same three words for a weaker instrument. 14 clusters had all three lenses produce
	// the exact set; 14 had two and a resolved dissent; 8 are CONTESTED — no two lenses agreed, or a dissent
	// carrying DRIVEN evidence was overridden. Eight rows sit in five RATIFICATION-FIRST clusters, where the
	// remedy is a canon question and writing code would ratify the narrower reading by accident.
	it('the filing clusters declare how much the lenses actually agreed', () => {
		const rows = verdicts.filter((v) => String(v.verdict) === 'DIVERGENT');
		const seen = new Map<string, string>();
		for (const v of rows) seen.set(String(v.cluster_id), String(v.cluster_confidence));
		const dist: Record<string, number> = {};
		for (const c of seen.values()) dist[c] = (dist[c] ?? 0) + 1;
		expect(dist).toEqual({ ALL_THREE_AGREE: 14, TWO_OF_THREE: 14, CONTESTED: 8 });
		expect(
			rows.filter((v) => v.cluster_ratification_first === true).length,
			'rows whose remedy is an adjudication, not code'
		).toBe(8);
	});

	// ── ⚠ NO EVIDENCE FIELD MAY BE A SLICE ─────────────────────────────────────────────────────────────────
	// Half this census was severed and nobody noticed for eleven commits. Every merge script written for this
	// programme passed agent output through a character cap — `[:3000]`, `[:2400]`, `[:1600]` — and committed
	// the result. The measurement when it was finally taken: 296 field values ending on a round number, 211 of
	// them mid-token, across 151 of 307 rows. `refuter_correction` — the field recording WHY a verdict was
	// overturned — was cut at exactly 2400 on 129 rows. `filing_statement`, the field V-4 drafts register
	// entries from, was cut at exactly 3000 on all 49. 679,997 characters were recovered from the journals,
	// where the agents' output had been intact all along: the loss happened on the way IN.
	//
	// ⚠ IT WAS FOUND BY THE AGENTS READING IT, NOT BY ANY GATE. Twenty-four of thirty-six drafters reported it
	// unprompted, several naming exactly what the cut removed — one row's `filing_statement` ended
	// "REMEDY: (i) …" with items (ii) onward severed; another was cut inside its own CONTROL transcript with the
	// verdict gone, so a reader could not tell what the control showed.
	//
	// THE SIGNATURE IS MECHANICAL AND THAT IS THE WHOLE POINT: a slice ends at a length several rows SHARE, and
	// it ends mid-token. A sentence ends on punctuation, and its length is its own. Both conditions together,
	// because either alone has false positives — three rows here legitimately share a length and all three end
	// on a full stop.
	it('no evidence field is a slice — shared exact length AND a mid-token ending', () => {
		const FIELDS = [
			'filing_statement', 'em7_search', 'observed', 'owed', 'evidence', 'census',
			'refuter_correction', 'owed_verified', 'owed_registry_search', 'filed_as', 'near_miss_filing'
		];
		const offenders: string[] = [];
		for (const f of FIELDS) {
			const byLen = new Map<number, string[]>();
			for (const v of verdicts) {
				const s = String(v[f] ?? '');
				if (s.length < 300) continue;
				byLen.set(s.length, [...(byLen.get(s.length) ?? []), String(v.limb_id)]);
			}
			for (const [len, ids] of byLen) {
				if (ids.length < 3) continue;
				const midToken = verdicts
					.filter((v) => ids.includes(String(v.limb_id)) && String(v[f] ?? '').length === len)
					.filter((v) => /[A-Za-z0-9]$/.test(String(v[f] ?? '')));
				if (midToken.length >= 3) offenders.push(`${f}@${len}: ${midToken.length} rows`);
			}
		}
		expect(offenders, 'a truncated evidence field is evidence that has been silently edited').toEqual([]);
	});

	// ── THE FILING AXIS ─────────────────────────────────────────────────────────────────────────────────────
	it('every row declares a filing status from the closed vocabulary', () => {
		const bad = verdicts
			.filter((v) => !(FILINGS as readonly string[]).includes(String(v.filing)))
			.map((v) => `${String(v.limb_id)} (${String(v.filing)})`);
		expect(bad, 'fail closed: a row with no filing status is unclassified, not exempt').toEqual([]);
	});

	// ⚠ `NOT_APPLICABLE` MEANS "NOTHING DIVERGENT TO FILE", so it is reachable ONLY from an ENFORCED arm. A
	// PARTIAL, DIVERGENT or UNENFORCED row has something to record BY DEFINITION; letting it claim
	// NOT_APPLICABLE would rebuild the exact hiding place the migration just removed.
	// ⚠ AND THE TWO EXCEPTIONS ARE THE SAME DEFECT AS §10, ONE ARM OVER. `UNENFORCED_NO_SHAPE` is doing double
	// duty and the V-5 pass said so in its own words: on most rows it means "canon requires X and the model has
	// no field for it" — a divergence, which owes a filing. On `limb:PER-11:2` and `limb:PER-12:2` it means "the
	// clause has no subject matter for a guard AT ALL" — a sentence stating a fact about the world rather than
	// forbidding an arrangement. Those two readings of one arm are what made this look like a 48-row divergence
	// population when two of the rows are not divergences.
	// They are PINNED BY NAME with a stated reason rather than waved through, and the arm needs splitting the
	// way PARTIAL_DIVERGENT_FILED did — recorded in DESIGN §16 rather than performed here, because re-cutting a
	// second arm one commit after the first would re-open rows nobody has re-read.
	// ⚠ THE HAND-NAMED EXCEPTION IS RETIRED, AND THAT IS THE POINT OF THE ARM SPLIT.
	// This assertion used to read "…or the two named non-divergent clauses", with `limb:PER-11:2` and
	// `limb:PER-12:2` listed by id — because the ladder had no way to say what those two rows ARE. It has
	// one now: a clause with no enforceable subject has nothing to record BY CONSTRUCTION, so
	// `UNENFORCED_NO_SUBJECT` is a legitimate source of NOT_APPLICABLE and no id needs naming.
	// **A hand-listed exception set is a vocabulary gap wearing an allowlist.** Both ids are still in the
	// population; they are now covered by a rule instead of by their names.
	it('NOT_APPLICABLE is reachable only from an ENFORCED arm or from UNENFORCED_NO_SUBJECT', () => {
		const bad = verdicts
			.filter((v) => String(v.filing) === 'NOT_APPLICABLE')
			.filter((v) => !String(v.verdict).startsWith('ENFORCED'))
			.filter((v) => String(v.verdict) !== 'UNENFORCED_NO_SUBJECT')
			.map((v) => `${String(v.limb_id)} (${String(v.verdict)})`);
		expect(bad, 'a divergence cannot have nothing to file').toEqual([]);
		// The rule still owes a reason per row — a NO_SUBJECT row filing nothing must say what the clause
		// does instead, or the arm becomes the new hiding place the allowlist used to be.
		for (const v of verdicts.filter((x) => String(x.filing) === 'NOT_APPLICABLE'
			&& String(x.verdict) === 'UNENFORCED_NO_SUBJECT')) {
			expect(
				String(v.filing_note ?? '').length,
				`${String(v.limb_id)} must state why nothing is owed`
			).toBeGreaterThan(60);
		}
	});

	// ── ⚠ THE ARM SPLIT THAT WAS DEFERRED TWICE, AND THE HAND-PICKED PAIR THAT WAS WRONG ──────────────────
	// DESIGN §16.2 found `UNENFORCED_NO_SHAPE` carrying two claims at V-5 and deferred the split twice, for a
	// stated reason: re-cutting an arm re-opens rows nobody has re-read. V-6 and V-7 filed every row on the
	// arm that owed a filing, so the condition lapsed.
	//
	// ⚠ AND THE POPULATION WAS DERIVED, NOT INHERITED. §16.2 pinned TWO rows by name. Two lenses —
	// differently batched (no row pair appears together in both) and asked OPPOSITE constructive questions,
	// with `filing`, `filed_entry`, `owed` and `filing_note` STRIPPED so neither could read the answer off
	// the row — classified all 26. **They agreed on 25 of 26; the one disagreement went to a tiebreaker.**
	// **SAID 2, IS 5**: the pinned pair confirmed, plus `ASR-1:6`, `PER-9:7`, `PER-9:10`.
	//
	// ⚠⚠ AND MY OWN BRIEF CONFLATED TWO THINGS THE AGENTS KEPT APART. It defined NO_SUBJECT as "nothing is
	// owed". That is wrong, and `limb:ASR-1:6` is the counterexample: no guard is constructible for it AND a
	// canon-coherence filing is genuinely owed — it holds **REG-Q-060**. Three of the five moved rows are
	// FILED. **The split is a claim about ENFORCEABILITY, not about debt**, and every moved row carries a
	// field saying so, because the conflation was in the instructions and would otherwise propagate.
	it('every UNENFORCED_NO_SUBJECT row records how it was derived and what its clause does instead', () => {
		const ns = verdicts.filter((v) => String(v.verdict) === 'UNENFORCED_NO_SUBJECT');
		expect(ns.map((v) => String(v.limb_id)).sort()).toEqual([
			'limb:ASR-1:6', 'limb:PER-11:2', 'limb:PER-12:2', 'limb:PER-9:10', 'limb:PER-9:7'
		]);
		for (const v of ns) {
			expect(String(v.arm_split_from), `${String(v.limb_id)} must name the arm it left`)
				.toBe('UNENFORCED_NO_SHAPE');
			// The derivation, not just its outcome — both lens verdicts and their reasoning, so a later reader
			// can re-run the disagreement rather than inherit the answer.
			const d = String(v.subject_class_derivation ?? '');
			expect(d.length, `${String(v.limb_id)} must carry its derivation`).toBeGreaterThan(400);
			expect(d, `${String(v.limb_id)} must record BOTH lenses`).toContain('LENS A');
			expect(d).toContain('LENS B');
			// A clause with no subject has to say what it IS doing, or "no subject" is just a refusal to look.
			expect(
				String(v.what_the_clause_does ?? '').length,
				`${String(v.limb_id)} must say what the clause asserts instead`
			).toBeGreaterThan(80);
			expect(String(v.no_subject_does_not_mean_nothing_owed ?? '').length).toBeGreaterThan(100);
		}
		// ⚠ THE INSTANCE THAT KEEPS THE DISTINCTION HONEST. If this ever stops being FILED, the arm has quietly
		// become "nothing owed" again and the comment above becomes a story.
		const asr = verdicts.find((v) => String(v.limb_id) === 'limb:ASR-1:6');
		expect(String(asr?.filing), 'no guard constructible AND a filing owed').toBe('FILED');
		expect(String(asr?.filed_entry)).toBe('REG-Q-060');
		expect(
			ns.filter((v) => String(v.filing) === 'FILED').length,
			'NO_SUBJECT rows that nonetheless carry a filing'
		).toBe(3);
	});

	it('the filing axis is pinned, and the debt it exposed is counted', () => {
		const dist: Record<string, number> = {};
		for (const v of verdicts) dist[String(v.filing)] = (dist[String(v.filing)] ?? 0) + 1;
		// ⚠ 186/73 ON THE FIRST RUN, AND THIS GATE CORRECTED IT TO 183/76 BEFORE THE MIGRATION LANDED. Three
		// PER-1 rows carried `filed_as: "n/a — no divergence to file for this limb."` — the row DENYING that
		// anything is owed — and my migration read the field's mere PRESENCE as FILED. Presence of a field is not
		// its assertion. The three are NOT_APPLICABLE, which is what their own text says, and the misleading
		// field was retired rather than reworded so nothing later reads "n/a" as a citation.
		// ⚠ `NOT_ESTABLISHED` IS ZERO — the 48 rows the migration exposed have been searched under EM-7, and the
		// result is the reason the value existed. SEVEN were already FILED (14.6%, against measured base rates of
		// 13.6% and 5.8% on the two earlier populations). TWENTY-ONE are NEAR_MISS: a filing exists and does not
		// cover the limb, which is the note that stops the next reader closing the row on it. EIGHTEEN are
		// genuinely UNFILED and each owes a register entry. Two are not divergences at all.
		// Had these been defaulted to UNFILED at migration time, 30 of the 48 would have been wrong.
		// ⚠ BOTH DEBT ARMS ARE NOW ZERO. The 18 UNFILED became REG-F-234..245 / REG-Q-058..062, and the 21
		// NEAR_MISS became REG-F-246..262 / REG-Q-063..069 — 24 entries over 21 limbs, because three limbs
		// have halves with different FATES and are closed by a FINDING and a QUESTION together. 190 -> 229.
		// Only two values survive: a limb is either recorded, or there was never anything to record.
		// ⭐ 229 -> 231 (2026-12-04, package L17b8a): canon's two new pieces, each FILED when it was listed —
		// `limb:STA-6:4` against `REG-F-711` and `REG-D-208`, `limb:STA-7:4` against `REG-F-695` and `REG-D-208`.
		expect(dist).toEqual({ FILED: 231, NOT_APPLICABLE: 78 });

		// ⚠ THIS IS THE MIGRATION'S WHOLE RETURN, AND IT IS A NUMBER THE OLD LADDER COULD NOT PRODUCE. The
		// retired `DIVERGENT_UNFILED` arm read ZERO outstanding filings on the day of the split, because all 49
		// of its rows had just been filed. These 48 were sitting on UNENFORCED arms the entire time — 25 observed
		// admissions, 21 with no shape at all, 2 dead predicates — each one a limb where canon says something the
		// code does not do, and where nobody has ever checked whether that is recorded.
		expect(verdicts.filter((v) => String(v.filing) === 'NOT_ESTABLISHED').length, 'nothing unsearched').toBe(0);

		// UNFILED means SEARCHED, and nothing covers it. Its 18 rows — 11 observed admissions and 7 limbs with
		// no shape at all — are filed, and the arm is empty. It may not refill without this reddening.
		expect(verdicts.filter((v) => String(v.filing) === 'UNFILED').length, 'each owed an entry').toBe(0);
	});

	// ── ⚠ AN ARM MUST BE ABLE TO STATE ITS OWN CONTENT, AND FIVE ROWS CANNOT ───────────────────────────────
	// `UNENFORCED_NO_SHAPE` asserts that canon requires something the model has no field for. The row's
	// `missing_shape` is where it says WHICH — and it is the arm's whole content: without it the verdict is a
	// word, not a measurement.
	//
	// ⚠ THE POPULATION SPLITS PERFECTLY ON REFUTATION, WHICH IS WHAT MAKES IT A MECHANISM RATHER THAN A GAP.
	// All 14 rows a refuter LEFT on this arm carry `missing_shape`. **Zero exceptions.** Five of the 12 a
	// refuter MOVED onto it do not — LYR-3:1, AUT-2:1, LYR-1:1, ASR-19:3, ASR-9:5, each superseding an
	// ENFORCED_* or PARTIAL verdict. The field is authored by the LANE, for the arm the LANE assigned; when a
	// refuter changes the arm, the field the NEW arm requires was never written and nothing notices.
	//
	// This is the third field in this census to show that shape — `owed` (§11, and the six NEAR_MISS rows a
	// blind adjudication re-authored) and `evidence` (DEC-4:2, whose pillar (2) was affirmatively false for
	// the arm it ended on) were the first two. ⚠ THE DIFFERENCE IS THAT THIS ONE IS MECHANICALLY DETECTABLE:
	// prose authored for a dead verdict reads exactly like prose authored for the live one, but an ARM WHOSE
	// DEFINING FIELD IS EMPTY can be found by asking. That is why this gate is cheap and the other two needed
	// a blind adjudication to find.
	//
	// ⚠ AND `missing_shape` IS NOT EXCLUSIVE TO THIS ARM — 49 rows on other arms carry one, so the five
	// empties are not "the field belongs elsewhere". They are the arm's own claim, unstated.
	//
	// PINNED AS A SHRINK-ONLY DEBT rather than asserted to zero, because authoring five of these needs the
	// site evidence, not a stamp — the REG-F-043 failure this repository has recorded. The list may only
	// shrink; a sixth reddens this.
	it('a NO_SHAPE row names the shape that is missing, and the five that do not are counted', () => {
		const noShape = verdicts.filter((v) => String(v.verdict) === 'UNENFORCED_NO_SHAPE');
		// 26 before the NO_SUBJECT split. ⚠ None of the five moved rows was one of the five SILENT rows, so
		// this arm shrank for exactly one reason and the pinned list below is unchanged by the split.
		// 21 -> 20 with `limb:ASR-11:3`'s move (see the distribution pin). ⚠ IT WAS NOT ONE OF THE SILENT
		// ROWS and it carried `missing_shape` throughout, so both assertions below move together — an arm
		// shrinking by a row that STATED its shape must not change the silent set.
		// ⭐ 20 -> 21 (2026-12-04): `limb:STA-7:4` joins the arm (see the distribution pin), and it STATES its shape
		// — the amendment of an objective, neither a command nor a field — so the two counts below move together
		// again and the silent set stays empty.
		expect(noShape.length, 'the arm').toBe(21);
		const silent = noShape
			.filter((v) => String(v.missing_shape ?? '').trim().length < 40)
			.map((v) => String(v.limb_id))
			.sort();
		// ⚠ THE FIVE ARE WRITTEN AND THE DEBT IS ZERO. Four were authored by a pass that ran a fresh census
		// per row with its own positive controls; `limb:LYR-3:1` was deliberately EXCLUDED from that pass
		// while its arm was under dispute, and was written afterwards from the tiebreak measurement with the
		// attribution attached. **This may only stay empty.** A sixth row arriving silent reddens here.
		expect(
			silent,
			'a row asserting canon has no shape, without saying WHICH shape is absent'
		).toEqual([]);

		// ⚠ THE CONTROL, AND IT IS WHAT MAKES THE FIVE MEAN SOMETHING. Without it, an assertion listing five
		// ids passes just as happily if the field were empty on all 26 — the vacuity this repository has
		// recorded six times. Every row a refuter LEFT on this arm states its shape.
		const heldSilent = noShape
			.filter((v) => String(v.refutation) === 'HELD')
			.filter((v) => String(v.missing_shape ?? '').trim().length < 40);
		expect(heldSilent, 'a HELD row on this arm has no excuse for silence').toEqual([]);
		// ⚠ THIS IS NOW THE ONLY THING KEEPING THE ASSERTION ABOVE FROM BEING VACUOUS. `toEqual([])` passes
		// just as happily against a parser that returns nothing, or an arm that has emptied. It must equal the
		// arm's own size: every row on the arm states its shape, none excepted.
		expect(
			noShape.filter((v) => String(v.missing_shape ?? '').trim().length >= 40).length,
			'rows that DO state their missing shape — must equal the whole arm'
		).toBe(21);

		// ⚠ THE MECHANISM IS PINNED WHERE IT CAN STILL BE FALSIFIED. The old form looped over `silent` and
		// asserted each was an OVERTURN — which is now a loop over an empty array, i.e. nothing. The claim it
		// was making is still checkable in the other direction, and this is where it moves: EVERY row a
		// refuter LEFT on this arm (refutation HELD) states its shape. That was true when the five were
		// silent and it is what made "0 of 14 vs 5 of 12" a mechanism rather than a coincidence.
		for (const v of noShape.filter((x) => String(x.refutation) === 'HELD')) {
			expect(
				String(v.missing_shape ?? '').trim().length,
				`${String(v.limb_id)} — a HELD row has no excuse for silence`
			).toBeGreaterThan(40);
		}
		expect(
			noShape.filter((v) => String(v.refutation) === 'OVERTURNED').length,
			'the moved population the five came from — if this reaches 0 the mechanism is unfalsifiable here'
		).toBeGreaterThan(0);
	});

	// ── ⚠ THREE LIMBS ARE CLOSED BY TWO ENTRIES, AND NEITHER ALONE DISCHARGES THEM ─────────────────────────
	// `limb:OBJ-3:2`, `limb:ASR-16:6` and `limb:ASR-19:3` each have halves with genuinely different FATES: a
	// code defect that is right to fix under any reading, and a canon adjudication where writing a guard for
	// the reading the engine already implements would ratify the narrower one by accident.
	//
	// ⚠ THE NAIVE MERGE WOULD HAVE LOST ONE OF EACH PAIR, and that is worse than not filing: a later reader
	// closes the FINDING, sees the row point at it, and marks the limb discharged while the ratification
	// question is still open. The row records BOTH ordinals and states why, and this gate is what keeps the
	// pairing from being dropped by the next merge script that assumes one entry per limb.
	// ── ⚠ AN ARM DOUBT IS A RECORDED CLAIM THAT THE VERDICT IS WRONG, AND IT MUST BE SETTLED OR STAND OPEN ──
	// Eleven rows carried one. They were THREE populations, not one: THREE were stale — their own subject was
	// an arm the V-4 migration RETIRED, and each row had already moved where the doubt asked; FIVE say in
	// their own opening words that the arm is right ("The ARM is right", "None on the arm", "NOT a doubt
	// about the verdict"); THREE were live.
	//
	// ⚠ A KEYWORD RULE GOT ONE OF THEM WRONG, and it is worth the line: "the doubt names a retired arm, so
	// it is stale" returned FOUR. `limb:LYR-3:1` names `DIVERGENT_UNFILED` only inside a QUOTATION OF THE
	// REFUTER IT ARGUES AGAINST. A string appearing in a row is not that row asserting it — the same shape
	// as "presence of a field is not its assertion", which this gate already records one assertion over.
	//
	// The three live ones were adjudicated, then REFUTED by a second agent required to re-establish the
	// load-bearing fact BY A DIFFERENT ROUTE. One verdict moved (`REL-2:3`); one stood with corrections
	// (`PER-3:2`); one was REFUTED and went to two settlers working from opposite ends, who agreed on the
	// measurement and split on the disposition — resolved by this programme's own §21.2 lesson, that
	// ENFORCEABILITY and DEBT are different axes.
	it('every live arm doubt is adjudicated, and the adjudication records its own refutation', () => {
		const adjudicated = verdicts.filter((v) => v.arm_doubt_adjudication);
		expect(adjudicated.map((v) => String(v.limb_id)).sort())
			.toEqual(['limb:LYR-3:1', 'limb:PER-3:2', 'limb:REL-2:3']);
		for (const v of adjudicated) {
			const a = String(v.arm_doubt_adjudication);
			// An adjudication that records only its outcome is an assertion. It must carry the refutation it
			// survived — this repository has never had one survive unchanged.
			expect(a, `${String(v.limb_id)} must record the refuter`).toContain('REFUTER');
			expect(a.length, `${String(v.limb_id)} adjudication`).toBeGreaterThan(1000);
			// The original doubt is PRESERVED, not replaced — it is the record of how the error was caught.
			expect(String(v.arm_doubt), `${String(v.limb_id)}`).toContain('ORIGINAL DOUBT:');
		}
		// ⚠ THE ONE THAT MOVED MUST STILL SAY WHAT THE MOVE COST. `UNENFORCED_OBSERVED_ADMISSION` captures
		// REL-2:3's surface admission and drops its distinctive subject — that a correct, unit-tested,
		// general type-fixing artifact EXISTS and GOVERNS NOTHING. No arm among the eleven says that; it is
		// the fifth vocabulary gap this programme has found, and it stays visible on the row.
		const moved = verdicts.find((v) => String(v.limb_id) === 'limb:REL-2:3');
		expect(String(moved?.verdict)).toBe('UNENFORCED_OBSERVED_ADMISSION');
		expect(String(moved?.superseded_verdict)).toBe('UNENFORCED_DEAD_PREDICATE');
		expect(String(moved?.what_the_move_costs ?? '').length).toBeGreaterThan(200);
		expect(String(moved?.destination_arm_evidence_owed ?? '').length).toBeGreaterThan(100);
		// ⚠ AND THE CONTESTED ONE MUST CARRY BOTH HALVES OF ITS RESOLUTION, or "the arm stands" reads as
		// "nothing was owed" — which is exactly the conflation §21.2 records me making.
		const contested = verdicts.find((v) => String(v.limb_id) === 'limb:LYR-3:1');
		expect(String(contested?.verdict)).toBe('UNENFORCED_NO_SHAPE');
		expect(String(contested?.ratification_question_owed ?? '').length).toBeGreaterThan(200);
		expect(String(contested?.order_is_inert_measurement ?? '').length).toBeGreaterThan(400);
		expect(String(contested?.refuter_correction_partly_struck ?? '').length).toBeGreaterThan(200);
	});

	// ── ⚠ THE TWO ARTIFACTS THE ARM-DOUBT PASS LEFT OWED, AND THE CLAIMS THEY PUT ON ROWS ────────────────
	// Settling the doubts produced two debts and the rows now ASSERT they are discharged:
	// `limb:LYR-3:1` names the ratification question it filed, and `limb:REL-2:3` carries the third
	// evidence item its new arm requires. **Both are claims about the register and about a drive, and
	// nothing checked either** — which is the shape this file already carries three assertions against.
	//
	// ⚠ THE RATIFICATION QUESTION IS NOT A CONSOLATION PRIZE FOR AN UNSETTLED VERDICT. `limb:LYR-3:1` is
	// `UNENFORCED_NO_SHAPE` **and** owes a canon adjudication, because ENFORCEABILITY and DEBT are
	// different axes (§21.2) — the same distinction my own V-9 brief got wrong. The arm answers "what does
	// the code do"; the question answers "what does canon mean". A row may need both, and if this
	// assertion ever passes with the question absent, the arm has quietly re-absorbed the debt.
	//
	// ⚠ AND THE EVIDENCE ITEM WAS SATISFIABLE, WHICH WAS NOT OBVIOUS. `UNENFORCED_OBSERVED_ADMISSION`
	// requires "a sibling-limb control AT THE SAME SITE that IS refused" (DESIGN:100). The tempting pick —
	// limb 2, the only sibling scored ENFORCED_MULTI_SITE — is the WRONG one: its enforcement lives at
	// `pwu.ts:1362`, a different site, and no production path can put a VERIFIES relation through
	// `traceability.ts:151` because that site's single production caller hardcodes `'SUPPORTS'`. The real
	// control is SIBLING LIMB 1, refused at the same site with a message pinned by two mutants.
	// **A refusal elsewhere in the engine is not a control for this site**, and the brief that commissioned
	// this walked right up to that trap.
	it('the two artifacts the arm-doubt pass owed are filed, and the rows name them', () => {
		const register = readFileSync(
			new URL('../docs/canon/JPWB-REG-005 Decision and Divergence Register.md', import.meta.url),
			'utf8'
		);

		const lyr = verdicts.find((v) => String(v.limb_id) === 'limb:LYR-3:1');
		const q = String(lyr?.ratification_question_filed ?? '');
		expect(q, 'the ratification question limb:LYR-3:1 owes').toMatch(/^REG-Q-\d{3}$/);
		// Named as a HEADING, not merely mentioned — "mentioned somewhere in a 25,000-line register" is what
		// an EM-7 search reports as filed when nothing was written.
		expect(register.includes(`### ${q} — `), `${q} must exist as a register entry`).toBe(true);
		// The arm and the question are BOTH live. Losing either is the conflation §21.2 records.
		expect(String(lyr?.verdict), 'the arm is unchanged by the question being filed')
			.toBe('UNENFORCED_NO_SHAPE');
		expect(String(lyr?.ratification_question_owed ?? '').length).toBeGreaterThan(200);

		const rel = verdicts.find((v) => String(v.limb_id) === 'limb:REL-2:3');
		expect(String(rel?.verdict)).toBe('UNENFORCED_OBSERVED_ADMISSION');
		const ev = String(rel?.destination_arm_evidence ?? '');
		expect(ev.length, 'the arm-required sibling-limb control, driven').toBeGreaterThan(1000);
		// The control must name the SITE it was refused at and the SIBLING it used — an evidence field that
		// says only "a control was refused" is the shape this repository has recorded three times as a
		// control that cannot fail.
		expect(ev, 'the control must name its site').toContain('traceability.ts');
		expect(ev, 'and which sibling limb it used, since the obvious pick is the wrong one')
			.toMatch(/LIMB 1|limb 1/);
		// ⚠ THE OWED FIELD IS STRUCK, NOT DELETED. It is the record that the requirement was NOTICED when
		// the arm moved rather than waived on arrival — which is why it got satisfied at all.
		expect(String(rel?.destination_arm_evidence_owed ?? ''), 'the owed record survives its discharge')
			.toContain('ORIGINAL:');
	});

	it('a limb closed by two entries records both, and neither alone discharges it', () => {
		const split = verdicts.filter((v) => v.filed_entry_split);
		expect(split.map((v) => String(v.limb_id)).sort())
			.toEqual(['limb:ASR-16:6', 'limb:ASR-19:3', 'limb:OBJ-3:2']);
		for (const v of split) {
			// The pair must be one of each kind. Two FINDINGS would be a partition failure, not a split.
			expect(String(v.filed_entry_kind), `${String(v.limb_id)} primary`).toBe('FINDING');
			expect(String(v.filed_entry)).toMatch(/^REG-F-\d{3}$/);
			expect(String(v.filed_entry_split)).toMatch(/^REG-Q-\d{3}$/);
			// An exception that does not say why is a hole with a name on it.
			expect(
				String(v.filed_split_reason ?? '').length,
				`${String(v.limb_id)} must state why one entry does not discharge it`
			).toBeGreaterThan(120);
		}
	});

	// ── ⚠ THE CLOSE CONDITION, IN ITS GENERAL FORM — AND UNFILED WAS THE SPECIAL CASE ─────────────────────
	// `ROADMAP-invariant-enforcement-mapping.md` sets the programme's close as *"`filing = UNFILED` must be zero
	// across ALL verdicts"*. That sentence is TRUE as of this commit and it DOES NOT CLOSE THE PROGRAMME.
	//
	// A row owes a register entry exactly when a search has been run and nothing COVERING the limb was found.
	// `UNFILED` is that outcome when the search returned nothing. `NEAR_MISS` is the SAME outcome when the search
	// returned something that does not cover it. Whether a decoy turned up is a fact about the corpus, not about
	// the debt — so the general form is `UNFILED ∪ NEAR_MISS`, and the roadmap's condition names half of it.
	//
	// ⚠ 16 OF THE 21 SAY SO IN THEIR OWN `owed`, VERBATIM: *"A FILING IS OWED AND NOTHING RECORDS IT TODAY"*
	// (ASR-11:3), *"A REG-F FINDING IS OWED"* (PER-12:4, PER-4:3). The five that DENY it are exactly the rows
	// whose `owed` was authored for a verdict a refuter overturned: every non-stale row affirms, every denial is
	// orphaned prose. Two independent predicates — "stale AND still owes a filing" and "owes a filing AND its
	// `owed` was written for an ENFORCED arm" — pick out the SAME SIX ROWS.
	//
	// ⚠ AND IT WAS CONFIRMED BLIND, WITH A WORKING NEGATIVE CONTROL. Eight rows went to eight agents with
	// `owed`, `filing` and `near_miss_filing` STRIPPED OUT and the controls unlabelled. The negative control
	// (`limb:STA-4:8`, ENFORCED_DRIVEN / NOT_APPLICABLE) returned OWES-NOTHING; the positive control returned
	// OWES-AN-ENTRY; all six orphaned rows returned OWES-AN-ENTRY, five at HIGH confidence, each finding the
	// stale narrative unprompted. The negative control returning `false` is what makes the six mean anything.
	//
	// THE DECOYS ARE THE POINT. `PER-3:2`'s nearest hit is REG-F-222, which says *"the chokepoint conjunct
	// HOLDS and is deliberately not filed"*; `DEC-4:6`'s is an enforcement-register row whose `canonAnchor` is
	// THIS LIMB QUOTED VERBATIM, concluding the opposite. A missing filing invites a search. A confident
	// adjacent entry ends one.
	// ── ⚠ THE V-6 FILING IS RECONCILED AGAINST THE REGISTER, NOT TRUSTED TO MATCH IT ──────────────────────
	// The 18 rows that were UNFILED are filed as **REG-F-234..245 and REG-Q-058..062** — 12 findings and 5
	// questions over 18 limbs. Each row names its entry; each entry names the limbs it closes. Read from the
	// REGISTER FILE, so a row claiming an ordinal that was never written reddens here rather than passing on the
	// strength of its own field.
	//
	// ⚠ EVERY ONE OF THE 17 WAS AMENDED BY ADVERSARIAL VERIFICATION — 10 of 10 drafting groups, matching the
	// 32-of-36 rate the previous filing pass measured. 829 citations were re-opened at HEAD by a verifier who
	// had not written them: 9 were DEAD POINTERS (a cited range whose far end lands inside the NEXT entry; a
	// line cited for a comment that begins one line later; an `organizationId` that is a `tenantId` at the line
	// given; a rule id attributed to its neighbour), and 42 more were MATERIAL. Three REFUTED the draft outright:
	// a function's sole caller was named wrongly, a command asserted to have "no caller" has three, and one
	// entry's own remedy contradicted its claim that the carrier was "unbuildable today".
	//
	// ⚠ AND ONE COUNT WAS STRUCK RATHER THAN REPRINTED. A draft reported "318 unique object shapes, 58 carrying
	// the field" from a recursive walk of the schema barrel. An independent re-walk of the SAME barrel with a
	// different traversal returned different totals, so the totals came out of the entry. A measurement that
	// does not reproduce under a second implementation is not a measurement, and printing it beside verified
	// facts is how REG-F-148's four defects were made.
	it('the 18 newly-filed limbs reconcile against entries that exist in the register', () => {
		const register = readFileSync(
			new URL('../docs/canon/JPWB-REG-005 Decision and Divergence Register.md', import.meta.url),
			'utf8'
		);
		const filed = verdicts.filter((v) => Boolean(v.filed_entry));
		const inRange = (e: unknown, fLo: number, fHi: number, qLo: number, qHi: number) => {
			const m = /^REG-([FQ])-(\d{3})$/.exec(String(e ?? ''));
			if (!m) return false;
			const n = Number(m[2]);
			return m[1] === 'F' ? n >= fLo && n <= fHi : n >= qLo && n <= qHi;
		};
		const v6 = verdicts.filter((v) => inRange(v.filed_entry, 234, 245, 58, 62));
		expect(v6.length, 'limbs closed by the V-6 batch').toBe(18);
		expect(filed.length).toBeGreaterThanOrEqual(18);

		// ── THE V-7 BATCH — the 21 NEAR_MISS limbs, 24 entries because three are split ────────────────────
		const v7 = verdicts.filter((v) => inRange(v.filed_entry, 246, 262, 63, 69));
		const v7split = verdicts.filter((v) => inRange(v.filed_entry_split, 246, 262, 63, 69));
		expect(v7.length, 'limbs closed by the V-7 batch').toBe(21);
		expect(v7split.length, 'V-7 limbs whose second entry is a QUESTION').toBe(3);
		const v7ords = new Set([...v7.map((v) => String(v.filed_entry)),
			...v7split.map((v) => String(v.filed_entry_split))]);
		expect(v7ords.size, 'distinct V-7 entries').toBe(24);
		const v7missing = [...v7ords].filter((o) => !register.includes(`### ${o} — `));
		expect(v7missing, 'a V-7 row naming a register entry that was never written').toEqual([]);

		const ordinals = new Set(v6.map((v) => String(v.filed_entry)));
		expect(ordinals.size, 'distinct V-6 entries carrying a census limb').toBe(16);

		// ⚠ THE ENTRY MUST EXIST AS A HEADING, not merely be mentioned. A row naming an ordinal nobody wrote is
		// the exact shape this reconciliation exists to refuse — and it is what an EM-7 search would report as
		// "filed" from the row alone.
		const missing = [...ordinals].filter((o) => !register.includes(`### ${o} — `));
		expect(missing, 'a census row naming a register entry that was never written').toEqual([]);

		// The one entry with no census limb is REG-F-241, spun out of limb:ASR-1:6 because its drafter found a
		// second defect at the same site. It is counted here so 17 entries and 16 ordinals do not read as a
		// discrepancy: 16 carry limbs, one carries none and says so in its own reconciliation bullet.
		expect(register.includes('### REG-F-241 — '), 'the spun-out entry that closes no limb').toBe(true);

		// Every V-6 entry must declare which of the two series it is in, and the two must partition.
		const kinds: Record<string, number> = {};
		for (const v of v6) kinds[String(v.filed_entry_kind)] = (kinds[String(v.filed_entry_kind)] ?? 0) + 1;
		expect(kinds).toEqual({ FINDING: 13, QUESTION: 5 });
	});

	// ⚠ IT REACHED ZERO IN V-7, AND THE 21 DID NOT DISSOLVE ON INSPECTION — THEY WERE FILED. Every drafter
	// was told that finding a limb ALREADY COVERED was a win, was handed the prior reader's decoy enumeration
	// as an INPUT rather than an authority, and opened each named filing at its line. NOT ONE of the 21 was
	// covered. That is the measurement that justifies having treated NEAR_MISS as debt rather than as a
	// weaker kind of FILED — the alternative reading was tested 21 times and failed 21 times.
	it('the filing debt is counted in its general form, not just as UNFILED', () => {
		const owes = verdicts.filter((v) => OWES_A_FILING.has(String(v.filing)));
		expect(owes.length, 'limbs searched for, with no covering filing found').toBe(0);
		// A debt with no plan is not a debt anybody can pay. ⚠ THE THRESHOLD IS 40, NOT 80, AND THE LOWER NUMBER
		// IS THE HONEST ONE: `limb:ASR-14:3`'s entire `owed` is the 70-character sentence "a register finding:
		// waiver expiry unenforced on the authorization path", which names the finding AND the defect and is
		// complete. Length was never the property being tested.
		expect(
			owes.filter((v) => String(v.owed ?? '').length < 40).map((v) => String(v.limb_id)),
			'a row that owes a filing must state which'
		).toEqual([]);
	});

	it('a FILED row names its filing; a NEAR_MISS names the filing that misses', () => {
		// ⚠ A LENGTH THRESHOLD WAS THE WRONG TEST AND IT FAILED HONESTLY ON `limb:DEC-6:4`, whose `filed_as` is
		// the nine characters "REG-F-042" — a complete and precise citation. What FILED owes is a NAMEABLE
		// REFERENCE, not a word count: a register ordinal, or a path to the artifact that carries it.
		const NAMES = /REG-[FQDE]-\d{3}|RPH-[A-Z]{3}-\d{3}|\.(ts|md|json)/;
		const filedNoName = verdicts
			.filter((v) => String(v.filing) === 'FILED')
			.filter((v) => !v.filed_entry && !NAMES.test(String(v.filed_as ?? '')))
			.map((v) => String(v.limb_id));
		expect(filedNoName, 'FILED asserts a filing exists — it has to say WHICH').toEqual([]);
		const nearNoName = verdicts
			.filter((v) => String(v.filing) === 'NEAR_MISS')
			.filter((v) => String(v.near_miss_filing ?? '').length < 20)
			.map((v) => String(v.limb_id));
		expect(nearNoName).toEqual([]);
	});

	// ⚠ THE ARM THIS MIGRATION ADDED, AND THE ROW THAT PROVED IT WAS MISSING. `limb:ASR-9:8` forbids a DISPLAY —
	// "conditional satisfaction is never displayed as unconditional success" — so the presentation layer is the
	// CORRECT locus for it, not a deficiency. The old ladder's nearest arm, ENFORCED_AT_SURFACE_ONLY, is a
	// FINDING every time it is used, and filing one against a properly enforced rule would have been an
	// overstatement of exactly the kind REG-F-043 records. The row sat on ENFORCED_BY_CONSTRUCTION as a stated
	// interim for four commits while the gap was recorded and deferred.
	it('ENFORCED_AT_PRESENTATION carries the display limb, and SURFACE_ONLY stays a finding', () => {
		const pres = verdicts.filter((v) => String(v.verdict) === 'ENFORCED_AT_PRESENTATION');
		expect(pres.map((v) => String(v.limb_id))).toEqual(['limb:ASR-9:8']);
		expect(String(pres[0]?.verdict_before_migration)).toBe('ENFORCED_BY_CONSTRUCTION');
	});

	it('ENFORCED_BY_CONSTRUCTION rows say whether their census is GATED', () => {
		const bad = verdicts
			.filter((v) => String(v.verdict) === 'ENFORCED_BY_CONSTRUCTION')
			.filter((v) => typeof v.census_gated !== 'boolean')
			.map((v) => String(v.limb_id));
		expect(bad, '"true but unguarded" is a different claim from "enforced"').toEqual([]);
	});

	it('ENFORCED_AT_SURFACE_ONLY rows carry the driven proof that the ENGINE admits it', () => {
		const rows = verdicts.filter((v) => String(v.verdict) === 'ENFORCED_AT_SURFACE_ONLY');
		for (const r of rows) {
			expect(String(r.confidence), `${String(r.limb_id)}`).toBe('DROVE_THE_ENGINE');
			expect(
				String(r.observed ?? ''),
				`${String(r.limb_id)}: a surface-only claim is only meaningful if the engine was shown to accept`
			).toContain('ACCEPTED');
		}
		// ⚠ THE ARM WAS EMPTY FOR FIVE SLICES AND NOW HAS EXACTLY ONE OCCUPANT, WHICH IS THE VINDICATION OF
		// DECLARING IT. The trial filed ASR-15:9 here; a refuter overturned it, because the cited route action
		// gates ProposeDecision — which mints a PROPOSED decision — while limb 9 speaks of an APPROVAL, which in
		// this engine requires status EFFECTIVE. So the arm sat at zero, held open only by the argument that the
		// SHAPE was real. `limb:PER-12:5` is the shape, and it is the worst possible subject to find it on.
		//
		// PER-12 is SPONSOR-RULED (REG-D-015). Limb 5 says a model's reasoning trace in an evaluator's context IS
		// a hidden-context independence violation. DRIVEN: the CoT trace was submitted as evidence, the assessment
		// was begun and completed with that trace in `evidenceConsidered`, all ACCEPTED, terminal state SATISFIED
		// — and NO AssuranceIndependenceViolated event was emitted. The engine does not treat it as a violation.
		// The only thing that keeps a reasoning trace away from a reviewer is `narrationOf` at
		// apps/rph-demo/src/lib/server/agent/transcript.ts:36, filtering to role === 'AGENT' && kind === 'message'
		// so a `thinking` entry cannot reach the evaluator — real, lock-tested, and entirely above the seam.
		//
		// Had this arm not existed, the row would have scored ENFORCED on a genuine, cited, tested fix, and a
		// sponsor ruling would have been reported as held by a filter the engine has never heard of.
		expect(rows).toHaveLength(2);
	});

	// ── ⚠ THE REFUTATION LEDGER, BECAUSE REG-F-202 IS THREE WEEKS OLD ───────────────────────────────────────
	// REG-F-202 is the recorded case of THIS EXACT lanes-plus-refuters workflow's refuter half silently failing
	// to launch, with the synthesis then producing a confident, well-cited sweep under ZERO adversarial
	// pressure. Over 62 invariants that would be 62 unrefuted hypotheses shipped as findings. A refutation
	// stage that cannot prove it ran did not run — so every row states its status, and the unrefuted ones are
	// labelled hypotheses IN THE DATA rather than in a paragraph someone may not read.
	it('every verdict declares whether it was adversarially refuted', () => {
		const bad = verdicts
			.filter((v) => !['HELD', 'OVERTURNED', 'UNREFUTED'].includes(String(v.refutation ?? '')))
			.map((v) => String(v.limb_id));
		expect(bad, 'each row is HELD, OVERTURNED, or explicitly UNREFUTED (a hypothesis)').toEqual([]);
	});

	// ⚠⚠ 11 OF 14 OVERTURNED — 79%, AGAINST REG-F-197's 36%, AND THIS IS THE HEADLINE MEASUREMENT OF V-0.
	// Every refuter launched (14) returned (14), which is itself asserted because REG-F-202 is the recorded case
	// of this exact stage silently not running. Nearly every overturn had ONE shape: **the cited site refuses a
	// SIBLING LIMB of the same sentence** — the mechanism the design predicted and sized the method around. The
	// overturns are not demolition: several corrected an ENFORCED row to a DIFFERENT enforced arm, and one
	// corrected an UNENFORCED row to DIVERGENT_UNFILED because the limb IS enforced on a plane the trial never
	// tested. **This number is the argument for the whole method.** A single-pass audit over 62 invariants
	// without this stage would have shipped ~4 in 5 rows wrong.
	it('the refutation tally is pinned, so an unrun refuter stage cannot read as a run one', () => {
		const tally: Record<string, number> = {};
		for (const v of verdicts) tally[String(v.refutation)] = (tally[String(v.refutation)] ?? 0) + 1;
		// ⚠ THE OVERTURN RATE ACROSS THE THREE V-1 SLICES, MEASURED RATHER THAN HOPED: STA 3/12 = 25%, OBJ/REL
		// 5/19 = 26%, DEC/LYR 8/29 = 28%. Against V-0's 11/14 = 79%. The difference is not that the later lanes
		// were better staffed — it is that their prompts carried the MEASURED error modes WITH INSTANCES (the
		// sibling limb; the census whose positive control returned zero; the pattern blind to shorthand writes).
		// The rate has now been flat for three slices, which is the evidence that it is a property of the METHOD
		// and not of the families audited.
		// ⚠ `UNREFUTED` ~~IS GONE~~ ⭐ WENT TO ZERO, AND HOLDS TWO ROWS AGAIN (below) — not suppressed, EMPTIED.
		// It stood at 30 for six slices, and every one of those rows is now HELD or OVERTURNED. The label existed
		// because REG-F-202 is the recorded case of this exact workflow's refuter half silently failing to launch,
		// with the synthesis then producing a confident, well-cited sweep under ZERO adversarial pressure. Rather
		// than assert the stage ran, the rows that had not faced one said so IN THE DATA until they had.
		// ⚠ AND THE DEBT WAS WORTH PAYING AT EXACTLY THE RATE PREDICTED: those 30 rows came back 15 HELD / 15
		// OVERTURNED — a 50% overturn rate, the highest of any slice in the programme, against a measured band of
		// 25–48% and V-0's 79%. Fifteen wrong verdicts were sitting in a census that already read as complete.
		// The vocabulary keeps UNREFUTED so a future row can be honest again; ~~nothing occupies it today~~.
		// ⭐ TWO ROWS OCCUPY IT FROM 2026-12-04, THE HONEST FUTURE THIS LINE KEPT ROOM FOR: `limb:STA-6:4` and
		// `limb:STA-7:4`, the pieces D95's canon text adds, verdicted as the code stands in package L17b8a with no
		// refuter run (`REG-D-216`; facts §126, Q8). They are hypotheses, said IN THE DATA, until a refuter faces
		// them; package L17b8's tests verdict them again, ~~and this tally moves with them~~.
		// ⭐⭐ 2026-12-05, package L17b8b: `limb:STA-6:4` is verdicted again, ENFORCED_DRIVEN by its tests and a drive, and
		// still no refuter has faced it, so it stays UNREFUTED (the lead's ruling, facts §137.3) and the tally holds at 2;
		// a re-verdict is not a refutation. It moves when a refuter faces either row.
		expect(tally).toEqual({ HELD: 179, OVERTURNED: 128, UNREFUTED: 2 });
	});

	it('every OVERTURNED row records what the refuter found', () => {
		const bad = verdicts
			.filter((v) => String(v.refutation) === 'OVERTURNED')
			.filter((v) => String(v.refuter_correction ?? '').length < 40)
			.map((v) => String(v.limb_id));
		expect(bad, 'an overturn without its reason is a verdict change with no evidence').toEqual([]);
	});

	// ── CONTROL — the population is REAL ────────────────────────────────────────────────────────────────────
	// Every assertion above is satisfied by empty files: no roster, no limbs, no verdicts, green. That is the
	// vacuity this repository has recorded repeatedly, so it is refused explicitly here.
	it('CONTROL — the three artifacts are non-empty and were authored separately', () => {
		expect(roster.length).toBeGreaterThan(100);
		expect(limbs.length).toBeGreaterThan(100);
		expect(verdicts.length).toBeGreaterThan(0);
		// The roster is W-2's, the limbs are derived by rule, the verdicts are hand-authored: three origins.
		expect(new Set(roster.map((r) => String(r.origin)))).toEqual(new Set(['census:w2-doc-extraction']));
		expect(new Set(limbs.map((l) => String(l.rule)))).toEqual(new Set(['w3b-limb-split/1.0.0']));
		// ⭐ ELEVEN LANES from 2026-12-04: `w3b-lane:l17b8a` verdicted the two pieces D95's canon text adds
		// (`limb:STA-6:4`, `limb:STA-7:4`), each driven through `Engine.dispatch` (facts §125.3; `REG-D-216`).
		// ⭐⭐ TWELVE from 2026-12-05: `w3b-lane:l17b8b` verdicted `limb:STA-6:4` again once D103's limb was built (facts §142);
		// `w3b-lane:l17b8a` keeps `limb:STA-7:4`.
		expect(new Set(verdicts.map((v) => String(v.method)))).toEqual(
			new Set([
				'w3b-lane:v0-trial',
				'w3b-lane:v1-sta',
				'w3b-lane:v1-objrel',
				'w3b-lane:v1-declyr',
				'w3b-lane:v1-asr',
				'w3b-lane:v1-perrel',
				'w3b-lane:v1-orphans',
				'w3b-lane:v2-a',
				'w3b-lane:v2-b',
				'w3b-lane:v2-c',
				'w3b-lane:l17b8a',
				'w3b-lane:l17b8b'
			])
		);
	});
});

// ── ⭐ THE CHECKLIST FOLLOWS CANON — design D102 (`REG-D-216`; `REG-F-710`) ──────────────────────────────────
// Every test above reads three COMMITTED lists, and until this block nothing derived the first two again from
// canon: the roster's canon ids (W-2, 2026-08-20) and the pieces (derived 2026-08-21). W-2's anchor law
// (`verif/tracker-ingest.test.ts`) checks that each roster anchor still occurs in its document, never that canon
// holds no invariant or piece the lists lack. The totality claim above held over the list of 2026-08-21, and would
// have stayed green while canon gained a clause (`REG-F-710`: D95's sentences 3 and 2 each add a piece, to STA-6
// and to STA-7). So the two lists are derived again here from JPWB-DOC-003 as it stands, by the census's OWN
// reader and rule — `readCatalog`, `capabilityId` and `deriveLimbs`, imported from the script that derived them,
// never a second parser — and a difference fails the gate until the checklist follows canon. The VERDICTS are not
// derived, so the join of pieces and verdicts above can still fail (DESIGN §4.3).
//
// WHAT IS COMPARED. D102: the invariants' ids, and the pieces' ids and texts. WIDER THAN D102, THE LEAD'S RULING
// (facts §126, Q2): each piece's `anchor_line` and `item_id`, and the roster's `anchor_text` — a stale anchor or
// title is the checklist not following canon. NOT COMPARED: the pieces' ORDER (a new piece is APPENDED to
// limbs.ndjson, never inserted, because verdict rows and register entries cite its lines), `derived_at`, and
// `rule` (pinned above).
// ⚠ THE ROSTER'S ANCHOR MUST OPEN ITS INVARIANT'S TITLE, NOT EQUAL IT. W-2's anchor law is that an anchor occurs in
// its document — a span that locates, not a whole title — and `cap:invariant:inv-canon-per-12`'s is the first 94
// characters of PER-12's bold title, which reads as it has since 2026-07-26, before the roster was written. Equality
// would fail on a record that is not stale. So a title reworded inside its anchor fails here, and for the other 61,
// whose anchors hold the whole title with its closing `.**`, any change to the title does. Ruled to stand, as
// labelled here (facts §128, Q1).
// THE COMMITTED SIDE IS A PARAMETER, the file's own `canon` and `limbs` by default, so that a CONTROL can pass a copy
// of a committed list: an `item_id` is the one compared field no edit of canon can change (facts §128, Q2).
// ⚠ `import.meta.main` IS LOAD-BEARING: the script writes limbs.ndjson behind it. Vitest's module runner sets it
// false; were it true, importing the script would rewrite the committed list from canon before this file read it,
// and the comparison would pass by construction.
const ROOT = fileURLToPath(REPO);
/** The script's own `CATALOG` (it is not exported): the document every canon roster record anchors to. */
const CATALOG = 'docs/canon/JPWB-DOC-003 Semantic Model and Invariant Catalog.md';

/** The bold run-in title an invariant's line opens with, from the census reader's own fields. */
const boldTitle = (e: InvariantEntry): string => `**${e.id} · ${e.title}.**`;

/** A list's records by id, by one definition for both sides, so canon's pieces and the committed ones read alike. */
const byId = (list: readonly Record<string, unknown>[]) => new Map(list.map((l) => [String(l.id), l] as const));

/** Ids in the default sort's order, so a difference reads the same whatever order canon or a list holds them in. */
const sorted = (ids: Iterable<string>): string[] => [...ids].sort();

/** The committed side of the comparison; each list is the file's own unless a CONTROL passes a copy of it. */
interface CommittedSide {
	/** The roster's canon slice, `canon` by default. */
	readonly roster?: readonly Record<string, unknown>[];
	/** The committed pieces, `limbs` by default. */
	readonly pieces?: readonly Record<string, unknown>[];
}

/**
 * What JPWB-DOC-003 at `root` holds that the committed checklist does not, and the reverse, by the census's own
 * reader and rule (D102). Each list holds ids, sorted; `how` says of each id what differs, for a failure's message.
 * Canon's side is always read from `root`; the committed side is the file's own lists unless the second argument
 * passes a copy of one.
 * ⚠ ONE COMPARISON PER LINE, each its own `const`, so that a mutant can drop any one of them alone.
 */
function canonDifference(
	root: string,
	{ roster: rosterSlice = canon, pieces: committedPieces = limbs }: CommittedSide = {}
) {
	const fromCanon = new Map(readCatalog(root).map((e) => [capabilityId(e), boldTitle(e)] as const));
	const fromRoster = new Map(rosterSlice.map((r) => [String(r.id), String(r.anchor_text)] as const));
	const derived = byId(deriveLimbs(root, 'unused').map((l) => ({ ...l })));
	const committed = byId(committedPieces);
	const inBoth = [...derived.keys()].filter((id) => committed.has(id));
	const opensTitle = (id: string) => String(fromCanon.get(id)).startsWith(String(fromRoster.get(id)));
	const invariantsAdded = [...fromCanon.keys()].filter((id) => !fromRoster.has(id));
	const invariantsRemoved = [...fromRoster.keys()].filter((id) => !fromCanon.has(id));
	const anchorTextChanged = [...fromRoster.keys()].filter((id) => fromCanon.has(id) && !opensTitle(id));
	const piecesAdded = [...derived.keys()].filter((id) => !committed.has(id));
	const piecesRemoved = [...committed.keys()].filter((id) => !derived.has(id));
	const textChanged = inBoth.filter((id) => derived.get(id)?.text !== committed.get(id)?.text);
	const anchorLineChanged = inBoth.filter((id) => derived.get(id)?.anchor_line !== committed.get(id)?.anchor_line);
	const itemIdChanged = inBoth.filter((id) => derived.get(id)?.item_id !== committed.get(id)?.item_id);
	const invariants = {
		added: sorted(invariantsAdded),
		removed: sorted(invariantsRemoved),
		anchorTextChanged: sorted(anchorTextChanged)
	};
	const pieces = {
		added: sorted(piecesAdded),
		removed: sorted(piecesRemoved),
		textChanged: sorted(textChanged),
		anchorLineChanged: sorted(anchorLineChanged),
		itemIdChanged: sorted(itemIdChanged)
	};
	const q = (v: unknown) => JSON.stringify(v);
	const was = (id: string, f: string) =>
		`${q(committed.get(id)?.[f])} in limbs.ndjson, ${q(derived.get(id)?.[f])} in canon`;
	const how = [
		...invariants.added.map((id) => `${id}: in canon, ${q(fromCanon.get(id))}, and not in the roster`),
		...invariants.removed.map((id) => `${id}: in the roster, ${q(fromRoster.get(id))}, and not in canon`),
		...invariants.anchorTextChanged.map(
			(id) => `${id}: the roster's anchor_text ${q(fromRoster.get(id))} does not open canon's title ${q(fromCanon.get(id))}`
		),
		...pieces.added.map(
			(id) => `${id}: in canon at line ${q(derived.get(id)?.anchor_line)}, ${q(derived.get(id)?.text)}, and not in limbs.ndjson`
		),
		...pieces.removed.map((id) => `${id}: in limbs.ndjson, ${q(committed.get(id)?.text)}, and not in canon`),
		...pieces.textChanged.map((id) => `${id}: text ${was(id, 'text')}`),
		...pieces.anchorLineChanged.map((id) => `${id}: anchor_line ${was(id, 'anchor_line')}`),
		...pieces.itemIdChanged.map((id) => `${id}: item_id ${was(id, 'item_id')}`)
	];
	return { invariants, pieces, how };
}

type Difference = ReturnType<typeof canonDifference>;

/** The failure's message: every id that differs, and how. */
const report = (d: Difference): string =>
	['JPWB-DOC-003 and the committed checklist differ (D102):', ...d.how].join('\n');

/** The lists alone, without the message. */
const lists = (d: Difference) => ({ invariants: d.invariants, pieces: d.pieces });

const union = (a: readonly string[], b: readonly string[] = []): string[] => sorted(new Set([...a, ...b]));

/** HEAD's difference with a CONTROL's own effect joined to the lists it names: all a copy holding that one edit may give. */
const plus = (
	head: Difference,
	own: { invariants?: Partial<Difference['invariants']>; pieces?: Partial<Difference['pieces']> }
): ReturnType<typeof lists> => ({
	invariants: {
		added: union(head.invariants.added, own.invariants?.added),
		removed: union(head.invariants.removed, own.invariants?.removed),
		anchorTextChanged: union(head.invariants.anchorTextChanged, own.invariants?.anchorTextChanged)
	},
	pieces: {
		added: union(head.pieces.added, own.pieces?.added),
		removed: union(head.pieces.removed, own.pieces?.removed),
		textChanged: union(head.pieces.textChanged, own.pieces?.textChanged),
		anchorLineChanged: union(head.pieces.anchorLineChanged, own.pieces?.anchorLineChanged),
		itemIdChanged: union(head.pieces.itemIdChanged, own.pieces?.itemIdChanged)
	}
});

describe('W-3b — the checklist follows canon: its two lists derived again from JPWB-DOC-003 (D102)', () => {
	it("the canon invariants derived from JPWB-DOC-003 at HEAD are the roster's canon ids, none added and none removed, each roster anchor_text opening its title", () => {
		const d = canonDifference(ROOT);
		expect(d.invariants, report(d)).toEqual({ added: [], removed: [], anchorTextChanged: [] });
	});

	it('the pieces derived from JPWB-DOC-003 at HEAD by rule w3b-limb-split/1.0.0 are the committed pieces, id for id, and text, anchor_line and item_id for each', () => {
		const d = canonDifference(ROOT);
		expect(d.pieces, report(d)).toEqual({
			added: [],
			removed: [],
			textChanged: [],
			anchorLineChanged: [],
			itemIdChanged: []
		});
	});

	// ── THE CONTROLS, each on a copy of the catalog in a temporary folder (`readCatalog` takes a root) ──────────
	// Each asserts its OWN edit exactly and everything else RELATIVE to HEAD's own difference (facts §126, Q3), so
	// that when canon moves ahead of the checklist — D102's order: this test, then canon, then the pieces — only the
	// two tests above redden, and each copy's red is its edit alone. The removal is the one that reaches the two
	// "removed" directions: neither the changed statement nor the added invariant removes anything (Q4). The
	// unchanged copy shows that copying adds no difference of its own (Q4).
	// ⭐ AND TWO MORE, SO THAT NO COMPARISON STANDS WITHOUT A CONTROL (facts §128, Q2): a title changed in a copy
	// reaches the anchor comparison, which nothing above did; and a copy of the COMMITTED pieces with one `item_id`
	// altered reaches the item comparison, which no copy of canon can reach. The added invariant's moved line is
	// what reaches `anchor_line`.
	let copies = '';
	beforeAll(() => {
		copies = mkdtempSync(join(tmpdir(), 'jpwb-w3b-canon-'));
	});
	afterAll(() => {
		rmSync(copies, { recursive: true, force: true });
	});

	/** A copy of the catalog under `copies/<name>`, its lines edited; returns the copy's root. */
	const copyOf = (name: string, edit: (lines: readonly string[]) => string[]): string => {
		const root = join(copies, name);
		const path = join(root, CATALOG);
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, edit(readFileSync(join(ROOT, CATALOG), 'utf8').split('\n')).join('\n'));
		return root;
	};

	/** `lines` with the one line opening `opening` replaced: a CONTROL whose edit cannot land is red, never vacuous. */
	const withLine = (lines: readonly string[], opening: string, by: (line: string) => string[]): string[] => {
		const at = lines.flatMap((l, i) => (l.startsWith(opening) ? [i] : []));
		expect(at, `the catalog has one line opening ${opening}`).toHaveLength(1);
		const i = at[0]!;
		const replacement = by(lines[i]!);
		expect(replacement, `the CONTROL's edit changes the line opening ${opening}`).not.toEqual([lines[i]]);
		return [...lines.slice(0, i), ...replacement, ...lines.slice(i + 1)];
	};

	it("CONTROL — a statement changed in a copy of the catalog fails the comparison, naming the one piece it changes, and nothing beyond HEAD's difference", () => {
		const head = canonDifference(ROOT);
		const copy = canonDifference(
			copyOf('statement-changed', (lines) =>
				withLine(lines, '**LYR-1 · ', (l) => [l.replace('a Representation is not', 'a Representation is never')])
			)
		);
		expect(lists(copy)).toEqual(plus(head, { pieces: { textChanged: ['limb:LYR-1:2'] } }));
		expect(copy.how, 'the message says how the piece changed').toContain(
			'limb:LYR-1:2: text "a Representation is not the thing represented;" in limbs.ndjson, ' +
				'"a Representation is never the thing represented;" in canon'
		);
	});

	// AUT-2 is the catalog's last invariant, so a line put before its own moves its three pieces' anchors and no other.
	it("CONTROL — an invariant added to a copy of the catalog fails the comparison, naming its id, each piece it adds and each anchor it moves, and nothing beyond HEAD's difference", () => {
		const head = canonDifference(ROOT);
		const added =
			'**CTL-1 · A control invariant, added to a copy of the catalog.** ' +
			'Its first piece is long enough to stand alone; its second piece follows the semicolon.';
		const copy = canonDifference(
			copyOf('invariant-added', (lines) => withLine(lines, '**AUT-2 · ', (l) => [added, l]))
		);
		expect(lists(copy)).toEqual(
			plus(head, {
				invariants: { added: ['cap:invariant:inv-canon-ctl-1'] },
				pieces: {
					added: ['limb:CTL-1:1', 'limb:CTL-1:2'],
					anchorLineChanged: ['limb:AUT-2:1', 'limb:AUT-2:2', 'limb:AUT-2:3']
				}
			})
		);
	});

	// The line is blanked rather than deleted, so no other line moves and the removal is all the copy differs by.
	it("CONTROL — an invariant removed from a copy of the catalog fails the comparison, naming its id and each of its pieces, and nothing beyond HEAD's difference", () => {
		const head = canonDifference(ROOT);
		const copy = canonDifference(copyOf('invariant-removed', (lines) => withLine(lines, '**PER-11 · ', () => [''])));
		expect(lists(copy)).toEqual(
			plus(head, {
				invariants: { removed: ['cap:invariant:inv-canon-per-11'] },
				pieces: { removed: ['limb:PER-11:1', 'limb:PER-11:2'] }
			})
		);
	});

	it("CONTROL — an unchanged copy of the catalog gives exactly HEAD's difference", () => {
		expect(canonDifference(copyOf('unchanged', (lines) => [...lines]))).toEqual(canonDifference(ROOT));
	});

	// REL-4's roster anchor holds its whole title, closing `.**` included, so a reworded title no longer opens with it
	// (PER-12's, a 94-character span, would not do: a change past its span is the one the opening check cannot see).
	it("CONTROL — a title changed in a copy of the catalog fails the comparison, naming that invariant's anchor_text, and nothing beyond HEAD's difference", () => {
		const head = canonDifference(ROOT);
		const copy = canonDifference(
			copyOf('title-changed', (lines) =>
				withLine(lines, '**REL-4 · ', (l) => [
					l.replace('The traceability spine is continuous.**', 'The traceability spine is always continuous.**')
				])
			)
		);
		expect(lists(copy)).toEqual(plus(head, { invariants: { anchorTextChanged: ['cap:invariant:inv-canon-rel-4'] } }));
		expect(copy.how, 'the message says how the anchor differs').toContain(
			'cap:invariant:inv-canon-rel-4: the roster\'s anchor_text "**REL-4 · The traceability spine is continuous.**" ' +
				'does not open canon\'s title "**REL-4 · The traceability spine is always continuous.**"'
		);
	});

	// No edit of canon can change an `item_id`: a piece's id and its `item_id` come from one catalog entry. So this
	// CONTROL alters the COMMITTED side, a copy of the pieces, and reads canon as it stands. The altered id is one the
	// roster holds, the case the join test above ("every limb hangs off a roster id that exists") cannot see.
	it("CONTROL — an item_id changed in a copy of the committed pieces fails the comparison, naming that piece, and nothing beyond HEAD's difference", () => {
		const head = canonDifference(ROOT);
		const piece = 'limb:LYR-1:1';
		expect(
			limbs.filter((l) => String(l.id) === piece).map((l) => l.item_id),
			'the piece the CONTROL alters, as committed'
		).toEqual(['cap:invariant:inv-canon-lyr-1']);
		const altered = limbs.map((l) => (String(l.id) === piece ? { ...l, item_id: 'cap:invariant:inv-canon-lyr-2' } : l));
		const copy = canonDifference(ROOT, { pieces: altered });
		expect(lists(copy)).toEqual(plus(head, { pieces: { itemIdChanged: [piece] } }));
	});
});
