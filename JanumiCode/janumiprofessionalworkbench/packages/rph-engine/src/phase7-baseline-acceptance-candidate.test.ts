import {
	ExecutionPlanSchema,
	mintId,
	ProfessionalWorkUnitSchema,
	PwuProposedPayloadSchema,
	PwuTypeSchema,
	UndertakingSchema,
	type ActorReference,
	type ConfirmBaselineAcceptanceCandidatePayload,
	type DomainCommand,
	type DomainEvent
} from '@janumipwb/rph-contracts';
import { sha256Hex } from '@janumipwb/rph-contracts/hash';
import { createEngine, type AuthedEngineHandle, type EngineHandle } from '@janumipwb/rph-engine';
import { SqliteStorageAdapter } from '@janumipwb/rph-persistence';
import type { StoredObject } from '@janumipwb/rph-ports';
import { testDirectory } from '@janumipwb/rph-ports/testing';
import { ontology } from '@janumipwb/rph-product-realization-pwa';
import { afterEach, describe, expect, it, vi } from 'vitest';

const at = '2026-12-16T00:00:00.000Z';
const sponsor = {
	actorId: 'd79-fixture-sponsor',
	actorType: 'HUMAN',
	displayName: 'Fixture sponsor',
	executionInstanceId: 'd79-sponsor-invocation'
} as const satisfies ActorReference;
const producer = {
	actorId: 'd79-fixture-producer',
	actorType: 'HUMAN',
	displayName: 'Fixture producer',
	executionInstanceId: 'd79-producer-invocation'
} as const satisfies ActorReference;
const tenant = { tenantId: 'd79-fixture-tenant', organizationId: 'd79-fixture-organization' };
const kind = 'PRODUCT_BASELINE_PROMOTION';
const confirmed = 'BaselineAcceptanceCandidateConfirmed';
const engines: EngineHandle[] = [];
afterEach(() => {
	for (const engine of engines.splice(0)) engine.close();
});

/** The store, with recorded facts read otherwise than they were written. */
class AlteredStore extends SqliteStorageAdapter {
	objectAs: (id: string, row: StoredObject) => StoredObject = (_id, row) => row;
	eventsAs: (events: readonly DomainEvent[]) => DomainEvent[] = (events) => [...events];
	override loadObject(id: string): StoredObject | undefined {
		const row = super.loadObject(id);
		return row && this.objectAs(id, row);
	}
	override readAllEvents(): DomainEvent[] {
		return this.eventsAs(super.readAllEvents());
	}
}

function envelope(id: string, objectType: string, lifecycleStatus: string) {
	return {
		id,
		objectType,
		lifecycleStatus,
		schemaVersion: 1,
		semanticVersion: 1,
		revision: 0,
		createdAt: at,
		createdBy: producer,
		updatedAt: at,
		updatedBy: producer,
		provenance: { originType: 'USER_INPUT', sourceObjectIds: [], sourceEventIds: [] },
		tags: [],
		extensions: []
	};
}

function fixture(authority: 'sponsor' | 'absent' = 'sponsor', sponsorType: 'HUMAN' | 'AGENT' = 'HUMAN') {
	const undertakingId = 'und_01ARZ3NDEKTSV4RRFFQ69G5FA1';
	const pwaId = 'pwa_01ARZ3NDEKTSV4RRFFQ69G5FA2';
	const acceptanceTypeId = 'pwut_01ARZ3NDEKTSV4RRFFQ69G5FA3';
	const producerTypeId = 'pwut_01ARZ3NDEKTSV4RRFFQ69G5FA4';
	const pwuId = mintId('PROFESSIONAL_WORK_UNIT');
	const producerId = mintId('PROFESSIONAL_WORK_UNIT');
	const intentId = mintId('INTENT');
	const planId = mintId('EXECUTION_PLAN');
	const stepId = mintId('EXECUTION_STEP');
	const attempt = stepId + '#1';
	const deliveryId = mintId('ARTIFACT');
	const secondArtifactId = mintId('ARTIFACT');
	const baselineId = mintId('BASELINE');
	const otherBaselineId = mintId('BASELINE');
	const bytes = 'Synthetic retained delivery.';
	const otherBytes = 'Synthetic companion output.';
	const candidate = {
		undertakingId,
		undertakingSemanticVersion: 1,
		pwuSemanticVersion: 1,
		baselineId,
		baselineSemanticVersion: 1,
		deliveryArtifactId: deliveryId,
		deliveryArtifactSemanticVersion: 1,
		deliveryContentHash: 'sha256:' + sha256Hex(bytes)
	} satisfies ConfirmBaselineAcceptanceCandidatePayload;
	const authorize = vi.fn(
		(
			actor: ActorReference,
			proposal: ConfirmBaselineAcceptanceCandidatePayload & { readonly pwuId: string }
		) =>
			actor.actorId === sponsor.actorId &&
			proposal.undertakingId === undertakingId &&
			proposal.pwuId === pwuId
	);
	const store = new AlteredStore({ now: () => at });
	const directory = testDirectory([
		{ ...producer, ...tenant },
		{ ...sponsor, actorType: sponsorType, ...tenant }
	]);
	const engine = createEngine({
		ontology,
		store,
		authenticate: directory.authenticate,
		now: () => at,
		...(authority === 'sponsor' ? { authorizeBaselineAcceptanceCandidate: authorize } : {})
	});
	engines.push(engine);
	const producerHandle = engine.as(directory.credentialFor(producer.actorId));
	const sponsorHandle = engine.as(directory.credentialFor(sponsor.actorId));
	let sequence = 0;
	function send(
		handle: AuthedEngineHandle,
		type: string,
		aggregate: string,
		id: string,
		payload: unknown,
		expectedRevision?: number
	) {
		const key = 'd79-native-fixture-' + ++sequence;
		const command: DomainCommand = {
			commandId: key,
			commandType: type,
			commandSchemaVersion: 1,
			targetAggregateType: aggregate,
			targetAggregateId: id,
			issuedAt: at,
			correlationId: 'd79-native-fixture',
			idempotencyKey: key,
			payload,
			...(expectedRevision === undefined ? {} : { expectedRevision })
		};
		return handle.dispatch(command);
	}
	function arrange(
		type: string,
		aggregate: string,
		id: string,
		payload: unknown,
		handle = producerHandle
	) {
		const result = send(handle, type, aggregate, id, payload);
		expect(result.status, type + ': ' + (result.error?.message ?? '')).toBe('ACCEPTED');
		return result;
	}

	// Arrange only the already shaped work and plan. The producing episode and both Baseline births below
	// use the real authenticated bus; confirmation must join their committed native receipts.
	function seed(
		state: Pick<ReturnType<typeof envelope>, 'id' | 'objectType' | 'revision' | 'semanticVersion'>,
		proposed?: ReturnType<typeof PwuProposedPayloadSchema.parse>,
		expectedRevision?: number
	) {
		const key = 'd79-native-arrangement-' + ++sequence;
		const event: DomainEvent[] =
			proposed === undefined
				? []
				: [
						{
							eventId: mintId('EVENT'),
							eventType: 'PwuProposed',
							eventSchemaVersion: 1,
							aggregateType: state.objectType,
							aggregateId: state.id,
							aggregateRevision: state.revision,
							occurredAt: at,
							recordedAt: at,
							actor: producer,
							correlationId: key,
							commandId: key,
							payload: proposed
						}
					];
		expect(
			store.commit({
				aggregateType: state.objectType,
				aggregateId: state.id,
				objectType: state.objectType,
				expectedRevision,
				newRevision: state.revision,
				newSemanticVersion: state.semanticVersion,
				currentState: state,
				events: event,
				receipt: {
					commandId: key,
					idempotencyKey: key,
					commandType: 'FixtureArrangeD79Work',
					targetAggregateId: state.id,
					status: 'ACCEPTED',
					producedEventIds: event.map(({ eventId }) => eventId)
				}
			}).ok
		).toBe(true);
	}
	seed(
		UndertakingSchema.parse({
			...envelope(undertakingId, 'UNDERTAKING', 'ACTIVE'),
			name: 'D79 native fixture',
			description: 'A current accepted delivery and sponsor person step.',
			pwaId,
			pwaVersion: '1.0.0',
			instantiationProfile: 'fixture',
			objective: 'Review delivery',
			intendedOutputProduct: 'Fixture work product',
			status: 'ACTIVE'
		})
	);
	const typeInfo = {
		pwaId,
		pwaVersion: '1.0.0',
		purpose: 'Produce and review fixture delivery.',
		isRoot: false,
		permittedParentTypeIds: [],
		permittedChildTypeIds: [],
		requiredInputs: [],
		requiredOutputs: [],
		requiredAssurancePolicyIds: [],
		completionRule: 'Native output or judgment recorded.',
		status: 'PUBLISHED'
	};
	for (const [id, pwuKind, workDischarge] of [
		[producerTypeId, 'DELIVERY', 'UNDECLARED'],
		[acceptanceTypeId, kind, 'HUMAN']
	] as const) {
		seed(
			PwuTypeSchema.parse({
				...envelope(id, 'PWU_TYPE', 'PUBLISHED'),
				...typeInfo,
				pwuKind,
				workDischarge,
				name: pwuKind
			})
		);
	}
	const unitBody = {
		description: 'Synthetic work arranged on the native storage adapter.',
		intentId,
		undertakingId,
		boundaries: { inScope: [], outOfScope: [], permittedChanges: [], prohibitedChanges: [] },
		obligationIds: [],
		constraintIds: [],
		assumptionIds: [],
		inputRequirements: [],
		expectedOutputs: [],
		evidenceRequirementIds: [],
		verificationCriterionIds: [],
		assurancePolicyIds: [],
		shapeIntegrityState: 'PRESERVED',
		riskProfile: {
			consequence: 'LOW',
			uncertainty: 'LOW',
			irreversibility: 'LOW',
			securitySensitivity: 'NONE',
			regulatoryExposure: 'NONE'
		}
	};
	const producing = ProfessionalWorkUnitSchema.parse({
		...envelope(producerId, 'PROFESSIONAL_WORK_UNIT', 'EXECUTING'),
		...unitBody,
		pwuTypeId: producerTypeId,
		pwuKind: 'DELIVERY',
		title: 'Deliver upstream work',
		dependencyIds: [],
		workLifecycleState: 'EXECUTING',
		executionState: 'QUEUED',
		assuranceState: 'UNASSESSED',
		activeExecutionPlanId: planId
	});
	const person = ProfessionalWorkUnitSchema.parse({
		...envelope(pwuId, 'PROFESSIONAL_WORK_UNIT', 'PROPOSED'),
		...unitBody,
		pwuTypeId: acceptanceTypeId,
		pwuKind: kind,
		title: 'Consider release candidate',
		dependencyIds: [producerId],
		workLifecycleState: 'PROPOSED',
		executionState: 'NOT_PLANNED',
		assuranceState: 'UNASSESSED'
	});
	for (const unit of [producing, person]) {
		seed(
			unit,
			PwuProposedPayloadSchema.parse({
				pwuId: unit.id,
				pwuTypeId: unit.pwuTypeId,
				isLocalExtension: false,
				pwuKind: unit.pwuKind,
				title: unit.title,
				intentId,
				workLifecycleState: 'PROPOSED',
				executionState: 'NOT_PLANNED',
				assuranceState: 'UNASSESSED',
				shapeIntegrityState: 'PRESERVED'
			})
		);
	}
	seed(
		ExecutionPlanSchema.parse({
			...envelope(planId, 'EXECUTION_PLAN', 'ACTIVE'),
			workUnitId: producerId,
			planVersion: 1,
			steps: [
				{
					id: stepId,
					executionPlanId: planId,
					stepType: 'TRANSFORMATION',
					purpose: 'Record a deterministic delivery.',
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
			terminationPolicy: {},
			status: 'ACTIVE',
			authorizedRuntimeBindingIds: []
		})
	);
	const started = arrange('StartExecutionStep', 'EXECUTION_PLAN', planId, { stepId });
	function recordArtifact(artifactId: string, content: string) {
		return arrange('RecordArtifact', 'ARTIFACT', artifactId, {
			artifactId,
			artifactType: 'work-product',
			mediaType: 'text/plain',
			storageProvider: 'fixture:content',
			storageKey: 'fixture/' + artifactId,
			contentHash: 'sha256:' + sha256Hex(content),
			byteSize: Buffer.byteLength(content, 'utf8'),
			producingPwuId: producerId,
			producingExecutionAttemptId: attempt,
			securityClassification: 'unclassified',
			retentionClass: 'retained-by-participation',
			status: 'recorded'
		});
	}
	const delivery = recordArtifact(deliveryId, bytes);
	recordArtifact(secondArtifactId, otherBytes);
	const successful = arrange('CompleteExecutionStep', 'EXECUTION_PLAN', planId, {
		executionStepId: stepId,
		executionAttemptId: mintId('EXECUTION_ATTEMPT'),
		resultStatus: 'SUCCEEDED',
		outputArtifactIds: [deliveryId, secondArtifactId],
		proposedEvidenceIds: [],
		detectedAssumptionIds: [],
		structuredResult: {},
		executionProvenance: {
			executedBy: producer,
			producingExecutionAttemptId: attempt,
			originType: 'DERIVED'
		}
	});
	// Acceptance is an existing condition of the fixture, not an effect of this new command.
	seed(
		ProfessionalWorkUnitSchema.parse({
			...producing,
			revision: 1,
			lifecycleStatus: 'SATISFIED',
			workLifecycleState: 'SATISFIED',
			executionState: 'SUCCEEDED',
			assuranceState: 'SATISFIED'
		}),
		undefined,
		0
	);
	const baseline = arrange('CreateBaseline', 'BASELINE', baselineId, {
		baselineType: 'RELEASE',
		itemObjectIds: [deliveryId]
	});
	arrange('CreateBaseline', 'BASELINE', otherBaselineId, {
		baselineType: 'RELEASE',
		itemObjectIds: [secondArtifactId]
	});

	function readyPromotion() {
		arrange('SubmitBaselineForReview', 'BASELINE', baselineId, {});
		arrange('ApproveBaseline', 'BASELINE', baselineId, {});
	}
	function effectivePromotionDecision(decisionType: 'APPROVAL' | 'PROMOTE_BASELINE') {
		const id = mintId('DECISION');
		const selectedOption = decisionType === 'APPROVAL' ? 'ACCEPT' : 'PROMOTE';
		const rationale = 'The fixture sponsor reviewed this exact release and its retained delivery.';
		arrange(
			'ProposeDecision',
			'DECISION',
			id,
			{
				decisionType,
				subjectObjectIds: [baselineId, deliveryId],
				selectedOption,
				rationale,
				authority: sponsor
			},
			sponsorHandle
		);
		arrange(
			'ApproveDecision',
			'DECISION',
			id,
			{
				selectedOption,
				rationale,
				consideredEvidenceIds: [],
				consideredObservationIds: [],
				subjectSemanticVersions: {
					[baselineId]: candidate.baselineSemanticVersion,
					[deliveryId]: candidate.deliveryArtifactSemanticVersion
				}
			},
			sponsorHandle
		);
		expect(engine.loadObject(id)?.state).toMatchObject({
			decisionType,
			status: 'EFFECTIVE',
			subjectObjectIds: [baselineId, deliveryId],
			subjectSemanticVersions: {
				[baselineId]: candidate.baselineSemanticVersion,
				[deliveryId]: candidate.deliveryArtifactSemanticVersion
			}
		});
		return id;
	}
	function promote(promotionDecisionId: string) {
		return send(
			sponsorHandle,
			'PromoteBaseline',
			'BASELINE',
			baselineId,
			{
				promotionDecisionId,
				expectedItemObjectVersions: [
					{
						objectId: deliveryId,
						semanticVersion: candidate.deliveryArtifactSemanticVersion,
						contentHash: candidate.deliveryContentHash
					}
				],
				requiredAssessmentIds: []
			},
			engine.loadObject(baselineId)!.revision
		);
	}

	const snapshot = () => ({
		events: engine.readAllEvents(),
		objects: [
			undertakingId,
			pwuId,
			producerId,
			planId,
			deliveryId,
			secondArtifactId,
			baselineId,
			otherBaselineId
		].map((id) => ({ id, ...engine.loadObject(id) }))
	});
	function confirmOn(
		handle: AuthedEngineHandle,
		payload: ConfirmBaselineAcceptanceCandidatePayload = candidate
	) {
		return send(
			handle,
			'ConfirmBaselineAcceptanceCandidate',
			'PROFESSIONAL_WORK_UNIT',
			pwuId,
			payload,
			handle.loadObject(pwuId)!.revision
		);
	}
	return {
		engine,
		store,
		pwuId,
		producerId,
		planId,
		acceptanceTypeId,
		secondArtifactId,
		candidate,
		confirmAt: (aggregate: string) => send(sponsorHandle, 'ConfirmBaselineAcceptanceCandidate', aggregate, pwuId, candidate),
		forkAsSponsor: () => sponsorHandle.fork(),
		confirmOn,
		otherBaselineId,
		authorize,
		snapshot,
		started,
		delivery,
		successful,
		baseline,
		readyPromotion,
		effectivePromotionDecision,
		promote,
		confirm(
			payload: ConfirmBaselineAcceptanceCandidatePayload = candidate,
			as: 'sponsor' | 'ordinary' = 'sponsor'
		) {
			return confirmOn(as === 'sponsor' ? sponsorHandle : producerHandle, payload);
		}
	};
}

it('D79 native confirmation writes one sponsor fact for the exact candidate and a new-key repeat is a duplicate', () => {
	const f = fixture();
	const before = f.snapshot();
	const proofEventIds = [f.started, f.delivery, f.successful, f.baseline].map(
		(result) => result.producedEventIds[0]
	);
	const proofEvents = before.events.filter(({ eventId }) => proofEventIds.includes(eventId));
	expect(proofEvents.map(({ eventType }) => eventType)).toEqual([
		'ExecutionStepStarted',
		'ArtifactRecorded',
		'ExecutionStepSucceeded',
		'BaselineCreated'
	]);
	expect(proofEvents[2]?.payload).toMatchObject({
		outputArtifactIds: [f.candidate.deliveryArtifactId, expect.any(String)]
	});

	const result = f.confirm();
	expect(result.status, result.error?.message).toBe('ACCEPTED');
	expect(result.producedEventIds).toHaveLength(1);
	const after = f.snapshot();
	expect(after.events.slice(0, before.events.length)).toEqual(before.events);
	expect(after.events.slice(before.events.length)).toEqual([
		expect.objectContaining({
			eventId: result.producedEventIds[0],
			eventType: confirmed,
			aggregateType: 'PROFESSIONAL_WORK_UNIT',
			aggregateId: f.pwuId,
			actor: expect.objectContaining(sponsor),
			payload: { ...f.candidate, pwuId: f.pwuId }
		})
	]);
	expect(f.authorize).toHaveBeenCalledExactlyOnceWith(expect.objectContaining(sponsor), {
		...f.candidate,
		pwuId: f.pwuId
	});
	expect(after.objects.filter((row) => row.id !== f.pwuId)).toEqual(
		before.objects.filter((row) => row.id !== f.pwuId)
	);
	const person = after.objects.find((row) => row.id === f.pwuId);
	expect(person).toMatchObject({
		semanticVersion: f.candidate.pwuSemanticVersion,
		state: {
			workLifecycleState: 'PROPOSED',
			executionState: 'NOT_PLANNED',
			assuranceState: 'UNASSESSED'
		}
	});

	const repeat = f.confirm();
	expect(repeat).toMatchObject({ status: 'DUPLICATE', producedEventIds: result.producedEventIds });
	expect(repeat.commandId).not.toBe(result.commandId);
	expect(f.snapshot()).toEqual(after);
});

it('D79 native confirmation denies a valid request with no configured host authority', () => {
	const f = fixture('absent');
	const before = f.snapshot();
	expect(f.confirm()).toMatchObject({
		status: 'UNAUTHORIZED',
		error: { code: 'RPH_AUTHORITY_INSUFFICIENT' },
		producedEventIds: []
	});
	expect(f.snapshot()).toEqual(before);
});

it('D79 native confirmation keeps the configured sponsor authority on the canonical Workbench', () => {
	const f = fixture();
	const fork = f.forkAsSponsor();
	try {
		const before = f.snapshot();
		const forkEvents = fork.readAllEvents();
		const forkUnit = fork.loadObject(f.pwuId);
		expect(forkUnit).toBeDefined();
		expect(f.confirmOn(fork)).toMatchObject({
			status: 'UNAUTHORIZED',
			error: { code: 'RPH_AUTHORITY_INSUFFICIENT' },
			producedEventIds: []
		});
		expect(f.authorize).not.toHaveBeenCalled();
		expect(fork.readAllEvents()).toEqual(forkEvents);
		expect(fork.loadObject(f.pwuId)).toEqual(forkUnit);
		expect(f.snapshot()).toEqual(before);

		expect(f.confirm()).toMatchObject({ status: 'ACCEPTED' });
		expect(f.authorize).toHaveBeenCalledTimes(1);
		expect(fork.readAllEvents()).toEqual(forkEvents);
		expect(fork.loadObject(f.pwuId)).toEqual(forkUnit);
	} finally {
		fork.close();
	}
});

it('D79 native confirmation denies an authenticated ordinary human outside the sponsor grant', () => {
	const f = fixture();
	const before = f.snapshot();
	expect(f.confirm(f.candidate, 'ordinary')).toMatchObject({
		status: 'UNAUTHORIZED',
		error: { code: 'RPH_AUTHORITY_INSUFFICIENT' },
		producedEventIds: []
	});
	expect(f.snapshot()).toEqual(before);
});

it('D79 native confirmation refuses a genuine RELEASE candidate without the named delivery and a mismatched digest', () => {
	const f = fixture();
	const before = f.snapshot();
	const attempts = [
		{ ...f.candidate, baselineId: f.otherBaselineId },
		{ ...f.candidate, deliveryContentHash: 'sha256:' + sha256Hex('Different retained bytes.') }
	];
	for (const attempt of attempts) {
		expect(f.confirm(attempt)).toMatchObject({
			status: 'REJECTED',
			error: { code: 'RPH_VALIDATION_SEMANTIC_FAILED' },
			producedEventIds: []
		});
		expect(f.snapshot()).toEqual(before);
	}
});

it('D79 native confirmation requires dedicated promotion authority and generic approval leaves no effect', () => {
	const f = fixture();
	const confirmation = f.confirm();
	expect(confirmation.status, confirmation.error?.message).toBe('ACCEPTED');
	f.readyPromotion();

	const approvalId = f.effectivePromotionDecision('APPROVAL');
	const before = f.snapshot();
	const refused = f.promote(approvalId);
	expect(refused).toMatchObject({
		status: 'REJECTED',
		error: { code: 'RPH_INVARIANT_VIOLATION' },
		producedEventIds: []
	});
	expect(refused.error?.message).toContain('requires a dedicated PROMOTE_BASELINE Decision');
	expect(f.snapshot()).toEqual(before);

	const promotionDecisionId = f.effectivePromotionDecision('PROMOTE_BASELINE');
	const promoted = f.promote(promotionDecisionId);
	expect(promoted.status, promoted.error?.message).toBe('ACCEPTED');
	expect(f.engine.loadObject(f.candidate.baselineId)?.state).toMatchObject({
		status: 'AUTHORITATIVE',
		promotionDecisionId
	});
	expect(
		f.engine.readAllEvents().filter(({ eventId }) => promoted.producedEventIds.includes(eventId))
	).toEqual([
		expect.objectContaining({
			eventType: 'BaselinePromoted',
			aggregateId: f.candidate.baselineId,
			payload: expect.objectContaining({ baselineType: 'RELEASE', promotionDecisionId })
		})
	]);
});

it('D79 native confirmation keeps legacy generic approval promotion for an unconfirmed RELEASE Baseline', () => {
	const f = fixture();
	f.readyPromotion();
	const approvalId = f.effectivePromotionDecision('APPROVAL');

	const promoted = f.promote(approvalId);
	expect(promoted.status, promoted.error?.message).toBe('ACCEPTED');
	expect(f.engine.loadObject(f.candidate.baselineId)?.state).toMatchObject({
		status: 'AUTHORITATIVE',
		promotionDecisionId: approvalId
	});
	expect(f.engine.readAllEvents().some(({ eventType }) => eventType === confirmed)).toBe(false);
});

describe('D79 native confirmation, one recorded fact at a time', () => {
	type Fixture = ReturnType<typeof fixture>;
	type Candidate = Fixture['candidate'];
	/** What the handler reads otherwise than it was recorded, and the candidate it is asked to confirm. */
	type Altered = {
		readonly objects?: Readonly<Record<string, (row: StoredObject) => Partial<StoredObject>>>;
		readonly events?: (events: readonly DomainEvent[]) => readonly DomainEvent[];
		readonly candidate?: Partial<Candidate>;
	};
	type Alter = (f: Fixture) => Altered;
	const read = (f: Fixture, { objects = {}, events = (all) => all }: Altered) => {
		f.store.objectAs = (id, row) => ({ ...row, ...objects[id]?.(row) });
		f.store.eventsAs = (all) => [...events(all)];
	};
	const confirmReading = (f: Fixture, altered: Altered) => {
		read(f, altered);
		return f.confirm({ ...f.candidate, ...altered.candidate });
	};
	const present = (fields: object) => Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
	const inState = (change: object) => (row: StoredObject) => ({ state: present({ ...(row.state as object), ...change }) });
	const events = {
		payload: (eventType: string, aggregateId: string, change: object) => (all: readonly DomainEvent[]) => all.map((event) =>
			event.eventType === eventType && event.aggregateId === aggregateId ? { ...event, payload: present({ ...(event.payload as object), ...change }) } : event),
		without: (eventType: string, aggregateId: string) => (all: readonly DomainEvent[]) => all.filter((event) => event.eventType !== eventType || event.aggregateId !== aggregateId),
		/** The event once more, changed, put last or first. */
		again: (eventType: string, aggregateId: string, change: Partial<DomainEvent> = {}, side: 'last' | 'first' = 'last') => (all: readonly DomainEvent[]) => {
			const copy = { ...all.find((event) => event.eventType === eventType && event.aggregateId === aggregateId)!, eventId: 'evt_again', ...change };
			return side === 'last' ? [...all, copy] : [copy, ...all];
		}
	};
	const STEP = 'The current Undertaking or proposed Baseline Acceptance step does not match.';
	const LEAF = 'Baseline candidate confirmation requires a startable person leaf.';
	const BASELINE = 'Select a current RELEASE candidate containing the exact delivery version.';
	const DELIVERY = 'The selected candidate delivery must match the recorded product of accepted input work.';
	const COMPLETION = 'The producer’s latest successful completion does not name this work product.';
	const unit = (change: object): Alter => (f) => ({ objects: { [f.pwuId]: inState(change) } });
	const type = (change: object): Alter => (f) => ({ objects: { [f.acceptanceTypeId]: inState(change) } });
	const baseline = (change: object): Alter => (f) => ({ objects: { [f.candidate.baselineId]: inState(change) } });
	const items = (list: (f: Fixture) => readonly object[]): Alter => (f) => baseline({ itemObjectVersions: list(f) })(f);
	const item = (f: Fixture, change: object = {}) => ({ objectId: f.candidate.deliveryArtifactId, semanticVersion: 1, ...change });
	const delivery = (change: object): Alter => (f) => ({ objects: { [f.candidate.deliveryArtifactId]: inState(change) } });
	const recording = (change: object): Alter => (f) => ({ events: events.payload('ArtifactRecorded', f.candidate.deliveryArtifactId, change) });
	/** One fact of the delivery, the same in its object and its recording. */
	const recorded = (change: object): Alter => (f) => ({ ...delivery(change)(f), ...recording(change)(f) });
	const birth = (change: object): Alter => (f) => ({ events: events.payload('BaselineCreated', f.candidate.baselineId, change) });
	const as = (id: (f: Fixture) => string, change: Partial<StoredObject>): Alter => (f) => ({ objects: { [id(f)]: () => change } });

	it.each<[string, Alter, string]>([
		['the step names no type', unit({ pwuTypeId: undefined }), 'The Baseline Acceptance step has no current type.'],
		['the Undertaking is another type of object', as((f) => f.candidate.undertakingId, { objectType: 'PWA' }), STEP],
		['the Undertaking has moved to another version', as((f) => f.candidate.undertakingId, { semanticVersion: 2 }), STEP],
		['the step is another type of object', unit({ objectType: 'BASELINE' }), STEP],
		['the step is of another Undertaking', unit({ undertakingId: 'und_other' }), STEP],
		['the step has moved to another version', as((f) => f.pwuId, { semanticVersion: 2 }), STEP],
		['the step has started', unit({ workLifecycleState: 'EXECUTING' }), STEP],
		['the step’s type is another type of object', as((f) => f.acceptanceTypeId, { objectType: 'PWA' }), STEP],
		['the step’s type is of another kind', type({ pwuKind: 'DELIVERY' }), STEP],
		['the step is a model’s', type({ workDischarge: 'MODEL' }), LEAF],
		['the step waits for work not yet accepted', (f) => ({ objects: { [f.producerId]: inState({ workLifecycleState: 'EXECUTING' }) } }), LEAF],
		['the step has a child', (f) => ({ objects: { [f.producerId]: inState({ parentWorkUnitId: f.pwuId }) } }), LEAF],
		['the Baseline is another type of object', as((f) => f.candidate.baselineId, { objectType: 'ARTIFACT' }), BASELINE],
		['the Baseline has moved to another version', as((f) => f.candidate.baselineId, { semanticVersion: 2 }), BASELINE],
		['the Baseline is malformed', baseline({ unknownField: true }), BASELINE],
		['the Baseline is no release', baseline({ baselineType: 'ARCHITECTURE' }), BASELINE],
		['the Baseline is under review', baseline({ status: 'UNDER_REVIEW' }), BASELINE],
		['the Baseline lists nothing', items(() => []), BASELINE],
		['the Baseline lists another product too', items((f) => [item(f), { objectId: f.secondArtifactId, semanticVersion: 1 }]), BASELINE],
		['the Baseline lists another product', items((f) => [{ objectId: f.secondArtifactId, semanticVersion: 1 }]), BASELINE],
		['the Baseline lists another version of the delivery', items((f) => [item(f, { semanticVersion: 2 })]), BASELINE],
		['the Baseline lists the delivery with other content', items((f) => [item(f, { contentHash: 'sha256:' + sha256Hex('Other bytes.') })]), BASELINE],
		['the delivery is another type of object', as((f) => f.candidate.deliveryArtifactId, { objectType: 'EVIDENCE' }), DELIVERY],
		['the delivery has moved to another version', as((f) => f.candidate.deliveryArtifactId, { semanticVersion: 2 }), DELIVERY],
		['the delivery is malformed', delivery({ unknownField: true }), DELIVERY],
		['the delivery is not in the recorded state', delivery({ status: 'draft' }), DELIVERY],
		['the delivery is no work product', delivery({ artifactType: 'document' }), DELIVERY],
		['the delivery’s hash is no SHA-256 digest', (f) => ({ ...recorded({ contentHash: 'md5:fixture' })(f), candidate: { deliveryContentHash: 'md5:fixture' } }), DELIVERY],
		['the delivery has other content', delivery({ contentHash: 'sha256:' + sha256Hex('Other bytes.') }), DELIVERY],
		['the delivery has no stored content', recorded({ storageKey: '' }), DELIVERY],
		['the delivery names no producing unit', recorded({ producingPwuId: undefined }), DELIVERY],
		['the delivery names no producing attempt', recorded({ producingExecutionAttemptId: undefined }), DELIVERY],
		['the delivery comes from no input of the step', unit({ dependencyIds: [] }), DELIVERY],
		['the delivery was never recorded', (f) => ({ events: events.without('ArtifactRecorded', f.candidate.deliveryArtifactId) }), DELIVERY],
		['the delivery was recorded twice', (f) => ({ events: events.again('ArtifactRecorded', f.candidate.deliveryArtifactId, {}, 'first') }), DELIVERY],
		['the Baseline was never created', (f) => ({ events: events.without('BaselineCreated', f.candidate.baselineId) }), DELIVERY],
		['the Baseline was created twice', (f) => ({ events: events.again('BaselineCreated', f.candidate.baselineId) }), DELIVERY],
		['the Baseline was created before the delivery was recorded', (f) => ({ events: (all) => events.without('BaselineCreated', f.candidate.baselineId)(all)
			.reduce<DomainEvent[]>((kept, event) => event.eventType === 'ArtifactRecorded' && event.aggregateId === f.candidate.deliveryArtifactId
				? [...kept, all.find((born) => born.eventType === 'BaselineCreated' && born.aggregateId === f.candidate.baselineId)!, event] : [...kept, event], []) }), DELIVERY],
		['the delivery’s recording is malformed', recording({ unknownField: true }), DELIVERY],
		['the delivery was recorded as no work product', recording({ artifactType: 'document' }), DELIVERY],
		['the delivery was recorded in another state', recording({ status: 'draft' }), DELIVERY],
		['the delivery was recorded with other stored content', recording({ storageKey: 'fixture/other' }), DELIVERY],
		['the delivery was recorded with another hash', recording({ contentHash: 'sha256:' + sha256Hex('Other bytes.') }), DELIVERY],
		['the delivery was recorded for another unit', recording({ producingPwuId: 'pwu_other' }), DELIVERY],
		['the delivery was recorded for another attempt', recording({ producingExecutionAttemptId: 'step_other#1' }), DELIVERY],
		['the Baseline’s creation is malformed', birth({ unknownField: true }), DELIVERY],
		['the Baseline was created as no release', birth({ baselineType: 'ARCHITECTURE' }), DELIVERY],
		['the Baseline was created under review', birth({ status: 'UNDER_REVIEW' }), DELIVERY],
		['the Baseline was created with another product too', (f) => birth({ itemObjectIds: [f.candidate.deliveryArtifactId, f.secondArtifactId] })(f), DELIVERY],
		['the Baseline was created with another product', (f) => birth({ itemObjectIds: [f.secondArtifactId] })(f), DELIVERY],
		['the producer’s plan is another type of object', as((f) => f.planId, { objectType: 'DECISION' }), COMPLETION],
		['the producer completed again with another product', (f) => ({ events: (all) => events.payload('ExecutionStepSucceeded', f.planId, { outputArtifactIds: [f.secondArtifactId] })(all) }), COMPLETION]
	])('refuses when %s', (_fact, alter, message) => {
		const f = fixture();
		const before = f.snapshot();
		expect(confirmReading(f, alter(f))).toMatchObject({ status: 'REJECTED', error: { code: 'RPH_VALIDATION_SEMANTIC_FAILED', message }, producedEventIds: [] });
		read(f, {});
		expect(f.snapshot()).toEqual(before);
	});

	it.each<[string, Alter]>([
		['the Baseline lists the delivery with its content', items((f) => [item(f, { contentHash: f.candidate.deliveryContentHash })])],
		['another type of record has the delivery’s ID', (f) => ({ events: events.again('ArtifactRecorded', f.candidate.deliveryArtifactId, { aggregateType: 'EVIDENCE' }) })],
		['the delivery has another type of event', (f) => ({ events: events.again('ArtifactRecorded', f.candidate.deliveryArtifactId, { eventType: 'ArtifactRetained' }) })],
		['another type of record has the Baseline’s ID', (f) => ({ events: events.again('BaselineCreated', f.candidate.baselineId, { aggregateType: 'ARTIFACT' }) })],
		['the Baseline has another type of event', (f) => ({ events: events.again('BaselineCreated', f.candidate.baselineId, { eventType: 'BaselineNoted' }) })]
	])('confirms when %s', (_fact, alter) => {
		const f = fixture();
		expect(confirmReading(f, alter(f))).toMatchObject({ status: 'ACCEPTED' });
	});

	it('passes over another Undertaking’s unit that names the step as its parent', () => {
		const f = fixture();
		// The companion output's ID stands for a foreign unit: its record is read as a unit of another Undertaking, under the step.
		const foreign: Altered = {
			objects: { [f.secondArtifactId]: () => ({ objectType: 'PROFESSIONAL_WORK_UNIT', state: { objectType: 'PROFESSIONAL_WORK_UNIT',
				undertakingId: 'und_other', parentWorkUnitId: f.pwuId, workLifecycleState: 'PROPOSED' } }) },
			events: events.again('PwuProposed', f.producerId, { aggregateId: f.secondArtifactId })
		};
		expect(confirmReading(f, foreign)).toMatchObject({ status: 'ACCEPTED' });
	});

	it('refuses a child of the step only where its record is a unit', () => {
		const child = (f: Fixture, objectType: string): Altered => ({
			objects: { [f.secondArtifactId]: () => ({ objectType, state: { undertakingId: f.candidate.undertakingId, parentWorkUnitId: f.pwuId, workLifecycleState: 'PROPOSED' } }) },
			events: events.again('PwuProposed', f.producerId, { aggregateId: f.secondArtifactId })
		});
		const unitChild = fixture();
		expect(confirmReading(unitChild, child(unitChild, 'PROFESSIONAL_WORK_UNIT'))).toMatchObject({ status: 'REJECTED', error: { message: LEAF } });
		const otherChild = fixture();
		expect(confirmReading(otherChild, child(otherChild, 'ARTIFACT'))).toMatchObject({ status: 'ACCEPTED' });
	});

	it('refuses a command aimed at another type of record', () => {
		expect(fixture().confirmAt('BASELINE')).toMatchObject({ status: 'REJECTED', error: { message: 'Baseline candidate confirmation targets a Professional Work Unit.' } });
	});

	it('refuses an agent, though the host would grant it', () => {
		const f = fixture('sponsor', 'AGENT');
		expect(f.confirm()).toMatchObject({ status: 'UNAUTHORIZED', error: { code: 'RPH_AUTHORITY_INSUFFICIENT' } });
	});

	const later = (change: Partial<DomainEvent>): Alter => (f) => ({ events: events.again(confirmed, f.pwuId, change) });
	it.each<[string, Alter, 'DUPLICATE' | 'ACCEPTED']>([
		['by an agent in the sponsor’s name', later({ actor: { ...sponsor, actorType: 'AGENT' } }), 'ACCEPTED'],
		['by another person', later({ actor: { ...sponsor, actorId: producer.actorId } }), 'ACCEPTED'],
		['in another session', later({ actor: { ...sponsor, executionInstanceId: 'another-session' } }), 'ACCEPTED'],
		['in a malformed event', later({ payload: { unknownField: true } }), 'ACCEPTED'],
		['for another Baseline', (f) => later({ payload: { ...f.candidate, pwuId: f.pwuId, baselineId: f.otherBaselineId } })(f), 'ACCEPTED'],
		['for another step', later({ aggregateId: 'pwu_other', payload: {} }), 'DUPLICATE'],
		['under another type of record', later({ aggregateType: 'BASELINE', payload: {} }), 'DUPLICATE'],
		['by nobody: the step’s later event is of another type', later({ eventType: 'PwuStateChanged', payload: {} }), 'DUPLICATE']
	])('answers a repeat of a candidate last confirmed %s', (_fact, alter, status) => {
		const f = fixture();
		expect(f.confirm()).toMatchObject({ status: 'ACCEPTED' });
		expect(confirmReading(f, alter(f))).toMatchObject({ status });
	});

	it.each<[string, Alter]>([
		['under another type of record', () => ({ events: (all) => all.map((event) => event.eventType === confirmed ? { ...event, aggregateType: 'BASELINE' } : event) })],
		['by an agent', () => ({ events: (all) => all.map((event) => event.eventType === confirmed ? { ...event, actor: { ...sponsor, actorType: 'AGENT' } } : event) })],
		['in a malformed event', (f) => ({ events: events.payload(confirmed, f.pwuId, { unknownField: true }) })],
		['for another step than its own', (f) => ({ events: events.payload(confirmed, f.pwuId, { pwuId: 'pwu_other' }) })],
		['for another Baseline', (f) => ({ events: events.payload(confirmed, f.pwuId, { baselineId: f.otherBaselineId }) })],
		['in an event of another type', () => ({ events: (all) => all.map((event) => event.eventType === confirmed ? { ...event, eventType: 'PwuStateChanged' } : event) })]
	])('lets a generic approval promote a Baseline that was confirmed only %s', (_fact, alter) => {
		const f = fixture();
		expect(f.confirm()).toMatchObject({ status: 'ACCEPTED' });
		f.readyPromotion();
		const approvalId = f.effectivePromotionDecision('APPROVAL');
		read(f, alter(f));
		expect(f.promote(approvalId)).toMatchObject({ status: 'ACCEPTED' });
	});
});
