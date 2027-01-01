import { HISTORIAN_VALIDATOR_ID } from '@janumipwb/rph-application';
import { assessmentHasConcluded } from '@janumipwb/rph-domain';
import { getObjectOfType, listAssessments, listObservations, type EngineHandle } from '@janumipwb/rph-engine';
import type { PersonBaselineApproval } from './person-baseline-approval.js';
import { residualRisksOf } from './person-decision-record.js';
import { recordedRun } from './person-supporting-evidence.js';

/** Across the workspace: an assessment of the candidate alone names no unit, so it belongs to no Undertaking's own list. */
const WORKSPACE = { kind: 'WORKSPACE' } as const;

/** How many characters of the residual risks stand with the Decision, before every list: the few sentences of an ordinary text stand there whole. */
const RISKS_WITH_THE_DECISION = 1_000;

/**
 * What the declared reviews of Baseline Acceptance read beside the delivery (D79): the candidate as it stands, the sponsor's Decision with the residual risks
 * they accept, every assessment that names the step, the delivery's unit, the delivery or the candidate, with its findings, those still open first and then
 * the latest concluded first, and the evidence and the other work the Decision considered. The host says how it reads (`declaredAcceptanceReading`).
 * ⭐ A record longer than its share of a review's room is cut from its end, so its parts stand in the order of what a reviewer needs most, and of a long
 * list of assessments the oldest are lost. The commands behind the evidence stand last: on a recorded run they alone were longer than all the assessments.
 * The beginning of the residual risks stands with the Decision, where no list pushes it out of sight. The rest of a long text of them stands before the
 * commands, where it costs no assessment.
 * ⭐ No command changes a finding once it is recorded, so one stays OPEN when its work is redone. The assessments concluded before the delivery was
 * recorded, which judged work since redone, stand apart for that reason.
 * ⭐ An assessment the Historian made of a rejected unit is marked, by the validator id that its completion names: the kernel leaves it out by that id wherever
 * it asks for a policy's latest verdict (`latestAssessmentByPolicy`), so it replaces none.
 */
export function acceptanceRecord(engine: EngineHandle, { record, decision, confirmed, reviewedDelivery }: PersonBaselineApproval) {
	const { pwuId, delivery } = record;
	const { baselineId } = confirmed;
	const subjects = new Set<unknown>([pwuId, reviewedDelivery.producingPwuId, delivery.artifactId, baselineId]);
	const events = engine.readAllEvents();
	const recordedIds = events.map(({ aggregateId }) => aggregateId);
	const deliveredAt = recordedIds.indexOf(delivery.artifactId);
	// Nothing more is recorded of an assessment once it has concluded; one still open stands after all that has been recorded.
	const concludedAt = ({ id, state }: { readonly id: string; readonly state: unknown }) =>
		assessmentHasConcluded(String(state)) ? recordedIds.lastIndexOf(id) : recordedIds.length;
	const historians = new Set(
		events.filter(({ payload }) => (payload as { readonly validatorId?: unknown }).validatorId === HISTORIAN_VALIDATOR_ID).map(({ aggregateId }) => aggregateId)
	);
	const findings = listObservations(engine, WORKSPACE);
	const assessments = listAssessments(engine, WORKSPACE)
		.filter(({ state }) => (state.subjectObjectIds as unknown[]).some((id) => subjects.has(id)))
		.map(({ id, state }) => ({
			id, policy: state.assurancePolicyId, ...(historians.has(id) ? { madeBy: 'HISTORIAN' } : {}), state: state.assessmentState,
			subjects: state.subjectSemanticVersions,
			findings: findings.filter((finding) => finding.state.assessmentId === id).map(({ state: { findingCode, severity, disposition, statement } }) =>
				({ code: findingCode, severity, disposition, statement }))
		}))
		.sort((one, other) => concludedAt(other) - concludedAt(one));
	const considered = decision.consideredEvidenceIds.map((id) => ({ id, evidence: getObjectOfType(engine, 'EVIDENCE', id) }));
	// A run's evidence told piece by piece is longer than its assessments, and nearly all of it stands alike.
	const evidenceAsItStands: Record<string, string[]> = {};
	for (const { id, evidence } of considered) (evidenceAsItStands[`${evidence?.evidenceType}, ${evidence?.status}`] ??= []).push(id);
	const otherWork = record.schemaVersion === 1 ? [] : record.supportingProducts;
	const risks = [...residualRisksOf(decision.rationale)];
	const baseline = getObjectOfType(engine, 'BASELINE', baselineId);
	const { actorType, actorId } = decision.authority;
	return {
		step: pwuId,
		candidate: {
			id: baselineId, version: confirmed.baselineSemanticVersion, type: baseline?.baselineType, status: baseline?.status, purpose: baseline?.purpose,
			scope: baseline?.scope, items: baseline?.itemObjectVersions, namedAssessments: baseline?.assuranceAssessmentIds
		},
		delivery: { ...delivery, producedBy: reviewedDelivery.producingPwuId },
		decision: {
			id: record.decisionId, type: decision.decisionType, status: decision.status, authority: { actorType, actorId },
			residualRisks: risks.slice(0, RISKS_WITH_THE_DECISION).join('')
		},
		assessments: assessments.filter((one) => concludedAt(one) > deliveredAt),
		consideredEvidence: evidenceAsItStands,
		consideredWork: otherWork.map(({ artifactId, semanticVersion }) => {
			const unit = getObjectOfType(engine, 'PROFESSIONAL_WORK_UNIT', String(getObjectOfType(engine, 'ARTIFACT', artifactId)?.producingPwuId));
			return { artifactId, semanticVersion, unit: unit?.title, unitState: unit?.workLifecycleState };
		}),
		assessmentsOfEarlierWork: assessments.filter((one) => concludedAt(one) < deliveredAt),
		restOfResidualRisks: risks.slice(RISKS_WITH_THE_DECISION).join(''),
		consideredCommands: considered.map(({ id, evidence }) =>
			({ evidence: id, scope: evidence?.scope, ...recordedRun(evidence?.contentReference as Readonly<Record<string, unknown>>).run }))
	};
}
