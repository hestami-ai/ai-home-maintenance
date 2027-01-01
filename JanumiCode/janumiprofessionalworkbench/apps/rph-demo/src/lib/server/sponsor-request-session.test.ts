import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, rmdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ActorReference, CommandResult, DomainEvent } from '@janumipwb/rph-contracts';
import { listPwus } from '@janumipwb/rph-engine';
import type { Handle, RequestEvent } from '@sveltejs/kit';
import Database from 'better-sqlite3';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UiCommandInput } from './workbench.js';

type SponsorAdmission =
	| {
			ok: true;
			session: {
				actor: ActorReference;
				dispatch(input: UiCommandInput): CommandResult;
			};
	  }
	| { ok: false; code: 'RPH_AUTHENTICATION_REQUIRED' | 'RPH_AUTHORITY_INSUFFICIENT' };

const cookieName = '__Host-jpwb-sponsor-session';
const ordinaryActor = {
	actorId: 'local-professional',
	actorType: 'HUMAN',
	executionInstanceId: 'jpwb-workbench-session'
} as const;
const reviewerActor = {
	actorId: 'assurance-reviewer-1',
	actorType: 'HUMAN',
	executionInstanceId: 'jpwb-assurance-review'
} as const;

// Lazy availability check lets the ordinary route control collect on the pre-hook parent.
const hooks = import.meta.glob<{ handle: Handle }>('../../hooks.server.ts');

async function requestHook(): Promise<Handle> {
	const loadHook = hooks['../../hooks.server.ts'];
	if (!loadHook) throw new Error('D79 request admission hook is absent');
	return (await loadHook()).handle;
}

function post(path: string, fields: Readonly<Record<string, string>>, presentation?: string) {
	const url = new URL(path, 'https://localhost');
	const headers = new Headers();
	if (presentation !== undefined) headers.set('cookie', `${cookieName}=${presentation}`);
	return new Request(url, { method: 'POST', headers, body: new URLSearchParams(fields) });
}

function requestEvent(request: Request, params: Record<string, string> = {}): RequestEvent {
	return {
		request,
		locals: {},
		params,
		url: new URL(request.url),
		cookies: {
			get(name: string) {
				const prefix = `${name}=`;
				return request.headers.get('cookie')?.split('; ').find(
					(entry) => entry.startsWith(prefix)
				)?.slice(prefix.length);
			}
		}
	} as RequestEvent;
}

async function resolveRequest<T>(
	handle: Handle,
	event: RequestEvent,
	action: (resolved: RequestEvent) => Promise<T>
): Promise<T> {
	let result: { value: T } | undefined;
	await handle({
		event,
		resolve: async (resolved) => {
			result = { value: await action(resolved) };
			return new Response(null, { status: 204 });
		}
	});
	if (result === undefined) throw new Error('D79 hook did not resolve the request');
	return result.value;
}

type SubjectPin = { id: string; semanticVersion: number };
type ObjectRow = { id: string; state: string };
type EventRow = { payload: string };
type ReceiptRow = {
	command_id: string;
	command_type: string;
	produced_event_ids: string;
	status: string;
	target_aggregate_id: string;
};

function readStore(path: string) {
	const db = new Database(path, { readonly: true, fileMustExist: true });
	try {
		return {
			objects: db.prepare('SELECT * FROM professional_work_objects ORDER BY id').all() as ObjectRow[],
			versions: db.prepare('SELECT * FROM professional_work_object_versions ORDER BY id, revision').all(),
			events: db.prepare('SELECT * FROM domain_events ORDER BY global_sequence').all() as EventRow[],
			receipts: db.prepare('SELECT * FROM command_receipts ORDER BY idempotency_key').all() as ReceiptRow[],
			outbox: db.prepare('SELECT * FROM outbox_messages ORDER BY global_sequence, outbox_id').all()
		};
	} finally {
		db.close();
	}
}

type Durable = ReturnType<typeof readStore>;

function objectState(records: Durable, id: string): unknown {
	const row = records.objects.find((entry) => entry.id === id);
	return row && (JSON.parse(row.state) as unknown);
}

function expectRecordedCommand(
	records: Durable,
	events: readonly DomainEvent[],
	target: string,
	eventType: string,
	commandType: string,
	actor: Partial<ActorReference>
): DomainEvent {
	const matches = events.filter((event) => event.aggregateId === target && event.eventType === eventType);
	expect(matches).toHaveLength(1);
	const event = matches[0]!;
	expect(event.actor).toMatchObject(actor);
	const receipts = records.receipts.filter((receipt) => receipt.command_id === event.commandId);
	expect(receipts).toEqual([
		expect.objectContaining({
			command_type: commandType,
			status: 'ACCEPTED',
			target_aggregate_id: target
		})
	]);
	expect(JSON.parse(receipts[0]!.produced_event_ids)).toContain(event.eventId);
	return event;
}

const rationale = 'Synthetic decision on one existing governed subject.';
const proposedFields = (subjectId: string) => ({
	decisionType: 'APPROVAL',
	subjectObjectIds: subjectId,
	selectedOption: 'Approve this version',
	rationale
});

let dispose: (() => void) | undefined;

afterEach(() => {
	try {
		dispose?.();
	} finally {
		dispose = undefined;
		vi.unstubAllEnvs();
		vi.resetModules();
	}
});

type SponsorVerifier = 'distinct' | 'missing' | 'invalid' | 'shared';

function configureServer(verifier: SponsorVerifier) {
	const directory = mkdtempSync(join(tmpdir(), 'jpwb-l17c6-'));
	const path = join(directory, 'demo.sqlite');
	const opened: { closeEngine?: () => void } = {};
	dispose = () => {
		try {
			opened.closeEngine?.();
		} finally {
			for (const suffix of ['', '-shm', '-wal']) rmSync(path + suffix, { force: true });
			rmdirSync(directory);
		}
	};

	vi.resetModules();
	const sponsorPresentation = randomBytes(32).toString('base64url');
	const ordinaryPresentation = randomBytes(32).toString('base64url');
	const hash = (presentation: string) =>
		createHash('sha256').update(presentation, 'utf8').digest('hex');
	const sponsorDigest = hash(sponsorPresentation);
	vi.stubEnv('RPH_DEMO_MODE', 'server');
	vi.stubEnv('JPWB_DEMO_DB', path);
	vi.stubEnv('JPWB_SEED', 'empty');
	vi.stubEnv('JPWB_HARNESS', '0');
	vi.stubEnv(
		'STANDALONE_SPONSOR_SESSION_DIGEST',
		verifier === 'missing' ? undefined : verifier === 'invalid' ? 'invalid-fingerprint' : sponsorDigest
	);
	vi.stubEnv('STANDALONE_WORKBENCH_SESSION_DIGEST',
		verifier === 'shared' ? sponsorDigest : hash(ordinaryPresentation));

	return { path, opened, sponsorPresentation, ordinaryPresentation };
}

async function fixture(verifier: SponsorVerifier = 'distinct') {
	const { path, opened, sponsorPresentation, ordinaryPresentation } = configureServer(verifier);
	const workbench = await import('./workbench.js');
	const { SESSION_CREDENTIAL } = await import('./identity.js');
	const { actions: decisions } = await import('../../routes/decisions/+page.server.js');
	const { actions: undertakings } = await import('../../routes/undertakings/+page.server.js');
	const { actions: unitPage } = await import('../../routes/undertakings/[id]/+page.server.js');
	const engine = workbench.getEngine();
	opened.closeEngine = () => engine.close();

	const pwaId = workbench.mintUiId('pwa');
	const typeId = workbench.mintUiId('pwut');
	const arrange = (command: string, aggregate: string, id: string, payload: unknown) => {
		const result = workbench.dispatch(command, aggregate, id, payload);
		expect(result.status, `${command} fixture: ${result.error?.message ?? ''}`).toBe('ACCEPTED');
	};
	arrange('CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {
		pwaId,
		name: 'Standalone request fixture',
		description: 'An offline workbench with one human work unit.',
		domain: 'software product',
		version: '0.1.0'
	});
	arrange('DefinePwuType', 'PWU_TYPE', typeId, {
		pwuTypeId: typeId,
		pwaId,
		pwuKind: 'REQUEST_ADMISSION_FIXTURE',
		name: 'Manual check',
		purpose: 'Complete one manual check with no produced work product.',
		isRoot: true,
		permittedChildTypeIds: [],
		requiredInputs: ['originating-intent'],
		requiredOutputs: [],
		requiredAssurancePolicyIds: [],
		// This ordinary transformation exercises the lane and reviewer attribution.
		workDischarge: 'UNDECLARED'
	});
	arrange('SubmitPwaForReview', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {});
	arrange('ValidatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {});
	arrange('PublishPwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { rootPwuTypeId: typeId });

	const created = (await undertakings.create(
		requestEvent(post('/undertakings?/create', {
			name: 'Standalone request fixture',
			pwaId,
			'risk.consequence': 'HIGH',
			'risk.uncertainty': 'MEDIUM',
			'risk.irreversibility': 'LOW',
			'risk.securitySensitivity': 'LOW',
			'risk.regulatoryExposure': 'NONE'
		})) as Parameters<typeof undertakings.create>[0]
	)) as { created?: string; data?: { error?: string } };
	expect(created.created, created.data?.error).toEqual(expect.any(String));
	const undertakingId = created.created!;
	const units = listPwus(engine, undertakingId);
	expect(units).toHaveLength(1);
	const lanePwuId = units[0]!.id;
	function pressUnit(
		action: 'beginExecute' | 'recordAssurance' | 'markSatisfied',
		event: RequestEvent
	) {
		return unitPage[action](event as Parameters<typeof unitPage.markSatisfied>[0]);
	}
	const unitEvent = (action: string, presentation?: string) =>
		requestEvent(post(`/undertakings/${undertakingId}?/${action}`, { pwuId: lanePwuId }, presentation), {
			id: undertakingId
		});
	for (const action of ['beginExecute', 'recordAssurance'] as const) {
		const result = await pressUnit(action, unitEvent(action));
		expect(result, action).toEqual(expect.objectContaining({ advanced: expect.any(String) }));
	}
	expect(engine.loadObject(lanePwuId)?.state).toMatchObject({
		workLifecycleState: 'UNDER_ASSURANCE',
		assuranceState: 'SATISFIED'
	});
	const pin = (id: string): SubjectPin => {
		const row = engine.loadObject(id);
		expect(row?.semanticVersion).toEqual(expect.any(Number));
		return { id, semanticVersion: row!.semanticVersion };
	};
	const sponsorSubject = pin(pwaId);
	const ordinarySubject = pin(lanePwuId);

	async function propose(event: RequestEvent): Promise<string> {
		const result = (await decisions.propose(
			event as Parameters<typeof decisions.propose>[0]
		)) as { proposed?: string; data?: { error?: string } };
		expect(result.proposed, result.data?.error).toEqual(expect.any(String));
		return result.proposed!;
	}

	return {
		engine,
		lanePwuId,
		sponsorSubject,
		ordinarySubject,
		sponsorPresentation,
		ordinaryPresentation,
		internalCredential: SESSION_CREDENTIAL,
		mintDecisionId: () => workbench.mintUiId('dec'),
		createDraftPwa: () => {
			const id = workbench.mintUiId('pwa');
			arrange('CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', id, {
				pwaId: id,
				name: 'Held draft PWA',
				description: 'A separate architecture held by its authoring draft.',
				domain: 'software product',
				version: '0.1.0'
			});
			return id;
		},
		independentReviewer: () => workbench.reviewerSession().principal,
		proposalEvent: (presentation?: string) =>
			requestEvent(post('/decisions?/propose', proposedFields(ordinarySubject.id), presentation)),
		propose,
		markSatisfiedEvent: (presentation?: string) => unitEvent('markSatisfied', presentation),
		markSatisfied: async (event: RequestEvent) => {
			expect(await pressUnit('markSatisfied', event)).toEqual({ advanced: 'satisfied' });
		},
		read: () => readStore(path)
	};
}

type Fixture = Awaited<ReturnType<typeof fixture>>;

function sponsorApproval(
	f: Fixture,
	handle: Handle,
	decisionId: string,
	presentation?: string,
	afterAdmission?: () => Promise<void>
) {
	const event = requestEvent(post('/l17c6-test-approval', {
		...proposedFields(f.sponsorSubject.id),
		decisionId,
		subjectVersion: String(f.sponsorSubject.semanticVersion)
	}, presentation));

	// This test callback stands in for the later person form. It uses only the production-resolved
	// receiver and the subject/version provided by the form, with the actual kernel handlers.
	return resolveRequest(handle, event, async (resolved) => {
		const { sponsorSession } = resolved.locals as { sponsorSession?: SponsorAdmission };
		if (sponsorSession === undefined) throw new Error('D79 hook did not resolve sponsor admission');
		if (!sponsorSession.ok) return sponsorSession;
		await afterAdmission?.();
		const form = await resolved.request.formData();
		const target = String(form.get('decisionId'));
		const subject = String(form.get('subjectObjectIds'));
		const selectedOption = String(form.get('selectedOption'));
		const rationale = String(form.get('rationale'));
		const { actor, dispatch } = sponsorSession.session;
		const proposal = dispatch({
			commandType: 'ProposeDecision',
			targetAggregateType: 'DECISION',
			targetAggregateId: target,
			payload: {
				decisionType: String(form.get('decisionType')),
				subjectObjectIds: [subject],
				selectedOption,
				rationale,
				authority: actor,
				consideredEvidenceIds: [],
				consideredObservationIds: []
			}
		});
		expect(proposal.status, proposal.error?.message).toBe('ACCEPTED');
		const expectedRevision = f.engine.loadObject(target)?.revision;
		expect(expectedRevision).toEqual(expect.any(Number));
		const approval = dispatch({
			commandType: 'ApproveDecision',
			targetAggregateType: 'DECISION',
			targetAggregateId: target,
			expectedRevision: expectedRevision!,
			payload: {
				selectedOption,
				rationale,
				consideredEvidenceIds: [],
				consideredObservationIds: [],
				subjectSemanticVersions: { [subject]: Number(form.get('subjectVersion')) }
			}
		});
		expect(approval.status, approval.error?.message).toBe('ACCEPTED');
		return { ok: true, actor } as const;
	});
}

function expectDecision(
	records: Durable, id: string, subject: SubjectPin, actor: Partial<ActorReference>, status: string
) {
	expect(objectState(records, id)).toMatchObject({
		status,
		decisionType: 'APPROVAL',
		authority: actor,
		createdBy: actor,
		updatedBy: actor,
		subjectObjectIds: [subject.id],
		subjectSemanticVersions: { [subject.id]: subject.semanticVersion }
	});
}

function addedEvents(before: Durable, after: Durable): DomainEvent[] {
	return after.events.slice(before.events.length).map((row) => JSON.parse(row.payload) as DomainEvent);
}

function signal() {
	let release!: () => void;
	const promise = new Promise<void>((done) => {
		release = done;
	});
	return { promise, release };
}

describe('D79 standalone request admission', () => {
	it('keeps ordinary route writes and the independent reviewer on their existing sessions', async () => {
		const f = await fixture();
		const before = f.read();
		const ordinaryDecisionId = await f.propose(f.proposalEvent());
		await f.markSatisfied(f.markSatisfiedEvent());
		expect(f.independentReviewer()).toMatchObject(reviewerActor);
		const after = f.read();
		const events = addedEvents(before, after);
		expectDecision(after, ordinaryDecisionId, f.ordinarySubject, ordinaryActor, 'PROPOSED');
		expectRecordedCommand(after, events, ordinaryDecisionId, 'DecisionProposed', 'ProposeDecision', ordinaryActor);
		expectRecordedCommand(after, events, f.lanePwuId, 'PwuStateChanged', 'ChangePwuState', ordinaryActor);
		expect(objectState(after, f.lanePwuId)).toMatchObject({ workLifecycleState: 'SATISFIED' });
	});

	it('records an effective sponsor Decision without substituting its actor on interleaved ordinary requests', async () => {
		const f = await fixture();
		const handle = await requestHook();
		const before = f.read();
		const sponsorDecisionId = f.mintDecisionId();
		const admitted = signal();
		const resume = signal();
		const pending = sponsorApproval(f, handle, sponsorDecisionId, f.sponsorPresentation, async () => {
			admitted.release();
			await resume.promise;
		});

		let ordinaryDecisionId: string;
		try {
			const reached = await Promise.race([
				admitted.promise.then(() => 'admitted'),
				pending.then(() => 'finished without admission')
			]);
			expect(reached).toBe('admitted');
			ordinaryDecisionId = await resolveRequest(handle, f.proposalEvent(f.ordinaryPresentation), f.propose);
			await resolveRequest(handle, f.markSatisfiedEvent(f.sponsorPresentation), f.markSatisfied);
			expect(f.independentReviewer()).toMatchObject(reviewerActor);
			expect(objectState(f.read(), sponsorDecisionId)).toBeUndefined();
		} finally {
			resume.release();
			await pending;
		}
		const result = await pending;
		if (!result.ok) throw new Error(`Sponsor admission refused: ${result.code}`);
		const actor = result.actor;
		expect(actor).toMatchObject({ actorId: 'local-sponsor', actorType: 'HUMAN', executionInstanceId: expect.any(String) });
		expect(actor.executionInstanceId).not.toBe(ordinaryActor.executionInstanceId);

		const after = f.read();
		const events = addedEvents(before, after);
		expectDecision(after, sponsorDecisionId, f.sponsorSubject, actor, 'EFFECTIVE');
		expectDecision(after, ordinaryDecisionId, f.ordinarySubject, ordinaryActor, 'PROPOSED');
		const ordinaryProposal = expectRecordedCommand(after, events, ordinaryDecisionId, 'DecisionProposed', 'ProposeDecision', ordinaryActor);
		const laneSatisfied = expectRecordedCommand(after, events, f.lanePwuId, 'PwuStateChanged', 'ChangePwuState', ordinaryActor);
		const proposal = expectRecordedCommand(after, events, sponsorDecisionId, 'DecisionProposed', 'ProposeDecision', actor);
		const effective = expectRecordedCommand(after, events, sponsorDecisionId, 'DecisionEffective', 'ApproveDecision', actor);
		expect(proposal.payload).toMatchObject({ authority: actor, subjectObjectIds: [f.sponsorSubject.id] });
		expect(effective.payload).toMatchObject({
			decisionId: sponsorDecisionId,
			subjectObjectIds: [f.sponsorSubject.id],
			subjectSemanticVersions: { [f.sponsorSubject.id]: f.sponsorSubject.semanticVersion }
		});
		expect(events.map((event) => event.eventId)).toEqual([
			ordinaryProposal.eventId, laneSatisfied.eventId, proposal.eventId, effective.eventId
		]);
		expect(new Set([ordinaryProposal, laneSatisfied, proposal, effective].map((event) => event.commandId)).size).toBe(4);
		expect(objectState(after, f.lanePwuId)).toMatchObject({ workLifecycleState: 'SATISFIED' });
	});

	it('refuses a sponsor edit while the PWA has an open authoring draft', async () => {
		const f = await fixture();
		const handle = await requestHook();
		const pwaId = f.createDraftPwa();
		const held = f.engine.loadObject(pwaId)!;
		expect(held.state).toMatchObject({ publicationStatus: 'DRAFT' });
		const turnId = 'sponsor-request-test-draft';
		const { holdForDraft, releaseDraft } = await import('./open-drafts.js');
		holdForDraft(pwaId, turnId);
		try {
			const before = f.read();
			const event = requestEvent(post('/l17c6-test-draft-edit', {
				pwaId,
				name: 'A lawful manual rename'
			}, f.sponsorPresentation));
			const refused = await resolveRequest(handle, event, async (resolved) => {
				const { sponsorSession } = resolved.locals as { sponsorSession?: SponsorAdmission };
				if (!sponsorSession?.ok) throw new Error('D79 hook did not admit the sponsor edit request');
				expect(sponsorSession.session.actor).toMatchObject({
					actorId: 'local-sponsor',
					actorType: 'HUMAN'
				});
				const form = await resolved.request.formData();
				const id = String(form.get('pwaId'));
				return sponsorSession.session.dispatch({
					commandType: 'EditPwa',
					targetAggregateType: 'PROFESSIONAL_WORK_ARCHITECTURE',
					targetAggregateId: id,
					expectedRevision: held.revision,
					payload: { pwaId: id, name: String(form.get('name')) }
				});
			});
			expect(refused).toMatchObject({
				status: 'REJECTED',
				producedEventIds: [],
				error: {
					code: 'RPH_INVARIANT_VIOLATION',
					message: `PWA ${pwaId} has an open authoring draft (${turnId}). A change made here now would not be in the draft, and would refuse it at acceptance. Accept or discard the draft first.`
				}
			});
			expect(f.read()).toEqual(before);
		} finally {
			releaseDraft(pwaId, turnId);
		}
	});

	it('refuses missing and malformed presentations without opening a fresh database', async () => {
		const { path, opened, sponsorPresentation } = configureServer('distinct');
		const malformed = sponsorPresentation.slice(0, -1) + '!';
		const cases = [
			['missing', undefined],
			['malformed', malformed]
		] as const;
		try {
			expect(existsSync(path), 'fresh configuration').toBe(false);
			const handle = await requestHook();
			for (const [label, presentation] of cases) {
				const event = requestEvent(post('/l17c6-test-cold-start-admission', {}, presentation));
				const admission = await resolveRequest(handle, event, async (resolved) =>
					(resolved.locals as { sponsorSession?: SponsorAdmission }).sponsorSession
				);
				expect(admission, label).toEqual({ ok: false, code: 'RPH_AUTHENTICATION_REQUIRED' });
				expect(existsSync(path), label).toBe(false);
			}
		} finally {
			// A regression could have opened the database. Close that handle before removing fixture files.
			if (existsSync(path)) {
				const { getEngine } = await import('./workbench.js');
				opened.closeEngine = () => getEngine().close();
			}
		}
	});

	it.each([
		['a missing presentation', () => undefined, 'RPH_AUTHENTICATION_REQUIRED'],
		['an unrecognized presentation', () => randomBytes(32).toString('base64url'), 'RPH_AUTHENTICATION_REQUIRED'],
		['an internal receiver credential', (f: Fixture) => f.internalCredential, 'RPH_AUTHENTICATION_REQUIRED'],
		['an authenticated ordinary HUMAN', (f: Fixture) => f.ordinaryPresentation, 'RPH_AUTHORITY_INSUFFICIENT']
	] as const)('refuses %s before a sponsor write', async (_name, presentation, code) => {
		const f = await fixture();
		const handle = await requestHook();
		expect(await sponsorApproval(f, handle, f.mintDecisionId(), f.sponsorPresentation))
			.toMatchObject({ ok: true, actor: { actorId: 'local-sponsor' } });
		const before = f.read();
		const refused = await sponsorApproval(f, handle, f.mintDecisionId(), presentation(f), async () => {
			throw new Error('Refused sponsor request reached the governed action');
		});
		expect(refused).toEqual({ ok: false, code });
		expect(f.read()).toEqual(before);
	});

	it.each([
		['a missing sponsor verifier', 'missing'],
		['an invalid sponsor verifier', 'invalid'],
		['one fingerprint shared by both browser sessions', 'shared']
	] as const)(
		'requires authentication with %s',
		async (_name, verifier) => {
			const f = await fixture(verifier);
			const handle = await requestHook();
			const before = f.read();
			const refused = await sponsorApproval(f, handle, f.mintDecisionId(), f.sponsorPresentation);
			expect(refused).toEqual({ ok: false, code: 'RPH_AUTHENTICATION_REQUIRED' });
			expect(f.read()).toEqual(before);
		}
	);
});
