// @ts-check
'use strict';
/**
 * The Sonar runner's decisions, apart from its input and output (JAN-SONARCM D-1; roadmap S1).
 *
 * `batch-runner.cjs` drives the SonarLint language server; every judgment it makes is a function here, so the gate can
 * test each one without starting an engine (`verif/sonar-runner.test.ts`):
 * - THE ENGINE (V-1). The extension is the one whose own `package.json` names the matrix's pinned version, never the
 *   highest installed. The language server, SonarJS and the bundled JRE it carries must equal their matrix rows
 *   (`check: "runner"`). Anything else is refused by name, both versions in the message.
 * - THE RULE SET (V-4). `rules.json` lists the rules to run. The server's settings are changes against its defaults
 *   (F-3), so the runner asks the server for them (`sonarlint/listAllRules`) and sends the differences: rules listed but
 *   off by default, on; defaults of the governed repositories not listed, off; and the listed parameters. A listed rule
 *   the engine does not have is refused. The server's echo of what it applied must equal what was sent.
 * - THE SCOPE (V-3). The census (`scope-census.json`, written from `sonar-project.properties`) names the files; a file
 *   outside it is refused. The properties' tsconfig globs go to the server as an analyzer property, and the server's
 *   own list of the tsconfigs it found must equal the census's.
 * - THE OUTPUT (V-20, J4). A run writes into a new, empty folder. Resuming is explicit and reuses a file's result only
 *   when the file's bytes, the engine, the rule set and the census are all unchanged. A listed file with no fresh
 *   result is reported as not analysed, never skipped in silence.
 * - WHAT WAS ANALYSED (S4). A file counts as analysed only when the JS/TS analyzer's own line names it ("Cache HIT:
 *   Reusing program for" or "Cache MISS: Creating new program for" the file), no failure line names it, and the
 *   analysis it was in neither failed as a whole nor had its result skipped. The server logs "Analysis detected 0
 *   issues" for a file it dropped too. A line that names a file counts for that file, by the path it names, whenever
 *   it arrives; a line that names none (a failure of the whole analysis, or a result skipped) counts for each file the
 *   analysis it arrives in lists, or for an empty list the file open when it began (F-3, F-19, F-47).
 * - WHAT IT RECORDS (S4, Design F §3, §5.5; the run schema `/5`). A file not analysed carries its `kind`, the runner's
 *   fixed word for why, and, where the server gave words, `said`: the server's own, never the runner's (R6-3: on an
 *   account named `server`, the redaction cut the runner's words in a reason, and every sweep on that account was
 *   refused). The runner's words are rendered from the kind (`notAnalysedText`). Each finding carries its `code`: the
 *   line of the text the runner sent, as §2 splits it. The server's texts are written as the server gave them, but for
 *   one thing: a finding's message has the checkout's path written `<root>`, so that two checkouts' runs compare (B7-7).
 * - WHAT THE RUNNER AND THE SWEEP SHARE (S4, Design F §9's shared pieces). What the runner (Node) and the sweep, the
 *   check and the monthly step (Bun) must read alike is defined here once, and the TypeScript tooling re-exports it:
 *   git's environment for the tooling (ENV-5), the one count of uncommitted paths (§5.1), the splitter, white space
 *   and a finding's identity (§2), the scope settings' hash, the baseline's and the page's paths, the kinds of a file
 *   not analysed and their words (R6-3), and the PATH test (§5.5). And one module the sweep's redaction and the record's
 *   guard both import (§5.5): where a machine path begins (its forms, each with its own begin test), the folder
 *   literals, and where one of the account's names begins. And, since Design F 8.8, the code units Bun's regular
 *   expressions read with a following character as one (`bunMisreadUnits`), which the check and the sweep refuse and
 *   the redaction's search blanks, before any such expression reads a text from outside the program; and the code
 *   points whose folds Bun's Unicode data and Node's give differently (`bunFoldedPoints`), which the check refuses.
 *
 * No machine path is written here or in any file of this folder (V-2): locations come from
 * `scripts/toolchain/machine-paths.json`, relative to the profile or an environment variable.
 */

const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const RULE_SET_SCHEMA = 'jpwb-sonar-rule-set/1';
const CENSUS_SCHEMA = 'jpwb-sonar-scope-census/1';
const RUN_SCHEMA = 'jpwb-sonar-run/5';
/**
 * The JPWB root's place below its repository's top, as `git rev-parse --show-prefix` prints it. `git status
 * --porcelain` prints paths from the top whatever folder it runs in, so the one count strips this (Design F §6).
 */
const JPWB_PREFIX = 'JanumiCode/janumiprofessionalworkbench/';
/** The engine baseline, which the sweep writes. */
const BASELINE_FILE = 'verif/floors/sonar-engine.baseline.json';
/** The operations page, whose §9 lists each recorded sweep. */
const OPERATIONS_PAGE = 'docs/operations/sonarqube.md';

/** A backslash, built rather than escaped. */
const BACKSLASH = String.fromCodePoint(92);

/**
 * A path without its trailing slashes, by a loop, not a pattern that backtracks.
 * @param {string} p
 * @returns {string}
 */
function withoutTrailingSlashes(p) {
	let end = p.length;
	while (end > 0 && p.charAt(end - 1) === '/') end--;
	return p.slice(0, end);
}

/** The runner's exit codes. */
const EXIT = Object.freeze({ OK: 0, REFUSED: 2, NOTHING: 3, INCOMPLETE: 4 });

/** A refusal: the run cannot be trusted, so it does not start or does not go on (exit 2). */
class Refusal extends Error {
	/** @param {string} message */
	constructor(message) {
		super(message);
		this.name = 'Refusal';
	}
}

// ── the engine ───────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @typedef {{ extension: string, languageServer: string, sonarjs: string, jre: string, node: string }} Pins
 * @typedef {{ languageServer: string, jre: string, javaBin: string, analyzers: string, analyzerJars: string[], eslintBridge: string }} Layout
 * @typedef {{ roots: string[], extensionDir: string, layout: Layout }} SonarLintPaths
 */

/**
 * The engine the matrix pins: the extension's version, the three rows it bundles and the day-to-day Node.
 * @param {any} matrix the parsed `scripts/toolchain/matrix.json`
 * @returns {Pins}
 */
function pinsFromMatrix(matrix) {
	/** @param {string} component */
	const observed = (component) => {
		const row = (matrix?.machine ?? []).find((/** @type {any} */ m) => m?.component === component);
		if (typeof row?.observed !== 'string' || row.observed === '') throw new Refusal(`the matrix has no ${component} row`);
		return row.observed;
	};
	const node = matrix?.node?.dayToDay;
	if (typeof node !== 'string' || node === '') throw new Refusal('the matrix records no day-to-day Node');
	return {
		extension: observed('sonarlint'),
		languageServer: observed('sonarlint-language-server'),
		sonarjs: observed('sonarjs'),
		jre: observed('sonarlint-jre'),
		node
	};
}

/**
 * The SonarLint locations in `machine-paths.json`, refused when a part the runner needs is missing.
 * @param {any} machinePaths
 * @returns {SonarLintPaths}
 */
function sonarLintPaths(machinePaths) {
	const s = machinePaths?.sonarlint;
	const layout = s?.layout;
	const text = ['languageServer', 'jre', 'javaBin', 'analyzers', 'eslintBridge'];
	const missing = text.filter((k) => typeof layout?.[k] !== 'string' || layout[k] === '');
	if (!Array.isArray(s?.roots) || s.roots.length === 0) missing.push('roots');
	if (typeof s?.extensionDir !== 'string') missing.push('extensionDir');
	if (!Array.isArray(layout?.analyzerJars) || layout.analyzerJars.length === 0) missing.push('analyzerJars');
	if (missing.length > 0) throw new Refusal(`machine-paths.json: sonarlint lacks ${missing.join(', ')}`);
	return { roots: s.roots, extensionDir: s.extensionDir, layout };
}

/**
 * A root as T0's `machine.ts` expands it: `~/x` is the profile's `x`, `%VAR%/x` that variable's `x`; anything else,
 * or an unset variable, is undefined (a root naming a user is refused by `toolchain:check` before this runs).
 * @param {string} root
 * @param {NodeJS.ProcessEnv} env
 * @param {string} home
 * @returns {string | undefined}
 */
function expandRoot(root, env, home) {
	if (root.startsWith('~')) return path.join(home, root.slice(1));
	const m = /^%([^%]+)%(.*)$/.exec(root);
	if (m === null) return undefined;
	const base = env[m[1] ?? ''];
	return base === undefined || base === '' ? undefined : path.join(base, m[2] ?? '');
}

/**
 * The JRE's version, from its `release` file's `JAVA_VERSION`.
 * @param {string} releaseFile
 * @returns {string | undefined}
 */
function javaVersionOf(releaseFile) {
	if (!fs.existsSync(releaseFile)) return undefined;
	const m = /^JAVA_VERSION="([^"]+)"/m.exec(fs.readFileSync(releaseFile, 'utf8'));
	return m?.[1];
}

/**
 * @typedef {{ dir: string, version: string, languageServer: string | undefined, sonarjs: string | undefined,
 *   jre: string | undefined, jreDir: string | undefined, jreFolders: string[] }} ExtensionFacts
 */

/**
 * What one extension folder says about itself: its version, the two jars it bundles and its JRE.
 * @param {string} dir
 * @param {Layout} layout
 * @returns {ExtensionFacts}
 */
function extensionFacts(dir, layout) {
	const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
	/** @param {string} artifactId */
	const jar = (artifactId) => (manifest.jarDependencies ?? []).find((/** @type {any} */ d) => d?.artifactId === artifactId)?.version;
	const jreRoot = path.join(dir, layout.jre);
	const jreFolders = fs.existsSync(jreRoot) ? fs.readdirSync(jreRoot) : [];
	const jreDir = jreFolders.length === 1 ? path.join(jreRoot, jreFolders[0] ?? '') : undefined;
	return {
		dir,
		version: String(manifest.version ?? ''),
		languageServer: jar('sonarlint-language-server'),
		sonarjs: jar('sonar-javascript-plugin'),
		jre: jreDir === undefined ? undefined : javaVersionOf(path.join(jreDir, 'release')),
		jreDir,
		jreFolders
	};
}

/**
 * Every SonarLint extension folder under the roots, with what each says of itself.
 * @param {SonarLintPaths} paths
 * @param {NodeJS.ProcessEnv} env
 * @param {string} home
 * @returns {ExtensionFacts[]}
 */
function installedExtensions(paths, env, home) {
	const pattern = new RegExp(paths.extensionDir);
	/** @type {ExtensionFacts[]} */
	const found = [];
	for (const root of paths.roots) {
		const dir = expandRoot(root, env, home);
		if (dir === undefined || !fs.existsSync(dir)) continue;
		for (const name of fs.readdirSync(dir).filter((n) => pattern.test(n))) {
			if (fs.existsSync(path.join(dir, name, 'package.json'))) found.push(extensionFacts(path.join(dir, name), paths.layout));
		}
	}
	return found;
}

/**
 * Each way the pinned extension's bundle differs from the matrix, in words that name both versions.
 * @param {ExtensionFacts} ext
 * @param {Pins} pins
 * @returns {string[]}
 */
function bundleProblems(ext, pins) {
	const problems = [];
	const at = `the SonarLint ${ext.version} extension at ${ext.dir}`;
	if (ext.languageServer !== pins.languageServer) {
		problems.push(`${at} bundles language server ${ext.languageServer ?? '(none named)'}; the matrix pins ${pins.languageServer}`);
	}
	if (ext.sonarjs !== pins.sonarjs) problems.push(`${at} bundles SonarJS ${ext.sonarjs ?? '(none named)'}; the matrix pins ${pins.sonarjs}`);
	if (ext.jreDir === undefined) problems.push(`${at} holds ${ext.jreFolders.length} JRE folders, not one`);
	else if (ext.jre !== pins.jre) problems.push(`${at} bundles JRE ${ext.jre ?? '(no JAVA_VERSION)'}; the matrix pins ${pins.jre}`);
	return problems;
}

/**
 * @typedef {{ dir: string, java: string, languageServer: string, analyzers: string[], eslintBridge: string,
 *   versions: { extension: string, languageServer: string, sonarjs: string, jre: string } }} Engine
 */

/**
 * The pinned engine, or a refusal naming what differs (V-1). Never the highest installed: the one whose own
 * `package.json` names the pinned version, and then only if all it bundles is pinned too.
 * @param {SonarLintPaths} paths
 * @param {Pins} pins
 * @param {{ env?: NodeJS.ProcessEnv, home?: string, platform?: string }} [where]
 * @returns {Engine}
 */
function findEngine(paths, pins, where = {}) {
	const env = where.env ?? process.env;
	const home = where.home ?? os.homedir();
	const all = installedExtensions(paths, env, home);
	const pinned = all.filter((e) => e.version === pins.extension);
	if (pinned.length !== 1) {
		const seen = all.map((e) => `${e.version} (${path.basename(e.dir)})`).join(', ') || 'none';
		const how = pinned.length === 0 ? 'is not installed' : `is installed ${pinned.length} times`;
		throw new Refusal(`SonarLint ${pins.extension}, the matrix's pin, ${how} under ${paths.roots.join(', ')}: found ${seen}`);
	}
	const ext = /** @type {ExtensionFacts} */ (pinned[0]);
	const problems = bundleProblems(ext, pins);
	if (problems.length > 0) throw new Refusal(problems.join('; '));
	const l = paths.layout;
	const java = path.join(/** @type {string} */ (ext.jreDir), l.javaBin, (where.platform ?? process.platform) === 'win32' ? 'java.exe' : 'java');
	const languageServer = path.join(ext.dir, l.languageServer);
	const eslintBridge = path.join(ext.dir, l.eslintBridge);
	const missing = [java, languageServer, eslintBridge].filter((p) => !fs.existsSync(p));
	if (missing.length > 0) throw new Refusal(`the SonarLint ${ext.version} extension lacks ${missing.join(', ')}`);
	const analyzers = l.analyzerJars.map((n) => path.join(ext.dir, l.analyzers, `${n}.jar`)).filter((p) => fs.existsSync(p));
	return {
		dir: ext.dir,
		java,
		languageServer,
		analyzers,
		eslintBridge,
		versions: { extension: ext.version, languageServer: pins.languageServer, sonarjs: pins.sonarjs, jre: pins.jre }
	};
}

/**
 * The runner runs on node, at the matrix's day-to-day version: it hands its own executable to the server as the
 * bridge's Node, so this Node is part of the engine. Bun is refused (it reports a Node version it is not).
 * @param {Pins} pins
 * @param {NodeJS.ProcessVersions} versions
 * @returns {string | undefined} the refusal, or undefined
 */
function nodeProblem(pins, versions) {
	if (versions.bun !== undefined) return `the runner runs under Bun ${versions.bun}; run it with node ${pins.node}`;
	if (versions.node !== pins.node) return `the runner runs on Node ${versions.node}; the matrix's day-to-day Node is ${pins.node}`;
	return undefined;
}

// ── the rule set ─────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @typedef {{ schema: string, repositories: string[], rules: string[], parameters: Record<string, Record<string, string>> }} RuleSet
 */

/**
 * Every reason a parsed rule set is unusable; empty when it is usable.
 * @param {any} raw
 * @returns {string[]}
 */
function ruleSetProblems(raw) {
	if (raw === null || typeof raw !== 'object') return ['the rule set is not a JSON object'];
	const problems = [];
	if (raw.schema !== RULE_SET_SCHEMA) problems.push(`schema is ${JSON.stringify(raw.schema)}, not ${RULE_SET_SCHEMA}`);
	const repos = Array.isArray(raw.repositories) ? raw.repositories : [];
	if (repos.length === 0 || repos.some((/** @type {unknown} */ r) => typeof r !== 'string' || r === '')) problems.push('repositories is not a list of names');
	const rules = Array.isArray(raw.rules) ? raw.rules : [];
	if (rules.length === 0) problems.push('rules is empty: a rule set with no rules analyses nothing (J4)');
	const seen = new Set();
	for (const key of rules) {
		if (typeof key !== 'string' || !repos.includes(key.slice(0, key.indexOf(':')))) problems.push(`rule ${JSON.stringify(key)} is not in a listed repository`);
		else if (seen.has(key)) problems.push(`rule ${key} is listed twice`);
		seen.add(key);
	}
	const params = raw.parameters;
	if (params === null || typeof params !== 'object' || Array.isArray(params)) problems.push('parameters is not an object');
	else problems.push(...parameterProblems(params, seen));
	return problems;
}

/**
 * @param {Record<string, unknown>} params
 * @param {Set<unknown>} listed
 * @returns {string[]}
 */
function parameterProblems(params, listed) {
	const problems = [];
	for (const [key, values] of Object.entries(params)) {
		if (!listed.has(key)) problems.push(`parameters name ${key}, which the rule set does not list`);
		const bad = values === null || typeof values !== 'object' || Object.values(values).some((v) => typeof v !== 'string');
		if (bad) problems.push(`parameters of ${key} are not text values`);
	}
	return problems;
}

/**
 * rules.json's text, judged as the runner uses it (Design F 8.2 §5.1): text that is not JSON, named so, never in
 * JSON.parse's own words, which differ by runtime; then each reason `ruleSetProblems` gives. The one judge: the runner
 * applies it at its start (`parseRuleSet`), and the sweep before its check, each refusing in its words.
 * @param {string} text
 * @returns {string | undefined} the refusal's words; none for a usable set
 */
function ruleSetTextProblem(text) {
	let raw;
	try {
		raw = JSON.parse(text);
	} catch {
		return 'the rule set is not usable: the rule set is not JSON';
	}
	const problems = ruleSetProblems(raw);
	return problems.length > 0 ? `the rule set is not usable: ${problems.join('; ')}` : undefined;
}

/**
 * @param {string} text
 * @returns {RuleSet}
 */
function parseRuleSet(text) {
	const problem = ruleSetTextProblem(text);
	if (problem !== undefined) throw new Refusal(problem);
	return JSON.parse(text);
}

/**
 * @typedef {{ all: Set<string>, defaults: Set<string> }} Catalogue
 */

/**
 * The engine's rules in the governed repositories, and those on by default, from the server's answer to
 * `sonarlint/listAllRules` (a map from language to its rules, each with `key` and `activeByDefault`).
 * @param {any} answer
 * @param {readonly string[]} repositories
 * @returns {Catalogue}
 */
function catalogueOf(answer, repositories) {
	/** @type {Set<string>} */
	const all = new Set();
	/** @type {Set<string>} */
	const defaults = new Set();
	for (const rules of Object.values(answer ?? {})) {
		for (const rule of Array.isArray(rules) ? rules : []) {
			const key = rule?.key;
			if (typeof key !== 'string' || !repositories.includes(key.slice(0, key.indexOf(':')))) continue;
			all.add(key);
			if (rule.activeByDefault === true) defaults.add(key);
		}
	}
	if (all.size === 0) throw new Refusal(`the server listed no rule in ${repositories.join(', ')}`);
	return { all, defaults };
}

/**
 * @typedef {{ included: string[], excluded: string[], parameters: Record<string, Record<string, string>> }} RuleDiff
 */

/**
 * What the server must be told: the differences between the rule set and the engine's defaults (D-1). A listed rule
 * the engine does not have is refused by name.
 * @param {RuleSet} ruleSet
 * @param {Catalogue} catalogue
 * @returns {RuleDiff}
 */
function rulesDiff(ruleSet, catalogue) {
	const listed = new Set(ruleSet.rules);
	const unknown = ruleSet.rules.filter((k) => !catalogue.all.has(k));
	if (unknown.length > 0) throw new Refusal(`the rule set names rules this engine does not have: ${unknown.join(', ')}`);
	return {
		included: ruleSet.rules.filter((k) => !catalogue.defaults.has(k)).sort(byCodePoint),
		excluded: [...catalogue.defaults].filter((k) => !listed.has(k)).sort(byCodePoint),
		parameters: ruleSet.parameters
	};
}

/**
 * The `rules` value of the `sonarlint` configuration section: each difference as the IDE's settings write it.
 * @param {RuleDiff} diff
 * @returns {Record<string, { level: 'on' | 'off', parameters?: Record<string, string> }>}
 */
function rulesConfiguration(diff) {
	/** @type {Record<string, { level: 'on' | 'off', parameters?: Record<string, string> }>} */
	const out = {};
	for (const k of diff.included) out[k] = { level: 'on' };
	for (const k of diff.excluded) out[k] = { level: 'off' };
	for (const [k, parameters] of Object.entries(diff.parameters)) out[k] = { level: 'on', parameters };
	return out;
}

/**
 * How many rules of each governed repository the server must count in each analysis.
 * @param {RuleSet} ruleSet
 * @returns {Record<string, number>}
 */
function expectedActiveCounts(ruleSet) {
	/** @type {Record<string, number>} */
	const out = {};
	for (const repo of ruleSet.repositories) out[repo] = 0;
	for (const key of ruleSet.rules) {
		const repo = key.slice(0, key.indexOf(':'));
		out[repo] = (out[repo] ?? 0) + 1;
	}
	return out;
}

// ── the server's echoes ──────────────────────────────────────────────────────────────────────────────────────────

/**
 * @param {string} list the inside of a Java list's brackets
 * @returns {string[]}
 */
function javaList(list) {
	return list
		.split(',')
		.map((s) => s.trim())
		.filter((s) => s !== '')
		.sort(byCodePoint);
}

/**
 * @typedef {{ includedRules: string[], excludedRules: string[], ruleParameters: string }} SettingsEcho
 */

/**
 * The server's echo of the rule settings it applied, from its "Global settings updated: WorkspaceSettings[...]" line.
 * @param {string} message
 * @returns {SettingsEcho | undefined}
 */
function parseSettingsEcho(message) {
	if (!message.includes('Global settings updated: WorkspaceSettings[')) return undefined;
	const included = /includedRules=\[([^\]]*)\]/.exec(message);
	const excluded = /excludedRules=\[([^\]]*)\]/.exec(message);
	const params = bracedAfter(message, 'ruleParameters=');
	if (included === null || excluded === null || params === undefined) return undefined;
	return { includedRules: javaList(included[1] ?? ''), excludedRules: javaList(excluded[1] ?? ''), ruleParameters: params };
}

/**
 * The balanced `{...}` that follows `label` in `text` (a Java map's text, which may nest), or undefined.
 * @param {string} text
 * @param {string} label
 * @returns {string | undefined}
 */
function bracedAfter(text, label) {
	const start = text.indexOf(label) + label.length;
	if (start < label.length || text.charAt(start) !== '{') return undefined;
	let depth = 0;
	for (let i = start; i < text.length; i++) {
		const c = text.charAt(i);
		if (c === '{') depth++;
		else if (c === '}') depth--;
		if (depth === 0) return text.slice(start, i + 1);
	}
	return undefined;
}

/**
 * Every way the echo differs from what was sent; empty when the server applied exactly the differences.
 * Parameters are judged by containment: each rule's key and each `name=value` must appear in the echo.
 * @param {RuleDiff} sent
 * @param {SettingsEcho} echo
 * @returns {string[]}
 */
function echoProblems(sent, echo) {
	const problems = [];
	const included = [...new Set([...sent.included, ...Object.keys(sent.parameters)])].sort(byCodePoint);
	const excluded = [...sent.excluded].sort(byCodePoint);
	const text = (/** @type {string[]} */ list) => JSON.stringify(list);
	if (text(included) !== text(echo.includedRules)) problems.push(`included rules: sent ${text(included)}, echoed ${text(echo.includedRules)}`);
	if (text(excluded) !== text(echo.excludedRules)) problems.push(`excluded rules: sent ${text(excluded)}, echoed ${text(echo.excludedRules)}`);
	const entries = Object.entries(sent.parameters);
	if (entries.length === 0 && echo.ruleParameters !== '{}') problems.push(`rule parameters: sent none, echoed ${echo.ruleParameters}`);
	for (const [key, values] of entries) {
		const missing = [key, ...Object.entries(values).map(([n, v]) => `${n}=${v}`)].filter((s) => !echo.ruleParameters.includes(s));
		if (missing.length > 0) problems.push(`rule parameters of ${key}: ${missing.join(', ')} not echoed in ${echo.ruleParameters}`);
	}
	return problems;
}

/**
 * @typedef {{ analyzerProperties: string, testFilePattern: string }} FolderEcho
 */

/**
 * The server's echo of the folder settings it applied: "configuration updated: WorkspaceFolderSettings[...]".
 * @param {string} message
 * @returns {FolderEcho | undefined}
 */
function parseFolderEcho(message) {
	const label = 'testFilePattern=';
	if (!message.includes('WorkspaceFolderSettings[') || !message.includes(label)) return undefined;
	const analyzerProperties = bracedAfter(message, 'analyzerProperties=');
	const start = message.indexOf(label) + label.length;
	const end = message.lastIndexOf(']');
	if (analyzerProperties === undefined || end < start) return undefined;
	return { analyzerProperties, testFilePattern: message.slice(start, end) };
}

/**
 * Every way the folder echo differs from the scope settings sent (the analyzer property and the test pattern).
 * @param {{ analyzerProperties: Record<string, string>, testFilePattern: string }} sent
 * @param {FolderEcho} echo
 * @returns {string[]}
 */
function folderEchoProblems(sent, echo) {
	const problems = [];
	const properties = `{${Object.entries(sent.analyzerProperties)
		.map(([k, v]) => `${k}=${v}`)
		.join(', ')}}`;
	if (echo.analyzerProperties !== properties) problems.push(`analyzer properties: sent ${properties}, echoed ${echo.analyzerProperties}`);
	if (echo.testFilePattern !== sent.testFilePattern) problems.push(`test pattern: sent ${sent.testFilePattern}, echoed ${echo.testFilePattern}`);
	return problems;
}

/**
 * The server's list of the tsconfigs it found, relative to the root, sorted: "Found N tsconfig.json file(s): [...]".
 * @param {string} message
 * @param {string} root
 * @returns {string[] | undefined}
 */
function parseFoundTsconfigs(message, root) {
	const m = /Found \d+ tsconfig\.json file\(s\): \[([^\]]*)\]/.exec(message);
	if (m === null) return undefined;
	const slashedRoot = root.replaceAll('\\', '/');
	const base = (slashedRoot.endsWith('/') ? slashedRoot : `${slashedRoot}/`).toLowerCase();
	return javaList(m[1] ?? '').map((p) => {
		const slashed = p.replaceAll('\\', '/');
		return slashed.toLowerCase().startsWith(base) ? slashed.slice(base.length) : slashed;
	});
}

/**
 * SonarJS's version as the server reports loading it: "Plugin version: [14.4.0.46458]".
 * @param {string} message
 * @returns {string | undefined}
 */
function parsePluginVersion(message) {
	return /Plugin version: \[([^\]]+)\]/.exec(message)?.[1];
}

/**
 * The active-rule counts an analysis reports, by repository: "activeRules: [23 kubernetes, ..., 440 typescript]".
 * @param {string} message
 * @returns {Record<string, number> | undefined}
 */
function parseActiveRules(message) {
	const m = /activeRules: \[([^\]]*)\]/.exec(message);
	if (m === null) return undefined;
	/** @type {Record<string, number>} */
	const out = {};
	for (const item of javaList(m[1] ?? '')) {
		const [count, repo] = item.split(' ');
		if (repo !== undefined) out[repo] = Number.parseInt(count ?? '', 10);
	}
	return out;
}

/**
 * Every governed repository whose count in an analysis differs from the rule set's.
 * @param {Record<string, number>} expected
 * @param {Record<string, number>} reported
 * @returns {string[]}
 */
function activeRuleProblems(expected, reported) {
	return Object.entries(expected)
		.filter(([repo, n]) => (reported[repo] ?? 0) !== n)
		.map(([repo, n]) => `${repo}: the rule set has ${n} rules, the analysis ran ${reported[repo] ?? 0}`);
}

// ── the scope ────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @typedef {{ schema: string, properties: Record<string, string[]>, files: string[], tsconfigs: string[] }} Census
 */

/**
 * @param {string} text
 * @returns {Census}
 */
function parseCensus(text) {
	const raw = JSON.parse(text);
	const problems = [];
	if (raw?.schema !== CENSUS_SCHEMA) problems.push(`schema is ${JSON.stringify(raw?.schema)}, not ${CENSUS_SCHEMA}`);
	if (!Array.isArray(raw?.files) || raw.files.length === 0) problems.push('it lists no file (J4)');
	if (!Array.isArray(raw?.tsconfigs) || raw.tsconfigs.length === 0) problems.push('it lists no tsconfig');
	if (!Array.isArray(raw?.properties?.['sonar.typescript.tsconfigPaths'])) problems.push('it records no tsconfig globs');
	if (problems.length > 0) throw new Refusal(`the scope census is not usable: ${problems.join('; ')}`);
	return raw;
}

/**
 * The files to analyse: every census file, or the named ones, each of which must be in the census.
 * @param {Census} census
 * @param {string} root
 * @param {readonly string[] | undefined} named absolute or root-relative paths; undefined for every census file
 * @returns {{ files: string[], outside: string[] }}
 */
function selectFiles(census, root, named) {
	if (named === undefined) return { files: [...census.files], outside: [] };
	const inCensus = new Set(census.files);
	/** @type {string[]} */
	const files = [];
	/** @type {string[]} */
	const outside = [];
	for (const name of named) {
		const rel = path.relative(root, path.resolve(root, name)).replaceAll('\\', '/');
		if (inCensus.has(rel)) files.push(rel);
		else outside.push(rel);
	}
	return { files: [...new Set(files)], outside };
}

/**
 * The analyzer properties and test pattern the server is given from the census's record of the properties file.
 * @param {Census} census
 * @returns {{ analyzerProperties: Record<string, string>, testFilePattern: string }}
 */
function scopeSettings(census) {
	const inclusions = census.properties['sonar.test.inclusions'] ?? [];
	return {
		analyzerProperties: { 'sonar.typescript.tsconfigPaths': (census.properties['sonar.typescript.tsconfigPaths'] ?? []).join(',') },
		testFilePattern: inclusions.length === 1 ? (inclusions[0] ?? '') : `{${inclusions.join(',')}}`
	};
}

/**
 * The census's scope settings, apart from its file list: its properties, suffixes and tsconfigs. A file added to the
 * scope is ordinary between two sweeps; a change of these is a re-baseline. One definition, here, so that the runner's
 * record and the sweep's provenance hash one census alike (S4, Design F §9; `baseline.ts` re-exports it).
 * @param {{ readonly properties?: unknown, readonly suffixes?: unknown, readonly tsconfigs?: unknown }} census
 * @returns {string}
 */
function scopeSettingsHash(census) {
	const canon = JSON.stringify({ properties: census.properties ?? null, suffixes: census.suffixes ?? null, tsconfigs: census.tsconfigs ?? null });
	return createHash('sha256').update(canon).digest('hex');
}

// ── the output folder ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Why the folder cannot take this run, or undefined. A run starts in a new or empty folder; `--resume` needs the
 * record of an earlier run there.
 * @param {string} dir
 * @param {boolean} resume
 * @returns {string | undefined}
 */
function outputFolderProblem(dir, resume) {
	const entries = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
	if (!resume) {
		return entries.length === 0 ? undefined : `the output folder ${dir} is not empty: a run writes into a new, empty folder (or pass --resume)`;
	}
	const missing = ['run.json', 'results.json'].filter((f) => !entries.includes(f));
	return missing.length === 0 ? undefined : `--resume: ${dir} holds no earlier run (no ${missing.join(' or ')})`;
}

/**
 * Every way an earlier run's configuration differs from this one's; a result is reused only when there are none. An
 * earlier run of another schema is refused, so that a result a `/5` record reuses was written by `/5`'s runner, with
 * its finding's code and, not analysed, its kind (F-4; Design F §9).
 * @param {any} earlier the earlier `run.json`
 * @param {{ engine: Record<string, string>, ruleSet: { sha256: string }, census: { sha256: string } }} now
 * @returns {string[]}
 */
function resumeProblems(earlier, now) {
	const problems = [];
	if (earlier?.schema !== RUN_SCHEMA) {
		problems.push(`the earlier run's record is ${JSON.stringify(earlier?.schema)}, not ${RUN_SCHEMA}: a reused result must be one this schema's runner wrote (S4, F-4)`);
	}
	for (const [k, v] of Object.entries(now.engine)) {
		if (earlier?.engine?.[k] !== v) problems.push(`engine ${k}: earlier ${earlier?.engine?.[k]}, now ${v}`);
	}
	if (earlier?.ruleSet?.sha256 !== now.ruleSet.sha256) problems.push('the rule set changed');
	if (earlier?.census?.sha256 !== now.census.sha256) problems.push('the scope census changed');
	return problems;
}

/**
 * An earlier result to reuse for a file, only when it was judged analysed and its bytes are unchanged (S4, F-4: a
 * result written before it was judged proves nothing).
 * @param {any} earlierResults the earlier `results.json`
 * @param {string} file
 * @param {string} sha256 of the file's bytes now
 * @returns {any}
 */
function reusableResult(earlierResults, file, sha256) {
	const r = earlierResults?.[file];
	return r?.status === 'ok' && r.judged === true && r.sha256 === sha256 ? r : undefined;
}

// ── what the server analysed (JAN-SONARCM S4) ───────────────────────────────────────────────────────────────────

/**
 * What an analysis's lines say it took, each signal beside the server's phrase that gave it: how many input files it
 * listed (the analysis's start, which gives no phrase), "No file to analyze", how many files it indexed, and how many
 * source files the JS/TS analyzer took.
 * @typedef {{ inputFiles?: number, noFile?: string, indexed?: number, indexedSaid?: string, bridgeTook?: number,
 *   bridgeTookSaid?: string }} AnalysisSignals
 */

/**
 * A filesystem path as the server's lines write it, made comparable: forward slashes, the drive letter lower-cased,
 * no trailing slash.
 * @param {string} p
 * @returns {string}
 */
function comparablePath(p) {
	const slashed = withoutTrailingSlashes(p.replaceAll(BACKSLASH, '/'));
	return /^[A-Za-z]:/.test(slashed) ? `${slashed.charAt(0).toLowerCase()}${slashed.slice(1)}` : slashed;
}

/**
 * The filesystem path of a `file:` URI, decoded: `file:///<drive>:/a/%5Bid%5D/b.ts` is `<drive>:/a/[id]/b.ts`.
 * @param {string} uri
 * @returns {string}
 */
function uriPath(uri) {
	const decoded = decodeURIComponent(uri.replace(/^file:\/\//, ''));
	return /^\/[A-Za-z]:/.test(decoded) ? decoded.slice(1) : decoded;
}

/**
 * The analyzer's words as it reuses, recreates or builds a program for a file, which it does for every file it
 * analyses. It recreates one when a request's text differs from the text the cached program read (S4, F-2).
 */
const PROGRAM_MARKERS = ['Cache HIT: Reusing program for ', 'Cache HIT: Recreating program with changes from ', 'Cache MISS: Creating new program for '];

/**
 * The file a line of the JS/TS analyzer names as it reuses, recreates or builds a program for it: "Cache HIT: Reusing
 * program for <path> (521 files, no changes)", "Cache HIT: Recreating program with changes from <path> (521 files, no
 * changes)", "Cache MISS: Creating new program for <path>". Comparable, or undefined.
 * @param {string} message
 * @returns {string | undefined}
 */
function parseProgramLine(message) {
	if (!message.includes('BridgeServerImpl')) return undefined;
	for (const marker of PROGRAM_MARKERS) {
		const at = message.indexOf(marker);
		if (at < 0) continue;
		let named = message.slice(at + marker.length).trimEnd();
		const paren = named.lastIndexOf(' (');
		if (paren > 0 && named.endsWith(')') && !named.slice(paren + 2, -1).includes('(')) named = named.slice(0, paren);
		return comparablePath(named);
	}
	return undefined;
}

/**
 * The analyzer's words for a file it could not analyse, after naming it in its program line (S4, F-1). The pinned
 * SonarJS logs three: "Failed to parse file [[uri=…]] at line 2: Expression expected." (seen live), and, from its own
 * format strings, "Failed to analyze file [[uri=…]] from TypeScript: …" (a parse error with no line, or TypeScript's
 * "Debug Failure") and "Failed to analyze file [[uri=…]]: …" (a rule that throws, or a parse error with no line).
 */
const FAILURE_MARKERS = /** @type {const} */ ([
	{ marker: 'Failed to parse file [[uri=', kind: 'parse' },
	{ marker: 'Failed to analyze file [[uri=', kind: 'analyze' }
]);

/**
 * A finding SonarJS could not save, which it drops (F-48): "Failed to save issue in <uri> at line <n>", from
 * AnalysisProcessor in the pinned jar; its file, comparable, and the server's words after the URI. A suppressed issue's
 * or an issue resolution's line drops no finding, and is not this one.
 * @param {string} message
 * @returns {{ path: string, said: string } | undefined}
 */
function parseUnsavedIssue(message) {
	const marker = 'Failed to save issue in ';
	const at = message.indexOf(marker);
	if (at < 0) return undefined;
	const rest = message.slice(at + marker.length);
	const line = rest.indexOf(' at line ');
	if (line < 0) return undefined;
	return { path: comparablePath(uriPath(rest.slice(0, line))), said: rest.slice(line + 1).split('\n')[0]?.trim() ?? '' };
}

/**
 * A result SonarJS skipped after the bridge named its file (F-48): "Skipping analysis result for unknown file path:
 * <path>", from WebSensor in the pinned jar. The path is the bridge's, which may not be the open file's form, so the
 * line counts for the analysis it arrives in; its words stop before the path, which is a machine path.
 * @param {string} message
 * @returns {string | undefined}
 */
function parseSkippedResult(message) {
	const words = 'Skipping analysis result for unknown file path';
	return message.includes(`${words}:`) ? words : undefined;
}

/**
 * A file the analyzer failed on: the file, comparable, whether it could not parse it or failed on it, and the server's
 * words after its URI.
 * @param {string} message
 * @returns {{ path: string, kind: 'parse' | 'analyze', said: string } | undefined}
 */
function parseAnalysisFailure(message) {
	for (const { marker, kind } of FAILURE_MARKERS) {
		const at = message.indexOf(marker);
		if (at < 0) continue;
		const rest = message.slice(at + marker.length);
		const end = rest.indexOf(']]');
		if (end < 0) return undefined;
		let said = rest.slice(end + 2).trim();
		if (said.startsWith(':')) said = said.slice(1).trim();
		return { path: comparablePath(uriPath(rest.slice(0, end))), kind, said };
	}
	return undefined;
}

/**
 * The pinned engine's words when the JS/TS analysis fails as a whole request, after the bridge has named the file: a
 * TypeScript failure while it builds the file's program, or a bridge that fails. None of them names the file, so each
 * is read as a failure of the analysis it comes in (S4, F-19; each string is in the pinned jars, and none was in the
 * first recorded sweep's log): SonarJS's WebSensor and BridgeServerImpl, and SonarLint's sensor executor.
 */
const SENSOR_FAILURE_MARKERS = [
	'Failed to get response from analysis',
	'Failure during analysis',
	'Received error from analyzer runtime',
	"Error executing sensor: 'JavaScript/TypeScript/CSS analysis'"
];

/**
 * The engine's words for a JS/TS analysis that failed as a whole, from the marker to the end of its first line, or
 * undefined.
 * @param {string} message
 * @returns {string | undefined}
 */
function parseSensorFailure(message) {
	for (const marker of SENSOR_FAILURE_MARKERS) {
		const at = message.indexOf(marker);
		if (at >= 0) return (message.slice(at).split('\n')[0] ?? '').trim();
	}
	return undefined;
}

/**
 * The input files an analysis begins with, in its "Starting analysis with configuration" line: each entry is
 * "file:///<drive>:/x.ts (UTF-8) [ts]". Comparable paths, the empty list for a file the server dropped, or undefined
 * when the line is not an analysis's start (S4, F-3).
 * @param {string} message
 * @returns {string[] | undefined}
 */
function parseAnalysisStart(message) {
	if (!message.includes('Starting analysis with configuration')) return undefined;
	const inputs = message.indexOf('inputFiles: [');
	if (inputs < 0) return undefined;
	const files = [];
	for (const line of message.slice(inputs + 'inputFiles: ['.length).split('\n').slice(1)) {
		const entry = line.trim();
		if (entry === ']') break;
		if (!entry.startsWith('file:')) continue;
		const space = entry.indexOf(' (');
		files.push(comparablePath(uriPath(space < 0 ? entry : entry.slice(0, space))));
	}
	return files;
}

/**
 * The files an analysis is for (F-47): each its input list names, or, for an empty list (the server dropped the file),
 * the file that was open when it began; none when no analysis has begun. A line that names no file counts for each.
 * @param {{ files: string[], openAtStart: string | undefined } | undefined} analysis comparable paths
 * @returns {string[]}
 */
function analysisFilesOf(analysis) {
	if (analysis === undefined) return [];
	if (analysis.files.length > 0) return analysis.files;
	return analysis.openAtStart === undefined ? [] : [analysis.openAtStart];
}

/**
 * The file an analysis is for: the one its input list names, or, for an empty list (the server dropped the file), the
 * file that was open when it began, or the file that ran past its cap before it with none of its own analysis begun,
 * since the server analyses one request at a time, in order (`openAtStart`, the runner's; Design F 8.5's runner bullet).
 * Undefined when no analysis has begun, or one names several files.
 * @param {{ files: string[], openAtStart: string | undefined } | undefined} analysis comparable paths
 * @returns {string | undefined}
 */
function analysisFileOf(analysis) {
	if (analysis === undefined) return undefined;
	if (analysis.files.length === 1) return analysis.files[0];
	if (analysis.files.length === 0) return analysis.openAtStart;
	return undefined;
}

/**
 * Whether an "Analysis detected" line settles the file open now (S4, F-3). The server analyses one request at a time,
 * so the line ends the analysis that began last: it settles the open file only when that analysis is the open file's,
 * and a line of another file's analysis (one that ran past its cap, say) is ignored. Where no analysis's start was
 * seen, the earlier rule stands: a line within 700 ms of the open is taken for the previous file's.
 * @param {{ analysisFile: string | undefined, openFile: string, sinceOpenMs: number }} at comparable paths
 * @returns {boolean}
 */
function detectedSettles(at) {
	if (at.analysisFile !== undefined) return at.analysisFile === comparablePath(at.openFile);
	return at.sinceOpenMs > 700;
}

/** The server's words when it takes no file to analyse (a file over its 5 MiB). */
const NO_FILE_WORDS = 'No file to analyze';

/**
 * What one line of an analysis says it took, each signal with the server's phrase that gave it: how many input files it
 * listed, "No file to analyze", how many files it indexed, and how many source files the JS/TS analyzer took. The
 * text-and-secrets sensor prints a count of its own, so only the analyzer's line counts.
 * @param {string} message
 * @returns {AnalysisSignals}
 */
function parseAnalysisSignal(message) {
	/** @type {AnalysisSignals} */
	const out = {};
	const inputs = message.indexOf('inputFiles: [');
	if (inputs >= 0 && message.includes('Starting analysis with configuration')) {
		let files = 0;
		for (const line of message.slice(inputs + 'inputFiles: ['.length).split('\n').slice(1)) {
			if (line.trim() === ']') break;
			if (line.includes('file://')) files++;
		}
		out.inputFiles = files;
	}
	if (message.includes(NO_FILE_WORDS)) out.noFile = NO_FILE_WORDS;
	const indexed = /\] ((\d+) files? indexed)/.exec(message);
	if (indexed !== null) {
		out.indexed = Number(indexed[2]);
		out.indexedSaid = indexed[1];
	}
	if (message.includes('BridgeServerImpl')) {
		const took = /\] ((\d+) source files? to be analyzed)/.exec(message);
		if (took !== null) {
			out.bridgeTook = Number(took[2]);
			out.bridgeTookSaid = took[1];
		}
	}
	return out;
}

/**
 * Why a file was not analysed: a failure's kind, which a line of the server names (with its words), or what the
 * server's signals show (Design F §5.5: the runner's fixed word for why).
 * @typedef {'parse' | 'analyze' | 'sensor' | 'unsaved' | 'skipped'} FailureKind
 * @typedef {FailureKind | 'noFile' | 'notIndexed' | 'bridgeTookNone' | 'notNamed'} NotAnalysedKind
 * @typedef {{ analysed: true } | { analysed: false, kind: NotAnalysedKind, said?: string }} AnalysisVerdict
 */

/**
 * A verdict of not analysed: its kind, and the server's words where it gave them.
 * @param {NotAnalysedKind} kind
 * @param {string | undefined} said
 * @returns {AnalysisVerdict}
 */
function notAnalysedVerdict(kind, said) {
	return said === undefined ? { analysed: false, kind } : { analysed: false, kind, said };
}

/**
 * Whether the server analysed a file: only when the analyzer's program line named it and no failure counts for it
 * (F-47: a line naming it, or one of the analysis it was in). Otherwise its kind, and the server's own words where it
 * gave them; never the runner's, which `notAnalysedText` renders from the kind (Design F §5.5, R6-3).
 * @param {{ named: boolean, failure?: { kind: FailureKind, said: string }, signals: AnalysisSignals }} evidence
 * @returns {AnalysisVerdict}
 */
function analysisVerdict(evidence) {
	const f = evidence.failure;
	if (f !== undefined) return notAnalysedVerdict(f.kind, f.said);
	if (evidence.named) return { analysed: true };
	const s = evidence.signals;
	if (s.noFile !== undefined) return notAnalysedVerdict('noFile', s.noFile);
	if (s.inputFiles === 0) return notAnalysedVerdict('noFile', undefined);
	if (s.indexed === 0) return notAnalysedVerdict('notIndexed', s.indexedSaid);
	if (s.bridgeTook === 0) return notAnalysedVerdict('bridgeTookNone', s.bridgeTookSaid);
	return notAnalysedVerdict('notNamed', undefined);
}

/**
 * The runner's words for each kind, which the README, the compare tool and the console render beside the server's
 * (Design F §3, §5.5); the runner writes none of them into a record's text.
 * @type {Readonly<Record<NotAnalysedKind, string>>}
 */
const KIND_WORDS = Object.freeze({
	parse: 'the analyzer could not parse it',
	analyze: 'the analyzer failed on it',
	sensor: 'the JS/TS analysis failed as a whole',
	unsaved: 'the analyzer could not save a finding in it',
	skipped: 'the analyzer skipped its result',
	noFile: 'the server took no file to analyse',
	notIndexed: 'the server indexed no file',
	bridgeTookNone: 'the JS/TS analyzer took no source file',
	notNamed: 'no line of the JS/TS analyzer named it'
});

/**
 * The kinds a line of the server names as a failure, whose words follow a colon.
 * @type {ReadonlySet<string>}
 */
const FAILURE_KINDS = new Set(['parse', 'analyze', 'sensor', 'unsaved', 'skipped']);

/**
 * A file not analysed, in words: the runner's for its kind, then the server's, quoted, where it gave them, as the
 * runner's reason read before `/5` (a failure's after a colon, a signal's in brackets). A kind this runner does not
 * know is named as it is.
 * @param {{ readonly kind?: string, readonly said?: string }} r
 * @returns {string}
 */
function notAnalysedText(r) {
	const kind = r.kind;
	let words = 'no kind recorded';
	if (kind !== undefined) words = Object.hasOwn(KIND_WORDS, kind) ? KIND_WORDS[/** @type {NotAnalysedKind} */ (kind)] : `the runner's kind ${JSON.stringify(kind)}`;
	if (r.said === undefined) return words;
	return kind !== undefined && FAILURE_KINDS.has(kind) ? `${words}: "${r.said}"` : `${words} ("${r.said}")`;
}

/**
 * The server's log over a run, gathered line by line: the files the analyzer named, the failures a line names by
 * path, and, for a line that names none, the failures and signals of the files the analysis it comes in is for (S4,
 * F-3, F-19, F-47, F-48).
 */
function analysisEvidence() {
	/** @type {Set<string>} */
	const named = new Set();
	/** @type {Map<string, { kind: FailureKind, said: string }>} */
	const failures = new Map();
	/** @type {Map<string, AnalysisSignals>} */
	const signals = new Map();
	return {
		/**
		 * @param {string} message one line the server logged
		 * @param {string | readonly string[] | undefined} analysed the files whose analysis the line belongs to, if known
		 */
		observe(message, analysed) {
			const files = typeof analysed === 'string' ? [analysed] : analysed;
			const keys = (files ?? []).map(comparablePath);
			const program = parseProgramLine(message);
			if (program !== undefined) named.add(program);
			const failure = parseAnalysisFailure(message);
			if (failure !== undefined) failures.set(failure.path, { kind: failure.kind, said: failure.said });
			const unsaved = parseUnsavedIssue(message);
			if (unsaved !== undefined && !failures.has(unsaved.path)) failures.set(unsaved.path, { kind: 'unsaved', said: unsaved.said });
			const sensor = parseSensorFailure(message);
			const skipped = parseSkippedResult(message);
			for (const key of keys) {
				if (sensor !== undefined && !failures.has(key)) failures.set(key, { kind: 'sensor', said: sensor });
				if (skipped !== undefined && !failures.has(key)) failures.set(key, { kind: 'skipped', said: skipped });
				signals.set(key, { ...signals.get(key), ...parseAnalysisSignal(message) });
			}
		},
		/** @param {string} file the absolute path of a file the run opened */
		verdict(file) {
			const key = comparablePath(file);
			return analysisVerdict({ named: named.has(key), failure: failures.get(key), signals: signals.get(key) ?? {} });
		}
	};
}

/**
 * The results with every "ok" file not yet judged, and settled at or before `settledBy`, judged by the analyzer's
 * lines (S4, F-4): analysed, or not analysed, with its kind and the server's words where it gave them (Design F §5.5).
 * A judged result is marked, and `--resume` reuses only a judged one; a result reused from an earlier run was judged
 * there. A file with no settling time is judged only at the run's end, when `settledBy` is unbounded.
 * @param {Record<string, any>} results
 * @param {ReadonlyMap<string, number>} settledAt
 * @param {number} settledBy
 * @param {(file: string) => AnalysisVerdict} verdictOf
 * @returns {{ results: Record<string, any>, notAnalysed: { file: string, kind: NotAnalysedKind, said?: string }[] }}
 */
function judgeResults(results, settledAt, settledBy, verdictOf) {
	/** @type {Record<string, any>} */
	const out = { ...results };
	const notAnalysed = [];
	for (const [file, r] of Object.entries(results)) {
		if (r.status !== 'ok' || r.reused === true || r.judged === true) continue;
		if ((settledAt.get(file) ?? Number.POSITIVE_INFINITY) > settledBy) continue;
		const verdict = verdictOf(file);
		if (verdict.analysed) {
			out[file] = { ...r, judged: true };
			continue;
		}
		const said = verdict.said === undefined ? {} : { said: verdict.said };
		out[file] = { ...r, status: 'not analysed', kind: verdict.kind, ...said, judged: true };
		notAnalysed.push({ file, kind: verdict.kind, ...said });
	}
	return { results: out, notAnalysed };
}

/**
 * A message with each occurrence of the checkout's absolute path written as `<root>`: as a `file:///` URI, and in
 * either slash form, with the drive letter in either case, each only where its folder ends there, by the sweep's rule
 * (`folderEndsAt`: a sibling folder whose name begins with the root's last segment is left whole, for the sweep's
 * redaction to write as a machine path, never `<root>-old`: Design F 8.4, R1-4). Everything else is the engine's own
 * text.
 * @param {string} message
 * @param {string} root the checkout's JPWB root, absolute
 * @returns {string}
 */
function rootRelativeMessage(message, root) {
	const forward = withoutTrailingSlashes(root.replaceAll(BACKSLASH, '/'));
	const drives = /^[A-Za-z]:/.test(forward)
		? [`${forward.charAt(0).toLowerCase()}${forward.slice(1)}`, `${forward.charAt(0).toUpperCase()}${forward.slice(1)}`]
		: [forward];
	let out = message;
	for (const d of drives) out = replaceWhereFolderEnds(out, `file:///${d}`, '<root>');
	for (const d of drives) out = replaceWhereFolderEnds(replaceWhereFolderEnds(out, d, '<root>'), d.replaceAll('/', BACKSLASH), '<root>');
	return out;
}

/**
 * `text` with each occurrence of `spelling`, as written, made `token` where its folder ends there (`folderEndsAt`); an
 * occurrence a longer folder name only begins with is left whole.
 * @param {string} text
 * @param {string} spelling
 * @param {string} token
 * @returns {string}
 */
function replaceWhereFolderEnds(text, spelling, token) {
	let out = '';
	let last = 0;
	let at = text.indexOf(spelling);
	while (at !== -1) {
		const end = at + spelling.length;
		if (folderEndsAt(text, end)) {
			out += `${text.slice(last, at)}${token}`;
			last = end;
			at = text.indexOf(spelling, end);
		} else at = text.indexOf(spelling, at + 1);
	}
	return `${out}${text.slice(last)}`;
}

/**
 * One file's findings as the runner records them, from the diagnostics the server published for it and the text the
 * runner sent it: each with its rule key, its line and column (from 1), its message with the checkout's path written
 * `<root>` (that alone, so that two checkouts' runs compare: B7-7), its severity, and its code, the line it is reported
 * on as §2 splits the text sent, its line ending removed and its white space kept (a line past the last reads as
 * empty). The code is read here, once, from the text the server analysed; nobody reads it again from a later tree
 * (Design F §2, §3).
 * @param {readonly any[]} diagnostics
 * @param {string} sentText the text the runner sent with didOpen
 * @param {string} root the checkout's JPWB root, absolute
 * @returns {{ rule: string, line: number, column: number, message: string, severity?: number, code: string }[]}
 */
function findingsOf(diagnostics, sentText, root) {
	const lines = splitLines(sentText);
	return diagnostics.map((d) => ({
		rule: d.code?.value ?? d.code ?? d.data?.ruleKey ?? '?',
		line: d.range.start.line + 1,
		column: d.range.start.character + 1,
		message: rootRelativeMessage(String(d.message ?? ''), root),
		severity: d.severity,
		code: lineAt(lines, d.range.start.line)
	}));
}

// ── shared ───────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * @param {string | Buffer} bytes
 * @returns {string}
 */
function sha256(bytes) {
	return createHash('sha256').update(bytes).digest('hex');
}

/**
 * The fingerprint of a sweep's text input, the rule set's and the scope census's (Design F 8.3 §3, §5.1, §9, Appendix
 * K's 3; the sponsor's rulings of 2026-12-09): the sha256 of its text with each CR LF pair made LF, so that a CR LF
 * checkout of a text and its LF form give one fingerprint; a lone CR is kept. One function, which the runner's record,
 * its --resume and the sweep's check of the approved rule set all take.
 * @param {string} text
 * @returns {string}
 */
function textSha256(text) {
	return sha256(text.replaceAll('\r\n', '\n'));
}

/**
 * Code-point order, the census's and the rule set's.
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function byCodePoint(a, b) {
	return Number(a > b) - Number(a < b);
}

/**
 * The exit code for a finished run (J4: a listed file with no fresh result makes it incomplete).
 * @param {number} listed
 * @param {number} analysed
 * @returns {number}
 */
function exitCodeFor(listed, analysed) {
	if (listed === 0) return EXIT.NOTHING;
	return analysed === listed ? EXIT.OK : EXIT.INCOMPLETE;
}

// ── git's environment, and the one count of uncommitted paths (S4, Design F §5.1, §9) ────────────────────────────

/**
 * The variables git's environment for this tooling leaves out: those git itself clears before it runs a command in
 * another repository (`git rev-parse --local-env-vars`, which a test holds this list to), and the four that change what
 * a pathspec means. A hook, `git rebase -x` or a `!` alias hands its command such variables (GIT_DIR, in a linked
 * worktree), which would point git at another index, tree or prefix, or refuse a plain path (S4's design review, ENV-5).
 * One list, here, so that the runner (Node) and the sweep and the monthly step (Bun) run git alike (B7-13).
 * @type {readonly string[]}
 */
const GIT_VARIABLES_LEFT_OUT = Object.freeze([
	'GIT_ALTERNATE_OBJECT_DIRECTORIES',
	'GIT_COMMON_DIR',
	'GIT_CONFIG',
	'GIT_CONFIG_COUNT',
	'GIT_CONFIG_PARAMETERS',
	'GIT_DIR',
	'GIT_GLOB_PATHSPECS',
	'GIT_GRAFT_FILE',
	'GIT_ICASE_PATHSPECS',
	'GIT_IMPLICIT_WORK_TREE',
	'GIT_INDEX_FILE',
	'GIT_LITERAL_PATHSPECS',
	'GIT_NOGLOB_PATHSPECS',
	'GIT_NO_REPLACE_OBJECTS',
	'GIT_OBJECT_DIRECTORY',
	'GIT_PREFIX',
	'GIT_REPLACE_REF_BASE',
	'GIT_SHALLOW_FILE',
	'GIT_WORK_TREE'
]);

/**
 * Whether git reads an environment variable named `name` as the variable `canonical` (Design F 8.4, §9's runner item):
 * the exact name everywhere; on Windows, any ASCII case of it as well, as git for Windows reads a variable's name (git
 * 2.53.0 read git_dir and Git_Dir as GIT_DIR, and read neither git_dir spelled with a dotless i, U+0131, nor
 * git_config_parameters spelled with a long s, U+017F, which another case mapping folds onto a listed name: part H's
 * measurement), so no other case mapping is applied. The one
 * comparison of a variable's name, which git's environment and the sweep's reading of GIT_ATTR_SOURCE both take.
 * @param {string} name
 * @param {string} canonical
 * @param {NodeJS.Platform} [platform]
 * @returns {boolean}
 */
function sameEnvName(name, canonical, platform = process.platform) {
	return name === canonical || (platform === 'win32' && asciiUpper(name) === asciiUpper(canonical));
}

/**
 * `text` with each ASCII letter a to z as its capital, and every other character as it is.
 * @param {string} text
 * @returns {string}
 */
function asciiUpper(text) {
	return text.replaceAll(/[a-z]/g, (c) => c.toUpperCase());
}

/**
 * The environment this tooling runs git in: the caller's, less each variable git reads as one of
 * GIT_VARIABLES_LEFT_OUT (`sameEnvName`, on `platform`), so git reads the checkout it is run in.
 * @param {NodeJS.ProcessEnv} [env]
 * @param {NodeJS.Platform} [platform]
 * @returns {NodeJS.ProcessEnv}
 */
function gitEnvironment(env = process.env, platform = process.platform) {
	return Object.fromEntries(Object.entries(env).filter(([k]) => !GIT_VARIABLES_LEFT_OUT.some((v) => sameEnvName(k, v, platform))));
}

/**
 * git asked in the JPWB root by a caller of the one count, through its own wrapper: the status, the output and, where
 * the wrapper has it, git's error.
 * @typedef {(args: readonly string[]) => { status: number | null, out: string, err?: string }} GitCall
 */

/** The one count's question (F-39's flags): every path under the JPWB root, each untracked file by name, no rename. */
const UNCOMMITTED_ARGS = Object.freeze(['status', '--porcelain', '-z', '--untracked-files=all', '--no-renames', '--', '.']);

/**
 * Whether a file's text, read as LF, in the index and in the work tree, is HEAD's: false where HEAD or the index does
 * not hold it, or the work tree has none. The one count's test of the baseline and the page, which 6.2a's listing of the
 * baseline reads too (S4, Design F §5.1, §6.2a; R14): one definition.
 * @param {GitCall} git
 * @param {string} rel
 * @param {(rel: string) => string | undefined} readWorkTree
 * @returns {boolean}
 */
function textIsHeads(git, rel, readWorkTree) {
	const head = git(['show', `HEAD:./${rel}`]);
	if (head.status !== 0) return false;
	const want = asLf(head.out);
	const index = git(['show', `:./${rel}`]);
	if (index.status !== 0 || asLf(index.out) !== want) return false;
	const work = readWorkTree(rel);
	return work !== undefined && asLf(work) === want;
}

/**
 * The tree's uncommitted paths, from the JPWB root: the one count (S4, Design F §5.1; W6-2), which the runner's record
 * of its tree, the sweep before its scan and the monthly step all call, each passing its own git. Every path git lists
 * counts, except the baseline and the page, which count only when their text, read as LF, in the index or in the work
 * tree, differs from HEAD's (absent from HEAD or the index, or gone from the work tree: counted). So a tool that
 * rewrote only their line endings leaves git listing them with nothing to commit and nothing counted (W5-4), and a
 * staged edit of the page counts (W6-2's shape (c)). A path is one uncommitted path however often git lists it (a file
 * taken out of the index is listed deleted and untracked), so each is given once, in code-point order. A status git
 * cannot answer throws: it is never "0 paths".
 * @param {GitCall} git asks git in the JPWB root
 * @param {string} prefix the JPWB root's place below the top (JPWB_PREFIX): stripped from each listed path it begins
 * @param {(rel: string) => string | undefined} readWorkTree a file's text in the work tree, or undefined where it has none
 * @returns {string[]}
 */
function countUncommitted(git, prefix, readWorkTree) {
	const listed = git(UNCOMMITTED_ARGS);
	if (listed.status !== 0) {
		const said = listed.err?.trim() ? `: ${listed.err.trim()}` : '';
		throw new Error(`the uncommitted paths cannot be counted: git ${UNCOMMITTED_ARGS.join(' ')} exited ${listed.status}${said}`);
	}
	const out = [];
	for (const entry of listed.out.split('\0')) {
		if (entry === '') continue;
		const at = entry.slice(3);
		const rel = at.startsWith(prefix) ? at.slice(prefix.length) : at;
		if ((rel === BASELINE_FILE || rel === OPERATIONS_PAGE) && textIsHeads(git, rel, readWorkTree)) continue;
		out.push(rel);
	}
	return [...new Set(out)].sort(byCodePoint);
}

// ── a finding's identity (S4, Design F §2: the sponsor's rulings of 2026-11-19) ──────────────────────────────────

/**
 * A text's lines, split where the engine splits it: at CR LF, at a lone CR and at LF, and nowhere else (not at U+2028).
 * A text that ends in a line end ends in an empty line. The runner, the sweep, `--fit`, the check and S5's join all
 * read a file's lines with this one function.
 * @param {string} text
 * @returns {string[]}
 */
function splitLines(text) {
	return text.split(/\r\n|\r|\n/);
}

/**
 * A line by its index, numbered from 0 as the engine numbers them; a line past the text's last line reads as empty.
 * @param {readonly string[]} lines
 * @param {number} index
 * @returns {string}
 */
function lineAt(lines, index) {
	return lines[index] ?? '';
}

/**
 * A text with each line end the splitter finds written as LF: how the baseline and the page are compared.
 * @param {string} text
 * @returns {string}
 */
function asLf(text) {
	return splitLines(text).join('\n');
}

/**
 * A line without its white space: every character JavaScript's `\s` matches removed.
 * @param {string} s
 * @returns {string}
 */
function withoutWhiteSpace(s) {
	return s.replace(/\s/gu, '');
}

/**
 * A rule's RSPEC id: the engine's key after its colon (`S6551` for `typescript:S6551` and for `javascript:S6551`), so a
 * JavaScript file renamed TypeScript keeps its findings. A key with no colon is its own id.
 * @param {string} key
 * @returns {string}
 */
function rspecId(key) {
	return key.slice(key.indexOf(':') + 1);
}

/**
 * A finding's identity, through this one function for every reader: its rule's RSPEC id and the text of the line it is
 * reported on, with every white-space character removed. Not its message, its file, its line number or its column.
 * @param {string} key the engine's rule key
 * @param {string} code the line, as the runner sent it to the engine
 * @returns {{ rule: string, code: string }}
 */
function identityOf(key, code) {
	return { rule: rspecId(key), code: withoutWhiteSpace(code) };
}

/**
 * An identity as one string, to key a map by: the rule, a space and the code, which holds no white space.
 * @param {string} rule
 * @param {string} code
 * @returns {string}
 */
function identityKey(rule, code) {
	return `${rule} ${code}`;
}

// ── the record's machine-path guard (S4, Design F §5.5) ──────────────────────────────────────────────────────────

/** A control character: Unicode's Cc, C0 and C1 with DEL. */
const CONTROL_CHARACTER = /\p{Cc}/u;

/**
 * The PATH test: a repository path or scope pattern as git writes it, relative to the JPWB root. Not empty, not
 * starting with `/`, holding no backslash, no `:` and no control character, with no segment empty, `.` or `..`. A
 * machine path fails it; a route folder (`src/routes/(app)/home/x.ts`) and a glob over every `tmp` folder pass.
 * @param {unknown} s
 * @returns {boolean}
 */
function isRepositoryPath(s) {
	if (typeof s !== 'string' || s === '' || s.startsWith('/')) return false;
	if (s.includes(BACKSLASH) || s.includes(':') || CONTROL_CHARACTER.test(s)) return false;
	return s.split('/').every((segment) => segment !== '' && segment !== '.' && segment !== '..');
}

// ── where a machine path begins: the forms, their begin tests, the name test (S4, Design F §5.5) ─────────────────
//
// One module, here, for the redaction and the guard (`baseline.ts` imports it for both), so that the guard cannot refuse
// what the redaction wrote. Each form is searched on its own, at every position, and has its own begin test, after
// archive-scan.ts's token rules; a match its test rejects never hides another form's match at the same or a later
// character (R6-6). Each test reads the characters before a match in code, never by a lookbehind (R5-3: archive-scan's
// lookbehind spellings run 70 to 200 times slower on Bun). The forms take `i` without `u`: ASCII case, the same on V8
// and on JSC.

/** What the redaction writes in place of a machine path, from where it begins to the end of its line. */
const MACHINE_PATH_TOKEN = '<machine path>';
/** What the redaction writes for the checkout's root (and the runner for it in a message, B7-7). */
const ROOT_TOKEN = '<root>';
/** What the redaction writes for the sweeping machine's home folder. */
const HOME_TOKEN = '<home>';

/**
 * A separator of a home-like form: `/`, a backslash, an escaped slash (a backslash and `/`, as a JSON text writes `/`)
 * or a doubled backslash (B7-2: a JSON text's escaped home folder was found one character in, after a backslash its
 * begin test excludes).
 */
const HOME_SEPARATOR = String.raw`(?:\\/|\\\\|[\\/])`;

/**
 * How a form's begin test reads the character before it: not after an ASCII letter or digit (`alnum`); a backslash
 * share's (`unc`); a forward share's (`uncfwd`); a home-like folder's (`home`).
 * @typedef {'alnum' | 'unc' | 'uncfwd' | 'home'} BeginKind
 */

/**
 * The forms where a machine path begins (Design F §5.5, step 2), each with its begin test's kind:
 * - a drive letter and a colon, then either slash, not after an ASCII letter or digit, so a URI's path (a slash before
 *   the drive), an NT path and a long path are found (R6-1);
 * - `file:/`, in any case, not after an ASCII letter or digit, so `vscode-file://` and `x-file:///` are found;
 * - a backslash share: a run of 2n or 4n backslashes, a host (a question mark and a dot count, so the long-path and
 *   device prefixes are found), a run of n, then a name character (archive-scan's ratio, which holds at every depth of
 *   JSON escaping); and a forward share, two slashes, a host, a slash and a name character;
 * - the home-like folders (users, home, root, tmp, var's folders, private, mnt's drive letter, and msys's drive letter
 *   before users or home), in any case, every separator one of `HOME_SEPARATOR`'s.
 * @type {readonly { readonly name: string, readonly source: string, readonly flags: string, readonly kind: BeginKind }[]}
 */
const MACHINE_FORMS = Object.freeze([
	{ name: 'drive', source: String.raw`[A-Za-z]:[\\/]`, flags: '', kind: 'alnum' },
	{ name: 'file', source: 'file:/', flags: 'i', kind: 'alnum' },
	{ name: 'unc', source: String.raw`(\\+)\1(?:\1\1)?[\w.$?-]+\1[\w.$-]`, flags: '', kind: 'unc' },
	{ name: 'unc forward', source: String.raw`//[\w.$-]+/[\w.$-]`, flags: '', kind: 'uncfwd' },
	{ name: 'home', source: `${HOME_SEPARATOR}(?:users|home|root|tmp)${HOME_SEPARATOR}`, flags: 'i', kind: 'home' },
	{ name: 'var', source: `${HOME_SEPARATOR}var${HOME_SEPARATOR}folders${HOME_SEPARATOR}`, flags: 'i', kind: 'home' },
	{ name: 'private', source: `${HOME_SEPARATOR}private${HOME_SEPARATOR}`, flags: 'i', kind: 'home' },
	{ name: 'mnt', source: `${HOME_SEPARATOR}mnt${HOME_SEPARATOR}[A-Za-z]${HOME_SEPARATOR}`, flags: 'i', kind: 'home' },
	{ name: 'msys', source: `${HOME_SEPARATOR}[A-Za-z]${HOME_SEPARATOR}(?:users|home)${HOME_SEPARATOR}`, flags: 'i', kind: 'home' }
]);

/** Each form as a search for every position it begins at: a lookahead, so that no match consumes another's start. */
const FORM_SEARCHES = MACHINE_FORMS.map((f) => ({ search: new RegExp(`(?=(?:${f.source}))`, `g${f.flags}`), kind: f.kind }));

/** ESC, which opens an ANSI sequence, built from its code rather than written. */
const ESC = String.fromCodePoint(27);
/** A JSON escape that ends a text: `\uXXXX`, or a backslash and one of `b f n r t " /`; six characters hold the longest. */
const JSON_ESCAPE_END = /\\(?:u[0-9A-Fa-f]{4}|[bfnrt"/])$/;
/** ESC as JSON writes it, ending a text. */
const JSON_ESC_END = /\\u001[bB]$/;
/** An ANSI sequence's last character, its intermediates and its parameters (ECMA-48): three ranges that do not overlap. */
const CSI_FINAL = /[@-~]/;
const CSI_INTERMEDIATE = /[ -/]/;
const CSI_PARAMETER = /[0-?]/;

/**
 * Whether an escape ends at `at`, at any depth of JSON escaping (it asks only for the backslash right before the
 * escape's letters) and of any length: a JSON escape (`\n`, `\t`, `\"`, `\/`, `\uXXXX` and the rest), or an ANSI colour
 * sequence (ESC, `[`, its parameters, its intermediates, its final letter), raw or JSON-escaped: archive-scan's
 * `AFTER_AN_ESCAPE`, read back from `at` in code rather than by a lookbehind, and never within a window, so a long
 * colour sequence is seen whole. A form or a name that follows one begins there, though the escape's last character is a
 * letter. A sequence is read from its last character back, its intermediates and then its parameters: the three ranges
 * do not overlap and `[` is in neither run, so the first character the runs leave is the one that must be `[`.
 * @param {string} text
 * @param {number} at
 * @returns {boolean}
 */
function afterAnEscape(text, at) {
	if (JSON_ESCAPE_END.test(text.slice(Math.max(0, at - 6), at))) return true;
	if (!CSI_FINAL.test(text.charAt(at - 1))) return false;
	let i = at - 2;
	while (CSI_INTERMEDIATE.test(text.charAt(i))) i -= 1;
	while (CSI_PARAMETER.test(text.charAt(i))) i -= 1;
	if (text.charAt(i) !== '[') return false;
	return text.charAt(i - 1) === ESC || JSON_ESC_END.test(text.slice(Math.max(0, i - 6), i));
}

const ASCII_ALNUM = /[A-Za-z0-9]/;
/** A backslash share is not one after a word character, `.`, `:` or a backslash (archive-scan's). */
const UNC_NOT_AFTER = /[\w.:\\]/;
/** A forward share is not one after a word character, `:` or `/`, so a URL's scheme is not one. */
const UNC_FORWARD_NOT_AFTER = /[\w/:]/;
/** A home-like form is not one after these, so a route folder, a glob or a dotted name does not begin one (R6-2). */
const HOME_NOT_AFTER = new Set(['_', '.', '-', '/', BACKSLASH, ')', ']', '*', '+', '@']);
const LETTER_OR_DIGIT = /^[\p{L}\p{N}]$/u;

/**
 * The code point that ends before `at`: a surrogate pair read whole, so that the letter before a form is the letter
 * itself, never its low surrogate.
 * @param {string} text
 * @param {number} at
 * @returns {string}
 */
function codePointBefore(text, at) {
	const pair = at >= 2 && (text.codePointAt(at - 2) ?? 0) > 0xffff;
	return text.slice(pair ? at - 2 : at - 1, at);
}

/**
 * Whether a form found at `at` begins a machine path there, by its own kind's test: at the text's start, or where an
 * escape ends, it does; otherwise the character before it must not be part of a longer word or path for that kind.
 * The drive and `file:/`: not after an ASCII letter or digit. A backslash share: not after a word character, `.`,
 * `:` or a backslash. A forward share: not after a word character, `:` or `/`. A home-like folder: not after a letter
 * of any script or a digit, nor one of `_ . - / \ ) ] * +` and the at sign, nor right after a `<root>` or `<home>`
 * token, so a route folder, `café` before a home folder, and a glob through every tmp folder are not starts (R6-2,
 * B7-3).
 * @param {string} text
 * @param {number} at
 * @param {BeginKind} kind
 * @returns {boolean}
 */
function beginsAt(text, at, kind) {
	if (at === 0 || afterAnEscape(text, at)) return true;
	const before = text.charAt(at - 1);
	if (kind === 'alnum') return !ASCII_ALNUM.test(before);
	if (kind === 'unc') return !UNC_NOT_AFTER.test(before);
	if (kind === 'uncfwd') return !UNC_FORWARD_NOT_AFTER.test(before);
	if (LETTER_OR_DIGIT.test(codePointBefore(text, at)) || HOME_NOT_AFTER.has(before)) return false;
	return !text.endsWith(ROOT_TOKEN, at) && !text.endsWith(HOME_TOKEN, at);
}

/**
 * Where a machine path begins in `text`: each form searched on its own, at every position, by its own begin test;
 * each place once, in order.
 * @param {string} text
 * @returns {number[]}
 */
function machineStarts(text) {
	/** @type {Set<number>} */
	const starts = new Set();
	for (const { search, kind } of FORM_SEARCHES) {
		for (const m of text.matchAll(search)) if (beginsAt(text, m.index, kind)) starts.add(m.index);
	}
	return [...starts].sort((a, b) => a - b);
}

/** The redaction's own tokens. */
const TOKENS = new RegExp([MACHINE_PATH_TOKEN, ROOT_TOKEN, HOME_TOKEN].map(asPattern).join('|'), 'g');

/**
 * Where the redaction's own tokens stand in `text`: each `[start, end)`.
 * @param {string} text
 * @returns {[number, number][]}
 */
function tokenSpans(text) {
	return [...text.matchAll(TOKENS)].map((m) => /** @type {[number, number]} */ ([m.index, m.index + m[0].length]));
}

/**
 * A text written into a pattern as itself: each character a regular expression reads as syntax, escaped.
 * @param {string} text
 * @returns {string}
 */
function asPattern(text) {
	return text.replaceAll(/[.*+?^${}()|[\]\\/]/g, String.raw`\$&`);
}

/**
 * Whether `unit` is a surrogate, lead or trail.
 * @param {number} unit
 * @returns {boolean}
 */
function isSurrogate(unit) {
	return unit >= 0xd800 && unit <= 0xdfff;
}

/**
 * Each code unit of `text` that Bun's regular expressions, in `u` and `v` mode, read with a following character as one
 * character (Design F 8.8, Appendix P: Bun reads a pair as one): a unit of U+F800 to U+FBFF, and a lone surrogate (a
 * lead with no trail after it, a trail with no lead before it), each with its place, in UTF-16 code units from 1. Read
 * by code units (`charCodeAt`), never by such an expression, which on Bun would read the pair as one. A text that holds
 * none, Bun reads as Node does: the only pairs it reads as one are true surrogate pairs (8.8 EVERY PAIR BUN READS AS ONE
 * IS REFUSED measures it). The one definition: the check, the sweep and the redaction each refuse or blank what it
 * gives, before any such expression reads the text. The cause is JavaScriptCore's regular-expression JIT (WebKit bug
 * 319651; Bun 1.3.13 and 1.3.14); on a Bun without it, what this refuses is still refused, and harmless.
 * @param {string} text
 * @returns {{ unit: number, place: number }[]}
 */
function bunMisreadUnits(text) {
	/** @type {{ unit: number, place: number }[]} */
	const out = [];
	for (let i = 0; i < text.length; i++) {
		const unit = text.charCodeAt(i);
		const next = text.charCodeAt(i + 1);
		if (unit >= 0xd800 && unit <= 0xdbff && next >= 0xdc00 && next <= 0xdfff) i += 1;
		else if (isSurrogate(unit) || (unit >= 0xf800 && unit <= 0xfbff)) out.push({ unit, place: i + 1 });
	}
	return out;
}

/**
 * `named` as a red lists them: `a`, `a and b`, `a, b and c`.
 * @param {readonly string[]} named
 * @returns {string}
 */
function listedNames(named) {
	return named.length < 2 ? named.join('') : `${named.slice(0, -1).join(', ')} and ${named.at(-1)}`;
}

/**
 * Why a red refuses what `bunMisreadUnits` gives, as the red says it: of one unit (`one`), or of each of two or more.
 * @param {boolean} one
 * @returns {string}
 */
function bunMisreadWhy(one) {
	return `which Bun's regular expressions read${one ? ' with a following character as one character' : ', each with a following character, as one character'}`;
}

/**
 * A red's words for `units` (`bunMisreadUnits`'s, one or more), each place called `place` (`column` for a line,
 * `position` for any other text): `holds`, each unit by its code point (a lone surrogate as such) and its place, and
 * why; and `it`, `it` or `them`, for the way out (Design F 8.8, Appendix P). Every reader's red is made of these.
 * @param {readonly { unit: number, place: number }[]} units
 * @param {string} place
 * @returns {{ holds: string, it: string }}
 */
function bunMisreadWords(units, place) {
	const named = units.map(({ unit, place: at }) => `${isSurrogate(unit) ? 'the lone surrogate ' : ''}U+${unit.toString(16).toUpperCase().padStart(4, '0')} at ${place} ${at}`);
	const one = named.length < 2;
	return { holds: `holds ${listedNames(named)}, ${bunMisreadWhy(one)}`, it: one ? 'it' : 'them' };
}

/**
 * The code points whose folds Bun's Unicode data (ICU 73.2, Unicode 15.0) and Node's (ICU 78.3, Unicode 17.0) give
 * differently, as ranges `[first, last]`, in order (Design F 8.8, Appendix P: Bun's Unicode data): computed over every
 * code point but the surrogates through NFKC, NFC, NFKD, NFD, the two case maps and two probes of the combining class,
 * the final sigma's context before it and after it, and the first code points of Node's primary composites the
 * runtimes compose differently, then closed under the folds of both: 260 code points in 55 ranges, no surrogate among
 * them. 8.8 BUN'S UNICODE DATA computes the set under both runtimes and asserts that it is this list.
 * @type {ReadonlyArray<readonly [number, number]>}
 */
const BUN_FOLDED_RANGES = Object.freeze([
	[0x19b, 0x19b],
	[0x264, 0x264],
	[0x295, 0x295],
	[0x2e4, 0x2e4],
	[0x897, 0x897],
	[0x1acf, 0x1add],
	[0x1ae0, 0x1aeb],
	[0x1c89, 0x1c8a],
	[0xa7cb, 0xa7cf],
	[0xa7d2, 0xa7d5],
	[0xa7da, 0xa7dc],
	[0xa7f1, 0xa7f1],
	[0x105c9, 0x105c9],
	[0x105d2, 0x105d2],
	[0x105da, 0x105da],
	[0x105e4, 0x105e4],
	[0x10791, 0x10791],
	[0x10d4e, 0x10d4e],
	[0x10d50, 0x10d65],
	[0x10d69, 0x10d6d],
	[0x10d6f, 0x10d85],
	[0x10ec5, 0x10ec5],
	[0x10efa, 0x10efc],
	[0x11382, 0x11385],
	[0x1138b, 0x1138b],
	[0x1138e, 0x1138e],
	[0x11390, 0x11391],
	[0x113bb, 0x113c0],
	[0x113c2, 0x113c2],
	[0x113c5, 0x113c5],
	[0x113c7, 0x113c8],
	[0x113ce, 0x113d0],
	[0x113d2, 0x113d2],
	[0x113e1, 0x113e2],
	[0x1171e, 0x1171e],
	[0x11b60, 0x11b60],
	[0x11b62, 0x11b64],
	[0x11b66, 0x11b66],
	[0x11dd9, 0x11dd9],
	[0x11f5a, 0x11f5a],
	[0x1611e, 0x16129],
	[0x1612d, 0x1612f],
	[0x16d40, 0x16d42],
	[0x16d63, 0x16d63],
	[0x16d67, 0x16d6c],
	[0x16ea0, 0x16eb8],
	[0x16ebb, 0x16ed3],
	[0x16ff2, 0x16ff3],
	[0x1ccd6, 0x1ccf9],
	[0x1e5ee, 0x1e5ef],
	[0x1e6e3, 0x1e6e3],
	[0x1e6e6, 0x1e6e6],
	[0x1e6ee, 0x1e6ef],
	[0x1e6f5, 0x1e6f5],
	[0x1e6ff, 0x1e6ff]
]);

/** The least code point of `BUN_FOLDED_RANGES`, below which `bunFoldedPoints` searches no range. */
const FOLDED_LEAST = BUN_FOLDED_RANGES[0]?.[0] ?? 0;

/**
 * Whether `point` is in `BUN_FOLDED_RANGES`, its ranges read in order.
 * @param {number} point
 * @returns {boolean}
 */
function isBunFolded(point) {
	for (const [first, last] of BUN_FOLDED_RANGES) {
		if (point < first) return false;
		if (point <= last) return true;
	}
	return false;
}

/**
 * Each code point of `text` in `BUN_FOLDED_RANGES` (Design F 8.8, Appendix P: Bun's Unicode data, the fold kind), with
 * its place: the column of its first code unit, from 1, as `bunMisreadUnits` gives a unit's. Read by code points
 * (`codePointAt`) against the list, never by a regular expression; a lone surrogate is read as itself, and none is in
 * the list. On a text that holds none, Bun's Unicode data and Node's fold alike, as far as the list's computation reads
 * the folds. The one definition: the check refuses what it gives in the decision register's lines, as written and in
 * every resolution of their references, and in the exceptions register's strings.
 * @param {string} text
 * @returns {{ point: number, place: number }[]}
 */
function bunFoldedPoints(text) {
	/** @type {{ point: number, place: number }[]} */
	const out = [];
	for (let i = 0; i < text.length; i++) {
		const point = text.codePointAt(i) ?? 0;
		if (point < FOLDED_LEAST) continue;
		if (isBunFolded(point)) out.push({ point, place: i + 1 });
		if (point > 0xffff) i += 1;
	}
	return out;
}

/**
 * Why a red refuses what `bunFoldedPoints` gives, as the red says it: of one code point (`one`), or of each of two or
 * more.
 * @param {boolean} one
 * @returns {string}
 */
function bunFoldedWhy(one) {
	return `which Bun's Unicode data (15.0) and Node's (17.0) ${one ? 'fold differently' : 'each fold differently'}`;
}

/**
 * A red's words for `points` (`bunFoldedPoints`'s, one or more), each place called `place` (`column` for a line,
 * `position` for any other text): `holds`, each code point and its place, and why; and `it`, `it` or `them`, for the
 * way out (Design F 8.8, Appendix P: Bun's Unicode data), as `bunMisreadWords` gives a unit's.
 * @param {readonly { point: number, place: number }[]} points
 * @param {string} place
 * @returns {{ holds: string, it: string }}
 */
function bunFoldedWords(points, place) {
	const named = points.map(({ point, place: at }) => `U+${point.toString(16).toUpperCase().padStart(4, '0')} at ${place} ${at}`);
	const one = named.length < 2;
	return { holds: `holds ${listedNames(named)}, ${bunFoldedWhy(one)}`, it: one ? 'it' : 'them' };
}

/**
 * `text` with each of `units` (`bunMisreadUnits`'s) a space: the copy the account's names are searched in, its places
 * the text's own.
 * @param {string} text
 * @param {readonly { unit: number, place: number }[]} units
 * @returns {string}
 */
function blankedCopy(text, units) {
	const copy = text.split('');
	for (const { place } of units) copy[place - 1] = ' ';
	return copy.join('');
}

/**
 * Where one of the account's names begins in `text` (Design F §5.5, step 3): each name searched as the caller spells it
 * (the OS's spelling) and lower-cased, since a name holding U+0130 lower-cases one code unit longer and no case-blind
 * match then finds the account's own spelling (R7-2), each in any case, where neither the character before it (unless
 * an escape ends there) nor the one after it is an ASCII letter or digit: archive-scan's own rule, so a name after `_`
 * or beside a non-ASCII letter is found; never JavaScript's `\b`, which is ASCII-only and counts `_` a word letter
 * (R6-4, B6-4). Never inside the redaction's own tokens (R7-3). A name with no characters names nothing. Searched in a
 * copy of the text in which each unit `bunMisreadUnits` gives is a space (Design F 8.8 §5.5; Appendix P, reader (5)):
 * on Bun such a unit is read with the next as one character, and no match can start inside the pair, so a name right
 * after it was missed. The copy only finds places; the tests before and after a name, the tokens and the cut read the
 * text itself. A find that covers a blanked unit is dropped: no name holds one (the sweep refuses such a name), so such
 * a find is the copy's alone (a name holding a space, where the text holds a blanked unit in the space's place).
 * @param {string} text
 * @param {readonly string[]} names
 * @returns {number[]}
 */
function accountStarts(text, names) {
	const spans = tokenSpans(text);
	const misread = bunMisreadUnits(text);
	const searched = misread.length === 0 ? text : blankedCopy(text, misread);
	/** @type {Set<number>} */
	const starts = new Set();
	for (const name of names) {
		for (const spelling of new Set([name, name.toLowerCase()])) {
			if (spelling === '') continue;
			// A capture inside the lookahead gives the length matched, which case folding may change. And the lookahead
			// matches nothing, so the scan tries every place: with a pattern that consumed the name, a find the filter below
			// drops would swallow a true find it overlaps (`a`, U+FB01, `a a`: the copy's `a a` at 0 would hide the one at 2).
			for (const m of searched.matchAll(new RegExp(`(?=(${asPattern(spelling)}))`, 'giu'))) {
				const at = m.index;
				const end = at + (m[1] ?? '').length;
				if (misread.some(({ place }) => at < place && place <= end)) continue;
				const before = at === 0 || !ASCII_ALNUM.test(text.charAt(at - 1)) || afterAnEscape(text, at);
				const after = end >= text.length || !ASCII_ALNUM.test(text.charAt(end));
				if (before && after && !spans.some(([from, to]) => from <= at && at < to)) starts.add(at);
			}
		}
	}
	return [...starts].sort((a, b) => a - b);
}

/**
 * The folder literals of one folder (Design F §5.5, step 1): its spellings, each with the token written for it. At each
 * separator either slash or a doubled backslash (`replaceLiterals` matches each separator so, so a spelling that mixes
 * them is matched too), the `file:///` form, and `pathToFileURL`'s percent-encoded one. A root folder (`/`, or a
 * drive's root) is never a literal: it would be matched in every path.
 * @param {string | undefined} folder
 * @param {string} token
 * @returns {{ spelling: string, token: string }[]}
 */
function literalSpellings(folder, token) {
	if (folder === undefined || folder === '') return [];
	const forward = withoutTrailingSlashes(folder.replaceAll(BACKSLASH, '/'));
	if (forward === '' || /^[A-Za-z]:$/.test(forward)) return [];
	const uri = forward.startsWith('/') ? `file://${forward}` : `file:///${forward}`;
	const encoded = withoutTrailingSlashes(pathToFileURL(forward).href);
	const spellings = new Set([forward, forward.replaceAll('/', BACKSLASH), forward.replaceAll('/', BACKSLASH + BACKSLASH), uri, encoded]);
	return [...spellings].map((spelling) => ({ spelling, token }));
}

/** A literal's separator: a doubled backslash, a backslash or a slash. */
const LITERAL_SEPARATOR = String.raw`(?:\\\\|[\\/])`;
/** Where a literal's folder ends: the next character is a separator, a line end, or one no Windows file name holds. */
const FOLDER_ENDS = new Set(['/', BACKSLASH, '"', '<', '>', '|', '?', '*', ':', '\r', '\n']);

/**
 * Whether a folder named in `text` ends at `end`: the text ends there, or its next character is one of FOLDER_ENDS. The
 * one rule, which the sweep's literals and the runner's `<root>` both take (Design F 8.4, R1-4).
 * @param {string} text
 * @param {number} end
 * @returns {boolean}
 */
function folderEndsAt(text, end) {
	return end >= text.length || FOLDER_ENDS.has(text.charAt(end));
}

/**
 * A literal as a pattern: each separator any separator, each ASCII letter in either case, and every other character as
 * itself (case-blind in ASCII letters alone, R6-7).
 * @param {string} spelling
 * @returns {RegExp}
 */
function literalPattern(spelling) {
	let source = '';
	for (const part of spelling.split(/(\\\\|[\\/])/)) {
		if (part === '') continue;
		if (part === '/' || part === BACKSLASH || part === BACKSLASH + BACKSLASH) {
			source += LITERAL_SEPARATOR;
			continue;
		}
		for (const c of part) source += /[A-Za-z]/.test(c) ? `[${c.toLowerCase()}${c.toUpperCase()}]` : asPattern(c);
	}
	return new RegExp(source, 'g');
}

/**
 * `text` with each literal's occurrences written as its token, the longest literal first, each occurrence only where
 * its folder ends there: a folder the literal only begins (a sibling folder whose name starts with the literal's last
 * segment) is left whole, for the forms to find.
 * @param {string} text
 * @param {readonly { readonly spelling: string, readonly token: string }[]} lits
 * @returns {string}
 */
function replaceLiterals(text, lits) {
	let out = text;
	for (const { spelling, token } of [...lits].sort((a, b) => b.spelling.length - a.spelling.length)) {
		let written = '';
		let last = 0;
		for (const m of out.matchAll(literalPattern(spelling))) {
			const end = m.index + m[0].length;
			if (!folderEndsAt(out, end)) continue;
			written += `${out.slice(last, m.index)}${token}`;
			last = end;
		}
		out = `${written}${out.slice(last)}`;
	}
	return out;
}

/**
 * Where the line `from` is on ends: the next CR or LF at or after it, or the text's end.
 * @param {string} text
 * @param {number} from
 * @returns {number}
 */
function lineEnd(text, from) {
	for (let i = from; i < text.length; i++) {
		const c = text.charAt(i);
		if (c === '\r' || c === '\n') return i;
	}
	return text.length;
}

module.exports = {
	bunMisreadUnits,
	bunMisreadWords,
	bunMisreadWhy,
	BUN_FOLDED_RANGES,
	bunFoldedPoints,
	bunFoldedWords,
	bunFoldedWhy,
	listedNames,
	RULE_SET_SCHEMA,
	CENSUS_SCHEMA,
	RUN_SCHEMA,
	EXIT,
	Refusal,
	pinsFromMatrix,
	sonarLintPaths,
	expandRoot,
	javaVersionOf,
	extensionFacts,
	findEngine,
	nodeProblem,
	ruleSetProblems,
	ruleSetTextProblem,
	parseRuleSet,
	catalogueOf,
	rulesDiff,
	rulesConfiguration,
	expectedActiveCounts,
	parseSettingsEcho,
	echoProblems,
	parseFolderEcho,
	folderEchoProblems,
	parseFoundTsconfigs,
	parsePluginVersion,
	parseActiveRules,
	activeRuleProblems,
	parseCensus,
	selectFiles,
	scopeSettings,
	outputFolderProblem,
	resumeProblems,
	reusableResult,
	sha256,
	textSha256,
	byCodePoint,
	exitCodeFor,
	comparablePath,
	uriPath,
	parseProgramLine,
	parseAnalysisFailure,
	parseSensorFailure,
	parseAnalysisStart,
	analysisFilesOf,
	analysisFileOf,
	detectedSettles,
	parseAnalysisSignal,
	analysisVerdict,
	KIND_WORDS,
	notAnalysedText,
	analysisEvidence,
	judgeResults,
	rootRelativeMessage,
	findingsOf,
	JPWB_PREFIX,
	BASELINE_FILE,
	OPERATIONS_PAGE,
	GIT_VARIABLES_LEFT_OUT,
	sameEnvName,
	gitEnvironment,
	scopeSettingsHash,
	splitLines,
	lineAt,
	asLf,
	withoutWhiteSpace,
	rspecId,
	identityOf,
	identityKey,
	textIsHeads,
	countUncommitted,
	isRepositoryPath,
	MACHINE_PATH_TOKEN,
	ROOT_TOKEN,
	HOME_TOKEN,
	MACHINE_FORMS,
	afterAnEscape,
	beginsAt,
	machineStarts,
	tokenSpans,
	accountStarts,
	literalSpellings,
	replaceLiterals,
	lineEnd
};
