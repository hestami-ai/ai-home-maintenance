// ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — design D74 with D87's guidance (`DESIGN-data-flow-order-and-deliverable-review.md` §12.28, §12.41; `REG-D-166` (3),
// (5); `REG-D-167` (2)) — THE HYPOTHESIZER'S PROMPT AND THE READER OF ITS ANSWER.
//
// ⭑ WHAT MUST HOLD (D74, D87; the lead's ruling on reading 19): it is shown the rejected unit, the round's failed criteria, each candidate (its
// purpose, completion rule, accepted work and changed files) and the narrative; it runs its checks in a copy; it names one candidate or says it
// cannot tell, and gives no verdict; its guidance is advice that changes nothing of a unit's definition, outputs or criteria. Read: a named unit
// outside the candidates refuses the diagnosis; a claimed check the host did not capture it running is a finding, the diagnosis standing as advice.
// Its place in the stage — in a copy, its hashes compared, its commands captured — is `stage-helper-run.test.ts`'s and the stage's own test's.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { DIAGNOSIS_FORM, hypothesizerPrompt, readDiagnosis, type HypothesizerCandidate } from './hypothesizer.js';
// ⭐ L17b7 (D97; the lead's §66 ruling 4) — the process runner's cap, and a byte count's words, which the task's cut is held to.
import { byteCountWords, CAPTURE_CAP_BYTES } from '../execution/child-process-runner.js';

const CANDIDATES: readonly HypothesizerCandidate[] = [
	{ id: 'pwu_ver', title: 'Verification', purpose: 'Do the Verification', completionRule: 'every check passes', changedFiles: ['test/e2e.test.ts (added)'] },
	{
		id: 'pwu_src',
		title: 'Source',
		purpose: 'Do the Source',
		completionRule: 'the tool builds',
		acceptedWorkFile: '.jpwb/accepted/source--pwu_src.txt',
		changedFiles: ['src/reader.ts (added)', 'src/cli.ts (added)']
	}
];
const IDS = new Set(CANDIDATES.map((c) => c.id));

/** ⭐ L17b7 — D97's four texts, the lead's words (§64 ruling 6), each whole on one line of the task. */
const D97 = {
	opening: 'Find the earliest unit whose work must change for the fault to go: the rejected unit itself, or a unit whose accepted work its work used.',
	// ⭐ RESTATED (L17b7 round 4; the lead's §75 ruling 2; the review's L7R-02) — ~~'… Unless the sponsor is then asked to decide, naming an earlier unit sends the work back to it: …'~~: the second sentence opens with its
	// condition, the rest of the ask unchanged. The CONTROL's put-back follows this constant; the pin stays HEAD's.
	ask:
		'Name ONE candidate: the earliest unit whose work must change for the fault to go. Where your diagnosis is recorded, and unless the sponsor is then asked to decide, naming an earlier unit sends the work back to it: it and every started unit its work reached are redone by replacement, its successor given the failed criteria, your diagnosis and the Historian’s judgment, and each other successor the narrative; naming the rejected unit re-runs its own work in place where that is offered, and else leaves the way back to a person. Or say you cannot tell (named: null), and the way back is left to a person.',
	cut: 'A command’s output and its error output are each cut at 65,536 bytes: read a long file in parts, and say so where a cut may hide what you need.',
	named: '<the candidate id of the earliest unit whose work must change for the fault to go, or null if you cannot tell>'
} as const;
/** ⭐ L17b7 — today's four texts, as at `33ed32e9`, which D97's CONTROL puts back. */
const TODAY = {
	opening: 'rejected its work. Find which unit’s work most likely holds the fault: the rejected unit itself, or a unit whose work its work used.',
	ask: 'Name ONE candidate whose work most likely holds the fault, or say you cannot tell (named: null). Give no verdict on the work.',
	dutiesEnd: 'after your answer. Change nothing outside it.',
	named: '<the candidate id whose work most likely holds the fault, or null if you cannot tell>'
} as const;
/** ⭐ L17b7 — the task's sha256, HEAD's own builder at `33ed32e9`, for the arguments of D97's CONTROL. */
const HEAD_TASK_SHA256 = 'b5869101ed9aaf22e66b589cd794c1377f1ca50536a5a0623f0fb095550e4a01';
const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');

describe('⭐⭐ L17b1 (D74, D87) — the Hypothesizer’s prompt', () => {
	it('⛔ RED FIRST — it holds the rejected unit, the failed criteria, each candidate in full, the narrative, the duty to run its checks in a copy, the guidance as advice, and the form', () => {
		const prompt = hypothesizerPrompt({
			rejectedUnit: { id: 'pwu_ver', title: 'Verification' },
			failedCriteria: [{ code: 'RC-01', statement: 'The standard-input mode exits 1.' }],
			candidates: CANDIDATES,
			narrative: [
				{ id: 'art_ch1', failing: false, statements: [{ text: 'Source was accepted.', cites: ['pwu_src'] }] },
				{ id: 'art_ch0', failing: true, statements: [] }
			],
			// ⭐ L17b3 (D89) — arrangement: the prompt is handed the record's files, none here; `L17b3 (D89)` below holds what it says of them.
			recordFiles: []
		});

		for (const part of [
			'The declared reviews of "Verification" (pwu_ver)',
			'- RC-01: The standard-input mode exits 1.',
			'- pwu_ver "Verification": purpose: Do the Verification; completion rule: every check passes; accepted work: not accepted; files its recorded work changed: test/e2e.test.ts (added)',
			'- pwu_src "Source": purpose: Do the Source; completion rule: the tool builds; accepted work: .jpwb/accepted/source--pwu_src.txt; files its recorded work changed: src/reader.ts (added), src/cli.ts (added)',
			'Chapter art_ch1:\n- Source was accepted. [pwu_src]',
			'Chapter art_ch0 failed its check and is left out: judge from the records instead.',
			'You work in a COPY of the Undertaking’s shared workspace',
			// ⭐ RESTATED (L17b7; the lead's §64 ruling 6; D97): ~~'Name ONE candidate whose work most likely holds the fault, or say you cannot tell (named:
			// null). Give no verdict on the work.'~~ — the ask names the earliest unit whose work must change for the fault to go, and what naming does.
			`${D97.ask} Give no verdict on the work.`,
			'must not change any unit’s definition, its outputs or its criteria.',
			DIAGNOSIS_FORM
		])
			expect(prompt, `the prompt does not hold: ${part}`).toContain(part);
	});

	// ⭐⭐ `JAN-EXEC` Phase 7, package L17b3 — design D89 (`REG-D-173` (5)): the Hypothesizer is given the recorded conversation of the rejected unit and of
	// each candidate, as the Governed Stream recorded it, a file in its copy of the shared workspace (`.jpwb/record/<slug>--<unit id>.md`), named in its
	// prompt; the words are the builder's (`l17b3-facts.md` §4.2).
	it('⛔ RED FIRST — L17b3 (D89): it names the recorded conversation of each candidate, a file in its copy; and says where none was written', () => {
		const args = {
			rejectedUnit: { id: 'pwu_ver', title: 'Verification' },
			failedCriteria: [{ code: 'RC-01', statement: 'The standard-input mode exits 1.' }],
			candidates: CANDIDATES,
			narrative: []
		};
		const HEADING = 'The recorded conversations of these units’ work, as the Governed Stream recorded them, each a file in your copy of the workspace:';
		const prompt = hypothesizerPrompt({
			...args,
			recordFiles: [
				{ unitId: 'pwu_ver', title: 'Verification', file: '.jpwb/record/verification--pwu_ver.md' },
				{ unitId: 'pwu_src', title: 'Source', file: '.jpwb/record/source--pwu_src.md' }
			]
		});
		for (const part of [
			'- pwu_ver "Verification": .jpwb/record/verification--pwu_ver.md',
			`${HEADING}\n- pwu_ver "Verification": .jpwb/record/verification--pwu_ver.md\n- pwu_src "Source": .jpwb/record/source--pwu_src.md\n\nThe narrative memory`
		])
			expect(prompt, `the prompt does not name the record’s files: ${part}`).toContain(part);
		expect(hypothesizerPrompt({ ...args, recordFiles: [] }), 'a prompt given no record file does not say none was written').toContain(
			`${HEADING}\n- (none recorded)`
		);
	});
});

describe('⭐⭐ L17b1 (D74, D87) — its answer read', () => {
	const answer = (over: Record<string, unknown> = {}) =>
		JSON.stringify({
			hypotheses: [
				{
					candidate: 'pwu_src',
					statement: 'Source’s reader treats a pipe as a file.',
					evidence: ['src/reader.ts'],
					checks: [{ command: ['node', 'bin/wf.js', '-'], why: 'reads a pipe', ifHeld: 'exit 1', showed: 'exit 1' }]
				}
			],
			named: 'pwu_src',
			confidence: 'fairly sure',
			guidance: 'Build the reader in parts and check each against a pipe.',
			...over
		});

	it('⛔ RED FIRST — the named candidate, the hypotheses, the confidence and the guidance are read; a check the host captured is no finding', () => {
		const read = readDiagnosis(answer(), IDS, [['node', 'bin/wf.js', '-']]);
		expect(read, 'the diagnosis is not read whole').toEqual({
			ok: true,
			diagnosis: {
				named: 'pwu_src',
				guidance: 'Build the reader in parts and check each against a pipe.',
				confidence: 'fairly sure',
				hypotheses: [{ candidate: 'pwu_src', statement: 'Source’s reader treats a pipe as a file.' }],
				findings: []
			}
		});
	});

	it('⛔ RED FIRST — a claimed check the host did not capture it running is a finding; the diagnosis stands as advice', () => {
		const read = readDiagnosis(answer(), IDS, [['node', '--version']]);
		expect(read.ok && [read.diagnosis.refusedBecause, read.diagnosis.findings], 'an uncaptured check is not a finding').toEqual([
			undefined,
			['its check ["node","bin/wf.js","-"] is not among the commands the host captured it running (design D74)']
		]);
	});

	it('⛔ RED FIRST — a named unit outside the candidates refuses the diagnosis', () => {
		const read = readDiagnosis(answer({ named: 'pwu_docs' }), IDS, [['node', 'bin/wf.js', '-']]);
		expect(read.ok && read.diagnosis.refusedBecause, 'a unit outside the candidates was not refused').toBe(
			'it names pwu_docs, which is not among the candidates (design D74)'
		);
	});

	it('⭑ CONTROL — "cannot tell" is read as no unit named, never refused; an answer that is not one JSON object is not read', () => {
		const read = readDiagnosis(answer({ named: null }), IDS, [['node', 'bin/wf.js', '-']]);
		expect(read.ok && [read.diagnosis.named, read.diagnosis.refusedBecause], 'cannot tell was refused').toEqual([null, undefined]);
		expect(readDiagnosis('The Source is at fault.', IDS, []), 'prose was read as a diagnosis').toEqual({
			ok: false,
			why: 'the answer does not parse as one JSON object'
		});
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17b7 — design D97 (`REG-D-206` (1); `REG-F-694`; the lead's §64 rulings 3, 5, 6) — THE HYPOTHESIZER NAMES THE
// EARLIEST UNIT WHOSE WORK MUST CHANGE FOR THE FAULT TO GO, is told what naming does, and that a command's output is cut: four texts, each whole on
// one line, and the rest of the task byte for byte today's.
describe('⭐⭐ L17b7 (D97) — the Hypothesizer names the earliest unit whose work must change for the fault to go', () => {
	const ARGS = {
		rejectedUnit: { id: 'pwu_ver', title: 'Verification' },
		failedCriteria: [{ code: 'RC-01', statement: 'The standard-input mode exits 1.' }],
		candidates: CANDIDATES,
		narrative: [{ id: 'art_ch1', failing: false, statements: [{ text: 'Source was accepted.', cites: ['pwu_src'] }] }],
		recordFiles: [{ unitId: 'pwu_src', title: 'Source', file: '.jpwb/record/source--pwu_src.md' }]
	};

	// ⭑ Each text's check soft, so each one's red is seen at HEAD.
	it('⛔ RED FIRST — L17b7 (D97): the task asks for the earliest unit whose work must change for the fault to go, says what naming each unit does, and that a command’s output and its error output are each cut', () => {
		const lines = hypothesizerPrompt(ARGS).split('\n');
		expect.soft(lines, 'the task does not ask for the earliest unit whose work must change').toContain(D97.opening);
		expect.soft(lines[lines.indexOf(D97.opening) - 1], 'the opening’s line is not kept before it').toBe('rejected its work.');
		expect.soft(lines, 'the ask does not say what naming does, with its condition').toContain(`${D97.ask} Give no verdict on the work.`);
		expect.soft(lines[lines.indexOf(D97.cut) - 1], 'the cut’s sentence is not the duties’ last line').toBe(TODAY.dutiesEnd);
	});

	// ⭐ The lead's §64, found besides 3 — the answer's form left the old meaning in its named field (`hypothesizer.ts:29`); its fields and structure are
	// kept, which the CONTROL below holds.
	it('⛔ RED FIRST — L17b7 (D97): the answer’s form asks, in its named field, for the candidate id of the earliest unit whose work must change for the fault to go, or null', () => {
		expect(DIAGNOSIS_FORM, 'the form’s named field does not ask for the earliest unit').toContain(`"named": "${D97.named}"`);
		expect.soft(DIAGNOSIS_FORM, 'the form’s named field still asks for the unit whose work most likely holds the fault').not.toContain(TODAY.named);
	});

	// ⭐ The lead's §66 ruling 4 — the cut's number is the process runner's cap, in a byte count's words (`byteCountWords`, its own test in
	// `child-process-runner.test.ts`): held here at the cap. ⚠ The one mutant left, the cap's value written at the call site in the cap's place, is
	// equivalent while the cap is 65,536.
	it('⛔ RED FIRST — L17b7 (D97; the lead’s §66 ruling 4): the cut’s sentence says the process runner’s cap in a byte count’s words', () => {
		expect(byteCountWords(CAPTURE_CAP_BYTES), 'the cap in words is not the lead’s number').toBe('65,536');
		expect(hypothesizerPrompt(ARGS).split('\n'), 'the task’s cut is not the cap in a byte count’s words').toContain(
			`A command’s output and its error output are each cut at ${byteCountWords(CAPTURE_CAP_BYTES)} bytes: read a long file in parts, and say so where a cut may hide what you need.`
		);
	});

	// ⭑ CONTROL — D97's four texts put back to today's (the opening, the ask, the duties without the cut's sentence, the form's `named`): the task is
	// today's, byte for byte, by HEAD's own sha256.
	it('⭑ CONTROL — L17b7 (D97): with today’s four texts put back, the task is today’s, byte for byte', () => {
		const today = hypothesizerPrompt(ARGS)
			.replace(`rejected its work.\n${D97.opening}`, TODAY.opening)
			.replace(`${D97.ask} Give no verdict on the work.`, TODAY.ask)
			.replace(`${TODAY.dutiesEnd}\n${D97.cut}`, TODAY.dutiesEnd)
			.replace(D97.named, TODAY.named);
		expect(sha256(today), `the rest of the task is not today’s: its sha256 is ${sha256(today)}`).toBe(HEAD_TASK_SHA256);
	});
});
