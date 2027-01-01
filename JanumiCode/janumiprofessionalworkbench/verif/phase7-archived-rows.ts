/**
 * The record store of an archive that a test writes by hand (JAN-EXEC Phase 7, package L17c-7, design D79): each object and each event whole, and its row saying
 * the same of it, or the run report refuses the archive for that alone (`scripts/phase7/archived-record.ts`). A test gives what its own subject needs.
 */
import { EVENTS } from '@janumipwb/rph-contracts';
import type { createSqliteDriver } from '@janumipwb/rph-persistence';
import type { z } from 'zod';
import { kindOf } from '../scripts/phase7/archived-record.js';
import type { StoredEvent, StoredObject } from '../scripts/phase7/run-report-core.js';
import { wholeEvent } from './phase7-person-judgment.js';

type Driver = ReturnType<typeof createSqliteDriver>;
type Fields = Readonly<Record<string, unknown>>;
type Issue = z.core.$ZodIssue;

/** A text that a fixture leaves out, and the least value of each other form that a contract asks for. */
const TEXT = 'fixture';
const LEAST: Readonly<Record<string, unknown>> = { string: TEXT, number: 1, int: 1, boolean: false, array: [], object: {}, record: {} };

/** What fills the place that this issue names, where the fixture left it out or its text there has to be a time. */
function leastFor(issue: Issue, held: unknown, at: string): unknown {
	if (held === TEXT) return issue.code === 'invalid_format' && issue.format === 'datetime' ? at : undefined;
	if (held !== undefined) return undefined;
	if (issue.code === 'invalid_value') return issue.values[0];
	return issue.code === 'invalid_type' ? structuredClone(LEAST[issue.expected]) : undefined;
}

/** What a fixture says of something, with the least that its contract asks for besides. What the contract does not allow is an error of the fixture. */
export function completed(contract: z.ZodType, said: unknown, at: string): unknown {
	const whole = structuredClone(said);
	for (;;) {
		const issue = contract.safeParse(whole).error?.issues[0];
		if (issue === undefined) return whole;
		const holder = issue.path.slice(0, -1).reduce<unknown>((held, key) => (held as Record<PropertyKey, unknown>)[key], whole) as Record<PropertyKey, unknown>;
		const field = issue.path.at(-1);
		const least = field === undefined ? undefined : leastFor(issue, holder[field], at);
		if (least === undefined) throw new Error('The fixture says what its contract does not allow: ' + JSON.stringify(issue) + ' in ' + JSON.stringify(said));
		holder[field!] = least;
	}
}

/** The objects, each in a row that says the same of it as its state does. */
export function putObjects(store: Driver, objects: readonly Pick<StoredObject, 'id' | 'objectType' | 'state'>[], at: string): void {
	const put = store.prepare('INSERT INTO professional_work_objects ' +
		'(id, object_type, aggregate_type, revision, semantic_version, state, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)');
	for (const { id, objectType, state } of objects) {
		const whole = { id, objectType, revision: 1, semanticVersion: 1, ...state };
		put.run(id, objectType, objectType, whole.revision, whole.semanticVersion, JSON.stringify(whole), at, at);
	}
}

/** The events, each whole, in a row that says the same of it as its own text does. */
export function putEvents(store: Driver, events: readonly StoredEvent[], at: string): void {
	const put = store.prepare('INSERT INTO domain_events (event_id, event_type, aggregate_type, aggregate_id, aggregate_revision, correlation_id, ' +
		'causation_id, command_id, occurred_at, recorded_at, payload) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
	for (const { sequence, eventId, eventType, aggregateType, aggregateId, actor, commandId, correlationId, payload } of events) {
		const contract = EVENTS[eventType as keyof typeof EVENTS];
		const said: Fields = { eventId: eventId ?? `evt_${sequence}`, eventType, aggregateType: aggregateType || kindOf(contract.aggregateType), aggregateId,
			actor: actor ?? { actorId: 'fixture-actor', actorType: 'SERVICE' }, correlationId: correlationId ?? 'ui', ...(commandId === null ? {} : { commandId }),
			payload: completed(contract.payload, payload, at) };
		const event = wholeEvent(said, sequence, at);
		put.run(event.eventId, eventType, event.aggregateType, aggregateId, sequence, event.correlationId, event.causationId ?? null, event.commandId ?? null, at, at,
			JSON.stringify(event));
	}
}
