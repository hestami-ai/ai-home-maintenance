// GENERATED FILE — do not edit by hand. Regenerate with `bun run gen:messages`.
// Source: vocab/m3-commands-events.json (grounded from DOC-007 + DOC-002, reconciled). See gen/gen-messages.ts.
import { z } from 'zod';
import {
	ActorTypeSchema,
	AssumptionStatusSchema,
	AssuranceDispositionRecommendationSchema,
	AssuranceDispositionSchema,
	AssuranceSeveritySchema,
	AssuranceStateSchema,
	AuthorizationStatusSchema,
	BaselineStatusSchema,
	BaselineTypeSchema,
	ClaimStatusSchema,
	ClaimTypeSchema,
	ConstraintStatusSchema,
	ConstraintStrengthSchema,
	ConstraintTypeSchema,
	ControlActionSchema,
	CriterionResultOutcomeSchema,
	DecisionStatusSchema,
	DecisionTypeSchema,
	DecompositionContractStatusSchema,
	EvidenceStatusSchema,
	EvidenceTypeSchema,
	ExecutionBoundarySchema,
	ExecutionFailureClassSchema,
	ExecutionPlanStatusSchema,
	ExecutionStateSchema,
	HarnessStatusSchema,
	IndependenceRequirementSchema,
	IntentStatusSchema,
	MaterialitySchema,
	ObligationStatusSchema,
	ObligationStrengthSchema,
	ObligationTypeSchema,
	ObservationDispositionSchema,
	ObservationTypeSchema,
	ProfessionalWorkObjectTypeSchema,
	PruneCauseSchema,
	RecompositionContractStatusSchema,
	RequirementTypeSchema,
	ScenarioClassSchema,
	ShapeIntegrityStateSchema,
	StepStateSchema,
	StipulatedCriterionResultSchema,
	ValidatorCostClassSchema,
	ValidatorLatencyClassSchema,
	ValidatorRegistryStatusSchema,
	WorkLifecycleStateSchema
} from './enums.js';
import { ActorReferenceSchema } from './envelopes.js';
import {
	AggregationRuleSchema,
	ApplicabilityRuleSchema,
	ArtifactReferenceSchema,
	ArtifactRequirementSchema,
	AssessmentCriterionSchema,
	AssumptionPropagationSchema,
	AuthorityReferenceSchema,
	BoundaryContractSchema,
	CapabilityGrantSchema,
	CapabilityRequestSchema,
	ConfidenceAssessmentSchema,
	ConflictResolutionRuleSchema,
	ConstraintPropagationSchema,
	ContextSourceRuleSchema,
	ContextSpecificationSchema,
	ControlActionRecommendationSchema,
	ConversationEntrySchema,
	CoverageClaimSchema,
	DesiredOutcomeSchema,
	DispositionRuleSchema,
	EscalationPolicySchema,
	EscalationRuleSchema,
	EvidenceRequirementSchema,
	ExchangeContentRefSchema,
	ExchangeIdentityFactSchema,
	ExchangeParseOutcomeSchema,
	ExecutionProvenanceSchema,
	ExecutionSkipAuthorizationSchema,
	ExecutionStepSchema,
	ExecutionTransitionSchema,
	FindingDefinitionSchema,
	IntentMappingSchema,
	ModelSelectionPolicySchema,
	NoOutputResultSchema,
	ObligationAllocationSchema,
	ObservedToolCallReportSchema,
	OmittedRegionSchema,
	OutputDefinitionSchema,
	PermittedChildRuleSchema,
	PromptTemplateSchema,
	RecompositionConflictSchema,
	RemediationRuleSchema,
	RetryPolicySchema,
	SandboxPolicySchema,
	SuccessConditionSchema,
	TacticalChangePolicySchema,
	TerminationPolicySchema,
	ValidatorIndependenceAttributesSchema,
	ValidatorResultSchema,
	WaiverRuleSchema,
	WorkBoundarySchema,
	WorkProductDerivationSchema,
	WorkRiskProfileSchema
} from './objects.js';

// ---- Command payload schemas ----
export const CaptureIntentPayloadSchema = z.strictObject({
	intentId: z.string(),
	originatingExpression: z.string(),
	ontologyId: z.string(),
	ontologyVersion: z.string()
});
export type CaptureIntentPayload = z.infer<typeof CaptureIntentPayloadSchema>;
export const FormalizeIntentPayloadSchema = z.strictObject({
	formalizedObjective: z.string(),
	desiredOutcomes: z.array(DesiredOutcomeSchema),
	successConditions: z.array(SuccessConditionSchema),
	nonGoals: z.array(z.string()),
	ambiguityIds: z.array(z.string()),
	constraintIds: z.array(z.string()),
	stakeholderIds: z.array(z.string())
});
export type FormalizeIntentPayload = z.infer<typeof FormalizeIntentPayloadSchema>;
export const ApproveIntentPayloadSchema = z.strictObject({
	decisionId: z.string(),
	approvedSemanticVersion: z.number().int(),
	approvalScope: z.string()
});
export type ApproveIntentPayload = z.infer<typeof ApproveIntentPayloadSchema>;
export const ProposePwuPayloadSchema = z.strictObject({
	pwuId: z.string(),
	pwuKind: z.string(),
	title: z.string(),
	description: z.string(),
	intentId: z.string(),
	parentWorkUnitId: z.string().optional(),
	boundaries: WorkBoundarySchema,
	obligationIds: z.array(z.string()),
	constraintIds: z.array(z.string()),
	assumptionIds: z.array(z.string()),
	expectedOutputs: z.array(OutputDefinitionSchema),
	assurancePolicyIds: z.array(z.string()),
	riskProfile: WorkRiskProfileSchema,
	undertakingId: z.string().optional(),
	pwuTypeId: z.string().optional(),
	isLocalExtension: z.boolean().optional(),
	dependencyIds: z.array(z.string()).optional(),
	inputRequirements: z.array(ArtifactRequirementSchema).optional()
});
export type ProposePwuPayload = z.infer<typeof ProposePwuPayloadSchema>;
export const MarkPwuReadyPayloadSchema = z.strictObject({
	shapeReadinessAssessmentId: z.string(),
	expectedSemanticVersion: z.number().int()
});
export type MarkPwuReadyPayload = z.infer<typeof MarkPwuReadyPayloadSchema>;
export const ProposeExecutionPlanPayloadSchema = z.strictObject({
	executionPlanId: z.string(),
	workUnitId: z.string(),
	steps: z.array(ExecutionStepSchema),
	transitions: z.array(ExecutionTransitionSchema),
	retryPolicy: RetryPolicySchema,
	tacticalChangePolicy: TacticalChangePolicySchema,
	escalationPolicy: EscalationPolicySchema,
	terminationPolicy: TerminationPolicySchema
});
export type ProposeExecutionPlanPayload = z.infer<typeof ProposeExecutionPlanPayloadSchema>;
export const ActivateExecutionPlanPayloadSchema = z.strictObject({
	approvalDecisionId: z.string().optional(),
	authorizedRuntimeBindingIds: z.array(z.string())
});
export type ActivateExecutionPlanPayload = z.infer<typeof ActivateExecutionPlanPayloadSchema>;
export const RecordArtifactPayloadSchema = z.strictObject({
	artifactId: z.string(),
	artifactType: z.string(),
	mediaType: z.string(),
	storageProvider: z.string(),
	storageKey: z.string(),
	contentHash: z.string(),
	byteSize: z.number().int().optional(),
	producingPwuId: z.string().optional(),
	producingExecutionAttemptId: z.string().optional(),
	securityClassification: z.string(),
	retentionClass: z.string(),
	status: z.string()
});
export type RecordArtifactPayload = z.infer<typeof RecordArtifactPayloadSchema>;
export const CompleteExecutionStepPayloadSchema = z.strictObject({
	executionStepId: z.string(),
	executionAttemptId: z.string(),
	resultStatus: z.literal('SUCCEEDED'),
	outputArtifactIds: z.array(z.string()),
	proposedEvidenceIds: z.array(z.string()),
	detectedAssumptionIds: z.array(z.string()),
	structuredResult: z.unknown(),
	executionProvenance: ExecutionProvenanceSchema,
	noOutputResult: NoOutputResultSchema.optional()
});
export type CompleteExecutionStepPayload = z.infer<typeof CompleteExecutionStepPayloadSchema>;
export const ProposeEvidencePayloadSchema = z.strictObject({
	evidenceId: z.string(),
	evidenceType: EvidenceTypeSchema,
	contentReference: ArtifactReferenceSchema,
	producedBy: ActorReferenceSchema,
	supportsClaimIds: z.array(z.string()),
	contradictsClaimIds: z.array(z.string()),
	scope: z.string(),
	limitations: z.array(z.string()),
	capturedAt: z.string()
});
export type ProposeEvidencePayload = z.infer<typeof ProposeEvidencePayloadSchema>;
export const AdmitEvidencePayloadSchema = z.strictObject({
	admissibilityAssessmentId: z.string(),
	admittedScope: z.string(),
	admittedClaimIds: z.array(z.string())
});
export type AdmitEvidencePayload = z.infer<typeof AdmitEvidencePayloadSchema>;
export const RequestAssuranceAssessmentPayloadSchema = z.strictObject({
	assessmentId: z.string(),
	assurancePolicyId: z.string(),
	policyVersion: z.string(),
	subjectObjectIds: z.array(z.string()),
	subjectSemanticVersions: z.record(z.string(), z.number().int()),
	claimIds: z.array(z.string())
});
export type RequestAssuranceAssessmentPayload = z.infer<
	typeof RequestAssuranceAssessmentPayloadSchema
>;
export const RecordCriterionResultPayloadSchema = z.strictObject({
	criterionId: z.string(),
	result: CriterionResultOutcomeSchema,
	rationale: z.string().optional(),
	stipulated: StipulatedCriterionResultSchema.optional()
});
export type RecordCriterionResultPayload = z.infer<typeof RecordCriterionResultPayloadSchema>;
export const SubmitEvidenceForAssessmentPayloadSchema = z.strictObject({
	evidenceId: z.string(),
	satisfiesRequirementId: z.string(),
	evidenceType: z.string().optional()
});
export type SubmitEvidenceForAssessmentPayload = z.infer<
	typeof SubmitEvidenceForAssessmentPayloadSchema
>;
export const CompleteAssuranceAssessmentPayloadSchema = z.strictObject({
	validatorResult: ValidatorResultSchema,
	producer: ActorReferenceSchema.optional()
});
export type CompleteAssuranceAssessmentPayload = z.infer<
	typeof CompleteAssuranceAssessmentPayloadSchema
>;
export const ApproveDecisionPayloadSchema = z.strictObject({
	selectedOption: z.string(),
	rationale: z.string(),
	consideredEvidenceIds: z.array(z.string()),
	consideredObservationIds: z.array(z.string()),
	subjectSemanticVersions: z.record(z.string(), z.number().int())
});
export type ApproveDecisionPayload = z.infer<typeof ApproveDecisionPayloadSchema>;
export const PromoteBaselinePayloadSchema = z.strictObject({
	promotionDecisionId: z.string(),
	expectedItemObjectVersions: z.array(
		z.strictObject({
			objectId: z.string(),
			semanticVersion: z.number().int(),
			contentHash: z.string().optional()
		})
	),
	requiredAssessmentIds: z.array(z.string())
});
export type PromoteBaselinePayload = z.infer<typeof PromoteBaselinePayloadSchema>;
export const BeginPwuShapingPayloadSchema = z.strictObject({});
export type BeginPwuShapingPayload = z.infer<typeof BeginPwuShapingPayloadSchema>;
export const ChangePwuStatePayloadSchema = z.strictObject({
	previousState: WorkLifecycleStateSchema,
	newState: WorkLifecycleStateSchema,
	executionState: ExecutionStateSchema,
	assuranceState: AssuranceStateSchema,
	shapeIntegrityState: ShapeIntegrityStateSchema,
	reasonCode: z.string(),
	supportingObjectIds: z.array(z.string())
});
export type ChangePwuStatePayload = z.infer<typeof ChangePwuStatePayloadSchema>;
export const ApproveExecutionPlanPayloadSchema = z.strictObject({
	approvalDecisionId: z.string().optional()
});
export type ApproveExecutionPlanPayload = z.infer<typeof ApproveExecutionPlanPayloadSchema>;
export const StartExecutionStepPayloadSchema = z.strictObject({
	stepId: z.string()
});
export type StartExecutionStepPayload = z.infer<typeof StartExecutionStepPayloadSchema>;
export const FailExecutionStepPayloadSchema = z.strictObject({
	stepId: z.string(),
	failureReason: z.string(),
	failureClass: ExecutionFailureClassSchema.optional()
});
export type FailExecutionStepPayload = z.infer<typeof FailExecutionStepPayloadSchema>;
export const SkipExecutionStepPayloadSchema = z.strictObject({
	stepId: z.string(),
	waiverOrRevisionId: z.string().optional()
});
export type SkipExecutionStepPayload = z.infer<typeof SkipExecutionStepPayloadSchema>;
export const CancelExecutionStepPayloadSchema = z.strictObject({
	stepId: z.string(),
	reason: z.string()
});
export type CancelExecutionStepPayload = z.infer<typeof CancelExecutionStepPayloadSchema>;
export const PruneExecutionStepPayloadSchema = z.strictObject({
	stepId: z.string()
});
export type PruneExecutionStepPayload = z.infer<typeof PruneExecutionStepPayloadSchema>;
export const EnterExecutionStepWaitPayloadSchema = z.strictObject({
	stepId: z.string(),
	waitReason: z.string().optional()
});
export type EnterExecutionStepWaitPayload = z.infer<typeof EnterExecutionStepWaitPayloadSchema>;
export const ResolveExecutionStepWaitPayloadSchema = z.strictObject({
	stepId: z.string(),
	resolution: z.string().optional()
});
export type ResolveExecutionStepWaitPayload = z.infer<typeof ResolveExecutionStepWaitPayloadSchema>;
export const DetectAssumptionPayloadSchema = z.strictObject({
	assumptionId: z.string(),
	statement: z.string(),
	basis: z.string().optional(),
	introducedBy: ActorReferenceSchema,
	affectedObjectIds: z.array(z.string()),
	materiality: MaterialitySchema,
	sourceArtifactId: z.string().optional(),
	sourceExecutionAttemptId: z.string().optional()
});
export type DetectAssumptionPayload = z.infer<typeof DetectAssumptionPayloadSchema>;
export const ExpireAssumptionPayloadSchema = z.strictObject({
	expirationCondition: z.string().optional()
});
export type ExpireAssumptionPayload = z.infer<typeof ExpireAssumptionPayloadSchema>;
export const FalsifyAssumptionPayloadSchema = z.strictObject({
	contradictingEvidenceIds: z.array(z.string())
});
export type FalsifyAssumptionPayload = z.infer<typeof FalsifyAssumptionPayloadSchema>;
export const DiscloseAssumptionPayloadSchema = z.strictObject({});
export type DiscloseAssumptionPayload = z.infer<typeof DiscloseAssumptionPayloadSchema>;
export const AssertClaimPayloadSchema = z.strictObject({
	statement: z.string(),
	claimType: ClaimTypeSchema,
	subjectObjectIds: z.array(z.string()),
	supportingEvidenceIds: z.array(z.string()).optional(),
	contradictingEvidenceIds: z.array(z.string()).optional()
});
export type AssertClaimPayload = z.infer<typeof AssertClaimPayloadSchema>;
export const RecordClaimAssessmentPayloadSchema = z.strictObject({
	targetStatus: ClaimStatusSchema,
	assessmentId: z.string().optional(),
	rationale: z.string().optional(),
	contradictingEvidenceIds: z.array(z.string()).optional()
});
export type RecordClaimAssessmentPayload = z.infer<typeof RecordClaimAssessmentPayloadSchema>;
export const AssertObligationPayloadSchema = z.strictObject({
	statement: z.string(),
	obligationType: ObligationTypeSchema,
	sourceObjectId: z.string(),
	authority: AuthorityReferenceSchema,
	strength: ObligationStrengthSchema
});
export type AssertObligationPayload = z.infer<typeof AssertObligationPayloadSchema>;
export const AssertConstraintPayloadSchema = z.strictObject({
	statement: z.string(),
	constraintType: ConstraintTypeSchema,
	sourceObjectId: z.string(),
	authority: AuthorityReferenceSchema,
	applicability: ApplicabilityRuleSchema,
	strength: ConstraintStrengthSchema
});
export type AssertConstraintPayload = z.infer<typeof AssertConstraintPayloadSchema>;
export const RecordAssuranceObservationPayloadSchema = z.strictObject({
	assessmentId: z.string(),
	observationType: ObservationTypeSchema,
	findingCode: z.string().optional(),
	severity: AssuranceSeveritySchema,
	statement: z.string(),
	evidenceIds: z.array(z.string()).optional()
});
export type RecordAssuranceObservationPayload = z.infer<
	typeof RecordAssuranceObservationPayloadSchema
>;
export const ProposeDecisionPayloadSchema = z.strictObject({
	decisionType: DecisionTypeSchema,
	subjectObjectIds: z.array(z.string()),
	selectedOption: z.string(),
	rationale: z.string(),
	authority: ActorReferenceSchema,
	consideredEvidenceIds: z.array(z.string()).optional(),
	consideredObservationIds: z.array(z.string()).optional(),
	effectiveAt: z.string().optional(),
	executionSkipAuthorization: ExecutionSkipAuthorizationSchema.optional()
});
export type ProposeDecisionPayload = z.infer<typeof ProposeDecisionPayloadSchema>;
export const CreateBaselinePayloadSchema = z.strictObject({
	baselineType: BaselineTypeSchema,
	itemObjectIds: z.array(z.string()),
	assuranceAssessmentIds: z.array(z.string()).optional()
});
export type CreateBaselinePayload = z.infer<typeof CreateBaselinePayloadSchema>;
export const ReviseIntentPayloadSchema = z.strictObject({
	changeRationale: z.string(),
	impactAnalysisId: z.string().optional()
});
export type ReviseIntentPayload = z.infer<typeof ReviseIntentPayloadSchema>;
export const SupersedeIntentPayloadSchema = z.strictObject({
	supersedingIntentId: z.string(),
	rationale: z.string().optional()
});
export type SupersedeIntentPayload = z.infer<typeof SupersedeIntentPayloadSchema>;
export const ChallengePwuPayloadSchema = z.strictObject({
	challengeReason: z.string(),
	observationIds: z.array(z.string()).optional()
});
export type ChallengePwuPayload = z.infer<typeof ChallengePwuPayloadSchema>;
export const AbandonPwuPayloadSchema = z.strictObject({
	abandonmentDecisionId: z.string(),
	reasonCode: z.string().optional(),
	supportingObjectIds: z.array(z.string()).optional()
});
export type AbandonPwuPayload = z.infer<typeof AbandonPwuPayloadSchema>;
export const BlockPwuPayloadSchema = z.strictObject({
	blockReason: z.string(),
	missingObjectIds: z.array(z.string()).optional(),
	supportingObjectIds: z.array(z.string()).optional()
});
export type BlockPwuPayload = z.infer<typeof BlockPwuPayloadSchema>;
export const EscalatePwuPayloadSchema = z.strictObject({
	escalationReason: z.string(),
	unobtainableEvidenceIds: z.array(z.string()).optional(),
	supportingObjectIds: z.array(z.string()).optional()
});
export type EscalatePwuPayload = z.infer<typeof EscalatePwuPayloadSchema>;
export const BeginPwuRecompositionPayloadSchema = z.strictObject({
	recompositionContractId: z.string(),
	supportingObjectIds: z.array(z.string()).optional()
});
export type BeginPwuRecompositionPayload = z.infer<typeof BeginPwuRecompositionPayloadSchema>;
export const CompletePwuRecompositionPayloadSchema = z.strictObject({
	recompositionContractId: z.string(),
	supportingObjectIds: z.array(z.string()).optional()
});
export type CompletePwuRecompositionPayload = z.infer<typeof CompletePwuRecompositionPayloadSchema>;
export const UnblockPwuPayloadSchema = z.strictObject({
	recoveryReason: z.string(),
	supportingObjectIds: z.array(z.string()).optional()
});
export type UnblockPwuPayload = z.infer<typeof UnblockPwuPayloadSchema>;
export const BaselinePwuPayloadSchema = z.strictObject({
	baselineId: z.string(),
	reasonCode: z.string().optional(),
	supportingObjectIds: z.array(z.string()).optional()
});
export type BaselinePwuPayload = z.infer<typeof BaselinePwuPayloadSchema>;
export const RejectPwuPayloadSchema = z.strictObject({
	rejectionDecisionId: z.string(),
	blockingObservationIds: z.array(z.string()),
	reasonCode: z.string().optional(),
	supportingObjectIds: z.array(z.string()).optional()
});
export type RejectPwuPayload = z.infer<typeof RejectPwuPayloadSchema>;
export const ReshapePwuPayloadSchema = z.strictObject({
	reason: z.string(),
	triggeringObjectId: z.string().optional()
});
export type ReshapePwuPayload = z.infer<typeof ReshapePwuPayloadSchema>;
export const InvalidatePwuPayloadSchema = z.strictObject({
	invalidationReason: z.string(),
	triggeringObjectId: z.string()
});
export type InvalidatePwuPayload = z.infer<typeof InvalidatePwuPayloadSchema>;
export const SupersedePwuPayloadSchema = z.strictObject({
	supersedingWorkUnitId: z.string(),
	supersessionDecisionId: z.string()
});
export type SupersedePwuPayload = z.infer<typeof SupersedePwuPayloadSchema>;
export const ProposeDecompositionPayloadSchema = z.strictObject({
	parentWorkUnitId: z.string(),
	childWorkUnitIds: z.array(z.string()),
	rationale: z.string(),
	intentMappings: z.array(IntentMappingSchema).optional(),
	obligationAllocations: z.array(ObligationAllocationSchema).optional(),
	constraintPropagations: z.array(ConstraintPropagationSchema).optional(),
	assumptionPropagations: z.array(AssumptionPropagationSchema).optional(),
	retainedParentObligationIds: z.array(z.string()).optional(),
	coverageClaims: z.array(CoverageClaimSchema).optional(),
	siblingDependencyIds: z.array(z.string()).optional(),
	recompositionContractId: z.string().optional()
});
export type ProposeDecompositionPayload = z.infer<typeof ProposeDecompositionPayloadSchema>;
export const ValidateDecompositionPayloadSchema = z.strictObject({
	disposition: z.enum(['VALID', 'CONDITIONALLY_VALID', 'INVALID']),
	validatorRole: z.string().optional(),
	observationIds: z.array(z.string()).optional()
});
export type ValidateDecompositionPayload = z.infer<typeof ValidateDecompositionPayloadSchema>;
export const ReviseDecompositionPayloadSchema = z.strictObject({
	rationale: z.string(),
	childWorkUnitIds: z.array(z.string()).optional(),
	obligationAllocations: z.array(ObligationAllocationSchema).optional(),
	constraintPropagations: z.array(ConstraintPropagationSchema).optional()
});
export type ReviseDecompositionPayload = z.infer<typeof ReviseDecompositionPayloadSchema>;
export const ProposeRecompositionPayloadSchema = z.strictObject({
	parentWorkUnitId: z.string(),
	requiredChildWorkUnitIds: z.array(z.string()),
	parentCompletionClaimId: z.string(),
	aggregationRules: z.array(AggregationRuleSchema).optional(),
	conflictResolutionRules: z.array(ConflictResolutionRuleSchema).optional()
});
export type ProposeRecompositionPayload = z.infer<typeof ProposeRecompositionPayloadSchema>;
export const BeginRecompositionPayloadSchema = z.strictObject({
	recompositionContractId: z.string()
});
export type BeginRecompositionPayload = z.infer<typeof BeginRecompositionPayloadSchema>;
export const CompleteRecompositionPayloadSchema = z.strictObject({
	parentCompletionClaimId: z.string(),
	detectedConflicts: z.array(RecompositionConflictSchema).optional(),
	parentCompletionClaimSupported: z.boolean().optional(),
	parentConstraintsHoldAgainstWhole: z.boolean().optional()
});
export type CompleteRecompositionPayload = z.infer<typeof CompleteRecompositionPayloadSchema>;
export const AcceptRecompositionPayloadSchema = z.strictObject({
	acceptanceDecisionId: z.string(),
	parentAssessmentId: z.string()
});
export type AcceptRecompositionPayload = z.infer<typeof AcceptRecompositionPayloadSchema>;
export const InvalidateEvidencePayloadSchema = z.strictObject({
	invalidationReason: z.string(),
	affectedClaimIds: z.array(z.string()).optional()
});
export type InvalidateEvidencePayload = z.infer<typeof InvalidateEvidencePayloadSchema>;
export const RequestWaiverPayloadSchema = z.strictObject({
	subjectObjectIds: z.array(z.string()),
	scope: z.string(),
	rationale: z.string(),
	duration: z.string(),
	affectedObjectIds: z.array(z.string()),
	waivedPolicyId: z.string(),
	waivedCriterionId: z.string(),
	waivedFindingIds: z.array(z.string()),
	expiresAt: z.string().optional(),
	compensatingControls: z.array(z.string()),
	reviewConditions: z.array(z.string())
});
export type RequestWaiverPayload = z.infer<typeof RequestWaiverPayloadSchema>;
export const GrantWaiverPayloadSchema = z.strictObject({
	waiverDecisionId: z.string(),
	duration: z.string()
});
export type GrantWaiverPayload = z.infer<typeof GrantWaiverPayloadSchema>;
export const DenyWaiverPayloadSchema = z.strictObject({
	rationale: z.string()
});
export type DenyWaiverPayload = z.infer<typeof DenyWaiverPayloadSchema>;
export const RetryExecutionStepPayloadSchema = z.strictObject({
	stepId: z.string(),
	retryReason: z.string().optional()
});
export type RetryExecutionStepPayload = z.infer<typeof RetryExecutionStepPayloadSchema>;
export const ApplyTacticalChangePayloadSchema = z.strictObject({
	stepId: z.string().optional(),
	changeType: z.string(),
	rationale: z.string(),
	authorizingPolicyId: z.string()
});
export type ApplyTacticalChangePayload = z.infer<typeof ApplyTacticalChangePayloadSchema>;
export const CancelExecutionPlanPayloadSchema = z.strictObject({
	reason: z.string()
});
export type CancelExecutionPlanPayload = z.infer<typeof CancelExecutionPlanPayloadSchema>;
export const CompleteExecutionPlanPayloadSchema = z.strictObject({});
export type CompleteExecutionPlanPayload = z.infer<typeof CompleteExecutionPlanPayloadSchema>;
export const FailExecutionPlanPayloadSchema = z.strictObject({
	failureReason: z.string(),
	failureClass: ExecutionFailureClassSchema.optional()
});
export type FailExecutionPlanPayload = z.infer<typeof FailExecutionPlanPayloadSchema>;
export const SupersedeExecutionPlanPayloadSchema = z.strictObject({
	supersedingExecutionPlanId: z.string()
});
export type SupersedeExecutionPlanPayload = z.infer<typeof SupersedeExecutionPlanPayloadSchema>;
export const RevokeDecisionPayloadSchema = z.strictObject({
	revocationRationale: z.string()
});
export type RevokeDecisionPayload = z.infer<typeof RevokeDecisionPayloadSchema>;
export const SupersedeBaselinePayloadSchema = z.strictObject({
	supersedingBaselineId: z.string()
});
export type SupersedeBaselinePayload = z.infer<typeof SupersedeBaselinePayloadSchema>;
export const BeginIntentDiscoveryPayloadSchema = z.strictObject({});
export type BeginIntentDiscoveryPayload = z.infer<typeof BeginIntentDiscoveryPayloadSchema>;
export const ProvisionIntentPayloadSchema = z.strictObject({
	ambiguityIds: z.array(z.string())
});
export type ProvisionIntentPayload = z.infer<typeof ProvisionIntentPayloadSchema>;
export const SubmitBaselineForReviewPayloadSchema = z.strictObject({});
export type SubmitBaselineForReviewPayload = z.infer<typeof SubmitBaselineForReviewPayloadSchema>;
export const ApproveBaselinePayloadSchema = z.strictObject({
	approvalDecisionId: z.string().optional()
});
export type ApproveBaselinePayload = z.infer<typeof ApproveBaselinePayloadSchema>;
export const RequestRuntimeBindingPayloadSchema = z.strictObject({
	runtimeBindingId: z.string(),
	executionStepId: z.string(),
	roleId: z.string(),
	requestedCapabilities: z.array(CapabilityRequestSchema),
	contextAssemblyPolicyId: z.string()
});
export type RequestRuntimeBindingPayload = z.infer<typeof RequestRuntimeBindingPayloadSchema>;
export const AuthorizeRuntimeBindingPayloadSchema = z.strictObject({
	grantedCapabilities: z.array(CapabilityGrantSchema)
});
export type AuthorizeRuntimeBindingPayload = z.infer<typeof AuthorizeRuntimeBindingPayloadSchema>;
export const DenyRuntimeBindingPayloadSchema = z.strictObject({
	reason: z.string()
});
export type DenyRuntimeBindingPayload = z.infer<typeof DenyRuntimeBindingPayloadSchema>;
export const RevokeRuntimeCapabilityPayloadSchema = z.strictObject({
	reason: z.string()
});
export type RevokeRuntimeCapabilityPayload = z.infer<typeof RevokeRuntimeCapabilityPayloadSchema>;
export const CreatePwaPayloadSchema = z.strictObject({
	pwaId: z.string(),
	name: z.string(),
	description: z.string(),
	domain: z.string(),
	version: z.string()
});
export type CreatePwaPayload = z.infer<typeof CreatePwaPayloadSchema>;
export const DefinePwuTypePayloadSchema = z.strictObject({
	pwuTypeId: z.string(),
	pwaId: z.string(),
	pwuKind: z.string(),
	name: z.string(),
	purpose: z.string(),
	isRoot: z.boolean(),
	permittedParentTypeIds: z.array(z.string()).optional(),
	permittedChildTypeIds: z.array(z.string()).optional(),
	permittedChildren: z.array(PermittedChildRuleSchema).optional(),
	requiredInputs: z.array(z.string()).optional(),
	requiredOutputs: z.array(z.string()).optional(),
	requiredAssurancePolicyIds: z.array(z.string()).optional(),
	completionRule: z.string().optional(),
	executionBoundary: ExecutionBoundarySchema.optional(),
	boundaryContract: BoundaryContractSchema.optional(),
	promptTemplate: PromptTemplateSchema.optional(),
	contextSpecification: ContextSpecificationSchema.optional(),
	workDischarge: z.enum(['MODEL', 'HUMAN', 'UNDECLARED']).optional()
});
export type DefinePwuTypePayload = z.infer<typeof DefinePwuTypePayloadSchema>;
export const SubmitPwaForReviewPayloadSchema = z.strictObject({});
export type SubmitPwaForReviewPayload = z.infer<typeof SubmitPwaForReviewPayloadSchema>;
export const ValidatePwaPayloadSchema = z.strictObject({});
export type ValidatePwaPayload = z.infer<typeof ValidatePwaPayloadSchema>;
export const PublishPwaPayloadSchema = z.strictObject({
	rootPwuTypeId: z.string().optional()
});
export type PublishPwaPayload = z.infer<typeof PublishPwaPayloadSchema>;
export const DeprecatePwaPayloadSchema = z.strictObject({});
export type DeprecatePwaPayload = z.infer<typeof DeprecatePwaPayloadSchema>;
export const RetirePwaPayloadSchema = z.strictObject({});
export type RetirePwaPayload = z.infer<typeof RetirePwaPayloadSchema>;
export const DeletePwaPayloadSchema = z.strictObject({
	pwaId: z.string()
});
export type DeletePwaPayload = z.infer<typeof DeletePwaPayloadSchema>;
export const CreateUndertakingPayloadSchema = z.strictObject({
	undertakingId: z.string(),
	name: z.string(),
	description: z.string(),
	pwaId: z.string(),
	pwaVersion: z.string(),
	instantiationProfile: z.string(),
	objective: z.string(),
	intendedOutputProduct: z.string()
});
export type CreateUndertakingPayload = z.infer<typeof CreateUndertakingPayloadSchema>;
export const EditPwaPayloadSchema = z.strictObject({
	pwaId: z.string(),
	name: z.string().optional(),
	description: z.string().optional(),
	domain: z.string().optional(),
	version: z.string().optional()
});
export type EditPwaPayload = z.infer<typeof EditPwaPayloadSchema>;
export const EditPwuTypePayloadSchema = z.strictObject({
	pwuTypeId: z.string(),
	name: z.string().optional(),
	purpose: z.string().optional(),
	pwuKind: z.string().optional(),
	isRoot: z.boolean().optional(),
	completionRule: z.string().optional(),
	permittedChildTypeIds: z.array(z.string()).optional(),
	permittedChildren: z.array(PermittedChildRuleSchema).optional(),
	requiredInputs: z.array(z.string()).optional(),
	requiredOutputs: z.array(z.string()).optional(),
	requiredAssurancePolicyIds: z.array(z.string()).optional(),
	executionBoundary: ExecutionBoundarySchema.optional(),
	boundaryContract: BoundaryContractSchema.optional(),
	promptTemplate: PromptTemplateSchema.optional(),
	contextSpecification: ContextSpecificationSchema.optional(),
	workDischarge: z.enum(['MODEL', 'HUMAN', 'UNDECLARED']).optional()
});
export type EditPwuTypePayload = z.infer<typeof EditPwuTypePayloadSchema>;
export const RemovePwuTypePayloadSchema = z.strictObject({
	pwuTypeId: z.string()
});
export type RemovePwuTypePayload = z.infer<typeof RemovePwuTypePayloadSchema>;
export const AppendConversationEntriesPayloadSchema = z.strictObject({
	conversationId: z.string(),
	pwaId: z.string(),
	entries: z.array(ConversationEntrySchema)
});
export type AppendConversationEntriesPayload = z.infer<
	typeof AppendConversationEntriesPayloadSchema
>;
export const CreateAssurancePolicyPayloadSchema = z.strictObject({
	policyId: z.string(),
	version: z.string(),
	name: z.string(),
	purpose: z.string(),
	rationale: z.string(),
	applicableObjectTypes: z.array(ProfessionalWorkObjectTypeSchema),
	evaluatedClaimTypes: z.array(ClaimTypeSchema),
	criteria: z.array(AssessmentCriterionSchema),
	evaluatorRole: z.string(),
	independenceRequirement: z.string(),
	findingDefinitions: z.array(FindingDefinitionSchema),
	waiverRules: z.array(WaiverRuleSchema).optional(),
	requiredEvidence: z.array(EvidenceRequirementSchema).optional(),
	optionalEvidence: z.array(EvidenceRequirementSchema).optional(),
	dispositionRules: z.array(DispositionRuleSchema).optional(),
	escalationRules: z.array(EscalationRuleSchema).optional(),
	remediationRules: z.array(RemediationRuleSchema).optional(),
	permittedControlActions: z.array(ControlActionSchema),
	applicability: ApplicabilityRuleSchema.optional()
});
export type CreateAssurancePolicyPayload = z.infer<typeof CreateAssurancePolicyPayloadSchema>;
export const EditAssurancePolicyPayloadSchema = z.strictObject({
	policyId: z.string(),
	name: z.string().optional(),
	purpose: z.string().optional(),
	rationale: z.string().optional(),
	applicableObjectTypes: z.array(ProfessionalWorkObjectTypeSchema).optional(),
	evaluatedClaimTypes: z.array(ClaimTypeSchema).optional(),
	criteria: z.array(AssessmentCriterionSchema).optional(),
	evaluatorRole: z.string().optional(),
	independenceRequirement: z.string().optional(),
	findingDefinitions: z.array(FindingDefinitionSchema).optional(),
	waiverRules: z.array(WaiverRuleSchema).optional(),
	requiredEvidence: z.array(EvidenceRequirementSchema).optional(),
	optionalEvidence: z.array(EvidenceRequirementSchema).optional(),
	dispositionRules: z.array(DispositionRuleSchema).optional(),
	escalationRules: z.array(EscalationRuleSchema).optional(),
	remediationRules: z.array(RemediationRuleSchema).optional(),
	permittedControlActions: z.array(ControlActionSchema).optional(),
	applicability: ApplicabilityRuleSchema.optional()
});
export type EditAssurancePolicyPayload = z.infer<typeof EditAssurancePolicyPayloadSchema>;
export const SupersedeAssurancePolicyPayloadSchema = z.strictObject({
	policyId: z.string(),
	supersededByPolicyId: z.string().optional()
});
export type SupersedeAssurancePolicyPayload = z.infer<typeof SupersedeAssurancePolicyPayloadSchema>;
export const SuspendAssurancePolicyPayloadSchema = z.strictObject({
	policyId: z.string()
});
export type SuspendAssurancePolicyPayload = z.infer<typeof SuspendAssurancePolicyPayloadSchema>;
export const ActivateAssurancePolicyPayloadSchema = z.strictObject({
	policyId: z.string()
});
export type ActivateAssurancePolicyPayload = z.infer<typeof ActivateAssurancePolicyPayloadSchema>;
export const ProposeHarnessPayloadSchema = z.strictObject({
	objective: z.string(),
	scopeStatement: z.string(),
	authority: AuthorityReferenceSchema,
	coordinatedPwuIds: z.array(z.string()).optional(),
	childHarnessIds: z.array(z.string()).optional()
});
export type ProposeHarnessPayload = z.infer<typeof ProposeHarnessPayloadSchema>;
export const SelectAssuranceEvaluatorPayloadSchema = z.strictObject({
	evaluator: ActorReferenceSchema,
	selectionRationale: z.string().optional()
});
export type SelectAssuranceEvaluatorPayload = z.infer<typeof SelectAssuranceEvaluatorPayloadSchema>;
export const BeginAssuranceAssessmentPayloadSchema = z.strictObject({
	startedAt: z.string().optional()
});
export type BeginAssuranceAssessmentPayload = z.infer<typeof BeginAssuranceAssessmentPayloadSchema>;
export const CancelAssuranceAssessmentPayloadSchema = z.strictObject({
	reason: z.string()
});
export type CancelAssuranceAssessmentPayload = z.infer<
	typeof CancelAssuranceAssessmentPayloadSchema
>;
export const RegisterValidatorPayloadSchema = z.strictObject({
	validatorId: z.string(),
	supportedPolicies: z.array(z.string()),
	roleId: z.string(),
	implementationType: z.string(),
	requiredCapabilities: z.array(CapabilityRequestSchema),
	independenceAttributes: ValidatorIndependenceAttributesSchema,
	costClass: ValidatorCostClassSchema,
	latencyClass: ValidatorLatencyClassSchema
});
export type RegisterValidatorPayload = z.infer<typeof RegisterValidatorPayloadSchema>;
export const MarkValidatorDegradedPayloadSchema = z.strictObject({
	validatorId: z.string(),
	reason: z.string()
});
export type MarkValidatorDegradedPayload = z.infer<typeof MarkValidatorDegradedPayloadSchema>;
export const RestoreValidatorPayloadSchema = z.strictObject({
	validatorId: z.string(),
	reason: z.string()
});
export type RestoreValidatorPayload = z.infer<typeof RestoreValidatorPayloadSchema>;
export const DisableValidatorPayloadSchema = z.strictObject({
	validatorId: z.string(),
	reason: z.string()
});
export type DisableValidatorPayload = z.infer<typeof DisableValidatorPayloadSchema>;
export const EnableValidatorPayloadSchema = z.strictObject({
	validatorId: z.string(),
	reason: z.string()
});
export type EnableValidatorPayload = z.infer<typeof EnableValidatorPayloadSchema>;
export const DeferScopePayloadSchema = z.strictObject({
	deferralId: z.string(),
	statement: z.string(),
	subjectObjectIds: z.array(z.string()),
	carrierObjectIds: z.array(z.string()),
	revisitCondition: z.string(),
	rationale: z.string(),
	authority: AuthorityReferenceSchema
});
export type DeferScopePayload = z.infer<typeof DeferScopePayloadSchema>;
export const DefineActorPayloadSchema = z.strictObject({
	actorId: z.string(),
	name: z.string(),
	actorType: ActorTypeSchema
});
export type DefineActorPayload = z.infer<typeof DefineActorPayloadSchema>;
export const DefineCapabilityPayloadSchema = z.strictObject({
	capabilityId: z.string(),
	statement: z.string(),
	refinedByRequirementIds: z.array(z.string())
});
export type DefineCapabilityPayload = z.infer<typeof DefineCapabilityPayloadSchema>;
export const DefineUserJourneyPayloadSchema = z.strictObject({
	journeyId: z.string(),
	journeyIdentity: z.string(),
	originatingOutcome: z.string(),
	primaryActorId: z.string(),
	supportingActorIds: z.array(z.string()),
	trigger: z.string(),
	preconditions: z.array(z.string()),
	steps: z.array(z.string()),
	decisions: z.array(z.string()),
	alternatePaths: z.array(z.string()),
	exceptionalPaths: z.array(z.string()),
	completionCondition: z.string(),
	failureCondition: z.string(),
	affectedEntityIds: z.array(z.string()),
	requiredCapabilityIds: z.array(z.string()),
	evidenceOfSuccess: z.string()
});
export type DefineUserJourneyPayload = z.infer<typeof DefineUserJourneyPayloadSchema>;
export const DefineScenarioPayloadSchema = z.strictObject({
	scenarioId: z.string(),
	statement: z.string(),
	journeyId: z.string(),
	scenarioClass: ScenarioClassSchema
});
export type DefineScenarioPayload = z.infer<typeof DefineScenarioPayloadSchema>;
export const DefineRequirementPayloadSchema = z.strictObject({
	requirementId: z.string(),
	statement: z.string(),
	rationale: z.string(),
	authority: AuthorityReferenceSchema,
	sourceObjectIds: z.array(z.string()),
	priority: z.string(),
	applicability: z.string(),
	verificationMethod: z.string(),
	affectedArtifactIds: z.array(z.string()),
	dependencyIds: z.array(z.string()),
	conflictStatus: z.string(),
	lifecycle: z.string(),
	requirementType: RequirementTypeSchema
});
export type DefineRequirementPayload = z.infer<typeof DefineRequirementPayloadSchema>;
export const RecordModelExchangePayloadSchema = z.strictObject({
	exchangeId: z.string(),
	exchangeRole: z.enum(['INITIAL', 'RETRY', 'REFORMAT', 'REPAIR']),
	predecessorExchangeId: z.string().optional(),
	attemptOrdinal: z.number().int(),
	runToken: z.string(),
	plane: z.enum(['WORK', 'ASSURANCE', 'GOVERNANCE', 'BASELINE', 'EXECUTION', 'AUTHORING']),
	invokerId: z.string(),
	assurancePolicyId: z.string().optional(),
	subjectObjectId: z.string(),
	subjectObjectType: ProfessionalWorkObjectTypeSchema,
	subjectSemanticVersion: z.number().int(),
	resolvedProvider: ExchangeIdentityFactSchema,
	resolvedModel: ExchangeIdentityFactSchema,
	resolvedModelVersion: ExchangeIdentityFactSchema,
	materializedInputRef: ExchangeContentRefSchema,
	rawOutputBeforeCoercionRef: ExchangeContentRefSchema,
	answerSpanRef: ExchangeContentRefSchema,
	volunteeredReasoningRef: ExchangeContentRefSchema,
	inputRedactionManifestRef: ExchangeContentRefSchema,
	redactionState: z.enum(['NONE_APPLIED', 'APPLIED', 'NOT_IMPLEMENTED', 'UNKNOWN']),
	inputTruncation: z.enum(['NONE_DECLARED', 'DECLARED', 'DETECTED', 'UNKNOWN']),
	outputTruncation: z.enum(['NONE_DECLARED', 'DECLARED', 'DETECTED', 'UNKNOWN']),
	omittedRegions: z.array(OmittedRegionSchema),
	disposition: z.enum(['ACCEPTED', 'REJECTED', 'QUARANTINED', 'REPAIR_REQUESTED', 'NO_RESPONSE']),
	parseOutcome: ExchangeParseOutcomeSchema,
	promptTemplateFingerprint: z.string().optional(),
	requestedAt: z.string(),
	respondedAt: z.string(),
	workProductDerivation: WorkProductDerivationSchema,
	observedToolCalls: ObservedToolCallReportSchema
});
export type RecordModelExchangePayload = z.infer<typeof RecordModelExchangePayloadSchema>;
export const CreateContextAssemblyPolicyPayloadSchema = z.strictObject({
	policyId: z.string(),
	permittedSources: z.array(ContextSourceRuleSchema)
});
export type CreateContextAssemblyPolicyPayload = z.infer<
	typeof CreateContextAssemblyPolicyPayloadSchema
>;
export const ConfirmBaselineAcceptanceCandidatePayloadSchema = z.strictObject({
	undertakingId: z.string(),
	undertakingSemanticVersion: z.number().int(),
	pwuSemanticVersion: z.number().int(),
	baselineId: z.string(),
	baselineSemanticVersion: z.number().int(),
	deliveryArtifactId: z.string(),
	deliveryArtifactSemanticVersion: z.number().int(),
	deliveryContentHash: z.string()
});
export type ConfirmBaselineAcceptanceCandidatePayload = z.infer<
	typeof ConfirmBaselineAcceptanceCandidatePayloadSchema
>;

// ---- Event payload schemas ----
export const AssumptionAcceptedPayloadSchema = z.strictObject({
	acceptanceDecisionId: z.string().optional(),
	status: AssumptionStatusSchema
});
export type AssumptionAcceptedPayload = z.infer<typeof AssumptionAcceptedPayloadSchema>;
export const AssumptionDetectedPayloadSchema = z.strictObject({
	assumptionId: z.string(),
	statement: z.string(),
	basis: z.string().optional(),
	introducedBy: ActorReferenceSchema,
	affectedObjectIds: z.array(z.string()),
	materiality: MaterialitySchema,
	status: AssumptionStatusSchema,
	sourceArtifactId: z.string().optional(),
	sourceExecutionAttemptId: z.string().optional()
});
export type AssumptionDetectedPayload = z.infer<typeof AssumptionDetectedPayloadSchema>;
export const AssumptionDisclosedPayloadSchema = z.strictObject({
	status: AssumptionStatusSchema
});
export type AssumptionDisclosedPayload = z.infer<typeof AssumptionDisclosedPayloadSchema>;
export const AssumptionExpiredPayloadSchema = z.strictObject({
	expirationCondition: z.string().optional(),
	status: AssumptionStatusSchema
});
export type AssumptionExpiredPayload = z.infer<typeof AssumptionExpiredPayloadSchema>;
export const AssumptionFalsifiedPayloadSchema = z.strictObject({
	assumptionId: z.string(),
	priorStatus: AssumptionStatusSchema,
	newStatus: AssumptionStatusSchema,
	contradictingEvidenceIds: z.array(z.string()),
	affectedObjectIds: z.array(z.string()),
	impactAnalysisRequired: z.literal(true)
});
export type AssumptionFalsifiedPayload = z.infer<typeof AssumptionFalsifiedPayloadSchema>;
export const AssumptionVerificationStartedPayloadSchema = z.strictObject({
	verificationMethod: z.string().optional(),
	status: AssumptionStatusSchema
});
export type AssumptionVerificationStartedPayload = z.infer<
	typeof AssumptionVerificationStartedPayloadSchema
>;
export const AssumptionVerifiedPayloadSchema = z.strictObject({
	evidenceIds: z.array(z.string()).optional(),
	status: AssumptionStatusSchema
});
export type AssumptionVerifiedPayload = z.infer<typeof AssumptionVerifiedPayloadSchema>;
export const AssuranceAssessmentCompletedPayloadSchema = z.strictObject({
	assessmentId: z.string(),
	assurancePolicyId: z.string(),
	policyVersion: z.string(),
	subjectObjectIds: z.array(z.string()),
	subjectSemanticVersions: z.record(z.string(), z.number().int()),
	disposition: AssuranceDispositionRecommendationSchema,
	evidenceConsideredIds: z.array(z.string()),
	observationIds: z.array(z.string()),
	residualUncertainty: z.array(z.string()),
	recommendedControlActions: z.array(ControlActionRecommendationSchema),
	validatorId: z.string(),
	validatorVersion: z.string(),
	independenceResult: z.string().optional()
});
export type AssuranceAssessmentCompletedPayload = z.infer<
	typeof AssuranceAssessmentCompletedPayloadSchema
>;
export const AssuranceAssessmentConditionallySatisfiedPayloadSchema = z.strictObject({
	conditions: z.array(z.string()),
	residualUncertainty: z.array(z.string()).optional(),
	disposition: AssuranceDispositionSchema
});
export type AssuranceAssessmentConditionallySatisfiedPayload = z.infer<
	typeof AssuranceAssessmentConditionallySatisfiedPayloadSchema
>;
export const AssuranceAssessmentEscalatedPayloadSchema = z.strictObject({
	escalationReason: z.string(),
	disposition: AssuranceDispositionSchema
});
export type AssuranceAssessmentEscalatedPayload = z.infer<
	typeof AssuranceAssessmentEscalatedPayloadSchema
>;
export const AssuranceAssessmentInconclusivePayloadSchema = z.strictObject({
	residualUncertainty: z.array(z.string()),
	disposition: AssuranceDispositionSchema
});
export type AssuranceAssessmentInconclusivePayload = z.infer<
	typeof AssuranceAssessmentInconclusivePayloadSchema
>;
export const AssuranceAssessmentRejectedPayloadSchema = z.strictObject({
	blockingObservationIds: z.array(z.string()),
	recommendedControlAction: ControlActionSchema.optional(),
	disposition: AssuranceDispositionSchema
});
export type AssuranceAssessmentRejectedPayload = z.infer<
	typeof AssuranceAssessmentRejectedPayloadSchema
>;
export const AssuranceAssessmentRequestedPayloadSchema = z.strictObject({
	assessmentId: z.string(),
	assurancePolicyId: z.string(),
	policySemanticVersion: z.number().int(),
	subjectObjectIds: z.array(z.string()),
	subjectSemanticVersions: z.record(z.string(), z.number().int()),
	claimIds: z.array(z.string())
});
export type AssuranceAssessmentRequestedPayload = z.infer<
	typeof AssuranceAssessmentRequestedPayloadSchema
>;
export const AssuranceAssessmentSatisfiedPayloadSchema = z.strictObject({
	evidenceConsideredIds: z.array(z.string()),
	criteriaMetIds: z.array(z.string()).optional(),
	confidence: ConfidenceAssessmentSchema.optional(),
	disposition: AssuranceDispositionSchema
});
export type AssuranceAssessmentSatisfiedPayload = z.infer<
	typeof AssuranceAssessmentSatisfiedPayloadSchema
>;
export const AssuranceCriterionEvaluatedPayloadSchema = z.strictObject({
	assessmentId: z.string(),
	criterionId: z.string(),
	result: CriterionResultOutcomeSchema,
	rationale: z.string().optional(),
	stipulated: StipulatedCriterionResultSchema.optional()
});
export type AssuranceCriterionEvaluatedPayload = z.infer<
	typeof AssuranceCriterionEvaluatedPayloadSchema
>;
export const AssuranceEvidenceReceivedPayloadSchema = z.strictObject({
	assessmentId: z.string(),
	evidenceId: z.string(),
	satisfiesRequirementId: z.string(),
	evidenceType: z.string().optional()
});
export type AssuranceEvidenceReceivedPayload = z.infer<
	typeof AssuranceEvidenceReceivedPayloadSchema
>;
export const AssuranceAssessmentStartedPayloadSchema = z.strictObject({
	assessmentId: z.string(),
	assurancePolicyId: z.string(),
	policyVersion: z.string(),
	subjectObjectIds: z.array(z.string()),
	subjectSemanticVersions: z.record(z.string(), z.number().int()),
	claimIds: z.array(z.string()),
	requiredEvidenceIds: z.array(z.string()).optional()
});
export type AssuranceAssessmentStartedPayload = z.infer<
	typeof AssuranceAssessmentStartedPayloadSchema
>;
export const AssuranceObservationRecordedPayloadSchema = z.strictObject({
	observationId: z.string(),
	assessmentId: z.string(),
	policyId: z.string(),
	subjectObjectIds: z.array(z.string()),
	findingCode: z.string(),
	severity: AssuranceSeveritySchema,
	statement: z.string(),
	implication: z.string(),
	evidenceIds: z.array(z.string()),
	disposition: ObservationDispositionSchema
});
export type AssuranceObservationRecordedPayload = z.infer<
	typeof AssuranceObservationRecordedPayloadSchema
>;
export const BaselineApprovedPayloadSchema = z.strictObject({
	status: BaselineStatusSchema,
	approvalDecisionId: z.string().optional()
});
export type BaselineApprovedPayload = z.infer<typeof BaselineApprovedPayloadSchema>;
export const BaselineCreatedPayloadSchema = z.strictObject({
	baselineType: BaselineTypeSchema,
	itemObjectIds: z.array(z.string()),
	assuranceAssessmentIds: z.array(z.string()).optional(),
	status: BaselineStatusSchema
});
export type BaselineCreatedPayload = z.infer<typeof BaselineCreatedPayloadSchema>;
export const BaselinePromotedPayloadSchema = z.strictObject({
	baselineId: z.string(),
	baselineType: BaselineTypeSchema,
	promotionDecisionId: z.string(),
	itemObjectVersions: z.array(
		z.strictObject({
			objectId: z.string(),
			semanticVersion: z.number().int(),
			contentHash: z.string().optional()
		})
	),
	assuranceAssessmentIds: z.array(z.string()),
	status: BaselineStatusSchema
});
export type BaselinePromotedPayload = z.infer<typeof BaselinePromotedPayloadSchema>;
export const BaselineRevokedPayloadSchema = z.strictObject({
	revocationDecisionId: z.string(),
	status: BaselineStatusSchema
});
export type BaselineRevokedPayload = z.infer<typeof BaselineRevokedPayloadSchema>;
export const BaselineSubmittedForReviewPayloadSchema = z.strictObject({
	status: BaselineStatusSchema
});
export type BaselineSubmittedForReviewPayload = z.infer<
	typeof BaselineSubmittedForReviewPayloadSchema
>;
export const BaselineSupersededPayloadSchema = z.strictObject({
	supersedingBaselineId: z.string(),
	status: BaselineStatusSchema
});
export type BaselineSupersededPayload = z.infer<typeof BaselineSupersededPayloadSchema>;
export const ClaimAssertedPayloadSchema = z.strictObject({
	claimId: z.string(),
	statement: z.string(),
	claimType: ClaimTypeSchema,
	subjectObjectIds: z.array(z.string()),
	assertedBy: ActorReferenceSchema,
	status: ClaimStatusSchema
});
export type ClaimAssertedPayload = z.infer<typeof ClaimAssertedPayloadSchema>;
export const ObligationAssertedPayloadSchema = z.strictObject({
	obligationId: z.string(),
	statement: z.string(),
	obligationType: ObligationTypeSchema,
	sourceObjectId: z.string(),
	authority: AuthorityReferenceSchema,
	strength: ObligationStrengthSchema,
	status: ObligationStatusSchema
});
export type ObligationAssertedPayload = z.infer<typeof ObligationAssertedPayloadSchema>;
export const ConstraintAssertedPayloadSchema = z.strictObject({
	constraintId: z.string(),
	statement: z.string(),
	constraintType: ConstraintTypeSchema,
	authority: AuthorityReferenceSchema,
	applicability: ApplicabilityRuleSchema,
	strength: ConstraintStrengthSchema,
	status: ConstraintStatusSchema
});
export type ConstraintAssertedPayload = z.infer<typeof ConstraintAssertedPayloadSchema>;
export const ClaimContestedPayloadSchema = z.strictObject({
	contradictingEvidenceIds: z.array(z.string()),
	status: ClaimStatusSchema
});
export type ClaimContestedPayload = z.infer<typeof ClaimContestedPayloadSchema>;
export const ClaimRejectedPayloadSchema = z.strictObject({
	assessmentId: z.string().optional(),
	rationale: z.string().optional(),
	status: ClaimStatusSchema
});
export type ClaimRejectedPayload = z.infer<typeof ClaimRejectedPayloadSchema>;
export const ClaimUnderAssessmentPayloadSchema = z.strictObject({
	status: ClaimStatusSchema,
	assessmentId: z.string().optional()
});
export type ClaimUnderAssessmentPayload = z.infer<typeof ClaimUnderAssessmentPayloadSchema>;
export const ClaimSupportedPayloadSchema = z.strictObject({
	supportingEvidenceIds: z.array(z.string()),
	assessmentId: z.string().optional(),
	status: ClaimStatusSchema
});
export type ClaimSupportedPayload = z.infer<typeof ClaimSupportedPayloadSchema>;
export const ClarificationRequestedPayloadSchema = z.strictObject({
	pwuId: z.string(),
	question: z.string()
});
export type ClarificationRequestedPayload = z.infer<typeof ClarificationRequestedPayloadSchema>;
export const ConstraintAddedPayloadSchema = z.strictObject({
	statement: z.string(),
	constraintType: ConstraintTypeSchema,
	authority: AuthorityReferenceSchema,
	applicability: ApplicabilityRuleSchema.optional(),
	strength: ConstraintStrengthSchema,
	status: ConstraintStatusSchema
});
export type ConstraintAddedPayload = z.infer<typeof ConstraintAddedPayloadSchema>;
export const ConstraintDeclaredInapplicablePayloadSchema = z.strictObject({
	rationale: z.string(),
	status: ConstraintStatusSchema
});
export type ConstraintDeclaredInapplicablePayload = z.infer<
	typeof ConstraintDeclaredInapplicablePayloadSchema
>;
export const ConstraintPropagatedPayloadSchema = z.strictObject({
	parentConstraintId: z.string(),
	childWorkUnitId: z.string(),
	status: ConstraintStatusSchema
});
export type ConstraintPropagatedPayload = z.infer<typeof ConstraintPropagatedPayloadSchema>;
export const ConstraintSupersededPayloadSchema = z.strictObject({
	supersedingConstraintId: z.string(),
	status: ConstraintStatusSchema
});
export type ConstraintSupersededPayload = z.infer<typeof ConstraintSupersededPayloadSchema>;
export const ConstraintViolatedPayloadSchema = z.strictObject({
	observationId: z.string().optional(),
	status: ConstraintStatusSchema
});
export type ConstraintViolatedPayload = z.infer<typeof ConstraintViolatedPayloadSchema>;
export const ConstraintWaivedPayloadSchema = z.strictObject({
	waiverDecisionId: z.string(),
	status: ConstraintStatusSchema
});
export type ConstraintWaivedPayload = z.infer<typeof ConstraintWaivedPayloadSchema>;
export const DecisionApprovedPayloadSchema = z.strictObject({
	approvalAuthority: ActorReferenceSchema,
	status: DecisionStatusSchema
});
export type DecisionApprovedPayload = z.infer<typeof DecisionApprovedPayloadSchema>;
export const DecisionEffectivePayloadSchema = z.strictObject({
	decisionId: z.string(),
	decisionType: DecisionTypeSchema,
	subjectObjectIds: z.array(z.string()),
	subjectSemanticVersions: z.record(z.string(), z.number().int()),
	selectedOption: z.string(),
	rationale: z.string(),
	effectiveAt: z.string()
});
export type DecisionEffectivePayload = z.infer<typeof DecisionEffectivePayloadSchema>;
export const DecisionProposedPayloadSchema = z.strictObject({
	decisionType: DecisionTypeSchema,
	subjectObjectIds: z.array(z.string()),
	selectedOption: z.string(),
	rationale: z.string(),
	authority: ActorReferenceSchema,
	consideredEvidenceIds: z.array(z.string()).optional(),
	consideredObservationIds: z.array(z.string()).optional(),
	effectiveAt: z.string().optional(),
	status: DecisionStatusSchema,
	executionSkipAuthorization: ExecutionSkipAuthorizationSchema.optional()
});
export type DecisionProposedPayload = z.infer<typeof DecisionProposedPayloadSchema>;
export const DecisionRejectedPayloadSchema = z.strictObject({
	rationale: z.string()
});
export type DecisionRejectedPayload = z.infer<typeof DecisionRejectedPayloadSchema>;
export const DecisionRevokedPayloadSchema = z.strictObject({
	revocationRationale: z.string(),
	status: DecisionStatusSchema
});
export type DecisionRevokedPayload = z.infer<typeof DecisionRevokedPayloadSchema>;
export const DecompositionProposedPayloadSchema = z.strictObject({
	parentWorkUnitId: z.string(),
	childWorkUnitIds: z.array(z.string()),
	rationale: z.string(),
	intentMappings: z.array(IntentMappingSchema).optional(),
	obligationAllocations: z.array(ObligationAllocationSchema).optional(),
	constraintPropagations: z.array(ConstraintPropagationSchema).optional(),
	assumptionPropagations: z.array(AssumptionPropagationSchema).optional(),
	retainedParentObligationIds: z.array(z.string()).optional(),
	coverageClaims: z.array(CoverageClaimSchema).optional(),
	siblingDependencyIds: z.array(z.string()).optional(),
	recompositionContractId: z.string().optional(),
	status: DecompositionContractStatusSchema
});
export type DecompositionProposedPayload = z.infer<typeof DecompositionProposedPayloadSchema>;
export const DecompositionRejectedPayloadSchema = z.strictObject({
	blockingObservationIds: z.array(z.string()),
	observationIds: z.array(z.string()).optional(),
	status: DecompositionContractStatusSchema
});
export type DecompositionRejectedPayload = z.infer<typeof DecompositionRejectedPayloadSchema>;
export const DecompositionRevisedPayloadSchema = z.strictObject({
	supersedesDecompositionContractId: z.string(),
	rationale: z.string(),
	semanticVersion: z.number().int(),
	status: DecompositionContractStatusSchema
});
export type DecompositionRevisedPayload = z.infer<typeof DecompositionRevisedPayloadSchema>;
export const DecompositionValidatedPayloadSchema = z.strictObject({
	validatorRole: z.string().optional(),
	coverageClaims: z.array(CoverageClaimSchema).optional(),
	observationIds: z.array(z.string()).optional(),
	status: DecompositionContractStatusSchema
});
export type DecompositionValidatedPayload = z.infer<typeof DecompositionValidatedPayloadSchema>;
export const EvidenceAdmittedPayloadSchema = z.strictObject({
	evidenceId: z.string(),
	status: EvidenceStatusSchema,
	admissibilityAssessmentId: z.string(),
	admittedScope: z.string(),
	admittedClaimIds: z.array(z.string())
});
export type EvidenceAdmittedPayload = z.infer<typeof EvidenceAdmittedPayloadSchema>;
export const EvidenceExpiredPayloadSchema = z.strictObject({
	status: EvidenceStatusSchema
});
export type EvidenceExpiredPayload = z.infer<typeof EvidenceExpiredPayloadSchema>;
export const EvidenceInvalidatedPayloadSchema = z.strictObject({
	invalidationReason: z.string(),
	affectedClaimIds: z.array(z.string()).optional(),
	status: EvidenceStatusSchema
});
export type EvidenceInvalidatedPayload = z.infer<typeof EvidenceInvalidatedPayloadSchema>;
export const EvidenceProposedPayloadSchema = z.strictObject({
	evidenceType: EvidenceTypeSchema,
	contentReference: ArtifactReferenceSchema,
	producedBy: ActorReferenceSchema,
	supportsClaimIds: z.array(z.string()).optional(),
	contradictsClaimIds: z.array(z.string()).optional(),
	scope: z.string(),
	limitations: z.array(z.string()).optional(),
	capturedAt: z.string(),
	validFrom: z.string().optional(),
	validUntil: z.string().optional(),
	status: EvidenceStatusSchema
});
export type EvidenceProposedPayload = z.infer<typeof EvidenceProposedPayloadSchema>;
export const EvidenceRejectedPayloadSchema = z.strictObject({
	rationale: z.string().optional(),
	status: EvidenceStatusSchema
});
export type EvidenceRejectedPayload = z.infer<typeof EvidenceRejectedPayloadSchema>;
export const ExecutionEscalatedPayloadSchema = z.strictObject({
	reason: z.string(),
	observationIds: z.array(z.string()).optional(),
	workLifecycleState: WorkLifecycleStateSchema.optional()
});
export type ExecutionEscalatedPayload = z.infer<typeof ExecutionEscalatedPayloadSchema>;
export const ExecutionPlanActivatedPayloadSchema = z.strictObject({
	executionPlanId: z.string(),
	workUnitId: z.string(),
	planVersion: z.number().int(),
	status: ExecutionPlanStatusSchema,
	authorizedRuntimeBindingIds: z.array(z.string()),
	approvalDecisionId: z.string().optional()
});
export type ExecutionPlanActivatedPayload = z.infer<typeof ExecutionPlanActivatedPayloadSchema>;
export const ExecutionPlanApprovedPayloadSchema = z.strictObject({
	approvalDecisionId: z.string().optional(),
	status: ExecutionPlanStatusSchema
});
export type ExecutionPlanApprovedPayload = z.infer<typeof ExecutionPlanApprovedPayloadSchema>;
export const ExecutionPlanProposedPayloadSchema = z.strictObject({
	workUnitId: z.string(),
	planVersion: z.number().int(),
	stepIds: z.array(z.string()).optional(),
	transitionIds: z.array(z.string()).optional(),
	retryPolicy: RetryPolicySchema.optional(),
	tacticalChangePolicy: TacticalChangePolicySchema.optional(),
	escalationPolicy: EscalationPolicySchema.optional(),
	terminationPolicy: TerminationPolicySchema.optional(),
	status: ExecutionPlanStatusSchema
});
export type ExecutionPlanProposedPayload = z.infer<typeof ExecutionPlanProposedPayloadSchema>;
export const ExecutionPlanRevisedPayloadSchema = z.strictObject({
	executionPlanId: z.string(),
	planVersion: z.number().int(),
	reason: z.string()
});
export type ExecutionPlanRevisedPayload = z.infer<typeof ExecutionPlanRevisedPayloadSchema>;
export const ExecutionPlanSupersededPayloadSchema = z.strictObject({
	supersedingExecutionPlanId: z.string(),
	status: ExecutionPlanStatusSchema
});
export type ExecutionPlanSupersededPayload = z.infer<typeof ExecutionPlanSupersededPayloadSchema>;
export const ExecutionPlanCompletedPayloadSchema = z.strictObject({
	status: ExecutionPlanStatusSchema
});
export type ExecutionPlanCompletedPayload = z.infer<typeof ExecutionPlanCompletedPayloadSchema>;
export const ExecutionPlanFailedPayloadSchema = z.strictObject({
	status: ExecutionPlanStatusSchema,
	failureReason: z.string(),
	failureClass: ExecutionFailureClassSchema.optional()
});
export type ExecutionPlanFailedPayload = z.infer<typeof ExecutionPlanFailedPayloadSchema>;
export const ExecutionStepCancelledPayloadSchema = z.strictObject({
	stepId: z.string(),
	reason: z.string().optional(),
	stepState: StepStateSchema
});
export type ExecutionStepCancelledPayload = z.infer<typeof ExecutionStepCancelledPayloadSchema>;
export const ExecutionStepPrunedPayloadSchema = z.strictObject({
	stepId: z.string(),
	selectedByBranchStepId: z.string().optional(),
	selectedEdgeId: z.string().optional(),
	stepState: StepStateSchema,
	excludedEdgeId: z.string().optional(),
	cause: PruneCauseSchema.optional(),
	deadPredecessorStepId: z.string().optional(),
	deadPredecessorStepState: StepStateSchema.optional()
});
export type ExecutionStepPrunedPayload = z.infer<typeof ExecutionStepPrunedPayloadSchema>;
export const ExecutionStepFailedPayloadSchema = z.strictObject({
	stepId: z.string(),
	failureReason: z.string(),
	failureClass: ExecutionFailureClassSchema.optional(),
	stepState: StepStateSchema
});
export type ExecutionStepFailedPayload = z.infer<typeof ExecutionStepFailedPayloadSchema>;
export const ExecutionStepReadyPayloadSchema = z.strictObject({
	stepId: z.string(),
	stepState: StepStateSchema
});
export type ExecutionStepReadyPayload = z.infer<typeof ExecutionStepReadyPayloadSchema>;
export const ExecutionStepRetriedPayloadSchema = z.strictObject({
	stepId: z.string(),
	attemptNumber: z.number().int().optional(),
	stepState: StepStateSchema,
	retryReason: z.string().optional()
});
export type ExecutionStepRetriedPayload = z.infer<typeof ExecutionStepRetriedPayloadSchema>;
export const ExecutionStepSkippedPayloadSchema = z.strictObject({
	stepId: z.string(),
	waiverOrRevisionId: z.string().optional(),
	stepState: StepStateSchema,
	selectedTransitionId: z.string().optional()
});
export type ExecutionStepSkippedPayload = z.infer<typeof ExecutionStepSkippedPayloadSchema>;
export const ExecutionStepStartedPayloadSchema = z.strictObject({
	stepId: z.string(),
	runtimeBindingId: z.string().optional(),
	stepState: StepStateSchema
});
export type ExecutionStepStartedPayload = z.infer<typeof ExecutionStepStartedPayloadSchema>;
export const ArtifactRecordedPayloadSchema = z.strictObject({
	artifactType: z.string(),
	mediaType: z.string(),
	storageProvider: z.string(),
	storageKey: z.string(),
	contentHash: z.string(),
	byteSize: z.number().int().optional(),
	producingPwuId: z.string().optional(),
	producingExecutionAttemptId: z.string().optional(),
	securityClassification: z.string(),
	retentionClass: z.string(),
	status: z.string()
});
export type ArtifactRecordedPayload = z.infer<typeof ArtifactRecordedPayloadSchema>;
export const ExecutionStepSucceededPayloadSchema = z.strictObject({
	executionStepId: z.string(),
	executionAttemptId: z.string(),
	outputArtifactIds: z.array(z.string()),
	proposedEvidenceIds: z.array(z.string()),
	detectedAssumptionIds: z.array(z.string()),
	resultingExecutionState: ExecutionStateSchema,
	executionProvenance: ExecutionProvenanceSchema.optional(),
	structuredResult: z.unknown().optional(),
	noOutputResult: NoOutputResultSchema.optional(),
	selectedTransitionId: z.string().optional()
});
export type ExecutionStepSucceededPayload = z.infer<typeof ExecutionStepSucceededPayloadSchema>;
export const ExecutionStepWaitingPayloadSchema = z.strictObject({
	stepId: z.string(),
	waitReason: z.string().optional(),
	stepState: StepStateSchema
});
export type ExecutionStepWaitingPayload = z.infer<typeof ExecutionStepWaitingPayloadSchema>;
export const ExecutionStepWaitResolvedPayloadSchema = z.strictObject({
	stepId: z.string(),
	resolution: z.string().optional(),
	stepState: StepStateSchema
});
export type ExecutionStepWaitResolvedPayload = z.infer<
	typeof ExecutionStepWaitResolvedPayloadSchema
>;
export const ExecutionTerminatedPayloadSchema = z.strictObject({
	reason: z.string(),
	terminationPolicyId: z.string().optional(),
	status: ExecutionPlanStatusSchema
});
export type ExecutionTerminatedPayload = z.infer<typeof ExecutionTerminatedPayloadSchema>;
export const IntentApprovedPayloadSchema = z.strictObject({
	decisionId: z.string(),
	approvedSemanticVersion: z.number().int(),
	intentStatus: IntentStatusSchema,
	approvalScope: z.string().optional()
});
export type IntentApprovedPayload = z.infer<typeof IntentApprovedPayloadSchema>;
export const IntentCapturedPayloadSchema = z.strictObject({
	intentId: z.string(),
	originatingExpression: z.string(),
	intentStatus: IntentStatusSchema,
	ontologyId: z.string(),
	ontologyVersion: z.string()
});
export type IntentCapturedPayload = z.infer<typeof IntentCapturedPayloadSchema>;
export const IntentConstraintRefinedPayloadSchema = z.strictObject({
	intentId: z.string(),
	constraintId: z.string(),
	refinement: z.string()
});
export type IntentConstraintRefinedPayload = z.infer<typeof IntentConstraintRefinedPayloadSchema>;
export const IntentDiscoveryStartedPayloadSchema = z.strictObject({
	intentStatus: IntentStatusSchema,
	ambiguityIds: z.array(z.string()).optional()
});
export type IntentDiscoveryStartedPayload = z.infer<typeof IntentDiscoveryStartedPayloadSchema>;
export const IntentFormalizedPayloadSchema = z.strictObject({
	priorSemanticVersion: z.number().int(),
	newSemanticVersion: z.number().int(),
	formalizedObjective: z.string(),
	desiredOutcomes: z.array(DesiredOutcomeSchema),
	successConditions: z.array(SuccessConditionSchema),
	nonGoals: z.array(z.string()),
	intentStatus: IntentStatusSchema
});
export type IntentFormalizedPayload = z.infer<typeof IntentFormalizedPayloadSchema>;
export const IntentRevisedPayloadSchema = z.strictObject({
	changeRationale: z.string(),
	impactAnalysisId: z.string().optional(),
	semanticVersion: z.number().int(),
	intentStatus: IntentStatusSchema
});
export type IntentRevisedPayload = z.infer<typeof IntentRevisedPayloadSchema>;
export const IntentSupersededPayloadSchema = z.strictObject({
	supersedingIntentId: z.string(),
	intentStatus: IntentStatusSchema
});
export type IntentSupersededPayload = z.infer<typeof IntentSupersededPayloadSchema>;
export const ObligationAllocatedPayloadSchema = z.strictObject({
	allocatedToWorkUnitIds: z.array(z.string()),
	decompositionContractId: z.string(),
	status: ObligationStatusSchema
});
export type ObligationAllocatedPayload = z.infer<typeof ObligationAllocatedPayloadSchema>;
export const ObligationRetainedPayloadSchema = z.strictObject({
	parentWorkUnitId: z.string(),
	decompositionContractId: z.string(),
	status: ObligationStatusSchema
});
export type ObligationRetainedPayload = z.infer<typeof ObligationRetainedPayloadSchema>;
export const ObligationSatisfiedPayloadSchema = z.strictObject({
	supportingClaimId: z.string(),
	status: ObligationStatusSchema
});
export type ObligationSatisfiedPayload = z.infer<typeof ObligationSatisfiedPayloadSchema>;
export const ObligationViolatedPayloadSchema = z.strictObject({
	observationId: z.string().optional(),
	status: ObligationStatusSchema
});
export type ObligationViolatedPayload = z.infer<typeof ObligationViolatedPayloadSchema>;
export const ObligationWaivedPayloadSchema = z.strictObject({
	waiverDecisionId: z.string(),
	status: ObligationStatusSchema
});
export type ObligationWaivedPayload = z.infer<typeof ObligationWaivedPayloadSchema>;
export const PwuAbandonedPayloadSchema = z.strictObject({
	abandonmentDecisionId: z.string(),
	workLifecycleState: WorkLifecycleStateSchema
});
export type PwuAbandonedPayload = z.infer<typeof PwuAbandonedPayloadSchema>;
export const PwuEscalatedPayloadSchema = z.strictObject({
	escalationReason: z.string(),
	unobtainableEvidenceIds: z.array(z.string()).optional(),
	workLifecycleState: WorkLifecycleStateSchema
});
export type PwuEscalatedPayload = z.infer<typeof PwuEscalatedPayloadSchema>;
export const PwuRecompositionBegunPayloadSchema = z.strictObject({
	recompositionContractId: z.string(),
	workLifecycleState: WorkLifecycleStateSchema
});
export type PwuRecompositionBegunPayload = z.infer<typeof PwuRecompositionBegunPayloadSchema>;
export const PwuRecomposedPayloadSchema = z.strictObject({
	recompositionContractId: z.string(),
	workLifecycleState: WorkLifecycleStateSchema
});
export type PwuRecomposedPayload = z.infer<typeof PwuRecomposedPayloadSchema>;
export const PwuUnblockedPayloadSchema = z.strictObject({
	recoveryReason: z.string(),
	recoveredFrom: WorkLifecycleStateSchema,
	workLifecycleState: WorkLifecycleStateSchema
});
export type PwuUnblockedPayload = z.infer<typeof PwuUnblockedPayloadSchema>;
export const PwuBaselinedPayloadSchema = z.strictObject({
	pwuId: z.string(),
	baselineId: z.string(),
	newState: z.string()
});
export type PwuBaselinedPayload = z.infer<typeof PwuBaselinedPayloadSchema>;
export const PwuBlockedPayloadSchema = z.strictObject({
	blockReason: z.string(),
	missingObjectIds: z.array(z.string()).optional(),
	blockedFrom: WorkLifecycleStateSchema.optional(),
	workLifecycleState: WorkLifecycleStateSchema
});
export type PwuBlockedPayload = z.infer<typeof PwuBlockedPayloadSchema>;
export const PwuChallengedPayloadSchema = z.strictObject({
	challengeReason: z.string(),
	observationIds: z.array(z.string()).optional(),
	workLifecycleState: WorkLifecycleStateSchema
});
export type PwuChallengedPayload = z.infer<typeof PwuChallengedPayloadSchema>;
export const PwuConditionallySatisfiedPayloadSchema = z.strictObject({
	conditionStatement: z.string(),
	assuranceAssessmentId: z.string(),
	assuranceState: AssuranceStateSchema,
	workLifecycleState: WorkLifecycleStateSchema
});
export type PwuConditionallySatisfiedPayload = z.infer<
	typeof PwuConditionallySatisfiedPayloadSchema
>;
export const PwuInvalidatedPayloadSchema = z.strictObject({
	invalidationReason: z.string(),
	triggeringObjectId: z.string(),
	workLifecycleState: WorkLifecycleStateSchema
});
export type PwuInvalidatedPayload = z.infer<typeof PwuInvalidatedPayloadSchema>;
export const PwuMarkedReadyPayloadSchema = z.strictObject({
	shapeReadinessAttestationId: z.string().optional(),
	workLifecycleState: WorkLifecycleStateSchema,
	shapeIntegrityState: ShapeIntegrityStateSchema.optional()
});
export type PwuMarkedReadyPayload = z.infer<typeof PwuMarkedReadyPayloadSchema>;
export const PwuProposedPayloadSchema = z.strictObject({
	pwuId: z.string(),
	pwuTypeId: z.string().optional(),
	isLocalExtension: z.boolean(),
	pwuKind: z.string(),
	title: z.string(),
	intentId: z.string(),
	parentWorkUnitId: z.string().optional(),
	workLifecycleState: WorkLifecycleStateSchema,
	executionState: ExecutionStateSchema,
	assuranceState: AssuranceStateSchema,
	shapeIntegrityState: ShapeIntegrityStateSchema
});
export type PwuProposedPayload = z.infer<typeof PwuProposedPayloadSchema>;
export const PwuRejectedPayloadSchema = z.strictObject({
	blockingObservationIds: z.array(z.string()),
	assuranceState: AssuranceStateSchema,
	workLifecycleState: WorkLifecycleStateSchema
});
export type PwuRejectedPayload = z.infer<typeof PwuRejectedPayloadSchema>;
export const PwuReshapingStartedPayloadSchema = z.strictObject({
	reason: z.string(),
	triggeringObjectId: z.string().optional(),
	workLifecycleState: WorkLifecycleStateSchema,
	shapeIntegrityState: ShapeIntegrityStateSchema
});
export type PwuReshapingStartedPayload = z.infer<typeof PwuReshapingStartedPayloadSchema>;
export const PwuSatisfiedPayloadSchema = z.strictObject({
	assuranceAssessmentId: z.string(),
	assuranceState: AssuranceStateSchema,
	workLifecycleState: WorkLifecycleStateSchema
});
export type PwuSatisfiedPayload = z.infer<typeof PwuSatisfiedPayloadSchema>;
export const PwuShapingStartedPayloadSchema = z.strictObject({
	workLifecycleState: WorkLifecycleStateSchema
});
export type PwuShapingStartedPayload = z.infer<typeof PwuShapingStartedPayloadSchema>;
export const PwuStateChangedPayloadSchema = z.strictObject({
	previousState: WorkLifecycleStateSchema,
	newState: WorkLifecycleStateSchema,
	executionState: ExecutionStateSchema,
	assuranceState: AssuranceStateSchema,
	shapeIntegrityState: ShapeIntegrityStateSchema,
	reasonCode: z.string(),
	supportingObjectIds: z.array(z.string())
});
export type PwuStateChangedPayload = z.infer<typeof PwuStateChangedPayloadSchema>;
export const PwuSupersededPayloadSchema = z.strictObject({
	supersedingWorkUnitId: z.string(),
	supersessionDecisionId: z.string().optional(),
	workLifecycleState: WorkLifecycleStateSchema
});
export type PwuSupersededPayload = z.infer<typeof PwuSupersededPayloadSchema>;
export const RecompositionCompletedPayloadSchema = z.strictObject({
	parentCompletionClaimId: z.string(),
	status: RecompositionContractStatusSchema,
	workLifecycleState: WorkLifecycleStateSchema.optional()
});
export type RecompositionCompletedPayload = z.infer<typeof RecompositionCompletedPayloadSchema>;
export const RecompositionAcceptedPayloadSchema = z.strictObject({
	acceptanceDecisionId: z.string(),
	parentAssessmentId: z.string(),
	status: RecompositionContractStatusSchema
});
export type RecompositionAcceptedPayload = z.infer<typeof RecompositionAcceptedPayloadSchema>;
export const RecompositionConflictDetectedPayloadSchema = z.strictObject({
	conflictingChildWorkUnitIds: z.array(z.string()),
	conflictDescription: z.string(),
	status: RecompositionContractStatusSchema
});
export type RecompositionConflictDetectedPayload = z.infer<
	typeof RecompositionConflictDetectedPayloadSchema
>;
export const RecompositionFailedPayloadSchema = z.strictObject({
	reason: z.string(),
	unsatisfiedChildWorkUnitIds: z.array(z.string()).optional(),
	status: RecompositionContractStatusSchema
});
export type RecompositionFailedPayload = z.infer<typeof RecompositionFailedPayloadSchema>;
export const RecompositionStartedPayloadSchema = z.strictObject({
	parentWorkUnitId: z.string(),
	requiredChildWorkUnitIds: z.array(z.string()),
	status: RecompositionContractStatusSchema,
	workLifecycleState: WorkLifecycleStateSchema.optional()
});
export type RecompositionStartedPayload = z.infer<typeof RecompositionStartedPayloadSchema>;
export const RecompositionProposedPayloadSchema = z.strictObject({
	recompositionContractId: z.string(),
	parentWorkUnitId: z.string(),
	requiredChildWorkUnitIds: z.array(z.string()),
	parentCompletionClaimId: z.string(),
	status: RecompositionContractStatusSchema
});
export type RecompositionProposedPayload = z.infer<typeof RecompositionProposedPayloadSchema>;
export const RuntimeBindingAuthorizedPayloadSchema = z.strictObject({
	grantedCapabilities: z.array(CapabilityGrantSchema),
	authorizationStatus: AuthorizationStatusSchema
});
export type RuntimeBindingAuthorizedPayload = z.infer<typeof RuntimeBindingAuthorizedPayloadSchema>;
export const RuntimeBindingDeniedPayloadSchema = z.strictObject({
	denialReason: z.string().optional(),
	authorizationStatus: AuthorizationStatusSchema
});
export type RuntimeBindingDeniedPayload = z.infer<typeof RuntimeBindingDeniedPayloadSchema>;
export const RuntimeBindingRequestedPayloadSchema = z.strictObject({
	executionStepId: z.string(),
	roleId: z.string(),
	modelSelectionPolicy: ModelSelectionPolicySchema.optional(),
	requestedCapabilities: z.array(CapabilityRequestSchema),
	sandboxPolicy: SandboxPolicySchema.optional(),
	authorizationStatus: AuthorizationStatusSchema,
	contextAssemblyPolicyId: z.string().optional()
});
export type RuntimeBindingRequestedPayload = z.infer<typeof RuntimeBindingRequestedPayloadSchema>;
export const RuntimeCapabilityRevokedPayloadSchema = z.strictObject({
	revocationReason: z.string(),
	revokedCapabilities: z.array(CapabilityGrantSchema).optional(),
	authorizationStatus: AuthorizationStatusSchema
});
export type RuntimeCapabilityRevokedPayload = z.infer<typeof RuntimeCapabilityRevokedPayloadSchema>;
export const TacticalChangeAppliedPayloadSchema = z.strictObject({
	executionPlanId: z.string(),
	stepId: z.string().optional(),
	changeType: z.string(),
	authorizingPolicyId: z.string()
});
export type TacticalChangeAppliedPayload = z.infer<typeof TacticalChangeAppliedPayloadSchema>;
export const TacticalChangeRequestedPayloadSchema = z.strictObject({
	executionPlanId: z.string(),
	stepId: z.string().optional(),
	changeType: z.string(),
	rationale: z.string()
});
export type TacticalChangeRequestedPayload = z.infer<typeof TacticalChangeRequestedPayloadSchema>;
export const WaiverDeniedPayloadSchema = z.strictObject({
	rationale: z.string()
});
export type WaiverDeniedPayload = z.infer<typeof WaiverDeniedPayloadSchema>;
export const WaiverExpiredPayloadSchema = z.strictObject({
	waiverDecisionId: z.string()
});
export type WaiverExpiredPayload = z.infer<typeof WaiverExpiredPayloadSchema>;
export const WaiverGrantedPayloadSchema = z.strictObject({
	waiverDecisionId: z.string(),
	effectiveAt: z.string(),
	duration: z.string(),
	status: DecisionStatusSchema
});
export type WaiverGrantedPayload = z.infer<typeof WaiverGrantedPayloadSchema>;
export const WaiverRequestedPayloadSchema = z.strictObject({
	subjectObjectIds: z.array(z.string()),
	scope: z.string(),
	rationale: z.string(),
	duration: z.string(),
	affectedObjectIds: z.array(z.string()),
	decisionType: DecisionTypeSchema,
	status: DecisionStatusSchema,
	waivedPolicyId: z.string(),
	waivedCriterionId: z.string(),
	waivedFindingIds: z.array(z.string()),
	compensatingControls: z.array(z.string()),
	reviewConditions: z.array(z.string()),
	expiresAt: z.string().optional()
});
export type WaiverRequestedPayload = z.infer<typeof WaiverRequestedPayloadSchema>;
export const IntentProvisionedPayloadSchema = z.strictObject({
	ambiguityIds: z.array(z.string())
});
export type IntentProvisionedPayload = z.infer<typeof IntentProvisionedPayloadSchema>;
export const PwaCreatedPayloadSchema = z.strictObject({
	pwaId: z.string(),
	name: z.string(),
	version: z.string()
});
export type PwaCreatedPayload = z.infer<typeof PwaCreatedPayloadSchema>;
export const PwuTypeDefinedPayloadSchema = z.strictObject({
	pwuTypeId: z.string(),
	pwaId: z.string(),
	pwuKind: z.string()
});
export type PwuTypeDefinedPayload = z.infer<typeof PwuTypeDefinedPayloadSchema>;
export const PwaSubmittedForReviewPayloadSchema = z.strictObject({});
export type PwaSubmittedForReviewPayload = z.infer<typeof PwaSubmittedForReviewPayloadSchema>;
export const PwaValidatedPayloadSchema = z.strictObject({});
export type PwaValidatedPayload = z.infer<typeof PwaValidatedPayloadSchema>;
export const PwaPublishedPayloadSchema = z.strictObject({});
export type PwaPublishedPayload = z.infer<typeof PwaPublishedPayloadSchema>;
export const PwaDeprecatedPayloadSchema = z.strictObject({});
export type PwaDeprecatedPayload = z.infer<typeof PwaDeprecatedPayloadSchema>;
export const PwaRetiredPayloadSchema = z.strictObject({});
export type PwaRetiredPayload = z.infer<typeof PwaRetiredPayloadSchema>;
export const UndertakingCreatedPayloadSchema = z.strictObject({
	undertakingId: z.string(),
	pwaId: z.string(),
	pwaVersion: z.string()
});
export type UndertakingCreatedPayload = z.infer<typeof UndertakingCreatedPayloadSchema>;
export const PwaEditedPayloadSchema = z.strictObject({
	pwaId: z.string(),
	name: z.string().optional(),
	description: z.string().optional(),
	domain: z.string().optional(),
	version: z.string().optional()
});
export type PwaEditedPayload = z.infer<typeof PwaEditedPayloadSchema>;
export const PwaDeletedPayloadSchema = z.strictObject({
	pwaId: z.string()
});
export type PwaDeletedPayload = z.infer<typeof PwaDeletedPayloadSchema>;
export const PwuTypeRedefinedPayloadSchema = z.strictObject({
	pwuTypeId: z.string(),
	name: z.string().optional(),
	purpose: z.string().optional(),
	pwuKind: z.string().optional(),
	isRoot: z.boolean().optional(),
	completionRule: z.string().optional(),
	permittedChildTypeIds: z.array(z.string()).optional(),
	requiredAssurancePolicyIds: z.array(z.string()).optional()
});
export type PwuTypeRedefinedPayload = z.infer<typeof PwuTypeRedefinedPayloadSchema>;
export const PwuTypeRemovedPayloadSchema = z.strictObject({
	pwuTypeId: z.string()
});
export type PwuTypeRemovedPayload = z.infer<typeof PwuTypeRemovedPayloadSchema>;
export const ConversationEntriesAppendedPayloadSchema = z.strictObject({
	conversationId: z.string(),
	pwaId: z.string(),
	entries: z.array(ConversationEntrySchema)
});
export type ConversationEntriesAppendedPayload = z.infer<
	typeof ConversationEntriesAppendedPayloadSchema
>;
export const AssurancePolicyCreatedPayloadSchema = z.strictObject({
	policyId: z.string(),
	version: z.string(),
	name: z.string(),
	purpose: z.string(),
	rationale: z.string(),
	applicableObjectTypes: z.array(ProfessionalWorkObjectTypeSchema),
	applicability: ApplicabilityRuleSchema.optional(),
	evaluatedClaimTypes: z.array(ClaimTypeSchema),
	criteria: z.array(AssessmentCriterionSchema),
	evaluatorRole: z.string(),
	independenceRequirement: z.string(),
	findingDefinitions: z.array(FindingDefinitionSchema),
	waiverRules: z.array(WaiverRuleSchema).optional(),
	requiredEvidence: z.array(EvidenceRequirementSchema).optional(),
	optionalEvidence: z.array(EvidenceRequirementSchema).optional(),
	dispositionRules: z.array(DispositionRuleSchema).optional(),
	escalationRules: z.array(EscalationRuleSchema).optional(),
	remediationRules: z.array(RemediationRuleSchema).optional(),
	permittedControlActions: z.array(ControlActionSchema)
});
export type AssurancePolicyCreatedPayload = z.infer<typeof AssurancePolicyCreatedPayloadSchema>;
export const AssurancePolicyEditedPayloadSchema = z.strictObject({
	policyId: z.string(),
	name: z.string().optional(),
	purpose: z.string().optional(),
	rationale: z.string().optional(),
	applicableObjectTypes: z.array(ProfessionalWorkObjectTypeSchema).optional(),
	evaluatedClaimTypes: z.array(ClaimTypeSchema).optional(),
	criteria: z.array(AssessmentCriterionSchema).optional(),
	evaluatorRole: z.string().optional(),
	independenceRequirement: z.string().optional(),
	findingDefinitions: z.array(FindingDefinitionSchema).optional(),
	waiverRules: z.array(WaiverRuleSchema).optional(),
	requiredEvidence: z.array(EvidenceRequirementSchema).optional(),
	optionalEvidence: z.array(EvidenceRequirementSchema).optional(),
	dispositionRules: z.array(DispositionRuleSchema).optional(),
	escalationRules: z.array(EscalationRuleSchema).optional(),
	remediationRules: z.array(RemediationRuleSchema).optional(),
	permittedControlActions: z.array(ControlActionSchema).optional(),
	applicability: ApplicabilityRuleSchema.optional()
});
export type AssurancePolicyEditedPayload = z.infer<typeof AssurancePolicyEditedPayloadSchema>;
export const AssurancePolicySupersededPayloadSchema = z.strictObject({
	policyId: z.string(),
	supersededByPolicyId: z.string().optional()
});
export type AssurancePolicySupersededPayload = z.infer<
	typeof AssurancePolicySupersededPayloadSchema
>;
export const AssurancePolicySuspendedPayloadSchema = z.strictObject({
	policyId: z.string()
});
export type AssurancePolicySuspendedPayload = z.infer<typeof AssurancePolicySuspendedPayloadSchema>;
export const AssurancePolicyActivatedPayloadSchema = z.strictObject({
	policyId: z.string()
});
export type AssurancePolicyActivatedPayload = z.infer<typeof AssurancePolicyActivatedPayloadSchema>;
export const AssuranceIndependenceViolatedPayloadSchema = z.strictObject({
	assessmentId: z.string(),
	assurancePolicyId: z.string(),
	policyVersion: z.string(),
	subjectObjectIds: z.array(z.string()),
	subjectSemanticVersions: z.record(z.string(), z.number().int()),
	independenceRequirement: IndependenceRequirementSchema,
	reason: z.string()
});
export type AssuranceIndependenceViolatedPayload = z.infer<
	typeof AssuranceIndependenceViolatedPayloadSchema
>;
export const HarnessProposedPayloadSchema = z.strictObject({
	harnessId: z.string(),
	objective: z.string(),
	scopeStatement: z.string(),
	authority: AuthorityReferenceSchema,
	coordinatedPwuIds: z.array(z.string()),
	childHarnessIds: z.array(z.string()),
	status: HarnessStatusSchema
});
export type HarnessProposedPayload = z.infer<typeof HarnessProposedPayloadSchema>;
export const AssuranceEvidenceRequiredPayloadSchema = z.strictObject({
	assessmentId: z.string(),
	assurancePolicyId: z.string(),
	requiredEvidenceIds: z.array(z.string())
});
export type AssuranceEvidenceRequiredPayload = z.infer<
	typeof AssuranceEvidenceRequiredPayloadSchema
>;
export const AssuranceEvaluatorSelectedPayloadSchema = z.strictObject({
	assessmentId: z.string(),
	evaluator: ActorReferenceSchema,
	independenceRequirement: z.string().optional()
});
export type AssuranceEvaluatorSelectedPayload = z.infer<
	typeof AssuranceEvaluatorSelectedPayloadSchema
>;
export const AssuranceAssessmentCancelledPayloadSchema = z.strictObject({
	assessmentId: z.string(),
	assurancePolicyId: z.string(),
	cancelledFromState: z.string(),
	reason: z.string()
});
export type AssuranceAssessmentCancelledPayload = z.infer<
	typeof AssuranceAssessmentCancelledPayloadSchema
>;
export const ValidatorRegisteredPayloadSchema = z.strictObject({
	validatorId: z.string(),
	supportedPolicies: z.array(z.string()),
	roleId: z.string(),
	implementationType: z.string(),
	status: ValidatorRegistryStatusSchema
});
export type ValidatorRegisteredPayload = z.infer<typeof ValidatorRegisteredPayloadSchema>;
export const ValidatorDegradedPayloadSchema = z.strictObject({
	validatorId: z.string(),
	reason: z.string(),
	status: ValidatorRegistryStatusSchema
});
export type ValidatorDegradedPayload = z.infer<typeof ValidatorDegradedPayloadSchema>;
export const ValidatorRestoredPayloadSchema = z.strictObject({
	validatorId: z.string(),
	reason: z.string(),
	status: ValidatorRegistryStatusSchema
});
export type ValidatorRestoredPayload = z.infer<typeof ValidatorRestoredPayloadSchema>;
export const ValidatorDisabledPayloadSchema = z.strictObject({
	validatorId: z.string(),
	reason: z.string(),
	status: ValidatorRegistryStatusSchema
});
export type ValidatorDisabledPayload = z.infer<typeof ValidatorDisabledPayloadSchema>;
export const ValidatorEnabledPayloadSchema = z.strictObject({
	validatorId: z.string(),
	reason: z.string(),
	status: ValidatorRegistryStatusSchema
});
export type ValidatorEnabledPayload = z.infer<typeof ValidatorEnabledPayloadSchema>;
export const ScopeDeferredPayloadSchema = z.strictObject({
	deferralId: z.string(),
	statement: z.string(),
	subjectObjectIds: z.array(z.string()),
	carrierObjectIds: z.array(z.string()),
	revisitCondition: z.string(),
	rationale: z.string(),
	authority: AuthorityReferenceSchema
});
export type ScopeDeferredPayload = z.infer<typeof ScopeDeferredPayloadSchema>;
export const ActorDefinedPayloadSchema = z.strictObject({
	actorId: z.string(),
	name: z.string(),
	actorType: ActorTypeSchema
});
export type ActorDefinedPayload = z.infer<typeof ActorDefinedPayloadSchema>;
export const CapabilityDefinedPayloadSchema = z.strictObject({
	capabilityId: z.string(),
	statement: z.string(),
	refinedByRequirementIds: z.array(z.string())
});
export type CapabilityDefinedPayload = z.infer<typeof CapabilityDefinedPayloadSchema>;
export const UserJourneyDefinedPayloadSchema = z.strictObject({
	journeyId: z.string(),
	journeyIdentity: z.string(),
	originatingOutcome: z.string(),
	primaryActorId: z.string(),
	supportingActorIds: z.array(z.string()),
	trigger: z.string(),
	preconditions: z.array(z.string()),
	steps: z.array(z.string()),
	decisions: z.array(z.string()),
	alternatePaths: z.array(z.string()),
	exceptionalPaths: z.array(z.string()),
	completionCondition: z.string(),
	failureCondition: z.string(),
	affectedEntityIds: z.array(z.string()),
	requiredCapabilityIds: z.array(z.string()),
	evidenceOfSuccess: z.string()
});
export type UserJourneyDefinedPayload = z.infer<typeof UserJourneyDefinedPayloadSchema>;
export const ScenarioDefinedPayloadSchema = z.strictObject({
	scenarioId: z.string(),
	statement: z.string(),
	journeyId: z.string(),
	scenarioClass: ScenarioClassSchema
});
export type ScenarioDefinedPayload = z.infer<typeof ScenarioDefinedPayloadSchema>;
export const RequirementDefinedPayloadSchema = z.strictObject({
	requirementId: z.string(),
	statement: z.string(),
	rationale: z.string(),
	authority: AuthorityReferenceSchema,
	sourceObjectIds: z.array(z.string()),
	priority: z.string(),
	applicability: z.string(),
	verificationMethod: z.string(),
	affectedArtifactIds: z.array(z.string()),
	dependencyIds: z.array(z.string()),
	conflictStatus: z.string(),
	lifecycle: z.string(),
	requirementType: RequirementTypeSchema
});
export type RequirementDefinedPayload = z.infer<typeof RequirementDefinedPayloadSchema>;
export const ModelExchangeRecordedPayloadSchema = z.strictObject({
	exchangeId: z.string(),
	exchangeRole: z.enum(['INITIAL', 'RETRY', 'REFORMAT', 'REPAIR']),
	predecessorExchangeId: z.string().optional(),
	attemptOrdinal: z.number().int(),
	runToken: z.string(),
	plane: z.enum(['WORK', 'ASSURANCE', 'GOVERNANCE', 'BASELINE', 'EXECUTION', 'AUTHORING']),
	invokerId: z.string(),
	assurancePolicyId: z.string().optional(),
	subjectObjectId: z.string(),
	subjectObjectType: ProfessionalWorkObjectTypeSchema,
	subjectSemanticVersion: z.number().int(),
	resolvedProvider: ExchangeIdentityFactSchema,
	resolvedModel: ExchangeIdentityFactSchema,
	resolvedModelVersion: ExchangeIdentityFactSchema,
	materializedInputRef: ExchangeContentRefSchema,
	rawOutputBeforeCoercionRef: ExchangeContentRefSchema,
	answerSpanRef: ExchangeContentRefSchema,
	volunteeredReasoningRef: ExchangeContentRefSchema,
	inputRedactionManifestRef: ExchangeContentRefSchema,
	redactionState: z.enum(['NONE_APPLIED', 'APPLIED', 'NOT_IMPLEMENTED', 'UNKNOWN']),
	inputTruncation: z.enum(['NONE_DECLARED', 'DECLARED', 'DETECTED', 'UNKNOWN']),
	outputTruncation: z.enum(['NONE_DECLARED', 'DECLARED', 'DETECTED', 'UNKNOWN']),
	omittedRegions: z.array(OmittedRegionSchema),
	disposition: z.enum(['ACCEPTED', 'REJECTED', 'QUARANTINED', 'REPAIR_REQUESTED', 'NO_RESPONSE']),
	parseOutcome: ExchangeParseOutcomeSchema,
	promptTemplateFingerprint: z.string().optional(),
	requestedAt: z.string(),
	respondedAt: z.string(),
	workProductDerivation: WorkProductDerivationSchema,
	observedToolCalls: ObservedToolCallReportSchema
});
export type ModelExchangeRecordedPayload = z.infer<typeof ModelExchangeRecordedPayloadSchema>;
export const ContextAssemblyPolicyCreatedPayloadSchema = z.strictObject({
	policyId: z.string(),
	permittedSources: z.array(ContextSourceRuleSchema)
});
export type ContextAssemblyPolicyCreatedPayload = z.infer<
	typeof ContextAssemblyPolicyCreatedPayloadSchema
>;
export const BaselineAcceptanceCandidateConfirmedPayloadSchema = z.strictObject({
	undertakingId: z.string(),
	undertakingSemanticVersion: z.number().int(),
	pwuId: z.string(),
	pwuSemanticVersion: z.number().int(),
	baselineId: z.string(),
	baselineSemanticVersion: z.number().int(),
	deliveryArtifactId: z.string(),
	deliveryArtifactSemanticVersion: z.number().int(),
	deliveryContentHash: z.string()
});
export type BaselineAcceptanceCandidateConfirmedPayload = z.infer<
	typeof BaselineAcceptanceCandidateConfirmedPayloadSchema
>;

export const FIRST_SLICE_COMMANDS = [
	'CaptureIntent',
	'FormalizeIntent',
	'ApproveIntent',
	'ProposePwu',
	'MarkPwuReady',
	'ProposeExecutionPlan',
	'ActivateExecutionPlan',
	'CompleteExecutionStep',
	'ProposeEvidence',
	'AdmitEvidence',
	'RequestAssuranceAssessment',
	'CompleteAssuranceAssessment',
	'ApproveDecision',
	'PromoteBaseline'
] as const;

/** Registry: commandType -> payload schema + target aggregate + emitted event(s) + first-slice flag.
 *  `alsoEmitsEvents` is present only where ONE dispatch commits several governed facts (kit's alsoEvents);
 *  a reader taking `emitsEvent` as the whole story would be wrong about those commands. See REG-F-027. */
export const COMMANDS = {
	CaptureIntent: {
		payload: CaptureIntentPayloadSchema,
		targetAggregateType: 'INTENT',
		emitsEvent: 'IntentCaptured',
		firstSlice: true
	},
	FormalizeIntent: {
		payload: FormalizeIntentPayloadSchema,
		targetAggregateType: 'INTENT',
		emitsEvent: 'IntentFormalized',
		firstSlice: true
	},
	ApproveIntent: {
		payload: ApproveIntentPayloadSchema,
		targetAggregateType: 'INTENT',
		emitsEvent: 'IntentApproved',
		firstSlice: true
	},
	ProposePwu: {
		payload: ProposePwuPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuProposed',
		firstSlice: true
	},
	MarkPwuReady: {
		payload: MarkPwuReadyPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuMarkedReady',
		firstSlice: true
	},
	ProposeExecutionPlan: {
		payload: ProposeExecutionPlanPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionPlanProposed',
		firstSlice: true
	},
	ActivateExecutionPlan: {
		payload: ActivateExecutionPlanPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionPlanActivated',
		firstSlice: true
	},
	RecordArtifact: {
		payload: RecordArtifactPayloadSchema,
		targetAggregateType: 'ARTIFACT',
		emitsEvent: 'ArtifactRecorded',
		firstSlice: false
	},
	CompleteExecutionStep: {
		payload: CompleteExecutionStepPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionStepSucceeded',
		firstSlice: true
	},
	ProposeEvidence: {
		payload: ProposeEvidencePayloadSchema,
		targetAggregateType: 'EVIDENCE',
		emitsEvent: 'EvidenceProposed',
		firstSlice: true
	},
	AdmitEvidence: {
		payload: AdmitEvidencePayloadSchema,
		targetAggregateType: 'EVIDENCE',
		emitsEvent: 'EvidenceAdmitted',
		firstSlice: true
	},
	RequestAssuranceAssessment: {
		payload: RequestAssuranceAssessmentPayloadSchema,
		targetAggregateType: 'ASSURANCE_ASSESSMENT',
		emitsEvent: 'AssuranceAssessmentRequested',
		alsoEmitsEvents: ['AssuranceEvidenceRequired'],
		firstSlice: true
	},
	RecordCriterionResult: {
		payload: RecordCriterionResultPayloadSchema,
		targetAggregateType: 'ASSURANCE_ASSESSMENT',
		emitsEvent: 'AssuranceCriterionEvaluated',
		firstSlice: false
	},
	SubmitEvidenceForAssessment: {
		payload: SubmitEvidenceForAssessmentPayloadSchema,
		targetAggregateType: 'ASSURANCE_ASSESSMENT',
		emitsEvent: 'AssuranceEvidenceReceived',
		firstSlice: false
	},
	CompleteAssuranceAssessment: {
		payload: CompleteAssuranceAssessmentPayloadSchema,
		targetAggregateType: 'ASSURANCE_ASSESSMENT',
		emitsEvent: 'AssuranceAssessmentCompleted',
		firstSlice: true
	},
	ApproveDecision: {
		payload: ApproveDecisionPayloadSchema,
		targetAggregateType: 'DECISION',
		emitsEvent: 'DecisionEffective',
		firstSlice: true
	},
	PromoteBaseline: {
		payload: PromoteBaselinePayloadSchema,
		targetAggregateType: 'BASELINE',
		emitsEvent: 'BaselinePromoted',
		firstSlice: true
	},
	BeginPwuShaping: {
		payload: BeginPwuShapingPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuShapingStarted',
		firstSlice: false
	},
	ChangePwuState: {
		payload: ChangePwuStatePayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuStateChanged',
		firstSlice: false
	},
	ApproveExecutionPlan: {
		payload: ApproveExecutionPlanPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionPlanApproved',
		firstSlice: false
	},
	StartExecutionStep: {
		payload: StartExecutionStepPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionStepStarted',
		firstSlice: false
	},
	FailExecutionStep: {
		payload: FailExecutionStepPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionStepFailed',
		firstSlice: false
	},
	SkipExecutionStep: {
		payload: SkipExecutionStepPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionStepSkipped',
		firstSlice: false
	},
	CancelExecutionStep: {
		payload: CancelExecutionStepPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionStepCancelled',
		firstSlice: false
	},
	PruneExecutionStep: {
		payload: PruneExecutionStepPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionStepPruned',
		firstSlice: false
	},
	EnterExecutionStepWait: {
		payload: EnterExecutionStepWaitPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionStepWaiting',
		firstSlice: false
	},
	ResolveExecutionStepWait: {
		payload: ResolveExecutionStepWaitPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionStepWaitResolved',
		firstSlice: false
	},
	DetectAssumption: {
		payload: DetectAssumptionPayloadSchema,
		targetAggregateType: 'ASSUMPTION',
		emitsEvent: 'AssumptionDetected',
		firstSlice: false
	},
	ExpireAssumption: {
		payload: ExpireAssumptionPayloadSchema,
		targetAggregateType: 'ASSUMPTION',
		emitsEvent: 'AssumptionExpired',
		firstSlice: false
	},
	FalsifyAssumption: {
		payload: FalsifyAssumptionPayloadSchema,
		targetAggregateType: 'ASSUMPTION',
		emitsEvent: 'AssumptionFalsified',
		firstSlice: false
	},
	DiscloseAssumption: {
		payload: DiscloseAssumptionPayloadSchema,
		targetAggregateType: 'ASSUMPTION',
		emitsEvent: 'AssumptionDisclosed',
		firstSlice: false
	},
	AssertClaim: {
		payload: AssertClaimPayloadSchema,
		targetAggregateType: 'CLAIM',
		emitsEvent: 'ClaimAsserted',
		firstSlice: false
	},
	RecordClaimAssessment: {
		payload: RecordClaimAssessmentPayloadSchema,
		targetAggregateType: 'CLAIM',
		emitsEvent: 'ClaimSupported',
		alsoEmitsEvents: ['ClaimUnderAssessment', 'ClaimContested', 'ClaimRejected'],
		firstSlice: false
	},
	AssertObligation: {
		payload: AssertObligationPayloadSchema,
		targetAggregateType: 'OBLIGATION',
		emitsEvent: 'ObligationAsserted',
		firstSlice: false
	},
	AssertConstraint: {
		payload: AssertConstraintPayloadSchema,
		targetAggregateType: 'CONSTRAINT',
		emitsEvent: 'ConstraintAsserted',
		firstSlice: false
	},
	RecordAssuranceObservation: {
		payload: RecordAssuranceObservationPayloadSchema,
		targetAggregateType: 'ASSURANCE_OBSERVATION',
		emitsEvent: 'AssuranceObservationRecorded',
		firstSlice: false
	},
	ProposeDecision: {
		payload: ProposeDecisionPayloadSchema,
		targetAggregateType: 'DECISION',
		emitsEvent: 'DecisionProposed',
		firstSlice: false
	},
	CreateBaseline: {
		payload: CreateBaselinePayloadSchema,
		targetAggregateType: 'BASELINE',
		emitsEvent: 'BaselineCreated',
		firstSlice: false
	},
	ReviseIntent: {
		payload: ReviseIntentPayloadSchema,
		targetAggregateType: 'INTENT',
		emitsEvent: 'IntentRevised',
		firstSlice: false
	},
	SupersedeIntent: {
		payload: SupersedeIntentPayloadSchema,
		targetAggregateType: 'INTENT',
		emitsEvent: 'IntentSuperseded',
		firstSlice: false
	},
	ChallengePwu: {
		payload: ChallengePwuPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuChallenged',
		firstSlice: false
	},
	AbandonPwu: {
		payload: AbandonPwuPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuAbandoned',
		firstSlice: false
	},
	BlockPwu: {
		payload: BlockPwuPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuBlocked',
		firstSlice: false
	},
	EscalatePwu: {
		payload: EscalatePwuPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuEscalated',
		firstSlice: false
	},
	BeginPwuRecomposition: {
		payload: BeginPwuRecompositionPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuRecompositionBegun',
		firstSlice: false
	},
	CompletePwuRecomposition: {
		payload: CompletePwuRecompositionPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuRecomposed',
		firstSlice: false
	},
	UnblockPwu: {
		payload: UnblockPwuPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuUnblocked',
		firstSlice: false
	},
	BaselinePwu: {
		payload: BaselinePwuPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuBaselined',
		firstSlice: false
	},
	RejectPwu: {
		payload: RejectPwuPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuRejected',
		firstSlice: false
	},
	ReshapePwu: {
		payload: ReshapePwuPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuReshapingStarted',
		firstSlice: false
	},
	InvalidatePwu: {
		payload: InvalidatePwuPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuInvalidated',
		firstSlice: false
	},
	SupersedePwu: {
		payload: SupersedePwuPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'PwuSuperseded',
		firstSlice: false
	},
	ProposeDecomposition: {
		payload: ProposeDecompositionPayloadSchema,
		targetAggregateType: 'DECOMPOSITION_CONTRACT',
		emitsEvent: 'DecompositionProposed',
		firstSlice: false
	},
	ValidateDecomposition: {
		payload: ValidateDecompositionPayloadSchema,
		targetAggregateType: 'DECOMPOSITION_CONTRACT',
		emitsEvent: 'DecompositionValidated',
		firstSlice: false
	},
	ReviseDecomposition: {
		payload: ReviseDecompositionPayloadSchema,
		targetAggregateType: 'DECOMPOSITION_CONTRACT',
		emitsEvent: 'DecompositionRevised',
		firstSlice: false
	},
	ProposeRecomposition: {
		payload: ProposeRecompositionPayloadSchema,
		targetAggregateType: 'RECOMPOSITION_CONTRACT',
		emitsEvent: 'RecompositionProposed',
		firstSlice: false
	},
	BeginRecomposition: {
		payload: BeginRecompositionPayloadSchema,
		targetAggregateType: 'RECOMPOSITION_CONTRACT',
		emitsEvent: 'RecompositionStarted',
		firstSlice: false
	},
	CompleteRecomposition: {
		payload: CompleteRecompositionPayloadSchema,
		targetAggregateType: 'RECOMPOSITION_CONTRACT',
		emitsEvent: 'RecompositionCompleted',
		firstSlice: false
	},
	AcceptRecomposition: {
		payload: AcceptRecompositionPayloadSchema,
		targetAggregateType: 'RECOMPOSITION_CONTRACT',
		emitsEvent: 'RecompositionAccepted',
		firstSlice: false
	},
	InvalidateEvidence: {
		payload: InvalidateEvidencePayloadSchema,
		targetAggregateType: 'EVIDENCE',
		emitsEvent: 'EvidenceInvalidated',
		firstSlice: false
	},
	RequestWaiver: {
		payload: RequestWaiverPayloadSchema,
		targetAggregateType: 'DECISION',
		emitsEvent: 'WaiverRequested',
		firstSlice: false
	},
	GrantWaiver: {
		payload: GrantWaiverPayloadSchema,
		targetAggregateType: 'DECISION',
		emitsEvent: 'WaiverGranted',
		firstSlice: false
	},
	DenyWaiver: {
		payload: DenyWaiverPayloadSchema,
		targetAggregateType: 'DECISION',
		emitsEvent: 'WaiverDenied',
		firstSlice: false
	},
	RetryExecutionStep: {
		payload: RetryExecutionStepPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionStepRetried',
		firstSlice: false
	},
	ApplyTacticalChange: {
		payload: ApplyTacticalChangePayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'TacticalChangeApplied',
		firstSlice: false
	},
	CancelExecutionPlan: {
		payload: CancelExecutionPlanPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionTerminated',
		firstSlice: false
	},
	CompleteExecutionPlan: {
		payload: CompleteExecutionPlanPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionPlanCompleted',
		firstSlice: false
	},
	FailExecutionPlan: {
		payload: FailExecutionPlanPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionPlanFailed',
		firstSlice: false
	},
	SupersedeExecutionPlan: {
		payload: SupersedeExecutionPlanPayloadSchema,
		targetAggregateType: 'EXECUTION_PLAN',
		emitsEvent: 'ExecutionPlanSuperseded',
		firstSlice: false
	},
	RevokeDecision: {
		payload: RevokeDecisionPayloadSchema,
		targetAggregateType: 'DECISION',
		emitsEvent: 'DecisionRevoked',
		firstSlice: false
	},
	SupersedeBaseline: {
		payload: SupersedeBaselinePayloadSchema,
		targetAggregateType: 'BASELINE',
		emitsEvent: 'BaselineSuperseded',
		firstSlice: false
	},
	BeginIntentDiscovery: {
		payload: BeginIntentDiscoveryPayloadSchema,
		targetAggregateType: 'INTENT',
		emitsEvent: 'IntentDiscoveryStarted',
		firstSlice: false
	},
	ProvisionIntent: {
		payload: ProvisionIntentPayloadSchema,
		targetAggregateType: 'INTENT',
		emitsEvent: 'IntentProvisioned',
		firstSlice: false
	},
	SubmitBaselineForReview: {
		payload: SubmitBaselineForReviewPayloadSchema,
		targetAggregateType: 'BASELINE',
		emitsEvent: 'BaselineSubmittedForReview',
		firstSlice: false
	},
	ApproveBaseline: {
		payload: ApproveBaselinePayloadSchema,
		targetAggregateType: 'BASELINE',
		emitsEvent: 'BaselineApproved',
		firstSlice: false
	},
	RequestRuntimeBinding: {
		payload: RequestRuntimeBindingPayloadSchema,
		targetAggregateType: 'RUNTIME_BINDING',
		emitsEvent: 'RuntimeBindingRequested',
		firstSlice: false
	},
	AuthorizeRuntimeBinding: {
		payload: AuthorizeRuntimeBindingPayloadSchema,
		targetAggregateType: 'RUNTIME_BINDING',
		emitsEvent: 'RuntimeBindingAuthorized',
		firstSlice: false
	},
	DenyRuntimeBinding: {
		payload: DenyRuntimeBindingPayloadSchema,
		targetAggregateType: 'RUNTIME_BINDING',
		emitsEvent: 'RuntimeBindingDenied',
		firstSlice: false
	},
	RevokeRuntimeCapability: {
		payload: RevokeRuntimeCapabilityPayloadSchema,
		targetAggregateType: 'RUNTIME_BINDING',
		emitsEvent: 'RuntimeCapabilityRevoked',
		firstSlice: false
	},
	CreatePwa: {
		payload: CreatePwaPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_ARCHITECTURE',
		emitsEvent: 'PwaCreated',
		firstSlice: false
	},
	DefinePwuType: {
		payload: DefinePwuTypePayloadSchema,
		targetAggregateType: 'PWU_TYPE',
		emitsEvent: 'PwuTypeDefined',
		firstSlice: false
	},
	SubmitPwaForReview: {
		payload: SubmitPwaForReviewPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_ARCHITECTURE',
		emitsEvent: 'PwaSubmittedForReview',
		firstSlice: false
	},
	ValidatePwa: {
		payload: ValidatePwaPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_ARCHITECTURE',
		emitsEvent: 'PwaValidated',
		firstSlice: false
	},
	PublishPwa: {
		payload: PublishPwaPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_ARCHITECTURE',
		emitsEvent: 'PwaPublished',
		firstSlice: false
	},
	DeprecatePwa: {
		payload: DeprecatePwaPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_ARCHITECTURE',
		emitsEvent: 'PwaDeprecated',
		firstSlice: false
	},
	RetirePwa: {
		payload: RetirePwaPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_ARCHITECTURE',
		emitsEvent: 'PwaRetired',
		firstSlice: false
	},
	DeletePwa: {
		payload: DeletePwaPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_ARCHITECTURE',
		emitsEvent: 'PwaDeleted',
		firstSlice: false
	},
	CreateUndertaking: {
		payload: CreateUndertakingPayloadSchema,
		targetAggregateType: 'UNDERTAKING',
		emitsEvent: 'UndertakingCreated',
		firstSlice: false
	},
	EditPwa: {
		payload: EditPwaPayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_ARCHITECTURE',
		emitsEvent: 'PwaEdited',
		firstSlice: false
	},
	EditPwuType: {
		payload: EditPwuTypePayloadSchema,
		targetAggregateType: 'PWU_TYPE',
		emitsEvent: 'PwuTypeRedefined',
		firstSlice: false
	},
	RemovePwuType: {
		payload: RemovePwuTypePayloadSchema,
		targetAggregateType: 'PWU_TYPE',
		emitsEvent: 'PwuTypeRemoved',
		firstSlice: false
	},
	AppendConversationEntries: {
		payload: AppendConversationEntriesPayloadSchema,
		targetAggregateType: 'AUTHORING_CONVERSATION',
		emitsEvent: 'ConversationEntriesAppended',
		firstSlice: false
	},
	CreateAssurancePolicy: {
		payload: CreateAssurancePolicyPayloadSchema,
		targetAggregateType: 'ASSURANCE_POLICY',
		emitsEvent: 'AssurancePolicyCreated',
		firstSlice: false
	},
	EditAssurancePolicy: {
		payload: EditAssurancePolicyPayloadSchema,
		targetAggregateType: 'ASSURANCE_POLICY',
		emitsEvent: 'AssurancePolicyEdited',
		firstSlice: false
	},
	SupersedeAssurancePolicy: {
		payload: SupersedeAssurancePolicyPayloadSchema,
		targetAggregateType: 'ASSURANCE_POLICY',
		emitsEvent: 'AssurancePolicySuperseded',
		firstSlice: false
	},
	SuspendAssurancePolicy: {
		payload: SuspendAssurancePolicyPayloadSchema,
		targetAggregateType: 'ASSURANCE_POLICY',
		emitsEvent: 'AssurancePolicySuspended',
		firstSlice: false
	},
	ActivateAssurancePolicy: {
		payload: ActivateAssurancePolicyPayloadSchema,
		targetAggregateType: 'ASSURANCE_POLICY',
		emitsEvent: 'AssurancePolicyActivated',
		firstSlice: false
	},
	ProposeHarness: {
		payload: ProposeHarnessPayloadSchema,
		targetAggregateType: 'RECURSIVE_PROFESSIONAL_HARNESS',
		emitsEvent: 'HarnessProposed',
		firstSlice: false
	},
	SelectAssuranceEvaluator: {
		payload: SelectAssuranceEvaluatorPayloadSchema,
		targetAggregateType: 'ASSURANCE_ASSESSMENT',
		emitsEvent: 'AssuranceEvaluatorSelected',
		firstSlice: false
	},
	BeginAssuranceAssessment: {
		payload: BeginAssuranceAssessmentPayloadSchema,
		targetAggregateType: 'ASSURANCE_ASSESSMENT',
		emitsEvent: 'AssuranceAssessmentStarted',
		firstSlice: false
	},
	CancelAssuranceAssessment: {
		payload: CancelAssuranceAssessmentPayloadSchema,
		targetAggregateType: 'ASSURANCE_ASSESSMENT',
		emitsEvent: 'AssuranceAssessmentCancelled',
		firstSlice: false
	},
	RegisterValidator: {
		payload: RegisterValidatorPayloadSchema,
		targetAggregateType: 'VALIDATOR_REGISTRY_ENTRY',
		emitsEvent: 'ValidatorRegistered',
		firstSlice: false
	},
	MarkValidatorDegraded: {
		payload: MarkValidatorDegradedPayloadSchema,
		targetAggregateType: 'VALIDATOR_REGISTRY_ENTRY',
		emitsEvent: 'ValidatorDegraded',
		firstSlice: false
	},
	RestoreValidator: {
		payload: RestoreValidatorPayloadSchema,
		targetAggregateType: 'VALIDATOR_REGISTRY_ENTRY',
		emitsEvent: 'ValidatorRestored',
		firstSlice: false
	},
	DisableValidator: {
		payload: DisableValidatorPayloadSchema,
		targetAggregateType: 'VALIDATOR_REGISTRY_ENTRY',
		emitsEvent: 'ValidatorDisabled',
		firstSlice: false
	},
	EnableValidator: {
		payload: EnableValidatorPayloadSchema,
		targetAggregateType: 'VALIDATOR_REGISTRY_ENTRY',
		emitsEvent: 'ValidatorEnabled',
		firstSlice: false
	},
	DeferScope: {
		payload: DeferScopePayloadSchema,
		targetAggregateType: 'DEFERRAL',
		emitsEvent: 'ScopeDeferred',
		firstSlice: false
	},
	DefineActor: {
		payload: DefineActorPayloadSchema,
		targetAggregateType: 'ACTOR',
		emitsEvent: 'ActorDefined',
		firstSlice: false
	},
	DefineCapability: {
		payload: DefineCapabilityPayloadSchema,
		targetAggregateType: 'CAPABILITY',
		emitsEvent: 'CapabilityDefined',
		firstSlice: false
	},
	DefineUserJourney: {
		payload: DefineUserJourneyPayloadSchema,
		targetAggregateType: 'USER_JOURNEY',
		emitsEvent: 'UserJourneyDefined',
		firstSlice: false
	},
	DefineScenario: {
		payload: DefineScenarioPayloadSchema,
		targetAggregateType: 'SCENARIO',
		emitsEvent: 'ScenarioDefined',
		firstSlice: false
	},
	DefineRequirement: {
		payload: DefineRequirementPayloadSchema,
		targetAggregateType: 'REQUIREMENT',
		emitsEvent: 'RequirementDefined',
		firstSlice: false
	},
	RecordModelExchange: {
		payload: RecordModelExchangePayloadSchema,
		targetAggregateType: 'MODEL_EXCHANGE',
		emitsEvent: 'ModelExchangeRecorded',
		firstSlice: false
	},
	CreateContextAssemblyPolicy: {
		payload: CreateContextAssemblyPolicyPayloadSchema,
		targetAggregateType: 'CONTEXT_ASSEMBLY_POLICY',
		emitsEvent: 'ContextAssemblyPolicyCreated',
		firstSlice: false
	},
	ConfirmBaselineAcceptanceCandidate: {
		payload: ConfirmBaselineAcceptanceCandidatePayloadSchema,
		targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
		emitsEvent: 'BaselineAcceptanceCandidateConfirmed',
		firstSlice: false
	}
} as const;

/** Registry: eventType -> payload schema + aggregate type. */
export const EVENTS = {
	AssumptionAccepted: { payload: AssumptionAcceptedPayloadSchema, aggregateType: 'Assumption' },
	AssumptionDetected: { payload: AssumptionDetectedPayloadSchema, aggregateType: 'Assumption' },
	AssumptionDisclosed: { payload: AssumptionDisclosedPayloadSchema, aggregateType: 'Assumption' },
	AssumptionExpired: { payload: AssumptionExpiredPayloadSchema, aggregateType: 'Assumption' },
	AssumptionFalsified: { payload: AssumptionFalsifiedPayloadSchema, aggregateType: 'Assumption' },
	AssumptionVerificationStarted: {
		payload: AssumptionVerificationStartedPayloadSchema,
		aggregateType: 'Assumption'
	},
	AssumptionVerified: { payload: AssumptionVerifiedPayloadSchema, aggregateType: 'Assumption' },
	AssuranceAssessmentCompleted: {
		payload: AssuranceAssessmentCompletedPayloadSchema,
		aggregateType: 'AssuranceAssessment'
	},
	AssuranceAssessmentConditionallySatisfied: {
		payload: AssuranceAssessmentConditionallySatisfiedPayloadSchema,
		aggregateType: 'AssuranceAssessment'
	},
	AssuranceAssessmentEscalated: {
		payload: AssuranceAssessmentEscalatedPayloadSchema,
		aggregateType: 'AssuranceAssessment'
	},
	AssuranceAssessmentInconclusive: {
		payload: AssuranceAssessmentInconclusivePayloadSchema,
		aggregateType: 'AssuranceAssessment'
	},
	AssuranceAssessmentRejected: {
		payload: AssuranceAssessmentRejectedPayloadSchema,
		aggregateType: 'AssuranceAssessment'
	},
	AssuranceAssessmentRequested: {
		payload: AssuranceAssessmentRequestedPayloadSchema,
		aggregateType: 'AssuranceAssessment'
	},
	AssuranceAssessmentSatisfied: {
		payload: AssuranceAssessmentSatisfiedPayloadSchema,
		aggregateType: 'AssuranceAssessment'
	},
	AssuranceCriterionEvaluated: {
		payload: AssuranceCriterionEvaluatedPayloadSchema,
		aggregateType: 'AssuranceAssessment'
	},
	AssuranceEvidenceReceived: {
		payload: AssuranceEvidenceReceivedPayloadSchema,
		aggregateType: 'AssuranceAssessment'
	},
	AssuranceAssessmentStarted: {
		payload: AssuranceAssessmentStartedPayloadSchema,
		aggregateType: 'AssuranceAssessment'
	},
	AssuranceObservationRecorded: {
		payload: AssuranceObservationRecordedPayloadSchema,
		aggregateType: 'AssuranceObservation'
	},
	BaselineApproved: { payload: BaselineApprovedPayloadSchema, aggregateType: 'Baseline' },
	BaselineCreated: { payload: BaselineCreatedPayloadSchema, aggregateType: 'Baseline' },
	BaselinePromoted: { payload: BaselinePromotedPayloadSchema, aggregateType: 'Baseline' },
	BaselineRevoked: { payload: BaselineRevokedPayloadSchema, aggregateType: 'Baseline' },
	BaselineSubmittedForReview: {
		payload: BaselineSubmittedForReviewPayloadSchema,
		aggregateType: 'Baseline'
	},
	BaselineSuperseded: { payload: BaselineSupersededPayloadSchema, aggregateType: 'Baseline' },
	ClaimAsserted: { payload: ClaimAssertedPayloadSchema, aggregateType: 'Claim' },
	ObligationAsserted: { payload: ObligationAssertedPayloadSchema, aggregateType: 'Obligation' },
	ConstraintAsserted: { payload: ConstraintAssertedPayloadSchema, aggregateType: 'Constraint' },
	ClaimContested: { payload: ClaimContestedPayloadSchema, aggregateType: 'Claim' },
	ClaimRejected: { payload: ClaimRejectedPayloadSchema, aggregateType: 'Claim' },
	ClaimUnderAssessment: { payload: ClaimUnderAssessmentPayloadSchema, aggregateType: 'Claim' },
	ClaimSupported: { payload: ClaimSupportedPayloadSchema, aggregateType: 'Claim' },
	ClarificationRequested: {
		payload: ClarificationRequestedPayloadSchema,
		aggregateType: 'ProfessionalWorkUnit'
	},
	ConstraintAdded: { payload: ConstraintAddedPayloadSchema, aggregateType: 'Constraint' },
	ConstraintDeclaredInapplicable: {
		payload: ConstraintDeclaredInapplicablePayloadSchema,
		aggregateType: 'Constraint'
	},
	ConstraintPropagated: { payload: ConstraintPropagatedPayloadSchema, aggregateType: 'Constraint' },
	ConstraintSuperseded: { payload: ConstraintSupersededPayloadSchema, aggregateType: 'Constraint' },
	ConstraintViolated: { payload: ConstraintViolatedPayloadSchema, aggregateType: 'Constraint' },
	ConstraintWaived: { payload: ConstraintWaivedPayloadSchema, aggregateType: 'Constraint' },
	DecisionApproved: { payload: DecisionApprovedPayloadSchema, aggregateType: 'Decision' },
	DecisionEffective: { payload: DecisionEffectivePayloadSchema, aggregateType: 'Decision' },
	DecisionProposed: { payload: DecisionProposedPayloadSchema, aggregateType: 'Decision' },
	DecisionRejected: { payload: DecisionRejectedPayloadSchema, aggregateType: 'Decision' },
	DecisionRevoked: { payload: DecisionRevokedPayloadSchema, aggregateType: 'Decision' },
	DecompositionProposed: {
		payload: DecompositionProposedPayloadSchema,
		aggregateType: 'DecompositionContract'
	},
	DecompositionRejected: {
		payload: DecompositionRejectedPayloadSchema,
		aggregateType: 'DecompositionContract'
	},
	DecompositionRevised: {
		payload: DecompositionRevisedPayloadSchema,
		aggregateType: 'DecompositionContract'
	},
	DecompositionValidated: {
		payload: DecompositionValidatedPayloadSchema,
		aggregateType: 'DecompositionContract'
	},
	EvidenceAdmitted: { payload: EvidenceAdmittedPayloadSchema, aggregateType: 'Evidence' },
	EvidenceExpired: { payload: EvidenceExpiredPayloadSchema, aggregateType: 'Evidence' },
	EvidenceInvalidated: { payload: EvidenceInvalidatedPayloadSchema, aggregateType: 'Evidence' },
	EvidenceProposed: { payload: EvidenceProposedPayloadSchema, aggregateType: 'Evidence' },
	EvidenceRejected: { payload: EvidenceRejectedPayloadSchema, aggregateType: 'Evidence' },
	ExecutionEscalated: { payload: ExecutionEscalatedPayloadSchema, aggregateType: 'ExecutionPlan' },
	ExecutionPlanActivated: {
		payload: ExecutionPlanActivatedPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ExecutionPlanApproved: {
		payload: ExecutionPlanApprovedPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ExecutionPlanProposed: {
		payload: ExecutionPlanProposedPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ExecutionPlanRevised: {
		payload: ExecutionPlanRevisedPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ExecutionPlanSuperseded: {
		payload: ExecutionPlanSupersededPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ExecutionPlanCompleted: {
		payload: ExecutionPlanCompletedPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ExecutionPlanFailed: {
		payload: ExecutionPlanFailedPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ExecutionStepCancelled: {
		payload: ExecutionStepCancelledPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ExecutionStepPruned: {
		payload: ExecutionStepPrunedPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ExecutionStepFailed: {
		payload: ExecutionStepFailedPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ExecutionStepReady: { payload: ExecutionStepReadyPayloadSchema, aggregateType: 'ExecutionPlan' },
	ExecutionStepRetried: {
		payload: ExecutionStepRetriedPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ExecutionStepSkipped: {
		payload: ExecutionStepSkippedPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ExecutionStepStarted: {
		payload: ExecutionStepStartedPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ArtifactRecorded: { payload: ArtifactRecordedPayloadSchema, aggregateType: 'ARTIFACT' },
	ExecutionStepSucceeded: {
		payload: ExecutionStepSucceededPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ExecutionStepWaiting: {
		payload: ExecutionStepWaitingPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ExecutionStepWaitResolved: {
		payload: ExecutionStepWaitResolvedPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	ExecutionTerminated: {
		payload: ExecutionTerminatedPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	IntentApproved: { payload: IntentApprovedPayloadSchema, aggregateType: 'Intent' },
	IntentCaptured: { payload: IntentCapturedPayloadSchema, aggregateType: 'Intent' },
	IntentConstraintRefined: {
		payload: IntentConstraintRefinedPayloadSchema,
		aggregateType: 'Intent'
	},
	IntentDiscoveryStarted: { payload: IntentDiscoveryStartedPayloadSchema, aggregateType: 'Intent' },
	IntentFormalized: { payload: IntentFormalizedPayloadSchema, aggregateType: 'Intent' },
	IntentRevised: { payload: IntentRevisedPayloadSchema, aggregateType: 'Intent' },
	IntentSuperseded: { payload: IntentSupersededPayloadSchema, aggregateType: 'Intent' },
	ObligationAllocated: { payload: ObligationAllocatedPayloadSchema, aggregateType: 'Obligation' },
	ObligationRetained: { payload: ObligationRetainedPayloadSchema, aggregateType: 'Obligation' },
	ObligationSatisfied: { payload: ObligationSatisfiedPayloadSchema, aggregateType: 'Obligation' },
	ObligationViolated: { payload: ObligationViolatedPayloadSchema, aggregateType: 'Obligation' },
	ObligationWaived: { payload: ObligationWaivedPayloadSchema, aggregateType: 'Obligation' },
	PwuAbandoned: { payload: PwuAbandonedPayloadSchema, aggregateType: 'ProfessionalWorkUnit' },
	PwuEscalated: { payload: PwuEscalatedPayloadSchema, aggregateType: 'ProfessionalWorkUnit' },
	PwuRecompositionBegun: {
		payload: PwuRecompositionBegunPayloadSchema,
		aggregateType: 'ProfessionalWorkUnit'
	},
	PwuRecomposed: { payload: PwuRecomposedPayloadSchema, aggregateType: 'ProfessionalWorkUnit' },
	PwuUnblocked: { payload: PwuUnblockedPayloadSchema, aggregateType: 'ProfessionalWorkUnit' },
	PwuBaselined: { payload: PwuBaselinedPayloadSchema, aggregateType: 'ProfessionalWorkUnit' },
	PwuBlocked: { payload: PwuBlockedPayloadSchema, aggregateType: 'ProfessionalWorkUnit' },
	PwuChallenged: { payload: PwuChallengedPayloadSchema, aggregateType: 'ProfessionalWorkUnit' },
	PwuConditionallySatisfied: {
		payload: PwuConditionallySatisfiedPayloadSchema,
		aggregateType: 'ProfessionalWorkUnit'
	},
	PwuInvalidated: { payload: PwuInvalidatedPayloadSchema, aggregateType: 'ProfessionalWorkUnit' },
	PwuMarkedReady: { payload: PwuMarkedReadyPayloadSchema, aggregateType: 'ProfessionalWorkUnit' },
	PwuProposed: { payload: PwuProposedPayloadSchema, aggregateType: 'ProfessionalWorkUnit' },
	PwuRejected: { payload: PwuRejectedPayloadSchema, aggregateType: 'ProfessionalWorkUnit' },
	PwuReshapingStarted: {
		payload: PwuReshapingStartedPayloadSchema,
		aggregateType: 'ProfessionalWorkUnit'
	},
	PwuSatisfied: { payload: PwuSatisfiedPayloadSchema, aggregateType: 'ProfessionalWorkUnit' },
	PwuShapingStarted: {
		payload: PwuShapingStartedPayloadSchema,
		aggregateType: 'ProfessionalWorkUnit'
	},
	PwuStateChanged: { payload: PwuStateChangedPayloadSchema, aggregateType: 'ProfessionalWorkUnit' },
	PwuSuperseded: { payload: PwuSupersededPayloadSchema, aggregateType: 'ProfessionalWorkUnit' },
	RecompositionCompleted: {
		payload: RecompositionCompletedPayloadSchema,
		aggregateType: 'RecompositionContract'
	},
	RecompositionAccepted: {
		payload: RecompositionAcceptedPayloadSchema,
		aggregateType: 'RecompositionContract'
	},
	RecompositionConflictDetected: {
		payload: RecompositionConflictDetectedPayloadSchema,
		aggregateType: 'RecompositionContract'
	},
	RecompositionFailed: {
		payload: RecompositionFailedPayloadSchema,
		aggregateType: 'RecompositionContract'
	},
	RecompositionStarted: {
		payload: RecompositionStartedPayloadSchema,
		aggregateType: 'RecompositionContract'
	},
	RecompositionProposed: {
		payload: RecompositionProposedPayloadSchema,
		aggregateType: 'RecompositionContract'
	},
	RuntimeBindingAuthorized: {
		payload: RuntimeBindingAuthorizedPayloadSchema,
		aggregateType: 'RuntimeBinding'
	},
	RuntimeBindingDenied: {
		payload: RuntimeBindingDeniedPayloadSchema,
		aggregateType: 'RuntimeBinding'
	},
	RuntimeBindingRequested: {
		payload: RuntimeBindingRequestedPayloadSchema,
		aggregateType: 'RuntimeBinding'
	},
	RuntimeCapabilityRevoked: {
		payload: RuntimeCapabilityRevokedPayloadSchema,
		aggregateType: 'RuntimeBinding'
	},
	TacticalChangeApplied: {
		payload: TacticalChangeAppliedPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	TacticalChangeRequested: {
		payload: TacticalChangeRequestedPayloadSchema,
		aggregateType: 'ExecutionPlan'
	},
	WaiverDenied: { payload: WaiverDeniedPayloadSchema, aggregateType: 'Decision' },
	WaiverExpired: { payload: WaiverExpiredPayloadSchema, aggregateType: 'Decision' },
	WaiverGranted: { payload: WaiverGrantedPayloadSchema, aggregateType: 'Decision' },
	WaiverRequested: { payload: WaiverRequestedPayloadSchema, aggregateType: 'Decision' },
	IntentProvisioned: { payload: IntentProvisionedPayloadSchema, aggregateType: 'Intent' },
	PwaCreated: { payload: PwaCreatedPayloadSchema, aggregateType: 'ProfessionalWorkArchitecture' },
	PwuTypeDefined: { payload: PwuTypeDefinedPayloadSchema, aggregateType: 'PwuType' },
	PwaSubmittedForReview: {
		payload: PwaSubmittedForReviewPayloadSchema,
		aggregateType: 'ProfessionalWorkArchitecture'
	},
	PwaValidated: {
		payload: PwaValidatedPayloadSchema,
		aggregateType: 'ProfessionalWorkArchitecture'
	},
	PwaPublished: {
		payload: PwaPublishedPayloadSchema,
		aggregateType: 'ProfessionalWorkArchitecture'
	},
	PwaDeprecated: {
		payload: PwaDeprecatedPayloadSchema,
		aggregateType: 'ProfessionalWorkArchitecture'
	},
	PwaRetired: { payload: PwaRetiredPayloadSchema, aggregateType: 'ProfessionalWorkArchitecture' },
	UndertakingCreated: { payload: UndertakingCreatedPayloadSchema, aggregateType: 'Undertaking' },
	PwaEdited: { payload: PwaEditedPayloadSchema, aggregateType: 'PROFESSIONAL_WORK_ARCHITECTURE' },
	PwaDeleted: { payload: PwaDeletedPayloadSchema, aggregateType: 'PROFESSIONAL_WORK_ARCHITECTURE' },
	PwuTypeRedefined: { payload: PwuTypeRedefinedPayloadSchema, aggregateType: 'PWU_TYPE' },
	PwuTypeRemoved: { payload: PwuTypeRemovedPayloadSchema, aggregateType: 'PWU_TYPE' },
	ConversationEntriesAppended: {
		payload: ConversationEntriesAppendedPayloadSchema,
		aggregateType: 'AUTHORING_CONVERSATION'
	},
	AssurancePolicyCreated: {
		payload: AssurancePolicyCreatedPayloadSchema,
		aggregateType: 'ASSURANCE_POLICY'
	},
	AssurancePolicyEdited: {
		payload: AssurancePolicyEditedPayloadSchema,
		aggregateType: 'ASSURANCE_POLICY'
	},
	AssurancePolicySuperseded: {
		payload: AssurancePolicySupersededPayloadSchema,
		aggregateType: 'ASSURANCE_POLICY'
	},
	AssurancePolicySuspended: {
		payload: AssurancePolicySuspendedPayloadSchema,
		aggregateType: 'ASSURANCE_POLICY'
	},
	AssurancePolicyActivated: {
		payload: AssurancePolicyActivatedPayloadSchema,
		aggregateType: 'ASSURANCE_POLICY'
	},
	AssuranceIndependenceViolated: {
		payload: AssuranceIndependenceViolatedPayloadSchema,
		aggregateType: 'AssuranceAssessment'
	},
	HarnessProposed: {
		payload: HarnessProposedPayloadSchema,
		aggregateType: 'RecursiveProfessionalHarness'
	},
	AssuranceEvidenceRequired: {
		payload: AssuranceEvidenceRequiredPayloadSchema,
		aggregateType: 'AssuranceAssessment'
	},
	AssuranceEvaluatorSelected: {
		payload: AssuranceEvaluatorSelectedPayloadSchema,
		aggregateType: 'AssuranceAssessment'
	},
	AssuranceAssessmentCancelled: {
		payload: AssuranceAssessmentCancelledPayloadSchema,
		aggregateType: 'AssuranceAssessment'
	},
	ValidatorRegistered: {
		payload: ValidatorRegisteredPayloadSchema,
		aggregateType: 'VALIDATOR_REGISTRY_ENTRY'
	},
	ValidatorDegraded: {
		payload: ValidatorDegradedPayloadSchema,
		aggregateType: 'VALIDATOR_REGISTRY_ENTRY'
	},
	ValidatorRestored: {
		payload: ValidatorRestoredPayloadSchema,
		aggregateType: 'VALIDATOR_REGISTRY_ENTRY'
	},
	ValidatorDisabled: {
		payload: ValidatorDisabledPayloadSchema,
		aggregateType: 'VALIDATOR_REGISTRY_ENTRY'
	},
	ValidatorEnabled: {
		payload: ValidatorEnabledPayloadSchema,
		aggregateType: 'VALIDATOR_REGISTRY_ENTRY'
	},
	ScopeDeferred: { payload: ScopeDeferredPayloadSchema, aggregateType: 'Deferral' },
	ActorDefined: { payload: ActorDefinedPayloadSchema, aggregateType: 'Actor' },
	CapabilityDefined: { payload: CapabilityDefinedPayloadSchema, aggregateType: 'Capability' },
	UserJourneyDefined: { payload: UserJourneyDefinedPayloadSchema, aggregateType: 'UserJourney' },
	ScenarioDefined: { payload: ScenarioDefinedPayloadSchema, aggregateType: 'Scenario' },
	RequirementDefined: { payload: RequirementDefinedPayloadSchema, aggregateType: 'Requirement' },
	ModelExchangeRecorded: {
		payload: ModelExchangeRecordedPayloadSchema,
		aggregateType: 'MODEL_EXCHANGE'
	},
	ContextAssemblyPolicyCreated: {
		payload: ContextAssemblyPolicyCreatedPayloadSchema,
		aggregateType: 'CONTEXT_ASSEMBLY_POLICY'
	},
	BaselineAcceptanceCandidateConfirmed: {
		payload: BaselineAcceptanceCandidateConfirmedPayloadSchema,
		aggregateType: 'ProfessionalWorkUnit'
	}
} as const;

/** Payload schemas for the events the corpus actually SCHEMATIZES (vocab sourceSection present and not
 *  UNRATIFIED-AUTHORED). Derived from provenance by gen-messages — the kit gate enforces exactly these, so
 *  that marking an entry UNRATIFIED-AUTHORED in the vocab removes it from enforcement on the next gen. */
export const RATIFIED_EVENT_PAYLOADS: Record<string, z.ZodType | undefined> = {
	AssumptionDetected: AssumptionDetectedPayloadSchema,
	AssumptionFalsified: AssumptionFalsifiedPayloadSchema,
	AssuranceAssessmentCompleted: AssuranceAssessmentCompletedPayloadSchema,
	AssuranceObservationRecorded: AssuranceObservationRecordedPayloadSchema,
	BaselinePromoted: BaselinePromotedPayloadSchema,
	ClaimAsserted: ClaimAssertedPayloadSchema,
	DecisionEffective: DecisionEffectivePayloadSchema,
	DecompositionRevised: DecompositionRevisedPayloadSchema,
	EvidenceAdmitted: EvidenceAdmittedPayloadSchema,
	ExecutionPlanActivated: ExecutionPlanActivatedPayloadSchema,
	ExecutionStepSucceeded: ExecutionStepSucceededPayloadSchema,
	IntentApproved: IntentApprovedPayloadSchema,
	IntentCaptured: IntentCapturedPayloadSchema,
	IntentFormalized: IntentFormalizedPayloadSchema,
	PwuProposed: PwuProposedPayloadSchema,
	PwuStateChanged: PwuStateChangedPayloadSchema,
	ValidatorRegistered: ValidatorRegisteredPayloadSchema,
	ValidatorDegraded: ValidatorDegradedPayloadSchema,
	ValidatorRestored: ValidatorRestoredPayloadSchema,
	ValidatorDisabled: ValidatorDisabledPayloadSchema,
	ValidatorEnabled: ValidatorEnabledPayloadSchema,
	ModelExchangeRecorded: ModelExchangeRecordedPayloadSchema,
	ContextAssemblyPolicyCreated: ContextAssemblyPolicyCreatedPayloadSchema
};

export interface CommandEventBinding {
	readonly commandType: string;
	readonly eventType: string;
	readonly machine?: string;
	readonly from?: string;
	readonly to?: string;
}
/** The command -> event -> state-transition binding table. */
export const BINDINGS: readonly CommandEventBinding[] = [
	{
		commandType: 'ProposeHarness',
		eventType: 'HarnessProposed',
		machine: 'Harness.status',
		from: '(initial)',
		to: 'FRAMING'
	},
	{
		commandType: 'CaptureIntent',
		eventType: 'IntentCaptured',
		machine: 'Intent.intentStatus',
		from: '(initial)',
		to: 'RAW'
	},
	{
		commandType: 'FormalizeIntent',
		eventType: 'IntentFormalized',
		machine: 'Intent.intentStatus',
		from: 'PROVISIONAL',
		to: 'FORMALIZED'
	},
	{
		commandType: 'ApproveIntent',
		eventType: 'IntentApproved',
		machine: 'Intent.intentStatus',
		from: 'FORMALIZED',
		to: 'APPROVED'
	},
	{
		commandType: 'ProposePwu',
		eventType: 'PwuProposed',
		machine: 'PWU.workLifecycleState',
		from: '(initial)',
		to: 'PROPOSED'
	},
	{
		commandType: 'MarkPwuReady',
		eventType: 'PwuMarkedReady',
		machine: 'PWU.workLifecycleState',
		from: 'SHAPING',
		to: 'READY'
	},
	{
		commandType: 'ProposeExecutionPlan',
		eventType: 'ExecutionPlanProposed',
		machine: 'ExecutionPlan.status',
		from: '(initial)',
		to: 'PROPOSED'
	},
	{
		commandType: 'ActivateExecutionPlan',
		eventType: 'ExecutionPlanActivated',
		machine: 'ExecutionPlan.status',
		from: 'APPROVED',
		to: 'ACTIVE'
	},
	{
		commandType: 'CompleteExecutionStep',
		eventType: 'ExecutionStepSucceeded',
		machine: 'ExecutionStep.stepState',
		from: 'RUNNING',
		to: 'SUCCEEDED'
	},
	{
		commandType: 'ProposeEvidence',
		eventType: 'EvidenceProposed',
		machine: 'Evidence.status',
		from: '(initial)',
		to: 'PROPOSED'
	},
	{
		commandType: 'AdmitEvidence',
		eventType: 'EvidenceAdmitted',
		machine: 'Evidence.status',
		from: 'PROPOSED',
		to: 'ADMISSIBLE'
	},
	{
		commandType: 'RequestAssuranceAssessment',
		eventType: 'AssuranceAssessmentRequested',
		machine: 'AssuranceAssessment.state',
		from: '(initial)',
		to: 'EVIDENCE_PENDING | READY'
	},
	{
		commandType: 'CompleteAssuranceAssessment',
		eventType: 'AssuranceAssessmentCompleted',
		machine: 'AssuranceAssessment.state',
		from: 'ASSESSING',
		to: 'SATISFIED | CONDITIONALLY_SATISFIED | REJECTED | INCONCLUSIVE | ESCALATED'
	},
	{
		commandType: 'ApproveDecision',
		eventType: 'DecisionEffective',
		machine: 'Decision.status',
		from: 'PROPOSED',
		to: 'EFFECTIVE'
	},
	{
		commandType: 'PromoteBaseline',
		eventType: 'BaselinePromoted',
		machine: 'Baseline.status',
		from: 'APPROVED',
		to: 'AUTHORITATIVE'
	},
	{
		commandType: 'BeginPwuShaping',
		eventType: 'PwuShapingStarted',
		machine: 'PWU.workLifecycleState',
		from: 'PROPOSED',
		to: 'SHAPING'
	},
	{
		commandType: 'ChangePwuState',
		eventType: 'PwuStateChanged',
		machine: 'PWU.workLifecycleState',
		from: '(any)',
		to: '(any)'
	},
	{
		commandType: 'ApproveExecutionPlan',
		eventType: 'ExecutionPlanApproved',
		machine: 'ExecutionPlan.status',
		from: 'UNDER_REVIEW',
		to: 'APPROVED'
	},
	{
		commandType: 'StartExecutionStep',
		eventType: 'ExecutionStepStarted',
		machine: 'ExecutionStep.stepState',
		from: 'READY|QUEUED',
		to: 'RUNNING'
	},
	{
		commandType: 'FailExecutionStep',
		eventType: 'ExecutionStepFailed',
		machine: 'ExecutionStep.stepState',
		from: 'RUNNING',
		to: 'FAILED'
	},
	{
		commandType: 'DetectAssumption',
		eventType: 'AssumptionDetected',
		machine: 'Assumption.status',
		from: '(initial)',
		to: 'PROPOSED'
	},
	{
		commandType: 'ExpireAssumption',
		eventType: 'AssumptionExpired',
		machine: 'Assumption.status',
		from: 'PROPOSED|DISCLOSED|UNDER_VERIFICATION|ACCEPTED',
		to: 'EXPIRED'
	},
	{
		commandType: 'FalsifyAssumption',
		eventType: 'AssumptionFalsified',
		machine: 'Assumption.status',
		from: 'DISCLOSED|UNDER_VERIFICATION|ACCEPTED|VERIFIED',
		to: 'FALSIFIED'
	},
	{
		commandType: 'DiscloseAssumption',
		eventType: 'AssumptionDisclosed',
		machine: 'Assumption.status',
		from: 'PROPOSED',
		to: 'DISCLOSED'
	},
	{
		commandType: 'AssertClaim',
		eventType: 'ClaimAsserted',
		machine: 'Claim.status',
		from: '(initial)',
		to: 'OPEN'
	},
	{
		commandType: 'RecordClaimAssessment',
		eventType: 'ClaimSupported',
		machine: 'Claim.status',
		from: 'UNDER_ASSESSMENT',
		to: 'SUPPORTED'
	},
	{
		commandType: 'RecordClaimAssessment',
		eventType: 'ClaimUnderAssessment',
		machine: 'Claim.status',
		from: 'OPEN',
		to: 'UNDER_ASSESSMENT'
	},
	{
		commandType: 'RecordClaimAssessment',
		eventType: 'ClaimContested',
		machine: 'Claim.status',
		from: 'UNDER_ASSESSMENT',
		to: 'CONTESTED'
	},
	{
		commandType: 'RecordClaimAssessment',
		eventType: 'ClaimRejected',
		machine: 'Claim.status',
		from: 'UNDER_ASSESSMENT',
		to: 'REJECTED'
	},
	{
		commandType: 'AssertObligation',
		eventType: 'ObligationAsserted',
		machine: 'Obligation.status',
		from: '(initial)',
		to: 'PROPOSED'
	},
	{
		commandType: 'AssertConstraint',
		eventType: 'ConstraintAsserted',
		machine: 'Constraint.status',
		from: '(initial)',
		to: 'PROPOSED'
	},
	{
		commandType: 'RecordAssuranceObservation',
		eventType: 'AssuranceObservationRecorded',
		machine: 'AssuranceObservation.disposition',
		from: '(initial)',
		to: 'OPEN'
	},
	{
		commandType: 'ProposeDecision',
		eventType: 'DecisionProposed',
		machine: 'Decision.status',
		from: '(initial)',
		to: 'PROPOSED'
	},
	{
		commandType: 'CreateBaseline',
		eventType: 'BaselineCreated',
		machine: 'Baseline.status',
		from: '(initial)',
		to: 'CANDIDATE'
	},
	{
		commandType: 'ReviseIntent',
		eventType: 'IntentRevised',
		machine: 'Intent.intentStatus',
		from: 'APPROVED',
		to: 'REVISED'
	},
	{
		commandType: 'ChallengePwu',
		eventType: 'PwuChallenged',
		machine: 'PWU.workLifecycleState',
		from: 'READY',
		to: 'CHALLENGED'
	},
	{
		commandType: 'ReshapePwu',
		eventType: 'PwuReshapingStarted',
		machine: 'PWU.workLifecycleState',
		from: 'EXECUTING',
		to: 'RESHAPING'
	},
	{
		commandType: 'InvalidatePwu',
		eventType: 'PwuInvalidated',
		machine: 'PWU.workLifecycleState',
		from: 'SATISFIED|CONDITIONALLY_SATISFIED|RECOMPOSED',
		to: 'INVALIDATED'
	},
	{
		commandType: 'SupersedePwu',
		eventType: 'PwuSuperseded',
		machine: 'PWU.workLifecycleState',
		from: '(any non-baselined)',
		to: 'SUPERSEDED'
	},
	{
		commandType: 'ProposeDecomposition',
		eventType: 'DecompositionProposed',
		machine: 'DecompositionContract.status',
		from: '(initial)',
		to: 'UNDER_REVIEW'
	},
	{
		commandType: 'ValidateDecomposition',
		eventType: 'DecompositionValidated',
		machine: 'DecompositionContract.status',
		from: 'UNDER_REVIEW',
		to: 'VALID | CONDITIONALLY_VALID'
	},
	{
		commandType: 'ReviseDecomposition',
		eventType: 'DecompositionRevised',
		machine: 'DecompositionContract.status',
		from: '(prior)',
		to: 'SUPERSEDED'
	},
	{
		commandType: 'ProposeRecomposition',
		eventType: 'RecompositionProposed',
		machine: 'RecompositionContract.status',
		from: '(initial)',
		to: 'READY'
	},
	{
		commandType: 'BeginRecomposition',
		eventType: 'RecompositionStarted',
		machine: 'RecompositionContract.status',
		from: 'READY | CONFLICTED | INSUFFICIENT',
		to: 'EVALUATING'
	},
	{
		commandType: 'CompleteRecomposition',
		eventType: 'RecompositionCompleted',
		machine: 'RecompositionContract.status',
		from: 'EVALUATING',
		to: 'COMPOSABLE | CONFLICTED | INSUFFICIENT'
	},
	{
		commandType: 'InvalidateEvidence',
		eventType: 'EvidenceInvalidated',
		machine: 'Evidence.status',
		from: 'ADMISSIBLE',
		to: 'INVALIDATED'
	},
	{
		commandType: 'RequestWaiver',
		eventType: 'WaiverRequested',
		machine: 'Decision.status',
		from: '(initial)',
		to: 'PROPOSED'
	},
	{
		commandType: 'GrantWaiver',
		eventType: 'WaiverGranted',
		machine: 'Decision.status',
		from: 'PROPOSED',
		to: 'EFFECTIVE'
	},
	{
		commandType: 'DenyWaiver',
		eventType: 'WaiverDenied',
		machine: 'Decision.status',
		from: 'PROPOSED',
		to: '(no status value — §23.1 gap)'
	},
	{
		commandType: 'RetryExecutionStep',
		eventType: 'ExecutionStepRetried',
		machine: 'ExecutionStep.stepState',
		from: 'FAILED',
		to: 'QUEUED'
	},
	{
		commandType: 'ApplyTacticalChange',
		eventType: 'TacticalChangeApplied',
		machine: 'ExecutionPlan.status',
		from: 'ACTIVE',
		to: 'ACTIVE'
	},
	{
		commandType: 'CancelExecutionPlan',
		eventType: 'ExecutionTerminated',
		machine: 'ExecutionPlan.status',
		from: 'ACTIVE',
		to: 'CANCELLED'
	},
	{
		commandType: 'RevokeDecision',
		eventType: 'DecisionRevoked',
		machine: 'Decision.status',
		from: 'EFFECTIVE',
		to: 'REVOKED'
	},
	{
		commandType: 'SupersedeBaseline',
		eventType: 'BaselineSuperseded',
		machine: 'Baseline.status',
		from: 'AUTHORITATIVE',
		to: 'SUPERSEDED'
	},
	{
		commandType: 'BeginIntentDiscovery',
		eventType: 'IntentDiscoveryStarted',
		machine: 'Intent.intentStatus',
		from: 'RAW',
		to: 'UNDER_DISCOVERY'
	},
	{
		commandType: 'ProvisionIntent',
		eventType: 'IntentProvisioned',
		machine: 'Intent.intentStatus',
		from: 'UNDER_DISCOVERY',
		to: 'PROVISIONAL'
	},
	{
		commandType: 'SubmitBaselineForReview',
		eventType: 'BaselineSubmittedForReview',
		machine: 'Baseline.status',
		from: 'CANDIDATE',
		to: 'UNDER_REVIEW'
	},
	{
		commandType: 'ApproveBaseline',
		eventType: 'BaselineApproved',
		machine: 'Baseline.status',
		from: 'UNDER_REVIEW',
		to: 'APPROVED'
	},
	{
		commandType: 'RequestRuntimeBinding',
		eventType: 'RuntimeBindingRequested',
		machine: 'RuntimeBinding.authorizationStatus',
		from: '(initial)',
		to: 'REQUESTED'
	},
	{
		commandType: 'AuthorizeRuntimeBinding',
		eventType: 'RuntimeBindingAuthorized',
		machine: 'RuntimeBinding.authorizationStatus',
		from: 'REQUESTED',
		to: 'AUTHORIZED'
	},
	{
		commandType: 'DenyRuntimeBinding',
		eventType: 'RuntimeBindingDenied',
		machine: 'RuntimeBinding.authorizationStatus',
		from: 'REQUESTED',
		to: 'DENIED'
	},
	{
		commandType: 'RevokeRuntimeCapability',
		eventType: 'RuntimeCapabilityRevoked',
		machine: 'RuntimeBinding.authorizationStatus',
		from: 'AUTHORIZED',
		to: 'REVOKED'
	},
	{
		commandType: 'CreatePwa',
		eventType: 'PwaCreated',
		machine: 'PWA.publicationStatus',
		from: '(initial)',
		to: 'DRAFT'
	},
	{
		commandType: 'DefinePwuType',
		eventType: 'PwuTypeDefined',
		machine: 'PwuType.status',
		from: '(initial)',
		to: 'DRAFT'
	},
	{
		commandType: 'SubmitPwaForReview',
		eventType: 'PwaSubmittedForReview',
		machine: 'PWA.publicationStatus',
		from: 'DRAFT',
		to: 'UNDER_REVIEW'
	},
	{
		commandType: 'ValidatePwa',
		eventType: 'PwaValidated',
		machine: 'PWA.publicationStatus',
		from: 'UNDER_REVIEW',
		to: 'VALIDATED'
	},
	{
		commandType: 'PublishPwa',
		eventType: 'PwaPublished',
		machine: 'PWA.publicationStatus',
		from: 'VALIDATED',
		to: 'PUBLISHED'
	},
	{
		commandType: 'DeprecatePwa',
		eventType: 'PwaDeprecated',
		machine: 'PWA.publicationStatus',
		from: 'PUBLISHED',
		to: 'DEPRECATED'
	},
	{
		commandType: 'RetirePwa',
		eventType: 'PwaRetired',
		machine: 'PWA.publicationStatus',
		from: 'DEPRECATED',
		to: 'RETIRED'
	},
	{
		commandType: 'CreateUndertaking',
		eventType: 'UndertakingCreated',
		machine: 'Undertaking.status',
		from: '(initial)',
		to: 'ACTIVE'
	},
	{
		commandType: 'RequestAssuranceAssessment',
		eventType: 'AssuranceEvidenceRequired',
		machine: 'AssuranceAssessment.state',
		from: '(initial)',
		to: '(none -- co-emitted at the birth commit; the landing state is driven by AssuranceAssessmentRequested)'
	},
	{
		commandType: 'SelectAssuranceEvaluator',
		eventType: 'AssuranceEvaluatorSelected',
		machine: 'AssuranceAssessment.state',
		from: 'READY',
		to: 'READY'
	},
	{
		commandType: 'BeginAssuranceAssessment',
		eventType: 'AssuranceAssessmentStarted',
		machine: 'AssuranceAssessment.state',
		from: 'READY',
		to: 'ASSESSING'
	},
	{
		commandType: 'CancelAssuranceAssessment',
		eventType: 'AssuranceAssessmentCancelled',
		machine: 'AssuranceAssessment.state',
		from: 'ASSESSING',
		to: 'CANCELLED'
	},
	{
		commandType: 'AbandonPwu',
		eventType: 'PwuAbandoned',
		machine: 'PWU.workLifecycleState',
		from: '(any active)',
		to: 'ABANDONED'
	},
	{
		commandType: 'RejectPwu',
		eventType: 'PwuRejected',
		machine: 'PWU.workLifecycleState',
		from: 'UNDER_ASSURANCE',
		to: 'REJECTED'
	},
	{
		commandType: 'BaselinePwu',
		eventType: 'PwuBaselined',
		machine: 'PWU.workLifecycleState',
		from: 'SATISFIED | RECOMPOSED',
		to: 'BASELINED'
	},
	{
		commandType: 'BeginPwuRecomposition',
		eventType: 'PwuRecompositionBegun',
		machine: 'PWU.workLifecycleState',
		from: 'SATISFIED',
		to: 'RECOMPOSING'
	},
	{
		commandType: 'CompletePwuRecomposition',
		eventType: 'PwuRecomposed',
		machine: 'PWU.workLifecycleState',
		from: 'RECOMPOSING',
		to: 'RECOMPOSED'
	},
	{
		commandType: 'BlockPwu',
		eventType: 'PwuBlocked',
		machine: 'PWU.workLifecycleState',
		from: 'SHAPING | PLANNED | EXECUTING',
		to: 'BLOCKED'
	},
	{
		commandType: 'EscalatePwu',
		eventType: 'PwuEscalated',
		machine: 'PWU.workLifecycleState',
		from: 'EVIDENCE_PENDING',
		to: 'ESCALATED'
	},
	{
		commandType: 'UnblockPwu',
		eventType: 'PwuUnblocked',
		machine: 'PWU.workLifecycleState',
		from: 'BLOCKED',
		to: 'SHAPING'
	},
	{
		commandType: 'UnblockPwu',
		eventType: 'PwuUnblocked',
		machine: 'PWU.workLifecycleState',
		from: 'BLOCKED',
		to: 'PLANNED'
	},
	{
		commandType: 'UnblockPwu',
		eventType: 'PwuUnblocked',
		machine: 'PWU.workLifecycleState',
		from: 'BLOCKED',
		to: 'EXECUTING'
	},
	{
		commandType: 'UnblockPwu',
		eventType: 'PwuUnblocked',
		machine: 'PWU.workLifecycleState',
		from: 'ESCALATED',
		to: 'EVIDENCE_PENDING'
	},
	{
		commandType: 'ConfirmBaselineAcceptanceCandidate',
		eventType: 'BaselineAcceptanceCandidateConfirmed',
		machine: '',
		from: '',
		to: ''
	}
];
