// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-3 — design D79 (`DESIGN-data-flow-order-and-deliverable-review.md` §12.33, "The lane", as amended 2026-12-08:
// the survey's N3 (c)); `REG-D-166` (6), (7); `REG-F-644`; the lead's §8.71 rulings 53 and 54 — A PERSON'S STEP: THE ONE PREDICATE, read by the lane before
// each press (`apps/rph-demo/e2e-live-exec/phase7-operator.ts`, `pressCheck`), and by the page in package L17c-7 (row 10's act, *Record your decision*).
//
// ⭑ A unit is a person's step exactly when both hold: its type, found by its `pwuTypeId`, declares the work HUMAN (`workDischarge` `'HUMAN'`); and no
// current unit (`isCurrentUnit`) has it as its effective parent — each unit's parent as instantiation recorded it, resolved through the successor links
// (`effectiveParentId` over `successorLinkOf`), as the lane's `currentUnitRows` reads a parent. So a HUMAN composite with a current child, §3.2's root
// among them, is no person's step; a HUMAN leaf, as half B's Baseline Acceptance would be (`REG-F-644`), is one. ⛔ Anything it cannot find — the unit,
// the type its `pwuTypeId` names — gives false, and the lane then presses as before.
// ⭑ PURE, AND FREE OF THE ENGINE: its one import, `@janumipwb/rph-projections`' three readers, loads no engine, so the page can import it
// (`$lib/server/execution/person-step`) and so can the lane (`../src/lib/server/execution/person-step.js`). Units and types are rows `{ id, state }`, as the
// lane's `ObjectRow` holds them.
import { effectiveParentId, isCurrentUnit, successorLinkOf } from '@janumipwb/rph-projections';

/** A stored row, as the lane's snapshot holds it (its `ObjectRow`): its id, and its state. */
interface Row {
	readonly id: string;
	readonly state: Readonly<Record<string, unknown>>;
}

const text = (v: unknown): string => (typeof v === 'string' ? v : '');

/**
 * ⭐⭐ L17c-3 (D79; the lead's §8.71 ruling 53) — WHETHER `unitId` IS A PERSON'S STEP: its type, found by its `pwuTypeId` among `types`, declares the work
 * HUMAN, and no current unit of `units` has it as its effective parent. False where the unit, or the type it names, is not found.
 */
export function isPersonStep(unitId: string, units: readonly Row[], types: readonly Row[]): boolean {
	const unit = units.find((u) => u.id === unitId);
	if (unit === undefined) return false;
	if (types.find((t) => t.id === text(unit.state.pwuTypeId))?.state.workDischarge !== 'HUMAN') return false;
	// The parent each current unit has, read as `currentUnitRows` reads it: recorded, then resolved through the links to the live end of its chain.
	const successorOf = (id: string): string | undefined => successorLinkOf(units.find((u) => u.id === id)?.state);
	return !units.some(
		(u) => isCurrentUnit(text(u.state.workLifecycleState)) && effectiveParentId(text(u.state.parentWorkUnitId) || undefined, successorOf) === unitId
	);
}
