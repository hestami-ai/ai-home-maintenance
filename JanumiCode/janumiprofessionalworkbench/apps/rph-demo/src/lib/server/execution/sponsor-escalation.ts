// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2026-12-19 (`REG-D-240` (5); rows 11 and 14) — THE ESCALATION PACKAGE: what the admitted
// sponsor is shown on a rejected unit whose way back a person decides, read from the record, and the Stop the sponsor has recorded on its round.
import type { DecisionEffectivePayload, DomainEvent, PwuStateChangedPayload, PwuSupersededPayload } from '@janumipwb/rph-contracts';
import type { EngineHandle, ObjectRow } from '@janumipwb/rph-engine';
import type { ArtifactStore } from '@janumipwb/rph-ports';
import { isCurrentUnit } from '@janumipwb/rph-projections';
import { STAGE_PART, stageJsonOf, stageRecordsIn } from '../assurance/assurance-stage-records.js';
import { isStandaloneSponsorActor } from '../identity.js';
import type { WayBackOffer } from './loop-rule.js';
import { rejectingCriteriaOf, rejectingVerdictFindings, RERUN_REJECTED_WORK } from './rejected-rerun.js';
import { REPLACE_REACHED_WORK } from './send-back.js';
import { stagePartsForTurn } from './successor-feedback.js';

export const STOP_RUN = 'STOP_RUN';

/** The sponsor's latest Stop on this rejection round; given `rationale`, the latest recorded with those words. */
export function stoppedSponsorDecisionOf(engine: EngineHandle, roundId: string, rationale?: string): string | undefined {
	return engine.readAllEvents().findLast(({ eventType, actor, payload }) => {
		if (eventType !== 'DecisionEffective' || !isStandaloneSponsorActor(actor)) return false;
		const decision = payload as DecisionEffectivePayload;
		return decision.selectedOption === STOP_RUN && decision.subjectObjectIds.includes(roundId) &&
			(rationale === undefined || decision.rationale === rationale);
	})?.aggregateId;
}

/**
 * The ways back already taken, each with its Decision and its round, once its effects are recorded: every unit the Decision names has moved, back to
 * planning (D71) or to its successor (D72), citing that Decision. The kernel has checked each move against the Decision it cites.
 */
export function recordedPriorRecoveries(events: readonly DomainEvent[], units: readonly ObjectRow[]) {
	const unitIds = new Set(units.map(({ id }) => id));
	const assessmentIds = new Set(events.filter(({ aggregateType }) => aggregateType === 'ASSURANCE_ASSESSMENT').map(({ aggregateId }) => aggregateId));
	const moves = new Set(events.flatMap(({ aggregateId, payload }) => {
		const { supportingObjectIds = [], supersessionDecisionId } = payload as Partial<PwuStateChangedPayload & PwuSupersededPayload>;
		return [...supportingObjectIds, supersessionDecisionId].map((cited) => cited + ' moved ' + aggregateId);
	}));
	return events.flatMap(({ eventType, aggregateId: decisionId, payload }) => {
		if (eventType !== 'DecisionEffective') return [];
		const { selectedOption, subjectObjectIds } = payload as DecisionEffectivePayload;
		if (selectedOption !== RERUN_REJECTED_WORK && selectedOption !== REPLACE_REACHED_WORK) return [];
		const named = subjectObjectIds.filter((id) => unitIds.has(id));
		if (named.length === 0 || !named.every((id) => moves.has(decisionId + ' moved ' + id))) return [];
		return [{ decisionId, roundId: subjectObjectIds.find((id) => assessmentIds.has(id))!, selectedOption }];
	});
}

const text = (value: unknown) => typeof value === 'string' ? value : '';

/** The unit in whose work a worker saw the fault, and why, where its tactic record says so (D77). */
function faultElsewhereOf(told: Readonly<Record<string, unknown>>): { readonly unit: string; readonly why: string } | undefined {
	const fault = (told.faultElsewhere ?? {}) as Readonly<Record<string, unknown>>;
	const [unit, why] = [text(fault.unit), text(fault.why)];
	return unit || why ? { unit, why } : undefined;
}

/** The package's six parts: the objective, the current state, what blocks it, the narrative memory and the tactics tried, the evidence, the options. */
export async function sponsorEscalationOf(
	engine: EngineHandle,
	store: ArtifactStore,
	undertakingId: string,
	objective: string,
	units: readonly ObjectRow[],
	{ roundId, reading }: WayBackOffer
) {
	const unitIds: ReadonlySet<unknown> = new Set(units.map(({ id }) => id));
	const { chapters } = await stagePartsForTurn(engine, store, undertakingId, roundId);
	// Listed after the chapters were: each of those is then among them, whatever another program records meanwhile.
	const records = new Map(stageRecordsIn(engine).filter((record) => record.undertakingId === undertakingId).map((record) => [record.artifactId, record]));
	/** Whether a record is in the Undertaking's scope: a unit of it, a record of its assurance stages, or a record that names one of its units. */
	const inScope = (id: string): boolean => {
		const state = engine.loadObject(id)?.state as Record<string, unknown> | undefined;
		return records.has(id) || [id, state?.subjectObjectId, state?.producingPwuId, state?.subjectObjectIds].flat().some((named) => unitIds.has(named));
	};
	// A chapter is shown with the statements whose every cited record is in scope; its record is unchanged.
	const narrative = chapters.map(({ id, leftOut, statements }) => ({
		artifactId: id, roundId: records.get(id)!.roundId, leftOut, statements: statements.filter(({ cites }) => cites.every(inScope))
	}));
	const tactics = await Promise.all([...records.values()].filter(({ part }) => part === STAGE_PART.TACTIC).map(async (tactic) => {
		const told = await stageJsonOf(store, tactic);
		return {
			artifactId: tactic.artifactId, roundId: tactic.roundId,
			/** What the tactic record says, or undefined where its content could not be read. */
			record: told && {
				priorTactic: text(told.priorTactic), whatItProduced: text(told.whatItProduced), whyChange: text(told.whyChange),
				newTactic: text(told.newTactic), expectedImprovement: text(told.expectedImprovement), faultElsewhere: faultElsewhereOf(told)
			}
		};
	}));
	const rejected = rejectingVerdictFindings(engine, reading.rejectedUnitId).rejected.map(({ assessmentId }) => assessmentId);
	const cited = narrative.flatMap(({ statements }) => statements.flatMap(({ cites }) => cites));
	return {
		roundId, objective, narrative, tactics,
		currentUnits: units.filter(({ state }) => isCurrentUnit(text(state.workLifecycleState))).map(({ id, state }) => ({
			id, title: text(state.title), workLifecycleState: text(state.workLifecycleState), executionState: text(state.executionState),
			assuranceState: text(state.assuranceState)
		})),
		blockers: rejectingCriteriaOf(engine, reading.rejectedUnitId),
		priorRecoveries: recordedPriorRecoveries(engine.readAllEvents(), units),
		evidence: [...new Set([...rejected, ...cited])].map((id) => ({ id })),
		stoppedDecisionId: stoppedSponsorDecisionOf(engine, roundId),
		options: { rerunInPlace: reading.rerunInPlaceOffered, candidates: reading.candidates, stop: true }
	};
}
