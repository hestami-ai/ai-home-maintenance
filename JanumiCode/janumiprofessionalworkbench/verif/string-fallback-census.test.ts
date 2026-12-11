// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — `REG-F-658` (the lead's remedy, built test-first; roadmap L17c-1, row 1: "by one writer, and its census";
// design D73, amended 2026-11-19) — NO `catch` FALLS BACK TO `String`, ⭐ OR ANOTHER ToString FORM OF THE VALUE, AFTER `JSON.stringify`: A CENSUS
// OVER THE PRODUCTION SOURCE.
//
// ── WHY ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// `JSON.parse` reads an array nested far past what `JSON.stringify` can write, and `String` of such an array throws too: `Array.prototype.toString`
// joins recursively (the register, `REG-F-658`: on Node v24.22.3 `JSON.stringify` threw `RangeError` on arrays nested 5,000 and 6,000 deep, and
// `String` on one nested 6,000 deep or more). So a `catch` that describes the value with `String` after `JSON.stringify` threw can throw in its turn,
// where it was to name the value. Met twice — package L17b3's record reader, then package L17b2's Historian reader — the remedy is one writer that
// cannot throw, and this census, so that a third is met at the gate and not in a run.
//
// ── WHAT IT READS, AND HOW IT TELLS THE SHAPE FROM WHAT ONLY LOOKS LIKE IT ───────────────────────────────────────────────────────────────────
// · THE SCOPE: the production source as `production-source.ts` defines it, one definition with `copy-site-census.test.ts` (the survey's search S7:
//   every `.ts` file under `apps`, `packages` and `scripts`, dependencies and build output, the tests and the mutation ledger left out — 475 files at
//   this package's base).
// · READ AS CODE: each file is parsed (`ts.createSourceFile`) and its syntax tree walked. A comment is no node of it, so a comment that quotes the
//   shape — the struck one in `earlier-attempt-record.ts` (`spelledSelector`, at 725 at the base) — is never read.
// · THE SHAPE: a `try` whose block calls `JSON.stringify(…)`, and whose `catch` block makes a string of a value in a way that can throw too on a value
//   `JSON.stringify` could not write:
//   - `String(…)` of anything BUT the catch's own binding — the wide net. `String` of the thrown value describes the failure, not the value that
//     could not be written — `scripts/slice-ledger.ts`'s message (at 121 at the base), built with `String(error)` in `catch (error)` — so it is not
//     the shape. A `catch` with no binding excepts nothing.
//   - ⭐ (the lead's answer to round 1b's question 9) the other ToString forms, of THE VALUE THE `try` GAVE `JSON.stringify` alone — its first
//     argument, the same expression, compared by its text with parentheses and type assertions taken off: a template literal's substitution (a
//     tagged one too), a `+` with a string literal (or with a template, or a chain of `+` holding one), `.toString()` and `.join(`. The same forms of
//     the catch's binding, or of another value, are not the shape.
// · Each site is named by its file and the line of its `catch`.
// ⚠ ITS LIMITS, stated so it is not read wider than it is: it reads `JSON.stringify` called by that name alone — every other spelling was searched
//   for over the scope at the base (`JSON['stringify']`, `JSON` reached through an object, a binding destructured from `JSON`, `JSON.stringify`
//   referenced and not called, a `stringify` imported, a bare `stringify(` called): none, beside 375 calls by the name (round 1b's probe 5). It
//   reads the other ToString forms of the value by its text, so a value renamed between the two (`const w = v;`) is not followed. The records
//   reader's form, `String` of a parsed field with no `catch` (`kindOtherThanProbe`), is held by its own test, not by this census (the register).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { LEDGER, NOT_SOURCE, PACKAGE_ROOT, productionFiles } from './production-source.js';

/** Every node in `node` that `test` accepts, nested ones included, in source order. */
function nodesIn<T extends ts.Node>(node: ts.Node, test: (n: ts.Node) => n is T): T[] {
	const out: T[] = [];
	const visit = (n: ts.Node): void => {
		if (test(n)) out.push(n);
		ts.forEachChild(n, visit);
	};
	visit(node);
	return out;
}

/** Every call in `node`, nested ones included. */
const callsIn = (node: ts.Node): ts.CallExpression[] => nodesIn(node, ts.isCallExpression);

const isJsonStringify = (c: ts.CallExpression): boolean =>
	ts.isPropertyAccessExpression(c.expression) &&
	ts.isIdentifier(c.expression.expression) &&
	c.expression.expression.text === 'JSON' &&
	c.expression.name.text === 'stringify';

/** `String(…)` of anything but `caught`, the catch's own binding: a call of the global `String` by that name. */
const isStringOfAnotherValue =
	(caught: string | undefined) =>
	(c: ts.CallExpression): boolean => {
		if (!ts.isIdentifier(c.expression) || c.expression.text !== 'String') return false;
		const only = c.arguments.length === 1 ? c.arguments[0] : undefined;
		return !(only !== undefined && ts.isIdentifier(only) && only.text === caught);
	};

/** An expression with its parentheses and type assertions taken off: `(v as unknown[])` is `v`. */
function bare(e: ts.Expression): ts.Expression {
	let x = e;
	while (ts.isParenthesizedExpression(x) || ts.isAsExpression(x) || ts.isNonNullExpression(x) || ts.isTypeAssertionExpression(x) || ts.isSatisfiesExpression(x))
		x = x.expression;
	return x;
}

/** A string by its form: a string literal, a template, or a `+` either side of which is one. */
function isStringForm(e: ts.Expression): boolean {
	const x = bare(e);
	if (ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x) || ts.isTemplateExpression(x)) return true;
	return ts.isBinaryExpression(x) && x.operatorToken.kind === ts.SyntaxKind.PlusToken && (isStringForm(x.left) || isStringForm(x.right));
}

/**
 * ⭐ THE OTHER ToString FORMS of a value, in `block`: a template literal's substitution of it, a `+` of it with a string, and its `.toString()` and
 * `.join(` — the value one of `values`, the texts of what the `try` gave `JSON.stringify`, each compared bare.
 */
function makesStringOf(block: ts.Block, values: ReadonlySet<string>, source: ts.SourceFile): boolean {
	const isValue = (e: ts.Expression): boolean => values.has(bare(e).getText(source));
	const substituted = nodesIn(block, ts.isTemplateSpan).some((span) => isValue(span.expression));
	const added = nodesIn(block, ts.isBinaryExpression).some(
		(b) => b.operatorToken.kind === ts.SyntaxKind.PlusToken && ((isValue(b.left) && isStringForm(b.right)) || (isValue(b.right) && isStringForm(b.left)))
	);
	const called = callsIn(block).some(
		(c) => ts.isPropertyAccessExpression(c.expression) && ['toString', 'join'].includes(c.expression.name.text) && isValue(c.expression.expression)
	);
	return substituted || added || called;
}

/**
 * ⭐ THE CENSUS'S RULE, over one file's text, read as code: the line of each `catch` that falls back to a string after `JSON.stringify(…)` — a `try`
 * whose block calls `JSON.stringify`, and whose `catch` block calls `String` of anything but the catch's own binding, or makes a string of the value
 * the `try` gave `JSON.stringify` in another ToString form. 1-based, in source order.
 */
function stringFallbackLines(path: string, text: string): number[] {
	const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
	const lines: number[] = [];
	const visit = (n: ts.Node): void => {
		const stringified = ts.isTryStatement(n) ? callsIn(n.tryBlock).filter(isJsonStringify) : [];
		if (ts.isTryStatement(n) && n.catchClause !== undefined && stringified.length > 0) {
			const binding = n.catchClause.variableDeclaration?.name;
			const caught = binding !== undefined && ts.isIdentifier(binding) ? binding.text : undefined;
			const values = new Set(stringified.flatMap((c) => (c.arguments[0] === undefined ? [] : [bare(c.arguments[0]).getText(source)])));
			if (callsIn(n.catchClause.block).some(isStringOfAnotherValue(caught)) || makesStringOf(n.catchClause.block, values, source))
				lines.push(source.getLineAndCharacterOfPosition(n.catchClause.getStart(source)).line + 1);
		}
		ts.forEachChild(n, visit);
	};
	visit(source);
	return lines;
}

/**
 * ⭑ THE SURVEY'S TEXT SEARCH (`string_fallback.py`), for the controls alone: a line holding `JSON.stringify(` with a `catch` within its next four
 * lines, whose next three hold `String(` — the line of that `catch`. It reads comments as code, and every `String(`, which is why the census does
 * not use it.
 */
function textSearchLines(text: string): number[] {
	const lines = text.split('\n');
	const out = new Set<number>();
	lines.forEach((line, i) => {
		if (!line.includes('JSON.stringify(')) return;
		for (let j = i; j < Math.min(i + 5, lines.length); j++)
			if (/\bcatch\b/.test(lines[j] ?? '')) {
				if (/\bString\(/.test(lines.slice(j, j + 4).join('\n'))) out.add(j + 1);
				break;
			}
	});
	return [...out].sort((a, b) => a - b);
}

// ── THE FIXTURES, each the form it is named for, as it stands at this package's base (`b369669c`). ─────────────────────────────────────────────
/** The shape: the Historian reader's `asText` (`historian.ts`, its `catch` at 173). Its `catch` is on line 5. */
const SHAPE = [
	'function asText(v: unknown): string {',
	"\tif (typeof v === 'string') return v;",
	'\ttry {',
	'\t\treturn JSON.stringify(v) ?? String(v);',
	'\t} catch {',
	'\t\treturn String(v);',
	'\t}',
	'}'
].join('\n');
/** Not the shape: a struck comment quoting it (`earlier-attempt-record.ts`, `spelledSelector`; the text search's line 4, the file's 725). */
const STRUCK_COMMENT = [
	'function spelledSelector(value: unknown): string {',
	"\tif (value === undefined) return 'absent';",
	"\tif (typeof value === 'number') return String(value);",
	"\t// ⭐ The lead's ruling 1 of §33 — ~~`try { return JSON.stringify(value) ?? String(value); } catch { return String(value); }`~~, whose fallback threw",
	'\t// too on an array nested past what `String` joins, so the call threw and its read was never recorded: the one writer, which says such a value.',
	'\treturn writtenValue(value);',
	'}'
].join('\n');
/** Not the shape: a `catch` describing its own thrown value with `String` (`scripts/slice-ledger.ts`; the text search's line 5, the file's 121). */
const OWN_THROWN_VALUE = [
	'try {',
	'\tconst ok = differences.length === 0;',
	"\tprocess.stdout.write(`${JSON.stringify({ differences, mode, ok, reason: ok ? null : 'LEDGER_STALE' })}\\n`);",
	'\tif (!ok) process.exitCode = 1;',
	'} catch (error) {',
	'\tprocess.stderr.write(',
	"\t\t`${JSON.stringify({ error: 'slice-ledger-failed', message: error instanceof Error ? error.message : String(error) })}\\n`",
	'\t);',
	'\tprocess.exitCode = 1;',
	'}'
].join('\n');
/** Not the shape: the one writer's form (~~`earlier-attempt-record.ts`~~ ⭐ (L17c-1) `written-value.ts`, `writtenValue`), whose `catch` never calls `String`. */
const ONE_WRITER = [
	'function writtenValue(v: unknown): string {',
	'\ttry {',
	'\t\treturn JSON.stringify(v) ?? String(v);',
	'\t} catch (e) {',
	'\t\treturn `a value that cannot be written (${describedThrow(e)})`;',
	'\t}',
	'}'
].join('\n');
/** A `try` that gives `JSON.stringify` the value `v`, and a `catch` (bound to `binding`, where one is given) returning `made`: the `catch` on line 4. */
const fallingBackTo = (made: string, binding?: string): string =>
	[
		'function described(v: unknown[], other: unknown[]): string {',
		'\ttry {',
		"\t\treturn JSON.stringify(v) ?? 'undefined';",
		`\t} catch${binding === undefined ? '' : ` (${binding})`} {`,
		`\t\treturn ${made};`,
		'\t}',
		'}'
	].join('\n');

describe('⭐⭐ L17c-1 (REG-F-658) — no catch in the production source falls back to String, or another ToString form of the value, after JSON.stringify', () => {
	it('⛔ RED FIRST — L17c-1 (REG-F-658): no catch in the production source falls back to String, or another ToString form of the value, after JSON.stringify', () => {
		const found = productionFiles().flatMap((path) => stringFallbackLines(path, readFileSync(join(PACKAGE_ROOT, path), 'utf8')).map((line) => `${path}:${line}`));
		expect(found, 'a catch falls back to String, or another ToString form of the value, after JSON.stringify, and such a form can throw where JSON.stringify did: write the value with the one writer').toEqual([]);
	});

	// ⭐ ITS OWN RED FIRST: the shape it is for, found where it stands. Without it, `[]` above is also what a census that reads nothing returns.
	it('⭐ CONTROL — L17c-1 (REG-F-658): its own red — the census finds the shape in a fixture that holds it, the Historian reader’s fallback as it stands at this package’s base, at its catch’s line', () => {
		expect(stringFallbackLines('fixture.ts', SHAPE), 'the census does not find the shape it is for').toEqual([5]);
	});

	// ⭐ HOW IT TELLS THEM APART: each fixture holds the words the survey's text search found — and the census, reading code, finds no shape in it.
	it('⭐ CONTROL — L17c-1 (REG-F-658): the census reads code, not text — a struck comment quoting the shape and a catch describing its own thrown value with String are not the shape, though a text search finds both; nor is the one writer’s form', () => {
		const cases = [
			{ name: 'a struck comment quoting the shape', text: STRUCK_COMMENT, textSearch: [4] },
			{ name: 'a catch describing its own thrown value with String', text: OWN_THROWN_VALUE, textSearch: [5] },
			{ name: 'the one writer’s form', text: ONE_WRITER, textSearch: [] }
		];
		for (const c of cases) {
			expect.soft(textSearchLines(c.text), `arrangement: the text search’s reading of ${c.name}`).toEqual(c.textSearch);
			expect.soft(stringFallbackLines('fixture.ts', c.text), `the census reads ${c.name} as the shape`).toEqual([]);
		}
		expect.soft(textSearchLines(SHAPE), 'arrangement: the text search finds the shape as the census does').toEqual([5]);
	});

	// ⭐ THE OTHER ToString FORMS (the lead's answer to round 1b's question 9): each form, of the value the `try` gave `JSON.stringify`, is found at its
	// `catch`; the same form of the catch's own binding, or of another value, is not. Read with `String(…)` alone, every "found" case below is missed.
	it('⭐ CONTROL — L17c-1 (REG-F-658): the census reads the value’s other ToString forms — a template literal, a + with a string, .toString() and .join( of the value the try gave JSON.stringify are the shape, and the same forms of the catch’s own binding or of another value are not; String of anything but the binding stays the shape', () => {
		const shapes = [
			{ form: 'a template literal of the value', made: '`the value ${v}`' },
			{ form: 'a tagged template literal of the value', made: 'String.raw`the value ${v}`' },
			{ form: 'a + of the value with a string literal', made: "'the value ' + v" },
			{ form: 'a + of the value with a chain holding a string literal', made: "'the ' + 'value ' + v" },
			{ form: 'a + of the value with a template', made: 'v + `, the value`' },
			{ form: '.toString() of the value', made: 'v.toString()' },
			{ form: '.join( of the value', made: "v.join(', ')" },
			{ form: '.join( of the value under a type assertion', made: "(v as unknown[]).join(', ')" },
			{ form: 'String of another value, the wide net', made: 'String(other)' }
		];
		for (const s of shapes) expect.soft(stringFallbackLines('fixture.ts', fallingBackTo(s.made)), `the census does not find ${s.form}`).toEqual([4]);
		const lookAlikes = [
			{ form: 'a template literal of the binding', made: '`it could not be written: ${e}`', binding: 'e' },
			{ form: 'a template literal of another value', made: '`the other ${other}`' },
			{ form: 'a + of the binding with a string literal', made: "'it could not be written: ' + e", binding: 'e' },
			{ form: 'a + of another value with a string literal', made: "'the other ' + other" },
			{ form: 'a + of the value with another value', made: 'v + other' },
			{ form: '.toString() of the binding', made: 'e.toString()', binding: 'e' },
			{ form: '.toString() of another value', made: 'other.toString()' },
			{ form: '.join( of the binding', made: "e.join(', ')", binding: 'e' },
			{ form: '.join( of another value', made: "other.join(', ')" },
			{ form: 'String of the binding', made: 'String(e)', binding: 'e' }
		];
		for (const l of lookAlikes) expect.soft(stringFallbackLines('fixture.ts', fallingBackTo(l.made, l.binding)), `the census reads ${l.form} as the shape`).toEqual([]);
	});

	it('⭐ CONTROL — L17c-1 (REG-F-658): the census reads the production source — every .ts file under apps, packages and scripts but the tests and the ledger, the two readers of REG-F-658 among them', () => {
		const files = productionFiles();
		const named = [
			'apps/rph-demo/src/lib/server/assurance/historian.ts',
			'scripts/reviewer-qual/recorded-indications.ts',
			'apps/rph-demo/src/lib/server/execution/earlier-attempt-record.ts',
			'scripts/slice-ledger.ts'
		];
		expect.soft(named.filter((f) => !files.includes(f)), 'a file the census must read is not read').toEqual([]);
		expect.soft(['apps/', 'packages/', 'scripts/'].filter((top) => !files.some((f) => f.startsWith(top))), 'a tree is not read').toEqual([]);
		expect.soft(files.filter((f) => f.endsWith('.test.ts') || f === LEDGER), 'a test or the ledger is read').toEqual([]);
		expect.soft(files.filter((f) => !f.endsWith('.ts')), 'a file that is no .ts file is read').toEqual([]);
		expect.soft(files.filter((f) => f.split('/').some((segment) => NOT_SOURCE.has(segment))), 'dependencies or build output are read').toEqual([]);
	});
});
