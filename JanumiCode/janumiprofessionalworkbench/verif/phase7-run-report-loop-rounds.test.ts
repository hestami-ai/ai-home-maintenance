// JAN-EXEC Phase 7, package L17c-7: the run report's reading of a rejected round (D81), one recorded fact changed at a time. A small archive holds one
// rejected sign-off of the design unit: its stage's parts, the Historian's answer, the Decision that sent the work back and the sign-off after it. Each
// row changes one fact of that archive and says what the report then reads. A record of another unit, round, Decision or Undertaking is never shown.
//
// The archives a row starts from are ones the kernel could have written: every unit is proposed under its parent, every move of it is an event the kernel
// allows from where the unit stood, and its stored state is what its last event says. The first describe holds them to that. They leave out records
// no row reads (the intent, the types, the policies, the plans) and the demonstration sign-off, which the rows that read it add, and contradict none of them.
//
// Many rows then change one recorded fact by hand. The kernel writes an event and the state it says in one step and never changes an event, so most of those
// archives are impossible on purpose: such a row says that the report does not trust the record it reads. Each table of them says so.
import { HISTORIAN_VALIDATOR_ID } from '@janumipwb/rph-application';
import { PwuMarkedReadyPayloadSchema, PwuProposedPayloadSchema, PwuReshapingStartedPayloadSchema, PwuShapingStartedPayloadSchema,
	PwuStateChangedPayloadSchema, PwuSupersededPayloadSchema } from '@janumipwb/rph-contracts';
import { canAdvanceWorkLifecycle, canTransition, PWU_LIFECYCLE_COMMAND_SPECS } from '@janumipwb/rph-domain';
import { describe, expect, it } from 'vitest';
import { HISTORIAN_POLICY_ID } from '../apps/rph-demo/src/lib/server/assurance/assurance-stage-roles.js';
import { STAGE_PART } from '../apps/rph-demo/src/lib/server/assurance/assurance-stage-rows.js';
import { buildRunReport, DECLARED_REVIEW_VALIDATORS, DEMO_POLICY_ID, PHASE7_UNITS, renderMarkdown, type LaneRows, type RetainedSessionOwner,
	type RunReport, type StoredEvent, type StoredObject, type StoreRows } from '../scripts/phase7/run-report-core.js';
import { allOf, eventAt, moved, onArtifact, onEvent, onObject, onPayload, onState, stateOf, withoutEvent, withoutObject,
	type RowsEdit, type Which } from './phase7-archive-edits.js';

type Fields = Readonly<Record<string, unknown>>;
type LoopRound = NonNullable<RunReport['loopRounds']>[number];
type Recorded = Pick<StoredEvent, 'eventType' | 'aggregateType' | 'aggregateId' | 'payload'>;
type Kept = Omit<StoredObject, 'firstSequence'>;
/** What one act recorded: its events in order, and the objects it made. Where a unit stands is read from its events. */
interface Step {
	readonly events: readonly Recorded[];
	readonly objects?: readonly Kept[];
}

const UNDERTAKING = 'und_1';
const ELSEWHERE = 'und_2';
const ROOT = 'pwu_root';
const REQUIREMENTS = 'pwu_requirements';
const DESIGN = 'pwu_design';
const FOREIGN = 'pwu_foreign';
const ROOT_NEXT = 'pwu_root_next';
const REQUIREMENTS_NEXT = 'pwu_requirements_next';
const DESIGN_NEXT = 'pwu_design_next';
const ROUND = 'asm_round';
const OTHER = 'asm_round_other';
const LATER = 'asm_later_round';
const HISTORY = 'asm_history';
const BLOCKING = 'obs_blocking';
const RECURRENCE = 'obs_recurrence';
const DECISION = 'dec_way_back';
const ACCEPTED = 'asm_accepted';
const ACCEPTED_OTHER = 'asm_accepted_other';
const POLICY = 'pol_first';
const OTHER_POLICY = 'pol_second';

const UA = 'UNDER_ASSURANCE';
const UNIT = 'PROFESSIONAL_WORK_UNIT';
const COMPLETED = 'AssuranceAssessmentCompleted';
const CHANGED = 'PwuStateChanged';

const present = (fields: Fields): Fields => Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
/** Where a unit stands after its own events, as the kernel writes it beside each (`packages/rph-application/src/handlers/pwu.ts`). */
const standing = (events: readonly Recorded[], unitId: string): Fields =>
	events.filter((event) => event.aggregateType === UNIT && event.aggregateId === unitId).reduce<Fields>((now, { payload }) => {
		const { newState, workLifecycleState = newState, executionState, assuranceState, shapeIntegrityState, supersedingWorkUnitId } = payload;
		return { ...now, ...present({ workLifecycleState, executionState, assuranceState, shapeIntegrityState, supersedingWorkUnitId }) };
	}, {});
/**
 * The archive with these events, numbered in the order given, and these objects beside its own. An object is first seen at its first event. A unit whose
 * own events now end elsewhere stands there; a state a row changed by hand stays as the row left it.
 */
function holding(rows: StoreRows, given: readonly Recorded[], added: readonly Kept[] = []): StoreRows {
	const events = given.map((event, index): StoredEvent => ({ commandId: null, ...event, sequence: index + 1, eventId: 'evt_' + (index + 1) }));
	const objects = [...rows.objects, ...added].map((object): StoredObject => {
		const first = events.find((event) => event.aggregateId === object.id);
		if (first === undefined) throw new Error('No event of the archive records ' + object.id);
		const before = standing(rows.events, object.id);
		const after = Object.entries(standing(events, object.id)).filter(([field, value]) => value !== before[field]);
		return { ...object, state: { ...object.state, ...Object.fromEntries(after) }, firstSequence: first.sequence };
	});
	return { events, content: [], objects };
}
const eventsOf = (steps: readonly Step[]) => steps.flatMap((step) => step.events);
const objectsOf = (steps: readonly Step[]) => steps.flatMap((step) => step.objects ?? []);
const archive = (...steps: readonly Step[]): StoreRows => holding({ events: [], objects: [], content: [] }, eventsOf(steps), objectsOf(steps));

/** More acts, recorded just before an event the archive already holds, or after its last. */
const recording = (before: Which | 'at the end', ...steps: readonly Step[]): RowsEdit => (rows) => {
	const at = before === 'at the end' ? rows.events.length : rows.events.indexOf(eventAt(rows, before));
	return holding(rows, [...rows.events.slice(0, at), ...eventsOf(steps), ...rows.events.slice(at)], objectsOf(steps));
};
/** The same archive as it was just before one of its events. */
const endedBefore = (which: Which): RowsEdit => (rows) => {
	const events = rows.events.slice(0, rows.events.indexOf(eventAt(rows, which)));
	return holding({ ...rows, objects: rows.objects.filter((object) => events.some((event) => event.aggregateId === object.id)) }, events);
};

const titleOf = (slug: string): string => {
	const spec = PHASE7_UNITS.find((unit) => unit.slug === slug);
	if (spec === undefined) throw new Error('No phase is called ' + slug);
	return spec.title;
};
const typed = (slug: string, more: Fields = {}): Fields => ({ pwuTypeId: 'type_' + slug, ...more });
/** A unit proposed: its shape, and the four axes every unit is born with. */
const unit = (id: string, title: string, shape: Fields = {}): Step => {
	const { parentWorkUnitId, pwuTypeId = 'type_' + id } = shape;
	const born = present({ title, pwuTypeId, parentWorkUnitId, isLocalExtension: false, pwuKind: 'WORK', intentId: 'int_1',
		workLifecycleState: 'PROPOSED', executionState: 'NOT_PLANNED', assuranceState: 'UNASSESSED', shapeIntegrityState: 'UNKNOWN' });
	return { events: [{ eventType: 'PwuProposed', aggregateType: UNIT, aggregateId: id, payload: { pwuId: id, ...born } }],
		objects: [{ id, objectType: UNIT, state: { undertakingId: UNDERTAKING, dependencyIds: [], assurancePolicyIds: [], ...born, ...shape } }] };
};
const undertaking = (id: string): Step => ({
	events: [{ eventType: 'UndertakingCreated', aggregateType: 'UNDERTAKING', aggregateId: id, payload: { undertakingId: id, pwaId: 'pwa_1', pwaVersion: '1.0.0' } }],
	objects: [{ id, objectType: 'UNDERTAKING', state: { name: 'Synthetic', status: 'ACTIVE' } }]
});

/** One assessment, requested, observed where it is, and completed. */
function assessed(id: string, disposition: string, more: { readonly unitId?: string; readonly policyId?: string; readonly actions?: readonly Fields[];
	readonly observation?: { readonly id: string; readonly findingCode: string; readonly evidenceIds: readonly string[] };
	readonly unfinished?: true } = {}): Step {
	const { unitId = DESIGN, policyId = POLICY, actions = [], observation, unfinished } = more;
	const subject = { assessmentId: id, assurancePolicyId: policyId, subjectObjectIds: [unitId] };
	const on = (eventType: string, payload: Fields): Recorded => ({ eventType, aggregateType: 'ASSURANCE_ASSESSMENT', aggregateId: id, payload });
	const { id: observationId, ...finding } = observation ?? {};
	const found = observationId === undefined ? [] : [{ observationId, state: { assessmentId: id, policyId, subjectObjectIds: [unitId], ...finding } }];
	return {
		events: [
			on('AssuranceAssessmentRequested', subject),
			...found.map((made) => ({ eventType: 'AssuranceObservationRecorded', aggregateType: 'ASSURANCE_OBSERVATION', aggregateId: made.observationId,
				payload: { observationId: made.observationId, ...made.state } })),
			...(unfinished ? [] : [on('AssuranceAssessmentCompleted', { ...subject, disposition, recommendedControlActions: actions, validatorVersion: '1',
				validatorId: policyId === HISTORIAN_POLICY_ID ? HISTORIAN_VALIDATOR_ID : DECLARED_REVIEW_VALIDATORS[0] })])
		],
		objects: [{ id, objectType: 'ASSURANCE_ASSESSMENT', state: { assurancePolicyId: policyId, subjectObjectIds: [unitId], assessmentState: disposition } },
			...found.map((made) => ({ id: made.observationId, objectType: 'ASSURANCE_OBSERVATION', state: made.state }))]
	};
}
const history = (id: string, unitId: string = DESIGN): Step => assessed(id, 'REJECTED', { policyId: HISTORIAN_POLICY_ID, unitId });

/** One move of a unit's axes by the controller. */
const hop = (unitId: string, previousState: string, newState: string, assuranceState: string, supportingObjectIds: readonly string[] = [],
	executionState = 'SUCCEEDED', shapeIntegrityState = 'PRESERVED'): Step => ({ events: [{ eventType: CHANGED, aggregateType: UNIT, aggregateId: unitId,
		payload: { previousState, newState, executionState, assuranceState, shapeIntegrityState, reasonCode: 'CONTROLLER', supportingObjectIds } }] });
const lifecycle = (eventType: string, unitId: string, payload: Fields): Step => ({ events: [{ eventType, aggregateType: UNIT, aggregateId: unitId, payload }] });
/** The unit's planned work, started and done: Begin & Execute's own moves (`begin-execute-steps.ts`), then the step's success. */
const performed = (unitId: string): readonly Step[] => [
	hop(unitId, 'PLANNED', 'EXECUTING', 'UNASSESSED', [], 'QUEUED'),
	hop(unitId, 'EXECUTING', 'EXECUTING', 'UNASSESSED', [], 'RUNNING'),
	hop(unitId, 'EXECUTING', 'EXECUTING', 'UNASSESSED')
];
const begun = (unitId: string): readonly Step[] => [
	lifecycle('PwuShapingStarted', unitId, { workLifecycleState: 'SHAPING' }),
	lifecycle('PwuMarkedReady', unitId, { workLifecycleState: 'READY', shapeIntegrityState: 'UNKNOWN' }),
	hop(unitId, 'READY', 'PLANNED', 'UNASSESSED', [], 'PLANNED'),
	...performed(unitId)
];
/** Record Assurance's moves, once the reviews are in: to the verdict they give, citing them. */
const concluded = (unitId: string, assuranceState: 'SATISFIED' | 'REJECTED', cited: readonly string[]): readonly Step[] => [
	hop(unitId, 'EXECUTING', 'EVIDENCE_PENDING', 'EVIDENCE_REQUIRED'),
	hop(unitId, 'EVIDENCE_PENDING', UA, 'READY_FOR_ASSESSMENT'),
	hop(unitId, UA, UA, 'ASSESSING'),
	hop(unitId, UA, UA, assuranceState, cited)
];
/** A unit's whole work, accepted at its sign-off by one review. */
const done = (unitId: string, assessmentId: string): readonly Step[] => [...begun(unitId), assessed(assessmentId, 'SATISFIED', { unitId }),
	...concluded(unitId, 'SATISFIED', [assessmentId]), hop(unitId, UA, 'SATISFIED', 'SATISFIED')];

/** One part of the stage as the page records it: an artifact, then the SOURCE evidence naming the part, its round and its unit. */
function part(name: string, kind: string, status = 'recorded', more: { readonly named?: string; readonly assessment?: string; readonly round?: string;
	readonly unitId?: string; readonly limitations?: readonly string[]; readonly artifactId?: string } = {}): Step {
	const { round = ROUND, unitId = DESIGN, limitations = [], named, assessment, artifactId = 'art_' + name } = more;
	const evidenceId = 'evd_' + name;
	const ref = { storageKey: 'key_' + artifactId, contentHash: 'sha256:' + artifactId };
	const artifact = { artifactId, artifactType: kind, status, ...ref };
	const stage = { part: kind, round, undertakingId: UNDERTAKING, unitId, status,
		...(named === undefined ? {} : { named }), ...(assessment === undefined ? {} : { assessment }) };
	const evidence = { evidenceId, evidenceType: 'SOURCE', contentReference: { stage, artifactId, ...ref }, limitations };
	const own = more.artifactId === undefined;
	return {
		events: [...(own ? [{ eventType: 'ArtifactRecorded', aggregateType: 'ARTIFACT', aggregateId: artifactId, payload: artifact }] : []),
			{ eventType: 'EvidenceProposed', aggregateType: 'EVIDENCE', aggregateId: evidenceId, payload: evidence }],
		objects: [...(own ? [{ id: artifactId, objectType: 'ARTIFACT', state: artifact }] : []), { id: evidenceId, objectType: 'EVIDENCE', state: evidence }]
	};
}

const decided = (id: string, selectedOption: string, subjectObjectIds: readonly string[]): Step => {
	const reason = { decisionId: id, decisionType: 'REPLAN', selectedOption, subjectObjectIds };
	return { events: [{ eventType: 'DecisionEffective', aggregateType: 'DECISION', aggregateId: id, payload: reason }],
		objects: [{ id, objectType: 'DECISION', state: { ...reason, status: 'EFFECTIVE' } }] };
};
const superseded = (from: string, to: string, decisionId = DECISION): Step =>
	lifecycle('PwuSuperseded', from, { workLifecycleState: 'SUPERSEDED', supersedingWorkUnitId: to, supersessionDecisionId: decisionId });
/** The design's one way back to planning, citing the Decision and the verdicts it answers. */
const reset = (decisionId: string, ...verdicts: readonly string[]): Step => hop(DESIGN, UA, 'PLANNED', 'UNASSESSED', [decisionId, ...verdicts], 'PLANNED');

/** Two reviews reject the design at its sign-off, one of them with a finding of its own. */
const rejection: readonly Step[] = [
	assessed(ROUND, 'REJECTED'),
	assessed(OTHER, 'REJECTED', { policyId: OTHER_POLICY, observation: { id: BLOCKING, findingCode: 'WORK_NOT_DONE', evidenceIds: [] } }),
	...concluded(DESIGN, 'REJECTED', [ROUND, OTHER, BLOCKING])
];
/** The four parts of the rejected round's stage. The Historian names one record the archive never held: the kernel takes the IDs a finding cites as given. */
const stage: readonly Step[] = [
	part('chapter', STAGE_PART.CHAPTER),
	part('diagnosis', STAGE_PART.DIAGNOSIS, 'recorded', { named: REQUIREMENTS }),
	assessed(HISTORY, 'REJECTED', { policyId: HISTORIAN_POLICY_ID, actions: [{ action: 'RESHAPE_PWU', reason: 'the same failure' }],
		observation: { id: RECURRENCE, findingCode: 'KNOWN_FAILURE_RECURRENCE', evidenceIds: ['art_chapter', 'art_never_recorded', 'art_diagnosis'] } }),
	part('history', STAGE_PART.HISTORIAN, 'recorded', { assessment: HISTORY }),
	part('step_back', STAGE_PART.STEP_BACK)
];
const signedOff = (unitId: string): readonly Step[] => [
	assessed(ACCEPTED, 'SATISFIED', { unitId }),
	assessed(ACCEPTED_OTHER, 'SATISFIED', { unitId, policyId: OTHER_POLICY }),
	...concluded(unitId, 'SATISFIED', [ACCEPTED, ACCEPTED_OTHER]),
	hop(unitId, UA, 'SATISFIED', 'SATISFIED')
];
/** An earlier round of the design, whole: rejected at its sign-off, its stage as given, then sent back and its work done again. */
const earlierRound = (opening: string, ...recorded: readonly Step[]): readonly Step[] => [
	assessed(opening, 'REJECTED'), assessed(opening + '_other', 'SATISFIED', { policyId: OTHER_POLICY }), ...concluded(DESIGN, 'REJECTED', [opening]), ...recorded,
	decided('dec_' + opening, 'RERUN_REJECTED_WORK', [DESIGN, opening]), reset('dec_' + opening, opening), ...performed(DESIGN)
];

const requirementsShape = { assurancePolicyIds: [POLICY] };
const designShape = { assurancePolicyIds: [POLICY, OTHER_POLICY] };
/** The root and its two children, the requirements accepted and the design they feed performed, up to the design's sign-off. */
const toTheSignOff: readonly Step[] = [undertaking(UNDERTAKING), unit(ROOT, titleOf('root'), typed('root')),
	unit(REQUIREMENTS, titleOf('requirements'), typed('requirements', { ...requirementsShape, parentWorkUnitId: ROOT })),
	unit(DESIGN, titleOf('design'), typed('design', { ...designShape, parentWorkUnitId: ROOT, dependencyIds: [REQUIREMENTS] })),
	...done(REQUIREMENTS, 'asm_requirements'), ...begun(DESIGN)];
/** The whole round, its work run again by the Decision and then accepted. */
const RERUN = archive(undertaking(ELSEWHERE), unit(FOREIGN, 'A unit of another Undertaking', { undertakingId: ELSEWHERE }), ...toTheSignOff, ...rejection, ...stage,
	decided(DECISION, 'RERUN_REJECTED_WORK', [DESIGN, ROUND, OTHER]), reset(DECISION, ROUND, OTHER), ...performed(DESIGN), ...signedOff(DESIGN));

/** The same round, its Decision replacing the design, the requirements it depends on and the root above them, and the new units' work accepted. */
const REPLACED = archive(...toTheSignOff, ...rejection, ...stage,
	decided(DECISION, 'REPLACE_REACHED_WORK', [DESIGN, ROUND, OTHER, ROOT, REQUIREMENTS]),
	unit(ROOT_NEXT, titleOf('root'), typed('root')),
	unit(REQUIREMENTS_NEXT, titleOf('requirements'), typed('requirements', { ...requirementsShape, parentWorkUnitId: ROOT_NEXT })),
	unit(DESIGN_NEXT, titleOf('design'), typed('design', { ...designShape, parentWorkUnitId: ROOT_NEXT, dependencyIds: [REQUIREMENTS_NEXT] })),
	superseded(ROOT, ROOT_NEXT), superseded(REQUIREMENTS, REQUIREMENTS_NEXT), superseded(DESIGN, DESIGN_NEXT),
	...done(REQUIREMENTS_NEXT, 'asm_requirements_next'), ...begun(DESIGN_NEXT), ...signedOff(DESIGN_NEXT));

/** The design rejected at its sign-off, and nothing recorded after it: the lane's own file is all that says how its stage stopped. */
const STOPPED = archive(...toTheSignOff, assessed(ROUND, 'REJECTED'), assessed(OTHER, 'REJECTED', { policyId: OTHER_POLICY }),
	...concluded(DESIGN, 'REJECTED', [ROUND, OTHER]));

const laneOf = (units: readonly Fields[], more: Partial<LaneRows> = {}): LaneRows => ({
	run: { mode: 'paid', units, end: { reason: 'withheld' } }, boot: { overlay: { JPWB_DEMO_DB: 'E:/runs/p7/demo.sqlite' } },
	posts: [], actions: [], archives: [], archiveRead: '06-final', problems: [], ...more
});
const designLane: Fields = { order: 3, slug: 'design', unitId: DESIGN };
const reported = (rows: StoreRows, lane: LaneRows = laneOf([designLane])): RunReport => buildRunReport(rows, lane, { accountNames: ['jdoe'] }).report;
const roundIn = (rows: StoreRows, opening = ROUND): LoopRound => {
	const found = (reported(rows).loopRounds ?? []).filter((round) => round.openingAssessmentId === opening);
	const [round] = found;
	if (round === undefined || found.length !== 1) throw new Error(`The report has ${found.length} rounds opened by ${opening}, not one`);
	return round;
};

// The events a row changes, each by what it says.
const OPENED: Which = [COMPLETED, ROUND];
const REJECTED: Which = [CHANGED, DESIGN, (payload) => payload.assuranceState === 'REJECTED'];
const OBSERVED: Which = ['AssuranceObservationRecorded', RECURRENCE];
const DECIDED: Which = ['DecisionEffective', DECISION];
const RESET: Which = [CHANGED, DESIGN, (payload) => payload.previousState === UA && payload.newState === 'PLANNED'];
const ACCEPTANCE: Which = ['AssuranceAssessmentRequested', ACCEPTED];
const ASSURED: Which = [CHANGED, DESIGN, (payload) => payload.newState === UA && payload.assuranceState === 'SATISFIED'];
const SIGNED: Which = [CHANGED, DESIGN, (payload) => payload.newState === 'SATISFIED'];
const REQUIREMENTS_OUT: Which = ['PwuSuperseded', REQUIREMENTS];
const DESIGN_OUT: Which = ['PwuSuperseded', DESIGN];

/** A later round over the unit: its opening verdict, and the chapter that names it. */
const laterRound = (opening = LATER, unitId = DESIGN): readonly Step[] =>
	[assessed(opening, 'REJECTED', { unitId }), part('chapter_' + opening, STAGE_PART.CHAPTER, 'recorded', { round: opening, unitId })];

/** Change what a part's records say, the same in its artifact and its evidence, in their events and in their objects. */
const onPart = (name: string, change: { readonly stage?: Fields; readonly ref?: Fields; readonly limitations?: readonly string[] }): RowsEdit => (rows) => {
	const { stage = {}, ref = {}, limitations } = change;
	const reference = stateOf(rows, 'evd_' + name).contentReference as Fields & { readonly stage: Fields };
	const evidence = { contentReference: { ...reference, ...ref, stage: { ...reference.stage, ...stage } }, ...(limitations === undefined ? {} : { limitations }) };
	return allOf(onPayload(['EvidenceProposed', 'evd_' + name], evidence), onState('evd_' + name, evidence),
		onArtifact('art_' + name, { ...ref, ...(stage.part === undefined ? {} : { artifactType: stage.part }),
			...(stage.status === undefined ? {} : { status: stage.status }) }))(rows);
};

const chapterRead = { artifactId: 'art_chapter', part: 'narrative-chapter', status: 'recorded', chapterCheck: 'passed' };
const diagnosisRead = { artifactId: 'art_diagnosis', part: 'fault-diagnosis', status: 'recorded', targetUnitId: REQUIREMENTS };
const historyRead = { artifactId: 'art_history', part: 'historical-assessment', status: 'recorded' };
const stepBackRead = { artifactId: 'art_step_back', part: 'step-back', status: 'recorded' };
const askRead = { record: { artifactId: 'art_history', status: 'recorded' }, assessment: { id: HISTORY, state: 'REJECTED' }, concluded: true,
	recommendedControlAction: { action: 'RESHAPE_PWU', reasonGiven: true } };
const recurrenceRead = { id: RECURRENCE, assessmentId: HISTORY, code: 'KNOWN_FAILURE_RECURRENCE', evidenceIds: ['art_chapter', 'art_diagnosis'] };
const opened = { undertakingId: UNDERTAKING, unitId: DESIGN, openingAssessmentId: ROUND, rejectingAssessmentIds: [ROUND, OTHER],
	records: [chapterRead, diagnosisRead, historyRead, stepBackRead], historian: [askRead], recurrences: [recurrenceRead] };
const resetRead = { decisionId: DECISION, act: 'RERUN_REJECTED_WORK', effect: 'unit-reset' };
const acceptedRead = { unitId: DESIGN, assessmentIds: [ACCEPTED, ACCEPTED_OTHER] };
const replacementsRead = [
	{ predecessorUnitId: ROOT, successorUnitId: ROOT_NEXT },
	{ predecessorUnitId: REQUIREMENTS, successorUnitId: REQUIREMENTS_NEXT },
	{ predecessorUnitId: DESIGN, successorUnitId: DESIGN_NEXT }
];
const replacedRead = { decisionId: DECISION, act: 'REPLACE_REACHED_WORK', effect: 'unit-replaced', successorUnitId: DESIGN_NEXT,
	replacements: replacementsRead, targetUnitId: REQUIREMENTS };
/** The requirements left out of the reach: the replaced design depends on no other new unit, so the work starts at it. */
const withoutRequirements = { ...replacedRead, replacements: [replacementsRead[0], replacementsRead[2]], targetUnitId: DESIGN };

/**
 * Why the kernel would not have written this archive's units, or nothing. Its rules, restated over an archive: the payloads' schemas, the moves of each
 * axis, a verdict's review, the declared policies behind an acceptance, and the Decision behind a way back or a replacement (`handlers/pwu.ts`).
 */
function impossibleIn(rows: StoreRows): readonly string[] {
	const wrong: string[] = [];
	const listed = (ids: unknown) => ids as readonly string[];
	const schemas = { PwuProposed: PwuProposedPayloadSchema, PwuShapingStarted: PwuShapingStartedPayloadSchema, PwuMarkedReady: PwuMarkedReadyPayloadSchema,
		PwuReshapingStarted: PwuReshapingStartedPayloadSchema, [CHANGED]: PwuStateChangedPayloadSchema, PwuSuperseded: PwuSupersededPayloadSchema };
	const states = new Map<string, Fields>();
	for (const event of rows.events.filter((row) => row.aggregateType === UNIT)) {
		const { aggregateId: id, eventType, payload } = event;
		const refuse = (why: string) => wrong.push(`${event.sequence} ${eventType} of ${id}: ${why}`);
		if (schemas[eventType as keyof typeof schemas]?.safeParse(payload).success !== true) refuse('no payload the contract knows');
		const was = states.get(id);
		const earlier = rows.events.filter((row) => row.sequence < event.sequence);
		const decidedBy = (ids: readonly unknown[], ...named: readonly string[]) => earlier.some((row) => row.eventType === 'DecisionEffective' &&
			ids.includes(row.aggregateId) && row.payload.decisionType === 'REPLAN' && named.every((name) => listed(row.payload.subjectObjectIds).includes(name)));
		const now: Fields = { ...was, ...standing([event], id) };
		states.set(id, now);
		if (eventType === 'PwuProposed') {
			if (was !== undefined) refuse('proposed twice');
			if (payload.parentWorkUnitId !== undefined && !states.has(String(payload.parentWorkUnitId))) refuse('its parent is not proposed');
			continue;
		}
		if (was === undefined) {
			refuse('not proposed');
			continue;
		}
		const from = String(was.workLifecycleState);
		if (eventType !== CHANGED) {
			const command = Object.values(PWU_LIFECYCLE_COMMAND_SPECS).find((spec) => spec.eventType === eventType);
			const moves = command !== undefined && command.target === now.workLifecycleState && command.sourceStates.some((state) => state === from);
			if (!moves) refuse('no command moves it from ' + from);
			if (eventType === 'PwuSuperseded' && !decidedBy([payload.supersessionDecisionId], id)) refuse('no Decision replaces it');
			if (eventType === 'PwuSuperseded' && states.get(String(payload.supersedingWorkUnitId))?.workLifecycleState !== 'PROPOSED') refuse('its successor is not new');
			continue;
		}
		const axes = { workLifecycleState: String(now.workLifecycleState), executionState: String(now.executionState), assuranceState: String(now.assuranceState),
			shapeIntegrityState: String(now.shapeIntegrityState) };
		if (payload.previousState !== from) refuse('it stood at ' + from);
		if (axes.workLifecycleState !== from && !canAdvanceWorkLifecycle(from, axes.workLifecycleState, axes).ok) refuse('no way there from ' + from);
		const turned = (['executionState', 'assuranceState', 'shapeIntegrityState'] as const).filter((axis) => axes[axis] !== was[axis]);
		if (axes.workLifecycleState === from && turned.length === 0) refuse('it changes nothing');
		for (const axis of turned) if (!canTransition('PWU.' + axis, String(was[axis]), axes[axis])) refuse(`${axis} cannot leave ${String(was[axis])}`);
		const reviews = earlier.filter((row) => row.eventType === COMPLETED && listed(row.payload.subjectObjectIds).includes(id));
		const cited = listed(payload.supportingObjectIds);
		if (turned.includes('assuranceState') && ['SATISFIED', 'REJECTED'].includes(axes.assuranceState) &&
			!reviews.some((row) => cited.includes(row.aggregateId) && row.payload.disposition === axes.assuranceState)) refuse('no cited review says so');
		const verdicts = listed(stateOf(rows, id).assurancePolicyIds).map((policy) => reviews.filter((row) => row.payload.assurancePolicyId === policy).at(-1));
		if (axes.assuranceState === 'SATISFIED' && verdicts.some((row) => row?.payload.disposition !== 'SATISFIED')) refuse('a declared policy is not satisfied');
		const against = verdicts.flatMap((row) => row?.payload.disposition === 'REJECTED' ? [row.aggregateId] : []);
		if (from === UA && axes.workLifecycleState === 'PLANNED' && (against.length === 0 || !decidedBy(cited, id, ...against))) refuse('no Decision sends it back');
	}
	for (const { id, state } of rows.objects.filter((object) => object.objectType === UNIT))
		for (const [field, value] of Object.entries(states.get(id) ?? { event: 'none' }))
			if (state[field] !== value) wrong.push(`${id}: its ${field} is stored as ${String(state[field])}, and its events say ${String(value)}`);
	return wrong;
}

describe('L17c-7: the archives the rows below start from', () => {
	it.each<readonly [string, StoreRows, () => RunReport]>([
		['L17c-7: the kernel could have written the archive of the work run again, and the report finds no problem in it', RERUN, () => reported(RERUN)],
		['L17c-7: the kernel could have written the archive of the work replaced, and the report finds no problem in it', REPLACED, () => reported(REPLACED)],
		['L17c-7: the kernel could have written the archive of the stage that stopped, and the report finds no problem in it', STOPPED,
			() => reported(STOPPED, pressed(press(answered)))]
	])('%s', (_title, rows, report) => {
		expect(impossibleIn(rows)).toStrictEqual([]);
		expect(report().problems).toStrictEqual([]);
	});

	it('L17c-7: a unit stored elsewhere than its last event says, moved from where it did not stand, or sent back by nobody is told as impossible', () => {
		expect(impossibleIn(onState(DESIGN, { assuranceState: 'UNASSESSED' })(STOPPED))).toStrictEqual([
			'pwu_design: its assuranceState is stored as UNASSESSED, and its events say REJECTED']);
		const added = (...steps: readonly Step[]) => impossibleIn(recording('at the end', ...steps)(STOPPED));
		expect(added(hop(DESIGN, 'EXECUTING', UA, 'REJECTED', [], 'SUCCEEDED', 'AT_RISK'))).toStrictEqual([
			expect.stringContaining('PwuStateChanged of pwu_design: it stood at UNDER_ASSURANCE')]);
		expect(added(reset(DECISION, ROUND, OTHER))).toStrictEqual([expect.stringContaining('PwuStateChanged of pwu_design: no Decision sends it back')]);
	});
});

describe('L17c-7: a rejected round as the run report reads it', () => {
	it('L17c-7: a round run again holds its stage, its Decision and the sign-off after it', () => {
		expect(reported(RERUN).loopRounds).toStrictEqual([{ ...opened, wayBack: resetRead, laterAcceptance: acceptedRead }]);
	});

	it('L17c-7: a round whose work was replaced holds each replacement, where the work starts and the new unit’s sign-off', () => {
		expect(reported(REPLACED).loopRounds).toStrictEqual([{ ...opened, wayBack: replacedRead,
			laterAcceptance: { ...acceptedRead, unitId: DESIGN_NEXT } }]);
	});

	it('L17c-7: a round with no later sign-off says nothing of one', () => {
		expect(reported(endedBefore(SIGNED)(RERUN)).loopRounds).toStrictEqual([{ ...opened, wayBack: resetRead }]);
	});

	it('L17c-7: another unit’s round, opened before the Decision, takes nothing from this round', () => {
		const rows = recording(DECIDED, ...laterRound('asm_requirements_round', REQUIREMENTS))(RERUN);
		expect(roundIn(rows)).toStrictEqual({ ...opened, wayBack: resetRead, laterAcceptance: acceptedRead });
		expect(roundIn(rows, 'asm_requirements_round')).toStrictEqual({ undertakingId: UNDERTAKING, unitId: REQUIREMENTS,
			openingAssessmentId: 'asm_requirements_round', rejectingAssessmentIds: ['asm_requirements_round'], historian: [], recurrences: [],
			records: [{ ...chapterRead, artifactId: 'art_chapter_asm_requirements_round' }] });
	});
});

describe('L17c-7: the reviews that rejected the round', () => {
	// Each row changes one recorded fact by hand, so most of these archives are ones the kernel never writes.
	it.each<readonly [string, RowsEdit, readonly string[]]>([
		['L17c-7: a rejection recorded before the round opened adds no review to it', moved(REJECTED, 'before', OPENED), [ROUND]],
		['L17c-7: a rejection recorded after the unit’s next round opened adds no review to this one',
			allOf(recording(['ArtifactRecorded', 'art_chapter'], ...laterRound()), moved(REJECTED, 'after', [COMPLETED, LATER])), [ROUND]],
		['L17c-7: a state change filed under another kind of record adds no review', onEvent(REJECTED, { aggregateType: 'EXECUTION_PLAN' }), [ROUND]],
		['L17c-7: another unit’s rejection adds no review', onEvent(REJECTED, { aggregateId: REQUIREMENTS }), [ROUND]],
		['L17c-7: a state change that is no rejection adds no review', onPayload(REJECTED, { assuranceState: 'INCONCLUSIVE' }), [ROUND]],
		['L17c-7: a rejection that does not cite the round’s opening review adds no review', onPayload(REJECTED, { supportingObjectIds: [OTHER] }), [ROUND]],
		['L17c-7: a cited review of another unit is left out', onState(OTHER, { subjectObjectIds: [REQUIREMENTS] }), [ROUND]],
		['L17c-7: a cited review that did not reject is left out', onPayload([COMPLETED, OTHER], { disposition: 'SATISFIED' }), [ROUND]],
		['L17c-7: a cited review never completed is left out', withoutEvent([COMPLETED, OTHER]), [ROUND]]
	])('%s', (_title, edit, expected) => {
		expect(roundIn(edit(RERUN)).rejectingAssessmentIds).toStrictEqual(expected);
	});
});

describe('L17c-7: the stage records of the round', () => {
	// Each row changes one recorded fact by hand, so most of these archives are ones the kernel never writes.
	it.each<readonly [string, RowsEdit]>([
		['L17c-7: a part of a kind the stage does not have is left out', onPart('chapter', { stage: { part: 'another-part' } })],
		['L17c-7: a part with an outcome the stage does not have is left out', onPart('chapter', { stage: { status: 'draft' } })],
		['L17c-7: a part that names no content is left out', onPart('chapter', { ref: { storageKey: '' } })],
		['L17c-7: a part that names no hash is left out', onPart('chapter', { ref: { contentHash: '' } })],
		['L17c-7: a part whose artifact now points to other content is left out', onState('art_chapter', { storageKey: 'key_other' })],
		['L17c-7: a part whose artifact now has another hash is left out', onState('art_chapter', { contentHash: 'sha256:other' })],
		['L17c-7: a part whose artifact is another kind of record is left out', onObject('art_chapter', { objectType: 'BASELINE' })],
		['L17c-7: a part whose artifact is gone is left out', withoutObject('art_chapter')]
	])('%s', (_title, edit) => {
		expect(roundIn(edit(RERUN)).records).toStrictEqual([diagnosisRead, historyRead, stepBackRead]);
	});

	const callFailed = "the writer's call failed: no answer";
	it.each<readonly [string, Parameters<typeof onPart>[1], Fields]>([
		['L17c-7: a chapter with findings against it failed its check', { stage: { status: 'failing' }, limitations: ['cites nothing'] },
			{ status: 'failing', chapterCheck: 'failed' }],
		['L17c-7: a failing chapter with no finding has no check to show', { stage: { status: 'failing' } }, { status: 'failing', chapterCheck: 'unavailable' }],
		['L17c-7: a chapter whose writer gave no answer has no check to show', { stage: { status: 'failing' }, limitations: [callFailed] },
			{ status: 'failing', chapterCheck: 'unavailable' }],
		['L17c-7: a chapter whose finding only quotes a failed call failed its check', { stage: { status: 'failing' }, limitations: ['cites nothing for ' + callFailed] },
			{ status: 'failing', chapterCheck: 'failed' }],
		['L17c-7: a chapter with one finding and one failed call has no check to show', { stage: { status: 'failing' }, limitations: ['cites nothing', callFailed] },
			{ status: 'failing', chapterCheck: 'unavailable' }],
		['L17c-7: a chapter that was not run has no check to show', { stage: { status: 'not-run' }, limitations: ['a workspace changed'] },
			{ status: 'not-run', chapterCheck: 'unavailable' }],
		['L17c-7: a refused chapter has no check to show', { stage: { status: 'refused' }, limitations: ['a workspace changed'] },
			{ status: 'refused', chapterCheck: 'unavailable' }],
		['L17c-7: a chapter that names a unit is not read as a diagnosis of it', { stage: { named: REQUIREMENTS } }, {}]
	])('%s', (_title, change, expected) => {
		expect(roundIn(onPart('chapter', change)(RERUN)).records[0]).toStrictEqual({ ...chapterRead, ...expected });
	});

	it.each<readonly [string, string | undefined]>([
		['L17c-7: a diagnosis that names a unit of another Undertaking is shown with no unit', FOREIGN],
		['L17c-7: a diagnosis that names something other than a unit is shown with no unit', DECISION],
		['L17c-7: a diagnosis that names no unit is shown with none', undefined]
	])('%s', (_title, named) => {
		// The Decision says the same Undertaking, so only the kind of record it is keeps it out.
		const rows = allOf(onPart('diagnosis', { stage: { named } }), onState(DECISION, { undertakingId: UNDERTAKING }))(RERUN);
		expect(roundIn(rows).records[1]).toStrictEqual({ artifactId: 'art_diagnosis', part: 'fault-diagnosis', status: 'recorded' });
	});
});

describe('L17c-7: the Historian’s answers of the round', () => {
	const again = { ...askRead, record: { artifactId: 'art_history_again', status: 'recorded' } };
	const unverified = onState('art_history', { contentHash: 'sha256:other' });
	/** A second stage record on the first one's artifact. `misread` makes its object name another review than its event did, which the kernel never does. */
	const sameArtifact = (name: string, kind: string, misread?: string): Step => {
		const step = part(name, kind, 'recorded', { assessment: HISTORY, artifactId: 'art_history' });
		if (misread === undefined) return step;
		return { ...step, objects: part(name, kind, 'recorded', { assessment: misread, artifactId: 'art_history' }).objects ?? [] };
	};
	const naming = (assessment: string): Step => part('history_again', STAGE_PART.HISTORIAN, 'recorded', { assessment });

	// Where a row changes, removes or misreads a record by hand, its archive is one the kernel never writes. The other rows only record more acts.
	it.each<readonly [string, RowsEdit, readonly unknown[]]>([
		['L17c-7: an answer whose stage record cannot be verified is left out', unverified, []],
		['L17c-7: an answer that no stage record names is shown with no record', allOf(withoutObject('evd_history'), withoutEvent(['EvidenceProposed', 'evd_history'])),
			[{ ...askRead, record: null, concluded: false }]],
		['L17c-7: a verified chapter on the same artifact does not verify the Historian’s record',
			allOf(onArtifact('art_history', { artifactType: STAGE_PART.CHAPTER }), recording(DECIDED, sameArtifact('shared', STAGE_PART.CHAPTER))), []],
		['L17c-7: a second verified record of the same review does not verify the first',
			allOf(unverified, recording(DECIDED, part('history_again', STAGE_PART.HISTORIAN, 'recorded', { assessment: HISTORY }))), [again]],
		['L17c-7: a record that now names another review than it was made for is left out',
			recording(DECIDED, history('asm_history_second'), sameArtifact('misread', STAGE_PART.HISTORIAN, 'asm_history_second')), [askRead]],
		['L17c-7: a Historian that was not run is shown with no review', recording(DECIDED, part('not_run', STAGE_PART.HISTORIAN, 'not-run')),
			[askRead, { record: { artifactId: 'art_not_run', status: 'not-run' }, assessment: null, concluded: false, recommendedControlAction: null }]],
		['L17c-7: a declared review named as the Historian’s answer is left out', recording(DECIDED, naming(OTHER)), [askRead]],
		['L17c-7: another unit’s Historian review is left out',
			recording(DECIDED, history('asm_history_elsewhere', REQUIREMENTS), naming('asm_history_elsewhere')), [askRead]],
		['L17c-7: a Historian review never completed is left out',
			recording(DECIDED, assessed('asm_history_open', 'ASSESSING', { policyId: HISTORIAN_POLICY_ID, unfinished: true }), naming('asm_history_open')), [askRead]],
		['L17c-7: a Historian review completed before the round opened is left out',
			allOf(recording(['AssuranceAssessmentRequested', ROUND], history('asm_history_early')), recording(DECIDED, naming('asm_history_early'))), [askRead]],
		['L17c-7: a Historian review completed after the unit’s next round opened is left out',
			recording(DECIDED, ...laterRound(), history('asm_history_late'), naming('asm_history_late')), [askRead]]
	])('%s', (_title, edit, expected) => {
		expect(roundIn(edit(RERUN)).historian).toStrictEqual(expected);
	});

	it('L17c-7: each round of a unit holds its own Historian’s answer', () => {
		const second = [assessed('asm_history_second', 'SATISFIED', { policyId: HISTORIAN_POLICY_ID }),
			part('history_second', STAGE_PART.HISTORIAN, 'recorded', { round: LATER, assessment: 'asm_history_second' })];
		const rows = recording(DECIDED, ...laterRound(), ...second)(RERUN);
		expect(roundIn(rows).historian).toStrictEqual([askRead]);
		expect(roundIn(rows, LATER).historian).toStrictEqual([{ record: { artifactId: 'art_history_second', status: 'recorded' },
			assessment: { id: 'asm_history_second', state: 'SATISFIED' }, concluded: true, recommendedControlAction: null }]);
	});
});

describe('L17c-7: the known failures the Historian found again', () => {
	// Each row changes one recorded fact by hand, so most of these archives are ones the kernel never writes.
	it.each<readonly [string, RowsEdit]>([
		['L17c-7: a finding of another review is not the Historian’s', onPayload(OBSERVED, { assessmentId: OTHER })],
		['L17c-7: a finding filed under another kind of record is left out', onEvent(OBSERVED, { aggregateType: 'ASSURANCE_ASSESSMENT' })],
		['L17c-7: a finding that names another observation is left out', onPayload(OBSERVED, { observationId: 'obs_other' })],
		['L17c-7: a finding with another code is left out', onPayload(OBSERVED, { findingCode: 'PROCESS_CONFORMANCE' })],
		['L17c-7: a finding about another unit is left out', onPayload(OBSERVED, { subjectObjectIds: [REQUIREMENTS] })],
		['L17c-7: a finding recorded before the round opened is left out', moved(OBSERVED, 'before', OPENED)],
		['L17c-7: a finding recorded after the unit’s next round opened is left out',
			allOf(recording(DECIDED, ...laterRound()), moved(OBSERVED, 'before', DECIDED))]
	])('%s', (_title, edit) => {
		const round = roundIn(edit(RERUN));
		expect(round.recurrences).toStrictEqual([]);
		expect(round.historian, 'the Historian’s own answer still stands').toStrictEqual([askRead]);
	});
});

describe('L17c-7: the Decision that sent the work back', () => {
	const wayBackOf = (rows: StoreRows) => {
		const { wayBack, laterAcceptance } = roundIn(rows);
		return { wayBack, laterAcceptance };
	};
	const none = { wayBack: undefined, laterAcceptance: undefined };

	// But for the archive that ends before the reset, each row is a record changed or added by hand: the kernel takes the one way back only
	// from a rejected unit, by a Decision in force that names its last verdicts, and once.
	it.each<readonly [string, RowsEdit]>([
		['L17c-7: a Decision made before the round opened is not its way back', moved(DECIDED, 'before', OPENED)],
		['L17c-7: a Decision made after the unit’s next round opened is not this round’s way back', recording(DECIDED, ...laterRound())],
		['L17c-7: a Decision filed under another kind of record is no way back', onEvent(DECIDED, { aggregateType: 'BASELINE' })],
		['L17c-7: an event that names another Decision is no way back', onPayload(DECIDED, { decisionId: 'dec_other' })],
		['L17c-7: a Decision that is not a new plan is no way back', onPayload(DECIDED, { decisionType: 'APPROVAL' })],
		['L17c-7: a Decision that is about another unit first is no way back', onPayload(DECIDED, { subjectObjectIds: [REQUIREMENTS, DESIGN, ROUND] })],
		['L17c-7: a Decision that does not name the round is no way back', onPayload(DECIDED, { subjectObjectIds: [DESIGN, OTHER] })],
		['L17c-7: a Decision for another act is no way back', onPayload(DECIDED, { selectedOption: 'RERUN_DECLARED_REVIEWS' })],
		['L17c-7: a Decision with no reset after it is no way back yet', endedBefore(RESET)],
		['L17c-7: a reset made before the Decision is not its effect', moved(RESET, 'before', DECIDED)],
		['L17c-7: a reset made after the unit’s next round opened is not this round’s effect', recording(RESET, ...laterRound())],
		['L17c-7: a reset filed under another kind of record is not its effect', onEvent(RESET, { aggregateType: 'EXECUTION_PLAN' })],
		['L17c-7: another unit’s reset is not its effect', onEvent(RESET, { aggregateId: REQUIREMENTS })],
		['L17c-7: a reset of a unit that was not under assurance is not its effect', onPayload(RESET, { previousState: 'EXECUTING' })],
		['L17c-7: a change to another state is not its effect', onPayload(RESET, { newState: 'EVIDENCE_PENDING' })],
		['L17c-7: a reset that does not cite the Decision is not its effect', onPayload(RESET, { supportingObjectIds: [ROUND, OTHER] })],
		['L17c-7: a reset that does not cite the round is not its effect', onPayload(RESET, { supportingObjectIds: [DECISION, OTHER] })],
		['L17c-7: two Decisions that each took effect leave no single way back', recording(ACCEPTANCE,
			decided('dec_second', 'RERUN_REJECTED_WORK', [DESIGN, ROUND]), reset('dec_second', ROUND))]
	])('%s', (_title, edit) => {
		expect(wayBackOf(edit(RERUN))).toStrictEqual(none);
	});

	// The kernel replaces a unit once, under the Decision that names it. These two rows say otherwise by hand.
	it.each<readonly [string, RowsEdit]>([
		['L17c-7: a unit replaced twice by one Decision leaves no single way back',
			recording(ACCEPTANCE, unit('pwu_design_third', 'A third design'), superseded(DESIGN, 'pwu_design_third'))],
		['L17c-7: a Decision that replaced other units but not the rejected one is no way back', onPayload(DESIGN_OUT, { supersessionDecisionId: 'dec_other' })]
	])('%s', (_title, edit) => {
		expect(wayBackOf(edit(REPLACED))).toStrictEqual(none);
	});

	// By hand again: the kernel replaces a unit only after the Decision, by another unit of its own Undertaking.
	it.each<readonly [string, RowsEdit]>([
		['L17c-7: a unit replaced before the Decision is not in its reach', moved(REQUIREMENTS_OUT, 'before', DECIDED)],
		['L17c-7: a unit replaced after the next round opened is not in this round’s reach',
			allOf(moved(REQUIREMENTS_OUT, 'after', DESIGN_OUT), recording(REQUIREMENTS_OUT, ...laterRound()))],
		['L17c-7: a replacement filed under another kind of record is not in the reach', onEvent(REQUIREMENTS_OUT, { aggregateType: 'EXECUTION_PLAN' })],
		['L17c-7: a replacement by another Decision is not in the reach', onPayload(REQUIREMENTS_OUT, { supersessionDecisionId: 'dec_other' })],
		['L17c-7: a unit recorded as its own replacement is not in the reach', onPayload(REQUIREMENTS_OUT, { supersedingWorkUnitId: REQUIREMENTS })],
		['L17c-7: a replaced unit of another Undertaking is not in the reach', onState(REQUIREMENTS, { undertakingId: ELSEWHERE })],
		['L17c-7: a new unit of another Undertaking is not in the reach', onState(REQUIREMENTS_NEXT, { undertakingId: ELSEWHERE })]
	])('%s', (_title, edit) => {
		expect(roundIn(edit(REPLACED)).wayBack).toStrictEqual(withoutRequirements);
	});

	// What a new unit depends on is changed in its object alone: its proposal's event does not say it. The kernel refuses a unit that depends on itself.
	it.each<readonly [string, RowsEdit, string | undefined]>([
		['L17c-7: the work starts at a new unit that depends only on work outside the reach', onState(REQUIREMENTS_NEXT, { dependencyIds: ['pwu_outside'] }), REQUIREMENTS],
		['L17c-7: a new unit recorded as depending on itself can still be the start', onState(REQUIREMENTS_NEXT, { dependencyIds: [REQUIREMENTS_NEXT] }), REQUIREMENTS],
		['L17c-7: with two units the work could start at, none is named', onState(DESIGN_NEXT, { dependencyIds: [] }), undefined],
		['L17c-7: with no unit the work could start at, none is named', onState(REQUIREMENTS_NEXT, { dependencyIds: [DESIGN_NEXT] }), undefined]
	])('%s', (_title, edit, target) => {
		const { targetUnitId: _start, ...reach } = replacedRead;
		expect(roundIn(edit(REPLACED)).wayBack).toStrictEqual(target === undefined ? reach : { ...reach, targetUnitId: target });
	});
});

describe('L17c-7: the sign-off after the work was sent back', () => {
	const AGAIN = 'asm_rejected_again';
	const rejecting = (...ids: readonly string[]): Step => hop(DESIGN, UA, UA, 'REJECTED', ids);
	const citing = (id: string): RowsEdit => onPayload(ASSURED, { supportingObjectIds: [id, ACCEPTED, ACCEPTED_OTHER] });

	it('L17c-7: with two satisfied changes before the sign-off, the later review is the one that accepted the unit', () => {
		// The kernel takes a second satisfied change where another axis moves with it: here the unit's shape is found at risk, and cleared at the sign-off.
		const rows = recording(SIGNED, assessed('asm_accepted_again', 'SATISFIED'),
			hop(DESIGN, UA, UA, 'SATISFIED', ['asm_accepted_again'], 'SUCCEEDED', 'AT_RISK'))(RERUN);
		expect(impossibleIn(rows)).toStrictEqual([]);
		expect(roundIn(rows).laterAcceptance).toStrictEqual({ unitId: DESIGN, assessmentIds: ['asm_accepted_again'] });
	});

	it.each<readonly [string, StoreRows, string]>([
		['its own work was run again', RERUN, DESIGN],
		['new units replaced it', REPLACED, DESIGN_NEXT]
	])('L17c-7 (red first): each declared review that accepted the unit is named, not the demonstration sign-off, after %s', (_title, given, unitId) => {
		// Record Assurance makes the demonstration sign-off beside the declared reviews, and its change cites that one first.
		const assured: Which = [CHANGED, unitId, (payload) => payload.newState === UA && payload.assuranceState === 'SATISFIED'];
		const rows = allOf(recording(ACCEPTANCE, assessed('asm_demo', 'SATISFIED', { unitId, policyId: DEMO_POLICY_ID })),
			onPayload(assured, { supportingObjectIds: ['asm_demo', ACCEPTED, ACCEPTED_OTHER] }))(given);
		expect(impossibleIn(rows)).toStrictEqual([]);
		expect(roundIn(rows).laterAcceptance).toStrictEqual({ ...acceptedRead, unitId });
	});

	const signedOffByNone = (rows: StoreRows) => {
		const round = roundIn(rows);
		expect(round.laterAcceptance).toBeUndefined();
		expect(round.wayBack, 'the way back still stands').toStrictEqual(resetRead);
	};
	it.each<readonly [string, RowsEdit]>([
		['L17c-7: a sign-off after a new rejection belongs to no earlier round', recording(ACCEPTANCE, ...earlierRound(AGAIN))],
		['L17c-7: a sign-off after the unit’s next round opened belongs to no earlier round', recording(ACCEPTANCE, ...laterRound())]
	])('%s', (_title, edit) => {
		const rows = edit(RERUN);
		expect(impossibleIn(rows)).toStrictEqual([]);
		signedOffByNone(rows);
	});

	// Each row changes or adds a record by hand, and most leave an archive the kernel never writes.
	it.each<readonly [string, RowsEdit]>([
		['L17c-7: a sign-off filed under another kind of record is not the unit’s', onEvent(SIGNED, { aggregateType: 'EXECUTION_PLAN' })],
		['L17c-7: another unit’s sign-off is not this unit’s', onEvent(SIGNED, { aggregateId: REQUIREMENTS })],
		['L17c-7: a unit satisfied from another state was not signed off', onPayload(SIGNED, { previousState: 'EVIDENCE_PENDING' })],
		['L17c-7: a unit left in another state was not signed off', onPayload(SIGNED, { newState: 'EVIDENCE_PENDING' })],
		['L17c-7: a sign-off between the next round’s opening and its rejection belongs to no earlier round',
			allOf(recording(ACCEPTANCE, ...laterRound()), recording('at the end', rejecting(LATER)))],
		['L17c-7: a sign-off with no satisfied review recorded before it names none', withoutEvent(ASSURED)],
		['L17c-7: a sign-off that cites another unit’s review alone names none', allOf(onPayload(ASSURED, { supportingObjectIds: ['asm_elsewhere'] }),
			recording(ACCEPTANCE, assessed('asm_elsewhere', 'SATISFIED', { unitId: REQUIREMENTS })))],
		['L17c-7: a sign-off whose reviews did not satisfy names none', allOf(...[ACCEPTED, ACCEPTED_OTHER].map((id) =>
			onPayload([COMPLETED, id], { disposition: 'INCONCLUSIVE' })))]
	])('%s', (_title, edit) => {
		signedOffByNone(edit(RERUN));
	});

	// Each row adds records that must not count. Most are moves the kernel refuses, from where the unit did not stand or with no review behind them.
	it.each<readonly [string, RowsEdit]>([
		['L17c-7: an older sign-off, before the round, does not hide the later one',
			recording(['AssuranceAssessmentRequested', ROUND], hop(DESIGN, UA, 'SATISFIED', 'SATISFIED'))],
		['L17c-7: a state change that cites a new rejecting review but is no rejection does not end the round',
			recording(ACCEPTANCE, assessed(AGAIN, 'REJECTED'), hop(DESIGN, UA, UA, 'INCONCLUSIVE', [AGAIN]))],
		['L17c-7: a rejection that cites no review does not end the round', recording(ACCEPTANCE, rejecting())],
		['L17c-7: a rejection that cites another unit’s review does not end the round',
			recording(ACCEPTANCE, assessed(AGAIN, 'REJECTED', { unitId: REQUIREMENTS }), rejecting(AGAIN))],
		['L17c-7: a rejection that cites only the Historian does not end the round', recording(ACCEPTANCE, history(AGAIN), rejecting(AGAIN))],
		['L17c-7: a rejection that cites a review that did not reject does not end the round',
			recording(ACCEPTANCE, assessed(AGAIN, 'INCONCLUSIVE'), rejecting(AGAIN))],
		['L17c-7: a rejection that cites this round’s own review does not end the round', recording(ACCEPTANCE, rejecting(ROUND))],
		['L17c-7: a rejection that cites a review completed only later does not end the round',
			recording(ACCEPTANCE, rejecting(AGAIN), assessed(AGAIN, 'REJECTED'))],
		['L17c-7: a state change between the satisfied review and the sign-off does not hide the review',
			recording(SIGNED, hop(DESIGN, UA, UA, 'READY_FOR_ASSESSMENT'))],
		['L17c-7: a cited review of another unit is not the one that satisfied',
			allOf(citing('asm_elsewhere'), recording(ACCEPTANCE, assessed('asm_elsewhere', 'SATISFIED', { unitId: REQUIREMENTS })))],
		['L17c-7 (red first): a cited review under a policy the unit does not declare did not accept it',
			allOf(citing('asm_undeclared'), recording(ACCEPTANCE, assessed('asm_undeclared', 'SATISFIED', { policyId: 'pol_undeclared' })))],
		['L17c-7: a cited review that did not satisfy is not the one that satisfied',
			allOf(citing('asm_unsettled'), recording(ACCEPTANCE, assessed('asm_unsettled', 'INCONCLUSIVE')))],
		['L17c-7: a cited review completed before the work was sent back is not the one that satisfied',
			allOf(citing('asm_early'), recording(DECIDED, assessed('asm_early', 'SATISFIED')))],
		['L17c-7: a cited review completed only after it was cited is not the one that satisfied',
			allOf(citing('asm_late'), recording(SIGNED, assessed('asm_late', 'SATISFIED')))]
	])('%s', (_title, edit) => {
		expect(roundIn(edit(RERUN)).laterAcceptance).toStrictEqual(acceptedRead);
	});
});

describe('L17c-7: the kept sessions of the rejected rounds', () => {
	const inventory: readonly RetainedSessionOwner[] = [
		{ role: 'unsticking', ownerId: ROUND }, { role: 'hypothesizer', ownerId: ROUND }, { role: 'hypothesizer', ownerId: DESIGN },
		{ role: 'hypothesizer', ownerId: LATER }, { role: 'executor', ownerId: DESIGN_NEXT }, { role: 'executor', ownerId: DESIGN },
		{ role: 'executor', ownerId: DESIGN }, { role: 'executor', ownerId: REQUIREMENTS }, { role: 'executor', ownerId: ROUND }
	];
	const sessionsOf = (rows: StoreRows) => reported(rows, laneOf([designLane], { retainedSessions: inventory })).retainedSessions;
	const ofTheRound: readonly RetainedSessionOwner[] = [
		{ role: 'executor', ownerId: DESIGN }, { role: 'hypothesizer', ownerId: ROUND }, { role: 'unsticking', ownerId: ROUND }
	];

	it('L17c-7: the sessions of the rejected unit, of the unit that replaced it and of the round are listed once each, by role', () => {
		expect(sessionsOf(REPLACED)).toStrictEqual([ofTheRound[0], { role: 'executor', ownerId: DESIGN_NEXT }, ...ofTheRound.slice(1)]);
	});

	it('L17c-7: a round run again in place lists no other unit’s session', () => {
		expect(sessionsOf(RERUN)).toStrictEqual(ofTheRound);
	});

	// By hand: the kernel gives a new unit to one old unit, replaces a unit once, and says SUPERSEDED in the event that does it.
	it.each<readonly [string, RowsEdit]>([
		['L17c-7: a new unit recorded as another unit’s replacement keeps its session out', allOf(
			onState(DESIGN, { workLifecycleState: UA, supersedingWorkUnitId: undefined }),
			onPayload(DECIDED, { subjectObjectIds: [DESIGN, ROUND, ROOT, REQUIREMENTS, 'pwu_other_design'] }),
			recording(ACCEPTANCE, unit('pwu_other_design', 'Another design', typed('design')), superseded('pwu_other_design', DESIGN_NEXT)))],
		['L17c-7: a new unit that is not the one the rejected unit now points to keeps its session out',
			recording('at the end', ...laterRound(), unit('pwu_design_third', 'A third design', typed('design')), superseded(DESIGN, 'pwu_design_third'))],
		['L17c-7: a replacement that cannot be tied to its Decision keeps the new unit’s session out', onPayload(DESIGN_OUT, { workLifecycleState: undefined })]
	])('%s', (_title, edit) => {
		const rows = edit(REPLACED);
		expect(roundIn(rows).wayBack?.successorUnitId, 'the round still names the new unit').toBe(DESIGN_NEXT);
		expect(sessionsOf(rows)?.filter((owner) => owner.role === 'executor')).toStrictEqual([{ role: 'executor', ownerId: DESIGN }]);
	});
});

const checkRead = { prior: 0, recorded: 10, reserve: 4, ahead: 2, total: 16, limit: 230, allowed: true };
const deniedRead = { ...checkRead, recorded: 226, total: 232, allowed: false };
const unanswered: Fields = { status: null, envelopeType: null, timedOutAfterMs: null, requestFailure: 'the connection closed' };
const answered: Fields = { status: 200, envelopeType: 'failure', timedOutAfterMs: null, requestFailure: null };
const press = (stage?: Fields | null, check: Fields = checkRead): Fields => ({ stageLimitCheck: check, ...(stage === undefined ? {} : { stage }) });
/** The lane's file of a run of two units, the design's sign-off ending in the stage's press. */
const pressed = (signOff: Fields): LaneRows => laneOf([{ order: 2, slug: 'requirements', unitId: REQUIREMENTS }, { ...designLane, signOff }]);
const attemptRead = { laneSignOffRound: 1, outcome: 'refused', limitCheck: checkRead, timedOutAfterMs: null, requestFailureRecorded: false };
const stoppedRound = { undertakingId: UNDERTAKING, unitId: DESIGN, openingAssessmentId: ROUND, rejectingAssessmentIds: [ROUND, OTHER],
	records: [], historian: [], recurrences: [], stageAttempt: attemptRead };
const unlinkedRead = { unit: 'design', unitId: DESIGN, openingAssessmentId: null, attribution: 'native-round-not-uniquely-recorded', stageAttempt: attemptRead };
const stopsIn = ({ loopRounds, unlinkedLoopStageAttempts }: RunReport) => ({ rounds: loopRounds, unlinked: unlinkedLoopStageAttempts });
const onlyRounds = (...rounds: readonly unknown[]) => ({ rounds, unlinked: undefined });
const onlyUnlinked = (...unlinked: readonly unknown[]) => ({ rounds: undefined, unlinked });
const nothing = { rounds: undefined, unlinked: undefined };

describe('L17c-7: how a stage stopped before it recorded a part', () => {
	it.each<readonly [string, Fields, Fields]>([
		['L17c-7: a stage the limit held back was not pressed', press(undefined, deniedRead), { outcome: 'limit-denied', limitCheck: deniedRead }],
		['L17c-7: a held-back stage written as empty was not pressed either', press(null, deniedRead), { outcome: 'limit-denied', limitCheck: deniedRead }],
		['L17c-7: a press with no answer in its time is unanswered', press({ ...unanswered, requestFailure: null, timedOutAfterMs: 1000 }),
			{ outcome: 'unanswered', timedOutAfterMs: 1000 }],
		['L17c-7: a press whose request failed is unanswered', press(unanswered), { outcome: 'unanswered', requestFailureRecorded: true }],
		['L17c-7: a press answered as refused is refused', press(answered), { outcome: 'refused' }],
		['L17c-7: a stop is told with the calls its own check counted ahead', press(answered, { ...checkRead, ahead: 3, total: 17 }),
			{ outcome: 'refused', limitCheck: { ...checkRead, ahead: 3, total: 17 } }],
		['L17c-7: a press answered with an error is an error', press({ ...answered, status: 500, envelopeType: 'error' }), { outcome: 'error' }],
		['L17c-7: a press sent elsewhere had no success', press({ ...answered, status: 303, envelopeType: 'redirect' }), { outcome: 'answered-without-success' }],
		['L17c-7: a press answered with no envelope had no success', press({ ...answered, status: 599, envelopeType: null }),
			{ outcome: 'answered-without-success' }],
		['L17c-7: an answer with the lowest status there is counts as one', press({ ...answered, status: 100 }), { outcome: 'refused' }]
	])('%s', (_title, signOff, expected) => {
		expect(stopsIn(reported(STOPPED, pressed(signOff)))).toStrictEqual(onlyRounds({ ...stoppedRound, stageAttempt: { ...attemptRead, ...expected } }));
	});

	it.each<readonly [string, Fields]>([
		['L17c-7: a stage never reached is no stop', {}],
		['L17c-7: a stage that succeeded is no stop', press({ ...answered, envelopeType: 'success' })],
		['L17c-7: an allowed stage with no press recorded is no stop', press()],
		['L17c-7: a held-back stage beside an unanswered press is not read as either', press(unanswered, deniedRead)],
		['L17c-7: a held-back stage beside an answered press is not read as either', press(answered, deniedRead)],
		['L17c-7: a press with a status is not unanswered', press({ ...unanswered, status: 200 })],
		['L17c-7: a press with an envelope is not unanswered', press({ ...unanswered, envelopeType: 'failure' })],
		['L17c-7: a press with neither an answer nor a failure is not read', press({ ...unanswered, requestFailure: null })],
		['L17c-7: a wait of no time is not read as one', press({ ...unanswered, requestFailure: null, timedOutAfterMs: 0 })],
		['L17c-7: a status below every answer is not one', press({ ...answered, status: 99 })],
		['L17c-7: a status above every answer is not one', press({ ...answered, status: 600 })],
		['L17c-7: an answer that also ran out of time is not read', press({ ...answered, timedOutAfterMs: 1000 })],
		['L17c-7: an answer whose request also failed is not read', press({ ...answered, requestFailure: 'the connection closed' })]
	])('%s', (_title, signOff) => {
		expect(stopsIn(reported(STOPPED, pressed(signOff)))).toStrictEqual(nothing);
	});
});

describe('L17c-7: the round a stopped stage belongs to', () => {
	const refused = pressed(press(answered));
	const HOP = REJECTED;
	const FIRST: Which = ['AssuranceAssessmentRequested', ROUND];
	const EXTRA = 'pwu_extra';
	/** A unit beside the run's phases, a child of the root like them. */
	const extra = unit(EXTRA, 'A unit outside the plan', { ...designShape, parentWorkUnitId: ROOT });

	it.each<readonly [string, RowsEdit]>([
		// By hand: the kernel files a change under the unit it changes.
		['L17c-7: a change filed under another kind of record does not hide the rejection',
			recording('at the end', { events: [{ eventType: CHANGED, aggregateType: 'EXECUTION_PLAN', aggregateId: DESIGN, payload: {} }] })],
		['L17c-7: another unit’s later change does not hide the rejection', recording('at the end', extra, ...begun(EXTRA))],
		// By hand: the kernel rejects a unit only on a review of it, and then lets it back to planning by a Decision alone.
		['L17c-7: an older change that cites no declared review does not make the round unclear',
			recording(FIRST, hop(DESIGN, UA, UA, 'REJECTED', ['asm_unknown']))],
		['L17c-7: another unit’s recorded round does not stand for this one', recording('at the end', ...laterRound('asm_requirements_round', REQUIREMENTS))]
	])('%s', (_title, edit) => {
		const { loopRounds, unlinkedLoopStageAttempts } = reported(edit(STOPPED), refused);
		expect(loopRounds?.filter((round) => round.unitId === DESIGN)).toStrictEqual([stoppedRound]);
		expect(unlinkedLoopStageAttempts).toBeUndefined();
	});

	it.each<readonly [string, readonly string[], readonly string[]]>([
		['L17c-7: the reviews that rejected end at the first thing cited that is not one', [ROUND, 'obs_first', OTHER], [ROUND]],
		['L17c-7: every rejecting review cited first is listed', [ROUND, OTHER, 'obs_first'], [ROUND, OTHER]]
	])('%s', (_title, supportingObjectIds, rejectingAssessmentIds) => {
		expect(stopsIn(reported(onPayload(HOP, { supportingObjectIds })(STOPPED), refused))).toStrictEqual(onlyRounds({ ...stoppedRound, rejectingAssessmentIds }));
	});

	it.each<readonly [string, RowsEdit]>([
		['L17c-7: two rejections with no stage recorded leave the stop with no round', recording(FIRST, ...earlierRound('asm_older'))],
		['L17c-7: a unit now in another state leaves the stop with no round',
			recording('at the end', lifecycle('PwuReshapingStarted', DESIGN, { reason: 'reshaped', workLifecycleState: 'RESHAPING', shapeIntegrityState: 'PRESERVED' }))]
	])('%s', (_title, edit) => {
		const rows = edit(STOPPED);
		expect(impossibleIn(rows)).toStrictEqual([]);
		expect(stopsIn(reported(rows, refused))).toStrictEqual(onlyUnlinked(unlinkedRead));
	});

	// Each row changes, moves or removes one record by hand, so the kernel never writes its archive.
	it.each<readonly [string, RowsEdit]>([
		['L17c-7: a review that no longer reads as rejected leaves the stop with no round', onState(ROUND, { assessmentState: 'SATISFIED' })],
		['L17c-7: a review that is about another unit first leaves the stop with no round', onState(ROUND, { subjectObjectIds: [REQUIREMENTS, DESIGN] })],
		['L17c-7: a review under a policy the unit does not declare leaves the stop with no round', onState(ROUND, { assurancePolicyId: 'pol_undeclared' })],
		['L17c-7: a review with no completion leaves the stop with no round', withoutEvent(OPENED)],
		['L17c-7: a completion filed under another kind of record leaves the stop with no round', onEvent(OPENED, { aggregateType: UNIT })],
		['L17c-7: a completion filed on another review leaves the stop with no round', onEvent(OPENED, { aggregateId: 'asm_elsewhere' })],
		['L17c-7: a completion that does not name its review leaves the stop with no round', onPayload(OPENED, { assessmentId: undefined })],
		['L17c-7: a completion that did not reject leaves the stop with no round', onPayload(OPENED, { disposition: 'SATISFIED' })],
		['L17c-7: a completion that is about another unit first leaves the stop with no round', onPayload(OPENED, { subjectObjectIds: [REQUIREMENTS, DESIGN] })],
		['L17c-7: a completion by no declared reviewer leaves the stop with no round', onPayload(OPENED, { validatorId: 'workbench.demo-signoff' })],
		['L17c-7: a review completed only after the rejection leaves the stop with no round', moved(OPENED, 'after', HOP)],
		['L17c-7: a rejection from another state leaves the stop with no round', onPayload(HOP, { previousState: 'EVIDENCE_PENDING' })],
		['L17c-7: a rejection into another state leaves the stop with no round', onPayload(HOP, { newState: 'PLANNED' })],
		['L17c-7: a rejection of work that did not succeed leaves the stop with no round', onPayload(HOP, { executionState: 'FAILED' })],
		['L17c-7: a change that is no rejection leaves the stop with no round', onPayload(HOP, { assuranceState: 'INCONCLUSIVE' })],
		['L17c-7: a rejection that cites nothing leaves the stop with no round', onPayload(HOP, { supportingObjectIds: [] })],
		['L17c-7: a unit with no change recorded leaves the stop with no round',
			(rows) => ({ ...rows, events: rows.events.filter((event) => event.eventType !== CHANGED || event.aggregateId !== DESIGN) })],
		['L17c-7: a unit whose work is now running leaves the stop with no round', onState(DESIGN, { executionState: 'QUEUED' })],
		['L17c-7: a unit now not rejected leaves the stop with no round', onState(DESIGN, { assuranceState: 'UNASSESSED' })]
	])('%s', (_title, edit) => {
		expect(stopsIn(reported(edit(STOPPED), refused))).toStrictEqual(onlyUnlinked(unlinkedRead));
	});

	// red first (REG-F-756): the stop was told nowhere, though the page refuses a stage whose parts ran when its ask was not counted once.
	it('L17c-7 (red first): a stop after the round’s chapter was recorded is told beside the round, whose records are shown', () => {
		const rows = recording('at the end', part('chapter', STAGE_PART.CHAPTER))(STOPPED);
		const { stageAttempt: _stop, ...recorded } = stoppedRound;
		// The round's own reviews are read from the rejection, which stands before the chapter. The lane's record does not say which round it pressed.
		const { rounds } = onlyRounds({ ...recorded, records: [chapterRead] });
		expect(stopsIn(reported(rows, refused))).toStrictEqual({ rounds, unlinked: [unlinkedRead] });
	});

	it('L17c-7: a stop in a later round is told beside the round recorded before it', () => {
		const rows = recording(FIRST, ...earlierRound('asm_older', part('older', STAGE_PART.CHAPTER, 'recorded', { round: 'asm_older' })))(STOPPED);
		expect(impossibleIn(rows)).toStrictEqual([]);
		const older = { ...opened, openingAssessmentId: 'asm_older', rejectingAssessmentIds: ['asm_older'], records: [{ ...chapterRead, artifactId: 'art_older' }],
			historian: [], recurrences: [], wayBack: { ...resetRead, decisionId: 'dec_asm_older' } };
		expect(stopsIn(reported(rows, refused))).toStrictEqual(onlyRounds(older, stoppedRound));
	});

	it('L17c-7: a stop is given to neither round where the earlier one recorded no stage and the later one did', () => {
		const rows = allOf(recording(FIRST, ...earlierRound('asm_older')), recording('at the end', part('chapter', STAGE_PART.CHAPTER)))(STOPPED);
		expect(impossibleIn(rows)).toStrictEqual([]);
		const { rounds, unlinked } = stopsIn(reported(rows, refused));
		expect(rounds?.map((round) => [round.openingAssessmentId, round.stageAttempt])).toStrictEqual([[ROUND, undefined]]);
		expect(unlinked).toStrictEqual([unlinkedRead]);
	});

	// By hand: the kernel rejects a unit only on a review of that unit.
	it('L17c-7: a rejection that cites another unit’s recorded round does not hide the stop', () => {
		const rows = allOf(recording(HOP, ...laterRound('asm_requirements_round', REQUIREMENTS)),
			onPayload(HOP, { supportingObjectIds: ['asm_requirements_round'] }))(STOPPED);
		expect(reported(rows, refused).unlinkedLoopStageAttempts).toStrictEqual([unlinkedRead]);
	});

	const secondAttempt = { ...unlinkedRead, stageAttempt: { ...attemptRead, laneSignOffRound: 2, outcome: 'error' } };
	const twice = pressed({ ...press(answered), afterRerun: press({ ...answered, envelopeType: 'error' }) });
	it('L17c-7: two stops of one unit are both told, and neither is given the one rejection', () => {
		expect(stopsIn(reported(STOPPED, twice))).toStrictEqual(onlyUnlinked(unlinkedRead, secondAttempt));
	});

	it('L17c-7: two stops of one unit are both told beside the round its chapter recorded', () => {
		const { loopRounds, unlinkedLoopStageAttempts } = reported(recording('at the end', part('chapter', STAGE_PART.CHAPTER))(STOPPED), twice);
		expect(loopRounds?.map((round) => round.openingAssessmentId)).toStrictEqual([ROUND]);
		expect(unlinkedLoopStageAttempts).toStrictEqual([unlinkedRead, secondAttempt]);
	});

	const nameless = { ...unlinkedRead, unit: 'unidentified', unitId: null };
	it.each<readonly [string, readonly Fields[]]>([
		['L17c-7: a unit the lane names twice is not identified', [{ ...designLane, signOff: press(answered) }, { ...designLane, order: 4 }]],
		['L17c-7: a lane unit with no unit of the record is not identified', [designLane, { order: 4, slug: 'implementation', signOff: press(answered) }]],
		['L17c-7: a unit of the Undertaking that is no phase of the run is not identified',
			[designLane, { order: 9, slug: 'extra', unitId: EXTRA, signOff: press(answered) }]]
	])('%s', (_title, units) => {
		const rows = recording('at the end', extra, ...begun(EXTRA), assessed('asm_extra', 'REJECTED', { unitId: EXTRA }),
			...concluded(EXTRA, 'REJECTED', ['asm_extra']))(STOPPED);
		expect(stopsIn(reported(rows, laneOf(units)))).toStrictEqual(onlyUnlinked(nameless));
	});

	it.each<readonly [string, StoreRows, Fields]>([
		['L17c-7: a rejection the run inherited is not where its own stage stopped', STOPPED, onlyUnlinked(unlinkedRead)],
		['L17c-7: a rejection recorded in the continued run is where its stage stopped', endedBefore(FIRST)(STOPPED), onlyRounds(stoppedRound)]
	])('%s', (_title, inherited, expected) => {
		const predecessor = { predecessorId: 'synthetic', startedAt: null, endReason: 'withheld', endedAt: '2026-12-14T12:00:00.000Z', archiveRead: '06-final',
			archivesPresent: ['06-final'], inheritedBoundary: '00-inherited' };
		const { report } = buildRunReport(STOPPED, refused, { accountNames: ['jdoe'], continuation: { predecessor, inherited, pwaId: 'pwa_1', undertakingId: UNDERTAKING } });
		expect(stopsIn(report)).toStrictEqual(expected);
	});
});

describe('L17c-7: the rounds in the written report', () => {
	const sectionOf = (report: RunReport, heading: string): readonly string[] => {
		const lines = renderMarkdown(report).split('\n');
		const at = lines.indexOf(heading);
		if (at < 0) throw new Error('The report has no section ' + heading);
		return lines.slice(at + 2, lines.indexOf('', at + 2));
	};
	const ROUNDS = '## Rejected sign-off rounds (D81)';
	const stageLines = [
		`- Unit ${DESIGN}, opening assessment ${ROUND}. Rejecting assessments: ${ROUND}, ${OTHER}.`,
		'  - narrative-chapter art_chapter recorded, chapter check passed.',
		`  - fault-diagnosis art_diagnosis recorded, names ${REQUIREMENTS}.`,
		'  - historical-assessment art_history recorded.',
		'  - step-back art_step_back recorded.',
		`  - Historian assessment ${HISTORY} REJECTED, RESHAPE_PWU, with a reason.`,
		`  - KNOWN_FAILURE_RECURRENCE ${RECURRENCE}, on ${HISTORY}, citing art_chapter, art_diagnosis.`
	];

	it('L17c-7: a round run again is written line by line', () => {
		expect(sectionOf(reported(RERUN), ROUNDS)).toStrictEqual([...stageLines,
			`  - Decision ${DECISION} RERUN_REJECTED_WORK recorded a reset of this unit.`,
			`  - Unit ${DESIGN} was accepted later. Satisfying assessments: ${ACCEPTED}, ${ACCEPTED_OTHER}.`]);
	});

	it('L17c-7: a later sign-off by one declared review is written with that one', () => {
		const byOne = onPayload([COMPLETED, ACCEPTED_OTHER], { disposition: 'INCONCLUSIVE' })(RERUN);
		expect(sectionOf(reported(byOne), ROUNDS).at(-1)).toBe(`  - Unit ${DESIGN} was accepted later. Satisfying assessment ${ACCEPTED}.`);
	});

	it('L17c-7: a round whose work was replaced is written with each replacement', () => {
		expect(sectionOf(reported(REPLACED), ROUNDS)).toStrictEqual([...stageLines,
			`  - Decision ${DECISION} REPLACE_REACHED_WORK recorded its replacement with ${DESIGN_NEXT}. Work sent back to ${REQUIREMENTS}.`,
			`    - ${ROOT} was replaced by ${ROOT_NEXT}.`, `    - ${REQUIREMENTS} was replaced by ${REQUIREMENTS_NEXT}.`,
			`    - ${DESIGN} was replaced by ${DESIGN_NEXT}.`,
			`  - Unit ${DESIGN_NEXT} was accepted later. Satisfying assessments: ${ACCEPTED}, ${ACCEPTED_OTHER}.`]);
	});

	it.each<readonly [string, Fields, string]>([
		['L17c-7: a held-back stage is written with the limit it met', press(undefined, deniedRead),
			'the assurance stage was not pressed: with it the reviewer calls could have come to 232, and the limit is 230'],
		['L17c-7: a refused press is written as refused', press(answered), 'the assurance-stage press was refused'],
		['L17c-7: a press that met an error is written so', press({ ...answered, envelopeType: 'error' }), 'the assurance-stage press answered with an error'],
		['L17c-7: a press with no success is written so', press({ ...answered, envelopeType: 'redirect' }), 'the assurance-stage press answered without success'],
		['L17c-7: a press that ran out of time is written with its time', press({ ...unanswered, requestFailure: null, timedOutAfterMs: 1000 }),
			'the assurance-stage press was unanswered within 1000 ms'],
		['L17c-7: a press whose request failed is written so', press(unanswered), 'the assurance-stage press was unanswered; a request failure is recorded']
	])('%s', (_title, signOff, said) => {
		expect(sectionOf(reported(STOPPED, pressed(signOff)), ROUNDS)).toStrictEqual([
			`- Unit ${DESIGN}, opening assessment ${ROUND}. Rejecting assessments: ${ROUND}, ${OTHER}.`,
			`  - lane sign-off 1: ${said}; no verified stage artifact is recorded.`]);
	});

	it.each<readonly [string, string, readonly Fields[]]>([
		['L17c-7: a stop with no round is written with its unit', DESIGN, [{ ...designLane, signOff: press(answered) }]],
		['L17c-7: a stop of no known unit is written as unidentified', 'unidentified', [{ ...designLane, signOff: press(answered) }, designLane]]
	])('%s', (_title, named, units) => {
		const rows = recording(['AssuranceAssessmentRequested', ROUND], ...earlierRound('asm_older'))(STOPPED);
		expect(sectionOf(reported(rows, laneOf(units)), '## Unlinked loop stage stops (D81)')).toStrictEqual([`- Unit ${named}, lane sign-off 1: ` +
			'the assurance-stage press was refused; the record does not show which rejected round it belongs to, so no round and no way back is inferred.']);
	});

	it('L17c-7: a finding with no recorded evidence is written without any, and a missing Historian review as unavailable', () => {
		const cites = { evidenceIds: ['art_never_recorded'] };
		const rows = allOf(onPayload(OBSERVED, cites), onState(RECURRENCE, cites), recording(DECIDED, part('not_run', STAGE_PART.HISTORIAN, 'not-run')),
			endedBefore(DECIDED))(RERUN);
		expect(sectionOf(reported(rows), ROUNDS)).toStrictEqual([...stageLines.slice(0, 5), '  - historical-assessment art_not_run not-run.', stageLines[5],
			'  - Historian assessment unavailable, —.', `  - KNOWN_FAILURE_RECURRENCE ${RECURRENCE}, on ${HISTORY}.`]);
	});

	it('L17c-7: a kept session is written under its unit or under its round, by its role', () => {
		const lane = laneOf([designLane], { retainedSessions: [{ role: 'executor', ownerId: DESIGN }, { role: 'hypothesizer', ownerId: ROUND }] });
		expect(sectionOf(reported(RERUN, lane), '## Retained sessions, by owner')).toStrictEqual(['| Role | Unit owner | Round owner |', '|---|---|---|',
			`| executor | ${DESIGN} | — |`, `| hypothesizer | — | ${ROUND} |`]);
	});

	it('L17c-7: a read of an earlier attempt is written with its unit, or as an unknown one, and another Undertaking’s is left out', () => {
		const read = { attemptKey: 'step#1', ordinal: 1, try: 2, readerUnitId: DESIGN, unitId: REQUIREMENTS, part: 1, parts: 3, outcome: 'SERVED',
			sha256: 'sha256:read', chars: 12 } as const;
		const report = reported({ ...RERUN, earlierAttemptReads: [read, { ...read, ordinal: 2, unitId: null, outcome: 'OUTSIDE' }, { ...read, readerUnitId: FOREIGN }] });
		expect(sectionOf(report, '## Earlier-attempt reads')).toStrictEqual([
			'- `pwu_design`, attempt `step#1`, read 1 (try 2): `pwu_requirements`, part 1 of 3, SERVED, sha256:read (12 characters)',
			'- `pwu_design`, attempt `step#1`, read 2 (try 2): unknown unit, part 1 of 3, OUTSIDE, sha256:read (12 characters)'
		]);
	});
});
