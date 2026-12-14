// EVERY READER OF UNICODE DATA THE CHECK REACHES (Design F 8.8, Appendix P: Bun's Unicode data, (b); the lead's
// answers-36, 1 (b)): the check's files read by TypeScript's parser, each operation in them whose output depends on
// Unicode data, and which of them the check reaches. One definition, which `8.8 EVERY READER OF UNICODE DATA IS
// LISTED` compares with the census it holds, and `8.8 THE PROPERTY ESCAPES AND CASE-BLIND EXPRESSIONS READ ALIKE`
// reads for what to measure.
//
// ── WHY ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The refusal's second kind refuses the code points whose folds the runtimes' data give differently, a list computed
// from the folds the probes name. So it is complete only for readers that use those folds. Every operation of the
// check whose output depends on Unicode data is listed, each with how it is held; a new one that the census does not
// list turns the test red, so a new reader cannot bypass the list unseen. The general form is ECMAScript's operations
// that read Unicode data: `normalize`; the case maps and their locale forms; `localeCompare`, `Intl` and the
// `toLocale…String` methods; in a regular expression, each property escape, `\s` and `\S` (White Space, which reads the
// category Zs), the `i` flag, `\w`, `\W`, `\b` and `\B` under `i` with `u` or `v` (they then read the case folding), a
// named group's name and `\q{...}`; `trim` and its forms; and the white space `Number`, `parseInt`, `parseFloat`,
// `BigInt` and unary plus skip in a string.
//
// The files: `exceptions.ts` and, followed from it, each relative import (`from './x.js'`) and each module it requires
// (`createRequire(...)('./y.cjs')`, `require('./y')`), all in `scripts/sonar`. The reach: from `main` and the statement
// that runs it, each top-level declaration a reached one names, in its own file, through an import, or as
// `core.<name>` (runner-core.cjs, which baseline.ts gives as `core`). A reach by reference lists more than run, never
// fewer, while no file names a function of `core` by a computed name (`core[...]`), which `computedCore` lists. Its
// limit: it reads S4's own files, not the modules they load from outside the folder (`typescript`, and the runtime's
// built-ins).
import ts from 'typescript';

/** One operation that reads Unicode data: its file, the top-level declaration it stands in, its kind, its line and its text. */
export interface Operation {
	readonly file: string;
	readonly top: string;
	readonly kind: string;
	readonly line: number;
	readonly text: string;
}

/** What `censusOf` reads. */
export interface Census {
	readonly files: readonly string[];
	readonly operations: readonly Operation[];
	/** The top-level declarations the check reaches, each `<file>#<its first name>`. */
	readonly reached: ReadonlySet<string>;
	/** Each place a file names a member of `core` by a computed name, which the reach cannot follow. */
	readonly computedCore: readonly string[];
}

const CALLS = new Set([
	'normalize',
	'toLowerCase',
	'toUpperCase',
	'toLocaleLowerCase',
	'toLocaleUpperCase',
	'localeCompare',
	'toLocaleString',
	'toLocaleDateString',
	'toLocaleTimeString',
	'trim',
	'trimStart',
	'trimEnd',
	'trimLeft',
	'trimRight'
]);
const NUMBERS = new Set(['Number', 'parseInt', 'parseFloat', 'BigInt', 'Number.parseInt', 'Number.parseFloat']);

/** What a pattern reads of Unicode data, under `flags`: each property escape as written, `\s`, `i`, `\w` under `i` with `u` or `v`, each named group whose name is not ASCII, and `\q`. */
export function patternFacts(pattern: string, flags: string): string[] {
	const unicode = flags.includes('u') || flags.includes('v');
	const facts: string[] = [];
	for (const m of pattern.matchAll(/\\([pP])\{([^}]*)\}/gu)) facts.push(`\\${m[1] ?? ''}{${m[2] ?? ''}}`);
	if (/(?:^|[^\\])(?:\\\\)*\\[sS]/u.test(pattern)) facts.push('\\s');
	if (flags.includes('i')) facts.push('i');
	if (flags.includes('i') && unicode && /(?:^|[^\\])(?:\\\\)*\\[wWbB]/u.test(pattern)) facts.push('\\w under iu');
	for (const m of pattern.matchAll(/\(\?<([^>=!]+)>/gu)) if (!/^[A-Za-z_$][\w$]*$/u.test(m[1] ?? '')) facts.push(`group ${m[1] ?? ''}`);
	if (/\\q\{/u.test(pattern)) facts.push('\\q');
	return [...new Set(facts)];
}

/** The module graph from `exceptions.ts`: each file `read` gives, by its name in `scripts/sonar`. A relative import it cannot resolve, or one from outside the folder, is thrown on. */
function filesOf(read: (file: string) => string | undefined): string[] {
	const files: string[] = [];
	const queue = ['exceptions.ts'];
	for (let f = queue.shift(); f !== undefined; f = queue.shift()) {
		if (files.includes(f)) continue;
		const text = read(f);
		if (text === undefined) throw new Error(`the check's file ${f} cannot be read`);
		files.push(f);
		for (const m of text.matchAll(/from '\.\/([\w.-]+)\.js'/gu)) {
			const hit = ['ts', 'cjs', 'js'].map((x) => `${m[1] ?? ''}.${x}`).find((c) => read(c) !== undefined);
			if (hit === undefined) throw new Error(`${f}: ./${m[1] ?? ''}.js cannot be resolved`);
			queue.push(hit);
		}
		for (const m of text.matchAll(/(?:createRequire\([^)]*\)|\brequire)\('\.\/([\w.-]+)'\)/gu)) queue.push(m[1] ?? '');
		if (/from '\.\.\//u.test(text) || /require\('\.\.\//u.test(text)) throw new Error(`${f} imports from outside scripts/sonar`);
	}
	return files;
}

/** The top-level declaration `n` stands in: a function's or a class's name, a variable statement's names, or the statement's line. */
function topOf(n: ts.Node, sf: ts.SourceFile): string {
	let top = n;
	while (top.parent !== undefined && top.parent !== sf) top = top.parent;
	if ((ts.isFunctionDeclaration(top) || ts.isClassDeclaration(top)) && top.name !== undefined) return top.name.text;
	if (ts.isVariableStatement(top)) return top.declarationList.declarations.map((d) => d.name.getText(sf)).join(',');
	return `(statement at ${sf.getLineAndCharacterOfPosition(top.getStart(sf)).line + 1})`;
}

/** Whether a string literal stands in `String.raw`'s template, so that its value is its source text. */
function isRaw(n: ts.Node): boolean {
	let t = n;
	while (t.parent !== undefined && (ts.isTemplateSpan(t.parent) || ts.isTemplateExpression(t.parent))) t = t.parent;
	return t.parent !== undefined && ts.isTaggedTemplateExpression(t.parent) && t.parent.tag.getText() === 'String.raw';
}

/** A string literal's value: under `String.raw`, its source between its delimiters; otherwise its cooked text. */
function valueOf(n: ts.StringLiteral | ts.NoSubstitutionTemplateLiteral | ts.TemplateHead | ts.TemplateMiddle | ts.TemplateTail, sf: ts.SourceFile): string {
	if (!isRaw(n)) return n.text;
	const t = n.getText(sf);
	return ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateTail(n) ? t.slice(1, -1) : t.slice(1, -2);
}

const isStringPart = (n: ts.Node): n is ts.StringLiteral | ts.NoSubstitutionTemplateLiteral | ts.TemplateHead | ts.TemplateMiddle | ts.TemplateTail =>
	ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n);

/** Each operation of one node that reads Unicode data, by its kind (none for most). */
function kindsOf(n: ts.Node, sf: ts.SourceFile): string[] {
	if (ts.isRegularExpressionLiteral(n)) {
		const cut = n.text.lastIndexOf('/');
		return patternFacts(n.text.slice(1, cut), n.text.slice(cut + 1));
	}
	if ((ts.isNewExpression(n) || ts.isCallExpression(n)) && n.expression.getText(sf) === 'RegExp') {
		const flags = n.arguments?.[1];
		if (flags === undefined) return [];
		if (!ts.isStringLiteral(flags) && !ts.isNoSubstitutionTemplateLiteral(flags)) return ['RegExp flags not literal'];
		return flags.text.includes('i') ? ['i'] : [];
	}
	if (isStringPart(n)) {
		const v = valueOf(n, sf);
		return /\\[pPsSq]/u.test(v) ? patternFacts(v, 'u') : [];
	}
	if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && CALLS.has(n.expression.name.text)) return [n.expression.name.text];
	if (ts.isCallExpression(n) && NUMBERS.has(n.expression.getText(sf))) return [n.expression.getText(sf)];
	if (ts.isPrefixUnaryExpression(n) && n.operator === ts.SyntaxKind.PlusToken && !ts.isNumericLiteral(n.operand)) return ['unary plus'];
	if (ts.isIdentifier(n) && n.text === 'Intl') return ['Intl'];
	return [];
}

/** Each top-level statement's declared names, and every name it refers to (`core.<name>` among them). */
function declarationsOf(sf: ts.SourceFile, file: string, decls: Map<string, { names: string[]; refs: Set<string> }>, computedCore: string[]): void {
	for (const st of sf.statements) {
		const names =
			(ts.isFunctionDeclaration(st) || ts.isClassDeclaration(st)) && st.name !== undefined
				? [st.name.text]
				: ts.isVariableStatement(st)
					? st.declarationList.declarations.map((d) => d.name.getText(sf))
					: [`(statement at ${sf.getLineAndCharacterOfPosition(st.getStart(sf)).line + 1})`];
		const refs = new Set<string>();
		const walk = (n: ts.Node): void => {
			if (ts.isIdentifier(n)) refs.add(n.text);
			if (ts.isPropertyAccessExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'core') refs.add(`core.${n.name.text}`);
			if (ts.isElementAccessExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'core') computedCore.push(`${file}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`);
			ts.forEachChild(n, walk);
		};
		walk(st);
		decls.set(`${file}#${names[0] ?? ''}`, { names, refs });
	}
}

/** Each name a file imports from another of the check's files, as `<file>#<name>` there. */
function importsOf(text: string, files: readonly string[]): Map<string, string> {
	const out = new Map<string, string>();
	for (const im of text.matchAll(/import\s*\{([^}]*)\}\s*from '\.\/([\w.-]+)\.js'/gu)) {
		const target = files.find((g) => g.startsWith(`${im[2] ?? ''}.`)) ?? '';
		for (const part of (im[1] ?? '').split(',')) {
			const p = part.trim().replace(/^type\s+/u, '');
			if (p === '') continue;
			const [orig = '', local] = p.split(/\s+as\s+/u);
			out.set((local ?? orig).trim(), `${target}#${orig.trim()}`);
		}
	}
	return out;
}

/** The check's files, their operations that read Unicode data, and the declarations the check reaches, as `read` gives each file of `scripts/sonar` (none where there is no such file). */
export function censusOf(read: (file: string) => string | undefined): Census {
	const files = filesOf(read);
	const operations: Operation[] = [];
	const decls = new Map<string, { names: string[]; refs: Set<string> }>();
	const computedCore: string[] = [];
	const keyOf = new Map<string, string>();
	const imports = new Map<string, Map<string, string>>();
	for (const file of files) {
		const text = read(file) ?? '';
		const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('.cjs') ? ts.ScriptKind.JS : ts.ScriptKind.TS);
		const visit = (n: ts.Node): void => {
			for (const kind of kindsOf(n, sf)) {
				operations.push({ file, top: topOf(n, sf), kind, line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1, text: n.getText(sf).replaceAll(/\s+/gu, ' ').slice(0, 120) });
			}
			ts.forEachChild(n, visit);
		};
		visit(sf);
		declarationsOf(sf, file, decls, computedCore);
		imports.set(file, importsOf(text, files));
	}
	for (const [key, { names }] of decls) for (const name of names) keyOf.set(`${key.split('#')[0] ?? ''}#${name}`, key);
	const entry = [...decls.keys()].filter((k) => k === 'exceptions.ts#main' || (k.startsWith('exceptions.ts#(statement') && [...(decls.get(k)?.refs ?? [])].includes('main')));
	const reached = new Set<string>();
	for (let k = entry.pop(); k !== undefined; k = entry.pop()) {
		if (reached.has(k)) continue;
		reached.add(k);
		const file = k.split('#')[0] ?? '';
		for (const r of decls.get(k)?.refs ?? []) {
			const target = r.startsWith('core.')
				? keyOf.get(`runner-core.cjs#${r.slice('core.'.length)}`)
				: (keyOf.get(`${file}#${r}`) ?? keyOf.get(imports.get(file)?.get(r) ?? ''));
			if (target !== undefined && !reached.has(target)) entry.push(target);
		}
	}
	return { files, operations, reached, computedCore };
}

/** The operations the check reaches: those standing in a reached declaration. */
export function reachedOperations(c: Census): Operation[] {
	return c.operations.filter((o) => c.reached.has(`${o.file}#${o.top.split(',')[0] ?? ''}`));
}

/** How an operation of the census is held (Appendix P, (b)): the refusal runs before it; or a finding that holds under both runtimes. */
export type Held = 'the refusal' | 'the case maps' | 'white space' | 'property escape' | 'case-blind';

/** One entry of the census: an operation's file, the top-level declaration it stands in, its kind, how many it holds, how it is held, and why there. */
export interface Reader {
	readonly file: string;
	readonly top: string;
	readonly kind: string;
	readonly count: number;
	readonly held: Held;
	readonly why?: string;
}

/** The holds each kind may take: a fold by the refusal alone, a case map by the refusal or the case maps' finding, and every other kind by its own finding. */
function holdsFor(kind: string): readonly Held[] {
	if (kind === 'normalize') return ['the refusal'];
	if (kind === 'toLowerCase' || kind === 'toUpperCase') return ['the refusal', 'the case maps'];
	if (kind === '\\s' || kind === 'trim' || kind === 'trimStart' || kind === 'trimEnd' || kind === 'Number' || kind === 'Number.parseInt') return ['white space'];
	if (kind.startsWith('\\p{') || kind.startsWith('\\P{')) return ['property escape'];
	if (kind === 'i') return ['case-blind'];
	return [];
}

/** How the reached operations and the census differ: each operation the census does not list, or lists by another count; each entry the source no longer holds; each entry held in a way its kind cannot be; and each computed name of `core`. */
export function censusDifferences(c: Census, census: readonly Reader[]): string[] {
	const found = new Map<string, Operation[]>();
	for (const o of reachedOperations(c)) {
		const k = `${o.file} ${o.top} ${o.kind}`;
		found.set(k, [...(found.get(k) ?? []), o]);
	}
	const listed = new Map(census.map((r) => [`${r.file} ${r.top} ${r.kind}`, r]));
	const out: string[] = [];
	for (const [k, ops] of found) {
		const r = listed.get(k);
		if (r === undefined) out.push(`reached, not listed: ${k} (${ops.map((o) => `${o.file}:${o.line} ${o.text}`).join('; ')})`);
		else if (r.count !== ops.length) out.push(`listed ${r.count}, reached ${ops.length}: ${k}`);
	}
	for (const [k, r] of listed) {
		if (!found.has(k)) out.push(`listed, not reached: ${k}`);
		if (!holdsFor(r.kind).includes(r.held)) out.push(`held as ${r.held}, which a ${r.kind} cannot be: ${k}`);
		if ((r.held === 'the refusal' || r.held === 'the case maps') && (r.why ?? '') === '') out.push(`held as ${r.held} with no why: ${k}`);
	}
	for (const at of c.computedCore) out.push(`a computed name of core, which the reach cannot follow: ${at}`);
	return out;
}
