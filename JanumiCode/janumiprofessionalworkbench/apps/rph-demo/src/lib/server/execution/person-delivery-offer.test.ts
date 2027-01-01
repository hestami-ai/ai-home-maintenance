// JAN-EXEC Phase 7 D79 (L17c-7): the deliveries a person's step offers, and the one read for review, from the record the Workbench's own acts made
// (`person-record.testing.ts`). Which work is eligible is `person-delivery-work-product.test.ts`'s; here is what the engine's own record adds.
import { vi } from 'vitest';

const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});

import { beforeAll, describe, expect, it } from 'vitest';
import { offerPersonDeliveryProducts, preparePersonDeliveryReview, recordUnchanged } from './person-delivery-work-product.js';
import {
	again, allOf, DELIVERY_TEXT, eventAt, grown, hostOf, onArtifact, onContent, onPayload, onState, openPersonStep, recordOf,
	replacedAtItsEnd, type PersonRecord, type RecordEdit, type Which
} from './person-record.testing.js';

let step: Awaited<ReturnType<typeof openPersonStep>>;
let record: PersonRecord;
let product: object;
beforeAll(async () => {
	step = await openPersonStep(presentation);
	record = await recordOf(step.engine);
	const { artifactId, contentHash, planId, stepId, pwuId } = step.work;
	const completion = eventAt(record, ['ExecutionStepSucceeded', planId]);
	product = {
		artifactId, semanticVersion: 1, contentHash, producingPwuId: pwuId, planId, stepId, producingPlanId: planId, producingStepId: stepId,
		producingExecutionAttemptId: stepId + '#1', executionAttemptId: (completion.payload as { executionAttemptId: string }).executionAttemptId,
		completionEventId: completion.eventId
	};
});
const recording = (): Which => ['ArtifactRecorded', step.work.artifactId];
const offered = (host: ReturnType<typeof hostOf>, personId = step.personId, undertakingId = step.undertakingId) =>
	offerPersonDeliveryProducts(host.engine, host.content, undertakingId, personId);

/** What keeps the delivery from being read as plain text, whether it is offered or already chosen. */
const NOT_PLAIN: readonly (readonly [string, () => RecordEdit])[] = [
	['is classified now', () => onState(step.work.artifactId, { securityClassification: 'secret' })],
	['is no plain text now', () => onState(step.work.artifactId, { mediaType: 'text/html' })],
	['was recorded as classified', () => onPayload(recording(), { securityClassification: 'secret' })],
	['was recorded as no plain text', () => onPayload(recording(), { mediaType: 'text/html' })],
	['was recorded as withdrawn', () => onPayload(recording(), { status: 'withdrawn' })],
	['was recorded twice', () => again(recording(), {})]
];
/** What makes it no delivery of the step at all. */
const NO_DELIVERY: readonly (readonly [string, () => RecordEdit])[] = [
	['the step is not current', () => onState(step.personId, { workLifecycleState: 'SUPERSEDED' })],
	['the step’s type leaves its work to a model', () => onState(step.personTypeId, { workDischarge: 'MODEL' })],
	['the step is of another Undertaking', () => onState(step.personId, { undertakingId: 'und_other' })],
	['its unit is of another Undertaking', () => onState(step.work.pwuId, { undertakingId: 'und_other' })],
	['its unit is no longer accepted', () => onState(step.work.pwuId, { workLifecycleState: 'PROPOSED' })],
	['it is no work product now', () => onState(step.work.artifactId, { artifactType: 'note' })],
	['it was withdrawn', () => onState(step.work.artifactId, { status: 'withdrawn' })],
	['its completion does not name it', () => onPayload(['ExecutionStepSucceeded', step.work.planId], { outputArtifactIds: [] })]
];

describe('D79 — the deliveries a person’s step offers', () => {
	it('offers the accepted input with its provenance, and not the work beside it', async () => {
		const host = hostOf(record);
		expect(await offered(host)).toEqual([product]);
		expect(host.reads).toEqual([step.work.storageKey]);
	});

	it('offers nothing to a unit that is no person’s step, nor in another Undertaking', async () => {
		expect(await offered(hostOf(record), step.work.pwuId)).toEqual([]);
		expect(await offered(hostOf(record), step.personId, 'und_other')).toEqual([]);
	});

	it('offers what was recorded once and has an event of another kind as well', async () => {
		expect(await offered(hostOf(again(recording(), { eventType: 'ArtifactReadBack' })(record)))).toEqual([product]);
	});

	it.each(NO_DELIVERY)('offers none when %s', async (_name, edit) => {
		expect(await offered(hostOf(edit()(record)))).toEqual([]);
	});

	it.each(NOT_PLAIN)('offers a delivery that %s as unreadable, and does not read it', async (_name, edit) => {
		const host = hostOf(edit()(record));
		expect(await offered(host)).toEqual([{ ...product, unreadable: 'Only work recorded as unclassified plain text is read here.' }]);
		expect(host.reads).toEqual([]);
	});

	it('offers a delivery whose content is gone or is not what was recorded as unreadable', async () => {
		for (const text of [undefined, DELIVERY_TEXT + '\n'])
			expect(await offered(hostOf(onContent(step.work.artifactId, text)(record)))).toEqual([
				{ ...product, unreadable: 'Its stored text is missing, or is not what was recorded.' }
			]);
	});
});

describe('D79 — one delivery prepared for review, before its content is read', () => {
	const prepared = (host: ReturnType<typeof hostOf>, change: object = {}) =>
		preparePersonDeliveryReview(host.engine, host.content, { ...step.delivery, ...change });

	it('gives the product and the records it rests on, and reads its text only when asked', async () => {
		const host = hostOf(record);
		const review = prepared(host);
		expect(review).toMatchObject({ product });
		expect(review!.records.events).toEqual(record.events);
		expect([review!.records.pwus, review!.records.pwuTypes, review!.records.executionPlans].map((rows) => rows.length)).toEqual([4, 4, 2]);
		expect(host.reads).toEqual([]);
		expect(await review!.read()).toEqual({
			artifactId: step.work.artifactId, semanticVersion: 1, contentHash: step.work.contentHash, producingPwuId: step.work.pwuId, bytes: DELIVERY_TEXT
		});
		expect(host.reads).toEqual([step.work.storageKey]);
	});

	it.each(NOT_PLAIN)('is none when the delivery %s', (_name, edit) => {
		expect(prepared(hostOf(edit()(record)))).toBeUndefined();
	});

	it.each(NO_DELIVERY)('is none when %s', (_name, edit) => {
		expect(prepared(hostOf(edit()(record)))).toBeUndefined();
	});

	it('is none for a version or a hash that is not the delivery’s', () => {
		expect(prepared(hostOf(onState(step.work.artifactId, { contentHash: step.supporting.contentHash })(record)))).toBeUndefined();
		expect(prepared(hostOf(record), { semanticVersion: 2 })).toBeUndefined();
		expect(prepared(hostOf(record), { contentHash: step.supporting.contentHash })).toBeUndefined();
	});

	it('reads nothing from content that is not what was recorded', async () => {
		expect(await prepared(hostOf(onContent(step.work.artifactId, 'Another text.')(record)))!.read()).toBeUndefined();
		expect(await prepared(hostOf(onContent(step.work.artifactId, undefined)(record)))!.read()).toBeUndefined();
	});
});

describe('the mark of a record', () => {
	const inserted: RecordEdit = (now) => ({ ...now, events: [...now.events.slice(0, -1), { ...now.events[0]!, eventId: 'evt_inserted' }, now.events.at(-1)!] });
	it('holds while the engine has the events that were read, and no more', () => {
		expect(recordUnchanged(hostOf(record).engine, record.events)).toBe(true);
		for (const change of [grown, replacedAtItsEnd, inserted]) expect(recordUnchanged(hostOf(change(record)).engine, record.events)).toBe(false);
		expect(allOf(grown, grown)(record).events).toHaveLength(record.events.length + 2);
		expect(recordUnchanged(hostOf(onArtifact(step.work.artifactId, {})(record)).engine, record.events)).toBe(true);
	});
});
