import type { EngineHandle } from '@janumipwb/rph-engine';
import type { ArtifactStore } from '@janumipwb/rph-ports';
import { commandsOf, EXECUTION_TENANT_PREFIX, personFormRefusal, type SponsorAct, type Step } from '../stage-deps.js';
import { getEngine, mintUiId } from '../workbench.js';
import { beginExecuteSteps, chg } from './begin-execute-steps.js';
import {
	PERSON_DECISION_ARTIFACT_TYPE, residualRisksOf, withResidualRisks, writePersonDecisionRecord, type PersonDecisionRecord
} from './person-decision-record.js';
import { baselineAcceptanceType, confirmedBaselineForDelivery } from './person-baseline-candidate.js';
import type { SelectedDeliveryProduct } from './person-delivery-work-product.js';
import type { SelectedSupportingPersonProduct } from './person-other-supporting-products.js';
import { MATERIALS_CHANGED, reviewPersonDeliveryMaterials, type SelectedPersonEvidence } from './person-supporting-evidence.js';

export interface PersonJudgmentSubmission {
	readonly delivery: SelectedDeliveryProduct;
	readonly selectedEvidence: readonly SelectedPersonEvidence[];
	readonly selectedSupportingProducts: readonly SelectedSupportingPersonProduct[];
	readonly confirmationEventId: string;
	readonly decisionType: 'APPROVAL' | 'REJECTION';
	readonly rationale: string;
	readonly residualRisks: string;
}

const refused = (reason: string) => ({ ok: false as const, reason });

/** Record judgment against the exact confirmation selected in the admitted sponsor's request, which `act` counted the recorded events for before it read the step. */
export async function submitPersonJudgment(
	submission: PersonJudgmentSubmission,
	act: SponsorAct,
	content: Pick<ArtifactStore, 'get' | 'put'>
) {
	const rationale = submission.rationale.trim();
	const residualRisks = submission.residualRisks.trim();
	if (!rationale || !residualRisks) return refused('Give the rationale and the residual risks.');
	// A rationale that holds the risks' heading itself would put its own words among the risks the sign-off's reviewers read.
	if (residualRisksOf(withResidualRisks(rationale, residualRisks)) !== residualRisks)
		return refused('Take the line “Residual risks” out of the rationale: the record keeps the residual risks after a line of that name, so whatever ' +
			'follows it would be read as residual risks.');

	const engine = getEngine();
	const { delivery } = submission;
	const reviewed = await reviewPersonDeliveryMaterials(
		engine, content, delivery, submission.selectedEvidence, submission.selectedSupportingProducts
	);
	if (!reviewed) return refused(MATERIALS_CHANGED);
	if (!baselineAcceptanceType(engine, delivery.acceptancePwuId)) return refused('This step does not use a release candidate judgment.');
	const candidate = confirmedBaselineForDelivery(engine, act.sponsor.actor, delivery);
	if (candidate?.eventId !== submission.confirmationEventId)
		return refused('Confirm the current release candidate for this delivery before recording judgment.');

	return writePersonJudgment(engine, act, content, delivery, reviewed, candidate, submission.decisionType, rationale, residualRisks);
}

/** Write the judgment and its execution together after the immutable content is staged. */
async function writePersonJudgment(
	engine: EngineHandle,
	{ sponsor, expectedEventCount }: SponsorAct,
	content: Pick<ArtifactStore, 'put'>,
	{ undertakingId, acceptancePwuId, artifactId, semanticVersion, contentHash }: SelectedDeliveryProduct,
	reviewed: NonNullable<Awaited<ReturnType<typeof reviewPersonDeliveryMaterials>>>,
	candidate: NonNullable<ReturnType<typeof confirmedBaselineForDelivery>>,
	decisionType: PersonJudgmentSubmission['decisionType'],
	rationale: string,
	residualRisks: string
) {
	const { selectedEvidence } = reviewed;
	const supportingProducts = reviewed.selectedSupportingProducts.map(({ artifactId, semanticVersion, contentHash }) => ({ artifactId, semanticVersion, contentHash }));
	const person = engine.loadObject(acceptancePwuId)!;
	const pwuTypeId = String((person.state as { pwuTypeId?: unknown }).pwuTypeId);
	const planId = mintUiId('plan');
	const stepId = mintUiId('step');
	const executionAttemptId = mintUiId('attempt');
	const decisionId = mintUiId('dec');
	const decisionArtifactId = mintUiId('art');
	const record: PersonDecisionRecord = {
		...(supportingProducts.length === 0 ? { schemaVersion: 1 as const } : { schemaVersion: 2 as const, supportingProducts }),
		undertakingId,
		pwuId: acceptancePwuId,
		planId,
		stepId,
		executionAttemptId,
		attemptKey: stepId + '#1',
		decisionId,
		candidate: candidate.descriptor,
		delivery: { artifactId, semanticVersion, contentHash }
	};

	// This is the separate content plane. An unreferenced immutable blob can remain if the governed write refuses.
	const ref = await content.put({
		tenantPrefix: EXECUTION_TENANT_PREFIX,
		bytes: writePersonDecisionRecord(record),
		mediaType: 'application/json',
		purgeability: 'RETAINED_BY_PARTICIPATION'
	});
	const selectedOption = decisionType === 'APPROVAL' ? 'ACCEPT' : 'REJECT';
	const recordedRationale = withResidualRisks(rationale, residualRisks);
	// The materials' review found each of these and refused one named twice. The new plan starts at semantic version 1.
	const subjects: readonly (readonly [id: string, semanticVersion: number])[] = [
		[acceptancePwuId, person.semanticVersion],
		[planId, 1],
		[artifactId, semanticVersion],
		[candidate.baselineId, candidate.baselineSemanticVersion],
		...supportingProducts.map((product) => [product.artifactId, product.semanticVersion] as const),
		...selectedEvidence.map((evidence) => [evidence.evidenceId, evidence.semanticVersion] as const)
	];
	const subjectObjectIds = subjects.map(([id]) => id);
	const subjectSemanticVersions = Object.fromEntries(subjects);
	const consideredEvidenceIds = selectedEvidence.map(({ evidenceId }) => evidenceId);
	const steps: Step[] = [
		...beginExecuteSteps({ pwuId: acceptancePwuId, planId, stepId, pwuTypeId, isModelStep: false, binding: undefined, bindingId: '' }),
		// A Decision weighs admitted Evidence: it admits first what no one has.
		...selectedEvidence.flatMap(({ evidenceId, admission }): Step[] => admission ? [['AdmitEvidence', 'EVIDENCE', evidenceId, admission]] : []),
		['ProposeDecision', 'DECISION', decisionId, {
			decisionType, subjectObjectIds, selectedOption, rationale: recordedRationale,
			authority: sponsor.actor, consideredEvidenceIds
		}],
		['ApproveDecision', 'DECISION', decisionId, {
			selectedOption, rationale: recordedRationale, consideredEvidenceIds, consideredObservationIds: [], subjectSemanticVersions
		}],
		['RecordArtifact', 'ARTIFACT', decisionArtifactId, {
			artifactId: decisionArtifactId, artifactType: PERSON_DECISION_ARTIFACT_TYPE, mediaType: 'application/json',
			storageProvider: ref.storageProvider, storageKey: ref.storageKey, contentHash: ref.contentHash, byteSize: ref.byteSize,
			producingPwuId: acceptancePwuId, producingExecutionAttemptId: record.attemptKey,
			securityClassification: 'unclassified', retentionClass: 'retained-by-participation', status: 'recorded'
		}],
		['CompleteExecutionStep', 'EXECUTION_PLAN', planId, {
			executionStepId: stepId, executionAttemptId, resultStatus: 'SUCCEEDED',
			outputArtifactIds: [decisionArtifactId], proposedEvidenceIds: [], detectedAssumptionIds: [],
			structuredResult: { personDecision: record },
			executionProvenance: { originType: 'HUMAN_DECISION', producingExecutionAttemptId: record.attemptKey, executedBy: sponsor.actor }
		}],
		chg(acceptancePwuId, 'EXECUTING', 'EXECUTING', 'SUCCEEDED', 'UNASSESSED', 'PRESERVED', [planId, decisionId])
	];
	const why = personFormRefusal(sponsor.dispatchBatch(commandsOf(steps), expectedEventCount));
	return why === null
		? { ok: true as const, decisionId, planId, stepId, executionAttemptId, artifactId: decisionArtifactId }
		: refused('The Decision could not be recorded: ' + why);
}
