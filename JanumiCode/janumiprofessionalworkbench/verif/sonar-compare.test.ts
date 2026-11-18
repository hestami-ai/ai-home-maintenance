/**
 * `sonar:compare` (JAN-SONARCM D-1, J2, J3; roadmap S1): two runs of the Sonar runner are compared only when each
 * records its engine, rule set and census, and both ran the same engine and rule set. Each refusal is a fixture that
 * fails alone, with its own message. The comparison matches findings per file as a multiset of (rule, message), and a
 * file either run did not analyse is listed as not compared, never as clean (J4).
 *
 * S4 closed five gaps S1 left, each with its red below: a run that never finished, an engine version missing beside
 * SonarJS's, a record that cannot be read, a file the second run listed and never reached, and a comparison of nothing;
 * and a run recorded before S4, whose "ok" did not prove a file analysed, is refused. A different Node is reported.
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { comparabilityProblems, compareRuns, loadRun, main, render, type FileResult, type RunRecord } from '../scripts/sonar/compare.js';

const scratch = mkdtempSync(join(tmpdir(), 'jpwb-sonar-compare-'));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const ENGINE = { extension: '6.3.0', languageServer: '6.3.0.79979', sonarjs: '14.4.0.46458', jre: '21.0.12.1' };
const RECORD: RunRecord = {
	schema: 'jpwb-sonar-run/2',
	status: 'complete',
	node: { version: '24.22.3' },
	engine: ENGINE,
	ruleSet: { sha256: 'rules' },
	census: { sha256: 'census' }
};

let n = 0;
function runFolder(record: RunRecord, results: Record<string, FileResult>): string {
	const dir = join(scratch, `run-${++n}`);
	mkdirSync(dir);
	writeFileSync(join(dir, 'run.json'), JSON.stringify(record));
	writeFileSync(join(dir, 'results.json'), JSON.stringify(results));
	return dir;
}

const f = (rule: string, message: string, line = 1) => ({ rule, message, line });
const BEFORE = {
	'a.ts': { status: 'ok', findings: [f('typescript:S3776', 'from 21 to the 15 allowed', 3), f('typescript:S1', 'one', 9)] },
	'b.ts': { status: 'ok', findings: [] },
	'c.ts': { status: 'ok', findings: [f('typescript:S2', 'two')] }
};
const AFTER = {
	'a.ts': { status: 'ok', findings: [f('typescript:S3776', 'from 17 to the 15 allowed', 4), f('typescript:S1', 'one', 12)] },
	'b.ts': { status: 'ok', findings: [f('typescript:S107', 'too many', 7)] },
	'c.ts': { status: 'timeout', findings: [] }
};

describe('two comparable runs', () => {
	it('matches findings by rule and message, not by line, and lists a lower complexity as cleared and introduced', () => {
		const c = compareRuns(loadRun(runFolder(RECORD, BEFORE)), loadRun(runFolder(RECORD, AFTER)));
		expect(c.files).toEqual([
			{
				file: 'a.ts',
				before: 2,
				after: 2,
				cleared: [{ rule: 'S3776', message: 'from 21 to the 15 allowed', count: 1 }],
				introduced: [{ rule: 'S3776', message: 'from 17 to the 15 allowed', count: 1, lines: [4] }]
			},
			{ file: 'b.ts', before: 0, after: 1, cleared: [], introduced: [{ rule: 'S107', message: 'too many', count: 1, lines: [7] }] }
		]);
		expect([c.cleared, c.introduced]).toEqual([1, 2]);
	});

	it('lists a file a run did not analyse as not compared, never as clean (J4)', () => {
		const c = compareRuns(loadRun(runFolder(RECORD, BEFORE)), loadRun(runFolder(RECORD, AFTER)));
		expect(c.notCompared).toEqual([{ file: 'c.ts', why: 'the after run did not analyse it (timeout)' }]);
	});

	it('compares runs whose censuses differ, and says so', () => {
		const c = compareRuns(loadRun(runFolder(RECORD, BEFORE)), loadRun(runFolder({ ...RECORD, census: { sha256: 'grown' } }, AFTER)));
		expect(c.censusChanged).toBe(true);
	});

	it('S4 — compares a finished run with files not analysed, each named with the server\'s reason, never as clean (J4)', () => {
		const after = { ...AFTER, 'c.ts': { status: 'not analysed', reason: 'the server indexed no file ("0 files indexed")', findings: [] } };
		const c = compareRuns(loadRun(runFolder(RECORD, BEFORE)), loadRun(runFolder({ ...RECORD, status: 'incomplete' }, after)));
		expect(c.notCompared).toEqual([{ file: 'c.ts', why: 'the after run did not analyse it (not analysed: the server indexed no file ("0 files indexed"))' }]);
		expect(c.compared).toBe(2);
	});

	it('PREDICTED RED (S4) — a file the after run listed and never reached is named, not left out', () => {
		const reached: Record<string, FileResult> = Object.fromEntries(Object.entries(AFTER).filter(([file]) => file !== 'c.ts'));
		const record: RunRecord = { ...RECORD, status: 'incomplete', files: { notAnalysed: [{ file: 'c.ts', status: 'not reached' }] } };
		const c = compareRuns(loadRun(runFolder(RECORD, BEFORE)), loadRun(runFolder(record, reached)));
		expect(c.notCompared).toEqual([{ file: 'c.ts', why: 'the after run did not reach it (not reached)' }]);
	});

	it('S4 — reports a different Node, and compares the runs', () => {
		const c = compareRuns(loadRun(runFolder(RECORD, BEFORE)), loadRun(runFolder({ ...RECORD, node: { version: '24.23.0' } }, AFTER)));
		expect(c.nodeChanged).toEqual({ before: '24.22.3', after: '24.23.0' });
		expect(render(c)).toContain('(the two runs ran on different Node versions, 24.22.3 before and 24.23.0 after: reported, not refused)');
	});
});

describe('runs that cannot be compared (J2, J3; V-15)', () => {
	const ok = () => loadRun(runFolder(RECORD, BEFORE));

	it('PREDICTED RED: two runs under different engines', () => {
		const other = loadRun(runFolder({ ...RECORD, engine: { ...ENGINE, sonarjs: '14.5.0.1' } }, AFTER));
		expect(comparabilityProblems(ok(), other)).toEqual(['the runs used different engines: sonarjs 14.4.0.46458 before, 14.5.0.1 after (J3)']);
	});

	it('PREDICTED RED: a run without its engine version', () => {
		const dir = runFolder({ ...RECORD, engine: { ...ENGINE, sonarjs: undefined } }, AFTER);
		expect(comparabilityProblems(ok(), loadRun(dir))).toEqual([`${dir}: no engine version recorded`]);
	});

	it("PREDICTED RED: a run without its rule set's hash", () => {
		const dir = runFolder({ ...RECORD, ruleSet: {} }, AFTER);
		expect(comparabilityProblems(ok(), loadRun(dir))).toEqual([`${dir}: no rule-set hash recorded`]);
	});

	it("PREDICTED RED: a run without its census's hash", () => {
		const dir = runFolder({ ...RECORD, census: {} }, AFTER);
		expect(comparabilityProblems(ok(), loadRun(dir))).toEqual([`${dir}: no census hash recorded`]);
	});

	it('PREDICTED RED (S4) — a run that never finished (a crash leaves its record "running")', () => {
		const dir = runFolder({ ...RECORD, status: 'running' }, AFTER);
		expect(comparabilityProblems(ok(), loadRun(dir))).toEqual([`${dir}: the run never finished (its record says "running"): its results are partial`]);
	});

	it('PREDICTED RED (S4) — a run without its language server\'s version, though SonarJS\'s is there', () => {
		const dir = runFolder({ ...RECORD, engine: { ...ENGINE, languageServer: undefined } }, AFTER);
		expect(comparabilityProblems(ok(), loadRun(dir))).toEqual([`${dir}: no languageServer version recorded`]);
	});

	it('PREDICTED RED (S4) — a run recorded before S4, whose "ok" did not prove a file analysed', () => {
		const dir = runFolder({ ...RECORD, schema: 'jpwb-sonar-run/1' }, AFTER);
		expect(comparabilityProblems(ok(), loadRun(dir))).toEqual([
			`${dir}: its record is "jpwb-sonar-run/1", not jpwb-sonar-run/2: a run before S4 took a dropped file for analysed`
		]);
	});

	it('refuses a refused run, and two runs under different rule sets', () => {
		const refused = runFolder({ ...RECORD, status: 'refused', refusal: 'the server applied other rule settings' }, {});
		expect(comparabilityProblems(ok(), loadRun(refused))).toEqual([`${refused}: the runner refused this run (the server applied other rule settings)`]);
		const control = loadRun(runFolder({ ...RECORD, ruleSet: { sha256: 'control' } }, AFTER));
		expect(comparabilityProblems(ok(), control)).toEqual(['the runs used different rule sets: a finding a dropped rule no longer reports is not cleared']);
	});
});

describe('the command', () => {
	const capture = () => {
		const out: string[] = [];
		const err: string[] = [];
		return { out, err, o: (s: string) => out.push(s), e: (s: string) => err.push(s) };
	};

	it('exits 0 with the comparison, 1 with --fail-on-introduced when something was introduced, 2 when refused', () => {
		const before = runFolder(RECORD, BEFORE);
		const after = runFolder(RECORD, AFTER);
		const a = capture();
		expect(main([before, after], a.o, a.e)).toBe(0);
		expect(a.out.join('')).toContain('TOTAL cleared 1 | introduced 2 | not compared 1');
		expect(main([before, after, '--fail-on-introduced'], capture().o, capture().e)).toBe(1);
		const b = capture();
		expect(main([before, runFolder({ ...RECORD, engine: { ...ENGINE, extension: '6.4.0' } }, AFTER)], b.o, b.e)).toBe(2);
		expect(b.err.join('')).toContain('sonar:compare refused: the runs used different engines: extension 6.3.0 before, 6.4.0 after (J3)');
	});

	it('PREDICTED RED (S4) — a record that cannot be read exits 2 with its reason, not a throw', () => {
		const a = capture();
		expect(main([runFolder(RECORD, BEFORE), join(scratch, 'no-such-run')], a.o, a.e)).toBe(2);
		expect(a.err.join('')).toContain("sonar:compare refused: a run's record cannot be read (");
	});

	it('PREDICTED RED (S4) — a comparison of no file at all exits 3: it is no result (J4)', () => {
		const list = join(scratch, 'none.txt');
		writeFileSync(list, 'c.ts\n');
		const a = capture();
		expect(main([runFolder(RECORD, BEFORE), runFolder(RECORD, AFTER), '--files', list], a.o, a.e)).toBe(3);
		expect(a.err.join('')).toBe('sonar:compare: no file was compared, so there is no result (J4)\n');
	});

	it('limits the comparison to the files named', () => {
		const list = join(scratch, 'files.txt');
		writeFileSync(list, 'b.ts\n');
		const a = capture();
		expect(main([runFolder(RECORD, BEFORE), runFolder(RECORD, AFTER), '--files', list], a.o, a.e)).toBe(0);
		expect(a.out.join('')).toContain('TOTAL cleared 0 | introduced 1 | not compared 0');
	});
});
