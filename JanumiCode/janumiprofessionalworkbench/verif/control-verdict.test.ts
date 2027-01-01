// THE FIRST TEST ON THE GATE'S VERDICT LAYER — REG-F-165.
//
// ⚠ THERE WAS NONE, AND THAT IS THE FINDING RATHER THAN THE PREAMBLE. `scripts/mutants/run.ts` has ZERO exports
// and executes on import, so `controlVerdict`, `compileVerdict` and `pkgOf` were unreachable by any suite. The
// mutation ledger cannot mutate what nothing observes, so the layer deciding what every OTHER verdict means was
// the one layer with no test on it — and it stayed that way because a script's decision logic is invisible to
// testing by default, not because anyone decided it was safe.
//
// What that cost, concretely: `gradeControl`'s empty-report arm. A control run that EXITED NON-ZERO and wrote a
// report naming NO failing test file was graded CONTROL_HELD — a non-measurement scored as a pass — sitting one
// line below the arm written to refuse exactly that. `failedFiles` distinguishes a MISSING report (`undefined`)
// from NO FAILURES (`[]`) and its comment records that conflating them would be *"a fail-OPEN hole in the fix for
// a fail-open hole"*. The present-but-empty report is the THIRD case, and it took the hold path.
//
// ⚠ FIXTURES, NOT THE REAL LEDGER, AND FOR REG-F-122's REASON. The failing arms cannot occur while the harness is
// healthy, so a test over real runs could never enter the branches it exists to prove. The inputs here are exactly
// what the runner observed at the call site — which is why `gradeControl` had to be made pure to be testable.
import { describe, expect, it } from 'vitest';
import { DECLARED_MUTANTS, isHistory } from '../scripts/mutants/ledger.js';
import { gradeControl, gradeNamedVictim, historyVerdict, nonCompletion } from '../scripts/mutants/verdict.js';

const WHY = 'SURVIVAL IS THE FINDING — this branch is dead and its deadness is the record.';

describe('REG-F-165 — a control is graded on a DIFFERENCE, and a non-measurement is never a hold', () => {
	it('a passing run HOLDS, and carries the entry own rationale', () => {
		const g = gradeControl(true, undefined, undefined, WHY);
		expect(g.verdict).toBe('CONTROL_HELD');
		expect(g.detail).toContain('SURVIVAL IS THE FINDING');
	});

	it('a failed run with NO REPORT is INCONCLUSIVE — there is no difference to take', () => {
		const g = gradeControl(false, undefined, [], WHY);
		expect(g.verdict).toBe('INCONCLUSIVE');
		expect(g.detail).toContain('wrote no report');
	});

	// ⚠ THE ARM THIS FILE EXISTS FOR. Non-zero exit, report present, nothing named. Something failed and no test
	// file owns it — a setup throw, an unhandled rejection, a worker crash, a config error. The failure is REAL and
	// UNATTRIBUTED, so the one conclusion unavailable is that the control held.
	it('a failed run whose report names NOTHING is INCONCLUSIVE, not held', () => {
		const g = gradeControl(false, [], [], WHY);
		expect(
			g.verdict,
			'an unattributed failure graded as a hold is a non-measurement scored as a pass'
		).toBe('INCONCLUSIVE');
		expect(g.detail).toContain('names NO failing test file');
	});

	it('a failed run whose reds were ALREADY red HOLDS on the difference, and discloses the baseline', () => {
		const g = gradeControl(false, ['a.test.ts'], ['a.test.ts'], WHY);
		expect(g.verdict).toBe('CONTROL_HELD');
		expect(g.detail, 'the weaker claim must not read as the stronger one').toContain('1 suite(s) already red');
	});

	it('a GENUINELY new red is SURVIVED, and NAMES what reddened', () => {
		const g = gradeControl(false, ['a.test.ts', 'b.test.ts'], ['a.test.ts'], WHY);
		expect(g.verdict).toBe('SURVIVED');
		expect(g.detail).toContain('b.test.ts');
		expect(g.detail).toContain('NEWLY reddened 1 suite(s)');
	});

	// ⚠ THE DETAIL MAY NOT STATE A CAUSE IT DID NOT MEASURE — `measured.ts`'s whole reason for existing, which had
	// survived in the detail string of the arm that reports it. Only ONE of the nine controls edits prose; the rest
	// mutate live code or checked data, so "the prose-only edit … something asserts on prose" was a cause asserted
	// about eight mutants that do not touch prose at all.
	it('CONTROL — the SURVIVED detail names the evidence and does NOT assert a cause', () => {
		const g = gradeControl(false, ['x.test.ts'], [], WHY);
		expect(g.detail, 'a cause the runner never measured').not.toContain('prose');
		expect(g.detail, 'the evidence it DID observe').toContain('x.test.ts');
	});

	// CONTROL — the assertions above are all satisfied by a function that returns INCONCLUSIVE for everything,
	// which would block the gate permanently while looking rigorous. This holds the discriminating half: the
	// three NON-inconclusive arms must remain reachable, so a future tightening cannot quietly swallow them.
	it('CONTROL — HELD and SURVIVED are both still reachable, so the tightening did not swallow them', () => {
		const verdicts = new Set([
			gradeControl(true, undefined, undefined, WHY).verdict,
			gradeControl(false, ['a.test.ts'], ['a.test.ts'], WHY).verdict,
			gradeControl(false, ['b.test.ts'], [], WHY).verdict
		]);
		expect([...verdicts].sort((x, y) => x.localeCompare(y))).toEqual(['CONTROL_HELD', 'SURVIVED']);
	});
});
// ── REG-F-168: A PROCESS THAT NEVER REPORTED A TEST RESULT IS NOT A KILL ────────────────────────────────────
//
// The runner read exactly ONE field of the spawn result — `status` — and treated every non-zero value as proof
// the mutation was caught. `spawnSync` reports three other outcomes through fields it never looked at: a child
// killed by a SIGNAL, a spawn that ERRORED, and `status: null` where there is no exit code at all. All three
// arrived at `run.status === 0 ? SURVIVED : KILLED` and came out KILLED — the gate stating a finding about a
// guard on the strength of a process that never ran a test to completion.
describe('REG-F-168 — a non-completion is a non-measurement, never a kill', () => {
	it('a normal exit — zero or non-zero — is a COMPLETION, so the verdict arms may read it', () => {
		expect(nonCompletion({ status: 0, signal: null })).toBeNull();
		expect(nonCompletion({ status: 1, signal: null })).toBeNull();
	});

	it('a child KILLED BY A SIGNAL is not a test result', () => {
		const why = nonCompletion({ status: null, signal: 'SIGTERM' });
		expect(why).toContain('SIGTERM');
		expect(why, 'the reason must say no verdict is available').toContain('no verdict');
	});

	it('a spawn that ERRORED is not a test result, and the reason names the error', () => {
		const why = nonCompletion({
			status: null,
			signal: null,
			error: Object.assign(new Error('stdout maxBuffer length exceeded'), { name: 'ENOBUFS' })
		});
		expect(why).toContain('ENOBUFS');
		expect(why).toContain('maxBuffer');
	});

	it('a null status with no signal and no error is still a non-completion', () => {
		expect(nonCompletion({ status: null, signal: null })).toContain('no exit status');
	});

	// ⚠ THE CASE THAT IS NOT HYPOTHETICAL ON THIS RUNTIME, AND THE ONE THIS PREDICATE CANNOT CATCH. MEASURED
	// 2026-08-14 under Bun with the runner's exact `sh()` options: a child that EXITED 0 having written
	// 1,048,577 bytes is reported as `{ status: 1, signal: null, error: undefined, stdout: '' }` — a PASSING
	// suite, reported as a failure, with the evidence buffer emptied. It is a well-formed completion by every
	// field available, so NOTHING here can distinguish it.
	//
	// ⚠ AND THE OBVIOUS FIX DOES NOT WORK — I DROVE IT. `maxBuffer: 64MB` at the spawn seam changed nothing:
	// `shell: true` is the cause, and the knob cannot reach it (all four combinations measured at the seam in
	// run.ts). Under `shell: false` the same overrun surfaces as ENOBUFS, which the predicate above DOES catch —
	// so the shell wrapper is precisely what erases the evidence. The residual case is UNGUARDED today and is
	// pinned here as a case rather than described as fixed.
	it('CONTROL — the measured Bun truncation shape looks like a COMPLETION, which is why maxBuffer is the fix', () => {
		expect(
			nonCompletion({ status: 1, signal: null }),
			'if this ever became non-null, the predicate would be guessing rather than reading'
		).toBeNull();
	});

	// CONTROL — every assertion above is satisfied by a predicate that returns a string for everything, which
	// would turn every mutant INCONCLUSIVE and block the gate forever while looking rigorous. This holds the
	// discriminating half: the ordinary completions must stay null.
	it('CONTROL — it does not refuse everything: ordinary completions remain measurable', () => {
		const completions = [0, 1, 2, 137].map((status) => nonCompletion({ status, signal: null }));
		expect(completions).toEqual([null, null, null, null]);
	});
});
// ── REG-F-171: THE KILL ARM IS GRADED ON A DIFFERENCE, LIKE THE CONTROLS ALWAYS WERE ────────────────────────
//
// `run.ts` said, of CONTROLS: "The exit status cannot answer 'did this mutation redden anything'; the DIFFERENCE
// against the unmutated baseline can, and it is the only question actually being asked." The line immediately
// below it graded 193 named-victim mutants on `run.status === 0` alone.
//
// The cost was measured rather than feared: those 193 ride on 70 DISTINCT victim files, thirteen of them on
// `execrem-wp12-skip-authorization.test.ts`. One unrelated red there converted THIRTEEN mutants to KILLED, each
// recorded as a guard proven by evidence that had nothing to do with it.
describe('REG-F-171 — a red that follows a red attributes nothing', () => {
	const OUT = 'FAIL packages/x/y.test.ts > the guard refuses';

	it('green before, red after — the kill is ATTRIBUTED', () => {
		const g = gradeNamedVictim(true, false, 'v.test.ts', OUT);
		expect(g.verdict).toBe('KILLED');
		expect(g.detail, 'the observed output, not a restatement').toBe(OUT);
	});

	it('green before, green after — the guard is UNTESTED, which still blocks', () => {
		expect(gradeNamedVictim(true, true, 'v.test.ts', 'no failures').verdict).toBe('SURVIVED');
	});

	// ⚠ THE ARM THIS ENTRY EXISTS FOR, AND THE ONE THAT USED TO READ AS PROOF.
	it('RED before — INCONCLUSIVE, never KILLED, and the reason names the victim', () => {
		const g = gradeNamedVictim(false, false, 'execrem-wp12-skip-authorization.test.ts', OUT);
		expect(g.verdict, 'a kill measured against a red baseline is not evidence').toBe('INCONCLUSIVE');
		expect(g.detail).toContain('ALREADY RED');
		expect(g.detail).toContain('execrem-wp12-skip-authorization.test.ts');
	});

	// A red baseline blocks EITHER WAY: if the suite was already failing, a pass afterwards says nothing either.
	it('RED before and green after is ALSO inconclusive, not a survival', () => {
		expect(gradeNamedVictim(false, true, 'v.test.ts', 'x').verdict).toBe('INCONCLUSIVE');
	});

	// CONTROL — every assertion above is satisfied by a function returning INCONCLUSIVE for everything, which
	// would block the gate permanently while looking rigorous. This holds the discriminating half: on a GREEN
	// baseline both real verdicts must still be reachable, so the tightening did not swallow them.
	it('CONTROL — on a green baseline, KILLED and SURVIVED are both still reachable', () => {
		const verdicts = [
			gradeNamedVictim(true, false, 'v', 'x').verdict,
			gradeNamedVictim(true, true, 'v', 'x').verdict
		];
		expect(verdicts).toEqual(['KILLED', 'SURVIVED']);
	});

	// CONTROL — the detail on a real verdict must be the OBSERVED OUTPUT and must not assert a cause, which is
	// `measured.ts`'s standing rule and the one the control path broke (REG-F-165).
	it('CONTROL — a real verdict reports what was observed and asserts no cause', () => {
		for (const passed of [true, false]) {
			const d = gradeNamedVictim(true, passed, 'v', OUT).detail;
			expect(d).toBe(OUT);
			expect(d).not.toContain('because');
		}
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D107; the lead's ruling 198 (`l17c/l17c-facts.md` §8.588). THE FOUR HISTORY
// VERDICTS, moved out of `run.ts` into `historyVerdict` so a test reaches them. A CONTROL: its assertions are the runner's
// verdicts, which the move leaves unchanged, so they hold by design on the code at its parent, where a red would come only
// from the function's absence. The ledger's mutants of each verdict show it able to fail, and so does the one of
// `isHistory`'s clause for defensive evidence, which the last two tests read against the runner's verdicts.
const HISTORY_FIELDS = ['supersededBy', 'duplicateOf', 'abolishedBy', 'defensiveEvidenceBy'] as const;
const HISTORY_ORDER = ['RETIRED', 'DUPLICATE', 'ABOLISHED', 'DEFENSIVE_EVIDENCE'] as const;

describe('⭐⭐ L17c-7 (design D107; the lead’s ruling 198) — the four history verdicts, decided before anything is applied', () => {
	it('a superseded declaration is RETIRED, its detail naming the entry it was superseded by', () => {
		expect(historyVerdict({ supersededBy: 'X-M1 — the guard moved to y.ts' })).toEqual({
			verdict: 'RETIRED',
			detail: 'superseded by X-M1'
		});
	});

	it('a duplicate declaration is DUPLICATE, its detail naming the entry it copies', () => {
		expect(historyVerdict({ duplicateOf: 'X-M2 — the same mutation' })).toEqual({
			verdict: 'DUPLICATE',
			detail: 'same mutation as X-M2'
		});
	});

	it('an abolished declaration is ABOLISHED, its detail naming the ruling', () => {
		expect(historyVerdict({ abolishedBy: 'REG-D-070 — the property it guarded removed' })).toEqual({
			verdict: 'ABOLISHED',
			detail: 'abolished by REG-D-070'
		});
	});

	it('a declaration kept as defensive evidence is DEFENSIVE_EVIDENCE, its detail naming the decision', () => {
		expect(historyVerdict({ defensiveEvidenceBy: 'REG-D-070 — l17c-facts.md §8.203' })).toEqual({
			verdict: 'DEFENSIVE_EVIDENCE',
			detail: 'defensive evidence under REG-D-070'
		});
	});

	it('a declaration with no history field is given no verdict: the runner applies it and measures it', () => {
		expect(historyVerdict({})).toBeNull();
	});

	it('for each combination of the four fields, the first in the runner’s order decides, and isHistory agrees', () => {
		const plain = DECLARED_MUTANTS.find((m) => !isHistory(m))!;
		for (let mask = 0; mask < 16; mask++) {
			const fields = Object.fromEntries(
				HISTORY_FIELDS.filter((_, i) => (mask & (1 << i)) !== 0).map((field) => [field, 'REG-D-070 — l17c-facts.md §8.203'])
			);
			const first = HISTORY_FIELDS.findIndex((_, i) => (mask & (1 << i)) !== 0);
			const label = Object.keys(fields).join(' + ') || 'no field';
			expect.soft(historyVerdict(fields)?.verdict ?? null, label).toBe(first < 0 ? null : HISTORY_ORDER[first]);
			expect.soft(isHistory({ ...plain, ...fields }), label).toBe(first >= 0);
		}
	});

	it('on every declaration of the real ledger, the runner gives a history verdict exactly where isHistory keeps it out of measurement', () => {
		const disagree = DECLARED_MUTANTS.filter((m) => (historyVerdict(m) !== null) !== isHistory(m)).map((m) => m.id);
		expect(disagree).toEqual([]);
	});
});
