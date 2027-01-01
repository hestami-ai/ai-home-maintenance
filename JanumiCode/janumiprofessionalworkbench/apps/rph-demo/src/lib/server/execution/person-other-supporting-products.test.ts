// JAN-EXEC Phase 7 D79 (L17c-7): the recorded work of other current units that a sponsor may inspect beside the delivery, from the record the Workbench's
// own acts made (`person-record.testing.ts`), as it is or with one fact told otherwise.
import { vi } from 'vitest';

const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});

import { sha256Hex } from '@janumipwb/rph-contracts/hash';
import { beforeAll, describe, expect, it } from 'vitest';
import {
	offerOtherPersonWorkProducts, prepareSupportingProductsForReview, reviewOtherPersonWorkProduct
} from './person-other-supporting-products.js';
import {
	again, allOf, grown, hostOf, onArtifact, onContent, onEvent, onPayload, onRow, onState, openPersonStep, recordOf, replacedAtItsEnd, SUPPORTING_TEXT,
	withObject, withoutObject, type PersonRecord, type RecordEdit, type Which
} from './person-record.testing.js';

let step: Awaited<ReturnType<typeof openPersonStep>>;
let record: PersonRecord;
beforeAll(async () => {
	step = await openPersonStep(presentation);
	record = await recordOf(step.engine);
});
const recording = (): Which => ['ArtifactRecorded', step.supporting.artifactId];
const choice = () => ({ artifactId: step.supporting.artifactId, semanticVersion: 1, contentHash: step.supporting.contentHash, producingPwuId: step.supporting.pwuId });
const pin = () => ({ artifactId: step.supporting.artifactId, semanticVersion: 1, contentHash: step.supporting.contentHash });
const offered = (edit: RecordEdit = (now) => now, personId = step.personId) => {
	const { engine, content } = hostOf(edit(record));
	return offerOtherPersonWorkProducts(engine, content, step.undertakingId, personId, engine.readAllEvents());
};
const UNREADABLE = 'Its stored text is missing, or is not what was recorded.';
/** What becomes of a recorded text that no longer reads as it was recorded. */
const lost: readonly (readonly [string, () => RecordEdit])[] = [
	['is gone', () => onContent(step.supporting.artifactId, undefined)],
	['has another size', () => (now) => told(step.supporting.artifactId, { byteSize: SUPPORTING_TEXT.length + 1 })(now)],
	['has as many bytes, not the same ones', () => onContent(step.supporting.artifactId, SUPPORTING_TEXT.replace('A', 'B'))]
];
const told = (id: string, change: Readonly<Record<string, unknown>>) => onArtifact(id, change);
/** The work of the same unit recorded once more, as another Artifact. */
const secondId = 'art_' + 'Z'.repeat(26);
const second: RecordEdit = (now) => withObject(secondId, recording())(now);
/** And that other one recorded with content that is nowhere. */
const secondElsewhere: RecordEdit = (now) => told(secondId, { storageKey: 'nowhere' })(second(now));

describe('D79 — other recorded work a sponsor may inspect', () => {
	it('offers the recorded text of another current unit, and not the delivery', async () => {
		expect(await offered()).toEqual([choice()]);
		expect(await offered(second)).toEqual([choice(), { ...choice(), artifactId: secondId }]);
	});

	it('offers the delivery’s text as other work once its unit is no longer accepted', async () => {
		expect((await offered(onState(step.work.pwuId, { workLifecycleState: 'PROPOSED' }))).map(({ artifactId }) => artifactId))
			.toEqual([step.work.artifactId, step.supporting.artifactId]);
	});

	it('offers it when its Artifact has an event of another kind as well, and when its text is empty', async () => {
		expect(await offered(again(recording(), { eventType: 'ArtifactReadBack' }))).toEqual([choice()]);
		const contentHash = 'sha256:' + sha256Hex('');
		const empty: RecordEdit = (now) => allOf(told(step.supporting.artifactId, { byteSize: 0, contentHash }), onContent(step.supporting.artifactId, ''))(now);
		expect(await offered(empty)).toEqual([{ ...choice(), contentHash }]);
	});

	it.each(lost)('L17c-7 (red first): says beside it, before it can be chosen, that its text cannot be read, where that %s', async (_name, edit) => {
		expect(await offered(edit())).toEqual([{ ...choice(), unreadable: UNREADABLE }]);
	});

	it('L17c-7 (red first): says so of that one alone, beside another that can be read', async () => {
		expect(await offered(secondElsewhere)).toEqual([choice(), { ...choice(), artifactId: secondId, unreadable: UNREADABLE }]);
	});

	const refused: readonly (readonly [string, () => RecordEdit])[] = [
		['the person’s step is not current', () => onState(step.personId, { workLifecycleState: 'SUPERSEDED' })],
		['the step’s type leaves its work to a model', () => onState(step.personTypeId, { workDischarge: 'MODEL' })],
		['its unit is not current', () => onState(step.supporting.pwuId, { workLifecycleState: 'SUPERSEDED' })],
		['its unit is of another Undertaking', () => onState(step.supporting.pwuId, { undertakingId: 'und_other' })],
		['it was made by the person’s step itself', () => (now) => told(step.supporting.artifactId, { producingPwuId: step.personId })(now)],
		['it names no unit', () => (now) => told(step.supporting.artifactId, { producingPwuId: undefined })(now)],
		['it was recorded on an object of another type', () => onEvent(recording(), { aggregateType: 'EVIDENCE' })],
		['it was recorded twice', () => again(recording(), {})],
		['its recording is malformed', () => onPayload(recording(), { retentionClass: undefined })],
		['it is no work product', () => (now) => told(step.supporting.artifactId, { artifactType: 'person-decision-reference' })(now)],
		['it was withdrawn', () => (now) => told(step.supporting.artifactId, { status: 'withdrawn' })(now)],
		['it is classified', () => (now) => told(step.supporting.artifactId, { securityClassification: 'secret' })(now)],
		['there is no such object', () => withoutObject(step.supporting.artifactId)],
		['its object is malformed', () => onState(step.supporting.artifactId, { tags: undefined })],
		['its object is of another type', () => onState(step.supporting.artifactId, { objectType: 'EVIDENCE' })],
		['its object has another ID', () => onState(step.supporting.artifactId, { id: secondId })],
		['its object has another version than its row', () => onRow(step.supporting.artifactId, { semanticVersion: 2 })],
		['its hash is of another form', () => (now) => told(step.supporting.artifactId, { contentHash: 'md5:0' })(now)],
		...['artifactType', 'mediaType', 'storageProvider', 'storageKey', 'contentHash', 'producingPwuId', 'producingExecutionAttemptId',
			'securityClassification', 'retentionClass', 'status'].map((field) =>
			[`its ${field} is not what was recorded`, () => onState(step.supporting.artifactId, { [field]: field === 'contentHash' ? step.work.contentHash : field === 'mediaType' ? 'text/plain ' : 'another' })] as const),
		['its size is not what was recorded', () => onState(step.supporting.artifactId, { byteSize: 1 })],
		['it is no plain text', () => (now) => told(step.supporting.artifactId, { mediaType: 'text/html' })(now)],
		['it names no place of its content', () => (now) => told(step.supporting.artifactId, { storageKey: '' })(now)],
		['it names no size', () => (now) => told(step.supporting.artifactId, { byteSize: undefined })(now)],
		['its size is below nothing', () => (now) => told(step.supporting.artifactId, { byteSize: -1 })(now)]
	];
	it.each(refused)('offers none when %s', async (_name, edit) => {
		expect(await offered(edit())).toEqual([]);
	});
});

describe('D79 — the exact text of one such work', () => {
	const read = (edit: RecordEdit = (now) => now, change: object = {}, later?: (host: ReturnType<typeof hostOf>) => Parameters<typeof hostOf>[1]) => {
		const now = edit(record);
		const host = hostOf(now, later?.(hostOf(now)));
		return reviewOtherPersonWorkProduct(host.engine, host.content, { undertakingId: step.undertakingId, acceptancePwuId: step.personId, ...pin(), ...change });
	};

	it('is read with its provenance', async () => {
		expect(await read()).toEqual({ ...choice(), bytes: SUPPORTING_TEXT });
		expect(await read(second, { artifactId: secondId })).toEqual({ ...choice(), artifactId: secondId, bytes: SUPPORTING_TEXT });
	});

	it('is not read for work that is not offered, or for another version or hash of it', async () => {
		expect(await read(undefined, { artifactId: step.work.artifactId, contentHash: step.work.contentHash })).toBeUndefined();
		expect(await read(undefined, { semanticVersion: 2 })).toBeUndefined();
		expect(await read(undefined, { contentHash: step.work.contentHash })).toBeUndefined();
		expect(await read(undefined, { acceptancePwuId: step.work.pwuId })).toBeUndefined();
	});

	it.each(lost)('is not given when its content %s', async (_name, edit) => {
		expect(await read(edit())).toBeUndefined();
	});

	it.each([['grew', grown], ['ends with another event', replacedAtItsEnd]])('is not given when the record %s while it was read', async (_name, change) => {
		const base = hostOf(record);
		await reviewOtherPersonWorkProduct(base.engine, base.content, { undertakingId: step.undertakingId, acceptancePwuId: step.personId, ...pin() });
		expect(await read(undefined, {}, () => ({ record: change(record), from: base.looks() }))).toBeUndefined();
	});
});

describe('D79 — the supporting work a sponsor selected', () => {
	const prepared = (selected: readonly ReturnType<typeof pin>[], edit: RecordEdit = (now) => now, artifactId = step.work.artifactId) => {
		const now = edit(record);
		const host = hostOf(now);
		return { host, products: prepareSupportingProductsForReview(host.engine, host.content, { ...step.delivery, artifactId }, now.events, selected) };
	};

	const beside = (artifactId = step.supporting.artifactId) => ({ ...choice(), artifactId, acceptedDelivery: false });

	it('is given beside all that was offered, in the order of the selection, and its content read only when asked', async () => {
		const { host, products } = prepared([{ ...pin(), artifactId: secondId }, pin()], second);
		expect(products).toBeDefined();
		expect(host.reads).toEqual([]);
		expect(await products!.read()).toEqual({ available: [beside(), beside(secondId)], selected: [beside(secondId), beside()] });
		expect(host.reads).toEqual([step.supporting.storageKey, step.supporting.storageKey]);
	});

	it('may be none, and what may be chosen is still said', async () => {
		expect(await prepared([]).products!.read()).toEqual({ available: [beside()], selected: [] });
	});

	it('L17c-7 (red first): holds where the text of another one, not selected, cannot be read, and says so beside that one', async () => {
		expect(await prepared([pin()], secondElsewhere).products!.read())
			.toEqual({ available: [beside(), { ...beside(secondId), unreadable: UNREADABLE }], selected: [beside()] });
	});

	it('does not hold when one text of several is gone', async () => {
		expect(await prepared([pin(), { ...pin(), artifactId: secondId }], secondElsewhere).products!.read()).toBeUndefined();
	});

	it('is refused when one is named twice, is not offered, is the delivery itself, or has another version or hash', () => {
		expect(prepared([pin(), pin()]).products).toBeUndefined();
		expect(prepared([{ ...pin(), artifactId: 'art_other' }]).products).toBeUndefined();
		expect(prepared([pin()], undefined, step.supporting.artifactId).products).toBeUndefined();
		expect(prepared([{ ...pin(), semanticVersion: 2 }]).products).toBeUndefined();
		expect(prepared([{ ...pin(), contentHash: step.work.contentHash }]).products).toBeUndefined();
	});

	it('is refused when the step is no person’s, even with nothing selected', () => {
		expect(prepared([], (now) => onState(step.personTypeId, { workDischarge: 'MODEL' })(now)).products).toBeUndefined();
	});
});
