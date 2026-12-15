// D80 / N7 and L17c-4b rulings 130–131: prepare only the verified working copy, after 00-inherited.
// The native events and their command receipts make the preparation replayable. The runner writes once;
// a live worker reads a single SQLite snapshot and returns the original preparation revision.
import type { DatabaseSync } from 'node:sqlite';
import { ulid } from 'ulid';
import {
	DEFAULT_CONTEXT_ASSEMBLY_POLICY,
	LOOP_CONTEXT_ASSEMBLY_POLICY
} from '@janumipwb/rph-application';
import {
	DomainEventSchema,
	type ActorReference,
	type DomainCommand,
	type DomainEvent
} from '@janumipwb/rph-contracts';
import { contentHash } from '@janumipwb/rph-contracts/hash';
import { createEngine, seedAdditivePolicies } from '@janumipwb/rph-engine';
import { createSqliteDriver, SqliteStorageAdapter } from '@janumipwb/rph-persistence';
import { ontology, validateOntology } from '@janumipwb/rph-product-realization-pwa';
import { HISTORIAN_POLICY_ID } from '../../apps/rph-demo/src/lib/server/assurance/assurance-stage-roles.js';
import {
	actingActor,
	SESSION_CREDENTIAL,
	standaloneAuthenticator,
	SYSTEM_CREDENTIAL
} from '../../apps/rph-demo/src/lib/server/identity.js';
import {
	comparedPolicyOf,
	policyFieldDifferences
} from '../../apps/rph-demo/src/lib/server/measurement/policy-form.js';
import { objectOf } from './continuation-receipt.js';

export interface NativePreparationWitness {
	readonly policyRevision: { readonly policyId: string; readonly revision: number };
	readonly inheritedEventCutoff: { readonly eventCount: number; readonly lastEventId: string };
}

export type InheritedEventBoundary = NativePreparationWitness['inheritedEventCutoff'] & {
	readonly sequence: bigint;
};

type SqlReadValue = string | number | bigint;

export interface NativePreparationReader {
	prepare(sql: string): {
		all(...parameters: SqlReadValue[]): Record<string, unknown>[];
		get(...parameters: SqlReadValue[]): Record<string, unknown> | undefined;
		iterate(...parameters: SqlReadValue[]): IterableIterator<Record<string, unknown>>;
	};
}

interface StoredObject {
	readonly id: string;
	readonly revision: number;
	readonly semanticVersion: number;
	readonly state: Record<string, unknown>;
}

interface Preparation {
	readonly historian: StoredObject;
	readonly defaultContext: StoredObject;
	readonly loop: StoredObject | undefined;
	readonly edit: { readonly policyId: string; readonly applicability: unknown } | undefined;
	readonly correlationId: string;
	readonly eventCount: number;
}

const POLICY = 'ASSURANCE_POLICY';
const CONTEXT = 'CONTEXT_ASSEMBLY_POLICY';
const LOOP_ID = LOOP_CONTEXT_ASSEMBLY_POLICY.policyId;
const AUTHENTICATE = standaloneAuthenticator();
const ENGINE_DEPS = { ontology, validateOntology, authenticate: AUTHENTICATE };
const AUTHORITY = AUTHENTICATE.authenticate(SESSION_CREDENTIAL);
const OPTION = 'Prepare the continued Phase 7 policies';
type PreparationCommandType =
	'ProposeDecision' | 'ApproveDecision' | 'EditAssurancePolicy' | 'CreateContextAssemblyPolicy';
type PreparationCommand = DomainCommand & { readonly commandType: PreparationCommandType };

const RATIONALE =
	'D80 and N7 prepare the verified continued run under REG-D-166 (3). ' +
	'Bring the active Historian applicability to the seed form in place (REG-F-680) and create the canonical ctx-default-loop where needed.';

function refuse(reason: string): never {
	throw new Error(`continued boot N7 preparation refused: ${reason}`);
}

let seedForm: Record<string, unknown> | undefined;
function canonicalHistorian(): Record<string, unknown> {
	if (seedForm) return seedForm;
	const engine = createEngine(ENGINE_DEPS);
	try {
		seedAdditivePolicies(engine.as(SYSTEM_CREDENTIAL));
		const policy = engine.loadObject(HISTORIAN_POLICY_ID);
		if (!policy) refuse(`the seed lacks ${HISTORIAN_POLICY_ID}`);
		seedForm = comparedPolicyOf(objectOf(policy.state));
		return seedForm;
	} finally {
		engine.close();
	}
}

function storedObjects(db: NativePreparationReader, type: string, id?: string): StoredObject[] {
	const query =
		'SELECT id, revision, semantic_version, state FROM professional_work_objects WHERE object_type = ?';
	const rows =
		id === undefined
			? db.prepare(query).all(type)
			: db.prepare(`${query} AND id = ?`).all(type, id);
	return rows.map((row) => ({
		id: String(row.id),
		revision: Number(row.revision),
		semanticVersion: Number(row.semantic_version),
		state: objectOf(JSON.parse(String(row.state)) as unknown)
	}));
}

function sameContent(value: unknown, other: unknown): boolean {
	return contentHash(value) === contentHash(other);
}

function stateAt(db: NativePreparationReader, id: string, revision: number): StoredObject | undefined {
	const row = db
		.prepare(
			'SELECT semantic_version, state FROM professional_work_object_versions WHERE id = ? AND revision = ?'
		)
		.get(id, revision);
	return (
		row && {
			id,
			revision,
			semanticVersion: Number(row.semantic_version),
			state: objectOf(JSON.parse(String(row.state)) as unknown)
		}
	);
}

function hasStateHistory(db: NativePreparationReader, object: StoredObject, type: string): boolean {
	const version = stateAt(db, object.id, object.revision);
	const event = db
		.prepare(
			'SELECT aggregate_revision FROM domain_events WHERE aggregate_id = ? AND aggregate_type = ? ORDER BY aggregate_revision DESC LIMIT 1'
		)
		.get(object.id, type);
	return (
		event?.aggregate_revision === object.revision &&
		version?.semanticVersion === object.semanticVersion &&
		sameContent(version.state, object.state)
	);
}

function historianIn(db: NativePreparationReader, label: string): StoredObject {
	const [policy] = storedObjects(db, POLICY, HISTORIAN_POLICY_ID);
	if (!policy || policy.state.status !== 'ACTIVE')
		refuse(`${label} must hold ACTIVE ${HISTORIAN_POLICY_ID}`);
	if (!hasStateHistory(db, policy, POLICY))
		refuse(`${label} lacks versioned event history for ${HISTORIAN_POLICY_ID}`);
	return policy;
}

function contextIn(db: NativePreparationReader, policyId: string, label: string): StoredObject | undefined {
	const matches = storedObjects(db, CONTEXT).filter(({ state }) => state.policyId === policyId);
	if (matches.length > 1) refuse(`${label} has duplicate logical ${policyId} policies`);
	const [policy] = matches;
	if (
		policy &&
		(!/^ctxpol_[0-9A-HJKMNP-TV-Z]{26}$/.test(policy.id) || !hasStateHistory(db, policy, CONTEXT))
	)
		refuse(`${label} lacks native versioned context history for ${policyId}`);
	return policy;
}

function requireCanonicalLoop(loop: StoredObject | undefined, label: string): void {
	if (
		loop &&
		(!sameContent(
			loop.state.permittedSources ?? null,
			LOOP_CONTEXT_ASSEMBLY_POLICY.permittedSources
		) ||
			loop.state.lifecycleStatus !== 'ACTIVE')
	)
		refuse(`${label} has conflicting ${LOOP_ID} content`);
}

function checkHeldAssessments(db: NativePreparationReader): void {
	const assessments = db
		.prepare(
			"SELECT id FROM professional_work_objects WHERE object_type = 'ASSURANCE_ASSESSMENT' AND json_extract(state, '$.assurancePolicyId') = ? ORDER BY id"
		)
		.all(HISTORIAN_POLICY_ID);
	if (assessments.length > 0)
		refuse(
			`held assessments under ${HISTORIAN_POLICY_ID} prevent its in-place edit (${assessments.map(({ id }) => id).join(', ')})`
		);
}

function neededPreparation(
	sealed: DatabaseSync,
	cutoff: InheritedEventBoundary,
	runScope: string
): Preparation {
	const historian = historianIn(sealed, 'the sealed record');
	const seed = canonicalHistorian();
	const differences = policyFieldDifferences(historian.state, seed);
	const outsideApplicability = differences.filter((field) => field !== 'applicability');
	if (outsideApplicability.length > 0)
		refuse(
			`the sealed ${HISTORIAN_POLICY_ID} differs from the seed in ${outsideApplicability.join(', ')} beside applicability`
		);
	if (differences.length > 0) checkHeldAssessments(sealed);
	const loop = contextIn(sealed, LOOP_ID, 'the sealed record');
	requireCanonicalLoop(loop, 'the sealed record');
	const defaultContext = contextIn(
		sealed,
		DEFAULT_CONTEXT_ASSEMBLY_POLICY.policyId,
		'the sealed record'
	);
	if (!defaultContext)
		refuse(`the sealed record lacks ${DEFAULT_CONTEXT_ASSEMBLY_POLICY.policyId}`);
	return {
		historian,
		defaultContext,
		loop,
		edit:
			differences.length > 0
				? { policyId: HISTORIAN_POLICY_ID, applicability: seed.applicability }
				: undefined,
		correlationId: `phase7-n7:${runScope}`,
		eventCount: cutoff.eventCount
	};
}

function n7Commands(
	plan: Preparation,
	actor: ActorReference,
	decisionId: string,
	contextId: string,
	issuedAt: string
): PreparationCommand[] {
	const common = { selectedOption: OPTION, rationale: RATIONALE, consideredObservationIds: [] };
	const command = (
		commandType: PreparationCommandType,
		targetAggregateType: string,
		targetAggregateId: string,
		payload: unknown,
		expectedRevision: number | undefined,
		causationId?: string
	): PreparationCommand => {
		const key = `${plan.correlationId}/${commandType}`;
		return {
			commandId: key,
			commandType,
			commandSchemaVersion: 1,
			targetAggregateType,
			targetAggregateId,
			payload,
			...(expectedRevision === undefined ? {} : { expectedRevision }),
			correlationId: plan.correlationId,
			idempotencyKey: key,
			issuedAt,
			...(causationId === undefined ? {} : { causationId })
		};
	};
	const approve = command(
		'ApproveDecision',
		'DECISION',
		decisionId,
		{
			...common,
			consideredEvidenceIds: [],
			subjectSemanticVersions: { [HISTORIAN_POLICY_ID]: plan.historian.semanticVersion }
		},
		0
	);
	const commands = [
		command(
			'ProposeDecision',
			'DECISION',
			decisionId,
			{
				...common,
				decisionType: 'APPROVAL',
				subjectObjectIds: [HISTORIAN_POLICY_ID],
				authority: actor
			},
			undefined
		),
		approve
	];
	if (plan.edit)
		commands.push(
			command(
				'EditAssurancePolicy',
				POLICY,
				HISTORIAN_POLICY_ID,
				plan.edit,
				plan.historian.revision,
				approve.commandId
			)
		);
	if (!plan.loop)
		commands.push(
			command(
				'CreateContextAssemblyPolicy',
				CONTEXT,
				contextId,
				LOOP_CONTEXT_ASSEMBLY_POLICY,
				undefined,
				approve.commandId
			)
		);
	return commands;
}

function persistedEvent(row: Record<string, unknown>): DomainEvent {
	const parsed = DomainEventSchema.safeParse(JSON.parse(String(row.payload)) as unknown);
	if (!parsed.success) refuse('the post-seal preparation event has an invalid native envelope');
	const event = parsed.data;
	if (
		row.event_id !== event.eventId ||
		row.event_type !== event.eventType ||
		row.aggregate_type !== event.aggregateType ||
		row.aggregate_id !== event.aggregateId ||
		row.aggregate_revision !== event.aggregateRevision ||
		row.correlation_id !== event.correlationId ||
		(row.causation_id ?? undefined) !== event.causationId ||
		(row.command_id ?? undefined) !== event.commandId ||
		row.occurred_at !== event.occurredAt ||
		row.recorded_at !== event.recordedAt
	)
		refuse(`post-seal event columns disagree with the envelope for ${event.eventId}`);
	return event;
}

function sameReceipt(db: NativePreparationReader, command: DomainCommand, event: DomainEvent): boolean {
	const row = db
		.prepare(
			'SELECT command_id, command_type, target_aggregate_id, status, produced_event_ids, payload_hash FROM command_receipts WHERE idempotency_key = ?'
		)
		.get(command.idempotencyKey);
	return (
		row?.command_id === command.commandId &&
		row.command_type === command.commandType &&
		row.target_aggregate_id === command.targetAggregateId &&
		row.status === 'ACCEPTED' &&
		row.produced_event_ids === JSON.stringify([event.eventId]) &&
		row.payload_hash === contentHash(command.payload)
	);
}

function expectedEffect(
	command: PreparationCommand,
	plan: Preparation
): {
	readonly eventType: string;
	readonly payload: unknown;
} {
	switch (command.commandType) {
		case 'ProposeDecision':
			return {
				eventType: 'DecisionProposed',
				payload: {
					decisionType: 'APPROVAL',
					subjectObjectIds: [HISTORIAN_POLICY_ID],
					selectedOption: OPTION,
					rationale: RATIONALE,
					authority: objectOf(command.payload).authority,
					status: 'PROPOSED'
				}
			};
		case 'ApproveDecision':
			return {
				eventType: 'DecisionEffective',
				payload: {
					decisionId: command.targetAggregateId,
					decisionType: 'APPROVAL',
					subjectObjectIds: [HISTORIAN_POLICY_ID],
					subjectSemanticVersions: { [HISTORIAN_POLICY_ID]: plan.historian.semanticVersion },
					selectedOption: OPTION,
					rationale: RATIONALE,
					effectiveAt: command.issuedAt
				}
			};
		case 'EditAssurancePolicy':
			return { eventType: 'AssurancePolicyEdited', payload: command.payload };
		case 'CreateContextAssemblyPolicy':
			return { eventType: 'ContextAssemblyPolicyCreated', payload: command.payload };
	}
}

function verifyWitness(
	db: NativePreparationReader,
	plan: Preparation,
	rows: readonly Record<string, unknown>[],
	laterScopedEvent: Record<string, unknown> | undefined
): { readonly revision: number; readonly loopId: string } {
	if (rows.length < 2 || laterScopedEvent)
		refuse('the working record has an incomplete or repeated ordered preparation witness');
	const events = rows.map(persistedEvent);
	const [proposal] = events;
	if (!proposal || !/^dec_[0-9A-HJKMNP-TV-Z]{26}$/.test(proposal.aggregateId))
		refuse('the working record does not begin its post-seal preparation with a native Decision');
	if (!AUTHORITY.ok) refuse('the standalone operator could not be authenticated');
	const actor = actingActor({ principal: AUTHORITY.principal });
	const loopId = plan.loop?.id ?? events.at(-1)?.aggregateId ?? '';
	const commands = n7Commands(plan, actor, proposal.aggregateId, loopId, proposal.occurredAt);
	if (events.length !== commands.length)
		refuse('the working record has an incomplete ordered preparation witness');
	for (const [index, command] of commands.entries()) {
		const event = events[index]!;
		const expected = expectedEffect(command, plan);
		if (
			event.eventType !== expected.eventType ||
			event.aggregateType !== command.targetAggregateType ||
			event.aggregateId !== command.targetAggregateId ||
			event.aggregateRevision !== (command.expectedRevision ?? -1) + 1 ||
			event.correlationId !== plan.correlationId ||
			event.commandId !== command.commandId ||
			event.causationId !== command.causationId ||
			event.occurredAt !== command.issuedAt ||
			!sameContent(event.actor, actor) ||
			!sameContent(event.payload, expected.payload) ||
			!sameReceipt(db, command, event)
		)
			refuse(
				`the ordered preparation witness does not match ${expected.eventType} at ${event.eventId}`
			);
	}
	const approval = events[1]!;
	const decision = stateAt(db, approval.aggregateId, approval.aggregateRevision);
	if (
		decision?.state.status !== 'EFFECTIVE' ||
		!sameContent(decision.state.authority ?? null, actor) ||
		!sameContent(decision.state.subjectSemanticVersions ?? null, {
			[HISTORIAN_POLICY_ID]: plan.historian.semanticVersion
		})
	)
		refuse(
			`the preparation Decision ${approval.aggregateId} lacks its effective authority and subject pin`
		);
	const edit = events.find(({ eventType }) => eventType === 'AssurancePolicyEdited');
	if (edit) {
		const policy = stateAt(db, edit.aggregateId, edit.aggregateRevision);
		if (
			policy?.semanticVersion !== plan.historian.semanticVersion ||
			policyFieldDifferences(policy.state, canonicalHistorian()).length > 0
		)
			refuse(`the preparation event ${edit.eventId} lacks its in-place Historian version`);
	}
	return { revision: edit?.aggregateRevision ?? plan.historian.revision, loopId };
}

/** The two readers have already compared the inherited prefix. The writable reader holds one SQLite snapshot. */
export function inspectNativePreparation(
	sealed: DatabaseSync,
	working: NativePreparationReader,
	cutoff: InheritedEventBoundary,
	runScope: string
): { readonly ready: NativePreparationWitness } | { readonly pending: Preparation } {
	const plan = neededPreparation(sealed, cutoff, runScope);
	const historian = historianIn(working, 'the working record');
	const loop = contextIn(working, LOOP_ID, 'the working record');
	requireCanonicalLoop(loop, 'the working record');
	const defaultContext = contextIn(
		working,
		DEFAULT_CONTEXT_ASSEMBLY_POLICY.policyId,
		'the working record'
	);
	if (!defaultContext || !sameContent(defaultContext, plan.defaultContext))
		refuse(
			`the working ${DEFAULT_CONTEXT_ASSEMBLY_POLICY.policyId} differs from the sealed record`
		);

	const requiredEvents = plan.edit || !plan.loop ? 2 + Number(!!plan.edit) + Number(!plan.loop) : 0;
	const prefix = working.prepare(
		'SELECT * FROM domain_events WHERE global_sequence > ? ORDER BY global_sequence LIMIT ?'
	);
	const rows = prefix.all(cutoff.sequence, requiredEvents);
	if (requiredEvents > 0 && rows.length === 0) {
		const existingReceipt = working
			.prepare('SELECT command_id FROM command_receipts WHERE idempotency_key GLOB ? LIMIT 1')
			.get(`${plan.correlationId}/*`);
		if (existingReceipt)
			refuse(
				`native command receipt ${existingReceipt.command_id} has no ordered preparation events`
			);
		if (plan.edit) checkHeldAssessments(working);
		if (!sameContent(historian, plan.historian) || !sameContent(loop ?? null, plan.loop ?? null))
			refuse(
				'the working policies moved from their sealed state without native preparation events'
			);
		return { pending: plan };
	}
	const extra = working
		.prepare(
			'SELECT event_id FROM domain_events WHERE global_sequence > ? AND correlation_id = ? ORDER BY global_sequence LIMIT 1 OFFSET ?'
		)
		.get(cutoff.sequence, plan.correlationId, requiredEvents);
	if (requiredEvents === 0 && extra)
		refuse('the sealed policies were ready and the working record has an unexpected N7 event');
	const witnessed =
		requiredEvents === 0
			? { revision: plan.historian.revision, loopId: plan.loop?.id }
			: verifyWitness(working, plan, rows, extra);
	if (
		policyFieldDifferences(historian.state, canonicalHistorian()).length > 0 ||
		historian.semanticVersion !== plan.historian.semanticVersion ||
		historian.revision < witnessed.revision
	)
		refuse(
			`the working ${HISTORIAN_POLICY_ID} is not ready at or after its verified preparation revision`
		);
	if (!loop || loop.id !== witnessed.loopId)
		refuse(`the working ${LOOP_ID} does not match its verified preparation identity`);
	return {
		ready: {
			policyRevision: { policyId: HISTORIAN_POLICY_ID, revision: witnessed.revision },
			inheritedEventCutoff: { eventCount: cutoff.eventCount, lastEventId: cutoff.lastEventId }
		}
	};
}

/** Only the pre-server caller has permission to dispatch. Ordinary app startup will recover its outbox. */
export function writeNativePreparation(
	path: string,
	expectedEventCount: number,
	inspect: (working: NativePreparationReader) => ReturnType<typeof inspectNativePreparation>
): NativePreparationWitness {
	const driver = createSqliteDriver(path, { openExisting: true });
	const reader: NativePreparationReader = {
		prepare(sql) {
			const statement = driver.prepare(sql);
			return {
				all: (...parameters) => statement.all(...parameters) as Record<string, unknown>[],
				get: (...parameters) => statement.get(...parameters) as Record<string, unknown> | undefined,
				iterate: (...parameters) => statement.iterate(...parameters) as IterableIterator<Record<string, unknown>>
			};
		}
	};
	let engine: ReturnType<typeof createEngine> | undefined;
	try {
		// One write reservation covers admission, native dispatch and its exact witness.
		return driver.transaction(() => {
			const eventCount = Number(reader.prepare('SELECT COUNT(*) AS count FROM domain_events').get()?.count);
			if (eventCount !== expectedEventCount)
				refuse(`the guard moved at @event-log (expected ${expectedEventCount}, found ${eventCount})`);
			const preparation = inspect(reader);
			if ('ready' in preparation) return preparation.ready;
			const plan = preparation.pending;
			engine = createEngine({ ...ENGINE_DEPS, store: new SqliteStorageAdapter({ driver }) });
			const session = engine.as(SESSION_CREDENTIAL);
			const actor = actingActor(session);
			const decisionId = `dec_${ulid()}`;
			const contextId = `ctxpol_${ulid()}`;
			const guards = [
				{ aggregateId: HISTORIAN_POLICY_ID, expectedRevision: plan.historian.revision },
				{ aggregateId: plan.defaultContext.id, expectedRevision: plan.defaultContext.revision },
				{ aggregateId: decisionId, mustNotExist: true } as const,
				plan.loop
					? { aggregateId: plan.loop.id, expectedRevision: plan.loop.revision }
					: ({ aggregateId: contextId, mustNotExist: true } as const)
			];
			const result = session.dispatchBatchGuarded(
				n7Commands(plan, actor, decisionId, contextId, new Date().toISOString()),
				guards,
				plan.eventCount
			);
			if (!result.ok) {
				const moved = result.guardConflict;
				if (moved)
					refuse(
						`the guard moved at ${moved.aggregateId} (expected ${moved.expectedRevision}, found ${moved.actualRevision})`
					);
				const failed = result.results[result.failedIndex ?? -1];
				refuse(
					failed?.error?.message ?? `the guarded native batch failed at command ${result.failedIndex}`
				);
			}
			const completed = inspect(reader);
			if ('ready' in completed) return completed.ready;
			throw new Error('continued boot N7 preparation has no committed witness');
		});
	} finally {
		if (engine) engine.close();
		else driver.close();
	}
}
