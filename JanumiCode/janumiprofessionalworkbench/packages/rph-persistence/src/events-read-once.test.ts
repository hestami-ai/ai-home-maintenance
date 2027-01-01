// `JAN-EXEC` Phase 7, package L17c-16 — design D114 (`REG-F-774`). The store keeps the committed events it has read, and reads later only what came after. What
// it answers is held against a second connection to the same file, which has kept nothing.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DomainEvent } from '@janumipwb/rph-contracts';
import type { CommitInput } from '@janumipwb/rph-ports';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createSqliteDriver, type SqlDriver } from './sql-driver.js';
import { SqliteStorageAdapter } from './sqlite-storage-adapter.js';

let minted = 0;
let dir: string;
const opened: SqliteStorageAdapter[] = [];

/** One act that records one event: a new intent, or the next revision of `aggregateId`. */
function act(aggregateId = `int_l17c16_${(minted += 1)}`, revision = 0, payload: unknown = { nothing: null, notes: [{ text: 'as recorded' }] }): CommitInput {
	const event: DomainEvent = {
		eventId: `evt_l17c16_${(minted += 1)}`,
		eventType: 'IntentCaptured',
		eventSchemaVersion: 1,
		aggregateType: 'INTENT',
		aggregateId,
		aggregateRevision: revision,
		occurredAt: '2026-12-25T00:00:00Z',
		recordedAt: '2026-12-25T00:00:00Z',
		actor: { actorId: 'u1', actorType: 'HUMAN', displayName: 'A' },
		correlationId: 'l17c16',
		payload
	};
	return {
		aggregateType: 'INTENT',
		aggregateId,
		objectType: 'INTENT',
		expectedRevision: revision === 0 ? undefined : revision - 1,
		newRevision: revision,
		newSemanticVersion: 1,
		currentState: { id: aggregateId, intentStatus: 'RAW' },
		events: [event],
		receipt: {
			commandId: `cmd_${event.eventId}`,
			idempotencyKey: `idem_${event.eventId}`,
			commandType: 'CaptureIntent',
			targetAggregateId: aggregateId,
			status: 'ACCEPTED',
			producedEventIds: [event.eventId]
		}
	};
}

/** A connection to the test's one store file, with each statement it compiles and the number of events it is handed. */
function open() {
	const driver = createSqliteDriver(join(dir, 'store.db'));
	const compiled: string[] = [];
	let handed = 0;
	const noting: SqlDriver = {
		...driver,
		prepare: (sql) => {
			compiled.push(sql);
			const statement = driver.prepare(sql);
			return {
				run: (...told) => statement.run(...told),
				get: (...told) => statement.get(...told),
				all: (...told) => {
					const rows = statement.all(...told);
					if (sql.includes('FROM domain_events')) handed += rows.length;
					return rows;
				}
			};
		}
	};
	const store = new SqliteStorageAdapter({ driver: noting });
	opened.push(store);
	return { store, compiled, eventsHanded: () => handed };
}
/** The record as a connection reads it that has kept nothing. */
const recorded = () => open().store.readAllEvents();

beforeEach(() => {
	dir = mkdtempSync(join(tmpdir(), 'rph-l17c16-'));
});
afterEach(() => {
	for (const store of opened.splice(0)) store.close();
	rmSync(dir, { recursive: true, force: true });
});

describe('L17c-16 (D114): the store keeps the events it has read', () => {
	it('red first: a later reading is handed only what was recorded since the last one', () => {
		const { store, eventsHanded } = open();
		store.commit(act());
		store.commit(act());
		expect(store.readAllEvents()).toHaveLength(2);
		expect(eventsHanded()).toBe(2);
		expect(store.readAllEvents()).toHaveLength(2);
		expect(eventsHanded()).toBe(2);
		store.commit(act());
		expect(store.readAllEvents()).toEqual(recorded());
		expect(eventsHanded()).toBe(3);
	});

	it('what another connection recorded since is read too, in the order of recording', () => {
		const { store } = open();
		const { store: other } = open();
		store.commit(act());
		store.readAllEvents();
		other.commit(act());
		store.commit(act());
		other.commit(act());
		expect(store.readAllEvents()).toHaveLength(4);
		expect(store.readAllEvents()).toEqual(recorded());
	});

	it('within one read transaction the record stands as it did when the transaction began', () => {
		const { store } = open();
		const { store: other } = open();
		store.commit(act());
		store.readTransaction(() => {
			expect(store.readAllEvents()).toHaveLength(1);
			other.commit(act());
			expect(store.readAllEvents()).toHaveLength(1);
		});
		expect(store.readAllEvents()).toEqual(recorded());
		expect(store.readAllEvents()).toHaveLength(2);
	});

	// The places of a rolled-back batch are given out again: with one act fewer than the batch the last place read stays empty, with as many or more it holds another event.
	it.each([0, 1, 2, 3])('a batch of two that was read and then rolled back leaves nothing behind, with %i recorded after it', (after) => {
		const { store } = open();
		store.commit(act());
		store.readAllEvents();
		expect(() =>
			store.transaction(() => {
				store.commit(act());
				store.commit(act());
				expect(store.readAllEvents()).toHaveLength(3);
				throw new Error('the batch is refused');
			})
		).toThrow('the batch is refused');
		for (let i = 0; i < after; i += 1) store.commit(act());
		expect(store.readAllEvents()).toHaveLength(1 + after);
		expect(store.readAllEvents()).toEqual(recorded());
	});

	// The first form of this code told a rolled-back batch by the ID of the last event it had read. That ID stands at the same place again here.
	it('red first: an act of a rolled-back batch that is tried again unchanged stands where it is recorded now, after what came between', () => {
		const { store } = open();
		const again = act();
		expect(() =>
			store.transaction(() => {
				store.commit(act());
				store.commit(again);
				expect(store.readAllEvents()).toHaveLength(2);
				throw new Error('the batch is refused');
			})
		).toThrow('the batch is refused');
		const between = act();
		store.commit(between);
		store.commit(again);
		expect(store.readAllEvents().map((e) => e.aggregateId)).toEqual([between.aggregateId, again.aggregateId]);
		expect(store.readAllEvents()).toEqual(recorded());
	});

	it('a part of a batch that is rolled back by itself leaves nothing behind in the batch, which goes on', () => {
		const { store } = open();
		const [first, dropped, last] = [act(), act(), act()];
		store.transaction(() => {
			store.commit(first);
			expect(() =>
				store.transaction(() => {
					store.commit(dropped);
					expect(store.readAllEvents()).toHaveLength(2);
					throw new Error('this part is refused');
				})
			).toThrow('this part is refused');
			expect(store.readAllEvents().map((e) => e.aggregateId)).toEqual([first.aggregateId]);
			store.commit(last);
			expect(store.readAllEvents().map((e) => e.aggregateId)).toEqual([first.aggregateId, last.aggregateId]);
		});
		expect(store.readAllEvents()).toEqual(recorded());
	});

	it('inside a batch only what the batch itself recorded is read again', () => {
		const { store, eventsHanded } = open();
		store.commit(act());
		store.commit(act());
		store.readAllEvents();
		store.transaction(() => {
			store.commit(act());
			expect(store.readAllEvents()).toHaveLength(3);
			expect(store.readAllEvents()).toHaveLength(3);
		});
		expect(eventsHanded()).toBe(2 + 1 + 1);
		expect(store.readAllEvents()).toHaveLength(3);
		expect(store.readAllEvents()).toHaveLength(3);
		expect(eventsHanded()).toBe(2 + 1 + 1 + 1);
	});

	it('each caller is given a list of its own, which a later reading does not change', () => {
		const { store } = open();
		store.commit(act());
		store.commit(act());
		const first = store.readAllEvents();
		first.reverse().pop();
		store.commit(act());
		expect(store.readAllEvents()).toEqual(recorded());
		expect(first).toHaveLength(1);
	});

	it('red first: nobody can change a recorded event, what it holds, or a list in it', () => {
		const { store } = open();
		store.commit(act());
		const event = store.readAllEvents()[0]!;
		const { notes } = event.payload as { notes: { text: string }[] };
		expect(() => Object.assign(event, { eventType: 'IntentRatified' })).toThrow(TypeError);
		expect(() => notes.push({ text: 'added' })).toThrow(TypeError);
		expect(() => Object.assign(notes[0]!, { text: 'changed' })).toThrow(TypeError);
		expect(store.readAllEvents()).toEqual(recorded());
	});

	it('red first: an event is read and held fast however deep it is nested', () => {
		const { store } = open();
		store.commit(act());
		// As a program with more room for its calls can write it: this one could not.
		const depth = 100_000;
		const raw = createSqliteDriver(join(dir, 'store.db'));
		raw.prepare('UPDATE domain_events SET payload = ?').run(`{"payload":${'['.repeat(depth)}${']'.repeat(depth)}}`);
		raw.close();
		const [event] = store.readAllEvents();
		let innermost = event!.payload as unknown[];
		for (let i = 1; i < depth; i += 1) innermost = innermost[0] as unknown[];
		expect(innermost).toEqual([]);
		expect(Object.isFrozen(innermost)).toBe(true);
	});

	it('an event that holds very many things is read like any other', () => {
		const { store } = open();
		const ids = Array.from({ length: 200_000 }, (_, i) => `pwu_${i}`);
		store.commit(act(undefined, 0, { ids }));
		expect((store.readAllEvents()[0]!.payload as { ids: string[] }).ids).toHaveLength(200_000);
	});

	it('a closed store answers nothing, whatever it had read', () => {
		const { store } = open();
		const told = act();
		store.commit(told);
		store.readAllEvents();
		store.loadObject(told.aggregateId);
		store.close();
		expect(() => store.readAllEvents()).toThrow('The database connection is not open');
		expect(() => store.loadObject(told.aggregateId)).toThrow('The database connection is not open');
	});
});

describe('L17c-16 (D114): the statement that loads one object', () => {
	it('red first: is compiled once, and answers what stands when it is asked', () => {
		const { store, compiled } = open();
		const { store: other } = open();
		const [one, two] = [act(), act()];
		store.commit(one);
		store.commit(two);
		expect(store.loadObject(one.aggregateId)?.revision).toBe(0);
		const before = compiled.length;
		expect(store.loadObject(two.aggregateId)?.state).toEqual({ id: two.aggregateId, intentStatus: 'RAW' });
		other.commit(act(one.aggregateId, 1));
		expect(store.loadObject(one.aggregateId)?.revision).toBe(1);
		expect(store.loadObject('int_none')).toBeUndefined();
		expect(compiled).toHaveLength(before);
	});
});
