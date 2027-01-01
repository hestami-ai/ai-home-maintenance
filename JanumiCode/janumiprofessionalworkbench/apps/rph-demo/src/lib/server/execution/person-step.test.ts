// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3 — design D79 (`DESIGN-data-flow-order-and-deliverable-review.md` §12.33, "The lane"); `REG-D-166` (6), (7);
// `REG-F-644`; the survey's N3 (c); the lead's §8.71 ruling 53 — A PERSON'S STEP: THE ONE PREDICATE THE LANE READS BEFORE EACH PRESS (and the page, in
// package L17c-7).
//
// ⭑ `isPersonStep(unitId, units, types)` is true exactly when the unit's type, found by its `pwuTypeId`, declares `workDischarge` `'HUMAN'`, and no
// current unit (`isCurrentUnit`) has the unit as its effective parent (`effectiveParentId` through `successorLinkOf`, as the lane's `currentUnitRows`
// reads a parent, `phase7-operator.ts` 2324). A unit or a type it cannot find gives false. Units and types are rows `{ id, state }`, the lane's
// `ObjectRow`, built here as the store holds them: a unit's `pwuTypeId`, its `parentWorkUnitId` (none for the root), its `workLifecycleState`
// (`SUPERSEDED` the one state not current) and, once superseded, `supersedingWorkUnitId`, the link the kernel writes, its shape kept as it was proposed
// (`REG-F-109`); a type's `workDischarge`, absent where it declares none. Each case's arrangement is read first with the lane's own readers.
//
// ⛔ RED AT HEAD BY ABSENCE ALONE: the module `./person-step.js` does not exist at `697e784a`, so this file fails to load and none of its tests runs.
// Round 2 writes it (the lead's ruling 51); round 3's mutants measure what each case is worth (ruling 57).
import { effectiveParentId, isCurrentUnit, successorLinkOf } from '@janumipwb/rph-projections';
import { describe, expect, it } from 'vitest';
import { isPersonStep } from './person-step.js';

/** A stored row, as the lane's snapshot holds it (the lane's `ObjectRow`). */
interface Row {
	readonly id: string;
	readonly state: Readonly<Record<string, unknown>>;
}

const text = (v: unknown): string => (typeof v === 'string' ? v : '');

/** A type as the store holds it: its name, and the discharge it declares — no `workDischarge` where none is given. */
const typeRow = (id: string, name: string, workDischarge?: string): Row => ({
	id,
	state: { name, status: 'ACTIVE', ...(workDischarge === undefined ? {} : { workDischarge }) }
});

/** A unit as instantiation records it: proposed and not started; its type and its parent where given (the root names none). */
const unitRow = (id: string, typeId: string | undefined, parentId: string | undefined): Row => ({
	id,
	state: {
		objectType: 'PROFESSIONAL_WORK_UNIT',
		...(typeId === undefined ? {} : { pwuTypeId: typeId }),
		...(parentId === undefined ? {} : { parentWorkUnitId: parentId }),
		dependencyIds: [],
		workLifecycleState: 'PROPOSED',
		executionState: 'NOT_STARTED',
		assuranceState: 'UNASSESSED'
	}
});

/** A unit replaced (D72): its state as the kernel leaves it, SUPERSEDED and linked to its successor; its shape as it was proposed. */
const supersededBy = (row: Row, successorId: string): Row => ({
	id: row.id,
	state: { ...row.state, workLifecycleState: 'SUPERSEDED', supersedingWorkUnitId: successorId }
});

const TYPES: readonly Row[] = [
	typeRow('pwutype_root', 'CLI Product Realization', 'HUMAN'),
	typeRow('pwutype_requirements', 'Requirements Specification', 'MODEL'),
	typeRow('pwutype_acceptance', 'Baseline Acceptance', 'HUMAN'),
	typeRow('pwutype_review', 'Acceptance Review', 'HUMAN'),
	// ⭑ A type that declares no discharge: no `workDischarge` at all.
	typeRow('pwutype_verify', 'End-to-end Verification')
];

const ROOT = unitRow('pwu_root', 'pwutype_root', undefined);
const REQUIREMENTS = unitRow('pwu_requirements', 'pwutype_requirements', 'pwu_root');
const ACCEPTANCE = unitRow('pwu_acceptance', 'pwutype_acceptance', 'pwu_root');
const VERIFY = unitRow('pwu_verify', 'pwutype_verify', 'pwu_root');
/** A HUMAN composite over three leaves: a MODEL leaf, a HUMAN leaf and a leaf whose type declares no discharge. */
const TREE: readonly Row[] = [ROOT, REQUIREMENTS, ACCEPTANCE, VERIFY];

/** The discharge a unit's type declares, as the store holds it; undefined where the unit, its type or the field is not there. */
const dischargeOf = (unitId: string, units: readonly Row[], types: readonly Row[]): unknown =>
	types.find((t) => t.id === text(units.find((u) => u.id === unitId)?.state.pwuTypeId))?.state.workDischarge;

/**
 * The current units whose effective parent is `id`, read as the lane's `currentUnitRows` reads a parent: the units not superseded (`isCurrentUnit`),
 * each recorded parent resolved through the successor links (`effectiveParentId`, `successorLinkOf`).
 */
const currentChildrenOf = (id: string, units: readonly Row[]): string[] => {
	const successorOf = (unit: string): string | undefined => successorLinkOf(units.find((u) => u.id === unit)?.state);
	return units
		.filter((u) => isCurrentUnit(text(u.state.workLifecycleState)))
		.filter((u) => effectiveParentId(text(u.state.parentWorkUnitId) || undefined, successorOf) === id)
		.map((u) => u.id);
};

describe('⭐⭐ L17c-3 (D79; N3 (c); the lead’s §8.71 ruling 53) — a person’s step: a unit whose type declares the work HUMAN, which no current unit has as its effective parent', () => {
	it('⛔ RED FIRST — a HUMAN leaf is a person’s step: its type declares the work HUMAN, and no unit has it as its parent', () => {
		expect([dischargeOf(ACCEPTANCE.id, TREE, TYPES), currentChildrenOf(ACCEPTANCE.id, TREE)], 'arrangement: the leaf’s type does not declare HUMAN, or it has a child').toEqual([
			'HUMAN',
			[]
		]);
		expect(isPersonStep(ACCEPTANCE.id, TREE, TYPES), 'a HUMAN leaf was not read as a person’s step').toBe(true);
	});

	it('⛔ RED FIRST — a HUMAN unit with a current child is no person’s step: the root’s case, a HUMAN composite over its phases', () => {
		expect([dischargeOf(ROOT.id, TREE, TYPES), currentChildrenOf(ROOT.id, TREE)], 'arrangement: the root’s type does not declare HUMAN, or its children are not current').toEqual([
			'HUMAN',
			[REQUIREMENTS.id, ACCEPTANCE.id, VERIFY.id]
		]);
		expect(isPersonStep(ROOT.id, TREE, TYPES), 'a HUMAN composite with current children was read as a person’s step').toBe(false);
	});

	it('⛔ RED FIRST — a HUMAN unit whose current child names the unit’s superseded predecessor as its parent, read through the successor link, is no person’s step', () => {
		// A HUMAN composite replaced (D72) by a successor of its type; its child, not started and so not replaced, keeps the parent it was proposed with —
		// the predecessor — and follows the successor through the link. No unit records the successor as its parent.
		const predecessor = unitRow('pwu_review', 'pwutype_review', ROOT.id);
		const successor = unitRow('pwu_review_2', 'pwutype_review', ROOT.id);
		const child = unitRow('pwu_finding', 'pwutype_requirements', predecessor.id);
		const units: readonly Row[] = [...TREE, supersededBy(predecessor, successor.id), successor, child];
		expect(
			{
				discharge: dischargeOf(successor.id, units, TYPES),
				recordingTheSuccessor: units.filter((u) => u.state.parentWorkUnitId === successor.id).map((u) => u.id),
				childRecords: child.state.parentWorkUnitId,
				currentChildren: currentChildrenOf(successor.id, units)
			},
			'arrangement: the successor’s type does not declare HUMAN, a unit records the successor as its parent, or the child is not its current child through the link'
		).toEqual({ discharge: 'HUMAN', recordingTheSuccessor: [], childRecords: predecessor.id, currentChildren: [child.id] });
		expect(isPersonStep(successor.id, units, TYPES), 'a current child naming the unit’s predecessor was not read through the successor link').toBe(false);
	});


	it('does not treat a non-string type or parent reference as a native identifier', () => {
		const malformedType: Row = { ...ACCEPTANCE, state: { ...ACCEPTANCE.state, pwuTypeId: ['pwutype_acceptance'] } };
		const malformedParent: Row = { ...VERIFY, state: { ...VERIFY.state, parentWorkUnitId: [ACCEPTANCE.id] } };
		expect(isPersonStep(malformedType.id, [ROOT, malformedType], TYPES)).toBe(false);
		expect(isPersonStep(ACCEPTANCE.id, [ROOT, ACCEPTANCE, malformedParent], TYPES)).toBe(true);
		const actualChild = unitRow(VERIFY.id, 'pwutype_verify', ACCEPTANCE.id);
		expect(isPersonStep(ACCEPTANCE.id, [ROOT, ACCEPTANCE, actualChild], TYPES)).toBe(false);
	});

	it('⛔ RED FIRST — a MODEL leaf is no person’s step', () => {
		expect([dischargeOf(REQUIREMENTS.id, TREE, TYPES), currentChildrenOf(REQUIREMENTS.id, TREE)], 'arrangement: the leaf’s type does not declare MODEL, or it has a child').toEqual([
			'MODEL',
			[]
		]);
		expect(isPersonStep(REQUIREMENTS.id, TREE, TYPES), 'a MODEL leaf was read as a person’s step').toBe(false);
	});

	it('⛔ RED FIRST — an UNDECLARED leaf, its type declaring no discharge (no `workDischarge`), is no person’s step; nor one whose type declares the word UNDECLARED', () => {
		expect(
			[Object.hasOwn(TYPES.find((t) => t.id === 'pwutype_verify')!.state, 'workDischarge'), currentChildrenOf(VERIFY.id, TREE)],
			'arrangement: the leaf’s type declares a discharge, or the leaf has a child'
		).toEqual([false, []]);
		expect(isPersonStep(VERIFY.id, TREE, TYPES), 'a leaf whose type declares no discharge was read as a person’s step').toBe(false);
		// ⭑ The word itself, as half B's agent may declare it (`verif/phase7-half-b.test.ts`, its agent's types).
		const declared = TYPES.map((t) => (t.id === 'pwutype_verify' ? typeRow(t.id, 'End-to-end Verification', 'UNDECLARED') : t));
		expect(isPersonStep(VERIFY.id, TREE, declared), 'a leaf whose type declares UNDECLARED was read as a person’s step').toBe(false);
	});

	it('⛔ RED FIRST — a unit id not in the units is no person’s step: what it cannot find gives false', () => {
		expect(TREE.some((u) => u.id === 'pwu_absent'), 'arrangement: the unit is among the units').toBe(false);
		expect(isPersonStep('pwu_absent', TREE, TYPES), 'a unit not found was read as a person’s step').toBe(false);
	});

	it('⛔ RED FIRST — a unit whose type is not in the types is no person’s step, though its type was HUMAN: what it cannot find gives false; nor a unit that names no type', () => {
		const typesWithout = TYPES.filter((t) => t.id !== 'pwutype_acceptance');
		expect(
			[text(ACCEPTANCE.state.pwuTypeId), typesWithout.some((t) => t.id === 'pwutype_acceptance'), currentChildrenOf(ACCEPTANCE.id, TREE)],
			'arrangement: the leaf names no type, its type is among the types, or it has a child'
		).toEqual(['pwutype_acceptance', false, []]);
		expect(isPersonStep(ACCEPTANCE.id, TREE, typesWithout), 'a unit whose type was not found was read as a person’s step').toBe(false);
		// ⭑ A leaf that names no type at all (`pwuTypeId` absent).
		const untyped = unitRow('pwu_untyped', undefined, ROOT.id);
		expect(isPersonStep(untyped.id, [...TREE, untyped], TYPES), 'a unit that names no type was read as a person’s step').toBe(false);
	});

	it('⛔ RED FIRST — a HUMAN unit whose only child is not current is a person’s step: a superseded unit is no child of the current composition', () => {
		// The HUMAN leaf's one child, replaced (D72): SUPERSEDED, its link naming a successor not among the units, so no current unit has the leaf as its parent.
		const child = supersededBy(unitRow('pwu_note', 'pwutype_requirements', ACCEPTANCE.id), 'pwu_note_2');
		const units: readonly Row[] = [...TREE, child];
		expect(
			{
				childIsCurrent: isCurrentUnit(text(child.state.workLifecycleState)),
				childRecords: child.state.parentWorkUnitId,
				children: units.filter((u) => u.state.parentWorkUnitId === ACCEPTANCE.id).map((u) => u.id),
				currentChildren: currentChildrenOf(ACCEPTANCE.id, units)
			},
			'arrangement: the unit’s only child is current, or does not record the unit as its parent'
		).toEqual({ childIsCurrent: false, childRecords: ACCEPTANCE.id, children: [child.id], currentChildren: [] });
		expect(isPersonStep(ACCEPTANCE.id, units, TYPES), 'a HUMAN unit whose only child is superseded was not read as a person’s step').toBe(true);
	});
});
