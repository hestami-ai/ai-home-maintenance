// THE UNICODE PIN (Design F 8.8, Appendix P): the general category of every code point, as THIS RUNTIME'S regular
// expressions read it. One definition, which `8.8 THE UNICODE DATA` reads under Node in its own process and imports
// again under Bun.
//
// ── WHY A PIN ON THE DATA, NOT ON A VERSION ─────────────────────────────────────────────────────────────────────────
// THE NET's bullets are classes of Unicode's general categories (`BULLET_HEAD` in `scripts/sonar/exceptions.ts`: S, Po,
// N, Pc, Co and Cn), and limit 24 names the ones that stop it (L, M, Ps, Pe, Pi, Pf). A runtime whose Unicode data
// differs reads them differently, and nothing else would say so. Its version string does not tell: Bun 1.3.14 reports
// `process.versions.unicode` "15.0" (its ICU, 73.2) while its regular expressions read Unicode 17.0 (U+10940, added in
// 17.0, is a letter there). So the categories themselves are read, through `\p{General_Category=…}`, and compared with
// the map Python's unicodedata 17.0.0 gives (`verif/unicode-categories.py`, kept beside the test, which prints the
// constants the test holds).
//
// A run is a maximal span of consecutive code points of one category, the surrogates breaking a span; each is written
// `<first>-<last>` in six upper-case hex digits. A category's digest is the sha256 of its runs, one per line; the whole
// map's is the sha256 of every run in code point order, written `<first> <last> <category>`, one per line.
import { createHash } from 'node:crypto';

/** Unicode's general categories but Cs: no well-formed string holds a surrogate, so the map leaves them out. */
export const CATEGORIES = [
	'Lu', 'Ll', 'Lt', 'Lm', 'Lo', 'Mn', 'Mc', 'Me', 'Nd', 'Nl', 'No', 'Pc', 'Pd', 'Ps', 'Pe', 'Pi', 'Pf', 'Po',
	'Sm', 'Sc', 'Sk', 'So', 'Zs', 'Zl', 'Zp', 'Cc', 'Cf', 'Co', 'Cn'
] as const;
export type Category = (typeof CATEGORIES)[number];

/** One run of the map: its first and last code point, and their category. */
export interface CategoryRun {
	readonly first: number;
	readonly last: number;
	readonly category: Category;
}

/** What the test compares: each category's count, its number of runs and its digest, and the whole map's digest. */
export interface CategorySummary {
	readonly categories: Readonly<Record<Category, { readonly count: number; readonly runs: number; readonly digest: string }>>;
	readonly codePoints: number;
	readonly runs: number;
	readonly whole: string;
}

/** The number of code points but the surrogates: U+0000 to U+10FFFF less U+D800 to U+DFFF. */
export const CODE_POINTS = 0x110000 - 0x800;

/**
 * The code points of `[from, to]` but the surrogates, in order, as one string. The map reads U+F800 to U+FBFF one code
 * point at a time instead (`ALONE`): Bun 1.3.14's regular expressions, in `u` and `v` mode, read a code unit of that
 * range followed by one of U+DC00 to U+DFFF or U+FC00 to U+FFFF as ONE character (as if it were a surrogate pair, its
 * value outside Unicode; the cause is JavaScriptCore's regular-expression JIT, WebKit bug 319651), so a string that held
 * them side by side would measure that decoding, not Unicode's data. On a runtime without the defect, the map is the same.
 */
function codePoints(from: number, to: number): string {
	const parts: string[] = [];
	const chunk: number[] = [];
	for (let cp = from; cp <= to; cp++) {
		if (cp === 0xd800) cp = 0xe000;
		if (cp > to) break;
		chunk.push(cp);
		if (chunk.length === 4096) {
			parts.push(String.fromCodePoint(...chunk));
			chunk.length = 0;
		}
	}
	parts.push(String.fromCodePoint(...chunk));
	return parts.join('');
}

/** The range read one code point at a time (see `codePoints`). */
const ALONE = { first: 0xf800, last: 0xfbff } as const;

/** The runs of one string for one category, `at` giving the code point that starts at each of its UTF-16 indexes. */
function runsOf(s: string, at: (i: number) => number, c: Category, re: RegExp, out: CategoryRun[]): void {
	for (const m of s.matchAll(re)) {
		let end = m.index + m[0].length - 1;
		const unit = s.charCodeAt(end);
		if (unit >= 0xdc00 && unit <= 0xdfff) end -= 1;
		const first = at(m.index);
		const last = at(end);
		if (last - first + 1 !== [...m[0]].length) throw new Error(`a run of ${c} at U+${hex(first)} crosses the surrogates`);
		out.push({ first, last, category: c });
	}
}

/** The class each category is read by: this runtime's `\p{General_Category=…}`, matching runs. */
export function categoryClass(c: Category): RegExp {
	return new RegExp(`\\p{General_Category=${c}}+`, 'gu');
}

/**
 * The map, as this runtime reads it: for each category, one pass of its class over U+0000 to U+F7FF, one over U+FC00
 * to U+10FFFF, and one over each code point of U+F800 to U+FBFF alone; the runs merged where a category's run goes on
 * from one piece to the next; then every run in code point order. Throws unless the runs cover each code point once.
 */
export function generalCategoryRuns(read: (c: Category) => RegExp = categoryClass): CategoryRun[] {
	const before = codePoints(0, ALONE.first - 1);
	const after = codePoints(ALONE.last + 1, 0x10ffff);
	const alone: string[] = [];
	for (let cp = ALONE.first; cp <= ALONE.last; cp++) alone.push(String.fromCodePoint(cp));
	const raw: CategoryRun[] = [];
	for (const c of CATEGORIES) {
		runsOf(before, (i) => (i < 0xd800 ? i : i + 0x800), c, read(c), raw);
		runsOf(after, (i) => (i < 0x400 ? ALONE.last + 1 + i : 0x10000 + (i - 0x400) / 2), c, read(c), raw);
		alone.forEach((s, k) => runsOf(s, () => ALONE.first + k, c, read(c), raw));
	}
	raw.sort((a, b) => a.first - b.first);
	const runs: CategoryRun[] = [];
	let next = 0;
	for (const r of raw) {
		if (next === 0xd800) next = 0xe000;
		if (r.first !== next) {
			throw new Error(
				r.first > next
					? `U+${hex(next)} is in no category this runtime reads`
					: `U+${hex(r.first)} is in two categories this runtime reads (${r.category} and another)`
			);
		}
		const prev = runs[runs.length - 1];
		if (prev !== undefined && prev.category === r.category && prev.last + 1 === r.first) runs[runs.length - 1] = { ...prev, last: r.last };
		else runs.push(r);
		next = r.last + 1;
	}
	if (next !== 0x110000) throw new Error(`U+${hex(next)} is in no category this runtime reads`);
	return runs;
}

function hex(cp: number): string {
	return cp.toString(16).toUpperCase().padStart(6, '0');
}

function sha256(text: string): string {
	return createHash('sha256').update(text, 'utf8').digest('hex');
}

/** The map's summary: each category's count, runs and digest (16 hex digits), and the whole map's digest. */
export function summarize(runs: readonly CategoryRun[]): CategorySummary {
	const categories = {} as Record<Category, { count: number; runs: number; digest: string }>;
	let codePoints = 0;
	for (const c of CATEGORIES) {
		const mine = runs.filter((r) => r.category === c);
		const count = mine.reduce((n, r) => n + r.last - r.first + 1, 0);
		codePoints += count;
		categories[c] = { count, runs: mine.length, digest: sha256(mine.map((r) => `${hex(r.first)}-${hex(r.last)}\n`).join('')).slice(0, 16) };
	}
	return { categories, codePoints, runs: runs.length, whole: sha256(runs.map((r) => `${hex(r.first)} ${hex(r.last)} ${r.category}\n`).join('')) };
}

/** The map with one code point moved to another category, its run split around it: the pin's CONTROL. */
export function withCategory(runs: readonly CategoryRun[], cp: number, category: Category): CategoryRun[] {
	const out: CategoryRun[] = [];
	for (const r of runs) {
		if (cp < r.first || cp > r.last) {
			out.push(r);
			continue;
		}
		if (r.first < cp) out.push({ first: r.first, last: cp - 1, category: r.category });
		out.push({ first: cp, last: cp, category });
		if (cp < r.last) out.push({ first: cp + 1, last: r.last, category: r.category });
	}
	return out;
}

/**
 * What differs between a summary and the pin: one line for each category whose count, runs or digest differs, then
 * the whole map's digest if it differs, each naming what this runtime reads and what the pin holds. Empty when they
 * agree.
 */
export function pinDifferences(here: CategorySummary, pin: CategorySummary): string[] {
	const out: string[] = [];
	for (const c of CATEGORIES) {
		const a = here.categories[c];
		const b = pin.categories[c];
		if (a.count !== b.count || a.runs !== b.runs || a.digest !== b.digest) {
			out.push(`${c}: ${a.count} code points in ${a.runs} runs (${a.digest}) here, ${b.count} in ${b.runs} runs (${b.digest}) in the pin`);
		}
	}
	if (here.whole !== pin.whole) out.push(`the whole map: ${here.whole.slice(0, 16)} here, ${pin.whole.slice(0, 16)} in the pin`);
	return out;
}
