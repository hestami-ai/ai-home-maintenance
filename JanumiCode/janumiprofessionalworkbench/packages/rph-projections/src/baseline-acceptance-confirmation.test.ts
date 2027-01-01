import { describe, expect, it } from 'vitest';
import { BaselineAcceptanceCandidateConfirmedPayloadSchema } from '@janumipwb/rph-contracts';
import {
	baselineAcceptanceCandidateDescriptor,
	readRecordedBaselineAcceptanceConfirmation,
	type BaselineAcceptanceConfirmationEvent
} from './baseline-acceptance-confirmation.js';

const issuer = { actorType: 'HUMAN', actorId: 'local-sponsor', executionInstanceId: 'jpwb-sponsor-session' } as const;
const scope = { issuer, undertakingId: 'und_fixture', undertakingSemanticVersion: 2, pwuId: 'pwu_fixture', pwuSemanticVersion: 3 };
const payload = BaselineAcceptanceCandidateConfirmedPayloadSchema.parse({
	undertakingId: scope.undertakingId, undertakingSemanticVersion: scope.undertakingSemanticVersion,
	pwuId: scope.pwuId, pwuSemanticVersion: scope.pwuSemanticVersion,
	baselineId: 'base_fixture', baselineSemanticVersion: 1, deliveryArtifactId: 'art_fixture',
	deliveryArtifactSemanticVersion: 4, deliveryContentHash: 'sha256:' + 'a'.repeat(64)
});
const confirmation: BaselineAcceptanceConfirmationEvent = { eventId: 'evt_confirmed',
	eventType: 'BaselineAcceptanceCandidateConfirmed', aggregateType: 'PROFESSIONAL_WORK_UNIT',
	aggregateId: scope.pwuId, actor: issuer, payload };
const choosing: BaselineAcceptanceConfirmationEvent = { eventId: 'evt_choosing', eventType: 'DecisionProposed',
	aggregateType: 'DECISION', aggregateId: 'dec_fixture', actor: issuer, payload: {} };
const read = (events: readonly BaselineAcceptanceConfirmationEvent[]) =>
	readRecordedBaselineAcceptanceConfirmation(events, scope, { beforeEventId: choosing.eventId });

describe('D79 recorded Baseline confirmation projection', () => {
	it('reads a typed native fact against independently supplied full identity and pins', () => {
		const found = read([confirmation, choosing]);
		expect(found.ok).toBe(true);
		if (!found.ok) throw new Error('Synthetic confirmation was not read.');
		expect(baselineAcceptanceCandidateDescriptor(found.confirmation)).toEqual({ confirmationEventId: confirmation.eventId, ...payload });
		expect(Object.isFrozen(found.confirmation.payload)).toBe(true);
	});

	it.each([
		{ name: 'different actor', event: { ...confirmation, actor: { ...issuer, actorId: 'other' } }, reason: 'ISSUER_MISMATCH' },
		{ name: 'different invocation', event: { ...confirmation, actor: { ...issuer, executionInstanceId: 'other' } }, reason: 'ISSUER_MISMATCH' },
		{ name: 'foreign scope', event: { ...confirmation, payload: { ...payload, undertakingId: 'und_other' } }, reason: 'SCOPE_MISMATCH' },
		{ name: 'stale version', event: { ...confirmation, payload: { ...payload, pwuSemanticVersion: 2 } }, reason: 'STALE_CONFIRMATION' },
		{ name: 'malformed payload', event: { ...confirmation, payload: {} }, reason: 'MALFORMED_CONFIRMATION' },
		{ name: 'wrong envelope type', event: { ...confirmation, aggregateType: 'BASELINE' }, reason: 'INVALID_CONFIRMATION_ENVELOPE' }
	])('refuses a latest $name without older fallback', ({ event, reason }) => {
		expect(read([confirmation, { ...event, eventId: 'evt_later' }, choosing])).toEqual({ ok: false, reason });
	});

	it('excludes choosing and future facts from a historical read', () => {
		expect(read([confirmation, choosing, { ...confirmation, eventId: 'evt_future', payload: {} }]).ok).toBe(true);
		expect(read([choosing, confirmation])).toEqual({ ok: false, reason: 'CONFIRMATION_MISSING' });
	});

	it('excludes the cutoff event itself, though it is a confirmation', () => {
		const second = { ...confirmation, eventId: 'evt_second' };
		const upTo = (events: readonly BaselineAcceptanceConfirmationEvent[], beforeEventId: string | undefined) =>
			readRecordedBaselineAcceptanceConfirmation(events, scope, { beforeEventId });
		const found = upTo([confirmation, second], second.eventId);
		expect(found.ok && baselineAcceptanceCandidateDescriptor(found.confirmation).confirmationEventId).toBe(confirmation.eventId);
		expect(upTo([confirmation], confirmation.eventId)).toEqual({ ok: false, reason: 'CONFIRMATION_MISSING' });
	});

	it('requires an unambiguous exact cutoff and matching expected binding', () => {
		expect(read([confirmation, choosing, choosing])).toEqual({ ok: false, reason: 'INVALID_CUTOFF' });
		expect(readRecordedBaselineAcceptanceConfirmation([confirmation, choosing], scope, {
			beforeEventId: choosing.eventId, expectedBinding: { ...payload, baselineId: 'base_other' }
		})).toEqual({ ok: false, reason: 'BINDING_MISMATCH' });
	});

	// Each case below changes one fact of a read that otherwise finds the confirmation, so the check that reads it alone refuses.
	type Event = BaselineAcceptanceConfirmationEvent;
	type Asked = { readonly events: readonly Event[]; readonly scope: unknown; readonly options: Readonly<Record<string, unknown>> };
	const { baselineId, baselineSemanticVersion, deliveryArtifactId, deliveryArtifactSemanticVersion, deliveryContentHash } = payload;
	const binding = { baselineId, baselineSemanticVersion, deliveryArtifactId, deliveryArtifactSemanticVersion, deliveryContentHash };
	const asked: Asked = { events: [confirmation, choosing], scope, options: { beforeEventId: choosing.eventId, expectedBinding: binding } };
	const answer = (given: Asked) => readRecordedBaselineAcceptanceConfirmation(given.events, given.scope as typeof scope, given.options);
	const scoped = (change: object): Asked => ({ ...asked, scope: { ...scope, ...change } });
	const issued = (change: object): Asked => scoped({ issuer: { ...issuer, ...change } });
	const bound = (change: object): Asked => ({ ...asked, options: { ...asked.options, expectedBinding: { ...binding, ...change } } });
	const confirmed = (change: object): Asked => ({ ...asked, events: [{ ...confirmation, ...change }, choosing] });
	const pinned = (change: object): Asked => confirmed({ payload: { ...payload, ...change } });
	const beside = (event: Event): Asked => ({ ...asked, events: [confirmation, event, choosing] });

	it.each([
		['no scope is supplied', { ...asked, scope: null }, 'INVALID_TRUSTED_SCOPE'],
		['the scope has no issuer', scoped({ issuer: null }), 'INVALID_TRUSTED_SCOPE'],
		['the issuer is an agent', issued({ actorType: 'AGENT' }), 'INVALID_TRUSTED_SCOPE'],
		['the issuer has no name', issued({ actorId: '' }), 'INVALID_TRUSTED_SCOPE'],
		['the issuer’s name is padded', issued({ actorId: ' local-sponsor' }), 'INVALID_TRUSTED_SCOPE'],
		['the issuer has no session', issued({ executionInstanceId: '' }), 'INVALID_TRUSTED_SCOPE'],
		['the scope names no Undertaking', scoped({ undertakingId: '' }), 'INVALID_TRUSTED_SCOPE'],
		['the Undertaking has version nothing', scoped({ undertakingSemanticVersion: 0 }), 'INVALID_TRUSTED_SCOPE'],
		['the scope names no unit', scoped({ pwuId: '' }), 'INVALID_TRUSTED_SCOPE'],
		['the unit has a fractional version', scoped({ pwuSemanticVersion: 3.5 }), 'INVALID_TRUSTED_SCOPE'],
		['the expected binding is null', { ...asked, options: { ...asked.options, expectedBinding: null } }, 'INVALID_EXPECTED_BINDING'],
		['the expected binding names no Baseline', bound({ baselineId: '' }), 'INVALID_EXPECTED_BINDING'],
		['the expected Baseline has version nothing', bound({ baselineSemanticVersion: 0 }), 'INVALID_EXPECTED_BINDING'],
		['the expected binding names no delivery', bound({ deliveryArtifactId: '' }), 'INVALID_EXPECTED_BINDING'],
		['the expected delivery has version nothing', bound({ deliveryArtifactSemanticVersion: 0 }), 'INVALID_EXPECTED_BINDING'],
		['the expected delivery has no whole hash', bound({ deliveryContentHash: 'sha256:' + 'a'.repeat(63) }), 'INVALID_EXPECTED_BINDING'],
		['the cutoff is empty, as one event’s ID is', { events: [confirmation, { ...choosing, eventId: '' }], scope, options: { beforeEventId: '' } }, 'INVALID_CUTOFF'],
		['no event has the cutoff’s ID', { ...asked, options: { ...asked.options, beforeEventId: 'evt_absent' } }, 'INVALID_CUTOFF'],
		['the confirmation has no event ID', confirmed({ eventId: undefined }), 'INVALID_CONFIRMATION_ENVELOPE'],
		['the confirmation’s event ID is empty', confirmed({ eventId: '' }), 'INVALID_CONFIRMATION_ENVELOPE'],
		['another event has the confirmation’s ID', beside({ ...choosing, eventId: 'evt_confirmed' }), 'INVALID_CONFIRMATION_ENVELOPE'],
		['the confirmation names no Undertaking', pinned({ undertakingId: '' }), 'MALFORMED_CONFIRMATION'],
		['the confirmation names no unit', pinned({ pwuId: '' }), 'MALFORMED_CONFIRMATION'],
		['the confirmation’s Undertaking has version nothing', pinned({ undertakingSemanticVersion: 0 }), 'MALFORMED_CONFIRMATION'],
		['the confirmation’s unit has version nothing', pinned({ pwuSemanticVersion: 0 }), 'MALFORMED_CONFIRMATION'],
		['the confirmation names no Baseline', pinned({ baselineId: '' }), 'MALFORMED_CONFIRMATION'],
		['the confirmation names no actor', confirmed({ actor: undefined }), 'ISSUER_MISMATCH'],
		['the confirmation is an agent’s in the sponsor’s name', confirmed({ actor: { ...issuer, actorType: 'AGENT' } }), 'ISSUER_MISMATCH'],
		['the confirmation is of another unit', pinned({ pwuId: 'pwu_other' }), 'SCOPE_MISMATCH'],
		['the Undertaking has moved to another version', pinned({ undertakingSemanticVersion: 1 }), 'STALE_CONFIRMATION'],
		['another Baseline version is expected', bound({ baselineSemanticVersion: 2 }), 'BINDING_MISMATCH'],
		['another delivery is expected', bound({ deliveryArtifactId: 'art_other' }), 'BINDING_MISMATCH'],
		['another delivery version is expected', bound({ deliveryArtifactSemanticVersion: 5 }), 'BINDING_MISMATCH'],
		['another delivery’s content is expected', bound({ deliveryContentHash: 'sha256:' + 'b'.repeat(64) }), 'BINDING_MISMATCH']
	] satisfies [string, Asked, string][])('refuses when %s', (_fact, given, reason) => {
		expect(answer(asked).ok).toBe(true);
		expect(answer(given)).toEqual({ ok: false, reason });
	});

	it.each([
		['no cutoff and no binding are given', { events: [confirmation], scope, options: {} }],
		['a later event of the unit is of another type', beside({ ...confirmation, eventId: 'evt_later', eventType: 'PwuStateChanged', payload: {} })],
		['another unit was confirmed later', beside({ ...confirmation, eventId: 'evt_later', aggregateId: 'pwu_other', payload: {} })],
		['an event after the cutoff has the confirmation’s ID', { ...asked, events: [confirmation, choosing, { ...confirmation, eventType: 'PwuStateChanged' }] }]
	] satisfies [string, Asked][])('finds the confirmation when %s', (_fact, given) => {
		expect(answer(given)).toEqual({ ok: true, confirmation: { eventId: 'evt_confirmed', eventIndex: 0, payload } });
	});
});
