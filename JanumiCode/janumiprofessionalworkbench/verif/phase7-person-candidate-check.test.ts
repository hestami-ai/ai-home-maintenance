/**
 * The candidate check’s reading of a person’s step (JAN-EXEC Phase 7, package L17c-7, design D79): a leaf whose type declares its work HUMAN is
 * named a person’s step and is no unrun model leaf. Every other leaf is still held to a model’s declaration and an ACTIVE prompt.
 */
import { describe, expect, it } from 'vitest';
import { candidateChecks } from '../scripts/phase7/candidate-checks.js';

const prompt = (status: string) => ({ templateText: 'Write {subject}: {purpose}', status, declaredPlaceholders: ['subject', 'purpose'],
	outputContract: 'The work, in full.' });
const typeOf = (id: string, state: Readonly<Record<string, unknown>>) =>
	({ id, state: { pwaId: 'pwa_fixture', name: id, pwuKind: 'FIXTURE_WORK', purpose: 'Fixture work.', isRoot: false, permittedChildTypeIds: [],
		requiredAssurancePolicyIds: [], status: 'ACTIVE', ...state } });
/** What the check says of a leaf of this declaration, and of the HUMAN root that is given it. */
function checked(state: Readonly<Record<string, unknown>>, undertaking?: { readonly objective: string; readonly product: string }) {
	const { types, findings, refused } = candidateChecks([typeOf('type_leaf', state), typeOf('type_root', { isRoot: true, workDischarge: 'HUMAN',
		permittedChildTypeIds: ['type_leaf'], permittedChildren: [{ typeId: 'type_leaf', cardinality: 'M1' }] })], [], undertaking);
	const [leaf, root] = types;
	if (leaf === undefined || root === undefined) throw new Error('The check gave no facts of the leaf and its root');
	return { leaf, root, findings, refused };
}
const modelLeaf = (discharge: string, words: string) => ({ check: 'model-leaf', typeId: 'type_leaf', typeName: 'type_leaf', registerIds: ['REG-F-505', 'REG-F-507'],
	detail: `a leaf of the tree declares ${discharge} with ${words}: a model runs it only when it declares MODEL with an ACTIVE prompt` });

describe('L17c-7 the candidate check tells a person’s step from a leaf no model will run', () => {
	it.each([
		['a HUMAN leaf with no prompt is a person’s step and no finding', { state: { workDischarge: 'HUMAN' }, personStep: true, findings: [] }],
		['a HUMAN leaf with an ACTIVE prompt is a person’s step and no finding', { state: { workDischarge: 'HUMAN', promptTemplate: prompt('ACTIVE') },
			personStep: true, findings: [] }],
		['a MODEL leaf with an ACTIVE prompt is neither', { state: { workDischarge: 'MODEL', promptTemplate: prompt('ACTIVE') }, personStep: undefined, findings: [] }],
		['an UNDECLARED leaf is a finding though its prompt is ACTIVE', { state: { workDischarge: 'UNDECLARED', promptTemplate: prompt('ACTIVE') },
			personStep: undefined, findings: [modelLeaf('UNDECLARED', 'a ACTIVE prompt')] }],
		['a leaf that declares nothing is read as UNDECLARED and is a finding', { state: { promptTemplate: prompt('ACTIVE') },
			personStep: undefined, findings: [modelLeaf('UNDECLARED', 'a ACTIVE prompt')] }],
		['a MODEL leaf with a DRAFT prompt is a finding', { state: { workDischarge: 'MODEL', promptTemplate: prompt('DRAFT') }, personStep: undefined,
			findings: [modelLeaf('MODEL', 'a DRAFT prompt')] }]
	] as const)('L17c-7: %s', (_title, { state, personStep, findings }) => {
		const found = checked(state);
		expect(found.leaf.leaf).toBe(true);
		expect(found.leaf.personStep).toBe(personStep);
		expect('personStep' in found.leaf).toBe(personStep === true);
		expect(found.findings).toEqual(findings);
		expect(found.refused).toBe(false);
	});

	it('L17c-7: a person’s step with no prompt has no instruction to measure and one with a prompt has', () => {
		// An Undertaking’s statement is part of an instruction, and makes none of a type that has no prompt.
		const undertaking = { objective: 'Deliver the fixture.', product: 'Fixture product' };
		expect(checked({ workDischarge: 'HUMAN' }, undertaking).leaf).toMatchObject({ promptStatus: null, renderedLength: 0 });
		const prompted = checked({ workDischarge: 'HUMAN', promptTemplate: prompt('ACTIVE') }, undertaking).leaf;
		expect(prompted.promptStatus).toBe('ACTIVE');
		expect(prompted.renderedLength).toBeGreaterThan(0);
	});

	it('L17c-7: a HUMAN composite is no person’s step and no finding', () => {
		const { root, findings } = checked({ workDischarge: 'HUMAN' });
		expect(root).toMatchObject({ leaf: false, workDischarge: 'HUMAN' });
		expect(root).not.toHaveProperty('personStep');
		expect(findings).toEqual([]);
	});
});
