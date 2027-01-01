// EVERY REGISTER ID CITED BY THE CODE RESOLVES TO AN ENTRY THAT EXISTS.
//
// ── WHAT WAS MISSING ─────────────────────────────────────────────────────────────────────────────────────────
// The register is this repository's audit record, and the code cites it constantly — a mutant's `source` field, a
// handler's docblock, a census's rationale. **Nothing checked that a cited id was ever written.** Three were not:
// `REG-F-128` (cited by the arrow census, its coverage test, and a mutant ledger entry), `REG-F-130` (cited by
// two handlers and the conformance ledger), and `REG-F-139`.
//
// ⚠ AND THE THIRD WAS CREATED BY THE SAME AUTHOR ON THE DAY THIS GATE WAS WRITTEN. A commit titled
// "REG-F-139: I escalated a canon correction that was not owed" struck the offending text inside REG-F-138 and
// added a bullet — and never appended the entry its own title names. **A commit message is not a record.** The
// register is the record, and a citation pointing at nothing is a footnote to a page that was never printed.
//
// ── WHY THIS IS NOT THE SAME AS THE STALE-PROSE CLASS ───────────────────────────────────────────────────────
// A stale number says something false. A dangling citation says nothing at all: the reader follows it, finds
// no entry, and cannot tell whether the finding was withdrawn, renumbered, or simply never written. It is the
// difference between a wrong answer and a broken link, and only the first has ever reddened anything here.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const ROOT = new URL('../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

/** Every canon document — the register is not the only one that DEFINES ids (`REG-E-*` live in the Ratify Sheet). */
function canonText(): string {
	const dir = `${ROOT}docs/canon`;
	return readdirSync(dir)
		.filter((f) => f.endsWith('.md'))
		.map((f) => readFileSync(`${dir}/${f}`, 'utf8'))
		.join('\n');
}

/** Ids that a canon document DEFINES with a heading, struck or not. */
function definedIds(): Set<string> {
	const out = new Set<string>();
	for (const m of canonText().matchAll(/^### (?:~~)?(REG-[A-Z]-\d+)/gm)) out.add(m[1]!);
	return out;
}

/** The `.ts`, `.svelte` and `.md` files under `dir`, by the exclusions `citedIds` gives. */
function walk(dir: string, out: string[] = []): string[] {
	for (const e of readdirSync(dir)) {
		if (e === 'node_modules' || e === '.git' || e === 'dist' || e === '.svelte-kit' || e === 'csaa') continue;
		// This file NAMES the dangling ids in its own docblock and fabricates one in its CONTROL ⭐ — and fabricates
		// stale citations in the second CONTROL. A gate that scanned itself would report its own examples as findings.
		if (e === 'register-citations.test.ts') continue;
		if (e === 'ASTs and Code Analysis') continue; // CSAA's documents, same standing scope rule
		const p = `${dir}/${e}`;
		if (statSync(p).isDirectory()) walk(p, out);
		else if (/\.(ts|svelte|md)$/.test(e)) out.push(p);
	}
	return out;
}

/**
 * Ids the CODE cites, mapped to the files citing them.
 *
 * ⚠ `packages/csaa` is excluded for the same reason the mutation gate excludes it: it is another programme's
 * package, outside this one's remit by standing instruction. That is a scope decision, not a soundness one.
 */
function citedIds(): Map<string, string[]> {
	// ⚠ MARKDOWN IS SCANNED TOO, and that was a residual this gate's own first version DISCLOSED rather than
	// closed: `REG-F-139` was invisible to it because the id appeared only in prose and a commit title. Measured
	// before extending — 248 ids cited across `docs/`, 246 resolving — so the addition is high-signal rather
	// than a wall of noise. `docs/ASTs and Code Analysis` is excluded as CSAA's, by the same standing scope rule.
	const files = ['packages', 'verif', 'scripts', 'apps', 'docs'].flatMap((d) => walk(`${ROOT}${d}`));
	const out = new Map<string, string[]>();
	for (const f of files) {
		// ⚠ SCOPED TO THE SERIES THE CANON DEFINES WITH HEADINGS — `REG-D`, `REG-F`, `REG-Q`. `REG-E` is
		// DELIBERATELY OUT OF SCOPE and the reason is a shape, not an oversight: the Ratify Sheet carries them as
		// "Part 3 — Elicitation questions (REG-E-001..022)", a numbered LIST, so a heading resolver cannot see
		// them and would report every one as dangling. The first draft of this gate did exactly that — eight
		// false positives — which is the same "check the population before accusing" failure this file's own
		// neighbours have recorded four times.
		for (const m of readFileSync(f, 'utf8').matchAll(/\b(REG-[DFQ]-\d+)\b/g)) {
			const rel = f.slice(ROOT.length);
			if (!out.has(m[1]!)) out.set(m[1]!, []);
			if (!out.get(m[1]!)!.includes(rel)) out.get(m[1]!)!.push(rel);
		}
	}
	return out;
}

/**
 * ⭐ JAN-EXEC Phase 7 completion, round 4's check, finding 1 — WHERE A TEXT SAYS AN ENTRY THE CANON DEFINES IS STILL "to be
 * registered as" it: each such id, with the line its words begin on. Written before the entry was, such a citation tells
 * its reader the decision is unregistered once it is not; it is made true by citing the entry as registered, with its item
 * where it has one. ⛔ READ ACROSS A COMMENT'S LINE BREAKS: each line's indent and comment marker (`//`, `/**`, `*`) is
 * dropped, and the lines joined by a space, for a citation wraps where its comment does. Round 4 rewrote 210 of them, and
 * six survived it, each wrapped across two lines, because the search that confirmed none was left matched within one.
 */
function staleCitations(text: string, defined: ReadonlySet<string>): { id: string; line: number }[] {
	const lines = text.split('\n').map((l) => l.replace(/^\s*(?:\/\*\*|\/\*|\/\/+|\*)?\s*/, ''));
	const starts: number[] = [];
	let at = 0;
	for (const l of lines) {
		starts.push(at);
		at += l.length + 1;
	}
	const out: { id: string; line: number }[] = [];
	for (const m of lines.join(' ').matchAll(/\b[Tt]o\s+be\s+registered\s+as\s+(REG-[DFQ]-\d+)\b/g)) {
		if (!defined.has(m[1]!)) continue;
		let line = 0;
		while (line + 1 < starts.length && starts[line + 1]! <= m.index) line++;
		out.push({ id: m[1]!, line: line + 1 });
	}
	return out;
}

/**
 * Ids that appear in code but are NOT citations of a real entry.
 *
 * `register-status.test.ts` builds synthetic register text in its own controls; those ids are fixtures, not
 * references. Pinned BY NAME so a real dangling id can never be waved through as "probably a fixture".
 * `REG-D-999` is the same kind of fixture: `verif/mutant-ledger.test.ts`'s `abolishedBy` control needs a ruling id
 * that does NOT exist, to prove the rule rejects one (`JAN-CRITREAD` `DD-0`), and the ledger's mutant rationale
 * quotes it. `REG-D-990` to `REG-D-998` are `verif/sonar-exceptions.test.ts`'s fixture decision register
 * (`JAN-SONARCM` S5): one ruling of each kind an exception's approval is checked against, with `REG-D-999` there
 * as the ruling, and the delegation, that the register lacks. `REG-D-900` and `REG-D-901` are two more rulings of that
 * fixture register (`JAN-SONARCM` S4, Design F §5.3 and §9, the lead's answer to (g)): an exception's first term and
 * its renewal, each naming its expiry; and `REG-D-900` is also the ruling of an expired item in a fixture sweep record
 * of `verif/sonar-runner.test.ts`, and both are the rulings of the expired items in the fixture sweep records of
 * `verif/sonar-records.test.ts` (Design F §3's worked examples, PROPER and the held count's N*); `REG-D-900` also
 * approves the pinned and marked exceptions of that file's `--write` tests, and the pinned exceptions of
 * `verif/sonar-records-write.test.ts`'s scenarios (the model's pins, `JAN-SONARCM` S4's build plan, Step 8), each
 * written by `verif/sonar-records-fixture.ts`'s `exceptionEntry`, whose terms the sweep expires, so that it is the ruling
 * of the items their records list (Design F §5.3, EXPIRED); both are the rulings of the pins of
 * `verif/sonar-records-fit.test.ts`'s scenarios (the model's pins, `JAN-SONARCM` S4's build plan, Step 9), where two
 * lines each pin a site of one line text under one id, so that the items their records list differ by their whole pins
 * (Design F §3, N*: the model's B5-1 PARALLELID and B6-1 PARALLELIDSAME), and `REG-D-900` that of EVD-1
 * SW1NAMEDMERGE's pin; and both are the rulings of the pins of `verif/sonar-records-register.test.ts` (`JAN-SONARCM`
 * S4's build plan, Step 11), where a pin a record has expired, renewed or filed again under `REG-D-901`, is R-EXP's red
 * (Design F §5.3), and of the expired items of the records its tests write, pure or committed (among them one that
 * is not proper, which R-EXP, R-RUN, `--next-id`, the check, `--first`, `--fit` and `--write` read as no evidence,
 * and one whole at no commit, which each of them reads as evidence); and of the marked entries and pins of its
 * scenarios through the fake runner (Step 11's parts b to e), `REG-D-900` an entry's first term and `REG-D-901` a
 * renewal, a filing again under an expired id, a pin renumbered under the id `--next-id` prints, a finding a record
 * has expired approved again under a new id (R-RUN's red, or a twin it pins), or a second entry pinning the line a
 * running entry pins (the notes' sum per file, B6-10), or one pinning a finding in another line's entry's place (R-RUN's
 * floor, part e), in place of the model's own fixture rulings, which no canon
 * document defines either. Both are written too in `verif/sonar-records-q5c.test.ts` (Step 16's part d, Q5's
 * catch-up tests): `REG-D-900` as the ruling of the item a record lists for a pin the fixture's `pinEntry` writes,
 * and `REG-D-901` as the ruling of EVD-3 WINDOW renew's renewal, an expiry moved later after its term and before the
 * first `--write` past it, under a ruling that names its new date (Design F §5.3's window), in place of the model's
 * `REG-D-900`. Both are written too in `verif/sonar-records-q5d.test.ts` (Step 16's part e, Q5's catch-up tests):
 * `REG-D-900` as the ruling of the items records list for the pins the fixture's `pinEntry` writes, which R-EXP's
 * renewal form names, and `REG-D-901` as the ruling of a running pin re-filed under a new id or renewed in place, each
 * naming its new expiry, on a line that sweeps nothing before a landing voids it (Design F §5.3, E6-1), and of the
 * second of two lines' pins under one id, which their merge drops (Design F §7, E6-5), in place of the model's own
 * fixture rulings, which no canon document defines either. `REG-D-990`, which
 * approves BASE-001 in that fixture register, is also the approval of the BASE-001 item in the fixture registers of
 * `verif/sonar-records.test.ts`'s CONTROL and `--first` tests and of `verif/sonar-records-write.test.ts`'s scenarios
 * (written by `verif/sonar-records-fixture.ts`'s `base001`) and of `verif/sonar-exceptions.test.ts`'s baselines and its
 * join of BASE-001's record (`JAN-SONARCM` S4, Design F §9: BASE-001 names the record it approves); and it approves the
 * pinned exception of the register whose pinned join `verif/sonar-records.test.ts`'s `§5.1 BEFORE THE SCAN` test has
 * `--first` refuse before its scan (Design F §5.1: S5's join on the sweep's day). `REG-D-7` is a decision in the fixture
 * registers of the mutation ledger's history check (`verif/mutant-ledger.test.ts`, design D107), whose number has one digit so
 * that a test can show the check reads it whole.
 */
const SYNTHETIC = new Set([
	'REG-D-7',
	'REG-F-997',
	'REG-F-998',
	'REG-F-999',
	'REG-D-999',
	'REG-D-990',
	'REG-D-991',
	'REG-D-992',
	'REG-D-993',
	'REG-D-994',
	'REG-D-995',
	'REG-D-996',
	'REG-D-997',
	'REG-D-998',
	'REG-D-900',
	'REG-D-901',
]);

/**
 * Ids that are cited, are genuinely undefined, and are NOT this programme's to write.
 *
 * `REG-F-115` was allocated in the subject line of `689ac61b` — a CSAA finding. `packages/csaa` is outside this
 * programme's remit by standing instruction and is never staged from this worktree, so the entry belongs to that
 * programme's author. **Exempted BY NAME with the reason, never by a pattern**: a wildcard here would silently
 * absorb the next real gap, which is the whole failure mode this file exists to catch.
 */
const FOREIGN = new Map([['REG-F-115', 'CSAA finding, allocated in 689ac61b; out of this programme’s remit']]);

describe('register citations resolve', () => {
	// ⚠ AN EXPLICIT TIMEOUT, BECAUSE THIS SCAN GROWS WITH THE REGISTER (REG-F-169). Both assertions here walk
	// the whole canon corpus plus `packages/ verif/ scripts/ apps/ docs/`, and the register gained eleven entries
	// in one session. Under `--project verif` load the CONTROL below crossed vitest's 5000 ms DEFAULT and failed
	// with `Test timed out in 5000ms` — reproduced three times, and passing in 2.2 s when the file runs alone.
	//
	// ⚠⚠ AND IT WAS THE **CONTROL** THAT DIED FIRST, WHICH IS THE PART WORTH RECORDING. The control is what proves
	// the reader sees real data rather than returning `[]` for everything; the assertion it guards was still
	// green. So under load this file kept its CHECK and lost the EVIDENCE THAT THE CHECK WORKS — REG-F-136's
	// finding that a slow suite takes the controls offline first, arriving here by a different route.
	it('every REG id cited by the code names an entry that exists', () => {
		const defined = definedIds();
		const dangling = [...citedIds()]
			.filter(([id]) => !SYNTHETIC.has(id) && !FOREIGN.has(id) && !defined.has(id))
			.map(([id, files]) => `${id} — cited by ${files.slice(0, 3).join(', ')}`)
			.sort((a, b) => a.localeCompare(b));
		expect(
			dangling,
			`these ids are cited by code and defined by NO canon document:\n${dangling.join('\n')}\n` +
				'Either the entry was never written (write it), or the id is wrong (fix the citation). A commit ' +
				'message naming an entry does not create one.'
		).toEqual([]);
	}, 30_000);

	// CONTROL — `[]` is also what a reader that finds no citations returns, and what one that treats every id as
	// defined returns. This pins that both halves see real data, and that a fabricated id IS caught.
	it('CONTROL — the reader finds real citations, real definitions, and catches a fabricated id', () => {
		const defined = definedIds();
		const cited = citedIds();
		expect(defined.size, 'the canon must define many entries, or the resolver is blind').toBeGreaterThan(150);
		expect(cited.size, 'the code must cite many entries, or the scanner is blind').toBeGreaterThan(150);
		// A definition that exists, and one that cannot.
		expect(defined.has('REG-F-133'), 'a known entry must resolve').toBe(true);
		expect(defined.has('REG-F-000'), 'an id nobody wrote must NOT resolve').toBe(false);
		// And the synthetic exemption must be exactly the fixtures, never a real gap.
		for (const id of SYNTHETIC)
			expect(defined.has(id), `${id} is exempted as a fixture but a canon document defines it`).toBe(false);

		// ⚠ EVERY EXEMPTION MUST STILL BE EARNING ITS PLACE. An exemption for an id someone has since WRITTEN is
		// how a list of "known gaps" becomes a list nobody re-reads — the shape this register has recorded under
		// half a dozen names. If the entry now exists, delete the exemption rather than keep a stale apology.
		for (const [id, why] of FOREIGN)
			expect(defined.has(id), `${id} is exempted (${why}) but is now DEFINED — remove the exemption`).toBe(
				false
			);
		// The markdown reach is real, not incidental: the docs cite far more ids than the code does.
		expect(
			[...cited.values()].filter((fs) => fs.some((f) => f.endsWith('.md'))).length,
			'markdown citations must be seen, or REG-F-139’s escape route is still open'
		).toBeGreaterThan(100);
		// SAME BUDGET AS THE ASSERTION IT GUARDS — a control that dies first under load leaves the check standing
		// with nothing proving it discriminates, which is exactly how this file failed before REG-F-169.
	}, 30_000);
});

describe('⭐ a citation of an entry the canon defines never calls it still to be registered (round 4’s check, finding 1)', () => {
	// ⚠ THE CODE ALONE — `packages/ verif/ scripts/ apps/`. `docs/` is left out: a document's words are its author's, and
	// record what stood when it was written.
	it('⭐ no code says an entry the canon defines is still “to be registered as” it — its comment’s line breaks included', () => {
		const defined = definedIds();
		const stale = ['packages', 'verif', 'scripts', 'apps']
			.flatMap((d) => walk(`${ROOT}${d}`))
			.flatMap((f) => staleCitations(readFileSync(f, 'utf8'), defined).map((c) => `${f.slice(ROOT.length)}:${c.line} — ${c.id}`))
			.sort((a, b) => a.localeCompare(b));
		expect(
			stale,
			`these citations call an entry the canon defines unregistered:\n${stale.join('\n')}\n` +
				'Cite it as registered, with its item where it has one (registered as REG-D-114 (14)).'
		).toEqual([]);
	}, 30_000);

	// CONTROL — `[]` is also what a reader that never joins a comment's lines returns, round 4's own search. This pins that
	// the reader finds a citation on one line and one wrapped under either marker, and passes one made as registered.
	it('CONTROL — the reader joins a comment’s lines under either marker, finds the line the words begin on, and passes a citation made as registered', () => {
		const defined = new Set(['REG-D-114']);
		expect(staleCitations('\t\t// (to be registered as REG-D-114)', defined)).toEqual([{ id: 'REG-D-114', line: 1 }]);
		expect(staleCitations('a;\n\t// the decision of 2026-10-16, to be\n\t// registered as REG-D-114), read', defined)).toEqual([
			{ id: 'REG-D-114', line: 2 }
		]);
		expect(staleCitations(' * the decision of 2026-10-16, to be registered\n * as REG-D-114): the lane', defined)).toEqual([
			{ id: 'REG-D-114', line: 1 }
		]);
		expect(staleCitations('// the decision of 2026-10-16, registered\n// as REG-D-114 (14)', defined)).toEqual([]);
		// An id the canon does not define is the first test's, as a dangling citation, not this one's.
		expect(staleCitations('// to be registered as REG-D-999', defined)).toEqual([]);
	});
});
