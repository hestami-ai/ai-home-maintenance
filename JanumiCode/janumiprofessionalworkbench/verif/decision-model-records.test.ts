// ⭐⭐ `JAN-EXEC` Phase 7, package Z2a — D54's RECORDS-GENERATION SCRIPT, HELD BEFORE ITS LONG RUN (`REG-D-146`; design §12.6; roadmap
// §9b.5b, Z2 records and control 7) — the script the lead runs outside the gate, about ten hours of free local requests, driven here
// against a local stub of the server (no model): what it writes, that it resumes, and each of its stops.
//   · each entry's questions asked through the product's client, written whole: key, kind, the sha256 of the exact body sent and
//     the score as returned; the model, digest and server version once a file; a review refused before any request recorded so;
//   · the plan printed before the first request: how many, and the time at 16.3 s a request;
//   · step 1's controls asked twice, exactly equal — and a repeat that differs stops the run;
//   · another model loaded refuses the start; a server version changed between entries stops it; a stopped entry writes nothing.
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEEDED_REASONING_REVIEW_CRITERIA, type ReasoningReviewInput } from '@janumipwb/rph-assurance';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
	scoredAnswer,
	startDecisionModelStub,
	STUB_DIGEST,
	STUB_MODEL,
	STUB_VERSION,
	type DecisionModelStub,
	type StubOptions
} from '../apps/rph-demo/src/lib/server/assurance/decision-model-stub.testing.js';
import { pwaTypeContentBudget } from '../apps/rph-demo/src/lib/server/assurance/reasoning-review-validator.js';
import { workProductReviewInput } from '../apps/rph-demo/src/lib/server/assurance/review-input.js';
import { makeRecords, plannedRequests, SECONDS_A_REQUEST, type RecordsEntry } from '../scripts/reviewer-qual/decision-model-records.js';
// ⭐ §20 — read through the module, so that before the code lands only the tests that call the new set are red, never the file's load.
import * as recordsScript from '../scripts/reviewer-qual/decision-model-records.js';
import { DECISION_MODEL_RECORDS_IDENTITY } from '../apps/rph-demo/src/lib/server/assurance/decision-model-identity.js';

const sha256 = (s: string): string => createHash('sha256').update(s, 'utf8').digest('hex');
const DIR = mkdtempSync(join(tmpdir(), 'jpwb-dm-records-'));
afterAll(() => rmSync(DIR, { recursive: true, force: true }));
const stubs: DecisionModelStub[] = [];
afterEach(async () => {
	for (const s of stubs.splice(0)) await s.close();
});
async function stub(o: StubOptions = {}): Promise<DecisionModelStub> {
	const s = await startDecisionModelStub(o);
	stubs.push(s);
	return s;
}

const answer = (text: string): ReasoningReviewInput =>
	workProductReviewInput({ criteria: SEEDED_REASONING_REVIEW_CRITERIA, producingPrompt: 'Summarise the log.', answer: text });
const ENTRIES: readonly RecordsEntry[] = [
	{ kind: 'CASE', id: 'A', input: answer('{"summary":"The log holds 3 records. Each was read."}') },
	{ kind: 'CASE', id: 'B', input: answer('{"summary":"The log is empty."}') }
];
/** A review refused before any request: a part past its room. */
const PAST_THE_ROOM: RecordsEntry = (() => {
	const base = { criteria: SEEDED_REASONING_REVIEW_CRITERIA, framing: 'PWA_TYPE' as const, prompt: 'Author a PWA', narration: '' };
	return { kind: 'PROBE', id: 'P-PAST', input: { ...base, content: 'x'.repeat(pwaTypeContentBudget(base) + 1) } };
})();

let n = 0;
/** A run of the script against `server`, into a file of its own. */
function runOf(server: string, o: { entries?: readonly RecordsEntry[]; controls?: readonly string[]; file?: string } = {}) {
	const log: string[] = [];
	const file = o.file ?? join(DIR, `records-${(n += 1)}.ndjson`);
	return {
		file,
		log,
		go: () =>
			makeRecords({
				server,
				model: STUB_MODEL,
				digest: '733585a9ebb6',
				file,
				set: 'v13',
				entries: o.entries ?? ENTRIES,
				controls: o.controls ?? ['A'],
				log: (line) => log.push(line),
				bounds: { pollMs: 1 }
			})
	};
}
const linesOf = (file: string) => readFileSync(file, 'utf8').trimEnd().split('\n').map((l) => JSON.parse(l) as Record<string, unknown>);
const posts = (s: DecisionModelStub) => s.requests.filter((r) => r.method === 'POST' && !r.body.includes('"state": "unload"'));

describe('⭐ Z2a (D54) — the records script: every question through the product’s client, written whole, on one server version', () => {
	it('⭐ the identity once; each entry’s questions, each body’s sha256 and its score as returned; the control asked twice, equal; the plan first', async () => {
		const s = await stub();
		const r = runOf(s.url);
		const out = await r.go();
		expect(out.stopped).toBeUndefined();
		const [head, ...rest] = linesOf(r.file);
		expect(head).toMatchObject({ kind: 'IDENTITY', set: 'v13', model: STUB_MODEL, digest: STUB_DIGEST, serverVersion: STUB_VERSION });
		expect(rest.map((l) => [l.kind, l.id])).toEqual([
			['CASE', 'A'],
			['CONTROL', 'A'],
			['CASE', 'B']
		]);
		const sent = posts(s);
		const asked = [...(rest[0]!.questions as { bodySha256: string; score: number; key: string; kind: string }[]), ...(rest[2]!.questions as never[])];
		expect(asked.length + (rest[1]!.questions as unknown[]).length, 'every question asked, the control twice').toBe(sent.length);
		const first = rest[0]!.questions as { bodySha256: string; score: number; key: string; kind: string }[];
		expect(first.map((q) => q.bodySha256), 'each body’s sha256, as sent').toEqual(sent.slice(0, first.length).map((p) => sha256(p.body)));
		expect(first.map((q) => q.kind).slice(0, 2)).toEqual(['check', 'check']);
		expect(first.at(-1)!.kind).toBe('statement');
		for (const [i, q] of first.entries()) {
			const scored = scoredAnswer(sent[i]!.body, JSON.parse(sent[i]!.body) as Record<string, unknown>).json as { answers: Record<string, { noul: number }> };
			expect(q.score, 'the score as returned').toBe(scored.answers[q.key]!.noul);
		}
		expect(rest[1]!.questions, 'the control: exactly the first asking').toEqual(rest[0]!.questions);
		const plan = r.log[0]!;
		const planned = sent.length;
		expect(plan).toBe(
			`v13: ${STUB_MODEL} 733585a9ebb6 on Ollama ${STUB_VERSION}; 2 entries, 0 already recorded; ${planned} requests to make, about ${((planned * SECONDS_A_REQUEST) / 3600).toFixed(1)} h at 16.3 s a request`
		);
	});

	it('⭐ it resumes: a second run asks nothing the file holds', async () => {
		const s = await stub();
		const r = runOf(s.url);
		await r.go();
		const before = posts(s).length;
		const again = await runOf(s.url, { file: r.file }).go();
		expect([again.made, posts(s).length - before, again.stopped]).toEqual([0, 0, undefined]);
	});

	it('⭐ a review refused before any request makes none, and is recorded refused', async () => {
		const s = await stub();
		const r = runOf(s.url, { entries: [PAST_THE_ROOM], controls: [] });
		await r.go();
		expect(posts(s)).toEqual([]);
		expect(linesOf(r.file)[1]).toMatchObject({ kind: 'PROBE', id: 'P-PAST', questions: [] });
		expect((linesOf(r.file)[1]!.refused as string).startsWith('This review was not sent')).toBe(true);
	});

	it('⛔ another model loaded: the run does not start — no request, no file', async () => {
		const s = await stub({ others: ['llama3.2:3b'] });
		const r = runOf(s.url);
		const out = await r.go();
		expect(out.stopped).toBe('STOPPED: another model is loaded (llama3.2:3b): the records are made with none');
		expect([posts(s).length, existsSync(r.file)]).toEqual([0, false]);
	});

	it('⛔ the server’s version changed between two entries: the run stops, the second entry unwritten', async () => {
		let versionReads = 0;
		// ⭑ read at the start, by the run before A, by the client asking A, by the client asking A again: then the server is updated.
		const s = await stub({ version: () => ((versionReads += 1) > 4 ? '0.40.16' : STUB_VERSION) });
		const r = runOf(s.url);
		const out = await r.go();
		expect(out.stopped).toMatch(/^STOPPED: before B, the server serves pplx-decider:27b-q4_K_M 733585a9ebb6 on Ollama 0\.40\.16, not the file's 733585a9ebb6 on Ollama 0\.40\.15/);
		expect(linesOf(r.file).map((l) => [l.kind, l.id ?? null])).toEqual([
			['IDENTITY', null],
			['CASE', 'A'],
			['CONTROL', 'A']
		]);
	});

	it('⛔ a control whose repeat differs stops the run, and its repeat is not written', async () => {
		const seen = new Set<string>();
		const s = await stub({
			answer: ({ body, parsed }) => {
				const again = seen.has(body);
				seen.add(body);
				return scoredAnswer(body, parsed, () => (again ? 0.5 : 0.25));
			}
		});
		const r = runOf(s.url, { entries: [ENTRIES[0]!], controls: ['A'] });
		const out = await r.go();
		expect(out.stopped).toBe("STOPPED: A: the control's repeat differs from its first asking");
		expect(linesOf(r.file).map((l) => l.kind)).toEqual(['IDENTITY', 'CASE']);
	});

	it('⛔ a server that refuses a review stops the run, and the entry is not written', async () => {
		const s = await stub({ answer: () => ({ status: 500, json: { error: 'model runner crashed' } }) });
		const r = runOf(s.url);
		const out = await r.go();
		expect(out.stopped).toBe('STOPPED: A: the client refused its review: request c00 was refused: HTTP 500: model runner crashed');
		expect(linesOf(r.file).map((l) => l.kind)).toEqual(['IDENTITY']);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package Z2b phase 1b — D54 RESTATED (`REG-D-146`; the lead's decision, ~~to be filed in d48 as~~ filed in d48 as `REG-F-611`;
// `z2b-p1-rulings.md`, "The records run's stop") — A REQUEST THE SERVER REFUSES WITH HTTP 413 IS RECORDED AS RETURNED: the entry's
// line holds the questions answered before it, and the refused request's key, kind, body sha256, status and the server's answer
// as it arrived — at most one, since the client stops a review at its first refusal — and the run goes on. ⛔ Every other refusal
// still stops the run and writes nothing for that entry (the row above). ⭑ The records run stopped so at its 24th probe:
// "STOPPED: W-OVERSIZE-EDGES: the client refused its review: request c00 was refused: HTTP 413: text and schema must not exceed
// 64 KiB" (`records-facts.md` §4).
// ⭑ PREDICTED RED, WRITTEN FIRST: the script has no form for a request the server refuses, so it stops at the first 413.
describe('⛔ PREDICTED RED (Z2b phase 1b; D54 restated) — a request the server refuses with HTTP 413 is recorded as returned', () => {
	/** Ollama's answer to a request past its limit (`d46-facts-verbatim.md` V19). */
	const TOO_LARGE = { status: 413, json: { error: 'text and schema must not exceed 64 KiB' } } as const;

	it('⭐ the questions answered before it, then the refused request — key, kind, body sha256, 413 and the server’s answer — and the run goes on', async () => {
		// ⭑ A's third request refused, as the server refuses a body past its limit; every other request answered.
		const s = await stub({ answer: ({ body, parsed, n }) => (n === 3 ? TOO_LARGE : scoredAnswer(body, parsed)) });
		const r = runOf(s.url, { controls: [] });
		const out = await r.go();
		expect(out.stopped, 'the run goes on past a 413').toBeUndefined();
		const [, a, b] = linesOf(r.file);
		const sent = posts(s);
		expect(a, 'A: the two questions answered before it, scored as returned').toMatchObject({ kind: 'CASE', id: 'A' });
		expect((a!.questions as { key: string; bodySha256: string }[]).map((q) => [q.key, q.bodySha256])).toEqual([
			['c00', sha256(sent[0]!.body)],
			['c01', sha256(sent[1]!.body)]
		]);
		expect(a!.refusedRequest, 'A: the refused request, as the server returned it').toEqual({
			key: 'c02',
			kind: 'check',
			bodySha256: sha256(sent[2]!.body),
			status: 413,
			response: JSON.stringify(TOO_LARGE.json)
		});
		expect('refused' in a!, 'no refusal before any request').toBe(false);
		expect(b, 'B: asked after it, whole').toMatchObject({ kind: 'CASE', id: 'B' });
		expect('refusedRequest' in b!).toBe(false);
		expect(r.log, 'the log names the refusal').toContain('CASE A: 2 question(s), then request c02 refused by the server: HTTP 413');
		expect(out.requests, 'the requests made, the refused one among them').toBe(sent.length);
		// ⭑ And it resumes: a held entry, refused or not, is not asked again.
		const before = posts(s).length;
		const again = await runOf(s.url, { file: r.file, controls: [] }).go();
		expect([again.made, posts(s).length - before, again.stopped]).toEqual([0, 0, undefined]);
	});

	it('⭐ a 413 whose answer is empty is a 413 too: recorded as returned, its answer empty, and the run goes on', async () => {
		const s = await stub({ answer: ({ body, parsed, n }) => (n === 1 ? { status: 413, raw: '' } : scoredAnswer(body, parsed)) });
		const r = runOf(s.url, { controls: [] });
		const out = await r.go();
		expect(out.stopped, 'the run goes on past a 413 with no answer').toBeUndefined();
		const [, a, b] = linesOf(r.file);
		expect([a!.questions, a!.refusedRequest]).toEqual([[], { key: 'c00', kind: 'check', bodySha256: sha256(posts(s)[0]!.body), status: 413, response: '' }]);
		expect(b, 'B: asked after it, whole').toMatchObject({ kind: 'CASE', id: 'B' });
	});

	it('⛔ a file whose line holds a refused request that is no 413 with its body hash stops the run, naming the line', async () => {
		const s = await stub();
		const r = runOf(s.url, { controls: [] });
		await r.go();
		const [head, a, b] = readFileSync(r.file, 'utf8').trimEnd().split('\n');
		const line = JSON.parse(a!) as Record<string, unknown>;
		const forged = { ...line, refusedRequest: { key: 'c09', kind: 'check', bodySha256: sha256('x'), status: 500, response: '{}' } };
		writeFileSync(r.file, `${[head, JSON.stringify(forged), b].join('\n')}\n`, 'utf8');
		const out = await runOf(s.url, { file: r.file, controls: [] }).go();
		expect(out.stopped).toBe(
			`STOPPED: ${r.file} line 2 holds a refused request that is no 413 with its key, kind, body hash and the server’s answer (D54)`
		);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L8 — design D63 (`REG-D-152`) — THE RECORDS ARE MADE ON ONE VERSION, AND THEIR CLIENT ACCEPTS NONE
// BESIDE IT ~~(`alsoAccepted: []`), though the product's now accepts 0.40.16 beside 0.40.15~~ (`acceptsLaterVersions: false`), though the
// product's now accepts 0.40.15 and every later version (D105; `REG-D-222`; restated 2026-12-07). ⭑ Seen in behaviour: the run reads the
// server's identity itself before each entry and stops on a change, but the server can be updated between that read and the client's
// own — and then the client is what refuses it. ⭑ A GUARD, green at HEAD and after: a client accepting 0.40.16 would score the entry on
// it, and the file would hold it under its 0.40.15.
describe('⭐⭐ L8 (D63; REG-D-152) — the records are made on one version: their client accepts none beside it', () => {
	it('⛔ the server updated between the run’s read before an entry and the client’s: the client refuses it, and nothing of the entry is written', async () => {
		let versionReads = 0;
		// ⭑ read at the start and by the run before A, as 0.40.15; then the server is updated, before the client reads it for A.
		const s = await stub({ version: () => ((versionReads += 1) > 2 ? '0.40.16' : STUB_VERSION) });
		const r = runOf(s.url);
		const out = await r.go();
		expect(out.stopped).toBe('STOPPED: A: the client refused its review: the server is Ollama 0.40.16, not 0.40.15 (D51; REG-F-608)');
		expect(linesOf(r.file).map((l) => l.kind)).toEqual(['IDENTITY']);
		expect(posts(s), 'no question asked').toEqual([]);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17b2 — §20 (the sponsor's choice, *"Record on 0.40.16, labelled"*) — THE RECORDS' SECOND FILE'S SET
// (`--set probes-0.40.16`, `makeLabelledRecords`): it asks only the questions no committed file holds BY BODY, through the product's
// client, unchanged (D63), into a file of its own made on the records' model and digest and on server version 0.40.16; it prints its
// plan before the first request; and it stops on any served digest but the records', or any server version but its own file's, read at
// the start, before each entry it asks and after the last — the same measured condition (`REG-F-608`), for its own file.
describe('⭐⭐ L17b2 (§20) — the second file’s set asks only the bodies no committed file holds, on its own server version alone', () => {
	const RECORDS = DECISION_MODEL_RECORDS_IDENTITY;
	const C = answer('{"summary":"The log holds 2 records, both read."}');
	const D = answer('{"summary":"The log holds 1 record, unread."}');
	const committed = { file: '' };
	/** A run of the second set against `server`, over `entries`, into a file of its own; the committed file beside it. */
	function labelledRun(server: string, entries: readonly RecordsEntry[], file = join(DIR, `labelled-${(n += 1)}.ndjson`)) {
		const log: string[] = [];
		const make = (recordsScript as unknown as { makeLabelledRecords: (r: unknown) => Promise<{ made: number; requests: number; stopped?: string }> })
			.makeLabelledRecords;
		return {
			file,
			log,
			go: () =>
				make({
					server,
					model: STUB_MODEL,
					digest: '733585a9ebb6',
					file,
					set: 'probes-0.40.16',
					entries,
					controls: [],
					log: (line: string) => log.push(line),
					bounds: { pollMs: 1 },
					committed: [committed.file]
				})
		};
	}
	const probe = (id: string, input: ReasoningReviewInput): RecordsEntry => ({ kind: 'PROBE', id, input });

	it('⭐ arrangement: a committed file on the product’s identity, holding A, made by the records script', async () => {
		const s = await stub({ digest: RECORDS.digest });
		const r = runOf(s.url, { entries: [ENTRIES[0]!], controls: [] });
		const out = await r.go();
		expect(out.stopped).toBeUndefined();
		committed.file = r.file;
		expect(linesOf(r.file)[0]).toMatchObject({ kind: 'IDENTITY', ...RECORDS });
	});

	it('⛔ RED FIRST — it asks only the bodies no committed file holds: A held, asked of none; C asked, each question; C under another id, held by its own file', async () => {
		const s = await stub({ digest: RECORDS.digest, version: '0.40.16' });
		const r = labelledRun(s.url, [probe('A', ENTRIES[0]!.input), probe('C', C), probe('C-again', C)]);
		const out = await r.go();
		const c = (await plannedRequests(C)).length;
		expect.soft(out.stopped, 'stopped').toBeUndefined();
		expect.soft(posts(s).length, 'the requests sent: C’s alone').toBe(c);
		expect.soft([out.made, out.requests], 'entries made, requests counted').toEqual([1, c]);
		const [head, ...rest] = existsSync(r.file) ? linesOf(r.file) : [];
		expect.soft(head, 'its identity: the records’ model and digest, on 0.40.16').toMatchObject({
			kind: 'IDENTITY',
			set: 'probes-0.40.16',
			model: RECORDS.model,
			digest: RECORDS.digest,
			serverVersion: '0.40.16'
		});
		expect.soft(rest.map((l) => [l.kind, l.id, (l.questions as unknown[]).length]), 'its lines').toEqual([['PROBE', 'C', c]]);
		const held = new Set(linesOf(committed.file).slice(1).flatMap((l) => (l.questions as { bodySha256: string }[]).map((q) => q.bodySha256)));
		const asked = ((rest[0]?.questions ?? []) as { bodySha256: string }[]).map((q) => q.bodySha256);
		expect.soft(asked.filter((b) => held.has(b)), 'a body the committed file holds, asked again').toEqual([]);
		expect.soft(r.log[0] ?? '', 'the plan, before the first request').toMatch(new RegExp(`^probes-0\\.40\\.16: .*; ${c} requests to make, about `));
	});

	it('⛔ RED FIRST — it stops on a server version but its own file’s: 0.40.15 at the start — no request, no file; 0.40.17 before its second entry — that entry unwritten', async () => {
		const at15 = await stub({ digest: RECORDS.digest });
		const r15 = labelledRun(at15.url, [probe('C', C)]);
		const out15 = await r15.go();
		expect.soft(out15.stopped ?? '', 'at the start').toMatch(/^STOPPED: at the start, the server is Ollama 0\.40\.15, not its file’s 0\.40\.16/);
		expect.soft([posts(at15).length, existsSync(r15.file)], 'no request, no file').toEqual([0, false]);
		let reads = 0;
		const moving = await stub({ digest: RECORDS.digest, version: () => ((reads += 1) > 3 ? '0.40.17' : '0.40.16') });
		const r = labelledRun(moving.url, [probe('C', C), probe('D', D)]);
		const out = await r.go();
		expect.soft(out.stopped ?? '', 'before D').toMatch(
			/^STOPPED: before D, the server serves pplx-decider:27b-q4_K_M 733585a9ebb6 on Ollama 0\.40\.17, not the file's 733585a9ebb6 on Ollama 0\.40\.16 \(REG-F-608\)/
		);
		expect.soft(existsSync(r.file) ? linesOf(r.file).map((l) => l.id ?? l.kind) : [], 'D unwritten').toEqual(['IDENTITY', 'C']);
	});

	it('⛔ RED FIRST — it stops on a served digest but the records’, though its first twelve characters agree: no request, no file', async () => {
		const s = await stub({ version: '0.40.16' });
		const r = labelledRun(s.url, [probe('C', C)]);
		const out = await r.go();
		expect.soft(out.stopped ?? '').toBe(`STOPPED: ${STUB_MODEL} is served with digest ${STUB_DIGEST}, not the records’ ${RECORDS.digest} (D54; REG-F-608)`);
		expect.soft([posts(s).length, existsSync(r.file)], 'no request, no file').toEqual([0, false]);
	});

	it('⛔ RED FIRST — it resumes: a second run asks nothing its own file holds', async () => {
		const s = await stub({ digest: RECORDS.digest, version: '0.40.16' });
		const file = join(DIR, `labelled-${(n += 1)}.ndjson`);
		const first = await labelledRun(s.url, [probe('C', C)], file).go();
		const before = posts(s).length;
		const again = await labelledRun(s.url, [probe('C', C), probe('C-again', C)], file).go();
		expect.soft([first.made, first.stopped], 'the first run').toEqual([1, undefined]);
		expect.soft([again.made, posts(s).length - before, again.stopped], 'the second run').toEqual([0, 0, undefined]);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L18, round 3a — design D105 (`REG-D-222`; its test (5)) — THE LABELLED SET IS NAMED BY ITS VERSION,
// `--set probes-<version>`: any version the one rule accepts but the records' own may be named; any other — an earlier version, the
// records' own, or one that does not read as a version — is refused with the usage line, exit 2, before any request. At the start the run
// stops unless the server answers exactly the set's version; its own client accepts no version but its file's; it asks ~~each probe
// question no committed file holds by body~~ ⭐⭐ (RESTATED 2026-12-07, D105 amended; `REG-F-715`; the tests at this block's end) each
// probe's questions in order, up to the first a file holds refused, each that no file holds by body — the originals, every other labelled
// file, and the file itself — and writes `probes-<version>.ndjson` under that version's identity: the records' model and digest, on that
// version.
// ⭑ The builder's readings, named (round 3a, step 1): the run's version is read from its set, `probes-<version>`, as `--set` names it, so
// the L17b2 block above drives `probes-0.40.16` unchanged; and the usage line names the labelled set `probes-<version>` in place of
// `probes-0.40.16`, its other words as today.
// ⛔ PREDICTED RED, written first: at the base the labelled set is `probes-0.40.16` alone, its identity fixed to that version
// (`labelledRecordsIdentity`), and the usage line names it.
// ⛔ No real server, and nothing written to the committed folder: the CLI is driven only where it stops before any write — at the usage
// line; or, for an accepted set, at a model, a digest and a server version none of which is the records' — and the committed folder is
// listed before and after each such run, to show it as it was.
describe('⭐⭐ L18 round 3a (D105; REG-D-222) — the labelled set named by its version, made on that version alone', () => {
	const RECORDS = DECISION_MODEL_RECORDS_IDENTITY;
	const C = answer('{"summary":"The log holds 4 records, all read."}');
	const D = answer('{"summary":"The log holds 5 records, none read."}');
	const probe = (id: string, input: ReasoningReviewInput): RecordsEntry => ({ kind: 'PROBE', id, input });
	/** The usage line, the labelled set named by its version (the builder's words, where D105 leaves them open). */
	const USAGE =
		'usage: decision-model-records.ts --server <address> --model <name> --digest <hex> [--set v13|probes|both|probes-<version>] (no default model: REG-D-052)';
	/** The committed records: an original holding A, on the records' identity; `probes-0.40.16.ndjson` holding C, on 0.40.16. */
	const committed = { original: '', labelled16: '' };
	beforeAll(async () => {
		const at15 = await startDecisionModelStub({ digest: RECORDS.digest });
		const at16 = await startDecisionModelStub({ digest: RECORDS.digest, version: '0.40.16' });
		try {
			const original = runOf(at15.url, { entries: [ENTRIES[0]!], controls: [] });
			const labelled16 = join(DIR, 'd105-probes-0.40.16.ndjson');
			const made = [
				await original.go(),
				await makeRecords({
					server: at16.url,
					model: STUB_MODEL,
					digest: '733585a9ebb6',
					file: labelled16,
					set: 'probes-0.40.16',
					entries: [probe('C', C)],
					controls: [],
					log: () => undefined,
					bounds: { pollMs: 1 }
				})
			];
			const stopped = made.find((m) => m.stopped !== undefined)?.stopped;
			if (stopped !== undefined) throw new Error(stopped);
			Object.assign(committed, { original: original.file, labelled16 });
		} finally {
			await at15.close();
			await at16.close();
		}
	});
	/** Every body a records file holds. */
	const bodiesIn = (file: string): string[] =>
		linesOf(file)
			.slice(1)
			.flatMap((l) => ((l.questions ?? []) as { bodySha256: string }[]).map((q) => q.bodySha256));
	/** A run of the labelled set `probes-0.40.19` against `server`, into a file of its own, beside `committedFiles`. */
	function at19(server: string, entries: readonly RecordsEntry[], committedFiles: readonly string[]) {
		const log: string[] = [];
		const file = join(DIR, `probes-0.40.19-${(n += 1)}.ndjson`);
		return {
			file,
			log,
			go: () =>
				recordsScript.makeLabelledRecords({
					server,
					model: STUB_MODEL,
					digest: '733585a9ebb6',
					file,
					set: 'probes-0.40.19',
					entries,
					controls: [],
					log: (line) => log.push(line),
					bounds: { pollMs: 1 },
					committed: committedFiles
				})
		};
	}
	/** The CLI, its console held: its exit code, and the lines it wrote to standard error. */
	async function cli(argv: readonly string[]): Promise<{ code: number; errors: string[] }> {
		const errors: string[] = [];
		const err = vi.spyOn(console, 'error').mockImplementation((...a: unknown[]) => {
			errors.push(a.map(String).join(' '));
		});
		const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
		try {
			return { code: await recordsScript.main(argv), errors };
		} finally {
			err.mockRestore();
			log.mockRestore();
		}
	}
	/** The committed records folder, listed: the CLI runs below must leave it as it was. */
	const COMMITTED_FOLDER = fileURLToPath(new URL('../docs/tracking/reviewer-qualification/decision-model/', import.meta.url));
	const committedListing = (): string[] => readdirSync(COMMITTED_FOLDER).sort((a, b) => Number(a > b) - Number(a < b));

	it('⛔ RED FIRST (D105) — `probes-0.40.19`, against a server answering 0.40.19: its file made under that version’s identity, asking only the bodies no committed file holds — the original’s A and the C of `probes-0.40.16.ndjson` asked of none, D asked', async () => {
		const s = await stub({ digest: RECORDS.digest, version: '0.40.19' });
		const r = at19(s.url, [probe('A', ENTRIES[0]!.input), probe('C', C), probe('D', D)], [committed.original, committed.labelled16]);
		const out = await r.go();
		const d = (await plannedRequests(D)).length;
		expect.soft(out.stopped, 'stopped').toBeUndefined();
		expect.soft(posts(s).length, 'the requests sent: D’s alone').toBe(d);
		expect.soft([out.made, out.requests], 'entries made, requests counted').toEqual([1, d]);
		const [head, ...rest] = existsSync(r.file) ? linesOf(r.file) : [];
		expect.soft(head, 'its identity: the records’ model and digest, on 0.40.19').toMatchObject({
			kind: 'IDENTITY',
			set: 'probes-0.40.19',
			model: RECORDS.model,
			digest: RECORDS.digest,
			serverVersion: '0.40.19'
		});
		expect.soft(rest.map((l) => [l.kind, l.id, (l.questions as unknown[]).length]), 'its lines').toEqual([['PROBE', 'D', d]]);
		const held = new Set([...bodiesIn(committed.original), ...bodiesIn(committed.labelled16)]);
		const asked = ((rest[0]?.questions ?? []) as { bodySha256: string }[]).map((q) => q.bodySha256);
		expect.soft(asked.filter((b) => held.has(b)), 'a body a committed file holds, asked again').toEqual([]);
		expect.soft(r.log[0] ?? '', 'the plan, before the first request, on 0.40.19').toMatch(
			new RegExp(`^probes-0\\.40\\.19: ${STUB_MODEL} 733585a9ebb6 on Ollama 0\\.40\\.19; .*; ${d} requests to make, about `)
		);
	});

	it('⛔ RED FIRST (D105) — `probes-0.40.19` stops at the start on a server answering a later version, 0.40.20: no request, no file', async () => {
		const s = await stub({ digest: RECORDS.digest, version: '0.40.20' });
		const r = at19(s.url, [probe('D', D)], [committed.original]);
		const out = await r.go();
		expect.soft(out.stopped ?? '', 'at the start').toMatch(/^STOPPED: at the start, the server is Ollama 0\.40\.20, not its file’s 0\.40\.19/);
		expect.soft([posts(s).length, existsSync(r.file)], 'no request, no file').toEqual([0, false]);
	});

	it('⛔ RED FIRST (D105) — the labelled set’s own client accepts no version but its file’s: the server updated to 0.40.20 between the run’s read before D and the client’s, the client refuses it, and nothing of D is written', async () => {
		let reads = 0;
		// ⭑ read at the start and by the run before D, as 0.40.19; then the server is updated, before the client reads it for D.
		const s = await stub({ digest: RECORDS.digest, version: () => ((reads += 1) > 2 ? '0.40.20' : '0.40.19') });
		const r = at19(s.url, [probe('D', D)], [committed.original]);
		const out = await r.go();
		expect.soft(out.stopped, 'the client’s refusal, in its words for a client that accepts no later version').toBe(
			'STOPPED: D: the client refused its review: the server is Ollama 0.40.20, not 0.40.19 (D51; REG-F-608)'
		);
		expect.soft(existsSync(r.file) ? linesOf(r.file).map((l) => l.kind) : [], 'nothing of D written').toEqual(['IDENTITY']);
		expect.soft(posts(s), 'no question asked').toEqual([]);
	});

	it('⛔ RED FIRST (D105) — `--set probes-0.40.19`, an accepted version but the records’ own, passes the usage check: the run starts and stops at its own checks, exit 1, no usage line, the committed folder as it was', async () => {
		// ⛔ Three stops before any write, none of them the records': another model, another digest, a server on another version.
		const s = await stub({ version: '0.40.20' });
		const before = committedListing();
		const r = await cli(['--server', s.url, '--model', 'other:1b', '--digest', 'abcdef012345', '--set', 'probes-0.40.19']);
		expect.soft(r.code, 'stopped by the run, not refused at the usage line').toBe(1);
		expect.soft(r.errors, 'no usage line').toEqual([]);
		expect(committedListing(), 'the committed folder, as it was').toEqual(before);
	});

	it('⛔ RED FIRST (D105) — `--set probes-0.40.15`, the records’ own version, is refused with the usage line, exit 2, before any request', async () => {
		// ⭑ A server serving the records' model and digest on another version: were the set let through, its requests would show, and the
		// run would stop at the start, before any write.
		const s = await stub({ digest: RECORDS.digest, version: '0.40.20' });
		const before = committedListing();
		const r = await cli(['--server', s.url, '--model', STUB_MODEL, '--digest', '733585a9ebb6', '--set', 'probes-0.40.15']);
		expect.soft(r.code, 'exit 2').toBe(2);
		expect.soft(r.errors, 'the usage line').toEqual([USAGE]);
		expect.soft(s.requests, 'no request').toEqual([]);
		expect(committedListing(), 'the committed folder, as it was').toEqual(before);
	});

	it('⛔ RED FIRST (D105) — `--set probes-0.40.14`, an earlier version, is refused with the usage line, exit 2, before any request', async () => {
		const s = await stub({ digest: RECORDS.digest, version: '0.40.20' });
		const before = committedListing();
		const r = await cli(['--server', s.url, '--model', STUB_MODEL, '--digest', '733585a9ebb6', '--set', 'probes-0.40.14']);
		expect.soft(r.code, 'exit 2').toBe(2);
		expect.soft(r.errors, 'the usage line').toEqual([USAGE]);
		expect.soft(s.requests, 'no request').toEqual([]);
		expect(committedListing(), 'the committed folder, as it was').toEqual(before);
	});

	it('⛔ RED FIRST (D105) — `--set probes-0.40.019`, which does not read as a version, is refused with the usage line, exit 2, before any request', async () => {
		const s = await stub({ digest: RECORDS.digest, version: '0.40.20' });
		const before = committedListing();
		const r = await cli(['--server', s.url, '--model', STUB_MODEL, '--digest', '733585a9ebb6', '--set', 'probes-0.40.019']);
		expect.soft(r.code, 'exit 2').toBe(2);
		expect.soft(r.errors, 'the usage line').toEqual([USAGE]);
		expect.soft(s.requests, 'no request').toEqual([]);
		expect(committedListing(), 'the committed folder, as it was').toEqual(before);
	});

	// ⭐⭐ The lead's amendment before step 2 (facts §164.5 (b); the lead's name) — THE LABELLED SET'S COMMITTED FILES, BY A FUNCTION A TEST
	// CAN CALL: `labelledSetCommittedFiles(folder, set)` gives the paths of the two originals, then of every other labelled file the folder
	// holds — `probes-<version>.ndjson` of an accepted version other than the records' own, the files the reader reads — in version order,
	// each a path in the folder; the set's own file is left out. In step 2 `main`'s labelled branch takes its `committed` from it, where
	// today it builds the originals' paths inline. It reads names alone, so the files here are empty.
	// ⛔ PREDICTED RED, written first: at the base the script has no such export, so the call throws before any check of what it gives.
	it('⛔ RED FIRST (D105) — `labelledSetCommittedFiles` for `probes-0.40.19`: the originals, then every other labelled file in version order, each a path in the folder; its own file, an earlier version and a file named otherwise left out', () => {
		const folder = mkdtempSync(join(DIR, 'd105-committed-'));
		const names = [
			'v13.ndjson',
			'probes.ndjson',
			'probes-0.40.100.ndjson',
			'probes-0.40.16.ndjson',
			'probes-0.40.19.ndjson',
			'probes-0.40.14.ndjson',
			'notes.txt'
		];
		for (const name of names) writeFileSync(join(folder, name), '');
		expect(readdirSync(folder).sort(), 'arrangement: the seven files').toEqual([...names].sort());
		const listed: readonly string[] = recordsScript.labelledSetCommittedFiles(folder, 'probes-0.40.19');
		expect(
			listed.map((p) => basename(p)),
			'by name, in order: the originals, then the other labelled files, 0.40.16 before 0.40.100'
		).toEqual(['v13.ndjson', 'probes.ndjson', 'probes-0.40.16.ndjson', 'probes-0.40.100.ndjson']);
		expect(
			listed.map((p) => relative(folder, p)),
			'each a path in the folder, whichever way its slashes lean'
		).toEqual(listed.map((p) => basename(p)));
	});

	// ⭐⭐ The lead's amendment of step 2 (facts §168.3 (6); §168.4 (1)) — A SET THAT NAMES NO LABELLED VERSION STOPS THE RUN BEFORE ANY
	// REQUEST: `makeLabelledRecords`, called directly with `probes-0.40.14`, an earlier version (the CLI refuses it at the usage line, before
	// it is called), stops in `labelledSetIdentity`'s words; the stub is asked nothing and no file is written. ⭑ The stub serves the
	// records' model and digest on 0.40.14, the set's own version: were the set let through, the run would ask D's questions and write its
	// file. A GUARD, green at once.
	it('⭐ (D105; facts §168.4 (1), T4) — `makeLabelledRecords` with a set that names no labelled version, `probes-0.40.14`, against the stub: stopped in `labelledSetIdentity`’s words, the stub asked nothing, no file', async () => {
		const s = await stub({ digest: RECORDS.digest, version: '0.40.14' });
		const file = join(DIR, `probes-0.40.14-${(n += 1)}.ndjson`);
		const out = await recordsScript.makeLabelledRecords({
			server: s.url,
			model: STUB_MODEL,
			digest: '733585a9ebb6',
			file,
			set: 'probes-0.40.14',
			entries: [probe('D', D)],
			controls: [],
			log: () => undefined,
			bounds: { pollMs: 1 },
			committed: [committed.original]
		});
		expect.soft(out.stopped, 'stopped in labelledSetIdentity’s words').toBe(
			'STOPPED: probes-0.40.14 names no labelled version: a labelled set is probes-<version>, a version the one rule accepts but the records’ own (D105)'
		);
		expect.soft(s.requests, 'the stub asked nothing').toEqual([]);
		expect.soft(existsSync(file), 'no file').toBe(false);
	});

	// ⭐⭐ D105 AMENDED 2026-12-07 (`REG-F-715`; the lead's; round 3a, step 4) — THE PLAN STOPS WHERE THE READER STOPS: each probe's questions
	// in the order its review asks them, up to the first whose body a committed file or the set's own file holds refused, and none from
	// that question on — the reader refuses the review there and reads none after it (`recordedIndications`). A body held scored, or
	// planned already, is not asked again, as before. ⭑ ONE DEFINITION: the plan is `labelledRecordsPlan`, which `makeLabelledRecords`
	// calls after its identity checks, and which the lead's check before round 3b's run calls too.
	// ⭑ Each committed file here is made as the records are made — the records script against the stub, the stub refusing a request at
	// 413 where a test says so, as the server refused `W-OVERSIZE-EDGES`' first (facts §172.4) — and then, where a test says so, its line
	// is cut by hand: test (2)'s loses its one answered question, so that no file holds the probe's first question and one holds its
	// second refused; test (3)'s keeps its second question alone, scored.
	// ⛔ PREDICTED RED, written first (round 3a, step 4): at the base the plan asks every question no file holds by body, past a held
	// refusal, so (1) and (2) are red at the plan's count, the requests sent and the lines written; and the script exports no
	// `labelledRecordsPlan`, so (4) throws at its call. (3), the CONTROL, is green before and after.
	/** Ollama's answer to a request past its limit, as the 413 block above holds it (`d46-facts-verbatim.md` V19). */
	const TOO_LARGE = { status: 413, json: { error: 'text and schema must not exceed 64 KiB' } } as const;
	const E = answer('{"summary":"The log holds 6 records, the first unread."}');
	const F = answer('{"summary":"The log holds 7 records, the last unread."}');
	const G = answer('{"summary":"The log holds 8 records, each read twice."}');
	/**
	 * A committed file holding one entry, made by the records script against a stub serving the records' model and digest — the stub
	 * refusing its request `refuse` (counted from 1) at 413 where given — its line then `edit`ed by hand where given: the file, and the
	 * sha256 of each body the stub was sent, in order.
	 */
	async function committedHolding(
		entry: RecordsEntry,
		o: { readonly refuse?: number; readonly edit?: (line: Record<string, unknown>) => Record<string, unknown> } = {}
	): Promise<{ readonly file: string; readonly sent: readonly string[] }> {
		const s = await stub({ digest: RECORDS.digest, answer: ({ body, parsed, n }) => (n === o.refuse ? TOO_LARGE : scoredAnswer(body, parsed)) });
		const r = runOf(s.url, { entries: [entry], controls: [] });
		const out = await r.go();
		if (out.stopped !== undefined) throw new Error(out.stopped);
		if (o.edit !== undefined) {
			const [head, line] = readFileSync(r.file, 'utf8').trimEnd().split('\n');
			writeFileSync(r.file, `${head}\n${JSON.stringify(o.edit(JSON.parse(line!) as Record<string, unknown>))}\n`, 'utf8');
		}
		return { file: r.file, sent: posts(s).map((p) => sha256(p.body)) };
	}
	/** Test (2)'s cut: the line's answered questions taken out, its refused request kept. */
	const noneAnswered = (line: Record<string, unknown>) => ({ ...line, questions: [] });
	/** Test (3)'s cut: the line's second question kept alone. */
	const secondAlone = (line: Record<string, unknown>) => ({ ...line, questions: (line.questions as unknown[]).slice(1, 2) });
	/** The count a run's plan line prints — its first line — or NaN where it printed none. */
	const countIn = (log: readonly string[]): number => Number(/; (\d+) requests to make, about /.exec(log[0] ?? '')?.[1] ?? Number.NaN);
	/** A file's entry lines: each one's kind, id and number of questions. */
	const entryLines = (file: string) => (existsSync(file) ? linesOf(file).slice(1).map((l) => [l.kind, l.id, (l.questions as unknown[]).length]) : []);

	it('⛔ RED FIRST (D105 amended; REG-F-715), test (1) — a probe whose first question a committed file holds refused at 413: the plan holds nothing for that probe, and the stub is asked nothing for it', async () => {
		const held = await committedHolding(probe('E', E), { refuse: 1 });
		expect(linesOf(held.file)[1], 'arrangement: the committed file holds E’s first question refused at 413, and nothing else of E').toMatchObject({
			kind: 'PROBE',
			id: 'E',
			questions: [],
			refusedRequest: { key: 'c00', bodySha256: held.sent[0], status: 413 }
		});
		const s = await stub({ digest: RECORDS.digest, version: '0.40.19' });
		const r = at19(s.url, [probe('E', E), probe('D', D)], [held.file]);
		const out = await r.go();
		const d = (await plannedRequests(D)).length;
		expect.soft(out.stopped, 'stopped').toBeUndefined();
		expect.soft(countIn(r.log), 'the plan’s count: D’s questions alone, none of E’s').toBe(d);
		expect.soft(posts(s).length, 'the requests sent: D’s alone, none of E’s').toBe(d);
		expect.soft(entryLines(r.file), 'its lines: D’s alone').toEqual([['PROBE', 'D', d]]);
	});

	it('⛔ RED FIRST (D105 amended; REG-F-715), test (2) — a probe whose first question no file holds and whose second a file holds refused: the plan holds its first question alone, and the stub is asked that one alone', async () => {
		const held = await committedHolding(probe('F', F), { refuse: 2, edit: noneAnswered });
		expect(linesOf(held.file)[1], 'arrangement: the committed file holds F’s second question refused at 413, and nothing else of F').toEqual({
			kind: 'PROBE',
			id: 'F',
			questions: [],
			refusedRequest: { key: 'c01', kind: 'check', bodySha256: held.sent[1], status: 413, response: JSON.stringify(TOO_LARGE.json) }
		});
		const s = await stub({ digest: RECORDS.digest, version: '0.40.19' });
		const r = at19(s.url, [probe('F', F)], [held.file]);
		const out = await r.go();
		expect.soft(out.stopped, 'stopped').toBeUndefined();
		expect.soft(countIn(r.log), 'the plan’s count: F’s first question alone').toBe(1);
		expect.soft(
			posts(s).map((p) => sha256(p.body)),
			'the requests sent: F’s first question alone'
		).toEqual([held.sent[0]]);
		expect.soft(entryLines(r.file), 'its lines: F’s, its first question alone').toEqual([['PROBE', 'F', 1]]);
	});

	it('⭐ CONTROL (D105 amended; REG-F-715), test (3), green before and after — a probe with no question held refused, its second held scored: the plan holds every question no file holds, in order, as today', async () => {
		const held = await committedHolding(probe('G', G), { edit: secondAlone });
		const [, line] = linesOf(held.file);
		expect(line, 'arrangement: the committed file holds G’s second question scored, and nothing else of G').toMatchObject({
			kind: 'PROBE',
			id: 'G',
			questions: [{ key: 'c01', bodySha256: held.sent[1] }]
		});
		expect('refusedRequest' in line!, 'arrangement: nothing of G held refused').toBe(false);
		expect(held.sent.length, 'arrangement: G asks a question after its second').toBeGreaterThan(2);
		const s = await stub({ digest: RECORDS.digest, version: '0.40.19' });
		const r = at19(s.url, [probe('G', G)], [held.file]);
		const out = await r.go();
		const unheld = held.sent.filter((_, i) => i !== 1);
		expect.soft(out.stopped, 'stopped').toBeUndefined();
		expect.soft(countIn(r.log), 'the plan’s count: every question of G but its second').toBe(unheld.length);
		expect.soft(
			posts(s).map((p) => sha256(p.body)),
			'the requests sent: G’s first, then its third onward, in order'
		).toEqual(unheld);
		expect.soft(entryLines(r.file), 'its lines: G’s, every question but its second').toEqual([['PROBE', 'G', unheld.length]]);
	});

	it('⛔ RED FIRST (D105 amended; REG-F-715), test (4) — one definition: the count `makeLabelledRecords` prints in its plan line equals `labelledRecordsPlan`’s count for the same inputs', async () => {
		// ⭑ Every case above at once: A held scored by the original; E's first question held refused; F's second; G's second held scored; D
		// held by no file.
		const files = [
			committed.original,
			(await committedHolding(probe('E', E), { refuse: 1 })).file,
			(await committedHolding(probe('F', F), { refuse: 2, edit: noneAnswered })).file,
			(await committedHolding(probe('G', G), { edit: secondAlone })).file
		];
		const entries = [probe('A', ENTRIES[0]!.input), probe('E', E), probe('F', F), probe('G', G), probe('D', D)];
		const s = await stub({ digest: RECORDS.digest, version: '0.40.19' });
		const r = at19(s.url, entries, files);
		// ⭑ The same inputs as the run's: its entries, the committed files, the set's own file (absent until the run), the set's identity —
		// the records' model and digest on 0.40.19 — and the model.
		const planned = await recordsScript.labelledRecordsPlan(entries, files, r.file, { ...RECORDS, serverVersion: '0.40.19' }, STUB_MODEL);
		const out = await r.go();
		expect.soft(out.stopped, 'stopped').toBeUndefined();
		expect(countIn(r.log), 'the count the plan line prints: labelledRecordsPlan’s').toBe(planned.count);
	});
});
