// ⭐⭐ `JAN-EXEC` Phase 7, package N — D9, D10, D11 (`REG-D-135` (1); `REG-F-485`; `REG-F-520` remedy 1; `REG-F-522` remedy
// candidate 2; `REG-F-579`; `DESIGN-data-flow-order-and-deliverable-review.md` D9-D11) — THROUGH THE PAGE'S OWN ACTIONS.
//
// ⭑ WHAT MUST HOLD.
//   · D9 — each try's runs are joined with THAT try's account and observation inside the loop; their reviews run in the try;
//     their subject findings go back to the model with the work product's findings for the next try (the `REG-D-059` loop).
//     The completion names the admitted try's work product and that try's command evidence; earlier tries' assessments stay
//     on the record. ⛔ One process-run observer per step across all its tries: the 32-run bound is the step's.
//   · D10 — the work product's review is shown the files the unit changed since its step began, as the host read them after
//     the try, and the step's writes and runs: a pre-existing CommonJS file read and then rewritten to ESM is judged on the
//     final file, and the read's own review carries the narrowed question.
//   · D11 — the declared-policy reviews at sign-off are shown the unit's changed files and sequence as recorded at its
//     completion; and `rerunReview` re-runs a refused floor through the same builders, shown what the refused try was.
//
// ⭑ THE ARRANGEMENT, IN TEST MODE: the reviewer is devin, NAMED with its model, its PROGRAM replaced at its exec seam (the
// real adapter reads the configured model back from the export it writes); the producer is a scripted session over the
// host's REAL process-run observer, writing into the Undertaking's workspace through the port it is handed; and the
// Undertaking's workspace is one in-memory workspace per Undertaking, held across requests, so a case can leave a file in
// it before the step begins — as an earlier unit would.
// ⛔ HERMETIC: devin's exec seam starts nothing; no process is started (each run is a value); PATH finds no program.
import { vi } from 'vitest';

vi.hoisted(() => {
	process.env.RPH_DEMO_MODE = 'test';
});

/** One act a scripted turn makes: a run the host completed, or a write through the workspace port. */
type TurnAct =
	| { readonly run: { readonly argv: readonly string[]; readonly stdout: string; readonly exitCode?: number } }
	| { readonly write: { readonly path: string; readonly contents: string } };

/** What the seams saw and answer. Hoisted: the mock factories below run before this file's body. */
const seam = vi.hoisted(() => ({
	/** Every prompt the validator handed devin, in order. */
	prompts: [] as string[],
	/** What devin answers a prompt: undefined is a clean review over the prompt's own rubric. */
	review: undefined as undefined | ((prompt: string) => string | undefined),
	/** Every turn the producer was sent, in order — the first the instruction, any later one a repair. */
	turns: [] as string[],
	/** What the producer does on turn N (1-based): its acts, and the account it gives. */
	script: (() => ({ acts: [], account: 'An account.' })) as (turn: number) => {
		readonly acts: readonly TurnAct[];
		readonly account: string;
		/** ⭐⭐ Package L6 — D59 — the turn's work product, when a case scripts one; else `{ done: 'turn N' }`, as before. */
		readonly workProduct?: unknown;
	},
	/** One in-memory workspace per Undertaking, held across requests. */
	workspaces: new Map<string, unknown>(),
	/** ⭐ Package N's check, finding 6 — the content plane refuses the next view the host records, with this message. */
	viewRecordFails: undefined as string | undefined,
	/**
	 * ⭐ Package O (D23) — each view the host records is recorded as a host BEFORE package O recorded it: its bytes put, and no
	 * name bound to them, so no name derived from its step and try reaches it.
	 */
	viewsUnnamed: false,
	/**
	 * ⭐ Package O's check, finding 2 (D23) — each view the host records is put, and the record points at it, while the name its
	 * step and try derive is bound to ANOTHER view's bytes: the record and the content plane then disagree about what the try's
	 * reviews were shown.
	 */
	viewsMisnamed: false,
	/**
	 * ⭐⭐ Package X — D31 — the next manifest the ROUTE takes through `takeManifest` (never the baseline's own, which the module
	 * takes inside `unitBaselineOf`) is refused with this message, once: a workspace the host cannot read at that moment.
	 */
	manifestFailsNext: undefined as string | undefined,
	/** ⭐⭐ Package X — D31 — how many producer sessions the route opened. */
	opens: 0,
	/** ⭐⭐ Package X — D31 — what a producer's session does to its workspace as it opens, before any turn: nothing, unless a case says. */
	onOpen: undefined as undefined | ((workspace: import('@janumipwb/rph-ports').Workspace) => Promise<void>)
}));

// ⭐ Package N's check, finding 6 — THE HOST'S OWN RECORD OF A TRY'S VIEW, refusable by a case: the real one otherwise.
vi.mock('./deliverable-view.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./deliverable-view.js')>();
	return {
		...actual,
		// ⭐⭐ Package X — D31 — the manifests the route takes, refusable once by a case: the real one otherwise.
		takeManifest: vi.fn((...args: Parameters<typeof actual.takeManifest>) => {
			const refused = seam.manifestFailsNext;
			if (refused !== undefined) {
				seam.manifestFailsNext = undefined;
				return Promise.reject(new Error(refused));
			}
			return actual.takeManifest(...args);
		}),
		recordDeliverableView: vi.fn((...args: Parameters<typeof actual.recordDeliverableView>) => {
			if (seam.viewRecordFails !== undefined) return Promise.reject(new Error(seam.viewRecordFails));
			// ⭐ Package O (D23) — a view recorded before package O: put on the content plane, and named by nothing.
			if (seam.viewsUnnamed) {
				const [store, ...rest] = args;
				return actual.recordDeliverableView({ ...store, bindName: async () => ({ bound: true }) }, ...rest);
			}
			// ⭐ Package O's check, finding 2 — the name bound to another view: the same try's view with no file, put beside it.
			if (seam.viewsMisnamed) {
				const [store, tenantPrefix, view] = args;
				const misnaming = {
					...store,
					bindName: async (name: string) => {
						const other = await store.put({
							tenantPrefix,
							bytes: JSON.stringify({
								schema: actual.DELIVERABLE_VIEW_SCHEMA,
								...view,
								deliverable: { ...view.deliverable, files: [] }
							}),
							mediaType: 'application/json',
							purgeability: 'RETAINED_BY_PARTICIPATION'
						});
						return store.bindName(name, other.storageKey);
					}
				};
				return actual.recordDeliverableView(misnaming, tenantPrefix, view);
			}
			return actual.recordDeliverableView(...args);
		})
	};
});

vi.mock('./workspace-host.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./workspace-host.js')>();
	const { createInMemoryWorkspace, createRefusingProcessRunner } = await import('@janumipwb/rph-ports');
	return {
		...actual,
		resolveUndertakingSandbox: vi.fn((undertakingId: string) => {
			if (!seam.workspaces.has(undertakingId))
				seam.workspaces.set(undertakingId, {
					workspace: createInMemoryWorkspace({
						ownerKind: 'UNDERTAKING',
						ownerId: undertakingId,
						purgeability: 'RETAINED_BY_PARTICIPATION'
					}),
					outputWorkspace: createInMemoryWorkspace({
						ownerKind: 'UNDERTAKING',
						ownerId: undertakingId,
						purgeability: 'PURGEABLE_AT_EXPIRY'
					}),
					runner: createRefusingProcessRunner()
				});
			return seam.workspaces.get(undertakingId);
		})
	};
});

vi.mock('./model.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./model.js')>();
	const { createProcessRunObserver } = await import('../tools/process-run-observer.js');
	return {
		...actual,
		// ⭑ A SCRIPTED PRODUCER OVER THE HOST'S REAL OBSERVER: each turn makes its acts — a run reported as the host
		// completed it, a write through the workspace port the session is handed, observed as `write_file` observes it — and
		// answers the execution contract's envelope, its account the script's.
		getExecutionSession: vi.fn(() => async (context: { readonly workspace: import('@janumipwb/rph-ports').Workspace }) => {
			const observer = createProcessRunObserver();
			// ⭐⭐ Package X — D31 — the session opens: counted, and what a case says it does to the workspace as it opens, done.
			seam.opens += 1;
			await seam.onOpen?.(context.workspace);
			return {
				// ⭐ Package L17b3 (design D91; the lead's ruling 2 on Stage 1's writing) — arrangement only: this producer keeps its history, so it answers
				// as Pi's adapter does after D92's gathering — a result carrying the stops of the messages its answer was gathered from (`stop`, an
				// ordinary reply) — so a repair on a session that holds the reviewed answer sends the findings alone, as before. ~~A bare string~~.
				turn: async (text: string) => {
					const scripted = await (async () => {
						seam.turns.push(text);
						const { acts, account, workProduct } = seam.script(seam.turns.length);
						for (const act of acts) {
							if ('write' in act) {
								const out = await context.workspace.writeFile(act.write.path, act.write.contents);
								if (out.written) observer.wrote({ path: out.path });
							} else
								observer.ran({
									argv: act.run.argv,
									exitCode: act.run.exitCode ?? 0,
									timedOut: false,
									durationMs: 7,
									outputComplete: true,
									omittedRegions: [],
									retention: {
										retained: true,
										workspaceOwnerId: 'und_n',
										purgeability: 'PURGEABLE_AT_EXPIRY',
										stdoutPath: 'captures/n/stdout.txt',
										stderrPath: 'captures/n/stderr.txt',
										omittedRegions: [],
										omissionsPath: 'captures/n/omissions.json'
									},
									stdout: act.run.stdout,
									stderr: ''
								} as never);
						}
						return JSON.stringify({
							workProduct: workProduct ?? { done: `turn ${seam.turns.length}` },
							rationale: { rationale: account, assumptions: [], limitations: [], residualUncertainty: [] }
						});
					})();
					return {
						answer: { arrived: true as const, text: scripted },
						rawOutput: scripted,
						producer: { agentId: 'execution.model-invocation', modelId: 'faux/model', providerId: 'faux' },
						identityEvidence: 'PROVIDER_REPORTED' as const,
						observedToolCalls: { canObserve: false as const, reason: 'a scripted fixture observes no tool calls' },
						gatheredFrom: [{ stopReason: 'stop' }]
					};
				},
				lastTurnObservation: () => ({ canObserve: false, reason: 'a scripted fixture observes no tool calls' }),
				processRuns: () => observer.observed(),
				dispose: () => undefined,
				retainsHistory: true,
				// ⭐ Package L17b3 (design D89) — arrangement only: a session says the tools it minted, as every `ProducerSession` now must; this one mints
				// none, so no record is put within the model's reach.
				mintedToolNames: []
			};
		})
	};
});

// ⭑ THE REAL devin ADAPTER, ITS PROGRAM REPLACED AT THE SEAM — the CONFIGURED model reported; each prompt answered by the
// case (`seam.review`), else clean over the prompt's own rubric (a declared policy's read off its lines).
vi.mock('../tools/devin-reviewer.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../tools/devin-reviewer.js')>();
	const { writeFile } = await import('node:fs/promises');
	return {
		...actual,
		devinPrint: vi.fn((prompt: string) =>
			actual.devinPrint(prompt, async (_file, args) => {
				seam.prompts.push(prompt);
				const exportPath = args[args.indexOf('--export') + 1];
				if (exportPath !== undefined)
					await writeFile(
						exportPath,
						JSON.stringify({ steps: [{ extra: { generation_model: 'fixture-assurance-model' } }] }),
						'utf8'
					);
				const ids = [...prompt.matchAll(/^- ([A-Za-z0-9_-]+): .* \[if unmet: [A-Z]+\]$/gm)].map((m) => m[1]!);
				return {
					stdout:
						seam.review?.(prompt) ??
						JSON.stringify({
							findings: ids.map((id) => ({ criterionId: id, failed: false, statement: 'met' })),
							recommendation: 'SATISFIED',
							residualUncertainty: []
						})
				};
			})
		)
	};
});

import { SEEDED_REASONING_REVIEW_CRITERIA } from '@janumipwb/rph-assurance';
import { getObject, listAssessments, listByType, listPwus } from '@janumipwb/rph-engine';
import type { Workspace } from '@janumipwb/rph-ports';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { actions } from '../../../routes/undertakings/[id]/+page.server.js';
import { actions as undertakings } from '../../../routes/undertakings/+page.server.js';
import { noProgramsDirectory } from '../assurance/no-programs.testing.js';
import { dispatch, getArtifactStore, getEngine, mintUiId, resetEngine } from '../workbench.js';
import { actionEvent, beginExecute, modelWorkUnit } from './begin-execute.testing.js';
import { namedViewOf, readDeliverableView } from './deliverable-view.js';
import { resolveUndertakingSandbox } from './workspace-host.js';

// ⭐⭐ `JAN-EXEC` Phase 7, package Z1 — D50 (`REG-D-146`): the product's configured decision model, whose potential
// indications every review asks for before its first reviewer call, stood in for by a double that calls no model —
// as the reviewer's program is. ~~⛔ Production configures none until package Z2, and refuses the review.~~ ⛔ MOVED 2026-11-07
// (`JAN-EXEC` Phase 7, package Z2b): production configures the client from its settings since package Z2a — the server and the
// model (`decision-model.ts`), held to D54's records' identity — and, unconfigured, refuses the review.
vi.mock('../assurance/decision-model.js', async (importOriginal) => {
	const { TEST_INDICATIONS } = await import('../assurance/indications.testing.js');
	// ⭑ Package L8 (D63): the module's own exports kept — the floor registry reads ~~DECISION_MODEL_ALSO_ACCEPTED~~ DECISION_MODEL_ACCEPTS_LATER_VERSIONS from it (D105; restated 2026-12-07) — and the client alone stood in for.
	return { ...(await importOriginal<typeof import('../assurance/decision-model.js')>()), configuredIndications: () => TEST_INDICATIONS };
});

const LIVE_BACKEND_VARIABLES = [
	'JPWB_ASSURANCE_TOOL',
	'JPWB_ASSURANCE_MODEL',
	'JPWB_JUDGE_MODEL',
	'JPWB_EXECUTOR',
	'JPWB_EXECUTOR_MODEL',
	'JPWB_AGENT',
	'JPWB_DEVIN_BIN',
	'JPWB_AGY_BIN'
] as const;

/**
 * ⭐ D12's scoping sentence, BYTE FOR BYTE (design D12; Q41b) — restated here, never imported: a command's review asks only
 * what the account says of THIS command's result, and a statement about the unit's obligation supports no finding there.
 */
const SCOPE =
	"Judge each criterion below on that question alone. Whether the unit's work discharges the instruction is judged by the review of its finished work, not here: a statement about the unit's obligation, another command or a file supports no finding here either way, and a command the account says nothing about meets each criterion here.";

/** devin's reply over the seeded floor criteria: every row met, save `faulted`, failed with `statement`. */
const floorReply = (faulted?: { readonly statement: string }): string =>
	JSON.stringify({
		findings: SEEDED_REASONING_REVIEW_CRITERIA.map((c, i) =>
			faulted && i === 0
				? { criterionId: c.id, failed: true, statement: faulted.statement, severity: 'BLOCKING' }
				: { criterionId: c.id, failed: false, statement: 'met' }
		),
		recommendation: faulted ? 'REJECTED' : 'SATISFIED',
		residualUncertainty: []
	});

const isWorkProductReview = (p: string): boolean => p.includes('The WORK PRODUCT to review');
const isCommandReview = (p: string): boolean => p.includes('The COMMAND RESULT to review');
/** The command a command review is OF: its view's command line, the line after the fence that follows its heading. */
const commandOf = (p: string): string => {
	const lines = p.split('\n');
	const at = lines.indexOf('the command line, as a JSON array of its arguments:');
	return at < 0 ? '' : (lines[at + 2] ?? '');
};
/** The stdout a command review is OF: the line after the fence that follows the view's `stdout:` heading. */
const stdoutOf = (p: string): string => {
	const lines = p.split('\n');
	const at = lines.indexOf('stdout:');
	return at < 0 ? '' : (lines[at + 2] ?? '');
};

const run = (argv: readonly string[], stdout = 'ok\n', exitCode = 0): TurnAct => ({ run: { argv, stdout, exitCode } });
const write = (path: string, contents: string): TurnAct => ({ write: { path, contents } });

/** The Undertaking's workspace, as the route will resolve it — so a case can leave a file in it before the step. */
function workspaceOf(pwuId: string): Workspace {
	const undertakingId = String(getObject(getEngine(), pwuId)?.undertakingId ?? '');
	return (resolveUndertakingSandbox(undertakingId) as unknown as { workspace: Workspace }).workspace;
}

/** The unit's one execution plan's completions, in log order: what each `ExecutionStepSucceeded` named. */
function completionsOf(pwuId: string): { readonly outputs: string[]; readonly evidence: string[] }[] {
	const plans = new Set(
		listByType(getEngine(), 'EXECUTION_PLAN')
			.filter((p) => p.state.workUnitId === pwuId)
			.map((p) => p.id)
	);
	return getEngine()
		.readAllEvents()
		.filter((e) => e.eventType === 'ExecutionStepSucceeded' && plans.has(e.aggregateId))
		.map((e) => {
			const p = e.payload as { outputArtifactIds?: string[]; proposedEvidenceIds?: string[] };
			return { outputs: p.outputArtifactIds ?? [], evidence: p.proposedEvidenceIds ?? [] };
		});
}

/** The unit's command evidence, in the order recorded, with its command and the latest reasoning-review assessment over it. */
function evidenceOf(pwuId: string) {
	const ids = new Set(
		listByType(getEngine(), 'ARTIFACT')
			.filter((a) => a.state.producingPwuId === pwuId)
			.map((a) => String(a.state.producingExecutionAttemptId))
	);
	return listByType(getEngine(), 'EVIDENCE')
		.filter((e) => ids.has(String((e.state.contentReference as { producingExecutionAttemptId?: string }).producingExecutionAttemptId)))
		.map((e) => {
			const review = listAssessments(getEngine(), { kind: 'WORKSPACE' })
				.filter(
					(a) =>
						((a.state.subjectObjectIds as string[] | undefined) ?? []).includes(e.id) &&
						a.state.assurancePolicyId === 'floor.reasoning-review'
				)
				.at(-1);
			return {
				id: e.id,
				command: (e.state.contentReference as { command?: string[] }).command,
				reasoningReview: String(review?.state.assessmentState ?? '')
			};
		});
}

beforeEach(() => {
	resetEngine('reference');
	seam.prompts.length = 0;
	seam.turns.length = 0;
	seam.review = undefined;
	seam.script = () => ({ acts: [], account: 'An account.' });
	seam.workspaces.clear();
	seam.viewRecordFails = undefined;
	seam.viewsUnnamed = false;
	seam.viewsMisnamed = false;
	seam.manifestFailsNext = undefined;
	seam.opens = 0;
	seam.onOpen = undefined;
	vi.stubEnv('PATH', noProgramsDirectory());
	for (const v of LIVE_BACKEND_VARIABLES) vi.stubEnv(v, undefined);
	vi.stubEnv('JPWB_ASSURANCE_TOOL', 'devin');
	vi.stubEnv('JPWB_ASSURANCE_MODEL', 'fixture-assurance-model');
});
afterEach(() => {
	vi.unstubAllEnvs();
});

describe('⭐⭐ package N — D9: each try’s runs are joined and reviewed INSIDE the try, and their findings go back to the model', () => {
	it('⭐ a command’s finding in try 1 reaches the model’s try 2 prompt; the completion names try 2’s work product and command evidence; try 1’s refusal stays on the record', async () => {
		// THE RED (design §4, predicted from the code at `11514fc6`): the join followed the loop and the producer's disposal, so a
		// command review's finding could reach no try at all, and one refused command review refused the step (`REG-F-520`).
		seam.script = (turn) => ({
			acts: [run(['node', '--test'], turn === 1 ? '1 failed\n' : '2 passed\n', turn === 1 ? 1 : 0)],
			account: `The suite was run on try ${turn}.`
		});
		seam.review = (p) =>
			isCommandReview(p) && stdoutOf(p) === '1 failed' ? floorReply({ statement: 'THE SUITE FAILED ON TRY ONE.' }) : undefined;
		const pwuId = await modelWorkUnit();

		const result = await beginExecute(pwuId);

		expect(seam.turns, 'the command’s finding sent the model no second try').toHaveLength(2);
		expect(seam.turns[1], 'the command’s finding never reached the model’s second turn').toContain('THE SUITE FAILED ON TRY ONE.');
		expect(seam.turns[1], 'the finding does not say which command it is about').toContain('On the command ["node","--test"]');
		expect(result.data?.error, 'the clean second try did not complete').toBeUndefined();
		// ⭐ The completion names the ADMITTED try's work product and ITS command evidence, never the first try's.
		const products = listByType(getEngine(), 'ARTIFACT').filter((a) => a.state.producingPwuId === pwuId);
		expect(products, 'each try records its own work product').toHaveLength(2);
		const evidence = evidenceOf(pwuId);
		expect(evidence.map((e) => e.reasoningReview), 'each try’s command reviewed in its try').toEqual(['REJECTED', 'SATISFIED']);
		expect(completionsOf(pwuId)).toEqual([{ outputs: [products[1]!.id], evidence: [evidence[1]!.id] }]);
		// ⭐ And the first try's refusal stays on the record (DOC-001: findings are durable obligations).
		expect(getObject(getEngine(), evidence[0]!.id), 'the first try’s evidence is gone').toBeDefined();
	});

	it('⭐ a run is judged against ITS OWN try’s account, never the last try’s (REG-F-485)', async () => {
		// THE RED: every run was joined against the LAST try's account, so a try-1 run was judged against try 2's.
		seam.script = (turn) => ({
			acts: turn === 1 ? [run(['cat', 'notes.txt'], 'the notes\n')] : [],
			account: `ACCOUNT GIVEN ON TRY ${turn}.`
		});
		// The first try's work product is refused with a finding, so the producer is asked again; the second try runs nothing.
		seam.review = (p) =>
			isWorkProductReview(p) && p.includes('ACCOUNT GIVEN ON TRY 1.') ? floorReply({ statement: 'The answer is thin.' }) : undefined;
		const pwuId = await modelWorkUnit();

		await beginExecute(pwuId);

		expect(seam.turns, 'arrangement: the refused work product sent no second try').toHaveLength(2);
		const commandReviews = seam.prompts.filter(isCommandReview);
		expect(commandReviews, 'arrangement: the one command was not reviewed once').toHaveLength(1);
		expect(commandReviews[0], 'the try-1 run was not judged against try 1’s account').toContain('ACCOUNT GIVEN ON TRY 1.');
		expect(commandReviews[0], 'the try-1 run was judged against the last try’s account').not.toContain('ACCOUNT GIVEN ON TRY 2.');
	});

	it('⭐ CONTROL — a clean try whose work-product and command reviews pass completes on its first try, naming its own evidence', async () => {
		seam.script = () => ({ acts: [run(['node', '--test'], '3 passed\n')], account: 'The suite passed.' });
		const pwuId = await modelWorkUnit();

		const result = await beginExecute(pwuId);

		expect(result.data?.error, 'a clean try did not complete').toBeUndefined();
		expect(seam.turns, 'a clean try was asked again').toHaveLength(1);
		const evidence = evidenceOf(pwuId);
		expect(completionsOf(pwuId).map((c) => c.evidence)).toEqual([[evidence[0]!.id]]);
	});

	it('⛔ ONE observer per step: three tries that run 40 commands in all retain 32, and at most 32 are reviewed', async () => {
		// ⛔ The 32-run bound is the STEP's (`OBSERVED_PROCESS_RUN_LIMIT`), and the lane's whole-press worst case counts it once
		// (`PHASE7_UNIT_REVIEWER_CALLS` = (3 tries + 32 runs) × 6). An observer minted per try would retain 40, and review 40.
		const counts = [14, 14, 12];
		seam.script = (turn) => ({
			acts: Array.from({ length: counts[turn - 1] ?? 0 }, (_, i) =>
				run(['node', '--test', `t${turn}-${i}.test.js`], turn === 2 && i === 0 ? 'clean\n' : 'marked\n')
			),
			account: `Try ${turn}.`
		});
		// Each marked command's review is REJECTED with a finding, so the open findings fall (14, 13, …) and the loop goes on.
		seam.review = (p) => (isCommandReview(p) && stdoutOf(p) === 'marked' ? floorReply({ statement: 'Marked.' }) : undefined);
		const pwuId = await modelWorkUnit();

		await beginExecute(pwuId);

		expect(seam.turns, 'arrangement: the loop did not run three tries').toHaveLength(3);
		const reviewed = seam.prompts.filter(isCommandReview).map(commandOf);
		expect(reviewed, 'more commands were reviewed than the step retains').toHaveLength(32);
		expect(evidenceOf(pwuId), 'more commands became evidence than the step retains').toHaveLength(32);
		// ⭐ The third try's 12: 4 retained (28 + 4 = 32), 8 past the bound, declared on its work product's review.
		expect(reviewed.filter((c) => c.includes('"t3-')), 'the third try’s retained runs').toHaveLength(4);
		const lastWorkProduct = seam.prompts.filter(isWorkProductReview).at(-1)!;
		expect(lastWorkProduct, 'the runs past the bound are not declared').toContain(
			"(8 runs past the step's bound of 32 took numbers missing above: none is retained, and none is reviewed.)"
		);
	});
});

describe('⭐⭐ package N — D10: the work-product review is shown the finished work; D12: the read’s own review is narrowed', () => {
	const COMMONJS = "'use strict';\nconst fs = require('node:fs');\nmodule.exports = { count };\n";
	const ESM = "import fs from 'node:fs';\nexport function count(text) {\n  return text.split(/\\s+/).length;\n}\n";

	it('⭐ a pre-existing CommonJS file read and then rewritten to ESM: the work product is judged on the FINAL file, and the read’s review is scoped to the read', async () => {
		// THE RED (run-12 cases 18-23's shape; `REG-F-579`): the work product's review was given the answer alone, so no review
		// saw the file the unit delivered — and each read of the file's earlier state was judged against the whole obligation.
		const pwuId = await modelWorkUnit();
		await workspaceOf(pwuId).writeFile('src/wordfreq.js', COMMONJS);
		seam.script = () => ({
			acts: [run(['cat', 'src/wordfreq.js'], COMMONJS), write('src/wordfreq.js', ESM)],
			account: 'Rewrote the module as an ES module.'
		});

		const result = await beginExecute(pwuId);

		expect(result.data?.error, 'arrangement: the clean step did not complete').toBeUndefined();
		const workProduct = seam.prompts.find(isWorkProductReview)!;
		expect(workProduct, 'the work product’s review was not shown the changed file').toContain('Changed "src/wordfreq.js":');
		expect(workProduct, 'the work product’s review was not shown the FINAL file’s text').toContain(ESM.trimEnd());
		expect(workProduct, 'the work product’s review was shown the file’s earlier state').not.toContain("module.exports = { count };");
		expect(workProduct, 'the work product’s review was not shown the step’s sequence, in order').toContain(
			'Try 1:\n  1. ran ["cat","src/wordfreq.js"] — exit 0\n  2. wrote "src/wordfreq.js"'
		);
		// ⭐ D12 — and the read's own review asks only what the account says of THAT result, its place in the sequence named.
		const read = seam.prompts.find(isCommandReview)!;
		expect(read, 'the read’s review does not carry the scoping sentence').toContain(SCOPE);
		expect(read, 'the read’s review does not name its place in the step’s sequence').toContain(
			'  1. ran ["cat","src/wordfreq.js"] — exit 0 ← this command\n  2. wrote "src/wordfreq.js"'
		);
		expect(read, 'the read’s review still asks the obligation question').not.toContain(
			'You are reviewing one command result and the account the agent gave of its work'
		);
	});

	it('⭐ CONTROL — a file the unit did not change is not shown as changed; none changed says so', async () => {
		const pwuId = await modelWorkUnit();
		await workspaceOf(pwuId).writeFile('README.md', '# untouched\n');
		seam.script = () => ({ acts: [run(['ls'], 'README.md\n')], account: 'Listed the workspace.' });

		await beginExecute(pwuId);

		const workProduct = seam.prompts.find(isWorkProductReview)!;
		expect(workProduct).toContain('The unit changed no file in its workspace since its step began, as the host read it after try 1.');
		expect(workProduct, 'an untouched file was shown as changed').not.toContain('"README.md":');
	});

	it('⛔ package N’s check, finding 6 — a workspace whose listing throws after a try FAILS THE STEP with its reason: never an escape, never a step left RUNNING', async () => {
		// ⛔ RED BEFORE, driven: the action threw — the port's `list()` is the one method that still throws (a file removed between
		// the walk and its stat) — so the work product was recorded and the step left RUNNING, with no failure recorded.
		const pwuId = await modelWorkUnit();
		seam.script = () => ({ acts: [write('src/report.md', '# The report\n')], account: 'Wrote the report.' });
		const workspace = workspaceOf(pwuId) as { list: Workspace['list'] };
		const listed = workspace.list.bind(workspace);
		let lists = 0;
		// The baseline, before the first try, is read; the manifest after the try is not.
		workspace.list = async () => {
			lists += 1;
			if (lists > 1) throw new Error("ENOENT: no such file or directory, lstat 'src/gone.md'");
			return listed();
		};

		const result = await beginExecute(pwuId);

		expect(result.data?.error, 'the failure was not reported with its reason').toMatch(
			/^The model invocation did not run to its review: the host could not read the unit's workspace after try 1: ENOENT/
		);
		const plan = listByType(getEngine(), 'EXECUTION_PLAN').find((p) => p.state.workUnitId === pwuId)!;
		const step = (plan.state.steps as { stepState?: string }[])[0]!;
		const failed = getEngine()
			.readAllEvents()
			.filter((e) => e.eventType === 'ExecutionStepFailed' && e.aggregateId === plan.id)
			.map((e) => (e.payload as { failureReason?: string }).failureReason);
		expect([step.stepState, failed], 'the step was left RUNNING, or failed with no reason').toEqual([
			'FAILED',
			["the host could not read the unit's workspace after try 1: ENOENT: no such file or directory, lstat 'src/gone.md'"]
		]);
		expect(seam.prompts, 'a review was asked without the finished work').toEqual([]);
	});

	it('⛔ package N’s check, finding 6 — a view the content plane will not record FAILS THE STEP with its reason, as an unreadable workspace does', async () => {
		const pwuId = await modelWorkUnit();
		seam.script = () => ({ acts: [write('src/report.md', '# The report\n')], account: 'Wrote the report.' });
		seam.viewRecordFails = 'the content store is read-only';

		const result = await beginExecute(pwuId);

		expect(result.data?.error).toBe(
			'The model invocation did not run to its review: the host could not record the files the unit changed after try 1: the content store is read-only'
		);
		const plan = listByType(getEngine(), 'EXECUTION_PLAN').find((p) => p.state.workUnitId === pwuId)!;
		expect((plan.state.steps as { stepState?: string }[])[0]?.stepState, 'the step was left RUNNING').toBe('FAILED');
		expect(seam.prompts, 'a review was asked of a try whose view is on no record').toEqual([]);
	});
});

// ── ⭐⭐ `JAN-EXEC` Phase 7, package O — D22, A WORK RE-RUN'S FINISHED WORK (design revision 3; `mn-facts.md`) ───────────────────
// Package N took a fresh baseline at every step, a work re-run's included, so a file the refused attempt wrote and the re-run
// left alone was in the re-run's baseline and out of its view: its review could read a mandated file as absent. D22: the
// view's changed files are counted from the unit's FIRST step's baseline, recorded on the content plane under a name derived
// from the unit (`baselineNameOf`), hash-checked on read.
describe('⭐⭐ package O — D22: a work re-run’s view counts the unit’s changes from its FIRST step’s baseline', () => {
	/** A model unit whose first attempt writes `docs/required.md` and is refused at its review; then its work re-run. */
	const refusedThenRerun = async (rerunActs: readonly TurnAct[]) => {
		const pwuId = await modelWorkUnit();
		// A file the workspace holds before the unit's first step: no change of the unit's, in any view.
		await workspaceOf(pwuId).writeFile('README.md', '# Present before the unit began\n');
		seam.script = (turn) =>
			turn === 1
				? { acts: [write('docs/required.md', '# Required\n')], account: 'Wrote the required document.' }
				: { acts: rerunActs, account: 'The required document is in place; nothing else was needed.' };
		// The first attempt's review fails at the transport: it does not conclude, so the unit waits and its work re-run is
		// offered (RD3).
		let down = true;
		seam.review = (p) => {
			if (down && isWorkProductReview(p)) throw new Error('devin exited with code 1: connection reset by peer');
			return undefined;
		};
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: the first attempt’s review concluded').toMatch(
			/VALIDATOR_EXECUTION_FAILED/
		);
		down = false;
		seam.prompts.length = 0;
		const rerun = (await actions.rerunWork(
			actionEvent('rerunWork', { pwuId, rationale: 'The reviewer failed at the transport; run the work again.' }) as never
		)) as { advanced?: string; data?: { error?: string } };
		expect([rerun.advanced, rerun.data?.error], 'arrangement: the work re-run').toEqual(['work-rerun', undefined]);
		const reviewed = seam.prompts.filter(isWorkProductReview);
		expect(reviewed, 'arrangement: the re-run’s work product was not reviewed once').toHaveLength(1);
		return reviewed[0]!;
	};

	it('⭐ THE PREDICTED RED — a refused attempt writes a required file and its work re-run leaves it alone: the re-run’s view still lists it, added since the unit began', async () => {
		const prompt = await refusedThenRerun([]);
		// ⛔ MOVED 2026-10-31 (`JAN-EXEC` Phase 7, package X; design D31, revision 5) — ~~`toContain('Added "docs/required.md":')`~~: a
		// work re-run's view now carries, beside each file it lists, what THIS step did to it — this one it left alone.
		expect(prompt, 'the re-run’s view lost the file its refused attempt wrote').toContain('Added "docs/required.md" — the same as when this step began:');
		expect(prompt, 'the re-run’s view does not show the file’s text').toContain('# Required');
	});

	it('⭑ CONTROL — a file the workspace held before the unit’s FIRST step began is no change of the unit’s, in the re-run’s view either; a file the re-run itself writes is', async () => {
		const prompt = await refusedThenRerun([write('docs/notes.md', '# Notes\n')]);
		expect(prompt, 'a file present before the unit began was shown as its change').not.toContain('"README.md":');
		// ⛔ MOVED 2026-10-31 (package X; design D31) — ~~`toContain('Added "docs/notes.md":')`~~: marked, this step added it.
		expect(prompt, 'the re-run’s own file was not shown').toContain('Added "docs/notes.md" — added in this step:');
	});
});

// ── ⭐⭐ `JAN-EXEC` Phase 7, package O-2 — D28, A RE-RUN'S WORDING (design revision 4; `REG-D-137`; `REG-F-583`) ─────────────────────
// After D22 a work re-run's view lists the files counted from the unit's FIRST step, while its sequence is the re-run's alone —
// and the review read "since its step began" above it. D28: the view of a step whose files are counted from an EARLIER step's
// baseline is marked a work re-run (`Deliverable.workRerun`), so the review, and the sign-off reading the view back, say so; a
// unit's first step is never marked, so its prompts stay byte for byte as they were.
describe('⭐⭐ package O-2 — D28: the try loop marks a work re-run’s view — counted from an EARLIER step’s baseline — and never a first step’s', () => {
	/** The host's tenant prefix on the content plane (`EXECUTION_TENANT_PREFIX`, the route's own). */
	const TENANT = 'tnt-local';
	/** A model unit whose first attempt writes `docs/required.md` and is refused at its review; then its work re-run, clean. */
	const refusedThenRerun = async (rerunActs: readonly TurnAct[]) => {
		const pwuId = await modelWorkUnit();
		seam.script = (turn) =>
			turn === 1
				? { acts: [write('docs/required.md', '# Required\n')], account: 'Wrote the required document.' }
				: { acts: rerunActs, account: 'The required document is in place; this step ran the check.' };
		let down = true;
		seam.review = (p) => {
			if (down && isWorkProductReview(p)) throw new Error('devin exited with code 1: connection reset by peer');
			return undefined;
		};
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: the first attempt’s review concluded').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		const first = seam.prompts.find(isWorkProductReview);
		down = false;
		seam.prompts.length = 0;
		const rerun = (await actions.rerunWork(
			actionEvent('rerunWork', { pwuId, rationale: 'The reviewer failed at the transport; run the work again.' }) as never
		)) as { advanced?: string; data?: { error?: string } };
		expect([rerun.advanced, rerun.data?.error], 'arrangement: the work re-run').toEqual(['work-rerun', undefined]);
		const reviewed = seam.prompts.filter(isWorkProductReview);
		expect([first, reviewed.length], 'arrangement: the first step’s review, and the re-run’s, once').toEqual([expect.any(String), 1]);
		return { pwuId, first: first!, rerun: reviewed[0]! };
	};
	/** Each try's view the unit's steps recorded, read back by the name it is bound to (D23), in the order of their attempts. */
	const recordedViewsOf = async (pwuId: string) => {
		const attempts = [
			...new Set(
				listByType(getEngine(), 'ARTIFACT')
					.filter((a) => a.state.producingPwuId === pwuId)
					.map((a) => String(a.state.producingExecutionAttemptId))
			)
		];
		return Promise.all(
			attempts.map(async (attemptKey) => {
				const ref = await namedViewOf(getArtifactStore(), TENANT, attemptKey, 1);
				const read = ref ? await readDeliverableView(getArtifactStore(), ref) : undefined;
				return read?.ok ? read.view.deliverable : undefined;
			})
		);
	};

	it('⭐ THE PREDICTED RED — a refused attempt writes a file and its work re-run leaves it alone: the re-run’s recorded view is marked a work re-run; the first step’s view is not', async () => {
		const { pwuId } = await refusedThenRerun([run(['node', '--test'], '1 passed\n')]);
		const [first, rerun] = await recordedViewsOf(pwuId);
		expect([first !== undefined, rerun !== undefined], 'arrangement: each step’s view, recorded and read back').toEqual([true, true]);
		expect(rerun!.files.map((f) => f.path), 'arrangement: the re-run’s view inherits the refused attempt’s file (D22)').toEqual(['docs/required.md']);
		expect(rerun!.workRerun, 'the re-run’s view, counted from the unit’s first step, is not marked a work re-run').toBe(true);
		expect(Object.keys(first!), 'the unit’s first step’s view carries a mark — its record no longer reads as before').toEqual(['afterTry', 'files', 'sequence']);
	});

	it('⭐ the re-run’s review is told so — its files counted from the unit’s first step, an earlier step’s among them, its sequence this step’s alone; the first step’s review reads today’s words', async () => {
		const { first, rerun } = await refusedThenRerun([run(['node', '--test'], '1 passed\n')]);
		// ⛔ MOVED 2026-10-26 (package O-2's check, finding 1): ~~"— so a file an earlier step changed is among them —"~~ in both
		// sentences: an earlier step's file CAN be among them — the host cannot know that an earlier step changed a file it lists,
		// and a marked view can list none.
		expect(rerun, 'the re-run’s subject does not say its files are counted from the unit’s first step').toContain(
			"then the files the unit changed in its workspace since its first step began, as the host read them after this step's last try — so a file an earlier step changed can be among them — then this step's writes and runs in the host's order, which are this step's alone."
		);
		// ⛔ MOVED 2026-10-31 (`JAN-EXEC` Phase 7, package X; design D31, revision 5) — ~~"… and the writes and runs below are this
		// step's alone. Each path, as JSON, …"~~ and ~~`toContain('Added "docs/required.md":')`~~: the re-run's view now carries, beside
		// each file it lists, what THIS step did to it, and its heading the one clause saying what the marks mean (D31's own tests
		// below); D28's words stand around them unchanged.
		expect(rerun.split('\n'), 'the re-run’s heading over its inherited file does not say so').toContain(
			"The files the unit changed in its workspace since its first step began, as the host read them after try 1 of this step — so a file an earlier step changed can be among them, and the writes and runs below are this step's alone. Beside each path, the host says what this step did to that file, against the workspace as the host read it when this step began. Each path, as JSON, and what changed are the host's record; each file's text, between fence lines, is the file's own:"
		);
		expect(rerun, 'arrangement: the re-run’s view lists the inherited file').toContain('Added "docs/required.md" — the same as when this step began:');
		expect(rerun, 'the re-run’s review still reads the first step’s words').not.toContain('since its step began');
		// ⭑ CONTROL, the unit's first step: today's words, and none of the re-run's.
		expect(first, 'the first step’s review moved').toContain(
			"then the files the unit changed in its workspace since its step began, as the host read them after its last try, then the step's writes and runs in the host's order."
		);
		expect(first, 'the first step’s review reads a re-run’s words').not.toContain('since its first step began');
	});
});

// ── ⭐⭐ `JAN-EXEC` Phase 7, package X — D31 (`REG-D-140`; `REG-F-589`; design §10.3, D31, revision 5) — WHAT THIS STEP DID, FILE BY FILE ──
// ⛔ RED BEFORE THE BUILD: a work re-run took no manifest at its own start, so its view could say only where its files are counted
// from (D28), never which of them this step changed: a file it only read had the form of one it wrote (v12's `W12-CSV-RERUN-RR-07`,
// a claimed fix to a file only read, SATISFIED 3 of 3). ⭐ D31: the re-run takes a manifest at its own start, before its producer
// opens, beside the unit's baseline; a workspace that cannot be read then fails the step; each file its view lists carries what this
// step did to it, recorded in the view, shown on the file's line, and read back on a re-review. ⛔ A unit's first step carries none.
describe('⭐⭐ package X — D31: a work re-run takes a manifest at its own start, before its producer opens, and each file its view lists says what this step did to it', () => {
	/** The host's tenant prefix on the content plane (`EXECUTION_TENANT_PREFIX`, the route's own). */
	const TENANT = 'tnt-local';
	/**
	 * A model unit whose first attempt writes `docs/required.md` and `docs/draft.md` and is refused at its review (the transport
	 * fails, so it waits); then its work re-run, which does `rerunActs`, its review clean.
	 */
	const refusedThenRerun = async (rerunActs: readonly TurnAct[], beforeRerun?: () => void) => {
		const pwuId = await modelWorkUnit();
		seam.script = (turn) =>
			turn === 1
				? { acts: [write('docs/required.md', '# Required\n'), write('docs/draft.md', '# Draft\n')], account: 'Wrote the required document and a draft.' }
				: { acts: rerunActs, account: 'The required document is in place; this step finished the draft and added the notes.' };
		let down = true;
		seam.review = (p) => {
			if (down && isWorkProductReview(p)) throw new Error('devin exited with code 1: connection reset by peer');
			return undefined;
		};
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: the first step’s review concluded').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		const first = seam.prompts.find(isWorkProductReview);
		expect([seam.opens, seam.turns.length], 'arrangement: the first step opened one session and took one turn').toEqual([1, 1]);
		down = false;
		seam.prompts.length = 0;
		beforeRerun?.();
		const rerun = (await actions.rerunWork(
			actionEvent('rerunWork', { pwuId, rationale: 'The reviewer failed at the transport; run the work again.' }) as never
		)) as { advanced?: string; data?: { error?: string } };
		return { pwuId, first: first!, rerun, reviewed: seam.prompts.filter(isWorkProductReview) };
	};
	/** Each try-1 view the unit's attempts recorded, read back by the name it is bound to (D23), in the order of their attempts. */
	const recordedViewsOf = async (pwuId: string) => {
		const attempts = [
			...new Set(
				listByType(getEngine(), 'ARTIFACT')
					.filter((a) => a.state.producingPwuId === pwuId)
					.map((a) => String(a.state.producingExecutionAttemptId))
			)
		];
		return Promise.all(
			attempts.map(async (attemptKey) => {
				const ref = await namedViewOf(getArtifactStore(), TENANT, attemptKey, 1);
				const read = ref ? await readDeliverableView(getArtifactStore(), ref) : undefined;
				return read?.ok ? read.view.deliverable : undefined;
			})
		);
	};
	/** ⭐ D31 — the clause a marked re-run's heading gains, restated byte for byte (design §10.3's illustrative wording). */
	const MARKS_CLAUSE =
		'Beside each path, the host says what this step did to that file, against the workspace as the host read it when this step began.';
	/** The re-run's acts below: it reads the required document, finishes the draft and adds the notes. */
	const RERUN_ACTS = [run(['cat', 'docs/required.md'], '# Required\n'), write('docs/draft.md', '# Final\n'), write('docs/notes.md', '# Notes\n')];

	it('⭐ THE PREDICTED RED — the re-run’s recorded view: each file it lists carries what THIS step did to it — the one it only read the same as when it began, the one it rewrote changed, the one it wrote added; the first step’s view carries no mark', async () => {
		const { pwuId, rerun } = await refusedThenRerun(RERUN_ACTS);
		expect([rerun.advanced, rerun.data?.error], 'arrangement: the work re-run').toEqual(['work-rerun', undefined]);
		const [first, rerunView] = await recordedViewsOf(pwuId);
		expect([first !== undefined, rerunView !== undefined], 'arrangement: each step’s view, recorded and read back').toEqual([true, true]);
		expect(rerunView!.workRerun, 'arrangement: the re-run’s view is marked a work re-run (D28)').toBe(true);
		expect(
			rerunView!.files.map((f) => [f.path, f.change, f.inThisStep]),
			'a file the re-run’s view lists does not carry what this step did to it'
		).toEqual([
			['docs/draft.md', 'ADDED', 'CHANGED'],
			['docs/notes.md', 'ADDED', 'ADDED'],
			['docs/required.md', 'ADDED', 'UNCHANGED']
		]);
		// ⭑ CONTROL — the unit's first step: its files are its own step's changes by construction, so none carries a mark.
		expect(first!.files.map((f) => Object.keys(f)), 'the first step’s view carries a mark — its record no longer reads as before').toEqual([
			['path', 'change', 'content'],
			['path', 'change', 'content']
		]);
	});

	it('⭐ the re-run’s review is shown each mark on its file’s line, and its heading says what the marks mean; the first step’s review none of it', async () => {
		const { first, rerun, reviewed } = await refusedThenRerun(RERUN_ACTS);
		expect([rerun.advanced, reviewed.length], 'arrangement: the work re-run, its work product reviewed once').toEqual(['work-rerun', 1]);
		const lines = reviewed[0]!.split('\n');
		for (const line of [
			'Added "docs/draft.md" — changed in this step:',
			'Added "docs/notes.md" — added in this step:',
			'Added "docs/required.md" — the same as when this step began:'
		])
			expect(lines, `the re-run’s review does not show the mark: ${line}`).toContain(line);
		expect(
			lines,
			'the re-run’s heading does not say what the marks mean'
		).toContain(
			`The files the unit changed in its workspace since its first step began, as the host read them after try 1 of this step — so a file an earlier step changed can be among them, and the writes and runs below are this step's alone. ${MARKS_CLAUSE} Each path, as JSON, and what changed are the host's record; each file's text, between fence lines, is the file's own:`
		);
		// ⭑ CONTROL — the unit's first step: no mark, no clause.
		for (const words of ['in this step:', 'the same as when this step began', MARKS_CLAUSE])
			expect(first, `the first step’s review reads a re-run’s mark: ${words}`).not.toContain(words);
		expect(first.split('\n'), 'arrangement: the first step’s review lists its files, unmarked').toContain('Added "docs/required.md":');
	});

	it('⭐ the start manifest is taken BEFORE the producer opens: a file the producer’s session leaves as it opens is marked added in this step', async () => {
		const { pwuId, rerun } = await refusedThenRerun(RERUN_ACTS, () => {
			seam.onOpen = async (ws) => {
				await ws.writeFile('docs/opened.md', '# Left by the session as it opened\n');
			};
		});
		expect([rerun.advanced, rerun.data?.error], 'arrangement: the work re-run').toEqual(['work-rerun', undefined]);
		const [, rerunView] = await recordedViewsOf(pwuId);
		expect(
			rerunView!.files.find((f) => f.path === 'docs/opened.md')?.inThisStep,
			'the re-run’s start manifest was taken after its producer opened: what the session did reads as the same as when the step began'
		).toBe('ADDED');
	});

	it('⛔ a workspace the host cannot read at the re-run’s start FAILS the step, in its own words, before its producer opens — never a re-run reviewed with no mark', async () => {
		const { pwuId, rerun } = await refusedThenRerun(RERUN_ACTS, () => {
			seam.manifestFailsNext = 'EIO: the workspace could not be listed';
		});
		expect(rerun.data?.error, 'an unreadable workspace at the re-run’s start did not fail the step in its own words').toBe(
			"The model invocation did not run: the host could not read the unit's workspace at this step's start: EIO: the workspace could not be listed"
		);
		expect([seam.opens, seam.turns.length], 'the re-run’s producer opened, or took a turn, over a workspace the host could not read').toEqual([1, 1]);
		expect(completionsOf(pwuId), 'the failed re-run completed a step').toEqual([]);
	});

	// ⭐ Design §10.3, predicted red 2's last limb (extending package O-2's check, finding 2, below): the re-review reads the refused
	// try's view back from the record (RD7) and hands its deliverable on whole, so the marks the try was shown are shown again.
	it('⭐ the re-review of the re-run’s REFUSED try reads its marks back from the record: each on its file’s line, and the heading’s clause', async () => {
		const pwuId = await modelWorkUnit();
		seam.script = (turn) =>
			turn === 1
				? { acts: [write('docs/required.md', '# Required\n'), write('docs/draft.md', '# Draft\n')], account: 'Wrote the required document and a draft.' }
				: { acts: RERUN_ACTS, account: 'The required document is in place; this step finished the draft and added the notes.' };
		// Every work product's review fails at the transport until the re-review: the first step's, then its work re-run's.
		let down = true;
		seam.review = (p) => {
			if (down && isWorkProductReview(p)) throw new Error('devin exited with code 1: connection reset by peer');
			return undefined;
		};
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: the first step’s review concluded').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		const rerun = (await actions.rerunWork(
			actionEvent('rerunWork', { pwuId, rationale: 'The reviewer failed at the transport; run the work again.' }) as never
		)) as { advanced?: string; data?: { error?: string } };
		expect(rerun.data?.error, 'arrangement: the work re-run’s review concluded').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		down = false;
		seam.prompts.length = 0;

		const reReviewed = (await actions.rerunReview(
			actionEvent('rerunReview', { pwuId, rationale: 'The reviewer failed at the transport; review it again.' }) as never
		)) as { advanced?: string; data?: { error?: string } };

		expect([reReviewed.advanced, reReviewed.data?.error], 'arrangement: the re-review').toEqual(['review-rerun', undefined]);
		const reReview = seam.prompts.find(isWorkProductReview)?.split('\n') ?? [];
		for (const line of [
			'Added "docs/draft.md" — changed in this step:',
			'Added "docs/notes.md" — added in this step:',
			'Added "docs/required.md" — the same as when this step began:'
		])
			expect(reReview, `the re-review does not show the mark the refused try was shown: ${line}`).toContain(line);
		expect(reReview, 'the re-review’s heading does not say what the marks mean').toContain(
			`The files the unit changed in its workspace since its first step began, as the host read them after try 1 of this step — so a file an earlier step changed can be among them, and the writes and runs below are this step's alone. ${MARKS_CLAUSE} Each path, as JSON, and what changed are the host's record; each file's text, between fence lines, is the file's own:`
		);
	});
});

describe('⭐⭐ package N — D11: the declared reviews at sign-off are shown the finished work; a re-review is shown what the refused try was', () => {
	/** A MODEL work unit of a type that declares `pol_requirement_coverage`, of a kind it governs — published, instantiated. */
	async function declaringModelUnit(): Promise<string> {
		const pwaId = mintUiId('pwa');
		const typeId = mintUiId('pwut');
		const steps: readonly [string, string, string, Record<string, unknown>][] = [
			['CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { pwaId, name: 'Requirements PWA', description: 'd', domain: 'software', version: '0.1.0' }],
			[
				'DefinePwuType',
				'PWU_TYPE',
				typeId,
				{
					pwuTypeId: typeId,
					pwaId,
					pwuKind: 'REQUIREMENT_DEFINITION',
					name: 'Requirements',
					purpose: 'Write the requirements',
					isRoot: true,
					permittedChildTypeIds: [],
					requiredInputs: [],
					requiredOutputs: [],
					requiredAssurancePolicyIds: ['pol_requirement_coverage'],
					workDischarge: 'MODEL',
					promptTemplate: {
						templateText: 'Write the requirements of {subject}.',
						templateVersion: 1,
						declaredPlaceholders: ['subject'],
						status: 'ACTIVE'
					}
				}
			],
			['SubmitPwaForReview', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
			['ValidatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
			['PublishPwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, { rootPwuTypeId: typeId }]
		];
		for (const [commandType, aggregateType, aggregateId, payload] of steps) {
			const r = dispatch(commandType, aggregateType, aggregateId, payload);
			expect(r.status, `arrangement: ${commandType} — ${r.error?.message ?? ''}`).toBe('ACCEPTED');
		}
		const created = (await undertakings.create(
			actionEvent('create', {
				name: 'Declared Demo',
				pwaId,
				'risk.consequence': 'HIGH',
				'risk.uncertainty': 'MEDIUM',
				'risk.irreversibility': 'LOW',
				'risk.securitySensitivity': 'LOW',
				'risk.regulatoryExposure': 'NONE'
			}) as never
		)) as { created?: string };
		expect(created.created, 'arrangement: the Undertaking').toBeDefined();
		return listPwus(getEngine(), created.created!).find((p) => p.state.pwuTypeId === typeId)!.id;
	}

	const recordAssurance = async (pwuId: string) =>
		(await actions.recordAssurance(actionEvent('recordAssurance', { pwuId }) as never)) as { data?: { error?: string } };

	it('⭐ a declared review’s input holds the unit’s changed files and its step’s sequence, as recorded at its completion', async () => {
		// THE RED (design D11): the declared reviews judged the work products and commands alone — `REG-F-522`'s gap on this plane.
		const pwuId = await declaringModelUnit();
		seam.script = () => ({
			acts: [write('docs/requirements.md', '# Requirements\nR1. Count words.\n'), run(['cat', 'docs/requirements.md'], '# Requirements\n')],
			account: 'Wrote the requirements.'
		});
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();

		await recordAssurance(pwuId);

		const declared = seam.prompts.find((p) => p.includes('declared assurance policy'));
		expect(declared, 'arrangement: no declared review was asked').toBeDefined();
		expect(declared, 'the declared review was not shown the unit’s changed file').toContain(
			'"files":[{"workUnit":"Requirements","path":"docs/requirements.md","change":"ADDED","text":"# Requirements\\nR1. Count words.\\n"}]'
		);
		expect(declared, 'the declared review was not shown the step’s sequence').toContain(
			'"sequence":[{"workUnit":"Requirements","try":1,"act":1,"wrote":"docs/requirements.md"},{"workUnit":"Requirements","try":1,"act":2,"ran":["cat","docs/requirements.md"],"exitCode":0,"timedOut":false}]'
		);
	});

	// ⭐⭐ `JAN-EXEC` Phase 7, package N's check, finding 2 (design D11) — MOVED DELIBERATELY: ~~CONTROL — a unit whose admitted try
	// ran no command has no view on the record: its declared review is told so~~. That pinned the gap: only a try's command
	// evidence pointed at its view, so a write-only try's declared reviews were shown no file. The completion points at the
	// admitted try's view now (`structuredResult.deliverableView`), and the sign-off reads it from there.
	const WROTE_ONLY = '"files":[{"workUnit":"Requirements","path":"docs/requirements.md","change":"ADDED","text":"# Requirements\\n"}]';
	const WROTE_ONLY_SEQUENCE = '"sequence":[{"workUnit":"Requirements","try":1,"act":1,"wrote":"docs/requirements.md"}]';
	const NO_RECORD =
		'The host holds no record of the files the work unit "Requirements" changed, or of its step\'s writes and runs: its last try ran no command, so no command evidence carries that record, and nothing of it is in "files" or "sequence" above.';

	it('⭐ package N’s check, finding 2 — a unit whose admitted try ran NO command: its declared review is shown its changed files and its sequence, read from its completion', async () => {
		// ⛔ RED BEFORE, driven: '"files":[]' and the host's line that it holds no record — the view was recorded, and nothing
		// on the record a sign-off reads pointed at it.
		const pwuId = await declaringModelUnit();
		seam.script = () => ({ acts: [write('docs/requirements.md', '# Requirements\n')], account: 'Wrote the requirements.' });
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();

		await recordAssurance(pwuId);

		const declared = seam.prompts.find((p) => p.includes('declared assurance policy'))!;
		expect(declared, 'the declared review was not shown the write-only try’s changed file').toContain(WROTE_ONLY);
		expect(declared, 'the declared review was not shown the write-only try’s sequence').toContain(WROTE_ONLY_SEQUENCE);
		expect(declared, 'a view on the record was said to be on none').not.toContain(NO_RECORD);
	});

	it('⭐ package N’s check, finding 2 — and the RE-RUN of that unit’s declared review is shown them too', async () => {
		const pwuId = await declaringModelUnit();
		seam.script = () => ({ acts: [write('docs/requirements.md', '# Requirements\n')], account: 'Wrote the requirements.' });
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();
		// The declared review fails at the transport: it does not conclude, so its re-run is offered (`REG-D-112` (a)).
		let down = true;
		seam.review = (p) => {
			if (down && p.includes('declared assurance policy')) throw new Error('devin exited with code 1: connection reset by peer');
			return undefined;
		};
		await recordAssurance(pwuId);
		down = false;
		seam.prompts.length = 0;

		const rerun = (await actions.rerunDeclaredReviews(
			actionEvent('rerunDeclaredReviews', { pwuId, rationale: 'The declared review failed at the transport; run it again.' }) as never
		)) as { advanced?: string; data?: { error?: string } };

		expect([rerun.advanced, rerun.data?.error], 'arrangement: the declared re-run').toEqual(['declared-reviews-rerun', undefined]);
		const declared = seam.prompts.find((p) => p.includes('declared assurance policy'));
		expect(declared, 'arrangement: no declared review was re-run').toBeDefined();
		expect(declared, 'the re-run declared review was not shown the changed file').toContain(WROTE_ONLY);
		expect(declared, 'the re-run declared review was not shown the sequence').toContain(WROTE_ONLY_SEQUENCE);
	});

	// ── ⭐⭐ `JAN-EXEC` Phase 7, package O-2 — D28 (design revision 4; `REG-D-137`) — THE SIGN-OFF OF A UNIT WHOSE WORK WAS RE-RUN ─────
	/** The work products a declared review's line shows, each with its unit and its mark, parsed from the prompt. */
	const declaredProductsOf = (prompt: string) => {
		const lines = prompt.split('\n').filter((l) => l.startsWith('{"workProducts":'));
		expect(lines, 'arrangement: the declared review shows its work on one line').toHaveLength(1);
		return (JSON.parse(lines[0]!) as { workProducts: { workUnit: string; workRerun?: unknown }[] }).workProducts.map((w) => [w.workUnit, w.workRerun]);
	};
	/**
	 * ⭐ D28 — the clause a declared subject gains when a unit of its work is marked, restated byte for byte. ⛔ MOVED 2026-10-26
	 * (package O-2's check, finding 1): ~~", so a file an earlier step changed is among them,"~~ — "can be among them".
	 */
	const RERUN_CLAUSE =
		'with the exit the host recorded; and a work product marked "workRerun" was made by a step that re-ran its unit’s work: that unit’s "files" are counted from its first step, so a file an earlier step changed can be among them, and its "sequence" is that step’s alone:';

	it('⭐ package O-2 (D28) — a unit signed off after its WORK RE-RUN: its declared review reads the view back marked, so the unit’s work product carries the mark and the subject says what it means', async () => {
		const pwuId = await declaringModelUnit();
		seam.script = (turn) =>
			turn === 1
				? { acts: [write('docs/requirements.md', '# Requirements\n')], account: 'Wrote the requirements.' }
				: { acts: [run(['cat', 'docs/requirements.md'], '# Requirements\n')], account: 'The requirements are in place; read them back.' };
		let down = true;
		seam.review = (p) => {
			if (down && isWorkProductReview(p)) throw new Error('devin exited with code 1: connection reset by peer');
			return undefined;
		};
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: the first attempt’s review concluded').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		down = false;
		const rerun = (await actions.rerunWork(
			actionEvent('rerunWork', { pwuId, rationale: 'The reviewer failed at the transport; run the work again.' }) as never
		)) as { advanced?: string; data?: { error?: string } };
		expect([rerun.advanced, rerun.data?.error], 'arrangement: the work re-run').toEqual(['work-rerun', undefined]);
		seam.prompts.length = 0;

		await recordAssurance(pwuId);

		const declared = seam.prompts.find((p) => p.includes('declared assurance policy'));
		expect(declared, 'arrangement: no declared review was asked').toBeDefined();
		expect(declared, 'arrangement: the sign-off was not shown the file the refused attempt wrote').toContain(WROTE_ONLY);
		expect(declaredProductsOf(declared!), 'the re-run unit’s work product is not marked a work re-run’s').toEqual([['Requirements', true]]);
		expect(declared, 'the declared subject does not say what the mark means').toContain(RERUN_CLAUSE);
	});

	it('⭑ CONTROL (D28) — a unit signed off after its FIRST step: no mark on its work product, and no clause — its subject reads as before', async () => {
		const pwuId = await declaringModelUnit();
		seam.script = () => ({ acts: [write('docs/requirements.md', '# Requirements\n')], account: 'Wrote the requirements.' });
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();

		await recordAssurance(pwuId);

		const declared = seam.prompts.find((p) => p.includes('declared assurance policy'))!;
		expect(declaredProductsOf(declared), 'a first step’s work product was marked a work re-run’s').toEqual([['Requirements', undefined]]);
		expect(declared, 'a first step’s declared subject moved').toContain('and the path written or the command run with the exit the host recorded:');
		expect(declared, 'a first step’s declared review reads the re-run’s clause').not.toContain('workRerun');
	});

	// ⛔ MOVED 2026-10-26 (`JAN-EXEC` Phase 7, package O; design D23, revision 3) — ~~"⭑ CONTROL, the residual — a write-only try
	// REFUSED and re-reviewed: no record points at its view, so its re-review is shown the answer alone and its sign-off is told
	// the host holds no record"~~, which pinned the residual N disclosed: ~~the re-review shown no file~~ and ~~the sign-off's
	// `NO_RECORD` and `"files":[]`~~. D23 makes the view reachable WITHOUT A CONTRACT CHANGE: the host binds it, on the content
	// plane, to a name derived from its step's attempt and its try (`viewNameOf`), and the re-review resolves that name; the
	// re-review's completion points at the view it read, so the sign-off reads it there. The residual's shape stands below, as
	// the CONTROL: a view recorded BEFORE package O, which no name reaches.
	it('⭐ D23 (package O), THE PREDICTED RED — a write-only try REFUSED and re-reviewed: its re-review IS shown the view the refused try recorded, reached by its step and try; its sign-off reads it through the re-review’s completion', async () => {
		// ⚠ DISCLOSED, NOT FIXED (package N's check, finding 2): a refused try is named by no completion, and a try that ran no
		// command has no command evidence; every other record a try makes (`RecordArtifact`, `EnterExecutionStepWait`) takes a
		// strict payload with no field for a pointer. The view is recorded; nothing points at it. ⭐ Package O (D23): ~~nothing
		// points at it~~ — a name derived from its step and try reaches it, and the pointer is carried from there.
		const pwuId = await declaringModelUnit();
		seam.script = () => ({ acts: [write('docs/requirements.md', '# Requirements\n')], account: 'Wrote the requirements.' });
		let down = true;
		seam.review = (p) => {
			if (down && isWorkProductReview(p)) throw new Error('devin exited with code 1: connection reset by peer');
			return undefined;
		};
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: the work product’s review concluded').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		down = false;
		seam.prompts.length = 0;
		const rerun = (await actions.rerunReview(
			actionEvent('rerunReview', { pwuId, rationale: 'The reviewer failed at the transport; review it again.' }) as never
		)) as { data?: { error?: string } };
		expect(rerun.data?.error, 'arrangement: the re-review did not complete').toBeUndefined();
		// ⛔ MOVED (D23): ~~`.not.toContain('docs/requirements.md')`, "the residual moved: the re-review was shown files"~~.
		const reReview = seam.prompts.find(isWorkProductReview);
		expect(reReview, 'the re-review of a command-free refused try was not shown its recorded file').toContain(
			'Added "docs/requirements.md":'
		);
		expect(reReview, 'the re-review was not shown the refused try’s sequence').toContain('  1. wrote "docs/requirements.md"');

		await recordAssurance(pwuId);

		// ⛔ MOVED (D23): ~~`toContain(NO_RECORD)`, `toContain('"files":[]')`~~ — the host holds the record, and says what it holds.
		const declared = seam.prompts.find((p) => p.includes('declared assurance policy'))!;
		expect(declared, 'the sign-off was not shown the re-reviewed try’s file').toContain(WROTE_ONLY);
		expect(declared, 'the sign-off was not shown the re-reviewed try’s sequence').toContain(WROTE_ONLY_SEQUENCE);
		expect(declared, 'a view on the record was said to be on none').not.toContain(NO_RECORD);
	});

	it('⭑ CONTROL (D23) — a write-only try refused and re-reviewed whose view was recorded BEFORE package O, named by nothing: its re-review is shown the answer alone, and its sign-off is told the host holds no record of it', async () => {
		// The residual package N disclosed, kept true of the records it is still true of: a view put on the content plane and bound
		// to no name is reached by no reader.
		seam.viewsUnnamed = true;
		const pwuId = await declaringModelUnit();
		seam.script = () => ({ acts: [write('docs/requirements.md', '# Requirements\n')], account: 'Wrote the requirements.' });
		let down = true;
		seam.review = (p) => {
			if (down && isWorkProductReview(p)) throw new Error('devin exited with code 1: connection reset by peer');
			return undefined;
		};
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: the work product’s review concluded').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		down = false;
		seam.prompts.length = 0;
		const rerun = (await actions.rerunReview(
			actionEvent('rerunReview', { pwuId, rationale: 'The reviewer failed at the transport; review it again.' }) as never
		)) as { data?: { error?: string } };
		expect(rerun.data?.error, 'arrangement: the re-review did not complete').toBeUndefined();
		expect(seam.prompts.find(isWorkProductReview), 'a view no name reaches was shown').not.toContain('docs/requirements.md');

		await recordAssurance(pwuId);

		const declared = seam.prompts.find((p) => p.includes('declared assurance policy'))!;
		expect(declared, 'a view on no record was not named').toContain(NO_RECORD);
		expect(declared, 'an unrecorded view was shown as no file changed').toContain('"files":[]');
	});

	it('⭐ rerunReview re-runs a refused floor through the same builders: the re-review is shown the refused try’s finished work', async () => {
		// THE RED (design D9-D10; RD7): a re-review rebuilt the producing turn and each refused run, and nothing of the files.
		const pwuId = await modelWorkUnit();
		seam.script = () => ({
			acts: [write('src/report.md', '# The report\n'), run(['cat', 'src/report.md'], '# The report\n')],
			account: 'Wrote the report.'
		});
		// The work product's review fails at the transport on every call: it does not conclude, so the unit waits and a
		// re-review is offered (RD3).
		let down = true;
		seam.review = (p) => {
			if (down && isWorkProductReview(p)) throw new Error('devin exited with code 1: connection reset by peer');
			return undefined;
		};
		const refused = await beginExecute(pwuId);
		expect(refused.data?.error, 'arrangement: the work product’s review concluded').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		down = false;
		seam.prompts.length = 0;

		const rerun = (await actions.rerunReview(
			actionEvent('rerunReview', { pwuId, rationale: 'The reviewer failed at the transport; review it again.' }) as never
		)) as { advanced?: string; data?: { error?: string } };

		expect(rerun.data?.error, 'the re-review did not complete').toBeUndefined();
		const reReview = seam.prompts.find(isWorkProductReview);
		expect(reReview, 'arrangement: the work product was not re-reviewed').toBeDefined();
		expect(reReview, 'the re-review was not shown the refused try’s changed file').toContain('Added "src/report.md":');
		expect(reReview, 'the re-review was not shown the refused try’s sequence').toContain(
			'  1. wrote "src/report.md"\n  2. ran ["cat","src/report.md"] — exit 0'
		);
	});

	it('⭐ D9 — a stopped unit is the REFUSED try’s: a re-review re-runs that try’s refused floors alone, and completes naming that try’s evidence — an earlier try’s concluded refusal stays on the record, and decides nothing', async () => {
		// ⛔ Each try's runs are joined in the try now, so one attempt holds every try's command evidence. Read whole, the first
		// try's REJECTED command would make the stop CONCLUDED — no re-review offered (`REG-D-105` (3)) — and B's completion would
		// name evidence no completion of the refused try named.
		const pwuId = await modelWorkUnit();
		seam.script = (turn) => ({ acts: [run(['node', '--test'], turn === 1 ? '1 failed\n' : '2 passed\n')], account: `Try ${turn}.` });
		let down = true;
		seam.review = (p) => {
			if (!isCommandReview(p)) return undefined;
			if (stdoutOf(p) === '1 failed') return floorReply({ statement: 'THE SUITE FAILED ON TRY ONE.' });
			// The second try's command review fails at the transport: it does not conclude, so the unit waits.
			if (down) throw new Error('devin exited with code 1: connection reset by peer');
			return undefined;
		};
		const refused = await beginExecute(pwuId);
		expect(refused.data?.error, 'arrangement: the second try’s command review concluded').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		expect(seam.turns, 'arrangement: no second try').toHaveLength(2);
		const [first, second] = evidenceOf(pwuId);
		expect([first?.reasoningReview, second?.reasoningReview], 'arrangement: each try’s command reviewed in its try').toEqual([
			'REJECTED',
			'INCONCLUSIVE'
		]);
		down = false;
		seam.review = undefined;

		const rerun = (await actions.rerunReview(
			actionEvent('rerunReview', { pwuId, rationale: 'The reviewer failed at the transport; review it again.' }) as never
		)) as { data?: { error?: string } };

		expect(rerun.data?.error, 'the refused try’s re-review was refused, or did not complete').toBeUndefined();
		const completions = completionsOf(pwuId);
		expect(completions.at(-1)?.evidence, 'the re-review’s completion named another try’s evidence').toEqual([second!.id]);
		expect(evidenceOf(pwuId)[0]?.reasoningReview, 'the first try’s refusal is gone from the record').toBe('REJECTED');
	});
});

// ── ⭐⭐ `JAN-EXEC` Phase 7, package O's check, findings 2 and 3 (design D23) — THE RE-REVIEW READS THE REFUSED TRY'S VIEW BY ITS
// NAME, HELD AGAINST WHAT THE RECORD POINTS AT ──────────────────────────────────────────────────────────────────────────────────
// ⛔ Finding 2: the refusal where a try's command evidence points at one view and the name its step and try bind resolves to
// another (`recordedViewOf`) was reached by no case, so dropping it changed nothing any test saw. ⛔ Finding 3: no case had a
// stopped attempt of two tries whose last, refused try ran no command — the one case where WHICH try's name is looked up decides
// what the re-review is shown — so looking up the first try's view was caught only through that unguarded refusal.
describe('⭐⭐ package O’s check — the re-review reads the REFUSED try’s view by its name, held against what the record points at', () => {
	const rerunReview = async (pwuId: string) =>
		(await actions.rerunReview(
			actionEvent('rerunReview', { pwuId, rationale: 'The reviewer failed at the transport; review it again.' }) as never
		)) as { advanced?: string; data?: { error?: string } };

	/** A model unit whose one try wrote a file and ran a command, its work product's review failing at the transport: it waits. */
	const stoppedAfterACommand = async (): Promise<string> => {
		const pwuId = await modelWorkUnit();
		seam.script = () => ({
			acts: [write('src/report.md', '# The report\n'), run(['cat', 'src/report.md'], '# The report\n')],
			account: 'Wrote the report.'
		});
		seam.review = (p) => {
			if (isWorkProductReview(p)) throw new Error('devin exited with code 1: connection reset by peer');
			return undefined;
		};
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: the work product’s review concluded').toMatch(
			/VALIDATOR_EXECUTION_FAILED/
		);
		seam.review = undefined;
		seam.prompts.length = 0;
		return pwuId;
	};

	it('⛔ finding 2 — a try whose command evidence points at one view and whose name binds ANOTHER: the re-review is REFUSED in words naming both, before any reviewer is asked, and the step stays uncompleted', async () => {
		seam.viewsMisnamed = true;
		const pwuId = await stoppedAfterACommand();
		const [evidence] = evidenceOf(pwuId);
		const pointer = (
			getObject(getEngine(), evidence?.id ?? '')?.contentReference as { deliverableView?: { storageKey?: string } } | undefined
		)?.deliverableView?.storageKey;
		expect(pointer, 'arrangement: the try’s command evidence points at no view').toEqual(expect.any(String));

		const rerun = await rerunReview(pwuId);

		const refusal =
			/^The review cannot be re-run, and the unit keeps waiting: the record points at the deliverable view at '([^']+)', and the name its step and try bind at '([^']+)': the record and the content plane disagree about what the try's reviews were shown\.$/.exec(
				rerun.data?.error ?? ''
			);
		expect(refusal, `a re-review the record and the content plane disagree about was not refused: ${rerun.data?.error ?? 'no error'}`).not.toBeNull();
		expect(refusal?.[1], 'the refusal does not name the view the record points at').toBe(pointer);
		expect(refusal?.[2], 'the refusal names one view as both').not.toBe(pointer);
		expect(seam.prompts, 'a reviewer was asked over a view the record and the content plane disagree about').toEqual([]);
		expect(completionsOf(pwuId), 'the refused re-review completed the step').toEqual([]);
	});

	it('⭑ CONTROL — the same try, its name binding the view its evidence points at: the re-review is admitted, and shown that view', async () => {
		const pwuId = await stoppedAfterACommand();
		const rerun = await rerunReview(pwuId);
		expect([rerun.advanced, rerun.data?.error], 'a re-review whose record and name agree was refused').toEqual(['review-rerun', undefined]);
		expect(seam.prompts.find(isWorkProductReview), 'the admitted re-review was not shown the try’s view').toContain(
			'Added "src/report.md":'
		);
	});

	it('⭐ finding 3 — a stopped attempt of TWO tries, the refused one command-free: the re-review is shown THAT try’s view, reached by its own try’s name — never the first try’s', async () => {
		const pwuId = await modelWorkUnit();
		seam.script = (turn) =>
			turn === 1
				? { acts: [write('docs/a.md', '# A\n')], account: 'Wrote A.' }
				: { acts: [write('docs/b.md', '# B\n')], account: 'Wrote B, as the finding asked.' };
		// Try 1's work product is refused with a finding, so the loop runs try 2; try 2's review fails at the transport, so the
		// unit waits on try 2 — a try that ran no command, whose view no record points at and only its name reaches.
		let down = true;
		seam.review = (p) => {
			if (!isWorkProductReview(p)) return undefined;
			if (p.includes('as the host read them after try 1.')) return floorReply({ statement: 'THE NOTES ARE INCOMPLETE: B IS MISSING.' });
			if (down) throw new Error('devin exited with code 1: connection reset by peer');
			return undefined;
		};
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: the second try’s review concluded').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		expect(seam.turns, 'arrangement: no second try').toHaveLength(2);
		expect(evidenceOf(pwuId), 'arrangement: a try ran a command').toEqual([]);
		down = false;
		seam.review = undefined;
		seam.prompts.length = 0;

		const rerun = await rerunReview(pwuId);

		expect([rerun.advanced, rerun.data?.error], 'the refused try’s re-review was refused, or did not complete').toEqual([
			'review-rerun',
			undefined
		]);
		const reReview = seam.prompts.find(isWorkProductReview);
		expect(reReview, 'the re-review was not shown the LAST try’s view').toContain('as the host read them after try 2.');
		expect(reReview, 'the re-review was not shown the file the refused try wrote').toContain('Added "docs/b.md":');
	});
});

// ── ⭐⭐ `JAN-EXEC` Phase 7, package O-2's check, finding 2 (design D28, revision 4; `REG-D-137`) — THE RE-REVIEW OF A WORK RE-RUN'S
// REFUSED TRY ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// ⛔ The re-review is a production path for the re-run's words: it reads the refused try's view back from the record (RD7) and hands
// its deliverable to the work product's builder (`rerunReview`'s `{ deliverable: view.deliverable }`), so the mark reaches the prompt
// only because the recorded view is passed on whole. No case ran a work re-run and then re-reviewed it, so a re-review that rebuilt
// the deliverable from its parts, the mark dropped, reddened nothing the check ran (89 of 89 passed).
describe('⭐⭐ package O-2’s check, finding 2 — the re-review of a WORK RE-RUN’s refused try reads the re-run’s words; a first step’s re-review reads today’s', () => {
	/** ⭐ D28 — a work re-run's subject, from its files to its sequence, restated byte for byte. */
	const RERUN_SUBJECT_FILES =
		"then the files the unit changed in its workspace since its first step began, as the host read them after this step's last try — so a file an earlier step changed can be among them — then this step's writes and runs in the host's order, which are this step's alone.";
	/**
	 * ⭐ D28 — a work re-run's heading over its files, after try `n` of its step, restated byte for byte. ⛔ MOVED 2026-10-31
	 * (`JAN-EXEC` Phase 7, package X; design D31, revision 5) — ~~"… and the writes and runs below are this step's alone. Each path,
	 * as JSON, …"~~: the view a re-run records since package X carries, beside each file, what THIS step did to it, and its heading
	 * the one clause saying what the marks mean, before its last sentence; the rest is D28's, unchanged.
	 */
	const rerunHeading = (n: number): string =>
		`The files the unit changed in its workspace since its first step began, as the host read them after try ${n} of this step — so a file an earlier step changed can be among them, and the writes and runs below are this step's alone. Beside each path, the host says what this step did to that file, against the workspace as the host read it when this step began. Each path, as JSON, and what changed are the host's record; each file's text, between fence lines, is the file's own:`;
	/** ⛔ A first step's subject, from its files to its sequence, and its heading, byte for byte as today. */
	const FIRST_STEP_SUBJECT_FILES =
		"then the files the unit changed in its workspace since its step began, as the host read them after its last try, then the step's writes and runs in the host's order.";
	const firstStepHeading = (n: number): string =>
		`The files the unit changed in its workspace since its step began, as the host read them after try ${n}. Each path, as JSON, and what changed are the host's record; each file's text, between fence lines, is the file's own:`;
	/** The words only a re-run's prompt holds. */
	const RERUN_WORDS = ['since its first step began', 'an earlier step changed', "this step's alone", 'in a step that re-runs its work'] as const;
	const rerunReview = async (pwuId: string) =>
		(await actions.rerunReview(
			actionEvent('rerunReview', { pwuId, rationale: 'The reviewer failed at the transport; review it again.' }) as never
		)) as { advanced?: string; data?: { error?: string } };

	it('⭐ a work re-run whose try inherits a file and is REFUSED, then re-reviewed: the re-review reads the recorded view back marked — the re-run’s subject and heading, no first step’s word', async () => {
		const pwuId = await modelWorkUnit();
		seam.script = (turn) =>
			turn === 1
				? { acts: [write('docs/required.md', '# Required\n')], account: 'Wrote the required document.' }
				: { acts: [run(['node', '--test'], '1 passed\n')], account: 'The required document is in place; this step ran the check.' };
		// Every work product's review fails at the transport until the re-review — the first step's, then its work re-run's: neither
		// concludes, so the unit waits after each, and a re-review of the re-run's refused try is offered (RD3).
		let down = true;
		seam.review = (p) => {
			if (down && isWorkProductReview(p)) throw new Error('devin exited with code 1: connection reset by peer');
			return undefined;
		};
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: the first step’s review concluded').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		const rerun = (await actions.rerunWork(
			actionEvent('rerunWork', { pwuId, rationale: 'The reviewer failed at the transport; run the work again.' }) as never
		)) as { advanced?: string; data?: { error?: string } };
		expect(rerun.data?.error, 'arrangement: the work re-run’s review concluded').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		expect(seam.prompts.filter(isWorkProductReview).at(-1), 'arrangement: the work re-run’s refused try was not told the re-run’s words').toContain(
			RERUN_SUBJECT_FILES
		);
		down = false;
		seam.prompts.length = 0;

		const reReviewed = await rerunReview(pwuId);

		expect([reReviewed.advanced, reReviewed.data?.error], 'arrangement: the re-review').toEqual(['review-rerun', undefined]);
		const reReview = seam.prompts.find(isWorkProductReview);
		// ⛔ MOVED 2026-10-31 (package X; design D31) — ~~`toContain('Added "docs/required.md":')`~~: the recorded view is read back
		// whole, its marks among it, so the re-review is shown the one its refused try was — this file the same as when the step began.
		expect(reReview, 'arrangement: the re-review was not shown the file the unit’s first step wrote').toContain(
			'Added "docs/required.md" — the same as when this step began:'
		);
		expect(reReview, 'the re-review of a work re-run’s try is not told its files are counted from the unit’s first step').toContain(
			RERUN_SUBJECT_FILES
		);
		expect(reReview!.split('\n'), 'the re-review of a work re-run’s try does not read the re-run’s heading over its files').toContain(
			rerunHeading(1)
		);
		expect(reReview, 'the re-review of a work re-run’s try reads a first step’s words').not.toContain('since its step began');
	});

	it('⭑ CONTROL — a FIRST step’s try refused and re-reviewed: the re-review reads today’s subject and heading, and none of the re-run’s words', async () => {
		const pwuId = await modelWorkUnit();
		seam.script = () => ({ acts: [write('docs/required.md', '# Required\n')], account: 'Wrote the required document.' });
		let down = true;
		seam.review = (p) => {
			if (down && isWorkProductReview(p)) throw new Error('devin exited with code 1: connection reset by peer');
			return undefined;
		};
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: the first step’s review concluded').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		down = false;
		seam.prompts.length = 0;

		const reReviewed = await rerunReview(pwuId);

		expect([reReviewed.advanced, reReviewed.data?.error], 'arrangement: the re-review').toEqual(['review-rerun', undefined]);
		const reReview = seam.prompts.find(isWorkProductReview);
		expect(reReview, 'arrangement: the re-review was not shown the file the first step wrote').toContain('Added "docs/required.md":');
		expect(reReview, 'a first step’s re-review moved from today’s subject').toContain(FIRST_STEP_SUBJECT_FILES);
		expect(reReview!.split('\n'), 'a first step’s re-review moved from today’s heading').toContain(firstStepHeading(1));
		for (const words of RERUN_WORDS) expect(reReview, `a first step’s re-review reads the re-run’s words: ${words}`).not.toContain(words);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L6 — design D59 (`REG-D-150` (3); `REG-D-059`; `REG-F-515`; `REG-F-621`) — THROUGH THE PAGE'S OWN
// ACTIONS: a work product the check cannot read as JSON goes back to the model with the check's findings, within the loop and on a
// person's re-run, as P6 again's second run needed.
describe('⭐⭐ package L6 — D59: a work product the check cannot read as JSON goes back to the model', () => {
	/** A Markdown document like P6 again's: headings, and a code block opened `text`, with no JSON in it. */
	const MARKDOWN = '# Requirements\n\n## Invocation\n\n```text\nwordfreq [options] [file]\n```\n';
	const FINDING = 'WORK_PRODUCT_NOT_PARSEABLE: The work product could not be read as JSON, so the work-product check refused it.';

	it('⛔ THE PREDICTED RED — try 1’s Markdown goes back with the check’s findings, and try 2’s one JSON object completes the step', async () => {
		// THE RED (design D59): at HEAD the classifier answered a passing review beside the refused check with no finding and
		// autoRefine false, so the loop stopped after one try and the step was refused (REG-F-515).
		seam.script = (turn) => ({
			acts: [],
			account: `The requirements were written on try ${turn}.`,
			workProduct: turn === 1 ? MARKDOWN : { document: MARKDOWN }
		});
		const pwuId = await modelWorkUnit();

		const result = await beginExecute(pwuId);

		expect(seam.turns, 'the check’s finding sent the model no second try').toHaveLength(2);
		expect(seam.turns[1], 'the check’s finding never reached the model’s second turn').toContain(FINDING);
		expect(seam.turns[1], 'the schema policy’s own finding beside it').toContain(
			'SCHEMA_INVALID: Subject failed strict output-contract/schema validation.'
		);
		expect(result.data?.error, 'the second try’s JSON work product did not complete the step').toBeUndefined();
	});

	it('⛔ a person’s re-run after such a stop carries the check’s findings on its first turn', async () => {
		// THE RED (design D59; P7-6R RD8): at HEAD the stop's classification listed no finding, so the re-run carried none.
		let fixed = false;
		seam.script = (turn) => ({ acts: [], account: `Attempt ${turn}.`, workProduct: fixed ? { document: MARKDOWN } : MARKDOWN });
		const pwuId = await modelWorkUnit();
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: the unit stopped on the check').toMatch(/WORK_PRODUCT_NOT_PARSEABLE/);
		const before = seam.turns.length;
		fixed = true;

		const rerun = (await actions.rerunWork(
			actionEvent('rerunWork', { pwuId, rationale: 'The work product could not be read as JSON; run the work again.' }) as never
		)) as { advanced?: string; data?: { error?: string } };

		expect(seam.turns.length, 'arrangement: the re-run sent the model no turn').toBeGreaterThan(before);
		expect(seam.turns[before], 'the re-run’s first turn carried no finding of the check').toContain(FINDING);
		expect([rerun.advanced, rerun.data?.error], 'arrangement: the re-run’s JSON work product completed it').toEqual(['work-rerun', undefined]);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L7 — design D61 (`REG-D-151` (1); `REG-F-510`, remedy 2; `REG-F-623`) — THROUGH THE PAGE'S OWN
// ACTIONS: the route reads the Undertaking the unit belongs to, by parsing the stored object, and every invocation states it —
// Begin & Execute's, a person's re-run of the work, and the producing prompt a re-review rebuilds from the record.
describe('⭐⭐ package L7 — D61: every unit’s instruction states its Undertaking, through the page’s own actions', () => {
	/**
	 * The section, for an Undertaking created through the page's form with a name alone: the action's own defaults stand for its
	 * objective ("Deliver <name>") and its intended product (the name). ⭑ Spelled here, never imported, as `SCOPE` is.
	 */
	const sectionOf = (name: string): string =>
		'This work is part of an Undertaking. Its intended product and its objective, as stated when it was created:\n' +
		`Intended product: ${name}\nObjective:\nDeliver ${name}`;
	/** `modelWorkUnit`'s template, rendered for its unit, then the section for its Undertaking, "Execution Demo". */
	const INSTRUCTION = `Assess Route Assessment.\n\n${sectionOf('Execution Demo')}`;

	it('⛔ THE PREDICTED RED — Begin & Execute’s first turn is the type’s rendered text, a blank line, then the Undertaking’s statement; the work product’s review is shown it', async () => {
		// THE RED (design D61): at HEAD the turn was the type's rendered text alone, whatever its Undertaking said.
		const pwuId = await modelWorkUnit();
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: Begin & Execute').toBeUndefined();
		expect(seam.turns[0], 'the model was not told its Undertaking’s intended product and objective').toBe(INSTRUCTION);
		expect(seam.prompts.find(isWorkProductReview), 'the work product’s review was not shown the statement').toContain(INSTRUCTION);
	});

	it('⛔ a person’s re-run of the work opens its fresh session with the same instruction, the statement in it', async () => {
		// THE RED (design D61): at HEAD the re-run's first turn opened with the type's rendered text alone.
		const MARKDOWN = '# Requirements\n\n- R1. Count words.\n';
		let fixed = false;
		seam.script = (turn) => ({ acts: [], account: `Attempt ${turn}.`, workProduct: fixed ? { document: MARKDOWN } : MARKDOWN });
		const pwuId = await modelWorkUnit();
		expect((await beginExecute(pwuId)).data?.error, 'arrangement: the unit stopped on the check').toMatch(/WORK_PRODUCT_NOT_PARSEABLE/);
		const before = seam.turns.length;
		fixed = true;
		const rerun = (await actions.rerunWork(
			actionEvent('rerunWork', { pwuId, rationale: 'The work product could not be read as JSON; run the work again.' }) as never
		)) as { advanced?: string; data?: { error?: string } };
		expect([rerun.advanced, rerun.data?.error], 'arrangement: the re-run of the work').toEqual(['work-rerun', undefined]);
		expect(
			seam.turns[before]?.startsWith(`${INSTRUCTION}\n\n`),
			'the re-run’s first turn does not open with the instruction, the statement in it'
		).toBe(true);
	});

	it('⛔ a re-review is shown the producing prompt rebuilt from the record, the statement in it', async () => {
		// THE RED (design D61): at HEAD the producing prompt was re-rendered with no statement (`stopped-unit-recovery.ts`), so
		// a re-review judged the work against an instruction its producer was not given.
		const pwuId = await modelWorkUnit();
		seam.script = () => ({
			acts: [write('src/report.md', '# The report\n'), run(['cat', 'src/report.md'], '# The report\n')],
			account: 'Wrote the report.'
		});
		let down = true;
		seam.review = (p) => {
			if (down && isWorkProductReview(p)) throw new Error('devin exited with code 1: connection reset by peer');
			return undefined;
		};
		const refused = await beginExecute(pwuId);
		expect(refused.data?.error, 'arrangement: the work product’s review did not conclude').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		down = false;
		seam.prompts.length = 0;
		const rerun = (await actions.rerunReview(
			actionEvent('rerunReview', { pwuId, rationale: 'The reviewer failed at the transport; review it again.' }) as never
		)) as { advanced?: string; data?: { error?: string } };
		expect(rerun.data?.error, 'arrangement: the re-review did not complete').toBeUndefined();
		const reReview = seam.prompts.find(isWorkProductReview);
		expect(reReview, 'arrangement: the work product was not re-reviewed').toBeDefined();
		expect(reReview, 'the re-review was not shown the statement in the producing prompt').toContain(INSTRUCTION);
	});
});
