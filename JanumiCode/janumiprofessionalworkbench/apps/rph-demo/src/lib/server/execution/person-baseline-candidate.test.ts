// JAN-EXEC Phase 7 D79 (L17c-7): the release candidate a sponsor confirms for one delivery, read from the record the Workbench's own acts made
// (`person-record.testing.ts`), as it is or with one fact told otherwise.
import { vi } from 'vitest';

const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});

import { beforeAll, describe, expect, it } from 'vitest';
import {
	baselineAcceptanceType, baselineConfirmationInput, confirmedBaselineForDelivery, releaseCandidatesForDelivery
} from './person-baseline-candidate.js';
import {
	again, allOf, hostOf, onPayload, onRow, onState, openPersonStep, recordOf, withObject, withoutEvent, withoutObject, type PersonRecord,
	type RecordEdit, type Which
} from './person-record.testing.js';

let step: Awaited<ReturnType<typeof openPersonStep>>;
let record: PersonRecord;
beforeAll(async () => {
	step = await openPersonStep(presentation);
	record = await recordOf(step.engine);
});

const engineOf = (edit: RecordEdit = (now) => now) => hostOf(edit(record)).engine;
const confirmation = (): Which => ['BaselineAcceptanceCandidateConfirmed', step.personId];
const item = () => ({ objectId: step.work.artifactId, semanticVersion: 1, contentHash: step.work.contentHash });
/** The candidate with one fact of its own told otherwise: each makes it no release candidate of this delivery. */
const NO_CANDIDATE: readonly (readonly [string, () => RecordEdit])[] = [
	['is an object of another type', () => onRow(step.baselineId, { objectType: 'DECISION' })],
	['is malformed', () => onState(step.baselineId, { purpose: undefined })],
	['is no release', () => onState(step.baselineId, { baselineType: 'INTENT' })],
	['was approved already', () => onState(step.baselineId, { status: 'APPROVED' })],
	['holds two items', () => onState(step.baselineId, { itemObjectVersions: [item(), { ...item(), objectId: step.supporting.artifactId }] })],
	['holds another item', () => onState(step.baselineId, { itemObjectVersions: [{ ...item(), objectId: step.supporting.artifactId }] })],
	['holds another version of the delivery', () => onState(step.baselineId, { itemObjectVersions: [{ ...item(), semanticVersion: 2 }] })],
	['holds another hash of the delivery', () => onState(step.baselineId, { itemObjectVersions: [{ ...item(), contentHash: step.supporting.contentHash }] })]
];

describe('D79 — the release candidates of one delivery', () => {
	it('offers each one with its version, and none of another delivery', () => {
		const second = 'base_' + 'Z'.repeat(26);
		const two = engineOf(withObject(second, ['BaselineCreated', step.baselineId]));
		expect(releaseCandidatesForDelivery(engineOf(), step.delivery)).toEqual([{ id: step.baselineId, semanticVersion: 1 }]);
		expect(releaseCandidatesForDelivery(two, step.delivery)).toEqual([step.baselineId, second].map((id) => ({ id, semanticVersion: 1 })));
		expect(releaseCandidatesForDelivery(two, { ...step.delivery, artifactId: step.supporting.artifactId })).toEqual([]);
	});

	it('offers one whose item names the delivery’s hash as well', () => {
		expect(releaseCandidatesForDelivery(engineOf(onState(step.baselineId, { itemObjectVersions: [item()] })), step.delivery))
			.toEqual([{ id: step.baselineId, semanticVersion: 1 }]);
	});

	it.each(NO_CANDIDATE)('offers none that %s', (_name, edit) => {
		const engine = engineOf(edit());
		expect(releaseCandidatesForDelivery(engine, step.delivery)).toEqual([]);
		expect(baselineConfirmationInput(engine, step.delivery, { id: step.baselineId, semanticVersion: 1 })).toBeUndefined();
		expect(confirmedBaselineForDelivery(engine, step.sponsor.actor, step.delivery)).toBeUndefined();
	});

	it('knows a step whose type promotes a baseline', () => {
		expect(baselineAcceptanceType(engineOf(), step.personId)).toBe(true);
		expect(baselineAcceptanceType(engineOf(), step.work.pwuId)).toBe(false);
		expect(baselineAcceptanceType(engineOf(), step.personTypeId)).toBe(false);
		expect(baselineAcceptanceType(engineOf(onState(step.personId, { pwuTypeId: undefined })), step.personId)).toBe(false);
		expect(baselineAcceptanceType(engineOf(withoutObject(step.personTypeId)), step.personId)).toBe(false);
	});
});

describe('D79 — the exact command that confirms a candidate', () => {
	const inputOf = (edit?: RecordEdit, semanticVersion = 1) =>
		baselineConfirmationInput(engineOf(edit), step.delivery, { id: step.baselineId, semanticVersion });

	it('names the Undertaking, the unit, the candidate and the delivery at their versions', () => {
		const versions = allOf(onRow(step.undertakingId, { semanticVersion: 3 }), onRow(step.personId, { semanticVersion: 4 }), onRow(step.baselineId, { semanticVersion: 5 }));
		expect(inputOf(versions, 5)).toEqual({
			undertakingId: step.undertakingId, undertakingSemanticVersion: 3, pwuId: step.personId, pwuSemanticVersion: 4,
			baselineId: step.baselineId, baselineSemanticVersion: 5,
			deliveryArtifactId: step.work.artifactId, deliveryArtifactSemanticVersion: 1, deliveryContentHash: step.work.contentHash
		});
	});

	const refused: readonly (readonly [string, () => RecordEdit])[] = [
		['there is no such unit', () => withoutObject(step.personId)],
		['the unit’s object is of another type', () => onRow(step.personId, { objectType: 'DECISION' })],
		['there is no such Undertaking', () => withoutObject(step.undertakingId)],
		['the Undertaking’s object is of another type', () => onRow(step.undertakingId, { objectType: 'DECISION' })],
		['the candidate has another version now', () => onRow(step.baselineId, { semanticVersion: 2 })]
	];
	it.each(refused)('is not made when %s', (_name, edit) => {
		expect(inputOf(edit())).toBeUndefined();
	});
});

describe('D79 — the candidate a sponsor confirmed for one delivery', () => {
	const confirmed = (edit?: RecordEdit, change: { readonly delivery?: object; readonly sponsor?: object; readonly before?: string } = {}) =>
		confirmedBaselineForDelivery(engineOf(edit), { ...step.sponsor.actor, ...change.sponsor }, { ...step.delivery, ...change.delivery }, change.before);

	it('gives the confirmation, its descriptor, and the candidate at its version', () => {
		expect(confirmed()).toEqual({
			eventId: step.confirmationEventId, baselineId: step.baselineId, baselineSemanticVersion: 1,
			descriptor: expect.objectContaining({ baselineId: step.baselineId })
		});
	});

	it('gives the one confirmed before a named event, and the last one without it', () => {
		const twice = again(confirmation(), { eventId: 'evt_confirmed_again' });
		expect(confirmed(twice)?.eventId).toBe('evt_confirmed_again');
		expect(confirmed(twice, { before: 'evt_confirmed_again' })?.eventId).toBe(step.confirmationEventId);
	});

	/** The candidate confirmed, a later event to name, and the state the candidate has come to by the time it is read. */
	const cameTo = (status: string) => allOf(again(confirmation(), { eventId: 'evt_judged' }), onState(step.baselineId, { status }));
	it.each(['CANDIDATE', 'UNDER_REVIEW', 'APPROVED', 'AUTHORITATIVE'])('is still the one a Decision was made on when it is %s by now', (status) => {
		expect(confirmed(cameTo(status), { before: 'evt_judged' })?.eventId).toBe(step.confirmationEventId);
	});
	it.each(['DRAFT', 'SUPERSEDED', 'REVOKED'])('is not the one a Decision was made on when it is %s by now', (status) => {
		expect(confirmed(cameTo(status), { before: 'evt_judged' })).toBeUndefined();
	});
	it.each(['UNDER_REVIEW', 'APPROVED', 'AUTHORITATIVE', 'SUPERSEDED', 'REVOKED'])('is none to decide on when it is %s by now', (status) => {
		expect(confirmed(cameTo(status))).toBeUndefined();
	});

	const refused: readonly (readonly [string, () => RecordEdit])[] = [
		['there is no such unit', () => withoutObject(step.personId)],
		['the unit’s object is of another type', () => onRow(step.personId, { objectType: 'DECISION' })],
		['there is no such Undertaking', () => withoutObject(step.undertakingId)],
		['the Undertaking’s object is of another type', () => onRow(step.undertakingId, { objectType: 'DECISION' })],
		['nothing was confirmed', () => withoutEvent(confirmation())],
		['another delivery was confirmed', () => onPayload(confirmation(), { deliveryArtifactId: step.supporting.artifactId })],
		['another version of the delivery was confirmed', () => onPayload(confirmation(), { deliveryArtifactSemanticVersion: 2 })],
		['another hash of the delivery was confirmed', () => onPayload(confirmation(), { deliveryContentHash: step.supporting.contentHash })],
		['the candidate has another version now', () => onRow(step.baselineId, { semanticVersion: 2 })]
	];
	it.each(refused)('is none when %s', (_name, edit) => {
		expect(confirmed(edit())).toBeUndefined();
	});

	it.each([
		['is no person', { actorType: 'SERVICE' }],
		['has no session of their own', { executionInstanceId: undefined }],
		['is another person', { actorId: 'actor_someone_else' }],
		['is in another session', { executionInstanceId: 'session_other' }]
	])('is none for a sponsor who %s', (_name, sponsor) => {
		expect(confirmed(undefined, { sponsor })).toBeUndefined();
	});
});
