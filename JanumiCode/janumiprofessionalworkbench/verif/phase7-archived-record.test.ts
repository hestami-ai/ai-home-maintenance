/**
 * Which of its records an archive vouches for (JAN-EXEC Phase 7, package L17c-7, design D79, its amendment of 2027-01-01): an event whose row and whose own text
 * say the same of it, and whose text is what its contracts allow on a record of that kind; and an object whose row and whose state say the same of its ID, its
 * kind and its version. A run report reads no archive that holds another: `phase7-person-proof.test.ts` drives its refusal, and
 * `phase7-run-report.store.test.ts` holds the same rule against every record that the product wrote in a run.
 */
import { EVENTS, ProfessionalWorkObjectTypeSchema } from '@janumipwb/rph-contracts';
import { describe, expect, it } from 'vitest';
import { archivedEvent, archivedState, kindOf, type EventRow, type ObjectRow } from '../scripts/phase7/archived-record.js';

type Fields = Readonly<Record<string, unknown>>;
const WHOLE = {
	eventId: 'evt_1', eventType: 'AssuranceCriterionEvaluated', eventSchemaVersion: 1, aggregateType: 'ASSURANCE_ASSESSMENT', aggregateId: 'asm_1', aggregateRevision: 4,
	occurredAt: '2026-10-11T00:03:00.000Z', recordedAt: '2026-10-11T00:03:01.000Z', actor: { actorId: 'local-sponsor', actorType: 'HUMAN', displayName: 'Fixture sponsor' },
	correlationId: 'ui', causationId: 'evt_0', commandId: 'cmd_1', payload: { assessmentId: 'asm_1', criterionId: 'BP-01', result: 'MET' }
};
/** The row of the store that bears this event, which says the same of it. */
const rowOf = (event: Fields) => ({
	event_id: event.eventId, event_type: event.eventType, aggregate_type: event.aggregateType, aggregate_id: event.aggregateId, aggregate_revision: event.aggregateRevision,
	correlation_id: event.correlationId, causation_id: event.causationId ?? null, command_id: event.commandId ?? null, occurred_at: event.occurredAt, recorded_at: event.recordedAt,
	payload: JSON.stringify(event)
}) as EventRow;
/** The event that the archive vouches for where its row says this of it, and its text does not. */
const rowSays = (row: Partial<Record<keyof EventRow, unknown>>, event: Fields = WHOLE) => archivedEvent({ ...rowOf(event), ...row } as EventRow);
/** The same where its text says this, and its row says it too wherever it has a column for it. */
const bothSay = (text: Fields) => rowSays({}, { ...WHOLE, ...text });
const without = (...fields: readonly (keyof typeof WHOLE)[]): Fields => Object.fromEntries(Object.entries(WHOLE).filter(([field]) => !fields.includes(field as keyof typeof WHOLE)));

describe('L17c-7 which of its events an archive vouches for', () => {
	it('L17c-7: one that is whole, with a cause and a command or with neither', () => {
		expect(bothSay({})).toEqual(WHOLE);
		expect(rowSays({}, without('causationId', 'commandId'))).toEqual(without('causationId', 'commandId'));
	});

	it.each<readonly [what: string, column: keyof EventRow, other: unknown]>([
		['ID', 'event_id', 'evt_2'], ['type', 'event_type', 'AssuranceEvaluatorSelected'], ['kind of record', 'aggregate_type', 'EVIDENCE'], ['record', 'aggregate_id', 'asm_2'],
		['revision', 'aggregate_revision', 5], ['correlation', 'correlation_id', 'ui-2'], ['cause', 'causation_id', 'evt_9'], ['command', 'command_id', 'cmd_2'],
		['time', 'occurred_at', '2026-10-11T00:04:00.000Z'], ['time of recording', 'recorded_at', '2026-10-11T00:04:00.000Z']
	])('L17c-7 (red first): none whose row gives it another %s than its own text does', (_what, column, other) => {
		expect(rowSays({ [column]: other })).toBeUndefined();
	});
	it.each<readonly [what: string, column: 'causation_id' | 'command_id', field: 'causationId' | 'commandId']>([
		['cause', 'causation_id', 'causationId'], ['command', 'command_id', 'commandId']
	])('L17c-7 (red first): none of which the row alone, or its text alone, names a %s', (_what, column, field) => {
		expect(rowSays({ [column]: null }), 'the text alone').toBeUndefined();
		expect(rowSays({ [column]: 'other' }, without(field)), 'the row alone').toBeUndefined();
	});

	it.each<readonly [what: string, event: Fields]>([
		['has no version', without('eventSchemaVersion')], ['names no actor', without('actor')],
		['names an actor of an unknown type', { ...WHOLE, actor: { ...WHOLE.actor, actorType: 'ROBOT' } }], ['says more than such a text may', { ...WHOLE, another: true }]
	])('L17c-7 (red first): none whose own text %s', (_what, event) => {
		expect(rowSays({}, event)).toBeUndefined();
	});

	it.each<readonly [what: string, payload: unknown]>([
		['nothing', null], ['what no such act says', { ...WHOLE.payload, result: 'PERHAPS' }], ['too little', { assessmentId: 'asm_1' }], ['the same as a list', [WHOLE.payload]]
	])('L17c-7 (red first): none that says %s', (_what, payload) => {
		expect(bothSay({ payload })).toBeUndefined();
	});

	it.each(['FixtureRecorded', 'toString', '__proto__'])('L17c-7 (red first): none of the type %s, which has no contract', (eventType) => {
		expect(bothSay({ eventType })).toBeUndefined();
	});

	it('L17c-7 (red first): none that stands on a record of another kind than its type is for', () => {
		expect(bothSay({ aggregateType: 'EVIDENCE' })).toBeUndefined();
	});

	const NO_RECORD = [['nothing', 'null'], ['a list', '[]'], ['a number', '7'], ['a text cut short', '{"eventId":']] as const;
	it.each(NO_RECORD)('L17c-7 (red first): none whose own text is %s', (_what, payload) => {
		expect(rowSays({ payload })).toBeUndefined();
	});

	it('L17c-7: the kind of record that each event type is for is one that the store knows', () => {
		const unknown = Object.entries(EVENTS).filter(([, { aggregateType }]) => !ProfessionalWorkObjectTypeSchema.safeParse(kindOf(aggregateType)).success);
		expect(unknown.map(([eventType]) => eventType)).toEqual([]);
		expect(['AssuranceAssessment', 'PwuType', 'PROFESSIONAL_WORK_ARCHITECTURE'].map(kindOf)).toEqual(['ASSURANCE_ASSESSMENT', 'PWU_TYPE', 'PROFESSIONAL_WORK_ARCHITECTURE']);
	});

	const STATE = { id: 'clm_1', objectType: 'CLAIM', semanticVersion: 2, revision: 0, whatever: ['else', { it: 'says' }] };
	const stateOf = (row: Partial<Record<keyof ObjectRow, unknown>>, state: Fields = STATE) =>
		archivedState({ id: 'clm_1', objectType: 'CLAIM', semanticVersion: 2, state: JSON.stringify(state), ...row } as ObjectRow);
	it('L17c-7 (red first): an object whose row and state say the same of its ID, kind and version, whatever else its state says', () => {
		expect(stateOf({})).toEqual(STATE);
	});
	it.each([['ID', { id: 'clm_2' }], ['kind', { objectType: 'DECISION' }], ['version', { semanticVersion: 1 }]] as const)(
		'L17c-7 (red first): no object whose row and state give it another %s, or whose state gives it none', (_what, other) => {
			expect(stateOf(other), 'another').toBeUndefined();
			expect(stateOf({}, Object.fromEntries(Object.entries(STATE).filter(([field]) => !(field in other)))), 'none').toBeUndefined();
		});
	it.each(NO_RECORD)('L17c-7 (red first): no object whose state is %s', (_what, state) => {
		expect(stateOf({ state })).toBeUndefined();
	});
});
