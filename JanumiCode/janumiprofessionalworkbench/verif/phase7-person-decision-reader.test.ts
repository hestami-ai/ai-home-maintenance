import { ArtifactObjectSchema, ExecutionPlanActivatedPayloadSchema, ExecutionPlanApprovedPayloadSchema, ExecutionPlanProposedPayloadSchema,
	ExecutionPlanSupersededPayloadSchema, ExecutionStepCancelledPayloadSchema, ExecutionStepFailedPayloadSchema,
	ExecutionStepRetriedPayloadSchema, ExecutionStepSchema, ExecutionStepStartedPayloadSchema, ExecutionStepSucceededPayloadSchema } from '@janumipwb/rph-contracts';
import { sha256Hex } from '@janumipwb/rph-contracts/hash';
import { describe, expect, it } from 'vitest';
import { PERSON_DECISION_ARTIFACT_TYPE, readPersonDecisionRecord, withResidualRisks, writePersonDecisionRecord, type PersonDecisionRecord }
	from '../apps/rph-demo/src/lib/server/execution/person-decision-record.js';
import { personCompletionKey, qualifyPersonDecision, type SponsorIssuer, type VerifyPersonCandidate } from '../scripts/phase7/person-decision-reader.js';
import type { StoreRows, StoredContent, StoredEvent, StoredObject } from '../scripts/phase7/run-report-core.js';
import { added, allOf, eventAt, moved, onArtifact, onContent, onEvent, onObject, onPayload, onState, stateOf, withObject, withoutEvent, withoutObject,
	type RowsEdit, type Which } from './phase7-archive-edits.js';
import { accepted, moveOf, proposed as proposedUnit, takenUp } from './phase7-person-judgment.js';

const sponsor = { actorId: 'local-sponsor', actorType: 'HUMAN', executionInstanceId: 'jpwb-sponsor-session' } as const;
const operator = { actorId: 'local-professional', actorType: 'HUMAN', executionInstanceId: 'jpwb-workbench-session' } as const;
const scope = { undertakingId: 'und_d79', pwuId: 'pwu_d79' };
const typeId = 'pwutype_d79';
const planId = 'plan_d79';
const stepId = 'step_d79';
const deliveryId = 'art_01ARZ3NDEKTSV4RRFFQ69J8004';
const deliveryVersion = 2;
const deliveryBytes = 'Synthetic accepted delivery content.';
const deliveryHash = 'sha256:' + sha256Hex(deliveryBytes);
const candidateId = 'obj_fixture_candidate';
const decisionId = 'dec_d79';
const supportingProducerId = 'pwu_retained_support';
const supportingArtifactId = 'art_01ARZ3NDEKTSV4RRFFQ69J8003';
const supportingBytes = 'Retained supporting work from the rejected synthetic unit.';
const supportingHash = 'sha256:' + sha256Hex(supportingBytes);
const now = '2026-10-11T00:03:00.000Z';

type SelectedEvidence = 'matching' | 'not-named' | 'other-attempt' | 'other-scope' | 'narrowed-admission' | 'other-version';

type SupportingOccurrence = 'current' | 'retired-before' | 'retired-after' | 'foreign';

function fixture(
	mode: 'approval' | 'rejection' | 'ordinary' | 'different-candidate',
	options: {
		evidence?: SelectedEvidence;
		planPin?: 1 | 2;
		personAttempt?: 1 | 2;
		supporting?: SupportingOccurrence;
		supportingMediaType?: 'text/plain' | 'application/json';
		deliveryMediaType?: 'text/plain' | 'application/octet-stream';
	} = {}
) {
	const { evidence: evidenceScenario, planPin = 1, personAttempt = 1, supporting = undefined,
		supportingMediaType = 'text/plain', deliveryMediaType = 'text/plain' } = options;
	const recordedSupportingBytes = supportingMediaType === 'text/plain' ? supportingBytes : JSON.stringify({ note: supportingBytes });
	const decisionType = mode === 'rejection' ? 'REJECTION' : 'APPROVAL';
	const humanIssuer = mode === 'ordinary' ? operator : sponsor;
	const events: StoredEvent[] = [];
	const objects: StoredObject[] = [];
	const content: StoredContent[] = [];
	const emit = (
		eventType: string, aggregateType: string, aggregateId: string, payload: Readonly<Record<string, unknown>>,
		actor: StoredEvent['actor'] = operator
	) => {
		const sequence = events.length + 1;
		const event = { sequence, eventId: 'evt_row13_' + sequence, actor, eventType, aggregateType, aggregateId, payload,
			commandId: 'ui-' + sequence, correlationId: 'ui' };
		events.push(event);
		return event;
	};
	const put = (objectType: string, id: string, state: Readonly<Record<string, unknown>>, firstSequence = 1) =>
		objects.push({ id, objectType, state, firstSequence });
	const archiveArtifact = (
		id: string, artifactType: string, bytes: string, producingPwuId: string, producingExecutionAttemptId: string,
		actor: StoredEvent['actor'], semanticVersion = 1, mediaType = 'application/json'
	) => {
		const contentHash = 'sha256:' + sha256Hex(bytes);
		const byteSize = Buffer.byteLength(bytes, 'utf8');
		const storageKey = 'fixture/' + id;
		const artifact = { artifactType, mediaType, storageProvider: 'jpwb:content-plane',
			storageKey, contentHash, byteSize, producingPwuId, producingExecutionAttemptId, securityClassification: 'unclassified',
			retentionClass: 'retained-by-participation', status: 'recorded' };
		const recorded = emit('ArtifactRecorded', 'ARTIFACT', id, artifact, actor);
		put('ARTIFACT', id, { ...artifact, id, objectType: 'ARTIFACT', semanticVersion,
			schemaVersion: 1, revision: 0, lifecycleStatus: 'recorded',
			createdAt: now, updatedAt: now, createdBy: { ...actor, displayName: 'Fixture producer' },
			updatedBy: { ...actor, displayName: 'Fixture producer' },
			provenance: { originType: 'HUMAN_DECISION', sourceObjectIds: [], sourceEventIds: [] }, tags: [], extensions: []
		}, recorded.sequence);
		content.push({ storageKey, contentHash, byteSize, purged: false, actualHash: contentHash, actualSize: byteSize });
	};

	/** An archive holds each unit’s states in its events: they begin at its proposal. */
	const proposeUnit = (pwuId: string, title: string) => proposedUnit(emit, pwuId, title, operator) as ReturnType<typeof emit>;

	put('PWU_TYPE', typeId, { pwuKind: 'PRODUCT_BASELINE_PROMOTION', workDischarge: 'HUMAN' });
	put('PROFESSIONAL_WORK_UNIT', scope.pwuId, { undertakingId: scope.undertakingId, pwuTypeId: typeId, semanticVersion: 1, dependencyIds: ['pwu_delivery'] });
	put('EXECUTION_PLAN', planId, { workUnitId: scope.pwuId, semanticVersion: planPin, steps: [{ id: stepId, stepType: 'TRANSFORMATION', stepState: 'SUCCEEDED' }] });
	put('PROFESSIONAL_WORK_UNIT', 'pwu_delivery', { undertakingId: scope.undertakingId });
	put('EXECUTION_PLAN', 'plan_delivery', { workUnitId: 'pwu_delivery', steps: [{ id: 'step_delivery', stepState: 'SUCCEEDED' }] });
	const deliveryModel = { actorId: 'fixture-delivery-producer', actorType: 'AGENT', displayName: 'Fixture delivery producer' } as const;
	const deliveryScope = 'commands run by the executing model for work unit pwu_delivery';
	const evidenceId = 'evidence_delivery_command';
	const evidenceScope = evidenceScenario === 'other-scope' ? 'commands run by the executing model for work unit pwu_other' : deliveryScope;
	const evidenceAttempt = evidenceScenario === 'other-attempt' ? 'step_other_delivery#1' : 'step_delivery#1';
	const evidenceVersion = 2;
	let evidenceSequence: number | undefined;
	proposeUnit('pwu_delivery', 'Delivery fixture');
	proposeUnit(scope.pwuId, 'Person step fixture');
	takenUp<StoredEvent['actor']>(emit, { pwuId: 'pwu_delivery', planId: 'plan_delivery', stepId: 'step_delivery' }, deliveryModel);
	const evidence = { evidenceType: 'OBSERVATION', contentReference: { producingExecutionAttemptId: evidenceAttempt },
		producedBy: deliveryModel, scope: evidenceScope, capturedAt: now };
	if (evidenceScenario !== undefined) {
		evidenceSequence = emit('EvidenceProposed', 'EVIDENCE', evidenceId, { ...evidence, status: 'PROPOSED' }, deliveryModel).sequence;
	}
	archiveArtifact(deliveryId, 'work-product', deliveryBytes, 'pwu_delivery', 'step_delivery#1', deliveryModel, deliveryVersion, deliveryMediaType);
	emit('ExecutionStepSucceeded', 'EXECUTION_PLAN', 'plan_delivery', {
		executionStepId: 'step_delivery', executionAttemptId: 'attempt_delivery',
		outputArtifactIds: [deliveryId], proposedEvidenceIds: evidenceScenario === undefined || evidenceScenario === 'not-named'
			? [] : [evidenceId],
		detectedAssumptionIds: [], resultingExecutionState: 'SUCCEEDED'
	}, deliveryModel);
	if (evidenceSequence !== undefined) {
		emit('EvidenceAdmitted', 'EVIDENCE', evidenceId, {
			evidenceId, status: 'ADMISSIBLE', admissibilityAssessmentId: 'assessment_delivery_command',
			admittedScope: evidenceScenario === 'narrowed-admission' ? 'one listed command from the delivery work unit' : evidenceScope,
			admittedClaimIds: []
		});
		put('EVIDENCE', evidenceId, { ...evidence, status: 'ADMISSIBLE', semanticVersion: evidenceVersion }, evidenceSequence);
	}
	accepted<StoredEvent['actor']>(emit, 'pwu_delivery', operator);
	const retireSupporting = () => {
		const replacementId = 'pwu_supporting_replacement';
		const proposed = proposeUnit(replacementId, 'Successor supporting unit');
		put('PROFESSIONAL_WORK_UNIT', replacementId, { undertakingId: scope.undertakingId, workLifecycleState: 'PROPOSED' }, proposed.sequence);
		emit('PwuSuperseded', 'PROFESSIONAL_WORK_UNIT', supportingProducerId, {
			supersedingWorkUnitId: replacementId, workLifecycleState: 'SUPERSEDED'
		});
	};
	if (supporting !== undefined) {
		const created = proposeUnit(supportingProducerId, 'Supporting work fixture');
		put('PROFESSIONAL_WORK_UNIT', supportingProducerId, {
			undertakingId: supporting === 'foreign' ? 'und_other_fixture' : scope.undertakingId,
			workLifecycleState: supporting.startsWith('retired') ? 'SUPERSEDED' : 'REJECTED'
		}, created.sequence);
		archiveArtifact(supportingArtifactId, 'work-product', recordedSupportingBytes, supportingProducerId,
			'step_supporting_fixture#1', deliveryModel, 1, supportingMediaType);
		emit('PwuRejected', 'PROFESSIONAL_WORK_UNIT', supportingProducerId, {
			blockingObservationIds: ['obs_supporting_fixture'], assuranceState: 'REJECTED', workLifecycleState: 'REJECTED'
		});
		if (supporting === 'retired-before') retireSupporting();
	}
	takenUp<StoredEvent['actor']>(emit, { pwuId: scope.pwuId, planId, stepId }, humanIssuer);
	if (personAttempt === 2) {
		emit('ExecutionStepFailed', 'EXECUTION_PLAN', planId, ExecutionStepFailedPayloadSchema.parse({
			stepId, failureReason: 'Fixture judgment was interrupted.', stepState: 'FAILED'
		}), humanIssuer);
		emit('ExecutionStepRetried', 'EXECUTION_PLAN', planId, ExecutionStepRetriedPayloadSchema.parse({
			stepId, attemptNumber: 2, stepState: 'READY', retryReason: 'Fixture fresh attempt.'
		}), humanIssuer);
		emit('ExecutionStepStarted', 'EXECUTION_PLAN', planId, { stepId, stepState: 'RUNNING' }, humanIssuer);
	}
	const parts = {
		undertakingId: scope.undertakingId, pwuId: scope.pwuId, planId, stepId,
		executionAttemptId: 'attempt_d79', attemptKey: stepId + '#' + personAttempt, decisionId,
		candidate: { fixtureCandidateId: candidateId, fixtureVersion: 3 },
		delivery: { artifactId: deliveryId, semanticVersion: deliveryVersion, contentHash: deliveryHash }
	};
	const record: PersonDecisionRecord = supporting === undefined ? { schemaVersion: 1, ...parts } : {
		schemaVersion: 2, ...parts, supportingProducts: [{
			artifactId: supportingArtifactId, semanticVersion: 1, contentHash: 'sha256:' + sha256Hex(recordedSupportingBytes)
		}]
	};
	let effectiveEventId = '';
	if (mode !== 'ordinary') {
		const approvedCandidate = mode === 'different-candidate' ? 'obj_fixture_previous_candidate' : candidateId;
		const subjectObjectIds = [scope.pwuId, planId, deliveryId, approvedCandidate];
		const subjectSemanticVersions = { [scope.pwuId]: 1, [planId]: planPin, [deliveryId]: deliveryVersion, [approvedCandidate]: 3 };
		if (supporting !== undefined) {
			subjectObjectIds.push(supportingArtifactId);
			subjectSemanticVersions[supportingArtifactId] = 1;
		}
		const selected = evidenceScenario !== undefined ? { consideredEvidenceIds: [evidenceId] } : {};
		if (evidenceScenario !== undefined) {
			subjectObjectIds.push(evidenceId);
			subjectSemanticVersions[evidenceId] = evidenceScenario === 'other-version' ? 1 : evidenceVersion;
		}
		const decision = { decisionType, subjectObjectIds, selectedOption: decisionType === 'APPROVAL' ? 'ACCEPT' : 'REJECT',
			rationale: withResidualRisks('Synthetic recorded judgment of this candidate.', 'None in this fixture.') };
		const proposed = emit('DecisionProposed', 'DECISION', decisionId, {
			...decision, ...selected, authority: { ...sponsor, displayName: 'Fixture sponsor' }, status: 'PROPOSED'
		}, sponsor);
		effectiveEventId = emit('DecisionEffective', 'DECISION', decisionId, {
			...decision, decisionId, subjectSemanticVersions, effectiveAt: now
		}, sponsor).eventId;
		put('DECISION', decisionId, { ...decision, ...selected, authority: sponsor, status: 'EFFECTIVE', subjectSemanticVersions }, proposed.sequence);
	}
	const artifactId = 'art_d79_result';
	const performed = mode !== 'ordinary';
	archiveArtifact(artifactId, performed ? PERSON_DECISION_ARTIFACT_TYPE : 'document',
		performed ? writePersonDecisionRecord(record) : '{"result":"Ordinary HUMAN work"}', scope.pwuId, record.attemptKey, humanIssuer);
	const succeeded = emit('ExecutionStepSucceeded', 'EXECUTION_PLAN', planId, {
		executionStepId: stepId, executionAttemptId: record.executionAttemptId, outputArtifactIds: [artifactId],
		proposedEvidenceIds: [], detectedAssumptionIds: [], resultingExecutionState: 'SUCCEEDED',
		executionProvenance: { originType: 'HUMAN_DECISION', producingExecutionAttemptId: record.attemptKey,
			executedBy: { ...humanIssuer, displayName: 'Fixture professional' } },
		...(performed ? { structuredResult: { personDecision: record } } : {})
	}, humanIssuer);
	emit('PwuStateChanged', 'PROFESSIONAL_WORK_UNIT', scope.pwuId, moveOf('EXECUTING', 'EXECUTING', 'SUCCEEDED', 'UNASSESSED', [planId, decisionId]), humanIssuer);
	if (supporting === 'retired-after') retireSupporting();
	const rows: StoreRows = { objects, events, content };
	return { rows, successEventId: succeeded.eventId, effectiveEventId, record, decisionType };
}

const verifyFixtureCandidate: VerifyPersonCandidate = ({ record, candidateId: decidedOn, subjectVersions }) =>
	record.candidate.fixtureCandidateId === candidateId && record.candidate.fixtureVersion === 3 &&
	Object.keys(record.candidate).length === 2 && decidedOn === candidateId && subjectVersions[candidateId] === 3 &&
	record.delivery.artifactId === deliveryId && record.delivery.semanticVersion === deliveryVersion &&
	record.delivery.contentHash === deliveryHash;

/** Native D70 excerpt: A produced bytes but never succeeded; B re-reviewed those exact bytes. */
function floorOnlyDeliveryFixture() {
	const f = fixture('approval');
	const planA = 'plan_delivery';
	const stepA = 'step_delivery';
	const planB = 'plan_delivery_review';
	const stepB = 'step_delivery_review';
	const completionAttemptB = 'attempt_delivery_review';
	const originalSuccess = f.rows.events.find((event) => event.aggregateId === planA && event.eventType === 'ExecutionStepSucceeded');
	if (originalSuccess === undefined) throw new Error('The synthetic direct producer has no success to replace');
	const native = (eventType: string, aggregateId: string, payload: Readonly<Record<string, unknown>>): StoredEvent => ({
		sequence: 0, eventId: 'evt_d70_' + eventType, eventType, aggregateType: 'EXECUTION_PLAN', aggregateId,
		commandId: null, correlationId: 'ui', actor: operator, payload
	});
	const reviewStep = ExecutionStepSchema.parse({ id: stepB, executionPlanId: planB, stepType: 'ASSURANCE_INVOCATION',
		purpose: 'Re-run the floor over the retained product without running its producer.',
		inputBindings: [{ artifactId: deliveryId, required: true }], outputBindings: [], preconditions: [], postconditions: [], stepState: 'SUCCEEDED' });
	const revision = [
		native('ExecutionPlanProposed', planB, ExecutionPlanProposedPayloadSchema.parse({ workUnitId: 'pwu_delivery', planVersion: 2,
			stepIds: [stepB], transitionIds: [], status: 'PROPOSED' })),
		native('ExecutionPlanSuperseded', planA, ExecutionPlanSupersededPayloadSchema.parse({ supersedingExecutionPlanId: planB, status: 'SUPERSEDED' })),
		native('ExecutionStepCancelled', planA, ExecutionStepCancelledPayloadSchema.parse({ stepId: stepA, stepState: 'CANCELLED', reason: 'Floor-only review.' })),
		native('ExecutionPlanApproved', planB, ExecutionPlanApprovedPayloadSchema.parse({ status: 'APPROVED' })),
		native('ExecutionPlanActivated', planB, ExecutionPlanActivatedPayloadSchema.parse({ executionPlanId: planB, workUnitId: 'pwu_delivery',
			planVersion: 2, status: 'ACTIVE', authorizedRuntimeBindingIds: [] })),
		native('ExecutionStepStarted', planB, ExecutionStepStartedPayloadSchema.parse({ stepId: stepB, stepState: 'RUNNING' })),
		native('ExecutionStepSucceeded', planB, ExecutionStepSucceededPayloadSchema.parse({ executionStepId: stepB,
			executionAttemptId: completionAttemptB, outputArtifactIds: [deliveryId], proposedEvidenceIds: [], detectedAssumptionIds: [],
			resultingExecutionState: 'SUCCEEDED', executionProvenance: { originType: 'MODEL_GENERATION',
				executedBy: { actorId: 'fixture-delivery-producer', actorType: 'AGENT', displayName: 'Fixture delivery producer' },
				producingExecutionAttemptId: stepA + '#1' } }))
	];
	const events = f.rows.events.flatMap((event) => event === originalSuccess ? revision : [event])
		.map((event, i) => ({ ...event, sequence: i + 1, commandId: 'ui-' + (i + 1) }));
	const objects = [
		...f.rows.objects.map((object) => object.id === planA ? { ...object, state: { ...object.state, status: 'SUPERSEDED',
			steps: [{ id: stepA, stepType: 'MODEL_INVOCATION', stepState: 'CANCELLED' }] } } : object),
		{ id: planB, objectType: 'EXECUTION_PLAN', firstSequence: 3,
			state: { workUnitId: 'pwu_delivery', status: 'ACTIVE', planVersion: 2, steps: [reviewStep] } }
	];
	return { ...f, rows: { ...f.rows, events, objects }, planA, stepA, planB, stepB, completionAttemptB };
}

describe('D79 archived person Decision record', () => {
	it('round trips the strict canonical common body without an event ID or its own hash', () => {
		const { record } = fixture('approval');
		const text = writePersonDecisionRecord(record);
		expect(readPersonDecisionRecord(JSON.parse(text))).toEqual(record);
		expect(text).not.toContain('effectiveEventId');
		expect(text).not.toContain('outputHash');
		expect(readPersonDecisionRecord({ ...record, extra: true })).toBeUndefined();
		expect(readPersonDecisionRecord({ ...record, candidate: { version: 1.5 } })).toBeUndefined();
	});

	it.each(['approval', 'rejection'] as const)('qualifies the exact archived %s with the supplied candidate verifier', (mode) => {
		const { rows, successEventId, effectiveEventId, decisionType } = fixture(mode);
		expect(qualifyPersonDecision(rows, successEventId, scope, sponsor, verifyFixtureCandidate)).toEqual({
			successEventId, decisionId, outputArtifactId: 'art_d79_result', effectiveEventId, decisionType,
			// The archive ends at the completion, so an approval has no sign-off yet.
			...(mode === 'approval' ? { baselineSignoffVerified: false } : {})
		});
	});

	it('withholds an archived delivery that the sponsor could not review as plain text', () => {
		const plain = fixture('approval');
		const opaque = fixture('approval', { deliveryMediaType: 'application/octet-stream' });
		const retained = ArtifactObjectSchema.parse(opaque.rows.objects.find(({ id }) => id === deliveryId)?.state);
		expect(retained).toMatchObject({
			artifactType: 'work-product', mediaType: 'application/octet-stream', securityClassification: 'unclassified', contentHash: deliveryHash
		});
		expect(opaque.record.delivery).toEqual(plain.record.delivery);
		expect(qualifyPersonDecision(plain.rows, plain.successEventId, scope, sponsor, verifyFixtureCandidate)).toBeDefined();
		expect(qualifyPersonDecision(opaque.rows, opaque.successEventId, scope, sponsor, verifyFixtureCandidate)).toBeUndefined();
	});

	it('D79 requires exact native plan version, the explicit Decision hop and HUMAN_DECISION provenance', () => {
		const f = fixture('approval');
		const mismatchedPlan: StoreRows = {
			...f.rows,
			objects: f.rows.objects.map((row) => row.id === planId ? { ...row, state: { ...row.state, semanticVersion: 2 } } : row)
		};
		const unlinkedHop: StoreRows = {
			...f.rows,
			events: f.rows.events.map((event) => event.eventType === 'PwuStateChanged' && event.aggregateId === scope.pwuId && event.payload.executionState === 'SUCCEEDED'
				? { ...event, payload: { ...event.payload, supportingObjectIds: [planId] } } : event)
		};
		const differentOrigin: StoreRows = {
			...f.rows,
			events: f.rows.events.map((event) => {
				if (event.eventId !== f.successEventId) return event;
				const parsed = ExecutionStepSucceededPayloadSchema.parse(event.payload);
				return { ...event, payload: { ...parsed, executionProvenance: {
					...parsed.executionProvenance, originType: 'MODEL_GENERATION' } } };
			})
		};
		for (const invalid of [mismatchedPlan, unlinkedHop, differentOrigin])
			expect(qualifyPersonDecision(invalid, f.successEventId, scope, sponsor, verifyFixtureCandidate)).toBeUndefined();
	});

	it('leaves an unrelated approved candidate and an ordinary HUMAN output unqualified', () => {
		for (const mode of ['different-candidate', 'ordinary'] as const) {
			const { rows, successEventId } = fixture(mode);
			expect(qualifyPersonDecision(rows, successEventId, scope, sponsor, verifyFixtureCandidate)).toBeUndefined();
		}
	});

	it.each(['approval', 'rejection'] as const)('qualifies %s with exact command Evidence from the delivery completion', (mode) => {
		const f = fixture(mode, { evidence: 'matching' });
		expect(qualifyPersonDecision(f.rows, f.successEventId, scope, sponsor, verifyFixtureCandidate)).toMatchObject({
			successEventId: f.successEventId, effectiveEventId: f.effectiveEventId, decisionId, decisionType: f.decisionType
		});
	});

	it.each([
		['that the delivery completion did not name', 'not-named'],
		['of another attempt', 'other-attempt'],
		['of another work unit', 'other-scope'],
		['whose admission names a narrower scope', 'narrowed-admission'],
		['at another version', 'other-version']
	] as const)(
		'does not credit a Decision that cites admitted command Evidence %s', (_label, scenario) => {
			const f = fixture('approval', { evidence: scenario });
			expect(qualifyPersonDecision(f.rows, f.successEventId, scope, sponsor, verifyFixtureCandidate)).toBeUndefined();
		}
	);

	it('requires the first native person attempt and the original plan semantic pin', () => {
		const retry = fixture('approval', { personAttempt: 2 });
		const revised = fixture('approval', { planPin: 2 });
		for (const f of [retry, revised])
			expect(qualifyPersonDecision(f.rows, f.successEventId, scope, sponsor, verifyFixtureCandidate)).toBeUndefined();
	});

	it('requires the candidate verifier to affirm the native Decision relation', () => {
		const { rows, successEventId } = fixture('approval');
		const declined: VerifyPersonCandidate = () => false;
		expect(qualifyPersonDecision(rows, successEventId, scope, sponsor, declined)).toBeUndefined();
	});

	it('does not infer HUMAN qualification for an older projection or absent retained content', () => {
		const { rows, successEventId, effectiveEventId } = fixture('approval');
		const legacy: StoreRows = {
			...rows,
			events: rows.events.map((event) => {
				if (event.eventId !== effectiveEventId) return event;
				const { actor: _actor, eventId: _eventId, ...historical } = event;
				return historical;
			})
		};
		expect(qualifyPersonDecision(legacy, successEventId, scope, sponsor, verifyFixtureCandidate)).toBeUndefined();
		expect(qualifyPersonDecision({ ...rows, content: null }, successEventId, scope, sponsor, verifyFixtureCandidate)).toBeUndefined();
	});


	it('RED FIRST — D70 qualifies a re-reviewed delivery with A start and recording but no A success, preserving B as the selected completion', () => {
		const f = floorOnlyDeliveryFixture();
		expect(f.rows.events.filter((event) => event.aggregateId === f.planA && event.eventType === 'ExecutionStepSucceeded'),
			'arrangement: no success may be fabricated for the producing plan').toEqual([]);
		expect(f.rows.events.find((event) => event.aggregateId === f.planA && event.eventType === 'ExecutionStepStarted'))
			.toMatchObject({ payload: { stepId: f.stepA, stepState: 'RUNNING' } });
		expect(f.rows.events.find((event) => event.aggregateId === deliveryId && event.eventType === 'ArtifactRecorded'))
			.toMatchObject({ payload: { producingPwuId: 'pwu_delivery', producingExecutionAttemptId: f.stepA + '#1' } });
		expect(f.rows.events.find((event) => event.eventType === 'ExecutionPlanSuperseded'))
			.toMatchObject({ aggregateId: f.planA, payload: { supersedingExecutionPlanId: f.planB, status: 'SUPERSEDED' } });
		expect(f.rows.objects.find((object) => object.id === f.planB)).toMatchObject({ state: { steps: [{
			id: f.stepB, executionPlanId: f.planB, stepType: 'ASSURANCE_INVOCATION', inputBindings: [{ artifactId: deliveryId, required: true }]
		}] } });
		expect(f.rows.events.find((event) => event.aggregateId === f.planB && event.eventType === 'ExecutionStepStarted'))
			.toMatchObject({ payload: { stepId: f.stepB, stepState: 'RUNNING' } });
		expect(f.rows.events.filter((event) => event.eventType === 'ExecutionStepSucceeded' &&
			(event.aggregateId === f.planA || event.aggregateId === f.planB)).at(-1)).toMatchObject({ aggregateId: f.planB,
			payload: { executionStepId: f.stepB, executionAttemptId: f.completionAttemptB, outputArtifactIds: [deliveryId],
				executionProvenance: { producingExecutionAttemptId: f.stepA + '#1' } } });
		expect(qualifyPersonDecision(f.rows, f.successEventId, scope, sponsor, verifyFixtureCandidate)).toEqual({
			successEventId: f.successEventId, decisionId, outputArtifactId: 'art_d79_result', effectiveEventId: f.effectiveEventId, decisionType: 'APPROVAL',
			baselineSignoffVerified: false
		});
	});

	it('CONTROL — a direct delivery remains qualified when an earlier superseded plan reused its step ID', () => {
		const f = fixture('approval');
		const olderPlan = 'plan_delivery_older_same_step';
		const before: StoredEvent[] = [
			{ sequence: 0, eventId: 'evt_d70_direct_older_start', eventType: 'ExecutionStepStarted', aggregateType: 'EXECUTION_PLAN', aggregateId: olderPlan,
				commandId: null, actor: operator, payload: ExecutionStepStartedPayloadSchema.parse({ stepId: 'step_delivery', stepState: 'RUNNING' }) },
			{ sequence: 0, eventId: 'evt_d70_direct_older_superseded', eventType: 'ExecutionPlanSuperseded', aggregateType: 'EXECUTION_PLAN', aggregateId: olderPlan,
				commandId: null, actor: operator, payload: ExecutionPlanSupersededPayloadSchema.parse({ supersedingExecutionPlanId: 'plan_delivery', status: 'SUPERSEDED' }) }
		];
		const rows: StoreRows = { ...f.rows, objects: [{ id: olderPlan, objectType: 'EXECUTION_PLAN', firstSequence: 0,
			state: { workUnitId: 'pwu_delivery', status: 'SUPERSEDED', steps: [{ id: 'step_delivery', stepState: 'CANCELLED' }] } }, ...f.rows.objects],
			events: [...before, ...f.rows.events].map((event, i) => ({ ...event, sequence: i + 1, commandId: 'ui-' + (i + 1) })) };
		expect(qualifyPersonDecision(rows, f.successEventId, scope, sponsor, verifyFixtureCandidate)).toBeDefined();
	});

	it.each(['origin-start', 'supersession', 'required-input', 'producing-pointer'] as const)(
		'CONTROL — D70 withholds qualification without the exact recorded %s', (missing) => {
			const f = floorOnlyDeliveryFixture();
			const rows: StoreRows = { ...f.rows,
				objects: missing === 'required-input' ? f.rows.objects.map((object) => object.id === f.planB ? {
					...object, state: { ...object.state, steps: [ExecutionStepSchema.parse({ id: f.stepB, executionPlanId: f.planB,
						stepType: 'ASSURANCE_INVOCATION', purpose: 'Recorded review without this required input.',
						inputBindings: [{ artifactId: deliveryId, required: false }], outputBindings: [], preconditions: [], postconditions: [], stepState: 'SUCCEEDED' })] }
				} : object) : f.rows.objects,
				events: f.rows.events.filter((event) => !(missing === 'origin-start' && event.aggregateId === f.planA && event.eventType === 'ExecutionStepStarted') &&
					!(missing === 'supersession' && event.eventType === 'ExecutionPlanSuperseded')).map((event) => {
					if (missing !== 'producing-pointer' || event.aggregateId !== f.planB || event.eventType !== 'ExecutionStepSucceeded') return event;
					const payload = ExecutionStepSucceededPayloadSchema.parse(event.payload);
					return { ...event, payload: { ...payload, executionProvenance: { ...payload.executionProvenance, producingExecutionAttemptId: f.stepA + '#2' } } };
				}) };
			expect(qualifyPersonDecision(rows, f.successEventId, scope, sponsor, verifyFixtureCandidate)).toBeUndefined();
		});

});

describe('D79 archive reads versioned supporting work as distinct Decision subjects', () => {
	it.each(['current', 'retired-after'] as const)('qualifies the rejected supporting product when it is %s at archive time', (supporting) => {
		const f = fixture('approval', { evidence: 'matching', supporting });
		expect(f.record).toMatchObject({
			schemaVersion: 2, supportingProducts: [{ artifactId: supportingArtifactId, semanticVersion: 1, contentHash: supportingHash }]
		});
		expect(ArtifactObjectSchema.parse(f.rows.objects.find(({ id }) => id === supportingArtifactId)?.state))
			.toMatchObject({ id: supportingArtifactId, semanticVersion: 1, contentHash: supportingHash });
		const recognized = qualifyPersonDecision(f.rows, f.successEventId, scope, sponsor, verifyFixtureCandidate);
		expect(recognized).toMatchObject({ decisionId, decisionType: 'APPROVAL' });
	});

	it.each(['retired-before', 'foreign'] as const)('withholds a supporting product that was %s at judgment', (supporting) => {
		const f = fixture('approval', { evidence: 'matching', supporting });
		expect(qualifyPersonDecision(f.rows, f.successEventId, scope, sponsor, verifyFixtureCandidate)).toBeUndefined();
	});

	it('treats retained supporting content as part of the exact archived review', () => {
		const f = fixture('rejection', { evidence: 'matching', supporting: 'current' });
		const content = f.rows.content!.map((row) => row.storageKey === 'fixture/' + supportingArtifactId ?
			{ ...row, purged: true, actualHash: null, actualSize: null } : row);
		expect(qualifyPersonDecision({ ...f.rows, content }, f.successEventId, scope, sponsor, verifyFixtureCandidate)).toBeUndefined();
	});

	it('withholds a retained supporting work product that the sponsor could not review as plain text', () => {
		const f = fixture('approval', { evidence: 'matching', supporting: 'current', supportingMediaType: 'application/json' });
		const artifact = ArtifactObjectSchema.parse(f.rows.objects.find(({ id }) => id === supportingArtifactId)?.state);
		expect(artifact).toMatchObject({ artifactType: 'work-product', mediaType: 'application/json', securityClassification: 'unclassified' });
		expect(f.record).toMatchObject({ supportingProducts: [{ artifactId: artifact.id, contentHash: artifact.contentHash }] });
		expect(qualifyPersonDecision(f.rows, f.successEventId, scope, sponsor, verifyFixtureCandidate)).toBeUndefined();
	});

	it('does not add schema-2 fields to an older canonical record', () => {
		const f = fixture('approval');
		const bytes = writePersonDecisionRecord(f.record);
		expect(JSON.parse(bytes)).toEqual(f.record);
		expect(Object.hasOwn(JSON.parse(bytes), 'supportingProducts')).toBe(false);
		expect(readPersonDecisionRecord({ ...f.record, supportingProducts: [] })).toBeUndefined();
		expect(qualifyPersonDecision(f.rows, f.successEventId, scope, sponsor, verifyFixtureCandidate)).toBeDefined();
	});
});

/*
 * EACH CHECK OF THE ARCHIVE READER, ONE CASE EACH. A case changes one recorded fact of an archive that otherwise qualifies, wherever the archive
 * records that fact, so the check that reads it is the only one left to withhold the Decision. The cases that still qualify add a record the
 * reader must pass over.
 */
type Asked = { readonly rows: StoreRows; readonly successEventId: string; readonly scope: { readonly undertakingId: string; readonly pwuId: string };
	readonly sponsor: SponsorIssuer; readonly verify: VerifyPersonCandidate };
type Base = 'delivery alone' | 'command evidence' | 'supporting work';
type RowsCase = [fact: string, edit: RowsEdit, base?: Base];

const outputId = 'art_d79_result';
const evidenceId = 'evidence_delivery_command';
const otherHash = 'sha256:' + sha256Hex('Other synthetic content.');
const PLAN_PROPOSED = ['ExecutionPlanProposed', planId] as const;
const STARTED = ['ExecutionStepStarted', planId] as const;
const PROPOSED = ['DecisionProposed', decisionId] as const;
const EFFECTIVE = ['DecisionEffective', decisionId] as const;
const OUTPUT = ['ArtifactRecorded', outputId] as const;
const COMPLETED = ['ExecutionStepSucceeded', planId] as const;
/** The step's move over its completion, the judgment's last act. */
const HOP: Which = ['PwuStateChanged', scope.pwuId, (payload) => payload.executionState === 'SUCCEEDED'];
/** The judgment's first act: what is recorded before it was there when the sponsor judged. */
const JUDGING = ['PwuShapingStarted', scope.pwuId] as const;
const ACCEPTED: Which = ['PwuStateChanged', 'pwu_delivery', (payload) => payload.newState === 'SATISFIED'];
const DELIVERY = ['ArtifactRecorded', deliveryId] as const;
const DELIVERED = ['ExecutionStepSucceeded', 'plan_delivery'] as const;
const EVIDENCE_PROPOSED = ['EvidenceProposed', evidenceId] as const;
const EVIDENCE_ADMITTED = ['EvidenceAdmitted', evidenceId] as const;
const SUPPORT_BORN = ['PwuProposed', supportingProducerId] as const;
const SUPPORT_REJECTED = ['PwuRejected', supportingProducerId] as const;

const asked = (base: Base): Asked => {
	const f = fixture('approval', { ...(base === 'delivery alone' ? {} : { evidence: 'matching' as const }),
		...(base === 'supporting work' ? { supporting: 'current' as const } : {}) });
	return { rows: f.rows, successEventId: f.successEventId, scope, sponsor, verify: verifyFixtureCandidate };
};
const qualified = ({ rows, successEventId, scope: step, sponsor: issuer, verify }: Asked) => qualifyPersonDecision(rows, successEventId, step, issuer, verify);

const person = (change: Readonly<Record<string, unknown>>) => ({ actor: { ...sponsor, ...change } });

/** The Decision's fields, the same in its proposal, its effect and its object. */
const decided = (change: Readonly<Record<string, unknown>>): RowsEdit => allOf(onPayload(PROPOSED, change), onPayload(EFFECTIVE, change), onState(decisionId, change));
/** The Decision's subjects changed by name, each at the version it had, or at the one given. */
const about = (change: (ids: readonly string[]) => readonly string[], versions: Readonly<Record<string, number>> = {}, unnamed: Readonly<Record<string, number>> = {}): RowsEdit => (rows) => {
	const held = stateOf(rows, decisionId);
	const subjectObjectIds = change(held.subjectObjectIds as string[]);
	const pinned = { ...held.subjectSemanticVersions as Record<string, number>, ...versions };
	const subjectSemanticVersions = { ...Object.fromEntries(subjectObjectIds.filter((id) => Object.hasOwn(pinned, id)).map((id) => [id, pinned[id]])), ...unnamed };
	return allOf(onPayload(PROPOSED, { subjectObjectIds }), onPayload(EFFECTIVE, { subjectObjectIds, subjectSemanticVersions }),
		onState(decisionId, { subjectObjectIds, subjectSemanticVersions }))(rows);
};
const same = (ids: readonly string[]) => ids;
const swapped = (from: string) => (ids: readonly string[]) => [...ids.map((id) => id === from ? 'obj_noted' : id), from];

/** The person's record changed, and with it the bytes, hash and size retained of it. */
const recorded = (change: Partial<Record<keyof PersonDecisionRecord | 'supportingProducts', unknown>>): RowsEdit => (rows) => {
	const { structuredResult } = eventAt(rows, COMPLETED).payload as { structuredResult: { personDecision: PersonDecisionRecord } };
	const record = { ...structuredResult.personDecision, ...change } as PersonDecisionRecord;
	const bytes = writePersonDecisionRecord(record);
	const held = { contentHash: 'sha256:' + sha256Hex(bytes), byteSize: Buffer.byteLength(bytes, 'utf8') };
	return allOf(onPayload(COMPLETED, { structuredResult: { personDecision: record } }), onArtifact(outputId, held),
		onContent(outputId, { ...held, actualHash: held.contentHash, actualSize: held.byteSize }))(rows);
};
const provenance = (change: Readonly<Record<string, unknown>>): RowsEdit => (rows) =>
	onPayload(COMPLETED, { executionProvenance: { ...eventAt(rows, COMPLETED).payload.executionProvenance as object, ...change } })(rows);
const pinnedAs = (change: Readonly<Record<string, unknown>>) =>
	recorded({ supportingProducts: [{ artifactId: supportingArtifactId, semanticVersion: 1, contentHash: supportingHash, ...change }] });
const revocation = { eventType: 'DecisionRevoked', aggregateType: 'DECISION', aggregateId: decisionId, actor: sponsor,
	payload: { revocationRationale: 'Fixture withdrawal.', status: 'REVOKED' } };
const supportMoved = (previousState: string, newState: string): RowsEdit => onEvent(SUPPORT_REJECTED, { eventType: 'PwuStateChanged',
	payload: moveOf(previousState, newState, 'SUCCEEDED', 'UNASSESSED') });
const supportBaselined = (newState: string): RowsEdit => onEvent(SUPPORT_REJECTED, { eventType: 'PwuBaselined',
	payload: { pwuId: supportingProducerId, baselineId: 'obj_fixture_baseline', newState } });
const onPlan = { aggregateType: 'EXECUTION_PLAN', aggregateId: planId };
/** The delivery changed, and before its recording another type of record's event on its ID that still says what the recording said. */
const saidOtherwise = (edit: RowsEdit): RowsEdit => (rows) => allOf(edit, added({ eventType: 'ArtifactRecorded', aggregateType: 'EVIDENCE', aggregateId: deliveryId,
	payload: eventAt(rows, DELIVERY).payload }, 'before', DELIVERY))(rows);
const laterCompletion = (aggregateId: string) => ({ ...onPlan, aggregateId, eventType: 'ExecutionStepSucceeded', payload: { executionStepId: 'step_delivery', executionAttemptId: 'attempt_later',
	outputArtifactIds: ['art_later'], proposedEvidenceIds: [], detectedAssumptionIds: [], resultingExecutionState: 'SUCCEEDED' } });

const beforeJudgment = (eventType: string, aggregateId: string, payload: Readonly<Record<string, unknown>>) =>
	added({ eventType, aggregateType: 'PROFESSIONAL_WORK_UNIT', aggregateId, payload }, 'before', JUDGING);
/** A second accepted delivery the step takes: all the archive holds of the first one, its unit and its plan, once more under other IDs. */
const secondDelivery: RowsEdit = (rows) => {
	const own = ['pwu_delivery', 'plan_delivery', 'step_delivery', deliveryId];
	const second = <T>(value: T) => JSON.parse(own.reduce((text, id) => text.replaceAll(id, id + '_second'), JSON.stringify(value))) as T;
	const events = rows.events.filter(({ aggregateId }) => own.includes(aggregateId)).map((event) => {
		const { sequence: _sequence, ...copy } = second(event);
		return added({ ...copy, eventId: event.eventId + '_second' }, 'before', JUDGING);
	});
	return allOf(...events, ...rows.objects.filter(({ id }) => own.includes(id)).map((row) => withObject(second(row))),
		onState(scope.pwuId, { dependencyIds: ['pwu_delivery', 'pwu_delivery_second'] }))(rows);
};

const WITHHELD_AS_ASKED: readonly (readonly [fact: string, change: (given: Asked) => Asked])[] = [
	['no event has the completion’s ID', (given) => ({ ...given, successEventId: 'evt_absent' })],
	['the record is of another Undertaking', (given) => ({ ...given, scope: { ...scope, undertakingId: 'und_other' } })],
	['the record is of another unit', (given) => ({ ...given, scope: { ...scope, pwuId: 'pwu_other' } })],
	['the candidate’s verifier fails', (given) => ({ ...given, verify: () => { throw new Error('Fixture failure.'); } })]
];

/** After its admission, an event of that type on the evidence, with the admission's own payload: its type alone tells them apart. */
const evidenceThen = (eventType: string): RowsEdit => (rows) =>
	added({ eventType, aggregateType: 'EVIDENCE', aggregateId: evidenceId, payload: eventAt(rows, EVIDENCE_ADMITTED).payload }, 'before', JUDGING)(rows);

const WITHHELD: readonly RowsCase[] = [
	// The completion.
	['the completion is another type of event', onEvent(COMPLETED, { eventType: 'ExecutionStepFailed' })],
	['the completion is on another type of record', onEvent(COMPLETED, { aggregateType: 'PROFESSIONAL_WORK_UNIT' })],
	['the completion is the ordinary operator’s', onEvent(COMPLETED, { actor: operator })],
	['the completion names no actor', onEvent(COMPLETED, { actor: undefined })],
	['the completion’s actor is null', onEvent(COMPLETED, { actor: null })],
	['the completion’s actor is a list', onEvent(COMPLETED, { actor: Object.assign([], sponsor) })],
	['the completion is another person’s in the same session', onEvent(COMPLETED, person({ actorId: 'another-sponsor' }))],
	['the completion is an agent’s in the sponsor’s name', onEvent(COMPLETED, person({ actorType: 'AGENT' }))],
	['the completion is the sponsor’s in another session', onEvent(COMPLETED, person({ executionInstanceId: 'another-session' }))],
	['the completion is malformed', onPayload(COMPLETED, { unknownField: true })],
	['the completion left the step failed', onPayload(COMPLETED, { resultingExecutionState: 'FAILED' })],
	['the completion also says it has no output', onPayload(COMPLETED, { noOutputResult: { reason: 'SIDE_EFFECT_ONLY', detail: 'Fixture.' } })],
	['the completion has two outputs', onPayload(COMPLETED, { outputArtifactIds: [outputId, deliveryId] })],
	['the completion was executed by the ordinary operator', provenance({ executedBy: { ...operator, displayName: 'Fixture operator' } })],
	['the completion was produced by another attempt', provenance({ producingExecutionAttemptId: stepId + '#2' })],
	// The person's record, against the step it claims.
	['the completion carries no person’s record', onPayload(COMPLETED, { structuredResult: {} })],
	['the record is of another plan', onEvent(COMPLETED, { aggregateId: 'plan_other' })],
	['the record is of another step', onPayload(COMPLETED, { executionStepId: 'step_other' })],
	['the record is of another completion', onPayload(COMPLETED, { executionAttemptId: 'attempt_other' })],
	['the record names a second attempt where the archive has one', allOf(recorded({ attemptKey: stepId + '#2' }),
		onArtifact(outputId, { producingExecutionAttemptId: stepId + '#2' }), provenance({ producingExecutionAttemptId: stepId + '#2' }))],
	// The unit and its plan.
	['two objects have the unit’s ID', (rows) => withObject(rows.objects.find((row) => row.id === scope.pwuId)!)(rows)],
	['the unit is recorded as another type of object', onObject(scope.pwuId, { objectType: 'UNDERTAKING' })],
	['the unit is of another Undertaking', onState(scope.pwuId, { undertakingId: 'und_other' })],
	['the plan is of another unit', onState(planId, { workUnitId: 'pwu_other' })],
	['the plan’s steps are not a list', onState(planId, { steps: { length: 1, 0: { id: stepId, stepType: 'TRANSFORMATION' } } })],
	['the plan has two steps', onState(planId, { steps: [{ id: stepId, stepType: 'TRANSFORMATION' }, { id: 'step_other', stepType: 'TRANSFORMATION' }] })],
	['the plan’s step is another one', onState(planId, { steps: [{ id: 'step_other', stepType: 'TRANSFORMATION' }] })],
	['the plan’s step is a model’s', onState(planId, { steps: [{ id: stepId, stepType: 'MODEL_INVOCATION' }] })],
	// The unit's own event, next after the completion.
	['nothing follows the completion', withoutEvent(HOP)],
	['the unit’s event has no ID', onEvent(HOP, { eventId: undefined })],
	['the unit’s event is of another type', onEvent(HOP, { eventType: 'PwuRejected' })],
	['the unit’s event is on another type of record', onEvent(HOP, { aggregateType: 'EXECUTION_PLAN' })],
	['the unit’s event is another unit’s', onEvent(HOP, { aggregateId: 'pwu_other' })],
	['the unit’s event is the ordinary operator’s', onEvent(HOP, { actor: operator })],
	['the unit was not executing before its event', onPayload(HOP, { previousState: 'PLANNED' })],
	['the unit was not executing after its event', onPayload(HOP, { newState: 'EVIDENCE_PENDING' })],
	['the unit’s event does not say the execution succeeded', onPayload(HOP, { executionState: 'RUNNING' })],
	['the unit’s event says it was assessed', onPayload(HOP, { assuranceState: 'SATISFIED' })],
	['the unit’s event names its records in a text', onPayload(HOP, { supportingObjectIds: planId + ' ' + decisionId })],
	['the unit’s event does not name the plan', onPayload(HOP, { supportingObjectIds: [decisionId] })],
	// The output, and what the archive must hold of any Artifact the reader opens.
	['the output is no person’s Decision', onArtifact(outputId, { artifactType: 'document' })],
	['the output is not JSON', onArtifact(outputId, { mediaType: 'text/plain' })],
	['the output was produced by another unit', onArtifact(outputId, { producingPwuId: 'pwu_delivery' })],
	['the output was produced by another attempt', onArtifact(outputId, { producingExecutionAttemptId: stepId + '#2' })],
	['the output was recorded by the ordinary operator', onEvent(OUTPUT, { actor: operator })],
	['the output has no object', withoutObject(outputId)],
	['the output’s recording has no event ID', onEvent(OUTPUT, { eventId: undefined })],
	['the output was recorded after the completion', moved(OUTPUT, 'after', HOP)],
	['the output’s recording is malformed', onPayload(OUTPUT, { unknownField: true })],
	['the output is not in the recorded state', onArtifact(outputId, { status: 'draft' })],
	['the delivery’s recording and object give no size', onArtifact(deliveryId, { byteSize: undefined })],
	['the output’s object has another status', onState(outputId, { status: 'draft' })],
	['the output’s object has another type', onState(outputId, { artifactType: 'document' })],
	['the output’s object has another media type', onState(outputId, { mediaType: 'text/plain' })],
	['the output’s object has another storage provider', onState(outputId, { storageProvider: 'elsewhere' })],
	['the output’s object has another storage key', onState(outputId, { storageKey: 'fixture/other' })],
	['the output’s object has another content hash', onState(outputId, { contentHash: otherHash })],
	['the output’s object has another size', onState(outputId, { byteSize: 1 })],
	['the output’s object names another producing unit', onState(outputId, { producingPwuId: 'pwu_delivery' })],
	['the output’s object names another producing attempt', onState(outputId, { producingExecutionAttemptId: stepId + '#2' })],
	['the output’s object has another classification', onState(outputId, { securityClassification: 'confidential' })],
	['the output’s object has another retention class', onState(outputId, { retentionClass: 'transient' })],
	['the output’s content was purged', onContent(outputId, { purged: true })],
	['the output’s content is stored under another hash', onContent(outputId, { contentHash: otherHash })],
	['the output’s bytes have another hash', onContent(outputId, { actualHash: otherHash })],
	['the output’s content is stored with another size', onContent(outputId, { byteSize: 1 })],
	['the output’s bytes have another size', onContent(outputId, { actualSize: 1 })],
	['the output’s hash is not the record’s', allOf(onArtifact(outputId, { contentHash: otherHash }), onContent(outputId, { contentHash: otherHash, actualHash: otherHash }))],
	['the output’s size is not the record’s', allOf(onArtifact(outputId, { byteSize: 1 }), onContent(outputId, { byteSize: 1, actualSize: 1 }))],
	// The step's one start.
	['the step’s start is on another type of record', onEvent(STARTED, { aggregateType: 'PROFESSIONAL_WORK_UNIT' })],
	['the step’s start is malformed', onPayload(STARTED, { unknownField: true })],
	['the step’s start left it queued', onPayload(STARTED, { stepState: 'QUEUED' })],
	['the step’s start has no event ID', onEvent(STARTED, { eventId: undefined })],
	['the step’s start is the ordinary operator’s', onEvent(STARTED, { actor: operator })],
	['the step started again before it completed', added({ ...onPlan, eventType: 'ExecutionStepStarted', payload: { stepId, stepState: 'RUNNING' } }, 'after', OUTPUT)],
	['something else was recorded while the step was performed', added({ eventType: 'EvidenceProposed', aggregateType: 'EVIDENCE', aggregateId: 'evidence_other', payload: {} }, 'after', STARTED)],
	// The Decision's events.
	['the Decision has no object', withoutObject(decisionId)],
	['the Decision is recorded as another type of object', onObject(decisionId, { objectType: 'BASELINE' })],
	['the Decision’s proposal has no event ID', onEvent(PROPOSED, { eventId: undefined })],
	['the Decision’s effect has no event ID', onEvent(EFFECTIVE, { eventId: undefined })],
	['the Decision was proposed before the step started', moved(STARTED, 'after', PROPOSED)],
	['the Decision was effective before it was proposed', moved(PROPOSED, 'after', EFFECTIVE)],
	['the Decision was effective after its output was recorded', moved(EFFECTIVE, 'after', OUTPUT)],
	['the Decision was revoked before the completion', added(revocation, 'before', COMPLETED)],
	['the Decision was proposed by the ordinary operator', onEvent(PROPOSED, { actor: operator })],
	['the Decision was made effective by the ordinary operator', onEvent(EFFECTIVE, { actor: operator })],
	['the Decision’s authority is the ordinary operator', onState(decisionId, { authority: operator })],
	['the Decision’s proposal names the ordinary operator as its authority', onPayload(PROPOSED, { authority: { ...operator, displayName: 'Fixture operator' } })],
	['the Decision’s proposal is malformed', onPayload(PROPOSED, { unknownField: true })],
	['the Decision’s effect is malformed', onPayload(EFFECTIVE, { unknownField: true })],
	// The plan's proposal.
	['the plan’s proposal is malformed', onPayload(PLAN_PROPOSED, { unknownField: true })],
	['the plan’s proposal has no event ID', onEvent(PLAN_PROPOSED, { eventId: undefined })],
	['the plan was proposed after its step started', moved(PLAN_PROPOSED, 'after', STARTED)],
	['the plan was proposed by the ordinary operator', onEvent(PLAN_PROPOSED, { actor: operator })],
	['the plan was proposed for another unit', onPayload(PLAN_PROPOSED, { workUnitId: 'pwu_other' })],
	['the plan was proposed as a second version', onPayload(PLAN_PROPOSED, { planVersion: 2 })],
	['the plan was proposed with another step', onPayload(PLAN_PROPOSED, { stepIds: ['step_other'] })],
	// What the Decision is about.
	['the Decision names a subject twice', about((ids) => [...ids, deliveryId], {}, { obj_unnamed: 1 }), 'command evidence'],
	['the Decision pins a version of something it does not name', about(same, {}, { obj_unnamed: 1 }), 'command evidence'],
	['the Decision pins no version of a subject', about((ids) => [...ids, 'obj_noted'], {}, { obj_unnamed: 1 }), 'command evidence'],
	['the Decision pins a subject below version one', about((ids) => [...ids, 'obj_noted'], { obj_noted: 0 }), 'command evidence'],
	['the Decision’s effect names another Decision', onPayload(EFFECTIVE, { decisionId: 'dec_other' })],
	['the Decision is a waiver', decided({ decisionType: 'WAIVER', selectedOption: 'REJECT' })],
	['the Decision was not proposed as a proposal', onPayload(PROPOSED, { status: 'EFFECTIVE' })],
	['the Decision was proposed as a rejection', onPayload(PROPOSED, { decisionType: 'REJECTION' })],
	['the approval selects to reject', decided({ selectedOption: 'REJECT' })],
	['the Decision was proposed with another option', onPayload(PROPOSED, { selectedOption: 'REJECT' })],
	['the Decision has a blank rationale', decided({ rationale: withResidualRisks('  ', 'None in this fixture.') })],
	['the Decision names no residual risks', decided({ rationale: 'A rationale alone.' })],
	['the Decision was proposed with another rationale', onPayload(PROPOSED, { rationale: 'Another rationale.' })],
	['the Decision’s object has another rationale', onState(decisionId, { rationale: 'Another rationale.' })],
	['the Decision was proposed about its subjects in another order', (rows) => onPayload(PROPOSED, { subjectObjectIds: [...stateOf(rows, decisionId).subjectObjectIds as string[]].reverse() })(rows)],
	['the Decision’s object is a rejection', onState(decisionId, { decisionType: 'REJECTION' })],
	['the Decision’s object selects to reject', onState(decisionId, { selectedOption: 'REJECT' })],
	['the Decision’s object names no subjects', onState(decisionId, { subjectObjectIds: undefined })],
	['the Decision’s object names one subject more', (rows) => onState(decisionId, { subjectObjectIds: [...stateOf(rows, decisionId).subjectObjectIds as string[], 'obj_noted'] })(rows)],
	['the Decision’s object pins one version more', (rows) => onState(decisionId, { subjectSemanticVersions: { ...stateOf(rows, decisionId).subjectSemanticVersions as object, obj_noted: 1 } })(rows)],
	['the Decision’s object pins another version', (rows) => onState(decisionId, { subjectSemanticVersions: { ...stateOf(rows, decisionId).subjectSemanticVersions as object, [scope.pwuId]: 2 } })(rows)],
	['the Decision was superseded', onState(decisionId, { status: 'SUPERSEDED' })],
	['the Decision was superseded and then revoked', allOf(onState(decisionId, { status: 'SUPERSEDED' }), added(revocation, 'after', HOP))],
	['the Decision is revoked and no event says so', onState(decisionId, { status: 'REVOKED' })],
	// The delivered work.
	['the delivery’s content is gone', onContent(deliveryId, { purged: true })],
	['the delivery is at another version', onState(deliveryId, { semanticVersion: deliveryVersion + 1 })],
	['the delivery is no work product', onArtifact(deliveryId, { artifactType: 'document' })],
	['the delivery is no work product, and another type of record says that it is', saidOtherwise(onArtifact(deliveryId, { artifactType: 'document' }))],
	['the delivery is classified', onArtifact(deliveryId, { securityClassification: 'confidential' })],
	['the delivery is not the content the record pins', allOf(onArtifact(deliveryId, { contentHash: otherHash }), onContent(deliveryId, { contentHash: otherHash, actualHash: otherHash }))],
	['the delivery is not the content the record pins, and another type of record says that it is', saidOtherwise(allOf(onArtifact(deliveryId, { contentHash: otherHash }),
		onContent(deliveryId, { contentHash: otherHash, actualHash: otherHash })))],
	['the delivery is no subject of the Decision', about((ids) => ids.map((id) => id === deliveryId ? 'obj_noted' : id), { obj_noted: deliveryVersion }), 'command evidence'],
	['the Decision pins the delivery at another version', about(same, { [deliveryId]: deliveryVersion + 1 }), 'command evidence'],
	['the Decision’s first subject is not the unit', about(swapped(scope.pwuId), { obj_noted: 1 }), 'command evidence'],
	['the Decision’s second subject is not the plan', about(swapped(planId), { obj_noted: 1 }), 'command evidence'],
	['the Decision’s third subject is not the delivery', about(swapped(deliveryId), { obj_noted: 1 }), 'command evidence'],
	['the unit has moved to another version', onState(scope.pwuId, { semanticVersion: 2 })],
	['the Decision pins the plan at another version', about(same, { [planId]: 2 }), 'command evidence'],
	['the Decision considers a piece of evidence twice', allOf(onPayload(PROPOSED, { consideredEvidenceIds: [evidenceId, evidenceId] }),
		onState(decisionId, { consideredEvidenceIds: [evidenceId, evidenceId] })), 'command evidence'],
	['the Decision’s object considers no evidence', onState(decisionId, { consideredEvidenceIds: undefined })],
	['the delivery was produced by no unit', onArtifact(deliveryId, { producingPwuId: undefined })],
	['the delivery was produced by the person’s own unit', allOf(onArtifact(deliveryId, { producingPwuId: scope.pwuId }), onState('plan_delivery', { workUnitId: scope.pwuId })), 'delivery alone'],
	['the delivery’s producer is of another Undertaking', onState('pwu_delivery', { undertakingId: 'und_other' })],
	['an event of the delivery’s producer has no ID', onEvent(ACCEPTED, { eventId: undefined })],
	['the delivery was not accepted, and another one was', allOf(secondDelivery, withoutEvent(ACCEPTED))],
	// The completion that delivered it.
	['the delivery’s completion has no event ID', onEvent(DELIVERED, { eventId: undefined })],
	['two events have the ID of the delivery’s completion', (rows) => added({ ...onPlan, eventType: 'ExecutionStepReady', payload: {}, eventId: eventAt(rows, DELIVERED).eventId! }, 'before', DELIVERY)(rows)],
	['the delivery’s completion is on another type of record', onEvent(DELIVERED, { aggregateType: 'PROFESSIONAL_WORK_UNIT' })],
	// The evidence the Decision considers.
	['the evidence is no subject of the Decision and has no version', allOf(onState(evidenceId, { semanticVersion: undefined }), about((ids) => ids.filter((id) => id !== evidenceId))), 'command evidence'],
	['the evidence has no object', withoutObject(evidenceId)],
	['the evidence’s object is of another unit’s commands', onState(evidenceId, { scope: 'commands run by the executing model for work unit pwu_other' })],
	['the evidence’s object is of another attempt', onState(evidenceId, { contentReference: { producingExecutionAttemptId: 'step_other#1' } })],
	['the evidence’s proposal has no event ID', onEvent(EVIDENCE_PROPOSED, { eventId: undefined })],
	['the evidence was proposed after the delivery completed', moved(EVIDENCE_PROPOSED, 'after', DELIVERED)],
	['the evidence was never admitted', withoutEvent(EVIDENCE_ADMITTED)],
	['the evidence was invalidated after it was admitted', evidenceThen('EvidenceInvalidated')],
	['the evidence expired after it was admitted', evidenceThen('EvidenceExpired')],
	['the evidence was rejected after it was admitted', evidenceThen('EvidenceRejected')],
	['the evidence has an event that is neither its proposal nor its admission', added({ eventType: 'EvidenceCited', aggregateType: 'EVIDENCE', aggregateId: evidenceId,
		payload: {} }, 'after', EVIDENCE_ADMITTED)],
	['the evidence’s admission has no event ID', onEvent(EVIDENCE_ADMITTED, { eventId: undefined })],
	['the evidence was admitted before it was proposed', moved(EVIDENCE_ADMITTED, 'before', EVIDENCE_PROPOSED)],
	['the evidence’s proposal is malformed', onPayload(EVIDENCE_PROPOSED, { unknownField: true })],
	['the evidence was proposed as admissible', onPayload(EVIDENCE_PROPOSED, { status: 'ADMISSIBLE' })],
	['the evidence was proposed for another unit’s commands', onPayload(EVIDENCE_PROPOSED, { scope: 'commands run by the executing model for work unit pwu_other' })],
	['the evidence was proposed for another attempt', onPayload(EVIDENCE_PROPOSED, { contentReference: { producingExecutionAttemptId: 'step_other#1' } })],
	['the evidence’s admission is malformed', onPayload(EVIDENCE_ADMITTED, { unknownField: true })],
	['the evidence’s admission is of other evidence', onPayload(EVIDENCE_ADMITTED, { evidenceId: 'evidence_other' })],
	['the evidence was not admitted as admissible', onPayload(EVIDENCE_ADMITTED, { status: 'REJECTED' })],
	// The supporting work.
	['the Decision names its evidence before its supporting work', about((ids) => [...ids.slice(0, 4), ids[5]!, ids[4]!])],
	['the supporting work is the Decision’s own output', allOf(pinnedAs({ artifactId: outputId }), about((ids) => ids.map((id) => id === supportingArtifactId ? outputId : id), { [outputId]: 1 }))],
	['the supporting work is the Decision itself', allOf(pinnedAs({ artifactId: decisionId }), about((ids) => ids.map((id) => id === supportingArtifactId ? decisionId : id), { [decisionId]: 1 }))],
	['the supporting work’s object is malformed', onState(supportingArtifactId, { unknownField: true })],
	['the supporting work’s object says it is a Baseline', onState(supportingArtifactId, { objectType: 'BASELINE' })],
	['the supporting work’s object has another ID', onState(supportingArtifactId, { id: deliveryId })],
	['the supporting work is pinned at a second version', allOf(pinnedAs({ semanticVersion: 2 }), onState(supportingArtifactId, { semanticVersion: 2 }), about(same, { [supportingArtifactId]: 2 }))],
	['the supporting work is at another version than its pin', onState(supportingArtifactId, { semanticVersion: 2 })],
	['the Decision pins the supporting work at another version', about(same, { [supportingArtifactId]: 2 })],
	['the supporting work is no work product', onArtifact(supportingArtifactId, { artifactType: 'document' })],
	['the supporting work is classified', onArtifact(supportingArtifactId, { securityClassification: 'confidential' })],
	['the supporting work is not the content the record pins', pinnedAs({ contentHash: otherHash })],
	['the supporting work was produced by no unit', onArtifact(supportingArtifactId, { producingPwuId: undefined })],
	// The unit that made it, as it stood at the judgment.
	['the supporting work’s unit has no object', withoutObject(supportingProducerId)],
	['the supporting work is the person’s own unit’s', onArtifact(supportingArtifactId, { producingPwuId: scope.pwuId })],
	['the supporting work’s unit is of another Undertaking', onState(supportingProducerId, { undertakingId: 'und_other' })],
	['the supporting work’s unit was never proposed', withoutEvent(SUPPORT_BORN)],
	['the supporting work’s unit was proposed in a malformed event', onPayload(SUPPORT_BORN, { unknownField: true })],
	['the supporting work’s unit was proposed under another ID', onPayload(SUPPORT_BORN, { pwuId: 'pwu_other' })],
	['an event of the supporting work’s unit has no ID', onEvent(SUPPORT_REJECTED, { eventId: undefined })],
	['an event of the supporting work’s unit comes before its proposal', moved(SUPPORT_REJECTED, 'before', SUPPORT_BORN)],
	['an event of the supporting work’s unit is of no known type', onEvent(SUPPORT_REJECTED, { eventType: 'PwuMystery' })],
	['an event of the supporting work’s unit is another record’s type', onEvent(SUPPORT_REJECTED, { eventType: 'DecisionRevoked', payload: revocation.payload })],
	['an event of the supporting work’s unit is malformed', onPayload(SUPPORT_REJECTED, { unknownField: true })],
	['the supporting work’s unit moved to superseded', supportMoved('PROPOSED', 'SUPERSEDED')],
	['the supporting work’s unit moved from a state it was not in', supportMoved('READY', 'PLANNED')],
	['the supporting work’s unit was baselined as superseded', supportBaselined('SUPERSEDED')]
];

const STILL_QUALIFIES: readonly RowsCase[] = [
	['the archive has supporting work, evidence and a delivery', (rows) => rows],
	['the archive has evidence and a delivery', (rows) => rows, 'command evidence'],
	['the archive has a delivery alone', (rows) => rows, 'delivery alone'],
	['the archive lists its events last to first', (rows) => ({ ...rows, events: [...rows.events].reverse() })],
	['the step starts again after it completed', added({ ...onPlan, eventType: 'ExecutionStepStarted', payload: { stepId, stepState: 'RUNNING' } }, 'after', HOP)],
	['another type of record has the output’s ID after the judgment', added({ eventType: 'ArtifactRecorded', aggregateType: 'EVIDENCE', aggregateId: outputId, payload: {} }, 'after', HOP)],
	['the Decision was revoked after the completion', allOf(onState(decisionId, { status: 'REVOKED' }), added(revocation, 'after', HOP))],
	['another type of record repeats the delivery’s recording', saidOtherwise((rows) => rows)],
	['another delivery was accepted too', secondDelivery],
	['the delivery’s unit replaced the step’s input before the judgment', (rows) => allOf(
		withObject({ id: 'pwu_first', objectType: 'PROFESSIONAL_WORK_UNIT', firstSequence: 1, state: { undertakingId: scope.undertakingId } }),
		beforeJudgment('PwuProposed', 'pwu_first', { ...eventAt(rows, ['PwuProposed', 'pwu_delivery']).payload, pwuId: 'pwu_first' }),
		beforeJudgment('PwuSuperseded', 'pwu_first', { supersedingWorkUnitId: 'pwu_delivery', workLifecycleState: 'SUPERSEDED' }),
		onState(scope.pwuId, { dependencyIds: ['pwu_first'] }))(rows)],
	['the delivery’s unit was replaced after the judgment', allOf(onState('pwu_delivery', { workLifecycleState: 'SUPERSEDED', supersedingWorkUnitId: 'pwu_next' }),
		added({ eventType: 'PwuSuperseded', aggregateType: 'PROFESSIONAL_WORK_UNIT', aggregateId: 'pwu_delivery',
			payload: { supersedingWorkUnitId: 'pwu_next', workLifecycleState: 'SUPERSEDED' } }, 'after', HOP))],
	['the delivery’s plan completes again after the judgment', added(laterCompletion('plan_delivery'), 'after', HOP)],
	['a record that is no plan completes for the delivery’s unit', allOf(withObject({ id: 'dec_like_a_plan', objectType: 'DECISION', firstSequence: 1, state: { workUnitId: 'pwu_delivery' } }),
		added(laterCompletion('dec_like_a_plan'), 'before', JUDGING))],
	['other evidence was proposed', added({ eventType: 'EvidenceProposed', aggregateType: 'EVIDENCE', aggregateId: 'evidence_other', payload: {} }, 'after', EVIDENCE_PROPOSED)],
	['another type of record has the evidence’s ID', added({ eventType: 'EvidenceInvalidated', aggregateType: 'ARTIFACT', aggregateId: evidenceId, payload: {} }, 'after', EVIDENCE_ADMITTED)],
	['another type of record has the supporting unit’s ID', added({ eventType: 'DecisionRevoked', aggregateType: 'DECISION', aggregateId: supportingProducerId, payload: {} }, 'after', SUPPORT_REJECTED)],
	['another unit was proposed before the judgment', added({ eventType: 'PwuProposed', aggregateType: 'PROFESSIONAL_WORK_UNIT', aggregateId: 'pwu_other', payload: {} }, 'after', SUPPORT_REJECTED)],
	['the supporting work’s unit has an event with no state', added({ eventType: 'ClarificationRequested', aggregateType: 'PROFESSIONAL_WORK_UNIT', aggregateId: supportingProducerId,
		payload: { pwuId: supportingProducerId, question: 'Fixture question?' } }, 'after', SUPPORT_REJECTED)],
	['the supporting work’s unit moved on from the state it was in', supportMoved('PROPOSED', 'PLANNED')],
	['the supporting work’s unit was baselined', supportBaselined('BASELINED')]
];

describe('D79 the archive reader, one recorded fact at a time', () => {
	it.each(WITHHELD_AS_ASKED)('withholds the Decision when %s', (_fact, change) => {
		expect(qualified(asked('supporting work'))).toBeDefined();
		expect(qualified(change(asked('supporting work')))).toBeUndefined();
	});

	it.each(WITHHELD)('withholds the Decision when %s', (_fact, edit, base = 'supporting work') => {
		const given = asked(base);
		expect(qualified(given)).toBeDefined();
		expect(qualified({ ...given, rows: edit(given.rows) })).toBeUndefined();
	});

	it.each<RowsCase>([
		['its type is of another kind', onState(typeId, { pwuKind: 'REQUIREMENTS_SPECIFICATION' })],
		['its type records no kind', onState(typeId, { pwuKind: undefined })],
		['the archive does not hold its type', withoutObject(typeId)],
		['it names no type', onState(scope.pwuId, { pwuTypeId: undefined })]
	])('L17c-7 (red first): a step is no Baseline Acceptance, so its Decision is not qualified, when %s', (_fact, edit) => {
		const given = asked('supporting work');
		expect(qualified(given)).toBeDefined();
		expect(qualified({ ...given, rows: edit(given.rows) })).toBeUndefined();
	});

	it.each(STILL_QUALIFIES)('still qualifies the Decision when %s', (_fact, edit, base = 'supporting work') => {
		const given = asked(base);
		expect(qualified({ ...given, rows: edit(given.rows) })).toMatchObject({ decisionId, outputArtifactId: outputId, decisionType: 'APPROVAL' });
	});

	const success = () => eventAt(asked('delivery alone').rows, COMPLETED);
	it('keys a completion by its event, plan, step and attempt', () => {
		expect(personCompletionKey(success())).toBe(JSON.stringify([asked('delivery alone').successEventId, planId, stepId, 'attempt_d79']));
	});

	it.each([
		['has no event ID', { eventId: undefined }],
		['is another type of event', { eventType: 'ExecutionStepFailed' }],
		['is on another type of record', { aggregateType: 'PROFESSIONAL_WORK_UNIT' }],
		['is malformed', { payload: { ...success().payload, unknownField: true } }],
		['left its step failed', { payload: { ...success().payload, resultingExecutionState: 'FAILED' } }]
	] as const)('gives no key to a completion that %s', (_fact, change) => {
		expect(personCompletionKey({ ...success(), ...change } as StoredEvent)).toBeUndefined();
	});
});
