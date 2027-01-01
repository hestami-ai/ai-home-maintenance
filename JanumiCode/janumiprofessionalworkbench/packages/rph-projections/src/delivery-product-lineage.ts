// Pure shared proof of a selected completion's recorded producing episode. No content, engine, current-work eligibility or authority.
import {
	ArtifactRecordedPayloadSchema,
	ExecutionPlanSupersededPayloadSchema,
	ExecutionStepSchema,
	ExecutionStepStartedPayloadSchema,
	ExecutionStepSucceededPayloadSchema
} from '@janumipwb/rph-contracts';
import { liveEndOf } from './unit-supersession.js';

interface DeliveryLineageObject {
	readonly id: string;
	readonly state: Readonly<Record<string, unknown>>;
}
interface DeliveryLineageEvent {
	readonly eventId: string;
	readonly eventType: string;
	readonly aggregateId: string;
	readonly payload: unknown;
}
const text = (value: unknown) => typeof value === 'string' ? value : '';

/** A floor re-review keeps the earlier product and names its producing attempt (RD5 and RD6). */
function reviewCarriesProduct(
	plans: readonly DeliveryLineageObject[],
	events: readonly DeliveryLineageEvent[],
	producerPlanId: string,
	reviewPlanId: string,
	reviewStepId: string,
	artifactId: string
): boolean {
	const steps = plans.find((plan) => plan.id === reviewPlanId)?.state.steps;
	const review = ExecutionStepSchema.safeParse(Array.isArray(steps) ? steps.find((step) => step?.id === reviewStepId) : undefined);
	if (!review.success || review.data.executionPlanId !== reviewPlanId || review.data.stepType !== 'ASSURANCE_INVOCATION' ||
		!review.data.inputBindings.some((input) => input.artifactId === artifactId && input.required === true)) return false;

	const links = new Map<string, string>();
	for (const event of events) {
		if (event.eventType !== 'ExecutionPlanSuperseded') continue;
		const link = ExecutionPlanSupersededPayloadSchema.safeParse(event.payload);
		if (link.success && link.data.status === 'SUPERSEDED' && plans.some((plan) => plan.id === link.data.supersedingExecutionPlanId))
			links.set(event.aggregateId, link.data.supersedingExecutionPlanId);
	}
	const revision = liveEndOf(producerPlanId, (id) => links.get(id));
	return revision.ok && revision.id === reviewPlanId;
}

/**
 * The selected successful review and the episode that produced its bytes are different identities for D70.
 * This is the staged server resolver's existing proof, shared without changing its scope or acceptance.
 * Callers retain eligibility, chronological boundary, archive identity and content verification obligations.
 */
export function resolveDeliveryProductLineage(
	records: { readonly executionPlans: readonly DeliveryLineageObject[]; readonly events: readonly DeliveryLineageEvent[] },
	artifact: DeliveryLineageObject,
	selectedContentHash: string
) {
	const producingPwuId = text(artifact.state.producingPwuId);
	const plans = records.executionPlans.filter((plan) => plan.state.workUnitId === producingPwuId);
	const planIds = new Set(plans.map((plan) => plan.id));
	const completion = records.events.filter((event) => event.eventType === 'ExecutionStepSucceeded' && planIds.has(event.aggregateId)).at(-1);
	const result = ExecutionStepSucceededPayloadSchema.safeParse(completion?.payload);
	if (!completion || !result.success || result.data.outputArtifactIds[0] !== artifact.id) {
		return { ok: false as const, refusedBecause: 'The producer’s latest successful completion does not name this work product.' };
	}

	const recordedAt = records.events.findIndex((event) => event.eventType === 'ArtifactRecorded' && event.aggregateId === artifact.id);
	const completedAt = records.events.indexOf(completion);
	const recorded = ArtifactRecordedPayloadSchema.safeParse(records.events[recordedAt]?.payload);
	const producingExecutionAttemptId = text(artifact.state.producingExecutionAttemptId);
	const storageKey = text(artifact.state.storageKey);
	if (recordedAt >= completedAt || !recorded.success || recorded.data.artifactType !== 'work-product' ||
		recorded.data.producingPwuId !== producingPwuId || recorded.data.producingExecutionAttemptId !== producingExecutionAttemptId ||
		recorded.data.storageKey !== storageKey || recorded.data.contentHash !== selectedContentHash) {
		return { ok: false as const, refusedBecause: 'The work product lacks its matching recording and producing attempt.' };
	}
	const attempt = /^(.*)#([1-9]\d*)$/.exec(producingExecutionAttemptId);
	if (!attempt || !storageKey) {
		return { ok: false as const, refusedBecause: 'The work product lacks a recorded producing attempt or stored content.' };
	}
	const producingStepId = attempt[1]!;
	const earlierEvents = records.events.slice(0, completedAt);
	const startsByPlan = new Map<string, number[]>();
	for (const [index, event] of earlierEvents.entries()) {
		if (event.eventType !== 'ExecutionStepStarted' || !planIds.has(event.aggregateId)) continue;
		const start = ExecutionStepStartedPayloadSchema.safeParse(event.payload);
		if (!start.success || start.data.stepId !== producingStepId) continue;
		const starts = startsByPlan.get(event.aggregateId) ?? [];
		starts.push(index);
		startsByPlan.set(event.aggregateId, starts);
	}
	const matchingPlans = [...startsByPlan].filter(([, starts]) =>
		Number(attempt[2]) === starts.length && starts[starts.length - 1]! < recordedAt
	).map(([planId]) => planId);
	const completionStepId = result.data.executionStepId;
	const namedAttempt = result.data.executionProvenance?.producingExecutionAttemptId;
	let producingPlanId: string | undefined;
	if (completionStepId === producingStepId && matchingPlans.includes(completion.aggregateId) &&
		(namedAttempt === undefined || namedAttempt === producingExecutionAttemptId)) {
		producingPlanId = completion.aggregateId;
	} else if (namedAttempt === producingExecutionAttemptId) {
		const afterRecording = earlierEvents.slice(recordedAt + 1);
		const origins = matchingPlans.filter((id) => id !== completion.aggregateId &&
			reviewCarriesProduct(plans, afterRecording, id, completion.aggregateId, completionStepId, artifact.id));
		if (origins.length === 1) producingPlanId = origins[0];
	}
	if (producingPlanId === undefined) {
		return { ok: false as const, refusedBecause: 'The accepted completion cannot be joined to the recorded producing attempt.' };
	}
	return {
		ok: true as const,
		lineage: {
			producingPwuId,
			planId: completion.aggregateId,
			stepId: completionStepId,
			producingPlanId,
			producingStepId,
			producingExecutionAttemptId,
			executionAttemptId: result.data.executionAttemptId,
			completionEventId: completion.eventId
		}
	};
}
