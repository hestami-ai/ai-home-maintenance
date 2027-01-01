import type { Step } from '../stage-deps.js';
import type { stepBindingFor } from './step-binding.js';

const PWU = 'PROFESSIONAL_WORK_UNIT';

export function chg(
	pwuId: string,
	previousState: string,
	newState: string,
	executionState: string,
	assuranceState: string,
	shapeIntegrityState: string,
	supportingObjectIds: readonly string[] = []
): Step {
	return [
		'ChangePwuState',
		PWU,
		pwuId,
		{
			previousState,
			newState,
			executionState,
			assuranceState,
			shapeIntegrityState,
			reasonCode: 'CONTROLLER',
			supportingObjectIds
		}
	];
}

/** What Begin & Execute's one batch names: the unit, its new plan, step and binding, and whether a model does its work. */
interface BeginExecuteBatch {
	readonly pwuId: string;
	readonly planId: string;
	readonly stepId: string;
	readonly pwuTypeId: string;
	readonly isModelStep: boolean;
	readonly binding: ReturnType<typeof stepBindingFor>;
	readonly bindingId: string;
}

/**
 * Begin & Execute's one atomic batch, from shaping to the step's start: the binding (a model step's alone), the plan with
 * its one step, its approval and activation, and the unit's moves to EXECUTING with that step RUNNING.
 */
export function beginExecuteSteps({
	pwuId,
	planId,
	stepId,
	pwuTypeId,
	isModelStep,
	binding,
	bindingId
}: BeginExecuteBatch): Step[] {
	return [
		['BeginPwuShaping', PWU, pwuId, {}],
		// ⭑ BEFORE THE PLAN. `ProposeExecutionPlan` REFUSES a step naming a binding that was requested for a
		// different step (`execution.ts:246`), so the binding must exist first — and it must be AUTHORIZED,
		// because `STA-8` says authorized, not merely requested.
		...(binding
			? ([
					// ⭑ `binding.request` AND NOT `binding`. JAN-EXEC Phase 3 gave the binding a second field — the
					// REQUIRES/USES needs the request was derived FROM — and `RequestRuntimeBindingPayloadSchema` is a
					// `z.strictObject`, so dispatching the whole object is REFUSED by the command bus. The request half
					// IS the payload, proved at compile time in `step-binding.ts`, so there is no projection to write.
					['RequestRuntimeBinding', 'RUNTIME_BINDING', bindingId, binding.request],
					[
						'AuthorizeRuntimeBinding',
						'RUNTIME_BINDING',
						bindingId,
						// ⚠ THE DEMO GRANTS EVERYTHING THE STEP ASKED FOR, AND THAT IS A DEMO POSTURE RATHER THAN A RULE.
						// `grantedWithinRequest` forbids granting MORE; nothing obliges granting ALL, and the precision
						// control this phase turns on — `file-system` granted, `process-execution` withheld — is exactly a
						// narrower grant. This surface has no authorizer UI to express one, so it authorizes the full
						// request and the narrowing is driven at the seam instead.
						{ grantedCapabilities: [...binding.request.requestedCapabilities] }
					]
				] satisfies Step[])
			: []),
		[
			'MarkPwuReady',
			PWU,
			pwuId,
			{ shapeReadinessAssessmentId: 'assess_shape', expectedSemanticVersion: 1 }
		],
		[
			'ProposeExecutionPlan',
			'EXECUTION_PLAN',
			planId,
			{
				executionPlanId: planId,
				workUnitId: pwuId,
				steps: [
					{
						id: stepId,
						executionPlanId: planId,
						stepType: isModelStep ? 'MODEL_INVOCATION' : 'TRANSFORMATION',
						// ⭑ THE STEP NAMES ITS BINDING, which is what makes `bindingAuthorityVerdict` resolve
						// something other than OUT_OF_SCOPE for the first time in production.
						...(binding ? { runtimeBindingId: bindingId } : {}),
						purpose: isModelStep
							? `Attempt the work described by ${pwuTypeId}'s prompt template`
							: 'Produce the PWU output',
						inputBindings: [],
						outputBindings: [],
						preconditions: [],
						postconditions: [],
						stepState: 'QUEUED'
					}
				],
				transitions: [],
				retryPolicy: {},
				tacticalChangePolicy: {},
				escalationPolicy: {},
				terminationPolicy: {}
			}
		],
		['ApproveExecutionPlan', 'EXECUTION_PLAN', planId, {}],
		[
			'ActivateExecutionPlan',
			'EXECUTION_PLAN',
			planId,
			// ⚠ NOW A TRUE STATEMENT RATHER THAN AN EMPTY ONE. ⛔ The REFUSAL keyed on this list stays
			// WITHDRAWN — `REG-005` records it as *"an UNRECOVERABLE WEDGE whose refusal message prescribed a
			// remedy the engine categorically forbids"*, because a plan cannot be re-activated to repair
			// itself. Populating the field makes the plan's own declaration accurate; it does not revive the
			// refusal, and a step with no binding still activates with an empty list exactly as before.
			{ authorizedRuntimeBindingIds: binding ? [bindingId] : [] }
		],
		chg(pwuId, 'READY', 'PLANNED', 'PLANNED', 'UNASSESSED', 'PRESERVED', [planId]),
		chg(pwuId, 'PLANNED', 'EXECUTING', 'QUEUED', 'UNASSESSED', 'PRESERVED', [planId]),
		['StartExecutionStep', 'EXECUTION_PLAN', planId, { stepId }],
		chg(pwuId, 'EXECUTING', 'EXECUTING', 'RUNNING', 'UNASSESSED', 'PRESERVED', [planId])
	];
}
