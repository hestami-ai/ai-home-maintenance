// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — `REG-F-662` (the lead's junction ruling of 2026-11-19, part 3; roadmap L17c-1, row 7; the design's junction
// amendment) — THE CENSUS OF EVERY COPY SITE AND ITS RULE FOR LINKS.
//
// ── WHY ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// On Windows a junction needs no privilege, and Node's `lstat` calls it a link; and `cpSync`, given the helpers' options and no filter, follows one
// (the ruling's measurement A: the helpers' copy held the outside folder's file), and given a filter makes it a symbolic link, which Windows refuses
// (measurements B and E: the node tests' copy threw EPERM). So each copy has a rule for links, whether it says one or not. The ruling's remedy is
// two rules — a reading role's copy leaves every link out and names it (row 5); the node tests refuse a workspace holding one (row 6) — and this
// census, so that a new copy site, or a rule changed at one, is met at the gate: the guard, not only the measurement.
//
// ── WHAT IT READS ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// · THE SCOPE: the production source as `production-source.ts` defines it, one definition with `string-fallback-census.test.ts` (the survey's S7:
//   every `.ts` file under `apps`, `packages` and `scripts`, dependencies and build output, the tests and the mutation ledger left out).
// · THE SITES, read as code — a comment or a string is no site:
//   - each call of `cpSync(`, `cp(` (its name not after a letter: `cp(` or `fsp.cp(`, never `scp(`), `copyFileSync(` or `copyFile(` (its `fs`,
//     `fs/promises` and callback forms alike), by the name called; and each call of such a primitive imported from node's filesystem modules under
//     another name (`import { cpSync as copyTree }`), by that name;
//   - ⭐ (the lead's answer to round 1b's question 3 (a)) each reference to a copy primitive imported from node's filesystem modules — by the name it
//     is imported as, or through the module's namespace (`fsp.cp`) — that is no call's callee, no type position (`typeof cpSync`) and no import or
//     export specifier: a primitive handed on as a value;
//   each named `<file> › <the top-level function, class or variable it sits in> › <call> #<n>`, or `› <name> (value) #<n>` for a value, the n-th such
//   there in source order: a name an edit elsewhere in the file does not move. ⭑ Two copies none of these readings finds are listed by name: the
//   Historian's port copy (`historianWorkspaceFiles`, which calls no copy primitive) and the final copy's `copy(` in `copyWhole` — the parameter `main`
//   hands the primitive in as, at the value site `main › cpSync (value)`, whose rule is read at that call (its listing's `ruleAt`).
// · EACH SITE LISTED, with its kind — a unit's workspace, or not, and then an archive, a measurement, a build step, a run's results or a machine tool — its role as
//   read from the code, its rule for links as this package leaves it, and THE FACTS OF ITS SOURCE THAT MAKE THE RULE, read and compared:
//   - `filter`: the call's `filter` option — none; one that tests links (it calls `lstat` and `isSymbolicLink()`, itself or through this file's
//     functions); or one that tests none;
//   - `verbatimSymlinks`, `dereference`: the options as the call writes them (`—` where it does not);
//   - `sourceTestedForLinksFirst`: before the copy, in its function, the copy's source is handed to a call while an `isSymbolicLink()` call is made
//     there too, or handed to a function of this file that makes one (through this file's functions);
//   - `functionMakesLinks`: the copy's function makes a link (`symlinkSync`), itself or through this file's functions.
//   A value site has no call of its own to read: its listing names the listed call that carries its rule (`ruleAt`), which must be found.
// · A site the census does not list reddens it, as a listed site it does not find, and a fact its source does not hold.
// · ⭐ ITS RULE ON IMPORTS (the lead's answer to round 1b's question 3 (b)): the census follows calls within a file, never into an imported module. So
//   the link test of a copy's rule is written in the copy's own file, and the code round keeps it there: one imported from another module reads as
//   none.
// ⚠ ITS LIMITS, stated so it is not read wider than it is: it reads the place of a rule, not its reach — that a filter tests links, not what it
//   does with one; that a source is tested before its copy, not that the test refuses — so the two rules' behaviour is held by their own tests
//   (`stage-helper-run.test.ts` and `d84-driver.route.test.ts`, the helpers' copy and D84's showing of it; `phase7-rerun-commands.test.ts`, the
//   refusal). It reads the names an import binds, not scopes: a local that shadows an imported primitive is read as the primitive.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { LEDGER, NOT_SOURCE, PACKAGE_ROOT, productionFiles } from './production-source.js';

/** The copy primitives, by the names the patterns read. */
const COPY_PRIMITIVES: ReadonlySet<string> = new Set(['cpSync', 'cp', 'copyFileSync', 'copyFile']);

/** Node's filesystem modules, by the specifiers an import names them with. */
const FS_MODULES: ReadonlySet<string> = new Set(['fs', 'node:fs', 'fs/promises', 'node:fs/promises']);

/** A file's imports from node's filesystem modules: each copy primitive by the local name it is bound to, and each namespace or default import. */
function fsImportsOf(source: ts.SourceFile): { readonly bound: ReadonlyMap<string, string>; readonly spaces: ReadonlySet<string> } {
	const bound = new Map<string, string>();
	const spaces = new Set<string>();
	for (const statement of source.statements) {
		if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier) || !FS_MODULES.has(statement.moduleSpecifier.text)) continue;
		const clause = statement.importClause;
		if (clause?.name !== undefined) spaces.add(clause.name.text);
		const bindings = clause?.namedBindings;
		if (bindings !== undefined && ts.isNamespaceImport(bindings)) spaces.add(bindings.name.text);
		if (bindings !== undefined && ts.isNamedImports(bindings))
			for (const element of bindings.elements) {
				const imported = (element.propertyName ?? element.name).text;
				if (COPY_PRIMITIVES.has(imported)) bound.set(element.name.text, imported);
			}
	}
	return { bound, spaces };
}

/** Every call in `node`, nested ones included, in source order. */
function callsIn(node: ts.Node): ts.CallExpression[] {
	const out: ts.CallExpression[] = [];
	const visit = (n: ts.Node): void => {
		if (ts.isCallExpression(n)) out.push(n);
		ts.forEachChild(n, visit);
	};
	visit(node);
	return out;
}

/** A call's name as the patterns read it: the identifier called, or the name called after a `.` — never a longer name ending in it. */
function calleeName(call: ts.CallExpression): string | undefined {
	const e = call.expression;
	if (ts.isIdentifier(e)) return e.text;
	if (ts.isPropertyAccessExpression(e)) return e.name.text;
	return undefined;
}

const named =
	(...names: string[]) =>
	(c: ts.CallExpression): boolean =>
		names.includes(calleeName(c) ?? '');
const testsLink = (c: ts.CallExpression): boolean => ts.isPropertyAccessExpression(c.expression) && c.expression.name.text === 'isSymbolicLink';
const lstats = named('lstatSync', 'lstat');
const makesLink = named('symlinkSync', 'symlink');

/** The top-level statement `node` sits in, and its name: a function's or a class's, the variables' it declares, or `(top level)`. */
function holderOf(node: ts.Node, source: ts.SourceFile): { readonly name: string; readonly node: ts.Node } {
	let n = node;
	while (n.parent !== undefined && n.parent !== source) n = n.parent;
	if ((ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n)) && n.name !== undefined) return { name: n.name.text, node: n };
	if (ts.isVariableStatement(n)) return { name: n.declarationList.declarations.map((d) => d.name.getText(source)).join(', '), node: n };
	return { name: '(top level)', node: n };
}

/** This file's functions by name — declarations, and variables bound to an arrow function or a function expression — at any depth. */
function functionsOf(source: ts.SourceFile): ReadonlyMap<string, ts.Node> {
	const out = new Map<string, ts.Node>();
	const visit = (n: ts.Node): void => {
		if (ts.isFunctionDeclaration(n) && n.name !== undefined) out.set(n.name.text, n);
		else if (
			ts.isVariableDeclaration(n) &&
			ts.isIdentifier(n.name) &&
			n.initializer !== undefined &&
			(ts.isArrowFunction(n.initializer) || ts.isFunctionExpression(n.initializer))
		)
			out.set(n.name.text, n.initializer);
		ts.forEachChild(n, visit);
	};
	visit(source);
	return out;
}

/** Whether `node` makes a call `test` accepts — itself, or through the functions of this file it calls by name. */
function reaches(node: ts.Node, test: (c: ts.CallExpression) => boolean, functions: ReadonlyMap<string, ts.Node>, seen = new Set<ts.Node>()): boolean {
	if (seen.has(node)) return false;
	seen.add(node);
	return callsIn(node).some((c) => {
		if (test(c)) return true;
		const called = ts.isIdentifier(c.expression) ? functions.get(c.expression.text) : undefined;
		return called !== undefined && reaches(called, test, functions, seen);
	});
}

/** ⭐ THE FACTS OF A COPY SITE'S SOURCE THAT MAKE ITS RULE FOR LINKS (see the header). */
interface LinkFacts {
	readonly filter: 'none' | 'tests links by lstat' | 'tests no link' | 'not read here';
	readonly verbatimSymlinks: string;
	readonly dereference: string;
	readonly sourceTestedForLinksFirst: boolean;
	readonly functionMakesLinks: boolean;
}

/** An option of an options object written at the call, by name: its value as written, a shorthand's name, or a method's own node. */
function optionOf(options: ts.ObjectLiteralExpression | undefined, name: string): ts.Node | undefined {
	for (const p of options?.properties ?? []) {
		if (p.name === undefined || !ts.isIdentifier(p.name) || p.name.text !== name) continue;
		if (ts.isPropertyAssignment(p)) return p.initializer;
		if (ts.isShorthandPropertyAssignment(p)) return p.name;
		if (ts.isMethodDeclaration(p)) return p;
	}
	return undefined;
}

function filterFact(options: ts.ObjectLiteralExpression | undefined, functions: ReadonlyMap<string, ts.Node>): LinkFacts['filter'] {
	const filter = optionOf(options, 'filter');
	if (filter === undefined) return 'none';
	const fn = ts.isIdentifier(filter) ? functions.get(filter.text) : filter;
	if (fn === undefined) return 'not read here';
	return reaches(fn, lstats, functions) && reaches(fn, testsLink, functions) ? 'tests links by lstat' : 'tests no link';
}

function sourceTestedFirst(call: ts.CallExpression, holder: ts.Node, source: ts.SourceFile, functions: ReadonlyMap<string, ts.Node>): boolean {
	const from = call.arguments[0]?.getText(source);
	if (from === undefined) return false;
	const at = call.getStart(source);
	const before = callsIn(holder).filter((c) => c.getStart(source) < at);
	const given = before.filter((c) => c.arguments.some((a) => a.getText(source) === from));
	if (given.length > 0 && before.some(testsLink)) return true;
	return given.some((c) => {
		const called = ts.isIdentifier(c.expression) ? functions.get(c.expression.text) : undefined;
		return called !== undefined && reaches(called, testsLink, functions);
	});
}

function factsOf(call: ts.CallExpression, name: string, holder: ts.Node, source: ts.SourceFile, functions: ReadonlyMap<string, ts.Node>): LinkFacts {
	// ⭑ `copyFileSync`'s and `copyFile`'s third argument is a mode (or `copyFile`'s callback); every other site is `cpSync`-shaped, its options an
	// object written at the call or not read. `name` is the primitive's, an alias read as the primitive it binds.
	const takesOptions = name !== 'copyFileSync' && name !== 'copyFile';
	const third = takesOptions ? call.arguments[2] : undefined;
	const options = third !== undefined && ts.isObjectLiteralExpression(third) ? third : undefined;
	const unread = third !== undefined && (options === undefined || options.properties.some(ts.isSpreadAssignment));
	const written = (option: string): string => {
		if (unread) return 'not read here';
		return optionOf(options, option)?.getText(source) ?? '—';
	};
	return {
		filter: unread ? 'not read here' : filterFact(options, functions),
		verbatimSymlinks: written('verbatimSymlinks'),
		dereference: written('dereference'),
		sourceTestedForLinksFirst: sourceTestedFirst(call, holder, source, functions),
		functionMakesLinks: reaches(holder, makesLink, functions)
	};
}

/** A copy site found in a file: its name and the facts of its source. */
interface FoundSite {
	readonly site: string;
	readonly facts: LinkFacts;
}

/** Whether `node` sits in a type — `typeof cpSync`, a type argument, an annotation. */
function inType(node: ts.Node): boolean {
	for (let p = node.parent; p !== undefined; p = p.parent) if (ts.isTypeNode(p)) return true;
	return false;
}

/** Whether the identifier `id` is no value handed on: a name an import or an export binds, a callee, a property's or a declaration's own name, or a type. */
function namesNoValue(id: ts.Identifier): boolean {
	const p = id.parent;
	if (ts.isImportSpecifier(p) || ts.isImportClause(p) || ts.isNamespaceImport(p) || ts.isExportSpecifier(p)) return true;
	if (ts.isCallExpression(p) && p.expression === id) return true;
	if ((ts.isPropertyAccessExpression(p) || ts.isPropertyAssignment(p)) && p.name === id) return true;
	if ((ts.isVariableDeclaration(p) || ts.isParameter(p) || ts.isFunctionDeclaration(p) || ts.isBindingElement(p)) && p.name === id) return true;
	if (ts.isBindingElement(p) && p.propertyName === id) return true;
	return inType(id);
}

/** A value site's facts: a primitive handed on has no call there, so no option of it is read here; its rule is read where it is called (`ruleAt`). */
const valueFacts = (holder: ts.Node, functions: ReadonlyMap<string, ts.Node>): LinkFacts => ({
	filter: 'not read here',
	verbatimSymlinks: 'not read here',
	dereference: 'not read here',
	sourceTestedForLinksFirst: false,
	functionMakesLinks: reaches(holder, makesLink, functions)
});

/**
 * ⭐ THE COPY SITES OF ONE FILE, in source order, with their facts: each call the patterns read, each call of a primitive imported under another name,
 * and each call of a name listed for this file by name; and each copy primitive imported from node's filesystem modules handed on as a value.
 */
function sitesIn(path: string, text: string, byName: ReadonlySet<string> = new Set()): FoundSite[] {
	const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
	const functions = functionsOf(source);
	const { bound, spaces } = fsImportsOf(source);
	const counts = new Map<string, number>();
	const out: FoundSite[] = [];
	const add = (node: ts.Node, name: string, facts: (holder: ts.Node) => LinkFacts): void => {
		const holder = holderOf(node, source);
		const key = `${path} › ${holder.name} › ${name}`;
		const n = (counts.get(key) ?? 0) + 1;
		counts.set(key, n);
		out.push({ site: `${key} #${n}`, facts: facts(holder.node) });
	};
	const visit = (node: ts.Node): void => {
		if (ts.isCallExpression(node)) {
			const name = calleeName(node);
			const byItsName = name !== undefined && ts.isIdentifier(node.expression) && (bound.has(name) || byName.has(name));
			if (name !== undefined && (COPY_PRIMITIVES.has(name) || byItsName))
				add(node, name, (holder) => factsOf(node, bound.get(name) ?? name, holder, source, functions));
		} else if (ts.isIdentifier(node) && bound.has(node.text) && !namesNoValue(node)) add(node, `${node.text} (value)`, (holder) => valueFacts(holder, functions));
		else if (
			ts.isPropertyAccessExpression(node) &&
			ts.isIdentifier(node.expression) &&
			spaces.has(node.expression.text) &&
			COPY_PRIMITIVES.has(node.name.text) &&
			!(ts.isCallExpression(node.parent) && node.parent.expression === node) &&
			!inType(node)
		)
			add(node, `${node.getText(source)} (value)`, (holder) => valueFacts(holder, functions));
		ts.forEachChild(node, visit);
	};
	visit(source);
	return out;
}

type Kind = 'a unit’s workspace' | 'an archive' | 'a measurement' | 'a build step' | 'a run’s results' | 'a machine tool';

/** A listed copy site: its name, its kind, its role as read from the code, its rule for links, and the facts of its source that make the rule. */
interface ListedSite {
	readonly site: string;
	readonly kind: Kind;
	readonly role: string;
	readonly rule: string;
	readonly facts: Partial<LinkFacts>;
	/** Found by this name, not by the patterns: a copy primitive handed on as a value, called by the name it is handed as. */
	readonly byName?: string;
	/** A value site's: the listed call its rule is read at, where the primitive handed on is called. */
	readonly ruleAt?: string;
}

/**
 * ⭐⭐ THE LISTED SITES — the nine calls the patterns find at this package's base (`b369669c`; their lines in the round's report), the one value site
 * (`finalize-run.ts`, 185 at the base), and the final copy's call, found by name. The two rules this package changes name only the fact that makes
 * them; every other site pins each fact of its rule as it is today.
 */
const LISTED: readonly ListedSite[] = [
	{
		site: 'apps/rph-demo/src/lib/server/assurance/stage-helper-run.ts › helperCopyOf › cpSync #1',
		kind: 'a unit’s workspace',
		role: 'the helpers’ copy: the Undertaking’s shared workspace, copied for the Hypothesizer and the Unsticking Agent to work in (runStageHelper), and shown by D84’s driver (d84-roles.ts)',
		rule: 'leaves every link out, by lstat, and names each in the helper’s limitations by its path in the workspace, and its target where that is inside the workspace, never an absolute path (the junction ruling, part 1, as the lead set its words; held by stage-helper-run.test.ts, and D84’s showing of the copy by d84-driver.route.test.ts)',
		facts: { filter: 'tests links by lstat' }
	},
	{
		site: 'scripts/phase7/node-tests.ts › copyWorkspace › cpSync #1',
		kind: 'a unit’s workspace',
		role: 'the node tests’ copy: a unit’s archived workspace, .git left out, copied to the OS temp folder for its node --test commands (rerun-commands.ts, seeded-faults.ts, spawn-check.ts)',
		rule: 'refuses a workspace holding a link, naming each, before it makes its folder or copies (the junction ruling, part 2, as the lead set its words; the refusal, its words and its order held by phase7-rerun-commands.test.ts, directly and through the re-runner)',
		facts: { sourceTestedForLinksFirst: true }
	},
	{
		site: 'apps/rph-demo/src/lib/server/measurement/d84-folder.ts › copyFromArchive › copyFileSync #1',
		kind: 'a measurement',
		role: 'D84’s copy of a run archive’s two stores into the measurement’s folder',
		rule: 'as today: the bytes at the store’s path, a link there followed and none tested for first; each copy held to the archive’s recorded sha256',
		facts: { sourceTestedForLinksFirst: false }
	},
	{
		site: 'apps/rph-demo/src/lib/server/measurement/d84-folder.ts › copyFromArchive › copyFileSync #2',
		kind: 'a measurement',
		role: 'D84’s copy of a run archive’s purge records, beside the copied workspace',
		rule: 'as today: the bytes at the purge record’s path, a link there followed and none tested for first',
		facts: { sourceTestedForLinksFirst: false }
	},
	{
		site: 'apps/rph-demo/src/lib/server/measurement/d84-probes.ts › probeFolderFrom › cpSync #1',
		kind: 'a measurement',
		role: 'D84’s probe folder: each file or folder a probe’s definition plants, copied in by its name, into the folder its print-mode call reads — a reading role’s copy',
		rule: 'as today, not changed in this package: each planted entry copied by its own call with the helpers’ options, no filter and verbatimSymlinks: true, though its comment says links are kept as links. On this host a planted entry that is itself a junction makes cpSync throw EPERM, so that probe is refused in the filesystem’s words, never followed; a junction inside a planted folder is followed, the content it reaches copied in as a folder (both measured once, round 1b’s probe 4). plantedLinkDifferences compares two folders made the same way, so it does not see the second; and d84-probes.test.ts’s cpSync stand-in makes a junction for a planted link, as a host that allows links would, so no test there sees this host’s behaviour',
		facts: { filter: 'none', verbatimSymlinks: 'true', dereference: '—', sourceTestedForLinksFirst: false }
	},
	{
		site: 'scripts/gen-freshness.ts › (top level) › cpSync #1',
		kind: 'a build step',
		role: 'the generators’ freshness check (gen:check): each generating package’s source, copied into a scratch folder under node_modules to be generated again and compared',
		rule: 'as today: a filter by name that tests no link, so a link is handed to cpSync, which, given a filter, makes it a link (the ruling’s measurements B and E); over the repository’s own sources',
		facts: { filter: 'tests no link', verbatimSymlinks: '—', dereference: '—', sourceTestedForLinksFirst: false }
	},
	{
		site: 'scripts/phase7/continuation-custody.ts › copyVerifiedFile › copyFileSync #1',
		kind: 'an archive',
		role: 'D80 N5’s sealed and working copies of a predecessor’s final stores, workspace and sessions, plus the sealed snapshot',
		rule: 'the selected trees are walked without links, and before each file is copied lstat must identify a regular file. Each destination is created exclusively and its SHA-256 must match the checked source',
		facts: { sourceTestedForLinksFirst: true }
	},
	{
		site: 'scripts/phase7/finalize-run.ts › main › cpSync #1',
		kind: 'a run’s results',
		role: 'the run’s Playwright results (results-live-exec.json), copied into its final copy',
		rule: 'as today: one file, copied as cpSync copies it — no filter, no dereference, no verbatimSymlinks',
		facts: { filter: 'none', verbatimSymlinks: '—', dereference: '—', sourceTestedForLinksFirst: false }
	},
	{
		site: 'scripts/phase7/finalize-run.ts › main › cpSync (value) #1',
		kind: 'an archive',
		role: 'the primitive main hands copyWhole as its copy (o.copy ?? cpSync): the final copy of the run folder',
		rule: 'as today: its rule is copyWhole’s call of it, listed by name — each link left out by an lstat filter, then made as a link',
		facts: {},
		ruleAt: 'scripts/phase7/finalize-run.ts › copyWhole › copy #1'
	},
	{
		site: 'scripts/phase7/finalize-run.ts › copyWhole › copy #1',
		kind: 'an archive',
		role: 'the run folder, every unit’s workspace in it, copied whole to <run>-final by the primitive main hands in (the value site above): a call of its parameter copy, which no pattern finds',
		rule: 'as today: each link left out of the copy by an lstat filter, then made as a link with its target’s text — never followed',
		facts: { filter: 'tests links by lstat', verbatimSymlinks: '—', dereference: '—', functionMakesLinks: true },
		byName: 'copy'
	},
	{
		site: 'scripts/phase7/run-archive.ts › copyTreeExact › copyFileSync #1',
		kind: 'an archive',
		role: 'D6’s copy, byte for byte, of a unit’s workspace, its process output and its sessions into its archive (copyIfPresent), and D84’s copy of an archive’s back (copyFromArchive)',
		rule: 'as today: each link kept as a link, never followed — a file copied only once lstat says it is no link, and a link made as a link with its target’s text',
		facts: { sourceTestedForLinksFirst: true, functionMakesLinks: true }
	},
	{
		site: 'scripts/phase7/run-archive.ts › archiveUnit › copyFileSync #1',
		kind: 'an archive',
		role: 'the unit’s purge records, each beside its workspace or its process output, copied into its archive',
		rule: 'as today: the bytes at the purge record’s path, a link there followed and none tested for first',
		facts: { sourceTestedForLinksFirst: false }
	},
	{
		site: 'scripts/sonar/engine.ts › copyOne › copyFileSync #1',
		kind: 'a machine tool',
		role: 'the Sonar engine of record, copied file by file from an extension’s folder into the engine’s own (place, JAN-SONARCM S1d)',
		rule: 'copies only files the committed list names, after the source is held to that list: an entry lstat does not call a plain file, a link among them, refuses the whole copy before its first file (faultOf’s "no plain file"; held by sonar-runner.test.ts). The package.json, copied last, is judged by the versions `findEngine` reads in it and not by the list, so a link there would be followed. The call itself tests nothing',
		facts: { sourceTestedForLinksFirst: false, functionMakesLinks: false }
	}
];

/**
 * ⭐ THE HISTORIAN'S PORT COPY, LISTED BY NAME: it calls no copy primitive, so no pattern finds it. Its rule is read from two places: the copy reads
 * through the `Workspace` port (`list`, then `readFile`) and calls no copy primitive itself; and the port's walk skips a link it finds by `lstat`.
 */
const PORT_COPY = {
	site: 'apps/rph-demo/src/lib/server/tools/devin-historian.ts › historianWorkspaceFiles',
	kind: 'a unit’s workspace',
	role: 'the Historian’s copy of the shared workspace (historianInputOf): each file read through the Workspace port, its list then its readFile',
	rule: 'as today: a link is not listed by the port’s walk (filesystem-workspace.ts, livePaths: lstat, and a link skipped), so it is left out, unnamed',
	walk: 'apps/rph-demo/src/lib/server/execution/filesystem-workspace.ts › livePaths'
} as const;

const fileOf = (site: string): string => site.split(' › ')[0] ?? '';

/** A function of a file's text, by name (`functionsOf`). */
function functionIn(path: string, text: string, name: string): ts.Node | undefined {
	return functionsOf(ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)).get(name);
}

/** Whether `node` holds `if (… .isSymbolicLink()) continue;` — a link skipped. */
function skipsLinks(node: ts.Node): boolean {
	let found = false;
	const visit = (n: ts.Node): void => {
		if (ts.isIfStatement(n) && callsIn(n.expression).some(testsLink)) {
			const then = ts.isBlock(n.thenStatement) && n.thenStatement.statements.length === 1 ? n.thenStatement.statements[0] : n.thenStatement;
			if (then !== undefined && ts.isContinueStatement(then)) found = true;
		}
		ts.forEachChild(n, visit);
	};
	visit(node);
	return found;
}

/** What the port copy's source disagrees with in its rule; `[]` where it holds. */
function portCopyProblems(read: (path: string) => string): string[] {
	const disagree = (why: string) => `${PORT_COPY.site} (${PORT_COPY.kind}): its rule — ${PORT_COPY.rule} — and its source disagree: ${why}`;
	const problems: string[] = [];
	const copyAt = fileOf(PORT_COPY.site);
	const copy = functionIn(copyAt, read(copyAt), 'historianWorkspaceFiles');
	if (copy === undefined) problems.push(`${PORT_COPY.site}: listed, and not found in the source`);
	else {
		const calls = callsIn(copy);
		if (!calls.some(named('list')) || !calls.some(named('readFile'))) problems.push(disagree('it does not read through the port’s list and readFile'));
		if (calls.some((c) => COPY_PRIMITIVES.has(calleeName(c) ?? ''))) problems.push(disagree('it calls a copy primitive itself'));
	}
	const walkAt = fileOf(PORT_COPY.walk);
	const walk = functionIn(walkAt, read(walkAt), 'livePaths');
	if (walk === undefined) problems.push(`${PORT_COPY.walk}: the port’s walk its rule is read from is not found`);
	else if (!(callsIn(walk).some(lstats) && skipsLinks(walk))) problems.push(disagree('the port’s walk does not skip a link it finds by lstat'));
	return problems;
}

/** ⭐ WHAT THE FOUND SITES AND THE LISTING DISAGREE ON: a site not listed, a listed site not found, and each fact of a rule its source does not hold. */
function problemsOf(found: readonly FoundSite[], listed: readonly ListedSite[]): string[] {
	const byKey = new Map(found.map((f) => [f.site, f] as const));
	const listedKeys = new Set(listed.map((l) => l.site));
	const problems: string[] = [];
	for (const f of found)
		if (!listedKeys.has(f.site)) problems.push(`${f.site}: a copy site the census does not list — list it, with its role and its rule for links`);
	for (const l of listed) {
		const f = byKey.get(l.site);
		if (f === undefined) {
			problems.push(`${l.site}: listed, and not found in the source`);
			continue;
		}
		for (const [fact, needed] of Object.entries(l.facts)) {
			const actual = f.facts[fact as keyof LinkFacts];
			if (actual !== needed)
				problems.push(`${l.site} (${l.kind}): its rule — ${l.rule} — and its source disagree: ${fact} is ${String(actual)}, where the rule needs ${String(needed)}`);
		}
		if (l.ruleAt !== undefined && !(listedKeys.has(l.ruleAt) && byKey.has(l.ruleAt)))
			problems.push(`${l.site}: its rule is read at ${l.ruleAt}, which is not a listed site found in the source`);
	}
	return problems;
}

/** ⭐ THE CENSUS over the production source: every problem, the port copy's with them. */
function census(): string[] {
	const read = (path: string): string => readFileSync(join(PACKAGE_ROOT, path), 'utf8');
	const byName = new Map<string, Set<string>>();
	for (const l of LISTED) if (l.byName !== undefined) byName.set(fileOf(l.site), new Set([...(byName.get(fileOf(l.site)) ?? []), l.byName]));
	const found = productionFiles().flatMap((path) => sitesIn(path, read(path), byName.get(path)));
	return [...problemsOf(found, LISTED), ...portCopyProblems(read)];
}

// ── THE FIXTURES of the controls: each a form its name says, `TODAY` as it stands at this package's base. ──────────────────────────────────────
/** Its own red: copy sites no listing names — `cpSync(`, `fsp.cp(`, `copyFile(` in its `fs/promises` and its callback forms, and a primitive called
 *  under the name it is imported as — and a comment, a string and a call whose name ends in `cp`, none of them a site. */
const UNLISTED = [
	"import { copyFile, copyFileSync as copyOne, cpSync } from 'node:fs';",
	"import * as fsp from 'node:fs/promises';",
	'// cpSync(from, to) in a comment is no copy site, nor is the text cp( in a string.',
	'export async function copyForAReader(from: string, to: string): Promise<void> {',
	'\tcpSync(from, to, { recursive: true });',
	'\tawait fsp.cp(from, to, { recursive: true });',
	'\tawait fsp.copyFile(from, to);',
	'\tcopyFile(from, to, () => undefined);',
	'\tcopyOne(from, to, 1);',
	'\tconst scp = (text: string): string => text;',
	"\tscp('cp(');",
	'}'
].join('\n');
/** A copy primitive handed on as a value — by its name, under another name, through its namespace — beside a call of one, a type, an import, an
 *  export and a local named as a primitive is, none of them a value site. */
const VALUES = [
	"import { copyFileSync as copyOne, cpSync } from 'node:fs';",
	"import * as fsp from 'node:fs/promises';",
	'export { cpSync };',
	'type Copy = typeof cpSync;',
	'export function chooseCopy(o: { readonly copy?: Copy }): unknown {',
	'\tconst handed = o.copy ?? cpSync;',
	'\tconst later = [copyOne, fsp.cp];',
	"\tcpSync('a', 'b');",
	'\tconst cp = later.length;',
	'\treturn cp > 0 ? handed : later;',
	'}'
].join('\n');
const HELPERS_TODAY = [
	"import { cpSync } from 'node:fs';",
	'export function helperCopyOf(dir: string, copyDir: string): void {',
	'\tcpSync(dir, copyDir, { recursive: true, verbatimSymlinks: true, errorOnExist: true, force: false });',
	'}'
].join('\n');
/** The ruling's filter (its measurement C), each link left out named. */
const HELPERS_REMEDY = [
	"import { cpSync, lstatSync, readlinkSync } from 'node:fs';",
	'export function helperCopyOf(dir: string, copyDir: string, left: string[]): void {',
	'\tcpSync(dir, copyDir, {',
	'\t\trecursive: true,',
	'\t\terrorOnExist: true,',
	'\t\tforce: false,',
	'\t\tfilter: (source) => {',
	'\t\t\tif (!lstatSync(source).isSymbolicLink()) return true;',
	'\t\t\tleft.push(`${source} -> ${readlinkSync(source)}`);',
	'\t\t\treturn false;',
	'\t\t}',
	'\t});',
	'}'
].join('\n');
const NODE_TESTS_TODAY = [
	"import { cpSync, mkdtempSync, statSync } from 'node:fs';",
	"import { tmpdir } from 'node:os';",
	"import { basename, join } from 'node:path';",
	'export function copyWorkspace(workspace: string, label: string): string {',
	'\tif (!statSync(workspace).isDirectory()) throw new Error(`not a workspace folder: ${basename(workspace)}`);',
	'\tconst dir = mkdtempSync(join(tmpdir(), `jpwb-p7-${label}-`));',
	"\tcpSync(workspace, dir, { recursive: true, filter: (source) => basename(source) !== '.git' });",
	'\treturn dir;',
	'}'
].join('\n');
/** A refusal before the copy, by a walk of this file given the workspace. */
const NODE_TESTS_REMEDY = [
	"import { cpSync, lstatSync, mkdtempSync, readdirSync } from 'node:fs';",
	"import { tmpdir } from 'node:os';",
	"import { basename, join } from 'node:path';",
	"function linksIn(dir: string, rel = ''): string[] {",
	'\treturn readdirSync(dir).flatMap((name) => {',
	'\t\tconst path = join(dir, name);',
	'\t\tif (lstatSync(path).isSymbolicLink()) return [`${rel}${name}`];',
	'\t\treturn lstatSync(path).isDirectory() ? linksIn(path, `${rel}${name}/`) : [];',
	'\t});',
	'}',
	'export function copyWorkspace(workspace: string, label: string): string {',
	'\tconst links = linksIn(workspace);',
	"\tif (links.length > 0) throw new Error(`refused: the workspace holds a link: ${links.join(', ')}`);",
	'\tconst dir = mkdtempSync(join(tmpdir(), `jpwb-p7-${label}-`));',
	"\tcpSync(workspace, dir, { recursive: true, filter: (source) => basename(source) !== '.git' });",
	'\treturn dir;',
	'}'
].join('\n');
/** A link test of another path than the one copied, by a function of this file. */
const ANOTHER_PATH = [
	"import { copyFileSync, existsSync, lstatSync } from 'node:fs';",
	'function linkAt(path: string): boolean {',
	'\treturn lstatSync(path).isSymbolicLink();',
	'}',
	'export function archive(workspace: string, kept: string, to: string): void {',
	'\tif (linkAt(workspace)) return;',
	'\tif (existsSync(kept)) copyFileSync(kept, to);',
	'}'
].join('\n');
/** A file copied only once `lstat` says it is no link, a link made as a link: the archive's form. */
const KEEPS_LINKS = [
	"import { copyFileSync, lstatSync, readlinkSync, symlinkSync } from 'node:fs';",
	'function made(from: string, to: string): void {',
	'\tsymlinkSync(readlinkSync(from), to);',
	'}',
	'export function copyKeepingLinks(from: string, to: string): void {',
	'\tif (lstatSync(from).isSymbolicLink()) made(from, to);',
	'\telse copyFileSync(from, to);',
	'}'
].join('\n');
const PORT_WALK = [
	'async function livePaths(dir: string, out: string[]): Promise<void> {',
	'\tfor (const name of await readdir(dir)) {',
	'\t\tconst info = await lstat(join(dir, name));',
	'\t\tif (info.isSymbolicLink()) continue;',
	'\t\tif (info.isDirectory()) await livePaths(join(dir, name), out);',
	'\t\telse out.push(name);',
	'\t}',
	'}'
].join('\n');
/** A walk by `stat`, which follows a junction: the form the port's walk replaced. */
const FOLLOWING_WALK = [
	'async function livePaths(dir: string, out: string[]): Promise<void> {',
	'\tfor (const name of await readdir(dir)) {',
	'\t\tconst info = await stat(join(dir, name));',
	'\t\tif (info.isDirectory()) await livePaths(join(dir, name), out);',
	'\t\telse out.push(name);',
	'\t}',
	'}'
].join('\n');

describe('⭐⭐ L17c-1 (REG-F-662) — the census of every copy site and its rule for links', () => {
	it('⛔ RED FIRST — L17c-1 (REG-F-662): every copy site in the production source is listed with its role and its rule for links, and each rule holds in its source — the helpers’ copy leaves every link out, the node tests’ copy refuses one, every other site as it is today', () => {
		expect(census(), 'the copy sites and their rules for links, as listed, are not the source’s').toEqual([]);
	});

	// ⭐ ITS OWN RED FIRST: a site the census does not list is named, and once listed is not — so `[]` above is not the answer of a census blind to sites.
	it('⭐ CONTROL — L17c-1 (REG-F-662): its own red — a fixture holding copy sites the census does not list names each, cpSync(, fsp.cp(, copyFile( in its promise and its callback forms and a primitive called under the name it is imported as alike, and once listed they are not named; a comment, a string and a call whose name ends in cp are no site', () => {
		const found = sitesIn('scripts/a-new-copy.ts', UNLISTED);
		const sites = [
			'scripts/a-new-copy.ts › copyForAReader › cpSync #1',
			'scripts/a-new-copy.ts › copyForAReader › cp #1',
			'scripts/a-new-copy.ts › copyForAReader › copyFile #1',
			'scripts/a-new-copy.ts › copyForAReader › copyFile #2',
			'scripts/a-new-copy.ts › copyForAReader › copyOne #1'
		];
		expect(
			found.map((f) => f.site),
			'arrangement: the fixture’s copy sites, as the census reads them'
		).toEqual(sites);
		expect.soft(problemsOf(found, []), 'a copy site the census does not list is not named').toEqual(
			sites.map((site) => `${site}: a copy site the census does not list — list it, with its role and its rule for links`)
		);
		const listed: ListedSite[] = found.map((f) => ({ site: f.site, kind: 'a build step', role: 'a fixture', rule: 'a fixture', facts: {} }));
		expect.soft(problemsOf(found, listed), 'a copy site the census lists is named').toEqual([]);
		// ⭑ Their third argument is a callback and a mode, never options: read as `cpSync`'s, each would be an option the census cannot read.
		expect.soft(
			found.filter((f) => f.site.endsWith('copyFile #2') || f.site.endsWith('copyOne #1')).map((f) => f.facts.filter),
			'a callback copyFile, or copyFileSync under another name, is not read as the primitive it is'
		).toEqual(['none', 'none']);
	});

	// ⭐ A PRIMITIVE HANDED ON AS A VALUE IS A SITE (the lead's answer to round 1b's question 3 (a)): its own red, the look-alikes that are no value
	// site, and the rule of a value site read at the call it names, which must be listed and found.
	it('⭐ CONTROL — L17c-1 (REG-F-662): a copy primitive handed on as a value is a site — by its name, under another name or through its namespace — and a call of one, a type, an import, an export and a local that shares a primitive’s name are no value site; its rule is read at the listed call it names', () => {
		const found = sitesIn('scripts/a-new-hand-off.ts', VALUES);
		const sites = [
			'scripts/a-new-hand-off.ts › chooseCopy › cpSync (value) #1',
			'scripts/a-new-hand-off.ts › chooseCopy › copyOne (value) #1',
			'scripts/a-new-hand-off.ts › chooseCopy › fsp.cp (value) #1',
			'scripts/a-new-hand-off.ts › chooseCopy › cpSync #1'
		];
		expect(
			found.map((f) => f.site),
			'arrangement: the fixture’s sites, as the census reads them'
		).toEqual(sites);
		expect.soft(problemsOf(found, []), 'a value site the census does not list is not named').toEqual(
			sites.map((site) => `${site}: a copy site the census does not list — list it, with its role and its rule for links`)
		);
		const listed: ListedSite[] = found.map((f) => ({ site: f.site, kind: 'a build step', role: 'a fixture', rule: 'a fixture', facts: {} }));
		expect.soft(problemsOf(found, listed), 'a value site the census lists is named').toEqual([]);
		const [first, ...rest] = listed;
		const pointing: ListedSite[] = first === undefined ? [] : [{ ...first, ruleAt: 'scripts/a-new-hand-off.ts › chooseCopy › cpSync #1' }, ...rest];
		expect.soft(problemsOf(found, pointing), 'a value site whose rule is read at a listed, found call is named').toEqual([]);
		const astray: ListedSite[] = first === undefined ? [] : [{ ...first, ruleAt: 'scripts/a-new-hand-off.ts › nowhere › copy #1' }, ...rest];
		expect.soft(problemsOf(found, astray), 'a value site whose rule is read at no listed, found site is not named').toEqual([
			'scripts/a-new-hand-off.ts › chooseCopy › cpSync (value) #1: its rule is read at scripts/a-new-hand-off.ts › nowhere › copy #1, which is not a listed site found in the source'
		]);
	});

	// ⭐ THE RULE CHECKS SEE BOTH ANSWERS: each fact read true of one fixture and false of another — the two rules this package builds read as met by the
	// ruling's forms and unmet by today's, so the census can turn green, and cannot be green by a reader that answers one way.
	it('⭐ CONTROL — L17c-1 (REG-F-662): the rule checks see both answers — the ruling’s lstat filter and a refusal before the copy read as the two rules and the forms they replace do not; a link test of another path is none; the port’s walk skips a link found by lstat, and a walk by stat does not', () => {
		const factsOf1 = (text: string): LinkFacts | undefined => sitesIn('fixture.ts', text)[0]?.facts;
		expect.soft(factsOf1(HELPERS_TODAY)?.filter, 'the helpers’ copy as it stands').toBe('none');
		expect.soft(factsOf1(HELPERS_TODAY)?.verbatimSymlinks, 'the helpers’ copy as it stands: its option').toBe('true');
		expect.soft(factsOf1(HELPERS_REMEDY)?.filter, 'the ruling’s filter').toBe('tests links by lstat');
		expect.soft(factsOf1(HELPERS_REMEDY)?.verbatimSymlinks, 'the ruling’s filter: no option').toBe('—');
		expect.soft(factsOf1(NODE_TESTS_TODAY)?.filter, 'a filter by name').toBe('tests no link');
		expect.soft(factsOf1(NODE_TESTS_TODAY)?.sourceTestedForLinksFirst, 'the node tests’ copy as it stands').toBe(false);
		expect.soft(factsOf1(NODE_TESTS_REMEDY)?.sourceTestedForLinksFirst, 'a refusal before the copy, by a walk of this file').toBe(true);
		expect.soft(factsOf1(ANOTHER_PATH)?.sourceTestedForLinksFirst, 'a link test of another path').toBe(false);
		expect.soft(factsOf1(KEEPS_LINKS)?.sourceTestedForLinksFirst, 'the archive’s form: lstat, then the copy').toBe(true);
		expect.soft(factsOf1(KEEPS_LINKS)?.functionMakesLinks, 'the archive’s form: a link made as a link').toBe(true);
		expect.soft(factsOf1(HELPERS_TODAY)?.functionMakesLinks, 'a copy whose function makes no link').toBe(false);
		const walkOf = (text: string): ts.Node | undefined => functionIn('fixture.ts', text, 'livePaths');
		const portWalk = walkOf(PORT_WALK);
		const followingWalk = walkOf(FOLLOWING_WALK);
		expect.soft(portWalk !== undefined && skipsLinks(portWalk), 'the port’s walk, a link found by lstat and skipped').toBe(true);
		expect.soft(followingWalk !== undefined && skipsLinks(followingWalk), 'a walk by stat').toBe(false);
	});

	it('⭐ CONTROL — L17c-1 (REG-F-662): the census reads the production source — the file of every site it lists among it, no test and not the ledger', () => {
		const files = productionFiles();
		const listedFiles = [...new Set([...LISTED.map((l) => fileOf(l.site)), fileOf(PORT_COPY.site), fileOf(PORT_COPY.walk)])];
		expect.soft(listedFiles.filter((f) => !files.includes(f)), 'a file of a listed site is not read').toEqual([]);
		expect.soft(files.filter((f) => f.endsWith('.test.ts') || f === LEDGER), 'a test or the ledger is read').toEqual([]);
		expect.soft(files.filter((f) => f.split('/').some((segment) => NOT_SOURCE.has(segment))), 'dependencies or build output are read').toEqual([]);
	});
});
