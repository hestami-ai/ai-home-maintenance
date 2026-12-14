// BUN'S UNICODE DATA (Design F 8.8, Appendix P: Bun's Unicode data; the lead's answers-34, 4, answers-35, 2 and
// answers-36, 1): what this runtime's Unicode data gives through the folds S4's code applies to outside text, and what
// its regular expressions match through the readers of Unicode data the check reaches. One definition, which the tests
// run under Node in their own process and import again under Bun.
//
// ── WHY ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Bun 1.3.14 carries ICU 73.2, whose data is Unicode 15.0; Node v24.22.3 carries ICU 78.3, Unicode 17.0. `normalize`,
// `toLowerCase` and `toUpperCase` read ICU's data, so the check, which the operator runs on Bun, could fold a text
// otherwise than the gate's tests, which run on Node. The refusal's second kind (`bunFoldedPoints` in
// `scripts/sonar/runner-core.cjs`) refuses each code point of a fixed list before any fold reads it. This module
// computes, under the runtime that runs it, what that list is computed from (`foldData`), and from two runtimes'
// readings the set itself (`foldedSet`), so that `8.8 BUN'S UNICODE DATA` can assert that the list is the set: a
// runtime whose data changes turns it red. Its limit: each code point is read alone, and the two contexts the folds
// read, the final sigma's and canonical composition and order, through the sigma probes, the composites and the two
// probes of the combining class. It also gives what `8.8 REFERENCES ARE THE ONLY WAY IN` reads (`rangeWriters`: no
// fold writes a unit of U+F800 to U+FBFF), and what `8.8 THE PROPERTY ESCAPES AND CASE-BLIND EXPRESSIONS READ ALIKE`
// reads (`readerSets`): what each property escape, each reader of white space and each case-blind letter the check
// reaches matches, and the names' search's case-blind pairs.

/** The folds, by name: the four normal forms, the two case maps, and two probes of the canonical combining class. */
export const FOLD_NAMES = ['NFKC', 'NFC', 'NFKD', 'NFD', 'lower', 'upper', 'cccAfter345', 'cccBefore334'] as const;
export type FoldName = (typeof FOLD_NAMES)[number];

/** Code points as runs, each its first and its last, both in. */
export type Ranges = readonly (readonly [number, number])[];

/** A primary composite and its NFD, as the runtime that found it gives it. */
export type Composite = readonly [number, string];

/** What `foldData` reads under one runtime. */
export interface FoldData {
	readonly runtime: string;
	/** Each fold's output for each code point but the surrogates where it is not the code point itself (a probe's: not the probe's own text), keyed by the code point. */
	readonly folds: { readonly [F in FoldName]: Readonly<Record<string, string>> };
	/** The code points that, standing between `A` and a capital sigma, make its lower case final. */
	readonly sigmaBefore: Ranges;
	/** The code points that, standing after `A` and a capital sigma, make its lower case final. */
	readonly sigmaAfter: Ranges;
	/** This runtime's primary composites: each code point whose NFD is not itself and composes back to it. */
	readonly composites: readonly Composite[];
	/** For each composite it was given (another runtime's), whether this runtime's NFC of its NFD is it, and whether this runtime's NFKC of its NFD is its NFKC. */
	readonly composed: readonly (readonly [number, boolean, boolean])[];
}

const MAX = 0x10ffff;
const ch = (n: number): string => String.fromCodePoint(n);
/** U+0345, which NFD orders after a mark of class 230 or less; and U+0334, a mark of class 1. */
const IOTA = ch(0x345);
const TILDE_OVERLAY = ch(0x334);
const SIGMA = ch(0x3a3);
const FINAL_SIGMA = ch(0x3c2);

/** Each fold as a function of one code point's text, and what it gives where it changes nothing. */
const FOLDS: { readonly [F in FoldName]: { readonly fold: (s: string) => string; readonly same: (s: string) => string } } = {
	NFKC: { fold: (s) => s.normalize('NFKC'), same: (s) => s },
	NFC: { fold: (s) => s.normalize('NFC'), same: (s) => s },
	NFKD: { fold: (s) => s.normalize('NFKD'), same: (s) => s },
	NFD: { fold: (s) => s.normalize('NFD'), same: (s) => s },
	lower: { fold: (s) => s.toLowerCase(), same: (s) => s },
	upper: { fold: (s) => s.toUpperCase(), same: (s) => s },
	cccAfter345: { fold: (s) => `${IOTA}${s}`.normalize('NFD'), same: (s) => `${IOTA}${s}` },
	cccBefore334: { fold: (s) => `${s}${TILDE_OVERLAY}`.normalize('NFD'), same: (s) => `${s}${TILDE_OVERLAY}` }
};

const isSurrogate = (n: number): boolean => n >= 0xd800 && n <= 0xdfff;

/** The runtime this runs under, as a red names it. */
export function runtimeName(): string {
	const bun = (globalThis as { Bun?: { version: string } }).Bun;
	return bun === undefined ? `node ${process.version}` : `bun ${bun.version}`;
}

/** `cps`, sorted, as runs. */
export function asRanges(cps: Iterable<number>): [number, number][] {
	const out: [number, number][] = [];
	for (const c of [...cps].sort((a, b) => a - b)) {
		const last = out.at(-1);
		if (last !== undefined && last[1] === c - 1) last[1] = c;
		else if (last === undefined || last[1] < c) out.push([c, c]);
	}
	return out;
}

/** Every code point of `ranges`. */
export function codePointsOf(ranges: Ranges): number[] {
	return ranges.flatMap(([from, to]) => Array.from({ length: to - from + 1 }, (_, i) => from + i));
}

/** The code points from U+0000 to U+10FFFF (a surrogate as its lone unit, unless `surrogates` is false) for which `test` holds, as runs. */
function rangesWhere(test: (s: string) => boolean, surrogates = true): [number, number][] {
	const out: [number, number][] = [];
	let from = -1;
	for (let c = 0; c <= MAX + 1; c++) {
		const hit = c <= MAX && (surrogates || !isSurrogate(c)) && test(ch(c));
		if (hit && from < 0) from = c;
		if (!hit && from >= 0) {
			out.push([from, c - 1]);
			from = -1;
		}
	}
	return out;
}

/** Each fold's output for every code point but the surrogates, where it is not the code point itself. */
function foldsOf(): FoldData['folds'] {
	const out = {} as Record<FoldName, Record<string, string>>;
	for (const name of FOLD_NAMES) {
		const { fold, same } = FOLDS[name];
		const m: Record<string, string> = {};
		for (let c = 0; c <= MAX; c++) {
			if (isSurrogate(c)) continue;
			const s = ch(c);
			const r = fold(s);
			if (r !== same(s)) m[c] = r;
		}
		out[name] = m;
	}
	return out;
}

/** What this runtime's Unicode data gives (`FoldData`), `given` another runtime's composites, which it composes again. */
export function foldData(given: readonly Composite[] = []): FoldData {
	const folds = foldsOf();
	const composites: Composite[] = Object.entries(folds.NFD)
		.map(([c, d]): Composite => [Number(c), d])
		.filter(([c, d]) => d.normalize('NFC') === ch(c));
	return {
		runtime: runtimeName(),
		folds,
		sigmaBefore: rangesWhere((s) => `A${s}${SIGMA}`.toLowerCase().endsWith(FINAL_SIGMA), false),
		sigmaAfter: rangesWhere((s) => `A${SIGMA}${s}`.toLowerCase().charAt(1) === FINAL_SIGMA, false),
		composites,
		composed: given.map(([c, d]) => [c, d.normalize('NFC') === ch(c), d.normalize('NFKC') === ch(c).normalize('NFKC')])
	};
}

/** How the folded set is made, part by part, so that a red or a report can say where they overlap (the lead's answers-36, 1 (a)). */
export interface FoldedParts {
	/** The code points whose output of some fold differs. */
	readonly folds: number;
	/** The code points whose final-sigma context differs, before or after. */
	readonly sigma: number;
	/** Of `sigma`, those among `folds`. */
	readonly sigmaInFolds: number;
	/** The first code points of the decompositions of the composites the runtimes compose differently. */
	readonly starters: number;
	/** Of `starters`, those among `folds`. */
	readonly startersInFolds: number;
	/** Of `starters`, those among `sigma` and not among `folds`. */
	readonly startersInSigma: number;
	/** The code points the closure adds: a fold of each writes one already in the set. */
	readonly closure: number;
}

/** The set, and its parts. */
export interface FoldedSet {
	readonly codePoints: readonly number[];
	readonly parts: FoldedParts;
}

/** The code points in one of `a` and `b` and not the other. */
function symmetricDifference(a: Ranges, b: Ranges): number[] {
	const sa = new Set(codePointsOf(a));
	const sb = new Set(codePointsOf(b));
	return [...[...sa].filter((c) => !sb.has(c)), ...[...sb].filter((c) => !sa.has(c))];
}

/** The code points whose output of some fold differs between `a` and `b`. */
function foldsDiffering(a: FoldData, b: FoldData): Set<number> {
	const out = new Set<number>();
	for (const name of FOLD_NAMES) {
		const ma = a.folds[name];
		const mb = b.folds[name];
		for (const k of new Set([...Object.keys(ma), ...Object.keys(mb)])) if (ma[k] !== mb[k]) out.add(Number(k));
	}
	return out;
}

/** The code points a fold (not a probe) of either runtime's writes into `list` from outside it, added until none is: how many it added. */
function close(list: Set<number>, data: readonly FoldData[]): number {
	let added = 0;
	for (;;) {
		const now = new Set<number>();
		for (const d of data) {
			for (const name of FOLD_NAMES) {
				if (name.startsWith('ccc')) continue;
				for (const [k, out] of Object.entries(d.folds[name])) {
					const c = Number(k);
					if (!list.has(c) && [...out].some((x) => list.has(x.codePointAt(0) ?? -1))) now.add(c);
				}
			}
		}
		if (now.size === 0) return added;
		for (const c of now) list.add(c);
		added += now.size;
	}
}

/**
 * The code points whose folds `node`'s data and `bun`'s give differently: each whose output of a fold differs; each
 * whose final-sigma context differs; the first code point of the decomposition of each of `node`'s composites that
 * `bun` composes differently (`bun` read with `node.composites` given); then closed under the folds of both.
 */
export function foldedSet(node: FoldData, bun: FoldData): FoldedSet {
	const folds = foldsDiffering(node, bun);
	const sigma = new Set([...symmetricDifference(node.sigmaBefore, bun.sigmaBefore), ...symmetricDifference(node.sigmaAfter, bun.sigmaAfter)]);
	const nfd = new Map(node.composites);
	const starters = new Set(
		bun.composed.filter(([, nfc, nfkc]) => !nfc || !nfkc).map(([c]) => (nfd.get(c) ?? ch(c)).codePointAt(0) ?? c)
	);
	const list = new Set([...folds, ...sigma, ...starters]);
	const closure = close(list, [node, bun]);
	return {
		codePoints: [...list].sort((a, b) => a - b),
		parts: {
			folds: folds.size,
			sigma: sigma.size,
			sigmaInFolds: [...sigma].filter((c) => folds.has(c)).length,
			starters: starters.size,
			startersInFolds: [...starters].filter((c) => folds.has(c)).length,
			startersInSigma: [...starters].filter((c) => !folds.has(c) && sigma.has(c)).length,
			closure
		}
	};
}

/** A code point as a red names it: `U+` and four hex digits or more. */
export function codePointName(n: number): string {
	return `U+${n.toString(16).toUpperCase().padStart(4, '0')}`;
}

/** How `computed` and `listed` differ: each code point in one and not the other, named, at most `most` of each. */
export function setDifferences(computed: readonly number[], listed: Ranges, most = 20): string[] {
	const c = new Set(computed);
	const l = new Set(codePointsOf(listed));
	const extra = [...c].filter((x) => !l.has(x));
	const missing = [...l].filter((x) => !c.has(x));
	const named = (xs: number[]): string => `${xs.slice(0, most).map(codePointName).join(' ')}${xs.length > most ? ` and ${xs.length - most} more` : ''}`;
	return [
		...(extra.length > 0 ? [`computed, not listed (${extra.length}): ${named(extra)}`] : []),
		...(missing.length > 0 ? [`listed, not computed (${missing.length}): ${named(missing)}`] : [])
	];
}

/** Whether `text` holds a code unit of U+F800 to U+FBFF. */
function holdsRangeUnit(text: string): boolean {
	for (let i = 0; i < text.length; i++) {
		const u = text.charCodeAt(i);
		if (u >= 0xf800 && u <= 0xfbff) return true;
	}
	return false;
}

/**
 * What `8.8 REFERENCES ARE THE ONLY WAY IN` reads (the lead's answers-34, 4 (4)): each code point outside U+F800 to
 * U+FBFF whose NFKC, NFC, lower case or upper case holds a unit in that range, and each code point in the range that is
 * a primary composite, which a composition could make. None, or a fold is a way in that no reference is.
 */
export function rangeWriters(d: FoldData): string[] {
	const out: string[] = [];
	for (const name of ['NFKC', 'NFC', 'lower', 'upper'] as const) {
		for (const [k, r] of Object.entries(d.folds[name])) {
			const c = Number(k);
			if ((c < 0xf800 || c > 0xfbff) && holdsRangeUnit(r)) out.push(`${name} of ${codePointName(c)} writes ${[...r].map((x) => codePointName(x.codePointAt(0) ?? 0)).join(' ')}`);
		}
	}
	for (const [c] of d.composites) if (c >= 0xf800 && c <= 0xfbff) out.push(`${codePointName(c)} is a primary composite`);
	return out;
}

/** The case maps' finding (Appendix P, (b)): each code point whose lower or upper case differs between `a` and `b` that is ASCII, or whose case under either holds an ASCII character. None, or a case map of ASCII text could read otherwise. */
export function caseMapFinding(a: FoldData, b: FoldData): { readonly differ: number; readonly ascii: string[] } {
	const differing = new Set<number>();
	for (const name of ['lower', 'upper'] as const) {
		for (const k of new Set([...Object.keys(a.folds[name]), ...Object.keys(b.folds[name])])) if (a.folds[name][k] !== b.folds[name][k]) differing.add(Number(k));
	}
	const ascii = [...differing]
		.filter((c) => c < 0x80 || [a, b].some((d) => ['lower', 'upper'].some((n) => [...(d.folds[n as 'lower' | 'upper'][c] ?? '')].some((x) => (x.codePointAt(0) ?? 0) < 0x80))))
		.map(codePointName);
	return { differ: differing.size, ascii };
}

/**
 * The names' search's case-blind candidates (Appendix P, (c)): code points joined where either runtime's lower or upper
 * case of one is the other, or where their lower cases, or their upper cases, are the same text of more than one
 * character, closed through third code points; each group of two or more. Its limit: a pair the engines match
 * case-blind that no case map of either runtime relates so is not read.
 */
export function caseGroups(a: FoldData, b: FoldData): number[][] {
	const parent = new Map<number, number>();
	const find = (x: number): number => {
		let r = x;
		while ((parent.get(r) ?? r) !== r) r = parent.get(r) ?? r;
		return r;
	};
	const join = (x: number, y: number): void => {
		for (const z of [x, y]) if (!parent.has(z)) parent.set(z, z);
		const rx = find(x);
		const ry = find(y);
		if (rx !== ry) parent.set(rx, ry);
	};
	for (const d of [a, b]) {
		for (const name of ['lower', 'upper'] as const) {
			const byText = new Map<string, number>();
			for (const [k, r] of Object.entries(d.folds[name])) {
				const c = Number(k);
				const out = [...r];
				if (out.length === 1) join(c, out[0]?.codePointAt(0) ?? c);
				else if (byText.has(r)) join(c, byText.get(r) ?? c);
				else byText.set(r, c);
			}
		}
	}
	const groups = new Map<number, number[]>();
	for (const c of parent.keys()) groups.set(find(c), [...(groups.get(find(c)) ?? []), c]);
	return [...groups.values()].filter((g) => g.length > 1).map((g) => g.sort((x, y) => x - y));
}

/** What `readerSets` reads: each property escape (`\p{...}` or `\P{...}`, as written), each reader of white space by its kind, each case-blind letter, and the names' search's groups. */
export interface ReaderSpec {
	readonly escapes: readonly string[];
	readonly whiteSpace: readonly string[];
	readonly letters: readonly string[];
	readonly groups: readonly (readonly number[])[];
}

/** What `readerSets` gives under one runtime: each reader's code points, by its name, and the case-blind pairs that match. */
export interface ReaderSets {
	readonly runtime: string;
	readonly sets: Readonly<Record<string, Ranges>>;
	readonly pairs: readonly (readonly [number, number])[];
}

/** Each reader of white space the check reaches, by its kind, as a test of one code point's text: whether the reader takes it as white space. */
const WHITE_SPACE: Readonly<Record<string, (s: string) => boolean>> = {
	'\\s': (s) => /^\s$/u.test(s),
	trim: (s) => s.trim() === '',
	trimStart: (s) => s.trimStart() === '',
	trimEnd: (s) => s.trimEnd() === '',
	Number: (s) => Number(`${s}1`) === 1,
	'Number.parseInt': (s) => Number.parseInt(`${s}1`, 10) === 1
};

/** A text as a pattern of itself: the names' search's escaping (`asPattern` in runner-core.cjs). */
const asPattern = (text: string): string => text.replaceAll(/[.*+?^${}()|[\]\\/]/gu, String.raw`\$&`);

/** Under this runtime, what each reader in `spec` matches over every code point (a surrogate as its lone unit), and which pairs of each group match case-blind. A kind of white space it does not know is thrown on. */
export function readerSets(spec: ReaderSpec): ReaderSets {
	const sets: Record<string, Ranges> = {};
	for (const e of spec.escapes) {
		const re = new RegExp(`^${e}$`, 'u');
		sets[e] = rangesWhere((s) => re.test(s));
	}
	for (const w of spec.whiteSpace) {
		const test = WHITE_SPACE[w];
		if (test === undefined) throw new Error(`no measure of white space for ${w}`);
		sets[w] = rangesWhere(test);
	}
	for (const l of spec.letters) {
		const re = new RegExp(`^${l}$`, 'iu');
		sets[`i:${l}`] = rangesWhere((s) => re.test(s));
	}
	const pairs: [number, number][] = [];
	for (const g of spec.groups) {
		for (const x of g) {
			const re = new RegExp(`^(?:${asPattern(ch(x))})$`, 'iu');
			for (const y of g) if (x !== y && re.test(ch(y))) pairs.push([x, y]);
		}
	}
	return { runtime: runtimeName(), sets, pairs };
}

/** How two runtimes' `readerSets` differ: each reader whose code points differ, named with its code points (at most 20 of each side), and each pair one matches and the other does not. */
export function readerDifferences(a: ReaderSets, b: ReaderSets): string[] {
	const out: string[] = [];
	for (const name of new Set([...Object.keys(a.sets), ...Object.keys(b.sets)])) {
		const d = setDifferences(codePointsOf(a.sets[name] ?? []), b.sets[name] ?? []);
		if (d.length > 0) out.push(`${name}: ${d.join('; ').replace('computed, not listed', `${a.runtime} alone`).replace('listed, not computed', `${b.runtime} alone`)}`);
	}
	const pa = new Set(a.pairs.map(([x, y]) => `${codePointName(x)}~${codePointName(y)}`));
	const pb = new Set(b.pairs.map(([x, y]) => `${codePointName(x)}~${codePointName(y)}`));
	const onlyA = [...pa].filter((p) => !pb.has(p));
	const onlyB = [...pb].filter((p) => !pa.has(p));
	if (onlyA.length > 0) out.push(`case-blind pairs ${a.runtime} alone matches: ${onlyA.slice(0, 20).join(' ')}`);
	if (onlyB.length > 0) out.push(`case-blind pairs ${b.runtime} alone matches: ${onlyB.slice(0, 20).join(' ')}`);
	return out;
}
