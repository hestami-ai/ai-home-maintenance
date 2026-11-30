// ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — design D75 (`DESIGN-data-flow-order-and-deliverable-review.md` §12.29; `REG-D-166` (3), (6)) — THE UNSTICKING
// AGENT'S PROMPT AND THE READER OF ITS ANSWER.
//
// ⭑ WHAT MUST HOLD (D75; the legacy specification's §8.6): it never tells the stuck worker what to do; it asks questions that help it step back, and
// gives facts it finds, each with its source. It is given the recurrence in the Historian's words, the narrative so far, and the earlier rounds'
// diagnoses and tactic records. When it runs — only on an open `KNOWN_FAILURE_RECURRENCE` — is the stage's own test's.
import { describe, expect, it } from 'vitest';
import { readStepBack, STEP_BACK_FORM, unstickingPrompt } from './unsticking-agent.js';

describe('⭐⭐ L17b1 (D75) — the Unsticking Agent’s prompt and answer', () => {
	it('⛔ RED FIRST — the prompt holds the recurrence, the rule that it never says what to do, the narrative, the earlier rounds, and the form', () => {
		const prompt = unstickingPrompt({
			rejectedUnit: { id: 'pwu_ver', title: 'Verification' },
			recurrence: [{ id: 'obs_1', statement: 'The standard-input mode fails again, as it did in the round before.' }],
			narrative: [{ id: 'art_ch1', failing: false, statements: [{ text: 'Source was replaced once.', cites: ['dec_1'] }] }],
			earlier: [{ id: 'art_dx0', kind: 'fault-diagnosis', text: '{"named":"pwu_src"}' }],
			// ⭐ L17b3 (D89) — arrangement: the prompt is handed the record's files, none here; `L17b3 (D89)` below holds what it says of them.
			recordFiles: []
		});

		for (const part of [
			'The work of "Verification"',
			'- [obs_1] The standard-input mode fails again, as it did in the round before.',
			'You never tell the worker what to do.',
			'Chapter art_ch1:\n- Source was replaced once. [dec_1]',
			'- [art_dx0] fault-diagnosis: {"named":"pwu_src"}',
			STEP_BACK_FORM
		])
			expect(prompt, `the prompt does not hold: ${part}`).toContain(part);
	});

	// ⭐⭐ `JAN-EXEC` Phase 7, package L17b3 — design D89 (`REG-D-173` (5)): on a recurrence, the Unsticking Agent is given the recorded conversations of
	// the rejected unit and of each unit the recurrence names, files in its copy as the Hypothesizer's are, named in its prompt after the earlier rounds;
	// the words are the builder's (`l17b3-facts.md` §4.2), the Hypothesizer's own.
	it('⛔ RED FIRST — L17b3 (D89): it names the recorded conversation of the rejected unit and of each unit the recurrence names, a file in its copy; and says where none was written', () => {
		const args = {
			rejectedUnit: { id: 'pwu_ver', title: 'Verification' },
			recurrence: [{ id: 'obs_1', statement: 'The standard-input mode fails again, as it did in the round before.' }],
			narrative: [],
			earlier: []
		};
		const HEADING = 'The recorded conversations of these units’ work, as the Governed Stream recorded them, each a file in your copy of the workspace:';
		const prompt = unstickingPrompt({
			...args,
			recordFiles: [
				{ unitId: 'pwu_ver', title: 'Verification', file: '.jpwb/record/verification--pwu_ver.md' },
				{ unitId: 'pwu_src', title: 'Source', file: '.jpwb/record/source--pwu_src.md' }
			]
		});
		for (const part of [
			'- pwu_ver "Verification": .jpwb/record/verification--pwu_ver.md',
			`${HEADING}\n- pwu_ver "Verification": .jpwb/record/verification--pwu_ver.md\n- pwu_src "Source": .jpwb/record/source--pwu_src.md\n\nReply with ONE JSON object`
		])
			expect(prompt, `the prompt does not name the record’s files: ${part}`).toContain(part);
		expect(unstickingPrompt({ ...args, recordFiles: [] }), 'a prompt given no record file does not say none was written').toContain(`${HEADING}\n- (none recorded)`);
	});

	it('⛔ RED FIRST — the answer’s questions and facts are read, each fact with its source; an answer that is not one JSON object is not read', () => {
		expect(
			readStepBack(
				JSON.stringify({
					questions: [{ reconsider: 'the reader', question: 'What does the reader assume about a pipe?' }],
					facts: [{ fact: 'The reader calls fstat first.', source: 'src/reader.ts' }]
				})
			),
			'the step-back is not read whole'
		).toEqual({
			ok: true,
			stepBack: {
				questions: [{ reconsider: 'the reader', question: 'What does the reader assume about a pipe?' }],
				facts: [{ fact: 'The reader calls fstat first.', source: 'src/reader.ts' }]
			}
		});
		expect(readStepBack('Try reading in chunks.'), 'prose was read as a step-back').toEqual({ ok: false, why: 'the answer does not parse as one JSON object' });
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17b7b — design D99 (`REG-D-209` (1); `REG-F-704`; the lead's rulings in `l17b4-facts.md` §86) — THE STEP-BACK READ
// FROM INSIDE THE EXECUTOR'S ENVELOPE, as Pi gives every answer, by the same one definition as the Hypothesizer's diagnosis. No step-back has been
// recorded in a measurement, so its envelope is the form's own (`STEP_BACK_FORM`) inside the executor's.
describe('⭐⭐ L17b7b (D99) — the step-back read from inside the executor’s envelope', () => {
	const STEP_BACK = {
		questions: [{ reconsider: 'the reader', question: 'What does the reader assume about a pipe?' }],
		facts: [{ fact: 'The reader calls fstat first.', source: 'src/reader.ts' }]
	};
	/** The executor's envelope around a work product, its rationale an account (`EXECUTION_CONTRACT_PROMPT`'s form). */
	const envelope = (workProduct: unknown): string =>
		JSON.stringify({ workProduct, rationale: { rationale: 'An account.', assumptions: [], limitations: [], residualUncertainty: [] } });

	it('⛔ RED FIRST — L17b7b (D99): a step-back in the executor’s envelope is read, its questions and its facts, each fact with its source; one whose work product is not one JSON object is not read, the reason naming the work product', () => {
		expect.soft(readStepBack(envelope(STEP_BACK)), 'the step-back is not read from inside its envelope').toEqual({ ok: true, stepBack: STEP_BACK });
		expect
			.soft(readStepBack(envelope('Try reading in chunks.')), 'a work product that does not parse was read, or its reason is not the work product’s')
			.toEqual({ ok: false, why: 'the answer’s work product does not parse as one JSON object' });
	});

	it('⭑ CONTROL — L17b7b (D99): a step-back with no envelope reads as today, bare and fenced', () => {
		expect.soft(readStepBack(JSON.stringify(STEP_BACK)), 'a bare step-back does not read as today').toEqual({ ok: true, stepBack: STEP_BACK });
		expect
			.soft(readStepBack(['```json', JSON.stringify(STEP_BACK), '```'].join('\n')), 'a fenced bare step-back does not read as today')
			.toEqual({ ok: true, stepBack: STEP_BACK });
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17b7b — the lead's §90 ruling 2 (`REG-F-691`'s rule; `l17b4-facts.md` §89.4) — A STEP-BACK OF ANOTHER SHAPE IS READ,
// NEVER A THROW: the two shape guards of the step-back's one definition (`stepBackOf`, one line), which both readers stand on. At the stage
// (`readStepBack`) a throw would come inside the helper's parse, so the part would be recorded as the helper's failure, its answer, its exchange and its
// commands lost; in a successor's turn it would throw out of the turn. Each read is settled first, a throw kept as its words.
// ⭑ The code already holds each guard, so each test is green at the staged code, and its red is its mutant's, observed.
describe('⭐⭐ L17b7b (the lead’s §90 ruling 2) — a step-back of another shape is read, never a throw', () => {
	/** The executor's envelope around a work product, its rationale an account (`EXECUTION_CONTRACT_PROMPT`'s form). */
	const envelope = (workProduct: unknown): string =>
		JSON.stringify({ workProduct, rationale: { rationale: 'An account.', assumptions: [], limitations: [], residualUncertainty: [] } });
	/** The reader's result, or its throw as words. */
	const settled = (answer: string): unknown => {
		try {
			return readStepBack(answer);
		} catch (e) {
			return { threw: String(e) };
		}
	};
	const FACT = { fact: 'The reader calls fstat first.', source: 'src/reader.ts' };

	it('⛔ RED FIRST — L17b7b (the lead’s §90 ruling 2): a step-back with no list of questions is read with none, its facts as they are', () => {
		expect(settled(envelope({ facts: [FACT] })), 'a step-back with no questions is not read with none').toEqual({ ok: true, stepBack: { questions: [], facts: [FACT] } });
	});

	it('⛔ RED FIRST — L17b7b (the lead’s §90 ruling 2): a null among a step-back’s facts is read as a fact with no words and no source, the others as they are', () => {
		expect(settled(envelope({ questions: [], facts: [null, FACT] })), 'a null among the facts is not read as an empty one').toEqual({
			ok: true,
			stepBack: { questions: [], facts: [{ fact: '', source: '' }, FACT] }
		});
	});
});
