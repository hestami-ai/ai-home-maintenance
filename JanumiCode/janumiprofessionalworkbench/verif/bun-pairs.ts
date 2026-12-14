// THE PAIRS AN ENGINE READS AS ONE (Design F 8.8, Appendix P: Bun reads a pair as one; the lead's answers-29, 3): which
// pairs of UTF-16 code units this runtime's regular expressions read as one character in `u` mode, and whether the
// refusal covers each. One definition, which `8.8 EVERY PAIR BUN READS AS ONE IS REFUSED` runs under Node in its own
// process and again under Bun.
//
// ── WHY ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Bun 1.3.14's regular expressions, in `u` and `v` mode, read a code unit of U+F800 to U+FBFF, or a lone lead
// surrogate, followed by one of U+DC00 to U+DFFF or U+FC00 to U+FFFF, as ONE character, its value outside Unicode; Node
// reads only a true surrogate pair as one. The cause is JavaScriptCore's regular-expression JIT (WebKit bug 319651,
// fixed upstream; Bun's pull request 40231 says Bun 1.3.13 and 1.3.14 are affected, and its bytecode interpreter is
// not). The check and the sweep refuse each text from outside the program that holds such a unit before any such
// expression reads it (`bunMisreadUnits` in `scripts/sonar/runner-core.cjs`, one definition). This measures the engine
// itself: every pair it reads as one must be a true surrogate pair, or hold a unit the refusal names. A Bun that joined
// a pair the refusal does not cover turns the test red; a Bun that stopped joining leaves it green. Under Node it is
// green trivially, since Node joins no other pair: it guards through its Bun run. It asserts no defect: on a Bun
// without it, as on Node, only the true pairs are read as one, and it is green.
import { createRequire } from 'node:module';

type Core = typeof import('../scripts/sonar/runner-core.cjs');
const core = createRequire(import.meta.url)('../scripts/sonar/runner-core.cjs') as Core;

/** The code units from `from` to `to`, both in. */
function unitsFrom(from: number, to: number): number[] {
	return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

/** The full product's leads (answers-29, 3): every lead surrogate and every unit of U+F800 to U+FBFF. */
const PRODUCT_LEADS = [...unitsFrom(0xd800, 0xdbff), ...unitsFrom(0xf800, 0xfbff)];
/** Its trails: every trail surrogate and every unit of U+FC00 to U+FFFF (4,194,304 pairs with the leads). */
const PRODUCT_TRAILS = [...unitsFrom(0xdc00, 0xdfff), ...unitsFrom(0xfc00, 0xffff)];
/** Every other lead but the surrogates: 62,464 code units. */
const OTHER_LEADS = unitsFrom(0, 0xffff).filter((u) => (u < 0xd800 || u > 0xdfff) && (u < 0xf800 || u > 0xfbff));
/** Their trails: every 64th code unit, and the four ends that are not multiples of 64 (U+DBFF, U+DFFF, U+FBFF, U+FFFF): 1,028. */
const SAMPLED_TRAILS = [...unitsFrom(0, 1023).map((i) => i * 64), 0xdbff, 0xdfff, 0xfbff, 0xffff];

/** A string the engine reads as one character, whole. */
const ONE = /^.$/su;

/** The most uncovered pairs a reading names; it counts them all. */
const NAMED = 10;

/** What this runtime reads as one, of the pairs above. */
export interface PairsRead {
	/** The pairs read: 68,407,296, or the measure missed some. */
	readonly pairs: number;
	/** The true surrogate pairs read as one: all 1,048,576, or the measure is blind. */
	readonly truePairs: number;
	/** The other pairs read as one that hold a unit the refusal names. */
	readonly refused: number;
	/** The other pairs read as one that hold none: 0, or the refusal is incomplete. */
	readonly uncovered: number;
	/** The first of them, each `U+XXXX U+YYYY`. */
	readonly named: readonly string[];
}

/** A code unit as a red names it: `U+` and four hex digits. */
function unitName(u: number): string {
	return `U+${u.toString(16).toUpperCase().padStart(4, '0')}`;
}

interface Tally {
	pairs: number;
	truePairs: number;
	refused: number;
	uncovered: number;
	named: string[];
}

/** Each pair of `leads` and `trails` that this runtime reads as one, counted into `t`. */
function readPairs(leads: readonly number[], trails: readonly number[], t: Tally): void {
	for (const lead of leads) {
		for (const trail of trails) {
			t.pairs += 1;
			const pair = String.fromCharCode(lead, trail);
			if (!ONE.test(pair)) continue;
			if (lead >= 0xd800 && lead <= 0xdbff && trail >= 0xdc00 && trail <= 0xdfff) t.truePairs += 1;
			else if (core.bunMisreadUnits(pair).length > 0) t.refused += 1;
			else {
				t.uncovered += 1;
				if (t.named.length < NAMED) t.named.push(`${unitName(lead)} ${unitName(trail)}`);
			}
		}
	}
}

/** The pairs this runtime reads as one: the full product, then every other lead against the sampled trails. */
export function pairsReadAsOne(): PairsRead {
	const t: Tally = { pairs: 0, truePairs: 0, refused: 0, uncovered: 0, named: [] };
	readPairs(PRODUCT_LEADS, PRODUCT_TRAILS, t);
	readPairs(OTHER_LEADS, SAMPLED_TRAILS, t);
	return t;
}
