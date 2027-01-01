/**
 * One recorded fact of a run archive changed at a time (JAN-EXEC Phase 7, package L17c-7): the edits the tests of the archive's readers compose.
 * Each takes the archive's rows and gives new ones. An edit that finds nothing to change throws, so no case can pass because its change never
 * happened. A changed order numbers the events again, and an object keeps the event that first wrote it.
 */
import type { StoreRows, StoredContent, StoredEvent, StoredObject } from '../scripts/phase7/run-report-core.js';

export type RowsEdit = (rows: StoreRows) => StoreRows;
type Fields = Readonly<Record<string, unknown>>;
/** One event of the archive: its type, the record it is on and, where that record has several of the type, which one its payload shows. */
export type Which = readonly [eventType: string, aggregateId: string, where?: (payload: Fields) => boolean];
export type Side = 'before' | 'after';

/** The fields with a value: an archive leaves an absent one out. */
const present = (fields: Fields): Record<string, unknown> => Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));

export function eventAt(rows: StoreRows, [eventType, aggregateId, where]: Which): StoredEvent {
	const found = rows.events.filter((row) => row.eventType === eventType && row.aggregateId === aggregateId && (where?.(row.payload) ?? true));
	if (found.length !== 1) throw new Error(`The archive has ${found.length} ${eventType} of ${aggregateId}, not one`);
	return found[0]!;
}

export function stateOf(rows: StoreRows, id: string): Fields {
	const found = rows.objects.filter((row) => row.id === id);
	if (found.length !== 1) throw new Error(`The archive has ${found.length} objects ${id}, not one`);
	return found[0]!.state;
}

export const allOf = (...edits: readonly RowsEdit[]): RowsEdit => (rows) => edits.reduce((now, edit) => edit(now), rows);

/** Change the event itself: its ID, its actor, its type, the record it is on. */
export const onEvent = (which: Which, change: { readonly [Field in keyof StoredEvent]?: unknown }): RowsEdit => (rows) => {
	const changed = eventAt(rows, which);
	return { ...rows, events: rows.events.map((row) => row === changed ? present({ ...row, ...change }) as unknown as StoredEvent : row) };
};

/** Change fields of what the event recorded. */
export const onPayload = (which: Which, change: Fields): RowsEdit => (rows) =>
	onEvent(which, { payload: present({ ...eventAt(rows, which).payload, ...change }) })(rows);

export const withoutEvent = (which: Which): RowsEdit => (rows) => {
	const gone = eventAt(rows, which);
	return { ...rows, events: rows.events.filter((row) => row !== gone) };
};

export const onObject = (id: string, change: Partial<StoredObject>): RowsEdit => (rows) => {
	stateOf(rows, id);
	return { ...rows, objects: rows.objects.map((row) => row.id === id ? { ...row, ...change } : row) };
};

export const onState = (id: string, change: Fields): RowsEdit => (rows) => onObject(id, { state: present({ ...stateOf(rows, id), ...change }) })(rows);

export const withoutObject = (id: string): RowsEdit => (rows) => {
	stateOf(rows, id);
	return { ...rows, objects: rows.objects.filter((row) => row.id !== id) };
};

export const withObject = (added: StoredObject): RowsEdit => (rows) => ({ ...rows, objects: [...rows.objects, added] });

/** Change the content an Artifact's object points to. */
export const onContent = (artifactId: string, change: Fields): RowsEdit => (rows) => {
	const { storageKey } = stateOf(rows, artifactId);
	return { ...rows, content: (rows.content ?? []).map((row) => row.storageKey === storageKey ? { ...row, ...change } as StoredContent : row) };
};

/** One fact of an Artifact, the same in its recording and in its object. */
export const onArtifact = (id: string, change: Fields): RowsEdit => allOf(onPayload(['ArtifactRecorded', id], change), onState(id, change));

const renumbered = (rows: StoreRows, events: readonly StoredEvent[]): StoreRows => {
	const now = new Map(events.map((row, index) => [row.sequence, index + 1]));
	return { ...rows, events: events.map((row, index) => ({ ...row, sequence: index + 1 })),
		objects: rows.objects.map((row) => ({ ...row, firstSequence: now.get(row.firstSequence) ?? row.firstSequence })) };
};
const placed = (events: readonly StoredEvent[], row: StoredEvent, side: Side, beside: StoredEvent) => {
	const at = events.indexOf(beside) + (side === 'before' ? 0 : 1);
	return [...events.slice(0, at), row, ...events.slice(at)];
};

/** The same events, one of them recorded earlier or later than it was. */
export const moved = (which: Which, side: Side, beside: Which): RowsEdit => (rows) => {
	const row = eventAt(rows, which);
	const other = eventAt(rows, beside);
	return renumbered(rows, placed(rows.events.filter((entry) => entry !== row), row, side, other));
};

type Added = Pick<StoredEvent, 'eventType' | 'aggregateType' | 'aggregateId' | 'payload'> & Partial<StoredEvent>;
/** One event more, with its own ID and place. */
export const added = (event: Added, side: Side, beside: Which): RowsEdit => (rows) => renumbered(rows, placed(rows.events,
	{ eventId: 'evt_added_' + rows.events.length, commandId: null, ...event, sequence: -1 - rows.events.length }, side, eventAt(rows, beside)));
