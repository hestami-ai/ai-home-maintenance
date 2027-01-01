/**
 * What an archive vouches for (JAN-EXEC Phase 7, package L17c-7, design D79, its amendment of 2027-01-01). The store keeps an event twice, as the columns of its
 * row and as its own whole text, and the ID, the kind and the version of an object twice, in its row and in its state. The archive vouches for a record where the
 * two say the same of it, and for an event where its text, and what it says in it, are also what their contracts allow on a record of that kind. The run report
 * reads no archive that holds another: a report that asked this of single records always found one more that it had not asked about.
 */
import { DomainEventSchema, EVENTS, type DomainEvent } from '@janumipwb/rph-contracts';

type Fields = Readonly<Record<string, unknown>>;

/** One row of `domain_events`, in the store's own names. */
export interface EventRow {
	readonly event_id: string;
	readonly event_type: string;
	readonly aggregate_type: string;
	readonly aggregate_id: string;
	readonly aggregate_revision: number;
	readonly correlation_id: string;
	readonly causation_id: string | null;
	readonly command_id: string | null;
	readonly occurred_at: string;
	readonly recorded_at: string;
	/** The event's own text, whole. */
	readonly payload: string;
}

/** Each field of an event's text that its row has a column for. */
const EVENT_SAYS_TWICE: readonly (readonly [column: keyof EventRow, field: keyof DomainEvent])[] = [
	['event_id', 'eventId'], ['event_type', 'eventType'], ['aggregate_type', 'aggregateType'], ['aggregate_id', 'aggregateId'],
	['aggregate_revision', 'aggregateRevision'], ['correlation_id', 'correlationId'], ['causation_id', 'causationId'], ['command_id', 'commandId'],
	['occurred_at', 'occurredAt'], ['recorded_at', 'recordedAt']
];

/**
 * One row of `professional_work_objects`, in the names that the object's state has for the same. ⛔ Its revision is not among them: the kernel writes a newly
 * requested assessment with revision 1 in its row and 0 in its state (`REG-F-782`), and an archive made before the assessment's next act is an honest one.
 */
export interface ObjectRow {
	readonly id: string;
	readonly objectType: string;
	readonly semanticVersion: number;
	readonly state: string;
}
const OBJECT_SAYS_TWICE = ['id', 'objectType', 'semanticVersion'] as const;

/** The record that a text of the store holds, where it holds one. */
function recordIn(text: string): Fields | undefined {
	let held: unknown;
	try {
		held = JSON.parse(text);
	} catch {
		return undefined;
	}
	return typeof held === 'object' && held !== null && !Array.isArray(held) ? (held as Fields) : undefined;
}

/** The store's name of a kind of record. The contracts write it in two ways: `PwuType`, and as the store does. */
export const kindOf = (name: string): string => name.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase();

/** The event that this row bears, where the archive vouches for it. */
export function archivedEvent(row: EventRow): DomainEvent | undefined {
	const text = recordIn(row.payload);
	if (text === undefined || EVENT_SAYS_TWICE.some(([column, field]) => row[column] !== (text[field] ?? null))) return undefined;
	const event = DomainEventSchema.safeParse(text).data;
	if (event === undefined || !Object.hasOwn(EVENTS, event.eventType)) return undefined;
	const { aggregateType, payload } = EVENTS[event.eventType as keyof typeof EVENTS];
	return kindOf(aggregateType) === event.aggregateType && payload.safeParse(event.payload).success ? event : undefined;
}

/**
 * The state of the object that this row bears, where the archive vouches for it. What else the state says is not held against the contract of its kind: a later
 * kernel may give an object a new field, and the archives from before it stay readable.
 */
export function archivedState(row: ObjectRow): Fields | undefined {
	const state = recordIn(row.state);
	return state !== undefined && OBJECT_SAYS_TWICE.every((field) => row[field] === state[field]) ? state : undefined;
}
