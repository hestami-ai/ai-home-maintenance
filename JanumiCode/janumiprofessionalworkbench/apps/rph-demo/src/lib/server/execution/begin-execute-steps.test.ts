// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — BEGIN & EXECUTE'S ONE BATCH, moved out of the page: what differs between a model's step and an operator's.
import { describe, expect, it } from 'vitest';
import { beginExecuteSteps } from './begin-execute-steps.js';
import { stepBindingFor } from './step-binding.js';

const batch = { pwuId: 'pwu_fixture', planId: 'plan_fixture', stepId: 'step_fixture', pwuTypeId: 'pwut_fixture', bindingId: 'bind_fixture' };
const binding = stepBindingFor('MODEL_INVOCATION', 'MODEL', batch.bindingId, batch.stepId, { contextAssemblyPolicyId: 'ctx-default', replacement: false });
const BINDING_COMMANDS = ['RequestRuntimeBinding', 'AuthorizeRuntimeBinding'];
const COMMANDS = [
	'BeginPwuShaping', 'MarkPwuReady', 'ProposeExecutionPlan', 'ApproveExecutionPlan', 'ActivateExecutionPlan', 'ChangePwuState', 'ChangePwuState',
	'StartExecutionStep', 'ChangePwuState'
];

const read = (steps: ReturnType<typeof beginExecuteSteps>) => {
	const payloadOf = (command: string) => steps.find(([commandType]) => commandType === command)?.[3] as Readonly<Record<string, unknown>> | undefined;
	return {
		commands: steps.map(([commandType]) => commandType),
		step: (payloadOf('ProposeExecutionPlan') as { readonly steps: readonly Readonly<Record<string, unknown>>[] }).steps[0],
		authorized: payloadOf('ActivateExecutionPlan')!.authorizedRuntimeBindingIds,
		requested: payloadOf('RequestRuntimeBinding'),
		granted: payloadOf('AuthorizeRuntimeBinding')?.grantedCapabilities
	};
};

describe('L17c-7 Begin & Execute’s batch', () => {
	it('of a model’s step requests and authorizes its binding before the plan that names it', () => {
		const { commands, step, authorized, requested, granted } = read(beginExecuteSteps({ ...batch, isModelStep: true, binding }));
		expect(commands).toEqual([COMMANDS[0], ...BINDING_COMMANDS, ...COMMANDS.slice(1)]);
		expect(step).toMatchObject({
			stepType: 'MODEL_INVOCATION', runtimeBindingId: batch.bindingId, purpose: 'Attempt the work described by pwut_fixture\'s prompt template'
		});
		expect(authorized).toEqual([batch.bindingId]);
		expect(requested).toMatchObject({ runtimeBindingId: batch.bindingId, executionStepId: batch.stepId });
		expect(granted).toEqual(requested?.requestedCapabilities);
	});

	it('of an operator’s step names no binding at all', () => {
		const { commands, step, authorized } = read(beginExecuteSteps({ ...batch, isModelStep: false, binding: undefined }));
		expect(commands).toEqual(COMMANDS);
		expect(step).toMatchObject({ stepType: 'TRANSFORMATION', purpose: 'Produce the PWU output' });
		expect(step).not.toHaveProperty('runtimeBindingId');
		expect(authorized).toEqual([]);
	});
});
