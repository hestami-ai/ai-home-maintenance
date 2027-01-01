import { EvidenceObjectSchema, type ProfessionalWorkObjectType } from '@janumipwb/rph-contracts';
import { describe, expect, it } from 'vitest';
import { supportingEvidenceOf, type SupportingEvidenceRecords } from './person-supporting-evidence.js';

const id = (prefix: string, ordinal: number) => prefix + '_' + String(ordinal).padStart(26, '0');
const undertakingId = id('und', 1);
const personId = id('pwu', 1);
const producerId = id('pwu', 2);
const planId = id('plan', 1);
const stepId = 'step-fixture';
const productId = id('art', 1);
const actor = { actorId: 'fixture-professional', actorType: 'HUMAN' as const, displayName: 'Fixture professional' };
const now = '2026-12-15T12:00:00Z';
const privateMarker = 'synthetic-content-not-for-the-offer';
function envelope(objectType: ProfessionalWorkObjectType, objectId: string) {
	return { id: objectId, objectType, schemaVersion: 1, semanticVersion: 2, revision: 1, lifecycleStatus: 'ACTIVE',
		createdAt: now, updatedAt: now, createdBy: actor, updatedBy: actor,
		provenance: { originType: 'USER_INPUT' as const, sourceObjectIds: [], sourceEventIds: [] }, tags: [], extensions: [] };
}
function fixture() {
	const humanType = id('pwut', 1);
	const unit = (objectId: string, owner: string, state: string, type = id('pwut', 2)) => ({ id: objectId,
		state: { objectType: 'PROFESSIONAL_WORK_UNIT', semanticVersion: 1, undertakingId: owner, pwuTypeId: type, workLifecycleState: state } });
	const evidence = (ordinal: number, namedOnlyByClaim = false) => ({ id: id('evd', ordinal), state: EvidenceObjectSchema.parse({
		...envelope('EVIDENCE', id('evd', ordinal)), evidenceType: 'OBSERVATION', producedBy: actor,
		contentReference: { storageKey: privateMarker, body: privateMarker, producingExecutionAttemptId: stepId + '#1' },
		supportsClaimIds: namedOnlyByClaim ? [id('clm', 1)] : [], contradictsClaimIds: [],
		scope: `commands run by the executing model for work unit ${producerId}`, limitations: [privateMarker], capturedAt: now, status: 'ADMISSIBLE' }) });
	const direct = evidence(1);
	const claimOnly = evidence(2, true);
	const product = { artifactId: productId, semanticVersion: 4, contentHash: 'sha256:' + '0'.repeat(64), producingPwuId: producerId,
		planId, stepId, producingPlanId: planId, producingStepId: stepId, producingExecutionAttemptId: stepId + '#1',
		executionAttemptId: 'attempt-fixture', completionEventId: 'evt-current-native' };
	const { evidenceType, contentReference, producedBy, scope, capturedAt } = direct.state;
	const records: SupportingEvidenceRecords = {
		pwus: [unit(personId, undertakingId, 'PROPOSED', humanType), unit(producerId, undertakingId, 'SATISFIED')],
		pwuTypes: [{ id: humanType, state: { workDischarge: 'HUMAN' } }],
		evidenceById: (evidenceId) => [direct, claimOnly].find((row) => row.id === evidenceId)?.state, events: [
			{ eventId: 'evt-proposed', eventType: 'EvidenceProposed', aggregateType: 'EVIDENCE', aggregateId: direct.id,
				payload: { evidenceType, contentReference, producedBy, scope, capturedAt, status: 'PROPOSED' } },
			{ eventId: 'evt-current-native', eventType: 'ExecutionStepSucceeded', aggregateType: 'EXECUTION_PLAN',
				aggregateId: planId, payload: { executionStepId: stepId, executionAttemptId: product.executionAttemptId,
					outputArtifactIds: [productId], proposedEvidenceIds: [direct.id], detectedAssumptionIds: [], resultingExecutionState: 'SUCCEEDED' } },
			{ eventId: 'evt-admitted', eventType: 'EvidenceAdmitted', aggregateType: 'EVIDENCE', aggregateId: direct.id,
				payload: { evidenceId: direct.id, status: 'ADMISSIBLE', admissibilityAssessmentId: 'assess-fixture', admittedScope: scope, admittedClaimIds: [] } }
		]
	};
	return { records, product, direct, claimOnly };
}

describe('D79 bounded supporting Evidence offers', () => {
	it('returns only four metadata fields for admitted native command Evidence beside verified current delivery', () => {
		const f = fixture();
		const choices = supportingEvidenceOf(f.records, undertakingId, personId, [f.product]);
		expect(choices).toEqual([{ evidenceId: f.direct.id, semanticVersion: 2, evidenceType: 'OBSERVATION', producingPwuId: producerId }]);
		expect(JSON.stringify(choices)).not.toContain(privateMarker);
		expect(Object.keys(choices[0]!)).toEqual(['evidenceId', 'semanticVersion', 'evidenceType', 'producingPwuId']);
	});

	it('has no workspace or Claim-only fallback without the verified current delivery completion', () => {
		const f = fixture();
		expect(supportingEvidenceOf(f.records, undertakingId, personId, [])).toEqual([]);
		expect(supportingEvidenceOf({ ...f.records, events: [] }, undertakingId, personId, [f.product])).toEqual([]);
		expect(f.claimOnly.state.supportsClaimIds).not.toEqual([]);
	});

	it.each(['scope', 'attempt'] as const)('withholds a native result whose recorded %s does not belong to that production', (field) => {
		const f = fixture();
		const evidenceById = (evidenceId: string) => evidenceId !== f.direct.id ? f.records.evidenceById(evidenceId) : {
			...f.direct.state, ...(field === 'scope' ? { scope: 'Recorded for another unit.' } : { contentReference: {
				...f.direct.state.contentReference, producingExecutionAttemptId: 'another-step#1' } }) };
		expect(supportingEvidenceOf({ ...f.records, evidenceById }, undertakingId, personId, [f.product])).toEqual([]);
	});

	it.each([true, false])('D70 latest re-review selects only Evidence its own completion explicitly names (named=%s)', (named) => {
		const f = fixture();
		const reviewPlan = id('plan', 2);
		const reviewStep = 'step-review';
		const product = { ...f.product, planId: reviewPlan, stepId: reviewStep, executionAttemptId: 'attempt-review', completionEventId: 'evt-review' };
		const records = { ...f.records, events: [...f.records.events, { eventId: 'evt-review', eventType: 'ExecutionStepSucceeded', aggregateType: 'EXECUTION_PLAN',
			aggregateId: reviewPlan, payload: { executionStepId: reviewStep, executionAttemptId: product.executionAttemptId,
				outputArtifactIds: [productId], proposedEvidenceIds: named ? [f.direct.id] : [], detectedAssumptionIds: [], resultingExecutionState: 'SUCCEEDED',
				executionProvenance: { producingExecutionAttemptId: f.product.producingExecutionAttemptId } } }] };
		expect(supportingEvidenceOf(records, undertakingId, personId, [product])).toHaveLength(named ? 1 : 0);
	});

	it('returns no offers for another Undertaking, superseded producer or HUMAN composite', () => {
		const f = fixture();
		expect(supportingEvidenceOf(f.records, id('und', 2), personId, [f.product])).toEqual([]);
		const retired = { ...f.records, pwus: f.records.pwus.map((unit) => unit.id === producerId ? {
			...unit, state: { ...unit.state, workLifecycleState: 'SUPERSEDED' } } : unit) };
		expect(supportingEvidenceOf(retired, undertakingId, personId, [f.product])).toEqual([]);
		const composite = { ...f.records, pwus: f.records.pwus.map((unit) => unit.id === producerId ? {
			...unit, state: { ...unit.state, parentWorkUnitId: personId } } : unit) };
		expect(supportingEvidenceOf(composite, undertakingId, personId, [f.product])).toEqual([]);
	});
});
