// W2-INC-3 unit tests: the Traceability (typed link graph) and Compatibility (legacy-phase milestone) projectors
// fold events into rebuildable read-models. Synthetic events keep these independent of the reference fixture;
// the fixture-level rebuildability proof lives in rph-engine (boundary — projections cannot depend on the engine).
import type { DomainEvent } from '@janumipwb/rph-contracts';
import { describe, expect, it, vi } from 'vitest';
import { IncrementalProjection, rebuildProjection } from './projector.js';
import { compatibilityProjector } from './compatibility-view.js';
import { traceabilityProjector, outboundLinks } from './traceability-view.js';

const actor = { actorId: 'u1', actorType: 'HUMAN' as const, displayName: 'A' };
let seq = 0;
function ev(eventType: string, aggregateType: string, aggregateId: string, payload: unknown): DomainEvent {
	return {
		eventId: `evt_${++seq}`,
		eventType,
		eventSchemaVersion: 1,
		aggregateType,
		aggregateId,
		aggregateRevision: 0,
		occurredAt: '2026-07-19T00:00:00Z',
		recordedAt: '2026-07-19T00:00:00Z',
		actor,
		correlationId: 'c',
		payload
	};
}

describe('traceabilityProjector', () => {
	const events: DomainEvent[] = [
		ev('IntentCaptured', 'INTENT', 'int_1', { intentId: 'int_1' }),
		ev('PwuProposed', 'PROFESSIONAL_WORK_UNIT', 'pwu_root', { pwuId: 'pwu_root', pwuKind: 'PRODUCT_REALIZATION', intentId: 'int_1' }),
		ev('PwuProposed', 'PROFESSIONAL_WORK_UNIT', 'pwu_child', { pwuId: 'pwu_child', pwuKind: 'ARCHITECTURE', intentId: 'int_1', parentWorkUnitId: 'pwu_root' }),
		ev('DecompositionProposed', 'DECOMPOSITION_CONTRACT', 'dcp_1', { parentWorkUnitId: 'pwu_root', childWorkUnitIds: ['pwu_child'], status: 'UNDER_REVIEW' }),
		ev('ClaimAsserted', 'CLAIM', 'clm_1', { claimId: 'clm_1', subjectObjectIds: ['pwu_child'] }),
		ev('EvidenceProposed', 'EVIDENCE', 'evd_1', { supportsClaimIds: ['clm_1'] }),
		ev('ObligationAsserted', 'OBLIGATION', 'obl_1', { obligationId: 'obl_1', sourceObjectId: 'pwu_child' }),
		ev('BaselinePromoted', 'BASELINE', 'base_1', { baselineId: 'base_1', itemObjectVersions: [{ objectId: 'pwu_child', semanticVersion: 1 }] })
	];

	it('folds typed links from event payloads', () => {
		const view = rebuildProjection(traceabilityProjector, events);
		const has = (from: string, to: string, type: string) =>
			view.links.some((l) => l.from === from && l.to === to && l.type === type);
		expect(has('pwu_root', 'int_1', 'TRACES_TO_INTENT')).toBe(true);
		expect(has('pwu_child', 'pwu_root', 'CHILD_OF')).toBe(true);
		expect(has('pwu_root', 'pwu_child', 'DECOMPOSES')).toBe(true);
		expect(has('clm_1', 'pwu_child', 'ABOUT')).toBe(true);
		expect(has('evd_1', 'clm_1', 'SUPPORTS')).toBe(true);
		expect(has('obl_1', 'pwu_child', 'OBLIGATION_OF')).toBe(true);
		expect(has('base_1', 'pwu_child', 'BASELINES')).toBe(true);
		expect(outboundLinks(view, 'pwu_root', 'DECOMPOSES')).toHaveLength(1);
		// every acting aggregate is a node
		expect(Object.keys(view.nodes)).toEqual(
			expect.arrayContaining(['int_1', 'pwu_root', 'pwu_child', 'dcp_1', 'clm_1', 'evd_1', 'obl_1', 'base_1'])
		);
	});

	it('is rebuildable and idempotent (incremental == full rebuild; double-apply is a no-op)', () => {
		const full = rebuildProjection(traceabilityProjector, events);
		const inc = new IncrementalProjection(traceabilityProjector);
		for (const e of events) inc.apply(e);
		for (const e of events) inc.apply(e); // re-apply — idempotent by eventId
		expect(inc.current()).toEqual(full);
		expect(inc.checkpoint).toBe(events.length);
	});

	// ⭐ `JAN-EXEC` Phase 7, package L17c-16 — design D114 (`REG-F-774`). The view of one pass and the view of the events folded one by one come from one step,
	// so each is held against a view written by hand (`SPEC-001`: a fold that compares to itself proves nothing).
	it('L17c-16: in one pass, and event by event, the view is the one written by hand', () => {
		const told: DomainEvent[] = [
			ev('IntentCaptured', 'INTENT', 'int_1', { intentId: 'int_1' }),
			ev('PwuProposed', 'PROFESSIONAL_WORK_UNIT', 'pwu_1', { pwuId: 'pwu_1', intentId: 'int_1' }),
			ev('PwuStateChanged', 'SPELLED_OTHERWISE', 'pwu_1', {}),
			ev('PwuProposed', 'PROFESSIONAL_WORK_UNIT', 'pwu_2', { pwuId: 'pwu_2', intentId: 'int_1', parentWorkUnitId: 'pwu_1' })
		];
		const byHand = {
			nodes: {
				int_1: { id: 'int_1', objectType: 'INTENT' },
				pwu_1: { id: 'pwu_1', objectType: 'PROFESSIONAL_WORK_UNIT' },
				pwu_2: { id: 'pwu_2', objectType: 'PROFESSIONAL_WORK_UNIT' }
			},
			links: [
				{ from: 'pwu_1', to: 'int_1', type: 'TRACES_TO_INTENT' },
				{ from: 'pwu_2', to: 'int_1', type: 'TRACES_TO_INTENT' },
				{ from: 'pwu_2', to: 'pwu_1', type: 'CHILD_OF' }
			]
		};
		expect(rebuildProjection(traceabilityProjector, told)).toEqual(byHand);
		const inc = new IncrementalProjection(traceabilityProjector);
		for (const e of told) inc.apply(e);
		expect(inc.current()).toEqual(byHand);
	});

	it('L17c-16: an event that declares very many links is folded like any other', () => {
		const affectedObjectIds = Array.from({ length: 200_000 }, (_, i) => `pwu_${i}`);
		const detected = ev('AssumptionDetected', 'ASSUMPTION', 'asm_1', { assumptionId: 'asm_1', affectedObjectIds });
		expect(rebuildProjection(traceabilityProjector, [detected]).links).toHaveLength(200_000);
		expect(traceabilityProjector.apply(traceabilityProjector.initial(), detected).links).toHaveLength(200_000);
	});

	it('L17c-16: an event folded by itself leaves the view that it is added to as it was', () => {
		const before = rebuildProjection(traceabilityProjector, events.slice(0, 2));
		const held = structuredClone(before);
		expect(traceabilityProjector.apply(before, events[2]!)).not.toEqual(held);
		expect(before).toEqual(held);
	});

	it('L17c-16 (red first): the whole record is folded in one pass, which copies the view for no event', () => {
		const copying = vi.spyOn(traceabilityProjector, 'apply');
		try {
			expect(rebuildProjection(traceabilityProjector, events).links).not.toHaveLength(0);
			expect(copying).not.toHaveBeenCalled();
		} finally {
			copying.mockRestore();
		}
	});
});

describe('compatibilityProjector', () => {
	const events: DomainEvent[] = [
		ev('PwuProposed', 'PROFESSIONAL_WORK_UNIT', 'pwu_a', { pwuId: 'pwu_a', pwuKind: 'ARCHITECTURE_DEFINITION' }),
		ev('PwuProposed', 'PROFESSIONAL_WORK_UNIT', 'pwu_i', { pwuId: 'pwu_i', pwuKind: 'PRODUCT_IMPLEMENTATION' }),
		ev('PwuProposed', 'PROFESSIONAL_WORK_UNIT', 'pwu_p', { pwuId: 'pwu_p', pwuKind: 'PRODUCT_BASELINE_PROMOTION' }),
		ev('PwuProposed', 'PROFESSIONAL_WORK_UNIT', 'pwu_x', { pwuId: 'pwu_x', pwuKind: 'SOMETHING_UNKNOWN' })
	];

	it('derives a legacy-phase milestone per PWU from its kind', () => {
		const view = rebuildProjection(compatibilityProjector, events);
		expect(view.milestoneByPwu).toEqual({
			pwu_a: 'ARCHITECTURE',
			pwu_i: 'EXECUTE',
			pwu_p: 'COMMIT',
			pwu_x: 'INTAKE' // unknown kind falls back to the entry milestone, never a fabricated later phase
		});
	});

	it('is rebuildable and idempotent', () => {
		const full = rebuildProjection(compatibilityProjector, events);
		const inc = new IncrementalProjection(compatibilityProjector);
		for (const e of events) inc.apply(e);
		for (const e of events) inc.apply(e);
		expect(inc.current()).toEqual(full);
	});
});
