/**
 * Clause 8, THE ATTRIBUTE, by its behaviour, not its file's text (JAN-SONARCM S4; Design F §6.8, §9, F:L726-739,
 * L755-756; the build plan's Step 13, its part b): `git check-attr -z` over the baseline, the page and cycle-6's five
 * custody files gives the baseline and the page text set, eol lf, and filter, ident and working-tree-encoding unset,
 * as their own lines of the JPWB .gitattributes set them, and each custody file filter, ident and
 * working-tree-encoding unset, as the custody lines set them; each custody file the index holds has `git ls-files
 * --eol`'s attribute column exactly -text (Design F 8.3, Appendix K's 1: check-attr's word unset cannot tell -text from
 * text=unset), and one HEAD holds that the index does not, whose column git cannot give, is red (order (4)'s G6,
 * finding A-1); git's configuration, read once, sets no filter driver named unset; and HEAD's custody blobs are the CR
 * LF bytes cycle-6/README.md pins, each by its SHA-256. Each red names each file that can hold a line that changes them,
 * this clone's info/attributes when it exists, then each .gitattributes from the JPWB root down that the work tree or
 * the index holds, with F's way out, and first, when set, attr.tree or GIT_ATTR_SOURCE as a source to unset (8.3,
 * Appendix K's 9); a custody blob's red names a way out that clears it, whichever side is missing or
 * changed (V13B-2). The build's own reds, each seen red first under a stub that said nothing, and each
 * limb under a mutant of its own; the model's scenarios of the attribute (`f8scen.py`'s TOPIDENT, ATTRWTE,
 * ATTRGLOBAL, ATTRPROTECT, ATTRFILTER, ATTRINFO, ATTRMORE, CRLF6 and ATTRWIDE), each through real git in the real
 * layout, each seen red under its control first (the build plan's §3, "Seen red first"; `controls-map.tsv`'s attrv7,
 * attr2, attrv6, attrtext and wideattr); GO-6, one of the model's scenarios no control catches (the build plan's Q5);
 * clause 8 on the real tree; and the fixtures under a user's attribute file and the system's, which reach none of
 * them (V13B-1). One of the records tests' area files (the build plan's Q2, as part 7c measured it:
 * from Step 8 each step's scenarios go into a file of their own); the fixtures are `verif/sonar-records-fixture.ts`'s,
 * shared, and clause 8's words are spelled out here, never imported.
 *
 * Every fixture's code commit holds the real tree's .gitattributes, read when the fixture is made (jpwbRepo, version
 * 4), so an edit of the real file (attrv6's, attrv7's, wideattr's) reaches every fixture made after it. Each list the
 * check gives is asserted whole, each red with its own way out, never a part of it.
 */

import { mkdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BASELINE_FILE, OPERATIONS_PAGE, RECORDS_DIR } from '../scripts/sonar/baseline.js';
import { attributeProblems } from '../scripts/sonar/baseline-history.js';
import { answeringOnce, gitBytes, gitOut, gitPort, type GitAnswer, type GitPort } from '../scripts/sonar/census.js';
import {
	ATTRIBUTES_FILE,
	CODE_COMMIT,
	control,
	CUSTODY,
	CYCLE6,
	dataCommitted,
	ENV_GRAFTS,
	envSparse,
	firstCommitted,
	FIXTURE_ENV,
	GUARD_SAYS,
	hash,
	JpwbRepo,
	jpwbRepo,
	LINE_X,
	NAMED_BY_NONE,
	notProperOrWhole,
	noThrow,
	NUL,
	recording,
	scratchPath,
	sha256,
	started,
	STRAY_SAYS,
	WRITE_AT,
	writeCommitted
} from './sonar-records-fixture.js';

const load = createRequire(import.meta.url);
/** runner-core.cjs, as the tests load it: the JPWB root's place below the repository's top, never re-typed. */
const core = load('../scripts/sonar/runner-core.cjs') as typeof import('../scripts/sonar/runner-core.cjs');

/** The real checkout's JPWB root. */
const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** A sample machine path from its parts: a drive, then each part, joined by `/`, so that none is written here. */
const fwd = (drive: string, ...parts: string[]): string => [`${drive}:`, ...parts].join('/');

/** cycle-6's five custody files, by their paths from the JPWB root, in the README's order. */
const CUSTODY_PATHS: readonly string[] = CUSTODY.map((c) => `${CYCLE6}/${c.name}`);
/** A custody file's path, by its name. */
const custody = (name: string): string => `${CYCLE6}/${name}`;
/** The SHA-256 the fixture's README pins for a custody file: of the CR LF bytes the fixture's first commit holds. */
const pinOf = (name: string): string => sha256(CUSTODY.find((c) => c.name === name)?.text ?? '');
/** A custody file's bytes stored LF: its CR LF pairs read as LF, as a text line's clean filter stores them. */
const lfOf = (name: string): string => (CUSTODY.find((c) => c.name === name)?.text ?? '').replaceAll('\r\n', '\n');

/** Clause 8's question, spelled out here (F:L726-727; the build plan's Step 13): `git check-attr -z`, the five attributes, `--`, the baseline, the page and the five custody files. */
const CHECK_ATTR_ARGS: readonly string[] = ['check-attr', '-z', 'text', 'eol', 'filter', 'ident', 'working-tree-encoding', '--', BASELINE_FILE, OPERATIONS_PAGE, ...CUSTODY_PATHS];
/** Clause 8's question of the custody files' attribute column (Design F 8.3 §6.8, Appendix K's 1), spelled out here: `git ls-files --eol -z`, `--`, the five custody files; a file the index does not hold has no line. */
const EOL_ARGS: readonly string[] = ['ls-files', '--eol', '-z', '--', ...CUSTODY_PATHS];
/** Clause 8's one reading of git's configuration (Design F 8.3 §6.8, Appendix K's 1 and 9), spelled out here: each filter driver setting named unset, and attr.tree; exit 1 where none is set (measured on git 2.39.2, 2.45.2, 2.47.1 and 2.53.0 in order (4)'s G3). */
const CONFIG_ARGS: readonly string[] = ['config', '-z', '--get-regexp', '^filter\\.unset\\.|^attr\\.tree$'];
/** The empty tree's id: attr.tree or GIT_ATTR_SOURCE set to it makes git 2.45.2 and later read no attribute line from the work tree or the index (measured in order (4)'s G2; 2.39.2 honours neither). */
const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
/** Clause 8's reading of HEAD's custody blobs (F:L730-731): one `git cat-file --batch`, HEAD's README and the five custody files, each named `HEAD:./<path>` on its own line. */
const BATCH_INPUT = [`${CYCLE6}/README.md`, ...CUSTODY_PATHS].map((p) => `HEAD:./${p}\n`).join('');
/** Each .gitattributes from the JPWB root down to the folders of the files clause 8 reads, each once, in the order clause 8 first meets it (the baseline's way, the page's, then cycle-6's). */
const ON_THE_WAY: readonly string[] = [
	ATTRIBUTES_FILE,
	'verif/.gitattributes',
	'verif/floors/.gitattributes',
	'docs/.gitattributes',
	'docs/operations/.gitattributes',
	`${RECORDS_DIR}/.gitattributes`,
	`${CYCLE6}/.gitattributes`
];

/** This clone's info/attributes as clause 8's red names it (F:L737: when it exists), and how to find it. */
const INFO = "this clone's info/attributes (git rev-parse --path-format=absolute --git-path info/attributes names it)";
/** A setting clause 8's red names as a source to unset, when it is set (Design F 8.3 §6.8 and §6's ways out, Appendix K's 9): each can make git read attributes from another tree (G2: git 2.45.2 and later honour both, 2.39.2 neither). */
const SETTING_WAY: Readonly<Record<string, string>> = {
	'attr.tree': 'unset attr.tree, which can make git read attributes from another tree (git config --show-origin --get-all attr.tree names the file that sets it)',
	GIT_ATTR_SOURCE: 'unset GIT_ATTR_SOURCE in the environment, which can make git read attributes from another tree'
};
/** Clause 8's way out (F:L755-756), after the files its red names: remove or narrow the line in one of them, or put the JPWB line back; with no such file, the JPWB line back; and first each setting named, attr.tree then GIT_ATTR_SOURCE, unset (8.3). */
const wayOut = (sources: readonly string[], settings: readonly string[] = []): string => {
	const lines = sources.length === 0 ? 'no attribute file from the JPWB root down holds a line for it: put the JPWB line back' : `remove or narrow the line in ${sources.join(' or ')}, or put the JPWB line back`;
	return settings.length === 0 ? lines : `${settings.map((s) => SETTING_WAY[s] ?? s).join('; ')}; then, if this red stays, ${lines}`;
};
/** git check-attr's five values for a file, as clause 8's red gives them, in the order it asks them. */
const gitGives = (text: string, eol: string, filter: string, ident: string, encoding: string): string => `text ${text}, eol ${eol}, filter ${filter}, ident ${ident}, working-tree-encoding ${encoding}`;
/** The bytes red's way out where cycle-6's README pins no SHA-256 for a custody file, or another than its bytes' where its row changed: the row put back as the commit that holds it has it, then the README committed (F:L750's form; V13B-2). */
const ROW_BACK = `put its row back in ${CYCLE6}/README.md as the commit that holds it has it, then commit ${CYCLE6}/README.md`;
/**
 * Clause 8's reds (Design F §6.8, F:L726-739, L750, L755-756), spelled out here, never imported: the baseline's or the
 * page's values not as its own line sets them; a custody file's filter, ident and working-tree-encoding not as the
 * custody lines set them, and its attribute column not exactly -text, git's empty column included (Design F 8.3, Appendix
 * K's 1), or none, where HEAD holds the file and the index does not, its way out the file put back in the index (order
 * (4)'s G6, finding A-1); a filter driver named unset in git's configuration, one red for each setting of it, named
 * (8.3); and HEAD's custody blob not the bytes the README pins: where HEAD holds no file there, F's way out and then
 * those bytes committed again; where its SHA-256 is another, the same, or, where its row changed, the row put back; and
 * where the README pins none for it, the row put back alone, since no attribute line and no commit of bytes gives it a
 * pin (V13B-2).
 */
const ATTR_SAYS = {
	own: (path: string, gives: string, sources: readonly string[], settings: readonly string[] = []): string =>
		`ATTRIBUTES: ${path}: ${gives}; it must be text set and eol lf, with filter, ident and working-tree-encoding unset, as its own line sets them: ${wayOut(sources, settings)}`,
	custody: (path: string, gives: string, sources: readonly string[], settings: readonly string[] = []): string =>
		`ATTRIBUTES: ${path}: ${gives}; it must be filter, ident and working-tree-encoding unset, as the custody lines set them: ${wayOut(sources, settings)}`,
	column: (path: string, column: string, sources: readonly string[], settings: readonly string[] = []): string =>
		`ATTRIBUTES: ${path}: git ls-files --eol gives attr/${column}${column === '' ? ' (empty: the file is left to core.autocrlf)' : ''}; it must be attr/-text, as the custody lines set it: ${wayOut(sources, settings)}`,
	notHeld: (path: string): string =>
		`ATTRIBUTES: ${path}: git ls-files --eol gives no line for it, since the index does not hold it though HEAD does, so its attribute column cannot be read; it must be attr/-text, as the custody lines set it: put it back in the index (git restore --staged -- ${path})`,
	filterUnset: (key: string): string =>
		`ATTRIBUTES: git config sets ${key}, a filter driver named unset, which git runs for a filter=unset line though check-attr gives that file's filter as unset: remove it (git config --show-origin --get-all ${key} names the file that sets it)`,
	gone: (path: string, sources: readonly string[]): string =>
		`ATTRIBUTES: HEAD's ${path} does not keep the CR LF bytes ${CYCLE6}/README.md pins (HEAD holds no file there): ${wayOut(sources)}; then commit the bytes it pins again`,
	changed: (path: string, got: string, pin: string, sources: readonly string[]): string =>
		`ATTRIBUTES: HEAD's ${path} does not keep the CR LF bytes ${CYCLE6}/README.md pins (its SHA-256 is ${got}, and the README pins ${pin}): ${wayOut(sources)}; then commit the bytes it pins again, or, where its row changed, ${ROW_BACK}`,
	unpinned: (path: string): string => `ATTRIBUTES: HEAD's ${path} does not keep the CR LF bytes ${CYCLE6}/README.md pins (HEAD's README pins no SHA-256 for it): ${ROW_BACK}`
} as const;
/** What git gives the baseline and the page under their own lines (F:L727-729): text set, eol lf, and filter, ident and working-tree-encoding unset. */
const OWN_GIVES = gitGives('set', 'lf', 'unset', 'unset', 'unset');
/** What git gives a custody file with only the custody lines over it (F:L729-730): text, filter, ident and working-tree-encoding unset, its eol unspecified. */
const CUSTODY_GIVES = gitGives('unset', 'unspecified', 'unset', 'unset', 'unset');

/** git check-attr -z's answer (CHECK_ATTR_ARGS) read as each file's five values in clause 8's words, file by file. */
function givenBy(answer: string): Record<string, string> {
	const fields = answer.split(NUL).slice(0, -1);
	const by: Record<string, string[]> = {};
	for (let i = 0; i < fields.length; i += 3) (by[fields[i] ?? ''] ??= []).push(`${fields[i + 1] ?? ''} ${fields[i + 2] ?? ''}`);
	return Object.fromEntries(Object.entries(by).map(([path, said]) => [path, said.join(', ')]));
}

/** 6.2b's words for a `sweep-*` folder of HEAD's tree that holds files and no sweep.json (Design F 8.3 §6.2b, Appendix K's 7), spelled out here, never imported. */
const noSweepJson = (folder: string): string =>
	`RECORDS: ${folder} holds files and no sweep.json: if a rule ignores it, git check-ignore -v -- ${RECORDS_DIR}/${folder}/sweep.json, then git add -f; if the work tree holds it untracked and not ignored, 6.2a's way out for it, which 6.2a names; otherwise git rm -r the folder`;

/** The model's `info_attributes` (f8scen.py): this clone's info/attributes (`git rev-parse --path-format=absolute --git-path`), which no commit holds, written with exactly `text`. */
function infoAttributes(R: JpwbRepo, text: string): void {
	const path = R.git('rev-parse', '--path-format=absolute', '--git-path', 'info/attributes').trim();
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, text);
}

/** A line appended to the JPWB root's .gitattributes in the work tree (another package's, or one that changes a file clause 8 reads). */
function appendAttribute(R: JpwbRepo, line: string): void {
	R.write(ATTRIBUTES_FILE, `${R.read(ATTRIBUTES_FILE) ?? ''}${line}\n`);
}

/** Each custody file's bytes written again as they are, each then given a later time, so that git reads each again at its next status (f8scen.py's CRLF6 touch). */
function touchCustody(R: JpwbRepo): void {
	const later = new Date(Date.UTC(2031, 0, 1));
	for (const p of CUSTODY_PATHS) {
		const at = join(R.root, p);
		writeFileSync(at, readFileSync(at));
		utimesSync(at, later, later);
	}
}

/** `path` put back as the commit `from` holds it (`git checkout <from> -- <path>`), then committed by itself: a bytes red's way out, followed. */
function putBack(R: JpwbRepo, from: string, path: string): void {
	R.git('checkout', from, '--', path);
	R.commitIndex(`${path} put back as ${from.slice(0, 8)} holds it`);
}

/** cycle-6's README, which pins each custody file's SHA-256 in a table. */
const README = `${CYCLE6}/README.md`;

/** cycle-6's README's text without the row of the custody file `name` (its name in backticks). */
function withoutRow(text: string, name: string): string {
	return text
		.split('\n')
		.filter((line) => !line.includes(`\`${name}\``))
		.join('\n');
}

// ── The build's own reds: clause 8's words, its bytes, its questions, its place and the forms it reads ──────────────

describe("Clause 8 in the CONTROL: the attribute by its behaviour over the baseline, the page and cycle-6's five custody files, and HEAD's custody blobs by the README's pins, each red with the files that can hold its line and F's way out (Design F §6.8, F:L726-739, L755-756)", () => {
	it("§6.8 ATTRIBUTE WORDS — a line that changes the baseline, the page or a custody file is red wherever it is: a deeper .gitattributes in the work tree, this clone's info/attributes, a later line of the JPWB file, and a deeper file the index alone holds; each red gives git's five values, what its own line or the custody lines want, and each file that can hold such a line, info/attributes first, then each .gitattributes from the JPWB root down that the work tree or the index holds, with F's way out (Design F §6.8, F:L726-739, L755-756)", () => {
		const R = jpwbRepo('attrwords');
		expect(control(R), "the code commit's tree, the JPWB .gitattributes's four lines alone over the seven files: green").toEqual([]);
		R.write('verif/floors/.gitattributes', '*.json ident\n');
		infoAttributes(R, `${core.JPWB_PREFIX}${OPERATIONS_PAGE} filter=crstrip\n`);
		appendAttribute(R, `${custody('classify-final.txt')} text`);
		const deeper = `${CYCLE6}/.gitattributes`;
		R.write(deeper, 'refute-summary.txt working-tree-encoding=UTF-16\n');
		R.git('add', '--', deeper);
		rmSync(join(R.root, deeper));
		expect(R.git('ls-files', '--', deeper), 'the deeper file: in the index alone').toBe(`${deeper}\n`);
		expect(control(R), 'each file changed, named with the files that can hold its line: the values first, then the custody columns (Design F 8.3)').toEqual([
			ATTR_SAYS.own(BASELINE_FILE, gitGives('set', 'lf', 'unset', 'set', 'unset'), [INFO, ATTRIBUTES_FILE, 'verif/floors/.gitattributes']),
			ATTR_SAYS.own(OPERATIONS_PAGE, gitGives('set', 'lf', 'crstrip', 'unset', 'unset'), [INFO, ATTRIBUTES_FILE]),
			ATTR_SAYS.custody(custody('refute-summary.txt'), gitGives('unset', 'unspecified', 'unset', 'unset', 'UTF-16'), [INFO, ATTRIBUTES_FILE, deeper]),
			ATTR_SAYS.column(custody('classify-final.txt'), 'text', [INFO, ATTRIBUTES_FILE, deeper])
		]);
	});

	it("F-R5-5 ATTR TREE WORDS — this clone's attr.tree set to the empty tree, so git reads no attribute line from the work tree or the index: clause 8 is red, rightly, and each red's way out names the setting first, as a source to unset, since removing or narrowing a line in .gitattributes, or putting the JPWB line back, cannot clear it (Design F 8.3 §6.8 and §6's ways out, Appendix K's 9)", () => {
		const R = jpwbRepo('attrtree');
		expect(control(R), 'green before the setting').toEqual([]);
		R.git('config', 'attr.tree', EMPTY_TREE);
		const none = gitGives('unspecified', 'unspecified', 'unspecified', 'unspecified', 'unspecified');
		expect(control(R), "clause 8's reds under the setting, each naming attr.tree first").toEqual([
			ATTR_SAYS.own(BASELINE_FILE, none, [ATTRIBUTES_FILE], ['attr.tree']),
			ATTR_SAYS.own(OPERATIONS_PAGE, none, [ATTRIBUTES_FILE], ['attr.tree']),
			...CUSTODY_PATHS.map((p) => ATTR_SAYS.custody(p, none, [ATTRIBUTES_FILE], ['attr.tree'])),
			...CUSTODY_PATHS.map((p) => ATTR_SAYS.column(p, '', [ATTRIBUTES_FILE], ['attr.tree']))
		]);
	});

	it("G-K9 ATTR SOURCE WORDS — GIT_ATTR_SOURCE set to the empty tree in the environment the check runs git in, so git reads no attribute line from the work tree or the index: clause 8 is red, rightly, each red's way out naming GIT_ATTR_SOURCE first, as a source to unset; with attr.tree set as well, both, attr.tree first; the variable restored after (Design F 8.3 §6.8 and §6's ways out, Appendix K's 9)", () => {
		const R = jpwbRepo('attrsource');
		expect(control(R), 'green before the variable').toEqual([]);
		const none = gitGives('unspecified', 'unspecified', 'unspecified', 'unspecified', 'unspecified');
		const reds = (settings: readonly string[]): string[] => [
			ATTR_SAYS.own(BASELINE_FILE, none, [ATTRIBUTES_FILE], settings),
			ATTR_SAYS.own(OPERATIONS_PAGE, none, [ATTRIBUTES_FILE], settings),
			...CUSTODY_PATHS.map((p) => ATTR_SAYS.custody(p, none, [ATTRIBUTES_FILE], settings)),
			...CUSTODY_PATHS.map((p) => ATTR_SAYS.column(p, '', [ATTRIBUTES_FILE], settings))
		];
		const was = process.env.GIT_ATTR_SOURCE;
		process.env.GIT_ATTR_SOURCE = EMPTY_TREE;
		try {
			expect(control(R), 'GIT_ATTR_SOURCE alone').toEqual(reds(['GIT_ATTR_SOURCE']));
			R.git('config', 'attr.tree', EMPTY_TREE);
			expect(control(R), 'GIT_ATTR_SOURCE and attr.tree: both named, attr.tree first').toEqual(reds(['attr.tree', 'GIT_ATTR_SOURCE']));
		} finally {
			if (was === undefined) delete process.env.GIT_ATTR_SOURCE;
			else process.env.GIT_ATTR_SOURCE = was;
		}
	});

	it("§6.8 ATTRIBUTE EACH — each value clause 8 wants, alone not as it wants it, by a later line of the JPWB file: the page's text, eol, filter, ident and working-tree-encoding, and a custody file's text, filter, ident and working-tree-encoding, each red alone; a custody file's eol, which the custody lines leave unspecified, read by none of it: green (Design F §6.8, F:L727-730)", () => {
		const page = gitGives('set', 'lf', 'unset', 'unset', 'unset');
		const classify = custody('classify-final.txt');
		const cases: readonly { readonly file: string; readonly line: string; readonly red: string }[] = [
			{ file: OPERATIONS_PAGE, line: '-text', red: ATTR_SAYS.own(OPERATIONS_PAGE, page.replace('text set', 'text unset'), [ATTRIBUTES_FILE]) },
			{ file: OPERATIONS_PAGE, line: 'eol=crlf', red: ATTR_SAYS.own(OPERATIONS_PAGE, page.replace('eol lf', 'eol crlf'), [ATTRIBUTES_FILE]) },
			{ file: OPERATIONS_PAGE, line: 'filter=crstrip', red: ATTR_SAYS.own(OPERATIONS_PAGE, page.replace('filter unset', 'filter crstrip'), [ATTRIBUTES_FILE]) },
			{ file: OPERATIONS_PAGE, line: 'ident', red: ATTR_SAYS.own(OPERATIONS_PAGE, page.replace('ident unset', 'ident set'), [ATTRIBUTES_FILE]) },
			{ file: OPERATIONS_PAGE, line: 'working-tree-encoding=UTF-16', red: ATTR_SAYS.own(OPERATIONS_PAGE, page.replace('working-tree-encoding unset', 'working-tree-encoding UTF-16'), [ATTRIBUTES_FILE]) },
			{ file: classify, line: 'text', red: ATTR_SAYS.column(classify, 'text', [ATTRIBUTES_FILE]) },
			{ file: classify, line: 'filter=crstrip', red: ATTR_SAYS.custody(classify, CUSTODY_GIVES.replace('filter unset', 'filter crstrip'), [ATTRIBUTES_FILE]) },
			{ file: classify, line: 'ident', red: ATTR_SAYS.custody(classify, CUSTODY_GIVES.replace('ident unset', 'ident set'), [ATTRIBUTES_FILE]) },
			{ file: classify, line: 'working-tree-encoding=UTF-16', red: ATTR_SAYS.custody(classify, CUSTODY_GIVES.replace('working-tree-encoding unset', 'working-tree-encoding UTF-16'), [ATTRIBUTES_FILE]) }
		];
		for (const c of cases) {
			const R = jpwbRepo('attreach');
			appendAttribute(R, `${c.file} ${c.line}`);
			expect(control(R), `${c.file} ${c.line}: a custody file's text by its column alone (Design F 8.3)`).toEqual([c.red]);
		}
		const E = jpwbRepo('attreach');
		appendAttribute(E, `${custody('classify-final.txt')} eol=crlf`);
		expect([E.git('check-attr', 'eol', '--', custody('classify-final.txt')), control(E)], "a custody file's eol, which the custody lines leave unspecified: git gives crlf, and the check reads none of it").toEqual([
			`${custody('classify-final.txt')}: eol: crlf\n`,
			[]
		]);
	});

	it("§6.8 CUSTODY BYTES, STORED LF — HEAD's custody blobs are the CR LF bytes cycle-6/README.md pins, each by its SHA-256, read from HEAD alone: a custody file's LF bytes staged and not committed are green, and committed are red; the red names the file and what is wrong, with a way out that clears it, followed here to green: the files that can hold a line that changes the bytes and F's way out, then the bytes committed again (Design F §6.8, F:L730-731, L736-739, L750, L755-756)", () => {
		const R = jpwbRepo('bytesstored');
		const stored = R.head();
		R.write(custody('triage-final.json'), lfOf('triage-final.json'));
		R.git('add', '--', custody('triage-final.json'));
		expect(control(R), "its LF bytes staged: HEAD's blob is read, green").toEqual([]);
		R.commitIndex('the custody file stored LF');
		expect(control(R), 'its LF bytes committed').toEqual([ATTR_SAYS.changed(custody('triage-final.json'), sha256(lfOf('triage-final.json')), pinOf('triage-final.json'), [ATTRIBUTES_FILE])]);
		putBack(R, stored, custody('triage-final.json'));
		expect(control(R), 'the bytes it pins committed again: green').toEqual([]);
	});

	it("§6.8 CUSTODY BYTES, EDITED — a custody file edited with its CR LF kept and committed is red too (the pin, never any CR LF); the red names the file and what is wrong, with a way out that clears it, followed here to green: the bytes committed again (Design F §6.8, F:L730-731, L736-739, L750, L755-756)", () => {
		const E = jpwbRepo('bytesedited');
		const unedited = E.head();
		const edited = 'The classification of the open findings\r\none in this copy\r\n';
		E.write(custody('classify-final.txt'), edited);
		E.commit('a custody file edited, its CR LF kept', [custody('classify-final.txt')]);
		expect(control(E), 'edited, its CR LF kept, committed').toEqual([ATTR_SAYS.changed(custody('classify-final.txt'), sha256(edited), pinOf('classify-final.txt'), [ATTRIBUTES_FILE])]);
		putBack(E, unedited, custody('classify-final.txt'));
		expect(control(E), 'the bytes it pins committed again: green').toEqual([]);
	});

	it("§6.8 CUSTODY BYTES, GONE — a custody file HEAD no longer holds is red; the red names the file and what is wrong, with a way out that clears it, followed here to green: where HEAD holds no file there, the files that can hold a line that changes the bytes and F's way out, then the bytes committed again (Design F §6.8, F:L730-731, L736-739, L750, L755-756)", () => {
		const G = jpwbRepo('bytesgone');
		const held = G.head();
		G.git('rm', '-q', '--', custody('refute-summary.txt'));
		G.commitIndex('a custody file removed');
		expect(control(G), 'a custody file HEAD no longer holds').toEqual([ATTR_SAYS.gone(custody('refute-summary.txt'), [ATTRIBUTES_FILE])]);
		putBack(G, held, custody('refute-summary.txt'));
		expect(control(G), 'the bytes it pins committed again: green').toEqual([]);
	});

	it("§6.8 CUSTODY BYTES, UNPINNED — a custody file HEAD's README pins no SHA-256 for is red; the red names the file and what is wrong, with a way out that clears it, followed here to green: its row put back as the commit that holds it has it, then the README committed, since no attribute line and no commit of bytes gives it a pin (V13B-2) (Design F §6.8, F:L730-731, L736-739, L750, L755-756)", () => {
		const P = jpwbRepo('bytespin');
		const pinned = P.head();
		P.write(README, withoutRow(P.read(README) ?? '', 'triage-main.json'));
		P.commit("the README's row of one custody file taken out", [README]);
		expect(control(P), "a custody file HEAD's README pins no SHA-256 for: its row put back, no attribute file named").toEqual([ATTR_SAYS.unpinned(custody('triage-main.json'))]);
		putBack(P, pinned, README);
		expect(control(P), 'its row put back as the commit that holds it has it, the README committed: green').toEqual([]);
	});

	it("§6.8 CUSTODY BYTES, TABLE PADDED — every custody file is red where a formatter padded the README's table; the red names the file and what is wrong, with a way out that clears it, followed here to green: the rows put back as the commit that holds them has them, then the README committed (Design F §6.8, F:L730-731, L736-739, L750, L755-756)", () => {
		const D = jpwbRepo('bytestable');
		const table = D.head();
		D.write(README, (D.read(README) ?? '').replaceAll('| `', '|  `'));
		D.commit("the README's table padded, as a formatter pads its columns", [README]);
		expect(control(D), 'a table whose rows no longer read as pins: each custody file red, each its row put back').toEqual(CUSTODY_PATHS.map((p) => ATTR_SAYS.unpinned(p)));
		putBack(D, table, README);
		expect(control(D), 'the rows put back as the commit that holds them has them: green').toEqual([]);
	});

	it("§6.8 CUSTODY BYTES, GONE AND UNPINNED — a custody file HEAD no longer holds and its README pins no SHA-256 for is red for its row first, whether or not HEAD holds the file, since no attribute line and no commit of bytes gives it a pin (V13B-2), then for the file; each red's way out is followed here to green (Design F §6.8, F:L730-731, L736-739, L750, L755-756)", () => {
		const B = jpwbRepo('bytesboth');
		const both = B.head();
		B.git('rm', '-q', '--', custody('refute-summary.txt'));
		B.write(README, withoutRow(B.read(README) ?? '', 'refute-summary.txt'));
		B.commit('a custody file and its row taken out', [README]);
		expect(control(B), 'a custody file HEAD no longer holds, whose row the README no longer has: its row first').toEqual([ATTR_SAYS.unpinned(custody('refute-summary.txt'))]);
		putBack(B, both, README);
		expect(control(B), 'its row put back: then the file').toEqual([ATTR_SAYS.gone(custody('refute-summary.txt'), [ATTRIBUTES_FILE])]);
		putBack(B, both, custody('refute-summary.txt'));
		expect(control(B), 'the bytes it pins committed again: green').toEqual([]);
	});

	it("§6.8 CUSTODY BYTES, ROW CHANGED — a custody file whose row pins another SHA-256 is red; the red names the file and what is wrong, with a way out that clears it, followed here to green: where both are there and differ and its row changed, the row put back (Design F §6.8, F:L730-731, L736-739, L750, L755-756)", () => {
		const W = jpwbRepo('bytesrow');
		const rowed = W.head();
		W.write(README, (W.read(README) ?? '').replace(pinOf('triage-main.json'), hash('f')));
		W.commit("the README's row of one custody file given another SHA-256", [README]);
		expect(control(W), 'a row that pins another SHA-256, the bytes as committed').toEqual([ATTR_SAYS.changed(custody('triage-main.json'), pinOf('triage-main.json'), hash('f'), [ATTRIBUTES_FILE])]);
		putBack(W, rowed, README);
		expect(control(W), 'its row put back as the commit that holds it has it: green').toEqual([]);
	});

	it("§6.8 ATTRIBUTE QUESTIONS — clause 8 asks git exactly this, each question once: on a green tree, git check-attr -z with the five attributes, --, the baseline, the page and the five custody files, then one cat-file --batch over HEAD's README and the five custody files, each named HEAD:./<path>; on a red tree, between them, rev-parse --path-format=absolute --git-path info/attributes and one ls-files -z over each .gitattributes from the JPWB root down to the seven files' folders, however many reds name them; and on a tree whose one red is a custody file HEAD's README pins no SHA-256 for, a red that names no attribute file, check-attr and the batch alone (Design F §6.8, F:L726-727, L737-738; ENV-2)", () => {
		const R = jpwbRepo('attrquestions');
		const checkAttr = { kind: 'bytes', args: [...CHECK_ATTR_ARGS], input: '' };
		const eol = { kind: 'bytes', args: [...EOL_ARGS], input: '' };
		const config = { kind: 'status', args: [...CONFIG_ARGS], input: '' };
		const batch = { kind: 'bytes', args: ['cat-file', '--batch'], input: BATCH_INPUT };
		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		expect(noThrow('a green tree: clause 8 throws nothing', () => attributeProblems(recording(gitPort(R.root), asked))), 'a green tree').toEqual([]);
		expect(asked, "a green tree's questions: check-attr, the custody files' attribute column and git's configuration once each (Design F 8.3), then the batch").toEqual([checkAttr, eol, config, batch]);
		R.write(ATTRIBUTES_FILE, (R.read(ATTRIBUTES_FILE) ?? '').split('\n').slice(0, 2).join('\n') + '\n');
		asked.length = 0;
		expect(noThrow('a red tree: clause 8 throws nothing', () => attributeProblems(recording(gitPort(R.root), asked))), "the custody lines taken out: each custody file red by its values and by its empty column, the JPWB root's file named").toEqual([
			...CUSTODY_PATHS.map((p) => ATTR_SAYS.custody(p, gitGives('unspecified', 'unspecified', 'unspecified', 'unspecified', 'unspecified'), [ATTRIBUTES_FILE])),
			...CUSTODY_PATHS.map((p) => ATTR_SAYS.column(p, '', [ATTRIBUTES_FILE]))
		]);
		expect(asked, "a red tree's questions, each once").toEqual([
			checkAttr,
			eol,
			config,
			{ kind: 'out', args: ['rev-parse', '--path-format=absolute', '--git-path', 'info/attributes'], input: '' },
			{ kind: 'bytes', args: ['ls-files', '-z', '--', ...ON_THE_WAY], input: '' },
			batch
		]);
		const U = jpwbRepo('attrquestionsrow');
		U.write(`${CYCLE6}/README.md`, withoutRow(U.read(`${CYCLE6}/README.md`) ?? '', 'triage-main.json'));
		U.commit("the README's row of one custody file taken out", [`${CYCLE6}/README.md`]);
		asked.length = 0;
		expect(noThrow('a red that names no attribute file: clause 8 throws nothing', () => attributeProblems(recording(gitPort(U.root), asked))), "a custody file HEAD's README pins no SHA-256 for").toEqual([
			ATTR_SAYS.unpinned(custody('triage-main.json'))
		]);
		expect(asked, "its questions: check-attr, the column, git's configuration and the batch alone, since its red names no attribute file").toEqual([checkAttr, eol, config, batch]);
	});

	it("§6.8 ATTRIBUTE PLACE — clause 8 follows clause 7's machine-path guard, in Design F's order, always: before any proper version, after 2b's red and the guard's; once a proper version exists, after the guard's; and the CONTROL's early returns leave it unasked: git and the clone (the environment), a sparse checkout that leaves out the page, and a reading git cannot give (READ:), each given alone (Design F §6, F:L611-612, L722-739)", () => {
		const line = `${custody('triage-main.json')} text`;
		const red = ATTR_SAYS.column(custody('triage-main.json'), 'text', [ATTRIBUTES_FILE]);
		const legacy = 'sweep-2026-12-18';
		const R = jpwbRepo('placebefore');
		R.write(`${RECORDS_DIR}/${legacy}/run.json`, `{"where": "${fwd('C', 'Users', 'someone', 'run')}"}\n`);
		R.commit('a sweep-* folder with no sweep.json, its run.json holding a machine path', [RECORDS_DIR]);
		appendAttribute(R, line);
		expect(control(R), "before any proper version: 2b's red, the guard's, then clause 8's").toEqual([noSweepJson(legacy), GUARD_SAYS.red(legacy, 'run.json: where: a machine path', GUARD_SAYS.redact), red]);

		const { R: D, w } = dataCommitted('placeafter');
		D.write(`${RECORDS_DIR}/${w.folder}/README.md`, `${w.files['README.md'] ?? ''}- a note: ${fwd('C', 'x', 'y')}\n`);
		D.commit("the record's README given a machine path", [`${RECORDS_DIR}/${w.folder}`]);
		appendAttribute(D, line);
		expect(control(D), "once a proper version exists: the guard's red, then clause 8's").toEqual([GUARD_SAYS.red(w.folder, 'README.md:2: a machine path', GUARD_SAYS.redact), red]);

		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		const attributeAsked = (): boolean => asked.some((q) => q.args[0] === 'check-attr');
		const E = jpwbRepo('placeenv');
		appendAttribute(E, line);
		const grafts = E.git('rev-parse', '--path-format=absolute', '--git-path', 'info/grafts').trim();
		mkdirSync(dirname(grafts), { recursive: true });
		writeFileSync(grafts, `${E.head()}\n`);
		expect([control(E, recording(gitPort(E.root), asked)), attributeAsked()], 'the environment refused: alone, clause 8 unasked').toEqual([[ENV_GRAFTS], false]);

		const S = jpwbRepo('placesparse');
		appendAttribute(S, line);
		S.commit('a line over a custody file', [ATTRIBUTES_FILE]);
		S.sparse([OPERATIONS_PAGE]);
		asked.length = 0;
		expect([control(S, recording(gitPort(S.root), asked)), attributeAsked()], 'a sparse checkout that leaves out the page: alone, clause 8 unasked').toEqual([[envSparse(OPERATIONS_PAGE)], false]);

		const L = jpwbRepo('placeread');
		const path = `${RECORDS_DIR}/sweep-2026-11-18-abcdef12/sweep.json`;
		L.write(path, '{}\n');
		L.commit('a listed sweep.json', [path]);
		appendAttribute(L, line);
		const blob = L.git('rev-parse', `HEAD:./${path}`).trim();
		const port = gitPort(L.root);
		const losing: GitPort = {
			...port,
			bytes: (args, input) => {
				const out = port.bytes(args, input);
				return args[0] === 'cat-file' ? Buffer.from(out.toString('latin1').replace(`${blob} blob 3\n{}\n\n`, `${blob} missing\n`), 'latin1') : out;
			}
		};
		asked.length = 0;
		expect([control(L, recording(losing, asked)), attributeAsked()], 'a reading git cannot give: READ: alone, clause 8 unasked').toEqual([
			[`READ: git cannot give the blob ${blob}: it answered "${blob} missing"`],
			false
		]);
		expect(control(L), "the same tree read plainly: 2b's red, then clause 8's").toEqual([notProperOrWhole('sweep-2026-11-18-abcdef12', 'its schema is undefined, not jpwb-sonar-sweep/1', NAMED_BY_NONE), red]);
	});

	it("§6.8 ATTRIBUTE FORM — an answer clause 8 reads in any other form is a ReadError naming the command and what is wrong, which the CONTROL gives alone in READ: words, never a crash or a red: check-attr's cut short, not in threes, a value it was not asked, or a value missing; cat-file --batch's with no answer for a name, a header not in its form, or a short read (Design F §6; ENV-1)", () => {
		const R = jpwbRepo('attrform');
		const port = gitPort(R.root);
		const changing = (command: string, change: (out: string) => string): GitPort => ({
			...port,
			bytes: (args, input) => {
				const out = port.bytes(args, input);
				return args[0] === command ? Buffer.from(change(out.toString('latin1')), 'latin1') : out;
			}
		});
		const readOf = (what: string, command: string, change: (out: string) => string): string[] => noThrow(`${what}: the CONTROL throws nothing`, () => control(R, changing(command, change)));
		const checkAttr = `git ${CHECK_ATTR_ARGS.join(' ')}`;
		const notInForm = (detail: string): string[] => [`READ: the answer of ${checkAttr} is not in its form: ${detail}`];
		const last = CUSTODY_PATHS.at(-1) ?? '';
		expect(readOf('cut short', 'check-attr', (out) => out.slice(0, -1)), 'cut short').toEqual(notInForm('it does not end with NUL'));
		expect(readOf('not in threes', 'check-attr', (out) => `${out}more${NUL}`), 'not in threes').toEqual(notInForm('106 fields, not a path, an attribute and a value each'));
		expect(readOf('a value it was not asked', 'check-attr', (out) => out.replace(`${NUL}eol${NUL}`, `${NUL}diff${NUL}`)), 'a value it was not asked').toEqual(
			notInForm(`a value of "diff" for "${BASELINE_FILE}", which it was not asked`)
		);
		expect(readOf('a value missing', 'check-attr', (out) => out.slice(0, out.lastIndexOf(`${last}${NUL}working-tree-encoding${NUL}`))), 'a value missing').toEqual(
			notInForm(`no value for ${last}'s working-tree-encoding`)
		);
		const readme = `HEAD:./${CYCLE6}/README.md`;
		expect(readOf('no answer', 'cat-file', () => ''), 'no answer').toEqual([`READ: git cat-file --batch gave no answer for ${readme}`]);
		expect(readOf('a header not in its form', 'cat-file', (out) => `not a header${out.slice(out.indexOf('\n'))}`), 'a header not in its form').toEqual([`READ: git cannot give ${readme}: it answered "not a header"`]);
		const size = Buffer.byteLength(R.git('show', `${readme}`));
		expect(readOf('a short read', 'cat-file', (out) => out.slice(0, out.indexOf('\n') + 10)), 'a short read').toEqual([`READ: a short read of ${readme}: git gave fewer than its ${size} bytes`]);
		expect(control(R), 'the same tree read plainly: green').toEqual([]);
	});

	it("G-K1 COLUMN AND CONFIG FORM — the two answers Design F 8.3 adds to clause 8, in any other form, are each a ReadError naming the command and what is wrong, which the CONTROL gives alone in READ: words, never a crash or a red: git ls-files --eol's cut short, an entry with no TAB before its path, one with no attr/ field, or a line for a path it was not asked; git config's cut short, or an exit but 0 (a setting found) or 1 (none) (Design F 8.3 §6.8, Appendix K's 1; §6, ENV-1)", () => {
		const R = jpwbRepo('columnform');
		const port = gitPort(R.root);
		const eolAsked = (args: readonly string[]): boolean => args[0] === 'ls-files' && args[1] === '--eol';
		const eolChanged = (change: (out: string) => string): GitPort => ({
			...port,
			bytes: (args, input) => {
				const out = port.bytes(args, input);
				return eolAsked(args) ? Buffer.from(change(out.toString('latin1')), 'latin1') : out;
			}
		});
		// Clause 8's question alone: the CONTROL asks git config the partial-clone question too (§6), before clause 8,
		// and that question keeps its real answer.
		const configAsked = (args: readonly string[]): boolean => args.length === CONFIG_ARGS.length && args.every((arg, i) => arg === CONFIG_ARGS[i]);
		const configAnswer = (answer: (real: GitAnswer) => GitAnswer): GitPort => ({
			...port,
			status: (args, input) => {
				const real = port.status(args, input);
				return configAsked(args) ? answer(real) : real;
			}
		});
		const readOf = (what: string, changed: GitPort): string[] => noThrow(`${what}: the CONTROL throws nothing`, () => control(R, changed));
		const eolForm = (detail: string): string[] => [`READ: the answer of git ${EOL_ARGS.join(' ')} is not in its form: ${detail}`];
		const configForm = (detail: string): string[] => [`READ: the answer of git ${CONFIG_ARGS.join(' ')} is not in its form: ${detail}`];
		expect(readOf('the column cut short', eolChanged((out) => out.slice(0, -1))), 'the column cut short').toEqual(eolForm('it does not end with NUL'));
		expect(readOf('no TAB', eolChanged((out) => out.replace('\t', ' '))), 'an entry with no TAB').toEqual(eolForm('an entry with no TAB before its path'));
		expect(readOf('no attr/', eolChanged((out) => out.replace('attr/', 'attx/'))), 'an entry with no attr/ field').toEqual(eolForm('an entry with no attr/ field'));
		expect(readOf('a path not asked', eolChanged((out) => `${out}i/lf    w/lf    attr/                 \tsrc/x.ts${NUL}`)), 'a line for a path it was not asked').toEqual(
			eolForm('a line for "src/x.ts", which it was not asked')
		);
		const set = `filter.unset.clean\ntr -d '\\r'${NUL}`;
		expect(readOf('the configuration cut short', configAnswer(() => ({ status: 0, out: set.slice(0, -1), err: '' }))), 'the configuration cut short').toEqual(configForm('it does not end with NUL'));
		expect(readOf('an exit but 0 or 1', configAnswer(() => ({ status: 3, out: '', err: 'fatal: bad config line 1\n' }))), 'an exit but 0 or 1').toEqual([
			`READ: git ${CONFIG_ARGS.join(' ')} cannot answer: it exited 3: fatal: bad config line 1`
		]);
		expect(readOf('a setting found', configAnswer(() => ({ status: 0, out: set, err: '' }))), 'the same answer whole: its setting red').toEqual([ATTR_SAYS.filterUnset('filter.unset.clean')]);
		expect(control(R), 'the same tree read plainly: green').toEqual([]);
	});

	it("§6.8 ATTRIBUTE OPERATION — a merge in progress that brings a line over a custody file: clause 8 is red at once with its own way out, 2a silent while the record globs, the baseline and the page hold no change; a merge whose other line also edits the page's prose: 2a names the merge alone first, with its own way out, then clause 8's red with its own (Design F §6.2a, §6.8, F:L619-623, L747, L755-756)", () => {
		const R = jpwbRepo('attrop');
		const base = R.head();
		const red = ATTR_SAYS.column(custody('triage-main.json'), 'text', [ATTRIBUTES_FILE]);
		R.git('checkout', '-q', '-b', 'side');
		appendAttribute(R, `${custody('triage-main.json')} text`);
		R.commit('side: a line over a custody file', [ATTRIBUTES_FILE]);
		R.git('checkout', '-q', 'main');
		R.write('src/b.ts', 'export const b = 1;\n');
		R.commit('main: other work', ['src/b.ts']);
		R.git('merge', '-q', '--no-commit', '--no-ff', 'side');
		expect(control(R), 'the merge in progress, the record globs, the baseline and the page unchanged').toEqual([red]);
		R.git('merge', '--abort');
		expect(control(R), 'the merge aborted: green').toEqual([]);

		R.git('checkout', '-q', '-b', 'prose', base);
		appendAttribute(R, `${custody('triage-main.json')} text`);
		R.write(OPERATIONS_PAGE, (R.read(OPERATIONS_PAGE) ?? '').replace('Prose the page keeps.', 'Prose the page keeps, and more.'));
		R.commit("prose: a line over a custody file, and the page's prose", [ATTRIBUTES_FILE, OPERATIONS_PAGE]);
		R.git('checkout', '-q', 'main');
		R.git('merge', '-q', '--no-commit', '--no-ff', 'prose');
		expect(control(R), "the merge in progress, the page changed: 2a's operation red first, then clause 8's").toEqual([STRAY_SAYS.operation('MERGE_HEAD', 'a merge: commit it'), red]);
	});

	it("G6-A1 CUSTODY OUT OF THE INDEX — a custody file taken out of the index (git rm --cached) while HEAD still holds it: git ls-files --eol gives no line for it, so its attribute column cannot be read, and clause 8 is red at once, naming the file, the command and the way back into the index, with no line over it (asking each question once: HEAD's blobs, which the column asks first, read once and shared with the bytes; no attribute file's, since the red names none) and with a line that would change its bytes at its next add (text eol=lf), whose values clause 8 does not judge for a custody file; put back in the index (git restore --staged), the line is red by its column; the line taken out: green (Design F 8.3 §6.8: each custody file's column exactly -text, a line that would change them red at once, whatever the timing; order (4)'s G6, finding A-1)", () => {
		const path = custody('classify-final.txt');
		const R = jpwbRepo('custodyindex');
		const attributes = R.read(ATTRIBUTES_FILE) ?? '';
		expect(control(R), 'green before').toEqual([]);
		R.git('rm', '-q', '--cached', '--', path);
		expect([R.git('ls-files', '--eol', '--', path), R.tryGit('cat-file', '-e', `HEAD:./${path}`).status], 'the index holds no line for it, and HEAD holds it').toEqual(['', 0]);
		expect(control(R), 'out of the index, no line over it').toEqual([ATTR_SAYS.notHeld(path)]);
		const asked: { readonly kind: string; readonly args: readonly string[]; readonly input: string }[] = [];
		expect(noThrow('out of the index: clause 8 throws nothing', () => attributeProblems(recording(gitPort(R.root), asked))), 'out of the index, clause 8 alone').toEqual([ATTR_SAYS.notHeld(path)]);
		expect(asked, "its questions, each once: check-attr, the column, git's configuration, then HEAD's blobs, which the column asks first and the bytes then share; no attribute file's, since its red names none").toEqual([
			{ kind: 'bytes', args: [...CHECK_ATTR_ARGS], input: '' },
			{ kind: 'bytes', args: [...EOL_ARGS], input: '' },
			{ kind: 'status', args: [...CONFIG_ARGS], input: '' },
			{ kind: 'bytes', args: ['cat-file', '--batch'], input: BATCH_INPUT }
		]);
		appendAttribute(R, `${path} text eol=lf`);
		expect([R.git('check-attr', 'text', 'eol', '--', path), control(R)], 'a line over it that would change its bytes: check-attr gives text set and eol lf; the same red').toEqual([
			`${path}: text: set\n${path}: eol: lf\n`,
			[ATTR_SAYS.notHeld(path)]
		]);
		R.git('restore', '--staged', '--', path);
		expect(control(R), 'its way out followed, put back in the index: the line red by its column').toEqual([ATTR_SAYS.column(path, 'text eol=lf', [ATTRIBUTES_FILE])]);
		R.write(ATTRIBUTES_FILE, attributes);
		expect(control(R), 'the line taken out: green').toEqual([]);
	});

	it("G6-A3 FILTER UNSET EACH — git's configuration setting a filter driver named unset by keys other than clean (filter.unset.smudge, then filter.unset.process), through real git: each setting its own red, named, in git's order, since git runs either for a filter=unset line (Design F 8.3 §6.8: any configured filter.unset.* setting is a red of its own, naming the setting read; order (4)'s G6, finding A-3)", () => {
		const R = jpwbRepo('filterunseteach');
		R.git('config', 'filter.unset.smudge', 'cat');
		R.git('config', 'filter.unset.process', 'cat');
		expect(R.git('config', '--get-regexp', String.raw`^filter\.unset\.`), "the clone's configuration: the two settings, in the order set").toBe('filter.unset.smudge cat\nfilter.unset.process cat\n');
		expect(control(R), "each setting red, in git's order").toEqual([ATTR_SAYS.filterUnset('filter.unset.smudge'), ATTR_SAYS.filterUnset('filter.unset.process')]);
	});

	it("G6-K1 CONFIG EACH SETTING — git's configuration answering clause 8's question with two settings, attr.tree first (set to HEAD, whose .gitattributes the work tree holds unchanged, so no value changes), then filter.unset.clean: the reading keeps each setting, not the first alone, so the driver's setting is red (Design F 8.3 §6.8, Appendix K's 1 and 9: git's configuration read once, each setting it gives; order (4)'s G6, finding K-1)", () => {
		const R = jpwbRepo('configeach');
		R.git('config', 'attr.tree', 'HEAD');
		R.git('config', 'filter.unset.clean', 'cat');
		expect(R.tryGit(...CONFIG_ARGS), "clause 8's question: attr.tree first, then the driver's setting, each entry NUL-ended").toEqual({ status: 0, out: `attr.tree\nHEAD${NUL}filter.unset.clean\ncat${NUL}`, err: '' });
		expect(control(R), "the driver's setting red, and nothing else, since attr.tree reads the same lines").toEqual([ATTR_SAYS.filterUnset('filter.unset.clean')]);
	});

	it.runIf(process.platform === 'win32')(
		"G6-K2 ATTR SOURCE ANY CASE — on Windows, where git reads an environment variable's name in any case (git 2.53.0 read git_attr_source as GIT_ATTR_SOURCE, measured in order (4)'s G6), GIT_ATTR_SOURCE set as git_attr_source to the empty tree in the environment the check runs git in: clause 8 is red, rightly, each red's way out naming GIT_ATTR_SOURCE first, as a source to unset, as G-K9 has it in the variable's own case; the variable restored after (Design F 8.3 §6.8 and §6's ways out, Appendix K's 9; order (4)'s G6, finding K-2)",
		() => {
			const R = jpwbRepo('attrsourcecase');
			expect(control(R), 'green before the variable').toEqual([]);
			const none = gitGives('unspecified', 'unspecified', 'unspecified', 'unspecified', 'unspecified');
			const reds = [
				ATTR_SAYS.own(BASELINE_FILE, none, [ATTRIBUTES_FILE], ['GIT_ATTR_SOURCE']),
				ATTR_SAYS.own(OPERATIONS_PAGE, none, [ATTRIBUTES_FILE], ['GIT_ATTR_SOURCE']),
				...CUSTODY_PATHS.map((p) => ATTR_SAYS.custody(p, none, [ATTRIBUTES_FILE], ['GIT_ATTR_SOURCE'])),
				...CUSTODY_PATHS.map((p) => ATTR_SAYS.column(p, '', [ATTRIBUTES_FILE], ['GIT_ATTR_SOURCE']))
			];
			const was = process.env.GIT_ATTR_SOURCE;
			delete process.env.GIT_ATTR_SOURCE;
			process.env.git_attr_source = EMPTY_TREE;
			try {
				expect(
					Object.keys(process.env).filter((k) => k.toUpperCase() === 'GIT_ATTR_SOURCE'),
					'the name as set, in lowercase'
				).toEqual(['git_attr_source']);
				expect(control(R), 'git_attr_source: GIT_ATTR_SOURCE named first').toEqual(reds);
			} finally {
				delete process.env.git_attr_source;
				if (was !== undefined) process.env.GIT_ATTR_SOURCE = was;
			}
		}
	);
});

// ── The model's scenarios of the attribute (f8scen.py), each seen red under its control first ───────────────────────

describe("The model's scenarios of the attribute: lines elsewhere, a user's file, protective lines, this clone's info/attributes, another package's line, a touched custody file and a wide line, each through real git in the real layout (f8scen.py's TOPIDENT, ATTRWTE, ATTRGLOBAL, ATTRPROTECT, ATTRFILTER, ATTRINFO, ATTRMORE, CRLF6, ATTRWIDE; Design F §6.8, §9)", () => {
	it("W7-10 TOPIDENT — '*.json ident' at the repository's top, committed: green, since the baseline's own line unsets ident, and the custody lines do too (f8scen.py's TOPIDENT; Design F §6.8, F:L726-730)", () => {
		const { R } = started('topident', { 'src/a.ts': LINE_X });
		writeFileSync(join(R.top, '.gitattributes'), '*.json ident\n');
		R.git('add', '--', ':/.gitattributes');
		R.commitIndex("an ident line at the repository's top");
		expect(control(R), "'*.json ident' at the repository's top, over the baseline and three custody files: green").toEqual([]);
	});

	it("B7-3 ATTRWTE — a later line of the JPWB .gitattributes puts a working-tree-encoding on a custody file, committed by its own path: red, that custody file named with git's value, since the pin reads working-tree-encoding on the custody files (f8scen.py's ATTRWTE; Design F §6.8, F:L729-730, L733-736)", () => {
		const { R } = started('attrwte', { 'src/a.ts': LINE_X });
		appendAttribute(R, `${custody('triage-final.json')} working-tree-encoding=UTF-16`);
		R.commit('a later line puts a working-tree-encoding on a custody file', [ATTRIBUTES_FILE]);
		expect(control(R), 'a working-tree-encoding line on a custody file').toEqual([
			ATTR_SAYS.custody(custody('triage-final.json'), gitGives('unset', 'unspecified', 'unset', 'unset', 'UTF-16'), [ATTRIBUTES_FILE])
		]);
	});

	it("W6-7 ATTRGLOBAL — the user's attribute file (git config core.attributesFile) holds '* text=auto': green, since the JPWB lines keep the baseline's and the page's attributes and cycle-6's custody files text unset, and a repository line wins over a user's (f8scen.py's ATTRGLOBAL; Design F §6.8, F:L731-732)", () => {
		const { R } = started('attrglobal', { 'src/a.ts': LINE_X });
		const file = scratchPath('attrglobal-attributes');
		writeFileSync(file, '* text=auto\n');
		R.git('config', 'core.attributesFile', file);
		expect(R.git('check-attr', 'text', '--', 'src/a.ts'), "the user's file reaches a file no JPWB line names").toBe('src/a.ts: text: auto\n');
		expect(control(R), "the user's global attribute file holds * text=auto: green").toEqual([]);
	});

	it("W6-7 ATTRPROTECT -text — another package's line keeps cycle-6's bytes ('<cycle-6>/** -text'), committed by its own path: green, since a line that keeps the custody bytes is never red (f8scen.py's ATTRPROTECT; Design F §6.8, F:L732-733)", () => {
		const { R } = started('attrprotecttext', { 'src/a.ts': LINE_X });
		appendAttribute(R, `${CYCLE6}/** -text`);
		R.commit('another package protects cycle-6 (-text)', [ATTRIBUTES_FILE]);
		expect(control(R), 'a protective -text line for cycle-6').toEqual([]);
	});

	it("W6-7 ATTRPROTECT binary — another package's line marks cycle-6 binary ('<cycle-6>/** binary': -diff -merge -text), committed by its own path: green, since a line that keeps the custody bytes is never red (f8scen.py's ATTRPROTECT; Design F §6.8, F:L732-733)", () => {
		const { R } = started('attrprotectbinary', { 'src/a.ts': LINE_X });
		appendAttribute(R, `${CYCLE6}/** binary`);
		R.commit('another package protects cycle-6 (binary)', [ATTRIBUTES_FILE]);
		expect(control(R), 'a protective binary line for cycle-6').toEqual([]);
	});

	it("HOLD ATTRFILTER — this clone's info/attributes puts a clean filter on cycle-6 (it would strip CR at the next add): red at once, each custody file named with its filter, this clone's info/attributes named first, since the pin reads filter too (version 6 was green until a stripped blob was committed; f8scen.py's ATTRFILTER; Design F §6.8, F:L733-738)", () => {
		const { R } = started('attrfilter', { 'src/a.ts': LINE_X });
		infoAttributes(R, `${core.JPWB_PREFIX}${CYCLE6}/** filter=crstrip\n`);
		expect(control(R), "this clone's info/attributes puts a clean filter on cycle-6").toEqual(
			CUSTODY_PATHS.map((p) => ATTR_SAYS.custody(p, gitGives('unset', 'unspecified', 'crstrip', 'unset', 'unset'), [INFO, ATTRIBUTES_FILE]))
		);
	});

	it("R6-8 ATTRINFO — this clone's info/attributes sets text on cycle-6's .json custody files (a re-add would strip their CR LF): red, each named, this clone's info/attributes first among the files that can hold the line; and so in a linked worktree of the clone, whose info/attributes is the common directory's (f8scen.py's ATTRINFO; Design F §6.8, F:L733-738)", () => {
		const { R } = started('attrinfo', { 'src/a.ts': LINE_X });
		infoAttributes(R, `${core.JPWB_PREFIX}${CYCLE6}/*.json text\n`);
		const reds = CUSTODY_PATHS.filter((p) => p.endsWith('.json')).map((p) => ATTR_SAYS.column(p, 'text', [INFO, ATTRIBUTES_FILE]));
		expect(control(R), "this clone's info/attributes sets text on cycle-6's .json custody files: each red by its column (Design F 8.3)").toEqual(reds);
		const worktree = scratchPath('attrinfowt');
		R.git('worktree', 'add', '-q', '--detach', worktree, R.head());
		const linked = join(worktree, ...core.JPWB_PREFIX.split('/').filter((s) => s !== ''));
		expect(control(R, gitPort(linked)), "a linked worktree of the clone: the common directory's info/attributes").toEqual(reds);
	});

	it("W5-10 ATTRMORE — another package's attribute line ('*.sh text eol=lf') in the JPWB .gitattributes, committed by its own path: green, since the pin is the attribute's behaviour (git check-attr), not the file's text (f8scen.py's ATTRMORE; Design F §6.8, F:L726, L910-911)", () => {
		const { R } = started('attrmore', { 'src/a.ts': LINE_X });
		appendAttribute(R, '*.sh text eol=lf');
		R.commit("another package's attribute line", [ATTRIBUTES_FILE]);
		expect(control(R), 'a third attribute line elsewhere').toEqual([]);
	});

	it("CRLF6 — cycle-6's CR LF custody files touched, their bytes unchanged, at the code commit and again after a fix: git lists nothing and the check is green, and the sweep runs, its output committed green, since the attribute's text lines reach the baseline and the page alone, and the custody lines keep the five files' bytes (f8scen.py's CRLF6; Design F §9, F:L902-908)", () => {
		const R = jpwbRepo('crlf6');
		touchCustody(R);
		expect([R.git('status', '--porcelain', '--untracked-files=all'), control(R)], "the code commit's tree, each custody file touched: git lists nothing, and the check is green").toEqual(['', []]);
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		firstCommitted(R);
		expect(control(R), 'the data commit').toEqual([]);
		R.write('src/a.ts', 'const x = 1;\n');
		R.commit('fix', ['src/a.ts']);
		touchCustody(R);
		expect([R.git('status', '--porcelain', '--untracked-files=all'), control(R)], 'after the fix, each custody file touched again: git lists nothing, and the check is green').toEqual(['', []]);
		writeCommitted(R, WRITE_AT);
		expect(
			CUSTODY_PATHS.filter((p) => R.git('rev-parse', `HEAD:./${p}`).trim() !== R.git('rev-parse', `HEAD~1:./${p}`).trim()),
			"the sweep's commit changes no custody blob"
		).toEqual([]);
	});

	it("B5-9 ATTRWIDE — a third line over the records folder ('<records>/** text eol=lf'), committed by its own path: red at once, whatever the timing, each custody file named, git check-attr giving it text set and eol lf; and once git reads the touched files again (git add -A), HEAD's custody blobs are LF, each red for its bytes too (B5-9's hold: version 5's model added the attribute with git add -A, which re-hashed the files and hid the fault; f8scen.py's ATTRWIDE; Design F §6.8, F:L733-739)", () => {
		const R = jpwbRepo('attrwide');
		expect(control(R), "the code commit's tree: the custody lines reach the five files alone, green").toEqual([]);
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		firstCommitted(R);
		appendAttribute(R, `${RECORDS_DIR}/** text eol=lf`);
		R.commit('a third line over the records folder', [ATTRIBUTES_FILE]);
		const wide = CUSTODY_PATHS.map((p) => ATTR_SAYS.column(p, 'text eol=lf', [ATTRIBUTES_FILE]));
		expect(control(R), "an attribute line that reaches cycle-6's custody files, added by its own path: each red by its column (Design F 8.3)").toEqual(wide);
		touchCustody(R);
		R.git('add', '-A', '--', ':/');
		R.commitIndex('every touched file added again under the wide line');
		expect(control(R), 'added again with git add -A: the bytes red too').toEqual([
			...wide,
			...CUSTODY.map((c) => ATTR_SAYS.changed(custody(c.name), sha256(lfOf(c.name)), pinOf(c.name), [ATTRIBUTES_FILE]))
		]);
	});

	it("F-R6-1 ATTRUNSETVALUE — a later line of the JPWB file gives cycle-6's .json custody files text the value 'unset' and eol lf ('<cycle-6>/*.json text=unset eol=lf'), committed by its own path: git reads that value as text unspecified, so the eol stores them LF at the next add, though check-attr prints 'unset', the word it gives -text; red at once, before any add, each .json custody file named by git ls-files --eol's attribute column, 'text eol=lf' where it must be -text (Design F 8.3 §6.8, Appendix K's 1)", () => {
		const line = `${CYCLE6}/*.json text=unset eol=lf`;
		const json = CUSTODY_PATHS.filter((p) => p.endsWith('.json'));
		const eolOf = (G: JpwbRepo, p: string): string => (G.git('ls-files', '--eol', '--', p).split('\t')[0] ?? '').trim().split(/\s+/).join(' ');
		const S = jpwbRepo('attrunsetgit');
		appendAttribute(S, line);
		S.commit('a line giving text the value unset, and eol lf', [ATTRIBUTES_FILE]);
		touchCustody(S);
		S.git('add', '--', ...json);
		expect(
			json.map((p) => [S.git('check-attr', 'text', 'eol', '--', p), eolOf(S, p)]),
			"git under the line: check-attr's text unset, the word it gives -text; and a re-add stores the bytes LF"
		).toEqual(json.map((p) => [`${p}: text: unset\n${p}: eol: lf\n`, 'i/lf w/crlf attr/text eol=lf']));
		const R = jpwbRepo('attrunsetvalue');
		appendAttribute(R, line);
		R.commit('a line giving text the value unset, and eol lf', [ATTRIBUTES_FILE]);
		expect(control(R), 'each .json custody file a re-add would store LF, red at once by its column alone').toEqual(json.map((p) => ATTR_SAYS.column(p, 'text eol=lf', [ATTRIBUTES_FILE])));
	});

	it("F-R6-1 ATTRUNSETFILTER — this clone's config defines a filter driver named 'unset' (filter.unset.clean strips CR) and a later line of the JPWB file gives cycle-6's custody files filter=unset, committed by its own path: git runs that driver at the next add, though check-attr prints 'unset', the word it gives -filter; red at once, before any add, by the one red git's configuration gives, naming the setting, the setting alone red before the line too, and the custody files' values and columns as the custody lines set them (Design F 8.3 §6.8, Appendix K's 1)", () => {
		const line = `${CYCLE6}/** filter=unset`;
		const indexEol = (G: JpwbRepo, p: string): string => (G.git('ls-files', '--eol', '--', p).split('\t')[0] ?? '').trim().split(/\s+/)[0] ?? '';
		const S = jpwbRepo('attrunsetfiltergit');
		S.git('config', 'filter.unset.clean', "tr -d '\\r'");
		appendAttribute(S, line);
		S.commit('a line giving filter the value unset', [ATTRIBUTES_FILE]);
		touchCustody(S);
		S.git('add', '--', ...CUSTODY_PATHS);
		expect(
			CUSTODY_PATHS.map((p) => [S.git('check-attr', 'filter', '--', p), indexEol(S, p)]),
			"git under the line: check-attr's filter unset, the word it gives -filter; and a re-add runs the driver, storing the bytes LF"
		).toEqual(CUSTODY_PATHS.map((p) => [`${p}: filter: unset\n`, 'i/lf']));
		const R = jpwbRepo('attrunsetfilter');
		R.git('config', 'filter.unset.clean', "tr -d '\\r'");
		expect(control(R), 'the setting alone, before any line names the driver: its own red').toEqual([ATTR_SAYS.filterUnset('filter.unset.clean')]);
		appendAttribute(R, line);
		R.commit('a line giving filter the value unset', [ATTRIBUTES_FILE]);
		expect(control(R), 'the line committed: the same one red, since check-attr gives each custody file filter unset and its column stays -text').toEqual([ATTR_SAYS.filterUnset('filter.unset.clean')]);
	});
});

// ── GO-6, a scenario no control catches (the build plan's Q5), and clause 8 on the real tree ────────────────────────

describe("GO-6, carried as a test (the build plan's Q5: one of the model's scenarios no control catches), and clause 8 on the real tree, its .gitattributes as the worktree holds it and once committed (Design F §6.8, §9; F's table, 'CR LF checkouts')", () => {
	it("GO-6 with eol=lf — a core.autocrlf=true checkout of the data commit: the baseline and the page as checked out are LF, the custody files keep their CR LF bytes, another file is checked out CR LF, and the check is green (f8scen.py's GO6; Design F §9, F:L902-908)", () => {
		const { R } = started('go6', { 'src/a.ts': LINE_X });
		const C = new JpwbRepo('go6', { at: R.top, autocrlf: 'true' }).clone('go6crlf', '--config', 'core.autocrlf=true');
		expect(C.git('config', '--get', 'core.autocrlf'), "the clone's own configuration").toBe('true\n');
		const bytesOf = (p: string): Buffer => readFileSync(join(C.root, p));
		expect(
			[bytesOf(BASELINE_FILE).includes(13), bytesOf(OPERATIONS_PAGE).includes(13), bytesOf('src/a.ts').toString('latin1'), ...CUSTODY.map((c) => bytesOf(custody(c.name)).toString('latin1') === c.text)],
			'as checked out: the baseline and the page LF, src/a.ts CR LF, each custody file its CR LF bytes'
		).toEqual([false, false, LINE_X.replace('\n', '\r\n'), ...CUSTODY.map(() => true)]);
		expect(control(C), 'a core.autocrlf=true checkout is green').toEqual([]);
	});

	it("GO-6 without the attribute — a tree whose code commit holds no JPWB .gitattributes, its code committed: red at clause 8 alone, the baseline, the page and each custody file named with git's values, no attribute file from the JPWB root down holding a line for any (f8scen.py's GO6; Design F §6.8, F:L726-739)", () => {
		const R = jpwbRepo('go6none', { attrs: false });
		R.write('src/a.ts', LINE_X);
		R.commit('code', ['src/a.ts']);
		const none = gitGives('unspecified', 'unspecified', 'unspecified', 'unspecified', 'unspecified');
		expect(control(R), 'no attribute file: each custody file red by its values and by its empty column (Design F 8.3)').toEqual([
			ATTR_SAYS.own(BASELINE_FILE, none, []),
			ATTR_SAYS.own(OPERATIONS_PAGE, none, []),
			...CUSTODY_PATHS.map((p) => ATTR_SAYS.custody(p, none, [])),
			...CUSTODY_PATHS.map((p) => ATTR_SAYS.column(p, '', []))
		]);
	});

	it("§6.8 REAL TREE — clause 8 on the real tree as it stands is green: git check-attr reads the work tree's .gitattributes, and HEAD's custody blobs are the bytes the README pins; and a fixture in the real layout whose code commit holds the same file committed reads every value of the seven files as the real tree does, so the code commit (Step 17) changes nothing clause 8 reads (Design F §6.8, §9)", () => {
		expect(noThrow('the real tree: clause 8 throws nothing', () => attributeProblems(answeringOnce(gitPort(ROOT)))), 'the real tree').toEqual([]);
		const answer = (root: string): string => gitBytes(root, CHECK_ATTR_ARGS).toString('utf8');
		const R = jpwbRepo('realtree');
		expect(R.git('log', '-1', '--format=%s', '--', ATTRIBUTES_FILE), "the fixture's .gitattributes, committed by its code commit").toBe(`${CODE_COMMIT}\n`);
		expect(givenBy(answer(R.root)), "what git gives each of the seven files, the file committed: F's values (F:L727-730)").toEqual({
			[BASELINE_FILE]: OWN_GIVES,
			[OPERATIONS_PAGE]: OWN_GIVES,
			...Object.fromEntries(CUSTODY_PATHS.map((p) => [p, CUSTODY_GIVES]))
		});
		expect(answer(R.root), "git check-attr's answer, the file committed, is the real tree's").toBe(answer(ROOT));
		expect(noThrow('the fixture: clause 8 throws nothing', () => attributeProblems(gitPort(R.root))), 'the fixture').toEqual([]);
	});
});

// ── The fixtures under a user's attribute file and the system's (V13B-1) ─────────────────────────────────────────────

describe("The fixtures under a user's attribute file and the system's: neither reaches a fixture, so that each holds the bytes it writes and the CONTROL in it reads its own lines alone (V13B-1; the build plan's §3 and §7 B3; Design F §6.8, F:L731-732, L905-908)", () => {
	// Measured before this test (V13B-1): under a user's '* text=auto', each fixture's first commit stored cycle-6's
	// custody files LF, and every fixture's CONTROL was red at clause 8's bytes, or --first refused the custody files as
	// uncommitted (20 of 20 of this file's tests red, and 23 of 23 of the --fit area file's).
	it("§6.8 FIXTURE ATTRIBUTES — no user's attribute file reaches a fixture, in its own git calls or the tooling's, and no system attribute file its own calls: under a user's default attribute file (git/attributes under XDG_CONFIG_HOME) holding '* text=auto', a fixture made fresh holds cycle-6's CR LF bytes as its first commit wrote them; git check-attr --all gives a file no JPWB line names nothing in the fixture's own calls, and in the tooling's what it gives without that file, in the fixture and in a clone of it; and the CONTROL is green. Git for Windows's own system attribute file sets diff on *.pdf, which the tooling's calls read and the fixture's own do not (Design F §6.8, F:L731-732; the build plan's §3, §7 B3)", () => {
		const home = scratchPath('userattrs');
		mkdirSync(join(home, 'git'), { recursive: true });
		writeFileSync(join(home, 'git', 'attributes'), '* text=auto\n');
		const all = ['check-attr', '--all', '--', 'src/a.ts', 'a.pdf'];
		const without = gitOut(jpwbRepo('fixtureattrsplain').root, all);
		const envs = [FIXTURE_ENV, process.env];
		const was = envs.map((env) => env.XDG_CONFIG_HOME);
		for (const env of envs) env.XDG_CONFIG_HOME = home;
		try {
			const R = new JpwbRepo('fixtureattrs');
			const C = R.clone('fixtureattrsc');
			expect(
				CUSTODY.map((c) => R.bytes('cat-file', 'blob', `HEAD:./${custody(c.name)}`).toString('latin1') === c.text),
				"HEAD's custody blobs: the CR LF bytes the first commit wrote"
			).toEqual(CUSTODY.map(() => true));
			expect([R.git(...all), C.git(...all)], "the fixture's own git, in the fixture and in its clone: no attribute for a file no JPWB line names").toEqual(['', '']);
			expect([gitOut(R.root, all), gitOut(C.root, all)], "the tooling's, in each: what it gives without the user's file").toEqual([without, without]);
			expect(control(R), 'the CONTROL: green').toEqual([]);
		} finally {
			for (const [i, env] of envs.entries()) {
				const v = was[i];
				if (v === undefined) delete env.XDG_CONFIG_HOME;
				else env.XDG_CONFIG_HOME = v;
			}
		}
	});
});
