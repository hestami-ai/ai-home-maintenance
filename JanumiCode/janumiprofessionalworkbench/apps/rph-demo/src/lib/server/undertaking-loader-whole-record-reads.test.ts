// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2026-12-25 (`REG-D-240` (4)) — HOW OFTEN THE UNDERTAKING'S PAGE READS THE WHOLE RECORD. Every list
// of units, types or assessments is made from all the recorded events, so what the page asks of each unit costs that much for each unit again: on the ninth
// live run's record, of 5,885 events, one such reading took about a fifth of a second.
import { vi } from 'vitest';

const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});

import { SEED_UNDERTAKING } from '@janumipwb/rph-engine';
import { describe, expect, it } from 'vitest';
import { load } from '../../routes/undertakings/[id]/+page.server.js';
import { declaredRerunOffer } from './assurance/declared-policy-signoff.js';
import { onPolicy, openPersonStep } from './execution/person-record.testing.js';
import { getEngine } from './workbench.js';

/** How often `reading` goes through the whole record. */
function wholeReadings(reading: () => unknown): number {
	const told = vi.spyOn(getEngine(), 'readAllEvents');
	try {
		reading();
		return told.mock.calls.length;
	} finally {
		told.mockRestore();
	}
}

describe('L17c-7 (D79, amended 2026-12-25) — what the Undertaking’s page asks of every unit', () => {
	it('L17c-7 (red first): one load of the reference Undertaking reads the whole record no oftener than before this package', () => {
		const pageOf = (id: string) => load({ params: { id }, locals: {} } as unknown as Parameters<typeof load>[0]);
		expect(wholeReadings(() => pageOf(SEED_UNDERTAKING))).toBeLessThanOrEqual(59);
	});

	it('L17c-7 (red first): whether a unit’s declared reviews can be asked again takes no more readings where one of its policies is not in force', async () => {
		const { personId } = await openPersonStep(presentation);
		const asked = () => wholeReadings(() => declaredRerunOffer(getEngine(), personId));
		const allInForce = asked();
		await onPolicy('suspendPolicy', 'pol_intent_preservation');
		expect([allInForce, asked()]).toEqual([2, 2]);
	});
});
