// `JAN-EXEC` Phase 7, package L17c-7 — THE RUN REPORT'S READING OF THE ASSURANCE LOOP, ONE RECORDED FACT AT A TIME.
//
// `scripts/phase7/run-report-core.ts` reads from a run's archive which stage record, Historian's ask, Decision and replacement belong to which round,
// unit and Undertaking. A record that belongs elsewhere must never be shown as this round's, and a replaced unit never as the live one. Each case here is
// an archive the report accepts, changed by one edit (`phase7-archive-edits.ts`): the accepted archive is asserted beside it, so each refusal is the edit's.
//
// The archives are small: the units of §3.2 and the rows the loop writes, in the shapes the kernel's handlers and the page's batches write. Each unedited archive
// is held, by the last describe, to what the kernel could have written and to the problems the report states. No model is called.
// ⚠ An edit that changes an event and not its object, or an object and not its event, makes a record the kernel would not write. It is made on purpose: the
// report is to be right on a damaged archive too, and only such an edit changes one fact alone.
import { createHash } from 'node:crypto';
import { Engine, HISTORIAN_VALIDATOR_ID } from '@janumipwb/rph-application';
import type { DomainCommand } from '@janumipwb/rph-contracts';
import { canAdvanceWorkLifecycle, canTransition, satisfiesP1 } from '@janumipwb/rph-domain';
import { SqliteStorageAdapter } from '@janumipwb/rph-persistence';
import { createInMemoryArtifactStore } from '@janumipwb/rph-ports';
import { TEST_CRED, testAuthenticator } from '@janumipwb/rph-ports/testing';
import { describe, expect, it } from 'vitest';
import { recordStagePart } from '../apps/rph-demo/src/lib/server/assurance/assurance-stage-records.js';
import { STAGE_PART, type StagePart, type StagePartStatus } from '../apps/rph-demo/src/lib/server/assurance/assurance-stage-rows.js';
import { HELPER_INVOKER, HISTORIAN_POLICY_ID } from '../apps/rph-demo/src/lib/server/assurance/assurance-stage-roles.js';
import { STANDALONE_SPONSOR_ACTOR } from '../apps/rph-demo/src/lib/standalone-sponsor-actor.js';
import {
	buildRunReport,
	DECLARED_RERUN_OPTION,
	DECLARED_REVIEW_VALIDATORS,
	FLOOR_POLICIES,
	MODEL_EXECUTOR_NAME,
	PHASE7_UNITS,
	REJECTED_RERUN_NOTE,
	REJECTED_RERUN_OPTION,
	renderMarkdown,
	REPLACE_REACHED_WORK_OPTION,
	ROOT_COMPLETION_DETAIL,
	type LaneRows,
	type RunReport,
	type StoredEvent,
	type StoredObject,
	type StoreRows
} from '../scripts/phase7/run-report-core.js';
import {
	added, allOf, eventAt, moved, onEvent, onPayload, onState, stateOf, withObject, withoutEvent, withoutObject, type RowsEdit, type Which
} from './phase7-archive-edits.js';

type Fields = Readonly<Record<string, unknown>>;
type Case = readonly [title: string, edit: RowsEdit];

const UNIT = 'PROFESSIONAL_WORK_UNIT';
const DESIGN = 'pwu_design';
const REQUIREMENTS = 'pwu_requirements';
const IMPLEMENTATION = 'pwu_implementation';
/** A unit of the Undertaking the lane has no row for. */
const FURTHER = 'pwu_further';
const unchanged: RowsEdit = (rows) => rows;

const specOf = (slug: string) => {
	const spec = PHASE7_UNITS.find((unit) => unit.slug === slug);
	if (spec === undefined) throw new Error(`§3.2 has no unit ${slug}`);
	return spec;
};

// ── THE ARCHIVE, ROW BY ROW, AS THE KERNEL COMMITS IT ──
//
// The kernel writes a unit's state and the event that says it in one commit (`handlers/pwu.ts`), so the recorder does too: no unit's stored state can say
// other than its last event, and a move the kernel's own machines do not have throws here. What the report never reads of a record is left out.

/** The four axes a unit is proposed with (`proposePwu`). */
const SEEDED = { workLifecycleState: 'PROPOSED', executionState: 'NOT_PLANNED', assuranceState: 'UNASSESSED', shapeIntegrityState: 'UNKNOWN' };
type Axes = typeof SEEDED;
const SUB_AXES = ['executionState', 'assuranceState', 'shapeIntegrityState'] as const;
const kernelAllows = (from: Axes, to: Axes): boolean =>
	(from.workLifecycleState === to.workLifecycleState ? satisfiesP1(to) : canAdvanceWorkLifecycle(from.workLifecycleState, to.workLifecycleState, to).ok) &&
	SUB_AXES.every((axis) => from[axis] === to[axis] || canTransition(`PWU.${axis}`, from[axis], to[axis]));

function recorder() {
	const objects: StoredObject[] = [];
	const events: StoredEvent[] = [];
	const emit = (eventType: string, aggregateType: string, aggregateId: string, payload: Fields) => {
		const sequence = events.length + 1;
		events.push({ sequence, eventId: `evt_${sequence}`, eventType, aggregateType, aggregateId, commandId: `ui-${sequence}`, correlationId: null, payload });
	};
	/** One object and the event that first recorded it. */
	const keep = (objectType: string, id: string, state: Fields, eventType: string, payload: Fields = state) => {
		objects.push({ id, objectType, state, firstSequence: events.length + 1 });
		emit(eventType, objectType, id, payload);
	};
	const rows = (): StoreRows => ({ objects: [...objects], events: [...events], content: null });
	const stateNow = (id: string) => stateOf(rows(), id);
	const write = (id: string, change: Fields) => {
		const state = { ...stateNow(id), ...change };
		objects.splice(0, objects.length, ...objects.map((row) => row.id === id ? { ...row, state } : row));
	};
	/** One move of a unit: its state and its event. */
	const move = (id: string, eventType: string, change: Partial<Axes>, payload: Fields = change) => {
		const from = stateNow(id) as unknown as Axes;
		if (!kernelAllows(from, { ...from, ...change })) throw new Error(`The kernel has no move of ${id} from ${from.workLifecycleState} by ${JSON.stringify(change)}`);
		write(id, change);
		emit(eventType, UNIT, id, payload);
	};
	/** `ChangePwuState`, as the page dispatches it (`chg`): the state it leaves is the stored one. */
	const change = (id: string, newState: string, executionState: string, assuranceState: string, supportingObjectIds: readonly string[] = []) => {
		const axes = { executionState, assuranceState, shapeIntegrityState: 'PRESERVED' };
		const previousState = stateNow(id).workLifecycleState;
		move(id, 'PwuStateChanged', { workLifecycleState: newState, ...axes }, { previousState, newState, ...axes, reasonCode: 'CONTROLLER', supportingObjectIds });
	};
	return { emit, keep, write, move, change, stateNow, rows };
}
type Recorder = ReturnType<typeof recorder>;

/** What a unit is instantiated from its type with. */
const kindOf = (slug: string, title = specOf(slug).title, pwuTypeId = `pwutype_${slug}`) =>
	({ title, pwuTypeId, pwuKind: specOf(slug).type.pwuKind, assurancePolicyIds: specOf(slug).type.policyIds });

const proposeUnit = (r: Recorder, id: string, { assurancePolicyIds, ...kind }: ReturnType<typeof kindOf>, parentWorkUnitId?: string) => {
	const shape = { ...kind, isLocalExtension: false, intentId: 'int_1', ...(parentWorkUnitId === undefined ? {} : { parentWorkUnitId }), ...SEEDED };
	// No unit here names one it waits for, so the kernel lets any of them begin.
	r.keep(UNIT, id, { ...shape, undertakingId: 'und_1', dependencyIds: [], assurancePolicyIds }, 'PwuProposed', { pwuId: id, ...shape });
};

const recordUndertaking = (r: Recorder) => {
	r.keep('PROFESSIONAL_WORK_ARCHITECTURE', 'pwa_1', { name: 'CLI Product Realization', publicationStatus: 'PUBLISHED' }, 'PwaCreated');
	r.keep('INTENT', 'int_1', { intentStatus: 'RAW' }, 'IntentCaptured', { intentId: 'int_1', intentStatus: 'RAW' });
	r.keep('UNDERTAKING', 'und_1', { name: 'wordfreq realization', status: 'ACTIVE' }, 'UndertakingCreated');
};
type Ids = Readonly<Record<string, string>>;
/** The published PWA, the Undertaking and §3.2's five units, each phase a child of the root; `ids` names a unit otherwise than `pwu_<slug>`. */
function proposeTree(r: Recorder, ids: Ids = {}) {
	recordUndertaking(r);
	for (const { slug } of PHASE7_UNITS)
		proposeUnit(r, ids[slug] ?? `pwu_${slug}`, kindOf(slug), slug === 'root' ? undefined : (ids.root ?? 'pwu_root'));
}

const assess = (r: Recorder, id: string, assurancePolicyId: string, over: string, disposition: string, validatorId: string) => {
	const subject = { assessmentId: id, assurancePolicyId, subjectObjectIds: [over] };
	r.keep('ASSURANCE_ASSESSMENT', id, { ...subject, assessmentState: disposition }, 'AssuranceAssessmentRequested', subject);
	r.emit('AssuranceAssessmentCompleted', 'ASSURANCE_ASSESSMENT', id, { ...subject, disposition, recommendedControlActions: [], validatorId, validatorVersion: '1' });
};

const planIdsOf = (rows: StoreRows, unitId: string) =>
	rows.objects.filter((row) => row.objectType === 'EXECUTION_PLAN' && row.state.workUnitId === unitId).map((row) => row.id);

/** The unit's work done, by a plan of one step: Begin and Execute's, or, of a unit sent back to planning, a plan that supersedes the one before it. */
function perform(r: Recorder, unitId: string, by: 'model' | 'press' = 'model') {
	const earlier = planIdsOf(r.rows(), unitId);
	const name = earlier.length === 0 ? unitId : `${unitId}_${earlier.length + 1}`;
	const [plan, stepId, workProduct] = [`plan_${name}`, `step_${name}`, `art_${name}`];
	if (earlier.length === 0) {
		r.move(unitId, 'PwuShapingStarted', { workLifecycleState: 'SHAPING' });
		r.move(unitId, 'PwuMarkedReady', { workLifecycleState: 'READY' });
	}
	r.keep('EXECUTION_PLAN', plan, { workUnitId: unitId, status: 'ACTIVE', steps: [{ id: stepId, stepState: 'SUCCEEDED' }] }, 'ExecutionPlanProposed', {
		workUnitId: unitId, planVersion: 1, stepIds: [stepId], status: 'UNDER_REVIEW'
	});
	for (const superseded of earlier.slice(-1)) {
		r.write(superseded, { status: 'SUPERSEDED' });
		r.emit('ExecutionPlanSuperseded', 'EXECUTION_PLAN', superseded, { supersedingExecutionPlanId: plan, status: 'SUPERSEDED' });
	}
	r.emit('ExecutionPlanApproved', 'EXECUTION_PLAN', plan, { status: 'APPROVED' });
	r.emit('ExecutionPlanActivated', 'EXECUTION_PLAN', plan, { status: 'ACTIVE' });
	if (earlier.length === 0) r.change(unitId, 'PLANNED', 'PLANNED', 'UNASSESSED', [plan]);
	r.change(unitId, 'EXECUTING', 'QUEUED', 'UNASSESSED', [plan]);
	r.emit('ExecutionStepStarted', 'EXECUTION_PLAN', plan, { stepId });
	r.change(unitId, 'EXECUTING', 'RUNNING', 'UNASSESSED', [plan]);
	if (by === 'model') {
		r.keep('MODEL_EXCHANGE', `mex_${name}`, {
			plane: 'EXECUTION', subjectObjectId: unitId, disposition: 'ACCEPTED', parseOutcome: { outcome: 'PARSED', detail: '' }
		}, 'ModelExchangeRecorded');
		r.keep('ARTIFACT', workProduct, {
			artifactType: 'WORK_PRODUCT', producingPwuId: unitId, producingExecutionAttemptId: `${stepId}#1`, storageKey: `k_${workProduct}`,
			contentHash: 'sha256:' + createHash('sha256').update(workProduct).digest('hex')
		}, 'ArtifactRecorded');
		for (const policy of FLOOR_POLICIES) assess(r, `asm_${workProduct}_${policy}`, policy, workProduct, 'SATISFIED', policy);
	}
	r.emit('ExecutionStepSucceeded', 'EXECUTION_PLAN', plan, { stepId, proposedEvidenceIds: [], ...(by === 'model' ? {
		outputArtifactIds: [workProduct],
		executionProvenance: { executedBy: { actorId: 'model:fixture-executor', actorType: 'AGENT', displayName: MODEL_EXECUTOR_NAME } }
	} : { outputArtifactIds: [], noOutputResult: { reason: 'NO_DOWNSTREAM_CONSUMABLE_RESULT', detail: ROOT_COMPLETION_DETAIL } }) });
	r.change(unitId, 'EXECUTING', 'SUCCEEDED', 'UNASSESSED', [plan]);
}

/** The unit's sign-off, its first declared review's verdict `verdictId` and that disposition, the others satisfied. */
function signOff(r: Recorder, unitId: string, verdictId: string, disposition: 'REJECTED' | 'SATISFIED') {
	const verdicts = (r.stateNow(unitId).assurancePolicyIds as readonly string[]).map((policy, at) => {
		const id = at === 0 ? verdictId : `${verdictId}_${at + 1}`;
		assess(r, id, policy, unitId, at === 0 ? disposition : 'SATISFIED', DECLARED_REVIEW_VALIDATORS[0]);
		return id;
	});
	r.change(unitId, 'EVIDENCE_PENDING', 'SUCCEEDED', 'EVIDENCE_REQUIRED');
	r.change(unitId, 'UNDER_ASSURANCE', 'SUCCEEDED', 'READY_FOR_ASSESSMENT');
	r.change(unitId, 'UNDER_ASSURANCE', 'SUCCEEDED', 'ASSESSING', verdicts);
	r.change(unitId, 'UNDER_ASSURANCE', 'SUCCEEDED', disposition, verdicts);
	if (disposition === 'SATISFIED') r.change(unitId, 'SATISFIED', 'SUCCEEDED', 'SATISFIED');
}
const accept = (r: Recorder, unitId: string, by: 'model' | 'press' = 'model') => {
	perform(r, unitId, by);
	signOff(r, unitId, `asm_${unitId}`, 'SATISFIED');
};

const decide = (r: Recorder, decisionId: string, selectedOption: string, subjectObjectIds: readonly string[], decisionType = 'REPLAN') => {
	const decision = { decisionType, selectedOption, subjectObjectIds, rationale: 'Synthetic rationale' };
	const subjectSemanticVersions = Object.fromEntries(subjectObjectIds.map((id) => [id, 1]));
	const authority = { actorId: 'local-professional', actorType: 'HUMAN' };
	r.keep('DECISION', decisionId, { ...decision, subjectSemanticVersions, authority, status: 'EFFECTIVE' }, 'DecisionProposed', {
		...decision, authority, status: 'PROPOSED'
	});
	r.emit('DecisionEffective', 'DECISION', decisionId, { ...decision, decisionId, subjectSemanticVersions, effectiveAt: '2026-10-09T12:00:00.000Z' });
};
/** The way back of a rejected unit in place (D71): the Decision, the unit's return to planning citing it and the verdict, and the work done again. */
function rerun(r: Recorder, unitId: string, decisionId: string, verdictId: string) {
	const plan = planIdsOf(r.rows(), unitId).at(-1) ?? '';
	decide(r, decisionId, REJECTED_RERUN_OPTION, [unitId, plan, plan.replace('plan_', 'art_'), verdictId]);
	r.change(unitId, 'PLANNED', 'PLANNED', 'UNASSESSED', [decisionId, verdictId]);
	perform(r, unitId);
}

// ── THE LANE'S RECORD ──

const ANSWERED = { status: 200, envelopeType: 'success', timedOutAfterMs: null };
/** The lane's row of each of §3.2's units, begun where the archive holds its plan. */
const laneRows = (rows: StoreRows, ids: Ids = {}): Fields[] => PHASE7_UNITS.map(({ order, slug }) => {
	const unitId = ids[slug] ?? `pwu_${slug}`;
	return { order, slug, unitId, beginExecute: planIdsOf(rows, unitId).length === 0 ? null : ANSWERED };
});
/** One row changed, by its slug. */
const rowOf = (rows: readonly Fields[], slug: string, change: Fields): Fields[] => {
	if (!rows.some((row) => row.slug === slug)) throw new Error(`The lane has no row ${slug}`);
	return rows.map((row) => row.slug === slug ? { ...row, ...change } : row);
};

function laneOf(units: readonly Fields[], run: Fields = {}, archives: LaneRows['archives'] = []): LaneRows {
	return {
		run: { mode: 'paid', units, end: { reason: 'withheld' }, ...run },
		boot: { startedAt: '2026-10-09T12:00:00.000Z', overlay: { JPWB_DEMO_DB: 'E:/runs/p7/demo.sqlite' } },
		posts: [], actions: [], archives, archiveRead: '06-final', problems: []
	};
}

const reportOf = (rows: StoreRows, lane: LaneRows = laneOf(laneRows(rows))): RunReport => buildRunReport(rows, lane, { accountNames: ['jdoe'] }).report;
/** The report of a run continued from `inherited`, the archive as its predecessor left it. */
const continuedReportOf = (rows: StoreRows, inherited: StoreRows, lane: LaneRows, inheritedBoundary = '00-inherited'): RunReport =>
	buildRunReport(rows, lane, { accountNames: ['jdoe'], continuation: {
		pwaId: 'pwa_1', undertakingId: 'und_1', inherited,
		predecessor: { predecessorId: 'synthetic-predecessor', startedAt: null, endReason: 'paused-for-person', endedAt: '2026-12-09T12:00:00.000Z',
			archiveRead: '06-final', archivesPresent: ['06-final'], inheritedBoundary }
	} }).report;
const foundBy = (report: RunReport, act: string) => {
	const audited = report.audit.acts.find((row) => row.act === act);
	if (audited === undefined) throw new Error(`The audit has no act ${act}`);
	return audited.found;
};
/** The event as a finding names it. */
const named = (rows: StoreRows, eventType: string, aggregateId: string) => {
	const { sequence } = eventAt(rows, [eventType, aggregateId]);
	return { sequence, eventType, aggregateId };
};

/** Every archive the cases below change, each held once, unedited, by the last describe: to the kernel's writing, and to the problems the report states. */
const bases: (readonly [title: string, rows: StoreRows, lane: LaneRows, problems: readonly string[]])[] = [];
const base = (title: string, rows: StoreRows, { lane = laneOf(laneRows(rows)), problems = [] as readonly string[] } = {}): StoreRows => {
	bases.push([title, rows, lane, problems]);
	return rows;
};

// ── A ROUND OF THE LOOP ──

const ROUND = 'asm_round_1';
const FURTHER_ROUND_ID = 'asm_round_further';

function roundWriter(r: Recorder) {
	/** Each round's unit, in the order the rounds opened. */
	const unitOf = new Map<string, string>();
	let latest = ROUND;
	const unitIn = (round: string) => {
		const unitId = unitOf.get(round);
		if (unitId === undefined) throw new Error(`No round ${round} is open`);
		return unitId;
	};
	return {
		/** `over`'s work done and rejected by its declared review: the round the records written after it name. A unit already rejected is first re-run. */
		round: (id: string, over: string) => {
			const earlier = [...unitOf].filter(([, unitId]) => unitId === over).at(-1)?.[0];
			if (earlier === undefined) perform(r, over);
			else rerun(r, over, `dec_before_${id}`, earlier);
			signOff(r, over, id, 'REJECTED');
			unitOf.set(id, over);
			latest = id;
		},
		historian: (id: string, state: string) => assess(r, id, HISTORIAN_POLICY_ID, unitIn(latest), state, HISTORIAN_VALIDATOR_ID),
		/** One part of the round's stage: its artifact `art_<name>`, then its evidence `evd_<name>`. `of` names an open round other than the latest. */
		stage: (name: string, part: StagePart, status: StagePartStatus,
			o: { readonly assessment?: string; readonly limitations?: readonly string[]; readonly of?: string } = {}) => {
			const round = o.of ?? latest;
			const content = { storageKey: `k_${name}`, contentHash: 'sha256:' + createHash('sha256').update(name).digest('hex'), byteSize: name.length };
			r.keep('ARTIFACT', `art_${name}`, { artifactId: `art_${name}`, artifactType: part, ...content, status }, 'ArtifactRecorded');
			const stage = { part, round, undertakingId: 'und_1', unitId: unitIn(round), status, ...(o.assessment === undefined ? {} : { assessment: o.assessment }) };
			const evidence = {
				evidenceId: `evd_${name}`, evidenceType: 'SOURCE', contentReference: { stage, artifactId: `art_${name}`, ...content },
				producedBy: { actorId: 'assurance-stage', actorType: 'AGENT' }, limitations: [...(o.limitations ?? [])]
			};
			r.keep('EVIDENCE', `evd_${name}`, { ...evidence, status: 'PROPOSED' }, 'EvidenceProposed', evidence);
		}
	};
}

/** The requirements accepted, and the design's work done and rejected at its sign-off by its declared review; then what `write` records of the loop. */
function loopArchive(write: (w: ReturnType<typeof roundWriter>, r: Recorder) => void = () => undefined): StoreRows {
	const r = recorder();
	proposeTree(r);
	proposeUnit(r, FURTHER, kindOf('design', 'A further unit', 'pwutype_further'), 'pwu_root');
	accept(r, REQUIREMENTS);
	const w = roundWriter(r);
	w.round(ROUND, DESIGN);
	write(w, r);
	return r.rows();
}

const objectAt = (value: unknown): Fields => {
	if (typeof value !== 'object' || value === null) throw new Error('The archive holds no such record');
	return value as Fields;
};
const evidenceSaid = (evidenceId: string) => ['EvidenceProposed', evidenceId] as const;
const referenceOf = (rows: StoreRows, evidenceId: string) => objectAt(eventAt(rows, evidenceSaid(evidenceId)).payload.contentReference);
/** What the evidence's recording says of its content, its object kept. */
const saidOfContent = (evidenceId: string, change: Fields): RowsEdit => (rows) =>
	onPayload(evidenceSaid(evidenceId), { contentReference: { ...referenceOf(rows, evidenceId), ...change } })(rows);
/** What the evidence's recording says of its stage, its object kept. */
const saidOfStage = (evidenceId: string, change: Fields): RowsEdit => (rows) =>
	saidOfContent(evidenceId, { stage: { ...objectAt(referenceOf(rows, evidenceId).stage), ...change } })(rows);
/** One fact of the evidence's content, the same in its recording and in its object. */
const onContentOf = (evidenceId: string, change: (reference: Fields) => Fields): RowsEdit => (rows) => {
	const contentReference = { ...referenceOf(rows, evidenceId), ...change(referenceOf(rows, evidenceId)) };
	return allOf(onPayload(evidenceSaid(evidenceId), { contentReference }), onState(evidenceId, { contentReference }))(rows);
};
/** The evidence made to name another recorded artifact as its content. */
const namesArtifact = (evidenceId: string, artifactId: string): RowsEdit => (rows) => {
	const { storageKey, contentHash, byteSize } = stateOf(rows, artifactId);
	return onContentOf(evidenceId, () => ({ artifactId, storageKey, contentHash, byteSize }))(rows);
};

describe('L17c-7: a stage record is shown in a round only on its own recording', () => {
	const CHAPTER = 'evd_chapter';
	const recorded = base('a chapter with two limitations', loopArchive((w) =>
		w.stage('chapter', STAGE_PART.CHAPTER, 'failing', { limitations: ['no claim is cited', 'no cause is named'] })));
	const said = evidenceSaid(CHAPTER);
	const kept = ['ArtifactRecorded', 'art_chapter'] as const;
	const shownIn = (rows: StoreRows) => {
		const report = reportOf(rows);
		return { audited: foundBy(report, 'runAssuranceStage').map((finding) => finding.aggregateId), rounds: report.loopRounds?.length ?? 0 };
	};

	it('L17c-7: a chapter whose recording, artifact and round agree is the round’s one stage finding', () => {
		expect(foundBy(reportOf(recorded), 'runAssuranceStage')).toEqual([{
			...named(recorded, 'EvidenceProposed', CHAPTER), unit: 'design',
			why: 'the round’s assurance stage recorded its chapter outcome (failing); no Decision or recovery effect is inferred'
		}]);
		expect(shownIn(recorded)).toEqual({ audited: [CHAPTER], rounds: 1 });
	});

	it.each<Case>([
		['its recording is of another evidence', onEvent(said, { aggregateId: 'evd_elsewhere' })],
		['its recording is on another kind of record', onEvent(said, { aggregateType: 'ARTIFACT' })],
		['its recording is of evidence of another type', onPayload(said, { evidenceType: 'TEST_RESULT' })],
		['its recording names another artifact', saidOfContent(CHAPTER, { artifactId: 'art_elsewhere' })],
		['its recording names another storage key', saidOfContent(CHAPTER, { storageKey: 'k_elsewhere' })],
		['its recording names other bytes', saidOfContent(CHAPTER, { contentHash: 'sha256:elsewhere' })],
		['its recording names another part of the stage', saidOfStage(CHAPTER, { part: STAGE_PART.DIAGNOSIS })],
		['its recording names another round', saidOfStage(CHAPTER, { round: 'asm_elsewhere' })],
		['its recording names another Undertaking', saidOfStage(CHAPTER, { undertakingId: 'und_2' })],
		['its recording names another unit', saidOfStage(CHAPTER, { unitId: REQUIREMENTS })],
		['its recording gives another outcome', saidOfStage(CHAPTER, { status: 'recorded' })],
		['its recording names a unit its object does not', saidOfStage(CHAPTER, { named: REQUIREMENTS })],
		['its recording names an assessment its object does not', saidOfStage(CHAPTER, { assessment: 'asm_elsewhere' })],
		['its recording holds fewer limitations than its object', onPayload(said, { limitations: ['no claim is cited'] })],
		['its recording holds another second limitation', onPayload(said, { limitations: ['no claim is cited', 'another cause'] })],
		['its artifact’s recording is on another kind of record', onEvent(kept, { aggregateType: 'EVIDENCE' })],
		['its artifact’s recording is of another artifact', onEvent(kept, { aggregateId: 'art_elsewhere' })],
		['its artifact was recorded only after it', moved(kept, 'after', said)],
		['its artifact was recorded as another part', onPayload(kept, { artifactType: STAGE_PART.DIAGNOSIS })],
		['its artifact was recorded with another outcome', onPayload(kept, { status: 'recorded' })],
		['its artifact was recorded under another storage key', onPayload(kept, { storageKey: 'k_elsewhere' })],
		['its artifact was recorded with other bytes', onPayload(kept, { contentHash: 'sha256:elsewhere' })]
	])('L17c-7: a chapter is shown in no round when %s', (_title, edit) => {
		expect(shownIn(edit(recorded))).toEqual({ audited: [], rounds: 0 });
	});
});

describe('L17c-7: a stage record is shown only in a round of its own unit and Undertaking', () => {
	const recorded = base('two rejected units, each with its chapter', loopArchive((w) => {
		w.stage('design_chapter', STAGE_PART.CHAPTER, 'recorded');
		w.round(FURTHER_ROUND_ID, FURTHER);
		w.stage('further_chapter', STAGE_PART.CHAPTER, 'recorded');
	}));
	const DESIGN_ROUND = [ROUND, DESIGN];
	const FURTHER_ROUND = [FURTHER_ROUND_ID, FURTHER];
	const roundsOf = (rows: StoreRows) => {
		const report = reportOf(rows);
		// The audit and the rounds are two readings of one set of records, so both are held.
		expect(foundBy(report, 'runAssuranceStage')).toHaveLength(report.loopRounds?.length ?? 0);
		return report.loopRounds?.map((round) => [round.openingAssessmentId, round.unitId]);
	};
	const opened = ['AssuranceAssessmentCompleted', ROUND] as const;

	it.each<readonly [string, RowsEdit, readonly (readonly string[])[]]>([
		['each of two rejected units shows its own round', unchanged, [DESIGN_ROUND, FURTHER_ROUND]],
		['a record made for another Undertaking is left out', onContentOf('evd_design_chapter', (reference) =>
			({ stage: { ...objectAt(reference.stage), undertakingId: 'und_2' } })), [FURTHER_ROUND]],
		['a record over a unit of another Undertaking is left out', onState(FURTHER, { undertakingId: 'und_2' }), [DESIGN_ROUND]],
		['a round whose opening verdict is first over another unit is left out',
			onState(ROUND, { subjectObjectIds: [REQUIREMENTS, DESIGN] }), [FURTHER_ROUND]],
		['a round whose opening verdict did not reject is left out', onPayload(opened, { disposition: 'SATISFIED' }), [FURTHER_ROUND]],
		['a record made before its round’s verdict concluded is left out', moved(opened, 'after', evidenceSaid('evd_design_chapter')), [FURTHER_ROUND]]
	])('L17c-7: %s', (_title, edit, expected) => {
		expect(roundsOf(edit(recorded))).toEqual(expected);
	});

	const diagnosed = base('a diagnosis and no chapter', loopArchive((w) => w.stage('diagnosis', STAGE_PART.DIAGNOSIS, 'recorded')));
	it('L17c-7: a round whose stage recorded no chapter gives no stage finding', () => {
		const report = reportOf(diagnosed);
		expect(report.loopRounds?.flatMap((round) => round.records.map((record) => record.part))).toEqual([STAGE_PART.DIAGNOSIS]);
		expect(foundBy(report, 'runAssuranceStage')).toEqual([]);
	});

	const threeChapters = base('two chapters of one round, and one of the round after its re-run', loopArchive((w) => {
		w.stage('first', STAGE_PART.CHAPTER, 'failing');
		w.stage('again', STAGE_PART.CHAPTER, 'recorded');
		w.round('asm_round_2', DESIGN);
		w.stage('later', STAGE_PART.CHAPTER, 'recorded');
	}));
	it('L17c-7: a second chapter of one round adds no stage finding, and a later round of the same unit adds its own', () => {
		expect(foundBy(reportOf(threeChapters), 'runAssuranceStage').map((finding) => finding.aggregateId)).toEqual(['evd_first', 'evd_later']);
	});
});

describe('L17c-7: evidence is listed as put in by hand only where the Workbench did not record it itself', () => {
	const AT = '2026-10-09T12:00:00.000Z';
	const MINTED = '01ARZ3NDEKTSV4RRFFQ69G5FAV';
	const listed = (rows: StoreRows) => foundBy(reportOf(rows), 'proposeEvidence').map((finding) => finding.aggregateId);

	/** The archive, and what the kernel records of the two commands the stage’s own writer sends for one part. */
	async function withRecordOf(part: StagePart): Promise<StoreRows> {
		const store = new SqliteStorageAdapter({ now: () => AT });
		let made = 0;
		const kernel = new Engine({ authenticate: testAuthenticator(), store, now: () => AT, newEventId: () => `evt_stage_${++made}` }).as(TEST_CRED.agent);
		await recordStagePart({
			store: createInMemoryArtifactStore(), tenantPrefix: 'tenant-test', newId: (prefix) => `${prefix}_${MINTED}`, now: () => AT,
			runSteps: (steps) => {
				for (const [commandType, targetAggregateType, targetAggregateId, payload] of steps) {
					const command: DomainCommand = { commandId: `cmd_${targetAggregateId}`, commandType, commandSchemaVersion: 1, targetAggregateType,
						targetAggregateId, issuedAt: AT, correlationId: 'stage', idempotencyKey: `key_${targetAggregateId}`, payload };
					expect(kernel.dispatch(command)).toMatchObject({ status: 'ACCEPTED' });
				}
				return null;
			}
		}, {
			part, roundId: ROUND, undertakingId: 'und_1', unitId: DESIGN, bytes: '{}', status: 'recorded', limitations: [],
			producedBy: { actorId: 'agent:assurance-stage', actorType: 'AGENT', displayName: 'Assurance stage' }
		});
		const rows = loopArchive((_w, r) => {
			for (const { eventType, aggregateType, aggregateId, payload } of store.readAllEvents())
				r.keep(aggregateType, aggregateId, objectAt(store.loadObject(aggregateId)?.state), eventType, objectAt(payload));
		});
		store.close();
		return rows;
	}

	it.each(Object.values(STAGE_PART))('L17c-7 (red first): the record the stage’s own writer makes of a %s is not listed', async (part) => {
		const rows = await withRecordOf(part);
		expect(listed(rows)).toEqual([]);
		expect(listed(withoutEvent(['ArtifactRecorded', `art_${MINTED}`])(rows)), 'the same record, its artifact never recorded').toEqual([`evd_${MINTED}`]);
	});

	/** The archive with one piece of evidence more. */
	const withEvidence = (evidence: Fields) => loopArchive((_w, r) =>
		r.keep('EVIDENCE', 'evd_given', { ...evidence, status: 'PROPOSED' }, 'EvidenceProposed', { ...evidence, status: 'PROPOSED' }));
	const MODEL = { actorId: 'model:fixture-model', actorType: 'AGENT', displayName: MODEL_EXECUTOR_NAME };
	/** A command a model ran, as the evidence join records it. */
	const ranBy = (producedBy: Fields, scope: string): Fields =>
		({ evidenceType: 'OBSERVATION', scope, producedBy, contentReference: { command: ['npm', 'test'], exitCode: 0, timedOut: false } });
	/** Evidence as the page’s own form records it: the person signed in, and where its content is. */
	const byPerson = (scope: string): Fields => ({ evidenceType: 'SOURCE', scope, contentReference: { uri: 'https://example.test/notes' },
		producedBy: { actorId: 'local-professional', actorType: 'HUMAN', displayName: 'Local professional' } });
	const OF_UNIT = `commands run by the executing model for work unit ${DESIGN}`;
	const OF_HELPER = `commands run by the assurance stage's hypothesizer of round ${ROUND}`;
	const OF_CHAPTER = `the assurance stage of work unit ${DESIGN}, round ${ROUND}: ${STAGE_PART.CHAPTER}`;

	it.each(Object.keys(HELPER_INVOKER))('L17c-7 (red first): a command the stage’s %s ran is not listed', (role) => {
		expect(listed(withEvidence(ranBy(MODEL, `commands run by the assurance stage's ${role} of round ${ROUND}`)))).toEqual([]);
	});
	it('L17c-7: a command a unit’s own model ran is not listed', () => {
		expect(listed(withEvidence(ranBy(MODEL, OF_UNIT)))).toEqual([]);
	});

	it.each<readonly [string, Fields]>([
		['a person’s evidence in their own words', byPerson('what I saw')],
		['a person’s evidence in the words of the stage’s record of a chapter', byPerson(OF_CHAPTER)],
		['a person’s evidence in the words of a helper’s command', byPerson(OF_HELPER)],
		['a person’s evidence in the words of a unit’s command', byPerson(OF_UNIT)],
		['a command a model ran for no unit and no helper', ranBy(MODEL, 'what it saw')],
		['a helper’s command recorded as run by no model', ranBy({ ...MODEL, actorId: 'agent:workbench-host' }, OF_HELPER)],
		['a helper’s command recorded as run by a person under a model’s name', ranBy({ ...MODEL, actorType: 'HUMAN' }, OF_HELPER)]
	])('L17c-7: %s is still listed', (_title, evidence) => {
		expect(listed(withEvidence(evidence))).toEqual(['evd_given']);
	});
});

describe('L17c-7: a round’s second ask of the Historian is found on its own record', () => {
	const asked = base('two asks of the Historian, each with its assessment', loopArchive((w) => {
		w.stage('chapter', STAGE_PART.CHAPTER, 'recorded');
		w.historian('asm_ask_1', 'INCONCLUSIVE');
		w.stage('ask_1', STAGE_PART.HISTORIAN, 'recorded', { assessment: 'asm_ask_1' });
		w.historian('asm_ask_2', 'SATISFIED');
		w.stage('ask_2', STAGE_PART.HISTORIAN, 'recorded', { assessment: 'asm_ask_2' });
	}));
	const second = ['AssuranceAssessmentCompleted', 'asm_ask_2'] as const;
	const why = (ask: number) => `the Historian’s ask ${ask} of this round is recorded; no conclusion or recovery effect is inferred`;
	const again = (rows: StoreRows) => foundBy(reportOf(rows), 'rerunHistorian');

	it('L17c-7: the second recorded ask is found at its assessment’s completion', () => {
		expect(again(asked)).toEqual([{ ...named(asked, ...second), unit: 'design', why: why(2) }]);
	});

	it.each<Case>([
		['on another kind of record', onEvent(second, { aggregateType: 'ASSURANCE_OBSERVATION' })],
		['by a validator other than the Historian', onPayload(second, { validatorId: DECLARED_REVIEW_VALIDATORS[0] })],
		['over another unit', onPayload(second, { subjectObjectIds: [REQUIREMENTS] })]
	])('L17c-7: a second ask is not found when its assessment was completed %s', (_title, edit) => {
		const report = reportOf(edit(asked));
		expect(report.loopRounds?.map((round) => round.historian.length), 'the round still lists both asks').toEqual([2]);
		expect(foundBy(report, 'rerunHistorian')).toEqual([]);
	});

	const unrecorded = base('a second ask no stage record names', loopArchive((w) => {
		w.stage('ask_1', STAGE_PART.HISTORIAN, 'failing');
		w.historian('asm_unrecorded', 'INCONCLUSIVE');
	}));
	it('L17c-7: a second ask no stage record names is found at its assessment’s completion', () => {
		expect(again(unrecorded)).toEqual([{ ...named(unrecorded, 'AssuranceAssessmentCompleted', 'asm_unrecorded'), unit: 'design', why: why(2) }]);
	});

	const twice = base('two records of one assessment', loopArchive((w) => {
		w.stage('ask_1', STAGE_PART.HISTORIAN, 'failing');
		w.historian('asm_twice', 'SATISFIED');
		w.stage('ask_2', STAGE_PART.HISTORIAN, 'recorded', { assessment: 'asm_twice' });
		w.stage('ask_3', STAGE_PART.HISTORIAN, 'recorded', { assessment: 'asm_twice' });
	}));
	it('L17c-7: a second and a third record of one assessment are one finding', () => {
		expect(again(twice)).toEqual([{ ...named(twice, 'AssuranceAssessmentCompleted', 'asm_twice'), unit: 'design', why: why(2) }]);
	});

	const interleaved = base('two rounds open at once, each asked twice', loopArchive((w) => {
		w.stage('design_1', STAGE_PART.HISTORIAN, 'failing');
		w.round(FURTHER_ROUND_ID, FURTHER);
		w.stage('further_1', STAGE_PART.HISTORIAN, 'failing');
		w.stage('further_2', STAGE_PART.HISTORIAN, 'failing');
		w.stage('design_2', STAGE_PART.HISTORIAN, 'failing', { of: ROUND });
	}));
	it('L17c-7: second asks of two open rounds are found in the order they were recorded, not in the order the rounds opened', () => {
		expect(reportOf(interleaved).loopRounds?.map((round) => round.openingAssessmentId), 'the design’s round opened first').toEqual([ROUND, FURTHER_ROUND_ID]);
		expect(again(interleaved).map((finding) => finding.aggregateId)).toEqual(['evd_further_2', 'evd_design_2']);
	});

	// An ask that made no assessment has only its own stage record to be found at, so each case below holds an earlier record that differs in one fact.
	const failedTwice = base('two asks that made no assessment', loopArchive((w) => {
		w.stage('chapter', STAGE_PART.CHAPTER, 'failing');
		w.stage('ask_1', STAGE_PART.HISTORIAN, 'failing');
		w.stage('ask_2', STAGE_PART.HISTORIAN, 'failing');
	}));
	const twoRounds = base('an ask of one round, and two of the round after its re-run', loopArchive((w) => {
		w.stage('earlier', STAGE_PART.HISTORIAN, 'failing');
		w.round('asm_round_2', DESIGN);
		w.stage('ask_1', STAGE_PART.HISTORIAN, 'failing');
		w.stage('ask_2', STAGE_PART.HISTORIAN, 'failing');
	}));
	const firstAssessed = base('two asks, the second with no assessment', loopArchive((w) => {
		w.historian('asm_ask_1', 'INCONCLUSIVE');
		w.stage('ask_1', STAGE_PART.HISTORIAN, 'recorded', { assessment: 'asm_ask_1' });
		w.stage('ask_2', STAGE_PART.HISTORIAN, 'recorded');
	}));
	it.each<readonly [string, StoreRows, RowsEdit]>([
		['the first ask, which made none either', failedTwice, unchanged],
		['an earlier round’s ask of the same artifact', twoRounds, namesArtifact('evd_ask_2', 'art_earlier')],
		['the round’s chapter of the same artifact', failedTwice, allOf(namesArtifact('evd_ask_2', 'art_chapter'), (rows) => added({
			eventType: 'ArtifactRecorded', aggregateType: 'ARTIFACT', aggregateId: 'art_chapter',
			payload: { ...stateOf(rows, 'art_chapter'), artifactType: STAGE_PART.HISTORIAN }
		}, 'before', evidenceSaid('evd_ask_2'))(rows))],
		['the first ask of the same artifact, which made one', firstAssessed, namesArtifact('evd_ask_2', 'art_ask_1')]
	])('L17c-7: a second ask that made no assessment is found at its own stage record, not at %s', (_title, recorded, edit) => {
		const rows = edit(recorded);
		expect(again(rows)).toEqual([{ ...named(rows, 'EvidenceProposed', 'evd_ask_2'), unit: 'design', why: why(2) }]);
	});
});

describe('L17c-7: a re-run of rejected work says which round and which reset its Decision is linked to', () => {
	const RERUN = 'dec_rerun';
	const linked = base('a rejected unit’s work re-run, another unit’s round open', loopArchive((w, r) => {
		w.stage('chapter', STAGE_PART.CHAPTER, 'recorded');
		w.round(FURTHER_ROUND_ID, FURTHER);
		w.stage('further_chapter', STAGE_PART.CHAPTER, 'recorded');
		rerun(r, DESIGN, RERUN, ROUND);
	}));
	const effective = ['DecisionEffective', RERUN] as const;
	const reset = ['PwuStateChanged', DESIGN, (payload: Fields) => payload.previousState === 'UNDER_ASSURANCE' && payload.newState === 'PLANNED'] as const;
	const reading = (observed: string) =>
		`an effective Decision selects RERUN_REJECTED_WORK; ${observed}; no later execution or acceptance is inferred`;
	const found = (rows: StoreRows, unit: string | null, why: string) =>
		expect(foundBy(reportOf(rows), 'rerunRejectedWork')).toEqual([{ ...named(rows, 'DecisionEffective', RERUN), unit, why }]);

	it('L17c-7: a re-run that names its round, then resets the unit, says a reset cites it', () => {
		found(linked, 'design', reading('a native reset citing this Decision is recorded'));
	});

	it.each<Case>([
		['was recorded before the Decision', moved(reset, 'before', effective)],
		['is of another unit', onEvent(reset, { aggregateId: FURTHER })],
		['did not leave assurance', onPayload(reset, { previousState: 'EXECUTING' })],
		['did not return the unit to planning', onPayload(reset, { newState: 'EXECUTING' })],
		['left the execution as it was', onPayload(reset, { executionState: 'SUCCEEDED' })],
		['left the unit assessed', onPayload(reset, { assuranceState: 'REJECTED' })],
		['does not cite the Decision', onPayload(reset, { supportingObjectIds: [ROUND] })]
	])('L17c-7: a re-run says no reset cites it when the unit’s move %s', (_title, edit) => {
		found(edit(linked), 'design', reading('no native reset citing this Decision is recorded'));
	});

	// The kernel resets no unit on such a Decision, so the reset that follows it here is a record it would not write.
	it.each<readonly [string, readonly string[]]>([
		['names no round', [DESIGN, 'plan_pwu_design']],
		['names only another unit’s round', [DESIGN, 'plan_pwu_design', FURTHER_ROUND_ID]]
	])('L17c-7: a re-run of a unit with a recorded stage says no round is linked when its Decision %s', (_title, subjectObjectIds) => {
		found(onPayload(effective, { subjectObjectIds })(linked), 'design', reading('no opening-round link is recorded'));
	});

	const stageless = base('a re-run of a unit whose round recorded no stage', loopArchive((w, r) => {
		w.stage('chapter', STAGE_PART.CHAPTER, 'recorded');
		w.round('asm_round_implementation', IMPLEMENTATION);
		rerun(r, IMPLEMENTATION, RERUN, 'asm_round_implementation');
	}));
	it('L17c-7: a re-run of a unit with no recorded stage keeps the earlier reading, by its plan', () => {
		found(stageless, 'implementation', 'a person’s re-run of the work its declared reviews rejected: ' +
			'plan plan_pwu_implementation_2, superseding plan plan_pwu_implementation');
	});
});

describe('L17c-7: a send-back is found by its own effective Decision about a unit of this Undertaking', () => {
	const SENT = 'dec_sent_back';
	const sent = base('a Decision to send a rejected unit’s work back', loopArchive((w, r) => {
		w.round(FURTHER_ROUND_ID, FURTHER);
		decide(r, SENT, REPLACE_REACHED_WORK_OPTION, [FURTHER, FURTHER_ROUND_ID]);
	}));
	const effective = ['DecisionEffective', SENT] as const;

	it('L17c-7: an effective Decision to replace the reached work is one send-back finding', () => {
		expect(foundBy(reportOf(sent), 'sendWorkBack')).toEqual([{
			...named(sent, ...effective), unit: null,
			why: 'an effective Decision selects REPLACE_REACHED_WORK; replacement effects and later acceptance are not inferred'
		}]);
	});

	it.each<Case>([
		['the event is on another kind of record', onEvent(effective, { aggregateType: 'UNDERTAKING' })],
		['the Decision is of another type', onPayload(effective, { decisionType: 'APPROVAL' })],
		['the Decision selects another option', onPayload(effective, { selectedOption: 'RERUN_WORK' })],
		['the unit it sends back is of another Undertaking', onState(FURTHER, { undertakingId: 'und_2' })]
	])('L17c-7: no send-back is found when %s', (_title, edit) => {
		expect(foundBy(reportOf(edit(sent)), 'sendWorkBack')).toEqual([]);
	});
});

/** The Decision made by the sponsor, as its object and its proposal both say. */
const bySponsor = (decisionId: string): RowsEdit => {
	const made = { authority: STANDALONE_SPONSOR_ACTOR };
	return allOf(onState(decisionId, made), onPayload(['DecisionProposed', decisionId], made));
};

describe('L17c-7: the audit names who decided an act, where that was not the Workbench’s operator', () => {
	const END_TO_END = 'pwu_end-to-end';
	/** A person’s re-run of a unit its floor refused (RD4, RD5): the Decision, and the plan that takes the refused plan’s place. */
	const revise = (r: Recorder, decisionId: string, option: string, plan: string, next: string) => {
		decide(r, decisionId, option, [String(stateOf(r.rows(), plan).workUnitId), plan]);
		r.write(plan, { status: 'SUPERSEDED' });
		r.emit('ExecutionPlanSuperseded', 'EXECUTION_PLAN', plan, { supersedingExecutionPlanId: next, status: 'SUPERSEDED' });
	};
	const decided = base('each act that rests on a person’s Decision, decided by the Workbench’s operator', loopArchive((w, r) => {
		w.stage('chapter', STAGE_PART.CHAPTER, 'recorded');
		w.round('asm_round_2', DESIGN);
		decide(r, 'dec_sent', REPLACE_REACHED_WORK_OPTION, [DESIGN, 'asm_round_2']);
		w.round('asm_round_implementation', IMPLEMENTATION);
		rerun(r, IMPLEMENTATION, 'dec_rerun', 'asm_round_implementation');
		revise(r, 'dec_review', 'RERUN_REVIEW', 'plan_pwu_implementation_2', 'plan_pwu_implementation_3');
		decide(r, 'dec_declared', DECLARED_RERUN_OPTION, [IMPLEMENTATION, 'asm_unconcluded']);
		perform(r, END_TO_END);
		revise(r, 'dec_work', 'RERUN_WORK', 'plan_pwu_end-to-end', 'plan_pwu_end-to-end_2');
		decide(r, 'dec_abandon', 'Abandon this work unit', [END_TO_END], 'ABANDON');
		const abandoned = { workLifecycleState: 'ABANDONED' };
		r.move(END_TO_END, 'PwuAbandoned', abandoned, { ...abandoned, abandonmentDecisionId: 'dec_abandon' });
	}));
	const actsOf = (rows: StoreRows) => reportOf(rows).audit.acts;
	const SENT_NOTE = 'allowed by the run plan’s rule (D82): each effective REPLACE_REACHED_WORK Decision is listed; its effects are read separately';
	const NOT_THE_RULES = '; a Decision listed with its recorded authority is that authority’s own, not the rule’s';

	it('L17c-7: an act the operator decided is listed with no authority, and its note leaves it to the run plan’s rule', () => {
		const ofDecisions = new Set(['abandonPwu', 'rerunReview', 'rerunWork', 'rerunDeclaredReviews', 'rerunRejectedWork', 'sendWorkBack']);
		const listed = actsOf(decided).filter(({ act }) => ofDecisions.has(act)).map(({ act, found, note }) =>
			[act, note, ...found.map(({ sequence: _sequence, eventType: _eventType, ...finding }) => finding)]);
		const [design, implementation, endToEnd] = [{ unit: 'design' }, { unit: 'implementation' }, { unit: 'end-to-end' }];
		expect(listed).toStrictEqual([
			['abandonPwu', undefined, { ...endToEnd, aggregateId: END_TO_END, why: 'a work unit abandoned' }],
			['rerunReview', undefined, { ...implementation, aggregateId: 'dec_review',
				why: 'a person’s re-run of the review: plan plan_pwu_implementation_3, superseding plan plan_pwu_implementation_2' }],
			['rerunWork', undefined, { ...endToEnd, aggregateId: 'dec_work',
				why: 'a person’s re-run of the work: plan plan_pwu_end-to-end_2, superseding plan plan_pwu_end-to-end' }],
			['rerunDeclaredReviews', undefined, { ...implementation, aggregateId: 'dec_declared',
				why: 'a person’s re-run of the declared reviews that did not conclude: 1 assessment re-run' }],
			['rerunRejectedWork', REJECTED_RERUN_NOTE,
				{ ...design, aggregateId: 'dec_before_asm_round_2',
					why: 'an effective Decision selects RERUN_REJECTED_WORK; a native reset citing this Decision is recorded; no later execution or acceptance is inferred' },
				{ ...implementation, aggregateId: 'dec_rerun',
					why: 'a person’s re-run of the work its declared reviews rejected: plan plan_pwu_implementation_2, superseding plan plan_pwu_implementation' }],
			['sendWorkBack', SENT_NOTE, { ...design, aggregateId: 'dec_sent',
				why: 'an effective Decision selects REPLACE_REACHED_WORK; replacement effects and later acceptance are not inferred' }]
		]);
		expect(renderMarkdown(reportOf(decided))).not.toContain('recorded authority');
	});

	it.each<readonly [title: string, act: string, decisionId: string, foundOn: string, note: string | undefined]>([
		['a re-run of a review', 'rerunReview', 'dec_review', 'dec_review', undefined],
		['a re-run of refused work', 'rerunWork', 'dec_work', 'dec_work', undefined],
		['a re-run of declared reviews', 'rerunDeclaredReviews', 'dec_declared', 'dec_declared', undefined],
		['a re-run of rejected work', 'rerunRejectedWork', 'dec_before_asm_round_2', 'dec_before_asm_round_2', REJECTED_RERUN_NOTE],
		['a re-run of rejected work whose round recorded no stage', 'rerunRejectedWork', 'dec_rerun', 'dec_rerun', REJECTED_RERUN_NOTE],
		['a send-back', 'sendWorkBack', 'dec_sent', 'dec_sent', SENT_NOTE],
		['an abandonment', 'abandonPwu', 'dec_abandon', END_TO_END, undefined]
	])('L17c-7 (red first): the sponsor’s own Decision is named as the sponsor’s, and the rest of the audit is unchanged, for %s', (
		_title, act, decisionId, foundOn, note
	) => {
		const before = actsOf(decided);
		expect(before.find((row) => row.act === act)?.found.map((finding) => finding.aggregateId)).toContain(foundOn);
		expect(actsOf(bySponsor(decisionId)(decided))).toEqual(before.map((row) => row.act !== act ? row : {
			...row,
			found: row.found.map((finding) => finding.aggregateId === foundOn ? { ...finding, authority: 'local-sponsor' } : finding),
			...(note === undefined ? {} : { note: note + NOT_THE_RULES })
		}));
	});

	it('L17c-7 (red first): the printed audit names the sponsor beside the Decision, and says after its note that the rule did not make it', () => {
		const report = reportOf(bySponsor('dec_sent')(decided));
		expect(renderMarkdown(report).split('\n').filter((line) => line.startsWith('- sendWorkBack: '))).toEqual([
			`- sendWorkBack: event ${eventAt(decided, ['DecisionEffective', 'dec_sent']).sequence} DecisionEffective on dec_sent (design): an effective Decision selects ` +
				'REPLACE_REACHED_WORK; replacement effects and later acceptance are not inferred; its Decision’s recorded authority is local-sponsor.',
			`- sendWorkBack: ${SENT_NOTE}${NOT_THE_RULES}.`
		]);
	});

	it('L17c-7: a continued run’s note is the rule’s alone where the sponsor decided only in the run before it', () => {
		const rows = bySponsor('dec_before_asm_round_2')(decided);
		const { sequence } = eventAt(rows, ['DecisionEffective', 'dec_sent']);
		const inherited = { ...rows, events: rows.events.filter((event) => event.sequence < sequence) };
		const report = continuedReportOf(rows, inherited, laneOf(laneRows(rows)));
		expect(foundBy(report, 'rerunRejectedWork').map((finding) => finding.aggregateId)).toEqual(['dec_rerun']);
		expect(report.audit.acts.find((row) => row.act === 'rerunRejectedWork')?.note).toBe(REJECTED_RERUN_NOTE);
	});
});

describe('L17c-7: a sponsor’s Stop is listed in the audit where one is recorded, and only there', () => {
	const STOP = 'dec_stop';
	const ACT = 'stopSponsorRecovery';
	const undecided = base('a rejected round with its chapter, and nothing decided', loopArchive((w) => w.stage('chapter', STAGE_PART.CHAPTER, 'recorded')));
	// As the page records it: the sponsor’s effective REJECTION on the unit and its round, which no move of any unit cites.
	const stopped = base('a rejected round the sponsor stopped', bySponsor(STOP)(loopArchive((w, r) => {
		w.stage('chapter', STAGE_PART.CHAPTER, 'recorded');
		decide(r, STOP, 'STOP_RUN', [DESIGN, ROUND], 'REJECTION');
	})));
	const effective = ['DecisionEffective', STOP] as const;
	const pressed = (rows: StoreRows): LaneRows => ({ ...laneOf(laneRows(rows)), posts: [{ seq: 1, action: ACT }] });

	it('L17c-7 (red first): a Stop is one act after the ways back, with its unit, the sponsor and that it moves nothing, and changes no other act', () => {
		const stop = {
			act: ACT, forbidden: false, auditable: true, posted: 1, verdict: 'FOUND',
			found: [{ ...named(stopped, ...effective), unit: 'design', authority: 'local-sponsor', why: 'an effective Decision selects STOP_RUN; it moves nothing' }]
		};
		const before = reportOf(undecided).audit.acts;
		expect(before.map((row) => row.act)).not.toContain(ACT);
		expect(reportOf(stopped, pressed(stopped)).audit.acts).toStrictEqual(before.flatMap((row) => row.act === 'sendWorkBack' ? [row, stop] : [row]));
	});

	it.each<readonly [string, StoreRows, RowsEdit]>([
		['the page refused it, and only its POST is known', undecided, unchanged],
		['its Decision never took effect', stopped, withoutEvent(effective)],
		['the Decision is a person’s Reject of the unit', stopped, onPayload(effective, { selectedOption: 'Reject this work unit' })],
		['the Decision is of another type', stopped, onPayload(effective, { decisionType: 'REPLAN' })]
	])('L17c-7: the audit has no act for a Stop when %s', (_title, rows, edit) => {
		const edited = edit(rows);
		expect(reportOf(edited, pressed(edited)).audit.acts.map((row) => row.act)).not.toContain(ACT);
	});

	it('L17c-7: a Stop of the run before is no act of a continued run', () => {
		expect(continuedReportOf(stopped, stopped, laneOf(laneRows(stopped))).audit.acts.map((row) => row.act)).not.toContain(ACT);
	});
});

// ── REPLACEMENTS ──

interface Replaced {
	readonly slug: string;
	readonly from: string;
	readonly to: string;
}
const DECISION = 'dec_replace';
const DESIGN_2 = 'pwu_design_2';
const designReplaced: Replaced = { slug: 'design', from: DESIGN, to: DESIGN_2 };

/**
 * A committed send-back (D72): the requirements accepted and the design rejected, then the Decision, each successor proposed, and each replaced unit superseded
 * from the state it had reached. `ids` are the first units'.
 */
function replacedArchive(pairs: readonly Replaced[] = [designReplaced], ids: Ids = {}): StoreRows {
	const r = recorder();
	proposeTree(r, ids);
	const design = ids.design ?? DESIGN;
	accept(r, ids.requirements ?? REQUIREMENTS);
	perform(r, design);
	signOff(r, design, ROUND, 'REJECTED');
	decide(r, DECISION, REPLACE_REACHED_WORK_OPTION, [design, ROUND, ...pairs.map((pair) => pair.from).filter((from) => from !== design)]);
	const root = pairs.find((pair) => pair.slug === 'root')?.to ?? 'pwu_root';
	for (const { slug, to } of pairs) proposeUnit(r, to, kindOf(slug), slug === 'root' ? undefined : root);
	supersede(r, pairs);
	return r.rows();
}
function supersede(r: Recorder, pairs: readonly Pick<Replaced, 'from' | 'to'>[]) {
	for (const { from, to } of pairs) {
		const next = { workLifecycleState: 'SUPERSEDED' };
		r.write(from, { supersedingWorkUnitId: to });
		r.move(from, 'PwuSuperseded', next, { ...next, supersedingWorkUnitId: to, supersessionDecisionId: DECISION });
	}
}
/** One unit more in the Undertaking, proposed by a person as `like` was, just after `beside`: its object and its proposal. */
const proposedToo = (id: string, like: string, beside: Which, change: Fields = {}): RowsEdit => (rows) => {
	const { eventType, aggregateType, payload } = eventAt(rows, ['PwuProposed', like]);
	const now = added({ eventType, aggregateType, aggregateId: id, payload: { ...payload, pwuId: id } }, 'after', beside)(rows);
	const { sequence: firstSequence } = eventAt(now, ['PwuProposed', id]);
	return withObject({ id, objectType: UNIT, firstSequence, state: { ...stateOf(rows, like), ...SEEDED, ...change } })(now);
};

const replacementsIn = (rows: StoreRows) => {
	const report = reportOf(rows);
	return {
		replacements: report.replacements,
		// A successor's proposal is the replacement's own; any other proposal after the first units is a person's.
		proposedByHand: foundBy(report, 'proposePwu (re-proposal)').map((finding) => finding.aggregateId),
		problems: report.problems.filter((problem) => problem.startsWith('supers'))
	};
};
const replacedBy = (decisionId: string | null) => [{ predecessorUnitId: DESIGN, successorUnitId: DESIGN_2, decisionId }];

const designReplacedArchive = base('the rejected design replaced', replacedArchive());

describe('L17c-7: a replacement is read by its units’ type, its supersession and its Decision', () => {
	const replaced = designReplacedArchive;
	const effect = ['PwuSuperseded', DESIGN] as const;
	const effective = ['DecisionEffective', DECISION] as const;
	const proposal = ['PwuProposed', DESIGN_2] as const;
	const again = (which: typeof effect | typeof effective | typeof proposal): RowsEdit => (rows) => {
		const { eventType, aggregateType, aggregateId, payload } = eventAt(rows, which);
		return added({ eventType, aggregateType, aggregateId, payload }, 'after', which)(rows);
	};
	/** Both units proposed as local extensions: no published type, in the object and in the proposal. */
	const asLocal = (id: string): RowsEdit => {
		const local = { pwuTypeId: undefined, isLocalExtension: true };
		return allOf(onState(id, local), onPayload(['PwuProposed', id], local));
	};
	const localReplaced = base('a local extension replaced', allOf(asLocal(DESIGN), asLocal(DESIGN_2))(replaced));

	it.each([['of one published type', replaced], ['of two local extensions of one kind', localReplaced]] as const)(
		'L17c-7: a replacement %s names its Decision, and its successor’s proposal is its own', (_title, rows) => {
			expect(replacementsIn(rows)).toEqual({ replacements: replacedBy(DECISION), proposedByHand: [], problems: [] });
		});

	// The kernel supersedes a unit by none of these, so each is a record it would not write.
	it.each<readonly [string, StoreRows, RowsEdit]>([
		['the successor is of another published type', replaced, onState(DESIGN_2, { pwuTypeId: 'pwutype_elsewhere' })],
		['only the first unit has a published type', localReplaced, onState(DESIGN, { pwuTypeId: 'pwutype_design' })],
		['only the successor has a published type', localReplaced, onState(DESIGN_2, { pwuTypeId: 'pwutype_design' })],
		['the first unit is no local extension', localReplaced, onState(DESIGN, { isLocalExtension: false })],
		['the successor is no local extension', localReplaced, onState(DESIGN_2, { isLocalExtension: false })],
		['two local extensions name no kind', localReplaced, allOf(onState(DESIGN, { pwuKind: undefined }), onState(DESIGN_2, { pwuKind: undefined }))],
		['two local extensions are of different kinds', localReplaced, onState(DESIGN_2, { pwuKind: 'REQUIREMENTS_SPECIFICATION' })]
	])('L17c-7: no replacement is read, and the report says so, when %s', (_title, rows, edit) => {
		expect(replacementsIn(edit(rows))).toEqual({
			replacements: undefined, proposedByHand: [DESIGN_2],
			problems: [`superseded unit ${DESIGN} has no linked successor of its type in this Undertaking`]
		});
	});

	it('L17c-7: a replacement of local extensions whose Decision selects another option is refused, and one of a published type is kept', () => {
		const otherOption = onPayload(effective, { selectedOption: 'RERUN_WORK' });
		expect(replacementsIn(otherOption(localReplaced))).toEqual({
			replacements: undefined, proposedByHand: [DESIGN_2],
			problems: [`superseded local unit ${DESIGN} has no recorded reached-work replacement Decision`]
		});
		expect(replacementsIn(otherOption(replaced))).toEqual({ replacements: replacedBy(DECISION), proposedByHand: [DESIGN_2], problems: [] });
	});

	it.each<Case>([
		['the supersession is on another kind of record', onEvent(effect, { aggregateType: 'UNDERTAKING' })],
		['the supersession is of another unit', onEvent(effect, { aggregateId: REQUIREMENTS })],
		['the recorded move is not to superseded', onPayload(effect, { workLifecycleState: 'ABANDONED' })],
		['the supersession names another successor', onPayload(effect, { supersedingWorkUnitId: REQUIREMENTS })],
		['the unit was superseded twice', again(effect)],
		['the supersession names another Decision', onPayload(effect, { supersessionDecisionId: 'dec_elsewhere' })],
		['the Decision took effect only after the supersession', moved(effective, 'after', effect)],
		['the Decision’s event is on another kind of record', onEvent(effective, { aggregateType: 'UNDERTAKING' })],
		['the Decision’s event names another Decision', onPayload(effective, { decisionId: 'dec_elsewhere' })],
		['the Decision is of another type', onPayload(effective, { decisionType: 'APPROVAL' })],
		['the Decision is about another unit', onPayload(effective, { subjectObjectIds: [REQUIREMENTS] })],
		['the Decision took effect twice', again(effective)]
	])('L17c-7: a replacement names no Decision, and its successor’s proposal is a person’s, when %s', (_title, edit) => {
		expect(replacementsIn(edit(replaced))).toEqual({ replacements: replacedBy(null), proposedByHand: [DESIGN_2], problems: [] });
	});

	it.each<readonly [string, RowsEdit, readonly string[]]>([
		['it is on another kind of record', onEvent(proposal, { aggregateType: 'UNDERTAKING' }), [DESIGN_2]],
		['it is recorded on another unit', onEvent(proposal, { aggregateId: REQUIREMENTS }), [REQUIREMENTS]],
		['it proposes another unit', onPayload(proposal, { pwuId: REQUIREMENTS }), [DESIGN_2]],
		['it was made before the Decision took effect', moved(proposal, 'before', effective), [DESIGN_2]],
		['it was made only after the supersession', moved(proposal, 'after', effect), [DESIGN_2]],
		['the successor was proposed twice', again(proposal), [DESIGN_2, DESIGN_2]]
	])('L17c-7: the proposal of a successor is listed as a person’s when %s', (_title, edit, proposedByHand) => {
		expect(replacementsIn(edit(replaced))).toEqual({ replacements: replacedBy(DECISION), proposedByHand, problems: [] });
	});

	it('L17c-7: a replacement in another Undertaking is neither listed nor a problem of this one', () => {
		const elsewhere = allOf(onState(DESIGN, { undertakingId: 'und_2' }), onState(DESIGN_2, { undertakingId: 'und_2' }));
		const rows = elsewhere(replaced);
		const report = reportOf(rows, laneOf(laneRows(rows).filter((row) => row.slug !== 'design')));
		expect(report.replacements).toBeUndefined();
		expect(report.problems.filter((problem) => problem.startsWith('supers'))).toEqual([]);
	});

	const origins = (inherited: StoreRows) =>
		continuedReportOf(replaced, inherited, laneOf(laneRows(replaced))).replacements?.map(({ successorUnitId, origin }) => [successorUnitId, origin]);
	it('L17c-7: a replacement is inherited when its supersession is the very last inherited event, and current when it is the first after them', () => {
		expect(replaced.events.at(-1), 'the archive ends at the supersession').toMatchObject({ eventType: effect[0], aggregateId: effect[1] });
		expect(origins(replaced)).toEqual([[DESIGN_2, 'inherited']]);
		expect(origins({ ...replaced, events: replaced.events.slice(0, -1) })).toEqual([[DESIGN_2, 'current']]);
	});

	const unclear = (id: string) => `supersession from ${id} has no unambiguous current unit at the end of its links`;
	// The kernel admits only a proposed successor that succeeds no other unit, so neither can be recorded by it.
	it.each<readonly [string, RowsEdit, readonly string[]]>([
		['two units name one successor', onState(REQUIREMENTS, {
			workLifecycleState: 'SUPERSEDED', supersedingWorkUnitId: DESIGN_2, pwuTypeId: 'pwutype_design'
		}), [REQUIREMENTS, DESIGN]],
		['the links run in a circle', onState(DESIGN_2, { workLifecycleState: 'SUPERSEDED', supersedingWorkUnitId: DESIGN }), [DESIGN, DESIGN_2]]
	])('L17c-7: no replacement is listed, and each unclear one is named as a problem, when %s', (_title, edit, units) => {
		expect(replacementsIn(edit(replaced))).toMatchObject({ replacements: undefined, problems: units.map(unclear) });
	});
});

describe('L17c-7: after a replacement each planned unit is its live one', () => {
	const replaced = designReplacedArchive;
	const design = specOf('design');
	const structureOf = (rows: StoreRows, lane: LaneRows = laneOf(laneRows(rows))) => {
		const report = reportOf(rows, lane);
		const cell = report.matrix.find((candidate) => candidate.stage === '2');
		return {
			units: report.units.map((unit) => unit.unitId),
			faults: cell?.value === 'broke' ? cell.basis : [],
			problems: report.problems.filter((problem) => problem.includes('re-proposal') || problem.includes('not a child'))
		};
	};
	const LIVE = ['pwu_root', REQUIREMENTS, DESIGN_2, IMPLEMENTATION, 'pwu_end-to-end'];
	/** A unit proposed here was recorded before the live design, so reading the first of a title would show it. */
	const FIRST_DESIGN = ['PwuProposed', DESIGN] as const;

	it.each<readonly [string, RowsEdit, Partial<ReturnType<typeof structureOf>>]>([
		['the successor stands for the planned unit, and the replaced unit is history', unchanged, {}],
		['a unit of the same title in another Undertaking counts for nothing', proposedToo('pwu_elsewhere', DESIGN_2, FIRST_DESIGN, { undertakingId: 'und_2' }), {}],
		['of two current units of one title, the one the lane’s unit was replaced by is read, and both are said', proposedToo('pwu_draft', DESIGN_2, FIRST_DESIGN), {
			faults: ['more than one work unit for design'], problems: [`2 current work units are titled "${design.title}" in the Undertaking: a re-proposal`]
		}],
		['a planned unit the archive does not hold is missing', withoutObject(IMPLEMENTATION), {
			units: ['pwu_root', REQUIREMENTS, DESIGN_2, null, 'pwu_end-to-end', DESIGN], faults: ['no work unit for implementation']
		}],
		['a unit under another phase is no child of the root', onState(IMPLEMENTATION, { parentWorkUnitId: REQUIREMENTS }), {
			faults: ['the implementation unit is not a child of the root'], problems: ['the implementation unit is not a child of the root']
		}],
		['with no root in the archive, only the root is at fault', withoutObject('pwu_root'), {
			units: [null, REQUIREMENTS, DESIGN_2, IMPLEMENTATION, 'pwu_end-to-end', DESIGN], faults: ['no work unit for root']
		}]
	])('L17c-7: %s', (_title, edit, expected) => {
		expect(structureOf(edit(replaced))).toEqual({ units: [...LIVE, DESIGN], faults: [], problems: [], ...expected });
	});

	it('L17c-7: of two current units of one title that no row of the lane names, the one recorded first is read, and both are said', () => {
		const rows = proposedToo('pwu_implementation_again', IMPLEMENTATION, ['PwuSuperseded', DESIGN])(replaced);
		expect(structureOf(rows, laneOf(laneRows(rows).filter((row) => row.slug !== 'implementation')))).toEqual({
			units: [...LIVE, DESIGN], faults: ['more than one work unit for implementation'],
			problems: [`2 current work units are titled "${specOf('implementation').title}" in the Undertaking: a re-proposal`]
		});
	});

	const rootReplaced = base('the root replaced, its phases kept', replacedArchive([{ slug: 'root', from: 'pwu_root', to: 'pwu_root_2' }]));
	it('L17c-7: a phase kept under a replaced root is a child of the root’s successor', () => {
		const rows = rootReplaced;
		expect(stateOf(rows, DESIGN).parentWorkUnitId, 'the phase keeps the parent it was proposed with').toBe('pwu_root');
		expect(structureOf(rows)).toEqual({
			units: ['pwu_root_2', REQUIREMENTS, DESIGN, IMPLEMENTATION, 'pwu_end-to-end', 'pwu_root'], faults: [], problems: []
		});
	});

	const slugsOf = (rows: StoreRows, units: readonly Fields[]) => reportOf(rows, laneOf(units)).units.map((unit) => [unit.slug, unit.unitId]);

	it('L17c-7: a successor the lane never named keeps the planned name, and the replaced unit is shown as a revision', () => {
		expect(slugsOf(replaced, laneRows(replaced))).toEqual([
			['root', 'pwu_root'], ['requirements', REQUIREMENTS], ['design', DESIGN_2], ['implementation', IMPLEMENTATION], ['end-to-end', 'pwu_end-to-end'],
			['revision-pwu_design', DESIGN]
		]);
	});

	// The lane's row of the requirements' successor bears the name of the planned unit the archive does not hold.
	// Both are records nothing writes: they are made to give a missing unit's planned name to another unit, which no whole record does.
	const requirementsReplaced = withoutObject(DESIGN)(base('the requirements replaced',
		replacedArchive([{ slug: 'requirements', from: REQUIREMENTS, to: 'pwu_requirements_2' }])));
	const namedDesign = rowOf(laneRows(requirementsReplaced), 'design', { unitId: 'pwu_requirements_2' });
	it.each<readonly [string, readonly Fields[], string, string]>([
		['the next free number', namedDesign, 'design-2', 'implementation'],
		['a number no later unit bears', rowOf(namedDesign, 'implementation', { slug: 'design-2' }), 'design-3', 'design-2']
	])('L17c-7: a missing unit whose name another unit bears is given %s', (_title, units, missing, implementation) => {
		expect(slugsOf(requirementsReplaced, units)).toEqual([
			['root', 'pwu_root'], ['design', 'pwu_requirements_2'], [missing, null], [implementation, IMPLEMENTATION], ['end-to-end', 'pwu_end-to-end'],
			['requirements', REQUIREMENTS]
		]);
	});

	const ids = { requirements: 'a', design: 'a-2' };
	const bothReplaced = replacedArchive([{ slug: 'requirements', from: 'a', to: 'pwu_requirements_2' }, { slug: 'design', from: 'a-2', to: DESIGN_2 }], ids);
	base('the requirements and the design replaced', bothReplaced, { lane: laneOf(laneRows(bothReplaced, ids)) });
	it('L17c-7: two revisions are never given one name, whatever their ids', () => {
		expect(slugsOf(bothReplaced, rowOf(laneRows(bothReplaced, ids), 'implementation', { slug: 'revision-a' }))).toEqual([
			['root', 'pwu_root'], ['requirements', 'pwu_requirements_2'], ['design', DESIGN_2], ['revision-a', IMPLEMENTATION], ['end-to-end', 'pwu_end-to-end'],
			['revision-a-2', 'a'], ['revision-a-2-2', 'a-2']
		]);
	});

	// Half B: the units are the agent's own, and one of them bears the very name the report counts a call of no unit under.
	const halfB = (() => {
		const r = recorder();
		recordUndertaking(r);
		const childTypes = [['unattributed', 'Unattributed'], ['notes', 'Notes']] as const;
		const type = (slug: string, state: Fields) =>
			r.keep('PWU_TYPE', `pwutype_${slug}`, { pwaId: 'pwa_1', status: 'ACTIVE', permittedChildTypeIds: [], isRoot: false, ...state }, 'PwuTypeDefined');
		for (const [slug, name] of childTypes) type(slug, { name });
		type('product', { name: 'Product', isRoot: true, permittedChildTypeIds: childTypes.map(([slug]) => `pwutype_${slug}`) });
		proposeUnit(r, 'pwu_product', kindOf('root', 'Product', 'pwutype_product'));
		for (const [slug, name] of childTypes) proposeUnit(r, `pwu_${slug}`, kindOf('design', name, `pwutype_${slug}`), 'pwu_product');
		accept(r, 'pwu_unattributed');
		perform(r, 'pwu_notes');
		signOff(r, 'pwu_notes', ROUND, 'REJECTED');
		decide(r, DECISION, REPLACE_REACHED_WORK_OPTION, ['pwu_notes', ROUND]);
		proposeUnit(r, 'pwu_notes_2', kindOf('design', 'Notes', 'pwutype_notes'), 'pwu_product');
		supersede(r, [{ from: 'pwu_notes', to: 'pwu_notes_2' }]);
		return r.rows();
	})();
	const halfBLane = laneOf([['root', 'pwu_product', null], ['unattributed', 'pwu_unattributed', ANSWERED], ['notes', 'pwu_notes', ANSWERED]].map(
		([slug, unitId, beginExecute], at) => ({ order: at + 1, slug, unitId, beginExecute })), { half: 'B', authoring: { pwaId: 'pwa_1' } });
	base('a unit titled Unattributed, beside a replaced one', halfB, { lane: halfBLane });
	it('L17c-7: a unit whose own name is the one kept for calls of no unit is shown under another, after a replacement', () => {
		expect(reportOf(halfB, halfBLane).units.map((unit) => [unit.slug, unit.unitId])).toEqual([
			['root', 'pwu_product'], ['revision-pwu_unattributed', 'pwu_unattributed'], ['notes', 'pwu_notes_2'], ['revision-pwu_notes', 'pwu_notes']
		]);
	});

	const NEXT = 'pwu_implementation_2';
	const composed = (() => {
		const r = recorder();
		proposeTree(r);
		const [parser, printer] = [kindOf('design', 'Parser', 'pwutype_parser'), kindOf('design', 'Printer', 'pwutype_printer')];
		proposeUnit(r, 'pwu_parser', parser, IMPLEMENTATION);
		proposeUnit(r, 'pwu_printer', printer, IMPLEMENTATION);
		accept(r, 'pwu_parser');
		accept(r, 'pwu_printer');
		perform(r, IMPLEMENTATION, 'press');
		signOff(r, IMPLEMENTATION, ROUND, 'REJECTED');
		decide(r, DECISION, REPLACE_REACHED_WORK_OPTION, [IMPLEMENTATION, ROUND, 'pwu_printer']);
		proposeUnit(r, NEXT, kindOf('implementation'), 'pwu_root');
		proposeUnit(r, 'pwu_printer_2', { ...printer, title: 'Printer, second revision' }, NEXT);
		supersede(r, [{ from: IMPLEMENTATION, to: NEXT }, { from: 'pwu_printer', to: 'pwu_printer_2' }]);
		accept(r, 'pwu_printer_2');
		perform(r, NEXT, 'press');
		return r.rows();
	})();
	const composedLane = laneOf([...laneRows(composed), { order: 6, slug: 'implementation-2', unitId: NEXT, beginExecute: ANSWERED }]);
	base('a composite and one of its two children replaced', composed, { lane: composedLane });
	it('L17c-7: the live composite has its kept and its replaced child’s successor, and the replaced composite the children it was given', () => {
		const report = reportOf(composed, composedLane);
		const composite = (slug: string) => report.matrix.find((cell) => cell.stage === '3' && cell.row === slug)?.basis;
		const parentOf = (children: string) =>
			[`a composite of the tree, the parent of ${children}: its work is theirs, and its press completed its step with no model run (REG-D-112)`];
		expect(composite('implementation-2')).toEqual(parentOf('Parser, Printer, second revision'));
		expect(composite('implementation')).toEqual(parentOf('Parser, Printer'));
	});
});

// ── THE LANE'S OWN ORDER ──

describe('L17c-7: captured runs are charged to the unit whose archive gained them', () => {
	const archive = (name: string, ...captures: string[]) => ({ name, workspaceTree: null, captures });
	const order = { pressed: ['requirements', 'design'] };
	const archives = [archive('02-requirements', 'r1'), archive('03-design', 'r1', 'd1')];
	const rejected = base('the design rejected, and no stage run', loopArchive());
	const replaced = designReplacedArchive;
	const runsOf = (report: RunReport, unitId: string) => report.units.find((unit) => unit.unitId === unitId)?.runs;
	const unrecorded = (report: RunReport, unitId: string) => runsOf(report, unitId)?.unrecorded;

	it('L17c-7: a unit whose row the lane lost is still measured from the archive pressed before it', () => {
		const units = laneRows(rejected).filter((row) => row.slug !== 'design');
		expect(unrecorded(reportOf(rejected, laneOf(units, { order }, archives)), DESIGN)).toBe(1);
	});

	it('L17c-7: a replaced unit shown under another name is measured by the name the lane pressed it under', () => {
		const report = reportOf(replaced, laneOf(laneRows(replaced), { order }, archives));
		expect(report.units.find((unit) => unit.unitId === DESIGN)?.slug).toBe('revision-pwu_design');
		expect(unrecorded(report, DESIGN)).toBe(1);
	});

	// red first (REG-F-755): each read design's archive over nothing, so the run of requirements, r1, was counted as design's.
	it.each<readonly [string, readonly Fields[], Fields]>([
		['the lane gives the unit pressed before it no archive of its own', rowOf(laneRows(replaced), 'requirements', { order: null }), order],
		['the unit pressed before it is no unit of the report', laneRows(replaced), { pressed: ['lost', 'design'] }],
		['the press order leaves it out', laneRows(replaced), { pressed: ['requirements'] }]
	])('L17c-7 (red first): a unit’s gain is unknown, with why, where %s', (_title, units, pressOrder) => {
		expect(runsOf(reportOf(replaced, laneOf(units, { order: pressOrder }, archives)), DESIGN)).toMatchObject({
			unrecorded: null, captured: null,
			unknownBecause: 'the lane’s press order does not identify the unit pressed before this one, so nothing can be subtracted'
		});
	});

	it('L17c-7 CONTROL: the unit pressed first gained all its archive holds, by a press order and by a record that has none', () => {
		const first = [archive('01-root', 'x1', 'x2')];
		const gained = (run: Fields) => runsOf(reportOf(replaced, laneOf(laneRows(replaced), run, first)), 'pwu_root');
		expect([gained({ order: { pressed: ['root', 'design'] } }), gained({})].map((runs) => [runs?.unrecorded, runs?.unknownBecause])).toEqual([[2, null], [2, null]]);
	});

	// red first (REG-F-755, the record that holds no press order): the unit with no archive was passed over, and its own run, d1, was counted as implementation's.
	it('L17c-7 (red first): with no press order, a unit’s gain is over the unit numbered before it, and is unknown where that one has no archive of its own', () => {
		const held = [archive('02-requirements', 'r1'), archive('03-design', 'r1', 'd1'), archive('04-implementation', 'r1', 'd1', 'i1')];
		const gained = (units: readonly Fields[]) => runsOf(reportOf(replaced, laneOf(units, {}, held)), IMPLEMENTATION);
		expect(gained(laneRows(replaced))).toMatchObject({ unrecorded: 1, unknownBecause: null });
		expect(gained(rowOf(laneRows(replaced), 'design', { order: null }))).toMatchObject({
			unrecorded: null, unknownBecause: 'the lane records no unique archive identity for the design unit, so nothing can be subtracted'
		});
	});

	it('L17c-7: a continued run leaves out the captures of its inherited archive, and of no other', () => {
		const boundary = '00-inherited';
		const held = [archive('02-requirements', 'old', 'r1'), archive('03-design', 'old', 'r1', 'd1'), archive(boundary, 'old')];
		const report = continuedReportOf(rejected, rejected, laneOf(laneRows(rejected), { order }, held), boundary);
		expect([REQUIREMENTS, DESIGN].map((id) => unrecorded(report, id))).toEqual([1, 1]);
	});
});

describe('L17c-7: reads of different limits are placed by the press order only where the lane’s record is whole', () => {
	// Only the lane's own record of its presses is read here, so the archive is the tree as it was proposed, and no row names a unit of it.
	const rows = (() => {
		const r = recorder();
		proposeTree(r);
		return r.rows();
	})();
	const read = (limit: number, allowed = true) => ({ prior: 0, recorded: 0, reserve: 4, ahead: 0, counted: 'none', total: 4, limit, allowed });
	const row = (slug: string, change: Fields): Fields => ({ order: 1, slug, unitId: null, beginExecute: ANSWERED, ...change });
	/** The limit the report states: the last read's, in the press order where it can be told, else in the order of the lane's rows. */
	const stated = (units: readonly Fields[], pressed: readonly string[], reason = 'withheld') =>
		reportOf(rows, laneOf(units, { order: { pressed }, end: { reason } })).reviewerCalls.limit.limit;

	// The root is pressed last and listed first, so the press order ends at limit 101 and the rows' at 105.
	const whole = [
		row('root', { limitCheck: read(101) }), row('requirements', { limitCheck: read(102) }), row('design', { limitCheck: read(103) }),
		row('implementation', { limitCheck: read(104) }), row('end-to-end', { limitCheck: read(105) })
	];
	const pressed = ['requirements', 'design', 'implementation', 'end-to-end', 'root'];

	base('the tree as it was proposed, the lane’s reads of five limits beside it', rows, {
		lane: laneOf(whole, { order: { pressed } }),
		problems: ['lane/run.json\'s reads of the limit used 5 limits (102, 103, 104, 105, 101): the report states the last read\'s']
	});

	it('L17c-7: the limit stated is that of the last read in press order when every press is recorded once, with its row', () => {
		expect(stated(whole, pressed)).toBe(101);
	});

	it.each<readonly [string, readonly Fields[], readonly string[], number]>([
		['two rows bear one name', [...whole, row('design', { limitCheck: read(106) })], pressed, 106],
		['a row bears no name', [...whole, row('', { beginExecute: null })], pressed, 105],
		['a pressed unit’s row records no Begin and Execute', rowOf(whole, 'requirements', { beginExecute: null }), pressed, 105],
		['a unit begun is not among the presses', rowOf(whole, 'implementation', { limitCheck: null }), pressed.filter((slug) => slug !== 'implementation'), 105],
		['a refused read is followed by another read of its unit',
			rowOf(whole, 'requirements', { limitCheck: read(102, false), recovery: [{ act: 'rerunWork', limitCheck: read(102) }] }), pressed, 105],
		['a unit was pressed after a refused read',
			[row('requirements', { limitCheck: read(102, false) }), row('design', { limitCheck: read(103) }), row('implementation', {})],
			['design', 'requirements', 'implementation'], 103]
	])('L17c-7: the limit stated is that of the last read in the order of the rows when %s', (_title, units, order, limit) => {
		expect(stated(units, order)).toBe(limit);
	});

	// Design's Begin and Execute was refused by the limit after two presses, so it is in no press; the rows' order would end at limit 204.
	const refused = [
		row('requirements', { limitCheck: read(202) }), row('design', { beginExecute: null, limitCheck: read(203, false) }),
		row('implementation', { limitCheck: read(204) })
	];
	it.each<readonly [string, readonly Fields[], string, number]>([
		['the run ended at that refusal', refused, 'paid-limit', 203],
		['the run ended for another reason', refused, 'withheld', 204],
		['that read let the unit through', rowOf(refused, 'design', { limitCheck: read(203) }), 'paid-limit', 204],
		['a second read of the unit is recorded', rowOf(refused, 'design', { recovery: [{ act: 'rerunWork', limitCheck: read(207) }] }), 'paid-limit', 204],
		['the refused read was of its sign-off', rowOf(refused, 'design', { limitCheck: null, signOff: { limitCheck: read(203, false) } }), 'paid-limit', 204],
		['the last press before it was refused too', rowOf(refused, 'requirements', { limitCheck: read(202, false) }), 'paid-limit', 204]
	])('L17c-7: a unit read and never pressed gives the last limit only where the run ended at its refusal: %s', (_title, units, reason, limit) => {
		expect(stated(units, ['implementation', 'requirements'], reason)).toBe(limit);
	});
});

describe('L17c-7: each archive the cases above change is one the kernel could have written, and the report accepts it', () => {
	const SAID = [...Object.keys(SEEDED), 'title', 'pwuTypeId', 'isLocalExtension', 'pwuKind', 'parentWorkUnitId', 'supersedingWorkUnitId'];
	const pick = (from: (key: string) => unknown) => Object.fromEntries(SAID.map((key) => [key, from(key)]));
	/** Each unit as its own events say it, from its proposal to its last move. */
	const said = (rows: StoreRows) => {
		const units: Record<string, Fields> = {};
		for (const { eventType, aggregateType, aggregateId, payload } of rows.events) {
			if (aggregateType !== UNIT) continue;
			const now = units[aggregateId] ?? {};
			if (eventType !== 'PwuProposed') expect(now.workLifecycleState, `${aggregateId} moves only after its proposal`).toBeDefined();
			if (eventType === 'PwuStateChanged') expect(payload.previousState, `the state ${aggregateId} leaves`).toBe(now.workLifecycleState);
			units[aggregateId] = pick((key) => (key === 'workLifecycleState' ? payload.newState : undefined) ?? payload[key] ?? now[key]);
		}
		return units;
	};

	it.each(bases)('L17c-7: its units’ stored states are what their events say, and the report states only the problems expected: %s', (
		_title, rows, lane, problems
	) => {
		const units = rows.objects.filter((row) => row.objectType === UNIT);
		expect(Object.fromEntries(units.map(({ id, state }) => [id, pick((key) => state[key])]))).toEqual(said(rows));
		expect(units.map(({ state }) => state.parentWorkUnitId === undefined), 'a root has no parent, and every other unit has one')
			.toEqual(units.map(({ state }) => state.pwuKind === specOf('root').type.pwuKind));
		expect(reportOf(rows, lane).problems).toEqual(problems);
	});
});
