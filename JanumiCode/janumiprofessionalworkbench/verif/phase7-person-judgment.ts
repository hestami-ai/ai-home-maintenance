/**
 * What the page records of a unit around its work (JAN-EXEC Phase 7, package L17c-7, design D79), for the archives these tests write by hand: its proposal, the
 * step taken up, its sign-off, and an assessment of it. The archive's reader credits a person's Decision only among all of the page's acts, in their order;
 * `phase7-person-proof.test.ts` reads those acts as the pages themselves record them.
 */
import { DomainEventSchema, EVENTS, type DomainEvent } from '@janumipwb/rph-contracts';

type Fields = Readonly<Record<string, unknown>>;
/** How one of these archives records an event: each writes it in its own form. */
export type Emit<Actor> = (eventType: string, aggregateType: string, aggregateId: string, payload: Fields, actor: Actor) => unknown;

/** The act is well formed, or the archive that holds it would be refused for that alone. */
const act = <Actor>(emit: Emit<Actor>, actor: Actor) => (eventType: keyof typeof EVENTS, aggregateType: string, aggregateId: string, payload: Fields) =>
	emit(eventType, aggregateType, aggregateId, EVENTS[eventType].payload.parse(payload) as Fields, actor);

/** The event whole, as the kernel records it: the run report is refused of an archive that holds one it does not vouch for. */
export const wholeEvent = (event: Fields, aggregateRevision: number, at: string): DomainEvent => DomainEventSchema.parse({ eventSchemaVersion: 1, aggregateRevision,
	occurredAt: at, recordedAt: at, ...event, actor: { displayName: 'Fixture actor', ...(event.actor as Fields) },
	payload: EVENTS[event.eventType as keyof typeof EVENTS].payload.parse(event.payload) });

/** What a move of a unit says, as the page records it. */
export const moveOf = (previousState: string, newState: string, executionState: string, assuranceState: string, supportingObjectIds: readonly string[] = []) =>
	EVENTS.PwuStateChanged.payload.parse({ previousState, newState, executionState, assuranceState, shapeIntegrityState: 'PRESERVED', reasonCode: 'CONTROLLER',
		supportingObjectIds });

/** What the act says that creates a policy, with these criteria. An archive holds it for every policy, from before anything was assessed. */
export const policyWith = (policyId: string, ...criterionIds: readonly string[]) => EVENTS.AssurancePolicyCreated.payload.parse({
	policyId, version: '1.0.0', name: policyId, purpose: 'A fixture.', rationale: 'A fixture.', applicableObjectTypes: ['PROFESSIONAL_WORK_UNIT'], evaluatedClaimTypes: [],
	criteria: criterionIds.map((id) => ({ id, name: id, description: id, criterionType: 'BOOLEAN', evaluationMethod: 'MODEL_JUDGMENT', requiredEvidenceIds: [],
		severityIfNotMet: 'CRITICAL', mayBeNotApplicable: false })),
	evaluatorRole: 'Fixture evaluator', independenceRequirement: 'HUMAN', findingDefinitions: [], permittedControlActions: []
});

/** The unit is recorded. */
export function proposed<Actor>(emit: Emit<Actor>, pwuId: string, title: string, actor: Actor, more: Fields = {}): unknown {
	return act(emit, actor)('PwuProposed', 'PROFESSIONAL_WORK_UNIT', pwuId, { pwuId, isLocalExtension: false, pwuKind: 'REQUIREMENT_DEFINITION', title,
		intentId: 'int_fixture', workLifecycleState: 'PROPOSED', executionState: 'NOT_PLANNED', assuranceState: 'UNASSESSED', shapeIntegrityState: 'UNKNOWN', ...more });
}

/** The unit's work is begun, in nine acts: it is shaped and made ready, given a plan of one step, and the step is started. */
export function takenUp<Actor>(emit: Emit<Actor>, { pwuId, planId, stepId }: { readonly pwuId: string; readonly planId: string; readonly stepId: string }, actor: Actor): void {
	const [on, unit, plan] = [act(emit, actor), 'PROFESSIONAL_WORK_UNIT', 'EXECUTION_PLAN'];
	on('PwuShapingStarted', unit, pwuId, { workLifecycleState: 'SHAPING' });
	on('PwuMarkedReady', unit, pwuId, { workLifecycleState: 'READY', shapeIntegrityState: 'UNKNOWN', shapeReadinessAttestationId: 'assess_shape' });
	on('ExecutionPlanProposed', plan, planId, { workUnitId: pwuId, planVersion: 1, stepIds: [stepId], transitionIds: [], status: 'UNDER_REVIEW' });
	on('ExecutionPlanApproved', plan, planId, { status: 'APPROVED' });
	on('ExecutionPlanActivated', plan, planId, { executionPlanId: planId, workUnitId: pwuId, planVersion: 1, status: 'ACTIVE', authorizedRuntimeBindingIds: [] });
	on('PwuStateChanged', unit, pwuId, moveOf('READY', 'PLANNED', 'PLANNED', 'UNASSESSED', [planId]));
	on('PwuStateChanged', unit, pwuId, moveOf('PLANNED', 'EXECUTING', 'QUEUED', 'UNASSESSED', [planId]));
	on('ExecutionStepStarted', plan, planId, { stepId, stepState: 'RUNNING' });
	on('PwuStateChanged', unit, pwuId, moveOf('EXECUTING', 'EXECUTING', 'RUNNING', 'UNASSESSED', [planId]));
}

/** The unit's completed work is accepted: Record Assurance and Mark Satisfied, in five moves. */
export function accepted<Actor>(emit: Emit<Actor>, pwuId: string, actor: Actor): void {
	const moves = [['EXECUTING', 'EVIDENCE_PENDING', 'EVIDENCE_REQUIRED'], ['EVIDENCE_PENDING', 'UNDER_ASSURANCE', 'READY_FOR_ASSESSMENT'],
		['UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'ASSESSING'], ['UNDER_ASSURANCE', 'UNDER_ASSURANCE', 'SATISFIED'], ['UNDER_ASSURANCE', 'SATISFIED', 'SATISFIED']] as const;
	for (const [previousState, newState, assuranceState] of moves)
		act(emit, actor)('PwuStateChanged', 'PROFESSIONAL_WORK_UNIT', pwuId, moveOf(previousState, newState, 'SUCCEEDED', assuranceState));
}
