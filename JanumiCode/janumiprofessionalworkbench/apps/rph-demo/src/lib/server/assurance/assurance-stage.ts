// ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — design D74 to D76 with D85 and D87 (`REG-D-166` (3), (4), (5); `REG-D-167` (2), (4); the lead's ruling (B) on the
// stage's trigger) — THE ASSURANCE STAGE AT A REJECTED SIGN-OFF: what the page offers, and what one press does.
//
// ⭑ THE OFFER (`assuranceStageOffer`). On a unit in D71's rejected state — UNDER_ASSURANCE, its execution SUCCEEDED and its assurance REJECTED, a
// governing declared policy's latest verdict over it REJECTED — whose ROUND has no stage record yet; the round is named by its opening verdict, the
// first rejecting one in the sign-off's selection order (the lead's ruling on reading 2). Once per round; no rationale: it records no Decision and
// moves no state. ⛔ The sign-off is byte for byte as it was, and in package L17b1 the way back stays offered whether or not the stage has run ⭐ —
// until package L17b2, which offers no way back until the round's Historian assessment is recorded, and then the way its records offer (D73's rule,
// `execution/loop-rule.ts`; the lead's ruling 3).
// ⭑ ONE PRESS (`runAssuranceStage`), in the brief's order: the narrative's chapter (D76), then the Hypothesizer (D74, D87), then ⭐ the Historian (D73,
// D86; package L17b2, `historian-part.ts`), then — only on an open `KNOWN_FAILURE_RECURRENCE` observation recorded on the round, which the Historian
// records — the Unsticking Agent (D75). Each part recorded (`assurance-stage-records.ts`), a part that fails recorded as failing, refused or not run,
// with why, and the stage going on. ~~The Historian's assessment (D73, D86) is package L17b2's.~~
// ⭑ ⭐ ASKED ONCE MORE (`rerunHistorian`; the lead's ruling 7): where the round's rule says the Historian did not conclude, its part again — and the
// Unsticking Agent after it where its answer records a recurrence and the round has no step-back yet — the round held as a press holds it.
// ⭑ ⭐⭐ ONE DEFINITION, FOR D84'S DRIVER (`REG-D-189`; design D84 as amended 2026-11-21): the round's context (`roundContextOf`), each role's input
// (`chapterInputOf`, `hypothesizerInputOf`, `historianContextOf` with the Historian part's own `historianInputOf`) and the writer's and the
// Hypothesizer's parts (`chapterPart`, `diagnosisPart`) are functions the press calls in its order and the driver calls one at a time. ~~⛔ The
// Unsticking Agent's part stays this module's own (`stepBackPart`): the driver stops after the Historian.~~ ⭐ (L17b7c, design D101; `REG-D-211` (2),
// (3); the lead's §101 rulings Q4 and Q7) And the Unsticking Agent's, D84's fourth role: its context in a press (`stepBackContextOf`), its input
// (`stepBackInputOf`, the reads its part made, moved whole in their order) and its part (`stepBackPart`), which the press, the re-ask and the driver
// each call, the press's behaviour byte for byte; the driver stops after it.
// ⭑ ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2b — design D106 (1) (`REG-D-231` (1); `REG-F-677`) — EACH PRESS COUNTS ITS OWN ASK OF THE HISTORIAN: the stage
// and the re-ask each read the round's asks by the rule's one reader (`historianAsksOf`) before their parts and after them, under the round's hold; where
// they did not grow by exactly one, the outcome carries why (`askNotCounted`), and the page answers the press as refused. ⛔ Never in `refusedBecause`,
// which says nothing ran.
import type { ActorReference, RecordModelExchangePayload } from '@janumipwb/rph-contracts';
import { listByType, listExecutionPlans, listPwus, type EngineHandle } from '@janumipwb/rph-engine';
import { replacementCandidates } from '@janumipwb/rph-projections';
import { acceptedWorkFile } from '@janumipwb/rph-application';
import type { ArtifactStore } from '@janumipwb/rph-ports';
import { agyPrintWithModel } from './agy-cli.js';
import { captureTry, createExchangeSink } from './exchange-capture.js';
import { recordExchanges } from './exchange-recorder.js';
// ⭐ The lead's ruling (k) on the review's fifth re-check — the one describer of a thrown value, which cannot throw: the narrative writer's failure and
// the shared workspace's describe through it, so each is its part's, whatever value is thrown.
import { describedThrow } from '../described-throw.js';
import { refusalMessage, selectReviewer } from './reviewer-selection.js';
import { assuranceModel, devinPrint } from '../tools/devin-reviewer.js';
import { isToolInvocationResult, type ToolInvocationResult } from '../tools/backing-tool.js';
import { governedToolCallReport } from '../tools/observed-tool-calls.js';
import { admittedViewRef, readDeliverableView } from '../execution/deliverable-view.js';
// ⭐ L17b7c (D101) — ~~`import type { ExecutorSelection } from '../execution/executor-selection.js';`~~: and the runnable selection the step-back's input
// carries once its executor is checked.
import type { ExecutorSelection, RunnableExecutorSelection } from '../execution/executor-selection.js';
import type { ExecutorSessionPlace, ProducerSession, ProducerSessionContext } from '../execution/producer-session.js';
import { rejectingVerdictFindings } from '../execution/rejected-rerun.js';
import { reachUnitsOf } from '../execution/send-back.js';
import type { UndertakingSandbox } from '../execution/workspace-host.js';
import {
	// ⭐ L17c-2b (design D106 (1)) — the round's asks of the Historian by the rule's one reader, which each press reads before its parts and after them.
	historianAsksOf,
	recordStagePart,
	STAGE_PART,
	stageJsonOf,
	stageRecordsIn,
	type StagePart,
	type StagePartStatus,
	type StageRecord,
	type StageStep
} from './assurance-stage-records.js';
// ⭐ L17c-2b (design D106 (1)) — and the check's one definition: whether a press added exactly one ask, and why not.
import { historianAskCountRefusal } from './assurance-stage-rows.js';
import { readDiagnosis, hypothesizerPrompt, type HypothesizerCandidate } from './hypothesizer.js';
import {
	chapterRecordsOf,
	checkNarrativeChapter,
	narrativeChapterPrompt,
	standInChapter,
	type ChapterRecord,
	type ChapterStatement
} from './narrative-chapter.js';
import { runStageHelper } from './stage-helper-run.js';
import { readStepBack, unstickingPrompt } from './unsticking-agent.js';
import { HISTORIAN_POLICY_ID, KNOWN_FAILURE_RECURRENCE, NARRATIVE_WRITER_INVOKER, REPLAY_RUNS_NO_STAGE } from './assurance-stage-roles.js';
// ⭐ L17b7 (Q11) — ~~`import { recordFilePath, recordRowsOf, renderUnitConversation, unitConversationOf } from '../execution/earlier-attempt-record.js';`~~:
// and the renderer's reading of an executor exchange, shared.
import { isExecutorExchangeOf, recordFilePath, recordRowsOf, renderUnitConversation, unitConversationOf } from '../execution/earlier-attempt-record.js';
// ⭐⭐ Package L17b2 — design D73, D86 — the Historian's part, third in the stage (`historian-part.ts`); its seams' types; and the round's rule (D73's).
import { historianPart, type HistorianPartContext, type HistorianPartOutcome } from './historian-part.js';
// ⭐ L17b6 (D94) — ~~`import type { HistorianExec, HistorianVersionOf } from '../tools/devin-historian.js';`~~: the Historian's program is its ACP child's.
import type { HistorianSpawn, HistorianVersionOf } from '../tools/devin-historian.js';
import { wayBackOffer, type StageReaders } from '../execution/loop-rule.js';

// ⭐ L17b2 — `HISTORIAN_POLICY_ID`, `KNOWN_FAILURE_RECURRENCE` and `REPLAY_RUNS_NO_STAGE` moved, their words as they were, to the leaf
// `assurance-stage-roles.ts`, so the Historian's part reads them with no import cycle; re-exported here for every reader of this module.
export { HISTORIAN_POLICY_ID, KNOWN_FAILURE_RECURRENCE, REPLAY_RUNS_NO_STAGE };

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

/** ⭐ What the page offers: the round, by its opening verdict, and the rejecting verdicts. */
export interface AssuranceStageOffer {
	readonly roundId: string;
	readonly rejected: readonly { readonly policyId: string; readonly assessmentId: string }[];
}

/** ⭐⭐ THE OFFER, read from the record (see the header). */
export function assuranceStageOffer(engine: EngineHandle, pwuId: string): AssuranceStageOffer | { readonly refusedBecause: string } {
	const unit = engine.loadObject(pwuId)?.state as { workLifecycleState?: unknown; executionState?: unknown; assuranceState?: unknown } | undefined;
	if (unit?.workLifecycleState !== 'UNDER_ASSURANCE' || unit.executionState !== 'SUCCEEDED' || unit.assuranceState !== 'REJECTED')
		return {
			refusedBecause:
				`the unit is ${str(unit?.workLifecycleState) || 'unknown'} with its execution ${str(unit?.executionState) || 'unknown'} and its assurance ` +
				`${str(unit?.assuranceState) || 'unknown'}; the assurance stage runs on a unit its declared reviews rejected at its sign-off (UNDER_ASSURANCE, ` +
				'SUCCEEDED, REJECTED) (REG-D-166 (3); design D74 to D76)'
		};
	const { rejected } = rejectingVerdictFindings(engine, pwuId);
	if (rejected.length === 0)
		return {
			refusedBecause:
				'no governing declared policy of this unit holds a REJECTED verdict over it, so there is no rejection for the assurance stage to answer (REG-D-166 (3))'
		};
	const roundId = rejected[0]!.assessmentId;
	const ran = stageRecordsIn(engine).find((r) => r.roundId === roundId && r.part === STAGE_PART.CHAPTER);
	if (ran !== undefined)
		return { refusedBecause: `the assurance stage has run for this round (${roundId}): its chapter is ${ran.artifactId}, and a round has one stage` };
	return { roundId, rejected: rejected.map((v) => ({ policyId: v.policyId, assessmentId: v.assessmentId })) };
}

/** What a press needs from its caller. */
export interface AssuranceStageDeps {
	readonly engine: EngineHandle;
	readonly store: ArtifactStore;
	readonly tenantPrefix: string;
	readonly newId: (prefix: string) => string;
	readonly now: () => string;
	readonly runSteps: (steps: readonly StageStep[]) => string | null;
	readonly dispatchExchange: (payload: RecordModelExchangePayload, aggregateId: string) => { status: string };
	readonly testMode: boolean;
	/** The executor's selection, which the helpers run on. */
	readonly executor: ExecutorSelection;
	/** The Undertaking's sandbox: its shared workspace, which the helpers copy. */
	readonly sandboxOf: (undertakingId: string) => UndertakingSandbox;
	/** `<D>.sessions`, or undefined. */
	readonly sessionsRoot: string | undefined;
	/** ⭐ Reading 13's seam: a transport in place of the selected reviewer's — never over a refused selection or a replay. */
	readonly writerPrint?: (prompt: string) => Promise<string | ToolInvocationResult>;
	readonly openPi?: (context: ProducerSessionContext, modelId: string, place: ExecutorSessionPlace) => Promise<ProducerSession>;
	/**
	 * ⭐ L17b2 (the lead's ruling 6) — the Historian's program and devin's version, as a test's seam: a stand-in of ~~`DevinExec`~~ ⭐ (L17b6, D94) its ACP
	 * child's spawn (`HistorianSpawn`), in `writerPrint`'s form — never over a refused selection or a replay (`historian-part.ts`). ⭐ L17b6 —
	 * ~~`readonly historianExec?: HistorianExec;`~~
	 */
	readonly historianSpawn?: HistorianSpawn;
	readonly historianVersionOf?: HistorianVersionOf;
	/** ⭐ L17b2 — the batch the Historian's assessment is issued in, under the reviewer's credential, where the page hands one; else `runSteps`. */
	readonly runReviewerSteps?: (steps: readonly StageStep[]) => string | null;
}

/** One part's outcome. */
export interface StagePartOutcome {
	readonly part: StagePart;
	readonly status: StagePartStatus;
	readonly artifactId?: string;
	readonly why?: string;
}

export interface AssuranceStageOutcome {
	readonly roundId: string;
	readonly parts: readonly StagePartOutcome[];
	/**
	 * ⭐⭐ L17c-2b (design D106 (1)) — why the press's ask of the Historian was not counted once (`askCountedOf`); absent where it was. ⛔ Never in
	 * `refusedBecause`: the press's parts ran.
	 */
	readonly askNotCounted?: string;
}

/** The index of the first event of `aggregateId` in the log, or -1. */
function firstEventOf(engine: EngineHandle, aggregateId: string): number {
	return engine.readAllEvents().findIndex((e) => e.aggregateId === aggregateId);
}

/** ⭐ D76 — the Undertaking's chapters so far, in order, each read back: its artifact, whether it failed its check, and its statements. */
async function chaptersOf(
	engine: EngineHandle,
	store: ArtifactStore,
	undertakingId: string
): Promise<{ readonly id: string; readonly failing: boolean; readonly statements: readonly ChapterStatement[] }[]> {
	const out: { id: string; failing: boolean; statements: ChapterStatement[] }[] = [];
	for (const r of stageRecordsIn(engine).filter((x) => x.part === STAGE_PART.CHAPTER && x.undertakingId === undertakingId)) {
		const json = r.status === 'recorded' ? await stageJsonOf(store, r) : undefined;
		const statements = (Array.isArray(json?.statements) ? json.statements : []).map((s) => {
			const o = (typeof s === 'object' && s !== null ? s : {}) as { text?: unknown; cites?: unknown };
			return { text: str(o.text), cites: Array.isArray(o.cites) ? o.cites.filter((c): c is string => typeof c === 'string') : [] };
		});
		out.push({ id: r.artifactId, failing: r.status !== 'recorded' || json === undefined, statements });
	}
	return out;
}

/** The writer's call: the selected reviewer's own transport, once (D76), or why none ran. */
async function writeChapter(
	prompt: string,
	standIn: () => string,
	deps: AssuranceStageDeps
): Promise<
	| { readonly ran: false; readonly why: string }
	| { readonly ran: true; readonly answer: string; readonly raw: string; readonly producer: { modelId: string; providerId: string }; readonly failure?: string; readonly recorded: boolean; readonly observation?: ToolInvocationResult['observedToolCalls'] }
> {
	const selected = selectReviewer({ testMode: deps.testMode });
	if (selected.kind === 'REFUSED') return { ran: false, why: `the narrative writer runs on the selected reviewer, and none can run: ${refusalMessage(selected)}` };
	if (selected.kind === 'REPLAY') return { ran: false, why: REPLAY_RUNS_NO_STAGE };
	// ⛔ Reading 13 — the stand-in writer only where the selected reviewer is the stand-in; and no exchange, since nothing was called.
	if (deps.writerPrint === undefined && selected.kind === 'STAND_IN') {
		const answer = standIn();
		return { ran: true, answer, raw: answer, producer: { modelId: 'stand-in-writer', providerId: 'workbench' }, recorded: false };
	}
	let configured: { modelId: string; providerId: string };
	if (selected.kind === 'DEVIN') configured = { modelId: assuranceModel(), providerId: 'devin' };
	else if (selected.kind === 'AGY') configured = { modelId: selected.modelId, providerId: 'google' };
	else configured = { modelId: 'injected-writer', providerId: 'test' };
	try {
		let returned: string | ToolInvocationResult;
		if (deps.writerPrint !== undefined) returned = await deps.writerPrint(prompt);
		else if (selected.kind === 'DEVIN') returned = await devinPrint(prompt);
		else returned = await agyPrintWithModel(prompt, configured.modelId);
		if (isToolInvocationResult(returned))
			return {
				ran: true,
				answer: returned.answer.arrived ? returned.answer.text : '',
				raw: returned.rawOutput,
				producer: { modelId: returned.producer.modelId, providerId: returned.producer.providerId },
				recorded: true,
				observation: returned.observedToolCalls
			};
		return { ran: true, answer: returned, raw: returned, producer: configured, recorded: true };
	} catch (e) {
		return { ran: true, answer: '', raw: '', producer: configured, failure: describedThrow(e), recorded: true };
	}
}

/**
 * ⭐ D74 — THE FILES A UNIT'S RECORDED WORK CHANGED: the view its last successful completion admitted (`admittedViewRef`, `readDeliverableView`), each
 * path with its change; none where no completion points at a view or the view cannot be read back whole.
 */
async function changedFilesOf(engine: EngineHandle, store: ArtifactStore, pwuId: string): Promise<string[]> {
	const plans = new Set(listExecutionPlans(engine).filter((p) => p.state.workUnitId === pwuId).map((p) => p.id));
	const last = engine
		.readAllEvents()
		.filter((e) => e.eventType === 'ExecutionStepSucceeded' && plans.has(e.aggregateId))
		.at(-1);
	const at = admittedViewRef(((last?.payload ?? {}) as { structuredResult?: unknown }).structuredResult, []);
	if (!at.ok || at.ref === undefined) return [];
	const read = await readDeliverableView(store, at.ref);
	return read.ok ? read.view.deliverable.files.map((f) => `${f.path} (${f.change})`) : [];
}

/** ⭐ D74 — the candidates: the rejected unit and the units whose work its work used (D72), each as the Hypothesizer is shown it. */
async function candidatesOf(engine: EngineHandle, store: ArtifactStore, pwuId: string, undertakingId: string): Promise<HypothesizerCandidate[]> {
	const ids = [pwuId, ...replacementCandidates(reachUnitsOf(engine, undertakingId), pwuId)];
	const accepted = new Set(['SATISFIED', 'RECOMPOSED', 'BASELINED']);
	const out: HypothesizerCandidate[] = [];
	for (const id of ids) {
		const unit = (engine.loadObject(id)?.state ?? {}) as Record<string, unknown>;
		const type = (engine.loadObject(str(unit.pwuTypeId))?.state ?? {}) as Record<string, unknown>;
		out.push({
			id,
			title: str(unit.title) || id,
			purpose: str(type.purpose),
			completionRule: str(type.completionRule),
			...(accepted.has(str(unit.workLifecycleState)) ? { acceptedWorkFile: acceptedWorkFile(str(unit.title), id) } : {}),
			changedFiles: await changedFilesOf(engine, store, id)
		});
	}
	return out;
}

/**
 * ⭐ D75 — the round's open recurrences: open `KNOWN_FAILURE_RECURRENCE` observations over the unit, recorded after the round's opening verdict. ⭐ L17b2
 * (ruling 10) — each with the earlier records it cites (`evidenceIds`), from which the units it names are read (`recurrenceSubjectsOf`).
 */
export function openRecurrencesOf(
	engine: EngineHandle,
	pwuId: string,
	roundId: string
): { readonly id: string; readonly statement: string; readonly evidenceIds: readonly string[] }[] {
	const events = engine.readAllEvents();
	const roundAt = events.findLastIndex((e) => e.aggregateId === roundId && e.eventType === 'AssuranceAssessmentCompleted');
	return listByType(engine, 'ASSURANCE_OBSERVATION')
		.filter((o) => o.state.findingCode === KNOWN_FAILURE_RECURRENCE && o.state.disposition === 'OPEN')
		.filter((o) => Array.isArray(o.state.subjectObjectIds) && o.state.subjectObjectIds.includes(pwuId))
		.filter((o) => events.findIndex((e) => e.aggregateId === o.id) > roundAt)
		.map((o) => ({
			id: o.id,
			statement: str(o.state.statement),
			evidenceIds: Array.isArray(o.state.evidenceIds) ? o.state.evidenceIds.filter((x): x is string => typeof x === 'string') : []
		}));
}

/** ⭐ The independent review's defect 5 — the rounds whose stage a press of this process is running now (`runAssuranceStage`). */
const STAGES_RUNNING = new Set<string>();

/** ⭐ The independent review's defect 5 — why a second press of a round is refused while its stage runs. */
export function stageRunningRefusal(roundId: string): string {
	return `the assurance stage of this round (${roundId}) is running now: one press per round at a time, and this one is refused rather than run beside it`;
}

/**
 * ⭐ L17b2, after the independent review of the committed code (Codex's L17B2C-A01; the lead's r26 (1)(a), r26a) — WHETHER THIS PROCESS RUNS THE ROUND'S
 * STAGE, OR ITS HISTORIAN'S RE-ASK, NOW: the hold above, read and never handed out, as the round's rule reads it (`wayBackOffer`), so that no way back is
 * offered, and neither recovery act is taken, while a step-back the stage brings may yet be recorded. ⚠ This process's hold alone, as the hold is.
 */
export function stageIsRunning(roundId: string): boolean {
	return STAGES_RUNNING.has(roundId);
}

/**
 * ⭐ L17b2 (Codex's L17B2C-A01; the lead's r26 (1), r26a) — WHAT THE ROUND'S RULE READS OF THE STAGE (`StageReaders`): this process's hold, and the round's
 * open recurrences as the stage and its re-ask read them. One pair, handed to `wayBackOffer` by the page's `load`, by D71's and D72's acts and by the
 * re-ask alike, so that each reads the round the same way (§16 (4)).
 */
export const WAY_BACK_STAGE_READERS: StageReaders = { isRunning: stageIsRunning, openRecurrences: openRecurrencesOf };

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2b — design D106 (1) (`REG-D-231` (1)) — A PRESS'S OUTCOME, ITS ASK OF THE HISTORIAN COUNTED: as its parts left it
 * where the round's asks grew by exactly one; otherwise carrying why (`askNotCounted`) — the check's words (`historianAskCountRefusal`), then the status
 * the Historian part asked its record to have and its why, so a refused `recorded` record reads "to be recorded as recorded: its record was refused: …".
 * The parts are unchanged. ⭑ Each press's parts hold its Historian part, which has a why wherever its ask was not counted once: a part with no why is a
 * `recorded` record kept, which names its assessment, and the round's rule counts it once.
 */
function askCountedOf(done: AssuranceStageOutcome, before: number, after: number): AssuranceStageOutcome {
	const refusal = historianAskCountRefusal(before, after);
	if (refusal === null) return done;
	const asked = done.parts.find((p) => p.part === STAGE_PART.HISTORIAN);
	return { ...done, askNotCounted: `${refusal}; the Historian part, to be recorded as ${asked?.status}: ${asked?.why}` };
}

/**
 * ⭐⭐ ONE PRESS OF THE ASSURANCE STAGE (see the header). ⛔ Refused, before anything runs or is recorded, where the offer refuses. ⭐ The independent
 * review's defect 5 — AND WHILE A PRESS OF THE SAME ROUND RUNS: the offer reads only a recorded chapter, and a press awaits its writer before it
 * records one, so two presses at once would both pass it, run two stages, and the second would remove the first's live copy as a leftover. The round
 * is held from the offer's check — in the same turn of this process's event loop, before any await — to the press's end. ⚠ This process's hold
 * alone: one server serves one store.
 */
export async function runAssuranceStage(
	pwuId: string,
	deps: AssuranceStageDeps
): Promise<AssuranceStageOutcome | { readonly refusedBecause: string }> {
	const offer = assuranceStageOffer(deps.engine, pwuId);
	if ('refusedBecause' in offer) return offer;
	if (STAGES_RUNNING.has(offer.roundId)) return { refusedBecause: stageRunningRefusal(offer.roundId) };
	STAGES_RUNNING.add(offer.roundId);
	try {
		// ⭐⭐ L17c-2b (design D106 (1)) — ~~`return await stageOfRound(pwuId, offer, deps);`~~: the round's asks of the Historian read before the press's parts
		// and after them, under the round's hold, and the outcome carrying why where they did not grow by exactly one (`askCountedOf`).
		const before = historianAsksOf(deps.engine, offer.roundId).length;
		const done = await stageOfRound(pwuId, offer, deps);
		return askCountedOf(done, before, historianAsksOf(deps.engine, offer.roundId).length);
	} finally {
		STAGES_RUNNING.delete(offer.roundId);
	}
}


/**
 * ⭐⭐ `JAN-EXEC` Phase 7 — design D84 (`REG-D-189`; `d84/d84-facts.md` §3.1; the lead's rulings r1) — ONE ROUND'S CONTEXT, as each part of the
 * stage reads it: its deps, its unit and Undertaking, its round and its two recorders, and the parts recorded so far. Built once for a press
 * (`stageOfRound`) and, by D84's measurement driver, once for each part it runs: the same reads, so the driver's part is the stage's part.
 */
export interface RoundContext {
	readonly deps: AssuranceStageDeps;
	readonly engine: EngineHandle;
	readonly store: ArtifactStore;
	readonly pwuId: string;
	readonly unit: Record<string, unknown>;
	readonly undertakingId: string;
	readonly undertaking: Record<string, unknown>;
	readonly roundId: string;
	readonly roundVersion: number;
	readonly parts: StagePartOutcome[];
	readonly record: ReturnType<typeof partRecordersOf>['record'];
	readonly helperNotRun: ReturnType<typeof partRecordersOf>['helperNotRun'];
}

/** ⭐ D84 — the round's context (`RoundContext`): the reads a press of the round opens with, as `stageOfRound` made them. */
export function roundContextOf(pwuId: string, roundId: string, deps: AssuranceStageDeps): RoundContext {
	const { engine, store } = deps;
	const unit = (engine.loadObject(pwuId)?.state ?? {}) as Record<string, unknown>;
	const undertakingId = str(unit.undertakingId);
	const undertaking = (engine.loadObject(undertakingId)?.state ?? {}) as Record<string, unknown>;
	const roundVersion = Number(engine.loadObject(roundId)?.semanticVersion ?? 1);
	const parts: StagePartOutcome[] = [];
	// ⭐ L17b2 — the round's two recorders, now one form the stage and the Historian's re-ask share (`partRecordersOf`), their text as it was here.
	const { record, helperNotRun } = partRecordersOf(deps, { pwuId, roundId, undertakingId });
	return { deps, engine, store, pwuId, unit, undertakingId, undertaking, roundId, roundVersion, parts, record, helperNotRun };
}

/** ⭐ D84 — one chapter of the narrative so far, as `chaptersOf` reads it back. */
export type NarrativeChapter = Awaited<ReturnType<typeof chaptersOf>>[number];

/** ⭐ D84 — what the narrative writer is given (D76): the chapter's number, the records since the last chapter, the chapter before it, its prompt. */
export interface ChapterInput {
	readonly number: number;
	readonly records: readonly ChapterRecord[];
	readonly previous: NarrativeChapter | undefined;
	readonly prompt: string;
}

/**
 * ⭐⭐ D84 — THE WRITER'S INPUT, ONE DEFINITION: the chapter's records and its prompt, read from the record as the stage reads them before its writer's
 * call. The stage (`stageOfRound`) and D84's driver both call this, so what the driver shows the sponsor is what the stage sends.
 */
export async function chapterInputOf(round: RoundContext): Promise<ChapterInput> {
	const { engine, store, undertakingId, undertaking } = round;
	// ── 1. THE CHAPTER (D76): first, from the records since the last chapter.
	const before = stageRecordsIn(engine).filter((r) => r.part === STAGE_PART.CHAPTER && r.undertakingId === undertakingId);
	const previousRecord = before.at(-1);
	const records = await chapterRecordsOf(engine, store, undertakingId, previousRecord ? firstEventOf(engine, previousRecord.artifactId) : -1);
	const previousChapters = await chaptersOf(engine, store, undertakingId);
	const previous = previousChapters.at(-1);
	const number = before.length + 1;
	const prompt = narrativeChapterPrompt({
		number,
		undertaking: { objective: str(undertaking.objective), intendedOutputProduct: str(undertaking.intendedOutputProduct) },
		previous,
		records
	});
	return { number, records, previous, prompt };
}

/** ⭐⭐ D84 — THE CHAPTER'S PART (D76), first in the stage: the writer called once, its exchange and its record, its outcome added to the round's parts. */
export async function chapterPart(round: RoundContext, input: ChapterInput): Promise<void> {
	const { deps, store, roundId, roundVersion, parts, record } = round;
	const { number, records, previous, prompt } = input;
	// ⭐⭐ L17b4 — design D93 (`REG-F-686`) — THE WRITER'S EXCHANGE TIMED AROUND ITS CALL, as the helpers' (`stage-helper-run.ts`) and the Historian's
	// (`historian-part.ts`) are: its request stamped before `writeChapter`, its response after it. ⛔ Both were stamped after it (below), so its record gave
	// no time: in D84's copy it was the only exchange of 2,577 whose two times were equal, though its call ran 69.6 s.
	const requestedAt = deps.now();
	const written = await writeChapter(prompt, () => standInChapter(number, records, previous?.id ?? null), deps);
	const respondedAt = deps.now();
	if (!written.ran) parts.push(await record(STAGE_PART.CHAPTER, 'not-run', JSON.stringify({ notRun: written.why }), [written.why]));
	else {
		if (written.recorded) {
			const sink = createExchangeSink();
			const arrived = written.answer.trim() !== '';
			const checked = checkNarrativeChapter(written.answer, new Set(records.map((r) => r.id)));
			await captureTry({
				store,
				sink,
				tenantPrefix: deps.tenantPrefix,
				exchangeId: deps.newId('exch'),
				role: 'initial',
				model: written.producer,
				prompt,
				rawOutput: written.raw,
				disposition: arrived ? 'accepted' : 'no-response',
				attemptOrdinal: 1,
				// ⭐ L17b4 (D93; REG-F-686) — ~~`requestedAt: deps.now(),`~~ ~~`respondedAt: deps.now(),`~~, both taken after the call: the two stamps above.
				requestedAt,
				respondedAt,
				parseOutcome: arrived
					? { outcome: checked.failures.length === 0 ? 'PARSED' : 'JSON_PARSE_FAILED', detail: checked.failures.join('; ') || 'the chapter passed its check' }
					: { outcome: written.failure ? 'NOT_ATTEMPTED' : 'EMPTY_RESPONSE', detail: written.failure ?? 'the writer returned no answer' },
				workProductDerivation: { relation: 'NO_WORK_PRODUCT_EXPECTED', reason: 'A narrative chapter of the loop (design D76): an account of the record, never work product.' },
				observedToolCalls: governedToolCallReport(
					written.observation ?? { canObserve: false, reason: 'The narrative writer’s transport reports nothing about tool calls.' }
				)
			});
			recordExchanges(deps.dispatchExchange, sink.drain(), {
				runToken: deps.newId('stagerun'),
				plane: 'ASSURANCE',
				invokerId: NARRATIVE_WRITER_INVOKER,
				assurancePolicyId: HISTORIAN_POLICY_ID,
				subjectObjectId: roundId,
				subjectObjectType: 'ASSURANCE_ASSESSMENT',
				subjectSemanticVersion: roundVersion,
				newId: deps.newId
			});
		}
		const checked = checkNarrativeChapter(written.answer, new Set(records.map((r) => r.id)));
		const failures = written.failure !== undefined ? [`the writer's call failed: ${written.failure}`] : checked.failures;
		parts.push(
			await record(STAGE_PART.CHAPTER, failures.length === 0 ? 'recorded' : 'failing', written.answer || JSON.stringify({ noAnswer: true }), failures, {
				actorId: `model:${written.producer.modelId}`,
				actorType: 'AGENT',
				displayName: 'Narrative writer'
			})
		);
	}
}

/**
 * ⭐ D84 — what the Hypothesizer is given (D74, D87, D89), and what the Historian shares with it: the executor, the narrative so far, the candidates,
 * the failed criteria, the shared workspace and the recorded conversations — and the Hypothesizer's prompt.
 */
export interface HypothesizerInput {
	readonly executor: ExecutorSelection;
	readonly narrative: readonly NarrativeChapter[];
	readonly candidates: readonly HypothesizerCandidate[];
	readonly candidateIds: ReadonlySet<string>;
	readonly findings: readonly { readonly code: string; readonly statement: string }[];
	readonly shared: ReturnType<typeof sharedWorkspaceOf>;
	readonly conversations: Awaited<ReturnType<typeof recordFilesOf>>;
	readonly prompt: string;
}

/**
 * ⭐⭐ D84 — THE HYPOTHESIZER'S INPUT, ONE DEFINITION: its prompt, its candidates and the conversation files its copy is given, read as the stage reads
 * them after the chapter. The stage and D84's driver both call this; the Historian's context is built from the same reading (`historianContextOf`).
 */
export async function hypothesizerInputOf(round: RoundContext): Promise<HypothesizerInput> {
	const { deps, engine, store, pwuId, unit, undertakingId } = round;
	// ── 2. THE HYPOTHESIZER (D74, D87): in a copy of the shared workspace, its hashes compared.
	const executor = deps.executor;
	const narrative = await chaptersOf(engine, store, undertakingId);
	const candidates = await candidatesOf(engine, store, pwuId, undertakingId);
	const candidateIds = new Set(candidates.map((c) => c.id));
	const { findings } = rejectingVerdictFindings(engine, pwuId);
	const shared = sharedWorkspaceOf(deps, undertakingId);
	// ⭐ L17b2 (D89; ruling 9) — the recorded conversations of the rejected unit and of each candidate, rendered once for both the Hypothesizer and the
	// Historian, so the two are given the same files, the same bytes, by construction.
	const conversations = await recordFilesOf(engine, store, deps.tenantPrefix, candidates.map((c) => c.id));
	// ⭐ D84 — the prompt built here, beside the reads it is built from: it was built inside the helper's call, and building it first changes nothing in it.
	const prompt = hypothesizerPrompt({ rejectedUnit: { id: pwuId, title: str(unit.title) }, failedCriteria: findings, candidates, narrative, recordFiles: conversations.named });
	return { executor, narrative, candidates, candidateIds, findings, shared, conversations, prompt };
}

/** ⭐⭐ D84 — THE HYPOTHESIZER'S PART (D74, D87), second in the stage: its one turn in a copy of the shared workspace, read and recorded. */
export async function diagnosisPart(round: RoundContext, input: HypothesizerInput): Promise<void> {
	const { deps, undertakingId, roundId, roundVersion, parts, record, helperNotRun } = round;
	const { executor, candidateIds, shared, conversations, prompt } = input;
	if (executor.kind === 'REFUSED')
		parts.push(await record(STAGE_PART.DIAGNOSIS, 'not-run', JSON.stringify({ notRun: executor.reason }), [`no executor can run: ${executor.reason}`]));
	else if (!shared.ok) parts.push(await record(STAGE_PART.DIAGNOSIS, 'not-run', JSON.stringify({ notRun: shared.why }), [shared.why]));
	else {
		// ⭐ The independent review's defect 4, and its re-check (E) — a helper's failure anywhere, its session's close included, is returned as that
		// part's (`runStageHelper`), and the stage goes on.
		const hypothesizerRecords = conversations;
		const helper = await runStageHelper(
			{
				role: 'hypothesizer',
				roundId,
				roundVersion,
				undertakingId,
				shared: shared.workspace,
				executor,
				// ⭐ D84 — ~~`hypothesizerPrompt({ …, recordFiles: hypothesizerRecords.named })`~~: the prompt `hypothesizerInputOf` built, the same call.
				prompt,
				// ⭐ Package L17b3 (D89; `REG-D-173` (5)) — the recorded conversations of the rejected unit and of each candidate, in its copy.
				recordFiles: hypothesizerRecords.files,
				parse: (a) => {
					const r = readDiagnosis(a, candidateIds, []);
					return r.ok ? { outcome: 'PARSED', detail: 'read as a diagnosis' } : { outcome: 'JSON_PARSE_FAILED', detail: r.why };
				}
			},
			{ ...deps, openPi: deps.openPi }
		);
		if (!helper.ran) parts.push(await helperNotRun(STAGE_PART.DIAGNOSIS, helper));
		else {
			const read = readDiagnosis(helper.answer, candidateIds, helper.capturedArgv);
			const limitations = [...helper.limitations];
			let status: StagePartStatus = 'recorded';
			if (helper.sharedChanged.length > 0) {
				status = 'refused';
				limitations.push(`the shared workspace changed while it ran (${helper.sharedChanged.join(', ')}), so its diagnosis is refused (design D74)`);
			}
			if (!read.ok) {
				status = status === 'refused' ? status : 'failing';
				limitations.push(`its answer was not read: ${read.why}`);
			} else {
				if (read.diagnosis.refusedBecause !== undefined) {
					status = 'refused';
					limitations.push(`its diagnosis is refused: ${read.diagnosis.refusedBecause}`);
				}
				limitations.push(...read.diagnosis.findings);
			}
			parts.push(
				await record(
					STAGE_PART.DIAGNOSIS,
					status,
					helper.answer || JSON.stringify({ noAnswer: true }),
					limitations,
					{
						actorId: `model:${helper.producer.modelId}`,
						actorType: 'AGENT',
						displayName: 'Hypothesizer'
					},
					// ⭐ L17b2 (D73's rule) — the unit it names, in its evidence too, so the round's rule reads it at once (`wayBackOffer`).
					read.ok ? { named: read.diagnosis.named } : {}
				)
			);
		}
	}
}

/**
 * ⭐⭐ D84 — THE HISTORIAN'S CONTEXT (D73, D86, D89), from its round and the Hypothesizer's reading: the narrative, the failed criteria, the shared
 * workspace and the very conversation files the Hypothesizer was given, and this sign-off's rejecting verdicts read as the part begins. The stage and
 * D84's driver both build it here; what the Historian is shown is then read from it by `historianInputOf`.
 */
export function historianContextOf(round: RoundContext, input: HypothesizerInput): HistorianPartContext {
	const { deps, engine, record, pwuId, unit, undertakingId, roundId, roundVersion } = round;
	return {
		deps,
		record,
		pwuId,
		unitTitle: str(unit.title),
		undertakingId,
		roundId,
		roundVersion,
		shared: input.shared,
		narrative: input.narrative,
		failedCriteria: input.findings,
		rejectingVerdictIds: rejectingVerdictFindings(engine, pwuId).rejected.map((v) => v.assessmentId),
		// ⭐ D89 — the recorded conversations of the rejected unit and of each candidate: the Hypothesizer's very files.
		conversations: input.conversations,
		// ⭐ L17b7 (D96) — the stage's own readers of the round, for the loop rule's reading of it (`historianInputOf`).
		stageReaders: WAY_BACK_STAGE_READERS
	};
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b7c — design D101 (`REG-D-211` (2), (3); the lead's §101 ruling Q7; `l17b4-facts.md` §100.3) — THE UNSTICKING
 * AGENT'S CONTEXT IN A PRESS, from its round and the Hypothesizer's reading: the round's values, and the executor and shared workspace the Hypothesizer's
 * input read, as the press handed them to the step-back part before. The press and D84's driver both build it here, as `historianContextOf`; the re-ask
 * builds its own, its executor and shared workspace its own, as before.
 */
export function stepBackContextOf(round: RoundContext, input: HypothesizerInput): StepBackContext {
	const { deps, engine, store, pwuId, roundId, roundVersion, undertakingId, unit, parts, record, helperNotRun } = round;
	return { deps, engine, store, pwuId, roundId, roundVersion, undertakingId, unit, executor: input.executor, shared: input.shared, parts, record, helperNotRun };
}

/**
 * One press's parts, in order, for the round its offer named (`runAssuranceStage`). ⭐ D84 — each part one function, which D84's driver runs alone, one
 * at a time, its order and its reads as they were here.
 */
async function stageOfRound(pwuId: string, offer: AssuranceStageOffer, deps: AssuranceStageDeps): Promise<AssuranceStageOutcome> {
	const round = roundContextOf(pwuId, offer.roundId, deps);
	// ⭐ L17b7c (D101) — ~~`const { engine, store, undertakingId, unit, roundId, roundVersion, parts, record, helperNotRun } = round;`~~: the step-back's
	// context is built from the round whole (`stepBackContextOf`).
	const { roundId, parts } = round;

	// ── 1. THE CHAPTER (D76): first, from the records since the last chapter (`chapterInputOf`, `chapterPart`).
	await chapterPart(round, await chapterInputOf(round));

	// ── 2. THE HYPOTHESIZER (D74, D87): in a copy of the shared workspace, its hashes compared (`hypothesizerInputOf`, `diagnosisPart`).
	const helperInput = await hypothesizerInputOf(round);
	await diagnosisPart(round, helperInput);

	// ── ⭐⭐ 3. THE HISTORIAN (D73, D86; package L17b2): third — its assessment of the rejected unit under `pol_historical_consistency`, beside the
	// declared reviews and never folded into them; its recurrence, where it records one, brings the Unsticking Agent below.
	parts.push(await historianPart(historianContextOf(round, helperInput)));

	// ── 4. THE UNSTICKING AGENT (D75): ⭐ its block moved, ~~its text whole, into `stepBackPart`~~ ⭐ (L17b7c, D101) its reads into `stepBackInputOf` and the
	// rest into `stepBackPart`, which the Historian's re-ask runs too (reading 6).
	// ⭐ L17b7c (design D101; the lead's §101 ruling Q7) — ~~`const { executor, shared } = helperInput;`~~ ~~`await stepBackPart({ deps, engine, store, pwuId,
	// roundId, roundVersion, undertakingId, unit, executor, shared, parts, record, helperNotRun });`~~: its context from the round and the Hypothesizer's
	// input, its executor and shared workspace as before (`stepBackContextOf`); its input read by the one function D84's driver calls too; then the part.
	const stepBack = stepBackContextOf(round, helperInput);
	await stepBackPart(stepBack, await stepBackInputOf(stepBack));
	return { roundId, parts };
}

/**
 * What the step-back part reads of its round (`stepBackPart`). ⭐ L17b7c (D101) — exported: what its input reads too (`stepBackInputOf`), as the press,
 * the re-ask and D84's driver each hand it in (`stepBackContextOf` for the press and the driver).
 */
export interface StepBackContext {
	readonly deps: AssuranceStageDeps;
	readonly engine: EngineHandle;
	readonly store: ArtifactStore;
	readonly pwuId: string;
	readonly roundId: string;
	readonly roundVersion: number;
	readonly undertakingId: string;
	readonly unit: Record<string, unknown>;
	readonly executor: ExecutorSelection;
	readonly shared: ReturnType<typeof sharedWorkspaceOf>;
	readonly parts: StagePartOutcome[];
	readonly record: ReturnType<typeof partRecordersOf>['record'];
	readonly helperNotRun: ReturnType<typeof partRecordersOf>['helperNotRun'];
}

/**
 * ⭐⭐ L17b2, after the independent re-review of the committed fix (Codex's L17B2F-A01; the lead's r28 (1)(a)) — THE ROUND'S STEP-BACK, one definition:
 * the round's first STEP_BACK stage record, of any status — recorded, failing, refused or not run each count, as the round's rule reads it
 * (`stepBackNotRecorded`). Read by ~~`stepBackPart`~~ ⭐ (L17b7c, D101) the step-back part's input (`stepBackInputOf`), first, before it runs anything, and
 * by the re-ask's condition (paired guards share one definition).
 */
function roundStepBackOf(engine: EngineHandle, roundId: string): StageRecord | undefined {
	return stageRecordsIn(engine).find((r) => r.roundId === roundId && r.part === STAGE_PART.STEP_BACK);
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b7c — design D101 (`REG-D-211` (2), (3); `l17b4-facts.md` §100.3; the lead's §101 rulings Q7 and Q8) — WHAT THE
 * UNSTICKING AGENT IS GIVEN, OR WHY IT IS NOT RUN (`stepBackInputOf`): not run, and nothing recorded — the round holds its one step-back already, or no
 * open recurrence; not run, and recorded so — no executor can run, or the shared workspace could not be had, the record's content and its why; or run —
 * its executor and shared workspace, the round's open recurrences, the recorded conversations it is given and its prompt.
 */
export type StepBackInput =
	| { readonly ran: false; readonly recorded: false; readonly why: string }
	| { readonly ran: false; readonly recorded: true; readonly content: string; readonly why: string }
	| {
			readonly ran: true;
			readonly executor: RunnableExecutorSelection;
			readonly shared: UndertakingSandbox['workspace'];
			readonly recurrence: ReturnType<typeof openRecurrencesOf>;
			readonly records: Awaited<ReturnType<typeof recordFilesOf>>;
			readonly prompt: string;
	  };

/**
 * ⭐⭐ L17b7c — design D101 (`REG-D-211` (2); the lead's §101 ruling Q7) — THE UNSTICKING AGENT'S INPUT, ONE DEFINITION: the reads `stepBackPart` made
 * before its helper's run, moved here whole and in their order — the round's one step-back, the round's open recurrences, the executor and the shared
 * workspace its caller hands in, then the earlier rounds, the recorded conversations and the narrative, and its prompt built from them. The press, the
 * re-ask and D84's driver each call this, so what the driver shows the sponsor is what the stage sends. ⛔ It records and calls nothing: where the
 * Unsticking Agent is not run it says why, in the part's own words, and the part does what each outcome did before.
 */
export async function stepBackInputOf(c: Omit<StepBackContext, 'parts' | 'record' | 'helperNotRun'>): Promise<StepBackInput> {
	const { deps, engine, store, pwuId, roundId, undertakingId, unit, executor, shared } = c;
	// ── 0. ⭐ r28 (1)(b) — THE ROUND'S ONE STEP-BACK (D73): where the round holds it, of any status, the Unsticking Agent is not run and nothing is
	// recorded — a second STEP_BACK record, of any status, would itself be a second step-back.
	const held = roundStepBackOf(engine, roundId);
	if (held !== undefined) {
		// ⭐ L17b7c (D101) — ~~`parts.push({ part: STAGE_PART.STEP_BACK, status: 'not-run', why: `the round has its step-back already (…): …` });`~~ ~~`return;`~~:
		// its why returned, its words as they were; the part pushes it, recording nothing, as before.
		return { ran: false, recorded: false, why: `the round has its step-back already (${held.artifactId}, ${held.status}): a round keeps its one step-back (design D73)` };
	}
	// ── 3. THE UNSTICKING AGENT (D75): when, and only when, the round has an open recurrence.
	// ⭐ L17b7c (D101) — ~~`if (recurrence.length === 0)
	// parts.push({ part: STAGE_PART.STEP_BACK, status: 'not-run', why: '…' });`~~, ~~`else if (executor.kind === 'REFUSED') parts.push(await
	// record(STAGE_PART.STEP_BACK, 'not-run', JSON.stringify({ notRun: executor.reason }), […]));`~~ and ~~`else if (!shared.ok) parts.push(await
	// record(STAGE_PART.STEP_BACK, 'not-run', JSON.stringify({ notRun: shared.why }), [shared.why]));`~~: each outcome returned, its words and its record's
	// content as they were; the part pushes it, or records it not run, as before. ⚠ The first struck line is wrapped after its condition, so that no
	// ledger entry's find (`P6X-L17B1-M43`'s) anchors on these words, a comment, rather than on code.
	const recurrence = openRecurrencesOf(engine, pwuId, roundId);
	if (recurrence.length === 0) return { ran: false, recorded: false, why: 'the round has no open KNOWN_FAILURE_RECURRENCE observation (design D75)' };
	if (executor.kind === 'REFUSED') return { ran: false, recorded: true, content: JSON.stringify({ notRun: executor.reason }), why: `no executor can run: ${executor.reason}` };
	if (!shared.ok) return { ran: false, recorded: true, content: JSON.stringify({ notRun: shared.why }), why: shared.why };
	const earlier = await earlierRoundsOf(engine, store, undertakingId, roundId);
	// ⭐ Package L17b3 (D89; `REG-D-173` (5)) — the recorded conversations of the rejected unit and of each unit the recurrence names (its subjects).
	const unstickingRecords = await recordFilesOf(engine, store, deps.tenantPrefix, [pwuId, ...recurrenceSubjectsOf(engine, recurrence)]);
	// ⭐ L17b7c (D101) — the prompt built here, beside the reads it is built from, as `hypothesizerInputOf` builds the Hypothesizer's: it was built in the
	// helper's call's arguments, the narrative read there, after the conversations; it is built after them here too, and building it first changes nothing.
	const prompt = unstickingPrompt({
		rejectedUnit: { id: pwuId, title: str(unit.title) },
		recurrence,
		narrative: await chaptersOf(engine, store, undertakingId),
		earlier,
		recordFiles: unstickingRecords.named
	});
	return { ran: true, executor, shared: shared.workspace, recurrence, records: unstickingRecords, prompt };
}

/**
 * ⭐ L17b2 — THE UNSTICKING AGENT'S PART (D75), as the stage runs it fourth and the Historian's re-ask runs it after an answer whose recurrence brings it
 * (reading 6): ~~L17b1's block, its text whole, its round's values read from `c`.~~ ⭐⭐ r28 (1)(b) — and first, the round's one step-back (D73): the stage
 * admits its round again while the round holds no chapter record, so a stage pressed again after its chapter's record was refused reaches this part a
 * second time. ⭐ L17b7c (design D101; the lead's §101 rulings Q7 and Q8) — ~~`async function stepBackPart(c: StepBackContext): Promise<void>`~~: exported,
 * and handed its input (`stepBackInputOf`), which holds L17b1's block's reads now, the round's one step-back first among them, as before — the press's,
 * the re-ask's and D84's driver's alike. The part does what each outcome did here — not run with nothing recorded, recorded not run, or the helper run and
 * its step-back read and recorded — its parts and records as before, its round's values read from `c`.
 */
export async function stepBackPart(c: StepBackContext, input: StepBackInput): Promise<void> {
	const { deps, roundId, roundVersion, undertakingId, parts, record, helperNotRun } = c;
	// ── 0. and 3. ⭐ L17b7c (D101) — where the input does not run, what each outcome did here: the round's step-back held, or no open recurrence — not run,
	// and nothing recorded; no executor can run, or the shared workspace could not be had — recorded not run, its content and its why as before.
	if (!input.ran) {
		parts.push(input.recorded ? await record(STAGE_PART.STEP_BACK, 'not-run', input.content, [input.why]) : { part: STAGE_PART.STEP_BACK, status: 'not-run', why: input.why });
		return;
	}
	const helper = await runStageHelper(
		{
			role: 'unsticking',
			roundId,
			roundVersion,
			undertakingId,
			shared: input.shared,
			executor: input.executor,
			// ⭐ L17b7c (D101) — ~~`prompt: unstickingPrompt({ rejectedUnit: …, recurrence, narrative: await chaptersOf(…), earlier, recordFiles: … }),`~~: the
			// prompt its input built, from the same reads in the same order.
			prompt: input.prompt,
			recordFiles: input.records.files,
			parse: (a) => {
				const r = readStepBack(a);
				return r.ok ? { outcome: 'PARSED', detail: 'read as a step-back' } : { outcome: 'JSON_PARSE_FAILED', detail: r.why };
			}
		},
		deps
	);
	if (!helper.ran) parts.push(await helperNotRun(STAGE_PART.STEP_BACK, helper));
	else {
		const read = readStepBack(helper.answer);
		const limitations = [...helper.limitations];
		let status: StagePartStatus = 'recorded';
		if (helper.sharedChanged.length > 0) {
			status = 'refused';
			limitations.push(`the shared workspace changed while it ran (${helper.sharedChanged.join(', ')}), so its step-back is refused (design D75)`);
		}
		if (!read.ok) {
			status = status === 'refused' ? status : 'failing';
			limitations.push(`its answer was not read: ${read.why}`);
		}
		parts.push(
			await record(STAGE_PART.STEP_BACK, status, helper.answer || JSON.stringify({ noAnswer: true }), limitations, {
				actorId: `model:${helper.producer.modelId}`,
				actorType: 'AGENT',
				displayName: 'Unsticking Agent'
			})
		);
	}
}

/**
 * ⭐ L17b2 — HOW A ROUND'S PART IS RECORDED, and a helper that did not run: the stage's and the Historian's re-ask's one form, their text as `stageOfRound`
 * had it; a part's record may name the unit a diagnosis names and the assessment a Historian made (`StagePartToRecord`), each in its evidence.
 */
function partRecordersOf(deps: AssuranceStageDeps, at: { readonly pwuId: string; readonly roundId: string; readonly undertakingId: string }) {
	const { pwuId, roundId, undertakingId } = at;
	const writer: ActorReference = { actorId: 'agent:assurance-stage', actorType: 'AGENT' as const, displayName: 'Assurance stage' };
	const record = async (
		part: StagePart,
		status: StagePartStatus,
		bytes: string,
		limitations: readonly string[],
		producedBy: ActorReference = writer,
		extra: { readonly named?: string | null; readonly assessmentId?: string } = {}
	): Promise<StagePartOutcome> => {
		const done = await recordStagePart(deps, { part, roundId, undertakingId, unitId: pwuId, bytes, status, producedBy, limitations, ...extra });
		if ('refusedBecause' in done) return { part, status, why: `its record was refused: ${done.refusedBecause}` };
		return { part, status, artifactId: done.artifactId, ...(limitations.length > 0 ? { why: limitations.join('; ') } : {}) };
	};
	/**
	 * ⭐ The independent review's defect 4 — A HELPER THAT DID NOT RUN: recorded FAILING where it failed (`failed`, its why the error), NOT RUN where a
	 * rule kept it from running (another executor, no directory to copy); the stage goes on either way.
	 */
	const helperNotRun = async (
		part: StagePart,
		helper: { readonly why: string; readonly limitations: readonly string[]; readonly failed?: true }
	): Promise<StagePartOutcome> =>
		helper.failed === true
			? record(part, 'failing', JSON.stringify({ failed: helper.why }), [helper.why, ...helper.limitations])
			: record(part, 'not-run', JSON.stringify({ notRun: helper.why }), [helper.why, ...helper.limitations]);
	return { record, helperNotRun };
}

/**
 * ⭐⭐ L17b2 (the lead's ruling 7) — WHY THE HISTORIAN IS NOT ASKED AGAIN, by what the round's rule offers instead (`wayBackOffer`).
 */
function notAskedAgainBecause(offer: NonNullable<ReturnType<typeof wayBackOffer>>): string {
	const { choice, roundId } = offer;
	// ⭐ L17b2 (Codex's L17B2C-A01; the lead's r26 (1)(a), r26a) — the round's stage or its re-ask running: refused as a second press is.
	if (choice.kind === 'STAGE_RUNNING') return stageRunningRefusal(roundId);
	if (choice.kind === 'RUN_STAGE')
		return `the assurance stage of this round (${roundId}) has not run: the Historian is asked again only where the stage's own ask did not conclude (design D73; L17b2 ruling 7)`;
	// ⭐ L17b2 (Codex's L17B2C-A01; the lead's r26a) — the sponsor's third case: the step-back a recurrence brings has no record in this round.
	if (choice.kind === 'SPONSOR_DECIDES' && choice.because === 'STEP_BACK_NOT_RECORDED')
		return `the Historian of this round (${roundId}) found a known failure coming back, and the step-back it brings has no record in this round: it is not asked again, and the sponsor decides (design D73, D82)`;
	if (choice.kind === 'SPONSOR_DECIDES')
		return choice.because === 'NOT_CONCLUDED_TWICE'
			? `the Historian of this round (${roundId}) was asked twice and did not conclude: it is not asked a third time, and the sponsor decides (design D73; L17b2 rulings 7, 14)`
			: `the Historian of this round (${roundId}) asks for the sponsor's decision: it is not asked again, and the sponsor decides (design D73, D87)`;
	return `the Historian of this round (${roundId}) concluded: it is asked again only where it did not (design D73; L17b2 ruling 7)`;
}

/**
 * ⭐⭐ L17b2 (D73; the lead's ruling 7) — ASK THE HISTORIAN AGAIN: offered only where the round's rule says its Historian did not conclude once (INCONCLUSIVE,
 * refused at its completion, or not run); then its part again — and the Unsticking Agent after it where its answer records a recurrence and the round has
 * no step-back record yet (reading 6). No rationale and no Decision, as the stage. ⛔ Refused, with why, otherwise, before anything runs; and while a press
 * of the same round runs, as `runAssuranceStage` holds it.
 */
export async function rerunHistorian(
	pwuId: string,
	deps: AssuranceStageDeps
): Promise<AssuranceStageOutcome | { readonly refusedBecause: string }> {
	const offer = wayBackOffer(deps.engine, pwuId, WAY_BACK_STAGE_READERS);
	if (offer === undefined) {
		const stage = assuranceStageOffer(deps.engine, pwuId);
		return { refusedBecause: 'refusedBecause' in stage ? stage.refusedBecause : `the assurance stage of this round (${stage.roundId}) has not run` };
	}
	if (offer.choice.kind !== 'ASK_HISTORIAN_AGAIN') return { refusedBecause: notAskedAgainBecause(offer) };
	const round = offer.roundId;
	if (STAGES_RUNNING.has(round)) return { refusedBecause: stageRunningRefusal(round) };
	STAGES_RUNNING.add(round);
	try {
		// ⭐⭐ L17c-2b (design D106 (1)) — ~~`return await historianAgainOfRound(pwuId, round, deps);`~~: its ask counted as the stage's is, the round's asks
		// read before its parts and after them, under the round's hold (`askCountedOf`).
		const before = historianAsksOf(deps.engine, round).length;
		const done = await historianAgainOfRound(pwuId, round, deps);
		return askCountedOf(done, before, historianAsksOf(deps.engine, round).length);
	} finally {
		STAGES_RUNNING.delete(round);
	}
}

/** The re-ask's parts, for the round its offer named (`rerunHistorian`). */
async function historianAgainOfRound(pwuId: string, roundId: string, deps: AssuranceStageDeps): Promise<AssuranceStageOutcome> {
	const { engine, store } = deps;
	const unit = (engine.loadObject(pwuId)?.state ?? {}) as Record<string, unknown>;
	const undertakingId = str(unit.undertakingId);
	const roundVersion = Number(engine.loadObject(roundId)?.semanticVersion ?? 1);
	const parts: StagePartOutcome[] = [];
	const { record, helperNotRun } = partRecordersOf(deps, { pwuId, roundId, undertakingId });
	const shared = sharedWorkspaceOf(deps, undertakingId);
	const rejecting = rejectingVerdictFindings(engine, pwuId);
	const candidateIds = (await candidatesOf(engine, store, pwuId, undertakingId)).map((c) => c.id);
	const asked: HistorianPartOutcome = await historianPart({
		deps,
		record,
		pwuId,
		unitTitle: str(unit.title),
		undertakingId,
		roundId,
		roundVersion,
		shared,
		narrative: await chaptersOf(engine, store, undertakingId),
		failedCriteria: rejecting.findings,
		rejectingVerdictIds: rejecting.rejected.map((v) => v.assessmentId),
		conversations: await recordFilesOf(engine, store, deps.tenantPrefix, candidateIds),
		// ⭐ L17b7 (D96) — the stage's own readers of the round, for the loop rule's reading of it (`historianInputOf`).
		stageReaders: WAY_BACK_STAGE_READERS
	});
	parts.push(asked);
	// ⭐ Reading 6 — the Unsticking Agent, where this ask's recurrence is open and the round has no step-back record yet.
	// ⭐ r28 (1)(a), (c) — ~~`stageRecordsIn(engine).some((r) => r.roundId === roundId && r.part === STAGE_PART.STEP_BACK)`~~: the one definition, the
	// same reading; the re-ask calls no step-back part where the round has its step-back, and its parts are as before.
	const steppedBack = roundStepBackOf(engine, roundId) !== undefined;
	if (!steppedBack && openRecurrencesOf(engine, pwuId, roundId).length > 0) {
		// ⭐ L17b7c (design D101; the lead's §101 ruling Q7) — ~~`await stepBackPart({ deps, engine, store, pwuId, roundId, roundVersion, undertakingId, unit,
		// executor: deps.executor, shared, parts, record, helperNotRun });`~~: its input read first by the one function the press and D84's driver call too,
		// the executor and the shared workspace the re-ask's own, as before; then the part.
		const stepBack: StepBackContext = { deps, engine, store, pwuId, roundId, roundVersion, undertakingId, unit, executor: deps.executor, shared, parts, record, helperNotRun };
		await stepBackPart(stepBack, await stepBackInputOf(stepBack));
	}
	return { roundId, parts };
}

/** The Undertaking's shared workspace, which the helpers copy, or why it cannot be had: a resolution that throws is the stage's finding, never a 500. */
function sharedWorkspaceOf(
	deps: AssuranceStageDeps,
	undertakingId: string
): { readonly ok: true; readonly workspace: UndertakingSandbox['workspace'] } | { readonly ok: false; readonly why: string } {
	try {
		return { ok: true, workspace: deps.sandboxOf(undertakingId).workspace };
	} catch (e) {
		return { ok: false, why: `the Undertaking's shared workspace could not be resolved: ${describedThrow(e)}` };
	}
}

/** ⭐ D75 — the earlier rounds' diagnoses and tactic records of the Undertaking, as the Unsticking Agent is shown them. */
async function earlierRoundsOf(
	engine: EngineHandle,
	store: ArtifactStore,
	undertakingId: string,
	roundId: string
): Promise<{ id: string; kind: string; text: string }[]> {
	const unitIds = new Set(listPwus(engine, undertakingId).map((u) => u.id));
	const out: { id: string; kind: string; text: string }[] = [];
	for (const r of stageRecordsIn(engine)) {
		if (r.roundId === roundId) continue;
		const ofThisUndertaking = r.undertakingId === undertakingId || unitIds.has(r.unitId);
		if (!ofThisUndertaking || (r.part !== STAGE_PART.DIAGNOSIS && r.part !== STAGE_PART.TACTIC)) continue;
		const json = await stageJsonOf(store, r);
		// ⭐ L17b7b (`REG-F-706`; the sponsor's ruling of 13:07:58Z, `l17b4-facts.md` §84; the lead's §86 ruling 8) — ~~`JSON.stringify(json).slice(0,
		// 2000)`~~: each earlier round's diagnosis and tactic record shown whole, as design D75 says, read as before, the envelope kept.
		out.push({ id: r.artifactId, kind: r.part, text: json === undefined ? `(${r.status}, unreadable)` : JSON.stringify(json) });
	}
	return out;
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b3 — design D89 (`REG-D-173` (5); the lead's ruling §10.1 (2)) — THE RECORDED CONVERSATIONS A HELPER JUDGES FROM:
 * each of `unitIds` that left an executor exchange, rendered from the record by the one renderer (its parts joined by a blank line, their headings
 * kept), as the files written into the helper's copy and the lines its prompt names them by; a unit that left none has no file.
 */
async function recordFilesOf(
	engine: EngineHandle,
	store: ArtifactStore,
	tenantPrefix: string,
	unitIds: readonly string[]
): Promise<{
	readonly files: readonly { readonly path: string; readonly text: string }[];
	// ⭐ L17b7 (D98; the lead's §64 ruling 8) — ~~`{ unitId; title; file }`~~: and beside each file the ids of the exchanges it lists, from the
	// conversation it is rendered from.
	readonly named: readonly { readonly unitId: string; readonly title: string; readonly file: string; readonly exchangeIds: readonly string[] }[];
}> {
	const rows = recordRowsOf(engine);
	const files: { path: string; text: string }[] = [];
	const named: { unitId: string; title: string; file: string; exchangeIds: readonly string[] }[] = [];
	for (const unitId of [...new Set(unitIds)]) {
		const conversation = await unitConversationOf(rows, store, tenantPrefix, unitId);
		if (conversation.exchanges.length === 0) continue;
		const file = recordFilePath(conversation.title, unitId);
		files.push({ path: file, text: renderUnitConversation(conversation).join('\n\n') });
		named.push({ unitId, title: conversation.title, file, exchangeIds: conversation.exchanges.map((x) => x.exchangeId) });
	}
	return { files, named };
}

/**
 * ⭐ Package L17b3 (D89; §10.1 (2)) — the units a round's recurrences name: ~~their observations' subjects, read structurally, each once, in order~~.
 * ⭐⭐ L17b2 (the lead's ruling 10) — RESTATED: read from the earlier records each recurrence cites (its `evidenceIds`), by their structure — a cited
 * assessment's subjects, a cited stage record's unit, a cited unit — each in order, never from the observation's own subjects: the kernel gives an
 * observation its assessment's subjects, so the Historian's recurrence, recorded on its assessment of the rejected unit, names that unit alone. ⛔ Never
 * from its statement either. A cited id that is none of the three names no unit.
 * ⭐ L17b7 (the lead's §64 ruling 9, Q11) — ~~none of the three~~: and two structures more, a cited executor exchange's unit and a cited observation's
 * assessment's subjects (`unitsNamedBy`); a cited id that is none of the five names no unit.
 */
function recurrenceSubjectsOf(engine: EngineHandle, recurrence: readonly { readonly id: string; readonly evidenceIds: readonly string[] }[]): string[] {
	const stageUnits = new Map(stageRecordsIn(engine).map((r) => [r.artifactId, r.unitId] as const));
	return recurrence.flatMap((r) => r.evidenceIds.flatMap((id) => unitsNamedBy(engine, id, stageUnits)));
}

/** ⭐ L17b2 (ruling 10) — the units one cited record names, by its structure (`recurrenceSubjectsOf`). */
function unitsNamedBy(engine: EngineHandle, id: string, stageUnits: ReadonlyMap<string, string>): string[] {
	const state = engine.loadObject(id)?.state as { objectType?: unknown; subjectObjectIds?: unknown } | undefined;
	if (state?.objectType === 'PROFESSIONAL_WORK_UNIT') return [id];
	if (state?.objectType === 'ASSURANCE_ASSESSMENT')
		return Array.isArray(state.subjectObjectIds) ? state.subjectObjectIds.filter((s): s is string => typeof s === 'string') : [];
	// ⭐ L17b7 (the lead's §64 ruling 9, Q11) — a cited executor exchange names its unit, read as the renderer reads an exchange (`isExecutorExchangeOf`,
	// the one definition): the EXECUTION plane's, its subject the unit, the assurance stage's left out.
	if (state?.objectType === 'MODEL_EXCHANGE') {
		const exchange = state as Record<string, unknown>;
		const subject = str(exchange.subjectObjectId);
		// ⭑ ITS EMPTY ANSWER (the lead's §70 ruling 1), taken by no test: equivalent through the stage. No conversation lists a stage's exchange, so the
		// Historian is never given one (D98); an operator's recorded recurrence could cite one, and this answer's removal would then name that exchange's
		// subject, the rejected unit, whose conversation the Unsticking Agent is given already.
		return subject !== '' && isExecutorExchangeOf(exchange, subject) ? [subject] : [];
	}
	// ⭐ L17b7 (Q11) — a cited observation names its assessment's subjects, read as a cited assessment is, above.
	if (state?.objectType === 'ASSURANCE_OBSERVATION') {
		const assessmentId = str((state as { assessmentId?: unknown }).assessmentId);
		const assessment = engine.loadObject(assessmentId)?.state as { objectType?: unknown } | undefined;
		// ⭑ ITS EMPTY ANSWER (the lead's §70 ruling 1), ~~taken by no test~~ ⭐ taken by the test of §72 ruling 2 (an operator's recurrence citing an
		// observation recorded on a unit), and reached by no product path. The kernel records an observation on any object that loads
		// (`recordAssuranceObservation`, `packages/rph-application/src/handlers/assurance.ts`: "requires an existing assessment", its type unchecked), but
		// nothing in the product records one on an object that is not an assessment, and the Historian is given only the observations its assessment files
		// hold (D98). An operator's recorded recurrence citing such an observation reaches this answer; its removal would then name what the observation was
		// recorded on, read as a cited record is (a unit, a stage record's unit, an exchange's).
		return assessment?.objectType === 'ASSURANCE_ASSESSMENT' ? unitsNamedBy(engine, assessmentId, stageUnits) : [];
	}
	const unit = stageUnits.get(id);
	return unit === undefined || unit === '' ? [] : [unit];
}
