import { ArtifactRecordedPayloadSchema, ExecutionStepSchema, ExecutionStepSucceededPayloadSchema } from '@janumipwb/rph-contracts';
import { describe, expect, it } from 'vitest';
import { resolveDeliveryProductLineage } from './index.js';

type Row = { readonly id: string; readonly state: Readonly<Record<string, unknown>> };
type Event = { readonly eventId: string; readonly eventType: string; readonly aggregateId: string; readonly payload: unknown };
type Records = { readonly artifact: Row; readonly plans: readonly Row[]; readonly events: readonly Event[]; readonly hash: string };
type Change = (records: Records) => Records;

const hash = 'sha256:' + 'a'.repeat(64);
const recording = ArtifactRecordedPayloadSchema.parse({ artifactType: 'work-product', mediaType: 'text/plain', storageProvider: 'fixture', storageKey: 'store/made', contentHash: hash,
	producingPwuId: 'pwu_maker', producingExecutionAttemptId: 'step_make#1', securityClassification: 'unclassified', retentionClass: 'standard', status: 'recorded' });
const completed = (executionStepId: string, producingExecutionAttemptId?: string, change: object = {}) => ExecutionStepSucceededPayloadSchema.parse({
	executionStepId, executionAttemptId: executionStepId + '_attempt', outputArtifactIds: ['art_made'], proposedEvidenceIds: [], detectedAssumptionIds: [],
	resultingExecutionState: 'SUCCEEDED', ...(producingExecutionAttemptId === undefined ? {} : {
		executionProvenance: { executedBy: { actorId: 'model:fixture', actorType: 'AGENT', displayName: 'Fixture model' }, producingExecutionAttemptId, originType: 'MODEL_GENERATION' } }), ...change });
const event = (eventId: string, eventType: string, aggregateId: string, payload: object): Event => ({ eventId, eventType, aggregateId, payload });
const started = (eventId: string, plan: string, stepId = 'step_make') => event(eventId, 'ExecutionStepStarted', plan, { stepId, stepState: 'RUNNING' });
const plan = (id: string, workUnitId: string, steps: readonly object[]): Row => ({ id, state: { workUnitId, steps } });
const review = ExecutionStepSchema.parse({ id: 'step_review', executionPlanId: 'plan_review', stepType: 'ASSURANCE_INVOCATION', purpose: 'Review the product again.',
	inputBindings: [{ artifactId: 'art_made', required: true }], outputBindings: [], preconditions: [], postconditions: [], stepState: 'READY' });

/** One unit's step made the product and completed with it. */
const direct = (): Records => ({
	artifact: { id: 'art_made', state: recording }, hash, plans: [plan('plan_make', 'pwu_maker', [{ id: 'step_make' }])],
	events: [started('evt_start', 'plan_make'), event('evt_recorded', 'ArtifactRecorded', 'art_made', recording),
		event('evt_done', 'ExecutionStepSucceeded', 'plan_make', completed('step_make'))]
});
/** The same product, kept by a review step of the plan that replaced the one that made it. */
const reviewed = (): Records => ({
	artifact: { id: 'art_made', state: recording }, hash, plans: [plan('plan_make', 'pwu_maker', [{ id: 'step_make' }]), plan('plan_review', 'pwu_maker', [review])],
	events: [started('evt_start', 'plan_make'), event('evt_recorded', 'ArtifactRecorded', 'art_made', recording),
		event('evt_replaced', 'ExecutionPlanSuperseded', 'plan_make', { supersedingExecutionPlanId: 'plan_review', status: 'SUPERSEDED' }),
		event('evt_done', 'ExecutionStepSucceeded', 'plan_review', completed('step_review', 'step_make#1'))]
});
const read = ({ artifact, plans, events, hash: selected }: Records) => resolveDeliveryProductLineage({ executionPlans: plans, events }, artifact, selected);

const all = (...changes: readonly Change[]): Change => (records) => changes.reduce((now, change) => change(now), records);
const inEvent = (eventId: string, change: Partial<Event>): Change => (records) => ({ ...records, events: records.events.map((row) => row.eventId === eventId ? { ...row, ...change } : row) });
const inPayload = (eventId: string, change: object): Change => (records) => inEvent(eventId, {
	payload: { ...records.events.find((row) => row.eventId === eventId)!.payload as object, ...change } })(records);
const inArtifact = (change: object): Change => (records) => ({ ...records, artifact: { ...records.artifact, state: { ...records.artifact.state, ...change } } });
/** One fact of the product, the same in its object and its recording. */
const inProduct = (change: object) => all(inArtifact(change), inPayload('evt_recorded', change));
const withPlan = (added: Row): Change => (records) => ({ ...records, plans: [...records.plans.filter((row) => row.id !== added.id), added] });
const without = (eventId: string): Change => (records) => ({ ...records, events: records.events.filter((row) => row.eventId !== eventId) });
/** The events given, put just before the one named; one already there is moved. */
const before = (eventId: string, ...added: readonly Event[]): Change => (records) => ({ ...records, events: records.events.filter((row) => !added.some((own) => own.eventId === row.eventId))
	.flatMap((row) => row.eventId === eventId ? [...added, row] : [row]) });
const after = (...added: readonly Event[]): Change => (records) => ({ ...records, events: [...records.events, ...added] });
const inReview = (change: object) => withPlan(plan('plan_review', 'pwu_maker', [{ ...review, ...change }]));
const recordedAgain = (records: Records) => records.events.find((row) => row.eventId === 'evt_recorded')!;

const COMPLETION = 'The producer’s latest successful completion does not name this work product.';
const RECORDING = 'The work product lacks its matching recording and producing attempt.';
const ATTEMPT = 'The work product lacks a recorded producing attempt or stored content.';
const JOIN = 'The accepted completion cannot be joined to the recorded producing attempt.';

describe('D70 the lineage of a delivered work product', () => {
	it('names the episode that made the product, and the completion that delivered it', () => {
		const made = { producingPwuId: 'pwu_maker', producingPlanId: 'plan_make', producingStepId: 'step_make', producingExecutionAttemptId: 'step_make#1' };
		expect(read(direct())).toEqual({ ok: true, lineage: { ...made, planId: 'plan_make', stepId: 'step_make', executionAttemptId: 'step_make_attempt', completionEventId: 'evt_done' } });
		expect(read(reviewed())).toEqual({ ok: true, lineage: { ...made, planId: 'plan_review', stepId: 'step_review', executionAttemptId: 'step_review_attempt', completionEventId: 'evt_done' } });
	});

	it.each<[string, Change, string]>([
		['nothing completed', without('evt_done'), COMPLETION],
		['the completion is malformed', inPayload('evt_done', { unknownField: true }), COMPLETION],
		['the completion delivered another product', inPayload('evt_done', { outputArtifactIds: ['art_other'] }), COMPLETION],
		['the unit completed again with another product', after(event('evt_again', 'ExecutionStepSucceeded', 'plan_make', completed('step_make', undefined, { outputArtifactIds: ['art_other'] }))), COMPLETION],
		['neither the product nor the plan names a unit', all(inProduct({ producingPwuId: undefined }), withPlan({ id: 'plan_make', state: { steps: [] } })), COMPLETION],
		['the plan that completed is another unit’s', withPlan(plan('plan_make', 'pwu_other', [{ id: 'step_make' }])), COMPLETION],
		['the product was never recorded', without('evt_recorded'), RECORDING],
		['the product was recorded after it was delivered', (records) => all(without('evt_recorded'), after(recordedAgain(records)))(records), RECORDING],
		['the recording is malformed', inPayload('evt_recorded', { unknownField: true }), RECORDING],
		['the recording is of another type of product', inPayload('evt_recorded', { artifactType: 'document' }), RECORDING],
		['the recording names another unit', inPayload('evt_recorded', { producingPwuId: 'pwu_other' }), RECORDING],
		['the recording names another attempt', inPayload('evt_recorded', { producingExecutionAttemptId: 'step_make#2' }), RECORDING],
		['the recording names other stored content', inPayload('evt_recorded', { storageKey: 'store/other' }), RECORDING],
		['the recording has other content than the one selected', (records) => ({ ...records, hash: 'sha256:' + 'b'.repeat(64) }), RECORDING],
		['the producing attempt has no number', inProduct({ producingExecutionAttemptId: 'step_make' }), ATTEMPT],
		['the product has no stored content', inProduct({ storageKey: '' }), ATTEMPT],
		['the step never started', without('evt_start'), JOIN],
		['the step’s start is malformed', inPayload('evt_start', { unknownField: true }), JOIN],
		['another step started', inPayload('evt_start', { stepId: 'step_other' }), JOIN],
		['another unit’s plan started the step', inEvent('evt_start', { aggregateId: 'plan_other' }), JOIN],
		['the step’s start is another type of event', inEvent('evt_start', { eventType: 'ExecutionStepResumed' }), JOIN],
		['the step started twice before its first attempt’s product', before('evt_recorded', started('evt_start_2', 'plan_make')), JOIN],
		['the step started only after the product was recorded', before('evt_done', started('evt_start', 'plan_make')), JOIN],
		['another step completed and names no attempt', inPayload('evt_done', { executionStepId: 'step_other' }), JOIN],
		['the completion names another attempt', inPayload('evt_done', { executionProvenance: completed('step_make', 'step_make#2').executionProvenance }), JOIN]
	])('refuses a direct delivery when %s', (_fact, change, refusedBecause) => {
		expect(read(direct()).ok).toBe(true);
		expect(read(change(direct()))).toEqual({ ok: false, refusedBecause });
	});

	it.each<[string, Change]>([
		['the review’s plan records no steps', withPlan({ id: 'plan_review', state: { workUnitId: 'pwu_maker' } })],
		['the review’s step is not in its plan', withPlan(plan('plan_review', 'pwu_maker', [{ ...review, id: 'step_other' }]))],
		['the review’s step is malformed', inReview({ unknownField: true })],
		['the review’s step records another plan', inReview({ executionPlanId: 'plan_other' })],
		['the step that kept the product is no review', inReview({ stepType: 'TRANSFORMATION' })],
		['the review’s input is another product', inReview({ inputBindings: [{ artifactId: 'art_other', required: true }] })],
		['the review does not require the product', inReview({ inputBindings: [{ artifactId: 'art_made', required: false }] })],
		['the plan was not replaced', without('evt_replaced')],
		['the replacement is another type of event', inEvent('evt_replaced', { eventType: 'ExecutionPlanCancelled' })],
		['the replacement is malformed', inPayload('evt_replaced', { unknownField: true })],
		['the replacement did not supersede the plan', inPayload('evt_replaced', { status: 'CANCELLED' })],
		['the plan was replaced before the product was recorded', (records) => all(without('evt_replaced'), before('evt_recorded', records.events.find((row) => row.eventId === 'evt_replaced')!))(records)],
		['the replacing plan was itself replaced', before('evt_done', event('evt_next', 'ExecutionPlanSuperseded', 'plan_review', { supersedingExecutionPlanId: 'plan_make', status: 'SUPERSEDED' }))],
		['the plans are joined only through another unit’s plan', all(inPayload('evt_replaced', { supersedingExecutionPlanId: 'plan_other' }),
			before('evt_done', event('evt_next', 'ExecutionPlanSuperseded', 'plan_other', { supersedingExecutionPlanId: 'plan_review', status: 'SUPERSEDED' })))],
		['another unit’s plan started the step and was replaced by the review’s', all(inEvent('evt_start', { aggregateId: 'plan_other' }), inEvent('evt_replaced', { aggregateId: 'plan_other' }))],
		['the review is a later step of the plan that made the product', inEvent('evt_start', { aggregateId: 'plan_review' })],
		['the review names another attempt', inPayload('evt_done', { executionProvenance: completed('step_review', 'step_make#2').executionProvenance })],
		['two plans could have made the product', all(withPlan(plan('plan_twin', 'pwu_maker', [{ id: 'step_make' }])), before('evt_recorded', started('evt_twin', 'plan_twin')),
			before('evt_done', event('evt_twin_replaced', 'ExecutionPlanSuperseded', 'plan_twin', { supersedingExecutionPlanId: 'plan_review', status: 'SUPERSEDED' })))]
	])('refuses a reviewed delivery when %s', (_fact, change) => {
		expect(read(reviewed()).ok).toBe(true);
		expect(read(change(reviewed()))).toEqual({ ok: false, refusedBecause: JOIN });
	});

	it.each<[string, () => Records, Change]>([
		['another unit’s plan completed later', direct, after(event('evt_other', 'ExecutionStepSucceeded', 'plan_other', completed('step_other')))],
		['the unit’s plan has a later event of another type', direct, after(event('evt_other', 'ExecutionStepFailed', 'plan_make', {}))],
		['another product was recorded first', direct, before('evt_start', event('evt_other', 'ArtifactRecorded', 'art_other', {}))],
		['the product had another type of event first', direct, before('evt_start', event('evt_other', 'ArtifactRetained', 'art_made', {}))],
		['the step started again after the product was delivered', direct, after(started('evt_start_2', 'plan_make'))],
		['the completion names the attempt itself', direct, inPayload('evt_done', { executionProvenance: completed('step_make', 'step_make#1').executionProvenance })],
		['the second attempt made the product', direct, all(before('evt_recorded', started('evt_start_2', 'plan_make')), inProduct({ producingExecutionAttemptId: 'step_make#2' }))],
		['the review’s plan has a step recorded as nothing', reviewed, withPlan(plan('plan_review', 'pwu_maker', [null as never, review]))],
		['another plan of the unit started the same step', reviewed, all(withPlan(plan('plan_twin', 'pwu_maker', [{ id: 'step_make' }])), before('evt_recorded', started('evt_twin', 'plan_twin')))]
	])('still names the episode when %s', (_fact, records, change) => {
		expect(read(change(records()))).toMatchObject({ ok: true, lineage: { producingPlanId: 'plan_make', completionEventId: 'evt_done' } });
	});
});
