// JAN-EXEC Phase 7 D79 (L17c-7): the canonical record of a person's Decision — what the performed step keeps, and what its readers accept as one.
import { describe, expect, it } from 'vitest';
import { decisionTextsOf, readPersonDecisionRecord, residualRisksOf, withResidualRisks, writePersonDecisionRecord } from './person-decision-record.js';

const pin = { artifactId: 'art_1', semanticVersion: 2, contentHash: 'sha256:' + 'a'.repeat(64) };
const first = {
	schemaVersion: 1, undertakingId: 'und_1', pwuId: 'pwu_1', planId: 'plan_1', stepId: 'step_1', executionAttemptId: 'attempt_1',
	attemptKey: 'step_1#1', decisionId: 'dec_1', candidate: { baselineId: 'base_1', versions: [1, 2], none: null, final: false }, delivery: pin
};
const second = { ...first, schemaVersion: 2, supportingProducts: [{ ...pin, artifactId: 'art_2' }, { ...pin, artifactId: 'art_3' }] };
const without = (record: object, field: string) => Object.fromEntries(Object.entries(record).filter(([key]) => key !== field));
/** An array, and a record, that name themselves. */
const loop: unknown[] = [];
loop.push(loop);
const ring: Record<string, unknown> = {};
ring.ring = ring;
const shared = { kept: 1 };

describe('D79 — the canonical record of a person’s Decision', () => {
	it.each([
		['the first form', first],
		['the second form, with its supporting work', second],
		['the second form with no supporting work', { ...second, supportingProducts: [] }],
		['an attempt after the ninth', { ...first, attemptKey: 'step_1#10' }],
		['a record with no prototype', Object.assign(Object.create(null) as object, first)],
		['a candidate that names one value twice', { ...first, candidate: { one: shared, two: shared, list: [shared, [shared]] } }]
	])('reads %s as it is, and writes it back the same', (_name, record) => {
		expect(readPersonDecisionRecord(record)).toEqual(record);
		const written = writePersonDecisionRecord(record as never);
		expect(JSON.parse(written)).toEqual(JSON.parse(JSON.stringify(record)));
		expect(written).toBe(writePersonDecisionRecord(JSON.parse(written) as never));
	});

	it('writes the keys in one order', () => {
		const turned = Object.fromEntries(Object.entries(second).reverse());
		expect(writePersonDecisionRecord(turned as never)).toBe(writePersonDecisionRecord(second as never));
		expect(writePersonDecisionRecord(second as never).slice(0, 13)).toBe('{"attemptKey"');
	});

	const refused: readonly (readonly [string, unknown])[] = [
		['nothing', undefined],
		['null', null],
		['a text', JSON.stringify(first)],
		['a list', [first]],
		['an instance of a class', Object.assign(new (class Kept {})(), first)],
		['another form', { ...second, schemaVersion: 3 }],
		['the form’s number as a text', { ...second, schemaVersion: '2' }],
		['one field more', { ...first, note: 'x' }],
		['another field in place of one', { ...without(first, 'planId'), note: 'x' }],
		['the first form with supporting work', { ...first, supportingProducts: [] }],
		['the second form without it', without(second, 'supportingProducts')],
		...['undertakingId', 'pwuId', 'planId', 'stepId', 'executionAttemptId', 'decisionId'].flatMap((field) => [
			[`an empty ${field}`, { ...first, [field]: '', ...(field === 'stepId' ? { attemptKey: '#1' } : {}) }],
			[`${field} with a space around it`, { ...first, [field]: 'x ', ...(field === 'stepId' ? { attemptKey: 'x #1' } : {}) }]
		] as const),
		['an ID that is no text', { ...first, planId: ['plan_1'] }],
		['an attempt of no text', { ...first, attemptKey: ['step_1#1'] }],
		['an attempt of another step', { ...first, attemptKey: 'step_2#1' }],
		['an attempt with no number', { ...first, attemptKey: 'step_1#' }],
		['attempt zero', { ...first, attemptKey: 'step_1#0' }],
		['an attempt that starts with zero', { ...first, attemptKey: 'step_1#01' }],
		['an attempt with more after its number', { ...first, attemptKey: 'step_1#1x' }],
		['a candidate that is no record', { ...first, candidate: 'base_1' }],
		['a candidate with a fraction', { ...first, candidate: { version: 1.5 } }],
		['a candidate with no value at a key', { ...first, candidate: { version: undefined } }],
		['a candidate with a date', { ...first, candidate: { at: new Date(0) } }],
		['a candidate whose list has a fraction', { ...first, candidate: { versions: [1, 1.5] } }],
		['a candidate whose list has a gap', { ...first, candidate: { versions: Object.assign([], { 1: 1 }) } }],
		['a candidate whose list has a name on it', { ...first, candidate: { versions: Object.assign([1], { note: 'x' }) } }],
		['a candidate whose list holds itself', { ...first, candidate: { loop } }],
		['a candidate that holds itself', { ...first, candidate: ring }],
		['a delivery that is no record', { ...first, delivery: 'art_1' }],
		['a delivery with one field more', { ...first, delivery: { ...pin, note: 'x' } }],
		['a delivery with an empty ID', { ...first, delivery: { ...pin, artifactId: '' } }],
		['a delivery’s version as a text', { ...first, delivery: { ...pin, semanticVersion: '2' } }],
		['a delivery’s version zero', { ...first, delivery: { ...pin, semanticVersion: 0 } }],
		['a delivery’s version with a fraction', { ...first, delivery: { ...pin, semanticVersion: 1.5 } }],
		['a delivery’s hash in a list', { ...first, delivery: { ...pin, contentHash: [pin.contentHash] } }],
		['a delivery’s hash of another form', { ...first, delivery: { ...pin, contentHash: pin.contentHash.toUpperCase() } }],
		['supporting work that is a record', { ...second, supportingProducts: { length: 0 } }],
		['supporting work that is a run of bytes', { ...second, supportingProducts: new Uint8Array() }],
		['a list of supporting work with a name on it', { ...second, supportingProducts: Object.assign([...second.supportingProducts], { note: 'x' }) }],
		['supporting work that is no record', { ...second, supportingProducts: ['art_2'] }],
		['supporting work with one field more', { ...second, supportingProducts: [{ ...pin, note: 'x' }] }],
		['supporting work with an empty ID', { ...second, supportingProducts: [{ ...pin, artifactId: '' }] }],
		['supporting work’s version as a text', { ...second, supportingProducts: [{ ...pin, semanticVersion: '2' }] }],
		['supporting work’s version zero', { ...second, supportingProducts: [{ ...pin, semanticVersion: 0 }] }],
		['supporting work’s version with a fraction', { ...second, supportingProducts: [{ ...pin, semanticVersion: 1.5 }] }],
		['supporting work’s hash in a list', { ...second, supportingProducts: [{ ...pin, contentHash: [pin.contentHash] }] }],
		['supporting work’s hash of another form', { ...second, supportingProducts: [{ ...pin, contentHash: 'a'.repeat(64) }] }],
		['one supporting work named twice', { ...second, supportingProducts: [pin, { ...pin, semanticVersion: 3 }] }]
	];
	it.each(refused)('does not read %s as one', (_name, value) => {
		expect(readPersonDecisionRecord(value)).toBeUndefined();
	});

	it('refuses to write what it would not read', () => {
		expect(() => writePersonDecisionRecord({ ...first, planId: '' } as never)).toThrow(
			'The performed HUMAN Decision output is not a canonical D79 record.'
		);
	});
});

describe('D79 — a Decision’s residual risks, kept in its one recorded rationale', () => {
	it.each([
		['one line of risks', 'It holds.', 'None known.'],
		['risks of several paragraphs', 'It holds.\n\nIn full.', 'One.\n\nTwo.'],
		['risks that hold the heading themselves', 'It holds.', 'One.\n\nResidual risks\nTwo.']
	])('L17c-7 (red first): %s are read back as they were given, without the rationale', (_which, rationale, risks) => {
		const recorded = withResidualRisks(rationale, risks);
		expect(recorded).toBe(rationale + '\n\nResidual risks\n' + risks);
		expect(residualRisksOf(recorded)).toBe(risks);
		expect(decisionTextsOf(recorded)).toEqual({ reason: rationale, residualRisks: risks });
	});

	it('L17c-7: a rationale that names none has none', () => {
		expect(residualRisksOf('It holds. Residual risks are for others to judge.')).toBe('');
		expect(decisionTextsOf('It holds. Residual risks are for others to judge.'))
			.toEqual({ reason: 'It holds. Residual risks are for others to judge.', residualRisks: '' });
	});
});
