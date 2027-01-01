// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2027-01-01 (`REG-D-240` (11)) — ANOTHER PROGRAM RECORDS SOMETHING WHILE AN ACT READS THE RECORD.
// More than one program can have the store open. What the other records can land between any two readings that an act makes before its batch, also between two
// that no await parts, so an act is pressed here once for each of those places. ⚠ It cannot land after an act's own batch here: the store holds it already.
import type { DomainEvent } from '@janumipwb/rph-contracts';
import { vi } from 'vitest';
import { getEngine } from '../workbench.js';
import { recordOf } from './person-record.testing.js';

/** What one press answered, and what it recorded. */
interface Pressed<T> {
	readonly answer: T;
	readonly events: readonly DomainEvent[];
}

/**
 * Has `other` recorded, and presses an act once for each place that `other` can take among the act's readings: of each press the first readings find the
 * record as it was before `other`, and the later ones as it is after. The first press finds it after in all of its readings, the last before in all of them.
 * Only the readings that `other` changes are counted: of the log, and of the objects it wrote.
 */
export async function pressedAtEachReading<T>(other: () => unknown, press: () => Promise<T>): Promise<readonly Pressed<T>[]> {
	const engine = getEngine();
	const [loadObject, readAllEvents] = [engine.loadObject.bind(engine), engine.readAllEvents.bind(engine)];
	const before = await recordOf(engine);
	await other();
	const changed = new Set(readAllEvents().slice(before.events.length).map(({ aggregateId }) => aggregateId));
	const pressed: Pressed<T>[] = [];
	for (let early = 0; ; early += 1) {
		let made = 0;
		const isEarly = () => made++ < early;
		const recorded = readAllEvents().length;
		const readings = [
			vi.spyOn(engine, 'loadObject').mockImplementation((id) => changed.has(id) && isEarly() ? before.objects.get(id) : loadObject(id)),
			vi.spyOn(engine, 'readAllEvents').mockImplementation(() => isEarly() ? [...before.events] : readAllEvents())
		];
		try {
			pressed.push({ answer: await press(), events: readAllEvents().slice(recorded) });
		} finally {
			for (const reading of readings) reading.mockRestore();
		}
		if (made <= early) return pressed;
	}
}
