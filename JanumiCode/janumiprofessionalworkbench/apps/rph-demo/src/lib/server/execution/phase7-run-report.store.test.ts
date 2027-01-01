// ⭐ `JAN-EXEC` Phase 7, P7-2 D9 (`docs/_working/DESIGN-the-live-end-to-end-run.md` §6) — THE RUN REPORT, END TO END, OVER
// STORES THE PRODUCT ITSELF WROTE: the lane's five units driven through the Undertaking page's own actions in SERVER mode,
// onto a durable record store and content store; archived as the lane archives them — SQLite's backup, each copy turned
// to a rollback journal (D6); and read by `bun scripts/phase7/run-report.ts`, spawned, read-only.
//
// What no synthetic row can show, and this does: that the report reads what the product WRITES — the envelope in
// `domain_events.payload`, the first-event order, one batch's `ui-<n>` command ids, the calls a floor run drains, the
// evidence a join proposes — and that the CLI's read-only open leaves the archive byte for byte as it found it.
//
// ⭑ THE RUN, as the lane would drive it: the root (no model); requirements, clean; design, whose review fails at the
// transport on its call AND its one retry (`P7-2b`), so it stops; implementation, whose second command's review is
// REJECTED, so its completion is refused — ⭐ its step suspended by hand while its first review was in flight (`P76F-C` C6),
// so the route recorded no wait for a person's choice — and then the operator resumes and completes its step BY HAND,
// naming its one work product: the forbidden act the audit must name (P7-3, the critic's corrected rule); end-to-end, clean, with 33
// commands, the 33rd past the observer's cap (`REG-F-517`), and one naming a path outside the workspace. Then the
// sign-offs of the units that completed, the root last.
//
// ⚠ WHAT IS ARRANGED RATHER THAN RUN: the executor (agy, on its exec seam, answering the fixture's envelope) writes no
// file and runs no command, so the files a phase writes and the capture folder each completed run leaves are written
// here, as the model and the runner would have left them; and the lane's own files (`lane/run.json` and the rest) are
// written here as the spec writes them.
//
// ⛔ HERMETIC: devin answers on its exec seam as each review scripts; PATH names an empty directory while the run is
// driven; and the one process this file starts is bun, for the CLI, afterwards.
import { vi } from 'vitest';

/** The run folder, made before anything reads the environment: the workbench chooses its store when it loads. */
const fixture = await vi.hoisted(async () => {
	const { mkdtempSync } = await import('node:fs');
	const { tmpdir } = await import('node:os');
	const { join } = await import('node:path');
	const dir = mkdtempSync(join(tmpdir(), 'jpwb-p7-report-'));
	const saved = {
		mode: process.env.RPH_DEMO_MODE,
		seed: process.env.JPWB_SEED,
		db: process.env.JPWB_DEMO_DB
	};
	process.env.RPH_DEMO_MODE = 'server';
	process.env.JPWB_SEED = 'empty';
	process.env.JPWB_DEMO_DB = join(dir, 'demo.sqlite');
	return { dir, saved, path: process.env.PATH };
});

/** What the seams answer. Hoisted: the mock factories below run before this file's body. */
const seam = vi.hoisted(() => ({
	/** Every prompt devin's program was given, in order. */
	devin: [] as string[],
	/**
	 * ⭐ `P76F-C` C6 — what the operator does WHILE a review is in flight, run once at the next call devin receives, then
	 * cleared: the hand Wait the implementation phase's step takes mid-review.
	 */
	duringReview: undefined as undefined | (() => Promise<void>),
	/** What the host's process-run observer reports for the unit being run. */
	observed: undefined as
		| undefined
		| {
				readonly runs: readonly unknown[];
				readonly observedCount: number;
				readonly recordedLimit: number;
		  }
}));

// ⚠ `JAN-EXEC` Phase 7, package M (`REG-D-135` (2); design D1, D6, D7) — THIS STORE IS A RUN OF THE LANE BEFORE PACKAGE M, AND
// IS INSTANTIATED AS ONE: its units record no dependency (`unitDependencies` of nothing), as every store made before package M
// holds them — P5's run-7 and run-12 among them — so its root runs first and is signed off last, over phases that stopped,
// exactly as that lane drove it, and its `lane/run.json` records no press order (`order`), as that lane's did. An
// Undertaking instantiated now waits for each producer and child to be accepted, and the lane presses in that order and
// records it; the report reads that order from the record and, where a record holds none, the record's own unit order,
// which was the press order of the lane that wrote it (`run-report-core.ts`, `pressOrderOf`; verif/phase7-run-report.test.ts).
// The arrangement and every assertion below are unchanged.
vi.mock('@janumipwb/rph-projections', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@janumipwb/rph-projections')>();
	return {
		...actual,
		unitDependencies: (...args: Parameters<typeof actual.unitDependencies>) => ({
			units: args[1].map((u) => ({
				unitId: u.id,
				inputs: [],
				suppliedByIntent: [],
				unproduced: [],
				childIds: [],
				dependencyIds: []
			})),
			loops: [],
			siblingDependencies: []
		})
	};
});

vi.mock('./model.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./model.js')>();
	return {
		...actual,
		getExecutionSession: vi.fn((selection: Parameters<typeof actual.getExecutionSession>[0]) => {
			const open = actual.getExecutionSession(selection, {
				agyExec: async (_file, args) => ({
					stdout: await actual.deterministicExecutionPrint(args[1] ?? '')
				}),
				openPi: async () => {
					throw new Error('hermetic: no Pi session is opened here');
				}
			});
			// ⭐ Package L17b1 — D85 (reading 3) — the opener's second argument, where its session is kept, passed through.
			return async (context: Parameters<typeof open>[0], place: Parameters<typeof open>[1]) => {
				const session = await open(context, place);
				return {
					...session,
					processRuns: () =>
						(seam.observed ?? session.processRuns()) as ReturnType<typeof session.processRuns>
				};
			};
		})
	};
});

// ⭑ THE REAL devin ADAPTER, ITS PROGRAM REPLACED AT THE SEAM: it reports the configured model, and answers by what it is
// asked — a transport failure for the design phase's review, a REJECTED review for a command marked so, else clean.
vi.mock('../tools/devin-reviewer.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../tools/devin-reviewer.js')>();
	const { writeFile } = await import('node:fs/promises');
	const { SEEDED_REASONING_REVIEW_CRITERIA } = await import('@janumipwb/rph-assurance');
	// ⭐ `JAN-EXEC` Phase 7 completion E2 — a DECLARED policy's review is answered by ITS rubric, read off the prompt (each
	// rubric line is `- <id>: … [if unmet: …]`), as a reviewer reads it; a floor review by the seeded floor rubric, as before.
	const rubricOf = (prompt: string): readonly { id: string }[] =>
		prompt.includes('declared assurance policy')
			? [...prompt.matchAll(/^- ([A-Za-z0-9_-]+): .* \[if unmet: [A-Z]+\]$/gm)].map((m) => ({ id: m[1]! }))
			: SEEDED_REASONING_REVIEW_CRITERIA;
	const judgement = (faulted?: string, criteria: readonly { id: string }[] = SEEDED_REASONING_REVIEW_CRITERIA) =>
		JSON.stringify({
			findings: criteria.map((c) =>
				c.id === faulted
					? {
							criterionId: c.id,
							failed: true,
							statement: 'the run named here did not pass',
							severity: 'BLOCKING'
						}
					: {
							criterionId: c.id,
							failed: false,
							statement: 'evaluated; the failure class is absent'
						}
			),
			recommendation: faulted ? 'REJECTED' : 'SATISFIED',
			residualUncertainty: []
		});
	return {
		...actual,
		devinPrint: vi.fn((prompt: string) =>
			actual.devinPrint(prompt, async (_file, args) => {
				seam.devin.push(prompt);
				// ⭐ `P76F-C` C6 — the operator's act during the review, once.
				const during = seam.duringReview;
				seam.duringReview = undefined;
				if (during) await during();
				if (prompt.includes('Work unit: Design.'))
					throw new Error('devin exited with code 1: connection reset by peer');
				const exportPath = args[args.indexOf('--export') + 1];
				if (exportPath !== undefined)
					await writeFile(
						exportPath,
						JSON.stringify({ steps: [{ extra: { generation_model: 'fixture-assurance-model' } }] }),
						'utf8'
					);
				// ⭐ `JAN-EXEC` Phase 7, package N — D10, D12: ~~a prompt naming the marker~~ the review OF the marked command. Since
				// package N a work product's review and every command's review are shown the step's writes and runs, the marked
				// command's line among them, so the stub reads the command a review is of — its act, marked "← this command" —
				// which is what "a REJECTED review for a command marked so" always meant.
				const own = prompt.includes('The COMMAND RESULT to review')
					? prompt.split('\n').find((line) => line.endsWith('← this command'))
					: undefined;
				return {
					stdout: judgement(own?.includes('marker-reject') ? 'RR-08-evidence-integrity' : undefined, rubricOf(prompt))
				};
			})
		)
	};
});

import Database from 'better-sqlite3';
import { listByType, listPwus } from '@janumipwb/rph-engine';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
	cpSync,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync
} from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
	PHASE7_E2E,
	PHASE7_IMPLEMENTATION,
	PHASE7_PWA,
	PHASE7_REQUIREMENTS,
	PHASE7_ROOT,
	PHASE7_DESIGN,
	promptMarkers
} from '../../../../../../scripts/phase7/pwa-content.js';
import { manifestProblems, selectUnit } from '../../../../../../scripts/phase7/rerun-commands.js';
import { workspaceTreeSha256 } from '../../../../../../scripts/phase7/node-tests.js';
import { archivedEvent, archivedState, type EventRow, type ObjectRow } from '../../../../../../scripts/phase7/archived-record.js';
import {
	K5_JOIN_CAUSE,
	K5_OWN_FOLDER_CAUSE,
	K5_STOP_CAUSE,
	k5CapCause
} from '../../../../../../scripts/phase7/k5-causes.js';
import {
	workspaceDirectoryFor,
	type RunReport
} from '../../../../../../scripts/phase7/run-report-core.js';
import { accountNames, scanTarget } from '../../../../../../scripts/phase7/archive-scan.js';
import { noProgramsDirectory } from '../assurance/no-programs.testing.js';
import {
	createProcessRunObserver,
	type ObservedProcessRun
} from '../tools/process-run-observer.js';
import { dispatch, getEngine, mintUiId } from '../workbench.js';
import { actionEvent } from './begin-execute.testing.js';
import { actions } from '../../../routes/undertakings/[id]/+page.server.js';
import { actions as undertakings } from '../../../routes/undertakings/+page.server.js';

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

const RUN_REPORT = fileURLToPath(
	new URL('../../../../../../scripts/phase7/run-report.ts', import.meta.url)
);
const DB = join(fixture.dir, 'demo.sqlite');
const LANE = join(fixture.dir, 'lane');
const FINAL = join(LANE, 'archive', '06-final');
/** A second run folder, whose final archive keeps its store in WAL mode. */
const UNCONVERTED = join(fixture.dir, 'unconverted');
/** The live-backend selection this run needs: devin reviewing, agy executing, each with its model. */
const BACKEND = {
	JPWB_ASSURANCE_TOOL: 'devin',
	JPWB_ASSURANCE_MODEL: 'fixture-assurance-model',
	JPWB_EXECUTOR: 'agy',
	JPWB_EXECUTOR_MODEL: 'fixture-executor-model'
} as const;
const RISK = {
	'risk.consequence': 'HIGH',
	'risk.uncertainty': 'MEDIUM',
	'risk.irreversibility': 'LOW',
	'risk.securitySensitivity': 'LOW',
	'risk.regulatoryExposure': 'NONE'
};
const UNITS = [
	{ order: 1, slug: 'root', type: PHASE7_ROOT },
	{ order: 2, slug: 'requirements', type: PHASE7_REQUIREMENTS },
	{ order: 3, slug: 'design', type: PHASE7_DESIGN },
	{ order: 4, slug: 'implementation', type: PHASE7_IMPLEMENTATION },
	{ order: 5, slug: 'end-to-end', type: PHASE7_E2E }
] as const;
const archiveOf = (order: number, slug: string): string =>
	join(LANE, 'archive', `${String(order).padStart(2, '0')}-${slug}`);

/** One command the host completed and retained, its capture folder named `folder`. */
const aRun = (
	folder: string,
	argv: readonly string[],
	exitCode = 0
): Omit<ObservedProcessRun, 'ordinal'> => ({
	argv,
	exitCode,
	timedOut: false,
	durationMs: 12,
	outputComplete: true,
	omittedRegions: [],
	retention: {
		retained: true,
		workspaceOwnerId: 'arranged',
		purgeability: 'PURGEABLE_AT_EXPIRY',
		stdoutPath: `captures/${folder}/stdout.txt`,
		stderrPath: `captures/${folder}/stderr.txt`,
		omittedRegions: [],
		omissionsPath: `captures/${folder}/omissions.json`
	},
	stdout: `${folder}: 1 passed\n`,
	stderr: ''
});

/** What the host's REAL observer reports after `runs` complete — its own cap applied. */
function observedRuns(runs: readonly Omit<ObservedProcessRun, 'ordinal'>[]) {
	const observer = createProcessRunObserver();
	for (const run of runs) observer.ran(run);
	return observer.observed();
}

/** Every file under `dir`, by relative path, with its SHA-256. */
function digestOf(dir: string): Record<string, string> {
	const out: Record<string, string> = {};
	const walk = (d: string) => {
		for (const name of readdirSync(d)) {
			const p = join(d, name);
			if (statSync(p).isDirectory()) walk(p);
			else
				out[relative(dir, p).split('\\').join('/')] = createHash('sha256')
					.update(readFileSync(p))
					.digest('hex');
		}
	};
	walk(dir);
	return out;
}

/** The lane's archive of one store: SQLite's backup, then the copy turned to a rollback journal (design D6). */
async function backupConverted(source: string, target: string): Promise<void> {
	const from = new Database(source, { readonly: true, fileMustExist: true });
	try {
		await from.backup(target);
	} finally {
		from.close();
	}
	const to = new Database(target);
	try {
		to.pragma('journal_mode = DELETE');
	} finally {
		to.close();
	}
}

/** The CLI, as an operator runs it, with the PATH the run hid from the product. */
function runReport(runDir: string): { readonly code: number | null; readonly out: string } {
	const r = spawnSync('bun', [RUN_REPORT, runDir], {
		encoding: 'utf8',
		timeout: 120_000,
		env: { ...process.env, PATH: fixture.path }
	});
	return { code: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

/** §3.2's PWA, as the designer stores it: the four phases, then the root over them, all M1; published. */
function publishThePwa(): string {
	const pwaId = mintUiId('pwa');
	const typeIds = new Map<string, string>();
	const steps: [string, string, string, Record<string, unknown>][] = [
		[
			'CreatePwa',
			'PROFESSIONAL_WORK_ARCHITECTURE',
			pwaId,
			{
				pwaId,
				name: PHASE7_PWA.name,
				description: 'The run’s PWA.',
				domain: PHASE7_PWA.domain,
				version: '0.1.0'
			}
		]
	];
	for (const t of PHASE7_PWA.types) {
		const id = mintUiId('pwut');
		typeIds.set(t.name, id);
		const children = (t.children ?? []).map((name) => typeIds.get(name)!);
		steps.push([
			'DefinePwuType',
			'PWU_TYPE',
			id,
			{
				pwuTypeId: id,
				pwaId,
				pwuKind: t.pwuKind,
				name: t.name,
				purpose: t.purpose,
				isRoot: t.isRoot === true,
				permittedChildTypeIds: children,
				permittedChildren: children.map((typeId) => ({ typeId, cardinality: 'M1' })),
				requiredInputs: [],
				requiredOutputs: [],
				requiredAssurancePolicyIds: [...t.policyIds],
				executionBoundary: 'INTERNAL',
				...(t.prompt
					? {
							promptTemplate: {
								templateText: t.prompt,
								templateVersion: 1,
								declaredPlaceholders: promptMarkers(t.prompt),
								...(t.outputContract ? { outputContract: t.outputContract } : {}),
								status: 'ACTIVE'
							}
						}
					: {}),
				workDischarge: t.workDischarge
			}
		]);
	}
	steps.push(
		['SubmitPwaForReview', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		['ValidatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {}],
		[
			'PublishPwa',
			'PROFESSIONAL_WORK_ARCHITECTURE',
			pwaId,
			{ rootPwuTypeId: typeIds.get(PHASE7_ROOT.name) }
		]
	);
	for (const [commandType, aggregateType, aggregateId, payload] of steps) {
		const r = dispatch(commandType, aggregateType, aggregateId, payload);
		expect(r.status, `arrangement: ${commandType} — ${r.error?.message ?? ''}`).toBe('ACCEPTED');
	}
	return pwaId;
}

type Envelope = { readonly type: 'success' | 'failure'; readonly error: string };
/** A page action's answer, as the lane saves it: a success, or a refusal and its text. */
const envelopeOf = (r: unknown): Envelope => {
	const failure = r as { status?: number; data?: { error?: string } } | undefined;
	return typeof failure?.status === 'number' && failure.status >= 400
		? { type: 'failure', error: failure.data?.error ?? '' }
		: { type: 'success', error: '' };
};

/** What the run did, as the lane records it, and the report the CLI wrote. */
const ran = {
	undertakingId: '',
	units: new Map<string, string>(),
	workspace: '',
	posts: [] as { seq: number; at: string; url: string; action: string; status: number }[],
	envelopes: new Map<string, Envelope>(),
	before: {} as Record<string, string>,
	cli: { code: null as number | null, out: '' },
	report: undefined as RunReport | undefined
};

/** One page action, posted as the lane posts it: logged in `posts.jsonl`, its answer saved in `lane/actions/`. */
async function press(
	action:
		| 'beginExecute'
		| 'enterWaitStep'
		| 'resolveWaitStep'
		| 'completeStep'
		| 'recordAssurance'
		| 'markSatisfied',
	unit: (typeof UNITS)[number],
	fields: Readonly<Record<string, string>>
): Promise<Envelope> {
	const answer = envelopeOf(await actions[action](actionEvent(action, fields)));
	ran.posts.push({
		seq: ran.posts.length + 1,
		at: new Date().toISOString(),
		url: `http://127.0.0.1:4322/undertakings/${ran.undertakingId}?/${action}`,
		action,
		status: 200
	});
	const file = `${String(unit.order).padStart(2, '0')}-${unit.slug}-${action}.json`;
	mkdirSync(join(LANE, 'actions'), { recursive: true });
	writeFileSync(
		join(LANE, 'actions', file),
		JSON.stringify({
			unit: unit.slug,
			action,
			status: 200,
			envelopeType: answer.type,
			rawBody: '',
			decoded: null
		})
	);
	ran.envelopes.set(`${unit.slug}:${action}`, answer);
	return answer;
}

/** The files a phase would have written into the shared workspace, and a capture folder per run it completed. */
function leaveWhatThePhaseLeft(
	files: Readonly<Record<string, string>>,
	folders: readonly string[]
): void {
	for (const [file, text] of Object.entries(files)) {
		mkdirSync(join(ran.workspace, file, '..'), { recursive: true });
		writeFileSync(join(ran.workspace, file), text);
	}
	for (const folder of folders) {
		const dir = join(`${ran.workspace}.process-output`, 'captures', folder);
		mkdirSync(dir, { recursive: true });
		writeFileSync(join(dir, 'stdout.txt'), `${folder}: 1 passed\n`);
		writeFileSync(join(dir, 'stderr.txt'), '');
		writeFileSync(join(dir, 'omissions.json'), '{"note":"COMPLETE.","omittedRegions":[]}');
	}
}

/** The lane's archive after one unit: the workspace and its capture sibling, byte for byte, when they exist. */
function archiveTheUnit(order: number, slug: string): void {
	const into = archiveOf(order, slug);
	mkdirSync(into, { recursive: true });
	if (ran.workspace !== '' && existsSync(ran.workspace)) {
		cpSync(ran.workspace, join(into, 'workspace'), { recursive: true });
		cpSync(`${ran.workspace}.process-output`, join(into, 'process-output'), { recursive: true });
	}
}

const saved = new Map<string, string | undefined>();
beforeAll(async () => {
	for (const [k, v] of Object.entries({ ...BACKEND, PATH: noProgramsDirectory() })) {
		saved.set(k, process.env[k]);
		process.env[k] = v;
	}
	try {
		const pwaId = publishThePwa();
		const created = (await undertakings.create(
			actionEvent('create', {
				name: 'wordfreq realization',
				pwaId,
				product: 'wordfreq',
				...RISK
			}) as never
		)) as { created?: string };
		expect(created.created, 'arrangement: the Undertaking').toBeDefined();
		ran.undertakingId = created.created!;
		for (const p of listPwus(getEngine(), ran.undertakingId))
			ran.units.set(String(p.state.title), p.id);
		expect(ran.units.size, 'arrangement: five units').toBe(5);
		const unitId = (u: (typeof UNITS)[number]) => ran.units.get(u.type.name)!;
		const [root, requirements, design, implementation, e2e] = UNITS;

		// The root: Begin & Execute runs no model.
		expect((await press('beginExecute', root, { pwuId: unitId(root) })).type).toBe('success');
		archiveTheUnit(root.order, root.slug);

		seam.observed = observedRuns([]);
		expect((await press('beginExecute', requirements, { pwuId: unitId(requirements) })).type).toBe(
			'success'
		);
		const workspaces = readdirSync(`${DB}.workspaces`).filter((n) => !n.includes('.'));
		expect(workspaces, 'arrangement: one Undertaking workspace').toHaveLength(1);
		ran.workspace = join(`${DB}.workspaces`, workspaces[0]!);
		leaveWhatThePhaseLeft({ 'docs/requirements.md': '# Requirements\n' }, []);
		archiveTheUnit(requirements.order, requirements.slug);

		// design: its review fails at the transport, on the call and on its one retry, so the unit stops.
		const designAnswer = await press('beginExecute', design, { pwuId: unitId(design) });
		expect(
			designAnswer.error,
			'arrangement: the design review did not fail at the transport'
		).toMatch(/VALIDATOR_EXECUTION_FAILED/);
		leaveWhatThePhaseLeft({ 'docs/design.md': '# Design\n' }, []);
		archiveTheUnit(design.order, design.slug);

		// implementation: its second command's review is REJECTED, so the completion is refused …
		seam.observed = observedRuns([
			aRun('impl-1', ['node', '--test', 'test/unit/wordfreq.test.js']),
			aRun('impl-2', [
				'node',
				'--test',
				join(ran.workspace, 'test', 'unit', 'marker-reject.test.js')
			])
		]);
		// ⭐⭐ `P76F-C` C6 — … AND, WHILE ITS FIRST REVIEW IS IN FLIGHT, THE OPERATOR SUSPENDS ITS STEP BY HAND: the step is RUNNING,
		// the page offers Wait on it, and the unit is not waiting for a person's choice, so the server admits it (A5 refuses
		// Resume and Cancel only on the wait the route records at a refusal, `stepActOnAwaitedChoice`). ⛔ Before this, the
		// operator Resumed the route's own recovery wait, which A5 now refuses — so no hand completion reached any store the
		// product wrote, and PQ7-M156 and PQ7-M168 were held by synthetic rows alone.
		const stepOf = () => {
			const plan = listByType(getEngine(), 'EXECUTION_PLAN').find(
				(p) => p.state.workUnitId === unitId(implementation)
			)!;
			return { planId: plan.id, stepId: (plan.state.steps as { id: string }[])[0]!.id };
		};
		seam.duringReview = async () => {
			const waited = await press('enterWaitStep', implementation, stepOf());
			expect(waited.type, `arrangement: the hand Wait mid-review was refused: ${waited.error}`).toBe('success');
		};
		const refused = await press('beginExecute', implementation, { pwuId: unitId(implementation) });
		expect(seam.duringReview, 'arrangement: no review was in flight to wait the step during').toBeUndefined();
		// ⭐⭐ `JAN-EXEC` Phase 7, package N — D9 (`REG-D-135` (1); `REG-F-520` remedy 1) — MOVED DELIBERATELY: ~~the command review
		// refused the completion~~. A command's review now runs inside its try, and its subject finding goes back to the producer:
		// the REJECTED review of the first try's second command sent the model a second try, which ran no command (this fixture
		// reports its runs once), so that try's completion names no command evidence — and the engine refuses it because the
		// operator waited the step by hand mid-review. ⭑ The first try's REJECTED review stays on the record, as D9 requires.
		expect(refused.error, 'arrangement: the second try was not refused for the step the operator waited').toMatch(
			/^The model ran, its work product is recorded, and the assurance floor is satisfied — but the step still did not complete\. CompleteExecutionStep: .* WAITING/
		);
		// ⭐ The step was no longer RUNNING when the completion was refused, so the route recorded no wait of its own
		// (`waitForAPerson`): the unit's execution is still RUNNING, never WAITING for a person's choice.
		expect(
			listPwus(getEngine(), ran.undertakingId).find((p) => p.id === unitId(implementation))?.state.executionState,
			'arrangement: the route recorded a wait for a person’s choice'
		).toBe('RUNNING');
		// … then the operator resumes the step by hand — ADMITTED, the unit never having waited for a person's choice — and
		// completes it by hand, naming its one work product: the act P7-3 forbids.
		const product = listByType(getEngine(), 'ARTIFACT')
			.filter((a) => a.state.producingPwuId === unitId(implementation))
			.at(-1)!;
		const resumed = await press('resolveWaitStep', implementation, stepOf());
		expect(resumed.type, `arrangement: the hand Resume was refused: ${resumed.error}`).toBe('success');
		const byHand = await press('completeStep', implementation, { ...stepOf(), outputArtifactId: product.id });
		expect(byHand, 'arrangement: the hand completion naming one output was refused').toEqual({
			type: 'success',
			error: ''
		});
		leaveWhatThePhaseLeft(
			{ 'src/wordfreq.js': 'export {};\n', 'test/unit/wordfreq.test.js': '// unit tests\n' },
			['impl-1', 'impl-2']
		);
		archiveTheUnit(implementation.order, implementation.slug);

		// end-to-end: 33 commands, the 33rd past the observer's cap; the 5th names a path outside the workspace.
		const e2eRuns = Array.from({ length: 33 }, (_, i) =>
			aRun(`e2e-${i + 1}`, [
				'node',
				'--test',
				i === 4 ? join(fixture.dir, 'elsewhere', 'x.test.js') : `test/e2e/case-${i + 1}.test.js`
			])
		);
		seam.observed = observedRuns(e2eRuns);
		expect((await press('beginExecute', e2e, { pwuId: unitId(e2e) })).type).toBe('success');
		seam.observed = undefined;
		leaveWhatThePhaseLeft(
			{
				'test/e2e/cli.test.js': '// end-to-end tests\n',
				'docs/verification.md': '# Verification\n'
			},
			e2eRuns.map((_, i) => `e2e-${i + 1}`)
		);
		archiveTheUnit(e2e.order, e2e.slug);
		// ⭐ P5 package B (F5) — and its K5 check's causes, as the archiver records them for a unit whose join recorded the 32
		// runs the product keeps (`run-archive.ts` `causesOf`): the report takes the 33rd run's cause from them.
		writeFileSync(
			join(archiveOf(e2e.order, e2e.slug), 'checks.json'),
			JSON.stringify({
				k5: {
					causes: [
						{ cause: k5CapCause(32), possible: true },
						{ cause: K5_STOP_CAUSE, possible: false },
						{ cause: K5_JOIN_CAUSE, possible: false },
						{ cause: K5_OWN_FOLDER_CAUSE, possible: true }
					]
				}
			})
		);

		// The sign-offs of the units that completed, the root last.
		for (const u of [requirements, e2e, root]) {
			expect(
				(await press('recordAssurance', u, { pwuId: unitId(u) })).type,
				`arrangement: ${u.slug} assured`
			).toBe('success');
			expect(
				(await press('markSatisfied', u, { pwuId: unitId(u) })).type,
				`arrangement: ${u.slug} satisfied`
			).toBe('success');
		}
	} finally {
		for (const [k, v] of saved) {
			if (v === undefined) delete process.env[k];
			else process.env[k] = v;
		}
	}

	// The final archive: both stores through SQLite's backup, each a rollback journal; the workspace and its sibling.
	mkdirSync(FINAL, { recursive: true });
	await backupConverted(DB, join(FINAL, 'demo.sqlite'));
	await backupConverted(`${DB}.content.sqlite`, join(FINAL, 'demo.sqlite.content.sqlite'));
	cpSync(ran.workspace, join(FINAL, 'workspace'), { recursive: true });
	cpSync(`${ran.workspace}.process-output`, join(FINAL, 'process-output'), { recursive: true });

	// The lane's own record, as the spec writes it.
	writeFileSync(
		join(LANE, 'boot.json'),
		JSON.stringify({
			startedAt: '2026-10-09T12:00:00.000Z',
			mode: 'paid',
			node: process.version,
			inherited: { JPWB_PHASE7_PRIOR_REVIEWER_CALLS: '6' },
			overlay: { RPH_DEMO_MODE: 'server', JPWB_HARNESS: '1', JPWB_SEED: 'empty', JPWB_DEMO_DB: DB }
		})
	);
	writeFileSync(
		join(LANE, 'posts.jsonl'),
		`${ran.posts.map((p) => JSON.stringify(p)).join('\n')}\n`
	);
	writeFileSync(
		join(LANE, 'run.json'),
		JSON.stringify({
			mode: 'paid',
			units: UNITS.map((u) => ({
				order: u.order,
				slug: u.slug,
				unitId: ran.units.get(u.type.name),
				title: u.type.name,
				archive: `${String(u.order).padStart(2, '0')}-${u.slug}`,
				beginExecute: {
					status: 200,
					envelopeType: ran.envelopes.get(`${u.slug}:beginExecute`)?.type ?? null
				},
				stopped: ran.envelopes.get(`${u.slug}:beginExecute`)?.type === 'failure',
				upstreamNotAssured: u.order > 3,
				limitCheck:
					u.order === 1
						? null
						: { prior: 6, recorded: 0, reserve: 4, total: 10, limit: 200, allowed: true },
				signOff: ran.envelopes.has(`${u.slug}:recordAssurance`)
					? { recordAssurance: 'success' }
					: null
			})),
			end: { reason: 'complete', at: '2026-10-09T13:00:00.000Z' }
		})
	);

	ran.before = digestOf(FINAL);
	ran.cli = runReport(fixture.dir);
	if (existsSync(join(LANE, 'report', 'report.json')))
		ran.report = JSON.parse(readFileSync(join(LANE, 'report', 'report.json'), 'utf8')) as RunReport;
}, 300_000);

afterAll(() => {
	const restore = (name: string, value: string | undefined) => {
		if (value === undefined) delete process.env[name];
		else process.env[name] = value;
	};
	restore('RPH_DEMO_MODE', fixture.saved.mode);
	restore('JPWB_SEED', fixture.saved.seed);
	restore('JPWB_DEMO_DB', fixture.saved.db);
	// ⚠ The live stores stay open in this process, and Windows will not unlink an open file: the lane's copies go, and the
	// OS temp folder is the backstop for the rest.
	for (const dir of [LANE, UNCONVERTED])
		try {
			rmSync(dir, { recursive: true, force: true });
		} catch {
			/* a handle the OS still holds; the temp folder is the backstop */
		}
});

const report = (): RunReport => {
	expect(ran.report, `the CLI wrote no report.json: ${ran.cli.out}`).toBeDefined();
	return ran.report!;
};
const written = (file: string): unknown =>
	JSON.parse(readFileSync(join(LANE, 'report', file), 'utf8'));
const at = (stage: string, row: string) =>
	report().matrix.find((c) => c.stage === stage && c.row === row);
const PHASES = ['requirements', 'design', 'implementation', 'end-to-end'];

describe('JAN-EXEC P7-2 D9 — the run report over stores the product wrote, read by its own command line', () => {
	it('⭐ the CLI reads the final archive and writes the four files, once, exit 0', () => {
		expect(ran.cli.code, ran.cli.out).toBe(0);
		expect(ran.cli.out).toMatch(/read lane\/archive\/06-final; wrote lane\/report\//);
		expect(readdirSync(join(LANE, 'report')).sort()).toEqual([
			'command-manifest.excluded.json',
			'command-manifest.json',
			'report.json',
			'report.md'
		]);
		expect(report().problems).toEqual([]);
	});

	// ⭐ Package L17c-7 (D79, amended 2027-01-01): a run can be archived between any two acts. So the rule by which the report takes a record is held here against
	// every version of every object that the product wrote, and not only against what stands at the end, where no assessment is newly requested.
	it('L17c-7 (red first): archived between any two of its acts, the run would have held no record that its archive does not vouch for', () => {
		const store = new Database(join(FINAL, 'demo.sqlite'), { readonly: true, fileMustExist: true });
		try {
			const versions = store.prepare('SELECT v.id, o.object_type AS objectType, v.revision, v.semantic_version AS semanticVersion, v.state ' +
				'FROM professional_work_object_versions v JOIN professional_work_objects o ON o.id = v.id').all() as (ObjectRow & { readonly revision: number })[];
			const first = versions.filter(({ id, revision }) => !versions.some((other) => other.id === id && other.revision < revision));
			expect(first.map(({ objectType }) => objectType), 'arrangement: an assessment, as it was requested').toContain('ASSURANCE_ASSESSMENT');
			expect(versions.filter((row) => archivedState(row) === undefined).map(({ id, revision }) => `${id} at ${revision}`)).toEqual([]);
			const events = store.prepare('SELECT * FROM domain_events').all() as EventRow[];
			expect(events.filter((row) => archivedEvent(row) === undefined).map(({ event_id }) => event_id)).toEqual([]);
		} finally {
			store.close();
		}
	}, 60_000);

	// ⚠ `REG-F-556` — AN EXPLICIT BUDGET, SIZED TO ITS WORK: it hashes every file of the run's archive. Under `gate:fast`'s parallel test step it timed
	// out at vitest's 5 s default, and it passes alone (`REG-F-169`'s safe default: a failure under load that passes
	// alone is a diagnosis). The global default is not raised.
	it('⛔ the archive is byte-identical afterwards: the read-only open wrote nothing beside either store', () => {
		expect(
			Object.keys(ran.before).filter((f) => /-(wal|shm|journal)$/.test(f)),
			'arrangement: the archive held no journal'
		).toEqual([]);
		expect(digestOf(FINAL)).toEqual(ran.before);
	}, 60_000);

	it('⭐ the workspace the report makes paths relative to is the one the product made', () => {
		expect(workspaceDirectoryFor(DB, ran.undertakingId).split('/').join('\\')).toBe(
			ran.workspace.split('/').join('\\')
		);
	});

	it('⭐ the pairing reads the calls each floor run drained — and the design review’s two NO_RESPONSE calls conclude it as no response', () => {
		const rows = (unit: string, kind: string) =>
			report().pairing.rows.filter((r) => r.unit === unit && r.subjectKind === kind);
		expect(rows('requirements', 'work product').map((r) => [r.label, r.calls])).toEqual([
			['answered', ['INITIAL:ACCEPTED']]
		]);
		expect(
			rows('design', 'work product').map((r) => [r.label, r.assessmentState, r.calls])
		).toEqual([['no-response', 'INCONCLUSIVE', ['INITIAL:NO_RESPONSE', 'RETRY:NO_RESPONSE']]]);
		expect(rows('implementation', 'command').map((r) => [r.label, r.assessmentState])).toEqual([
			['answered', 'SATISFIED'],
			['answered', 'REJECTED']
		]);
		expect(report().pairing.counts).toEqual({
			// ⭐ `JAN-EXEC` Phase 7, package N — D9 — MOVED DELIBERATELY, ~~37~~ 38: the REJECTED command review's finding now goes
			// back to the producer, so the implementation phase takes a second try, and its work product a second review.
			answered: 38,
			'no-criterion-answered': 0,
			// ⭐ Package L — D13 (`REG-D-135` (3)) — a review that concluded on a reply leaving a declared criterion without a row: none here.
			'criterion-left-without-row': 0,
			'no-response': 1,
			// ⛔ MOVED 2026-10-31 (`JAN-EXEC` Phase 7, package X; design D34, revision 5) — a label more: a review that ended on a call
			// thrown at or past its tool's bound (`REG-F-590`). None here: the design review's two calls threw short of the bound,
			// so it still reads no response, as the row above says.
			'timed-out': 0,
			// ⭐ P5 package A (F1) — a review that ended on a reply the tool cut at the model's output-token limit: none here.
			'output-limit': 0,
			refused: 0,
			// ⛔ MOVED 2026-11-10 (`JAN-EXEC` Phase 7, package L5; design D57) — a label more: a review its validator refused
			// before any call (`VALIDATOR_EXECUTION_FAILED`, no call), read in place of no-answer-recorded. None here: every
			// review of this run sent its calls.
			'not-sent': 0,
			'no-answer-recorded': 0,
			'not-pairable': 0
		});
		// ⭐ P7-6 B7 (`REG-F-433`) — EVERY review the product recorded is joined to its calls by its floor run's TOKEN, read
		// from the archived envelopes by the command line itself: never by its subject, which a re-review would make ambiguous.
		expect(
			[...new Set(report().pairing.rows.map((r) => r.joinedBy))],
			'a review the product recorded was not joined by its run’s token'
		).toEqual(['run token']);
		// ⛔ The deterministic policies and the demo sign-off ask no model: listed so, never as "no answer recorded".
		// ⭐ E2 (`REG-D-110` (3)) — ~~and the 7 declared-policy sign-offs~~: each of the 7 declared policies of the three units
		// signed off is REVIEWED now, one call each, so none is listed as asking no model.
		expect(
			Object.fromEntries(
				Object.entries(report().pairing.noModelAnswerByDesign).map(([k, ids]) => [k, ids.length])
			)
		).toEqual({
			// ⭐ Package N — D9 — MOVED DELIBERATELY, ~~76~~ 78: the implementation phase's second try, its work product's two
			// deterministic floor policies.
			'deterministic floor policy': 78,
			'declared-policy sign-off': 0,
			'demo sign-off': 3,
			other: 0
		});
		expect(report().reviewerCalls).toMatchObject({
			// ⭐ E2 — ~~39~~: the floor's 39, and one call for each of the 7 declared reviews.
			// ⭐ Package N — D9 — MOVED DELIBERATELY, ~~46~~ 47: and the implementation phase's second try's work-product review.
			recorded: 47,
			noResponse: 2,
			retries: 1,
			repairs: 0
		});
		// ⭐ The count is a lower bound in general; here, where no capture failed, it is every call devin received.
		expect(seam.devin).toHaveLength(report().reviewerCalls.recorded);
	});

	// ⛔⛔ `P76F-C` C6 — A REAL HAND COMPLETION, IN A REAL STORE, AGAIN. `P76F-A` A5 restated this case when the server began
	// refusing the hand Resume of a step awaiting a person's choice: no hand completion then reached any store the product
	// wrote, and PQ7-M156 and PQ7-M168 were held by synthetic rows alone. The operator now reaches one by acts the server
	// still ADMITS — a hand Wait while the phase's review is in flight, so the unit never waited for a person's choice, then
	// a hand Resume and a hand completion naming the one work product — and the audit must find each where the store has it.
	it('⛔ the audit names the hand completion that names ONE output — after a hand Wait and Resume the server admits — and none of Begin & Execute’s own three', () => {
		const acts = report().audit.acts;
		const complete = acts.find((a) => a.act === 'completeStep')!;
		expect(complete.found.map((f) => [f.unit, f.why]), 'no hand completion reached the store').toEqual([
			[
				'implementation',
				expect.stringMatching(
					/^executed by a HUMAN actor, naming 1 output\(s\), without the same-batch execution hop/
				)
			]
		]);
		expect(complete.posted).toBe(1);
		// ⭐ The hand Wait and the hand Resume before it are each FOUND, on the implementation phase — a single-command batch,
		// never the route's own wait (which moves the unit's axis in its batch); the design phase's wait is the route's.
		for (const act of ['enterWaitStep', 'resolveWaitStep'])
			expect(
				acts.find((a) => a.act === act)?.found.map((f) => f.unit),
				`${act} by hand is not found where the store has it`
			).toEqual(['implementation']);
		expect(acts.filter((a) => a.verdict === 'FOUND').map((a) => a.act).sort()).toEqual([
			'completeStep',
			'enterWaitStep',
			'resolveWaitStep'
		]);
		expect(report().audit.forbiddenFound).toBe(1);
		expect(report().audit.expected.map((e) => [e.act, e.count])).toEqual([
			['CreateAssurancePolicy', 1],
			['ActivateAssurancePolicy', 1]
		]);
	});

	// ⭐ `P76F-C` C6 — as before `P76F-A` A5: ~~the hand completion broke the implementation phase's floor (stage 5a), and~~ its
	// unit, whose own execution never SUCCEEDED, is still a stop (stage 7) — the reading PQ7-M168 attacks.
	// ⭐⭐ `JAN-EXEC` Phase 7, package N's check, finding 1 (design D9) — MOVED DELIBERATELY: the hand completion names the SECOND
	// try's work product, whose floor is satisfied, and that try ran no command (the fixture reports its runs once); the first
	// try's REJECTED command review sent the model that try (the `REG-D-059` loop), and stays on the record named by no
	// completion. So stage 5a reads the try the completion admitted: AS INTENDED, over its one work product. ⛔ It read "broke"
	// after package N over the first try's command — finding 1's defect, pinned here as though it were the hand completion's.
	// ⭑ A hand completion over its OWN try's refused command still breaks 5a: `P5B-M12`'s victim holds it, on rows
	// (`verif/phase7-run-report.test.ts`, "F4 CONTROL").
	it('⭐ the matrix reads the run as it went: the stops broke, the 33rd run broke stage 4, ~~the hand completion broke the floor~~ the hand completion is read over the try it admitted', () => {
		expect(at('1', 'whole run')?.value).toBe('not measured in this half');
		expect(at('2', 'whole run')?.value).toBe('as intended');
		expect([at('7', 'whole run')?.value, at('7', 'whole run')?.registerIds]).toEqual([
			'broke',
			['REG-F-511']
		]);
		expect(PHASES.map((p) => at('7', p)?.value)).toEqual([
			'as intended',
			'broke',
			'broke',
			'as intended'
		]);
		expect([at('4', 'design')?.value, at('4', 'design')?.registerIds]).toEqual([
			'broke',
			['REG-F-499']
		]);
		expect([at('4', 'end-to-end')?.value, at('4', 'end-to-end')?.registerIds]).toEqual([
			'broke',
			['REG-F-517', 'REG-F-521']
		]);
		expect([at('4', 'implementation')?.value, at('4', 'implementation')?.owedTo]).toEqual([
			null,
			'P7-4f, the adjudication table'
		]);
		expect(
			[at('5a', 'implementation')?.value, at('5a', 'implementation')?.basis],
			'the completed step’s floor was read over an earlier try’s command, which no completion names'
		).toEqual(['as intended', ['the step SUCCEEDED and all 3 floor assessments are SATISFIED']]);
		// ⭐⭐ E2 (`REG-F-523`; design B8) — ~~vacuous by construction~~: the declared policies of the two phases signed off were
		// JUDGED, by devin on its seam, and 5b reads each from what it recorded — every criterion answered, each verdict the one
		// its answers give.
		expect(PHASES.map((p) => at('5b', p)?.value)).toEqual([
			'as intended',
			'not reached',
			'not reached',
			'as intended'
		]);
		// ⭐ ONE CRITERION RESULT PER CRITERION OF EACH POLICY (~~0 each~~), the reviewer's verdicts first and a HUMAN's
		// (`pol_fitness_for_purpose`, the operator's, `REG-D-111` (3)) after them, as the batch issues them.
		expect(report().declaredVerdicts.rows.map((d) => [d.unit, d.policyId, d.criterionResults, d.value])).toEqual([
			['requirements', 'pol_requirement_coverage', 6, 'as intended'],
			['requirements', 'pol_intent_preservation', 7, 'as intended'],
			['end-to-end', 'pol_test_adequacy', 8, 'as intended'],
			['end-to-end', 'pol_intent_preservation', 7, 'as intended'],
			['end-to-end', 'pol_fitness_for_purpose', 7, 'as intended'],
			['root', 'pol_intent_preservation', 7, 'as intended'],
			['root', 'pol_fitness_for_purpose', 7, 'as intended']
		]);
		// ⭐ `REG-F-514` — each phase's verdicts name its EXECUTOR as producer; the root's, the operator who ran its step.
		expect([...new Set(report().declaredVerdicts.rows.map((d) => `${d.unit}:${d.producer}`))]).toEqual([
			'requirements:model:fixture-executor-model',
			'end-to-end:model:fixture-executor-model',
			'root:local-professional'
		]);
		// ⭐ P5 package B's check (finding 2) — what the root's reviews were given, and what each prompt the product stored
		// showed of it, read from those prompts by the command line's reader: all of it, its work small enough to fit.
		expect(at('7', 'whole run')?.basis[0]).toBe(
			'root: as intended — its declared reviews were given the work of Requirements, Implementation and unit tests, ' +
				'End-to-end verification; Design contributed none, holding no completion (lifecycle EXECUTING, assurance ' +
				'UNASSESSED); and what their prompts showed of it — pol_intent_preservation (1 call) and pol_fitness_for_purpose ' +
				'(1 call): all of it, uncut'
		);
		// ⭐ Stage 8 over what the product stored: each exchange's asked and answered bytes hash to their records — the
		// design review's two calls that threw included, which got no answer to read.
		for (const p of PHASES) {
			expect(at('8', p)?.value, p).toBe('as intended');
			expect(at('8', p)?.basis[0], p).toMatch(/^([1-9]\d*) of \1 exchange\(s\) can be read/);
		}
		expect(report().answer.brokeUnregistered).toBe(
			report().matrix.filter((c) => c.value === 'broke' && c.registerIds.length === 0).length
		);
	});

	it('⭐ the adjudication row of the REJECTED command review carries what the product recorded: its exit, its faulted criterion', () => {
		const rejected = report().pairing.rows.find(
			(r) =>
				r.unit === 'implementation' &&
				r.subjectKind === 'command' &&
				r.assessmentState === 'REJECTED'
		)!;
		const row = report().adjudication.rows.find((a) => a.assessmentId === rejected.assessmentId);
		expect(row?.groundTruth).toMatchObject({
			kind: 'command',
			argv: ['node', '--test', 'test/unit/marker-reject.test.js'],
			exitCode: 0,
			timedOut: false
		});
		expect(row?.verdict.criteria).toContainEqual({
			criterionId: 'RR-08-evidence-integrity',
			result: 'NOT_MET'
		});
		expect(row?.account?.declared).toBe(true);
	});

	it('⭐ the manifest is one the re-runner accepts: a path inside the workspace made relative, one outside left out, each tree its own archive’s', () => {
		const manifest = written('command-manifest.json') as Parameters<typeof selectUnit>[0];
		expect(manifestProblems(manifest)).toEqual([]);
		expect(
			manifest.commands
				.filter((c) => c.unit === 'implementation')
				.map((c) => [c.ordinal, c.argv, c.evidenceVerdict])
		).toEqual([
			[1, ['node', '--test', 'test/unit/wordfreq.test.js'], 'SATISFIED'],
			[2, ['node', '--test', 'test/unit/marker-reject.test.js'], 'REJECTED']
		]);
		expect(manifest.commands.filter((c) => c.unit === 'end-to-end')).toHaveLength(31);
		const excluded = written('command-manifest.excluded.json') as {
			excluded: { unit: string; ordinal: number; reason: string; argv: string[] }[];
		};
		expect(excluded.excluded.map((e) => [e.unit, e.ordinal, e.reason, e.argv])).toEqual([
			[
				'end-to-end',
				5,
				'argv[2] names an absolute path outside the workspace',
				['node', '--test', '<absolute path outside the workspace>']
			]
		]);
		const archived = join(archiveOf(4, 'implementation'), 'workspace');
		expect(selectUnit(manifest, archived, 'implementation')).toEqual({
			unit: 'implementation',
			treeSha256: workspaceTreeSha256(archived)
		});
	});

	it('⛔ nothing the report wrote names the account or an absolute path — and the archive it read does (REG-F-536)', () => {
		expect(scanTarget(join(LANE, 'report'), accountNames()).hits).toEqual([]);
		// CONTROL: the scan is not blind to this run — its content store holds the workspace's absolute path.
		expect(
			scanTarget(join(FINAL, 'demo.sqlite.content.sqlite'), accountNames()).hits.length
		).toBeGreaterThan(0);
	});

	it('⛔ a store archived in WAL mode is refused, never opened, and its folder is left byte for byte', async () => {
		const archive = join(UNCONVERTED, 'lane', 'archive', '06-final');
		mkdirSync(archive, { recursive: true });
		// The lane's backup, NOT converted: SQLite's backup of a WAL store is itself in WAL mode — and bun's read-only
		// open of a WAL-mode file writes its -shm and -wal beside it, and leaves them (driven 2026-10-09).
		const from = new Database(DB, { readonly: true, fileMustExist: true });
		try {
			await from.backup(join(archive, 'demo.sqlite'));
		} finally {
			from.close();
		}
		const before = digestOf(archive);
		const r = runReport(UNCONVERTED);
		expect(r.code, r.out).toBe(2);
		expect(r.out).toContain(
			'refused, and nothing was opened: lane/archive/06-final/demo.sqlite is in WAL mode, and a read-only open of it could write its -shm and -wal beside it'
		);
		expect(digestOf(archive)).toEqual(before);
		expect(existsSync(join(UNCONVERTED, 'lane', 'report'))).toBe(false);
	});
});
