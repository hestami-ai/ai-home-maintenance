// D79 delivery work-product eligibility.
// The route supplies the typed, current records and the explicit selection. This seam writes nothing and never
// chooses a product or establishes baseline identity. The chosen product's underlying bytes stay in the content store.
import {
	ArtifactRecordedPayloadSchema,
	DomainEventSchema,
	ExecutionPlanActivatedPayloadSchema,
	ExecutionPlanApprovedPayloadSchema,
	ExecutionPlanProposedPayloadSchema,
	ExecutionPlanSupersededPayloadSchema,
	ExecutionStepCancelledPayloadSchema,
	ExecutionStepSchema,
	ExecutionStepStartedPayloadSchema,
	ExecutionStepSucceededPayloadSchema,
	type DomainEvent
} from '@janumipwb/rph-contracts';
import type { ObjectRow } from '@janumipwb/rph-engine';
import { createInMemoryArtifactStore, type ArtifactStore } from '@janumipwb/rph-ports';
import { effectiveDependencyIds, effectiveParentId, successorLinkOf } from '@janumipwb/rph-projections';
import { describe, expect, it, vi } from 'vitest';
import { resolvePersonDeliveryWorkProduct } from './person-delivery-work-product.js';

const undertakingId = 'und-test';
const acceptancePwuId = 'pwu-person';
const acceptanceTypeId = 'type-person';
const producingTypeId = 'type-producer';
const oldGroupId = 'pwu-old-group';
const liveGroupId = 'pwu-live-group';
const keptChildId = 'pwu-kept-child';
const oldChildId = 'pwu-old-child';
const liveChildId = 'pwu-live-child';
const timestamp = '2026-12-15T12:00:00Z';

const operator = { actorId: 'fixture-operator', actorType: 'HUMAN', displayName: 'Fixture operator' } as const;
const producer = { actorId: 'fixture-producer', actorType: 'AGENT', displayName: 'Fixture producer' } as const;

function row(id: string, state: Record<string, unknown>): ObjectRow {
	return { id, revision: 1, state: { semanticVersion: 1, ...state } };
}

function unit(id: string, workLifecycleState: string, state: Record<string, unknown> = {}): ObjectRow {
	return row(id, {
		undertakingId,
		pwuTypeId: producingTypeId,
		workLifecycleState,
		dependencyIds: [],
		...state
	});
}

/** A typed record-plane event. The arrays form an ordered excerpt, not a complete run. */
function event(
	aggregateType: string,
	aggregateId: string,
	aggregateRevision: number,
	eventType: string,
	payload: unknown
): DomainEvent {
	const id = [aggregateId, eventType, aggregateRevision].join('-');
	return DomainEventSchema.parse({
		eventId: id,
		eventType,
		eventSchemaVersion: 1,
		aggregateType,
		aggregateId,
		aggregateRevision,
		occurredAt: timestamp,
		recordedAt: timestamp,
		actor: operator,
		correlationId: 'fixture-delivery',
		commandId: 'command-' + id,
		payload
	});
}

async function recordedProduct(
	store: Pick<ArtifactStore, 'put'>,
	producingPwuId: string,
	bytes: string,
	options: { readonly recordedAttemptNumber?: number; readonly idSuffix?: string } = {}
) {
	const recordId = producingPwuId + (options.idSuffix ?? '');
	const planId = 'plan-' + recordId;
	const stepId = 'step-' + recordId;
	const artifactId = 'art-' + recordId;
	const producingExecutionAttemptId = stepId + '#' + (options.recordedAttemptNumber ?? 1);
	const executionAttemptId = 'completion-attempt-' + recordId;
	const ref = await store.put({
		tenantPrefix: 'fixture-tenant',
		bytes,
		mediaType: 'text/plain',
		purgeability: 'RETAINED_BY_PARTICIPATION'
	});
	const artifact = ArtifactRecordedPayloadSchema.parse({
		...ref,
		artifactType: 'work-product',
		mediaType: 'text/plain',
		producingPwuId,
		producingExecutionAttemptId,
		securityClassification: 'unclassified',
		retentionClass: 'retained-by-participation',
		status: 'recorded'
	});
	const start = event(
		'EXECUTION_PLAN',
		planId,
		3,
		'ExecutionStepStarted',
		ExecutionStepStartedPayloadSchema.parse({ stepId, stepState: 'RUNNING' })
	);
	const recorded = event('ARTIFACT', artifactId, 0, 'ArtifactRecorded', artifact);
	const completion = event(
		'EXECUTION_PLAN',
		planId,
		4,
		'ExecutionStepSucceeded',
		ExecutionStepSucceededPayloadSchema.parse({
			executionStepId: stepId,
			executionAttemptId,
			outputArtifactIds: [artifactId],
			proposedEvidenceIds: [],
			detectedAssumptionIds: [],
			resultingExecutionState: 'SUCCEEDED',
			executionProvenance: { executedBy: producer }
		})
	);
	const selection = {
		undertakingId,
		acceptancePwuId,
		artifactId,
		semanticVersion: 1,
		contentHash: ref.contentHash
	};
	return {
		selection,
		ref,
		artifact: row(artifactId, artifact),
		plan: row(planId, {
			workUnitId: producingPwuId,
			status: 'ACTIVE',
			steps: [{ id: stepId, stepType: 'MODEL_INVOCATION', stepState: 'SUCCEEDED' }]
		}),
		events: [start, recorded, completion],
		provenance: {
			producingPwuId,
			planId,
			stepId,
			producingExecutionAttemptId,
			executionAttemptId,
			completionEventId: completion.eventId
		}
	};
}

async function fixture(recordedAttemptNumber = 1) {
	const content = createInMemoryArtifactStore();
	const previous = await recordedProduct(content, keptChildId, 'Earlier completed work product\n', {
		idSuffix: '-previous'
	});
	const current = await recordedProduct(content, keptChildId, 'Candidate work product\r\nCafé\n', {
		recordedAttemptNumber
	});
	const stale = await recordedProduct(content, oldChildId, 'Superseded work product\n');
	const other = await recordedProduct(content, liveChildId, 'Another eligible work product\n');
	const get = vi.fn((key: string) => content.get(key));
	const records = {
		pwus: [
			unit(acceptancePwuId, 'PROPOSED', { pwuTypeId: acceptanceTypeId, dependencyIds: [oldGroupId] }),
			unit(oldGroupId, 'SUPERSEDED', { supersedingWorkUnitId: liveGroupId }),
			unit(liveGroupId, 'SATISFIED'),
			// The child was kept during replacement. D72 resolves its original parent to the new group.
			unit(keptChildId, 'SATISFIED', { parentWorkUnitId: oldGroupId }),
			unit(oldChildId, 'SUPERSEDED', { parentWorkUnitId: oldGroupId, supersedingWorkUnitId: liveChildId }),
			unit(liveChildId, 'SATISFIED', { parentWorkUnitId: liveGroupId })
		],
		pwuTypes: [
			row(acceptanceTypeId, { workDischarge: 'HUMAN' }),
			row(producingTypeId, { workDischarge: 'MODEL' })
		],
		executionPlans: [
			stale.plan,
			{ ...previous.plan, state: { ...previous.plan.state, status: 'SUPERSEDED' } },
			current.plan,
			other.plan
		],
		artifacts: [stale.artifact, previous.artifact, current.artifact, other.artifact],
		events: [...stale.events, ...previous.events, ...current.events, ...other.events],
		content: { get }
	};
	return { records, current, previous, stale, other, get };
}

/** D70/RD5: A produced the bytes but its floor did not conclude; B reviews them without running a producer. */
async function floorOnlyReviewFixture() {
	const f = await fixture();
	const planA = f.current.plan.id;
	const stepA = f.current.provenance.stepId;
	const planB = 'plan-floor-only-review';
	const stepB = 'step-floor-only-review';
	const attemptB = 'completion-attempt-floor-only-review';
	const artifactId = f.current.selection.artifactId;
	const proposedB = event('EXECUTION_PLAN', planB, 0, 'ExecutionPlanProposed', ExecutionPlanProposedPayloadSchema.parse({
		workUnitId: keptChildId, planVersion: 2, stepIds: [stepB], transitionIds: [], status: 'PROPOSED'
	}));
	const supersededA = event('EXECUTION_PLAN', planA, 4, 'ExecutionPlanSuperseded', ExecutionPlanSupersededPayloadSchema.parse({
		supersedingExecutionPlanId: planB, status: 'SUPERSEDED'
	}));
	const cancelledA = event('EXECUTION_PLAN', planA, 5, 'ExecutionStepCancelled', ExecutionStepCancelledPayloadSchema.parse({
		stepId: stepA, stepState: 'CANCELLED', reason: 'Synthetic floor-only review supersedes the waiting producing plan.'
	}));
	const approvedB = event('EXECUTION_PLAN', planB, 1, 'ExecutionPlanApproved', ExecutionPlanApprovedPayloadSchema.parse({ status: 'APPROVED' }));
	const activatedB = event('EXECUTION_PLAN', planB, 2, 'ExecutionPlanActivated', ExecutionPlanActivatedPayloadSchema.parse({
		executionPlanId: planB, workUnitId: keptChildId, planVersion: 2, status: 'ACTIVE', authorizedRuntimeBindingIds: []
	}));
	const startedB = event('EXECUTION_PLAN', planB, 3, 'ExecutionStepStarted', ExecutionStepStartedPayloadSchema.parse({
		stepId: stepB, stepState: 'RUNNING'
	}));
	const completedB = event('EXECUTION_PLAN', planB, 4, 'ExecutionStepSucceeded', ExecutionStepSucceededPayloadSchema.parse({
		executionStepId: stepB, executionAttemptId: attemptB, outputArtifactIds: [artifactId],
		proposedEvidenceIds: [], detectedAssumptionIds: [], resultingExecutionState: 'SUCCEEDED',
		executionProvenance: { originType: 'MODEL_GENERATION', executedBy: producer,
			producingExecutionAttemptId: f.current.provenance.producingExecutionAttemptId }
	}));
	const reviewStep = ExecutionStepSchema.parse({
		id: stepB, executionPlanId: planB, stepType: 'ASSURANCE_INVOCATION',
		purpose: 'Re-run the floor over the recorded product; no producer runs.',
		inputBindings: [{ artifactId, required: true }], outputBindings: [], preconditions: [], postconditions: [], stepState: 'SUCCEEDED'
	});
	const records = {
		...f.records,
		executionPlans: [
			...f.records.executionPlans.map((plan) => plan.id === planA ? {
				...plan, revision: 5, state: { ...plan.state, status: 'SUPERSEDED',
					steps: [{ id: stepA, stepType: 'MODEL_INVOCATION', stepState: 'CANCELLED' }] }
			} : plan),
			{ ...row(planB, { workUnitId: keptChildId, planVersion: 2, status: 'ACTIVE', steps: [reviewStep] }), revision: 4 }
		],
		// A has its start and ArtifactRecorded, but no success. B is the latest successful completion naming A's product.
		events: [
			...f.records.events.filter((entry) => entry.eventId !== f.current.provenance.completionEventId),
			proposedB, supersededA, cancelledA, approvedB, activatedB, startedB, completedB
		]
	};
	return { ...f, records, planA, stepA, planB, stepB, attemptB, supersededA, startedB, completedB };
}

describe('D79 — eligibility of an explicitly selected delivery work product', () => {
	it('uses the current accepted child under the replacement ancestor and verifies its exact recorded bytes', async () => {
		const { records, current, get } = await fixture();
		const successor = (id: string) => successorLinkOf(records.pwus.find((candidate) => candidate.id === id)?.state);

		expect(effectiveDependencyIds([oldGroupId], successor)).toEqual([liveGroupId]);
		expect(effectiveParentId(oldGroupId, successor)).toBe(liveGroupId);

		const result = await resolvePersonDeliveryWorkProduct(records, current.selection);

		expect(result).toMatchObject({
			ok: true,
			product: {
				artifactId: current.selection.artifactId,
				semanticVersion: current.selection.semanticVersion,
				contentHash: current.selection.contentHash,
				...current.provenance
			}
		});
		expect(get.mock.calls).toEqual([[current.ref.storageKey]]);
	});

	it('keeps a direct accepted product when an earlier superseded plan reused the same step ID', async () => {
		const { records, current, get } = await fixture();
		const olderPlanId = current.plan.id + '-earlier-same-step';
		const stepId = current.provenance.stepId;
		const olderPlan = row(olderPlanId, { workUnitId: keptChildId, status: 'SUPERSEDED',
			steps: [{ id: stepId, stepType: 'MODEL_INVOCATION', stepState: 'CANCELLED' }] });
		const started = event('EXECUTION_PLAN', olderPlanId, 3, 'ExecutionStepStarted',
			ExecutionStepStartedPayloadSchema.parse({ stepId, stepState: 'RUNNING' }));
		const superseded = event('EXECUTION_PLAN', olderPlanId, 4, 'ExecutionPlanSuperseded',
			ExecutionPlanSupersededPayloadSchema.parse({ supersedingExecutionPlanId: current.plan.id, status: 'SUPERSEDED' }));
		const cancelled = event('EXECUTION_PLAN', olderPlanId, 5, 'ExecutionStepCancelled',
			ExecutionStepCancelledPayloadSchema.parse({ stepId, stepState: 'CANCELLED' }));
		const withOlderStart = { ...records, executionPlans: [olderPlan, ...records.executionPlans],
			events: [started, superseded, cancelled, ...records.events] };

		await expect(resolvePersonDeliveryWorkProduct(withOlderStart, current.selection)).resolves.toMatchObject({
			ok: true, product: { artifactId: current.selection.artifactId, ...current.provenance }
		});
		expect(get.mock.calls).toEqual([[current.ref.storageKey]]);
	});

	it('D70 offers the accepted product after a floor-only review succeeds, without inventing a success for its producing attempt', async () => {
		const f = await floorOnlyReviewFixture();
		const artifactId = f.current.selection.artifactId;
		expect(f.records.events.filter((entry) => entry.aggregateId === f.planA && entry.eventType === 'ExecutionStepSucceeded')).toEqual([]);
		expect(f.records.events.find((entry) => entry.aggregateId === f.planA && entry.eventType === 'ExecutionStepStarted'))
			.toMatchObject({ payload: { stepId: f.stepA } });
		expect(f.records.events.find((entry) => entry.aggregateId === artifactId && entry.eventType === 'ArtifactRecorded'))
			.toMatchObject({ payload: { producingPwuId: keptChildId, producingExecutionAttemptId: f.current.provenance.producingExecutionAttemptId } });
		expect(f.supersededA).toMatchObject({ aggregateId: f.planA, payload: { supersedingExecutionPlanId: f.planB, status: 'SUPERSEDED' } });
		expect(f.records.executionPlans.find((plan) => plan.id === f.planB)).toMatchObject({ state: { status: 'ACTIVE', steps: [{
			id: f.stepB, stepType: 'ASSURANCE_INVOCATION', inputBindings: [{ artifactId, required: true }], stepState: 'SUCCEEDED'
		}] } });
		expect(f.startedB).toMatchObject({ payload: { stepId: f.stepB } });
		expect(f.records.events.at(-1)).toBe(f.completedB);
		expect(f.completedB).toMatchObject({ payload: { outputArtifactIds: [artifactId], executionProvenance: {
			producingExecutionAttemptId: f.current.provenance.producingExecutionAttemptId
		} } });

		const result = await resolvePersonDeliveryWorkProduct(f.records, f.current.selection);

		expect(result).toMatchObject({ ok: true, product: {
			artifactId, semanticVersion: f.current.selection.semanticVersion, contentHash: f.current.selection.contentHash,
			producingPwuId: keptChildId, producingExecutionAttemptId: f.current.provenance.producingExecutionAttemptId,
			planId: f.planB, stepId: f.stepB, executionAttemptId: f.attemptB, completionEventId: f.completedB.eventId
		} });
		expect(f.get.mock.calls).toEqual([[f.current.ref.storageKey]]);
	});

	it.each(['missing supersession', 'stale producing attempt'] as const)(
		'D70 refuses floor-only reuse with %s before reading content', async (caseName) => {
			const f = await floorOnlyReviewFixture();
			const events = caseName === 'missing supersession'
				? f.records.events.filter((entry) => entry.eventId !== f.supersededA.eventId)
				: f.records.events.map((entry) => entry === f.completedB ? {
					...entry,
					payload: ExecutionStepSucceededPayloadSchema.parse({ ...ExecutionStepSucceededPayloadSchema.parse(entry.payload), executionProvenance: {
						originType: 'MODEL_GENERATION', executedBy: producer,
						producingExecutionAttemptId: f.previous.provenance.producingExecutionAttemptId
					} })
				} : entry);
			const records = { ...f.records, events };

			await expect(resolvePersonDeliveryWorkProduct(records, f.current.selection)).resolves.toMatchObject({ ok: false });
			expect(f.get).not.toHaveBeenCalled();
		});

	it('refuses the selected superseded predecessor even though its recorded output and bytes remain intact', async () => {
		const { records, stale, get } = await fixture();

		await expect(resolvePersonDeliveryWorkProduct(records, stale.selection)).resolves.toMatchObject({ ok: false });
		expect(get).not.toHaveBeenCalled();
	});

	it('refuses the earlier successful output of the same current producer once a later completion names its accepted work', async () => {
		const { records, previous, get } = await fixture();

		await expect(resolvePersonDeliveryWorkProduct(records, previous.selection)).resolves.toMatchObject({
			ok: false
		});
		expect(get).not.toHaveBeenCalled();
	});

	it('refuses a selected artifact that has no recorded successful completion naming it as work product', async () => {
		const { records, current, get } = await fixture();
		const withoutCompletion = {
			...records,
			events: records.events.filter((entry) => entry.eventId !== current.provenance.completionEventId)
		};

		await expect(resolvePersonDeliveryWorkProduct(withoutCompletion, current.selection)).resolves.toMatchObject({
			ok: false
		});
		expect(get).not.toHaveBeenCalled();
	});

	it('refuses the selected product when its producing-attempt key names no recorded start for that step', async () => {
		const { records, current, get } = await fixture(2);

		await expect(resolvePersonDeliveryWorkProduct(records, current.selection)).resolves.toMatchObject({ ok: false });
		expect(get).not.toHaveBeenCalled();
	});

	it('refuses an older attempt’s product when the step restarted before completion', async () => {
		const { records, current, get } = await fixture();
		const [start, , completion] = current.events;
		const repeat = event('EXECUTION_PLAN', start!.aggregateId, 10, 'ExecutionStepStarted', start!.payload);
		const next = {
			...records,
			events: records.events.flatMap((entry) => entry === completion ? [repeat, entry] : [entry])
		};
		await expect(resolvePersonDeliveryWorkProduct(next, current.selection)).resolves.toMatchObject({ ok: false });
		expect(get).not.toHaveBeenCalled();
	});

	it('refuses a mismatched submitted version or digest without looking up the stored bytes', async () => {
		const { records, current, other, get } = await fixture();
		const wrongVersion = { ...current.selection, semanticVersion: 2 };
		const wrongDigest = { ...current.selection, contentHash: other.selection.contentHash };

		await expect(resolvePersonDeliveryWorkProduct(records, wrongVersion)).resolves.toMatchObject({ ok: false });
		await expect(resolvePersonDeliveryWorkProduct(records, wrongDigest)).resolves.toMatchObject({ ok: false });
		expect(get).not.toHaveBeenCalled();
	});

	it('refuses when the actual bytes at the recorded content address do not match its digest', async () => {
		const { records, current, get } = await fixture();
		get.mockResolvedValueOnce('Candidate work product\nCafé\n');

		await expect(resolvePersonDeliveryWorkProduct(records, current.selection)).resolves.toMatchObject({ ok: false });
		expect(get.mock.calls).toEqual([[current.ref.storageKey]]);
	});
});
