/**
 * Whom the run report’s command line trusts to decide (JAN-EXEC Phase 7, package L17c-7, design D79): the recorded sponsor for the exact Undertaking
 * a verified continuation names, as the archived store still holds it, or the selection its caller hands it, and no one else. And what it keeps of
 * an archived event’s actor and ID. The command line opens its stores with bun:sqlite, so one bun process reads every archive of this file.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BaselineAcceptanceCandidateConfirmedPayloadSchema, BaselineObjectSchema, UndertakingSchema, type DomainEvent } from '@janumipwb/rph-contracts';
import { sha256Hex } from '@janumipwb/rph-contracts/hash';
import { createSqliteDriver, SCHEMA_SQL } from '@janumipwb/rph-persistence';
import { baselineAcceptanceCandidateDescriptor } from '@janumipwb/rph-projections';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PERSON_DECISION_ARTIFACT_TYPE, withResidualRisks, writePersonDecisionRecord, type PersonDecisionRecord }
	from '../apps/rph-demo/src/lib/server/execution/person-decision-record.js';
import type { TrustedPersonDecisionReport } from '../scripts/phase7/person-decision-reader.js';
import { MODEL_EXECUTOR_NAME, type RunReport } from '../scripts/phase7/run-report-core.js';
import { putObjects } from './phase7-archived-rows.js';
import { accepted, moveOf, proposed as proposedUnit, takenUp, wholeEvent } from './phase7-person-judgment.js';

type Fields = Readonly<Record<string, unknown>>;
const sponsor = { actorId: 'local-sponsor', actorType: 'HUMAN', executionInstanceId: 'jpwb-sponsor-session' } as const;
const operator = { actorId: 'local-professional', actorType: 'HUMAN', executionInstanceId: 'jpwb-workbench-session' } as const;
const model = { actorId: 'model:fixture-executor', actorType: 'AGENT', displayName: MODEL_EXECUTOR_NAME } as const;
const now = '2026-10-11T00:03:00.000Z';
const undertaking = 'und_01ARZ3NDEKTSV4RRFFQ69G5FAV';
const pwa = 'pwa_cli';
const person = 'pwu_person';
const plan = 'plan_person';
const step = 'step_person';
const decision = 'dec_person';
const baseline = 'base_01ARZ3NDEKTSV4RRFFQ69G5FAV';
const deliveryBytes = 'Synthetic delivered work.';
const delivery = { artifactId: 'art_delivery', semanticVersion: 1, contentHash: 'sha256:' + sha256Hex(deliveryBytes) };
const sha = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex');

/** The rows of a run in which a model delivered work, the sponsor confirmed its Baseline as the candidate, and then approved it. */
function recorded() {
	const events: DomainEvent[] = [];
	const objects: { readonly id: string; readonly objectType: string; readonly state: Fields }[] = [];
	const content: { readonly storageKey: string; readonly contentHash: string; readonly bytes: string }[] = [];
	const put = (objectType: string, id: string, state: Fields) => objects.push({ id, objectType, state });
	const emit = (eventType: string, aggregateType: string, aggregateId: string, payload: Fields, actor: Fields = sponsor) => {
		const event = wholeEvent({ eventId: 'evt_cli_' + (events.length + 1), eventType, aggregateType, aggregateId, actor, payload,
			commandId: 'ui-' + (events.length + 1), correlationId: 'ui' }, events.filter((earlier) => earlier.aggregateId === aggregateId).length + 1, now);
		events.push(event);
		return event;
	};
	const artifact = (id: string, artifactType: string, mediaType: string, bytes: string, unit: string, attempt: string, actor: Fields) => {
		const contentHash = 'sha256:' + sha256Hex(bytes);
		const fields = { artifactType, mediaType, storageProvider: 'jpwb:content-plane', storageKey: 'fixture/' + id, contentHash,
			byteSize: Buffer.byteLength(bytes, 'utf8'), producingPwuId: unit, producingExecutionAttemptId: attempt, securityClassification: 'unclassified',
			retentionClass: 'retained-by-participation', status: 'recorded' };
		put('ARTIFACT', id, { ...fields, semanticVersion: 1 });
		emit('ArtifactRecorded', 'ARTIFACT', id, fields, actor);
		content.push({ storageKey: fields.storageKey, contentHash, bytes });
	};
	const completed = (planId: string, stepId: string, attempt: string, output: string, unit: string, actor: Fields, more: Fields,
		supporting: readonly string[]) => {
		emit('ExecutionStepSucceeded', 'EXECUTION_PLAN', planId, { executionStepId: stepId, executionAttemptId: attempt, outputArtifactIds: [output],
			proposedEvidenceIds: [], detectedAssumptionIds: [], resultingExecutionState: 'SUCCEEDED', ...more }, actor);
		emit('PwuStateChanged', 'PROFESSIONAL_WORK_UNIT', unit, moveOf('EXECUTING', 'EXECUTING', 'SUCCEEDED', 'UNASSESSED', [planId, ...supporting]), actor);
	};
	const author = { ...operator, displayName: 'Fixture author' };
	const envelope = { schemaVersion: 1, semanticVersion: 1, revision: 0, createdAt: now, updatedAt: now, createdBy: author, updatedBy: author,
		tags: [], extensions: [] };

	put('PROFESSIONAL_WORK_ARCHITECTURE', pwa, { name: 'Synthetic PWA', publicationStatus: 'PUBLISHED', rootPwuTypeId: 'type_root' });
	put('UNDERTAKING', undertaking, UndertakingSchema.parse({ ...envelope, id: undertaking, objectType: 'UNDERTAKING', lifecycleStatus: 'ACTIVE',
		provenance: { originType: 'HUMAN_DECISION', sourceObjectIds: [pwa], sourceEventIds: [] }, name: 'Synthetic Undertaking',
		description: 'Archive only.', pwaId: pwa, pwaVersion: '1', instantiationProfile: 'fixture', objective: 'Exercise report reads.',
		intendedOutputProduct: 'Fixture report.', status: 'ACTIVE' }));
	put('PWU_TYPE', 'type_root', { pwaId: pwa, workDischarge: 'HUMAN', permittedChildTypeIds: ['type_delivery', 'type_person'] });
	put('PWU_TYPE', 'type_delivery', { pwaId: pwa, workDischarge: 'MODEL', permittedChildTypeIds: [] });
	put('PWU_TYPE', 'type_person', { pwaId: pwa, pwuKind: 'PRODUCT_BASELINE_PROMOTION', workDischarge: 'HUMAN', permittedChildTypeIds: [] });
	const satisfied = { undertakingId: undertaking, semanticVersion: 1, workLifecycleState: 'SATISFIED', executionState: 'SUCCEEDED', assuranceState: 'SATISFIED' };
	put('PROFESSIONAL_WORK_UNIT', 'pwu_root', { ...satisfied, title: 'Root', pwuTypeId: 'type_root', workLifecycleState: 'EXECUTING',
		executionState: 'NOT_STARTED' });
	put('PROFESSIONAL_WORK_UNIT', 'pwu_delivery', { ...satisfied, title: 'Delivery', pwuTypeId: 'type_delivery', parentWorkUnitId: 'pwu_root' });
	put('PROFESSIONAL_WORK_UNIT', person, { ...satisfied, title: 'Person decision', pwuTypeId: 'type_person', parentWorkUnitId: 'pwu_root',
		dependencyIds: ['pwu_delivery'] });
	put('EXECUTION_PLAN', 'plan_delivery', { workUnitId: 'pwu_delivery', steps: [{ id: 'step_delivery', stepState: 'SUCCEEDED' }] });
	put('EXECUTION_PLAN', plan, { workUnitId: person, semanticVersion: 1, steps: [{ id: step, stepType: 'TRANSFORMATION', stepState: 'SUCCEEDED' }] });

	// Each unit is first written before any completion, as an archive holds it: the reader takes an object’s place from its first event.
	emit('PwuTypeDefined', 'PWU_TYPE', 'type_person', { pwuTypeId: 'type_person', pwaId: pwa, pwuKind: 'PRODUCT_BASELINE_PROMOTION' }, operator);
	for (const pwuId of ['pwu_root', 'pwu_delivery', person]) proposedUnit<Fields>(emit, pwuId, 'Synthetic unit', operator);
	takenUp<Fields>(emit, { pwuId: 'pwu_delivery', planId: 'plan_delivery', stepId: 'step_delivery' }, model);
	artifact(delivery.artifactId, 'work-product', 'text/plain', deliveryBytes, 'pwu_delivery', 'step_delivery#1', model);
	completed('plan_delivery', 'step_delivery', 'attempt_delivery', delivery.artifactId, 'pwu_delivery', model, { executionProvenance: { executedBy: model } }, []);
	accepted<Fields>(emit, 'pwu_delivery', operator);
	put('BASELINE', baseline, BaselineObjectSchema.parse({ ...envelope, id: baseline, objectType: 'BASELINE', lifecycleStatus: 'CANDIDATE',
		provenance: { originType: 'HUMAN_DECISION', sourceObjectIds: [delivery.artifactId], sourceEventIds: [] }, baselineType: 'RELEASE',
		purpose: 'Fixture delivery', scope: 'undertaking',
		itemObjectVersions: [{ objectId: delivery.artifactId, semanticVersion: 1 }], assuranceAssessmentIds: [], promotionDecisionId: '', status: 'CANDIDATE' }));
	emit('BaselineCreated', 'BASELINE', baseline, { baselineType: 'RELEASE', itemObjectIds: [delivery.artifactId], status: 'CANDIDATE' });
	const pin = BaselineAcceptanceCandidateConfirmedPayloadSchema.parse({ undertakingId: undertaking, undertakingSemanticVersion: 1,
		pwuId: person, pwuSemanticVersion: 1, baselineId: baseline, baselineSemanticVersion: 1, deliveryArtifactId: delivery.artifactId,
		deliveryArtifactSemanticVersion: 1, deliveryContentHash: delivery.contentHash });
	const confirmed = emit('BaselineAcceptanceCandidateConfirmed', 'PROFESSIONAL_WORK_UNIT', person, pin);

	takenUp<Fields>(emit, { pwuId: person, planId: plan, stepId: step }, sponsor);
	const record: PersonDecisionRecord = { schemaVersion: 1, undertakingId: undertaking, pwuId: person, planId: plan, stepId: step, executionAttemptId: 'attempt_person',
		attemptKey: step + '#1', decisionId: decision, delivery,
		candidate: baselineAcceptanceCandidateDescriptor({ eventId: confirmed.eventId, eventIndex: events.indexOf(confirmed), payload: pin }) };
	const judgment = { decisionType: 'APPROVAL', subjectObjectIds: [person, plan, delivery.artifactId, baseline], selectedOption: 'ACCEPT',
		rationale: withResidualRisks('Synthetic rationale.', 'None in this fixture.') };
	const subjectSemanticVersions = { [person]: 1, [plan]: 1, [delivery.artifactId]: 1, [baseline]: 1 };
	emit('DecisionProposed', 'DECISION', decision, { ...judgment, authority: { ...sponsor, displayName: 'Fixture sponsor' }, status: 'PROPOSED' });
	emit('DecisionEffective', 'DECISION', decision, { ...judgment, decisionId: decision, subjectSemanticVersions, effectiveAt: now });
	put('DECISION', decision, { ...judgment, authority: sponsor, status: 'EFFECTIVE', subjectSemanticVersions });
	artifact('art_reference', PERSON_DECISION_ARTIFACT_TYPE, 'application/json', writePersonDecisionRecord(record), person, record.attemptKey, sponsor);
	completed(plan, step, record.executionAttemptId, 'art_reference', person, sponsor, {
		executionProvenance: { originType: 'HUMAN_DECISION', producingExecutionAttemptId: record.attemptKey,
			executedBy: { ...sponsor, displayName: 'Fixture sponsor' } },
		structuredResult: { personDecision: record }
	}, [decision]);
	return { events, objects, content, record };
}

type Driver = ReturnType<typeof createSqliteDriver>;
/** Open a store, change it, and leave it as the lane archives one: closed, with a rollback journal. */
function inStore(file: string, change: (store: Driver) => void): void {
	const store = createSqliteDriver(file);
	try {
		change(store);
		store.exec('PRAGMA journal_mode = DELETE');
	} finally {
		store.close();
	}
}
/** Each event in a row that says the same of it as its own text does. */
function asRecorded(store: Driver, events: readonly DomainEvent[]): void {
	const put = store.prepare('INSERT INTO domain_events (event_id, event_type, aggregate_type, aggregate_id, aggregate_revision, correlation_id, ' +
		'command_id, occurred_at, recorded_at, payload) VALUES (?,?,?,?,?,?,?,?,?,?)');
	for (const row of events)
		put.run(row.eventId, row.eventType, row.aggregateType, row.aggregateId, row.aggregateRevision, row.correlationId, row.commandId ?? null, now, now, JSON.stringify(row));
}

/** What the archived Undertaking says, or an error where the archive holds none. */
const undertakingIn = (store: Driver) =>
	JSON.parse((store.prepare('SELECT state FROM professional_work_objects WHERE id = ?').get(undertaking) as { readonly state: string }).state) as Fields;
/** The archived Undertaking says this, and its row says the same: the report is refused of an archive in which the two differ. */
const withState = (change: Fields) => (store: Driver): void => {
	const before = undertakingIn(store), state = { ...before, ...change };
	if (JSON.stringify(state) === JSON.stringify(before)) throw new Error('The Undertaking was not changed');
	store.prepare('UPDATE professional_work_objects SET state = ?, object_type = ?, semantic_version = ? WHERE id = ?')
		.run(JSON.stringify(state), state.objectType as string, state.semanticVersion as number, undertaking);
};
const withoutIt = (store: Driver): void => {
	undertakingIn(store);
	store.prepare('DELETE FROM professional_work_objects WHERE id = ?').run(undertaking);
};

interface Case {
	readonly title: string;
	/** The run continues an earlier one, whose verified receipt names the Undertaking. */
	readonly continued: boolean;
	/** What differs in the store this report reads, the inherited boundary staying as it was. */
	readonly change?: (store: Driver) => void;
	/** The selection the caller hands the report, made from the archive’s own record of the Decision. */
	readonly trusted?: (selected: TrustedPersonDecisionReport) => TrustedPersonDecisionReport;
	readonly credited: boolean;
}
const CASES: readonly Case[] = [
	{ title: 'a continued run credits the sponsor’s Decision on the candidate they confirmed', continued: true, credited: true },
	{ title: 'a run that continues none trusts no recorded sponsor', continued: false, credited: false },
	{ title: 'an archive that no longer holds the continued Undertaking gives no credit', continued: true, credited: false,
		change: withoutIt },
	{ title: 'the continued Undertaking’s ID on another type of record gives no credit', continued: true, credited: false,
		change: withState({ objectType: 'EXECUTION_PLAN' }) },
	{ title: 'a malformed continued Undertaking gives no credit', continued: true, credited: false, change: withState({ unknownField: true }) },
	{ title: 'a continued Undertaking of another PWA gives no credit', continued: true, credited: false, change: withState({ pwaId: 'pwa_other' }) },
	{ title: 'a confirmation of an earlier version of the Undertaking gives no credit', continued: true, credited: false, change: withState({ semanticVersion: 2 }) },
	{ title: 'a caller’s own selection is credited in a run that continues none', continued: false, credited: true, trusted: (selected) => selected },
	{ title: 'a caller’s selection of another candidate is not replaced by the recorded one', continued: true, credited: false,
		trusted: (selected) => ({ ...selected, baseline: { ...selected.baseline, candidateDescriptor: { fixture: 'another candidate' } } }) },
	{ title: 'a caller’s own sponsor is not replaced by the recorded one', continued: true, credited: false,
		trusted: (selected) => ({ ...selected, sponsor: operator }) }
];

// An actor that no event’s contract allows is not here: the report is refused of an archive that holds one (`phase7-archived-record.test.ts`).
const ACTORS: readonly (readonly [title: string, actor: Fields, kept: Fields | undefined])[] = [
	['an actor is kept with its ID, type and session alone', { ...sponsor, displayName: 'Private name', roleId: 'fixture-role' }, sponsor],
	['an actor with no session is kept without one', { actorId: 'older', actorType: 'HUMAN' }, { actorId: 'older', actorType: 'HUMAN' }],
	['an actor whose session is blank is kept without one', { ...sponsor, executionInstanceId: ' ' }, { actorId: 'local-sponsor', actorType: 'HUMAN' }],
	['an actor with a blank ID is left out', { ...sponsor, actorId: ' ' }, undefined]
];

type Read = { readonly eventId?: string; readonly actor?: Fields; readonly keys: readonly string[] };
let folder = '';
type Answers = { readonly outcomes: readonly { readonly code: number | null; readonly out: string }[]; readonly read: readonly Read[]; readonly unread: string };
let ran: ReturnType<typeof runReports> | undefined;
const runReports = (script: string) => spawnSync('bun', ['--eval', script], { encoding: 'utf8', timeout: 120_000 });
/** What the one bun process said of every archive. Each test asks here, so a process that broke down fails each of them, with its own words. */
function answers(): Answers {
	expect(ran?.status, ran?.stderr).toBe(0);
	return JSON.parse(ran?.stdout ?? '') as Answers;
}
/** The events it read of the actors’ archive. A read that threw fails these rows alone. */
function eventsRead(): readonly Read[] {
	expect(answers().unread).toBe('');
	return answers().read;
}
const runFolder = (index: number) => join(folder, 'run-' + index);
const [STORE, CONTENT] = ['demo.sqlite', 'demo.sqlite.content.sqlite'] as const;

beforeAll(() => {
	folder = mkdtempSync(join(tmpdir(), 'l17c7-'));
	const { events, objects, content, record } = recorded();
	const [store, contentStore] = [join(folder, STORE), join(folder, CONTENT)];
	inStore(store, (db) => {
		db.exec(SCHEMA_SQL);
		putObjects(db, objects, now);
		asRecorded(db, events);
	});
	inStore(contentStore, (db) => {
		db.exec('CREATE TABLE artifact_content (storage_key TEXT PRIMARY KEY, content_hash TEXT NOT NULL, ' +
			'byte_size INTEGER NOT NULL, purged INTEGER NOT NULL, bytes TEXT)');
		const put = db.prepare('INSERT INTO artifact_content VALUES (?,?,?,0,?)');
		for (const row of content) put.run(row.storageKey, row.contentHash, Buffer.byteLength(row.bytes, 'utf8'), row.bytes);
	});

	// The predecessor’s final archive, and the same bytes sealed in each continuing run as what it inherited.
	const files = [STORE, CONTENT].map((name) => ({ path: name, sha256: sha(readFileSync(join(folder, name))) }));
	const introspect = JSON.stringify({ fixture: 'sealed boundary' });
	const seal = (archive: string) => {
		mkdirSync(archive, { recursive: true });
		copyFileSync(store, join(archive, STORE));
		copyFileSync(contentStore, join(archive, CONTENT));
		writeFileSync(join(archive, 'introspect.json'), introspect);
		writeFileSync(join(archive, 'checks.json'), JSON.stringify({ archivedFiles: files, introspectSha256: sha(introspect) }));
	};
	const predecessor = join(folder, 'predecessor');
	const end = { reason: 'paused-for-person', at: now };
	seal(join(predecessor, 'lane', 'archive', '06-final'));
	writeFileSync(join(predecessor, 'lane', 'run.json'), JSON.stringify({ end }));
	writeFileSync(join(predecessor, 'lane', 'boot.json'), JSON.stringify({ startedAt: now }));

	CASES.forEach(({ continued, change }, index) => {
		const lane = join(runFolder(index), 'lane');
		const final = join(lane, 'archive', '06-final');
		mkdirSync(final, { recursive: true });
		copyFileSync(store, join(final, STORE));
		copyFileSync(contentStore, join(final, CONTENT));
		if (change !== undefined) inStore(join(final, STORE), change);
		writeFileSync(join(lane, 'posts.jsonl'), '');
		writeFileSync(join(lane, 'run.json'), JSON.stringify({ mode: 'dry', half: 'B', authoring: { pwaId: pwa }, end: { reason: 'complete' },
			units: [{ order: 1, slug: 'root', unitId: 'pwu_root' }, { order: 2, slug: 'delivery', unitId: 'pwu_delivery' },
				{ order: 3, slug: 'person-decision', unitId: person, beginExecute: { status: 200, envelopeType: 'success', timedOutAfterMs: null } }] }));
		writeFileSync(join(lane, 'boot.json'), JSON.stringify({ startedAt: now, overlay: { JPWB_DEMO_DB: 'fixture/demo.sqlite' }, ...(continued ? {
			continuation: { predecessorId: 'predecessor', pwaId: pwa, undertakingId: undertaking,
				inheritedEventCutoff: { eventCount: events.length, lastEventId: events.at(-1)?.eventId } } } : {}) }));
		if (!continued) return;
		seal(join(lane, 'archive', '00-inherited'));
		writeFileSync(join(lane, 'continues.json'), JSON.stringify({ version: 1, predecessor: { runFolder: predecessor, end }, pwaId: pwa, undertakingId: undertaking,
			files: files.map((file) => ({ ...file, verification: 'recorded' })) }));
	});

	const actors = join(folder, 'actors');
	mkdirSync(actors);
	inStore(join(actors, STORE), (db) => {
		db.exec(SCHEMA_SQL);
		asRecorded(db, ACTORS.map(([, actor], index) => wholeEvent({ eventId: 'evt_actor_' + index, eventType: 'AssurancePolicyActivated', aggregateType: 'ASSURANCE_POLICY',
			aggregateId: 'pol_' + index, correlationId: 'ui', actor, payload: { policyId: 'pol_' + index } }, 1, now)));
	});

	const selected: TrustedPersonDecisionReport = { sponsor, baseline: { undertakingId: undertaking, pwuId: person, baselineId: baseline, semanticVersion: 1,
		candidateDescriptor: record.candidate, delivery } };
	const calls = CASES.map(({ trusted }, index) => ({ run: runFolder(index), trusted: trusted?.(selected) }));
	const script = [
		`import { main, readStores } from ${JSON.stringify(new URL('../scripts/phase7/run-report.ts', import.meta.url).href)};`,
		`const outcomes = ${JSON.stringify(calls)}.map(({ run, trusted }) => {`,
		"	let out = '';",
		'	try {',
		"		return { code: main([run], (text) => { out += text; }, ['fixture-account'], trusted), out };",
		'	} catch (error) {',
		'		return { code: null, out: out + String(error) };',
		'	}',
		'});',
		"let [read, unread] = [[], ''];",
		'try {',
		`	read = readStores(${JSON.stringify(actors)}, false).events.map((event) =>`,
		'		({ eventId: event.eventId, actor: event.actor, keys: Object.keys(event) }));',
		'} catch (error) {',
		'	unread = String(error);',
		'}',
		'process.stdout.write(JSON.stringify({ outcomes, read, unread }));'
	].join('\n');
	ran = runReports(script);
}, 180_000);
afterAll(() => {
	if (folder !== '') rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

describe('L17c-7 whose Decision the report’s command line credits', () => {
	it.each(CASES.map((entry, index) => [entry.title, index, entry] as const))('L17c-7: %s', (_title, index, { continued, credited }) => {
		// A case that trips another refusal would write no report at all.
		expect(answers().outcomes[index]).toEqual({ code: 0, out: expect.stringContaining('wrote lane/report/') });
		const report = JSON.parse(readFileSync(join(runFolder(index), 'lane', 'report', 'report.json'), 'utf8')) as RunReport;
		const cell = (at: string) => report.matrix.find(({ stage, row }) => stage === at && row === 'person-decision');
		const byHand = report.audit.acts.find(({ act }) => act === 'completeStep')?.found.filter(({ aggregateId }) => aggregateId === plan);
		const because = continued ? 'the report could not prove from the archive that the sponsor’s Decision completed its step'
			: 'this report was given no sponsor to check a person’s Decision against, as only the report of a continued run is';
		const unproved = [`no model ran for this unit, and ${because}: nothing is credited`, 'the output the archive records for this unit: art_reference'];
		expect(cell('3')).toMatchObject(credited
			? { value: 'as intended', registerIds: [],
				basis: ['a HUMAN leaf performed its effective APPROVAL Decision in the exact archived completion; no model execution is required'] }
			: { value: 'broke', registerIds: [], basis: unproved });
		// The archive ends at the Decision: its unit reads SATISFIED, and no sign-off of the sponsor’s is recorded.
		expect(cell('7')).toMatchObject(credited
			? { value: null, registerIds: [], owedTo: 'a person: verify the sponsor’s Baseline Acceptance sign-off', basis: [
				'person-decision: lifecycle SATISFIED, assurance SATISFIED, step SUCCEEDED; effective HUMAN APPROVAL in the exact archived completion',
				'the archive does not establish the sponsor’s Record Assurance and Mark Satisfied after this Baseline Acceptance Decision'] }
			: { value: 'broke', registerIds: [], basis: ['person-decision: lifecycle SATISFIED, assurance SATISFIED, step SUCCEEDED', ...unproved] });
		// A continued run’s audit holds its own events alone, and this completion is its predecessor’s.
		expect(byHand).toHaveLength(continued || credited ? 0 : 1);
	});
});

describe('L17c-7 what the report keeps of an archived event’s actor and ID', () => {
	it.each(ACTORS.map(([title, , kept], index) => [title, index, kept] as const))('L17c-7: %s', (_title, index, kept) => {
		const read = eventsRead();
		expect(read[index]?.eventId).toBe('evt_actor_' + index);
		expect(read[index]?.actor).toEqual(kept);
		expect(read[index]?.keys.includes('actor')).toBe(kept !== undefined);
	});
});
